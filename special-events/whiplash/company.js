import {inkWitness} from './witness.js';
import {directStare,travel} from './acting.js';
import {delivery} from './delivery.js';

// Whiplash only. Invert the reviewed portraits relative to normal staging.
// The reverse camera angle still changes sides for both leads.
const reverseDrummers = new Set([
  "BasedWatM8", "BERN", "BibleThump", "BINGQILIN", "BOGGED",
  "BONK", "catJAM", "CheckEm", "ChibiDesti", "Clueless",
  "ComfyAYA", "ComfyCat", "ComfyDog", "Cucked", "CUTESTINY",
  "DatGeoff", "DERPSTINY", "DonoWall", "DRAMA", "Dravewin",
  "FeedNathan", "FeelsDankMan", "FISHIES", "FourHead", "FuckMyChungusLife",
  "GAGAGA", "GAMBA", "GatoPls", "GODSTINY", "GSN",
  "hesRight", "Hollow", "IDidntKnowThat", "IMEANNN", "INREALLIFE",
  "ItsFine", "JAMSTINY", "JustCantProveItYet", "Kappa", "KappaRoss",
  "KING", "KYSNOW", "LIES", "lookDown", "MASTERB8",
  "mhm", "MiyanoBird", "MLADY", "monkaS", "monkaVirus",
  "NAILS", "Nappa", "nathanTiny1", "NOBULLY", "NOPERS",
  "NOWWHAT", "OhKrappa", "OhMyDog", "OhNo", "OverRustle",
  "PARDNER", "peepoRiot", "PepegaCredit", "PepeSteer", "PepoThink",
  "PepoWant", "RATTED", "RightThere", "SALUTE", "ShrimpleAs",
  "Slumlord", "SMASHit", "SNAP", "SOY", "SoyPoint",
  "Stare", "SWEATSTINY", "THATNINJA", "tonyW", "triHarder",
  "WarmWaterPort", "WhoahDude", "Wowee", "YAP", "YEEHAW"
]);

// Pin the non-seasonal 4x portraits locally so the company survives a roster refresh.
const accent = (t,at,w) => Math.exp(-(((t-at)/w)**2));
const sm = (t,a,b) => { const x=Math.max(0,Math.min(1,(t-a)/(b-a))); return x*x*(3-2*x); };
const hold = (t,a,b,c,d) => sm(t,a,b)*(1-sm(t,c,d));

// Source-checked V2 dialogue windows. Keep the listener still on a reply.
const replies = [
  [52.84,53.62],[55.33,56.10],[60.41,61.24],[65.00,65.86],
  [67.86,72.24],[74.86,75.39],[77.21,80.91],[81.45,82.20],
  [90.29,91.10],[106.31,107.11],[109.38,109.89],[113.26,113.83],
  [114.95,115.55],[117.64,118.57],[122.34,123.33],[125.70,126.50],
  [128.04,129.20],[146.37,147.70]
];
const counts = [.84,1.55,2.06,2.493,10.83,11.44,11.96,12.474,18.32,18.77,19.42,22.33,22.94,23.57];
function speech(t) {
  let answer=0;
  for(const [a,b] of replies)answer+=sm(t,a-.1,a+.04)*(1-sm(t,b-.06,b+.09));
  const voice=(delivery[Math.round(t*30)]||0)*.01;
  const teacher=(t<2.25 || t>7.30&&t<12.30 || t>15.2&&t<19.34 ||
    t>21.2&&t<23.51 || t>40.8&&t<161.65) ? (1-answer)*voice : 0;
  return {teacher,answer:answer*(.33+.67*voice)};
}

// Use the standard animated variants inside rehearsal. The real audience is untouched.
async function regularPortrait(win,name,signal){
  if (!['NODDERS','NOPERS'].includes(name)||!win.ImageDecoder) return null;
  const r=await fetch(new URL('textures/'+name+'.png',import.meta.url),{signal});
  if (!r.ok)return null;
  const dec=new win.ImageDecoder({data:await r.arrayBuffer(),type:'image/png',preferAnimation:true});
  try{
    await dec.tracks.ready;
    const frames=[];
    for(let i=0;i<dec.tracks.selectedTrack.frameCount;i++){
      signal.throwIfAborted();
      const {image}=await dec.decode({frameIndex:i});
      try{
        const c=win.document.createElement('canvas');
        c.width=image.displayWidth;c.height=image.displayHeight;
        c.getContext('2d').drawImage(image,0,0);
        frames.push({src:c,sx:0,sy:0,sw:c.width,sh:c.height,ms:image.duration/1000||80});
      }finally{image.close();}
    }
    return {frames,w:frames[0].sw,h:frames[0].sh,plain:true};
  }finally{dec.close();}
}

