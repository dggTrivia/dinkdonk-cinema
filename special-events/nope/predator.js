import {disposeOwned} from '../../shared/event-dispose.js';
import {loadEventModel} from '../../shared/event-model.js';
import {createSensor} from './sensor.js';

const modelUrl = new URL('./models/predator.glb', import.meta.url).href;

function smoothUnit(n) {
  const x = Math.max(0, Math.min(1, n));
  return x * x * (3 - 2 * x);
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
  const membranes = [];
  let mantle;
  let gullet;
  model.traverse(mesh => {
    if (!mesh.morphTargetDictionary) return;
    // The throes, curls and wing-tip folds add to the base deployment pose.
    mesh.frustumCulled = false;
    const indices = mesh.morphTargetDictionary;
    const weights = mesh.morphTargetInfluences;
    if (indices.Bow !== undefined) {
      const order = Number.parseInt(mesh.name, 10);
      const phase = order * 1.62 + (mesh.name.endsWith('_R') ? .54 : 0);
      const delay = order * .039 + (mesh.name.endsWith('_R') ? .023 : 0);
      membranes.push({weights, indices, phase, delay});
    } else if (indices.Engorge !== undefined) {
      gullet = {mesh, weights, indices};
    } else if (indices.Breath !== undefined) {
      mantle = {weights, indices};
    }
  });

  function update(t, open, feed) {
    const spread = smoothUnit(open);
    const draw = smoothUnit(feed);
    const breath = Math.sin(t * 1.52 + .3 * Math.sin(t * .72));
    // Issue a real draw of the textured morph during the existing black cut.
    // Compilation alone may defer driver work until the first visible frame.
    const prime = t >= 1.02 && t < 1.28;
    sensor.update(prime ? 1 : smoothUnit((spread - .16) / .84), draw, breath);
    if (prime) {
      sensor.object.frustumCulled = false;
      sensor.object.scale.setScalar(.00001);
    } else sensor.object.frustumCulled = true;
    if (mantle) {
      mantle.weights[mantle.indices.Unfurl] = spread;
      mantle.weights[mantle.indices.Breath] = .52 * breath + .26 * draw;
    }
    if (gullet) {
      gullet.mesh.visible = !sensor.object.visible;
      const gape = Math.max(spread, .32 * draw);
      gullet.weights[gullet.indices.Unfurl] = gape;
      gullet.weights[gullet.indices.Engorge] = (.10 + .9 * gape) * draw
        + .10 * gape * breath;
    }
    for (const {weights, indices, phase, delay} of membranes) {
      const sail = smoothUnit((open - delay) / (1 - delay));
      const tension = sail * (.62 + .24 * draw + .12 * breath);
      weights[indices.Unfurl] = sail;
      weights[indices.Bow] = Math.sin(Math.PI * sail);
      weights[indices.Drift_A] = tension * Math.sin(t * 2.33 + phase);
      weights[indices.Drift_B] = tension * Math.sin(t * 1.63 + phase * 1.34);
    }
  }

  update(0, 0, 0);
  return {object, update};
}
