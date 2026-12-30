'use strict';

// OBS bridge for the auditorium's film screen. The auditorium page inside OBS (Browser 3) sends where the screen is
// on every camera move; this pins the VLC capture ("Film screen (src)") onto it through obs-websocket and shows it
// only while the phase is Film. The other things it does, both on the lobby's request during the fly-through: at the
// start (POST /warm-cinema) it puts the auditorium source off-canvas into the lobby scene so OBS loads it (see
// warmCinema; removed again after the cut), at the end (POST /cut-to-cinema) it cuts the program to the cinema scene
// (see cutToCinema). The panel uses POST /warm-lobby and /cut-to-lobby for the return trip.
// Old managed cinema filters are disabled when OBS connects or changes collection.
//
// Page -> bridge (WebSocket on PORT, text frames of JSON):
//   { film: true|false, w: <viewport px>, h: <viewport px>, quad: [[x,y] TL, TR, BR, BL] }   (viewport px)
// Bridge -> page: { obs: true|false } whenever OBS becomes ready / goes away (the page keeps the screen green
//   when false, so a missing bridge never leaves a black screen with no film).
//   { glow: [r, g, b] } about twice a second while the film is up: its average colour, for the screen glow (queue 58).
// The OBS password is read from obs-websocket's own config on this PC; it never goes to the page.
// Usage: node obs-bridge.js   (env: OBS_BRIDGE_PORT=18790, OBS_WS=ws://127.0.0.1:4455, OBS_PASSWORD to override)
//
// Brief 102 (15 Nov 2026): the auditorium's screen shots T1 / T2 / T3 (shared/aud-shots.js).
//   - Keyed setup: when the auditorium's browser source in SCENE has a colour key filter, the page is told
//     { obs: true, keyed: true } and opens its screen aperture. The film stays under the page throughout the normal room and all three shots.
//   - During a shot the page sends the usual { film, w, h, quad } once per video frame it shows (the rendered screen
//     corners), latest-only as always.
//   - Page -> bridge { shot: 'cut-film' | 'warm' | 'cut-cinema', rid }: cut to FILM_SCENE (the fullscreen film) at T1's
//     last frame; before T2 the warm-up (the auditorium source off-canvas in the program scene) and the cut back to
//     SCENE. Each cut uses the Cut transition and restores the usual one 1.5 s later, as /cut-to-cinema does.
//     Answer: { rid, ok, ...result | error }. Also POST /cut-to-film for a manual test.
//   env OBS_FILM_SCENE (default "Film fullscreen").
//
// Film preview (19 Dec 2026): GET /film-frame?w=<160-960> answers one small JPEG of the film as it looks fullscreen
// (OBS_PREVIEW_SOURCE, default FILM_SCENE: the same capture without the screen's corner pin), for a page that draws
// the film itself. Only on request (nothing runs while no page asks); 204 while OBS is not ready.

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const CinemaOldLooks = require('./shared/old-obs-looks.js');

const PORT = Number(process.env.OBS_BRIDGE_PORT || 18790);
const releaseId = process.env.CINEMA_RELEASE_ID || '';
const localWorldSwitching = PORT === 19190 && releaseId === 'dinkdonk-cinema-next';
const OBS_URL = process.env.OBS_WS || 'ws://127.0.0.1:4455';
const SCENE = 'DinkDonk Cinema';
const COLLECTION = process.env.OBS_CINEMA_COLLECTION || (localWorldSwitching ? 'DGG Cinema 3D' : '');
const LOBBY_SCENE = process.env.OBS_LOBBY_SCENE || 'DinkDonk Lobby';
const FILM = 'Film screen (src)';
const FILM_SCENE = process.env.OBS_FILM_SCENE || 'Film fullscreen';   // Brief 102: the fullscreen film scene
const FILTER = 'Corner pin (live)';
const SHADER = 'C:/Program Files/obs-studio/data/obs-plugins/obs-shaderfilter/examples/corner-pin.shader';
const OBS_CONFIG = path.join(process.env.APPDATA || '', 'obs-studio', 'plugin_config', 'obs-websocket', 'config.json');
const log = (...a) => console.log(new Date().toTimeString().slice(0, 8), ...a);

// ---------- OBS side (obs-websocket v5) ----------
const obs = { ws: null, ready: false, keyed: false, itemId: null, pending: new Map(), seq: 0, setupAt: 0 };
const cinemaPort = Number(process.env.STANDBY_PORT || 18770);
let lookGeneration = 0;
let programScene = null;
const cinemaOrigin = 'http://127.0.0.1:' + cinemaPort;
const bridgeOrigin = 'http://127.0.0.1:' + PORT;
const loopback = address => ['127.0.0.1', '::1'].includes((address || '').replace(/^::ffff:/, ''));

async function checkCinemaSwitch() {
  if (!localWorldSwitching) return;
  const state = await fetch(cinemaOrigin + '/ctl/state', { signal: AbortSignal.timeout(1500) })
    .then(response => response.ok ? response.json() : null).catch(() => null);
  if (!state || state.releaseId !== releaseId || typeof state.specialEventLocked !== 'boolean') {
    throw new Error('Cannot verify the selected Cinema server.');
  }
  if (state.specialEventLocked) throw new Error('Stop the special event first.');
}

function productionWorld(cfg) {
  if (cfg.is_local_file || !URL.canParse(cfg.url)) return false;
  const url = new URL(cfg.url);
  return LOCAL_PAGE.test(url.origin) && worldPage.test(url.pathname);
}
function rememberProgram(sceneName, followScene = false) {
  const previous = programScene;
  programScene = sceneName;
  if (!localWorldSwitching || !obs.ready || !followScene || !driver) return;
  if (sceneName === LOBBY_SCENE) wsSend(driver, { cut: 'cut-to-lobby', manualRoom: true });
  if (sceneName === SCENE && previous && previous !== SCENE) {
    if (previous === LOBBY_SCENE) wsSend(driver, { cut: 'cut-to-cinema', manualRoom: true });
    else wsSend(driver, { programReturn: true });
  }
}
function cleanLegacyLooks(ws) {
  const generation = ++lookGeneration;
  const current = () => generation === lookGeneration && obs.ws === ws && ws.readyState === WebSocket.OPEN;
  async function clean() {
    if (!current()) return;
    try {
      if (COLLECTION && (await request('GetSceneCollectionList')).currentSceneCollectionName !== COLLECTION) return;
      if (!current()) return;
      await CinemaOldLooks.disableLegacy({ request, current,
        matchSource: url => CinemaOldLooks.localRoom(url, cinemaPort, ownAddresses()) });
    } catch (error) {
      if (current()) { log('legacy cinema filter cleanup:', error.message); setTimeout(clean, 15000); }
    }
  }
  void clean();
}

function obsPassword() {
  if (process.env.OBS_PASSWORD) return process.env.OBS_PASSWORD;
  try { return JSON.parse(fs.readFileSync(OBS_CONFIG, 'utf8')).server_password || ''; } catch { return ''; }
}
const sha256b64 = (s) => crypto.createHash('sha256').update(s).digest('base64');

