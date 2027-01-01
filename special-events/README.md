# Special events

Each folder is keyed by the ID sent by the host. Edit its event.js and private helpers here.

| Folder | Contents |
| --- | --- |
| agent | Agents and flash |
| dig | Mining shaft with cave, lava, Herobrine and janitor reactions |
| marauders-map | Under Your Seat · finder, temporary discovery seat, patrol route and 4THOT or Bing |
| dementors | Victim and on-duty moderator janitor · 112 seconds, Mix B |
| kiss | Kiss Cam |
| western | Showdown, camera, holster and row |
| ufo | Abduction, ship, room and effects |
| cctv | Surveillance, movement, seats and audio |
| horizon | Sky staircase, stage and replay |
| kernel | The First Kernel |
| oz | Hall, exit, journey and sound |
| sorting | Hat, reverse shot and applause |
| dune-training | Room and practice sword |
| nope | Creature horror and audience effects |
| tunnel | The Long Way Back · rotating corridor, 4× guest, return kernel |
| heist | Golden Heist · two guests, vent, shaft and vault |
| whiplash | Whiplash · one seated drummer, stage performance and auditorium return |
| lotr | LOTR Balrog · one seated wizard, four companions, Great Hall, bridge and return to the reserved seat |
| _template | Starting point for a new event |

## Three.js ownership

1. The host owns the picker and sends requests. The room chooses eligible participants at Run. See control.html and shared/three-aud-life.js.
2. The renderer owns one event slot. shared/event-manager.js handles lazy imports, preparation, expiry, cancellation and errors. shared/double-exposure.js coordinates the camera, timing and room state.
3. An event creates private resources per factory call. Prepare offstage, attach when playback starts, restore borrowed state in close, and release owned resources in dispose even if begin never ran. Use shared/event-dispose.js only on owned objects. Never release the auditorium renderer, room geometry or borrowed emote textures.
4. Pass the preparation signal to `loadEventModel` or `loadEventGltf` from shared/event-model.js. Recheck the signal before attaching any resource after an await. Dispose an owned late result locally. When an event owns a texture that displays a borrowed avatar image, use `setBorrowedTextureImage` so disposal frees the texture and preserves the image.
5. Load long tracks into seekable media elements. Use `waitForMedia` before the event clock starts and `releaseMedia` on disposal. Decode short, timed effects during preparation. Keep playback tied to the active event.
6. Use `world.compileEvent(stage)` to warm materials drawn by the main auditorium renderer. It compiles against the room's actual HDR pass and restores the previous render target before waiting. Warm an event-owned renderer with its own draw settings.

## Music endings

- Register the score with `registerScore(signal, media)` from `shared/feature-media.js`. Use the original factory signal and register each replacement score. Keep dialogue and effects separate.
- Give music a natural ending before disposal. Keep a verified baked fade or apply `scoreFade(secondsRemaining, 4)` to the intended gain. Preserve cue timing, dialogue ducking and music-off behavior. Anchor variable endings to the actual last beat and allow time before the earliest possible cleanup.
- During playback, Stop and Escape give an audible score 400 ms to fade while the last pose is held. Cancel, Unload, forced cleanup and inactive tracks remain immediate. Test replay, interrupted preparation, drift correction, natural completion and Stop near late cast changes.

## Assets

Existing GLB, texture, audio and video packs stay at their original URLs. The assetBase in relocated modules resolves paths from shared/ to preserve Blender exports, player URLs and preview tools. For new shows keep private models, textures and audio next to event.js in models/, textures/ and audio/ as needed. Use new URL with import.meta.url for those files. Keep reusable helpers in shared/.

See [the lifecycle guide](../docs/special-events.md) for the factory, registration and test checklist.

Run `node --test event-lifecycle.test.mjs` with Node.js 24 or later. The tests resolve every registered entry through the browser import map, check that importing event modules leaves preparation idle, and exercise cancellation, expiry, media seeking and resource ownership.
