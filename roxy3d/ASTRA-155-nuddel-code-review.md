# Astra job 155: second opinion on the nuddel port (owner, 29 Dec 2026)
Read AGENTS.md, docs/workflows/review-and-qa.md ("Second opinions") and docs/special-events.md.
Worktree ../standby-nuddel, branch shows/nuddel-v2. Compare with main (b8480631): `git diff main -- <file>`.

Goal: a report-only code review. nuddel's shows, audience reactions, a cat and an arrivals queue came into our cinema.
Owner's words: "everything that we are incorporating should be thoroughly checked that it doesn't drop anything else", "maybe ...
it introduces like a new queuing system ... that it doesn't conflict with what we already have".
Must hold: with the queue switch off (the default) and no show running, both rooms, the panel, the hosted edition and the OBS
bridge behave as on main. Intended exceptions: the panel shows why a timed event can't start, a guest search, audience reaction
buttons, the cat, and fixes to seats and visits.

Look at: shared/three-aud-life.js (most changed: spawn, onMessage, removeWalker, stepDuty, moveSeat, reeduMove, applySnapshot,
roomChange, resetHall, the cataclysm), shared/room.js, standby-server.js, cinema-3d.html, control.html, shared/cinema.js,
concepts/cinema-mods/, package/, web/. Not the art, not the insides of special-events/.
Find: behavior of ours that is lost or changed, races around Stop / Reset / the cataclysm during a show, guests stuck or lost,
seats taken twice, the queue switch while screens are open, anything that breaks in the hosted edition or the zip.
Limits: read only, no edits except the report, no servers, no browsers, no GPU, no commits, under 30 minutes. Stop at a clean
point at 90% weekly usage.
Deliver: roxy3d/NOTES-155-nuddel-code-review.md: findings most severe first, each with file and line, what goes wrong and when,
expected behavior, and how sure you are. Then what was checked and is fine. End with a STATUS line.
