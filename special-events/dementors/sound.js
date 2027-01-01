import {registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';

export function createSound(win, signal) {
  const fx = createTrack(win, signal, false);
  const music = createTrack(win, signal, true);
  return {
    async prepare() {
      await Promise.all([fx.prepare(), music.prepare().catch(error => {
        signal.throwIfAborted();
        music.dispose();
        console.warn('Dementors music unavailable, continuing with effects', error);
      })]);
    },
    begin(shot) {
      if (shot.sound) fx.begin(shot);
      if (shot.music) music.begin(shot);
    },
    frame(t) { fx.frame(t); music.frame(t); },
    close() { fx.close(); music.close(); },
    dispose() { fx.dispose(); music.dispose(); }
  };
}

function createTrack(win, signal, isMusic) {
  let audio;
  const sources = new Map();
  let context, track, splitter, merger, pan;
  const paths=[];

  async function prepare() {
    signal.throwIfAborted();
    audio = win.document.createElement('audio');
    audio.preload = 'auto';
    audio.src = new URL(isMusic ? './audio/converge.webm' : './audio/janitor-boost.webm', import.meta.url).href;
    const ready = waitForMedia(audio, signal, isMusic ? 'Could not load Dementors music' : 'Could not load Dementors janitor sound effects');
    audio.load();
    await ready;
    signal.throwIfAborted();
    if (isMusic) registerScore(signal, audio);
  }

  function begin(shot) {
    if (!audio) return;
    signal.throwIfAborted();
    track = audio;
    audio.currentTime = 0;
    audio.playbackRate = 1;

    function warn(error) {
      if (signal.aborted || track !== audio) return;
      console.warn('Dementors playback could not start', error);
    }

    // The master puts the caster on screen left. Looking up the auditorium
    // (+Z), increasing X moves left in the image. Only mirror shots that
    // actually reverse: the opening hunt follows the same pass for every cast.
    const caster=shot.side>0?1:0, attacker=shot.hook>0?1:0;
    if (!isMusic && win.AudioContext && (caster || attacker || context)) {
      try {
        context ??= new win.AudioContext();
        if (!sources.has(audio)) sources.set(audio, context.createMediaElementSource(audio));
        splitter = context.createChannelSplitter(2);
        merger = context.createChannelMerger(2);
        sources.get(audio).connect(splitter);
        for(let swap=0;swap<2;swap++)for(let ch=0;ch<2;ch++){
          const path=context.createGain();
          path.gain.value=swap===caster?1:0;
          splitter.connect(path,ch,0);
          path.connect(merger,0,ch^swap);
          paths.push(path);
        }
        let current=caster;
        pan=t=>{
          const result=t<10.6?caster:t<37.6?0:t<60?attacker:t<86.4?caster:t<99.55?attacker:caster;
          if(result===current)return;
          const now=context.currentTime;
          for(let i=0;i<paths.length;i++){
            const g=paths[i].gain;
            g.cancelScheduledValues(now);
            g.setValueAtTime(g.value,now);
            g.linearRampToValueAtTime((i>>1)===result?1:0,now+.22);
          }
          current=result;
        };
        merger.connect(context.destination);
        context.resume().catch(warn);
      } catch (error) {
        warn(error);
      }
    }
    audio.play().catch(warn);
  }

  function frame(seconds) {
    pan?.(seconds);
    if (!track || track.paused || track.ended || track.seeking) return;
    const drift = seconds - track.currentTime;
    // Keep normal frame jitter inaudible and recover a stalled media clock.
    if (Math.abs(drift) > .34) {
      track.currentTime = seconds;
      track.playbackRate = 1;
    } else {
      const targetRate = Math.abs(drift) < .036 ? 1 : 1 + Math.max(-.05, Math.min(.05, drift * .45));
      if (Math.abs(track.playbackRate - targetRate) > .012 || (targetRate === 1 && track.playbackRate !== 1)) {
        track.playbackRate = targetRate;
      }
    }
  }

  function close() {
    track?.pause();
    if (track) sources.get(track)?.disconnect();
    splitter?.disconnect();
    for(const path of paths)path.disconnect();
    paths.length=0;
    merger?.disconnect();
    track = splitter = merger = pan = null;
  }

  function dispose() {
    close();
    if (audio) releaseMedia(audio);
    audio = null;
    sources.clear();
    context?.close().catch(() => {});
    context = null;
  }

  return {prepare, begin, frame, close, dispose};
}
