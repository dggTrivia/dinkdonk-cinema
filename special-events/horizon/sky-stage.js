import {replayWall} from './sky-replay.js';
import {disposeOwned} from '../../shared/event-dispose.js';
// Isolated close-up set. Reuses the sky renderer and the selected guest's portrait.
export function createStage(T,model,tex){
 const V=T.Vector3, scene=new T.Scene(),camera=new T.PerspectiveCamera(42,16/9,.015,70);
 const [boom,spy,mask,door,room,seatFrame]=['Shotgun','Spy','Mask','Leaf','Gallery','SeatFrame'].map(n=>model.getObjectByName(n));
 if(![boom,spy,mask,door,room,seatFrame].every(Boolean))throw Error('The Sky Exit stage is missing a set piece');
 const basic=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),originals=new Set();
 model.traverse(o=>{if(o.isMesh){for(const mat of [].concat(o.material))originals.add(mat);o.material=basic}});
 disposeOwned(...originals);
 scene.background=new T.Color(0x060912);
 scene.add(spy,mask,door,room,seatFrame);
 const sheet=(parent,x,y,z,w,h,opts)=>{
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({side:T.DoubleSide,...opts}));
  o.position.set(x,y,z);parent.add(o);return o
 };
 function surface(w,h){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  return {el,map,g:el.getContext('2d')}
 }
 const bloom=surface(128,128),grad=bloom.g.createRadialGradient(64,64,0,64,64,64);
 for(const [f,c] of [[0,'#fff'],[.14,'#ffffff9a'],[.4,'#ffffff36'],[1,'#ffffff00']])grad.addColorStop(f,c);
 bloom.g.fillStyle=grad;bloom.g.fillRect(0,0,128,128);
 function glow(parent,x,y,z,w,h,color,opacity){
  const o=new T.Sprite(new T.SpriteMaterial({map:bloom.map,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  o.position.set(x,y,z);o.scale.set(w,h,1);parent.add(o);return o
 }
 const reflection=glow(spy,.201,.192,.415,.54,.205,0xff2922,.5);
 const led=glow(spy,.201,.069,.21,.235,.235,0xff1717,.97);
 const hero=new T.Sprite(new T.SpriteMaterial({map:tex,alphaTest:.09}));scene.add(hero);
 const shadow=sheet(scene,0,.012,0,1.59,.76,{map:bloom.map,color:0x000000,transparent:true,opacity:.97,depthWrite:false});shadow.rotation.x=-Math.PI/2;
 // Light visible at the latch and a spreading trapezoid on the carpet.
 door.position.x=-.915;
 sheet(mask,0,1.74,-.15,1.91,3.52,{color:0xfff6d8});
 const flare=glow(mask,.93,1.6,.15,1.6,6.9,0xffbe64,.66);
 const pool=new T.BufferGeometry();
 pool.setAttribute('position',new T.Float32BufferAttribute([.77,.009,0,.95,.009,0,-.23,.009,4.3,1.17,.009,4.3],3));
 pool.setAttribute('color',new T.Float32BufferAttribute([1,.72,.26,1,.79,.34,0,0,0,0,0,0],3));
 pool.setIndex([0,1,2,2,1,3]);
 const beam=new T.Mesh(pool,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));mask.add(beam);
 glow(room,9.89,6.27,0,6,6,0xffdea6,.96);
 for(const [x,z] of [[-2.44,.65],[-3.55,1.48],[5.02,1.65],[5.97,2.71],[7.08,1.65],[-4.71,2.62]]){
  const contact=sheet(room,x,.013,z,2.57,1.94,{map:bloom.map,color:0,transparent:true,opacity:.96,depthWrite:false});
  contact.rotation.x=-Math.PI/2
 }
 for(const x of [-6,-3,0,3,6,9])for(const z of [-4,-1.65])glow(room,x+.33,6.08,z,2.3,2.3,x%2?0xffcf91:0x83c8ff,.42);
 for(const x of [-5.48,3.48])glow(room,x,4.7,-3.95,1.6,1.2,0xff1538,.55);
 glow(room,-1,3,-3.84,10,6,0x418bff,.15);
 for(const [x,z,w,h] of [[-3.72,-.26,3.1,2.1],[5.7,-2.65,3.2,2.2],[-1,-2.72,10,3],[-5,1.6,3.4,2],[5.8,0,10,3]]){
  const o=sheet(room,x,.006,z,w,h,{map:bloom.map,color:0,transparent:true,opacity:.89,depthWrite:false});
  o.rotation.x=-Math.PI/2
 }
 for(const x of [-4,0,4]){
  const o=sheet(room,x,.007,1,4,7,{map:bloom.map,color:x===4?0xff9954:0x68baff,transparent:true,opacity:.19,depthWrite:false,blending:T.AdditiveBlending});
  o.rotation.x=-Math.PI/2
 }
 const video=surface(1536,704);
 sheet(room,-1,2.94,-4.29,7.55,3.46,{map:video.map});
 function sign(parent,x,y,z,w,h,label,bg,fg){
  const s=surface(512,96);
  s.g.fillStyle=bg;s.g.fillRect(0,0,512,96);s.g.fillStyle=fg;s.g.font='900 68px monospace';s.g.textAlign='center';s.g.fillText(label,256,73,490);
  sheet(parent,x,y,z,w,h,{map:s.map})
 }
 sign(room,-1,5.24,-4.18,3.04,.57,'●  ON AIR','#be1831','#fff7ee');
 sign(door,.93,2.19,.093,1,.19,'STAGE  04','#261c26','#ffdc96');
 sign(room,4.1,1.01,.993,1.52,.285,'SKY  ↑','#162135','#ffdc8c');
 const rackLights=[-4.23,-3.92,2.93,3.24].map((x,i)=>glow(room,x,1.85+i*.28,-3.98,.34,.34,i%2?0xff6549:0x44ccff,.5));
 const rec=surface(768,432);
 function seatFeed(t,seat){
  const g=rec.g;
  g.fillStyle='#11192a';g.fillRect(0,0,768,432);
  for(let i=0;i<8;i++){
   g.fillStyle=i%2?'#312a39':'#402536';g.fillRect(i*96,0,94,432);
   g.fillStyle='#ffcb87';g.fillRect(i*96+9,44,74,5);
  }
  const lean=T.MathUtils.smoothstep(t,10.32,11.16),flinch=T.MathUtils.smoothstep(t,11.62,12.08);
  g.save();g.translate(245+134*lean-33*flinch,132+94*lean-13*flinch);g.rotate(-.54+.46*lean+.18*flinch);
  const w=241+156*lean-122*flinch;g.drawImage(tex.image,-w/2,-w/2,w,w);g.restore();
  const a=g.createRadialGradient(384,216,123,384,216,424);a.addColorStop(0,'#02091400');a.addColorStop(1,'#010514ed');
  g.fillStyle=a;g.fillRect(0,0,768,432);
  g.fillStyle='#03111e38';for(let j=0;j<432;j+=3)g.fillRect(0,j,768,1);
  g.fillStyle='#e8f7ff';g.font='bold 20px monospace';g.fillText('CAM  /  ROW '+seat,29,40);
  g.fillText('00:00:'+String(Math.floor(t)).padStart(2,'0')+':'+String(Math.floor(t%1*24)).padStart(2,'0'),29,402);
  g.fillStyle='#ff354c';if(t%1<.75)g.fillRect(660,25,16,16);g.fillStyle='white';g.fillText('REC',686,40);
  g.strokeStyle='#e1f1ff99';g.lineWidth=2;
  for(const x of [261,507])for(const y of [114,318]){g.beginPath();g.moveTo(x+(x<384?25:-25),y);g.lineTo(x,y);g.lineTo(x,y+(y<216?25:-25));g.stroke()}
  return rec.el
 }
 let last=-1;
 function bank(t,seat){
  if(t>=last&&t-last<.066)return;last=t;
  const g=video.g;
  g.fillStyle='#080e1c';g.fillRect(0,0,1536,704);
  g.drawImage(seatFeed(10.32+(t-26)%2.68,seat),394,69,748,421);
  g.fillStyle='#ed2544';g.fillRect(394,494,748,64);g.font='bold 34px monospace';g.fillStyle='#fff';g.fillText('REPLAY  /  ROW '+seat,431,536,674);
  for(let i=0;i<6;i++){
   const x=i<3?9:1160,y=10+i%3*231;
   g.save();g.translate(x,y);g.fillStyle='#142539';g.fillRect(0,0,366,212);
   if(i===1||i===4){
    for(let k=0;k<7;k++){g.fillStyle=['#dbdede','#dac446','#30d2cf','#21b94b','#ca3dc9','#df334a','#2861df'][k];g.fillRect(k*52,0,52,157)}
   }else if(i===0||i===5){
    g.save();g.beginPath();g.rect(0,0,366,173);g.clip();g.filter=i?'grayscale(1)':'none';g.drawImage(rec.el,i?-63:0,i?-36:0,i?496:366,i?279:206);g.restore()
   }else{
    for(let k=0;k<26;k++){const h=31+115*Math.abs(Math.sin(k*.39+t*4)*Math.cos(k+t));g.fillStyle=h>117?'#f88449':'#50e5be';g.fillRect(8+k*13.5,161-h,9,h)}
   }
   g.fillStyle='#08111d';g.fillRect(0,173,366,39);g.fillStyle='#ade2fc';g.font='bold 22px monospace';g.fillText(['CAM 01','BARS','BOOM  A','MASTER','STANDBY','ISO  02'][i],15,200);g.restore()
  }
  g.fillStyle='#9bdbed';g.font='bold 26px monospace';g.fillText('STUDIO 04    /    PLAYOUT',408,45);
  for(let i=0;i<114;i++){g.fillStyle=i<89?'#63d8cf':'#e88743';let h=8+34*Math.abs(Math.cos(i*t*.008)*Math.sin(i*.5+t));g.fillRect(423+i*6,627-h,4,2*h)}
  video.map.needsUpdate=true
 }


 function render(renderer,c,t,seat,nick,operator,elapsed){
  const reel=elapsed-31.5;
  const label=seat+' / '+nick.toUpperCase().slice(0,16);
  const r=(a,b)=>T.MathUtils.smoothstep(t,a,b);
  const shot=(eye,target,fov)=>{
   camera.position.set(...eye);camera.lookAt(...target);camera.fov=fov;camera.updateProjectionMatrix()
  };
  if(t>=10.32&&t<13){c.drawImage(seatFeed(t,label),0,0,1280,720);return}
  spy.visible=seatFrame.visible=t<10.32;door.visible=mask.visible=t>=21&&t<26;
  rackLights.forEach((lamp,i)=>lamp.material.opacity=.18+.53*Math.max(0,Math.sin(elapsed*(4+i)+i*6)));
  room.visible=t>=26;shadow.visible=hero.visible=t>=21;
  if(spy.visible){
   const bend=r(6.37,7.86),q=r(8.14,10.32),blink=t%.8<.58;
   led.material.opacity=blink?1.2:.1;reflection.material.opacity=blink?.73:.07;
   if(t<8.14){
    // Side insert anchored to the cast member, independent of neighboring seat cards.
    hero.visible=true;hero.position.set(-.04-.61*bend,1.12-.89*bend,.21+.96*bend);
    hero.scale.set(1.04-.12*bend,1.04-.12*bend,1);hero.material.rotation=-.68*bend;
    shot([1.96-.72*bend,1.32-1.49*bend,3.53-.54*bend],[-.19,.82-.65*bend,.45],42-3*bend)
   }else{
    // Duck under the cushion, then follow the flashing red tally to the lens.
    const down=r(8.14,8.91);
    shot([-.65+.68*q,.134-.48*down+.324*q,1.89-1.1*q],[-.12+.12*q,.203-.227*down+.024*q,.31],54-21*q);
    camera.rotateZ(-.14*(1-q))
   }
  }else if(mask.visible){
   const push=r(22.9,25.9),walk=r(21,24.4),open=.405+1.11*push;
   door.rotation.y=-open;
   const edge=-.915+1.82*Math.cos(open);
   flare.position.x=(edge+.94)/2;flare.scale.x=1.12+2*push;
   const attr=pool.attributes.position;
   attr.setX(0,edge);attr.setX(2,edge-.98);attr.needsUpdate=true;
   beam.material.opacity=.54+.34*push;
   hero.position.set(.19+.58*walk-.49*push,.59+.135*Math.abs(Math.sin(17*walk)),1.42-1.89*r(23.56,25.4));
   shot([1.47-.98*push,1.22+.41*push,5.69-5.18*r(23.86,26)],[.12,1.38,-.04],44)
  }else{
   if(reel>=0&&elapsed<52){
    if(elapsed-last>.05||elapsed<last||reel<.06){
     last=elapsed;
     replayWall(video.g,reel,tex.image,operator,seat,nick,seatFeed(10.33+(reel+1)%2.6,label));
     video.map.needsUpdate=true;
    }
    if(reel<9.1){
     c.fillStyle='#06090e';c.fillRect(0,0,1280,720);
     c.drawImage(video.el,0,0,1280,720);
     return;
    }
   }else bank(t,label);
   const walk=r(26,31),turn=r(34,37),rise=21*r(37,46.7),step=Math.floor(rise),f=rise-step;
   const hop=4*f*(1-f),stride=step+T.MathUtils.smoothstep(f,.04,.96);
   const x=.07+1.74*turn+.34*stride+.94*r(46.7,48.5),y=.242*stride;
   hero.position.set(x,y+.59+.21*hop+.14*Math.abs(Math.sin(20*walk+13*turn)),3.3-3.3*walk);
   if(t<31.5){
    const q=r(26,31.5);
    shot([1.03+2.24*q,1.44+3.4*q,5.5+.38*q],[-.51,1.67+.45*q,-.66-1.04*q],57+4*q)
   }else if(t<34.6){
    const q=r(32.6,34.6);
    shot([-.91+1.8*q,2.97-.93*q,1.31+2.33*q],[-1+.86*q,2.94-.91*q,-4.29+1.81*q],46+5*q)
   }else{
    const q=r(34.6,40),end=r(44,48.7);
    const eye=new V(x-2.45+1.55*q,y+1.52+1.41*q,5.96+1.24*q).lerp(new V(6.38,6.04,.55),end);
    const aim=new V(x+.61,y+1.06,0).lerp(new V(9.74,5.95,0),end);
    shot(eye.toArray(),aim.toArray(),46-8*q-4*end)
   }
  }
  const p=hero.position;
  if(!spy.visible){hero.scale.set(1.16,1.16,1);hero.material.rotation=.04*Math.sin(8*t)+.19*r(22.6,23.1)*(1-r(23.48,23.8))}
  shadow.position.set(p.x,t<26?.021:.021+.242*Math.floor(21*r(37,46.7)),p.z);
  shadow.visible=mask.visible||t>=26&&t<37;
  renderer.render(scene,camera);
  c.drawImage(renderer.domElement,0,0,1280,720)
 }
 function installDoor(parent){
  const flat=mask.clone(),leaf=door.clone();
  // The auditorium keeps its narrow slit even after the close-up swings open.
  const spill=flat.children[mask.children.indexOf(beam)];
  spill.geometry=beam.geometry.clone();
  spill.material=beam.material.clone();
  spill.material.opacity=.54;
  leaf.rotation.y=-.405;parent.add(flat,leaf)
 }
 return {boom,scene,camera,recordingTexture:rec.map,render,installDoor}
}