function obsConnect() {
  let ws;
  try { ws = new WebSocket(OBS_URL, 'obswebsocket.json'); } catch (e) { log('OBS:', e.message); return setTimeout(obsConnect, 3000); }
  obs.ws = ws;
  ws.onmessage = (ev) => {
    let m;
    try { m = JSON.parse(ev.data); } catch { log('OBS sent a message that is not JSON: ignored'); return; }   // (audit 15 Nov 2026, F13)
    if (m.op === 0) {   // Hello
      const a = m.d.authentication;
      const identify = { rpcVersion: 1, eventSubscriptions: 2 | 4 | 32 | 128 };   // Config: scene collection switches
      if (a) identify.authentication = sha256b64(sha256b64(obsPassword() + a.salt) + a.challenge);
      ws.send(JSON.stringify({ op: 1, d: identify }));
    } else if (m.op === 2) {   // Identified
      log('OBS connected');
      setup();
      cleanLegacyLooks(ws);
    } else if (m.op === 5 && m.d.eventType === 'CurrentSceneCollectionChanging') {
      forgetWarm();
      ++setupRun;
      clearTimeout(setupRetry);
      setReady(false);
      selectedProjector = null;
      programScene = null;
      lookGeneration++;
    } else if (m.op === 5 && m.d.eventType === 'CurrentSceneCollectionChanged') {
      setReady(false);
      lookGeneration++;
      setup();
      cleanLegacyLooks(ws);
    } else if (m.op === 5 && m.d.eventType === 'CurrentProgramSceneChanged') {
      rememberProgram(m.d.eventData.sceneName, true);
    } else if (m.op === 5 && obs.ready && ['SourceFilterEnableStateChanged', 'SourceFilterCreated', 'SourceFilterRemoved'].includes(m.d.eventType)) {
      refreshLayer();
    } else if (m.op === 5 && obs.ready && preshow && m.d.eventType === 'SceneItemEnableStateChanged' && m.d.eventData.sceneName === FILM) {
      queueMediaWrite(() => syncProjectorEyes(m.d.eventData)).catch(e => log('projector sync:', e.message));
    } else if (m.op === 5 && localWorldSwitching && obs.ready && eyeLinks.size &&
        m.d.eventType === 'SceneItemEnableStateChanged' && EYE_ROOMS.includes(m.d.eventData.sceneName)) {
      queueEyeWork(() => mirrorEye(m.d.eventData)).catch(e => log('linked visibility:', e.message));
    } else if (m.op === 7 || m.op === 9) {   // RequestResponse or RequestBatchResponse
      const p = obs.pending.get(m.d.requestId);
      if (!p) return;
      obs.pending.delete(m.d.requestId);
      if (m.op === 9) p.resolve(m.d.results);
      else if (m.d.requestStatus.result) p.resolve(m.d.responseData || {});
      else p.reject(Object.assign(new Error(`${m.d.requestType}: ${m.d.requestStatus.comment || m.d.requestStatus.code}`), { code: m.d.requestStatus.code }));
    }
  };
  ws.onclose = (ev) => {
    if (obs.ws !== ws) return;
    // 4009 = wrong password: say so instead of retrying silently forever
    log(ev.code === 4009 ? 'OBS refused the password (Tools > WebSocket Server Settings)' : `OBS not reachable at ${OBS_URL}, retrying`);
    obs.ws = null;
    setupError = '';
    forgetWarm();
    lookGeneration++;
    ++setupRun;
    clearTimeout(setupRetry);
    setReady(false);
    selectedProjector = null;
    programScene = null;
    for (const p of obs.pending.values()) p.reject(new Error('OBS closed'));
    obs.pending.clear();
    setTimeout(obsConnect, 3000);
  };
  ws.onerror = () => {};
}

// (audit 15 Nov 2026, F13) a request OBS never answers fails after 10 s instead of holding its caller (and pump()) for good
const OBS_TIMEOUT_MS = 10000;
const SETUP_RETRY_MS = 5000;
function request(requestType, requestData = {}) {
  return sendRequest(6, { requestType, requestData }, requestType);
}
function sendRequest(op, data, label) {
  return new Promise((resolve, reject) => {
    if (!obs.ws || obs.ws.readyState !== WebSocket.OPEN) return reject(new Error('OBS not connected'));
    const requestId = String(++obs.seq);
    const timer = setTimeout(() => {
      if (obs.pending.delete(requestId)) reject(new Error(`${label}: no answer from OBS in ${OBS_TIMEOUT_MS / 1000} s`));
    }, OBS_TIMEOUT_MS);
    const done = (fn) => (v) => { clearTimeout(timer); fn(v); };
    obs.pending.set(requestId, { resolve: done(resolve), reject: done(reject) });
    obs.ws.send(JSON.stringify({ op, d: { ...data, requestId } }));
  });
}

// Find the film item and make sure the live corner-pin filter exists (created once; the two fixed pins stay as
// a manual fallback but are switched off while the bridge drives the screen).
// OBS opens its WebSocket server while it is still starting and answers "not ready" until it has loaded, with no event
// once it has. So while OBS is connected and the bridge isn't ready, look again every few seconds (22 Dec 2026).
let setupRun = 0, setupRetry = 0, setupError = '';
async function setup() {
  const run = ++setupRun, ws = obs.ws;
  const current = () => run === setupRun && obs.ws === ws;
  clearTimeout(setupRetry);
  obs.setupAt = Date.now();
  try {
    if (COLLECTION && (await request('GetSceneCollectionList')).currentSceneCollectionName !== COLLECTION) return;
    if (!current()) return;
    if (localWorldSwitching && !(await roomBrowser(SCENE))?.world) {
      throw new Error('Cinema 3D World must use the selected Cinema URL in DinkDonk Cinema.');
    }
    if (!current()) return;
    const { sceneItemId } = await request('GetSceneItemId', { sceneName: SCENE, sourceName: FILM });
    const { filters } = await request('GetSourceFilterList', { sourceName: FILM });
    if (!current()) return;
    if (!filters.some((f) => f.filterName === FILTER)) {
      await request('CreateSourceFilter', { sourceName: FILM, filterName: FILTER, filterKind: 'shader_filter',
        filterSettings: { from_file: true, shader_file_name: SHADER, Antialias_Edges: true } });
      log(`created filter "${FILTER}" on "${FILM}"`);
    }
    if (!current()) return;
    const pin = filters.find(f => f.filterName === FILTER);
    if (pin && (!pin.filterSettings?.from_file || pin.filterSettings.shader_file_name !== SHADER)) {
      await request('SetSourceFilterSettings', { sourceName: FILM, filterName: FILTER,
        filterSettings: { from_file: true, shader_file_name: SHADER, Antialias_Edges: true }, overlay: true });
    }
    for (const f of filters) {
      if (!current()) return;
      if (f.filterName !== FILTER && f.filterEnabled && /corner pin/i.test(f.filterName)) {
        await request('SetSourceFilterEnabled', { sourceName: FILM, filterName: f.filterName, filterEnabled: false });
      }
    }
    if (!current()) return;
    await request('SetSourceFilterEnabled', { sourceName: FILM, filterName: FILTER, filterEnabled: true });
    if (!current()) return;
    const keyed = await keyedSetup().catch(() => false);
    if (!current()) return;
    await recoverWarm();
    if (!current()) return;
    obs.itemId = sceneItemId;
    obs.keyed = keyed;
    setupError = '';
    sent.quad = null;
    sent.film = null;
    const { currentProgramSceneName } = (localWorldSwitching || preshow) ? await request('GetCurrentProgramScene') : {};
    if (!current()) return;
    setReady(true);
    rememberProgram(currentProgramSceneName, true);
    if (preshow) await queueMediaWrite(async () => {
      const { sceneItems } = await request('GetSceneItemList', { sceneName: FILM });
      if (!current() || !obs.ready) return;
      const items = projectorSceneItems(sceneItems);
      const target = items.find(item => item.sceneItemEnabled);
      await setProjectorItems(items, target);
      preshow.syncSelection(selectedProjector === 'commercials');
    }).catch(e => log('projector setup:', e.message));
    if (!current()) return;
    for (const c of pages) wsSend(c, { obs: true, keyed: obs.keyed, projector: !!selectedProjector, projectorSource: selectedProjector });
    log(`ready: "${FILM}" is item ${sceneItemId} in "${SCENE}"${obs.keyed ? ' (film under the keyed auditorium)' : ''}`);
    pump();
  } catch (e) {
    if (!current()) return;
    if (setupError !== e.message) log(`not ready (${e.message}); is the cinema's scene collection loaded? Looking again every ${SETUP_RETRY_MS / 1000} s`);
    setupError = e.message;
    setupRetry = setTimeout(() => { if (obs.ws === ws && !obs.ready) setup(); }, SETUP_RETRY_MS);
  }
}

