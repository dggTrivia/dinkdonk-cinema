'use strict';

// Shared, persistent room state for the lobby and the auditorium (web/PLAN-shared-rooms.md). Node only: both
// standby-server.js (one room) and the hosted web/server.js (one room per invite key) load it.
//
// The server decides WHAT happens: who walks in (the tag / everyone filter, crowd rules, caps), each walker's random
// choices (room, detour, a seed for everything else), auditorium seats and the queue outside, the director's
// follows, and what is in the room right now. Every screen of the room gets the same events and draws them its own
// way. The state keeps going while no screen is open (chat keeps filling the room) and is saved to disk.
//
// Screens that use it (pages with window.DD_ROOM_PAGE, see shared/cinema.js) subscribe to GET /ctl/room and get:
//   {t:'snapshot', page, roster, director, show?, settings, lead}   at once, and after every reconnect
//   {t:'walk', page, e, again, follow, say}   a chatter walks in (again: already in the room, talks)
//                                             (auditorium entries with e.hold are still walking the lobby to screen
//                                             door 1: their walk comes once a lobby screen saw them go through it)
//   {t:'seat', page, nick, seat}              auditorium: someone waiting outside got a seat
//   {t:'remove', page, nick, why}             the server took someone out: why cap, panel, queue full, quiet,
//                                             kicked / home (auditorium), left (a lobby screen saw them leave)
//   {t:'follow', page, nick}                  director: follow this chatter now (the panel's "follow someone")
//   {t:'lead', page, id}                      which screen leads page-local randomness (the usher's kicks)
//   {t:'clear', page}                         panel: Clear lobby / Reset auditorium
//   {t:'peek', page, spot}                    lobby director: look at a spot for at most 7 s (queue 56: wcat, eatfresh,
//                                             sign, cashiers, snack, usher, poster1-3, cat, shelter)
//   {t:'gag', page, kind:'stall', a, b, seed} lobby: two chatters squeeze into one restroom stall (queue 57; the
//                                             director follows a for at most 30 s)
//   {t:'show', page, show, now}               auditorium: the panel's screen picker / litter toggle, or the house
//                                             reached 60% (show.fullAt starts the litter clock; now = server clock)
// Older screens keep using /ctl/events only; nothing here changes what they get.

const fs = require('node:fs');
const path = require('node:path');
const HouseNotice = require('./house-notice');
const blockedCinemaAvatars = new Set(require('./avatar-blocklist.json'));
const {createDesk} = require('./discussion');

const LOBBY = { CAP: 40, HARD_CAP: 55, CROWD: 40 };              // lobby.html CAP, HARD_CAP, CROWD
const ARRIVAL_QUIET_MS = 15 * 60_000;
const MISSING_LOBBY_VISIT_MS = 60_000;
const CINEMA_JOIN = /^!cinema(?:\s|$)/i;
const AUD = { MAX_QUEUE: 270, QUEUE_QUIET_MS: 10 * 60000 };       // auditorium.html MAX_QUEUE, QUEUE_QUIET_MS
// 14 Nov 2026 (owner): with no lobby screen open nobody in the lobby moves, so the room kept 40 chatters "at the
// usher gate" for up to 73 min (crowd thinning held new arrivals back meanwhile) and the next screen to open sent
// them all to the usher at once. While no lobby screen is open, a chatter quiet for this long has gone inside.
const LOBBY_STALE_MS = 10 * 60000;
// One place (owner, 21 Dec 2026, option C): screen door 1 in the lobby opens onto the auditorium's corridor. A chatter
// who gets an auditorium seat walks the lobby to door 1 and comes down the corridor only once a lobby screen saw them
// go through it ('left' with door 1); everyone else in the lobby takes screen 2 or 3. The held auditorium entry
// (e.hold = the latest release time) is let in anyway once the lobby walker is gone another way (cap, panel, clear),
// when no lobby screen is open, or after HALL_HOLD_MS.
const HALL_HOLD_MS = 8 * 60000;
const HALL_DOOR = 0;                       // lobby roomIndex of screen door 1 (cinema-3d.html layout 3: index % 3 === 0)
const OTHER_DOORS = [1, 2, 4];             // the rooms that land on screens 2 and 3 (4 % 3 === 1)
const LITTER_FULL = 0.6;                                           // auditorium litter: its clock starts at 60% seated
const SCREENS = ['auto', 'upnext', 'loading', 'audience', 'film'];  // panel picker (charts, curtains removed 29 Nov 2026)
const AVATAR_BLOCK = new Set(['JARVIS']);                          // shared/cinema.js AVATAR_BLOCK
// auditorium.html YEE_EMOTES: the front ("wheelchair") row is theirs
const YEE_EMOTES = new Set(['YEE', 'diNoThanks', 'YeeMODS', 'YeeLaugh', 'YeeSmug', 'nathanYee', 'TeddYEE', 'ComfYEE',
  'diNOWAY', 'YEEHAW', 'FeelsPeekMan', 'KYEK', 'YAM']);
// the panel's Reeducate (owner, 16 Nov 2026; after DSA's "ideological emote correction"): each Yee emote's Pepe
const PEPE_OF = { YEE: 'PEPE', diNoThanks: 'NoThanks', YeeMODS: 'pepeMODS', YeeLaugh: 'PepeLaugh', YeeSmug: 'pepeSmug',
  nathanYee: 'nathanPEPE', TeddYEE: 'TeddyPepe', ComfYEE: 'pepoComfy', diNOWAY: 'monkaS', YEEHAW: 'PARDNER',
  FeelsPeekMan: 'FeelsBadMan', KYEK: 'KEK', YAM: 'pepeJAM' };
// a Pepe look (the Reeducate seat move spares these): the Pepe versions above and anything pepe/pepo by name
// every Pepe-type DGG emote (green frog faces, picked by looking at all 325 DGG emotes, 16 Nov 2026): a converted Pepe
// never kicks one of these out of their seat (owner: "only non pepe")
const PEPE_LOOK = new Set([...Object.values(PEPE_OF),
  'ALO', 'CamOnIngerland', 'ChokeDank', 'COGGERS', 'COPIUM', 'DankWave', 'DinkDonk', 'FeelsBadMan', 'FeelsBirthdayMan', 'FeelsGimiMan', 'FeelsGoodMan', 'FeelsOkayMan', 'FeelsOrbMan', 'FeelsStrongMan', 'FeelsWeirdMan', 'Fishge', 'FLIPMYBURGER', 'GAMBA', 'guh', 'Hmm', 'KEK', 'Looking', 'MILKERINO', 'monkaS', 'monkaSMEGA', 'monkaVIRUS', 'nathanPEPE', 'NODDERS', 'NOPERS', 'NoThanks', 'OhBrother', 'OkaygeBusiness', 'PARDNER', 'peepoHug', 'peepoRiot', 'peepoShy', 'PEPE', 'PepeHands', 'pepeJAM', 'PepeLaugh', 'pepeMODS', 'pepeSmug', 'PepeSteer', 'pepeW', 'pepoComfy', 'PepoG', 'PepOk', 'PepoPunch', 'PepoThink', 'PepoTurkey', 'PepoTurtle', 'PepoWant', 'POGGERS', 'REE', 'Smadge', 'smolguh', 'Stare', 'Susge', 'TeddyPepe', 'widepeepoHappy']);
const isPepeLook = (name) => !!name && (PEPE_LOOK.has(name) || /pep[eo]/i.test(name));
const ROW_WEIGHT = { B: 0.5, C: 0.8, D: 1.1, E: 1.4, F: 1.5, G: 1.3, H: 1, I: 0.8 };
const OUTSIDE = new Set(['street', 'ticket line']);                // lobby statusOf() values counted as "outside"
const URL_RE = /\bhttps?:\/\/\S+|\bwww\.\S+/gi;
const PAGES = ['lobby', 'auditorium'];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rand = (a, b) => a + Math.random() * (b - a);

// emotes of our own next to DGG's (shared/core.js LOCAL_EMOTES): MOPPING = the cpMOP penguin (owner, 11 Nov 2026)
const LOCAL_EMOTES = new Set(['MOPPING']);
// same as shared/core.js tokenize(): the emote names a message uses, in order
function messageEmotes(text, names) {
  const out = [];
  for (const part of String(text || '').replace(URL_RE, ' ').split(/\s+/)) {
    if (!part) continue;
    const [base, ...mods] = part.split(':');
    if ((names.has(base) || LOCAL_EMOTES.has(base)) && mods.every((m) => /^[a-z]+$/.test(m))) out.push(base);
  }
  return out;
}
// the fields of a DGG MSG the pages need to rebuild the message (shared/core.js parseMessage)
function slimMsg(d, text) {
  const s = { nick: String(d.nick || '').slice(0, 25), data: String(text ?? d.data ?? '').slice(0, 512) };
  if (Array.isArray(d.features)) s.features = d.features.filter((f) => typeof f === 'string').slice(0, 12);
  if (Array.isArray(d.roles)) s.roles = d.roles.filter((f) => typeof f === 'string').slice(0, 12);
  const tier = d.subscription?.tier ?? d.subTier;
  if (Number.isFinite(tier)) s.subTier = tier;
  return s;
}
function tagMatcher(tag) {
  if (!tag) return () => true;
  const re = new RegExp(`(^|[^a-z0-9_])@?${tag.replace(/[^a-z0-9_]/gi, '')}(?![a-z0-9_])`, 'i');
  return (nick, text) => nick.toLowerCase() === tag.toLowerCase() || re.test(text || '');
}

// seats from the auditorium's layout JSON (three-aud-life.js builds the same list): id "F:main:7.25"
function seatsFromLayout(file) {
  try {
    const L = JSON.parse(fs.readFileSync(file, 'utf8'));
    const seats = [];
    for (const [ri, r] of L.rows.entries()) {
      for (const [block, us] of Object.entries(r.seat_u_by_block || {})) {
        for (const u of us) seats.push({ id: `${r.row}:${block}:${u}`, row: r.row, ri, u, block });
      }
    }
    return seats;
  } catch { return null; }
}

/**
 * createRoom({ file, layoutFile, emoteNames, log })
 *   file        where the state is saved (JSON), or null
 *   layoutFile  roxy3d/qa11/cinema_layout_16.json (auditorium seats)
 *   emoteNames  () => Set of DGG emote names (may be empty until the emote list loaded)
 *   idleMs      no screen open for this long: the room starts over and takes nobody from chat until a screen opens
 *               (0 = never; the hosted server keeps its own clock for all its rooms), onIdle() is told
 */
