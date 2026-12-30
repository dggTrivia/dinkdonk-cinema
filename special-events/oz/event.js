const assetBase = new URL('../../shared/', import.meta.url);
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createLeftDoor} from './oz-exit.js';
import {createHall} from './oz-hall.js';
import {createJourney} from './oz-journey.js';
import {createFoley} from './oz-audio.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {primeEventTextures} from '../../shared/event-model.js';
import {registerScore,releaseMedia,scoreFade,waitForMedia} from '../../shared/feature-media.js';

const prelude=5, enter=10, foyerSeconds=9, back=49+foyerSeconds, duration=76+prelude+foyerSeconds;
const scoreVolume=.88, scoreFadeSeconds=4;
const asset=name=>new URL('../oz/'+name,assetBase).href;
// The local WebM contains exactly the supplied recording from 0:42 to 2:12.
function loadScore(win,s,signal){
  const track=s.music=registerScore(signal,new win.Audio());
  track.preload='auto';
  track.volume=scoreVolume;
  track.src=asset('rainbow.webm');
  return waitForMedia(track,s.signal,'Could not load the Oz soundtrack. Retry or turn Music off.');
}
async function portrait(T,win,name,signal) {
  const job=await win.GLEmotes.emoteFrames(name)||await win.GLEmotes.emoteFrames('PEPE');   // (an emote DGG has dropped)
  signal.throwIfAborted();
  if(!job?.frames.length)throw Error('Could not load '+name+' for Oz');
  const {frames,w,h}=job;
  const canvas=win.document.createElement('canvas'),ctx=canvas.getContext('2d');
  const size=canvas.width=canvas.height=Math.min(1024,Math.max(256,Math.ceil(Math.max(frames[0].sw,frames[0].sh))));
  const scale=size/Math.max(w,h);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  let total=0,last=-1;
  const ends=frames.map(f=>total+=f.ms||100),intro=job.intro||0,loop=total-intro;
  function update(t){
    let ms=t*1000;
    if(job.plays&&ms>=loop*job.plays)ms=total;
    else if(!job.seek&&!job.once&&ms>=intro&&loop>0)ms=intro+(ms-intro+(job.offset||0))%loop;
    let i=job.seek?Math.floor(ms/(job.tick||16)):ends.findIndex(end=>ms<end);
    if(i<0)i=frames.length-1;
    if(last===i)return;
    last=i;
    const f=job.seek?job.seek(ms):frames[i];
    ctx.clearRect(0,0,size,size);
    ctx.save();ctx.translate((size-w*scale)/2,size-h*scale);ctx.scale(scale,scale);
    if(f.tf?.startsWith('matrix(')){
      const [x,y]=job.origin;
      ctx.translate(x,y);ctx.transform(...f.tf.slice(7,-1).split(',').map(Number));ctx.translate(-x,-y);
    }
    ctx.globalAlpha=f.op??1;
    if(f.hue)ctx.filter=f.hue;
    ctx.drawImage(f.src,f.sx,f.sy,f.sw,f.sh,0,0,w,h);
    const nw=f.src.naturalWidth||f.src.width;
    if(f.repeat&&f.sx+f.sw>nw+.001)ctx.drawImage(f.src,f.sx-nw,f.sy,f.sw,f.sh,0,0,w,h);
    ctx.restore();texture.needsUpdate=true;
  }
  try{update(0)}catch(error){texture.dispose();throw error}
  return {update,texture,aspect:w/h};
}

