import {DADO_HEIGHTS} from '../../shared/auditorium-wall-finish.js';

export function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const heightUnit = 1 / Math.sqrt(5400);
const rowAt = z => z < 4.4 ? 0 : Math.min(7,Math.max(1,Math.round((z-5.9)/1.4)+1));
const rowMark = row => row === 0 ? 2.9 : 4.5+1.4*row;
const rowBase = row => (row === 0 ? 24 : 48+16*row)*heightUnit;

export const treadHeight = z => (.3265986 + (z < 5.2 ? 0 : (40 + 16*Math.floor((z-5.2)/1.4))*heightUnit));
export const handrailX = [2.92,14.62];
export const handrailHeight = z => 1.7963 + (z-5.9)*(z<5.9 ? .37471 : .14307);

// The baked auditorium has no normals. Copy its actual surface triangles,
// with position only, and let the frost shader derive the normal from them.
// The overlay uses its own vertex/index buffers and never touches a room material.
function surfaceMesh(T, source, toRoom, accept, role) {
  const {position} = source.geometry.attributes;
  const index = source.geometry.index;
  const pairs = new Float32Array(position.count*2);
  const vertices = new Float32Array(position.count*3);
  const slots = new Uint32Array(position.count);
  const faces = new Uint32Array(index?.count ?? position.count);
  const center = new T.Vector3(), point = new T.Vector3();
  const local = new Float32Array(position.count*3);
  for (let i=0; i<position.count; i++) {
    point.fromBufferAttribute(position,i).applyMatrix4(toRoom).toArray(local,3*i);
  }
  let vertexCount = 0, faceCount = 0;
  function copyVertex(i) {
    if (slots[i]) return slots[i]-1;
    point.fromArray(local,3*i).toArray(vertices,3*vertexCount);
    pairs[2*vertexCount] = role;
    pairs[2*vertexCount+1] = role < 2 ? point.y-rowBase(rowAt(point.z)) : 0;
    slots[i] = ++vertexCount;
    return vertexCount-1;
  }
  for (let i=0; i<faces.length; i+=3) {
    const a = index ? index.getX(i) : i;
    const b = index ? index.getX(i+1) : i+1;
    const c = index ? index.getX(i+2) : i+2;
    center.fromArray(local,3*a).add(point.fromArray(local,3*b)).add(point.fromArray(local,3*c)).multiplyScalar(1/3);
    if (!accept(center)) continue;
    faces[faceCount++] = copyVertex(a);
    faces[faceCount++] = copyVertex(b);
    faces[faceCount++] = copyVertex(c);
  }
  if (!faceCount) return;
  const skin = new T.BufferGeometry();
  skin.setAttribute('position', new T.BufferAttribute(vertices.slice(0,3*vertexCount),3));
  skin.setAttribute('surface', new T.BufferAttribute(pairs.slice(0,2*vertexCount),2));
  const Type = vertexCount <= 65535 ? Uint16Array : Uint32Array;
  skin.setIndex(new T.BufferAttribute(Type.from(faces.subarray(0,faceCount)),1));
  return skin;
}

