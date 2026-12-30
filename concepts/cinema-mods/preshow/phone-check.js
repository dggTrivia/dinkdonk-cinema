// Only the patrol usher uses these routes. The ice-cream server is a separate crew walker.
const AISLES = [3.475, 15.15];
const near = (a, b) => Math.abs(a - b) < .02;

function chooseCast(host, from) {
  const guests = host.seated().filter(w => w.box && !w.dozing && !w.shushBy && !w.spotBy && !w.pendingSeat);
  const rows = host.phoneRows(), cross = host.phoneCrossV();
  let best = null;
  for (const aisle of AISLES) {
    const distance = w => Math.abs(w.seat.u - aisle);
    const nearby = guests.filter(w => distance(w) <= 4.5);
    const startV = near(from[0], aisle) ? from[1] : cross;
    const crossing = near(from[0], aisle) ? 0 : Math.abs(from[1]-cross) + Math.abs(from[0]-aisle);
    for (let i = 0; i + 1 < rows.length; i++) {
      // Visit the first row actually encountered from this direction, then
      // sweep from the aisle seat into the row. Borrow the aisle phone if needed.
      const pair = rows.slice(i,i+2).sort((a,b) =>
        Math.abs(host.phoneLegV(a)-startV) - Math.abs(host.phoneLegV(b)-startV));
      const [first, second] = pair.map(row => nearby.filter(w => w.seat.row === row).sort((a,b) => distance(a)-distance(b)));
      if (!first.length || !second.length) continue;
      const visibleHead = w => w.emH - w.hideLocal;
      const atAisle = seats => seats.find(w => w.phone) || seats[0];
      const cast = [atAisle(first),atAisle(second)];
      const innerRank = w => (w.phone ? 12 : 0) + (second.includes(w) ? 2 : 0)
        + Math.min(42,visibleHead(w)) / 5 - Math.abs(distance(w)-2.8);
      const extra = [...first,...second].filter(w => !cast.includes(w)).sort((a,b) => innerRank(b)-innerRank(a))[0];
      if (extra) cast.push(extra);
      cast.sort((a,b) => pair.indexOf(a.seat.row)-pair.indexOf(b.seat.row) || distance(a)-distance(b));
      const walk = crossing + Math.abs(host.phoneLegV(pair[0])-startV) + Math.abs(pair[1].v-pair[0].v);
      const score = cast.length * 3 + cast.filter(w => w.phone).length * .7
        + Math.min(40,visibleHead(cast.at(-1))) / 20 - 3*walk;
      if (!best || score > best.score) best = {cast, aisle, score};
    }
  }
  return best;
}

// Stand just to one side of the projected phones. The nearest aisle seat can
// otherwise put the usher directly in front of the handset in this camera.
function rowStops(host, cast, aisle, usher) {
  const rows = [...new Set(cast.map(w => w.seat.row))];
  const treads = host.phoneTreads();
  let best, bestScore = -Infinity;
  for (const offset of [0,-.45,.45,-.85,.85,-1.15,1.15]) {
    const stops = new Map(rows.map(row => {
      const v = host.phoneLegV(row)+offset;
      const tread = treads.find(([lo,hi]) => v >= lo && v < hi);
      return [row,{v,z:tread?.[2] ?? (v < treads[0][0] ? 24 : row.z)}];
    }));
    let score = Infinity;
    for (const w of cast) {
      const stop = stops.get(w.seat.row), foot = host.aisleSpot(aisle,stop.v,stop.z);
      const [x,y] = host.phonePoint(w), dx = x-foot.x;
      const clear = Math.max(Math.abs(dx)-usher.emW/2, foot.y-usher.emH-y, y-foot.y);
      const throwLength = Math.hypot(Math.abs(dx)-usher.emW*.3, y-foot.y+usher.emH*.45);
      score = Math.min(score,clear-12,throwLength-44);
    }
    // Choose the smallest offset that clears every handset and shows a beam.
    score = Math.min(score,0) - Math.abs(offset);
    if (score > bestScore) { bestScore = score; best = stops; }
  }
  return best;
}