export function createEvent({T,root,win,marks,travel,world,signal}){
  const ref=root.getObjectByName('RoomCamera');
  function follow(state,focus,eye,fov){
    const t=live.clock;
    const smooth=(a,b)=>T.MathUtils.smoothstep(t,a,b);
    const approach=smooth(1.1,5.08),release=smooth(5.68,8.65);
    const close=approach*(1-release);
    const arc=Math.sin(Math.PI*approach);
    const target=focus.clone();
    target.y-=.31*close;
    const seatEye=target.clone().add(new T.Vector3(1.72,1.82,1.24));
    eye.lerp(seatEye,close);
    eye.y+=1.6*arc;
    eye.x+=1.07*arc;
    eye.z-=1.2*arc;
    travel(state,target,eye,fov-22*close,approach,approach);
    // Keep the selected face clear as we descend between occupied rows.
    const axis=eye.clone().sub(target).normalize();
    if(close>0)state.sprites=state.sprites.map(card=>{
      if(!card.anchor||card.actorKey===live.options.cast[0].key)return card;
      const [x,z,h]=card.anchor;
      const d=new T.Vector3(x,h/Math.sqrt(5400)+.42,z).sub(target);
      const ahead=d.dot(axis);
      if(ahead<=.18)return card;
      const edge=d.addScaledVector(axis,-ahead).length();
      return {...card,alpha:(card.alpha??1)*(1-close*(1-T.MathUtils.smoothstep(edge,.38,.89)))};
    });
  }
  const door=createLeftDoor({T,root,travel:follow,enter,back,duration:duration-prelude,exitGap:0});
  const display=world.renderer.domElement;
  // The hall still advances in prepare(). Only omit the covered GPU passes.
  function coverRoom(s,hidden){
    if(hidden&&!s.holding){
      s.previousHold=world.holdDraw;
      world.holdDraw=s;
      s.holding=true;
    }else if(!hidden&&s.holding){
      if(world.holdDraw===s){
        if(s.previousHold===undefined)delete world.holdDraw;
        else world.holdDraw=s.previousHold;
      }
      s.holding=false;
    }
  }
  let prepared,live;
  function prepare(options={}){
    signal?.throwIfAborted();
    if(prepared)return prepared.ready;
    const controller=new AbortController();
    const s=prepared={controller,signal:signal?AbortSignal.any([signal,controller.signal]):controller.signal};
    s.ready=prepareSet(s,options);
    return s.ready;
  }
  async function prepareSet(s,options){
    const scene=s.scene=new T.Scene(),loader=new GLTFLoader();
    async function loadModel(name){
      const response=await fetch(asset(name+'.glb'),{signal:s.signal});
      if(!response.ok)throw Error('Oz '+name+' unavailable');
      const bytes=await response.arrayBuffer();
      s.signal.throwIfAborted();
      const {scene:model}=await loader.parseAsync(bytes,asset(''));
      if(s.signal.aborted)disposeOwned(model);
      s.signal.throwIfAborted();
      scene.add(model);
      return model;
    }
    const [model,foyer,poster]=await Promise.all([
      loadModel('courtyard'),loadModel('foyer'),
      new T.TextureLoader().loadAsync(asset('poster.png')).then(texture=>{
        if(s.signal.aborted)texture.dispose();
        s.signal.throwIfAborted();
        return s.poster=texture;
      }),
      options.music===false?null:loadScore(win,s,signal)
    ]);
    s.signal.throwIfAborted();
    poster.colorSpace=T.SRGBColorSpace;poster.anisotropy=8;
    const camera=s.camera=new T.PerspectiveCamera(48,16/9,.035,140);
    const renderer=s.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setSize(1920,1080,false);
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none';
    const portraitModel=s.portraitModel=new T.Group();
    const canvas=win.document.createElement('canvas');
    canvas.width=canvas.height=1;
    const placeholder=s.placeholder=new T.CanvasTexture(canvas);
    const card=new T.Mesh(new T.PlaneGeometry(1.6,1.6),new T.MeshBasicMaterial({map:placeholder,transparent:true,alphaTest:.015,side:T.DoubleSide}));
    card.position.y=.8;
    portraitModel.add(card);
    const guest=s.guest=portraitModel.clone();
    guest.children[0].material=guest.children[0].material.clone();
    s.cards=[card.material,guest.children[0].material];
    s.journey=createJourney({THREE:T,scene,camera,world:model,guest:portraitModel,poster,foyer});
    s.hall=createHall({T,root,world,travel,guest,poster});
    s.journey(0);
    await primeEventTextures(renderer,s.signal,scene);
    await Promise.all([renderer.compileAsync(scene,camera),s.hall.warm(s.signal)]);
    for(const t of [-foyerSeconds,17,26,1.5]){
      s.signal.throwIfAborted();
      await new Promise((resolve,reject)=>{
        const frame=win.requestAnimationFrame(()=>{s.signal.removeEventListener('abort',cancel);resolve()});
        function cancel(){win.cancelAnimationFrame(frame);reject(s.signal.reason)}
        s.signal.addEventListener('abort',cancel,{once:true});
      });
      s.signal.throwIfAborted();
      s.journey(t);renderer.render(scene,camera);
    }
    // The directional light and the courtyard casters stay fixed until the
    // poster starts peeling. Keep the full-resolution shadow from the warmup.
    renderer.shadowMap.autoUpdate=false;
    renderer.domElement.addEventListener('webglcontextrestored',()=>{
      renderer.shadowMap.needsUpdate=true;
    },{signal:s.signal});
  }
  async function begin(options){
    const ready=prepare(options),s=prepared;
    await ready;
    s.signal.throwIfAborted();
    const walker=options.cast[0];
    if(options.music===false){releaseMedia(s.music);s.music=null}
    const [face]=await Promise.all([
      portrait(T,win,walker.kernelFace||walker.emName,s.signal).then(face=>{
        if(s.signal.aborted)face.texture.dispose();
        s.signal.throwIfAborted();
        for(const material of s.cards)material.map=face.texture;
        s.placeholder.dispose();s.placeholder=null;
        return s.face=face;
      }),
      options.music!==false&&!s.music?loadScore(win,s,signal):null
    ]);
    s.signal.throwIfAborted();
    if(!walker.sitting||walker.leaving||walker.out||!walker.seat?.taken)throw Error('Oz guest left the seat. Select another guest and retry.');
    s.paths=[door.route(walker,options.paths[0])];
    s.hall.bind(walker);
    s.renderer.initTexture(face.texture);world.renderer.initTexture(face.texture);
    s.options=options;
    s.oldFilter=display.style.filter;
    s.home={matrix:ref.matrix.clone(),projection:ref.projectionMatrix.clone(),inverse:ref.projectionMatrixInverse.clone(),near:ref.near,far:ref.far};
    live=s;
    if(options.sound)s.foley=createFoley(win,options.music!==false);
    const cover=s.cover=win.document.createElement('div');
    cover.style.cssText='position:absolute;inset:0;background:#120c08;opacity:0';
    marks.append(s.renderer.domElement,cover);
    door.mount();
  }
  function frame(clock,state){
    const s=live;if(!s)return;
    s.clock=clock;
    const t=clock-prelude;
    if(s.music){
      const remaining=duration-clock;
      if(remaining<scoreFadeSeconds)s.music.volume=scoreVolume*scoreFade(remaining,scoreFadeSeconds);
      if(!s.started){
        s.started=true;
        s.music.currentTime=clock;
        s.music.play().catch(error=>{if(live===s)console.warn('Oz soundtrack',error)});
      }
    }
    s.foley?.(clock);
    const outside=t>=enter&&t<back;
    coverRoom(s,outside);
    s.renderer.domElement.style.display=outside?'block':'none';
    s.cover.style.background=clock<1?'black':'#120c08';
    s.cover.style.opacity=String(clock<.88?T.MathUtils.smoothstep(clock,0,.26):
      1-T.MathUtils.smoothstep(Math.abs(t-enter),.01,.19));
    if(s.filter===undefined||display.style.filter===s.filter){
      display.style.filter=clock>=.34&&t<enter?'grayscale(1) sepia(.83) brightness(1.14) contrast(.92)':s.oldFilter;
      s.filter=display.style.filter;
    }
    if(t<enter){door.frame(Math.max(0,t),state,s.options.cast,s.paths);return}
    door.hide();
    if(!outside&&t<back+21.6)state.sprites=state.sprites.filter(c=>c.actorKey!==s.options.cast[0].key);
    s.face.update(t);
    if(outside){
      const journeyTime=t-enter-foyerSeconds;
      s.journey(journeyTime,s.face.aspect);
      const moving=journeyTime>=24.06;
      if(!moving&&s.renderer.shadowMap.autoUpdate)s.renderer.shadowMap.needsUpdate=true;
      s.renderer.shadowMap.autoUpdate=moving;
      s.renderer.render(s.scene,s.camera);
    }else if(t<back+26.45)s.hall.update(t-back,state);
    else if(!s.restored){
      s.hall.dispose();s.restored=true;
      ref.matrix.copy(s.home.matrix);ref.matrixWorldNeedsUpdate=true;
      ref.projectionMatrix.copy(s.home.projection);
      ref.projectionMatrixInverse.copy(s.home.inverse);
      ref.near=s.home.near;ref.far=s.home.far;
    }
  }
  function close(){
    const s=live;live=null;
    if(s){
      coverRoom(s,false);
      if(display.style.filter===s.filter)display.style.filter=s.oldFilter;
      door.unmount();
    }
    if(!signal)dispose();
  }
  function dispose(){
    const s=prepared;prepared=null;
    if(!s)return;
    s.controller.abort();s.foley?.close();releaseMedia(s.music);
    s.cover?.remove();s.renderer?.domElement.remove();
    try{
      s.hall?.dispose();
    }finally{
      try{disposeOwned(s.scene,s.portraitModel,s.hall?null:s.guest,s.poster,s.placeholder,s.face?.texture)}
      finally{s.renderer?.dispose();s.renderer?.forceContextLoss()}
    }
  }
  function status(clock){const t=clock-prelude;return t<.8?'Finding our guest':t<enter?'Walking to the exit':t<enter+foyerSeconds?'Crossing the sepia foyer':t<29?'Beyond the door':t<42?'Over the lily pond':t<back?'A souvenir from Oz':t<back+7?'Hanging the poster':'Now showing'}
  return {prepare,begin,frame,close,dispose,status,duration};
}
