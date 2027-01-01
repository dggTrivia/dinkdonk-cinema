# Motion, camera and lighting

## Block the action before refining the camera

Pick the moment the viewer needs to read and set the start and end poses around it. Stage anticipation, contact and the reaction as distinct beats. A brief hold can give an animated emote room to register. Keep background reactions and prop motion quiet during the crucial action, then let them respond. If the timing depends on a sound, mark the event time and verify the visual action against the audible cue.

Keep the scene's movement in the event clock. Derive authored poses and lens settings from the seconds passed into `frame(seconds, snapshot)` in `special-events/_template/event.js`. Give cues that must run once explicit phase or crossing guards so a delayed frame cannot skip them. For a real walker, wait for the room's observed arrival or seating state when the next shot depends on it. LOTR Balrog uses the reserved-seat return callback and checks the walker's location in `special-events/lotr/event.js`. Treat an unresponsive arrival as a failed transition.

Assess each action at broadcast size in playback. Look for feet skating, a prop separating from its attachment point, an object cutting across the eyes, an unreadable reaction or multiple moving subjects competing for attention. Check the frame before and after contact. For a change driven by motion, a short clip shows whether the correction lands.

## Give every angle a job

- Open with enough geography to show the relevant guest, destination and obstacle. Move in when the viewer has something more specific to notice. A still camera can make a small gesture easy to read. Use a camera move to reveal information or follow an action with a changing point of interest.
- Block the subject and camera together. Place the eye line and screen direction, then tune distance, height, aim and field of view. Moving the camera changes perspective and occlusion. Changing field of view changes framing from that position. Check near clipping, seat backs, walls and foreground emotes through the entire move, including its endpoints.
- Choose cuts on a useful change of information, a reaction or a physical event. Check both sides of the cut for mismatched position, direction or scale. Use a blackout, occlusion or match in frame to join stages when it supports the beat. Watch the entry and exit at normal speed to catch flashes, jumps and a premature cut back to the room.

Use the event runner's `travel` helper for auditorium camera moves. `shared/double-exposure.js` bridges the normal room framing and the perspective event view and restores the camera on exit. Check the return with the capture, including a Stop mid-move. Whiplash's `special-events/whiplash/coverage.js` anchors reverse angles on resting face positions so a reacting emote can recoil without the lens chasing it. Its in-scene marks are a reference for keeping a readable foreground frame and a consistent eye line across cuts.

## Light where you want attention

Start from what motivates the light in the scene. The projector, doorway or on-set practical can lead the eye. Compare direction, shadow placement and face readability before spending time on color and effects. Add fill when key detail is lost, or use separation when the silhouette merges with the background. Check what reads in a dark shot and what the bright surfaces or effects do under the renderer's tone mapping.

Check the same frame in the real viewer. Main-room meshes and audience sprites can respond differently to a lighting change. Sorting's `special-events/sorting/lighting.js` drives warm stage lights and portrait color. Its `special-events/sorting/event.js` applies the room dim state and adjusts audience brightness as part of the same beat. Verify any inherited room setting you override on both normal completion and Stop.

**Second Shadow.** Keep the guest and the wall visible together when the guest stops waving. Hold long enough to see the shadow finish a second wave. Try one version with a light motivated by the projector and one with a narrower pool that separates the shadow from the seat backs. Compare stills at the same blocking. Then check a short silent take to see whether the audience discovers the mismatch before the guest does.

For a lighting or framing change, capture matched stills. For a move, edit or cue, review playback across the whole beat with enough lead-in and aftermath to judge the transition. Use `cinema-tools/README.md` for the room sandbox or isolated event rehearsal, and record the build, observed cast and relevant event moment so the next take can be compared.
