import {disposeOwned} from '../../shared/event-dispose.js';
import {loadEventModel} from '../../shared/event-model.js';
import {createSensor, FEED_BEATS} from './sensor.js';

const modelUrl = new URL('./models/predator.glb', import.meta.url).href;
export const NOPE_CLOUD_EYE = Object.freeze([8.55, 3.06, 3.65]);
export const NOPE_CLOUD_DIRECTION = Object.freeze([.221, .803, .553]);
const SUN_DIRECTION = [-.53, .376, .76];

function smoothUnit(n) {
  const x = Math.max(0, Math.min(1, n));
  return x * x * (3 - 2 * x);
}

function step(t, start, end) {
  return smoothUnit((t - start) / (end - start));
}

function hermite(out, from, to, startVelocity, endVelocity, elapsed, duration) {
  const u = elapsed / duration;
  const u2 = u * u;
  const u3 = u2 * u;
  return out.copy(from).multiplyScalar(2 * u3 - 3 * u2 + 1)
    .addScaledVector(startVelocity, duration * (u3 - 2 * u2 + u))
    .addScaledVector(to, -2 * u3 + 3 * u2)
    .addScaledVector(endVelocity, duration * (u3 - u2));
}

function createFlight(T) {
  const cloudEye = new T.Vector3(...NOPE_CLOUD_EYE);
  const bearing = new T.Vector3(...NOPE_CLOUD_DIRECTION).normalize();
  const cloudPoint = distance => cloudEye.clone().addScaledVector(bearing, distance);
  const approach = cloudPoint(34);
  const breakthrough = cloudPoint(23).add(new T.Vector3(-2.25, -.4, -.12));
  const reentry = cloudPoint(25);
  const away = cloudPoint(40);
  const slowApproach = bearing.clone().multiplyScalar(-.65);
  const descent = new T.Vector3(-2.7, -3.8, -2.1);
  const climb = bearing.clone().multiplyScalar(4.6);
  const vanished = bearing.clone().multiplyScalar(5.35);
  const zero = new T.Vector3();
  const hover = new T.Vector3();

  return (out, t, seat, open, feed) => {
    const settle = step(t, 26.4, 29.8);
    const drift = settle * (1 - step(t, 81.2, 82));
    hover.set(seat.x + drift * .16 * Math.sin(t * .82),
      Math.max(10.45, seat.y + 7.2) + .58 * open + .15 * feed + drift * .14 * Math.sin(t * 1.23),
      seat.z + drift * .11 * Math.cos(t * .74));
    if (t < 21) return out.copy(approach);
    if (t < 24.2) return hermite(out, approach, breakthrough, slowApproach, descent, t - 21, 3.2);
    if (t < 29) return hermite(out, breakthrough, hover, descent, zero, t - 24.2, 4.8);
    if (t < 82) return out.copy(hover);
    if (t < 86.1) return hermite(out, hover, reentry, zero, climb, t - 82, 4.1);
    if (t < 88) return hermite(out, reentry, away, climb, vanished, t - 86.1, 1.9);
    return out.copy(away);
  };
}

function addSunEdge(material, sunDirection) {
  material.onBeforeCompile = shader => {
    shader.uniforms.nopeSunDirection = sunDirection;
    shader.vertexShader = 'varying vec3 nopeView;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\n nopeView = -mvPosition.xyz;');
    shader.fragmentShader = 'varying vec3 nopeView; uniform vec3 nopeSunDirection;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', /* glsl */ `
        vec3 surfaceNormal = normalize(cross(dFdx(nopeView), dFdy(nopeView)));
        vec3 sunward = normalize(mat3(viewMatrix) * nopeSunDirection);
        float facing = smoothstep(-.08, .62, dot(surfaceNormal, sunward));
        float edge = pow(1. - clamp(abs(dot(surfaceNormal, normalize(nopeView))), 0., 1.), 2.7);
        outgoingLight += vec3(.28,.149,.061) * facing * edge;
        #include <opaque_fragment>
      `
    );
  };
  material.customProgramCacheKey = () => 'nope-predator-sun-edge';
}

