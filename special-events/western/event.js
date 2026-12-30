const assetBase = new URL('../../shared/', import.meta.url);
import {camera} from './western-camera.js';
import {makeHolster} from './western-holster.js';
import {cockChecks,lateChecks,leatherChecks,makeSidearms,saluteAt,sidearmMotion,westernStance} from './western-performance.js';
import {createNeutralShell} from '../../shared/auditorium-neutral-shell.js';
import {frontRowMask} from './western-row.js';
import {prepareBudget} from './prepare-budget.js';
import {createWesternEnvironment,shadowSlope} from './western-environment.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {loadEventModel,primeEventTextures} from '../../shared/event-model.js';
import {emoteFramesSoon,registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';

function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
}
function sunset(T){
 const g=canvas(3072,1024),sky=g.createLinearGradient(0,0,0,1024);
 for(const [y,c] of [[0,'#343043'],[.54,'#aa5741'],[.78,'#fa994a'],[.93,'#ffda88'],[1,'#ed7737']])sky.addColorStop(y,c);
 g.fillStyle=sky;g.fillRect(0,0,3072,1024);
 const halo=g.createRadialGradient(1615,819,48,1615,819,290);
 halo.addColorStop(0,'#fffbd6');halo.addColorStop(.02,'#ffdb89da');halo.addColorStop(1,'#ff955000');
 g.fillStyle=halo;g.fillRect(1200,400,830,624);
 for(let i=0;i<3;i++){
  g.fillStyle=['#bf6040','#8b4232','#542932'][i];g.beginPath();g.moveTo(0,1024);
  for(let x=0;x<=3072;x+=3){
   const u=x+i*351;
   const mesa=Math.min(1,Math.max(0,(Math.sin(.018*u)+.44*Math.sin(.039*u)-.76)*8));
   g.lineTo(x,907+i*44-32*Math.sin(.012*u)-16*Math.sin(.048*u)-mesa*(91-i*27)-Math.random()*5);
  }
  g.lineTo(3072,1024);g.fill();
 }
 const texture=new T.CanvasTexture(g.canvas);texture.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(18,6),new T.MeshBasicMaterial({map:texture}));
 m.position.set(9.3,3.41,1.025);
 // Extend the edge of the painted horizon past the two oblique lenses.
 for(const sign of [-1,1]){
  const wing=new T.Mesh(new T.PlaneGeometry(4.4,6),m.material);
  const uv=wing.geometry.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setX(j,sign<0?.049+.245*(1-uv.getX(j)):.951-.245*uv.getX(j));
  wing.rotation.y=-sign*Math.PI/2;
  wing.position.set(sign*8.12,0,2.2);
  m.add(wing);
 }
 return m;
}
function soft(T){
 const g=canvas(128,128),a=g.createRadialGradient(64,64,0,64,64,64);
 a.addColorStop(0,'white');a.addColorStop(.56,'#ffffff77');a.addColorStop(1,'#fff0');
 g.fillStyle=a;g.fillRect(0,0,128,128);return new T.CanvasTexture(g.canvas);
}
async function landscape(T,ground,signal){
 // Project the actual cemetery silhouettes onto the sand once, in local space.
 const sand=document.createElement('canvas');sand.width=4096;sand.height=1152;
 const g=sand.getContext('2d',{willReadFrequently:true}),yieldIfBusy=prepareBudget(signal);
 g.fillStyle='#fff';g.fillRect(0,0,4096,1152);
 const meshes=[];
 ground.traverse(m=>{if(m.isMesh)meshes.push(m)});
 g.fillStyle='#a693a2';
 for(const m of meshes){
  if(m.material.name==='earth')continue;
  const p=m.geometry.attributes.position,id=m.geometry.index.array;
  for(let start=0;start<id.length;start+=1536){
   const pause=yieldIfBusy();if(pause)await pause;
   const end=Math.min(start+1536,id.length);
   for(let k=start;k<end;k+=3){
    if(p.getY(id[k])<.434&&p.getY(id[k+1])<.434&&p.getY(id[k+2])<.434)continue;
    g.beginPath();
    for(let j=0;j<3;j++){
     const n=id[k+j],h=p.getY(n)-.43,x=(p.getX(n)+h*shadowSlope.x-.04)*4096/17.42,y=(p.getZ(n)+h*shadowSlope.z-.34)*1152/4.84;
     if(j)g.lineTo(x,y);else g.moveTo(x,y);
    }
    g.closePath();g.fill();
   }
  }
 }
 // Read and finish only a few rows at a time to keep canvas work interruptible.
 for(let y=0;y<1152;y+=8){
  const pause=yieldIfBusy();if(pause)await pause;
  const pixels=g.getImageData(0,y,4096,8),d=pixels.data,offset=y*4096*4;
  for(let k=0;k<d.length;k+=4){
   const i=offset+k,f=.75+.25*Math.random()+.046*Math.sin(i*.0008+Math.sin(i*.000032)*2);
   d[k]*=f;d[k+1]*=f;d[k+2]*=f;
  }
  g.putImageData(pixels,0,y);
 }
 signal.throwIfAborted();
 const tex=new T.CanvasTexture(g.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 for(const m of meshes){
  if(m.material.name!=='earth')continue;
  const p=m.geometry.attributes.position,uv=[];
  for(let i=0;i<p.count;i++)uv.push((p.getX(i)-.04)/17.42,(5.18-p.getZ(i))/4.84);
  m.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));m.material.map=tex;
 }
}

