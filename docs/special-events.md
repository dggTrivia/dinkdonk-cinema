# Special events, audience reactions and the arrivals queue

From nuddel's Cinema Lab V2 (dggTrivia/dinkdonk-cinema, branch `nuddel/lab-v2`, a8bbf352), ported on 29 Dec 2026. What the owner
chose and left out is in PROGRESS.md of that day.

## Special events (shows)

Started by hand from the panel's **Special events** card, one at a time, with the auditorium on air and in Seating. They run from
this PC's own server only: the hosted edition has no show files and hides the card (`window.DD_WEB`).

| Event | ID | Duration | Cast and action |
| --- | --- | ---: | --- |
| Men in Black · Double Exposure | `agent` | 115 | No guests required. A cat leads two agents to an observatory. |
| Minecraft · Never Dig Straight Down | `dig` | 54 | One miner digs through the auditorium floor and finds lava. A janitor covers the hole. |
| Kiss Cam | `kiss` | 12, 17.15 or 22.3 | Two guests in the final pair, with up to two other pairs in the crowd search. |
| Western Showdown · PEPE vs YEE | `western` | 75 | Two guests face off. The host can pick a winner or leave the result random. |
| Ratatouille · The First Kernel | `kernel` | Approx. 57–84 | Zero or one seated guest is used for MovieCritic. Clip length and the return sequence determine the end time. |
| Alien Abduction · Glorp | `ufo` | 33 | One guest is beamed up and returned as Glorp. |
| NOPE · The Last Showing | `nope` | 82 | Creature horror with one guest and an intentional seat departure. Includes a bloody attack. |
| Inception · The Long Way Back | `tunnel` | Approx. 70 | One eligible seated guest crosses the auditorium, enters a rotating corridor and returns to the same seat. The current cut includes a three-second blackout and a 44-second film. |
| Paranormal Activity · Night Vision | `cctv` | 37 | One guest is dragged toward the exit in a night-vision feed. |
| The Truman Show · Sky Exit | `horizon` | 152 | One guest finds a hidden camera and escapes through the sky. |
| Dune · The Slow Blade | `dune-training` | 94 | A trainee and an instructor demonstrate shield combat. The roles can be assigned or randomized. |
| The Wizard of Oz · Now Showing | `oz` | 90 | One guest brings back a poster that transforms the room. |
| Harry Potter · The Sorting Hat | `sorting` | 54, 73.5 or 93 | One to three guests are sorted into houses. Duration depends on cast size. |
| The Golden Heist | `heist` | 108 | Two guests play the operative and accomplice. Available in Seating and Pre-show. |

- **Reset all and Empty stop a running show.** Other camera, phase and seat commands are refused while one plays (`HOLDS_FOR_SHOW` in
  `standby-server.js`). A show doesn't start during a cataclysm, and a cataclysm waits for the show.
- **Sound.** The shows only play their own sound; they never touch OBS or its audio sources. 16 music tracks and 6 clips are not in
  the public repo (`shared/local-scores.json`, `shared/local-clips.json`, git-ignored). The server plays silence or a test card for
  exactly those files; a real file at the same path is used instead.
- **Levels** (owner, 30 Dec 2026). Effects and voices of every show sit around -22 to -28 LUFS, measured from a recording of the page, so nobody
  reaches for the volume between two shows and a streamer can talk over them. Aim there with a new show. The music keeps the level its author
  gave it; check the balance once the files are there.
- **MovieCritic** (Ratatouille) stays in his seat after the show. The panel's "Release MovieCritic" sends him away.
- Code: `shared/event-manager.js` (registry, one slot), `shared/double-exposure.js` (camera, timing), `special-events/<id>/event.js`,
  cast and seats in `shared/three-aud-life.js` (`labFeature`, `labKiss`, `labDig`, `labAgents`). See
  [the folder's README](../special-events/README.md).

## Audience reactions

Events card, auditorium: wave, phone lights, standing ovation, wrong row (`crowdAction`, `startReaction`). Awake, seated guests only.

## Arrivals queue

One switch in Room setup, off by default (`queue` in `shared/settings.js`, local server only). Off, `shared/room.js` behaves as before.
On, guests sign up and wait; the panel's Lobby arrivals lets them in, with the join overlay, reservations, `!sitwith @name`, watching
for an arrival and sending sleepers home. The entrance starts closed. Switching it makes the room again: both rooms start empty.
A server restart with the queue on starts empty too.

## Lobby cat

A second cat sits on the claw machine (`shared/orion-perch.js`, both editions). `?perch=0` leaves it out.

## How a show runs

The host picks a show. The auditorium renderer owns its resources. The live lobby and seating simulation continue while a show is being prepared.

### Adding a show

1. Copy the factory below to `special-events/<id>/event.js`. Register the ID with the lazy registry in shared/event-manager.js. No media requests, global scene mutations, playback, timers or renderer allocations at module scope. ES modules remain cached after unload.
2. Add a title, description, duration, thumbnail, options and eligibility in control.html. Reuse the existing picker, preload status and Stop button. A saved selection must stay idle until requested. Keep thumbnails lightweight and independent from stage assets.
3. In shared/three-aud-life.js, extend labFeature only where necessary. Resolve the cast when the room commits the event. Validate seats, identities, occupancy, phase and camera. Revert provisional changes on failure. Do not allocate a seat or wake anyone during preview.
4. Keep one preparation and one playback owner. Pass the requested ID and request token through the existing room command transport. Preserve the port gate, room routing, host reconnects and manual Stop. The manager owns the camera, lease and timer. Do not create an independent animation loop.
5. Use the normal event clock. Stream long local tracks via a seekable media element with feature-media.js, decode short effects on demand, and preserve timing and levels. No audio until begin. Keep animated 4× emotes and all existing quality settings.
6. Abort pending fetches and guard every non-cancelable await. Dispose late results. Only release owned materials, geometry, textures and renderers. Do not dispose the room, shared renderer or avatar atlas. Unload must work even without begin. Restore room overrides on Stop. Apply intentional guest outcomes on completion or at their documented story beat.

### Factory template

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

### Acceptance

Use an isolated copy and a muted replay. Check cold startup requests, rapid selection, manual Cancel and Unload, one minute idle expiry, missing assets and retry, cold Run, double Run, Stop at each beat and two complete cycles. Check real audience paths and sparse, edge and full seats. Compare animated portraits, camera, lighting, projected screen, sound sync and final roster. Record settled renderer counts and frame timings at matching resolution and frame caps. A cache plateau is different from persistent growth across replays.

Run `node --test event-lifecycle.test.mjs` with Node 24 or newer to check the registry, lifecycle, cleanup, and audio lease handling. The suite uses the browser import map and local modules.

## Tests

`node --test *.test.mjs *.test.cjs` (Node 24 or newer): shows, music fades, seats and visits, the queue.
