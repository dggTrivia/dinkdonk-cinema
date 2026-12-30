import {Vector3,MathUtils} from 'three';
import {effectClock} from './effect-clock.js';
import {duckMusic} from '../../shared/agents-sound.js';
import {decodeEventAudio,registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';

const audioURL=name=>new URL('../../shared/kiss-'+name+'.webm',import.meta.url);
const sm=(a,b,x)=>MathUtils.smoothstep(x,a,b), pi=Math.PI;
const tease=5.15, finale=12, contact=5.15;
const clearContact=1/3;
const heart=new Path2D('M0 40 C-12 28 -47 7 -47 -17 C-47 -44 -13 -50 0 -27 C13 -50 47 -44 47 -17 C47 7 12 28 0 40Z');
const rim=new Path2D('M640 151 C453 -41 134 109 215 352 C262 490 518 547 640 659 C762 547 1018 490 1065 352 C1146 109 827 -41 640 151Z');
function soundtrack(ctx,lead,clips,zero){
 function cue(name,at){
   at+=zero;
   const buffer=clips[name];
   const offset=Math.max(ctx.currentTime-at,0);
   if(offset>=buffer.duration)return;
   const src=ctx.createBufferSource();src.buffer=buffer;
   if(name==='peck'){
    // Let the onset land on contact, with a short warm reflection before the stands react.
    src.playbackRate.value=.84;
    const tone=ctx.createBiquadFilter(), body=ctx.createBiquadFilter(), level=ctx.createGain();
    body.type='peaking';body.frequency.value=980;body.Q.value=.85;body.gain.value=3;
    tone.type='highshelf';tone.frequency.value=4700;tone.gain.value=-5;
    level.gain.value=.92;
    src.connect(body).connect(tone).connect(level).connect(ctx.destination);
    const room=ctx.createDelay(),wet=ctx.createGain();
    room.delayTime.value=.058;wet.gain.value=.16;
    tone.connect(room).connect(wet).connect(ctx.destination)
   }else src.connect(ctx.destination);
   src.start(at,offset)
 }
 for(let t=0;t<lead;t+=tease)cue('pass',t+2.14);
 cue('peck',lead+contact-.061);cue('stands',lead+contact+.31)
}
export function createKiss({win,marks,travel,signal}){
 const canvas=win.document.createElement('canvas');
 canvas.width=1280;canvas.height=720;
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
 const g=canvas.getContext('2d');
 let cast,lead,clips,context,track,musicReady,disposed=false;
 const castFlags=new Map();
 function prepare({sound=true,music=true}={}){
  if(sound&&!clips){
   const decoder=new win.OfflineAudioContext(1,1,48000);
   clips=Promise.all(['pass','peck','stands'].map(async name=>
    [name,await decodeEventAudio(decoder,audioURL(name),signal)])).then(Object.fromEntries);
  }
  if(music&&!track){
   track=registerScore(signal,new win.Audio());
   track.preload='auto';track.src=audioURL('slow').href;
   musicReady=waitForMedia(track,signal,'Could not load Kiss Cam score');
  }
  return Promise.all([sound&&clips,music&&musicReady]);
 }
 function close(){
  for(const [w,prior] of castFlags)if(prior===undefined)delete w.kissCast;else w.kissCast=prior;
  castFlags.clear();
  canvas.remove();
  context?.close().catch(()=>{});context=null;cast=null;
 }
 function dispose(){
  if(disposed)return;
  disposed=true;close();releaseMedia(track);track=musicReady=clips=null;canvas.width=canvas.height=0;
 }

 const pink='#ff407c',cream='#fff5de';
 function icon(x,y,size,color,angle=0){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(size/94,size/94);g.fillStyle=color;g.fill(heart);g.restore()
 }
 function text(str,x,y,size,color,width=500,italic=false){
  g.font=(italic?'italic ':'')+'900 '+size+'px "Arial Black",Arial,sans-serif';
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(str,x,y,width)
 }
 function pill(x,y,w,h,c){
  g.beginPath();g.roundRect(x,y,w,h,h/2);g.fillStyle=c;g.fill()
 }
 function graphics(time,pair,final,local,index){
  g.clearRect(0,0,1280,720);
  const d=local-contact;
  const shade=g.createRadialGradient(640,345,229,640,345,718);
  shade.addColorStop(0,'#39001b00');shade.addColorStop(.68,'#51042772');shade.addColorStop(1,'#540029f2');
  g.fillStyle=shade;g.fillRect(0,0,1280,720);
  g.save();g.lineJoin='round';
  const spark=final?sm(-1.5,.14,d)*(1-sm(1.7,3.5,d)):0;
  g.translate(640,340);g.scale(1+.021*spark*Math.cos(d*7),1+.021*spark*Math.cos(d*7));g.translate(-640,-340);g.shadowBlur=19;g.shadowColor=pink;
  g.strokeStyle='#e51052';g.lineWidth=13;g.stroke(rim);
  g.shadowBlur=0;g.strokeStyle='#ffeadf';g.lineWidth=4;g.stroke(rim);g.restore();
  for(let j=0;j<20;j++){
   const a=j*2.4+time*.11,rx=640+Math.sin(a)*(486+76*Math.cos(j*4)),ry=350+Math.cos(a)*302;
   const size=2+5*Math.pow(.5+.5*Math.cos(j*7+time*3),5);
   g.fillStyle='#ffe6ba';g.fillRect(rx-size,ry-1,size*2,2);g.fillRect(rx-1,ry-size,2,size*2)
  }
  if(final&&d>0){
   for(let i=0;i<72;i++){
    const wave=i%16, a=d-wave*.238;
    if(a<0)continue;
    // The first petals enter on either side of the couple.
    const opening=wave<2, side=Math.floor(i/16)%2?1:-1;
    const sway=Math.sin(a*2+i);
    const x=opening?640+side*(465+48*sway):(i*317)%1340-30+63*sway;
    const y=(opening?32:-22)+a*(149+i%7*19);
    g.save();g.translate(x,y);g.rotate(i+a*2.1);g.scale(.4+.7*Math.abs(Math.sin(i+a*3)),1);
    const size=7+(i*7)%13;
    g.fillStyle=['#ff9caa','#b60b39','#ff315c','#ee164e'][i%4];
    g.beginPath();g.moveTo(0,size);g.bezierCurveTo(-1.8*size,0,-.46*size,-1.5*size,.87*size,-size);g.quadraticCurveTo(size,.4*size,0,size);g.fill();g.restore()
   }
   for(let i=0;i<28;i++){
    const a=d-clearContact-i*.128;
    if(a<0||a>1.85)continue;
    g.globalAlpha=1-sm(1.1,1.85,a);
    icon(640+((i%2)*2-1)*(50+a*(85+i*37%164))+23*Math.sin(i+a*4),336-a*(125+i%7*32),sm(0,.22,a)*(20+i*23%46),[cream,pink,'#ff93ba'][i%3],.31*Math.sin(i+a*4))
   }
   g.globalAlpha=1;
   // Let the contact heart bloom in the gap above the name bar.
   icon(640,535-26*sm(clearContact,.9,d),96*sm(0,.14,d)*(1-sm(.69,1.12,d)),pink)
  }
  pill(40,42,164,43,'#31081ef0');icon(65,64,22,pink);text('LIVE   /   0'+(index+1),133,65,19,cream);
  g.save();g.translate(640,81);g.rotate(-.048);
  const k=1+.035*Math.sin(time*4);g.scale(k,k);
  g.shadowColor='#590525';g.shadowBlur=9;
  text('KISS CAM',0,7,78,'#ab0c40',425,true);text('KISS CAM',0,0,78,cream,425,true);g.restore();
  if(!final&&local>2.14){
   g.save();g.translate(640,430);g.rotate(-.09);
   const scale=sm(2.14,2.39,local)*(1+.09*Math.sin((local-2.14)*15)*Math.exp(2.14-local));g.scale(scale,scale);
   pill(-115,-32,230,64,'#ffedd5');text(index?'PASS!':'NOPE!',0,3,43,'#aa123d',205,true);g.restore()
  }
  const w=Math.max(265,Math.min(416,56+Math.max(...pair.map(p=>p.nick.length))*22));
  pill(614-w,584,w*2+52,76,'#24091ff5');
  for(let i=0;i<2;i++)text(pair[i].nick,640+(i?1:-1)*(w/2+23),623,32,cream,w-23);
  icon(640,622,54+5*Math.cos(time*7),pink);
  if(local<.16&&index>0){g.fillStyle='rgba(255,174,187,'+.22*(1-local/.16)+')';g.fillRect(0,0,1280,720)}
 }
 function intro(t){
  // Three nested ribbons fill the frame over the camera handoff.
  const enter=sm(0,.54,t),exit=sm(.72,1.44,t);
  const x=640+1700*exit;
  g.save();
  for(const [size,col] of [[1,cream],[.94,pink],[.86,'#921336']]){
   g.save();g.translate(x,365);g.scale(26*size*enter,26*size*enter);
   g.fillStyle=col;g.fill(heart);g.restore()
  }
  g.globalAlpha=sm(.19,.43,t)*(1-sm(.74,1.2,t));
  g.translate(x,360);g.rotate(-.065);g.scale(.8+.2*enter,.8+.2*enter);
  text('KISS CAM',0,8,125,pink,850,true);
  text('KISS CAM',0,0,125,cream,850,true);
  g.restore()
 }
 function frame(t,s){
  const index=Math.min(Math.floor(t/tease),cast.length-1),pair=cast[index],local=t-index*tease;
  const final=index===cast.length-1, d=local-contact;
  const lean=final?sm(-1.86,0,d)*(1-sm(1.38,3.04,d)):0;
  const release=1-sm(final?10.48:4.44,final?11.98:5.15,local);
  canvas.style.opacity=String(release*sm(0,.32,local));
  const no=final?0:sm(1.27,2.06,local)*(1-sm(3.44,4.47,local));
  const [a,b]=pair.map(p=>p.w.pos), x=(a[0]+b[0])/2,z=a[1],floor=a[2]/Math.sqrt(5400);
  const aim=new Vector3(x,floor+.32,z);
  const push=sm(0,final?5.3:3.4,local)*release;
  const entry=sm(.385,.815,t),mix=entry*(final?release:1);
  if(t<1.44)canvas.style.opacity='1';
  if(!entry){g.clearRect(0,0,1280,720);intro(t);return}
  travel(s,aim,aim.clone().add(new Vector3(.06*Math.cos(t*1.4),.37,-2.43)),39-6*push-4*lean,mix,mix);
  // Offset only the rendered cards. Room positions, reservations and pathfinding stay intact.
  const restore=final?sm(9.26,10.48,local):0;
  if(restore===1){graphics(t,pair,final,local,index);return}
  s.sprites=s.sprites.flatMap(o=>{
   if(!o.anchor)return [o];
   const [u,v,h,px,py]=o.anchor;
   if(!o.face||v<z-.35&&Math.abs(u-x)<2.5)return restore?[{...o,alpha:(o.alpha??1)*restore}]:[];
   const i=pair.findIndex(p=>p.w.pos[0]===u&&p.w.pos[1]===v);
   if(i<0)return [{...o,bright:(o.bright??1)*(.43+.57*restore),clip:null}];
   const sign=i?-1:1,actor=pair[i];
   const unit=Math.sqrt(5400)*s.layout.camera.k;
   const scale=Math.min(.63/actor.width,.55*unit/actor.height);
   const width=actor.width*scale;
   const gap=sign*(u-x);
   const beat=local-i*.36;
   const glance=sm(.58,1.36,beat)*(1-sm(1.65,2.5,beat));
   const nod=final?sm(2,2.56,beat)*(1-sm(2.56,3.08,beat)):0;
   const shift=.054*glance+lean*(gap-Math.min(.156,width*.39))-no*(.07+.023*Math.sin(beat*10));
   const angle=sign*(.1*glance+lean*(.16+.04*Math.cos(d*5))+no*(.156*Math.sin(beat*10)-.22));
   const lift=.018*glance-.029*nod+.024*no*Math.sin(beat*8)+lean*(.049+.019*Math.cos(d*4))+.055*Math.sin(pi*sm(2.8,3.57,d));
   const cy=py-actor.height*.5;
   const quad=o.quad.map(([xx,yy])=>[px+scale*((xx-px)*Math.cos(angle)-(yy-cy)*Math.sin(angle)),py+scale*((xx-px)*Math.sin(angle)+(yy-cy)*Math.cos(angle))]);
   const facing=win.SB.emoteFacing?.(actor.w.emName);
   const mirror=(facing==='left'||facing==='right')&&(((facing==='right')!==(i===0))!==(o.uv.u0>o.uv.u1));
   const uv=mirror?{...o.uv,u0:o.uv.u1,u1:o.uv.u0}:o.uv;
   if(restore){
    for(let j=0;j<4;j++)for(let k=0;k<2;k++)quad[j][k]+=(o.quad[j][k]-quad[j][k])*restore
   }
   return [{...o,uv,quad,pixelX:mirror?-o.pixelX:o.pixelX,anchor:[u-sign*shift,v,h+(.344+lift)*73.48*(1-restore),px,py],clip:null,bright:1.06}]
  });
  if(t<.65)g.clearRect(0,0,1280,720);
  else graphics(t,pair,final,local,index);
  if(t<1.44)intro(t)
 }
 return {prepare,close,dispose,async begin(options){
   const [effects]=await prepare(options);
   const cue=(options.cast.length-1)*tease;
   if(options.music)await waitForMedia(track,signal,'Could not seek Kiss Cam score',16000,2*tease-cue);
   signal.throwIfAborted();
   const zero=options.sound?await effectClock(context=new win.AudioContext(),win,signal):0;
   signal.throwIfAborted();
   cast=options.cast;
   for(const {w} of cast.flat()){
    if(!castFlags.has(w))castFlags.set(w,w.kissCast);
    w.kissCast=true;
   }
   lead=cue;marks.before(canvas);canvas.style.display='block';
   if(options.sound){
    soundtrack(context,lead,effects,zero);
   }
   if(options.music){
    track.play().then(()=>{if(!signal.aborted)duckMusic()}).catch(error=>{
     if(!signal.aborted)console.warn('Kiss Cam score',error);
    });
   }
  },frame,duration:()=>lead+finale,status:t=>t<lead?'Kiss Cam · Crowd search':t<lead+contact?'Kiss Cam · '+cast.at(-1).map(a=>a.nick).join(' + '):'Kiss Cam · Cheers!'
 }
}
