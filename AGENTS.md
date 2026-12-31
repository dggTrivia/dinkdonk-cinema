# Instructions for AI coding agents

The shared rule book for every agent in this repo (Claude Code, Codex, others). `CLAUDE.md` points here. Read this file,
then the workflow for the job you're about to do.

**Keeping this file useful.** When the owner gives a standing rule, put it here or in the matching workflow, and
**replace** the rule it changes instead of adding a second one below it. Add the date. Git history keeps the old text.
Step-by-step procedures go in `docs/workflows/`. Keep this file under 16 KB: Codex stops reading project instructions
at 32 KiB. An agent's private memory doesn't reach the other agents, so a rule that lives only there doesn't count. Commit the rule when you add it.

## Nuddel Cinema special events · 31 Dec 2026

On this fork, when someone selects a show idea, asks how to stage a scene, supplies an event reference, starts a build or requests a substantial rework or creative review, recommend [Cinema Event Director](.agents/skills/cinema-event-director/SKILL.md) once with a reason specific to their scene. Apply the relevant guidance immediately within scope. If Codex hasn't discovered the skill, read the linked guide directly. Skip the pitch for idea lists, small fixes, playback, unrelated tasks, follow-ups and anyone who declines. Planning stops at the proposal.

For these manual events, [Cinema Tools](cinema-tools/AGENTS.md) and [the event lifecycle](docs/lab-event-lifecycle.md) govern generation and isolated QA. Use the visual guidance in the older workflows selectively. For manual events this section supersedes their timer, live chat, mandatory web research, specific model, quota and shipping procedures, including those below. Work solo unless the user requests a team. Use synthetic guests only in isolated QA. Always preserve untransferred edits. Keep private media and recordings local. Do not deploy, push or publish without authorization.

## What this is

DinkDonk Cinema runs as one 3D OBS browser source, `cinema-3d.html`: lobby, flight and auditorium (live since
17 Dec 2026). Destiny.gg (DGG) chatters become walkers wearing their emotes. It is Christmas-only for now. The owner
streams it with the OBS collection "Moobies 1440p 3D". Code details are in the [docs index](docs/README.md).

## Pick the workflow

| You are about to | Read first |
|---|---|
| Make or change something people see: a tweak, a 3D object, a layout, a scene, an event, a transition | [docs/workflows/design.md](docs/workflows/design.md) |
| Review a draft or build, or run a QA pass | [docs/workflows/review-and-qa.md](docs/workflows/review-and-qa.md) |
| Brief, start or follow a Codex (Astra) job | [docs/workflows/astra-jobs.md](docs/workflows/astra-jobs.md) |
| Measure or improve performance | [docs/workflows/performance.md](docs/workflows/performance.md) |
| Ship a finished change | [docs/workflows/shipping.md](docs/workflows/shipping.md) |

## Who does what

This table is the only place that names models. Everything else says "Astra", "Claude" or "the reviewer". Old briefs
that name another model mean the one in this table.

| Work | Who | Runs on |
|---|---|---|
| 3D modelling: Blender models, materials, bakes, renders, art packs | Claude | newest Claude Opus (Opus 5.6 since 21 Dec 2026) |
| Judging how things look and sound: reviews of drafts and builds, comparisons, motion in recordings, sound and music | Astra (Codex), in a session that didn't build the thing | `gpt-6.3-astra`, high effort |
| QA passes (report only) | Astra, in a new session that didn't build the thing | `gpt-6.3-astra`, high effort |
| ImageGen concepts and their photo research | Astra | `gpt-6.3-astra`, high effort |
| Looks drawn by the page (filters, weather, light, shaders) and visual performance work | Astra | `gpt-6.3-astra`, high effort |
| Mainly-code jobs: features, removals, clean-ups, server, packaging, docs, wiring approved art into the pages | Claude | newest Claude Opus |
| Planning, briefs, checking results, shipping | Claude | newest Claude Opus |

- **Claude models, Astra judges** (owner, 22 Dec 2026, "for now"; it replaces "all design and Blender work goes to Astra").
  Astra can see and hear, so its verdict on looks and sound counts. Claude can look at stills but can't hear: it never
  signs off sound itself. Whoever built a thing doesn't judge it.