function portrait(T,win,job) {
  const {frames,w,h}=job;
  const canvas=win.document.createElement('canvas'),ctx=canvas.getContext('2d');
  const sourceSize=Math.ceil(Math.max(frames[0].sw,frames[0].sh));
  const size=canvas.width=canvas.height=Math.min(1024,Math.max(256,sourceSize));
  const scale=size/Math.max(w,h);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const guest=new T.Group();
  const card=new T.Mesh(new T.PlaneGeometry(1.6,1.6),new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.015,side:T.DoubleSide}));
  card.position.y=.8;
  guest.add(card);
  let total=0,last=-1;
  const ends=frames.map(f=>total+=f.ms||100),intro=job.intro||0,loop=total-intro;
  function update(t){
    let ms=t*1000;
    if(job.plays&&ms>=intro+loop*job.plays)ms=total;
    else if(!job.seek&&!job.once&&ms>=intro&&loop>0)ms=intro+(ms-intro+(job.offset||0))%loop;
    let i=job.seek?Math.floor(ms/(job.tick||16)):ends.findIndex(end=>ms<end);
    if(i<0)i=frames.length-1;
    if(last===i)return;
    last=i;
    const f=job.seek?job.seek(ms):frames[i];
    ctx.clearRect(0,0,size,size);
    ctx.save();ctx.translate((size-w*scale)/2,size-h*scale);ctx.scale(scale,scale);
    if(f.tf?.startsWith('matrix(')){
      const [x,y]=job.origin;
      ctx.translate(x,y);ctx.transform(...f.tf.slice(7,-1).split(',').map(Number));ctx.translate(-x,-y);
    }
    ctx.globalAlpha=f.op??1;
    if(f.hue)ctx.filter=f.hue;
    ctx.drawImage(f.src,f.sx,f.sy,f.sw,f.sh,0,0,w,h);
    const nw=f.src.naturalWidth||f.src.width;
    if(f.repeat&&f.sx+f.sw>nw+.001)ctx.drawImage(f.src,f.sx-nw,f.sy,f.sw,f.sh,0,0,w,h);
    ctx.restore();texture.needsUpdate=true;
  }
  update(0);
  return {guest,update,texture,detailStep:1.65/Math.max(96,Math.min(size,sourceSize))};
}

const fire=62,duration=75,victoryAt=67.35,floor=.43;
const gunFall={release:62.87,contact:63.24,bounce:63.44,settle:63.61};
const hatFall={release:64.18,contact:64.82,bounce:65.06,settle:65.24};
const bodyFall={start:65.56,contact:66.4,bounce:66.64,settle:66.92};
const heightAt=(t,i)=>.431+.012*Math.sin(t*2+i)*Math.sin(t*.7);
const victoryTitle=winner=>winner===0?'PEPE WINS':'YEE WINS';

function bounce(t,start,end,height){
 const u=Math.max(0,Math.min(1,(t-start)/(end-start)));
 return 4*height*u*(1-u);
}

function supportVertices(T,prop){
 const points=[],p=new T.Vector3(),local=new T.Matrix4(),instance=new T.Matrix4();
 prop.updateWorldMatrix(true,true);
 const inverse=prop.matrixWorld.clone().invert();
 prop.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const position=mesh.geometry.attributes.position;
  local.multiplyMatrices(inverse,mesh.matrixWorld);
  const count=mesh.isInstancedMesh?mesh.count:1;
  for(let i=0;i<count;i++){
   if(mesh.isInstancedMesh){
    mesh.getMatrixAt(i,instance);
    instance.premultiply(local);
   }
   const matrix=mesh.isInstancedMesh?instance:local;
   for(let j=0;j<position.count;j++){
    p.fromBufferAttribute(position,j).applyMatrix4(matrix);
    points.push(p.x,p.y,p.z);
   }
  }
 });
 return Float32Array.from(points);
}

