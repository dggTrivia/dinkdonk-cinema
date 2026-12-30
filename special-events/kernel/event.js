const assetBase = new URL('../../shared/', import.meta.url);
import {registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';

// One set of Blender shots serves every film in the rotation.
const films = ['rvZdVqdrkN4','bfSB-T4dCug','GbP9e5UV7qI','YqWWjJFFkZE','nel1PuR0y4g','nO2_XFbG7-Y'];
const asset = name => new URL('../kernel/' + name + '.mp4', assetBase).href;
let bag = [], previous;
function choose() {
  if (!bag.length) bag = [...films];
  const pool = bag.length > 1 ? bag.filter(id => id !== previous) : bag;
  return pool[Math.floor(Math.random()*pool.length)];
}

export function createEvent({T, win, marks, travel, signal}) {
  const doc = win.document;
  const smooth = (a,b,t) => T.MathUtils.smoothstep(t,a,b);
  const eyeStretch=1.30;
  const eyeTime=.5;
  // Let the camera find MovieCritic before starting the dialogue clock.
  const approach=3;
  const biteStart=5.23, eyeHold=.49, diveTime=.72*eyeStretch;
  const pullStart=8.95, pullDuration=8;
  const pullEnd=pullStart+pullDuration, scoreTail=2.75;
  let prepared,state;
  function prepare(options={}) {
    signal?.throwIfAborted();
    if(prepared)return prepared.ready;
    const controller=new AbortController();
    const layer = doc.createElement('div');
    layer.style.cssText='position:absolute;inset:0;overflow:hidden;opacity:0;background:#100b11';
    const desk = doc.createElement('div');
    desk.style.cssText='position:absolute;inset:0;transform-origin:58% 47%';
    const run=prepared={
      controller,signal:signal?AbortSignal.any([signal,controller.signal]):controller.signal,
      layer,desk,videos:[],images:[],lines:[],phase:'seat',since:approach,played:new Set(),end:Infinity
    };
    function video(name,parent=layer,muted=true) {
      const el=doc.createElement('video');
      el.playsInline=true;
      el.preload='auto';
      el.muted=muted;
      el.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none;object-fit:contain;background:black';
      if(name)el.src=asset(name);
      parent.append(el);
      run.videos.push(el);
      return el;
    }
    run.taste=video('after-school');
    layer.append(desk);
    run.room=video('desk',desk);
    run.room.loop=true;
    run.room.playbackRate=.77;
    run.movie=video(null,desk,false);
    run.movie.volume=.85;
    // Lift the projected clip's midtones and reserve headroom for bright frames.
    run.movie.style.filter='brightness(1.10) contrast(.96)';
    // Project the four corners of the Blender screen onto the 1920 x 1080 stage.
    run.movie.style.cssText+=';width:960px;height:540px;transform-origin:0 0;transform:matrix3d(.7500751,-.05146455,0,-.000151373,.05085298,.96657113,0,.000052353,0,0,1,0,644,240,0,1)';
    run.normal=run.movie.style.transform;
    run.outro=video('the-smile');
    run.high=video('overhead',desk);
    run.high.loop=true;
    run.high.playbackRate=.77;
    desk.insertBefore(run.high,run.movie);
    run.detail=video('first-kernel');
    run.drop=video('floor');
    const pixels=doc.createElement('canvas');
    pixels.width=168;pixels.height=140;
    const texture=path=>{
      const image=new win.Image();
      image.src=new URL(path,assetBase).href;
      run.images.push(image);
      return image;
    };
    run.portrait=texture('./pointless-bite-4x.png');
    run.happy=texture('../kernel/okay.png');
    run.side=texture('../kernel/seat-side.webp');
    run.low=texture('../kernel/seat-low.webp');
    run.carton=texture('../roxy3d/out10/items/popcorn@2x.png');
    const jaw=doc.createElement('canvas');
    jaw.width=64;jaw.height=72;
    const speaking=doc.createElement('canvas');
    speaking.width=184;speaking.height=160;
    run.talking=speaking.getContext('2d');
    run.jaw=jaw.getContext('2d');
    run.eyes=pixels.getContext('2d');
    run.ready=Promise.all([
      ...run.videos.filter(v=>v!==run.movie).map(v=>waitForMedia(v,run.signal,'Could not load '+v.src.split('/').pop())),
      ...run.images.map(image=>image.decode()),
      configure(run,options)
    ]);
    return run.ready;
  }

  function configure(run,{memory,music=true,voice=true}) {
    const useRandom=!films.includes(memory);
    const id=useRandom?(run.randomFilm??=choose()):memory;
    if(run.film!==id){
      run.film=id;
      run.movie.src=asset('media/'+id);
      run.movieReady=waitForMedia(run.movie,run.signal,'Could not load the First Kernel flashback');
    }
    // Captions remain visible when the voice channel is muted.
    if(voice && !run.lines.length){
      run.lines=['grumble','remember'].map(name=>{
        const track=new win.Audio();
        track.volume=.4;   // close-miked: at 1 they cover the host
        track.preload='auto';
        track.src=new URL('../kernel/'+name+'.webm',assetBase).href;
        return track;
      });
      run.voiceReady=Promise.all(run.lines.map(track=>waitForMedia(track,run.signal,'First Kernel voice clip unavailable').catch(error=>{
        run.signal.throwIfAborted();
        console.warn(error);
      })));
    }
    if(!voice){run.lines.forEach(releaseMedia);run.lines=[];run.voiceReady=null}
    if(music && !run.music){
      run.music=registerScore(signal,new win.Audio());
      run.music.preload='auto';
      run.music.volume=0;
      run.music.src=new URL('../kernel/le-festin.webm',assetBase).href;
      run.musicReady=waitForMedia(run.music,run.signal,'Could not load the First Kernel score',16000,signal?19:null);
    }
    if(!music){releaseMedia(run.music);run.music=null;run.musicReady=null}
    return Promise.all([run.movieReady,run.musicReady,run.voiceReady]);
  }

  function begin(options) {
    const ready=prepare(options),run=state=prepared;
    run.restoreKernel=options.restoreKernel;
    run.actor=options.cast?.[0];
    run.sound=options.sound;
    if(run.sound) {
      try { run.audio=new win.AudioContext(); run.audio.resume().catch(()=>{}); } catch(e) { console.warn(e); }
    }
    function start(){
      run.signal.throwIfAborted();
      if(!films.includes(options.memory)){
        previous=run.film;
        bag.splice(bag.indexOf(previous),1);
      }
      run.castReady=!!run.actor;
      if(!run.actor)rehearsal(run);
      for(const video of run.videos)video.onerror=()=>fail(run,'Could not load '+video.src.split('/').pop());
      marks.append(run.layer);
      props(run);
      if(run.music)underscore(run);
      run.started=true;
    }
    if(signal)return ready.then(()=>configure(run,options)).then(start);
    // The standalone rehearsal starts immediately and has its own media wait.
    start();
    ready.catch(error=>fail(run,error.message));
  }

  function fail(run,message) {
    if(state!==run || run.signal.aborted || run.error) return;
    run.error=message;
    run.end=(run.now||0)+3;
    run.layer.style.opacity=0;
    run.shade.style.opacity=run.gleam.style.opacity=run.card.style.opacity=0;
    run.music?.pause();
    run.lines.forEach(track=>track.pause());
    run.videos.forEach(v=>v.pause());
    console.warn('The First Kernel',message);
  }

  function play(run,el) {
    el.style.display='block';
    el.play().catch(error=>{
      if(state!==run || run.signal.aborted || error.name==='AbortError') return;
      if(error.name!=='NotAllowedError') return fail(run,error.message);
      run.blocked=true;
      const unlock=()=>{
        if(state!==run) return;
        run.blocked=false;
        run.audio?.resume();
        play(run,el);
      };
      win.top.addEventListener('pointerdown',unlock,{once:true,signal:run.signal});
    });
  }

  function cue(run,key,at,t,type) {
    if(!run.sound || !run.audio || t<at || run.played.has(key)) return;
    run.played.add(key);
    const ctx=run.audio;
    const sweep=type==='rush';
    const carton=type==='carton';
    const tap=type==='tap'||type==='tick';
    // Layer the first snap with lower, quieter husk crackles.
    const flake=type==='flake';
    const count=flake?5:tap?1:sweep?1:carton?14:9;
    for(let i=0;i<count;i++){
      const when=ctx.currentTime+(flake?.024+i*.019:i*.012);
      const amp=ctx.createGain();
      amp.connect(ctx.destination);
      const length=flake?.023:sweep?.58:carton?.065:.013+Math.random()*.036;
        const src=ctx.createBufferSource();
        const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate);
        const data=buffer.getChannelData(0);
        for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
        src.buffer=buffer;
      const filter=ctx.createBiquadFilter();
      filter.type='bandpass';
      filter.frequency.value=flake?480+Math.random()*950:tap?770:sweep?180:carton?470+Math.random()*800:1100+Math.random()*3300;
      if(sweep)filter.frequency.exponentialRampToValueAtTime(2200,when+length);
      src.connect(filter).connect(amp);
      amp.gain.setValueAtTime(.0001,when);
      amp.gain.linearRampToValueAtTime(1.8*(flake?.102:tap?(type==='tap'?.16:.075):sweep?.17:carton?.046:.18),when+(sweep?.27:.002));
      amp.gain.exponentialRampToValueAtTime(.0001,when+length);
      src.start(when);
      src.stop(when+length);
    }
  }

  // The two Blender shots share the iris opening curve. The last decoded
  // frame of the return shot arrives one source frame before the media ends.
  const irisCenters=[[1028,550],[1027,550],[1018,553],[993,550],
    [949,521],[908,499],[875,481],[853,469],[838,461],[828,456],
    [821,452],[816,449],[816,449]];
  const irisRadii=[1660,840,540,350,263,186,130,90,64,48,37,30,0];
  function aperture(r,time,returning=false){
    if(time>=eyeTime){r.layer.style.maskImage='';return}
    const frame=Math.max(0,time*24);
    const pose=Math.max(0,frame-(returning?1:0));
    const i=Math.min(irisCenters.length-2,Math.floor(pose));
    const [x,y]=irisCenters[i].map((v,j)=>T.MathUtils.lerp(v,irisCenters[i+1][j],pose-i));
    const k=Math.min(irisRadii.length-2,Math.floor(frame));
    const radius=T.MathUtils.lerp(irisRadii[k],irisRadii[k+1],frame-k);
    r.layer.style.maskImage='radial-gradient(circle at '+x+'px '+y+'px, transparent '+radius*.71+'px,black '+radius+'px)';
  }

  // The rehearsal uses the same avatar catalog over an empty Lab seat.
  function rehearsal(r){
    const room=r.seat=doc.createElement('div');
    room.style.cssText='position:absolute;inset:0;background:center/cover url('+new URL('../kernel/auditorium.webp',assetBase)+')';
    const backing=r.backing=doc.createElement('div');
    backing.style.cssText=room.style.cssText+';filter:blur(18px) brightness(.5);transform:scale(1.1)';
    marks.append(backing,room);
    const picture=(source,css)=>{
      const im=doc.createElement('img');
      im.style.cssText='position:absolute;'+css;
      if(source)im.src=source;
      room.append(im);return im;
    };
    const face='left:50%;bottom:26%;height:55%;transform:translateX(-50%);image-rendering:auto;';
    r.before=picture('',face);
    r.after=picture('',face+'display:none');
    r.bucket=picture(new URL('../roxy3d/out10/items/popcorn@2x.png',assetBase),'left:60%;top:39%;width:9%');
    picture(new URL('../kernel/auditorium.webp',assetBase),'inset:0;width:100%;clip-path:polygon(38% 82%,38.5% 69%,40% 65%,43% 63%,56% 63%,59% 65%,61% 69%,62% 82%)');
    (async()=>{
      if (!win.GLEmotes) await import('../../shared/gl-emotes.js');
      r.signal.throwIfAborted();
      const list=await (await win.fetch('/dgg/emotes.json',{signal:r.signal})).json();
      await Promise.all([['Pointless',r.before],['FeelsOkayMan',r.after]].map(async ([name,im])=>{
        const url=list.find(e=>e.prefix===name)?.image?.[0]?.url;
        if(!url)throw Error(name+' unavailable');
        const asset = await win.GLEmotes.scaledAsset(url);
        r.signal.throwIfAborted();
        im.src = asset?.src || '/dgg/emote-img?u=' + encodeURIComponent(url);
        await im.decode();
      }));
      r.signal.throwIfAborted();
      r.castReady=true;
    })().catch(()=>fail(r,'Lab avatars unavailable'));
  }
  // Keep the score independent of clip playback and let the host turn effects off.
  function underscore(r){
    const music=r.music;
    if(!signal)music.currentTime=19;
    const start=()=>music.play().catch(e=>{
      if(state!==r||r.signal.aborted||e.name==='AbortError')return;
      if(e.name==='NotAllowedError'){
        win.top.addEventListener('pointerdown',start,{once:true,signal:r.signal});
      }else console.warn('MovieCritic music',e);
    });
    start();
  }
  function props(r){
    const card=r.card=doc.createElement('div');
    card.style.cssText='position:absolute;bottom:0;left:0;right:0;padding:110px 36px 58px;text-align:center;color:#fff9ed;font:600 41px/1.32 Georgia,serif;letter-spacing:.05px;text-shadow:0 2px 5px #120504,0 1px 18px #000;background:linear-gradient(transparent,#120406ab 57%,#0a0305da);opacity:0;pointer-events:none';
    const name=doc.createElement('div');
    name.style.cssText='color:#ffdb96;font:650 21px/1.4 system-ui;letter-spacing:4px;text-transform:uppercase;margin:0 auto 7px';
    name.textContent='MovieCritic';
    r.words=doc.createElement('div');
    card.append(name,r.words);
    r.canvas=doc.createElement('canvas');
    r.canvas.width=1920;r.canvas.height=1080;
    r.canvas.style.cssText='position:absolute;inset:0;pointer-events:none';
    const shade=r.shade=doc.createElement('div');
    shade.style.cssText='position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 72% 76% at 50% 46%,transparent 36%,rgba(43,10,7,.15) 63%,rgba(8,2,5,.67) 100%),linear-gradient(146deg,rgba(255,197,125,.10),transparent 45%)';
    const gleam=r.gleam=doc.createElement('div');
    gleam.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(255,227,159,.26),rgba(248,161,80,.09) 48%,transparent 76%)';
    marks.append(shade,r.canvas,gleam,card);
  }
  // Close-up on the original 42 x 35 Pointless sprite. Author the lids in
  // sprite coordinates so both the rehearsal and any seat get the same cut.
  function recognition(stage,r,u){
    const end=eyeHold+diveTime;
    if(!r.portrait.naturalWidth||u>=end-.04)return;
    const push=smooth(eyeHold,end-.21,u), whip=smooth(end-.21,end,u);
    const scale=(59+84*push)*(1-.77*whip);
    const open=smooth(.055,.216,u)-.095*smooth(.216,.34,u);
    const settle=smooth(.18,.39,u);
    const lift=1.5*open;
    // Composite at four samples per emote pixel before the camera magnifies the face.
    const ctx=r.eyes;
    ctx.setTransform(4,0,0,4,0,0);
    ctx.clearRect(0,0,42,35);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(r.portrait,0,0,42,35);
    for(const side of [-1,1]){
      ctx.save();
      ctx.translate(side<0?15.67:27,side<0?18.08:17);
      ctx.rotate(-.109);
      ctx.scale(side<0?1:.93,1);
      const h=.01+.66*(1-smooth(0,.055,u))+3.54*open;
      // Curved upper lid, shallower lower lid and a slightly loose fold above.
      function almond(w,top,low){
        ctx.beginPath();
        ctx.moveTo(-w,0);
        ctx.bezierCurveTo(-w,-top*1.32,w,-top*1.32,w,0);
        ctx.bezierCurveTo(w,low*1.32,-w,low*1.32,-w,0);
        ctx.closePath();
      }
      almond(4.96,2.38+lift*1.49,1.92+lift*.88);
      ctx.fillStyle='#233d0d';ctx.fill();
      almond(4.73,1.96+lift*1.65,1.44+lift*1.04);
      ctx.fillStyle='#466e1b';ctx.fill();
      ctx.save();
      ctx.translate(0,-.58*open);
      almond(4.34,h*1.09,h*.84);
      ctx.lineWidth=.95;ctx.strokeStyle='#101b08';ctx.stroke();
      ctx.clip();
      const white=ctx.createRadialGradient(.22,.54,1,0,0,4.4);
      white.addColorStop(0,'#f5ded3');white.addColorStop(.68,'#dabdaf');white.addColorStop(1,'#6d5850');
      ctx.fillStyle=white;ctx.fillRect(-5,-5,10,10);
      ctx.translate(-side*(.45+.29*settle)+.22,.18*settle);
      const radius=1.98-.57*smooth(.13,.32,u);
      function disc(x,y,size,color){
        ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
      }
      disc(0,0,radius,'#0d140b');
      disc(0,0,radius*.85,'#454426');
      disc(0,0,radius*.66,'#0e0c0b');
      disc(.37,-.53,.34,'#fffce5');
      disc(-.47,.59,.106,'#ffdf99');
      ctx.restore();
      ctx.restore();
    }
    stage.save();
    stage.globalAlpha=1-smooth(.17,.77,whip);
    stage.translate(960,540);
    stage.scale(scale,scale);
    stage.translate(-21.25,-18.15+open*.40-.75*push);
    stage.imageSmoothingEnabled=true;
    stage.drawImage(ctx.canvas,0,0,42,35);
    stage.restore();
    r.drew=true;
  }

  function gesture(r,u,intro,home){
    r.turn=r.tilt=r.nod=0;
    if(!intro&&!home)return;
    // The line clock follows the recorded performance, including pauses and delayed playback.
    const track=r.lines[home?1:0];
    const v=track&&!track.error?track.currentTime:u-(home?2.77:.62);
    const beat=(a,b,c)=>smooth(a,b,v)*(1-smooth(b,c,v));
    if(intro){
      const shake=beat(1.04,1.41,1.77)-.98*beat(1.41,1.77,2.13)
        +.79*beat(1.77,2.13,2.47)-.52*beat(2.13,2.47,2.93);
      r.turn=shake;
      r.tilt=.069*shake-.041*beat(2.81,3.48,4.12);
      r.nod=.48*beat(.08,.57,1.24)+.22*beat(3.23,3.83,4.33);
    }else{
      // Lift on “Oh”, then nod on “good” and “laugh”.
      r.nod=-.43*beat(.04,.52,1.54)+beat(2.79,3.14,3.52)
        -.18*beat(3.15,3.54,3.83)+.7*beat(3.81,4.15,4.51)+.28*beat(4.51,4.84,5.42);
      r.tilt=-.045*beat(.1,.73,2.01)+.034*beat(3.63,4.36,5.42);
    }
  }


  // The same beat drives the closing jaw, the disappearing kernels and the crack.
  const bites=[1.17,1.54,1.89,2.19,2.49,8.74];
  function mouth(r,open){
    const m=r.jaw;
    m.setTransform(2,0,0,2,0,0);
    m.imageSmoothingEnabled=false;
    m.clearRect(0,0,32,36);
    const drop=Math.round(6*open)/2;
    m.drawImage(r.happy,0,0,32,24,0,0,32,24);
    m.drawImage(r.happy,0,24,32,8,0,24,32,8+drop);
    if(open<.03)return;
    // Keep both corners of the original smile. Lower the chin and roll the lip over it.
    const top=24-2.7*open, bottom=25+drop;
    m.beginPath();m.moveTo(11.5,22);
    m.bezierCurveTo(15,top+1,23,top-1,29.7,23.5);
    m.bezierCurveTo(29,bottom+1.9,16,bottom+1.6,11.5,22);
    m.closePath();m.fillStyle='#290e11';m.fill();
    m.lineWidth=1.4;m.strokeStyle='#833d26';m.stroke();
    m.save();m.clip();
    m.fillStyle='#ac4941';m.beginPath();m.ellipse(22,bottom+.92,6,2.35*open,0,0,Math.PI*2);m.fill();
    m.fillStyle='#eed5ad';m.fillRect(17,top-1,9,2.02*open);
    m.restore();
  }
  function handful(ctx,r,u,crumb){
    const last=u>8, tight=u>=1.68&&!last;
    const bg=tight?r.low:r.side;
    if(![bg,r.happy,r.carton].every(i=>i.naturalWidth))return false;
    const dt=u-(bites.find(at=>u<at+.077)??bites[bites.length-1]);
    const open=smooth(-.216,-.108,dt)*(1-smooth(-.074,0,dt));
    const snap=smooth(-.04,.021,dt)*(1-smooth(.021,.122,dt));
    mouth(r,open);
    ctx.save();
    const z=1+.055*(last?u-8.4:u-.8);
    ctx.drawImage(bg,-960*(z-1),-540*(z-1),1920*z,1080*z);
    const w=tight?1390:last?810:1010;
    const x=tight?-94:last?439:263,y=(tight?-433:last?92:-56)+24*snap-13*open;
    ctx.translate(x,y);ctx.scale(w/32,w/32);
    ctx.rotate((tight?-.023:.019)+.026*snap);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(r.jaw.canvas,0,0,32,36);
    ctx.imageSmoothingEnabled=true;
    const tip=smooth(-.21,-.08,dt)*(1-smooth(-.07,.084,dt));
    ctx.save();ctx.translate(38-1.7*tip,25-2*tip);ctx.rotate(-.25-.27*tip);
    ctx.drawImage(r.carton,-7,-7,14,16);ctx.restore();
    ctx.scale(.032,.032);
    for(let j=0;j<3;j++){
      const q=(dt+.238-j*.015)/.192;
      if(q<0||q>=1)continue;
      const k=1-smooth(.82,1,q);
      crumb(1060-332*q,621+171*q-(52+j*21)*4*q*(1-q),j+q*5,k*(2.4-j*.4));
    }
    if(dt>0&&dt<.077){
      const q=dt/.077;
      for(let j=0;j<4;j++)crumb(845+q*(86+j*31),735-4*q*(1-q)*(36+18*j)+q*122,j+q*6,.36*(1-q));
    }
    ctx.restore();
    const edge=ctx.createRadialGradient(940,507,380,940,507,1120);
    edge.addColorStop(0,'#2e140000');edge.addColorStop(1,'#120402a6');
    ctx.fillStyle=edge;ctx.fillRect(0,0,1920,1080);
    r.drew=true;
    return true;
  }

  // Three 4-bit controls per 25 ms of recorded speech: aperture, rounding, sibilance.
  // Sample the audio clock so buffering or a delayed permission grant also holds the jaw.
  const delivery=["0000201313737a39b39a3aa3aa3aa3a94b95c86b86b86b77b69b5cb4da3ea3fa3f93f93f83f73f63e63d53c43b4393382462451431420410400500601a13d04e04e06c18b2a93c83d75d66e76d85a949a3ab2ac1cb2e94f77e68d68b769858858947a35a34965877a46c26d15d14e13e02e01e00e00d00c00b00b0080251973d93c92c92c92c93a9578656a66b986a948856854a33a465b75a985a93a93a948947a35c14c246953c45a4873a45b37b26d15e05e05e05e05e05d16c27b26c26c16d15d14c23853675855a35a349535812644a8879947a35c25c25b35b25d15e05e06e07d18c18c19c19c19c18c17c16c15c23a11a1090090080060060060060060050050040040030010", "0500600500500500702b17d1ac1bb2db2eb2eb2eb1dc1cc1bc1ac1ac29c28c18c17c17c17c17c17c16c16b2593484374263263162161070070080070060040040040050050050040040040030040040040040040040040050060070070070060060050050161683a67c68d77b7884d62f61e61e71f73d8867b25b22a21a10a00a008023293ab78ba4da3fa3fa3e94a856a35c15d16d16d16c2895b78c5ac4bc5ac77c94ab37c24d13d12d00c00b00a0080070060152539a4c9868b38b38a389577a7877947a35a338314412421631841a53b777785885885993ab29c17b347a22701101131752b7777a36c25d15e15e15e15e16e16d18c2c94e94e93e92e92d92b93a9465942a41a42a55a6a46b24a32741352574855945a35b33c23b355b84da77b85b75a85a85985985884794694494384134011000000000011122031030030040040050050050040030"];
  function syllable(track,index,elapsed){
    const t=track&&!track.error?track.currentTime:elapsed;
    const line=delivery[index],sample=(t+.018)*40;
    if(t<=0||track?.ended||sample>=line.length/3-1)return [0,0,0];
    const i=Math.floor(sample),f=sample-i;
    return [0,1,2].map(j=>{
      const pos=3*i+j;
      return ((1-f)*parseInt(line[pos],16)+f*parseInt(line[pos+3],16))/15;
    });
  }
  function dialogue(ctx,r,home,u){
    const track=r.lines[home?1:0];
    const [level,round,hiss]=syllable(track,home?1:0,u-(home?2.77:.62));
    const open=Math.max(0,(level-.09)*1.13);
    const progress=home?smooth(2.72,8.42,u):smooth(.53,5.18,u);
    const src=home?r.happy:r.portrait;
    const back=home?r.side:r.low;
    if(![src,back,r.carton].every(el=>el.naturalWidth))return;
    const jaw=r.talking;
    const w=home?32:42,h=home?32:35;
    const pixels=home?2:3;
    jaw.setTransform(pixels,0,0,pixels,0,0);
    jaw.imageSmoothingEnabled=false;
    jaw.clearRect(0,0,46,40);
    const drop=Math.round(open*8)/4;
    const split=home?24:26;
    const y=split*src.naturalHeight/h;
    jaw.drawImage(src,0,0,src.naturalWidth,y,0,0,w,split);
    jaw.drawImage(src,0,y,src.naturalWidth,src.naturalHeight-y,0,split,w,h-split+drop);
    if(open>.035){
      // Keep the cigarette fixed at the far corner of Pointless's lip.
      jaw.save();
      jaw.translate(home?21.6:21.05,home?24.85:25.7);
      jaw.rotate(home?.064:-.19);
      const span=(home?7.45:5.4)*(1-.44*round+.06*hiss);
      const high=open*(home?1.86:1.48),low=open*(home?3.2:2.6);
      jaw.beginPath();
      jaw.moveTo(-span,home?-.74:0);
      jaw.bezierCurveTo(-span*.64,-high*1.19,span*.55,-high*1.34,span,home?-.32:0);
      jaw.bezierCurveTo(span*.79,low*1.48,-span*.61,low*1.2,-span,home?-.74:0);
      jaw.closePath();
      jaw.strokeStyle=home?'#8f492e':'#233414';
      jaw.lineWidth=home?1.42:.78;
      jaw.stroke();
      jaw.fillStyle=home?'#2e1015':'#19150e';jaw.fill();
      jaw.clip();
      jaw.fillStyle=home?'#b25a49':'#884535';
      jaw.beginPath();jaw.ellipse(.27,low+.22,span*.67,low*.54,0,0,Math.PI*2);jaw.fill();
      jaw.fillStyle=home?'#f3dbb2':'#cebda0';
      jaw.fillRect(-span*.75,-high-.06,span*1.62,.14+.36*open+.61*hiss);
      jaw.restore();
    }
    ctx.save();
    const drift=home?progress:1-progress;
    ctx.drawImage(back,-145+92*drift,-25,2112,1188);
    const size=home?23+2*progress:21+2.8*progress;
    ctx.translate(873+26*r.turn+31*drift,466+25*r.nod+2*open);
    ctx.rotate(r.tilt);
    ctx.scale(size*(1-.045*Math.abs(r.turn)),size*(1-.033*r.nod));
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(jaw.canvas,0,0,w*pixels,(h+3)*pixels,-w/2,-h/2,w,h+3);
    ctx.restore();
    ctx.save();
    ctx.translate(1395+16*drift,697+11*r.nod);
    ctx.rotate(-.15+.038*r.turn);ctx.drawImage(r.carton,-149,-169,298,338);
    ctx.restore();
    // Keep the lower edge of the sprite tucked behind the velvet backrest.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(115,1110);ctx.quadraticCurveTo(98,785,340,783);
    ctx.bezierCurveTo(745,748,1065,762,1213,777);
    ctx.quadraticCurveTo(1432,781,1446,1110);ctx.closePath();
    const velvet=ctx.createLinearGradient(0,760,0,1040);
    velvet.addColorStop(0,'#862623');velvet.addColorStop(.045,'#621818');
    velvet.addColorStop(.21,'#481013');velvet.addColorStop(1,'#240708');
    ctx.fillStyle=velvet;ctx.fill();ctx.restore();
    const edge=ctx.createRadialGradient(920,461,300,932,485,1120);
    edge.addColorStop(0,'rgba(55,17,0,0)');edge.addColorStop(1,'rgba(16,3,0,.68)');
    ctx.fillStyle=edge;ctx.fillRect(0,0,1920,1080);
    r.drew=true;
  }




  function acting(r,t){
    const home=r.phase==='home',intro=r.phase==='seat',u=t-r.since;
    const outro=r.phase==='outro';
    const outroTime=outro?r.outro.currentTime:0;
    const outroLeft=outro?r.outro.duration-outroTime:0;
    const show=home?smooth(2.59,2.92,u)*(1-smooth(8.25,8.64,u)):intro?smooth(.55,.85,u)*(1-smooth(4.95,5.25,u)):0;
    if((intro||home)&&r.lines.length&&u>=(intro?.62:2.77)&&u<(intro?4.95:8.25)){
      const track=r.lines[home?1:0];
      if(!r.played.has(track)){
        r.played.add(track);
        track.play().catch(err=>{
          if(state!==r||r.signal.aborted||err.name==='AbortError')return;
          if(err.name!=='NotAllowedError'){console.warn('MovieCritic voice',err);return}
          const wake=()=>{
            if(state===r&&r.phase===(intro?'seat':'home')){
              track.currentTime=Math.max(0,r.now-r.since-(intro?.62:2.77));
              track.play().catch(()=>{});
            }
          };
          win.top.addEventListener('pointerdown',wake,{once:true,signal:r.signal});
        });
      }
    }
    if(r.music){
      const normal=.76, underClip=.43, underVoice=.55;
      // Start the score's rise after the clip, and finish it as the iris opens.
      const scoreRise=outro?smooth(.08,r.outro.duration-eyeTime,outroTime):0;
      const level=r.phase==='movie'?underClip:
        r.phase==='taste'?normal+(underClip-normal)*smooth(-.52,0,r.taste.currentTime-r.taste.duration):
        outro?underClip+(normal-underClip)*scoreRise:
        home?normal*(1-smooth(pullEnd+.45,pullEnd+scoreTail,u)):normal*smooth(0,.72,t);
      r.music.volume=level*(1-(r.lines.length?(1-underVoice/normal)*show:0));
    }

    if(show>0&&r.line!==r.phase){
      r.line=r.phase;
      r.words.textContent=home?'Oh. I’d forgotten how good it feels to laugh with you guys.':'Why do I even bother going to the movies anymore?';
    }
    r.card.style.opacity=show;
    r.card.style.transform='translateY('+(1-show)*9+'px)';
    const hit=r.phase==='reaction'?1-smooth(0,.43,u):0;
    const reveal=r.phase==='taste'?1-smooth(0,.86,r.taste.currentTime):0;
    const returning=home?1-smooth(0,1.03,u):outro?smooth(-.21,0,-outroLeft):0;
    r.gleam.style.opacity=Math.max(hit*.72,reveal,returning*.56);
    r.shade.style.opacity=intro?smooth(.24,approach+.42,t):home?1-smooth(pullStart,pullStart+pullDuration,u):
      r.phase==='movie'?0:outro?smooth(-.75,-.08,-outroLeft):r.phase==='taste'?1-smooth(0,.8,u):1;
    const ctx=r.canvas.getContext('2d');
    if(r.drew)ctx.clearRect(0,0,1920,1080);
    r.drew=false;
    gesture(r,u,intro,home);
    r.bob=r.lift=0;
    // Dissolve the whole painted shot together so the seat and face stay opaque to each other.
    const portrait=intro?smooth(-.08,.46,u):1;
    r.canvas.style.opacity=portrait;
    if((intro&&portrait>0&&u<biteStart)||(home&&r.landed&&u>=2.72&&u<8.42)){
      dialogue(ctx,r,home,u);
    }
    if(intro){
      r.lift=.76*smooth(4.86,biteStart,u);
      cue(r,'first-rustle',4.96,u,'carton');
    }
    if(r.phase==='reaction')recognition(ctx,r,u);
    if(!home)return;
    function crumb(x,y,angle,size){
        r.drew=true;ctx.save();ctx.translate(x,y);ctx.rotate(angle);
        ctx.scale(size,size);ctx.shadowColor='#71320e88';ctx.shadowBlur=6;
        for(const [a,b,c] of [[-9,4,'#d08a39'],[6,7,'#ffda8a'],[-8,-7,'#fff3c1'],[7,-5,'#fff8dd']]){
          ctx.fillStyle=c;ctx.beginPath();ctx.arc(a,b,11,0,Math.PI*2);ctx.fill();
        }
        ctx.restore();
    }
    // A loose piece slips over the rim. Cut on its downward movement.
    if(!r.landed){
      const q=(u-.78)/.33;
      if(r.droppedAt===undefined&&q>=0&&q<1){
        r.lift=.16*Math.sin(q*Math.PI);
        crumb((r.seat?1255:1240)-154*q,442-141*q+240*q*q,3*q,1.06+.42*q);
      }
      return;
    }
    // The deliberate first bite has given way to handfuls.
    const closeup=r.drew||((u>=.80&&u<2.72)||(u>=8.42&&u<8.97))&&handful(ctx,r,u,crumb);
    for(const at of bites){
      const d=u-at;
      if(d<-.34||d>.48)continue;
      const lift=Math.sin(Math.PI*Math.max(0,Math.min(1,(d+.34)/.45)));
      const bob=Math.max(0,Math.sin(Math.PI*Math.max(0,Math.min(1,(d+.1)/.24))));
      r.lift=Math.max(r.lift,lift);r.bob=Math.max(r.bob,bob);
      if(d<0&&lift>.15)cue(r,'rustle'+at,at-.32,u,'carton');
      if(d>=0&&d<.19){
        cue(r,'bite'+at,at,u,'crunch');
        cue(r,'flake'+at,at,u,'flake');
      }
      if(closeup)continue;
      for(let j=0;j<4;j++){
        const q=(d+.29-j*.023)/.29;
        if(q<0||q>=1)continue;
        const x=(r.seat?1280:1248)-165*q+Math.sin(q*Math.PI)*j*12;
        const y=(r.seat?443:440)+q*183-(118+j*18)*4*q*(1-q);
        crumb(x,y,5*q+j*2,(1-.7*smooth(.85,1,q))*(1-j*.14));
      }
    }
  }


  function frameSeat(t,s,r){
    const home=r.phase==='home', returning=home||r.phase==='outro';
    // Ease into and out of the wide shot with zero endpoint velocity and acceleration.
    const p=home?Math.min(1,Math.max(0,(t-r.since-pullStart)/pullDuration)):0;
    const settle=p*p*p*(10+p*(-15+6*p));
    const entering=r.phase==='seat';
    const glide=entering?T.MathUtils.smootherstep(t,.14,approach+.28):1;
    const arc=entering?.48*4*glide*(1-glide):4*settle*(1-settle);
    const through=returning?r.outro.duration-r.outro.currentTime:
      r.phase==='taste'?r.taste.currentTime:1;
    // Cut from the tumbling kernel to both eyes. Hold, push, then let the rows recede.
    // Start the whip before the iris appears so it reflects the theatre, not a wall of pixels.
    const elapsed=t-r.since;
    const unwind=r.phase==='reaction'?smooth(eyeHold+diveTime-.21,eyeHold+diveTime,elapsed):0;
    const push=home?1-smooth(0,.62*eyeStretch,elapsed):
      r.phase==='reaction'?(.625+.375*smooth(eyeHold,eyeHold+diveTime-.21,elapsed))*(1-unwind):
      r.phase==='detail'?.625:r.phase==='seat'?.10*smooth(4.7,biteStart,elapsed):
      r.phase==='outro'?1-smooth(0,.205,through):0;
    const weight=glide*(1-settle);
    const retreat=r.phase==='taste'?.32+.68*smooth(0,.34,through):
      r.phase==='outro'?smooth(.016,.42,through):.32*unwind;
    // Match the portrait framing before handing off to the illustrated close-up.
    const match=entering&&!r.seat?smooth(1.96,approach+.26,t):0;
    const scale=1+5.15*push*push-.80*retreat+.42*match;
    const irisOffset=retreat*(1-smooth(.36,.5,through));
    if(r.seat){
      r.bucket.style.transform='translate('+(-74*r.lift)+'px,'+(-52*r.lift)+'px) rotate('+(-21*r.lift)+'deg)';
      (home?r.after:r.before).style.transform='translate(calc(-50% + '+(26*r.turn)+'px),'+(30*r.bob+32*r.nod)+'px) rotate('+r.tilt+'rad) scale('+(1-.035*Math.abs(r.turn))+','+(1-.068*r.bob-.055*r.nod)+')';
      const zoom=scale*(1+.18*weight);
      r.seat.style.maskImage=zoom>=1?'':'radial-gradient(ellipse 50% 50% at center,black 54%,transparent 99%)';
      r.seat.style.transform='translate('+(-62*push*zoom+22*arc-122*irisOffset)+'px,'+(52*push*zoom+30*arc-68*irisOffset)+'px) scale('+zoom+')';
      r.seat.style.filter='blur('+(push*1.6+unwind*(1-unwind)*18)+'px)';
      return;
    }
    const [x,z,h]=r.actor.pos;
    const focus=new T.Vector3(x-.041*match-.084*push-.146*irisOffset/scale,h/Math.sqrt(5400)+.34-.012*match+.07*push+.082*irisOffset/scale,z);
    const eye=focus.clone().add(new T.Vector3(.04+.22*arc,.24+.66*arc,-1.63-1.38*arc));
    travel(s,focus,eye,2*Math.atan(Math.tan(22*Math.PI/180)/scale)*180/Math.PI,weight,weight+.065*arc);
    if(weight>0)s.sprites=s.sprites.map(o=>{
      if(!o.anchor)return o;
      if(o.actorKey===r.actor.key){
        const card={...o,clip:null,bright:1+weight*.3};
        if(o.kernelBucket||o.face){
          const a=o.kernelBucket?r.lift:r.bob;
          if(a||(o.face&&(r.turn||r.tilt||r.nod))){
            const [x0,y0]=o.quad[0],[x1,y1]=o.quad[3],cx=(x0+x1)/2,cy=(y0+y1)/2;
            const face=!!o.face;
            const w=Math.abs(x1-x0),h=Math.abs(y1-y0);
            const angle=face ? .055*a+r.tilt : -.38*a,co=Math.cos(angle),si=Math.sin(angle);
            card.quad=o.quad.map(([x,y])=>[
              cx+(x-cx)*co*(face?1-.035*Math.abs(r.turn):1)-(y-cy)*si+(face?1.4*a+w*.038*r.turn:-6*a),
              cy+(x-cx)*si+(y-cy)*co*(face?1-.084*a-.055*r.nod:1)+(face?3.4*a+h*.055*r.nod:-4.7*a)
            ]);
          }
        }
        return card;
      }
      const near=o.anchor[1]<z-.3 && Math.abs(o.anchor[0]-x)<1.6;
      return {...o,alpha:(o.alpha??1)*(1-weight*(near?1:.55))};
    });
  }
  function frame(t,s){
    const r=state;
    if(!r?.started||r.error)return;
    r.now=t;
    if(t-r.since>90)return fail(r,'Playback stalled');
    // Hold the seat performance while the camera follows one loose kernel.
    if(r.phase==='home'&&!r.landed&&(r.droppedAt!==undefined||t-r.since>=1.11)){
      if(r.droppedAt===undefined){
        r.droppedAt=t;
        r.outro.style.display='none';
        r.layer.style.maskImage='';
        r.layer.style.opacity=1;
        play(r,r.drop);
      }
      cue(r,'floor-hit',.70,r.drop.currentTime,'tap');
      cue(r,'floor-bounce',.965,r.drop.currentTime,'tick');
      r.since=t-1.11;
      if(r.drop.ended){
        r.since=t-.80;
        r.landed=true;
        r.layer.style.opacity=0;
        r.drop.style.display='none';
        r.end=r.since+pullEnd+(r.music?scoreTail:.22);
      }else if(t-r.droppedAt>15)return fail(r,'Popcorn shot stalled');
    }
    acting(r,t);
    frameSeat(t,s,r);
    const change=phase=>{r.phase=phase;r.since=t};
    if(r.phase==='seat'){
      if(!r.castReady||!r.videos.every(v=>v.readyState>=2)){
        if(t>17)fail(r,'Video loading timed out');
        return;
      }

      if(t-r.since<biteStart)return;
      change('detail');
      r.layer.style.opacity=1;
      play(r,r.detail);
    }
    if(r.phase==='detail'){
      if(!r.detail.ended)return;
      r.detail.style.display='none';
      r.layer.style.opacity=0;
      change('reaction');
      recognition(r.canvas.getContext('2d'),r,0);
      cue(r,'first-crunch',0,0,'crunch');
    }
    if(r.phase==='reaction'){
      const beat=t-r.since;
      cue(r,'zoom',eyeHold+diveTime-.44,beat,'rush');
      if(beat<eyeHold+diveTime)return;
      r.taste.playbackRate=1/eyeStretch;
      change('taste');
      play(r,r.taste);
    }
    if(r.phase==='taste'){
      const u=r.taste.currentTime;
      if(u>=eyeTime&&r.taste.playbackRate!==1)r.taste.playbackRate=1;
      aperture(r,u);
      r.layer.style.opacity=1;
      cue(r,'kid',51/24,u,'crunch');
      if(r.taste.ended){
        r.taste.style.display='none';
        change('movie');
        play(r,r.room);
        play(r,r.high);
        play(r,r.movie);
      }
    }
    if(r.phase==='movie'){
      const u=r.movie.currentTime,left=r.movie.duration-u;
      // Cut the room and projection together. The clip keeps its own clock and audio.
      const above=u<3.1||left<2.4;
      if(above!==r.above){
        r.above=above;
        r.high.style.visibility=above?'visible':'hidden';
        r.movie.style.transform=above?'matrix3d(.38114745,.09857962,0,-.000282892,.2497411,.85987434,0,.000262503,0,0,1,0,895,78,0,1)':r.normal;
      }
      const amount=above?0:smooth(3.1,6.4,u)*smooth(2.4,4.7,left);
      r.desk.style.transform=above?'scale('+(1+.055*smooth(0,3.1,u))+')':'translateX('+(-7.5*amount)+'%) scale('+(1+.66*amount)+')';
      if(r.movie.ended){
        r.room.pause();r.high.pause();
        r.desk.style.display='none';
        change('outro');
        if(r.actor)r.actor.kernelFace='FeelsOkayMan';
        else {r.before.style.display='none';r.after.style.display='block'}
        play(r,r.outro);
      }
    }
    if(r.phase==='outro'){
      const left=r.outro.duration-r.outro.currentTime;
      cue(r,'snap',-(eyeTime+.12),-left,'rush');
      if(left<=eyeTime&&r.outro.playbackRate===1)r.outro.playbackRate=1/eyeStretch;
      aperture(r,left,true);
      if(r.outro.ended){
        r.layer.style.opacity=0;
        change('home');
        r.end=t+r.drop.duration+.31+pullEnd+(r.music?scoreTail:.22);
      }
    }
  }

  function close(completed=false){
    const r=state;
    state=null;
    try {r?.restoreKernel?.(completed===true&&!r.error&&r.phase==='home')}
    finally {if(!signal)dispose()}
  }
  function dispose(){
    const r=prepared;
    prepared=null;
    if(!r)return;
    r.controller.abort();
    for(const el of r.videos){
      el.onerror=null;
      releaseMedia(el);
    }
    r.lines.forEach(releaseMedia);
    releaseMedia(r.music);
    for(const image of r.images)image.removeAttribute('src');
    for(const image of r.seat?.querySelectorAll('img')??[])image.removeAttribute('src');
    r.shade?.remove();r.gleam?.remove();r.card?.remove();r.canvas?.remove();
    r.audio?.close().catch(()=>{});
    r.seat?.remove(); r.backing?.remove();
    r.layer.remove();
  }
  function status(){
    const r=state;
    if(!r)return 'Restoring camera';
    if(r.error)return r.error;
    if(r.blocked)return 'Click the 3D viewer to start clip audio';
    if(r.phase==='movie')return 'Flashback · '+Math.floor(r.movie.currentTime)+' / '+Math.round(r.movie.duration)+' s';
    return r.phase==='home'?'Back in the cinema · FeelsOkayMan':['seat','detail','reaction'].includes(r.phase)?'MovieCritic · Pointless':'The First Kernel';
  }
  return {prepare,begin,frame,close,dispose,status,get duration(){return state?.end??0}};
}
