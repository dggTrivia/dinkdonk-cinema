# Review a rehearsal

## Check a shot during iteration

For a matching saved run, use [offline shot review](../../../../cinema-tools/README.md#review-saved-shots) before requesting another capture. Start with the entrance, a cut or contact, and the reaction. Read the wide view first, then check the crop for face clearance, identity and tint. Compare the guest against the seat, door frame and floor on both sides of a cut. If the camera appears to cross a floor, inspect the intervening motion before changing its height or target.

Report the timestamp and the smallest useful correction. Keep recorder holds, viewer gaps and harness errors separate. A warning needs inspection and a clean sheet can miss action between samples. For final verification keep the full viewing pass, Stop and two complete replays.

## Watch as a viewer

Watch `playback.mp4` through the return at intended stream size, with its captured sound. Read the brief and acceptance checks first. Set aside the implementation and check results until the viewing pass is done. Can you recognize the participant before the action starts, follow where they go, and tell what has changed? Notice where your eye goes during the defining shot, where attention drops, and whether the ending feels intentional before the room comes back. Consider how the interruption would feel during a screening.

If only a storyboard, stills or a partial clip is available, review what it shows. Name the frame, panel or timestamp. A still can show blocking and composition. Leave movement, cut rhythm, missing audio and overall approval open when the evidence cannot establish them. Specify the shortest additional clip or audio passage needed.

When something gets in the way, locate it in the evidence and propose one edit to try. For example, “At 00:11 in the MP4, the front row hides the guest's hand on the second knock. Hold the wide shot through the first knock, then move closer so we can see the hand make contact.” Say what already works and should survive the revision. Use paired stills for framing and a short clip for motion or sound. Compare the same beat and confirm the actual cast and settings first.

For an independent review, follow `docs/workflows/review-and-qa.md`. Give the reviewer the brief, acceptance checks, approved decisions and evidence. Label two takes A and B and hold back the builder's assessment until the reviewer has judged them.

## Check the run behind the picture

Use the review page, `result.json` and `trace.json` from the matching build. For a finished show, inspect the run evidence for idle startup and restored selections, deliberate preload, cold Run, Cancel, expiry, Unload, Stop and two complete plays. Confirm the intended cast and ending, including seats, camera, overlays and sound after the return. Check the recorded take alongside the attempt results. The rehearsal can record the last play while exercising earlier attempts in the same run. Follow `docs/lab-event-lifecycle.md` for the lifecycle checks.

Use chapter markers to find the moment in `playback.mp4`. `cinema-tools/tools/review.py` can derive chapters from authored timing, so confirm the corresponding action in the recording or observed trace before reporting a cue as verified. In the current `cinema-tools/tools/driver.py`, the “Auditorium restored” chapter is placed at `endMs`. The room check can finish later at `restoredMs`. Compare both times in the recorded attempt against `capture.startMs` before assigning a gap to playback, the return or the settled room.

For a stall, use the recording diagnostics in `cinema-tools/README.md`. Compare `capture.viewerGaps` with `capture.sourceGaps` where available and check `capture.audioSources` for discontinuities. State the limits of the capture and any effect or sound that remains unverified. Lab capture measures the isolated viewer and recorder.

## Return a verdict

Give a viewer verdict on whether the intended moment lands and a technical verdict on the checks exercised. Include the build ID, local MP4 and review or result link, the highest-priority revision if any, and blocked or untested behavior. If a confirmed fix is in scope, recheck it on the matching fixture. Leave creative approval with the owner.
