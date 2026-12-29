const FLOOR = .43;
const RING_Z = 2.77;
const DEGREES = 180 / Math.PI;

const STAREDOWN = [
  {end: 49.4, actor: 0, tightness: .24},
  {end: 51.6, actor: 1, tightness: .24},
  {end: 52.9, actor: 0, tightness: .57, insert: true},
  {end: 54.15, actor: 1, tightness: .57, insert: true},
  {end: 55.55, actor: 0, tightness: .72},
  {end: 56.8, actor: 1, tightness: .72},
  {end: 57.37, actor: 0, tightness: .91, insert: true},
  {end: 57.9, actor: 1, tightness: .91, insert: true},
  {end: 58.45, actor: 0, tightness: .97},
  {end: 59, actor: 1, tightness: .97},
];

export function camera(T, t, actors, winner, kick = 0) {
  const V = T.Vector3;
  const {lerp, smoothstep} = T.MathUtils;
  const ease = (start, end) => smoothstep(t, start, end);
  const center = (actors[0].x + actors[1].x) / 2;
  const frame = (eye, aim, height) => ({
    eye, aim, fov: 2 * Math.atan(height / (2 * eye.distanceTo(aim))) * DEGREES,
  });

  // The portrait is drawn against the bottom edge of its square texture.
  const faceCenter = a => (a.face?.guest.position.y ?? FLOOR) + a.h / 2;
  const capTop = a => FLOOR + (a.crown ?? a.h) + .267 * (a.hat?.scale.y ?? 1);

  function portrait(a, u, tightness = 0) {
    const y = faceCenter(a);
    const lower = Math.min(y - a.h / 2, FLOOR - .04);
    const upper = Math.max(y + a.h / 2, capTop(a));
    const aim = new V(
      a.x + a.dir * lerp(.17, .045, tightness),
      lerp((lower + upper) / 2, y + a.h * .09, tightness),
      RING_Z,
    );
    const eye = new V(a.x + a.dir * (.38 - .09 * u), aim.y + .07 - .12 * tightness,
      RING_Z + 1.45 - .12 * u);
    return frame(eye, aim, lerp(upper - lower + .56, Math.max(.43, a.h * .77), tightness));
  }

  function overGrip(a, opponent, u) {
    // Keep the lens on the audience side of both emote cards. In each
    // reversal, the near revolver sits low and the opponent owns the far third.
    const eye = new V(a.x - a.dir * (.17 - .10 * u), .82 + .04 * u, 4.72 - .13 * u);
    const aim = new V(lerp(a.x, opponent.x, .51), lerp(.85, faceCenter(opponent), .21), RING_Z);
    return {eye, aim, fov: 39 - 1.5 * u};
  }

  function insert(a, u, tightness) {
    const gun = a.gun;
    const aim = new V(lerp(.085, .044, tightness), lerp(.072, .090, tightness), 0)
      .multiply(gun.scale).applyQuaternion(gun.quaternion).add(gun.position);
    const eye = aim.clone().add(new V(-a.dir * (.28 - .09 * tightness), .10, .88 - .09 * u));
    return frame(eye, aim, lerp(.76, .36, tightness) * (1 - .065 * u));
  }

  function hero(a, u) {
    const upper = Math.max(capTop(a), FLOOR + a.h);
    const y = (FLOOR + upper) / 2;
    // Leave room across from the winner for the faction title.
    const aim = new V(a.x + a.dir * .61, y + .018, RING_Z);
    const eye = new V(a.x + a.dir * (.52 - .07 * u), y - .21 + .035 * u, RING_Z + 1.68 - .14 * u);
    return frame(eye, aim, upper - FLOOR + .64 - .055 * u);
  }

  if (t < 13) {
    const u = ease(3, 13);
    return {
      eye: new V(center + lerp(.42, -.04, u), lerp(6.07, 2.85, u), lerp(5.18, 4.62, u)),
      aim: new V(center, lerp(.55, .77, u), lerp(2.65, RING_Z, u)),
      fov: lerp(36, 58, u),
    };
  }
  if (t < 19) {
    const u = ease(13, 19);
    return {
      eye: new V(center + lerp(-.08, 0, u), lerp(.73, .90, u), lerp(5.08, 4.95, u)),
      aim: new V(center, .95, RING_Z),
      fov: 64 + u,
    };
  }
  if (t < 24) return overGrip(actors[0], actors[1], ease(19, 24));
  if (t < 29) return overGrip(actors[1], actors[0], ease(24, 29));
  if (t < 34) return portrait(actors[0], ease(29, 34));
  if (t < 39) return portrait(actors[1], ease(34, 39));
  if (t < 43) {
    const u = ease(39, 43);
    return {
      eye: new V(center + lerp(.16, 0, u), lerp(1.47, 1.36, u), 5.04),
      aim: new V(center, .91, RING_Z),
      fov: 64,
    };
  }
  if (t < 45) return insert(actors[0], ease(43, 45), 0);
  if (t < 47) return insert(actors[1], ease(45, 47), 0);
  if (t < 59) {
    const index = STAREDOWN.findIndex(cut => t < cut.end);
    const {end, actor, tightness, insert: isInsert} = STAREDOWN[index];
    const u = ease(STAREDOWN[index - 1]?.end ?? 47, end);
    return isInsert ? insert(actors[actor], u, tightness) : portrait(actors[actor], u, Math.min(1, tightness + .1 * u));
  }
  if (t < 67) {
    // Establish the draw setup by 59s and stay on it through the fall.
    return {
      eye: new V(center, 1.17 + .016 * kick, 5.13),
      aim: new V(center, .92 + .014 * kick, RING_Z),
      fov: 74,
    };
  }

  return hero(actors[winner], ease(67, 71.47));
}
