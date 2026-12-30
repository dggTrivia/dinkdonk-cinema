# Astra job 156: check the fixes from review 155 (owner, 29 Dec 2026)
Read roxy3d/ASTRA-155-nuddel-code-review.md (same goal, same limits: report only, no servers, browsers, GPU or commits),
roxy3d/NOTES-155-nuddel-code-review.md (the 19 findings) and docs/special-events.md.
Worktree ../standby-nuddel, branch shows/nuddel-v2. The fixes: `git show HEAD` and `git diff b916c699 HEAD`. Main is b8480631.

1. For each of the 19 findings: fixed, partly, or not, with file and line. Reproduce where you did before.
2. What do the fixes themselves break? Look hardest at shared/three-aud-life.js (onMessage, spawn, applySnapshot, syncRoomSeat,
   removeWalker, reeducate, control with startOver, agentReady with onAir), standby-server.js (specialActive, followQueueSwitch),
   shared/room.js (close, empty, kicked) and shared/cinema.js (avatar policy, handoff before the first snapshot).
3. Anything serious that review 155 missed with the queue off and no show running.
Deliver: roxy3d/NOTES-156-nuddel-fix-check.md, most severe first, under 900 words. Under 20 minutes. End with a STATUS line.
