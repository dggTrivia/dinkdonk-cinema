// These marks are seconds on the supplied V2 WAV, before the event's entrance offset.
const HAT = [
  2.494, 2.786, 3.097, 3.418, 3.552, 3.704, 4.025, 4.348, 4.650, 4.961,
  5.246, 5.573, 5.859, 6.186, 6.505,
  12.474, 12.767, 13.082, 13.398, 13.545, 13.701, 13.978,
  19.421, 19.795, 20.078, 20.392, 20.533, 20.717, 21.000,
  23.574, 23.912, 24.239, 24.568, 24.903, 25.231, 25.570, 25.892, 26.228,
  26.386, 26.721, 27.044, 27.377, 27.717, 28.052, 28.392, 28.721, 29.076,
  29.405, 29.746, 30.072, 30.410, 30.738, 30.908, 31.069, 31.407, 31.738,
  32.067, 32.374, 32.730, 33.057, 33.241, 33.404, 33.735, 34.067, 34.400,
  34.735, 35.059, 35.384, 35.715, 36.052, 36.194, 36.383, 36.714, 36.864,
  37.042, 37.373, 37.698, 38.046, 38.383, 38.710, 39.005,
  161.760, 162.030, 162.297, 162.591, 162.880,
];

const SNARE = [
  2.495, 3.095, 3.707, 4.171, 4.648, 5.247, 5.857, 6.338,
  12.476, 13.082, 13.696, 14.116,
  19.459, 20.078, 20.725, 21.099,
  23.674, 24.240, 24.901, 25.411, 25.889, 26.395, 27.060, 27.565,
  28.056, 28.725, 29.415, 29.922, 30.415, 31.071, 31.735, 32.218,
  32.727, 33.403, 34.070, 34.579, 35.063, 35.715, 36.384, 36.864,
  37.377, 38.045, 38.382, 39.044,
  161.897, 162.173, 162.439, 162.591, 162.879,
];

const KICK = [
  2.504, 3.093, 3.777, 4.644, 5.474, 5.861, 6.227,
  12.470, 13.080, 13.681, 14.101,
  19.413, 20.076, 20.637, 21.044,
  23.575, 24.231, 24.895, 25.559, 26.389, 27.040, 27.706, 28.377,
  29.061, 29.734, 30.399, 31.056, 31.727, 32.380, 33.043, 33.719,
  34.389, 35.053, 35.705, 36.375, 37.037, 37.690, 38.036, 38.701, 39.034,
  161.761, 162.020, 162.311, 162.590, 162.868,
];

const HAT_CLOSE = [3.418, 4.348, 4.961, 12.767, 13.398, 19.795, 20.392,
  23.912, 24.568, 25.231, 25.892, 26.721, 27.377, 28.052, 28.721, 29.405,
  30.072, 30.738, 31.407, 32.067, 32.730, 33.404, 34.067, 34.735,
  35.384, 36.052, 36.714, 37.373, 38.046, 38.710, 162.297, 162.880];

const RELEASE = 38.972;
const FLOOR_CONTACT = 39.913;
const FLOOR_SECOND = 40.041;
const SLIDE_END = 40.66;
// Center the contact pose on the attack. A 30 fps picture always catches it.
const CONTACT_HALF = .017;
const CHAIR_TUMBLE_RATE = 5.7;
const CHAIR_ROLL_RATE = .68;
const TIP_LENGTH = .297;
const BUTT_LENGTH = .107;
const clamp = (v) => Math.max(0, Math.min(1, v));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); };
const ramp = (t, a, b) => smooth((t - a) / (b - a));

function closestIndex(cues, t) {
  let low = 0;
  let high = cues.length - 1;
  while (low < high) {
    const center = (low + high) >> 1;
    if (t > (cues[center] + cues[center + 1]) / 2) low = center + 1;
    else high = center;
  }
  return low;
}

function impulse(cues, t, lead, recovery) {
  const dt = t - cues[closestIndex(cues, t)];
  if (dt < -CONTACT_HALF) return Math.pow(clamp(1 + (dt + CONTACT_HALF) / lead), 1.65);
  return 1 - smooth((dt - CONTACT_HALF) / recovery);
}

function stroke(cues, t, lift, hover) {
  const index = closestIndex(cues, t);
  const hit = cues[index];
  const previousGap = hit - (cues[index - 1] ?? -Infinity);
  const nextGap = (cues[index + 1] ?? Infinity) - hit;
  const dt = t - hit;
  const changeover = hit > 161 && previousGap > .78;
  const lead = Math.min(changeover ? .36 : .154, previousGap * .49);
  const swing = Math.min(.054, lead * .64);
  const release = Math.min(.132, nextGap * .49);
  const accent = previousGap > .78 ? 1.36 : previousGap < .19 ? .76 : 1;
  const apex = lift * accent + (changeover && hover > .08 ? .13 : 0);
  if (dt < -swing) return mix(hover, apex, ramp(dt, -lead, -swing));
  if (dt < -CONTACT_HALF) return apex * (1 - ((dt + swing) / (swing - CONTACT_HALF)) ** 2);
  if (dt <= CONTACT_HALF) return 0;
  const rebound = Math.min(.025, (release - CONTACT_HALF) * .54);
  const age = dt - CONTACT_HALF;
  if (age < rebound) return apex * .67 * (1 - (1 - age / rebound) ** 2);
  return mix(apex * .67, hover, ramp(dt, CONTACT_HALF + rebound, release));
}

