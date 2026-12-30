const assetBase = new URL('../../shared/', import.meta.url);
import {createStage} from './sky-stage.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {decodeEventAudio,registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';
import {eventPortrait} from '../../shared/event-portrait.js';

export function createEvent(deps){
 const {T,win,signal}=deps,assets={},images={};
 const dialogue=win.document.createElement('video');
 const music=registerScore(signal,win.document.createElement('audio'));
 let rig,disposed=false;
 async function loadModel(name,file){
  const url=new URL(file,assetBase),response=await fetch(url,{signal});
  if(!response.ok)throw Error('Failed to load '+url.pathname.split('/').pop());
  const bytes=await response.arrayBuffer();
  signal.throwIfAborted();
  const gltf=await new GLTFLoader().parseAsync(bytes,new URL('.',url).href);
  if(disposed||signal.aborted){disposeOwned(gltf.scene);signal.throwIfAborted();return}
  assets[name]=gltf.scene;
 }
 async function loadImage(name,file){
  const image=images[name]=new win.Image();image.src=new URL(file,assetBase).href;
  try{await image.decode()}catch{signal.throwIfAborted();throw Error('Failed to load '+file.slice(2))}
 }
 async function prepare(){
  signal.throwIfAborted();
  dialogue.preload=music.preload='auto';dialogue.playsInline=true;dialogue.muted=true;
  dialogue.src=new URL('./horizon-tv.webm',assetBase).href;
  music.src=new URL('./sky-continuous.webm',assetBase).href;
  const dialogueReady=waitForMedia(dialogue,signal,'Failed to load horizon-tv.webm');
  const musicReady=waitForMedia(music,signal,'Failed to load sky-continuous.webm');
  dialogue.load();music.load();
  const decoder=new win.OfflineAudioContext(1,1,48000);
  const [farewell,stands]=await Promise.all([
   decodeEventAudio(decoder,'shared/horizon-farewell.webm',signal),
   decodeEventAudio(decoder,'shared/kiss-stands.webm',signal),dialogueReady,musicReady,
   loadModel('scene','./horizon.glb'),loadModel('lot','./sky-stage.glb'),
   loadImage('paint','./horizon-paint.png'),loadImage('monitor','./horizon-monitor.png'),loadImage('producer','./horizon-producer.png')
  ]);
  signal.throwIfAborted();
  if(disposed)return;
  const paint=assets.paint=new T.Texture(images.paint);paint.needsUpdate=true;
  rig=buildEvent(deps,{...assets,...images,paint,dialogue,music,farewell,stands});
  for(const name of Object.keys(assets))delete assets[name];
  for(const name of Object.keys(images))delete images[name];
  await rig.warm();
 }
 function dispose(){
  if(disposed)return;
  disposed=true;rig?.dispose();rig=null;
  releaseMedia(dialogue);releaseMedia(music);
  for(const img of Object.values(images))img.removeAttribute('src');
  disposeOwned(...Object.values(assets));
  for(const name of Object.keys(assets))delete assets[name];
  for(const name of Object.keys(images))delete images[name];
 }
 return {prepare,dispose,duration:152,begin:o=>rig.begin(o),frame:(...args)=>rig.frame(...args),close:()=>rig?.close(),status};
}
function status(clock){
 if(clock>=31.5&&clock<40.6)return 'Surveillance wall';
 const sec=clock<32?clock:Math.max(32,clock-8),t=sec-21;
 return sec<6.2?'Hot mic':sec<13?'Hidden camera':sec<26?'The light leak':sec<37?'Studio 04':sec<49?'Staff stairs':t<45?'The painted sky':t<69?'Ascent':t<76?'Control room':t<86?'Screen one':t<105?'The exit':t<116?'Standing ovation':'Returning to auditorium';
}
function buildEvent({T,root,win,marks,travel,world,signal},{scene,lot,paint,monitor,producer,dialogue,music,farewell,stands}){
 const V=T.Vector3,sm=(a,b,t)=>T.MathUtils.smoothstep(t,a,b),U=Math.sqrt(5400),pi=Math.PI;
 const group=p=>{let o=new T.Group();p.add(o);return o};
 function part(p,x,y,z,w,h,d,c,geo){
  const o=new T.Mesh(geo||new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:c}));p.add(o);o.position.set(x,y,z);return o
 }
 const hinge=scene.children.find(o=>o.name.includes('pivot')),originals=new Set();
 if(!hinge)throw Error('The Sky Exit set is missing its door pivot');
 paint.colorSpace=T.SRGBColorSpace;paint.wrapS=paint.wrapT=T.MirroredRepeatWrapping;
 scene.updateMatrixWorld(true);
 scene.traverse(o=>{
  if(!o.isMesh)return;
  for(const mat of [].concat(o.material))originals.add(mat);
  // The ceiling trap's front face coincides with the painted wall above the opening.
  if(o.userData.name==='Ceiling trap')o.position.z-=.04;
  if(/trap|black|Reveal/i.test(o.name)){o.material=new T.MeshBasicMaterial({color:0x010208,side:T.DoubleSide});return}
  const a=o.geometry.attributes.position,uv=[],col=[];
  for(let i=0;i<a.count;i++){
   const v=new V().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
   uv.push((v.x+8)/16,(v.y+1)/10);
   const n=o.geometry.attributes.normal,f=Math.abs(n.getX(i))>.45?.215:Math.abs(n.getY(i))>.5?1.18:1;
   const haze=.94+.06*sm(0,6,v.y);
   col.push(f*haze,f*(.965+.035*haze),Math.min(1,f*1.5))
  }
  o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));o.geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
  o.material=new T.MeshBasicMaterial({map:paint,vertexColors:true,side:T.DoubleSide});
  // Separate the soft painted cloud highlights from the cooler wall shadows.
  o.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float cloud=smoothstep(.32,.78,diffuseColor.r);
    diffuseColor.rgb*=mix(vec3(.88,.92,1.),vec3(1.055,1.035,1.01),cloud);`);
  };
  o.receiveShadow=true;o.castShadow=true
 });
 disposeOwned(...originals);
 scene.background=new T.Color(0xb5cde9);
 const base=part(scene,-6,-.09,.85,4,.18,1.75,0x99add9);base.material.map=paint;
 const cam=new T.PerspectiveCamera(38,16/9,.03,100);
 const hero=group(scene);
 const head=new T.Sprite(new T.SpriteMaterial({alphaTest:.09}));
 hero.add(head);
 let ratio=1;
 const shadow=part(scene,0,0,0,0,0,0,0x253e74,new T.PlaneGeometry(2,2));shadow.material.transparent=true;shadow.material.depthWrite=false;
 const canvas=win.document.createElement('canvas');canvas.width=1280;canvas.height=720;canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 const ctx=canvas.getContext('2d'),movie=new T.CanvasTexture(canvas);movie.colorSpace=T.SRGBColorSpace;movie.generateMipmaps=false;movie.minFilter=T.LinearFilter;
 const screen=new T.Mesh(new T.PlaneGeometry(8.97,5.05),new T.MeshBasicMaterial({map:movie}));screen.position.set(9.4,3.74,.15);const projection=new T.Group();projection.add(screen);
 const faces=[],tex=new T.CanvasTexture(win.document.createElement('canvas'));tex.colorSpace=T.SRGBColorSpace;tex.image.width=tex.image.height=192;head.material.map=tex;shadow.material.map=tex;
 shadow.material.color.set(0x000000);
 shadow.material.toneMapped=false;
 const contact=new T.Mesh(new T.PlaneGeometry(1,.56),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{opacity:{value:0}},
  vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 st;uniform float opacity;void main(){float a=1.-smoothstep(.05,.49,length(st-.5));gl_FragColor=vec4(.06,.12,.24,a*opacity);}'
 }));
 contact.rotation.x=-Math.PI/2;scene.add(contact);
 const stage=createStage(T,lot,tex);
 const boom=stage.boom;
 const crack=new T.Group();
 crack.position.set(17.33,.465,1.65);crack.rotation.y=-pi/2;
 stage.installDoor(crack);
 let actor,path,renderer,audio,feed,last,active=false;
 const tracks=[],fallbackImages=[];
 async function warm(){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1280,720,false);
  feed=renderer.domElement;movie.image=feed;movie.needsUpdate=true;
  const upload=(to,...roots)=>{
   const textures=new Set();
   for(const rig of roots)rig.traverse(o=>{if(o.material?.map)textures.add(o.material.map)});
   for(const texture of textures)to.initTexture(texture);
  };
  upload(renderer,scene,stage.scene);
  await renderer.compileAsync(scene,cam);
  signal.throwIfAborted();
  await renderer.compileAsync(stage.scene,stage.camera);
  signal.throwIfAborted();
  upload(world.renderer,crack,boom,projection);
  await Promise.all([crack,boom,projection].map(world.compileEvent));
  signal.throwIfAborted();
 }
 let sample=false,seatName;
 // Bicubic smoothing alone loses the fine outlines of small lobby emotes.
 function sharpen(g){
  const image=g.getImageData(0,0,192,192),d=image.data,original=d.slice();
  for(let i=772;i<d.length-772;i+=4){
   if(original[i+3]<230)continue;
   for(let k=0;k<3;k++){
    const j=i+k,center=original[j];
    const edge=center-(original[j-4]+original[j+4]+original[j-768]+original[j+768])*.25;
    d[j]=center+Math.max(-15,Math.min(15,1.25*edge));
   }
  }
  g.putImageData(image,0,0)
 }
 function portraits(list){
  faces.length=0;
  list.forEach((em,i)=>{
   const src=win.SB.emotes.imageUrls.get(em),tile=i?win.document.createElement('canvas'):tex.image;
   tile.width=tile.height=192;const g=tile.getContext('2d');
   faces.push(tile);g.fillStyle='#f4cf7b';g.beginPath();g.arc(96,96,80,0,2*pi);g.fill();g.fillStyle='#151b28';g.font='bold 70px Arial';g.textAlign='center';g.fillText(em.slice(0,2),96,117);if(!i)tex.needsUpdate=true;
   const changed=h=>{if(!i){ratio=h/192;tex.needsUpdate=true}};
   const fallback=()=>{
    if(!src||!active||signal.aborted)return;
    const pic=new win.Image();fallbackImages.push(pic);
    pic.onload=()=>{
     if(!active||signal.aborted)return;
     const shape=win.SB.emoteSize(em),h=pic.height,w=Math.min(pic.width,Math.round(h*shape.w/shape.h)),probe=win.SB.emoteEl(em,32);
     win.document.body.append(probe);
     const first=Math.max(0,-parseFloat(win.getComputedStyle(probe.firstElementChild).backgroundPositionX)||0);probe.remove();
     const sx=Math.min(pic.width-w,Math.round(first/shape.w)*w),dw=Math.min(192,192*w/h),dh=Math.min(192,192*h/w);
     g.imageSmoothingQuality='high';g.clearRect(0,0,192,192);g.drawImage(pic,sx,0,w,h,(192-dw)/2,(192-dh)/2,dw,dh);
     if(!sample)sharpen(g);changed(dh)
    };
    pic.src='/dgg/emote-img?u='+encodeURIComponent(new URL(src,win.location.href).href.split('?')[0]);
   };
   tracks.push(eventPortrait(em,(f,job)=>{
    if(!active||signal.aborted)return;
    if(!f){fallback();return}
    const scale=192/Math.max(job.w,job.h),w=job.w*scale,h=job.h*scale;
    g.clearRect(0,0,192,192);g.save();g.imageSmoothingQuality='high';
    g.translate((192-w)/2,(192-h)/2);g.scale(scale,scale);
    if(f.tf?.startsWith('matrix(')){
     const [x,y]=job.origin;
     g.translate(x,y);g.transform(...f.tf.slice(7,-1).split(',').map(Number));g.translate(-x,-y)
    }
    g.globalAlpha=f.op??1;
    if(f.hue)g.filter=f.hue;
    g.drawImage(f.src,f.sx,f.sy,f.sw,f.sh,0,0,job.w,job.h);
    const width=f.src.naturalWidth||f.src.width;
    if(f.repeat&&f.sx+f.sw>width+.001)g.drawImage(f.src,f.sx-width,f.sy,f.sw,f.sh,0,0,job.w,job.h);
    g.restore();
    if(!sample&&job.frames.length===1&&!job.seek)sharpen(g);
    changed(h)
   },{fallback,signal}));
  })
 }
 let started;
 function begin(o){
  active=true;started=false;seatName=o.seatName||o.cast[0].seat.row.name;
  dialogue.muted=o.voice===false;
  canvas.style.visibility='visible';ratio=1;actor=o.cast[0];last=-1;
  const guests=[...new Set(o.guests||[])].sort(()=>Math.random()-.5);
  // Only use clear profiles for the pub. Prefer the seated audience when possible.
  const regulars=['PepeLaugh','pepeSmug','FeelsStrongMan','PepeHands','nathanPEPE','FeelsGoodMan','PEPE','PepoG','FeelsBadMan'];
  const pool=[...new Set([...guests.filter(em=>regulars.includes(em)),...regulars])]
   .filter(em=>em!==actor.emName&&win.SB.emotes.imageUrls.has(em));
  for(const em of regulars)if(pool.length<6&&!pool.includes(em))pool.push(em);
  sample=o.memory==='upscale10'&&false;
  portraits(sample?['monkaVirus','BOOMER','fishEZ','FeelsWeirdMan','PepoPunch','FellForItAgain','SHRUGSTINY','YIKESTINY','pepeW','RATTED','SNIFFA']:[actor.emName,'BOOMER','FeelsBadMan',...pool.slice(0,6),'PepoG']);
  const route=o.paths[0],pts=[actor.pos,route[0],route[1]];
  for(const p of route.slice(2)){if(p[1]<3.8||Math.abs(p[0]-route[1][0])>.01||p[1]>pts.at(-1)[1])break;pts.push(p)}
  pts.push([route[1][0],1.65,34],[16.75,1.65,34]);path=new T.CurvePath();
  const vec=([x,z,y])=>new V(x,y/U,z);
  for(let i=1;i<pts.length;i++){const a=vec(pts[i-1]),b=vec(pts[i]);if(a.distanceTo(b)>.001)path.add(new T.LineCurve3(a,b))}
  root.add(crack,boom,projection);marks.append(canvas);
  if(o.sound||o.music||o.voice){
   const ac=audio=new win.AudioContext();audio.resume().catch(console.warn);
   const zero=ac.currentTime;
   // Use the event audio clock for the original fades and tightly timed cues.
   if(o.music){
    const source=ac.createMediaElementSource(music),gain=ac.createGain(),volume=.32*1.20;
    source.connect(gain).connect(ac.destination);gain.gain.setValueAtTime(volume,zero);
    if(o.voice)for(const [sec,fraction] of [[96,1],[97.4,.32],[105.55,.32],[107,1],[115,1],[116,.44],[126,.44],[129,1]])
     gain.gain.linearRampToValueAtTime(volume*fraction,zero+sec);
    music.play().catch(error=>{if(active&&!signal.aborted)console.warn('Sky Exit score',error)});
   }
   function track(buffer,at,length,volume,levels=[]){
    at+=zero+29;
    const src=ac.createBufferSource(),gain=ac.createGain();
    src.buffer=buffer;src.connect(gain).connect(ac.destination);
    gain.gain.setValueAtTime(volume,at);
    gain.gain.setValueAtTime(volume,at+length-.55);
    gain.gain.linearRampToValueAtTime(0,at+length);
    for(const [sec,level] of levels)gain.gain.linearRampToValueAtTime(volume*level,at+sec);
    src.start(at,0,length)
   }
   if(o.voice)track(farewell,86.9,23.1,1.6,[[5.9,1],[6.3,1.58],[8.8,1.58],[9.2,1],[12.9,1],[13.1,.63],[14.2,.63],[14.6,1]])   /* the last words up, the shout down */;
   if(!o.sound)return;
   for(const [at,len,vol] of [[105,5.8,.84],[109.85,5.7,.61],[114.6,4.4,.36]])
    track(stands,at,len,vol);
   const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),data=buf.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   let near=1;   // the steps carry whole stretches of this show
   function fx(t,f,end,len,vol,noise=false){
    if(t>=32)t+=8;
    t+=zero;
    const n=noise?audio.createBufferSource():audio.createOscillator(),a=audio.createGain(),filter=audio.createBiquadFilter();
    if(noise){n.buffer=buf;filter.Q.value=.48}else n.type='triangle';
    const k=noise?filter.frequency:n.frequency;k.setValueAtTime(f,t);k.exponentialRampToValueAtTime(end,t+len);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(near*Math.max(vol,Math.min(vol*2.3,.3)),t+.015)   /* lifts the quiet cues, not the bangs */;a.gain.exponentialRampToValueAtTime(.0001,t+len);
    n.connect(filter).connect(a).connect(audio.destination);if(noise)n.start(t,((t-zero)*.37)%Math.max(.01,2-len));else n.start(t);n.stop(t+len)
   }
   // Cues use the original clock, with an eight-second hold at the gallery.
   for(const at of [31.5,33.15,34.8,36.45,39.2]){
    const a=ac.createOscillator(),gain=ac.createGain(),cue=zero+at;
    a.frequency.value=at>39?856:475+37*(at-31.5);
    gain.gain.setValueAtTime(.0001,cue);gain.gain.linearRampToValueAtTime(.06,cue+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,cue+(at>39?.31:.095));
    a.connect(gain).connect(ac.destination);a.start(cue);a.stop(cue+.34)
   }
   fx(2.55,460,92,1.35,.13,true);fx(5.92,185,830,.55,.08,true);
   for(const at of [6.19,8.12,10.31,12.95,31.47,34.57]){
    fx(at,3500,320,.18,.15,true);fx(at,750,125,.089,.05)
   }
   for(const at of [7.23,8.83,9.63])fx(at,1310,1250,.084,.032);
   // Land on each hop. Use a muted heel, a later scuff and a short tread resonance.
   function step(at,i,steel=false){
    const pitch=1+.055*Math.sin(i*4.47),level=i%2?.91:1;
    near=1.58;
    fx(at,145*pitch,65,.123,.044*level);
    fx(at,steel?1080:665,152,.104,.111*level,true);
    fx(at+.047,490*pitch,97,.128,.054*level,true);
    if(steel){
     fx(at+.009,316*pitch,291*pitch,.23,.014*level);
     fx(at+.014,701*pitch,654*pitch,.118,.006*level)
    }
    near=1;
   }
   const landing=u=>.5-Math.sin(Math.asin(1-2*u)/3);
   for(const [start,n,len] of [[13,18,8],[21,5,3.4],[26,6,5],[34,4,3]])
    for(let i=1;i<=n;i++)step(start+len*landing(i/n),i);
   for(let i=1;i<=24;i++)step(66+i*.86,i);
   for(let i=1;i<=9;i++)step(51+i*.53,i);
   for(let i=0;i<21;i++){
    const at=37+9.7*landing((i+1)/21);
    step(at,i,true)
   }
   for(const t of [23.05,23.47,58,58.42,60.2]){fx(t,1040,110,.24,.39,true);fx(t,186,80,.31,.26);fx(t+.13,160,70,.42,.06);if(t>50){fx(t+.032,121,69,.58,.19);fx(t+.21,740,215,.33,.07,true)}}
   fx(23.58,193,440,1.7,.055);fx(23.58,800,96,1.6,.2,true);
   fx(25.35,340,2600,1.9,.14,true);fx(26,81,49,3,.078);
   // Soft relay click, door catch and a short air release on the sky landing.
   for(const t of [10.28,23.61,90.04]){
    fx(t,1730,460,.081,.11,true);fx(t+.056,236,88,.19,.053)
   }
   fx(90.17,680,125,2.84,.075,true);fx(90.15,93,56,2.89,.042);
   fx(93.39,250,58,.42,.074);fx(93.43,940,145,.23,.06,true);
   for(const at of [122.52,123.06,123.58,124.11])step(at,1);
   fx(77.9,1350,245,.2,.12,true);fx(78.24,1860,480,.09,.08,true);
   for(let j=0;j<13;j++)fx(131+j*.32,520+Math.random()*720,180,1.25,.048,true)

  }
 }
 function sky(t){
  const r=(a,b)=>sm(a,b,t),gate=(a,b,c,d)=>r(a,b)*(1-r(c,d));
  const rise=Math.max(0,Math.min(24,(t-45)/.86)),step=Math.floor(rise),f=rise-step;
  // Advance one tread per bounce. Land on the beat, keeping each rest planted.
  const hop=4*f*(1-f), stride=step+sm(.06,.94,f);
  const x=-5.46+ .69*r(29,35)+.52*r(43,45)+.30*stride+.73*r(66,69);
  const y=.22*stride;
  const knock=[37,37.42,39.2].reduce((v,k)=>v+gate(k-.17,k,k,k+.19),0);
  const z=1.12-.31*r(30,35)+.09*r(44,46)-1.74*r(101,105)-.13*knock+.10*gate(39.32,39.6,40.1,41);
  const moving=gate(29,30,34,35)+gate(65.6,66.1,68.6,69)+gate(101,102,104,105);
  const bounce=hop*.30+.16*moving*Math.abs(Math.sin((t-30)*pi/.53));
  const bow=gate(97.53,98.66,99.53,100.65);
  const leave=r(101,104.75);
  const retreat=1-.46*leave;
  const nod=.07*gate(91.35,91.7,92.1,92.5)+.04*Math.sin(t*6)*gate(94.3,94.6,96.2,96.55);
  const land=gate(45,45.2,65.55,65.8)*Math.pow(Math.cos(f*pi),10);
  const h=1.08*retreat*(1-.12*land+.055*hop-.39*bow-.09*knock-nod);
  // Keep the billboard's far edge in front of the curved wall during the knock insert.
  head.renderOrder=4;
  head.material.depthTest=t<30||t>43;
  hero.position.set(x-.15*bow+.046*knock,y+bounce,z);
  hero.visible=t<104.75;
  head.material.opacity=1-r(103.6,104.75);
  head.scale.set((1.08+.08*land-.04*hop)*retreat,h,1);
  head.position.y=.015+h*ratio/2;
  head.material.rotation=-.12*Math.sin(rise*pi)-.10*moving*Math.sin(t*6)+.19*knock-.58*bow+nod+.1*Math.sin(t*7)*gate(96.45,96.65,96.83,97.1);
  // The guest follows a smooth arc, but the shadow belongs on a level tread.
  const stairStart=-4.1,treadWidth=.30,treadHeight=.22,landingStart=2.8;
  const tread=Math.floor((hero.position.x-stairStart)/treadWidth);
  const onTread=tread>=0&&hero.position.x<landingStart;
  const treadCenter=stairStart+(tread+.5)*treadWidth;
  const shadowX=onTread?T.MathUtils.clamp(hero.position.x,treadCenter-.01,treadCenter+.01):hero.position.x;
  const shadowY=onTread?(tread+1)*treadHeight:hero.position.x>=landingStart?24*treadHeight:0;
  contact.position.set(shadowX,shadowY+.008,z);
  contact.scale.set(onTread?.28:.68,onTread?.76:.88,1);
  contact.material.uniforms.opacity.value=.46*(1-hop)**2*(1-leave);
  shadow.position.set(x-.27,y+.41+bounce,.006*(x-3.4)**2+.092);
  shadow.scale.set(.55+.06*knock,.54+.07*knock,1);shadow.rotation.z=-.42;
  shadow.material.opacity=(.175-.065*hop+.025*knock)*(1-r(67,69));
  hinge.rotation.y=1.553*r(69,72.4);
  const focus=new V(x,.22*rise+.60,z),eye=new V(x-2.3,.22*rise+1.22,z+4.7);
  let lens=39;
  function pose(q,a,b,h){focus.lerp(new V(...a),q);eye.lerp(new V(...b),q);lens+=(h-lens)*q}
  pose(gate(32,35.7,40,44),[x+.09,.55,.64],[x-1.95,1.12,3.34],36);
  pose(gate(40,45,62,67),[x+.73,.22*rise+.68,.68],[x-2.6,.22*rise+.26,10.6],22);
  pose(r(64,69),[3.78,6.34,.4],[1.55,5.64,7.3],32);
  pose(r(82,86),[2.66,5.64,.52],[1.18,6.17,9.7],31);
  pose(r(100,106),[3,5.99,.43],[-.7,4.69,11.86],30);
  cam.position.copy(eye);cam.lookAt(focus);cam.rotateZ(.005*knock*Math.sin(t*42));cam.fov=lens;cam.updateProjectionMatrix();
  renderer.render(scene,cam);movie.needsUpdate=true
 }
 const c=ctx;
 function box(x,y,w,h,color,r=0){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function disk(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill()}
 function text(str,x,y,size,color='#fff'){c.fillStyle=color;c.textAlign='center';c.font='bold '+size+'px Arial';c.fillText(str,x,y,1160)}
 function glow(x,y,r,color){const a=c.createRadialGradient(x,y,1,x,y,r);a.addColorStop(0,color);a.addColorStop(1,'transparent');box(x-r,y-r,2*r,2*r,a)}
 // Foreground seating is drawn last. Keep every face turned inward to the live picture.
 const cuts=[[41.2,44.8,'guard'],[48.3,52.2,'bath'],[55.6,59.4,'bar'],[63,67.7,'sofa']];
 function reactionShot([start,end,place],t){
  const dt=t-start,p=sm(0,end-start,dt),q=1.02+.058*p;
  const ink='#101324',cream='#ffe2a2',blue='#abedff';
  const B=box,D=disk,G=glow;
  function line(x,y,u,v,col,w=3){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  function oval(x,y,w,h,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fill()}
  function plate(x,y,w,h,col,r=10){B(x-3,y-3,w+6,h+6,ink,r+3);B(x,y,w,h,col,r)}
  function live(x,y,w,wood=false){
   const h=w*9/16;
   G(x+w/2,y+h/2,w*.94,'#699afe50');
   plate(x-24,y-23,w+48,h+62,wood?'#784536':'#313951',19);
   B(x-18,y-18,w+36,h+35,ink,15);
   c.save();c.beginPath();c.roundRect(x,y,w,h,12);c.clip();
   c.drawImage(feed,x,y,w,h);
   for(let i=1;i<h;i+=4)B(x,y+i,w,1,'#0c1b392d');
   B(x,y,w,h,'#7cddff10');c.restore();
   D(x+w-10,y+h+27,4,'#ff6e56');B(x+w/2-26,y+h+25,52,4,'#baa998',2);
   for(let j=0;j<8;j++)B(x+j*6,y+h+22,3,10,ink,1)
  }
  function watch(i,x,y,size,left=false,delay=0){
   const u=dt-delay,jolt=sm(.45,.77,u)*(1-sm(.8,1.34,u)),lean=sm(1.4,2.7,u);
   const side=left?-1:1;
   c.save();c.translate(x+side*(lean*13+jolt*5),y-jolt*20-lean*6+Math.sin(u*3+i)*2);
   c.rotate(side*(-.085-.075*jolt-.055*lean));c.scale(side,1);
   c.shadowColor='#080d20aa';c.shadowBlur=9;c.shadowOffsetY=5;
   c.drawImage(faces[i],-size/2,-size/2,size,size);c.restore();
  }
  function mug(x,y,col){
   D(x+24,y+19,17,ink);D(x+24,y+19,13,col);D(x+24,y+19,8,'#3c2530');
   plate(x-22,y,47,47,col,9);oval(x+1,y+3,22,5,cream);oval(x+1,y+4,18,4,'#472632');
   for(let i=0;i<3;i++){const a=(dt*.52+i/3)%1;oval(x+6*Math.sin(a*7),y-5-a*42,3+a*5,7,'rgba(255,241,200,'+(.42*(1-a))+')')}
  }
  c.save();c.translate(640,360);c.scale(q,q);c.translate(-640,-360);c.lineCap='round';
  if(place==='sofa'){
   B(0,0,1280,720,'#563342');
   for(let x=0;x<1300;x+=62){B(x,0,5,530,'#70404b');for(let y=26;y<530;y+=67){oval(x+31,y,4,10,'#81505a');D(x+31,y,3,'#c08969')}}
   B(0,450,1280,270,'#342439');B(0,455,1280,10,'#8b5350');
   // The star of the show gets a framed portrait on the wall.
   plate(241,62,164,156,'#b07843');B(251,72,144,136,'#edd09c');B(260,81,126,118,'#34243c');
   c.drawImage(faces[0],264,84,119,119);
   G(103,213,224,'#ffad5099');B(95,187,14,260,'#cb8550');oval(102,424,48,13,'#ad6548');
   plate(19,144,164,94,'#f4a657',21);B(25,219,151,12,cream,5);
   for(let i=0;i<8;i++)line(33+i*19,154,33+i*19,214,'#ffd487',3);
   plate(619,438,642,195,'#673f39');B(610,435,660,14,'#ad7150',6);
   for(let i=0;i<3;i++){plate(635+203*i,466,187,136,'#4c2c31');B(702+i*203,485,49,7,'#c99160',4)}
   live(658,100,539,true);
   watch(1,222,406,222,false,.5);watch(1,489+44*sm(.7,2.8,dt),425-34*sm(.8,2.7,dt),214,false,0);
   plate(-58,483,720,290,'#802939',65);B(0,497,644,25,'#bd5151',12);
   for(let i=0;i<6;i++){B(53+i*108,522,5,189,'#662537');D(108+i*108,580,8,'#501f32')}
   // Knitted throw on the arm.
   B(442,478,147,254,'#d79963',12);
   for(let i=0;i<6;i++){B(449+i*24,480,6,240,'#a85445');B(442,506+i*38,147,10,'#ffe3a982')}
   plate(700,626,466,132,'#a06243',36);mug(799,586,'#86ada6');mug(1043,591,'#de9662');
   oval(927,636,65,14,cream);for(let i=0;i<3;i++)oval(899+i*26,629-i*5,23,10,'#bf733d')
  }else if(place==='bath'){
   B(0,0,1280,720,'#183c52');
   for(let i=0;i<16;i++)for(let j=0;j<9;j++)B(i*85,j*85,81,81,['#296070','#296070','#306975'][(i+j*7)%3],4);
   for(let i=0;i<6;i++){B(1120+i*35,0,40,520,i%2?'#993c56':'#be5369',17)}
   B(0,450,620,270,'#163446');plate(-30,436,650,23,'#c6b798');
   live(84,109,501);
   G(932,319,288,'#82d6ff4a');
   watch(2,919,536-154*sm(.31,2.73,dt)+5*Math.cos(dt*3),222,true);
   plate(587,494,762,293,'#99c2ca',130);B(645,564,618,129,'#bddce0',60);
   for(let i=0;i<49;i++){const x=631+i*14,y=480+15*Math.sin(i*9+dt*2),r=20+14*Math.cos(i*4);D(x,y,r+4,'#a1cdda');D(x,y,r,'#e8fcff')}
   plate(572,506,750,44,'#e0f6f6',21);B(605,513,683,9,'white',6);
   for(let i=0;i<13;i++){const a=(dt*.26+i*.41)%1,x=714+i*39+14*Math.sin(7*a+i),y=476-a*366,r=5+i%5*2;D(x,y,r,'#a9fbff40');D(x-2,y-3,2,'#ecffffcb')}
   const y=461+Math.sin(dt*5)*6;oval(744,y,42,24,'#ffba29');D(720,y-24,23,'#ffd247');D(711,y-29,4,ink);oval(697,y-17,13,5,'#ed692a');
   B(73,515,422,260,'#102436');for(let i=0;i<4;i++)B(99+i*89,531,65,209,'#2e6270',8)
  }else if(place==='bar'){
   B(0,0,1280,720,'#321e2d');
   for(const x of [8,949])for(let j=0;j<3;j++){
    const y=169+j*122;
    for(let i=0;i<7;i++){const u=x+i*45,h=42+19*Math.sin(i+j),col=['#9a4a32','#2d6257','#704047'][(i+j)%3];B(u+12,y-h-28,11,38,col,3);B(u+3,y-h,30,h,col,7);B(u+6,y-h+12,24,18,'#c28a54',2)}
    B(x,y,321,13,'#844634');B(x,y+13,321,8,ink)
   }
   for(const x of [166,1115]){line(x,0,x,74,ink,9);G(x,121,180,'#ffae4980');oval(x,109,81,44,'#9b4938');oval(x,127,80,18,cream)}
   live(365,53,550);
   B(0,474,1280,246,'#492332');B(0,469,1280,20,'#af6444');
   for(let i=0;i<6;i++)watch(3+i,134+i*202,500+12*Math.cos(i*5),161,i>2,.25*Math.abs(i-2.5));
   plate(-15,561,1320,185,'#834139');B(0,580,1280,12,'#c77d51');B(0,662,1280,60,'#4b2731');
   for(const x of [180,522,790,1114]){
    const fall=x===790?sm(.8,1.28,dt):0;
    oval(x,620,51,11,'#442132');c.save();c.translate(x+33*fall,620-23*fall);c.rotate(1.59*fall);
    plate(-26,-72,52,73,'#da8636',8);B(-29,-77,58,20,'#ffeaba',8);B(-20,-59,6,49,'#ffe2a480');c.restore();
   }
   const spill=sm(1.04,1.9,dt);oval(927,621,64*spill,11*spill,'#ffba52');
   for(let j=0;j<11;j++){const u=sm(1.08,1.54+.03*j,dt);if(u>0&&u<1)D(887+(30+j*7)*u,584+36*u-31*Math.sin(u*pi),3+j%3,'#ffe4a5')}
  }else{
   B(0,0,1280,720,'#111932');B(0,24,1280,421,'#26355a');
   for(let i=0;i<21;i++){const x=i*67,h=124+88*Math.sin(i*7);B(x,440-h,64,h,'#101a35');for(let j=0;j<6;j++)B(x+14+j%2*23,454-h+24*Math.floor(j/2),12,9,(i+j)%3?'#354575':'#ffbc77')}
   for(let i=0;i<132;i++){const a=(i*.161+dt*.63)%1,x=(i*317)%1370-a*96;line(x,421*a,x-4,421*a+16,'#8db8ee55',1.5)}
   for(let i=0;i<4;i++)B(160+i*352,0,17,456,ink);B(0,416,1280,62,ink);
   D(1062,131,88,ink);D(1062,131,76,'#d0d4b9');
   for(let j=0;j<12;j++)D(1062+65*Math.cos(j*pi/6),131+65*Math.sin(j*pi/6),4,ink);
   line(1062,131,1029,102,ink,6);line(1062,131,1102,94,ink,4);line(1062,131,1062+55*Math.sin(dt*.105),131+55*Math.cos(dt*.105),'#c64049',2);
   B(0,485,1280,235,'#553947');B(0,605,1280,115,'#2f243a');
   live(114,141,545);mug(727,490,'#eaba6e');
   const wake=sm(.45,.93,dt);
   if(sample)watch(10,1174,422,135,true,.25);
   watch(9,997-wake*31,469-wake*72,243,true,.12);
   plate(830,487,395,304,'#233051',61);B(848,501,357,17,'#415277',9);
   plate(79,529,547,62,'#212238');for(let i=0;i<15;i++)for(let j=0;j<2;j++)B(91+i*35,537+23*j,29,17,'#505073',2)
  }
  const edge=c.createRadialGradient(640,360,335,640,360,754);edge.addColorStop(0,'#090a1800');edge.addColorStop(1,'#04051890');B(0,0,1280,720,edge);c.restore()
 }
 function tv(x,y,w,t){
  const h=w*9/16;
  glow(x+w/2,y+h/2,w*.8,'#5fafff88');box(x-17,y-17,w+34,h+44,'#080d16',13);c.drawImage(feed,x,y,w,h);
  disk(x+w-8,y+h+13,4,'#ff433a');for(let j=0;j<h;j+=5)box(x,y+j,w,1,'#03132424')
 }
 // Fixed over-shoulder plate with the producer and bezel outside the screen mask.
 function monitorShot(cue){
  if(!monitor.naturalWidth){c.drawImage(feed,0,0,1280,720);return}
  c.save();
  c.scale(2,2);
  c.translate(265,175);c.scale(1.016+cue*.004,1.016+cue*.004);c.translate(-265,-175);
  c.drawImage(monitor,0,0,640,357);
  c.beginPath();c.moveTo(-6,69);c.lineTo(229,-6);c.lineTo(349,-6);
  c.quadraticCurveTo(350,26,361,48);c.lineTo(347,65);
  c.quadraticCurveTo(393,105,436,102);c.lineTo(498,291);c.lineTo(310,367);c.lineTo(-6,367);c.closePath();c.clip();
  c.translate(222,190);c.transform(.97,-.32,.32,.98,0,0);
  const center=head.getWorldPosition(new V()).project(cam);
  const sx=Math.max(0,Math.min(610,640*(1+center.x)-335));
  const sy=Math.max(0,Math.min(206,360*(1-center.y)-229));
  c.drawImage(feed,sx,sy,670,514,-335,-257,670,514);
  box(-354,-266,708,532,'#142e8270');
  for(let i=-265;i<266;i+=2)box(-360,i,720,.6,'#06093233');
  glow(16,44,275,'#709bff30');c.restore();
  box(32,536,346,43,'#091423e6',4);c.save();c.font='bold 21px monospace';c.textAlign='left';c.fillStyle='#aee7f8';c.fillText('ISO 04  /  '+actor.nick,44,565,320);c.restore();
 }
 function cutaway(kind,t){
  c.save();const q=1+.042*Math.sin((t%6)*.5);c.translate(640,360);c.scale(q,q);c.translate(-640,-360);
  box(0,0,1280,720,'#101622');
  if(kind===0){
   for(let j=0;j<18;j++){const x=j%6*224-14,y=Math.floor(j/6)*161-22;box(x,y,211,141,'#29324a',9);c.drawImage(feed,x+7,y+8,195,111);box(x+7,y+8,195,111,'#09193288');disk(x+17,y+130,3,'#ef413e')}
   tv(511,100,675,t);box(581,42,189,45,'#b82a36',7);text('ON AIR',675,74,26);
   box(0,500,1280,220,'#1e2a3b');
   for(let i=0;i<23;i++){let x=477+i*33;box(x,538,5,125,'#050709');box(x-7,552+Math.sin(i*9)*18+42,20,12,'#abb9c4',3);box(x-5,686,17,12,i%3?'#69e9d4':'#fd693d')}
   // Cut from the supplied production still to the guest feed.
   if(producer.naturalWidth){
    const a=t<90?sm(72.5,73,t):sm(103.4,104,t);
    c.globalAlpha=1-a;
    const w=Math.max(1320,760*producer.naturalWidth/producer.naturalHeight);
    c.drawImage(producer,640-w/2,-20,w,760);
    c.globalAlpha=1;
   }
  }
  c.restore()
 }
 function retire(){
  if(!renderer)return;
  renderer.dispose();renderer.forceContextLoss();renderer=null;
  screen.material.map=null;movie.dispose();movie.image=canvas;feed=null
 }
 function frame(clock,s){
  const elapsed=clock<32?clock:Math.max(32,clock-8);
  // The original sky, cutaways, dialogue and ovation stay on a shared cue sheet.
  const t=elapsed-21;
  const r=(a,b)=>sm(a,b,t),gate=(a,b,c,d)=>r(a,b)*(1-r(c,d));
  const q=(a,b)=>sm(a,b,elapsed),pulse=(a,b,c,d)=>q(a,b)*(1-q(c,d));
  const walk=q(13,21),p=path.getPoint(walk);
  p.y+=.38*pulse(13,13.54,15.9,17)+.09*Math.abs(Math.sin(pi*18*walk));
  const weight=q(0,3.55)*(1-r(115.5,122.8));
  const focus=p.clone().add(new V(0,.83,0)),eye=focus.clone().add(new V(1.2,2.55,4.1));
  const push=pulse(2.9,5,6,7),dip=q(6,7)*(1-q(10,13));
  focus.y+=.175*push-.52*dip;
  eye.lerp(p.clone().add(new V(.68,1.74,2.29)),push);
  eye.lerp(p.clone().add(new V(.32,.64,1.53)),dip);
  const enter=q(17.45,20.81);
  focus.lerp(new V(17.2,1.76,1.65),enter*enter);eye.lerp(new V(p.x-3.4,2.15,2.05),enter);
  const up=q(18,21);
  const aud=r(28,35);
  focus.lerp(new V(9.4,3.3,0),aud);eye.lerp(new V(10-1.7*r(76,86),6.1,13-3*r(76,86)),aud);
  // Sweep across the front rows, rise above the audience, then blend into the saved camera.
  const sweep=r(105,115.5),crane=r(112,119);
  if(t>=105){
   focus.set(7.8+3.25*sweep,1.36+.38*sweep,7.25);
   focus.lerp(new V(9.4,1.3,7),crane);
   eye.set(6.85+5.6*sweep,4.3+.95*sweep,1.45-.65*Math.sin(pi*sweep));
   eye.lerp(new V(18,12,17),crane);
   if(t<121)s.sprites=s.sprites.map(o=>{
    if(!o.actorKey||!o.anchor||o.actorKey===actor.key)return o;
    const [x,z,y,u,v]=o.anchor;
    const phase=Math.sin(x*23+z*41);
    const delay=.11*Math.max(0,z-2)+.36*(phase+1);
    const wave=gate(105+delay,105.65+delay,114.4+phase*.65,117.6);
    const lift=wave*(.19+.24*Math.abs(Math.sin((t-105-delay)*(5.5+phase)+phase*4)));
    const blend=1-r(117,120);
    return {...o,anchor:[x,z,y+lift*U,u,v],clip:null,bright:T.MathUtils.lerp(o.bright??1,1.17,blend)};
   });
  }
  travel(s,focus,eye,t>=105?39+13*crane:48+9*up,weight,weight);
  boom.position.copy(p).add(new V(.06,4.85-3.39*pulse(1.9,4.05,5.75,6.55),.12));
  boom.scale.setScalar(.78);boom.rotation.set(.68,-.76,.13*Math.sin(elapsed*3.6));boom.visible=elapsed<7;
  crack.visible=elapsed>=13&&elapsed<21;
  if(elapsed>2)s.sprites=s.sprites.flatMap(o=>{
   if(o.actorKey!==actor.key||!o.anchor)return [o];
   if(!o.face||elapsed>=21)return [];
   const [,,,x,y]=o.anchor;
   return [{...o,anchor:[p.x,p.z,(p.y+.16*pulse(4.35,4.52,4.54,4.86)+.13*pulse(12.99,13.13,13.16,13.38))*U,x,y],clip:null,bright:1.28}]
  });
  screen.visible=t>72&&t<90;
  if(t<105)for(const draw of tracks)draw(clock);
  if(t>=28&&t<105&&t-last>=1/30-.001){sky(t);last=t;movie.needsUpdate=true}
  if(t>=105){if(canvas.style.visibility!=='hidden'){canvas.style.visibility='hidden';retire()}return}
  c.clearRect(0,0,1280,720);
  if(elapsed>=6.2&&elapsed<13||elapsed>=21&&elapsed<49){
   stage.render(renderer,c,elapsed,seatName,actor.nick,faces[2],clock);
   if(elapsed>=21&&elapsed<28)box(0,0,1280,720,'rgba(255,244,212,'+pulse(25.13,25.94,26,27.35)+')');
  }
  const reaction=cuts.find(([a,b])=>t>=a&&t<b);
  // Use the media clock for both the edit and captions. Never show the film's guest.
  if(t>=68.5&&t<76.5&&!started){
   started=true;
   dialogue.currentTime=t-68.5;
   dialogue.play().catch(e=>{if(active&&!signal.aborted&&e.name!=='AbortError')console.warn('Sky Exit dialogue',e)});
  }
  if(t>=76.5&&!dialogue.paused)dialogue.pause();
  const playing=dialogue.readyState>=2&&!dialogue.paused;
  const cue=playing?dialogue.currentTime:t-68.5;
  if(t>=68.5&&t<76.5&&cue>=2.28&&cue<7.12){
   if(playing)c.drawImage(dialogue,0,0,1280,720);
   else cutaway(0,t);
   const answer=cue<4.8?'You were real.':'That’s what made you so good to watch.';
   text(answer,640,677,32);
  }
  else if(t>=68.5&&t<76.5)monitorShot(cue);
  else if(reaction)reactionShot(reaction,t);
  else if(t>=28&&t<76.5||t>=86&&t<105)c.drawImage(feed,0,0,1280,720);
  const flash=gate(25.35,27.98,28,30.4);
  if(flash)box(0,0,1280,720,'rgba(245,247,255,'+flash+')');
  let dark=0;
  for(const at of [76.5,86])dark=Math.max(dark,gate(at-.25,at,at,at+.32)*.87);
  if(dark)box(0,0,1280,720,'rgba(3,6,12,'+dark+')');
  const line=[[4.25,6.12,'…is that a mic?'],[6.82,8.52,'Under my seat?!'],[11.36,12.96,'Is that ME?'],[17.83,19.72,'Where’s that light coming from?'],[21.35,23,'STAGE 04?'],[29.1,31.33,'How long have you been filming me?']].find(([a,b])=>elapsed>=a&&elapsed<b) ||
    [[38,41,'The sky is hollow.'],[68.9,70.64,'Was nothing real?'],[78,82,'They were all watching.'],[91.32,93.2,'In case I don’t see ya…'],[94.25,96.62,'Good afternoon, good evening, and good night!']].find(([a,b])=>t>=a&&t<b);
  if(line){c.save();if(elapsed<8.53||elapsed>=17&&elapsed<24)c.translate(0,-540);c.font='bold 31px Arial';const w=c.measureText(line[2]).width+56;box(640-w/2,601,w,66,'#050b17e6',12);text(line[2],640,645,31);c.restore()}
 }
 function close(){
  if(!active)return;
  active=false;
  dialogue.pause();music.pause();
  for(const o of [boom,crack,projection])o.removeFromParent();
  canvas.remove();audio?.close().catch(()=>{});audio=null;
  for(const pic of fallbackImages){pic.onload=null;pic.removeAttribute('src')}
  fallbackImages.length=0;tracks.length=0;
  actor=path=null;
 }
 return {begin,frame,warm,close,dispose(){
  close();retire();
  disposeOwned(scene,lot,stage.scene,boom,crack,projection,stage.recordingTexture);
  for(const face of faces)face.width=face.height=0;
  faces.length=0;canvas.width=canvas.height=0;
 }}
}
