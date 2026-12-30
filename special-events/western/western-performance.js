export const leatherChecks = [43.64, 45.56];
export const cockChecks = [51.94, 53.28];
export const lateChecks = [57.02, 57.59];
export const saluteAt = 67.98;

// The source prop is the event's Blender export. Separate its moving pieces
// without changing the grip origin, bore axis, or shape that fits the holster.
function movingPart(material, {min, max}) {
  if (max.x < .01 && min.y > .16 && (material === 'steel' || material === 'gold')) return 'hammer';
  if (material === 'gold' && max.z > .07 && max.x < .19) return 'cylinder';
  if (material === 'steel' && min.x > .025 && max.x < .20 && max.z > .07) return 'cylinder';
  return 'frame';
}

function groupTriangles(T, geometry, material) {
  const position = geometry.attributes.position;
  const point = new T.Vector3();
  const welds = new Map();
  const joints = new Uint32Array(position.count);
  const parents = [];
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    // Flat normals duplicate the vertices along the edges of each Blender part.
    const key = [point.x, point.y, point.z].map(n => Math.round(n * 100000)).join(',');
    if (!welds.has(key)) {
      welds.set(key, parents.length);
      parents.push(parents.length);
    }
    joints[i] = welds.get(key);
  }
  function root(i) {
    while (parents[i] !== i) {
      parents[i] = parents[parents[i]];
      i = parents[i];
    }
    return i;
  }
  const indices = geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) {
    const anchor = root(joints[indices[i]]);
    parents[root(joints[indices[i + 1]])] = anchor;
    parents[root(joints[indices[i + 2]])] = anchor;
  }
  const bounds = new Map();
  for (let i = 0; i < position.count; i++) {
    const part = root(joints[i]);
    if (!bounds.has(part)) bounds.set(part, new T.Box3());
    bounds.get(part).expandByPoint(point.fromBufferAttribute(position, i));
  }
  const pieces = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const group = movingPart(material, bounds.get(root(joints[indices[i]])));
    if (!pieces.has(group)) pieces.set(group, []);
    pieces.get(group).push(indices[i], indices[i + 1], indices[i + 2]);
  }
  return pieces;
}

function extractGeometry(T, geometry, indices) {
  if (geometry.index.count === indices.length) return geometry;
  const vertices = Array.from(new Set(indices));
  const remap = new Map(vertices.map((index, next) => [index, next]));
  const result = new T.BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const {array, itemSize, normalized} = attribute;
    const values = new array.constructor(vertices.length * itemSize);
    vertices.forEach((index, i) => values.set(array.subarray(index * itemSize, (index + 1) * itemSize), i * itemSize));
    result.setAttribute(name, new T.BufferAttribute(values, itemSize, normalized));
  }
  result.setIndex(indices.map(index => remap.get(index)));
  return result;
}