function localSeat(t, cast, home, low, start, finish, tilt) {
  if (!cast || t < 39.16 || t >= 40.073) return;
  const duck = ramp(t, start, finish);
  const weight = ramp(t, 39.16, 39.23) * (1 - ramp(t, 39.940, 40.073));
  const [x, y, z] = home;
  cast.position.x = mix(cast.position.x, mix(x, low[0], duck), weight);
  cast.position.y = mix(cast.position.y, mix(y, low[1], duck), weight);
  cast.position.z = mix(cast.position.z, mix(z, low[2], duck), weight);
  cast.rotateZ(tilt * duck * weight);
}

const STUDENT_HOME = [0, 1.26, 0];
const STUDENT_DUCK = [-.31, .73, -.087];
const ALTERNATE_HOME = [1.28, 1.22, -.30];
const ALTERNATE_DUCK = [1.53, .78, -.47];

function createChair(T, chair) {
  const point = new T.Vector3();
  const rest = new T.Vector3(.65, .48, 5.87);
  const lift = new T.Vector3(.68, 1.073, 5.75);
  const windup = new T.Vector3(.64, 1.36, 5.58);
  const release = new T.Vector3(.64, 1.74, 5.16);
  const touchdownX = -.79;
  const touchdownZ = -1.98;
  const slideTravel = .25;
  const touchdown = FLOOR_CONTACT - CONTACT_HALF;
  const flight = touchdown - RELEASE;
  const bounceStart = FLOOR_CONTACT + CONTACT_HALF;
  const bounceEnd = FLOOR_SECOND - CONTACT_HALF;

  // Project the exported chair mesh onto the floor normal as it rolls and settles.
  chair.updateWorldMatrix(true, true);
  const initialRotation = chair.quaternion.clone();
  const inverse = chair.matrixWorld.clone().invert();
  const transform = new T.Matrix4();
  const vertices = [];
  chair.traverse((object) => {
    if (!object.isMesh) return;
    const attribute = object.geometry.getAttribute('position');
    transform.multiplyMatrices(inverse, object.matrixWorld);
    for (let i = 0; i < attribute.count; i++) {
      point.fromBufferAttribute(attribute, i).applyMatrix4(transform);
      vertices.push(point.clone());
    }
  });
  if (!vertices.length) throw Error('Whiplash throw chair has no geometry');
  const localUp = new T.Vector3();
  const reverse = new T.Quaternion();
  const support = () => {
    localUp.set(0, 1, 0).applyQuaternion(reverse.copy(chair.quaternion).invert()).multiply(chair.scale);
    let bottom = Infinity;
    for (const vertex of vertices) bottom = Math.min(bottom, vertex.dot(localUp));
    return .0005 - bottom;
  };
  chair.rotation.set(-6.14, 1.63, 1.49, 'YXZ');
  const restingHeight = support();
  const airborneRotation = (dt) => chair.rotation.set(-.20 - CHAIR_TUMBLE_RATE * dt, 2.57 - .85 * dt, .20 + CHAIR_ROLL_RATE * dt, 'YXZ');
  airborneRotation(flight);
  const touchdownHeight = support();
  const launchSpeed = (touchdownHeight - release.y + 4.905 * flight ** 2) / flight;
  chair.quaternion.copy(initialRotation);

  return (t) => {
    if (t < 38.08) {
      chair.position.copy(rest);
      chair.rotation.set(0, 2.87, 0, 'YXZ');
    } else if (t < 38.73) {
      const grip = ramp(t, 38.08, 38.73);
      chair.position.copy(rest).lerp(lift, grip);
      chair.rotation.set(-.13 * grip, mix(2.87, 2.93, grip), .19 * grip, 'YXZ');
    } else if (t < 38.884) {
      const pull = ramp(t, 38.73, 38.884);
      chair.position.copy(lift).lerp(windup, pull);
      chair.rotation.set(mix(-.13, .26, pull), mix(2.93, 3.08, pull), mix(.19, .33, pull), 'YXZ');
    } else if (t < RELEASE) {
      const throwMotion = ((t - 38.884) / (RELEASE - 38.884)) ** 1.55;
      chair.position.copy(windup).lerp(release, throwMotion);
      chair.rotation.set(mix(.26, -.20, throwMotion), mix(3.08, 2.57, throwMotion), mix(.33, .20, throwMotion), 'YXZ');
    } else if (t < touchdown) {
      const dt = t - RELEASE;
      const travel = dt / flight;
      airborneRotation(dt);
      chair.position.set(mix(release.x, touchdownX, travel), release.y + launchSpeed * dt - 4.905 * dt ** 2,
        mix(release.z, touchdownZ, travel));
    } else if (t < SLIDE_END) {
      const slide = 1 - (1 - clamp((t - touchdown) / (SLIDE_END - touchdown))) ** 2.6;
      const tumble = ramp(t, touchdown, FLOOR_SECOND);
      const settle = ramp(t, FLOOR_SECOND, 40.42);
      const bounceTime = clamp((t - bounceStart) / (bounceEnd - bounceStart));
      const bounce = .086 * Math.sin(Math.PI * bounceTime);
      chair.rotation.set(mix(mix(-.20 - CHAIR_TUMBLE_RATE * flight, -5.90, tumble), -6.14, settle),
        mix(mix(2.57 - .85 * flight, 1.50, tumble), 1.63, settle),
        mix(mix(.20 + CHAIR_ROLL_RATE * flight, 1.19, tumble), 1.49, settle), 'YXZ');
      chair.position.set(touchdownX - .17 * slide, support() + bounce, touchdownZ - slideTravel * slide);
    } else {
      chair.rotation.set(-6.14, 1.63, 1.49, 'YXZ');
      chair.position.set(touchdownX - .17, restingHeight, touchdownZ - slideTravel);
    }
  };
}

