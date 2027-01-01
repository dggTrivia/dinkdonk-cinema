# nuddel Cinema change notes

## 2027-01-01 · [18 shows and five remaster fixes](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2027.01.01.3)

Nuddel Cinema now has 18 shows. This release adds Marauder’s Map and Dementors, expands Minecraft Mining and improves five existing shows.

### New shows

- **Marauder’s Map** lets the host choose a finder, a discovery seat, a patrol route and a reveal featuring 4THOT or Bing.
- **Dementors** pairs a selected guest with an on-duty moderator janitor for a 112-second rescue. Both new shows have separate controls for effects and optional music.

### Updated shows

- **Minecraft Mining** restores the cave, lava, Herobrine, sign, audience reactions and impact mix. Music keeps its 46-second source offset.
- **Western Showdown** keeps the holsters visible during the draw.
- **The Truman Show** refines the farewell bow.
- **Golden Heist** fixes the cable attachment.
- **NOPE** clears the roofline during the lift.
- **Men in Black** moves three captions clear of the characters.
- The dashboard now calls the existing V11.1 show **LOTR Balrog**.

### Tools and setup

Cinema Tools supports rehearsing the two new shows. Music Sync now checks 21 score files including three alternates. Cinema Event Director adds guidance for combining prerendered scenery with live guests.

Keep existing launcher and OBS source settings. Back up local edits, private media and settings before updating. Run Music Sync to check the expanded inventory. Private scores and film originals remain outside GitHub. Leave music off for the new shows if you only have the bundled effects.

### Verification and limits

The isolated build passed 105 Node tests and four Music Sync tests. All five remasters passed Stop and two complete replays. Men in Black needed a fresh session after a timeout. Some Lab recordings showed uneven frame timing or gaps in the audio samples.

All ten Dementors replays restored the room. Two of four x264 runs showed stalls during playback. The four NVENC runs and two runs without recording showed no viewer gaps over 100 ms during playback. The encoder change applies only to the private test recorder. These checks do not establish a universal fix or verify live OBS performance.

## 2027-01-01 · LOTR Balrog V11.1

- A seated guest leads four companions through the Great Hall. The updated bridge sequence adds a whip catch and a brighter White Wizard return.
- Separate music and effects controls let the private score follow the selected guest from the first knock to the original seat. Keep both score cuts outside Git. The four bundled files replace the previous scenes and effects at their existing paths.

## 2027-01-01 - [Offline shot review](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2027.01.01.1)

