'use strict';

const { execFile } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { promisify } = require('node:util');
const { sendVideo } = require('./video-response');

const run = promisify(execFile);
const videoTypes = { '.mp4': 'video/mp4', '.webm': 'video/webm' };
const videoType = (name) => videoTypes[path.extname(name).toLowerCase()];
const html = 'text/html; charset=utf-8';
const json = 'application/json; charset=utf-8';

function reply(req, res, code, type, body) {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(req.method === 'HEAD' ? undefined : body);
}

async function files(folder) {
  try {
    return (await fs.readdir(folder, { withFileTypes: true }))
      .filter(item => item.isFile() && videoType(item.name))
      .map(item => item.name).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return [];
    throw error;
  }
}

async function probeDuration(file) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', file], { timeout: 2000, windowsHide: true });
  const seconds = Number(stdout.trim());
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

async function readCommand(req) {
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return null;
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 4096) return null;
  }
  try { return JSON.parse(body); } catch { return null; }
}

function createPreshowMedia({ port, select, isReady, selectedSource = () => null, selectSource = async () => false, readDuration = probeDuration }) {
  const config = process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'DinkDonkCinemaUpdated', 'preshow-library.txt');
  const library = (async () => process.env.CINEMA_PRESHOW_ROOT || (config && (await fs.readFile(config, 'utf8').catch(() => '')).trim()) || '')();
  const durationCache = new Map();
  let inventoryRead = null;
  let inventoryExpires = 0;
  const session = randomUUID();
  let state = { mode: 'stop', revision: 0, session };
  const pending = [];
  let nextCueId = 1;
  let active = null;
  let progress = null;
  let held = false;
  let readyForMovie = false;
  let queueNote = '';

  async function trailerDuration(folder, name, added) {
    const file = path.join(folder, name);
    const stat = await fs.stat(file).catch(() => null);
    if (!stat) return null;
    added.set(name, stat.birthtimeMs || stat.mtimeMs);
    const key = [stat.size, stat.mtimeMs, stat.ctimeMs].join(':');
    const cached = durationCache.get(name);
    if (cached?.key === key) return cached.duration;
    // Cache the pending probe too so multiple panels share the same work.
    const duration = readDuration(file).catch(() => null);
    durationCache.set(name, { key, duration });
    return duration;
  }

  function mediaStatus(root) {
    return { ...state, progress: progress && Date.now()-progress.at < 5000 ? progress : null, selectedSource: selectedSource(), configured: !!root, ready: isReady(),
      queue: { pending, active, held, readyForMovie, note: queueNote } };
  }

  let commercialKey, averageCommercial;
  function inventory(root) {
    if (inventoryRead && Date.now() < inventoryExpires) return inventoryRead;
    inventoryExpires = Infinity;
    inventoryRead = (async () => {
      if (!root) return { commercialCount: 0, trailers: [], trailerDurations: {} };
      const [commercials, trailers] = await Promise.all(['videos', 'trailers'].map(name => files(path.join(root, name))));
      const present = new Set(trailers);
      for (const name of durationCache.keys()) if (!present.has(name)) durationCache.delete(name);
      const folder = path.join(root, 'trailers');
      const trailerDurations = Object.create(null);
      const added = new Map();
      let index = 0;
      async function probe() {
        while (index < trailers.length) {
          const name = trailers[index++];
          const seconds = await trailerDuration(folder, name, added);
          if (seconds !== null) trailerDurations[name] = seconds;
        }
      }
      await Promise.all(Array.from({ length: Math.min(4, trailers.length) }, probe));
      const newest = trailers.slice().sort((a, b) => (added.get(b) || 0) - (added.get(a) || 0)).slice(0, 7);
      // Probe once per inventory change. Break selection stays random in the player.
      const key = commercials.join('\n');
      if (key !== commercialKey) {
        const durations = [];
        let next = 0;
        const sample = commercials.filter((_,i)=>i % Math.max(1,Math.ceil(commercials.length/16)) === 0);
        await Promise.all(Array.from({length:3},async()=>{
          while(next < sample.length) {
            const seconds = await readDuration(path.join(root,'videos',sample[next++])).catch(()=>null);
            if(seconds) durations.push(seconds);
          }
        }));
        averageCommercial = durations.length ? durations.reduce((sum,n)=>sum+n,0)/durations.length : null;
        commercialKey = key;
      }
      return { commercialCount: commercials.length, averageCommercial, trailers, trailerDurations, newest };
    })().then(data => {
      inventoryExpires = Date.now() + 15_000;
      return data;
    }, error => {
      inventoryExpires = 0;
      throw error;
    });
    return inventoryRead;
  }

  function set(mode, fields = {}) {
    progress = null;
    state = { mode, revision: state.revision + 1, session, ...fields };
  }

  function interruptQueue() {
    if (active || pending.length) held = true;
    active = null;
    readyForMovie = false;
    queueNote = '';
  }

  function syncSelection(selected) {
    if (selected && state.mode === 'stop') set('shuffle');
    else if (!selected && state.mode !== 'stop') {
      interruptQueue();
      set('stop');
    }
  }

  async function validateCue(root, cue) {
    if (!root) return 'Set the local pre-show library first.';
    if (cue.kind === 'trailer' && !(await files(path.join(root, 'trailers'))).includes(cue.name)) return 'That trailer is no longer in the folder.';
    if (cue.kind === 'break' && !(await files(path.join(root, 'videos'))).length) return 'No commercials in the videos folder.';
    return null;
  }

  async function startNext(root, { keepProjector = false } = {}) {
    const cue = pending[0];
    if (!cue) return 'Add a cue first.';
    const error = await validateCue(root, cue);
    if (error) return error;
    const projectorAlreadySelected = keepProjector && isReady() && selectedSource() === 'commercials';
    if (!projectorAlreadySelected && !await select(true)) return 'Pre-show media is unavailable. Check OBS and the bridge.';
    active = pending.shift();
    held = false;
    readyForMovie = false;
    queueNote = '';
    set(active.kind, { ...(active.name && { name: active.name }), ...(active.count && { count: active.count }) });
    return null;
  }

  async function finishCue(root, { failed = false, skipped = false } = {}) {
    const wasQueued = !!active;
    active = null;
    if (wasQueued && failed) {
      held = true;
      queueNote = 'The cue could not play. Check the source, then play the next cue.';
    } else if (wasQueued && !held && pending.length) {
      try { queueNote = await startNext(root, { keepProjector: true }) || ''; }
      catch { queueNote = 'Pre-show media is unavailable. Check OBS and the bridge.'; }
      if (!queueNote) return;
      held = true;
    } else if (wasQueued && !failed && !pending.length) {
      held = false;
      readyForMovie = true;
      queueNote = '';
    }
    set('stop', wasQueued ? {} : { notice: failed ? 'Trailer could not play.' : skipped ? '' : 'Trailer finished.' });
    try {
      if (!await select(false) && wasQueued) queueNote ||= 'Could not hide the projector source in OBS.';
    } catch {
      if (wasQueued) queueNote ||= 'Could not hide the projector source in OBS.';
    }
  }

  async function changeQueue(root, command) {
    switch (command?.action) {
      case 'add': {
        if (pending.length >= 24) return 'The queue can hold 24 upcoming cues.';
        const { kind, name, count } = command;
        if (!['trailer', 'break', 'psa'].includes(kind)) return 'Choose a trailer, commercials, or the phone PSA.';
        if (kind === 'break' && (!Number.isInteger(count) || count < 1 || count > 5)) return 'Choose 1 to 5 commercials.';
        const cue = { id: nextCueId, kind, ...(kind === 'trailer' && { name }), ...(kind === 'break' && { count }) };
        const error = await validateCue(root, cue);
        if (error) return error;
        nextCueId++;
        pending.push(cue);
        readyForMovie = false;
        return null;
      }
      case 'play':
        if (active) return 'A queued cue is already playing. Use Skip or wait for it to finish.';
        return startNext(root);
      case 'hold':
        if (!active || typeof command.on !== 'boolean') return 'Start a queued cue first.';
        held = command.on;
        return null;
      case 'skip':
        if (active) { await finishCue(root, { skipped: true }); return null; }
        return 'Start a queued cue first.';
      case 'reset': {
        interruptQueue();
        pending.length = 0;
        held = false;
        set('stop');
        try {
          if (!isReady() || !await selectSource('none')) queueNote = 'Could not hide the projector in OBS.';
        } catch { queueNote = 'Could not hide the projector in OBS.'; }
        return queueNote || null;
      }
      case 'clear':
        pending.length = 0;
        queueNote = '';
        return null;
      case 'remove':
      case 'up':
      case 'down': {
        const index = pending.findIndex(cue => cue.id === command.id);
        if (index < 0) return 'That cue already changed.';
        const other = index + (command.action === 'up' ? -1 : 1);
        if (command.action === 'remove') pending.splice(index, 1);
        else if (other >= 0 && other < pending.length) [pending[index], pending[other]] = [pending[other], pending[index]];
        queueNote = '';
        return null;
      }
      default: return 'Choose a pre-show queue action.';
    }
  }

  async function route(req, res) {
    const address = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
    const host = req.headers.host;
    const local = (address === '127.0.0.1' || address === '::1') && [`127.0.0.1:${port}`, `localhost:${port}`].includes(host);
    const out = (code, body) => reply(req, res, code, json, JSON.stringify(body));
    if (!local || (req.headers.origin && req.headers.origin !== `http://${host}`)) return out(403, { error: 'Local cinema controls only.' });
    const route = new URL(req.url, `http://${host}`).pathname;
    const root = await library;
    if (req.method === 'POST' && route === '/preshow/source') {
      const command=await readCommand(req);
      if (!['firefoxBrowserCinema','mpvCinema','none'].includes(command?.source)) return out(400,{error:'Choose Firefox, mpv or stop.'});
      try {
        if (!await selectSource(command.source)) return out(503,{error:'Capture unavailable. Check its OBS source name.'});
      } catch (error) { return out(409, { error: error.message }); }
      interruptQueue();
      return out(200,{selectedSource:selectedSource()});
    }
    if (req.method === 'POST' && route === '/preshow/queue') {
      const command = await readCommand(req);
      try {
        const error = await changeQueue(root, command);
        return error ? out(409, { error }) : out(200, mediaStatus(root));
      } catch {
        return out(503, { error: 'Could not update the queue. Check OBS and the bridge.' });
      }
    }
    if (req.method === 'POST' && route === '/preshow/state') {
      const command = await readCommand(req);
      if (!['shuffle', 'trailer', 'stop'].includes(command?.mode)) return out(400, { error: 'Choose commercials, a trailer, or stop.' });
      const { mode, name } = command;
      if (!root) return out(503, { error: 'Set the local pre-show library first.' });
      if (mode === 'trailer' && !(await files(path.join(root, 'trailers'))).includes(name)) return out(404, { error: 'That trailer is no longer in the folder.' });
      if (mode === 'shuffle' && !(await files(path.join(root, 'videos'))).length) return out(404, { error: 'No commercials in the videos folder.' });
      if (!await select(mode !== 'stop')) return out(503, { error: 'Retro Commercials is unavailable. Check OBS and the bridge.' });
      interruptQueue();
      set(mode, mode === 'trailer' ? { name } : {});
      return out(200, state);
    }
    if (req.method === 'POST' && route === '/preshow/progress') {
      const event = await readCommand(req);
      if (active && event?.session === state.session && event.revision === state.revision &&
          Number.isFinite(event.remaining) && event.remaining >= 0) {
        progress = { remaining: event.remaining, clips: Math.max(0, Math.min(4, Math.floor(event.clips)||0)),
          paused: !!event.paused, at: Date.now() };
      }
      return out(200, {});
    }
    if (req.method === 'POST' && route === '/preshow/finished') {
      const event = await readCommand(req);
      const sameSession = event?.session === state.session || (!active && state.mode === 'trailer' && event?.session === undefined);
      if ((active || state.mode === 'trailer') && sameSession && event?.revision === state.revision) {
        await finishCue(root, { failed: event.failed === true });
      }
      return out(200, state);
    }
    if (!['GET', 'HEAD'].includes(req.method)) return out(405, { error: 'Method not allowed.' });
    if (route === '/preshow/control') {
      return reply(req, res, 200, html, await fs.readFile(path.join(__dirname, 'preshow-control.html')));
    }
    if (route === '/preshow/state') return out(200, state);
    if (route === '/preshow/status') return out(200, mediaStatus(root));
    if (route === '/preshow/library') {
      const data = await inventory(root);
      return out(200, { ...mediaStatus(root), ...data });
    }
    if (!root) return out(404, { error: 'No local pre-show library configured.' });
    if (route === '/preshow/player') {
      return reply(req, res, 200, html, await fs.readFile(path.join(root, 'player.html')));
    }
    if (route === '/preshow/playlist.js') {
      const clips = await files(path.join(root, 'videos'));
      return reply(req, res, 200, 'text/javascript; charset=utf-8', `window.commercialFiles = ${JSON.stringify(clips)};`);
    }
    const clip = /^\/preshow\/(videos|trailers)\/([^/]+)$/.exec(route);
    if (clip) {
      const name = decodeURIComponent(clip[2]);
      const folder = path.join(root, clip[1]);
      if (videoType(name) && (await files(folder)).includes(name)) return sendVideo(req, res, path.join(folder, name), videoType(name));
    }
    return out(404, { error: 'Not found.' });
  }

  return { route, syncSelection, mode: () => state.mode };
}

module.exports = { createPreshowMedia };
