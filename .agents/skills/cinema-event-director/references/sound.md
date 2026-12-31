# Sound and music

## Decide what the audience should hear

Pick the sound that sells the defining moment. A latch behind the guest can establish distance before the camera turns. Pulling the room tone away can make that latch register. Add footfalls, impacts, voices and score where they help the audience follow the action or feel the transition. Keep dialogue and the defining effect audible over the score. If a beat or line drives a cut, prototype that passage with sound early. Atmosphere can follow the edit.

Use authorized local or supplied media, or make original sound. Default to the Sound plugin (`audiogen:generate-audio`) for an original score and respect the user's established composition workflow. Keep dialogue, effects and score independently controllable where the event needs ducking or a Music off option. If a cue source is unavailable, rehearse the visuals with silence or an authorized stand-in and leave the original audio unverified.

## Time the defining cue

Record the event time, the source seek position, the intended accent, and any pause, resume, fade or duck. For example, start a foley clip at event `06.800` from source `01.200`. If the latch transient is at source `01.550`, place contact at event `07.150` at normal speed. Measure where the sound actually lands in the recording. Use the recording timestamp for review and allow for pre-roll when comparing it with the event clock.

Follow `special-events/README.md` and `docs/lab-event-lifecycle.md`. `shared/feature-media.js` has preparation and release helpers for seekable tracks and a decoder for short effects. Start playback in the active show. Register the active score with `registerScore` using the factory signal, including score replacements. This lets Stop or Escape fade an audible score for up to 400 ms. Plan the natural fade around the actual last beat, especially for variable endings. For a film-driven cue, see how `special-events/tunnel/event.js` handles playback stalls, score drift and the transition back to the room.

## Verify the actual mix

- **Recording identity.** Use `music-sync/README.md` for local matches and offline cue rules. Even two cuts of the same track can place the accent differently.
- **Observed timing.** Follow the music rehearsal in `cinema-tools/README.md`. Check the actual source position and the key sync point near the start and later in the show. Where applicable, exercise pauses, drift recovery, Music off, Stop and natural fade. Listen for leaks or doubled audio on replay.
- **Audible result.** Listen to `playback.mp4` through the cue, dialogue and return. Check the balance against the target's level guidance in `docs/special-events.md`. Use `result.json` to check declared substitutes and `capture.audioSources` for discontinuities. The recorder captures supported viewer Web Audio. Report audio as unverified when the intended source or capture is missing, and name the visual or timing checks you could still do.
