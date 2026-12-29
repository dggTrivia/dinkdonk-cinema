// Pose the Witness on the event clock so cuts, seeks, and a replay agree.
const still = {
  torso: [2, 0, -2], head: [9, -18, 6],
  armL: [-3, 0, 5], elbowL: [-6, 0, 0], handL: [5, -7, 3],
  armR: [7, 0, -8], elbowR: [-9, 0, 1], handR: [-5, 7, -6],
  drop: 0, curlL: .16, curlR: .32, spreadL: .2, spreadR: .14,
};
const listens = {...still, head: [4, -3, 18], elbowR: [-15, 0, -2], handR: [12, 5, -12], curlR: .09};
const crooked = {
  ...still, torso: [4, -6, -7], head: [2, 12, 48],
  armL: [3, 5, 10], elbowL: [-12, -4, -9], handL: [16, -4, 19],
  armR: [23, -5, 9], elbowR: [5, 0, 4], handR: [5, 9, -5],
  curlL: .18, curlR: .55, spreadL: .22,
};
const behind = {
  ...still, torso: [6, -4, 5], head: [-1, 22, -13],
  armL: [7, 0, 11], elbowL: [-10, 0, -4], armR: [-8, -4, -14],
  elbowR: [-18, 0, 4], handR: [17, 6, -6], curlR: .28,
};
const handsOver = {
  ...behind, torso: [16, 0, -4], head: [11, -5, -29],
  armL: [7, 0, 14], elbowL: [-26, 4, -8], handL: [-6, -14, 12],
  armR: [-57, -9, -22], elbowR: [-31, 2, 16], handR: [21, 10, -16],
  curlR: .06, spreadR: .7, drop: .12,
};
const grips = {...handsOver, head: [19, -1, -21], handR: [8, 8, -7], curlR: .92, spreadR: .24, drop: .16};
const drags = {
  ...grips, torso: [25, -3, 5], head: [22, 12, -15],
  armL: [28, 6, 12], elbowL: [-18, 0, -4], handL: [7, -15, 18],
  armR: [-48, -9, -27], elbowR: [-25, 2, 19], handR: [11, 8, -9],
  curlL: .58, curlR: .98, drop: .32,
};
const unfolds = {
  ...grips, torso: [5, -9, 2], head: [4, 12, 10],
  armL: [-6, -2, 9], elbowL: [-9, 3, -5], handL: [2, -9, 15],
  armR: [-50, -4, -18], elbowR: [-26, 0, 12], handR: [7, 1, -10],
  curlL: .26, curlR: .83, drop: .06,
};
const profile = {
  ...still, torso: [2, -7, 6], head: [11, 64, 18],
  elbowL: [-28, -13, 1], handL: [13, -7, 7], curlL: .52,
};
const sees = {...profile, torso: [3, 0, -2], head: [-3, 1, -15], elbowL: [-31, 0, -6], curlL: .35};
const reaches = {
  ...sees, head: [-5, -1, -22], torso: [13, -4, 4],
  armL: [-71, 0, 10], elbowL: [-24, 8, -7], handL: [64, -5, -22],
  curlL: .09, spreadL: .82,
};
const strikes = {
  ...reaches, torso: [19, 3, -8], head: [3, -2, 19],
  armL: [-86, -2, 14], elbowL: [-14, 5, -11], handL: [63, -6, -21],
  armR: [-76, -5, -30], elbowR: [-13, -4, 14], handR: [39, 10, 23],
  curlL: .24, curlR: .38, spreadL: 1, spreadR: .68,
};