function createRoom({ file = null, layoutFile = null, emoteNames = () => new Set(), log = () => {}, crowd = () => undefined, lobbyQueue = false, fresh = false, specialActive = () => false, idleMs = 0, onIdle = null } = {}) {
  const arrivals = new Map();
  let nextArrivalOrder = 0;
  const missingLobbyVisits = new Map();
  const blockedAvatar = name => AVATAR_BLOCK.has(name) || (lobbyQueue && blockedCinemaAvatars.has(name));
  let lastArrivalPreview;
  let intakeOpen = true, entranceOpen = false, nextEntrance = 0, burstLeft = 0;
  let fastFill = false;
  let showResetAt = lobbyQueue ? Date.now() : 0;
  let seats = null;
  const getSeats = () => (seats ||= (layoutFile && seatsFromLayout(layoutFile)) || null);

  const freshDirector = () => ({ on: true, every: 150, zoom: 1.85, wantNext: false, nextAt: Date.now() + rand(45, 75) * 1000 });
  const freshShow = () => ({ phase: 'seating', shot: 'push', lightsOn: false, house: '', houseOut: false,
    auto: true, screen: 'auto', noticeText: '', intermissionUntil: 0, litter: true, fullAt: 0 });
  const state = {
    v: 1,
    settings: { tag: 'arealhumanbean', fromPanel: false },
    pages: {
      lobby: { roster: [], director: freshDirector() },
      auditorium: { roster: [], director: freshDirector(), show: freshShow() },
    },
  };
  // chat memory (not saved): last emotes and room per nick, like shared/cinema.js
  const lastEmotes = new Map();
  const roomOf = new Map();
  const arrivalAvatar = (key, guest) => guest.lockedAvatar ?? guest.recoveredAvatar ?? lastEmotes.get(key)?.[0];
  const remember = (map, key, value) => { map.delete(key); map.set(key, value); if (map.size > 4000) map.delete(map.keys().next().value); };
  // latest screen reports, per page: { id, at, chatters } (only the leading screen's)
  const reports = { lobby: null, auditorium: null };
  // room-mode screens: page -> Map(id -> { send, obs, since })
  const subs = { lobby: new Map(), auditorium: new Map() };
  const lead = { lobby: null, auditorium: null };

  // ---------- saving ----------
  let dirty = false;
  let saveTimer = null;
  let closed = false;   // its place is taken by a new room: nothing late may write to the file any more
  function changed() {
    if (closed) return;
    dirty = true;
    if (!file || saveTimer) return;
    saveTimer = setTimeout(save, 3000);
  }
  // Windows: a virus scanner or the search indexer can hold the file for a moment, so the rename fails with EPERM/EBUSY
  // (seen on the live server, 15 Nov 2026); a few quick retries (at most 250 ms) get past it, also for the last save
  // when the server stops
  function renameRetry(from, to) {
    for (let i = 0; ; i++) {
      try { fs.renameSync(from, to); return; } catch (e) {
        if (i >= 4 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25 * (i + 1));
      }
    }
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!file || !dirty) return;
    dirty = false;
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(`${file}.tmp`, JSON.stringify(state));
      renameRetry(`${file}.tmp`, file);
    } catch (e) {
      // (audit 15 Nov 2026, F11) still unsaved: try again in 10 s instead of waiting for the next change
      dirty = true;
      log(`room: save failed: ${e.message} (trying again in 10 s)`);
      if (!closed) saveTimer = setTimeout(save, 10000);
    }
  }
  function load() {
    if (!file) return;
    try {
      const s = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (s?.v !== 1 || !s.pages) return;
      if (!lobbyQueue && !fresh && Array.isArray(s.away)) {
        state.away = s.away;
        trimAway();
      }
      if (s.settings && typeof s.settings === 'object') Object.assign(state.settings, s.settings);
      if (Number.isFinite(s.seen)) state.seen = s.seen;
      if (s.asleep === true && idleMs) state.asleep = true;
      if (Number.isFinite(s.cataclysm?.at)) state.cataclysm = { at: s.cataclysm.at, repair: Number(s.cataclysm.repair) || 0, hall: Number(s.cataclysm.hall) || 0 };
      for (const p of PAGES) {
        const src = s.pages[p];
        if (!src) continue;
        if (p === 'auditorium' && !lobbyQueue && !fresh && src.show?.houseOut && Array.isArray(src.out?.list)) {
          state.pages[p].out = { at: Number(src.out.at) || 0, list: src.out.list.filter(e => e && typeof e.key === 'string') };
        }
        if (src.director) Object.assign(state.pages[p].director, src.director, { wantNext: false });
        // A fresh local movie night keeps host preferences but starts with empty rooms and the default show.
        if (lobbyQueue) {
          Object.assign(state.pages[p].director, { on: true, nextAt: freshDirector().nextAt });
          continue;
        }
        if (!fresh && Array.isArray(src.roster)) state.pages[p].roster = src.roster.filter((e) => e && typeof e.key === 'string');
        if (p === 'auditorium' && src.show) {
          const { shadowRound, singAlongAt, ...show } = src.show;   // (both retired 29 Nov 2026)
          Object.assign(state.pages[p].show, show);
          if (fresh) state.pages[p].show.houseOut = false;
          if (!SCREENS.includes(state.pages[p].show.screen) && state.pages[p].show.screen !== 'notice') state.pages[p].show.screen = 'auto';
        }
      }
      if (!lobbyQueue) state.settings.joinCommand = false;   // (!cinema is a rule of the queue)
      if (lobbyQueue || fresh) { changed(); return; }
      log(`room: loaded ${state.pages.lobby.roster.length} in the lobby, ${state.pages.auditorium.roster.length} in the auditorium`);
    } catch { /* first start */ }
  }
  load();
  const discussion = createDesk(emitShow);
  const publicShow = () => ({...state.pages.auditorium.show, discussion:discussion.projector()});

  // The cataclysm (queue 140): when it began and when Repair was pressed, for both rooms (shared/cataclysm.js works out the rest)
  const REPAIRED_MS = 7000;
  function quake() {
    const c = state.cataclysm;
    if (c?.repair && Date.now() - c.repair > REPAIRED_MS) delete state.cataclysm;
    return state.cataclysm ? { ...state.cataclysm } : null;
  }
  // -> why not, or undefined
  function setQuake(on) {
    const c = quake();
    if (on && showBusy(Date.now())) return 'Wait for the playing show to finish.';
    if (on) { if (c && !c.repair) return; state.cataclysm = { at: Date.now() + 1200, repair: 0, hall: 0 }; }   // (a moment for every screen to hear of it)
    else { if (!c || c.repair) return; c.repair = Date.now(); state.cataclysm = c; }
    for (const page of PAGES) emit(page, { t: 'cataclysm', ...state.cataclysm, now: Date.now() });
    log(`room: cataclysm ${on ? 'begins' : 'repaired'}`);
    changed();
  }

  // Reset all, and a room nobody has watched for hours (owner, 25 Dec 2026: "bring everything back ... to like a brand new ... the
  // normal lobby, not the Cataclysm one ... all events, all things that come and modify the scene should be like reset"). The
  // cataclysm is repaired in front of whoever watches, or is simply over when nobody does. The settings are the server's part.
  function startOver({ watched = true } = {}) {
    const c = quake(), A = state.pages.auditorium;
    if (c && !c.repair && watched) setQuake(false);
    else if (!watched) delete state.cataclysm;
    state.away = [];
    roomOf.clear();
    late.clear();
    refill = false;
    if (lobbyQueue) {
      calmAt = 0;
      arrivals.clear();
      missingLobbyVisits.clear();
      bookings.clear();
      kickedAt.clear();
      lastEmotes.clear();
      refillMinutes = null;
      lastRefill = 0;
      nextArrivalOrder = 0;
      intakeOpen = true;
      entranceOpen = false;
      nextEntrance = 0;
      burstLeft = 0;
      showResetAt = Date.now();
      setFastFill(false);
      publishJoinInfo();
    }
    delete A.out;
    for (const page of PAGES) {
      const P = state.pages[page];
      P.roster = [];
      Object.assign(P.director, { wantNext: false, nextAt: Date.now() + rand(45, 75) * 1000 });
    }
    HouseNotice.apply(A.show, { withdraw: true });
    Object.assign(A.show, freshShow());
    discussion.close();
    emitShow();
    for (const page of PAGES) emit(page, { t: 'clear', all: true });
    if (lobbyQueue) emit('lobby', snapshot('lobby'));
    log(watched ? 'room: everything reset from the panel' : 'room: everything reset, nobody was watching');
    changed();
  }

  // A screen has settled in the auditorium after the flight: the hallway comes down behind it (queue 141), once for every
  // screen of the room, a little later, so that whoever is still in there gets out first.
  function hallwayDown() {
    const c = quake();
    if (!c || c.repair || c.hall || Date.now() - c.at < 55000) return;
    c.hall = Date.now() + 2600; state.cataclysm = c;
    for (const page of PAGES) emit(page, { t: 'cataclysm', ...c, now: Date.now() });
    log('room: the hallway comes down');
    changed();
  }

  // ---------- sending ----------
  function emit(page, ev) {
    const line = JSON.stringify({ page, ...ev });
    for (const s of subs[page].values()) { try { s.send(line); } catch { /* closed */ } }
  }
  const find = (page, key) => state.pages[page].roster.find((e) => e.key === key);
  const publicEntry = (e) => e;   // entries hold nothing private: nick, emote, last line, chat colour data

  function snapshot(page) {
    const P = state.pages[page];
    const d = P.director;
    return { t: 'snapshot', page, now: Date.now(), roster: P.roster.map(publicEntry),
      director: { on: d.on, every: d.every, zoom: d.zoom, wantNext: d.wantNext },
      show: page === 'auditorium' ? publicShow() : undefined,   // (fullAt in server time: see now)
      reentryPasses: page === 'auditorium' || undefined,
      lobbyHandoff: lobbyQueue || undefined,
      fastFill: lobbyQueue ? fastFill : undefined,
      cataclysm: quake(),
      settings: { tag: state.settings.tag || null }, joinInfo: lobbyQueue ? joinInfo() : undefined, lead: lead[page] };
  }

  function electLead(page) {
    let best = null;
    for (const [id, s] of subs[page]) {
      if (!best || (s.obs && !best[1].obs) || (s.obs === best[1].obs && s.since < best[1].since)) best = [id, s];
    }
    const id = best ? best[0] : null;
    if (id !== lead[page]) { lead[page] = id; emit(page, { t: 'lead', id }); }
  }

  /** a room-mode screen connects: send(line) gets each event as one JSON string */
  function subscribe(page, id, send, { obs = false, who = undefined, caps = [] } = {}) {
    if (!PAGES.includes(page)) throw new Error('unknown page');
    // who walks in comes from the screens' URLs until the panel sets it; the OBS screen's URL wins
    if (who !== undefined && !state.settings.fromPanel && (obs || !subs.lobby.size && !subs.auditorium.size)) {
      if (state.settings.tag !== who) {
        state.settings.tag = who;
        changed();
        publishJoinInfo();
        log(`room: who walks in: ${who ? `tags ${who}` : 'everyone'}`);
      }
    }
    const sub = { send, obs, since: Date.now(), caps: new Set(caps) };
    subs[page].set(id, sub);
    send(JSON.stringify(snapshot(page)));
    if (lobbyQueue && page === 'lobby' && sub.caps.has('preload')) {
      send(JSON.stringify({ page, t: 'arrivalPreview', guests: arrivalPreview() }));
    }
    electLead(page);   // after the snapshot: a new leader hears about it in a 'lead' event
    // only this connection's own entry: the same screen id reconnecting before its old connection had closed lost the new
    // one when the old one finally closed (audit 15 Nov 2026, F7)
    return () => { if (subs[page].get(id) !== sub) return; subs[page].delete(id); electLead(page); };
  }

  function joinInfo() {
    const { tag, joinCommand, joinOverlay } = state.settings;
    const info = { enabled: joinOverlay === true, tag: tag || null,
      joinCommand: joinCommand === true, intakeOpen, entranceOpen };
    if (!info.enabled) return info;
    const seats = getSeats();
    if (!seats?.length) return info;
    const taken = takenSeatIds();
    const assigned = new Set(state.pages.auditorium.roster.map(guest => guest.seat));
    const claimed = seats.filter(seat => taken.has(seat.id));
    const now = Date.now();
    const inside = new Set(PAGES.flatMap(page => state.pages[page].roster.map(guest => guest.key)));
    const queued = [...arrivals].filter(([key, guest]) =>
      !inside.has(key) && now - guest.seenAt < ARRIVAL_QUIET_MS);
    const unclaimedQueued = queued.filter(([key]) => !bookings.has(key)).length;
    return { ...info, capacity: {
      total: seats.length,
      queued: queued.length,
      unclaimedQueued,
      assigned: claimed.filter(seat => assigned.has(seat.id)).length,
      held: claimed.filter(seat => !assigned.has(seat.id)).length,
      regularFree: seats.filter(seat => seat.ri !== 0 && !taken.has(seat.id)).length,
    } };
  }

  let lastJoinInfo = '';
  function publishJoinInfo() {
    if (!lobbyQueue) return;
    const info = joinInfo();
    const signature = JSON.stringify(info);
    if (signature === lastJoinInfo) return;
    lastJoinInfo = signature;
    for (const page of PAGES) emit(page, { t: 'joinInfo', joinInfo: info });
  }

  // ---------- who walks in ----------
  function crowdEvery() {
    const roster = state.pages.lobby.roster;
    const rep = reports.lobby && Date.now() - reports.lobby.at < 10000 ? reports.lobby : null;
    let outside = 0;
    if (rep) {
      for (const c of rep.chatters) if (OUTSIDE.has(c.status)) outside++;
    } else {
      // no screen open: the last minute's arrivals are still outside
      for (const e of roster) if (Date.now() - e.at < 60000) outside++;
    }
    // head count: the room's chatters the leading screen still shows (jannies are never in the roster), else the roster
    const keys = new Set(roster.map((e) => e.key));
    const live = rep ? rep.chatters.filter((c) => keys.has(String(c.nick || '').toLowerCase())).length : roster.length;
    // the panel's lobby crowd setting (shared/settings.js, like cinema-3d.html ?crowd=): 0 = never thin, else 4-60
    const set = crowd();
    if (set === 0) return 1;
    const CROWD = Number.isFinite(set) ? clamp(set, 4, 60) : LOBBY.CROWD;
    if (live >= LOBBY.CAP || outside >= CROWD * 2) return 5;
    if (outside >= CROWD * 1.5) return 3;
    return outside >= CROWD ? 2 : 1;
  }
  let crowdN = 0;
  function crowdSkip(nick) {
    const tag = state.settings.tag;
    if (tag && nick.toLowerCase() === tag.toLowerCase()) return false;   // the host always walks in
    const every = crowdEvery();
    if (every === 1) { crowdN = 0; return false; }
    crowdN++;
    return crowdN % every !== 0;
  }

  // the camera on the cinema screen holds it: Film's push in, or the panel's Camera: Push to the screen (shot 'screen')
  const holdsScreen = (show) => show.shot === 'screen' || (show.phase === 'film' && show.shot === 'push');
  // While it happens the lobby's camera stays wide (the page holds its own director too).
  const quaking = () => { const c = quake(); return !!c && !c.repair && Date.now() - c.at < 96000; };
  function wantFollow(page) {
    const d = state.pages[page].director;
    if (page === 'lobby' && quaking()) return false;
    if (d.wantNext) { d.wantNext = false; return true; }
    if (!d.on || Date.now() < d.nextAt) return false;
    // the auditorium's film push-in holds the screen: no automatic follows meanwhile
    const show = state.pages.auditorium.show;
    if (page === 'auditorium' && holdsScreen(show)) return false;
    d.nextAt = Date.now() + d.every * 1000 * rand(0.85, 1.2);
    return true;
  }

  // queue 50: a message with "vote" in it (the poll) jumps the director's queue: followed once 40% of the usual gap
  // since the last follow has passed (instead of waiting for the next arrival when the gap is up)
  const VOTE_RE = /vote/i;
  function voteFollow(page, text) {
    const d = state.pages[page].director;
    if (page === 'lobby' && quaking()) return false;
    if (!d.on || !can(page, 'vote') || !VOTE_RE.test(String(text || ''))) return false;
    const show = state.pages.auditorium.show;
    if (page === 'auditorium' && holdsScreen(show)) return false;
    const gap = d.every * 1000;
    if (Date.now() < d.nextAt - gap * 0.6) return false;
    d.nextAt = Date.now() + gap * rand(0.85, 1.2);
    return true;
  }

  // newer events go out only when a screen of the page can play them (its DD_ROOM_CAPS): peek, gag (lobby), vote
  const can = (page, cap) => [...subs[page].values()].some((x) => x.caps?.has(cap));

  // queue 56: about a third of the lobby director's turns look at something instead of the next arrival (max 7 s)
  const PEEK = { P: 0.35, LEN: 7000, W: { wcat: 2, eatfresh: 2, sign: 1, cashiers: 2, snack: 2, usher: 1, poster1: 1, poster2: 1, poster3: 1, cat: 2, shelter: 1 } };
  let peekFor = 0;
  function peek(force = null) {
    const d = state.pages.lobby.director;
    if (!force && quaking()) return false;
    if (!force && (!d.on || !can('lobby', 'peek') || Date.now() < d.nextAt || peekFor === d.nextAt)) return false;
    peekFor = d.nextAt;
    if (!force && Math.random() > PEEK.P) return false;
    const names = Object.keys(PEEK.W);
    let r = Math.random() * names.reduce((t, n) => t + PEEK.W[n], 0);
    const spot = PEEK.W[force] ? force : names.find((n) => (r -= PEEK.W[n]) <= 0) || names[0];
    d.nextAt = Date.now() + PEEK.LEN + d.every * 1000 * rand(0.4, 0.7);
    emit('lobby', { t: 'peek', spot, ...(force ? { manual: true } : {}) });
    changed();
    return true;
  }

  // queue 57: now and then (every 10-20 min) two chatters hanging out in the lobby go into the same restroom stall;
  // the room picks who and when, so every screen plays the same bit. The director holds off for its length (30 s).
  const GAG = { MIN: 10 * 60000, MAX: 20 * 60000, LEN: 30000, FREE: new Set(['lobby', 'corridor', 'chatting']) };
  let gagAt = Date.now() + rand(GAG.MIN * 0.5, GAG.MAX);
  function stallGag(force = false) {
    const L = state.pages.lobby;
    const d = L.director;
    if (!force && quake()) return false;
    if (!force && (subs.lobby.get(lead.lobby)?.caps.has('timedstall') || !d.on || !can('lobby', 'gag') || Date.now() < gagAt || Date.now() < d.nextAt - d.every * 1000 * 0.6)) return false;
    const free = L.roster.filter((e) => GAG.FREE.has(e.place));
    if (free.length < (force ? 2 : 6)) { if (!force) gagAt = Date.now() + 60000; return false; }
    const a = free.splice(Math.floor(Math.random() * free.length), 1)[0];
    const b = free[Math.floor(Math.random() * free.length)];
    gagAt = Date.now() + rand(GAG.MIN, GAG.MAX);
    d.nextAt = Date.now() + GAG.LEN + d.every * 1000 * rand(0.5, 0.8);
    emit('lobby', { t: 'gag', kind: 'stall', a: a.nick, b: b.nick, seed: (Math.random() * 2 ** 32) >>> 0 });
    log(`room: stall gag: ${a.nick} + ${b.nick}`);
    changed();
    return true;
  }

  // ---------- auditorium seats ----------
  function seatOf(id) { return getSeats()?.find((s) => s.id === id) || null; }
  const bookings = new Map();
  let refillMinutes = null, lastRefill = 0;
  function takenSeatIds() {
    const A = state.pages.auditorium;
    const occupied = [...A.roster, ...(A.out?.list || [])].map(entry => entry.seat);
    const walking = lobbyQueue ? state.pages.lobby.roster.map(entry => entry.heldSeat) : [];
    return new Set([...occupied, ...walking, ...bookings.values()].filter(Boolean));
  }
  function chooseSeat(e, text, taken = takenSeatIds()) {
    const all = getSeats();
    if (!all?.length) return null;
    const roster = state.pages.auditorium.roster;
    const yee = YEE_EMOTES.has(e.emote);
    // the front row is ONLY for Yee (owner 8 Nov): Yee overflow into the other rows, nobody else ever sits in front
    let free = all.filter((s) => !taken.has(s.id) && (s.ri === 0) === yee);
    if (!free.length && yee) free = all.filter((s) => !taken.has(s.id));
    if (!free.length) return null;
    if (e.sitWith) {
      const seat = seatOf(find('auditorium', e.sitWith)?.seat ||
        find('lobby', e.sitWith)?.heldSeat || bookings.get(e.sitWith));
      if (seat) {
        const row = all.filter(s => s.row === seat.row && s.block === seat.block).sort((a,b) => a.u-b.u);
        const index = row.indexOf(seat);
        const neighbor = [row[index-1], row[index+1]].find(s => free.includes(s));
        if (neighbor) return neighbor.id;
      }
    }
    const low = String(text || '').toLowerCase();
    for (const o of roster) {
      if (!o.seat || !low.includes(o.key)) continue;
      const os = seatOf(o.seat);
      const near = os && free.filter((s) => s.row === os.row && Math.abs(s.u - os.u) < 0.9);
      if (near?.length) return near[0].id;
    }
    const full = 1 - free.length / all.length;
    const mid = (14.1 + 4.5) / 2;
    const takenSeats = all.filter((s) => taken.has(s.id));
    const weight = (s) => {
      let w = ROW_WEIGHT[s.row] ?? 1;
      w *= s.block === 'main' ? 1.6 - Math.abs(s.u - mid) / 8 : 0.55;
      if (full < 0.5 && takenSeats.some((o) => o.row === s.row && Math.abs(o.u - s.u) < 0.9)) w *= 0.3;
      return Math.max(0.02, w);
    };
    let total = 0;
    const cum = free.map((s) => (total += weight(s)));
    const r = Math.random() * total;
    return free[cum.findIndex((x) => x >= r)].id;
  }
  // people waiting outside get free seats, oldest first
  function seatQueue(most = Infinity) {
    const A = state.pages.auditorium;
    if (A.show.houseOut) return;
    if (rushing()) { refill = true; return; }
    for (const e of A.roster) {
      if (most <= 0) { refill = true; return; }
      if (e.seat) continue;
      const seat = chooseSeat(e, e.d?.data);
      if (!seat) continue;   // a non-Yee can't take a front seat, but a Yee further back in the queue still can
      e.seat = seat;
      emit('auditorium', { t: 'seat', nick: e.nick, seat });
      most--;
      changed();
    }
  }

  // A rush: people run out of a room (depart, or a local screen's /ctl/room-rush). Nobody new comes in, in either room,
  // until RUSH_MS after the last of it. Whoever writes meanwhile comes in afterwards, one a second.
  const RUSH_MS = 10000, ON_THE_WAY_MS = 25000, LATE_MAX = 80;
  const late = new Map();   // key -> their latest chat message
  let calmAt = 0, refill = false;
  const rushing = () => Date.now() < calmAt;
  function rush() {
    const first = !rushing();
    calmAt = Date.now() + RUSH_MS;
    if (!first || lobbyQueue) return;
    // those still on their way in turn round (and come back later)
    const now = Date.now();
    for (const page of PAGES) for (const e of [...state.pages[page].roster]) {
      if (e.hold || (page === 'auditorium' && !e.seat) || e.place === 'from hall' || now - (e.inAt || e.at || 0) > ON_THE_WAY_MS) continue;
      const other = find(page === 'lobby' ? 'auditorium' : 'lobby', e.key);
      if (page === 'lobby' && other?.hold) removeEntry('auditorium', e.key, 'depart');
      if (e.d) wait(e.key, e.d);
      // remembered like any departure, so a later 'out' for the same visit still counts
      state.away = (state.away || []).filter(x => x.key !== e.key || x.page !== page);
      state.away.push({key:e.key, page, seed:e.seed, mode:'leave', at:now});
      removeEntry(page, e.key, 'depart');
    }
  }
  function wait(key, d) {
    late.delete(key);
    late.set(key, d);
    if (late.size > LATE_MAX) late.delete(late.keys().next().value);
  }

  // "Everyone leaves": who had a seat when it started. The screens walk them out one by one, so ending it early finds
  // some still seated: those get their entry and seat back, the rest are gone (22 Dec 2026).
  // Saved with the room, so a server restart in the middle doesn't lose them.
  const LEFT_MS = 120000;   // with no screen to say who is still inside, everyone counts as seated this long
  function forgetOut(key) {
    const out = state.pages.auditorium.out;
    if (!out) return;
    const i = out.list.findIndex(e => e.key === key);
    if (i >= 0) { out.list.splice(i, 1); changed(); }
  }
  function startHouseOut(s) {
    if (s.houseOut) return;
    s.houseOut = true;
    const A = state.pages.auditorium;
    A.out = { at: Date.now(), list: A.roster.filter((e) => e.seat && !e.hold) };
    // whoever waits outside stays queued; so does someone still crossing the lobby to the hall, without the seat
    A.roster = A.roster.filter((e) => !e.seat || e.hold);
    for (const e of A.roster) e.seat = null;
  }
  function endHouseOut(s) {
    if (!s.houseOut) return;
    s.houseOut = false;
    const A = state.pages.auditorium, rep = reports.auditorium, out = A.out;
    delete A.out;
    const shown = rep && rep.id === lead.auditorium && Date.now() - rep.at < 10000 ? rep.chatters : null;
    // one nick can be listed twice: still in the seat, and as a new visit outside
    const where = (e) => { const all = shown.filter((c) => String(c.nick || '').toLowerCase() === e.key); return String((all.find((c) => c.seed === e.seed) || all[0])?.status || ''); };
    const back = [];
    for (const e of out?.list || []) {
      const status = shown ? where(e) : Date.now() - out.at < LEFT_MS ? 'seat ' : '';
      const inside = /^(seat |walking in|tunnel|getting popcorn)/.test(status);
      if (!inside && status !== 'waiting outside') continue;
      arrivals.delete(e.key);
      bookings.delete(e.key);
      const queued = find('auditorium', e.key);   // they talked meanwhile: the room has them as someone waiting outside
      if (queued) { if (inside) { Object.assign(queued, { seat: e.seat, seed: e.seed, emote: e.emote, alt: e.alt }); } continue; }   // still in the seat: the same visit goes on
      delete e.steppedOut;
      if (!inside) e.seat = null;
      back.push(e);
    }
    A.roster = [...back, ...A.roster];
    emit('auditorium', snapshot('auditorium'));   // every screen: exactly these people, nobody left over
    seatQueue();
  }

  function removeEntry(page, key, why) {
    if (page === 'auditorium') forgetOut(key);
    const P = state.pages[page];
    const i = P.roster.findIndex((e) => e.key === key);
    if (i < 0) return false;
    const [e] = P.roster.splice(i, 1);
    if (page === 'lobby') missingLobbyVisits.delete(key);
    emit(page, { t: 'remove', nick: e.nick, seed:e.seed, why });
    changed();
    if (page === 'auditorium' && e.seat) seatQueue();
    return true;
  }

  function trimAway() {
    if (!state.away?.length) return;
    const cutoff = Date.now() - 86400000;
    let n = Math.max(0, state.away.length - 500);
    while (n < state.away.length && !(state.away[n]?.at > cutoff)) n++;
    if (n) { state.away.splice(0, n); changed(); }
  }

  // Keep the visit identifier while a person walks out. A late departure must
  // never remove a fresh visit, even after a screen or server restart.
  function depart({page, nick, seed, mode}) {
    const key = nick.trim().toLowerCase();
    const e = find(page, key);
    const prior = state.away?.find(a => a.key === key && a.page === page);
    if (e ? e.seed !== seed : !prior || prior.seed !== seed || mode !== 'out') return false;
    state.away = (state.away || []).filter(a => a.key !== key || (mode === 'leave' && a.page !== page));
    state.away.push({key, page, seed, mode, at:Date.now()});
    trimAway();
    late.delete(key);
    rush();
    if (mode === 'out') {
      for (const p of PAGES) {
        if (!removeEntry(p, key, 'out')) emit(p, {t:'remove', nick, why:'out'});
      }
    } else {
      removeEntry(page, key, 'depart');
      if (page === 'auditorium') {
        // straight on through the lobby and out: the screens show it, the room is done with them
        const lobby = state.pages.lobby.roster;
        const old = find('lobby', key);
        if (old) lobby.splice(lobby.indexOf(old), 1);
        const arrival = {...e, place:'from hall', at:Date.now(), seed:(Math.random()*2**32)>>>0};
        delete arrival.seat;
        delete arrival.steppedOut;
        delete arrival.hold;
        emit('lobby', {t:'walk', e:arrival, again:false, fromHall:true, rush:true});
      }
    }
    changed();
    return true;
  }

  function admitAuditorium(entry) {
    const A = state.pages.auditorium;
    const waiting = A.roster.filter((e) => !e.seat);
    if (waiting.length >= AUD.MAX_QUEUE) {
      const quietest = waiting.reduce((a, b) => (b.last < a.last ? b : a));
      removeEntry('auditorium', quietest.key, 'queue full');
    }
    entry.seat = A.show.houseOut ? null : chooseSeat(entry, entry.d?.data);
    A.roster.push(entry);
  }

  // Lobby door crossings transfer the existing identity, even if the auditorium has no screen open.
  function finishLobbyVisit(key, cmd) {
    const entry = find('lobby', key);
    const elsewhere = Number.isInteger(cmd.door) && cmd.door > HALL_DOOR + 1;   // (the cataclysm sends people through any door)
    if (!entry || cmd.seed !== entry.seed) {
      return find('auditorium', key)?.seed === cmd.seed && Number.isInteger(cmd.seed) ? 'accepted' : 'stale';
    }
    if (!subs.lobby.get(cmd.screen)?.caps.has('handoff') || cmd.screen !== lead.lobby) return 'retry';
    removeEntry('lobby', key, 'left');
    if (!cmd.entered || find('auditorium', key)) return 'accepted';
    if (elsewhere) { requeueLobbyVisit(entry, Date.now()); return 'accepted'; }
    if (entry.emote === 'MOPPING') {
      emit('auditorium', { t: 'janny', nick: entry.nick, d: entry.d });
      return 'accepted';
    }
    const now = Date.now();
    const renderedAvatar = typeof cmd.emote === 'string' && emoteNames().has(cmd.emote) && !blockedAvatar(cmd.emote);
    const emote = entry.lockedAvatar || !renderedAvatar ? entry.emote : cmd.emote;
    const carried = ['soda', 'popcorn', 'cocoa'].includes(cmd.carried) ? cmd.carried : null;
    const { heldSeat, arrivalOrder, ...walker } = entry;
    const arrival = { ...walker, emote, carried, place: null, at: now };
    const held = seatOf(heldSeat);
    if (!rushing() && !state.pages.auditorium.show.houseOut) {
      arrival.seat = held && (held.ri !== 0 || YEE_EMOTES.has(emote))
        ? held.id : chooseSeat(arrival, arrival.d?.data);
    }
    if (!arrival.seat) {
      // A guest can change emotes in the lobby and lose eligibility for the Yee row.
      requeueLobbyVisit(entry, now);
      return 'accepted';
    }
    state.pages.auditorium.roster.push(arrival);
    changed();
    emit('auditorium', { t: 'walk', e: arrival, again: false, follow: wantFollow('auditorium') || voteFollow('auditorium', arrival.d?.data || ''), say: false });
    return 'accepted';
  }

  function requeueLobbyVisit(entry, now) {
    if (now - entry.last >= ARRIVAL_QUIET_MS) return;
    const order = entry.arrivalOrder ?? nextArrivalOrder++;
    arrivals.set(entry.key, { d: entry.d, seenAt: entry.last, say: false, order,
      sitWith: entry.sitWith, lockedAvatar: entry.lockedAvatar, recoveredAvatar: entry.emote });
    // Restore the signup position among the people who are still waiting.
    for (const [key, guest] of [...arrivals]) {
      if (guest.order <= order) continue;
      arrivals.delete(key);
      arrivals.set(key, guest);
    }
  }

  function readyLobbyReport(now) {
    const report = reports.lobby;
    return report?.id === lead.lobby && report.roomReady && now - report.at < 10_000 ? report : null;
  }

  function recoverLobbyVisits(now) {
    const report = readyLobbyReport(now);
    if (!report || report.renderSleeping) return;
    const walkers = new Map(report.chatters.map(guest => [String(guest.nick || '').toLowerCase(), guest.seed]));
    for (const entry of [...state.pages.lobby.roster]) {
      if (!entry.heldSeat) continue;
      if (walkers.has(entry.key) && (walkers.get(entry.key) === undefined || walkers.get(entry.key) === entry.seed)) {
        missingLobbyVisits.delete(entry.key);
        continue;
      }
      if (!missingLobbyVisits.has(entry.key)) missingLobbyVisits.set(entry.key, now);
      if (now - missingLobbyVisits.get(entry.key) < MISSING_LOBBY_VISIT_MS) continue;
      removeEntry('lobby', entry.key, 'visit-lost');
      if (!find('auditorium', entry.key)) requeueLobbyVisit(entry, now);
    }
  }

  // ---------- chat ----------
  const kickedAt = new Map();   // auditorium key -> when a Reeducate kicked them out (they stay out a minute)
  function onMessage(d, { force = false, say = false, emote = null, admission = null } = {}) {
    const nick = String(d.nick || '').trim().slice(0, 25);
    const text = String(d.data || '');
    if (!nick || (!text && !force)) return;
    const key = nick.toLowerCase();
    const own = admission ? [] : messageEmotes(text, emoteNames()).filter((n) => !blockedAvatar(n));
    // the panel's "looks like" emote (owner, 11 Nov 2026) leads, as if it were the first emote of the message
    if (emote && (emoteNames().has(emote) || LOCAL_EMOTES.has(emote)) && !blockedAvatar(emote)) { if (own.includes(emote)) own.splice(own.indexOf(emote), 1); own.unshift(emote); }
    const before = lastEmotes.get(key) || [];
    if (own.length) remember(lastEmotes, key, [...new Set([...own, ...before])].slice(0, 4));
    if (!force && Array.isArray(d.features) && d.features.includes('moderator')) return;   // mods are jannies
    const tag = state.settings.tag;
    const commandEnabled = lobbyQueue && state.settings.joinCommand === true;
    const walks = tag || !commandEnabled ? tagMatcher(tag) : () => false;
    const cinemaSignup = commandEnabled && CINEMA_JOIN.test(text.trim());
    const taggedSignup = lobbyQueue && !!tag && walks('', text);
    // A seating preference cannot bypass signup or move an already seated guest.
    const sitWith = text.trim().match(/(?:^|\s)!sitwith\s+@?([a-z0-9_]{1,25})(?=\s|$)/i)?.[1]?.toLowerCase();
    const queuedGuest = arrivals.get(key);
    if (lobbyQueue && !force && sitWith && sitWith !== key && queuedGuest) {
      queuedGuest.sitWith = sitWith;
      return;
    }
    if (!force && lobbyQueue && /^!sitwith(?:\s|$)/i.test(text.trim())) return;
    const newcomer = !lobbyQueue && rushing() && !force && !say;
    if (newcomer && !find('auditorium', key) && !find('lobby', key)) { wait(key, d); return; }
    const returning = state.away?.some(a => a.key === key);
    if (returning) {
      state.away = state.away.filter(a => a.key !== key);
      kickedAt.delete(key);
      changed();
    }
    if (!force && !cinemaSignup && !walks(nick, text) &&
        !(lobbyQueue ? (find('lobby', key) || find('auditorium', key)) : returning)) return;
    const chosenAvatar = !force && (cinemaSignup || taggedSignup)
      ? own.find(name => name !== 'MOPPING') : undefined;
    const slim = slimMsg({ ...d, nick }, text);
    const now = Date.now();
    let held = null, walked = null;
    for (const page of admission ? ['lobby'] : ['auditorium', 'lobby']) {
      const P = state.pages[page];
      const e = find(page, key);
      // the MOPPING look (the cpMOP penguin) in the auditorium is a janny, like a mod's (owner, 16 Nov 2026): no seat,
      // in even when the hall is full, mopping instead of sitting (three-aud-life.js onModMessage)
      // (also on a line without an emote: MOPPING is still their look, so they stay a janny instead of taking a seat)
      if (page === 'auditorium' && (!lobbyQueue || e) && (((own[0] || (!e && before[0])) === 'MOPPING' && !e?.lockedAvatar) || e?.emote === 'MOPPING')) {
        forgetOut(key);
        if (e) removeEntry(page, key, 'panel');
        emit(page, { t: 'janny', nick, d: slim });
        continue;
      }
      if (e) {
        // already in the room: they talk (a seated chatter keeps their emote, as in the page)
        e.d = slim;
        e.last = now;
        if (e.hold) { changed(); continue; }   // still in the lobby: the line goes with them when they come in
        if (page === 'lobby' && chosenAvatar) e.lockedAvatar = chosenAvatar;
        if (page === 'lobby' && (e.lockedAvatar || own.length)) {
          e.emote = e.lockedAvatar || own[0];
          e.alt = [...new Set([...own, ...e.alt])].filter(name => name !== e.emote).slice(0, 4);
        }
        if (page === 'lobby' && e.reeducated && PEPE_OF[e.emote]) e.emote = PEPE_OF[e.emote];   // reeducated stays reeducated
        emit(page, { t: 'walk', e, again: true, follow: false, say });
        // a seated / present chatter who talks about the vote: the director goes to them (every screen)
        if ((page === 'lobby' || (e.seat && !e.steppedOut)) && voteFollow(page, text)) emit(page, { t: 'follow', nick: e.nick });
        changed();
        continue;
      }
      if (lobbyQueue && page === 'auditorium') continue;
      if (lobbyQueue && find('auditorium', key)) continue;
      if (page === 'lobby' && lobbyQueue && !admission) {
        const queued = arrivals.get(key);
        if (queued || ((force || intakeOpen) && arrivals.size < 512)) {
          arrivals.set(key, { ...queued, d: slim, say, seenAt: now, order: queued?.order ?? nextArrivalOrder++,
            sitWith: sitWith || queued?.sitWith, lockedAvatar: chosenAvatar || queued?.lockedAvatar });
        }
        continue;
      }
      if (newcomer) continue;   // in one room already: the other one waits
      if (page === 'lobby' && !returning && !force && crowdSkip(nick)) continue;
      if (page === 'auditorium' && !force && Date.now() - (kickedAt.get(key) || 0) < 60000) continue;
      const alt = [...new Set([...own, ...before])];
      let roomIndex = roomOf.get(key);
      if (roomIndex == null || Math.random() < 0.3) roomIndex = Math.floor(Math.random() * 5);
      remember(roomOf, key, roomIndex);
      const r = Math.random();
      const entry = { key, nick, d: slim, emote: alt[0] || null, alt: alt.slice(1, 4), roomIndex,
        detour: r < 0.12 ? 'popcorn' : r < 0.17 ? 'bathroom' : null, seed: (Math.random() * 2 ** 32) >>> 0, at: now, last: now };
      if (page === 'lobby') {
        entry.place = null;
        if (admission) {
          entry.heldSeat = admission.seat;
          entry.roomIndex = HALL_DOOR; entry.hall = true;   // our auditorium is behind screen door 1
          entry.last = admission.seenAt;
          entry.arrivalOrder = admission.order;
          entry.sitWith = admission.sitWith;
          entry.lockedAvatar = admission.lockedAvatar;
          entry.emote = admission.emote ?? null;
          entry.alt = alt.filter(name => name !== entry.emote).slice(0, 3);
        } else if (!lobbyQueue) {
          const hall = find('auditorium', key);
          if (hall?.hold) { entry.roomIndex = HALL_DOOR; entry.hall = true; walked = entry; }
          else if (entry.roomIndex % 3 === HALL_DOOR) entry.roomIndex = OTHER_DOORS[Math.floor(Math.random() * OTHER_DOORS.length)];
        }
      }
      if (page === 'auditorium') {
        admitAuditorium(entry);
        if (entry.seat && subs.lobby.size && !find('lobby', key)) {
          entry.hold = now + HALL_HOLD_MS;
          held = entry;
          changed();
          continue;
        }
      } else P.roster.push(entry);
      emit(page, { t: 'walk', e: entry, again: false, follow: wantFollow(page) || voteFollow(page, text), say });
      changed();
      if (page === 'lobby' && P.roster.length > LOBBY.HARD_CAP) {
        // the page fades out its oldest walker over the hard cap; the room does the same, for every screen
        removeEntry(page, P.roster[0].key, 'cap');
      }
    }
    if (held && !walked) letIn(held, 'no lobby walk');   // the crowd rule kept them out of the lobby: in at once
  }

  // a held auditorium entry comes down the corridor now (shared/cinema.js holds back walks with e.hold)
  function letIn(e, why) {
    if (!e?.hold || rushing()) return;   // (a rush: the once-a-second check lets them in afterwards)
    delete e.hold;
    e.inAt = Date.now();
    const lobby = find('lobby', e.key);
    if (lobby?.hall) delete lobby.hall;
    emit('auditorium', { t: 'walk', e, again: false, follow: wantFollow('auditorium'), say: false });
    changed();
    if (why !== 'door 1') log(`room: ${e.nick} into the hall (${why})`);
  }
  // the lobby walker of a held entry is gone: through door 1 (or an older page that doesn't say) -> in; home -> out
  function hallFromLobby(key, door) {
    const e = find('auditorium', key);
    if (!e?.hold) return;
    if (door === 0) removeEntry('auditorium', key, 'home');
    else letIn(e, door === 1 ? 'door 1' : 'lobby left');
  }

  function purge(nick) {
    const key = String(nick || '').trim().toLowerCase();
    if (!key) return;
    arrivals.delete(key);
    bookings.delete(key);
    discussion.purge(key);
    late.delete(key);
    forgetOut(key);
    for (const page of PAGES) {
      // the pages run their own exit (a janny escort, a fade): the room only forgets them
      const P = state.pages[page];
      const i = P.roster.findIndex((e) => e.key === key);
      if (i < 0) continue;
      const [e] = P.roster.splice(i, 1);
      changed();
      if (page === 'auditorium' && e.seat) seatQueue();
    }
  }

  /** every frame from Destiny.gg chat (raw "TYPE {json}") */
  function chatFrame(raw) {
    const sp = raw.indexOf(' ');
    const type = sp < 0 ? raw : raw.slice(0, sp);
    if (type !== 'MSG' && type !== 'MUTE' && type !== 'BAN') return;
    let d;
    try { d = JSON.parse(raw.slice(sp + 1)); } catch { return; }
    if (!d || typeof d !== 'object') return;
    if (type === 'MSG') {
      // The browser wakes a seated guest on any message, even one without the admission tag.
      if (lobbyQueue && typeof d.nick === 'string' && typeof d.data === 'string' && d.data.trim()) {
        const key = d.nick.trim().slice(0, 25).toLowerCase();
        const now = Date.now();
        const queued = arrivals.get(key);
        if (queued && now - queued.seenAt >= ARRIVAL_QUIET_MS) arrivals.delete(key);
        else if (queued) queued.seenAt = now;
        const guest = find('auditorium', key) || find('lobby', key);
        if (guest) guest.last = now;
      }
      discussion.receive(d.nick,d.data);
      onMessage(d);
    }
    else purge(d.data);
  }

  function sleepingGuests(now) {
    const report = reports.auditorium;
    if (!report?.reportsSleep || report.id !== lead.auditorium || now - report.at > 10000) return null;
    const sleepers = [];
    for (const guest of report.chatters) {
      const since = guest?.dozingSince;
      if (!Number.isFinite(since) || since <= 0 || since > now) continue;
      const entry = find('auditorium', String(guest.nick || '').toLowerCase());
      if (!entry?.seat || entry.steppedOut || since <= Math.max(entry.at || 0, entry.last || 0)) continue;
      sleepers.push({ key: entry.key, seconds: Math.floor((now - since) / 1000) });
    }
    return sleepers;
  }

  // ---------- control panel ----------
  /** a /ctl/cmd command; applied to the room before the server forwards it to the screens as before */
  function command(c) {
    const page = c.page || 'lobby';
    if (!PAGES.includes(page)) return;
    const P = state.pages[page];
    const d = P.director;
    const key = typeof c.nick === 'string' ? c.nick.trim().toLowerCase() : '';
    const num = (v, a, b) => (Number.isFinite(+v) ? clamp(+v, a, b) : null);
    switch (c.cmd) {
      case 'director': d.on = !!c.on; if (d.on) d.nextAt = Math.min(d.nextAt, Date.now() + 20000); break;
      case 'every': { const v = num(c.value, 30, 1800); if (v != null) d.every = v; break; }
      case 'zoom': { const v = num(c.value, 1.2, 3); if (v != null) d.zoom = v; break; }
      case 'next': d.wantNext = true; break;
      case 'cataclysm': {
        const error = typeof c.on === 'boolean' ? setQuake(c.on) : 'Choose Cataclysm or Repair.';
        return error ? { error } : { ok: true };
      }
      case 'cataclysm-hall': hallwayDown(); break;
      case 'wide':
        d.wantNext = false;
        // off the cinema screen too (Film's push in, or Push to the screen): otherwise it counted as held and no one was followed
        // (and not at once: the wait for the next follow stood still meanwhile)
        if (page === 'auditorium' && holdsScreen(P.show)) { P.show.shot = 'outro'; d.nextAt = Math.max(d.nextAt, Date.now() + d.every * 1000); }
        break;
      case 'random': {
        const list = page === 'auditorium' ? P.roster.filter((e) => e.seat && !e.steppedOut && !e.hold) : P.roster;   // (hold: still in the lobby)
        const pick = list[Math.floor(Math.random() * list.length)];
        if (pick) emit(page, { t: 'follow', nick: pick.nick, manual: true });
        break;
      }
      case 'remove': {
        // during "Everyone leaves" the room has let them go already, but they still sit there
        const leaving = page === 'auditorium' && P.out?.list.find((x) => x.key === key);
        removeEntry(page, key, 'panel');
        if (leaving) { forgetOut(key); emit(page, { t: 'remove', nick: leaving.nick, seed: leaving.seed, why: 'panel' }); }
        break;
      }
      case 'reentryPass': {
        const e = page === 'auditorium' && find(page, key);
        if (!e || P.show.houseOut || !e.seat || e.seat !== c.seat || typeof c.away !== 'boolean' || !!e.steppedOut === c.away) return;
        if (c.away) e.steppedOut = true;
        else delete e.steppedOut;
        emit(page, {t:'reentryPass', nick:e.nick, seat:e.seat, away:c.away});
        break;
      }
      // the leading auditorium screen's usher kicked them, or a dozer went home (?leave=)
      case 'kicked': {
        // Only the walk that started this exit may give up its seat.
        if (Number.isInteger(c.seed) ? find(page,key)?.seed !== c.seed : lobbyQueue) return;
        removeEntry(page, key, c.why === 'home' ? 'home' : 'kicked');
        break;
      }
      // a lobby screen saw them leave on their own (in through a door, home, on the bus, run over): the room forgets
      // them so a reload doesn't bring them back; the other screens let their own walker finish the exit
      case 'left':
        if (lobbyQueue && page === 'lobby') return finishLobbyVisit(key, c);
        if (c.seed == null || find(page,key)?.seed === c.seed) {
          removeEntry(page, key, 'left');
          if (page === 'lobby') hallFromLobby(key, Number.isInteger(c.door) ? c.door : undefined);
        }
        break;
      // the leading auditorium screen's crew has swept the floor: the litter clock starts again with the next full house
      case 'swept':
        if (page !== 'auditorium' || !c.screen || c.screen !== lead.auditorium || !P.show.fullAt) return;
        P.show.fullAt = 0;
        emitShow();
        break;
      case 'castStall': {
        if (page !== 'lobby' || !c.screen || c.screen !== lead.lobby || !subs.lobby.get(lead.lobby)?.caps.has('timedstall')) break;
        const a = typeof c.a === 'string' && find(page, c.a.toLowerCase());
        const b = typeof c.b === 'string' && find(page, c.b.toLowerCase());
        if (!a || !b || a === b) break;
        d.nextAt = Date.now() + GAG.LEN + d.every * 1000 * rand(0.5, 0.8);
        emit('lobby', { t: 'gag', kind: 'stall', a: a.nick, b: b.nick, from: c.screen, manual: c.manual === true,
          requestId: typeof c.requestId === 'string' ? c.requestId.slice(0, 128) : undefined, seed: (Math.random() * 2 ** 32) >>> 0 });
        changed();
        return;
      }
      case 'gag': if (page === 'lobby') stallGag(true); break;
      case 'reeducate': {
        // the panel's Reeducate: a Yee wearer becomes the Pepe version for good (every screen of that scene plays the show)
        const e = find(page, key);   // lobby and auditorium (owner, 16 Nov 2026: the auditorium too)
        const to = e && PEPE_OF[e.emote];
        if (!to || e.steppedOut) break;
        const from = e.emote;
        e.emote = to;
        e.reeducated = true;
        e.alt = (e.alt || []).filter((a) => !PEPE_OF[a]);
        // auditorium: the new Pepe leaves the front row (Yee only) once the show is over (the screens play the walk,
        // three-aud-life.js reeduMove): the nearest free seat in another row, or, in a full hall, the seat of a seated
        // non-Pepe, who is kicked out and leaves (owner, 16 Nov 2026). The room moves them at once, so a reload or a
        // late screen already shows the end result.
        let move = null;
        const cur = page === 'auditorium' && e.seat ? seatOf(e.seat) : null;
        if (cur && cur.ri === 0) {
          const roster = state.pages.auditorium.roster;
          const taken = takenSeatIds();
          const all = getSeats() || [];
          const dist = (x) => Math.abs(x.u - cur.u) + Math.abs(x.ri - cur.ri) * 1.5;
          const free = all.filter((x) => x.ri !== 0 && !taken.has(x.id)).sort((a, b) => dist(a) - dist(b));
          if (free.length) move = { seat: free[0].id };
          else {
            const victims = roster.filter((x) => x !== e && x.seat && !x.steppedOut && !isPepeLook(x.emote) && !x.reeducated && seatOf(x.seat)?.ri !== 0);
            const v = victims[Math.floor(Math.random() * victims.length)];
            if (v) {
              move = { seat: v.seat, kick: v.nick, kickSeed: v.seed };   // (that visit only: they may be back before the show is over)
              roster.splice(roster.indexOf(v), 1);   // (no remove event: the screens play the kick and walk them out)
              kickedAt.set(v.key, Date.now());
            }
          }
          if (move) {
            e.seat = move.seat;
            // the front seat they leave goes to the next waiting Yee once they're out of it (show + walk)
            setTimeout(() => { try { seatQueue(); } catch { /* room closed */ } }, 25000).unref?.();
          }
        }
        emit(page, { t: 'reeducate', nick: e.nick, from, to, ...(move || {}) });
        changed();
        log(`room: ${e.nick} reeducated (${from} -> ${to})`);
        break;
      }
      case 'peek': if (page === 'lobby') peek(typeof c.spot === 'string' ? c.spot : 'any'); break;   // (test hook too)   // (no panel button: a test hook, /ctl/cmd {cmd: 'gag'})
      case 'kickSleepers': {
        if (!lobbyQueue || page !== 'auditorium') return;
        const { seconds } = c;
        if (!Number.isInteger(seconds) || seconds < 0 || seconds > 86400) return { error: 'Enter a whole number of seconds from 0 to 86400.' };
        const sleepers = sleepingGuests(Date.now());
        if (!sleepers) return { error: 'Waiting for a current auditorium report. Open or refresh Auditorium, then try again.' };
        let removed = 0;
        for (const guest of sleepers) {
          if (guest.seconds >= seconds && removeEntry(page, guest.key, 'home')) removed++;
        }
        const expired = pruneArrivals(Date.now());
        if (c.openArrivals === true) command({ cmd: 'lobbyQueue', page: 'lobby', target: 'entrance', on: true });
        return { removed, expired, arrivalsOpened: c.openArrivals === true };
      }
      case 'lobbyQueue':
        if (!lobbyQueue || page !== 'lobby') return;
        if (c.target === 'refill') {
          if (c.minutes !== null && (!Number.isInteger(c.minutes) || c.minutes < 1 || c.minutes > 1440)) return {error:'Choose 1–1440 minutes.'};
          refillMinutes = c.minutes;
          return queueStatus();
        }
        if (c.target === 'reserve') {
          if (!/^[a-z0-9_-]{1,25}$/.test(key)) return {error:'Enter a DGG username.'};
          if (!c.seat) bookings.delete(key);
          else {
            if (find('lobby',key) || find('auditorium',key)) return {error:'That guest is already inside.'};
            const seat = seatOf(c.seat);
            if (!seat || !seat.ri || takenSeatIds().has(c.seat)) return {error:'Choose a free regular seat.'};
            bookings.set(key,c.seat);
          }
          return queueStatus();
        }
        if (c.target === 'clear') {
          const cleared = arrivals.size;
          arrivals.clear();
          nextEntrance = 0;
          burstLeft = 0;
          return { ...queueStatus(), cleared };
        }
        if (c.target === 'pace' && typeof c.on === 'boolean') setFastFill(c.on);
        else if (c.target === 'overlay' && typeof c.on === 'boolean') {
          state.settings.joinOverlay = c.on;
          changed();
        } else if (c.target === 'intake' && typeof c.on === 'boolean') intakeOpen = c.on;
        else if (c.target === 'entrance' && typeof c.on === 'boolean') {
          if (c.on && typeof c.fastFill === 'boolean') setFastFill(c.fastFill);
          if (entranceOpen !== c.on) { nextEntrance = 0; burstLeft = 0; }
          entranceOpen = c.on;
        } else return;
        if (c.target !== 'pace') publishJoinInfo();
        return queueStatus();
      case 'reset':
        if (page === 'lobby' && lobbyQueue) {
          arrivals.clear(); missingLobbyVisits.clear();
          intakeOpen = true; entranceOpen = false; nextEntrance = 0; burstLeft = 0;
          publishJoinInfo();
        }
        if (page === 'auditorium') delete P.out;
        P.roster = [];
        if (page === 'auditorium') {
          if (lobbyQueue) {
            showResetAt = Date.now();
            P.show = freshShow();
            discussion.close();
          } else {
            HouseNotice.apply(P.show, {withdraw:true});
            P.show.houseOut = false; P.show.fullAt = 0; P.show.intermissionUntil = 0;
            emitShow();
          }
        }
        d.wantNext = false;
        emit(page, { t: 'clear' });
        if (lobbyQueue && page === 'auditorium') emit(page, snapshot(page));
        log(`room: ${page} cleared from the panel`);
        break;
      case 'say':
      case 'add': {
        const nick = String(c.nick || '').trim().slice(0, 25);
        if (nick) onMessage({ nick, data: String(c.text || '').slice(0, 200) }, { force: true, say: c.cmd === 'say', emote: String(c.emote || '').trim().slice(0, 40) || null });
        break;
      }
      case 'yeefront': {
        // the panel's "Yee to the front" (owner, 11 Nov 2026): every seated chatter wearing a Yee emote who is not in
        // the front row gets the free front seat nearest to theirs; the screens walk them there (seat event, move)
        if (page !== 'auditorium') break;
        const taken = takenSeatIds();
        const front = (getSeats() || []).filter((s) => s.ri === 0 && !taken.has(s.id));
        let moved = 0;
        for (const e of P.roster) {
          if (!front.length) break;
          const cur = e.seat && YEE_EMOTES.has(e.emote) ? seatOf(e.seat) : null;
          if (!cur || cur.ri === 0 || e.steppedOut) continue;
          front.sort((a, b) => Math.abs(a.u - cur.u) - Math.abs(b.u - cur.u));
          e.seat = front.shift().id;
          emit('auditorium', { t: 'seat', nick: e.nick, seat: e.seat, move: true });
          moved++;
        }
        log(`room: Yee to the front: ${moved} moved, ${front.length} front seats still free`);
        break;
      }
      case 'who': {
        const commandOnly = lobbyQueue && c.value === 'cinema';
        const needsTag = c.value !== 'everyone' && !commandOnly;
        const tag = needsTag ? String(c.nick || '').trim().replace(/^@/, '').slice(0, 25) : null;
        if (needsTag && !/^[A-Za-z0-9_]{1,25}$/.test(tag)) break;
        const joinCommand = commandOnly || (lobbyQueue && c.value === 'tag-or-cinema');
        Object.assign(state.settings, { tag, fromPanel: true, joinCommand });
        publishJoinInfo();
        log(`room: who walks in: ${tag ? `tags ${tag}${joinCommand ? ' or !cinema' : ''}` : joinCommand ? '!cinema' : 'everyone'} (panel)`);
        break;
      }
      default:
        if (page === 'auditorium') applyShow(c);
        break;
    }
    if (page === 'auditorium') {
      if (c.cmd==='reset' || c.cmd==='runEvent' || (c.cmd==='screen' && SCREENS.includes(c.value))) discussion.close();
      else discussion.reconcile(P.show);
    }
    changed();
  }
  function applyShow(c) {
    const s = state.pages.auditorium.show;
    switch (c.cmd) {
      case 'phase':
        if (!['seating', 'dim', 'film', 'up'].includes(c.value)) return;
        if (c.value === s.phase) s.lightsOn = false;
        s.house = '';   // a scene sets the house lights itself
        s.phase = c.value; s.shot = 'push'; s.auto = false;
        if (c.value === 'seating') endHouseOut(s);   // as the page's setPhase
        if (c.value === 'film' && (s.screen !== 'auto' || s.intermissionUntil)) { HouseNotice.forget(s); s.screen = 'auto'; s.intermissionUntil = 0; emitShow(); }
        break;
      case 'movie': s.phase = 'film'; s.shot = 'movie'; s.auto = false; s.house = ''; if (s.screen !== 'auto' || s.intermissionUntil) { HouseNotice.forget(s); s.screen = 'auto'; s.intermissionUntil = 0; emitShow(); } break;
      case 'outro': if (s.phase === 'film' || s.shot === 'screen') s.shot = 'outro'; break;
      // panel regroup (29 Nov 2026): the camera on its own, in any scene: 'screen' pushes onto the cinema screen,
      // 'out' eases back out to the wide shot (the film, the lights and the people stay as they are)
      case 'camera':
        if (c.value === 'screen') s.shot = 'screen';
        else if (c.value === 'out' && (s.phase === 'film' || s.shot === 'screen')) s.shot = 'outro';
        break;
      // the house lights on their own, in any scene: 'down' | 'up', '' = as the scene has them (the next scene resets it)
      case 'house':
        if (!['down', 'up', ''].includes(c.value)) break;
        s.house = c.value; s.lightsOn = c.value === 'up' && s.phase === 'film';   // (lightsOn: pages from before 29 Nov)
        break;
      case 'phaseAuto': s.auto = !!c.on; break;
      // the panel's cinema screen picker: auto follows the phase (slides, then the film), or one slide / the film held
      case 'screen': if (SCREENS.includes(c.value)) { HouseNotice.forget(s); s.screen = c.value; s.intermissionUntil = 0; emitShow(); } break;
      case 'houseNotice': if (HouseNotice.apply(s, c)) emitShow(); break;
      case 'intermission':
        if ([0, 5, 10, 15].includes(c.minutes)) {
          if (c.minutes && s.intermissionUntil) break;
          s.intermissionUntil = c.minutes ? Date.now() + c.minutes * 60000 : 0;
          emitShow();
        }
        break;
      // litter toggle: off sweeps it all up; back on, the 10 min clock starts again from the next 60% full house
      case 'litter': s.litter = !!c.on; s.fullAt = 0; checkFull(); emitShow(); break;
      case 'lights': s.lightsOn = !!c.on && s.phase === 'film'; s.house = s.lightsOn ? 'up' : ''; break;
      case 'houseOut':
        if (c.on) { startHouseOut(s); emitShow(); } else endHouseOut(s);   // (told in order with the walk-ins that follow)
        break;
      default: break;
    }
  }

  /** a screen's /ctl/state post; only the leading screen's report updates the room */
  function screenState(st) {
    const page = st.page === 'auditorium' ? 'auditorium' : 'lobby';
    if (!st || st.id !== lead[page] || !Array.isArray(st.chatters)) return;
    reports[page] = { id: st.id, at: Date.now(), chatters: st.chatters, reportsSleep: st.reportsSleep === true, special: st.agents?.active === true,
      roomReady: st.roomReady === true, renderSleeping: st.renderSleeping === true };
    if (page === 'lobby') {
      const places = new Map(st.chatters.map((c) => [String(c.nick || '').toLowerCase(), c.status]));
      for (const e of state.pages.lobby.roster) {
        const p = places.get(e.key);
        if (p && p !== e.place) { e.place = p; dirty = true; }
      }
      if (dirty) changed();
    } else if (st.preshow && typeof st.preshow === 'object' && (!lobbyQueue || st.ts >= showResetAt)) {
      // automatic phases (download progress) happen in the page; the room keeps what the leading screen shows
      const s = state.pages.auditorium.show;
      const p = st.preshow;
      if (['seating', 'dim', 'film', 'up'].includes(p.phase) && p.phase !== s.phase) { s.phase = p.phase; changed(); }
      if (['push', 'movie', 'outro', 'screen'].includes(p.shot) && p.shot !== s.shot) { s.shot = p.shot; changed(); }
      if (['down', 'up', ''].includes(p.house) && p.house !== s.house) { s.house = p.house; changed(); }
      if (typeof p.auto === 'boolean' && p.auto !== s.auto) { s.auto = p.auto; changed(); }
      if (typeof p.lightsOn === 'boolean' && p.lightsOn !== s.lightsOn) { s.lightsOn = p.lightsOn; changed(); }
      discussion.reconcile(s);
    }
  }

  function emitShow() { emit('auditorium', { t: 'show', show: publicShow(), now: Date.now() }); }
  // the litter clock: the first moment the house is 60% seated (kept until a reset or the litter toggle)
  function checkFull() {
    const A = state.pages.auditorium;
    const all = getSeats();
    if (!A.show.litter || A.show.fullAt || !all?.length) return;
    if (A.roster.filter((e) => e.seat).length / all.length < LITTER_FULL) return;
    A.show.fullAt = Date.now();
    log('room: auditorium 60% full, litter starts in 10 min');
    emitShow();
    changed();
  }

  // Arrivals stay off-screen until a compatible seat can be held for the walk through the lobby.
  function pruneArrivals(now) {
    let expired = 0;
    for (const [key, guest] of arrivals) {
      if (now - guest.seenAt < ARRIVAL_QUIET_MS) continue;
      arrivals.delete(key);
      expired++;
    }
    return expired;
  }

  function setFastFill(on) {
    if (fastFill === on) return;
    fastFill = on;
    if (on) nextEntrance = Math.min(nextEntrance, Date.now() + 600);
    for (const page of PAGES) emit(page, { t: 'fillPace', fastFill });
  }
  function arrivalBurst(count) {
    const pressure = Math.min(1, Math.log(Math.max(1, count)) / Math.log(150));
    const group = 1 + Math.floor(4 * pressure ** 1.6);
    return { pressure, burst: Math.min(count, burstLeft || group) };
  }
  function yeeHasPriority(free, regularFree, burst) {
    return free.length > regularFree && regularFree <= burst;
  }
  function eligibleArrival(key, guest, now) {
    return now - guest.seenAt < ARRIVAL_QUIET_MS && !find('lobby', key) && !find('auditorium', key);
  }
  function admissionReason() {
    if (!arrivals.size) return '';
    if (rushing()) return 'Waiting for the exit to clear';
    if (quake()) return 'Waiting for the cinema repair';
    if (!entranceOpen) return 'Arrivals paused';
    const screen = readyLobbyReport(Date.now());
    if (!screen || screen.renderSleeping || !can('lobby','handoff')) return 'Waiting for active lobby';
    if (state.pages.auditorium.show.houseOut) return 'Everyone leaves is on';
    if (crowdEvery()>1 || state.pages.lobby.roster.length >= LOBBY.CAP) return 'Lobby at its crowd limit';
    const seats = getSeats();
    if (!seats?.length) return 'Waiting for seat layout';
    if ([...bookings.keys()].some(key=>arrivals.has(key))) return '';
    const taken = takenSeatIds();
    const free = seats.filter(s=>!taken.has(s.id));
    if (!free.length) return 'All seats assigned or held';
    if (free.every(s=>!s.ri) && ![...arrivals].some(([key, guest])=>YEE_EMOTES.has(arrivalAvatar(key, guest)))) return 'Only restricted front seats left';
    return '';
  }
  function currentHall(now) {
    const r = reports.auditorium;
    return r && r.id === lead.auditorium && now-r.at < 10000 ? r : null;
  }
  function showBusy(now) {
    return currentHall(now)?.special || specialActive();
  }
  function traffic(now) {
    const report = currentHall(now);
    if (!report) return null;
    // Exiting walkers can still be visible after the server released their seats.
    const counts = { walking:0, leaving:0, away:0, waiting:0 };
    for (const c of report.chatters) {
      if (Object.hasOwn(counts,c.movement)) counts[c.movement]++;
    }
    return counts;
  }
  // everyone inside, for the panel's guest search: [nick, room, where]
  function guestList(now) {
    const guests = [];
    for (const page of PAGES) {
      const r = reports[page];
      const live = r && r.id === lead[page] && now-r.at<10000;
      const statuses = new Map(live ? r.chatters.map(c=>[String(c.nick).toLowerCase(),c.status]) : []);
      for (const e of state.pages[page].roster) guests.push([e.nick,page,statuses.get(e.key) || (live?'Pending':'No report')]);
    }
    return guests;
  }
  function audience(now) {
    const guests = [...arrivals.values()].map(g=>[g.d.nick,'queue','Waiting']).concat(guestList(now));
    const taken = takenSeatIds();
    const labels={}, positions=new Map();
    const seats = getSeats() || [];
    for(const seat of seats){
      if(!seat.ri)continue;
      const block=seat.row+' · '+seat.block;
      positions.set(block,(positions.get(block)||0)+1);
      labels[seat.id]=block+' · seat '+positions.get(block);
    }
    const free = seats.filter(s => !taken.has(s.id));
    const regular = free.filter(s => s.ri !== 0);
    const yeePriority = yeeHasPriority(free, regular.length, arrivalBurst(arrivals.size).burst) &&
      [...arrivals].some(([key, guest]) => !bookings.has(key) &&
        YEE_EMOTES.has(arrivalAvatar(key, guest)) && eligibleArrival(key, guest, now));
    return {guests, labels, yeePriority,
      traffic:traffic(now), refillPaused:!!refillMinutes && showBusy(now),
      reason:admissionReason(), bookings:[...bookings], refillMinutes,
      seats:regular.map(s=>s.id)};
  }
  const queueStatus = () => ({ waiting: arrivals.size, intakeOpen, entranceOpen, fastFill,
    joinOverlay: state.settings.joinOverlay === true, lobbyConnected: can('lobby', 'handoff') });
  function admitNext() {
    if (!lobbyQueue || rushing() || quake() || !entranceOpen || !arrivals.size || !can('lobby', 'handoff')) return;
    const now = Date.now();
    const report = readyLobbyReport(now);
    if (!report || report.renderSleeping || !subs.lobby.get(lead.lobby)?.caps.has('handoff')) return;
    if (now < nextEntrance || crowdEvery() > 1 || state.pages.lobby.roster.length >= LOBBY.CAP) return;
    if (state.pages.auditorium.show.houseOut) return;
    const seats = getSeats();
    if (!seats?.length) return;
    const taken = takenSeatIds();
    const free = seats.filter(seat => !taken.has(seat.id));
    // Replace at most one compatible sleeper per interval, only with live demand.
    if (refillMinutes && !showBusy(now) && now-lastRefill >= 15000 && !free.some(s=>s.ri) &&
        ![...bookings.keys()].some(key=>arrivals.has(key)) &&
        [...arrivals].some(([key,g])=>now-g.seenAt < ARRIVAL_QUIET_MS && !find('lobby',key) && !find('auditorium',key)) &&
        !(free.length && [...arrivals].some(([key, guest])=>YEE_EMOTES.has(arrivalAvatar(key, guest)))) &&
        !state.pages.auditorium.roster.some(e=>!e.seat)) {
      lastRefill = now;
      const victim = sleepingGuests(now)?.filter(g=>g.seconds>=refillMinutes*60 &&
        seatOf(find('auditorium',g.key)?.seat)?.ri).sort((a,b)=>b.seconds-a.seconds)[0];
      if (victim && removeEntry('auditorium',victim.key,'home')) return;
    }
    if (!free.length && !bookings.size) return;
    const { pressure, burst } = arrivalBurst(arrivals.size);
    const regularFree = free.filter(seat => seat.ri !== 0).length;
    const prioritizeYee = yeeHasPriority(free, regularFree, burst);
    let next = null;
    for (const [key, guest] of arrivals) {
      if (!eligibleArrival(key, guest, now)) {
        arrivals.delete(key);
        continue;
      }
      const emote = arrivalAvatar(key, guest);
      const yee = YEE_EMOTES.has(emote);
      const reserved = bookings.get(key);
      if (!reserved && (!free.length || (!regularFree && !yee))) continue;
      const priority = prioritizeYee && yee && !reserved;
      if (!next || priority) next = { key, guest, emote, reserved };
      if (!prioritizeYee || priority) break;
    }
    if (!next) return;
    const { key, guest, emote, reserved } = next;
    const seat = reserved || chooseSeat({ emote, sitWith: guest.sitWith }, guest.d.data, taken);
    if (!seat) return;
    bookings.delete(key);
    arrivals.delete(key);
    onMessage(guest.d, { force: true, admission: { ...guest, seat, emote }, say: guest.say });
    // Increase pacing smoothly as the queue builds, but cap each burst at five.
    burstLeft = burst - 1;
    const delay = burstLeft ? 1450 - 800 * pressure : 5400 - 3000 * pressure;
    // Ease admission while an actual line is waiting at the auditorium door.
    // Keep making progress even when a guest is stuck waiting for a seat.
    const pacing = (traffic(now)?.waiting || 0) >= 4 ? 2 : 1;
    nextEntrance = now + pacing * delay * rand(0.85, 1.15) * (fastFill ? 0.55 : 1);
  }
  function arrivalPreview() {
    const guests = [];
    for (const [key, guest] of arrivals) {
      const emote = arrivalAvatar(key, guest);
      const alt = (lastEmotes.get(key) || []).filter(name => name !== emote);
      guests.push({ nick: guest.d.nick, emote, alt });
      if (guests.length === 12) break;
    }
    return guests;
  }

  const arrivalTimer = lobbyQueue ? setInterval(() => {
    if (can('lobby', 'preload')) {
      const guests = arrivalPreview();
      const signature = JSON.stringify(guests);
      if (signature !== lastArrivalPreview) {
        lastArrivalPreview = signature;
        emit('lobby', { t: 'arrivalPreview', guests });
      }
    }
    admitNext();
  }, 100) : null;
  arrivalTimer?.unref();
  // once a second: queued chatters quiet for 10 min leave the queue, as in the page
  const watching = () => subs.lobby.size + subs.auditorium.size > 0;
  // the last moment somebody watched, kept in the file: a PC that was off all night counts as unwatched too
  function checkIdle(now = Date.now()) {
    if (!idleMs) return;
    if (watching()) {
      if (state.asleep) { delete state.asleep; log('room: a screen opened, filling from chat again'); changed(); }
      if (!(now - state.seen < 30000)) { state.seen = now; changed(); }
      return;
    }
    if (!Number.isFinite(state.seen)) { state.seen = now; changed(); }
    if (state.asleep || now - state.seen < idleMs) return;
    startOver({ watched: false });
    state.asleep = true;
    changed();
    try { onIdle?.(); } catch (e) { log(`room: ${e.message}`); }
  }
  const timer = setInterval(() => {
    trimAway();
    checkIdle();
    const A = state.pages.auditorium;
    if (lobbyQueue) {
      const now = Date.now();
      pruneArrivals(now);
      recoverLobbyVisits(now);
      if (state.settings.joinOverlay) publishJoinInfo();
    }
    checkFull();
    if (!rushing()) {
      if (refill) { refill = false; seatQueue(1); }
      const next = late.entries().next().value;
      if (next) { late.delete(next[0]); onMessage(next[1]); }
    }
    if (subs.lobby.size && !stallGag()) peek();   // (only while a lobby screen is watching: nobody would see it otherwise)
    for (const e of [...A.roster]) if (!e.seat && Date.now() - e.last > AUD.QUEUE_QUIET_MS) removeEntry('auditorium', e.key, 'quiet');
    // held for the lobby walk: in once their walker is gone another way, no lobby screen is open, or it took too long
    for (const e of A.roster) {
      if (!e.hold) continue;
      if (!subs.lobby.size) letIn(e, 'no lobby screen');
      else if (!find('lobby', e.key)?.hall) letIn(e, 'lobby walker gone');
      else if (Date.now() > e.hold) letIn(e, 'took too long');
    }
    if (!lobbyQueue && !subs.lobby.size) {
      for (const e of [...state.pages.lobby.roster]) {
        if (Date.now() - Math.max(e.last || 0, e.at || 0) > LOBBY_STALE_MS) removeEntry('lobby', e.key, 'left');
      }
    }
  }, 1000);
  timer.unref?.();

  function summary(withQuestions = false, withSleepers = withQuestions) {
    const A = state.pages.auditorium;
    const capacity = getSeats()?.length || 0;
    const reserved = A.roster.filter(e => e.seat);
    const full = capacity > 0 && reserved.length >= capacity;
    const report = reports.auditorium;
    const seated = report && report.id === lead.auditorium && Date.now() - report.at < 10000
      ? new Set(report.chatters.filter(c => typeof c.status === 'string' && c.status.startsWith('seat ')).map(c => String(c.nick).toLowerCase()))
      : null;
    const arrivalsSettled = full && !!seated && reserved.every(e => e.steppedOut || seated.has(e.key));
    return { cataclysm: quake(), asleep: !!state.asleep, idleResetMs: idleMs, tag: state.settings.tag || null, joinCommand: state.settings.joinCommand === true, fromPanel: !!state.settings.fromPanel, queueOn: lobbyQueue,
      lobby: { people: state.pages.lobby.roster.length, screens: subs.lobby.size, ...(lobbyQueue ? { queue: queueStatus() } : {}) },
      auditorium: { incoming: A.roster.filter(e => e.hold).length, seated: reserved.length, held: reserved.filter(e => e.steppedOut).length, waiting: A.roster.length - reserved.length,
        seats: capacity, full, arrivalsSettled, screens: subs.auditorium.size, show: publicShow(),
        ...(withQuestions ? { questionDesk: discussion.panel(A.show) } : {}),
        ...(withSleepers && !lobbyQueue ? { guests: guestList(Date.now()) } : {}),
        ...(withSleepers && lobbyQueue ? { audience: audience(Date.now()), sitting: seated ? reserved.filter(e=>seated.has(e.key)).length : null, sleepAges: sleepingGuests(Date.now())?.map(guest => guest.seconds) ?? null } : {}) } };
  }

  return {
    chatFrame: (frame) => { if (!state.asleep || watching()) chatFrame(frame); }, command, startOver, depart, rush, screenState, subscribe, snapshot, summary,
    discussionAction: c => c.page==='auditorium' ? discussion.act(c,state.pages.auditorium.show) : 'Choose the auditorium.',
    flush: () => { if (closed) return; dirty = true; save(); },
    close: () => { closed = true; clearInterval(timer); clearInterval(arrivalTimer); clearTimeout(saveTimer); save(); },
    // the arrivals queue was switched: the next room starts with nobody in it, and with an admission rule it knows
    empty() {
      for (const page of PAGES) state.pages[page].roster = [];
      delete state.pages.auditorium.out;
      state.pages.auditorium.show.houseOut = false;
      state.away = [];
      state.settings.joinCommand = false;
      arrivals.clear(); bookings.clear(); late.clear();
      dirty = true;
    },
    state,   // for checks
  };
}

// What the screens themselves put back after startOver (they keep their own copy of the show and the camera), in this order.
// stay: the panel's Seating button also cuts to the auditorium; Reset all leaves the picture in the room it is in (28 Dec 2026)
const START_OVER = {
  lobby: [{ cmd: 'wide' }, { cmd: 'pollscreen', on: false }],
  auditorium: [{ cmd: 'intermission', minutes: 0 }, { cmd: 'screen', value: 'auto' }, { cmd: 'litter', on: true }, { cmd: 'house', value: '' },
    { cmd: 'phase', value: 'seating', stay: true }, { cmd: 'wide' }, { cmd: 'phaseAuto', on: true }],
};
const UNWATCHED_MS = 6 * 3600_000;   // (owner, 25 Dec 2026: "when none of the scenes are open for ... like 6 hours, they should reset automatically")

module.exports = { createRoom, messageEmotes, seatsFromLayout, START_OVER, UNWATCHED_MS };
