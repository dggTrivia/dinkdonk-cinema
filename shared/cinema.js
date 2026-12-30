/*
 * Shared logic for the cinema standby scenes (cinema-*.html).
 * Load after shared/core.js. Gives every scene the same rooms (the last five
 * films shown on dinkdonk.mov) and the same stream of walk-ins from chat.
 *
 *   Cinema.onRooms(fn)       fn(rooms, data) now (placeholders) and on every refresh.
 *                            rooms: [{ title, year, poster, rating, votes, watchedTs, conductor, method }] x5
 *   Cinema.onWalkIn(fn)      fn(w) for every chat message that tags the host (see ?tag= below):
 *                            { nick, emote, tokens, text, color, sub, ts, roomIndex, detour, features }
 *                            emote:  first emote of this message, else the last one this
 *                                    chatter used, else a stable default for the nick
 *                            detour: null | 'popcorn' | 'bathroom' (occasional easter eggs)
 *                            features: the chat message's DGG features (e.g. 'moderator')
 *   Cinema.onCombo(fn)       fn({ emote, count }) while chat runs an emote combo
 *   Cinema.onPurge(fn)       fn(nick) when a chatter is muted/banned: remove them
 *   Cinema.showtimes(data)   upcoming movie-night sessions [{ start, end, live }]
 *   Cinema.timeLocal(ts) / Cinema.dayShort(ts)
 *   Cinema.green             'off' or a CSS colour for the chroma-key screen (?green=)
 *   Cinema.tag               nick a message must mention to walk in, or null (everyone)
 *
 * Who walks in: only chatters whose message mentions the host (default arealhumanbean),
 * plus the host's own messages. ?tag=OtherNick changes the nick, ?everyone=1 lets every
 * chatter in. With ?demo=1 everyone walks in unless ?tag= is given.
 */
