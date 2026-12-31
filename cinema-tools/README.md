# Cinema Tools for nuddel

Optional Windows tools for testing a room, rehearsing a show and reviewing an MP4. Normal Cinema startup needs none of these dependencies. For just the music folder and dashboard status, use [Music Sync](../music-sync/README.md).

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

Use one job at a time away from live shows. QA uses loopback ports 18891 and 18892, local fixtures and a separate browser session. Leave busy ports alone. If preflight rejects a changed server, review the isolation adapter and server changes before adding a supported hash. Never point tests at OBS or your live room.

## Rehearse and review

```powershell
python cinema.py rehearse kiss --scenario quick --no-fx
python cinema.py rehearse kiss --music --record --repeat 2
python cinema.py status --json
```

The music example requires the corresponding local media. Restore your files with Music Sync **before staging**. If you use a full private media manifest, all its pinned files must match. A public checkout can exercise visuals with substitutes. Missing music and silent substitutes cannot verify sync. The browser is muted during QA. Open the saved MP4 to hear captured sound.

Look under the workspace's `evidence` directory for the run's `result.json`, review page, storyboard and recording. Check the build ID, Stop, replay, return to the room, audio and frame gaps separately. A capture warning can reflect recorder load. It does not measure OBS. For an intentionally silent starter use `--no-fx` and leave audio unverified. For music alone on Kiss Cam, use `--music --no-fx`. Music still requires the audio checks to pass. Use `--expect-build` with the preflight ID to catch changes between checks.

### If a demo has a warning

A playable MP4 can still fail automated checks. Open `result.json` and inspect `capture.audioSources` for missing samples and overlaps, and `capture.sourceGaps` for long frames. The recorder preserves timing by filling missing samples with silence and trimming overlap in the preview. It reports the original discontinuity as a failure. Keep that run for diagnosis and retry with other GPU jobs stopped. A clean run verifies only that capture.

## Try a new show

```powershell
python cinema.py stage --target next-sdk
python cinema.py create-event parcel
python cinema.py create-event parcel --write
python cinema.py rehearse parcel --target next-sdk --quality quick --no-fx --record --repeat 2
```

The first generator command previews the files. The second writes a silent starter and neutral cover in the isolated SDK snapshot. Review changes there. Transfer only approved source files and registry edits back to a development branch manually. See the [event guide](../special-events/README.md).

## Working with multiple agents

Use one development checkout per event. Each checkout needs a distinct path and its own Lab directory. The default sibling directory works when the checkouts have different names. If you set `CINEMA_TOOLS_HOME`, use a different directory for each checkout. Keep these directories outside Git.

1. **Prepare each workspace in turn.** Start from the same revision. Preserve existing edits before staging. Use `next` for an existing show or `next-sdk` for a new one. Preview generation before writing.
2. **Split independent tasks.** Agents can edit separate scenes, run their own event unit tests and inspect saved reports at the same time. Keep each report with its build ID. Never restage a workspace another agent is editing.
3. **Share the test PC.** Coordinate staging, generation, browser tests and recording one job at a time. Separate workspaces have separate locks but share the same QA ports and GPU. The tools do not automatically queue work across checkouts.
4. **Combine reviewed changes.** Have one person or agent reconcile the shared registry and control panel. Preflight the combined build and rehearse each changed show again before approval.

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

Here `--quality quick` sets the recording resolution. The default rehearsal still tests Stop, preload and both full plays. These examples leave music and effects off. Restore private media before staging and use `--music` in place of `--no-fx` for a soundtrack review.

## Developer checks

Run after staging `next`. Leave both QA ports free during the suite.

```powershell
python -m unittest discover -s tools -p "test_*.py"
node tools/test-crowd.cjs
python tools/music_sync.py --help
python tools/check_cues.py --help
```

The advanced music checks use the [shared rules](../music-sync/) and support a full private manifest. Review the selected checkout before using restore or status-writing options. For ordinary song setup use the root Music Sync launcher. See [agent instructions](AGENTS.md) for the review workflow.