export async function addFrostSurfaces(T, group, root, shell, material, signal) {
  root.updateWorldMatrix(true,true);
  shell.updateWorldMatrix(true,true);
  const fromWorld = root.matrixWorld.clone().invert();
  const toRoom = new T.Matrix4();
  const identity = new T.Matrix4();
  const surfaces = [];
  function copy(source, treeFromWorld, accept, role) {
    const matrix = toRoom.multiplyMatrices(treeFromWorld,source.matrixWorld).clone();
    surfaces.push(() => {
      const geometry = surfaceMesh(T,source,matrix,accept,role);
      if (!geometry) return;
      const mesh = new T.Mesh(geometry,material);
      mesh.renderOrder = 1;
      group.add(mesh);
    });
  }
  root.getObjectByName('Seats')?.traverse(source => {
    if (!source.isMesh) return;
    const velvet = source.material.name.endsWith('-velvet');
    copy(source,fromWorld,({y,z}) => {
      const row = rowAt(z);
      const height = y-rowBase(row);
      return velvet ? height>.51 : height>.487 && Math.abs(z-rowMark(row))<.31;
    },velvet ? 0 : 1);
  });
  root.getObjectByName('Static')?.traverse(source => {
    if (!source.isMesh) return;
    const tag = source.material.name.split('-').at(-1);
    if (tag === 'carpet') copy(source,fromWorld,({y,z}) => y>.29 && z>.66 && z<14.95,2);
    if (tag !== 'solid') return;
    copy(source,fromWorld,({x,y,z}) => {
      if (z<.66 || z>15) return false;
      const nearWall = x<.23 || x>17.3 || z>14.66;
      return nearWall && (Math.abs(y-DADO_HEIGHTS[rowAt(z)])<.12 || y>6.49);
    },3);
    copy(source,fromWorld,({x,y,z}) => z>4.49 && z<14.31
      && Math.abs(y-handrailHeight(z))<.043
      && handrailX.some(line => Math.abs(x-line)<.025),4);
  });
  for (const source of shell.children) {
    if (/^(Dado rail|Crown )/.test(source.name)) copy(source,identity,() => true,3);
  }
  for (const add of surfaces) {
    await new Promise(resolve => setTimeout(resolve,0));
    signal.throwIfAborted();
    add();
  }
}

// Periodic dendrites with asymmetric secondary branches. Soft shoulders and
// opaque cores share a channel so distant frost survives the mip chain.
export function crystalGrain(T) {
  const size = 256, mask = size-1, random = seeded(649304);
  const pixels = new Uint8Array(size*size*4);
  const coarse = Uint8Array.from({length:32*32},() => random()*255);
  const blend = (a,b,t) => a+(b-a)*t;
  for (let y=0; y<size; y++) {
    for (let x=0; x<size; x++) {
      const i = (x+y*size)*4, gx = x>>3, gy = y>>3;
      const dx = (x&7)/8, dy = (y&7)/8;
      const a = blend(coarse[gy*32+gx],coarse[gy*32+((gx+1)&31)],dx);
      const b = blend(coarse[((gy+1)&31)*32+gx],coarse[((gy+1)&31)*32+((gx+1)&31)],dx);
      pixels[i+1] = blend(a,b,dy);
      pixels[i+2] = 55+random()*200;
      pixels[i+3] = 64+random()*191;
    }
  }
  function scratch(x,y,angle,length,width,ink) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    for (let along=0; along<length; along+=.7) {
      const body = width*(1-.7*along/length);
      const u = x+along*dx, v = y+along*dy;
      for (let j=-2; j<=2; j++) {
        for (let k=-2; k<=2; k++) {
          const a = Math.floor(u)+j, b = Math.floor(v)+k;
          const edge = Math.max(0,1-Math.hypot(a-u,b-v)/(body+1.2));
          const i = ((a&mask)+(b&mask)*size)*4;
          pixels[i] = Math.max(pixels[i],ink*edge);
        }
      }
    }
  }
  for (let i=0; i<158; i++) {
    const x = random()*size, y = random()*size;
    const angle = random()*Math.PI*2, scale = i<65 ? 12+random()*29 : 2+random()*14;
    const sprays = 1+Math.floor(3*random());
    for (let a=0; a<sprays; a++) {
      const arm = angle+a*(.54+1.35*random());
      const length = scale*(.42+.67*random());
      scratch(x,y,arm,length,.5+.8*random(),155+100*random());
      for (let u=.2; u<.91; u+=.13+.16*random()) {
        const tx = x+u*length*Math.cos(arm), ty = y+u*length*Math.sin(arm);
        for (const side of [-1,1]) {
          if (random()<.16) continue;
          const twig = arm+side*(.66+.54*random());
          const reach = length*(1.06-u)*(.21+.24*random());
          scratch(tx,ty,twig,reach,.48,133+122*random());
          scratch(tx+.44*reach*Math.cos(twig),ty+.44*reach*Math.sin(twig),arm-side*.22,reach*.41,.29,165);
        }
      }
    }
  }
  const grain = new T.DataTexture(pixels,size,size);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.needsUpdate = true;
  return grain;
}