export function createPerformance(T, stage, cast = {}) {
  const signature = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const nodes = new Map();
  stage.traverse((node) => nodes.set(signature(node.userData.whiplashName ?? node.name), node));
  const pivot = (name) => {
    const node = nodes.get(signature(name));
    if (!node) throw Error(`Whiplash stage is missing ${name}`);
    return node;
  };
  const left = pivot('StickL');
  const right = pivot('StickR');
  const hat = pivot('HiHatTop');
  const snare = pivot('SnareHead');
  const footboard = pivot('KickPedal');
  const beater = pivot('KickBeater');
  const hihatPedal = pivot('HiHatPedal');
  const animateChair = createChair(T, pivot('Room | Throw chair pivot'));
  const tip = new T.Vector3();
  const direction = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  const parkedLeft = new T.Vector3(-.126, .723, .455);
  const parkedRight = new T.Vector3(-.027, .723, .435);
  const hiHatRadius = Math.hypot(.107, .055);
  const bow = .0115 * (1 - (hiHatRadius / .171) ** 1.55);
  const hatPoint = new T.Vector3(.107, bow + .00055, -.055);
  const snarePoint = new T.Vector3(.044, .0012, .008);

  function setStick(t, stick, surface, point, parking, cues, isHat) {
    const hover = isHat ? .068 : .093;
    const lift = stroke(cues, t, isHat ? .125 : .143, hover);
    // The new drummer takes over the same pair during the changeover.
    const park = Math.max(1 - ramp(t, -1.26, -.08), ramp(t, 39.15, 39.74) * (1 - ramp(t, 155.15, 155.85)));
    tip.copy(point);
    stick.parent.worldToLocal(surface.localToWorld(tip));
    tip.y += lift;
    tip.z -= .12 * lift;
    tip.lerp(parking, park);

    // Move the grip less than the tip and let the hickory pivot down into the surface.
    const elevation = mix(mix(isHat ? .47 : .56, -.32, clamp(lift / .26)), .024, park);
    const lateral = mix(isHat ? -.62 : -.57, 0, park);
    const forward = Math.sqrt(1 - lateral ** 2) * Math.cos(elevation);
    direction.set(lateral * Math.cos(elevation), -Math.sin(elevation), forward);
    // Preserve clearance at the card side when the stick stands up for a large pickup.
    if (direction.z * (TIP_LENGTH + BUTT_LENGTH) > tip.z - .025) {
      direction.z = clamp((tip.z - .025) / (TIP_LENGTH + BUTT_LENGTH));
      const radial = Math.sqrt(1 - direction.z ** 2) / Math.hypot(direction.x, direction.y);
      direction.x *= radial;
      direction.y *= radial;
    }
    stick.quaternion.setFromUnitVectors(up, direction);
    stick.position.copy(tip).addScaledVector(direction, -TIP_LENGTH);
  }

  return function performance(t) {
    const kick = impulse(KICK, t, .08, .107);
    const pedal = impulse(HAT_CLOSE, t, .052, .081);
    beater.rotation.set(mix(-.219, -.004, kick), 0, 0);
    footboard.rotation.set(mix(-.16, -.028, kick), 0, 0);
    hihatPedal.rotation.set(mix(-.16, -.047, pedal), 0, 0);
    const hitAge = t - HAT[closestIndex(HAT, t - .024)];
    const wobble = hitAge > 0 && hitAge < .183 ? .038 * Math.sin(hitAge * 58) * Math.exp(-hitAge * 21) : 0;
    hat.rotation.set(wobble, 0, -wobble * .68);
    hat.position.y = .855 - .0055 * pedal;
    setStick(t, left, hat, hatPoint, parkedLeft, HAT, true);
    setStick(t, right, snare, snarePoint, parkedRight, SNARE, false);
    animateChair(t);
    localSeat(t, cast.student, STUDENT_HOME, STUDENT_DUCK, 39.273, 39.508, .31);
    localSeat(t, cast.alternate, ALTERNATE_HOME, ALTERNATE_DUCK, 39.406, 39.635, -.20);
  };
}