// Follow the same treads as aisleTo in either direction. A change of stair aisle
// always crosses the level cross-aisle at its foot.
function route(host, from, aisle, stop) {
  const cross = host.phoneCrossV();
  const path = [[...from]];
  const currentAisle = AISLES.find(u => near(from[0], u));
  const treads = host.phoneTreads();
  function along(u, v, z) {
    const start = path.at(-1)[1];
    const between = treads.filter(([a,b]) => {
      const mid = (a+b)/2;
      return mid > Math.min(start,v) && mid < Math.max(start,v);
    });
    if (start > v) between.reverse();
    for (const [a,b,height] of between) path.push([u,(a+b)/2,height]);
    path.push([u,v,z]);
  }
  if (currentAisle !== aisle) {
    if (!near(from[1], cross) && currentAisle != null) along(currentAisle, cross, 24);
    path.push([aisle,cross,24]);
  }
  if (stop) along(aisle, stop.v, stop.z);
  else along(aisle, cross, 24);
  return path;
}

export function availablePhoneUsher(u) {
  // An ordinary patrol, including its return leg, can turn immediately. Keep
  // queued calls intact. An active escort, guide or visit keeps its walker.
  return !!u && u.seen && u.box && !u.inCorr && !u.leaving && (!u.task || (u.task === 'patrol-back' && AISLES.some(a => near(a,u.pos[0]))));
}