export function createCast(T, win, scene, nodes, signal) {
  const anchors = new Map(), pictures = new Map(), actors = [];
  const reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  for (const track of nodes.filter(n => n.emote)) {
    const anchor = new T.Group();
    anchor.name = track.name;
    const canvas = win.document.createElement('canvas');
    canvas.width=canvas.height=/^(Student|Teacher)/.test(track.name)?640:256;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const material = new T.MeshBasicMaterial({map,alphaTest:.15,side:T.DoubleSide,color:0xffcd96});
    material.onBeforeCompile = shader => {
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', [
        '#include <map_fragment>',
        'float sideFalloff = smoothstep(-0.1,1.15,vMapUv.x*.62+vMapUv.y*.58);',
        'diffuseColor.rgb *= .245 + .84*sideFalloff;',
        'diffuseColor.rgb += vec3(.026,.012,.004)*sideFalloff;',
        'float backRim = 1.-texture2D(map, vMapUv+vec2(.008,.006)).a;',
        'diffuseColor.rgb += vec3(.42,.165,.035)*backRim*sideFalloff;'
      ].join('\n'));
    };
    if(!/^(Student|Teacher)/.test(track.name)) material.color.multiplyScalar(.68);
    const face = new T.Mesh(new T.PlaneGeometry(),material);
    anchor.add(face);
    anchors.set(track.name,anchor);
    scene.add(anchor);
    actors.push({anchor,face,canvas,map,ctx:canvas.getContext('2d'),track});
  }
  const student = anchors.get('Student | Run selection');
  const teacher = anchors.get('Teacher | Stare');
  const alternate = anchors.get('Alternate | reserved');
  const lead = actors.find(a=>a.anchor===student);
  async function load(name) {
    const ext = '.png';
    const r = await fetch(new URL('textures/'+name+ext, import.meta.url),{signal});
    if (!r.ok) throw Error('Portrait unavailable '+name);
    const image = await win.createImageBitmap(await r.blob());
    if (signal.aborted) { image.close(); signal.throwIfAborted(); }
    pictures.set(name,image);
  }

  function size(actor,w,h) {
    const actorWidth = actor.anchor===student ? .58 : actor.anchor===teacher ? .56 :
      actor.anchor===alternate ? .50 : .48;
    const scale = actorWidth / Math.max(w,h);
    actor.width = w * scale;
    actor.height = h * scale;
    actor.face.scale.set(actor.width,actor.height,1);
    actor.ctx.imageSmoothingQuality = "high";
  }
  function still(actor,name) {
    const image = pictures.get(name);
    const inked=name==='REE'||name==='ChokeDank';
    if (actor.anchor!==student && actor.anchor!==teacher) {
      // Keep each fixed witness at its native 4× aspect and texel grid.
      actor.canvas.width=image.width*(inked?4:1);
      actor.canvas.height=image.height*(inked?4:1);
    }
    size(actor,image.width,image.height);
    actor.ctx.clearRect(0,0,actor.canvas.width,actor.canvas.height);
    actor.ctx.drawImage(image,0,0,actor.canvas.width,actor.canvas.height);
    if(inked)inkWitness(actor,name);
    actor.map.needsUpdate = true;
    actor.name = name;
  }
  const seats = Object.freeze({
    "Teacher | Stare": "Stare",
    "Alternate | reserved": "nathanPEPE",
    "Band 01": "diNoThanks",
    "Band 02": "ChokeDank",
    "Band 03": "diNOWAY",
    "Band 04": "OhNo",
    "Band 05": "Chud",
    "Band 06": "ItsFine",
    "Band 07": "ComfyFerret",
    "Band 08": "REE",
    "Band 09": "nathanYee",
    "Band 10": "ComfyCat",
    "Band 11": "EVIL",
    "Band 12": "YeeSmug",
    "Bass": "pepeSmug"
});
  function ensemble() {
    for(const actor of actors) {
      if(actor===lead)continue;
      still(actor,seats[actor.anchor.name]);
    }
  }
  async function prepare() {
    await Promise.all(Object.values(seats).map(load));
    signal.throwIfAborted();
    still(lead,'nathanPEPE');
    ensemble();
  }

  // Sample the auditorium job on the media clock. Do not dispose its borrowed frames.
  let portrait = ()=>{};
  async function select({cast}) {
    const name = cast[0].kernelFace || cast[0].emName;
    let job = await regularPortrait(win,name,signal).catch(()=>null);
    signal.throwIfAborted();
    if (!job) job = await win.GLEmotes.emoteFrames(name).catch(()=>null);
    signal.throwIfAborted();
    if (!job?.frames.length) {
      const src=win.SB.emotes.imageUrls.get(name);
      if(!src) throw Error('No portrait available for '+name);
      const image=new win.Image();
      image.src=src;
      await image.decode();
      signal.throwIfAborted();
      const {width:w,height:h}=image;
      job={w,h,frames:[{src:image,sx:0,sy:0,sw:w,sh:h,ms:100}]};
    }

    const {w,h,frames}=job, {canvas,ctx}=lead;
    lead.plain = !!job.plain;
    size(lead,w,h);
    let total=0,prev=-1;
    const ends=frames.map(f=>total+=f.ms||100);
    const intro=job.intro||0, loop=total-intro;
    const facingRight=job.plain ? name==='NODDERS' : win.SB.emoteFacing?.(name)==='right';
    lead.right=facingRight!==reverseDrummers.has(name);
    portrait = seconds => {
      let t=reduced?0:Math.max(0,seconds*1000);
      if(job.plays && t>=loop*job.plays)t=total;
      else if(!job.seek && !job.once && t>=intro && loop>0)t=intro+(t-intro+(job.offset||0))%loop;
      let index=job.seek ? Math.floor(t/(job.tick||16)) : ends.findIndex(end=>t<end);
      if(index<0)index=frames.length-1;
      if(index===prev)return;
      prev=index;
      const f=job.seek?job.seek(t):frames[index];
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.save();
      ctx.scale(canvas.width/w,canvas.height/h);
      if(f.tf?.startsWith('matrix(')){
        const [x,y]=job.origin;
        ctx.translate(x,y);ctx.transform(...f.tf.slice(7,-1).split(',').map(Number));ctx.translate(-x,-y);
      }
      ctx.globalAlpha=f.op??1;
      if(f.hue)ctx.filter=f.hue;
      ctx.drawImage(f.src,f.sx,f.sy,f.sw,f.sh,0,0,w,h);
      const nw=f.src.naturalWidth||f.src.width;
      if(f.repeat && f.sx+f.sw>nw+.001)ctx.drawImage(f.src,f.sx-nw,f.sy,f.sw,f.sh,0,0,w,h);
      ctx.restore();
      lead.map.needsUpdate=true;
    };
    portrait(0);
  }

  const principal=actors.find(a=>a.anchor===teacher);
  const pool=new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){vec2 r=v-.5;gl_FragColor=vec4(.005,.002,.001,.91*exp(-16.*dot(r,r)));}'
  }));
  scene.add(pool);pool.rotation.x=-Math.PI/2;
  const slaps=[69.525,70.995,78.35,79.66];
  function act(camera,t,shot,time) {
    portrait(time);
    const cut=camera.userData.cut;
    teacher.userData.cut=cut;
    const profile=shot==='11 profiles';
    const {teacher:talking,answer}=speech(t);
    const count=counts.reduce((a,b)=>a+accent(t,b-.10,.075)-.76*accent(t,b,.064),0);
    const rise=.063*accent(t,122.67,.27)+.120*accent(t,126.04,.31)+.176*accent(t,128.41,.32);
    const fold=hold(t,129.44,133.09,141.53,142.04);
    if(cut===58||cut===59){
      student.position.y+=rise-.11*fold;
      student.position.x-=.29*rise;
      student.position.z-=.045*fold;
    }
    if(t>149.38&&t<157.4) {
      const u=sm(t,149.38,152.64),v=sm(t,152.64,155.9);
      teacher.position.x=T.MathUtils.lerp(-.84,-3.13,u)*(1-v);
      teacher.position.z=.32+4.98*v;
      const a=sm(t,152.39,154.27),b=sm(t,152.72,155.22);
      student.position.x=1.28*a;
      student.position.z=-.30*a+.36*Math.sin(a*Math.PI);
      student.position.y=1.20+.53*Math.sin(a*Math.PI);
      alternate.position.x=1.28*(1-b);
      alternate.position.z=-.30*(1-b)-.31*Math.sin(b*Math.PI);
      alternate.position.y=1.22+.04*b-.10*Math.sin(b*Math.PI)+.245*sm(t,149.56,150.6)*(1-sm(t,152.5,153.54));
    }
    const traveling=time<12.012||t>163.0295;
    const half=lead.height*.5*(lead.plain?1.14:1);
    const stride=traveling?travel(T,sm,student,time,shot,half):0;
    pool.visible=traveling;
    if(traveling){
      pool.position.set(student.position.x,.046,student.position.z);
      const spread=.86+.36*student.position.y;
      pool.scale.set(spread,.59*spread,1);
      if(shot==='15 walk'){
        camera.position.set(-.51,1.03,3.71);
        camera.lookAt(-1.53,half+.09,student.position.z);
        camera.fov=33;
      }else if(shot==='04 floor'){
        camera.position.set(6.61,1.91,3.77);
        camera.lookAt(-.84,.83,.43+student.position.z*.68);
        camera.fov=17.86;
      }else{
        camera.position.set(-2.78,1.46,3.92);
        camera.lookAt(time<12.012?-.65+.62*sm(time,10.6,11.61):.64,.591+.428*sm(time,10.62,11.38),0);
        camera.fov=26.7;
      }
      camera.focus=camera.position.distanceTo(student.position);
      camera.updateProjectionMatrix();
    }
    const shout=directStare(principal,pictures.get('Stare'),t,talking,reduced);
    const recoil=slaps.reduce((a,b)=>a+hold(t,b,b+.072,b+.092,b+.37),0);
    const warning=slaps.reduce((a,b)=>a+hold(t,b-.49,b-.17,b-.075,b),0);
    const bandPlaying=hold(t,2.29,2.63,6.47,6.69)+hold(t,12.27,12.54,14.03,14.24)+
      hold(t,23.49,23.68,38.88,39.16)+sm(t,161.27,161.79);
    for (let i=0;i<actors.length;i++) {
      const {anchor,face,width,height}=actors[i];
      let lean=0, mirror=false, expansion=1;
      if (anchor===student) {
        lean = stride -
          .046*sm(t,92,98) + .046*sm(t,146,151);
        if(lead.plain&&!traveling)anchor.position.y+=.036;
        if(!traveling){
          const check=accent(t,9.78,.32)-.54*accent(t,10.22,.22)+.86*accent(t,22.45,.3);
          const brace=hold(t,63.57,64.05,64.52,64.90)+.7*warning;
          const hesitation=accent(t,88.82,.18);
          const bow=hold(t,93.88,94.73,96.8,97.32)+1.35*hold(t,98.28,100.01,106.29,106.87);
          const reply=hold(t,146.31,146.60,147.18,147.49);
          const dip=accent(t,55.72,.19)+accent(t,90.70,.21)+.5*accent(t,106.73,.19);
          const silence=hold(t,46.2,47.7,51.4,52.25);
          lean+=.108*check-.083*accent(t,25.2,1.33)+.10*brace-.25*recoil;
          lean+=.065*hesitation+.071*bow+.055*dip-.157*reply-.045*silence;
          anchor.position.x+=.070*recoil+.022*bow;
          anchor.position.y+=.040*brace-.080*recoil-.032*bow-.013*dip+.083*reply;
          expansion+=.048*reply;
          if(cut===58||cut===59)lean+=.094*fold-.53*rise;
          else if(cut<61)lean+=.048*answer*(profile?-1:1);
        }else{
          expansion-=.085*(accent(time,10.8,.074)+accent(time,11.555,.062));
        }
        if (lead.plain)expansion*=1.14;
        mirror=lead.right!==profile;
      } else if (anchor===teacher) {
        const leanIn=sm(t,62,64)*(1-sm(t,147,149));
        const windup=hold(t,37.91,38.36,38.65,38.91);
        const followThrough=hold(t,38.78,38.99,39.14,39.47);
        const demand=accent(t,89.94,.31)+.65*accent(t,106.07,.32);
        const listen=hold(t,57.52,57.94,58.26,58.47);
        const checkBand=hold(t,119.29,119.91,121.61,121.97)+hold(t,148.34,149.06,149.38,149.61);
        lean=(profile?1:-1)*(.071*leanIn+.073*recoil+.025*talking+.11*shout+.07*demand);
        lean+=.088*count+.192*windup-.212*followThrough+.035*listen-.052*checkBand;
        expansion+=.022*talking+.045*shout;
        anchor.userData.base=anchor.position.y;
        anchor.position.y+=.01*talking+.018*count-.038*windup+.071*followThrough;
        if(t>63&&t<149){
          anchor.position.x+=.052*shout*(1-answer)+.033*demand;
          anchor.position.y-=.023*hold(t,94.73,97.01,117.4,120.1);
          if(cut===58)anchor.position.x+=.045*hold(t,129.61,131.0,140.8,141.57);
        }
        mirror=profile;
      } else {
        // Eyelines converge on the kit in the two witness angles.
        mirror=['Band 02','Band 06','Band 08','Band 10'].includes(anchor.name);
        if(anchor.name==='Bass'){
          anchor.visible=!['13 shared','12 single','09 teacher','07 recovery','05 duck'].includes(shot);
          anchor.position.x-=.26;
          anchor.position.z-=.09;
        }
        lean=.034*Math.sin(i*2.37);
        const delay=.023*(i%5);
        const shock=hold(t,40.08+delay,40.225+delay,40.32+delay,40.76+delay);
        const listen=cut===56?hold(t,120.11+delay,120.45+delay,120.68+delay,120.89+delay):0;
        if(anchor!==alternate){
          lean+=(i%2?1:-1)*(.173*shock+.079*listen);
          anchor.position.y+=.056*shock-.035*listen;
        }else {lean+=.056*accent(t,149.94,.46);mirror=true;}
        const nod=Math.sin(t*12.26-i*.09)*bandPlaying;
        lean+=.034*nod;
        anchor.position.y+=.014*nod;
        if(anchor===alternate){
          anchor.position.y-=.065*accent(t,40.23,.33);
          lean+=.165*accent(t,5.37,.13)-.085*accent(t,5.62,.094)-.106*accent(t,10.32,.29);
        }
        if(shot==='17 bell line'||shot==='18 second row')expansion*=1.09;
      }
      if(anchor===student && shot==='01 podium') anchor.visible=false;
      else if(anchor===student) anchor.visible=true;
      if(anchor===teacher && (shot==='12 single'||(shot==='14 change'&&t>149.36)))anchor.visible=false;
      else if(anchor===teacher)anchor.visible=true;
      anchor.scale.set(1,1,1);
      anchor.quaternion.copy(camera.quaternion);
      face.rotation.z=lean;
      if(anchor===student&&shot==='02 reverse')anchor.position.y+=.012;
      if(anchor===alternate&&shot==='02 reverse')anchor.position.x-=.117;
      if(anchor===teacher&&shot==='13 shared')anchor.position.x-=.046;
      face.rotation.y=(anchor===teacher?-1:1)*(profile?-.38:shot==='13 shared'?.22:0);
      if(anchor===teacher&&!profile){
        face.rotation.y-=.22*hold(t,27.15,29.87,31.20,31.69);
        face.rotation.y+=.25*hold(t,37.91,38.50,38.87,39.43);
        face.rotation.y-=.25*hold(t,119.30,119.90,121.62,121.91);
      }
      if(anchor===student&&shot==='07 recovery')face.rotation.y=-.46;
      if(anchor===student&&t>=0&&t<149&&shot==='12 single')face.rotation.y=-.23;
      if(anchor===student&&cut===58)face.rotation.y+=.24*fold-.80*rise;
      face.scale.set((mirror?-1:1)*width*expansion,height*expansion,1);
    }
  }
  function release() { for (const img of pictures.values())img.close(); pictures.clear(); }
  signal.addEventListener('abort',release,{once:true});
  return {anchors,student,teacher,alternate,prepare,select,act};
}

