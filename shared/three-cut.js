// Leave out the triangles a room's own camera can never see (perf, 21 Dec 2026).
// Each room camera pans and zooms along one fixed direction. Of the lobby's 5 million still, opaque triangles most lie
// behind something else from there and were still transformed, and often shaded, every frame. roxy3d/tools/room-cut.mjs
// finds the ones that can show and writes shared/room-cut.bin. Each mesh gets a second index over the same vertices. The
// full one comes back whenever the camera turns (flight, free camera). City view beyond 0.6 has a map of its own, made with the
// backdrop taken off and without triangles far below a pixel. Every mesh of a room must still match the file, or that
// room is drawn in full. At the centered wide shot a third index leaves out everything no pixel sample shows there. Rebuild
// roxy3d/tools/room-wide.mjs after room-cut.mjs. A missing or stale wide mask leaves the normal cut in place.
import * as T from 'three';

// Parts that open, move, fade or come and go. They neither get cut nor hide anything.
const LOOSE=/^(Cataclysm|Prop108|DoorL|DoorR|Screen$|Corridor trim|Marquee|Screen\d|WC|Stall|Curtains?|Projector|Poll|LivingWindows|Bus|Car|CafeLamp|RoomCamera|BlizzardRoad|Cloud shell|Corridor|CanopySnow|CanopyDrift|WinterCanopy|SillLamps|CanopyLenses|DoorTrim|Doors$|City |Snowfall)/;

// The triangles a view starts from: City view has taken the backdrop off (three-city.js).
export const indexOf=(o,room)=>{
  const g=o.userData.fullGeometry||o.geometry;
  return room==='city'&&g.userData.cityIndex||g.index;
};

export function candidates(root,room){
  const kind=room==='aud'?'THEATER':'LINKED_LOBBY';
  const list=[];
  const visit=o=>{
    if(!o.visible||o.isLight||LOOSE.test(o.name)||/-front$/.test(o.name))return;
    const m=o.material;
    if(o.isMesh&&!o.isInstancedMesh&&(o.userData.fullGeometry||o.geometry).index&&m.isShaderMaterial&&!m.transparent&&m.depthWrite&&m.defines?.[kind])list.push(o);
    o.children.forEach(visit);
  };
  root.children.forEach(visit);
  return list;
}

// The wide shot is one fixed picture, so its masks also cover what is not in the room cut: lamps without an index, the
// plow drifts, door leaves, see-through parts. Each is used only while its mesh stands exactly where the mask was made,
// and none of them hides anything else (perf, 23 Dec 2026).
const ROVING=/^(Cataclysm|Bus|Car|City |Snowfall|BlizzardRoad|Prop108 cart|RoomCamera|LivingWindows)/;
export function extras(root,known){
  const list=[];
  const visit=o=>{
    if(!o.visible||o.isLight||ROVING.test(o.name))return;
    const m=o.material,g=o.geometry;
    if(o.isMesh&&!known.has(o)&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!Array.isArray(m)&&!g.isInstancedBufferGeometry&&!g.groups.length&&
      !g.morphAttributes.position&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
      g.attributes.position?.array instanceof Float32Array&&g.attributes.position.itemSize===3&&cornersOf(g)>0&&
      Object.values(g.attributes).every(a=>(a.data||a).usage===T.StaticDrawUsage))list.push(o);
    o.children.forEach(visit);
  };
  root.children.forEach(visit);
  return list;
}
const cornersOf=g=>g.index?g.index.count:g.attributes.position.count;
export const cornerIds=g=>{
  if(g.index)return g.index.array;
  const n=g.attributes.position.count,ids=new Uint32Array(n);
  for(let i=0;i<n;i++)ids[i]=i;
  return ids;
};
export function placeOf(o,root){
  const path=[];
  for(let n=o;n&&n!==root;n=n.parent)path.push(n.name||n.type);
  return path.reverse().join('/')+'|'+o.material.name+'|'+cornersOf(o.userData.fullGeometry||o.geometry);
}

