import {setBorrowedTextureImage} from './event-dispose.js';

export function eventPortrait(name, paint, {fallback=console.warn,signal}={}) {
  let job, ends, previous, start;
  const ready = window.GLEmotes.emoteFrames(name).then(result => {
    if (signal?.aborted) return;
    if (!result?.frames.length) throw Error('Missing event portrait ' + name);
    job = result;
    let duration = 0;
    ends = job.frames.map(frame => duration += frame.ms);
    draw(0);
  });
  ready.catch(error => { if (!signal?.aborted) fallback(error); });

  function draw(ms) {
    if (!job || signal?.aborted) return;
    const intro = job.intro || 0;
    const duration = ends.at(-1);
    const cycle = duration - intro;
    let time = Math.max(0, ms);
    if (job.plays && time >= duration * job.plays) time = duration;
    else if (!job.once && cycle > 0 && time >= intro)
      time = intro + (time - intro + (job.offset || 0)) % cycle;
    const index = ends.findIndex(end => time < end);
    const frame = job.seek ? job.seek(ms) : job.frames[index < 0 ? ends.length - 1 : index];
    if (previous === frame) return;
    previous = frame;
    paint(frame, job);
  }
  return seconds => {
    start ??= seconds;
    draw(Math.max(0, (seconds - start) * 1000));
  };
}

export function janitorPortrait(texture, signal) {
  return eventPortrait('cpMOP', frame => setBorrowedTextureImage(texture,frame.src), {signal});
}