function makeVictoryTitle(winner,nick){
 const g=canvas(684,240);
 g.translate(342,120);
 const outline=new Path2D('M -324 -76 L -287 -103 H 287 L 324 -76 V 76 L 287 103 H -287 L -324 76 Z');
 const inset=new Path2D('M -309 -69 L -281 -89 H 281 L 309 -69 V 69 L 281 89 H -281 L -309 69 Z');
 g.save();g.translate(0,8);g.fillStyle='#160b08d9';g.fill(outline);g.restore();
 const wood=g.createLinearGradient(0,-103,0,103);
 wood.addColorStop(0,winner===0?'#51452b':'#753821');
 wood.addColorStop(.5,winner===0?'#342e1e':'#4b2419');
 wood.addColorStop(1,'#21120d');
 g.fillStyle=wood;g.fill(outline);
 g.lineWidth=5;g.strokeStyle='#bf8d4d';g.stroke(outline);
 g.lineWidth=2;g.strokeStyle='#e5b779';g.stroke(inset);
 g.save();g.clip(inset);g.fillStyle='#fbe1a5';g.globalAlpha=.07;
 for(let i=0;i<780;i++){
  const x=(i*139.237)%648-324,y=(i*71.771)%206-103;
  g.fillRect(x,y,2+(i%6),1);
 }
 g.restore();
 const brass=g.createLinearGradient(0,-60,0,42);
 brass.addColorStop(0,'#fff0bc');brass.addColorStop(.42,'#ffdd8b');brass.addColorStop(1,'#ce914b');
 g.font='900 84px Georgia, serif';g.textAlign='center';
 g.fillStyle='#190f0a';g.fillText(victoryTitle(winner),0,14,535);
 g.fillStyle=brass;g.fillText(victoryTitle(winner),0,8,535);
 g.fillStyle='#fff1ce';g.font='bold 48px Georgia, serif';g.fillText(nick,0,65,492);
 for(const sign of [-1,1]){
  g.strokeStyle='#bf8d4d';g.beginPath();g.moveTo(sign*258,49);g.lineTo(sign*288,49);g.stroke();
  g.fillStyle=brass;g.beginPath();
  for(let tip=0;tip<12;tip++){
   const theta=tip*Math.PI/6-Math.PI/2,r=tip%2?5:13;
   g.lineTo(sign*281+r*Math.cos(theta),-12+r*Math.sin(theta));
  }
  g.fill();
 }
 return g.canvas;
}

function drawVictoryTitle(g,title,winner,t,sm){
 const x=winner===0?1466:454,y=355,age=t-victoryAt;
 const enter=sm(-.14,0,age),rebound=sm(0,.09,age)-sm(.09,.31,age);
 const scale=1+.095*(1-enter)-.036*rebound;
 g.save();g.translate(x,y-74*(1-enter)+8*rebound);g.scale(scale,scale);
 g.globalAlpha=enter;
 g.drawImage(title,-342,-120);
 if(age>=0&&age<.64){
  g.fillStyle='#ffd595';g.globalAlpha=.55*(1-sm(.04,.64,age));
  for(let i=0;i<16;i++){
   const angle=i*2.4;
   const dx=Math.cos(angle)*(313+age*(62+i*7));
   const dy=Math.sin(angle)*(100+age*(53+i*3))+28*age*age;
   g.fillRect(dx,dy,2+i%4,1+i%2);
  }
 }
 g.restore();
}