const sightings = [
  [4.85, still], [5.36, still], [6.84, listens], [7.42, listens],
  [7.78, {...listens, head: [5, 1, 19], curlR: .43}],
];
const closerSighting = [
  [8.45, crooked], [9.55, crooked],
  [10.7, {...crooked, head: [7, 3, 52], handL: [19, -4, 24]}],
];
const capture = [
  [11, behind], [11.95, behind],
  [13, {...behind, head: [9, 4, -22], armR: [-32, -5, -22], handR: [21, 7, -12], curlR: .1}],
  [14.37, handsOver], [14.91, grips], [15.16, grips], [15.83, drags],
  [16.48, {...drags, armL: [13, 4, 16], elbowL: [-27, 0, -9], handL: [21, -13, 22], curlL: .24, spreadL: .51}],
  [17.28, {...drags, armL: [12, 9, 23], elbowL: [-31, 0, -8], handL: [18, -9, 11], curlL: .31, drop: .28}],
  [18.75, {...drags, armL: [25, -5, 8], elbowL: [-13, 0, -2], curlL: .72, drop: .35}],
  [20.28, {...drags, armL: [21, 3, 14], elbowL: [-24, -5, -11], handL: [10, -21, 15], curlL: .39, drop: .30}],
  [22.12, {...drags, armL: [14, 8, 17], elbowL: [-34, 3, -6], handL: [17, -17, 24], curlL: .29, spreadL: .44}],
  [23.68, {...drags, curlL: .64, drop: .33}],
  [25.28, {...drags, torso: [21, -4, 5], armL: [18, 5, 14], curlL: .52, drop: .29}],
  [26.68, {...unfolds, torso: [11, -6, 2], armL: [1, 2, 10], drop: .13}],
  [27.86, unfolds], [28.48, unfolds],
  [29.34, {...still, torso: [7, 0, 3], head: [7, -7, 14], curlR: .3}],
];

// The mask holds a direction through the body pulls, then changes its mind in distinct beats.
const gaze = [
  [11, [-1, 22, -13]], [11.95, [-1, 22, -13]], [12.67, [9, 4, -22]],
  [13.36, [9, 4, -22]], [14.37, [11, -5, -29]], [14.91, [19, -1, -21]],
  [15.4, [19, -1, -21]], [16.1, [22, 5, -16]], [17.1, [22, 5, -16]],
  [17.5, [14, -9, -23]], [18.27, [14, -9, -23]],
  [18.66, [22, 15, -6]], [19.16, [23, 11, -8]], [20.15, [23, 11, -8]],
  [20.86, [21, 20, -3]], [21.79, [21, 20, -3]],
  [22.15, [17, 28, -10]], [22.96, [17, 28, -10]], [23.51, [19, 11, -15]],
  [24.49, [19, 11, -15]], [24.98, [18, -13, -22]], [25.43, [18, -13, -22]],
  [26.79, [9, 2, 3]], [27.87, [3, 9, 13]], [28.37, [3, 9, 13]],
  [29.34, [7, -7, 14]],
];

// Each tug has an attack and a slower release. Keep them off a repeating beat.
const tugs = [
  [15.03, 15.23, 15.83, 1], [16.33, 16.50, 16.96, .57],
  [17.72, 17.92, 18.6, .78], [19.31, 19.51, 20.01, .60],
  [20.45, 20.69, 21.27, .80], [22.39, 22.59, 23.08, .62],
  [23.87, 24.11, 24.65, .80], [25.21, 25.41, 25.99, .53],
];
const reverse = [[30, profile], [30.54, profile], [31.79, sees], [32.22, sees]];
const cover = [...reverse.slice(0, -1),
  [32.19, {...sees, elbowL: [-54, 0, -12], armL: [-27, 0, 17], curlL: .12, spreadL: .53}],
  [32.82, reaches], [33, reaches],
];
const lunge = [...reverse, [32.36, {...sees, torso: [-8, 0, 2], head: [6, 1, -22], drop: .06}],
  [32.58, strikes], [33, strikes],
];

const segments = {
  torso: 'Torso', head: 'Head',
  armL: 'Arm_L', elbowL: 'Forearm_L', handL: 'Hand_L',
  armR: 'Arm_R', elbowR: 'Forearm_R', handR: 'Hand_R',
};
const digits = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];

function interval(track, t, smooth) {
  let next = 1;
  while (next < track.length - 1 && t >= track[next][0]) next++;
  const [start, from] = track[next - 1];
  const [end, to] = track[next];
  return [from, to, smooth(t, start, end)];
}

function sample(t, scare, interpolate, smooth) {
  let track = t < 8.45 ? sightings : closerSighting;
  if (t >= 11) track = t < 30 ? capture : scare ? lunge : cover;
  const [from, to, weight] = interval(track, t, smooth);
  return (key, axis) => axis === undefined
    ? interpolate(from[key], to[key], weight)
    : interpolate(from[key][axis], to[key][axis], weight);
}

