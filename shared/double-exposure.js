import {eventManager,registry} from './event-manager.js';
import {silence} from './agents-sound.js';
import * as T from 'three';
export function installAgents(world,hall){
 const {api,win}=hall,root=world.audRoot.getObjectByName('audRoot'),ref=root.getObjectByName('RoomCamera');
 const old=api.read,doc=win.document;
 const overlay=doc.createElement('div');
 overlay.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:99999;display:none;background:radial-gradient(ellipse at 50% 50%,#fffef3,#d0eaff 60%,#719abe)';
 doc.querySelector('#stage').append(overlay);
 const marks=overlay.cloneNode(false);marks.style.background='none';marks.style.display='block';overlay.before(marks);
 const questionAnimations=new Set();
 function puzzled(){
  const occupied=[];
  for(const f of win.DD_AUD.figures().filter(f=>f.back&&f.seen&&!f.asleep).sort((a,b)=>a.pos[0]-b.pos[0])){
   const [x,z,y]=f.pos;
   const p=new V(x,y/Math.sqrt(5400)+1.04,z).applyMatrix4(root.matrixWorld).project(world.camera);
   const left=(1+p.x)*960,top=(1-p.y)*540;
   if(occupied.some(([a,b])=>Math.hypot(left-a,top-b)<163)||top<100||top>970)continue;
   const j=occupied.push([left,top]),el=doc.createElement('div');
   el.textContent=j%3?'?':'??';
   el.style.cssText='position:absolute;left:'+left+'px;top:'+top+'px;font:900 43px/60px Arial;color:#171429;padding:0 17px;border-radius:36px 36px 36px 7px;border:4px solid #141222;background:'+(j%2?'#ffe398':'#abfaff')+';box-shadow:0 5px 12px #000a;opacity:0';
   marks.append(el);
   const animation=el.animate([{opacity:0,transform:'translate(-30%,-50%) scale(.5)'},{opacity:1,transform:'translate(-30%,-100%)',offset:.16},{opacity:1,transform:'translate(-30%,-108%)',offset:.78},{opacity:0,transform:'translate(-30%,-125%)'}],{duration:1580,delay:j*42});
   questionAnimations.add(animation);
   animation.onfinish=()=>{questionAnimations.delete(animation);el.remove()};
   if(j>=11)break
  }
 }
 const css=doc.createElement('style');
 css.textContent='html.agents:not(.dementors-dolly) #cam,html.agents:not(.dementors-dolly) #bubbles{visibility:hidden!important}'+
  'html.dementors-dolly #cam,html.dementors-dolly #bubbles{opacity:var(--dementors-house-overlay,1)}';
 doc.head.append(css);
 const pageStyle=doc.documentElement.style;
 let houseOpacity;
 function houseOverlay(value){
  const opacity=value.toFixed(3);
  if(opacity===houseOpacity)return;
  pageStyle.setProperty('--dementors-house-overlay',opacity);
  houseOpacity=opacity;
 }

 const cam=new T.PerspectiveCamera(44,16/9,.06,150),V=T.Vector3,pi=Math.PI;
 const sm=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
 let home,feature,kissing;
 const manager=eventManager({T,root,win,marks,travel,world,puzzled,overlay,ref},begin,finish);
 Object.defineProperty(world.scene.userData,'labPlaying',{configurable:true,get:()=>manager.busy});
 function begin(o,gentle,onReact,valid,sound=true,music=false,miner=null,couple=null,special=null){
  const check=()=>{
   if(hall.room()!=='aud'||world.flight.direction||!valid())throw Error('Guest or camera has changed.');
  };
  check();
  home={m:ref.matrix.clone(),p:ref.projectionMatrix.clone(),i:ref.projectionMatrixInverse.clone(),auto:ref.matrixAutoUpdate,near:ref.near,far:ref.far};
  o.castFlags=new Map((special?.cast||[]).map(actor=>[actor,actor.labCast]));
  o.begun=true;
  feature=special;kissing=!!couple;
  // The tunnel follows a real walker with the auditorium's ordinary crop.
  if(o.id!=='tunnel'){
   ref.matrixAutoUpdate=false;doc.documentElement.classList.add('agents');
  }
  if(o.id==='dementors')doc.documentElement.classList.add('dementors-dolly');
  overlay.style.opacity='0';
  for(const actor of o.castFlags.keys())actor.labCast=true;
  const pending=o.show.begin(special||couple||miner||{soft:gentle||matchMedia('(prefers-reduced-motion: reduce)').matches,react:onReact,sound,music});
  if(pending?.then)return Promise.resolve(pending).then(()=>{
   o.controller.signal.throwIfAborted();
   check();
  })
 }
 function finish(o,completed){
  if(!o.begun)return;
  const current=feature;
  try{
   for(const [actor,prior] of o.castFlags)if(prior===undefined)delete actor.labCast;else actor.labCast=prior;
   o.show.close(completed);
   if(completed&&current?.id==='dementors')current.onComplete?.();
   if(completed&&current?.hire)current.releaseSeat()
  }finally{
   feature=null;kissing=false;
   ref.matrix.copy(home.m);ref.matrixAutoUpdate=home.auto;ref.matrixWorldNeedsUpdate=true;
   ref.projectionMatrix.copy(home.p);ref.projectionMatrixInverse.copy(home.i);ref.near=home.near;ref.far=home.far;home=null;
   for(const animation of questionAnimations){animation.onfinish=null;animation.cancel()}
   questionAnimations.clear();marks.replaceChildren();overlay.style.display='none';doc.documentElement.classList.remove('agents');
   if(o.id==='dementors'){
    doc.documentElement.classList.remove('dementors-dolly');
    pageStyle.removeProperty('--dementors-house-overlay');
    houseOpacity=undefined;
   }
   silence()
  }
 }
 const elapsed=o=>{
  if(o.time==null)return 0;
  const wall=(performance.now()-o.time)/1000;
  return o.show.clock?.(wall)??wall;
 };
 const length=o=>typeof o.show.duration==='function'?o.show.duration():o.show.duration??54;
 const castLocked=()=>manager.busy&&manager.current.state!=='preparing';
 api.agents={
  get active(){return manager.busy},
  get castLocked(){return castLocked()},
  run:manager.begin,stop:manager.stop,stopRun:manager.stopRun,retryDig:()=>manager.request('dig'),
  loadedShows:()=>Object.keys(registry),
  request:manager.request,
  timing(){
   const o=manager.current;if(!manager.busy)return {};
   const d=o.state==='playing'?length(o):0;
   return {elapsed:elapsed(o),duration:Number.isFinite(d)&&d<3600?d:0}
  },
  status(){
   const preload=manager.status(),o=manager.current,active=manager.busy;
   const info={preload,ready:true,digReady:true,digError:'',active,note:'Ready'};
   if(!active)return info;
   const t=elapsed(o);
   if(o.id==='kiss')info.kissing=true;else if(o.id==='dig')info.mining=true;else if(o.id!=='agent')info.feature=o.id;
   info.note=o.stopFade?'Fading out…':o.state!=='playing'?'Preparing event…':o.show.status?.(t)||'Playing';
   return info
  }
 };
 const keys=new Set([window,win]);
 function eventKey(e){
  if(!manager.busy||e.altKey||e.ctrlKey||e.metaKey||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return;
  const key=e.key.toLowerCase();
  if(!['escape','f','r','w','d','t'].includes(key))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(key==='escape'&&!e.repeat)manager.stopRun()
 }
 const canvas=world.renderer.domElement;
 const lost=()=>manager.stop();
 canvas.addEventListener('webglcontextlost',lost);
 for(const target of keys)target.addEventListener('keydown',eventKey,true);
 win.addEventListener('pagehide',()=>{
  manager.stop();
  for(const target of keys)target.removeEventListener('keydown',eventKey,true);
  canvas.removeEventListener('webglcontextlost',lost)
 },{once:true});
 for(const name of ['cut','fly']){
  const original=hall[name];
  if(original)hall[name]=function(...args){if(manager.busy)return false;return original.apply(this,args)}
 }
 const prepare=hall.prepare;
 hall.prepare=()=>{
  const o=manager.current;
  if(o&&world.lost)manager.stop();
  else if(o?.state==='playing'&&elapsed(o)>=length(o))manager.stop(true);
  return prepare()
 };
 // Approach a perspective shot from the current orthographic framing, preserving target size.
 function travel(s,focus,eye,fov,w,zoom,dolly){
  const dementors=feature?.id==='dementors';
  const overlayOpacity=dementors?1-sm(.0002,.035,zoom):0;
  if(dementors)houseOverlay(overlayOpacity);
  if(w<=0&&(['kernel','heist','whiplash'].includes(feature?.id)||(dementors&&zoom<=0))){
   // Render the original camera and its untouched framing before releasing the event.
   ref.matrix.copy(home.m);ref.matrixWorldNeedsUpdate=true;
   ref.projectionMatrix.copy(home.p);ref.projectionMatrixInverse.copy(home.i);
   ref.near=home.near;ref.far=home.far;
   return;
  }
  const origin=new V().setFromMatrixPosition(home.m),q=new T.Quaternion().setFromRotationMatrix(home.m);
  const local=focus.clone().sub(origin).applyQuaternion(q.clone().invert());
  const homePivot=new V(0,0,local.z).applyQuaternion(q).add(origin);
  const shotDistance=eye.distanceTo(focus);
  const movingDolly=dementors&&dolly;
  let dist;
  if(movingDolly){
   const pivot=homePivot.clone().lerp(focus,zoom);
   dolly(origin,cam.position,homePivot,pivot);
   cam.lookAt(pivot);
   dist=cam.position.distanceTo(pivot);
  }else{
   const pivot=homePivot.lerp(focus,zoom);
   dist=T.MathUtils.lerp(-local.z,shotDistance,w);
   cam.position.copy(eye);cam.lookAt(focus);cam.quaternion.slerp(q,1-w);
   cam.position.set(0,0,dist).applyQuaternion(cam.quaternion).add(pivot);
  }
  cam.updateMatrix();
  ref.matrix.copy(cam.matrix);ref.matrixWorldNeedsUpdate=true;
  const h=T.MathUtils.lerp(1/home.p.elements[5]/(1+zoom*.85),shotDistance*Math.tan(fov*pi/360),movingDolly?zoom:w);
  const b=w/dist,a=1-w,n=.045,f=180,c=(2*a+b*(f+n))/(f-n);
  ref.projectionMatrix.set(9/(16*h),0,0,0,0,1/h,0,0,0,0,-c,-a-n*(b+c),0,0,-b,a);
  ref.projectionMatrixInverse.copy(ref.projectionMatrix).invert();
  const k=1-zoom;
  s.cam={x:960+(s.cam.x-960)*k,y:540+(s.cam.y-540)*k,z:1+(s.cam.z-1)*k};
  if(feature?.id!=='whiplash'&&(!dementors||overlayOpacity===0))s.film=false;
  // Keep the audience present during the pullback. Fade only cards obstructing the lens.
  if(!feature&&!kissing&&w>.74)s.sprites=s.sprites.map(o=>{
   if(!o.anchor||o.digActor)return o;
   const [x,z]=o.anchor;
   if(z>3.8)return o;
   const near=1-sm(1.4,2.35,Math.hypot(x-eye.x,z-eye.z));
   const cover=Math.max(near*sm(.74,.94,w),sm(.78,.97,w));
   return cover>0?{...o,alpha:(o.alpha??1)*(1-cover)}:o;
  });
 }

 api.read=()=>{
  const o=manager.current;
  // Freeze the last rendered pose on Stop. Advancing a show during the audio
  // tail could trigger a cast change, seat removal or a new sound cue.
  if(o?.stopFade)return api.state || old();
  const s=old();
  if(o?.state==='playing')try{o.show.frame(elapsed(o),s)}catch(e){manager.fail(o,e)}
  return s
 };
}