export function createEvent(options){
 let run;
 const instance=()=>run??=makeRun(options);
 function dispose(){run?.dispose();run=null}
 return {
  duration,
  prepare(){return instance().prepare()},
  begin(selection){return instance().begin(selection)},
  frame(t,s){run.frame(t,s)},
  status(t){return run?.status(t)??'Ready'},
  close(){run?.close();if(!options.signal)dispose()},
  dispose
 };
}
function makeRun({T,root,win,marks,travel,world,signal:ownerSignal}){
 const fallback=ownerSignal?null:new AbortController();
 const signal=ownerSignal??fallback.signal;
 const V=T.Vector3,stage=new T.Group(),g=canvas(1920,1080),map=soft(T);
 g.canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 const sm=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
 const environment=createWesternEnvironment(T,stage,floor,map);
 const shotOrigin=new V(),liveMuzzle=new V(),groundUp=new V(),hipAnchor=new V(),inverseRotation=new T.Quaternion();
 const hatAnchor=new V(),saluteOrigin=new V();
 let actors,cast,winner,mask,audio,home,music,victoryGraphic,playFoley,model,shell,preparing;
 let saluteSmoke;
 let disposed=false,active=false;
 const ref=root.getObjectByName('RoomCamera');
 function originalCamera(){
  ref.matrix.copy(home.matrix);ref.matrixWorldNeedsUpdate=true;
  ref.projectionMatrix.copy(home.projection);ref.projectionMatrixInverse.copy(home.inverse);
  ref.near=home.near;ref.far=home.far;
 }
 async function build(){
  const western=await loadEventModel(new URL('./western.glb',assetBase),signal,'Western Showdown');
  if(signal.aborted){disposeOwned(western);signal.throwIfAborted()}
  model=western;
  const shrub=await loadEventModel(new URL('./tumbleweed.glb',import.meta.url),signal,'Desert thistle');
  if(signal.aborted){disposeOwned(shrub);signal.throwIfAborted()}
  environment.weed.add(shrub);
  const lining=await createNeutralShell(T,signal);
  if(signal.aborted){disposeOwned(lining);signal.throwIfAborted()}
  shell=lining;
  shell.name='Western Showdown · cinema lining';
  const ground=model.getObjectByName('BurialGround');
  await landscape(T,ground,signal);
  signal.throwIfAborted();
  stage.add(ground,sunset(T));
  const rowMask=await frontRowMask(T,root,signal);
  if(signal.aborted){rowMask.dispose();signal.throwIfAborted()}
  mask=rowMask;
  const sidearm=model.getObjectByName('Sidearm'),gunVertices=supportVertices(T,sidearm);
  actors=makeSidearms(T,sidearm).map((arm,i)=>{
   const {gun}=arm,hat=model.getObjectByName('Hat'+i);
   const shadow=new T.Mesh(new T.PlaneGeometry(1.4,.68),new T.MeshBasicMaterial({map,color:0x351311,transparent:true,opacity:.87,depthWrite:false}));
   shadow.rotation.x=-Math.PI/2;
   const holster=makeHolster(T);
   stage.add(hat,gun,shadow,holster);
   return {...arm,hat,shadow,holster,x:i?10.66:7.94,dir:i?-1:1,
    hatSupport:{vertices:supportVertices(T,hat)},gunSupport:{vertices:gunVertices},
    holsterSupport:{vertices:supportVertices(T,holster)},
   };
  });
  saluteSmoke=Array.from({length:4},()=>{
   const sprite=new T.Sprite(new T.SpriteMaterial({map,color:0xebd6c1,transparent:true,depthWrite:false,opacity:0}));
   sprite.visible=false;stage.add(sprite);return sprite;
  });
  await primeEventTextures(world.renderer,signal,stage,shell);
  signal.throwIfAborted();
  await Promise.all([world.compileEvent(stage),world.compileEvent(shell)]);
  signal.throwIfAborted();
 }
 function prepare(){return preparing??=build()}
 async function begin(o){
  active=true;
  cast=o.cast;winner=o.winner===1?1:0;
  victoryGraphic=makeVictoryTitle(winner,cast[winner].nick);
  let cueReady;
  if(o.music!==false){
   music=registerScore(ownerSignal,new Audio(new URL('./western-cue.mp4',assetBase).href));
   music.preload='auto';music.volume=.64;
   cueReady=waitForMedia(music,signal,'Western music unavailable',3500).catch(error=>{
    if(!signal.aborted&&active)console.warn(error.message);
   });
   music.load();
  }
  const [,jobs]=await Promise.all([prepare(),Promise.all(cast.map(w=>emoteFramesSoon(win,w.emName,signal)))]);
  if(signal.aborted||!active)return;
  if(jobs.some(j=>!j?.frames?.length))throw Error('Western portrait unavailable');
  const portraits=new T.Group();
  stage.add(portraits);
  actors.forEach((a,i)=>{
   const job=jobs[i],f=a.face=portrait(T,win,job),facing=win.SB.emoteFacing?.(cast[i].emName);
   portraits.add(f.guest);
   const name=cast[i].emName;
   const cowboy=job.w/job.h>2.9&&(name==='PARDNER'||name==='YEEHAW');
   // These two animated sprites already wear hats. Their heads occupy
   // only 40% of their sheet cells, with action in the remaining space.
   a.hat.visible=!cowboy;
   const size=cowboy?1.86:Math.min(.91,.83*Math.max(1,job.w/job.h));
   a.h=size*job.h/Math.max(job.w,job.h);a.w=size*job.w/Math.max(job.w,job.h);
   a.size=size;
   f.guest.scale.setScalar(size/1.6);
   if(facing===(i?'right':'left'))f.guest.scale.x*=-1;
   const card=f.guest.children[0];
   if(cowboy){
    const headCenter=name==='PARDNER'?.33:.745;
    card.geometry.translate((.5-headCenter)*1.6,0,0);
    a.w=.40*size;
   }
   card.material.depthWrite=true;card.material.alphaTest=.12;
   environment.addPortrait(a,portraits);
  });
  await primeEventTextures(world.renderer,signal,portraits);
  signal.throwIfAborted();
  await Promise.all([world.compileEvent(portraits),cueReady]);
  if(signal.aborted||!active)return;
  home={matrix:ref.matrix.clone(),projection:ref.projectionMatrix.clone(),inverse:ref.projectionMatrixInverse.clone(),near:ref.near,far:ref.far};
  stage.visible=false;root.add(stage,shell);marks.append(g.canvas);
  if(music?.readyState>=2)music.play().catch(e=>{if(active)console.warn('Western music unavailable',e)});
  if(o.sound)try{audio=new AudioContext();audio.resume().catch(()=>{});playFoley=foley(audio,actors[1-winner].hat.visible)}catch(e){console.warn(e)}
 }
 function close(){
  active=false;
  releaseMedia(music);music=null;
  if(shell){shell.visible=false;shell.removeFromParent()}
  stage.removeFromParent();
  mask?.(false);g.canvas.remove();g.clearRect(0,0,1920,1080);
  audio?.close().catch(()=>{});audio=null;playFoley=victoryGraphic=null;
 }
 function dispose(){
  if(disposed)return;
  disposed=true;
  fallback?.abort();
  close();
  mask?.dispose();
  disposeOwned(stage,shell,model);
  stage.clear();
  g.canvas.width=0;
  actors=cast=home=mask=model=shell=preparing=saluteSmoke=null;
 }

 function bottomOffset(prop,support,settled=false){
  if(settled&&support.rest!==undefined)return support.rest;
  groundUp.set(0,1,0).applyQuaternion(inverseRotation.copy(prop.quaternion).invert()).multiply(prop.scale);
  const {x,y,z}=groundUp,points=support.vertices;
  let min=Infinity;
  for(let i=0;i<points.length;i+=3)min=Math.min(min,points[i]*x+points[i+1]*y+points[i+2]*z);
  if(settled)support.rest=-min;
  return -min;
 }

 function throwProp(prop,support,t,beat,dx,dz,turn,rest,hop){
  // Start at the pose at release, even when a frame skips across that beat.
  const x=prop.position.x,z=prop.position.z;
  const air=support.air??=Math.max(0,prop.position.y-floor-bottomOffset(prop,support));
  const flight=T.MathUtils.clamp((t-beat.release)/(beat.contact-beat.release),0,1);
  const slide=sm(beat.contact,beat.settle,t),travel=flight+.23*slide;
  prop.rotation.x+=turn[0]*flight+rest[0]*slide;
  prop.rotation.y+=turn[1]*flight+rest[1]*slide;
  prop.rotation.z+=turn[2]*flight+rest[2]*slide;
  const lift=bounce(t,beat.contact,beat.bounce,hop)+bounce(t,beat.bounce,beat.settle,hop*.24);
  prop.position.set(x+dx*travel,floor+.006+bottomOffset(prop,support,t>=beat.settle)+air*(1-flight*flight)+lift,z+dz*travel);
 }

 function bodyPose(t,dir){
  const jolt=sm(fire,fire+.064,t)*(1-sm(fire+.085,fire+.31,t));
  const stunned=sm(fire+.05,fire+.28,t)*(1-sm(65,65.5,t));
  const sway=sm(65.04,65.22,t)*(1-sm(bodyFall.start,65.81,t))*Math.sin((t-65.04)*12);
  const fall=sm(bodyFall.start,bodyFall.contact,t)**1.5;
  const hop=bounce(t,bodyFall.contact,bodyFall.bounce,.055)+bounce(t,bodyFall.bounce,bodyFall.settle,.012);
  return {
   x:-dir*(.064*jolt+.045*stunned+.059*sway+.29*fall),
   z:-.058*jolt-.14*fall,
   tilt:-.22*jolt-.092*stunned-.08*sway-fall*(Math.PI/2-.075)+hop*2.35,
   lean:dir*(.16*jolt+.112*stunned+.19*sway+.81*fall-hop*.54),
   hop,
  };
 }

 function frame(t,s){
  const ease=(a,b)=>sm(a,b,t),pulse=(a,b,c,d)=>ease(a,b)*(1-ease(c,d));
  // Both scene changes happen in the opaque hold of the iris, even at low FPS.
  const active=t>=2.7&&t<71.6,shot=t-fire,kick=pulse(fire,fire+.028,fire+.042,fire+.25);
  // The continuous cue ducks under the shot and fades with the closing iris.
  playFoley?.(t);
  mask(active);stage.visible=shell.visible=active;
  const level=pulse(.12,2.43,72.12,74.72);
  if(active){
   s.sprites=s.sprites.filter(o=>!cast.some(w=>w.key===o.actorKey)&&!(o.anchor&&o.anchor[1]<4.75));
  }
  const center=9.3,z=2.77;
  const drawReach=.018,drawDepth=.11;
  for(const [i,a] of actors.entries()){
   const {dir,x,h,w,size,gun,hat,shadow,face,hammer,cylinder}=a;
   const lost=i!==winner;
   const stance=westernStance(t,i,dir,fire,sm);
   const action=sidearmMotion(t,i,lost,fire,sm);
   const delay=lost?.093:0;
   const extract=ease(61.54+delay,61.80+delay);
   const draw=ease(61.77+delay,61.98+delay);
   const clear=extract*(1-draw);
   const salute=lost?0:pulse(67.15,68.04,69.14,70.03);
   const nod=lost?0:pulse(68.23,68.48,68.56,68.94);
   const height=heightAt(t,i);
   face.update(t);
   // Anchor the brim to the visible crown, including transparent frame padding.
   if(a.lastFace!==face){
    a.lastFace=face;
    const image=face.texture.image,ctx=image.getContext('2d'),n=image.width;
    const alpha=ctx.getImageData(Math.floor(n*.26),0,Math.floor(n*.48),n).data;
    let k=3;while(k<alpha.length&&alpha[k]<100)k+=4;
    a.crown=k<alpha.length?size*(1-Math.floor(k/4/Math.floor(n*.48))/n):h;
   }
   const pose=lost&&shot>=0?bodyPose(t,dir):null;
   const guest=face.guest;
   guest.position.set(x+stance.x+dir*.019*salute,height,z);
   guest.rotation.set(.058*nod,0,stance.lean-dir*.022*salute);
   guest.scale.y=size/1.6*(1+(pose?0:stance.breathe));
   if(pose){
    const {tilt,lean,hop}=pose;
    const support=Math.abs(Math.cos(tilt)*Math.sin(lean))*w/2;
    guest.position.set(x+pose.x,Math.max(height,floor+.004+support)+hop,z+pose.z);
    guest.rotation.set(tilt,0,lean);
   }
   // Keep the distant card legible in the opposing low angles.
   const yaw=t>=19&&t<29&&i===(t<24?1:0)?dir*.59:0;
   guest.rotation.y=yaw;
   const spread=lost?ease(bodyFall.start,bodyFall.contact):0;
   shadow.position.set(guest.position.x+.09-dir*.23*spread,.44,guest.position.z+.045-.21*spread);
   shadow.scale.set(1+.13*spread,1+.45*spread,1);
   hat.scale.setScalar(Math.min(1.15,Math.max(.72,w*1.22)));
   hatAnchor.set(0,(a.crown-.009)*(1+stance.breathe),0).applyQuaternion(guest.quaternion);
   hat.position.copy(guest.position).add(hatAnchor);
   hat.rotation.set(-.085+.09*ease(47,56)+.58*stance.wind+.12*nod,
    dir*.17+yaw+.38*stance.wind,
    -dir*(.07+.105*pulse(51,55,61.58,62.1))+stance.wind+(pose?0:.89*stance.lean));
   if(pose&&hat.visible){
    const hatTime=Math.min(t,hatFall.release);
    const hatPose=hatTime===t?pose:bodyPose(hatTime,dir);
    const slip=sm(63.92,hatFall.release,hatTime);
    const crown=a.crown-.009;
    const crownX=-Math.sin(hatPose.lean)*crown;
    const crownY=Math.cos(hatPose.lean)*crown;
    const feet=Math.max(heightAt(hatTime,i),floor+.004+Math.abs(Math.cos(hatPose.tilt)*Math.sin(hatPose.lean))*w/2);
    hat.position.set(x+hatPose.x+crownX-dir*.12*slip,
     feet+Math.cos(hatPose.tilt)*crownY-.022*slip,z+hatPose.z+Math.sin(hatPose.tilt)*crownY+.035*slip);
    hat.rotation.x+=hatPose.tilt+.13*slip;
    hat.rotation.z+=hatPose.lean+dir*.34*slip;
    if(t>=hatFall.release)throwProp(hat,a.hatSupport,t,hatFall,-dir*.62,.19,
     [.67,-dir*.56,dir*5.39],[-.72,dir*.20,dir*.48],.105);
   }
   const scale=(.50+.39*h)*(hat.visible?1:.89);
   const drawLift=Math.min(.06,.085*h);
   gun.scale.set(dir*scale,scale,scale);
   const holster=a.holster;
   holster.scale.copy(gun.scale);
   if(a.heldHolsterBottom===undefined){
    holster.rotation.set(0,0,-dir*.83);
    a.heldHolsterBottom=bottomOffset(holster,a.holsterSupport);
   }
   const baseHipX=x+dir*(w*.5+.015);
   const hipHeight=Math.max(a.heldHolsterBottom+.022,Math.min(.37*scale-.025,h*.31));
   const hipX=baseHipX+(pose?0:guest.position.x-x);
   const hipY=height+hipHeight;
   const hipZ=z+.105;
   holster.position.set(hipX,hipY,hipZ);
   holster.rotation.z=-dir*.83+.29*stance.lean;
   gun.position.copy(holster.position);
   gun.position.x+=dir*(drawReach*draw+.045*clear-.069*action.kick+.014*action.settle);
   gun.position.y+=drawLift*draw+.33*clear+action.lift;
   // Roll the grip along the holster lip so the hammer clears the eyes.
   gun.position.x+=dir*.28*scale*salute*salute;
   gun.position.y-=.062*scale*salute;
   gun.position.z+=drawDepth*ease(61.78+delay,61.93+delay);
   holster.rotation.x=0;
   if(!lost){
    shotOrigin.copy(a.muzzle.position).multiply(gun.scale);
    shotOrigin.x+=baseHipX+dir*drawReach;
    shotOrigin.y+=heightAt(fire,i)+hipHeight+drawLift;
    shotOrigin.z+=hipZ+drawDepth;
   }
   // The far opponent turns as one unit. Rotate the grip out of the
   // camera-to-eyes sightline, with the leather and brim following it.
   for(const prop of [gun,holster]){
    const pivotX=pose?x:guest.position.x;
    const dx=prop.position.x-pivotX,dz=prop.position.z-z;
    prop.position.x=pivotX+dx*Math.cos(yaw)+dz*Math.sin(yaw);
    prop.position.z=z+dz*Math.cos(yaw)-dx*Math.sin(yaw);
    prop.rotation.y=yaw;
   }
   gun.rotation.x=0;
   gun.rotation.z=holster.rotation.z*(1-draw)+dir*(.46*action.kick-.063*action.settle+salute*1.06+action.roll);
   hammer.rotation.z=action.hammer;
   cylinder.rotation.x=action.cylinder;
   if(pose){
    hipAnchor.set(hipX-x,hipY-height,hipZ-z).applyQuaternion(guest.quaternion);
    holster.position.copy(guest.position).add(hipAnchor);
    holster.quaternion.premultiply(guest.quaternion);
    holster.position.y=Math.max(holster.position.y,floor+.004+bottomOffset(holster,a.holsterSupport,t>=bodyFall.settle));
    const gunTime=Math.min(t,gunFall.release);
    const held=gunTime===t?pose:bodyPose(gunTime,dir);
    const dip=sm(62.58,gunFall.release,gunTime);
    const jerk=sm(fire,fire+.063,gunTime)*(1-sm(fire+.084,fire+.31,gunTime));
    gun.position.x+=held.x-dir*.012*dip;
    gun.position.y+=heightAt(gunTime,i)-height+.067*jerk-.047*dip;
    gun.position.z+=held.z+.034*dip;
    gun.rotation.z+=dir*(.34*jerk-.22*dip);
    if(t>=gunFall.release)throwProp(gun,a.gunSupport,t,gunFall,dir*.41,.23,
     [1.18,dir*.15,-dir*.52],[Math.PI/2-1.18,-dir*.15,dir*.53],.083);
   }
   if(!lost){
    liveMuzzle.copy(a.muzzle.position).multiply(gun.scale).applyQuaternion(gun.quaternion).add(gun.position);
    if(t>=saluteAt&&t<saluteAt+1.53)saluteOrigin.copy(liveMuzzle);
   }
  }
  saluteSmoke.forEach((sprite,i)=>{
   const age=t-saluteAt-i*.079;
   sprite.visible=age>=0&&age<1.23;
   if(!sprite.visible)return;
   sprite.position.copy(saluteOrigin);
   sprite.position.x+=actors[winner].dir*age*(.13+.028*i);
   sprite.position.y+=age*(.19+.014*i);
   sprite.position.z-=.014*i;
   sprite.scale.set(.047+.24*age,.052+.27*age,1);
   sprite.material.opacity=.22*sm(0,.12,age)*(1-sm(.12,1.23,age));
  });
  const flash=active?environment.frame(t,{
   fire,shotOrigin,liveMuzzle,actors,winner,gunContact:gunFall.contact,hatContact:hatFall.contact,bodyContact:bodyFall.contact,
  }):0;

  // The outgoing iris closes on the winner, then reveals the saved view.
  if(active){
   const {eye,aim,fov}=camera(T,t,actors,winner,kick);
   travel(s,aim,eye,fov,1,1);
  }
  else if(t<2.7&&level>0)travel(s,new V(center,.85,z),new V(center,1.75,4),48,0,.51*level);
  else originalCamera();
  g.clearRect(0,0,1920,1080);g.globalAlpha=level;
  const shade=g.createRadialGradient(960,540,360,960,540,1150);
  shade.addColorStop(0,'#54241400');shade.addColorStop(1,'#1e0903b0');g.fillStyle=shade;g.fillRect(0,0,1920,1080);
  g.fillStyle='#0f0906';g.fillRect(0,0,1920,87);g.fillRect(0,993,1920,87);
  // Match the first level two-shot. Keep nicknames in the lower matte.
  if(t>13&&t<17.5){
   g.save();
   g.globalAlpha=pulse(13,13.25,17.25,17.5);
   g.textAlign='center';g.textBaseline='middle';
   g.fillStyle='#ffdf9c';g.font='bold 48px Georgia, serif';
   g.fillText(cast[0].nick,460,1037,780);
   g.fillText(cast[1].nick,1460,1037,780);
   g.fillStyle='#c69052';g.font='bold 30px Georgia, serif';
   g.fillText('VS',960,1037);
   g.restore();
  }
  if(active&&t>=victoryAt-.14)drawVictoryTitle(g,victoryGraphic,winner,t,sm);
  const shutter=pulse(1.86,2.43,2.99,3.44)+pulse(71.02,71.47,71.88,72.96);
  if(shutter>0){
   g.globalAlpha=1;g.fillStyle='#0f0906';g.beginPath();g.rect(0,0,1920,1080);
   g.moveTo(960+1110*(1-shutter),540);g.arc(960,540,1110*(1-shutter),0,Math.PI*2,true);g.fill('evenodd');
  }
  if(flash>0){g.globalAlpha=.11*flash;g.fillStyle='#ffde92';g.fillRect(0,87,1920,906)}
 }
 return {prepare,begin,frame,close,dispose,duration,status:t=>t<4?'Taking positions':t<fire?'The standoff':t<victoryAt?'The draw':t<71.6?victoryTitle(winner):'Returning to the auditorium'};
}