// A wheeled rostrum with a sliding inner post keeps the conductor planted at eye level.
export function addPodium(T,scene,objects,{teacher}) {
  const throne=objects.get('DrumThrone');
  if (!throne) throw Error('Drum throne missing');
  throne.scale.multiply(new T.Vector3(1.50,1.68,1.50));
  throne.position.z=-.087;
  const spare=objects.get('Room | Spare drummer chair');
  if (spare)spare.scale.multiply(new T.Vector3(1.22,1.37,1.22));
  const stand = new T.Group();
  const deck = new T.Group();
  scene.add(stand);
  stand.add(deck);
  const metal=new T.MeshStandardMaterial({color:0xbda794,roughness:.22,metalness:.79});
  const gold=new T.MeshStandardMaterial({color:0xc79955,roughness:.31,metalness:.65});
  const wood=new T.MeshStandardMaterial({color:0x642e1c,roughness:.36});
  const black=new T.MeshStandardMaterial({color:0x211e1b,roughness:.52});
  function part(parent,geo,mat,x,y,z) {
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z); parent.add(m);
    return m;
  }
  function ring(parent,r,h,mat,y) {
    return part(parent,new T.CylinderGeometry(r,r,h,48),mat,0,y,0);
  }
  ring(deck,.335,.061,wood,-.042);
  ring(deck,.338,.008,gold,-.022);
  ring(deck,.322,.012,black,-.006);
  ring(deck,.168,.054,black,-.092);
  ring(deck,.041,.61,metal,-.408);
  ring(stand,.057,.59,black,.44);
  for(const y of [.18,.66,.716])ring(stand,.062,.023,gold,y);
  ring(stand,.17,.08,black,.152);
  // A raised padded seat for the reserve player. The four legs remain grounded.
  const cushion = new T.Group();
  scene.add(cushion);
  cushion.position.set(1.28,0,-.30);
  ring(cushion,.062,.205,metal,.738);
  ring(cushion,.186,.036,wood,.844);
  ring(cushion,.227,.092,black,.899);
  ring(cushion,.228,.004,gold,.9);
  const baton = new T.Group();
  teacher.add(baton);
  const stick = new T.MeshStandardMaterial({color:0xffeac2,roughness:.47});
  part(baton,new T.CylinderGeometry(.0032,.0065,.346,14),stick,0,.173,0);
  part(baton,new T.CylinderGeometry(.012,.009,.089,14),wood,0,-.044,0);
  part(baton,new T.CylinderGeometry(.013,.013,.017,14),gold,0,-.004,0);
  const wheels=[];
  for(let i=0;i<5;i++){
    const leg=new T.Group();stand.add(leg);leg.rotation.y=i*2*Math.PI/5;
    part(leg,new T.BoxGeometry(.062,.043,.265),metal,0,.116,.172).rotation.x=.095;
    const wheel=part(leg,new T.CylinderGeometry(.052,.052,.053,20),black,0,.056,.297);
    wheel.rotation.z=Math.PI/2;
    wheels.push(wheel);
    part(leg,new T.CylinderGeometry(.022,.022,.055,16),gold,0,.056,.297).rotation.z=Math.PI/2;
  }
  return t=>{
    const p=teacher.position;
    const cut=teacher.userData.cut;
    const playing=t>=-.3&&t<26.86 || t>=156.8&&t<163.02;
    const beat=[...counts,160.27,160.79,161.25,161.76].reduce((a,b)=>a+accent(t,b,.077)-.68*accent(t,b-.14,.105),0);
    const cutoff=accent(t,6.58,.29)+accent(t,14.23,.25)+accent(t,21.23,.28);
    const reset=hold(t,6.25,6.58,6.91,7.17);
    const pickup=hold(t,20.75,21.66,21.87,22.15);
    const first=hold(t,0,.2,1.78,2.06);
    const correction=accent(t,7.85,.20)+.46*accent(t,8.73,.23);
    const check=hold(t,19.07,19.38,19.87,20.27);
    const closeCue=hold(t,69.39,69.68,69.89,70.35)+hold(t,72.25,72.53,72.77,73.1)+
      hold(t,76.21,76.48,76.59,76.88);
    baton.visible=playing||closeCue>.015;
    if(closeCue>.015){
      baton.position.set(.20,-.29+.09*closeCue,.056);
      baton.rotation.z=-1.31+.55*closeCue;
    }else{
      // The high cue on cut 9 travels up the outside of Stare's silhouette.
      baton.position.set(.262+.084*pickup+.14*reset,-.14-.049*beat+.024*cutoff-.023*first-.043*check,.056);
      baton.rotation.z=-.91-.75*beat+.62*cutoff+1.04*pickup-.66*reset-.19*correction-.48*check;
    }
    const tight=cut>=26&&cut<=55&&cut!==29&&cut!==35 || cut>=58&&cut<=62;
    stand.visible=teacher.visible&&!tight;
    stand.position.set(p.x,.018,p.z);
    deck.position.y=teacher.userData.base-.018-.242+.012;
    for(const wheel of wheels)wheel.rotation.x=(5.3-p.z-p.x)/.052;
  };
}