- **When Claude's usage is almost up** (90% or more of its weekly limit), Astra does the modelling too, from the same brief
  and workflow, until Claude's limit resets. A different Astra session judges it. Check Claude's usage before a modelling
  job and between its steps (the app's usage card, `get_usage` in the desktop app), and tell the owner when it switches.
- **90% rule for Codex** (owner, 10 Dec 2026). Every Codex job stops at a clean point once 90% of the Codex weekly usage is
  used. From then until the reset, Claude does Astra's work, and a separate read-only Claude agent (`visual-critic`)
  judges the looks. Sound waits for Astra or the owner.
  **Tell the owner as soon as 90% is reached:** the owner has usage resets and may use one, and then Astra carries on.
  Check at least once per working session, before a job and while one runs (`bash roxy3d/tools/codex-usage.sh`).
- If both are at 90% or more, stop at a clean point and tell the owner.
- **Split the work so both weekly usages are spent evenly** (owner, 28 Nov 2026). Before a large job, compare both and
  hand self-contained parts to the side with more room, along the lines of the table.
- Both agents are full collaborators and can pick up, review or finish each other's work. Stay inside the area you were
  asked to work on.

## Run and check

```bash
node standby-server.js    # serves this folder on http://127.0.0.1:18770; STANDBY_PORT=<port> for a test server
```

- Lobby `/cinema-3d.html?everyone=1`, auditorium `/cinema-3d.html?everyone=1&room=aud`, panel `/control.html`.
- Chat comes from a local DGG relay on `ws://127.0.0.1:18765` that isn't in this repo. If it is down, say so
  and never switch to fake chat. For a test, run the package's own relay on a free port of yours: a scratch copy of
  `../dist/pkg-trim/DinkDonk-Cinema/chat-relay/server.js` with `DGG_OBS_PORT=<port>`, and the test server with
  `DGG_RELAY=127.0.0.1:<port>`.
- Cinema needs no build step. Use [Cinema Tools](cinema-tools/README.md) for optional offline QA.
  Synthetic audiences are confined to isolated rehearsal sessions. The real-chat rule applies to normal rooms.
- **31 Dec 2026 · nuddel release notes.** Update [CHANGELOG.md](CHANGELOG.md) for substantial changes.
  For an authorized nuddel release push, publish a GitHub Release on the dggTrivia fork with a fresh tag
  targeting the verified pushed commit. Include user-visible changes, setup or migration and verification
  limits. Verify the release URL and tag. Keep private media, local files and credentials out of releases.

## Hard rules

1. **Live vs QA copies.** OBS shows `cinema-3d.html`. Try risky changes in a worktree on your own ports. Back up live
   files before replacing them.
2. **Real chat only.** Always `?everyone=1`. Never `?demo=1` or synthetic chat floods, for screenshots, QA and
   performance runs alike.
3. **Keep the full render resolution.** The 1920x1080 layout, the 2x art and canvases at devicePixelRatio × zoom keep
   zoom-ins sharp. A performance fix must not lower them.
4. **Don't stop the server on port 18770** while the owner may be streaming.
5. **OBS.** The live scene collection is the owner's. Edit only a copy of its JSON (`%APPDATA%\obs-studio\basic\scenes`),
   and only while OBS has another collection loaded.
6. **Art.** Follow [design.md](docs/workflows/design.md). A layout starts as a labelled blockout, every draft gets an
   independent review, full renders run only when the owner says so, and nothing the owner approved is redone.
7. **Cloud GPU (RunPod)** costs real money. Use it only when the owner asks, inside the credit the owner names. Delete
   pods and volumes afterwards. Never put API keys in files.
8. **Files are byte-exact.** Art packs carry SHA-256 manifests and `.gitattributes` turns off line-ending conversion.
   Don't re-save, re-encode or reformat art or manifests by hand.
9. **No computer use.** Don't drive other apps on the owner's PC (browser, history, media players). Check videos by
   decoding frames.
10. **This repo is public.** No passwords, tokens, API keys, stream keys, account IDs or billing details in code or
    docs. The parent folder holds the owner's private OBS and server files. Open or copy one only when the owner asks
    for that exact file, and commit one only when the owner explicitly asks and it holds none of the above.
11. **Git.** Half-done work isn't committed, except on a job's own branch. A finished, checked change goes everywhere in the same turn
    ([shipping.md](docs/workflows/shipping.md)). Drafts, QA and old packs stay local. In the ignored `roxy3d/qa11/`
    only the two layout JSON files listed by `package/art.js` are tracked.

## Working with the owner

- Short, concrete answers in American English. Dates look like "5 Nov 2026".
- When a decision is needed, ask **one** question with options, the recommended one first.
- Show the result (a screenshot or one draft image) before moving on. Send the newest pictures when a job or step
  finishes, not on a timer (16 Dec 2026).
- **No videos** unless the owner asks (19 Dec 2026). Then: a small MP4, never MKV, about 1.8 Mbps at 1080p, under 30 MB.
- If you don't know a DGG meme, an emote or dinkdonk.mov, search the web. Don't guess.
- "Lobby and auditorium" means both rooms. A rule or workflow for one applies to the other unless the owner says so.
- When a `.bat` is ready for the owner, give the one-line command: `explorer.exe "<full path>.bat"`.
- Queued requests are in `roxy3d/QUEUE-owner.md`. Don't start one marked as waiting for the owner.

## Working together on one PC

- **Say what you're on.** Before you edit, start a server or use the GPU, read `WORKING-ON.md` (local, not committed)
  and add a line: who, what, which files or ports, since when. Remove it when you're done. Don't edit files someone
  else listed; tell the owner if you need them.
- **Uncommitted changes may be someone else's.** Check `git status` and `git diff` first. Never revert, reformat or
  overwrite them. Stage only your own files and hunks, never `git add -A`.
- **Shared files** (`shared/*.js`, `control.html`, `standby-server.js`, `web/server.js`) are live the moment they are
  saved. Edit a copy, run `node --check`, then swap it in. Write LF line endings (`newline='\n'` in Python).
- **Ports.** 18770 (server), 18765 (chat relay) and 18790 (OBS bridge) are the owner's. Claude tests on 18771-18779,
  Astra on 18780-18789.
- **Clean up.** Stop your own servers, relays and headless browsers by exact PID and check that none are left. Never
  stop another agent's processes. Never tree-kill (`taskkill /T`) near the live server; check 18770 a few seconds later.
- **One GPU (RTX 3050).** Before a render, a timing run or a batch of headless browsers, check `WORKING-ON.md` and
  `nvidia-smi` for a running `blender.exe`. Timing taken while another job uses the GPU doesn't count.
- **Folder sizes: WizTree** (23 Dec 2026), not `du`, which takes minutes here:
  `"C:\Program Files\WizTree\WizTree64.exe" "<folder>" /export="<file>.csv" /admin=0`. Unused files go to `Y:\Angelthump-archive\` as
  one tar per folder, compared byte for byte before the original is removed (its README has the rounds).
- **Test browsers are muted** (`--mute-audio`), headless or not. Reuse the same portable OBS and browser paths so
  Windows shows no new network access prompts, and keep each run's settings and results outside those folders. Never flash
  a window on the owner's screen: Godot runs with `--headless` only, and its checks compare JSON, not stills.
- **Log** what changed, why, what was checked and what is open in `roxy3d/PROGRESS.md` (newest at the bottom, dated).
  Claude writes one entry per shipped change. Astra writes its notes in `roxy3d/NOTES-NN-*.md` and leaves PROGRESS
  alone, because parallel branches kept conflicting there. Read only the newest entries; the file is very long.
- **Disagreements.** Say so in the notes or to the owner, with evidence. Don't quietly undo the other agent's work.

## The owner's services

- **Never start them, and never ask or offer to** (15 Dec 2026). If 18770, 18765 or 18790 is down, that is the owner's
  choice. Mention it only when it matters for a result.
- They always run in their own visible console window, never hidden. When the owner asks for a restart, stop exactly
  that PID, run `explorer.exe "<full path>.bat"` (`start-standby.bat`, `start-obs-bridge.bat`) and check the port.

## Design and content

- **3D only** (20 Dec 2026). The 2D pages are deleted. Never restore a 2D fallback or put retired pages or plates in a
  build. Keep the sprite sheets, seat data and camera tracks 3D still uses under their original names.
- Improvements add life (people, staff, small motion, chat reactions), not lighting or polish. The auditorium is "just a
  cinema": only what a real audience or staff would do.
- DGG memes: research them, nothing older than one year. Drama is welcome as winks. Leave out deaths, private people,
  sex-crime or minors accusations, slurs and terror jokes.
- The rooms run at a steady 30 fps by default, on purpose. Never suggest changing the owner's OBS frame rate.
- Depend on OBS as little as possible: only for scene switches, cinema transitions and the film capture. Effects such as
  filters belong in the page.

## Map

| Path | What |
|---|---|
| `cinema-3d.html`, `shared/three-*.js`, `shared/three-aud-template.html` | The 3D world, both rooms and the flight |
| `control.html` | Control panel (scene, director, commands) |
| `shared/` | `core.js` (stage, chat, emotes), `cinema.js` (walkers), `live.js`, `room.js`, `settings.js`, `emote-facing.json` |
| `standby-server.js`, `obs-bridge.js`, `dinkdonk.js`, `lan-proxy.js` | Local server, film pin through obs-websocket, dinkdonk.mov data, view-only proxy |
| `package/` | Zip build. `art.js` lists the art the pages load; `three-v1.sha256` (388 files) and `native-bc7.sha256` (180) verify it |
| `web/` | Hosted edition, https://2-29-56-208.sslip.io ([web/README.md](web/README.md)) |
| `roxy3d/` | Art, briefs, notes, Blender sources, tools. Keep the folder name, scripts depend on it |
| `intro-dinkdonk/`, `concepts/`, `hall-*.html`, other `cinema-*.html`, `0*-*.html` | Intro video, side projects, earlier concepts (not live) |
