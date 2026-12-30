import {releaseMedia,waitForMedia} from '../../shared/feature-media.js';

export function roomSound(doc,signal) {
  const tracks=new Map();
  let active, failure, enabled=true;
  async function prepare() {
    await Promise.all(['Departure','Return'].map(async name=>{
      const media=doc.createElement('audio');
      media.preload='auto';
      media.src=new URL('audio/'+name.toLowerCase()+'.mp4',import.meta.url).href;
      tracks.set(name,media);
      await waitForMedia(media,signal,'Missing '+name+' foley',8500);
    }));
    signal.throwIfAborted();
  }
  function halt() {
    active?.media.pause();
    active=null;
  }
  function play(media) {
    media.play().catch(error=>{
      if(!signal.aborted&&active?.media===media)failure=error;
    });
  }
  function start(name,clock=0) {
    halt();
    if(!enabled)return;
    const media=tracks.get(name);
    if(!media)return;
    active={name,media,clock};
    media.currentTime=0;
    play(media);
  }
  function align(clock,position) {
    if(!active)return;
    const {media}=active;
    active.clock=clock-position;
    if(position>=media.duration)return;
    media.currentTime=position;
    if(media.paused)play(media);
  }
  function follow(clock,walkingLoop) {
    if(failure)throw failure;
    const media=active?.media;
    if(media?.error)throw Error('The auditorium sound stopped decoding.');
    if(!media||media.seeking||media.readyState<2)return;
    let time=Math.max(0,clock-active.clock);
    const [start,end]=walkingLoop||[];
    if(walkingLoop&&time>=end)time=start+(time-end)%(end-start);
    if(time<media.duration&&Math.abs(media.currentTime-time)>.12){
      media.currentTime=time;
      if(media.paused)play(media);
    }
  }
  function close() {
    halt();
    for(const media of tracks.values())releaseMedia(media);
    tracks.clear();
  }
  return {prepare,start,align,follow,halt,close,setEnabled(value){enabled=value;}};
}