function setReady(on) {
  if (obs.ready === on) return;
  obs.ready = on;
  for (const c of pages) wsSend(c, { obs: on, keyed: on && obs.keyed, projector: on && !!selectedProjector, projectorSource: on ? selectedProjector : null });
}
// Brief 102: the auditorium's browser source in SCENE has an enabled colour key, and the film item is in SCENE too
const worldPage = /(?:^|[\\/])cinema-3d\.html$/i;
async function keyedSetup() {
  const items = (await request('GetSceneItemList', { sceneName: SCENE })).sceneItems || [];
  const film = items.find(i => i.sourceName === FILM);
  if (!film) return false;
  let aud;
  for (const item of items.filter(i => i.inputKind === 'browser_source')) {
    const { inputSettings } = await request('GetInputSettings', { inputName: item.sourceName });
    const page = inputSettings.is_local_file ? inputSettings.local_file : new URL(inputSettings.url || 'about:blank').pathname;
    if (localWorldSwitching && !productionWorld(inputSettings)) continue;
    if (!worldPage.test(page) && !/(?:^|[\\/])auditorium(?:-qa)?\.html$/i.test(page || '')) continue;
    if (aud) return false; // Multiple auditorium items: preserve the collection's order.
    aud = { ...item, world: worldPage.test(page) };
  }
  if (!aud) return false;
  // The world opens a true alpha aperture. No green filter on this source.
  const { filters } = aud.world ? { filters: [] } : await request('GetSourceFilterList', { sourceName: aud.sourceName });
  const keyed = aud.world || filters.some(f => f.filterEnabled && /color_key|chroma_key/.test(f.filterKind));
  if (keyed && film.sceneItemIndex > aud.sceneItemIndex) {
    await request('SetSceneItemIndex', { sceneName: SCENE, sceneItemId: film.sceneItemId, sceneItemIndex: aud.sceneItemIndex });
  }
  return keyed;
}
let layerRefresh = Promise.resolve();
function refreshLayer() {
  layerRefresh = layerRefresh.then(async () => {
    if (!obs.ready) return;
    const keyed = await keyedSetup();
    if (!obs.ready || obs.keyed === keyed) return;
    obs.keyed = keyed;
    for (const c of pages) wsSend(c, { obs: true, keyed, projector: !!selectedProjector, projectorSource: selectedProjector });
  }).catch(e => log('film layer check failed:', e.message));
}
// One hard cut to a scene: the transition is a Cut for this one switch and is put back 1.5 s later. A second cut inside
// those 1.5 s (a double Fly, audit 15 Nov 2026, F1) read our own "Cut" as the current transition and put Cut back for
// good; the real one is now kept in cutBack until it has been restored. A failed switch still puts it back.
let cutBack = null, cutBackTimer = 0, cutAfter = [];
async function transitionToRestore() {
  return cutBack || (await request('GetCurrentSceneTransition')).transitionName;
}
async function hardCut(sceneName, after) {
  await checkCinemaSwitch();
  const back = await transitionToRestore();
  cutBack = back;
  if (after) cutAfter.push(after);
  try {
    try { await request('SetCurrentSceneTransition', { transitionName: 'Cut' }); } catch (e) { log(`no Cut transition (${e.message}): using ${back}`); }
    await checkCinemaSwitch();
    if (!obs.ready) throw new Error('OBS not ready');
    await request('SetCurrentProgramScene', { sceneName });
  } finally {
    clearTimeout(cutBackTimer);
    cutBackTimer = setTimeout(async () => {
      const to = cutBack, fns = cutAfter;
      cutBack = null;
      cutAfter = [];
      try { await request('SetCurrentSceneTransition', { transitionName: to }); } catch (e) { log(`restore after the cut failed: ${e.message}`); }
      for (const fn of fns) { try { await fn(); } catch (e) { log(`after the cut: ${e.message}`); } }
    }, 1500);
  }
}
// T1's end (Brief 102): one hard cut to the fullscreen film scene; T1's last frame shows the film filling the frame
async function cutToFilm(dry) {
  const plan = { scene: FILM_SCENE, transition: await transitionToRestore() };
  if (!dry) {
    await checkCinemaSwitch();
    await checkMovieMpv();
  }
  if (dry) return { dry: true, ...plan };
  await hardCut(FILM_SCENE);
  return plan;
}
// page -> bridge shot requests (driver page only), answered on the same socket
async function onShot(socket, m) {
  const reply = (o) => wsSend(socket, { rid: String(m.rid || ''), ...o });
  if (!obs.ready) return reply({ ok: false, error: 'OBS not ready' });
  try {
    const r = m.shot === 'check-film' ? (await checkMovieMpv(), { scene: FILM_SCENE }) : m.shot === 'cut-film' ? await cutToFilm(!!m.dry) : m.shot === 'warm' ? await warmCinema() : m.shot === 'cut-cinema' ? await cutToCinema(!!m.dry) : null;
    if (!r) return reply({ ok: false, error: `unknown shot request ${m.shot}` });
    log(`shot ${m.shot}: ${JSON.stringify(r)}`);
    reply({ ok: true, ...r });
  } catch (e) {
    log(`shot ${m.shot} failed: ${e.message}`);
    reply({ ok: false, error: e.message });
  }
}

// ---------- page side: a minimal WebSocket server (text frames only) ----------
const pages = new Set();
let driver = null;   // the page whose corners we follow: the latest one to connect
const want = { film: false, quad: null };
const sent = { film: null, quad: null };
let busy = false;

const ownAddresses = () => new Set(['127.0.0.1', '::1', ...Object.values(os.networkInterfaces()).flat().map((i) => i.address)]);

// Lobby fly-through -> cinema (lobby page, POST /cut-to-cinema, body {dry?}): one hard cut to SCENE on the flight's last
// frame, where the lobby shows the auditorium's own picture: the transition is a Cut for this one switch and is put
// back right after. The auditorium source's settings are never touched here: changing any browser-source setting makes
// OBS reload the page (seen in the 7 Nov real-OBS test: black at the cut). Its "Refresh browser when scene becomes
// active" must be off for a seamless cut; if it is on, the cut still happens and the log says so.
// {dry: true} only reads what it would do.
async function cutToCinema(dry) {
  const aud = await roomBrowser(SCENE);
  const transitionName = await transitionToRestore();
  const prev = aud ? (await request('GetInputSettings', { inputName: aud.sourceName })).inputSettings || {} : {};
  const refreshOn = !!prev.restart_when_active;
  const plan = { scene: SCENE, auditorium: aud?.sourceName || null, transition: transitionName, refreshOn };
  if (dry) return { dry: true, ...plan };
  if (refreshOn) log(`warning: "${aud.sourceName}" has "Refresh browser when scene becomes active" on: it reloads at the cut`);
  await cutRoom(SCENE);
  return plan;
}

