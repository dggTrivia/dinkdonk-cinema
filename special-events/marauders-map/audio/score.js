import {releaseMedia,waitForMedia} from '../../../shared/feature-media.js';

export function createScore(signal) {
  let media, ready, closed=false;

  async function load(track) {
    try {
      await waitForMedia(track,signal,'Could not load the map score');
      signal.throwIfAborted();
      return closed?null:track;
    } catch {
      close();
      signal.throwIfAborted();
      return null;
    }
  }

  function prepare() {
    signal.throwIfAborted();
    if(closed)return Promise.resolve(null);
    if(!ready){
      media=new Audio();
      media.preload='auto';
      media.src=new URL('./score.webm',import.meta.url).href;
      ready=load(media);
    }
    return ready;
  }

  function close() {
    closed=true;
    const track=media;
    media=null;
    releaseMedia(track);
  }

  return {prepare,close};
}