// Place in the model, finish, position and a sample of the triangles. Cheap enough to check on every load.
export function signature(o,root){
  const path=[];
  for(let n=o;n&&n!==root;n=n.parent)path.push(n.name||n.type);
  const {index,attributes:{position:p}}=o.userData.fullGeometry||o.geometry,ix=index.array;
  let h=2166136261;
  const mix=v=>{h=Math.imul(h^v,16777619);};
  mix(ix.length);mix(p.count);
  for(let i=0;i<ix.length;i+=1+(ix.length>>10)){
    const k=ix[i];
    mix(k);mix(Math.round(p.getX(k)*2048));mix(Math.round(p.getY(k)*2048));mix(Math.round(p.getZ(k)*2048));
  }
  for(const v of o.matrixWorld.elements)mix(Math.round(v*4096));
  return path.reverse().join('/')+'|'+o.material.name+'|'+(h>>>0).toString(36);
}

function indexed(full,array){
  const g=new T.BufferGeometry();
  for(const [name,a] of Object.entries(full.attributes))g.setAttribute(name,a);
  g.setIndex(new T.BufferAttribute(array,1));
  g.boundingBox=full.boundingBox;g.boundingSphere=full.boundingSphere;
  return g;
}

// Wide masks refer to the *cut* order. Check every index and position, including the transforms of linked
// drifts and the vertex code that moves them. UVs, normals etc. are shared unchanged and do not affect coverage.
function hash(values,h=2166136261){
  for(let i=0;i<values.length;i++)h=Math.imul(h^values[i],16777619);
  return h>>>0;
}
export function wideKey(o,cut,place=o.matrixWorld.elements){
  const p=cut.attributes.position;
  if(!(p.array instanceof Float32Array)||p.itemSize!==3)throw Error('position format');
  // (How a map is stored doesn't change what is covered: COMPACT_BAKES.)
  // Claw interleaves position and UV. Include its attribute layout as well as the entire underlying array.
  const text=JSON.stringify([p.data?.stride,p.offset,place,{...o.material.defines,COMPACT_BAKES:undefined},o.material.vertexShader,o.material.fragmentShader]);
  const h=hash(new Uint32Array(p.array.buffer,p.array.byteOffset,p.array.length),cut.index?hash(cut.index.array):2166136261);
  return hash(new TextEncoder().encode(text),h);
}

// Check the sample locations rather than guessing from the GPU name. One tiny white square per pixel
// should cover exactly one of four samples. Different pattern or no 4x HDR support: keep the ordinary cut.
export async function widePattern(renderer,points){
  const gl=renderer.getContext();
  if(!gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES).includes(4))return false;
  const xyz=[];
  for(const [i,[x,y]] of points.entries()){
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])
      xyz.push(i+x+u/128,y+v/128,0);
  }
  const target=new T.WebGLRenderTarget(4,1,{samples:4,depthBuffer:false});
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  const mat=new T.MeshBasicMaterial({toneMapped:false}),old=renderer.getRenderTarget();
  const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),px=new Uint8Array(16);
  try{
    renderer.setRenderTarget(target);renderer.setClearColor(0,1);renderer.clear();
    renderer.render(new T.Mesh(g,mat),new T.OrthographicCamera(0,4,1,0,-1,1));
    renderer.setRenderTarget(old);renderer.setClearColor(color,alpha);
    await renderer.readRenderTargetPixelsAsync(target,0,0,4,1,px);
    return [0,4,8,12].every(i=>Math.abs(px[i]-64)<=1);
  }finally{
    if(renderer.getRenderTarget()===target){renderer.setRenderTarget(old);renderer.setClearColor(color,alpha);}
    g.dispose();mat.dispose();target.dispose();
  }
}

// An optional second file, fetched only after the normal room cut. No extra work on the reveal path.
export function wideFile(renderer,url){
  let promise;
  const load=async()=>{
    const r=await fetch(url);
    if(!r.ok)throw Error('HTTP '+r.status);
    const data=await r.arrayBuffer(),checksum=new DataView(data).getUint32(0,true);
    const bytes=new Uint8Array(data,4);
    if(hash(bytes)!==checksum)throw Error('checksum');
    const end=bytes.indexOf(0);
    const head=JSON.parse(new TextDecoder().decode(bytes.subarray(0,end)));
    if(head.version!==2)throw Error('version '+head.version);
    if(!await widePattern(renderer,head.points))return null;
    return {head,bits:bytes.subarray(end+1)};
  };
  return ()=>promise??=load().catch(e=>{promise=null;throw e;});
}

