import {loadEventModel} from '../../shared/event-model.js';
import {disposeOwned} from '../../shared/event-dispose.js';

const TAU = Math.PI * 2;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, weight) => a + (b - a) * weight;
const smooth = v => v * v * (3 - 2 * v);
const fraction = v => v - Math.floor(v);

/** An abortable, per-instance cat. Call pose on the renderer's existing frame clock. */
export async function loadCat(T, signal) {
 const model = await loadEventModel(new URL('./cat.glb', import.meta.url), signal, 'the lobby cat');
 try {
  const node = name => {
   const match = model.getObjectByName(name);
   if (!match) throw new Error('Cat model is missing ' + name);
   return match;
  };

  const body = node('Body');
  const neck = node('Neck');
  const head = node('Head');
  const orb = node('Orb');
  const root = new T.Group();
  root.name = 'Cinema lobby cat';
  root.add(model);
  const tail = Array.from({length: 8}, (_, i) => node('Tail' + i));
  const tailRest = tail.map(bone => bone.quaternion.clone());
  const ears = ['L', 'R'].map(side => node('Ear' + side));
  const eyes = ['L', 'R'].map(side => node('Eye' + side));
  const closedEyes = ['L', 'R'].map(side => node('Closed' + side));
  const pupils = ['L', 'R'].map(side => node('Pupil' + side));
  const pupilRest = pupils.map(pupil => pupil.position.clone());
  const paws = [
   {name: 'FrontL', hind: false, side: -1, phase: .77, runPhase: .25},
   {name: 'FrontR', hind: false, side: 1, phase: .27, runPhase: .06},
   {name: 'BackL', hind: true, side: -1, phase: 0, runPhase: .70},
   {name: 'BackR', hind: true, side: 1, phase: .50, runPhase: .51}
  ].map(paw => ({...paw,
   upper: node(paw.name + 'Upper'), lower: node(paw.name + 'Lower'), foot: node(paw.name + 'Paw'),
   a: paw.hind ? .135 : .127, b: paw.hind ? .132 : .124
  }));
  model.traverse(object => {
   if (object.isSkinnedMesh) object.frustumCulled = false;
   if (object.isMesh) {
    object.castShadow = true;
    object.receiveShadow = true;
   }
  });

  const bodyRest = body.position.clone();
  const target = new T.Vector3();
  const inverseBody = new T.Quaternion();
  const rotation = new T.Euler();
  const delta = new T.Quaternion();
  let released = false;

  function plant(paw, y, z, pitch) {
   target.set(paw.upper.position.x, y, z).sub(body.position).applyQuaternion(inverseBody);
   const dy = target.y - paw.upper.position.y;
   const dz = target.z - paw.upper.position.z;
   const lengthSquared = dy * dy + dz * dz;
   const elbow = (paw.hind ? -1 : 1) * Math.acos(clamp(
    (lengthSquared - paw.a * paw.a - paw.b * paw.b) / (2 * paw.a * paw.b), -.995, .9998));
   const shoulder = Math.atan2(dz, -dy) - Math.atan2(paw.b * Math.sin(elbow), paw.a + paw.b * Math.cos(elbow));
   paw.upper.rotation.x = -shoulder;
   paw.lower.rotation.x = -elbow;
   paw.foot.rotation.x = shoulder + elbow - body.rotation.x + pitch;
  }

  /**
   * Positive Z is forward. Body and planted feet sit above the root's Y=0 floor.
   * `seconds` is any shared clock, except jump which uses .86 seconds from crouch to landing.
   * For travel use options.cycles = distance / stride, to match foot timing to the path.
   * options.seated and options.watch let a cue combine sitting and tracking independently.
   */
  function pose(seconds, mode = 'idle', options = {}) {
   if (released) return;
   const t = Number.isFinite(seconds) ? seconds : 0;
   const amount = clamp(options.blend ?? 1);
   const run = mode === 'run';
   const walk = mode === 'walk' || run;
   const sleep = mode === 'sleep' ? amount : 0;
   const groom = mode === 'groom' ? amount : 0;
   const seated = clamp(options.seated ?? ((mode === 'sit' || mode === 'groom') ? amount : 0));
   const watch = clamp(options.watch ?? (mode === 'look' ? amount : 0));
   const jump = mode === 'jump';
   const gait = options.cycles ?? t * (run ? 3.9 : 1.35);
   const stride = clamp(options.stride ?? (run ? .40 : .24), .06, .55);
   const gaitWeight = walk ? amount : 0;
   const agile = fraction(gait) * TAU;
   const squat = jump ? (1 - clamp((t - .08) / .12)) * smooth(clamp(t / .08)) : 0;
   const leap = jump ? Math.sin(Math.PI * clamp((t - .16) / .53)) : 0;
   const touchdown = jump ? Math.sin(Math.PI * clamp((t - .65) / .20)) : 0;
   const verticalJump = options.localJump === false ? 0 : .195 * leap;
   const breath = Math.sin(t * (sleep ? 3.1 : 5.0));

   body.position.copy(bodyRest);
   body.position.y += .0022 * breath - .110 * seated - .149 * sleep
    + gaitWeight * ((run ? -.025 : -.012) + (run ? .014 * Math.sin(agile) : .004 * Math.cos(2 * agile)))
    + verticalJump - .045 * squat - .028 * touchdown;
   body.position.z += -.054 * seated + .017 * sleep;
   body.rotation.x = -.56 * seated + .09 * sleep + gaitWeight * (run ? .078 : .018) * Math.sin(agile)
    - .17 * squat - .25 * leap * Math.cos(Math.PI * clamp((t - .16) / .53)) + .15 * touchdown;
   inverseBody.copy(body.quaternion).invert();

   for (const paw of paws) {
    const hipZ = bodyRest.z + paw.upper.position.z;
    let y = .024;
    let z = hipZ + (paw.hind ? .012 : -.005);
    let pitch = 0;
    if (walk) {
     const clock = fraction(gait + (run ? paw.runPhase : paw.phase));
     const contact = run ? .45 : .66;
     const swing = clamp((clock - contact) / (1 - contact));
     const excursion = stride * contact;
     z += gaitWeight * (clock < contact
      ? excursion * .5 - stride * clock
      : excursion * (smooth(swing) - .5));
     const lift = Math.sin(Math.PI * swing);
     y += gaitWeight * (run ? .073 : .046) * lift ** 1.45;
     pitch = gaitWeight * (run ? .46 : .26) * lift * Math.cos(Math.PI * swing);
    }
    z = mix(z, paw.hind ? -.144 : .101, seated);
    z = mix(z, paw.hind ? -.180 : .142, sleep);
    if (groom && !paw.hind && paw.side === -1) {
     const lick = .5 + .5 * Math.sin(t * 9.4);
     z = mix(z, .168 - .027 * lick, groom);
     y += groom * (.112 + .031 * lick);
     pitch -= groom * .56;
    }
    if (jump) {
     z += leap * (paw.hind ? .068 : .105);
     y += verticalJump + leap * (paw.hind ? .063 : .039);
     pitch += leap * (paw.hind ? -.45 : .38);
    }
    plant(paw, y, z, pitch);
   }

   neck.rotation.set(.16 * seated + .24 * sleep, 0, 0);
   const scanCycle = t * 2.15;
   const scan = Math.sin(scanCycle) * watch + Math.sin(t * 1.09) * (1 - watch) * .24;
   const focusedGaze = Math.sin(scanCycle + .21) * watch + Math.sin(t * 1.09 + .12) * (1 - watch) * .24;
   const curious = (.5 + .5 * Math.sin(t * 1.36 - .42)) ** 2;
   const lick = .5 + .5 * Math.sin(t * 9.4);
   head.rotation.set(.15 * seated + .40 * sleep - .036 * breath - .12 * watch
    + gaitWeight * (.035 * Math.sin(agile + .4) + (run ? .10 : .026))
    + groom * (.29 + .24 * lick) - .17 * leap,
   .42 * scan - .27 * groom + .19 * sleep,
   -.11 * scan + .18 * sleep - .12 * groom + .11 * curious * seated * (1 - groom));
   orb.rotation.set(.10 * Math.sin(agile * 2) * gaitWeight + .21 * leap,
    0, .12 * Math.sin(agile) * gaitWeight + .028 * Math.sin(t * 3.5));

   const restrained = Math.max(sleep, groom * .31);
   const blinkClock = fraction((t + .87) / 6.11) * 6.11 - 2.65;
   const blink = smooth(clamp(blinkClock / .15)) * smooth(clamp((.53 - blinkClock) / .27));
   const opening = 1 - Math.max(restrained, blink);
   for (let i = 0; i < 2; i++) {
    const sign = i === 0 ? -1 : 1;
    const earClock = fraction((t + 1.8 * i) / (4.1 + .48 * i)) * (4.1 + .48 * i);
    const fromFlick = earClock - 1.6;
    const flick = Math.exp(-((fromFlick / .21) ** 2)) * Math.sin(fromFlick * 18);
    ears[i].rotation.set(-.04 * breath + .055 * sleep - .11 * seated * curious * (i === 0 ? 1 : .48),
     sign * .22 * flick + .17 * focusedGaze, sign * (.14 * flick + .15 * sleep) - .065 * curious * seated);
    eyes[i].scale.y = Math.max(.055, opening);
    eyes[i].visible = opening > .14;
    closedEyes[i].visible = !eyes[i].visible;
    pupils[i].position.copy(pupilRest[i]);
    pupils[i].position.x += .0057 * focusedGaze;
    pupils[i].position.y += .0021 * watch - .0032 * groom;
   }

   for (let i = 0; i < tail.length; i++) {
    const start = i === 0;
    const curl = Math.max(seated, sleep);
    const tipFlick = seated * Math.sin(t * 2.4 - i * .38) * (i / (tail.length - 1)) ** 3;
    rotation.set((start ? (-.49 * curl - .31 * leap) : .014 * curl)
     + (start ? .06 : .035) * Math.sin(t * 1.86 - i * .71) + .055 * tipFlick,
    .037 * Math.sin(t * 2.0 - i * .64) + .047 * curl,
    (.064 + .019 * i + .034 * gaitWeight) * Math.sin(t * (run ? 5.9 : 2.23) - i * .63)
     + (start ? .28 : .095) * curl);
    tail[i].quaternion.copy(tailRest[i]).multiply(delta.setFromEuler(rotation));
   }
  }

  function dispose() {
   if (released) return;
   released = true;
   disposeOwned(root);
  }

  pose(0);
  return {root, orb, pose, dispose};
 } catch (error) {
  disposeOwned(model);
  throw error;
 }
}
