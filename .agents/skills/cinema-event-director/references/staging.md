# Staging, models and cast

## Choose what the audience will recognize

Keep an action in the auditorium when a familiar seat, screen or neighbor makes the moment land. Use a temporary transformation when the audience needs to see the same room change. Build a separate set when the reveal needs depth, a new route or views the room cannot provide. A doorway, blackout or matched cut can connect a real departure to a separate set. Decide what happens to the guest and their seat during the trip, on completion and on Stop.

Choose where the camera can go before building scenery. For a new area, block out the floor, openings, guest and largest object in the actual renderer. Check what a reverse angle exposes and whether the path passes behind seats, through the door or over a change in floor height. Use the labelled in-page blockout and review steps in `docs/workflows/design.md` before styling a substantial layout.

Keep the cast and action real-time when the guest, camera path or interaction must vary. Consider a prerendered plate for a fixed view with costly scenery or motion. Leave room for the live emote and decide what crosses in front of it, where its contact shadow goes and how the entry and exit match. LOTR Balrog uses a real auditorium walker and reserved seat in `special-events/lotr/event.js`. Its custom passage and bridge are plates with live portrait compositing in `special-events/lotr/plates.js` and `special-events/lotr/bridge.js`.

## Build for the intended angle

- Use simple geometry until it proves the silhouette, scale and clearance. At the intended camera distance, check whether a familiar chair, door or emote makes the size legible. Design detailed surfaces where the lens comes close enough to see them.
- Give doors, articulated parts and handheld props usable pivots and attachment points. Check units, origin, bounds, material slots, normals and clips on the exported GLB. Verify the intended asset identity in Cinema, then inspect floor and prop contact, transparency, backfaces and intersections from the main shot and the relevant reverse or side view.
- Judge materials under actual scene light. A polished object needs something to reflect. Test roughness, emissive detail, alpha edges and grounding at stream size. Track added geometry, draw calls and texture cost when the change is substantial. See `docs/art-pipeline.md` when editing an asset in the shared 3D pack.
- For a new show, keep shareable event assets alongside its factory and private media in the local media setup and resolve them relative to `import.meta.url`. Load them offstage with `loadEventModel` or `loadEventGltf` from `shared/event-model.js`. Pass the preparation signal and release owned results that arrive late. Warm main-renderer materials with `world.compileEvent(stage)`. Follow `special-events/README.md` for renderer and resource ownership.

## Cast for the action

Keep seated participants recognizable as their animated 4× emotes. A bespoke creature can sell a silhouette, turn or interaction that an emote card cannot. Identify roles that must accept different guests. Resolve those guests at Run through the room logic in `shared/three-aud-life.js`. Choose the behavior for a missing or changed guest and preserve any seat required for the return.

Put representative narrow, wide and animated emotes in the defining shot. Check facing and eye line, readable scale, alpha, frame timing, overlap with neighbors, floor contact and the contact point of any prop. Include a strip animation when the role can receive one. Use the room's `GLEmotes.emoteFrames` path in `shared/gl-emotes.js` for event portraits. If an owned texture displays borrowed frames, register its image through `setBorrowedTextureImage` in `shared/event-dispose.js`. The Long Way Back's `special-events/tunnel/live-portrait.js` is an example for animated crops and strips. Refine the available casting tiers only if the tested shot reveals a fit problem.

**A guest meets a huge creature behind the screen.** Start with the original seat, a doorway and a rough creature silhouette. Frame the guest and doorway together to establish scale, then try the reveal from over the guest's shoulder. Test whether both a wide and a narrow emote can pass the threshold and hold the eye line. Choose between a live set and a plate after seeing how much the shot needs to move.

Use the room sandbox in `cinema-tools/README.md` for a room prop or layout change. Match the original fixture and camera for the comparison. Use an isolated event rehearsal for a set that exists only during the show. Inspect the defining shot at stream size, any route where the guest might clip, and the return on the actual cast.