- [Cinema Tools](cinema-tools/README.md#review-saved-shots) now builds a reusable sheet of wide shots and detail crops from a saved rehearsal. Recorder and viewer gaps appear separately.
- Cinema Event Director explains how to check framing and floor continuity before requesting another take. Final playback checks still apply.
- Uses the existing Cinema Tools dependencies. No player or show changes.

## 2026-12-31 - [Two Knocks media](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.15)

- Two Knocks includes both auditorium effects tracks and the hallway and bridge sequences with sound. No separate music folder is needed for this event.
- Music Sync verifies the four bundled files. The package builder checks their hashes before inclusion. Other private media remains excluded.
- If you have local copies at these paths, back them up outside the checkout before updating.

## 2026-12-31 - [Choosing an event approach](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.12)

- [Cinema Event Director](README.md#from-an-idea-to-a-finished-event) now pairs four reference approaches with four environments. Pick each independently or ask Codex to suggest a combination.
- README only. The skill, tools and player are unchanged.

## 2026-12-31 - [Illustrated event workflow](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.11)

- Explore the [five stages of Cinema Event Director](README.md#from-an-idea-to-a-finished-event). Separate prompts cover planning and a first preview in the isolated Lab.
- The guide explains when to use a new SDK starter, how to revise an existing show and what to check before approval. Documentation only. No setup or runtime changes.

## 2026-12-31 - [Cinema Event Director](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.10)

- Start with [a one-line event pitch](README.md#from-an-idea-to-a-finished-event). The bundled [Codex skill](.agents/skills/cinema-event-director/SKILL.md) helps choose a setting, study supplied references, stage emote guests and plan the first useful preview.
- Follow the existing SDK, room checks, recorder and Music Sync through review. Separate what the audience sees and hears from what the tests verify.
- Open the checkout in Codex or read the guide directly. No runtime changes, migration, private media or extra installation for planning.

## 2026-12-31 - [Event SDK and illustrated workflows](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.9)

- [Cinema Tools](README.md#cinema-tools) explains what the SDK creates and what the author builds. A lighting comparison shows when to use the room sandbox.
- The [developer guide](cinema-tools/README.md#working-with-multiple-agents) illustrates how to share a rehearsal PC. [Music Sync](music-sync/README.md) separates offline checks from playback verification.
- Documentation only. No installation or runtime changes.

## 2026-12-31 - [Room checks and event rehearsals](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.8)

- The [Cinema Tools guide](README.md#cinema-tools) now separates checking a room from playing a show. The [manual](cinema-tools/README.md#check-a-room-change) explains how to repeat a sandbox run and compare saved views.
- The guide puts short checks before full rehearsals and separates optional soundtrack setup. No software changes or migration required.

## 2026-12-31 - [Cinema Tools overview](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.7)

- Focused the [overview](README.md#cinema-tools) on the Event SDK, rehearsal recorder and Music Sync. The guide now describes the Lab as the workspace and test guests as a rehearsal option.
- Removed the multi-agent graphic and clarified who coordinates rehearsals. No runtime or setup changes.

## 2026-12-31 - [AI-assisted event development](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.6)

- The [Cinema Tools overview](README.md#cinema-tools) explains seven tools and workflows, including how to divide independent work across agents.
- The [operator guide](cinema-tools/README.md#working-with-multiple-agents) gives a three-second Stop example and a separate full replay command.
- This is guidance for existing features. Agents still need to coordinate browser jobs on a shared PC. No setup changes are required.

## 2026-12-31 - [Visual rehearsal guide](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.5)

- Added a [camera framing comparison](README.md#cinema-tools) and a timeline drawn from a saved Kiss Cam rehearsal. The guide shows where to look when playback stalls.
- Documentation only. The timings apply to that recording. No Cinema or OBS changes are required.

## 2026-12-31 - [Cinema Tools quick guide](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.4)

- Replaced the screenshot gallery with three practical examples for creating a show, comparing camera shots and checking music.
- The setup and rehearsal prompts now expand on demand. Existing installations need no changes.

## 2026-12-31 - [Special events gallery and rehearsal examples](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.3)

- Browse [all 16 shows](https://github.com/dggTrivia/dinkdonk-cinema/blob/c3e3b4ba69809214f0305d9b3713ff18cad2c116/README.md#special-events-gallery) with full-size rehearsal screenshots, descriptions and links to the event code.
- Compare a short Stop check with a recorded replay in [Cinema Tools](README.md#cinema-tools). The guide explains how to repeat a crowd setup and find the review files.
- No setup changes. These stills come from earlier local rehearsals. This documentation update did not rerun the shows.

## 2026-12-31 - [Cinema Tools illustrated guide](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.2)

- The fork now opens on `nuddel/integrated`. New clones use this branch automatically. Existing checkouts keep their selected branch.
- The [illustrated Cinema Tools guide](README.md#cinema-tools) follows a show from the generator to a test audience and MP4 review. Use the new shortcut near the top of the README.
- Documentation and repository settings only. Cinema, OBS and local media need no changes.

## 2026-12-31 - [Codex setup and event guide](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/nuddel-2026.12.31.1)

- Added a [Nuddel Cinema guide](README.md#nuddel-cinema) with the branch clone command, dashboard and tool overview, and copy-paste prompts for Codex setup and a new event rehearsal.
- Existing installations need no changes. Paper Planes is an example prompt. No new show or runtime changes ship in this update.

## 2026-12-31 - Optional rehearsal tools

- Added [Cinema Tools](cinema-tools/README.md) for isolated room tours, test audiences, event rehearsals, MP4 reviews and timing checks on Windows.
- Added a separate SDK workspace for drafting new shows. The generator previews changes before writing a silent starter with a placeholder cover.
- Kept recordings, temporary rooms and snapshots outside the checkout. Existing Cinema launchers, OBS scenes and dashboard settings need no changes.
- For personal soundtrack demos, restore your own files with [Music Sync](music-sync/README.md) before staging. Full media checks also require the matching private manifest and other local assets. No private media is included.
- The recorder prepares its audio processor during warmup. Music-only recordings now require audio checks even with sound effects off.
- Some demo recordings can show brief audio gaps or frame stalls. The report flags these even when the MP4 plays. Checks cover isolated browser sessions. Recorder timing and audio diagnostics apply to the captured demo. OBS output needs its own review.
