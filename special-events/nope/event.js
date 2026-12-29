import {decodeEventAudio,registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';
// Set to a local relative filename when the 16 s interior recording arrives.
const insideFile=null;
import {makeFolds} from './folds.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {primeEventTextures} from '../../shared/event-model.js';
import {createPredator} from './predator.js';
import {createDancers} from './dancers.js';
import {createWeather} from './weather.js';
import {makePassage,makeEvidence} from './evidence.js';
import {playFoley} from './foley.js';

const unit=Math.sqrt(5400);
export function createEvent({T,root,world,win,signal,travel,marks,ref}){
 const stage=new T.Group(),V=T.Vector3,{smoothstep:sm,lerp,clamp}=T.MathUtils;
 const eye=new V(),aim=new V(),seat=new V(),mouth=new V(),hero=new V(),point=new V();
 stage.name='NOPE · The Last Showing';
 let disposed=false,beast,dancers,weather,props,passage,squeeze,guest,quiet,black,caption,inside;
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
   score.preload='auto';score.volume=.4;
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
  [beast,dancers]=await Promise.all([own(createPredator),own(createDancers)]);
  signal.throwIfAborted();
  weather=await createWeather(T,root,stage,signal);
  if(disposed||signal.aborted){weather.dispose();signal.throwIfAborted();return}
  if(insideFile){
   const decoder=new win.OfflineAudioContext(2,1,48000);
   inside=await decodeEventAudio(decoder,new URL(insideFile,import.meta.url),signal);
  }
  props=makeEvidence(T,stage);passage=makePassage(T,stage);squeeze=makeFolds(T,stage);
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
  if(options.sound)quiet=playFoley(win,inside);
 }
 function frame(t,s){
  const step=(a,b)=>sm(t,a,b),pulse=(a,b,c,d)=>step(a,b)*(1-step(c,d));
  const {x,y,z}=seat,dir=x<9.3?1:-1;
  const opening=step(26,35.3)*(1-step(67.22,70.55));
  const lift=step(39,45.4),swirl=Math.sin(Math.PI*lift);
  const lock=step(18.35,26),exit=step(70.45,75.4);
  const wind=pulse(16,40,45.3,49);
  const dark=pulse(4.6,12,75.8,78.5)*.72;
  const bite=pulse(39.7,45,59.1,62.3);
  const feeding=bite*(.64+.36*Math.sin(t*4.1+.7*Math.sin(t*6)));
  const foldedX=9.3+dir*2.1;
  mouth.set(lerp(foldedX-dir*23*(1-step(15.5,21.3)),x,lock)+exit*9.28,
   10.4+.17*Math.sin(t*1.23)+.62*opening+.21*feeding+exit*27.5,
   lerp(10.9,z,lock)+1.35*(1-lock)*Math.cos(t*.89)+exit*11.55);
  beast.object.position.copy(mouth);
  beast.object.rotation.set(-.07+.045*Math.cos(t*.92),-.09*dir+.15*Math.sin(t*.46),dir*(.13*(1-lock)-.25*exit)+.027*Math.sin(t*1.4));
  beast.object.visible=(t>=1.02&&t<1.28)||(t>15.5&&t<75.96);
  beast.update(t,opening,feeding);
  dancers.object.visible=t>=1.12&&t<78.6;
  dancers.update(t,1-step(16.6,21.5)+step(76.4,78.5));
  weather.frame(t,mouth,seat,dark,wind,lift);
  props.frame(t,seat,mouth);
  hero.copy(seat).lerp(mouth,lift);
  hero.x+=swirl*.79*Math.sin(t*3.24);hero.z+=swirl*.57*Math.cos(t*3.24);
  hero.y-=.23*lift;
  const blackout=Math.max(pulse(.22,.91,1.32,1.93),pulse(47.26,47.57,47.8,48.33),
   pulse(50.34,50.49,50.58,50.82),pulse(57.43,58,58.68,59.3),pulse(77.53,78.34,79.31,81.48));
  const identify=Math.max(pulse(1.84,2.28,4.11,4.75),pulse(23.72,24.07,25.46,25.95));
  caption.style.opacity=String(identify);
  black.style.opacity=String(blackout);
  const focus=pulse(.96,1.23,78.63,79.29);
  let half=1;
  const closeSeat=(height,range)=>{
   aim.set(x,y+height,z-.08);
   eye.set(x+.52*dir,y+1.53,Math.max(.76,z-range));
  };
  if(t<4.9){
   closeSeat(.45+.32*step(2,4),2.8);half=1.3-.58*step(0,4.4);
  }else if(t<10.8){
   // Track along the first row while the blowers are still running.
   const u=step(5,11);
   aim.set(6.4+3.2*u,1.65,2.65);eye.set(5.65+2.85*u,1.76,-2.68);half=2.19;
  }else if(t<18.65){
   const u=step(10.8,14.9);
   eye.set(8.55,2.14,4.6);aim.set(9.9,3.1+7.1*u,10.15);half=3.15+1.34*u;
  }else if(t<23.7){
   aim.set(9.3,6.14,9.4);eye.set(7.1,2.35,1.07);half=6.68;
  }else if(t<26){
   closeSeat(.43,2.47);half=1.03-.25*step(23.7,26);
  }else if(t<36.6){
   // One uninterrupted full-span reveal. Frame independently of the seat row.
   aim.copy(mouth);aim.y+=.42*opening;
   eye.set(x+dir*1.28,4.35+1.1*opening,z-11.4);
   half=3.28+2.53*step(26,34.1);
  }else if(t<39.35){
   // The seated guest looks almost vertically up into the aperture.
   const push=step(36.6,39.35);
   aim.copy(mouth);aim.y-=.48;
   eye.set(x,y+1.1+push*.85,z-.91);
   half=3.46-1.78*push;
  }else if(t<45.56){
   const u=step(39.35,43.74);
   aim.copy(hero);aim.y+=.52+.68*u;
   eye.set(x+dir*(1.36+1.54*u),y+2.17+3.3*u,z-5.45);
   half=2.26+1.12*swirl+.47*u;
  }else if(t<47.6){
   closeSeat(.25,2.9);half=1.21;
  }else if(t<58.4){
   half=2.32;
  }else if(t<61.85){
   aim.copy(mouth);aim.y-=.55;
   eye.set(x,mouth.y-5,z-.67);half=1.11+.85*step(58.4,61.85);
  }else if(t<64.14){
   const u=step(61.85,64.14);
   aim.copy(props.watch.position);eye.copy(aim).add(point.set(.57*dir,1.08,-2.24));
   half=1.36-.72*u;
  }else if(t>=76.4){
   closeSeat(.25,2.9);half=1.03+.25*step(76.4,78.4);
  }else if(t<66.7){
   aim.set(x,y+.096,z-.13);
   eye.set(x+.31*dir,y+1.15,z-.78);half=.45-.16*step(64.14,66.7);
  }else{
   eye.set(x,4.4,z-11.8);
   aim.copy(mouth);aim.y+=.45;
   if(t>74.48)aim.lerp(point.set(x+9.28,38.1,z+11.42),step(74.48,75.92));
   half=eye.distanceTo(aim)*(.425-.14*step(69,74));
  }
  passage.frame(t,eye,aim);
  const insideShot=squeeze(t,s,guest,eye,aim);
  if(insideShot)half=.69;
  travel(s,aim,eye,Math.atan(half/eye.distanceTo(aim))*360/Math.PI,focus,focus);
  // Clip the screen side only when the virtual dolly is behind the screen.
  if(focus===1&&eye.z<.72){
   const m=ref.matrix.elements,p=ref.projectionMatrix.elements,k=.48/eye.distanceTo(aim);
   for(let i=0;i<16;i+=4)p[i+2]=k*(m[i+2]-(i===12 ? .82 : 0))-p[i+3];
   ref.projectionMatrixInverse.copy(ref.projectionMatrix).invert();
  }
  if(t>=47.6&&t<58.4){if(!insideShot)s.sprites=[];return}
  const cast=[],others=[];
  for(const card of s.sprites){
   if(card.actorKey===guest.key){
    if(t>=45.4)continue;
    cast.push(card);
    if(!card.anchor)continue;
    const [,,b,px,py]=card.anchor;
    card.anchor=[hero.x,hero.z,b+(hero.y-y)*unit,px,py];
    card.alpha=(card.alpha??1)*(1-step(44.66,45.36))*(card.face?1:1-step(37,39));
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
    // Preserve the other rows; only fade people on the active sightline.
    const dx=aim.x-eye.x,dz=aim.z-eye.z;
    const along=((u-eye.x)*dx+(v-eye.z)*dz)/Math.max(.01,dx*dx+dz*dz);
    if(along>0&&along<.985){
     const r=Math.hypot(u-eye.x-dx*along,v-eye.z-dz*along,b/unit+.35-lerp(eye.y,aim.y,along));
     card.alpha=(card.alpha??1)*(1-focus*(1-sm(r,.44,.97)));
    }
   }
  }
  s.sprites=focus>.25?others.concat(cast):s.sprites.filter(o=>t<45.4||o.actorKey!==guest.key);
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
 return {duration:82,prepare,begin,frame,close,dispose,
  status:t=>t<5?'A loose kernel':t<16?'A cloud stands still':t<26?'Overhead':t<36.6?'Unfolding':t<45.5?'Taken · '+guest.nick:t<61.85?'Inside':t<66.7?'What fell back':t<76.4?'Into the cloud':'The empty seat'};
}