function reachSolver(T, arm, elbow, hand, carryElbow = false) {
  const upper = elbow.position.length();
  const lower = hand.position.length();
  const wrist = new T.Vector3();
  const ray = new T.Vector3();
  const pole = new T.Vector3();
  const aimed = new T.Vector3();
  const current = new T.Vector3();
  const originalWrist = new T.Vector3();
  const originalRay = new T.Vector3();
  const delta = new T.Quaternion();

  // Aim the wrist at a world point and keep the elbow on the side implied by its keyed pose.
  return (target, weight) => {
    if (weight <= 0) return;
    const parent = arm.parent;
    wrist.copy(target);
    parent.worldToLocal(wrist);
    parent.worldToLocal(hand.getWorldPosition(originalWrist));
    wrist.lerpVectors(originalWrist, wrist, weight);
    ray.subVectors(wrist, arm.position);
    const distance = T.MathUtils.clamp(ray.length(), Math.abs(upper - lower) + .001, upper + lower - .006);
    ray.normalize();
    if (ray.lengthSq() < .5) return;
    wrist.copy(arm.position).addScaledVector(ray, distance);
    current.copy(elbow.position).applyQuaternion(arm.quaternion);
    pole.copy(current);
    if (carryElbow) {
      // Carry the keyed elbow bend onto the target ray so the elbow cannot flip
      // when the grounded grip passes under the upper arm.
      originalRay.subVectors(originalWrist, arm.position).normalize();
      pole.addScaledVector(originalRay, -pole.dot(originalRay));
      pole.applyQuaternion(delta.setFromUnitVectors(originalRay, ray));
    }
    pole.addScaledVector(ray, -pole.dot(ray));
    if (pole.lengthSq() < 1e-6) pole.set(0, -1, 0).addScaledVector(ray, ray.y);
    if (pole.lengthSq() < 1e-6) pole.set(1, 0, 0).addScaledVector(ray, -ray.x);
    const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
    const offset = Math.sqrt(Math.max(0, upper * upper - along * along));
    aimed.copy(ray).multiplyScalar(along).addScaledVector(pole.normalize(), offset);
    arm.quaternion.premultiply(delta.setFromUnitVectors(current.normalize(), aimed.normalize()));
    parent.localToWorld(wrist);
    arm.worldToLocal(wrist).sub(elbow.position).normalize();
    current.copy(hand.position).normalize().applyQuaternion(elbow.quaternion);
    elbow.quaternion.premultiply(delta.setFromUnitVectors(current, wrist));
  };
}

