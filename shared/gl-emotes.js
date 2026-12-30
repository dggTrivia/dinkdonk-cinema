/* Shared WebGL emote atlas for the rooms, screen shots and flight.
 * Keep source frames at native size in RAM. The GPU holds one cell per simultaneous
 * pose for long loops, with optional GPU retention. frameOf pins its UVs for the whole draw. Short loops stay resident.
 */
(() => {
  'use strict';
  const q = new URLSearchParams(location.search);
  const PROBE = q.get('emoteprobe') !== '0';
  const RESIDENT_FRAMES = 16; // storage choice only, never a sampling limit
  const MX = 0.25, MT = 0.3, GUT = 6, LEVELS = 4, GRID = 1 << LEVELS;
  const LOCAL_IMG = { cpMOP: 'assets/cpMOP.webp', MOPPING: 'assets/cpMOP.webp' };

  // ---------- emote sampling (shared by every atlas on the page) ----------
  const pack = q.get('avatar4x') === '0' ? Promise.resolve(new Map())
    : fetch('/avatar-4x/manifest.json').then(async response => {
    if (!response.ok) throw new Error('4× avatar pack unavailable');
    return new Map((await response.json()).map(asset => [
      asset.sourceFile, { ...asset, src: '/avatar-4x/' + asset.file }
    ]));
  }).catch(error => {
    console.warn(error);
    return new Map();
  });
  const qa = q.has('avatarqa') ? window.avatarPlaybackQA = { assets: {}, rooms: {} } : null;
  async function scaledAsset(url) {
    if (!url) return null;
    const parsed = new URL(url, location.href);
    const original = parsed.pathname === '/dgg/emote-img' && parsed.searchParams.get('u');
    const file = new URL(original || parsed, location.href).pathname.split('/').pop();
    return (await pack).get(file);
  }

  let versionedP = null;
  function versioned() {
    versionedP ||= fetch('/dgg/emotes.json', { cache: 'force-cache' }).then((r) => r.json()).then((list) => {
      const m = new Map();
      for (const e of list) for (const im of e?.image || []) if (im?.name && im?.url) m.set(im.name, im.url);
      return m;
    }).catch(() => new Map());
    return versionedP;
  }
  async function proxied(url) {
    const abs = new URL(url, location.href);
    if (abs.origin === location.origin) return abs.href;
    const map = await versioned();
    const v = map.get(abs.pathname.split('/').pop());
    if (v) return `/dgg/emote-img?u=${encodeURIComponent(v)}`;
    if (abs.hostname === 'cdn.destiny.gg' && /^\/emotes\/[\w-]+\.(png|gif|webp|avif)$/.test(abs.pathname)) {
      const ver = /cdn\.destiny\.gg\/([0-9.]+)\//.exec(map.values().next().value || '')?.[1];
      if (ver) return `/dgg/emote-img?u=${encodeURIComponent(`https://cdn.destiny.gg/${ver}${abs.pathname}`)}`;
    }
    // A pinned older picture (core.js EMOTE_OVERRIDES, e.g. the Halloween coMMMMfy) is not in today's list, and DGG's
    // list now points at r2cdn: that host still serves the old files. Without this it stayed a name card (QA 83).
    if (/^(r2)?cdn\.destiny\.gg$/.test(abs.hostname) && /^\/emotes\/[\w-]+\.(png|gif|webp|avif)$/.test(abs.pathname))
      return `/dgg/emote-img?u=${encodeURIComponent(`https://r2cdn.destiny.gg${abs.pathname}`)}`;
    return null;
  }
  const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  // Behind the loading card nobody sees a long step.
  const covered = () => !!window.RoomLoading && !window.RoomLoading.stats.readyAt && !!document.getElementById('room-loading');
  // Once the page shows, decoded frames share about 8 ms per page frame. The faces of a full auditorium arrive together
  // and stopped the page for 150 ms right after the reveal (perf 22 Dec 2026).
  let decodeMs = 0, inLine = 0, turns = Promise.resolve();
  const decodeTurn = () => {
    inLine++;
    return turns = turns.then(async () => {
      if (covered()) decodeMs = 0;
      else if (decodeMs >= 8) { await new Promise(requestAnimationFrame); decodeMs = 0; }
      inLine--;
    });
  };
  async function decodeFrames(src, type, asset = null) {
    if (typeof ImageDecoder === 'undefined') return null;
    let dec;
    try {
      const res = await fetch(src, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) return null;
      dec = new ImageDecoder({ data: await res.arrayBuffer(), type, preferAnimation: true });
      await dec.tracks.ready;
      const count = dec.tracks.selectedTrack.frameCount;
      if (!(count > 1) || (asset && count !== asset.frames)) return null;
      const out = [];
      for (let i = 0; i < count; i++) {
        const { image } = await dec.decode({ frameIndex: i });
        await decodeTurn();
        const from = performance.now();
        try {
          const c = document.createElement('canvas');
          c.width = image.displayWidth; c.height = image.displayHeight;
          c.getContext('2d', { willReadFrequently: q.get('cpuFrames') !== '0' }).drawImage(image, 0, 0);
          // Chrome substitutes 100 ms for GIF delays of zero or one centisecond.
          const ms = asset ? asset.delaysMs[i] : image.duration / 1000;
          const gifTiming = !asset || asset.sourceFormat === 'GIF';
          out.push({ src: c, ms: gifTiming && ms <= 10 ? 100 : ms });
        } finally { image.close(); decodeMs += performance.now() - from; }
      }
      return out;
    } catch { return null; }
    finally { dec?.close(); }
  }
  let probe = null;
  const sheetKey = () => [...document.styleSheets].map((sh) => sh.href || `style:${sh.ownerNode?.textContent?.length ?? '?'}`).join('|');
  function probeReady() {
    if (!PROBE) return null;
    const key = sheetKey();
    if (probe?.key !== key) buildProbe(key);
    return probe.ready && !probe.failed && probe.frame.isConnected ? probe.doc : null;
  }
  function buildProbe(key) {
    probe?.frame?.remove();
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.style.cssText = 'position:absolute;left:-9999px;top:0;width:64px;height:64px;border:0;visibility:hidden;pointer-events:none';
    document.documentElement.append(f);
    const d = f.contentDocument;
    d.open(); d.write('<!doctype html><html><head></head><body></body></html>'); d.close();
    const p = { key, frame: f, doc: d, ready: false, failed: false };
    const waits = [];
    for (const sh of document.styleSheets) {
      const n = sh.ownerNode;
      if (!n) continue;
      let c;
      if (n.tagName === 'LINK') {
        c = d.createElement('link'); c.rel = 'stylesheet'; c.href = n.href;
        waits.push(new Promise((r) => { c.onload = r; c.onerror = () => { p.failed = true; r(); }; }));
      } else { c = d.createElement('style'); c.textContent = n.textContent; }
      if (n.media) c.media = n.media;
      d.head.append(c);
    }
    Promise.all(waits).then(() => { p.ready = true; });
    probe = p;
  }
  const bodySig = () => [...document.body.children].map((e) => `${e.tagName}#${e.id}.${e.className}`).join(',');
  function syncShells(d) {
    const sig = bodySig();
    if (d.shellSig === sig) return;
    d.body.replaceChildren(...[...document.body.children].map((e) => {
      const c = d.createElement(e.tagName);
      if (e.id) c.id = e.id;
      if (typeof e.className === 'string' && e.className) c.className = e.className;
      return c;
    }));
    d.shellSig = sig;
  }
  function sampleEmote(name, still = false, pos = null, at = null) {
    const d = probeReady();
    if (d) { syncShells(d); const r = sampleIn(d, name, still, pos, at); if (r) return r; }
    return sampleIn(document, name, still, pos, at);
  }
  // An emote whose tracks never line up is sampled live, once per pose and wearer. Keep its element in the probe and move
  // its clock; building one per sample was ~7 % of the auditorium's frame.
  const heldSamples = new Map();   // one per emote, shared by every sheet
  function liveSample(name, pos) {
    const key = name + '|' + (pos || '');
    return (at) => {
      const held = heldSamples.get(key);
      const d = probeReady();
      if (!d) return sampleEmote(name, false, pos, at);
      syncShells(d);
      if (held?.wrap.ownerDocument !== d || !held.wrap.isConnected) {
        const first = sampleIn(d, name, false, pos, at, (wrap, anims, read) => heldSamples.set(key, { wrap, anims, read }));
        return first || sampleEmote(name, false, pos, at);
      }
      for (const a of held.anims) a.currentTime = at;
      return held.read(0);
    };
  }
  function sampleIn(doc, name, still, pos = null, at = null, hold = null) {
    const el = doc.createElement('span');
    el.className = `emote ${name}`;
    el.style.cssText = 'position:absolute;left:-9999px;top:0';
    if (pos) el.style.backgroundPosition = pos;   // (as the page sets it inline: an animation would still win)
    if (still) el.style.animation = 'none';
    // The real face is the only child of its .sb-emote. Sibling selectors
    // such as AMOGUS:nth-child(6n-5) must see the same index in the probe.
    const wrap = doc.createElement('span');
    wrap.className = 'sb-emote';
    wrap.append(el);
    doc.body.append(wrap);
    let kept = false;
    try {
      const cs = doc.defaultView.getComputedStyle(el);
      const w = parseFloat(cs.width), h = parseFloat(cs.height);
      const url = /url\(["']?([^"')]+)["']?\)/.exec(cs.backgroundImage)?.[1];
      if (!url || !(w > 1) || !(h > 1)) return null;
      const bg = still && window.SB?.sleepInfo?.(name, url)?.bg;
      if (bg) el.style.backgroundPosition = bg;
      const origin = cs.transformOrigin.split(/\s+/).map((v) => parseFloat(v) || 0);
      const read = (ms) => ({ pos: cs.backgroundPosition, bs: cs.backgroundSize, tf: still ? 'none' : cs.transform, repeat: cs.backgroundRepeat === 'repeat', op: Number(cs.opacity), hue: /^hue-rotate\(/.test(cs.filter) ? cs.filter : '', ms });
      const anims = el.getAnimations().filter((a) => a.effect);
      if (at !== null) {
        for (const a of anims) { a.pause(); a.currentTime = at; }
        if (hold) { kept = true; hold(wrap, anims, read); }
        return read(0);
      }
      const samples = [];
      let intro = 0, once = false;
      if (anims.length) {
        for (const a of anims) a.pause();
        const timings = anims.map(a => a.effect.getTiming());
        const cycles = timings.filter(t => t.iterations === Infinity && t.duration > 0);
        const period = t => t.duration * (t.direction.includes('alternate') ? 2 : 1);
        once = !cycles.length;
        // A finite intro can move a different property while the sheet starts.
        // Seek all animations together so Chrome applies fill, delay and easing.
        for (const t of timings) intro = Math.max(intro, t.delay + (Number.isFinite(t.iterations) ? t.duration * t.iterations : 0));
        const seek = ms => { for (const a of anims) a.currentTime = ms; };
        const sample = (start, length, count) => {
          for (let k = 0; k < count; k++) {
            seek(start + (k + .5) * length / count);
            samples.push(read(length / count));
          }
        };
        if (intro > 0) sample(0, intro, Math.ceil(intro * .06));
        if (once) {
          seek(intro + 1);
          samples.push(read(0)); // hold the CSS end state, including fill:none
        } else {
          const loop = Math.max(...cycles.map(period));
          const main = anims[timings.indexOf(cycles[0])];
          const keys = main.effect.getKeyframes();
          // steps(n) applies separately between keyframes. For a simple sheet,
          // sample the center of each step, including both legs of alternation.
          const steps = /^steps\((\d+)/.exec(keys[0]?.easing || '');
          if (cycles.length === 1 && steps && keys.length === 2) {
            const t = cycles[0];
            const n = Number(steps[1]) * (t.direction.includes('alternate') ? 2 : 1);
            const start = t.delay + Math.ceil((intro - t.delay) / loop) * loop;
            sample(start, loop, n);
            return { url, w, h, origin, samples, intro, offset: (intro - t.delay) % loop };
          }
          // Overlapping tracks (e.g. BONK's reverse jump and alternating sheet)
          // may not share a period. Seek the original CSS by elapsed time instead
          // of restarting the faster track at the slower one's loop boundary.
          if (anims.length > 1 || steps) {
            seek(0);
            const tick = Math.min(1000 / 60, ...anims.map((a, i) => {
              const k = a.effect.getKeyframes();
              const n = Number(/^steps\((\d+)/.exec(k[0]?.easing || '')?.[1]);
              return n && timings[i].duration > 0 ? timings[i].duration / (n * (k.length - 1)) : Infinity;
            }));
            // Many tracks line up after a few loops (BONK takes 2.1 s).
            // Cache that whole cycle instead of querying layout in the draw loop.
            // Look for multiples of the longest period without rounding fractional ms.
            for (let span = loop; span / tick <= 360.001; span += loop) {
              if (cycles.every(t => Math.abs(span / period(t) - Math.round(span / period(t))) < 1e-7)) {
                sample(intro, span, Math.ceil(span / tick - 1e-7));
                return { url, w, h, origin, samples, intro };
              }
            }
            return { url, w, h, origin, samples: [read(tick)], tick };
          }
          // Smooth transform curves have no fixed sprite count.
          sample(intro, loop, Math.ceil(loop * .06));
        }
      } else samples.push(read(1000));
      return { url, w, h, origin, samples, intro, once };
    } finally { if (!kept) wrap.remove(); }
  }
  async function plainFrames(src, type, still = false) {
    let scaled = await scaledAsset(src);
    let frames = !still && scaled?.kind === 'animation'
      ? await decodeFrames(scaled.src, 'image/png', scaled) : null;
    if (!frames && !still && scaled?.kind === 'animation') scaled = null;
    if (!frames && !still && type) frames = await decodeFrames(src, type);
    if (!frames?.length) {
      const img = await loadImg(scaled?.src || src);
      if (!img) return null;
      frames = [{ src: img, ms: 1000 }];
    }
    const nw = frames[0].src.naturalWidth || frames[0].src.width, nh = frames[0].src.naturalHeight || frames[0].src.height;
    const [w, h] = scaled?.sourceSize || [nw, nh];
    return { w, h, scaled, sync: !scaled?.plays, plays: scaled?.plays,
      origin: [w / 2, h / 2],
      frames: frames.map((f) => ({ src: f.src, sx: 0, sy: 0, sw: nw, sh: nh, tf: 'none', op: 1, ms: f.ms })) };
  }
  async function emoteFrames(name, still = false, pos = null) {
    // The janitor always uses the local WebP. Walkers use DGG's current MOPPING when available.
    if (name === 'cpMOP' && !still) return plainFrames(LOCAL_IMG[name], 'image/webp');
    const s = sampleEmote(name, still, pos);
    if (!s && LOCAL_IMG[name]) {
      if (!still) return plainFrames(LOCAL_IMG[name], 'image/webp');
      const job = await plainFrames(LOCAL_IMG[name], null, true);
      return job && { ...job, w: 36, h: 32, url: LOCAL_IMG[name] };
    }
    if (!s) return null;
    const original = (still && window.SB?.sleepSource?.(s.url)) || await proxied(s.url);
    let scaled = await scaledAsset(s.url);
    let src = scaled?.src || original;
    if (!src) return null;
    // The local fallback's background shorthand leaves a 36px background-size
    // behind when DGG supplies its own 32px GIF. Use the actual chat image.
    if (!still && name === 'MOPPING' && /\.gif(?:\?|$)/i.test(s.url)) return plainFrames(original, 'image/gif');
    const frame = still && window.SB?.sleepInfo?.(name, s.url)?.frame;
    const selected = frame && await window.SB?.sleepFrame?.(src, frame);
    const flat = s.samples.length > 1 && !s.intro && !s.once && s.samples.every((p) => p.pos === s.samples[0].pos && p.bs === s.samples[0].bs);
    const cssMotion = !!s.tick || s.samples.length > 1;
    const canDecode = !still && (scaled?.kind === 'animation' || (!cssMotion || flat));
    let gif = canDecode && scaled?.kind === 'animation'
      ? await decodeFrames(src, 'image/png', scaled) : null;
    if (canDecode && scaled?.kind === 'animation' && !gif) {
      scaled = null;
      src = original;
    }
    const type = /\.(gif|webp|avif|png)(?:\?|$)/i.exec(s.url)?.[1]?.toLowerCase();
    if (!gif && !scaled && type && !still && (!cssMotion || flat)) gif = await decodeFrames(src, 'image/' + type);
    // Canvas drawImage freezes animated images on frame zero unless a different still was selected.
    const base = gif ? null : selected || await loadImg(src);
    if (!gif && !base) return null;
    const rect = (im, smp) => {
      const nw = im.naturalWidth || im.width, nh = im.naturalHeight || im.height;
      // (values split at top-level spaces and commas only: Chrome reports an animated position as `calc(0% - 567px) 50%`;
      // split on every space, NOTHINGBURGER's last frame came out NaN and its cell stayed empty, 1 Dec 2026)
      const parts = (str) => { const out = []; let d = 0, cur = ''; for (const ch of String(str)) {
        if (ch === '(') d++; else if (ch === ')') d--;
        if (!d && (ch === ',')) break;
        if (!d && /\s/.test(ch)) { if (cur) out.push(cur); cur = ''; } else cur += ch; }
        if (cur) out.push(cur); return out; };
      const bs = parts(smp.bs), pos = parts(smp.pos);
      let kx = scaled ? .25 : 1, ky = kx;
      if (bs[0] && bs[0] !== 'auto' && parseFloat(bs[0])) { kx = parseFloat(bs[0]) / nw; ky = bs[1] && bs[1] !== 'auto' ? parseFloat(bs[1]) / nh : kx; }
      // a length, a percentage (of box - picture, as CSS positions do) or a calc() sum of them
      const off = (v, box, size) => {
        if (!v) return 0;
        let sum = 0;
        for (const [, sign, num, unit] of v.replace(/\s+/g, '').matchAll(/([+-]?)(\d*\.?\d+(?:e[+-]?\d+)?)(%|px)?/gi)) {
          const n = (sign === '-' ? -1 : 1) * parseFloat(num);
          sum += unit === '%' ? (n / 100) * (box - size) : n;
        }
        return sum;
      };
      const px = off(pos[0], s.w, nw * kx), py = off(pos[1] ?? pos[0], s.h, nh * ky);
      // (a stepped sheet wraps round like the page's repeating background; so does a box that lands wholly outside the picture)
      const wrap = (v, n, cell) => ((smp.repeat && cell < n - 0.5) || v >= n || v + cell <= 0 ? ((v % n) + n) % n : v);
      return { sx: wrap(-px / kx, nw, s.w / kx), sy: wrap(-py / ky, nh, s.h / ky), sw: s.w / kx, sh: s.h / ky };
    };
    const cssFrame = smp => ({ src: base, ...rect(base, smp), repeat: smp.repeat, hue: smp.hue, tf: smp.tf, op: smp.op, ms: smp.ms });
    const live = s.tick ? liveSample(name, pos) : null;
    const animatedFrame = (image, sample) => ({
      src: image.src, ...rect(image.src, sample), repeat: sample.repeat,
      hue: sample.hue, tf: sample.tf, op: sample.op, ms: image.ms,
    });
    let seek = s.tick ? time => cssFrame(live(time) || s.samples[0]) : null;
    const frames = gif ? gif.map(image => animatedFrame(image, s.samples[0])) : s.samples.map(cssFrame);
    const combined = gif && cssMotion;
    let tick = s.tick, imageIndex = null;
    if (combined) {
      // Some APNGs and AVIFs also use CSS for transforms. Keep both clocks:
      // CSS chooses the pose while the image chooses its intrinsic frame.
      const ends = arcs => {
        let total = 0;
        return arcs.map(frame => total += frame.ms);
      };
      const indexAt = (timeline, time) => {
        let lo = 0, hi = timeline.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (time < timeline[mid]) hi = mid;
          else lo = mid + 1;
        }
        return lo;
      };
      const imageEnds = ends(gif), imageCycle = imageEnds.at(-1);
      const cssEnds = ends(s.samples), cssIntro = s.intro || 0, cssCycle = cssEnds.at(-1) - cssIntro;
      tick = Math.min(1000 / 60, s.tick || Infinity, ...gif.map(image => image.ms || Infinity));
      imageIndex = time => indexAt(imageEnds, scaled?.plays && time >= imageCycle * scaled.plays
        ? imageCycle : time % imageCycle);
      seek = time => {
        const cssTime = !s.once && cssCycle > 0 && time >= cssIntro
          ? cssIntro + (time - cssIntro + (s.offset || 0)) % cssCycle : time;
        const sample = s.tick ? live(time) : s.samples[indexAt(cssEnds, cssTime)];
        return animatedFrame(gif[imageIndex(time)], sample || s.samples[0]);
      };
    }
    return { w: s.w, h: s.h, origin: s.origin, frames, seek, tick, imageIndex,
      intro: s.intro, offset: s.offset, once: s.once, sync: !!gif && !combined && !scaled?.plays,
      plays: gif && !combined ? scaled?.plays : null, scaled, url: s.url, skipLids: frame && !selected };
  }

  // ---------- enlarge poses on the GPU (perf, 21 Dec 2026) ----------
  // A long loop repaints its cell on every pose, and a cell holds a ~30 px emote enlarged to 128-192 px plus its mips:
  // 16-36 times the picture's own pixels, 150-280 MB of uploads a second. Send the native pixels instead and draw the
  // same enlargement (canvas bilinear, same edges, 2x2 box mips) into the cell. ?emotegpu=0 = upload the cells.
  const GPU_POSES = q.get('emotegpu') !== '0';
  const SHEET_W = 1024, SHEET_H = 512, POSE_FLOATS = 19;
  const posePrograms = new WeakMap();   // one per context: sheets come and go during a stream
  function poseProgram(gl) {
    if (posePrograms.has(gl)) return posePrograms.get(gl);
    const shader = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, `#version 300 es
      layout(location=0) in vec4 aCell; layout(location=1) in vec4 aSrc; layout(location=2) in vec3 aX;
      layout(location=3) in vec3 aY; layout(location=4) in vec4 aClip; layout(location=5) in float aOp;
      uniform float side;
      flat out vec4 cell, src, clip; flat out vec3 mx, my; flat out float op;
      void main(){
        cell=aCell; src=aSrc; clip=aClip; mx=aX; my=aY; op=aOp;
        vec2 at=aCell.xy+vec2(gl_VertexID&1,gl_VertexID>>1)*aCell.zw;
        gl_Position=vec4(at/side*2.-1.,0.,1.);
      }`));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp int;
      flat in vec4 cell, src, clip; flat in vec3 mx, my; flat in float op;
      uniform sampler2D sheet; uniform int span;   // span: texels of level 0 per texel of this level
      out vec4 color;
      void main(){
        vec2 first=floor(gl_FragCoord.xy)*float(span)-cell.xy, texel=1./vec2(textureSize(sheet,0));
        vec2 perPixel=vec2(length(mx.xy),length(my.xy));
        bool turned=abs(mx.y*my.x)>1e-7;
        vec4 sum=vec4(0.);
        for(int j=0;j<span;j++)for(int i=0;i<span;i++){
          vec3 p=vec3(first+vec2(i,j)+.5,1.);
          if(p.x<clip.x||p.y<clip.y||p.x>clip.z||p.y>clip.w)continue;
          vec2 s=vec2(dot(mx,p),dot(my,p));
          // The canvas fills whole pixels by their center on an upright box and softens a turned one.
          vec2 room=min(s,src.zw-s);
          vec2 edge=turned?clamp(room/perPixel+.5,0.,1.):step(0.,room);
          float cover=edge.x*edge.y;
          if(cover>0.)sum+=cover*textureLod(sheet,(src.xy+clamp(s,vec2(.5),src.zw-.5))*texel,0.);
        }
        color=sum*op/float(span*span);
      }`));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('[gl-emotes] pose program', gl.getProgramInfoLog(prog)); posePrograms.set(gl, null); return null; }
    const made = { prog, side: gl.getUniformLocation(prog, 'side'), sheet: gl.getUniformLocation(prog, 'sheet'), span: gl.getUniformLocation(prog, 'span') };
    posePrograms.set(gl, made);
    return made;
  }
  // Emotes are uploaded between frames too: never with the flip another texture's upload may have left on (put back after)
  function unflipped(gl, upload) {
    const flip = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
    if (flip) gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    try { upload(); } finally { if (flip) gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); }
  }
  function poseDrawer(gl, tex, side) {
    const at = poseProgram(gl);
    if (!at) return null;
    const { prog } = at;
    const keep = { prog: gl.getParameter(gl.CURRENT_PROGRAM), vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING), buf: gl.getParameter(gl.ARRAY_BUFFER_BINDING),
      fb: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), tex: gl.getParameter(gl.TEXTURE_BINDING_2D) };
    const sheet = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, sheet);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, SHEET_W, SHEET_H);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const buffer = gl.createBuffer(), vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    let offset = 0;
    [4, 4, 3, 3, 4, 1].forEach((n, i) => {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, POSE_FLOATS * 4, offset * 4); gl.vertexAttribDivisor(i, 1);
      offset += n;
    });
    const targets = [];
    let ok = true;
    for (let l = 0; l <= LEVELS; l++) {
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, l);
      ok &&= gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      targets.push(fb);
    }
    gl.useProgram(prog);
    gl.uniform1i(at.sheet, 0);
    gl.useProgram(keep.prog); gl.bindVertexArray(keep.vao); gl.bindBuffer(gl.ARRAY_BUFFER, keep.buf);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, keep.fb); gl.bindTexture(gl.TEXTURE_2D, keep.tex);
    const pixels = new Uint8Array(SHEET_W * SHEET_H * 4), CAPS = [gl.DEPTH_TEST, gl.BLEND, gl.SCISSOR_TEST, gl.CULL_FACE, gl.STENCIL_TEST];
    let data = new Float32Array(POSE_FLOATS * 64);
    const free = () => { for (const fb of targets) gl.deleteFramebuffer(fb); gl.deleteTexture(sheet); gl.deleteBuffer(buffer); gl.deleteVertexArray(vao); };
    if (!ok) { free(); return null; }
    // poses: iterable of {cell, native: {w, h, bytes}, mx, my, clip, op}. Restores every binding it changes (asking for the
    // viewport or color mask would wait for the GPU process: callers draw to the whole canvas with every channel on).
    function draw(poses) {
      const list = [...poses];
      const was = { prog: gl.getParameter(gl.CURRENT_PROGRAM), vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING), buf: gl.getParameter(gl.ARRAY_BUFFER_BINDING),
        fb: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), unit: gl.getParameter(gl.ACTIVE_TEXTURE) };
      const on = CAPS.filter((c) => gl.isEnabled(c));
      gl.activeTexture(gl.TEXTURE0);
      const bound = gl.getParameter(gl.TEXTURE_BINDING_2D);
      for (const c of on) gl.disable(c);
      gl.useProgram(prog); gl.uniform1f(at.side, side); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bindTexture(gl.TEXTURE_2D, sheet);
      for (let from = 0; from < list.length;) {
        let x = 0, y = 0, row = 0, n = 0;
        if (data.length < (list.length - from) * POSE_FLOATS) data = new Float32Array((list.length - from) * POSE_FLOATS * 2);
        for (; from < list.length; from++) {
          const p = list[from], { w, h, bytes } = p.native;
          if (x + w > SHEET_W) { x = 0; y += row; row = 0; }
          if (y + h > SHEET_H) break;
          for (let j = 0; j < h; j++) pixels.set(bytes.subarray(j * w * 4, (j + 1) * w * 4), ((y + j) * SHEET_W + x) * 4);
          data.set(p.cell, n); data[n + 4] = x; data[n + 5] = y; data[n + 6] = w; data[n + 7] = h;
          data.set(p.mx, n + 8); data.set(p.my, n + 11); data.set(p.clip, n + 14); data[n + 18] = p.op;
          n += POSE_FLOATS; x += w; row = Math.max(row, h);
        }
        unflipped(gl, () => gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SHEET_W, y + row, gl.RGBA, gl.UNSIGNED_BYTE, pixels.subarray(0, SHEET_W * (y + row) * 4)));
        gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n), gl.STREAM_DRAW);
        for (let l = 0; l <= LEVELS; l++) {
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, targets[l]);
          gl.viewport(0, 0, side >> l, side >> l);
          gl.uniform1i(at.span, 1 << l);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n / POSE_FLOATS);
        }
      }
      gl.bindTexture(gl.TEXTURE_2D, bound); gl.activeTexture(was.unit);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, was.fb); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.useProgram(was.prog); gl.bindVertexArray(was.vao); gl.bindBuffer(gl.ARRAY_BUFFER, was.buf);
      for (const c of on) gl.enable(c);
    }
    return { draw, free };
  }

  // ---------- one atlas per WebGL context ----------
  // the rare looks' face tints ('tint:' keys; keep equal to the pages' .em > [data-tint] filters)
  const TINTS = { gold: 'sepia(1) saturate(3.4) hue-rotate(-12deg) brightness(1.12) contrast(1.05)',
    purple: 'sepia(1) saturate(3) hue-rotate(228deg) brightness(1.02) contrast(1.05)' };
  function create(gl, { cellH = 128, tag = 'gl-emotes', budget = 3.5, size, retainPoses = false, timeout = 6000 } = {}) {
    // 4096² streaming by default: the 8192² pose store costs ~270 MiB more VRAM and the owner's 6 GB card runs near full
    // on stream (job 38); it saved ~5 % CPU per draw at 30 fps (Claude, 16 Dec 2026). ?emoteatlas=8192 opts in.
    // (17 Dec 2026, 3D auditorium: 8192² re-tested uncapped; uploads ~0 but GPU-process CPU +4 ms and GPU +0.3 ms per frame,
    // long gaps not reliably fewer, so it stays opt-in.)
    const ATLAS = retainPoses && q.get('emoteatlas') === '8192' && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192 ? 8192 : 4096;
    // The auditorium can keep previously drawn poses on the GPU. Reserve
    // the final fifth for new faces and fall back to streaming as it fills.
    const retain = () => ATLAS > 4096 && ay + rowH <= 6500;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, LEVELS + 1, gl.RGBA8, ATLAS, ATLAS);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, LEVELS);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    function fit(w, h) {
      if (w > cv.width) cv.width = w;
      if (h > cv.height) cv.height = h;
    }
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    let ax = 0, ay = 0, rowH = 0, full = false, mipDirty = true, dead = false;
    // Cache prepared, premultiplied mip chains only for poses actually drawn.
    // Eviction costs a repaint, never a lost frame. Shots have a smaller budget.
    const maxBytes = (size ? 32 : 512) * 1024 * 1024;
    const cache = new Map();
    let api = null;   // the returned atlas; api.onPaint (optional) sees each cell's pixels as they are uploaded
    let cachedBytes = 0;
    const infos = new Map();
    const jobs = [];
    const poses = GPU_POSES ? poseDrawer(gl, tex, ATLAS) : null;
    const due = new Map();   // slot -> the pose to draw into it before the next use (flushMips)
    const made = { gpu: 0, cpu: 0 };
    const align = n => Math.ceil(n / GRID) * GRID;
    function place(cw, ch, dynamic = false) {
      // Animated rectangles own whole texels through mip level four.
      if (dynamic) {
        ax = align(ax);
        if (ax + align(cw + 2 * GUT) > ATLAS) { ax = 0; ay += rowH; rowH = 0; }
        const y = align(ay), h = align(ch + 2 * GUT);
        if (y + h > ATLAS || align(cw + 2 * GUT) > ATLAS) return null;
        const at = [ax + GUT, y + GUT];
        ax += align(cw + 2 * GUT);
        rowH = Math.max(rowH, y - ay + h);
        return at;
      }
      const w = cw + 2 * GUT, h = ch + 2 * GUT;
      if (ax + w > ATLAS) { ax = 0; ay += rowH; rowH = 0; }
      if (w > ATLAS || ay + h > ATLAS) return null;
      const at = [ax + GUT, ay + GUT];
      ax += w; rowH = Math.max(rowH, h);
      return at;
    }
    function put(x, y, pixels) {
      unflipped(gl, () => {
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        try { gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, pixels); }
        finally { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
      });
    }
    function enqueue(key, run) {
      if (dead) return;
      jobs.push({ key, run });
      if (jobs.length === 1) requestAnimationFrame(drain);
    }
    function drain() {
      if (dead) return;
      // Behind the loading card use most of the frame, so the reveal waits less for faces.
      const deadline = performance.now() + (covered() ? Math.max(budget, 24) : budget);
      do {
        const { key, run } = jobs[0];
        try { if (run.next().done) jobs.shift(); }
        catch (e) {
          jobs.shift();
          infos.set(key, null); // a failed upload must not stall loading or prewarming
          console.warn('[' + tag + '] atlas cell:', e.message);
        }
      } while (jobs.length && performance.now() < deadline);
      if (jobs.length) requestAnimationFrame(drain);
    }
    function ensure(key) {
      if (infos.has(key)) return;
      infos.set(key, 'pending');
      const item = key.startsWith('img:');
      const sleeper = key.startsWith('sleep:') ? key.slice(6) : null;
      // 'pos:<name>@<background-position>': a fixed cell of the sheet (the page's gold WEOW / purple Cabge)
      const at = key.startsWith('pos:') ? key.indexOf('@') : -1;
      const posName = at > 0 ? key.slice(4, at) : null, pos = at > 0 ? key.slice(at + 1) : null;
      // 'tint:<gold|purple>:<name>': the emote with its face tinted (the page's golden WEOW / purple Cabge since DGG's
      // Dec 2026 sheets have no rare cell; the same filter as the page's .em > [data-tint] CSS, baked into the cell)
      const tc = key.startsWith('tint:') ? key.indexOf(':', 5) : -1;
      const tint = tc > 0 ? TINTS[key.slice(5, tc)] || null : null, tintName = tc > 0 ? key.slice(tc + 1) : null;
      // (time in which decoded frames wait for their turn doesn't count: those faces are on their way)
      const limit = (p, ms) => Promise.race([p, new Promise((r) => {
        let left = ms, over = false;
        const tick = () => {
          if (over) return;
          if (!inLine) left -= 250;
          if (left <= 0) r(null); else setTimeout(tick, 250);
        };
        p.finally(() => { over = true; });
        setTimeout(tick, 250);
      })]);
      const load = () => (item ? plainFrames(key.slice(4)) : emoteFrames(sleeper || posName || tintName || key, !!sleeper, pos)).catch(() => null);
      enqueue(key, sample());
      function* sample() {
        const first = load();
        limit(first, timeout).then((job) => {
          enqueue(key, pack(job));
          // The name card is only a stand-in while the face is slow (a busy
          // PC, several pages sharing the server). Swap the real face in when
          // it arrives, and try again a few times before keeping the card.
          if (!job && !item) first.then((late) => late ? enqueue(key, pack(late)) : again(1));
        });
      }
      function again(n) {
        if (n > 4 || dead) return;
        setTimeout(() => {
          if (dead || !infos.get(key)?.fallback) return;
          load().then((job) => job ? enqueue(key, pack(job)) : again(n + 1));
        }, 15000 * n);
      }
      function* pack(job) {
        const w = job?.w || 40, h = job?.h || 30;
        const mx = item ? 0.02 : MX, mt = item ? 0.02 : MT;
        // (an item picture keeps its own size, up to 512 px tall: tile sheets are cut into cells by uv)
        const height = item ? Math.min(512, h) : cellH;
        const [boxW, boxH] = size ? size(w, h, item) : [height * w / h, height];
        const cellW = Math.ceil(boxW * (1 + 2 * mx)), cellHt = Math.ceil(boxH * (1 + mt));
        const list = job?.frames?.length ? job.frames : [null];
        if (qa && job) qa.assets[tag + ':' + key] = {
          file: job.scaled?.file || null, kind: job.scaled?.kind || null,
          frames: list.length, size: [list[0].src.width, list[0].src.height],
          distinctSpriteCells: new Set(list.map(frame => frame.sx + ',' + frame.sy)).size,
          delays: list.map(frame => frame.ms), plays: job.plays,
        };
        // Keep short loops resident so the most common faces incur no per-draw
        // uploads. Longer loops use only as many cells as are on screen at once.
        const dynamic = !!job?.seek || list.length > RESIDENT_FRAMES || (list.length > 1 && ay + rowH > 3000);
        const pad = dynamic ? GUT : 0;
        const width = dynamic ? align(cellW + 2 * pad) : cellW;
        const heightPx = dynamic ? align(cellHt + 2 * pad) : cellHt;
        const info = { mx, mt, w, h, boxW, boxH, cellW, cellH: cellHt, frames: [], total: 0, fallback: !job };
        for (const fr of list) {
          const ms = fr?.ms ?? 1000;
          info.total += ms;
          info.frames.push({ ms, end: info.total });
        }
        function allocate() {
          const at = place(cellW, cellHt, dynamic);
          if (!at) { full = true; console.warn('[' + tag + '] emote atlas full'); return null; }
          const [x, y] = at;
          return { x, y, index: -1, used: -1, u0: (x + .5) / ATLAS, v0: (y + .5) / ATLAS,
            u1: (x + cellW - .5) / ATLAS, v1: (y + cellHt - .5) / ATLAS };
        }
        function raster(fr) {
          const bx = pad + boxW * mx, by = pad + boxH * mt;
          fit(width, heightPx);
          ctx.save();
          ctx.clearRect(0, 0, width, heightPx);
          ctx.beginPath(); ctx.rect(pad, pad, cellW, cellHt); ctx.clip();
          if (fr) {
            ctx.translate(bx, by);
            ctx.scale(boxW / w, boxH / h);
            const m = /matrix\(([^)]+)\)/.exec(fr.tf || '');
            if (m) {
              const [a, b, c2, d, e, f] = m[1].split(',').map(Number);
              ctx.translate(job.origin[0], job.origin[1]);
              ctx.transform(a, b, c2, d, e, f);
              ctx.translate(-job.origin[0], -job.origin[1]);
            }
            ctx.globalAlpha = fr.op;
            if (tint || fr.hue) ctx.filter = tint || fr.hue;
            ctx.drawImage(fr.src, fr.sx, fr.sy, fr.sw, fr.sh, 0, 0, w, h);
            if (fr.repeat) {
              const nw = fr.src.naturalWidth || fr.src.width;
              if (fr.sx + fr.sw > nw + .001) ctx.drawImage(fr.src, fr.sx - nw, fr.sy, fr.sw, fr.sh, 0, 0, w, h);
            }
            if (tint || fr.hue) ctx.filter = 'none';
            if (sleeper && !job.skipLids) window.SB?.drawSleepLids?.(ctx, sleeper, job.url);
          } else if (!item) {
            ctx.fillStyle = 'rgba(30,26,48,.85)';
            ctx.fillRect(bx, by + boxH * 0.3, boxW, boxH * 0.4);
            ctx.fillStyle = '#ddd';
            ctx.font = `600 ${Math.round(boxH * 0.22)}px Oswald, Arial Narrow, sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(sleeper || key, bx + boxW / 2, by + boxH / 2, boxW);
          }
          ctx.restore();
          const pixels = ctx.getImageData(0, 0, width, heightPx);
          if (!dynamic) return pixels;
          // Convert once to the shader's premultiplied RGBA. A 2x2 box filter
          // then works directly on all four channels, including soft edges.
          const p = pixels.data;
          for (let i = 0; i < p.length; i += 4) {
            const a = p[i + 3];
            if (a === 0 || a === 255) continue;
            p[i] = p[i] * a / 255;
            p[i + 1] = p[i + 1] * a / 255;
            p[i + 2] = p[i + 2] * a / 255;
          }
          const levels = [new Uint8Array(p.buffer)];
          for (let l = 1; l <= LEVELS; l++) {
            const src = levels[l - 1], dst = new Uint8Array(src.length / 4);
            const stride = (width >> (l - 1)) * 4;
            let j = 0;
            for (let row = 0; row < src.length; row += 2 * stride) {
              for (let i = row; i < row + stride; i += 8) {
                for (let c = i; c < i + 4; c++) dst[j++] = (src[c] + src[c + 4] + src[c + stride] + src[c + stride + 4] + 2) >> 2;
              }
            }
            levels.push(dst);
          }
          return levels;
        }
        // The pose's own pixels (premultiplied) and where the cell samples them, or null when the canvas has to draw it:
        // tints, hue filters and eyelids, pictures larger than their cell, and boxes off the pixel grid.
        function native(fr) {
          if (!fr || sleeper || tint || fr.hue || fr.sw > boxW || fr.sh > boxH || fr.sh > SHEET_H) return null;
          const sx = Math.round(fr.sx), sy = Math.round(fr.sy), sw = Math.round(fr.sw), sh = Math.round(fr.sh);
          if (sw < 1 || sh < 1 || Math.abs(fr.sx - sx) + Math.abs(fr.sy - sy) + Math.abs(fr.sw - sw) + Math.abs(fr.sh - sh) > .01) return null;
          const nw = fr.src.naturalWidth || fr.src.width, nh = fr.src.naturalHeight || fr.src.height;
          if (sx < 0 || sy < 0 || sy + sh > nh || (sx + sw > nw && !fr.repeat)) return null;
          let ia = 1, ib = 0, ic = 0, id = 1, e = 0, f = 0;
          const m = /matrix\(([^)]+)\)/.exec(fr.tf || '');
          if (m) {
            const [a, b, c, d, te, tf] = m[1].split(',').map(Number), det = a * d - b * c;
            if (!(Math.abs(det) > .01)) return null;
            ia = d / det; ib = -b / det; ic = -c / det; id = a / det; e = te; f = tf;
          }
          const key = job.seek ? `${sx},${sy},${sw},${sh}` : fr, store = job.seek ? (info.natives ||= new Map()) : cache;
          let n = store.get(key);
          if (Array.isArray(n)) { drop(key, n); n = null; }   // paint() kept its mip levels here
          if (n) { if (store === cache) cache.delete(key); }
          else {
            fit(sw, sh);
            ctx.clearRect(0, 0, sw, sh);
            ctx.drawImage(fr.src, sx, sy, sw, sh, 0, 0, sw, sh);
            if (sx + sw > nw) ctx.drawImage(fr.src, sx - nw, sy, sw, sh, 0, 0, sw, sh);
            const p = ctx.getImageData(0, 0, sw, sh).data;
            for (let i = 0; i < p.length; i += 4) {
              const a = p[i + 3];
              if (a === 0 || a === 255) continue;
              p[i] = p[i] * a / 255; p[i + 1] = p[i + 1] * a / 255; p[i + 2] = p[i + 2] * a / 255;
            }
            n = { w: sw, h: sh, bytes: new Uint8Array(p.buffer), byteLength: p.length };
            if (store === cache) cachedBytes += n.byteLength;
            else if (store.size > 256) store.clear();
          }
          store.set(key, n);
          // cell pixel -> css box -> before the css transform -> source pixel
          const kx = w / boxW, ky = h / boxH, bx = pad + boxW * mx, by = pad + boxH * mt, [ox, oy] = job.origin || [0, 0];
          const px = -bx * kx - ox - e, py = -by * ky - oy - f, ux = sw / w, uy = sh / h;
          return { native: n, op: fr.op ?? 1, clip: [pad, pad, pad + cellW, pad + cellHt],
            mx: [ia * kx * ux, ic * ky * ux, (ia * px + ic * py + ox) * ux], my: [ib * kx * uy, id * ky * uy, (ib * px + id * py + oy) * uy] };
        }
        // Both ways to upload a pose share the cache but keep different things: forget the other one's.
        function drop(key, v) {
          for (const bytes of v.bytes ? [v] : v) cachedBytes -= bytes.byteLength;
          cache.delete(key);
        }
        function trim() {
          while (cachedBytes > maxBytes && cache.size) {
            const oldest = cache.keys().next().value, v = cache.get(oldest);
            for (const bytes of v.bytes ? [v] : v) cachedBytes -= bytes.byteLength;
            cache.delete(oldest);
          }
        }
        function paint(slot, index, pose = list[index]) {
          if (dead) return;
          slot.index = index;
          if (dynamic && poses && !api?.onPaint) {
            const p = native(pose);
            if (p) {
              p.cell = [slot.x - pad, slot.y - pad, width, heightPx];
              due.set(slot, p); made.gpu++;
              trim();
              return;
            }
          }
          due.delete(slot); made.cpu++;
          gl.bindTexture(gl.TEXTURE_2D, tex);
          if (!dynamic) {
            const pixels = raster(pose);
            api?.onPaint?.(info, index, pixels.data, width, 0, 0, false);
            put(slot.x, slot.y, pixels);
            return;
          }
          let levels = cache.get(pose);
          if (levels?.bytes) { drop(pose, levels); levels = null; }   // native() kept the pose's own pixels here
          if (levels) cache.delete(pose);
          else {
            levels = raster(pose);
            if (!job.seek && !retain()) for (const bytes of levels) cachedBytes += bytes.byteLength;
            trim();
          }
          if (!job.seek && !retain()) cache.set(pose, levels);
          api?.onPaint?.(info, index, levels[0], width, pad, pad, true);
          unflipped(gl, () => {
            for (let l = 0; l <= LEVELS; l++) {
              gl.texSubImage2D(gl.TEXTURE_2D, l, (slot.x - pad) >> l, (slot.y - pad) >> l,
                width >> l, heightPx >> l, gl.RGBA, gl.UNSIGNED_BYTE, levels[l]);
            }
          });
        }
        const first = allocate();
        if (!first) { infos.set(key, null); return; }
        paint(first, 0);
        Object.assign(info.frames[0], first);
        if (!dynamic) {
          for (let i = 1; i < list.length; i++) {
            yield;
            const slot = allocate();
            if (!slot) { infos.set(key, null); return; }
            paint(slot, i);
            Object.assign(info.frames[i], slot);
          }
          mipDirty = true;
        }
        if (list.length > 1 || job?.seek) {
          // Existing per-walker phases are stable identity tokens. Start each CSS
          // timeline on first use. Decoded images use the shared page clock.
          const slots = [first], starts = new Map(), byIndex = new Map([[0, first]]);
          const intro = job.intro || 0, loop = info.total - intro;
          info.current = (phase, now) => {
            let time = now;
            if (!job.sync) {
              if (!starts.has(phase)) {
                if (starts.size >= 512) starts.delete(starts.keys().next().value);
                starts.set(phase, now);
              }
              time = Math.max(0, now - starts.get(phase));
            }
            if (job.plays && time >= loop * job.plays) time = info.total;
            else if (!job.seek && !job.once && time >= intro && loop > 0)
              time = intro + (time - intro + (job.offset || 0)) % loop;
            let lo = 0, hi = list.length - 1;
            while (lo < hi) {
              const mid = (lo + hi) >> 1;
              if (time < info.frames[mid].end) hi = mid;
              else lo = mid + 1;
            }
            if (job.seek) lo = Math.floor(time / job.tick);
            if (qa && job.scaled) {
              const item = (qa.rooms[tag] ||= {})[key] ||= { draws: 0, frames: [], wraps: 0, last: null };
              item.draws++;
              const imageFrame = job.imageIndex ? job.imageIndex(lo * job.tick) : lo;
              if (item.last !== null && imageFrame < item.last) item.wraps++;
              item.last = imageFrame;
              if (!item.frames.includes(imageFrame)) item.frames.push(imageFrame);
            }
            if (!dynamic) return info.frames[lo];
            // Never overwrite a cell referenced by another quad in this draw.
            let slot = byIndex.get(lo);
            if (!slot) {
              if (job.seek || !retain()) slot = slots.find(s => s.used !== now);
              if (!slot) {
                slot = allocate();
                if (!slot) return first;
                slots.push(slot);
              }
              byIndex.delete(slot.index);
              byIndex.set(lo, slot);
              paint(slot, lo, job.seek ? job.seek(job.imageIndex ? lo * job.tick : time) : list[lo]);
            }
            slot.used = now;
            return slot;
          };
        }
        infos.set(key, job || !item ? info : null);
      }
    }
    function info(key) {
      const v = infos.get(key);
      if (v === undefined) ensure(key);
      return v;
    }
    // a picture drawn by the page with Canvas 2D (text cards, emoji, small CSS-drawn props): w x h stage px drawn at
    // `scale` px per stage px, packed once under `key` (no margins), uploaded at once; draw(ctx) works in stage px
    function custom(key, w, h, scale, draw) {
      const v = infos.get(key);
      if (v !== undefined) return v;
      if (dead) return null;
      const cw = Math.ceil(w * scale), ch = Math.ceil(h * scale);
      const at = place(cw, ch);
      if (!at) { full = true; infos.set(key, null); return null; }
      const [cx, cy] = at;
      fit(cw, ch);
      ctx.save();
      ctx.clearRect(0, 0, cw, ch);
      ctx.beginPath(); ctx.rect(0, 0, cw, ch); ctx.clip();
      ctx.scale(scale, scale);
      try { draw(ctx); } finally { ctx.restore(); }
      const pixels = ctx.getImageData(0, 0, cw, ch);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      put(cx, cy, pixels);
      mipDirty = true;
      const inf = { mx: 0, mt: 0, w, h, total: 1000,
        frames: [{ u0: (cx + 0.5) / ATLAS, v0: (cy + 0.5) / ATLAS, u1: (cx + cw - 0.5) / ATLAS, v1: (cy + ch - 0.5) / ATLAS, ms: 1000 }] };
      infos.set(key, inf);
      return inf;
    }
    function frameOf(inf, phase, now) {
      return inf.current ? inf.current(phase, now) : inf.frames[0];
    }
    function flushMips() {
      if (dead) return;
      if (due.size) { poses.draw(due.values()); due.clear(); }
      if (!mipDirty) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.generateMipmap(gl.TEXTURE_2D);
      mipDirty = false;
    }
    // QA readback without retaining a second 64 MiB sheet.
    function cellCoverage(key) {
      const inf = infos.get(key);
      if (!inf?.frames) return inf ?? 'none';
      const old = gl.getParameter(gl.FRAMEBUFFER_BINDING), fb = gl.createFramebuffer();
      try {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        const pixels = new Uint8Array(inf.cellW * inf.cellH * 4);
        return inf.frames.filter(f => f.x !== undefined).map(f => {
          gl.readPixels(f.x, f.y, inf.cellW, inf.cellH, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          let count = 0;
          for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 20) count++;
          return [count, pixels.length / 4];
        });
      } finally { gl.bindFramebuffer(gl.FRAMEBUFFER, old); gl.deleteFramebuffer(fb); }
    }
    // Free the sheet now: late decodes and pose changes skip it instead of writing into it (faceBank swaps).
    function dispose() {
      if (dead) return;
      dead = true; jobs.length = 0; cache.clear(); due.clear(); cachedBytes = 0;
      poses?.free();
      gl.deleteTexture(tex);
    }
    // onPaint(info, frameIndex, rgba, rowWidth, x, y, premultiplied): optional, off unless a page sets it. The cell is
    // cellW x cellH at (x, y) in rgba; copy it during the call (the buffer is reused).
    return api = { tex, info, ensure, custom, frameOf, flushMips, cellCoverage, dispose, entries: infos, side: ATLAS, onPaint: null,
      stats: () => ({ entries: infos.size, cachedBytes, poses: { ...made }, scratch: cv.width * cv.height * 4, full, used: ay + rowH }) };
  }
  function probeCheck(names, sleepers) {
    const d = probeReady();
    if (!d) return { error: 'probe not ready', failed: !!probe?.failed };
    const bad = []; let n = 0, empty = 0; syncShells(d);
    for (const nm of names) for (const still of sleepers ? [false, true] : [false]) {
      n++;
      const a = sampleIn(document, nm, still), b = sampleIn(d, nm, still);
      if (!a && !b) empty++;
      else if (JSON.stringify(a) !== JSON.stringify(b)) bad.push({ nm, still });
    }
    return { checked: n, bothEmpty: empty, compared: n - empty, differ: bad.length, probeIsIframe: true, bad: bad.slice(0, 10) };
  }
  window.GLEmotes = { create, scaledAsset, emoteFrames, probeCheck, sample: (name, still) => sampleEmote(name, still), frames: (name) => emoteFrames(name).then((j) => j && { w: j.w, h: j.h, frames: j.frames.map((f) => ({ sx: f.sx, sy: f.sy, sw: f.sw, sh: f.sh, nw: f.src.naturalWidth || f.src.width, nh: f.src.naturalHeight || f.src.height, tf: f.tf, op: f.op })) }) };
})();
