import {createFootsteps} from './footsteps.js';
import {walkCycle} from './walk.js';
import {createDressing} from './dressing.js';
const assetBase = new URL('../../shared/', import.meta.url);
import {reverseAngle} from './reverse.js';
import {applauseRig,beats} from './clap.js';
import {createHatMotion} from './hat-motion.js';
import {createSortingLighting} from './lighting.js';
import {createVerdict,VERDICT_AT} from './verdict.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {loadEventModel,primeEventTextures} from '../../shared/event-model.js';
import {registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';

const floor=24/Math.sqrt(5400), unit=Math.sqrt(5400), X=9.3, Z=1.67;
import {lines} from './lines.js';
const introStart=6.85;
// Cut from applause to the next name. Only the final guest takes the full return route.
const guestSlot=19.5, revealDelay=.24;
const instructions=[
 [7.91,9.73,'Now, when I call your name,'],
 [10.34,11.56,'you will come forth.'],
 [12.21,14.74,'I shall place the Sorting Hat on your head,'],
 [15.94,17.83,'and you will be sorted into your houses.']
];
const smooth=(t,a,b)=>{const v=Math.max(0,Math.min(1,(t-a)/(b-a)));return v*v*(3-2*v)};
const windowAt=(t,a,b,d=.5)=>smooth(t,a,a+d)*(1-smooth(t,b-d,b));
const {sin,cos,PI}=Math;
const url=file=>new URL('../sorting/'+file,assetBase).href;

export function createEvent({T,root,win,marks,travel,world,signal}){
 const V=T.Vector3, v=(...a)=>new V(...a);
 const scoreRequest=new AbortController();
 const scoreSignal=signal?AbortSignal.any([signal,scoreRequest.signal]):scoreRequest.signal;
 let score;
 const verdict=createVerdict(win,marks,signal);
 let takes,wall,clap,stageHands,performHat,professor,cards=[],model,opts,routes,duration,titles,fx,order,casts,lighting,props,load,token=0,spoken,disposed=false;
 let originalLights,writtenLights;
 const at=n=>model.getObjectByName(n);
 function route(w,source){
   const loc=([x,z,y])=>v(x,y/unit,z);
   const aisle=source[1][0];
   const points=[loc(w.pos),loc(source[0])];
   for(const p of source.slice(1)){
     if(Math.abs(p[0]-aisle)>.05)break;
     points.push(loc(p));
     if(p[1]<=4.16)break;
   }
   points.push(v(aisle,floor,2.32),v(X+(aisle>X?.52:-.52),floor,2.35),v(X,floor+.598,Z+.62));
   const path=new T.CurvePath();
   points.slice(1).forEach((p,i)=>{if(p.distanceTo(points[i])>.001)path.add(new T.LineCurve3(points[i],p))});
   path.getLength();return path;
 }
 function build(scene){
   model=scene;
   model.traverse(o=>{if(o.isMesh){
     const a=o.material;a.side=T.DoubleSide;
     a.emissive.copy(a.color).multiplyScalar(a.vertexColors ? .002 : .039);
     if(a.name==='Catch light')a.emissive.setRGB(.89,.78,.62);
   }});
   wall=reverseAngle(T,win,model);
   clap=applauseRig(T,at);
   stageHands=rigSleeves(T,at);
   performHat=createHatMotion(at('SortingHat'));
   professor=directProfessor(at('Head0'));
   lighting=createSortingLighting({T,model,taper:at('Taper'),x:X,floor,z:Z});
   casts=[-.66,1.56,-3.02,-1.56,3.02].map((x,i)=>({
     actor:at('Prof'+i),head:at('Head'+i),arms:['L','R'].map(s=>at('Arm'+i+s)),
     boots:['L','R'].map(s=>at('Boot'+i+s)),x:X+x
   }));
   props={stage:at('Dais'),hat:at('SortingHat')};
   props.dress=createDressing({T,model,stage:props.stage,at,win,X,Z,floor});
 }
 // Use the same 4x sheet and frame timing as the auditorium, without the
 // seated camera's clipping plane or Christmas costume during the close-up.
 async function makeCard(actor,id){
   const job=await win.GLEmotes?.emoteFrames(actor.kernelFace||actor.emName);
   if(!job?.frames?.length||disposed||signal?.aborted||token!==id)return null;
   const {frames,w,h}=job,canvas=win.document.createElement('canvas');
   const size=Math.min(768,Math.max(160,frames[0].sw,frames[0].sh));
   canvas.width=size;canvas.height=Math.ceil(size*h/w);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const brush=canvas.getContext('2d');
   const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.02,side:T.DoubleSide}));
   mesh.visible=false;mesh.renderOrder=2;
   let total=0,prev=null;
   const ends=frames.map(f=>total+=f.ms||100);
   const intro=job.intro||0,period=total-intro;
   function update(t,H,pos){
     const ms=t*1000;
     const local=ms<intro||job.once||period<=0?ms:intro+(ms-intro+(job.offset||0))%period;
     const index=ends.findIndex(end=>local<end),f=job.seek?job.seek(ms):frames[index<0?frames.length-1:index];
     if(f!==prev){
       prev=f;brush.clearRect(0,0,canvas.width,canvas.height);brush.save();
       brush.scale(canvas.width/w,canvas.height/h);
       if(f.tf?.startsWith('matrix(')){
         const [x,y]=job.origin;brush.translate(x,y);
         brush.transform(...f.tf.slice(7,-1).split(',').map(Number));brush.translate(-x,-y);
       }
       brush.globalAlpha=f.op??1;if(f.hue)brush.filter=f.hue;
       brush.drawImage(f.src,f.sx,f.sy,f.sw,f.sh,0,0,w,h);
       const width=f.src.naturalWidth||f.src.width;
       if(f.repeat&&f.sx+f.sw>width)brush.drawImage(f.src,f.sx-width,f.sy,f.sw,f.sh,0,0,w,h);
       brush.restore();map.needsUpdate=true;
     }
     mesh.visible=true;mesh.scale.set(Math.min(.87,H*w/h),H,1);mesh.position.copy(pos);mesh.position.y+=H/2;
   }
   return {mesh,update};
 }
 function prepareScore(){
   scoreSignal.throwIfAborted();
   score=registerScore(signal,new win.Audio());
   score.preload='auto';
   score.src=new URL('./audio/hedwigs-theme.webm',import.meta.url).href;
   return waitForMedia(score,scoreSignal,'Could not load the Sorting Hat score');
 }
 function prepare(){
   return load??=Promise.all([prepareScore(),verdict.prepare(),loadEventModel(url('ceremony.glb'),signal,'Sorting Hat').then(async scene=>{
     if(disposed||signal?.aborted){disposeOwned(scene);signal?.throwIfAborted();return}
     build(scene);
     await primeEventTextures(world.renderer,signal,scene);
     if(disposed)return;
     await world.compileEvent(scene);
     signal?.throwIfAborted();
   })]);
 }
 async function begin(o){
   const id=++token;opts=o;duration=54+guestSlot*(o.cast.length-1);
   routes=o.cast.map((w,i)=>route(w,o.paths[i]));
   order=lines.map((_,i)=>i);for(let j=order.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[order[k],order[j]]=[order[j],order[k]]}
   spoken=new Set();
   titles=win.document.createElement('div');
   titles.style.cssText='position:absolute;bottom:6%;left:50%;transform:translateX(-50%);text-align:center;color:#fff2d6;font:38px Georgia,serif;white-space:nowrap;text-shadow:0 2px 4px #000,0 0 12px #000;background:linear-gradient(90deg,transparent,#0e0806cf 12% 88%,transparent);padding:14px 92px;';
   const prepared=prepare();
   takes=chooseTakes(o.houses);
   fx=audio(o,win,signal,order.slice(0,o.cast.length),score,takes);
   cards=[];
   const portraits=o.cast.map((actor,i)=>makeCard(actor,id).then(card=>{
     if(!card)return;
     if(disposed||signal?.aborted||token!==id)disposeOwned(card.mesh);else cards[i]=card;
   }).catch(()=>{}));
   await Promise.all([prepared,fx.ready,...portraits]);
   if(disposed||signal?.aborted||token!==id)return;
   model.visible=false;
   root.add(model);
   marks.append(titles);
   verdict.attach();
   fx.start();
 }
 function caption(speaker,line,accent=false){
   titles.style.display='block';titles.replaceChildren();
   const small=win.document.createElement('div');
   small.style.cssText='font:600 18px system-ui;letter-spacing:.25em;text-transform:uppercase;color:#f1be79;margin-bottom:6px';
   small.textContent=speaker;
   titles.append(small,win.document.createTextNode(line));
   titles.style.fontSize=accent?'53px':'min(36px, 2.35vw)';
   titles.style.color=accent?'#ffdf92':'#fff3de';
 }
 function frame(t,s){
   const end=duration, e=end-t, {stage,hat}=props;
   const i=Math.max(0,Math.min(opts.cast.length-1,Math.floor((t-18)/guestSlot)));
   const u=t-18-guestSlot*i, actor=opts.cast[i],house=opts.houses[i],line=lines[order[i]];
   const H=Math.min(.62,Math.max(.33,actor.emH/60));
   const light=windowAt(t,0,end,3.5);
   const liveLights=world.uniforms.down.value;
   if(originalLights===undefined||liveLights!==writtenLights)originalLights=liveLights;
   world.setLights(T.MathUtils.lerp(originalLights,Math.max(.97,originalLights),light));
   writtenLights=world.uniforms.down.value;
   model.visible=true;
   // The stage changes only behind the lens at the apex of the audience turn.
   wall.visible=(Math.min(t,e)>1.8&&Math.min(t,e)<6.58)||(t>=10.55&&t<14.15)||(u>=0&&u<4.52||u>=21.02&&u<25);
   stage.visible=t>=4.26&&e>4.26;
   stage.position.set(X,floor,Z);
   lighting.frame(t,end,u,VERDICT_AT+revealDelay,house,stage.visible);
   props.dress(t,u,light,house);
   const drop=windowAt(u,6.72,19.94,1.43),held=windowAt(u,7.96,18.96,.44);
   fx.tick(t,u,i,line,actor.nick,house,spoken);
   fx.mixScore(t,end);
   const speech=fx.pose(i);
   const path=routes[i],distance=path.getLength();
   const gait=walkCycle(u,distance),walk=gait.progress;
   const anchor=path.getPointAt(walk);
   // Smooth corners locally. Keep the camera independent of the footfalls.
   const radius=Math.min(.18/distance,walk,1-walk);
   const before=path.getPointAt(walk-radius),after=path.getPointAt(walk+radius);
   anchor.lerp(before.clone().lerp(after,.5),.42);
   const tangent=after.sub(before);
   const side=gait.sway/Math.max(.001,Math.hypot(tangent.x,tangent.z));
   const point=anchor.clone().add(v(-tangent.z*side,gait.lift,tangent.x*side));
   if(gait.contact)fx.step(i,gait,1-smooth(anchor.z,2.54,3.72),Math.tanh((anchor.x-X)*.4)*.34,spoken);
   for(const [j,{actor:p,head,boots,arms,x}] of casts.entries()){
     const seated=j?1:0;
     p.visible=stage.visible;
     p.position.set(x,floor-.206*seated,j?.778:1.942);
     p.rotation.x=0;
     p.rotation.y=j?-.05*(x-X):.24+.21*drop;
     head.rotation.y=(j?-.087*(x-X):.158*drop)+.055*sin(t*1.12+j);
     head.rotation.x=.025*sin(t*2+j)+(j===1?.145*windowAt(u,13.82,15.36,.64):0)+(j?0:.064*drop);
     boots.forEach(boot=>boot.position.set(boot.position.x,.043,0));
     arms.forEach(arm=>{arm.rotation.x=j?-.84:-.47;arm.rotation.z=0});
   }
   clap(u-VERDICT_AT);
   hat.visible=casts[0].actor.visible;
   stageHands(t,u,hat,drop,held,H);
   performHat({t,u,line,house,drop,held,speech,take:takes[i]});
   professor(t,u,speech,drop,held);
   const bow=windowAt(e,8.21,10.47,.9);
   casts[0].head.rotation.x+=.233*bow;
   casts[0].head.rotation.y-=.21*windowAt(e,7.37,10.92,.65);
   casts[0].actor.rotation.x=.054*bow;
   // Carry the brim along as she inclines the torso.
   hat.position.z+=.054*bow;
   hat.rotation.x+=.054*bow;
   const moveFace=walk>0;
   cards.forEach(c=>{if(c)c.mesh.visible=false});
   const portrait=cards[i];
   if(portrait&&moveFace){
     if(!portrait.mesh.parent)model.add(portrait.mesh);
     portrait.update(t,H,point);
     portrait.mesh.material.color.copy(lighting.faceColor);
   }
   let featured;
   s.sprites=s.sprites.filter(card=>{
     if(!card.anchor)return true;
     if(card.actorKey===actor.key&&moveFace){
       if(!card.face)return false;
       const [,,,ax,ay]=card.anchor;
       const ratio=H/actor.emH, half=actor.emW*ratio*30*(1+2*(card.face.mx||0));
       const top=H*unit*s.layout.camera.k*(1+(card.face.mt||0));
       featured={...card,clip:null,digActor:true,alpha:1,bright:1,anchor:[point.x,point.z,point.y*unit,ax,ay],
         quad:[[ax-half,ay-top],[ax+half,ay-top],[ax-half,ay],[ax+half,ay]]};
       return false;
     }
     const [x,z]=card.anchor;
     if(card.actorKey&&card.kind!==1)card.bright=(card.bright??1)*lighting.audienceBrightness(x,z);
     const reverse=windowAt(Math.min(t,e),2.22,6.2,.57);
     if((reverse>.01||t>=10.55&&t<14.15)&&card.actorKey){
       if(!card.face)return false;
       const [,,h,ax,ay]=card.anchor;
       const k=t>=10.55&&t<14.15?1:reverse;
       const scale=1-.23*k;
       card.quad=card.quad.map(([a,b])=>[ax+(a-ax)*scale,ay+(b-ay)*scale]);
       card.anchor=[x,z-.09*k,h-2*k,ax,ay];card.clip=null;
     }
     if(z<3.25||t>5.15&&e>5.15&&z<7.7&&!(t>=10.55&&t<14.15)&&!(u>0&&u<4.52||u>21.02&&e>10.8))card.alpha=(card.alpha??1)*(1-light);
     return true;
   });
   if(featured){
     // The seated card was clipped for the fixed camera. Keep its new sightline clear.
     s.sprites=s.sprites.filter(a=>!a.anchor||Math.hypot(a.anchor[0]-point.x,a.anchor[1]-point.z)>1.27);
     if(!portrait)s.sprites.push(featured);
   }
   titles.style.display='none';
   for(const [a,b,text] of instructions)if(t>=a&&t<b)caption('Professor McGonagall',text);
   if(u>=0&&u<5.13)caption('Please come forward',actor.nick,true);
   if(u>=9.1&&(u<13.56||(u<14.7&&speech?.kind==='read'&&!speech.ended)))caption('The Sorting Hat',line);
   verdict.frame(u-revealDelay,house,actor.nick);
   titles.style.bottom=u>=9&&u<19.3?'2%':'6%';
   const cam=(eye,focus,fov=40,w=1)=>{
     if(portrait&&moveFace){
       const view=eye.clone().sub(portrait.mesh.position);
       portrait.mesh.rotation.z=gait.roll;
       portrait.mesh.rotation.order='YXZ';
       portrait.mesh.rotation.y=Math.atan2(view.x,view.z);
       portrait.mesh.rotation.x=-Math.atan2(view.y,Math.hypot(view.x,view.z))*(1-held)*.91;
       const dir=eye.clone().sub(point);
       s.sprites=s.sprites.filter(a=>{
         if(!a.anchor||a.digActor)return true;
         const dx=a.anchor[0]-point.x,dz=a.anchor[1]-point.z;
         const p=(dir.x*dx+dir.z*dz)/(dir.x**2+dir.z**2);
         return p<0||p>1.25||Math.hypot(dx-p*dir.x,dz-p*dir.z)>.85;
       });
     }
     travel(s,focus,eye,fov,w,w);
   };
   const cutToClap=[17.12,16.98,17.59,17.32][takes[i]];
   const stageCam=(x,y,z,tx,ty,tz,fov=37,w=1)=>cam(v(X+x,y,Z+z),v(X+tx,ty,Z+tz),fov,w);
   if(e<11&&e>=7.45){
     const a=smooth(e,7.45,11);
     stageCam(-1.14+.34*a,1.78,3.41-.66*a,-.38,1.55,.47,32);
   }else if(t<7.2||e<7.45){
     // Dive under the candles, turn toward the stalls, reveal the table on the return.
     // Reverse the concealment as the last guest gets home.
     const clock=Math.min(t,e);
     const dive=smooth(clock,1.15,3.84),turn=smooth(clock,1.78,3.95);
     const back=smooth(clock,4.81,7.02);
     const theta=PI*(back-turn);
     const eye=v(X+.41*(1-dive)-.56*back,3.54-.78*dive-.61*back,11.3-8.35*dive+3.02*back);
     const aim=eye.clone().add(v(4.9*sin(theta)+.37*back,.23-.99*dive+.13*back,-4.9*cos(theta)));
     cam(eye,aim,51-2*dive-11*back,smooth(clock,0,1.75));
   }else if(t<10.55){
     const d=smooth(t,7.2,10.55);
     stageCam(-.14-.16*d,1.696,1.72-.11*d,-.705,1.663,.33,23.5);
   }else if(t<14.15){
     const d=smooth(t,10.55,14.15);
     cam(v(X-1.63+.44*d,2.89,2.83),v(X+.88,1.91,8.7),40);
   }else if(t<18){
     const d=smooth(t,14.15,17.95);
     stageCam(-1.02+.24*d,1.754,2.045-.25*d,-.665,1.715,.29,28);
   }else if(u>=cutToClap&&u<19.54){
     const push=smooth(u,cutToClap,19.54);
     stageCam(1.49,1.35,.86-.063*push,1.56,1.365,-.72,29);
   }else if(u<4.52||u>=21.02){
     const focus=anchor.clone().add(v(0,.3,0));
     const side=actor.pos[0]>X?-1:1;
     const eye=focus.clone().add(v(side*1.71,1.58,-2.28));
     eye.z=Math.max(1.6,eye.z);
     const near=smooth(4.22-anchor.z,0,1.32);
     eye.z+=near*(anchor.z+.17-eye.z);
     eye.x-=side*.35*near;
     eye.y+=.04*near;
     cam(eye,focus,46);
   }else if(u<5.68||u>=19.66){
     stageCam(.23,2.92,2.65,anchor.x-X,anchor.y+.33,.62,43);
   }else if(u<9.2||u>=18.42){
     stageCam(-.36,1.84,3.88,-.245,1.61,.49,34);
   }else if(u<13.5||u>=15.48&&u<cutToClap){
     if(u<13.5){
       // Follow the folded brow and mouth without losing the crown or brim.
       const a=smooth(u,9.2,13.48);
       stageCam((i%2?-.24:.22)*(1-.55*a),1.19+H,2.08-.29*a,.003,1.079+H,.62,32-6*a);
     }else{
       const a=smooth(u,15.48,cutToClap);
       // Look down past the foreground seat back while keeping the hat in frame.
       stageCam(-.07+.14*a,1.21+H,2.49-.10*a,0,.881+H,.62,39);
     }
   }else if(u<15.48){
     const x=i%2?-3.02:1.56;
     stageCam(x-.23,1.52,.54,x,1.463,-.81,25);
   }else stageCam(1.11,1.78,3.53,-.16,1.56,.49,32);
 }
 function close(completed){
   const selection=opts;
   if(writtenLights!==undefined&&world.uniforms.down.value===writtenLights)world.setLights(originalLights);
   originalLights=writtenLights=undefined;
   token++;disposeOwned(...cards.map(card=>card?.mesh));cards=[];model?.removeFromParent();titles?.remove();verdict.close();
   releaseMedia(score);score=null;fx?.close();
   routes=opts=titles=fx=spoken=null;
   if(completed&&selection)selection.finishSorting(selection.houses);
 }
 function dispose(){
   if(disposed)return;
   disposed=true;
   scoreRequest.abort();
   close();
   verdict.dispose();
   disposeOwned(model);
   wall=clap=stageHands=performHat=professor=model=casts=lighting=props=load=null;
 }
 return {prepare,begin,frame,close,dispose,get duration(){return duration},status:t=>t<7.2?'Candlelight':t<18?'The roll call':t>duration-11?'Lights up':'Sorting Â· '+opts.cast[Math.min(opts.cast.length-1,Math.floor((t-18)/guestSlot))].nick};
}