export async function createPredator(T, signal) {
  const model = await loadEventModel(modelUrl, signal, 'folded predator');
  if (signal?.aborted) {
    disposeOwned(model);
    signal.throwIfAborted();
  }
  const object = new T.Group();
  object.name = 'Cloud predator';
  object.add(model);
  let sensor;
  try { sensor = await createSensor(T, signal); }
  catch (error) { disposeOwned(model); throw error; }
  object.add(sensor.object);
  const sunDirection = {value: new T.Vector3(...SUN_DIRECTION).normalize()};
  const materials = new Set();
  const membranes = [];
  let mantle;
  let gullet;
  model.traverse(mesh => {
    if (mesh.isMesh) for (const material of [mesh.material].flat()) materials.add(material);
    if (!mesh.morphTargetDictionary) return;
    // The throes, curls and wing-tip folds add to the base deployment pose.
    mesh.frustumCulled = false;
    const indices = mesh.morphTargetDictionary;
    const weights = mesh.morphTargetInfluences;
    if (indices.Bow !== undefined) {
      const order = Number.parseInt(mesh.name, 10);
      const phase = order * 1.62 + (mesh.name.endsWith('_R') ? .54 : 0);
      const delay = order * .039 + (mesh.name.endsWith('_R') ? .023 : 0);
      const side = mesh.name.endsWith('_R') ? -1 : 1;
      membranes.push({weights, indices, phase, delay, order, side});
    } else if (indices.Engorge !== undefined) {
      gullet = {mesh, weights, indices};
    } else if (indices.Breath !== undefined) {
      mantle = {weights, indices};
    }
  });
  for (const material of materials) addSunEdge(material, sunDirection);

  const flightAt = createFlight(T);
  const earlier = new T.Vector3();
  const ahead = new T.Vector3();
  const velocity = new T.Vector3();
  const bankVelocity = new T.Vector3();

  function gulp(t, delay = 0) {
    let weight = 0;
    for (const beat of FEED_BEATS) {
      const age = t - beat - delay;
      weight += step(age, -.12, .105) * (1 - step(age, .105, .43));
    }
    return Math.min(1, weight);
  }

  function update(t, open, feed, bank = 0) {
    const spread = smoothUnit(open);
    const draw = smoothUnit(feed);
    const breath = .82 * Math.sin(t * 1.47 + .3 * Math.sin(t * .72)) + .18 * Math.sin(t * 2.61 + .7);
    const swallow = gulp(t);
    const focus = (step(t, 42.30, 42.49) + .32 * step(t, 42.36, 42.49) * (1 - step(t, 42.49, 42.77)))
      * (1 - step(t, 46.4, 48.1));
    // Issue a real draw of the textured morph during the existing black cut.
    // Compilation alone may defer driver work until the first visible frame.
    const prime = t >= 1.02 && t < 1.28;
    sensor.update(prime ? 1 : smoothUnit((spread - .16) / .84), draw, breath, focus, t);
    if (prime) {
      sensor.object.frustumCulled = false;
      sensor.object.scale.setScalar(.00001);
    } else sensor.object.frustumCulled = true;
    if (mantle) {
      mantle.weights[mantle.indices.Unfurl] = spread;
      mantle.weights[mantle.indices.Breath] = .52 * breath + .16 * draw - .61 * gulp(t, .29);
    }
    if (gullet) {
      gullet.mesh.visible = !sensor.object.visible;
      const gape = Math.max(spread, .32 * draw);
      gullet.weights[gullet.indices.Unfurl] = gape;
      gullet.weights[gullet.indices.Engorge] = (.10 + .9 * gape) * Math.max(draw, swallow)
        + .10 * gape * breath;
    }
    for (const {weights, indices, phase, delay, order, side} of membranes) {
      const sail = smoothUnit((open - delay) / (1 - delay));
      const pulse = gulp(t, .14 + (6 - order) * .075);
      const tension = sail * (.57 + .18 * draw + .14 * breath);
      weights[indices.Unfurl] = sail;
      weights[indices.Bow] = Math.sin(Math.PI * sail) + sail * (.48 * pulse + .21 * Math.abs(bank));
      weights[indices.Drift_A] = tension * Math.sin(t * 2.16 - phase)
        + sail * (.24 * bank * side - .36 * pulse);
      weights[indices.Drift_B] = tension * Math.sin(t * 1.44 - phase * 1.17)
        - sail * (.15 * bank * side + .17 * pulse);
    }
  }

  function pose(t, seat, mouth, open, feed) {
    const prime = t >= 1.02 && t < 1.28;
    flightAt(mouth, t, seat, open, feed);
    object.position.copy(mouth);
    object.visible = prime || (t >= 21 && t < 87.75);
    if (prime) object.position.set(seat.x, 7.7, seat.z);
    if (object.parent) {
      sunDirection.value.set(...SUN_DIRECTION).transformDirection(object.parent.matrixWorld);
    }
    flightAt(earlier, t - .065, seat, open, feed);
    flightAt(ahead, t + .065, seat, open, feed);
    velocity.subVectors(ahead, earlier).multiplyScalar(1 / .13);
    flightAt(earlier, t - .26, seat, open, feed);
    bankVelocity.subVectors(mouth, earlier).multiplyScalar(1 / .26);
    const steer = t > 21.12 ? step(t, 21.12, 22.02) * (1 - step(t, 87.22, 87.75)) : 0;
    const bank = steer * Math.tanh(.36 * bankVelocity.x - .14 * bankVelocity.z);
    object.rotation.set(
      -.072 + steer * .32 * Math.tanh(velocity.y * .24) + .024 * Math.cos(t * .92),
      -.08 + steer * .25 * Math.tanh(velocity.x * .29 + velocity.z * .15) + .044 * Math.sin(t * .63),
      -.33 * bank + .027 * Math.sin(t * 1.4),
      'YXZ'
    );
    update(t, open, feed, bank);
  }

  update(0, 0, 0);
  return {object, update, pose};
}
