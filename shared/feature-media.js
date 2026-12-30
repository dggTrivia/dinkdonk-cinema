export function waitForMedia(media, signal, message, timeout=16000, start=null) {
  signal.throwIfAborted();
  if (start===null && media.readyState>=2) return Promise.resolve();
  return new Promise((resolve,reject)=>{
    let positioned=start===null;
    const ready=()=>{
      if(!positioned && media.readyState>=1){
        positioned=true;
        try{media.currentTime=start}catch{fail();return}
      }
      if(!positioned || media.seeking || media.readyState<2)return;
      clear();resolve();
    };
    const fail=()=>{clear();reject(new Error(message))};
    const abort=()=>{clear();reject(signal.reason)};
    const timer=setTimeout(fail,timeout);
    function clear(){
      clearTimeout(timer);
      for(const event of events)media.removeEventListener(event,ready);
      media.removeEventListener('error',fail);
      signal.removeEventListener('abort',abort);
    }
    const events=['loadedmetadata','loadeddata','seeked','canplay'];
    for(const event of events)media.addEventListener(event,ready);
    media.addEventListener('error',fail);
    signal.addEventListener('abort',abort,{once:true});
    if(media.error)fail();else ready();
  });
}

// A cast member's emote as frames. Right after the page opens, DGG's emote styles may not be there yet: ask again for
// ten seconds before giving up. Null when even the stand-in can't be drawn. (30 Dec 2026: Oz and Western failed at once)
export async function emoteFramesSoon(win, name, signal, standIn='PEPE') {
  for (let tries=0;;tries++) {
    signal?.throwIfAborted();
    for (const n of tries<4 ? [name] : [name, standIn]) {   // (an emote DGG has dropped never comes)
      const job=await win.GLEmotes.emoteFrames(n).catch(()=>null);
      if (job?.frames?.length) return job;
    }
    if (tries>=20) return null;
    await new Promise(resolve=>setTimeout(resolve,500));
  }
}

export function releaseMedia(media) {
  if (!media) return;
  media.pause();
  media.removeAttribute('src');
  media.load();
}

export async function decodeEventAudio(context, file, signal) {
  const response=await fetch(file,{signal});
  if(!response.ok)throw new Error('Failed to load '+String(file).split('/').pop());
  const data=await response.arrayBuffer();
  signal.throwIfAborted();
  const clip=await context.decodeAudioData(data);
  signal.throwIfAborted();
  return clip;
}

// Multiplicative envelope, in seconds. Both ends have zero slope.
export function scoreFade(remainingSeconds,fadeSeconds=4) {
  const x=Math.max(0,Math.min(1,remainingSeconds/fadeSeconds));
  return x*x*(3-2*x);
}

// Each show has one active score. Use the factory signal, so late work from
// a previous show cannot change the volume of the next one.
const scores=new WeakMap();
export function registerScore(signal,media) {
  if(signal && !signal.aborted && media)scores.set(signal,media);
  return media;
}

// Keep the slot for a short operator fade, even when no frames are drawn.
export function fadeOnStop(signal,finish) {
  const track=scores.get(signal);
  if(!track || track.paused || track.ended || track.muted || !track.volume)return false;
  const start=performance.now(), initial=track.volume, duration=400;
  let timer,ceiling=initial;
  const cap=()=>{
    const left=duration-(performance.now()-start);
    ceiling=Math.min(ceiling,track.volume,initial*scoreFade(left,duration));
    track.volume=ceiling;
    return left;
  };
  const tick=()=>{
    if(signal.aborted)return;
    const left=cap();
    if(left<=0 || track.ended || track.paused)finish();
    else timer=setTimeout(tick,Math.min(16,Math.ceil(left)));
  };
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  timer=setTimeout(tick,16);
  return true;
}
