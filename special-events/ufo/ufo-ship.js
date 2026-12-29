const assetBase = new URL('../../shared/', import.meta.url);
import { loadEventModel } from '../../shared/event-model.js';
import { disposeOwned } from '../../shared/event-dispose.js';

export async function loadShip(T, ship, signal) {
 const modelURL = new URL('./ufo.glb', assetBase);
 const scene = await loadEventModel(modelURL, signal, 'the Alien Abduction saucer');
 if (signal?.aborted) {
  disposeOwned(scene);
  signal.throwIfAborted();
 }
 ship.add(scene);
 const baked = new Map();
 const iris = [];

 scene.traverse(object => {
  if (!object.isMesh) return;
  const source = object.material;
  if (!baked.has(source)) {
   // The auditorium is baked. Use the Blender mesh's vertex lighting and brush
   // color map so the detail remains visible without adding scene lights.
   baked.set(source, new T.MeshBasicMaterial({
    name: source.name,
    color: source.color,
    map: source.map,
    vertexColors: object.geometry.hasAttribute('color')
   }));
   source.dispose();
  }
  object.material = baked.get(source);
  const index = /^Iris_(\d\d)$/.exec(object.name);
  if (index) {
   const angle = Number(index[1]) * Math.PI / 4;
   iris.push({ blade: object, x: Math.cos(angle), z: -Math.sin(angle) });
  }
 });
 const materials = [...baked.values()];
 const teal = materials.find(m => m.name === 'Running lamps');
 const amber = materials.find(m => m.name === 'Amber markers');
 const emitter = materials.find(m => m.name === 'Emitter power');
 if (iris.length !== 8 || !teal || !amber || !emitter) {
  throw new Error('Alien Abduction saucer is missing its iris or lamps');
 }
 // One soft sprite at the throat and a single batch of glints in the recessed belt.
 const glow = new T.Texture(new OffscreenCanvas(96,96));
 const brush = glow.image.getContext('2d');
 const fade = brush.createRadialGradient(48,48,0,48,48,48);
 for(const [r,a] of [[0,1],[.14,.62],[.45,.18],[1,0]])fade.addColorStop(r,'rgba(255,255,255,'+a+')');
 brush.fillStyle=fade;brush.fillRect(0,0,96,96);glow.needsUpdate=true;
 const blend = {map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending};
 const throat = new T.Sprite(new T.SpriteMaterial({...blend,color:0x67ffdd}));
 throat.position.y=-.5;
 throat.scale.set(1.28,.80,1);
 ship.add(throat);
 const lights=[],colors=[];
 for(let i=0;i<24;i++){
  const angle=i*Math.PI/12+.14;
  lights.push(1.451*Math.cos(angle),-.097,-1.451*Math.sin(angle));
  colors.push(...(i%8===0?[1,.42,.09]:[.14,.86,1]));
 }
 const belt=new T.BufferGeometry();
 belt.setAttribute('position',new T.Float32BufferAttribute(lights,3));
 belt.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const glints=new T.Points(belt,new T.PointsMaterial({...blend,size:.35,vertexColors:true}));
 ship.add(glints);
 const tealColor = new T.Color(0x79eee2);
 const amberColor = new T.Color(0xffb366);
 const emitterColor = new T.Color(0x87ffde);
 return (t, open, power) => {
  throat.material.opacity = .067 + .49*open*power;
  glints.material.opacity = .56 + .19*power;
  const out = .277 * open;
  for (const { blade, x, z } of iris) {
   blade.position.set(x * out, 0, z * out);
   blade.rotation.y = -.21 * open;
  }
  teal.color.copy(tealColor).multiplyScalar(1.91 + .61 * power + .075 * Math.sin(t * 3.2));
  amber.color.copy(amberColor).multiplyScalar(1.58 + .45 * power + .05 * Math.sin(t * 2.2));
  emitter.color.copy(emitterColor).multiplyScalar(.61 + 3.3 * power);
 };
}
