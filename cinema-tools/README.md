# Cinema Tools for nuddel

Use these optional Windows tools to [inspect a room](#check-a-room-change), [rehearse an event](#rehearse-and-review) or [create a show](#try-a-new-show). For dashboard music checks alone, use [Music Sync](../music-sync/README.md).

**The Lab is your workspace.** The `next` folder holds a snapshot for room changes and existing shows. The generator writes new shows to a separate snapshot called `next-sdk`. Neither updates the original checkout automatically.

**Planning an event?** Start with [Cinema Event Director](../.agents/skills/cinema-event-director/SKILL.md) or the [example pitch](../README.md#from-an-idea-to-a-finished-event). You can plan without installing the tools. The steps below cover building and testing.

## First run

Use a Git checkout with Git LFS objects downloaded, Windows with Microsoft Edge and WebGL2, Python 3.11 or 3.12, Node.js 24+, FFmpeg and ffprobe on PATH. Allow disk space for additional copies of Cinema and recordings. Run these PowerShell commands from `cinema-tools`. The virtual environment lives outside the checkout.

```powershell
py -3.12 -m venv ..\..\cinema-lab-venv
& ..\..\cinema-lab-venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python cinema.py sandbox list
python cinema.py stage --target next
python cinema.py sandbox preflight --target next
python cinema.py doctor
python cinema.py sandbox run room-tour --quality quick
```

The default workspace is a sibling named `<checkout>-lab`. Set `CINEMA_TOOLS_HOME` to a dedicated directory outside the checkout before staging to change it. Keep that directory private. Snapshots can include unpublished edits, untracked project files and locally installed media. Staging creates a fresh copy from the current checkout and retains the former snapshot. Save any edits you want to keep before restaging. Inspect old snapshots before removing them.

Run one browser job at a time away from live shows. Use `python cinema.py status --json` to check active sessions. QA uses loopback ports 18891 and 18892, local fixtures and a separate browser session. Leave busy ports alone. If preflight rejects a changed server, review the isolation adapter and server changes before adding a supported hash. Never point tests at OBS or your live room.

## Check a room change

Use `sandbox` to check the room without playing a show. The first-run tour above gives you a baseline. For a specific prop, use the object name from the model or try the default lobby object.

```powershell
python cinema.py sandbox inspect lobby --target next
```

To compare a change, note the baseline run ID from its `result.json`. Edit your development checkout, preserve any independent Lab edits, then stage and preflight `next` again. Replace `BEFORE_ID` and `AFTER_ID` below with the run IDs from the same scenario.

```powershell
python cinema.py sandbox repeat BEFORE_ID --current
# Get AFTER_ID from the new run, then compare the saved views.
python cinema.py sandbox compare BEFORE_ID AFTER_ID
```

Open the printed `index.html` to review the paired frames. The comparison takes sandbox run IDs. For an event camera change, repeat the rehearsal with the same guest count and seed and compare the recordings.

## Rehearse and review

### Review saved shots

From `cinema-tools`, replace the example run ID and times with your own. Use seconds from the recording, including preroll. This reads existing evidence without launching Cinema.

```powershell
python tools/triage.py r20270101-120000-abcde --shot entrance=5.2 --shot reaction=12.4 --focus .55 .65 .35
```

Choose up to four moments. The example centers a detail crop at 55% across and 65% down, covering 35% of each dimension. Open `pairs.jpg` beside the printed `findings.json` in the Lab evidence folder. Compare the wide view and detail 100 ms either side of each moment. When available, the sheet also covers the largest recorder and viewer gaps and the return marker. Matching inputs and image hash allow reuse.

A bottom-edge warning can come from scenery. A dark or sustained crop can escape detection. Inspect the image before changing a shot. Exit 1 flags an incomplete run, a harness error or a saved check that did not pass. Exit 0 cannot establish visual quality or cue timing. Missing channels stay unknown. Keep reports local because they can contain paths and cast data.

### Choose a check

For event logic, run the generated event's own tests and `node --test event-lifecycle.test.mjs` from the matching snapshot root. For a startup or Stop change, try this from `cinema-tools` after staging `next`.

```powershell
python cinema.py rehearse kiss --target next --scenario quick --stop-at 3 --no-fx
```

This requests Stop three seconds into playback and checks cleanup. Browser startup still takes time. The quick scenario skips full plays and recording. For a short show, choose a Stop time before it ends.

To check replay and review the last play at 720p, run the following.

```powershell
python cinema.py rehearse kiss --target next --quality quick --record --repeat 2 --no-fx
```

Here `--quality quick` sets the recording resolution. The default rehearsal still tests Stop, preload and both full plays. These examples leave music and effects off.

### Record with music

```powershell
python cinema.py rehearse kiss --music --record --repeat 2
```

Restore your own files with Music Sync **before staging** this example. If you use a full private media manifest, all its pinned files must match. A public checkout can exercise visuals with substitutes. Missing music and silent substitutes cannot verify sync. The browser is muted during QA. Open the saved MP4 to hear captured sound.

Look under the workspace's `evidence` directory for the run's `result.json`, review page, storyboard and recording. Check the build ID, Stop, replay, return to the room, audio and frame gaps separately. A capture warning can reflect recorder load. It does not measure OBS. For an intentionally silent starter use `--no-fx` and leave audio unverified. For music alone on Kiss Cam, use `--music --no-fx`. Music still requires the audio checks to pass. Use `--expect-build` with the preflight ID to catch changes between checks.

### If a demo has a warning

A playable MP4 can still fail automated checks. Open `result.json` and inspect `capture.audioSources` for missing samples and overlaps, and `capture.sourceGaps` for long frames. The recorder preserves timing by filling missing samples with silence and trimming overlap in the preview. It reports the original discontinuity as a failure. Keep that run for diagnosis and retry with other GPU jobs stopped. A clean run verifies only that capture.

## Try a new show

The **Event SDK (software development kit)** gives each show the same starting structure. The generator works in the Lab’s `next-sdk` copy. It registers the event with the player and adds it to the control panel there. You can run the silent starter right away, then replace its placeholder action with your own scene.

For example, the commands below create `special-events/parcel/` in that copy. Use a fresh ID for a new show. To change an existing one, edit its files directly.

```powershell
python cinema.py stage --target next-sdk
python cinema.py create-event parcel
python cinema.py create-event parcel --write
python cinema.py rehearse parcel --target next-sdk --quality quick --no-fx --record --repeat 2
```

The first generator command previews changes. The second writes them. Open the generated folder to see what you can change.

| File | What to do with it |
| --- | --- |
| `event.js` | Build the action here. Clean up any props, camera changes and audio when the show ends or someone presses Stop. |
| `metadata.json` | Review the starter details describing the show. |
| `cover.webp` | Replace the placeholder with a cover for your show. |
| `event.test.mjs` | Add checks for the behavior you implement. |
| `README.md` | Follow the generated notes to test the event and its playback lifecycle. |

The second half of the job is the scene itself. For *Paper Planes*, for example, you still need to build the plane, animate its flight and restore the camera if it stops halfway through. Rehearse the edited version before approval. Transfer approved source, tests, shareable assets, registry and control panel changes back to your development branch. Check the files individually and keep private media and recordings local. See the [event guide](../special-events/README.md).

## Working with multiple agents

<img src="../docs/images/cinema-parallel.svg" alt="Example schedule for three shows. Code and tests run in parallel. Rehearsals take turns while reviewers watch earlier recordings." width="100%">

This is a schedule you or a coordinating agent can follow. While Show B runs, a reviewer can watch Show A’s saved MP4. The dotted lines show a finished draft waiting for the shared PC.

Use one development checkout per event. Each checkout needs a distinct path and its own Lab directory. The default sibling directory works when the checkouts have different names. If you set `CINEMA_TOOLS_HOME`, use a different directory for each checkout. Keep these directories outside Git.

1. **Prepare each workspace in turn.** Start from the same revision. Preserve existing edits before staging. Use `next` for an existing show or `next-sdk` for a new one. Preview generation before writing.
2. **Split independent tasks.** Agents can edit separate scenes, run their own event unit tests and inspect saved reports at the same time. Keep each report with its build ID. Never restage a workspace another agent is editing.
3. **Share the test PC.** Coordinate staging, generation, browser tests and recording one job at a time. Separate workspaces have separate locks but share the same QA ports and GPU. The tools do not automatically queue work across checkouts.
4. **Combine reviewed changes.** Have one person or agent reconcile the shared registry and control panel. Preflight the combined build and rehearse each changed show again before approval.

## Developer checks

Run after staging `next`. Leave both QA ports free during the suite.

```powershell
python -m unittest discover -s tools -p "test_*.py"
node tools/test-crowd.cjs
python tools/music_sync.py --help
python tools/check_cues.py --help
```

The advanced music checks use the [shared rules](../music-sync/) and support a full private manifest. Review the selected checkout before using restore or status-writing options. For ordinary song setup use the root Music Sync launcher. See [agent instructions](AGENTS.md) for the review workflow.
