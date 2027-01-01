// Flight marks specify metres per second as well as position. The tangents
// are shared at each mark so a low skim can accelerate into its next bank.
function route(keys) {
  const tangents = keys.map(([, point, speed], index) => {
    const before = keys[Math.max(0, index - 1)][1];
    const after = keys[Math.min(keys.length - 1, index + 1)][1];
    return point.clone().subVectors(after, before).normalize().multiplyScalar(speed);
  });
  return (time, out) => {
    if (time <= keys[0][0]) return out.copy(keys[0][1]);
    const next = keys.findIndex(([mark]) => mark > time);
    if (next < 0) return out.copy(keys.at(-1)[1]);
    const [start, from] = keys[next - 1];
    const [end, to] = keys[next];
    const duration = end - start;
    const u = (time - start) / duration;
    return out.copy(from).lerp(to, u * u * (3 - 2 * u))
      .addScaledVector(tangents[next - 1], duration * u * (1 - u) ** 2)
      .addScaledVector(tangents[next], duration * u * u * (u - 1));
  };
}

const HIT_TIMES = [87, 80, 83];
const ENTRANCES = [12.4, 13.8, 11.5];
const CLOTH_LAG = [.12, .23, .35, .49, .68, .91];

export function blockFlight(T, c, {hood, safe, first, second}) {
  const {victim, side, hook: h} = c;
  const {smoothstep: ease, clamp} = T.MathUtils;
  const xyz = (...p) => new T.Vector3(...p);
  const plus = (p, ...delta) => xyz(...delta).add(p);
  const mark = (t, x, y, z, speed) => [t, xyz(x, y, z), speed];
  const depth = victim.z > 10.3 ? -1 : 1;
  const outer = hood.x < 3.2 || hood.x > 14.3;
  const wing = outer ? Math.sign(8.75 - hood.x) : h;
  const approach = (x, y, z) => safe(plus(hood, x * wing, y, z * depth));
  const brakeEntry = approach(2.72, 2.13, 1.81);
  const turnDepth = brakeEntry.z - 11.5;
  const shoulderRoom = ease(brakeEntry.x, 7.7, 10.6) * (1 - ease(Math.abs(turnDepth), .26, 1.39));
  const bankDepth = 11.5 - (Math.sign(turnDepth) || 1) * 1.25 * shoulderRoom;
  const firstStop = plus(first, .56 * side, .06, .13);
  const secondStop = plus(second, .48 * side, .31, .28);
  const routes = [
    route([
      mark(12.4, 14.8, 11.3, 5.2, 1.55), mark(15.5, 11.5, 8.9, 7.1, 1.65),
      mark(18.7, 6.65, 6.54, 9.83, 1.85), mark(20.9, 3.87, 4.82, 9.04, 2.5),
      mark(22.85, 3.5, 3.25, 5.4, 2.52), mark(24.4, 5.08, 2.64, 3.48, 1.35),
      mark(25.17, 6.07, 2.56, 3.37, 1.83), mark(26.23, 9.6, 2.85, 3.58, 3.77),
      mark(27.25, 12.95, 3.48, 4.47, 2.69), mark(29.62, 13.97, 4.81, 8.55, 1.97),
      mark(31.7, 12.75, 5.03, 11.88, 1.54), mark(33.35, 10.04, 5.11, 12.67, 1.86),
      mark(35.1, 7.21, 4.66, bankDepth, 1.43),
      [37.91, brakeEntry, 1.38],
      [39.73, approach(2.05, .91, 1.04), 1.56],
      [41.18, approach(.92, .12, .41), .80],
      [42.39, approach(.36, -.11, -.09), .49], [44.08, hood, 0],
    ]),
    // The aisle flier accelerates past the lens, then keeps crossing in and
    // out between the lead and the slower silhouette in the upper tier.
    route([
      mark(13.8, 14.47, 10.4, 11.8, 1.35), mark(16.7, 10.28, 8, 8, 2.15),
      mark(17.54, 8.7, 6.24, 6.22, 3.54), mark(18.17, 6, 5.74, 6, 3.77),
      mark(20.8, 3.19, 5.71, 8.34, 1.54), mark(24.2, 6.5, 4.35, 10.88, 1.41),
      mark(30.1, 15.02, 4.75, 10.2, 1.36), mark(34.2, 13.9, 4.55, 7.4, 1.02),
      mark(39.8, 4.5, 4.45, 5.06, 1.02), mark(46.9, 3.8, 4.86, 9.49, .61),
      mark(54, 6.49, 6.08, 12.44, .72), mark(63.2, 12.75, 5.3, 10.84, .87),
      mark(69.5, 13.12, 4.66, 6.92, .78),
      [75, safe(plus(first, 4.8 * side, 1.82, 2.62)), .77],
      [78, plus(first, 3.23 * side, .83, 1.09), 1.25], [80, firstStop, 1.51],
      [81, plus(first, -.91 * side, -.16, -.33), 1.56],
    ]),
    route([
      mark(11.5, 3.84, 9.5, 11.10, .83), mark(15.65, 7.38, 8.35, 10.24, .74),
      mark(19.57, 10.91, 7.39, 12.54, .91), mark(24.1, 13.3, 5.75, 11.3, .78),
      mark(28.4, 12.5, 4.76, 8.61, .78), mark(32.5, 7.8, 4.2, 7.05, 1.05),
      mark(37.6, 4.12, 4.86, 10.19, .80), mark(46, 7.8, 6.37, 13.13, .68),
      mark(54.6, 13.19, 6.5, 11.61, .65), mark(64.3, 13.8, 5.1, 7.55, .69),
      mark(70, 10.18, 4.3, 4.5, .97), mark(76, 13, 6.9, 10, .91),
      [80, safe(plus(second, 2.81 * side, 2.94, 1.67)), .64],
      [81.7, plus(second, 1.94 * side, 1.61, .96), 1.48], [83, secondStop, 1.74],
      [84, plus(second, -.8 * side, -.81, -.19), 1.72],
    ]),
  ];
  const before = xyz(), after = xyz(), tail = xyz(), nose = xyz(), gaze = xyz(), center = xyz();
  const target = xyz(-h * 1.22, 0, .29).normalize();
  c.jaw = xyz();
  for (const bird of c.fliers) {
    bird.past = CLOTH_LAG.map(() => xyz());
    bird.velocity = xyz();
    bird.headDir = xyz();
  }

  function position(index, t, out) {
    routes[index](t, out);
    if (index === 0) {
      const creep = ease(t, 43.6, 46.2) * (1 - .82 * ease(t, 57, 59.5));
      out.x += creep * h * (.063 * Math.sin(t * 1.15) + .15 * ease(t, 48.2, 50.24));
      out.y += creep * (.035 * Math.sin(t * 1.28) + .13 * ease(t, 53.7, 55.38));
      out.z += creep * .049 * Math.cos(t * .83);
    }
    const age = t - HIT_TIMES[index];
    if (age <= 0) return out;
    const rush = ease(age, 0, .46);
    const wake = ease(age, .08, 1.12);
    if (index === 1) {
      out.x += side * (.89 * rush + 1.58 * age);
      out.y += -.31 * rush + 1.35 * age * age;
      out.z += -.74 * rush - .83 * age;
    } else if (index === 2) {
      out.x += side * (.32 * rush + .29 * age);
      out.y += .66 * rush + 1.79 * age * age;
      out.z += .49 * rush + 1.23 * wake;
    } else {
      out.x += h * (.45 * rush + 1.04 * age);
      out.y += -.20 * rush + 1.87 * age * age;
      out.z += -.29 * rush + .67 * wake;
    }
    return out;
  }

  return (t) => {
    for (let index = 0; index < c.fliers.length; index++) {
      const bird = c.fliers[index];
      const hit = HIT_TIMES[index];
      const age = Math.max(0, t - hit);
      bird.visible = t >= ENTRANCES[index] && t < hit + 2.65;
      bird.recoilAt = hit;
      bird.recoilAge = age;
      bird.recoil = ease(age, 0, index === 0 ? .70 : .56);
      bird.attack = index ? 0 : ease(t, 40.25, 44.32);
      position(index, Math.min(hit + 2.65, t), bird.pos);
      if (!bird.visible) continue;

      position(index, t - .085, before);
      position(index, t + .085, after);
      bird.velocity.subVectors(after, before).multiplyScalar(1 / .17);
      bird.speed = bird.velocity.length();
      // Sample a wider arc for orientation. The head looks up the curve;
      // the chest retains its entry heading while each impact bends it away.
      const poseTime = Math.min(hit, t);
      routes[index](poseTime, center);
      routes[index](poseTime - .49, tail);
      routes[index](poseTime + .49, nose);
      bird.dir.subVectors(nose, tail);
      const coast = bird.dir.length();
      bird.dir.normalize();
      tail.subVectors(center, tail);
      nose.sub(center);
      const cross = tail.z * nose.x - tail.x * nose.z;
      const dot = tail.x * nose.x + tail.z * nose.z;
      bird.turn = clamp(Math.atan2(cross, Math.max(.012, dot)) / .49, -2, 2) * ease(coast, .20, .96);
      bird.bank = -.91 * Math.tanh(bird.turn * coast * .52) + .135 * Math.sin(.89 * t + index * 1.89);
      bird.headDir.copy(nose).normalize().lerp(bird.dir, .38).normalize();

      if (index === 0) {
        const bodyLock = ease(t, 41.18, 43.95);
        const headLock = ease(t, 40.35, 42.14);
        bird.bank = bird.bank * (1 - bodyLock) + h * (.14 + .19 * Math.sin(Math.PI * bodyLock)) * bodyLock;
        bird.dir.lerp(target, bodyLock).normalize();
        gaze.subVectors(victim, bird.pos).normalize();
        bird.headDir.lerp(gaze, headLock).normalize();
      }
      if (age > 0) {
        const sideSign = index === 0 ? h : side;
        bird.bank += sideSign * [1.08, -2.30, .49][index] * ease(age, 0, .79);
        gaze.set(.39 * sideSign, 1, index === 1 ? -.28 : .54).normalize();
        bird.dir.lerp(gaze, ease(age, .15, .79)).normalize();
        bird.headDir.lerp(bird.dir, ease(age, .03, .54)).normalize();
      }
      for (let i = 0; i < CLOTH_LAG.length; i++) {
        const lag = CLOTH_LAG[i];
        position(index, t - lag, bird.past[i]).sub(bird.pos).addScaledVector(bird.velocity, lag);
        bird.past[i].clampLength(0, .26 + 1.49 * lag);
      }
    }
    c.jaw.copy(c.mouth);
  };
}