export function startPhoneCheck(host, reduced, probe=false) {
  if (!host.phoneWide()) return null;
  const u = host.phoneUsher();
  if (!availablePhoneUsher(u)) return null;
  const cross = host.phoneCrossV();
  // At the tunnel mouth the ramp and stair overlap in projection but differ
  // in height. Keep the entrance route up to their level junction.
  const ingress = !near(u.pos[1],cross) && !AISLES.some(a => near(a,u.pos[0]))
    ? u.path.slice(u.seg+1) : [];
  const junction = ingress.at(-1) || u.pos;
  const group = chooseCast(host, junction);
  if (!group) return null;
  if(probe)return true;
  const {cast, aisle} = group;
  const stops = rowStops(host,cast,aisle,u);
  const firstStop = stops.get(cast[0].seat.row);
  const approach = [[...u.pos],...ingress,...route(host,junction,aisle,firstStop).slice(1)];
  u.round = u.sweep = u.spot = null;
  u.task = 'phone-check';
  u.wait = 0;
  u.pace = 1.25;
  const original = cast.map(w => ({phone:w.phone, on:w.phone?.classList.contains('on'), cool:w.shushCool}));
  for (const w of cast) {
    w.checkPhone = true;
    w.phone?.classList.remove('on');
    w.shushCool = Infinity;
  }
  const floats = [];
  let state = 'playing', index = 0, litAt = 0, dipAt = 0, releaseAt = 0;
  function reveal() {
    if (litAt) return;
    litAt = performance.now();
    u.pace = .92;
    for (const w of cast) host.raisePhone(w);
  }
  const finish = result => {
    if (state !== 'playing') return;
    state = result;
    for (const el of floats) el.remove();
    for (const [i,w] of cast.entries()) {
      w.checkPhone = false;
      if (!litAt) {
        w.phone?.classList.toggle('on', !!original[i].on);
        w.shushCool = original[i].cool;
        continue;
      }
      w.phone.classList.remove('on','check-phone');
      if (!original[i].phone) { w.phone.remove(); w.phone = null; }
      w.texting = false;
      w.phoneT = 60 + Math.random() * 60;
      w.shushCool = performance.now() + 120000;
    }
    u.phoneTarget = null;
    u.phoneLowered = false;
    u.wait = 0;
    if (host.present(u) && u.task === 'phone-check') {
      // Even if interrupted during approach, return by the aisle under the usher's feet.
      const side = AISLES.find(x => near(x,u.pos[0])) ?? aisle;
      u.task = 'phone-return';
      const back = u.path === approach && u.seg < ingress.length
        ? [[...u.pos],...ingress.slice(u.seg)] : route(host,u.pos,side,null);
      // Lower the torch and take a few steps across the level aisle before
      // calling the ordinary patrol, which may choose another row to inspect.
      const end = back.at(-1);
      back.push([end[0] < 9 ? end[0]+2.4 : end[0]-2.4,cross,24]);
      host.go(u, back, host.resumePatrol);
    }
  };
  function check() {
    const w = cast[index];
    u.phoneTarget = w;
    host.hold(u, 1.15, () => {
      w.phone.classList.remove('on');
      floats.push(host.phoneFloat(w));
      const last = index === cast.length-1;
      if (last) {
        dipAt = performance.now();
        u.phoneTarget = null;
        u.phoneLowered = true;
      }
      host.hold(u, last ? 1.5 : 1, () => {
        u.phoneTarget = null;
        if (++index === cast.length) {
          releaseAt = Math.max(litAt+14600, performance.now()+4100);
          host.go(u, route(host,u.pos,aisle,null), null);
          return;
        }
        if (cast[index].seat.row === w.seat.row) check();
        else walkToRow();
      });
    });
  }
  function walkToRow() {
    host.go(u, route(host,u.pos,aisle,stops.get(cast[index].seat.row)), check);
  }
  host.go(u, approach, () => {
    reveal();
    // Even when the usher starts at the row, let the camera find the hand
    // and give viewers time to identify the screens before the first check.
    host.hold(u, Math.max(.05, 2.45-(performance.now()-litAt)/1000), check);
  });
  // One small keep-clear rectangle covers the two neighboring rows, their
  // floats and the aisle end of the beam. Existing bubbles still run normally.
  const castBoxes = cast.map(w => w.box);
  const left = Math.min(...castBoxes.map(b => b[0])) - 6;
  const right = Math.max(...castBoxes.map(b => b[2])) + 6;
  const top = Math.min(...castBoxes.map(b => b[1])) - 100;
  const bottom = Math.max(...castBoxes.map(b => b[3])) + 5;
  const marks = [...stops.values()].map(s => host.aisleSpot(aisle,s.v,s.z));
  const x0 = Math.min(left,...marks.map(p => p.x - u.emW));
  const x1 = Math.max(right,...marks.map(p => p.x + u.emW));
  const y0 = Math.min(top,...marks.map(p => p.y - u.emH - 12));
  const y1 = Math.max(bottom,...marks.map(p => p.y + 12));
  const shot = [(x0+x1)/2,(y0+y1)/2,Math.min(3.2,1536/(x1-x0),800/(y1-y0))];
  return {
    camera() {
      if (reduced || !litAt || releaseAt) return null;
      const t = Math.min(1,(performance.now()-litAt)/850);
      if (t >= 1) return shot;
      const k = t*t*(3-2*t);
      return [960+(shot[0]-960)*k,540+(shot[1]-540)*k,1+(shot[2]-1)*k];
    },
    bubbleClearance(project) {
      const b = u.box;
      const next = u.path[u.seg+1];
      const ahead = next && host.aisleSpot(...next);
      const [x0,y0] = project(Math.min(left,b[0]-14,ahead ? ahead.x-u.emW : b[0]), Math.min(top,b[1]-16));
      const [x1,y1] = project(Math.max(right,b[2]+14,ahead ? ahead.x+u.emW : b[2]), Math.max(bottom,b[3]+16));
      return [{x0,y0,x1,y1}];
    },
    state() {
      if (state === 'playing' && (!host.present(u) || u.leaving || cast.some(w => !host.active(w)))) finish('interrupted');
      if (state === 'playing' && !litAt && near(u.pos[0],aisle) && Math.abs(u.pos[1]-firstStop.v) <= 1.55) reveal();
      if (state === 'playing' && releaseAt && performance.now() >= releaseAt) finish('complete');
      return state;
    },
    cancel: () => finish('interrupted'),
    pose(w) {
      if (reduced || w !== cast.at(-1) || !dipAt) return null;
      const t = (performance.now() - dipAt) / 1400;
      if (t >= 1) return null;
      // A quick rise clears the seat, a forward bow pockets the phone,
      // then the head straightens before settling back to its normal height.
      const rise = Math.min(1,t/.2,(1-t)/.22);
      const bow = Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.15)/.70)));
      return {lift:18*rise-11*bow, tilt:19*bow, sq:1-.22*bow};
    }
  };
}
