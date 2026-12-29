import {disposeOwned} from '../../shared/event-dispose.js';

export function createEvent({T, root, world, signal, travel}) {
  const stage = new T.Group();
  let disposed = false;
  return {
    duration: 12,
    async prepare() {
      signal.throwIfAborted();
      // Build owned assets offstage. Fetch with {signal}.
      // If aborted after decoding a model, dispose it before returning.
      await world.compileEvent(stage);
      signal.throwIfAborted();
    },
    begin(options) {
      signal.throwIfAborted();
      root.add(stage);
      // Start cues only after any option-dependent work is ready.
    },
    frame(seconds, snapshot) {
      // Derive transforms from seconds. Use travel for the event camera.
    },
    status() { return 'Playing'; },
    close(completed) {
      stage.removeFromParent();
      // Restore room overrides and pause media, even after partial begin.
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeOwned(stage);
    }
  };
}
