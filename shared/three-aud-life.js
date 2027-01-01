// Christmas auditorium controller for cinema-3d. Ported from auditorium.html at a36574a4.
// Keep the room protocol and simulation local. Only the world draws the cards.
(() => {
  'use strict';
  const q = new URLSearchParams(location.search);
  // Christmas makeover (owner, 5 Dec 2026: "always on, remove later"): decorations, Santa hats, holiday life and text.
  // ?xmas=0 shows the normal room for comparison; in January the default flips. (No extra screen slide: the screen
  // rotation was trimmed on purpose on 29 Nov; the existing slides only get holiday wording.)
  const XMAS = q.get('xmas') !== '0';
  if (XMAS) document.querySelectorAll('#preshow .ps-small').forEach((el) => {
    if (el.textContent === 'Thank you for your patience') el.textContent = 'Thank you for your patience · please silence your sleigh bells';
  });
  if (q.get('wcontain') === '0') document.getElementById('stage')?.classList.add('no-wcontain');   // (perf 29 Nov: see .w CSS)
  const BREATH = q.get('breath') === 'off' ? 0.001 : Math.max(0, Number(q.get('breath')) || 0);   // sleepers' breath steps (0 = by zoom; see the dozing code)
  let breathZoom = 1;   // the camera's zoom, kept by the camera step (walkers are drawn before the camera exists)
  // (perf 4 Dec 2026, walker step) A seated chatter keeps the same position, pose and depth for minutes, yet each frame
  // the step built ~10 style strings per chatter (toFixed, templates) only for style() to find them unchanged, read the
  // emote's data-flip from the DOM and called performance.now() twice: most of the step's time with a full house. Now a
  // value is rebuilt only when a number it is made from changed (same strings, same writes). In the WebGL room the
  // chatters' own HTML is hidden, but their emotes' CSS animations kept running: every animated emote restyled every
  // frame for nothing (the canvas draws the emotes from its own atlas and clock). They are paused there (.emote-pause).
  // ?walk=ref: the step as before and the emotes animating; ?walkcheck=1: after every step, compare each cached style
  // value with what the old step would have written and count mismatches; DD_WALK.stats() = the walker loop's time.
  const WALK_REF = q.get('walk') === 'ref', WALKCHECK = q.get('walkcheck') === '1';
  // (queue 106, owner 20 Dec 2026: walkers got stuck behind someone standing in the aisle: a janny at work, a guest
  // waiting at a door. Someone who has stood still of their own accord for over a second no longer holds the line;
  // a queue that is moving still keeps its gaps. ?walkfix=0 = before. window.__walkStats: seconds spent held.)
  const WALKFIX = q.get('walkfix') !== '0';
  const walkStats = window.__audWalkStats = { who: () => [...walkers.values()].filter((w) => !w.sitting && w.path && !w.rush && !w.late).map((w) => [w.nick || w.key, ...w.pos]), held: 0, walking: 0, longest: 0 };
  if (!WALK_REF) document.getElementById('stage')?.classList.add('emote-pause');
  let walkNow = 0;   // performance.now() once per frame for every chatter's step
  const walkT = { n: 0, ms: 0, max: 0, checked: 0, bad: 0, firstBad: null };
  window.DD_WALK = { mode: WALK_REF ? 'ref' : 'fast', stats: () => ({ ...walkT }),
    reset() { Object.assign(walkT, { n: 0, ms: 0, max: 0, checked: 0, bad: 0, firstBad: null }); } };
  const QB_TEST = q.has('qb') && Number.isFinite(Number(q.get('qb'))) ? Math.max(0, Math.min(1, Number(q.get('qb')))) : null;
  const $ = (id) => document.getElementById(id);
  const h = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text != null) el.textContent = text; return el; };
  const drawn = new WeakMap();
  const style = (el, prop, value) => {
    let cache = drawn.get(el);
    if (!cache) { cache = Object.create(null); drawn.set(el, cache); }
    if (cache[prop] !== value) { cache[prop] = value; el.style[prop] = value; }
  };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rand = (a, b) => a + Math.random() * (b - a);

  // 16 = draft 15 dressed for Christmas (Astra job 26, 5 Dec 2026): same camera, seats, routes and screen, own plates.
  const DRAFT = '16', ART = 'roxy3d/qa11/';
  const glRoom = window.worldHall.cards;
  let tunnelShot = null;
  const audItems = (DRAFT === '15' || DRAFT === '16') ? window.createAuditoriumItems?.($('stage')) : null;
  window.auditoriumItemArt = audItems;
  const world = $('world');
  const nameLayer = $('names');
  const bubLayer = $('bubbles');
  // bubble look: neon (owner's pick, 07 Nov 2026); ?bubstyle=0 the old dialog box, 1..5 the other drafts
  // (the control panel can switch it live: setBubStyle, "panel settings" further down)
  let BUB_STYLE = Math.min(5, Math.max(0, Math.round(Number(q.get('bubstyle') ?? 3)) || 0));
  if (BUB_STYLE) document.documentElement.classList.add(`bs${BUB_STYLE}`);
  function setBubStyle(v) {
    document.documentElement.classList.remove(`bs${BUB_STYLE}`);
    BUB_STYLE = Math.min(5, Math.max(0, Math.round(Number(v)) || 0));
    if (BUB_STYLE) document.documentElement.classList.add(`bs${BUB_STYLE}`);
  }
  // bubble placement (owner, 18 Nov 2026: bubbles drifted far from their speakers in busy chat), ?bubmode= / panel 'bubmode':
  //  leash  = never more than LEASH px from the speaker. With no room that close, the oldest full bubble nearby (this
  //           one included) shrinks to a one-line chip; a bubble moved off its speaker gets a tether line to them
  //  static = classic: right over the head (below the seat over the film), bubbles may overlap (the newest on top)
  //  stack  = the stacking layout up to 18 Nov
  const BUB_MODES = ['leash', 'static', 'stack'];
  let BUB_MODE = BUB_MODES.includes(q.get('bubmode')) ? q.get('bubmode') : 'static';   // owner 18 Nov 2026: static is the default
  const LEASH = clamp(Number(q.get('leash')) || 150, 60, 400);   // ?leash=N (px) for tuning
  const SVGNS = 'http://www.w3.org/2000/svg';
  const tetherSvg = document.createElementNS(SVGNS, 'svg');
  tetherSvg.id = 'tethers';
  tetherSvg.setAttribute('viewBox', '0 0 1920 1080');
  bubLayer.prepend(tetherSvg);   // under the bubbles
  const tethered = new Set();    // drawn this frame (tick)
  function setBubMode(v) {
    v = BUB_MODES.includes(v) ? v : 'static';
    if (v === BUB_MODE) return;
    BUB_MODE = v;
    for (const w of bubOrder) if (w.bub) w.bubFresh = true;   // next placement snaps
  }
  function chipBubble(w) {
    if (!w.bub || w.bubChip) return;
    w.bubChip = true;
    w.bub.classList.add('chip');
    w.bubbleMeasured = null;   // re-measured in the next tick
  }
  const boxDist = (px, py, l, t, r, b) => Math.hypot(Math.max(l - px, 0, px - r), Math.max(t - py, 0, py - b));
  // a line from the bubble's tail tip to the speaker, in their name color; null = hide
  function tether(w, x1, y1, x2, y2, op) {
    let t = w.teth;
    if (x1 == null) { if (t?.on) { t.g.style.display = 'none'; t.on = false; } return; }
    if (!tetherSvg.isConnected) bubLayer.prepend(tetherSvg);   // (a reset empties the bubble layer)
    if (!t) {
      const g = document.createElementNS(SVGNS, 'g');
      const a = document.createElementNS(SVGNS, 'line'), b = document.createElementNS(SVGNS, 'line'), c = document.createElementNS(SVGNS, 'circle');
      a.setAttribute('stroke', 'rgba(0,0,0,.65)'); a.setAttribute('stroke-width', '5'); a.setAttribute('stroke-linecap', 'round');
      b.setAttribute('stroke', w.bubCol || '#9fd0ff'); b.setAttribute('stroke-width', '2.2'); b.setAttribute('stroke-linecap', 'round');
      c.setAttribute('r', '3.5'); c.setAttribute('fill', w.bubCol || '#9fd0ff'); c.setAttribute('stroke', 'rgba(0,0,0,.65)'); c.setAttribute('stroke-width', '1.5');
      g.append(a, b, c);
      tetherSvg.append(g);
      t = w.teth = { g, a, b, c, on: true, key: '' };
    }
    if (!t.on) { t.g.style.display = ''; t.on = true; }
    const key = `${x1.toFixed(0)},${y1.toFixed(0)},${x2.toFixed(0)},${y2.toFixed(0)},${op}`;
    if (key === t.key) return;   // write only on a change (perf)
    t.key = key;
    for (const l of [t.a, t.b]) { l.setAttribute('x1', x1.toFixed(1)); l.setAttribute('y1', y1.toFixed(1)); l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1)); }
    t.c.setAttribute('cx', x2.toFixed(1)); t.c.setAttribute('cy', y2.toFixed(1));
    t.g.setAttribute('opacity', op);
  }

  // ---------- pre-show + house lights ----------
  const phases = ['seating', 'dim', 'film', 'up'];
  const show = { phase: phases.includes(q.get('phase')) ? q.get('phase') : 'seating', auto: true,
    download: { available: false }, completedAt: 0, name: '', slide: 0, audience: '',
    shot: 'push',     // how the film is framed: push (Film), movie (Movie, no zoom) or outro (Film outro);
                      // screen: the panel's Camera: Push to the screen, in any scene (panel regroup, 29 Nov 2026)
    lightsOn: false,
    house: '',        // the panel's Lights: 'down' | 'up' on their own, '' = as the scene has them (the next scene resets it)
    screen: 'auto',   // the panel's screen picker: auto (slides, then the film in the Film phase), upnext / loading /
                      // audience (that slide held), film (the film whatever the phase)
    litter: true,     // the panel's Litter toggle
    fullAt: 0 };      // Date.now() when the house first reached 60% (the litter clock); 0 = not yet / swept
  let preshowEvents = null;
  let timedEventsEnabled = true;
  const SLIDES = ['upnext', 'loading', 'audience'];
  // (owner, 29 Nov 2026: the movie quiz, framing charts, house curtains, silhouette game and organ sing-along are gone)
  const screenChoices = ['auto', ...SLIDES, 'film'];
  const BALLOT_SLIDE = SLIDES.length;
  let ballot = null, lastProjectorPhase = '';
  show.intermissionUntil = 0;
  let roomHasBreakClock = false;
  const filmOnScreen = () => !show.intermissionUntil && (show.screen === 'film' || (show.screen === 'auto' && (show.phase === 'film' || (bridge.linked && bridge.projector))));
  function breakSeconds() {
    return show.intermissionUntil ? Math.max(0, Math.ceil((show.intermissionUntil - Date.now()) / 1000)) : null;
  }
  function drawBreakClock() {
    const seconds = breakSeconds();
    if (seconds === null) return;
    const digits = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    const time = $('ps-break-time'), caption = $('ps-break-caption');
    if (time.textContent !== digits) time.textContent = digits;
    const message = seconds ? 'Time remaining' : 'Please take your seats';
    if (caption.textContent !== message) caption.textContent = message;
  }
  // litter (queue 60, see stepLitter)
  // (the answer is kept: asking the media query itself makes the browser finish all pending style work first, and the camera
  // step asks on every frame; perf, 28 Dec 2026)
  const reducedMotion = { matches: false };
  { const asked = matchMedia('(prefers-reduced-motion: reduce)'); reducedMotion.matches = asked.matches; asked.addEventListener('change', () => { reducedMotion.matches = asked.matches; }); }
  const LITTER = { DELAY: 10 * 60000, GROW: 25 * 60000, MAX: 140, FULL: 0.6 };
  const LITTER_PREVIEW = q.has('littermin') ? Math.max(0, Number(q.get('littermin')) || 0) * 60000 : null;
  let litterSpots = null, litterList = null, litterSeed = 0, litterShown = 0;
  const litterEls = [];
  let alwaysGreen = q.get('screen') === 'green';   // (panel setting "Screen always green", live)
  // Once the dim art has fully faded in, the lit art under it stops being drawn, so only one set is decoded.
  let dimDoneTimer = 0, lightsAt = -1e9;
  let pushWanted = false;   // Film (push) with the lights down; Lights down alone keeps the wide shot (owner 7 Nov)
  let houseDark = false;    // the house lights are down (the scene's, or the panel's Lights on their own)
  function scheduleDimDone() {
    clearTimeout(dimDoneTimer);
    const st = $('stage').classList;
    if (!st.contains('lights-down')) { st.remove('dim-done'); return; }
    if (st.contains('dim-ready')) dimDoneTimer = setTimeout(() => { if (st.contains('lights-down')) st.add('dim-done'); }, 6500);
  }
  function syncFlat() { const st = $('stage').classList; st.toggle('lights-flat', st.contains('lights-down') && !st.contains('has-dim-art')); }
  // The applause when the house lights come up (A13) starts once they are up: the fade takes 6 s, and the whole house
  // hopping in the middle of it made every lights-up show 21-24 frames a frame late at 60 fps (1-3 without the
  // applause; perf 11 Nov 2026, res/run_audup_11nov.txt). ?clapwait=0: 1.8 s into the fade, as it was.
  const CLAP_WAIT = q.get('clapwait') === '0' ? 1800 : 6200;
  function applyPhase() {
    preshowEvents?.checkPhase();
    // lightsOn: the house lights come up while the film keeps playing (credits); the next phase brings them back
    const down = show.house ? show.house === 'down' : (show.phase === 'dim' || show.phase === 'film') && !show.lightsOn;
    houseDark = down;
    const dimmed = down !== $('stage').classList.contains('lights-down');
    if (dimmed) {
      // the lights come up: applause (A13), unless they went down again in the meantime
      if (!down) setTimeout(() => { if (!$('stage').classList.contains('lights-down')) crowdReact('clap'); }, CLAP_WAIT);
      $('stage').classList.toggle('lights-down', down);
      syncFlat();
      lightsAt = performance.now();
      scheduleDimDone();
    }
    // Film only: the director moves onto the screen 10 s after the lights go down, or at once when they already are
    // (Lights down -> Film). Lights down alone, Movie and Film outro keep the wide shot.
    // Camera: Push to the screen (shot 'screen') moves in at once, whatever the scene and the lights
    const filmPush = down && show.phase === 'film' && show.shot === 'push';
    const wantPush = filmPush || show.shot === 'screen';
    if (wantPush !== pushWanted || (dimmed && filmPush)) {
      pushWanted = wantPush;
      director.screenAt = wantPush ? performance.now() + (dimmed && filmPush ? 10000 : 0) : 0;
    }
    const green = alwaysGreen || filmOnScreen();
    const discussion = !green && !show.intermissionUntil && show.phase==='up' && show.screen==='auto' && show.discussion;
    const notice = !!discussion || (!green && !show.intermissionUntil && show.screen === 'notice' && !!show.noticeText);
    const question = discussion?.question;
    const noticeText = discussion ? (question?.text || 'Type !ask followed by your question in chat.') : (show.noticeText || '');
    const noticeLabel = discussion ? (question ? (question.nick ? 'Question from '+question.nick : 'Question from the host') : 'Audience Q&A') : 'Announcement';
    $('preshow').classList.toggle('with-notice', notice);
    $('ps-notice').hidden = !notice;
    $('ps-notice').classList.toggle('long', noticeText.length > 56);
    if ($('ps-notice-label').textContent !== noticeLabel) $('ps-notice-label').textContent = noticeLabel;
    if ($('ps-notice-text').textContent !== noticeText) $('ps-notice-text').textContent = noticeText;
    $('ps-break').hidden = !show.intermissionUntil;
    $('preshow').classList.toggle('on-break', !!show.intermissionUntil);
    drawBreakClock();
    if (show.screen === 'auto' && !green && show.phase === 'up' && lastProjectorPhase !== 'up' && ballot) {
      showSlide(BALLOT_SLIDE);
    } else if ((green && show.slide >= BALLOT_SLIDE) || (show.slide === BALLOT_SLIDE && show.phase !== 'up')) {
      showSlide(0);
    }
    lastProjectorPhase = show.phase;
    holdSlide();
    $('screenq').style.display = screenPoly && green ? 'block' : 'none';
    $('preshow').style.display = screenPoly && !green ? 'block' : 'none';
    $('stage').dataset.phase = show.phase;
    screenFill();
    sendScreen();
  }
  function setPhase(phase, manual = false) {
    if(window.worldHall?.agents?.castLocked)return;
    if (!phases.includes(phase)) return;
    if (manual) { show.auto = false; show.completedAt = 0; }
    if (phase !== show.phase) { director.outro = false; show.shot = 'push'; show.lightsOn = false; show.house = ''; }
    if (phase === 'seating') houseOut = false;
    show.phase = phase;
    applyPhase();
  }
  function autoPhase(now) {
    if(window.worldHall?.agents?.castLocked)return;
    const d = show.download;
    if (!show.auto || !d.available) return;
    if (d.progress >= .9 && (show.phase === 'seating' || show.phase === 'up')) setPhase('dim');
    if (d.completed && show.completedAt && now - show.completedAt >= 10000 && show.phase !== 'film') setPhase('film');
  }
  function eta(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '';
    if (seconds < 60) return 'Less than a minute';
    const mins = Math.ceil(seconds / 60);
    return mins < 60 ? `About ${mins} min` : `About ${Math.floor(mins / 60)} h ${mins % 60} min`;
  }
  // polls forever: a throw while showing the result (below) no longer stops the polling, and with it the automatic
  // dim and film phases (QA 05 Nov)
  async function pollDownload() {
    try { await pollDownloadOnce(); } catch (error) { console.error('[auditorium] download', error); }
    setTimeout(pollDownload, 2000);
  }
  async function pollDownloadOnce() {
    let d = { available: false };
    try {
      const r = await fetch('/qb/progress', { cache: 'no-store', signal: AbortSignal.timeout(3500) });
      const j = r.ok && await r.json();
      if (j?.available && typeof j.name === 'string' && Number.isFinite(j.progress)) {
        d = { available: true, name: j.name, progress: clamp(j.progress, 0, 1),
          eta_s: Number.isFinite(j.eta_s) ? j.eta_s : null, state: String(j.state || ''), completed: j.completed === true };
      }
    } catch { /* old server or Web UI offline: keep a calm, useful pre-show */ }
    if (QB_TEST !== null) d = { available: true, name: q.get('qbname') || 'Test feature', progress: QB_TEST, eta_s: 240, state: 'downloading', completed: false };
    const now = performance.now();
    if (!show.auto || !d.available || !d.completed || d.name !== show.name) show.completedAt = 0;
    if (show.auto && d.completed && !show.completedAt) show.completedAt = now;
    show.name = d.name || '';
    show.download = d;
    $('ps-progress').hidden = !d.available;
    // Stay below 100 until qBittorrent actually reports completion.
    $('ps-percent').textContent = d.available ? `${d.completed ? 100 : Math.min(99, Math.floor(d.progress * 100))}%` : '';
    $('ps-fill').style.width = `${d.available ? d.progress * 100 : 0}%`;
    $('ps-eta').textContent = d.available ? (d.completed ? 'The feature is ready. Settle in...' : eta(d.eta_s)) : '';
    $('ps-meme').hidden = !d.available;
    if (d.available) ride(d.progress);
    const feature = showFeature(d.available ? d.name : '');
    autoPhase(now);
  }

  // ---------- what's downloading: title, poster and IMDb rating ----------
  // From the torrent name: the English title(s) and year of a tracker-style name
  // ("Телефонная будка / Phone Booth (Джоэл Шумахер / Joel Schumacher) [2002, США, триллер, BDRip]") or the title,
  // season and year of a scene-style one ("Black.Mirror.S03.1080p.BluRay.x265-KONTRAST"). Looked up on Cinemeta
  // (Stremio's open IMDb mirror: no key, CORS open); with no match the cleaned-up title still shows.
  function parseRelease(name) {
    const s = String(name || '');
    const yearM = s.match(/[[(]\s*((?:19|20)\d\d)\b/) || s.match(/\b((?:19|20)\d\d)\b/);
    const year = yearM ? +yearM[1] : null;
    if (s.includes(' / ')) {
      const parts = s.split(/\s[[(]/)[0].split(' / ').map((p) => p.trim()).filter(Boolean);
      const latin = parts.filter((p) => /[a-z]/i.test(p) && !/[а-яё]/i.test(p));
      const seasonM = s.match(/(?:Сезон|Season)\s*:?\s*(\d{1,2})/i);
      const series = !!seasonM || /Сери[ия]|Спецэпизод|Episode/i.test(s) || latin.length > 1;
      return { title: latin[0] || parts[0] || s, extra: latin.length > 1 ? latin.slice(1).join(' · ') : '',
        season: seasonM ? +seasonM[1] : null, year, series };
    }
    const clean = s.replace(/\.(mkv|mp4|avi|m4v|ts)$/i, '').replace(/[._]+/g, ' ');
    const cut = clean.search(/\b(S\d{1,2}(E\d{1,3})?|(19|20)\d\d|\d{3,4}p|BluRay|BDRip|BRRip|WEB|WEBRip|HDTV|DVDRip|REMUX|x26[45]|HEVC|UHD|4K)\b/i);
    const se = clean.match(/\bS(\d{1,2})(?:E(\d{1,3}))?\b/i);
    return { title: (cut > 0 ? clean.slice(0, cut) : clean).replace(/[\s([-]+$/, '').trim() || s, extra: '',
      season: se ? +se[1] : null, episode: se?.[2] ? +se[2] : null, year, series: !!se };
  }
  const CINEMETA = 'https://v3-cinemeta.strem.io';
  const norm = (t) => String(t || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');
  async function cinemeta(path) {
    const r = await fetch(`${CINEMETA}/${path}`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  async function lookupRelease(rel) {
    const startYear = (m) => parseInt(m.releaseInfo || m.year, 10);
    for (const type of rel.series ? ['series', 'movie'] : ['movie', 'series']) {
      const found = (await cinemeta(`catalog/${type}/top/search=${encodeURIComponent(rel.title)}.json`)).metas || [];
      const named = found.filter((m) => norm(m.name) === norm(rel.title));
      // a film's year within one (release dates differ by country); a series started on or before the release
      const fits = (m) => !rel.year || (type === 'movie' ? Math.abs(startYear(m) - rel.year) <= 1 : !(startYear(m) > rel.year));
      const pick = named.find(fits) || (!rel.year && named[0]) || found.find((m) => fits(m) && norm(m.name).includes(norm(rel.title)));
      if (!pick) continue;
      const meta = (await cinemeta(`meta/${type}/${pick.id}.json`)).meta || pick;
      return { type, name: meta.name || pick.name, year: meta.releaseInfo || meta.year || pick.releaseInfo || '',
        rating: Number(meta.imdbRating) > 0 ? Number(meta.imdbRating).toFixed(1) : '',
        genres: (meta.genres || []).slice(0, 2), poster: '/ext/img?u=' + encodeURIComponent(`https://images.metahub.space/poster/medium/${pick.id}/img`) };   // the server keeps a copy (ext-images.js)
    }
    return null;
  }
  // one lookup per release name, remembered for a week across reloads
  const featureCache = new Map();
  function featureInfo(name) {
    if (!featureCache.has(name)) {
      featureCache.set(name, (async () => {
        const key = `auditorium-feature:${name}`;
        try { const c = JSON.parse(localStorage.getItem(key) || 'null'); if (c && Date.now() - c.at < 7 * 86400000) return c.info; } catch { /* no storage */ }
        const rel = parseRelease(name);
        let found = null;
        try { found = await lookupRelease(rel); } catch { featureCache.delete(name); }   // offline: try again next poll
        const info = { rel, found };
        if (found) try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), info })); } catch { /* no storage */ }
        return info;
      })());
    }
    return featureCache.get(name);
  }
  let featureShown = null, tonightFeature = null;
  async function showFeature(name) {
    if (name === featureShown) return;
    featureShown = name;
    const info = name ? await featureInfo(name) : null;
    if (name !== featureShown) return;   // the download changed while this was looked up
    // the lookup failed (offline; featureInfo dropped it from the cache): look again in a minute. It never retried,
    // since the next poll returned early on the same name (QA 05 Nov)
    if (name && !featureCache.has(name)) setTimeout(() => { if (featureShown === name) featureShown = null; }, 60000);
    const { rel, found } = info || {};
    $('ps-loading').textContent = name ? 'Now loading' : 'The feature will begin shortly';
    $('ps-ftitle').hidden = !info;
    $('ps-ftitle').textContent = found?.name || rel?.title || '';
    const sub = [];
    if (rel?.extra) sub.push(rel.extra);
    else if (rel?.season) sub.push(`Season ${rel.season}${rel.episode ? `, episode ${rel.episode}` : ''}`);
    // the release's own year first (a season or special, not when the series started); genres when there's room
    const year = rel?.year || (found?.type === 'series' ? '' : found?.year);
    if (year) sub.push(String(year));
    if (found?.genres?.length && sub.length < 2) sub.push(found.genres.join(', '));
    $('ps-fsub').hidden = !sub.length;
    $('ps-fsub').textContent = sub.join(' · ');
    $('ps-film').hidden = !found;
    const im = $('ps-film-poster');
    im.hidden = !found?.poster;
    im.onerror = () => { im.hidden = true; };
    if (found?.poster) im.src = found.poster; else im.removeAttribute('src');
    $('ps-rating').hidden = !found?.rating;
    // (text nodes, not innerHTML: the rating comes from an outside API)
    $('ps-rating').replaceChildren(...(found?.rating ? [h('b', '', `★ ${found.rating}`), ' IMDb'] : []));
    tonightFeature = found;
    tonight();
  }

  // ---------- download memes ----------
  // DGG jokes (from roxy3d/memes/SHORTLIST.md), each with an emote that fits: a new one each time the loading
  // slide comes round
  const MEMES = [
    ['WWWWaiting', 'Feature in 5™'],
    ['Hmm', 'The slow blade penetrates the shield.'],
    ['DinkDonk', 'BREAKING NEWS: still loading'],
    ['NOTHINGBURGER', 'Nothing ever happens.'],
    ['YesHoney', 'YES OR NO: is it done yet?'],
    ['Clueless', 'Seeding after the movie, right?'],
    ['CINEMA', 'Absolute cinema. Soon.'],
    ['glorp', 'It came from the chat.'],
  ];
  let memeAt = Math.floor(Math.random() * MEMES.length);
  // an emote at most `height` tall and `maxW` wide
  const emoteFit = (name, height, maxW) => { const { w, h: eh } = SB.emoteSize(name); return SB.emoteEl(name, Math.min(height, maxW * eh / w)); };
  function nextMeme(step = 1) {
    memeAt += step;
    const [emote, cap] = MEMES[memeAt % MEMES.length];
    $('ps-meme-em').replaceChildren(emoteFit(emote, 96, 170));
    $('ps-meme-cap').textContent = cap;
  }
  // chat's most-posted emote of the last 3 minutes rides the progress bar (Buddy when chat is quiet)
  const chatEmotes = [];
  let riderName = '';
  function topEmote(now) {
    while (chatEmotes.length && now - chatEmotes[0][0] > 180000) chatEmotes.shift();
    const count = new Map();
    for (const [, e] of chatEmotes) count.set(e, (count.get(e) || 0) + 1);
    let best = 'dggL', n = 0;
    for (const [e, c] of count) if (c > n) { best = e; n = c; }
    return best;
  }
  function ride(progress) {
    const name = topEmote(performance.now());
    if (name !== riderName) {
      riderName = name;
      const el = emoteFit(name, 30, 70);
      SB.faceEmote(el, name, 1);   // looks the way the bar fills
      $('ps-rider').replaceChildren(el);
    }
    $('ps-rider').style.left = `${progress * 100}%`;
  }
  // every emote chat posts while the feature loads floats up one of the screen's edges, a few at a time
  let lastPop = 0;
  function popEmote(name) {
    const now = performance.now(), pops = $('ps-pops');
    if (!name || now - lastPop < 900 || pops.childElementCount >= 6) return;
    lastPop = now;
    const el = h('div', 'ps-pop');
    // the outer strips only, clear of the meme and the progress (the row spans about 13-87 % of the screen)
    el.appendChild(emoteFit(name, 46, 70));
    el.style.left = `${Math.random() < 0.5 ? rand(1, 5) : rand(88, 92)}%`;
    el.addEventListener('animationend', () => el.remove());
    pops.appendChild(el);
  }
  SB.on('msg', (m) => {
    const names = [...new Set(m.emotes || [])];
    const now = performance.now();
    for (const e of names) chatEmotes.push([now, e]);
    // trimmed here too: topEmote() only runs while a download shows, and hours without one grew this without end
    while (chatEmotes.length && now - chatEmotes[0][0] > 180000) chatEmotes.shift();
    if (show.download.available && $('preshow').style.display === 'block') popEmote(names[0]);
  });
  nextMeme(0);
  // emote art arrives after the page starts: redraw the meme and the rider with it
  SB.on('emotes', () => { nextMeme(0); riderName = ''; });
  // The film coming up = the winner of the newest film poll, unless it has been played already. A played poll winner
  // shows up in the ratings (and in history with that poll's id), so "Tonight" never names the film that just ended.
  // A conductor's pick without a poll can't be known in advance: then the screen stays on the generic title.
  const titleKey = (t) => String(t || '').replace(/\s*\(\d{4}\)\s*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  function upcomingFilm(data) {
    const ended = (p) => data?.details?.polls?.[p.id]?.endedAt || 0;
    const polls = (data?.polls || []).map((p, i) => ({ p, i, w: p.winners?.[0] }))
      .filter(({ w }) => w && (w.poster || /\(\d{4}\)\s*$/.test(w.title || '')))   // film polls only (not "Yes", "Conductor choice")
      .sort((a, b) => ended(b.p) - ended(a.p) || a.i - b.i);                         // newest first; the list order breaks ties
    const latest = polls[0];
    if (!latest) return null;
    const key = titleKey(latest.w.title);
    const rated = [...(data?.ratings || []), ...Object.values(data?.details?.ratings || {})].some((r) => titleKey(r.title) === key);
    const played = (data?.history || []).some((h) => h.polls?.includes(latest.p.id) || (titleKey(h.title) === key && h.watchedTs >= ended(latest.p)));
    if (rated || played) return null;
    return { title: latest.w.title.replace(/\s*\(\d{4}\)\s*$/, ''), poster: latest.w.poster };
  }
  // Up next: the poll winner (said as such); without one, what is downloading (once it is found on Cinemeta); without
  // either, no title is claimed
  let pollFilm = null;
  function updateBallot(data) {
    const ratings = new Map((data?.ratings || []).map(r => [r.id, r]));
    let latest = null;
    for (const entry of data?.history || []) {
      if (entry.type !== 'Movie' || !entry.title || !entry.ratingId || !Number.isFinite(entry.watchedTs)) continue;
      if (latest && latest.at >= entry.watchedTs) continue;
      const summary = ratings.get(entry.ratingId);
      const votes = summary?.votes ?? data?.details?.ratings?.[entry.ratingId]?.votes?.length;
      const score = summary?.avg ?? entry.rating;
      if (!Number.isInteger(votes) || votes < 1 || !Number.isFinite(score) || score < 0 || score > 5) continue;
      latest = {title: entry.title, at: entry.watchedTs, score, votes};
    }
    ballot = latest;
    if (!ballot) { if (show.slide === BALLOT_SLIDE) showSlide(0); return; }
    const title = $('ps-ballot-title');
    title.textContent = ballot.title;
    title.classList.toggle('long-title', ballot.title.length > 34);
    $('ps-ballot-score').textContent = ballot.score.toFixed(2) + ' / 5';
    $('ps-ballot-count').textContent = ballot.votes + (ballot.votes === 1 ? ' audience vote' : ' audience votes');
  }
  Cinema.onRooms((rooms, data) => {
    updateBallot(data);
    const film = upcomingFilm(data);
    const card = film && [...(data?.ratings || []), ...(data?.best || []), ...(data?.worst || [])].find((r) => titleKey(r.title) === titleKey(film.title));
    pollFilm = film && { title: film.title, poster: film.poster || card?.poster };
    tonight();
  });
  function tonight() {
    const film = pollFilm || (tonightFeature && { title: tonightFeature.name, poster: tonightFeature.poster });
    $('ps-kicker').textContent = (pollFilm ? 'Up next · chat voted for' : film ? 'Up next' : 'DINK DONK cinema') + (XMAS ? ' · happy holidays' : '');
    $('ps-title').textContent = film ? film.title : 'Next movie coming up';
    const poster = film?.poster;
    const im = $('ps-poster');
    im.hidden = !poster;
    im.onerror = () => { im.hidden = true; };
    if (poster) im.src = poster; else im.removeAttribute('src');
  }
  // ?slidefade=seq: the old slide fades out (0.4 s) before the next fades in (0.4 s), so two are never half visible
  // together (default: the 0.8 s cross-fade)
  let SEQ_FADE = q.get('slidefade') === 'seq';   // (panel setting "Pre-show slide change", live: setSeqFade)
  function setSeqFade(on) {
    SEQ_FADE = !!on;
    document.querySelectorAll('.ps-slide').forEach((el) => { el.style.transition = SEQ_FADE ? 'opacity .4s' : ''; });
  }
  if (SEQ_FADE) setSeqFade(true);
  // the panel's screen picker holds one slide (no rotation); auto rotates them
  function showSlide(i) {
    const slides = document.querySelectorAll('.ps-slide');
    if (i === show.slide) return;
    slides[show.slide].classList.remove('active');
    show.slide = i;
    if (slides[i].contains($('ps-meme'))) nextMeme();
    const next = slides[i];
    if (SEQ_FADE) setTimeout(() => { if (show.slide === i) next.classList.add('active'); }, 400); else next.classList.add('active');
  }
  function holdSlide() { const i = SLIDES.indexOf(show.screen); if (i >= 0) showSlide(i); }
  setInterval(() => {
    if (show.intermissionUntil || show.screen !== 'auto' || alwaysGreen || filmOnScreen() || tunnelOpen || performance.now() - landedAt < 5000) return;
    let next = show.slide >= BALLOT_SLIDE ? 0 : show.slide + 1;
    if (next === BALLOT_SLIDE && !(show.phase === 'up' && ballot)) next = 0;   // the last rating: lights up only
    showSlide(next);
  }, 8000);
  function audience() {
    const seated = [...walkers.values()].filter((w) => w.sitting);
    const key = seated.map((w) => `${w.key}:${w.nm.style.color}:${w.rainbow}`).join('|');
    if (key === show.audience) return;
    show.audience = key;
    const credits = $('ps-credits');
    credits.replaceChildren();
    for (const w of seated) {
      const line = h('div');
      line.style.color = w.nm.style.color;
      line.append(h('span', w.rainbow ? 'rbt' : '', w.nick));
      credits.append(line);
    }
    credits.style.animationDuration = `${Math.max(24, seated.length * 1.6)}s`;
  }
  let scale = 1;
  const ZOOM = clamp(Number(q.get('zoom')) || 1.85, 1.2, 3);
  const DIRECTOR_ON = q.get('director') !== '0';
  // ?maxres=<px height> (off by default): never pick art sharper than this output height needs, zoom included
  const MAXK = q.has('maxres') ? clamp((Number(q.get('maxres')) || 1080) / 1080, 0.5, 4) : Infinity;
  const dpr = () => Math.min(MAXK, scale * (devicePixelRatio || 1) *
    (director.on || director.follow || director.wantNext || director.screenAt ? director.zoom : 1));
  let artTwo = null;
  function applyArtRes() {
    const two = dpr() > 1.3;
    if (artTwo === two) return;
    audItems?.resolution(two);
    artTwo = two;
  }
  let viewportW = 0, viewportH = 0;
  SB.on('resize', (s) => {
    scale = s; viewportW = innerWidth; viewportH = innerHeight;
    artTwo = null; applyArtRes();
  });

  // ---------- projection (filled from the layout JSON's camera) ----------
  let K = 0.7071067811875, OX = 890, OY = 370;
  const P = (u, v, z) => [OX + (u - v) * 60 * K, OY + ((u + v) * 30 - z) * K];
  let EH = 31.5;    // emote height: 90% of the lobby's 50 px, scaled with this camera
  let MAXW = 100.8;   // 3.2 x EH: wide emotes keep the full height up to 3.2:1, PARDNER/YEEHAW are 100 x 32 (owner, 20 Dec 2026, queue 96; was 1.48:1)

  // seat geometry from the draft reports: cushion anchor tier+36, back top tier+62 at v+0.29
  // the sitter is drawn a little back from the seat line, so the head sits centred over its own backrest
  // ?sitz= (cushion lift, zpx) and ?sitscale= (seated emote size) are for comparing looks
  let SIT_Z = Number(q.get('sitz')) || 48;   // (SIT_Z and SIT_SCALE: panel settings, live)
  const SIT_DV = 0.2, BACK_Z = 62, BACK_DV = 0.29, LEG_DV = 0.45;
  let SIT_SCALE = clamp(Number(q.get('sitscale')) || 1.2, 0.5, 2);   // owner picked 1.2x + backrest cut (04 Nov)
  const SPEED = 1.35;          // tiles per second on the flat
  const STAIR_SPEED = 0.85;    // climbing
  // the panel's Walking speed (owner, 23 Dec 2026); a rush never gets slower than normal
  let QUAKE_SHAKE_HALL = Math.min(1.5, Math.max(0, q.has('quakeshake') ? Number(q.get('quakeshake')) || 0 : 1));
  const quakeHall = { on: false, guests: [], sweeper: null, jumped: false, next: 0, lights: false, shift: [0, 0], lead: [0, 0], blocked: false, sayAt: 0, said: [], drops: '' };
  // OBS moves the film at once, but shows this page's picture 40 to 120 ms later: so while the ground shakes the film's corners
  // wait for the wall (measured in OBS, roxy3d/NOTES-141; ?quakelead= in ms, below 0 = later)
  const QUAKE_LEAD = Math.min(0.3, Math.max(-0.3, q.has('quakelead') ? Number(q.get('quakelead')) / 1000 || 0 : -0.08));
  let WALK = clamp(Number(q.get('walkspeed')) || 1, 0.5, 2);
  const walkOf = (w) => w.rush ? Math.max(1, WALK) : WALK;

  let L = null;                 // the layout JSON
  let rows = [];                // { name, v, z, flat }
  let seats = [];               // { row, u, v, z, block, taken }
  let treads = [];              // [v0, v1, z] of the stair aisles
  let screenPoly = null;

  // ---------- OBS film screen (obs-bridge.js) ----------
  let bubbleCamera = null;
  function syncBubbleCamera() {
    if (bubLayer.parentNode !== nameLayer || bubbleCamera === cam.key) return;
    // The parent clips in room coordinates. Cancel its rounded camera transform
    // so bubbles and their tethers keep their existing stage coordinates and size.
    const z = +cam.z.toFixed(4), tx = +(960 - cam.x * cam.z).toFixed(2), ty = +(540 - cam.y * cam.z).toFixed(2);
    bubLayer.style.transform = `scale(${1 / z}) translate(${-tx}px, ${-ty}px)`;
    bubbleCamera = cam.key;
  }
  function outsideScreen(points) {
    // An even-odd path also works when a zoom pushes a corner off the stage.
    return 'path(evenodd, "M-10000 -10000H10000V10000H-10000Z M' + points.map(p => p.join(' ')).join(' L') + 'Z")';
  }
  const bridgeEnabled = !!window.obsstudio && q.get('bridge') !== '0' && (location.port !== '19170' || q.has('bridge'));
  const bridge = { ws: null, linked: false, key: '', keyed: false };
  function bridgeConnect() {
    if (!bridgeEnabled || bridge.ws) return;
    const ws = new WebSocket(`ws://${(q.get('bridge') === '1' ? '' : q.get('bridge')) || `${location.hostname}:18790`}`);
    bridge.ws = ws;
    ws.onmessage = (e) => {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (!m) return;
      // A manual OBS return can bypass T2 and strand the camera on the film quad.
      // T2 itself switches OBS during t2wait. Leave that shot in control.
      if (m.programReturn) {
        const shots = window.DD_SHOTS;
        const phase = shots?.state?.().phase;
        if (phase === 't2wait' || phase === 't2') return;
        if (phase === 'film' || phase === 'cutting') shots.command('stop');
        window.worldHall.scene('cut-to-cinema');
        return;
      }
      if (m.scene || m.cut) {
        if (m.manualRoom) window.DD_SHOTS?.command?.('stop');
        window.worldHall.scene(m.scene || m.cut);
      }
      if (Array.isArray(m.glow)) { filmColour(m.glow); return; }   // queue 58: the film's average colour
      if (m.rid) { window.DD_SHOTS?.onBridge?.(m); return; }      // Brief 102: the bridge's answer to a shot request
      if (typeof m.obs !== 'boolean') return;
      const wasFilm = filmOnScreen();
      bridge.linked = m.obs;
      if (typeof m.projector === 'boolean') bridge.projector = m.projector;
      if (Object.hasOwn(m, 'projectorSource')) bridge.projectorSource = m.projectorSource;
      bridge.keyed = m.obs && m.keyed === true;
      bridge.key = '';
      if (wasFilm !== filmOnScreen()) applyPhase();
      else { screenFill(); sendScreen(); }
    };
    ws.onclose = () => {
      const wasFilm = filmOnScreen();
      bridge.ws = null;
      bridge.linked = false;
      bridge.keyed = false;
      if (wasFilm !== filmOnScreen()) applyPhase();
      else screenFill();
      setTimeout(bridgeConnect, 3000);
    };
  }
  // The world supplies the exact mesh projection, including the perspective leg.
  function sendScreen() {
    const {film,quad} = window.worldHall;
    const ws = bridge.ws;
    if (!bridge.linked || ws?.readyState !== 1 || (film && !quad) || innerWidth !== viewportW || innerHeight !== viewportH) return;
    const key = [film,innerWidth,innerHeight,...(quad?.flat() || [])].join(' ');
    if (bridge.key === key) return;
    bridge.key = key;
    ws.send(JSON.stringify({film,w:innerWidth,h:innerHeight,quad}));
  }
  function screenFill() {
    if (!screenPoly) return;
    const aperture = filmOnScreen();
    document.documentElement.classList.toggle('film-aperture', aperture);
    const parent = aperture && !shotsActive ? nameLayer : $('stage');   // (a shot hides the names layer; bubbles stay)
    if (bubLayer.parentNode !== parent) {
      parent.appendChild(bubLayer);
      bubbleCamera = null;
      if (aperture) syncBubbleCamera();
      else bubLayer.style.removeProperty('transform');
    }
    $('screenpoly').setAttribute('fill', bridge.linked && filmOnScreen() ? '#000' : Cinema.green === 'off' ? '#00ff00' : Cinema.green);
  }

  // Keep the live ordering for translucent sprites and the seat-back crop.
  let layers = null;
  let KZ = 90;
  const depthZ = (u, v, z) => 1000 + Math.round(((u + v) + z / KZ) * 100);
  let door = null;              // timing and hinges from the exported doorway
  let doorShot = null;
  let DOOR_WAIT = 0.3;          // seconds a newcomer waits outside while the door swings open
  let DOOR_V = 14.868;          // the door's plane (layout spawn.door_plane_v): crossing it opens the door

  function playDoor() {
    if (!door || quakeHall.blocked) return;   // (the hallway has come down before it)
    const hold = (door.open_hold_frames?.[0] ?? 6) / (door.fps || 18);
    if (doorShot) { if (doorShot.t > hold) doorShot.t = hold; return; }   // someone else is coming: keep it open
    doorShot = {t:0};
  }
  function waitForEntrance(w) {
    if (tunnelShot?.departure?.closing) {
      w.doorAt = w.seg;
      return;
    }
    w.doorAt = null;
    if (tunnelShot?.lotr && tunnelShot.w === w && tunnelShot.departure) tunnelShot.atThreshold = true;
    if (door) { playDoor(); w.wait = DOOR_WAIT; }
  }
  function stepDoor(dt) {
    // Hold the opening for the LOTR Balrog return until its guest can clear it.
    if (doorShot && tunnelShot?.holdOpenUntil > performance.now()) {
      const [start, end] = door.open_hold_frames;
      doorShot.t = Math.min((start + end) / (2 * door.fps), doorShot.t + dt);
      return;
    }
    if (doorShot && (doorShot.t += dt) * door.fps >= door.frames) doorShot = null;
  }
  let landedAt = -1e9, tunnelOpen = false;       // the flight's camera is in or near the tunnel: people in it are in plain sight (DD_AUD.tunnel)
  function doorAngle() {
    if (!doorShot) return 0;
    const [start,end] = door.open_hold_frames, f = doorShot.t * door.fps;
    return easeInOut(Math.min(1,f/start,(door.frames-f)/(door.frames-end))) * door.geometry.open_degrees * Math.PI / 180;
  }
  const DIM_STEP_MS = 125;
  const dimFade = { level: 0, from: 0, to: 0, at: 0 };
  const emoFade = { level: 0, from: 0, to: 0, at: 0 };                           // chatters + lamps (lights-down only)
  // Depth bands (perf 9 Nov): the room, front to back, in 8 strips of about equal content (the house sits at depth
  // 2000-4000). A fade update goes strip by strip, one a frame at 60 fps (two at 30), instead of the whole room in
  // one frame: every strip still gets ~8 updates a second, but no single frame has to redraw all of the seating (a
  // 25-30 ms raster burst that held back the drawn frame 8 times a second, visible as judder when the camera moved
  // during a fade). Neighbouring strips are at most one frame apart on the fade curve (under 0.6% of the fade).
  // The strips take turns on one clock (tickBands, once a frame), and the dozers' breath steps on its strip's turn
  // too, so a strip is redrawn once for both.
  // Measured on a free GPU (9 Nov, fade_bands_free_9nov.txt): strip by strip gave MORE held frames (74 vs 42 over two
  // fades each way), more raster and more tiles than the whole room at once every 125 ms, so the whole room at once is
  // the default again; the strips stay as the breath's clock. window.__dimBands = 0 (test only): strip by strip.
  const BANDS = 8, LAMP_BAND = 3, LITTER_BAND = 6;
  // Screen rows (owner, 29 Nov 2026: "really laggy when changing brightness" with a full house). Measured in the
  // portable OBS at 30 fps: the whole-room update every 125 ms re-rasterised most of the picture in one frame, so every
  // 4th frame could be late during a fade, and with the updates off a fade had 1-4 late frames instead of 41-91. The
  // 9 Nov strip-by-strip try used DEPTH bands, and each depth band crosses the whole screen height, so every strip
  // re-rasterised all the tile rows again. Chrome rasters in horizontal tiles, so the strips are now rows of the SCREEN
  // (1/8 of its height each, where the element is on screen this frame): one or two rows a frame, each row still ~8
  // updates a second, and a frame only redraws the tiles of its rows. Neighbouring rows are at most one step apart on
  // the curve (under 1%). A/B in the portable OBS at 30 fps with recording, 12 fades each: 3.8 late frames a fade
  // instead of 10.7. The depth bands stay the dozers' breath clock. ?dimrows=0: the whole room at once, as before.
  const DIMROWS = q.get('dimrows') !== '0';
  const FADESPLIT = q.get('fadesplit') !== '0';   // (perf 29 Nov: a fade's first frame keeps the row cadence, see stepDim)
  const LITTERROWS = q.get('litterrows') !== '0';   // (perf 29 Nov: litter fades row by row, see stepDim)
  const rowOfY = (y) => clamp(Math.floor(((y - cam.y) * cam.z + 540) / (1080 / BANDS)), 0, BANDS - 1);
  const walkerRow = (w) => (DIMROWS ? (w.box ? rowOfY((w.box[1] + w.box[3]) / 2) : 0) : (w.band || 0));
  // a Blender item tile's row: its chatter's, a litter piece's own place on the floor, anything else (staff trays, the
  // projection port) row 0
  const walkerByEl = new WeakMap();
  function itemRow(root) {
    const wel = root.closest('.w'), w = wel && walkerByEl.get(wel);
    if (w) return walkerRow(w);
    if (root.classList.contains('aud-litter')) return rowOfY((parseFloat(root.style.top) || 0) + (parseFloat(root.style.height) || 0) / 2);
    return 0;
  }
  const bandOf = (zi) => clamp(Math.floor((zi - 2000) / 250), 0, BANDS - 1);
  const bandClock = { at: -1e9, next: 0, first: 0, n: 0, mask: 0 };   // this frame's strips: n from first (mask = bits)
  function tickBands(now) {
    const group = (window.__dimBands ?? (DIMROWS ? 0 : 1)) === 0 ? 1 : BANDS, slot = DIM_STEP_MS / BANDS * group;
    const due = Math.floor((now - bandClock.at) / slot) * group;
    const n = Math.min(due, group === 1 ? 2 : group);
    bandClock.n = 0; bandClock.mask = 0;
    if (n < 1) return;
    bandClock.at = due > 3 * group ? now : bandClock.at + (n / group) * slot;   // keeps its beat unless it fell behind
    bandClock.first = bandClock.next; bandClock.n = n;
    for (let i = 0; i < n; i++) { bandClock.mask |= 1 << bandClock.next; bandClock.next = (bandClock.next + 1) % BANDS; }
  }
  const dimClock = { left: 0, fading: false, lampO: '' };
  const fadeTo = (fd, to, now) => {
    if (to !== fd.to) { fd.from = fd.level; fd.to = to; fd.at = now; }
    const k = clamp((now - fd.at) / 6000, 0, 1);
    fd.level = fd.from + (fd.to - fd.from) * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
    return k < 1;
  };
  function stepDim(now) {
    const st = $('stage').classList;
    const down = st.contains('lights-down');
    const artFading = fadeTo(dimFade, down && st.contains('dim-ready') ? 1 : 0, now);
    const emoFading = fadeTo(emoFade, down ? 1 : 0, now);
    // Resting CSS takes over when the fade reaches its endpoint. Applying the
    // dark filters on the first frame used to paint the end state before the fade.
    if (!emoFading && dimClock.fading) st.toggle('crowd-dark', down);
    const fading = artFading || emoFading;
    // band updates: on the clock while fading, and one more round when a fade ends (the exact end values / CSS take over)
    // A fade's first frame took the whole room at once: when crowd-dark was set at the START of a lights-down, a strip
    // still waiting for its turn showed the CSS end values (dark chatters, lamps full on) for a few frames. crowd-dark now
    // flips at the END (above), so on a fade's first frame every value a strip would write equals what is on screen
    // (twins at DIM_WARM, emotes at brightness 1.000 going down; at their row light coming up, the same as the crowd-dark
    // CSS). (perf 29 Nov 2026, 60 fps) The whole-room first frame restyled ~420 elements plus ~3 ms of script: ~17 ms,
    // one late frame at every fade start at 60 fps. Now the first frame keeps the row cadence. ?fadesplit=0: as before.
    const start = fading && !dimClock.fading;
    dimClock.fading = fading;
    if (fading) dimClock.left = BANDS;
    if (!dimClock.left) return;
    const n = start && !FADESPLIT ? BANDS : Math.min(bandClock.n, dimClock.left);
    if (n < 1) return;
    if (!fading) dimClock.left -= n;
    const emoF = emoFading ? `brightness(${(1 - 0.5 * emoFade.level).toFixed(3)})` : '';
    // filters at rest (restPic): dark pictures from the update that ends a lights-down to the first one of the next fade
    const dk = RESTBAKE && down && !emoFading;
    if (dk !== darkRest) {
      darkRest = dk;
      if (!dk) for (const el of document.querySelectorAll('.item.dk, .litter.dk')) restPic(el);
    }
    if (DIMROWS && audItems) for (const w of walkers.values()) walkerByEl.set(w.el, w);
    for (let i = 0; i < n; i++) {
      const b = (bandClock.first + i) % BANDS;
      // the Blender items' lit/dark crossfade: on the room's clock with the dim pieces (one repaint per update);
      // row by row with the rest, and every tile on a fade's last round
      if (!DIMROWS) { if (b === 0) audItems?.house(dimFade.level.toFixed(3)); }
      else if (!fading && !dimClock.left && i === n - 1) audItems?.house(dimFade.level.toFixed(3));
      else audItems?.house(dimFade.level.toFixed(3), (root) => itemRow(root) === b);
      // (the last update after a fade takes every chatter still off the end value, whatever strip they have walked into)
      const sweep = !fading && !dimClock.left && i === n - 1;
      for (const w of walkers.values()) {
        // (a seated chatter fades to their row's light, everyone else to 50%: rowLight)
        if (!sweep && walkerRow(w) !== b) continue;
        const wF = emoFading && w.rb != null ? `brightness(${(1 - (1 - w.rb) * emoFade.level).toFixed(3)})` : emoF;
        if ((w.dimF ?? '') === wF) continue;
        w.dimF = wF;
        if (w.em) {
          w.em.style.filter = wF;
          if (audItems) w.em.style.setProperty('--aud-face-filter', wF);
        }
        if (w.item) { w.item.style.filter = emoF; restPic(w.item); }
        if (w.cap) restPic(w.cap);
      }
      if (b === LAMP_BAND) {
        const lampO = emoFading ? emoFade.level.toFixed(3) : '';
        if (lampO !== dimClock.lampO) { dimClock.lampO = lampO; for (const el of document.querySelectorAll('.alamp')) el.style.opacity = lampO; }
      }
      // (perf 29 Nov 2026, 60 fps) Litter takes the screen rows' turns like the seats and chatters (and every piece on a
      // fade's last round): all ~140 pieces, spread over the whole floor, got a new filter on one band's turn, so every
      // 8th frame of a fade re-rasterised tiles across the whole screen. ?litterrows=0: all at once on LITTER_BAND.
      const litterRows = LITTERROWS && DIMROWS;
      if (litterRows || b === LITTER_BAND) {
        // litter: its CSS filter between the lit and dark looks, stepped with the room (the CSS rules hold at rest)
        const lk = emoFade.level, mix = (a, b2) => (a + (b2 - a) * lk).toFixed(3);
        const litF = emoFading ? `brightness(${mix(LIT_LOOK[0], DARK_LOOK[0])}) saturate(${mix(LIT_LOOK[1], DARK_LOOK[1])})` : '';
        // (a piece on its baked bitmap has the lit look in the picture: its filter is the rest of the way to this look)
        const rel = (i2) => ((LIT_LOOK[i2] + (DARK_LOOK[i2] - LIT_LOOK[i2]) * lk) / LIT_LOOK[i2]).toFixed(4);
        const litR = emoFading ? `brightness(${rel(0)}) saturate(${rel(1)})` : '';
        litterF.rel = litR;
        for (const im of litterEls) {
          if (im.classList.contains('aud-litter')) continue;
          if (litterRows && !sweep && rowOfY((parseFloat(im.style.top) || 0) + (parseFloat(im.style.height) || 0) / 2) !== b) continue;
          const f = im.bk ? litR : litF;
          if (im.dimF !== f) { im.dimF = f; im.style.filter = f; }
          restPic(im);
        }
      }
    }
  }
  // Sprite geometry and atlas data shared with the live WebGL drawing path.
  const glPhase = new Map();
  const glMiss = new Set();   // (QA: emotes not drawn this frame because the atlas has none for them yet)
  // a tile of the Blender item sheets (shared/auditorium-items.js: out10taud/<key>@2x.png, columns x 2 rows lit/dark) as a
  // sprite over rect (bod px), mixed by the house level like .aud-up/.aud-down
  const GL_TILES = 'roxy3d/out10taud/';
  const checkGlowURL = new URL('concepts/cinema-mods/preshow/phone-check-glow.png', location.href).href;
  function drawCheckGlow(out, w, px, py, point) {
    const tex = glRoom.texture(checkGlowURL);
    if (!tex.ready) return;
    const x = px - 17, y = py - 16;
    out.push({tex, z:w.g.zi, alpha:w.alpha, uv:{u0:0,v0:0,u1:1,v1:1},
      quad:[point(x,y),point(x+42,y),point(x,y+42),point(x+42,y+42)]});
  }
  // each prop image's atlas key is resolved once (Astra job 16: building the URLs cost ~20 ms/s with a full house)
  const imageKeys = new Map();
  function glImageKey(src) {
    let key = imageKeys.get(src);
    if (!key) { key = `img:${new URL(src, location.href).href}`; imageKeys.set(src, key); }
    return key;
  }
  function glTile(key, col, cols, [x, y, w, h], toStage, base) {
    const inf = glRoom.emotes.info(glImageKey(`${GL_TILES}${key}@2x.png`));
    if (!inf || inf === 'pending') return null;
    const f = inf.frames[0];
    const iu0 = f.u0 + (f.u1 - f.u0) * inf.mx / (1 + 2 * inf.mx), iu1 = f.u1 - (f.u1 - f.u0) * inf.mx / (1 + 2 * inf.mx);
    const iv0 = f.v0 + (f.v1 - f.v0) * inf.mt / (1 + inf.mt), half = (f.v1 - iv0) / 2;
    const cu = (iu1 - iu0) / cols, e = 1.5 / 4096;   // (inset 1.5 atlas texels: the neighbouring cell and the dark row
    // bled into the tile's edges once it was drawn smaller: thin orange lines on the seat backs from the litter, 1 Dec)
    return { ...base, kind: 2, dv: half, house: dimFade.level,
      quad: [toStage(x, y), toStage(x + w, y), toStage(x, y + h), toStage(x + w, y + h)],
      uv: { u0: iu0 + cu * col + e, v0: iv0 + e, u1: iu0 + cu * (col + 1) - e, v1: iv0 + half - e } };
  }
  // any other Blender tile a chatter carries (the vendor's tray and stock, the ices, the serving cup): every nested tile
  // <svg> in the body, placed by its own screen transform (getScreenCTM: CSS camera, stage fit, body tilt/scale, SVG
  // viewBoxes) mapped back to stage px. Rare props only (it reads layout); glasses and phones have their own paths.
  const GL_COLS = { phone: 1, glasses: 1, vendor: 7, ices: 3, serving: 3 };
  function glCarried(w, base) {
    const out = [];
    const tiles = [...w.bod.getElementsByTagName('svg')].filter((t) => !t.closest('.aud-glasses, .phone, [data-3d-glasses]'));
    if (!tiles.length) return out;
    const sr = $('stage').getBoundingClientRect(), k = sr.width / 1920;
    const z = +cam.z.toFixed(4), tx = +(960 - cam.x * cam.z).toFixed(2), ty = +(540 - cam.y * cam.z).toFixed(2);
    const toWorld = (p) => [((p.x - sr.left) / k - tx) / z, ((p.y - sr.top) / k - ty) / z];
    for (const t of tiles) {
      const use = t.querySelector(':scope > use.aud-up');
      if (!use || t.closest('.aud-glasses, .phone')) continue;
      const key = (use.getAttribute('href') || '').replace('#aud-sheet-', ''), cols = GL_COLS[key];
      const tw = +t.getAttribute('width'), th = +t.getAttribute('height');
      const m = t.getScreenCTM();
      if (!cols || !m || !(tw > 0) || !(th > 0)) continue;
      const col = Math.round(-(+use.getAttribute('x') || 0) / tw);
      const pt = (x, y) => toWorld(new DOMPoint(x, y).matrixTransform(m));
      const s = glTile(key, col, cols, [0, 0, 1, 1], () => [0, 0], base);
      if (!s) continue;
      s.quad = [pt(0, 0), pt(tw, 0), pt(0, th), pt(tw, th)];
      out.push(s);
    }
    return out;
  }
  // small CSS-drawn props as canvas pictures in the atlas (4 px per stage px: sharp at a 3x zoom on 1440p), placed by the
  // same box + CSS transform + transform-origin the page gives their element
  const GL_PX = 4;
  const glPic = (key, w, h, draw) => glRoom.emotes.custom(key, w, h, GL_PX, draw);
  function glBox(pic, parent, x, y, w, h, tf, ox, oy, toStage, base) {
    if (!pic) return null;
    const m = new DOMMatrix(parent).translate(x + ox * w, y + oy * h).multiply(tf && tf !== 'none' ? new DOMMatrix(tf) : new DOMMatrix()).translate(-ox * w, -oy * h);
    const pt = (a, b) => { const p = m.transformPoint(new DOMPoint(a, b)); return toStage(p.x, p.y); };
    return { ...base, quad: [pt(0, 0), pt(w, 0), pt(0, h), pt(w, h)], uv: pic.frames[0] };
  }
  const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const drawLostGlasses = (c) => {   // .lost-glasses: two 16 x 13 lens frames (3 px border, radius 4 4 7 7) and the bridge
    for (const lx of [0, 16]) { c.fillStyle = '#f1ae5c'; rrect(c, lx, 0, 16, 13, [4, 4, 7, 7]); c.fillStyle = '#293541'; rrect(c, lx + 3, 3, 10, 7, [1, 1, 4, 4]); }
    c.fillStyle = '#f1ae5c'; c.fillRect(12, 3, 8, 3);
  };
  const easeInOut = (t) => t * t * (3 - 2 * t);
  // (3 Dec 2026, Claude) the list's own cost was mostly inline-style reads (each CSSOM getter serializes its value:
  // litter ~50 ms/s, held items ~34, emote flips ~8 with a full house). Those values change rarely, so they are parsed
  // once per element and parsed again only after the element's attributes change; the observer's records are taken
  // synchronously at the start of each list, so a change made earlier in the same frame is seen.
  // Records the browser already delivered (at a microtask checkpoint between frames) are gone from takeRecords(), so the
  // callbacks drop the same entries (Astra job 18 found stale litter opacity and held-item visibility without that).
  const sprDrop = (recs) => { for (const r of recs) sprVals.delete(r.target); };
  const sprBodDrop = (recs) => { for (const r of recs) { let n = r.target; while (n && !sprBodSeen.has(n)) n = n.parentNode; if (n) sprBodVal.delete(n); } };
  const sprObs = new MutationObserver(sprDrop);
  const sprSeen = new WeakSet(), sprVals = new WeakMap();
  const sprWatch = (el) => { if (!sprSeen.has(el)) { sprSeen.add(el); sprObs.observe(el, { attributes: true }); } };
  const sprFlush = () => { sprDrop(sprObs.takeRecords()); sprBodDrop(sprBodObs.takeRecords()); };
  function sprCached(el, read) {
    let v = sprVals.get(el);
    if (!v) { sprWatch(el); v = read(el); sprVals.set(el, v); }
    return v;
  }
  const sprAttrs = (em) => sprCached(em, (e) => ({ flip: e.dataset.flip === 'true' }));
  const sprItem = (im) => sprCached(im, (e) => ({ off: e.style.display === 'none' || e.style.visibility === 'hidden',
    it: [e.style.left, e.style.top, e.style.width, e.style.height].map(parseFloat) }));
  const sprLitter = (el) => sprCached(el, (e) => ({ lit: e.classList.contains('aud-litter'), op: parseFloat(e.style.opacity),
    r: [e.style.left, e.style.top, e.style.width, e.style.height].map(parseFloat), zi: parseInt(e.style.zIndex, 10) }));
  // a body carries a Blender tile only if it holds an <svg> outside its glasses and phone (glCarried's own test, which
  // walks every svg); the answer is kept per body until something inside it is added, removed or re-classed
  const sprBodObs = new MutationObserver(sprBodDrop);
  const sprBodSeen = new WeakSet(), sprBodVal = new WeakMap();
  function sprCarries(bod) {
    let v = sprBodVal.get(bod);
    if (v === undefined) {
      if (!sprBodSeen.has(bod)) { sprBodSeen.add(bod); sprBodObs.observe(bod, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-3d-glasses'] }); }
      v = [...bod.getElementsByTagName('svg')].some((t) => !t.closest('.aud-glasses, .phone, [data-3d-glasses]'));
      sprBodVal.set(bod, v);
    }
    return v;
  }
  const sprPhone = (ph) => sprCached(ph, (e) => ({ on: e.classList.contains('on') && e.dataset.audPhone === 'ready',
    px: parseFloat(e.style.left), py: parseFloat(e.style.top) }));
  // the room's loose props (popcorn being passed, seat passes, glasses on the floor): world children with those classes,
  // in document order as world.children gives them
  let sprProps = null;
  function sprWorldProps() {
    sprProps ??= ['passing-popcorn', 'seat-pass', 'lost-glasses'].map((c) => world.getElementsByClassName(c));
    const out = [];
    for (const col of sprProps) for (const el of col) if (el.parentNode === world && !out.includes(el)) out.push(el);
    if (out.length > 1) out.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1);
    return out;
  }
  function glFaceKey(w) {
    if(w.heistPreviewFace)return w.heistPreviewFace;
    if(w.heistFace&&w.emName==='glorp'&&w.rare==='gold'&&!w.dozing&&!w.kernelFace)return w.heistFace;
    if(w.ufoFace)return 'glorp';
    if(w.kernelFace)return w.kernelFace;
    // (a rare chatter wears DGG's own gold/purple cell of the sheet, or a tinted face where the sheet has none: the
    // page sets it on the face; the atlas samples the cell or bakes the tint)
    const face = w.rare ? w.em.firstElementChild : null;
    return w.dozing ? `sleep:${w.emName}` : face?.dataset.tint ? `tint:${face.dataset.tint}:${w.emName}`
      : face?.style.backgroundPosition ? `pos:${w.emName}@${face.style.backgroundPosition}` : w.emName;
  }
  function glBuildFast(now) {
    glMiss.clear();
    sprFlush();
    glRoom.faces.update(walkers.values(),w=>w.em && w.emName && glFaceKey(w));
    const E = glRoom.emotes;
    const emo = emoFade.level;
    const list = [];
    for (const w of walkers.values()) {
      const g = w.g;
      if (w.digHidden || w.tunnelHidden || !g || !w.em || w.passStage === 'outside' || !(w.alpha > 0.002)) {

        continue;
      }
      const out = [];
      const ox = g.x, oy = g.y - g.lift;
      const rot = (g.tilt || 0) * Math.PI / 180, cs = Math.cos(rot), sn = Math.sin(rot);
      const kx = (2 - g.sq) * g.grow, ky = g.sq * g.grow;
      const toStage = (bx, by) => { const x = bx * kx, y = by * ky; return [ox + x * cs - y * sn, oy + x * sn + y * cs]; };
      // contact shadow (not while seated): centred on the feet, smaller and fainter in the air
      if (!w.sitting) {
        const k = 1 - Math.min(g.lift, 18) / 36, hw = 14 * k, hh = 5 * k;
        out.push({ kind: 1, z: g.zi, alpha: k * w.alpha, quad: [[g.x - hw, g.y - hh], [g.x + hw, g.y - hh], [g.x - hw, g.y + hh], [g.x + hw, g.y + hh]] });
      }
      const same = (x, y) => [x, y];
      // .w (feet, lifted) then .bod; built only for a chatter who carries a prop (Astra job 16)
      let bodM = null;
      const bodyMatrix = () => bodM ??= new DOMMatrix().translate(ox, oy).rotate(g.tilt || 0).scale(kx, ky);
      // golden WEOW / purple Cabge: the pulsing aura behind the emote (.aura: 1.5 s alternate, scale .84-1.12, opacity
      // .68-1 x --ad (.55 with the lights down)) and its four twinkling sparkles (1.2 s, scale .2-1, opacity 0-1)
      if (w.aura && w.rare) {
        const d = Math.round(w.emH * 2.5), p = (now % 3000) / 1500, e = easeInOut(p > 1 ? 2 - p : p);
        const ad = $('stage').classList.contains('lights-down') ? 0.55 : 1, s = 0.84 + 0.28 * e;
        const auraM = new DOMMatrix().translate(ox, oy).translate(0, -w.emH / 2).scale(s).translate(-d / 2, -d / 2);
        const pt = (m, a, b) => { const q = m.transformPoint(new DOMPoint(a, b)); return [q.x, q.y]; };
        const gold = w.rare === 'gold';
        out.push({ kind: gold ? 3 : 4, z: g.zi, alpha: w.alpha * (0.68 + 0.32 * e) * ad, quad: [pt(auraM, 0, 0), pt(auraM, d, 0), pt(auraM, 0, d), pt(auraM, d, d)] });
        for (const [fx, fy, dl] of [[0.11, 0.24, 0], [0.77, 0.18, 0.4], [0.84, 0.63, 0.8], [0.18, 0.74, 0.2]]) {
          const q = (((now / 1000 + dl) % 1.2) / 1.2), tw = easeInOut(q < 0.5 ? q * 2 : 2 - q * 2), k = 0.2 + 0.8 * tw;
          const c = [fx * d + 2, fy * d + 2], hw = 7 * k;
          const m = new DOMMatrix(auraM).translate(c[0], c[1]);
          out.push({ kind: gold ? 5 : 6, z: g.zi, alpha: w.alpha * tw * ad, quad: [pt(m, -hw, -hw), pt(m, hw, -hw), pt(m, -hw, hw), pt(m, hw, hw)] });
        }
      }
      const key = glFaceKey(w);
      const inf = glRoom.faces.face(key);
      if (!E.entries.get(key)?.frames) glMiss.add(key);
      if (inf && inf !== 'pending') {
        if (!glPhase.has(w.key)) glPhase.set(w.key, Math.random() * 60000);
        const fr = E.frameOf(inf, glPhase.get(w.key), now);
        const W = w.heistPreviewFace ? EH : w.ufoFace?.width ?? w.emW, H = w.heistPreviewFace ? EH : w.ufoFace?.height ?? w.emH, L = -W / 2 - W * inf.mx, R = W / 2 + W * inf.mx, T = -H * (1 + inf.mt);
        const flip = !inf.fallback && sprAttrs(w.em).flip && SB.emoteFacing(w.emName) !== 'front' && !/MMMM/i.test(w.emName);
        const [ua, ub] = flip ? [fr.u1, fr.u0] : [fr.u0, fr.u1];
        const rb = w.rb ?? 0.5;
        out.push({ z: g.zi, alpha: w.alpha, bright: 1 - (1 - rb) * emo,
          face: inf, pixelX: (flip ? -1 : 1) * inf.w / W, pixelY: inf.h / H,
          quad: [toStage(L, T), toStage(R, T), toStage(L, 0), toStage(R, 0)],
          uv: { u0: ua, v0: fr.v0, u1: ub, v1: fr.v1 },
          local: [[L + W / 2, T + H], [R + W / 2, T + H], [L + W / 2, H], [R + W / 2, H]],
          clip: g.hide > 0 ? [H - g.hide, g.slope, W / 2, rowEnd(w, W, g.grow)] : null });
        // 3-D glasses (concepts/cinema-mods/preshow/glasses.js): inside the emote box, so its clip applies; never mirrored
        if (w.glasses?.isConnected && w.glasses.classList.contains('aud-glasses')) {
          const gx = 0.17 * W, gw = 0.66 * W, gy = 0.24 * H, gh = gw * 30 / 72;
          const t = glTile('glasses', 0, 1, [gx - W / 2, gy - H, gw, gh], toStage,
            { z: g.zi, alpha: w.alpha, local: [[gx, gy], [gx + gw, gy], [gx, gy + gh], [gx + gw, gy + gh]], clip: g.hide > 0 ? [H - g.hide, g.slope, W / 2, rowEnd(w, W, g.grow)] : null });
          if (t) out.push(t);
        }
      }
      for (const im of [w.item, w.cap]) {
        if (!im || !im.litSrc) continue;
        const box = sprItem(im);
        if (box.off) continue;
        const it = box.it;
        if (!it.every(Number.isFinite)) continue;
        const ii = E.info(glImageKey(im.litSrc));
        if (!ii || ii === 'pending') continue;
        const f = ii.frames[0], m = ii.mx;
        const L = it[0] - it[2] * m, R = it[0] + it[2] * (1 + m), T = it[1] - it[3] * ii.mt, B = it[1] + it[3];
        out.push({ kernelBucket: !!w.labCast&&im.dataset.item==='popcorn', z: g.zi, alpha: w.alpha, bright: 1 - 0.5 * emo, quad: [toStage(L, T), toStage(R, T), toStage(L, B), toStage(R, B)], uv: f });
      }
      if (sprCarries(w.bod)) out.push(...glCarried(w, { z: g.zi, alpha: w.alpha }));   // (guests get served cups too)
      // the beach ball's raised arms (concepts/cinema-mods/preshow/beach-ball.js): a 6 px arm with a 1 px outline, its ✋
      for (const arm of (w.bod.sprArms ??= w.bod.getElementsByClassName('beach-volley-hand'))) {
        const op = parseFloat(arm.style.opacity);
        if (!(op > 0.002)) continue;
        const ah = parseFloat(arm.style.height), al = parseFloat(arm.style.left), at = parseFloat(arm.style.top);
        if (!Number.isFinite(ah + al + at)) continue;
        const L = Math.round(ah);
        const armPic = glPic(`arm:${L}`, 8, L + 2, (c) => { c.fillStyle = '#41372c'; rrect(c, 0, 0, 8, L + 2, 5); c.fillStyle = '#e4b569'; rrect(c, 1, 1, 6, L, 4); });
        // Keep the volley visible over the seat in front, even when the
        // hitter is a small or unusually wide emote.
        const base = { z: g.zi, alpha: w.alpha * Math.min(1,op*1.5), foreground:true };
        const a = glBox(armPic, bodyMatrix(), al - 4, at - 1, 14, ah + 2, arm.style.transform, 4 / 8, (ah + 1) / (ah + 2), same, base);
        if (a) { a.anchor = [...w.pos, g.x, g.y]; list.push({zi:1e6,out:[a]}); }
        // Anchor the enlarged palm at the rotating wrist.
        const armM = new DOMMatrix(bodyMatrix()).translate(al + 3, at + ah).multiply(new DOMMatrix(arm.style.transform || 'none')).translate(-3, -ah);
        const palm = glPic('palm', 46, 46, (c) => { c.font = '40px/1 "Segoe UI Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✋', 23, 24); });
        const p = glBox(palm, armM, 3 - 23, -0.7 * 46, 46, 46, '', 0, 0, same, base);
        if (p) { p.anchor = [...w.pos, g.x, g.y]; list.push({zi:1e6,out:[p]}); }
      }
      // found glasses held up (.lost-glasses.in-hand, its show animation read from the computed transform) with the row tag
      for (const lg of (w.bod.sprLost ??= w.bod.getElementsByClassName('lost-glasses'))) {
        const tf = getComputedStyle(lg).transform;
        const pic = glPic('lost-glasses', 32, 14, drawLostGlasses);
        const b = glBox(pic, bodyMatrix(), 8, -36, 32, 14, tf, 0.5, 12 / 14 * 0.5, same, { z: g.zi, alpha: w.alpha });
        if (b) out.push(b);
        const tag = lg.querySelector('.lost-tag')?.textContent;
        if (tag) {
          const tagPic = glPic(`lost-tag:${tag}`, 10 + tag.length * 8.4, 20, (c) => {
            c.fillStyle = '#f1ddad'; c.fillRect(0, 0, 10 + tag.length * 8.4, 18); c.fillStyle = '#ac7950'; c.fillRect(0, 0, 2, 18);
            c.fillStyle = '#302a21'; c.font = 'bold 14px/1 monospace'; c.textBaseline = 'top'; c.fillText(tag, 7, 2); });
          const lm = new DOMMatrix(bodyMatrix()).translate(8 + 16, -36 + 6).multiply(new DOMMatrix(tf === 'none' ? undefined : tf)).translate(-16, -6);
          const t = glBox(tagPic, lm, 10, 12 - 12 - 18, 10 + tag.length * 8.4, 18, '', 0, 0, same, { z: g.zi, alpha: w.alpha });
          if (t) out.push(t);
        }
      }
      // a phone in the hand (.phone.on with its Blender tile: 29 x 29 at -12, -12 from the 1 px border box)
      const ph = w.phone && sprPhone(w.phone);
      const concert = w.crowdCue?.kind === 'phones' && performance.now() >= w.crowdCue.start;
      if (concert && !w.checkPhone) {
        const clock = (performance.now()-w.crowdCue.start)/1000;
        const sway = reducedMotion.matches ? 0 : Math.sin(clock*2.8)*9;
        const light = glTile('phone',0,1,[sway-16,-53,29,29],toStage,
          {z:g.zi,alpha:w.alpha*Math.max(0,Math.min(1,clock*2,(9-clock)*2))});
        if (light) out.push(light);
      } else if (ph?.on) {
        const { px, py } = ph;
        const t = !w.checkPhone && Number.isFinite(px + py) && glTile('phone', 0, 1, [px + 1 - 12, py + 1 - 12, 29, 29], toStage, { z: g.zi, alpha: w.alpha });
        if (t) out.push(t);
        if (w.checkPhone) drawCheckGlow(out,w,px,py,toStage);
      }
      const anchor = [...w.pos, g.x, g.y];
      // The aisle performer crosses the near edge of a row. A seated
      // foreground guest must not cut off the performer's face.
      const featured = w.seen && !w.sitting && preshowEvents?.playing() &&
        (w === hall.snacker || (w.usher && w.task === 'phone-check'));
      // Held tiles stand in front of the chest. Keep the floor contact at
      // the feet and leave the guard rail in front when the cast is behind it.
      for (const sprite of out) {
        sprite.anchor = anchor; sprite.digActor=!!w.digActor; sprite.actorKey=w.key;
        if (featured && sprite.kind !== 1) {
          sprite.foreground = true;
          sprite.bright = Math.max(sprite.bright || 0, 1.14);
          sprite.alpha = 1;
          sprite.clip = null;
        }
        if (w.seen && !w.sitting && sprite.kind === 2 && w.crew) sprite.carry = true;
      }
      if (out.length) list.push({ zi: featured ? 1e6 : g.zi, out });

    }
    if (tosses.length) drawTosses(list, now);
    // litter on the floor (Blender tiles, audItems.litter): its own depth, mirrored by half, faded in and swept by opacity;
    // the dark room's CSS (.crowd-dark .litter:not(.baked): brightness(.42) saturate(.8)) as brightness only (TODO saturate)
    const dark = $('stage').classList.contains('crowd-dark');
    const same = (x, y) => [x, y];
    for (let i = 0; i < litterEls.length; i++) {
      const el = litterEls[i], p = litterList?.[i];
      if (!p) continue;
      const c = sprLitter(el);
      if (!c.lit) continue;
      const op = el.swept ? 0 : c.op;
      if (!(op > 0.002)) continue;
      const { r, zi } = c;
      if (!r.every(Number.isFinite) || !Number.isFinite(zi)) continue;
      const t = glTile(`litter-${p.kind}`, p.variant % 4, 4, r, same, { z: zi, alpha: op, bright: dark ? 0.42 : 1 });
      if (!t) continue;
      if (p.flip) { const [a, b, c, d] = t.quad; t.quad = [b, a, d, c]; }
      list.push({ zi, out: [t] });
    }
    // props placed straight in the room at their own depth: the popcorn bucket being passed along a row (popcorn-pass.js:
    // translate + scale about 50% 80%), a held seat's pass card (bold 10 px Courier, translate(-50%, -100%) rotate(-8deg)),
    // glasses left on the floor (rotate(-12deg))
    for (const el of sprWorldProps()) {
      const cl = el.classList;
      const zi = parseInt(el.style.zIndex, 10);
      if (!Number.isFinite(zi)) continue;
      let s = null;
      if (cl.contains('passing-popcorn')) {
        const src = el.getAttribute('src'), bw = parseFloat(el.style.width), bh = parseFloat(el.style.height);
        const inf = src && glRoom.emotes.info(`img:${new URL(src, location.href).href}`);
        if (!inf || inf === 'pending' || !Number.isFinite(bw + bh)) continue;
        s = glBox(inf, new DOMMatrix(), -bw * inf.mx, -bh * inf.mt, bw * (1 + 2 * inf.mx), bh * (1 + inf.mt), el.style.transform, 0.5, (0.8 + inf.mt) / (1 + inf.mt), same, { z: zi, alpha: 1, foreground: true, bright: 1.25 });
        if (s) {
          // Lift the real passing bucket, keeping the owner's and receiver's endpoints.
          const k = clamp((new DOMMatrix(el.style.transform).a-1)/.85,0,1);
          const cx = (s.quad[0][0]+s.quad[3][0])/2, cy = (s.quad[0][1]+s.quad[3][1])/2;
          for (const p of s.quad) { p[0] += (p[0]-cx)*.53*k; p[1] += ((p[1]-cy)*.53-55)*k; }
        }
      } else if (cl.contains('seat-pass')) {
        const text = el.textContent || 'HELD', tw = 6.02 * text.length, bw = tw + 10, bh = 16;
        const pic = glPic(`pass:${text}`, bw + 4, bh + 5, (c) => {
          c.translate(2, 1);
          c.shadowColor = '#1e1423'; c.shadowBlur = 2 * GL_PX; c.shadowOffsetY = 1 * GL_PX;
          c.fillStyle = '#6d4d26'; rrect(c, 0, 0, bw, bh, 2); c.shadowColor = 'transparent';
          c.fillStyle = '#f3d899'; rrect(c, 1, 1, bw - 2, bh - 2, 1.5);
          c.fillStyle = '#392813'; c.font = 'bold 10px/1 "Courier New", monospace'; c.textBaseline = 'middle'; c.fillText(text, 5, bh / 2 + 0.5);
        });
        const x = parseFloat(el.style.left), y = parseFloat(el.style.top);
        // (the card's box is bw x bh; the picture adds 2 px left/right and 1/4 px top/bottom for its shadow)
        const m = new DOMMatrix().translate(x, y).translate(-bw / 2, -bh).translate(bw / 2, bh / 2).rotate(-8).translate(-bw / 2, -bh / 2);
        s = glBox(pic, m, -2, -1, bw + 4, bh + 5, '', 0, 0, same, { z: zi, alpha: 1 });
      } else {
        const x = parseFloat(el.style.left), y = parseFloat(el.style.top);
        s = glBox(glPic('lost-glasses', 32, 14, drawLostGlasses), new DOMMatrix(), x, y, 32, 14, el.style.transform, 0.5, 6 / 14, same, { z: zi, alpha: 1 });
      }
      if (s) list.push({ zi: s.foreground ? 1e6 : zi, out: [s] });
    }
    list.sort((a,b) => a.zi-b.zi);
    return list.flatMap(e => e.out);
  }

  // ---------- walkers ----------
  const walkers = new Map();   // nick (lower case) -> walker
  const arrivals = [];         // spawn queue: one at a time through the tunnel
  const MAX_QUEUE = 270;       // two houses wait outside; excess new nicks can retry on a later message
  const QUEUE_QUIET_MS = 10 * 60000;   // a queued arrival quiet this long leaves the queue (tick)
  let lastQueueTrim = 0;
  // ?leave=<minutes> (off by default): with a full house and people waiting outside, whoever has been dozing longest
  // (quiet in chat at least that long) heads home, one every 5 s, so the hall turns over during a long night
  let LEAVE_MS = q.has('leave') ? clamp(Number(q.get('leave')) || 0, 1, 240) * 60000 : 0;
  let lastLeave = 0;
  const WALK_GAP = 0.9;        // route tiles, including around bends; earlier walkers have right of way
  const avatarChecks = new Map();
  const failedAvatars = new Set();   // emote images that failed at least once this page load
  let nextArrival = 0;
  const bubOrder = [];

  // Keep the first and most recent tunnel messages, never an hours-long speech backlog.
  function pendingSpeech(w, tokens) {
    if (!tokens?.length) return;
    w.pending = w.pending.filter((t) => !t.quake);   // (a line of the cataclysm never keeps a real message waiting or pushes it out)
    if (w.pending.length >= 2) w.pending.pop();
    w.pending.push(tokens);
  }
  function shortTokens(tokens = []) {
    const out = [];
    let left = 128;
    for (const t of tokens) {
      if (left <= 0) break;
      if (t.t === 'emote') { out.push({ t: 'emote', name: String(t.name).slice(0, 80) }); left -= 4; }
      else if (typeof t.v === 'string') { const v = t.v.slice(0, left); out.push({ t: 'text', v }); left -= Math.max(1, v.length); }
    }
    return out;
  }
  function nameStyle(w, m) {
    w.nm.style.color = m.color || '#fff';
    const rainbow = !!m.rainbow;
    if (w.rainbow !== rainbow) {
      w.rainbow = rainbow;
      w.nm.replaceChildren(h('span', rainbow ? 'rbt' : '', w.nick));
    }
  }
  // Only successes are remembered: a full house arriving at once asks cdn.destiny.gg for ~100 images, and a slow or
  // failed one used to stay a "?" for good. Now the "?" is temporary and the emote comes back once its image loads.
  function avatarLoads(src) {
    if (!avatarChecks.has(src)) {
      if (avatarChecks.size >= 256) avatarChecks.delete(avatarChecks.keys().next().value);
      const p = new Promise((resolve) => {
        const im = new Image();
        const done = (ok) => { clearTimeout(timer); im.onload = im.onerror = null; resolve(ok); };
        const timer = setTimeout(() => done('slow'), 12000);
        im.onload = () => done(true);
        im.onerror = () => done('fail');
        im.src = src;
      });
      p.then((ok) => { if (ok !== true && avatarChecks.get(src) === p) avatarChecks.delete(src); });
      avatarChecks.set(src, p);
    }
    return avatarChecks.get(src);
  }
  function checkAvatar(w, tries = 0, sprite = w.em.firstElementChild,
    src = getComputedStyle(sprite).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1]) {
    if (!src) return;  // core already supplies a text fallback when no emote CSS is available
    avatarLoads(src).then((ok) => {
      if (!w.em.isConnected) return;
      if (ok === true) {
        // Chrome keeps a failed CSS background broken for every element of that emote class; an inline copy of the
        // same url is fetched afresh (from the cache the check just filled)
        if (failedAvatars.has(src)) sprite.style.backgroundImage = `url("${src}")`;
        if (w.em.firstElementChild !== sprite) w.em.replaceChildren(sprite);
        return;
      }
      // Slow is not broken (owner, 29 Nov 2026: keep the emote instead of a "?" when a picture loads slowly): the chatter
      // keeps their emote, which shows as soon as the picture arrives, and the check goes on. A real error gets one
      // quiet retry after 3 s (under network strain errors are often momentary), then the "?" as before.
      if (ok === 'slow' || (ok === 'fail' && !w.emQuietRetry?.has(src))) {
        if (ok === 'fail') (w.emQuietRetry ??= new Set()).add(src);
        if (tries < 6) setTimeout(() => checkAvatar(w, tries + 1, sprite, src), ok === 'fail' ? 3000 : [5, 15, 30, 60, 120, 300][tries] * 1000);
        return;
      }
      failedAvatars.add(src);
      if (w.em.firstElementChild === sprite) {
        const fallback = h('span', 'sb-emote-text', '?');
        fallback.title = w.emName;
        Object.assign(fallback.style, { fontSize: `${w.emH * .55}px`, width: `${w.emW}px`, height: `${w.emH}px`,
          padding: '0', lineHeight: `${w.emH}px`, textAlign: 'center' });
        w.em.replaceChildren(fallback);
      }
      if (tries < 6) setTimeout(() => checkAvatar(w, tries + 1, sprite, src), [5, 15, 30, 60, 120, 300][tries] * 1000);
    });
  }

  // ---------- carried things: the lobby's rendered popcorn / soda (out10 items), scaled to this camera ----------
  let PHONE_SHARE = clamp(Number(q.get('phones') ?? NaN) >= 0 ? Number(q.get('phones')) : 0.3, 0, 1);   // ?phones=0..1 share of phone users
  const ITEM_ART = 'roxy3d/out10/';
  let ITEMS = null;
  // Christmas (XMAS): the snowy lobby pack's usher Santa hat and cocoa cup join the list (paths kept relative to
  // ITEM_ART, so setItemSrc and the dark pictures work as for the others); without that pack nothing changes
  let XMAS_ITEMS = {};
  const refreshItems = () => {
    for (const w of walkers.values()) {
      if (w.item) setItemSrc(w.item);
      if (w.cap) setItemSrc(w.cap);
      if (w.item || w.cap) placeItem(w);
    }
  };
  const itemPack = fetch(`${ITEM_ART}manifest.json`, { cache: 'no-store' }).then((r) => r.json()).then((m) => {
    ITEMS = { ...(m.items || {}), ...XMAS_ITEMS };
    refreshItems();
  }).catch(() => {});
  // (the Christmas lobby's items: out10x9, revision 09, the shipped lobby pack since 6 Dec 2026; out10x before)
  const winterPack = XMAS && fetch('roxy3d/out10x9/manifest.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((m) => {
    for (const k of ['cap_santa_usher', 'cocoa', 'janny_hat']) {
      const it = m?.items?.[k];
      if (it?.file && Array.isArray(it.anchor)) XMAS_ITEMS[k] = { ...it, file: `../out10x9/${it.file}`, file_2x: it.file_2x ? `../out10x9/${it.file_2x}` : undefined };
    }
    if (!Object.keys(XMAS_ITEMS).length) return;
    ITEMS = { ...(ITEMS || {}), ...XMAS_ITEMS };
    for (const w of walkers.values()) if (w.cap?.dataset.item === 'cap_usher' && XMAS_ITEMS.cap_santa_usher) w.cap.dataset.item = 'cap_santa_usher';
    refreshItems();
  }).catch(() => {});
  const itemURL = it => ITEM_ART + (dpr() > 1.3 && it.file_2x ? it.file_2x : it.file);
  const usherCap = () => (XMAS && ITEMS?.cap_santa_usher ? 'cap_santa_usher' : 'cap_usher');
  // Filters at rest (perf 10 Nov). A brightness() filter is an offscreen pass each time its element's tile is drawn
  // again, and the room draws chatter tiles again all the time (animated emotes, breathing, walking). In the dark,
  // the whole film, every emote, item and litter piece carried one (~390), and the lit room 140 (the litter): the
  // dark room at rest cost about twice the GPU raster of the lit one (res/rest_base_10nov.txt). Now:
  // - litter has its lit look baked into its bitmap (no filter in the lit room); a fade steps the filter that is
  //   left between that picture and the dark look (brightness and saturate both multiply, so dark / lit is exact);
  // - once a lights-down has ended, items and litter switch to pictures with the dark look baked in and drop the
  //   filter; the first update of the next fade switches them back (lit picture + the fade's filter, same frame).
  // One switch per fade end, never per fade step (per-step picture swaps cost more than the filters: dim frames,
  // res/dimframes_ab_10nov.txt). All pictures stay loaded (picKeep), which makes a switch of src immediate.
  // Emotes keep their filter (animated sprites). ?restbake=0 (test only): the filters as before.
  const RESTBAKE = q.get('restbake') !== '0';
  // Row light (queue 63, A7; owner picked it from concepts/improve2/drafts/A7.png): in the dark a seated chatter is
  // lit by the screen, so the front row is close to full brightness and every row behind it is darker, instead of
  // the same 50% for everyone. One brightness per row, kept in --rb on the chatter (the dark-room CSS rule and the
  // stepped fade both use it); walkers in the aisles keep 50%, and so do carried items (their dark pictures are baked
  // at 50%). It is the same one filter per emote as before, with another number. ?rowlight=0: 50% for everyone.
  const ROWLIGHT = q.get('rowlight') !== '0';
  function rowLight(w) {
    const i = ROWLIGHT && w.sitting && w.seat ? rows.indexOf(w.seat.row) : -1;
    // (in the entrance corridor, which keeps its own light when the house lights go down, a chatter stays fully lit)
    const rb = w.inCorr ? 1 : i < 0 ? null : +(0.88 - 0.5 * Math.pow(i / Math.max(1, rows.length - 1), 0.8)).toFixed(3);
    if (rb === (w.rb ?? null)) return;
    w.rb = rb;
    if (rb == null) w.el.style.removeProperty('--rb'); else w.el.style.setProperty('--rb', String(rb));
    w.dimF = null;   // (a running fade writes this chatter's own value at its next update)
  }
  let darkRest = false;   // the room rests dark (stepDim, on the update that ends a lights-down)
  const picKeep = new Map();   // url -> an Image holding it loaded
  // src (a canvas or a loaded image) under a CSS filter, as a blob URL (null where it could not be made)
  function bakeLook(src, filter) {
    return new Promise((res) => {
      try {
        const c = document.createElement('canvas');
        c.width = src.naturalWidth || src.width; c.height = src.naturalHeight || src.height;
        const g = c.getContext('2d', { willReadFrequently: true });   // CPU canvas: no readback from the busy GPU process
        g.filter = filter;
        g.drawImage(src, 0, 0);
        c.toBlob((b) => {
          if (!b) { res(null); return; }
          const u = URL.createObjectURL(b), im = new Image();
          im.onload = () => res(u);
          im.onerror = () => res(null);
          im.src = u;
          picKeep.set(u, im);
        }, 'image/png');
      } catch { res(null); }
    });
  }
  // an item or litter piece shows its dark picture while the room rests dark (if it has one), else its lit one
  function restPic(el) {
    const src = (darkRest && el.darkSrc) || el.litSrc;
    if (!src || el.picSrc === src) return;
    el.picSrc = src;
    el.src = src;
    el.classList.toggle('dk', src === el.darkSrc);
  }
  const itemDark = new Map();   // item picture -> its dark picture (null until made, or where that failed)
  function itemDarkOf(src) {
    if (itemDark.has(src)) return itemDark.get(src);
    itemDark.set(src, null);
    const im = new Image();
    im.onload = () => bakeLook(im, 'brightness(0.5)').then((u) => {
      if (!u) return;
      itemDark.set(src, u);
      for (const el of document.querySelectorAll('.w .item')) if (el.litSrc === src) { el.darkSrc = u; restPic(el); }
    });
    im.src = src;
    picKeep.set(src, im);
    return null;
  }
  function setItemSrc(im) {
    const it = ITEMS?.[im.dataset.item];
    if (!it) return;
    const url = itemURL(it);
    im.litSrc = window.RoomLoading?.sprite(url) || url;
    im.darkSrc = RESTBAKE ? itemDarkOf(im.litSrc) : null;
    restPic(im);
    const s = im.dataset.scale ? Number(im.dataset.scale) : K;   // (the janny's Christmas hat scales with the penguin)
    im.style.width = `${it.w * s}px`;
    im.style.height = `${it.h * s}px`;
  }
  function itemEl(name) {
    const im = h('img', 'item');
    im.alt = '';
    im.dataset.item = name;
    im.onerror = () => { im.style.display = 'none'; };
    setItemSrc(im);
    return im;
  }
  // Walking: held at the lower right (the lobby's attach point). Seated: raised over the backrest top so it shows;
  // the phone sits in front of the lower body, just above the backrest.
  function placeItem(w) {
    const ew = w.emW, up = w.sitting ? w.hideLocal + 2 : 4 * K;
    const it = w.item && ITEMS?.[w.item.dataset.item];
    if (it) {
      w.item.style.left = `${ew / 2 - 2 * K - it.anchor[0] * K}px`;
      w.item.style.top = `${-up - it.anchor[1] * K}px`;
    }
    if (w.phone) { audItems?.phone(w.phone); w.phone.style.left = `${-ew * 0.18 - 3}px`; w.phone.style.top = `${-up - 11}px`; }
    // the usher's cap sits on the emote's actual top (the lobby's 'cap' attach point)
    const cap = w.cap && ITEMS?.[w.cap.dataset.item];
    if (cap && w.jan && Array.isArray(cap.head)) {
      // Christmas: the janny's Santa hat on the penguin's head point (144x128 cpMOP picture, scaled with it)
      const s = w.emW / 144;
      w.cap.style.left = `${-w.emW / 2 + (cap.head[0] - cap.anchor[0]) * s}px`;
      w.cap.style.top = `${-w.emH + (cap.head[1] - cap.anchor[1]) * s}px`;
    } else if (cap) {
      w.cap.style.left = `${-cap.anchor[0] * K}px`;
      w.cap.style.top = `${-w.emH + 6 * K - cap.anchor[1] * K}px`;
    }
  }
  // Golden WEOW (queue 65, L50; the lobby has the same): 1 chatter in 20 of those wearing WEOW (or glorp) is golden,
  // whether they typed the emote or got it from the default pool. One roll per visit to the hall, from the room's
  // seed, so every screen sees the same golden one. (The lobby rolls for its own visit: gold there does not mean
  // gold here.) The gold face is DGG's own, a cell of the emote's sheet. ?gold=<0..1> changes the odds (?gold=0: off).
  // ?goldtest=1 (test only, to look at it when nobody wears WEOW): one arrival in five is dressed in WEOW.
  const GOLD_P = q.has('gold') ? clamp(Number(q.get('gold')) || 0, 0, 1) : 1 / 20;
  const GOLD_TEST = q.has('goldtest') && q.get('goldtest') !== '0';   // =1: WEOW, =cabge: Cabge (the purple one)
  // 'tint': no rare cell, the face is tinted (DGG's WEOW is one 36x35 picture since Dec 2026, its gold cell at x 166
  // gone; glorp's sheet keeps it): data-tint on the face, CSS above, and the WebGL atlas key 'tint:<kind>:<emote>'
  // (owner, 20 Dec 2026, queue 99: the sheet's own gold glorp at x 166 is pale next to the tinted WEOW; both tinted now)
  const GOLD_X = { WEOW: 'tint', glorp: 'tint' };
  // Purple Cabge (owner, 11 Nov 2026), as in the lobby: DGG's purple cabbage (x 42 of the Cabge sheet), 1 in 20.
  const PURPLE_X = { Cabge: 'tint' };   // (was x 42 of the old 84x30 sheet; Cabge is one 36x30 picture since Dec 2026)
  function gild(w, forceGold = false) {
    if (w.jan || w.crew || w.usher) return;
    const r = w.goldRoll ?? 1;
    const k = GOLD_X[w.emName] != null && (forceGold || r < GOLD_P) ? 'gold' : PURPLE_X[w.emName] != null && r < GOLD_P ? 'purple' : null;
    if (!k) return;
    w.gold = true;
    w.rare = k;
    if (k === 'purple') w.el.classList.add('purple');
    const face = w.em.firstElementChild, cell = (k === 'purple' ? PURPLE_X : GOLD_X)[w.emName];
    if (face && cell === 'tint') face.dataset.tint = k;
    else if (face) face.style.backgroundPosition = `-${cell}px 0`;
    const d = Math.round(w.emH * 2.5);   // the lobby's 124 px around a 50 px emote
    w.aura = h('div', 'aura');
    w.aura.style.cssText = `left:${-d / 2}px;top:${-w.emH / 2 - d / 2}px;width:${d}px;height:${d}px`;
    for (const [x, y, dl] of [[0.11, 0.24, 0], [0.77, 0.18, 0.4], [0.84, 0.63, 0.8], [0.18, 0.74, 0.2]]) {
      const sp = h('i');
      sp.style.cssText = `left:${x * d}px;top:${y * d}px;animation-delay:${-dl}s`;
      w.aura.append(sp);
    }
    w.el.insertBefore(w.aura, w.bod);   // behind the emote
    w.nm.classList.add(k);
    w.goldSay = true;                   // announced once, when they are first seen (step)
  }
  // the room's seed for this chatter (shared/room.js): their random looks are the same on every screen
  function seeded(seed) {
    if (!Number.isFinite(seed)) return Math.random;
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  let fastFill = false;
  function makeWalker(m) {
    if (GOLD_TEST && SB.hashHue(m.nick) % 5 === 0) m = { ...m, emote: { cabge: 'Cabge', glorp: 'glorp' }[q.get('goldtest')] || 'WEOW' };
    const key = m.nick.toLowerCase();
    const rr = seeded(m.seed);
    const el = h('div', 'w');
    const sh = el.appendChild(h('div', 'sh'));
    const bod = el.appendChild(h('div', 'bod'));
    const { w: ew, h: eh } = SB.emoteSize(m.emote);
    const em = SB.emoteEl(m.emote, Math.min(EH, MAXW * eh / ew));
    em.classList.add('em');
    em.style.left = `${-parseFloat(em.style.width) / 2}px`;
    bod.append(em);
    // most bring something from the snack bar (owner: most should have popcorn); some check their phone once seated
    const randomItem = rr() < 0.85 ? (rr() < 0.2 ? (XMAS && ITEMS?.cocoa ? 'cocoa' : 'soda') : 'popcorn') : null;
    const carried = m.carried === undefined ? randomItem : m.carried;
    const item = carried ? itemEl(carried) : null;
    if (item) bod.append(item);
    const phone = rr() < PHONE_SHARE ? bod.appendChild(h('div', 'phone')) : null;
    const goldRoll = rr();   // golden WEOW (drawn last, so the picks above stay what they were)
    const nm = nameLayer.appendChild(h('div', 'nm', m.nick));
    nm.style.visibility = 'hidden';
    world.append(el);
    const w = { key, nick: m.nick, el, sh, bod, em, emName: m.emote, nm, bounce: 0, emW: parseFloat(em.style.width) || EH, emH: parseFloat(em.style.height) || EH, path: [], seg: 0, t: 0, pos: [0, 0, 0], seat: null, sitting: false,
      pending: [], bub: null, bubT: 0, alpha: 0, phase: rand(0, 6.28), nameT: 0, lookT: 0, seen: false,
      item, phone, phoneT: rand(8, 40), hideLocal: 0, lastMsg: performance.now(), dozeAfter: DOZE * rand(0.8, 1.6), recent: [] };
    placeItem(w);
    nameStyle(w, m);
    checkAvatar(w);
    w.visitSeed = m.seed;
    w.goldRoll = goldRoll;
    gild(w);
    return w;
  }

  // a free seat: friends you mention first, then the middle of the hall, leaving a gap to strangers
  // The front row is the wheelchair row (owner's joke): YEE chatters sit there and only there, everyone else
  // keeps out of it - unless their side of the hall is full.
  // every yee emote counts: the source names of the DSA userscript's IDEOLOGICAL_EMOTE_MAP
  const YEE_EMOTES = new Set(['YEE', 'diNoThanks', 'YeeMODS', 'YeeLaugh', 'YeeSmug', 'nathanYee', 'TeddYEE', 'ComfYEE',
    'diNOWAY', 'YEEHAW', 'FeelsPeekMan', 'KYEK', 'YAM']);
  function chooseSeat(m) {
    const front = (s) => s.row === rows[0];
    const yee = YEE_EMOTES.has(m.emote);
    const reserved = new Set(arrivals.map(a => a.seat));
    for (const w of walkers.values()) {
      const target = w.pendingSeat || w.fallbackSeat;
      if (target && !w.out) reserved.add(seatId(target));
    }
    const open = seats.filter(s => !s.taken && !reserved.has(seatId(s)));
    let free = open.filter(s => front(s) === yee);
    if (!free.length && yee) free = open;   // front row ONLY for Yee (owner 8 Nov)
    if (!free.length) return null;
    const text = (m.text || '').toLowerCase();
    for (const w of walkers.values()) {
      if (!w.seat || !text.includes(w.key)) continue;
      const near = free.filter((s) => s.row === w.seat.row && Math.abs(s.u - w.seat.u) < 0.9);
      if (near.length) return near[0];
    }
    const full = 1 - free.length / seats.length;
    const mid = (14.1 + 4.5) / 2;
    const weight = (s) => {
      let wgt = { B: 0.5, C: 0.8, D: 1.1, E: 1.4, F: 1.5, G: 1.3, H: 1, I: 0.8 }[s.row.name] ?? 1;
      wgt *= s.block === 'main' ? 1.6 - Math.abs(s.u - mid) / 8 : 0.55;
      if (full < 0.5 && seats.some((o) => o.taken && o.row === s.row && Math.abs(o.u - s.u) < 0.9)) wgt *= 0.3;
      return Math.max(0.02, wgt);
    };
    let total = 0;
    const ws = free.map((s) => (total += weight(s)));
    const r = Math.random() * total;
    return free[ws.findIndex((x) => x >= r)];
  }

  // tunnel -> cross-aisle -> stair aisle (left, or right for the right edge block) -> legroom -> seat
  // Coming in: down the corridor (when the art has one) to the point outside the door, where the door opens for them
  // and they wait for it, then on along `path` (which starts at that point). Without a corridor: the door at once.
  // ?corridor=0: arrivals appear at the door as before.
  let CORRIDOR = [];
  function enterVia(w, path) {
    w.walkingIn = true;
    const pre = CORRIDOR.map((x) => [...x]);
    w.path = [...pre, ...path];
    w.seg = 0;
    w.t = 0;
    w.pos = [...w.path[0]];
    if (pre.length) w.doorAt = pre.length;
    else if (door) waitForEntrance(w);
  }
  function routeTo(seat) {
    const pts = L.walk_route.rear_portal_to_cross_aisle.map((p) => [...p]);
    const row = seat.row;
    const right = seat.block === 'right';
    const aisleU = right ? 15.15 : 3.475;
    const cross = pts[pts.length - 1];
    if (right) pts.push([aisleU, cross[1], 24]);
    const legV = row.v - LEG_DV;
    if (row.flat) {
      pts.push([aisleU, legV, row.z]);
    } else {
      for (const [a, b, z] of treads) {
        const mv = (a + b) / 2;
        if (mv > legV) break;
        pts.push([aisleU, mv, z]);
      }
      pts.push([aisleU, legV, row.z]);
    }
    pts.push([seat.u, legV, row.z]);
    return pts;
  }

  function spawn(m) {
    // (first: a full house asks this for everyone waiting, up to 270 people, on every frame)
    if (m.room && !m.seat) return false;
    const existing = walkers.get(m.nick.toLowerCase());
    if (existing) {
      if (goingAway(existing) || isSpecialActor(existing)) return false;
      if (!m.room || sameVisit(existing, m)) return true;
      if (existing.sitting && m.seat && existing.seat === seatById(m.seat)) { existing.visitSeed = m.seed; existing.roomSeat = m.seat; return true; }   // still in that very seat
      removeWalker(existing);
    }
    if ((!m.room || !m.seat) && guests() >= seats.length) return false;
    const portal = CORRIDOR[0] || L.walk_route.rear_portal_to_cross_aisle[0];
    for (const w of walkers.values()) {
      if (w.passStage !== 'outside' && !w.sitting && Math.hypot(w.pos[0] - portal[0], w.pos[1] - portal[1], (w.pos[2] - portal[2]) / 60) < WALK_GAP) return false;
    }
    // shared room: the server picked the seat (waiting outside until it has one); a seat already taken here (this
    // screen drifted) falls back to the page's own choice
    let assigned;
    if (m.room) {
      assigned = seatById(m.seat);
      if (assigned?.taken) {
        const holder = [...walkers.values()].find(w => w.seat === assigned);
        // A guest on their way out still owns the seat. Let them clear it before the new visit comes in.
        if (holder && goingAway(holder)) return false;
        if (holder?.pendingSeat && !holder.pendingSeat.taken) return false;
        if (holder?.labExtra) {   // (MovieCritic too: the seat belongs to whoever the room gives it to)
          if (isSpecialActor(holder)) return false;
          removeWalker(holder);
        }
      }
    }
    const seat = assigned && !assigned.taken ? assigned : chooseSeat(m);
    if (!seat) return false;   // full house: retain the head of the FIFO outside the portal
    seat.taken = true;
    const w = makeWalker(m);
    w.late = HALL_ON && dark();   // A15: someone who comes in during the film ducks to their seat
    w.seat = seat;
    w.roomSeat = m.room ? m.seat : null;
    if (assigned && assigned !== seat) w.fallbackSeat = assigned;
    // down the corridor; the entrance door opens for them and they wait outside until it's open
    enterVia(w, routeTo(seat));
    pendingSpeech(w, m.tokens);
    pendingSpeech(w, m.more);
    if (quakeHall.on) quakeWords(w);
    walkers.set(w.key, w);
    w.passWanted = m.steppedOut === true;
    directorArrival(w, m);
    return true;
  }
  const seatById = (id) => seats.find((s) => `${s.row.name}:${s.block}:${s.u}` === id) || null;
  const sameVisit = (w, m) => !w.labExtra && !w.jan && !w.usher && !w.departing && w.visitSeed === m.seed;

  // on the way out for good (not a popcorn run, not a re-entry pass)
  // (pendingOut: the room has let them go, they get up once they are back in their seat; stepDuty)
  const goingAway = (w) => !w.jan && !w.usher && (!!w.pendingOut || (!w.passStage && (w.out || w.exiting)));
  const dropArrival = (key) => { for (let i = arrivals.length - 1; i >= 0; i--) if (arrivals[i].nick.toLowerCase() === key) arrivals.splice(i, 1); };
  function queueArrival(m) {
    const key = m.nick.toLowerCase();
    let queued = arrivals.find(a => memberMatches(a, key));
    if (queued && m.room && queued.seed !== m.seed) {
      arrivals.splice(arrivals.indexOf(queued), 1);
      queued = null;
    }
    const now = performance.now();
    if (!queued) {
      // a full queue makes room by dropping whoever has been quiet longest (it used to refuse every new nick, so a
      // long night locked the queue to its first 270 chatters; QA 05 Nov)
      if (arrivals.length >= MAX_QUEUE) arrivals.splice(arrivals.reduce((o, x, i) => (x.at < arrivals[o].at ? i : o), 0), 1);
      m.at = now;
      arrivals.push(m);
    } else { if (m.tokens.length) queued.more = m.tokens; queued.color = m.color; queued.rainbow = m.rainbow; queued.at = now; if (m.room) Object.assign(queued, { seat: m.seat, steppedOut: m.steppedOut }); }
  }
  function onMessage(m) {
    const fresh = !!m.room && !m.again;   // the room just let them in
    const nick = String(m.nick || '').trim().slice(0, 25);
    if (!nick) return;
    if (m.features?.includes('moderator')) return;   // mods are the jannies (onModMessage): they never take a seat
    // the MOPPING look (panel: the cpMOP penguin) is a janny too: in even with a full hall, mopping (owner, 16 Nov 2026)
    if (m.emote === 'MOPPING') { onModMessage({ ...m, nick, features: ['moderator'] }); return; }
    m = { nick, emote: m.emote || Cinema.defaultEmote(nick), text: String(m.text || '').slice(0, 512),
      tokens: shortTokens(m.tokens), color: m.color, rainbow: !!m.rainbow,
      carried: m.carried, room: !!m.room, seat: m.seat ?? null, steppedOut: m.steppedOut === true, seed: m.seed, follow: !!m.follow };
    const key = nick.toLowerCase();
    rememberSnapshotWalk(key, m);
    let w = walkers.get(key);
    const replacement = m.room && w && !sameVisit(w, m);
    // (during "Everyone leaves" their old self walks out in its turn; the new visit waits outside)
    if (replacement && !goingAway(w) && !isSpecialActor(w) && !(houseOut && w.seat)) { removeWalker(w); w = null; }
    if (!w || replacement) { queueArrival(m); return; }
    // still walking out here, but they talked and the room let them in again: they wait outside until their old self is
    // gone (they had a seat in the room and nobody saw them; 22 Dec 2026)
    // (during "Everyone leaves" anyone still in their seat goes too)
    if ((goingAway(w) || (houseOut && !w.jan && !w.usher && !w.passStage)) && (fresh || arrivals.some((a) => a.nick.toLowerCase() === key))) queueArrival(w.out ? m : { ...m, tokens: [] });
    if (w.out || w.passStage === 'outside') return;
    nameStyle(w, m);
    if (!m.tokens?.length) return;
    // they talk wherever they are; only someone out of sight (in the tunnel) saves it for when they come out
    w.pending = w.pending.filter((t) => !t.quake);
    if (w.seen) say(w, m.tokens);
    else pendingSpeech(w, m.tokens);
  }

  function removeWalker(w, eventOutcome = false) {
    if (walkers.get(w.key) !== w) return;
    if (!eventOutcome) stopForRemovedActor(w);
    if (walkers.get(w.key) !== w) return;
    w.passCard?.remove();
    if (director.follow?.w === w) endFollow();
    dropBubble(w);
    w.el.remove();
    w.nm.remove();
    if (w.seat) w.seat.taken = [...walkers.values()].some((o) => o !== w && o.seat === w.seat);   // (somebody else may sit there, or be on their way to it)
    walkers.delete(w.key);
    glPhase.delete(w.key);
    reeduLetGo(w.reeduOpen || w.pendingReeduMove || w.pendingReeducation?.plan);
    w.reeduOpen = w.pendingReeduMove = w.pendingReeducation = null;
    if (w.jan) jannies.delete(w.key);
    // a janny removed on its way to escort someone (purged, panel): they leave alone instead of waiting in their seat
    // for good (onPurge ignores anyone already on the way out; QA 05 Nov)
    const et = w.jan && w.escortT;
    if (et && et !== w && walkers.get(et.key) === et && et.sitting && et.out) standUp(et);
    doze(w, false);
    if (w === usher) { if (w.queued) w.queued.shushBy = null; if (w.spotQ) w.spotQ.spotBy = null; usher = null; }
    w.pending.length = 0;
    w.path.length = 0;
  }
  function removeNick(key) {
    const w = walkers.get(key);
    if (w) removeWalker(w);
    for (let i = arrivals.length - 1; i >= 0; i--) if (arrivals[i].nick.toLowerCase() === key) arrivals.splice(i, 1);
  }

  // ---------- jannies: DGG mods mop the front of the hall ----------
  // Same as the lobby (cinema-3d.html "jannies"): no janitor at the start; any chat message from a DGG moderator (tagged
  // or not) brings a cpMOP penguin wearing their name in through the entrance. Owner (04 Nov): here they mop the
  // front part (the floor between the screen and row B) and never sit down. One janny per spot, 10-18 s per spot,
  // their messages are said as bubbles, and 10 min without a message they clock off the way they came.
  let JAN_IDLE = clamp(Number(q.get('janidle')) || 600, 20, 3600) * 1000;   // ?janidle=<s> for testing
  const JAN_IMG = 'assets/cpMOP.webp';
  const JAN_U = [1.4, 5.0, 7.6, 10.2, 12.8, 16.2];   // front floor spots; row B's own aisle (u 3.475) leads down to it
  const JAN_V = 1.55;
  const jannies = new Map();   // nick (lower case) -> walker with jan: true
  function onModMessage(m) {
    if (!L || !m.features?.includes('moderator')) return;
    const key = String(m.nick || '').trim().toLowerCase();
    if (!key) return;
    let j = jannies.get(key);   // one already clocking off still leaves; the next message brings them back
    if (!j) {
      const seated = walkers.get(key);   // came in as a chatter before they spoke as a mod
      if (seated) removeWalker(seated);
      j = addJanny(m);
    }
    if (!j) return;
    j.lastMsg = performance.now();
    j.spoke = true;
    nameStyle(j, m);
    const tokens = shortTokens(m.tokens);
    if (!tokens.length) return;
    if (j.seen) say(j, tokens); else pendingSpeech(j, tokens);
  }
  function addJanny(m) {
    if (jannies.size >= JAN_U.length) return null;   // every spot has its janny
    const key = m.nick.toLowerCase();
    const el = h('div', 'w jan');
    const sh = el.appendChild(h('div', 'sh'));
    const bod = el.appendChild(h('div', 'bod'));
    // the cpMOP penguin (mop and bucket) instead of an emote, at the lobby's size for this camera (52 of its 50 px)
    const emH = EH * 52 / 50, emW = Math.round(emH * 144 / 128);
    const em = bod.appendChild(h('img', 'em'));
    em.alt = '';
    em.src = JAN_IMG;
    Object.assign(em.style, { height: `${emH}px`, width: `${emW}px`, left: `${-emW / 2}px` });
    Object.assign(sh.style, { width: '30px', left: '-15px' });
    const nm = nameLayer.appendChild(h('div', 'nm', m.nick));
    nm.style.visibility = 'hidden';
    world.append(el);
    const portal = L.walk_route.rear_portal_to_cross_aisle;
    const w = { key, nick: m.nick, el, sh, bod, em, emName: 'cpMOP', nm, bounce: 0, emW, emH, path: [...portal.map((p) => [...p])], seg: 0, t: 0,
      pos: [...portal[0]], seat: null, sitting: false, pending: [], bub: null, bubT: 0, alpha: 0, phase: rand(0, 6.28), nameT: 8,
      lookT: 0, seen: false, item: null, phone: null, phoneT: 0, hideLocal: 0, jan: true, spot: null, mopUntil: 0, lastMsg: performance.now() };
    if (XMAS && ITEMS?.janny_hat) {   // Christmas: a Santa hat on the mop penguin (drawn like the usher's cap, also in the WebGL room)
      w.cap = bod.appendChild(itemEl('janny_hat'));
      w.cap.dataset.scale = String(emW / 144);
      setItemSrc(w.cap);
      placeItem(w);
    }
    enterVia(w, w.path);
    w.onArrive = janNext;
    walkers.set(key, w);
    jannies.set(key, w);
    return w;
  }
  // from the cross-aisle down row B's aisle to the front floor, then along it to a free spot, and mop it
  function janNext(j) {
    if (j.labCast || j.leaving) return;
    if (j.queued) { const next = j.queued; j.queued = null; next(j); return; }   // called in to escort someone out
    if (j.mopUntil && optionalMovesPaused()) return;
    const duty = dutyActive();
    if (j.auto && !j.spoke && !duty) { janLeave(j); return; }   // a duty mod who never spoke goes when the duty ends
    if (!duty && performance.now() - j.lastMsg > JAN_IDLE) { janLeave(j); return; }
    if (Math.random() < 0.75 && takeCart(j)) return;
    // the panel's Janny area (auto: around the screen while a show mode is on, else the front floor)
    const spots = janSpots(janArea()).filter((p) => p.zone !== 'front' || p.u < Math.min(cart.u, cart.by ? cart.to : cart.u) - 0.95 || p.u > Math.max(cart.u, cart.by ? cart.to : cart.u) + 0.95);
    // the cart on a long way past every spot in the shot: mop on right here and look again in a moment
    if (!spots.length) { j.mopUntil = performance.now() + rand(2, 4) * 1000; return; }
    const taken = new Set([...jannies.values()].filter((o) => o !== j && !o.leaving).map((o) => o.spot));
    const free = spots.filter((p) => p.id !== j.spot && !taken.has(p.id));
    const pick = free.length ? free[Math.floor(Math.random() * free.length)] : spots.find((p) => p.id === j.spot) || spots[0];
    const at = [pick.u + rand(-pick.ju, pick.ju), pick.v + rand(-pick.jv, pick.jv), pick.z];
    const fromJ = janFromJ(pick, at);
    // along the front floor directly; anywhere else through the cross-aisle (no walking through seats or walls)
    const path = j.spot != null && j.zone === 'front' && pick.zone === 'front' && j.pos[1] < janCrossV() - 0.5
      ? [...laneTo(j.pos, at, at[2]), at]
      : [[...j.pos], ...janToJ(j), ...fromJ];
    j.back = [...fromJ].reverse().slice(1).concat([[...L.walk_route.rear_portal_to_cross_aisle.at(-1)]]);   // from the spot to the cross-aisle
    j.backFrom = at;
    j.zone = pick.zone;
    j.spot = pick.id;
    j.mopUntil = 0;
    go(j, path, null);
    j.onArrive = (x) => { x.mopUntil = performance.now() + rand(10, 18) * 1000; SB.faceEmote(x.em, x.emName, Math.random() < 0.5 ? 1 : -1); };
  }
  // ---------- jannies on screen duty (owner, 15 Nov 2026) ----------
  // While anything special runs in the auditorium (house lights down: Lights down / Film; the camera zoomed in on the
  // screen; the screen shots T1-T3; not the director's quick follows of arrivals, which come and go all the time), the jannies mop around the cinema screen, at front-floor spots
  // the zoomed Film shot keeps in frame, so they are always seen there. With no janny in the hall, two mods come in,
  // picked at random (mods seen in chat this session first, else MOD_LIST); they never clock off while the duty lasts,
  // and when it ends the two go home unless they have spoken in chat meanwhile. ?janduty=0 turns it off.
  const JAN_DUTY = q.get('janduty') !== '0';
  const MOD_LIST = ['tdnPanda', 'Lemmiwinks', 'Mitch', 'Bing', 'Titan'];   // DGG mods online in chat on 15 Nov 2026 (relay NAMES; Destiny left out)
  const seenMods = new Map();   // lower case -> nick, mods seen in chat (messages or joins) since the page loaded
  const noteMod = (d) => { if (d?.nick && Array.isArray(d.features) && d.features.includes('moderator') && !d.features.includes('admin') && !d.features.includes('bot')) seenMods.set(String(d.nick).toLowerCase(), String(d.nick)); };
  SB.on('msg', noteMod);
  SB.on('join', noteMod);
  const shotsOn = () => !!window.DD_SHOTS?.active();
  const optionalMovesPaused = () => !!window.worldHall?.agents?.active;
  let specialActors = null;
  function isSpecialActor(w) {
    if (!w || !window.worldHall?.agents?.castLocked) return false;
    return !!(w.labCast || w.kissCast || w.digActor || w.tunnelCast || specialActors?.has(w));
  }
  function stopForRemovedActor(w) {
    if (isSpecialActor(w)) window.worldHall.agents.stop();
  }
  function dutyActive() {
    return JAN_DUTY && !!L && !!screenPoly && (dark() || director.screenAt > 0 || shotsOn());
  }
  let dutySpotsFor = null, dutySpots = [];
  // front-floor spots (the jannies' own floor, u 1.1-16.5, v 1.3-1.8) whose feet and penguin sit inside the Film
  // framing, spread out (at least 1.2 apart along u), at most six; if the framing shows none, the nearest ones to it
  function screenSpots() {
    if (dutySpotsFor === screenPoly && dutySpots.length) return dutySpots;
    const [cx, cy, zz] = screenShot();
    const x0 = cx - 960 / zz + 120, x1 = cx + 960 / zz - 40, y0 = cy - 540 / zz, y1 = cy + 540 / zz - 14;   // (x0: off the dark corner by the wall)
    const z = rows[0]?.z ?? 24, head = EH * 52 / 50 + 16;   // EH is already in stage px
    const cands = [];
    for (let u = 1.1; u <= 16.5; u += 0.3) for (const v of [1.35, 1.55, 1.75]) {
      const [x, y] = P(u, v, z);
      const out = Math.max(0, x0 - x, x - x1) + Math.max(0, y0 + head - y, y - y1);
      cands.push({ u, v, out });
    }
    const inside = cands.filter((c) => c.out === 0);
    const pool = (inside.length ? inside : cands.sort((a, b) => a.out - b.out).slice(0, 12)).sort((a, b) => a.u - b.u);
    const picked = [];
    for (const c of pool) if (!picked.some((p) => Math.abs(p[0] - c.u) < 1.2)) picked.push([c.u, c.v]);
    while (picked.length > 6) picked.splice(Math.floor(picked.length / 2), 1);
    dutySpotsFor = screenPoly;
    dutySpots = picked.length ? picked : [[JAN_U[2], JAN_V]];
    return dutySpots;
  }
  // ---------- Janny area (owner, 15 Nov 2026: "an option that shows and allows to select where the mopping emotes
  // are restricted to") ----------
  // auto: around the screen while a show mode is on (dutyActive), else the front floor; screen: always around the
  // screen; front: the front floor; all: the whole cinema (front floor, cross-aisle, the rows' legroom, the corridor).
  let JAN_AREA = ['auto', 'screen', 'front', 'all'].includes(q.get('janarea')) ? q.get('janarea') : 'auto';
  const NAME_MODES = ['recent', 'always', 'off'];
  let NAMES = NAME_MODES.includes(q.get('names')) ? q.get('names') : 'recent';   // panel setting "Names" (7 Dec 2026)
  const janArea = () => (JAN_AREA === 'auto' ? (dutyActive() ? 'screen' : 'front') : JAN_AREA);
  const janCrossV = () => L.walk_route.rear_portal_to_cross_aisle.at(-1)[1];
  function janSpots(area) {
    const zf = rows[0]?.z ?? 24;
    const front = JAN_U.map((u, i) => ({ id: `f${i}`, zone: 'front', u, v: JAN_V, z: zf, ju: 0.3, jv: 0.25 }));
    if (area === 'screen') return screenSpots().map(([u, v], i) => ({ id: `d${i}`, zone: 'front', u, v, z: zf, ju: 0.15, jv: 0.1 }));
    if (area !== 'all') return front;
    const out = [...front];
    for (const u of [6.2, 9.4, 12.6]) out.push({ id: `c${u}`, zone: 'cross', u, v: janCrossV(), z: 24, ju: 0.3, jv: 0 });
    for (const i of [2, 4, 6]) if (rows[i]) for (const u of [5.2, 10.6]) out.push({ id: `r${i}-${u}`, zone: 'row', row: rows[i], u, v: rows[i].v - LEG_DV, z: rows[i].z, ju: 0.3, jv: 0 });
    if (CORRIDOR.length) for (const v of [16.4, 17.8, 19.2]) out.push({ id: `h${v}`, zone: 'hall', u: CORRIDOR[0][0], v, z: CORRIDOR[0][2], ju: 0, jv: 0.4 });
    return out;
  }
  // ---------- the JANNY cleaning cart (queue 128, pushed since 22 Dec 2026, queue 135) ----------
  // Owner: "janitors, people that are spawned with the mopping emote, can push it around the auditorium [...] They clean
  // around, they push it to another area, they clean that area". It rolls along the front floor (its middle at v 1.64, 1.5 long, up
  // to v 2.03): a janny goes to its handle, pushes it to another part of the floor, mops round it there and leaves it for
  // the next one. Everyone else walks round it on the seats' side. three-aud.js moves the model. ?cart=0: it stands still.
  const CART_ON = q.get('cart') !== '0' && q.get('props108') !== '0';
  const CART_STOPS = [3.07, 5.6, 8.2, 10.8, 13.2], REACH = 0.8;   // (the cart is 0.55 of its built size since 24 Dec 2026, three-props.js)
  const cart = window.__cart = { u: 3.07, by: null, to: 3.07, rolling: false, dir: 1, rest: 0, trips: 0, who: () => [...jannies.values()].map((j) => [j.nick, j.zone, ...j.pos]) };
  // along the front floor from a to b (without b): behind the cart where it stands between them
  function laneTo(a, b, zf) {
    const dir = b[0] < a[0] ? -1 : 1, lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]);
    if (cart.u + 0.75 < lo || cart.u - 0.75 > hi) return [[...a]];
    const near = dir > 0 ? Math.max(a[0], cart.u - 0.8) : Math.min(a[0], cart.u + 0.8);
    const past = dir > 0 ? Math.min(b[0], cart.u + 0.8) : Math.max(b[0], cart.u - 0.8);
    return [[...a], [near, 2.35, zf], [past, 2.35, zf]];
  }
  const roundCart = (at, zf) => laneTo([3.475, 2.4, zf], at, zf);   // from the foot of the aisle
  function letGo() { if (cart.by) cart.by.pace = cart.by.pushing = undefined; cart.by = null; cart.rolling = false; cart.rest = performance.now() + rand(6, 14) * 1000; }
  // true when this janny goes for the cart now
  function takeCart(j) {
    if (!CART_ON || cart.by || performance.now() < cart.rest || j.task || !L || houseOut || hall.cleaning) return false;   // (not in the clean-up crew's way)
    if ([...jannies.values()].some((o) => o !== j && o.task)) return false;   // someone is on an errand past the cart and comes back the same way
    const inShot = janArea() === 'screen';   // on screen duty the janny must end up where the Film shot shows them
    const zf = rows[0]?.z ?? 24;
    const others = [...jannies.values()].filter((o) => o !== j && o.zone === 'front' && !o.leaving);
    const stops = CART_STOPS.filter((t) => Math.abs(t - cart.u) > 2 && (!inShot || (t - Math.sign(t - cart.u) * REACH > 3.8 && t - Math.sign(t - cart.u) * REACH < 10)) &&
      !others.some((o) => { const p = o.path.at(-1) || o.pos; return [o.pos[0], p[0]].some((u) => u > Math.min(t, cart.u) - 2 && u < Math.max(t, cart.u) + 2); }));
    if (!stops.length) return false;
    const to = stops[Math.floor(Math.random() * stops.length)], dir = Math.sign(to - cart.u);
    // (at v 1.5 and nearer the screen a janny is clear of the people and the clean-up crew walking along row B, v 2.45)
    const grip = [cart.u - dir * REACH, 1.5, zf];
    const onFloor = j.zone === 'front' && j.spot != null && j.pos[1] < janCrossV() - 0.5;
    cart.by = j;
    cart.to = to;
    j.pushing = true;
    j.mopUntil = 0;
    const way = onFloor ? [...laneTo(j.pos, grip, zf), grip] : [[...j.pos], ...janToJ(j), [3.475, 2.9, zf], ...roundCart(grip, zf), grip];   // (reads the way back it came by)
    j.back = null;
    go(j, way, (x) => {
      if (cart.by !== x) { janNext(x); return; }
      cart.dir = dir;
      cart.rolling = true;
      x.pace = 0.6;
      go(x, [[...x.pos], [to - dir * REACH, 1.5, zf]], (y) => {
        if (cart.by === y) { cart.u = to; cart.trips++; cart.rolling = false; }
        // away from the cart and over the floor beside it, twice up and down, then back to the handle (Astra job 120)
        const h = to - dir * REACH, a = clamp(h - dir * 1.7, 0.9, 14.6), b = h - dir * 0.35, sweep = [];
        for (let k = 0; k < 2; k++) sweep.push([a, 1.52, zf], [a, 1.22, zf], [b, 1.22, zf], [b, 1.52, zf]);
        y.pace = 0.5;
        go(y, [[...y.pos], ...sweep, [h, 1.5, zf]], (z) => {
          if (cart.by === z) letGo(); else z.pace = undefined;
          z.mopUntil = performance.now() + rand(3, 6) * 1000;
          SB.faceEmote(z.em, z.emName, Math.random() < 0.5 ? 1 : -1);
        });
      });
    });
    j.zone = 'front';
    j.spot = 'cart';
    return true;
  }
  function stepCart() {
    const j = cart.by;
    if (!j) return;
    if (walkers.get(j.key) !== j || j.leaving || j.task) { letGo(); return; }   // called away: it stays where it is
    if (cart.rolling) cart.u = clamp(j.pos[0] + cart.dir * REACH, CART_STOPS[0], CART_STOPS.at(-1));
  }
  // the points after the cross-aisle junction (the entrance route's end) to the spot, ending at it
  function janFromJ(p, at) {
    const zf = rows[0]?.z ?? 24;
    if (p.zone === 'front') return [[3.475, 2.9, zf], ...roundCart(at, zf), at];
    if (p.zone === 'cross') return [at];
    if (p.zone === 'row') return aisleTo(p.row, 'main', at[0]);
    const inward = [...L.walk_route.rear_portal_to_cross_aisle].reverse().slice(1).map((x) => [...x]);   // to the door
    return [...inward, ...CORRIDOR.map((x) => [...x]).reverse().filter((x) => x[1] < at[1] - 0.05), at];
  }
  // from where a janny is to the cross-aisle junction (not including where they stand)
  function janToJ(j) {
    const Jp = L.walk_route.rear_portal_to_cross_aisle.at(-1);
    if (Math.hypot(j.pos[0] - Jp[0], j.pos[1] - Jp[1]) < 0.6) return [];
    if (!(j.zone === 'front' && j.pos[1] < janCrossV() - 0.5) && j.back && j.backFrom && Math.hypot(j.pos[0] - j.backFrom[0], j.pos[1] - j.backFrom[1]) < 0.8) return j.back.map((x) => [...x]);
    const zf = rows[0]?.z ?? 24;
    if (j.pos[1] < janCrossV() - 0.5) return [...roundCart(j.pos, zf).reverse(), [3.475, 2.9, zf], [...Jp]];
    return [[...Jp]];
  }
  function spawnDutyMods(n) {
    const busy = new Set([...walkers.keys()]);
    let pool = [...seenMods.values()].filter((nick) => !busy.has(nick.toLowerCase()));
    if (pool.length < n) pool = pool.concat(MOD_LIST.filter((nick) => !busy.has(nick.toLowerCase()) && !pool.includes(nick)));
    for (let k = 0; k < n && pool.length; k++) {
      const nick = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      const m = { nick, features: ['moderator'], color: '#DB4C1C' };
      const j = addJanny(m);
      if (!j) return;
      j.auto = true;
      j.spoke = false;
      nameStyle(j, m);
    }
  }
  let dutyWas = false, dutyCheck = 0, areaWas = '';
  function stepDuty(now) {
    if (now < dutyCheck || optionalMovesPaused()) return;
    dutyCheck = now + 1000;
    // Retry room seat changes when the guest and the destination are both available.
    for (const w of walkers.values()) {
      if (!w.sitting || hall.snacker === w) continue;
      if (w.pendingOut && !w.out) { w.outWhy = w.pendingOut; goingOut(w, w.pendingOut === 'home' ? '💤 heading home' : '🔦 kicked'); standUp(w); continue; }
      if (w.pendingReeducation) {
        const { target, plan } = w.pendingReeducation;
        w.pendingReeducation = null;
        reeducate(w.key, target, plan);
      }
      if (w.pendingReeduMove && w.sitting && !w.out && !w.leaving) {
        const plan = w.pendingReeduMove;
        w.pendingReeduMove = null;
        reeduMove(w, plan);
      }
      const s = w.pendingSeat || w.fallbackSeat;
      if (!s || w.passStage || w.reeducating || isSpecialActor(w)) continue;
      if (s === w.seat || moveSeat(w, s)) w.pendingSeat = w.fallbackSeat = null;
    }
    const on = dutyActive(), area = janArea();
    if (area !== areaWas) {   // the area changed (the panel, or auto following the show): mopping jannies move now
      areaWas = area;
      dutySpotsFor = null;
      for (const j of [...jannies.values()]) if (!j.leaving && j.mopUntil && !j.task && !j.queued) janNext(j);
    }
    if (on !== dutyWas) {
      dutyWas = on;
      dutySpotsFor = null;   // the screen's framing is read again
      // mopping jannies move at once (to the screen when it starts; when it ends, back to the floor or home)
      for (const j of [...jannies.values()]) if (!j.leaving && j.mopUntil && !j.task && !j.queued) janNext(j);
    }
    if (on && ![...jannies.values()].some((j) => !j.leaving)) spawnDutyMods(2);
  }
  // clocks off: back up the aisle and out through the entrance
  function janLeave(j) {
    j.leaving = true;
    j.mopUntil = 0;
    // from wherever they mop to the cross-aisle (janToJ), then out the way they came; from the hallway straight up it
    const out = j.pos[1] > DOOR_V ? [[...j.pos]] : [[...j.pos], ...janToJ(j), ...[...L.walk_route.rear_portal_to_cross_aisle].reverse().slice(1).map((p) => [...p])];
    goOut(j, out, (x) => removeWalker(x));
  }
  // the lobby's floating text, in world space (it zooms with the camera, like the names)
  function floatAt(w, text, color, size) {
    const [x, y] = P(...w.pos);
    const el = nameLayer.appendChild(h('div', 'fl', text));
    el.style.color = color;
    if (size) el.style.fontSize = `${size}px`;
    const call = w.key === '#vendor';
    if (call) Object.assign(el.style,{color:'#fff4bb',textShadow:'0 2px 3px black, 0 0 6px black',fontWeight:'700'});
    const top = y - w.emH - (call ? 49 : 30);
    el.animate([
      { transform: `translate(${x}px, ${top}px) translate(-50%, 0)`, opacity: 0 },
      { transform: `translate(${x}px, ${top - 10}px) translate(-50%, 0)`, opacity: 1, offset: 0.15 },
      ...(call ? [{ transform: `translate(${x}px, ${top - 18}px) translate(-50%, 0)`, opacity: 1, offset:.8 }] : []),
      { transform: `translate(${x}px, ${top - 38}px) translate(-50%, 0)`, opacity: 0 },
    ], { duration: call ? 2450 : 1500, easing: call ? 'linear' : 'ease-out' }).onfinish = () => el.remove();
    return el;
  }
  function stepJannies(now) {
    stepCart();
    for (const j of jannies.values()) if (j.mopUntil && now > j.mopUntil) janNext(j);
    stepDuty(now);
  }
  SB.on('msg', onModMessage);

  // ---------- staff errands: walking into a row and back ----------
  const dark = () => houseDark;   // (the lights themselves, not the scene: Lights up during the credits counts as lit)

  // ---------- the crowd reacts with chat (queue 64: A11, A12, A13) ----------
  // When chat runs an emote combo (three chatters in a row, then every fourth more), the seated audience answers:
  // a laugh emote sends a ripple of bounces from the front row to the back; CINEMA puts hands in the air; Clap and
  // Klappa start applause; a shock emote makes the whole house jolt at once. When the house lights come up after the
  // film, the audience applauds once (applyPhase). Sleepers, staff and people on their way out sit it out. At most
  // one reaction every 4 s and 14 floating marks at a time. ?react=0: none.
  const REACT_ON = q.get('react') !== '0';
  const REACTS = [
    [/^(LUL|LULW|OMEGALUL|KEKW?|KYEK|PepeLaugh|YeeLaugh|haHAA|GAGAGA)$/, 'laugh'],
    [/^CINEMA$/, 'cinema'],
    [/^(Clap|Klappa|IMPRESSED)$/, 'clap'],
    [/^(monkaS|nathanOOO|OOOO|SWEATSTINY|Concerned)$/, 'shock']];
  let reactAt = 0;
  let reaction = null;
  const beingKicked = (w) => [...walkers.values()].some((o) => o.reeduOpen?.kick?.toLowerCase() === w.key);   // a Reeducate's victim, until they are out
  function availableGuest(w, includeSleepers = false) {
    return w.sitting && w.seat && (includeSleepers || !w.dozing) && !w.out && !w.jan && !w.usher && !w.crew &&
      !w.leaving && !w.reeducating && !w.checkPhone && w !== hall.snacker && !w.passWanted && !w.passStage &&
      !w.pendingSeat && !w.fallbackSeat && !w.pendingReeducation && !w.pendingReeduMove && !w.reeduOpen && !beingKicked(w);
  }
  function availableAudience(includeSleepers = false) {
    return [...walkers.values()].filter(w => availableGuest(w, includeSleepers));
  }
  function seatedFeatureGuests(){
    return availableAudience(true).filter(w=>w.seat.taken && w.seen!==false);
  }
  // Dune can wake a seated guest. Staff require an explicit choice and
  // keep their floor position and normal work route while the event runs.
  function dunePlayers(){
    const seats=seatedFeatureGuests();
    const staff=[...jannies.values()].filter(j=>freeJanny(j) && j.mopUntil);
    return [...seats,...staff];
  }
  function audiencePair(pool,first,second){
    const pair=[first,second].map(n=>n?pool.find(w=>w.nick===n):null);
    if((first&&!pair[0]) || (second&&!pair[1]) || (first&&first===second))return [];
    for(let i=0;i<2;i++){
      if(pair[i])continue;
      const guests=pool.filter(w=>!w.jan&&!pair.includes(w));
      if(!guests.length)return [];
      pair[i]=guests[Math.floor(Math.random()*guests.length)];
    }
    return pair;
  }
  // Screen left is the higher u coordinate when filming from the stage.
  function kissSeats(){
    const cast=new Map(availableAudience().filter(w=>!w.labExtra||w.testSeat).map(w=>[w.seat,w]));
    const ordered=seats.slice().sort((a,b)=>a.v-b.v||b.u-a.u);
    let row,num=0;
    return ordered.flatMap((s,i)=>{
      if(row!==s.row){row=s.row;num=0}
      const label=s.row.name+(++num), w=cast.get(s);
      if(!w)return [];
      const next=n=>n?.row===row&&n.block===s.block&&Math.abs(s.u-n.u)<1.05 ? cast.get(n)?.nick||'' : '';
      const left=next(ordered[i-1]),right=next(ordered[i+1]);
      return left||right?[{label,nick:w.nick,left,right}]:[];
    })
  }
  function startKiss(c){
    if(!agentReady())return;
    const choices=kissSeats();
    if(c.random){
      const edges=choices.filter(o=>o.right);
      if(!edges.length)return;
      const chosen=edges[Math.floor(Math.random()*edges.length)];
      c={...c,nick:chosen.nick,seat:chosen.label,side:'right',partner:chosen.right}
    }
    const actor=choices.find(o=>o.nick===c.nick&&o.label===c.seat);
    if(!actor||!['left','right'].includes(c.side)||!actor[c.side]||actor[c.side]!==c.partner)return;
    const chosen=c.side==='left'?[c.partner,c.nick]:[c.nick,c.partner];
    const used=new Set(chosen), pairs=[];
    // Pair in seat order before shuffling so four contiguous guests always make two pairs.
    const pool=[];
    for(const o of choices){
      if(!o.right||used.has(o.nick)||used.has(o.right))continue;
      pool.push([o.nick,o.right]);used.add(o.nick);used.add(o.right)
    }
    while(pool.length&&pairs.length<2)pairs.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
    const cast=pairs.concat([chosen]).map(pair=>pair.map(nick=>{
      const w=walkers.get(nick.toLowerCase());
      return {nick,w,seat:w.seat,width:w.emW*SIT_SCALE/60,height:w.emH*SIT_SCALE}
    }));
    const valid=()=>agentReady()&&cast.flat().every(({w,seat})=>walkers.get(w.key)===w&&w.seat===seat&&availableGuest(w));
    if (window.worldHall.agents?.run(true,null,valid,false,false,null,{cast,sound:c.sound!==false,music:!!c.music})) {
      specialActors = new Set(cast.flat().map(({ w }) => w));
    }
  }
  const cataclysmActive = () => {
    const clock = quakeParent()?.__quake;
    return !!clock?.now?.() || quakeHall.on || (!clock && !!quakeHall.pending);
  };
  const quakeShaking = () => { const m = quakeParent()?.__quake?.now?.(); return !!m && m.t < 96; };
  const agentReady = feature => !window.worldHall.onAir() && !cataclysmActive() && !held && !show.discussion && !shotsActive && !houseOut &&
    (show.phase==='seating' || (feature==='heist' && show.phase==='dim')) && !shotsOn() &&
    !preshowEvents?.status().event && !(reaction && performance.now()<reaction.end);
  const recentDementorsVictims = [];
  const isDementorsVictim = w => availableGuest(w) && w.seat.taken && w.seen && w.em && w.emName &&
    (!w.labExtra || w.testSeat) && !w.texting && !w.kissCast && !w.tunnelCast && !w.digActor && !w.labCast && !w.departing;
  // Only real moderator traffic populates seenMods. The MOPPING panel
  // command and the defaults for screen duty can also create a cpMOP.
  const isDementorsModerator = j => seenMods.has(j.key) && freeJanny(j) && j.onDuty && !!j.mopUntil &&
    j.zone === 'front' && j.pos[1] < 2.1 && j.pos[2] === rows[0]?.z && j.emName === 'cpMOP' && !j.escortT && !j.departing;
  // Row B and the apron share a floor. SIT_Z lifts the avatar above its seat's floor.
  const isDementorsPair = (victim, moderator) => victim.seat.z >= moderator.pos[2] &&
    victim.pos[1] - moderator.pos[1] >= 1.1;
  function dementorsPlayers(){
    return [...jannies.values()].filter(isDementorsModerator).concat([...walkers.values()].filter(isDementorsVictim));
  }
  function dementorsRoster(){
    const pool = dementorsPlayers();
    const moderators = pool.filter(w => w.jan);
    return {
      canRun: agentReady('dementors'),
      moderators: moderators.map(w => ({nick: w.nick, emote: w.emName})),
      victims: pool.filter(w => !w.jan).map(w => ({
        nick: w.nick, row: w.seat.row.name, emote: w.kernelFace || w.emName, seed: w.visitSeed,
        eligible: moderators.some(j => isDementorsPair(w,j))
      }))
    };
  }
  function autoDementorsVictim(choices){
    const fresh = choices.filter(({victim}) => !recentDementorsVictims.includes(victim.key));
    if(fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
    return choices.reduce((oldest, choice) => recentDementorsVictims.indexOf(choice.victim.key) >
      recentDementorsVictims.indexOf(oldest.victim.key) ? choice : oldest);
  }
  function dementorsModeratorScore(victim, moderator){
    const dx = Math.abs(victim.pos[0] - moderator.pos[0]), dz = victim.pos[1] - moderator.pos[1];
    return -Math.abs(dx - 4) * .55 - Math.abs(dz - 7) * .52;
  }
  function startDementors(c,api){
    if(!agentReady('dementors'))throw Error('Return to auditorium seating before starting Dementors.');
    const pool = dementorsPlayers();
    const moderators = pool.filter(w => w.jan);
    if(!moderators.length) throw Error('Wait for a moderator janitor to start mopping on the front floor.');
    const choices = pool.filter(w => !w.jan).flatMap(victim => {
      const casters = moderators.filter(j => isDementorsPair(victim,j));
      return casters.length ? [{victim,casters}] : [];
    });
    const named = c.first && choices.find(({victim}) => victim.nick === c.first &&
      victim.visitSeed === c.victimSeed);
    if(c.first && !named) throw Error('The selected victim is unavailable. Choose another seated chatter or Auto.');
    if(!choices.length) throw Error('Needs an eligible seated chatter behind the moderator janitor.');
    // Draw across distinct eligible guests, then choose a framing for that guest.
    const {victim,casters} = named || autoDementorsVictim(choices);
    const caster = casters.reduce((best,j) => dementorsModeratorScore(victim,j) > dementorsModeratorScore(victim,best) ? j : best);
    const cast = [victim,caster], seat = victim.seat;
    const {visitSeed,emName,emH,kernelFace} = victim;
    const valid = () => agentReady('dementors') &&
      walkers.get(victim.key) === victim && victim.seat === seat && isDementorsVictim(victim) &&
      victim.visitSeed === visitSeed && victim.emName === emName && victim.emH === emH && victim.kernelFace === kernelFace &&
      walkers.get(caster.key) === caster && isDementorsModerator(caster) && isDementorsPair(victim,caster);
    api.run(true,null,valid,false,false,null,null,{
      id:'dementors',cast,sound:c.sound!==false,music:c.music!==false,
      heights:cast.map(w=>w.emH*(w.sitting?SIT_SCALE:1)/(K*Math.sqrt(5400))),
      onComplete(){
        recentDementorsVictims.unshift(victim.key);
        recentDementorsVictims.length = Math.min(recentDementorsVictims.length,3);
      }
    });
  }
  const tunnelReady = () => !!L && !!door && !window.worldHall.onAir() && agentReady() && !shotsActive && !show.discussion;
  const eventEmote = w => w.kernelFace || w.emName;
  const tunnelGuest = w => availableGuest(w, true) && w.seat.taken && w.seen !== false &&
    !w.kissCast && !w.tunnelCast && !!eventEmote(w);
  // Map roles are portraits, never live walker leases. Use a fresh snapshot at Run
  // so staged seats, the original queue and staff duties stay independent.
  function mapRoster() {
    const people = new Map(), occupants = new Map();
    function add(nick, emote, place, w = null, seat = null) {
      const key = nick?.trim().toLowerCase();
      if (!key || key.startsWith('#') || !emote || people.has(key)) return;
      people.set(key, { nick, key: w?.key || key, emote, place, w, seat });
    }
    const labels = new Map();
    let row, n;
    // Number from the screen side, matching Kiss Cam and Sky Exit.
    for (const seat of seats.slice().sort((a,b) => a.v - b.v || b.u - a.u)) {
      if (seat.row !== row) { row = seat.row; n = 0; }
      labels.set(seat, row.name + (++n));
    }
    for (const w of walkers.values()) {
      if (w.out || w.leaving || w.usher || w.crew || w.criticBot || w.passStage === 'outside') continue;
      const seat = w.sitting && w.seat?.taken ? w.seat : null;
      if (seat) occupants.set(seat, w);
      add(w.nick, w.kernelFace || w.emName, w.jan ? 'Janitor' : seat ? 'Seat ' + labels.get(seat) : 'Arriving', w, seat);
    }
    for (const m of arrivals) add(m.nick, m.emote, 'Queue');
    for (const m of window.worldHall.mapLobbyRoster?.() || []) add(m.nick, m.emote, m.place);
    return { people, occupants };
  }
  function mapReady() {
    return !!L && seats.length > 0 && agentReady('marauders-map');
  }
  function mapStatus() {
    if (!L || !window.worldHall.agents) return {};
    const { people, occupants } = mapRoster();
    return {
      canMap: mapReady() && !window.worldHall.agents.active,
      mapPlayers: [...people.values()].map(p => [p.nick, p.place, p.emote]),
      mapSeats: seats.map(s => [s.row.name, s.u, s.block, occupants.get(s)?.nick || ''])
        .sort((a,b) => a[0].localeCompare(b[0]) || a[1] - b[1])
    };
  }
  function startMap(c, api) {
    if (!mapReady()) throw Error('Switch to auditorium seating before starting the map.');
    const { people, occupants } = mapRoster();
    const name = String(c.first || '').trim().toLowerCase();
    const all = [...people.values()], seated = all.filter(p => p.seat);
    const pick = list => list[Math.floor(Math.random() * list.length)];
    let chosen = name ? people.get(name) : pick(seated.length ? seated : all);
    // The admission list contains names only. Recheck just this sign-up when
    // starting the event. Never preload an avatar or create a live lobby visit.
    const signup = !chosen && !!name && c.mapSignup === true;
    if (signup) {
      const nick = String(c.first).trim();
      chosen = { nick, key: name, emote: Cinema.defaultEmote(nick) };
    }
    if (!chosen) throw Error(name ? 'The selected finder has left. Choose a current chatter.' : 'The map needs a guest.');
    const { nick, key, emote, w } = chosen;
    const target = String(c.mapSeat || '').trim();
    const explicit = target && target !== 'auto';
    const floor = !target && !!w?.jan && !!w.pos && w.pos[1] >= 0 && w.pos[1] < rows[0].v;
    let seat = chosen.seat;
    if (explicit) seat = seats.find(s => s.row.name + ':' + s.u === target);
    else if (floor) {
      seat = seats.filter(s => s.row === rows[0]).sort((a,b) => Math.abs(a.u - w.pos[0]) - Math.abs(b.u - w.pos[0]))[0];
    } else if (!seat || target === 'auto') {
      const reserved = new Set(arrivals.map(a => a.seat));
      for (const actor of walkers.values()) {
        const pending = actor.pendingSeat || actor.fallbackSeat;
        if (pending && !actor.out) reserved.add(seatId(pending));
      }
      const open = seats.filter(s => !s.taken && !reserved.has(seatId(s)));
      const preferred = open.filter(s => s.block === 'main' && !s.row.flat);
      seat = pick(preferred.length ? preferred : open) || seat || pick(seats);
    }
    if (!seat) throw Error('The selected discovery chair is unavailable. Choose a chair on this plan.');
    const occupant = occupants.get(seat);
    const displaced = !floor && occupant && occupant !== w ? occupant.key : null;
    const chair = s => ({ row: s.row.name, bank: s.block, u: s.u, v: s.v, z: s.z });
    const finder = { nick, key, emote, floor, u: floor ? w.pos[0] : seat.u, v: floor ? w.pos[1] : seat.v };
    const guests = seated.filter(p => p !== chosen && p.key !== displaced)
      .map(p => ({ nick: p.nick, key: p.key, emote: p.emote, ...chair(p.seat) }));
    async function checkSignup(signal) {
      const response = await fetch('/ctl/room-state?sleepers=1', {
        cache: 'no-store', signal: AbortSignal.any([signal, AbortSignal.timeout(4000)])
      });
      if (!response.ok) throw Error('Could not check the signup queue. Retry.');
      const state = await response.json();
      signal.throwIfAborted();
      const current = mapRoster().people.get(name);
      if (current) {
        finder.nick = current.nick;
        finder.emote = current.emote;
        return;
      }
      const entry = state?.auditorium?.audience?.guests?.find(([n, place]) =>
        place === 'queue' && n.toLowerCase() === name);
      if (!entry) throw Error('The selected finder has left the signup queue. Choose a current chatter.');
      finder.nick = entry[0];
      finder.emote = Cinema.defaultEmote(finder.nick);
      if (!finder.emote || !SB.emotes.names.has(finder.emote)) throw Error('Map portrait unavailable. Retry when emotes load.');
    }
    const valid = () => {
      if (!mapReady() || !seats.includes(seat)) return false;
      const now = mapRoster(), guest = now.people.get(nick.toLowerCase());
      if (now.occupants.get(seat) !== occupant) return false;
      if (signup) return !guest || guest.emote === finder.emote;
      return guest?.emote === emote && guest.key === key && (!w || w === guest.w) &&
        (!chosen.seat || guest.seat === chosen.seat);
    };
    api.run(true, null, valid, false, false, null, null, {
      id: 'marauders-map', finder, seat: chair(seat), displaced, guests,
      checkSignup: signup ? checkSignup : undefined,
      professors: all.filter(p => /^(rin_lux|righttobeararmslol)$/i.test(p.nick))
        .map(p => ({nick:p.nick, emote:p.emote})),
      rows: L.rows.map(({ row, v, seat_u_by_block }) => ({ row, v,
        seat_u_by_block: Object.fromEntries(Object.entries(seat_u_by_block).map(([bank, us]) => [bank, [...us]])) })),
      variant: c.variant === 'Bing' ? 'Bing' : '4THOT',
      route: c.route === 'stairs' ? 'stairs' : 'screen', sound: c.sound !== false, music:c.music !== false
    });
  }
  function tunnelPlayers() {
    return [...walkers.values()].filter(tunnelGuest).map(w => ({ w, emote: eventEmote(w) }));
  }
  function nopePlayers() {
    return availableAudience().filter(w => w.seat.taken && w.seen !== false &&
      eventEmote(w) && !/^glorp$/i.test(eventEmote(w)));
  }
  function rankedSeat(w, emote, fitted) {
    return [w.nick, w.seat.row.name, emote, !!w.dozing, fitted,
      w.visitSeed, w.seat.block, w.seat.blockNumber];
  }
  function whiplashPlayers() {
    return availableAudience().filter(w => w.seat.taken && w.seen !== false && w.emName);
  }
  function startWhiplash(c, api) {
    const available = whiplashPlayers();
    const first = String(c.first || '').trim().toLowerCase();
    const fitOnly = !first && c.cinematicFit !== false;
    const pool = fitOnly ? window.WhiplashFit.randomPool(available, c.fitTiers, eventEmote).players : available;
    const student = first ? available.find(w => w.key === first && (!c.emote || eventEmote(w) === c.emote) &&
      (c.seed == null || c.seed === w.visitSeed)) : pool[Math.floor(Math.random() * pool.length)];
    if (!student) {
      if (first) throw Error('The drummer or emote changed. Choose a seated guest again.');
      if (fitOnly) throw Error('No drummer in the checked tiers. Enable another tier or pick a chatter.');
      throw Error('Whiplash needs a seated guest.');
    }
    const seat = student.seat;
    const emote = eventEmote(student);
    const valid = () => agentReady() && walkers.get(student.key) === student &&
      student.seat === seat && seat.taken && student.seen !== false && availableGuest(student) &&
      eventEmote(student) === emote;
    const faces = new Set([emote.toLowerCase(), 'stare']);
    const guests = available.flatMap(w => {
      const name = eventEmote(w);
      const key = name.toLowerCase();
      if (faces.has(key)) return [];
      faces.add(key);
      return [name];
    });
    const neighbor = available.find(w => w !== student && w.seat.row === seat.row &&
      w.seat.block === seat.block && Math.abs(w.seat.u - seat.u) < 1);
    api.run(true, null, valid, false, false, null, null, {
      id: 'whiplash', cast: [student], paths: [exitRoute(seat)], guests,
      neighborKey: neighbor?.key, sound: c.sound !== false,
    });
  }
  const TUNNEL_STAND_WAIT = .4;
  const TUNNEL_CLOSED_HOLD = .32;
  function tunnelWalkTime(path) {
    let seconds = 0;
    for (let i = 1; i < path.length; i++) {
      const [u, v, h] = path[i];
      const [a, b, z] = path[i - 1];
      const speed = Math.abs(h - z) > .5 ? STAIR_SPEED : SPEED;
      seconds += Math.hypot(u - a, v - b, (h - z) / 60) / speed;
    }
    return seconds;
  }
  function tunnelPace(path) {
    return clamp(tunnelWalkTime(path) / 8, 1.65, 3.6);
  }
  function stepTunnelDeparture(dt) {
    const departure = tunnelShot?.departure;
    if (!departure) return;
    // Let the current opening finish after the guest clears the swing. Anyone who
    // reaches the threshold during that beat waits there for the next opening.
    if (tunnelShot.w.seg < departure.clearAt) return;
    departure.closing = true;
    if (doorShot || !departure.arrived) return;
    departure.shutFor += dt;
    if (departure.shutFor >= TUNNEL_CLOSED_HOLD) {
      tunnelShot.departure = null;
      departure.atDoor();
    }
  }
  function startTunnel(c, api) {
    const lotr = c.show === 'lotr';
    if (!tunnelReady()) return;
    const first = String(c.first || '').trim().toLowerCase();
    const wantedEmote = String(c.emote || '').trim();
    // LOTR Balrog draws from the highest populated tier at Run. Only a named choice bypasses fit.
    const fitOnly = !first && (lotr || c.cinematicFit !== false);
    const available = tunnelPlayers().filter(({ w, emote }) => {
      if (wantedEmote && wantedEmote !== emote) return false;
      return !first || (w.key === first && (c.seed == null || c.seed === w.visitSeed));
    });
    const choices = !fitOnly ? available : lotr
      ? window.LotrFit.randomPool(available).players
      : window.TunnelFit.randomPool(available, c.fitTiers).players;
    if (!choices.length) {
      if (first) throw Error('That guest or emote changed. Check the cast and try again.');
      if (lotr) throw Error('No seated guests with an S+, S or A emote. Pick a guest manually.');
      if (fitOnly) throw Error('No seated guests in the selected tiers. Enable another tier or pick a chatter.');
      throw Error('The tunnel needs a seated guest.');
    }
    const chosen = choices[Math.floor(Math.random() * choices.length)];
    const { w, emote } = chosen;
    const seat = w.seat;
    const present = () => walkers.get(w.key) === w && w.seat === seat && seat.taken && !w.out;
    const valid = () => tunnelReady() && present() && tunnelGuest(w) && eventEmote(w) === emote;
    const route = routeTo(seat);
    const doorway = route.find(p => p[1] > DOOR_V && p[0] < 2.9) || route[0];
    const inside = [...CORRIDOR].reverse().find(p => p[1] > doorway[1] + .35) ||
      [doorway[0], doorway[1] + 1, doorway[2]];
    const out = route.slice().reverse().concat([inside]);
    const outboundPace = lotr ? clamp(tunnelWalkTime(out) / 17.4, .65, 3.15) : tunnelPace(out);
    const doorStop = doorIndex(out);
    const toDoor = tunnelWalkTime(doorStop == null ? out : out.slice(0, doorStop + 1)) / outboundPace;
    const throughDoor = doorStop == null ? 0 : Math.max(
      DOOR_WAIT + tunnelWalkTime(out.slice(doorStop)) / outboundPace, door.frames / door.fps);
    // The leaves swing while the guest walks through. Estimate the unused
    // portion of each movement frame at the route's waypoints.
    const walkSeconds = TUNNEL_STAND_WAIT + toDoor + throughDoor +
      TUNNEL_CLOSED_HOLD + (out.length + 2) / 60;
    const shot = { w, lotr };
    api.run(true, null, valid, false, false, null, null, {
      id: c.show, cast: [w], emote, walkSeconds,
      ...(lotr && {
        music: c.music !== false,
        sound: c.sound !== false,
        reducedFlash: matchMedia('(prefers-reduced-motion: reduce)').matches,
        valid: present,
        info: () => ({
          key: w.key, sitting: w.sitting, hidden: !!w.tunnelHidden, pos: [...w.pos],
          atThreshold: !!shot.atThreshold, doorAngle: doorAngle(), doorPlane: DOOR_V, knobs: door.geometry,
          lift: w.lift, tilt: w.tilt, squash: w.sq, emH: w.emH, flip: w.em.dataset.flip === 'true'
        }),
        holdWalker(seconds) {
          if (tunnelShot === shot && present()) w.wait = Math.max(w.wait || 0, seconds);
        }
      }),
      tint: w.rare ? w.em?.firstElementChild?.dataset.tint : null,
      position: w.rare ? w.em?.firstElementChild?.style.backgroundPosition : null,
      music: c.music !== false,
      track: c.track === 'destabilization' ? 'destabilization' : 'time',
      depart(atDoor, kernel) {
        if (!valid()) return false;
        const { x, y, z, vx, vy, vz } = cam;
        const { pace, wait, late, path, seg, t, doorAt, onArrive, phase, walkingIn, dozing, dozingSince, lastMsg } = w;
        const departure = { atDoor, clearAt: out.indexOf(doorway), closing: false, arrived: false, shutFor: 0 };
        Object.assign(shot, { inside, route, kernel, camera: { x, y, z, vx, vy, vz },
          departure,
          pose: { pace, wait, late, path, seg, t, doorAt, onArrive, phase, walkingIn }, dozing, dozingSince, lastMsg });
        tunnelShot = shot;
        // Use the outbound lane so arrivals continue through the same door.
        Object.assign(w, { tunnelCast: true, sitting: false, leaving: true, late: false,
          pace: outboundPace, wait: TUNNEL_STAND_WAIT, pos: [...out[0]] });
        w.el.classList.remove('sit');
        doze(w, false);
        rowLight(w);
        placeItem(w);
        go(w, out, () => { departure.arrived = true; });
        return true;
      },
      hide() {
        if (tunnelShot !== shot || !present()) return false;
        w.tunnelHidden = true;
        w.seen = w.nameWant = false;
        w.el.hidden = w.nm.hidden = true;
        dropBubble(w);
        return true;
      },
      returnGuest(done, wait = .05) {
        if (tunnelShot !== shot || !present()) return false;
        delete w.tunnelHidden;
        w.el.hidden = w.nm.hidden = false;
        Object.assign(w, { leaving: false, wait, pace: lotr ? clamp(tunnelWalkTime(shot.route) / 16, .85, 2.9) : 1.65 });
        const back = [[...shot.inside], ...shot.route];
        Object.assign(shot, { returnAt: performance.now(), returnPace: tunnelPace(back), done });
        if (lotr) shot.holdOpenUntil = shot.returnAt + (wait + 1.8) * 1000;
        go(w, back, null);
        playDoor();
        return true;
      },
      restore(completed) {
        if (tunnelShot !== shot) return;
        tunnelShot = null;
        delete w.tunnelCast;
        delete w.tunnelHidden;
        if (walkers.get(w.key) === w && w.seat === seat && !w.out) {
          Object.assign(w, shot.pose, { leaving: false, seen: true, alpha: 1, inCorr: false, sitting: true,
            pos: [seat.u, seat.v + SIT_DV, seat.z + SIT_Z] });
          w.el.classList.add('sit');
          w.el.hidden = w.nm.hidden = false;
          if (!completed && shot.dozing && w.lastMsg === shot.lastMsg) {
            doze(w, true);
            w.dozingSince = shot.dozingSince;
          }
          rowLight(w);
          placeItem(w);
          SB.faceEmote(w.em, w.emName, 1);
        }
        Object.assign(cam, shot.camera);
        breathZoom = cam.z;
        publishCamera();
      }
    });
  }
  function reactionStatus() {
    if(window.worldHall.agents?.status().active)return {ready:false,note:'Special event playing'};
    const guests = availableAudience();
    const busy = reaction && performance.now() < reaction.end;
    const reason = busy ? reaction.label : cataclysmActive() ? 'Cataclysm or repair in progress' : houseOut ? 'Audience leaving' :
      shotsOn() || preshowEvents?.status().event ? 'Wait for the current event or transition' :
      !guests.length ? 'Waiting for awake, seated guests' : '';
    return {ready:!reason,note:reason || guests.length+' available · Wrong row returns to the original seat'};
  }
  function startReaction(kind) {
    const labels = {wave:'Audience wave',phones:'Phone lights',ovation:'Standing ovation',lost:'Wrong row'};
    if (!Object.hasOwn(labels,kind) || !reactionStatus().ready) return;
    const guests = availableAudience();
    const start = performance.now();
    reaction = {kind,label:labels[kind],start,end:start+(kind==='phones'?10500:kind==='lost'?14000:6500)};
    if (kind === 'lost') {
      const w = guests[Math.floor(Math.random()*guests.length)];
      const seat = w.seat;
      const other = rows[rows.indexOf(seat.row)+1] || rows[rows.indexOf(seat.row)-1];
      if (!other) { reaction=null; return; }
      const wrong = {...seat,row:other,z:other.z,v:other.v};
      const home = routeTo(seat), detour = routeTo(wrong);
      const out = home.slice(-2).reverse();
      const path = [...out, ...detour.slice(-2), ...detour.slice(-2).reverse().slice(1), ...home.slice(-2)];
      w.sitting=false;
      w.el.classList.remove('sit');
      rowLight(w);
      w.pos=[...path[0]];
      w.wrongTurn=3;
      go(w,path,null);
      floatAt(w,'Is this my row?', '#ffe2a8',32);
      return;
    }
    for (const w of guests) {
      const delay = kind==='wave' ? w.seat.u*190 : Math.random()*700;
      w.crowdCue={kind,start:start+delay,marked:false};
    }
  }
  function reactionLift(w) {
    const cue=w.crowdCue;
    if(!cue)return 0;
    const t=(performance.now()-cue.start)/1000;
    if(t<0)return 0;
    const length=cue.kind==='wave'?1.35:cue.kind==='phones'?9:5;
    if(t>=length || !w.sitting || w.dozing || w.out || w.leaving || w.reeducating || w.checkPhone){
      w.crowdCue=null;
      return 0;
    }
    if(cue.kind==='phones')return 0;
    if(!cue.marked && cue.kind==='ovation'){
      cue.marked=true;
      if(Math.random()<.24)floatAt(w,'👏','#ffe2a8',30);
    }
    const rise=cue.kind==='wave'?Math.sin(Math.PI*t/length):Math.min(1,t*3,(length-t)*3);
    return K*rise*(reducedMotion.matches?5:cue.kind==='wave'?25:18+3*Math.sin(t*11));
  }

  function crowdReact(kind) {
    const now = performance.now();
    if (!REACT_ON || now - reactAt < 4000) return;
    if (kind === 'sing') { singAlong(now); return; }
    reactAt = now;
    const night = dark();   // in the dark: spread out, and only a few marks, dimmer
    const mark = { cinema: '\u{1F64C}', clap: '\u{1F44F}', shock: '\u{1F62E}' }[kind];
    let marks = 0;
    for (const w of walkers.values()) {
      if (!w.sitting || w.dozing || w.out || w.jan || w.usher || w.leaving || !w.seat) continue;
      if (night && Math.random() < 0.45) continue;
      const delay = kind === 'shock' ? (night ? Math.random() * 350 : 0) : (rows.indexOf(w.seat.row) * 110 + Math.random() * 160) * (night ? 2.4 : 1);
      const hop = () => { if (walkers.get(w.key) === w && w.sitting && !w.dozing) w.bounce = 1; };
      setTimeout(() => {
        hop();
        if (mark && marks < (night ? 4 : 14) && walkers.get(w.key) === w && w.sitting && Math.random() < (kind === 'cinema' ? 0.6 : 0.4)) { marks++; const el = floatAt(w, mark, '#ffe2a8', night ? 22 : 30); if (night) el.style.filter = 'brightness(.6)'; }
      }, delay);
      if (kind === 'laugh' || kind === 'clap') setTimeout(hop, delay + 520);   // laughing and clapping go on a little
    }
  }
  // Christmas: a combo of chat's jam emotes starts a short carol in the seats while the house lights are up (pre-show,
  // lights up): the audience bobs on the beat, row against row like a sway, for 8 beats, and notes float up. Audience
  // only: nothing on the screen (the screen's house organ sing-along was removed on purpose, 29 Nov). Once in 90 s.
  if (XMAS) REACTS.push([/^(pepeJAM|JAMSTINY|catJAM|YAM|RaveDoge|Dancer|DankWave)$/, 'sing']);
  let singAt = -1e9;
  function singAlong(now) {
    if (dark() || now - singAt < 90000) return;
    singAt = reactAt = now;
    const NOTES = ['♪', '♫', '\u{1F3B6}', '♪', '\u{1F514}'];
    let marks = 0;
    for (let beat = 0; beat < 8; beat++) {
      setTimeout(() => {
        if (dark()) return;   // the lights went down: the carol stops
        for (const w of walkers.values()) {
          if (!w.sitting || w.dozing || w.out || w.jan || w.usher || w.leaving || !w.seat) continue;
          if (rows.indexOf(w.seat.row) % 2 !== beat % 2) continue;
          w.bounce = 1;
          if (marks < 14 && Math.random() < 0.12) { marks++; floatAt(w, NOTES[(beat + marks) % NOTES.length], '#cfeaff', 26); }
        }
      }, beat * 560);
    }
  }
  SB.on('combo', ({ emote, count }) => {
    if (count < 3 || (count - 3) % 4) return;
    const r = REACTS.find(([re]) => re.test(emote));
    if (r) crowdReact(r[1]);
  });
  window.__crowdReact = crowdReact;   // test hook (otherwise it only fires on real chat combos)

  // ---------- life in the seats (22 Dec 2026; owner: "what else you can add to give more life") ----------
  // Awake guests used to sit frozen until they spoke. Now somebody always does something small: eats, whispers with a
  // neighbor (both lean in), looks round, sits up. Chat moves the house: a wave (shared/core.js) of laughs, claps, shocks
  // and so on gets the reaction a combo gets, nods and sad emotes have their own, any other emote makes the ones who
  // posted it hop together. Whoever names another guest in chat turns to them: neighbors put their heads together,
  // further away some popcorn comes flying. This screen's own, like the other hall life. ?seats=0: none of it.
  const SEATS_ON = q.get('seats') !== '0';
  const calm = (w) => !!w && walkers.get(w.key) === w && w.sitting && !!w.seat && !w.dozing && !w.out && !w.leaving && !w.jan && !w.usher && !w.crew && !w.reeducating;
  const tosses = [];
  let nextGesture = 0, nextToss = 0, nextStir = 0, cheerAt = -1e9;
  const seatLife = window.__seatLife = { gestures: 0, stirs: 0, waves: [], whispers: 0, tosses: 0,
    throwOne() { const p = [...walkers.values()].filter(calm), a = p[0], b = p.at(-1); if (a && a !== b) toss(a, b); return [a?.nick, b?.nick]; } };   // test read-out
  function gesture(w, kind, ms, dir = 1, delay = 0) { w.act = { kind, at: performance.now() + delay, ms, dir }; seatLife.gestures++; }
  // the pose of a gesture, 0 at both ends
  function gesturePose(w) {
    const a = w.act, t = performance.now() - a.at;
    if (t >= a.ms || w.dozing || !w.sitting) { w.act = null; return null; }
    if (t < 0) return null;
    const p = t / a.ms, s = t / 1000, k = Math.min(1, p / 0.18, (1 - p) / 0.18), e = k * k * (3 - 2 * k);
    if (a.kind === 'munch') { const b = Math.sin(s * 16); return { lift: 3 * K * e * Math.max(0, b), tilt: 5 * e, sq: 1 - 0.08 * e * (0.5 + 0.5 * b) }; }
    if (a.kind === 'whisper') return { lift: 0, tilt: a.dir * e * (15 + 2 * Math.sin(s * 7)), sq: 1 };
    if (a.kind === 'nod') { const b = Math.abs(Math.sin(Math.PI * p * 3)); return { lift: -5 * K * b, tilt: 5 * b, sq: 1 - 0.09 * b }; }
    if (a.kind === 'sad') return { lift: -2.5 * K * e, tilt: 8 * e, sq: 1 - 0.07 * e };
    return { lift: 5 * K * Math.sin(Math.PI * p), tilt: 6 * Math.sin(2 * Math.PI * p) * (1 - p), sq: 1 };   // sits up
  }
  const sideOf = (from, to) => Math.sign(P(...to.pos)[0] - P(...from.pos)[0]) || 1;
  function lookAt(w, to, secs) { SB.faceEmote(w.em, w.emName, sideOf(w, to)); w.lookT = Math.max(w.lookT || 0, secs); }
  const nextTo = (a, b) => a.seat.row === b.seat.row && a.seat.block === b.seat.block && Math.abs(a.seat.u - b.seat.u) < 1.7;
  function whisper(a, b, ms = rand(3600, 6500)) {
    for (const [w, to] of [[a, b], [b, a]]) { gesture(w, 'whisper', ms, sideOf(w, to), w === b ? 220 : 0); lookAt(w, to, ms / 1000); }
    seatLife.whispers++;
  }
  function stepSeatLife(now) {
    if (!SEATS_ON) return;
    while (tosses.length && spent(tosses[0], now)) tosses.shift();   // (the hall isn't drawn while the lobby is on air)
    if (now > nextStir) {   // the sleepers: one of them turns over, or jumps half awake and sinks back
      const asleep = [...walkers.values()].filter((w) => w.sitting && w.dozing && w.seat && !w.out && !w.leaving && !w.act);
      nextStir = now + rand(1500, 3500) * clamp(30 / Math.max(1, asleep.length), 0.5, 4);
      const w = asleep[Math.floor(Math.random() * asleep.length)];
      if (w) { w.dozeTo = -(w.dozeTo ?? 1); if (Math.random() < 0.2) w.bounce = 0.6; seatLife.stirs++; }
    }
    if (now < nextGesture) return;
    const pool = [...walkers.values()].filter((w) => calm(w) && !w.act && !(w.bounce > 0) && !(w.lookT > 0) && !preshowEvents?.pose(w));
    // a full house: about two a second with the lights up; in the dark people sit still more
    nextGesture = now + rand(600, 1500) * clamp(22 / Math.max(1, pool.length), 0.35, 3) * (dark() ? 2.2 : 1);
    if (!pool.length) return;
    const w = pool[Math.floor(Math.random() * pool.length)], r = Math.random();
    if (r < 0.4 && w.item && /popcorn|soda|cocoa/.test(w.item.dataset.item || '')) { gesture(w, 'munch', rand(1700, 3000)); return; }
    if (r < 0.78) { const b = pool.find((o) => o !== w && nextTo(w, o)); if (b) { whisper(w, b); return; } }
    if (r < 0.88) { SB.faceEmote(w.em, w.emName, -1); w.lookT = rand(1.2, 2.8); seatLife.gestures++; return; }
    gesture(w, 'shift', 1100);
  }
  // Popcorn thrown from one guest to another: a few kernels in an arc, drawn with the cast (glBuildFast).
  function toss(a, b, back = false) {
    const far = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]);
    const ms = 520 + 65 * far;
    lookAt(a, b, 2.5);
    a.bounce = Math.max(a.bounce, 0.7);
    tosses.push({ a, b, at: performance.now() + 160, ms, turn: rand(0, 6), bits: Array.from({ length: 3 + Math.floor(Math.random() * 3) }, (_, n) => [n * rand(0.02, 0.06), rand(-7, 9), rand(-6, 8), rand(0.75, 1.15)]) });
    seatLife.tosses++;
    setTimeout(() => {
      if (!calm(b)) return;
      b.bounce = 1;
      if (calm(a)) lookAt(b, a, 2.5);
      if (!back && calm(a) && Math.random() < 0.35) setTimeout(() => { if (calm(a) && calm(b)) toss(b, a, true); }, 900);
    }, 160 + ms);
  }
  const spent = (f, now) => now - f.at > f.ms * 1.12;
  function drawTosses(list, now) {
    for (let i = tosses.length - 1; i >= 0; i--) {
      const f = tosses[i], p = (now - f.at) / f.ms;
      if (p >= 1.12 || !f.a.g || !f.b.g) { tosses.splice(i, 1); continue; }
      const pic = glPic('kernel', 12, 12, (c) => { c.fillStyle = '#b98a3e'; for (const [x, y, r] of [[4.4, 4.6, 3.6], [7.8, 4.4, 3.4], [6, 7.8, 3.7]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
        c.fillStyle = '#fff4d2'; for (const [x, y, r] of [[4.4, 4.4, 2.8], [7.7, 4.2, 2.6], [6, 7.4, 2.9]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
      const at = (w) => [w.g.x, w.g.y, w.emH * SIT_SCALE * 0.75];
      const [ax, ay, ah] = at(f.a), [bx, by, bh] = at(f.b);
      for (const [n, [late, dx, dy, size]] of f.bits.entries()) {
        const t = p - late;
        if (t <= 0 || t >= 1) continue;
        const x = ax + (bx - ax) * t, foot = ay + (by - ay) * t, y = foot - ah - (bh - ah) * t - (46 + f.ms * 0.05) * size * 4 * t * (1 - t) + dy;
        const s = glBox(pic, new DOMMatrix(), x - 6 + dx, y - 6, 12 * size, 12 * size, `rotate(${(f.turn + t * 9 + n) * 57}deg)`, 0.5, 0.5, (px, py) => [px, py], { z: 1e5, alpha: 1, foreground: true, bright: 1 - 0.55 * emoFade.level });
        if (!s) continue;
        s.anchor = [...f.a.pos.map((v, k) => v + (f.b.pos[k] - v) * t), x, foot];
        s.loose = true;   // (not a person for the filters' mask)
        list.push({ zi: 1e6, out: [s] });
      }
    }
  }
  // the first guest of the hall whose name is in the message
  function namedIn(m) {
    const me = String(m.nick || '').trim().toLowerCase();
    for (const word of String(m.text || '').toLowerCase().split(/[^a-z0-9_]+/)) if (word.length > 2 && word !== me && walkers.has(word)) return walkers.get(word);
    return null;
  }
  SB.on('msg', (m) => {
    if (!SEATS_ON) return;
    const a = walkers.get(String(m.nick || '').trim().toLowerCase());
    if (!calm(a)) return;
    const b = namedIn(m), now = performance.now();
    if (!calm(b) || a.act?.kind === 'whisper' || b.act?.kind === 'whisper') return;
    if (nextTo(a, b)) { whisper(a, b, 3600); return; }
    lookAt(a, b, 3); lookAt(b, a, 3);
    if (now < nextToss || preshowEvents?.playing?.()) return;
    nextToss = now + (dark() ? rand(25000, 45000) : 5000);   // (seldom during a film)
    toss(a, b);
  });
  // a new sub, a gifted one or a donation: the house applauds, the guest gets some confetti
  SB.on('support', ({ kind, nick, text }) => {
    if (!SEATS_ON) return;
    const w = walkers.get(String(nick || '').trim().toLowerCase());
    const now = performance.now();
    if (now - cheerAt > 5000) { cheerAt = now; reactAt = -1e9; crowdReact('clap'); }   // (a gift bomb can bring dozens at once)
    if (w && !w.out && text?.trim()) { noteMessage(w); pendingSpeech(w, shortTokens(SB.tokenize(text))); }   // (what they wrote with it doesn't come as a chat message)
    if (!w || w.out || w.jan || now - (w.cheerAt ?? -1e9) < 6000) return;
    w.cheerAt = now;
    if (calm(w)) w.bounce = 1;
    floatAt(w, `\u{1F389} ${{ SUBSCRIPTION: 'NEW SUB!', GIFTSUB: 'GIFTED A SUB!', MASSGIFT: 'GIFT BOMB!', DONATION: 'DONATED!' }[kind] || 'THANK YOU!'}`, '#ffd75a', 26);
  });
  SB.on('wave', ({ mood, emote, nicks }) => {
    if (!SEATS_ON) return;
    if (seatLife.waves.push(mood || emote) > 50) seatLife.waves.shift();
    if (['laugh', 'cinema', 'clap', 'shock'].includes(mood)) { crowdReact(mood); return; }
    if (mood === 'jam') { if (XMAS) crowdReact('sing'); return; }
    if (mood === 'nod' || mood === 'sad') {
      for (const w of walkers.values()) if (calm(w) && !w.act) gesture(w, mood, mood === 'nod' ? 1500 : 3200, 1, rows.indexOf(w.seat.row) * 60 + Math.random() * 260);
      return;
    }
    // any other emote: the ones who posted it hop together, their neighbors look
    for (const nick of nicks) {
      const w = walkers.get(nick.trim().toLowerCase());
      if (!calm(w)) continue;
      turnNeighbours(w);
      for (let k = 0; k < 3; k++) setTimeout(() => { if (calm(w)) w.bounce = 1; }, 60 + k * 460);
    }
  });
  // the entrance door swings for anyone whose path goes through it (point index where they wait for it; arrivals set
  // theirs in enterVia; a path that starts in the doorway leaves it to the caller)
  function doorIndex(path) {
    for (let i = 1; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      if ((a[1] < DOOR_V) !== (b[1] < DOOR_V) && a[0] < 2.9 && b[0] < 2.9) return i;
    }
    return null;
  }
  function go(w, path, next) { w.path = path; w.seg = 0; w.t = 0; w.onArrive = next; w.doorAt = doorIndex(path); }
  // leaving: out through the door and up the entrance corridor to its far end, where they fade out (owner, 15 Nov:
  // they vanished at the door). A path that ends outside the door goes on up the corridor.
  function outVia(path) {
    if (!CORRIDOR.length || !path.length || path.at(-1)[1] < DOOR_V) return path;
    const v = path.at(-1)[1];
    return [...path, ...CORRIDOR.map((x) => [...x]).reverse().filter((x) => x[1] > v + 0.05)];
  }
  // a rush: up within two seconds of each other and out at a run
  function hurryOut(w) {
    w.pace = rand(2, 2.7);
    w.rush = true;
    w.wait = w.sitting ? 0 : rand(0, 2);
  }
  function goOut(w, path, next) { go(w, outVia(path), next); w.exiting = true; }
  function hold(w, secs, next) { go(w, [[...w.pos], [...w.pos]], next); w.wait = secs; }
  // from the cross-aisle, up the stair aisle of that block (the right one for the right edge block) to the row's
  // legroom, then along it to u - the same way chatters go to their seats (routeTo)
  function aisleTo(row, block, u) {
    const aisleU = block === 'right' ? 15.15 : 3.475;
    const crossV = L.walk_route.rear_portal_to_cross_aisle.at(-1)[1];
    const legV = row.v - LEG_DV;
    const pts = [[aisleU, crossV, 24]];
    if (!row.flat) for (const [a, b, z] of treads) { const mv = (a + b) / 2; if (mv > legV) break; pts.push([aisleU, mv, z]); }
    pts.push([aisleU, legV, row.z], [u, legV, row.z]);
    return pts;
  }
  // a spot in the legroom beside a seated chatter: on the far side from the aisle (so the chatter leads the way
  // out), or on the aisle side at the end of a block
  function besideU(t) {
    const seat = t.seat;
    const us = seats.filter((s) => s.row === seat.row && s.block === seat.block).map((s) => s.u);
    const toAisle = seat.block === 'left' ? 1 : -1;
    const far = seat.u - toAisle * 0.75;
    return far >= Math.min(...us) - 0.2 && far <= Math.max(...us) + 0.2 ? far : seat.u + toAisle * 0.75;
  }
  // a janny starts on the front floor (row B's legroom is that floor), the usher on the cross-aisle
  function visitPath(s, t) {
    const row = t.seat.row, u = besideU(t);
    const crossV = L.walk_route.rear_portal_to_cross_aisle.at(-1)[1];
    if (s.jan && row === rows[0] && s.zone !== 'row' && s.pos[1] < crossV - 0.5) {
      const to = [u, row.v - LEG_DV, row.z];   // round the cart when it lies between them
      return [...laneTo(s.pos, to, row.z), to];
    }
    const pre = s.jan ? [[...s.pos], ...janToJ(s)] : [[...s.pos]];
    return [...pre, ...aisleTo(row, t.seat.block, u)];
  }
  // (on screen duty they stay at the screen: the usher shushes instead; a mod's ban escort still takes them)
  const freeJanny = (j, eventActor = false) => (eventActor || !j.labCast) && !j.leaving && !j.task && !j.queued && !j.pushing &&
    j.spot != null && j.seen && !dutyActive();
  function nearestJanny(t) {
    let best = null, bd = Infinity;
    for (const j of jannies.values()) {
      if (!freeJanny(j)) continue;
      const d = Math.hypot(j.pos[0] - t.pos[0], j.pos[1] - t.pos[1]);
      if (d < bd) { bd = d; best = j; }
    }
    return best;
  }
  function faceToward(s, t) { SB.faceEmote(s.em, s.emName, P(...t.pos)[0] - P(...s.pos)[0]); }
  // back to the spot it left, mopping again for a bit
  function janBack(j) { j.task = null; if (!j.leaving) j.mopUntil = performance.now() + rand(6, 12) * 1000; }

  // ---------- dozing: quiet chatters nod off; their next message wakes them ----------
  let DOZE = clamp(Number(q.get('doze')) || 600, 10, 7200) * 1000;   // ?doze=<s> for testing
  const ZZ_MAX = 12;   // z's on at most this many sleepers (the rest just nod)
  let zzCount = 0;
  function doze(w, on) {
    if (!!w.dozing === on) return;
    w.dozing = on;
    w.dozingSince = on ? Date.now() : 0;
    SB.sleepEmote(w.em, w.emName, on);   // eyes closed, emote animation stopped (owner, 15 Nov 2026)
    if (on) {
      if (w.phone) { w.phone.classList.remove('on'); w.texting = false; }
      if (zzCount < ZZ_MAX) {
        w.zz = nameLayer.appendChild(h('div', 'zz'));
        w.zz.append(h('span', '', 'z'), h('span', '', 'z'), h('span', '', 'Z'));
        zzCount += 1;
      }
    } else if (w.zz) { w.zz.remove(); w.zz = null; zzCount -= 1; }
  }

  // ---------- phones in the dark: a chatter who keeps talking gets the phone out and a shush ----------
  let CHATTY = clamp(Number(q.get('chatty')) || 3, 2, 20);   // messages within a minute
  // Every chat message of someone already inside counts, tagged or not (only tagged ones become bubbles):
  // quiet in chat = nodding off, busy in chat in the dark = on their phone.
  SB.on('msg', (m) => {
    const w = walkers.get(String(m.nick || '').trim().toLowerCase());
    if (w && !w.jan && !w.usher && !w.out) noteMessage(w);
  });
  function noteMessage(w) {
    const now = performance.now();
    w.lastMsg = now;
    w.dozeAfter = DOZE * rand(0.8, 1.6);
    doze(w, false);
    w.recent = w.recent.filter((t) => now - t < 60000);
    w.recent.push(now);
    if (dark() && w.sitting && !w.texting && w.recent.length >= CHATTY && !(w.shushCool > now)) {
      if (!w.phone) w.phone = w.bod.appendChild(h('div', 'phone'));
      w.phone.classList.add('on');
      w.texting = true;
      w.phoneT = 30;
      placeItem(w);
      requestShush(w);
    }
  }
  // the nearest free janny walks over; with none on duty the usher does it after the current round
  function requestShush(t) {
    if (optionalMovesPaused()) return;
    if (t.shushBy && walkers.get(t.shushBy.key) === t.shushBy) return;
    t.shushBy = null;
    const j = nearestJanny(t);
    if (j) shush(j, t);
    else if (usher && !usher.leaving && !usher.queued) { usher.queued = t; t.shushBy = usher; }
  }
  function returnFromVisit(w, outbound) {
    if (w.usher) w.task = 'patrol-back';
    go(w, [...outbound].reverse(), w.jan ? janBack : usherNext);
  }
  function shush(s, t) {
    s.task = 'shush';
    s.mopUntil = 0;
    s.sweep = null;
    t.shushBy = s;
    const there = visitPath(s, t);
    go(s, there, (x) => {
      if (walkers.get(t.key) === t && t.sitting && !t.out) {
        faceToward(x, t);
        floatAt(t, '🤫 shh!', '#ffd27a');
        if (t.phone) t.phone.classList.remove('on');
        t.texting = false;
        t.phoneT = rand(60, 120);
        t.shushCool = performance.now() + 120000;
        if (x.usher) x.spot = { w: t, until: performance.now() + 2500 };
      }
      t.shushBy = null;
      hold(x, 2, (y) => returnFromVisit(y, there));
    });
  }

  // ---------- bans / mutes: a janny walks them out ----------
  // The mod who did it comes over if they're on duty (or is called in through the entrance if there's a free
  // spot), else the nearest janny; with no janny at all the chatter gets up and leaves alone.
  const modActs = new Map();   // target (lower case) -> { kind, by }: shared/core.js sends it just before 'purge'
  SB.on('modAction', (a) => {
    if (modActs.size > 50) modActs.delete(modActs.keys().next().value);
    modActs.set(String(a.nick || '').toLowerCase(), a);
  });
  function onPurge(nick) {
    const key = String(nick).trim().toLowerCase();
    const info = modActs.get(key);
    modActs.delete(key);
    forgetSnapshotMember(key);
    for (let i = arrivals.length - 1; i >= 0; i--) if (arrivals[i].nick.toLowerCase() === key) arrivals.splice(i, 1);
    stopForRemovedActor(walkers.get(key));
    const w = walkers.get(key);
    if (w?.out) { for (let i = arrivals.length - 1; i >= 0; i--) if (arrivals[i].nick.toLowerCase() === key) arrivals.splice(i, 1); return; }
    if (!L || !w || !w.sitting || w.jan || w.usher) { removeNick(key); return; }
    escort(w, info);
  }
  function escort(t, info) {
    goingOut(t, info?.kind === 'MUTE' ? '🔇 muted' : '🚫 banned');
    const by = String(info?.by || '').toLowerCase();
    let j = by && jannies.get(by);
    if (!j || !freeJanny(j)) j = nearestJanny(t);
    if (j) { escortWalk(j, t); return; }
    if (by && !jannies.has(by)) {
      // the mod came in as a chatter first: that figure goes (as in onModMessage), else the janny replaced it in
      // `walkers` and it stayed frozen in its seat for good, seat taken, drawn through the rows (QA 05 Nov)
      const seated = walkers.get(by);
      if (seated === t) { standUp(t); return; }   // banned / muted themselves: they just walk out
      if (seated && seated !== t && !seated.jan && jannies.size < JAN_U.length) removeWalker(seated);   // (only if one can come)
      const called = addJanny({ nick: String(info.by).slice(0, 25) });
      if (called) { called.queued = (x) => escortWalk(x, t); called.escortT = t; return; }
    }
    standUp(t);
  }
  function escortWalk(j, t) {
    j.task = 'escort';
    j.escortT = t;   // if this janny is removed on the way, t leaves alone (removeWalker)
    j.mopUntil = 0;
    if (walkers.get(t.key) !== t || !t.sitting) { j.task = null; if (j.spot == null) janNext(j); else janBack(j); return; }
    const there = visitPath(j, t);
    go(j, there, (x) => {
      if (walkers.get(t.key) !== t || !t.sitting) { go(x, [...there].reverse(), janBack); return; }
      faceToward(x, t);
      floatAt(x, '👉 out', '#7ff7f0');
      hold(x, 1.2, (y) => leadOut(y, t, (a) => { a.task = null; janNext(a); }));   // then back in to mop
    });
  }
  // the chatter gets up and walks out; s follows them through the entrance, comes back in, then done(s)
  function leadOut(s, t, done) {
    if (walkers.get(s.key) !== s) return;
    if (walkers.get(t.key) !== t || !t.sitting || !t.out) { done(s); return; }
    const exit = standUp(t);
    // behind the chatter in the walker order, so it waits for them instead of walking through them
    walkers.delete(s.key);
    walkers.set(s.key, s);
    const closer = Math.abs(s.pos[0] - exit[1][0]) < Math.abs(exit[0][0] - exit[1][0]);   // already on the aisle side
    go(s, [[...s.pos], ...(closer ? exit.slice(1) : exit)], (z) => {
      z.spot = null;
      go(z, L.walk_route.rear_portal_to_cross_aisle.map((p) => [...p]), done);
      if (door) waitForEntrance(z);
    });
  }
  // stops whatever they're doing to be led out (bans, mutes, the usher's kicks)
  function goingOut(t, text) {
    t.out = true;
    doze(t, false);
    dropBubble(t);
    t.pending.length = 0;
    if (t.phone) t.phone.classList.remove('on');
    t.texting = false;
    floatAt(t, text, '#ff6b6b');
  }
  // The way out for good (owner 15 Nov 2026): the middle block splits at its centre - the left half goes down the left
  // stair aisle as before, the right half down the right stairs and along the cross-aisle to the exit - instead of the
  // whole middle block filing out down the left aisle. Coming in is unchanged (the middle block uses the left aisle).
  let mainMid = null;
  function exitRoute(seat) {
    if (seat.block === 'main') {
      if (mainMid == null) { const us = seats.filter((s) => s.block === 'main').map((s) => s.u); mainMid = (Math.min(...us) + Math.max(...us)) / 2; }
      if (seat.u > mainMid + 0.01) return routeTo({ ...seat, block: 'right' }).reverse();
    }
    return routeTo(seat).reverse();
  }
  // gets up and walks out (the way they came in, but see exitRoute)
  function standUp(t) {
    const seat = t.seat;
    t.sitting = false;
    t.el.classList.remove('sit');
    rowLight(t);
    t.lookT = 0;
    t.pos = [seat.u, seat.v - LEG_DV, seat.z];
    placeItem(t);
    const exit = exitRoute(seat);
    goOut(t, exit, removeWalker);
    return exit;
  }

  function markHeld(w) {
    if (w.passCard) return;
    const s = w.seat, z = s.z + BACK_Z + 1;
    const [x, y] = P(s.u, s.v + BACK_DV, z);
    const card = h('span', 'seat-pass', 'HELD');
    card.style.left = x + 'px';
    card.style.top = y + 'px';
    card.style.zIndex = String(depthZ(s.u, s.v + BACK_DV, z) + 2);
    card.setAttribute('aria-hidden','true');
    w.passCard = world.appendChild(card);
  }

  function returnFromPass(w) {
    w.passStage = 'returning';
    w.leaving = w.exiting = false;
    w.el.hidden = w.nm.hidden = false;
    w.wait = 0;
    w.alpha = 0;
    w.lastMsg = performance.now();
    if (director.follow?.w === w) director.follow.endAt = 0;
    go(w, routeTo(w.seat), null);
    enterVia(w, w.path);
  }

  function waitOutside(w) {
    if (houseOut) { removeWalker(w); return; }
    if (!w.passWanted && !optionalMovesPaused()) { returnFromPass(w); return; }
    w.passStage = 'outside';
    w.leaving = true;
    w.sitting = w.seen = w.nameWant = false;
    w.alpha = 0;
    w.el.hidden = w.nm.hidden = true;
    w.el.classList.remove('sit');
    w.pending.length = 0;
    dropBubble(w);
    if (director.follow?.w === w) {
      if (director.follow.manual) director.follow.endAt = 0;
      else endFollow();
    }
    rowLight(w);
    markHeld(w);
  }

  function stepOut(w) {
    if (optionalMovesPaused() || !w.sitting || w.out || w.leaving || w.reeducating || w.pendingSeat ||
        w.pendingReeducation || w.pendingReeduMove || w.reeduOpen || hall.snacker === w || houseOut) return;
    w.passStage = 'leaving';
    if (director.follow?.w === w && director.follow.manual) director.follow.endAt = 0;
    w.leaving = true;
    doze(w, false);
    dropBubble(w);
    w.pending.length = 0;
    if (w.phone) w.phone.classList.remove('on');
    w.texting = false;
    markHeld(w);
    standUp(w);
    w.onArrive = waitOutside;
  }

  function applyPass(w, away) {
    w.passWanted = away;
    if (optionalMovesPaused()) return;
    if (!away && w.passStage === 'outside') returnFromPass(w);
    else if (away && !w.passStage) stepOut(w);
  }

  function closeReentryPasses() {
    for (const w of walkers.values()) {
      w.passWanted = false;
      if (w.passStage === 'outside') { removeWalker(w); continue; }
      if (!w.passStage) continue;
      w.passCard?.remove();
      w.passCard = null;
      if (w.passStage === 'returning') {
        w.leaving = true;
        w.wait = 0;
        goOut(w, [[...w.pos], ...w.path.slice(0, w.seg + 1).reverse()], removeWalker);
      } else w.onArrive = removeWalker;
      w.passStage = null;
    }
  }

  // Someone seated moves to another seat (the panel's "Yee to the front", owner 11 Nov 2026; the room picks the seat):
  // up, down the stair aisle to the cross-aisle, along to the new row and in. They sit down on arrival like anyone.
  // MovieCritic is only on this screen: his seat belongs to whoever the room gives it to
  function clearExtra(seat) {
    const extra = seat?.taken && [...walkers.values()].find((o) => o.seat === seat && o.labExtra);
    if (extra && !isSpecialActor(extra)) removeWalker(extra);
  }
  function moveSeat(t, seat) {
    if (!t.labExtra) clearExtra(seat);
    if (optionalMovesPaused() || !t.sitting || !t.seat || !seat || seat.taken ||
        t.leaving || t.out || t.reeducating || hall.snacker === t) return false;
    const old = t.seat, n0 = L.walk_route.rear_portal_to_cross_aisle.length;
    if (t.dozing) doze(t, false);
    old.taken = false;
    seat.taken = true;
    t.seat = seat;
    t.sitting = false;
    t.el.classList.remove('sit');
    rowLight(t);
    t.lookT = 0;
    t.pos = [old.u, old.v - LEG_DV, old.z];
    placeItem(t);
    const out = routeTo(old).reverse(), back = routeTo(seat);
    go(t, [...out.slice(0, out.length - n0 + 1), ...back.slice(n0)], null);
    t.nameT = 4;
    return true;
  }

  function syncRoomSeat(w, id) {
    if (w.roomSeat === id) return;
    w.roomSeat = id;
    w.pendingSeat = w.fallbackSeat = null;
    const seat = seatById(id);
    if (seat && seat !== w.seat && !w.out && (!w.leaving || w.passStage)) {
      if (w.passStage || w.reeducating || isSpecialActor(w) || !moveSeat(w, seat)) w.pendingSeat = seat;
    }
  }

  // ---------- show over: everyone stands up and heads out ----------
  // One guest after another gets up and walks out the way they came in (so the aisles fill like a real crowd, not
  // all at once); anyone still walking in leaves once seated. New arrivals wait outside until the next Seating or a
  // reset. Staff are left alone: the usher leaves with the lights, the jannies clock off as usual.
  let houseOut = false;
  let nextLeaver = 0;
  // ---------- hall life (queue 64: A14 snack run, A15 latecomers, A16 aisle vendor, A17 clean-up crew, A18 conductor) ----------
  // Only things an audience or the staff would do. All of it is this screen's own (not shared through the room).
  // A14: during a dark phase, a selected seated chatter gets up, goes out through the tunnel and comes back
  //      to their seat with popcorn. A15: whoever arrives in the dark ducks to their seat and says sorry in their row
  //      (spawn, step). A16: during seating, with at least 8 seated, the director can send a vendor down the cross-aisle.
  // A17: once "Everyone leaves" has emptied the hall, two mop penguins sweep the rows and the litter goes as they
  //      pass. A18: when the film starts, the conductor looks in from the entrance and gives the signal; a DinkDonk
  //      combo during the film sends the conductor hurrying across the cross-aisle. ?hall=0: none of it.
  const HALL_ON = q.get('hall') !== '0';
  const crewSet = new Set();
  function crewCount() { let n = 0; for (const w of crewSet) { if (walkers.get(w.key) === w) n++; else crewSet.delete(w); } return n; }
  const hall = { snacker: null, cleaning: false, lastPhase: null, conductorAt: 0, checkT: 0 };
  const crewDone = (w) => { crewSet.delete(w); removeWalker(w); };
  function crewOut(w) {
    const portal = L.walk_route.rear_portal_to_cross_aisle.map((x) => [...x]).reverse();
    goOut(w, [[...w.pos], ...portal], crewDone);
  }
  // staff figure: never sits (leaving), no name, comes in through the entrance like everyone
  function crewWalker(id, emote, { mop = false, cap = false, pace = 1 } = {}) {
    if (walkers.has(`#${id}`) || !L) return null;
    const portal = L.walk_route.rear_portal_to_cross_aisle;
    let w;
    if (mop) {
      const el = h('div', 'w jan');
      const sh = el.appendChild(h('div', 'sh'));
      const bod = el.appendChild(h('div', 'bod'));
      const emH = EH * 52 / 50, emW = Math.round(emH * 144 / 128);
      const em = bod.appendChild(h('img', 'em'));
      em.alt = '';
      em.src = JAN_IMG;
      Object.assign(em.style, { height: `${emH}px`, width: `${emW}px`, left: `${-emW / 2}px` });
      Object.assign(sh.style, { width: '30px', left: '-15px' });
      const nm = nameLayer.appendChild(h('div', 'nm', ''));
      nm.style.display = 'none';
      world.append(el);
      w = { el, sh, bod, em, emName: 'cpMOP', nm, bounce: 0, emW, emH, seat: null, sitting: false, pending: [], bub: null, bubT: 0, alpha: 0,
        phase: rand(0, 6.28), nameT: 0, lookT: 0, seen: false, item: null, phone: null, phoneT: 0, hideLocal: 0, lastMsg: performance.now(), recent: [] };
    } else {
      w = makeWalker({ nick: id, emote, color: '#fff' });
      w.nm.style.display = 'none';
      w.phone?.remove();
      w.phone = null;
      if (cap) { w.item?.remove(); w.item = null; w.cap = w.bod.appendChild(itemEl(usherCap())); placeItem(w); }
    }
    w.key = `#${id}`;
    w.nick = id;
    w.crew = true;
    w.leaving = true;
    w.pace = pace;
    w.dozeAfter = Infinity;
    go(w, portal.map((x) => [...x]), null);
    enterVia(w, w.path);
    walkers.set(w.key, w);
    crewSet.add(w);
    return w;
  }
  function snackRun(t) {
    if (optionalMovesPaused()) return;
    const seat = t.seat;
    hall.snacker = t;
    t.sitting = false;
    t.el.classList.remove('sit');
    rowLight(t);
    t.lookT = 0;
    t.pos = [seat.u, seat.v - LEG_DV, seat.z];
    placeItem(t);
    t.leaving = true;
    // out as far as the tunnel (four points short of the door), a short wait out of sight, and back the same way
    const out = quakeHall.blocked ? routeTo(seat).reverse() : routeTo(seat).reverse().slice(0, -4);   // (out by the emergency exit: all the way, they fade there)
    let returning = false, holding = null;
    function back(path, popcorn) {
      returning = true;
      t.leaving = false;
      t.snackBack = popcorn;
      t.wait = 0;
      go(t, path, null);
    }
    go(t, out, x => {
      hold(x, rand(5, 10), () => back(out.slice().reverse(), true));
      holding = x.path;
    });
    return {
      state() {
        if (walkers.get(t.key) !== t || t.seat !== seat || t.out) return 'interrupted';
        if (t.sitting) return 'complete';
        if (!returning && t.path !== out && t.path !== holding) return 'interrupted';
        return 'playing';
      },
      cancel() {
        t.snackBack = false;
        if (returning || walkers.get(t.key) !== t || t.seat !== seat || t.out || t.sitting) return;
        if (t.path === out) back([[...t.pos], ...out.slice(0, t.seg + 1).reverse()], false);
        else if (holding && t.path === holding) back(out.slice().reverse(), false);
      }
    };
  }
  // the vendor's tray: three colas and two popcorn buckets, held at chest height (owner, 28 Nov 2026)
  const VENDOR_TRAY = '<svg viewBox="-30 -26 60 32" width="60" height="32" aria-hidden="true">' +
    '<path d="M-27 0H27L24 5H-24Z" fill="#6b4a2e" stroke="#2c1d12" stroke-width="1.2"/>' +
    '<rect x="-27" y="-2" width="54" height="3" rx="1" fill="#8d6640"/>' +
    [-17, 0, 17].map((x) => `<g class="cola" transform="translate(${x} 0)"><path d="M-4 -1L-5 -15H5L4 -1Z" fill="#1f63c9" stroke="#0d2a5c" stroke-width=".8"/>` +
      '<rect x="-5" y="-10" width="10" height="3" fill="#f4f1ea"/><ellipse cy="-15" rx="5.4" ry="1.6" fill="#f4f1ea" stroke="#0d2a5c" stroke-width=".6"/>' +
      '<path d="M1 -15L3 -22" stroke="#f7d23c" stroke-width="1.4" stroke-linecap="round"/></g>').join('') +
    [-8.5, 8.5].map((x) => `<g class="corn" transform="translate(${x} 0)"><path d="M-5 -1L-6.5 -14H6.5L5 -1Z" fill="#f4f1ea" stroke="#6a1a1a" stroke-width=".8"/>` +
      '<path d="M-3.4 -1L-4.3 -14M0 -1V-14M3.4 -1L4.3 -14" stroke="#d8262c" stroke-width="1.6"/>' +
      '<path d="M-7 -14Q-6 -20 -2 -18Q0 -22 3 -18Q7 -20 7 -14Z" fill="#ffe58a" stroke="#c99a2e" stroke-width=".7"/></g>').join('') +
    '</svg>';
  function sendVendor() {
    if (optionalMovesPaused()) return;
    const emote = SB.emotes?.names?.has('FLIPMYBURGER') ? 'FLIPMYBURGER' : Cinema.defaultEmote('roxy-clerk2');
    const w = crewWalker('vendor', emote, { pace: 0.8 });
    if (!w) return;
    if (w.bod) {
      w.item?.remove(); w.item = null;   // the tray is all they carry
      const tray = document.createElement('span');
      tray.className = 'vendor-tray';
      tray.innerHTML = VENDOR_TRAY;
      // about the emote's width, held low so the face (and the cap) stays visible
      const tw = Math.max(46, (w.emW || EH) * 1.12), th = tw * 32 / 60;
      tray.style.cssText = `position:absolute;left:${(7 - tw / 2).toFixed(1)}px;top:${(6 - th).toFixed(1)}px;width:${tw.toFixed(1)}px;height:${th.toFixed(1)}px;pointer-events:none;z-index:4`;
      tray.firstElementChild.setAttribute('width', '100%'); tray.firstElementChild.setAttribute('height', '100%');
      audItems?.vendor(tray.firstElementChild);
      w.bod.append(tray);
    }
    const entry = w.path;
    const timers = [];
    const cross = L.walk_route.rear_portal_to_cross_aisle.at(-1);
    // Keep the entire tray on the screen side of the cross aisle. Both
    // turns use the empty gap between blocks, never a wheelchair bay.
    const near = [cross[0],cross[1]-.46,24], far = [15.0,near[1],24];
    w.onArrive = (x) => {
      floatAt(x, 'popcorn! soda!', '#ffd84a', 28);
      const front = [...walkers.values()].filter((g) => g.sitting && !g.dozing && !g.crew && g.seat && rows.indexOf(g.seat.row) <= 1);
      // Sell to people the camera can see. Tie each receipt to a
      // single item leaving the tray, including on an interrupted walk.
      const sold = new Set();
      for (let i=0; i<3; i++) timers.push(setTimeout(() => {
        if (walkers.get(w.key)!==w || w.exiting) return;
        const [sx,sy]=P(...w.pos);
        const distance = g => { const [x,y]=P(...g.pos); return Math.hypot(x-sx,y-sy); };
        const g=front.filter(g=>walkers.get(g.key)===g && g.sitting && !sold.has(g)).sort((a,b)=>distance(a)-distance(b))[0];
        if (!g || distance(g)>300) return;
        sold.add(g);
        const [gx,gy]=P(...g.pos), item=i%2?'🥤':'🍿';
        w.bod.querySelector(i%2?'.vendor-tray .cola':'.vendor-tray .corn')?.remove();
        const hand=nameLayer.appendChild(h('div','fl',item));
        hand.style.fontSize='26px';
        const at=(x,y)=>`translate(${x}px,${y}px) translate(-50%,-100%)`;
        const sale=hand.animate([{transform:at(sx+7,sy-10)},{transform:at((gx+sx)/2,Math.min(gy,sy)-96)},{transform:at(gx,gy-g.emH)}],{duration:1250,easing:'ease-in-out'});
        sale.onfinish=()=>{
          hand.remove();
          if (walkers.get(w.key)!==w || w.exiting || walkers.get(g.key)!==g || !g.sitting) return;
          g.bounce=1; floatAt(g,'+1 '+item,'#ffe2a8',22);
        };
        w.sale=hand;
      }, 3200+i*3600));
      go(x, [[...x.pos], near, far], (y) => { floatAt(y, 'last call!', '#ffd84a', 28); go(y, [[...y.pos], near, [...cross]], crewOut); });
    };
    return {
      state: () => walkers.get(w.key) === w ? 'playing' : 'complete',
      cancel() {
        timers.forEach(clearTimeout);
        w.sale?.remove();
        if (walkers.get(w.key) !== w || w.exiting) return;
        w.wait = 0;
        if (w.path === entry) goOut(w, [[...w.pos], ...entry.slice(0, w.seg + 1).reverse()], crewDone);
        else go(w, [[...w.pos], [...cross]], crewOut);
      }
    };
  }
  function startHallEvent(kind, probe = false) {
    if (optionalMovesPaused()) return;
    if (!HALL_ON || !L || houseOut || hall.snacker || walkers.has('#vendor')) return null;
    const seated = [...walkers.values()].filter(w => w.sitting && w.seat && !w.crew && !w.jan && !w.usher && !w.out && !w.leaving);
    if (kind === 'aisle-vendor') return show.phase === 'seating' && seated.length >= 8 && (probe || sendVendor());
    if (kind !== 'popcorn-run' || !dark()) return null;
    const cast = seated.filter(w => !w.dozing && !w.texting && !w.reeducating && !w.pendingSeat && director.follow?.w !== w);
    // Prefer a short walk out of a row over crossing a dozen occupied seats.
    const edge = cast.filter(w => Math.abs(w.seat.u - (w.seat.block === 'right' ? 15.15 : 3.475)) < 2.4);
    const pool = edge.length ? edge : cast;
    return pool.length && (probe || snackRun(pool[Math.floor(Math.random() * pool.length)]));
  }
  function sendConductor(hurry) {
    if (optionalMovesPaused()) return;
    const w = crewWalker('conductor', SB.emotes?.names?.has('DinkDonk') ? 'DinkDonk' : Cinema.defaultEmote('roxy-usher'), { cap: true, pace: hurry ? 1.7 : 1 });
    if (!w) return;
    const cross = L.walk_route.rear_portal_to_cross_aisle.at(-1);
    w.onArrive = hurry
      ? (x) => { floatAt(x, 'DINK DONK!', '#ffe27a'); go(x, [[...x.pos], [15.0, cross[1], 24], [...cross]], crewOut); }
      : (x) => { x.bounce = 1; floatAt(x, '\u{1F3AC} roll it!', '#ffe27a'); hold(x, 2.5, crewOut); };
  }
  // a clean floor: the litter clock starts again at the next 60% full house (a shared room keeps the clock)
  function floorSwept() {
    if (!inRoom()) show.fullAt = 0;
    else if (Cinema.room.lead) tellRoom('swept', undefined, undefined, { screen: Cinema.room.id });
  }
  let cleanupGeneration = 0;
  function startCleanup() {
    const generation = ++cleanupGeneration;
    hall.cleaning = true;
    hall.cleanAt = performance.now();
    const cross = L.walk_route.rear_portal_to_cross_aisle.at(-1);
    [0, 1].forEach((k) => setTimeout(() => {
      if (generation !== cleanupGeneration) return;
      const w = crewWalker(`mop${k}`, null, { mop: true });
      if (!w) return;
      w.mopping = true;
      w.onArrive = (x) => {
        const pts = [[...x.pos]];
        rows.forEach((row, i) => { if (i % 2 !== k) return; const seg = aisleTo(row, 'main', 14.1); pts.push(...seg, ...seg.slice(0, -1).reverse()); });
        pts.push([...cross]);
        go(x, pts, (y) => {
          // whatever is left (on the steps, in the side blocks) goes with the last pass
          if (![...crewSet].some((o) => o !== y && o.mopping)) { for (const el of litterEls) { el.swept = true; el.style.opacity = '0'; } hall.cleaning = false; floorSwept(); }
          y.mopping = false;
          crewOut(y);
        });
      };
    }, k * 2500));
  }
  // Leave one pair in the legroom of a vacated seat on the crew's actual sweep route.
  // Keep the same prop on the cleaner's hand from pickup to the exit.
  let lostProperty = null;
  function clearLostProperty() {
    lostProperty?.el.remove();
    lostProperty = null;
  }
  function leaveGlasses(seat) {
    if (!HALL_ON || lostProperty || !seat || seat.block !== 'main' || dark()) return;
    const v = seat.v - LEG_DV;
    const [x, y] = P(seat.u, v, seat.z);
    const el = h('div', 'lost-glasses');
    Object.assign(el.style, { left: (x - 16) + 'px', top: (y - 7) + 'px', transform: 'rotate(-12deg)',
      zIndex: String(layers ? depthZ(seat.u, v, seat.z) : Math.round((seat.u + v) * 100) + 5) });
    world.append(el);
    lostProperty = { el, u: seat.u, v, row: seat.row, collected: false };
  }
  function collectGlasses(w) {
    const item = lostProperty;
    if (!item || item.collected || Math.abs(w.pos[0] - item.u) > .48 ||
        Math.abs(w.pos[1] - item.v) > .32 || Math.abs(w.pos[2] - item.row.z) > 2) return;
    item.collected = true;
    item.el.removeAttribute('style');
    item.el.classList.add('in-hand');
    item.el.append(h('span', 'lost-tag', 'ROW ' + item.row.name));
    w.bod.append(item.el);
    w.wait = 3;
    floatAt(w, 'Found glasses · row ' + item.row.name, '#ffdeaa', 23);
  }
  function stepHallLife(now) {
    if (!HALL_ON || !L) return;
    if (!houseOut && lostProperty) clearLostProperty();
    // litter goes where a mop passes (every frame: two mops, a few dozen pieces)
    for (const w of crewSet) {
      if (!w.mopping) continue;
      if (lostProperty && !lostProperty.collected) collectGlasses(w);
      if (!litterList) continue;
      for (let i = 0; i < litterEls.length; i++) {
        const el = litterEls[i], pc = litterList[i];
        if (el.swept || !pc) continue;
        if (Math.abs(pc.u - w.pos[0]) < 1.3 && Math.abs(pc.v - w.pos[1]) < 1.1) { el.swept = true; el.style.opacity = '0'; }
      }
    }
    if (now < hall.checkT) return;
    hall.checkT = now + 1000;
    // A14 back in the seat: popcorn
    const t = hall.snacker;
    if (t && (walkers.get(t.key) !== t || t.sitting || t.out)) {
      if (walkers.get(t.key) === t && t.sitting && t.snackBack) { t.snackBack = false; t.bounce = 1; floatAt(t, '\u{1F37F}', '#ffe2a8', 24); }
      hall.snacker = null;
    }
    // A18 the conductor at the start of the film
    if (hall.lastPhase !== null && show.phase === 'film' && hall.lastPhase !== 'film') {
      const generation = cleanupGeneration;
      setTimeout(() => {
        if (generation === cleanupGeneration && show.phase === 'film') sendConductor(false);
      }, 2500);
    }
    hall.lastPhase = show.phase;
    // A17 clean-up once the hall is empty
    // (only once the last crew is out: a mop still walking out kept its key, no new one came in and the clean-up never
    // ended; a crew that went missing ends it too)
    const crew = crewCount();
    if (hall.cleaning && !crew && now - hall.cleanAt > 6000) hall.cleaning = false;
    if (houseOut && !hall.cleaning && !crew && guests() === 0 &&
        ((lostProperty && !lostProperty.collected) || litterEls.some((el) => !el.swept))) startCleanup();
  }
  SB.on('combo', ({ emote, count }) => {
    if (!HALL_ON || emote !== 'DinkDonk' || count < 3 || count % 3 || show.phase !== 'film') return;
    const now = performance.now();
    if (now - hall.conductorAt < 60000) return;
    hall.conductorAt = now;
    sendConductor(true);
  });
  window.__hall = { snackRun, sendVendor, sendConductor, startCleanup, state: hall, crew: () => [...crewSet].map((w) => [w.key, ...w.pos, +(w.heldT || 0).toFixed(1), w.pace || 1]) };   // test hooks

  function stepHouseOut(now) {
    if (optionalMovesPaused() || !houseOut || now < nextLeaver) return;
    const seated = [...walkers.values()].filter((w) => w.sitting && !w.out && !w.jan && !w.usher && !w.leaving);
    if (!seated.length) return;
    const w = seated[Math.floor(Math.random() * seated.length)];
    leaveGlasses(w.seat);
    w.leaving = true;
    doze(w, false);
    w.pending.length = 0;
    if (w.phone) w.phone.classList.remove('on');
    w.texting = false;
    standUp(w);
    nextLeaver = now + rand(350, 900);
  }

  // ---------- the usher: a flashlight patrol while the lights are down ----------
  // Comes in through the entrance a few seconds after the lights go down, walks the cross-aisle and goes up the
  // stair aisles shining along the rows. Whoever talks in the dark gets a visit: the usher walks over, shines the
  // light on them up close, and half the time walks them out through the entrance (kicked).
  // Never blocks anyone (and isn't blocked); leaves when the lights come up.
  let usher = null;
  let usherDue = 0;
  let lastRowGuide = -Infinity;
  // The snack run and vendor have no camera or keep-out in the shared
  // director. Use their actual path, including the corridor return.
  function aisleLead() {
    if (!preshowEvents?.playing()) return null;
    return hall.snacker || walkers.get('#vendor') || walkers.get('#interval-ices');
  }
  function aisleBounds() {
    const w=aisleLead();
    if (!w?.seen || !w.g) return null;
    const {x,y,lift}=w.g;
    return [x-62,y-lift-Math.max(88,w.emH+35),x+62,y+24];
  }
  const guests = () => walkers.size - jannies.size - (usher ? 1 : 0) - crewCount();   // (crew: the hall-life staff below)
  function addUsher(forCheck) {
    const w = makeWalker({ nick: 'usher', emote: Cinema.defaultEmote('roxy-usher'), color: '#fff' });   // the lobby usher's emote
    w.key = '#usher';   // never a chat nick
    w.usher = true;
    w.pace = forCheck ? 1.3 : .7;
    w.nm.style.display = 'none';
    w.item?.remove();
    w.phone?.remove();
    w.item = w.phone = null;
    w.cap = w.bod.appendChild(itemEl(usherCap()));
    placeItem(w);
    const portal = L.walk_route.rear_portal_to_cross_aisle;
    go(w, portal.map((p) => [...p]), usherNext);
    enterVia(w, w.path);
    walkers.set(w.key, w);
    return w;
  }
  function usherNext(w) {
    w.sweep = null;
    if (w.leaving || !dark()) { usherLeave(w); return; }
    const finishedGuide = w.task === 'guide';
    w.task = null;
    // At this waypoint the previous walk has finished. Give a waiting cue one
    // turn before assigning the next visit, even when chat keeps the queue full.
    const checking = preshowEvents?.patrolReady();
    if (checking) return;
    if (!finishedGuide && guideLateGuest(w)) return;
    if (w.queued) {
      const t = w.queued;
      w.queued = null;
      t.shushBy = null;
      if (walkers.get(t.key) === t && t.sitting && !t.out && t.texting) { shush(w, t); return; }
    }
    if (w.spotQ) {
      const t = w.spotQ;
      w.spotQ = null;
      t.spotBy = null;
      if (walkers.get(t.key) === t && t.sitting && !t.out) { spotVisit(w, t); return; }
    }
    w.pace = 0.7;   // a slow patrol
    if (Math.random() < 0.45) {
      // up a stair aisle to a row, shine along it, back down
      const row = rows[1 + Math.floor(Math.random() * (rows.length - 1))];
      const right = Math.random() < 0.3;
      const there = [[...w.pos], ...aisleTo(row, right ? 'right' : 'main', right ? 15.15 : 3.475)];
      w.round = { out: there };
      go(w, there, (x) => {
        x.sweep = right ? { row, u0: 16.0, u1: 17.0, t0: performance.now() } : { row, u0: 4.5, u1: 14.1, t0: performance.now() };
        hold(x, rand(4, 7), (y) => { y.sweep = null; y.round = null; go(y, [...there].reverse(), usherNext); });
      });
    } else {
      // along the cross-aisle, then a look over the rows ahead
      const crossV = L.walk_route.rear_portal_to_cross_aisle.at(-1)[1];
      const u = rand(3.475, 15.15);
      w.round = { out: null };   // on the cross-aisle the whole time: can head off from wherever it is
      go(w, [[...w.pos], [u, crossV, 24]], (x) => {
        x.sweep = { row: rows[1 + Math.floor(Math.random() * 2)], u0: u - 2.5, u1: u + 2.5, t0: performance.now() };
        hold(x, rand(3, 6), (y) => { y.round = null; usherNext(y); });
      });
    }
  }
  // Meet an arriving guest at the aisle. Their assigned seat and ordinary walk-in route stay theirs.
  function guideLateGuest(u) {
    const now = performance.now();
    if (!HALL_ON || houseOut || now - lastRowGuide < 55000) return false;
    // Pick a guest still coming through the entrance so the usher can reach the row first.
    const g = [...walkers.values()].find(w => w.late && !w.sorry && !w.guided && !w.sitting && !w.out && !w.leaving &&
      w.seat && !w.pendingSeat && w.seg <= CORRIDOR.length && w.seg < w.path.length - 3);
    if (!g) return false;
    const seat = g.seat, aisleU = seat.block === 'right' ? 15.15 : 3.475;
    const there = [[...u.pos], ...aisleTo(seat.row, seat.block, aisleU).slice(0, -1)];
    g.guided = true;
    lastRowGuide = now;
    u.task = 'guide';
    u.pace = 1.35;
    u.round = {out: there};
    function atRow() {
      const valid = walkers.get(g.key) === g && g.seat === seat && !g.out && !g.leaving &&
        !g.sitting && dark() && !houseOut && !u.leaving && performance.now() - now < 60000;
      if (!valid) {
        u.guideSeat = null;
        u.guideGuest = null;
        u.round = null;
        returnFromVisit(u, there);
        return;
      }
      // Only point once the arrival is in sight of this row. Keep the beam below seated faces.
      if (!u.guideSeat && Math.abs(g.pos[0] - aisleU) < 1.2 && Math.abs(g.pos[1] - seat.v) < 2.5) {
        u.guideSeat = seat;
        u.guideGuest = g;
        g.nameT = 4;
        floatAt(u, 'This way · row ' + seat.row.name, '#ffe3a9', 23);
      }
      hold(u, .4, atRow);
    }
    go(u, there, atRow);
    return true;
  }
  // a talker needs a visit: break off the look round, back to the cross-aisle the way it came, and go
  function usherRecall(u) {
    const r = u.round;
    if (!r) return;   // coming in, heading back already, or busy: the visit waits for usherNext
    u.guideSeat = null;
    u.guideGuest = null;
    u.round = null;
    u.sweep = null;
    u.wait = 0;
    const walked = r.out && u.path === r.out ? r.out.slice(0, u.seg + 1) : r.out || [];
    go(u, [[...u.pos], ...[...walked].reverse()], usherNext);
  }
  function usherLeave(w) {
    w.guideSeat = null;
    w.guideGuest = null;
    w.leaving = true;
    w.round = null;
    w.sweep = null;
    w.spot = null;
    if (w.queued) { w.queued.shushBy = null; w.queued = null; }
    if (w.spotQ) { w.spotQ.spotBy = null; w.spotQ = null; }
    goOut(w, [[...w.pos], ...[...L.walk_route.rear_portal_to_cross_aisle].reverse().map((p) => [...p])], removeWalker);
  }
  function stepUsher(now) {
    if (!L) return;
    if (dark()) {
      if (!usher) {
        const forCheck = show.phase === 'dim' && preshowEvents?.wantsPhoneCheck();
        if (!usherDue || (forCheck && usherDue > now + 450)) {
          usherDue = now + (forCheck ? 450 : 4000);

        }
        if (now >= usherDue) { usherDue = 0; usher = addUsher(forCheck); }
      }
    } else {
      usherDue = 0;
      if (usher) usher.leaving = true;   // finishes this round, then goes (usherNext)
    }
  }
  let KICK = q.has('kick') ? clamp(Number(q.get('kick')) || 0, 0, 1) : 0.5;   // ?kick=<0-1> for testing
  // someone talked in the dark: the usher breaks off its look round and goes over
  function spotlight(w) {
    const u = usher;
    if (optionalMovesPaused() || !u || u.leaving || !u.seen || !dark() || w.out || w.spotBy || u.spotQ) return;
    u.spotQ = w;   // next in line after a visit, shush or kick in progress
    w.spotBy = u;
    if (u.task === 'guide' || u.task === 'phone-check' || u.task === 'phone-return') return;
    if (!u.task) u.pace = 1;   // on its way back from a round: hurries
    usherRecall(u);
  }
  function spotVisit(s, t) {
    s.task = 'spot';
    s.pace = 1;   // hurries over
    t.spotBy = s;
    const there = visitPath(s, t);
    go(s, there, (x) => {
      t.spotBy = null;
      if (walkers.get(t.key) !== t || !t.sitting || t.out || !dark()) { returnFromVisit(x, there); return; }
      faceToward(x, t);
      x.spot = { w: t, until: performance.now() + 3000 };
      hold(x, 2.5, (y) => {
        // (no kick once the lights are back up or the usher is clocking off)
        if (optionalMovesPaused() || walkers.get(t.key) !== t || !t.sitting || t.out || !dark() || y.leaving || Math.random() >= KICK || (inRoom() && !Cinema.room.lead)) { returnFromVisit(y, there); return; }
        tellRoom('kicked', t, 'kicked');
        // kicked: out through the entrance with the usher behind them
        y.task = 'kick';
        t.outWhy = 'kicked';
        goingOut(t, '🔦 kicked');
        hold(y, 1.2, (z) => leadOut(z, t, usherNext));
      });
    });
  }
  const beam = (() => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'beam');
    svg.setAttribute('viewBox', '0 0 1920 1080');
    svg.innerHTML = '<defs><linearGradient id="beam-g" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff1c8" stop-opacity=".5"/>' +
      '<stop offset="1" stop-color="#fff1c8" stop-opacity=".1"/></linearGradient><radialGradient id="beam-s"><stop offset="0" stop-color="#fff4d6" stop-opacity=".45"/>' +
      '<stop offset="1" stop-color="#fff4d6" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="check-pool"><stop stop-color="#fffdea" stop-opacity=".95"/><stop offset=".32" stop-color="#ffe2a5" stop-opacity=".68"/><stop offset="1" stop-color="#ffe3ad" stop-opacity="0"/></radialGradient></defs>' +
      '<polygon fill="url(#beam-g)"/><ellipse fill="url(#beam-s)"/><circle r="2.5" fill="#fffbe8"/>';
    nameLayer.prepend(svg);
    return { svg, g: svg.querySelector('linearGradient'), poly: svg.querySelector('polygon'), spot: svg.querySelector('ellipse'),
      lens: svg.querySelector('circle'), shown: false, key: '' };
  })();
  function phonePoint(guest) {
    const [x,y] = P(...guest.pos);
    // placeItem's seated hand position also works for a phone about to be lent.
    const left = guest.phone ? parseFloat(guest.phone.style.left) : -guest.emW*.18-3;
    const top = guest.phone ? parseFloat(guest.phone.style.top) : -guest.hideLocal-13;
    return [x+(left+4)*SIT_SCALE,y-guest.lift+(top+5)*SIT_SCALE];
  }
  function updateBeam(now) {
    const w = usher;
    const lowered = w && (w.phoneLowered || w.task === 'phone-return');
    let t = null;
    if (w && w.seen && w.box && dark() && !w.leaving) {
      const s = w.spot && now < w.spot.until && walkers.get(w.spot.w.key) === w.spot.w ? w.spot.w : null;
      if (w.phoneTarget?.phone) {
        t = phonePoint(w.phoneTarget);
      } else if (s) {
        const [sx, sy] = P(...s.pos);
        t = [sx, sy - s.emH * (s.sitting ? SIT_SCALE : 1) * 0.55];
        w.wait = Math.max(w.wait || 0, 0.05);   // stops to shine on them
      } else if (w.guideSeat && w.guideGuest?.seat === w.guideSeat && !w.guideGuest.sitting && !w.guideGuest.out) {
        const seat = w.guideSeat;
        // Walk the light along the legroom one step ahead, then pick out the empty cushion.
        const inRow = w.guideGuest.seg >= w.guideGuest.path.length - 2;
        const fromU = inRow ? w.guideGuest.pos[0] : w.pos[0];
        const remaining = seat.u - fromU;
        t = inRow && Math.abs(remaining) <= 1.3 ? P(seat.u, seat.v + SIT_DV, seat.z + SIT_Z)
          : P(fromU + clamp(remaining, -1.3, 1.3), seat.v - LEG_DV, seat.z);
      } else if (w.sweep) {
        const sw = w.sweep, k = 0.5 - 0.5 * Math.cos((now - sw.t0) / 1000 * 0.9);
        t = P(sw.u0 + (sw.u1 - sw.u0) * k, sw.row.v + SIT_DV, sw.row.z + SIT_Z + 36);
      } else {
        // walking: the light on the floor a little ahead
        const a = w.path[w.seg], b = w.path[w.seg + 1];
        const du = b ? b[0] - a[0] : 0, dv = b ? b[1] - a[1] : 0, n = Math.hypot(du, dv);
        if (n > 0.01) w.fwd = [du / n, dv / n];
        const f = w.fwd || [1, 0];
        const reach = lowered ? .5 : 1.6;
        t = P(w.pos[0] + f[0] * reach, w.pos[1] + f[1] * reach, w.pos[2]);
      }
    }
    if (!t) { if (beam.shown) { beam.svg.style.display = 'none'; beam.shown = false; } return; }
    const [x, y] = P(...w.pos);
    if (s0(w)) SB.faceEmote(w.em, w.emName, t[0] - x);
    const side = Math.sign(t[0] - x) || 1;
    const hx = x + side * w.emW * 0.3, hy = y - w.emH * 0.45;
    const dx = t[0] - hx, dy = t[1] - hy, len = Math.hypot(dx, dy);
    if (len < 6) { beam.svg.style.display = 'none'; beam.shown = false; return; }
    const nx = -dy / len, ny = dx / len, r = clamp(len * 0.12, 14, 34);
    const f1 = (v) => v.toFixed(1);
    const staged = w.task === 'phone-check', aiming = staged && !!w.phoneTarget;
    const key = `${staged},${aiming},${f1(hx)},${f1(hy)},${f1(t[0])},${f1(t[1])}`;
    if (!beam.shown) { beam.svg.style.display = 'block'; beam.shown = true; }
    beam.svg.style.opacity = (w.alpha * (lowered ? .24 : 1)).toFixed(2);
    if (key === beam.key) return;
    beam.key = key;
    if (beam.staged !== staged || beam.aiming !== aiming) {
      beam.staged = staged; beam.aiming = aiming;
      const [source, tip] = beam.g.children;
      source.setAttribute('stop-opacity', aiming ? '.82' : '.5');
      tip.setAttribute('stop-opacity', aiming ? '.32' : '.1');
      beam.spot.setAttribute('fill', aiming ? 'url(#check-pool)' : 'url(#beam-s)');
      beam.lens.setAttribute('r', staged ? '4.5' : '2.5');
      beam.lens.setAttribute('stroke', staged ? '#f5be70' : 'none');
      beam.lens.setAttribute('stroke-width', '2');
    }
    beam.g.setAttribute('x1', f1(hx)); beam.g.setAttribute('y1', f1(hy));
    beam.g.setAttribute('x2', f1(t[0])); beam.g.setAttribute('y2', f1(t[1]));
    beam.poly.setAttribute('points', [[hx + nx * 2, hy + ny * 2], [hx - nx * 2, hy - ny * 2], [t[0] - nx * r, t[1] - ny * r], [t[0] + nx * r, t[1] + ny * r]]
      .map((p) => p.map(f1).join(',')).join(' '));
    Object.entries({ cx: t[0], cy: t[1], rx: r * 1.2, ry: r * 0.8 }).forEach(([k, v]) => beam.spot.setAttribute(k, f1(v)));
    beam.lens.setAttribute('cx', f1(hx)); beam.lens.setAttribute('cy', f1(hy));
  }
  // standing still (a pause or a stop to shine on someone): the usher turns to the light; walking, the step does
  const s0 = (w) => w.wait > 0 || !w.path[w.seg + 1];

  // ---------- speech ----------
  let BUB_SECS = clamp(Number(q.get('bubtime')) || 6, 2, 30);   // seconds a bubble stays (panel: bubtime)
  function say(w, tokens) {
    dropBubble(w);
    const b = h('div', 'bub');
    const who = b.appendChild(h('div', 'bn', w.nameless ? '' : w.nick));
    if (w.nameless) who.style.display = 'none';
    who.style.color = w.nm.style.color;
    if (w.rainbow) { who.textContent = ''; who.append(h('span', 'rbt', w.nick)); }
    SB.renderTokens(b.appendChild(h('div', 'bt')), tokens, 22, 64);
    w.bubCol = w.rainbow ? '#ff5fd2' : (w.nm.style.color || '#9fd0ff');
    b.style.setProperty('--nc', w.bubCol);   // (always: the look can change live)
    b.style.transform = 'translate(-9999px, -9999px)';   // (until placeBubble has put it over the head: it flashed in the corner)
    bubLayer.append(b);
    w.bub = b;
    w.bubChip = false;
    w.bubFresh = true;   // first placement snaps, later moves glide (placeBubble)
    w.bubAge = 0;
    w.bubT = BUB_SECS;
    w.nameT = BUB_SECS;
    if (w.sitting) { w.bounce = 1; turnNeighbours(w); spotlight(w); }
    w.idleT = 0;
    bubOrder.push(w);
    capBubbles();
  }
  function turnNeighbours(speaker) {
    const seat = speaker.seat;
    const row = rows.indexOf(seat.row);
    const sx = P(...speaker.pos)[0];
    for (const w of walkers.values()) {
      if (w === speaker || !w.sitting || w.dozing) continue;
      const other = w.seat;
      const du = Math.abs(other.u - seat.u);
      const beside = other.row === seat.row && other.block === seat.block && du <= 1.6 + 0.01;
      const aheadBehind = Math.abs(rows.indexOf(other.row) - row) === 1 && du < 0.01;
      if (!beside && !aheadBehind) continue;
      SB.faceEmote(w.em, w.emName, Math.sign(sx - P(...w.pos)[0]));
      w.lookT = rand(4, 6);
    }
  }
  // at most 4 bubbles on screen; ones waiting in the tunnel (hidden) don't count until they come out
  function capBubbles() {
    const shown = bubOrder.filter((o) => o.seen);
    // off-view ones (zoomed in, hidden) go first, so the bubble on screen is not dropped for them
    // (a screen shot keeps at most 3, subdued: owner, 20 Dec 2026, queue 101)
    while (shown.length > (shotsActive ? 3 : 4)) { const i = Math.max(0, shown.findIndex((o) => o.bub?.style.visibility === 'hidden')); dropBubble(shown.splice(i, 1)[0]); }
  }
  function dropBubble(w) {
    if (!w.bub) return;
    w.bub.remove();
    w.bub = null;
    w.bubbleMeasured = null;
    if (w.teth) { w.teth.g.remove(); w.teth = null; }
    const i = bubOrder.indexOf(w);
    if (i >= 0) bubOrder.splice(i, 1);
  }
  function inScreen(x, y) {
    if (!screenPoly) return false;
    x = (x - 960) / cam.z + cam.x;
    y = (y - 540) / cam.z + cam.y;
    let inside = false;
    for (let i = 0, j = screenPoly.length - 1; i < screenPoly.length; j = i++) {
      const [xi, yi] = screenPoly[i];
      const [xj, yj] = screenPoly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  // Above the head; below the seat instead when it would cover the film screen. Bubbles placed earlier
  // this frame are avoided: a later one moves past them (up when above the head, down when below).
  // Smooth placement (bubble test, 07 Nov 2026): the bubble follows its speaker (and the camera) 1:1, but its offset
  // from the natural spot over the head eases on a spring, so making room, stacking and the above/below switch glide
  // instead of jumping. Below the seat only after the screen was covered for BUB_HOLD s (and back the same way); a
  // stacked bubble drops back down only once the room below held free for BUB_HOLD s.
  const BUB_HOLD = 0.6;
  const BUB_GLIDE = 0.32;
  function spring(cur, target, vel, smooth, dt) {
    const om = 2 / smooth;
    const k = om * dt;
    const e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
    const ch = cur - target;
    const tmp = (vel + om * ch) * dt;
    return [target + (ch + tmp) * e, (vel - om * tmp) * e];
  }
  function placeBubble(w, placed, dt, guests) {
    const b = w.bub;
    // During a screen shot (T1/T2/T3) the room is drawn by the shot camera (three-shots.js sets DD_AUD.shotProject):
    // place the bubble over the speaker in that view (owner, 20 Dec 2026, queue 101).
    const shot = shotsActive && window.DD_AUD?.shotProject;
    const seated = (w.emH || 0) * (w.sitting ? SIT_SCALE : 1);
    const foot = shot ? shot(w.pos, w.lift || 0) : null, top0 = shot ? shot(w.pos, (w.lift || 0) + seated + 13 * K) : null;
    if (shot && (!foot || !top0)) return;   // (behind the shot camera this frame: leave it where it was)
    const [x, y] = shot ? foot : toScreen(w.bx, w.by);
    const head = shot ? top0[1] : toScreen(w.bx, w.by - w.emH - 13 * K)[1];   // + a walking hop, so the head never pokes into it
    const bw = w.bw;
    const bh = w.bh;
    const left = clamp(x - bw / 2, 8, 1912 - bw);
    const coversScreen = (t) => [[left, t], [left + bw, t], [left, t + bh], [left + bw, t + bh], [left + bw / 2, t]].some(([px, py]) => inScreen(px, py));
    const natural = head - bh - 14;
    const wantBelow = !shot && coversScreen(natural);
    if (w.bubFresh) { w.below = wantBelow; w.flipT = 0; } else if (wantBelow !== w.below) {
      w.flipT += dt;
      if (w.flipT >= BUB_HOLD) { w.below = wantBelow; w.flipT = 0; }
    } else w.flipT = 0;
    const below = w.below;
    const leash = BUB_MODE === 'leash';
    const stat = BUB_MODE === 'static';
    // the leash is measured from the head (bubble above) or the feet (below the seat)
    const anchorY = below ? y + 4 : head + 4;
    const hitAt = (t) => placed.find((r) => left < r.x1 + 6 && left + bw > r.x0 - 6 && t < r.y1 + 6 && t + bh > r.y0 - 6);
    let top = below ? y + 18 : natural;
    let overlap = stat;   // static: always right at the speaker, overlapping
    for (let i = 0; i < 6 && !stat; i++) {
      const hit = hitAt(top);
      if (!hit) break;
      top = below ? hit.y1 + 6 : hit.y0 - bh - 6;
    }
    if (leash && boxDist(x, anchorY, left, top, left + bw, top + bh) > LEASH) {
      // no room within the leash: the oldest full bubble close by (this one included) shrinks to a chip, and meanwhile
      // (or when only chips are left) this one stays at its natural spot and may overlap (the newest on top)
      let oldest = w.bubChip ? null : w;
      for (const r of placed) {
        if (!r.w || r.w.bubChip || boxDist(x, anchorY, r.x0, r.y0, r.x1, r.y1) > LEASH + 40) continue;
        if (!oldest || bubOrder.indexOf(r.w) < bubOrder.indexOf(oldest)) oldest = r.w;
      }
      if (oldest) chipBubble(oldest);
      top = below ? y + 18 : natural;
      overlap = true;
    }
    // hold a stacked spot (further from the speaker) until the closer one stayed free BUB_HOLD s
    let dy = top - natural;
    const away = (d) => (below ? d : -d);   // larger = further from the speaker
    if (overlap || w.bubFresh || below !== w.holdBelow || away(dy) >= away(w.holdDy)) { w.holdDy = dy; w.dropT = 0; } else {
      w.dropT += dt;
      const held = natural + w.holdDy;
      if (w.dropT < BUB_HOLD && !hitAt(held) && held >= 8 && held <= 1072 - bh) dy = w.holdDy; else { w.holdDy = dy; w.dropT = 0; }
    }
    w.holdBelow = below;
    top = clamp(natural + dy, 8, 1072 - bh);

    // eased offsets from the natural spot (x: from the clamped left edge; y: from over the head)
    const ox = left - (x - bw / 2);
    const oy = top - natural;
    if (w.bubFresh || stat) { w.offX = ox; w.offY = oy; w.offVX = 0; w.offVY = 0; w.bubFresh = false; b.classList.toggle('below', below); } else {
      [w.offX, w.offVX] = spring(w.offX, ox, w.offVX, BUB_GLIDE, dt);
      [w.offY, w.offVY] = spring(w.offY, oy, w.offVY, BUB_GLIDE, dt);
    }
    let dl = clamp(x - bw / 2 + w.offX, 8, 1912 - bw);
    let dt2 = clamp(natural + w.offY, 8, 1072 - bh);
    if (guests) [dl,dt2] = preshowEvents.clearOfGuests(dl,dt2,bw,bh,guests,placed);
    // Check the final eased rectangle during a show. Keep the chosen
    // static, stack or leash behavior between shows.
    const hit = r => dl < r.x1+5 && dl+bw > r.x0-5 && dt2 < r.y1+8 && dt2+bh > r.y0-8;
    const directed = preshowEvents?.playing();
    if (directed && (placed.some(hit) || guests?.some(hit))) { style(b,'opacity','0'); return; }
    if (directed || guests) placed.push({x0:dl,y0:dt2,x1:dl+bw,y1:dt2+bh,w});
    else placed.push({x0:left,y0:top,x1:left+bw,y1:top+bh,w});
    // the tail flips side once the box has passed the speaker's middle on its glide
    b.classList.toggle('below', dt2 > (head + y) / 2);
    style(b, 'transform', `translate(${dl.toFixed(1)}px, ${dt2.toFixed(1)}px)`);  // QA perf: cached
    w.bubAge = (w.bubAge || 0) + dt;
    const op = String(Math.min(1, w.bubAge / (directed ? .06 : .25), Math.max(0, w.bubT) / (directed ? .065 : .4)).toFixed(3));
    style(b, 'opacity', op);
    const tailX = clamp(x - (dl + bw / 2), -bw / 2 + 12, bw / 2 - 12);
    { const tl = `${tailX.toFixed(0)}px`; if (w.bubTail !== tl || w.bubTailEl !== b) { w.bubTail = tl; w.bubTailEl = b; b.style.setProperty('--tail', tl); } }  // QA perf: write only on change
    // the tail can't reach the speaker (moved sideways, up or down): a tether line from its tip to them
    if (leash && op !== '0.000') {
      const isBelow = dt2 > (head + y) / 2;
      const tipY = isBelow ? dt2 - 8 : dt2 + bh + 8;
      const toY = isBelow ? y + 4 : head + 4;
      if (Math.abs(x - (dl + bw / 2)) > bw / 2 - 12 || Math.abs(toY - tipY) > 40) { tether(w, dl + bw / 2 + tailX, tipY, x, toY, op); tethered.add(w); }
    }
  }

  // ---------- frame ----------
  let last = performance.now();
  // Advance both rooms on the parent frame, including its background fallback.
  // Keep the camera, projector clip, speech and world projection on the same tick.
  const MONOTONIC = q.get('monotonic') !== '0';
  function tick(now) {
    if (now < last) {
      if (MONOTONIC) now = last;
    }

    const agents=window.worldHall?.agents;
    if (!agents?.active) specialActors = null;
    if(!agents?.castLocked&&afterSpecial.length)for(const ev of afterSpecial.splice(0))applyRoomEvent(ev);
    if (!agents?.active) preshowEvents?.step(now);
    const dt = clamp((now - last) / 1000, 0, 0.1);
    last = Math.max(last, now);  // the timer fallback can run just before an older rAF timestamp arrives
    // waiting outside (full house) only while still chatting: 10 min quiet and they go home, so whoever finally gets a
    // free seat does not walk in with an hour-old message
    if (now - lastQueueTrim > 1000) {
      lastQueueTrim = now;
      for (let i = arrivals.length - 1; i >= 0; i--) if (now - (arrivals[i].at ?? now) > QUEUE_QUIET_MS) arrivals.splice(i, 1);
      if (!optionalMovesPaused() && !Cinema.room.handoff && LEAVE_MS && L && arrivals.length && guests() >= seats.length && now - lastLeave > 5000) {
        let best = null;
        for (const w of walkers.values()) {
          if (!w.dozing || !availableGuest(w, true) || director.follow?.w === w || now - w.lastMsg < LEAVE_MS) continue;
          if (!best || w.lastMsg < best.lastMsg) best = w;
        }
        if (best && inRoom() && !Cinema.room.lead) best = null;
        if (best) { lastLeave = now; goingOut(best, '💤 heading home'); standUp(best); tellRoom('kicked', best, 'home'); }
      }
    }
    if (L && arrivals.length && now >= nextArrival && !houseOut) {
      // oldest first, but a non-Yee who can't get in (only front seats left) doesn't block a Yee behind them
      const i = arrivals.findIndex((m) => spawn(m));
      if (i >= 0) { arrivals.splice(i, 1); nextArrival = now + rand(900, 1600); }
    }
    tickBands(now);
    stepDoor(dt);
    stepJannies(now);
    stepUsher(now);
    stepHouseOut(now);
    stepHallLife(now);
    stepQuakeHall(now);
    stepSeatLife(performance.now());
    // guests leaving (Everyone leaves) queue among themselves and pass the ones coming in: head-on they blocked each
    // other in the aisle for good
    const ahead = [], aheadOut = [];
    const walkT0 = walkNow = performance.now();
    for (const w of walkers.values()) {
      if (w.tunnelHidden) continue;
      if (w.passStage === 'outside') {
        if (houseOut) removeWalker(w);
        else if (!w.passWanted && !optionalMovesPaused()) returnFromPass(w);
        continue;
      }
      if (w.passWanted && !w.passStage && w.sitting) stepOut(w);
      const line = w.leaving && !w.jan ? aheadOut : ahead;
      step(w, dt, w.usher ? [] : line);
      if (!w.sitting && !w.usher) line.push(w);
      if (WALKCHECK) walkCheck(w);
    }
    stepTunnelDeparture(dt);
    if (tunnelShot?.done && tunnelShot.w.sitting) {
      const done = tunnelShot.done;
      tunnelShot.done = null;
      done();
    }
    if (!WALKCHECK) { const ms = performance.now() - walkT0; walkT.n++; walkT.ms += ms; if (ms > walkT.max) walkT.max = ms; }
    showNames();
    updateBeam(now);
    stepDim(now);
    stepCamera(dt);

    autoPhase(now);
    capBubbles();
    if (bubOrder.length) syncBubbleCamera();
    // Read all new bubble sizes together after the writes; unchanged bubbles never force layout per frame.
    for (const w of bubOrder) if (w.bub && w.bubbleMeasured !== w.bub) {
      w.bw = w.bub.offsetWidth; w.bh = w.bub.offsetHeight; w.bubbleMeasured = w.bub;
    }
    const placed = [];
    for (const [l, t, r, b] of reeduKeeps) { const [x0, y0] = toScreen(l, t), [x1, y1] = toScreen(r, b); placed.push({ x0, y0, x1, y1 }); }
    tethered.clear();
    let applauding = bubOrder.length && preshowEvents?.bubbleClearance(toScreen);
    const aisle = aisleBounds();
    if (aisle) {
      const [x0,y0]=toScreen(aisle[0],aisle[1]), [x1,y1]=toScreen(aisle[2],aisle[3]);
      applauding = [...(applauding || []),{x0,y0,x1,y1}];
    }
    if (bubOrder.length && usher?.task === 'phone-return' && usher.box) {
      const [l,t,r,b] = usher.box;
      const [x0,y0] = toScreen(l-16,t-20), [x1,y1] = toScreen(r+16,b+16);
      applauding = [...(applauding || []),{x0,y0,x1,y1}];
    }
    for (const w of bubOrder) if (w.bub && w.bub.style.visibility !== 'hidden') placeBubble(w, placed, dt, applauding);
    for (const w of bubOrder) if (w.teth?.on && !tethered.has(w)) tether(w, null);
  }

  // Neighbours who sit down together both showed their names on top of each other (QA 04 Nov: 16 clashes in 5 min,
  // unreadable). Names are placed in order (followed, jannies, then the most recent arrival) and one that would
  // overlap a name already shown waits (fades out) until it is clear.
  const nameRank = (w) => (director.follow?.w === w ? 1e6 : 0) + (w.jan ? 1e5 : 0) + w.nameT;
  function showNames() {
    const shown = [];
    const action = preshowEvents?.actionBounds();
    if (action) shown.push(action);
    const aisle = aisleBounds();
    if (aisle) shown.push(aisle);
    // Follow (owner, 18 Dec 2026): the person at the centre of the shot stays easy to find. Their face is kept clear,
    // so a neighbour's name that would cross it waits, like any other clash; their own name sits just below it.
    const fw = director.follow?.w;
    if (fw?.box && fw.seen) shown.push([fw.box[0] + 8, fw.box[1] + 8, fw.box[2] - 8, fw.ny]);
    const list = [];
    for (const w of walkers.values()) if (w.nameWant) list.push(w);
    list.sort((a, b) => nameRank(b) - nameRank(a));
    for (const w of list) {
      w.nmW ??= w.nm.offsetWidth;   // the text never changes: measured once
      const r = [w.nx - w.nmW / 2, w.ny + 5, w.nx + w.nmW / 2, w.ny + 19];   // #names .nm: top 5px, 12px font
      // hysteresis (29 Nov 2026): a name that was hidden for a clash needs 6 px of room to come back, one that shows
      // keeps showing until it really overlaps (the probe saw names drop out for single frames)
      const m = w.nmClash ? 6 : 0;
      // (queue 103, owner 20 Dec 2026: the followed one's name always shows; with the 6 px come-back margin it overlapped
      // their own face box, 5 px above it, so it never came back)
      const clash = w !== fw && shown.some((s) => !(s === aisle && w === hall.snacker) && r[0] < s[2] + 2 + m && r[2] > s[0] - 2 - m && r[1] < s[3] + m && r[3] > s[1] - m);
      w.nmClash = clash;
      if (!clash) shown.push(r);
      style(w.nm, 'opacity', clash ? '0' : w.alpha.toFixed(3));
    }
  }

  // Project earlier walkers onto the next stretch of this route. Looking past short tread segments and
  // corners preserves the gap at bends; height separates the tunnel from the seats above it. Seated
  // people never block the legroom. Only earlier arrivals block, so branches cannot create a wait cycle.
  function blockedAhead(w, travel, ahead) {
    let allowed = travel;
    let along = 0;
    for (let i = w.seg; i < w.path.length - 1 && along < WALK_GAP + travel; i++) {
      const a = i === w.seg ? w.pos : w.path[i];
      const b = w.path[i + 1];
      const du = b[0] - a[0], dv = b[1] - a[1], dz = (b[2] - a[2]) / 60;
      const len = Math.hypot(du, dv, dz);
      if (len < .00001) continue;
      for (const o of ahead) {
        if (WALKFIX && (o.stillT || 0) > 1) continue;   // standing about of their own accord: go round them
        const ru = o.pos[0] - a[0], rv = o.pos[1] - a[1], rz = (o.pos[2] - a[2]) / 60;
        const t = (ru * du + rv * dv + rz * dz) / (len * len);
        if (t < 0 || t > 1) continue;
        const distance = along + t * len;
        if (distance <= .00001 || distance >= WALK_GAP + allowed) continue;
        if (Math.hypot(ru - t * du, rv - t * dv, rz - t * dz) < .18) allowed = Math.min(allowed, Math.max(0, distance - WALK_GAP));
      }
      along += len;
    }
    return allowed;
  }
  function step(w, dt, ahead) {
    let lift = 0;
    let tilt = 0;
    let sq = 1;
    if (w.jan && w.labCast) {
      // The event draws the walk to the door. Resume this path when it ends.
    } else if (w.reeducating) {
      // Reeducate: stands (or sits) still for the whole show
    } else if (!w.sitting) {
      const a = w.path[w.seg];
      const b = w.path[w.seg + 1];
      if (!b && (w.jan || w.usher || w.out || w.leaving)) {
        // staff never sit (a janny mops, moves on or clocks off; the usher patrols), and nor does someone leaving
        const next = w.onArrive;
        w.onArrive = null;
        next?.(w);
      } else if (!b) {
        // arrived at the legroom in front of the seat: sit down, facing the screen (up and to the right)
        w.walkingIn = false;
        w.sitting = true;
        if (w.passStage === 'returning') {
          w.passStage = null;
          w.passCard?.remove();
          w.passCard = null;
        }
        w.el.classList.add('sit');
        rowLight(w);
        w.pos = [w.seat.u, w.seat.v + SIT_DV, w.seat.z + SIT_Z];
        w.nameT = 3;
        SB.faceEmote(w.em, w.emName, 1);
      } else if (w.doorAt != null && w.seg >= w.doorAt) {
        waitForEntrance(w);
      } else if (w.wait > 0) {
        w.wait -= dt;
      } else {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] - a[2]) / 60) || 0.01;
        const climbing = Math.abs(b[2] - a[2]) > 0.5;
        const walkRate = fastFill && w.walkingIn && !w.leaving && !w.out ? 1.35 : 1;
        const want = dt * walkRate * (climbing ? STAIR_SPEED : SPEED) * (w.pace || 1) * walkOf(w);
        const travel = blockedAhead(w, want, ahead);
        w.heldNow = travel < want * 0.25;
        if (w.heldNow) { w.heldT = (w.heldT || 0) + dt; walkStats.held += dt; walkStats.longest = Math.max(walkStats.longest, w.heldT); } else w.heldT = 0;
        walkStats.walking += dt;
        w.t += travel / len;
        if (w.t >= 1) {
          w.seg += 1;
          w.t = 0;
          w.pos = [...b];
          if (w.doorAt != null && w.seg >= w.doorAt) waitForEntrance(w);
          if (w.late && !w.sorry && w.seg === w.path.length - 2) {
            w.sorry = true;
            floatAt(w, 'sorry... sorry...', '#cfd6e6');
          }
        } else w.pos = a.map((c, i) => c + (b[i] - c) * w.t);
        SB.faceEmote(w.em, w.emName, (b[0] - a[0]) - (b[1] - a[1]));   // looks the way it walks (screen x = u - v)
        // the lobby's walk: one lazy hop every ~0.8 s, waddling along in between, a little squash on landing
        if (travel > .00001) w.phase += dt * (w.rush ? 7 : 3.9) * walkOf(w) * (w.tunnelCast ? Math.sqrt(w.pace) : 1);
        const c = (w.phase / Math.PI) % 1;
        const s = c < 0.5 ? Math.sin((c / 0.5) * Math.PI) : 0;
        lift = travel > .00001 ? s * 13 * K : 0;
        tilt = travel > .00001 && c >= 0.5 ? Math.sin((c - 0.5) * 4 * Math.PI) * 3.5 : 0;
        sq = travel > .00001 && c < 0.5 && s < 0.2 ? 0.9 : 1;
        if (w.late) { lift *= 0.3; sq = Math.min(sq, 0.84); }   // ducking: low hops, squashed
      }
    } else {
      if (!w.labExtra && !w.labCast && !w.kissCast && !w.checkPhone && !w.dozing && !w.out && (WALK_REF ? performance.now() : walkNow) - w.lastMsg > w.dozeAfter) doze(w, true);
      if (w.phone && !w.checkPhone && !w.dozing && !w.out) {
        // the phone joke: out for a few seconds every so often (glowing in the dark), then back in the pocket
        w.phoneT -= dt;
        if (w.phoneT <= 0) {
          const on = !w.phone.classList.contains('on');
          w.phone.classList.toggle('on', on);
          w.phoneT = on ? rand(8, 18) : rand(15, 45);
          if (on) placeItem(w); else w.texting = false;
        }
      }
    }
    if (w.wrongTurn && w.seg >= w.wrongTurn) {
      w.wrongTurn = null;
      w.wait = 1.3;
      floatAt(w, 'Wrong row!', '#ffe2a8', 36);
    }
    // how long they have stood still of their own accord (not held up by someone ahead): see blockedAhead
    if (w.sitting || w.heldNow) w.stillT = 0;
    else { const p = w.pos, o = w.stillAt ||= [NaN, NaN, NaN]; w.stillT = p[0] === o[0] && p[1] === o[1] && p[2] === o[2] ? (w.stillT || 0) + dt : 0; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; }
    w.heldNow = false;
    if (w.reeducating || (w.jan && (w.pushing || w.mopUntil))) w.bounce = 0;   // (a janny's mop and bucket stay on the floor)
    if (w.sitting && w.bounce > 0) {
      // seated: a small bounce in the seat when they say something
      w.bounce = Math.max(0, w.bounce - dt * 2.4);
      lift = Math.sin(w.bounce * Math.PI) * 9 * K;
    }
    lift += reactionLift(w);
    if (w.sitting && w.lookT > 0) {
      w.lookT = Math.max(0, w.lookT - dt);
      if (!w.lookT) SB.faceEmote(w.em, w.emName, 1);
    }
    if (w.act) { const g = gesturePose(w); if (g) { lift += g.lift; tilt += g.tilt; sq *= g.sq; } }
    // dozing: leans over and sinks a little into the seat, breathing slowly
    w.dozeK = (w.dozeK || 0) + ((w.dozing ? 1 : 0) - (w.dozeK || 0)) * Math.min(1, dt * 1.2);
    if (w.dozeK > 0.01) {
      w.dozeSide = (w.dozeSide ?? 1) + ((w.dozeTo ?? 1) - (w.dozeSide ?? 1)) * Math.min(1, dt * 1.6);   // (now and then the head rolls to the other side)
      tilt += 11 * w.dozeK * w.dozeSide;
      lift -= 3 * K * w.dozeK;
      // The breath moves in 8 steps each way (a quarter of a pixel per step; under half a screen pixel zoomed in), and
      // a dozer takes a step only on its depth band's turn (tickBands), together with that band's lights-fade update. As a smooth sine it changed every dozer's transform ~20
      // times a second, which redrew the whole seating 20 times a second for as long as the house dozed: over half of
      // the GPU process's main thread with a full house, the headroom a lights fade or a camera move then lacked
      // (perf 9 Nov). window.__breathSteps = 0 (test only): the smooth sine, as before.
      // (perf 23 Nov 2026) A breath step redraws every seat-row layer with a sleeper in it: with a sleepy house (105 of
      // 135 asleep) about a sixth of the page's CPU, for a squash of under 2 screen pixels in the wide shot. So the wide
      // shot breathes in 2 steps each way; the 8 steps are back once the camera is closer than 1.25x, where they can be
      // seen and few sleepers are in the picture. ?breath=<n>: that many steps at any zoom (8 = as before); ?breath=off.
      const bs = window.__breathSteps ?? (BREATH || (breathZoom > 1.25 ? 8 : 2));
      const ph = 0.5 + 0.5 * Math.sin((WALK_REF ? performance.now() : walkNow) / 700);
      if (bs && (w.breath === undefined || (bandClock.mask >> (w.band || 0)) & 1)) w.breath = Math.round(ph * bs) / bs;
      sq = 1 - 0.035 * w.dozeK * (bs ? w.breath : ph);
    }
    const cue = preshowEvents?.pose(w);
    if (cue) {
      const volley = !reducedMotion.matches && preshowEvents.status().event === 'beach-ball';
      lift += cue.lift * (volley ? 1.85 : 1); tilt += cue.tilt * (volley ? 1.75 : 1); sq *= cue.sq;
    }
    // A seated guest along the line of sight dips as the tray or runner
    // passes. Keep their feet planted and leave scripted poses alone.
    const lead = aisleLead();
    let dip = 0;
    if (w.sitting && !cue && lead?.seen && lead !== w && !reducedMotion.matches) {
      const [x,y]=P(...w.pos), [lx,ly]=P(...lead.pos);
      if (y>ly-12 && y<ly+75) dip=clamp((72-Math.abs(x-lx))/42,0,1)*clamp((75-y+ly)/38,0,1);
    }
    w.aisleDip = (w.aisleDip || 0) + (dip-(w.aisleDip || 0))*Math.min(1,dt*8);
    if (w.aisleDip>.002) tilt += (w.pos[0]>lead?.pos[0]?1:-1)*10*w.aisleDip;
    if (w.tunnelCast && tunnelShot?.returnAt && !tunnelShot.lotr) {
      const tumble = clamp((walkNow - tunnelShot.returnAt) / 880, 0, 1);
      if (tumble < 1) {
        lift += Math.sin(Math.PI * tumble) * 36 * K;
        tilt += 360 * tumble * tumble * (3 - 2 * tumble);
      }
    }
    w.lift = lift; w.tilt = tilt; w.sq = sq;   // (read by the screen shots' player, DD_AUD.figures)
    const [u, v, z] = w.pos;
    // in the tunnel (under the left seat block, between the rear portal and the mouth) nobody is seen:
    // the depth slices cover them; without slices they fade out
    // (the mouth is at v 9.4, but the guard post and stair cheek still cover most of them until v ~8.8)
    const inTunnel = u < 2.9 && v > 8.8 && v < 14.95 && z < 10;   // (beyond the door, v > 14.95, is the corridor: in plain sight)
    const inCorr = CORRIDOR.length > 0 && u < 2.9 && v >= 14.95;
    if (inCorr !== !!w.inCorr) { w.inCorr = inCorr; rowLight(w); }
    if (!w.seen && !inTunnel) { w.nameT = 5; if (w.jan && !w.leaving && !w.onDuty) { w.onDuty = true; floatAt(w, '🧹 janny on duty', '#7ff7f0'); }
      if (w.goldSay) { w.goldSay = false; floatAt(w, w.rare === 'purple' ? '✨ PURPLE CABGE' : `✨ GOLDEN ${w.emName === 'glorp' ? 'GLORP' : 'WEOW'}`, w.rare === 'purple' ? '#d9a8ff' : '#ffd75a', 22); } }
    w.seen = !inTunnel;
    // (someone leaving fades out over the last 2.5 m of the corridor)
    const farK = w.exiting && CORRIDOR.length && v > CORRIDOR[0][1] - 2.5 ? Math.max(0, (CORRIDOR[0][1] - v) / 2.5)
      : quakeHall.blocked && (w.exiting || w.out || w === hall.snacker && w.leaving) && u < 0.95 && v < 2.2 ? Math.max(0, (u - 0.1) / 0.85) : 1;   // (out through the emergency exit)
    // Deep in the tunnel the depth slices hide them, except for thin gaps: the closed door's edges and the wall beside it
    // let bits of an emote through (owner, 15 Nov 2026). So past the mouth they fade out, and near the door they show
    // only while it swings open for someone.
    // (not while the transition's camera comes through there: nobody may vanish in front of it, queue 132)
    const behindDoor = inTunnel && !tunnelOpen && v > 10.2 && !(doorShot && v > 13.2);
    const lotrWalker = tunnelShot?.lotr && tunnelShot.w === w;
    w.alpha += ((lotrWalker || w.seen || (layers && !behindDoor) ? farK : 0) - w.alpha) * Math.min(1, dt * (behindDoor ? 30 : 8));   // (gone at once as the door shuts)
    // saved messages come out one by one while they can be seen
    w.sayNext = (w.sayNext || 0) - dt;
    if (w.pending.length && w.seen && w.sayNext <= 0) {
      const line = w.pending.shift();
      if (line.quake && (w.bub || performance.now() < quakeHall.sayAt)) { w.pending.unshift(line); w.sayNext = 0.4; }   // (one after the other)
      else { say(w, line); w.sayNext = line.quake ? 4.5 : 2.5; if (line.quake) quakeHall.sayAt = performance.now() + rand(1500, 2600); }
    }
    // in their row (legroom or seat) the row's own seat backs cover the lower body. Seated, this cut also applies
    // with the depth slices: an emote wider than its backrest would otherwise show its flat bottom beside it.
    const inRow = w.sitting || (!layers && w.seat && w.seg >= w.path.length - 2 && Math.abs(v - (w.seat.v - LEG_DV)) < 0.05);
    const [x, y] = P(u, v, z);
    const grow = w.sitting ? SIT_SCALE*(1-.28*w.aisleDip) : 1;
    let cut = 0;
    if (inRow) {
      const yb = P(u, w.seat.v + BACK_DV, w.seat.z + BACK_Z)[1];
      cut = clamp(y - yb, 0, w.emH * grow - 6);
    }
    // The backrest top runs along the row, which slopes down to the right on screen (30 px down per 60 across),
    // so the emote is cut on that diagonal, not on a level line. A hop lifts it out from behind the backs.
    // Invert the squash and tilt before clipping a seated face and its
    // glasses. The backrest stays put while the head turns or bobs.
    const r = tilt * Math.PI / 180;
    const up = Math.max(.25, sq * (Math.cos(r) + .5 * Math.sin(r)));
    const hide = Math.max(0, cut - lift) / (grow * up);
    const slope = (2 - sq) * (.5 * Math.cos(r) - Math.sin(r)) / up;
    if (w.sitting && !lift && Math.abs(hide - w.hideLocal) > 0.5) { w.hideLocal = hide; placeItem(w); }
    // The staged usher walks the open stair aisle, above the flanking backrests.
    const zi = w.seen && !w.inCorr && (w.task === 'phone-check' || w.task === 'phone-return') ? 30000 : layers ? depthZ(u, v, z) : Math.round((u + v) * 100) + 10;
    w.band = bandOf(zi);
    if (WALK_REF) {
      if (hide > 0) {
        const edge = w.emH - hide;   // backrest top at the emote's centre, in its own pixels from the top
        const slope = w.em.dataset.flip === 'true' ? -0.5 : 0.5;   // a mirrored emote mirrors its clip too
        const at = (xl) => (edge + slope * (xl - w.emW / 2)).toFixed(1);
        style(w.em, 'clipPath', `polygon(-40px -40px, ${w.emW + 40}px -40px, ${w.emW + 40}px ${at(w.emW + 40)}px, -40px ${at(-40)}px)`);
      } else style(w.em, 'clipPath', '');
      style(w.el, 'transform', `translate(${x.toFixed(1)}px, ${(y - lift).toFixed(1)}px)`);
      style(w.bod, 'transform', tilt || sq !== 1 || grow !== 1 ? `rotate(${tilt.toFixed(1)}deg) scale(${((2 - sq) * grow).toFixed(3)}, ${(sq * grow).toFixed(3)})` : '');
      // the contact shadow stays on the floor, smaller and fainter while they're in the air
      const shS = 1 - Math.min(lift, 18) / 36;
      style(w.sh, 'transform', `translateY(${lift.toFixed(1)}px) scale(${shS.toFixed(2)})`);
      style(w.sh, 'opacity', shS.toFixed(2));
      style(w.el, 'opacity', w.alpha.toFixed(3));
      style(w.el, 'zIndex', String(zi));
    } else {
      // The same values, each rebuilt only when a number it is made from (or the element) changed since its last build;
      // nothing else writes these properties, so the element still holds that build (?walkcheck=1 checks it).
      const m = w.wm ??= {};
      const ty = y - lift;
      if (hide > 0) {
        sprDrop(sprObs.takeRecords());   // a data-flip set earlier in this frame (SB.faceEmote) drops the cached flip
        const flip = sprAttrs(w.em).flip && SB.emoteFacing(w.emName) !== 'front' && !/MMMM/i.test(w.emName);
        if (m.cEl !== w.em || m.cH !== hide || m.cF !== flip || m.cW !== w.emW || m.cE !== w.emH) {
          m.cEl = w.em; m.cH = hide; m.cF = flip; m.cW = w.emW; m.cE = w.emH;
          const edge = w.emH - hide;
          const slope = flip ? -0.5 : 0.5;
          const at = (xl) => (edge + slope * (xl - w.emW / 2)).toFixed(1);
          style(w.em, 'clipPath', `polygon(-40px -40px, ${w.emW + 40}px -40px, ${w.emW + 40}px ${at(w.emW + 40)}px, -40px ${at(-40)}px)`);
        }
      } else if (m.cEl !== w.em || m.cH !== 0) { m.cEl = w.em; m.cH = 0; style(w.em, 'clipPath', ''); }
      if (m.tEl !== w.el || m.tx !== x || m.ty !== ty) { m.tEl = w.el; m.tx = x; m.ty = ty; style(w.el, 'transform', `translate(${x.toFixed(1)}px, ${ty.toFixed(1)}px)`); }
      if (m.bEl !== w.bod || m.tilt !== tilt || m.sq !== sq || m.grow !== grow) {
        m.bEl = w.bod; m.tilt = tilt; m.sq = sq; m.grow = grow;
        style(w.bod, 'transform', tilt || sq !== 1 || grow !== 1 ? `rotate(${tilt.toFixed(1)}deg) scale(${((2 - sq) * grow).toFixed(3)}, ${(sq * grow).toFixed(3)})` : '');
      }
      if (m.sEl !== w.sh || m.lift !== lift) {
        m.sEl = w.sh; m.lift = lift;
        const shS = 1 - Math.min(lift, 18) / 36;
        style(w.sh, 'transform', `translateY(${lift.toFixed(1)}px) scale(${shS.toFixed(2)})`);
        style(w.sh, 'opacity', shS.toFixed(2));
      }
      if (m.oEl !== w.el || m.alpha !== w.alpha) { m.oEl = w.el; m.alpha = w.alpha; style(w.el, 'opacity', w.alpha.toFixed(3)); }
      if (m.zEl !== w.el || m.zi !== zi) { m.zEl = w.el; m.zi = zi; style(w.el, 'zIndex', String(zi)); }
    }
    if (WALKCHECK) w.wv = { x, y, lift, tilt, sq, grow, hide, zi };

    w.box = [x - w.emW * grow / 2 - 10, y - lift - w.emH * grow - 10, x + w.emW * grow / 2 + 10, y + 8, zi];
    // The simulation also runs behind the lobby. Load each face before the first cut.
    if (w.em && w.emName) glRoom.emotes.ensure(glFaceKey(w));
    w.g = { x, y, lift, tilt, sq, grow, hide, slope, zi };   // (the WebGL room draws the body from this)
    w.nameT = Math.max(0, w.nameT - dt);
    if (w.bub) {
      // a bubble waits (hidden, clock stopped) while its speaker walks through the tunnel; outside the zoomed-in view
      // it is hidden but its clock runs (the camera can hold on the screen for a whole film): off-view bubbles were
      // clamped into the screen's corner and piled up there (QA 04 Nov)
      const shot = shotsActive && window.DD_AUD?.shotProject;   // (a screen shot: on screen in the shot's view, queue 101)
      const [vx, vy] = (shot && shot(w.pos, lift)) || (shot ? [-1, -1] : toScreen(x, y - lift));
      style(w.bub, 'visibility', w.seen && vx > 10 && vx < 1910 && vy > 10 && vy < 1075 ? '' : 'hidden');  // QA perf: cached write
      if (w.seen) w.bubT -= dt;
      if (w.bubT <= 0) dropBubble(w); else { w.bx = x; w.by = y; }   // standing height: hops and the seat bounce no longer bob the bubble
    }
    const wm = WALK_REF ? null : w.wm;
    if (w.zz) {
      if (!wm || wm.zzEl !== w.zz || wm.zx !== x || wm.zy !== y || wm.zl !== lift || wm.zw !== w.emW || wm.zh !== w.emH || wm.zg !== grow) {
        if (wm) { wm.zzEl = w.zz; wm.zx = x; wm.zy = y; wm.zl = lift; wm.zw = w.emW; wm.zh = w.emH; wm.zg = grow; }
        style(w.zz, 'transform', `translate(${(x + w.emW * grow * 0.3).toFixed(1)}px, ${(y - lift - w.emH * grow + 6).toFixed(1)}px)`);
      }
      if (!wm || wm.zoEl !== w.zz || wm.za !== w.alpha || wm.zk !== w.dozeK) {
        if (wm) { wm.zoEl = w.zz; wm.za = w.alpha; wm.zk = w.dozeK; }
        style(w.zz, 'opacity', (w.alpha * w.dozeK).toFixed(2));
      }
      style(w.zz, 'visibility', w.bub ? 'hidden' : '');
    }
    if (!wm || wm.nEl !== w.nm || wm.nx !== x || wm.ny !== y || wm.nl !== lift) {
      if (wm) { wm.nEl = w.nm; wm.nx = x; wm.ny = y; wm.nl = lift; }
      style(w.nm, 'transform', `translate(${x.toFixed(1)}px, ${(y - lift).toFixed(1)}px) translateX(-50%)`);
    }
    style(w.nm, 'visibility', w.seen && (!w.bub || director.follow?.w === w) ? '' : 'hidden');
    // shown (or not) in tick(), after every walker has moved: names that would land on each other show one at a time
    // Names setting (owner, 7 Dec 2026): recent = new or talking (default), always = everyone (overlaps take turns), off
    w.nameWant = (NAMES === 'always' || (NAMES === 'recent' && (w.nameT > 0 || (hall.snacker === w && preshowEvents?.playing()))) || w.jan || director.follow?.w === w) && (!w.bub || director.follow?.w === w) && w.seen && !w.usher;   // (the usher has none; queue 103: the followed one keeps their name while talking)
    w.nx = x; w.ny = y - lift;
    if (preshowEvents?.playing() && director.follow?.w !== w) w.nameWant = false;
    style(w.nm,'transition',preshowEvents?.playing()?'none':'');
    if (!w.nameWant) style(w.nm, 'opacity', '0');
  }

  // (QA, ?walkcheck=1) the values the step left on a chatter's elements must be the ones the old step writes this frame
  // (the element's own inline value too, normalized by the browser: catches a write that bypasses style())
  const walkNorm = document.createElement('i').style;
  const walkDom = (prop, v) => { walkNorm[prop] = ''; walkNorm[prop] = v; return walkNorm[prop]; };
  function walkCheck(w) {
    const g = w.wv;
    if (!g || !walkers.has(w.key)) return;
    const { x, y, lift, tilt, sq, grow, hide, zi } = g;
    const want = [];
    if (hide > 0) {
      const edge = w.emH - hide, slope = w.em.dataset.flip === 'true' ? -0.5 : 0.5;
      const at = (xl) => (edge + slope * (xl - w.emW / 2)).toFixed(1);
      want.push([w.em, 'clipPath', `polygon(-40px -40px, ${w.emW + 40}px -40px, ${w.emW + 40}px ${at(w.emW + 40)}px, -40px ${at(-40)}px)`]);
    } else want.push([w.em, 'clipPath', '']);
    want.push([w.el, 'transform', `translate(${x.toFixed(1)}px, ${(y - lift).toFixed(1)}px)`]);
    want.push([w.bod, 'transform', tilt || sq !== 1 || grow !== 1 ? `rotate(${tilt.toFixed(1)}deg) scale(${((2 - sq) * grow).toFixed(3)}, ${(sq * grow).toFixed(3)})` : '']);
    const shS = 1 - Math.min(lift, 18) / 36;
    want.push([w.sh, 'transform', `translateY(${lift.toFixed(1)}px) scale(${shS.toFixed(2)})`], [w.sh, 'opacity', shS.toFixed(2)]);
    want.push([w.el, 'opacity', w.alpha.toFixed(3)], [w.el, 'zIndex', String(zi)]);
    if (w.zz) want.push([w.zz, 'transform', `translate(${(x + w.emW * grow * 0.3).toFixed(1)}px, ${(y - lift - w.emH * grow + 6).toFixed(1)}px)`],
      [w.zz, 'opacity', (w.alpha * w.dozeK).toFixed(2)]);
    want.push([w.nm, 'transform', `translate(${x.toFixed(1)}px, ${(y - lift).toFixed(1)}px) translateX(-50%)`]);
    walkT.checked++;
    for (const [el, prop, v] of want) {
      const have = drawn.get(el)?.[prop], dom = el.style[prop];
      if (have !== v || dom !== walkDom(prop, v)) { walkT.bad++; walkT.firstBad ??= { who: w.key, prop, el: el.className?.baseVal ?? el.className, have, dom, want: v }; }
    }
  }

  // ---------- camera + zoom director ----------
  // The lobby's spring and edge clamping. Follow an arrival from the entrance to their seat, hold a moment,
  // then ease back out. Inside the tunnel they are hidden: frame the mouth until they emerge.
  const camEl = $('cam');
  const cam = { x: 960, y: 540, z: 1, vx: 0, vy: 0, vz: 0, key: '' };
  const director = { on: DIRECTOR_ON, every: clamp(Number(q.get('director')) || 150, 30, 1800), zoom: ZOOM,
    follow: null, next: performance.now() + rand(45, 75) * 1000, wantNext: false, screenAt: 0, outro: false };
  // Film: 10 s after the lights go down (at once if Lights down already dimmed them), the camera eases onto the screen
  // and stays while the lights are down. Lights down on its own keeps the wide shot. Always the same
  // framing, so OBS's corner-pin of the film can use these zoomed corners. No automatic follows meanwhile (F, R and
  // the control panel still cut away; W / "wide" cancels the shot until the lights go down again).
  // the push onto the screen (Film, Push to the screen) works with the Automatic director off too: that switch only
  // decides the automatic guest follows (owner, 10 Dec 2026)
  const onScreen = (now) => director.screenAt > 0 && now >= director.screenAt && !!screenPoly;
  function screenShot() {
    const xs = screenPoly.map((p) => p[0]), ys = screenPoly.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return [(x0 + x1) / 2, (y0 + y1) / 2, clamp(Math.min(1920 / (x1 - x0), 1080 / (y1 - y0)) * 0.94, 1, 3)];
  }
  function toScreen(x, y) { return [(x - cam.x) * cam.z + 960, (y - cam.y) * cam.z + 540]; }
  // critically damped spring: smooth start and stop, no overshoot, frame-rate independent
  function damp(c, v, target, time, dt) {
    const o = 2 / time;
    const x = o * dt;
    const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const ch = c - target;
    const tmp = (v + o * ch) * dt;
    return [target + (ch + tmp) * e, (v - o * tmp) * e];
  }
  const MANUAL_HOLD = clamp(Number(q.get('followhold')) || 15, 3, 120) * 1000;   // ?followhold=<s>: a hand-picked follow on a seated chatter
  function startFollow(w, manual = true) {
    if(window.worldHall?.agents?.castLocked)return;
    if (!w || !walkers.has(w.key) || (!manual && w.passStage === 'outside')) return;
    if (preshowEvents?.playing()) { if (!manual) return; preshowEvents.interrupt(); }
    director.follow = { w, manual, since: performance.now(), lx: null, ly: null, ax: 0, ay: 0, tx: null, ty: null, endAt: 0 };
    director.wantNext = false;
  }
  function endFollow() {
    if (!director.follow) return;
    director.follow = null;
    director.next = performance.now() + director.every * 1000 * rand(0.85, 1.2);
  }
  function directorArrival(w, m) {
    if (director.follow || shotsActive) return;
    if (inRoom()) { if (m?.follow) startFollow(w, false); return; }
    const now = performance.now();
    if (director.wantNext || (director.on && !director.screenAt && now >= director.next)) startFollow(w, director.wantNext);
  }
  function followSomeone(nick) {
    const key = nick?.toLowerCase();
    const list = [...walkers.values()].filter((w) => (!key ? w.passStage !== 'outside' : w.key === key));
    if (list.length) startFollow(list[Math.floor(Math.random() * list.length)]);
    return list.length > 0;
  }
  // ===== REEDUCATE (owner, 16 Nov 2026; after DSA's "ideological emote correction"; v2 the same day: "more dramatic,
  // slower, and the wave way bigger, like on the script") ==========================================================
  // The panel's Reeducate on a Yee wearer: the camera moves in; "oh no"; the emote swells to ~2.6x while it rots
  // (sepia, grey, darker), shakes and glows red, then collapses to nothing; a flash, a green light beam, shockwaves,
  // ash and sparks; the Pepe version bounces in with a pulsing green aura; a green wave sweeps the whole room (as DSA's
  // sweeps the whole chat); PEPE WINS; the camera goes back. The room keeps the new emote (shared/room.js reeducate).
  const PEPE_OF = { YEE: 'PEPE', diNoThanks: 'NoThanks', YeeMODS: 'pepeMODS', YeeLaugh: 'PepeLaugh', YeeSmug: 'pepeSmug',
    nathanYee: 'nathanPEPE', TeddYEE: 'TeddyPepe', ComfYEE: 'pepoComfy', diNOWAY: 'monkaS', YEEHAW: 'PARDNER',
    FeelsPeekMan: 'FeelsBadMan', KYEK: 'KEK', YAM: 'pepeJAM' };
  // ms from the click: the camera gets there, the emote rots for `decay`, the burst, PEPE WINS, back to normal
  const REEDU = { arrive: 2000, decay: 3600, win: 6500, total: 12500 };
  REEDU.burst = REEDU.arrive + REEDU.decay;
  const reeduKeeps = new Set();   // world rects speech keeps off while the show runs (bubble pass)
  let reeduCss = false;
  function reeduStyles() {
    if (reeduCss) return;
    reeduCss = true;
    const st = document.createElement('style');
    st.textContent = `
      .w .bod.reedu-decay { animation: reedu-decay ${REEDU.decay}ms ease-in forwards; }
      @keyframes reedu-decay {
        0% { scale: 1; translate: 0 0; rotate: 0deg; filter: none; opacity: 1; }
        8% { scale: 1.04; translate: -1px 0; rotate: -1deg; filter: sepia(.15) drop-shadow(0 0 3px rgba(255,40,40,.7)); }
        16% { scale: 1.1; translate: 1.5px -.5px; rotate: 1.5deg; filter: sepia(.3) saturate(.9) contrast(1.1) drop-shadow(0 0 2px rgba(255,40,40,.4)); }
        26% { scale: 1.2; translate: -2px .5px; rotate: -2deg; filter: grayscale(.25) sepia(.4) saturate(.8) contrast(1.25) drop-shadow(0 0 6px rgba(255,40,40,.9)); }
        36% { scale: 1.34; translate: 2.5px -1px; rotate: 2.5deg; filter: grayscale(.45) sepia(.5) saturate(.65) brightness(.88) contrast(1.4) drop-shadow(0 0 3px rgba(255,40,40,.5)); }
        46% { scale: 1.5; translate: -3px 1px; rotate: -3deg; filter: grayscale(.6) sepia(.58) saturate(.5) brightness(.78) contrast(1.6) drop-shadow(0 0 9px rgba(255,30,30,.95)); }
        56% { scale: 1.7; translate: 3.5px -1px; rotate: 3deg; filter: grayscale(.75) sepia(.62) saturate(.38) brightness(.68) contrast(1.8) drop-shadow(0 0 4px rgba(255,30,30,.5)); }
        64% { scale: 1.9; translate: -4px 1.5px; rotate: -3.5deg; filter: grayscale(.88) sepia(.66) saturate(.28) brightness(.6) contrast(1.95) drop-shadow(0 0 12px rgba(255,20,20,1)); }
        72% { scale: 2.15; translate: 4.5px -1.5px; rotate: 4deg; filter: grayscale(1) sepia(.68) saturate(.2) brightness(.54) contrast(2.05) drop-shadow(0 0 5px rgba(255,20,20,.6)); }
        79% { scale: 2.35; translate: -5px 1px; rotate: -4deg; filter: grayscale(1) sepia(.6) brightness(.62) contrast(2.1) drop-shadow(0 0 14px rgba(255,20,20,1)); }
        85% { scale: 2.5; translate: 5px -1px; rotate: 4.5deg; filter: grayscale(1) sepia(.4) brightness(.9) contrast(2.2) drop-shadow(0 0 8px #fff); }
        89% { scale: 2.62; translate: 0 0; rotate: -2deg; filter: grayscale(1) brightness(1.5) contrast(2.4) drop-shadow(0 0 16px #fff); }
        93% { scale: .9; rotate: 3deg; filter: grayscale(1) brightness(.4) contrast(2.2) blur(1px); opacity: .9; }
        97% { scale: .2; rotate: -6deg; filter: grayscale(1) brightness(.2) blur(1.5px); opacity: .6; }
        100% { scale: .01; rotate: 12deg; filter: grayscale(1) brightness(.05) blur(3px); opacity: 0; } }
      .w .bod.reedu-arrive { animation: reedu-arrive 1.25s cubic-bezier(.16,.88,.22,1.14) both, reedu-glow 6s ease-out both; }
      @keyframes reedu-arrive {
        0% { scale: .03; rotate: -8deg; opacity: 0; }
        18% { scale: 1.75; rotate: 6deg; opacity: 1; }
        42% { scale: .84; rotate: -4deg; }
        66% { scale: 1.24; rotate: 0deg; }
        84% { scale: .96; }
        100% { scale: 1; rotate: 0deg; opacity: 1; } }
      @keyframes reedu-glow {
        0% { filter: saturate(2) brightness(2.6) drop-shadow(0 0 16px #b0ffb4); }
        20% { filter: saturate(1.7) brightness(1.6) drop-shadow(0 0 12px #5dff6a); }
        60% { filter: saturate(1.2) drop-shadow(0 0 7px #3bff5c); }
        100% { filter: none; } }
      .w .bod.reedu-kick { animation: reedu-kick .7s ease-out; }
      @keyframes reedu-kick { 0% { rotate: 0deg; translate: 0 0; } 30% { rotate: -24deg; translate: -7px -3px; } 50% { rotate: 22deg; translate: 12px -4px; }
        70% { rotate: 6deg; translate: 4px -1px; } 100% { rotate: 0deg; translate: 0 0; } }
      .w .bod.reedu-kicked { animation: reedu-kicked .8s cubic-bezier(.2,.9,.3,1); }
      @keyframes reedu-kicked { 0% { rotate: 0deg; translate: 0 0; } 25% { rotate: 40deg; translate: 16px -22px; } 55% { rotate: -18deg; translate: 9px -8px; }
        80% { rotate: 8deg; translate: 3px -2px; } 100% { rotate: 0deg; translate: 0 0; } }
      #names .reedu-fx { position: absolute; left: 0; top: 0; pointer-events: none; }
      #names .reedu-flash { width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%;
        background: radial-gradient(circle, #fff 0%, rgba(240,255,235,.95) 22%, rgba(120,255,140,.6) 50%, transparent 72%); }
      #names .reedu-ring { width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; border: 3px solid rgba(170,255,180,.95);
        box-shadow: 0 0 12px rgba(93,255,106,.85), inset 0 0 10px rgba(93,255,106,.6); }
      #names .reedu-beam { width: 14px; height: 520px; margin: -460px 0 0 -7px; transform-origin: 50% 88%;
        background: linear-gradient(180deg, transparent, rgba(135,255,150,.75) 40%, #eaffe8 52%, rgba(82,255,111,.7) 64%, transparent);
        filter: drop-shadow(0 0 10px rgba(76,255,110,.95)); }
      #names .reedu-aura { width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%;
        background: radial-gradient(ellipse, rgba(200,255,200,.8) 0 12%, rgba(77,255,115,.55) 28%, rgba(31,216,76,.25) 52%, transparent 74%); }
      #names .reedu-ash { width: 7px; height: 7px; margin: -3.5px 0 0 -3.5px; border-radius: 45% 55% 55% 45%;
        background: radial-gradient(circle at 30% 25%, #c7b69b, #655648 68%, #302820); box-shadow: 0 0 2px rgba(38,29,22,.85); }
      #names .reedu-spark { width: 4px; height: 4px; margin: -2px 0 0 -2px; border-radius: 50%; background: #baff9b; box-shadow: 0 0 4px #45ff70, 0 0 9px rgba(53,255,98,.86); }
      #names .reedu-wave { border-radius: 50%; border: 5px solid rgba(195,255,200,.98);
        box-shadow: 0 0 30px 9px rgba(54,255,105,.8), inset 0 0 34px 9px rgba(51,255,101,.5), 0 0 80px 24px rgba(28,200,68,.35); }
      #names .reedu-wash { border-radius: 50%;
        background: radial-gradient(circle, rgba(132,255,153,.22) 0 23%, rgba(69,247,105,.17) 35%, rgba(29,180,70,.08) 51%, transparent 66%); }
      #names .reedu-win { font: 400 34px/1 'Bebas Neue', Oswald, sans-serif; letter-spacing: .08em; color: #7dff7a; white-space: nowrap;
        text-shadow: 0 0 6px #2bff4d, 0 0 14px #19d63a, 0 0 28px rgba(25,214,58,.8), 0 2px 0 #0b3d12; -webkit-text-stroke: .6px #0d4d18; }`;
    document.head.append(st);
  }
  // the emote's feet, middle and top in world px, and its size against a 50 px lobby emote
  function reeduSpot(w) {
    const [x, foot] = P(...w.pos);
    const hh = w.emH * (w.sitting ? SIT_SCALE : 1);
    return { x, foot, mid: foot - hh * 0.55, top: foot - hh, k: Math.max(0.6, hh / 50) };
  }
  function reeduFx(cls, x, y, keyframes, opts, size) {
    const el = h('div', `reedu-fx ${cls}`);
    if (size) Object.assign(el.style, { width: `${size}px`, height: `${size}px`, marginLeft: `${-size / 2}px`, marginTop: `${-size / 2}px` });
    nameLayer.append(el);
    el.animate(keyframes.map((k) => ({ ...k, transform: `translate(${x}px, ${y}px) ${k.transform || ''}` })), { fill: 'forwards', ...opts })
      .onfinish = () => el.remove();
    return el;
  }
  const reeduKeep = (r, ms) => { reeduKeeps.add(r); setTimeout(() => reeduKeeps.delete(r), ms); };
  // the collapse: flash, light beam, three shockwaves, ash, sparks, a short jolt of the whole picture, and the wave
  function reeduBurst(w) {
    const { x, mid: y, k } = reeduSpot(w);
    reeduFx('reedu-flash', x, y, [{ transform: `scale(${0.3 * k})`, opacity: 1 }, { transform: `scale(${4.2 * k})`, opacity: 0.95, offset: 0.22 }, { transform: `scale(${5.5 * k})`, opacity: 0 }], { duration: 1100, easing: 'ease-out' });
    reeduFx('reedu-beam', x, y, [
      { transform: `scale(${0.6 * k}, .05)`, opacity: 0 }, { transform: `scale(${k}, ${k})`, opacity: 0.95, offset: 0.18 },
      { transform: `scale(${2.4 * k}, ${0.9 * k})`, opacity: 0.6, offset: 0.52 }, { transform: `scale(${0.2 * k}, ${0.25 * k})`, opacity: 0 },
    ], { duration: 1500, easing: 'ease-out' });
    for (const [d, delay, end] of [[1300, 0, 6], [1700, 160, 9], [2100, 340, 12]]) {
      reeduFx('reedu-ring', x, y, [{ transform: `scale(${0.3 * k})`, opacity: 0 }, { transform: `scale(${1.6 * k})`, opacity: 1, offset: 0.15 }, { transform: `scale(${end * k})`, opacity: 0 }],
        { duration: d, delay, easing: 'cubic-bezier(.15,.7,.3,1)' });
    }
    for (let i = 0; i < 26; i++) {   // ash: out and up, hangs, then drifts down turning
      const a = (i / 26) * Math.PI * 2 + rand(-0.25, 0.25);
      const d = rand(40, 110) * k;
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.75 - 22 * k;
      const spin = rand(-720, 720);
      reeduFx('reedu-ash', x, y, [
        { transform: 'translate(0px, 0px) rotate(0deg) scale(.3)', opacity: 0 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.55}px) rotate(${spin * 0.3}deg) scale(${1.3 * k})`, opacity: 1, offset: 0.2 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${spin * 0.7}deg) scale(${1.5 * k})`, opacity: 0.95, offset: 0.55 },
        { transform: `translate(${dx * 1.15}px, ${dy + 70 * k}px) rotate(${spin}deg) scale(${0.6 * k})`, opacity: 0 },
      ], { duration: rand(2200, 3200), delay: rand(0, 160), easing: 'cubic-bezier(.12,.6,.4,1)' });
    }
    for (let i = 0; i < 14; i++) {   // sparks
      const a = rand(0, Math.PI * 2);
      const d = rand(45, 95) * k;
      reeduFx('reedu-spark', x, y, [{ transform: 'translate(0px, 0px) scale(0)', opacity: 0 }, { transform: `translate(${Math.cos(a) * d * 0.25}px, ${Math.sin(a) * d * 0.25}px) scale(1.3)`, opacity: 1, offset: 0.2 },
        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(.2)`, opacity: 0 }], { duration: rand(600, 1000), delay: rand(0, 200), easing: 'ease-out' });
    }
    // the jolt: the whole picture shakes for a moment
    $('stage')?.animate([{ translate: '0 0' }, { translate: '-9px 5px' }, { translate: '8px -6px' }, { translate: '-6px -4px' }, { translate: '5px 4px' },
      { translate: '-3px 2px' }, { translate: '2px -1px' }, { translate: '0 0' }], { duration: 520, easing: 'ease-out' });
    // the wave (DSA: one ring sized to reach the chat's farthest corner): out to the farthest corner of the room
    const R = Math.max(Math.hypot(x, y), Math.hypot(1920 - x, y), Math.hypot(x, 1080 - y), Math.hypot(1920 - x, 1080 - y)) + 60;
    reeduFx('reedu-wave', x, y, [{ transform: 'scale(.03)', opacity: 0.9 }, { transform: 'scale(.14)', opacity: 1, offset: 0.12 }, { opacity: 0.9, offset: 0.68 }, { transform: 'scale(1.04)', opacity: 0 }],
      { duration: 2600, delay: 120, easing: 'cubic-bezier(.12,.5,.22,1)' }, R * 2);
    reeduFx('reedu-wash', x, y, [{ transform: 'scale(.05)', opacity: 0.7 }, { opacity: 1, offset: 0.26 }, { opacity: 0.5, offset: 0.65 }, { transform: 'scale(1.05)', opacity: 0 }],
      { duration: 2600, delay: 120, easing: 'ease-out' }, R * 2);
    // the new emote's aura: pulses behind it for a few seconds
    reeduFx('reedu-aura', x, y, [
      { transform: `scale(${0.7 * k})`, opacity: 0 }, { transform: `scale(${1.3 * k})`, opacity: 0.85, offset: 0.14 }, { transform: `scale(${1.05 * k})`, opacity: 0.5, offset: 0.3 },
      { transform: `scale(${1.5 * k})`, opacity: 0.9, offset: 0.46 }, { transform: `scale(${1.15 * k})`, opacity: 0.5, offset: 0.63 }, { transform: `scale(${1.35 * k})`, opacity: 0.75, offset: 0.78 },
      { transform: `scale(${1.6 * k})`, opacity: 0 },
    ], { duration: 4800, delay: 250, easing: 'ease-in-out' });
  }
  function reeduWin(w) {
    const { x, top, k } = reeduSpot(w);
    const el = h('div', 'reedu-fx reedu-win', 'PEPE WINS');
    nameLayer.append(el);
    const y = top - 34 * k;
    reeduKeep([x - 125 * k, y - 32 * k, x + 125 * k, y + 24 * k], REEDU.total - REEDU.win);   // speech keeps off it
    const at = (dy, sc) => `translate(${x}px, ${y + dy * k}px) translate(-50%, -50%) scale(${sc * k})`;
    el.animate([
      { transform: at(12, 0.3), opacity: 0 },
      { transform: at(0, 1.35), opacity: 1, offset: 0.07 },
      { transform: at(0, 1), opacity: 1, offset: 0.13 },
      { transform: at(-4, 1.05), opacity: 1, offset: 0.55 },
      { transform: at(-6, 1), opacity: 1, offset: 0.86 },
      { transform: at(-18, 1), opacity: 0 },
    ], { duration: REEDU.total - REEDU.win - 300, easing: 'ease-out', fill: 'forwards' }).onfinish = () => el.remove();
  }
  // the auditorium had no emote swap: a new emote element in the same body (size, facing, sleep and the gold look kept)
  function reeduSetEmote(w, name, forceGold = false) {
    if (w.emName === name) {
      if (forceGold) gild(w, true);
      return;
    }
    const { w: ew, h: eh } = SB.emoteSize(name);
    const em = SB.emoteEl(name, Math.min(EH, MAXW * eh / ew));
    em.classList.add('em');
    em.style.left = `${-parseFloat(em.style.width) / 2}px`;
    if (w.em.style.getPropertyValue('--rb')) em.style.setProperty('--rb', w.em.style.getPropertyValue('--rb'));
    w.em.replaceWith(em);
    w.em = em;
    w.emName = name;
    w.emW = parseFloat(em.style.width) || EH;
    w.emH = parseFloat(em.style.height) || EH;
    SB.faceEmote(em, name, 1);
    if (w.dozing) SB.sleepEmote(em, name, true);
    placeItem(w);
    checkAvatar(w);
    gild(w, forceGold);
  }
  function heistGold(w, portrait) {
    delete w.kernelFace;
    // Retain the exact golden cell for this visit.
    if(portrait)w.heistFace='img:'+portrait;
    if(w.emName==='glorp'&&w.rare==='gold')return;
    w.aura?.remove();
    w.aura=null;
    w.el.classList.remove('purple');
    w.nm.classList.remove('gold','purple');
    delete w.rare;
    delete w.gold;
    delete w.goldSay;
    reeduSetEmote(w,'glorp',true);
  }
  // After the show (owner, 16 Nov 2026): the new Pepe gets up from the front row (Yee only) and goes to another seat;
  // in a full hall it walks up to a seated non-Pepe, kicks them, and sits in their seat while they leave the cinema.
  // plan: { seat: room seat id, kick: nick or null } from the room (every screen the same); without the room this
  // screen picks it the same way (reeduPlan).
  // every Pepe-type DGG emote (green frog faces, picked by looking at all 325 DGG emotes, 16 Nov 2026): a converted Pepe
  // never kicks one of these out of their seat (owner: "only non pepe") (the same list as shared/room.js PEPE_LOOK)
  const PEPE_LOOK = new Set([...Object.values(PEPE_OF),
    'ALO', 'CamOnIngerland', 'ChokeDank', 'COGGERS', 'COPIUM', 'DankWave', 'DinkDonk', 'FeelsBadMan', 'FeelsBirthdayMan', 'FeelsGimiMan', 'FeelsGoodMan', 'FeelsOkayMan', 'FeelsOrbMan', 'FeelsStrongMan', 'FeelsWeirdMan', 'Fishge', 'FLIPMYBURGER', 'GAMBA', 'guh', 'Hmm', 'KEK', 'Looking', 'MILKERINO', 'monkaS', 'monkaSMEGA', 'monkaVIRUS', 'nathanPEPE', 'NODDERS', 'NOPERS', 'NoThanks', 'OhBrother', 'OkaygeBusiness', 'PARDNER', 'peepoHug', 'peepoRiot', 'peepoShy', 'PEPE', 'PepeHands', 'pepeJAM', 'PepeLaugh', 'pepeMODS', 'pepeSmug', 'PepeSteer', 'pepeW', 'pepoComfy', 'PepoG', 'PepOk', 'PepoPunch', 'PepoThink', 'PepoTurkey', 'PepoTurtle', 'PepoWant', 'POGGERS', 'REE', 'Smadge', 'smolguh', 'Stare', 'Susge', 'TeddyPepe', 'widepeepoHappy']);
  const isPepeLook = (name) => !!name && (PEPE_LOOK.has(name) || /pep[eo]/i.test(name));
  function westernCast(pool,first,second){
    const pair=[];
    for(const [team,pick] of [['Pepe',first],['Yee',second]]){
      const eligible=pool.filter(w=>westernTeam(w.emName)===team);
      const originals=eligible.filter(w=>w.emName===team.toUpperCase());
      const preferred=originals.length?originals:eligible;
      const awake=preferred.filter(w=>!w.dozing);
      const choices=awake.length?awake:preferred;
      const guest=pick?eligible.find(w=>w.nick===pick):choices[Math.floor(Math.random()*choices.length)];
      if(!guest)return [];
      pair.push(guest);
    }
    return pair;
  }
  function westernTeam(name){
    if(!name)return '';
    if(YEE_EMOTES.has(name)||Object.hasOwn(PEPE_OF,name)||/yee/i.test(name))return 'Yee';
    return isPepeLook(name)||/peepo/i.test(name)?'Pepe':'';
  }
  const seatId = (x) => `${x.row.name}:${x.block}:${x.u}`;
  function reeduPlan(w) {
    if (!w.sitting || !w.seat || w.seat.row !== rows[0]) return null;
    const cur = w.seat, ri = (x) => rows.indexOf(x.row);
    const dist = (x) => Math.abs(x.u - cur.u) + Math.abs(ri(x) - ri(cur)) * 1.5;
    const free = seats.filter((x) => x.row !== rows[0] && !x.taken).sort((a, b) => dist(a) - dist(b));
    if (free.length) return { seat: seatId(free[0]) };
    const vs = [...walkers.values()].filter((v) => v !== w && v.sitting && v.seat && v.seat.row !== rows[0] && !v.out && !v.leaving
      && !v.jan && !v.usher && !v.crew && !isPepeLook(v.emName) && !v.reeducated);
    const v = vs[Math.floor(Math.random() * vs.length)];
    return v ? { seat: seatId(v.seat), kick: v.nick, kickSeed: v.visitSeed } : null;
  }
  // the visit the room sent away, never a later one of the same person
  const kickedVisit = (plan, seed) => plan.kickSeed == null || seed == null || seed === plan.kickSeed;
  function reeduVictim(plan) { const v = plan?.kick && walkers.get(plan.kick.toLowerCase()); return v && kickedVisit(plan, v.visitSeed) ? v : null; }
  function dropKicked(plan) { const key = plan.kick.toLowerCase(); for (let i = arrivals.length - 1; i >= 0; i--) if (arrivals[i].nick.toLowerCase() === key && kickedVisit(plan, arrivals[i].seed)) arrivals.splice(i, 1); }
  // whoever the room moved out for a Reeducate goes in any case, also when the Pepe can't come over any more
  function reeduLetGo(plan) {
    if (!plan?.kick) return;
    const v = reeduVictim(plan);
    dropKicked(plan);
    if (v && !v.jan && !v.usher && !goingAway(v)) v.pendingOut = 'kicked';
  }
  function reeduMove(w, plan) {
    if (optionalMovesPaused() && walkers.get(w.key) === w) { w.pendingReeduMove = plan; return; }   // a show is on: afterwards
    const s = plan && seatById(plan.seat);
    const v = reeduVictim(plan);
    if (plan?.kick) dropKicked(plan);
    // The room has moved them both already. Whoever can't play it now (a popcorn run, still walking in) follows once
    // they sit: else the one kicked stayed here for good, in a seat the room gives to someone else.
    const later = () => {
      if (v && !v.jan && !v.usher && !goingAway(v)) v.pendingOut = 'kicked';
      if (s && walkers.get(w.key) === w && !goingAway(w) && w.seat !== s) w.pendingSeat = s;
    };
    if (!s || walkers.get(w.key) !== w || !w.sitting || w.out || w.leaving || w.seat === s) { later(); return; }
    const victim = v && v.seat === s && v.sitting && !v.out && !v.leaving ? v : null;
    if (victim) s.taken = false;   // (moveSeat wants it free; the victim keeps a copy of it to walk out from)
    if (s.taken || !moveSeat(w, s)) { if (victim) s.taken = true; later(); return; }
    startFollow(w, true);   // the camera goes along
    if (director.follow) director.follow.reeduWalk = true;
    const held = () => director.follow?.w === w && director.follow.reeduWalk;
    let kicked = !victim;
    if (victim) w.reeduOpen = plan;   // (removed on the way over: the victim leaves all the same)
    const t = setInterval(() => {
      if (walkers.get(w.key) !== w || w.out || w.leaving) { clearInterval(t); if (!kicked) reeduLetGo(plan); return; }
      if (!kicked) {
        const near = Math.hypot(w.pos[0] - victim.pos[0], w.pos[1] - victim.pos[1]) < 0.95;   // (right beside them, in their row)
        if (!near) return;
        if (optionalMovesPaused()) { w.wait = Math.max(w.wait || 0, .2); return; }
        kicked = true;
        w.reeduOpen = null;
        if (walkers.get(victim.key) !== victim || victim.out || victim.leaving) return;
        // the kick: the Pepe stops, swings, "get out"; the one kicked jolts out of the seat and walks out of the cinema
        w.wait = 1.8;
        w.bod.classList.remove('reedu-kick'); void w.bod.offsetWidth; w.bod.classList.add('reedu-kick');
        say(w, [{ t: 'text', v: 'get out' }]);
        SB.faceEmote(w.em, w.emName, P(...victim.pos)[0] - P(...w.pos)[0]);
        victim.bod.classList.add('reedu-kicked');
        goingOut(victim, '👢 KICKED OUT');
        setTimeout(() => {
          victim.bod.classList.remove('reedu-kicked');
          if (walkers.get(victim.key) !== victim || !victim.sitting) return;
          standUp(victim);
          victim.seat = { ...s, taken: false };   // (their exit frees this copy, not the Pepe's new seat)
          s.taken = [...walkers.values()].some((o) => o.seat === s);   // (free again if the Pepe was removed meanwhile)
        }, 650);
        return;
      }
      if (w.sitting) {   // in the new seat: the camera lets go a moment later
        clearInterval(t);
        if (held()) director.follow.endAt = performance.now() + 2500;
      }
    }, 100);
  }
  // to: the Pepe the room chose (every screen the same); without the room (local walk-ins) this screen's map
  function reeducate(key, to, plan) {
    const w = walkers.get(key);
    if (!w || w.reeducating) return false;
    const target = to || PEPE_OF[w.emName];
    if (!target) return false;
    if (plan === undefined) plan = reeduPlan(w);   // (no room: this screen picks)
    if (optionalMovesPaused()) { w.pendingReeducation = { target, plan }; return true; }   // a show is on: afterwards
    w.reeducated = true;
    // the screen shots are running, or they're not in the hall right now: just the new look (and the seat change)
    if (shotsActive || shotCam || w.out || w.leaving || w.seen === false) { reeduSetEmote(w, target); reeduMove(w, plan); return true; }
    reeduStyles();
    w.reeducating = true;
    w.reeduOpen = plan;
    if (w.dozing) doze(w, false);
    w.lastMsg = performance.now();
    w.dozeK = 0;
    startFollow(w, true);
    if (director.follow) Object.assign(director.follow, { reedu: true, z: clamp(director.zoom * 1.35, 1.6, 4), endAt: performance.now() + REEDU.total });
    const live = () => walkers.get(key) === w;
    setTimeout(() => {
      if (!live()) return;
      w.bod.classList.add('reedu-decay');
      say(w, [{ t: 'text', v: 'oh no' }]);
      // other people's speech keeps off the swelling emote
      const sp = reeduSpot(w);
      reeduKeep([sp.x - 70 * sp.k, sp.foot - (sp.foot - sp.top) * 2.7, sp.x + 70 * sp.k, sp.foot + 8], REEDU.decay + 900);
    }, REEDU.arrive);
    setTimeout(() => {
      if (!live()) return;
      w.bod.classList.remove('reedu-decay');
      dropBubble(w);   // (the "oh no" goes with the old emote)
      reeduBurst(w);
      reeduSetEmote(w, target);
      w.bod.classList.add('reedu-arrive');
    }, REEDU.burst);
    setTimeout(() => { if (live()) reeduWin(w); }, REEDU.win);
    setTimeout(() => {
      w.reeducating = false;
      w.bod.classList.remove('reedu-arrive');
      if (director.follow?.w === w && director.follow.reedu) endFollow();
      w.reeduOpen = null;
      if (live()) reeduMove(w, plan);   // out of the front row: a free seat, or someone else's
    }, REEDU.total);
    return true;
  }
  // ===== end REEDUCATE ==========================================================================================
  // The wide shot's own zoom (owner, 11 Nov 2026): 1 = the whole scene, more = the wide shot sits that much closer,
  // on the same centre. ?widezoom=<1-1.6>, live from the panel ("Wide shot zoom").
  let WIDE_Z = clamp(Number(q.get('widezoom')) || 1, 1, 1.6);
  // Brief 102: while a screen shot runs, the shots' player holds this camera (eased onto the Film framing before T1,
  // the wide view under T3); null = the director as usual
  let shotCam = null;
  let shotsActive = false;   // a shot is being prepared or plays: no glow/beam/dust, no bubbles, no automatic follows
  let shotFades = [];        // the aisle lights' and flashlight's fade-outs while shots run (DD_AUD.shotsOn)
  function stepShotCamera(now) {
    if (director.follow) director.follow = null;
    let [x, y, z] = shotCam.to;
    if (shotCam.mode === 'ease') {
      const f = shotCam.from, t = clamp((now - shotCam.t0) / shotCam.dur, 0, 1), e = t * t * (3 - 2 * t);
      z = f[2] * Math.pow(z / f[2], e);
      x = clamp(f[0] + (x - f[0]) * e, 960 / z, 1920 - 960 / z);
      y = clamp(f[1] + (y - f[1]) * e, 540 / z, 1080 - 540 / z);
      if (t >= 1) { [x, y, z] = shotCam.to; shotCam.mode = 'lock'; const done = shotCam.done; shotCam.done = null; done?.(); }
    }
    Object.assign(cam, { x, y, z, vx: 0, vy: 0, vz: 0 });
    const key = `translate(${(960 - cam.x * cam.z).toFixed(2)}px, ${(540 - cam.y * cam.z).toFixed(2)}px) scale(${cam.z.toFixed(4)})`;
    if (key !== cam.key) { cam.key = key; camEl.style.transform = key; }
    sendScreen();
    applyArtRes();
  }
  // A phone cue may start only from a wide shot. Remember that it
  // acquired one before following the patrol during its own wait.
  let phoneApproach=false;
  const phoneWide = () => Math.abs(cam.z-WIDE_Z)<.025;
  function stepCamera(dt) {
    if (tunnelShot && !tunnelShot.lotr) { stepTunnelCamera(performance.now(), dt); return; }
    if(window.worldHall?.agents?.castLocked)return;
    const now = performance.now();
    if (shotCam) { stepShotCamera(now); return; }
    const f = director.follow;
    let tx = 960;
    let ty = 540;
    let tz = WIDE_Z;
    if (f && !f.manual && onScreen(now)) endFollow();
    else if (f) {
      const w = f.w;
      // a seated chatter: the director's own follow lets go after 3 s; one asked for by hand (a name in the panel, "follow
      // someone") stays on them a while, also when they were already sitting (owner, 15 Nov 2026)
      const atSeat = w.sitting || w.passStage === 'outside';
      if (!f.endAt && (atSeat || !walkers.has(w.key) || now - f.since > 150000)) f.endAt = now + (atSeat ? (f.manual ? MANUAL_HOLD : 3200) : 0);
      if (f.endAt && now >= f.endAt) endFollow();
      else {
        const pos = w.passStage === 'outside' ? [w.seat.u, w.seat.v + SIT_DV, w.seat.z + SIT_Z] : w.seen === false ? [2.1, 9.4, 8] : w.pos;
        const [x, foot] = P(...pos);
        const y = foot - w.emH * 0.7;
        // lead the shot a little in the walking direction (smoothed velocity)
        if (f.lx != null && dt > 0) {
          f.ax = f.ax * 0.9 + ((x - f.lx) / dt) * 0.1;
          f.ay = f.ay * 0.9 + ((y - f.ly) / dt) * 0.1;
        }
        f.lx = x;
        f.ly = y;
        f.tx = x + clamp(f.ax * 0.35, -60, 60);
        f.ty = y + clamp(f.ay * 0.35, -40, 40);
        tx = f.tx; ty = f.ty; tz = f.z || director.zoom;
      }
    }
    // a slow push onto the screen; the film outro is the same slow pull back out to the wide shot
    if (director.outro && (director.follow || onScreen(now))) director.outro = false;
    const slow = !director.follow && (onScreen(now) || director.outro);
    if (slow && !director.outro) [tx, ty, tz] = screenShot();
    const eventCamera = !f && !slow && (!reducedMotion.matches && show.discussion && !$('ps-notice').hidden ? screenShot() : preshowEvents?.camera());
    if (eventCamera) [tx, ty, tz] = eventCamera;
    const event = preshowEvents?.playing() && preshowEvents.status().event;
    if (eventCamera && event === 'popcorn-pass') { tz=3.55; ty-=25; }
    // The live beach ball is placed in the screen overlay before this
    // step. Invert that same transform to track its world-space arc.
    const ball = !f && !slow && !reducedMotion.matches && event === 'beach-ball' &&
      document.querySelector('.festival-beach-ball');
    // Hold the same zoom between contacts, including the toss and exit.
    if (ball) tz=2.65;
    if (ball && ball.style.transform) {
      const p=new DOMMatrix(ball.style.transform);
      const m=new DOMMatrix(getComputedStyle($('cam')).transform);
      const target=m.inverse().transformPoint({x:p.e+parseFloat(ball.style.width)/2,y:p.f+parseFloat(ball.style.height)/2});
      if (Number.isFinite(target.x+target.y)) { tx=target.x; ty=target.y+44; }
    }
    // Follow the usher's walk until the first phone lights. Blend into
    // the shared reveal instead of pulling back out to its wide start.
    // A manual cue may wait for the patrol to finish its current leg.
    // Frame that approach too, without starting a check or moving the usher.
    const waiting = !event && show.phase==='dim' && dark() &&
      preshowEvents?.wantsPhoneCheck() && preshowEvents.status().cue?.state==='waiting';
    phoneApproach=!!(waiting && !f && !slow && !reducedMotion.matches && (phoneApproach || phoneWide()));
    const approach = !f && !slow && !reducedMotion.matches &&
      (phoneApproach || (event==='phone-check' && usher?.task==='phone-check')) &&
      (usher?.seen && usher.pos || [2.1,9.4,8]);
    if (approach) {
      const [x,y]=P(...approach);
      const blend=eventCamera ? clamp((tz-1)/.9,0,1) : 0;
      tx=x+(tx-x)*blend; ty=y-45+(ty-y+45)*blend; tz=Math.max(1.9,tz);
    }
    const lead = !f && !slow && !ball && !eventCamera && !reducedMotion.matches && aisleLead();
    if (lead && lead.key !== '#interval-ices') {
      // Hold on the mouth while the runner is below the seats. Do not pan
      // through the audience in pursuit of a hidden face.
      const [x,y] = lead.seen ? P(...lead.pos) : P(2.1,9.4,8);
      tx = x + (lead.inCorr ? 64 : 0);
      ty = y - 32;
      tz = lead.seen ? (lead.inCorr ? 1.85 : 2.35) : 1.6;
    }
    const fit = (c, half, size) => clamp(c, half, size - half);
    tx = fit(tx, 960 / tz, 1920);
    ty = fit(ty, 540 / tz, 1080);
    const zT = slow ? 3.5 : ball ? .32 : eventCamera || approach ? .86 : 1.5;
    const pT = slow ? 3.5 : ball ? .24 : director.follow || lead || eventCamera || approach ? .75 : 1.4;
    [cam.z, cam.vz] = damp(cam.z, cam.vz, tz, zT, dt);
    breathZoom = cam.z;
    [cam.x, cam.vx] = damp(cam.x, cam.vx, tx, pT, dt);
    [cam.y, cam.vy] = damp(cam.y, cam.vy, ty, pT, dt);
    cam.x = fit(cam.x, 960 / cam.z, 1920);
    cam.y = fit(cam.y, 540 / cam.z, 1080);
    if (director.outro && Math.abs(cam.z-WIDE_Z)<.001 && Math.hypot(cam.x-960,cam.y-540)<1) director.outro=false;
    // a bad target must never freeze the camera for good (a NaN never leaves the springs; the lobby had one): wide shot
    if (![cam.x, cam.y, cam.z].every(Number.isFinite)) { Object.assign(cam, { x: 960, y: 540, z: 1, vx: 0, vy: 0, vz: 0 }); endFollow(); }
    // (Tried and dropped, perf 9 Nov, camahead_ab_9nov.txt: also handing the compositor the spring's next 6 frames as
    // an animation, so a frame that waits for a room update's raster still moves the camera. Twice the raster tasks,
    // +300 ms style per 7.5 s, more late frames, and no fewer held frames.)
    publishCamera();
  }
  function publishCamera() {
    const key = `translate(${(960 - cam.x * cam.z).toFixed(2)}px, ${(540 - cam.y * cam.z).toFixed(2)}px) scale(${cam.z.toFixed(4)})`;
    if (key !== cam.key) { cam.key = key; camEl.style.transform = key; }
    sendScreen();
    applyArtRes();
  }
  // back to the default view, off the cinema screen too (as the room does): follows can go on
  function wideShot() {
    director.wantNext = false; director.screenAt = 0; director.outro = false; endFollow();
    if (show.shot === 'screen' || (show.phase === 'film' && show.shot === 'push')) { show.shot = 'outro'; applyPhase(); }
  }
  function stepTunnelCamera(now, dt) {
    const { w, inside, returnAt, returnPace, kernel } = tunnelShot;
    const after = returnAt ? (now - returnAt) / 1000 : null;
    // Settle on the doorway while the departing guest is under the seating.
    const onDoor = w.tunnelHidden || w.inCorr || (w.seen === false && w.pos[1] >= (after == null ? 9.4 : 11));
    const close = onDoor || (after != null && after < 3);
    const [u, v, z] = inside;
    let spot = close ? [u + .26, v - .35, z] : w.seen === false ? [2.1, 9.4, 8] : w.pos;
    let zoom = close ? 3.65 : 2.35;
    let headroom = 44;
    if (after >= 3.2) w.pace = returnPace;
    if (kernel && after >= .9 && after < 3.2) {
      const t = clamp((after - .9) / 2.3, 0, 1);
      const slide = clamp(t / .28, 0, 1);
      const climb = clamp((t - .28) / .72, 0, 1);
      // Leave room for the kernel's radius against the corridor's inner wall at u=.35.
      kernel.move(u + (.405 - u) * slide, v - .23, z + 5 + 189 * Math.pow(climb, 1.16), t * 22);
      spot = [u - .4, v - .2, z];
      zoom = 4.6;
      headroom = -18;
    } else {
      kernel?.hide();
      if (after >= 3 && after < 5) zoom = 2.05;
    }
    const [x, y] = P(...spot);
    [cam.z, cam.vz] = damp(cam.z, cam.vz, zoom, .7, dt);
    const midX = clamp(x, 960 / cam.z, 1920 - 960 / cam.z);
    const midY = clamp(y - headroom, 540 / cam.z, 1080 - 540 / cam.z);
    [cam.x, cam.vx] = damp(cam.x, cam.vx, midX, .48, dt);
    [cam.y, cam.vy] = damp(cam.y, cam.vy, midY, .48, dt);
    cam.x = clamp(cam.x, 960 / cam.z, 1920 - 960 / cam.z);
    cam.y = clamp(cam.y, 540 / cam.z, 1080 - 540 / cam.z);
    breathZoom = cam.z;
    publishCamera();
  }
  // keys work while the page has focus (OBS: right-click the source -> Interact)
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;   // the browser's own shortcuts (these reach every screen)
    const k = e.key.toLowerCase();
    if (tunnelShot) {
      if (k === 'escape') window.worldHall.agents?.stop();
      return;
    }
    if (k === 'f') { if (inRoom()) tellRoom('next'); else director.wantNext = true; }
    else if (k === 'r') followSomeone();
    else if (k === 'w' || k === 'escape') {
      if (usher?.task === 'phone-check' || preshowEvents?.camera()) preshowEvents.interrupt();
      wideShot();
      if (k === 'w') tellRoom('wide');
    }
    else if (k === 'd') { director.on = !director.on; tellRoom('director', undefined, undefined, { on: director.on }); }
  });

  // ---------- control panel (control.html) through the standby server ----------
  function movementOf(w) {
    if (w.jan || w.usher || w.labExtra || w.tunnelCast || w.digActor) return;
    if (w.passStage === 'outside') return 'away';
    if (w.leaving || w.out || w.passStage === 'leaving') return 'leaving';
    if (w.walkingIn || w.passStage === 'returning') return 'walking';
  }
  function statusOf(w) {
    if (w.tunnelCast) return 'tunnel event';
    if (w.passStage) return ({leaving:'stepping out', outside:'outside on re-entry pass', returning:'returning to seat'})[w.passStage];
    if (w.usher) return w.task === 'kick' ? 'usher, kicking someone out' : w.task === 'spot' ? 'usher, going to a talker' : w.leaving ? 'usher, leaving' : 'usher';
    if (w.jan) return w.task === 'escort' ? 'janny, escorting' : w.task === 'shush' ? 'janny, shushing' : w.leaving ? 'janny, clocking off' : 'janny';
    if (w.out) return w.outWhy === 'kicked' ? 'kicked by the usher' : w.outWhy === 'home' ? 'heading home' : w.sitting ? 'banned/muted, waiting for a janny' : 'banned/muted, leaving';
    return w.sitting ? `seat ${w.seat.row.name}${w.dozing ? ', dozing' : ''}` : w.leaving ? (hall.snacker === w ? 'getting popcorn' : 'leaving') : w.seen === false ? 'tunnel' : 'walking in';
  }
  // ---------- panel settings (control.html "Scene settings", shared/settings.js; 7 Nov 2026) ----------
  // The URL options are the defaults. The server remembers what the panel changed and sends this scene's settings
  // to every auditorium screen ({cmd: 'settings', values}), also right after it connects, so a reload keeps them; a
  // setting the panel clears goes back to this screen's URL value. Units as in the panel (seconds/minutes, not ms).
  const SETTINGS = {
    timedEvents: { get: () => timedEventsEnabled, set: (v) => { timedEventsEnabled = !!v; preshowEvents?.setEnabled(timedEventsEnabled); } },
    bubstyle: { get: () => BUB_STYLE, set: (v) => setBubStyle(v) },
    bubmode: { get: () => BUB_MODE, set: (v) => setBubMode(v) },
    bubtime: { get: () => BUB_SECS, set: (v) => { BUB_SECS = clamp(Number(v) || 6, 2, 30); } },
    screen: { get: () => alwaysGreen, set: (v) => { alwaysGreen = !!v; applyPhase(); } },
    slidefade: { get: () => (SEQ_FADE ? 'seq' : 'cross'), set: (v) => setSeqFade(v === 'seq') },
    quakeshake: { get: () => QUAKE_SHAKE_HALL, set: (v) => { QUAKE_SHAKE_HALL = Math.min(1.5, Math.max(0, Number.isFinite(Number(v)) ? Number(v) : 1)); } },
    walkspeed: { get: () => WALK, set: (v) => { WALK = clamp(Number(v) || 1, 0.5, 2); } },
    sitscale: { get: () => SIT_SCALE, set: (v) => { SIT_SCALE = clamp(Number(v) || 1.2, 0.5, 2); } },
    widezoom: { get: () => WIDE_Z, set: (v) => { WIDE_Z = clamp(Number(v) || 1, 1, 1.6); } },
    names: { get: () => NAMES, set: (v) => { NAMES = NAME_MODES.includes(v) ? v : 'recent'; } },
    sitz: {
      get: () => SIT_Z,
      set: (v) => {
        SIT_Z = clamp(Number.isFinite(Number(v)) ? Number(v) : 48, 0, 120);
        for (const w of walkers.values()) if (w.sitting && w.seat && w.pos) w.pos[2] = w.seat.z + SIT_Z;   // the seated move now
      },
    },
    leave: { get: () => LEAVE_MS / 60000, set: (v) => { LEAVE_MS = Number(v) > 0 ? clamp(Number(v), 1, 240) * 60000 : 0; } },
    doze: {
      get: () => DOZE / 1000,
      set: (v) => {
        DOZE = clamp(Number(v) || 600, 10, 7200) * 1000;
        for (const w of walkers.values()) w.dozeAfter = DOZE * rand(0.8, 1.6);   // everyone's clock, not only new arrivals
      },
    },
    chatty: { get: () => CHATTY, set: (v) => { CHATTY = clamp(Number(v) || 3, 2, 20); } },
    phones: { get: () => PHONE_SHARE, set: (v) => { PHONE_SHARE = clamp(Number.isFinite(Number(v)) ? Number(v) : 0.3, 0, 1); } },
    kick: { get: () => KICK, set: (v) => { KICK = clamp(Number.isFinite(Number(v)) ? Number(v) : 0.5, 0, 1); } },
    janidle: { get: () => JAN_IDLE / 1000, set: (v) => { JAN_IDLE = clamp(Number(v) || 600, 20, 3600) * 1000; } },
    janarea: { get: () => JAN_AREA, set: (v) => { JAN_AREA = ['auto', 'screen', 'front', 'all'].includes(v) ? v : 'auto'; } },
  };
  const urlSettings = Object.fromEntries(Object.entries(SETTINGS).map(([k, s]) => [k, s.get()]));
  const currentSettings = () => Object.fromEntries(Object.entries(SETTINGS).map(([k, s]) => [k, s.get()]));
  function applySettings(values, serverTime) {
    CinemaPageLook.update(values, serverTime);
    window.FpsCap?.fromSettings(values?.fps);   // the panel's Frame rate (30 / 60 / uncapped; ?fps= wins)
    const set = values && typeof values === 'object' ? values : {};
    for (const [k, s] of Object.entries(SETTINGS)) {
      const v = Object.hasOwn(set, k) ? set[k] : urlSettings[k];
      if (v === s.get()) continue;
      try { s.set(v); } catch (error) { console.error(`[auditorium] setting ${k}`, error); }
    }
  }
  function control(c, prepared=false) {
    // Older servers broadcast everything. Untargeted commands belong to the lobby, never this scene.
    if (c.page !== 'auditorium' || (c.id && c.id !== pageId)) return;
    const events=window.worldHall?.agents;
    // Reset all: whatever plays or loads stops at once, then everything below applies, in whatever order the two streams arrive
    if (c.startOver) {
      for (const ev of afterSpecial) if (ev.t === 'snapshot') ev.show = ev.director = null;   // (from before the reset)
      for (let i = afterSpecial.length - 1; i >= 0; i--) if (afterSpecial[i].t === 'show') afterSpecial.splice(i, 1);
      if (events && events.status().preload?.state !== 'idle') events.stop();
    }
    if (!prepared && c.cmd === 'houseOut' && events?.active) events.stop();
    if(!prepared&&events?.castLocked && !(c.cmd==='labAgents'&&c.value==='stop') &&
       !['say','add','litter','reset','settings'].includes(c.cmd))return;
    if(events?.request&&!prepared){
      if(c.cmd==='labPrepare'){
        if(!cataclysmActive()&&!events.active){
          const options = ['tunnel','nope'].includes(c.show) ? {music:c.music,track:c.track}
            : c.show==='lotr' ? {music:c.music,sound:c.sound} : c.show==='whiplash' ? {sound:c.sound}
            : c.show==='marauders-map' ? {music:c.music} : {};
          events.request(c.show,c.request,null,options);
        }
        return
      }
      if(c.cmd==='labUnload'){
        const pending=events.status().preload;
        if(!events.active&&pending.id===c.show&&(!c.preloadRequest||pending.request===c.preloadRequest))events.stop();
        return
      }
      const event=c.cmd==='labFeature'?c.show:c.cmd==='labDig'?'dig':c.cmd==='labKiss'?'kiss':c.cmd==='labAgents'&&c.value==='run'?'agent':null;
      if(event){
        if(events.active || Date.now() > (c.until ?? Infinity))return;   // (delivered too late: the server has opened the room again)
        for(const ev of afterSpecial.splice(0))applyRoomEvent(ev);
        if((c.cmd==='labFeature'&&['dig','agent','kiss'].includes(event))||!agentReady(event))return;
        specialActors = null;
        events.request(event,c.request,()=>control(c,true),c);
        return
      }
    }
    if (c.cmd === 'movie' || (c.cmd === 'phase' && !c.stay && phases.includes(c.value))) window.worldHall.scene('auditorium');
    if (c.cmd === 'scene' || c.cmd === 'cut') window.worldHall.scene(c.value);
    if (c.cmd === 'cut-to-cinema' || c.cmd === 'cut-to-lobby') window.worldHall.scene(c.cmd);
    if (['shot','follow','random','next','wide','outro','movie','houseOut','reset'].includes(c.cmd)) preshowEvents?.interrupt();
    const now = performance.now();
    const key = typeof c.nick === 'string' ? c.nick.trim().toLowerCase() : '';
    switch (c.cmd) {
      case 'runEvent':
        if (typeof c.event === 'string' && typeof c.requestId === 'string' && c.requestId.length <= 80)
          preshowEvents?.request(c.event, c.requestId);
        break;
      case 'phase': {
        // Film again after Movie / Film outro / Wide shot: push in now (the lights are already down, so no 10 s wait;
        // Wide shot clears the push, owner 10 Dec 2026)
        const again = c.value === 'film' && show.phase === 'film' && (show.shot !== 'push' || show.lightsOn || !!show.house || !director.screenAt);
        if (c.value === show.phase) { show.lightsOn = false; show.house = ''; }   // the scene's own button sets its lights again
        if (c.value === 'film') { HouseNotice.forget(show); show.screen = 'auto'; show.intermissionUntil = 0; }   // Film puts the film on the screen
        setPhase(c.value, true);
        if (again) { director.screenAt = now; director.outro = false; endFollow(); pushWanted = true; }
        show.shot = 'push';
        break;
      }
      // Movie: the film starts on the screen with no push in (the wide shot stays; follows still work)
      case 'movie': HouseNotice.forget(show); show.intermissionUntil = 0; show.screen = 'auto'; show.house = ''; setPhase('film', true); director.screenAt = 0; director.outro = false; show.shot = 'movie'; applyPhase(); break;
      // the panel's screen picker (the room sends the same as a 'show' event)
      case 'screen': if (screenChoices.includes(c.value)) { HouseNotice.forget(show); show.intermissionUntil = 0; show.screen = c.value; applyPhase(); } break;
      case 'houseNotice': if (HouseNotice.apply(show, c)) applyPhase(); break;
      case 'intermission':
        // A shared room broadcasts one authoritative deadline; isolated and older screens use the local clock.
        if (!(inRoom() && roomHasBreakClock) && [0, 5, 10, 15].includes(c.minutes)) {
          if (c.minutes && show.intermissionUntil) break;
          show.intermissionUntil = c.minutes ? Date.now() + c.minutes * 60000 : 0;
          applyPhase();
        }
        break;
      // Litter off sweeps it up; on again: the clock restarts at the next 60% full house (the room decides it)
      case 'litter': show.litter = !!c.on; if (!inRoom()) show.fullAt = 0; stepLitter(); break;
      // Film outro: the push in reversed - the film keeps playing while the camera eases back out to the wide shot,
      // which then holds for one director interval before the automatic follows resume
      case 'outro':
        director.wantNext = false;
        director.screenAt = 0;
        endFollow();
        director.outro = true;
        director.next = now + director.every * 1000;
        if (show.phase === 'film' || show.shot === 'screen') { show.shot = 'outro'; applyPhase(); }
        break;
      // panel regroup (29 Nov 2026): the camera and the house lights on their own, in any scene
      case 'camera':
        if (c.value === 'screen') {
          director.wantNext = false; director.outro = false; endFollow();
          show.shot = 'screen'; pushWanted = false; applyPhase();   // (pushWanted reset: on the screen at once)
        } else if (c.value === 'out') {
          director.wantNext = false; director.screenAt = 0; endFollow();
          director.outro = true; director.next = now + director.every * 1000;
          if (show.phase === 'film' || show.shot === 'screen') { show.shot = 'outro'; applyPhase(); }
        }
        break;
      case 'house':
        if (!['down', 'up', ''].includes(c.value)) break;
        show.house = c.value; show.lightsOn = c.value === 'up' && show.phase === 'film'; applyPhase();
        break;
      case 'settings': applySettings(c.values, c.serverTime); break;   // the panel's scene settings (on connect and on every change)
      // Brief 102: the screen shots, value 't1' | 't2' | 't3' | 'stop' (shared/aud-shots.js)
      case 'labFeature': {
        const api=window.worldHall.agents;
        if(!api?.loadedShows().includes(c.show)||!agentReady(c.show))break;
        if (c.show === 'tunnel' || c.show === 'lotr') { startTunnel(c, api); break; }
        if (c.show === 'whiplash') { startWhiplash(c, api); break; }
        if (c.show === 'marauders-map') { startMap(c, api); break; }
        if (c.show === 'dementors') { startDementors(c, api); break; }
        const nope = c.show === 'nope';
        const available = nope ? nopePlayers() : availableAudience(c.show==='western').filter(w =>
          w.seat.taken && w.seen !== false && (c.show !== 'ufo' || !/^glorp$/i.test(w.emName)));
        const cast=[];
        const heist=c.show==='heist';
        const pair=c.show==='western'||c.show==='dune-training'||heist;
        let restoreKernel;
        const sorting=c.show==='sorting';
        const slots=sorting&&Array.isArray(c.sortSlots)?c.sortSlots.slice(0,3):[{}];
        if(sorting&&!slots.length)break;
        if(c.show==='kernel'){
          // A local role only. Keep the room assignment and the real chatter's identity intact.
          const pick=list=>list[Math.floor(Math.random()*list.length)];
          const previous=[...walkers.values()].find(w=>w.movieCritic);
          let actor=c.first?available.find(w=>w.nick===c.first):available.find(w=>w.movieCritic);
          if(c.first&&!actor)break;
          let extra=false;
          if(!actor){
            const empty=seats.filter(s=>!s.taken&&!arrivals.some(a=>a.seat===s.row.name+':'+s.block+':'+s.u));
            const seat=pick(empty);
            if(seat){
              const nick='MovieCritic';
              const key='#moviecritic';
              if(walkers.has(key))break;
              const bot=makeWalker(shortMsg({nick,seed:927,color:'#ffd392',tokens:[],emote:'Pointless',carried:'popcorn'}));
              bot.key=key;
              bot.labExtra=bot.criticBot=extra=true;
              bot.phone?.remove();bot.phone=null;
              bot.sitting=bot.seen=seat.taken=true;
              bot.seat=seat;bot.alpha=1;
              bot.el.classList.add('sit');
              bot.pos=[seat.u,seat.v+SIT_DV,seat.z+SIT_Z];
              rowLight(bot);SB.faceEmote(bot.em,bot.emName,1);placeItem(bot);
              walkers.set(key,bot);
              actor=bot;
            }else actor=pick(available);
          }
          if(!actor)break;
          const oldRole=actor.movieCritic;
          const prior=actor.item;
          const bucket=prior?.dataset.item==='popcorn'?prior:itemEl('popcorn');
          if(bucket!==prior){
            prior?.remove();
            actor.item=actor.bod.appendChild(bucket);
            placeItem(actor);
          }
          actor.kernelFace='Pointless';
          const undo=()=>{
            if(walkers.get(actor.key)!==actor)return;
            if(extra){removeWalker(actor);return}
            delete actor.kernelFace;
            delete actor.movieCritic;
            if(bucket!==prior&&actor.item===bucket){
              bucket.remove();actor.item=prior;
              if(prior)actor.bod.appendChild(prior);
              placeItem(actor);
            }
          };
          let done=false;
          restoreKernel=completed=>{
            if(done)return;
            done=true;
            if(completed&&walkers.get(actor.key)===actor){
              if(previous&&previous!==actor)previous.movieCritic?.();
              actor.movieCritic=oldRole||undo;
              actor.kernelFace='FeelsOkayMan';
              if(actor.criticBot)reeduSetEmote(actor,'FeelsOkayMan');
            }else if(oldRole)actor.kernelFace='FeelsOkayMan';
            else undo();
          };
          cast.push(actor);
        }else if(sorting){
          const pool=available.filter(w=>!slots.some(q=>q.name===w.nick));
          for(const q of slots){
            const actor=q.name?available.find(w=>w.nick===q.name):pool.splice(Math.floor(Math.random()*pool.length),1)[0];
            if(!actor||cast.includes(actor))break;
            cast.push(actor);
          }
        }else if(pair){
          const duel=c.show==='western'
            ? westernCast(available,c.first,c.second)
            : audiencePair(heist?seatedFeatureGuests():dunePlayers(),c.first,c.second);
          if(duel.length!==2)break;
          cast.push(...duel);
          for(const w of cast)if(w.dozing)doze(w,false);
        }else{
          const pool = nope && !c.first && c.cinematicFit !== false
            ? window.NopeFit.randomPool(available, Array.isArray(c.fitTiers) ? c.fitTiers : undefined, eventEmote).players
            : available.filter(w => (!c.first || w.nick === c.first) &&
              (!nope || ((!c.emote || c.emote === eventEmote(w)) && (c.seed == null || c.seed === w.visitSeed))));
          if (pool.length) cast.push(pool[Math.floor(Math.random()*pool.length)]);
          else if (nope) throw Error(c.first ? 'That guest or emote changed. Check the cast and try again.'
            : 'No available target in the selected tiers. Enable another tier or pick a chatter.');
        }
        if(cast.length!==(sorting?slots.length:pair?2:1))break;
        const homes=cast.map(w=>w.seat);
        const nopeEmote = nope ? eventEmote(cast[0]) : null;
        const valid=()=>agentReady(c.show)&&cast.every((w,i)=>walkers.get(w.key)===w&&!w.out&&!w.leaving&&!w.dozing&&
          (!nope || eventEmote(w) === nopeEmote) &&
          (w.jan ? c.show==='dune-training'&&jannies.get(w.key)===w&&freeJanny(w, true)&&w.mopUntil :
           w.seat===homes[i]&&w.seat.taken&&availableGuest(w)));
        const eventOptions={id:c.show,memory:c.memory,cast,...(sorting?{
          houses:slots.map(q=>['PEPE','YEE'].includes(q.house)?q.house:Math.random()<.5?'PEPE':'YEE'),
          finishSorting(results){
            if(!c.sortChange||!valid())return;
            cast.forEach((w,i)=>{
              delete w.kernelFace;
              reeduSetEmote(w,results[i]);   // (a costume: the seat stays the one the room gave them)
            });
          }
        }:{}),...(c.show==='horizon'?{
          music:c.music!==false,
          seatName:homes[0].row.name+String(1+seats.filter(s=>s.row===homes[0].row&&s.u>homes[0].u).length)
        }:c.show==='kernel'?{music:c.music!==false,restoreKernel}:['dune-training','cctv','western','oz','nope'].includes(c.show)?{music:c.music!==false}:{}),guests:available.map(w=>w.emName),hire:['horizon','nope'].includes(c.show),releaseSeat(){
          if(c.show==='horizon'||c.show==='nope'){
            const person=cast[0];
            if(walkers.get(person.key)!==person||person.seat!==homes[0]||person.out||person.leaving)return;
            if(c.show==='nope'&&(!person.sitting||!person.seat?.taken))return;
          }else return;
          const w=cast[0];if(!w.labExtra)tellRoom('kicked',w,'kicked');
          removeWalker(w, true);
        },previewGlorp(on){
          const person=cast[0];
          if(!on){delete person.ufoFace;return}
          const {w,h}=SB.emoteSize('glorp'),height=Math.min(EH,MAXW*h/w);
          person.ufoFace={width:height*w/h,height};
        },previewGold(portrait){
          if(!heist)return;
          const person=cast[0];
          if(portrait){
            person.heistPreviewFace='img:'+portrait;
            glRoom.emotes.ensure(person.heistPreviewFace);
          }else delete person.heistPreviewFace;
        },transform(portrait){
          const person=cast[0];
          if(heist&&walkers.get(person.key)===person&&person.seat===homes[0]&&
             person.seat.taken&&person.sitting&&!person.out&&!person.leaving)heistGold(person,portrait);
          // A director phase change can revoke launch eligibility during the shot.
          if(c.show==='ufo'&&walkers.get(person.key)===person&&person.seat===homes[0]&&
             person.seat.taken&&person.sitting&&!person.out&&!person.leaving){
            delete person.kernelFace;
            reeduSetEmote(person,'glorp');
          }
        },paths:cast.map(w=>w.jan?janToJ(w):exitRoute(w.seat)),winner:[0,1].includes(c.winner)?c.winner:Math.floor(Math.random()*2),sound:c.sound!==false,voice:c.voice!==false,scare:!!c.scare};
        let started;
        try{started=api.run(true,null,valid,false,false,null,null,eventOptions)}
        finally{if(!started)restoreKernel?.()}
        break;
      }
      case 'labKiss':startKiss(c);break;
      case 'labRetryDig': window.worldHall.agents?.retryDig();break;
      case 'labTestFill': {
        if(!agentReady()||window.worldHall.agents?.status().active)break;
        const reserved=new Set(arrivals.map(a=>a.seat));
        for(const w of walkers.values()){
          for(const s of [w.pendingSeat,w.fallbackSeat])if(s)reserved.add(seatId(s));
        }
        const open=seats.filter(s=>!s.taken&&!reserved.has(seatId(s)));
        const need=Math.round(seats.length*.9)-seats.filter(s=>s.taken).length;
        if(need<=0)break;
        const shuffle=a=>{
          for(let i=a.length-1;i>0;i--){
            const j=Math.floor(Math.random()*(i+1));
            [a[i],a[j]]=[a[j],a[i]];
          }
          return a;
        };
        const front=open.filter(s=>s.row===rows[0]);
        const rest=shuffle(open.filter(s=>s.row!==rows[0]));
        const yee=shuffle(['YEE','YeeSmug','YEEHAW','YeeLaugh','YeeMODS','nathanYee','TeddYEE','ComfYEE'].filter(n=>YEE_EMOTES.has(n)));
        const regular=shuffle('WEOW PEPE DANKMEMES LUL OMEGALUL FeelsStrongMan DuckerZ PepoG Pog monkaS HMMSTINY FeelsGoodMan PepeHands catJAM PepeLaugh pepeSmug ComfyCat nathanPEPE DERPSTINY DISGUSTINY FeelsBadMan GODSTINY CUTESTINY ALO AYAYA ASLAN BEARSLEEP BoomerSippy CINEMA Clueless COGGERS ComfyFerret DinkDonk FeelsBirthdayMan FerretLOL Fishge FourHead FrankerZ GRUG HACKERMAN JARVIS KEK Kappa Looking NODDERS PARDNER PepoPunch PepoTurkey POGGERS RATTED SHRUGSTINY Smadge SoDoge Stare TeddyPepe WAOW YIKESTINY ZOOMER ComfyDog fishEZ widepeepoHappy'.split(' '));
        front.concat(rest).slice(0,need).forEach((seat,i)=>{
          const j=seats.indexOf(seat);
          let nick='Rehearsal'+(j+1);
          while(walkers.has(nick.toLowerCase()))nick+='x';
          const emote=i<front.length?yee[i%yee.length]:regular[(i-front.length)%regular.length];
          if(seatNow({nick,seed:135+j*41,color:'#fff',tokens:[],emote,seat:seatId(seat)})){
            const w=walkers.get(nick.toLowerCase());
            w.labExtra=w.testSeat=true;
          }
        });
        break;
      }
      case 'labCrowdClear': {
        if(window.worldHall.agents?.status().active)break;
        for(const w of [...walkers.values()])if(w.testSeat)removeWalker(w);
        break;
      }
      case 'labTestClear': {
        if(window.worldHall.agents?.status().active)break;
        for(const w of [...walkers.values()])if(w.criticBot)removeWalker(w);else w.movieCritic?.();
        break;
      }
      case 'labDig': {
        const list=availableAudience();
        const w=c.nick?list.find(p=>p.key===key):list[Math.floor(Math.random()*list.length)];
        if(!w||!agentReady())break;
        const home=[...w.pos],seat=w.seat,route=exitRoute(seat);
        const aisle=route[1][0],path=[home,route[0]];
        if(route[0][1]>4.15)path.push(...route.slice(1,route.findIndex((p,i)=>i>0&&p[1]<=4.15)+1));
        else path.push(route[1]);
        path.push([aisle,1.55,34],[9.3,1.55,34]);
        let committed=false,started=false;
        const present=()=>walkers.get(w.key)===w&&!w.out&&!w.leaving;
        function release(returnViaDoor){
          if(!started||!present())return;
          started=false;
          w.digActor=false;w.reeducating=false;w.digHidden=false;
          if(returnViaDoor){
            w.sitting=false;w.seen=false;w.alpha=0;w.el.classList.remove('sit');
            enterVia(w,routeTo(seat));rowLight(w);
          }else{
            w.sitting=true;w.el.classList.add('sit');w.pos=home;rowLight(w);placeItem(w);
          }
        }
        const run = window.worldHall.agents?.run(true,null,()=>agentReady()&&present()&&w.seat===seat&&availableGuest(w),false,false,{
          nick:w.nick,path,sound:c.sound!==false,localTrack:c.music!==false,respawn:!!c.respawn,
          move(p){
            if(!present())return;
            if(!started){started=true;w.digActor=true;w.reeducating=true;w.sitting=false;w.el.classList.remove('sit');rowLight(w)}
            w.pos=p;
          },
          hide(){w.digHidden=true},
          die(){
            if(committed||!present())return;
            committed=true;
            if(!c.respawn){
              if(!w.labExtra)tellRoom('kicked',w,'kicked');
              removeWalker(w, true);started=false;
            }
          },
          returnGuest(){if(c.respawn)release(true)},
          restore(){release(committed&&c.respawn)}
        });
        if (run) specialActors = new Set([w]);
        break;
      }
      case 'labAgents':
        if(c.value==='stop')window.worldHall.agents?.stopRun(c.runRequest);
        else if(c.value==='run')window.worldHall.agents?.run(!!c.soft,()=>{
          const crowd=availableAudience().sort((a,b)=>a.pos[0]-b.pos[0]);
          const n=Math.min(11,crowd.length);
          for(let i=0;i<n;i++){
            const w=crowd[Math.floor((i+.5)*crowd.length/n)];
            w.bounce=1;
          }
        },agentReady,c.sound!==false,c.music===true);
        break;
      case 'crowdAction': startReaction(c.value); break;
      case 'shot': window.DD_SHOTS?.command(c.value); break;
      case 'phaseAuto':
        show.auto = !!c.on;
        show.completedAt = show.auto && show.download.completed ? now : 0;
        autoPhase(now);
        break;
      case 'follow': followSomeone(key); break;
      case 'random': if (!inRoom()) followSomeone(); break;   // the room picks one nick for every screen
      case 'next': if (!inRoom()) director.wantNext = true; break;   // the room flags the next arrival
      case 'wide': wideShot(); break;
      case 'director': director.on = !!c.on; if (director.on) director.next = Math.min(director.next, now + 20000); break;
      case 'every': if (Number.isFinite(+c.value)) director.every = clamp(+c.value, 30, 1800); break;
      case 'zoom': if (Number.isFinite(+c.value)) director.zoom = clamp(+c.value, 1.2, 3); break;
      // House lights up while the film keeps playing (on: false dims them again)
      case 'lights': show.lightsOn = !!c.on && show.phase === 'film'; show.house = show.lightsOn ? 'up' : ''; applyPhase(); break;
      // Show over: everyone stands up and leaves, new arrivals wait until the next Seating (on: false stops it)
      case 'houseOut': houseOut = !!c.on; nextLeaver = 0; if (houseOut) closeReentryPasses(); break;
      case 'reset': resetHall(); HouseNotice.apply(show, {withdraw:true}); show.intermissionUntil = 0; applyPhase(); break;
      case 'remove': { const w = walkers.get(key); if (!inRoom() || (w && (w.jan || w.usher || w.visitSeed == null))) removeNick(key); break; }
      case 'reeducate': if (!inRoom()) reeducate(key); break;   // (in the room it comes back as a room event, on every screen)
      case 'add':
      case 'say': {
        if (inRoom()) break;   // the room sends it back as a walk-in, the same on every screen
        const nick = String(c.nick || '').trim().slice(0, 25);
        if (!nick) break;
        const text = String(c.text || '').slice(0, 200);
        const tokens = SB.tokenize(text);
        const look = SB.emotes?.names?.has(c.emote) ? c.emote : null;   // the panel's "looks like" emote
        const emote = look || tokens.find((t) => t.t === 'emote')?.name || Cinema.defaultEmote(nick);
        onMessage({ nick, text, tokens, emote, color: SB.nickColor(nick) });
        break;
      }
      default: break;
    }
  }
  function resetHall() {
    window.worldHall?.agents?.stop();
    afterSpecial.length=0;
    pendingSnapshot = null;
    reaction = null;
    director.outro = false;
    clearLostProperty();
    cleanupGeneration++;
    hall.cleaning = false;
    preshowEvents?.interrupt();
    houseOut = false;
    quakeHall.guests.length = 0; quakeHall.sweeper = null; quakeHall.next = 0;   // (the refugees go with everybody else and come back in their places)
    show.fullAt = 0;   // a reset also sweeps the litter (the room does the same)
    director.wantNext = false;
    endFollow();
    arrivals.length = 0;
    nextArrival = 0;
    for (const w of [...walkers.values()]) removeWalker(w);
    for (const s of seats) s.taken = false;
    bubOrder.length = 0;
    bubLayer.replaceChildren();
    audience();
    doorShot = null;
  }

  // ---------- shared room (web/PLAN-shared-rooms.md, shared/room.js) ----------
  // The server decides who is in the hall, who sits where and who waits outside; this screen draws it. A snapshot
  // (on load and after every reconnect) puts everyone straight into their seat; this screen's own extras (jannies,
  // the usher) stay its own.
  const inRoom = () => !!Cinema.room?.page && Cinema.room.live;
  function tellRoom(cmd, nick, why, more) {
    if (!inRoom()) return;
    const w = typeof nick === 'object' ? nick : null;
    if (w) nick = w.nick;
    fetch('/ctl/cmd', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cmd, page: 'auditorium', nick, seed: w?.visitSeed, why, ...more }), signal: AbortSignal.timeout(3500) }).catch(() => {});
  }
  const shortMsg = (m) => ({ ...m, tokens: shortTokens(m.tokens) });
  // someone already seated in the room: in their seat at once, no walk in
  function seatNow(m) {
    const seat = seatById(m.seat);
    if (!seat || seat.taken) return false;
    seat.taken = true;
    const w = makeWalker(shortMsg(m));
    w.seat = seat;
    w.roomSeat = m.room ? m.seat : null;
    w.sitting = true;
    w.seen = true;
    w.alpha = 1;
    w.el.classList.add('sit');
    rowLight(w);
    w.pos = [seat.u, seat.v + SIT_DV, seat.z + SIT_Z];
    SB.faceEmote(w.em, w.emName, 1);
    placeItem(w);
    walkers.set(w.key, w);
    if (m.steppedOut) { w.passWanted = true; waitOutside(w); }
    return true;
  }
  // the room's screen picker and litter clock (fullAt is server time: shift it by the server's clock offset)
  function roomShow(s, serverNow) {
    if (s.screen === 'notice' && HouseNotice.text(s.noticeText)) {
      show.screen = 'notice'; show.noticeText = HouseNotice.text(s.noticeText);
      show.noticePrevious = screenChoices.includes(s.noticePrevious) ? s.noticePrevious : 'auto';
    } else if (screenChoices.includes(s.screen)) { HouseNotice.forget(show); show.screen = s.screen; }
    if (typeof s.litter === 'boolean') show.litter = s.litter;
    const off = Number.isFinite(serverNow) ? Date.now() - serverNow : 0;
    show.discussion = s.discussion || null;
    roomHasBreakClock = Object.hasOwn(s, 'intermissionUntil');
    if (roomHasBreakClock) show.intermissionUntil = Number.isFinite(s.intermissionUntil) && s.intermissionUntil > 0 ? s.intermissionUntil + off : 0;
    show.fullAt = Number.isFinite(s.fullAt) && s.fullAt > 0 ? s.fullAt + off : 0;
    stepLitter();
  }
  let pendingSnapshot = null;
  let firstSnapshot = true;
  const afterSpecial = [];
  function deferredRosters() {
    return [pendingSnapshot, ...afterSpecial].filter(ev => ev?.roster);
  }

  const memberMatches = (m, key, seed) => m.nick.toLowerCase() === key && (seed == null || m.seed === seed);
  function rememberSnapshotWalk(key, m) {
    for (const ev of deferredRosters()) {
      const i = ev.roster.findIndex(member => memberMatches(member, key));
      if (i < 0) ev.roster.push(m);
      else if (m.room && ev.roster[i].seed !== m.seed) ev.roster[i] = m;
    }
  }

  function forgetSnapshotMember(key, seed) {
    for (const ev of deferredRosters()) ev.roster = ev.roster.filter(m => !memberMatches(m, key, seed));
    for (let i = afterSpecial.length - 1; i >= 0; i--) {
      const ev = afterSpecial[i];
      if (ev.t === 'reeducate' && memberMatches(ev, key, seed)) afterSpecial.splice(i, 1);
    }
  }

  function updateSnapshotMember(key, update) {
    for (const ev of deferredRosters()) {
      const member = ev.roster.find(m => memberMatches(m, key));
      if (member) Object.assign(member, update);
    }
  }

  function applySnapshot(ev) {
    const s = ev.show;
    if (s) {
      if (firstSnapshot) window.worldHall.snapshot(s.phase);
      firstSnapshot = false;
      if (s.phase !== show.phase) setPhase(s.phase);
      Object.assign(show, { shot: s.shot, lightsOn: !!s.lightsOn, house: ['down', 'up'].includes(s.house) ? s.house : '', auto: !!s.auto });
      if (houseOut !== !!s.houseOut) { houseOut = !!s.houseOut; nextLeaver = 0; if (houseOut) closeReentryPasses(); }
      roomShow(s, ev.now);
      applyPhase();
    }
    // Apply the projector state at receipt. Seat placement can wait for the art without shifting the room clock.
    if (!L || !seats.length) { pendingSnapshot = {...ev, show:null}; return; }
    pendingSnapshot = null;
    if (ev.director) {
      director.on = !!ev.director.on;
      if (Number.isFinite(ev.director.every)) director.every = clamp(ev.director.every, 30, 1800);
      if (Number.isFinite(ev.director.zoom)) director.zoom = clamp(ev.director.zoom, 1.2, 3);
    }
    if (!ev.roster) return;
    const want = new Map(ev.roster.map((m) => [m.nick.toLowerCase(), m]));
    // gone from the room while this screen was away: out (staff and anyone already leaving stay)
    for (const w of [...walkers.values()]) {
      if (w.jan || w.usher || w.crew || w.labExtra || isSpecialActor(w) || goingAway(w)) continue;
      const member = want.get(w.key);
      if (houseOut && w.seat) continue;   // the room has forgotten them already: they still walk out
      if (member?.room ? !sameVisit(w, member) : !member && (!w.leaving || w.passStage || hall.snacker === w)) removeWalker(w);
    }
    for (let i = arrivals.length - 1; i >= 0; i--) if (!want.has(arrivals[i].nick.toLowerCase())) arrivals.splice(i, 1);
    const now = performance.now();
    const place = ([key, m]) => {
      const w = walkers.get(key);
      if (w && !goingAway(w) && (!m.room || sameVisit(w, m))) {
        dropArrival(key);
        if (m.room) syncRoomSeat(w, m.seat);
        applyPass(w, m.steppedOut === true);
        return;
      }
      const queued = arrivals.find((a) => a.nick.toLowerCase() === key);
      if (queued) {
        if (m.room && queued.seed !== m.seed) Object.assign(queued, m, { more: [], at: now });
        else Object.assign(queued, { emote: m.emote, seat: m.seat, steppedOut: m.steppedOut === true });
        return;
      }
      if (!w && m.seat && seatNow(m)) return;
      arrivals.push({ ...shortMsg(m), at: now });   // waiting outside, or a seat this screen has taken already
    };
    if (want.size > 20 && offstage()) { fillSlowly([...want], place); return; }
    for (const entry of want) place(entry);
    audience();
  }
  // The full house arrives as one record, usually just after the lobby appeared: 135 people at once stopped the page for
  // 150 ms (perf 22 Dec 2026). While nobody sees this room they sit down a few per frame. Everything that
  // comes in meanwhile (room events, walk-ins, bans) waits its turn, in order.
  const offstage = () => { try { return !!parent.RoomLoading?.stats.readyAt && !parent.document.documentElement.classList.contains('hall-on'); } catch { return false; } };
  let held = null;
  const inOrder = (ev, run) => { if (held) held.push(ev); else run(); };
  async function fillSlowly(list, place) {
    held = [];
    let from = performance.now();
    for (const entry of list) {
      if (offstage() && performance.now() - from > 7) { await new Promise((r) => setTimeout(r, 20)); from = performance.now(); }
      try { place(entry); } catch (error) { console.error('[auditorium] seat', error); }
    }
    const late = held;
    held = null;
    audience();
    for (const ev of late) { try { roomChange(ev); } catch (error) { console.error('[auditorium] room event', error); } }
  }
  function eventActorChanged(ev, actor) {
    if (!actor) return false;
    if (ev.t === 'snapshot' && ev.roster) {
      const member = ev.roster.find(m => memberMatches(m, actor.key));
      return actor.labExtra ? !!member : !member || !sameVisit(actor, member);
    }
    return String(ev.nick || '').toLowerCase() === actor.key &&
      ['reeducate', 'janny'].includes(ev.t);
  }
  Cinema.onRoom(roomChange);
  function roomChange(ev) {
    if (held && ev.t !== 'cataclysm') { held.push(ev); return; }
    // Keep ordinary arrivals and chat live. Preserve roster updates for actors until cleanup.
    const agents=window.worldHall?.agents;
    if (ev.t === 'cataclysm' || ev.t === 'snapshot' && Object.hasOwn(ev, 'cataclysm')) {
      quakeHall.pending = ev.t === 'cataclysm' ? !!ev.at : !!ev.cataclysm?.at;
      if (quakeHall.pending && agents?.status().preload?.state !== 'idle') agents?.stop();
      if (ev.t === 'cataclysm') return;
    }
    if (['remove', 'seat', 'reentryPass'].includes(ev.t)) {
      applyRoomEvent(ev);
      return;
    }
    if (ev.t === 'clear') agents?.stop();   // Reset all, Empty: the show stops first
    const feature = agents?.castLocked ? agents.status().feature : null;
    if (['tunnel', 'lotr', 'whiplash'].includes(feature)) {
      const actor = tunnelShot?.w || [...walkers.values()].find(w => w.labCast);
      if (eventActorChanged(ev, actor)) agents.stop();
      else {
        if (ev.t === 'follow') return;
        if (ev.t === 'snapshot') {
          // Apply the roster immediately and defer the camera and projector state.
          afterSpecial.length = 0;
          afterSpecial.push({ ...ev, roster: null });
          applyRoomEvent({ ...ev, show: null, director: null });
        } else if (ev.t === 'show') afterSpecial.push(ev);
        else applyRoomEvent(ev);
        return;
      }
    }
    if(agents?.castLocked){
      if(ev.t==='follow')return;
      if(ev.t==='snapshot'||afterSpecial.some(e=>e.t==='snapshot')||['show','reeducate'].includes(ev.t)){
        if(ev.t==='snapshot')afterSpecial.length=0;
        if (ev.t === 'reeducate') {
          const key = ev.nick.toLowerCase();
          const member = arrivals.find(m => memberMatches(m, key));
          ev = { ...ev, seed: member?.seed ?? walkers.get(key)?.visitSeed };
        }
        afterSpecial.push(ev);return;
      }
    }
    if(!agents?.castLocked&&afterSpecial.length)for(const pending of afterSpecial.splice(0))applyRoomEvent(pending);
    applyRoomEvent(ev);
  }
  function applyRoomEvent(ev){
    const key = String(ev.nick || '').toLowerCase();
    switch (ev.t) {
      case 'snapshot':
        if (ev.roster) fastFill = ev.fastFill === true;
        applySnapshot(ev);
        break;
      case 'heldWalk': onMessage(ev.m); break;
      case 'heldPurge': onPurge(ev.nick); break;
      case 'fillPace': fastFill = ev.fastFill === true; break;
      case 'reentryPass': {
        const steppedOut = ev.away === true;
        updateSnapshotMember(key, { steppedOut });
        const queued = arrivals.find(a => memberMatches(a, key));
        if (queued) queued.steppedOut = steppedOut;
        else if (walkers.has(key)) applyPass(walkers.get(key), steppedOut);
        break;
      }
      case 'show':
        if (ev.show) {
          if (typeof ev.show.houseOut === 'boolean' && houseOut !== ev.show.houseOut) {
            houseOut = ev.show.houseOut;
            nextLeaver = 0;
            if (houseOut) closeReentryPasses();
          }
          roomShow(ev.show, ev.now);
          applyPhase();
        }
        break;
      case 'seat': {
        updateSnapshotMember(key, { seat: ev.seat });
        const a = arrivals.find(x => memberMatches(x, key));
        if (a) a.seat = ev.seat;
        const w = walkers.get(key);
        if (w && (!a || sameVisit(w, a))) syncRoomSeat(w, ev.seat);
        break;
      }
      case 'follow': if (!director.follow?.reedu) followSomeone(key); break;
      case 'janny': {   // the MOPPING look (shared/room.js): a janny, as for a mod's message
        const msg = SB.parseMessage(ev.d || { nick: ev.nick, data: '' });
        onModMessage({ ...msg, nick: ev.nick, features: ['moderator'] });
        break;
      }
      case 'reeducate': {
        if (pendingSnapshot) {
          updateSnapshotMember(key, { emote: ev.to, ...(ev.seat ? { seat: ev.seat } : {}) });
          if (ev.kick) forgetSnapshotMember(ev.kick.toLowerCase(), ev.kickSeed);
        }
        const early = !walkers.has(key) && arrivals.find((a) => memberMatches(a, key, ev.seed));
        if (early) {
          if (typeof ev.to === 'string') early.emote = ev.to;
          if (typeof ev.seat === 'string') { early.seat = ev.seat; reeduLetGo({ kick: ev.kick, kickSeed: ev.kickSeed }); }
        } else if (ev.seed == null || walkers.get(key)?.visitSeed === ev.seed) {
          reeducate(key, typeof ev.to === 'string' ? ev.to : null, typeof ev.seat === 'string' ? { seat: ev.seat, kick: ev.kick || null, kickSeed: ev.kickSeed } : null);
        }
        break;
      }
      case 'clear': resetHall(); break;
      case 'remove': {
        forgetSnapshotMember(key, ev.seed);
        for (let i = arrivals.length - 1; i >= 0; i--) {
          if (memberMatches(arrivals[i], key, ev.seed)) arrivals.splice(i, 1);
        }
        const w = walkers.get(key);
        if (!w || ev.seed != null && w.visitSeed !== ev.seed) break;
        const kick = ev.why === 'kicked' || ev.why === 'home';
        if (kick && w.out && !w.passStage && !w.passWanted) break;
        stopForRemovedActor(w);
        if (walkers.get(key) !== w) break;
        if (ev.why === 'out' || ev.why === 'depart') {
          if (ev.why === 'depart' && w.sitting && !w.out && !w.passStage) {
            w.departing = w.out = true;
            doze(w, false);
            dropBubble(w);
            standUp(w);
            hurryOut(w);
          } else if (ev.why === 'depart' && w && !w.sitting && w.path?.length && !goingAway(w) && !w.jan && !w.usher && !w.passStage && w.pos) {
            // still on their way in: round and back the way they came
            w.departing = w.out = true;
            dropBubble(w);
            w.doorAt = null;
            if (w.seat) { w.seat.taken = false; w.seat = null; }
            go(w, [[...w.pos], ...w.path.slice(0, w.seg + 1).reverse()], removeWalker);
            w.exiting = true;
            hurryOut(w);
          } else if (!w.departing) removeWalker(w);
          break;
        }
        if (w.passStage || w.passWanted) { removeWalker(w); break; }
        // the leading screen's usher kicked them (or they went home): the same exit here, without the usher
        if ((ev.why === 'kicked' || ev.why === 'home') && w && w.sitting && !w.out) {
          w.outWhy = ev.why;
          goingOut(w, ev.why === 'kicked' ? '🔦 kicked' : '💤 heading home');
          standUp(w);
        } else if ((ev.why === 'kicked' || ev.why === 'home') && w && !w.jan && !w.usher && !goingAway(w)) w.pendingOut = ev.why;   // here they are still on the way to their seat
        else if (ev.why !== 'kicked' && ev.why !== 'home') removeWalker(w);
        break;
      }
      default: break;
    }
  }
  const pageId = Cinema.room?.page ? Cinema.room.id : Math.random().toString(36).slice(2, 8);
  if (q.get('ctl') !== '0' && location.protocol.startsWith('http')) {
    let alive = true;
    let statePending = false;
    let es;
    // an answer other than 200 (the server restarting behind its proxy) closes an EventSource for good: open a new one
    const openEvents = () => {
      es = new EventSource(((p) => { const h = location.hostname, alt = h === '127.0.0.1' ? 'localhost' : h === 'localhost' ? '127.0.0.1' : null; return alt && !window.DD_WEB && location.protocol === 'http:' && new URLSearchParams(location.search).get('streamhost') !== '0' ? `http://${alt}:${location.port}${p}` : p; })(`/ctl/events?page=auditorium&id=${pageId}`))   /* streams on the other loopback name: QA 83 */;
      es.onmessage = (e) => { try { control(JSON.parse(e.data)); } catch (error) { console.error('[auditorium] control', error); } };
      es.onerror = () => { if (alive && es.readyState === EventSource.CLOSED) setTimeout(() => { if (alive) openEvents(); }, 10000); };
    };
    openEvents();
    const postState = () => {
      if (!alive || statePending) return;
      const f = director.follow;
      const agents = window.worldHall.agents;
      const corridorCast = tunnelPlayers();
      const corridorAvailable = tunnelReady() && !agents?.active;
      // obs: this screen is the OBS source (the panel shows it before a bigger preview tab)
      const body = { id: pageId, page: 'auditorium', reportsSleep: true, roomReady: !!L && Cinema.room.live && !pendingSnapshot, ts: Date.now(), size: [innerWidth, innerHeight], obs: !!window.obsstudio,
        world: window.worldHall.worldState(),
        timedShow: preshowEvents && { ...eventShowState(preshowEvents.status()), eligibility: preshowEvents.eligibility() },
        settings: currentSettings(), urlSettings,   // the panel shows what this screen uses, and its URL's values
        preshow: { phase: show.phase, shot: show.shot, lightsOn: show.lightsOn, house: show.house, lightsDown: houseDark, push: pushWanted, houseOut, auto: show.auto, download: show.download, alwaysGreen,
          screen: show.screen, noticeText: show.noticeText || '', intermissionRemaining: breakSeconds(), litter: show.litter, litterIn: litterIn(), litterPieces: litterShown },
        house: { capacity: seats.length, occupied: guests(), waiting: arrivals.length, queueLimit: MAX_QUEUE },
        agents: {...agents?.status(),...agents?.timing?.(),shows:agents?.loadedShows?.(),
          ...mapStatus(),
          canTunnel:corridorAvailable,
          tunnelPlayers:corridorCast.map(({w,emote})=>rankedSeat(w,emote,window.TunnelFit.has(emote))),
          canPlayLotr:corridorAvailable,
          lotrPlayers:corridorCast.map(({w,emote})=>rankedSeat(w,emote,window.LotrFit.eligible(emote))),
          canPlayWhiplash:agentReady() && !agents?.active,
          whiplashPlayers:whiplashPlayers().map(w=>rankedSeat(w,eventEmote(w),window.WhiplashFit.has(eventEmote(w)))),
          nopePlayers:nopePlayers().map(w=>rankedSeat(w,eventEmote(w),!!window.NopeFit.grade(eventEmote(w)))),
          dementorsRoster:dementorsRoster(),
          canPlayHeist:agentReady('heist'),
          heistPlayers:seatedFeatureGuests().map(w=>[w.nick,w.seat.row.name,w.kernelFace||w.emName]),
          dunePlayers:dunePlayers().map(w=>[w.nick,w.jan?'Janitor':w.seat.row.name,w.kernelFace||w.emName,!!w.jan]),westernPlayers:availableAudience(true).filter(w=>w.seat.taken&&w.seen!==false&&westernTeam(w.emName)).map(w=>[w.nick,w.seat.row.name,w.emName,westernTeam(w.emName),!!w.dozing]),players:availableAudience().filter(w=>w.seat.taken&&w.seen!==false).map(w=>[w.nick,w.seat.row.name,w.kernelFace||w.emName,westernTeam(w.emName)]),canPlay:agentReady(),kissSeats:kissSeats(),fillCount:[...walkers.values()].filter(w=>w.testSeat).length,criticCount:[...walkers.values()].filter(w=>w.criticBot||w.movieCritic).length,testCount:[...walkers.values()].filter(w=>w.labExtra||w.movieCritic).length,capacity:seats.length,occupied:seats.filter(s=>s.taken).length,miners:availableAudience().map(w=>w.nick),phase:show.phase},
        reaction: reactionStatus(),
        shots: window.DD_SHOTS?.state?.() || null,   // Brief 102: the panel enables T1 / T2 / T3 from this
        jannies: L ? { area: janArea(), setting: JAN_AREA, duty: dutyActive(), count: [...jannies.values()].filter((j) => !j.leaving).length } : null,
        director: { on: director.on, every: director.every, zoom: director.zoom, wantNext: director.wantNext,
          following: f?.w.nick || null, nextIn: Math.max(0, Math.round((director.next - performance.now()) / 1000)) },
        chatters: [...walkers.values()].filter(w=>!String(w.key).startsWith('#quake-')).map((w) => ({ nick: w.nick, emote: w.emName, seed:w.visitSeed, movement:movementOf(w), status: statusOf(w), followed: f?.w === w,
          ...(w.sitting && !w.out && !w.leaving && !w.jan && !w.usher && w.dozingSince ? { dozingSince: w.dozingSince } : {}) }))
          .concat(arrivals.map((m) => ({ nick: m.nick, emote: m.emote, seed:m.seed, movement:m.room?'waiting':undefined, status: 'waiting outside', followed: false }))) };
      // Do not write the default Seating phase over a saved Film record
      // while the first room snapshot is still in transit.
      if (firstSnapshot && Cinema.room?.page) delete body.preshow;
      statePending = true;
      fetch('/ctl/state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(3500) })
        .then((r) => { if (r.status === 404) { alive = false; es.close(); } })
        .catch(() => {}).finally(() => { statePending = false; });
    };
    postState();
    setInterval(postState, 1500);
  }

  // ---------- screen shots (Brief 102): what shared/aud-shots.js reads from and asks of this page ----------
  window.DD_AUD = {
    K: () => K,
    dementorsRoster,
    // test read-out: the jannies and the screen duty (where they are on the page, in stage px, and on screen)
    jan: () => ({ duty: dutyActive(), spots: screenSpots().map(([u, v]) => [u, v, ...P(u, v, rows[0]?.z ?? 24).map(Math.round)]),
      cam: [Math.round(cam.x), Math.round(cam.y), +cam.z.toFixed(3)],
      list: [...jannies.values()].map((j) => ({ nick: j.nick, auto: !!j.auto, spot: j.spot, leaving: !!j.leaving, mopping: !!j.mopUntil,
        at: toScreen(...P(...j.pos)).map(Math.round) })) }),
    inObs: () => bridgeEnabled,
    productionBridge: () => bridgeEnabled && location.port === '19170',
    movieCaptureReady: () => !bridgeEnabled || location.port !== '19170' || bridge.projectorSource === 'mpvCinema',
    bridgeReady: () => bridge.linked && bridge.ws?.readyState === 1,
    filmVisible: filmOnScreen,
    // T1 only from the Film phase with the house lights down (the shots are rendered in the dark room)
    filmReady: () => (!L || !screenPoly ? 'the auditorium layout' : show.phase !== 'film' || show.lightsOn || !$('stage').classList.contains('lights-down')
      ? 'the Film phase with the house lights down' : true),
    // everyone drawn in the room right now, in page units (pos = [u, v, zpx]; sizes, hop and item offsets in stage px)
    figures: () => {
      const down = $('stage').classList.contains('lights-down');
      const out = [];
      for (const w of walkers.values()) {
        if (!w.pos || !w.em || w.passStage === 'outside') continue;
        const items = [];
        for (const im of [w.item, w.cap]) {
          if (!im || im.style.display === 'none' || !im.litSrc) continue;
          const it = [im.style.left, im.style.top, im.style.width, im.style.height].map(parseFloat);
          if (it.every(Number.isFinite)) items.push({ src: new URL(im.litSrc, location.href).href, x: it[0], y: it[1], w: it[2], h: it[3] });
        }
        out.push({ key: w.key, nick: w.nick, seed: w.visitSeed, em: w.emName, emW: w.emW, emH: w.emH, grow: w.sitting ? SIT_SCALE : 1, pos: w.pos,
          lift: w.lift || 0, tilt: w.tilt || 0, sq: w.sq || 1, flip: w.em.dataset.flip === 'true', alpha: w.alpha ?? 1, seen: w.seen !== false,
          asleep: !!w.dozing,   // (the shots draw a dozer's emote still, eyes closed, as the page does)
          back: w.sitting && w.seat ? [w.seat.v + BACK_DV, w.seat.z + BACK_Z] : null,   // their own backrest top (the page's cut)
          bright: down ? (w.rb ?? 0.5) : 1, itemBright: down ? 0.5 : 1,
          name: w.nameWant ? (parseFloat(w.nm.style.opacity) || 0) : 0, color: w.nm.style.color || '#fff', rainbow: !!w.rainbow, items });
      }
      return out;
    },
    // 'film': ease onto the Film framing (unless already there), then hold it exactly; 'wide': the default view, held;
    // null: the director again
    // ('wide' with ease = true: eases out to the default view like 'film' does, for T3r, which starts there in view)
    tunnel: (on) => {
      // The flight shows "coming up next" on the screen (three-preshow.js): land on the same slide, rotate again after.
      if (on && !tunnelOpen && show.screen === 'auto' && !show.intermissionUntil && !alwaysGreen && !filmOnScreen() && show.slide < BALLOT_SLIDE) showSlide(0);
      if (!on && tunnelOpen) landedAt = performance.now();   // (the first slide stays for at least 5 s)
      tunnelOpen = !!on;
    },
    camera: (mode, ease = false) => new Promise((res) => {
      if (!mode) { shotCam = null; res(); return; }
      if (mode === 'wide' && !ease) { shotCam = { mode: 'lock', to: [960, 540, 1] }; Object.assign(cam, { x: 960, y: 540, z: 1, vx: 0, vy: 0, vz: 0 }); res(); return; }
      const [sx, sy, sz] = mode === 'wide' ? [960, 540, 1] : screenShot();
      const to = [clamp(sx, 960 / sz, 1920 - 960 / sz), clamp(sy, 540 / sz, 1080 - 540 / sz), sz];
      const d = Math.hypot((cam.x - to[0]) * sz, (cam.y - to[1]) * sz) + Math.abs(Math.log(cam.z / sz)) * 800;
      if (d < 0.3) { shotCam = { mode: 'lock', to }; res(); return; }
      shotCam = { mode: 'ease', from: [cam.x, cam.y, cam.z], to, t0: performance.now(), dur: clamp(800 + d * 2.2, 900, 3000), done: res };
    }),
    // (the names layer too: each name sets visibility: visible, which beats the hidden camera; page names showed over
    // the hold, 15 Nov)
    // (WebGL room: its canvas too, and it stops drawing while hidden; shown again, it paints this moment at once so the
    // shot canvas lifts off a current frame, 2 Dec 2026)
    camHidden: (on) => {
      camEl.style.visibility = on ? 'hidden' : ''; nameLayer.style.display = on ? 'none' : '';

    },
    // the page-drawn lights the render does not have (aisle strips, cove, EXIT halos, the usher's flashlight) fade out
    // before T1 and back in after T3 (glow, beam and dust follow shotsActive in stepGlow), so nothing pops at the handovers
    shotsOn: (on) => {
      shotsActive = !!on;
      bubLayer.style.transition = 'opacity .5s';
      bubLayer.style.opacity = on ? '.78' : '';   // subdued during the shots (owner, 20 Dec 2026, queue 101; was hidden)
      screenFill();
      for (const a of shotFades) a.cancel();
      const els = [...document.querySelectorAll('.alamp, #names .beam')];
      shotFades = on ? els.map((el) => el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 1500, fill: 'forwards' }))
        : (els.forEach((el) => el.animate([{ opacity: 0 }], { duration: 1500 })), []);
      if (on) endFollow();
    },
    // after the shots: T3 landed on the wide view (wide = true): the film keeps playing with no push in (as Movie) and
    // the director resumes after one interval; after a stop the director simply takes over again
    afterShots: (wide) => {
      shotCam = null;
      window.DD_AUD.shotsOn(false);
      if (wide) {
        Object.assign(cam, { x: 960, y: 540, z: 1, vx: 0, vy: 0, vz: 0 });
        show.shot = 'movie';
        director.outro = false;
        director.next = performance.now() + director.every * 1000;
      }
      applyPhase();
      bridge.key = '';
      sendScreen();
    },
    bridgeSend: (obj) => {
      const ws = bridge.ws;
      if (!ws || ws.readyState !== 1 || !bridge.linked) return false;
      ws.send(JSON.stringify(obj));
      return true;
    },
    toViewport: (quad) => {
      const ox = (innerWidth - 1920 * scale) / 2, oy = (innerHeight - 1080 * scale) / 2;
      return quad.map(([x, y]) => [+(x * scale + ox).toFixed(1), +(y * scale + oy).toFixed(1)]);
    },
  };

  // ---------- screen glow (queue 58) ----------
  // While the film is on the screen with the lights down, the screen glows: a soft bloom round its edges and its light
  // spilling down onto the floor in front, the front rows and the people in them (screen blend, so it only lightens).
  // The colour follows the film: inside OBS the bridge samples the film's average colour about twice a second and sends
  // {glow: [r, g, b]} (look OK'd by the owner 8 Nov). Without readings (outside OBS, or none for 3 s) a cool screen
  // white. Tests: ?glow=<hex> holds a colour, ?glow=cycle runs through film-like colours.
  const GLOW_Q = q.get('glow');
  const GLOW_IDLE = [150, 170, 210];
  const glow = { cur: [0, 0, 0], want: GLOW_IDLE, film: null, filmAt: 0, key: '' };
  const hexRgb = (hx) => { const m = /^#?([0-9a-f]{6})$/i.exec(hx || ''); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
  if (hexRgb(GLOW_Q)) glow.want = hexRgb(GLOW_Q);
  function filmColour(rgb) {
    if (rgb.length !== 3 || !rgb.every((c) => Number.isFinite(c) && c >= 0 && c <= 255)) return;
    // a film's average sits low and greyish: lift it so the glow reads as light, keeping its hue and how bright it is
    const mx = Math.max(...rgb, 1), lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    const level = Math.min(255, 70 + 300 * lum);   // dark scenes still glow faintly, bright ones fully
    glow.film = rgb.map((c) => Math.round((c / mx) ** 1.4 * level));   // ^1.4: a little more saturation than the average
    glow.filmAt = performance.now();
  }
  const GLOW_CYCLE = [[90, 140, 255], [255, 170, 80], [240, 240, 255], [80, 220, 140], [255, 80, 70], [160, 120, 255]];
  function placeSpill() {
    // an ellipse on the floor in front of the screen, stretched towards the camera (screen x = u - v, y = u + v)
    const [x0, y0] = P(9.4, 2.4, 24), [x1, y1] = P(9.4, 7.5, 70);
    const e = $('spill');
    const ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
    e.setAttribute('cx', ((x0 + x1) / 2).toFixed(1));
    e.setAttribute('cy', ((y0 + y1) / 2).toFixed(1));
    e.setAttribute('rx', (Math.hypot(x1 - x0, y1 - y0) * 0.95).toFixed(1));
    e.setAttribute('ry', (430 * K).toFixed(1));
    e.setAttribute('transform', `rotate(${ang.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)})`);
  }
  function stepGlow() {
    const now = performance.now();
    // (not while a screen shot plays: nothing may be drawn over the green the OBS key takes; Brief 102)
    const on = filmOnScreen() && $('stage').classList.contains('lights-down') && !!screenPoly && !shotsActive;
    if (GLOW_Q === 'cycle') glow.want = GLOW_CYCLE[Math.floor(now / 2500) % GLOW_CYCLE.length];
    else if (!hexRgb(GLOW_Q)) glow.want = glow.film && now - glow.filmAt < 3000 ? glow.film : GLOW_IDLE;
    const k = 0.18;   // ~0.6 s to follow a cut: smooth, never flickering with every frame
    glow.cur = glow.cur.map((c, i) => c + (glow.want[i] - c) * k);
    const [r, g, b] = glow.cur.map((c) => Math.round(c));
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const key = `${on} ${r},${g},${b}`;
    if (key === glow.key) return;
    glow.key = key;
    $('glowbloom').style.opacity = on ? '1' : '0';
    $('glowspill').style.opacity = on ? (0.22 + lum * 0.28).toFixed(3) : '0';
    $('glowbloom').style.boxShadow = `0 0 ${(90 * K).toFixed(0)}px ${(28 * K).toFixed(0)}px rgba(${r},${g},${b},${(0.32 + lum * 0.3).toFixed(2)}), ` +
      `0 0 ${(260 * K).toFixed(0)}px ${(60 * K).toFixed(0)}px rgba(${r},${g},${b},${(0.12 + lum * 0.14).toFixed(2)})`;
    for (const st of $('spillg').children) st.setAttribute('stop-color', `rgb(${r},${g},${b})`);
    // projector beam (A3): mostly white light tinted by the film, brighter with brighter scenes
    if (BEAM_ON && $('pbeam')) {
      const tint = [r, g, b].map((c) => Math.round(c * 0.45 + 255 * 0.55)).join(',');
      if (audItems) $('pbeam').style.setProperty('--aud-film', `rgb(${tint})`);
      for (const st of $('pbg').children) st.setAttribute('stop-color', `rgb(${tint})`);
      for (const st of $('pport').children) st.setAttribute('stop-color', `rgb(${tint})`);
      $('pbeam').style.opacity = on ? (0.45 + lum * 0.55).toFixed(3) : '0';
      if (dustGL) aimDust(on ? 0.5 + lum * 0.5 : 0);
      else $('pdust').style.opacity = on ? (0.5 + lum * 0.5).toFixed(3) : '0';
      if (on !== dustOn) { dustOn = on; for (const a of dustAnims) on ? a.play() : a.pause(); }
    }
  }
  let dustOn = false;
  const dustAnims = [];
  // The dust is drawn in the canvas (three-aud-dust.js): its clock runs while it is on, its level follows like the page
  // element's 1.5 s CSS transition did.
  let dustGL = null;
  const dustAt = { clock: 0, seen: 0, from: 0, to: 0, at: -1e9 };
  const cssEase = (x) => { let t = x; for (let i = 0; i < 6; i++) { const u = 1 - t, v = 3 * u * u * t * 0.25 + 3 * u * t * t * 0.25 + t * t * t - x, d = 3 * u * u * 0.25 + 3 * t * t * 0.75;
    t = clamp(t - v / Math.max(0.05, d), 0, 1); } const u = 1 - t; return 3 * u * u * t * 0.1 + 3 * u * t * t + t * t * t; };
  const dustLevel = (now) => dustAt.from + (dustAt.to - dustAt.from) * cssEase(clamp((now - dustAt.at) / 1500, 0, 1));
  function aimDust(to) {
    if (Math.abs(to - dustAt.to) < 0.0005) return;
    const now = performance.now();
    dustAt.from = dustLevel(now); dustAt.to = to; dustAt.at = now;
  }
  function readDust() {
    if (!dustGL) return null;
    const now = performance.now();
    if (dustOn) dustAt.clock += Math.min(250, now - dustAt.seen);
    dustAt.seen = now;
    return Object.assign(dustGL, { clock: dustAt.clock, level: dustLevel(now) });
  }
  setInterval(stepGlow, 120);

  // ---------- aisle lights (queue 61, A2) ----------
  // Picked by the owner from the 8 Nov improvement drafts. Amber strips on the nosing of every stair tread, a small lamp
  // at each raised row's aisle end, a cool cove strip along the stage edge and halos round the two EXIT signs. All from
  // the layout JSON (stairs, rows, aisles), depth-sorted with the walkers, fading in with lights down. ?aisle=0: off.
  const AISLE_ON = q.get('aisle') !== '0';
  function aisleStrip(cls, u0, u1, v, z, extra, zu = u0, zdv = 0) {
    // a strip lying along u on the floor or a tread: screen direction of +u is (60K, 30K) per tile.
    // zu: where along it the depth is taken (default its left end); zdv: added to v for the depth only
    const [x0, y0] = P(u0, v, z), [x1, y1] = P(u1, v, z);
    const el = h('div', `alamp ${cls}`);
    Object.assign(el.style, { left: `${x0.toFixed(1)}px`, top: `${y0.toFixed(1)}px`, width: `${Math.hypot(x1 - x0, y1 - y0).toFixed(1)}px`,
      transform: `rotate(${(Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI).toFixed(2)}deg)`, zIndex: String(layers ? depthZ(zu, v + zdv, z) : Math.round((zu + v + zdv) * 100) + 5) }, extra || {});
    world.append(el);
  }
  function placeAisleLights() {
    if (!AISLE_ON || !L || layers?.baked_house_lights) return;
    for (const [ua, ub] of L.stairs?.u_ranges || []) for (const [v0, , z] of treads) aisleStrip('nose', ua + 0.1, ub - 0.1, v0, z);
    const A = L.aisles || {};
    for (const r of L.rows || []) {
      if (r.section === 'flat front') continue;
      const b = r.seat_u_by_block || {}, ends = [];
      if (A.left_u) { ends.push(A.left_u[1] - 0.05); if (b.left?.length) ends.push(A.left_u[0] + 0.05); }
      if (A.right_u) { ends.push(A.right_u[0] + 0.05); if (b.right?.length) ends.push(A.right_u[1] - 0.05); }
      for (const u of ends) {
        const v = r.v - 0.15, z = r.floor_zpx_world + 12, [x, y] = P(u, v, z);
        const el = h('div', 'alamp dot');
        Object.assign(el.style, { left: `${x.toFixed(1)}px`, top: `${y.toFixed(1)}px`, zIndex: String(layers ? depthZ(u, v, z) : Math.round((u + v) * 100) + 5) });
        world.append(el);
      }
    }
    // the stage edge (the render's own little stage lights sit at about v 0.3, floor height 24)
    const su = L.screen?.u || [4.9, 13.9];
    // Depth-sorted at its right end, 0.75 deeper. At its left end (as before 14 Nov 2026) every depth slice along the
    // stage with a higher depth drew over it: dark notches all along the line, worst zoomed in on the screen (owner
    // video 14 Nov). Even per short piece at its own right end it lost to the slice holding the render's stage edge
    // there, up to 0.65 deeper (measured); with 0.75 no slice covers it anywhere (checked pixel by pixel). Nothing that
    // moves comes close on screen: the nearest emote top (front row) sat 47 px below the line, the glow reaches 22.
    aisleStrip('cove', su[0] - 0.6, su[1] + 0.6, 0.3, 26, null, su[1] + 0.6, 0.75);
    // EXIT halos at the two signs of draft 13 (world px)
    for (const [x, y, c] of [[826, 286, '255, 60, 50'], [646, 513, '60, 255, 120']]) {
      const el = h('div', 'alamp halo');
      Object.assign(el.style, { left: `${x - 34}px`, top: `${y - 22}px`, width: '68px', height: '44px', zIndex: '69960',
        background: `radial-gradient(closest-side, rgba(${c}, .45), rgba(${c}, .12) 60%, rgba(${c}, 0))` });
      world.append(el);
    }
  }

  // ---------- projector beam (queue 61, A3) ----------
  // A soft beam from a port high in the back wall (the cut-away wall nearest the camera) to the four screen corners.
  // No blur filter (it would re-rasterise on every zoom): three nested hulls, each a little narrower and brighter, give the
  // soft edge. Dust drifts inside it. Colour and brightness follow the screen glow (stepGlow). ?beam=0: off.
  const BEAM_ON = q.get('beam') !== '0';
  function placeBeam() {
    if (!BEAM_ON || !L || !screenPoly) { $('pbeam').remove(); $('pdust').remove(); return; }
    const room = L.room || { u: [0, 17.5], v: [0, 14.9] };
    const su = L.screen?.u || [4.9, 13.9];
    // the booth sits above the back wall, a little left of the screen's axis (where the owner's picked draft had it)
    const apex = P((su[0] + su[1]) / 2 - 2.3, room.v[1], 580);
    const [TL, TR, BR, BL] = screenPoly;
    const mid = [(TL[0] + BR[0]) / 2, (TL[1] + BR[1]) / 2];
    const g = $('pbg');
    g.setAttribute('x1', apex[0].toFixed(1)); g.setAttribute('y1', apex[1].toFixed(1));
    g.setAttribute('x2', mid[0].toFixed(1)); g.setAttribute('y2', mid[1].toFixed(1));
    const toward = (p, t) => [p[0] + (mid[0] - p[0]) * t, p[1] + (mid[1] - p[1]) * t];
    const hull = (t) => [apex, toward(TL, t), toward(TR, t), toward(BR, t), toward(BL, t)].map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
    $('pbeams').innerHTML = [[0, 0.5], [0.1, 0.6], [0.24, 0.75]].map(([t, o]) => `<polygon points="${hull(t)}" fill="url(#pbg)" opacity="${o}"/>`).join('');
    $('pportc').setAttribute('cx', apex[0].toFixed(1)); $('pportc').setAttribute('cy', apex[1].toFixed(1));
    audItems?.port($('pbeam'));
    // dust: points inside the beam, between a tenth of the way out and the screen
    const dust = $('pdust');
    dust.style.clipPath = `polygon(${[apex, TL, TR, BR, BL].map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(', ')})`;
    if (q.get('dust') !== 'dom') dustGL = { motes: [], hull: [apex, TL, TR, BR, BL], film: screenPoly, clock: 0, level: 0 };
    let seed = 0x5eed;
    const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 48; i++) {
      const a = rnd(), b2 = rnd(), t = 0.12 + 0.86 * rnd();
      const top = [TL[0] + (TR[0] - TL[0]) * a, TL[1] + (TR[1] - TL[1]) * a], bot = [BL[0] + (BR[0] - BL[0]) * a, BL[1] + (BR[1] - BL[1]) * a];
      const s = [top[0] + (bot[0] - top[0]) * b2, top[1] + (bot[1] - top[1]) * b2];
      const x = apex[0] + (s[0] - apex[0]) * t, y = apex[1] + (s[1] - apex[1]) * t, sz = 1.2 + rnd() * 1.8;
      // (same draws from rnd() in the same order as the old CSS version, so every mote keeps its path)
      const d = 7 + rnd() * 9, o = 0.45 + rnd() * 0.5, dx = (rnd() - 0.5) * 40, dy = (rnd() - 0.6) * 30, delay = -rnd() * 10;
      if (dustGL) { dustGL.motes.push({ x: +x.toFixed(1), y: +y.toFixed(1), size: +sz.toFixed(1), dx: +dx.toFixed(1), dy: +dy.toFixed(1), peak: +o.toFixed(2), duration: Math.round(d * 10) * 100, delay: Math.round(delay * 10) * 100 }); continue; }
      const el = document.createElement('i');
      Object.assign(el.style, { left: `${x.toFixed(1)}px`, top: `${y.toFixed(1)}px`, width: `${sz.toFixed(1)}px`, height: `${sz.toFixed(1)}px` });
      dust.append(el);
      const anim = el.animate([{ transform: 'translate(0px, 0px)', opacity: 0.15 }, { opacity: +o.toFixed(2), offset: 0.5 },
        { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`, opacity: 0.2 }],
      { duration: Math.round(d * 10) * 100, delay: Math.round(delay * 10) * 100, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
      if (!dustOn) anim.pause();
      dustAnims.push(anim);
    }
  }

  // ---------- litter (queue 60) ----------
  // About 10 min after the house is first 60% seated, popcorn, boxes, cups, wrappers and napkins start to pile up on
  // the floor (legroom, cross-aisle, the front, the stairs), a few at a time over the next 25 min. The room decides
  // the moment (show.fullAt) and every screen grows the same pieces from it; the panel's Litter toggle sweeps it up.
  // ?littermin=<minutes>: QA preview, as if the house had been 60% full that long.
  // (LITTER, LITTER_PREVIEW and the litter state are declared with the show state: the screen report reads them)
  const svgUrl = (vb, body) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`);
  const LIT_LOOK = [0.9, 0.9], DARK_LOOK = [0.42, 0.8];   // the litter filter, lit and dark (CSS .litter)
  const litterArt = new Map();
  // one small SVG per kind and variant, lying on the floor; w x h in world px at K = 1
  function litterImage(kind, variant) {
    const id = kind + variant;
    if (litterArt.has(id)) return litterArt.get(id);
    const r = seeded(0x51A7 + variant * 977 + kind.length * 131);
    const sh = (cx, cy, rx, ry, o = 0.35) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity="${o}"/>`;
    const kernel = (x, y, k = 1) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(r() * 360)}) scale(${k.toFixed(2)})">` +
      '<circle cx="-1.1" cy="0" r="1.5" fill="#f3ead0" stroke="#7d6a45" stroke-width=".35"/>' +
      '<circle cx="1" cy="-.5" r="1.35" fill="#f8f1dc" stroke="#7d6a45" stroke-width=".35"/>' +
      '<circle cx=".2" cy="1" r="1.2" fill="#efe2bd" stroke="#7d6a45" stroke-width=".35"/>' +
      '<circle cx=".3" cy=".1" r=".55" fill="#e2b545"/></g>';
    let out;
    if (kind === 'kernels') {
      let g = sh(24, 12, 20, 6, 0.22);
      const n = 6 + Math.floor(r() * 5);
      for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()); g += kernel(24 + Math.cos(a) * d * 17, 11 + Math.sin(a) * d * 5.5, 0.85 + r() * 0.35); }
      out = { url: svgUrl('0 0 48 22', g), w: 15, h: 7 };
    } else if (kind === 'box') {
      // a tipped-over popcorn box, red and white stripes, spilling kernels out of its open end
      let g = sh(22, 17, 19, 5) + '<defs><clipPath id="b"><polygon points="5,9 26,4 30,15 9,21"/></clipPath></defs>' +
        '<polygon points="5,9 26,4 30,15 9,21" fill="#f2efe6"/>' +
        '<g clip-path="url(#b)" fill="#c8242c">' + [0, 1, 2, 3, 4].map((i) => `<polygon points="${3 + i * 6},0 ${6 + i * 6},0 ${10 + i * 6},24 ${7 + i * 6},24"/>`).join('') + '</g>' +
        '<polygon points="5,9 26,4 30,15 9,21" fill="none" stroke="#4a1a1a" stroke-width=".6"/>' +
        '<ellipse cx="28" cy="9.5" rx="2.6" ry="6" transform="rotate(-14 28 9.5)" fill="#3a2a22" stroke="#4a1a1a" stroke-width=".5"/>';
      for (let i = 0; i < 5; i++) g += kernel(31 + r() * 9, 8 + r() * 11, 0.9);
      out = { url: svgUrl('0 0 44 24', g), w: 12, h: 6.5 };
    } else if (kind === 'cup') {
      // a soda cup on its side: white with a coloured band, the lid, a straw, a small spill
      const band = ['#c8242c', '#1f5fbf', '#e0a020'][variant % 3];
      const g = '<ellipse cx="27" cy="15" rx="10" ry="3" fill="#5a3a20" opacity=".45"/>' + sh(19, 14.5, 15, 3.5) +
        '<polygon points="5,8 27,5 27,15 5,13" fill="#f4f2ec" stroke="#555" stroke-width=".5"/>' +
        `<polygon points="12,7 20,6 20,14.2 12,13.6" fill="${band}"/>` +
        '<ellipse cx="5" cy="10.5" rx="1.6" ry="2.6" fill="#d8d4c8" stroke="#555" stroke-width=".5"/>' +
        '<ellipse cx="27" cy="10" rx="2.4" ry="5.2" fill="#e8e6e0" stroke="#555" stroke-width=".5"/>' +
        `<line x1="28" y1="9.5" x2="36" y2="6" stroke="${band}" stroke-width="1.1" stroke-linecap="round"/>`;
      out = { url: svgUrl('0 0 40 20', g), w: 10, h: 5 };
    } else if (kind === 'wrapper') {
      const c = ['#7a3fd0', '#2fae5a', '#e8672a', '#e2c13a'][variant % 4];
      const g = sh(10, 8, 8, 2.5, 0.3) + `<polygon points="2,6 6,3 10,5 15,2 18,6 15,9 10,8 5,10" fill="${c}" stroke="#222" stroke-width=".5"/>` +
        '<polyline points="5,6 9,5.5 13,4.5" fill="none" stroke="#fff" stroke-width=".7" opacity=".7"/>';
      out = { url: svgUrl('0 0 20 12', g), w: 5, h: 3 };
    } else {
      // a crumpled napkin
      const g = sh(9, 8, 7, 2.5, 0.3) + '<path d="M3,7 Q4,3 8,3.5 Q12,2 14,5 Q16,8 12,9.5 Q8,10.5 5,9.5 Q2,9 3,7Z" fill="#eeeae2" stroke="#8a857a" stroke-width=".5"/>' +
        '<path d="M6,6 Q8,5 9,7 M10,4.5 Q11,6 13,6" fill="none" stroke="#b5afa2" stroke-width=".5"/>';
      out = { url: svgUrl('0 0 18 12', g), w: 5, h: 3.2 };
    }
    litterArt.set(id, out);
    rasterLitter(out);
    return out;
  }
  // Each design is drawn once into a bitmap (4x its stage size: sharp at a 3x zoom on 1440p): Chrome redraws an
  // SVG <img> from its vector shapes on every repaint of its tiles, and 140 of them made the lights changes of a full
  // house ~10 fps slower at 60 (perf 9 Nov). Pieces placed before the bitmap is ready switch to it when it is.
  // One design at a time, on a CPU canvas, encoded with toBlob: a GPU canvas's toDataURL waits for a readback from the
  // busy GPU process, and on a fresh load with litter down all ~20 designs did it at once (hitches of 390-490 ms,
  // perf 9 Nov).
  const rasterQ = [];
  let rasterBusy = false;
  function rasterLitter(art) { rasterQ.push(art); if (!rasterBusy) rasterNext(); }
  const litterF = { rel: '' };   // the fade's filter for baked pieces right now ('' at rest), kept by stepDim
  // a piece takes its pictures from its design: the SVG until the bitmap is there, then the bitmap (with RESTBAKE the
  // lit look is in it, .baked, and there is a dark one for the dark room: restPic)
  function litterPic(el) {
    const art = el.litArt;
    el.litSrc = art.bmp || art.url;
    el.darkSrc = art.dark || null;
    if (art.baked && !el.bk) { el.bk = true; el.classList.add('baked'); el.dimF = litterF.rel; el.style.filter = litterF.rel; }
    restPic(el);
  }
  function rasterNext() {
    const art = rasterQ.shift();
    if (!art) { rasterBusy = false; return; }
    rasterBusy = true;
    const next = () => setTimeout(rasterNext, 40);
    const im = new Image();
    im.onerror = next;
    im.onload = () => {
      const vb = (decodeURIComponent(art.url).match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) || []).slice(1).map(Number);
      const c = document.createElement('canvas');
      const k = 4 * K * 2.6;
      c.width = Math.ceil(art.w * k); c.height = Math.ceil(art.h * k);
      // the <img> box shows the SVG with preserveAspectRatio meet: the same fit here
      const fit = vb.length === 2 ? Math.min(c.width / vb[0], c.height / vb[1]) : 0;
      const dw = fit ? vb[0] * fit : c.width, dh = fit ? vb[1] * fit : c.height;
      c.getContext('2d', { willReadFrequently: true }).drawImage(im, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
      if (RESTBAKE) {
        // the lit and the dark look baked into two pictures: no filter on the pieces at rest (see restPic)
        Promise.all([LIT_LOOK, DARK_LOOK].map((lk) => bakeLook(c, `brightness(${lk[0]}) saturate(${lk[1]})`))).then(([lit, dark]) => {
          if (lit && dark) {
            art.bmp = lit; art.dark = dark; art.baked = true;
            for (const el of litterEls) if (el.litArt === art) litterPic(el);
          }
          next();
        }, next);
        return;
      }
      try {
        c.toBlob((b) => {
          if (b) {
            art.bmp = URL.createObjectURL(b);
            for (const el of litterEls) if (el.litArt === art) litterPic(el);
          }
          next();
        }, 'image/png');
      } catch { next(); }
    };
    im.src = art.url;
  }
  // weighted floor areas, each a function rnd -> [u, v, zpx_world]
  function litterSpotList() {
    const out = [];
    for (const r of L.rows) {
      for (const us of Object.values(r.seat_u_by_block)) {
        if (!us.length) continue;
        const a = us[0] - 0.3, b = us[us.length - 1] + 0.3;
        // the legroom in front of the row (towards the screen), on the row's own tier
        out.push([us.length, (rnd) => [a + rnd() * (b - a), r.v - 0.32 - rnd() * 0.2, r.floor_zpx_world]]);
      }
    }
    out.push([16, (rnd) => [4.3 + rnd() * 10, 3.35 + rnd() * 1.6, 24]]);    // the cross-aisle
    out.push([10, (rnd) => [0.9 + rnd() * 15.8, 0.9 + rnd() * 1.4, 24]]);   // the front, below the screen
    const tr = L.stairs.treads_v0_v1_zpx_world;
    for (const [a, b] of L.stairs.u_ranges) {
      out.push([7, (rnd) => { const t = tr[Math.floor(rnd() * tr.length)]; return [a + 0.12 + rnd() * (b - a - 0.24), t[0] + 0.06 + rnd() * Math.max(0, t[1] - t[0] - 0.12), t[2]]; }]);
    }
    return out;
  }
  function litterPieces(seed) {
    const rnd = seeded(seed);
    const spots = litterSpots ||= litterSpotList();
    const total = spots.reduce((t, x) => t + x[0], 0);
    const kinds = [['kernels', 0.44], ['box', 0.12], ['cup', 0.15], ['wrapper', 0.18], ['napkin', 0.11]];
    const out = [];
    for (let i = 0; i < LITTER.MAX; i++) {
      let pickS = rnd() * total, spot = spots[spots.length - 1];
      for (const x of spots) { if ((pickS -= x[0]) <= 0) { spot = x; break; } }
      const [u, v, z] = spot[1](rnd);
      let pickK = rnd(), kind = 'napkin';
      for (const [k, w] of kinds) { if ((pickK -= w) <= 0) { kind = k; break; } }
      out.push({ u, v, z, kind, variant: Math.floor(rnd() * 4), flip: rnd() < 0.5 });
    }
    return out;
  }
  // ms since the house was 60% full (null: no litter clock)
  function litterAge() {
    if (!show.litter) return null;
    if (LITTER_PREVIEW != null) return LITTER_PREVIEW;
    return show.fullAt ? Date.now() - show.fullAt : null;
  }
  // seconds until the first piece (0 = it has started), or null: for the panel
  function litterIn() { const a = litterAge(); return a == null ? null : Math.max(0, Math.round((LITTER.DELAY - a) / 1000)); }
  function stepLitter() {
    if (!L || !seats.length) return;
    // without a shared room this screen keeps its own clock
    if (!inRoom() && show.litter && !show.fullAt && guests() / seats.length >= LITTER.FULL) show.fullAt = Date.now();
    const age = litterAge();
    const want = age == null ? 0 : Math.ceil(LITTER.MAX * Math.min(1, Math.max(0, (age - LITTER.DELAY) / LITTER.GROW)));
    const seed = LITTER_PREVIEW != null ? 0x11773 : Math.round(show.fullAt / 1000) >>> 0;
    if (!want || !litterList || seed !== litterSeed) {
      for (const el of litterEls.splice(0)) el.remove();
      litterList = want ? litterPieces(seed) : null;
      litterSeed = seed;
    }
    for (let i = litterEls.length; i < want; i++) {
      const p = litterList[i];
      const rendered = audItems?.ready;
      const art = rendered ? null : litterImage(p.kind, p.variant);
      const [width,height] = art ? [art.w,art.h] : audItems.litterSizes[p.kind];
      const [x, y] = P(p.u, p.v, p.z);
      const w = width * K * 2.6, hgt = height * K * 2.6;   // cartoon scale: readable next to the big emote heads
      let im = rendered ? audItems.litter(p.kind,p.variant) : h('img','litter');
      if (!rendered) {
        im.alt = '';
        im.litArt = art;
        litterPic(im);
        audItems?.whenReady(() => {
          const index = litterEls.indexOf(im);
          if (index < 0) return;
          const next = audItems.litter(p.kind,p.variant);
          next.style.cssText = im.style.cssText;
          next.style.removeProperty('filter');
          next.swept = im.swept;
          im.replaceWith(next);
          im = litterEls[index] = next;
        });
      }
      Object.assign(im.style, { left: `${(x - w / 2).toFixed(1)}px`, top: `${(y - hgt * 0.62).toFixed(1)}px`, width: `${w.toFixed(1)}px`,
        height: `${hgt.toFixed(1)}px`, zIndex: String(layers ? depthZ(p.u, p.v, p.z) : Math.round((p.u + p.v) * 100) + 5),
        transform: p.flip ? 'scaleX(-1)' : '', opacity: '0' });
      world.append(im);
      requestAnimationFrame(() => { im.style.opacity = '1'; });
      litterEls.push(im);
    }
    litterShown = litterEls.length;
  }
  setInterval(() => { stepLitter(); if (show.intermissionUntil) drawBreakClock(); }, 1000);

  // ---------- start ----------
  Cinema.onWalkIn((m) => inOrder({ t: 'heldWalk', m }, () => onMessage(m)));
  window.worldHall.localWalk = (m) => inOrder({ t: 'heldWalk', m }, () => onMessage(m));
  Cinema.onPurge((n) => inOrder({ t: 'heldPurge', nick: n }, () => onPurge(n)));
  setInterval(() => { if (pendingSnapshot && L && seats.length) applySnapshot(pendingSnapshot); }, 500);

  async function loadLayout() {
    const read = async path => {
      const res = await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(12000)});
      if (!res.ok) throw Error(path+' HTTP '+res.status);
      return res.json();
    };
    const [base,map] = await Promise.all([
      read(ART+'cinema_layout_'+DRAFT+'.json'),read('roxy3d/three/aud/seats.json')
    ]);
    const vector = (a,n) => Array.isArray(a) && a.length===n && a.every(Number.isFinite);
    const list = (a,test) => Array.isArray(a) && a.length>0 && a.every(test);
    const camera=base?.camera, stairs=base?.stairs, screen=map?.screen;
    if (!vector(base?.room?.v,2) || !camera || !vector([camera.k,camera.Ox,camera.Oy],3) || camera.k<=0 ||
        !list(stairs?.treads_v0_v1_zpx_world,p=>vector(p,3)) || !list(stairs.u_ranges,p=>vector(p,2)) ||
        !list(base.walk_route?.rear_portal_to_cross_aisle,p=>vector(p,3)) ||
        !Array.isArray(base.page_layers?.slices)) throw Error('Invalid auditorium layout');
    if (!Array.isArray(base.rows) || map?.rows?.length!==base.rows.length ||
        !list(map?.rows,(r,i)=>base.rows[i]?.row===r?.row && typeof r?.row==='string' && r.row && vector([r.v,r.floor_zpx_world],2) &&
          list(r.seat_u_by_block?.main,Number.isFinite) &&
          ['left','main','right'].every(b=>{
            const seats=r.seat_u_by_block[b], reference=base.rows[i].seat_u_by_block?.[b];
            return Array.isArray(seats) && seats.length===reference?.length &&
              seats.every((u,j)=>Number.isFinite(u) && u===reference[j]);
          }) && Object.keys(r.seat_u_by_block).length===3) ||
        !vector(screen?.u,2) || !vector(screen.zpx_world,2) || !Number.isFinite(screen.v) ||
        !['TL','TR','BR','BL'].every(k=>vector(screen.corners_1920x1080?.[k],2) && vector(screen.corners_wall?.[k],3)))
      throw Error('Invalid seat map or screen');
    return {...base, rows:map.rows, screen};
  }
  (async () => {
    for (let delay=500; !L; delay=Math.min(delay*2,15000)) {
      try {
        L = await loadLayout();
        window.worldHall.layoutError = '';
      } catch (error) {
        window.worldHall.layoutError = 'Seating unavailable, retrying: '+error.message;
        console.warn('[auditorium]',window.worldHall.layoutError);
        await new Promise(resolve=>setTimeout(resolve,delay));
      }
    }
    if (L) {
      ({ k: K, Ox: OX, Oy: OY } = L.camera);
      EH = 45 * K;
      MAXW = 144 * K;   // 3.2 x EH (queue 96)
      treads = L.stairs.treads_v0_v1_zpx_world;
      // Entrance corridor (draft 14, queue 63 A8): the layout's entrance route starts at the corridor's far end. The
      // page keeps that stretch apart (CORRIDOR) and the route itself as it was in draft 13, from the point outside
      // the door: only people coming in walk the corridor (enterVia); everyone leaving still goes out at the door.
      {
        const R = L.walk_route.rear_portal_to_cross_aisle, dw = L.page_layers?.spawn?.door_wait_point;
        const di = dw ? R.findIndex((x) => Math.abs(x[0] - dw[0]) < 1e-6 && Math.abs(x[1] - dw[1]) < 1e-6) : 0;
        if (di > 0 && q.get('corridor') !== '0') { CORRIDOR = R.slice(0, di).map((x) => [...x]); }
        if (di > 0) L.walk_route.rear_portal_to_cross_aisle = R.slice(di);
      }
      rows = L.rows.map((r) => ({ name: r.row, v: r.v, z: r.floor_zpx_world, flat: r.floor_zpx_world <= 24 }));
      for (const [i, r] of L.rows.entries()) {
        for (const [block, us] of Object.entries(r.seat_u_by_block)) {
          // Number seats across each block while keeping the renderer's backrest positions.
          const ordered = us.filter(Number.isFinite).sort((a,b)=>a-b);
          for (const [k, u] of us.entries()) seats.push({ row: rows[i], u, v: r.v, z: r.floor_zpx_world, block,
            blockNumber: ordered.indexOf(u) + 1, taken: false, end: k === 0 ? -1 : k === us.length - 1 ? 1 : 0 });
        }
      }
      if (L.page_layers && Array.isArray(L.page_layers.slices)) {
        layers = L.page_layers;
        $('stage').classList.toggle('baked-house-lights', !!layers.baked_house_lights);
        $('stage').classList.toggle('has-dim-art', !!layers.dim);
        syncFlat();
        $('stage').classList.add('glroom','dim-ready');
        KZ = layers.key_z_divisor || 90;
        const d = layers.entrance_door;
        if (d && typeof d.file === 'string' && [d.x, d.y, d.frame_width, d.frame_height, d.frames, d.columns, d.z_index].every(Number.isFinite)) door = d;
        if (Number.isFinite(layers.spawn?.wait_seconds)) DOOR_WAIT = layers.spawn.wait_seconds;
        if (Number.isFinite(layers.spawn?.door_plane_v)) DOOR_V = layers.spawn.door_plane_v;
      }
      const c = L.screen.corners_1920x1080;
      screenPoly = [c.TL, c.TR, c.BR, c.BL];
      $('stage').style.setProperty('--film-world-clip', outsideScreen(screenPoly));
      $('screenpoly').setAttribute('points', screenPoly.map((p) => p.join(',')).join(' '));
      screenFill();
      bridgeConnect();
      // Columns are TL->TR / 960 and TL->BL / 540: all four corners match the layout exactly.
      $('preshow').style.transform = `matrix(${(c.TR[0] - c.TL[0]) / 960}, ${(c.TR[1] - c.TL[1]) / 960}, ${(c.BL[0] - c.TL[0]) / 540}, ${(c.BL[1] - c.TL[1]) / 540}, ${c.TL[0]}, ${c.TL[1]})`;
      $('glowbloom').style.transform = $('preshow').style.transform;
      placeSpill();
      placeAisleLights();
      placeBeam();
    }
    applyPhase();
    SB.mountStage($('stage'));
    if (pendingSnapshot) applySnapshot(pendingSnapshot);
    window.worldHall.layout = L;
    window.worldHall.ready = true;
    window.worldHall.tick = (now = performance.now()) => tick(now);
    SB.start();
    pollDownload();
    setInterval(audience, 2000);
    setInterval(animLayers, 500);
  })();

  // ---------- CATACLYSM (queue 140, owner 23 Dec 2026) ----------
  // The parent page has the clock and the 3D side. Here: the seated ones get a fright and take their phones out, people
  // flee in through the emergency exit and stay standing at the front ("they cannot sit because some seats are broken",
  // most with a light), a janny sweeps. The refugees wear the emotes of the people in the lobby, without names.
  function quakeParent() { try { return window.parent; } catch { return null; } }
  const QUAKE_REFUGE = 24;
  const quakeSpotHall = (i) => {   // three loose rows in front of the first seats, clear of the cart and the fallen tree
    const h = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
    const u = 5.35 + (i % 8) * 1.09 + (h(i) - 0.5) * 0.7, v = [2.15, 1.45, 0.85][Math.floor(i / 8) % 3] + (h(i + 40) - 0.5) * 0.36;
    return [u > 13.1 && v < 1.3 ? 12.6 - h(i + 9) : u, v, 24];
  };
  // The slides normally lie over the picture. While things hang in front of the screen they go behind it, and the screen is
  // an opening as it is for the film (three-aud.js): garland, tree and cracks then cover them by depth.
  let under = null;
  function slidesUnder(on) {
    const slides = $('preshow');
    if (on && !under) {
      under = h('div', 'cam-under');
      Object.assign(under.style, { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' });
      under.home = [slides.parentNode, slides.nextSibling];
      $('stage').prepend(under);
      under.append(slides);
      slides.style.boxShadow = '0 0 0 60px #08090b';   // (the opening in the canvas shakes over it: no gap may show)
    } else if (!on && under) {
      under.home[0].insertBefore(slides, under.home[1]?.parentNode === under.home[0] ? under.home[1] : null);
      under.remove();
      slides.style.boxShadow = '';
      under = null;
    }
    if (under) { const [x, y] = quakeHall.shift; under.style.transform = `translate(${(960 - cam.x * cam.z - x).toFixed(2)}px, ${(540 - cam.y * cam.z - y).toFixed(2)}px) scale(${cam.z.toFixed(4)})`; }
    window.worldHall.under = !!under && slides.style.display !== 'none';
  }
  function quakeGuest(i, late) {
    const crowd = quakeParent()?.__quakeCrowd?.() || [], known = [...walkers.values()].filter((w) => !w.crew && !w.jan && !w.usher).map((w) => w.emName);
    quakeHall.pool ||= [...new Set([...crowd, ...known])].map((e) => [Math.random(), e]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    const pool = quakeHall.pool.length ? quakeHall.pool : ['PEPE'];
    const w = makeWalker({ nick: `quake-${i}`, emote: pool[i % pool.length], color: '#fff' });
    w.nm.style.display = 'none';
    w.item?.remove(); w.item = null; w.phone?.remove(); w.phone = null;
    w.key = `#quake-${i}`; w.crew = true; w.leaving = true; w.pace = rand(1.5, 2.3); w.rush = true; w.dozeAfter = Infinity;
    const at = quakeSpotHall(i), path = [[0.12, 1.65, 24], [1.05, 1.95 + 0.3 * Math.random(), 24], [2.1, 2.42, 24], [Math.max(4.1, at[0] - 0.7), 2.42, 24], at];
    go(w, late ? [at, at] : path, (x) => { x.rush = false; x.quakeStands = true; SB.faceEmote(x.em, x.emName, Math.random() < 0.7 ? 1 : -1); });
    w.pos = [...(late ? at : path[0])];
    if (!late) { w.nameless = true; quakeWords(w); }
    w.light = i % 4 !== 3 && i !== 0; w.aim = Math.random() * 6.28; w.sweep = rand(0.25, 0.7);
    walkers.set(w.key, w);
    crewSet.add(w);
    quakeHall.guests.push(w);
  }
  // "when the new emotes come in, like 50% should come in saying something [...] half dgg jokes half serious" (owner, 24 Dec 2026).
  // {Name} = an emote. They stand under real chatters' names, so nothing that would embarrass anyone. The jokes are in
  // roxy3d/memes/ (movie in 5, burned bridges, breaking news, nothing burger, the turtle, a thousand glorps, conductors).
  const QUAKE_LINES = ['omggg i almost died', "{EatFresh} damn guys it's crazy out there", 'is the movie still on??', 'my car is IN the hole {PepeHands}', 'there is LAVA. actual lava. {monkaS}',
    'i left my popcorn out there {FeelsBadMan}', 'ok who touched the panel', "the toilets exploded, don't ask", '{ThisIsFine}', 'did somebody call somebody?? {WEEWOO}', 'the whole street is gone', "so we're just watching the movie? ok",
    'BREAKING NEWS {DinkDonk} everything is on fire', 'cinema in 5 they said', 'the bridge is officially burned', '{NOTHINGBURGER} it was nothing, just the entire street', 'nothing ever happens {Clueless}', 'the turtle is still out there {PepoTurtle}',
    'saved my popcorn, lost my car. worth {WORTH}', 'WE ARE SO BACK (inside)', 'its joever out there {JOEVER}', 'conductor, we have a problem {DinkDonk}', 'that was NOT in the trailer', 'absolute cinema {CINEMA}', 'dude the marquee is about to fall',
    '{NOOOO} MY SUBWAY', 'santa just LEFT us', 'i am never coming outside again', "i'm shaking. literally. everything is shaking", '{WHAAAAT} did you guys not feel that??', 'the snowman didnt make it {PepeHands}', 'who had earthquake on their bingo card',
    'jannies get no overtime for this {MODS}', 'pls tell me the hallway is safe', 'a duck just floated past me', 'chat is this real {INREALLIFE}', 'can we pause the movie or', 'finally some fresh air {Cooked}', 'free seating i guess', 'i ran. i am not ashamed',
    'is it over?? {monkaS}', '{FeelsStrongMan} we made it', "ok that's ONE way to get into the good seats", 'there was a helicopter??', 'hold my {Sippy} i need to sit down', 'phone at 4% pray for me', "it's fine {ItsFine} its FINE", '1 star. ceiling fell on my nachos', 'why is everyone so calm in here', 'somebody check on the guy in stall 3'];
  function quakeWords(w, sure) {
    const m = quakeParent()?.__quake?.now?.();
    if (!m?.wreck || m.t < 20) return;
    const roll = (n) => { let x = 2166136261 ^ n; for (const c of w.key) x = Math.imul(x ^ c.charCodeAt(0), 16777619); x ^= x >>> 13; x = Math.imul(x, 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
    if (w.quakeSaid || !sure && roll(77) >= 0.5) return;
    w.quakeSaid = true;
    let i = Math.floor(roll(191) * QUAKE_LINES.length);
    while (quakeHall.said.includes(i)) i = (i + 1) % QUAKE_LINES.length;   // (not one that was just heard)
    quakeHall.said.push(i); if (quakeHall.said.length > 25) quakeHall.said.shift();
    const tokens = QUAKE_LINES[i].split(/(\{\w+\})/).filter((s) => s.trim()).map((s) => { const e = /^\{(\w+)\}$/.exec(s)?.[1]; return e ? (SB.emotes?.names?.has(e) ? { t: 'emote', name: e } : null) : { t: 'text', v: s }; }).filter(Boolean);
    if (!tokens.length) return;
    tokens.quake = true;
    w.pending.push(tokens);   // (what they really wrote comes first)
  }
  // Where the row of backrests ends beside this seat, for the cut line in three-aud-cards.js: 0 = it goes on.
  function rowEnd(w, W, grow) {
    const seat = w.seat; if (!w.sitting || !seat) return 0;
    return seat.end ? seat.end * (10000 + W / 2 + seat.end * 16.5 / grow) : 0;
  }
  // The hallway is blocked: everybody comes and goes through the emergency exit. The whole page walks along one route from
  // the entrance to the cross-aisle, so only that is exchanged.
  function quakeRoute(on) {
    if (!L || on === quakeHall.blocked) return;
    const route = L.walk_route, cross = [...route.rear_portal_to_cross_aisle.at(-1)];
    if (on) {
      quakeHall.home = { route: route.rear_portal_to_cross_aisle, corridor: CORRIDOR };
      quakeHall.blocked = true;
      route.rear_portal_to_cross_aisle = [[0.12, 1.65, 24], [1.0, 1.95, 24], [1.75, 2.36, 24], [3.2, 2.42, 24], [3.475, 3.0, 24], cross];
      CORRIDOR = [];
      for (const w of [...walkers.values()]) quakeRound(w, cross);
    } else {
      route.rear_portal_to_cross_aisle = quakeHall.home.route; CORRIDOR = quakeHall.home.corridor; quakeHall.blocked = false;
      // (in the dark of the repair) whoever is on the way out goes by the entrance again
      for (const w of walkers.values()) if (w.exiting && w.path?.length && w.path.at(-1)[0] < 0.5 && w.path.at(-1)[1] < 2.2) {
        const i = w.path.findIndex((p, k) => k > w.seg && sameSpot(p, cross));
        w.path = outVia([[...w.pos], ...(i > 0 ? w.path.slice(w.seg + 1, i) : []), ...quakeHall.home.route.map((p) => [...p]).reverse()]);
        w.seg = 0; w.t = 0; w.doorAt = null;
      }
    }
  }
  const sameSpot = (a, b) => Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01;
  // under the seats of the left block or in the hallway (the seats above have the same place on the plan, but not the height)
  const inPassage = (p) => p[2] < 10 && (p[0] < 2.9 && p[1] > 8.8 || p[1] > 14.9);
  // The hallway has just come down: where does this one go now?
  function quakeRound(w, cross) {
    const route = L.walk_route.rear_portal_to_cross_aisle, anew = () => route.map((p) => [...p]);
    if (w.sitting || w.passStage === 'outside' || !w.path?.length) return;   // (someone out on a pass comes back by the new route by themselves)
    const next = w.path.findIndex((p, k) => k > w.seg && sameSpot(p, cross));
    const start = (path) => { w.path = path; w.seg = 0; w.t = 0; w.doorAt = null; w.wait = 0; };
    if (inPassage(w.pos)) {
      if (w.passStage === 'leaving') { waitOutside(w); return; }
      if (hall.snacker === w) { w.leaving = false; go(w, routeTo(w.seat), null); }
      else if (w.exiting || w.out) { const done = w.onArrive; w.onArrive = null; if (done) done(w); else removeWalker(w); return; }   // they were out already
      else if (next > 0) start([...anew(), ...w.path.slice(next + 1)]);
      else if (w.jan) { go(w, anew(), janNext); w.back = [[...cross]]; w.backFrom = cross; w.zone = 'cross'; w.spot = null; w.mopUntil = 0; }
      else go(w, w.seat ? routeTo(w.seat) : anew(), w.onArrive);
      w.pos = [...w.path[0]]; w.alpha = 0;
      if (w.seat) quakeWords(w);
      return;
    }
    if (!w.path.some((p, k) => k > w.seg && inPassage(p))) return;
    const keep = [[...w.pos], ...(next > 0 ? w.path.slice(w.seg + 1, next) : [])];
    if (w.jan && !w.exiting && !w.leaving) { go(w, [...keep, [...cross]], janNext); w.back = [[...cross]]; w.backFrom = cross; w.zone = 'cross'; w.spot = null; w.mopUntil = 0; return; }   // (was going to mop out there)
    start([...keep, ...anew().reverse()]);
    if (hall.snacker === w) w.onArrive = (x) => hold(x, rand(5, 10), (y) => { y.leaving = false; y.snackBack = true; go(y, routeTo(y.seat), null); });
  }
  function quakeCalm(all) { for (const w of walkers.values()) if (w.hurried && (all || w.sitting || !inPassage(w.pos))) { w.pace = w.hurried.pace; w.rush = false; w.hurried = null; } }
  // House lights down while it is wrecked: "they should just like flicker and go out, like real darkness". 1 = the red lamps burn.
  function quakeLamps(now) {
    const H = quakeHall, down = $('stage').classList.contains('lights-down');
    if (H.down === undefined) { H.down = down; H.downAt = -1e9; }
    if (down !== H.down) { H.down = down; H.downAt = now; }
    const s = (now - H.downAt) / 1000, step = (list, end) => { for (const [until, v] of list) if (s < until) return v; return end; };
    return down ? step([[0.15, 1], [0.42, 0.22], [0.78, 0.95], [1.08, 0.12], [1.36, 0.6]], Math.max(0, 0.32 * (1 - (s - 1.36) / 0.6))) : step([[0.3, 0], [0.5, 0.6], [0.95, 0.06], [1.2, 0.8], [1.4, 0.35]], 1);
  }
  // The screen has flown (or cut) here and stands still: a few seconds later the hallway comes down behind it, on every screen of the
  // room at once (the server keeps the moment). Where the auditorium was open all along it takes longer.
  function quakeArrived(m, now) {
    const H = quakeHall, f = quakeParent()?.__threeRoom?.flight;
    if (f?.direction || f?.destination) { H.flew = true; H.settled = 0; }
    if (!f || f.direction || f.part !== 'aud' || document.hidden) { if (f?.part !== 'aud') H.settled = 0; return; }
    H.settled ||= now;
    // (the leading screen is the OBS one when there is one: another tab must not bring it down before the stream gets here)
    if (m.warned || m.t < 62 || now - H.settled < (!Cinema.room.lead ? 90000 : H.flew || window.obsstudio ? 5000 : 14000)) return;
    if (now - (H.asked || -1e9) < 8000) return;   // (asked again until the server has heard it)
    H.asked = now;
    tellRoom('cataclysm-hall', '', '');
  }
  function quakeSweep(w) {
    const spots = [[3.2, 1.75, 24], [4.0, 2.05, 24], [3.5, 1.2, 24], [2.5, 2.2, 24]];   // (between the exit and the first of the crowd)
    w.sweepAt = ((w.sweepAt ?? -1) + 1) % spots.length;
    go(w, [[...w.pos], spots[w.sweepAt]], (x) => { hold(x, rand(2.5, 5), quakeSweep); });
  }
  function stepQuakeHall(now) {
    const m = quakeParent()?.__quake?.now?.() || null, H = quakeHall;
    if (m && window.worldHall?.agents?.active) window.worldHall.agents.stop();
    H.shift = [0, 0]; H.lead = [0, 0];
    if (!m || !m.wreck) {
      quakeRoute(false); quakeCalm(true); H.asked = H.flew = false; H.settled = 0; H.told = H.chatAt = 0; H.down = undefined; H.said.length = 0; H.drops = '';
      quakeParent()?.__threeRoom?.quake?.lamps(1);
      if (H.on) {
        H.on = H.jumped = H.lights = false; H.pool = H.beamKey = H.jannyAim = null;
        for (const w of H.guests) { crewSet.delete(w); removeWalker(w); }
        if (H.sweeper) { crewSet.delete(H.sweeper); removeWalker(H.sweeper); H.sweeper = null; }
        H.guests.length = 0;
        slidesUnder(false); glowAlong();
        for (const w of walkers.values()) w.quakeRoll = undefined;
        for (const w of walkers.values()) if (w.quakePhone) {
          w.quakePhone = false; w.phone?.classList.remove('on'); w.phoneT = rand(20, 60);
          if (w.quakeOwnPhone && !w.checkPhone) { w.phone?.remove(); w.phone = null; w.texting = false; }   // (it was only for the light)
          w.quakeOwnPhone = false;
        }
        quakeParent()?.__threeRoom?.quake?.hall?.beams([]);
      }
      return;
    }
    H.on = true;
    if (m.hall >= 0) quakeRoute(true);
    else if (m.warned) for (const w of walkers.values()) if (!w.sitting && !w.rush && inPassage(w.pos)) { w.hurried = { pace: w.pace }; w.rush = true; w.pace = 3.2; }   // out of there
    if (H.blocked) quakeCalm(false);
    quakeArrived(m, now);
    // most of the refugees come in while the camera is still on its way: once it has landed, some of them say it now
    if (H.settled && now - H.settled > 3500 && now > (H.chatAt || 0) && (H.told || 0) < 9) {
      const quiet = H.guests.filter((w) => w.quakeStands && !w.bub && !w.told);
      H.chatAt = now + rand(6500, 13000);
      if (quiet.length) { const w = quiet[Math.floor(Math.random() * quiet.length)]; w.told = true; w.nameless = true; H.told = (H.told || 0) + 1; quakeWords(w, true); }
    }
    quakeParent()?.__threeRoom?.quake?.lamps(quakeLamps(now));
    // dust comes down on somebody: they jump
    for (const [ev, shock] of [[m.trickle, 0], [m.after, 1]]) {
      const id = ev && `${shock}:${ev.n};`;
      if (!ev || ev.s > 1.2 || H.drops.includes(id)) continue;
      H.drops = (H.drops + id).slice(-60);
      const at = quakeParent()?.__quakeDropAt, spots = at ? Array.from({ length: shock ? 6 : 1 }, (_, i) => at(shock ? 200 + (ev.n % 16) * 6 + i : ev.n % 48, true)) : [];
      for (const w of walkers.values()) if (!(w.bounce > 0) && w.alpha > 0.8 && (spots.some((s) => Math.hypot(s[0] - w.pos[0], s[1] - w.pos[1]) < 0.9) || shock && Math.random() < 0.3)) { w.bounce = 1; if (w.dozing) doze(w, false); }
    }
    if (m.t < 96) { preshowEvents?.interrupt?.(); }
    if (m.t > 8.1 && !H.jumped) { H.jumped = true; if (m.t < 14) for (const w of walkers.values()) if (w.sitting) setTimeout(() => { if (walkers.get(w.key) === w) { w.bounce = 1; w.dozing && doze(w, false); } }, Math.random() * 1600); }
    if (m.t > 31.5) {   // the lamps are gone: every second one looks for the light in their pocket, those who sit down later too
      H.lights = true;
      for (const w of walkers.values()) if (w.sitting && !w.crew && w.quakeRoll === undefined) {
        w.quakeRoll = Math.random();
        if (w.quakeRoll < 0.42) { w.quakeOwnPhone = !w.phone; w.phone ||= w.bod.appendChild(h('div', 'phone')); w.phone.classList.add('on'); w.phoneT = rand(50, 240); w.quakePhone = true; placeItem(w); }
      }
    }
    if (m.shake > 0.45 && Math.random() < 0.12) { const all = [...walkers.values()].filter((w) => w.sitting || w.quakeStands), w = all[Math.floor(Math.random() * all.length)]; if (w && !(w.bounce > 0)) w.bounce = 1; }
    if (L && m.t > 40) {
      const due = Math.min(QUAKE_REFUGE, Math.floor((m.t - 40) / 1.45) + 1);
      if (H.guests.length < due && now > H.next) { const late = m.t > 40 + 1.45 * H.guests.length + 12; quakeGuest(H.guests.length, late); H.next = late ? 0 : now + 350; }
      if (m.t > 46 && !H.sweeper) {
        const w = crewWalker('quake-janny', '', { mop: true, pace: 0.8 });
        if (w) { H.sweeper = w; w.pos = [0.2, 1.65, 24]; w.alpha = 0; w.doorAt = null; go(w, [[0.2, 1.65, 24], [1.2, 2.2, 24], [2.2, 2.42, 24]], quakeSweep); if (m.t > 60) w.pos = [3.3, 2.3, 24]; }
      }
    }
    // the lights: each points somewhere in the room and wanders; what they hit is for three-hall-quake.js
    const beams = [], time = Math.min(m.t, 150) * 1000;   // (after a while they hold still, and the parked room may rest)
    for (const w of H.guests) if (w.light && w.alpha > 0.5 && !beams.some((b) => Math.hypot(b[9] - w.pos[0], b[10] - w.pos[1]) < 0.95)) {   // (well apart, or the front row is one bright band)
      if (m.t < 150) w.aim += Math.sin(now / 1000 * w.sweep + w.phase) * 0.012;
      const x = w.pos[0], z = w.pos[1], y = 0.33 + 0.42, far = 1.7 + 1.1 * (0.5 + 0.5 * Math.sin(w.phase * 3)), a = w.aim;
      beams.push([x + 0.16 * Math.cos(a), y, z + 0.16 * Math.sin(a), x + far * Math.cos(a), Math.max(0.36, y - 0.18 + 0.55 * Math.sin(w.phase * 5 + time / 2600 * w.sweep)), Math.max(0.12, z + far * Math.sin(a)), w.alpha, 0.46, w.phase, x, z]);
    }
    for (const b of beams) b.length = 9;
    // one of the newcomers holds the light for the janny
    const helper = H.guests[0], j = H.sweeper;
    if (helper?.quakeStands && helper.alpha > 0.5 && j && j.alpha > 0.5) {
      const aim = m.t < 150 ? j.pos : (H.jannyAim ||= [...j.pos]);   // (then the light holds still, so the parked room can rest)
      beams.push([helper.pos[0] - 0.12, 0.78, helper.pos[1], aim[0] + 0.1, 0.4, aim[1], helper.alpha, 0.5, 0]);
    }
    // and some of the seated ones shine theirs over the rows in front
    let lit = 0;
    for (const w of walkers.values()) {
      if (lit >= 24) break;
      if (!w.quakePhone || !w.sitting || w.crew || w.alpha < 0.5) continue;
      lit++;
      const z = w.pos[1], y = (z < 5.9 ? 0.6 : 0.98 + 0.1089 * Math.floor((z - 5.9) / 0.7)) + 0.66, a = -1.57 + 0.9 * Math.sin(time / 1000 * 0.31 + w.phase * 4), far = 1.75 + 0.6 * Math.sin(w.phase * 3);
      beams.push([w.pos[0], y, z - 0.1, w.pos[0] + far * Math.cos(a), y - 0.05 + 0.5 * Math.sin(time / 2300 + w.phase * 5), Math.max(0.12, z + far * Math.sin(a)), 0.8 * w.alpha, 0.42, w.phase, 0.42]);
    }
    // (the room itself is lit by the first dozen: from both lots in turn, so that the light is not all in one place)
    beams.sort((a, b) => (a[8] ?? 0) - (b[8] ?? 0));
    const key = m.t > 150 ? beams.map((b) => b.map((v) => v.toFixed(2)).join()).join(';') : null;
    const damage = quakeParent()?.__threeRoom?.quake?.hall;   // (built a few seconds after a late start)
    if (damage && (!key || key !== H.beamKey)) { damage.beams(beams); H.beamKey = key; }
    const hard = QUAKE_SHAKE_HALL * (filmOnScreen() ? 0.55 : 0.8), k = quakeParent()?.__quakeTremor?.(m, hard) || [0, 0];
    H.shift = k;
    slidesUnder(true); glowAlong();   // (from the first jolt on the slides and the screen's glow move with the wall)
    if (k[0] || k[1]) { const n = quakeParent().__quakeTremor({ ...m, t: m.t + QUAKE_LEAD }, hard); H.lead = [n[0] - k[0], n[1] - k[1], Math.min(5, Math.hypot(...k) * 0.7)]; }   // (third: how much larger the film gets, so that no gap shows at its edge)
  }
  // The opening's shape while the wall shakes concerns #cam alone. Handed down like any other variable, every change made the browser
  // work out the style of the whole audience again: 10 ms a frame, in the lobby too (perf, 25 Dec 2026).
  try { CSS.registerProperty({ name: '--film-clip-now', syntax: '*', inherits: false }); } catch {}
  function glowAlong() {
    const [x, y] = quakeHall.shift, at = x || y ? `${(-x / cam.z).toFixed(2)}px ${(-y / cam.z).toFixed(2)}px` : '';
    if (at !== quakeHall.glow) { quakeHall.glow = at; for (const id of ['glowbloom', 'glowspill', 'pbeam']) $(id).style.translate = at;
      // (the opening the glow is cut out at moves too)
      if (at) $('cam').style.setProperty('--film-clip-now', outsideScreen(screenPoly.map((p) => [+(p[0] - x / cam.z).toFixed(2), +(p[1] - y / cam.z).toFixed(2)]))); else $('cam').style.removeProperty('--film-clip-now'); }
  }

  // ---------- animated emotes on a layer of their own (perf, 24 Nov 2026; ?animlayer=0 = as before) ----------
  // A chatter wearing an animated emote (a GIF, or one of DGG's sprite animations) is repainted with every frame of
  // it, and without a layer of their own that repaint redraws the whole seat-row layer they sit in: 37 such chatters
  // of 137 cost a third of the page's CPU. So while their emote animates (not asleep: a sleeper's emote stands still),
  // their body is a layer of its own and only that small layer is redrawn: about -18% CPU with a full house, the same
  // pixels. Only these chatters: a layer for every chatter thrashed tile memory when zoomed in (see .w in the styles).
  // Checked 40 chatters at a time, so a new emote or a nap is picked up within about 2 s.
  const ANIMLAYER = q.get('animlayer') !== '0';
  // why a requested event is still waiting, in plain words for the panel's Run event line (owner, 10 Dec 2026); the
  // same checks, in the same order, as the events' ready() and canStart() below
  const PHASE_NAMES = { seating: 'Seating', dim: 'Pre-show', film: 'Film', up: 'After the film' };
  function eventWhy(kind) {
    if (quakeShaking()) return 'the cataclysm is running';
    if (tunnelShot) return tunnelShot.lotr ? 'LOTR Balrog is playing' : 'The Long Way Back is playing';
    if (window.worldHall?.agents?.active) return 'A special event is running';
    if (window.worldHall.onAir()) return window.worldHall.onAir();
    const now = 'now: ' + (PHASE_NAMES[show.phase] || show.phase);
    if (show.discussion) return 'the audience Q&A is on';
    if (!L || !screenPoly) return 'the room is still loading';
    if (houseOut) return 'everyone is leaving (house out)';
    if (shotsActive) return 'a screen shot (T1/T2/T3) is playing';
    if (director.follow || director.wantNext) return 'the camera is following someone';
    if (director.outro) return 'the camera is easing out after the film';
    if (alwaysGreen && kind !== 'popcorn-run' && kind !== 'aisle-vendor') return 'the screen is set to always green';
    if (kind === 'phone-check') {
      if (show.phase !== 'dim' || !dark()) return 'it needs Pre-show with the lights down (' + now + ')';
      if (!$('stage').classList.contains('dim-done')) return 'the lights are still going down';
      if (show.screen !== 'auto') return 'the screen is held on one slide';
      if (show.intermissionUntil) return 'an intermission is running';
      if (pushWanted || shotCam) return 'the camera is on the screen';
    } else if (kind === 'popcorn-run' || kind === 'aisle-vendor' || kind === 'interval-ices') {
      if (!HALL_ON) return 'the hallway is switched off';
      if (kind === 'popcorn-run' && !dark()) return 'it needs the lights down';
      if (kind === 'aisle-vendor' && show.phase !== 'seating') return 'it needs Seating (' + now + ')';
      if (kind === 'interval-ices' && !(show.intermissionUntil > Date.now())) return 'it needs a running intermission';
    } else if (kind === 'beach-ball') {
      if (show.phase !== 'seating') return 'it needs Seating (' + now + ')';
      if (show.screen !== 'auto') return 'the screen is held on one slide';
      if (show.intermissionUntil) return 'an intermission is running';
    } else {
      if (filmOnScreen()) return 'the film is on the screen';
      if (show.phase !== 'seating' && show.phase !== 'up') return 'it needs Seating or After the film (' + now + ')';
    }
    if (hall.snacker || walkers.has('#vendor') || hall.cleaning) return 'the hallway staff are busy';
    return 'looking for guests who can take part';
  }
  function eventShowState(st) {   // (a declaration: postState above may run first)
    const cue = st.cue, out = { event: st.event, cue };
    if (cue && ['waiting', 'unavailable'].includes(cue.state)) try { out.why = eventWhy(cue.kind); } catch { /* not ready */ }
    return out;
  }
  const timedPreshows = q.get('events') !== '0' && (!q.has('event') || q.get('events') === '1');
  {
    Promise.all([import('../concepts/cinema-mods/preshow/house-events.js'), import('../concepts/cinema-mods/preshow/phone-check.js')]).then(([{ createHouseEvents }, { startPhoneCheck, availablePhoneUsher }]) => {
      const active = w => walkers.get(w.key) === w && w.sitting && w.seat && w.seen && !w.leaving && !w.out && !w.reeducating;
      preshowEvents = createHouseEvents({
        startPhoneCheck, phonePoint,
        phoneDim: () => show.phase === 'dim' && dark(),
        phoneWide: () => phoneApproach || phoneWide(),
        phoneUsher: () => usher,
        waitingForUsher: () => !availablePhoneUsher(usher),
        phoneRows: () => rows,
        phoneTreads: () => treads,
        phoneCrossV: () => L.walk_route.rear_portal_to_cross_aisle.at(-1)[1],
        phoneLegV: row => row.v - LEG_DV,
        raisePhone(w) {
          if (!w.phone) w.phone = w.bod.appendChild(h('div', 'phone'));
          placeItem(w);
          w.phone.classList.add('on','check-phone');
        },
        phoneFloat: w => floatAt(w, '📵', '#d2e7ff', 39),
        resumePatrol: usherNext,
        blockReason: eventWhy,
        ready: kind => {
          if (window.worldHall.agents?.active || quakeShaking()) return false;
          if (window.worldHall.onAir() || show.discussion) return false;
          if (!L || !screenPoly || houseOut || shotsActive || director.follow || director.wantNext || director.outro) return false;
          if (kind === 'phone-check') return show.phase === 'dim' && dark() && $('stage').classList.contains('dim-done')
            && show.screen === 'auto' && !alwaysGreen && !show.intermissionUntil && !pushWanted && !shotCam;
          if (kind === 'popcorn-run') return HALL_ON && dark();
          if (kind === 'aisle-vendor') return HALL_ON && show.phase === 'seating';
          if (kind === 'interval-ices') return HALL_ON && show.intermissionUntil > Date.now() && !alwaysGreen;
          if (kind === 'beach-ball') return show.phase === 'seating' && show.screen === 'auto' && !show.intermissionUntil && !alwaysGreen;
          return !alwaysGreen && !filmOnScreen() && (show.phase === 'seating' || show.phase === 'up');
        },
        canStart: () => !hall.snacker && !walkers.has('#vendor') && !hall.cleaning,
        startNative: startHallEvent,
        probeNative: kind => startHallEvent(kind, true),
        staff: (id='mic-runner') => crewWalker(id, SB.emotes?.names?.has('FeelsOkayMan') ? 'FeelsOkayMan' : Cinema.defaultEmote('roxy-usher'), {cap:true, pace:1.65}),
        dismissStaff: crewDone,
        breakRemaining: () => Math.max(0,(show.intermissionUntil-Date.now())/1000),
        breakDeadline: () => show.intermissionUntil,
        present: w => walkers.get(w.key) === w,
        toAisle: (runner, seat, aisle) => [[...runner.pos], ...aisleTo(seat.row, aisle > 10 ? 'right' : 'main', aisle).slice(0, -1),
          [aisle + (runner.key === '#interval-ices' ? (aisle < 10 ? .36 : -.36) : 0), seat.v + .12, seat.z]],
        go, hold, face: faceToward, out: crewOut,
        exitEntry: (w, entry) => goOut(w, [[...w.pos], ...entry.slice(0, w.seg + 1).reverse()], crewDone),
        label: w => floatAt(w, 'Audience Q&A', '#ffe5a8', 21),
        active,
        seats: () => seats,
        seated: () => [...walkers.values()].filter(w => active(w) && !w.jan && !w.usher && !w.crew),
        screen: () => screenPoly,
        point: w => P(...w.pos),
        aisleSpot: (u,v,z) => ({x:P(u,v,z)[0],y:P(u,v,z)[1],depth:depthZ(u,v,z)}),
        floor: (u,v) => ({point:P(u,v,24),depth:depthZ(u,v,24)}),
        apex: () => { const su = L.screen?.u || [4.9,13.9]; return P((su[0]+su[1])/2-2.3,L.room?.v[1] ?? 14.9,580); }
      }, q, { allowed: ['aisle-vendor','popcorn-run','popcorn-pass','beach-ball','interval-ices','phone-check'], automatic: timedPreshows, enabled: timedEventsEnabled });
      window.auditoriumEvents = preshowEvents;
      SB.on('msg', m => preshowEvents.message(m));
    }).catch(err => console.warn('[preshow]',err));
  }
  // ---------- 3-D glasses: about one seated chatter in ten wears cardboard red/cyan glasses (owner, 28 Nov 2026) ----------
  // Kept from the retired Paris 3-D preshow. Always the same people (a hash of the name). ?glasses=0: none.
  if (q.get('glasses') !== '0') import('../concepts/cinema-mods/preshow/glasses.js').then(({ wantsGlasses, wearGlasses }) => {
    setInterval(() => {
      for (const w of walkers.values()) {
        // only while the face shows above the seat back (else they would float over it)
        const want = !!(w.sitting && w.seat && w.seen && w.em && w.emH && !w.crew && !w.jan && !w.usher && !w.leaving && !w.out &&
          (w.hideLocal || 0) < w.emH * .3 && wantsGlasses(w.key));
        // (a new emote element, e.g. after reeducation, drops them: put them back on the new one)
        if (w.glasses && (!want || !w.em.contains(w.glasses))) { w.glasses.remove(); w.glasses = null; }
        if (want && !w.glasses) w.glasses = wearGlasses(w);
        // a mirrored emote keeps red over the left eye
        if (w.glasses) { const t = w.em.dataset.flip === 'true' ? 'scaleX(-1)' : ''; if (w.glasses.style.transform !== t) w.glasses.style.transform = t; }
      }
    }, 1000);
  }).catch(err => console.warn('[glasses]', err));
  let animAt = 0;
  function animLayers() {
    if (!ANIMLAYER || !walkers.size) return;
    const list = [...walkers.values()];
    for (let i = 0; i < Math.min(40, list.length); i++) {
      const w = list[animAt++ % list.length];
      const inner = w.em?.querySelector(':scope > .emote');
      let on = false;
      if (inner && !w.em.classList.contains('sb-asleep')) {
        const cs = getComputedStyle(inner);
        on = cs.visibility !== 'hidden' && cs.display !== 'none' && (cs.animationName !== 'none' || /\.gif\b/i.test(cs.backgroundImage));
      }
      if (on !== !!w.animLayer) { w.animLayer = on; w.bod.style.willChange = on ? 'transform' : ''; }
    }
  }
  // Keep the frame timestamp in this document (the parent has a different time origin).
  window.worldHall.send = sendScreen;
  window.worldHall.flightLanded = room => {
    if (bridge.linked && bridge.ws?.readyState === 1) bridge.ws.send(JSON.stringify({ flightLanded: room }));
  };
  window.worldHall.fade = () => dimFade.level;
  window.worldHall.cart = () => cart.u;
  window.worldHall.read = () => {
    const z = +cam.z.toFixed(4), tx = +(960-cam.x*cam.z).toFixed(2), ty = +(540-cam.y*cam.z).toFixed(2);
    const snapshot={cam:{x:(960-tx)/z+quakeHall.shift[0]/z, y:(540-ty)/z+quakeHall.shift[1]/z, z}, lead:quakeHall.lead, fade:dimFade.level, film:filmOnScreen(),
      door:doorAngle(), hinges:door?.geometry,
      layout:L, missing:glMiss.size, dust:readDust()};
    if(!window.worldHall.deferCards)snapshot.sprites=glBuildFast(performance.now());
    else {
      // A covering show may end on this very tick. Build on first use so the
      // return frame has fresh cards without packing hidden frames in advance.
      let cards;
      Object.defineProperty(snapshot,'sprites',{enumerable:true,configurable:true,
        get(){return cards??=glBuildFast(performance.now())},
        set(value){cards=value}});
    }
    return snapshot;
  };
})();
