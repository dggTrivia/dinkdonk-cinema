import {registerScore, releaseMedia, scoreFade, waitForMedia} from '../../shared/feature-media.js';

// The walk varies by seat. Let its cue run freely until the first decoded
// hallway frame starts the fixed score, then dissolve across the door cut.
export function createScore(doc,signal){
  let track,ready,enabled=false,started=false,waiting=false,failed=false;
  let intro,openingStarted=false,master=1,blend=1;
  let lastPosition=-1,lastAdvance=0,playPending=false;
  function applyLevels(){
    if(intro)intro.volume=master*Math.sqrt(1-blend);
    if(track)track.volume=master*Math.sqrt(blend);
  }
  // The operator's Stop envelope has one owner, including during the dissolve.
  registerScore(signal,{
    get paused(){return (!intro||intro.paused)&&(!track||track.paused)},
    get ended(){return (!intro||intro.ended)&&(!track||track.ended)},
    get volume(){return master},
    set volume(value){master=value;applyLevels()}
  });
  function endOpening(){
    if(!intro)return;
    releaseMedia(intro);
    intro=null;
    blend=1;
    applyLevels();
  }
  function disable(error){
    if(signal.aborted || failed)return;
    failed=true;
    enabled=false;
    endOpening();
    track?.pause();
    console.warn('Khazad-dûm unavailable. Continuing with the effects track.',error);
  }
  async function prepare(wanted=true){
    if(!wanted || failed)return;
    signal.throwIfAborted();
    if(!track){
      track=doc.createElement('audio');
      track.preload='auto';
      track.src=new URL('audio/fellowship.webm',import.meta.url).href;
      intro=doc.createElement('audio');
      intro.preload='auto';
      intro.src=new URL('audio/departure.webm',import.meta.url).href;
      ready=Promise.all([
        waitForMedia(track,signal,'Khazad-dûm did not load',8500),
        waitForMedia(intro,signal,'Opening music did not load',8500).catch(err=>{
          signal.throwIfAborted();
          if(!intro||failed)return;
          endOpening();
          console.warn('Opening music unavailable. Starting music at the hallway.',err);
        })
      ]).catch(err=>{
        signal.throwIfAborted();
        disable(err);
      });
    }
    await ready;
  }
  async function select(wanted){
    await prepare(wanted);
    signal.throwIfAborted();
    enabled=wanted && !failed;
  }
  function opening(){
    if(!enabled||!intro||openingStarted||signal.aborted)return;
    openingStarted=true;
    blend=0;
    applyLevels();
    intro.play().catch(()=>endOpening());
  }
  function follow(position,clock,seatTime=null){
    if(!enabled || signal.aborted || !track || track.ended)return;
    if(track.error){disable(track.error);return}
    if(intro){
      if(!openingStarted||intro.error||intro.ended||position>=.75)endOpening();
      else {
        blend=scoreFade(position,.75);
        applyLevels();
      }
    }
    if(seatTime!=null){
      master=Math.min(master,scoreFade(5.9-seatTime,4));
      applyLevels();
    }
    if(!started || position>lastPosition+.002){
      lastAdvance=clock;
      lastPosition=position;
    }else if(clock-lastAdvance>.14){
      if(!waiting)track.pause();
      waiting=true;
      return;
    }
    if(waiting || (!track.seeking && Math.abs(track.currentTime-position)>.095)){
      track.currentTime=Math.min(position,track.duration);
    }
    if((!started || waiting || track.paused) && !playPending){
      started=true;
      waiting=false;
      playPending=true;
      track.play().catch(err=>{if(!waiting && enabled)disable(err)})
        .finally(()=>{playPending=false});
    }
  }
  function stop(){enabled=false;intro?.pause();track?.pause()}
  function dispose(){stop();endOpening();releaseMedia(track);track=ready=null}
  return {prepare,select,opening,follow,stop,dispose};
}
