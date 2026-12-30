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

  // Measure the visible portrait from the feet, not the padded square atlas.
  const faceCenter = a => a.face.guest.position.y + a.h / 2;
  const capTop = a => a.hat.visible ? a.hat.position.y + .267 * a.hat.scale.y : FLOOR + a.h;

  function portrait(a, u, tightness = 0) {
    // Mirrored push-ins keep look room on the opponent's side. Ease past the
    // hat into the eye line only on the later cuts. Leave the sway visible.
    const head = Math.max(capTop(a), FLOOR + a.h);
    const gaze = FLOOR + Math.min(a.h, a.crown) * .595;
    const y = lerp((FLOOR + head) / 2, gaze, tightness);
    const lead = lerp(.265, .065, tightness);
    const aim = new V(a.x + a.dir * lead, y, RING_Z);
    const eye = new V(a.x + a.dir * (lead + .30 - .21 * u),
      y - .035 - .07 * (1 - tightness), RING_Z + 1.68 - .28 * u);
    const full = Math.max(1.33, (head - FLOOR) * 1.32 + .18);
    const close = Math.max(.46, .61 * a.w, .78 * a.h);
    return frame(eye, aim, lerp(full, close, tightness) * (1 - .072 * u));
  }

  function overGrip(a, opponent, u) {
    // Keep the lens on the audience side of both emote cards. In each
    // reversal, the near revolver sits low and the opponent owns the far third.
    const eye = new V(a.x - a.dir * (.24 - .23 * u), .78 + .075 * u, 4.77 - .12 * u);
    const aim = new V(lerp(a.x, opponent.x, .50 + .035 * u),
      lerp(.89, faceCenter(opponent), .24), RING_Z);
    return {eye, aim, fov: 39.5 - 2.5 * u};
  }

  function insert(a, u, tightness) {
    const gun = a.gun;
    // Follow the grip pivot rather than the muzzle. Allow for hammer travel
    // above the cylinder and the letterbox bars on both sides of the cut.
    const aim = new V(lerp(.108, -.004, tightness), lerp(.088, .101, tightness), 0)
      .multiply(gun.scale).applyQuaternion(gun.quaternion).add(gun.position);
    const eye = aim.clone().add(new V(-a.dir * (.29 - .16 * u), .115 + .10 * tightness, .91 - .13 * u));
    return frame(eye, aim, gun.scale.y * lerp(.93, .426, tightness) * (1 - .076 * u));
  }

  function hero(a, u) {
    // A wide, short sprite still needs the full brim and raised barrel.
    const upper = Math.max(capTop(a), FLOOR + a.h, FLOOR + .86, FLOOR + 1.1 * a.w);
    const y = (FLOOR + upper) / 2;
    // Leave room across from the winner for the faction title.
    const lead = .55 + .16 * a.w;
    const aim = new V(a.x + a.dir * lead, y + .018, RING_Z);
    const eye = new V(a.x + a.dir * (lead - .09 - .07 * u), y - .21 + .035 * u, RING_Z + 1.68 - .14 * u);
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
      eye: new V(center + lerp(-.08, 0, u), lerp(.91, .90, u), lerp(4.99, 4.95, u)),
      aim: new V(center, .95, RING_Z),
      fov: 64 + u,
    };
  }
  if (t < 24) return overGrip(actors[0], actors[1], ease(19, 24));
  if (t < 29) return overGrip(actors[1], actors[0], ease(24, 29));
  if (t < 34) return portrait(actors[0], ease(29, 34));
  if (t < 39) return portrait(actors[1], ease(34, 39));
  if (t < 43) {
    // Sand-level reverse of the opening overhead, inside the masked row.
    const u = ease(39, 43);
    return {
      eye: new V(center + lerp(-.27, .15, u), lerp(.56, .66, u), 4.62),
      aim: new V(center - .04, .925, RING_Z),
      fov: lerp(79, 74, u),
    };
  }
  if (t < 45) return insert(actors[0], ease(43, 45), 0);
  if (t < 47) return insert(actors[1], ease(45, 47), 0);
  if (t < 59) {
    const index = STAREDOWN.findIndex(cut => t < cut.end);
    const {end, actor, tightness, insert: isInsert} = STAREDOWN[index];
    const u = ease(STAREDOWN[index - 1]?.end ?? 47, end);
    return isInsert ? insert(actors[actor], u, tightness) : portrait(actors[actor], u, tightness);
  }
  if (t < 67) {
    // Remain on both muzzles through the shot. Widen as the loser staggers
    // so the dropped hat, gun and final landing stay in the same take.
    const brace = ease(59, 61.48), release = ease(62.23, 65.12);
    const follow = center + actors[winner].dir * .29 * release;
    return {
      eye: new V(follow, 1.05 + .20 * release + .022 * kick, 5.13 - .17 * (brace - release)),
      aim: new V(follow, .94 - .065 * release - .026 * kick, RING_Z),
      fov: 65 - 2 * brace + 11 * release,
    };
  }

  return hero(actors[winner], ease(67, 71.47));
}