// Match the page inside the room's scene, including nested scenes and groups.
async function roomBrowser(target) {
  const lobby = target === LOBBY_SCENE;
  const lobbyPage = /(?:^|[\\/])(?:lobby|roxy)(?:-qa)?\.html$/i;
  const match = lobby ? lobbyPage : /(?:^|[\\/])auditorium(?:-qa)?\.html$/i;
  const seen = new Set();
  let cinemaFallback;
  async function walk(sceneName, group = false) {
    if (seen.has(sceneName)) return null;
    seen.add(sceneName);
    const { sceneItems } = await request(group ? 'GetGroupSceneItemList' : 'GetSceneItemList', { sceneName });
    for (const item of sceneItems) {
      if (item.inputKind !== 'browser_source') continue;
      const { inputSettings: cfg } = await request('GetInputSettings', { inputName: item.sourceName });
      const page = cfg.is_local_file ? cfg.local_file : URL.canParse(cfg.url) ? new URL(cfg.url).pathname : '';
      if (localWorldSwitching) {
        if (productionWorld(cfg)) return { ...item, home: sceneName, world: true };
        continue;
      }
      if (worldPage.test(page)) return { ...item, home: sceneName, world: true };
      if (match.test(page || '')) return { ...item, home: sceneName };
      // Older cinema collections can use a custom URL. Exclude an off-canvas lobby reference.
      if (!lobby && sceneName === target && !lobbyPage.test(page || '')) cinemaFallback ??= { ...item, home: sceneName };
    }
    for (const item of sceneItems) {
      if (!item.isGroup && item.sourceType !== 'OBS_SOURCE_TYPE_SCENE') continue;
      const found = await walk(item.sourceName, item.isGroup);
      if (found) return found;
    }
    return null;
  }
  return await walk(target) || cinemaFallback;
}

// Both directions share one queue and one owned item. Delayed teardown belongs to that exact warm-up.
let warm = null, warmTimer, warmQueue = Promise.resolve();
const cleanupErrors = new Set();
function forgetWarm() {
  clearTimeout(warmTimer);
  warm = null;
  cleanupErrors.clear();
}
function queueWarm(fn) {
  const next = warmQueue.then(fn);
  warmQueue = next.catch(() => {});
  return next;
}
function recoverWarm() {
  return queueWarm(async () => {
    try {
      await cleanupLeftovers();
      cleanupErrors.clear();
    } catch (e) {
      const kind = e.code || e.message;
      if (!cleanupErrors.has(kind)) log('warm-up leftover check:', e.message);
      cleanupErrors.add(kind);
    }
  });
}
function warmCinema() { return queueWarm(() => warmRoom(SCENE)); }
async function cutRoom(target) {
  return queueWarm(async () => {
    const item = warm?.target === target ? warm : null;
    await hardCut(target, () => queueWarm(() => unwarm(item)));
  });
}
async function cutToLobby(dry) {
  const plan = { scene: LOBBY_SCENE, lobby: (await roomBrowser(LOBBY_SCENE))?.sourceName, transition: await transitionToRestore() };
  if (dry) return { dry: true, ...plan };
  await cutRoom(LOBBY_SCENE);
  return plan;
}
function expireWarm(item, ms) {
  clearTimeout(warmTimer);
  warmTimer = setTimeout(() => queueWarm(() => unwarm(item)).catch(e => log('warm-up cleanup:', e.message)), ms);
}
async function unwarm(item) {
  if (!item || warm !== item) return;
  const { sceneUuid, sceneItemId } = item;
  try {
    const { sceneItems } = await request('GetSceneItemList', { sceneUuid });
    if (sceneItems.some(i => i.sceneItemId === sceneItemId && i.sourceUuid === item.sourceUuid)) {
      await request('RemoveSceneItem', { sceneUuid, sceneItemId });
      log('warm-up: taken out of "' + item.scene + '"');
    }
  } catch (e) {
    // 600 means the scene or item was already removed in OBS.
    if (e.code !== 600) {
      if (warm === item) expireWarm(item, 3000);
      throw e;
    }
  }
  if (warm === item) { clearTimeout(warmTimer); warm = null; }
}
async function warmRoom(target) {
  const { currentProgramSceneName: scene, currentProgramSceneUuid: sceneUuid } = await request('GetCurrentProgramScene');
  if (scene === target) return { skipped: 'the requested scene is already on' };
  if (warm?.target === target && warm.sceneUuid === sceneUuid) {
    expireWarm(warm, 120000);
    return { already: true };
  }
  if (warm && warm.target !== target) throw new Error('A warm-up for "' + warm.target + '" is in progress');
  await unwarm(warm);
  const source = await roomBrowser(target);
  if (!source) throw new Error(`No room browser source in "${target}"`);
  const { sourceName, sourceUuid } = source;
  // OBS can still report the outgoing browser active just after a cut. Hold our
  // own reference for the full warm-up even when the director reverses quickly.
  const { baseWidth } = await request('GetVideoSettings');
  // Send creation and positioning together. A lost bridge connection cannot interrupt the
  // client between the two. Keep the item disabled until it is at the cleanup marker.
  const inputVariables = { sceneItemId: 'sceneItemId' };
  const results = await sendRequest(8, { executionType: 0, haltOnFailure: true, requests: [
    { requestType: 'CreateSceneItem', requestData: { sceneUuid, sourceName, sceneItemEnabled: false }, outputVariables: inputVariables },
    { requestType: 'SetSceneItemTransform', inputVariables, requestData: { sceneUuid, sceneItemTransform: { positionX: baseWidth + 400, positionY: 0 } } },
    { requestType: 'SetSceneItemEnabled', inputVariables, requestData: { sceneUuid, sceneItemEnabled: true } }
  ] }, 'warm room').catch(e => {
    // OBS may have executed the batch even if its response timed out.
    void recoverWarm();
    throw e;
  });
  const sceneItemId = results?.[0]?.responseData?.sceneItemId;
  if (Number.isInteger(sceneItemId)) warm = { target, scene, sceneUuid, sceneItemId, sourceUuid };
  const failed = results?.find(r => !r.requestStatus.result);
  if (failed || results?.length !== 3 || !warm) {
    await unwarm(warm);
    if (!Number.isInteger(sceneItemId)) void recoverWarm();
    if (!failed) throw new Error('Incomplete warm-up batch response');
    throw new Error(`${failed.requestType}: ${failed.requestStatus.comment || failed.requestStatus.code}`);
  }
  expireWarm(warm, 120000);
  return { warmed: sourceName, scene };
}

