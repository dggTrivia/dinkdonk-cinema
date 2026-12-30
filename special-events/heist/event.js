import {waitForMedia,releaseMedia} from '../../shared/feature-media.js';
import {createLeftDoor} from '../../shared/auditorium-left-door.js';
import {shoot,beats,length} from './heist-film.js';

const ENTER = 11;
const BACK = ENTER + length;
const TOTAL = BACK + 11;
const EXIT_GAP = 1.3;

export function createEvent({T,root,win,marks,travel,signal}) {
  const stage = win.document.createElement('div');
  const cover = win.document.createElement('div');
  stage.style.cssText = 'position:absolute;inset:0;display:none;place-items:center;pointer-events:none;background:black';
  cover.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:black;opacity:0';
  const sm = T.MathUtils.smoothstep;
  const threshold = new T.Vector3(.064,1.187,1.65);
  const doorwayEye = new T.Vector3(.46,1.187,1.65);
  let run;

  const door = createLeftDoor({
    T,root,enter:ENTER,back:BACK,duration:TOTAL,exitGap:EXIT_GAP,
    travel(state,focus,eye,fov,weight,zoom) {
      // Fill the lens with the dark opening just before switching sets.
      const t = run.time;
      const returned=t>=BACK;
      const push = returned ? 1-sm(t,BACK+.04,BACK+1.14) : sm(t,ENTER-.84,ENTER);
      // Follow the middle of the actual staggered paths, widening with separation.
      const follow=returned ? sm(t,BACK+.56,BACK+2.45) : 1-sm(t,ENTER-2,ENTER-.44);
      if(follow>0){
        const points=run.paths.map((path,i)=>{
          const clock=t-i*EXIT_GAP;
          const u=T.MathUtils.clamp(returned
            ? (TOTAL-1.08-EXIT_GAP-clock)/(TOTAL-1.08-EXIT_GAP-BACK-.25)
            : (clock-.8)/(ENTER-.22-EXIT_GAP-.8),0,1);
          return path.getPointAt(u*u*(2-u));
        });
        const mid=points[0].clone().lerp(points[1],.5);
        const span=points[0].distanceTo(points[1]);
        const target=mid.clone().add(new T.Vector3(0,.50,0));
        const height=3.4+.32*span;
        const above=mid.clone().add(new T.Vector3(3.22+.18*span,height,1.45+.30*span));
        above.x=Math.min(16.99,above.x);
        above.z=Math.min(13.4,above.z);
        focus.lerp(target,follow);
        eye.lerp(above,follow);
        fov=T.MathUtils.lerp(fov,56+16*sm(span,2,9),follow);
      }
      if (push > 0) {
        focus.lerp(threshold,push);
        eye.lerp(doorwayEye,push);
        fov = T.MathUtils.lerp(fov,43,push);
      }
      travel(state,focus,eye,fov,weight,zoom);
    }
  });


  let audio,ctx,trim,ready,disposed=false;
  // Rattles, spray and the metal burst come forward with the lift: these seconds of the show go down again (dB).
  const trims=[[21.4,33.8,-4],[57.4,60.8,-5],[77.4,85.8,-4],[87.4,94.8,-4]];
  // The recording is very quiet with a few loud clanks: lift it, hold the clanks.
  function amplify(){
    if(ctx||!audio)return;
    try{
      ctx=new win.AudioContext();ctx.resume().catch(()=>{});
      trim=ctx.createGain();
      const lift=ctx.createGain(),hold=ctx.createDynamicsCompressor();
      lift.gain.value=2.6;
      hold.threshold.value=-30;hold.knee.value=10;hold.ratio.value=5;hold.attack.value=.002;hold.release.value=.15;
      ctx.createMediaElementSource(audio).connect(lift).connect(hold).connect(trim).connect(ctx.destination);
    }catch(e){console.warn('Heist level',e)}
  }
  function prepare(options={}){
    signal.throwIfAborted();
    if(options.sound===false)return;
    if(!audio){
      audio=win.document.createElement('audio');
      audio.preload='auto';
      audio.src=new URL('./audio/foley.webm',import.meta.url).href;
      ready=waitForMedia(audio,signal,'Unable to load heist effects');
    }
    return ready;
  }
  async function begin(options){
    signal.throwIfAborted();
    await prepare(options);
    signal.throwIfAborted();
    const paths=options.cast.map((w,i)=>door.route(w,options.paths[i]));
    const r=run={options,paths,time:0};
    const film=await shoot(T,win,options.cast);
    if(signal.aborted||r!==run){film.dispose();return}
    r.film=film;
    r.goldPortrait=film.goldPortrait;
    for(const time of [37,13,58,0])film.frame(time);
    film.canvas.style.cssText='display:block;width:100%;height:auto';
    stage.dataset.heist='';
    stage.append(film.canvas);
    marks.append(stage,cover);
    door.hide();door.mount();
  }
  function releaseFilm(r){
    const film=r.film;r.film=null;
    film?.dispose();stage.replaceChildren();
  }
  function frame(t,state){
    const r=run;
    if(!r)return;
    const interior=t>=ENTER&&t<BACK;
    const cut=Math.min(Math.abs(t-ENTER),Math.abs(t-BACK));
    cover.style.opacity=String(1-sm(cut,.035,.36));
    stage.style.display=interior?'grid':'none';
    if(t>=BACK-6&&!r.preview){
      r.options.previewGold?.(r.goldPortrait);
      r.preview=true;
    }
    if(interior){
      door.hide();
      const elapsed=t-ENTER;
      if(audio&&r.options.sound!==false){
        if(!r.started){
          r.started=true;amplify();
          audio.currentTime=elapsed;
          audio.play().catch(e=>{if(!signal.aborted)console.warn('Heist effects',e)});
        }else if(!audio.seeking&&Math.abs(audio.currentTime-elapsed)>.24)audio.currentTime=elapsed;
      }
      if(trim){
        const db=trims.find(([a,b])=>t>=a&&t<b)?.[2]??0;
        trim.gain.setTargetAtTime(10**(db/20),ctx.currentTime,.05);
      }
      r.film.frame(elapsed);
      return;
    }
    if(t>=BACK&&r.film){audio?.pause();releaseFilm(r)}
    r.time=t;
    door.frame(t,state,r.options.cast,r.paths);
    const accent=sm(t,.65,2.1)*(1-sm(t,TOTAL-2.5,TOTAL-.35));
    if(accent>0)for(const card of state.sprites){
      if(!card.face)continue;
      if(r.options.cast.some(actor=>actor.key===card.actorKey)){
        card.bright=Math.max(card.bright??1,1+.32*accent);
      }else card.bright=(card.bright??1)*(1-.32*accent);
    }
  }
  function close(completed){
    const r=run;run=null;
    if(!r)return;
    audio?.pause();door.unmount();
    stage.remove();cover.remove();
    releaseFilm(r);
    r.options.previewGold?.();
    if(completed&&r.goldPortrait)r.options.transform(r.goldPortrait);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;close(false);door.dispose();releaseMedia(audio);audio=null;ctx?.close().catch(()=>{});ctx=trim=null;
  }
  function status(t){
    if(t<ENTER)return 'Walking to the left door';
    if(t>=BACK)return 'Returning to seats with Golden Glorp';
    return beats.findLast(([at])=>at<=t-ENTER)?.[1]??'';
  }
  return {prepare,begin,frame,status,close,dispose,duration:TOTAL};
}
