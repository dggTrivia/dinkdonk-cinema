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

const LOBBY = { CAP: 40, HARD_CAP: 55, CROWD: 14 };              // lobby.html CAP, HARD_CAP, CROWD
const ARRIVAL_QUIET_MS = 15 * 60_000;
const MISSING_LOBBY_VISIT_MS = 60_000;
const CINEMA_JOIN = /^!cinema(?:\s|$)/i;
const AUD = { MAX_QUEUE: 270, QUEUE_QUIET_MS: 10 * 60000 };       // auditorium.html MAX_QUEUE, QUEUE_QUIET_MS
// 14 Nov 2026 (owner): with no lobby screen open nobody in the lobby moves, so the room kept 40 chatters "at the
// usher gate" for up to 73 min (crowd thinning held new arrivals back meanwhile) and the next screen to open sent
// them all to the usher at once. While no lobby screen is open, a chatter quiet for this long has gone inside.
const LOBBY_STALE_MS = 10 * 60000;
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

// seats from the auditorium's layout JSON (auditorium.html builds the same list): id "F:main:7.25"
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
 *   layoutFile  roxy3d/qa11/cinema_layout_13.json (auditorium seats)
 *   emoteNames  () => Set of DGG emote names (may be empty until the emote list loaded)
 */
function createRoom({ file = null, layoutFile = null, emoteNames = () => new Set(), log = () => {}, crowd = () => undefined, lobbyQueue = false } = {}) {
  const arrivals = new Map();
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
    auto: !lobbyQueue, screen: 'auto', noticeText: '', intermissionUntil: 0, litter: true, fullAt: 0 });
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
  const remember = (map, key, value) => { map.delete(key); map.set(key, value); if (map.size > 4000) map.delete(map.keys().next().value); };
  // latest screen reports, per page: { id, at, chatters } (only the leading screen's)
  const reports = { lobby: null, auditorium: null };
  // room-mode screens: page -> Map(id -> { send, obs, since })
  const subs = { lobby: new Map(), auditorium: new Map() };
  const lead = { lobby: null, auditorium: null };

  // ---------- saving ----------
  let dirty = false;
  let saveTimer = null;
  function changed() {
    dirty = true;
    if (!file || saveTimer) return;
    saveTimer = setTimeout(save, 3000);
  }
  // Retry Windows file locks between event-loop turns while chat and the host panel stay responsive.
  function save(failures = 0, closing = false) {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!file || !dirty) return;
    dirty = false;
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(`${file}.tmp`, JSON.stringify(state));
      fs.renameSync(`${file}.tmp`, file);
    } catch (e) {
      dirty = true;
      const locked = ['EPERM', 'EBUSY', 'EACCES'].includes(e.code);
      if (locked && failures < 4) {
        const delay = 25 * (failures + 1);
        if (closing) {
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, delay);
          save(failures + 1, true);
        } else {
          saveTimer = setTimeout(() => save(failures + 1), delay);
        }
      } else {
        log(`room: save failed: ${e.message}${closing ? '' : ' (trying again in 10 s)'}`);
        if (!closing) saveTimer = setTimeout(save, 10_000);
      }
    }
  }
  function load() {
    if (!file) return;
    try {
      const s = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (s?.v !== 1 || !s.pages) return;
      if (s.settings && typeof s.settings === 'object') Object.assign(state.settings, s.settings);
      for (const p of PAGES) {
        const src = s.pages[p];
        if (!src) continue;
        if (src.director) Object.assign(state.pages[p].director, src.director, { wantNext: false });
        // A fresh local movie night keeps host preferences but starts with empty rooms and the default show.
        if (lobbyQueue) {
          Object.assign(state.pages[p].director, { on: true, nextAt: freshDirector().nextAt });
          continue;
        }
        if (Array.isArray(src.roster)) state.pages[p].roster = src.roster.filter((e) => e && typeof e.key === 'string');
        if (p === 'auditorium' && src.show) {
          const { shadowRound, singAlongAt, ...show } = src.show;   // (both retired 29 Nov 2026)
          Object.assign(state.pages[p].show, show);
          if (!SCREENS.includes(state.pages[p].show.screen) && state.pages[p].show.screen !== 'notice') state.pages[p].show.screen = 'auto';
        }
      }
      if (lobbyQueue) { changed(); return; }
      log(`room: loaded ${state.pages.lobby.roster.length} in the lobby, ${state.pages.auditorium.roster.length} in the auditorium`);
    } catch { /* first start */ }
  }
  load();
  const discussion = createDesk(emitShow);
  const publicShow = () => ({...state.pages.auditorium.show, discussion:discussion.projector()});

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
    if (lobbyQueue && page === 'lobby' && sub.caps.has('avatarpreload')) {
      send(JSON.stringify({ page, t: 'arrivalPreview', guests: arrivalPreview() }));
    }
    electLead(page);   // after the snapshot: a new leader hears about it in a 'lead' event
    // only this connection's own entry: the same screen id reconnecting before its old connection had closed lost the new
    // one when the old one finally closed (audit 15 Nov 2026, F7)
    return () => { if (subs[page].get(id) !== sub) return; subs[page].delete(id); electLead(page); };
  }

  function joinInfo() {
    const { tag, joinCommand, joinOverlay } = state.settings;
    return { enabled: joinOverlay === true, tag: tag || null,
      joinCommand: !!tag && joinCommand === true, intakeOpen, entranceOpen };
  }

  function publishJoinInfo() {
    if (!lobbyQueue) return;
    const info = joinInfo();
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
    // the panel's lobby crowd setting (shared/settings.js, like lobby.html ?crowd=): 0 = never thin, else 4-60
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
  function wantFollow(page) {
    const d = state.pages[page].director;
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
  function takenSeatIds() {
    const occupied = state.pages.auditorium.roster.map(entry => entry.seat);
    const walking = lobbyQueue ? state.pages.lobby.roster.map(entry => entry.heldSeat) : [];
    return new Set([...occupied, ...walking].filter(Boolean));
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
  function seatQueue() {
    const A = state.pages.auditorium;
    if (A.show.houseOut) return;
    for (const e of A.roster) {
      if (e.seat) continue;
      const seat = chooseSeat(e, e.d?.data);
      if (!seat) continue;   // a non-Yee can't take a front seat, but a Yee further back in the queue still can
      e.seat = seat;
      emit('auditorium', { t: 'seat', nick: e.nick, seat });
      changed();
    }
  }

  function removeEntry(page, key, why) {
    const P = state.pages[page];
    const i = P.roster.findIndex((e) => e.key === key);
    if (i < 0) return false;
    const [e] = P.roster.splice(i, 1);
    if (page === 'lobby') missingLobbyVisits.delete(key);
    emit(page, { t: 'remove', nick: e.nick, why });
    changed();
    if (page === 'auditorium' && e.seat) seatQueue();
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
    if (!entry || cmd.seed !== entry.seed) {
      return find('auditorium', key)?.seed === cmd.seed && Number.isInteger(cmd.seed) ? 'accepted' : 'stale';
    }
    if (!subs.lobby.get(cmd.screen)?.caps.has('handoff')) return 'retry';
    removeEntry('lobby', key, 'left');
    if (!cmd.entered || find('auditorium', key)) return 'accepted';
    if (entry.emote === 'MOPPING') {
      emit('auditorium', { t: 'janny', nick: entry.nick, d: entry.d });
      return 'accepted';
    }
    const now = Date.now();
    const renderedAvatar = typeof cmd.emote === 'string' && emoteNames().has(cmd.emote) && !blockedAvatar(cmd.emote);
    const emote = entry.lockedAvatar || !renderedAvatar ? entry.emote : cmd.emote;
    const carried = ['soda', 'popcorn', 'cocoa'].includes(cmd.carried) ? cmd.carried : null;
    const { heldSeat, ...walker } = entry;
    const arrival = { ...walker, emote, carried, place: null, at: now };
    const held = seatOf(heldSeat);
    if (!state.pages.auditorium.show.houseOut) {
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
    if (now - entry.last < ARRIVAL_QUIET_MS && arrivals.size < 512) {
      arrivals.set(entry.key, { d: entry.d, seenAt: entry.last, say: false, lockedAvatar: entry.lockedAvatar });
    }
  }

  function readyLobbyReport(now) {
    const report = reports.lobby;
    return report?.id === lead.lobby && report.roomReady && now - report.at < 10_000 ? report : null;
  }

  function recoverLobbyVisits(now) {
    const report = readyLobbyReport(now);
    const walkers = new Map(report?.chatters.map(guest => [String(guest.nick || '').toLowerCase(), guest.seed]));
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
    const walks = tagMatcher(tag);
    const cinemaSignup = lobbyQueue && !!tag && state.settings.joinCommand === true && CINEMA_JOIN.test(text.trim());
    const taggedSignup = lobbyQueue && !!tag && walks('', text);
    if (!force && !cinemaSignup && !walks(nick, text)) return;
    const chosenAvatar = !force && (cinemaSignup || taggedSignup)
      ? own.find(name => name !== 'MOPPING') : undefined;
    const slim = slimMsg({ ...d, nick }, text);
    const now = Date.now();
    for (const page of admission ? ['lobby'] : PAGES) {
      const P = state.pages[page];
      const e = find(page, key);
      // the MOPPING look (the cpMOP penguin) in the auditorium is a janny, like a mod's (owner, 16 Nov 2026): no seat,
      // in even when the hall is full, mopping instead of sitting (auditorium.html onModMessage)
      if (page === 'auditorium' && (!lobbyQueue || e) && ((own[0] === 'MOPPING' && !e?.lockedAvatar) || e?.emote === 'MOPPING')) {
        if (e) removeEntry(page, key, 'panel');
        emit(page, { t: 'janny', nick, d: slim });
        continue;
      }
      if (e) {
        // already in the room: they talk (a seated chatter keeps their emote, as in the page)
        e.d = slim;
        e.last = now;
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
          arrivals.set(key, { d: slim, say, seenAt: now, lockedAvatar: chosenAvatar || queued?.lockedAvatar });
        }
        continue;
      }
      if (page === 'lobby' && !force && crowdSkip(nick)) continue;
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
          entry.last = admission.seenAt;
          if (admission.lockedAvatar) {
            entry.lockedAvatar = admission.lockedAvatar;
            entry.emote = admission.lockedAvatar;
            entry.alt = alt.filter(name => name !== entry.emote).slice(0, 3);
          }
        }
      }
      if (page === 'auditorium') admitAuditorium(entry);
      else P.roster.push(entry);
      emit(page, { t: 'walk', e: entry, again: false, follow: wantFollow(page) || voteFollow(page, text), say });
      changed();
      if (page === 'lobby' && P.roster.length > LOBBY.HARD_CAP) {
        // the page fades out its oldest walker over the hard cap; the room does the same, for every screen
        removeEntry(page, P.roster[0].key, 'cap');
      }
    }
  }

  function purge(nick) {
    const key = String(nick || '').trim().toLowerCase();
    if (!key) return;
    arrivals.delete(key);
    discussion.purge(key);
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
      case 'resetCinema':
        if (!lobbyQueue) return;
        lastEmotes.clear();
        roomOf.clear();
        setFastFill(false);
        for (const room of PAGES) {
          const director = state.pages[room].director;
          Object.assign(director, { on: true, nextAt: freshDirector().nextAt });
          command({ cmd: 'reset', page: room });
        }
        emit('lobby', snapshot('lobby'));
        return queueStatus();
      case 'director': d.on = !!c.on; if (d.on) d.nextAt = Math.min(d.nextAt, Date.now() + 20000); break;
      case 'every': { const v = num(c.value, 30, 1800); if (v != null) d.every = v; break; }
      case 'zoom': { const v = num(c.value, 1.2, 3); if (v != null) d.zoom = v; break; }
      case 'next': d.wantNext = true; break;
      case 'wide':
        d.wantNext = false;
        if (page === 'auditorium') {
          if (P.show.phase === 'film') P.show.shot = 'movie';
          else P.show.shot = 'push';
          emitShow();
        }
        break;
      case 'random': {
        const list = page === 'auditorium' ? P.roster.filter((e) => e.seat && !e.steppedOut) : P.roster;
        const pick = list[Math.floor(Math.random() * list.length)];
        if (pick) emit(page, { t: 'follow', nick: pick.nick, manual: true });
        break;
      }
      case 'remove': removeEntry(page, key, 'panel'); break;
      case 'reentryPass': {
        const e = page === 'auditorium' && find(page, key);
        if (!e || P.show.houseOut || !e.seat || e.seat !== c.seat || typeof c.away !== 'boolean' || !!e.steppedOut === c.away) return;
        if (c.away) e.steppedOut = true;
        else delete e.steppedOut;
        emit(page, {t:'reentryPass', nick:e.nick, seat:e.seat, away:c.away});
        break;
      }
      // the leading auditorium screen's usher kicked them, or a dozer went home (?leave=)
      case 'kicked': removeEntry(page, key, c.why === 'home' ? 'home' : 'kicked'); break;
      // a lobby screen saw them leave on their own (in through a door, home, on the bus, run over): the room forgets
      // them so a reload doesn't bring them back; the other screens let their own walker finish the exit
      case 'left':
        if (lobbyQueue && page === 'lobby') return finishLobbyVisit(key, c);
        removeEntry(page, key, 'left');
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
        // the panel's Reeducate: a Yee wearer becomes the Pepe version for good (every screen of that scene plays the show:
        // lobby.html, auditorium.html)
        const e = find(page, key);   // lobby and auditorium (owner, 16 Nov 2026: the auditorium too)
        const to = e && PEPE_OF[e.emote];
        if (!to || e.steppedOut) break;
        const from = e.emote;
        e.emote = to;
        e.reeducated = true;
        e.alt = (e.alt || []).filter((a) => !PEPE_OF[a]);
        // auditorium: the new Pepe leaves the front row (Yee only) once the show is over (the screens play the walk,
        // auditorium.html reeduMove): the nearest free seat in another row, or, in a full hall, the seat of a seated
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
              move = { seat: v.seat, kick: v.nick };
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
        const tag = c.value === 'everyone' ? null : String(c.nick || '').trim().replace(/^@/, '').slice(0, 25);
        if (c.value !== 'everyone' && !/^[A-Za-z0-9_]{1,25}$/.test(tag)) break;
        Object.assign(state.settings, { tag, fromPanel: true, joinCommand: lobbyQueue && c.value === 'tag-or-cinema' });
        publishJoinInfo();
        log(`room: who walks in: ${tag ? `tags ${tag}` : 'everyone'} (panel)`);
        break;
      }
      default:
        if (page === 'auditorium') applyShow(c);
        break;
    }
    if (page === 'auditorium') {
      const manualCue = c.cmd === 'runEvent' && typeof c.event === 'string' && !!c.event
        && typeof c.requestId === 'string' && c.requestId.length > 0 && c.requestId.length <= 80;
      if (c.cmd === 'reset' || manualCue || (c.cmd === 'screen' && SCREENS.includes(c.value))) discussion.close();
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
        if (c.value === 'seating' && s.houseOut) { s.houseOut = false; seatQueue(); }   // as the page's setPhase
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
        s.houseOut = !!c.on;
        if (s.houseOut) {
          // everyone stands up and leaves: the room forgets the seated ones; whoever waits outside stays queued
          const A = state.pages.auditorium;
          A.roster = A.roster.filter((e) => !e.seat);
        } else seatQueue();
        break;
      default: break;
    }
  }

  /** a screen's /ctl/state post; only the leading screen's report updates the room */
  function screenState(st) {
    const page = st.page === 'auditorium' ? 'auditorium' : 'lobby';
    if (!st || st.id !== lead[page] || !Array.isArray(st.chatters)) return;
    reports[page] = { id: st.id, at: Date.now(), chatters: st.chatters, reportsSleep: st.reportsSleep === true,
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
  const queueStatus = () => ({ waiting: arrivals.size, intakeOpen, entranceOpen, fastFill,
    joinOverlay: state.settings.joinOverlay === true, lobbyConnected: can('lobby', 'handoff') });
  function admitNext() {
    if (!lobbyQueue || !entranceOpen || !arrivals.size || !can('lobby', 'handoff')) return;
    const now = Date.now();
    const report = readyLobbyReport(now);
    if (!report || report.renderSleeping || !subs.lobby.get(lead.lobby)?.caps.has('handoff')) return;
    if (now < nextEntrance || crowdEvery() > 1 || state.pages.lobby.roster.length >= LOBBY.CAP) return;
    if (state.pages.auditorium.show.houseOut) return;
    const seats = getSeats();
    if (!seats?.length) return;
    const taken = takenSeatIds();
    const free = seats.filter(seat => !taken.has(seat.id));
    if (!free.length) return;
    const frontOnly = free.every(seat => seat.ri === 0);
    const count = arrivals.size;
    let admitted = false;
    for (const [key, guest] of arrivals) {
      if (now - guest.seenAt >= ARRIVAL_QUIET_MS || find('lobby', key) || find('auditorium', key)) {
        arrivals.delete(key);
        continue;
      }
      const emote = guest.lockedAvatar || lastEmotes.get(key)?.[0];
      if (frontOnly && !YEE_EMOTES.has(emote)) continue;
      const seat = chooseSeat({ emote }, guest.d.data, taken);
      if (!seat) continue;
      arrivals.delete(key);
      onMessage(guest.d, { force: true, admission: { seat, seenAt: guest.seenAt, lockedAvatar: guest.lockedAvatar }, say: guest.say });
      admitted = true;
      break;
    }
    if (!admitted) return;
    // Increase pacing smoothly as the queue builds, but cap each burst at five.
    const pressure = Math.min(1, Math.log(count) / Math.log(150));
    const group = 1 + Math.floor(4 * pressure ** 1.6);
    burstLeft = Math.min(count, burstLeft || group) - 1;
    const delay = burstLeft ? 1450 - 800 * pressure : 5400 - 3000 * pressure;
    nextEntrance = now + delay * rand(0.85, 1.15) * (fastFill ? 0.55 : 1);
  }
  function arrivalPreview() {
    const guests = [];
    for (const [key, { d, lockedAvatar }] of arrivals) {
      const [emote, ...alt] = lastEmotes.get(key) || [];
      guests.push({ nick: d.nick, emote: lockedAvatar || emote, alt: lockedAvatar ? [emote, ...alt].filter(name => name && name !== lockedAvatar) : alt });
      if (guests.length === 12) break;
    }
    return guests;
  }

  const arrivalTimer = lobbyQueue ? setInterval(() => {
    if (can('lobby', 'avatarpreload')) {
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
  const timer = setInterval(() => {
    const A = state.pages.auditorium;
    if (lobbyQueue) {
      const now = Date.now();
      pruneArrivals(now);
      recoverLobbyVisits(now);
    }
    checkFull();
    if (subs.lobby.size && !stallGag()) peek();   // (only while a lobby screen is watching: nobody would see it otherwise)
    for (const e of [...A.roster]) if (!e.seat && Date.now() - e.last > AUD.QUEUE_QUIET_MS) removeEntry('auditorium', e.key, 'quiet');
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
    const seated = full && report?.id === lead.auditorium && Date.now() - report.at < 10000
      ? new Set(report.chatters.filter(c => typeof c.status === 'string' && c.status.startsWith('seat ')).map(c => String(c.nick).toLowerCase()))
      : null;
    const arrivalsSettled = !!seated && reserved.every(e => e.steppedOut || seated.has(e.key));
    return { tag: state.settings.tag || null, joinCommand: state.settings.joinCommand === true, fromPanel: !!state.settings.fromPanel, resetCinema: lobbyQueue || undefined,
      lobby: { people: state.pages.lobby.roster.length, screens: subs.lobby.size, ...(lobbyQueue ? { queue: queueStatus() } : {}) },
      auditorium: { seated: reserved.length, held: reserved.filter(e => e.steppedOut).length, waiting: A.roster.length - reserved.length,
        seats: capacity, full, arrivalsSettled, screens: subs.auditorium.size, show: publicShow(),
        ...(withQuestions ? { questionDesk: discussion.panel(A.show) } : {}),
        ...(withSleepers && lobbyQueue ? { sleepAges: sleepingGuests(Date.now())?.map(guest => guest.seconds) ?? null } : {}) } };
  }

  return {
    chatFrame, command, screenState, subscribe, snapshot, summary,
    discussionAction: c => c.page==='auditorium' ? discussion.act(c,state.pages.auditorium.show) : 'Choose the auditorium.',
    flush: () => { dirty = true; save(); },
    close: () => { clearInterval(timer); clearInterval(arrivalTimer); save(0, true); },
    state,   // for checks
  };
}

module.exports = { createRoom, messageEmotes, seatsFromLayout };
