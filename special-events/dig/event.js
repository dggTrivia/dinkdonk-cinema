const assetBase = new URL('../../shared/', import.meta.url);
import {janitorPortrait} from '../../shared/event-portrait.js';
import * as T from 'three';
import {duckMusic} from '../../shared/agents-sound.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {decodeEventAudio,registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';
const V=T.Vector3,PI=Math.PI,X=9.3,Z=1.55;
const sm=(a,b,v)=>T.MathUtils.smoothstep(v,a,b),sat=x=>Math.max(0,Math.min(1,x));
const tiles={ore:['iron',150,2,134],rock:['cobble',180,0,161],rug:['wool-textures-wool_red'],lava:['lava']};
// Take the 16 x 16 texel centres on the supplied isometric top faces.
function blockTile(image,kind){
 const c=document.createElement('canvas');c.width=c.height=16;
 const g=c.getContext('2d'),map=new T.CanvasTexture(c);
 map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;
 const [,cx,top,r]=tiles[kind];
 if(r)for(let y=0;y<16;y++)for(let x=0;x<16;x++)g.drawImage(image,Math.round(cx+(x-y)*r/16)-1,Math.round(top+(x+y+1)*r/32)-1,3,3,x,y,1,1);
 else {g.imageSmoothingEnabled=false;g.drawImage(image,0,0,16,16)}
 return map
}
// Keep the shot cues on their original timeline. Stretch walking, falling and painting.
function shot(seconds){
 if(seconds<1.8)return seconds;
 if(seconds<12.35)return 1.8+(seconds-1.8)*7.55/10.55;
 if(seconds<26.82)return seconds-3;
 if(seconds<30.42)return 23.82+(seconds-26.82)*1.6/3.6;
 if(seconds<44.4)return seconds-5;
 if(seconds<46.4)return 39.4+(seconds-44.4)*.5;
 return seconds-6
}
const damage=[25.42,26.22,27.02,27.82];
const death=damage[damage.length-1];
function audio(ctx,options,track,hitClip,signal){
 ctx.resume().catch(console.warn);
 const zero=ctx.currentTime;
 if(options.localTrack){
  const source=ctx.createMediaElementSource(track),gain=ctx.createGain();
  source.connect(gain).connect(ctx.destination);
  gain.gain.setValueAtTime(.32,zero);gain.gain.setValueAtTime(.32,zero+50.8);gain.gain.linearRampToValueAtTime(0,zero+53.97);
  track.play().then(()=>{if(!signal.aborted)duckMusic()}).catch(error=>{if(!signal.aborted)console.warn('Lab track unavailable',error)});
 }
 if(!options.sound)return;
 const master=ctx.createGain();master.gain.value=.62;master.connect(ctx.destination);
 const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),samples=noise.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 function hit(t,hz,to,d,v,wave='triangle'){
  const n=wave==='dust',a=n?ctx.createBufferSource():ctx.createOscillator(),g=ctx.createGain(),at=t+zero;
  let f=a.frequency;
  if(n){a.buffer=noise;const filter=ctx.createBiquadFilter();a.connect(filter).connect(g);f=filter.frequency}
  else{a.type=wave;a.connect(g)}
  f.setValueAtTime(hz,at);f.exponentialRampToValueAtTime(to,at+d);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+d);
  g.connect(master);a.start(at);a.stop(at+d)
 }
 for(let j=0;j<6;j++){
  for(let i=0;i<3;i++){
   const t=16+j*1.85+.46+i*.54;
   hit(t,j?1650:540,90,.24,.55,'dust');hit(t,195,61,.21,.4);
   if(j===4)hit(t,1280,1260,.35,.16,'sine')
  }
  hit(17.54+j*1.85,2900,87,.51,.7,'dust')
 }
 hit(26.82,110,1800,3.9,.48,'dust');hit(30.42,5000,120,1,.82,'dust');
 // Skip encoder padding so the impact lands on each heart drop.
 const waveform=hitClip.getChannelData(0);
 const onset=Math.max(0,waveform.findIndex(v=>Math.abs(v)>.025)/hitClip.sampleRate-.003);
 for(const cue of damage){
  const at=zero+cue+5,clip=ctx.createBufferSource(),gain=ctx.createGain();
  clip.buffer=hitClip;clip.connect(gain).connect(master);
  gain.gain.value=.45;
  gain.gain.setValueAtTime(.45,at+.26);
  gain.gain.linearRampToValueAtTime(0,at+.34);
  clip.start(at,onset,.34)
 }
 for(let i=0;i<4;i++)hit(death+5.08+i*.15,330*2**(-i*.25),190-i*30,.33,.22,'square');
 hit(42.22,310,42,.39,.6);hit(42.22,850,90,.33,.6,'dust');hit(42.36,680,710,.32,.17)
}
export function createDig(deps){
 const {win,signal}=deps;
 const images={},track=registerScore(signal,win.document.createElement('audio'));
 let rig,tool,disposed=false;
 async function loadTool(){
  const url=new URL('./shaft-tool.glb?iron2',assetBase);
  const response=await fetch(url,{signal});
  if(!response.ok)throw Error('Failed to load shaft-tool.glb');
  const bytes=await response.arrayBuffer();
  signal.throwIfAborted();
  const asset=await new GLTFLoader().parseAsync(bytes,new URL('.',url).href);
  if(disposed||signal.aborted){disposeOwned(asset.scene);signal.throwIfAborted();return}
  tool=asset.scene;
 }
 async function prepare(){
  signal.throwIfAborted();
  track.preload='auto';track.src=new URL('./dig-music.mp3',assetBase).href;
  const musicReady=waitForMedia(track,signal,'Failed to load and seek dig-music.mp3',16000,46);
  track.load();
  const decoder=new win.OfflineAudioContext(1,1,48000);
  const hitReady=decodeEventAudio(decoder,'shared/dig-hit.mp3',signal);
  const imageReady=Object.entries(tiles).map(async ([kind,[file]])=>{
   const img=images[kind]=new win.Image();img.src='shared/dig-'+file+'.png';
   try{await img.decode()}catch{signal.throwIfAborted();throw Error('Failed to load dig-'+file+'.png')}
  });
  const [hitClip]=await Promise.all([hitReady,musicReady,loadTool(),...imageReady]);
  signal.throwIfAborted();
  if(disposed)return;
  rig=buildDig(deps,tool,images,track,hitClip);tool=null;
  for(const kind of Object.keys(images))delete images[kind];
  await rig.warm();
 }
 function dispose(){
  if(disposed)return;
  disposed=true;
  releaseMedia(track);
  for(const img of Object.values(images))img.removeAttribute('src');
  disposeOwned(tool);tool=null;
  rig?.dispose();rig=null;
 }
 return {prepare,dispose,begin:o=>rig.begin(o),frame:(...args)=>rig.frame(...args),close:()=>rig?.close(),status:t=>rig.status(t)};
}
// Two recessed cobblestone courses give the lava a visible edge and a shaded inner wall.
function lavaRim(lavaLine){
 const positions=[],uvs=[],colors=[];
 function quad(points,angle,shade,horizontal){
  const c=Math.cos(angle),s=Math.sin(angle);
  for(const [x,y,z] of points){
   positions.push(c*x+s*z,y,c*z-s*x);
   uvs.push(x,horizontal?z:y-lavaLine);
   colors.push(...shade);
  }
 }
 const indices=[];
 const courses=[
  {inner:4.9,outer:5.25,bottom:lavaLine-.06,top:lavaLine+.22,face:[.20,.087,.046],ledge:[.28,.155,.099]},
  {inner:5.25,outer:6.01,bottom:lavaLine+.22,top:lavaLine+.59,face:[.116,.069,.052],ledge:[.172,.119,.097]}
 ];
 for(const {inner,outer,bottom,top,face,ledge} of courses){
  for(let side=0;side<4;side++){
   const angle=side*PI/2,start=positions.length/3;
   quad([[-inner,bottom,inner],[-inner,top,inner],[inner,bottom,inner],[inner,top,inner]],angle,face,false);
   quad([[-inner,top,inner],[inner,top,inner],[-outer,top,outer],[outer,top,outer]],angle,ledge,true);
   indices.push(start,start+1,start+2,start+2,start+1,start+3,
    start+4,start+6,start+5,start+5,start+6,start+7);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);
 return geometry
}
function buildDig({root,win,world,travel,ref,marks,signal},tool,images,track,hitClip){
 const scene=new T.Group();const floor=.47;scene.position.set(X,floor,Z);
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry();
 const basic=(color,map)=>new T.MeshBasicMaterial({color,map:map||null});
 function box(mat,x,y,z,w=1,h=w,d=w){
  const o=new T.Mesh(cube,mat);o.position.set(x,y,z);o.scale.set(w,h,d);scene.add(o);return o
 }
 let cast,context,route,reacted=false;
 const tile=kind=>blockTile(images[kind],kind),oldMaterials=new Set();
 tool.traverse(m=>{if(m.isMesh){oldMaterials.add(m.material);m.material=basic(m.material.color);m.material.transparent=true;m.renderOrder=800}});
 disposeOwned(...oldMaterials);scene.add(tool);
 const mat=kind=>basic(0xffffff,tile(kind)),rug=mat('rug'),stone=[1,2,3,4].map(()=>mat('rock')),ore=mat('ore');
 const blocks=[rug,stone[1],stone[2],stone[0],ore,stone[3]].map((m,i)=>box(m,0,-i-.482,0));
 const walls=[];
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){
  const v=new T.Mesh(plane,(i===4&&j===1?ore:stone[(i+j)%4]).clone());
  v.position.set(Math.sin(j*PI/2)*.501,-i-.49,Math.cos(j*PI/2)*.501);
  v.rotation.y=PI+j*PI/2;scene.add(v);walls.push(v)
 }
 const lava=mat('lava');lava.map.wrapS=lava.map.wrapT=T.RepeatWrapping;
 const poolSize=10.2,poolDepth=.5,lavaLine=-11.4;
 lava.map.repeat.setScalar(poolSize*.4);
 const pool=box(lava,0,lavaLine-poolDepth/2,0,poolSize,poolDepth,poolSize);
 const cave=new T.Group();scene.add(cave);
 const rimMap=tile('rock');
 rimMap.wrapS=rimMap.wrapT=T.RepeatWrapping;
 const rimMaterial=new T.MeshBasicMaterial({map:rimMap,vertexColors:true});
 cave.add(new T.Mesh(lavaRim(lavaLine),rimMaterial));
 const shadow=box(basic(0x09060b),0,-5.95,0,1,.03,1);
 // Warm reflected light falls off rapidly above the lava line.
 const cliff=basic(0xffffff,tile('rock'));
 const cliffFace=new T.PlaneGeometry(1,1,1,24),shading=[];
 for(let j=0;j<cliffFace.attributes.position.count;j++){
  const height=Math.max(0,6*cliffFace.attributes.uv.getY(j)-.55);
  const bounce=Math.exp(-height*1.05);
  shading.push(.105+.72*bounce,.044+.162*bounce,.032+.029*bounce)
 }
 cliffFace.setAttribute('color',new T.Float32BufferAttribute(shading,3));
 cliff.vertexColors=true;
 cliff.map.wrapS=cliff.map.wrapT=T.RepeatWrapping;cliff.map.repeat.set(12,6);
 for(let j=0;j<4;j++){
  const wall=new T.Mesh(cliffFace,cliff),a=j*PI/2;
  wall.scale.set(12.02,6,1);wall.rotation.y=a+PI;
  wall.position.set(6*Math.sin(a),-8.95,6*Math.cos(a));cave.add(wall)
 }
 const cracks=document.createElement('canvas');cracks.width=cracks.height=64;
 const ink=cracks.getContext('2d'),fracture=new T.CanvasTexture(cracks);fracture.magFilter=T.NearestFilter;
 const fault=new T.Mesh(plane,new T.MeshBasicMaterial({map:fracture,transparent:true,depthWrite:false}));
 fault.rotation.x=-PI/2;scene.add(fault);
 // Persistent, branching fractures. Reveal the same paths incrementally on every strike.
 const veins=[];
 function vein(x,y,angle,length,delay,branch){
  for(let j=0;j<length;j++){
   const turn=angle+.75*Math.sin(Math.floor(j/2)*17.35+angle*8)+.26*Math.sin(j*33);
   x+=Math.cos(turn);y+=Math.sin(turn);
   veins.push([Math.floor(x)*2,Math.floor(y)*2,delay+j*.37,branch]);
   if(!branch&&(j===4||j===9))vein(x,y,angle+(j===4?1:-1)*1.08,9,delay+j*.37+1.3,true)
  }
 }
 for(let j=0;j<6;j++)vein(16,16,j*PI/3+.27,22,.4+j*.47,false);
 function crack(stage){
  ink.clearRect(0,0,64,64);
  for(const [x,y,at,branch] of veins){
   if(stage<at)continue;
   const size=branch?2:stage>at+2?4:3;
   ink.fillStyle='#ffefda18';ink.fillRect(x,y+1,size,size);
   ink.fillStyle=branch?'#0d090dbb':'#090608f5';ink.fillRect(x,y,size,size)
  }
  fracture.needsUpdate=true
 }
 const chips=Array.from({length:26},()=>box(stone[0],0,0,0,.06));
 const smoke=Array.from({length:23},(_,i)=>box(basic(i%3===0?0xff7836:0x453746),0,0,0,.05));
 const mopTexture=new T.Texture();mopTexture.colorSpace=T.SRGBColorSpace;
 const updateJanitor = janitorPortrait(mopTexture,signal);
 const jan=new T.Sprite(new T.SpriteMaterial({map:mopTexture,alphaTest:.12}));
 jan.center.set(.5,0);scene.add(jan);
 const hud=win.document.createElement('canvas');hud.width=1280;hud.height=720;hud.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 const g=hud.getContext('2d'),glow={value:0},hole={value:0},paint={value:0};
 // Borrow the baked uniforms so house lighting stays live throughout the cut.
 const floorVariants=new Map(),floorBindings=[];
 function pitMaterial(original,mesh,warmScene){
  if(!original?.isShaderMaterial||!original.fragmentShader.includes('gl_FragColor=vec4(rgb,alpha);'))return original;
  if(floorVariants.has(original))return floorVariants.get(original);
  const variant=new T.ShaderMaterial({
   name:'Mining '+original.name,defines:{...original.defines},
   uniforms:{...original.uniforms,pitOpen:hole,pitGlow:glow,patchTime:paint,repairMap:{value:rug.map}},
   vertexShader:original.vertexShader,side:original.side,transparent:original.transparent,
   depthWrite:original.depthWrite,depthTest:original.depthTest,toneMapped:original.toneMapped,
   fragmentShader:'uniform float pitOpen,pitGlow,patchTime;uniform sampler2D repairMap;\n'+original.fragmentShader.replace('gl_FragColor=vec4(rgb,alpha);',`
     vec3 delta=local-vec3(9.3,0.,1.55);
     if(pitOpen>.5 && max(abs(delta.x),abs(delta.z))<.502 && delta.y<.65)discard;
     if(patchTime>0. && max(abs(delta.x),abs(delta.z))<.5 && delta.y<.65){
       vec2 uv=delta.xz+.5;
       vec2 cell=floor(uv*16.);
       float edge=(15.-cell.x+mod(cell.y,4.)*.6+fract(sin(dot(cell,vec2(8.,3.)))*127.))*0.05;
       rgb=mix(rgb,texture2D(repairMap,uv).rgb*.74,smoothstep(edge,edge+.09,patchTime));
     }
     rgb+=pitGlow*vec3(1.,.18,.015)*max(0.,1.-length(delta)*.26);
     gl_FragColor=vec4(rgb,alpha);`)
  });
  floorVariants.set(original,variant);
  const example=mesh.isInstancedMesh?new T.InstancedMesh(mesh.geometry,variant,1):new T.Mesh(mesh.geometry,variant);
  warmScene.add(example);
  return variant;
 }
 async function warm(){
  const warmScene=new T.Group();
  for(const name of ['Static','Seats'])root.getObjectByName(name)?.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const original=mesh.material;
   const variant=Array.isArray(original)?original.map(m=>pitMaterial(m,mesh,warmScene)):pitMaterial(original,mesh,warmScene);
   if(variant!==original)floorBindings.push([mesh,original,variant]);
  });
  const textures=new Set();scene.traverse(o=>{if(o.material?.map?.image)textures.add(o.material.map)});
  for(const texture of textures)world.renderer.initTexture(texture);
  try{await Promise.all([world.compileEvent(scene),world.compileEvent(warmScene)])}
  finally{warmScene.clear()}
 }
 // Pixel HUD adapted from the supplied game screenshot, drawn at 3x logical resolution.
 const heart=['.##...##.','#rr#.#rr#','#rwr#rrr#','#rrrrrrr#','#rrrrrrr#','.#rrrrs#.','..#rrs#..','...#s#...','....#....'];
 const food=['..####...','.#hhaa#..','#hhaaa#..','#aabbab#.','#abbbbb#.','.#bbb##..','..###p#..','.....#pp#','......##.'];
 const pick=['....kkkkk','...kwgggwkba','....kkkkggad','........bwgk','.......badkgk','......bad.kgk','.....bad..kgk','....bad...kgk','...bad....kwk','..bad......k','.bad','bad','dd'];
 function pixels(rows,x,y,palette){
  for(let j=0;j<rows.length;j++)for(let k=0;k<rows[j].length;k++){
   const color=palette[rows[j][k]];if(color){g.fillStyle=color;g.fillRect(x+k,y+j,1,1)}
  }
 }
 function survival(t,i){
  const hits=damage.filter(at=>t>=at).length,hp=damage.length-hits;
  const hurt=hits&&t-damage[hits-1]<.13;
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  g.save();g.translate(367,579);g.scale(3,3);
  for(let j=0;j<10;j++){
   const full=j<hp;
   pixels(heart,8*j,2+(hurt&&j%2?-1:0),{'#':hurt?'#fff':'#13090b',r:full?'#ed1422':'#332327',s:full?'#9d0a12':'#251619',w:full?'#ffb4ac':'#503a3a'});
   pixels(food,173-8*j,2,{'#':'#160e0a',h:'#ffc87a',a:'#c27540',b:'#763e28',p:'#fff1d7'})
  }
  rect(0,12,182,5,'#0d0d0d');rect(1,13,180,3,'#3b4234');rect(1,14,180,2,'#222820');
  rect(1,13,33+i*8,3,'#64af21');rect(1,13,33+i*8,1,'#b8f654');
  for(let x=10;x<181;x+=10)rect(x,13,1,3,'#101309');
  rect(0,19,182,22,'#101010');rect(1,20,180,20,'#939393');
  for(let k=0;k<9;k++){
   const x=1+20*k;
   rect(x,20,19,19,'#303030');rect(x+1,21,18,18,'#555555');
   rect(x+1,38,18,1,'#797979');rect(x+18,21,1,18,'#797979');
   if(k===0){
    rect(-1,18,23,24,'#101010');rect(0,19,21,22,'#fff');rect(1,20,20,20,'#bcbcbc');rect(2,21,18,18,'#383838');rect(3,22,16,16,'#565656');
    pixels(pick,4,23,{k:'#222225',w:'#fff',g:'#d3d5da',b:'#49331e',a:'#b38440',d:'#281b11'});
    rect(4,37,14,1,'#101010');rect(4,36,13-i,1,'#81ed41')
   }else if(k<4&&i>=[0,1,2,5][k]){
    const image=[rug,stone[0],ore][k-1].map.image;
    for(const side of [-1,1]){
     g.save();g.translate(x+10,27);g.transform(side,-.5,0,1,0,0);g.drawImage(image,0,0,7,7);rect(0,0,7,7,side===1?'#0007':'#0003');g.restore()
    }
    g.save();g.translate(x+10,20);g.transform(1,.5,-1,.5,0,0);g.drawImage(image,0,0,7,7);g.restore();
    if(k===2&&i>2){
     const digit={2:['###','..#','###','#..','###'],3:['###','..#','###','..#','###'],4:['#.#','#.#','###','..#','..#']}[Math.min(i-1,3)+(i===6?1:0)];
     pixels(digit,x+16,34,{'#':'black'});pixels(digit,x+15,33,{'#':'white'})
    }
   }
  }
  g.restore()
 }
 function text(s,x,y,size,color='#ffeed2'){
  g.textAlign='center';g.font='bold '+size+'px Consolas, monospace';g.fillStyle='#110f18';g.fillText(s,x+3,y+3);g.fillStyle=color;g.fillText(s,x,y)
 }
 const excuses=['Relax. I watched a tutorial.','I can hear diamonds.','Pretty sure the lobby is down here.','Watch this shortcut.','Keep my seat warm.','I put water at the bottom.','What could possibly go wrong?'];
 let excuse;
 function draw(t,i){
  g.clearRect(0,0,1280,720);
  if(t<1||t>39)return;
  if(t<10.7){
   const reveal=sm(7.25,7.61,t)*(1-sm(10.25,10.69,t));
   if(reveal>0){
    g.save();g.globalAlpha=reveal;g.translate(64,96-18*(1-reveal));g.scale(.95+.05*reveal,.95+.05*reveal);
    const line=excuses[excuse];g.font='bold 30px Consolas,monospace';
    const w=Math.min(1130,Math.max(g.measureText(line).width,cast.nick.length*16)+78);
    g.fillStyle='#130e1af2';g.fillRect(0,-16,w,110);
    g.fillStyle='#e6ba72';g.fillRect(0,-16,6,110);
    text(cast.nick,w/2,19,24,'#ffcf78');text(line,w/2,63,30);g.restore()
   }else text(cast.nick,640,644,32);
   return
  }
  if(t>32){
   if(t>34.3&&t<36.4)text('...',640,170,44);
   return
  }
  const alpha=sm(10,12,t)*(1-sm(29,31,t));
  g.save();g.globalAlpha=alpha;g.imageSmoothingEnabled=false;
  const shade=g.createRadialGradient(640,360,160,640,360,740);
  shade.addColorStop(0,'transparent');shade.addColorStop(1,'#090614bf');g.fillStyle=shade;g.fillRect(0,0,1280,720);
  if(t<death+.11){
   g.save();g.globalCompositeOperation='difference';g.fillStyle='white';
   g.fillRect(625,359,30,2);g.fillRect(639,345,2,14);g.fillRect(639,361,2,14);g.restore();
   survival(t,i)
  }
  for(const at of damage)if(t>=at&&t<at+.19){g.fillStyle='rgba(255,42,12,'+(.34*(1-sm(at,at+.19,t)))+')';g.fillRect(0,0,1280,720)}
  if(t>death){
   g.fillStyle='rgba(147,23,13,'+(.55*sm(death,death+.25,t))+')';g.fillRect(0,0,1280,720);
   if(t>death+.2){text('YOU DIED',640,326,78);text(cast.nick+' dug straight into lava.',640,385,30);text(cast.respawn?'RETURNING TO THE CINEMA':'SEAT RELEASED',640,446,21,'#ffd386')}
  }
  g.restore()
 }
 // Visual lines only. Project seated speakers once the wide camera is stationary.
 const tributeMarks=[];
 function tributes(){
  const guests=win.DD_AUD.figures().filter(f=>f.back&&f.seen&&!f.asleep&&f.nick!==cast.nick);
  const chosen=[],count=3+Math.floor(Math.random()*6);
  for(let n=guests.length;n>0&&chosen.length<count;){
   const f=guests.splice(Math.floor(Math.random()*n--),1)[0];
   const [x,z,y]=f.pos;
   const p=new V(x,y/Math.sqrt(5400)+.83,z).applyMatrix4(ref.matrix.clone().invert()).applyMatrix4(ref.projectionMatrix);
   const left=(1+p.x)*960,top=(1-p.y)*540;
   if(left<172||left>1748||top<120||top>1060||chosen.some(a=>Math.abs(a.left-left)<328&&Math.abs(a.top-top)<111))continue;
   chosen.push({left,top})
  }
  const replies=[
   'He died too soon','Gone too soon','One ticket to the afterlife','He had four hearts…','Tell his story',
   'That was our last pick','F','Never dig down','o7 miner','One more block…','Press F',
   'Save his seat','Who gets his popcorn?','I heard lava','He was just here','A moment of silence',
   'The floor won','I warned him','I blinked. What happened?','At least he found iron','He owes me a soda',
   'See you at spawn','He forgot the bucket','That was my plus one','We hardly knew him'
  ];
  const lines=['RIP '+cast.nick];
  while(lines.length<chosen.length)lines.push(replies.splice(Math.floor(Math.random()*replies.length),1)[0]);
  chosen.forEach(({left,top},i)=>{
   const el=win.document.createElement('div');
   el.textContent=lines[i];
   el.style.cssText='position:absolute;left:'+left+'px;top:'+top+'px;transform:translate(-50%,-100%);background:#14111df5;color:#fff5dd;font:bold 26px/1.15 Arial;padding:11px 17px;border:2px solid #e2b97f;border-radius:12px;box-shadow:0 5px 14px #0009;max-width:276px;text-align:center;overflow-wrap:anywhere';
   const tail=win.document.createElement('span');
   tail.style.cssText='position:absolute;top:100%;left:calc(50% - 9px);border:9px solid transparent;border-top:11px solid #e2b97f';
   el.append(tail);marks.append(el);
   const animation=el.animate([{opacity:0},{opacity:1,offset:.06},{opacity:1,offset:.95},{opacity:0}],{duration:4000,fill:'forwards'});
   tributeMarks.push([el,animation])
  })
 }
 let prev=-1;
 function frame(seconds,s){
  const t=shot(seconds);
  const i=Math.min(6,Math.max(0,Math.floor((t-14.54)/1.85)+1)),u=t-13-1.85*i;
  const stage=i===6?0:Math.floor(10*sat((u-.15)/1.36));
  if(stage!==prev){crack(stage);prev=stage}
  const a=sm(1.8,9.35,t),p=route.getPointAt(a);
  if(t>=1.8&&t<11.6)cast.move([p.x,p.z,p.y*73.485+Math.abs(Math.sin(t*12))*5]);
  if(t>=11.6&&t<death)cast.hide();
  if(t>=death)cast.die();
  if(t>38.5)cast.returnGuest();
  if(seconds>=49.9&&!reacted){reacted=true;tributes()}
  const first=sm(8,12.7,t),back=sm(29.3,32.6,t),pov=first*(1-back);
  const elapsed=t-(14.54+1.85*(i-1));
  const drop=i===0?0:i-1+sm(0,.32,elapsed);
  const fall=sm(23.82,26.25,t),rise=sm(28.5,31.1,t);
  const depth=(drop+6*fall)*(1-rise);
  const look=sm(10.6,12.78,t)*(1-sm(24,25.75,t)*.81)*(1-rise)+rise;
  // Each impact is followed by a continuous recoil, even when the target breaks.
  const cycle=t-13.28-1.85*Math.min(5,Math.max(0,Math.floor((t-13.28)/1.85)));
  const phase=cycle<=0||cycle>=1.62?0:(cycle/.54)%1;
  const moving=phase>0?1:0;
  const swing=moving*(phase<1/3?sm(0,1/3,phase):1-sm(1/3,1,phase));
  const arc=Math.sin(phase*2*PI)*moving;
  const focus=p.clone().add(new V(0,.58,0)),eye=p.clone().add(new V(1.1,2.5,4.2));
  const down=new V(X+.05*Math.sin(t*1.3)*(1-look),1.46+floor-depth-.041*swing,Z+.095);
  const pitch=.12+1.39*look;
  const repair=sm(30,33.4,t)*(1-sm(39.55,42.3,t));
  focus.lerp(new V(X+.52,.4,Z),repair);
  eye.lerp(new V(X+.5,3.25,Z+3.1),repair);
  eye.lerp(down,pov);focus.lerp(down.clone().add(new V(0,-Math.sin(pitch),-Math.cos(pitch))),pov);
  const zoom=sm(0,2.6,t)*(1-sm(39.55,43.8,t)),w=sm(6.4,9.85,t)*(1-sm(39.55,43.35,t));
  travel(s,focus,eye,44+29*pov,w,zoom);
  if(t>38.7)s.cam={x:960,y:540,z:1};
  hole.value=+(t>=14.54&&t<37.22);
  glow.value=.48*sm(23.1,24.1,t)*(1-sm(37.17,37.5,t))*(.59+.09*Math.sin(19*t));
  if(glow.value)for(const o of s.sprites)if(o.anchor&&Math.hypot(o.anchor[0]-X,o.anchor[1]-Z)<3.8)o.bright=(o.bright??1)*(1+glow.value);
  for(let j=0;j<6;j++)blocks[j].visible=t>9&&i===j;
  blocks[0].visible=false;
  paint.value=t>9&&i===0?1:t>=37.22?1-sm(37.78,39.4,t):0;
  fault.position.y=i===0?-.03:.024-i;fault.scale.setScalar(i===0?.94:1);fault.visible=stage>0;
  for(const [j,v] of walls.entries()){v.visible=!!hole.value;v.material.color.setScalar(.39+.43*Math.max(0,1-Math.abs(j/4-depth)/3));if(t>30)v.material.color.multiplyScalar(1-sm(30,31.5,t)*(.78+.215*sm(0,8,j)));if(j>=16)v.material.color.g+=.07*glow.value}
  shadow.visible=t>30.5&&t<37.22;cave.visible=pool.visible=t>17&&t<31.15;lava.map.offset.set(Math.floor(t*7)/32,Math.floor(t*4)/32);
  const flicker=1+.038*Math.sin(t*6)+.016*Math.sin(t*13);
  lava.color.setRGB(.88,.49,.21).multiplyScalar(flicker);
  cliff.color.setScalar(flicker);
  for(const [j,o] of chips.entries()){
   o.visible=i>0&&elapsed<.47;
   if(!o.visible)continue;
   const r=.03+.36*Math.sin(PI*elapsed/.55);
   o.position.set(Math.cos(j*17)*r,-i+1+.12+elapsed*(j%6*.53+1)-9*elapsed*elapsed,Math.sin(j*17)*r);
   o.rotation.set(t*j,t*8,j);o.material=blocks[i-1].material;o.scale.setScalar((.038+j%4*.021)*(1-sm(.17,.47,elapsed)))
  }
  for(const [j,o] of smoke.entries()){
   o.material.transparent=true;o.material.opacity=.65*(1-sm(1,2,o.position.y));o.visible=t>29&&t<38.6;
   const v=(t*.59+j/23)%1;
   o.position.set(.33*Math.cos(j*18)+.21*v,v*2.1,.33*Math.sin(j*18));o.rotation.y=j+t;
   o.scale.setScalar((.08+j%5*.028)*Math.sin(PI*v)*sm(30,31,t)*(1-sm(37.15,38.6,t)))
  }
  updateJanitor(t);
  jan.visible=t>31.1&&t<42.65;
  const walk=sm(31.1,34.45,t)-sm(39.53,42.65,t);
  const mop=sm(37.22,37.8,t)*(1-sm(39.45,40.12,t));
  jan.position.set(6.1-4.93*walk-mop*(1.1+.17*Math.sin(t*8)),.02+.09*Math.abs(Math.sin(t*11))*(walk<1?1:0), .13*mop);
  jan.scale.set(1.22*(1-.49*Math.abs(Math.sin(PI*sm(34.7,35.9,t)))),1.09,1);
  jan.material.rotation=.11*mop*Math.sin(t*8)+.18*Math.sin(2*PI*sm(34.55,36.27,t))-.09*Math.sin(PI*sm(37.1,37.32,t));
  tool.traverse(m=>{if(m.isMesh)m.material.depthTest=m.material.depthWrite=t<11});
  tool.visible=t>8.12&&t<25.98;
  if(t<12){
   const flourish=Math.sin(PI*sm(8.14,9.91,t));
   tool.position.set(.36+.11*flourish,.31+.31*flourish,.13);tool.scale.setScalar(.5*sm(8.15,8.84,t));tool.rotation.set(0,.18,-.42+2*PI*sm(8.29,9.77,t))
  }
  if(t>10){
   const v=sm(10,11.93,t);
   const q=new T.Quaternion().setFromRotationMatrix(ref.matrix);
   const grip=new V(.62-.29*swing-.055*arc,-.52+.18*swing+.104*arc,-.84-.08*swing).applyQuaternion(q).add(eye).sub(scene.position);
   tool.position.lerp(grip,v);tool.scale.setScalar(.5+.18*v);
   tool.quaternion.slerp(q.multiply(new T.Quaternion().setFromEuler(new T.Euler(-.12-.68*swing+.18*arc,-.2+.48*swing+fall*2.6,.26+.77*swing-.22*arc))),v)
  }
  draw(t,i)
 }
 function close(){
  scene.removeFromParent();hud.remove();paint.value=hole.value=glow.value=0;
  for(const [el,animation] of tributeMarks){animation.cancel();el.remove()}
  tributeMarks.length=0;
  for(const [mesh,original,variant] of floorBindings)if(mesh.material===variant)mesh.material=original;
  track.pause();context?.close().catch(()=>{});context=null;
  const actor=cast;cast=null;actor?.restore();
 }
 return {warm,close,dispose(){
   close();
   for(const shader of floorVariants.values())shader.dispose();
   disposeOwned(scene);
   hud.width=hud.height=0;
  },
  status:seconds=>{const t=shot(seconds);return cast.nick+' · '+(t<9?'Walking to the front':t<13?'Pickaxe ready':t<24?'Mining':t<death?'Falling':t<31?'Lost in lava':t<39.55?'Janitor on duty':seconds>=49.9?'Audience tributes':'Returning to wide')},
  begin(options){
   cast=options;reacted=false;prev=-1;
   route=new T.CatmullRomCurve3(options.path.map(([x,z,y])=>new V(x,y/73.485,z)));
   for(const [mesh,original,variant] of floorBindings)if(mesh.material===original)mesh.material=variant;
   excuse=Math.floor(Math.random()*excuses.length);root.add(scene);marks.before(hud);
   if(options.sound||options.localTrack){context=new win.AudioContext();audio(context,options,track,hitClip,signal)}
  },frame
 }
}
