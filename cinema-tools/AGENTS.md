# Rehearsal workflow for nuddel

Read the [repository rules](../AGENTS.md) and [setup guide](README.md) first. Work only in a development checkout away from a live show. Never modify OBS or launch the installed room for QA.

For [multi-agent work](README.md#working-with-multiple-agents), give each event its own checkout and workspace. Parallelize independent code edits, unit tests and review of saved evidence. Coordinate staging, generation and browser runs one at a time on each test PC. Nominate one integrator for shared files and retest the combined build.

1. Identify the commit, working changes and target. Preserve unpublished work. Run `sandbox list`, stage the candidate, then run `sandbox preflight` and record the build ID.
2. Choose `next` for existing work or `next-sdk` for a new event. Read [the template instructions](../special-events/README.md) and the event lifecycle documentation before edits. Preview generation first. Never regenerate an existing event.
3. Keep startup and restored selections idle. Check preload, cold Run, Stop, expiry, unload, two complete plays and return to the room. Use synthetic guests only in an isolated session. For room work, compare actual views before and after.
4. Run one rehearsal at a time. Inspect the recording, console, timing and cleanup. Identify missing local media, failed capture checks and untested behavior explicitly. Keep local evidence and provide a concise verdict with the exact build and run.
5. Transfer approved source edits selectively. Never publish local media, private manifests, machine paths, reports, recordings or generated snapshots. Recheck the final candidate. Promotion and publishing require owner approval.