function gripMaterial(source, variant) {
  const material = source.clone();
  material.color.setHex(variant ? 0x643c2b : 0xb66c3d);
  material.roughness = .64;
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>',
      '#include <common>\n varying vec3 gripPosition;');
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n gripPosition = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      '#include <common>\n varying vec3 gripPosition;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float grain = 0.5 + 0.5 * sin(gripPosition.x * 315.0 - gripPosition.y * 113.0
        + 1.35 * sin(gripPosition.y * 39.0) + sin(gripPosition.x * 86.0 + gripPosition.y * 23.0));
      diffuseColor.rgb *= mix(0.67, 1.08, smoothstep(0.09, 0.72, grain));`);
  };
  return material;
}

export function makeSidearms(T, source) {
  const template = new T.Group();
  template.name = 'Western revolver';
  const hammer = new T.Group();
  hammer.name = 'Hammer';
  hammer.position.set(-.015, .170, 0);
  const cylinder = new T.Group();
  cylinder.name = 'Cylinder';
  cylinder.position.set(.112, .126, 0);
  const muzzle = new T.Object3D();
  muzzle.name = 'Muzzle';
  muzzle.position.set(.51, .164, 0);
  template.add(hammer, cylinder, muzzle);
  const groups = {frame:template, hammer, cylinder};
  source.traverse(mesh => {
    if (!mesh.isMesh) return;
    const material = mesh.material.name;
    const slices = material === 'steel' || material === 'gold'
      ? groupTriangles(T, mesh.geometry, material)
      : [[material === 'oak' ? 'cylinder' : 'frame', mesh.geometry.index.array]];
    for (const [name, indices] of slices) {
      const parent = groups[name];
      const copy = new T.Mesh(extractGeometry(T, mesh.geometry, indices), mesh.material);
      if (parent !== template) copy.position.copy(parent.position).negate();
      parent.add(copy);
    }
  });
  return [0, 1].map(i => {
    const gun = i ? template.clone() : template;
    gun.traverse(mesh => {
      if (mesh.isMesh && mesh.material.name === 'walnut') mesh.material = gripMaterial(mesh.material, i);
    });
    return {gun, hammer:gun.getObjectByName('Hammer'), cylinder:gun.getObjectByName('Cylinder'), muzzle:gun.getObjectByName('Muzzle')};
  });
}

export function westernStance(t, i, dir, fire, sm) {
  const pulse = (a, b, c, d) => sm(a, b, t) * (1 - sm(c, d, t));
  const rest = 1 - pulse(fire - .45, fire - .08, fire + .34, fire + 1.42);
  const held = 1 - sm(47, 60.1, t);
  const breathe = Math.sin(t * Math.PI * (.97 + i * .13) + i * 2.5);
  const shift = (pulse(14.76 + i * .55, 15.87 + i * .55, 18.91, 20.16)
    - .76 * pulse(37.97 + i * 1.02, 39.19 + i * 1.02, 43.07, 44.18)) * rest;
  const tension = pulse(47.4 + i * .27, 58.88, 61.34, fire - .045);
  const gust = pulse(14.47, 15.17, 15.46, 17.06) + .71 * pulse(38.75, 39.25, 39.68, 41.31)
    + .9 * pulse(47.33, 48.16, 48.44, 49.52) + .74 * pulse(58.96, 59.71, 60.04, 61.35);
  return {
    x:dir * (.041 * shift + .024 * tension),
    lean:-dir * (.039 * shift + .036 * tension + .007 * breathe * held * rest),
    breathe:.014 * breathe * held * rest,
    wind:gust * (.07 + .022 * Math.sin(t * 18.3 + i * .7)),
  };
}

export function sidearmMotion(t, i, lost, fire, sm) {
  const pulse = (a, b, c, d) => sm(a, b, t) * (1 - sm(c, d, t));
  const leather = leatherChecks[i], cock = cockChecks[i], late = lateChecks[i];
  const lift = .014 * pulse(leather, leather + .23, leather + .42, leather + .76)
    + .011 * pulse(cock, cock + .18, cock + .36, cock + .55)
    + .012 * pulse(late, late + .12, late + .18, late + .28);
  const stopped = lost ? sm(63.23, 63.28, t) : sm(fire, fire + .034, t);
  const cocked = .39 * sm(cock, cock + .17, t) + .61 * sm(cock + .17, cock + .37, t);
  const hammer = (.57 * cocked + .07 * pulse(late, late + .13, late + .18, late + .28)) * (1 - stopped);
  const cylinder = Math.PI / 4 * (.35 * sm(cock, cock + .19, t) + .65 * sm(cock + .19, cock + .39, t));
  const wait = lost ? pulse(61.17, 61.32, 61.39, 61.54) : 0;
  const kick = lost ? 0 : pulse(fire, fire + .028, fire + .042, fire + .25);
  const settle = lost ? 0 : pulse(fire + .15, fire + .245, fire + .28, fire + .41);
  return {hammer, cylinder, lift:lift + .027 * wait, roll:2.6 * lift - .075 * wait, kick, settle};
}
