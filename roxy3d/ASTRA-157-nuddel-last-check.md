# Astra job 157: last check of the nuddel port (owner, 29 Dec 2026)
Read roxy3d/ASTRA-155-nuddel-code-review.md (goal, limits: report only, no servers, browsers, GPU or commits),
roxy3d/NOTES-156-nuddel-fix-check.md (what was still open) and docs/special-events.md.
Worktree ../standby-nuddel, branch shows/nuddel-v2, main b8480631. The fixes since 156: `git diff aec10670 HEAD`.
What changed on purpose: our own Reeducate code from main is back instead of nuddel's (compare with `git show main:`), Everyone
leaves is announced in the room's stream, a guest who talks while still seated keeps their visit, a queue switch builds a fresh room.

1. Every open point of 156: closed, partly or not. Reproduce the high ones again.
2. New faults from these fixes, above all in shared/three-aud-life.js and shared/room.js.
3. Your verdict for the default (queue off, no show): may this be merged? Say which open points are no worse than main.
Deliver: roxy3d/NOTES-157-nuddel-last-check.md, most severe first, under 700 words. Under 20 minutes. End with a STATUS line.