// Independent brow, gaze, eyelids and speaking shapes share a clock with the roll call.
// Solve the sleeve segments in the professor's local coordinate system.
// Elbow poles stay low and outside the torso at both ends of the lift.
function rigSleeves(T,at){
 const V=T.Vector3, down=new V(0,-1,0), Q=T.Quaternion;
 const torso=at('Prof0'), arms=['L','R'].map(s=>[at('Arm0'+s),at('Forearm'+s),at('Hand'+s)]);
 function reach(index,goal,orientation){
   const [a,b,h]=arms[index];
   const dir=goal.clone().sub(a.position),d=T.MathUtils.clamp(dir.length(),.13,.576);
   dir.normalize();
   const outward=new V(index?.58:-.59,-1,-.27);
   outward.addScaledVector(dir,-outward.dot(dir)).normalize();
   const extension=(d*d+.309**2-.268**2)/(2*d);
   const elbow=dir.clone().multiplyScalar(extension).addScaledVector(outward,Math.sqrt(Math.max(0,.309**2-extension**2)));
   a.quaternion.setFromUnitVectors(down,elbow.clone().normalize());
   const lower=new Q().setFromUnitVectors(down,dir.multiplyScalar(d).sub(elbow).normalize());
   b.quaternion.copy(a.quaternion).invert().multiply(lower);
   h.quaternion.copy(lower).invert().multiply(orientation);
 }
 const v=(...a)=>new V(...a), q=(x,y,z)=>new Q().setFromEuler(new T.Euler(x,y,z,'YXZ'));
 return function stageHands(t,u,hat,drop,held,H){
   const inv=torso.quaternion.clone().invert();
   const rise=windowAt(u,5.08,21.51,1.56);
   const check=windowAt(t,13.39,15.69,.62)+windowAt(u,21.84,24.92,.65)+windowAt(u,-1.03,.49,.35);
   const pace=Math.sin(2.3*t)*.21;
   reach(0,v(-.215+.094*check, .965+.216*check+.015*pace,.334+.056*check),q(-.19-.39*check,-.17,.08+.064*check));
   const carrying=v(.493,.972+.017*pace,.324), raised=v(.586,1.435,.307);
   const local=carrying.lerp(raised,rise);
   const onHead=v(9.3,24/Math.sqrt(5400)+.598+H-.048,2.29);
   const up=local.applyQuaternion(torso.quaternion).add(torso.position);
   hat.position.copy(up).lerp(onHead,drop);
   hat.position.y+=.055*Math.sin(Math.PI*drop);
   hat.quaternion.copy(torso.quaternion).slerp(new Q(),Math.max(rise*.72,drop));
   // Tip the brim up for the verdict before the camera cuts back to the guest.
   const verdictLift=windowAt(u,14.55,18.35,.65);
   hat.rotateX(-.025+.079*(1-rise)-.16*verdictLift);
   hat.rotateZ(-.06*(1-drop));
   // Fingers rest on the left rim. Draw back once the guest bears its weight.
   const contact=v(-.338,-.027,-.04).applyQuaternion(hat.quaternion).add(hat.position);
   const target=contact.sub(torso.position).applyQuaternion(inv);
   const grasp=inv.clone().multiply(hat.quaternion).multiply(q(.035,1.47,-.013));
   target.sub(v(0,-.008,.096).applyQuaternion(grasp));
   target.lerp(v(.243,.842,.323),held);
   reach(1,target,grasp.slerp(q(.28,.36,-.33),held));
 };
}