// A bridge exit can leave an off-canvas reference saved in the collection. Remove only
// exact matches to a room's browser and warm position outside its home scene.
async function cleanupLeftovers() {
  const { scenes } = await request('GetSceneList');
  const homes = new Map();
  for (const target of [SCENE, LOBBY_SCENE]) {
    if (!scenes.some(s => s.sceneName === target)) continue;
    const source = await roomBrowser(target);
    if (source) homes.set(source.sourceUuid, source.home);
  }
  const { baseWidth } = await request('GetVideoSettings');
  for (const { sceneName, sceneUuid } of scenes) {
    const { sceneItems } = await request('GetSceneItemList', { sceneUuid });
    for (const it of sceneItems) {
      if (!homes.has(it.sourceUuid) || homes.get(it.sourceUuid) === sceneName) continue;
      const t = it.sceneItemTransform;
      if (t?.positionX !== baseWidth + 400 || t.positionY !== 0) continue;
      if (warm?.sceneUuid === sceneUuid && warm.sceneItemId === it.sceneItemId) continue;
      await request('RemoveSceneItem', { sceneUuid, sceneItemId: it.sceneItemId });
      log(`removed a leftover warm-up: "${it.sourceName}" in "${sceneName}"`);
    }
  }
}
const LOCAL_PAGE = { test(origin) {
  try {
    const url = new URL(origin);
    const local = /^(127\.0\.0\.1|localhost|[a-z0-9-]+\.localhost)$/i.test(url.hostname);
    return url.protocol === 'http:' && local &&
      (+url.port === cinemaPort || (!localWorldSwitching && /^187\d\d$/.test(url.port)));
  } catch { return false; }
}};
const EYE_ROOMS = [LOBBY_SCENE, SCENE];
const eyeLinksFile = path.join(__dirname, 'cache', 'eye-links-' + PORT + '.json');
let eyeLinks = new Set();
try {
  const saved = JSON.parse(fs.readFileSync(eyeLinksFile, 'utf8'));
  if (Array.isArray(saved)) eyeLinks = new Set(saved.filter(id => typeof id === 'string'));
} catch { /* first run */ }
let eyeWork = Promise.resolve();
function queueEyeWork(work) {
  const result = eyeWork.then(work);
  eyeWork = result.catch(() => {});
  return result;
}
async function eyePairs() {
  if (obs.ws?.readyState !== WebSocket.OPEN) throw new Error('Open OBS to configure linked eyes.');
  const { currentSceneCollectionName } = await request('GetSceneCollectionList');
  if (currentSceneCollectionName !== COLLECTION) throw new Error('Select DGG Cinema 3D in OBS.');
  const [{sceneItems:lobby}, {sceneItems:auditorium}] = await Promise.all(
    EYE_ROOMS.map(sceneName => request('GetSceneItemList', {sceneName})));
  const pairs = [];
  for (const item of lobby) {
    if (!/^(wasapi_process_output_capture|browser_source|ffmpeg_source|vlc_source|text_gdiplus(?:_v\d+)?|text_ft2_source(?:_v\d+)?)$/.test(item.inputKind || '') || !item.sourceUuid) continue;
    if (item.sourceName === 'Cinema 3D World' || /^(?:Fresh|Christmas) Cinema (?:Lobby|Auditorium) Browser$/.test(item.sourceName)) continue;
    const peers = auditorium.filter(peer => peer.sourceUuid === item.sourceUuid);
    if (peers.length !== 1 || lobby.filter(peer => peer.sourceUuid === item.sourceUuid).length !== 1) continue;
    pairs.push({id:item.sourceUuid,name:item.sourceName,items:[item,peers[0]]});
  }
  return pairs;
}
async function writeEye(index, item, enabled) {
  if (item.sceneItemEnabled !== enabled) await request('SetSceneItemEnabled', {
    sceneName:EYE_ROOMS[index], sceneItemId:item.sceneItemId, sceneItemEnabled:enabled,
  });
}
async function mirrorEye(event) {
  const index = EYE_ROOMS.indexOf(event.sceneName);
  const pairs = await eyePairs();
  const pair = pairs.find(p => p.items[index].sceneItemId === event.sceneItemId && eyeLinks.has(p.id));
  if (!pair || pair.items[index].sceneItemEnabled !== event.sceneItemEnabled) return;
  await writeEye(1-index, pair.items[1-index], event.sceneItemEnabled);
}
async function configureEyes(command) {
  const pairs = await eyePairs();
  if ('id' in command) {
    const pair = pairs.find(p => p.id === command.id);
    if (!pair || typeof command.linked !== 'boolean') throw new Error('Choose a shared browser, text, or audio/video source from the list.');
    const next = new Set(eyeLinks);
    if (command.linked) {
      const {currentProgramSceneName} = await request('GetCurrentProgramScene');
      const current = currentProgramSceneName === SCENE ? 1 : 0;
      await writeEye(1-current, pair.items[1-current], pair.items[current].sceneItemEnabled);
      next.add(pair.id);
    } else next.delete(pair.id);
    fs.mkdirSync(path.dirname(eyeLinksFile), {recursive:true});
    fs.writeFileSync(eyeLinksFile + '.tmp', JSON.stringify([...next]));
    fs.renameSync(eyeLinksFile + '.tmp', eyeLinksFile);
    eyeLinks = next;
  }
  return {sources:pairs.map(({id,name}) => ({id,name,linked:eyeLinks.has(id)}))};
}
function cutRoute(req, res, what = 'cut') {
  const from = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  const origin = req.headers.origin || '';
  const reply = (code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json', ...(LOCAL_PAGE.test(origin) ? { 'Access-Control-Allow-Origin': origin } : {}) });
    res.end(JSON.stringify(obj));
  };
  // only the standby pages on this PC: no phone on the LAN and no other web page may switch the stream's scene
  if (!ownAddresses().has(from) || (origin && !LOCAL_PAGE.test(origin))) return reply(403, { error: 'forbidden' });
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 1024) req.destroy(); });
  req.on('end', async () => {
    let b = {};
    try { b = body ? JSON.parse(body) : {}; } catch { /* empty */ }
    if (!obs.ready) return reply(503, { error: 'OBS not ready' });
    if (what === 'eyes') {
      try { return reply(200, await queueEyeWork(() => configureEyes(b || {}))); }
      catch (error) { return reply(409, { error: error.message }); }
    }
    if (what === 'film') {
      try {
        const r = await cutToFilm(!!b.dry);
        log(`cut to film: ${JSON.stringify(r)}`);
        return reply(200, r);
      } catch (e) {
        log(`cut to film failed: ${e.message}`);
        return reply(500, { error: e.message });
      }
    }
    // Manual bridge requests in a single-source collection. Shot T2 uses
    // cutToCinema directly, since it actually returns from Film fullscreen.
    try {
      const room = await roomBrowser(SCENE);
      if (room?.world) {
        if (what === 'warm' || what === 'warm-lobby') return reply(200, { already: true });
        if (!b.dry && !driver) return reply(503, { error: 'World page disconnected' });
        const cut = what === 'lobby' ? 'cut-to-lobby' : 'cut-to-cinema';
        const target = localWorldSwitching && what === 'lobby' ? LOBBY_SCENE : SCENE;
        if (!b.dry) {
          if (localWorldSwitching) {
            await queueWarm(async () => {
              if (!obs.ready || !driver || driver.destroyed) throw new Error('3D cinema source is disconnected');
              const { currentProgramSceneName } = await request('GetCurrentProgramScene');
              if (currentProgramSceneName !== target) await hardCut(target);
              else await checkCinemaSwitch();
              if (!driver || driver.destroyed) throw new Error('3D cinema source is reconnecting. Try again shortly.');
              wsSend(driver, { cut, manualRoom: true });
            });
          } else wsSend(driver, { cut });
        }
        return reply(200, { scene: target, cut, dry: !!b.dry });
      }
    } catch (e) {
      log('world room switch:', e.message);
      if (localWorldSwitching) return reply(503, { error: e.message });
    }
    if (localWorldSwitching) return reply(503, { error: 'The 3D browser source is missing from DinkDonk Cinema.' });
    if (what === 'warm' || what === 'warm-lobby') {
      try {
        const r = what === 'warm-lobby' ? await queueWarm(() => warmRoom(LOBBY_SCENE)) : await warmCinema();
        log(`warm-up: ${JSON.stringify(r)}`);
        return reply(200, r);
      } catch (e) {
        log(`warm-up failed: ${e.message}`);
        return reply(500, { error: e.message });
      }
    }
    try {
      const r = what === 'lobby' ? await cutToLobby(!!b.dry) : await cutToCinema(!!b.dry);
      log(`${r.dry ? 'dry cut' : 'cut'} to "${r.scene}"`);
      reply(200, r);
    } catch (e) {
      log(`room cut failed: ${e.message}`);
      reply(500, { error: e.message });
    }
  });
}

