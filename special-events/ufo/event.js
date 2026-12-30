import {createRoom} from './ufo-room.js';
import {loadShip} from './ufo-ship.js';
import {createFX} from './ufo-fx.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {primeEventTextures} from '../../shared/event-model.js';

function flightSound(){
 const ac=new AudioContext();
 ac.resume().catch(()=>{});
 const out=ac.createGain();out.gain.value=1.45;out.connect(ac.destination);
 function sweep(at,f,end,len,level,type='sine',vibrato=0){
  const osc=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime+at;
  osc.type=type;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+len);
  if(vibrato){
   const mod=ac.createOscillator(),depth=ac.createGain();
   mod.frequency.setValueAtTime(3,t);mod.frequency.linearRampToValueAtTime(12,t+len);
   depth.gain.value=vibrato;mod.connect(depth).connect(osc.frequency);
   mod.start(t);mod.stop(t+len)
  }
  const g=gain.gain;
  g.setValueAtTime(0,t);g.linearRampToValueAtTime(level,t+len*.18);g.setValueAtTime(level*.72,t+len*.63);g.exponentialRampToValueAtTime(.0001,t+len);
  osc.connect(gain).connect(out);osc.start(t);osc.stop(t+len)
 }
 sweep(0,53,86,18,.068,'triangle',2);
 sweep(1,103,72,17,.038,'sine',3);
 sweep(.2,615,126,4,.039,'sine',16);
 for(const at of [4,5.45,6.9,8.35,9.55,9.78])sweep(at,at>9?1160:840,620,.26,.032);
 sweep(10.4,75,220,1.6,.064,'triangle',11);
 sweep(11.5,96,756,6.5,.058,'sine',16);
 sweep(13.8,143,1500,4.1,.036,'triangle',8);
 sweep(17.85,560,60,.36,.12);
 // Behind the closed iris: a double squeak, a thud and an awkward pause.
 sweep(18.64,112,620,.21,.087,'triangle',24);
 sweep(18.87,709,165,.36,.099,'sine',49);
 sweep(19.33,120,800,.25,.066,'sine',28);
 sweep(19.69,190,42,.32,.13,'triangle',18);
 sweep(20.85,870,111,5.15,.066,'sine',22);
 sweep(25.94,147,43,.33,.102,'triangle');
 sweep(26.28,198,101,.18,.044);
 sweep(27,71,142,4.7,.051,'triangle',3);
 sweep(29,155,1260,2.5,.045,'sine',30);
 return ()=>ac.close().catch(()=>{})
}