export function rigWitness(T, model) {
  const {smoothstep, lerp, degToRad} = T.MathUtils;
  const ease = (t, start, end) => smoothstep(t, start, end);
  const rest = new Map();
  function joint(name) {
    const node = model.getObjectByName(name);
    if (!node) throw new Error(`Witness rig is missing ${name}`);
    rest.set(node, node.quaternion.clone());
    return node;
  }
  const nodes = Object.entries(segments).map(([key, name]) => [key, joint(name)]);
  const nodeFor = key => nodes.find(([name]) => name === key)[1];
  const torso = nodeFor('torso');
  const torsoY = torso.position.y;
  const torsoDepth = torso.scale.z;
  const handL = reachSolver(T, nodeFor('armL'), nodeFor('elbowL'), nodeFor('handL'));
  const handR = reachSolver(T, nodeFor('armR'), nodeFor('elbowR'), nodeFor('handR'), true);
  const fingers = ['L', 'R'].map(side => digits.map(digit => [
    joint(`Finger_${digit}_${side}`), joint(`Tip_${digit}_${side}`),
  ]));
  const veilL = joint('Veil_L');
  const veilR = joint('Veil_R');
  const hem = joint('Hem_Back');
  const euler = new T.Euler(0, 0, 0, 'YXZ');
  const delta = new T.Quaternion();

  function rotate(node, x, y, z) {
    euler.set(degToRad(x), degToRad(y), degToRad(z), 'YXZ');
    node.quaternion.copy(rest.get(node)).multiply(delta.setFromEuler(euler));
  }

  function pullAt(t) {
    let pull = 0;
    for (const [start, peak, end, power] of tugs) {
      if (t >= start && t < end) {
        pull += power * ease(t, start, peak) * (1 - ease(t, peak, end));
      }
    }
    return pull;
  }

  function gazeAt(t) {
    const [from, to, weight] = interval(gaze, t, ease);
    return from.map((angle, axis) => lerp(angle, to[axis], weight));
  }

  // grip and lens, when supplied, are the right and left wrist's world-space marks.
  return function pose(t, scare, {grip, lens} = {}) {
    const at = sample(t, scare, lerp, ease);
    const breath = Math.sin(t * 1.64) * .7 + Math.sin(t * 2.71 + .9) * .3;
    const drag = t >= 11 && t < 30;
    const tug = pullAt(t);
    const release = pullAt(t - .22);
    const breathDrop = drag ? .005 : .009;
    const head = drag ? gazeAt(t) : null;
    torso.position.y = torsoY - at('drop') + breathDrop * breath - .019 * tug + .008 * release;
    torso.scale.z = torsoDepth * (1 + (t >= 30 ? .009 : .007) * breath);
    for (const [key, node] of nodes) {
      if (key === 'head' && drag) {
        rotate(node, head[0] - 2.2 * tug, head[1], head[2] + 1.4 * release);
      } else if (key === 'torso') {
        rotate(node, at(key, 0) + (t >= 30 ? .32 : .28) * breath + 3.1 * tug - 1.6 * release,
          at(key, 1) - 1.5 * tug, at(key, 2) + 1.1 * tug);
      } else if (key === 'elbowL') {
        rotate(node, at(key, 0) - 6.1 * release, at(key, 1), at(key, 2) - 2 * release);
      } else if (key === 'handL') {
        rotate(node, at(key, 0) + 5.8 * release, at(key, 1), at(key, 2) + 3.2 * release);
      } else if (key === 'handR') {
        rotate(node, at(key, 0) + 4.4 * tug - 2 * release, at(key, 1), at(key, 2) - 2.5 * tug);
      } else {
        const reverseRoll = t >= 30 && key === 'head' ? Math.sin(t * 1.37 + .37) * .48 : 0;
        rotate(node, at(key, 0), at(key, 1), at(key, 2) + reverseRoll);
      }
    }

    for (const [side, pair] of fingers.entries()) {
      const sign = side === 0 ? 1 : -1;
      const suffix = side === 0 ? 'L' : 'R';
      const spread = at(`spread${suffix}`);
      for (const [index, [base, tip]] of pair.entries()) {
        const delayed = sample(t - index * .035 - side * .026, scare, lerp, ease);
        const flex = side === 0 ? .13 * release : .053 * tug;
        const curl = T.MathUtils.clamp(delayed(`curl${suffix}`) + flex, 0, 1.08);
        const angle = 4.7 + index * 2.4 + (t >= 30 ? Math.sin(t * 2.3 - index * .75) * 1.15 : 0);
        const bend = index === 0 ? 25 : 48 + index * 3.4;
        rotate(base, -angle - curl * bend, 0, sign * (index - 2) * spread * 9);
        rotate(tip, -3 - curl * (index === 0 ? 24 : 57), 0, 0);
      }
    }

    // The two veil panels lag the head by different amounts. The back hem
    // takes the load later and falls back under its own weight.
    const cloth = sample(t - .19, scare, lerp, ease);
    const trailL = pullAt(t - .16), trailR = pullAt(t - .26), trailHem = pullAt(t - .33);
    const roll = cloth('head', 2);
    const lagL = drag ? gazeAt(t - .13)[2] - head[2] : 0;
    const lagR = drag ? gazeAt(t - .23)[2] - head[2] : 0;
    if (t >= 30) {
      const sway = Math.sin(t * 2.62 - .7) * 1.45;
      rotate(veilL, 1.5 + cloth('torso', 0) * .16 + sway, -2, roll * -.11 + sway);
      rotate(veilR, -1 + cloth('torso', 0) * .06 - sway, 3, roll * -.19 - sway);
      rotate(hem, cloth('torso', 0) * .13 + .43 * sway, 0, .48 * sway);
    } else {
      rotate(veilL, 1.5 + cloth('torso', 0) * .16 + .65 * breath + 5.8 * trailL,
        -2 - 2.1 * trailL, roll * -.11 + .56 * lagL + 2.5 * trailL);
      rotate(veilR, -1 + cloth('torso', 0) * .06 - .40 * breath + 3.7 * trailR,
        3 + 1.4 * trailR, roll * -.19 + .62 * lagR - 1.6 * trailR);
      rotate(hem, cloth('torso', 0) * .13 + 6.5 * trailHem - 1.8 * release,
        2.3 * trailHem, .49 * breath + 2.0 * trailHem);
    }

    if (grip) handR(grip, ease(t, 13.12, 14.69) * (1 - ease(t, 28.74, 29.33)));
    if (lens && !scare) handL(lens, ease(t, 32.06, 32.82) * (1 - ease(t, 33, 33.08)));
  };
}
