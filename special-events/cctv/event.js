const assetBase = new URL('../../shared/', import.meta.url);
// The Witness. All coordinates are local to the auditorium, in metres.
import {rigWitness} from './cctv-motion.js';
import {createSeat} from './cctv-seat.js';
import {prepareAudio} from './cctv-audio.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {loadEventModel,primeEventTextures} from '../../shared/event-model.js';

const westExitStart=22.95;
const baseCuts=[[0,'01   AUDITORIUM'],[4,'04   ROW MONITOR'],[11,'09   SEATING'],
 [15.12,'05   SEATING'],[17.4,'06   AISLE'],[20.25,'01   CROSS AISLE'],
 [westExitStart,'03   WEST EXIT'],[24.94,'08   VESTIBULE'],[26.88,'02   ACCESS HALL'],[30,'07   REAR DOOR'],[33,'VIDEO LOSS'],[35,'01   AUDITORIUM']];

export function createEvent({T,root,win,marks,travel,world,signal}){
 const V=T.Vector3,sm=(a,b,x)=>T.MathUtils.smoothstep(x,a,b),unit=Math.sqrt(5400);
 const vec=([x,z,h])=>new V(x,h/unit,z);
 const doc=win.document,hud=doc.createElement('canvas');
 hud.width=1280;hud.height=720;
 hud.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
 const g=hud.getContext('2d'),snow=doc.createElement('canvas');snow.width=384;snow.height=216;
 const ng=snow.getContext('2d'),pixels=ng.createImageData(384,216);
 const stage=new T.Group(),ghost=new T.Group();
 stage.name='WitnessStage';stage.visible=false;stage.add(ghost);
 const patch=doc.createElement('canvas');patch.width=patch.height=128;
 const brush=patch.getContext('2d'),falloff=brush.createRadialGradient(64,64,2,64,64,64);
 falloff.addColorStop(0,'#000f');falloff.addColorStop(.45,'#0009');falloff.addColorStop(1,'#0000');
 brush.fillStyle=falloff;brush.fillRect(0,0,128,128);
 const shadowMap=new T.CanvasTexture(patch);
 function contact(w,h){
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.88}));
  o.rotation.x=-Math.PI/2;stage.add(o);return o
 }
 // The auditorium is open above the corridor in the original cutaway set.
 const blackout=new T.Mesh(new T.PlaneGeometry(14,12),new T.MeshBasicMaterial({color:0x060809,side:T.DoubleSide}));
 blackout.position.set(1.38,2.51,18.4);stage.add(blackout);
 // Continue the header above the door where the camera can see the cutaway.
 const header=new T.Mesh(new T.PlaneGeometry(9,5),blackout.material);
 header.position.set(1.45,4.63,15.4);stage.add(header);
 const seat=createSeat(T,root);
 let emptyX,rowZ;
 const dragShade=contact(1.16,1.25);
 const flat=new T.Quaternion(),orientation=new T.Quaternion(),palmAngle=new T.Quaternion().setFromEuler(new T.Euler(.22,0,.23));
 let palm,cuts,actor,origin,path,scare,audio,screen,filter,fixture,lit,pose,loading,writtenFilter,writtenLight,last=-1,serial=0,disposed=false;
 const exposure={value:1};
 const reveal={value:0};
 async function build(){
  const scene=await loadEventModel(new URL('./cctv/witness.glb',assetBase),signal,'The Witness');
  if(disposed||signal?.aborted){disposeOwned(scene);signal?.throwIfAborted();return}
  ghost.add(scene);
  const animate=rigWitness(T,scene);
  // The camera's IR catches the silhouette before the lunge exposes the face.
  const mats=new Map();
  scene.traverse(o=>{
   if(!o.isMesh)return;
   const src=o.material;
   if(!mats.has(src)){
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
    const face={value:Number(src.name==='Pitted bone mask'||src.name==='Socket lining')};
    mat.customProgramCacheKey=()=> 'witness-ir';
    mat.onBeforeCompile=shader=>{
     shader.uniforms.ir=exposure;
     shader.uniforms.reveal=reveal;
     shader.uniforms.face=face;
     shader.vertexShader='varying vec3 surface;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsurface=normalize(normalMatrix*normal);');
     shader.fragmentShader='varying vec3 surface; uniform float ir, reveal, face;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 n=normalize(surface); if(n.z<0.) n=-n;
      float light=max(0.,dot(n,normalize(vec3(-.51,.73,.5))));
      float rim=pow(1.-abs(n.z),3.);
      float silhouette=(.045+.62*rim)*(1.-face);
      diffuseColor.rgb*=ir*mix(silhouette,.24+1.13*light+.46*rim,reveal);
     `)
    };
    mats.set(src,mat)
   }
   o.material=mats.get(src)
  });
  disposeOwned(...mats.keys());
  palm=scene.getObjectByName('Hand_L');
  await primeEventTextures(world.renderer,signal,stage);
  if(disposed)return;
  await world.compileEvent(stage);
  if(disposed||signal?.aborted)return;
  pose=animate
 }
 function prepare(){return loading??=build()}
 async function begin(options){
  const run=++serial;
  actor=options.cast[0];origin=vec(actor.pos);scare=!!options.scare;
  path=route(options.paths[0].map(vec));
  // Prefer an actual vacancy. A sold-out row loses only the neighbouring
  // portrait on this feed. Never release a reservation or mutate the roster.
  rowZ=actor.seat.v;
  const row=world.flight.layout.rows.find(r=>r.row===actor.seat.row.name);
  const occupied=win.DD_AUD.figures().filter(f=>f.back&&Math.abs(f.pos[1]-origin.z)<.32);
  const available=x=>!occupied.some(f=>Math.abs(f.pos[0]-x)<.25);
  const candidates=row.seat_u_by_block[actor.seat.block].filter(x=>Math.abs(x-origin.x)>.1&&Math.abs(x-origin.x)<1);
  emptyX=candidates.sort((a,b)=>Number(available(b))-Number(available(a)))[0];
  if(emptyX==null)emptyX=Object.values(row.seat_u_by_block).flat().filter(x=>Math.abs(x-origin.x)>.1)
   .sort((a,b)=>Math.abs(a-origin.x)-Math.abs(b-origin.x))[0];
  cuts=baseCuts.map(([t,label])=>[t===17.4?path.times[2]:t===20.25?path.times[3]:t,label]);
  try{audio=prepareAudio(win,options,cuts,path.hits,signal)}catch(e){console.warn('CCTV audio',e)}
  await Promise.all([prepare(),audio?.ready]);
  if(disposed||signal?.aborted||run!==serial)return;
  screen=world.renderer.domElement;filter=writtenFilter=screen.style.filter;
  root.traverse(o=>{if(o.material?.name==='aud-2-sconce')fixture=o});
  lit=writtenLight=fixture?.visible;
  root.add(stage);
  seat.attach();
  marks.before(hud);
  last=-1;hud.style.opacity=0;hud.style.display='block';stage.visible=true;
  audio?.start()
 }
 function close(){
  ++serial;
  seat.dispose();
  if(screen&&screen.style.filter===writtenFilter)screen.style.filter=filter;
  if(fixture&&fixture.visible===writtenLight)fixture.visible=lit;
  stage.visible=ghost.visible=false;stage.removeFromParent();hud.remove();audio?.stop();
  audio=screen=actor=path=fixture=null
 }
 function dispose(){
  if(disposed)return;
  disposed=true;
  close();
  disposeOwned(stage);
  stage.clear();
  ghost.clear();
  hud.width=snow.width=0;
  palm=pose=loading=null;
 }
 // Traverse the supplied exit path. Its first point is the actual row floor,
 // below the seated portrait. Fix the cuts at the turns for either aisle.
 function route(points){
  const corner=points.findIndex(p=>p.x<2.5&&Math.abs(p.z-4.15)<.02);
  const cross=points.findIndex((p,i)=>i>=2&&Math.abs(p.z-4.15)<.02);
  const legs=[[origin,points[0]],points.slice(0,2),points.slice(1,cross+1),
   points.slice(cross,corner+1),points.slice(corner),[points.at(-1),new V(1.45,0,23.8)]];
  const dist=legs.map(nodes=>{
   let total=0;
   const lengths=nodes.map((p,i)=>total+=i?p.distanceTo(nodes[i-1]):0);
   return {nodes,lengths,total}
  });
  const times=[15,15.43,17.4,20.25,22.95,26.35,29.34];
  const right=points[1].x>9;
  // Short front and left routes spend less time crossing empty floor.
  if(!right)times[3]=21.42;
  if(points[1].z<4.15)times[2]=times[3]-1.16;
  function sample(t,lead=0){
   let i=0;
   while(i<5&&t>=times[i+1])i++;
   let u=T.MathUtils.clamp((t-times[i])/(times[i+1]-times[i]),0,1);
   if(i===0)u=1-(1-u)**3;
   else if(i===1)u=.46*sm(0,.29,u)+.54*sm(.35,1,u);
   else if(i===4)u=.39*sm(22.95,23.72,t)-.036*sm(23.88,24.5,t)+.31*sm(24.59,25.03,t)+.336*sm(25.03,26.35,t);
   else u=.6*u+.19*sm(0,.31,u)+.21*sm(.44,.92,u);
   let d=dist[i].total*u+lead;
   while(i<5&&d>dist[i].total)d-=dist[i++].total;
   const {nodes,lengths,total}=dist[i];
   for(let j=1;j<nodes.length;j++)if(d<=lengths[j])
    return nodes[j-1].clone().lerp(nodes[j],(d-lengths[j-1])/Math.max(.00001,lengths[j]-lengths[j-1]));
   return nodes.at(-1).clone().add(new V(0,0,d-total))
  }
  const hits=[];
  for(const step of legs[2].slice(1)){
   if(step.y===points[1].y)continue;
   let a=times[2],b=times[3];
   for(let k=0;k<13;k++){const m=(a+b)/2;if(sample(m).y>step.y+.012)a=m;else b=m}
   if(!hits.length||b-hits.at(-1)>.105)hits.push(b)
  }
  return {sample,hits,right,aisle:points[1],floor:points[0].y,times}
 }
 function feed(t){
  const [start,label]=cuts.filter(([at])=>t>=at).at(-1);
  const lost=t>=33&&t<35,noiseLevel=1-sm(.02,.35,t-(start||1.67));
  if(last!==Math.floor(t*18)){
   last=Math.floor(t*18);
   for(let i=0;i<pixels.data.length;i+=4){
    const c=Math.random()*255;pixels.data[i]=c*.84;pixels.data[i+1]=c;pixels.data[i+2]=c*.93;pixels.data[i+3]=255
   }
   ng.putImageData(pixels,0,0)
  }
  g.clearRect(0,0,1280,720);hud.style.opacity=sm(1.1,1.93,t)*(1-sm(35.45,36.78,t));
  if(lost){g.fillStyle='#020706';g.fillRect(0,0,1280,720)}
  const shade=g.createRadialGradient(640,360,160,640,360,735);
  shade.addColorStop(0,'#16362908');shade.addColorStop(.68,'#00090749');shade.addColorStop(1,'#000503ef');
  g.fillStyle=shade;g.fillRect(0,0,1280,720);
  const grain=lost?.29-.23*sm(33,34.5,t):Math.max(.052,noiseLevel*(start===0?1:.21));
  g.globalAlpha=start===westExitStart?grain*.42:grain;
  g.drawImage(snow,0,0,1280,720);g.globalAlpha=1;
  // The recorder scrubs through 2 h 56 min of the same locked shot.
  const speed=sm(4.28,4.55,t)*(1-sm(6.54,6.93,t));
  const skip=10560*sm(4.28,6.93,t);
  const seconds=Math.floor(11*60+8+t+skip);
  const stamp=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
   .map(n=>String(n).padStart(2,'0')).join(':');
  if(speed>0){
   const y=(t*720)%825-105;
   g.globalAlpha=.19*speed;g.drawImage(snow,0,y,1280,31);
   g.globalAlpha=.08*speed;g.drawImage(snow,0,y+35,1280,6);
   g.globalAlpha=1
  }
  g.fillStyle='#0002';for(let y=0;y<720;y+=4)g.fillRect(0,y,1280,1);
  g.font='21px Consolas, monospace';g.fillStyle='#e1efe8dd';g.shadowColor='#000';g.shadowBlur=4;
  g.fillText('REC    CAM '+label,65,52);
  g.fillText('DGG   /   SECURITY     NIGHT 02',43,679);
  g.fillText(stamp,1127,52);
  if(speed>0){
   g.fillText('FF',998,52);
   for(const x of [1036,1050,1064]){
    g.beginPath();g.moveTo(x,36);g.lineTo(x+12,44);g.lineTo(x,52);g.fill()
   }
  }
  g.fillText('IR   AUTO',1117,679);
  if(lost)g.fillText('NO SIGNAL',575,360);
  if(t%1<.68){g.fillStyle='#df5949';g.beginPath();g.arc(46,45,7,0,Math.PI*2);g.fill()}
  g.shadowBlur=0
 }
 function frame(t,s){
  const weight=sm(.82,1.85,t)*(1-sm(35.2,36.94,t));
  const outage=sm(.2,1.1,t)*(1-sm(1.58,2.31,t));
  const dark=sm(9.58,9.94,t)*(1-sm(10.08,10.95,t));
  const reverse=t>=30&&t<33;
  const cover=reverse&&!scare?sm(32.41,32.62,t):0;
  const lunge=reverse&&scare?sm(32.34,32.61,t):0;
  reveal.value=Math.min(1,1.8*lunge);
  if(fixture){
   if(fixture.visible!==writtenLight)lit=fixture.visible;
   fixture.visible=writtenLight=lit&&!(t>=9.68&&t<15.12);
  }
  const ir=1+weight*.29+.36*sm(4,4.3,t)*(1-sm(10.86,11,t))-outage*.85-dark*.71-cover*1.27;
  const fx='grayscale('+weight+') sepia('+weight*.34+') hue-rotate('+weight*85+
   'deg) brightness('+ir+') contrast('+(1+weight*.24)+')';
  if(screen.style.filter!==writtenFilter)filter=screen.style.filter;
  screen.style.filter=weight===0&&outage===0?filter:(filter&&filter!=='none'?filter+' ':'')+fx;
  writtenFilter=screen.style.filter;
  const across=new V();
  const camera=(focus,eye,fov)=>{
   across.set(eye.z-focus.z,0,focus.x-eye.x).normalize();
   travel(s,focus,eye,fov,weight,weight)
  };
  const {floor,aisle,times,right}=path;
  const p=path.sample(t),rowShot=t>=11&&t<15.12;
  const side=right?1:-1;
  const lens=new V(1.54,1.99,22.65);
  blackout.visible=reverse;header.visible=t>=24.94&&t<26.88;
  const chairShot=t>=4&&t<11;
  const toward=Math.sign(emptyX-origin.x);
  seat.frame(t,emptyX,floor,rowZ);
  if(chairShot){
   camera(new V(emptyX-.07*toward,floor+.65,rowZ-.095),
    new V(T.MathUtils.clamp(emptyX+toward*.88,.45,17.1),floor+1.63,rowZ-1.52),37)
  }else if(t>=26.88&&t<30){
   camera(new V(1.44,.82,19.85),new V(1.04,1.93,15.49),64)
  }else if(rowShot){
   const jolt=.044*Math.sin(t*51)*sm(15,15.06,t)*(1-sm(15.06,15.4,t));
   camera(new V(origin.x+.07*side,floor+1.19+jolt,origin.z+.08),
    new V(origin.x-.62*side,floor+2.04,origin.z-2.13),46)
  }else if(t>=15.12&&t<times[2]){
   const center=(origin.x+aisle.x)*.5;
   camera(new V(center,floor+.6,aisle.z),new V(center-.44*side,floor+3.38,Math.max(.42,aisle.z-2.75)),
    43+Math.abs(origin.x-aisle.x)*3)
  }else if(t>=times[2]&&t<times[3]){
   camera(new V(aisle.x,p.y+.73,p.z),new V(aisle.x+side*1.09,p.y+3.81,Math.min(14.9,p.z+(aisle.z<4.15?-1.76:2.94))),47)
  }else if(t>=times[3]&&t<westExitStart){
   const x=right?p.x:2.66;
   camera(new V(x,.97,4.15),new V(x,4.75,right?.48:1.13),right?43:47)
  }else if(t>=westExitStart&&t<26.88){
   // The guest enters at the foot of the near steps.
   if(t<24.94)camera(new V(1.74,0,6.37),new V(2.83,3.55,2.1),49);
   else camera(new V(1.45,1.08,14.56),new V(1.94,1.55,19.37),43)
  }else if(reverse){
   camera(new V(1.46,2.03,20.2),lens,43)
  }else camera(new V(9.3,1,6.3),new V(9.3,5,.45),83);
  s.door=Math.max(s.door||0,1.45*sm(25.02,25.91,t)*(1-sm(26.93,27.81,t)));
  const dragged=t>=15&&t<29.34;
  // Short catches on the row, stairs and threshold. No periodic bobbing.
  const catchAt=(at,len)=>sm(at,at+len*.26,t)*(1-sm(at+len*.26,at+len,t));
  const bump=path.hits.reduce((v,at)=>Math.max(v,catchAt(at,.15)),0);
  const catchUp=.067*bump+.055*catchAt(15.7,.33)+.045*catchAt(17.65,.23)
   +.075*catchAt(19.14,.37)+.038*catchAt(23.88,.22)+.065*catchAt(25.81,.38);
  const notice=sm(11.6,12.8,t)*(1-sm(14.6,15.25,t));
  const pull=sm(15,15.39,t);
  const struggle=sm(23.76,24.42,t)*(1-sm(24.58,24.82,t));
  const roll=-toward*.12*notice-side*pull*(.12+catchUp);
  const cs=Math.cos(roll),sn=Math.sin(roll);
  const face=t>=4&&t<29.34?s.sprites.find(o=>o.actorKey===actor.key&&o.face&&o.anchor):null;
  let rise=.09*notice,quad,cctvCorners;
  if(face){
   const [,,,x,y]=face.anchor;
   quad=face.quad.map(([a,b])=>{
    const dx=(a-x)*(1-.15*notice),dy=b-y;
    return [x+dx*cs-dy*sn,y+dx*sn+dy*cs]
   });
  }
  if(face&&dragged){
   const [,,,x,y]=face.anchor;
   const heading=path.sample(Math.max(t,15.43),.38).sub(p);heading.y=0;
   if(heading.lengthSq()<.00001)heading.set(0,0,1);
   heading.normalize();
   // Keep the lower edge on the floor. From the trailing cameras the
   // raised edge must recede from the lens or the face becomes a line.
   const angle=pull*(1.35-1.11*struggle-.17*bump-.18*sm(24.94,26,t));
   const away=new V(across.z,0,-across.x);
   const dragYaw=.72*heading.dot(across)*pull;
   const depth=away.multiplyScalar(Math.sqrt(1-dragYaw*dragYaw)).addScaledVector(across,-dragYaw);
   const width=new V(-depth.z,0,depth.x);
   rise=.09*notice+pull*(.012+catchUp)+.12*catchAt(15,.38);
   const px=unit*Math.SQRT1_2;
   const len=(y-face.quad[0][1])/px/(1+face.face.mt);
   cctvCorners=face.quad.map(([a,b])=>{
    const h=(y-b)/px,w=(a-x)/60;
    const v=p.clone().addScaledVector(width,w).addScaledVector(depth,(h-len*.48)*Math.sin(angle));
    v.y+=rise+h*Math.cos(angle)+pull*(Math.abs(w)*.04+w*.04*side);
    return v
   });
   dragShade.rotation.order='YXZ';
   dragShade.rotation.y=Math.atan2(heading.x,heading.z);
   dragShade.scale.y=1-.45*struggle;
  }
  // Nothing casts a second shadow or touches the guest before the reverse cut.
  ghost.visible=reverse;dragShade.visible=dragged;
  dragShade.position.copy(p);dragShade.position.y=(t<15.43?floor:p.y)+.016;
  if(reverse){
   ghost.position.set(1.42-.095*lunge,0,21.78+.105*lunge);
   ghost.rotation.y=.14;
   exposure.value=.034+.62*sm(30.18,31.58,t);
   const hand=root.localToWorld(lens.clone().add(new V(-.056,.123,-.195)));
   pose(t,scare,{lens:hand});
   if(!scare){
    // Present the palm flat to the camera. Keep fingers outside the near plane.
    palm.parent.getWorldQuaternion(flat).invert()
     .multiply(root.getWorldQuaternion(orientation)).multiply(palmAngle);
    palm.quaternion.slerp(flat,sm(31.99,32.51,t))
   }
  }
  if(t>=1.9&&t<35){
   s.sprites=s.sprites.flatMap(o=>{
    if(!o.anchor)return [o];
    if(t<4)return Math.abs(o.anchor[0]-emptyX)<.24&&Math.abs(o.anchor[1]-origin.z)<.34?[]:[o];
    if(t>=26.35&&o.actorKey!==actor.key)return [];
    const [u,v,h,x,y]=o.anchor;
    if(o.actorKey!==actor.key){
     if(Math.abs(u-emptyX)<.24&&Math.abs(v-origin.z)<.34)return [];
     if((rowShot||chairShot)&&v<origin.z-.35&&Math.abs(u-origin.x)<2.8)return [];
     const d=Math.hypot(u-origin.x,v-origin.z);
     const react=d<3.6?sm(15+d*.11,15.24+d*.11,t)*(1-.7*sm(15.6,16.84,t)):0;
     return [{...o,bright:(o.bright??1)*(chairShot?.19:rowShot?.22:.34),anchor:[u+Math.sign(u-origin.x)*.148*react,v+.04*react,h+7*react,x,y]}]
    }
    if(o!==face)return [];
    return [{...o,quad,cctvCorners,anchor:[p.x+.082*toward*notice,p.z,(p.y+rise)*unit,x,y],bright:(chairShot?.34:.89-.11*pull)*(1-sm(28.32,29.32,t)),clip:null}]
   })
  }
  feed(t)
 }
 return {duration:37,prepare,begin,frame,close,dispose,status:t=>t<2.31?'Acquiring feed':t<6.93?'Reviewing footage':t<11?'Empty seat':t<15?'Night watch':t<29.34?'Lost in the aisle':t<33?'Rear door':t<35?'Signal interrupted':'Feed restored'}
}