function foley(ctx,dropHat){
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
 const data=noise.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 function burst(time,f,duration,gain,attack=.004){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
  src.buffer=noise;filter.frequency.value=f;
  env.gain.setValueAtTime(0,time);env.gain.linearRampToValueAtTime(gain,time+attack);
  env.gain.exponentialRampToValueAtTime(.0001,time+duration);
  src.connect(filter).connect(env).connect(ctx.destination);src.start(time,Math.random()*.24);src.stop(time+duration)
 }
 // Two seconds each, one starting every second: equal-power fades, so the bed holds one level instead of pumping.
 const swell=Float32Array.from({length:65},(_,i)=>Math.sin(Math.PI*i/64));
 function wind(time,f,gain){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
  src.buffer=noise;src.loop=true;filter.frequency.value=f;
  env.gain.setValueAtTime(0,time);env.gain.setValueCurveAtTime(swell.map(v=>v*gain),time,2);
  src.connect(filter).connect(env).connect(ctx.destination);src.start(time,Math.random()*2);src.stop(time+2)
 }
 for(let i=0;i<55;i++)wind(3+i,530+195*Math.cos(i),.36);
 for(const t of [20.84,27.11]){burst(t,4500,.086,.18);burst(t+.08,1880,.08,.15)}

 for(let i=0;i<6;i++)wind(66+i,580,.36);

 function victory(time){
  // Dry wood strike, brass rattle, and a short low thump under the title.
  burst(time,1450,.13,.24,.002);
  burst(time+.014,3700,.105,.17,.002);
  burst(time+.071,2350,.093,.075,.003);
  const thump=ctx.createOscillator(),env=ctx.createGain();
  thump.frequency.setValueAtTime(107,time);
  thump.frequency.exponentialRampToValueAtTime(41,time+.13);
  env.gain.setValueAtTime(.0001,time);
  env.gain.exponentialRampToValueAtTime(.24,time+.007);
  env.gain.exponentialRampToValueAtTime(.0001,time+.27);
  thump.connect(env).connect(ctx.destination);
  thump.start(time);thump.stop(time+.27);
 }
 function leather(time){
  burst(time,1170,.124,.085,.022);
  burst(time+.038,2470,.10,.058,.010);
 }
 function latch(time){
  burst(time,4160,.063,.118,.002);
  burst(time+.012,1610,.082,.092,.003);
 }
 const cues=[
  ...leatherChecks.map(time=>[time+.082,leather]),
  ...cockChecks.flatMap(time=>[[time+.15,time=>burst(time,3190,.068,.085,.002)],[time+.318,latch]]),
  ...lateChecks.map(time=>[time+.075,leather]),
  [61.63,leather],
  [61.83,time=>burst(time,2780,.124,.105,.009)],
  [fire,time=>{
   burst(time,5900,.16,.57);burst(time+.01,345,.79,1.25);
   burst(time+.2,960,.63,.17);burst(time+.47,520,1.03,.12);
  }],
  [gunFall.contact,time=>{
   burst(time,2550,.12,.24,.002);burst(time+.018,5280,.13,.18,.002);
   burst(time+.047,860,.16,.105,.004);
  }],
  [gunFall.bounce,time=>burst(time,3820,.092,.13,.002)],
  [gunFall.settle,time=>burst(time,2330,.08,.05,.002)],
  ...(dropHat?[
   [hatFall.contact,time=>burst(time,975,.22,.19,.006)],
   [hatFall.bounce,time=>burst(time,750,.14,.075,.006)],
  ]:[]),
  [bodyFall.contact,time=>{
   burst(time,510,.54,.46);burst(time+.035,1200,.24,.16,.025);
  }],
  [bodyFall.bounce,time=>burst(time,475,.22,.093,.008)],
  [victoryAt,victory],
  [saluteAt,time=>burst(time,2020,.116,.067,.012)],
 ].sort((a,b)=>a[0]-b[0]);
 let next=0;
 return t=>{
  while(next<cues.length&&t+.055>=cues[next][0]){
   const [at,play]=cues[next++];
   if(t<at+.22)play(ctx.currentTime+Math.max(.004,at-t));
  }
 };
}
