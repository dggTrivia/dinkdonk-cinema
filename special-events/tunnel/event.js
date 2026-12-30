import {disposeOwned} from '../../shared/event-dispose.js';
import {registerScore,scoreFade,waitForMedia,releaseMedia} from '../../shared/feature-media.js';
import {createKernel} from './kernel.js';
import {openTunnelPortrait} from './portrait.js';

const asset = path => new URL(path, import.meta.url);
const labels = {out:'Walking to the rear door',dark:'Behind the closed doors',film:'In the rotating corridor',back:'Returning to the seat'};
const scoreTracks = {time:'time.webm',destabilization:'destabilization.webm'};
const scoreVolume = .34;
const scoreFadeSeconds = 4.8;
const scoreReturnTail = 2.4;
const blackoutSeconds = 3;
const scoreWalkIn = 7;
// Both edits put the hit at 20 seconds plus corridor frame 281 at 24 fps.
const scoreFilmStart = 20;

export function createEvent({T, root, world, win, signal}) {
  const doc = win.document;
  const stage = new T.Group();
  const kernel = createKernel(T,stage);
  const layer = doc.createElement('div');
  const video = doc.createElement('video');
  const canvas = doc.createElement('canvas');
  let renderer, guest, failure, callback, beat, changedAt=0, lastMedia=-1, lastProgress=0;
  let closed=false, disposed=false, returned=false;
  let score, scoreTrack, scoreReady, scorePausedForFilm=false;
  let scoreFadeOut, scoreFadeIn, scoreSyncGain=1;
  layer.dataset.tunnelOverlay='';
  layer.style.cssText='position:absolute;inset:0;pointer-events:none;background:#000;z-index:200000';
  canvas.width=1280;canvas.height=536;
  canvas.dataset.tunnelPortrait='';
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;visibility:hidden';
  video.playsInline=true;
  video.preload='auto';
  video.style.cssText='position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none';
  layer.append(video,canvas);
  stage.name='The Long Way Back · last kernel';

  function fault(e) {
    if(!closed&&!signal.aborted)failure=e instanceof Error?e:new Error('Corridor playback failed.');
  }
  function prepareScore(options) {
    const track=options.music===false?null:options.track==='destabilization'?'destabilization':'time';
    if(track===scoreTrack)return scoreReady;
    releaseMedia(score);
    score=null;scoreReady=null;scoreTrack=track;
    if(!track)return;
    const media=registerScore(signal,doc.createElement('audio'));
    score=media;
    media.preload='auto';
    media.volume=scoreVolume;
    media.src=asset(scoreTracks[track]).href;
    media.addEventListener('error',()=>{
      if(score===media)fault(new Error('The corridor score failed. Retry or turn Music off.'));
    },{signal});
    return scoreReady=waitForMedia(media,signal,'The corridor score is unavailable. Retry or turn Music off.',16000,scoreWalkIn);
  }
  function pauseScoreForFilm() {
    if(!score||score.paused||score.ended||beat!=='film'||video.ended)return;
    score.pause();
    scorePausedForFilm=true;
  }
  function resumeScore() {
    if(!scorePausedForFilm||closed||signal.aborted)return;
    scorePausedForFilm=false;
    score.play().catch(fault);
  }
  function syncScore(time,filmTime=video.currentTime) {
    if(!score||score.paused||score.ended||scorePausedForFilm||(beat==='film'&&video.readyState<3))return;
    const target=scoreFilmStart+filmTime;
    const drift=target-score.currentTime;
    // Recover larger differences at low gain. Steer smaller ones without a seek.
    if(scoreFadeIn==null&&scoreFadeOut==null&&!score.seeking&&Math.abs(drift)>.9)scoreFadeOut=time;
    if(scoreFadeOut!=null){
      const gain=Math.max(0,1-(time-scoreFadeOut)/.09);
      scoreSyncGain=gain;
      if(gain===0){
        score.currentTime=target;
        score.playbackRate=1;
        scoreFadeOut=null;
        scoreFadeIn=time;
      }
      return;
    }
    if(score.seeking){
      if(scoreFadeIn!=null)scoreFadeIn=time;
      return;
    }
    if(scoreFadeIn!=null){
      const gain=Math.min(1,(time-scoreFadeIn)/.16);
      scoreSyncGain=gain;
      if(gain===1)scoreFadeIn=null;
    }
    const rate=Math.abs(drift)<.025?1:1+Math.max(-.12,Math.min(.12,drift*.6));
    if(Math.abs(score.playbackRate-rate)>.005)score.playbackRate=rate;
  }
  function updateScoreVolume(time) {
    if(!score||score.ended)return;
    // Fade across the film-to-auditorium cut, using the film clock until the cut.
    let remaining=scoreFadeSeconds;
    if(beat==='film')remaining=video.duration-video.currentTime+scoreReturnTail;
    if(beat==='back')remaining=scoreReturnTail-(time-changedAt);
    const volume=scoreVolume*scoreSyncGain*scoreFade(remaining,scoreFadeSeconds);
    if(score.volume!==volume)score.volume=volume;
    if(remaining<=0&&!score.paused)score.pause();
  }
  function draw(_now,metadata) {
    if(signal.aborted||closed||beat!=='film')return;
    try {
      renderer.draw(video,Math.round(metadata.mediaTime*24));
      canvas.style.visibility='visible';
      callback=video.requestVideoFrameCallback(draw);
    } catch(e){fault(e)}
  }
  async function play() {
    try {
      await video.play();
      if(signal.aborted||closed||beat!=='film')return;
      draw(0,{mediaTime:video.currentTime});
    } catch(e){fault(e)}
  }
  async function prepare(options={}) {
    signal.throwIfAborted();
    if(!video.requestVideoFrameCallback)throw Error('Browser lacks video frame callbacks.');
    video.src=asset('plate.mp4').href;
    canvas.addEventListener('webglcontextlost',fault,{signal});
    video.addEventListener('error',fault,{signal});
    video.addEventListener('waiting',pauseScoreForFilm,{signal});
    video.addEventListener('playing',resumeScore,{signal});
    await Promise.all([
      world.compileEvent(stage),
      waitForMedia(video,signal,'The corridor film is unavailable.'),
      prepareScore(options),
      openTunnelPortrait(canvas,signal,asset,win).then(value=>{
        if(disposed||signal.aborted)value.dispose();
        else renderer=value;
      })
    ]);
    signal.throwIfAborted();
    if(failure)throw failure;
    if(video.videoWidth!==1280||video.videoHeight!==536||Math.abs(video.duration-44)>.03)
      throw Error('Unexpected corridor format.');
    renderer.draw(video,0);
    kernel.hide();
  }
  async function begin(options) {
    signal.throwIfAborted();
    if(failure)throw failure;
    const [chosen]=await Promise.all([renderer.choose(options.emote,options.tint,options.position),prepareScore(options)]);
    if(!chosen)throw Error('Guest portrait unavailable. Retry with the guest still seated.');
    signal.throwIfAborted();
    renderer.draw(video,0);
    guest=options;
    root.add(stage);
    if(score){
      // The cast is only known on Run. Budget the full route plus the blackout.
      const lead = Math.max(0,scoreFilmStart-blackoutSeconds-(options.walkSeconds??10));
      if(Math.abs(score.currentTime-lead)>.05){
        await waitForMedia(score,signal,'Could not line up the corridor score.',8000,lead);
        signal.throwIfAborted();
      }
      await score.play();
      signal.throwIfAborted();
    }
  }
  function frame(time) {
    if(failure)throw failure;
    if(!beat) {
      beat='out';
      if(!guest.depart(()=>{
        if(closed||signal.aborted||beat!=='out')return;
        doc.getElementById('stage').append(layer);
        beat='dark';changedAt=null;
      },kernel))throw Error('The guest left before departure.');
    }
    if(beat==='dark'){
      changedAt??=time;
      // Correct any walking delay under black, before the first door frame.
      syncScore(time,time-changedAt-blackoutSeconds);
      if(time-changedAt>=blackoutSeconds){
        if(!guest.hide())throw Error('The guest is no longer seated here.');
        beat='film';lastProgress=time;void play();
      }
    }
    if(beat==='film'){
      if(video.currentTime!==lastMedia){lastMedia=video.currentTime;lastProgress=time;}
      if(time-lastProgress>12)throw Error('The corridor film stalled.');
      if(video.ended){
        if(score&&!score.ended){
          score.playbackRate=1;
          resumeScore();
        }
        video.cancelVideoFrameCallback(callback);
        layer.remove();beat='back';changedAt=time;
        if(!guest.returnGuest(()=>{returned=true}))throw Error('The guest could not return.');
      }else syncScore(time);
    }
    updateScoreVolume(time);
    if((beat==='out'&&time>45)||(beat==='back'&&time-changedAt>45))
      throw Error('The guest could not reach the door or seat.');
  }
  function close(completed) {
    if(closed)return;
    closed=true;
    if(callback!=null)video.cancelVideoFrameCallback(callback);
    score?.pause();video.pause();layer.remove();stage.removeFromParent();
    guest?.restore(completed&&returned);
    guest=null;
  }
  function dispose() {
    if(disposed)return;
    disposed=true;
    try{close(false)}finally{
      releaseMedia(score);score=null;
      releaseMedia(video);
      renderer?.dispose();renderer=null;
      disposeOwned(stage);
    }
  }
  // The host estimates the runtime. Only the actual return releases the slot.
  return {prepare,begin,frame,close,dispose,duration:()=>returned?0:Infinity,status:()=>labels[beat]||'Ready'};
}
