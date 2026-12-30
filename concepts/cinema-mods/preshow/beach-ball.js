// Festival beach ball (owner, 28 Nov 2026): no camera move. Someone in the audience tosses a beach ball up and it is
// batted around the whole house between different seated guests for about 20 seconds, then it sails off and is gone.
const clamp = n => Math.max(0, Math.min(1, n));
const smooth = n => { const t = clamp(n); return t*t*(3-2*t); };
const radius = 17, duration = 20, lead = 1.6;

function guestsOf(host) {
  return host.seated().filter(w => !w.dozing && !w.pendingSeat && w.box && w.bod && w.emW)
    .map(w => ({w, seat:w.seat, x:host.point(w)[0], top:w.box[1] + 10, scale:(w.box[2]-w.box[0]-20)/w.emW}));
}
// where a guest's hand meets the ball: just above the head, on the side the ball comes from or goes to
const hitPoint = (g, side) => [g.x + side*(g.w.emW*.3+6)*g.scale, g.top - radius - 6];

export function startBeachBall(host, reduced, probe=false) {
  const pool = guestsOf(host);
  if (pool.length < 4) return null;
  if(probe)return true;
  const hands = new Map();   // guest -> arm element, made on their first touch
  function arm(g) {
    if (hands.has(g)) return hands.get(g);
    const el = document.createElement('span'), palm = document.createElement('span');
    el.className = 'beach-volley-hand'; el.setAttribute('aria-hidden','true');
    const length = Math.max(18, g.w.emH*.44+6);
    el.style.cssText = 'position:absolute;width:6px;border-radius:4px;background:#e4b569;box-shadow:0 0 0 1px #41372c;transform-origin:50% 100%;pointer-events:none;z-index:3;opacity:0';
    Object.assign(el.style, {height:length+'px', left:(g.w.emW*.3-3)+'px', top:(-g.w.emH*.53-length)+'px'});
    palm.textContent = '✋';
    palm.style.cssText = 'position:absolute;left:50%;top:0;transform:translate(-50%,-70%);font:19px/1 "Segoe UI Emoji",sans-serif';
    el.append(palm); g.w.bod.append(el); hands.set(g, el);
    return el;
  }
  // the next guest: someone else within one hit's reach, preferring parts of the house the ball hasn't visited
  // lately, so it travels all over instead of staying in one corner (review, 28 Nov 2026)
  function pick(from, recent, visited) {
    const live = guestsOf(host).filter(g => !recent.includes(g.w));
    const reach = g => Math.hypot(g.x-from[0], (g.top-from[1])*1.4);
    const fits = live.filter(g => { const d = reach(g); return d > 170 && d < 620; });
    const list = fits.length ? fits : live;
    if (!list.length) return null;
    const fresh = g => Math.min(...visited.map(([x, y]) => Math.hypot(g.x-x, g.top-y)));
    return list.map(g => [g, fresh(g) + Math.random()*160]).sort((a, b) => b[1]-a[1])[0][0];
  }
  const first = pool[Math.floor(Math.random()*pool.length)];
  const hops = [];   // {g, at (s), side, point}
  let t = 0, began = null, ended = false;
  const requested = performance.now();
  function plan(now) {
    // extend the chain of hits until the 20 s are covered
    while (!ended && (hops.at(-1)?.at ?? 0) < Math.min(duration, t + 4)) {
      const prev = hops.at(-1);
      if (!prev) { hops.push({g:first, at:lead, side:1, point:hitPoint(first, 1)}); continue; }
      if (prev.at > duration - 2.2) { ended = true; break; }
      const recent = hops.slice(-3).map(h => h.g.w);
      const next = pick(prev.point, recent, hops.slice(-5).map(h => h.point));
      if (!next) { ended = true; break; }
      const side = next.x >= prev.g.x ? -1 : 1;
      const point = hitPoint(next, side);
      const dist = Math.hypot(point[0]-prev.point[0], point[1]-prev.point[1]);
      hops.push({g:next, at:prev.at + 1.05 + dist/700, side, point});
    }
  }
  const ball = document.createElement('img');
  ball.src = new URL('./beach-ball.webp', import.meta.url).href;
  ball.className = 'festival-beach-ball';
  ball.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;width:'+(radius*2)+'px;height:'+(radius*2)+'px;object-fit:contain;opacity:0';
  // drawn on top of the chat-bubble layer, above every head and bubble, so its flight and its exit stay visible;
  // world points go through the camera's transform each frame
  const cam = document.getElementById('cam'), layer = document.getElementById('bubbles') || document.getElementById('names') || cam;
  ball.style.zIndex = '50';
  layer.append(ball);
  const toLayer = (x, y) => {
    if (layer === cam) return [x, y, 1];
    const m = new DOMMatrixReadOnly(getComputedStyle(cam).transform);
    const p = m.transformPoint({x, y});
    return [p.x, p.y, Math.hypot(m.a, m.b)];
  };
  function cancel() { ball.remove(); for (const el of hands.values()) el.remove(); }
  const touch = g => hops.reduce((k, h) => h.g === g ? Math.max(k, 1-Math.abs(t-h.at)/.5) : k, 0);
  function state() {
    const now = performance.now();
    if (!ball.isConnected) { cancel(); return 'interrupted'; }   // (a room reset empties the bubble layer)
    if (!ball.naturalWidth) return ball.complete || now-requested>5000 ? 'interrupted' : 'playing';
    if (began === null) began = now;
    t = (now-began)/1000;
    plan(now);
    const last = hops.at(-1);
    const finish = last.at + 2.2;   // the last hit sends it up and away
    if (t >= finish) { cancel(); return 'complete'; }
    if (guestsOf(host).length < 3) return 'interrupted';
    let x, y, spin = reduced ? 0 : t*260;
    if (t < lead) {   // tossed up from the first guest's hands
      const [hx, hy] = hops[0].point;
      const up = smooth(t/lead);
      x = hx; y = hy + 18*(1-up) - 70*Math.sin(Math.PI*up)*.9;
    } else {
      const i = Math.max(0, hops.findLastIndex(h => h.at <= t));
      const a = hops[i], b = hops[i+1];
      if (b) {
        const p = clamp((t-a.at)/(b.at-a.at));
        const d = Math.hypot(b.point[0]-a.point[0], b.point[1]-a.point[1]);
        const arc = reduced ? 40 : Math.min(170, 70 + d*.18);   // over the seats, not up into the back wall
        x = a.point[0] + (b.point[0]-a.point[0])*p;
        y = a.point[1] + (b.point[1]-a.point[1])*p - arc*4*p*(1-p);
      } else {   // the last hit: a big swat up and away toward the screen, shrinking as it goes
        const p = clamp((t-a.at)/2.2);
        x = a.point[0] + 220*p; y = a.point[1] - 260*p + 90*p*p;
        spin *= 1 + p;
      }
    }
    const fade = clamp(t/.35) * (1 - clamp((t - (last.at + 1.2))/1));
    const [sx, sy, k] = toLayer(x, y), away = t > last.at ? 1 - .6*clamp((t-last.at)/2.2) : 1;
    ball.style.transform = 'translate('+(sx-radius).toFixed(1)+'px,'+(sy-radius).toFixed(1)+'px) scale('+(k*away).toFixed(3)+') rotate('+spin.toFixed(1)+'deg)';
    ball.style.opacity = fade.toFixed(2);
    for (const h of hops) {
      const g = h.g, k = touch(g);
      if (!k && !hands.has(g)) continue;
      const el = arm(g), strength = g === hops[0].g && t < lead ? 1 : k;
      el.style.left = (h.side*g.w.emW*.3-3)+'px';
      el.style.opacity = Math.min(1, strength*2).toFixed(2);
      el.style.transform = 'rotate('+(h.side*(64-40*strength)).toFixed(1)+'deg) scaleY('+(.55+.45*strength).toFixed(2)+')';
    }
    return 'playing';
  }
  function pose(w) {
    const g = hops.find(h => h.g.w === w)?.g;
    if (!g) return;
    const k = touch(g);
    return k ? {lift:(reduced?2:9)*k, tilt:(reduced?2:8)*k, sq:1-.05*k} : undefined;
  }
  state();
  return {state, pose, cancel, camera:() => null};
}
