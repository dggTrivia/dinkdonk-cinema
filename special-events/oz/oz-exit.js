// Oz animates the auditorium's baked screen-side leaf. DoorL and DoorR
// belong to the rear traffic route and are independent of this exit.
const UNIT = Math.sqrt(5400);
const EXIT = {x: .0245, y: .3266, z: 1.65, left: 1.23, right: 2.07, top: 2.0413};
const APPROACH_X = .91, WALK_END_X = -.62;
const FINAL_LEG = APPROACH_X - WALK_END_X;

function separateLeaf(geometry, hardware) {
  const index = geometry.index;
  if (!index) return null;
  const points = geometry.attributes.position;
  const onLeaf = i => {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    // The push bar and its mounting plates are baked into Static.
    if (hardware) return x >= .0429 && x <= .0901 && y >= 1.102 && y <= 1.184 &&
      z >= 1.2949 && z <= 2.0051;
    return x >= .0059 && x <= .0431 && y >= .3399 && y <= EXIT.top &&
      z >= EXIT.left - .0001 && z <= EXIT.right + .0001;
  };
  const moving = [], fixed = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    const output = onLeaf(a) && onLeaf(b) && onLeaf(c) ? moving : fixed;
    output.push(a, b, c);
  }
  if (!moving.length) return null;
  const leafGeometry = geometry.clone().setIndex(moving);
  const fixedGeometry = fixed.length ? geometry.clone().setIndex(fixed) : null;
  return {leafGeometry, fixedGeometry};
}