function directProfessor(head){
 const channels={};
 head.traverse(mesh=>{
   for(const [name,index] of Object.entries(mesh.morphTargetDictionary||{})){
     (channels[name]??=[]).push([mesh.morphTargetInfluences,index]);
   }
 });
 function pose(name,value){
   for(const [weights,index] of channels[name]||[])weights[index]=Math.min(1,Math.max(0,value));
 }
 const pulse=(x,mid,width)=>Math.exp(-((x-mid)**2)/(width*width));
 return (t,u,voice,drop,held)=>{
   const opening=voice?.kind==='intro',calling=voice?.kind==='name';
   const cue=instructions.find(([a,b])=>t>=a&&t<b);
   let speaking=0;
   if(cue&&!(opening&&voice.ended)){
     const x=opening?voice.elapsed:t-cue[0];
     const strength=opening&&voice.index>=0?.49*pulse(voice.wordAge,.12,.09):.15;
     speaking=windowAt(x,0,cue[1]-cue[0]-.12,.14)*(.29+strength+.24*sin(25*x)+.17*sin(39*x));
   }
   if(opening&&voice.energy!=null){
     const at=introStart+voice.elapsed;
     const speechGate=Math.max(...instructions.map(([a,b])=>windowAt(at,a,b,.065)));
     speaking=speechGate*smooth(voice.energy,.042,.84)*(.84+.1*sin(27*t));
   }
   if(u>0&&u<3.7&&!(calling&&voice.ended)){
     const nameClock=calling?voice.elapsed:u;
     speaking=Math.max(speaking,windowAt(nameClock,0,calling?3.7:1.31,.14)*(.41+.29*sin(24*nameClock)+.16*sin(38*nameClock)));
   }
   const parchment=Math.max(windowAt(t,13.6,15.21,.57),windowAt(u,-.97,.36,.31),windowAt(u,22.63,24.89,.56));
   const scan=windowAt(t,7.06,10.58,.6)+windowAt(t,14.88,17.39,.62), judging=windowAt(u,6.34,19.6,.87);
   const blink=Math.max(...[7.82,9.97,13.84,15.48,17.21].map(p=>pulse(t,p,.071)),
     ...[.08,4.63,7.49,12.7,16.22,21.15].map(p=>pulse(u,p,.069)));
   const gaze=.74*judging-.76*parchment-.67*scan+.56*windowAt(t,15.47,16.86,.098);
   pose('Speak',speaking);pose('Blink',blink);pose('Left',-gaze);pose('Right',gaze);
   pose('Inquire',.82*windowAt(t,14.19,15.62,.34)+.69*windowAt(u,10.31,14.72,.76)+.86*windowAt(u,16,17.68,.32));
   head.rotation.y+=-.265*scan-.36*parchment+.056*judging-.075*held;
   head.rotation.x+=.123*parchment+.034*speaking+.096*windowAt(u,16.41,17.34,.406)-.055*scan;
   head.rotation.z=.043*windowAt(u,10,15.11,.89)-.044*windowAt(t,14.3,16.4,.54);
 };
}

