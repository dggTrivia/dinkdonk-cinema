/*
 * Standby core: Destiny.gg chat through the DSA OBS overlay relay, emotes,
 * chat stats, chat commands, demo traffic and the 1920x1080 stage.
 *
 * URL parameters (all optional):
 *   relay=127.0.0.1:18765  where the DSA overlay relay runs
 *   f=4                    on-stream chat text size, passed to the relay (1..10)
 *   chat=dsa|native|off    DSA chat iframe (default), our own chat list, or none
 *   chatbar=1              keep the DSA toolbar visible (for OBS Interact)
 *   chatcrop=40            px of the DSA iframe cut off at the bottom
 *   title=BE RIGHT BACK    headline;  sub=...  subline
 *   until=21:30            count down to a local time instead of "away for"
 *   cmds=off               ignore !commands from chat
 *   demo=1                 fake chat traffic, for previewing without the relay
 */
(() => {
  'use strict';

  const q = new URLSearchParams(location.search);
  const demo = q.has('demo') && q.get('demo') !== '0';
  const cfg = {
    relay: q.get('relay') || (location.port === '19170' ? '127.0.0.1:18865' : '127.0.0.1:18765'),
    f: q.get('f') || '4',
    demo,
    chat: q.get('chat') || (demo ? 'native' : 'dsa'),
    chatbar: q.get('chatbar') === '1',
    chatcrop: Number(q.get('chatcrop') || 40),
    title: q.get('title'),
    sub: q.get('sub'),
    until: q.get('until'),
    cmds: q.get('cmds') !== 'off',
  };

  // ---------- events ----------
  const handlers = {};
  const on = (type, fn) => { (handlers[type] ||= []).push(fn); };
  const emit = (type, data) => {
    for (const fn of handlers[type] || []) {
      try { fn(data); } catch (error) { console.error(`[standby] ${type} handler`, error); }
    }
  };

  // ---------- stage ----------
  const W = 1920;
  const H = 1080;
  // view = the part of the stage the window shows, in stage px [x0, y0, x1, y1]
  const stage = { scale: 1, el: null, view: [0, 0, W, H] };

  // A close-up can ask Chromium to decode a large still again at a new scale.
  // Draw the selected source once in native pixels. Masked wall and marquee
  // elements keep just their visible rectangle, with the existing CSS mask.
  function cacheArtPlate(im, x = 0, y = 0, width = W, height = H) {
    const surface = document.createElement('canvas');
    surface.setAttribute('aria-hidden', 'true');
    surface.hidden = true;
    Object.assign(surface.style, { position: 'absolute', left: '0', top: '0',
      width: width + 'px', height: height + 'px', pointerEvents: 'none' });
    im.after(surface);
    function showImage() {
      surface.hidden = true;
      im.style.visibility = '';
    }
    function paint() {
      if (!im.complete || !im.naturalWidth) return;
      const sx = im.naturalWidth / W, sy = im.naturalHeight / H;
      // Leave nonstandard art packs in their original image geometry.
      if (!Number.isInteger(sx) || !Number.isInteger(sy)) { showImage(); return; }
      try {
        surface.width = width * sx;
        surface.height = height * sy;
        const ctx = surface.getContext('2d');
        if (!ctx || ctx.isContextLost?.()) { showImage(); return; }
        ctx.drawImage(im, -x * sx, -y * sy);
        surface.hidden = false;
        im.style.visibility = 'hidden';
      } catch { showImage(); }
    }
    im.addEventListener('load', paint);
    im.addEventListener('error', showImage);
    surface.addEventListener('contextlost', showImage);
    surface.addEventListener('contextrestored', paint);
    if (im.complete && im.naturalWidth) paint();
  }

  // cover: fill the window and crop the stage's overflowing sides (centred) instead of letterboxing
  function mountStage(el, { cover = false } = {}) {
    stage.el = el;
    Object.assign(el.style, {
      position: 'absolute', left: '0', top: '0',
      width: `${W}px`, height: `${H}px`, transformOrigin: '0 0', overflow: 'hidden',
    });
    const fit = () => {
      stage.scale = (cover ? Math.max : Math.min)(innerWidth / W, innerHeight / H);
      const x = (innerWidth - W * stage.scale) / 2;
      const y = (innerHeight - H * stage.scale) / 2;
      stage.view = [Math.max(0, -x / stage.scale), Math.max(0, -y / stage.scale),
        Math.min(W, (innerWidth - x) / stage.scale), Math.min(H, (innerHeight - y) / stage.scale)];
      el.style.transform = `translate(${x}px, ${y}px) scale(${stage.scale})`;
      emit('resize', stage.scale);
    };
    addEventListener('resize', fit);
    fit();
  }

  // Sizes a canvas to the real pixels it covers so it stays sharp at 1440p/4K.
  function fitCanvas(canvas, w = W, h = H) {
    const ctx = canvas.getContext('2d');
    const apply = () => {
      const k = stage.scale * (devicePixelRatio || 1);
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(h * k);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(k, 0, 0, k, 0, 0);
    };
    on('resize', apply);
    apply();
    return ctx;
  }

  // ---------- emotes ----------
  const FALLBACK_EMOTES = ['PEPE', 'YEE', 'AYAYA', 'LUL', 'OMEGALUL', 'monkaS', 'Klappa', 'FeelsGoodMan',
    'FeelsBadMan', 'Kappa', 'NOBULLY', 'DuckerZ', 'Wowee', 'PepeLaugh', 'WEOW',
    'BINGQILIN', 'AngelThump', 'Abathur', 'AlienPls', 'Aware', 'Askers', 'COGGERS', 'ASLAN',
    'PepoTurkey', 'OOOO', 'MiyanoHype', 'DANKMEMES', 'POTATO', 'CuckCrab', 'GODSTINY'];
  const emotes = { names: new Set(), css: false, sizes: new Map(), imageUrls: new Map() };
  // Emotes of our own, next to DGG's (owner, 11 Nov 2026): MOPPING is the cpMOP penguin with mop and bucket (what DGG
  // called the emote), so "Add a chatter" can dress someone in it and chat that types it gets it too. Drawn like a DGG
  // emote: a .emote.<name> class, here from a small stylesheet of our own.
  const LOCAL_EMOTES = { MOPPING: { url: 'assets/cpMOP.webp', w: 36, h: 32 } };
  // DGG emotes shown in another version than DGG serves today (owner, 13 Nov 2026): coMMMMfy in its Halloween version,
  // the bouncing picture DGG served in October 2026 (DGG's emotes.json of 24 Oct 2026 in the web archive; the file is
  // still on DGG's CDN). Applies wherever the emote is drawn: walkers, speech bubbles, the panel.
  const EMOTE_OVERRIDES = { coMMMMfy: { url: 'https://cdn.destiny.gg/emotes/66fbbbad234ed.png', w: 34, h: 32 } };
  function addLocalEmotes() {
    for (const n of Object.keys(LOCAL_EMOTES)) emotes.names.add(n);
    if (document.getElementById('sb-local-emotes')) return;
    const st = document.createElement('style');
    st.id = 'sb-local-emotes';
    st.textContent = Object.entries(LOCAL_EMOTES).map(([n, e]) => `.emote.${n} { display: inline-block; width: ${e.w}px; height: ${e.h}px; `
      + `background: url("${e.url}") no-repeat 0 0 / ${e.w}px ${e.h}px; }`).join(' ')
      + Object.entries(EMOTE_OVERRIDES).map(([n, e]) => ` .emote.${n} { width: ${e.w}px !important; height: ${e.h}px !important; `
      + `background: url("${e.url}") no-repeat 0 0 / ${e.w}px ${e.h}px !important; }`).join('');
    document.head.append(st);
  }
  let measureBox = null;

  // A failed list (server or its CDN not ready at page load) is retried every 30 s: before, the 35 fallback names
  // stayed for the whole night (QA 05 Nov). Every success or late stylesheet emits 'emotes' again (handlers are safe).
  let emoteTry = 0;
  async function loadEmotes() {
    emoteTry++;
    try {
      // bounded: chat must connect even if the emote relay hangs
      const res = await fetch('/dgg/emotes.json', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(res.status);
      const names = new Set();
      const imageUrls = new Map();
      for (const e of await res.json()) {
        if (typeof e?.prefix !== 'string' || !e.prefix) continue;
        names.add(e.prefix);
        if (typeof e.image?.[0]?.url === 'string') imageUrls.set(e.prefix, e.image[0].url);
      }
      if (!names.size) throw new Error('empty emote list');
      emotes.imageUrls = imageUrls;
      emotes.names.clear();   // (drops the fallback names of a failed first try)
      names.forEach((n) => emotes.names.add(n));
      addLocalEmotes();
      emotes.sizes.clear();
      await new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/dgg/emotes.css';
        let late = false;
        // a stylesheet that arrives after the 8 s wait: sizes measured meanwhile were text estimates, so measure again
        link.onload = () => { emotes.css = true; loopEmotes(link); if (late) { emotes.sizes.clear(); emit('emotes', emotes); } resolve(); };
        // a failed stylesheet is tried again every 30 s (else every emote stays a text pill all night)
        link.onerror = () => { resolve(); retryCss(link); };
        setTimeout(() => { late = true; resolve(); }, 8000);
        document.head.append(link);
      });
    } catch {
      // Opened as a file or without standby-server.js: names only, drawn as text (and tried again).
      FALLBACK_EMOTES.forEach((n) => emotes.names.add(n));
      addLocalEmotes();
      // The first tries come quickly: a room that is still building keeps the page busy for more than those 8 s, and
      // until the list is there nobody has a picture (30 Dec 2026).
      if (location.protocol !== 'file:' && emoteTry < 60) setTimeout(loadEmotes, emoteTry < 6 ? 2000 : 30_000);
    }
    emit('emotes', emotes);
  }

  // Animated emotes loop for good on our screens (owner, 13 Nov 2026: "some animated emotes appear to play only once or
  // not at all, like the wooyeah one, they should constantly loop"). DGG's chat CSS plays many of them a few times
  // (WooYeah: 6 runs) and keeps the endless version for :hover. Here every emote uses its :hover animation when it has
  // one, and any other animation repeats without end. Only inside our emote boxes (.sb-emote), never DGG's own chat.
  // ... except these, which play once as in DGG's chat (owner, 15 Nov 2026: GODSTINY "should not loop endlessly")
  const PLAY_ONCE = ['GODSTINY', 'CAUGHT', 'GIGACHAD'];   // (CAUGHT, GIGACHAD: owner 15 Nov 2026)
  function loopEmotes(link) {
    let rules = [];
    try { rules = [...(link.sheet?.cssRules || [])]; } catch { /* not readable: the global rule below still applies */ }
    const out = ['.sb-emote > .emote, .sb-emote > .emote::before, .sb-emote > .emote::after { animation-iteration-count: infinite !important; }'];
    for (const r of rules) {
      const m = /^\.emote\.([A-Za-z0-9_-]+):hover$/.exec(r.selectorText || '');
      if (!m || !r.style?.animationName || r.style.animationName === 'none') continue;
      // the :hover rule's own repeat counts, except finite loops become endless: a once-only intro next to an endless
      // loop stays once (owner, 16 Nov 2026: KYSNOW "scrolls" - its intro KYSNOW-ANIM also moves the sprite sheet, and
      // looping it every .5 s slid the sheet instead of stepping the frames)
      const counts = (r.style.animationIterationCount || '').split(',').map((c) => c.trim());
      const loops = counts.some((c) => c === 'infinite');
      const iter = counts.length && loops ? counts.map((c) => (c === '1' ? '1' : 'infinite')).join(', ') : 'infinite';
      out.push(`.sb-emote > .emote.${m[1]} { animation: ${r.style.animation} !important; animation-iteration-count: ${iter} !important; }`);
    }
    // Animations that move the emote itself with `transform` (gachiGASM's shake, pulses, swings) replace the page's own
    // scale(k) while they run, so the emote snapped to its tiny chat size every few frames (owner, 15 Nov 2026: gachiGASM
    // "buggy" in the lobby). Those keyframes are declared again here (the later @keyframes of a name wins) with the
    // page's scale in front: scale(var(--sb-k)) <their transform>; emoteEl sets --sb-k. Keyframes that pseudo-elements
    // use are left alone (they sit inside the scaled emote already).
    const mainAnims = new Set(), pseudoAnims = new Set();
    for (const r of rules) {
      if (!r.selectorText || !r.style?.animationName) continue;
      const set = /::?(before|after)/.test(r.selectorText) ? pseudoAnims : mainAnims;
      for (const n of r.style.animationName.split(',')) if (n.trim() && n.trim() !== 'none') set.add(n.trim());
    }
    for (const kf of rules) {
      if (kf.type !== 7 || !mainAnims.has(kf.name) || pseudoAnims.has(kf.name)) continue;   // 7 = CSSKeyframesRule
      const frames = [...kf.cssRules];
      if (!frames.some((fr) => fr.style.transform)) continue;
      out.push(`@keyframes ${kf.name} { ${frames.map((fr) => {
        const t = fr.style.transform;
        if (!t) return `${fr.keyText} { ${fr.style.cssText} }`;
        const rest = fr.style.cssText.replace(/(^|;)\s*transform\s*:[^;]*;?/, '$1');
        return `${fr.keyText} { ${rest} transform: scale(var(--sb-k, 1)) ${t === 'none' ? '' : t}; }`;
      }).join(' ')} }`);
    }
    // Sprite sheets that step past their own edge (WOOF goes from 0 to +1020 px and back to -1020 px) rely on the background
    // repeating; base.css has no-repeat for every emote, so those frames were empty and WOOF vanished for most of its loop
    // (owner, 16 Nov 2026). Emotes whose own animation moves background-position repeat; still emotes stay no-repeat.
    const posAnims = new Set(rules.filter((kf) => kf.type === 7 && [...kf.cssRules].some((fr) => fr.style.backgroundPosition || fr.style.backgroundPositionX))
      .map((kf) => kf.name));
    const sheets = new Set();
    for (const r of rules) {
      const m = /^\.emote\.([A-Za-z0-9_-]+)(:hover)?$/.exec(r.selectorText || '');
      if (m && (r.style?.animationName || '').split(',').some((n) => posAnims.has(n.trim()))) sheets.add(m[1]);
    }
    for (const n of sheets) out.push(`.sb-emote > .emote.${n} { background-repeat: repeat !important; }`);
    for (const n of PLAY_ONCE) out.push(`.sb-emote > .emote.${n}, .sb-emote > .emote.${n}::before, .sb-emote > .emote.${n}::after { animation-iteration-count: 1 !important; }`);
    let st = document.getElementById('sb-emote-loop');
    if (!st) { st = document.createElement('style'); st.id = 'sb-emote-loop'; }
    st.textContent = out.join(' ');
    document.head.append(st);   // (after DGG's sheet, so it wins)
  }

  let cssTry = 0;
  function retryCss(failed) {
    if (++cssTry > 60) return;
    setTimeout(() => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `/dgg/emotes.css?retry=${cssTry}`;
      link.onload = () => { failed.remove(); emotes.css = true; loopEmotes(link); emotes.sizes.clear(); emit('emotes', emotes); };
      link.onerror = () => { link.remove(); retryCss(failed); };
      document.head.append(link);
    }, 30_000);
  }

  // Real per-frame size from emotes.css (emotes.json reports whole sprite sheets).
  function emoteSize(name) {
    if (emotes.sizes.has(name)) return emotes.sizes.get(name);
    let size = { w: 32, h: 32 };
    if (emotes.css) {
      if (!measureBox) {
        measureBox = document.createElement('div');
        measureBox.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden';
        document.body.append(measureBox);
      }
      const el = document.createElement('span');
      el.className = `emote ${name}`;
      measureBox.append(el);
      const r = el.getBoundingClientRect();
      if (r.width > 2 && r.height > 2) size = { w: r.width, h: r.height };
      el.remove();
    } else {
      size = { w: Math.max(40, name.length * 13), h: 30 };
    }
    emotes.sizes.set(name, size);
    return size;
  }

  // An emote scaled to `height` px, laid out at its scaled size.
  // DGG's chat CSS hangs one-shot effects on some emotes as text glyphs in ::before/::after (GSN's dolphins,
  // BEARSLEEP's 💤, PARDNER's 🔫, ...): they jump once in chat but would hover over an emote standing here. Those are
  // hidden (sb-nob / sb-noa in base.css); pseudo-elements that draw an image are part of the emote and stay.
  // Checked once per emote name.
  const textDecos = new Map();
  function textDeco(name) {
    if (textDecos.has(name)) return textDecos.get(name);
    const probe = document.createElement('span');
    probe.className = `emote ${name}`;
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden';
    document.body.append(probe);
    const glyph = (pe) => {
      const cs = getComputedStyle(probe, pe);
      return !['none', 'normal', '""', "''"].includes(cs.content) && cs.backgroundImage === 'none';
    };
    const d = { before: glyph('::before'), after: glyph('::after') };
    probe.remove();
    textDecos.set(name, d);
    return d;
  }

  function emoteEl(name, height = 32) {
    const { w, h } = emoteSize(name);
    const k = height / h;
    const box = document.createElement('span');
    box.className = 'sb-emote';
    box.style.width = `${w * k}px`;
    box.style.height = `${height}px`;
    const inner = document.createElement('span');
    if (emotes.css) {
      inner.className = `emote ${name}`;
      const deco = textDeco(name);
      if (deco.before) inner.classList.add('sb-nob');
      if (deco.after) inner.classList.add('sb-noa');
      inner.style.transform = `scale(${k})`;
      inner.style.setProperty('--sb-k', String(k));   // (for emote animations that move it: loopEmotes)
    } else {
      inner.className = 'sb-emote-text';
      inner.textContent = name;
      inner.style.fontSize = `${height * 0.55}px`;
    }
    box.append(inner);
    box.dataset.w = String(w * k);
    return box;
  }

  const URL_RE = /\bhttps?:\/\/\S+|\bwww\.\S+/gi;

  function tokenize(text) {
    const out = [];
    for (const part of text.replace(URL_RE, '🔗').split(/(\s+)/)) {
      if (!part) continue;
      const [base, ...mods] = part.split(':');
      if (emotes.names.has(base) && mods.every((m) => /^[a-z]+$/.test(m))) {
        out.push({ t: 'emote', name: base, mods });
      } else {
        out.push({ t: 'text', v: part });
      }
    }
    return out;
  }

  // Appends text and emotes to `el` using text nodes only (never innerHTML).
  function renderTokens(el, tokens, emoteHeight = 28, maxChars = 160) {
    let used = 0;
    for (const tok of tokens) {
      if (used >= maxChars) { el.append('…'); break; }
      if (tok.t === 'emote') {
        el.append(emoteEl(tok.name, emoteHeight));
        used += 4;
      } else {
        const v = tok.v.slice(0, maxChars - used);
        el.append(v);
        used += v.length;
        if (v.length < tok.v.length) { el.append('…'); break; }
      }
    }
    return el;
  }

  // ---------- people ----------
  function hashHue(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % 360;
  }
  const nickColor = (nick, s = 75, l = 68) => `hsl(${hashHue(nick)} ${s}% ${l}%)`;
  const isSub = (features) => features.some((f) => f === 'subscriber' || /^flair(?:1|3|8|13)$/.test(f));

  // Name colours exactly as DGG chat shows them (same rules as the DSA userscript's dggUsernamePresentation):
  // the colour of the user's flair with the lowest priority number (admin = Destiny, sub tiers, mods, bots ...),
  // plain users white; tier 5 is a moving rainbow. flairs.json (via standby-server.js) replaces this built-in
  // copy when it loads.
  const PLAIN_NICK = '#dcdcdc';   // (DGG chat's plain name colour, chat css 15 Nov 2026; was #fff)
  const SUB_TIER_FLAIRS = { 1: 'flair13', 2: 'flair1', 3: 'flair3', 4: 'flair8', 5: 'flair42' };
  let flairs = [
    ['flair17', 1, '#FCE205'], ['admin', 1, '#EE1F1F'], ['flair18', 2, '#f082bb'], ['flair33', 3, '#eb79da', true],
    ['flair42', 3, '#eb79da', true], ['flair7', 3, '#FC4C02'], ['flair12', 3, '#E79015'], ['flair26', 4, '#DD29D2'],
    ['flair8', 4, '#DD29D2'], ['flair24', 5, '#4DB524'], ['flair3', 5, '#4DB524'], ['flair22', 6, '#2ADDC8'],
    ['flair1', 6, '#2ADDC8'], ['flair32', 7, '#59AEEA'], ['flair13', 7, '#59AEEA'], ['flair9', 8, '#59AEEA'],
    ['subscriber', 9, '#59AEEA'], ['bot', 10, '#0088CC'], ['flair11', 11, '#929292'], ['flair125', 126, '#ffd88c'],
    ['moderator', 127, '#DB4C1C'],
  ].map(([name, priority, color, rainbow]) => ({ name, priority, color, rainbow: !!rainbow }));
  function flairColor(features, roles, tier) {
    const has = new Set(features.map((f) => String(f).trim().toLowerCase()).filter(Boolean));
    for (const r of Array.isArray(roles) ? roles : []) {
      const role = String(r).trim().toLowerCase();
      if (role) { has.add(role); has.add(role.replace(/^role[_:-]?/, '')); }
    }
    if (SUB_TIER_FLAIRS[Number(tier)]) { has.add(SUB_TIER_FLAIRS[Number(tier)]); has.add('subscriber'); }
    let best = null;
    for (const f of flairs) if (has.has(f.name) && (!best || f.priority < best.priority)) best = f;
    return best ? { color: best.color, rainbow: best.rainbow } : { color: PLAIN_NICK, rainbow: false };
  }
  // Which way each emote looks by default ('left' | 'right' | 'front'), labelled once from contact sheets
  // (tools/emote-sheet.html); pages mirror an emote so it faces the way it walks. Unknown = 'front' (never mirrored).
  let facing = {};
  async function loadFacing() {
    try { facing = await (await fetch('shared/emote-facing.json', { cache: 'no-store', signal: AbortSignal.timeout(8000) })).json(); } catch { facing = {}; }
  }
  const emoteFacing = (name) => facing[name] || 'front';
  // mirror an emote element so it looks toward dirX (screen x direction: >0 right, <0 left, 0 keeps it)
  function faceEmote(el, name, dirX) {
    const f = emoteFacing(name);
    if (!el || f === 'front' || !dirX) return;
    const flip = (f === 'right') !== (dirX > 0);
    if (el.dataset.flip !== String(flip)) { el.dataset.flip = String(flip); el.style.transform = flip ? 'scaleX(-1)' : ''; }
  }

  // ---------- sleeping emotes (owner, 15 Nov 2026): eyes closed, no animation ----------
  // shared/emote-sleep.json (tools/emote-sleep-build.mjs): per emote the open eyes of its still frame, in native px of
  // the emote's own box, each [x, y, rx, ry, rot, lid colour, line colour, optional mask].
  // A mask replaces the oval with an SVG path in native box px, before rotation, for cropped or irregular eyes.
  // `bg` = a background-position for the still frame when DGG's resting one is off the sprite sheet.
  // sleepEmote(box, name, on) works on an emoteEl box: CSS animations stop (the emote shows DGG's still frame), an
  // animated image is frozen on its selected frame (a 3x canvas over it), and each open eye gets a lid in the
  // skin colour above it with a closed-eye arc across. Mirroring the box mirrors all of it. Off puts it all back.
  const CORE_SRC = document.currentScript?.src || location.href;
  let sleepData = {};
  let sleepCss = false;
  async function loadSleep() {
    try { sleepData = await (await fetch(new URL('emote-sleep.json', CORE_SRC), { cache: 'no-store', signal: AbortSignal.timeout(8000) })).json(); } catch { sleepData = {}; }
  }
  // Match the file the renderer sampled, even during a CSS/list cache mismatch or a local override.
  // The November labels stay under the plain name. A new CDN path or query string keeps the same art.
  function sleepInfo(name, src = emotes.imageUrls.get(name) || LOCAL_EMOTES[name]?.url) {
    const file = src?.split(/[?#]/)[0].split('/').pop();
    return (file && sleepData[`${name}@${file}`]) || sleepData[name] || null;
  }

  // Sleepers use the exact CSS image even if a newer list has dropped it. The cinema's
  // Halloween override predates r2 and needs the versioned URL accepted by the image proxy.
  function sleepSource(src) {
    const url = new URL(src, location.href);
    if (url.origin === location.origin) return url.href;
    if (url.href === EMOTE_OVERRIDES.coMMMMfy.url) url.pathname = '/4.68.0' + url.pathname;
    if (!/^https:\/\/(?:r2cdn\.destiny\.gg|cdn\.destiny\.gg\/[0-9.]+)\/emotes\//.test(url.href)) return null;
    return '/dgg/emote-img?u=' + encodeURIComponent(url.origin + url.pathname);
  }

  // A few animations start before the face enters the picture. Decode only the chosen still, once
  // per source, through the same-origin emote proxy. The page and both atlases share this canvas.
  const sleepFrames = new Map();
  async function sleepFrame(src, frame) {
    if (!frame || typeof ImageDecoder === 'undefined') return null;
    const path = sleepSource(src);
    if (!path) return null;
    const key = path + '#' + frame;
    if (!sleepFrames.has(key)) sleepFrames.set(key, (async () => {
      const res = await fetch(path, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) throw new Error(res.status);
      const dec = new ImageDecoder({ data: await res.arrayBuffer(), type: res.headers.get('Content-Type').split(';')[0] });
      try {
        const { image } = await dec.decode({ frameIndex: frame });
        try {
          const cv = document.createElement('canvas');
          cv.width = image.displayWidth; cv.height = image.displayHeight;
          cv.getContext('2d').drawImage(image, 0, 0);
          return cv;
        } finally { image.close(); }
      } finally { dec.close(); }
    })().catch(() => { sleepFrames.delete(key); return null; }));
    return sleepFrames.get(key);
  }
  const ANIM_IMG = /\.(gif|webp|avif)([?#]|$)/i;
  const SVGNS = 'http://www.w3.org/2000/svg';
  // where a CSS background lands in a lw x lh box (background-size / -position as computed)
  function bgRect(cs, lw, lh, nw, nh) {
    const sz = cs.backgroundSize.split(' ');
    let dw = nw, dh = nh;
    if (sz[0] === 'contain' || sz[0] === 'cover') {
      const s = (sz[0] === 'contain' ? Math.min : Math.max)(lw / nw, lh / nh);
      dw = nw * s; dh = nh * s;
    } else {
      const len = (v, box) => (v == null || v === 'auto' ? null : v.endsWith('%') ? box * parseFloat(v) / 100 : parseFloat(v));
      const a = len(sz[0], lw), b = len(sz[1], lh);
      if (a != null && b != null) { dw = a; dh = b; } else if (a != null) { dw = a; dh = a * nh / nw; } else if (b != null) { dh = b; dw = b * nw / nh; }
    }
    const pos = cs.backgroundPosition.split(',')[0].trim().split(' ');
    const off = (v, free) => (v?.endsWith('%') ? free * parseFloat(v) / 100 : parseFloat(v) || 0);
    return [off(pos[0], lw - dw), off(pos[1] ?? '50%', lh - dh), dw, dh];
  }
  function frozenFrame(inner, lw, lh, ox, oy, cs, src, info) {
    // frame: 0 also flags animated PNGs, which share their extension with stills and sprite sheets.
    if (!src || (info?.frame == null && !ANIM_IMG.test(src))) return null;
    const R = 3;   // drawn at 3x, so director zoom-ins stay sharp
    const cv = document.createElement('canvas');
    cv.className = 'sb-still';
    cv.width = Math.round(lw * R); cv.height = Math.round(lh * R);
    cv.style.cssText = `position:absolute;left:${ox}px;top:${oy}px;width:${lw}px;height:${lh}px;transform:${inner.style.transform || 'none'};transform-origin:0 0`;
    const im = new Image();
    im.onload = async () => {
      const selected = await sleepFrame(src, info?.frame);
      const still = selected || im;
      // Listening enters from offscreen. If decoding fails, keep frame zero free of floating lids.
      if (selected && cv.isConnected) cv.parentElement.querySelector(':scope > .sb-lids')?.style.removeProperty('visibility');
      const [x, y, dw, dh] = bgRect(cs, lw, lh, still.naturalWidth || still.width, still.naturalHeight || still.height);
      const g = cv.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(still, x * R, y * R, dw * R, dh * R);
      if (cv.isConnected) inner.style.visibility = 'hidden';
    };
    im.src = src;
    return cv;
  }
  // the lids of one emote, in its own box px: [{ x, y, rot, rx, ry, lid, line, sw, d }] (one source for the page's SVG
  // and the screen shots' canvas, aud-shots.js)
  function lidShapes(info) {
    return (info?.eyes || []).map(([x, y, rx, ry, rot, lid, line, mask]) => {
      // the closed eye: a soft downward arc (a sleepy "u") across the lid, a little below its middle
      // The native outlines are about a pixel wide even on the largest Pepe eyes.
      const sw = Math.max(0.65, Math.min(1, Math.min(rx, ry * 1.6) * 0.36));
      const yy = y + ry * 0.15, dip = Math.max(0.5, Math.min(ry * 0.7, rx * 0.32));   // (big eyes: a flatter arc)
      return { x, y, rot, rx: rx + 0.35, ry: ry + 0.35, lid, line, mask, sw, d: `M${x - rx * 0.95} ${yy} Q${x} ${yy + dip * 2} ${x + rx * 0.95} ${yy}` };
    });
  }
  // the same lids into a 2D canvas whose units are the emote's box px
  function drawSleepLids(ctx, name, src) {
    for (const e of lidShapes(sleepInfo(name, src))) {
      ctx.save();
      ctx.translate(e.x, e.y);
      if (e.rot) ctx.rotate(e.rot * Math.PI / 180);
      ctx.translate(-e.x, -e.y);
      ctx.fillStyle = e.lid;
      if (e.mask) ctx.fill(new Path2D(e.mask));
      else { ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.lineWidth = e.sw; ctx.lineCap = 'round'; ctx.strokeStyle = e.line;
      ctx.stroke(new Path2D(e.d));
      ctx.restore();
    }
  }
  function sleepEmote(box, name, on, opts = {}) {
    if (!box) return;
    if (!sleepCss) {
      sleepCss = true;
      const st = document.createElement('style');
      // (stronger than the endless-loop rules of loopEmotes and DGG's own)
      st.textContent = '.sb-emote.sb-asleep.sb-asleep > .emote.emote, .sb-emote.sb-asleep.sb-asleep > .emote.emote::before, '
        + '.sb-emote.sb-asleep.sb-asleep > .emote.emote::after { animation: none !important; transition: none !important; }'
        + ' .sb-emote > .sb-lids { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; transform-origin: 0 0; }';
      document.head.append(st);
    }
    const inner = box.querySelector(':scope > .emote');
    box.classList.toggle('sb-asleep', !!on);
    box.querySelectorAll(':scope > .sb-lids, :scope > .sb-still').forEach((n) => n.remove());
    if (!inner) return;
    inner.style.visibility = '';
    inner.style.transformOrigin = on ? '0 0' : '';   // (some DGG emotes scale about their centre: one frame for all)
    if (inner.dataset.sleepBg != null) { inner.style.backgroundPosition = inner.dataset.sleepBg; delete inner.dataset.sleepBg; }
    if (!on) return;
    const cs = getComputedStyle(inner);
    const src = cs.backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
    const info = sleepInfo(name, src);
    if (info?.bg) { inner.dataset.sleepBg = inner.style.backgroundPosition; inner.style.backgroundPosition = info.bg; }
    // the emote's own box (DGG's size, before any scaling) and the page's scale of it
    const fb = emoteSize(name);
    const lw = inner.offsetWidth || fb.w, lh = inner.offsetHeight || fb.h;
    const k = Number(/scale\(([\d.e+-]+)\)/.exec(inner.style.transform)?.[1]) || 1;
    // (where the emote itself sits in its box: a few DGG emotes carry a margin, e.g. GODSTINY -4 px)
    const ox = inner.offsetLeft || 0, oy = inner.offsetTop || 0;
    const still = frozenFrame(inner, lw, lh, ox, oy, cs, src, info);
    if (still) inner.after(still);
    const eyes = opts.lids === false ? null : info?.eyes;
    if (!eyes?.length) return;
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'sb-lids');
    if (info?.frame) svg.style.visibility = 'hidden';
    svg.setAttribute('viewBox', `0 0 ${lw} ${lh}`);
    svg.setAttribute('width', String(lw));
    svg.setAttribute('height', String(lh));
    svg.style.transform = `scale(${k})`;
    svg.style.left = `${ox}px`;
    svg.style.top = `${oy}px`;
    for (const e of lidShapes(info)) {
      const g = document.createElementNS(SVGNS, 'g');
      if (e.rot) g.setAttribute('transform', `rotate(${e.rot} ${e.x} ${e.y})`);
      const el = document.createElementNS(SVGNS, e.mask ? 'path' : 'ellipse');
      el.setAttribute('fill', e.lid);
      if (e.mask) el.setAttribute('d', e.mask);
      else for (const [k2, v] of [['cx', e.x], ['cy', e.y], ['rx', e.rx], ['ry', e.ry]]) el.setAttribute(k2, String(v));
      const p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', e.d);
      for (const [k2, v] of [['fill', 'none'], ['stroke', e.line], ['stroke-width', e.sw], ['stroke-linecap', 'round']]) p.setAttribute(k2, String(v));
      g.append(el, p);
      svg.append(g);
    }
    box.append(svg);
  }

  async function loadFlairs() {
    try {
      const res = await fetch('/dgg/flairs.json', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(res.status);
      const list = (await res.json()).filter((f) => typeof f?.name === 'string' && /^#[0-9a-f]{3,8}$/i.test(f.color || ''));
      if (list.length) flairs = list.map((f) => ({ name: f.name.toLowerCase(), color: f.color, rainbow: !!f.rainbowColor, priority: Number(f.priority) || 0 }));
    } catch { /* keep the built-in copy */ }
  }

  // ---------- stats ----------
  const STOP = new Set(('the and for you that this with are was but not have just what its it\'s his her they them ' +
    'all can get got like dont don\'t im i\'m out yes yeah now one about from your how why who when there their ' +
    'would will been were has had did does into more some than then lol any she him our too very also only').split(' '));
  const stats = {
    times: [], emoteHits: [], wordHits: [], chatters: new Map(),
    connections: 0, users: 0, startedAt: Date.now(), ingested: 0,
  };

  function prune(arr, ms, now) {
    while (arr.length && now - (arr[0].ts ?? arr[0]) > ms) arr.shift();
  }

  function countTop(arr, n) {
    const counts = new Map();
    for (const { k } of arr) counts.set(k, (counts.get(k) || 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, c]) => ({ k, c }));
  }

  const api = {
    mpm: () => { prune(stats.times, 60_000, Date.now()); return stats.times.length; },
    topEmotes: (n = 5) => { prune(stats.emoteHits, 600_000, Date.now()); return countTop(stats.emoteHits, n); },
    topWords: (n = 20) => { prune(stats.wordHits, 300_000, Date.now()); return countTop(stats.wordHits, n); },
    activeChatters(ms = 300_000) {
      const now = Date.now();
      return [...stats.chatters.values()].filter((c) => now - c.last < ms);
    },
    topChatters(n = 5, ms = 600_000) {
      return api.activeChatters(ms).sort((a, b) => b.recent - a.recent).slice(0, n);
    },
  };

  // ---------- messages, combos, commands ----------
  const combo = { emote: null, count: 0, nicks: new Set() };
  const commands = new Map(); // name -> { cooldown, fn, last }
  const userCooldown = new Map();

  function command(names, cooldownMs, fn) {
    for (const name of [].concat(names)) commands.set(name, { cooldown: cooldownMs, fn, last: 0 });
  }

  // a DGG MSG payload as the scenes see it (also used for the shared room's walk-ins, shared/cinema.js)
  function parseMessage(d) {
    const nick = String(d.nick || '');
    const text = String(d.data || '');
    const features = Array.isArray(d.features) ? d.features : [];
    const tokens = tokenize(text);
    const emoteNames = tokens.filter((t) => t.t === 'emote').map((t) => t.name);
    const meaningful = tokens.filter((t) => t.t === 'emote' || t.v.trim());
    const onlyEmote = meaningful.length > 0 && meaningful.every((t) => t.t === 'emote') &&
      new Set(emoteNames).size === 1 ? emoteNames[0] : null;
    const fc = flairColor(features, d.roles, d.subscription?.tier ?? d.subTier);
    return {
      nick, text, tokens, features, ts: Date.now(), onlyEmote,
      emotes: emoteNames, color: fc.color, rainbow: fc.rainbow, sub: isSub(features),
    };
  }

  // ---------- waves: several chatters in the same mood within a few seconds (22 Dec 2026) ----------
  // A combo needs three messages in a row with nothing but the same emote. In 12 minutes of busy chat (751 messages) that
  // happened twice, while OMEGALUL alone was posted 35 times. A wave asks for three different chatters within 20 s, in any
  // message, with any emote of the same mood; an emote without a mood counts for itself. Each mood rests 20 s after a wave.
  const MOODS = [
    ['laugh', /^(LUL|LULW|OMEGALUL|KEKW?|KYEK|PepeLaugh|YeeLaugh|haHAA|GAGAGA|SpeedLaugh|FerretLOL)$/],
    ['cinema', /^CINEMA$/],
    ['clap', /^(Clap|Klappa|IMPRESSED|AngelThump)$/],
    ['shock', /^(monkaS|nathanOOO|OOOO|SWEATSTINY|Concerned|omgBruh|NAHH|UWOTM8)$/],
    ['nod', /^(NODDERS|hesRight|mhm|TRUE|YesHoney|IMEANNN)$/],
    ['sad', /^(PAINSTINY|Smadge|NoTears|widepeepoSad|FeelsBadMan|BibleThump|PepeHands)$/],
    ['jam', /^(pepeJAM|JAMSTINY|catJAM|YAM|RaveDoge|Dancer|DankWave)$/],
    ['bell', /^DinkDonk$/], ['siren', /^(WEEWOO|ALARMA)$/], ['cat', /^(ASLAN|ComfyCat|MotherFuckinGame|wcat)$/]];
  const WAVE_MS = 20_000, WAVE_OF = 3;
  let swell = [];
  const crested = new Map();
  function noteWave(nick, names, now) {
    if (!names.length) return;
    swell = swell.filter((x) => now - x.ts < WAVE_MS);
    for (const name of new Set(names)) {
      const mood = MOODS.find(([, re]) => re.test(name))?.[0] || null, key = mood || name;
      if (swell.some((x) => x.key === key && x.nick === nick)) continue;
      swell.push({ key, nick, name, ts: now });
      if (now - (crested.get(key) || 0) < WAVE_MS) continue;
      const riders = swell.filter((x) => x.key === key);
      if (riders.length < WAVE_OF) continue;
      crested.set(key, now);
      emit('wave', { mood, emote: name, nicks: riders.map((x) => x.nick) });
    }
    if (crested.size > 200) for (const [k, t] of crested) if (now - t > WAVE_MS) crested.delete(k);
  }

  function ingestMessage(d) {
    const nick = String(d.nick || '');
    const text = String(d.data || '');
    if (!nick || !text) return;
    const msg = parseMessage(d);
    const { tokens, onlyEmote, ts: now } = msg;
    const emoteNames = msg.emotes;

    stats.times.push(now);
    for (const e of emoteNames) stats.emoteHits.push({ k: e, ts: now });
    for (const tok of tokens) {
      if (tok.t !== 'text') continue;
      for (const w of tok.v.toLowerCase().match(/[a-z][a-z0-9']{2,18}/g) || []) {
        if (!STOP.has(w)) stats.wordHits.push({ k: w, ts: now });
      }
    }
    const c = stats.chatters.get(nick) || { nick, count: 0, recent: 0, first: now, color: msg.color };
    c.recent = now - (c.last || 0) > 600_000 ? 1 : c.recent + 1;
    c.count += 1;
    c.last = now;
    c.sub = msg.sub;
    stats.chatters.set(nick, c);
    // keep the buffers bounded even in scenes that never read the stats
    if (++stats.ingested % 200 === 0) {
      prune(stats.times, 60_000, now);
      prune(stats.emoteHits, 600_000, now);
      prune(stats.wordHits, 300_000, now);
      for (const [k, v] of stats.chatters) if (now - v.last > 1_800_000) stats.chatters.delete(k);
      for (const [k, t] of userCooldown) if (now - t > 60_000) userCooldown.delete(k);
    }

    emit('msg', msg);
    noteWave(nick, emoteNames, now);

    if (onlyEmote && onlyEmote === combo.emote && !combo.nicks.has(nick)) {
      combo.count += 1;
      combo.nicks.add(nick);
      emit('combo', { emote: combo.emote, count: combo.count, nick });
    } else if (onlyEmote !== combo.emote || !onlyEmote) {
      if (combo.count >= 2) emit('comboEnd', { emote: combo.emote, count: combo.count });
      combo.emote = onlyEmote;
      combo.count = onlyEmote ? 1 : 0;
      combo.nicks = new Set(onlyEmote ? [nick] : []);
    }

    if (cfg.cmds && text.startsWith('!')) {
      const [head, ...args] = text.slice(1).split(/\s+/);
      const cmd = commands.get(head.toLowerCase());
      if (cmd && now - cmd.last >= cmd.cooldown && now - (userCooldown.get(nick) || 0) >= 8_000) {
        cmd.last = now;
        userCooldown.set(nick, now);
        try { cmd.fn({ nick, args, msg }); } catch (error) { console.error(error); }
        emit('command', { name: head.toLowerCase(), nick, args });
      }
    }
  }

  function handleFrame(raw) {
    const sp = raw.indexOf(' ');
    const type = sp < 0 ? raw : raw.slice(0, sp);
    let d = {};
    try { d = JSON.parse(raw.slice(sp + 1)); } catch { /* not every frame has JSON */ }
    if (!d || typeof d !== 'object') d = {};   // 'MSG null' and the like
    switch (type) {
      case 'MSG': ingestMessage(d); break;
      case 'NAMES':
        stats.connections = d.connectioncount || 0;
        stats.users = Array.isArray(d.users) ? d.users.length : 0;
        emit('names', { connections: stats.connections, users: stats.users });
        break;
      case 'JOIN': stats.users += 1; emit('join', d); break;
      case 'QUIT': stats.users = Math.max(0, stats.users - 1); emit('quit', d); break;
      case 'MUTE': case 'BAN':
        // who did it and how, for the auditorium's janny escort (DGG: nick = the mod, data = the target)
        emit('modAction', { kind: type, nick: String(d.data || ''), by: String(d.nick || '') });
        emit('purge', String(d.data || ''));
        break;
      case 'BROADCAST': emit('broadcast', { text: String(d.data || '') }); break;
      case 'SUBSCRIPTION': case 'GIFTSUB': case 'MASSGIFT': case 'DONATION':
        emit('support', { kind: type, nick: String(d.nick || d.user?.nick || 'someone'), text: String(d.data || '') });
        break;
      default: break;
    }
  }

  // ---------- relay connection ----------
  let status = 'connecting';
  const setStatus = (s) => { status = s; emit('status', s); };
  let retry = 0;

  function connect() {
    if (status !== 'offline') setStatus('connecting'); // retries stay "offline" until one succeeds
    let ws;
    try {
      ws = new WebSocket(`ws://${cfg.relay}/__dgg_chat_ws`);
    } catch {
      setTimeout(connect, 5_000);
      return;
    }
    // a relay that stays connected but goes silent (lost its DGG upstream, hung) is dropped after 3 min without a
    // single frame (busy chat, joins and quits never pause that long) and the reconnect below takes over
    let lastFrame = Date.now();
    const watch = setInterval(() => { if (ws.readyState === 1 && Date.now() - lastFrame > 180_000) ws.close(); }, 15_000);
    ws.onopen = () => { retry = 0; lastFrame = Date.now(); setStatus('live'); };
    ws.onmessage = (ev) => { lastFrame = Date.now(); handleFrame(String(ev.data)); };
    ws.onclose = () => {
      clearInterval(watch);
      setStatus('offline');
      setTimeout(connect, Math.min(30_000, 1_000 * 2 ** retry++));
    };
    ws.onerror = () => ws.close();
  }

  // ---------- demo traffic ----------
  const DEMO_NICKS = ['Mooby', 'cocoFan', 'gamer_dad', 'PepoAnon', 'yeeyee', 'Rightoid', 'leftie_lucy', 'Bingus',
    'ThumbAngel', 'popcorn_andy', 'xX_lurk_Xx', 'NeoDGG', 'tinfoilhat', 'MovieBuff', 'kneegrow', 'okayeg',
    'sleepyhead', 'Tuesday', 'Sir_Reginald', 'smolbean', 'directorscut', 'Uberwatch', 'lemonparty', 'ClipThat'];
  const DEMO_LINES = ['what did i miss', 'brb popcorn', 'is the movie over already', 'this standby screen goes hard',
    'who picked this film', 'LETS GO', 'the ending tho', 'my stream is lagging or is it just me',
    'hydrate chat', 'that plot twist was so obvious', 'how long is the break', 'bathroom break respected',
    'sound was off for a sec', 'next one better be good', 'first time catching the watch party', 'CINEMA',
    'pepe vs yee who wins', 'the vibes are immaculate', 'love the music here', 'rate the movie 1-10'];
  const DEMO_EMOTES = ['PEPE', 'YEE', 'AYAYA', 'OMEGALUL', 'monkaS', 'Klappa', 'FeelsGoodMan', 'SoSad', 'Wowee',
    'PepeLaugh', 'WEOW', 'BINGQILIN', 'AngelThump', 'NOBULLY', 'GIMI', 'LUL', 'DuckerZ', 'AlienPls', 'Aware'];

  function startDemo() {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const pool = DEMO_EMOTES.filter((e) => emotes.names.has(e));
    const emotePool = pool.length > 4 ? pool : [...emotes.names].slice(0, 40);
    const cmdList = () => [...commands.keys()];
    handleFrame(`NAMES ${JSON.stringify({ connectioncount: 3120, users: new Array(2480).fill(0) })}`);
    setStatus('demo');
    let comboLeft = 0;
    let comboEmote = null;
    const tick = () => {
      const r = Math.random();
      let data;
      if (comboLeft > 0) { data = comboEmote; comboLeft -= 1; }
      else if (r < 0.06) { comboEmote = pick(emotePool); comboLeft = 3 + Math.floor(Math.random() * 10); data = comboEmote; }
      else if (r < 0.10 && cmdList().length) data = `!${pick(cmdList())}`;
      else if (r < 0.38) data = Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => pick(emotePool)).join(' ');
      else if (r < 0.60) data = `${pick(DEMO_LINES)} ${pick(emotePool)}`;
      else data = pick(DEMO_LINES);
      const features = Math.random() < 0.3 ? ['subscriber'] : [];
      handleFrame(`MSG ${JSON.stringify({ nick: pick(DEMO_NICKS), features, data })}`);
      const burst = Math.sin(Date.now() / 9_000) * 0.5 + 0.5; // waves of activity
      setTimeout(tick, comboLeft > 0 ? 260 : 250 + Math.random() * (1_800 - burst * 1_300));
    };
    setTimeout(tick, 400);
  }

  // ---------- chat panel ----------
  function mountChat(el, { emoteHeight = 30, max = 40 } = {}) {
    el.classList.add('sb-chat');
    if (cfg.chat === 'off') { el.remove(); return; }
    if (cfg.chat === 'dsa') {
      const frame = document.createElement('iframe');
      frame.src = `http://${cfg.relay}/?f=${encodeURIComponent(cfg.f)}`;
      frame.setAttribute('allowtransparency', 'true');
      frame.className = 'sb-chat-frame';
      if (!cfg.chatbar) frame.style.height = `calc(100% + ${cfg.chatcrop}px)`;
      el.append(frame);
      const note = document.createElement('div');
      note.className = 'sb-chat-note';
      note.textContent = 'Chat relay offline — start the DSA overlay (start-windows.bat)';
      el.append(note);
      on('status', (s) => { note.hidden = s !== 'offline'; });
      note.hidden = true;
      return;
    }
    const list = document.createElement('div');
    list.className = 'sb-chat-list';
    el.append(list);
    on('msg', (m) => {
      const line = document.createElement('div');
      line.className = 'sb-chat-line';
      line.dataset.nick = m.nick.toLowerCase();
      const who = document.createElement('span');
      who.className = 'sb-chat-nick';
      who.style.color = m.color;
      who.textContent = m.nick;
      line.append(who, ': ');
      renderTokens(line, m.tokens, emoteHeight, 400);
      list.append(line);
      while (list.children.length > max) list.firstChild.remove();
    });
    on('purge', (nick) => {
      for (const line of list.querySelectorAll(`[data-nick="${CSS.escape(nick.toLowerCase())}"]`)) line.remove();
    });
  }

  // ---------- clock / timer ----------
  function timerText() {
    const now = new Date();
    if (cfg.until && /^\d{1,2}:\d{2}$/.test(cfg.until)) {
      const [h, m] = cfg.until.split(':').map(Number);
      const target = new Date(now);
      target.setHours(h, m, 0, 0);
      const left = Math.max(0, target - now);
      const s = Math.floor(left / 1000);
      return { label: left ? 'back in' : 'any second now', value: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, left };
    }
    const s = Math.floor((now - stats.startedAt) / 1000);
    return { label: 'away for', value: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, left: null };
  }

  const clockText = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // ---------- misc ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function start() {
    Promise.all([loadEmotes(), loadFlairs(), loadFacing(), loadSleep()]).then(() => {
      if (cfg.demo) startDemo();
      else connect();
    });
  }

  window.SB = {
    cfg, on, emit, start, mountStage, cacheArtPlate, fitCanvas, mountChat, command, stats, ...api,
    emoteEl, emoteSize, emoteFacing, emoteBackgroundRect: bgRect, faceEmote, loadSleep, sleepInfo, sleepSource, sleepFrame, sleepEmote, drawSleepLids, tokenize, parseMessage, renderTokens, nickColor, hashHue, timerText, clockText,
    rand, pick, get status() { return status; }, get emotes() { return emotes; }, get view() { return stage.view; }, W, H,
    // For testing from the console: SB.say('someone', '!claw')
    say: (nick, data, features = []) => handleFrame(`MSG ${JSON.stringify({ nick, data, features })}`),
  };
})();
