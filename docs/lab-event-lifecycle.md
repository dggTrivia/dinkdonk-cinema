# Special events in Cinema Lab

The host picks a show. The auditorium renderer owns its resources. The live lobby and seating simulation continue while a show is being prepared.

## Adding a show

For a new show, [preview the Event SDK starter](../cinema-tools/README.md#try-a-new-show) in an isolated `next-sdk` snapshot. The generator handles the initial folder and registration. Use the checklist below to review the result. For an existing show, edit in place and rehearse on `next`.

1. Use the factory pattern below in `special-events/<id>/event.js`. Register the ID with the lazy registry in shared/event-manager.js. No media requests, global scene mutations, playback, timers or renderer allocations at module scope. ES modules remain cached after unload.
2. Add a title, description, duration, thumbnail, options and eligibility in control.html. Reuse the existing picker, preload status and Stop button. A saved selection must stay idle until requested. Keep thumbnails lightweight and independent from stage assets.
3. In shared/three-aud-life.js, extend labFeature only where necessary. Resolve the cast when the room commits the event. Validate seats, identities, occupancy, phase and camera. Revert provisional changes on failure. Do not allocate a seat or wake anyone during preview.
4. Keep one preparation and one playback owner. Pass the requested ID and request token through the existing room command transport. Preserve the port gate, room routing, host reconnects and manual Stop. The manager owns the camera, lease and timer. Do not create an independent animation loop.
5. Use the normal event clock. Stream long local tracks via a seekable media element with feature-media.js, decode short effects on demand, and preserve timing and levels. No audio until begin. Keep animated 4× emotes and all existing quality settings.
6. Abort pending fetches and guard every non-cancelable await. Dispose late results. Only release owned materials, geometry, textures and renderers. Do not dispose the room, shared renderer or avatar atlas. Unload must work even without begin. Restore room overrides on Stop. Apply intentional guest outcomes on completion or at their documented story beat.

## Factory template

```js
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
```

## Acceptance

Use an isolated copy and a muted replay. Check cold startup requests, rapid selection, manual Cancel and Unload, one minute idle expiry, missing assets and retry, cold Run, double Run, Stop at each beat and two complete cycles. Check real audience paths and sparse, edge and full seats. Compare animated portraits, camera, lighting, projected screen, sound sync and final roster. Record settled renderer counts and frame timings at matching resolution and frame caps. A cache plateau is different from persistent growth across replays. Never copy QA ports, fixture injection or local test servers into the Lab.

Run `node --test event-lifecycle.test.mjs` with Node 24 or newer to check the registry, lifecycle, cleanup, and audio lease handling. The suite uses the browser import map and local modules. See [the isolated rehearsal guide](../cinema-tools/README.md#rehearse-and-review) for browser checks. Verify any remaining lifecycle cases separately and report gaps.

## Updating a show

Preserve unpublished snapshot edits before restaging. Transfer only approved source, tests, registration changes and shareable assets. Keep private media local. Rehearse the combined candidate before promotion.