const projectorInputs = {
  mpvCinema: localWorldSwitching ? 'MPV2' : 'Fresh Cinema mpv',
  firefoxBrowserCinema: 'Fresh Cinema Firefox',
  commercials: 'Fresh Cinema Commercials',
};
const media = localWorldSwitching && process.env.CINEMA_PRESHOW_ROOT ? require('./local-carryover/preshow-media') : null;
let selectedProjector = null;
const projectorKey = item => Object.keys(projectorInputs).find(key => item?.sourceName === projectorInputs[key]);
const projectorSceneItems = items => items.filter(projectorKey);
const mpvAudio = 'MPV NET';

// In the 3D collection the same existing Movie inputs are used in the
// corner-pinned scene. Only the nested scene has a corner-pin filter.
async function configureMovieMpv(windowValue) {
  if (!localWorldSwitching) return;
  const { sceneItems } = await request('GetSceneItemList', { sceneName: FILM_SCENE });
  const video = sceneItems.find(item => item.sourceName === projectorInputs.mpvCinema);
  const audio = sceneItems.find(item => item.sourceName === mpvAudio);
  if (!video || !audio) throw new Error('Movie needs its original MPV2 video and MPV NET audio inputs.');
  if (windowValue) {
    const { inputSettings } = await request('GetInputSettings', { inputName: mpvAudio });
    if (inputSettings.window !== windowValue) {
      await request('SetInputSettings', { inputName: mpvAudio, inputSettings: { window: windowValue }, overlay: true });
    }
  }
  for (const item of [video, audio]) {
    if (!item.sceneItemEnabled) await request('SetSceneItemEnabled', {
      sceneName: FILM_SCENE, sceneItemId: item.sceneItemId, sceneItemEnabled: true
    });
  }
}
async function checkMovieMpv() {
  if (!localWorldSwitching) return;
  await checkCinemaSwitch();
  if (selectedProjector !== 'mpvCinema') throw new Error('Select Play mpv before transitioning to Movie.');
  const { configured, available } = await playerWindow({ sourceName: projectorInputs.mpvCinema }, 'mpvCinema');
  if (!available.length) throw new Error('Open the mpv.net movie window first.');
  const chosen = available.includes(configured) ? configured : available.length === 1 ? available[0] : null;
  if (!chosen) throw new Error('Choose the movie window in MPV2 properties.');
  if (chosen !== configured) await request('SetInputSettings', {
    inputName: projectorInputs.mpvCinema, inputSettings: { window: chosen }, overlay: true
  });
  await configureMovieMpv(chosen);
}
async function setProjectorItems(items, target) {
  const key = projectorKey(target);
  let audio;
  if (localWorldSwitching) {
    const { sceneItems } = await request('GetSceneItemList', { sceneName: FILM });
    audio = sceneItems.find(item => item.sourceName === mpvAudio);
    if (!audio && key === 'mpvCinema') throw new Error('MPV NET audio is missing from Film screen (src).');
  }
  for (const item of items) {
    if (item !== target && item.sceneItemEnabled) {
      await request('SetSceneItemEnabled', { sceneName: FILM, sceneItemId: item.sceneItemId, sceneItemEnabled: false });
    }
  }
  if (target && !target.sceneItemEnabled) {
    await request('SetSceneItemEnabled', { sceneName: FILM, sceneItemId: target.sceneItemId, sceneItemEnabled: true });
  }
  if (localWorldSwitching) {
    if (audio && audio.sceneItemEnabled !== (key === 'mpvCinema')) {
      await request('SetSceneItemEnabled', { sceneName: FILM, sceneItemId: audio.sceneItemId, sceneItemEnabled: key === 'mpvCinema' });
    }
  } else {
    const { sceneItems } = await request('GetSceneItemList', { sceneName: FILM_SCENE });
    for (const item of projectorSceneItems(sceneItems)) {
      const enabled = !!key && projectorKey(item) === key;
      if (item.sceneItemEnabled !== enabled) {
        await request('SetSceneItemEnabled', { sceneName: FILM_SCENE, sceneItemId: item.sceneItemId, sceneItemEnabled: enabled });
      }
    }
  }
  selectedProjector = key ?? null;
  for (const socket of pages) wsSend(socket, { obs: obs.ready, keyed: obs.keyed, projector: !!selectedProjector, projectorSource: selectedProjector });
}

async function playerWindow(input, key) {
  const exe = key === 'mpvCinema' ? /:(mpvnet|mpv)\.exe$/i : /:firefox\.exe$/i;
  const inputName = input.sourceName;
  const [{ propertyItems }, { inputSettings }] = await Promise.all([
    request('GetInputPropertiesListPropertyItems', { inputName, propertyName: 'window' }),
    request('GetInputSettings', { inputName }),
  ]);
  const available = propertyItems.filter(item => item.itemEnabled && exe.test(item.itemValue));
  return { configured: inputSettings.window, available: available.map(item => item.itemValue) };
}

async function chooseProjector(key) {
  if (!obs.ready) return false;
  const { sceneItems } = await request('GetSceneItemList', { sceneName: FILM });
  const inputs = projectorSceneItems(sceneItems);
  const target = inputs.find(item => projectorKey(item) === key);
  if (key !== 'none' && !target) return false;
  if (key === 'mpvCinema' || key === 'firefoxBrowserCinema') {
    const label = key === 'mpvCinema' ? 'mpv.net' : 'Firefox';
    const { configured, available } = await playerWindow(target, key);
    if (!available.length) throw new Error('Open a visible ' + label + ' window before selecting it.');
    let chosen = configured;
    if (!available.includes(configured)) {
      if (available.length > 1) throw new Error('Select the ' + label + ' window in OBS properties for ' + target.sourceName + '.');
      chosen = available[0];
      await request('SetInputSettings', { inputName: target.sourceName, inputSettings: { window: chosen }, overlay: true });
    }
    if (key === 'mpvCinema') await configureMovieMpv(chosen);
  }
  await setProjectorItems(inputs, target);
  pump();
  return true;
}

async function syncProjectorEyes(event) {
  if (!obs.ready) return;
  const { sceneItems } = await request('GetSceneItemList', { sceneName: FILM });
  const inputs = projectorSceneItems(sceneItems);
  const changed = inputs.find(item => item.sceneItemId === event.sceneItemId);
  if (!changed || changed.sceneItemEnabled !== event.sceneItemEnabled) return;
  const selected = inputs.find(item => item.sceneItemEnabled && projectorKey(item) === selectedProjector);
  const target = changed.sceneItemEnabled ? changed : selected ?? inputs.find(item => item.sceneItemEnabled);
  if (projectorKey(target) === (selectedProjector ?? undefined) && inputs.filter(item => item.sceneItemEnabled).length <= 1) return;
  await setProjectorItems(inputs, target);
  preshow.syncSelection(selectedProjector === 'commercials');
  pump();
}