export function createLeftDoor({T, root, travel, enter, back, duration, exitGap = 1.30}) {
  const V = T.Vector3;
  const smooth = T.MathUtils.smoothstep;
  const cameraTarget = new V();
  const cameraEye = new V();
  let rig, hinge;
  let bindings = [];

  function buildRecess(parent) {
    const geometry = new T.BoxGeometry();
    const wall = new T.MeshBasicMaterial({color: 0x30251d});
    const lining = new T.MeshBasicMaterial({color: 0x4b392a});
    const sill = new T.MeshBasicMaterial({color: 0x78624b});
    const carpet = new T.MeshBasicMaterial({color: 0x433025});
    const shadow = new T.MeshBasicMaterial({color: 0x17110e});
    const box = (mat, x, y, z, width, height, depth) => {
      const part = new T.Mesh(geometry, mat);
      part.position.set(x, y, z);
      part.scale.set(width, height, depth);
      parent.add(part);
    };
    // The room has a real opening in its wall. These returns continue behind
    // the original casing and give its unmodeled service recess a floor and depth.
    const h = EXIT.top - EXIT.y;
    const floor = EXIT.y - .027;
    box(wall, -.52, EXIT.y + h / 2, 1.175, 1.04, h, .092);
    box(lining, -.52, EXIT.y + h / 2, 2.125, 1.04, h, .092);
    box(wall, -.52, EXIT.top + .04, EXIT.z, 1.04, .08, .96);
    box(carpet, -.52, floor, EXIT.z, 1.04, .049, .96);
    box(sill, -.041, floor, EXIT.z, .128, .055, .843);
    box(wall, -.52, EXIT.y + .06, 2.071, 1.04, .12, .024);
    box(lining, -.52, EXIT.y + .123, 2.067, 1.04, .016, .019);
    box(shadow, -.97, EXIT.y + h / 2, EXIT.z, .08, h + .09, .96);
  }

  function route(actor, source) {
    const asRoom = ([x, z, y]) => new V(x, y / UNIT, z);
    const points = [asRoom(actor.pos)];
    const cross = source.findIndex(([x,z]) => Math.abs(x - 3.475) < .02 && Math.abs(z - 4.15) < .02);
    if (actor.jan) {
      if (actor.pos[1] >= 2.3) points.push(...source.map(asRoom), new V(1.66, EXIT.y, 3.64));
    } else if (cross < 0) {
      throw new Error('Could not find the auditorium cross-aisle');
    } else if (actor.pos[1] < 4.12) {
      points.push(asRoom(source[0]), new V(source[1][0], EXIT.y, 2.43));
    } else {
      points.push(...source.slice(0, cross + 1).map(asRoom), new V(1.66, EXIT.y, 3.64));
    }
    points.push(new V(APPROACH_X, EXIT.y, EXIT.z), new V(WALK_END_X, EXIT.y, EXIT.z));
    const curve = new T.CurvePath();
    for (let i = 1; i < points.length; i++) {
      if (points[i - 1].distanceToSquared(points[i]) > .0001) {
        curve.add(new T.LineCurve3(points[i - 1], points[i]));
      }
    }
    return curve;
  }

  function frame(t, state, cast, paths) {
    const returned = t >= back;
    const returnTime = seconds => back + seconds * (duration - back) / 8;
    const w = returned ? 1 - smooth(t, duration - 2, duration - .06) : smooth(t, 1.05, 3.55);
    const stride = (time, a, b) => {
      const u = T.MathUtils.clamp((time - a) / (b - a), 0, 1);
      return u * u * (2 - u);
    };
    const finalLegStart = enter - 2.02 - exitGap;
    const finalLegEnd = enter - .22 - exitGap;
    const finalSpeed = FINAL_LEG / (finalLegEnd - finalLegStart);
    const p = paths.map((path, i) => {
      const clock = t - i * exitGap;
      const length = path.getLength();
      const approachLength = Math.max(0, length - FINAL_LEG);
      // Arrive at the threshold on cue from any seat, with the same walking
      // speed as the segment into the recess for the last metre and a half.
      const u = T.MathUtils.clamp((clock - .8) / (finalLegStart - .8), 0, 1);
      const approachTangent = Math.min(2 * approachLength, finalSpeed * (finalLegStart - .8));
      const toDoor = u * u * ((3 - 2 * u) * approachLength + (u - 1) * approachTangent);
      const throughDoor = T.MathUtils.clamp((clock - finalLegStart) * finalSpeed, 0, FINAL_LEG);
      const step = returned ? stride(-clock, -duration + 1.08 + exitGap, -back - .25)
        : Math.min(1, (toDoor + throughDoor) / length);
      const pos = path.getPoint(step);
      if (step > 0 && step < 1) pos.y += Math.abs(Math.sin(step * length * 8)) * .063;
      return {pos, step};
    });
    const keys = cast.map(actor => actor.key);
    const focus = p[0].pos.clone().lerp(p[1]?.pos ?? p[0].pos, .5);
    const ease = returned ? 1 - smooth(t, returnTime(1), returnTime(4.6)) : smooth(t, 3.15, enter - 2.3);
    cameraTarget.copy(focus).add(new V(0, .71, 0)).lerp(new V(.24, 1.14, 1.65), ease);
    cameraEye.copy(focus).add(new V(3.8, 3.12, 2.45)).lerp(new V(3.95, 2.77, 1.24), ease);
    cameraEye.x = Math.min(16.99, cameraEye.x);
    cameraEye.z = Math.min(13.4, cameraEye.z);

    // Align on the opening before crossing the actual jamb. The last frames
    // move close to the deep wall, giving the cut uninterrupted deep shadow.
    const rail = returned ? 0 : smooth(t, enter - 3.4, enter - 1.3);
    const through = returned ? 0 : smooth(t, enter - 1.45, enter - .035);
    cameraEye.lerp(new V(2.02, 1.52, 1.72), rail).lerp(new V(-.73, 1.36, 1.64), through);
    cameraTarget.lerp(new V(-.25, 1.15, 1.65), rail).lerp(new V(-1.48, 1.29, 1.64), through);
    travel(state, cameraTarget, cameraEye, 49 + 8 * (1 - ease) - 6 * rail, w, w);

    const opening = returned ? 1 - smooth(t, returnTime(1.95), returnTime(2.88))
      : smooth(t, enter - 3.52, enter - 1.56);
    if (hinge) hinge.rotation.y = -1.56 * opening;
    state.sprites = state.sprites.flatMap(card => {
      const i = keys.indexOf(card.actorKey);
      if (i < 0 || !card.anchor || p[i].step === 0) return [card];
      if (!card.face) return [];
      const {pos} = p[i];
      const [,,,x,y] = card.anchor;
      const visibility = smooth(pos.x, -.61, -.26);
      return [{...card, anchor: [pos.x, pos.z, pos.y * UNIT, x, y], clip: null, digActor: true,
        alpha: (card.alpha ?? 1) * visibility, bright: Math.max(.95, card.bright ?? 1)}];
    });
  }

  function hide() {
    if (!rig?.visible) return;
    rig.visible = false;
    for (const {source, original, fixedGeometry, visible} of bindings) {
      if (fixedGeometry) source.geometry = original;
      else source.visible = visible;
    }
  }

  function unmount() {
    if (!rig) return;
    hide();
    rig.removeFromParent();
    const geometries = new Set(), materials = new Set();
    rig.getObjectByName('Oz exit recess').traverse(part => {
      if (part.isMesh) {
        geometries.add(part.geometry);
        materials.add(part.material);
      }
    });
    for (const {leafGeometry, fixedGeometry} of bindings) {
      geometries.add(leafGeometry);
      if (fixedGeometry) geometries.add(fixedGeometry);
    }
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    bindings = [];
    rig = hinge = null;
  }

  function mount() {
    unmount();
    for (const name of ['Doors','Static']) root.getObjectByName(name)?.traverse(source => {
      if (!source.isMesh) return;
      const split = separateLeaf(source.geometry, name === 'Static');
      if (split) bindings.push({source, original: source.geometry, visible: source.visible, ...split});
    });
    if (bindings.length === 0) throw new Error('Could not locate the baked auditorium exit leaf');

    rig = new T.Group();
    rig.name = 'Oz auditorium exit';
    const recess = new T.Group();
    recess.name = 'Oz exit recess';
    rig.add(recess);
    buildRecess(recess);
    hinge = new T.Group();
    hinge.position.set(EXIT.x, EXIT.y, EXIT.left);
    rig.add(hinge);
    for (const {source, leafGeometry, fixedGeometry, visible} of bindings) {
      const leaf = new T.Mesh(leafGeometry, source.material);
      leaf.position.copy(hinge.position).negate();
      leaf.visible = visible;
      hinge.add(leaf);
      if (fixedGeometry) source.geometry = fixedGeometry;
      else source.visible = false;
    }
    root.add(rig);
  }

  return {route, frame, mount, hide, unmount};
}