function chooseTakes(houses){
 const pools={YEE:[0,1,2,3],PEPE:[0,1,2,3]};
 return houses.map(house=>{
   const pool=pools[house];
   return pool.splice(Math.floor(Math.random()*pool.length),1)[0];
 });
}
function audio(o,win,signal,reads,score,takes){
 const calls=o.houses.map((house,i)=>takes[i]?house+'-'+takes[i]:house);
 const speech=win.speechSynthesis,voices=()=>speech?.getVoices().filter(v=>v.lang.startsWith('en')&&v.localService)||[];
 let ctx,noise,master,current,phrase=null,closed=false;
 let scoreGain,scoreLevel,scoreStarted=false;
 if(o.voice)voices();
 if((score||o.sound||o.voice)&&win.AudioContext){
   ctx=new win.AudioContext();
 }
 if(score&&ctx){
   scoreGain=ctx.createGain();scoreGain.gain.value=0;
   ctx.createMediaElementSource(score).connect(scoreGain).connect(ctx.destination);
 }
 if(ctx&&(o.sound||o.voice)){
   master=ctx.createGain();master.gain.value=.55;master.connect(ctx.destination);
   noise=ctx.createBuffer(1,3*ctx.sampleRate,ctx.sampleRate);
   const data=noise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 }
 const stepSound=ctx&&o.sound?createFootsteps(ctx,master,noise):null;
 function rustle(hz,vol,sec,delay=0,target=hz*.48,{attack=.16,q=1}={}){
   if(!ctx||!o.sound)return;
   const t=ctx.currentTime+delay,a=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();
   a.buffer=noise;b.type='bandpass';b.Q.value=q;
   b.frequency.setValueAtTime(hz,t);b.frequency.exponentialRampToValueAtTime(target,t+sec);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+sec*attack);g.gain.exponentialRampToValueAtTime(.0001,t+sec);
   a.connect(b).connect(g).connect(master);a.start(t,Math.random()*.18,sec);
 }
 function bell(hz,level=.065,delay=0){
   if(!ctx||!o.sound)return;
   const t=ctx.currentTime+delay;
   for(const [ratio,strength,decay] of [[1,1,1.38],[2.03,.31,.81],[2.72,.15,.53],[4.17,.06,.27]]){
     const a=ctx.createOscillator(),g=ctx.createGain();
     a.frequency.value=hz*ratio;
     g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level*strength,t+.018);
     g.gain.exponentialRampToValueAtTime(.0001,t+decay);
     a.connect(g).connect(master);a.start(t);a.stop(t+decay);
   }
 }
 function verdictImpact(house){
   if(!ctx||!o.sound)return;
   const pepe=house==='PEPE';
   const t=ctx.currentTime,body=ctx.createOscillator(),gain=ctx.createGain();
   body.frequency.setValueAtTime(pepe?89:108,t);
   body.frequency.exponentialRampToValueAtTime(pepe?51:62,t+.24);
   gain.gain.setValueAtTime(.0001,t);
   gain.gain.exponentialRampToValueAtTime(.16,t+.022);
   gain.gain.exponentialRampToValueAtTime(.0001,t+.44);
   body.connect(gain).connect(master);
   body.start(t);
   body.stop(t+.44);
   rustle(pepe?580:770,.35,.43,0,220,{attack:.085,q:.67});
   rustle(pepe?1420:2090,.105,.79,.06,pepe?580:1040,{attack:.21,q:.78});
   bell(pepe?585:765,.059,.14);
 }
 function palmContact(guest,beat){
   // Alternate hand shape and let an early room reflection follow each contact.
   const [body,snap,level,reflection]=[
     [530,1630,.67,.041],[660,1870,.54,.032],[460,1370,.59,.049]
   ][(guest+beat)%3];
   rustle(body,level,.09,0,body*.75,{attack:.055,q:.69});
   rustle(snap,level*.48,.044,.003,snap*.68,{attack:.07,q:.75});
   rustle(body*1.27,level*.2,.16,reflection,body*.66,{attack:.07,q:.67});
 }
 // All fixed dialogue is local. Dynamic guest names use speech synthesis.
 const bank=new Map();
 const requests=o.voice&&ctx?new AbortController():null;
 const voiceSignal=requests?AbortSignal.any([requests.signal,AbortSignal.timeout(4500),...(signal?[signal]:[])]):null;
 const ready=o.voice&&ctx?Promise.all(['professor',...reads.map(i=>'read'+i),...calls].map(async key=>{
   try{
     const resp=await win.fetch(url('dialogue/'+key+'.webm'),{signal:voiceSignal});
     if(!resp.ok)return;
     const bytes=await resp.arrayBuffer();
     if(closed||signal?.aborted)return;
     const buf=await ctx.decodeAudioData(bytes);
     if(closed||signal?.aborted)return;
     const wave=buf.getChannelData(0),step=Math.round(buf.sampleRate/60);
     const env=[];
     for(let j=0;j<wave.length;j+=step){
       let power=0;
       for(let k=j;k<Math.min(j+step,wave.length);k++)power+=wave[k]**2;
       env.push(Math.min(1,Math.sqrt(power/step)*9));
     }
     bank.set(key,{buf,env});
   }catch{} // Missing or unsupported audio falls back to local speech.
 })):Promise.resolve();
 function say(text,hat,kind,guest,key){
   if(bank.has(key)&&ctx.state==='running'){
     const {buf,env}=bank.get(key),src=ctx.createBufferSource();
     const state={kind,guest,index:-1,at:ctx.currentTime,env,ended:false};
     src.buffer=buf;
     // The house shouts sit closer to the spoken lines.
     const level=ctx.createGain();level.gain.value=kind==='house'?.68:1;src.connect(level).connect(master);src.onended=()=>{state.ended=true};
     phrase=state;src.start();return;
   }
   if(!speech||!o.voice||!win.SpeechSynthesisUtterance)return;
   const a=new win.SpeechSynthesisUtterance(text),pool=voices();
   a.lang='en-GB';a.voice=pool.find(v=>(hat?/David|George|Daniel|Ryan/i:/Hazel|Susan|Zira|Sonia/i).test(v.name))||pool[hat?0:1]||pool[0]||null;
   a.rate=hat?.91:1.03;a.pitch=hat?.57:1.02;a.volume=.83;current=a;
   const state={kind,guest,index:-1,started:0,ended:false,boundary:0,queued:performance.now()};phrase=state;
   a.onstart=()=>{if(current===a){phrase=state;state.started=performance.now()}};
   a.onboundary=event=>{
     if(event.name==='word'||!event.name){state.index=event.charIndex;state.boundary=performance.now()}
   };
   a.onerror=()=>{if(current===a){current=null;phrase=null}};
   a.onend=()=>{state.ended=true;if(current===a)current=null};speech.speak(a);
 }
 return {
   start(){ctx?.resume().catch(()=>{})},
   step(guest,gait,wood,pan,done){
     const key='step/'+guest+'/'+gait.returning+'/'+gait.index;
     if(!stepSound||done.has(key))return;
     done.add(key);
     stepSound(gait.index,wood,gait.weight,pan);
   },
   mixScore(t,end){
     if(!score)return;
     // Lift the quiet celesta opening, then leave headroom for the orchestra.
     const normal=1.35*(1.85+2.65*(1-smooth(t,7.2,21)));
     const fade=1-smooth(t,end-5.5,end-.1);
     const level=(scoreGain?normal:Math.min(1,normal))*fade;
     if(level!==scoreLevel){
       scoreLevel=level;
       if(!scoreGain)score.volume=level;
       else if(scoreStarted)scoreGain.gain.setTargetAtTime(level,ctx.currentTime,.065);
       else scoreGain.gain.value=level;
     }
     if(!scoreStarted){
       scoreStarted=true;
       score.play().catch(error=>{if(!closed&&!signal?.aborted)console.warn('Sorting Hat score',error)});
     }
   },
   ready,pose(i){
     if(!phrase||phrase.guest!==i)return null;
     if(phrase.env){
       const elapsed=ctx.currentTime-phrase.at,k=Math.floor(elapsed*60);
       const energy=([0,1,2,3].reduce((x,n)=>x+(phrase.env[k+n]||0),0))/4;
       return {elapsed,kind:phrase.kind,ended:phrase.ended,energy,index:-1};
     }
     const now=performance.now();
     return {...phrase,elapsed:phrase.started?(now-phrase.started)*.001:-1,wordAge:(now-phrase.boundary)*.001};
   },
   tick(t,u,i,line,name,house,done){
   const orderIndex=lines.indexOf(line);
   const once=(key,when,fn)=>{if(when&&!done.has(key)){done.add(key);fn()}};
   const remaining=36+guestSlot*(o.cast.length-1-i)-u;
   once('wind',t>.15,()=>{
     rustle(310,.52,2.66,0,170,{attack:.27,q:.62});
     rustle(1650,.18,1.74,.31,510,{attack:.33,q:.65});
   });
   once('reveal',t>4.26,()=>{
     rustle(400,.4,1.62,0,850,{attack:.36,q:.69});
     rustle(1840,.16,1.23,.27,440,{attack:.17,q:.72});
     bell(1025,.051,.31);
   });
   once('list',t>13,()=>{
     rustle(1390,.25,.27,0,705,{attack:.21,q:.8});
     rustle(2630,.205,.14,.18,1850,{attack:.065,q:.69});
     rustle(1820,.16,.22,.36,1120,{attack:.13,q:.71});
   });
   once('professor',t>=introStart&&t<introStart+1,()=>{
     if(bank.has('professor')&&ctx.state==='running')say('',false,'intro',i,'professor');
   });
   if(o.voice&&(!bank.has('professor')||ctx.state!=='running')){
     instructions.forEach(([a,b,text],j)=>once('intro'+j,t>=a&&t<a+.45,()=>say(text,false,'intro',i)));
   }
   once('name'+i,u>=0&&u<3,()=>say(name,false,'name',i));
   once('brim'+i,u>=7.36,()=>{
     rustle(510,.26,.57,0,310,{attack:.24,q:.69});
     rustle(1120,.17,.2,.25,690,{attack:.19,q:.72});
   });
   once('read'+i,u>=9.15&&u<11,()=>say(line,true,'read',i,'read'+orderIndex));
   once('house'+i,u>=VERDICT_AT&&u<17,()=>say(house==='PEPE'?'Pep eh!':'Ye!',true,'house',i,calls[i]));
   once('impact'+i,u>=VERDICT_AT+revealDelay&&u<VERDICT_AT+.7,()=>verdictImpact(house));
   beats.forEach((beat,k)=>once('clap'+i+'-'+k,u>=VERDICT_AT+beat&&u<VERDICT_AT+beat+.35,()=>palmContact(i,k)));
   once('lift'+i,u>=18.92,()=>{
     rustle(680,.255,.48,0,430,{attack:.24,q:.7});
     rustle(1360,.127,.31,.15,560,{attack:.22,q:.75});
   });
   once('farewell',remaining<10.24,()=>{rustle(2190,.18,.45);bell(654)});
   once('out',remaining<5,()=>{
     rustle(820,.28,1.63,0,300,{attack:.26,q:.68});
     rustle(280,.37,2.62,.18,145,{attack:.29,q:.61});
   });
 },close(){
   if(closed)return;
   closed=true;
   requests?.abort();
   if(current&&speech){
     current.onstart=current.onend=current.onerror=current.onboundary=null;
     speech.cancel();
   }
   current=phrase=null;
   bank.clear();
   ctx?.close().catch(()=>{});
 }};
}
