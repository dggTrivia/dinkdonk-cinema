import {cameraTrack} from './camera.js';
import {scoreFade,decodeEventAudio,registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';
// Set to a local relative filename when the 16 s interior recording arrives.
const insideFile=null;
import {makeFolds} from './folds.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {primeEventTextures} from '../../shared/event-model.js';
import {createPredator} from './predator.js';
import {createDancers} from './dancers.js';
import {createWeather} from './weather.js';
import {makeEvidence} from './evidence.js';
import {playFoley} from './foley.js';

const unit=Math.sqrt(5400);
export function createEvent({T,root,world,win,signal,travel,marks,ref}){
 const shot=cameraTrack(T);
 const stage=new T.Group(),V=T.Vector3,{smoothstep:sm,lerp}=T.MathUtils;
 const eye=new V(),aim=new V(),seat=new V(),mouth=new V(),hero=new V();
 stage.name='NOPE · The Last Showing';
 let disposed=false,beast,dancers,weather,props,squeeze,guest,quiet,black,caption,inside;
 let score,scoreReady;
 async function own(factory){
  const part=await factory(T,signal);
  if(disposed||signal.aborted){disposeOwned(part.object);signal.throwIfAborted();return}
  stage.add(part.object);return part;
 }
 function prepareMusic({music}={}){
  if(music===false)return;
  if(!score){
   score=registerScore(signal,new win.Audio());
   score.preload='auto';score.volume=.088;
   score.src=new URL('./arena-attack.webm',import.meta.url).href;
   scoreReady=waitForMedia(score,signal,'Could not load Arena Attack. Retry or turn Music off.');
  }
  return scoreReady;
 }
 function releaseScore(){
  releaseMedia(score);
  score=scoreReady=null;
 }
 async function prepareScene(){
  signal.throwIfAborted();
  [beast,dancers,props]=await Promise.all([own(createPredator),own(createDancers),own(makeEvidence)]);
  signal.throwIfAborted();
  weather=await createWeather(T,root,stage,signal);
  if(disposed||signal.aborted){weather.dispose();signal.throwIfAborted();return}
  if(insideFile){
   const decoder=new win.OfflineAudioContext(2,1,48000);
   inside=await decodeEventAudio(decoder,new URL(insideFile,import.meta.url),signal);
  }
  squeeze=makeFolds(T,stage);
  await primeEventTextures(world.renderer,signal,stage);
  signal.throwIfAborted();
  await Promise.all([world.compileEvent(stage),weather.warm(world.compileEvent)]);
  signal.throwIfAborted();
 }
 async function prepare(options){
  signal.throwIfAborted();
  await Promise.all([prepareScene(),prepareMusic(options)]);
  signal.throwIfAborted();
 }
 async function begin(options){
  signal.throwIfAborted();
  if(options.music!==false){
   await prepareMusic(options);
   signal.throwIfAborted();
   await score.play();
   signal.throwIfAborted();
  }else releaseScore();
  guest=options.cast[0];
  const [x,z,h]=guest.pos;
  seat.set(x,h/unit,z);
  black=marks.ownerDocument.createElement('div');
  black.style.cssText='position:absolute;inset:0;background:#000;opacity:0;pointer-events:none';
  caption=marks.ownerDocument.createElement('div');
  caption.style.cssText='position:absolute;left:50%;top:78%;transform:translateX(-50%);color:#fff4dc;font:500 30px/1.3 monospace;letter-spacing:.09em;padding:5px 19px;border-inline:2px solid #ffdfa9;text-shadow:0 2px 5px black;background:linear-gradient(90deg,#130c09aa,#130c09ef 26% 74%,#130c09aa);opacity:0';
  caption.textContent=guest.nick;
  marks.append(caption,black);root.add(stage);
  if(options.sound)quiet=playFoley(win,inside,seat);
 }
 // Keep the original track, reserving its last 14s for the departure.
 let held=false;
 function mixScore(t){
  if(!score)return;
  if(t>=68&&t<78){
   if(!held){score.volume=0;score.pause();held=true}
   return;
  }
  if(held){
   held=false;
   if(t>=78&&t<92&&!signal.aborted){
    score.currentTime=68;
    score.play().catch(e=>{if(!signal.aborted)console.warn('NOPE score resume',e)});
   }
  }
  const duck=1-.68*sm(t,50.1,52.3)*(1-sm(t,63,65.3));
  score.volume=.4*duck*(t<68?scoreFade(68-t)*(.22+.78*sm(t,4,16)):sm(t,78,79.9)*scoreFade(92-t));
 }
 function frame(t,s){
  const step=(a,b)=>sm(t,a,b),pulse=(a,b,c,d)=>step(a,b)*(1-step(c,d));
  const {x,y,z}=seat;
  const opening=step(29,39.45)*(1-step(78.2,81.94));
  const lift=step(45,51.53),swirl=Math.sin(Math.PI*lift);
  const wind=pulse(24,45,51.5,54.2);
  const flicker=pulse(9.6,9.7,9.79,9.94)+pulse(10.12,10.17,10.32,10.45)+pulse(94.08,94.19,94.34,94.59);
  const dark=pulse(10.45,16,89.8,96.35)*.69+.23*flicker;
  const feeding=pulse(45,51,64.94,65.65)*(.61+.29*Math.sin(t*4.1+.7*Math.sin(t*6)));
  beast.pose(t,seat,mouth,opening,feeding);
  // Keep blowers behind the lens for the near-row reaction shots.
  dancers.object.visible=t>=6&&t<96.6&&!(z<4.7&&((t>=26.88&&t<29)||(t>=93.47)));
  if(dancers.object.visible)dancers.update(t,mouth);
  weather.frame(t,mouth,seat,dark,wind,lift);
  props.frame(t,seat,mouth);
  hero.copy(seat).lerp(mouth,lift);
  // Keep the lift inside the crown trim when the outermost seats swing toward a wall.
  const wallBias=1.05*(1-sm(x,.8,1.6)-sm(x,16.1,16.9));
  hero.x+=swirl*(.76*Math.sin(t*2.74)+wallBias);hero.z+=swirl*.57*Math.cos(t*2.74);
  hero.y-=.32*lift;
  const blackout=Math.max(pulse(.22,.91,1.32,1.93),pulse(51.88,51.98,52.14,52.46),
   pulse(64.51,64.8,65.15,65.51),pulse(95.42,96.32,97.44,99.75));
  const identify=Math.max(pulse(1.96,2.65,4.58,5.49),pulse(26.89,27.16,28.53,28.94));
  caption.style.opacity=String(identify);
  black.style.opacity=String(blackout);
  const focus=pulse(.96,1.23,96.63,97.36);
  const exterior=shot(t,eye,aim,seat,mouth,hero,props,opening,swirl);
  const insideShot=squeeze(t,s,guest,eye,aim);
  const half=insideShot||exterior;
  mixScore(t);
  travel(s,aim,eye,Math.atan(half/eye.distanceTo(aim))*360/Math.PI,focus,focus);
  // Clip the screen side only when the virtual dolly is behind the screen.
  if(focus===1&&eye.z<.72){
   const m=ref.matrix.elements,p=ref.projectionMatrix.elements,k=.48/eye.distanceTo(aim);
   for(let i=0;i<16;i+=4)p[i+2]=k*(m[i+2]-(i===12 ? .82 : 0))-p[i+3];
   ref.projectionMatrixInverse.copy(ref.projectionMatrix).invert();
  }
  if(insideShot)return;
  const cast=[],others=[];
  for(const card of s.sprites){
   if(card.actorKey===guest.key){
    if(t>=51.44)continue;
    cast.push(card);
    if(!card.anchor)continue;
    const [,,b,px,py]=card.anchor;
    card.anchor=[hero.x,hero.z,b+(hero.y-y)*unit,px,py];
    card.alpha=(card.alpha??1)*(1-step(50.76,51.4))*(card.face?1:1-step(43.8,45));
    if(focus>.22&&card.face){card.pixelX=card.pixelY=0;card.clip=null}
    const a=swirl*(.34*Math.sin(t*5))+.76*lift;
    const k=1-.64*lift**6;
    if(lift)card.quad=card.quad.map(([u,v])=>{
     const dx=k*(u-px),dy=k*(v-py);
     return [px+dx*Math.cos(a)-dy*Math.sin(a),py+dx*Math.sin(a)+dy*Math.cos(a)];
    });
    card.bright=(card.bright??1)*(1-.21*dark+.35*lift);
   }else{
    others.push(card);
    if(!card.anchor)continue;
    const [u,v,b]=card.anchor;
    card.bright=(card.bright??1)*(1-.63*identify)*(1-.39*dark)*(1-.54*weather.shadowAt(u,v,b/unit));
    if(card.face&&card.actorKey&&focus>.01){
     // Alter snapshot cards only. The crowd simulation retains the actual seats.
     const distance=Math.hypot(x-u,z-v),phase=.43*u+.79*v;
     const lag=.15*u+.087*v+.18*Math.sin(phase);
     const looking=pulse(20.2+lag,21.24+lag,51.4,52.1)+pulse(78+lag*.3,80,87,89);
     const recoil=pulse(44.72+distance*.08,45.7+distance*.08,48.4,51.7)*Math.max(0,1-distance/5.6);
     const glance=pulse(68+distance*.09,69.15+distance*.09,77.7,78.4)+pulse(90+distance*.15,92+distance*.15,95.8,96.51);
     const near=1-sm(distance,1.3,5.3);
     const lean=Math.tanh(x-u)*(glance*near*.21+looking*.055-recoil*.29);
     if(lean||looking||recoil){
      const [,,,px,py]=card.anchor;
      const angle=lean+.045*Math.sin(phase+t*2.7)*(recoil+looking);
      const c=Math.cos(angle),sn=Math.sin(angle);
      card.anchor=[u+.14*lean,v,b+unit*(.107*looking+.15*recoil-.076*near*glance),px,py];
      card.quad=card.quad.map(([a,h])=>[px+(a-px)*c-(h-py)*sn,py+(a-px)*sn+(h-py)*c]);
     }
    }
    if((t>=68&&t<70)||(t>=93.47&&t<96.6)){
     const front=z-v;
     if(front>.4&&front<3.6&&Math.abs(x-u)<1.06)card.alpha=0;
    }
    // Preserve the other rows; only fade people on the active sightline.
    const dx=aim.x-eye.x,dz=aim.z-eye.z;
    const along=((u-eye.x)*dx+(v-eye.z)*dz)/Math.max(.01,dx*dx+dz*dz);
    if(along>0&&along<.985){
     const r=Math.hypot(u-eye.x-dx*along,v-eye.z-dz*along,b/unit+.35-lerp(eye.y,aim.y,along));
     card.alpha=(card.alpha??1)*(1-focus*(1-sm(r,.63,1.11)));
    }
   }
  }
  s.sprites=focus>.25?others.concat(cast):s.sprites.filter(o=>t<51.44||o.actorKey!==guest.key);
 }
 function close(){
  releaseScore();
  quiet?.();quiet=null;black?.remove();black=null;caption?.remove();caption=null;
  weather?.close();stage.removeFromParent();guest=null;
  // The shared runner alone releases the original occupied seat on completion.
 }
 function dispose(){
  if(disposed)return;
  disposed=true;close();inside=null;weather?.dispose();disposeOwned(stage);stage.clear();
 }
 return {duration:100,prepare,begin,frame,close,dispose,
  status:t=>t<6?'A loose kernel':t<13?'Failing power':t<21?'A cloud stands still':t<29?'First contact':t<40?'Unfolding':t<45?'Eye contact':t<52?'Taken · '+guest.nick:t<65?'Inside':t<70?'Silence':t<78?'What fell back':t<89?'Into the cloud':'The empty seat'};
}
