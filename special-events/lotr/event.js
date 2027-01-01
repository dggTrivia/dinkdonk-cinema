import {disposeOwned} from '../../shared/event-dispose.js';
import {prepareWhite} from './costume.js';
import {makePlates,coverRoom} from './plates.js';
import {makePortrait,withGuestTint} from './portrait.js';
import {createScore} from './score.js';
import {roomSound} from './sound.js';

const labels = {
  opening: 'Two knocks',
  departure: 'Walking to the rear door',
  seam: 'Crossing the threshold',
  'return-seam': 'Back in the cinema',
  answer: 'Waiting for the answer',
  reveal: 'RATTED the White',
  'return-walk': 'Returning to the reserved seat',
  'white-seat': 'At the original seat',
};
const clamp = (x, low=0, high=1) => Math.min(high, Math.max(low, x));
const smooth = (a, b, x) => { const p = clamp((x-a)/(b-a)); return p*p*(3-2*p); };
const HEIGHT = Math.sqrt(5400);
const MEDIA_STALL_SECONDS = 16;
const MEDIA_END_GRACE_SECONDS = 24;

export function createEvent({T, root, win, world, signal, travel}) {
  const doc = win.document;
  const stage = new T.Group();
  stage.name = 'LOTR Balrog · auditorium stage';
  const pane = doc.createElement('canvas');
  pane.setAttribute('aria-hidden', 'true');
  pane.dataset.lotrPlate='';
  pane.width = 1920;
  pane.height = 1080;
  pane.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:2000;pointer-events:none;display:none';
  const raster = pane.getContext('2d');
  if (!raster) throw Error('The cinema picture canvas is unavailable.');
  const bloom = doc.createElement('div');
  bloom.setAttribute('aria-hidden', 'true');
  bloom.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1999;opacity:0';
  const fill = new T.Mesh(new T.PlaneGeometry(1.13,1.74),new T.MeshBasicMaterial({
    color:new T.Color(4.7,4.8,5.0), transparent:true, opacity:0, depthWrite:false, side:T.DoubleSide
  }));
  const wedge = new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{power:{value:0}},
    vertexShader:'varying vec2 uvAt;void main(){uvAt=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 uvAt;uniform float power;void main(){float t=uvAt.y;float side=1.-smoothstep(.12+.23*t,.23+.25*t,abs(uvAt.x-.5));gl_FragColor=vec4(.86,.91,1.,power*side*pow(t,2.));}',
    transparent:true,depthWrite:false, blending:T.AdditiveBlending,side:T.DoubleSide
  }));
  wedge.rotation.x = -Math.PI/2;
  wedge.scale.set(2.3,4.4,1);
  const portrait=makePortrait(T,win);
  const audio=roomSound(doc,signal);
  const score=createScore(doc,signal);
  let returnAt=null;
  const plates=makePlates(win,signal);
  stage.add(fill,wedge,portrait.pivot);

  let guest, which=0, phase='opening', at=0, firstFrame=true;
  let done=false, closed=false, disposed=false, seatApproach=false, doorClosed=false, seated=false;
  let mediaProgressAt=0, mediaPosition=0, mediaFailure;
  let doorAt, alreadyHeld=false, seatView, lastTime=0;
  let previous=null, driftFocus, driftEye, currentShot=null, lastX=-1, departDoorOpened=false;
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const vec = ([x,z,y]) => v(x,y/HEIGHT,z);
  const actorFloor = info => vec(info.pos);

  function setPhase(key,time) {
    if(key==='return-seam')audio.start('Return',time);
    phase=key;
    at=time;
  }
  function aim(s, eye, focus, time, shot, fov=44, mix=1) {
    const dt=clamp(time-lastTime, .001,.18);
    const snap=shot!==currentShot || !driftEye;
    currentShot=shot;
    if (snap) {
      driftEye=eye.clone();
      driftFocus=focus.clone();
    } else {
      driftEye.lerp(eye,1-Math.exp(-dt*4.8));
      driftFocus.lerp(focus,1-Math.exp(-dt*6.6));
    }
    travel(s,driftFocus,driftEye,fov,mix,1);
  }
  function seatCamera(s,time,mix=1) {
    const floor=vec(seatView);
    aim(s,floor.clone().add(v(.70,1.26,-1.68)),floor.clone().add(v(.15,.49,.03)),time,'seat',42,mix);
  }
  function doorCamera(s,info,time,follow=false) {
    const x=(info.knobs?.hinge_x?.[0]+info.knobs?.hinge_x?.[1])/2 || 1.45;
    const depth=follow?Math.min(info.doorPlane,info.pos[1]):info.doorPlane;
    const followAmount=follow?smooth(.30,1.45,info.doorPlane-depth):0;
    aim(s,v(x+.025,1.04-.08*followAmount,Math.min(info.doorPlane-2.92,depth-2.67)),
      v(x,.92-.39*followAmount,info.doorPlane+(depth-info.doorPlane)*followAmount),time,'door',41.5);
  }
  function movingCamera(s,info,time,returning) {
    const floor=actorFloor(info);
    const pan=v(0,0,0);
    const delta=previous ? floor.clone().sub(previous) : pan;
    previous=floor.clone();
    if(delta.lengthSq()>.000001 && Math.abs(delta.x)>.008)lastX=delta.x<0?-1:1;
    // The left seating bank shares the passage's footprint. Use the room's
    // native height threshold so the camera follows the correct level.
    const tunnel=floor.x<2.65&&floor.z>8.65&&info.pos[2]<10;
    const directed=tunnel?v(0,0,returning?-1:1):
      (delta.lengthSq()>.00001 ? v(delta.x,0,delta.z).normalize() : v(lastX,0,0));
    // The real passage bends beneath a seat bank. The practical tunnel angle
    // arrives behind the same walker once the post occludes the walk.
    if (tunnel) {
      if (!returning && floor.z>=info.doorPlane) {
        doorCamera(s,info,time);
      } else {
        // Keep a full portrait of clearance even at the mouth of the passage.
        // Ease into the locked door shot while the walker is still approaching.
        const lock=returning?0:smooth(info.doorPlane-2.55,info.doorPlane,floor.z);
        const z=Math.min(floor.z-(returning?1.82:1.85),13.0);
        const x=1.45+clamp((floor.x-1.45)*.42, -.14,.39);
        const eye=v(x,1.13,z);
        const f=floor.clone().add(v(0,.61,returning?.12:.42));
        if(lock>0){
          const center=(info.knobs?.hinge_x?.[0]+info.knobs?.hinge_x?.[1])/2 || 1.45;
          eye.lerp(v(center+.025,1.04,info.doorPlane-2.92),lock);
          f.lerp(v(center,.92,info.doorPlane),lock);
        }
        aim(s,eye,f,time,'passage',47-5.5*lock);
      }
      return;
    }
    const eye=floor.clone().addScaledVector(directed,-1.72).add(v(.47,1.11,-.75));
    eye.x=clamp(eye.x,.55,16.91);
    eye.z=clamp(eye.z,.52,14.22);
    aim(s,eye,floor.clone().add(v(.015,.43,.025)),time,'walk',49);
  }
  function light(s, info, t) {
    const z = info.doorPlane;
    const opened = clamp(info.doorAngle / .70);
    const reduced = guest.reducedFlash;
    const slit = smooth(0, .9, t)*(1-smooth(2.8,5.2,t));
    const peak = smooth(.82, 1.52, t)*(1-smooth(1.7,3.55,t));
    const through = opened * (1-smooth(2.1,4.25,t));
    fill.position.set(1.45,.91,z+.075);
    fill.material.opacity=clamp(through*.94);
    fill.visible=fill.material.opacity>.001;
    wedge.position.set(1.45,.017,z-2.16);
    wedge.material.uniforms.power.value=.76*through+.17*slit;
    const strength=peak*(reduced?.06:.91);
    bloom.style.background='radial-gradient(ellipse 39% 59% at 50% 47%, #fffef8 0%, #f5faff 19%, #d5e8ffa0 39%, #9db7f314 75%, transparent 99%)';
    bloom.style.opacity=String(strength);
    for(const sprite of s.sprites){
      if(!sprite.anchor || !sprite.face)continue;
      const d=Math.hypot(sprite.anchor[0]-1.45,sprite.anchor[1]-z);
      sprite.bright+=through*.38*(1-smooth(.4,4.0,d));
    }
  }
  function stopLight() {
    fill.visible=false;
    wedge.material.uniforms.power.value=0;
    bloom.style.opacity='0';
  }
  async function prepare(options={}) {
    signal.throwIfAborted();
    await Promise.all([
      prepareWhite(win,signal).then(white=>{
        if(signal.aborted) {
          white.close();
          signal.throwIfAborted();
        }
        portrait.setCostume(white);
      }),
      audio.prepare(),
      score.prepare(options.music!==false),
      ...plates.map(plate=>plate.prepare()),
      world.compileEvent(stage),
    ]);
    signal.throwIfAborted();
  }

  function plateJob(job) {
    if(!job.scaled)return job;
    // The atlas crop is already 4×. Scale logical dimensions and translations
    // together so a CSS pose lands in the same place on the larger canvas.
    const scale=4;
    const css=frame=>{
      if(!frame.tf||frame.tf==='none')return frame;
      const transform=new win.DOMMatrix(frame.tf);
      transform.e*=scale;
      transform.f*=scale;
      return {...frame,tf:transform.toString()};
    };
    return {...job,w:job.w*scale,h:job.h*scale,origin:job.origin?.map(value=>value*scale),
      frames:job.frames.map(css),seek:job.seek?time=>css(job.seek(time)):null};
  }

  async function begin(options) {
    signal.throwIfAborted();
    guest=options;
    if (!guest.valid()) throw Error('The selected guest or original seat changed.');
    seatView=guest.info().pos;
    let job=await win.GLEmotes?.emoteFrames(guest.emote,false,guest.position || null);
    signal.throwIfAborted();
    if(!guest.valid()) throw Error('The selected guest or original seat changed.');
    if(!job?.frames?.length || !(job.w>0&&job.h>0))
      throw Error('The selected guest’s portrait is unavailable.');
    // The live loader can return the entire Chatting strip outside a chat
    // message. Resolve the same four poses used by the auditorium's tunnel.
    if(job.scaled?.sourceFile==='6b18824861ed5.png' && job.w===320 && job.frames.length===1){
      const strip=job.frames[0], sw=strip.sw/10;
      job={...job,w:32,origin:[16,16],frames:[0,1,2,3].map(i=>
        ({...strip,sx:i*sw,sw,ms:75}))};
    }
    job=withGuestTint(job,guest.tint);
    portrait.setCast(job);
    const playerJob={...plateJob(job),emote:guest.emote};
    const sound=guest.sound!==false;
    await score.select(guest.music!==false);
    if(!guest.valid())throw Error('The selected guest or original seat changed.');
    audio.setEnabled(sound);
    for(const plate of plates)plate.setCast(playerJob,sound);
    const room=doc.getElementById('stage');
    if(!room)throw Error('The auditorium stage is unavailable.');
    root.add(stage);
    room.append(bloom,pane);
    stopLight();
  }
  let uncover;
  function startPlate(time){
    audio.halt();
    const active=plates[which];
    pane.style.display='block';
    uncover ??= coverRoom(world);
    raster.fillStyle='#080606';
    raster.fillRect(0,0,pane.width,pane.height);
    if(active.video.currentTime!==0)active.video.currentTime=0;
    mediaProgressAt=time;
    mediaPosition=0;
    active.draw(raster,0,pane.width,pane.height);
    active.video.play().catch(error=>{
      if(!closed&&!signal.aborted)mediaFailure=error;
    });
    setPhase('plate',time);
  }
  function frame(time,s){
    if(!guest.valid())throw Error('The selected guest or original seat changed.');
    if(firstFrame){
      firstFrame=false;
      audio.start('Departure',time);
      score.opening();
    }
    const walkingLoop=phase==='departure'&&!departDoorOpened?[17.22,19.75]:
      phase==='return-walk'&&!seated?[29.07,31.70]:null;
    audio.follow(time,walkingLoop);
    if(returnAt!==null)score.follow(169+time-returnAt,time,phase==='white-seat'?time-at:null);
    let info=guest.info();
    // Other guests can use the same door. Only our walker owns this cue.
    if(phase==='departure' && !departDoorOpened && info.atThreshold && info.doorAngle>.009){
      departDoorOpened=true;
      audio.align(time,21.10);
    }
    if(phase==='opening'){
      seatCamera(s,time,.72+.28*smooth(0,1.05,time));
      if(time>=4){
        if(!guest.depart(()=>{doorClosed=true;}))throw Error('Guest became unavailable before the walk.');
        setPhase('departure',time);
      }
    } else if(phase==='departure'){
      movingCamera(s,info,time,false);
      if(doorClosed)setPhase('seam',time);
    } else if(phase==='seam'){
      doorCamera(s,info,time);
      if(time-at>=.08){
        if(!guest.hide())throw Error('Guest was unavailable at the handoff.');
        startPlate(time);
      }
    } else if(phase==='plate'){
      if(mediaFailure)throw mediaFailure;
      const active=plates[which];
      doorCamera(s,info,time);
      const currentTime=active.video.currentTime;
      score.follow((which===0?0:50)+currentTime,time);
      if(currentTime>mediaPosition+.012){
        mediaPosition=currentTime;
        mediaProgressAt=time;
      }
      active.draw(raster,currentTime,pane.width,pane.height);
      if(active.video.ended){
        active.dispose();
        if(++which < plates.length)startPlate(time);
        else {
          uncover?.();
          uncover=null;
          pane.style.display='none';
          returnAt=time;
          setPhase('return-seam',time);
        }
      } else if(time-mediaProgressAt>MEDIA_STALL_SECONDS||time-at>active.video.duration+MEDIA_END_GRACE_SECONDS){
        throw Error('The interior playback stalled.');
      }
    } else if(phase==='return-seam'){
      if(time-at<2.2)doorCamera(s,info,time);
      else seatCamera(s,time);
      if(time-at>=5.6)setPhase('answer',time);
    } else if(phase==='answer'){
      doorCamera(s,info,time);
      const lead=3.2;
      light(s,info,Math.max(0,time-at-lead+.75));
      if(time-at>=lead){
        const hold=4.4;
        if(!guest.returnGuest(()=>{seated=true;},hold))throw Error('Original seat or walker unavailable.');
        doorAt=time;
        setPhase('reveal',time);
        info=guest.info();
      }
    } else if(phase==='reveal'){
      doorCamera(s,info,time,true);
      light(s,info,time-doorAt+.57);
      if(!alreadyHeld&&info.pos[1]<14.52){
        alreadyHeld=true;
        guest.holdWalker(1.05);
      }
      if(time-at>8.9||info.pos[1]<12.25){
        stopLight();
        setPhase('return-walk',time);
      }
    } else if(phase==='return-walk'){
      // Show the still-reserved empty chair, then hold this angle through arrival.
      if(!seatApproach && Math.hypot(info.pos[0]-seatView[0],info.pos[1]-seatView[1])<2.15
        && Math.abs(info.pos[2]-seatView[2])<HEIGHT){
        seatApproach=true;
      }
      if(seatApproach)seatCamera(s,time);
      else movingCamera(s,info,time,true);
      if(seated){
        audio.align(time,31.94);
        setPhase('white-seat',time);
      }
    } else if(phase==='white-seat'){
      const windowTime=time-at;
      seatCamera(s,time,1-.99*smooth(4,6,windowTime));
      if(windowTime>=4.9 && windowTime<5.66) {
        const fade=Math.sin(smooth(4.9,5.66,windowTime)*Math.PI);
        bloom.style.background='radial-gradient(ellipse at 50% 50%,#fff1d52a,transparent 44%)';
        bloom.style.opacity=String(fade);
      }

      if(windowTime>=6){
        stopLight();
        done=true;
      }
    }
    if(phase!=='plate'&&phase!=='opening'&&phase!=='white-seat'&&time-at>50)
      throw Error('The guest could not reach the next aisle landmark.');
    if(driftEye)portrait.draw(info,time,driftEye,doorAt!=null);
    s.lotrPerspective=true;
    // Only keep the foot shadow while walking. Keep the original seat assigned
    // to this walker so no new arrival can fill it during the trip.
    s.sprites=s.sprites.filter(sprite=>sprite.actorKey!==info.key||
      (sprite.kind===1&&!info.sitting&&!info.hidden));
    // Keep the live guest in place. Fade only cards that pass the lens.
    if(driftEye)for(const sprite of s.sprites){
      if(!sprite.actorKey||!sprite.anchor||sprite.actorKey===info.key)continue;
      const [x,z,h]=sprite.anchor;
      const distance=Math.hypot(x-driftEye.x,z-driftEye.z,(h/HEIGHT+.43-driftEye.y)*.62);
      sprite.alpha=(sprite.alpha??1)*smooth(1.26,2.00,distance);
    }
    lastTime=time;
  }
  function close(completed) {
    if(closed)return;
    closed=true;
    try{
      uncover?.();
      uncover=null;
      score.stop();
      pane.remove();
      bloom.remove();
      stage.removeFromParent();
      for(const plate of plates)plate.video.pause();
      audio.halt();
    }finally{
      const actor=guest;
      guest=null;
      actor?.restore(completed&&done);
    }
  }

  function dispose() {
    if(disposed)return;
    disposed=true;
    try{close(false)}finally{
      for(const plate of plates)plate.dispose();
      score.dispose();
      audio.close();
      portrait.close();
      disposeOwned(stage);
      pane.width=pane.height=0;
    }
  }

  function status() {
    return phase==='plate' ? (which===0?'Through the passage':'At the bridge') : labels[phase];
  }

  // The live door, video clocks and reserved-seat callback determine the end.
  return {prepare,begin,frame,status,close,dispose,duration:()=>done?0:Infinity};
}
