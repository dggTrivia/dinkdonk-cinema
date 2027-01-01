import {createMap,mapPortraits} from './map/index.js';
import {createPaper} from './paper/index.js';
import {portraits} from './portraits.js';
import {createFoley} from './foley.js';
import {createScore} from './audio/score.js';
import {registerScore} from '../../shared/feature-media.js';

// Keep the WebGL upload surface separate from the composited page. During
// the dissolve they share a projection and clock, never a writable bitmap.
export function createEvent({T,root,world,travel,signal,win,ref}) {
  const stage=new T.Group();
  stage.name='Under Your Seat';
  const page=win.document.createElement('canvas');
  page.width=1920;page.height=1080;
  page.dataset.mapSheet='reader';
  page.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:99990;opacity:0;will-change:opacity';
  const ctx=page.getContext('2d',{alpha:false});
  const leaf=win.document.createElement('canvas');
  leaf.width=page.width;leaf.height=page.height;
  const physical=leaf.getContext('2d',{alpha:false});
  const texture=new T.CanvasTexture(leaf);
  texture.colorSpace=T.SRGBColorSpace;
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  const strip=win.document.createElement('canvas');
  strip.width=640;strip.height=256;
  const stamp=strip.getContext('2d');
  const trail=new T.CanvasTexture(strip);
  trail.colorSpace=T.SRGBColorSpace;
  trail.minFilter=T.LinearFilter;
  trail.generateMipmaps=false;
  const paper=createPaper({T,stage,world,travel,texture,trail,ref});
  const map=createMap();
  const faces=portraits(signal);
  const sound=createFoley();
  const score=createScore(signal);
  let cast,closed=false,disposed=false,textureDirty=false;
  // Keep the auditorium clock, roster and manager running behind opaque paper.
  // Only release our own draw hold, including on Stop or a failed frame.
  const hold={};
  function coverRoom(flat){
    if(flat){
      if(!world.holdDraw)world.holdDraw=hold;
      if(!win.worldHall.deferCards)win.worldHall.deferCards=hold;
    }else{
      if(world.holdDraw===hold)delete world.holdDraw;
      if(win.worldHall.deferCards===hold)delete win.worldHall.deferCards;
    }
  }
  async function prepare(options={}){
    signal.throwIfAborted();
    await map.prepare(signal);
    signal.throwIfAborted();
    await paper.prepare(signal);
    signal.throwIfAborted();
    await Promise.all([
      sound.prepare(signal),
      options.music===false?null:score.prepare()
    ]);
    signal.throwIfAborted();
    await world.compileEvent(stage);
    signal.throwIfAborted();
  }
  async function begin(options){
    await options.checkSignup?.(signal);
    signal.throwIfAborted();
    cast={...options,portrait:faces.portrait};
    const [,track]=await Promise.all([
      faces.load(cast.finder.emote),
      cast.music===false?null:score.prepare()
    ]);
    signal.throwIfAborted();
    // Load background faces in small groups without delaying the first shot.
    const names=[...new Set(mapPortraits(cast))].filter(Boolean);
    async function warm(){
      while(names.length&&!signal.aborted){
        const group=names.splice(0,3);
        await Promise.allSettled(group.map(faces.load));
      }
    }
    void warm();
    map.draw(physical,0,cast);
    // A readback alone doesn't warm compositing. Present the real canvas
    // with a nearly closed and then open ribbon at one 8-bit opacity level
    // before starting the camera, audio or show clock.
    win.document.getElementById('stage').append(page);
    page.style.opacity=String(1/255);
    for(const t of [13.8,14.05,14.8]){
      map.draw(ctx,t,cast);
      await present(signal);
      signal.throwIfAborted();
    }
    map.draw(ctx,0,cast);
    texture.needsUpdate=true;
    await paper.begin(cast);
    signal.throwIfAborted();
    root.add(stage);
    if(cast.sound!==false||track){
      const playback=sound.begin(cast,track);
      await playback?.then(
        ()=>registerScore(signal,track),
        ()=>score.close()
      );
      signal.throwIfAborted();
    }
  }
  function present(signal){
    return new Promise((resolve,reject)=>{
      const id=window.requestAnimationFrame(()=>{
        signal.removeEventListener('abort',cancel);
        resolve();
      });
      function cancel(){window.cancelAnimationFrame(id);reject(signal.reason)}
      signal.addEventListener('abort',cancel,{once:true});
    });
  }
  function frame(t,s){
    if(closed)return;
    faces.at(t);
    const flat=t>=14&&t<56;
    const coverage=Math.min(1,Math.max(0,(t-13.75)*4),Math.max(0,(56.25-t)*4));
    if(coverage)map.draw(ctx,t,cast);
    stage.visible=!flat;
    coverRoom(flat);
    if(!flat){
      // Upload moving ink only while the texture is visible. Refresh blank
      // paper once on return even after a skipped transition frame.
      if(textureDirty||t>=12.2&&t<=13.75){
        if(t>=12.2&&t<14)map.drawTrail(stamp,t,cast);
        else stamp.clearRect(0,0,strip.width,strip.height);
        trail.needsUpdate=true;
      }
      textureDirty=false;
      paper.frame(t,cast,s);
    }else{
      textureDirty=true;
      s.cam={x:960,y:540,z:1};
      s.film=false;
    }
    // A zero-opacity canvas can be culled until the very first dissolve.
    // Keep a single 8-bit level of the blank paper composited on the way in.
    const opacity=String(t<13.75?1/255:coverage);
    if(page.style.opacity!==opacity)page.style.opacity=opacity;
    sound.frame(t);
  }
  function close(){
    if(closed)return;
    closed=true;
    coverRoom(false);
    page.remove();stage.removeFromParent();
    sound.close();
    score.close();
    paper.close();
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    try{close()}finally{
      try{paper.dispose()}finally{
        try{map.dispose()}finally{
          faces.dispose();texture.dispose();trail.dispose();
          strip.width=strip.height=leaf.width=leaf.height=page.width=page.height=1;cast=null;
        }
      }
    }
  }
  function status(t){
    return t<7?'Under the seat':t<14?'The folded sheet':t<20?'The room writes itself':
      t<29?'Two professors':t<40?'A third pair of shoes':t<51?'Inside the wall':
      t<56?'The last footsteps':'Back in the row';
  }
  return {prepare,begin,frame,close,dispose,status,duration:66};
}
