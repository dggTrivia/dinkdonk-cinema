# nuddel Cinema change notes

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