const preshow = media?.createPreshowMedia({
  port: PORT, isReady: () => obs.ready,
  selectedSource: () => selectedProjector,
  async selectSource(key) {
    if (!await chooseProjector(key)) return false;
    preshow.syncSelection(false);
    return true;
  },
  select: on => on || selectedProjector === 'commercials' ? chooseProjector(on ? 'commercials' : 'none') : true,
});
let mediaWrite = Promise.resolve();
function queueMediaWrite(work) {
  const result = mediaWrite.then(work);
  mediaWrite = result.catch(() => {});
  return result;
}

const server = http.createServer((req, res) => {
  if (localWorldSwitching && req.headers.host !== '127.0.0.1:' + PORT) return res.writeHead(403).end();
  if (req.method === 'GET' && req.url === '/healthz' && loopback(req.socket.remoteAddress)) {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ service: 'cinema-obs-bridge', pid: process.pid, releaseId,
      obsReady: obs.ready, preshow: !!preshow }));
  }
  if (preshow && req.url.startsWith('/preshow/')) {
    const origin = req.headers.origin;
    if (!loopback(req.socket.remoteAddress) || (origin && origin !== bridgeOrigin)) {
      res.writeHead(403).end();
      return;
    }
    const route = () => preshow.route(req, res).catch(error => {
      log('Pre-show:', error.message);
      if (res.headersSent) return res.destroy();
      res.writeHead(500, {'Content-Type':'application/json'}).end(JSON.stringify({error:'Pre-show unavailable.'}));
    });
    if (req.method === 'POST') queueMediaWrite(route);
    else route();
    return;
  }
  if (req.method === 'GET' && /^\/film-frame(\?|$)/.test(req.url)) { filmFrameRoute(req, res); return; }
  if (req.method === 'GET' && req.url === '/program-scene' && localWorldSwitching) {
    const origin = req.headers.origin || '';
    const from = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
    if (!['127.0.0.1', '::1'].includes(from) || (origin && !LOCAL_PAGE.test(origin))) {
      return res.writeHead(403).end();
    }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
      ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}) });
    const page = programScene === SCENE ? 'auditorium' : programScene === LOBBY_SCENE ? 'lobby' : null;
    return res.end(JSON.stringify({ ready: obs.ready, worldConnected: !!driver && !driver.destroyed, scene: programScene, page }));
  }
  if (localWorldSwitching && req.method === 'POST' && req.url === '/linked-eyes') { cutRoute(req, res, 'eyes'); return; }
  if (req.method === 'POST' && req.url === '/cut-to-cinema') { cutRoute(req, res); return; }
  if (req.method === 'POST' && req.url === '/warm-cinema') { cutRoute(req, res, 'warm'); return; }
  if (req.method === 'POST' && req.url === '/warm-lobby') { cutRoute(req, res, 'warm-lobby'); return; }
  if (req.method === 'POST' && req.url === '/cut-to-lobby') { cutRoute(req, res, 'lobby'); return; }
  if (req.method === 'POST' && req.url === '/cut-to-film') { cutRoute(req, res, 'film'); return; }
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(`obs-bridge: OBS ${obs.ready ? 'ready' : 'not ready'}, ${pages.size} page(s), film ${want.film ? 'on' : 'off'}\n`);
});

server.on('upgrade', (req, socket) => {
  // only pages on this PC (OBS's own browser source): a phone on the LAN must not switch the film on and off
  const from = (socket.remoteAddress || '').replace(/^::ffff:/, '');
  const key = req.headers['sec-websocket-key'];
  // ... and only the standby pages: any other web page open on this PC could connect, become the driver and cut the
  // stream's scene (audit 15 Nov 2026, F4). Browsers always send Origin; the same rule as the HTTP routes (cutRoute).
  const origin = req.headers.origin || '';
  if ((localWorldSwitching && (req.headers.host !== '127.0.0.1:' + PORT || !LOCAL_PAGE.test(origin))) ||
      !ownAddresses().has(from) || !key || (origin && !LOCAL_PAGE.test(origin))) { socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.setNoDelay(true);
  pages.add(socket);
  driver = socket;
  wsSend(socket, { obs: obs.ready, keyed: obs.ready && obs.keyed, projector: !!selectedProjector, projectorSource: selectedProjector });
  if (localWorldSwitching && obs.ready && EYE_ROOMS.includes(programScene)) {
    wsSend(socket, { cut: programScene === LOBBY_SCENE ? 'cut-to-lobby' : 'cut-to-cinema' });
  }
  // (Brief 102) the scene may have been rearranged since setup: look again whenever a page connects
  if (obs.ready) refreshLayer();
  log(`page connected (${pages.size} open)`);
  let buf = Buffer.alloc(0);
  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    for (;;) {
      const f = readFrame(buf);
      if (!f) break;
      buf = buf.subarray(f.size);
      if (f.op === 1 && socket === driver) onPage(f.data.toString('utf8'), socket);
      else if (f.op === 8) { socket.end(Buffer.from([0x88, 0])); break; }
      else if (f.op === 9) socket.write(frame(f.data, 0xA));
    }
  });
  const gone = () => {
    if (!pages.delete(socket)) return;
    log(`page closed (${pages.size} open)`);
    if (socket !== driver) return;
    // the auditorium source shut down (scene switched away) or reloaded: no film floating over the next page
    driver = [...pages].pop() || null;
    want.film = false;
    pump();
  };
  socket.on('close', gone);
  socket.on('error', gone);
});

function readFrame(b) {
  if (b.length < 2) return null;
  const op = b[0] & 0x0f, masked = b[1] & 0x80;
  let len = b[1] & 0x7f, at = 2;
  if (len === 126) { if (b.length < 4) return null; len = b.readUInt16BE(2); at = 4; }
  else if (len === 127) { if (b.length < 10) return null; len = Number(b.readBigUInt64BE(2)); at = 10; }
  const mask = masked ? b.subarray(at, at + 4) : null;
  if (masked) at += 4;
  if (b.length < at + len) return null;
  const data = Buffer.from(b.subarray(at, at + len));
  if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
  return { op, data, size: at + len };
}

function frame(data, op = 0x1) {
  const len = data.length;
  const head = len < 126 ? Buffer.from([0x80 | op, len])
    : len < 65536 ? Buffer.from([0x80 | op, 126, len >> 8, len & 255])
    : Buffer.concat([Buffer.from([0x80 | op, 127]), (() => { const x = Buffer.alloc(8); x.writeBigUInt64BE(BigInt(len)); return x; })()]);
  return Buffer.concat([head, data]);
}
const wsSend = (socket, obj) => { if (!socket.destroyed) socket.write(frame(Buffer.from(JSON.stringify(obj)))); };