export function createEvent({T,root,world,travel,signal}){
 const V=T.Vector3,unit=Math.sqrt(5400),{smoothstep,lerp,clamp}=T.MathUtils;
 const rig=new T.Group(),ship=new T.Group(),source=new V(),spot=new V();
 const guestAnchor=new V(),guestCenter=new V(),target=new V(),eye=new V(),sight=new V();
 rig.name='Lab · Alien Abduction';rig.visible=false;rig.add(ship);
 let run,preparing,room,fx,disposed=false;
 function prepare(){
  return preparing??=warm();
 }
 async function warm(){
   signal?.throwIfAborted();
   const animate=await loadShip(T,ship,signal);
   signal?.throwIfAborted();
   if(disposed){disposeOwned(ship);return}
   room=await createRoom(T,rig,signal);
   signal?.throwIfAborted();
   if(disposed){disposeOwned(rig);return}
   fx=createFX(T,root,rig);
   // Upload maps before starting the show. Shader compilation alone defers
   // the sky texture and its mipmaps until the first audience cut.
   await primeEventTextures(world.renderer,signal,rig);
   if(disposed)return;
   await Promise.all([
    world.compileEvent(rig),
    fx.warm(world.compileEvent)
   ]);
   signal?.throwIfAborted();
   return animate;
 }
 async function begin(options){
  const guest=options.cast[0];
  const current=run={guest,options,seat:guest.pos.slice()};
  const animate=await prepare();
  if(disposed||run!==current||signal?.aborted)return;
  current.animate=animate;
  root.add(rig);
  fx.show();
  if(options.sound)try{current.quiet=flightSound()}catch(e){console.warn(e)}
 }
 function frame(t,s){
  const {guest,seat:[x,z,h],options,animate}=run;
  const y=h/unit,side=x<9.3?1:-1,step=(a,b)=>smoothstep(t,a,b);
  const entry=step(0,4),lock=step(6.8,10);
  const depart=clamp((t-28.52)/1.82,0,1)**2;
  const focus=step(0,1.88)*(1-step(31.12,33)),dark=step(.4,4)*(1-step(28,32.8));
  const scan=step(3.9,4.55)*(1-step(10,11.5));
  const beam=step(10.7,12.7)*(1-step(17.65,18.38))+step(20.5,21.45)*(1-step(26.25,28));
  const open=step(10,11.95)*(1-step(17.97,18.53))+step(20.32,21.3)*(1-step(27,28.55));
  const take=step(13.15,18.05),drop=step(21,26),lift=take-drop;
  const bounce=step(26,26.25)-step(26.25,26.68);
  const kick=step(19.62,19.76)-step(19.76,20.2);
  const probe=clamp((t-4)/6,0,1);
  const cx=lerp(9.3+side*1.45*Math.sin(probe*6.28),x,lock);
  const cz=lerp(z<9?10.8-5*probe:5.8+5*probe,z,lock);
  const cy=y+(cz-z)*.155;
  const bank=.13*(1-entry)-.19*depart;
  rig.visible=true;
  // The witness shots cover both changes to the auditorium shell.
  const reverse=step(2.19,4.08);
  const reaction=t>=30.35;
  ship.visible=t>=2.19&&!reaction;
  ship.scale.setScalar(1.26);
  // Stay above the 6.9 m lining while drifting in from high above the back rows.
  const hoverY=8.72+.23*smoothstep(cz,3.1,14.5);
  ship.position.set(cx+side*(6.4*(1-entry)+5.5*depart),
   hoverY+4.6*(1-entry)+14*depart+.072*Math.sin(t*1.88)+.14*kick,
   cz+3.35*(1-entry)+1.4*depart);
  ship.rotation.set(.025*Math.sin(t*1.43)-.22*depart,.29*t+.45*entry+depart,
   side*bank+.019*Math.sin(t*2)+kick*.072);
  room(t>=2.03&&t<30.94,dark,ship.position,beam);
  animate(t,open,Math.max(scan*.34,beam));
  source.set(0,-.46*ship.scale.x,0).applyQuaternion(ship.quaternion).add(ship.position);
  const drift=(1-lock)*.77*Math.cos(probe*10);
  spot.set(cx+(1-lock)*2.6*Math.sin(probe*10),cy+drift*.155,cz+drift);
  fx.frame(t,source,spot,scan,beam,dark,lift);

  const tremor=(step(12.5,13.2)-step(13.2,14.6))*Math.sin(t*32);
  const sway=Math.sin(lift*Math.PI);
  // Let Glorp peek above the seat back, then settle as the camera pulls out.
  const peek=.22*step(23.65,25.7)*(1-step(27.12,28.62));
  const rise=lift*(source.y-y-.23)+.084*bounce+peek;
  const guestScale=1-.4*lift**5;
  guestAnchor.set(lerp(x,source.x,lift)+.024*tremor+.105*sway*Math.sin(t*3),
   y+rise,lerp(z,source.z,lift));
  guestCenter.copy(guestAnchor);guestCenter.y+=.4*guestScale;

  // Frame the rows and open sky together, follow the guest toward the iris,
  // then let the saucer climb out of the wide shot.
  const front=1-smoothstep(cz,3.3,6.8);
  const entryFollow=.36*(1-step(28.35,28.6));
  target.set(lerp(cx,ship.position.x,entryFollow),lerp(cy+.55,hoverY+.55,.52-.046*front)+.68*(1-entry),
   lerp(cz,ship.position.z,entryFollow));
  eye.set(cx+side*(2.25-1.1*front),cy+2.4+1.12*front,cz-7.25);
  let halfHeight=4.96+.38*front-.18*(cy-1.6)+.95*(1-entry);
  const track=step(13.8,16.9)*(1-step(23.65,25.85));
  const iris=step(15.55,17.79)*(1-step(21.7,23.8));
  const holdIris=step(14.1,16.5)*(1-step(22.3,24.4));
  target.lerp(guestCenter,track).lerp(source,track*(.42*holdIris+.24*iris));
  target.y+=track*(.22*holdIris+.16*iris);
  eye.lerp(new V(guestAnchor.x+side*(2.05-1.2*front),y+2.16+1.5*lift+1.14*front,
   guestAnchor.z-5.15),track);
  halfHeight=lerp(halfHeight,lerp(2.33,2.56,iris),track);

  // Give the rim headroom when the shot passes from the wide to the lift.
  const rising=step(13.2,14.82)*(1-step(15.35,16.7));
  target.y+=(.28+.5*front)*rising;
  halfHeight+=(.5+.36*front)*step(13.65,15.25)*(1-step(16.15,17.35));
  halfHeight+=.49*step(21.95,23.1)*(1-step(23.45,24.5));
  const landing=step(23.25,25.84)*(1-step(27.15,28.82));
  target.lerp(guestCenter,landing);
  // Look down over the foreground seat back as Glorp settles into the row.
  eye.lerp(new V(x+side*(.46+.18*front),y+1.83,Math.max(.53,z-3.05)),landing);
  halfHeight=lerp(halfHeight,1.14,landing);
  // Pick a real audience member near the centre aisle once. A tight downward
  // view keeps every wall outside the frame during both shell visibility changes.
  if(!run.witness){
   let best=Infinity;
   for(const o of s.sprites){
    if(!o.face||!o.anchor||!o.actorKey)continue;
    const [u,v,b]=o.anchor;
    const score=Math.hypot(u-9.3,v-8.9)+(u<3||u>14.5||v>11.9?10:0)+(o.actorKey===guest.key?1.1:0);
    if(score>=best)continue;
    best=score;run.witnessKey=o.actorKey;run.witness=new V(u,b/unit+.36,v);
   }
   run.witness??=new V(x,y+.36,z);
  }
  if(t<4.3||reaction){
   const portrait=run.witness;
   const centre=portrait.clone();
   const drift=reaction?step(30.35,31.12):step(1.6,2.3);
   // A sparse room can leave only a perimeter seat. Keep the change
   // behind the lens by looking inward along that row.
   const sign=portrait.x<3?-1:1;
   const offset=new V(sign*(1.52-.19*drift),2.12,portrait.z>11.9?1.37:-1.37);
   if(reaction||t<2.19){
    target.copy(centre);eye.copy(centre).add(offset);
    halfHeight=.88-.09*drift;
   }else{
    // Tilt from the witness to the visitor above the auditorium walls.
    // If the only witness is beside a wall, cut to an interior row
    // before the tilt instead of orbiting through the cutaway.
    if(portrait.x<3||portrait.x>14.5||portrait.z>11.9){
     centre.set(9.3,cy+.4,cz);offset.set(1.4,2.12,-1.37);
    }
    target.lerp(centre,1-reverse);
    eye.lerp(centre.add(offset),1-reverse);
    halfHeight=lerp(.79,halfHeight,reverse);
   }
  }
  travel(s,target,eye,2*Math.atan(halfHeight/eye.distanceTo(target))*180/Math.PI,focus,focus);

  // The front rows need a longer lens. Move the near plane to the audience
  // side of the film screen while the camera is behind it. The projection
  // resets on each travel call and the director restores it on Stop.
  if(focus===1&&eye.z<.72){
   const ref=root.getObjectByName('RoomCamera');
   const m=ref.matrix.elements,p=ref.projectionMatrix.elements;
   const k=.48/eye.distanceTo(target);
   for(let i=0;i<16;i+=4)p[i+2]=k*(m[i+2]-(i===12 ? .82 : 0))-p[i+3];
   ref.projectionMatrixInverse.copy(ref.projectionMatrix).invert();
  }

  // Keep using the room's animated atlas. Swap its render key while concealed.
  if(t>=18&&!run.preview){options.previewGlorp(true);run.preview=true}
  const crowdFade=step(8.8,10.15)*smoothstep(focus,.55,.99);
  sight.subVectors(guestCenter,eye);
  const sightLengthSquared=sight.x**2+sight.z**2;
  // Cards blend in the home camera's paint order. Keep the chosen face above
  // rows behind it while retaining depth tests against the actual seat geometry.
  const portraitShot=t<2.8||reaction;
  if(focus>.4){
   const crowd=[],hero=[];
   for(const card of s.sprites)(card.actorKey===(portraitShot?run.witnessKey:guest.key)?hero:crowd).push(card);
   s.sprites=crowd.concat(hero);
  }
  for(const o of s.sprites){
   if(!o.anchor)continue;
   const [u,v,b,px,py]=o.anchor;
   const guestCard=o.actorKey===guest.key;
   if(portraitShot&&focus>.6&&o.actorKey===run.witnessKey&&o.face){
    o.pixelX=o.pixelY=0;o.clip=null;
    o.bright=(o.bright??1)*(1+.22*dark);
   }
   if(guestCard){
    const visible=1-step(17.4,17.98)+step(21.1,21.76);
    o.anchor=[guestAnchor.x,guestAnchor.z,h+rise*unit,px,py];
    o.alpha=(o.alpha??1)*visible*(o.face?1:1-step(9,11)+step(29,32));
    if(focus>.1)o.clip=null;
    // Sample the full 4x atlas instead of snapping close-ups to source pixels.
    if(o.face&&focus>.25)o.pixelX=o.pixelY=0;
    const angle=.033*tremor+.21*sway*Math.sin(t*3.15)-.045*bounce;
    const squish=.12*(step(25.8,26)-step(26,26.22));
    o.quad=o.quad.map(([qx,qy])=>{
     const a=(qx-px)*guestScale*(1+squish),d=(qy-py)*guestScale*(1-squish);
     return [px+a*Math.cos(angle)-d*Math.sin(angle),py+a*Math.sin(angle)+d*Math.cos(angle)]
    });
   }else if(!portraitShot&&crowdFade>0){
    // Fade a foreground card only where its face overlaps the selected guest.
    const dx=u-eye.x,dz=v-eye.z;
    const along=(dx*sight.x+dz*sight.z)/sightLengthSquared;
    if(along>0&&along<.96){
     const lateral=Math.hypot(dx-along*sight.x,dz-along*sight.z);
     const vertical=Math.abs(b/unit+.36-eye.y-along*sight.y);
     const overlap=(1-smoothstep(lateral,.41,.94))*(1-smoothstep(vertical,.36,.81));
     o.alpha=(o.alpha??1)*(1-crowdFade*overlap);
    }
   }
   const dist=Math.hypot(u-spot.x,v-spot.z);
   o.bright=(o.bright??1)*(1-(guestCard ? .53 : .71)*dark+(.55*scan+.62*beam)*(1-smoothstep(dist,.28,1.5))+(guestCard ? .15*lock*dark : 0));
  }
 }
 function close(completed){
  const current=run;run=null;rig.visible=false;room?.(false,0);fx?.close();
  current?.quiet?.();
  if(!current)return;
  current.options.previewGlorp(false);
  if(completed===true)current.options.transform();
 }
 function dispose(){
  if(disposed)return;
  disposed=true;
  fx?.close();
  fx?.dispose();
  disposeOwned(rig);
   rig.clear();
   ship.clear();
  room=fx=preparing=null;
 }
 return {duration:33,prepare,begin,frame,close,dispose,status:t=>t<4?'A visitor overhead':t<10?'Scanning the crowd':t<18?'Abducting '+run.guest.nick:t<21?'Alien inspection':t<26?'Sending Glorp back':'Glorp · '+run.guest.nick};
}
