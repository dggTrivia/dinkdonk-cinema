import {releaseMedia, waitForMedia} from '../../shared/feature-media.js';
import {bridgeCompositor} from './bridge.js';
import {hallwayCompositor} from './hallway.js';

const setups = [
  {id: 'hallway', duration: 50, width: 1008, height: 480, compositor: hallwayCompositor},
  {id: 'bridge', duration: 119, width: 768, height: 364, compositor: bridgeCompositor},
];

export function makePlates(win, signal) {
  return setups.map(({id, duration, width, height, compositor}) => {
    const video = win.document.createElement('video');
    video.preload = 'auto';
    video.playsInline = true;
    let track, paint, objectURL, disposed = false;
    let lastFrame = -1, presented = null, pending = null;

    function presentedFrame(_, meta) {
      if (disposed) return;
      presented = meta.mediaTime;
      pending = video.requestVideoFrameCallback(presentedFrame);
    }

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
      lastFrame = -1;
      if (pending == null && video.requestVideoFrameCallback) {
        pending = video.requestVideoFrameCallback(presentedFrame);
      }
    }

    function draw(ctx, time, canvasWidth, canvasHeight) {
      if (video.error) throw Error('The ' + id + ' picture stopped decoding.');
      if (disposed || video.readyState < 2) return;
      // The auditorium can run much faster than this 24 fps film. Reuse the canvas
      // until the decoder presents a new frame, and match the mask to that frame.
      const pts = presented != null && Math.abs(presented - time) < .08 ? presented : time;
      const index = Math.min(track.frames.length - 1, Math.floor(pts * track.fps + .00001));
      if (index === lastFrame) return;
      paint(ctx, video, index / track.fps, canvasWidth, canvasHeight);
      lastFrame = index;
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      if (pending != null) video.cancelVideoFrameCallback?.(pending);
      pending = null;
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

// The existing room driver keeps the seat simulation alive under a full-frame
// overlay. Never release a hold that another overlay has since taken over.
export function coverRoom(world) {
  const previous = world.holdDraw;
  const owner = {};
  world.holdDraw = owner;
  return () => {
    if (world.holdDraw !== owner) return;
    if (previous === undefined) delete world.holdDraw;
    else world.holdDraw = previous;
  };
}