function onPage(text, socket) {
  let m;
  try { m = JSON.parse(text); } catch { return; }
  if (localWorldSwitching && ['lobby', 'aud'].includes(m.flightLanded)) {
    const destination = m.flightLanded === 'lobby' ? LOBBY_SCENE : SCENE;
    const origin = destination === SCENE ? LOBBY_SCENE : SCENE;
    queueWarm(async () => {
      if (obs.ready && socket === driver && programScene === origin) await hardCut(destination);
    }).catch(error => log('flight scene switch:', error.message));
    return;
  }
  if (typeof m.shot === 'string') { onShot(socket, m); return; }
  const ok = Array.isArray(m.quad) && m.quad.length === 4 && m.w > 0 && m.h > 0
    && m.quad.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (ok) {
    // viewport px -> the shader's -100..100 frame (Browser 3 fills the 2560x1440 canvas, so the viewport is the canvas)
    const [TL, TR, BR, BL] = m.quad.map(([x, y]) => [+(x / m.w * 200 - 100).toFixed(3), +(y / m.h * 200 - 100).toFixed(3)]);
    want.quad = { Top_Left_X: TL[0], Top_Left_Y: TL[1], Top_Right_X: TR[0], Top_Right_Y: TR[1],
      Bottom_Right_X: BR[0], Bottom_Right_Y: BR[1], Bottom_Left_X: BL[0], Bottom_Left_Y: BL[1] };
  }
  if (typeof m.film === 'boolean') want.film = m.film;
  pump();
}

// Latest-only: while one update is on its way to OBS, newer corners overwrite the waiting ones, so a slow OBS
// never builds a queue that plays back late.
async function pump() {
  if (busy || !obs.ready) return;
  const quadKey = want.quad && JSON.stringify(want.quad);
  const film = want.film && !!want.quad && (!media || !!selectedProjector);
  if (quadKey === sent.quad && film === sent.film) return;
  busy = true;
  try {
    // corners before the item shows, so the film never flashes at the previous shot's corners
    if (quadKey && quadKey !== sent.quad) {
      await request('SetSourceFilterSettings', { sourceName: FILM, filterName: FILTER, filterSettings: want.quad, overlay: true });
      sent.quad = quadKey;
    }
    if (film !== sent.film) {
      await request('SetSceneItemEnabled', { sceneName: SCENE, sceneItemId: obs.itemId, sceneItemEnabled: film });
      sent.film = film;
      log(`film ${film ? 'on' : 'off'}`);
    }
  } catch (e) {
    log(`update failed: ${e.message}`);
    // the film item or filter went away (renamed, other collection): look again, at most every 2 s
    if (obs.ws && Date.now() - obs.setupAt > 2000) { setReady(false); setup(); }
  } finally {
    busy = false;
  }
  if (obs.ready) setImmediate(pump);
}

// ---------- film colour for the screen glow (queue 58) ----------
// While the film is up, a tiny screenshot of the film source (96x54) about every 500 ms; its average colour goes to the
// auditorium pages, which tint the glow round the screen with it. The source is corner-pinned, so most of the frame is
// transparent: the average is weighted by alpha. Pages that don't know {glow} ignore it.
const GLOW_MS = 500;
let glowSent = '';
function pngPixels(buf) {
  // 8-bit RGB or RGBA PNG (what OBS writes) -> { w, h, bpp, px } with the row filters undone
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let at = 8, w = 0, h = 0, type = 0;
  const idat = [];
  while (at + 12 <= buf.length) {
    const len = buf.readUInt32BE(at), kind = buf.toString('latin1', at + 4, at + 8), body = buf.subarray(at + 8, at + 8 + len);
    if (kind === 'IHDR') {
      w = body.readUInt32BE(0); h = body.readUInt32BE(4); type = body[9];
      if (body[8] !== 8 || (type !== 2 && type !== 6) || body[12]) throw new Error(`PNG type ${type}/${body[8]} not handled`);
    } else if (kind === 'IDAT') idat.push(body);
    else if (kind === 'IEND') break;
    at += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3, stride = w * bpp, raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[row + x - bpp] : 0, b = y ? px[row - stride + x] : 0, c = x >= bpp && y ? px[row - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[row + x] = v & 255;
    }
  }
  return { w, h, bpp, px };
}
function averageColour({ w, h, bpp, px }) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < w * h * bpp; i += bpp) {
    const a = bpp === 4 ? px[i + 3] / 255 : 1;
    r += px[i] * a; g += px[i + 1] * a; b += px[i + 2] * a; n += a;
  }
  return n < 4 ? null : [r, g, b].map((c) => Math.round(c / n));   // under ~4 px of film in the frame: no reading
}
async function sampleGlow() {
  if (!obs.ready || !sent.film || !pages.size) return;
  const { imageData } = await request('GetSourceScreenshot', { sourceName: FILM, imageFormat: 'png', imageWidth: 96, imageHeight: 54 });
  const rgb = averageColour(pngPixels(Buffer.from(String(imageData).replace(/^data:[^,]*,/, ''), 'base64')));
  if (!rgb) return;
  const key = rgb.join(',');
  if (key === glowSent) return;
  glowSent = key;
  for (const c of pages) wsSend(c, { glow: rgb });
}
let glowFails = 0;
(function glowLoop() {
  sampleGlow().then(() => { glowFails = 0; }, (e) => { if (++glowFails === 1 || glowFails % 120 === 0) log(`film colour: ${e.message}`); })
    .finally(() => setTimeout(glowLoop, glowFails > 3 ? 5000 : GLOW_MS));
})();

// ---------- film preview (19 Dec 2026) ----------
// One small JPEG of the film per request, for pages that draw the screen themselves. Requests within 60 ms (several
// pages, or a page asking again at once) share one screenshot; one screenshot runs at a time.
const PREVIEW_SOURCE = process.env.OBS_PREVIEW_SOURCE || FILM_SCENE;
const preview = { w: 0, at: 0, jpg: null, job: null };
function filmFrame(w) {
  if (preview.jpg && preview.w === w && Date.now() - preview.at < 60) return Promise.resolve(preview.jpg);
  if (preview.job) return preview.job;
  preview.job = request('GetSourceScreenshot', { sourceName: PREVIEW_SOURCE, imageFormat: 'jpg', imageWidth: w,
    imageHeight: Math.round(w * 9 / 16), imageCompressionQuality: 70 })
    .then(({ imageData }) => {
      Object.assign(preview, { w, at: Date.now(), jpg: Buffer.from(String(imageData).replace(/^data:[^,]*,/, ''), 'base64') });
      return preview.jpg;
    })
    .finally(() => { preview.job = null; });
  return preview.job;
}
let previewFails = 0;
function filmFrameRoute(req, res) {
  const from = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  const origin = req.headers.origin || '';
  const cors = LOCAL_PAGE.test(origin) ? { 'Access-Control-Allow-Origin': origin } : {};
  // the same rule as the cut routes: the standby pages on this PC only
  if (!ownAddresses().has(from) || (origin && !LOCAL_PAGE.test(origin))) { res.writeHead(403, cors); res.end(); return; }
  if (!obs.ready) { res.writeHead(204, { ...cors, 'Cache-Control': 'no-store' }); res.end(); return; }
  const w = Math.max(160, Math.min(960, Math.round(Number(new URL(req.url, 'http://x').searchParams.get('w')) || 480)));
  filmFrame(w).then((jpg) => {
    previewFails = 0;
    res.writeHead(200, { ...cors, 'Content-Type': 'image/jpeg', 'Content-Length': jpg.length, 'Cache-Control': 'no-store' });
    res.end(jpg);
  }, (e) => {
    if (++previewFails === 1 || previewFails % 200 === 0) log(`film preview: ${e.comment || e.message || e}`);
    res.writeHead(503, { ...cors, 'Cache-Control': 'no-store' });
    res.end();
  });
}

server.listen(PORT, localWorldSwitching ? '127.0.0.1' : '0.0.0.0', () => {
  log('obs-bridge on :' + PORT + ' (pages on this PC only), OBS at ' + OBS_URL);
  obsConnect();
});
