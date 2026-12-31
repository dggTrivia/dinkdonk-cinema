import {releaseMedia, waitForMedia} from '../../shared/feature-media.js';
import {bridgeCompositor} from './bridge.js';
import {hallwayCompositor} from './hallway.js';

const setups = [
  {id: 'hallway', duration: 28, width: 1008, height: 480, compositor: hallwayCompositor},
  {id: 'bridge', duration: 103, width: 768, height: 364, compositor: bridgeCompositor},
];

export function makePlates(win, signal) {
  return setups.map(({id, duration, width, height, compositor}) => {
    const video = win.document.createElement('video');
    video.preload = 'auto';
    video.playsInline = true;
    let track, paint, objectURL, disposed = false;

    async function loadPlate(picture) {
      // A paused range request can hold the loopback connection needed by Run.
      // Finish the two local film transfers before reporting the event ready.
      const response = await fetch(picture, {signal});
      if (!response.ok) throw Error('The ' + id + ' picture is unavailable.');
      const blob = await response.blob();
      signal.throwIfAborted();
      if (disposed) throw new Error('The ' + id + ' picture was released.');
      objectURL = URL.createObjectURL(blob);
      video.dataset.platePath = picture.pathname;
      video.src = objectURL;
      await waitForMedia(video, signal, 'The ' + id + ' picture is unavailable.');
    }

    async function prepare() {
      signal.throwIfAborted();
      const picture = new URL('media/' + id + '.mp4', import.meta.url);
      const projection = new URL('media/' + id + '.json', import.meta.url);
      const [data] = await Promise.all([
        fetch(projection, {signal}).then(response => {
          if (!response.ok) throw Error('The ' + id + ' projection is unavailable.');
          return response.json();
        }),
        loadPlate(picture),
      ]);
      signal.throwIfAborted();
      if (data?.fps !== 24 || data?.frames?.length !== duration * 24 ||
          video.videoWidth !== width || video.videoHeight !== height ||
          !Number.isFinite(video.duration) || Math.abs(video.duration - duration) > .08) {
        throw Error('The ' + id + ' picture or projection format is unexpected.');
      }
      track = data;
    }

    function setCast(job, sound) {
      video.muted = !sound;
      paint = compositor(win, track, job);
    }

    function draw(ctx, time, canvasWidth, canvasHeight) {
      if (video.error) throw Error('The ' + id + ' picture stopped decoding.');
      if (!disposed && video.readyState >= 2) paint(ctx, video, time, canvasWidth, canvasHeight);
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      track = null;
      paint = null;
      try { releaseMedia(video); }
      finally {
        if (objectURL) URL.revokeObjectURL(objectURL);
        objectURL = null;
      }
    }

    return {video, prepare, setCast, draw, dispose};
  });
}
