import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {DADO_HEIGHTS, DADO_BREAKS as steps} from './auditorium-wall-finish.js';

const LEFT = -0.13;
const RIGHT = 17.63;
const FRONT = -0.16;
const REAR = 15.24;
const CEILING = 6.85;

// The existing side wall's dado follows the stepped auditorium floor.
// Row B to C rises by 40 units, subsequent rows by 16.
const DADO_BREAKS = [FRONT, ...steps, REAR];

export function addWallTrim(T, shell) {
  // Bake positions into each batch for the ship's world-space reflection.
  function boxes(name, color, dimensions) {
    const pieces = dimensions.map(([x,y,z,w,h,d]) =>
      new T.BoxGeometry(w,h,d).translate(x,y,z));
    const mesh = new T.Mesh(mergeGeometries(pieces), new T.MeshBasicMaterial({color}));
    for (const piece of pieces) piece.dispose();
    mesh.name = name;
    shell.add(mesh);
  }

  // Relieve the dado against the wall using a shallow backing and a narrow bronze edge.
  for (const [name, color, width, depth] of [
    ['Dado rail backing', 0x2f1919, 0.042, 0.030],
    ['Dado rail edge', 0x865052, 0.018, 0.014],
  ]) {
    const offset = name === 'Dado rail edge' ? 0.023 : 0.008;
    const parts = [];
    for (let i = 0; i < DADO_HEIGHTS.length; i++) {
      const start = DADO_BREAKS[i];
      const end = DADO_BREAKS[i + 1];
      const height = DADO_HEIGHTS[i];
      parts.push([RIGHT - offset, height, (start + end) / 2, depth, width, end - start + width]);
      if (i) {
        const below = DADO_HEIGHTS[i - 1];
        parts.push([RIGHT - offset, (height + below) / 2, start, depth, height - below, width]);
      }
    }
    parts.push([(LEFT + RIGHT) / 2, DADO_HEIGHTS.at(-1), REAR - offset, RIGHT - LEFT, width, depth]);
    boxes(name, color, parts);
  }

  // Stepped dark timber crown, tied into the existing auditorium walls at each end.
  for (const [name, color, height, width, depth] of [
    ['Crown fascia', 0x241617, 6.745, 0.21, 0.104],
    ['Crown lower bead', 0x33211f, 6.639, 0.044, 0.130],
    ['Crown upper fillet', 0x34231f, 6.824, 0.049, 0.182],
  ]) {
    boxes(name, color, [
      [RIGHT - depth / 2, height, (FRONT + REAR) / 2, depth, width, REAR - FRONT],
      [(LEFT + RIGHT - depth) / 2, height, REAR - depth / 2, RIGHT - LEFT - depth, width, depth],
    ]);
  }

  // Mirror the original room's three compact surrounds. The back pair
  // flank the picture axis, outside the beam and portrait sightlines.
  const speakers = [[3,405],[7.25,423],[11.9,447]];
  for (const [name, color, depth, width, height, offset] of [
    ['Walnut surround cases',0x1d1010,.22,.34,.408,.12],
    ['Surround grilles',0x0c090b,.012,.286,.327,.235],
  ]) {
    boxes(name, color, [
      ...speakers.map(([z,y])=>[RIGHT-offset,y/Math.sqrt(5400),z,depth,height,width]),
      ...[3.55,13.95].map(x=>[x,5.72,REAR-offset,width,height,depth]),
    ]);
  }

  // Bake the dark timber surrounds and shallow inset panels into one overhead
  // surface so the UFO sky variant can remove the whole ceiling in one step.
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#282222';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const margin = 24;
  const width = (canvas.width - 2 * margin) / 4;
  const length = (canvas.height - 2 * margin) / 3;
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 3; row++) {
      const x = margin + column * width + 2;
      const y = margin + row * length + 2;
      const w = width - 4;
      const h = length - 4;

      ctx.fillStyle = '#3e322e';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#292220';
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      ctx.fillStyle = '#4a3a33';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = '#252020';
      ctx.fillRect(x + 7, y + 7, w - 14, h - 14);

      const fabric = ctx.createLinearGradient(x + 8, y + 8, x + w - 8, y + h - 8);
      fabric.addColorStop(0, '#342c2b');
      fabric.addColorStop(0.55, '#3a3231');
      fabric.addColorStop(1, '#302929');
      ctx.fillStyle = fabric;
      ctx.fillRect(x + 9, y + 9, w - 18, h - 18);
    }
  }

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const ceiling = new T.Mesh(
    new T.PlaneGeometry(17.96, 15.65),
    new T.MeshBasicMaterial({ map }),
  );
  ceiling.name = 'Auditorium coffered ceiling';
  ceiling.position.set(8.75, CEILING, 7.55);
  ceiling.rotation.x = Math.PI / 2;
  shell.add(ceiling);
}
