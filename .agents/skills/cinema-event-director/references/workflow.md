# Choose the smallest useful Cinema check

## Find the right copy

Follow the project's instructions and any local operator guide first. Use the selected checkout's `cinema-tools/AGENTS.md` and `cinema-tools/README.md`. A local workspace may designate a matching external harness instead. Confirm the revision, staged edits and available media. Preserve unfinished work, including edits that exist only in a snapshot. Keep the live server, operator settings and OBS untouched. During a screening stay with planning and documentation.

For a plan, name the check that would settle the open question and stop. For runtime work use **First run** in the tools guide. Confirm the checkout, Git LFS objects, dependencies and workspace. Run from the chosen tools directory.

```powershell
python cinema.py status --json
python cinema.py sandbox list
```

Use `next` for a room or existing show. Choose `next-sdk` for a new starter. Stage a fresh copy only if needed and safe. Staging replaces the active snapshot. Preflight the selected target, record its revision and build ID, and run the guide's doctor checks for setup. Respect busy ports and isolation failures. Capture the baseline before editing when possible.

## Work on one candidate

Read `special-events/README.md`, `docs/lab-event-lifecycle.md` and the target event notes. The current event registry, template and shared manager govern manual special events. Keep the shared player in charge of preparation and playback. Prepare privately, attach on begin, guard asynchronous work against cancellation, restore borrowed state on close and release only owned resources on disposal.

For a **new** show, follow **Try a new show**. Example for an unused ID in a fresh workspace, with setup complete and no work to preserve.

```powershell
python cinema.py stage --target next-sdk
python cinema.py sandbox preflight --target next-sdk
python cinema.py create-event firefly-aisle
```

Review the preview before running `python cinema.py create-event firefly-aisle --write`. Read the generated README and inspect the event, metadata, cover, tests, registry and panel edits. Implement the actual scene and extend the tests. For an **existing** show, work on its existing files and rehearse the matching candidate on `next`. Never regenerate an existing ID. Keep a newly generated show on its SDK snapshot until transfer. Preflight again after edits. Restaging from unchanged source would lose the candidate from the active snapshot.

| Need | Use in the tools guide | Inspect |
| --- | --- | --- |
| Shared geometry, lighting or layout | **Check a room change** | Matched baseline and candidate views with the same fixture |
| Event-only set, cast or camera | **Rehearse and review** | Actual event view and cast. Match layout, guest count and seed, then verify who appeared. |
| Opening or interrupted transition | **Choose a check** | Quick scenario with Stop before the end, plus focused tests. A short run leaves later beats untested. |
| Timing or sound | **Record with music** and `music-sync/README.md` | File identity, observed cues and audible mix separately. See [sound](sound.md). |
| Replay, return or pacing | **If a demo has a warning** and [review](review.md) | Individual attempts, recording, diagnostic gaps and cleanup |

## Verify the final candidate

Run `node --test event-lifecycle.test.mjs` and the show's own tests from the matching snapshot root. Check idle startup and restored selections, deliberate preload, cancellation during preparation, expiry, unload, cold Run, Stop during the action, two complete plays and the intended return. Distinguish unit coverage from browser observations. Check relevant cast extremes and failure recovery. See the lifecycle guide for the full checklist.

For the silent example, run from the tools directory. Replace `BUILD_ID` with the latest preflight ID. The first command checks an early Stop. The second exercises Stop and two full plays, recording the last one.

```powershell
python cinema.py rehearse firefly-aisle --target next-sdk --scenario quick --stop-at 3 --no-fx --expect-build BUILD_ID
python cinema.py rehearse firefly-aisle --target next-sdk --quality quick --no-fx --record --repeat 2 --expect-build BUILD_ID
```

Quick quality changes resolution. A recording excerpt still needs the show to reach that moment. For shows with sound, enable the intended effects and music, then listen. A silent run can establish only the visual and lifecycle behavior it exercised. Check build identity and actual results before reporting success.

## Share work safely

One person or agent can use this workflow. If parallel work is requested, give each event its own checkout, chat and separate Lab workspace. See **Working with multiple agents**. Agree who owns the registry, panel and other shared files. Work independently on scene code, unit tests and saved evidence. Coordinate staging, generation and browser runs one at a time per shared PC. There is no automatic queue.

Hand off the approved direction, revision, candidate location, evidence and next decision. Transfer only authorized source, tests, assets cleared for sharing and required registration changes. Recheck the combined build. Keep private media, local paths, manifests, snapshots and recordings outside Git.