(() => {
  'use strict';

  const q = new URLSearchParams(location.search);
  // No Yee look unless the chatter is Yee to the room (owner 15 Nov 2026, audit F6): the front row is only for Yee, and
  // the room decides that from the chatter's own emote, so a YEE drawn at random (or from their other emotes) sat in
  // the back and "Yee to the front" skipped them. Same list as room.js / auditorium.html YEE_EMOTES.
  const YEE_LOOKS = new Set(['YEE', 'diNoThanks', 'YeeMODS', 'YeeLaugh', 'YeeSmug', 'nathanYee', 'TeddYEE', 'ComfYEE',
    'diNOWAY', 'YEEHAW', 'FeelsPeekMan', 'KYEK', 'YAM']);
  // (FeelsOkayMan took YEE's place in the list, so everyone else keeps the look they had: the pick is a hash of the name.
  // Only emotes DGG still serves: whoever walked in before its list arrived wore GIMI or SoSad and had no picture, 29 Dec 2026)
  const DEFAULT_POOL = ['PEPE', 'FeelsOkayMan', 'AYAYA', 'FeelsGoodMan', 'Wowee', 'NOBULLY', 'Klappa', 'PepeLaugh',
    'WEOW', 'monkaS', 'AngelThump', 'DuckerZ', 'BINGQILIN', 'AlienPls'];
  const PLACEHOLDER = ['Feature Presentation', 'Midnight Matinee', 'Coming Soon', 'Double Feature', 'Sneak Preview']
    .map((title) => ({ title, year: '', poster: null, rating: null, votes: null, watchedTs: null, conductor: '', method: '' }));

  const demo = q.has('demo') && q.get('demo') !== '0';
  const everyone = q.get('everyone') === '1' || (demo && !q.get('tag'));
  const TAG = everyone ? null : (q.get('tag') || 'arealhumanbean').replace(/^@/, '');
  const tagRe = TAG && new RegExp(`(^|[^a-z0-9_])@?${TAG.replace(/[^a-z0-9_]/gi, '')}(?![a-z0-9_])`, 'i');
  const walksIn = (m) => !TAG || m.nick.toLowerCase() === TAG.toLowerCase() || tagRe.test(m.text || '');

  const clean = (t) => (t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const lastEmote = new Map();     // nick -> last emote they used
  const roomOf = new Map();        // nick -> room index they last chose
  let pool = DEFAULT_POOL;
  let rooms = PLACEHOLDER;
  let data = null;
  const roomFns = [];
  const walkFns = [];
  // The arrivals queue of the local server (null: off, or the hosted edition): which emotes can't be a body there. An answer also
  // says that the queue decides who comes in, before the room's first snapshot does.
  const loadPolicy = () => ['lobby', 'auditorium'].includes(window.DD_ROOM_PAGE) && location.protocol.startsWith('http') && !window.DD_WEB
    ? fetch('/dgg/avatar-policy.json', { signal: AbortSignal.timeout(2000) })
      .then(response => response.ok ? response.json() : null)
      .then(list => Array.isArray(list) ? list : null)
      .catch(() => null)
    : Promise.resolve(null);
  let avatarPolicy = loadPolicy(), policyNames = [], basePool = DEFAULT_POOL;
  avatarPolicy.then((list) => { if (list && room.page && !room.live) room.handoff = true; });
  const checkAvatars = () => {
    boxyCheck = avatarPolicy.then(async list => {
      for (const name of policyNames) boxy.delete(name);
      policyNames = list || [];
      if (list) for (const name of list) boxy.add(name);
      else if (SB.emotes.css) await findBoxyEmotes();
      pool = basePool;
      const eligible = pool.filter(okAvatar);
      if (eligible.length >= 4) pool = eligible;
    });
  };

  SB.on('emotes', () => {
    const have = DEFAULT_POOL.filter((e) => SB.emotes.names.has(e));
    pool = have.length >= 4 ? have : [...SB.emotes.names].filter((e) => !YEE_LOOKS.has(e)).slice(0, 24);
    if (!pool.length) pool = DEFAULT_POOL;
    basePool = pool;
    checkAvatars();
  });
  let boxyCheck = null;   // the shared room waits for avatar eligibility before subscribing
  // remember a bounded number of chatters (oldest forgotten first)
  function remember(map, key, value) {
    map.delete(key);
    map.set(key, value);
    if (map.size > 4000) map.delete(map.keys().next().value);
  }

  // Emotes that don't work as a chatter's body: square "picture" emotes (an opaque rectangle, e.g. a photo)
  // are found by reading each emote's border pixels (same-origin copies via standby-server.js); the list
  // below adds ones the owner names by hand. Until the check has run, everything is allowed.
  const AVATAR_BLOCK = new Set(['JARVIS']);
  const boxy = new Set();
  const okAvatar = (name) => !!name && !AVATAR_BLOCK.has(name) && !boxy.has(name);
  async function findBoxyEmotes() {
    let list = [];
    try { list = await (await fetch('/dgg/emotes.json', { cache: 'no-store' })).json(); } catch { return; }
    const jobs = list.filter((e) => typeof e?.prefix === 'string' && e.image?.[0]?.url).map((e) => [e.prefix, e.image[0].url]);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const check = ([name, url]) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (w < 4 || h < 4) { resolve(); return; }
        canvas.width = w;
        canvas.height = h;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0);
        const a = ctx.getImageData(0, 0, w, h).data;
        let solid = 0;
        let n = 0;
        const at = (x, y) => { n += 1; if (a[(y * w + x) * 4 + 3] > 200) solid += 1; };
        for (let x = 0; x < w; x++) { at(x, 0); at(x, h - 1); }
        for (let y = 1; y < h - 1; y++) { at(0, y); at(w - 1, y); }
        if (solid / n > 0.8) boxy.add(name);   // the picture fills its frame: a square emote
        resolve();
      };
      img.onerror = () => resolve();
      img.src = `/dgg/emote-img?u=${encodeURIComponent(url)}`;
    });
    for (let i = 0; i < jobs.length; i += 8) await Promise.all(jobs.slice(i, i + 8).map(check));
    console.info(`[cinema] ${boxy.size} square emotes kept off chatters:`, [...boxy].sort().join(' '));
  }

  function defaultEmote(nick) { return pool[SB.hashHue(nick) % pool.length]; }

  function posterFor(entry) {
    if (!data || !entry) return null;
    const det = entry.ratingId && data.details?.ratings?.[entry.ratingId];
    if (det?.poster) return det.poster;
    const cards = [...(data.ratings || []), ...(data.best || []), ...(data.worst || [])];
    const card = cards.find((r) => r.id === entry.ratingId || clean(r.title) === clean(entry.title));
    return card?.poster || null;
  }

  function buildRooms() {
    const hist = data?.history || [];
    const picked = [];
    const seen = new Set();
    // Last five films shown; TV episodes only if there are not enough films.
    for (const pass of [(e) => e.type !== 'TV', () => true]) {
      for (const e of hist) {
        if (picked.length >= 5) break;
        const key = clean(e.title);
        if (seen.has(key) || !pass(e)) continue;
        seen.add(key);
        const det = e.ratingId && data.details?.ratings?.[e.ratingId];
        picked.push({
          title: e.title, year: e.year, poster: posterFor(e), rating: e.rating ?? null,
          votes: det?.votes?.length ?? null, watchedTs: e.watchedTs, conductor: e.conductor, method: e.method,
        });
      }
    }
    while (picked.length < 5) picked.push(PLACEHOLDER[picked.length]);
    return picked;
  }

  async function refresh() {
    try {
      const res = await fetch('/dd/data.json', { cache: 'no-store' });
      // (odd data: the last good data and rooms stay, instead of new data with old rooms)
      if (res.ok) { const prev = data; data = await res.json(); try { rooms = buildRooms(); } catch (error) { data = prev; throw error; } }
    } catch { /* keep the last rooms */ }
    // one failing handler no longer skips the others (QA 05 Nov)
    for (const fn of roomFns) { try { fn(rooms, data); } catch (error) { console.error('[cinema] rooms handler', error); } }
  }

  // ---------- shared room (web/PLAN-shared-rooms.md, shared/room.js) ----------
  // A page that sets window.DD_ROOM_PAGE ('lobby' or 'auditorium') before loading this script gets its walk-ins from
  // the server's room (GET /ctl/room) instead of deciding them itself: every screen of the room sees the same people,
  // emotes, lines and seats, and a reload comes back to the same room. ?room=0 turns it off. While the room can't be
  // reached (an old server, the server down) the page decides walk-ins itself, as before.
  const ROOM_PAGE = ['lobby', 'auditorium'].includes(window.DD_ROOM_PAGE) && q.get('room') !== '0' &&
    location.protocol.startsWith('http') ? window.DD_ROOM_PAGE : null;
  const room = { page: ROOM_PAGE, id: Math.random().toString(36).slice(2, 10), live: false, lead: false, handoff: false };
  const roomEvFns = [];
  let localWalkIns = !ROOM_PAGE;

  // a room entry (shared/room.js) as the walk-in object pages already take from onWalkIn
  function roomAvatar(e) {
    return [e.emote, ...(e.alt || []).filter(a => !YEE_LOOKS.has(a))].find(name => name && okAvatar(name)) || defaultEmote(e.nick);
  }
  function fromEntry(e, ev = {}) {
    const m = SB.parseMessage(e.d || { nick: e.nick, data: '' });
    // (F6) the room's own emote first; their other emotes only if not Yee, since the room seats by e.emote alone
    const emote = roomAvatar(e);
    return { nick: e.nick, emote, tokens: m.tokens, text: m.text, color: m.color, rainbow: m.rainbow, sub: m.sub,
      ts: e.last || Date.now(), roomIndex: e.roomIndex ?? 0, detour: e.detour ?? null, features: m.features,
      seed: e.seed >>> 0, seat: e.seat ?? null, steppedOut: e.steppedOut === true, place: e.place ?? null, at: e.at, follow: !!ev.follow,
      fromHall: !!ev.fromHall, carried: e.carried, rush: !!ev.rush, again: !!ev.again, say: !!ev.say, room: true };
  }
  let held = null;   // the queue was switched: events wait until it is known again which emotes can be a body
  function roomEvent(ev) {
    if (ev.page !== ROOM_PAGE) return;
    if (held) { held.push(ev); return; }
    if (ev.t === 'snapshot' && !window.DD_WEB && (ev.lobbyHandoff === true) !== room.handoff) {
      room.handoff = ev.lobbyHandoff === true;
      held = [ev];
      avatarPolicy = loadPolicy(); checkAvatars();
      Promise.race([boxyCheck, new Promise((ok) => setTimeout(ok, 5000))]).catch(() => {}).then(() => {
        const list = held; held = null;
        for (const e of list) try { roomEvent(e); } catch (error) { console.error('[cinema] room event', error); }
      });
      return;
    }
    // one place (shared/room.js letIn): an auditorium entry with e.hold is still walking the lobby to screen door 1;
    // the hall gets them in a later walk event, once they went through it
    if (ROOM_PAGE === 'auditorium') {
      if (ev.t === 'walk' && ev.e?.hold) return;
      if (ev.t === 'snapshot') ev = { ...ev, roster: ev.roster.filter((e) => !e.hold) };
    }
    if (ev.t === 'snapshot' || ev.t === 'lead') room.lead = ev.lead === room.id || ev.id === room.id;
    if (ev.t === 'walk') {
      const w = fromEntry(ev.e, ev);
      for (const fn of walkFns) { try { fn(w); } catch (error) { console.error('[cinema] walk-in handler', error); } }
      return;
    }
    if (ev.t === 'snapshot') {
      room.handoff = ev.lobbyHandoff === true;
      ev = { ...ev, roster: ev.roster.map((e) => fromEntry(e)) };
    }
    if (ev.t === 'arrivalPreview') ev = { ...ev, guests: ev.guests.map(e => roomAvatar(e)) };
    for (const fn of roomEvFns) { try { fn(ev); } catch (error) { console.error('[cinema] room handler', error); } }
  }
  function roomConnect() {
    // caps: what this page can play of the room's newer events (window.DD_ROOM_CAPS, e.g. 'peek,gag,vote'); the room only
    // sends those when a screen of the page says it can, so an older page never loses director turns to them
    const p = new URLSearchParams({ page: ROOM_PAGE, id: room.id, obs: window.obsstudio ? '1' : '0', who: TAG || '', caps: window.DD_ROOM_CAPS || '' });
    const es = new EventSource(((p) => { const h = location.hostname, alt = h === '127.0.0.1' ? 'localhost' : h === 'localhost' ? '127.0.0.1' : null; return alt && !window.DD_WEB && location.protocol === 'http:' && new URLSearchParams(location.search).get('streamhost') !== '0' ? `http://${alt}:${location.port}${p}` : p; })(`/ctl/room?${p}`))   /* streams on the other loopback name: QA 83 */;
    let fellBack = false;
    // no room for 10 s: walk-ins are decided here, unless the server says that a queue decides
    const alone = async (why) => {
      if (!room.live && !room.handoff) {
        const list = await loadPolicy();
        if (list && !room.live) { room.handoff = true; avatarPolicy = Promise.resolve(list); checkAvatars(); }
      }
      if (room.live || room.handoff) return;
      localWalkIns = fellBack = true;
      console.warn(`[cinema] ${why}: walk-ins decided here`);
    };
    let fallback = setTimeout(() => alone('room unreachable'), 10000);
    // the room counts as live once its snapshot arrived, not when the stream opens: a proxy that holds the stream back
    // (compression, 7 Nov) opened it and then delivered nothing, and the page sat empty instead of falling back
    es.onmessage = (e) => {
      let ev;
      try { ev = JSON.parse(e.data); } catch { return; }
      if (ev.t === 'snapshot' && !room.live) {
        room.live = true;
        localWalkIns = false;
        clearTimeout(fallback);
        if (fellBack) { fellBack = false; console.info('[cinema] room back: walk-ins from the room'); }
      }
      try { roomEvent(ev); } catch (error) { console.error('[cinema] room event', error); }
    };
    es.onerror = () => {
      if (room.live) {
        room.live = false;
        clearTimeout(fallback);
        fallback = setTimeout(() => alone('room lost'), 10000);
      }
      // an answer other than 200 (an old server without /ctl/room) closes the stream for good: try again later
      if (es.readyState === EventSource.CLOSED) { clearTimeout(fallback); alone('room closed'); setTimeout(roomConnect, 15000); }
    };
  }
  // After the emote list loaded and the square-emote check finished: emotes are resolved with both (a chatter's own
  // emote, or the default from `pool`), so every screen must have the same list before the first walk-in, or
  // chatters without an emote got different defaults on different screens (Lobby Map, 7 Nov). 25 s at the latest.
  if (ROOM_PAGE) {
    let started = false;
    const start = () => { if (!started) { started = true; roomConnect(); } };
    SB.on('emotes', () => {
      if (!boxyCheck) { start(); return; }
      Promise.race([boxyCheck, new Promise((ok) => setTimeout(ok, 20000))]).then(start, start);
    });
    setTimeout(start, 25000);
  }

  SB.on('msg', (m) => {
    const own = m.emotes.find(okAvatar);   // their first emote that works as a body
    if (own) remember(lastEmote, m.nick, own);
    if (!localWalkIns || room.handoff || !walksIn(m)) return;
    const last = lastEmote.get(m.nick);
    const emote = own || (okAvatar(last) ? last : null) || defaultEmote(m.nick);
    // Regulars mostly go back to the same room, sometimes they switch.
    let roomIndex = roomOf.get(m.nick);
    if (roomIndex == null || Math.random() < 0.3) roomIndex = Math.floor(Math.random() * 5);
    remember(roomOf, m.nick, roomIndex);
    const r = Math.random();
    const detour = r < 0.12 ? 'popcorn' : r < 0.17 ? 'bathroom' : null;
    const w = { nick: m.nick, emote, tokens: m.tokens, text: m.text, color: m.color, rainbow: m.rainbow, sub: m.sub, ts: m.ts, roomIndex, detour,
      features: m.features || [] };
    for (const fn of walkFns) {
      try { fn(w); } catch (error) { console.error('[cinema] walk-in handler', error); }
    }
  });

  function showtimes(d = data) {
    const now = Date.now();
    return (d?.schedule?.sessions || []).filter((s) => s.end > now).sort((a, b) => a.start - b.start)
      .map((s) => ({ start: s.start, end: s.end, live: s.start <= now }));
  }

  window.Cinema = {
    onRooms(fn) { roomFns.push(fn); fn(rooms, data); },
    onWalkIn(fn) { walkFns.push(fn); },
    // shared room only: fn(ev) for snapshot / seat / remove / follow / lead / clear (see shared/room.js)
    onRoom(fn) { roomEvFns.push(fn); },
    room,
    onCombo(fn) { SB.on('combo', fn); },
    onPurge(fn) { SB.on('purge', fn); },
    showtimes,
    defaultEmote,
    get rooms() { return rooms; },
    get data() { return data; },
    tag: TAG,
    // only opaque hex colours; anything else falls back to the standard key green
    green: q.get('green') === 'off' ? 'off'
      : (/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(q.get('green') || '') ? `#${q.get('green').replace(/^#/, '')}` : '#00ff00'),
    timeLocal: (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    dayShort: (ts) => new Date(ts).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
  };

  refresh();
  setInterval(refresh, 120_000);
})();