// Orthographic, and at rest: at most 0.0013 px of zoom at the edge and 0.002 px of any other motion over the entire
// model (bounded by +/-64 world units). The masks allow 0.008 px, the card's rounding (1/512 px) included.
const vp=new T.Matrix4();
function centered(camera,view){
  const z=camera.projectionMatrix.elements[5]/view.scale;
  if(!(Math.abs(z-1)<=.000001))return false;
  const a=vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements,b=view.matrix;
  for(let i=0;i<2;i++){
    const error=Math.abs(a[i+12]-z*b[i+12])+64*(Math.abs(a[i]-z*b[i])+Math.abs(a[i+4]-z*b[i+4])+Math.abs(a[i+8]-z*b[i+8]));
    if(!(error*(i?view.h:view.w)<.004))return false;
  }
  return true;
}

let file=null;   // both rooms are in it
// hold: true while the room is taken apart (the cataclysm, a flight): its parts are compared with the file only when it is whole.
export function roomCut(root,room,url,lost,prime,wide,hold){
  const whole=async()=>{while(hold?.()&&!lost())await new Promise(r=>setTimeout(r,1000));};
  const swaps=[];
  let on=false,state='loading',mode=0,view=null,wideState=wide?'loading':'off';
  // Mode 1 is the resting room. Mode 2 is Blizzard and its fades: the drifts rise, so they stay whole and hide nothing.
  // A geometry of null: nothing of the mesh shows in the wide shot, it isn't drawn at all.
  const pick=s=>{
    if(!on)return s.full;
    const g=mode===1?s.wide:mode===2?s.storm:undefined;
    return g===undefined||s.rest&&!same(s.o.matrixWorld.elements,s.rest)||s.front&&fading?s.cut:g;
  };
  const same=(a,b)=>{for(let i=0;i<16;i++)if(a[i]!==b[i])return false;return true;};
  // Another part of the page may have given a mesh a geometry of its own since. Leave that alone.
  const put=s=>{
    const g=s.o.geometry,ours=g===s.full||g===s.cut||g===s.wide||g===s.storm,next=pick(s),gone=ours&&next===null;
    if(!!s.gone!==gone){s.gone=gone;s.o.layers.mask=gone?0:s.layers;}
    if(ours&&next)s.o.geometry=next;
  };
  const movers=[];
  let fading=false;
  async function loadWide(){
    // the canvas gets its real size with the first drawn frame
    while(!wide.sized()){await new Promise(r=>setTimeout(r,200));if(lost())return;}
    if(![1920,2560].includes(wide.canvas.width)||wide.canvas.height!==wide.canvas.width*9/16)return;
    const file=await wide.read();
    await whole();
    if(!file||lost())return;
    const {head,bits}=file,{width:w,height:h}=wide.canvas;
    const data=head[room][w];
    if(!data||data.h!==h)return;
    const byKey=new Map(swaps.map(s=>[s.key,s])),added=new Map(),ready=[];
    for(const o of extras(root,new Set(swaps.map(s=>s.o)))){
      const place=placeOf(o,root);
      added.set(place,added.has(place)?null:{o,full:o.geometry,cut:o.geometry,key:place});
    }
    let from=performance.now();
    for(const m of data.meshes){
      const s=m.extra?added.get(m.key):byKey.get(m.key);
      if(m.extra){
        // (a missing or changed extra is only drawn whole)
        if(!s||cornersOf(s.full)!==m.n*3||wideKey(s.o,s.full,m.rest)!==m.hash)continue;
        s.rest=m.rest;
        s.front=m.key.includes('Marquee/');
      }else if(!s||s.cut.index.count!==m.n*3||wideKey(s.o,s.cut)!==m.hash)throw Error('stale mask '+m.key);
      const ix=cornerIds(s.cut),take=(at,keep)=>{
        if(at<0)return undefined;
        if(!keep)return null;
        const out=new ix.constructor(keep*3);
        let n=0;
        for(let t=0;t<m.n;t++){
          const k=at+t;
          if(bits[k>>3]>>(k&7)&1){out[n++]=ix[3*t];out[n++]=ix[3*t+1];out[n++]=ix[3*t+2];}
        }
        if(n!==out.length)throw Error('invalid mask '+m.key);
        return indexed(s.full,out);
      };
      ready.push([s,take(m.at,m.keep),take(m.at2,m.keep2)]);
      if(performance.now()-from>3){
        await new Promise(r=>requestAnimationFrame(r));
        if(lost())return;
        from=performance.now();
      }
    }
    await prime(ready.flatMap(([s,...g])=>g.filter(Boolean).map(x=>[s.o,x])),60000);
    if(lost())return;
    for(const [s,g,storm] of ready){
      s.wide=g;s.storm=storm;s.layers=s.o.layers.mask;s.gone=false;
      // (the flight's corridor trim and City view's backdrop ask for the whole mesh by this name)
      if(s.rest){s.o.userData.fullGeometry=s.full;movers.push(s);swaps.push(s);}
    }
    view=data;
  }
  async function load(){
    file??=fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer();});
    const data=await file,size=new DataView(data).getUint32(0,true);
    const {version,[room]:meshes}=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size))),bits=new Uint8Array(data,4+size);
    if(version!==2)throw Error('version '+version);
    await whole();
    root.updateMatrixWorld(true);
    const list=candidates(root,room),byKey=new Map(meshes.map(m=>[m.key,m]));
    const pairs=list.map(o=>[o,byKey.get(signature(o,root)),o.userData.fullGeometry||o.geometry]);
    const strange=pairs.filter(([o,m])=>!m||m.n*3!==indexOf(o,room).count);
    if(strange.length||list.length!==meshes.length)
      throw Error(`${strange.length} of ${list.length} meshes differ from the file (${meshes.length}), run roxy3d/tools/room-cut.mjs`);
    // One mesh a frame, uploaded in a 1x1 draw (prime), so neither the loop nor the first switch shows.
    for(const [o,m,full] of pairs){
      if(m.keep===m.n)continue;
      const ix=indexOf(o,room).array,Type=ix.constructor,keep=new Type(m.keep*3);
      let n=0;
      for(let t=0;t<m.n;t++){
        const at=m.at+t;
        if(bits[at>>3]>>(at&7)&1){keep[n++]=ix[3*t];keep[n++]=ix[3*t+1];keep[n++]=ix[3*t+2];}
      }
      const cut=indexed(full,keep);
      await prime([[o,cut]]);
      if(lost())return;
      o.userData.fullGeometry=full;
      swaps.push({o,full,cut,key:m.key});
      if(on&&o.geometry===full)o.geometry=cut;
    }
    state='ready';
    // (the cataclysm may begin while the list is being checked: the parts it moves don't match then. Once the room is whole, again)
    const tryWide=async()=>{for(let n=0;;n++)try{return await loadWide();}catch(e){if(n>4||!hold?.())throw e;}};
    if(wide)tryWide().catch(e=>console.warn('[three-cut] '+room+' wide off:',e.message))
      .finally(()=>{wideState=view?'ready':'off';});
  }
  load().catch(error=>{state=wideState='off';file=null;console.warn('[three-cut] '+room+' drawn in full:',error.message);});
  const set=(value,camera,blizzard=0)=>{
    const next=value&&camera&&view&&wide.canvas.width===view.w&&wide.canvas.height===view.h&&centered(camera,view)
      ?blizzard>0?2:1:0;
    if(value===on&&mode===next)return;
    on=value;mode=next;
    for(const s of swaps)put(s);
  };
  // After the frame's movements: a door leaf that has left its place is drawn whole from this very frame on, and so is the
  // street marquee while it fades (it is drawn on its own then, with nothing in front of it).
  const settle=fade=>{fading=fade;if(mode)for(const s of movers)put(s);};
  return {set,settle,get state(){return state;},get wideState(){return wideState;},get mode(){return mode;},get on(){return on;},swaps};
}

// Orthographic and looking exactly along the room camera (panned or zoomed at most).
export function along(camera,reference){
  if(camera.projectionMatrix.elements[15]!==1)return false;
  const a=camera.matrixWorld.elements,b=reference.elements;
  for(let i=0;i<11;i++)if(Math.abs(a[i]-b[i])>1e-5)return false;
  return true;
}
