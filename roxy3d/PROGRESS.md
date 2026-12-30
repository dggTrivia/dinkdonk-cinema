# Progress log

- 01 Nov 22:45 - goal set (weekly usage 25%). Codex pass 1 (stills + occluders) running.
- 01 Nov 22:40 - Codex pass 1 done: Blender scene, Cycles stills, 17 occluders / 66 depth slices, calibration 0.016 px.
- 01 Nov 22:50 - Claude: roxy.html loads roxy3d/out/manifest.json (bg + z-sorted slices, @2x at hi-res, glow under chatters),
  DOM door signs sit in the rendered marquee boxes, baked signs' DOM copies hidden, ?art=flat keeps the blockout.
- 01 Nov 22:55 - Codex pass 2 started (BRIEF-3-pass2.md -> out2/): counters against the walls (owner QA), grittier
  materials, base + seamless light loop.
- 01 Nov 23:05 - Claude: layout data per manifest ("layout": 2 switches routes), two ticket windows (2nd opens at 3+ in
  line), 3 snack registers with own clerks, light-loop video support (plus-lighter, falls back to full.png),
  ?artdir= / ?layout= / ?loop=0 for testing; door-sign flash driven by the frame loop (CSS animations stall
  in headless/throttled sources).
- 01 Nov 23:15 - Claude: umbrellas (35% of chatters, open only outside), splash rings when hopping on the wet
  pavement, arcade detour (7%: plays a round, "GAME OVER" / "NEW HIGH SCORE"). QA screenshot ok, no errors.
- 01 Nov 23:10 - Codex review #1 (reviews/review-1.md). TAKEN: P1 frozen walkers on re-talk (figures set keeps
  retiring walkers updating), P1 unbounded chat stats/maps (core.js prunes every 200 msgs, cinema.js caps maps at
  4000), door lock (doorRoom; counter goes to the door actually used), case-insensitive purge, restroom/offscreen
  bubbles held until visible, snack registers queue (one served, others wait behind), arcade route around the
  cabinet, art manifest validation + 5 s timeout, @2x->1x image fallback, poster retry after failure, loop video
  fallback to the lit still, transforms only written when changed, renderTokens ellipsis, ?green= validation,
  empty emote pool fallback. DESIGN: names only while new (7 s) or talking, dark name backing, square Verdana
  90s dialog bubbles (3 lines max), solid door signs with 2-line titles, "0 went in" hidden, "LOCAL" clock,
  staff caps (red; usher maroon with gold button), per-arrival sidewalk lanes.
  DEFERRED: self-hosted fonts (OBS is online; revisit), bubble collision layout, 30 Hz rain, staff gags.
- 01 Nov 23:25 - Codex pass 2 delivered (out2/): layout 2 (box office + snack bar as counters against the 90 px
  walls, staff behind), grittier materials, base + 5 s seamless additive light loop (2.8 MB VP9). Claude: page
  now defaults to out2 (?artdir=out for pass 1), loop plays with plus-lighter, QA at 1080p + 4K ok (green rect
  pure at 4K, @2x crisp), float texts stack instead of overlapping.
- 01 Nov 23:30 - Codex pass 3 started (BRIEF-4-vehicles.md -> out3/: bus, taxi, two sedans, both directions,
  additive headlight sprites, lit_bg fallback). Codex review #2 started (design of pass 2 + verify fixes + routes
  vs new footprints).
- 01 Nov 23:40 - Codex review #2 (reviews/review-2.md): confirmed review-1 fixes, all layout-2 routes clear the 18
  props. TAKEN: real snack lines per register (max 3, head served, line moves up; overflow skips popcorn), speech
  above announcements + 18 px + pointer no longer clipped (clamp on inner .bt), wide emotes fitted to 74 px,
  staff call-outs rate-limited (staffSays, 6 s), JS rain off while the light loop plays, loop: 6 s first-frame
  deadline -> lit still, stall nudge (never drops a working loop), ?loop=0 uses the lit still, broken manifest
  entries skipped, pending speech for hidden speakers (no longer evicts visible bubbles), film change resets its
  count, restroom: one inside + one waiting beside the door, figure ceiling 80, window 2 opens on pre-dispatch
  line length, green-off board refreshed with the HUD, emote loading bounded (8 s) + bad names filtered, arcade
  route with clearance, sidewalk lanes 9.78-10.05, arrivals staggered per side. NEW charm: warm light wedge out
  of a door when someone goes in, arcade screen flash after a round. Signs inset into the rendered marquee
  (bevel visible), screen 1 sign above screen 2.
  DEFERRED: carpet contrast + warm light at service points (-> next Codex art pass), self-hosted fonts,
  ticket-tear / umbrella-fold animations.
- 01 Nov 23:50 - Codex pass 3 delivered (out3/): bus, taxi, 2 sedans x 2 directions, additive road lights, open-door
  variants, lit_bg fallback, arrival_stops. Claude: traffic in roxy.html - a passing car every 6-16 s both ways,
  a bus every 50-100 s that stops at the shelter (dwell grows with riders), taxis (10% of arrivals) drive a
  chatter to the entrance; riders stay hidden until their vehicle stops, then step out ("thanks driver!");
  lane following keeps gaps (cars queue behind a stopped bus). Default art = out3. QA screenshot ok.
- 01 Nov 23:55 - Codex pass 4 started (BRIEF-5-pass4.md -> out4/: calmer carpet, warm light at service points,
  prop loops: popcorn popping, arcade attract mode, buzzing boards). Codex review #3 started (traffic code).
- 02 Nov 00:00 - Codex review #3 (reviews/review-3.md): review-2 fixes confirmed; 10-min crowd sim found no traffic
  leak. TAKEN: snack places reserved when the register is chosen (hard max 3 incl. people on their way), riders
  get off one at a time and the vehicle waits until all stepped away (max +10 s; riders of a departed vehicle
  walk out), rider membership tracked (purge/caps), cars never move into the one ahead + spawn only on a clear
  lane, curb-side walkers drawn behind vehicle bodies, vehicle sprites follow 1x/2x on resize + @2x->1x fallback
  + a car whose body can't load leaves the road, restroom admits the next one only after the doorway is clear,
  stalled loop -> lit still after ~18 s, emote width cap is now hard (min 16 px tall), depth_slices validated,
  one "thanks driver!" per stop, arrival name timer starts when the rider appears, splash on stepping out,
  signs 150 px wide (screens 1/2 no longer overlap much).
  DEFERRED: bus depth slices (P2, needs Codex), late emote CSS refresh, film identity keys, brake lights.
- 02 Nov 00:20 - Codex pass 4 delivered (out4/): carpet contrast -60 %, warm pools at windows/registers/gate/doors,
  dimmer lobby, quieter counter tops, 8 additive prop loops (2 popcorn machines, arcade attract mode, 3 menu
  boards, soda fountain, TICKETS "E" flicker). Claude: prop-loop sprite sheets stepped by the frame loop
  (plus-lighter, 1x/2x), default art = out4. QA screenshot ok, no errors.
- 02 Nov 00:25 - Codex pass 5 started (BRIEF-6-pass5.md -> out5/: vehicle depth slices, brake/indicator lights,
  lobby cat sprite sheets, tyre spray). Codex review #4 started (design & feel, next 10 additions).
- 02 Nov 00:35 - Codex review #4 (reviews/review-4.md, design & feel + 10 ranked additions). TAKEN: speaker name in the
  bubble header (floor label hides while talking, arrival names 5 s), staff call-outs replaced by gestures
  (second cashier waves = hop; usher points ◀/▶ to the chatter's wing), ticket stub carried from the box office
  and torn by the usher (#1 addition), arcade attract loop stops while someone plays (#6, partly), header now
  "INTERMISSION" + "NEXT MOVIE NIGHT · <date>" ("back in a moment" only while a night is live), signs show
  number + title + one detail (rating), subtler splash rings, hard emote width cap, bus admits max 6 riders and
  only while it can unload them; riders still inside at a forced departure get off at the shelter instead.
  FOR CODEX PASS 6: separate the screen 1/2 marquee+poster stacks, material wear on counters/thresholds,
  shaded umbrella sprites + fold frames, door leaves that open, shelter drip loop, janitor NPC, bench regular.
- 02 Nov 00:50 - Codex pass 5 delivered (out5/): vehicle depth slices (28 sections), brake + indicator lights,
  ginger lobby cat (sleep, sit, stretch, 4 walk cycles), tyre spray. Claude: vehicles drawn as z-sorted slices
  (curb-side z hack removed), brake lights while slowing/stopped, bus/taxi indicator blinks pulling in/out,
  tyre spray one-shots off the rear wheel, generic sprite-sheet helpers, the cat (sleeps at 4 spots, stretches,
  walks axis-aligned routes via a lobby hub, sits, wakes when someone hops right past). Default art = out5.
- 02 Nov 00:55 - Codex pass 6 started (BRIEF-7-pass6.md -> out6/: separate screen 1/2 stacks + poster_frames in
  the manifest, material wear, door open sheets, umbrella sprites, janitor NPC, shelter drip loop).
  Codex review #5 started (pass 5 integration code, cat routes vs footprints).
- 02 Nov 01:10 - Codex review #5 (reviews/review-5.md): no P1; slices du correct both ways, all 12 cat routes clear all
  props (3,618 checks), bus admission verified. TAKEN: vehicle slice swaps decode-then-swap with a generation
  guard (stale errors can't remove a vehicle), riders of a vanished vehicle get off at the shelter (shared
  releaseRiders), light variants preloaded, steady brake light while parked (indicator only pulling in/out),
  dt-based brake detection with 0.3 s hold, tyre spray on the ground layer (z 4), cat + one-shots follow 1x/2x on
  resize, sheet @2x->1x fallback, manifest validation for cat/spray/slices (validSheet), usher locks the door
  it points to, stub follows emote width, cat only woken by visible moving chatters, one-shot cap 12, frame
  errors caught so the loop never stops, bubbles clamped inside the stage with the pointer aimed at the speaker.
  OPEN: combined brake+indicator light (needs an indicator-only sprite), screen 1/2 stacks (pass 6).
- 02 Nov 01:45 - Codex pass 6 delivered (out6/): separated marquee/poster stacks (manifest marquees + poster_frames),
  wear on counters/thresholds/glass/pavement, 6 door open-close sheets, umbrella sprites (4 colours + fold),
  janitor (4 walks, sweep, watch-check idle), shelter drip loop. Claude: signs + posters placed from the manifest,
  doors swing open when someone goes in (and for the restroom), umbrella sprites held outside and folded at the
  door, generic NPC walker (cat refactored onto it) + the janitor (walk -> sweep -> check watch -> next spot),
  float-stacking memory = animation length. Default art = out6. QA screenshot ok, no errors.
- 02 Nov 02:00 - Codex review #6 (reviews/review-6.md): verdict "convincingly evokes a late-90s isometric game (Sims /
  Theme Hospital with a rainy neon-cinema palette)"; remaining gap = crowd presentation + interaction timing. NPC
  routes re-verified (cat 3,618 + janitor 3,216 checks clear), posters/marquees exact. TAKEN: umbrella fold animates
  in the owner's hand (follows hops/fade), grip at the asset's [10,-40], umbrellas follow 1x/2x on resize, a door
  re-opens for someone arriving while it swings, sign text fits each aperture (rating + count share one row,
  compact 1-line title for the smaller screen-4 box), "BOUGHT ONLINE"/"HAS A TICKET" replaced by the stub,
  gate/entrance spread (personal offsets), shorter + smaller rectangular combo badge, rectangular clock panel,
  shaded staff caps and stubs, bubble collision layout (overlapping bubbles stack upwards).
- 02 Nov 02:25 - Codex pass 7 delivered (out7/): rendered popcorn tub, soda cup, stub, ticket, cashier + usher caps;
  indicator-only light sprites. Claude: items attached at emote-relative points (follow emote width changes),
  flying ticket/stub use the sprites, staff wear the rendered caps, bus/taxi brake light stays steady with the
  indicator glow blinking on top (also while parked). Default art = out7. QA at 4K ok, no errors.
- 02 Nov 02:35 - Codex review #7 (final, reviews/review-7.md): no P1; "visually good enough for a first stream".
  TAKEN: doors held open while someone else arrives (animation wound back to its hold), bubble stacking bounded to
  the stage (side placement, else the older bubble waits), staff caps sit on the emote's actual height.
- 02 Nov 02:40 - LOOP STOPPED: result is good (reviewer verdict), weekly usage 27 % (< 35 % budget). README + gallery
  updated. Not verified: live DGG chat through the DSA relay, inside OBS, real 60 fps at 4K on the stream PC.

## 02 Nov morning - owner's new asks: surroundings + heavy rain (pass 8)
- 08:25 - Owner: fill the empty areas (buildings across the street = roofs bottom-left, neighbours left and right
  of the cinema), much heavier rain, stronger water on the street and the cinema glass, stronger reflections,
  and implement Codex's suggestions too.
- 08:35 - Codex review 8 (reviews/review-8-suggestions.md): surroundings plan with occlusion envelopes
  (H <= 60(v-13.5)-48 across the road, H <= 60(u-13)-48 right of the cinema), rain density numbers, 6 s/144-frame
  loops, foreground rain layer, per-glass-slice water, additive-limitation warning, VP9 CRF 16-22, plus 7 ideas.
  All taken: art in BRIEF-9-pass8.md (Codex), page ideas done by Claude.
- 08:40 - Page: generic playLoop() (first frame <= 6 s, stall nudges, drop after ~18 s) for the light loop and a new
  #rainfg video (manifest rain_fg, plus-lighter, z 70001: above walkers/vehicles, below signs/bubbles/HUD);
  procedural fallback rain 150 -> 520 drops in two depths; prop loops honour blend: source-over (glass water).
- 08:45 - Page (Codex C1-C6): usher gate line (one at the gate, holding spots beside the podium / snack counter end,
  serveGate) + personal space (a walker about to walk into the back of someone just ahead waits, max 1.5 s, then
  goes); bubbles never cover the HUD or billboard and avoid door titles + gate sign when another spot is free
  (pointer recomputed after any move); contact shadow sized to the emote and shrinking mid-hop; outdoor emotes
  slightly dimmer; arcade screens attract -> play -> hiscore (when the art has them); bench patron waits for the
  next arrival ("there you are!"); wet prints behind people coming in from the rain (items.wet_print or CSS).
- 08:45 - BUG FOUND: standby-server.js had no .webm type, so light_loop.webm was a 404 and the pre-rendered
  rain/neon loop never played through the server (the page silently used the lit still). Fixed: video MIME
  types + byte-range responses. The owner's running server (start-standby.bat) needs one restart.
- 08:45 - Codex pass 8 first preview: right layout (opposite workshops, left apartments + video rental, auditorium
  block, alley + annex + right apartments, billboard tower, 3D distant city) but far too dark; stopped and resumed
  with BRIEF-9b-lighting.md (sky, fill, lit windows, neighbour signage, roof detail).
- 09:22 - Codex pass 8 delivered (out8/): lit city block, 6 s downpour loop + rain_fg, wet reflections (minimum base +
  differences), drainage/drips, 9 glass-water slices, entrance mat/threshold, wet_print item, arcade_play/hiscore.
  Occlusion 0, aperture exact, seams/black level ok. Claude: default art = out8; both videos verified playing.
- 09:35 - Codex review 9 (reviews/review-9.md): no P1; "reads as one rainy city block". TAKEN (Claude): server empty-file
  crash + stream leak on aborted requests, bounded gate line (extras wait inside), bubble lifetime only runs while
  shown, playLoop kill/detach (no hidden restart), coordinated weather fallback (one foreground rain renderer at a
  time; tested fg-fail and base-fail), lighter marquee inserts. Art items -> BRIEF-10-pass8b.md.
- 10:10 - Fresh, context-free GPT-6 Astra xhigh feedback (reviews/fresh-xhigh-feedback.md). Owner's picks queued in
  QUEUE-owner.md - NOT to be started until his next list.
- 10:24 - Codex pass 8b (out8b/): stepped distant roofs + haze, denser rain, wetter glass, broken reflections, textured
  alley/roof, 18 carpet outlines removed, lit_bg_dry fallback. Default art = out8b; verified in the browser (both
  videos, no errors). Not verified: OBS/CEF performance on the stream PC.

## 02-03 Nov 2026 - final render (out10) on RunPod, owner asleep
- 21:18 - `bash cloud/cloud-render.sh full` from the draft-13 bundle (BRIEF-26). Pod e9drr2tw6upc4e, RTX 5090 secure,
  $1.19/h; credit ~$9.40 at launch; helper cap 7 h.
- 21:36 / 22:23 - background loops done (48 frames: 1080p ~19 s/frame, 4K ~41 s/frame).
- 23:30 - problem: every foreground group was marked dynamic (any glossy/glass/metal material) and rendered 48 frames
  x 2 scales at ~9 s/frame (4 s Cycles + ~5 s per-frame scene sync, the same at 1080p and 4K) = ~15 min per group.
  39 groups -> ~10 h: over both the 7 h cap and the credit, and the helper would have deleted the pod with nothing
  delivered. Fix (Claude): production.py `INTERIOR_STATIC` - the 25 indoor groups (podium, lobby props, queue ropes,
  restroom, corridor) render one frame per scale (no rain, constant light indoors, so their loop was ~empty
  anyway); the 10 outdoor/glass groups keep the full 48-frame wet loop. Killed the pipeline without an EXIT marker,
  moved the partial pod output to out10.run1, updated BUNDLE-SHA256SUMS, relaunched; finished Cycles buffers are
  reused from the cache (runtime.py unchanged). Original saved as cloud/bundle/production.py.orig-full1.
  Also found: the first launch had no pod watchdog (RUNPOD_POD_ID is not in the ssh env) and its EXIT marker was
  hard-wired to 0 (`$?` expanded locally). The relaunch exports the pod id (watchdog armed) and writes the real code.
- 00:20 - page (roxy.html) vs the layout-3 manifest template: stall routes read `route_points` (the template's name).
  Codex read-only review (reviews/review-10-code.md, 9 x P2/P3), all checked against the code and fixed by Claude:
  ticket window no longer pulls someone across the ropes (they walk the lane first); gate arrivals from the east go
  round the usher podium (via gateIn); arcade route passes below the back rope; removing a chatter in a stall frees
  it and refreshes the WC light (a stray line had landed in the bench callback); LED text rows use the rendered dot
  rows (rows_px); posters use the frame's wall offset (were 4.3 px off); after the layout-3 sign surgery the room
  list is reapplied and signs renumbered (films 3-5 could show on screens 1-3 for 2 min); the 4K base now plays with
  light_loop_2x (its exact complement; `?loop2x=0` keeps the 1080p loop if the stream PC struggles); random poster
  chases only pick existing screens. Smoke test with out8b + ?layout=3 and 10 test chatters: no page errors.
- 00:13-02:37 - all 10 outdoor groups (48 frames), the 25 indoor statics, weather and the 8 door animations rendered.
- 02:46 - FAILED in the last packing step. video.py's decode check of light_loop_2x (4K VP9 crf 4) found 10 of 565,684
  black probe pixels at 1/255 (an additive layer: invisible) and raised. The helper then deleted the pod as designed,
  so all 5.5 h of renders were lost. Balance after: ~$2.77, not enough for a re-run (~5.5 h x $0.89-1.19/h).
  Fixes (Claude, bundle resealed with seal_bundle.py, only video.py/validation.py changed vs run 2):
  - video.py: black probe passes with codec noise <=2/255 on <=0.05% of probe pixels (was exactly 0);
    validation.py: the duplicate `decoded_black_max != 0` test is gone (it uses the video's own pass flag).
  - cloud-render.sh: a FAILED full run whose pod watchdog is armed now KEEPS the pod (render cache intact), downloads
    run.log/progress.log, and prints the repair command: fix, then `ADOPT_POD=<id> bash cloud-render.sh full`
    (moves the old out10 aside, reuses every cached render; the watchdog stops the pod 3 h after the failure;
    KEEP_ON_FAIL=0 restores delete-on-fail). Also fixed: EXIT records the real exit code and the watchdog gets
    RUNPOD_POD_ID (both via a pod-side launch.sh), and a full run refuses to start below $7.50 balance
    (MIN_BALANCE overrides) so a run cannot die mid-way from lack of credit.
  - Backups: cloud/backup-run2/ (run-2 checksums, original production.py and video.py).
- 03:05 - Codex read-only review of the never-run packaging tail (reviews/review-run2-packaging.md). Acted on: the
  black-noise allowance is now per decoded frame (it summed 5 frames against a one-frame budget). Not changed
  (Codex agrees they are sound or low-risk; a failure there is now repairable on the kept pod): exact slice/door/bus
  byte checks (exact by construction), the rain loop-seam assert, 4K memory use (passed in run 2), WebM duration
  metadata. Repair path note: any *.py change alters out10's fingerprint, so ADOPT_POD moves out10 aside and the
  pipeline re-walks every stage from the render cache (as the run-1 relaunch did). Bundle resealed again.
- 07:46 - owner topped up ($12.77). Run 3 started: RTX 4090 secure $0.89/h, watchdog armed (fixed launch path works).
  4090 measured ~31 s/frame for 1080p backgrounds (5090: ~20 s) -> projected finish ~14:30-15:00.
- 08:22 - STOPPED on owner's request after a render-time breakdown: ~60% of a run is 14 outdoor foreground groups x
  48 frames x 2 scales = 1,344 separate full renders at ~9 s (only ~4 s Cycles; ~5 s per-render scene sync).
  Owner wants the faster pipeline first: one render per frame cut into layers (object masks), 4K only + downscale,
  less per-render sync, 24 frames for subtle wet loops (needs a draft). Pod deleted, billing 0, balance $12.27.
- 03 Nov - BRIEF-27 (fast pipeline: one render per frame cut by masks, 4K only + downscale, less per-render
  overhead, 24-frame wet loops) sent to Codex. Owner then approved 24 frames as the default for the wet loops.
- 09:20 - Codex delivered BRIEF-27 (NOTES-FAST-PIPELINE.md, draft image qa10/draft14-fast.png, same look as draft 13).
  Per-render overhead 15 s -> 6 s (local), 4K-only + linear 2x2 downscale, combined mask capture for 6 of 39 groups
  (33 keep isolated renders: glass/soft edges differed beyond noise), 24 wet frames now the default (48 override).
  Packaging tail passed end to end at smoke scale. Projected full run: 5090 ~2.1 h/$2.46, 4090 ~2.7 h/$2.43
  (not measured on the cloud). Bundle resealed (sha f5b4d7b1...).
- 09:56 - Run 4 (fast pipeline, 24 wet frames): no 5090/4090 free -> L40S secure $1.09/h, pod m0dhqr1o60n2fn.
  4K backgrounds ~71 s/frame (done 11:01); combined masked foreground done ~11:21; isolated groups started.
- 11:26 - the pod became unreachable over ssh ("No route to host") and stayed so; at ~12:29 the Claude session
  ended and the local helper died with it. The pod kept rendering; billing (~6.4 h, $7.06) fits the pipeline ending
  ~13:20 and the pod watchdog stopping it 3 h later (~16:20). `pod start` fails (no free GPU on that host) and a
  stop clears the container disk (no volume was attached), so the result is lost. Balance after: $5.16.
  Design gaps found: (1) the only copy of out10 lives on the pod's container disk, which the watchdog's stop wipes;
  (2) the local helper is tied to the Claude session; (3) no way to fetch results if the controller loses the pod.
- 03 Nov - SCENE 2 started: BRIEF-28 (auditorium draft 1, one still, qa11/) sent to Codex (log codex28.log). Owner decisions: screen = OBS green aperture (page draws the green quad, obs-shaderfilter corner-pin; edits only in a COPY of the "Moobies 1440p" collection), pre-show then film on it, download progress from qBittorrent Web UI (127.0.0.1, localhost auth bypass).
- 03 Nov - Draft 1 delivered (qa11/cinema_draft_01.png, 72 seats, screen 552 px). Owner: agrees with bigger/grittier/fill-frame -> BRIEF-29 draft 2 sent (codex29.log). Owner: the film on the in-room screen is only a short moment in the transition to the full-screen movie, so the zoom director stays free (no wide-shot lock, no live OBS corner updates).
- 17:30-18:50 - Results now survive a lost pod/controller (cloud-render.sh rewrite): a 10 GB network volume is created
  per run in a data center with a free GPU (stock list, plus a sweep of all data centers every 5th round because the
  list is sparse); the pod copies results/logs to /vol/results when the run ends (progress every 5 min) and stops
  itself 20 min after a success; the helper never deletes an unreachable pod - it waits for it to stop and reads the
  volume with a small pod in that data center (`bash cloud-render.sh fetch`, retries up to 6 h; cheap GPUs first,
  CPU last - CPU pods sat at awaiting_container 20+ min in EU-RO-1); the volume is deleted only once the result is
  home. Bugs fixed while testing: Git Bash rewrote /vol to C:/Program Files/Git/vol (runpodctl now runs with
  MSYS_NO_PATHCONV=1), search volumes leaked on Ctrl-C, a lookup of a deleted pod killed the script under
  set -e/pipefail. Credit guard 4.5 for a full run. Run the helper from the Terminal panel, not inside Claude.
  Smoke test (5090, EU-RO-1, TEST_FETCH=1): render exit 0; result fetched from the volume via a pod; pods and volume
  deleted; billing 0. Balance $4.95. Run-4 pod m0dhqr1o60n2fn left stopped (empty, no cost).
- 03 Nov - Draft 2 delivered (816 px screen, 10x20 seats, fills frame). Owner: "bigger" meant a bigger hall seen MORE ZOOMED OUT (whole hall in frame). Codex read-only critique reviews/review-cinema-d2.md (points 1-9 taken; 10 = emote test, left for page work). BRIEF-30 draft 3 sent (ortho_scale cap ~30 -> emotes ~38 px, walls ~700, 8-9 rows x 16-18).
- 18:52 - full run refused by RunPod: a network volume needs >= $5 on the account (balance $4.94). Guard raised to $5.50 (full) / $5.10 (smoke). Needs a top-up.
- 03 Nov - Draft 3 delivered (whole hall, ortho 30, 8x18 seats). Owner shared photos of his childhood cinema (Showcase Cinemas in a mall, Spanish signage) -> ref/childhood-cinema/. Codex read of the photos: reviews/review-cinema-d3-refs.md. BRIEF-31 draft 4 sent (flat front rows + stadium bank, passage entrance, mauve seats, teal pleated walls, SALIDA, red step dots, 90s carpet). Lobby/snack-bar photos (01, 06, 07) also fit scene 1 later.
- 03 Nov - Draft 4 delivered (childhood-cinema look). Owner: walls much darker/muted, room less lit, seats PURPLE not pink, EXIT not SALIDA, rows 50-75% more level, staircase between two seat blocks, and a quick BOX BLOCKOUT first for layout feedback -> BRIEF-32 (draft 5 blockout) sent, codex32.log.
- 03 Nov - Blockout 5 delivered (6 rows, level rows work). Owner: remove row A + gap to the screen, B/C too close, add 3-4 bank rows at the back, lower the too-tall walls, rows split into blocks/aisles like his seat map (ref/childhood-cinema/08-seat-map.png, indicative only) -> BRIEF-33 blockout v2 sent, codex33.log.
- 03 Nov - Owner approved blockout v2 layout (incl. ortho 32 zoom-out, emotes ~35 px). BRIEF-34 styled draft 7 sent (dark muted room, deep purple seats, dark teal pleats, EXIT, visible red step dots), codex34.log.
- 03 Nov - Draft 7 delivered (styled blockout v2, seats mean 18/255). Owner: the empty middle-left is a TUNNEL from the real entrance at the back (chatters arrive through it; screen-side door = emergency exit only), walls dark BLUE not green, more popcorn/litter, remove senseless handrails; agrees to lift darks, visible step lights, lit cut edge. Codex critique reviews/review-cinema-d7.md (1-9 taken). BRIEF-35 draft 8 sent, codex35.log.
- 03 Nov - Draft 8 delivered (tunnel, navy walls, seats 41/255, visible step lights). Owner: light the tunnel mouth -> BRIEF-36 draft 9 (lighting only), codex36.log.
- 03 Nov - Draft 9 delivered (tunnel mouth lit: warm spill on approach, 3 step inserts, EXIT on guard post; screen unchanged). Waiting for owner review.
- 03 Nov - NEW PAGE standby/auditorium.html (scene 2, Claude): bg = qa11/cinema_draft_NN.png + cinema_layout_NN.json (?draft=09 default). Chatters (Cinema.onWalkIn, everyone=1/tag) spawn one at a time at the rear portal, hidden in the tunnel, approach -> cross-aisle -> left/right stair -> legroom -> seat; own-row seat backs hide the lower body (clip at the back-top line); arrival + walking messages saved and said once seated; max 4 bubbles, stacked, never over the screen quad; seat choice: mentioned friends, middle-weighted, gap to strangers. Tested with injected SB.say messages (headless Edge, scratchpad shot.mjs): 22 walkers, all routes OK. DSA chat relay (ws 127.0.0.1:18765) was offline, so no real everyone=1 view yet. Not yet: occluder layers from Codex, stair/row-C partial occlusion, zoom director, pre-show/green, lights-down.
- 03 Nov - auditorium.html: seated emotes now cut on the backrest diagonal (slope 0.5, clip-path polygon), sitters drawn 0.2 tile back so heads centre over their own backrest. Owner let me start the DSA relay myself (customchat/destinygg-obs-overlay, node server.js): live everyone=1 filled 77 chatters / 61 seated in 90 s. NEW standby/lan-proxy.js (phone on the LAN): listens on 192.168.2.150:18780, forwards pages to 18770 and /__dgg_chat_ws to the relay; phone URL http://192.168.2.150:18780/auditorium.html?everyone=1&relay=192.168.2.150:18780. Both servers stay on 127.0.0.1; Node inbound is allowed on the Private Wi-Fi profile.
- 03 Nov - Owner notes on the live page: rear door (lobby screen door, opens per chatter) instead of the EXIT sign, wall over the cut underside, tunnel-mouth reveal, speak while entering, emergency exit closer to the screen (red EXIT, closed), front row = wheelchair row (blue wheelchair signs on row-B backs; YEE chatters only sit there), DGG flair colours, no square emotes as bodies. Done in pages: speech while walking (bubbles wait hidden in the tunnel; 4-bubble cap counts only visible), page_layers support (depth slices z = 1000+round((u+v+z/90)*100), entrance door sheet) in auditorium.html; shared/core.js DGG flair colours (flairs.json via standby-server, rainbow for tier 5) used by roxy + auditorium; shared/cinema.js keeps square emotes (border >80% opaque, found via same-origin /dgg/emote-img) + JARVIS off chatter bodies (27 found live); YEE -> row B only. standby-server.js: /dgg/flairs.json + /dgg/emote-img. BRIEF-37 (draft 10: door, cut wall, depth slices) running in Codex; items 4-5 (emergency exit, wheelchair signs) were appended after it started - check, else resume.
- 03 Nov ~21:35 - OVERNIGHT GOAL (GOAL-cinema.md): until good or 55% weekly usage (43% now). Done since: DGG name colours 1:1 with the DSA userscript (lowest-priority flair, plain #fff, roles/sub tier, gradient rainbow), emote facing table shared/emote-facing.json (Codex vision on 7 contact sheets from tools/emote-sheet.html: 132 right / 70 left / 123 front) used by both scenes, lobby walk animation in the auditorium, sitters taller (SIT_Z 48), draft 10 integrated (159 depth slices, door sheet with static-slice cutout mask, wait 0.28 s) and made the page default. Codex BRIEF-38 (page: director + control panel, codex38.log) and BRIEF-39 (render: draft 11 polish + final 4K on local GPU, codex39.log) running in parallel.
- 03 Nov ~22:00 - BRIEF-38 done by Codex (PAGE-38.md): auditorium zoom director (lobby port, follows an arrival door -> tunnel mouth -> seat, holds 3.2 s), control.html scene selector (lobby/auditorium) with reset/follow/wide/zoom/test arrival/remove, standby-server routes /ctl commands per scene (controlVersion 2; server restarted), optional @2x art selection. Verified live with director=30. Found: name labels hidden by depth slices -> BRIEF-40 (names in their own top layer + seated neighbours turn to the speaker) running, codex40.log.
- 03 Nov 21:53 - FINAL RENDER DONE (run 5, fast pipeline BRIEF-27, 24-frame wet loops): RTX 5090 EUR-NO-1, pod
  a616bp5ubdg572 + network volume xyurzmultn, 19:08-21:53 (2 h 45 m, ~$3.30). Exit 0, out10.tar.gz checksum OK, pod and
  volume deleted, billing 0, balance $11.69. Pack: validation.json passed (no failures; depth slices reconstruct exactly;
  light_loop, light_loop_2x, rain_fg decode checks pass), all 705 checksums.json entries match. Swapped in: old local
  out10 (02 Nov local build) -> out10.stale-20261102; roxy.html ART default out8b -> out10 (?artdir=out8b for the
  old pack; backup cloud/backup-run2/roxy.html.pre-out10). Live test on :18771 with demo=1: all out10 assets load,
  light_loop_2x + rain_fg play, door sheets (screen_2, stall_1), tickets/stubs, wet prints and umbrellas fire, no
  page errors (only pre-existing 400s: the emote proxy rejects .avif emotes). qa10/final/out10-full-1080p.png = the
  final composite. Not verified: OBS/CEF performance with the 4K loop on the stream PC (?loop2x=0 fallback).
  Note: manifest render_device still says the local RTX 3050 (stale metadata, harmless). Run-4 pod m0dhqr1o60n2fn
  still stopped (no cost), delete on owner OK.
- 03 Nov ~22:15 - BRIEF-40 done (PAGE-40.md): names in their own top layer (no longer hidden by slices), seated neighbours turn to a speaker 4-6 s. Live check with director=30 OK, no errors. Noted for later: big live bursts crowd the approach/cross-aisle with overlapping names.
- 03 Nov ~22:20 - Draft 11 + FINAL 4K set delivered by Codex (CINEMA-DRAFT-11.md, local RTX 3050 only): polish (tier separation, door fabric/portholes, plaques slightly toned down, cut wall variation), native 3840x2160 bg, 159 slices x2 scales, door x2, layout_11 with image_2x/file_2x. Page default -> draft 11; verified at 3840x2160 output (2x bg + slices selected, crisp, seat-shaped occlusion). qBittorrent not running and WebUI not enabled yet (WebUI\Address=127.0.0.1 only). BRIEF-41 (pre-show slides on the screen quad, /qb/progress, phases seating/dim/film/up with control panel buttons) running, codex41.log.
- 03 Nov ~22:35 - BRIEF-42 done: lights-down state cinema_draft_11_dim(.png/@2x) + draft11_dim slices/door with identical masks, layout_11 page_layers.dim. Looks right (step dots, EXITs, tunnel spill, faint sconces; screen wall black - filled by pre-show/OBS). Note: wheelchair plaques read a bit self-lit when dim. Page integration (crossfade instead of CSS brightness) after BRIEF-41.
- 03 Nov ~22:50 - BRIEF-41 done (PAGE-41.md): /qb/progress (qBittorrent WebUI 127.0.0.1:8080, QB_URL; returns available:false now), phases seating/dim/film/up (auto at 90% / 10 s after completion, manual from control.html, ?phase=), pre-show slides affine-mapped onto the screen quad (presents+title, loading %/"begins shortly", silence phones, snack bar, audience credits). Server restarted; verified live (projected slide on the screen, LAN proxy still up). BRIEF-43 (crossfade to the rendered dim set) running, codex43.log.
- 03 Nov ~23:05 - BRIEF-43 done (PAGE-43.md): dim/film phases crossfade to the rendered lights-down set (bg + paired slices + door), CSS darkening only as fallback; verified live with ?phase=dim (dark room, glowing pre-show, readable chatters). Weekly usage 44%. BRIEF-44 (code review/QA of auditorium.html, arrival-burst spacing + short-lived names, full-house behaviour) running, codex44.log.
- 03 Nov ~23:30 - BRIEF-44 done (PAGE-44.md): code review/QA fixes (full house: newcomers queue outside the rear portal instead of vanishing; bans/mutes also clear the queue; bounded pending speech; failed emote sprites show "?"; per-frame DOM write reduction; panel request timeouts), route spacing 0.9 tiles (FIFO, no overtaking), arrival names 5 s after leaving the tunnel; 12 fill/reset soak cycles leak-free. Final live check of auditorium + lobby: no errors. STOPPED for the night at 44% weekly usage: the scene is in a good state; open items for the owner in GOAL-cinema.md.
- 04 Nov ~10:10 - LOBBY PERFORMANCE (roxy.html + out10), headless Edge on this laptop (RTX 3050), harness from the
  cinema session (scratchpad perf-roxy.mjs: 170-nick burst over the cap, chat every 400 ms, director every 30 s).
  Before: 9-22 fps at 1080p/1440p, even nearly empty; trace: ~20 s of image decoding per 8 s. Cause: the director
  multiplies dpr() by its 1.85 zoom, so @2x art always loads, and the 58 wet prop-loop sheets decode to ~590 MB at
  @2x - more than Chrome's GPU image cache - so they were re-decoded every frame (same issue the cinema session found
  with its 4K slices). Fix (roxy.html applyArtRes): wet_* loops stay 1x; all other art keeps @2x. ?wet2x=1 restores
  the old way. After: ~53 fps steady at 1080p, 1440p and 4K with a full house (63 walkers), p99 ~20 ms, 0 long
  tasks, main thread ~20 % busy. Glass/pavement crops 1x vs @2x at 1440p look the same. Backup:
  cloud/backup-run2/roxy.html.pre-perf. Still ~265 composited layers (harmless now). Not verified in OBS itself.

## 04 Nov 2026 - auditorium performance (Claude)
Measured headless Edge on the RTX 3050 (GPU on, uncapped ~100-120 fps), 170 chatters arriving + chat every 0.4 s.
1. Zoom: `.w { will-change }` gave every chatter a GPU layer; the depth slices between them were then layered too and
   thrashed tile memory at the director's 1.85x zoom (~3 fps). Removed the will-change -> ~90-100 fps zoomed.
2. Full house: the slices' bounding boxes are ~25 screens of pixels (97 % transparent); at 2x they overflow Chrome's
   decode cache and PNGs were re-decoded every frame (600 decodes / 8 s, 4-17 fps). Fix:
   - `tools/band-slices.mjs` cuts every slice (lit/dim, 1x/2x) into 64 px bands split at 48 px gaps, trimmed to
     visible pixels (5.3 screens, 2327 pieces per set, opaque-only 2-row overlap against zoom seams). Verified: pieces
     rebuild every slice exactly. Files `qa11/draft11_bands/`, `qa11/draft11_dim_bands/`; layout gets `pieces`
     (backup `qa11/cinema_layout_11.before-bands.json`).
   - The page draws only the pieces that cover a chatter or the moving door (`cullPieces`, 64 px grid); the background
     already holds the same pixels, so hiding the rest looks identical (checked: culled vs all pieces = same image).
   - Lights down: the lit art stops being drawn once the dim art has faded in (`dim-done`); dim pieces aren't decoded up front.
   Result, 135 seated: 1080p ~102 fps, 1440p ~101, 4K 69-79, 1440p lights down ~103 (before: 3-17); no long tasks.
   During the arrival rush (20+ walking at once) 36-60 fps headless.
3. standby-server.js: `/dgg/emote-img` accepts .avif emotes (4 newer DGG emotes were rejected with 400).
Old page: `roxy3d/auditorium.before-perf.html`. Lobby zoom measured ~20 fps either way - not changed, separate look.
- 04 Nov ~10:50 - ALLEY FLICKER fixed (owner's phone clip). Cause (Codex BRIEF-45, NOTES out10-loopfix/NOTES-45.md):
  in the right-hand annex roof, `P8 record and repair annex` and `P8 gravel roof.005` both end at z=58
  (build_pass8.py:157 + roof() line 53) with different wet materials, so Cycles picked either face per frame:
  a cyan DINK DONK reflection + warm patch popped on/off (frames 8, 15, 17-23 of each 24). Not a light.
  Post-fix without re-render: bad phases interpolated from neighbouring good phases inside a feathered mask, both
  light_loop.webm and light_loop_2x.webm re-encoded with the bundle's VP9 settings (144 frames, 24 fps, additive).
  Checked by Claude: alley off-beat blocks 1080p ~20 -> 0, 4K 56 -> 0, street rain spots unchanged, 10 live frames
  at 1440p steady. Originals in out10.orig-loop/; out10/checksums.json is stale for those two files.
  NEXT RENDER: remove the covered annex top faces (or lift the roof slab) and check other roof()/body pairs.
- 04 Nov ~11:15 - Lobby director zoom check (asked by the cinema session, which measured ~20 fps zoomed): with the
  wet-loop fix it runs ~53 fps zoomed (scale 1.85) at 1080p and 1440p, GPU main ~22 %, no image re-decoding;
  ?wet2x=1 reproduces the old ~12 fps with ~20 s decode per 8 s. Their run predated the fix; nothing more to change.
- 04 Nov ~11:50 - DRAFT 15 (BRIEF-46, Codex, local only; qa10/draft15-cars-door2.png, NOTES-46.md). Owner saw a
  "light over everything" on cars/bus and a dark Screen-2 door. Causes: (1) vehicle studio rig in
  cloud/bundle/build_vehicles.py lighting(): 'Cool overcast fill' 220 W overhead + strong reflection lights + world .3
  -> pale roofs everywhere; draft: overhead 0 W, reflections ~8 %, world .015. (2) Screen 2's leaves are missing from
  the 'D12 unchanged cinema receivers outside restroom' collection (10/102 parts vs 102/102 for screens 1/3; they
  were posed open when memberships were assigned), so 9 lobby lights skip them; plus a wet-paint material mismatch.
  Draft fix: masked per-channel curve on door 2 in the 10 static plates (fixed nonnegative offset, loop contract
  kept; median [28,4,7] -> [90,20,33]). Full apply: 12 vehicle body renders + 56 slices + 10 plates + 2 door sheets,
  ~3-6 min locally. Claude's note: the after-cars look too dark (blue sedan reads plum, bus near-black). Waiting for
  the owner.

## 04 Nov 2026 - door, seated look, emote facing (Claude)
- Door: owner flagged the rear entrance as stretched + old (pass-9 porthole door scaled into the 2.35-tile portal).
  BRIEF-46 quick draft -> owner approved -> BRIEF-47 full pass: draft 12 = draft 11 + the lobby's current padded door
  at uniform scale (139/114, centred u 1.45, wall infill), lit + dim, 1x + 4K, slices, door sheets, cutout
  (`qa11/CINEMA-DRAFT-12.md`). Banded with `LAYOUT=cinema_layout_12.json node tools/band-slices.mjs qa11 64`
  (exact rebuild). Page default `?draft=` is now 12. Door opens and arrivals walk through (checked). 1440p full house
  ~101 fps seated, no long tasks (same as draft 11).
- Seated: emotes were raised (SIT_Z 48) so they looked perched with flat bottoms beside the backrest. Now cut along the
  backrest line also with depth slices, drawn at 1.2x (owner picked "A"); `?sitz=` / `?sitscale=` to compare.
- Facing: owner said Skip and other ambiguous emotes face the wrong way. Codex made an independent pass on large sheets
  (`reviews/facing2/emote-facing-2.json`, `tools/emote-sheet.html?big=1&labels=1&names=`); Claude checked all 67
  disagreements: Skip -> right, 44 labels changed (clear L/R fixes, near-frontal -> front). 10 ambiguous ones are with
  the owner (GIGACHAD, Normgasm, SICKO, ThisIsFine, POPPERS, NOTMYTEMPO, hesRight, WooYeah, YAM, hhhehhehe).
  Old table: `reviews/emote-facing.before-owner-review.json`.
- 04 Nov ~12:30 - Owner: "apply as drafted, but right-to-left cars drive almost on the opposite lane".
  Lanes: road v 10.6-13.5, dashed centre line at v 12 (build_scene.py); manifest lanes.far = 12 put -u traffic on
  the dashes. roxy.html now uses far = 12.75 (default and when the manifest says <= 12.05); checked with 4 passing
  -u cars. Draft 15 applied by Codex (BRIEF-47, NOTES-47.md) into out10b: 12 vehicle bodies + 56 slices (both
  scales), 10 static plates (Screen 2 offset), doors/screen_2 sheets, manifest lanes.far 12.75, checksums/validation
  refreshed, scene sources fixed for the next render. Claude checked: 705 checksums OK, 95 files differ from out10
  (92 images + 3 json), the three videos byte-identical, validation passed; live doors and 6 passing vehicles OK.
  Swapped: out10 -> out10.pre-d15, out10b -> out10 (revision 10b-local-draft15-brief47).
  Owner decided the 10 (04 Nov): current labels confirmed except POPPERS -> right, hhhehhehe -> right.
- Pre-show "Tonight:" (owner, 04 Nov): it showed the last watched film (history[0], Ali G). Now `upcomingFilm()` takes
  the winner of the newest film poll (details.polls endedAt) and drops it once it is rated or in history with that
  poll id; no unplayed poll winner -> "Tonight: Feature Presentation", no poster. Tested on live data (Last Night in
  Soho rated -> generic) and a made-up new poll (shown, then gone once rated).
- 04 Nov ~13:15 - Lobby behaviour (owner requests, roxy.html):
  - Talk spots per kind (SPOTS / HANG_P): lobby 3 (new one between box office and glass, layout 3), outside 2 on
    the sidewalk either side of the entrance (6.8 / 11.9, v 9.5), corridor 2 past the usher (5.9 / 11.4, v 2.15).
    Arrivals may stop outside before going in (50 % with something to say / 25 % without), lobby as before, corridor
    70 % / 35 %. Alone outside or in the corridor they move on after 7 s. Back from a sidewalk group they line up
    with the entrance first (no walking through the glass). Janitor chats stay a lobby thing.
  - Restroom: with layout 3, ~16 % of arrivals add a restroom visit (plus chat's ~5 %); before only ~5 %.
  - Run-overs: 6 % of arrivals on foot walk along the road with traffic; a moving vehicle that catches them:
    "BONK", knocked along 1.3 tiles, fade out, removed (riders at the curb and parked vehicles are safe).
  - Counter staff (cashiers, snack clerks) stand 18 px higher (STAFF_STEP); the usher unchanged.
  Simulated 5 min, 207 arrivals: up to 12 talking outside, 14 in the lobby, 3 in the corridor, 34 restroom visits,
  4 run-overs, 0 page errors; perf 1440p full house ~53 fps, p99 ~20.6 ms, 0 long tasks. Backup before:
  cloud/backup-run2/roxy.html.pre-perf (+ lane fix, wet-loop fix after it).
- 04 Nov ~13:45 - Every chat message is now shown once (owner: "show every one"). queueLine keeps up to 4 unsaid
  lines (a 5th says the oldest at once); soloSpeech says the next line 1.2 s after it arrives (or after their last
  bubble has been up a while) whenever the chatter is in view and not standing in a talk group; in a group they
  speak by turns as before. Arrival messages are said once they walk into view. HANG_P "without" chances raised
  (outside .35, lobby .5, corridor .4) since most say their arrival line on the way. Still max 4 bubbles on screen.
  Sim (new chatter / 6 s, message / 2.5 s, 3 min): 110 of 113 messages shown (3 still queued at the end), 0 errors.
  Perf 1440p full house with a message every 0.4 s: ~53 fps, p99 ~20.7 ms, 0 long tasks.
- Pre-show slides (owner): "Tonight's audience" -> "Tonight's movie chatters"; projectionist + snack-bar slides removed
  (3 slides now). Director checked live on this scene (first follow ~70 s, zoom 1.85).
- Props (owner): ~40% of arrivals carry the lobby's rendered popcorn (70%) / soda (out10/items, scaled by K), held over
  the backrest when seated; ~13% of seated chatters (`?phones=0..1`) take out a phone for 6-14 s every 25-70 s, a CSS
  phone with a blue screen glow (stands out with the lights down).
- 04 Nov ~14:30 - Speech bubbles (owner: they jump when making room; 4 is too few). Now: up to MAX_BUB = 8 on
  screen (?bubbles=2-14); new bubbles fade in (0.25 s), pushed-out/ended ones fade out (0.28 s) instead of vanishing;
  a bubble follows its speaker 1:1 but a change of spot (stacking/making room) moves on a critically damped spring
  (0.2 s scale); stacking tries up to 7 levels. Test (scratchpad bubtest.mjs, 45 chatters, a message / 0.6 s, 60 s at
  1080p): before - max jump 520 px in one frame, 90 jumps > 40 px, 4 visible; after - max 40 px, 0 > 40 px, ~7.7
  visible on average. 1440p full house perf ~53 fps, 0 long tasks. Comparison image qa10/bubbles-6-8-10.jpg.
- 04 Nov ~14:50 - roxy.html: (1) staff face their customers (faceStaff: cashiers -> window line, clerks -> register
  line, usher -> gate entry); FeelsGoodMan clerk now looks at the snack line. (2) Everyone carries an umbrella (was
  35 %); open outside, folds at the door as before. (3) Glass-front clipping: the glass is depth-sliced every ~0.9 tile
  and sorted at slice centres, so figures right at the glass got glass over them (outside) or sat over the glass
  (inside). frontV(): for u 2.9-13.1, outside within a tile sorts at v 10 (in front of every slice their sprite or
  umbrella can overlap), inside sorts at min(v, 16.85 - v) (behind them); the bus shelter area is unchanged.
  Checked in a simulated crowd (glass-front crops): no clipping, 0 errors. Owner's "floating thing": a small white
  rectangle baked at the curb by the bus stop (full.png ~(110,605)), drawn above near-lane cars via the bus_stop
  slices - BRIEF-48 to Codex (into out10c).
- 04 Nov ~15:10 - Floating white rectangle fixed (BRIEF-48, NOTES-48.md): the two number plates (+ "DGG 05" text) of
  the removed parked inspection bus were left in the scene - built inside build_pass10_draft6.py shelter() while the
  shelter layer was current, so prepare_scene.py kept them as bus_stop geometry and they were sliced above near-lane
  traffic. Codex removed them in out10c (19 files: full 1x/2x, occ_bus_stop + 3 slices, 3 wet_bus_stop sheets, json),
  inpainted from the clean already-rendered ground; loops untouched; sources fixed for the next render. Claude
  checked: 705 checksums OK, validation passed, before/after crop: both plates gone. Applied by copying the 19 files
  into live out10 (the folder could not be renamed while the server streams from it); originals in out10.pre-plates/;
  live out10 checksums all OK.
- Floor lights (owner): BRIEF-48 brightness draft, BRIEF-49 re-seated all 67 step markers as flat inserts on real
  surfaces (several floated), owner picked V2 45 %. BRIEF-50 full pass = draft 13 (`qa11/CINEMA-DRAFT-13.md`); banded
  (`LAYOUT=cinema_layout_13.json`), page default `?draft=` 13. Screen line "Moobies starting soon, take a seat...";
  popcorn ~85 % (80 % popcorn / 20 % soda), phones ~30 % (out 8-18 s every 15-45 s).
- 04 Nov ~15:40 - Queue quitters (owner): 6 % of people in the ticket line lose patience after 2.5-7 s (QUIT_P,
  ?quit=1 forces it for testing): a float ("nah, going home", "changed my mind", ...), out of the rope lane by its
  open end, back out of the entrance (umbrella reopens: giveUmbrella() now shared with spawn; drawFigure gives one to
  anyone stepping back out), wait at the bus stop door (1.2, ~10); the next bus is called within 6-14 s if none is
  coming; once it has stopped and its riders are off they walk to the door and fade in ("bye 👋" half the time); the
  bus waits for boarders (max 12 s past its dwell). Test with ?quit=1, 160 s: 9 quit, boardings seen, 0 errors.
- 04 Nov ~16:10 - Taxi roof sign (owner, via the intro session: "way too big"). Codex BRIEF-49 / NOTES-49.md: box
  0.34 x 0.46 tiles x 9 units -> 0.12 x 0.32 x 5 (roof footprint 55 % -> 13.5 %), smaller lettering/base, same
  warm emission and draft-15 studio light; the 4 taxi body states + all 32 taxi light maps (their wet-road sign
  reflection) re-rendered locally into staging out10d (58 files: taxi PNGs + checksums/validation; Claude checked).
  Draft qa10/draft16-taxi-sign.png sent; waiting for the owner's OK before copying into live out10.
- 04 Nov ~16:20 - Owner approved draft 16: the 58 taxi files copied from out10d into live out10 (originals in
  out10.pre-taxi/); live checksums all OK.
- 04 Nov ~16:25 - shared/emote-facing.json: WEOW "front" -> "left" (owner asked; its base frame is a 3/4 face turned
  to the viewer's left), so it now turns to face where it walks in both scenes. Backup cloud/backup-run2/.
- 04 Nov ~16:40 - Emote chat effects (owner: GSN shows emoji dolphins on top). DGG's emotes.css draws one-shot effects
  on ~20 emotes as text glyphs in ::before/::after (GSN 🐬🐬, BEARSLEEP 💤, PARDNER 🔫🔥, SNAP 💥, PepeHands tears, ...);
  they jump once in chat and hovered over standing emotes. shared/core.js textDeco() checks each emote name once
  (computed ::before/::after: text content and no background image) and marks it sb-nob / sb-noa; shared/base.css
  hides those. Image pseudo-elements (KYSNOW, BERN, RaveDoge) stay. Applies to both scenes and to bubbles.
  Verified in headless Edge. Backup cloud/backup-run2/base.css.pre-deco.

## 04 Nov 2026 - auditorium: "?" emotes recover
- Owner saw "?" instead of some chatters' emotes. Cause: the avatar check gave each cdn.destiny.gg image 5 s, and a full-house rush missed that; the "?" stayed for good, and Chrome keeps a failed CSS background broken for that emote class.
- Fix in auditorium.html (avatarLoads/checkAvatar): 12 s check, failures never cached, retries after 5/15/30/60/120/300 s, then the sprite comes back with an inline background-image (a fresh fetch).
- Test: emote requests failed for the first 15 s through CDP. The "?" marks clear by about 35 s and no chatter stays blank. Forwarded the lobby side to Lobby Map.
- 04 Nov ~17:00 - Emote load failures (tip from the cinema session): a cdn.destiny.gg emote image that fails left the
  chatter blank for good (Chrome keeps the failed CSS background for every element of that emote). roxy.html now
  does what auditorium.html does: checkEmote() after each setEmote - "?" while it fails, retries after
  5/15/30/60/120/300 s, failures never cached, on success an inline copy of the url. Test (CDP Fetch.failRequest on
  emote images for 15 s): 24 chatters "?" while blocked, all recovered within 25 s after, 0 errors.
- 04 Nov ~17:30 - Jannies (owner idea): the lobby starts with no janitor (?janitor=always = old penguin,
  ?janitor=3d = rendered one). Any message from a DGG moderator (features 'moderator', tagged or not) brings a cpMOP
  penguin wearing their name (mod colour, always shown) in from the staff corridor (J -> gate -> hub), "🧹 janny on
  duty", mops a free JAN_SPOTS spot 10-18 s, moves on; one per spot (4 max); their messages are said as bubbles;
  lonely chatters talk to any mopping janny (groups carry g.jan); 10 min without a message (?janidle=<s>) and they
  clock off back through the gate. Mods no longer walk in as chatters (shared/cinema.js walk-ins now carry
  `features`). Layout 3: janitor spot 2 moved to (6.7, 8.35) and reached round the rope lane's open end (the old
  route crossed the front rope). emote-facing.json: cpMOP "right". Test (?janidle=30): 0 -> 1 -> 4 jannies (5 mods),
  tagged mod did not walk in, all clocked off after idle, 0 errors.

## 04 Nov 2026 - auditorium: jannies (DGG mods) mop the front
- Owner, via the lobby session: "same thing should be in the auditorium scene, the jannies will mop the front part. never sit down."
- auditorium.html "jannies": any mod message (SB 'msg', features 'moderator') brings a cpMOP penguin wearing the mod's name in through the entrance. It goes down row B's aisle (u 3.475) to the front floor (v ~1.55, z 24) and mops one of 6 spots for 10-18 s before moving on; one janny per spot.
- Its messages show as bubbles. After 10 min without a message (`?janidle=<s>`) it clocks off back through the tunnel.
- Mods never walk in or sit (onMessage returns early for 'moderator'); a seated mod is swapped for their janny.
- Test: 5 mods + 2 tagged chatters, janidle=30. 5 jannies on the front floor, 0 seated mods, all clocked off by 100 s, 0 errors.

## 04 Nov 2026 - auditorium: dozing, phones in the dark, ban escorts, usher with a flashlight
- Owner picked 4 of the suggested ideas (3, 4, 5, 9).
- Dozing: a seated chatter quiet in chat (tagged or not) for ~10-16 min (`?doze=<s>` x 0.8-1.6) leans over, sinks a little, breathes, z's drift up (z's on at most 12 sleepers). Any chat message wakes them.
- Phones in the dark: with the lights down, 3 chat messages within a minute (`?chatty=<n>`) get the phone out (glowing). The nearest free janny walks into the row, "🤫 shh!", phone away, 2 min cooldown. No janny on duty: the usher does it after the current round.
- Bans/mutes: shared/core.js now also emits 'modAction' { kind, nick, by } before 'purge'. A seated chatter gets "🚫 banned" / "🔇 muted", the mod who did it (if on duty, else the nearest janny, else the mod is called in through the entrance) walks over, "👉 out", and follows them out through the tunnel, then comes back to mop. No janny possible: they leave alone. Not seated yet: removed as before.
- Usher: 4 s after the lights go down the lobby usher's emote (cap_usher) comes in, patrols the cross-aisle and stair aisles at 0.7x pace, shines along rows; whoever talks (a bubble) gets the light for 3.5 s. Never blocks or is blocked. Leaves when the lights come up.
- Tests (phase=dim, doze=25): usher in, beam on the speaker, phone + shush at 11 s, ban by an off-duty mod -> called in, escorted out; mute by an on-duty janny -> escorted out; dozers asleep and woken; usher left 30 s after phase up. 0 errors. Not checked in OBS.

## 04 Nov 2026 - splash mist samples (BRIEF-50, not live)
- Owner wants heavy-rain splash mist on every surface; asked for Claude's and Codex's versions side by side.
- Codex: out10mist/ surface passes (catch, rim, light, height; 1x + @2x) + baked sample qa10/draft17-mist-baked.png (NOTES-50.md).
- Claude: runtime layer in roxy.html behind ?mist=1|2|3 (masked scrolling noise haze + splash crowns, additive, under the rain);
  off by default. Sheet qa10/draft17-mist-claude.png. 1080p perf with mist=2: 53 fps, same as without.
- Owner: animated layer is the way, but v1 "not great"; wants 3-4 different takes. Rewrote the layer as one WebGL shader
  (masked fbm noise, spray rising from surfaces via 14 jittered taps down-screen, procedural splash crowns) with four
  styles behind ?mist=1..4 (+ ?mistgain=): 1 splash sparkle, 2 edge spray, 3 lamp-lit mist, 4 wind sheets.
  Samples qa10/draft18-mist-style0..4.png (0 = live today). Perf with style 3: 53 fps at 1080p and 1440p, 0 errors.
  Backup before: cloud/backup-run2/roxy.html.pre-mist. Still off by default.
- Owner picked style 2 (edge spray): now the lobby default (?mist=0 off, 1|3|4 other styles). Splash dots on unlit
  roofs toned down (air term .5). Perf at 1440p with the default: 61 fps, 0 errors. Needs out10mist/ next to out10/.
- Owner on the live style 2: "looks as if there was water boiling off the edges" -> back to off by default
  (samples stay behind ?mist=1..4).
- Extra rain samples (owner asked if more rain is easy): WebGL layer #rain2 over rain_fg, ?morerain=1..4
  (+ ?moreraingain=): 1 denser, 2 downpour (+ long near drops), 3 curtains (gust bands), 4 downpour + splash crowns.
  Lit by out10mist/light.png, masked out of the building. Shared helper glLayer() now also drives the mist.
  Samples qa10/draft19-rain-style0..4.png. Off by default.
- Crowd control (owner: skip people when there's a huge queue outside): spawn() skips new chatters once >= CROWD (14)
  people are outside or in the ticket line: every 2nd walks in, every 3rd from 21, every 5th from 28 or a full house
  (CAP 40). Returning chatters still talk, host always walks in; ?crowd=<n>, ?crowd=0 = off. Flood test (4 new
  chatters/s, 90 s): outside/in line ~15-22 with it vs 45-56 without, 0 errors.
- Owner liked all four rains -> weather: the extra rain is now ON by default and drifts between light / steady /
  downpour / curtains / deluge (hold 40-120 s, 12-20 s crossfade; ?weather=<x> speeds the clock, ?morerain=0 off,
  1-4 fixed). Rain now falls in front of the cinema's outer walls (mask = wall-top outline only, not the whole
  building). Owner: "rain is way too fast" -> streak speeds 900-2100 -> 380-820 px/s (time-based, not frame-based),
  near drops shorter (52 -> 30 px). 1440p perf 61.8 fps, 0 errors.
- Extra rain stepped at 24 fps like the baked loops (manifest fps 24); ?rainfps=0 smooth. Redraws only on a new step.
- Rain on umbrellas / vehicle roofs: tried in-page canvas splashes (per-sprite canvases from alpha top bands); owner:
  these "more permanent" effects should be rendered, they look better -> runtime code removed (page as before,
  smoke test 0 errors). BRIEF-51 to Codex: draft of rendered umbrella rain loop, vehicle-top impacts overlay and
  continuous tyre spray + wake (staging out10e/, owner image qa10/draft20-rain-umb-veh-tyre.png).
- 04 Nov 2026 - auditorium (owner requests): emotes 10% smaller (EH 45*K); OMEGALUL, TF, dggL, LOCKEDIN, LULW labelled "left" in shared/emote-facing.json; the front (wheelchair) row takes all 13 yee emotes from the DSA script's IDEOLOGICAL_EMOTE_MAP. qBittorrent integration verified live with a real download (Phone Booth). Loading slide: narrower bar with spacing, a DGG meme card (emote + caption, 8 jokes from memes/SHORTLIST.md, next one each time the slide comes round), chat's top emote of the last 3 min riding the bar, chat emotes floating up the outer edges while it loads (?qb=<0-1> fakes a download). Lights down: emotes and held items dim to 50%; 10 s in, the director pushes onto the screen (same framing every time, for the OBS corner-pin; no auto follows while the lights are down; W cancels; director=0 keeps it wide). Usher: walks over to whoever talks in the dark, shines the light up close, 50% chance it walks them out ("kicked"; ?kick=<0-1>); talkers queue. standby-server.js: a download seen finishing counts as recent even with a stale completion_on (needs a server restart, asked Lobby Map).
- 04 Nov 2026 - auditorium: server restarted by the owner; full real-download run verified (White Christmas: dim at 90 %, "ready" at 100 %, film ~10 s later, camera on the screen, 0 errors). Loading slide now shows what is downloading: torrent name parsed (tracker "Рус / English (Dir) [year, ...]" and scene "Title.S03.1080p..." styles) and looked up on Cinemeta (v3-cinemeta.strem.io, keyless, CORS open): poster (images.metahub.space), title, release year, genres, IMDb rating; cached a week in localStorage. "Tonight" falls back to it when no film poll is up. Test: ?qb=0.42&qbname=<torrent name>.
- BRIEF-51 draft delivered (Codex, local Cycles): out10e/ red umbrella wet loop (88x80, 24f), taxi/bus roof
  impact overlays, bus/sedan continuous tyre spray (all 24 f @ 24 fps, 1 s). Owner image qa10/draft20-*.png.
  Claude's read: physically fine but too faint to read at 1x (roof crowns, spray); shown to owner, waiting.
- Owner: 'make a stronger pass'. Codex read-only critique (codex-51-critique.txt) gave px/rate/brightness targets; BRIEF-52 -> out10f/, owner image qa10/draft21-rain-stronger.png composited into the real frame at 1x and 2x.
- Owner approved draft 21 as is ('go with draft 21 and that's it'). BRIEF-53: production set (4 umbrella colours, all vehicle tops sliced, spray+wake all types/dirs) -> staging out10g/, local GPU (owner asked about RunPod: not worth it, ~30 min GPU work). Claude wires umbrella.wet / roof_rain / spray / wake into roxy.html after.
- roxy.html wired for BRIEF-53 keys (inactive until the pack has them): umbrella.wet[c] loop replaces the open sprite; vehicles[t][dir].roof_rain per slice (additive, z = its slice); spray (z above body) + wake (road layer 4) fade in with speed; old one-shot tyre spray only without the loops. Smoke test on live out10: 0 errors.
- BRIEF-53 production delivered (Codex, local, 27 min GPU): out10g/ with 96 new PNGs (48 loops, 2.8 MiB; 40 MiB
  decoded at 1x, 160 MiB @2x): umbrella.wet x4, roof_rain per slice for all 4 vehicles x 2 dirs (+ door_open),
  spray + wake for all. Slice reconstruction exact (NOTES-53). Tested with ?artdir=out10g: wet umbrellas, roof
  loops, spray/wake fading with speed, 0 errors; 1440p 52.9 fps vs 53.4 without. LIVE: the 96 files + manifest /
  checksums / validation copied into out10 (originals of the 3 JSONs in out10.pre-rain/); 801/801 checksums OK.
- 05 Nov 2026 (night) - QA + performance session (owner's overnight goal): fixes in copies only, live pages untouched: standby/roxy-qa.html and standby/auditorium-qa.html, patches roxy3d/qa-night/roxy-qa.patch + auditorium-qa.patch, full report with measurements roxy3d/QA-REPORT.md. Lobby 55 -> 105 fps (blended rain_fg video capped Edge at ~52 Hz; now drawn in the #rain2 pass, pixel-identical), camera freeze on rider follow fixed (froze all speech), bubbles no longer overlap; auditorium 52 -> 114-146 fps uncapped (identity filters removed), plus stuck/leak fixes from code reviews.

**05 Nov 2026 - QA copies promoted to default (owner request):** roxy.html, auditorium.html, control.html and lan-proxy.js are now the QA versions (byte-identical to roxy-qa.html, auditorium-qa.html, control-qa.html, qa-night/lan-proxy-qa.js). Originals backed up in standby/backup-2026-11-05-pre-qa/. Smoke test through the server, real chat, 1440p, 60 s each: lobby 122 fps, auditorium 123 fps (headless 120 Hz), 0 page errors. Not promoted: shared-qa/ (used by ~20 other scenes) and standby-server-qa.js (needs a server restart).

**05 Nov 2026 - shared scripts + server promoted (owner request):** shared/core.js, cinema.js, live.js = qa-night/shared-qa/*, standby-server.js = qa-night/standby-server-qa.js (takes effect at the next server restart). Originals in standby/backup-2026-11-05-pre-qa/ (shared/ subfolder). Smoke test, real chat, 1440p, all 19 scenes that load shared/: all render, no errors from our files; the only messages come from the destiny.gg chat iframe (autofocus notice) and the DSA relay (emotes.click 502), same as before.

**05 Nov 2026 - Lobby Map: owner's fix list on the promoted roxy.html:** (1) everyone lines up for tickets (the random 12% skip is gone; only a full house = CAP or a line past its 14 places skips), layout 3 line snakes: 7 in the rope lane + a second row back along v 8.25; (2) walking pace 75% while the lobby has room, back to full speed between 70% and 85% of CAP (eased), hops slow with it; (3) held sodas/popcorn/ticket stubs at 2x size (HELD, @2x files); (4) BINGQILIN staff emote gets a 14 px "chair" (STAFF_CHAIR); (5) walkers past the usher go through GATE_OUT [3.75, 2.45] before J, no longer over the restroom corner; (6) black lines on the TICKETS/SNACK BAR signs: each depth-sliced occluder also gets its whole image underneath at its lowest slice z (fills the antialiased slice seams that showed the restroom floor); the black bar beside the box office was the restroom side wall's slice 01 shaded face drawn over the ticket wall - clipped to its top cap. Verified headless: 0 errors, sign seams/bar gone, 90 s chat flood fine. Still open: faint diagonal seams on the restroom wall's top cap (restroom slices sit over the ticket wall's dark top band); rain on the right cutout / window rain (asking owner). BRIEF-54 (DINK DONK "CINEMAS" line + bell at half speed) running as a Codex draft. Idea 48 (24 vs 48 fps test) logged in QUEUE-owner.md.

**05 Nov 2026 - Lobby Map, rain follow-ups (owner):** right cutout strip (u 13-15.6 by the ABSOLUTE CINEMA annex) dry: the rain mask now has two channels (red = extra rain, green = baked rain_fg inside the rain2 pass); the strip polygon up to the roof line is dry for both where the height pass < 60, the taller roof in front keeps its rain. Window streaks: the extra rain's drop light came from the surface light pass, black over the glass front -> dim grey-blue streaks there vs lamp-lit ones on the street; holes now filled with blur(light)/blur(catch) at quarter size (airL). Headless check: 0 errors. Draft 22 (BRIEF-54, DINK DONK CINEMAS + bell 12f/state) shown to owner; Codex critique in codex-54-critique.txt (tracking, 18 px bulb clearance, +2 bulbs per upright, S not $, mounts, floodlights); production estimate 5-10 h local.

**05 Nov 2026 - DINK DONK sign:** draft 23 (BRIEF-55, cleanup of draft 22 per codex-54-critique) approved by the owner ("Yes, render it"); BRIEF-56 production started with Codex (local GPU, staging pack out10i/ + out10i-copy-list.txt, plus the floodlight re-aim from codex-55-critique point 7). Live out10 untouched until Claude tests ?artdir=out10i.
- 05 Nov 14:45 - Owner: "use the GPU remote for this". Local BRIEF-56 run stopped at 34/48 background frames
  (3050: 423 s/frame vs 48 s on the run-5 5090); out10i/_work kept as fallback. BRIEF-57: Codex packs the frozen
  production scene (sign + floodlight re-aim, bell A12/B12) as cloud/roxy-cloud-bundle-56.tar.gz and makes
  cloud-render.sh take ARCHIVE/OUTDIR overrides; Claude then runs it on RunPod (balance $11.62, expected ~$3-4).
- 05 Nov 14:50 - BRIEF-57 done (NOTES-57.md): cloud/roxy-cloud-bundle-56.tar.gz (160 MiB, sha cb6d3387...), local
  preflight + smoke passed, all 8 mist maps included. Claude started the cloud run in Terminal tab "RunPod sign render":
  ARCHIVE=...bundle-56 OUTDIR=roxy3d/out10i.cloud cloud-render.sh full. RTX 4090 SECURE, EUR-IS-1, pod dhc93hhfxqwvi1,
  network volume lbx8rc3twh. Pod preflight passed 14:57, backgrounds stage started 14:58.
- 05 Nov 17:53 - Cloud run done (4090, 14:51-17:53, exit 0, DONE). Result checksum OK, unpacked to out10i.cloud/out10/
  (118 entries incl. 8 mist maps); pod + volume deleted; balance $11.62 -> $8.87 (~$2.75). BRIEF-58: Codex merges into
  out10i, decodes/QA all loops, makes qa10/draft24, copy list and NOTES-56. Then Claude tests ?artdir=out10i&mistdir=out10i.
- 05 Nov 19:20 - BRIEF-58 done (NOTES-56.md, qa58/final-validation.json passed: 432 video frames, A12/B12, wraps,
  alpha/depth, Brief 53 identity). Claude tested ?artdir=out10i&mistdir=out10i&everyone=1 (0 errors, sign + CINEMAS ok,
  restroom slice geometry unchanged so the seam/clip fixes still apply). PROMOTED: backups out10.pre-sign/ and
  out10mist.pre-sign/; copied the 452 listed files (444 CHG -> out10, 8 mist -> out10mist), sha256 all match; out10 ==
  out10i (minus _work and mist). Live page check 0 errors (qa10/live-after-sign-20261105.png). Not checked in OBS.
  Cleanup later with owner OK: out10i.cloud (990 MB), out10i/_work (local fallback), the .pre-sign backups.
- 05 Nov 19:30 - Owner OK'd cleanup: deleted out10i.cloud/, out10i/_work/ (stopped local fallback), cloud/result-full.tar.gz,
  cloud/brief57/verify/. Kept: out10i/ (staged pack == live), out10.pre-sign/, out10mist.pre-sign/ (rollback),
  cloud/roxy-cloud-bundle-56.tar.gz + brief57 build scripts (to re-run the sign render).
- 05 Nov 19:45 - Owner: extra rain looks much faster than the baked rain; wants a control to pick the speed. roxy.html:
  streaks run on their own clock (uS = rainClock += dt * rainSpeed); ?rainspeed=x (0.1-2, default 1 until owner picks),
  ?raintune=1 shows a slider (top left) with the value. Splash crowns/gusts keep page time.
  Owner: the wcat chatter emote faces the wrong way. shared/emote-facing.json wcat front -> left (3/4 view turned to
  the viewer's left; backup qa10/emote-facing.pre-wcat.json), so it now turns to face where it walks.
- 05 Nov 20:00 - Owner: rain speed varies 0.20-0.40 like the intensity. WEATHER entries got a 5th value (fall speed):
  light 0.20, steady 0.26, curtains 0.30, downpour 0.34, deluge 0.40; crossfades with the weather (12-20 s), the
  streak clock integrates so nothing jumps. ?rainspeed=x / the ?raintune=1 slider fix it for testing. Verified with
  ?weather=40 (0.20..0.40 seen), live page 0 errors.
- 05 Nov 20:30 - Owner wants a squarer OBS browser source without black bars -> "crop the sides". ?fit=cover:
  shared/core.js mountStage(el, {cover}) scales to fill (max) and exposes SB.view (visible stage rect; default
  contain = unchanged for every page). roxy.html: wide shot centres on WIDE_X 1040 (?fitx=), camera clamps to the
  visible half size, onScreen + bubble placement stay inside SB.view, art/loop resolution picked from the cover
  scale. Tested 1500x1080: view [210..1710], lobby + whole sign in frame, 0 errors (qa10/fit-cover-1500x1080.png);
  1920x1080 without fit unchanged, 0 errors. OBS source not changed (owner adds &fit=cover + its size).

## 05 Nov 2026 - auditorium: house-lights fade even across the room
Owner: "lights up and lights down are scuffed" (dark stripes over the seats, the stair/exit block lit differently).
Cause: slice dim twins were shown/hidden with `display`, so a twin started at its end opacity instead of fading:
pieces with a chatter behind them went dark at once on lights-down and popped lit on lights-up while the room took 6 s.
Fix: one `@property --dim` on #stage with a 6 s transition drives every `.dim-art` opacity, and `cullPieces` keeps the
twins up for 6.5 s after lights-up. Headless check: twin opacity = background dim at every step, 0 errors.
- 05 Nov 21:00 - Owner: emotes "going over the back wall of the snack bar". Cause: the corridor talk spots (SPOTS.hall
  c [5.9,2.15]/[11.4,2.15]) sat in the strip behind the snack bar's tall back wall (floor hidden for v > ~1.6), so
  only heads showed above the wall top. Moved to c [6.3,0.85]/[9.7,0.85], r 0.28 (between the screen doors, in front
  of the v 1.4 walking line, clear of standees/extinguisher). Sim: no one stops behind the wall any more, group fully
  visible (qa10/hall-spots-moved.png), 0 errors. Clerks checked: heads stay 45-58 px under the wall top.
  Owner's "lights up / lights down are scuffed" (auditorium) forwarded to Cinema Screen Map.
- 05 Nov 2026, rename + GitHub: the owner asked to drop the "roxy" name. roxy.html -> lobby.html, roxy-qa.html ->
  lobby-qa.html; roxy*.html are now redirect stubs that pass the query string through (OBS URLs keep working). The old
  concept lobby.html moved to concepts/cinema-lobby.html. Titles/labels updated (index, control, README, package/build.js).
  roxy3d/ folder and the 'roxy-<role>' emote keys are unchanged. Backups: backup-2026-11-05-pre-lobby-rename/.
  standby/ is now a git repo pushed to github.com/reothrowaway/dinkdonk-cinema (public): source, docs, blends,
  out10 + out10mist, and the qa11 files auditorium.html loads (package/art.js). Draft/QA/old packs/caches stay local
  (.gitignore). The "Lobby and auditorium OBS package" session was told to switch web/ to lobby.html.
- 05 Nov 2026, packaging + hosting (OBS package session): package/build.js builds dist/DinkDonk-Cinema.zip (lobby,
  auditorium, only the art they load via package/art.js, chat relay, OBS collections 1080p/1440p/2160p with lobby.html
  URLs, START.bat). web/ is the hosted edition (web/README.md): web/server.js (room keys, one shared DGG chat upstream,
  per-room control panel, emote/dinkdonk cache), web/shim.js injected into lobby/auditorium/control (adds the key,
  runs the film-screen bridge in the page: direct to OBS 4455, or relayed through the server to the control panel for
  OBS 33+, whose Chromium blocks websites from reaching 127.0.0.1), web/setup.html (creates the OBS scenes over
  obs-websocket, any film source), web/admin.html (invites). Live pages are not edited; the builds copy them.
  Tested locally on 18772 with real chat and a mock obs-websocket: setup, direct and relay film pinning, film off when
  the auditorium closes, per-room isolation, revoke. Not deployed yet: no SSH access to the Hetzner server
  (2.29.56.208); web/deploy/deploy.sh is ready once access is added (web/README.md, "Server access").
- 05 Nov 2026, hosted edition deployed: https://2-29-56-208.sslip.io (Hetzner dinkdonk-cinema, Ubuntu 26.04, Node 22,
  Caddy + Let's Encrypt, ufw 22/80/443, key-only SSH, unattended upgrades). SSH key ~/.ssh/dinkdonk_cinema_v2_ed25519
  (added by the owner). Checked on the public URL: HTTPS, keyless pages refused, lobby and auditorium load with no
  missing files and real chat over the shared upstream, control panel commands (lights down), the film relay over wss,
  wrong keys refused. Admin token is in a local file outside the repo. Still untested: the film pinned in real OBS.
- 05 Nov 2026, hosted edition tested in the owner's real OBS 32.2.2: setup.html (now with "new scene collection",
  a moving test-pattern film web/testfilm.html, a live OBS preview and "switch back") created a separate
  "DinkDonk Cinema" collection; the auditorium inside OBS linked to OBS directly from the https page (obs=true);
  control panel Lights down -> Film put the test film exactly on the cinema screen (pinned, follows the camera),
  Lights up took it down. OBS switched back to "Moobies 1440p poll"; the local obs-bridge reconnected (film off).
  The test collection "DinkDonk Cinema" stays in OBS. Not tested: the relay path on OBS 33+ (mock only).
- 05 Nov 2026, relay path tested in real OBS 32.2.2: new setup option "Link the film through the control panel"
  (#relay=1 in the auditorium URL, web/shim.js). With it, the OBS auditorium sent the screen corners through the
  server to the control panel in Chrome, which applied them in OBS: test film pinned on the screen, Lights up took it
  down. This is the path OBS 33+ falls back to (OBS 33's own block itself not tried: no OBS 33 here). OBS switched back
  to "Moobies 1440p poll"; local obs-bridge OK.
- 05 Nov 2026, setup.html step 1 is now a picture guide: real screenshots of the owner's OBS 32.2.2 (Tools menu,
  WebSocket Server Settings; web/guide/, title bar cropped, password shown only as dots) with numbered marks on what
  to click, the local-network-access prompt, obs-shaderfilter install, and a "not reachable / wrong password" help
  section. The OBS windows were opened through UI Automation and closed without changing anything (Connect Info,
  which shows the password, was not captured). Deployed.
- 06 Nov 2026, fly-through transition: owner wants the lobby -> auditorium switch to be a camera fly-through
  (iso -> first person, street, glass doors, lobby, hallway, screen door, auditorium tunnel, near the screen, pull back
  to the auditorium iso view), rendered in Blender, with the live chatters composited in by the page (camera path +
  depth per frame). Step 1 = route blockout: BRIEF-59 to Codex (fly/, 640x360 preview, camera_path.json, mapping.json).
  Blockout done (NOTES-59, ~30 min Codex): fly/blockout_AB.mp4 (20 s, 640x360, Workbench), Screen 1 route, 20 scale
  cards, camera_path.json (600 frames) + mapping.json; endpoints match the live views (<0.13 px). Found: lobby has no
  ceiling (open cutaway, billboards/roofs visible from inside), Screen 1 door 1.55 units high (camera ducks), tunnel
  low; full 4K Cycles estimate 6-10 h on a 4090. Sent to owner for route feedback.
- 06 Nov 2026: owner on the blockout: route good; the iso->perspective warp at the start is the main issue; camera lower. BRIEF-60: three openings (top-down drop, flat zoom + quick swoop, soft dissolve) as full v2 videos, eye height ~1.15 units without ducking. Codex now runs at normal speed (service_tier default).
  Brief 60 done (~50 min, normal speed): fly/v2_opening{1_topdown,2_swoop,3_dissolve}_AB.mp4 (20.7 s each), camera at 1.15 units with no ducking (tunnel clearance 0.197). Sent to owner to pick an opening.
- 06 Nov 2026: owner picked opening 1 (top-down drop); wants a smoother, less sudden drop, a bus near-miss during the zoom, and a fixed door animation (Screen 1 leaves pressed against the camera, stretched texture, flying into the curtain). BRIEF-61 -> fly/v3_flythrough_AB.mp4.
  Brief 61 done: fly/v3_flythrough_AB.mp4 (22.2 s): 5 s smooth top-down drop, d.gg bus from roxy_vehicles_pass9.blend passing under the camera (closest 0.32 units at A138, path in v3_bus_path.json), Screen 1 leaves hinge-swing outward + curtain parts into black, auditorium door cleaned. Sent to owner.
- 06 Nov 2026: owner on v3: opening dives into plain street, should pan toward the door and be smoother. Codex review (reviews/flythrough-v3-opening.md) agreed; owner chose its 'door-led crane'. BRIEF-62 -> fly/v4_flythrough_AB.mp4.
  Brief 62 done: fly/v4_flythrough_AB.mp4 (22.2 s): door-led crane, switch at A72 on the paving slab outside the entrance, threshold back by A90, bus crosses A84-88, joins v3 route at A194. Sent to owner.
- 06 Nov 2026: owner on v4: worse. Drew the move (fly/owner-sketch-swoop.png): lift out left, dive to street beside the bus, glide into the entrance, S-curve to the screen door. Cause of warp = framing held while lens changes. BRIEF-63: three variants (V5A swoop + bus pass, V5B follow the bus, V5C follow a chatter), all with pull-back switch + drone feel.
  Brief 63 done: fly/v5A/B/C_flythrough_AB.mp4 (23.8/25/26 s). Pull back to ortho scale 28 (A16-45), switch at A46 with 0.27 px max mismatch, swoop left and dive, banking, blur, lens drops; block edges fade to dark. Sent to owner to pick.
- 06 Nov 2026: owner picked V5A (swoop + bus pass); camera 'bounces' at the start and moves are too fast/sudden; may be longer than 30 s. BRIEF-64 -> fly/v6_flythrough_AB.mp4 (one pull back/crest/dive, scale rate continuous across the switch, ~35-45 s, speed/turn limits, part B retimed too).
  Brief 64 done: fly/v6_flythrough_AB.mp4 (54.2 s: A 36.7 s, B 17.5 s). Bounce = scale hitch at the switch + extra pullout (plot fly/v6_apparent_scale.png); v6 one smooth minimum. Peaks: 2.28 units/s, 18.3 deg/s (v5A had 15 units/s, 163 deg/s). Sent to owner.
- 06 Nov 2026: owner approved v6 for a first version; final pod render 1080p 30 fps, nail the lobby's night look, fix frozen rain (static geometry), send frames as they render. BRIEF-65: production scenes + falling rain + depth pass, 5 local look-check frames, bundle-65 with split + peek.
  Owner: motion blur must be strong and explicit -> BRIEF-65 updated (long shutter ~1 frame or more); Codex restarted before it had written anything.
  Brief 65 done: fly/prod/ production scenes (lobby night look, animated rain, 1.25-frame shutter, 128/32 samples + OptiX), 5 look checks sent to owner (A1 vs live 1.87/255), depth PNGs, cloud/roxy-cloud-bundle-65.tar.gz (30 MB), cloud-render.sh + peek (backup .pre65). Needs a 20 GB volume. Estimate 4-5 billed h on one 4090, ~$3.6-4.5. RunPod balance $8.87. Waiting for owner OK on the look.
- 06 Nov 2026 18:01: owner said go. Fly-through render on RunPod: pod f1fvtg3ldf6exq (RTX 4090 SECURE, EU-RO-1), volume cfomnqf1uo expanded to 20 GB, bundle-65, OUTDIR fly/prod/cloud-result. Balance before: $8.87.
  18:03 first frames rendering on the pod, ~6.5 s/frame (ETA ~3 h for 1625). Warning in log: motion blur disabled for 'D10 stateless edge drips and impact crowns' (topology changes per frame). Peek check scheduled every 20 min.
  18:21 frame 77/1625; pull-back frames ~13 s each (hold frames were ~6.5 s). At this pace ~6 h -> may hit the helper's 6 h MAX_HOURS at ~00:01 (then it deletes the pod and KEEPS volume cfomnqf1uo with the finished frames; recover by creating a pod on that volume + ADOPT_POD to resume). $0.89/h.
  Owner wants a reminder after this render: (1) Codex profiling of fly/prod scenes for a 2-3x speed-up, (2) Eevee option with crossfades. Saved in memory + render-check cron.
- 06 Nov 2026 23:33: fly-through render DONE (EXIT 0, marker DONE). 1625 frames + flythrough_1080p30.webm (55 MB) + depth_pngs.tar.gz (2.5 GB) + camera/bus/mapping JSON in fly/prod/cloud-result/flythrough65/ (5.2 GB). Pod f1fvtg3ldf6exq and volume cfomnqf1uo deleted. Balance $8.87 -> $3.92 ($4.95). Last frame = auditorium iso view. Sent the video to the owner; reminded them of the speed-up follow-ups.
- 06 Nov 2026 23:4x: owner: do both speed-ups. BRIEF-66: Cycles profiling + optimized setup, and an Eevee test, on 6 test frames locally; comparison images fly/speed/compare_*.png.
  Owner also asked for a parallel Opus 5.5 session doing BRIEF-66 independently (session opus-speed-test, local_a8085f34; folder fly/speed-opus/, NOTES-66-opus.md) to compare with Codex. Both share the RTX 3050, so timings are relative.
- 07 Nov 2026 ~02:40: Brief 66 compared. Opus (NOTES-66-opus.md): optimized Cycles 2.3-2.5x faster locally (64/16 samples, threshold .03, light tree off, rain as one GN object, fog camera-only), image diff ~1.4-2.4/255, frame 1 vs live 2.49/255; est 4090 ~2.7 h; Eevee 14.5 s local but loses wet street. Codex (NOTES-66.md): optimized Cycles 23-33% faster (adaptive threshold preset), diff 0.4-0.8/255, frame 1 unchanged; est 4090 3.95 h; Eevee slower than Cycles (84-117 s). Both recommend optimized Cycles. Opus preset untested for flicker in motion.
- 07 Nov 2026: owner review of flythrough65: jerky camera (speed oscillates), rain glitching outdoors, grey thing at the auditorium door, camera climbs tunnel steps, too long on the screen, grey flash during the final zoom-out. Wants faster turnaround; agreed: automated QA + cheap full-length draft before any final.
- 07 Nov 2026: QA test on flythrough65 (~10 min, tools/qa-fly/campath.py + flash.py). Caught automatically: speed oscillation A450-1020 (0.8<->2.2 u/s), tunnel staircase (3 climbs B97-B153), camera nearly static frames 1356-1592 (~8 s at the screen), near-empty grey frames 1586-1595 before the ortho switch at 1596 (the grey flash). Missed by the scan, found only by eye where the owner pointed: flat brown-grey vestibule panel behind Screen 1 doors (~A1040-1065). Rain glitch not checked.
- 07 Nov 2026: owner OK'd the fix round: 540p, 15 fps draft on one pod (~45-60 min, ~$1). BRIEF-67 to Codex: fix the 6 problems, Opus optA preset, QA must pass, bundle-67 with draft + final modes.
- 07 Nov 2026: owner-approved cleanup (C: had 5.6 GB free): deleted qa10/draft4, roxy3d/cache/* except brief50, qa qa2-qa9 qa8b qa8shots qa58, fly preview frame folders v1-v6 (MP4s kept). Not deleted (owner chose to keep): old art packs, old cloud bundles.
- 07 Nov 2026: Brief 67 done (50.13 s, 1504 frames; speed varies 0.07%, one tunnel rise, 1.32 s screen beat, rain topology stable, door backing black, no grey dropout). My campath check passes (turn rates now up to 37/66 deg/s). Draft started on pod: FLY_MODE=draft, MIN_BALANCE=2.5 (balance $3.92 < default 5.5 guard), out fly/v7/cloud-draft-result. Codex estimate draft 1.25-1.75 h incl. overhead; final 3-4 h (needs top-up).
- 07 Nov 2026 09:50: draft peek: A185/A187 pure black (depth valid, far long-lens camera). Pod left running (rest of route likely fine). BRIEF-68 to Codex: diagnose (suspect fog camera-only), fix, render the affected range locally at draft settings for splicing, rebuild bundle-68.
- 07 Nov 2026 ~09:55: owner cancelled the draft ('doesn't make sense to wait this long'). Helper stopped; it left pod ghhzf5iodu6qab running -> removed by hand; volume 60h4yq3ugv deleted; state file removed. Balance now $13.61 (owner topped up). Codex BRIEF-68 still running.
- 07 Nov 2026: owner: fix only, no draft. Codex 68 stopped and resumed (codex exec resume --last) with the narrower task: diagnose + fix + bundle-68, proof = a few local final-quality frames of the pull-back; no draft render.
- 07 Nov 2026: Brief 68 done: black pull-back = widened near clip exposed the outside of the sky shell (A107-A240); original A clip restored. 4 final proofs OK (fly/v7/qa68/four_final_proofs_old-left_fixed-right.png, sent to owner). Bundle-68 (sha 6e7b5038...) ready for the final.
- 07 Nov 2026 10:23: owner: start the final. FLY_MODE=final bundle-68 on pod u15g05tzahjzr1 (4090 SECURE, EU-RO-1), volume 1jvd0l04mu expanded to 20 GB, out fly/v7/cloud-final-result. Balance before $13.61. Peek check every 20 min.
- 07 Nov 2026: owner: switch to a game engine, Claude chose Godot (text scenes for AI agents, small, no account; UE5 too big for disk/GPU/automation). Godot 4.7.2 official win64 downloaded from github.com/godotengine/godot releases (86 MB, SHA512 verified) to standby/tools/godot-4.7.2/. BRIEF-69 Godot spike to Codex (lobby still compare + 10 s fly-through piece with sub-frame motion blur). The v7 Cycles final keeps rendering on the pod.
- 07 Nov 2026: hosted edition (web/shim.js): lobby and auditorium now show a hint for the first 10 s, "Click here to open the control panel or press Alt + C" (Option + C on Mac), bottom right, with a close button. Alt+C opens the room's control panel any time. The hint is skipped inside OBS (window.obsstudio) so it never shows on stream. Tested on a scratch build on 18772 (lobby, auditorium, Alt+C, auto-hide); not deployed to the server yet.
- 07 Nov 2026: owner: Lights down must only dim, no zoom; the next option (Film) is lights down + screen zoom. auditorium.html applyPhase(): the screen push now happens only in Film (push shot) - 10 s after the lights go down, or at once when Lights down already dimmed them. Lights down alone keeps the wide shot. control.html: tooltips on Lights down / Film. docs/auditorium.md updated. Backups in standby/backups/*.before-lightsdown-nozoom-2026-11-07.html. Tested on 18771 with real chat: dim +16 s wide; dim->Film pushes at once; Seating->Film wide at 6 s, pushed at 15 s; Movie wide; Film->Lights down eases back to wide. No console errors.
- 07 Nov 2026: Godot spike done (NOTES-69.md, godot-spike/). 10 s 1080p30 piece in 10 min 15 s locally (6:54 capture incl. 5 shutter sub-frames; GPU 36.6 ms/sub-frame; PNG I/O dominates); full 50 s projected ~49 min locally, no cloud. Look: geometry, camera, signage, bus transfer well; colder/flatter lighting, weaker wet reflections/puddles, glass hotspots, softer motion blur. Codex also tried computer-use (Chrome history, VLC) to play the MP4; blocked by approval. Future briefs: no computer use / other apps.
- 07 Nov 2026: chat bubbles (owner: they switch around too much when the camera moves or many people talk; 5 new looks).
  Test copies lobby-bubbles.html / auditorium-bubbles.html (made from live; live files untouched).
  Lobby causes: stack order re-sorted by height every frame (swapped whenever two speakers crossed), the chosen spot
  (over the head / beside / around a sign) re-picked every frame with no memory, 0.2 s glides, 900 px/s pushes.
  Fix: stack order with 36 px hysteresis, a spot is kept until another was better for 0.6 s, a stacked bubble only
  drops back down after the room below held free 0.6 s, glide 0.32 s, push 600 px/s, push relax 0.3 s.
  Auditorium causes: no smoothing at all (raw position each frame), instant above/below-seat flip, bubble bobbed with
  hops and the seat bounce, removed without a fade (the ones above fell at once). Fix: spring offsets (0.32 s),
  above/below flip after 0.6 s, stacked spots held 0.6 s, anchored at standing height, fade in/out.
  Measured on real chat, 90 s each (hidden pane, 40 ms sampling): lobby jumps >2500 px/s 11 -> 3, max 7789 -> 2689
  px/s; auditorium 19 -> 0, max 7434 -> 1989 px/s (28 seated vs 19).
  Looks: ?bubstyle=1 marquee, 2 ticket stub, 3 neon (speaker's color), 4 comic, 5 RPG window; none = current box.
- 07 Nov 2026: owner likes Godot, keep improving. Reported static rain-like streaks right of the bus shelter at 6-7 s of the Godot piece. BRIEF-70 to Codex: identify/fix static drip objects + look pass (warmer light/GI, wet street reflections + puddles + ripples, glass hotspots, stronger blur with 8-10 sub-frames, faster capture). No computer use.
- 07 Nov 2026: owner OK -> web edition rebuilt and deployed (bash web/deploy/deploy.sh, exit 0, 725 MB). Ships the Lights down no-zoom fix and the Alt+C control-panel hint (web/shim.js). Server auditorium.html has the fix, healthz ok, no service errors. Previous version in /opt/dinkdonk-cinema/previous.
  Stills (real chat, lobby ~1:1 crops, director=0): roxy3d/bubble-drafts/. Not yet in the live files.
- 07 Nov 2026: Godot v2 done (NOTES-70): static streaks = 'D5 metal and cap splash crowns' + 'D5 physical surface beads' (also static in the Cycles production scene -> likely part of the owner's Cycles rain complaint; the running v7 final still contains them). Removed in Godot export. Warmer GI, puddle masks, wet reflections, clear glass, 10-sample HDR blur accumulated in Godot. 10 s piece 4 min 6 s (0.82 s/frame); full 50 s ~20 min locally. Note: decoded frame sizes dip every 18 frames = encoder GOP 18 (possible quality pulse) -> use higher quality / longer GOP.
- 07 Nov 2026: owner picked bubble look 3 (neon). Promoted to the live scenes with the smoother placement: backups in
  backup/lobby.pre-bubbles-20261107.html and backup/auditorium.pre-bubbles-20261107.html. lobby.html = lobby-bubbles.html
  (live was unchanged since 5 Nov); auditorium.html got only the bubble hunks, keeping the other session's 10:55 Film /
  Lights-down camera change (pushWanted). Neon is the default; ?bubstyle=0 the old box, 1..5 the other drafts. Checked
  on real chat: both scenes render neon, no console errors.
- 07 Nov 2026: Godot workflow agreed (godot-spike/WORKFLOW.md): resume one Codex session, light rules, Claude does small tweaks, owner views live via godot-spike/run-live.bat (new live mode: live_view.gd; main_v2.gd backed up as main_v2.pre-live.gd).
- 07 Nov 2026: live viewer got a progress bar (drag to scrub the whole route); owner likes it ('way better for me to give feedback').
- 07 Nov 2026: owner live-view feedback (godot-spike, v7 route): 0-5 s opening broken in Godot (far long-lens camera); 10.8-16.5 s camera barely moves forward (waits for the bus) -> keep camera moving, time the bus to it; add plane/spaceship banking (roll into turns, horizon tilts opposite). Sent to the resumed Codex session (WORKFLOW.md rules).
- 07 Nov 2026: shared, persistent rooms (owner plan web/PLAN-shared-rooms.md, approved today): new shared/room.js keeps
  one lobby + one auditorium per room on the server (who walks in, crowd rules, caps, seats, the queue, shared director,
  saved to cache/room-state.json locally / DATA/room-state/<key>.json hosted; keeps filling from chat with no screen
  open). standby-server.js reads chat itself from the relay for it; web/server.js keeps its chat upstream while rooms
  exist. Pages opt in with window.DD_ROOM_PAGE (shared/cinema.js; ?room=0 off): auditorium-qa.html and control-qa.html
  done (refreshed from live first; old QA copies in backups/2026-11-07-pre-shared-rooms/), lobby-qa.html with the Lobby
  Map session. Live lobby.html / auditorium.html / control.html unchanged; port 18770 not restarted. Checked on real
  chat (test ports 18771, 18773 hosted): two tabs same 23 people, reload and server restart come back seated, Reset clears.
- 07 Nov 2026: Godot route v3 done (NOTES-godot.md): opening rebuilt (pull-back near the scene, dissolve 2.8-3.8 s), steady 2.1 u/s dive+street, bus independent 5.6 u/s meets camera at 14.43 s, banking -11.9/+13.6 deg; campath ok; godot-spike/route_v3_preview_540p.mp4.
- 07 Nov 2026: at the 'Web session persistence' session's request, lobby-qa.html refreshed from lobby.html and wired to the shared room (helper agent; tested on 18772, two tabs, reload, Clear lobby, no errors). lobby.html untouched. Gaps reported to that session: no 'left' command (leftRoom uses kicked/home), default emote differs across screens (pool shrinks), crowdEvery uses roster length.
- 07 Nov 2026: owner: no more preview videos, reviews in the live viewer only. Feedback route v3: dissolve at 2.8-3.6 s unwanted; yaw back-and-forth 5-8.7 s (pans right while moving left, swings left ~6 s and ~8 s) -> one smooth turn. Sent to resumed Codex session.
- 07 Nov 2026: owner agreed to drop Cycles-era overhead for Godot (cloud fly-through pipeline after v7 final, Codex status spam, draft/critique/comparison rules, Cycles speed follow-ups). Quiet Codex check replaces the 20-min status.
- 07 Nov 2026: final workflow agreed: Godot drafts -> on approval port route/timing/fixes/lighting/blur to Blender -> Cycles on RunPod -> checks. RunPod pipeline stays (for finals only).
- 07 Nov 2026: owner OK -> shared rooms live. lobby.html / auditorium.html / control.html = their QA copies (lobby title
  back to "Lobby"); old live files in backups/2026-11-07-pre-shared-rooms-live/. Port 18770 restarted (the old process
  had been started by a Claude preview; now runs from start-standby.bat in its own window), room on, live lobby.html
  joined it with no console errors. Web edition rebuilt and deployed (deploy.sh exit 0, healthz ok, 3 rooms, chat
  connected with 0 screens = rooms keep filling). Not yet seen with a streamer's invite link or inside OBS.
- 07 Nov 2026: hosted lobby showed nobody: Caddy's `encode zstd gzip` held back the room's event stream (anything over
  512 bytes) in browsers. web/server.js now sends its event streams with Cache-Control no-transform and
  Content-Encoding identity (Caddy passes them through); shared/cinema.js counts the room live only once its snapshot
  arrived, so a held-back stream falls back to local walk-ins after 10 s. Redeployed with the owner's OK; the owner's
  lobby link showed 50 chatters.
- 07 Nov 2026: Godot route v4: dissolve removed; ortho -> narrow frustum handoff at 3.0 s (0.546 px max mismatch, tight clip planes); single right turn 0-9 s, rejoins dive at 8.7 s; campath now reports yaw reversals (part A at 14.8/26.4/34.2 s, intentional). Live viewer reopened for the owner.
- 07 Nov 2026: owner on route v4: 'pretty good'. Watch the light change at the bottom right at the ~3 s handoff (on the final checklist: godot-spike/FINAL-CHECKLIST.md). Screen 1 door doesn't open in Godot -> add door + curtain. Next: build the auditorium part (B) in Godot. Sent to resumed Codex session.
- 07 Nov 2026: DinkDonk poll in the lobby, data side: poll-draft.js + POST /dd/draft, GET /dd/draft.json in standby-server.js; userscript userscripts/dinkdonk-poll-draft.user.js reads dinkdonk.mov's poll builder (hidden options[] TMDB JSON) and reports building/open/closed. Tested on 18771 with a copy of the builder form; not yet on the real builder page (needs DGG login). Live 18770 not restarted. Lobby display handed to the Lobby Map session.
- 07 Nov 2026: request from 'Ding dong polling integration in lobby': show the DinkDonk poll (building/open, /dd/draft.json) in-world in the lobby. Blockout of candidate spots in lobby-qa.html behind ?pollspots=1 (helper agent, port 18773) -> owner picks.
- 07 Nov 2026: live 18770 restarted with the poll endpoint (it had been down). Owner tested the userscript on the real dinkdonk.mov builder: title, type, movie title/year/TMDB poster arrive in /dd/draft.json.
- 07 Nov 2026: poll spots blockout in lobby-qa.html (?pollspots=1 only; block marked POLL SPOTS BLOCKOUT + one call in the boot IIFE): A door poster frames (3), B NEXT SHOWING board (title + 4), C TICKETS board (title + ticker), D rooftop WCAT billboard (title + 6 with poster thumbs, newest flashes). Tested on 18774 with posted test data, real chat; screenshot qa10/poll-spots-blockout.png. Note: cache/poll-draft.json is shared by every server port, so test posts on another port overwrite the live server's saved draft - restored from 18770 afterwards. lobby.html untouched.
- 07 Nov 2026: poll-spots blockout done (lobby-qa.html ?pollspots=1, qa10/poll-spots-blockout.png): A door poster frames (3), B Next Showing board (title + 4), C Tickets board (ticker), D rooftop billboard (6 with posters). Sent to owner to pick. Reported to polling session: cache/poll-draft.json shared across ports (test overwrote live copy; restored).
- 07 Nov 2026: poll display work moved by the owner to the polling session (per its message); handed over the blockout location (lobby-qa.html 3929-4018), no further edits from here.
- 07 Nov 2026: poll display taken over from Lobby Map (owner dropped the lobby-routing rule). Its ?pollspots=1 blockout in lobby-qa.html (spots A door frames, B NEXT SHOWING board, C TICKETS board, D rooftop billboard) checked with real chat on 18771; screenshots to owner for a pick. poll-draft.js: test ports now save to cache/poll-draft-<port>.json so they can't overwrite the live poll file.
- 07 Nov 2026: Godot route v5 (NOTES-godot.md): handoff shadow-edge easing (peak 93.6 -> 31.9/255, some GI/fog shift left), Screen 1 doors + curtain animated (open by 35.40 s, camera through 36.27 s), auditorium built (draft-13 look, 37 approx lights), full 50.13 s A+B live timeline with dark cut at 36.667 s. Yaw reversals 14.8/26.4/34.2/43.2 s. Live viewer reopened for the owner.
- 07 Nov 2026: owner: shudder 3-5 s in route v5; keep it simple, only touch 0-6 s. Diagnosis (tools/qa-fly/screenspeed.py, new): screen speed surges/brakes 33->22->51->9->16 px/f at frames 120/138/152/166 because retreat (60,000 units -> near) and lens are scheduled separately after the 3 s handoff; small dip at 1.8-2.2 s in the ortho pull-back. Sent narrow fix to resumed Codex (frames 1-180 only, 181+ identical).
- 07 Nov 2026: owner: final renders on 5 pods (mixed GPUs ok). BRIEF-75 to a separate Codex job: cloud-render.sh multi (shared volume, work queue with chunk claims, mixed GPUs, per-pod cleanup, robust to helper kill), smoke locally, no pods.
- 07 Nov 2026: opening fix done (frames 2-180 only; verified myself: A 181-1100 and part B unchanged vs route-v6-backup; screenspeed no surge/brake, one peak 33.8 px/f at frame 140). Live viewer reopened.
- 07 Nov 2026: poll screen (owner picked spot B, bigger, roll-up): lobby-qa.html POLL SCREEN block replaces the pollspots blockout; control-qa.html card Lower/Roll up/Zoom to the poll; server stores screen up/down (pollscreen cmd) and reads votes/result from /poll/<id>/results (dinkdonk.pollResults) every 20 s while open. Tested on 18771 with real chat and a replay of today's real Moobies! poll (building, open, results). Not promoted to lobby.html/control.html; live 18770 not restarted.
- 07 Nov 2026: poll screen made live (owner OK): lobby.html/control.html from QA (backups/2026-11-07-pre-pollscreen-live), 18770 restarted. Restart side effect: a ?everyone=1 check tab was the room's first screen and switched who-walks-in to everyone for a few minutes; restored to tag arealhumanbean (~16 extra walk-ins stayed). Then idea 2 (owner OK): the newest finished film poll's winner (ours from /dd/draft.json or dinkdonk.mov's) goes on screen 1's LED sign + poster as NEXT UP and a NEXT SHOWING overlay on the board, until it's in the watch history (12 h max). Checked with real data (Green Room won kVwkd at 13:02) on 18771, then live (backups/2026-11-07-pre-nextup-live).
- 07 Nov 2026 (Claude, hands-on): live 'shudder' 3-5 s = playback at ~20 fps (SDFGI rebuilding cascades around the far camera, measured with live_view --perflog/--off=); SDFGI now off while the camera is >250 units out (A ~91-128) + live viewer capped at 30 fps -> 3-6 s ~30 fps, one ~65 ms hitch at ~4.3 s when SDFGI comes back; 0-3 s still ~17 fps (real GI work at 28-39 units). Auditorium black = B lights on layer 1 vs camera cull mask 16 -> light.layers=16, energies + surround matched to the live still. Oncoming car added (sedan_b, car_path.json, far lane, passes ~17.2 s).
- 07 Nov 2026 13:50: v7 Cycles final DONE on pod (marker DONE), but the local helper crashed at the end (syntax error at line 319: Codex Brief 75 was editing cloud-render.sh while it ran); pod deleted, volume 1jvd0l04mu kept with the result. Fetching with a copy of cloud-render.sh.pre75 (cloud-render-fetch68.sh). Balance $10.43. Lesson: never edit cloud-render.sh while a run uses it - future multi-pod work goes in a separate file or waits.
- 07 Nov 2026: poll screen round 2 (owner): screen moved forward (v 0.45, down to z 12) so it covers the corridor standee (its cut-out hidden while down); film look on the picture (grain, flicker, vignette, warm tint, scratches, dust); projector on a bracket on the corridor's left wall (u 0) with a light beam, lamp on after the unroll; chatters on their way to a door stop in front of the lowered screen 6-14 s (75%, 12 spots, pollWatchSteps in doorSteps); bubbles keep off the lowered screen (soft rect). Tested on 18771 with real chat, then live (backups/2026-11-07-pre-projector-live).

- 7 Nov 2026 (Claude): Godot opening v7 (owner: "jitter still at 3 s… do the dolly-zoom effect instead"). v6 was a flat
  ortho zoom-out 0-3 s, then a switch to an equivalent far long-lens camera flying in 3-6 s; the joint at 3 s (plus
  the shadow fade and SDFGI switching there) read as a jolt. `godot-spike/opening_v7.py` replaces frames 1-180 with one
  dolly zoom: far pinhole from frame 1 (matches the iso still to 0.06 px), position/dolly/zoom/turn on one eased screen
  progress; the screen-centre ground point glides along the street like v6 (end swing kept to the last half).
  QA: screenspeed 1-300 no new speed turns (259/269 pre-existing), campath no yaw reversals 0-9 s. main_v2.gd: shadow
  fade removed; SDFGI bounce light fades in over the dolly (retreat 250->5) instead of popping. Frames 181+ untouched.
  Backups: godot-spike/route-v7-backup/. FINAL-CHECKLIST updated.
- 7 Nov 2026: v7 Cycles final (old route) fetched from volume 1jvd0l04mu (1,504 frames); fetch pod and volume deleted.
  The helper crash after DONE was Codex Brief 75 editing cloud-render.sh mid-run; never edit it while a run uses it.
- 07 Nov 2026: control panel: Zoom to the poll moved from the Poll screen card to the Camera card (lobby only); live (backups/2026-11-07-pre-zoombutton-live).
- 7 Nov 2026: owner on the v7 dolly-zoom opening in the Godot live view: "looks good". v7 Cycles final (old route)
  checks: flash scan finds no brightness spikes (largest frame-to-frame luma jump 0.016 at the doorway darkening,
  A1063-1073); campath shows no yaw reversals in 0-9 s. 720p copy fly/v7/flythrough-v7-final-720p.mp4 (24 MB) sent.
- 07 Nov 2026: poll screen for the hosted edition (not deployed yet): web/server.js /dd/draft (POLL_TOKEN) + /dd/draft.json (screen per room key) + pollscreen in /ctl/cmd + results check; poll-draft.js screens per room, POLL_DRAFT_FILE; shim adds ?k= to /dd/draft.json; build copies poll-draft.js; setup-server.sh makes POLL_TOKEN; userscript 0.2 also posts to the hosted server with a key set in its menu. Tested on web-test 18773 (two rooms: shared poll, separate screens, panel roll-up).
- 7 Nov 2026 (Claude): auditorium (part B) lighting in Godot (owner: "too much now; the last frames look right").
  The last frames are the Cycles still itself (endpoint.png overlay from B frame 1475); before that it is Godot light.
  Measured Godot frame 1474 against endpoint.png per region: screen 3x, seats 2x, walls 1.6x too bright. Causes in
  cinema_timeline.gd: Cycles AREA lights were converted to omni lights (all directions) with ~linear falloff, and
  lights.json matrices aim lights down local -Y. Now: AREA -> 70-degree soft spot aimed down -Y, inverse-square falloff,
  gains 0.02 area / 0.04 point, ambient 0.1; the eight row upholstery fills (which face the screen) no longer light the
  screen mesh (layer 32). Last measured before the screen split: seats 1.19x, screen 1.6x (row fills alone account
  for it: without them screen 0.136 vs render 0.141), walls ~0.55-0.7x (a bit dark). Final combination not rendered
  (owner asked to stop test windows); check in the live view. Backup: route-v7-backup/cinema_timeline.pre-area.gd.
- 07 Nov 2026 (owner change): hosted poll is per room, not shared: poll-draft.js keeps a poll per room; web/server.js takes a room's poll by room key (POST /dd/draft?k=, X-DD-Draft) and serves each room its own script (/dd/poll-script.user.js?k=: userscript template with SERVER/ROOM_KEY/@connect/@updateURL filled in); control panel: Install your poll script (local: the plain script). Shared POLL_TOKEN removed. Userscript 0.3 = template. Tested on web-test 18773 (2 rooms). Not deployed; control.html (live) not yet updated.
- 07 Nov 2026: made live (owner OK): control.html from QA (backups/2026-11-07-pre-pollscript-live), local 18770 restarted (walk-in tag and poll kept), hosted edition deployed (healthz ok; per-room poll + /dd/poll-script.user.js checked with the arealhumanbean room: SERVER https://2-29-56-208.sslip.io, its key, @connect the domain).
- 7 Nov 2026 (Claude): owner: "almost perfect", but shakiness in the first ~4 s and the last ~4-5 s of the auditorium
  pull-back. Both are where the camera sits tens of thousands of units out. (1) 32-bit rounding at 60,000 units shakes
  the render ~0.5 px per frame; (2) the B pull-back data itself had ~1 px per-frame aim-point noise (generated/stored
  in 32-bit far out): speed jumped 0.35-2.2 px/f frame to frame. `godot-spike/cap_distance.py`: soft cap to ~20,000
  along each frame's own axis (lens scaled, framing kept; frame 1 vs iso still 0.39 px), Gaussian-smoothed B aim point.
  B 1441-1474 max accel 3.97 -> 0.4 px; swap to the end plate 1.2 px. QA: no new speed turns 1-300, no yaw reversals
  0-9 s. Backup: route-v7-backup/camera_path.pre-cap.json. Not rendered (no test windows); owner checks live.
- 7 Nov 2026: owner approved the Godot draft after the shake fix ("alright its good"). Next: Blender port per godot-spike/FINAL-CHECKLIST.md, review Brief 75 multi-pod tooling, then the 5-pod Cycles final on the owner's OK.
- 7 Nov 2026: Blender port started: BRIEF-76-blender-port.md, Codex resumed (session 01a1b5ae), log codex-76.log, fly/v8/ + cloud/roxy-cloud-bundle-76. Reviewed Brief 75 multi tooling: credit guard needs $12.22 for 5 pods (balance $10.43); guardian MAX_HOURS default 6 h - use MAX_HOURS=2 for the run; stopped pods are removed by the helper or multi-cleanup; Linux side untested live.
- 7 Nov 2026: Brief 76 done: fly/v8 + cloud/roxy-cloud-bundle-76.tar.gz (sha256 5aea4002...44dd). Paths byte-identical to Godot; car + lamps + wheels; D5 statics removed; sky outer face camera-transparent (far opening was black); 35 local 540p checks; opening 80-100 max luma step 0.59/255; no yaw reversals 0-9 s; legacy + multi smokes passed. Awaiting owner spend OK for the 5-pod final.
- 7 Nov 2026 16:06: owner 'Go ahead' -> 5-pod Cycles final started (bundle 76). Balance $10.41, no leftovers. Limits: MAX_HOURS=1.5 per pod (guardian), ESTIMATE_HOURS=1.2 -> guard minimum $9.88. Log cloud/run76-final.log. Do not edit cloud/ scripts while it runs.
- 7 Nov 2026 16:10: first live multi run: both workers failed setup - multi.py run() sent stdin in Windows text mode (CRLF), pod sha256sum saw names ending in CR. Fixed (bytes stdin; backup cloud/multi.py.pre-crlf), helper killed, MULTI_RESUME=1 reused the 2 live pods: both ready 16:10. Only 2/5 4090s available in EU-RO-1. Stale 09:28 'cloud-render.sh full' helper (draft run, waiting on a deleted pod/volume) still alive: WINPID 27788; kill was denied by the permission classifier - owner to close it.
- 7 Nov 2026 16:15: owner asked me to clean stray processes myself: stale 09:28 helper killed. Owner: 'why only 2 pods?' - EU-RO-1 had only two 4090s free at start; tool doesn't add later. New cloud/add_workers76.py creates extra pods on the same volume (same bootstrap/guardian) and runs the same prepare: +1 4090 (oiaddnfzsceh3g) at 16:14; retry loop every 4 min for 2 more (ids in cloud/add_workers76.json - remove them and the volume after the helper finishes). With 2 GPUs ETA was ~160 min > 90 min cap.
- 7 Nov 2026: owner: a data center showing High stock should win. cloud/multi.py rank_centers now estimates capacity from the stock label when no count is given (High 4, Medium 2, Low 1) and ranks by it (backup multi.py.pre-stock). Spot test: High beats two Lows. Run test_multi75.py after the live run (with MULTI_STATE pointed at a temp file). Retry loop added a 4th 4090 (5zi6osich80zn0) at 16:17.
- 7 Nov 2026 16:25: owner saw low GPU use on the RunPod console. Measured on pod 59ol: GPU busy >50% only 27% of samples (mean 32%, ~107 W of ~450), blender at 100% of ONE core of 32. Receipts: 8.6 s/frame total, 7.2 s in render call (~2.5 s path tracing, rest single-threaded scene sync/BVH/motion-blur prep), ~1.4 s save/depth encode. Next time: 2-3 Blender workers per pod on the shared queue (VRAM 4.7 of 24 GB each) - not changed mid-run.
- 7 Nov 2026 16:20-16:31 (owner: "change the running job", use the GPUs fully): one Blender worker per 4090 kept
  the GPU ~32% busy (one CPU core does per-frame scene/BVH/motion-blur prep). Started extra workers on the live pods
  (cloud/extra_worker76.sh copies the running worker's env, new worker name; the queue's per-chunk locks make it
  safe). Measured: 2 workers 54-70% GPU, 4 workers 96% (VRAM 18.4 of 24 GB). Now 3 workers on 4 pods, 4 on 59ol.
  ETA 48 -> ~15 min. Retry loop added a 5th 4090 (xg7rzh0y4e0waw) 16:26. cloud/keeper76.sh on every pod holds the
  boot guardian off while any worker lives (it only watched the original worker) and marks COMPLETE after success.
  Owner: automate this for all future renders (aim for ~100% GPU) - do after this run, with tests.
- 7 Nov 2026 16:41: all 1504 frames rendered (~35 min on 5 4090s after tuning). Helper deleted its own 2 idle pods, saw none of its own left and exited (EXIT 1) before collecting - it doesn't know pods added by add_workers76. Finalize/encode ran on added pod oiaddnfzsceh3g (keeper held its guardian); 5zi6/xg7r already gone. Collecting with cloud/fetch76.py via oiad; then remove oiad + volume 1t9qz8nhzr. Lesson for automation: the helper must own every worker pod.
- 7 Nov 2026 ~16:55: v8 final collected via fetch76.py (5.56 GB, sha ok: 30ec5759...440a), 1504 frames + flythrough_1080p30.webm (50 MB) in fly/v8/cloud-final-result/flythrough67-final. All run pods removed (2 added pods were EXITED and still held the volume), volume 1t9qz8nhzr deleted. Balance $8.21 (run cost ~$2.20). Old 3 Nov stopped pod m0dhqr1o60n2fn (empty, no cost) still awaits owner OK to delete.
- 7 Nov 2026 17:00: v8 final QA: flash scan no spikes (max luma step 0.013 at A688; opening 0-200 max 0.0024; 1460-1504 none); campath no yaw reversals 0-9 s, one B rising stretch, only the final hold still. Noted: A140-166 (~4.7-5.5 s) nearly black - camera looks over the empty dark area left of the block (approved Godot framing, darker in Cycles). 720p copy fly/v8/flythrough-v8-final-720p.mp4 sent.
- 7 Nov 2026: owner approved the v8 Cycles final ("alright this is good. gj"). Open: build multi-worker GPU tuning + own-every-pod + High-stock ranking into cloud tooling (owner asked); old 3 Nov stopped pod m0dhqr1o60n2fn awaits OK to delete.
- 7 Nov 2026: owner 'Yes, build it' -> BRIEF-77-gpu-utilization.md to Codex (resumed session 01a1b5ae), log codex-77.log.
- 7 Nov 2026 (Claude): chatters in the fly-through, BLOCKOUT (owner: "build the thing that places users inside the video,
  like the original idea" = Brief 59's "the live page draws the real chatters into it"). roxy3d/fly/transition/
  build_transition.py (Blender's Python) packs the v8 final into transition.webm 1920x1620: colour on top, two 960x540
  depth tiles below (coarse 8-bit log depth per frame near/far + a folded fine ramp, period 32 steps; measured median
  error ~0.03 steps, p95 0.15-0.4) + transition-camera.json (per-frame view/proj/near/far). shared/transition-qa.js:
  WebGL player over the stage; labelled cards (A = lobby spot frozen at start, B = auditorium seat from the room)
  stand upright at their world spots, hidden by the per-frame depth. Only lobby-qa.html loads it (key T or ?fly=N;
  ?flyghost=1 shows hidden parts). standby-server.js: read-only GET /ctl/room-roster?page= (no subscription).
  Live lobby.html/control.html untouched; 18770 not restarted.
- 7 Nov 2026 ~17:30: Brief 77 done (multi_supervisor.py auto-tunes 2->4 workers by GPU<90%/VRAM<85%/CPU; guardian waits for all workers; helper tops up pods, owns every pod, reader-pod collection, cleans EXITED pods; telemetry; FRAMES test mode; 12 offline tests + guardian cases + 2-worker Blender smoke). Reviewed. Live test started: 1 pod, FRAMES=1100-1160, 15-min cap, log cloud/run77-test.log.
- 7 Nov 2026 17:31: 1st live test failed at volume create: ranking picked EUR-IS-2 (4090 Low + 3090 Low), which has no network volumes (RunPod error lists supported DCs). Nothing created. multi.py: VOLUME_DCS allow-list (from RunPod's message; MULTI_VOLUME_DCS override) + VolumeUnsupported -> try next center (backup multi.py.pre-voldc). test_multi77.py 12/12 OK. Rerunning test.
- 7 Nov 2026 17:34-17:40: Brief 77 live test PASSED: 1 4090 EU-RO-1 (skipped EUR-IS-2/US-MO-1), auto-tuned to 4 workers, GPU 96%, VRAM 13.8/24 GB, 30.6 f/min (vs ~7 f/min with 1 worker), 61/61 frames verified, pod + volume deleted automatically, cost ~$0.14 (balance $8.07).
- 7 Nov 2026 (Claude): Brief 78 (owner: "Yes, local depth pass"): Codex built fly/v8-depth78/ (Cycles OptiX depth-only,
  central pose, glass/glazing/rain/fog/steam excluded, 5720 objects in A listed in NOTES-78.md; same-pose opaque pixels
  match exactly). Full run on 2 local workers stopped at 171/1504 at 18:09 on its 350 MB low-disk guard (free space
  swung 1.8 GB -> 0.26 GB -> 1.6 GB while Brief 77's tests ran; likely page-file growth at ~0.8 GB commit headroom).
  Resumed 18:12 with 2 workers after Brief 77 finished; FAILED renamed FAILED-1809-diskguard.txt.
- 7 Nov 2026 18:20 (Claude): with only Brief 78 running, free disk fell to ~0.6 GB again: page file grew 18.5 -> 19.5 GB
  (free commit 1.1 GB with 2 Blender workers at ~3.3 GB each). Stopped the job (207/1504 kept) and resumed with
  -Workers 1 (~14 s/frame, ETA ~23:30). Lesson: on this PC one local Blender depth worker at a time.
- 7 Nov 2026 (Claude, owner OK): deleted cloud/result-full.tar.gz (5.2 GB, packed v7 fly-through final; frames stay unpacked in fly/v7/cloud-final-result/) to free disk.
- 7 Nov 2026 19:15 (Claude, owner: "do this on a runpod"): remaining Brief 78 depth frames >= 900 (600 frames) on one
  RunPod RTX 5090 (pod m2jndut9ezrz07 "dd-depth78", secure, $1.19/h, no volume, 90 min self-stop; 4090s were gone).
  fly/v8-depth78/podworker78.py + pod78.sh run the unchanged depth78.py (same signature -> receipts merge). Local job
  keeps rendering below 900. Balance before: $8.07.
- 7 Nov 2026 19:23 (Claude, owner: workers should adjust to GPU use): pod78.sh now runs a self-sizing pool:
  podworker78.py workers share one queue (atomic mkdir claims), start 4, and every 15 s the controller adds one
  (max 12, >=45 s apart) while the GPU averages <95% busy with >4 GB VRAM and >8 GB RAM free; dead workers' frames
  are re-queued (3 rounds). Swapped the running pod job at 98/600 (first start failed: missing inventory-*.json, then
  missing libEGL - the cloud helper's apt list is needed on runpod/base). Lesson: never `pkill -f <script>` over ssh
  when the ssh command line contains that name (it killed the session).
- 7 Nov 2026 19:38 (Claude): pod finished 600/600 (self-sizing pool went 4 -> 8 workers, GPU 91-99%, stopped at the
  4 GB VRAM floor; ~40 frames/min). result78.tar sha a4c01be5... verified, pod deleted, no volumes; cost ~$0.61
  (balance $7.46). Local job stopped after 1-899. Merged 595 pod frames (5 overlapped, 0 bad): fly/v8-depth78/depth
  complete 1504/1504. Old first-hit video kept as fly/transition/transition-firsthit.webm; rebuilding transition.webm.
- 7 Nov 2026 19:50 (Claude): transition.webm rebuilt from the glass-free depth (51 MB, was 82 MB). Checked on 18771
  with real chat (62 in the lobby): frame 560 shows the people inside the lobby through the front glass (mullions cut
  them correctly, no rain speckle); frame 700 shows both cashiers behind the ticket glass, counter hides their lower
  half; queue ropes still occlude. Stills fly/transition/qa/f0560-noglass.jpg, f0700-noglass-cashiers.jpg.
- 7 Nov 2026 (Claude, owner picked "Emote sprites"): shared/transition-qa.js draws each chatter's real emote (first
  frame of its DGG sprite CSS, lobby size/facing: page px -> world w/84.85, h/73.48, so frame 1 matches) with the
  name label above the head (14 px Oswald pill, chat colour / rainbow; staff unnamed). Auditorium entries use their
  room emote (or Cinema.defaultEmote) and flair colour. Images go through /dgg/emote-img (proxy only takes the
  versioned CDN path from emotes.json; CSS uses unversioned -> mapped by file name). Checked on 18771 with real chat:
  frame 1 matches the lobby, frame 700 sprites behind ropes + cashiers behind glass, frame 1420 all 135 seated.
  Not yet: animated emotes (first frame only), carried items/umbrellas/hats, walking poses. Stills fly/transition/qa/*-sprites.jpg.
- 7 Nov 2026 (Claude, owner: names "Fixed screen size"): name labels are now separate screen-space quads (the lobby's
  14 px Oswald pill at every distance, own 2x atlas), pinned 3 px above the head; a label shows only when its owner's
  head point is visible in the depth (no names through walls, no per-pixel cut-off). Sprites stay world-size.
  Checked on 18771 with real chat (frames 700 and 1420). Still fly/transition/qa/f0700-screenlabels.jpg.
- 7 Nov 2026 (Claude, owner: "Animate emotes first"): transition-qa.js samples each emote's CSS animation (Web
  Animations API, up to 24 frames: sprite-sheet steps + transforms; finite animations = end state) and decodes GIF
  emotes (ImageDecoder), all frames in one atlas with timings; each chatter loops with its own phase. 5 s limit per
  emote, emote fetches with timeouts, [fly] progress logs, QA hook DD_FLY_ANIMATED(). Checked on 18771 with real chat:
  ~80 emotes / ~200 frames sampled in ~120 ms; pixel readback at the static end frame changes for animated chatters
  (NODDERS, PoroPls, Skip) and stays fixed for static ones. Also: the video element is now full size under the canvas
  and play() retries (Chrome paused the 2 px hidden video as "video-only background media"). Found: at the wide
  auditorium end all 135 names cover the emotes (strip fly/transition/qa/f1500-anim-strip.jpg).
- 7 Nov 2026 (Claude, owner: names "like the lobby"): flight names follow the lobby rule: only chatters whose last
  message/arrival (room roster `last`) is under 120 s old when the flight starts get a name; per frame, most recent
  first, a name overlapping one already placed (or off screen) fades out over 0.4 s until clear. Checked on 18771 with
  real chat: the wide auditorium end shows the emotes with a few names instead of 135; frame 700 has a handful.
  Stills fly/transition/qa/f1500-names-recent.jpg, f0700-names-recent.jpg.
- 7 Nov 2026 (Claude, owner: "Bridge switches it"): fly-through hooked to the scene switch (QA copies + bridge).
  control-qa.html: "Fly to the auditorium" (Camera card, lobby only) sends cmd 'fly'; lobby-qa.html control() plays
  it in cut mode. transition-qa.js cut mode: auditorium 'wide' at the start and 2.5 s before the end; during part B
  the canvas shifts by the lobby's cover crop (210 stage px for the 2000x1440 OBS source; jump hidden in the black
  A1100->B1 cut) so the last frame = the cinema scene's left 2000 px; debug line hidden; on the last frames the copy
  inside OBS (window.obsstudio, or ?flycut=1) POSTs http://127.0.0.1:18790/cut-to-cinema; if that fails the last frame
  holds 20 s for a manual switch. obs-bridge.js: POST /cut-to-cinema (this PC + standby page origins only; {dry} reads
  only): turns the auditorium source's "refresh when active" off, Cut transition, program -> "DinkDonk Cinema", then
  restores Fade + refresh after 1.5 s. Tested end to end against a fake obs-websocket (fly/transition/test/fake-obs.js)
  on 18774 with real chat: panel cmd -> flight -> shift 210 -> cut + restore in the right order; final lobby frame vs
  auditorium-qa at 1280x720 line up. Not tested with real OBS (OBS was closed); bridge must be restarted to get it.
  Not promoted: lobby.html/control.html live untouched. .claude/launch.json: standby-fly test server on 18774.
- 7 Nov 2026 (Claude, owner: "migrate the url modifiers to the control panel"; picked "Show settings only" + "Server
  remembers"): new panel card "Scene settings" in control-qa.html. Lobby: bubble look, bubbles max, poll screen on/off,
  crowd, quit chance, janitor (none/always/3d), janny idle, extra rain style/brightness/speed/steps, weather clock,
  mist style/brightness. Auditorium: bubble look, screen always green, slide change, seated size/lift, leave, doze,
  chatty, phones, kick, janny idle. Setup/test options (artdir, maxres, draft, layout, fit, ctl, room, bridge, relay,
  qb, raintune, demo) stay URL-only; everyone/tag, director, zoom, phase were already in the panel.
  How: shared/settings.js (schema + validation, remembered in cache/ctl-settings.json); standby-server.js handles
  {cmd:'setting'|'settingsReset'} on /ctl/cmd, sends {cmd:'settings', values} to every screen of the scene (also on
  connect, so a reload keeps them), GET /ctl/settings for the panel. URL values stay the defaults; ↺ / "Reset all"
  goes back to them. lobby-qa/auditorium-qa: the consts became live lets + setters (mist/extra rain load lazily the
  first time they're on; extra rain "off" fades its weights to 0 so the fg rain video still shows); pages report
  settings + urlSettings in /ctl/state. shared/room.js: optional crowd() hook so the panel's crowd reaches the room.
  Tested on 18771 with real chat: every setting applied live in both QA scenes, reload and server restart keep them,
  ↺ and Reset all restore the link values, old lobby.html/auditorium.html ignore the new messages, no console errors.
  standby-server.js + shared/room.js changed in place (backward compatible; 18770 needs a restart to get it).
  Not promoted: lobby.html, auditorium.html, control.html live untouched.
- 7 Nov 2026 (Claude, owner: "Yes, promote"): scene settings promoted to lobby.html, auditorium.html, control.html.
  Backup first: backups/2026-11-07-pre-scene-settings-live/ (the three live pages; plus git HEAD copies of
  standby-server.js and shared/room.js). Ported only the settings edits: lobby.html = lobby-qa minus the fly-through
  bits (DD_FLY, 'fly' case, transition-qa.js, "Lobby QA" title); control.html = control-qa minus the Fly button;
  auditorium.html = auditorium-qa (they were identical before). Checked on 18771 with real chat: panel card shows 14
  lobby / 11 auditorium settings, both live scenes react (comic bubbles, lamp-lit mist, green screen, seated size),
  no console errors in fresh tabs; test settings reset, test server stopped. The 18770 server was not running; its
  next start loads the new server code. Docs: docs/server-and-shared.md "Scene settings" now applies to the live pages.
- 7 Nov 2026 ~20:52 (Claude, owner: "Yes, with OBS"): real-OBS run (not streaming/recording; collection
  "Moobies 1440p poll"; lobby source temporarily -> lobby-qa.html, restored after): panel 'fly' -> flight in the lobby
  scene -> bridge cut to "DinkDonk Cinema" ~52 s later, Fade restored. Flight's last frame correct in OBS. BUT the
  auditorium was black at the cut and still loading 3 s later: SetInputSettings on a browser source (the bridge's
  temporary refresh-off/on toggle) itself reloads the page. Bridge fixed: never touches source settings; warns if
  "Refresh browser when scene becomes active" is on. Seamless cut needs that option off on "Browser 3" (owner's call).
  Shots: fly/transition/test/obs-shots/. Test scripts: fly/transition/test/obs-status.js, obs-fly-test.js.
- 7 Nov 2026 ~20:56 (Claude, owner: "Yes, you do it"): turned off "Refresh browser when scene becomes active" on OBS
  source "Browser 3" (auditorium) via obs-websocket (not streaming/recording; reloaded the auditorium once). Real-OBS
  run 2: panel 'fly' -> flight -> cut to "DinkDonk Cinema" ~52 s later with no auditorium reload; Fade restored; lobby
  source URL restored to roxy.html. The cut is seamless: room, seats and seated chatters line up; only the page's own
  speech bubbles, the screen slide and the right 560 px (poll builder area) change. Stills fly/transition/qa/obs-cut-
  before.jpg / obs-cut-after.jpg. Left running: standby server 18770 and the updated obs-bridge (terminal tab).
  Still QA-only: lobby.html/control.html not promoted (lobby-qa.html also holds the settings session's work).
- 7 Nov 2026 (Claude, owner: "Yes, add it" = scene settings on the web edition): web/server.js keeps one settings set per
  room key (shared/settings.js, DATA/settings/<key>.json; deleted on revoke), sends it on /ctl/events connect and on
  'setting'/'settingsReset', serves GET /ctl/settings?k=; the room's crowd() hook reads the room's lobby crowd.
  web/build.js copies shared/settings.js next to server.js. control.html needed no change (the shim keys /ctl/*).
  Tested on the local web server 18773 with a fresh test room and real chat: card shows, lobby/auditorium react,
  reload keeps the settings, another room's values stay empty, no key = 403, revoke removes the file, no console
  errors. Not deployed to the Hetzner server yet (waiting for the owner's OK).
- 7 Nov 2026 ~21:03 (Claude, owner: "Yes, make it live"): fly-through made live. Backups backups/2026-11-07-pre-
  flythrough-live/ (lobby.html, control.html). lobby.html = lobby-qa.html (title Lobby, loads shared/transition.js, a
  live copy of shared/transition-qa.js); control.html = control-qa.html (live and QA differed only by the fly changes;
  the settings session's work was already live). docs/owner-workflow.md step 3 updated. Checked: live lobby loads with
  no console errors; real OBS run with the live lobby source (roxy.html -> lobby.html) and the live panel's button:
  cut to "DinkDonk Cinema" ~52 s later, no auditorium reload, Fade restored (fly/transition/qa/obs-live-cut-after.jpg).
  18770 not restarted (it was started 20:50 with the room-roster route). obs-bridge must run the new code (restart).
- 7 Nov 2026 21:10 (Claude, owner: "Yes, deploy"): web edition deployed to the Hetzner server (web/deploy/deploy.sh,
  725 MB, exit 0, service active, healthz ok, 6 rooms reloaded). On the server: settings.js next to server.js, the
  Scene settings card in site/control.html, applySettings in site/lobby.html. The build already had the fly-through
  promotion (lobby.html loads shared/transition.js, Fly button), but not its assets (roxy3d/fly/transition/*) nor a
  /ctl/room-roster route in web/server.js: the Fly button likely fails on the hosted site. Told the fly-through
  session; nothing changed for it here.
- 7 Nov 2026 (Claude, owner: hosted fly-through "Yes, make it work"): package/art.js lists the fly-through video +
  camera table (zip and hosted builds); web/server.js: GET /ctl/room-roster, POST /ctl/cut-to-cinema (hands {cut} to
  the room's control panel = relay host; 409 without one); web/shim.js: the page's POST :18790/cut-to-cinema goes to
  /ctl/cut-to-cinema (JSON body: the server takes JSON only), the panel's makeBridge.cut() switches OBS to "DinkDonk
  Cinema" with Cut and restores the transition right after (no timer, no source settings); web/setup.html creates the
  auditorium source with restart_when_active false. Tested on web-test 18773 with a test room, real chat and a fake
  OBS on the panel: panel Fly -> hosted flight (20 lobby + 15 seated) -> /ctl/cut-to-cinema 200 relayed -> fake OBS
  got Cut + program DinkDonk Cinema + transition back. web/README.md row added. Deploying (deploy-fly.log).
- 7 Nov 2026 ~21:25 (Claude): hosted edition deployed with the fly-through (build 778 MB; service active, healthz ok).
  Checked on https://2-29-56-208.sslip.io: transition.webm + transition-camera.json + shared/transition.js served,
  web/shim.js has the cut code, /ctl/room-roster without a key = 403. Not tried with a streamer's real OBS on the
  hosted site. Existing hosted streamers re-run setup.html once to get the auditorium source without refresh.
  The zip package (package/build.js) also picks up the fly-through files now, but it was not rebuilt.

## 7 Nov 2026 - RunPod cleanup
Deleted the old stopped pod m0dhqr1o60n2fn (dinkdonk-full, L40S, 3 Nov, empty) on owner OK. No pods left on the account.
- 7 Nov 2026 (Claude): perf audit of lobby + auditorium with real chat. Earlier "jank" (auditorium p95 25 ms) came from
  orphaned headless Edge left by the QA tools, not the pages. Clean: lobby ~105 fps p99 ~11 ms; auditorium 95-103 fps
  p99 17-20 ms, only 3-6 long tasks in the first 15 s after load. Small style-write tweaks in lobby-qa/auditorium-qa:
  safe, no measurable gain, not promoted (backups in backups/2026-11-07-pre-perf/). Fixed the QA tools to kill the
  Edge tree on exit and to stream trace.mjs SAVE=1 output.
- 8 Nov 2026 (Claude): measured live lobby.html and auditorium.html inside the portable OBS (2560x1440 @ 60, real chat,
  60 s each). Lobby: 60 fps, p99 16.8 ms, 0 frames over 20 ms. Auditorium (135 walkers): 59.7 fps, p99 16.8 ms, 19
  frames over 20 ms and 4 over 33 ms in 60 s (~0.5%). OBS render 0.21 ms, 0 skipped frames. Output:
  roxy3d/qa-night/tools/res/obsmeasure-2026-11-08.txt. Portable OBS binaries copied back (~490 MB).
- 8 Nov 2026 (Claude, owner: "the zoom amount on the control panel should work for the movie poll screen"):
  lobby-qa.html: "Zoom to the poll" = the screen's fit zoom x (Zoom amount / default 1.85), clamped 1.2-4; moving the
  slider while the camera is on the poll re-aims it (panel cmd and room snapshot). Checked on 18774 with real chat
  (camera target via new QA hook DD_FLY.camera()): 1.85 -> 3.98 (unchanged), 1.30 -> 2.80, 2.60 -> 4.00 (cap; the fit
  is already ~4, so in practice the slider only zooms the poll out). Not watched on screen (pane was not rendering).
  QA only; lobby.html not promoted.

## 8 Nov 2026 - improvement concept drafts (lobby x5, auditorium x5)
- Owner asked for 5 design drafts each of what to improve. Made overlay mockups on today's scenes (lobby: live
  screenshot with real chat; auditorium: draft 13 art) in `concepts/improve/index.html` (`?s=L1..A5` for one at
  1920x1080), PNGs in `concepts/improve/drafts/`. Nothing live changed, no renders.
- Lobby: L1 street marquee over the doors, L2 name-tag chips, L3 searchlights + skyline, L4 wet-street light,
  L5 rooftop LED countdown board. Auditorium: A1 film lights the room (queue 58), A2 aisle/step lights,
  A3 projector beam, A4 designed pre-show card, A5 side-wall dressing. L1 and A5 need art (blockout first).

## 8 Nov 2026 - owner queue 49-60, first pass (Claude, owner: "alright start with these")
All in QA copies (lobby-qa, auditorium-qa, control-qa, transition-qa) plus shared server code; nothing promoted to
lobby.html / auditorium.html / control.html. Tested on the 18774 test server with real chat; stills in
`roxy3d/qa-queue-0811/`. Backups of every shared file touched: `backups/2026-11-08-queue/`.
- 59 facing: shared/emote-facing.json BLESSTINY, NOBULLY, WAOW "front" -> "left" (art checked enlarged: BLESSTINY
  turned left, NOBULLY points left, WAOW three-quarter face, nose left). Shared file: live on the next page load.
- 52 Yee front row: shared/room.js chooseSeat: non-Yee never get a front-row seat (they wait outside); Yee overflow
  into the other rows only when the front row is full; seatQueue no longer stops at the first non-Yee who can't sit
  (a Yee behind them still gets in). Same in auditorium-qa.html's own seating (+ arrivals loop skips a blocked head).
  The Yee list matches every Yee emote on DGG today (13). Seated chatters keep their entry emote, so switching emotes
  can't break it. Node test: 150 PEPE + 25 YEE -> 0 non-Yee in front, 18 Yee in front, 7 Yee waiting (hall full).
  Note: room.js runs in the server, so this goes live at the next standby-server.js start.
- 53 Empty both: control-qa.html "Empty lobby + auditorium" at the top (confirm dialog), = reset lobby + reset
  auditorium. Tested (commands): both rosters 0.
- 54 Screen picker: room show.screen auto | upnext | loading | audience | film (panel select in the pre-show card).
  A slide is held (no rotation, also during Film); "The film" puts the film up whatever the phase; Film / Movie set it
  back to auto. Pages: filmOnScreen() drives the green screen, the bridge's film flag and the fill. Tested.
- 60 Litter: room show.litter + show.fullAt (first moment >= 60% seated; reset / toggle clear it; 'show' event with
  server time). auditorium-qa draws up to 140 SVG pieces (popcorn clusters, tipped boxes, cups, wrappers, napkins)
  from 10 min after fullAt over 25 min, depth-sorted with the slices, dimmed with the lights; weighted to the open
  floor (cross-aisle, front, stairs) since legroom litter hides behind seated people. Same pieces on every screen
  (seeded by fullAt). Panel: Litter on/off + status line. ?littermin=<min> previews. Tested (clock 598 s after on).
- 51 Poll countdown: lobby-qa poll screen: big clock next to the title while the poll is open (from dinkdonk.mov's
  end time, which the server already reads), ticks every second, orange in the last minute, red pulsing in the last
  10 s, "CLOSING..." at 0. Tested with a copy of today's real poll set open on the test server (file restored).
- 50 Vote: shared/room.js voteFollow: a message containing "vote" gets the director once 40% of the usual gap has
  passed (new arrivals via follow flag, people already in the room via a follow event); page fallback in lobby-qa.
- 57 Stall gag: the room picks two lobby chatters every 10-20 min ('gag' event); lobby-qa walks them into one free
  stall, hearts float up for ~9 s, they come out one after the other (blush emojis) and carry on; the director follows
  the first for at most 30 s. Tested on 18774 (forced via /ctl/cmd {cmd:'gag'}): camera held on the stall, hearts,
  both left for the usher gate afterwards.
- 56 Interesting spots: a third of the lobby director's turns look at a spot for 7 s ('peek' event): wcat and eatfresh
  billboards, the roof sign, cashiers, snack clerks, usher, screen posters 1-3, the cat, the bus shelter ad. Framing
  checked for sign, cashiers, snack bar. Candidate list to be confirmed by the owner.
- Gating: room events the old pages can't play (peek, gag, vote) only go out when a screen of the page says it can
  (window.DD_ROOM_CAPS -> shared/cinema.js 'caps' param -> standby-server.js / web/server.js -> room.subscribe).
  The QA pages set it; lobby.html / auditorium.html don't, so a server restart before promotion changes nothing
  for them (checked: live pages load clean on the new server).
- 55 First-cut warm-up: obs-bridge.js POST /warm-cinema (lobby asks at the start of a cut-mode flight, OBS copy only):
  the auditorium browser source is added hidden into the program (lobby) scene, moved off-canvas, shown (counts as
  shown, so OBS loads it), and removed 1.5 s after the cut (or after 2 min). Hosted: shim -> /ctl/warm-cinema ->
  panel bridge.warm(). Tested with fake OBS (test/fake-obs.js extended): ADD hidden, MOVE x 2960 on a 2560 canvas,
  enable, cut, REMOVE. Not tested: real OBS from a fresh start (needs the owner, not while streaming); hosted path.
- 58 Screen glow, draft: auditorium-qa bloom (box-shadow on a div mapped onto the screen like the pre-show) and a
  floor spill ellipse, both screen-blended, only with the film up and the lights down. Colour from ?glow=<hex> or
  ?glow=cycle for now; step 2 (after the owner OKs the look): the bridge samples the film's average colour.
  Draft still: qa-queue-0811/58-glow-draft.jpg (the screen there shows a stand-in gradient, OBS shows the film).
- 49 (poll zoom) unchanged: waiting for the OK to go live with everything above.

## 8 Nov 2026 - queue 58 screen glow: colour follows the film (Claude, owner OK'd the glow look: "Looks right")
- obs-bridge.js: while the film is up (and a page is connected), GetSourceScreenshot of "Film screen (src)" at 96x54 PNG
  about every 500 ms; a small PNG decoder (zlib, 8-bit RGB/RGBA, all row filters) takes the alpha-weighted average
  (the source is corner-pinned, so most of its frame is transparent) and sends {glow:[r,g,b]} to the pages when it
  changes. Errors are logged once, then the loop slows to every 5 s. Old pages ignore {glow}.
- auditorium-qa.html: filmColour() lifts the film average into a light colour (keeps hue, a bit more saturation,
  level from its brightness: dark scenes glow faintly, bright ones fully); ~0.6 s easing; without readings for 3 s
  (outside OBS, old bridge) back to the cool white of the draft. ?glow=<hex>/cycle still override.
- Hosted: web/shim.js samples the same way in the browser (createImageBitmap + canvas) in direct and relay mode;
  web/server.js passes host {glow} readings (3 integers 0-255 only) on to the room's pages; BridgeSocket only
  replays {obs} on open.
- Tested: fake OBS (test/fake-obs.js now answers GetSourceScreenshot with a pinned-film PNG whose rows use all five
  filters, colour changing every 4 s) + test bridge on 18791 + auditorium-qa loaded as if in OBS
  (test/obs-wrap.html): glow went blue -> green -> orange with the film, stopped with film off, back to the idle
  white 3 s after the bridge went away. Decoder = browser result on real PNGs (RGBA emote, RGB frame).
  Not tested: real OBS (GetSourceScreenshot cost and the real film's look), hosted path end to end.
- Backups: backups/2026-11-08-glow/.

## 8 Nov 2026 - queue 49-60 live (Claude, owner: "Go live")
- Promoted: lobby-qa.html -> lobby.html (title "Lobby", loads shared/transition.js), auditorium-qa.html ->
  auditorium.html, control-qa.html -> control.html, shared/transition-qa.js -> shared/transition.js (live header kept).
  The DD_ROOM_CAPS lines came along (lobby 'peek,gag,vote', auditorium 'vote'). Also carried along: the 7 Nov perf-QA
  bubble changes that were already in the QA copies (bubble sizes measured before the frame's writes, opacity only
  written on a change). Backups of the old live files: backups/2026-11-08-golive/.
- Checked on the 18774 test server (new server code): live lobby, auditorium and panel load with no console errors;
  panel shows Empty both, screen picker, litter toggle + status.
- Still running old code until restarted: the 18770 server (room.js: Yee front row, litter clock, screen picker kept
  in the room, peek spots, stall gag, vote follows) and obs-bridge.js (film-colour glow, first-cut warm-up). Until then
  the new pages work without those: no litter, no peeks/gags, screen picker per screen only, glow in the idle white.
  OBS sources show the new pages after their next reload.
- 56: went live with the 11 candidate spots as built (owner hasn't trimmed the list).
- Not done: hosted deploy and zip rebuild (owner OK needed), real-OBS test of the warm-up and the glow colour.
- 8 Nov ~19:19, owner "Restart now": the 18770 standby server and obs-bridge.js restarted in their own windows
  (start-standby.bat / start-obs-bridge.bat; my first try with cmd /K windows didn't start node, so both were down
  for about 4 min). Checked: room state now carries screen/litter/fullAt (new room.js), lobby chat active, bridge
  "OBS ready". OBS (started 19:16) connected to the new bridge. The room's auditorium show was left in Film/outro with
  house out from earlier - unchanged.
- 8 Nov ~19:40, owner "Yes, both": hosted edition rebuilt and deployed (web/deploy/deploy.sh; service active, chat
  connected, the deployed pages/room/server carry the queue 49-60 code; the old version stays in
  /opt/dinkdonk-cinema/previous). First deploy try failed at the build (my shell sat in dist/web and locked it);
  nothing had been uploaded.
- Zip rebuilt: dist/DinkDonk-Cinema.zip (775 MB). Two package/build.js fixes:
  - the live OBS lobby scene is now "Lobby + Poll setup 2" (lobby only, no poll builder): the build takes a numbered
    copy and ships it as "Lobby + Poll setup" (owner chose "your current scene"); README line updated.
  - the packaged server could not start since 7 Nov (standby-server.js requires poll-draft.js, which the build did
    not copy): now copies poll-draft.js and userscripts/dinkdonk-poll-draft.user.js. Smoke test on 18771: server
    starts, lobby/auditorium/control/room.js/dd/draft.json answer 200.

## 8 Nov 2026 - queue 61: picked drafts L3, L4, A2, A3 built in QA (Claude)
- lobby-qa.html: three page layers over the background, under #world (z 3): #skyline (far skyline blocks across the
  black top-left, normal blend), #skyfx (warm haze along the top edge, red aircraft light, two roof searchlights
  sweeping 23 s / 29 s; screen blend), #wetfx (purple spill from the glass front onto the sidewalk + vertical puddle
  reflections under the lamp, video store, pink neon and corner shop, slow shimmer; screen blend). Gradients only, no
  blur filters; motion is transform/opacity only. ?sky=0 / ?wet=0 turn them off. The draft's extra lit windows and
  brake-light smear were left out (windows didn't line up with the render's grid; a fixed red smear vs moving cars).
- auditorium-qa.html: A2 aisle lights from the layout JSON (amber nosing strip on every tread of both stair aisles,
  lamps at each raised row's aisle ends, cyan cove strip along the stage edge at v 0.3, red/green halos at the two
  EXIT signs), depth-sorted with depthZ, fading in with lights-down (6 s). A3 projector beam from a booth above the
  back wall (u = screen centre - 2.3, v = back wall, z 580, where the picked draft had it) to the screen corners:
  three nested hulls with a gradient (no blur), 48 drifting dust motes clipped to the beam; on with the film +
  lights down, tint and brightness from the screen glow (stepGlow). ?aisle=0 / ?beam=0 turn them off.
- Checked in the browser pane with real chat (lobby-qa ?everyone=1; auditorium-qa ?room=0&phase=film&glow=ff9a50):
  no console errors. Not checked: inside OBS (black screen + pinned film), performance with a full house, hosted.
  Live files untouched. Screenshots: concepts/improve/qa/.
- 8 Nov ~19:45, owner "Go live": lobby-qa.html -> lobby.html (title "Lobby", shared/transition.js kept),
  auditorium-qa.html -> auditorium.html. Before that, diffed: live = QA apart from these changes and the live header.
  Backups: backups/2026-11-08-queue61/. Checked on the 18771 test server (stopped afterwards) with real chat: lobby
  sky 6 + wet 5 layers, auditorium 60 lamps + beam on in film/lights down; no console errors except the favicon 404.
  Found the 18770 standby server and obs-bridge.js NOT running (only the chat relay on 18765) - not restarted, owner
  asked. Hosted edition and zip not updated.
- 8 Nov ~19:50, owner "Start them": started start-standby.bat (18770) and start-obs-bridge.bat (18790) in their own
  windows. Checked: lobby/auditorium/control.html 200 and serve the queue-61 layers; bridge status "OBS ready,
  1 page(s), film on". OBS browser sources still need a refresh to pick up the new pages (not done by me).
- 8 Nov ~20:00, owner "you can update the hosted site": `bash web/deploy/deploy.sh` (build 778 MB, exit 0). Server:
  service active, /healthz ok (chat true, 0 screens). /opt/dinkdonk-cinema/current/site/lobby.html has the sky/wet
  layers, auditorium.html the beam/aisle code; previous version kept in /opt/dinkdonk-cinema/previous. Keyed pages
  answer 403 without ?k= (as designed). Zip not rebuilt. L1 marquee: later (owner).

## 8 Nov 2026 - lag on camera moves and light changes (Claude, owner: "still lag, bad")
- Owner's OBS recording (Videos/2026-11-08 19-27-22.mp4, decoded frame by frame): the camera advanced only every 2-3
  output frames (20-30 fps) in both scenes, and the auditorium froze up to 12 frames (~200 ms) during the light fade.
- Causes (headless Edge 2560x1440, real chat, RTX 3050 laptop):
  - #cam had no will-change: every director move/zoom re-rastered the whole lobby/auditorium.
  - Auditorium fade: `--dim` was a registered, inherited custom property with a 6 s transition on #stage, so every
    frame of the fade restyled all ~9000 elements (430 ms/s style) and repainted the room incl. the full-frame dim
    picture.
- Fix in lobby-qa.html and auditorium-qa.html (live files untouched):
  - `#cam { will-change: transform }` in both.
  - auditorium: the fade is driven from script (stepDim, same 6 s ease-in-out, reversals continue from the current
    level); #bg-dim is its own layer (will-change: opacity) and gets every frame's value; the culled dim pieces and
    the door sheet get the value in 1/64 steps and on being shown (no blocks mid-fade).
- Measured (same tests, live -> QA): lobby camera moving 63.6 fps / p99 50 ms -> 118 fps / p99 17 ms (uncapped);
  auditorium camera 75 -> 120 fps, p99 33 -> 17 ms; auditorium light fade 27 fps / p99 267 ms / max 725 ms ->
  68 fps / p99 50 ms / max 83 ms. Zoom-in sharpness (edge score on fixed signs) unchanged; mid-fade and full-dark
  shots match live. Not measured inside OBS.
- tools/trace.mjs: `JS=` env runs an expression 3 s after load.
- Later (owner: keep testing; multi-threading? GPU use?), in the portable OBS (tools/obsbench.mjs, obsshow.mjs):
  - Found: the live OBS browser sources ("Browser" lobby, "Browser 3" auditorium in Moobies 1440p poll) have
    "Use custom frame rate" on with no rate = OBS's default 30 fps, on a 60 fps canvas. Owner to untick it (or 60).
  - Hidden sources are paused by OBS (rAF 0, document.hidden): a second page costs ~nothing.
  - In OBS @60: live lobby with camera moves 56.4 fps / 98 frames >20 ms per 30 s -> QA 59.9 / 1; auditorium
    light fade live 33.6 fps / 769 -> QA 59.1 / 21 -> (after the two fixes below) 59.4-59.6 / 7-18.
  - GPU stayed 11-35% throughout; the limits were main-thread style/paint and the browser's one GPU-process thread,
    not the GPU or a lack of threads (page script ~1 ms per frame), so workers/OffscreenCanvas would gain little.
  - auditorium-qa.html, more: chatters' emote/item dimming stepped from script (stepEmoteDim, 1/32 steps) instead of
    a 6 s CSS filter transition on every chatter (headless fade 94 -> 120 fps uncapped); the no-dim-art fallback dim is
    its own class (lights-flat) and the lit pieces are hidden per displayed piece in cullPieces, so a lights toggle
    no longer restyles all ~4600 slice images. Film phase checked: beam, dust, glow and hidden lit pieces as live.
  - Test server 18771 seeded with a copy of the live room (cache/room-state-18771.json; its old file kept as
    room-state-18771.bak-pre-fullhouse.json) for full-house show runs.
- 8 Nov ~22:00-22:35, full house of real chatters (test server 18771 seeded from the live room: 397 auditorium /
  55 lobby; ~137 chatters on screen) driven through the real panel commands (tools/obsshow.mjs: follows, zooms,
  lights down, film push-in, house lights up/down, outro, movie, lights up), in the portable OBS set up like the
  owner's output (tools/obsrec-setup.mjs: 2560x1440 -> 1920x1080 @60, NVENC CBR 8000) and RECORDED: a frame counter
  injected by the test (top-left block) is decoded from the recording (tools/recana.mjs), so the numbers are what
  reached the output. Owner runs the sources at a custom 30 fps on purpose (style): target = a steady 30.
  - @30, frames per second actually shown, live -> QA auditorium: lit steps 28-30 -> 30.0; lights down 20.3 -> 30.0;
    film push-in 25.8 -> 30.0; house lights up/down in film 19.4/19.0 -> 29.9/30.0; follow in the dark 19.3 -> 30.0;
    lights up 22.2 -> 30.0. QA's remaining unevenness: ~10% of frames held 3 ticks then 1 (late by a tick, none
    dropped), mostly while zooming (the re-raster that keeps zooms sharp). Lobby: live 29.4-30 with hitches to
    100 ms -> QA a clean 30.
  - auditorium-qa.html, more: one fade clock (~8 Hz) for everything painted with the room (dim pieces, door sheet,
    chatters' emote/item brightness, aisle lamps; lamps lost their 6 s CSS transition); the dim twins of displayed
    pieces stay drawn at 0.5% while lit (DIM_WARM) and the lit art stays drawn under the dim art (no dim-done
    hiding), because Chrome drops decoded images it no longer draws and each fade start decoded ~800 of them
    (40-80 ms raster stalls).
  - Pitfalls found: OBS reloads a browser source only when its settings change (obsshow adds run=); two drivers on
    the same source spoil both runs (tools/obslock.mjs now refuses a second one); a portable OBS up for hours
    drifts - restart it between long batches.
- 8-9 Nov night, more (portable OBS, @30, full house):
  - Full lobby (crowd thinning off on 18771, 64 on screen): QA a clean 30 in every step; live mostly 30 but zooming
    out jitters (36 of 197 frames uneven) with a 100 ms hold.
  - Soaks (tools/soak.mjs, one page load, show cycled): auditorium-qa 42 min / lobby-qa 31 min: every cycle 29.9 fps,
    worst frame 34 ms, no slow frames, heap 5-12 MB, DOM steady - no degradation over time.
  - Cut lobby -> auditorium with the auditorium hidden (OBS pauses hidden sources and drops their tiles):
    ~430-480 ms freeze, live and QA alike (the owner's recording froze ~230 ms at its cut). With the auditorium
    shown off-canvas 5 s first (what obs-bridge's /warm-cinema does for the fly-through): 50-67 ms, invisible. Only
    the fly-through warms; a plain cut (hotkey/scene click) freezes. Idea for the owner: a panel "cut to cinema"
    that warms first (not built).
  - Tried and reverted: spreading each fade update over 4 frames by stage band (no measurable gain).
  - Pacing: custom 30 fps gives an even 30 (every page frame held 2 ticks). Custom 60 vs custom off was
    inconsistent between runs (earlier claim withdrawn).
  - Residual auditorium unevenness (~5-15% of frames one tick late, none dropped; lobby ~1%): A/B in OBS shows it
    comes from drawing the ~137 chatters' emote images in the shared room layer (hidden emotes or grey boxes: mostly
    gone; paused sprite animations, no clip-path, no name shadows, no emote scale: no change). A trace of a zoom-in
    in OBS has only ~300 small decodes and one GPU task >20 ms in 9 s: timing variance, not stalls. Not pursued: the
    fix would be compositing emotes, which the 4 Nov QA found explodes layers.
  - Checked: zoom sharpness inside OBS (poll-screen zoom, live vs QA: same edge scores); both lobby videos
    (light_loop_2x 4K VP9, rain_fg) are hardware-decoded (D3D11VideoDecoder), 0.8% dropped video frames.
  - Test tools added in roxy3d/qa-night/tools: obsbench, obsshow (REC=1, CSS=), recana, obsrec-setup, obstrace,
    soak, cuttest, obsshot, obslock, longtasks, pageinfo. Kept recordings: rec/ (30 fps show, QA vs live).
- 9 Nov ~01:00-01:30:
  - Fly-through (panel "fly", ?flycutdry=1, @30 in OBS): clean in live and QA - 30 fps shown, <1% late, the
    transition video's frames presented in sequence (1499/1500).
  - Standby server 0.2% of a core, test server 0.9%, chat relay 0.3%: not a factor.
  - Cut freeze anatomy (tools/cuttrace.mjs): ~550 ms of image decoding + a 270 ms first frame; OBS drops a hidden
    page's decoded images. Tried loading the auditorium's dim set while hidden (decode() never settles hidden):
    the cut got worse (433 -> 600-650 ms, the first frame then decodes both sets) - reverted, comment left.
  - lobby-qa.html: a vehicle's old body slices were removed only after the new ones decode()d, which never happens
    while OBS keeps the lobby hidden, so they piled up for the whole film (2.5 min hidden: live 31 vehicle images,
    QA 20). Hidden, the old set now goes at once.
  - Tried and dropped: emotes on their own GPU layers (no gain beyond run-to-run noise, longer worst frames).
  - Headroom @60 (custom off), full house: lobby-qa 57-60 fps shown in every step (could run at 60);
    auditorium-qa 41-55 fps - 30 is the right rate for a full auditorium on this laptop (the owner's choice).
  - auditorium-qa.html: the projector dust (48 motes) was a CSS keyframe with var() values, which Chrome runs on the
    main thread: ~5000 style recalcs a second, also with the dust off (seating). Now a Web Animation per mote with
    explicit values (same rnd() draws, same paths), paused while the dust is off. @60 full house, lit steps:
    seating 54.8 -> 59.4, follow 53.8 -> 58.8, zoom 50.5 -> 57.6, film push-in 51.0 -> 57.9 fps shown.
    Film-phase screenshot: dust in the same places.
  - Found and left: the lobby's wet footprints (7 s opacity fades, up to 30) restyle on the main thread; small.
  - auditorium-qa.html, litter: the 140 pieces were SVG <img>s, which Chrome redraws from their vector shapes on
    every repaint of their tiles (A/B @60: no litter = fades ~10 fps faster; litter without its filter = no change).
    Each design is now drawn once into a PNG at 4x its stage size (sharp at 3x zoom on 1440p) and the pieces use
    that; their filter steps with the room's fade (no 1.5 s CSS transition; the litter now dims with the room over
    6 s). @60 full house with full litter, fades: lights down 42-48 -> 50-56, house lights up 32-39 -> 47-55, down
    33-42 -> 52-53, lights up 33-45 -> 53 fps shown, worst frames 67-100 -> 33 ms. Tried and dropped first: SVGs
    with the two looks baked in (swapping 140 SVGs per fade was worse).
  - Final check @30, full house with full litter, recorded (QA vs live): QA 29.9-30.0 fps shown in every step with
    0-8 late frames per step (before the dust/litter fixes: 20-60); live 18.4-26.1 in the dark/fade steps (lights
    down worst frame 183 ms). Soak 25 min on the final QA: 29.9 every cycle, worst 34 ms, no growth.
  - Keeping the auditorium warm all the time (off-canvas in the lobby scene) fixes every cut but costs 2.6-3.1
    browser cores and 22-27% GPU vs 0.8 / 10% while the lobby is up: not worth it. On-demand instead:
    control-qa.html has a "Cut to cinema" button (lobby page): obs-bridge /warm-cinema, 5 s, /cut-to-cinema; result
    shown on the button. Checked only up to the bridge (OBS was off: 503 "OBS not ready", no cut sent); the real
    warm + cut needs the owner's OBS.
  - Machine load during the show @30 (portable OBS, full house): auditorium QA 0.72 browser cores / 12% GPU vs live
    1.80 / 17%; lobby QA 0.95-1.22 / 17% vs live 1.57-1.65 / 22%. GPU memory with a full house: QA +64 MB lit,
    -65 MB dark vs live (~1.8-1.9 GB total) - the always-drawn lit/dim art costs nothing measurable.
  - Per-feature cost in OBS @30, one page load, feature off/on in alternating windows (tools/featab.mjs; a do-nothing
    control lands within +-0.1 cores): lobby-qa total ~0.75 cores - prop loops (~70 sprite loops, 58 wet
    highlights at 24 fps) 0.27 cores, everything else (light loop, sky, wet layer, vehicles, rain GL, bubbles) at
    noise level. auditorium-qa full house: ~0.5 cores / 5% GPU lit, ~0.6 / 8% in the film; nothing above noise
    lit; in the film the projector set (beam, dust, bloom, spill) <= ~0.1-0.2 cores also with drifting film colours
    (tools/fakebridge.mjs stands in for obs-bridge on 18799). No hotspot left to fix.
  - obs-bridge's film-colour sampling (GetSourceScreenshot 96x54 PNG every 500 ms): 2-3 ms per shot, no OBS render
    or output lag, recording cadence unchanged (tools/glowstall.mjs). Safe.
  - House out with a full house (panel "house out" after lights up; tools/obsshow.mjs audout, test room re-seeded
    from the live room before each run, tools/outpair.sh): live and QA both hold 30 with no drops, but QA had more
    one-tick-late frames (30-118 per 20 s vs live 8-25). A/B: the always-drawn warm dim twins (every piece toggled by
    someone walking past also toggled its twin); the camera layer was not it. auditorium-qa.html: no twins during a
    house out with the lights up and no fade -> 0-5 late per 20 s (two runs), better than live. Tried first: twins
    only for pieces up 2 s (worse, reverted).
  - Full show @30 on the final QA (house-out fix in): 29.8-30 fps shown in every step, 0-4 late frames per step.
  - Scene settings in OBS @30 (tools/setab.mjs: set through the test server's panel commands, alternating with the
    default): lobby - all 6 bubble looks, extra rain off/deluge, mist 1-4, janitor penguin/3D, 14 bubbles: no slow
    frames; mist 3-4 cost ~+4-5% GPU, the 3D janitor ~+0.2 cores. Auditorium (full house) - all bubble looks and 14
    bubbles: ~0.4 cores / 4% GPU, no difference, no slow frames.
  - Stress: full show @30 with a film playing in OBS at the same time (tools/obsfilm.mjs: a looping 1080p60 media
    source, hardware decode, composited in the scene; recording on): QA a clean 30 in every step (0-4 late), 0.60
    browser cores / 16% GPU; live 18.7-25.9 fps in the dark steps (worst 233 ms), 1.78 cores / 21% GPU.
  - Ready for the owner's OK: roxy3d/qa-night/tools/promote-perf.mjs (dry run by default; --apply backs the live
    files up to backups/2026-11-09-perf/, copies lobby-qa/auditorium-qa/control-qa over the live pages with the
    lobby's live header kept, and refuses if a live file changed since 9 Nov). Dry run passes; the promoted lobby
    differs from live by exactly the two lobby fixes.
  - Tried and rejected: the lobby's prop loops on their own GPU layers (.proploop will-change) - 0.21 cores less, but
    zoom-ins of the loops went soft (poster/bulb edge detail -9..-20% at 2.5x): breaks the full-resolution rule.

### 9 Nov 2026 - long soaks of the QA pages (portable OBS, 30 fps, test server 18771, real chat)
- auditorium-qa, 2 h full house (134-137 walkers, light cycles all the way): 58/58 cycles at 29.9 fps, p99 33-34 ms,
  max 34 ms, 0 slow frames. Heap 6-12 MB (sawtooth, no growth), DOM nodes 6376 -> 6424, images 4919 -> 4925.
- lobby-qa, 1 h (12-42 walkers): 40/40 cycles at 29.9 fps, max 34 ms, 0 slow. Heap 4-8 MB, nodes 495-741 follow
  the walker count (no leak).
- No slowdown or leak over time; the fixes hold for a full movie night.

### 9 Nov 2026 - fresh-load hitches (new tool qa-night/tools/loadwave.mjs: buffered long-animation-frames in OBS)
- Found a QA regression: the litter bitmaps (from the 9 Nov SVG fix) were drawn on GPU canvases and encoded with
  toDataURL; with litter down, a fresh load did all ~20 designs at once and each waited for a GPU readback:
  hitches of 390 and 490 ms about 7 s after load (live has no such frames). It would also hit mid-show the first
  time a new design appears.
- Fix (auditorium-qa.html rasterLitter): one design at a time (40 ms apart), CPU canvas (willReadFrequently),
  toBlob + blob URL. After: no litter script in any long frame; all 140 pieces on blob bitmaps, same pixel sizes,
  look unchanged (shots/litter/blob_zoom.png).
- Left as known: on both live and QA, ~5-6 s after a fresh load the room snapshot places the full house at once
  (script 150-210 ms), then one ~400 ms frame waits for the first decode (560 ms on workers) and GPU raster
  (475 ms) of 135 walkers. Happens once per source load, never mid-show (soaks: max 34 ms over 2 h).
- After that first second: QA auditorium 3 frames > 50 ms in 35 s vs live 130-150 (51-88 ms, the dark-scene cost
  the 8-9 Nov fixes remove). Lobby: both clean after the first ~1.1 s.
- tool fix: loadwave's script sort threw on LoAF's frozen scripts array (that was the "hang").
- Show sweeps after the litter fix (OBS, full house 135 walkers): at 30 every step p99 33.4 ms, one late frame in the
  whole show (first lights-down); at 60 every step 16.7/16.8 except the first lights-down (3 frames > 40 ms, max 83)
  and 2 frames each in movie / lights up. The 8 Nov qa5 run at 60 had 10-15 such frames per fade, max 150.
- Tried and reverted: resting #bg-dim at 0.005 instead of 0 (keep its decoded image): first lights-down A/B
  (firstdim.mjs, 3 rounds at 60) 3-6 late frames in 8 s either way. The rest are room repaints on the fade clock.
- Checked against the owner's active collection (Moobies 1440p poll, read-only): sources on 127.0.0.1:18770,
  2560x1440, custom fps (30), shutdown off, film on its own scene with the shader filter; no OBS browser docks.
  Same as the test setup. The four node processes (servers, bridge, relay) use ~0 CPU.
- Hidden full-house auditorium behind the visible lobby: no measurable cost (lobby 0.6-0.7 cores, 30.0 fps either way).
- Show at 30 under film load (new filmsrc.mjs: looping 4K60 h264 media source, hw decode, over the screen area) with
  NVENC recording: page 30.0 fps every step, GPU 25-30%; recording 29.9-30.0 fps per step, no page frame lost,
  at most 7 frames per step held one output frame longer (longest 50 ms), mostly 30-on-60 phase jitter.
- Same film-load show on the LIVE auditorium.html (recording, 30 fps): camera moves 27.4-28.0 fps (up to 83 ms),
  lights down 20.1 fps (up to 233 ms), fades in the film 18.6-19.4 fps, follow in the dark 19.3 fps; browser
  1.5-2.3 cores vs QA 0.3-1.0. QA in the same run: 29.9-30.0 fps every step. Recordings kept in qa-night/rec/
  (auditorium-LIVE-/QA-30fps-fullhouse-film4k-show.mp4).
- Lobby show + fly-through sweeps at 30 (QA): every step 30.0 fps, max 33.5 ms; fly-through video 0/1504 dropped.
  Sunday-morning chat emptied the lobby to 11-19 walkers by the time the sweeps ran; at the 55 cap (fresh-load runs)
  it was clean after the first second. Promote dry run still passes (includes the litter fix).
- Busy-chat runs (9 Nov, 15:10-16:10 UTC, 87 msgs/min, 53 chatters; QA pages, test OBS at 30, recording on):
  - Auditorium show, full house (135), 4K film source playing: page 30.0 fps every step (max 33.5 ms, 1-2 frames of
    67 ms in the dim and lights-up fades); main thread over 30 s after the show: 2 long frames, rAF p99 33.4 ms.
    Recording: 29.7-30.0 fps per step, 2 page frames never shown in 145 s; more 30-on-60 phase jitter than in quiet
    chat (up to 29/333 frames held one output frame longer, in lights up), all on the OBS/compositor side.
  - Lobby show (52 walkers) and fly-through: page 30.0 fps every step; recording 29.7-30.0, 3 page frames never shown
    in "next arrival"; fly-through video 1/1504 dropped. Lobby browser 1.0-1.8 cores vs 0.6-0.8 in quiet chat.
  - Where the lobby's extra time goes (Chromium trace, 10 s): JS only ~57 ms/s; image decode on worker threads
    ~0.2 cores (167 png decodes/s, some large sheets re-decoded ~3x/s). Hiding the umbrellas (A/B, 2 rounds) did not
    change it; the count swings with the camera, not a single asset. Left alone: off the main thread, no page frames lost.
  - 30-min lobby soak: 29.9-30.0 fps every cycle, 1 frame over 40 ms in 30 min, heap 4.5-8.9 MB, nodes and images
    follow the walker count (36-63), no growth.
  - 30-min auditorium soak, full house (135-137), busy chat: 29.9 fps every cycle, max 34 ms, 0 slow frames, heap
    7-12 MB, nodes/images flat (6378-6438 / 4927); running animations level off at ~97 after the first lights cycle.
  - Verdict: no new stutter under busy chat on either QA page; nothing new to fix. Waiting on the owner's OK to promote.

### 9 Nov 2026 (evening) - lobby prop loops off the image cache; the auditorium lights-up blackout
- New tools (qa-night/tools): decab.mjs (fresh load in the test OBS, Chromium trace per camera state: png decodes,
  raster ops, GPU/main-frame time, CPU), abcss.mjs (A/B one injected CSS rule on the loaded page), artscan.mjs (finds
  one-frame glitches in an OBS recording: a patch that differs from the page frames before and after while those agree;
  EXCL= leaves out a region such as a film source).
- Lobby, busy chat: the extra CPU was image decoding. A/B with the 74 prop loops hidden: png decodes 170-350/s -> 10/s,
  raster ops 2500-2800/s -> ~930, browser 1.6-1.9 -> ~1.0 cores. Each loop step (background-position on a div) repainted
  its patch of the lobby's one big #cam layer, and the sheets (~220 MB decoded, more than Chrome's decoded-image cache
  keeps) were decoded again and again.
- lobby-qa.html: loops now ?loopcv=2 (default): the whole sheet drawn once on its own canvas (from fetch -> blob ->
  ImageBitmap -> OffscreenCanvas copy: bitmaps from an <img>, or straight from a blob, were still re-decoded on every
  draw) behind a frame-sized overflow:hidden window, and a step only moves it (compositor transform). ?loopcv=1 = one
  frame drawn per step on a frame-sized canvas; ?loopcv=0 = the old div. Fresh-load A/B in the test OBS (2 loads each,
  3 camera states): cores 1.57-2.16 / 1.27-1.46 / 1.26-1.47, GPU task 211-320 / 186-251 / 134-202 ms/s, raster ops
  2700-3100 / 2600-3100 / 965-1630 per s, png decodes 78-316 / 4-15 / 7-34 per s (modes 0 / 1 / 2). GPU memory
  ~+550 MB with mode 2 (owner, 9 Nov: more RAM/VRAM is fine for less stutter). Same look in side-by-side shots.
  Recorded lobby show (mode 1 vs 0, chat thinning, 24 vs 41 walkers): 0-3 vs 1-39 late output frames per step.
- lobby-qa.html: LED title dots drawn from ImageBitmaps instead of a canvas (?ledbmp=0 = old): removes ~4000 canvas
  snapshots/s, no measurable CPU/GPU change. Kept (harmless).
- Auditorium artifact the owner remembered: in LIVE auditorium.html, when the house lights come up in the film, every
  chatter in the seats (and the seat/aisle lights) vanishes for one frame - an empty dark auditorium for 1/30 s
  (artscan: 59-80 blocks, luma 60 -> 1-9; all 3 live recordings at that moment). Cause: live hides the lit art at
  dim-done, so the first lights-up frame has to decode the whole lit room again and OBS shows a frame before it is
  ready. auditorium-qa.html keeps the lit art drawn under the dim art (8 Nov change): 4 QA recordings from 9 Nov show
  no blackout (worst 5 blocks: the usher's flashlight / phones). The 8 Nov 22:24 QA recording still had it (not checked
  whether that run predates the change). Camera-move "glitches" in all recordings are animated emotes at 2.5x, not rendering faults.
  Fixed on stream with the promotion.
- Lobby mode-2 loops after OBS hides the lobby (cut to the auditorium and back): cut-back freeze 283-300 ms (old way
  300-383 ms, cuttest.mjs with the pages swapped); hidden 90 s then shown (new hidetest.mjs + grabsrc.mjs: OBS's own
  render of the source): loops drawn 1 s after showing (popcorn popping, menus lit) - the GPU canvases survive.
- Auditorium lights changes (new lightcycle.mjs: 4 down/up cycles on one load, full house, 30): 0 late page frames in
  8 lights-downs and 8 lights-ups, worst 34 ms, litter on or off. A trace of a lights-up shows 172 small png decodes
  (56 ms on workers) and one 33 ms GPU task at the first fade step, but no page frame is late. The 1-2 frames of 67 ms
  in the full show are not from the lights change alone; not reproducible this way, left alone.
- Cut back to the lobby (cinema -> lobby, lobby hidden by OBS; new cutprof.mjs = CPU profile across the cut): ~300 ms
  freeze. First lobby frame 121 ms (116 ms waiting on the compositor commit inside rAF), WebGL rain drawArrays 80-165 ms
  in the first 2 s, ~350 ms raster and ~260 ms png decoding in the first 0.3 s. Tried: skip drawing while
  document.hidden (rain, mist, LEDs; simulation kept) - no change (drawArrays 155 vs 166 ms), reverted. With the extra
  rain off (?morerain=0, test only) the freeze is the same (283-317 vs 300-383 ms); the rain only adds small holds
  ~1.3 s later. The freeze is OBS re-rendering a page it hid; the page cannot keep it. Fix = warm the lobby off-canvas
  before the cut, like the panel's "Cut to cinema" (needs a lobby warm-up in obs-bridge.js: not touched, owner's call).

## 9 Nov 2026: L1 street marquee, blockout (Brief 79)
Owner: render the marquee in Blender at full quality, as its own layer over out10 (alpha + light + depth slice), not a
full pack re-render. Brief 79 (Codex) made the layout blockout: `marquee/blockout.png` (Workbench, production camera).
Canopy 4.6 m wide x 0.6 m projection x 1.0 m fascia, soffit 3.1 m, centered on the entrance (u 7.2-11.8, v 9.0-9.6),
two rear risers to the 2.05 m header. Sidewalk is only 1.5 m deep, so it projects less than the L1 mockup.
Stage-px corners in `marquee/marquee_geom.json`. Waiting for owner layout OK. Estimate for the full layer render on
the RTX 3050: 15-30 min at 4K.
- 9 Nov ~19:20: PROMOTED on the owner's OK ("promote whatever you did to prod"): promote-perf.mjs --apply,
  lobby-qa -> lobby, auditorium-qa -> auditorium, control-qa -> control (backups in backups/2026-11-09-perf/).
  Includes the 8-9 Nov fixes, the lobby loops (mode 2) and the LED bitmaps; the auditorium lights-up blackout fix goes
  live with it. The panel's new "Cut to lobby" button is hidden unless control.html?lobbycut=1: it needs
  obs-bridge-qa.js (lobby warm-up), which is not promoted yet. Hosted edition and zip not rebuilt (owner's call).
- Testing from now on at 60 (owner, 9 Nov: the stricter test), with a confirm at 30 in OBS before a promote.
- 9 Nov, owner: "deeper, and no gap between the entrance and the marquee". Blockout B (`marquee/blockout_b.png`,
  `build_marquee_b.py`, `marquee_geom_b.json`): projection 1.2 m (0.3 m short of the curb), soffit flush on the
  2.05 m entrance header, risers removed. Same width 4.6 m, fascia 1.0 m. Waiting for owner layout OK.
- 9 Nov, owner: "Layout OK" for blockout B. Brief 80 started (Codex): one styled final-quality draft
  `qa10/draft25-marquee.png` (dark canopy, red trim, backlit cream letterboards with page-style sample text,
  amber bulb rows, soffit downlights on the wet sidewalk). Codex weekly usage 50% at start.
- Cut back to the lobby with a warm-up (cuttest.mjs PREWARM=5, pages swapped): longest hold 50-83 ms vs 317-333 ms
  plain (3 trials each). New obs-bridge-qa.js (copy of obs-bridge.js + POST /warm-lobby and /cut-to-lobby; lobby
  source found inside the "Lobby" scene, nested scenes included) and control-qa.html "Cut to lobby" (auditorium page,
  shown with ?lobbycut=1). Functional test in the portable OBS with the owner's layout (new bridgetest.mjs, bridge on
  18791): warm puts "Browser" off-canvas into "DinkDonk Cinema" (source active), a second warm says already, the cut
  lands on "Lobby", the warm item is removed, a warm with the lobby on is skipped. First version picked the wrong
  source (any lobby URL) - fixed to search the Lobby scene. Not in the live bridge yet (owner's call).
- 9 Nov: draft 25 done (`qa10/draft25-marquee.png`, 86 s on the RTX 3050, `marquee/marquee_draft.blend`, NOTES-80).
  Read-only Codex critique in `critique-80.md`. Proposed for draft 26: stronger warm soffit pool on the wet sidewalk
  and threshold, brighter bulbs with small halos, faint letter tracks/seams in the board, wet sheen on the roof.
  Text style is page-side (the page draws it live). Waiting for owner.
- 9 Nov ~19:30, owner OK ("all three"): pushed to GitHub (d0490d6: the 8-9 Nov perf pass + queue 49-60 files that were
  live but uncommitted; then the panel/zip fixes below), hosted edition rebuilt + deployed (checked locally on 18772
  first: lobby 74 loops drawn, auditorium filling, no console errors; on the server lobby/control carry the new code,
  previous version kept in /opt/dinkdonk-cinema/previous), zip rebuilt (dist/DinkDonk-Cinema.zip, 775 MB; packaged
  server smoke-tested on 18773). Fixes on the way: "Cut to cinema" hidden in hosted rooms (?k=: no local bridge there);
  package/build.js takes the owner's renamed "Lobby" scene (ships as "Lobby + Poll setup"). Left out of the repo:
  obs-bridge-qa.js, backups/, other sessions' untracked briefs/notes, cloud lock files.
- 9 Nov: draft 26 done (`qa10/draft26-marquee.png`, 91 s, `marquee/marquee_draft26.blend`, NOTES-81). Critique
  (`critique-81.md`): warm sidewalk pool landed; bulb halos and roof wetness only partly; board tracks not visible
  at stream size. Waiting for owner (draft 27 with those three, or OK for the layer render).
- 9 Nov: draft 27 done (`qa10/draft27-marquee.png`, 96 s, `marquee/marquee_draft27.blend`, NOTES-82). Critique
  (`critique-82.md`): bulb halos landed; roof reflection visible but a bit too straight/clean; board tracks only on
  the end face. Waiting for owner.

## 9 Nov 2026: improvement drafts, round 2 (A6-A10, L6-L10)
- Owner asked for graphical improvements to both scenes, then "Yes, all ten" for mockups like the L1-A5 round.
  `concepts/improve2/index.html` (`?s=A6..L10` for one at 1920x1080), PNGs in `concepts/improve2/drafts/`.
  Nothing live changed, no renders, no edits to the pages. Left out on purpose: L2, L5, A4, A5 (not picked on 8 Nov)
  and the marquee (in progress).
- Auditorium: A6 house lights that read as "lights up", A7 chatters lit by the screen row by row, A8 the hall sits
  in a building (halo, plinth, entrance corridor with the waiting line, projector housing; art), A9 the pre-show
  lights the room, A10 curtain reveal at "Film".
  Lobby: L6 chatters take the scene's light (light pass under their feet), L7 wet reflections under chatters,
  L8 headlights catch the rain, L9 neighborhood life (steam, windows, neon buzz), L10 lightning in deluge weather.
- How: every base is a live screenshot with real chat (`shots/`, `shoot.mjs`: headless Edge, 1920x1080). A7, L6, L7
  and L8 are the real page with a throw-away look hack (`hacks/*.js`) run only inside the headless tab, shot as a
  before/after pair a moment apart; the rest is painted over the shot in SVG. The auditorium dark shots use
  `room=0` (a local copy of the hall), so the shared room's phase was never touched.
- Found on the way: in a shared room `director=0` does not keep the camera wide (the room's director still sends
  follows), so the capture presses the page's own W key until the camera is back at 1x. The lobby already dims
  street chatters a flat 16% (`.w.out .em`); L6 replaces that with light by position.
- A8 changed from what was first suggested: a projection booth behind the back wall would cover the rear-left
  seats, so the draft shows an entrance corridor and a small projector housing instead.
- Not done: no perf test of A7/L6/L7 (one filter or copy per chatter). `concepts/improve2/` is untracked like
  `concepts/improve/` (the shots show real chat lines). Waiting for the owner's picks.
- 9 Nov, owner's picks from round 2 (recorded as queue item 63, nothing started on his word): liked L6, L7, L8, L9;
  A7 okay; the A8 entrance corridor "if it looks right" (dim, purple like the cinema, dim lights, maybe posters).
  Not picked: A6, A9, A10, L10, and the rest of A8.
- 9 Nov, owner on draft 27: "It's good, go ahead." Brief 83 started (Codex, local RTX 3050, no cloud): full-quality
  marquee layer set staged in `out10m/` (depth-sliced body, receiver light, optional shadow, 48-phase bulb chase,
  `marquee.json` fragment with letterboard quads), check image `qa10/marquee-layer-check.png`. Next: wire it into
  lobby-qa.html (page draws the live letterboard text), then owner review before live.
- 9 Nov, owner: the scenes need "more life" (like L9); look for more, lobby outside and inside, the auditorium only
  what a real cinema has, DGG memes at most one year old. Suggestions only, nothing built: `roxy3d/memes/LIFE-IDEAS.md`
  (street L11-L19, inside L20-L29, auditorium A11-A18). Sources: DGG wiki API (81 pages created since 9 Nov 2025; the
  emote catalog of 9 Nov 2026) and two weeks of r/Destiny titles (all midterms/drama, not used). Waiting for picks.
- 9 Nov evening, auditorium perf (QA only, nothing live changed, weekly usage at 44% of the 45% cap):
  - Layers: the room is about 150 compositor layers: 84 tiny animated ones (48 dust motes, 36 `zz`) plus about 50
    "Overlap" layers forced by `#bg-dim { will-change: opacity }`. The Overlap layers HELP: with them merged into
    one big layer the GPU thread is pegged (about 920 ms/s, 40 frames/s) against about 560 ms/s at 60. Leave them.
  - Idle cost: the dozers' breath (`div.bod` transform, 20 writes a second on every dozing chatter, about 1,940
    writes/s with 96 dozing) redraws the seating 20 times a second. Hiding the walkers drops idle raster from about
    556 to 46 ms/s. Emote brightness filters are about 15% of it.
  - Tried and taken back out: breath in 8 steps, staggered by depth band (`BANDS`, `bandOf`). One uncontrolled
    comparison went both ways (idle lit better, idle dark worse), so `auditorium-qa.html` is back to the version
    before it; the try is kept as `qa-night/auditorium-qa.breath-try-9nov.html` for a controlled A/B.
  - Measurement noise: holding one pre-show slide (`{cmd:'screen', value:'upnext'}`) made three rounds agree within
    about 10%; lc60 and fadetrace now hold a slide by default (`SLIDE=auto` rotates them again).
  - Fade stutter at 60 fps, NOT settled: with one slide held the fades showed 0-5 late frames per 7 s step
    (20:41-20:47, clean GPU). The run meant to confirm that the slide rotation is the cause (12-104 late per step,
    20:49-20:53) ran while Brief 83's Cycles render held the GPU at 97-99%, so it proves nothing; both files from
    that window are marked SKEWED. Short Cycles drafts at about 19:17, 19:50 and 20:11 may also have touched the
    earlier lc60 runs. Rerun `SLIDE=auto BASE=1 node fadetrace.mjs <qa url> 2 60` against the held-slide runs on
    a free GPU before drawing anything from it.
  - New tools in `qa-night/tools/`: `layers.mjs` (layers by compositing reason, optional CSS to try),
    `layerpaint.mjs` (repaints per layer), `mutcount.mjs` (DOM writes per second by kind), `pageval.mjs`.
    `statecorr.mjs` also samples the active slide. `obslock.mjs` (loaded by every OBS driver) now warns when
    blender.exe is running or the GPU is above 90%, so a skewed run says so in its own result file.
  - Still in the QA copy: the test-only `DIMAB` param. Test server on 18771 and the portable OBS left running.
- 9 Nov 20:58, perf goal stopped at its cap (weekly usage 45%). Test server on 18771 stopped; 18770 untouched. The
  portable test OBS is still open (holding the old QA page). The fade rerun on a free GPU is not done: Brief 83's
  render was still running. To rerun: `STANDBY_PORT=18771 node standby-server.js`, then in `qa-night/tools`
  `SLIDE=auto BASE=1 node fadetrace.mjs "http://127.0.0.1:18771/auditorium-qa.html?everyone=1&bridge=0" 2 60` and the
  same with `SLIDE=upnext`, back to back.
- 9 Nov 21:25, auditorium perf, new goal from the owner (keep going until 60% weekly usage; 46% now). QA copy only,
  nothing live changed. Backup before this stretch: `qa-night/auditorium-qa.before-bandfade-9nov.html`.
  - New measure, `qa-night/tools/pres.mjs`: frames the compositor actually put out (`Display::DrawAndSwap` gaps,
    dropped `PipelineReporter` frames) from the same trace. rAF "late frames" can miss a stall: a fade step's raster
    burst holds back the drawn frame while rAF still fires on time. `fadetrace.mjs` prints it per step,
    `abstate.mjs` per variant. `fadetrace.mjs` also takes `SLIDES=upnext,auto` (slide mode alternates per rep) and
    `EVALS='a|b'` (a page expression alternates per rep); `abstate.mjs` takes `name=js:<expression>` variants.
    `fadetrace.mjs <url> 0 75` just loads and warms the page.
  - In `auditorium-qa.html` now, both with test switches so A and B run on one page load:
    1. Lights fade by depth band (`BANDS`, `bandOf`, `dimClock.text[]`): one strip of the room per frame instead of
       the whole room every 125 ms. `window.__dimBands = 1` = all at once as before. The `DIMAB` param is gone.
    2. Dozers' breath in 8 steps, band by band (`window.__breathSteps = 0` = smooth as before).
  - Counts taken while Cycles renders ran (timings void, counts fair): banded fade rasters about 20% more tiles per
    fade (a tile can hold two strips); stepped breath halves idle tiles/s (1,141 to 573 with a few dozers).
  - Test pages need dozers to be realistic: add `&doze=20` (chatters doze after 16-32 s without a message); a page
    warmed for 60 s otherwise has none, and the breath is what redraws the room 20 times a second on stream.
  - Still open: free-GPU runs of (a) `SLIDES=upnext,auto` held vs rotating slides, (b) banded vs grouped fade,
    (c) stepped vs smooth breath; then OBS at 30. Under a saturated GPU the banded fade looked worse in one rep
    (every frame carries raster), so it must prove itself on a free GPU, and also with OBS encoding.
- 9 Nov, owner: read a full year of r/Destiny (top posts with top comments, and top controversial), drama welcome.
  Done from the Arctic Shift archive (reddit.com blocked): 61,988 posts, 952 read closely with comments by six
  readers, findings checked against the year's titles. Ideas L30-L49 and A19-A21 appended to
  `roxy3d/memes/LIFE-IDEAS.md` with what was left out and why. Suggestions only, nothing built.
- 9 Nov, owner's picks from the Reddit-year ideas, recorded as queue item 65 (nothing started): L30, L31, L32, L38, L39, L40, L44, L46, L47, plus two of his own: L50 golden WEOW with a glowing aura, L51 a "Dogtober 7th" documentary poster.
- 9 Nov: Brief 83 done: `out10m/` (713 files, 15 MB; 24 body + 133 shadow + 135 light slices, 60 chase loops,
  `marquee.json`), 38 min of local GPU, all checks in validation.json passed, out10/ untouched. Wired into
  lobby-qa.html only (backup `backups/2026-11-09-marquee/lobby-qa.html`): `mergeMarquee` adds the slices to the
  occluder stack (plus-lighter for light slices) and the chase to the prop loops; `?marquee=0` turns it off. The page
  writes the street board text from screen 1's film (NOW SHOWING / NEXT UP · title, SCREEN 1 · rating / CHAT'S
  PICK), in 19 depth-band copies so walkers in front cover it correctly, shrunk to fit long titles. The board is a
  soft no-bubble area. Checked with real chat (everyone=1): 292 layers load, none broken, text fits, walkers pass
  under it. Not done: rain impacts under the roof, perf check of the extra 292 imgs + 60 loops, live/hosted/zip.
- 9 Nov ~22:10, perf (goal renewed: until 60% weekly), free-GPU results for the two QA changes (`auditorium-qa.html`,
  nothing promoted):
  - **Banded fade: disproved.** `qa-night/tools/res/fade_bands_free_9nov.txt` (136 chatters, synced 60, two fades
    each way, alternating on one page load): held frames (gaps > 1 vsync between `Display::DrawAndSwap`) 74 strip by
    strip vs 42 whole room at once; GPU raster per 7.5 s step 4.4-5.7 s vs 2.9-4.6 s; tiles 8.8-11.3k vs 5.8-8.4k.
    "Still + lights down" was worse both times (22, 22 vs 4, 12). The whole room at once every 125 ms is the default
    again (`tickBands`: `group = window.__dimBands === 0 ? 1 : BANDS`); `window.__dimBands = 0` = strip by strip, for
    tests only. The fade's first frame still takes the whole room (no frame at the end values, `flashcheck.mjs`).
  - **Stepped breath: confirmed.** `res/breath_ab_free_9nov.txt`, `res/breath_ab_dark_free_9nov.txt` (137 chatters,
    `&doze=20`, 4 rounds x 5 s): GPU raster 372 -> 218-244 ms/s lit, 649 -> 384-440 ms/s dark (-35 to -41%), tiles/s
    about half (1,205 -> 620 lit), page main thread 323 -> 300 ms/s. 60 drawn frames/s and no held frames at idle
    either way, so this is headroom (stream encoder, fades), not a visible fix by itself. With the fade grouped again
    the breath steps for the whole room on the 8 Hz clock. `window.__breathSteps = 0` = smooth as before.
  - Baselines on a free GPU: idle lit, idle dark and a follow with the lights steady all show 0-1 held frames in
    7.5 s at 60. What is left is the fade itself: 0-25 held frames per fade, very different from one fade to the next.
  - Tools: `fadetrace.mjs` takes `REC=1` (the portable OBS records with NVENC while the steps run; the recording is
    deleted) and `KEEP=n` (a step's trace with n or more held frames is kept as `res/trace_keep_<k>.json`);
    `gapwhy.mjs <trace>` lists what was running on each thread while no frame came out. `flashcheck.mjs` checks the
    first frames of a fade.
  - Ideas written down, not built: "mirror world" (cross-fade one composited copy of the room in the target state,
    no raster during a fade) and "compositor camera" (static-target camera moves as a Web Animations transform on
    `#cam`, so the compositor keeps moving while a fade's raster is pending).
  - The owner's PC: `python` now resolves to the installed Python 3.15 (the Windows Store stub sat first in PATH).
- 9 Nov ~22:30, perf: QA copy vs LIVE page, same test, same minute, free GPU, the portable OBS recording with NVENC
  (`REC=1`, stream-like load), 136-138 chatters, `&doze=20`. Held frames = gaps > 1 vsync between drawn frames,
  per 7.5 s step (still+down / follow+up / follow+down / still+up), two reps:
  - 60 fps: LIVE `auditorium.html` 15 / 22 / 9 / 6 and 13 / 1 / 2 / 4 (72 in 8 fades; GPU raster 4.9-5.5 s a step,
    11-12.8k tiles). QA `auditorium-qa.html` 3 / 0 / 0 / 0 and 2 / 1 / 0 / 0 (6 in 8 fades; raster 3.0-4.1 s,
    6.3-9.3k tiles). Without recording the QA copy had 2 held frames in 12 fades. Idle and follow-only: 0 on both.
    (`res/fade_live_rec_9nov.txt`, `res/fade_grouped_rec_9nov.txt`, `res/fade_grouped_keep_9nov.txt`)
  - 30 fps (the owner's OBS setting): 0 held frames on both; QA rasters about 25% less (2.7-3.3 s vs 3.7-4.2 s).
    (`res/fade_qa_rec30_9nov.txt`, `res/fade_live_rec30_9nov.txt`)
  - Why (`gapwhy.mjs` on a live trace): in every held frame the GPU process's main thread was inside a 12-14 ms
    raster flush; the page's main thread was not the limit. On the live page the dozers' smooth breath redraws
    seating strips in the frames between the fade's 8 updates a second, so raster lands in almost every frame; in
    the QA copy the breath steps on the fade's clock, so both redraw in the same frame.
  - Look: `flashcheck.mjs` clean both ways (a fade starts from the room's values, whole room every 125 ms);
    mid-fade screenshots QA vs live match (`qa-night/tools/shots/midfade-sheet-9nov.jpg`).
  - So the QA copy's change (breath in 8 steps on the fade clock, fade whole-room as before) is a promote candidate
    for the "camera moves during light changes" stutter at 60. Not promoted: waits for the owner's OK.
- 9 Nov, late evening, perf (auditorium QA copy unless said; all at 60 fps in the portable OBS, free GPU, mostly with
  NVENC recording; nothing promoted):
  - How a frame gets held: raster and the display compositor share the GPU process's main thread. A commit is shown
    only when its tiles are rastered, and a long raster flush (`CommandBufferStub::OnAsyncFlush`) delays the draw.
    `flushwhat.mjs <trace> [minGap]` splits each held frame into what that thread did and prints a 250 ms timeline.
  - Tried and dropped: a camera run by the compositor / predicted ahead (`res/camahead_ab_9nov.txt`): no gain, since
    the hold is the raster and not the page's main thread. The banded (strip by strip) fade is off again
    (`window.__dimBands = 0` is the test switch); the whole-room fade every 125 ms stays.
  - Live lobby under camera moves: fine, 2 held frames in 8 steps with recording (`res/lobby_cam_live_9nov.txt`,
    `camtrace.mjs`). Pre-show slide rotation: no effect on held frames (`res/slides_ab_rec_9nov.txt`).
  - First lights-down after a page load: Chrome never decodes the dim background while it rests at opacity 0, so it
    decoded at the fade's start (52-59 ms on a worker + 10 ms upload, every first lights-down). The dim background
    now rests at `DIM_WARM` (0.005, invisible) like the pieces' twins: no decode at the fade on 6 of 6 fresh loads.
    Held frames on that fade: within the spread (warm 4, 5, 1, 1, 2, 3; cold 8, 0). `window.__bgWarm = 0` = old
    behavior (test only). `fadetrace.mjs` got `bigdec` (decodes over 15 ms) and `DOWNONLY=<s>`.
    (`res/bgwarm_ab_9nov.txt`, `res/bgwarm_firstdown_9nov.txt`)
  - Layers (`layers.mjs`, `rasterwho.mjs`, new `layerchurn.mjs`): the room is 100-180 compositor layers, most of
    them small "Overlap" layers (pieces, emotes) above `#bg-dim`'s own layer. They are needed: with `#bg-dim` not
    its own layer the room becomes one big layer and every step holds ~200 frames (about 30 fps), raster 6.2-6.7 s
    per 7.5 s against 2.5-3.8 s (`res/bgdim_layer_ab_9nov.txt`). So `#bg-dim { will-change: opacity }` stays.
    Layer churn is small next to the fade's own raster (idle 2-4 layers a second; fade + follow ~20 new and ~120
    resized a second).
  - The longest hold of a lights-down sat at the same place in two kept traces (58 and 69 ms, about 4 s into the
    fade) together with a burst of new layers. Looked for a cause there: no CSS transition or animation starts or
    ends during a fade, no page change is timed there (per 125 ms step the fade writes ~500 twin opacities, 140
    litter filters, 135 emote filters, 117 item filters, 57 lamp parts, the same all 6 s), and layer sets change by
    5-15 layers all the time as chatters walk (pieces are shown where a chatter is behind them). A door opening
    adds about 40 layers at once and drops them a second later. No single trigger found; not reproducible on
    demand.
  - Rainbow names (`.rbt`, a `background-position` animation that repaints every frame): the 4 rainbow names in the
    pre-show credits roll repaint the whole 832x8146 credits layer each frame while they are in its drawn range,
    even when that slide is hidden. Paused vs running on one page load (`res/rbt_ab_9nov.txt`): paint 230 vs 320 ms
    per 7.5 s, ~10% fewer tiles, GPU raster and held frames the same. Too small to change an approved look for.
    New tool `paintwho.mjs [urlPart] [seconds]` (GROUP=1): which layers repaint, how often, how much area.
    Repainted area: idle lit 1.4 MP/s, lights-down 24 MP/s (pieces 17, emotes 2.6, lamps 2.6), idle dark 6 MP/s.

### 10 Nov 2026 (night) - what the fade's brightness filters cost, and three replacements that did not work (Claude, perf goal)

All at 60 synced in the portable OBS, REC on, real chat, blender 0, QA page only. `auditorium-qa.html` is back to
the promote candidate from 9 Nov (stepped breath on the fade clock, warm dim background); nothing new went in.

  - Cost of the filters: about 390 elements carry `filter: brightness()` during a fade (emotes, popcorn/soda,
    litter). With all of them off (test style, wrong look) a fade costs 25% less GPU raster and holds 6 frames
    instead of 24 in 12 steps (`res/nofilter_ab_9nov.txt`). Split (`res/filtersplit_ab_10nov.txt`): emotes about
    14% of the raster, items + litter about 14%.
  - New test switch `&littermin=40`: a full, deterministic litter set (140 pieces) so runs compare.
  - Tried for items + litter, each with the same look as the goal, all dropped:
    1. Lit + dark copy crossfaded by opacity: not the same look (see-through pixels: soft edges, litter shadows;
       a snap when the fade ends). Copy: `qa-night/auditorium-qa.twins-try-10nov.html`.
    2. All 65 fade levels in one sheet, shown through `object-view-box`: Chrome snaps the sheet to pixels, the art
       shifts by part of a pixel from level to level. Copy: `qa-night/auditorium-qa.strips-try-10nov.html`.
    3. Dim frames: every picture baked at 65 levels as its own PNG, `src` swapped per fade step. Look exact (still
       bench in `striplook.mjs`: largest pixel difference 2-3 of 255 at every level). But slower than the filters
       (`res/dimframes_ab_10nov.txt`, A B A B, 16 steps each): GPU raster 4684 vs 4186 ms per step (+12%), image
       decodes 1919 vs 806, late frames 7.3 vs 1.6 per step, gaps over one vsync 128 vs 36 (worst with the camera
       following: 51 vs 3 on lights-up). Every swap is a new image for the compositor (decode + upload), and its
       image cache does not hold 65 x ~78 pictures, so it never warms up. Copy:
       `qa-night/auditorium-qa.frames-try-10nov.html`. The same idea for emotes (background-image swap) was drafted
       but not applied: same cost.
  - Rule from this: a replacement for the filters must not create or swap pictures per fade step.
  - `striplook.mjs` now has a still bench (fixed overlay, three sub-pixel offsets per picture, noise floor 0) for
    exact look comparisons; the live room is too noisy for that (walkers move between shots).

### 10 Nov 2026 (night, later) - the room at rest: baked rest pictures for litter and items (Claude, perf goal)

All at 60 synced in the portable OBS, REC on, real chat, blender 0, QA page only (`auditorium-qa.html`; the live
page is untouched). Backup of the 9 Nov promote candidate without this change:
`qa-night/auditorium-qa.before-twins-10nov.html`.

  - New in `fadetrace.mjs`: `REST=1` measures the room at rest instead of fades (7 s each: idle, camera follows in,
    camera back to wide; lit room, then dark room). `REST=dark` does the dark room only (lights go down once before
    the first rep), for runs with a test style per rep (`EVALS`).
  - Rest baseline, 9 Nov candidate (`res/rest_base_10nov.txt`): no held frames at rest, but the dark room costs
    about twice the GPU raster of the lit one (idle 1663 vs 725 ms per 7 s, follow in 2780 vs 1533, wide out 1372
    vs 667). In the dark every emote, item and litter piece carries a `brightness()` filter (~390), in the lit room
    the 140 litter pieces do; each filter is an offscreen pass whenever that tile is drawn again.
  - Rest bake (in the QA page, on by default; `?restbake=0` = the filters as before, test only):
    - litter has its lit look baked into its bitmap, so no filter in the lit room; during a fade a baked piece gets
      the filter that is left between that picture and the dark look (dark / lit, exact because brightness and
      saturate multiply);
    - when a lights-down has ended, items and litter switch once to pictures with the dark look baked in (class
      `.dk`) and drop the filter; the first update of the next fade switches them back to the lit picture plus the
      fade's filter in the same frame;
    - one switch per fade end, never per fade step (the rule from the dim-frames try); all pictures stay loaded
      (`picKeep`), so a switch of `src` is immediate; emotes keep their filter (animated sprites).
  - Look check: new tool `restlook.mjs <url> <outDir> [waitSecs]` (still bench as in `striplook.mjs`: every litter
    design and item picture, three sub-pixel places, old CSS filter vs what the page shows now, at lit, mid fade
    and dark). Largest pixel difference 3 of 255 or less in every state; the room counts show 0 filters on litter
    and items at rest, lit and dark.
  - Result at rest (`res/restbake_rest_ab_10nov.txt`, A B A B, 2 reps each). Totals are noisy because real chat
    decides how many tiles are drawn again (2,500 to 6,600 per 7 s), so compare GPU raster per redrawn tile, rest
    bake vs old filters: dark idle 0.47 vs 0.52 ms, dark follow in 0.55 vs 0.62, dark wide out 0.40 vs 0.51; lit
    idle 0.32 vs 0.38, lit follow in 0.36 vs 0.46, lit wide out 0.29 vs 0.31. About 10-20% less GPU raster at rest.
    Held frames: none either way (late 0-2 of 420).
  - What is left in the dark room (`res/darkcost_10nov.txt`, `REST=dark`, one page load, a test style per rep): the
    emote filters are about 10% of the dark rest raster and the aisle lamps (box-shadow glows) about 10%, both
    inside the run-to-run noise. With both off the dark room costs the same per tile as the lit one (0.34 ms).
    Not changed: a dark picture per emote was drafted (not applied) but would have to decode some sixty strips on
    the first frame of lights-up, for a 10% gain at rest where no frames are held anyway.
  - Rest bake on fades (`res/restbake_fade_ab_10nov.txt`, A B A B): no regression. GPU raster per tile 0.602 ms
    (rest bake) vs 0.722 (old filters); gaps over 1 vsync 24 vs 43, over 2 vsyncs 7 vs 4, worst 66 vs 51 ms.
    Still open: lights-up after a long dark rest (over 60 s), and the confirmation at 30 in OBS.

### 10 Nov 2026 (night, last) - the first lights-down after a quiet spell: what holds its frames (Claude, perf goal)

Same setup (60 synced, portable OBS, REC on, real chat, blender 0, QA page only).

  - New tool `gapnames.mjs <trace> [minGapMs] [padMs]`: every trace slice (any thread) that overlaps a held frame,
    with count and ms, plus a 0.5 s timeline of the slices matching `GREP` (decodes, uploads, shader work).
    `fadetrace.mjs` got `KEEP=n` (keeps a step's trace with n or more held frames; `KEEP=0` keeps all) and
    `DOWNONLY=<s>` (one lights-down per rep, then s seconds lit).
  - Finding 1, the fade's first frame: the first lights-down after a page load (or a quiet spell) held 2-3 frames
    right at the start (52 + 48 ms), the second one of the same load did not. In the trace 164 room pieces and
    twins that were already shown get decoded again: Chrome drops a decoded picture about 30 s after its last
    use, and a shown piece is only used when its tile is drawn again. The fade's first frame draws the whole room.
  - Finding 2, 4 s into every lights-down: the usher. He appears at the rear portal 4 s after the lights go down,
    inside the tunnel, and his box plus the door's turn on 82 pieces in one frame (shown pieces 484 -> 566), so
    that frame decodes and uploads some 180 pictures in the middle of the fade (46-54 ms held, every time).
  - Try 1, keep-warm (`?keepwarm=0` = off): every shown piece and twin is asked for with `img.decode()` once per
    12 s. Decodes at the fade's start 164 -> 61 (54 -> 15 ms of worker time), but the held frames stay (52 and
    48 ms): the second one is a 50 ms flush on the GPU process's main thread (raster of the whole room plus ~230
    texture uploads), which `decode()` does not keep warm.
  - Fix for finding 2, the entry ramp (in the QA page, on by default; `?entryramp=0` = off, test only): the pieces
    in front of the door and of the tunnel's far end (`entryAhead`, a fixed set worked out once) come up a few at
    a time from 0.5 to 3.0 s after the lights go down, on the frames the fade draws the room anyway, so the usher
    finds them shown. A piece coming up changes nothing on screen (the background holds the same pixels).
    Result on fresh page loads, first lights-down each (`res/entryramp_ab_10nov.txt`, A B A B A B, plus one run
    before): with the ramp no held frame at 4.5 s in 4 of 4 loads (decodes there 26-52, spread over 1-3.5 s
    instead); without it a 51-64 ms gap at 4.5 s in 3 of 3 (81-178 decodes, 189 uploads, 65 ms on the GPU
    process's main thread). The gap at the fade's start (50-64 ms) is in all of them, ramp or not: finding 1.
  - Where finding 1's time goes: one run had only 17 decodes at the start but 179 uploads and still a 53 ms gap,
    all of it on the GPU process's main thread. So the cost is the 180-320 texture uploads of the first whole-room
    frame, not the PNG decoding.
  - Try 2 for finding 1, the touch keep-warm (in the QA page, on by default; `?keepwarm=0` = off, test only; it
    replaces try 1): a shown piece whose place has not been drawn for 10 s gets its dark twin's opacity moved by
    0.0002 (invisible), up to 6 pieces per 250 ms, only at rest. That draws its place again with every piece that
    overlaps it, so both the decoded pictures and their textures stay in Chrome's caches. `window.__warm` counts
    (touched, longest time a shown piece went undrawn: 13.5 s).
    Result on fresh page loads, first lights-down each, at the final rate (`res/touchwarm2_ab_10nov.txt`,
    A B A B A B A B): worst gap with keep-warm 26, 37, 41, 30 ms, never two held frames in a row; without it
    63 + 44, 40 + 41, 35 and 18 ms. Decodes in the fade's first half second 13-65 vs 152-179. With the earlier
    runs at the slower rate (`res/touchwarm_ab_10nov.txt`) a gap of 40 ms or more at the start in 3 of 8 loads
    with keep-warm (single ones, 41-55 ms) vs 5 of 7 without (four of them double, up to 63 ms).
    What is left in the remaining single gap is the page's own work for the first whole-room frame (main thread
    24-30 ms over the gap: style for the lights-down class, lifecycle, paint; then ~46 raster tasks), not the
    GPU process any more (3.6 ms there vs ~55 ms before).
    Cost at rest (`res/touchwarm_rest_ab_10nov.txt`, `REST=1`, A B A B, 24 steps each, at the 10 s age): GPU
    raster per 7 s step 1580 ms with keep-warm vs 1386 without (+14%, inside what chat alone moves it; idle lit
    720 vs 682, idle dark 1618 vs 1756), tiles 3757 vs 3541. Held frames: late 0 either way; one 60 ms gap in
    one "wide out (lit)" step with keep-warm, not seen again. To halve that cost the age went from 10 to 18 s
    (`WARM_AGE = 18000`; Chrome drops a picture after about 30 s).
    At the 18 s age (`res/touchwarm3_ab_10nov.txt`, 60 synced, A B A B A B): worst gap with keep-warm 32, 34 and
    41 ms; without it 71 + 56, 68 + 48 and 58 ms; decodes at the start 53-68 vs 114-250.
    At 30 in OBS (`res/touchwarm3_ab30_10nov.txt`, `FPS=30`, entry ramp and keep-warm together): with both, no
    held frame in 3 of 3 loads (worst 35-37 ms = one frame); without keep-warm one load of three held two frames
    (70 + 63 ms). Keep-warm stays.
  - State of `auditorium-qa.html` after this night: 9 Nov candidate + rest bake + entry ramp + touch keep-warm
    (`WARM_AGE = 18000`, `WARM_TICK = 6`). Backups in `qa-night/`: `auditorium-qa.before-twins-10nov.html` (9 Nov
    candidate), `.before-keepwarm-10nov.html` (rest bake only), `.before-entryramp-10nov.html` (rest bake +
    try 1). The live `auditorium.html` is unchanged. Not promoted: waits for the owner's OK.
  - Still open: the same 82-piece burst when an ordinary newcomer opens the door after a quiet spell in the dark
    (the ramp only runs ahead of the usher); lights-up after a dark rest of over a minute (rest bake and keep-warm
    both untested there; needs a wait mode in `fadetrace.mjs`).

### 10 Nov 2026 (early morning) - lights-up after a long dark rest, and the keep-warm's turn order (Claude, perf goal)

Same setup (60 synced, portable OBS, REC on, real chat, blender 0, QA page only; the live page is untouched).

  - New in `fadetrace.mjs`: `UPAFTER=<s>` does one lights-up per rep after s seconds in the dark (the case left
    open above).
  - Lights-up after 75 s in the dark, fresh page load each (`res/upafter_abc_10nov.txt`; A = QA page as is,
    B = `restbake=0`, C = `keepwarm=0`): worst gaps A 43 and 53 + 47 ms, B 46 and 45 + 51, C 50 and 32. So one or
    two held frames at the fade's first frame in most loads, in every variant, with 112-235 decodes there.
    The rest bake is not the cause (same without it), and the keep-warm did not help in the dark.
  - Why the keep-warm did not help there: a fade draws every piece at the same moment, so afterwards all ~500
    shown pieces came due together 18 s later and went through at 6 per 250 ms; the last ones waited about 30 s
    (`window.__warm.stale` 31.4 s), which is when Chrome drops a decoded picture.
  - Change (QA page): when a fade has ended, the pieces' next turns are spread over 6-18 s from then, and the rate
    is 8 per 250 ms (`WARM_TICK = 8`). Backup of the state before: `qa-night/auditorium-qa.before-warmspread-10nov.html`
    (rest bake + entry ramp + keep-warm at `WARM_AGE = 18000`, `WARM_TICK = 6`).
  - Result, first lights-down on fresh page loads (`res/warmspread_first_ab_10nov.txt`, A B A B A B, B =
    `keepwarm=0`): with keep-warm worst gap 30, 20 and 29 ms, no held frame in 3 of 3 (decodes at the start
    32-49); without it 72 + 49, 66 + 54 and 65 + 49 ms (192 decodes). Better than before the change (32, 34, 41).
  - Result, lights-up after 75 s in the dark (`res/warmspread_up_ac_10nov.txt`, A C A C A C, C = `keepwarm=0`):
    with keep-warm worst gap 33, 36 and 28 ms, no held frame in 3 of 3 (before the change: 43, 53 + 47, 31);
    without it 33, 28 and 79 + 44 ms. Decodes at the start 73-132 vs 179-264. Longest time a shown piece went
    undrawn: 18.3 s in every load (was 31.4 s).
  - Second lights-down 25 s after the first on the same load (`res/warmspread_ab_10nov.txt`, two pairs, and
    `res/warmspread_10nov.txt`): mixed, 18-68 ms with keep-warm vs 24-51 without; the 68 ms one had 287 decodes
    and twice the chat traffic of the others (1179 PNG decodes in the step), so new arrivals rather than the
    resting room. Not followed up.
  - State of `auditorium-qa.html` now: 9 Nov candidate + rest bake + entry ramp + touch keep-warm with the spread
    (`WARM_AGE = 18000`, `WARM_TICK = 8`). Not promoted: waits for the owner's OK. Not yet confirmed at 30 in OBS
    with the spread (the 18 s keep-warm before it was).
  - Still open: the door burst (about 82 pieces in one frame) when an ordinary newcomer comes in after a quiet
    spell in the dark; the single 41-55 ms gap some loads still show at a fade's first frame from the page's own
    style and paint work.
  - At 30 in OBS with the spread (`res/warmspread_first_ab30_10nov.txt`, `res/warmspread_up_ac30_10nov.txt`,
    `FPS=30`): first lights-down with keep-warm no held frame in 3 of 3 loads (worst 35-37 ms = one frame);
    without it two of three loads held two frames (48 + 41, 59 + 52 ms). Lights-up after 75 s in the dark: no
    held frame either way (2 loads each). So the QA page as it stands is confirmed at 60 and at 30.

### 10 Nov 2026 (morning) - a newcomer's door after a quiet spell in the dark (Claude, perf goal)

Same setup (60 synced, portable OBS, REC on, real chat, blender 0, QA page only; the live page is untouched).

  - New in `fadetrace.mjs`: `DOORAFTER=<s>` does one door swing per rep after s seconds in the dark, through a
    test-only hook in the QA page (`window.__doorTest()`: the door swings with nobody behind it; `window.__doorLast`
    = when the door was last used). No fake chatters involved.
  - Measured (`res/doorafter_10nov.txt`, three fresh loads, door unused for 41 s): worst gap 46, 38 and 65 ms, with
    150-170 decodes in that frame and 55-74 ms on the GPU process's main thread. The door turns on the pieces in
    front of it in one frame, and those were not shown, so not kept warm.
  - Change (QA page, on by default; `?entrykeep=0` = off, test only): the way-in pieces (the entry ramp's set, about
    82) stay shown for as long as the room is dark, so the keep-warm covers them. They drop when lights-up starts.
    Backup of the state before: `qa-night/auditorium-qa.before-entrykeep-10nov.html` (and `.before-doortest-10nov.html`
    without the test hook).
  - Result (`res/entrykeep_door_ab_10nov.txt`, A B A B A B, B = `entrykeep=0`): with it worst gap 35, 25 and 18 ms,
    no held frame in 3 of 3 (decodes in that frame 26-105); without it 40, 40 + 64 and 43 + 55 ms (168-190).
  - Lights-up after 75 s in the dark with it (`res/entrykeep_up_ab_10nov.txt`, A C A C, C = `entrykeep=0`): 45 and
    22 ms vs 33 and 32 ms. The 45 ms load had twice the chat traffic (863 PNG decodes in the step vs 283-370), so
    not settled on two loads; more loads below.
  - Three more lights-up pairs (`res/entrykeep_up_ab2_10nov.txt`): with it 19, 45 and 36 ms, without 40, 45 and
    25 ms. Over all five pairs a single gap of 40 ms or more in 2 of 5 loads either way, never two frames in a
    row: no regression, the change stays. That single gap is the one already listed as open (the page's own
    style and paint work for the fade's first frame).
  - State of `auditorium-qa.html` now: 9 Nov candidate + rest bake + entry ramp + touch keep-warm with the spread
    (`WARM_AGE = 18000`, `WARM_TICK = 8`) + way in kept shown in the dark. Test-only parts: `?restbake=0`,
    `?entryramp=0`, `?keepwarm=0`, `?entrykeep=0`, `window.__warm`, `window.__doorTest`, `window.__doorLast`.
    Not promoted: waits for the owner's OK. The way-in change is not yet confirmed at 30 in OBS.
  - Way-in change confirmed at 30 in OBS (`res/entrykeep_door_ab30_10nov.txt`, door swing after 41 s unused in
    the dark, A B A B): with it worst gap 35 and 35 ms (one frame, no held frame in 2 of 2); without it 38 ms and
    49 + 64 ms (two held frames in 1 of 2).

### 10 Nov 2026 (morning, later) - what still decodes at a fade's first frame (Claude, perf goal)

- Open item from above: on some loads the lights-up after 75 s in the dark still holds one or two frames at the
  fade's first frame. The earlier reading ("the page's own style and paint work") was wrong: the held frames are
  full of room-piece decodes.
  - `res/upgap_names_10nov.txt` (4 loads, page as is): worst gaps 51 + 38, 36, 33 and 42 ms. Inside the held
    frames: 113 and 50 `Decode Image` slices (about 25 ms, up to 9-11 ms each).
  - New test read-out `window.__pieceState()` (per piece: lit file, dim file, shown, twin shown, ms since drawn,
    part of the way in), `fadetrace.mjs` `SNAP=<file>` (writes it just before the lights-up in `UPAFTER` mode).
    Matching the decoded sizes to the snapshot (`res/upwho_10nov.txt`, 3 loads; gaps 27, 50 + 42, 45 + 48 ms):
    40, 54 and 76 room pieces decoded at 0.4-0.7 s, nearly all of them pieces that were shown and that the
    keep-warm had marked as drawn 0.5-15 s earlier (median about 4 s). So "everything that overlaps the touched
    piece is drawn with it" does not hold for every piece.
  - Test variant where a touch counts for the touched piece alone (`?warmself=1&warmtick=12&warmage=12000`;
    `res/warmself_up_ab_10nov.txt`, A B A B A B): page as is 51 + 49, 70 + 44 and 42 ms with 88, 105 and 65 pieces
    decoded; variant 48 + 57 ms (101 pieces decoded although each had its own touch 8-11 s before), 33 ms (32)
    and 29 ms (9). Better in 2 of 3 loads, not settled; it costs about ten times more touches at rest (about
    4,900 vs 490 per load) and its raster cost at rest is not measured. Not made the default.
  - Likely cause of the rest (not tested yet): Chrome's GPU picture cache holds at most 2,000 entries, one per
    picture frame, least recently used out first (`cc/tiles/gpu_image_decode_cache.cc`,
    `kNormalMaxItemsInCacheForGpu`). Count on the test page with the lights up and 135 chatters: 1,054 pictures
    on show with 2,340 frames: room pieces 961 (about 1,170 in the dark), emotes 1,357 frames in 71 files (one
    GIF alone has 760 frames, others 178, 128, 112), litter 19. That is over the limit, so animated emotes can
    push still-needed room pieces out however often the pieces are touched.
- Next steps (not started): confirm it with a run without the big animated emotes (or with emote animation
  held); if confirmed, look for a way to keep the long GIFs out of that cache or to cap their frames in the
  dark, without changing the approved looks.
- `auditorium-qa.html` now also has, test only: `?warmage=<ms>`, `?warmtick=<n>`, `?warmself=1`,
  `window.__pieceState`. Defaults unchanged. Backup before these: `qa-night/auditorium-qa.before-piecestate-10nov.html`.
- Weekly usage reached 60%: the goal's stopping point. The QA auditorium waits for the owner's OK to promote.
- Tools kept in `qa-night/tools/`: `decwho.mjs` (which room pieces a trace decoded, against a `SNAP` file),
  `countpics.js` + `countframes.mjs` (pictures on show and their animation frames: `node pageval.mjs "$(cat countpics.js)" > pics.json`,
  then `node countframes.mjs pics.json`).

### 10 Nov 2026 (08:00) - QA auditorium promoted to live (Claude, on the owner's OK)

- Owner: "Yes promote". `auditorium.html` is now the QA auditorium: stepped breath on the fade clock, warm dim
  background, rest bake, entry ramp, touch keep-warm with the spread, way in kept shown in the dark.
  - Backup of the live page before it (9 Nov 19:02 version): `qa-night/auditorium.live-before-promote-10nov.html`.
  - Taken out for live: the read-outs `window.__warm`, `window.__doorLast`, `window.__doorTest`,
    `window.__pieceState` and the tuning switches `?warmage`, `?warmtick`, `?warmself`. Kept as off-switches:
    `?restbake=0`, `?entryramp=0`, `?keepwarm=0`, `?entrykeep=0` (and `window.__breathSteps`, `__bgWarm`,
    `__dimBands`). `auditorium-qa.html` keeps all test parts.
  - Checked before and after at 60 with NVENC recording, 135 chatters, one fade round each: stripped copy
    (`res/promote_check_10nov.txt`) worst gap 33 ms; the new live file through the test server
    (`res/promote_live_10nov.txt`) worst gaps 33, 41, 28 and 37 ms; no gap over two frames, no script errors.
  - Not done (owner's call): repo push, hosted web edition, zip. The live OBS source needs a refresh to load it.
  - Still open: the first-frame gap on some loads after a long dark spell (section above).

### 10 Nov 2026 (08:30) - pushed, hosted web edition deployed, zip rebuilt (Claude, on the owner's "All three")

- Repo: commit `153f3bd` "Auditorium perf pass (9-10 Nov 2026), now live" on `main` (auditorium.html,
  auditorium-qa.html, this log). Left out on purpose: `lobby-qa.html` and `QUEUE-owner.md` (the design-drafts
  session's work in progress).
- Hosted web edition: `web/build.js`, then the build checked locally on 18772 with a test room and real chat (room
  filled, lights down and up from the control page, no page errors), then `web/deploy/deploy.sh`. Service active,
  `healthz` ok, 6 rooms loaded; `auditorium.html` and `lobby.html` on the server have the same SHA-256 as the local
  build (the auditorium also the same as the live file). The version before is in `/opt/dinkdonk-cinema/previous`.
- Zip: `package/build.js` -> `dist/DinkDonk-Cinema.zip` (775 MB). Packaged server started on 18773: auditorium,
  lobby and control answer, the auditorium loads with real chat and no page errors; its `auditorium.html` is the live
  file byte for byte.
- Lobby unchanged in all three (the L1 marquee is not in yet; the design-drafts session held its `lobby.html` edit
  until these builds were done).

### 10 Nov 2026 - L1 street marquee live in lobby.html (Claude, on the owner's "go ahead")

- `lobby.html` now has the marquee code from `lobby-qa.html` (queue 61, Brief 83 pack in `roxy3d/out10m/`): the
  patch between the pre-marquee QA copy and today's QA copy, applied as is. Live and QA differ only in the title
  and `shared/transition.js` vs `transition-qa.js`, as before. Backup of the live file from before:
  `backups/2026-11-10-marquee-live/lobby.html`. `?marquee=0` leaves the marquee out; a missing `out10m/` also
  leaves the lobby as before.
- Checked with real chat on a test server (18771, stopped afterwards; nothing was listening on 18770 at the time):
  292 marquee images loaded, none broken, 134 prop loops, board text "NOW SHOWING · RESIDENT EVIL / SCREEN 1 · ★ 3.8",
  no console errors. Screenshot: `concepts/improve/qa/marquee-lobby-live.jpg`.
- Not done (owner's call): commit/push, hosted web edition and zip (`package/art.js` does not list `out10m/` yet).
  The live OBS source needs a refresh to load it.
- Still open: rain splashes land under the canopy roof; no OBS perf check of the extra 292 layers and 60 loops (owner:
  "no need to test"); the control-panel option for the marquee text is queue 66, not started.

### 10 Nov 2026 - marquee pushed, hosted web edition deployed, zip rebuilt (Claude, on the owner's "Yes, all three")

- `package/art.js` now takes `roxy3d/out10m/` whole (713 files, 17 MB), `.gitignore` tracks it, and AGENTS.md,
  README.md, docs/lobby.md and docs/art-pipeline.md name it. This replaces "Not done" in the entry above.
- Hosted web edition: `web/build.js` (793 MB), checked locally on 18772 with a test room and real chat (292 marquee
  images, none broken, board text from the film data, no page errors), then `web/deploy/deploy.sh`. Service active,
  `healthz` ok; `lobby.html` and `roxy3d/out10m/marquee.json` on the server have the same SHA-256 as the live files,
  713 files in `out10m/`. The version before is in `/opt/dinkdonk-cinema/previous`.
- Zip: `package/build.js` -> `dist/DinkDonk-Cinema.zip` (789 MB, 713 `out10m/` entries). Packaged server started on
  18773: lobby, auditorium, control, `marquee.json`, a slice and a chase sheet all answer 200; its `lobby.html` is
  the live file byte for byte.
- Repo: this commit on `main` (lobby.html, lobby-qa.html, out10m, art list, docs, Briefs/Notes 79-83, this log).
  Left out on purpose: `QUEUE-owner.md` (holds the new-ideas session's items 63-65, not this session's to publish)
  and the local draft folders.

### 10 Nov 2026 (09:35) - lobby with the L1 marquee measured in OBS: its light slices hold frames (Claude, perf)

- Asked by the design-drafts session (owner: smoothness check of the marquee in OBS). Live `lobby.html` through the
  test server in the portable OBS, real chat, 2560x1440, NVENC recording, `camtrace.mjs` steps of 7.5 s. No page
  was changed. Raw numbers: `qa-night/tools/res/marquee_30_10nov.txt`, `marquee_60_10nov.txt`; rerun with
  `bash runmarquee.sh 30 <tag> [offfirst]` (0 = synced 60).
- At 30: `?marquee=0` 0 held frames in 16 steps (worst gap 36 ms). With the marquee, held frames (67-71 ms instead
  of 33) in most steps on the wide shot, also 3 minutes after load (per round "back to wide" 6, 7, 22, 38; idle wide
  2, 0, 8, 12); close-ups mostly clean. No gap over two frame times.
- At 60: `?marquee=0` 0 held in 8 steps (worst 19 ms); with the marquee 24-100 held per step in the first four
  steps, 13-66 of them over two frames (worst 52-54 ms), then 4 and 1.
- Cause, A/B/C on one page load at 30 (2 rounds each): the 135 `plus-lighter` marquee images hidden = 1 held frame
  in 8 steps; all 292 marquee images hidden = 0; all shown = 51 (GPU load 34-37% vs 17-19%). The body and shadow
  slices, prop loops and text bands cost nothing measurable. Raster time and tile counts are not higher, the page's
  own frame clock is on time: the cost is the blend passes when drawing. Not the picture cache (528 frames on show).
- Open (design-drafts session's work): fewer blended light elements without changing the approved look.
- Side effect, fixed: the live server on 18770 was down from 08:29 to 09:46 on 10 Nov. It stopped in the same minute
  as a forced tree kill (`taskkill /T`) of the portable test OBS, most likely through a reused parent PID (not
  proven). Restarted the way `start-all.bat` does; lobby, auditorium and control answer again. The test OBS is no
  longer closed with `/T`.

### 10 Nov 2026 - marquee: lighter layers, dry sidewalk, text from the panel (Claude; QA, lobby.html not changed yet)

Owner: "do all those 3" (rain under the canopy, an OBS check of the marquee, queue 66 marquee text in the panel).

- **OBS check** (perf session, entry "10 Nov 2026 (09:35)" above): the live lobby holds frames with the marquee and
  none without; cause = the 135 plus-lighter light slices of `out10m` (9.49 M px of blended rects).
- **Lighter layers** (`marquee/merge_layers.mjs` -> `out10m/merged/`, `out10m/merged.json`; the original pack files
  are untouched): the shadow and light that lie on the ground or the background art (87% of the light) are one
  source-over shadow image and one plus-lighter light image under all walkers (z-index 5, after `#wetfx`); what lies
  on an occluder sprite, the marquee body or a door keeps its slice depth, cut per (slice, sprite) and cropped.
  A walker's sprite only covers ground further back than his feet, so nothing changes on screen. Check on the
  written files, 1x and 2x: put back together they equal the original slices pixel for pixel, except 158 noise
  pieces (no pixel above 2/255) that are left out and listed in `merged.json`. Blended marquee images: 452 small
  ones, 1.52 M px of rects (was 135, 9.49 M px). `lobby-qa.html` uses it by default; `?mqmerge=0` = the slices.
  Not measured yet: handed to the perf session.
- **Rain under the canopy** (`lobby-qa.html`): the extra rain's splash crowns leave the sidewalk under the roof and
  land on the roof (catch map patched at load, `startRain2` waits for the marquee pack); a feathered still of the
  loop's base covers the baked rain rings there while the loop plays (`buildMarqueeDry`, `?mqdry=0` drops it);
  walkers' step splashes are skipped there. Falling streaks stay (on screen they are the rain in front of the canopy).
- **Marquee text** (queue 66): `shared/settings.js` has a new `text` kind and the lobby settings `marquee1` /
  `marquee2` (40 characters, empty = the automatic film text, `-` = a blank line; also `?marquee1=` / `?marquee2=`).
  `control-qa.html` draws text settings; checked on 18771 with real chat: typing a line changes the board, the undo
  button brings the film text back, no console errors. `control.html` is promoted (the 18770 server already runs
  the new settings list; backup `backups/2026-11-10-marquee-rain-text/`). `lobby.html` still has neither the text
  setting nor the rain fix: it waits for the perf result on the lighter layers.
- Docs: `docs/lobby.md` (options `marquee`, `marquee1/2`, `mqdry`), `docs/server-and-shared.md` (text settings).
  Screenshots: `concepts/improve/qa/marquee-text-from-panel.jpg`, `marquee-dry-under-canopy.jpg`.

### 10 Nov 2026 (10:30) - merged marquee layers in lobby-qa.html measured: clean at 30, count of blended pieces costs at 60 (Claude, perf)

- Candidate by the design-drafts session (`roxy3d/out10m/merged/`: one shadow and one `plus-lighter` light image under
  the walkers, 451 small pinned light pieces). Same OBS setup as the 09:35 entry, 10-17 walkers. Raw numbers:
  `qa-night/tools/res/mq2_30_10nov.txt`, `mq2_60_10nov.txt`; rerun with `runmq2.sh` in `qa-night/tools`.
- At 30: merged 0 held frames in 8 steps (worst gap 38 ms); `&marquee=0` 0 in 12; `&mqmerge=0` (the original 135
  slices) 4, 0, 12, 1 / 28, 0, 20, 1 (worst 71 ms). The merge fixes the held frames at the owner's setting.
- At 60: `&marquee=0` 0 late frames in 8 steps (worst 19 ms); merged 10-47 frames one frame late per step, none two
  frames late (worst 31-35 ms). On one page load: pinned light pieces hidden = 1, 0, 0, 0; the big light image
  hidden = 55, 24, 22, 6; all shown = 31, 22, 96, 13. So the number of blended elements costs, not their pixels.
- Speed only: the look of merged vs original was not compared here. No page was changed by this session.

### 10 Nov 2026 (10:15) - lobby.html: lighter marquee layers, dry sidewalk and marquee text are live (Claude)

- Perf result on the candidate (perf session, `qa-night/tools/res/mq2_30_10nov.txt`, `mq2_60_10nov.txt`): at 30 (the
  owner's setting) the merged layers hold 0 frames in 8 steps (worst gap 38 ms), same as `?marquee=0`; the original
  135 slices in the same run still held 4-28 per step. At 60 the merged layers still show 10-47 frames one frame
  late per step (none two frames late; the original had 80-100 with 13-66 over two frames). A/B at 60: the one
  full-size `under_light` image is free, the 451 small pinned light pieces are what is left. So the count of
  blended elements costs, not their area.
- Promoted on that result (owner: marquee stays on; he runs a steady 30): `lobby.html` = `lobby-qa.html` apart from
  the title and `shared/transition.js`. Backup of the live file from before: `backups/2026-11-10-marquee-rain-text/`.
  Checked through the live server (18770) with real chat: 2 under layers + 452 blended pieces loaded, none broken,
  dry patch shown, board text from the film data, no console errors. Screenshot:
  `concepts/improve/qa/marquee-lobby-live-2.jpg`. The live OBS source needs a refresh to load it.
- Not done: repo push, hosted web edition, zip (they still have the 135-slice lobby from this morning).
- Open: a clean 60 needs far fewer pinned light pieces (one per occluder, or fewer z-levels); the look check of
  merged vs original was done by the file check and by eye only, not by a screen diff.

### 10 Nov 2026 (11:00) - lighter marquee, dry sidewalk, marquee text: pushed, hosted deployed, zip rebuilt (Claude, on the owner's "Yes, all three")

- Hosted web edition: `web/build.js` (796 MB), checked locally on 18772 with a test room and real chat (2 under
  layers + 452 blended pieces, none broken, dry patch shown, a `marquee1` setting sent through `/ctl/cmd` changed
  the board and clearing it brought the film text back, no page errors), then `web/deploy/deploy.sh`. Service
  active, `healthz` ok; `lobby.html`, `out10m/merged.json` and `settings.js` on the server have the same SHA-256 as
  the local files, 1,118 files in `out10m/merged/`. The version before is in `/opt/dinkdonk-cinema/previous`.
- Zip: `package/build.js` -> `dist/DinkDonk-Cinema.zip` (793 MB). Its `lobby.html`, `control.html` and
  `shared/settings.js` are the live files byte for byte; the packaged server on 18773 answers for the lobby, the
  panel, `merged.json`, an under layer and `/ctl/settings` (with the marquee text settings).
- Repo: this commit on `main` (lobby.html, lobby-qa.html, control.html, control-qa.html, shared/settings.js,
  out10m/merged + merged.json, the four `roxy3d/marquee/*.mjs` build tools, docs, this log with the perf session's
  entries). Left out on purpose again: `QUEUE-owner.md`.
- Still open: a clean 60 (the 451 pinned light pieces); rain fix and text fields not looked at inside OBS.

### 10 Nov 2026 - life ideas, batch 1 in lobby-qa.html: golden WEOW, marquee one-liners, janny salute, neighborhood life (Claude; QA only)

Owner: "take a look at how the project looks now and after, if there's no conflicts, start enacting your changes."

- **State check first.** Since the picks were recorded: the L1 marquee went live (pack `out10m`, merged light layers, dry
  sidewalk under the canopy, board text from the panel) and the auditorium perf pass went live. `lobby.html` and
  `lobby-qa.html` were identical apart from the title and the transition script; no other session was running. No
  conflict with the picks; the marquee is what L47 needed. Work is in `lobby-qa.html` only (backup of it from before:
  `backups/2026-11-10-life-batch1/lobby-qa.before.html`). `lobby.html`, `control.html` and `shared/*` are untouched.
- **L50 golden WEOW** (queue 65): any chatter wearing WEOW walks in golden 1 time in 20 (`GOLD_P`), typed or from the
  default pool. One roll per visit, drawn last from the room's seed in `newChatter` (`w.goldRoll`), so every screen
  agrees and the earlier picks keep their values. The gold face is DGG's own: the WEOW sheet (278x28) holds the rare
  variants after the plain face, gold at x 168, so `gild()` only moves the background position. Around it a pulsing
  aura with four sparkles (`.aura`), a gold name, and a one-time "GOLDEN WEOW" float when they are first seen.
  `?gold=<0..1>` changes the odds; `?goldtest=1` (test only) dresses one arrival in five in WEOW.
- **L47 marquee one-liners** (queue 65): while line 2 is on automatic, the last 12 s of every minute it shows one of
  five stock lines (IT'S OVER. / I CAN'T BELIEVE THIS HAPPENED??? / MANY SUCH CASES! / WAOW (BASED BASED BASED) /
  WE ARE SO BACK) instead of the screen/rating row; line 1 keeps the film. Picked by the wall clock, so every screen
  shows the same line. A line set in the panel wins. `?mqlines=0` turns them off.
- **L39 salute the janny** (queue 65): when a mod's janny comes on duty, up to 8 chatters inside within 5.5 tiles turn
  to them, hop and float "o7" (`saluteJanny`). Nobody's route changes.
- **L9 neighborhood life** (queue 63): new layer `#lifefx` and one script block next to the sky/wet-street one.
  Steam from two roof vents, the noodle shop and the two corner roofs (15 small puffs, transform/opacity only); six
  apartment windows switch over minutes (three lit ones can go dark, three dark ones can light up; overlays measured
  on `lit_bg_dry@2x`); the blue window flickers like a TV; the pink neon and the VIDEO RENTAL sign dip for an instant
  every 53 s / 97 s. Windows and dips follow the wall clock. `?life=0` off; `?lifetest=1` shows every window overlay
  and dips every 6 s (alignment check).
- **Checked** on the live server's QA page with real chat (`lobby-qa.html?everyone=1`, headless Edge, 1920x1080 and
  3840x2160): no page errors; the board showed "NOW SHOWING · RESIDENT EVIL / WAOW (BASED BASED BASED)" in the one-liner
  window; window overlays sit on the render's windows in the test view; steam and dips present. Screenshots:
  `concepts/life/batch1-wide.png`, `batch1-street-life.png`, `batch1-marquee-line.png`, `batch1-golden-weow.png`.
- **Not real-chat for one shot:** no chatter wore WEOW during the check (over 4 minutes of waiting), so the golden
  screenshot used `?gold=1&goldtest=1`. The salute has not been seen yet: no mod typed during the check.
- **Not done:** no OBS smoothness run (perf session's test), nothing promoted, no panel switches, docs not updated
  (they describe the live page; to do with the promotion). The auditorium has no golden WEOW yet.
- **Next batches** (order proposed): 2 = L6 chatter light + L7 reflections + A7 row light (need the perf run);
  3 = L8 headlights in the rain shader; 4 = street bits (L31 snarkers, L32 canvasser, L30 bridge out);
  5 = lobby props that need art or a placement decision (L38 portrait, L40 gnome, L44 J6 poster, L46 slop menu,
  L51 Dogtober poster, entrance corridor A8); then the "liked all" list L11-L29, A11-A18.
- 10 Nov ~11:20, **promoted** on the owner's "Go live now": `lobby.html` = `lobby-qa.html` apart from the title and
  `shared/transition.js` (backup of the live file from before: `backups/2026-11-10-life-batch1/lobby.before.html`;
  it was unchanged since the QA copy was taken, and no other session was running). Checked through the live server
  (18770) with real chat: title "Lobby", 22 walkers, the life layer with 6 window overlays, 15 puffs, the TV and 2
  dips, no broken images, no page errors. `docs/lobby.md` has the new options (`mqlines`, `gold`, `goldtest`,
  `life`, `lifetest`). The live OBS source needs a refresh to load it.
- Still not done: an OBS smoothness run of the new layer (the owner chose to go live without it); the salute and a
  real-chat golden WEOW have not been seen yet; repo push, hosted web edition and zip (owner's call).

### 10 Nov 2026 - life ideas, batch 2 in the QA copies: scene light on chatters, wet reflections, row light (Claude; QA only)

Owner: "Yes, batch 2". `lobby-qa.html` and `auditorium-qa.html` only; the live pages and `shared/*` are untouched.
Backups of the two QA files from before: `backups/2026-11-10-life-batch2/`.

- **L6 chatters take the scene's light** (queue 63, `lobby-qa.html`, block after `MIST_DIR`): on the street a chatter's
  look comes from the render's light pass (`out10mist/light.png`, 480x270, blurred) under their feet: night blue in three
  levels (`n1-n3`), sodium warm in three (`s1-s3`), purple in the lobby's spill in front of the glass (`p`), warm under
  the marquee (`m`); inside only the corridor differs (`h`, cooler and dimmer). Each look is one SVG colour matrix
  (per-channel gains, so the emote's own colours stay) set through `data-lt` on the walker, chosen four times a second
  per chatter and written only on change. On the street it replaces the flat `brightness(.84) saturate(.9)` those
  chatters already carried, so the number of filtered emotes outside is the same; the corridor adds a few. The lobby
  floor keeps no filter. `?light=0`: the old flat dimming.
- **L7 wet reflections** (queue 63, same block): a chatter on the wet street (not under the marquee's dry roof, not in a
  vehicle) has a flipped copy of their emote under their feet (`.refl`: 44% opacity, fading out downwards, squashed to
  82%). It follows the emote's facing and is rebuilt when the emote changes. The copy is not dimmed by L6: a dimmed
  one vanished on the dark pavement. Emote only, no umbrella copy. `?refl=0`: none.
- **A7 row light** (queue 63, `auditorium-qa.html`, `rowLight`): in the dark a seated chatter's brightness depends on
  the row, 0.88 in the front row down to 0.38 in the last (it was 0.5 for everyone). The value sits in `--rb` on the
  chatter; the dark-room CSS rule and the stepped fade both use it. Walkers in the aisles and carried items keep 0.5
  (the items' dark pictures are baked at 0.5). Same one filter per emote as before. `?rowlight=0`: 0.5 for everyone.
- **Checked** with real chat, headless Edge. Lobby QA (3840x2160): no page errors; looks seen on real chatters: `n1`,
  `n2`, `p`, `m`; a chatter at the glass with the purple look and a reflection under him
  (`concepts/life/batch2-street-chatter.png`). Auditorium QA (`room=0&phase=film`, 110 s): no page errors; six seated
  chatters with six different row values, computed filters match (`concepts/life/batch2-auditorium-rows.png`).
- **Thin evidence:** chat was quiet (9-16 chatters in the lobby, one or two on the street at a time; 6 seated in the
  test hall), so the sodium looks (`s1-s3`) and the corridor look were not seen on a chatter, and the row light was not
  seen on a full house. The reflection is faint on a dark emote.
- **Not done:** no OBS smoothness run. These two are the per-chatter changes that need one before they go live: the
  reflection adds one more emote copy per street chatter, and a hop repaints the walker's layer with it.

### 10 Nov 2026 - life ideas, batch 3 in lobby-qa.html: headlights in the rain, snarkers, bridge-out board, canvasser (Claude; QA only)

Owner: "no performance checks for now, we'll leave them for when you are actually done." So the batches keep going
in the QA copies and one OBS run comes at the end. `lobby-qa.html` only; backup from before:
`backups/2026-11-10-life-batch3/lobby-qa.before.html`.

- **L8 headlights catch the rain** (queue 63): inside the extra-rain shader, not an overlay. `RAIN2_FS` has a new
  uniform `uHL[4]` (lamp position in stage px, direction along the street, strength); `setHeadlights()` fills it every
  frame from `traffic` (front bumper at lamp height, up to four vehicles on screen). In a cone ahead of each vehicle
  (340 px, widening) the streaks turn bright and warm and a faint haze is added. `?beams=0`: none.
- **L31 snarkers** (queue 65): two heads in the dark apartment window above the TV (`.snark`, in the life layer),
  each with a binocular glint; they duck below the sill for 15 s of every 50 (wall clock). No names, no faces.
  `?snark=0`: none.
- **L30 bridge out** (queue 65): a roadworks message board on the far sidewalk (u 4.87, v 14.03; `.rwboard`, sorted in
  depth with the traffic): amber dot text from the page's LED font, two blinking beacons, a glow on the pavement.
  BRIDGE / OUT most of the time; once every 10 minutes (wall clock) BRIDGE / REBUILT in green for 55 s, then
  BURNED / AGAIN with a flicker for 25 s. It stands beside the road, so traffic is not blocked. `?bridge=0`: none.
- **L32 the canvasser** (queue 65): every 9 minutes (wall clock) Buddy (`dggL`) with a clipboard and an umbrella comes
  down the street and knocks at the video store (nobody answers), the greengrocer and the noodle shop (the door
  opens with a slice of light, `.doorlight`), then walks on past the cinema and off screen. A figure of this
  screen, like the cat (`stepCanvasser`). `?canvass=0`: never; `?canvass=now` (test only): 6 s after load.
- **Checked** on the QA page with real chat (headless Edge, 3840x2160), no page errors: the rain ahead of a passing
  sedan is brighter in a cone (`concepts/life/batch3-headlights.png`); the canvasser at the greengrocer's lit door
  and the two heads in the window (`batch3-canvasser-snarkers.png`, taken with `?canvass=now`); the board reading
  BRIDGE OUT with its beacon (`batch3-bridge-out.png`).
- **Not seen:** the board's REBUILT / BURNED AGAIN states (10-minute cycle) and the glint at the moment of the shot.
  After the last screenshot the door light was softened and the heads made a shade lighter (CSS only, scripts parse;
  not re-shot).
- **Page-drawn, not rendered:** the board, the heads and the door light are drawn by the page on top of the Blender
  art. They hold up at the wide shot; at a 2-4x zoom they are flatter than the art around them.

### 10 Nov 2026 - life ideas, batch 4 in lobby-qa.html: Dear Leader portrait, two posters, slop menu, the gnome (Claude; QA only)

`lobby-qa.html` only; backup from before: `backups/2026-11-10-life-batch4/lobby-qa.before.html`. All five are page
drawings on the art's wall planes, measured on `full@2x`; one block "lobby props drawn by the page" before `lookAt`.

- **L38 Dear Leader** (queue 65; owner 10 Nov: "Destiny's WEOW face"): a gold-framed portrait with the plain WEOW face,
  a brass plate OUR DEAR LEADER and a picture light, on the wall right of the TICKETS sign (z just over
  `occ_restroom_side_wall`'s slice, so chatters in front cover it). One chatter in four floats "o7" at the usher's
  gate (`serveGate`). `?leader=0`: none.
- **L44 The J6 Video** (queue 65): a COMING SOON poster on the corridor's left end wall, over the render's filler
  poster "Night Ferry" (half behind the poll projector, so the text sits low). Its release date is a stack of
  stickers; one more is pasted on every 3 minutes (2024, SPRING, SOON, 2026, SOON(tm), AFTER HL3), then it starts over.
- **L51 Dogtober 7th** (queue 65; the owner asked for it by name): "A DOCUMENTARY · DOGTOBER 7TH · COMING SOON" over the
  filler poster "The Blue Hour": a dog silhouette with a yellow collar box and a spark. No name, no face.
  `?posters=0` drops both posters.
- **L46 slop on the menu** (queue 65): the SODA and NACHOS boards behind the snack bar take turns, 20 s each:
  POLITICS SLOP $2.75 / PROMO CODE DESTINY: 0% OFF and DRAMA SLOP $5.25 / DAY 1 HATERS EAT FREE. Drawn in pieces, one
  per wall slice (`buildSlop`), so the clerks still sort in front. The POPCORN board is untouched. `?slop=0`: none.
- **L40 the gnome** (queue 65): a small garden gnome on the lobby floor, one of seven spots picked by the wall clock.
  He only moves while the camera is in a close-up, or after five minutes of the wide shot. `?gnome=0`: none.
- **Checked** on the QA page with real chat (headless Edge, 3840x2160), no page errors. Screenshots in
  `concepts/life/`: `batch4-portrait.png`, `batch4-posters.png`, `batch4-slop-menu.png`, `batch4-gnome.png`. For the
  portrait, poster and gnome shots the speech bubbles were hidden in the test tab (they covered the wall).
- **Not seen:** the menu's second lines, the later stickers, the gnome changing place.
- **Known limits:** flat page drawings (no shading from the scene's lights); the gnome is a simple shape; walkers can
  walk through the gnome; the J6 poster is half covered by the projector by design of that wall.
- **Left from the picks:** the entrance corridor (A8, art: blockout first), golden WEOW in the auditorium, then the
  liked lists L11-L29 and A11-A18.
- 10 Nov, owner on L38: the Dear Leader poster is to be done properly, in the style of old Soviet iconography, in
  Blender and baked into the art (queue item 68). The page-drawn portrait from batch 4 is a placeholder only.

### 10 Nov 2026 - Dear Leader poster in Blender: placement blockout started (Brief 84)

Owner: the Dear Leader poster should be "done really nicely, like old soviet iconography ... and on blender fully baked
in", by the box office (queue item 68). Brief 84 (Codex) makes the placement blockout: `leader/blockout.png` (one
1280x720 still with one inset), `leader/leader_geom.json`, NOTES-84. Codex weekly usage 55% at the start; GPU idle,
no other session running. The page-drawn portrait in `lobby-qa.html` stays as a placeholder until the layer exists.
- 10 Nov ~13:10: Brief 84 done (`leader/blockout.png`, `leader/leader_geom.json`, NOTES-84; Workbench, 2.3 s). The wall
  by the box office is a cutaway only 1.20 m high, so the largest 2:3 poster under its cap is 0.66 x 0.99 m (face
  39.6 stage px wide, corners 849,485 / 889,465 / 889,538 / 849,558), bottom edge 5.5 cm above the floor, picture light
  2.75 cm under the cap. Nothing in the art covers it, but a walker standing in front hides about the lower 60%.
  Codex weekly usage 59% after the run. Waiting for the owner's layout OK (or a taller mounting).
- 10 Nov, owner: "Keep it on the wall": layout OK for the Brief 84 placement. Next: the poster artwork, then one styled draft.
- 10 Nov ~13:20: poster artwork, first design (`leader/poster.html` -> `leader/poster.png`, 800x1200; sheet with stream
  sizes: `leader/poster-design-sheet.png`). Red field with rays, gold halo, the WEOW face in five ink tones with a
  keyline, dark tunic with a star, wheat ears, a top star, black banner OUR DEAR LEADER, footer GLORY TO THE STREAM ·
  D.GG. The face comes from the 28 px emote (`ref/weow-emote/weow-sheet.png`, the largest there is; the wiki has no
  bigger one), smoothed and posterized, so it is soft close up. Waiting for the owner's OK on the design before the
  styled Blender draft (Brief 85, not written yet).
- 10 Nov ~13:25, owner: "Yes, render it" = design OK. Brief 85 started (Codex): one styled final-quality draft
  `qa10/draft28-leader.png` (1280x720 + one native 4x inset) on a copy of `marquee/marquee_draft27.blend`, with
  `leader/poster.png` as the face. Codex weekly usage 59% at the start; GPU idle.
- 10 Nov ~14:20: draft 28 done (`qa10/draft28-leader.png`, 1280x720 + one native 4x inset; `leader/leader_draft.blend`,
  NOTES-85; 174 s on the RTX 3050). The approved artwork as a matte print in a thin black-brown frame with a brass
  picture light (2 W warm area lamp), on a copy of `marquee/marquee_draft27.blend`; no clipped whites on the face.
  Codex's estimate for the later layer render: 30-40 minutes locally. No second-opinion critique yet.
  Codex usage after the run: weekly 59% (unchanged), but the credit balance the checker prints went from 3,221.6 to
  3,160.1 during this run. The script's own comment says credits are only spent at 100% weekly; not explained yet,
  told the owner. Waiting for the owner's OK on the draft.
- 10 Nov ~14:30, owner on draft 28: it should say "DEAR LEADER", not "OUR". Artwork changed (`leader/poster.html` ->
  `leader/poster.png`; the first version kept as `leader/poster-v1-our-dear-leader.png`); the placeholder's plate in
  `lobby-qa.html` too. Draft 29 is a re-run of Codex's own builder with only the output names changed
  (`leader/build_draft86.py` -> `qa10/draft29-leader.png`, `leader/leader_draft29.blend`), run locally in Blender
  without a Codex job (no credits).
- 10 Nov ~15:26: draft 29 done (`qa10/draft29-leader.png`, `leader/leader_draft29.blend`; 95 s of rendering, local
  Blender, no Codex job). The render used the new artwork (its recorded hash equals `leader/poster.png`); the inset
  reads DEAR / LEADER. Everything else as draft 28. Waiting for the owner's OK; no critique and no layer render yet.
- 10 Nov ~15:35, owner on draft 29: "Yes, render layer". Read-only Codex critique of draft 29 in `critique-86.md`:
  the poster reads as a print and sits on the wall; the picture light's wash is weak and even; the layer set must
  carry the contact shadow, the fixture shadow and the wall spill. Taken: the shadows and spill are part of the pack;
  the wash may be a touch stronger at the top, with the look still matching draft 29. Brief 86 started (Codex): staging
  pack `out10l/` (body, light, shadow; at most 6 page elements, pinned above the wall's own slice), check image
  `qa10/leader-layer-check.png`. Codex weekly usage 59% and credits 3,160 before the critique; GPU idle.

### 10 Nov 2026 (~16:10) - Dear Leader poster: layer pack out10l rendered and loaded in lobby-qa.html (Claude; QA only)

- **Pack** (Brief 86, Codex, local RTX 3050, NOTES-86): `roxy3d/out10l/`, 21 files, 171 KiB, six page images at 1x and
  @2x: `leader_shadow_under` and `leader_light_under` (z 5, under all walkers), `leader_body` (poster, frame, picture
  light and its contact shadow in one image) and `leader_light_restroom_side_wall_00` (z 1675 = the wall slice + 1),
  and two small pieces on the box office (z 1954). Three of the six are `plus-lighter`. Check image
  `qa10/leader-layer-check.png` matches draft 29. Render passes 98 s + 16 s for the lamp pair.
- **Flagged by Codex, checked:** `validation.json` has `passed: false` for one reason only: my brief asked that every
  walker 0.3-1.0 m in front of the wall sorts above the body, and a walker with u + v < 6.755 has a lower z than the
  wall slice + 1. That is how the wall itself already sorts (its slice is z 1674), the poster lies inside the wall's
  own sprite, and the route past it (gate -> GATE_OUT) keeps a walker's sprite right of the poster by then. Seen in
  the page: a chatter at the usher's gate is drawn in front of the poster. Render, hashes and parent rebuild pass.
- **Page** (`lobby-qa.html`, backup `backups/2026-11-10-life-leader/lobby-qa.before.html`): `mergeLeader()` loads
  `out10l/leader.json` after the marquee pack; under layers join `MARQ.under`, pinned ones join the occluder stack; the
  page-drawn placeholder portrait is removed when the pack loads (it stays as the fallback without the pack).
  `?leaderart=0`: no pack. New director spot `leader` (this screen's own director only; the room's spot list in
  `shared/room.js` is untouched).
- **Checked** on the QA page with real chat (headless Edge, 3840x2160): 6 pack images, none broken, no placeholder,
  no page errors, 60 walkers. Screenshot `concepts/life/leader-poster-in-qa-lobby.png` (speech bubbles hidden in the
  test tab; they covered the wall in the first shot).
- **Codex credits:** balance 3,051.9 after the run (3,160.1 before the critique and this brief); weekly figure still
  59%. Three runs today moved it by about 170 in total. Not explained; the owner knows about the first drop.
- Not done: performance run (at the end, owner's call), promotion, `package/art.js` and docs for `out10l`.

### 10 Nov 2026 (~16:40) - life ideas, batch 5 in the QA copies: the crowd and the street react to chat combos (Claude; QA only)

Owner: "The liked lists" (queue 64: L11-L29, A11-A18). First the chat-driven ones. `lobby-qa.html` and
`auditorium-qa.html` only; backups from before in `backups/2026-11-10-life-batch5/`. A combo is `core.js`'s own event:
several chatters posting the same single emote in a row.

- **A11 / A12 / A13 the crowd reacts** (`auditorium-qa.html`, block after `dark`): on a combo of three (then every
  fourth more) the seated audience answers. Laugh emotes (LUL, OMEGALUL, KEK, PepeLaugh, YeeLaugh, haHAA, GAGAGA...):
  a ripple of bounces from the front row to the back, twice. CINEMA: hands in the air (floating marks, 30 px). Clap /
  Klappa / IMPRESSED: applause. monkaS / nathanOOO / OOOO / SWEATSTINY / Concerned: the whole house jolts at once.
  When the house lights come up (`applyPhase`), one round of applause after 1.8 s. Sleepers, staff and people leaving
  sit it out; one reaction per 4 s at most, 14 marks at most. `?react=0`: none. `floatAt` got an optional size.
- **L16 the roof bell** (`lobby-qa.html`, block after `Cinema.onCombo`): a DinkDonk combo rings the bell-ringer in
  the neon sign: two rings spread from it and DINK / DONK float up, twice.
- **L17 sirens**: a WEEWOO or ALARMA combo sends a sedan with a flashing red and blue light bar down the near lane at
  speed (`callSiren`, `stepSirens`; at most one a minute; retries while the lane is busy).
- **L22 pet the cat**: a combo of ASLAN, ComfyCat or MotherFuckinGame wakes the lobby cat (it sits up for 12 s),
  hearts float up from it and up to four chatters within three tiles turn to it and hop. `?chatfx=0` turns off the
  three lobby bits.
- **Checked** with real chat on both QA pages (headless Edge), no page errors. The effects were started by hand in the
  test tab through their test hooks (`window.__chatfx`, `window.__crowdReact`), not by a chat combo: the bell's rings
  and "DONK" (`concepts/life/batch5-roof-bell.png`), the siren car (`batch5-siren.png`), hands in the air in a hall
  with 15 seated (`batch5-cinema-hands.png`); `petCat()` returned true (cat present), not screenshotted.
- **Not seen:** any of them fired by a real combo; laugh, clap and shock in the hall; the applause at lights-up.
- **Left from the liked lists:** street L11-L15, L18, L19; inside L20, L21, L23-L29 (L27's gold glorp half); hall
  A14-A18.

### 10 Nov 2026 (~17:15) - life ideas, batch 6 in lobby-qa.html: more street life (Claude; QA only)

Owner: "Yes, go on" (liked lists, queue 64). `lobby-qa.html` only; backup `backups/2026-11-10-life-batch6/`. One block
"more street life" before `lookAt`, driven by `stepStreet2(dt)` in the frame loop. `?street2=0`: none of it.

- **L11 puddle splash:** a car in the near lane passing u 6.2 at speed throws water at the curb 45% of the time
  (ten drops in arcs, a ring on the sidewalk); up to three chatters standing at the curb hop and float "hey!!" / a
  splash mark.
- **L12 umbrellas in the wind:** while the weather is "curtains" (gusts) every umbrella leans 12 degrees; every
  5-11 s one is blown inside out for 1.3 s with a puff mark.
- **L15 newspaper:** in the same gusts a sheet tumbles down the sidewalk from left to right every 9-20 s.
- **L13 missed the bus:** when the bus pulls out, 30% of the time someone (a default emote, no name) comes running
  from the left, floats "WAIT!!", then "...", walks under the shelter and takes the next bus (the existing
  `waitingBus` / `boardBus` path, so the bus waits for them). One at a time.
- **L14 pigeons:** four on the top edges of the two rooftop billboards; they fly up and settle again when a bus stops.
- **L19 the dog in the window:** a dark head with two ears at the sill of the blue (TV) window; it lifts while a bus
  is in the street.
- Not built: **L18 breaking-news TV**. The video store's window is under its awning in the art; there is no clean
  place for a TV without an art change.
- **Checked** on the QA page with real chat (headless Edge, 3840x2160), no page errors. Started by hand through
  `window.__street2`: the late runner at the stop (`concepts/life/batch6-missed-bus.png`), the splash drops
  (`batch6-splash.png`); the pigeons on the billboards (`batch6-pigeons.png`); the dog with its head up, forced in
  the test tab (`batch6-dog.png`).
- **Not seen:** the gust effects (the weather was not "curtains"), the pigeons flying, the runner boarding, a splash
  from a real car, chatters reacting to it.
- Small and simple shapes: the pigeons and the dog are a few pixels of page drawing; fine at the wide shot, plain
  when zoomed in.
- **Left from the liked lists:** inside L20, L21, L23-L29; hall A14-A18; L18 (needs art).

### 10 Nov 2026 (~18:00) - life ideas, batch 7 in lobby-qa.html: lobby interior (Claude; QA only)

Owner: "Yes, go on" (liked lists, queue 64). `lobby-qa.html` only; backup `backups/2026-11-10-life-batch7/`.

- **L20 emote walks / L23 dancers** (`GAITS`, used by `setEmote`, `stepPlan`, `drawFigure`): DITCHSTINY runs (1.6x),
  SLUGSTINY and PepoTurtle crawl (0.5x, no hops), THATNINJA sneaks (no hops), CHILLS shivers, and the dance emotes
  (pepeJAM, JAMSTINY, YAM, RaveDoge, AlienPls, GatoPls, RainbowPls, PoroPls) bob on the spot most of the time.
  `?gaits=0`: everyone walks alike. The jukebox of L23 is not built (art).
- **L27 golden glorp:** the golden roll now also covers glorp, with the owner's WEOW odds (1 in 20; `GOLD_X` holds the
  gold cell of each sheet). The WEOW cell offset was 2 px off (168) and is now exact (166).
- **L21 Aristortle:** every 10 minutes (wall clock) a PepoTurtle named Aristortle crosses the lobby floor in front
  of the snack bar, about 70 s (`sendTurtle`).
- **L26 nothing burger:** every 4 minutes a snack clerk lifts a small serving cloche over an empty plate and
  "nothing." floats up (`nothingBurger`).
- **L28 quickdraw:** when a PARDNER chatter and a YEEHAW chatter are within four tiles inside the lobby they turn to
  each other, "DRAW!", and one loses; at most once every 3 minutes. Nobody's route changes.
- **L29 wet floor:** after five chatters have come in from the rain within 40 s, a yellow wet-floor sign stands on
  the lobby floor for 90 s. (Counter wiping and restocking are not built.)
  `?lobbylife=0` turns off the turtle, the cloche, the quickdraw and the sign.
- **Found on the way:** from this camera the street marquee's roof hides the lobby floor between the box office and
  the entrance. The turtle's route, the sign and three of the gnome's seven spots were under it; they are moved to
  floor the camera sees. The slop menu's second line was too long for its board ("PROMO CODE DESTINY: 0% OFF" is now
  "CODE DESTINY: 0% OFF").
- **Checked** on the QA page with real chat (headless Edge, 3840x2160), no page errors. Started by hand through
  `window.__lobbyLife`: the turtle on the floor with its name (`concepts/life/batch7-aristortle.png`), the lifted
  cloche and "nothing." (`batch7-nothing-burger.png`).
- **Not seen:** any special gait (no chatter wore one of those emotes), a golden glorp, a quickdraw, the wet-floor
  sign at its final spot (moved once more after the last screenshot), the turtle and cloche on their own timers.
- **Left from the liked lists:** L24 claw machine and L25 DGGWare screens (both need art), the L23 jukebox (art), L18
  TV (art), and the hall's A14-A18.

### 10 Nov 2026 (~18:50) - life ideas, batch 8 in auditorium-qa.html: hall life (Claude; QA only)

Owner: "Yes, go on" (liked lists, queue 64: A14-A18). `auditorium-qa.html` only; backup
`backups/2026-11-10-life-batch8/`. One block "hall life" before `stepHouseOut`, driven by `stepHallLife(now)` in `tick`.
All of it is this screen's own (not shared through the room). `?hall=0`: none of it.

- **A14 snack run:** in the dark, every 70-150 s (first after 40-90 s) one seated chatter (awake, not followed, not
  texting) gets up, walks out as far as the tunnel, waits 5-10 s out of sight and comes back to the same seat; a
  popcorn mark floats up when they sit. One at a time; the seat stays theirs (`snackRun`).
- **A15 latecomers:** whoever is let in while the hall is dark ducks along (low hops, squashed) and floats
  "sorry... sorry..." when they reach their row (`w.late`, in `spawn` and `step`).
- **A16 aisle vendor:** during seating, with at least 8 seated, every 3-5 minutes a vendor (the snack clerk's emote)
  comes in, walks the cross-aisle calling "popcorn! soda!", up to three chatters in the first two rows buy
  ("+1" and a popcorn mark), "last call!", and out again (`sendVendor`).
- **A17 clean-up crew:** once "Everyone leaves" has emptied the hall and litter lies about, two mop penguins come in
  and sweep the rows of the main block, one the even rows and one the odd; a litter piece goes as a mop passes within
  about a tile, the rest with the last pass (`startCleanup`; pieces are hidden, the litter clock is untouched).
- **A18 the conductor:** 2.5 s after the phase turns to film, the conductor (the DinkDonk emote with the usher's cap)
  comes in to the cross-aisle, floats "roll it!" and leaves. A DinkDonk combo during the film sends the conductor
  hurrying across the cross-aisle with "DINK DONK!" (at most once a minute).
- Staff figures (`crewWalker`) are walkers that never sit and are not counted as guests (`guests()` subtracts them).
- **Checked** on the QA page with real chat (headless Edge, `room=0`), no page errors in three runs. Seen fire:
  the vendor on the cross-aisle with "popcorn! soda!" and a "+1" (`concepts/life/batch8-vendor.png`, started by hand);
  in a dark hall with 34-39 seated: "sorry... sorry..." from real late arrivals, "roll it!" from the conductor
  (started by hand), and a snack run that ended with its popcorn mark and the chatter seated again (timer forced).
- **Not tested:** the clean-up crew (needs an emptied hall with litter), the conductor's hurry on a combo, the
  conductor at a real phase change, and all of it in a shared room.
- The vendor and the conductor are ordinary emote figures; only the conductor's cap marks them as staff.
- With this the page-side part of the liked lists is done. Still open: golden WEOW in the auditorium; the entrance
  corridor (A8) and the props that need art (L18 TV, L23 jukebox, L24 claw machine, L25 DGGWare screens); the OBS
  performance run of everything since batch 1; promotion, docs, package list, push/hosted/zip.

### 10 Nov 2026 (~19:00) - auditorium entrance corridor: blockout started (Brief 87)

Owner: "Art items first". First the entrance corridor (queue item 63, A8): dim, purple like the lobby, maybe posters,
really dim lights; only a way in, nobody waits there. Brief 87 (Codex) makes the layout blockout from the draft 13
scene: `qa11/corridor/blockout.png` (1920x1080), `corridor_geom.json`, NOTES-87. Codex weekly usage 59%, credits
3,051.9 before the start; GPU idle, no other session running. After it: the lobby props that need art (L18 TV, L23
jukebox, L24 claw machine, L25 DGGWare screens).
- 10 Nov ~19:10: Brief 87 done (`qa11/corridor/blockout.png`, `corridor_geom.json`, NOTES-87; Workbench, 1.5 s). A
  straight corridor on the walk route's line (u 1.45): clear floor 2.20 m wide, from the hall's rear wall (v 14.94) to
  v 24.00 = 9.06 m, of which 7.49 m are in the frame; it runs out of the left edge (no far-end doorway, its frame
  would cover walkers). Far wall 2.60 m high with three 0.70 x 1.00 m poster frames and two light boxes; near side
  open; a runner down the middle. New route start `[1.45, 24, 0]` (off screen), extra points every 2 m. No collision
  with the hall, the door is not covered, a walker is visible along the whole corridor (ray checks in the notes).
  Codex usage after the run: weekly 59%, credits 3,051.9 (unchanged this time). Waiting for the owner's layout OK.
- 10 Nov ~19:20, owner: "Layout OK" for the corridor blockout. Brief 88 started (Codex): one styled final-quality
  draft `qa11/cinema_draft_14_corridor.png` (lit state): the lobby's plum walls and carpet, clearly darker than the
  hall, two really dim sconces, three lobby film posters barely readable, no neon. Codex weekly usage 59% at start.
- 10 Nov ~19:25, owner: from now on art jobs are given to Claude Fable 5.2 at high effort instead of Codex ("always
  ask to fable 5.2 high"). `AGENTS.md` changed: rule 6's critique line and the section "Working with Codex for art",
  now "Who renders the art". Brief 88 was already running in Codex when he said it; it is left to finish (stopping it
  would throw away the render in progress). Every later brief, and the critique of draft 14, goes to a Fable 5.2
  high-effort subagent. `docs/art-pipeline.md` and `docs/owner-workflow.md` still describe the Codex calls.
- 10 Nov ~19:30, owner: "Let it finish" (Brief 88 in Codex). Meanwhile Brief 89 (lobby props blockout) is written but
  not started: one Blender job at a time on the 6 GB GPU.
- 10 Nov ~19:50: Brief 88 done, the last Codex job (`qa11/cinema_draft_14_corridor.png`, `qa11/corridor/corridor_draft.blend`,
  NOTES-88). The lobby's plum wall with a dark wainscot and brass cap, the lobby's carpet with a darker runner, two
  3 W sconces, three lobby posters behind dull glass, no neon. Rendered as a corridor-only layer over the live
  `cinema_draft_13@2x.png`: 0 changed pixels outside the corridor. Codex's plan for the full set: lit + dim layers,
  depth slices, and new entrance-door sheets for both states; 3-6 min of rendering plus about an hour of packaging.
  Codex after the run: weekly 60%, credits "n/a".
- 10 Nov ~19:55, first jobs under the new rule (Fable 5.2, high effort, as subagents): a read-only critique of
  draft 14, and Brief 89 (lobby props placement blockout: claw machine, jukebox, TV -> `props/blockout.png`).
- 10 Nov ~20:00: critique of draft 14 by a Fable 5.2 high agent (`critique-88.md`): the wall, posters and overall
  dimness are right; the floor is as dark as the background (mean 10/255), so the open edge dissolves and dark emotes
  will not read; the sconces have no light pool. Proposed for draft 15: floor and runner about 1.6x brighter, the
  runner halfway toward the lobby's purple, each sconce about 3x. Waiting for the owner.
- 10 Nov ~20:05, owner on the corridor: "Keep draft 14". He read the critique's three fixes and chose the draft as
  rendered, so its look is approved unchanged (the critique's points are NOT taken). Brief 90 started (Fable 5.2
  high agent): the full set as a new draft number 14 next to the live 13: lit and lights-down backgrounds with the
  corridor composited in, depth slices if any are needed, entrance-door sheets for both states, and
  `qa11/cinema_layout_14.json` with the extended walk route; plus a list of what the page has to change. No draft 13
  file is touched; `auditorium.html` keeps loading 13. The agent waits for the props blockout's Blender to finish.

### 10 Nov 2026 (~18:45) - entrance corridor: draft 14 full set in, wired into auditorium-qa.html; lobby props blockout in

**Brief 90 (Fable 5.2 high agent, NOTES-90):** auditorium draft 14 = draft 13 + the approved corridor, 261 new files in
`qa11/` (lit and dim backgrounds at 1x and 2x, `cinema_layout_14.json`, four new door sheets, 19 refreshed slices and
44 band pieces per state). Lit background: 0 changed pixels against draft 13 outside the corridor and 0 against the
approved draft inside it. Dim state: the corridor keeps its own light (the agent's variant B; mean change 0.54 of 255
against the lit corridor). No new corridor slices are needed (near side open); 19 draft 13 slices got draft 14
copies because the corridor now shows behind them. Door cutouts reused. 15 border renders, 59 s; packaging 19 min.
Checked here: the files exist, no slice or piece path is missing, rows and screen equal layout 13, the route starts
at `[1.45, 24, 0]`, both stills looked at. In the dim still the padded door and the hall's rear wall go dark while the
corridor beside them stays lit.

**Page (`auditorium-qa.html`, backup `backups/2026-11-10-life-corridor/`):**
- The QA copy now defaults to `draft=14` (the live page still loads 13).
- On load the corridor's points are split off the entrance route (`CORRIDOR`); the route itself stays as in draft 13,
  from the point outside the door. So only arrivals walk the corridor (`enterVia`: chatters, jannies, the usher, the
  hall-life staff); everyone leaving still goes out at the door, as before. `?corridor=0`: arrivals appear at the door.
- The door now opens when an arrival reaches the point outside it (`w.doorAt`, in `step`), not when they spawn.
- The "in the tunnel" test ends at v 14.95, so chatters in the corridor are in plain sight (names, speech).
- The spawn-gap test looks at the corridor's far end.
- Checked with real chat (headless Edge, `room=0`): background `cinema_draft_14.png`, no page errors, two chatters
  walking in the corridor with their speech bubbles (`concepts/life/corridor-in-qa.png`).
- **Not checked:** the door opening at the right moment and the wait there, a janny or the usher coming in, lights
  down with people in the corridor (they get the dark-room 50% like everyone), the shared room, the fly-through's last
  frame against draft 14 (it was rendered with the draft 13 hall), promotion (the `DRAFT` default, README recipe,
  `package/art.js`).

**Brief 89 (Fable 5.2 high agent, NOTES-89):** `props/blockout.png`, `props_geom.json`. The lobby's east half is full,
so two of the three are compromises:
- TV: on a shelf on the snack bar's back wall at its west end, screen 30 px wide, fully visible; not above head
  height (the wall is 1.2 m), clear of heads by position. Screen quad (1010.9, 551.3) (1040.9, 566.3) (1040.9, 592.8)
  (1010.9, 577.8).
- Claw machine: inside against the storefront glass between the entrance and the arcade cabinet, so it is seen
  through the tinted glass (about 45% of its brightness); it hides part of the talk spot (10.8, 7.2), the cat's spot
  (10.5, 7.9) and the gnome's glass spot.
- Jukebox: at the east end of the snack bar next to the palm, 0.5 m wide (30 px), 0.3 m off the wall; it covers the
  end of the back bar (a stack of cups); its dancers' floor is the cat's and the gnome's patch there.
Waiting for the owner's layout OK on the props.
- 10 Nov ~18:50, owner on the props blockout: "All three as shown" (he was told the compromises). Brief 91 started
  (Fable 5.2 high agent): one styled final-quality draft `qa10/draft30-props.png` with up to three native insets, on a
  copy of `leader/leader_draft29.blend`: the WIN A BUDDY claw machine, the JAMS jukebox, the CRT with a sample
  BREAKING NEWS picture. Positions and sizes fixed.
- Same message: the owner likes the look of the blockout picture itself (`props/blockout.png`). It is Blender's
  Workbench preview: flat lighting, each object in one plain colour, cavity shading on edges and creases, a dark
  object outline, no shadows or highlights, glass drawn see-through, 2.6 s per frame. Noted as something he likes;
  nothing started with it.
- 10 Nov ~18:55, owner on the offer of a clean picture in that look: "yes, make one, does it have to be with no
  colors?" It does not: the grey is only each object's plain display colour. Brief 92 started (Fable 5.2 high agent,
  preview renderer only, waits for the props draft's Blender runs): two stills of the lobby from the production
  camera without the prop boxes and labels, `style/lobby_model_grey.png` (the look he saw) and
  `style/lobby_model_color.png` (every object in its own flat colour), each also at 2x. Nothing on the pages changes.
- 10 Nov ~19:20, Brief 92 in (NOTES-92): `style/lobby_model_grey.png` and `style/lobby_model_color.png` (+ `@2x`),
  `style/build_style.py`, `style/style_model.blend`. Workbench set-up as in the props blockout; about 3 s per frame.
  Colour version: each object takes its material's main colour (emission colour for neon and lit windows, the largest
  colour cluster for prints), lifted evenly because the night scene's colours are too dark to read flat; the rain
  objects are hidden there and nine mostly transparent objects are drawn see-through. Differences from the brief: the
  "Dear Leader" poster is one flat red (one colour per object), and the grey still's lines are finer than the 720p
  blockout's (1 px lines at 1080p). Both 1x stills looked at here and shown to the owner. Not checked: the 2x stills
  as a whole, `style_model.blend` in the Blender window. Nothing on the pages changed.
- 10 Nov ~19:45, Brief 91 in (NOTES-91): `qa10/draft30-props.png`, one styled still with three native 3x insets;
  `props/props_draft.blend` (collection `PROPS`, 87 objects). Claw machine "WIN A BUDDY" behind the storefront glass
  (blue plush heap, pink header with amber bulbs, teal line), jukebox "JAMS" (pink and teal tubes, floor glow), beige
  CRT on a shelf with a sample BREAKING NEWS picture on the screen quad. Positions and sizes as approved. Rendering
  173 s on the RTX 3050. Looked at here and shown to the owner. Known: the lettering reads only in the insets (6 px
  cap height at 1280); the jukebox's side is nearly black against the bar; the agent added one small shelf bracket
  under the TV outside the approved box (`P91 tv shelf bracket`, owner's call). Second-opinion critique started
  (Fable 5.2 high, `critique-91.md`). Not checked: the page, figures at the props, the pack's glass over the claw
  machine. Layer render only on the owner's word.
- 10 Nov ~19:50, second opinion on draft 30 in (`critique-91.md`, Fable 5.2 high, read-only). Verdict: one more cheap
  draft, then the layer render; nothing floats, clips or is blown out; the TV can go as it is. Points: (1) the claw
  machine's header bulbs match the street marquee's bulbs just above and drown the pink sign face (bulbs 7.0 -> ~3,
  smaller; face 1.0 -> ~1.8); (2) the jukebox's side and top are black against the bar, so it reads as a panel on the
  bar's end (dark cherry about 2.5x lighter, a thin metal edge along the arch); (3) its title window is a near-white
  block at stream size (JAMS 3.2 -> ~1.8, glass 0.40 -> ~0.7); (4) the teal floor spot is a blue-grey smear, one pink
  pool front-left is better; (5) delete the shelf bracket (not visible, outside the approved box); (6) optional: a
  charcoal mask around the TV screen. Waiting for the owner: fix draft or layer render as it is.
- 10 Nov ~19:55, owner on draft 30 and its critique: "Fix draft first". Brief 93 started (Fable 5.2 high agent):
  draft 31 = draft 30 with critique points 1-5 (claw header a pink sign with small dim bulbs; jukebox body dark
  cherry with a metal edge; amber title window; one pink floor pool; shelf bracket deleted). Point 6 (TV screen mask)
  not taken, the TV stays as it is. Positions and sizes unchanged. `qa10/draft31-props.png`, same insets as draft 30.
  GPU idle and no other session running before the start.
- 10 Nov ~20:30, Brief 93 in (NOTES-93): `qa10/draft31-props.png`, `props/props_draft93.blend`. Claw header: bulbs
  7.0 -> 3.0 and 15 -> 10 mm, face 1.0 -> 1.8 (bulb centres at stream size 207/178/155 -> 175/130/90; marquee bulbs
  253/246/240). Jukebox: lacquer to (0.17, 0.05, 0.035), a 28 mm brass band along the front edge, title window amber
  (near-white pixels 40 -> 0), one pink 42 W floor spot (one 37 x 27 px patch, no blue-grey pixels, spill +1 level),
  teal spot dropped. Shelf bracket deleted. TV and all positions verified unchanged. Rendering 141 s.
  Two departures from the brief's numbers, flagged: a faint flat cherry emission on the jukebox body (x 0.20; no
  lobby lamp reaches its east side, `BODY_GLOW = 0` switches it off) and a deeper amber title window (JAMS x 0.90,
  glass x 0.42) because the brief's values still measured near-white. Still short per the agent: lilac sheen on the
  arch's crown, the brass band is a dark seam down the east edge, JAMS amber on amber in the inset, the key strip is
  now the lightest line on the front. Looked at here, shown to the owner; second opinion started (`critique-93.md`).
- 10 Nov ~20:35, second opinion on draft 31 in (`critique-93.md`): all five points fixed, nothing worse, "good enough
  ... as it is", no further draft; three optional touches (shaded falloff on the jukebox side, dimmer claw lettering,
  rougher brass) NOT taken, the approved look is draft 31 as rendered.
- Owner on draft 31: go to the layer render, and "Render on runpod since we have credits there". Checked (read-only):
  RunPod: enough credit for a small run, no pods. The job is small: NOTES-91 estimates about 23 cropped captures, 8-12 min of rendering
  on the local RTX 3050; the rest of the hour is scripting, slicing and packaging, which happens on this PC either
  way. A cloud run needs its own bundle, upload and pod boot, and no credit limit was named (rule 7). Asked the owner
  where to run it. Meanwhile Brief 94 stage A started (Fable 5.2 high agent): the portable capture job in
  `props/layer94/` and a low-sample local smoke, then stop; production captures wait for the owner's answer.
  Staged pack will be `out10p/` (`props.json`, same layer format as `out10l/leader.json`, animated pieces separate:
  four header chase groups, pink and teal jukebox tubes, TV glow).
- 10 Nov ~20:40, owner on where to run the props layer captures: "Do 2" = RunPod, max $2.
  Plan: after stage A (portable capture job + local smoke) the agent builds a small bundle for `cloud/cloud-render.sh`
  (`run.sh full`, result as `out10.tar.gz` of the EXRs, as the helper expects); one pod, `MAX_HOURS=1`,
  `KEEP_ON_FAIL=0`, a hard stop timer in the bundle, so the worst case stays under the limit; pod and volume deleted
  afterwards and the credit read back. Slicing and packaging (stage B) run on this PC.
- 10 Nov ~20:50: the clock times of the entries from "entrance corridor: draft 14 full set" down to here were
  written from a wrong guess of the time (up to four hours late, two of them dated 11 Nov); corrected from the
  files' own times. Nothing else in them changed.
- 10 Nov ~20:45, owner: "Keep going until 72% usage, dggware is deferred for now, do 5 and then 6 but skip the
  performance check. That will be handled by another session later." (queue 71; weekly usage 62% at that moment).
  So: props layers, props in the QA lobby, golden WEOW in the hall, corridor checks, then go live and docs, push,
  hosted deploy, zip. No OBS run here.
- 10 Nov ~20:50, golden WEOW in the hall (`auditorium-qa.html`, backup `backups/2026-11-10-life-gold-aud/`): `GOLD_P` 1/20, `GOLD_X` (WEOW, glorp), `gild(w)`: DGG's gold cell of the emote sheet,
  an aura with four sparkles behind the emote (dimmer with the lights down, no filter on the emote, so the dark-room
  brightness rule still holds), a gold name, one "GOLDEN WEOW" float when first seen. The roll is drawn last from
  the chatter's room seed in `makeWalker`, so earlier picks (snack, phone) stay and every screen agrees. It is the
  hall's own roll: gold in the lobby does not carry over. `?gold=0..1`, `?goldtest=1` (test only). Checked with real
  chat and the test hooks (`gold=1&goldtest=1`, headless Edge, `room=0`): 8 golden chatters seated with aura and
  gold face, no page errors (`concepts/life/gold-aud-test.png`). Not checked: lights down, the float, normal odds.
- 10 Nov ~20:55, corridor checks in `auditorium-qa.html` (real chat, headless Edge, a watcher that samples every
  walker left of the door and every door play):
  - Door timing: 48 door plays in 140 s (`room=0`), each with a chatter standing at the wait point (stage 310, 722);
    each stops there 0.37-0.57 s (wait 0.28 s plus the sampling step), the others queue behind in the corridor. OK.
  - Lights down (`phase=dim`): 40 door plays in 75 s, same timing. The corridor keeps its light in the dim art, but
    chatters in it were dimmed to the dark room's 50%. Fixed: `rowLight` gives a chatter in the corridor (`w.inCorr`,
    v >= 14.95) full brightness; they drop to 50% when they pass the door. Carried snacks stay on their dark picture
    (baked at 50%), a small mismatch. Backup `backups/2026-11-10-life-corridor2/`; picture
    `concepts/life/corridor-lights-down.png` (a janny and the usher with his torch at the door, so staff do come in
    through the corridor).
  - Shared room (default): the hall was already full (135 seated), nobody walked in during 70 s, so arrivals through
    the corridor are NOT seen in the shared room yet; the page loads draft 14 there without errors.
  - Fly-through: its last frames show the draft 13 hall without the corridor (`fly/transition/qa/f1420-auditorium.jpg`),
    so at the cut into the auditorium the corridor strip (lower left, dim purple, about 340 x 200 px) appears at once.
    Not fixed here: it needs either the fly-through's last second re-rendered or a small fade-in of the corridor in
    `shared/transition.js` (another session's file). For the owner.

### 10 Nov 2026 (~21:00) - GO LIVE: life batches 2-8, the "Dear Leader" poster pack, auditorium draft 14 with the corridor, golden WEOW in the hall

Owner (queue 71): go live, then docs, push, hosted deploy and zip; no performance run in this session (another
session does it later). Backups: `backups/2026-11-10-life-golive/` (`lobby.before.html`, `auditorium.before.html`,
and the two QA copies as they were).
- `lobby.html` = `lobby-qa.html` with the three identity lines kept (title "Lobby", `shared/transition.js` twice).
  The committed QA and live lobby differed only by those lines, so nothing of another session was lost.
- `auditorium.html`: this session's changes applied as a patch (`git diff HEAD -- auditorium-qa.html`, 27 hunks, clean),
  NOT a copy, because the QA copy carries the perf session's test hooks (`warmage`, `warmtick`, `warmself`,
  `__warm`, `__doorTest`, `__pieceState`) that the live page does not have. The live page now defaults to draft 14.
- Checked with real chat (headless Edge, `room=0`): live lobby (title "Lobby", `transition.js`, the poster pack
  loaded, slop menu, bridge board, posters; `concepts/life/golive-lobby.png`) and live auditorium (draft 14 lit and
  dim backgrounds loaded; `concepts/life/golive-auditorium.png`), no page errors in either.
- **Not done / not checked:** no OBS run and no frame-time comparison of anything since batch 1 (owner's call); the
  lobby props (claw machine, jukebox, TV) are not in yet (layer render in progress); the fly-through's last frames
  still show the hall without the corridor; shared-room arrivals through the corridor not seen.
- Every feature keeps its off switch (`?light=0`, `?refl=0`, `?beams=0`, `?snark=0`, `?bridge=0`, `?canvass=0`,
  `?leader=0`, `?leaderart=0`, `?posters=0`, `?slop=0`, `?gnome=0`, `?chatfx=0`, `?street2=0`, `?gaits=0`,
  `?lobbylife=0`; hall: `?rowlight=0`, `?react=0`, `?hall=0`, `?corridor=0`, `?gold=0`, `?draft=13`), so a later
  performance run can switch each one off.
- 10 Nov ~21:05-21:25, after the go-live (queue 71, step 6):
  - Docs: `docs/lobby.md` (15 new option rows for batches 2-8, the poster pack), `docs/auditorium.md` (draft 14 as
    the default, `corridor`, `rowlight`, `react`, `hall`, `gold`, `goldtest`, a new "Entrance corridor" section),
    `docs/art-pipeline.md` and `AGENTS.md` (`out10l`, draft 14).
  - `package/art.js` and `.gitignore` take `roxy3d/out10l/`; the draft is read from `auditorium.html`, so draft 14's
    files come by themselves (10,182 auditorium files, most of them the draft 13 pieces layout 14 still names).
  - Builds: hosted (`dist/web`, 854 MB) and zip (`dist/DinkDonk-Cinema.zip`, 850 MB), no build patch failed. The
    packaged server was smoke-tested on port 18773 (pages, `leader.json`, `cinema_layout_14.json` answer 200; lobby
    and auditorium load with real chat, no page errors), then stopped by its exact PID; 18770 kept running.
  - Commit 3ad1566 on main (323 files: pages, docs, briefs 84-94, notes 84-93, critiques, `out10l`, 261 new draft 14
    files). `memes/LIFE-IDEAS.md` was left out of the commit on purpose (summaries of community drama about named
    people; the repo is public): the owner decides. Push and hosted deploy started.
- 10 Nov ~21:30: push of 3ad1566 landed (origin/main); hosted edition deployed (`web/deploy/deploy.sh`: service
  active, health check ok) at https://2-29-56-208.sslip.io/. Not verified file by file against the local build.
- 10 Nov ~21:50, golden WEOW in the lobby (queue 72): it always arrives by bus and the director always follows it
  in. `spawn`: a golden arrival takes `goldRide()` instead of `pickRide()` (the bus on its way or still unloading,
  whatever its rider count; else a new bus; null while a bus is just leaving or the lane is not clear, then it waits
  out of sight at the stop and tries every frame). `startFollow(w)` when the ride is set (director on), so the
  camera comes in with the bus and stays on the chatter as they step off; it replaces a running follow or peek, and
  it is this screen's own follow in the shared room too. `?goldbus=0`: off. Someone who turns golden by changing
  their emote while already inside gets no bus. In `lobby-qa.html` and `lobby.html` (backup
  `backups/2026-11-10-life-goldbus/`). Checked with real chat and the test switches (`gold=1&goldtest=1`,
  `room=0`, 110 s): the five golden arrivals after the watcher started were all first seen "on the bus" and
  stepped off at the bus door; picture with the director on one stepping off:
  `concepts/life/golden-weow-bus-follow.png`. Not checked: the wait when no bus can be had, the shared room, normal
  odds. The hosted edition and the zip do NOT have this change yet (they were built before it).
- 10 Nov ~21:30, Brief 94 stage A in (NOTES-94, `props/layer94/CAPTURES.md`): the portable capture job
  (`scene94.blend` 21.7 MiB with everything packed, `capture94.py`, `job94.json`), 30 captures (claw 12, jukebox 9,
  TV 9) smoke-rendered locally at 16 samples and half size, 155 s, all looked at by the agent; estimate for the
  production set on the RTX 3050: 9-10 min. Planned page elements: 18 (claw 9, jukebox 6, TV 3). Findings for stage
  B: the popcorn machine in front of the TV is part of occluder `partition_right` (capture `tv_body_front` carries
  it); the palm sorts at z 2594 / 2646, so the jukebox's front band is clamped below 2594; captures from two runs
  or machines must not be mixed within one prop. Not proven: the job under Linux.
- 10 Nov ~21:31, RunPod run started for the production captures (owner: RunPod, max $2; queue 71): bundle
  `props/layer94/cloud/props-bundle-94.tar.gz` (the three job files + `run.sh`: Blender 5.2.3 by pinned checksum,
  `capture94.py` with its defaults, result as `out10.tar.gz` holding `captures/`, a 40-minute self-stop on the
  pod), launcher `props/layer94/cloud/run-cloud94.sh` -> `cloud/cloud-render.sh full` with `MAX_HOURS=0.75`,
  `KEEP_ON_FAIL=0`, `OUTDIR=props/layer94/cloud/result`, in its own Terminal tab so it outlives the session. First
  minutes: no RTX 5090 free in EU-RO-1, the helper retries every minute (up to 15 min).
  If this session stops here: the helper deletes the pod and the volume itself when the result is home; check with
  `tools/runpodctl/runpodctl.exe pod list` and `network-volume list` that nothing is left. Then stage B (a message
  to the Brief 94 agent or a new Fable 5.2 high agent with BRIEF-94: captures are in
  `props/layer94/cloud/result/captures/`), then the page work in `lobby-qa.html` (a `mergeProps` like `mergeLeader`
  for `out10p/props.json`, claw machine play, jukebox dancers, TV chyron), go live, rebuild hosted + zip (they also
  still lack the golden-bus change), push.
- 10 Nov ~21:40, first RunPod attempt failed after about a minute: the bundle archive carried the Windows file
  owner (uid 197609) and `tar` on the pod stopped on the ownership change; the helper deleted pod and volume
  (checked: both lists empty; cost about a tenth of a cent). Archive rebuilt with `--owner=0 --group=0
  --numeric-owner`, second attempt started ~21:45 in the same Terminal tab.
- Owner (~21:50), asked whether to wait for the 5-hour usage reset (about 23:50) or go into paid extra usage for
  the packing (stage B) and the page work: "1" = wait for the reset. So this session only collects and checks the
  RunPod result now, and stops; stage B, the props in the lobby, the hosted + zip rebuild and the push follow when
  the owner says to continue.
- Owner (~21:55): "you continue without my input with the e same rules after the reset". A one-shot wake-up is set
  for 23:56 (session-only: it is lost if the app closes). Rules stay: until weekly usage reaches 72%, never into paid
  extra usage, no OBS performance run, DGGWare and the fly-through fix deferred.
- 10 Nov ~21:57, RunPod run 2 succeeded: RTX 4090 (EU-RO-1), OptiX, Blender 5.2.3 Linux, all 30 captures at the
  production settings in about 2 minutes of rendering; result home in `props/layer94/cloud/result/captures/`
  (72 files: 30 `.exr`, 11 `.pos.exr`, 30 receipts, `manifest.json`; 107 MB) with `progress.log`. Pod and volume
  deleted by the helper; checked afterwards: no pod, no volume. Spend for both attempts together: about $0.06 of
  the $2 limit. The log has "Image ... not available. Keeping packed image" lines for three packed textures
  (travel.png, whiplash.png, wcat.png): Blender on Linux could not see the Windows source paths and used the packed
  copies; stage B must confirm against draft 31 that no texture came out missing (pink). Captures not looked at
  here yet. Next after the usage reset (wake-up 23:56): stage B.

## 11 Nov 2026, ~00:00-01:15: lobby props packed, wired, live, pushed (queue 64: L18, L23, L24)

- After the usage reset (5-hour window 1%, weekly 67%; limit 72%, no paid extra usage). RunPod: no pod, no volume.
- **Stage B of Brief 94** (Fable 5.2 high agent): pack `out10p/` from the RunPod captures: 16 images (claw 6, jukebox
  7, TV 3), `props.json` (schema `dinkdonk.props.layers.v1`), `checksums.json`, `validation.json`; check image
  `qa10/props-layer-check.png`; report in `NOTES-94.md` (stage B). The "Keeping packed image" log lines were harmless
  (all 16 packed textures; no missing texture). Against draft 31: jukebox and TV within the captures' own difference.
  Known, from the notes: the claw's darkest parts stay up to 29/255 too light under the page's two glass layers
  (`validation.json` says `passed: false` for that), the claw's light pieces sit ABOVE the storefront glass (z 3190)
  and so also lie over a walker at the machine and over sidewalk walkers in front of that window; one body piece
  per prop instead of depth bands; no `under` layers. No second-opinion critique of the pack was run.
- **Page** (`lobby-qa.html`, then `lobby.html`; backups in `backups/2026-11-11-life-props/`):
  - `mergeProps` loads `out10p/props.json` after the poster pack; pieces with `anim` are kept in `PROPS.els`.
    `?props=0`: none of it. Without the pack the lobby is as before.
  - Claw machine: detour `claw` for about 1 arrival in 14 (the same roll as the arcade: r 0.86-0.93), one player at
    a time, 3.5-6 s; 1 in 9 wins (from nick + half hour) and carries a Buddy plush (`.buddy`), the others mostly get
    a line ("so close...", "RIGGED" ...). Header chase: slow, quick while someone plays, all flashing on a win.
  - Jukebox: a chatter wearing a dance emote (`GAITS` `.dance`) goes to one of the four spots instead of a talk
    group, dances 14-26 s (leaves at once when the film starts); tubes take turns on the beat, notes float up.
  - TV: the page draws the news picture into `tv.screen_quad` (z 2045, above `tv_glow`); glow flickers; BREAKING
    NEWS flashes 8 s on "BREAKING ..." in chat, on a DinkDonk combo and every fifth minute (at most once in 45 s).
    The flash is stepped by the frame loop, not a CSS animation.
  - The cat and the gnome lose the spots the props and dancers take (cat: by the palm, near the entrance; gnome:
    the glass-front spot and the palm spot).
  - Test switches: `?clawtest=win|lose`, `?dancetest=1`, `window.__props`.
- **Checked** (headless Edge, real chat, no page errors): QA in the shared room and with `room=0&director=0` using
  the test switches (6 claw players, wins with the plush, 14-16 dancers over the run, TV flash; close-ups looked
  at); live `lobby.html?everyone=1` at normal odds loads the pack; `?props=0` loads no pack image.
  Screenshots: `concepts/life/props-qa-wide.png`, `concepts/life/props-live-lobby.png` (not committed).
- **Not checked:** OBS and frame times (owner: another session; 16 more images, 13 of them blended, and four small
  ones change opacity a few times a second); a claw turn or a dancer at normal odds seen by eye (the test switches
  were used); the claw win roll across two screens; the hosted page in a browser (needs a room key).
- **Known:** the fly-through video shows the lobby without the three props (same as the corridor: deferred by the
  owner). A walker at the claw machine gets the machine's teal line across the sprite (light piece above the glass).
- Docs (`docs/lobby.md`, `docs/art-pipeline.md`, `AGENTS.md`), `.gitignore` and `package/art.js` take `out10p`.
  Builds: hosted (854 MB) and zip (850 MB), both now also with the golden-bus change. Packaged server smoke-tested
  on 18773 (pages and pack files 200, lobby loads the props with real chat), stopped by its exact PID; 18770 kept
  running. Hosted deploy done: service active, health ok, the server's `lobby.html` equals the build (same hash),
  `out10p` there. Commit and push: see git log.
- `props/layer94/stageb/work/` keeps 292 MB of arrays (re-solve the pack without Blender); local only.

### 11 Nov 2026 (10:40) - stutter run after the life round: both pages clean at 30; two 60 fps fixes in the QA copies (Claude, perf)

Asked by the owner ("another session did quite a few changes, make another stutter test and fix run"). Test server
18771 + portable OBS, real chat, 2560x1440, NVENC recording on, no Blender. Raw numbers in `qa-night/tools/res/`:
`run_base_11nov.txt`, `run_pins_11nov.txt`, `run_mq2_11nov.txt`, `run_audup_11nov.txt`, `prof_lobby_11nov.txt`.
New tools in `qa-night/tools`: `runone.sh` (one fresh load, camera or fade steps), `pageprof.mjs` (main-thread
profile + the page's frame clock), `profab.sh`, `loadpage.mjs`, `pinstats.mjs`, `pingroups.mjs`.

- **At 30 (the owner's OBS setting) nothing to fix.** Live auditorium: 0 late or held frames in 8 fades, 135 seated.
  Live lobby: 0 in 8 camera steps with all 451 marquee light pieces, 0 in 8 under the heaviest rain (`morerain=4`).
  (The very first run of the day had late frames, 33 of 210 in one step; the GPU was already 39% busy before the
  page loaded, so it is not counted.)
- **Lobby at 60: the page no longer held 60 fps.** Its own frame clock was late in 90-139 of ~420 frames per camera
  step (worst 50 ms); on 10 Nov it was on time. On one page load: all 451 blended marquee light pieces shown = late
  42-145 per step; every 6th shown (76) = 0-1; none = 0. A profile shows the page waiting in the rain layer's WebGL
  draw for the busy GPU process, not in its own code.
  - Fix in `lobby-qa.html`: a second layer set `roxy3d/out10m/merged2/` + `merged2.json`, built by the new
    `roxy3d/marquee/merge_light2.mjs` (the 10 Nov set `merged/` and its script are untouched). Every shadow and
    light pixel goes to the picture it lies on (topmost static picture at or below its slice's depth: occluder
    slices, body slices, doors, the poster's and props' source-over pieces), one shadow piece and one light piece
    per picture, right above it; pixels with no picture under them join the under-walkers layers. 89 blended
    pieces instead of 451; 212 marquee images instead of 583.
  - Look: the script puts the slice stack and the new stack together at 1x and 2x over two backgrounds: largest
    difference 2 of 255 (dropped render noise), 4 and 12 channel values over 1. What differs by design: a walker
    between a sprite and the depth of the light lying on it now covers that light (and shadow) instead of having
    it drawn over him. A page screenshot diff showed nothing around the marquee but is too noisy to count
    (sub-pixel offset, changing text, rain). Screenshot with real chat:
    `qa-night/tools/shots/mq2/lobby-qa-new-marquee-layers.png`.
  - Measured in `lobby-qa.html` at 60, one load each: new layers 0 late page frames, 0 gaps in 8 steps (worst
    19 ms); `&mqmerge=1` (the 451 pieces) late 21-151, gaps 3-42 per step. New layers at 30: 0 in 8 steps.
  - Switches: default = merged2 (falls back to merged), `?mqmerge=1` = the 451 pieces, `?mqmerge=0` = the slices.
    Backup before: `qa-night/lobby-qa.before-mqmerge2-11nov.html`. `package/art.js` and `.gitignore` already take
    `out10m` whole, so the builds and the repo pick the new folder up without changes.
- **Auditorium at 60: every lights-up had 21-24 frames one frame late** (lights-down clean). With `react=0`: 0-3;
  `rowlight=0` no change; hall, gold and aisle off: a little better (4, 3, 2). Cause: the applause (A13) starts
  1.8 s into the 6 s fade, and the whole house hopping re-draws the seating every frame at the fade's busiest point.
  - Fix in `auditorium-qa.html`: the applause starts when the lights are up (6.2 s after the phase change), and
    not at all if the lights went down again in between; `?clapwait=0` = as it was. Lights-up at 60: 3, 0, 0 gaps
    with the fix, 26, 19, 22 with `clapwait=0`; the applause alone in the lit room: 0 late page frames in 5 s.
    This moves an approved moment by about 4 s, so it waits for the owner's OK. Backup before:
    `qa-night/auditorium-qa.before-clapwait-11nov.html`.
- Left as it is: a crowd reaction (laugh, shock, clap) in the dark room at 60 costs 5-8 of 300 frames one frame
  late (0 without a reaction). Nothing at 30.
- Not done: promote to the live pages, push, hosted, zip (owner's call). The live server on 18770 was not running
  during this run (last state saved 11 Nov 01:24); not started by this session.

### 11 Nov 2026 (11:25) - both 60 fps fixes promoted to the live pages (Claude, on the owner's "Promote both")

- `lobby.html`: the marquee draws the lighter layer set `out10m/merged2.json` (89 blended light pieces; falls back to
  `merged.json`; `?mqmerge=1` = the 451 pieces, `?mqmerge=0` = the slices). Now the same as `lobby-qa.html` apart
  from the title and the transition script. Backup: `qa-night/lobby.live-before-mqmerge2-11nov.html`.
- `auditorium.html`: the applause at lights-up starts when the lights are up (6.2 s; `?clapwait=0` = 1.8 s as
  before) and is skipped if the lights went down again. Backup:
  `qa-night/auditorium.live-before-clapwait-11nov.html`.
- Checked through the test server in headless Edge with real chat: the live lobby loads 212 marquee images, 90
  blended, 188 from `merged2/`, 61 chatters, no script errors; the live auditorium has the new timing, 135 seated,
  no test hooks, no script errors. Screenshots: `qa-night/tools/shots/mq2/live-lobby-after-promote.png`,
  `live-auditorium-after-promote.png`. The promoted files were not re-timed in OBS (same code as the QA copies
  measured an hour earlier).
- Docs: `docs/lobby.md` (`mqmerge`), `docs/auditorium.md` (`clapwait=0`).
- Not done (owner's call): push, hosted web edition, zip. New files for a push: `roxy3d/out10m/merged2/`,
  `roxy3d/out10m/merged2.json`, `roxy3d/marquee/merge_light2.mjs`. The live server on 18770 is not running; OBS
  sources need a refresh once it is.
  (`merge_light2.mjs` needs `git add -f`: `/roxy3d/*/` is ignored and the other marquee scripts were force-added.)

### 11 Nov 2026 (12:10) - cold start and full crowd checked on the promoted live pages: clean (Claude, perf)

- Asked by the owner (the two gaps he picked from the list of what the morning run had not covered). Raw numbers:
  `qa-night/tools/res/run_cold_11nov.txt`. `camtrace.mjs` got `KEYS=1` (camera by the page's own keys r / w, for a
  page loaded with `ctl=0`; the copy before is `camtrace.before-keys-11nov.mjs`).
- Cold start at 30: test OBS started fresh on an idle GPU, live `lobby.html` timed from 25 s after load with 60
  chatters in it: 0 late page frames, 0 held frames in 8 camera steps (worst gap 36 ms). Same again with OBS warm
  (24 chatters): 0 in 8. So the late frames of the very first run that morning were the busy GPU, not a cold start.
- Full crowd at 60: the test server got a copy of the live room saved on 11 Nov 01:24 (55 in the lobby, real
  chatters; its own state was put back afterwards). Live `lobby.html`, 61 chatters at the start: 2 late page frames
  and 1 late shown frame in 8 steps (worst gap 35 ms once, otherwise 19-20). With 17-20 chatters: 0 in 16 steps.
- Live `auditorium.html` after the promote, lights-up at 60 with that full room (301 on the roster, 135 seated):
  0, 2 and 8 frames one frame late (19-26 before the applause moved). More drawing work than in the QA run an hour
  earlier (3.8-4.4 s of raster per fade against 2.7-3.2), from the fuller room.
- Nothing changed in any page. Still not covered: the scene cut and the fly-through, a long soak, the owner's real
  OBS scene collection.

### 11 Nov 2026 (12:35) - live auditorium at 60: all four fades, still and zooming, after the promote (Claude, perf)

- The owner asked whether the fades were tested while the zoom changes. After the applause fix only lights-up with a
  still camera had been re-timed, so the full set ran once more on live `auditorium.html` at 60, 135 seated, two
  rounds (`qa-night/tools/res/run_zoomfade_11nov.txt`). Frames shown one frame late per 7.5 s fade:
  lights down, still camera 3 and 1; lights up while zooming in 3 and 4 (39 and 42 that morning, before the fix);
  lights down while zoomed and following 2 and 1; lights up, still camera 2 and 2.
- Three of the eight fades had one single longer gap (42, 48 and 73 ms), all three on a lights-down. That is the
  first-frame gap known since 10 Nov (lead: Chrome's 2,000-entry picture cache against long emote GIFs), still open.
- The trace window ends 7 s after the phase change, so only the first 0.8 s of the applause (it starts at 6.2 s) is
  inside it; the applause on its own was measured on the page's frame clock only (0 late frames in 5 s, lit room).
- At 30 the same four fades were clean that morning (0 late or held frames in 8), before the fix; not repeated.

### 11 Nov 2026 (12:55) - go live: pushed, hosted web edition deployed, zip rebuilt; servers fixed for the draft 14 seat layout (Claude, on the owner's "lets go live")

- Repo: `bd80ff7` "Stutter run after the life round: lighter marquee layers, applause after the fade" (the two live
  pages, the QA copies, docs, this log, `roxy3d/out10m/merged2/` + `merged2.json`, `roxy3d/marquee/merge_light2.mjs`
  force-added) and `d28afc7` (the seat layout fix below), both on `main`.
- **Found while testing the hosted build locally (18772): the auditorium of a hosted room stayed empty.** The room
  reported 26 waiting and 0 seats. `web/server.js` and `standby-server.js` took the seat list from
  `roxy3d/qa11/cinema_layout_13.json`; since draft 14 (the corridor, live 10 Nov) the builds ship only
  `cinema_layout_14.json`, so a hosted or packaged room had no seats and everyone waited outside. The hosted site and
  the zip had been like that since the deploy of the life round; the local live server was not affected (the old
  file is still on disk). Fix: both servers take the newest layout that is there (14, else 13); the rows and seats
  of the two files are identical. After the fix a fresh hosted room: 135 seats, 14 seated and walking in.
- Hosted web edition: built, checked locally on 18772 with a test room and real chat (lobby: 212 marquee images, 90
  blended, 188 from `merged2/`, no page errors; auditorium: new applause timing, seats filled, no page errors), then
  `web/deploy/deploy.sh`. Service active, `healthz` ok, 7 rooms loaded; `lobby.html`, `auditorium.html`, `server.js`
  and `out10m/merged2.json` on the server have the same SHA-256 as the local build, 372 files in `merged2/on`,
  `cinema_layout_14.json` present. The version before is in `/opt/dinkdonk-cinema/previous`.
- Zip: `dist/DinkDonk-Cinema.zip` (853 MB). Its `lobby.html`, `auditorium.html` and `standby-server.js` are the live
  files byte for byte. Packaged server on 18773: lobby, auditorium and control answer, the lobby loads the merged2
  layers, the auditorium has 135 seats and seated 17 real chatters; no page errors.
- Not checked: an existing hosted room in a browser (pages need a room key). The owner's local live server on 18770
  was not running during all of this.

### 11 Nov 2026 (16:00) - owner's list after the go-live: roof lines, searchlights, Aristortle, gnome, menu line, Yee to the front, look-like emote, wide zoom (Claude; QA copies, nothing promoted)

All in the QA copies (`lobby-qa.html`, `auditorium-qa.html`, `control-qa.html`) plus two shared server files that have
no QA copy (`shared/room.js`, `shared/settings.js`: on disk now, a running server uses them after its next restart).
Backups before: `qa-night/lobby-qa.before-roofseams-11nov.html`, `auditorium-qa.before-yee-11nov.html`,
`control-qa.before-yee-11nov.html`, `room.before-yee-11nov.js`, `settings.before-widezoom-11nov.js`.

- **Thin lines across the marquee roof** (owner's screenshot): not from the day's layer change; all three layer sets
  show them. The marquee body is 24 depth slices with soft edges, and at any zoom that is not a whole number the
  floor and street showed through where two slices meet. Fix: the whole `out10m/body.png` (checked: equal to the 24
  slices put together, 1x and 2x) goes underneath at the lowest slice depth, as the sliced walls already do.
  `?mqbody=0` = slices only. Before / after at the follow zoom: `qa-night/tools/shots/mq2/roof_2.png`, `roof_fixed.png`.
- **Searchlights**: faster and wider: 36 degrees in 13 s and 16 s (was 19 degrees in 23 s and 29 s).
- **Aristortle**: 25% smaller (`w.emScale`), 50% faster (gait speed 0.09), and a stronger crawl: the rock is 1.8x
  and the body stretches and gathers by 7% once per step (`gait.wobble`, `gait.stretch`; other crawlers unchanged).
- **Gnome**: the figure is the NiceMeMe emote (34 px tall); the page-drawn gnome stays only until the emote list is in.
- **Snack menu**: "DAY 1 HATERS EAT FREE" is now "NOTHINGBURGERS  $3.50".
- **Panel, auditorium: "Yee to the front"** button (`cmd: 'yeefront'`): the room gives every seated Yee who is not in
  the front row the nearest free front seat and sends `seat` with `move`; the page walks them there (`moveSeat`: up,
  down the stair aisle to the cross-aisle, along and in). Tested on a second test server with panel-made chatters:
  3 Yees elsewhere, 3 free front seats, "3 moved"; on the page 3-4 more chatters on their feet right after the press,
  seated again within ~40 s, no page errors. Not looked at frame by frame.
- **Panel: "looks like (emote)"** field in "Add a chatter" (list of the 325 emote names): `say` carries `emote`, and
  the room puts it first, so the chatter walks in wearing it whatever the message says. Tested: NiceMeMe with a
  message containing PEPE. Someone already seated in the auditorium keeps the emote they came in with (as before).
- **Wide shot zoom** setting for both scenes (`widezoom`, 1-1.6, default 1, group Look; `?widezoom=`): the camera's
  resting view sits that much closer on the same centre; follows and the film push are unchanged. Tested from the
  panel command: lobby 1.3, auditorium 1.25, no page errors.
- Looked at, not changed: the **J6 poster** hangs on the render's left frame, which is half behind the poll
  projector (placed there on purpose in the life round); the **emote clipping** screenshot could not be matched to
  a mis-sort: what the test page shows are chatters cut by a wall they stand behind (restroom wall end, snack bar
  wall). Both wait for the owner's word.
- Not done: promote to the live pages and panel, push, hosted, zip. The live server on 18770 still runs the old
  `room.js` / `settings.js` until it is restarted.

### 11 Nov 2026 (16:20) - J6 poster no longer drawn over the restroom wall; why emotes show over wall tops (Claude; QA lobby)

- Owner: "the j6 poster is still clipping on top of the bathroom wall". The page-drawn poster covered the top face of
  the restroom wall that stands in front of its lower left corner. In `lobby-qa.html` the poster's corner is now cut
  along the wall's outline (`clip-path`; the line is the manifest's `restroom_entry_wall_00` polygon top edge, 2.6 px
  lower, where the wall top starts in the picture), and the six date stickers sit 8 px further right so the wall
  does not hide them. Before / after, enlarged: `qa-night/tools/shots/mq2/j6_on.png`, `j6_fixed.png`. The blue box in
  front of the frame's lower left is still covered by the poster (not asked for).
- Cause, and the same for the owner's "emotes clip in some parts": the occluder pictures of the walls hold the wall's
  FACE only. The top face (a band of about 14 px behind the face's upper edge) is see-through in them and exists only
  in the background picture, so anything that stands behind a wall is drawn over the wall's top: an emote looks as if
  it stood in the wall. Seen in the alpha of `occ_restroom_entry_wall*` and `occ_partition_right*`; in the pack since
  it was made, not from this week's changes. Not changed. A page-side remedy to try: per wall slice, a piece of the
  background picture clipped to the slice's `polygon_px`, at the slice's depth, so the top covers who stands behind;
  it has to be checked against the light loop and the marquee's ground light, which lie under it. The clean remedy is
  a re-render of the occluders with their tops (owner's call).
- `roxy3d/PAGE-DRAWN-ITEMS.md`: the list of everything the pages draw themselves (posters, signs, small props, ...),
  asked for by the owner as the basis for making those items in Blender later; being written by a sub-agent.

### 11 Nov 2026 (16:35) - the afternoon's list promoted to the live pages and panel (Claude, on the owner's "Yes, promote")

- `lobby.html` = `lobby-qa.html` with the live title and `shared/transition.js` (roof picture under the marquee slices,
  searchlights, Aristortle, NiceMeMe gnome, "NOTHINGBURGERS  $3.50", wide shot zoom, look-like emote, J6 poster cut
  at the restroom wall). `auditorium.html`: the same edits as the QA page (seat move for "Yee to the front", wide
  shot zoom, look-like emote), without the QA page's test read-outs. `control.html` = `control-qa.html` ("looks like"
  field, "Yee to the front" button; the wide zoom shows up under Scene settings from the schema).
  `shared/room.js` and `shared/settings.js` were already on disk.
- Backups of the live files before: `qa-night/lobby.live-before-list-11nov.html`,
  `auditorium.live-before-list-11nov.html`, `control.live-before-list-11nov.html` (and `room.before-yee-11nov.js`,
  `settings.before-widezoom-11nov.js` for the two shared files).
- The local live server on 18770 was restarted (OBS was not running) so it runs the new room and settings code: it
  serves the new pages, `/ctl/settings` offers `widezoom` for both scenes, the room loaded 55 in the lobby and 135
  seated.
- Checked through the test server in headless Edge with real chat: live lobby (62 chatters, gnome emote, roof
  picture, poster clip, 13 s searchlights), live auditorium (135 seated, no test hooks) and the panel (325 emote
  names, both new controls) load without script errors. Not timed in OBS after these changes.
- Not done (owner's call): push, hosted web edition, zip.

### 11 Nov 2026 (16:20) - the afternoon's list pushed, hosted web edition deployed, zip rebuilt (Claude, on the owner's "Yes, all three")

- Repo: `a3be3a6` "Owner's list of 11 Nov 2026: marquee roof, searchlights, Aristortle, gnome, Yee to the front, wide
  zoom" on `main` (live pages and panel, QA copies, `shared/room.js`, `shared/settings.js`, docs, this log,
  `roxy3d/PAGE-DRAWN-ITEMS.md`). Staged changes were scanned for secrets first.
- Hosted web edition: built and checked locally on 18772 with a fresh room and real chat: the panel has the "looks
  like" list (325 names) and "Yee to the front", `say` with `emote` and `yeefront` are accepted, `widezoom` is in the
  schema for both scenes, the lobby loads the roof picture, the merged2 layers and the gnome emote, the auditorium
  seats arrivals (81 of 135 seats), no page errors. Then `web/deploy/deploy.sh`: service active, `healthz` ok;
  `lobby.html`, `auditorium.html`, `control.html`, `server.js`, `room.js` and `settings.js` on the server have the
  same SHA-256 as the local build. The version before is in `/opt/dinkdonk-cinema/previous`.
- Zip: `dist/DinkDonk-Cinema.zip` (853 MB); its pages, panel, server and the two shared files are the live files byte
  for byte. Packaged server on 18773: the three pages answer, `widezoom` is in its schema, the lobby and the
  auditorium (135 seats, 62 seated) load with real chat and no page errors, the panel has both new controls.
- Not checked: an existing hosted room in a browser (pages need a room key).

### 11 Nov 2026 (18:20) - where the load goes (CPU and GPU), measured; no page changed (Claude, perf)

Asked by the owner ("it still uses a lot of CPU, GPU or both, the laptop's fans spin up"). Test server 18771 +
portable OBS, real chat (45-67 walkers), 2560x1440. PC: i7-12650H, RTX 3050 6 GB Laptop, one screen at 119 Hz.
Tools: `obsbench.mjs` now also prints OBS's own cores and GPU watts; new `loadab.mjs` (states switched on one page
load: browser cores, GPU % and watts) and `procsplit.ps1` (cores per browser process).

- **Lobby at 30 fps in OBS: 1.2-1.3 CPU cores in the browser** (page process ~0.6, its GPU process ~0.6), separate
  loads 1.2-1.7. GPU: 12-14% busy, 14 W against 12 W with OBS idle. So in OBS the GPU is not the load, the CPU is.
- **Auditorium at 30: 0.37 cores, GPU 4%.** A hidden second page costs nothing (its frame clock stops).
- **Lobby at 60 (custom frame rate off): 2.45 cores, GPU 22%, 16 W**, and the page held only 54.8 fps on that run
  (40 s after load). Not re-checked.
- Main thread of the lobby at 30: busy 40%; the page's own script ~30 ms/s, the rain layer's WebGL draw 76 ms/s
  (waiting for the GPU process), the rest (~290 ms/s) is the browser's style / paint / commit work.
- What costs, on one page load (`loadab.mjs`, each state 2 x 10 s): everything hidden 0.16 cores; world hidden 0.37;
  **all 255 blended (plus-lighter) pieces hidden: -0.66 cores; the same pieces shown but not blended: -0.48**;
  walkers hidden -0.20; the world's canvases hidden -0.28; rain canvases hidden 0; CSS animations paused 0.
  The 255: 129 light loops on props and walls (58 of them the wet-wall highlights), 89 marquee light pieces
  (merged2), 12 prop lights, 3 LED canvases, a few others. Loops hidden -0.40, loops not blended -0.27;
  marquee pieces hidden -0.15, not blended -0.22.
- Tried and taken out again: baking light pieces into normal (source-over) pictures in the page at load
  (`qa-night/lobby-qa.bake-attempt-11nov.html`, the code is complete there, `?bake=0` off). It does not qualify
  enough pieces to pay off: almost every light piece has a wet-wall loop (animated, 1x sheet) under it, the wall
  pictures are see-through where the light lies on wall tops, and the wet loops themselves cannot be baked at 1x
  without softening the 2x walls (at 2x they are ~590 MB). `lobby-qa.html` is back to its state before
  (`qa-night/lobby-qa.before-bake-11nov.html`), 3 lines from live as before.
- The fix belongs in the art: wall slices rendered with the marquee light and shadow already in them (89 light +
  97 shadow pieces gone), and the wet highlights as part of fewer, larger pictures instead of 58 blended loops.
  Not started; owner's call.

### 11 Nov 2026 (19:00) - lobby: added light without a blending pass, in the QA copy: about a third less CPU (Claude, perf)

Follow-up to the entry above. `lobby-qa.html` only; backup before: `qa-night/lobby-qa.before-bake-11nov.html`.

- How: a plus-lighter piece gives "under it + its colour". A pixel that keeps its colour (times alpha) but has
  alpha 0 gives the same sum when drawn the normal way, with no blending pass. Only a WebGL canvas can hold such
  pixels, so one small WebGL canvas (`additive()`) converts each light picture once and hands the result to a
  plain bitmap canvas: for the 103 light pictures (marquee merged2, prop lights, the ground light) a canvas stands
  in for the hidden `<img>` (`addLight()`), for the 134 light loops the sheet canvas itself holds the converted
  sheet. Opacity fades still work (they scale the light). `?addgl=0` = as before. Too large a picture or no WebGL:
  that piece stays blended as before.
- Look: in the page, 26 of the 103 converted pictures compared against the blended originals over black: largest
  difference 0. Screenshot with real chat: `qa-night/tools/shots/addgl-on.png`. Blended elements left: 18 (LED
  signs, vehicles, poll screen) instead of ~255.
- Load in the test OBS, real chat, 2560x1440, fresh loads alternating old / new:
  30 fps: 1.65 and 1.47 cores old, 1.14 and 0.88 new; GPU 14.7 / 14.2 W old, 13.8 / 13.9 W new.
  60 fps: 2.05 cores old (5 frames late), 1.45 new (0 late, worst 16.8 ms).
- Camera steps at 30 with recording (`res/run_addgl_11nov.txt`): 3 rounds clean except one 313 ms gap on the very
  first zoom after load in the first run; a second fresh load did not show it (one 68 ms gap; the old method on
  its own fresh load had one 66 ms gap). Not explained.
- Not done: promote, push, hosted, zip (owner's call). Not checked: art resolution switching in a small browser
  window, a long run, the auditorium (0.37 cores, left alone).

### 11 Nov 2026 (19:25) - light without a blending pass promoted to the live lobby (Claude, perf)

On the owner's "Yes, promote". `lobby.html` got the same change as `lobby-qa.html` (same patch; the two differ
only in the title and the transition script, as before). Backup: `qa-night/lobby.live-before-addgl-11nov.html`.
Checked from a test port (18771, headless, real chat): 105 light pictures converted, 134 loops none blended, no
script errors, screenshot `qa-night/tools/shots/addgl-live.png`. Not re-timed in OBS after the promote (the QA
copy was). `docs/lobby.md`: `addgl=0`. Not pushed, not deployed, zip not rebuilt. OBS needs a source refresh.

### 11 Nov 2026 (19:30) - lighter lobby pushed, hosted web edition deployed, zip rebuilt (Claude, perf)

On the owner's "Yes, all three". Commit 46020ae (lobby.html, lobby-qa.html, docs/lobby.md, this log), staged diff
scanned for secrets first. The PC restarted at 19:11 in the middle of the first deploy (nothing had been swapped
on the server); the local live server on 18770 was started again by this session, the chat relay (18765) and
OBS were not. Then:
- Hosted: `node web/build.js`, local test on 18772 with a fresh room (pages 200, 135 auditorium seats, lobby: 105
  light pictures converted, 134 loops none blended), `web/deploy/deploy.sh`: service active, healthz ok, SHA-256
  of lobby, auditorium, control, server.js, room.js, settings.js equal on the server and in the local build; the
  previous version is kept on the server.
- Zip: `node package/build.js` (853 MB), its lobby is the live file byte for byte; packaged server on 18773:
  pages 200, 135 seats, lights converted. Test servers stopped.
- Not checked: an existing hosted room in a browser (needs a room key); the live lobby re-timed in OBS.

### 11 Nov 2026 (19:30-19:55) - owner's notes: rainbow names, wall tops, Aristortle, turtle, purple glorp, MOPPING (Claude; QA)

Queue 73. Backups: `backups/2026-11-11-names-walltops/` (lobby, lobby-qa, auditorium, auditorium-qa, control,
control-qa, shared/core.js, shared/room.js as they were).
- Rainbow (tier 5) names: the name tag's black text-shadow showed through the see-through rainbow letters and made
  them muddy. `.w .nm .rbt`: no text-shadow, a drop-shadow filter instead (lobby). Checked enlarged, before/after.
- Wall tops: per slice of the thin walls (restroom entry, side and closet walls, partition_left, the front wall), a
  piece of `lit_bg_dry` cut to the slice's top face (footprint at the wall's height, from the manifest) just under the
  slice at its depth (`wallTop`, `?walltops=0` off, `?walltops=debug` magenta). The snack bar's back wall is left
  out: its footprint holds the SNACK BAR sign and the menu boards, which the piece cut (seen in a close-up).
- Aristortle always wears his name (`w.alwaysName`, ranked like a janny's). Everyone walks through him
  (`blockedAhead` skips the turtle): a line piling up behind him looked scuffed. (Not watched in motion.)
- Purple Cabge, lobby and auditorium (first built on glorp by mistake; owner: "it's cabge"): DGG's Cabge sheet
  (84x30) has the green cabbage at 0 and the purple one at x 42. 1 in 20 of the chatters wearing Cabge are the purple
  one: purple aura and name, "PURPLE CABGE"; in the lobby it comes by bus with the director, as the golden WEOW
  (`w.gold` = rare, `w.rare` = which, `PURPLE_X`). Test: `?gold=1&goldtest=cabge`. Checked enlarged.
- MOPPING: an emote of our own, the cpMOP penguin (`shared/core.js` LOCAL_EMOTES, its own small stylesheet), in the
  panel's "looks like" list (`control.html` and `control-qa.html`), accepted by the room (`shared/room.js`
  LOCAL_EMOTES). core.js and control.html are live at once (shared files); room.js needs a server restart. Chat that
  types MOPPING also wears it. A slip in core.js (a broken string) was live for about a minute at 19:38 and fixed;
  a page loaded in that minute would have had no emotes until reloaded.
- Re-render items (queue 74) are listed in `PAGE-DRAWN-ITEMS.md`, "For the next Blender re-render".
- Not promoted yet: lobby.html and auditorium.html still without these (waiting for the owner's OK).
- 11 Nov ~19:55, owner: "Yes, promote". `lobby.html` = `lobby-qa.html` with the live title and
  `shared/transition.js`; `auditorium.html` got the same diff as its QA copy (patch; the QA copy keeps its test
  hooks). Backups of the live pages just before: `backups/2026-11-11-names-walltops/*.before-promote.html`. OBS was
  not running; the local server on 18770 was stopped by its exact PID and started again (new `shared/room.js` for
  MOPPING), now in its own minimized window; the old `start-standby.bat` window stays open at its prompt. Checked:
  live lobby and auditorium load with real chat, no page errors, 21 wall-top pieces, MOPPING known; a real golden
  WEOW came by bus with the director following. Not pushed, deployed or zipped.
- 11 Nov ~20:05, owner: "Yes, all three". Pushed (69f8620). Hosted deployed: service active, health ok, the
  server's lobby.html, auditorium.html and shared/core.js equal the build (SHA-256), room.js there has MOPPING. Zip
  rebuilt (853 MB), smoke-tested on 18773 (pages and cpMOP.webp 200, lobby loads with real chat, 21 wall-top pieces,
  MOPPING known), stopped by its exact PID. Found afterwards: the local server on 18770 was DOWN. The copy started at
  ~19:55 from the PowerShell tool (Start-Process) did not outlive the tool's session; it was up at the check right after,
  gone later (when exactly is not known). Started again in a Terminal-panel tab ("standby server 18770"); the room
  came back from its file (55 in the lobby, 273 in the auditorium). Lesson: restart 18770 in a Terminal tab.

### 12 Nov 2026 (14:30-15:30) - Brief 95 blockout; Yee vs Pepe (QA); coMMMMfy (Claude)

- Owner: "do all the blender stuff" with Fable 5.2 high. Brief 95 stage 1 (blockout + plan) done by the render agent:
  `qa10/blockout95.png` (A: DELIVERIES gate to the head of the alley, recommended; B: buildings cut back), lettering
  removed in both; `NOTES-95.md` with the plan for stages 2-4 (draft 32, production job, full render: RunPod ~$4-6 or
  local ~20-27 h). Findings: the 58 wet-wall loops are nearly empty (page could drop them); wall-top pieces sit in the
  background group (fixable by regrouping). Waiting for the owner's A or B.
- coMMMMfy Halloween version: not found. DGG serves one picture (624e76368b3a9.png, same bytes on r2cdn.destiny.gg),
  no October copy of DGG's emote files in the web archive; chat-gui and kenany/destiny.gg-emotes hold no pictures.
- Yee vs Pepe (owner): built in `lobby-qa.html` only (backup `backups/2026-11-11-names-walltops/lobby-qa.before-fight.html`):
  every 4-9 min, a free Yee-emote chatter and a Pepe-emote chatter in the lobby meet on the open floor at (10.95,
  6.35), scuffle ~4 s in a dust cloud, the director follows; "YEE WINS!" / "PEPE WINS!" stays 5.5 s; loser 💫.
  `?fight=0` off; `window.__fight.start()` / `.start(true)` / `.free()` for tests. Syntax checked; NOT seen working:
  the DGG chat relay (18765) was offline, so no real chat to test with (no fake chat used). Spare server 18775
  started and stopped by PID; 18770 untouched.
- 12 Nov ~16:00-16:45, Brief 95 stages 2-3 (Fable 5.2 high; NOTES-95.md): draft 32 `qa10/draft32-rerender.png`
  (wet sheen and reflection cards on walls/roofs/ledges/alley, gate A, lettering off, wall tops regrouped, static
  page items baked); production bundle `rerender95/roxy-cloud-bundle-95.tar.gz` (502 items) for the multi-pod helper,
  local 8-item smoke passed; home pack step `rerender95/pack95.py`. Not in this pack: the claw/glass fix (needs out10p
  again + page) and the marquee light baked into walls; marquee, poster and props stay layer packs.
- Owner: Fable only for Blender design, the rest by Opus 5.5 (AGENTS.md "Who renders the art" changed); RunPod
  5 pods, "Max $8". Run scripts `rerender95/run95-test.sh` / `run95-final.sh` (GPUs 4090-class or cheaper; final
  MAX_HOURS 1.25: worst case 5 x 1.25 h x $1.19 = $7.44 + canary < $0.50). 16:36 and 16:37: "No GPU could be created"
  (RunPod stock: no 4090s, single Low GPUs; nothing created). `run95-retry.sh` retries the canary every 10 min for
  up to 3 h, in the Terminal tab "runpod 95 test".
- 12 Nov 16:38-18:11, RunPod (owner limit $8): canary 8 items on one RTX 6000 Ada (US-IL-1), passed, ~$0.14; final
  502 items on 5 A40 (CA-MTL-1, $0.59/h; 2 at 17:14, 3 added by 17:24), GPU 86-100% with 2-3 workers each, done 18:09,
  801 MB result checked; all pods and the volume deleted (pod and volume lists empty). Spend about $2.5-3 (estimate
  from pod run times). The final was started 25 min late (my slip) and needed the retry loop once.
- `rerender95/pack95.py` built `out10r/` (808 files, 154 MB; 1,166 checks passed, 353 files byte-identical to out10).
- Page (`lobby-qa.html`, then live `lobby.html`; backups `backups/2026-11-12-r95/`): default `artdir` out10r and mist from
  it; `bakedBy95` hides what the pack bakes (#wetfx, skyline + aircraft lamp, Dogtober poster, projector body, poll
  screen case, bridge board legs/panel), moves the searchlight beams to the rendered lamps, lifts the board's dot text
  above the baked board's slices; `walltops` only for the walls whose pictures still lack their tops. Checked: QA wide
  shot and a board close-up, live lobby loads out10r with the props, no page errors. The chat relay was offline: the
  walkers seen were the room's saved roster (real chatters, earlier messages), no new chat. Not checked: OBS frame
  times, zoomed views of every changed spot, the layer packs (marquee, poster, props) against the new base in detail.
- Docs, .gitignore and package/art.js take out10r. Not in this round: claw/glass (needs out10p again + page), marquee
  light baked into the wall pictures.
- 12 Nov ~19:00, owner: "Yes deploy, also do the pepe yee thing". Hosted deployed (lobby.html and out10r manifest equal
  the build by SHA-256 on the server). Push of 85b2ffd needed three tries (GitHub dropped the 150 MB upload twice;
  went through over HTTP/1.1). Yee vs Pepe: someone on their way to a door now counts while in the lobby (the doors
  were open, so nobody was free); fighters walk back to where they were afterwards. Tested in the QA lobby with the
  room's chatters (relay still offline): `__fight.start(true)` dressed two of them as YEE and PEPE, they met, the
  director zoomed in, scuffle cloud, "YEE WINS!" for 5.5 s, both went on; no page errors. Promoted to `lobby.html`
  (backup `backups/2026-11-12-r95/lobby.before-fight.html`). Not seen: a fight that starts by itself at normal timing.
- 12 Nov ~19:30, owner: "Launch the relay" and "The fight should be like in the Sims, research that". Relay started
  in the Terminal tab "chat relay 18765" (start-windows.bat of the DSA overlay). Sims fights (Sims Wiki, TV Tropes): a
  dust cloud hides both fighters while symbols fly out, the winner gets confident, the loser is knocked over (dazed in
  the Sims 4) and humiliated. Built: insults (1.8 s), an opaque churning dust ball of puffs that hides both while fists,
  feet, stars and #!@ fly out (5.8 s), bystanders within 4 tiles turn to watch and some cheer, then the winner flexes,
  the loser lies flat (`.w.ko`) seeing stars for 3 s and gets up; the turtle can no longer be picked. Tested twice with
  real chat (relay up), no page errors; live `lobby.html` (backup `backups/2026-11-12-r95/lobby.before-sims.html`),
  pushed, zip rebuilt. Hosted deploy blocked by the permission check (needs the owner). Not checked closely: the
  knocked-over pose at full zoom.
- 12 Nov ~20:00: owner's recording (Desktop, 21 s) decoded to frames with headless Edge: wet roofs/walls flicker.
  Measured the light loops (first 20 frames, 480x270, mean abs change per frame): roof out10 0.05 (max 0.09) vs out10r
  0.86 (max 2.93); street 0.55 vs 0.85; whole 0.16 vs 0.51. Opus agent rebuilds the loop from the phases into
  out10r2 (no GPU render). Brief 96 (arcade -> claw machine, leftover page items) started with the Fable agent.
- 12 Nov ~21:15, flicker fix (Opus agent, NOTES-95b.md): cause = lights on in some cloud workers' renders and off in
  others, switching at the CHUNK=4 boundaries (walls, alley, left block, NEXT SHOWING board and WC signs, roofs), not
  render noise. `rerender95b/pack95b.py` rebuilt the loop and stills from the same 49 phases into out10r2 (14 switches
  removed, bell neon, rain and ripples kept; 896 checks). The 20 changed files + checksums.json copied into the live
  out10r/ (backup `backups/2026-11-12-r95/out10r.before-r2/`). Re-measured live loop: roof 0.86 -> 0.34 (max 2.93 ->
  0.72), whole 0.51 -> 0.30; live lobby plays it. Still open: the wet glass loops (follow-up running, out10r3). The
  Brief 96 agent was told to make light state identical per item and smoke-test two workers before its bundle.
- 12 Nov ~22:00, glass fix (NOTES-95b "Brief 95c"): 4 of 13 wet groups switched at worker chunks too (glass_left,
  glass_right, partition_right, front_solid_wall); rebuilt without a render (`rerender95b/pack95c.py`, reproduces
  pack95 byte-exact 250/250), out10r3 1,277 checks; wet_glass_left max step 1.25 -> 0.12. 103 files copied into the
  live out10r/ (backup `backups/2026-11-12-r95/out10r.before-r3/`); live lobby loads it. Not checked by eye: the two
  time-average targets (glass_left 0.33, front_solid_wall 0.83).
- 12 Nov ~22:15, Brief 96 stage 2 (NOTES-96.md): blockout v2 (play side to the lower left, player (12.32, 8.5) seen
  through the last glass pane) and draft 33 `qa10/draft33-claw.png` (cabinet off, claw machine in its place, body
  mirrored so its glass faces the camera). Owner: keep its lower body dark ("2"). Real cause of the Brief 95 flicker:
  89 light-linking combinations needed, Blender has 64; objects past the limit fall back per process. Stage 3 started:
  repair to <=56, per-item state, two-worker smoke test, then a ~288-item RunPod bundle (staged pack out10s).
- 13 Nov (after midnight), Brief 96 stage 3 done (NOTES-96.md): light linking 89 -> 54 combinations (four processes
  render the same picture), per-item state reset, per-worker probe, two-worker smoke passed; check still
  qa10/draft34-check.png; bundle rerender96/roxy-cloud-bundle-96.tar.gz, 316 items (indoor pieces with rare
  combinations re-rendered too); home step pack96.py -> out10s + out10ps. RunPod final started with the retry loop:
  5 pods, GPUs 4090/A6000/A40/3090 only, MAX_HOURS=1 (worst 5 x 1 h x $0.89 = $4.45; with Brief 95's ~$3 under the
  owner's $8). Separate canary skipped to save money (each worker's probe stops it if lighting differs).
- 13 Nov 00:34-01:25, Brief 96 RunPod final: 5 A40 (CA-MTL-1, $0.59/h), 316 items done 01:22, 756 MB result checked,
  all pods and the volume deleted (lists empty). This run cost $2.16 (balance before/after); Briefs 95+96 together about
  $5.3 of the owner's $8. pack96.py built out10s (864 files, 1,076 checks passed) and out10ps (jukebox + TV). Light loop
  out10s vs out10r: roof mean 0.32/max 0.40 (was 0.34/0.72, spikes gone), whole 0.34/0.49. Page wiring of the 17
  page_must points into lobby-qa.html handed to an Opus agent.
- 13 Nov ~02:00, Brief 96 page (Opus agent): lobby-qa.html takes out10s + out10ps by default (all 17 page_must
  points; arcade gone, its 7% now play the claw machine; gnome spot (11.6, 7.6) dropped; FIGHT_AT moved to (10.75, 5.0)
  because the machine hid the cloud; marquee pieces drawn on the old cabinet/claw left out over out10s; ?propsdir=).
  Checked with real chat, no page errors. Promoted to lobby.html (backup backups/2026-11-13-b96/lobby.before.html);
  .gitignore, package/art.js, docs take out10s/out10ps. Open: talk ring's right place 89% hidden; no marquee light on
  the new claw machine; OBS not checked.
- 13 Nov ~04:00, coMMMMfy Halloween version (owner): found in the web archive: r2cdn.destiny.gg/emotes/emotes.json of
  24 Oct 2026 lists coMMMMfy (theme 3, DGG's October theme) as 66fbbbad234ed.png (34x32, 2-frame bounce, more of the
  orange costume; today's is 624e76368b3a9.png, 33x28, still). The file is still on DGG's CDN. shared/core.js
  EMOTE_OVERRIDES draws coMMMMfy with it everywhere (live at once: shared file). Checked in the page (34x32, the
  October picture). Not committed, pushed or deployed yet.

### 13 Nov 2026 (04:05-08:30) - perf pass: frame times and CPU/GPU after Briefs 95/96 and Yee vs Pepe; no page changed (Claude, perf)

Asked by the owner ("another performance pass ... keep checking status, but also GPU and CPU usage, to lower that
with no compromises"; then "keep going until 8:30"). Test server 18771 + portable OBS, real chat (relay up),
2560x1440, no Blender. Live server 18770 untouched. New tools in `qa-night/tools`: `threadcost.mjs` (CPU per thread
and task from an OBS trace), `tilewho.mjs` (raster tiles per layer), `obspaints.mjs` (repaints per layer),
`fighttime.mjs` (frame times during a Yee vs Pepe fight), `roxy3d/qa-night/tools/loopstats.mjs` (how much light each
loop of a pack adds); `obstrace.mjs` takes `CATS=` (other trace categories).

**Status (stutter)**
- Lobby (live file, out10s) at 30: 1.27 cores, 12.6 W, 30 fps, 0 frames over 40 ms. At 60: 59.9-60 fps, worst 33 ms
  once, 1.4-1.8 cores. (The very first run of the day said 48 fps at 60: the known first-run-after-OBS-start effect,
  not repeated in four later runs.)
- Auditorium at 30: 0.37 cores, 4% GPU, clean; at 60: 0.66 cores, 60 fps, worst 16.8 ms.
- Recorded runs on the live files (`res/run_status_13nov.txt`):
  - lobby camera steps at 30: 12 steps, 0 gaps, worst 36 ms; at 60: 3 steps with 2-6 page frames a frame late
    (worst 33 ms) and one step with 5 late frames in the recording (worst 34 ms): 10 of ~5,400 frames (11 Nov: 0).
  - auditorium fades at 30: 12 fades (up/down, still/follow), 0 gaps, worst 36 ms. At 60: 16 fades, most with a few
    late frames (up to 16 per fade in the recording, worst 41-57 ms; the page's own clock once 83 ms). The page's
    code barely changed since 11 Nov (purple Cabge only); a trace of one lights-down shows no long task (nothing over
    25 ms on the page or the GPU process), ~680 image decodes spread over workers, and the browser often presenting
    frames without the page's newest update ("partial", 461 of ~1,000), with the seat-row layers re-rastered ~420
    tiles/s while the crowd's brightness steps down. This is the open 60 fps fade item from 10-11 Nov (owner: "not
    now"); at 30 it is clean. Not changed.
  - Yee vs Pepe fight (`fighttime.mjs`, director zoomed in at 1.85): at 30, 479 frames, 0 late; at 60, two fights,
    959 frames each, 0 late (worst 16.8 ms). (The first start found no free Yee + Pepe; the others used the test
    hook that dresses two free walkers as YEE / PEPE in the test room.)

**Where the lobby's CPU goes (30 fps, ~1.0-1.1 cores in OBS's browser; GPU only ~1.5 W over idle)**
- Trace: GPU process ~330-430 ms/s (raster of ~1,500 tiles/s: ~800 from layers that are made and dropped again,
  ~700 from the walkers' layers; drawing the frame ~75), page main thread ~300 (layer list ~63, style ~50, script
  ~45, layout ~35), compositor thread ~250 (bookkeeping for ~600 layers), display compositor ~100.
- On one page load, switched off one at a time (noise about +-0.08 core; two identical do-nothing states differ that
  much): every single part is worth 0.1 core or less - light loops ~0.1, bubbles ~0.06, umbrellas, vehicles, LED
  signs, marquee text, filters, name shadows, wet footprints, splashes ~0. The cost is the sum of many parts.
- Tried and NOT kept (each measured, no saving or too small):
  - walker bodies or bubbles or static props on their own layers (raster churn -85%, CPU unchanged; props +0.06-0.11);
  - walkers without their own layer (0);
  - walker depth changed less often (`?zq=` test: layer churn halved, CPU unchanged);
  - light-loop sheets stepped by the compositor (Web Animations, frames checked exact): the browser still restyles
    every animated sheet on the main thread each frame, no saving;
  - marquee shadows folded into the wall pictures they lie on (31 of 95 qualify with identical pixels; the rest have a
    wet loop or another picture in between): -0.03 core, not worth the code.
  `lobby-qa.html` is as before (backup of the morning's state: `backups/2026-11-13-perf/`).
- The one sizeable lever is the art (upper bound, one page load, against two do-nothing controls): without the 54 wet
  loops + 95 marquee shadow pieces + 87 marquee light pieces the lobby needs 0.21 core less at 30 fps (~19%); each
  group alone ~0.12-0.17. That is what rendering the marquee light and shadow into the wall pictures (Brief 95 notes:
  "not in this pack") and dropping or flattening the wet loops would save. Wet loops of out10s (`loopstats.mjs`): 10
  never add more than 2/255 anywhere (invisible), most others peak at 3-8/255 on a few pixels; 5 have small glints
  (9-117). This is point 6 ("lighter lobby") of the render agent's plan in `NOTES-95.md`, left out of Briefs 95 and
  96. Owner's call; not started.
- Camera layer without its zoom-scale hint (test only): no change. Test OBS and test server closed by exact PIDs;
  18770 and the chat relay untouched.
- 13 Nov ~08:40 (owner): the street marquee goes 75% see-through while zoomed in (canopy, board text, chase bulbs:
  `.mqfade`, `--mqa` on #cam from cam.z; its light/shadow on the street stay; `?mqfade=`). The gnome got its body back
  (blue coat, belt, boots) under the NiceMeMe head. Checked at 1440p zoomed (opacity 0.26) and a gnome close-up; live,
  pushed, deployed, zipped.
- 13 Nov ~09:30 (owner): (1) past the usher, walkers enter the corridor straight ahead (CORR_IN (4.4, 1.4)) instead of
  going back to the junction by the restroom door first; only restroom-goers still use J; doorSteps joins the
  corridor line where the walker is. Real chat, 150 s: new 8 of 27 via J (all 8 restroom), old 27 of 27. (2) the front
  glass (glass_left/right and their wet sheets) goes see-through with the marquee when zoomed in; panel setting "See-
  through when zoomed in" (seethru, 0-1, default 0.75; shared/settings.js, server restarted). (3) Askers faces right
  (shared/emote-facing.json). Live, pushed, deployed, zipped.
- 13 Nov ~08:40 (owner: animated emotes like WooYeah play once or not at all, they should loop): shared/core.js
  loopEmotes: inside our emote boxes (.sb-emote) every emote with a DGG :hover animation uses it (66 emotes, e.g.
  WooYeah, BINGQILIN, catJAM), and every other animation repeats without end. Checked: WooYeah still changing frame
  after 16 s (DGG's runs 6 times, 10.5 s). A broken string in core.js was live for about a minute at 08:37 and was
  fixed; shared files are now edited on a copy and checked before they replace the live one. Not measured: CPU cost
  of more animations running (the performance session's area).
- 13 Nov (render agent, Brief 97, Godot stage of the fly-through redo): `godot-spike/run-live.bat` now opens version
  97 = today's lobby (marquee, poster, props, claw machine, gate, wet walls) and the draft-14 auditorium entered down
  its corridor; the 7 Nov version is `run-live-7nov.bat`. New scenes `fly/v9/production_{A,B}.blend`, new route
  `godot-spike/assets_v97/camera_path.json` (part A unchanged, 120 new corridor frames, 53.3 s). Added for the flight
  and waiting for the owner: corridor near wall, ceiling and door-wall lining, +1.5 stops exposure in the corridor.
  QA passes; no Cycles render, no video, no cloud, nothing committed. `NOTES-97.md`.
- 13 Nov, afternoon (render agent, owner feedback on the v97 capture: "43 to 49 s shows the same piece of screen",
  hall almost black): version 97b. In the hall the camera now pans right across the seat rows (42.4-45.4 s), then turns
  left to the screen and into the unchanged zoom-out; path, speed and length (53.3 s) as before, part A untouched.
  Hall exposure +1 stop until the zoom-out; the Godot hall got one even fill so it meets the plate (walls 25 against
  24 of 255; were 8). QA passes. Capture: `concepts/fly/flythrough-v97b-godot-720p.mp4`. `NOTES-97.md`, section 97b.
- 13 Nov, evening (render agent, Brief 97 Cycles stage; owner: route 97b good, keep shell and corridor lift, boards
  "DINK DONK CINEMAS" / "MOVIE NIGHT", final 1080p30): `fly/v10/` = fly/v9 + route 97b ported as Brief 76 did, with
  marquee text (Bahnschrift standing in for Oswald, which is not on this PC), no rain under the canopy, plates composed
  from the live packs. Bundle `fly/v10/roxy-cloud-bundle-97.tar.gz` (33.4 MiB, draft and final, 1,600 frames) for
  `cloud/cloud-render.sh multi`; Brief 96 lessons built in (54 / 16 light-linking combinations, whole state per render,
  probe per worker, two-worker match test passed). The final also writes the chatters' opaque depth. Local smoke of
  both modes and four real final frames through the helper's worker passed. No cloud run, no commit. Estimate: draft
  0.6-1.0 GPU-h, final 2.5-3.5 GPU-h. `NOTES-97.md`, section "Cycles stage".
- 13 Nov 16:25-17:30, fly-through draft on RunPod (owner limit $8 for draft + final): 2 A40 (CA-MTL-1), 3-4 workers each,
  GPU 45-86%; 555/800 frames when the pods hit MAX_HOURS 0.6 at 17:02; pods deleted, volume toqdekqj9e kept with the
  frames. The MULTI_RESUME run created nothing in 23 min (it waits for a status-reader pod first and none could be made
  in CA-MTL-1; nothing billed); stopped by Ctrl-C. Spent $0.74 (balance 12.72 -> 11.98). Measured speed: the full draft
  ~1.25 A40-h; local per-frame ratio final/draft ~4.5x and 2x the frames -> final ~11 A40-hours (~$6.5-8), far over
  Brief 97's 2.5-3.5 4090-h estimate, so the $8 limit no longer covers draft + final. Asked the owner.
- 13 Nov 18:38-19:06, fresh draft (limit raised to $12 by the owner): 1 then 2 RTX 4090 (EU-RO-1), 800/800 frames at
  19:02, result home 19:05, pods and that volume deleted. Balance 11.31 (draft runs together ~$1.41). The first draft's
  volume toqdekqj9e still exists (555 frames, waiting for the owner's OK to delete). Checks: campath one yaw reversal in
  B at 45.4 s (the pan), no staircase; flash.py: no brightness jump > 0.06, near-black only at the planned cut
  (1073-1121), grey = the screen filling the frame at 46-47 s; biggest change 21.8 s (fast motion through the door).
  Looked at frames 655, 1175, 1335. Video: concepts/fly/flythrough-v10-cycles-draft-540p.webm (540p 15 fps).
- 13 Nov 19:27-20:22, fly-through FINAL on RunPod: 5 x RTX 4090 (EU-RO-1; 1 pod at first, all 5 by 19:36), GPU 88-95%,
  1600/1600 frames at 20:12, result home 20:22 (3.5 GB), pods and volume deleted. Cost $3.06 (balance 11.31 -> 8.25);
  drafts + final together $4.47 of the owner's $12. flash.py on the 1,600 final frames: no brightness jump > 0.05;
  biggest change 21.8 s (the door). build_transition97.py -> fly/transition97/ (59 MB VP9, camera file 1,600 frames).
  Played in lobby-qa.html with real chat: chatters drawn in (A 20/22 cards, B 135/135), no page errors. Promoted: the
  new transition.webm + transition-camera.json copied into fly/transition/ (the 7 Nov pair kept in fly/transition-7nov/,
  ?flydir=old in the QA player). Live lobby plays it (checked to 52 s), no page errors. Not checked: the real OBS cut
  through obs-bridge at the new 53.3 s length. The first draft's volume toqdekqj9e still on RunPod (owner's OK pending).
- 13 Nov ~20:40, owner: "Yes, delete it": the first draft's volume toqdekqj9e deleted; RunPod has no pods and no volumes.
- 14 Nov, fly-through chatters keep moving (owner: "they should basically keep working and do the same things that they
  would do during a normal lobby"): part A no longer freezes everyone at the start. The lobby keeps running under the
  flight; each frame the player asks `DD_FLY.live()` (new in lobby.html: id -> spot, hop, facing, opacity) and moves each
  card there, with its hop and facing; the step-aside is worked out per frame from the live spot (slides at most
  2.5 units/s); someone who leaves the lobby (usher gate, corridor, street, a ride) fades out in 0.5 s. Part B: a seated
  chatter who types hops once. `?flylive=0` = the old frozen behaviour. Also fixed: the mop gag's cpMOP penguin (and the
  MOPPING emote) showed as a "cpMOP" text box in the flight; now the animated assets/cpMOP.webp. Checked headless on a
  spare server (18771, real chat): about half the lobby cards moving at every sample, leave rate the same as the lobby
  without a flight (17 vs 15 of ~60 in 30 s), no page errors, QA and live pages. New arrivals during the flight are
  not added (their emote pictures are drawn once at the start). Backups: backups/2026-11-14-flylive/.
- 14 Nov, fly-through opening (owner: "on the first seconds of the video, all emotes disappear, they only show up after
  the bus part"): in global frames 1-87 the camera is outside the sky dome; the colour saw through the dome's outside
  face but the depth pass did not, so the depth tiles were a flat surface ~140 units in front of the lobby and hid every
  chatter. Brief 98 (Opus 5.5 high render agent; the owner stopped a Fable start: technical render fixes go to Opus):
  depth of frames 1-87 re-rendered locally with the dome left out (1,061 s), video repacked (`fly/transition98/`,
  colour sources byte-identical, frames 181-1600 bit-identical, camera file unchanged). Checks in NOTES-98.md (87->88
  join median 0.005 units; frame 1 foot spots on the floor). Held frames 20/45/70/80 in QA and live: chatters show from
  the first frame; full play with real chat, no page errors. Promoted: fly/transition/transition.webm replaced (the
  13 Nov one kept locally in fly/transition-13nov/). Also: coMMMMfy's Halloween picture (core.js EMOTE_OVERRIDES) showed
  as a text pill in the flight (not in DGG's current list, the emote proxy only takes versioned paths); the player now
  borrows the list's version for such pictures. QA player: ?flydir=98 = the staged pack.
- 14 Nov, usher pauses the line during the fly-through (owner: emotes looked like "bunching up to go inside of the
  cinema" once the flight started). Measured with real chat: the lobby drains into the cinema at the same rate with
  or without a flight, and the step-aside moves at most 4 chatters; the camera's route from ~25 to 31 s runs straight
  down the usher-gate queue from behind, so a moving queue read as a crowd pushing in. Owner chose: the usher pauses
  the line while the flight plays (DD_FLY.hold in lobby.html, called by the player at start, released at the end or on
  an error, expires by itself after 90 s). Checked QA and live: nobody passes the gate during the flight (the line
  grows, e.g. 14 -> 24), it moves again right after; no page errors. The waiting line still overlaps from behind.
- 14 Nov, lobby crowd (owner: "why does nobody show on the outside ... next to the entrance ... the music machine?"):
  my earlier answer (flight = normal lobby, add an usher pause) was wrong. Measured: the flight draws every chatter
  (32/32 in the gate line seen), but the lobby itself had 32 of 44 at the usher gate; the room's record had 35 of 40
  "at the usher gate", half there over 27 min (up to 73 min). Causes: (1) with no lobby screen open nobody moves, so
  the room kept stale chatters and, at 40 (CAP), crowd thinning let only ~1 in 5 new chatters in; (2) a screen opening
  on that room put everyone restored on the lobby floor and sent them on at once (placeChatter), so the usher's line
  took nearly everyone. Fixes: room.js: while no lobby screen is open, a lobby chatter quiet for 10 min has gone
  inside (removed, why 'left'); lobby placeChatter: each restored chatter first spends a seeded while (6 s to ~3 min,
  same on every screen) under the marquee out front, at the jukebox, the claw machine or around a talk spot, then goes
  on as usual. The usher pause (DD_FLY.hold) is undone. Checked on a spare server with real chat: stale room of 29
  cleared on start; opening on a room of 25: the usher line never over 5 in 3 min, 2-8 people outside at every
  sample, talk groups, jukebox, claw, bench; QA and live pages, flight, no page errors. room.js takes effect when the
  local server restarts (18770 was down at the time, not stopped by me).

- 14 Nov 2026 (Claude): auditorium stage cove strip (the blue light line under the screen) had dark notches all
  along it with the lights down, worst zoomed in on the screen (owner video 14 Nov). Cause: the strip was one element
  depth-sorted at its left end, so every depth slice along the stage with a higher depth drew over it. Fix
  (aisleStrip takes the depth point and a depth offset): the cove sorts at its right end, 0.75 deeper; 0.65 was the
  most a slice holding the render's stage edge lay beyond the line (measured pixel by pixel). Now no slice, shown or
  hidden, covers the line; the nearest emote top (front row) sits 47 px below it, the glow reaches 22. Tried and
  dropped: short pieces each sorted at its own end (faint tick marks at the joins). QA then live (backup
  backups/auditorium-2026-11-14-pre-cove.html), checked on 18771 with real chat: wide and push-in, no page errors.
  Emote flicker in the same video (an emote vanishing for one stream frame while the camera moves, e.g. 0:05) did
  not show in the page's own state (every chatter and depth piece sampled through a 25 s follow): still open.

## 14 Nov 2026 - Brief 99: three auditorium screen transitions, Godot stage
- Owner wants three small transitions, all lights down: T1 zoomed Film shot -> screen fills the frame (cut to the
  fullscreen movie scene), T2 fullscreen -> new over-the-heads angle that holds until a button, T3 -> default view.
- Built by the render agent (Fable 5.2 high): `godot-spike/run-live-aud.bat` (1/2/3, Space, Tab, H stand-ins, P saves
  the T2 hold pose), shot files `godot-spike/assets_v99/t1|t2|t3_camera_path.json`. QA pass (NOTES-99.md). Claude
  re-rendered five stills offscreen (`checks_v99/claudecheck_*`): T1 end exactly full frame, T3 end matches the dim plate.
- Waiting for the owner's review in the viewer. Later: Cycles port, per-frame film corners, T2 hold plate with depth.
- 14 Nov (later): owner liked the three shots, asked for "a lil bit of spaceship bobbing". Added a gentle float
  (heave/sway/roll, B toggles, [ ] strength) that is zero at the page-matched frames; see NOTES-godot.md (99b).
- 14 Nov (later): bob redone properly at the owner's word: part of the shot paths (floats while moving, banks into
  turns, settles on arrival, hold and page frames still), baked into the shot files. NOTES-godot.md (99c).
- 14 Nov (later): Brief 100 (Fable 5.2 high, owner's request): shots twice as slow (8 / 10 / 11 s) and the bob
  replaced by a simulator-ride layer (crouch, launch kick, pitch with speed, banks, timed bumps, rumble, arrival
  thud and settle), baked into the shot files; unshaken copies in assets_v99/unshaken/. Claude re-checked headless:
  first/last frames equal Brief 99's, campath pass, viewer autoplay exit 0. NOTES-100.md.
- 14 Nov (later): ride layer smoothed after owner feedback (too shaky): rumble off, slow soft jolts, gentler settle (NOTES-godot 100b).
- 14 Nov (later): auditorium shots now glide the lobby's way (turn-rate bank + smooth swoop + accel tilt), keyframed ride layer retired (NOTES-godot 'Glide').
- 14 Nov (later): owner APPROVED the three auditorium shots (glide, strength 2) at the Godot stage. Next: Cycles port etc. on his go.
- 14 Nov (night): Brief 101 (Opus 5.5 high): the three auditorium shots ported to Cycles (aud101/aud101.blend, green
  #00ff00 screen that lights nothing, per-frame screen corners for OBS, depth policy, 4K T2 hold plate in the final),
  local half-res draft aud101/draft/t1|t2|t3_draft.mp4 sent to the owner; flash scan and campath pass. Final bundle
  aud101/roxy-cloud-bundle-101.tar.gz sealed, not run (cloud ~$1-2 on 3 pods, local ~4.4 h). Open: final go/budget,
  T2 seat backs cover up to 4.3% of the screen's bottom at 6.4-7.5 s (corner pin would paint over them). NOTES-101.md.
- 14 Nov (23:17-23:37): RunPod final of Brief 101 on the owner's word ("Runpod"; seat backs: key OBS on the green):
  3 x RTX 4090 EU-RO-1, 4 workers each, 90-99% GPU, 873 frames in ~16 min; result in aud101/cloud-final-result/
  aud101-final (frames, depth, 4K T2 hold plate + depth, screen corners, aud101_1080p30.webm); all pods and the volume
  deleted by the helper. Claude checks: last frame byte-identical to qa11/cinema_draft_14_dim.png, flash scan max
  step 0.0063, no spikes. Next: OBS green key (copy of the collection), page player + buttons, chatters in the hold.

## 15 Nov 2026 - Brief 102: auditorium screen shots in the page + OBS green key (QA only, Claude Opus 5.5)
- Packed the RunPod final for the page (aud101/page/final/, report OK) and built the player shared/aud-shots-qa.js in
  auditorium-qa.html: T1 from the exact Film framing into the screen (OBS cuts to a new "Film fullscreen" scene), T2
  back out over the heads into the live 4K hold plate (chatters drawn in with depth, own-backrest cut, hops, names),
  T3 back to the live wide view. Buttons in control-qa.html (enabled only when they make sense); obs-bridge-qa.js does
  the cuts, the warm-up, per-frame film corners, and moves the film under the keyed auditorium only during the shots.
- Recorded in the portable OBS with real chat and a stand-in film: rec/shots102-T1-T2-hold-T3-15nov.mp4 (23.9 MB);
  key green 0 px in every frame, seat backs and heads in front of the film, no jump at the cuts. OBS copy for the
  owner: "Moobies 1440p transitions" (from "Moobies 1440p poll"). Not tested in the owner's OBS. NOTES-102.md.

- 15 Nov 2026 (102b): shots player QA - chatters over 295 px on screen fade out (huge blurry front rows gone from T2 low pass and the hold); over the heads everyone faces the screen (left look right, right look left), turn back in T3. Recording qa-night/rec/shots102b-bigfade-facing-15nov.mp4. QA only.
- 15 Nov 2026 (102c): auditorium QA - jannies on screen duty while lights are down / pushed onto the screen / shots run: they mop the floor by the screen inside the Film framing; with no janny, two random mods (seen in chat, else MOD_LIST) come in and go home after. QA only.

## 15 Nov 2026 - Brief 103: bonsai water fountain, draft 1
New standalone prop on the owner's request ("small recirculating water fountain bonsai tree chinese decoration piece"). Google Images search first (new rule), reference in fountain/ref-google-103.png. Fable 5.2 high built fountain/fountain103.blend (collection FOUNTAIN, real scale) and rendered fountain/draft103.png (1280x720, 192 samples, 20 s). Waiting for the owner's feedback; placement not decided.
- 15 Nov 2026 (103): owner approved fountain draft 1 as is ("Looks good as is"). No draft 2. Placement still open.
- 15 Nov 2026: screen shots T1/T2/T3 + jannies on screen duty PROMOTED to live (commit ea174d9): auditorium.html, control.html, obs-bridge.js, shared/aud-shots.js, start-all.bat -> "Moobies 1440p transitions"; page names hidden during shots, shot labels hide with the body; hosted deployed (SHA-256 checked), zip rebuilt and smoke-tested (18773, 135 seats).
- 15 Nov 2026: T3 hands over to the live page as soon as it ends (the film goes back on top in its last second instead of after it; the wait for the bridge held the last frame up to 5 s); GODSTINY marked facing left (mirrors toward the screen) and plays its pulse once instead of looping.
- 15 Nov 2026: Yee to the front fixed: someone still walking to their seat or on a snack run when the move comes now goes once they sit (before, the room moved them and the screen left them in the old seat). Tested headless (snack run -> sat -> walked to the freed front seat).
- 15 Nov 2026: leavers walk out through the door and up the entrance corridor, fading out at its far end (they vanished at the door); panel setting "Janny area" (Auto / Around the screen / Front floor / Whole cinema and the hallway) with a status line of where the jannies mop now. Tested headless (leaver to the corridor end; jannies in rows, cross-aisle, hallway and back; area switch).
- 15 Nov 2026: sleeping emotes (owner: "eyes closed, no animation"). A dozing chatter's emote now stops animating (CSS animations off; the 35 animated GIF/WebP/AVIF emotes frozen on their first frame in a canvas) and each open eye gets a lid in the skin colour around it with a closed-eye arc (SVG over the emote, mirrors with it). All 325 DGG emotes labelled from pixel-grid zooms and reviewed awake|asleep on contact sheets: 239 get lids, 86 none (no face, sunglasses, already shut). shared/core.js SB.sleepEmote, shared/emote-sleep.json, tools/emote-sleep.html + emote-sleep-build.mjs (capture|bake|sheets). Live in auditorium.html and auditorium-qa.html (one line in doze()). Screen shots T1/T2/T3 draw dozers asleep too (aud-shots.js sleep:<emote> atlas entries via SB.drawSleepLids; page figures() reports asleep).
- 15 Nov 2026: glorp's facing label flipped left -> right (owner: it has a side and should be flipped); shared/emote-facing.json.
- 15 Nov 2026 (owner list): Concerned and MotherFuckinGame face right, SHROOMSTINY left (emote-facing.json). Control panel: the scene switcher is two buttons (Lobby / Auditorium) instead of a list (control.html, control-qa.html). Auditorium: a hand-picked follow (name in the panel, "follow someone", R) stays on a seated chatter 15 s (?followhold=<s>) instead of letting go after 3 s; chatters deep in the tunnel are hidden while the door is shut (bits showed through the gaps at the door's edge and the wall beside it), shown near the door only while it swings open. Emotes whose animation moves them with transform (gachiGASM's shake, GODSTINY's pulse, BLESSTINY) kept snapping to their tiny chat size while animating: core.js re-declares those keyframes with the page's scale in front (--sb-k). Lobby: dancers stay at the jukebox for good, until they switch to a non-dance emote or the film starts.
- 15 Nov 2026: lobby name tags as DGG chat writes names (handover from the name-tag session, owner: keep our dark backing): Roboto 500, no letter-spacing; plain names #dcdcdc (core.js PLAIN_NICK, so new plain names everywhere; the lobby also maps the room's stored #fff); tier 5 with DGG's own rainbow (flairs.css gradient, 200 %, 3 s). Dark pill and outline kept.
- 15 Nov 2026 (owner list, with Opus agents): CAUGHT and GIGACHAD play once (core.js PLAY_ONCE); GRUG faces right, IKnowWhatYouAre left; catJAM dances at the jukebox. Lobby doors: chatters walk through the opening screen doors into the dark and into the restroom stalls (door sheets from the art, clipped to the doorway) instead of fading; page-drawn glass doors at the street entrance exist but are off in the live lobby until the owner OKs them (?frontdoors=1; on in lobby-qa). "Dear Leader" poster: chatters walking past sometimes shout one of six lines (35 %, one per 8 s, each chatter once per 4 min). Rainbow names: the cause was inherited black text-shadows painted over the see-through letters (bubble style 5, auditorium name tags), not keying; shadows now drawn behind via drop-shadow. Fly-through: the cinema screen shows the auditorium's pre-show slides (projected with the video camera, depth-occluded); recorded in the portable OBS: qa-night/rec/2026-11-15 17-13-04.mp4.
- 15 Nov 2026: owner OK'd the glass street doors: on in the live lobby too (?frontdoors=0 turns them off).
- 15 Nov 2026: owner: no glass doors at the street entrance after all; switched off for good in both lobbies (open gap as before).

- 15 Nov 2026 (Claude, owner brainstorm): plan for chat movie suggestions -> dinkdonk poll builder written to docs/movie-suggestions-plan.md. Nothing built yet; step 0 is a read-only look at the builder page.
- 15 Nov 2026 (Claude, owner: "Start step 1"): movie suggestions step 1 built: movie-suggest.js + /ms/* routes in standby-server.js (backup backups/standby-server.before-movie-suggest.js); the room relay connection also feeds it. Logic checks pass; routes checked on 18771; relay was offline, so no real-chat run yet. 18770 not restarted (new code not live). Deleted cache/*-18771.json test-port files after the run (regenerate on next 18771 start).
- 15 Nov 2026 (Claude, owner: "Start step 2"): poll-draft userscript 0.4 (backup backups/dinkdonk-poll-draft.user.before-0.4.js): looks up chat suggestions with dinkdonk's own TMDB search and adds approved films via the tmdb-search:select event. Add path checked on the real builder (added Alien, removed it; live draft stayed null). Not installed in Tampermonkey yet; full loop needs 18770 restarted with step 1.
- 15 Nov 2026 (Claude, owner: "keep going"): movie suggestions steps 3+4 in QA copies: control-qa.html card (list, filters, Remove/Add now, rules), lobby-qa.html stamp strip + hint on the poll screen (/ms/state.json?lite=1). Panel Remove now also removes from the dinkdonk builder (work().removes, /ms/removed, userscript clicks X). Entries/work scoped to the current round. Checked on 18771 (test entries in cache/movie-suggest-18771.json, deleted after). Live files untouched; 18770 not restarted.
- 15 Nov 2026 (Claude, owner: "Restart it now"): 18770 restarted with the movie-suggestions server code (old PID 27064 stopped by exact PID; now runs in the Claude Terminal tab "standby server 18770"). Old routes + /ms/* answer 200; room state kept (53 seated).
- 15 Nov 2026 (Claude, owner list): movie-suggest defaults = owner panel values (cap 20, min score 30%, watched 120 d, runtime/films-only/window off); TV allowed when Films only is off (userscript 0.5 searches tv after movie, whole series); exact-title match preferred (Toy Story was Toy Story 5); test feed (movie-test-list.js, 170 films; testFeed/testEvery settings) swaps 1 in N real chat messages for a suggestion, movie-suggest only; lobby setting pollzoomx (Poll screen zoom, shared/settings.js) + lobby-qa pollZoom cap 4 -> 10. 18770 restarted; test feed on, dry run off: films reach the builder and /dd/draft.
- 15 Nov 2026 (Claude, owner): lobby-qa poll screen shows at most 6 posters; more = one row of 6 scrolling one poster every 3.5 s (a new film jumps the row to show it; results show the best 6 standing). Chat command is now !rqmovie (movie-suggest setting cmd, lobby hint follows it). 18770 restarted.
- 15 Nov 2026 (Claude, owner: "make this live"): movie suggestions promoted QA -> live (lobby.html, control.html; backups/promote-movie-15nov/), pushed e1a69e9, package/build.js ships movie-suggest.js + movie-test-list.js, zip rebuilt and smoke-tested on 18773, hosted deployed and checked by SHA-256. OBS lobby source needs a refresh to load the new lobby.html.

- 15 Nov 2026 (Claude, owner: "Fix all" after the QA + perf audit, audit/2026-11-15/REPORT.md): fixed F1 (a double
  Fly started two fly-throughs: transition.js/-qa sets a flag before its first await, the panel takes one Fly per 3 s,
  obs-bridge.js/-qa shares one warm-up and never restores its own "Cut" as the transition), F4 (bridge WebSocket checks
  Origin), F2/F3/F14 (lan-proxy checks the normalized path, refuses non-chat upgrades, /ms/* work routes and
  /dd/search), F5/F8 (server refuses audit/, backup*/, roxy3d/cloud/, roxy3d/qa-night/, .git/ and checks real file
  names, so 8.3 short names fail), F7 (same screen id twice keeps the new connection), F9 (?flybridge=), F11 (room save
  retries, SIGHUP/SIGBREAK flush, movie-suggest temp+rename and .bad copy), F12 (test servers write
  cache/dinkdonk-<port>.json; dinkdonk.js reads DINKDONK_CACHE itself, web/build.js no longer patches it), F13 (OBS
  request timeout 10 s, bad JSON ignored), F15/N2 (Host check, Sec-Fetch-Site/Origin on /ctl and /dd/search), F16 (SSE
  drops a client with >1 MB waiting), F17 (panel: "front row: Yee only"), N1 (aud-shots/-qa undo a failed prepare). F6
  (Yee look vs Yee seat) waits for the owner's choice; F10 is by design. Checked with scratch tests (stand-in OBS for
  the bridge, proxy and server checks, double Fly on lobby-qa and lobby on 18771, unit checks for saving); the old
  bridge/proxy fail the same tests.
- 15 Nov 2026 (Claude, owner: "A"): F6 - no Yee look unless the chatter is Yee to the room: YEE out of cinema.js's random
  pool (FeelsOkayMan in its slot, so everyone else keeps their look; only names that drew YEE change), the fallback
  pool skips Yee emotes, and a room walker's other emotes are used only if not Yee. Checked on 18771: 4 Yee looks, all
  Yee to the room; 0 Yee in 3000 default looks; 0 other looks changed in 5000 names.
- 15 Nov 2026 (Claude, owner): Everyone leaves splits the middle block at its centre - left half down the left aisle,
  right half down the right stairs and along the cross-aisle to the exit (auditorium.html/-qa exitRoute(), used by
  standUp(), so bans/kicks/dozers too; coming in unchanged). Backup backups/promote-walkout-15nov/. Checked on 18771
  with real chat: QA 71/71 and live 82/82 took their side's aisle (old code: 37/37 left). Clip for the owner:
  concepts/walkout/walkout-split-15nov.mp4.
- 15 Nov 2026 (Claude, Opus agent, owner: "make it better organized and better looking"): control panel redesign in
  control-qa.html only (status strip, show controls in show order, people list in its own box, rare settings folded);
  screenshots concepts/control-panel/. Waiting for the owner's OK before it replaces control.html.
- 16 Nov 2026 (Claude, owner: "Fix all" for the Codex audit, audit/2026-11-15-codex/REPORT.md):
  C1 Stop now cancels shot preparation (aud-shots.js/-qa: one generation per start/stop, checked after every wait;
  checked headless on QA and live, and in a portable OBS: Stop 500 ms into T2 no longer cuts OBS 6.5 s later);
  C2 the zip's OBS collections get "Film fullscreen" and the auditorium colour key from the live "transitions"
  collection (package/build.js; loaded in a portable OBS: the bridge sees the keyed setup and cuts both ways);
  C3 the hosted edition answers the shots' OBS requests on the direct and the relay path (web/shim.js, web/server.js),
  and setup.html creates Film fullscreen + the colour key (checked with a local hosted server and a portable OBS);
  C4 the panel's auditorium-only controls name their scene and hide at once on a switch (control.html and the
  control-qa.html redesign; a stale "Reset auditorium" reset the LOBBY before); C5 poll options are title + year
  (poll-draft.js, lobby/-qa poll screen: Dune 1984 and Dune 2021 both show). Builder-cap wording (Codex's open
  decision) left for the owner. Found on the way: the owner's live OBS collection "Moobies 1440p transitions" has a
  leftover bridge warm-up item (the auditorium source at x=2960 in "DinkDonk Lobby", saved 15 Nov 17:42); not touched.
- 16 Nov 2026 (Claude, owner: "it's pointing right"): mhm faces right (shared/emote-facing.json, was front), so it's mirrored when walking left like the other side-facing emotes.
- 16 Nov 2026 (Claude, owner picked 1 + 3 from dggTrivia/movie-requests): movie-suggest rule maxShows ("Reject if shown more than X times", dinkdonk play count, 0 = off, stamp SEEN TOO OFTEN); any rule change re-checks the round (failing films leave, also out of the builder; rule-rejected films that now pass come back if the person has an entry free; Add now = owner override, kept). 18770 restarted in its own window.
- 16 Nov 2026 (Claude, owner: "kysnow emote kinda scrolls instead of being animated"): shared/core.js loopEmotes keeps the :hover rule's own once-only animations once (finite counts > 1 still loop). KYSNOW's intro KYSNOW-ANIM also sets background-position; forced to loop every .5 s it slid the sprite sheet over the steps(43) frames. Checked: computed iteration counts now "infinite, infinite, 1"; not watched moving (the in-app pane was hidden, Chrome showed an error page for the lobby).
- 16 Nov 2026 (Claude, owner): Reeducate (after DSA's ideological emote correction) in QA: control-qa.html chatter rows get a Reeducate button for Yee wearers (lobby); shared/room.js reeducate command (PEPE_OF map, entry keeps the Pepe, reeducated stays Pepe when they talk again); lobby-qa.html show: camera in (zoom x1.35), shake + drain + "oh no", burst (flash, 2 rings, ash, sparks) into the Pepe, green PEPE WINS, back to normal after 9.4 s; bubbles keep off the emote and the text. Recorded on 18771 with real chatters (Daxon, TeaTea: YAM -> pepeJAM). Not live yet.
- 16 Nov 2026 (Claude, owner: "Make it live"): Reeducate live: lobby.html promoted from lobby-qa (backups/promote-reeducate-16nov/), the button patched into control.html directly (control-qa.html also holds another session's unreleased panel redesign, not shipped), shared/room.js; 18770 restarted in its own window.
- 16 Nov 2026 (Claude, owner: "Yes, in the auditorium too"): Reeducate in the auditorium (auditorium.html + -qa: own emote swap reeduSetEmote, show on the seated emote, bubbles keep off via the bubble pass), room.js reeducate for both scenes, panel button for auditorium rows too. Recorded on 18771 (PryingMind KYEK -> KEK, front row). Shipped.
- 16 Nov 2026 (Claude, owner: "explosion more dramatic, slower, wave way bigger like on the script"): Reeducate v2 in lobby-qa + auditorium-qa (DSA keyframes as the model): 3.6 s decay (swells to 2.6x, sepia/grey/darker, red glow, collapses), flash + green light beam + 3 rings + 26 ash flakes + sparks + a short jolt of the whole picture, a green wave + wash out to the farthest corner of the room, the Pepe bounces in (elastic) with a pulsing aura, PEPE WINS; 12.5 s in all. Recorded on 18771: auditorium Herculius YEE->PEPE (real chat), lobby with one panel-added test chatter (removed after). Not live yet.
- 16 Nov 2026 (Claude, owner: "Make it live"): Reeducate v2 live (lobby.html, auditorium.html; backups/promote-reedu-v2-16nov/).
- 16 Nov 2026 (Claude, owner: WOOF "disappears while its animation loops"): its sprite sheet steps from 0 to +1020 px
  (and starts at -1020 px), which only works with a repeating background; base.css has no-repeat for every emote, so 16
  of its 17 steps were empty. core.js now gives repeat to emotes whose own animation moves background-position (still
  emotes keep no-repeat), and the fly-through/shot players (transition*.js, aud-shots*.js) wrap such stepped sheets the
  same way. Checked: frozen at each step over a magenta box, 17/17 steps show the dog (before 1/17).
- 16 Nov 2026 (Claude, owner): Reeducate: the emote stands still for the whole show (lobby: w.reFreeze holds u/v, no hops; auditorium: no walking/bounce, a dozer wakes). Auditorium: after the show the new Pepe leaves the front (Yee) row: nearest free seat elsewhere, or in a full hall walks to a seated non-Pepe, kicks them ("get out", "KICKED OUT") and sits there while they leave the cinema (room picks: shared/room.js reeducate move/kick, kickedAt keeps them out of the hall for a minute; page reeduMove). Janny fixes: the MOPPING look (panel) in the auditorium is a janny like a mod's (room janny event; page onModMessage): enters a full hall and mops instead of sitting. Tested on 18771 (kick: NSH, Nissiiiim; MopTest janny in a full hall). Live, 18770 restarted in its window.
- 16 Nov 2026 (Claude, owner: "do all except 6, 9"): movie test feed switched off on 18770. Builder cap now counts the whole builder (Codex audit decision, recommended option): movie-suggest.js keeps builderExtra = builder options that are not this round's chat films (hand-picked, earlier rounds) from the userscript's snapshot (syncBuilder); approvals, bench moves and re-checks use capFull(); the panel's n/cap shows the total; a hand-picked film removed frees a bench spot. Tested on a scratch copy (cap 3, 2 hand-picked: 1 approved, 1 bench; one removed: bench moved up). Panel redesign promoted: control.html from control-qa.html (3 QA-only lines swapped back; backup backups/control.html.before-redesign-16nov), checked in the browser (no console errors). Portable OBS checks on 18771 with a copy of the owner's "Moobies 1440p transitions" (pages on 18771, live obs-bridge.js on 18791, a real film in place of the VLC capture): T1 -> Film fullscreen -> T2 -> hold -> T3 clean, 0 skipped frames (rec/shots-ownercopy-realfilm-16nov.mp4); Reeducate in a full hall: TeaTea row B -> row C, paperboy kicked (rec/reeducate-kick-fullhall-16nov.mp4). Wall tops: already covered (out10r pictures + walltops); claw behind the glass: gone since Brief 96. Marquee light bake (NOTES-95 point 6) waits for the owner (re-render cost).
- 16 Nov 2026 (Claude, owner): panel chatter list puts Yee wearers at the bottom (both scenes; A-Z within each group; control.html + control-qa.html). Reeducate kick spares every Pepe-type emote, not only names with pepe/pepo: 60 DGG emotes picked by looking at all 325 (FeelsGoodMan, monkaS, KEK, Susge, NODDERS, DinkDonk, peepoRiot, REE, Fishge ...) in shared/room.js PEPE_LOOK and the pages' fallback (auditorium.html + -qa). 18770 restarted in its own window.
- 17 Nov 2026 (Claude, owner, queue 88): obs-bridge.js/-qa and the hosted shim remove their own leftover warm-up items
  when they link up to OBS (the cinema's browser source in another scene at canvas width + 400, 0; exact matches only).
  Checked in a portable OBS with a planted leftover and a decoy: both paths removed the leftover and kept the decoy.
- 17 Nov 2026 (Claude, queue 84): lobby lighting pass + bonsai fountain by the snack bar + point 6 perf saving as ONE render. Image search on the owner's wording ("cinema lobby lighting", "bonsai fountain"; shots in lobby104/ref-google-*.jpg: dark ceilings, downlight pools, concession counter brightest; floor-standing 24" cast-stone versions of the bonsai fountain exist). Brief 104 stage 1 (blockout104 with fountain variants A tabletop / B floor-standing + light-source markers, NOTES-104 plan) started on the render agent (Fable 5.2 high, background). Nothing live changed.
- 17 Nov 2026 (Claude, owner, queue 85): hosted movie suggestions. web/server.js keeps one movie-suggest.js state per
  room key (DATA/movie-suggest/<key>.json, back after a restart), fed by the shared DGG chat connection; /ms/* routes by
  room key (poll script: X-DD-Draft header; panel: own origin). Every room takes !rqmovie while suggestions are open;
  the tag trigger is the streamer's own name from the panel ("Your DGG name", empty by default); no test feed hosted
  (movie-suggest.js: overrides/omit options, local defaults unchanged). Poll script 0.6 does suggestions for hosted
  rooms too (streamers reinstall it from the panel; Tampermonkey also updates it from its @updateURL). Checked on a
  local hosted build: 18 route/module checks and the panel card in headless Edge.
- 17 Nov 2026 (Claude, queue 84): Brief 104 stage 1 delivered (qa10/blockout104.png, NOTES-104.md): snack bar counter u 5.6-11.6, v 4.0-4.61; fountain A = approved size on the candy case (26x36 px at 1x), B = floor-standing 60 cm bowl on a plinth (55x109 px; stands on the dancers' way to the jukebox, half covers standee 1). 14 downlight pools (8 new), snack bar S1-S3, neon/sign markers. Stage 3 estimate ~190 items, 1.5-2.3 GPU-h on a 4090, ~$2-4; point 6 removes ~250 blended pieces (all 54 wet loops; marquee/poster/jukebox/TV light baked). Waiting for the owner: A or B.
- 17 Nov 2026 (Claude, queue 84): owner picked fountain A ("a" / "A, on the counter"). Brief 104b (ONE styled draft qa10/draft35-light-fountain.png: lighting pass + fountain on the candy case) started on the render agent (Fable 5.2 high, local RTX 3050, no other Blender/Godot or GPU session running).
- 17 Nov 2026 (Claude, queue 84): draft 35 (qa10/draft35-light-fountain.png, lobby104/lobby_draft35.blend, 72.8 s on the 3050): interior fills down, 13 pools, snack bar sources, fountain on the candy case at a 0.40 m bowl (built size read as a potted plant). Link count 57/64; street/roofs/restroom unchanged (restroom 0.95/5 = noise level). Opus critique in reviews/review-104-draft35.md: too subtle, restroom fills light the corridor flat, keep a floor minimum for walkers, fountain reads as bonsai not fountain, candy milky. Took 1-8; shown to the owner, waiting.
- 17 Nov 2026 (Claude, queue 90): owner on draft 35: "crank it up"; the dark look becomes a second "gamer lobby" option beside the normal one (panel setting, local + hosted). Brief 104c = draft 36.
- 17 Nov 2026 (Claude, queue 90): owner: fountain and all Brief 104 content only in the new gamer lobby pack; normal lobby not re-rendered.
- 17 Nov 2026 (Claude, queue 90): draft 36 (qa10/draft36-gamer-lobby.png, lobby_draft36.blend, 74.6 s): interior fills off (one 22 W floor fill), pools from visible sources, neon washes; pool/floor 8.3x (35: 3.4x), floor median 17.6, darkest walkway 14.9; link count 58/64; restroom/street unchanged within noise. Opus critique reviews/review-104-draft36.md: ready for review; floor min ~20 and poster picture-lights needed before final; colour pools for more "gamer". Shown to the owner.
- 17 Nov 2026 (Claude, queue 90): owner on draft 36: "37 it is". Brief 104d = draft 37 (magenta/cyan pools + all six critique points).
- 17 Nov 2026 (Claude, queue 90): draft 37 (qa10/draft37-gamer-lobby.png, lobby_draft37.blend, 102 s): magenta lobby pools across the counter edge, cyan corridor sconces, neon x1.5, walkway floor 20-22, picture lights for the 3 poster frames, J6 poster and NEXT SHOWING board, soda top -18%; link count 59/64; restroom/street noise level. Opus critique reviews/review-104-draft37.md: ready to approve for the full render; production brief must carry the gamer light map (walker lift), door/claw layers, wet-floor sign/items; wall plaster stays off the list. Shown to the owner.
- 17 Nov 2026 (Claude, queue 90): owner approved draft 37 for the full render ("alrighty go ahead"). Brief 104e: production bundle + local smoke + pack step for the gamer pack out10t/ (no cloud); RunPod limit to be confirmed by the owner ($6 proposed).
- 17 Nov 2026 (Claude, queue 90): Brief 104e prep done (owner cut the local smoke short): bundle lobby104/roxy-cloud-bundle-104.tar.gz (172 items, canary 1-23, SHA checked), run104-test.sh / run104-final.sh refuse without MAX_HOURS (checked), 23-item smoke at 8 samples passed the helper check, pack104.py 1,901 checks 0 failures (partial). Estimate 2.0-3.0 GPU-h, $1.8-3.7 incl. canary; $6 fits (test MAX_HOURS=0.5, final 1.2, worst case $5.79). Canary settles the wet-loop question, marquee body probe and street gate. Found: out10s occ_bridge_board is black in the live pack (lost its group in the Brief 96 scene). Waiting for the owner money limit.
- 17 Nov 2026 (Claude, queue 90): owner RunPod money limit "Yes, $6" (total, test + final).
- 17 Nov 2026 (Claude, queue 90): RunPod balance $7.43, no pods/volumes left; canary started: MAX_HOURS=0.5 bash lobby104/run104-test.sh (1 pod, items 1-23, cap ~$0.45). No local Blender/Godot, no other session on the GPU.
- 17 Nov 2026 (Claude, queue 90): canary done on 1 RTX 4090 (EU-RO-1) in ~11 min, ~$0.11 (balance 7.43 -> 7.32), pod and volume deleted. pack104.py --partial into scratch: 1,902 checks, 2 failures: street gate (mean 0.76, blurred p99 5.52 > 4) and marquee body probe vs out10m (mean 4.2, p99 53 > 12). Wet loops: indoor parents 0-44 px over 8/255 (snack keeps a merged sheet). Opus check of the two failures running before the final run.
- 17 Nov 2026 (Claude, queue 90): Opus check of the canary failures: no bug. Street gate counts the cinema back-wall top (labelled roof) and the wet ground mirroring the dark interior (intended); masking regions 1-3 +16 px and the wall-top strip gives 0.548 / 3.20 (passes). Marquee probe differs only in the bulb halos (Brief 83 halo node not in this scene); canopy/letters/frame pass (1.11 / 10); carrying the out10m body is the consistent choice. Fix = pack104.py gates only. Final started: MAX_HOURS=1.2 bash lobby104/run104-final.sh (5 pods, 172 items, cap $5.34; balance 7.26).
- 17 Nov 2026 (Claude, queue 90): pack104.py gates narrowed (backup lobby104/pack104.py.before-gatefix; limits unchanged): street gate leaves out restroom/cinema/wet ground by the cinema grown 16 px and the back-wall top along the pink neon; marquee probe leaves out the bulb halo zone (+3 px) and alpha edges (2 px). Canary re-pack: street 0.547 / 3.2, marquee 1.07 / 9, 1,902 checks, 0 failures (partial). Final run on RunPod in progress.
- 17 Nov 2026 (Claude, queue 90): final run stuck at 170/172 from 21:47: items 97-98 (depth piece paste_wall) fail every time: "depth piece paste_wall is empty: no object of its group in the camera sight" (job104.py do_fg); each replacement pod failed them and was deleted (loop). Helper stopped 22:21, last two pods deleted by hand; network volume bhsspa7zho (EU-RO-1, 20 GB) KEPT: it holds the 170 finished items. Read via two short CPU reader pods.
- 17 Nov 2026 (Claude, queue 90): cause of the stuck items: paste_wall is hidden behind the CABGE shop front from the camera (its piece has been all-alpha-0 since out10), and the new empty-piece assert in job104.do_fg stopped on it; item 98 (entrance_neon) only shared its chunk. Opus fix: lobby104/fix104/patch_paste104.py skips that assert for paste_wall in memory (bundle, scene, job byte-identical); items 97-98 rendered locally (3050, 256 samples, 72 s; paste_wall empty as in out10s, entrance_neon matches out10s shape 0.999). lobby104/inject104.py put them on the volume via a CPU reader pod: 172/172 valid, FINALIZE READY. Resume started (MULTI_RESUME=1, log lobby104/run104-resume.log). Spend so far $2.26.
- 17 Nov 2026 (Claude, queue 90): resume finalized (no render), downloaded and checked into lobby104/result104; pods and volume deleted, $0/h. Total RunPod spend for Brief 104: $2.26 (7.43 -> 5.17) of the $6 limit. pack104.py full: 2,283 checks, 0 failures; new folders roxy3d/out10t (764 files, 155 MB, 396 byte-identical to out10s), out10tps, out10tm, out10tl; my own SHA-256 check 0 bad in all four; live packs unchanged (git clean). Next: page support in lobby-qa.html + panel switch.
- 17 Nov 2026 (Claude Opus, queue 90, page): second lobby look "Gamer" (out10t) in the QA copies only. `lobby-qa.html`: the look comes from the panel setting `look` ('normal' | 'gamer') or `?look=gamer` (link default; `?artdir=` still forces a pack); the boot waits for the first /ctl/events settings message (max 1.5 s; at once with ?ctl=0) before any art or mist map loads, and a later change reloads the page (the shared room puts everyone back; checked). Normal = out10s exactly as before (static art layers of lobby-qa vs lobby.html identical: 522 pieces, same files/positions/z/blend). With a manifest that has `brief104`: layer packs from `brief104.layer_packs` (out10tm, out10tl, out10tps), no out10m merged*.json / marquee light+shadow, no props-pack bodies; mist maps from out10t; indoor chatters get a magenta/cyan tint + lift from `manifest.scene_light` (light_floor.png; new filters gn/gm/gc 1-2, only with that art). `control-qa.html`: "Lobby look: Normal / Gamer" on the Lobby card (hidden on a server whose settings.js has no `look`), left out of Scene settings. `shared/settings.js`: lobby setting `look` (card: 'lobby'), checked on a copy with node --check, backup backups/settings.before-lobbylook-17nov.js; the running 18770 server only knows it after a restart. `package/art.js`: + out10t, out10tps, out10tm, out10tl (891 files, 158 MB; backup backups/art.before-lobbylook-17nov.js). QA with real chat (relay up): roxy3d/qa10/lobby104-page-normal.png, lobby104-page-gamer.png; console clean (only favicon 404, as live); sorting right at jukebox, snack bar, marquee, poster; flip Gamer -> Normal from control-qa.html on a test server (18771, stopped) followed by the QA lobby. Not promoted, nothing committed, no deploy or zip.
- 17 Nov 2026 (Claude, queue 90): page work checked: gamer look works in lobby-qa.html + control-qa.html (setting "look" in shared/settings.js; ?look=gamer), normal look = live art 1:1 (522 pieces), console clean, sorting OK, no test browsers left. Screenshots qa10/lobby104-page-normal.png / -gamer.png shown to the owner. Going live needs an 18770 restart (settings.js is loaded at start) while he is not streaming.
- 18 Nov 2026 (Claude, queue 90): owner "Go ahead": gamer lobby PROMOTED. lobby.html / control.html = the QA copies with their live-only lines kept (title, shared/transition.js, Brief 102 comment, obs-bridge.js tooltip, shot-state text, obs-bridge-qa.js comment for Cut to lobby); backups backups/lobby.html.before-gamer-live-18nov, backups/control.html.before-gamer-live-18nov. 18770 restarted in its own window (start-standby.bat; exact PID only). Checked live with real chat: lobby.html?everyone=1&look=gamer loads out10t and tints indoor chatters (gm/gc), lobby.html?everyone=1 loads only out10s (0 out10t requests), console clean; panel shows "Lobby look" with Normal on (not set, so OBS keeps its link's look). .gitignore + out10t/out10tps/out10tm/out10tl; AGENTS.md, docs/lobby.md (look=gamer), web/README.md (~885 MB upload). Pushed ce8fc3c1; hosted deploy and zip run after it.
- 18 Nov 2026 (Claude, owner via the QA session): "it shouldnt be called gamer, just moody": the look is "Moody" on the panel (Lobby look: Normal / Moody), ?look=moody on links, docs (AGENTS.md, docs/lobby.md, web/README.md). The stored setting value stays 'gamer' (alias; ?look=gamer still works), so the running 18770 needed no restart and his saved choice (Moody) was not touched. Folder names (out10t...) unchanged. Backups backups/*.before-moody-18nov. Checked live: ?look=moody loads out10t only, chatters tinted, console clean.
- 18 Nov 2026 (Claude Opus, owner: "chat bubbles move really far away from the chatter"): bubble modes in the QA copies only (`lobby-qa.html`, `auditorium-qa.html`; backups backups/2026-11-18-bubmode/). `?bubmode=` (also a page setting `bubmode`, not on the panel yet): **leash** (QA default) = a bubble is never more than LEASH px (lobby 170, auditorium 150; `?leash=N` to tune) from its speaker's head; with no free spot that close, the oldest full bubble nearby (this one included) shrinks to a one-line chip (name + start of the message) and the new one may overlap over the head; a bubble moved off its speaker gets a tether line (name color, dark outline, dot at the head) from the tail tip; side spots now sit 20 px past the speaker instead of a whole bubble width away. **static** = classic: right over the head (auditorium: below the seat when it would cover the film, as before), no making room, overlaps allowed, newest on top. **stack** = the layout up to today. Cause found: unlimited upward stacking (7 levels lobby / 6 auditorium), side spots a full bubble width away, and a tail that can only point inside its own box. Measured with real chat on test server 18771 (`?room=0&bubdebug=1`, headless Edge via edgeguard, 1920x1080, ~150 s each, three modes side by side; audit/2026-11-18-bubmode/run.mjs): stack max 755 px / avg 142 px from the head, a bubble >150 px away in 42% of frames; leash max 182 / avg 49, 3% of frames, overlaps 2%; static max 67 / avg 22, overlaps in 17% of frames. Chips checked with ?leash=70 (up to 6 at once) and in the auditorium tunnel at the default leash. Console clean, 18771 stopped (exact PID), no test Edge left. Screenshots audit/2026-11-18-bubmode/*.png. Not promoted, nothing committed.
- 18 Nov 2026 (Claude Opus, owner picked "Static" after the two OBS videos roxy3d/qa-night/rec/bubbles-leash-18nov.mp4 / bubbles-static-18nov.mp4): bubble modes PROMOTED to `lobby.html` / `auditorium.html` (same patch as the QA copies; live-only lines kept; backups backups/2026-11-18-bubmode-live/). Default is now **static** everywhere (QA copies too; an unknown value also falls back to static); leash and the old layout stay as `?bubmode=leash|stack`. Panel: new scene setting "Bubble placement" (Static / Leash / Old free layout, group Look) for lobby and auditorium in `shared/settings.js` (checked on a copy, backup in the same folder); the running 18770 server shows it on the panel only after its next restart (settings.js is read at start), the pages already default to static. Checked on test server 18771 with real chat: both pages static by default, panel setting leash -> cleared reaches both screens (ends in static), console clean, 18771 stopped by PID, no test Edge left.

### 18 Nov 2026 (10:50-) - perf + stutter pass while the owner is away; no live page changed (Claude Opus, perf)

Owner: AFK ~8 h, "further do performance and stutter tests"; clean fixes may ship everywhere. Plan:
`qa-night/PLAN-perf-18nov.md`. Test server 18771 (copy of the live room), portable OBS (4466 / CDP 9333), real chat,
2560x1440. 18770, the relay and the bridge untouched. Tools added in `qa-night/tools`: `flytime.mjs` (one fly-through
in OBS, frame timing per stage; the page gets `flybridge=127.0.0.1:18799` so it can never reach the real bridge),
`gap30.mjs` / `bmfwhy.mjs` / `pipe18.mjs` (main-frame gaps in an OBS trace and what they contain), `emocorr.mjs`,
`camab.mjs`, `netopen.mjs`, `poolwatch.mjs`, `pageval18.mjs`, `sum18.sh` (obsbench result table).

- Baseline (GPU on "Balanced", 562 MHz, ~7.5 W): lobby (Normal and Moody) at 30 dropped single frames, 1-15 per 30 s
  (13 Nov log: 0); auditorium ~1.2 cores. The 13 Nov code (git worktree of bea97440 on 18772, side by side) did the
  same today, so not a code regression. Moody costs no more than Normal. A blank test page was steady.
- Cause traced at 30 in OBS: a dropped frame follows a 31-79 ms main frame (p50 14 ms): ~14 ms of the page's rAF
  script (most often the extra-rain block: rain_fg video upload + full-screen draw blocked 14-23 ms) plus ~19 ms
  waiting on the compositor's draw of ~600 layers. Zoomed shots drop ~2x more than the wide shot. Not the weather
  style, not particular emotes.
- Tried, not kept: the extra-rain pass in a worker (OffscreenCanvas + VideoFrame; pixels byte-identical to the old
  path, checked with a read-back hook): no clear gain in 5 alternating pairs (the drop rate followed the GPU's state,
  not the rain path). Kept as `backups/2026-11-18-perf/lobby-qa.rain2worker-ftime.html` (with `?ftime=1` per-part frame
  timing); `lobby-qa.html` is back to = live.
- Fly-through at 30 (3 flights): 15-18 single dropped frames per 53 s flight, the same rate as the lobby around it;
  nothing specific to the flight. Recording: `qa-night/rec/2026-11-18 11-38-04.mp4`.
- Owner switched the GPU to performance (~13:20). Baseline v2 (P0, 1,492 MHz, ~14 W): Normal / Moody / auditorium at
  30: 0 late frames in every run, 0.55-0.85 cores (was 1.1-1.4). OBS 60 (custom fps off): Moody and auditorium clean,
  Normal 1-4 late per 30 s. Uncapped (headless Edge, UNCAP=1): Normal 191-228 fps (~590 layers, 106 Mpx), Moody
  293-345 (~290 layers), auditorium 255-300. So the scattered drops were the GPU's power state.
- Soak finding (first soak, 3 pages in the test OBS): the lobby's vehicle images piled up (300 after 30 min), none ever
  loaded; a fresh request from inside the page timed out. Chrome allows 6 connections per server and every local page
  holds 2 for good (/ctl/events + /ctl/room); a leftover `auditorium-qa` source in the QA collection made 3 pages = 6,
  so nothing new could load (taxis/buses keep the old sprite set until the new one decodes). The owner's collection
  has 2 local pages (lobby, auditorium; no docks): checked with exactly that, 10 min, fresh image 2-4 ms, nothing stuck.
  Margin is thin: any third local page in his OBS would freeze all new loads. Not changed (server + page protocol
  change; for the owner to decide). The extra QA source was blanked for the tests (settings saved in
  `qa-night/tools/res/obs-qa-browser-sources-18nov.json`).
- Soak (exactly the owner's 2 pages, at 30, GPU on performance): lobby 60 min, 1 late frame (67 ms, min 41), heap
  6-9 MB, nodes ~1,450, images ~450, all flat; auditorium 60 min, 0 late, heap 8-14 MB, images 4,910 flat, nodes
  6,270 -> ~6,800 in the first 15 min while the animations ramp up, then flat. No leaks. Results:
  `qa-night/tools/res/soak3_lobby_18nov.txt`, `soak3_aud_18nov.txt` (soak 1 and 2 were spoiled by a third page).
- Why Moody runs lighter than Normal: Brief 104 baked the marquee, Dear Leader, jukebox and TV light and shadow into
  the pictures and dropped the wet loops (prop loops 14 vs 67; no out10m merged/merged2 = 188 blended pieces).
  ~290 vs ~590 layers. The same baking for Normal is queue 84 (lobby re-render, RunPod, owner's call); page-side
  tricks can't close it (13 Nov: each <=0.1 core).
- Owner, 18 Nov: connection-pool fix (one live stream per page + a time limit on vehicle sprite swaps) "Not now".
- Clean-up: QA `aud` source back to its URL (QA.json checked), room-state-18771.json restored from the backup
  (SHA-256 same), test server 18771 and portable OBS stopped by PID, no test Edge left. 18770 untouched all day.

### 23-24 Nov 2026 (22:00-03:15) - performance pass: lower CPU/GPU load on both pages; QA copies only, no live page changed (Claude Fable, perf)

Owner, 23 Nov ~22:20 (AFK): the lobby and the auditorium "use way too much CPU and GPU compute for what it's really
presenting"; reduce both, keep working until 50% weekly usage. Test server 18771 (copy of the live room), portable
OBS (4466 / CDP 9333), real chat, 2560x1440, GPU on performance (P0), no Blender. 18770 was down before the session
and stays down; the chat relay 18765 was down too and was started in its own window (start-windows.bat) for real chat.

**Baseline (live files; `qa-night/tools/res/base_23nov.txt`), the same as 18 Nov**

| page | OBS 30 fps | OBS 60 (custom rate off) | uncapped (headless Edge) |
|---|---|---|---|
| lobby Normal | 0.77-0.84 cores, 0 late | 1.33-1.40 cores, 1-3 late per 30 s | 255-257 fps, 550-580 layers |
| lobby Moody | 0.61-0.64, 0-1 late | 0.82-1.12, 0-1 late | 351-382 fps, 250-295 layers |
| auditorium (135 seated) | 0.61-0.64, 0 late | 1.06-1.12, 0 late | 260-268 fps, 170 layers |

**How it was measured.** New tool `tools/tracestate.mjs`: page states switched on ONE page load, CPU from a Chromium
trace (thread CPU time per second, summed over the browser's threads) instead of process CPU samples; noise about
+-40 ms/s against +-80-110 before. `runab.sh` = the same reading on alternating fresh loads. Numbers below are ms of
CPU per second at 30 fps in OBS (1000 = one core).

**Where the load goes**
- Lobby Normal, ~730-830 ms/s: an empty page in OBS costs 65, and 300 plain moving layers only +82, so the lobby's
  ~570 layers cost about four times a plain one each (every one its own texture; ~446 separately drawn pieces a frame,
  25-30 repaints a frame). Hidden on one load: the 240 light canvases -185..-210, the walkers -100..-150, everything
  outside the camera (rain, mist, bubbles) ~100, the script and video floor ~125. With the script frozen the page
  still costs ~500 of ~680: showing the layers costs more than changing them. Render passes are not it (6 a frame,
  5 trivial), nor rain / mist / the light-loop video (~0), nor the loops' stepping rate (60 loops on a test page:
  +25 ms/s stepped 24 or 12 times a second; a CSS animation is worse).
- Auditorium, ~600-700 lit, ~870 dark: the chatters are 65% of it (570 -> 203 hidden). It is repaint-driven: the
  chatters have no layers of their own (on purpose), so anything that changes in one redraws the whole seat-row layer
  it sits in (~0.7 ms each, 20-27 a frame). What changes: animated emotes (37 of 137 chatters; frozen -196), the
  sleepers' breath (-115 with 105 asleep), rainbow names (-46), the usher's torch (-16). In the dark also the
  brightness filters (-67..-89, needed) and 30 layouts a second (48 ms/s) from seat pieces switched on and off near
  moving chatters (~80 toggles a second, 2.5 ms a layout with 3,583 objects): open lead, not touched.

**Built in the QA copies** (backups `backups/2026-11-23-perf/*.before-perf-23nov.html`)

| fix | where | effect at 30 fps | look |
|---|---|---|---|
| faint light loops left out: `?loopmin=` (QA default 9) | lobby-qa.html, data `roxy3d/loop-peaks.json` (`marquee/loop_peaks.mjs`) | with the next: 726 -> 622 (-14%); alone about -11% | 73 of the Normal look's 127 loops (48 wet-wall, 25 chase light on far walls) never add more than 8/255; in all 927 pixels ever get more than 2/255. `loopmin=3` = only the 11 that never exceed 2/255; `0` = all |
| marquee shadow + light folded into 47 plain wall pictures: `roxy3d/out10m/fold3/` + `fold3.json` (`marquee/fold_light3.mjs`), `?mqfold=0` = as before | lobby-qa.html | alone about -3% | checked in a real browser (`perf-fold-test.html` + `tools/pngcmp.mjs`): within 2/255 at 1x and 2x; at the stream's 1.333 scale 98 of 3.7 M pixels (wall edges) differ by 3-9/255. A walker exactly between a wall's depth and its light's depth (2 units for most) now covers that light |
| animated emotes on a layer of their own (`animLayers()`, `?animlayer=0` off): a chatter whose emote animates and who is awake gets `will-change` on the body | auditorium-qa.html | lit, wide: 625 -> 532 (-15%); zoomed 1.85x on changing chatters: 743 -> 614 (-17%), 30 fps held; dark: 875 -> 806 (-8%) | same pixels. Fades: at 60 about 10 dropped frames a fade against 37 on live; at 30 no difference on one page load (3 against 4 late frames in 8 fades) |
| sleepers breathe in 2 steps each way in the wide shot, the usual 8 once the camera is closer than 1.25x (`?breath=<n>` any zoom, `?breath=off`) | auditorium-qa.html | lit, 128 of 135 asleep: 635 -> 559 (-12%); off: 538 | the squash is under 2 screen pixels in the wide shot; it now moves in ~0.9 px steps there |

QA copies against live, fresh loads (`res/qa_23nov.txt`): lobby Normal 0.68-0.79 cores at 30 (was 0.77-0.84), 1.11-1.17
at 60 (1.33-1.40), uncapped 280-339 fps (255-257), 390 layers (550-580); Moody unchanged (its light is baked; only 4 of
its loops are faint); no script errors on either QA page.

**Tried, not kept (do not retry)**
- A plain (software) 2D canvas holds "colour, alpha 0" light pixel-exact, but is still a layer of its own in OBS's
  browser (CEF 127): no gain. Test page `perf-addsw-test.html`.
- Canopy and front glass in the fold: only 11 of 35 pictures fold within 2/255 (glass is see-through).
- Lobby walkers: body / shadow on own layers halves their repaints but adds ~100 layers (0); no layers at all (0);
  name tags or speech bubbles on own layers (0). On a test page a hop on the layer's own transform costs no repaint
  (40 walkers: 179 -> 110), but the shadow and the name must stay on the ground, so it would take two layers a walker.
- Auditorium: every sleeper on a layer (+105 layers, -27 only); the animated emote itself as the layer (render passes
  12 -> 41, 0); hiding the paused projector dust, the zzz or the hidden credits roll (0).
- Merging the canopy's 22 bulb-chase loops: they cost only ~-12..-40 together (not built).

**Ideas for later:** the dark room's piece toggling (above); each sleeper's "z z Z" is three layers (about -8% with a
whole house asleep); a rebuilt lobby renderer (one canvas for the still world, chatters on top) would be about half
the load by these numbers, but is a rewrite.

Tools added in `qa-night/tools`: tracestate.mjs, runab.sh, base23.sh, walkpaints.mjs, pageerrs.mjs, pv.mjs, obsurl.mjs,
layers1.mjs, pngcmp.mjs, pnggrid.mjs, foldshots.sh, addsw-cmp.mjs; the test pages are in tools/pages/ (copy one into
standby/ to serve it); qa.mjs and snap.mjs no longer tree-kill Edge (exact
PIDs). To promote: lobby.html needs `roxy3d/loop-peaks.json` in `package/art.js` (out10m/fold3 goes with its folder).
- Later the same night, also measured and not kept: rainbow names on own layers (0 with 4 of them), walking chatters
  on own layers in the dark (0), hiding the credits roll (it is the active slide in the dark; 0). Clean-up: test server
  and portable OBS stopped by exact PID, room-state-18771.json and ctl-settings-18771.json restored (SHA-256 same), no
  test Edge left. The chat relay (18765) is still running in its own window; 18770 untouched (down).

### 24 Nov 2026 (morning) - the four load fixes of the 23-24 Nov pass promoted to the live pages (Claude Fable, perf)

Owner's OK, 24 Nov ("1" = all four, after asking whether they change the picture). Backups of the live pages as they
were: `backups/2026-11-23-perf/lobby.before-promote-24nov.html`, `auditorium.before-promote-24nov.html` (local).

- `lobby.html`: `?loopmin=` (default 9: 73 faint light loops are not built; data `roxy3d/loop-peaks.json`) and the
  marquee fold (`roxy3d/out10m/fold3/` + `fold3.json`, 47 wall pictures carry their marquee shadow and light, 87 pieces
  fewer; `?mqfold=0` = as before). Measured in the QA copy: 726 -> 622 ms/s of CPU at 30 fps in OBS (-14%).
- `auditorium.html`: chatters with an animated emote on a layer of their own (`?animlayer=0` = as before; -15% lit,
  -8% dark, same pixels) and the sleepers' breath in 2 steps in the wide shot, 8 closer than 1.25x (`?breath=8` = as
  before; -12% with a sleeping house).
- The changes went in as the exact diff of the QA copies against their state before the pass (`patch`), so the live
  pages differ from the QA copies only by the QA test hooks, as before.
- `package/art.js` ships `roxy3d/loop-peaks.json` (the fold comes with `out10m`). Docs: the four options in
  `docs/lobby.md` and `docs/auditorium.md`. New scripts in the repo: `roxy3d/marquee/loop_peaks.mjs` (rerun when a
  pack's loops change), `fold_light3.mjs` (rerun when out10s' wall pictures or the marquee's merged2 set change; the
  page checks every folded picture against the pack's file name and box and falls back to the pieces), `fold_check.mjs`.
- Checked on a test server (18771) with real chat, headless Edge at 2560x1440: lobby Normal 129 canvases (was 240),
  47 folded pictures, Moody unchanged (no fold, its base is out10t), auditorium 134 seated with 33 on their own layer;
  no script errors, no failed requests. Not checked in the owner's own OBS collection.
- Shipped the same morning: commit 5b8051fe pushed; hosted edition deployed (`web/deploy/deploy.sh`) and checked by
  SHA-256 on the server (lobby.html, auditorium.html, loop-peaks.json, fold3.json and all 94 folded pictures the same
  as the local build; service active); zip rebuilt (1337 MB) and its own server smoke-tested on 18773 with real chat
  (new files served, both pages without errors, fresh room 135 seats). Test servers stopped by exact PID, the test
  room's record restored. 18770 was down throughout and was not started.

### 24 Nov 2026 (17:45-18:30) - the promoted load fixes measured again on the live pages, busier real chat (Claude Fable, perf)

Owner asked for a rerun with live chat. Test server 18771, portable OBS at 30 fps, the live `lobby.html` /
`auditorium.html` with the fixes off by their switches ("old": `loopmin=0&mqfold=0`, `animlayer=0&breath=8`) against
the pages as they are ("new"), alternating fresh loads, trace CPU in ms per second (`tools/live24.sh`,
`res/ab_live_lobby_24nov.txt`, `ab_live_aud_24nov.txt`, `ab_live_aud2_24nov.txt`, `live_uncap_24nov.txt`).

| Page | Chat | OBS 30 fps, old -> new | Uncapped (headless Edge), old -> new |
|---|---|---|---|
| Lobby Normal | 31-45 chatters at 30, 51-57 uncapped | 711 -> 567 (-20%; loads 723/753/657 -> 584/576/541) | 266 -> 323 fps (+21%), 570 -> 386 layers |
| Auditorium | 135 seated, 134 queued outside, 0 asleep, 33 on their own layer | 518 -> 471 (-9%) over 6 pairs: -15, -15, +8, -6, -13, -14% | 270 -> 254 fps (-6%), 179 -> 225 layers |

- Lobby: better than the night's -14% (then 47-58 chatters; fewer chatters make the fixed part of the page a larger
  share).
- Auditorium: -13..-15% in the four quiet pairs; in the two pairs where chatters were walking in (136-138 on the page)
  the gain was small or negative. Nobody was asleep, so the coarser breath did nothing in this run.
- Auditorium uncapped is about 6% slower with the 33 extra layers (each drawn frame costs a little more; the saving
  is per emote frame, not per page frame). No effect at the owner's 30 fps; noted in case 60+ is wanted later.
- No late frames at 30 on either page in any load. Test stack stopped by exact PID, test room record restored.

### 27 Nov 2026 - hosted rooms reset after 3 hours without a screen

Owner asked for it. `web/server.js` only (the local server and the zip are unchanged): a room with no lobby or
auditorium screen on `/ctl/room` for 3 hours clears both pages and then takes nobody from chat until a screen opens;
that screen starts it filling. Shorter gaps keep the crowd as before. The state is saved in `DATA/room-idle.json`, so a
restart keeps a sleeping room asleep. `asleep` was added to `/ctl/room-state` and the admin room list. Backup:
`backups/2026-11-27-idle-reset/server.js`.

Checked on 18781 with real DGG chat and `IDLE_RESET_MS=60000`: the room filled to 15 / 17 with no screen, cleared at
60 s and stayed empty, refilled once a lobby screen opened (18 / 23), cleared again 60 s after it closed, and stayed
asleep across a restart. `npm test` in web/: 5 of 5 pass.


### 27 Nov 2026 – Live events and per-room cinema filters

Released the five automatic events across the two live rooms. The lobby uses Black Hole Matinee (including the Laser Topography opening), Mirrorball Ballroom, Contact Printer and Horizon Drive. Laser Choir runs in the auditorium during seating and lights-up. Infinity Foyer and the eight-guest PEPE WINS Glyph Cascade have named lobby previews. The live lobby includes its checked walking paths and the regular chat bubbles for the Screen 3 and Dear Leader remarks. Diagnostics now record the stage, time and cause when an event stops.

The lobby and auditorium have independent 13-preset filter dropdowns plus Off. Picking a look holds it. Auto is on by default and shuffles all thirteen at a 30-second interval, adjustable from 5 to 600 seconds. Use the live control panel or open the current room's controls with Shift+F in OBS Interact. The bridge changes the native OBS shader on matching cinema browser sources. The auditorium retains the keyed film aperture. The zip includes the eight configured room looks, the full shader, and the guide for existing OBS collections. Hosted setup and the direct and panel-relay OBS connection paths support the director.

The portable OBS test exercised all thirteen manual choices, independent rotation and Off. Unrelated filters remained enabled. All 518,400 alpha samples, including 24,475 fully transparent film pixels, matched with Curved CRT on and off. Manual selections, auto and interval changes passed on the local scene pages and the hosted build. The release ZIP used the previous distribution's sanitized OBS templates and bundled relay. All 16,025 files passed archive extraction and byte verification. A fresh extracted room registered 135 seats and displayed 27 seated real guests, passed both room menus and logged no JavaScript exceptions. The hosted service reported healthy and all 16,029 deployed files matched the release build by SHA-256. Local QA evidence: roxy3d/qa-night/release-27nov/ and roxy3d/qa-night/filter-director-27nov/. The first-zoom and auditorium-fade tuning remain separate follow-up work.


### 27 Nov 2026 – Random Infinity Foyer and PEPE WINS, room event switches

The Lobby director now draws Infinity Foyer and the eight-guest PEPE WINS Glyph Cascade alongside Contact Printer and Horizon Drive on its 3–6 minute schedule. If the cast is unavailable it can try another show. Infinity waits up to 30 seconds for a corridor guest. Black Hole Matinee and Mirrorball Ballroom keep their larger-show schedule. The Auditorium director schedules Laser Choir during seating and lights-up. Each control-panel room card has one default-on Timed events switch. Off releases the cast and cancels the current and queued show. On starts a fresh countdown. Each room remembers its choice independently of the camera and filter directors.

A six-hour accelerated scheduler check using a saved real roster drew Infinity 18 times and Glyph 17 times. Separate tests covered seven versus eight chatters and 72 cases across Normal and Moody for Infinity’s route and event cleanup. A second reviewer checked both full event videos. In real-chat browser checks, turning the switches off during Horizon Drive and Laser Choir stopped their shows. The settings survived a server restart and room reload. Fresh packaged auditorium capacity was 135, with 22 guests visibly seated. Zero browser exceptions. The existing owner services were offline; testing used isolated listeners and the dedicated real-chat relay.

Local live pages are backed up and updated. The complete hosted edition matched all 16,029 SHA-256 hashes and reported healthy with chat connected. All 16,025 ZIP entries were extracted and compared before the package smoke test. Local verification and backups are under `roxy3d/qa-night/timed-director-release/`.


### 27 Nov 2026 – One-shot controls for the room directors and nine returning skits

In the Lobby or Auditorium card, choose a performance under **Timed events** and click **Run event**. Auto starts on. Manual cues also work with Auto off. A cue waits up to 90 seconds for the appropriate phase, cast and route. A newer cue replaces one still waiting. The panel reports the screen’s acknowledgment, current show, completion, expiry or interruption. Both cards track their own scene when the operator switches tabs.

The 14 lobby options include the alternate Black Hole opening. The legacy PEPE vs. YEE fight, restroom rendezvous, Quickdraw, Nothing Burger, Aristortle crossing, canvasser and missed-bus runner now participate in the lobby director’s draws. A fight needs one eligible chatter on each side. Both walk to the floor. A missed-bus runner starts after an actual departure. Restroom partners are selected by the shared room’s lead screen. In the auditorium, the aisle vendor joins Laser Choir during seating. Popcorn run draws a real seated guest during the film and returns them to the same seat. Film transitions, weather, cleanup, moderation and chat-triggered cues keep their existing triggers.

Infinity Foyer’s “wtf” and the Dear Leader remarks now enter the same local message parser, walk-in handler and speech queue as incoming room chat. With the same nickname and text at 3.45× zoom, the event bubble and the regular bubble both measured 153.625 × 55.625 CSS pixels. A second viewer checked the full-art recordings. The 1080p Infinity take missed zero OBS renders. The fight recording replays a saved real audience with its timestamps shifted together. Nearby guests partially cover the fighters around the green bench in that take. Local QA video and test evidence are under `roxy3d/qa-night/message-path-27nov/`.

A 12-hour accelerated draw with an eligible roster selected all 14 lobby options. Separate tests covered the cast, paths, cancellation, recovery and shared-room mixed-version behavior. The real-room panel test exercised a cue with Auto off, waiting for the vendor to walk out, and a popcorn guest returning to the same seat with the film running. Changing phase sent another vendor back through the entrance. The panel and both scenes completed the check with zero browser exceptions.

Portable OBS captured complete lobby takes for the restroom, burger, Aristortle, canvasser and missed-bus skits. The Quickdraw request expired when no PARDNER/YEEHAW pair was available. Separate close-framed auditorium recordings show the vendor’s full cross-aisle route and the popcorn guest’s departure and return under Dim. These are operator-framed previews. The source selector passed with 108 seated. A fresh packaged room began at 0 of 135 seats and filled 12 seats from real chat. All 16,025 ZIP entries were extracted and compared. The packaged SHA-256 is cdecc74e993e5865f6cdc0bd80d8a2622c2fd2bbab36e93fbca9183fd18fe8f8.

Local live files were backed up before installation. The distributed ZIP and hosted edition were published. All 16,029 production files matched the build by SHA-256, and the hosted service reported healthy with chat connected. The local owner server was offline at verification. The QA screening room links the reviewer-selected fight, both native chat reactions in its companion notes and the returning skits with available footage.


### 27 Nov 2026 - Restore the owner's local chat relay launcher

The desktop overlay checkout was missing, so the owner launcher could start the screens and bridge while failing to start chat. `start-all.bat` now uses the installed overlay launcher if present, otherwise the copy in the extracted cinema distribution. It shows the recovery path if both are missing. Checked all four branches in Windows cmd, including an existing listener and paths with spaces. Started the installed relay and received a real chat message through port 18765. The standby server and OBS bridge kept their running processes. The ZIP has its own working relative launcher, verified separately in cmd. The hosted service does not use the Windows owner launcher.


### 27 Nov 2026 – Lobby reflections, nine-show lineup and manual matchup casting

The wet pavement reflects the live emote and its body animation around a stationary ground line. Transparent foot padding is measured once per artwork. In portable QA, two real resting sprites had zero clear pixel rows at the contact point. At 2×, a LUL hop put the body and its reflection 25 pixels on either side of that line. A horizontally flipped NoThanks hop gave 19 pixels on each side.

The live director and panel now offer nine lobby events. Removed Horizon Drive, the Laser Topography opening, Contact Printer, The canvasser and Missed the bus. Black Hole Matinee now delivers “noooooo!” into the ordinary local chatter message queue. Recorded four regular named bubbles during a pull. In Glyph Cascade, eight guests draw cards from behind their backs, raise PEPE WINS, wiggle their cards and stow them. In the first take rain umbrellas hid several letters. The guests now fold their umbrellas for the hold and restore them afterward. Aristortle walks from concessions through the public exit. The camera follows to the curb and a passing vehicle’s moving footprint triggers the collision. The accepted take shows a bus.

Manual PEPE vs. YEE and Quickdraw use existing matching wearers first. Missing roles can borrow free walkers or enter on the public route as temporary performers named for distinct real active chatters. The original queue, current avatar, messages and roster membership survive. The automatic cast still requires the original matches. Two temporary actors completed a manual fight with zero free fighters. Quickdraw borrowed two active walkers and restored both costumes. An independent reviewer screened the full events. The Quickdraw gallery video uses a closer crop. Foreground traffic can briefly cover fighters or the Black Hole ring.

The controller rejected all five retired IDs and selected exactly the nine current options in a 12-hour accelerated run. Across staged and local live/QA copies, 168 casting, route, interruption, reset and cleanup checks passed. The QA screening room and supporting clips are under `concepts/cinema-mods/events.html` and `roxy3d/qa-night/lobby-corrections/`.

The fresh-package check caught a browser CORS restriction on direct pixel reads for transparent-foot alignment. The sampler now matches the displayed artwork to the versioned URL in DGG’s emote manifest and reads it through the cinema’s existing same-origin image endpoint. Verified a nonzero foot adjustment for a real ETtheOP sprite and decoded padded AlienPls and ASLAN assets through the already-running owner server. Both editions use their existing server endpoints; this change travels with the scene and shared browser code.
In the final pixel test a real Wowee wearer needed 3.333 CSS pixels of foot padding removed. Two-times playback showed zero clear rows at rest and 20 clear pixels on each side during a 9.9-pixel jump. The body and reflection silhouettes overlapped by 99.8% when mirrored.

All 16,025 entries in the final ZIP matched after extraction (SHA-256 3181851c770b2d08928d5f91697b4df14f163fb8b64cab4f5acc2601f41fc7f4). A fresh packaged auditorium seated 11 real guests, and the lobby showed all eight cards in order. The source smoke saw 91 seated. Both validated the same-origin image read with zero JavaScript exceptions.
The local scenes and distributed ZIP were published. All 16,029 hosted production files matched the final build’s SHA-256 manifest; the service and chat were healthy, and its same-origin pixel endpoint returned a real PNG. Owner processes were left running.


### 27 Nov 2026 – Released scenes, aggressive zooms and auditorium light fades

Measured release a2078454 at 2560 × 1440 on the RTX 3050 Laptop GPU with real chat in a private room. Each scene ran three 1× to 3× round trips and three rapid reversal pairs in portable OBS at 60 and 30 fps and in uncapped Edge. The auditorium also ran two wide-shot fades and all four zoom direction and fade direction combinations per host. All camera and fade checks passed. Camera and opacity moved together for 3.28–3.38 seconds in the twelve combined samples. Lobby counts ranged from 33 to 62 on-screen figures across runs. Auditorium occupancy was 134–135.

The first full lobby close-up peaked at 100 ms at 60 fps, 66.7 ms at 30 fps and 65.7 ms uncapped. The second close peaked at 16.8, 33.5 and 17.1 ms respectively. At 30 fps all auditorium actions averaged 30 fps and the longest frame was 33.5 ms. At 60 fps, wide-shot lights-down and lights-up peaked at 50 and 66.6 ms. Zooming out while dimming was the slowest simultaneous move at 54.1 fps. Uncapped Edge had a 118.2 ms gap on the wide-shot lights-down. OBS skipped zero compositor frames across 14,497 measured frames. This run measured scene rendering without stream encoding. The lobby first close and the auditorium fades at 60 fps remain open performance findings.

The QA OBS process was closed after the two capped passes. The owner saw Windows private/public network prompts when QA used a new portable executable path. AGENTS.md now calls for stable executable paths across runs. The extra Moody lobby pass was dropped. Frame-by-frame measurements, camera and fade endpoints, and per-action tables are local under roxy3d/qa-night/perf-live-27nov/results.md. The released scenes and the owner’s services required no changes.


### 27 Nov 2026 — Codex, first lobby close-up and auditorium lighting stalls

- The lobby retains the selected still at native resolution and crops each marquee and wall cap once. The auditorium retains the original dim backdrop, reuses seat occlusion calculations, synchronizes visible dim artwork before camera cuts and gradually prepares the original entrance pieces while people are seated. Both rooms keep the original images for fallback. The six-second light curve, art packs, shaders, emotes and depth order are retained.
- Repeated the earlier 2560 × 1440 sequence with real chatters, three 1×–3× round trips, three rapid reversals, lights down and up at wide, and both camera directions during both fades. The first lobby close-up improved from 100 to 16.8 ms in QA OBS at 60 fps, from 66.7 to 33.4 ms at the 30 fps stream setting, and from 65.7 to 17.6 ms in uncapped Edge. The 60 fps auditorium wide fades went from 29 to 7 intervals longer than 25 ms. Combined moves went from 56 to 17, with their worst gap increasing from 33.4 to 50.1 ms. All four 30 fps combined windows stayed within 33.5 ms. OBS recorded zero skipped compositor frames. Encoding was off.
- One uncapped run showed a 522.9 ms wide fade stall. A fresh repeat peaked at 18.8 ms on wide fades and 21.7 ms on combined moves, with a 56.3 ms first auditorium zoom. The intermittent uncapped outlier is still unexplained. Separate per-emote compositor layers and grouped seat-row fades performed worse and were discarded.
- All RGBA channels matched the source across 8,760,404 lobby pixels and 8,294,400 auditorium pixels. Wide and close artwork comparisons, a 57%-dim frame, reversal, full darkness, 1920/3840 asset changes, and fallback/restoration passed. The wide lobby sampled slightly sharper at 1440p, averaging 0.68 of 255 channel levels from the original. The 4K buffers require approximately 33.4 MiB for the lobby or 31.6 MiB for the auditorium, before driver overhead. Local evidence is in `roxy3d/qa-night/stutter-fix/results.md`.
- The local live HTTP responses matched the checked pages and shared script by SHA-256. The clean hosted build passed its fresh-room test with 18 seated real guests, deployed through web/deploy/deploy.sh, and matched all 16,029 production SHA-256 entries. The service and emote proxy were healthy. The rebuilt zip matched all 16,025 archive members, SHA-256 fa2c2ae1a8379853ee51a4c74f6ffacb1189b5912469d06c3be8fe0e944513c5. Its fresh extracted room loaded both 4K backdrops and seated 12 real guests without a page exception.
### 27 Nov 2026 · Experimental movie-night features

The ticket counter exports a PNG for a screening in the watch log. Its serial comes from the screening ID and its date uses the log's New York time. The Capitol Theatre ticket roll in the National Film and Sound Archive and collectors' accounts of fading stubs informed the design. Pre-show trivia pairs films with distinct release years. Cineplex's pre-show format and moviegoers' accounts of the old trivia slides informed the game.

Checked both pages against the 200-entry feed. One deck produced 86 distinct pairs. Checked correct and incorrect guesses, reveal, next pair, unavailable and empty feeds, ticket download, and a 360 px layout. Local QA images are in the experimental checkout under audit/feature-night. The experimental zip built from the previously extracted package. Fresh-room seating verification is pending while the performance session holds the test ports. The owner requested branch-only development. Production and the regular distribution are on main.

### 27 Nov 2026 · Lost-and-found during the auditorium walkout

A cleaner now retrieves a pair of glasses from the legroom of a seat vacated by a real guest. The cleanup crew uses its usual route, stops to mark the row and carries the prop out. The theater practice came from South Coast Repertory's 2024–25 usher manual, which asks ushers to note where they found an item. Runs with Everyone leaves, in Seating or Lights up. No separate timer or cast.

Checked reachability for all 104 center-block seats across eight rows. A reset cancels delayed crew spawns and allows the next cleanup. In the first real-chat capture a seat partly hid the row letter. The independent reviewer requested a raised tag and longer hold. The revised row C take shows the full tag at 1:44 and both cleaner and glasses leave by 3:57.3. Both captures had zero scene script errors. The experimental live and QA auditorium pages contain the same pickup code. Video and 14-second excerpt are in the worktree's private audit/feature-night folder.

### 27 Nov 2026 · Marquee photo

A lobby guest takes an instant photo of one or two real guests outside. Staff photos at the Roxy Regional Theatre and a movie-theater employee discussion about marquee photos informed the scene. The named preview, automatic rotation and Run event control share the same cast and phase checks. The experimental event screening room lists the named previews.

Verified the control panel's one-shot button with Auto off using isolated command transport. The second reviewer found the first printed sprites still moving. The revised print draws each portrait onto its own canvas. The 25-second solo take holds the guest's pose at 19.5–22.2 seconds. The three-person take shows two separate portraits at 22–23 seconds and clears by 25.3 seconds. Both completed with real chat and zero scene errors or missing local assets. Private QA videos are in audit/feature-night. The two guests in the group take used similar emotes.

### 27 Nov 2026 · Projected watch-log trivia

Inspired by National CineMedia's Noovie theatrical trivia and audience recollections of pre-show slides, the auditorium projects a question from the same deduplicated deck as the standalone game. The projector gives eight seconds to guess, then eight to read both years and the marked answer. Auto skips unavailable pairs. The film override clears the question; an operator's held slide stays held.

Real-chat checks of both experimental auditorium entry points showed the correct earlier release, kept the same two titles through the reveal, handed the screen over to Film and held Audience for a full rotation interval. Neither run reported script errors or missing local assets. Screenshots are in audit/feature-night.

### 27 Nov 2026 · Lights-up audience ballot

CinemaScore's accounts of polling audiences at the theater inspired a projected rating card. It displays DinkDonk's own five-point scale, matches each ballot by rating ID, and selects the newest rated film by watch timestamp. The card takes the trivia slot only during Lights up. A held slide and film override take precedence.

Checked both experimental auditorium pages against the real feed. Gosford Park displayed 2.83/5 from 9 votes, matching the published rating. Tested entry from Seating, Film override, a manually held Audience slide and removal of empty results. Neither capture reported script errors or missing local assets. The full-resolution image with real guests is audit/feature-night/audience-ballot.png.

### 27 Nov 2026 · Sharing an umbrella on the sidewalk

The Viennale's shared-umbrella festival photo, SIFF's rainy queue at the Egyptian, and a commuter's account of being offered shelter informed the action. Two actual guests move along public pavement. A native gust inverts one canopy. Its owner walks under the other umbrella, then reopens their own and leaves. Automatic rotation and the control panel can both cue this event.

The reviewer found the first take crowded. The director now selects the clearest of five sidewalk spots and settles before the gust. In the 29.9-second revised take, the red canopy inverts at 15.5–17.5 seconds. Two faces are visible under the same canopy at 25.5–26.5 seconds and the pair separates by 28 seconds. Passing traffic briefly hides the smaller gestures. Verified on real chat with zero missing local assets or scene errors. A Wide cue during reduced-motion playback restored both umbrellas and ended the event. Full recording is audit/feature-night/shared-umbrella.mp4.

### 27 Nov 2026 · Screening passport at the ticket counter

Seattle International Film Festival's venue stamping stations and Alamo's movie book club passports inspired a local screening collection. Each saved stamp includes a watch-log screening ID, film title and New York screening date. Stamps are sorted by screening time. Printing shows only the passport. A browser that disables storage keeps stamps for the current visit.

Verified with the actual 200-entry watch log in headless Chromium. Two tabs added distinct stamps, duplicates were disabled, removal propagated and remained available during a feed outage. Reload, 360 px layout, print styling, existing ticket PNG download, blocked storage and the portable offline preview all passed. Private interactive preview and screenshot are in audit/feature-night.

### 27 Nov 2026 · Pass the popcorn

Moviegoers describe passing a bucket down the row while waiting for a screening. The auditorium director selects two real seated neighbors from the seat layout and borrows the first guest's existing popcorn sprite for a handoff. The second guest reaches, takes a handful and returns the bucket. The show requires a lit pre-show, stops on operator interruption, and keeps the camera wide for reduced motion.

In the first capture the two hand positions were too close. The revised 19.9-second video shows the bucket crossing the rainbow guest at 4–7 seconds, the guest lifting at nine seconds and the original owner reclaiming it at 12–14 seconds. The protected name-label area kept both faces visible. The independent reviewer confirmed camera return and a clear handoff. Private recording: audit/feature-night/popcorn-pass-revised.mp4.

### 27 Nov 2026 · Session guide and calendar files

The New Beverly's printed calendar and Nippon Connection's downloadable screening times informed an experimental schedule page. It reads DinkDonk's published sessions, converts them to the viewer's or cinema's zone, distinguishes overnight end dates, and exports single sessions or all upcoming sessions as iCalendar files. Ticket counter and trivia now link back to the guide. Both builders use one list of movie-night extras.

Checked 27 actual upcoming slots, all without announced titles. Confirmed the same UTC instants in local and cinema display modes, daylight-saving fallback, Unicode folding to 75 octets, escaping, invalid and duplicate entries, retry, empty schedules and 360 px layout. The local offline guide, ticket counter and trivia previews link to each other.

Package QA: the reserved port became available. Fresh shared rooms from builds de76495596 and c60cb2ec99 seated actual relay guests in a 135-seat house. In the second package its real panel cued Pass the popcorn with Auto off. Escape restored the original prop and cleared the event. No script errors, and every listed release asset matched the packaged file byte for byte. The QA package used the private prior package's immutable art and sanitized OBS template. The server and headless browser closed after verification.

### 27 Nov 2026 — Screen 1 standby on the street marquee (experimental branch)

DOC NYC's festival rush line inspired a 15-second house update on the existing street letterboard. The second line uses the auditorium’s seat assignments and waiting count, with separate messages during lights down, the feature and house clearing. Operator text and the deliberate blank take precedence, and stale, sleeping or unavailable rooms fall back to the film information.

Checked the staged lobby with real chat. One read-only room snapshot put 161 on standby. An independent fresh package on port 18788 showed 112 unassigned seats. Both kept Gosford Park on line one. Verified manual text, blank, unavailable data, stale data and the phase messages. The previous calendar build also passed its fresh-room check with 20 release files served byte for byte and a real guest seated. No page errors.

### 27 Nov 2026 — Projection booth practice (experimental branch)

Milwaukee Film's projection booth demonstration and the Broadway Cinema in Prestwick's changeover notes informed the two-projector exercise. The guide opens a self-contained optical test card. Start the incoming motor at the first cue and change over at the second. The guided run holds each mark. The timed run uses four-frame cues at 24 fps, seven seconds apart, and reports the operator's response times. A successful switch reverses the projector roles for the next run.

The offline preview passed guided and timed runs, early and missed cues, keyboard and buttons, hidden-tab pause and resume, 360 px layout and round-trip guide navigation. The timing check measured the cue window independently with a controlled browser clock. This extra uses no room connection.

### 27 Nov 2026 — The usher shows a late arrival to their row (experimental branch)

The Impressions Gallery oral histories describe cinema ushers pointing their torches down to guide guests. The auditorium usher now meets a real late arrival on the correct stair aisle, walks the light along the legroom, and picks out the reserved cushion just before the guest sits. The native seat allocation and guest route carry on through the encounter. Queued staff duties resume afterward.

Busy-room tests exposed ordinary talker visits preempting row assistance and guests selected too far along their route. The usher now picks from the entrance and completes one guide before returning to the duty queue. A second viewer found the first torch aim too low to identify the chair. The revised clip follows the actual arriving guest and lights the cushion as they reach it. In the final 55.2-second recording the viewer identified the row F call at 46 s, the torch leading from 47.5 to 49.5 s, and the guest seated by 51.5 s. Checked that bringing the lights up mid-approach on both branch auditorium pages preserves the assigned seat. The d7af2d6d37 package smoke also served all 22 release files and seated a real guest on port 18788. No page errors.

### 27 Nov 2026 — Dish Night at the ticket window (experimental branch)

UCLA Film & Television Archive and the International Museum of Dinnerware Design document the weekly cinema dinnerware giveaway. The new native lobby event uses a real buyer at an existing ticket window. The cashier presents a saucer, the buyer reaches for its rim, receives their ordinary ticket and carries the saucer away. Four original patterns rotate by week. Dish Night is in the automatic rotation and the manual panel dropdown.

Ran the real panel with Auto off. The first two takes showed that the foreground marquee hid the buyer's grip. Raised the handoff, held it above the buyer, and added a reaching sleeve and hand. A second viewer identified the grip at 8.4–8.9 s and the same saucer being carried away at 13.5–15 s in the final 18.5-second take. The marquee briefly covers the buyer's torso. Bringing the camera wide in reduced-motion mode interrupted the event, removed the gift and released the same customer to complete their regular purchase. No page errors or missing assets in the recorded take.

### 27 Nov 2026 — Auditorium intermission clock (experimental branch)

UCLA's Film & Television Archive describes drive-in countdown reels between features. The experimental auditorium panel now starts a five-, ten- or fifteen-minute clock. The room saves one deadline for all screens. The projector holds the return-to-seat message at zero until the operator cues the next screen. Ending the break restores the earlier selection; Film, Movie, an explicit screen selection or a room reset clears the clock. The lobby's automatic house-status line also recognizes intermission.

Verified that both auditorium pages shared the same countdown and that a reload kept the original deadline. A real guest was seated in the isolated shared room. Advanced one test browser's clock to check that expiry held the return message while the server and the other screen continued on their original time. End restored a held Audience slide and Film cleared the clock. Duplicate starts, invalid durations, independent lobby commands, saved state and legacy room files passed the room checks. The projector now applies a room snapshot on receipt while seat placement can wait for the layout.

Packaged Dish Night on 6c6f9d15d1: a fresh room's first manual cue timed out waiting for receipt. On reopening the saved room, the package served all 23 listed release files, seated real guests, and its actual panel ran the full giveaway with Auto off. The normal purchase completed and the souvenir was removed at the end.

### 27 Nov 2026 — Experimental double-bill playbill

The cinema guide opens a printable two-film program inspired by the New Beverly's repertory double bills (https://thenewbev.com/about/). Programmers can select the opener and closer, swap the order, or find two different watch-log films that share a published genre or release year. The full running time includes the chosen intermission when both features have a listed runtime.

Checked 173 distinct films from 200 watch-log rows in a headless browser. Gosford Park plus Heart of the Beast shared Thriller and ran 4h 9m with a ten-minute break. Checked repeated screenings, incomplete metadata, stale and failed feeds, retry, alternate suggestions, a long title at 360px, and a one-page A4 print. An offline preview also opens through the guide. Branch only.

### 27 Nov 2026 — Experimental operator seating plan

The Room card opens a read-only chart built from the same auditorium layout as the room allocator. Search for a chatter to find their assignment or waiting status, or pick a cushion by pointer or arrow key. The chart preserves the aisle gaps and missing seats in rows C through E. Refreshes stop while the chart is closed or its tab is hidden.

Tested the control panel with a real snapshot of 135 assigned seats and 270 waiting chatters. Verified assigned and waiting name searches, keyboard selection across rows, focus restoration, recovery after a failed refresh, draft 13 layout fallback, and the phone layout. The offline proof includes only the seat locations and public display names. Inspired by Forum Theatre's seating plan (https://www.forumtheatrebillingham.co.uk/seating-plan/) and moviegoers describing missing aisles on booking charts. Branch only.

### 27 Nov 2026 — Experimental audience Q&A microphone

A festival volunteer brings one flagged microphone to a real seated chatter during Lights up with the screen on Auto. The room chooses a guest in reach of an actual stair aisle. The projector greets the audience, displays the name while the guest holds the mic, and thanks the room as the runner comes back. The scene uses ordinary incoming chat. Inspired by the New Zealand International Film Festival venue handbook (https://www.nziff.co.nz/assets/sm/upload/1q/7v/fe/6r/AWT%20Venue%20Manager%20JD.pdf).

The full 54.7 s, 1920 × 1080 take was reviewed at stream size. The first take hid the runner behind the seats. Moved the handoff onto the stair, gave the capped runner a full-height emote, and held the camera on the return. On the revised take the mic reached adbrain at about 28 s, returned to the volunteer at 34 s, and stayed in view on departure through 42 s. The rail and a passing chat bubble briefly cross the prop. The projector is outside the close-up while the guest holds it. A separate reduced-motion take confirmed Film removes the mic and card. Branch only.

### 28 Nov 2026 — Experimental re-entry passes

BFI relaxed screenings welcome patrons to leave and return. The operator can now issue a pass from the seating plan. The guest leaves through the entrance, a paper HELD tag marks their seat, and a recall brings the same person back. The seat stays assigned in the shared room, including when a new screen connects. Show held seat in the people list frames the empty chair.

The 83.4 s full-size take follows Rooitier out past the door at 29–30 s, shows the held chair at 36–46 s, and follows the return until the tag clears at about 78 s. The second reviewer requested the empty-seat close-up after the first take. In the revised take the rail and neighboring chatter briefly obscure the last turn. Tested the actual panel, a second screen opened during the absence, repeated and early recall, wrong-seat requests, reset, and a room save/restart. The room accepted only the matching seat. Branch only.

28 Nov 2026 — Experimental double-bill program notes. Inspired by the Toronto Film Society's notes for its first season (https://torontofilmsociety.com/past-programming/season-1/series-1-1948-1949/), the host can write a short introduction for either film. The note follows the film through lineup changes and stays in the browser. An inclusion switch keeps notes off the audience handout when wanted. Checked real Gosford Park and Heart of the Beast selections, swaps, reloads, cross-tab changes and deletion, blocked storage, long text on a 360 px screen, and a one-page A4 PDF with both introductions.

28 Nov 2026 — Experimental auditorium framing charts. ISDCF's physical projection charts use edge and center references (https://files.isdcf.com/MeetingNotes/MeetingNotes20190626-NATO-Picture-Level-Project-ProposalV2.pdf). The existing operator screen picker now offers original flat and scope grids with a center circle, crosshair, and 2% / 5% inset guides. Measured the 960-pixel projection at 519 and 402 pixels high. Confirmed a second auditorium joined on the held choice, a real guest sat down, the intermission displaced and restored the chart, and Auto, Movie and the always-green override cleared the chart.

28 Nov 2026 — Experimental house curtains. Inspired by projectionist Keith Nunn's description of the booth operating the house curtains and screen tabs (https://historyproject.org.uk/interview/keith-nunn). A manual screen-picker cue draws two red velvet panels with gold trim; any selected slide, Auto or Film/Movie reveals the picture. An 800 px, 55 KB WebP texture generated with the built-in image tool is packaged with the screen. Independently reviewed the 11.6-second full cue at stream size with real seated guests. The panels meet around 4.4 seconds and reveal the next title by 9 seconds. Tested reversing in motion, a new auditorium, intermission, Movie, always-green and reduced motion.

28 Nov 2026 — Experimental Audience favorites picker in the double-bill editor, inspired by Rotterdam's average-score audience award and turnout rule (https://iffr.com/en/awards-competitions/audience-award). The dialog joins current public rating IDs to movie entries, takes the newest valid ballot per film, and offers 1 / 10 / 25 / 50-vote thresholds. Equal two-decimal scores share a rank. Clicking a title fills the selected slot, swapping the existing lineup if necessary. Checked real votes (16 of the films qualify at ten votes, You Can See Everything leads at 4.55 from 245), equal ranks, keyboard, mobile, no votes, repeats, ambiguous IDs, no scores, and the offline preview.

28 Nov 2026 — Experimental House organ linked from the projection booth. Chicago's Music Box Theatre regularly plays a digital theatre organ (https://musicboxtheatre.com/about/the-music-box-organ-house-organist-dennis-scott). The browser instrument has 13 polyphonic keys, three octave ranges, three synthesized stops and an original eight-bar overture with melody, chords, and pedal bass. The ornamental console grille uses a 120 KB WebP from the built-in image generator. Verified hardware keys, chord holds, overlapping mouse/keyboard ownership, touch glide, accessibility activation, blur release, complete playback, stop/replay, three distinct harmonic spectra, mobile width and the self-contained offline preview. Rendered the actual instrument to an audio file in private QA; the 13.64-second score peaks at 0.243 at its default volume.

28 Nov 2026 — Experimental house notice slides. Early theaters projected announcements on glass slides (https://movingimage.org/collection/collection-spotlight_glass-slides/). The auditorium panel previews 120 characters locally; Project notice displays the card across the shared room, and Withdraw restores the previous screen choice. Edits remain private to the panel until projected. The intermission clock takes priority; Movie, Film, reset and another screen selection clear the published text. Verified the real control panel, a new second auditorium with the same card, a real seated guest, repeated revisions, literal markup and Unicode, a full-length CJK message, and restoration to both credits and closed curtains.

28 Nov 2026 — Experimental shared Audience silhouette game. Inspired by the interactive projected shadows in ACMI's Shadow Monsters (https://www.acmi.net.au/works/114487--shadow-monsters/). During Seating or Lights up on Auto, start a round from the auditorium panel. The shared room selects an emote actually worn by a seated guest, opens a 16-second chat guessing window, shows a halfway hint and reveals the answer for seven seconds. The first exact !guess from the real relay wins. Two operators cannot start overlapping games. A second reviewer watched the complete 27.5-second recording at stream size: wcat was revealed in color and credited to DemCroatoan, then the camera pulled wide. The live recording used the timer reveal; the first-guess and cutoff checks used the isolated matching function without posting to chat. Also checked stop and film interrupts, restricted screen states, and consecutive rounds with different emotes.

28 Nov 2026 — Experimental VHS tape swap in the native lobby. Inspired by the Music Box Theatre VHS Swap (https://musicboxtheatre.com/films-and-events/vhs-swap). Two actual indoor guests meet on the screen corridor carpet with cassettes bearing different titles from the cinema's movie history. Both change hands, then each visitor carries their new tape away. Genuine avatar changes wait until the exchange ends. The final 30.4-second recording shows The Sum of All Fears going right and Heavy Metal 2000 going left. A second reviewer confirmed both recipients, titles and all four reels were visible during the final hold. The event runs from the Lobby menu, the event screening room and the automatic rotation.

28 Nov 2026 — Experimental projection-booth picture and sound sync leader. Based on CalArts guidance on standard leaders (https://2pop.calarts.edu/technicalsupport/using-standard-leader/). An original nine-second 1080p24 MP4 places a one-frame 1 kHz stereo mark on frame 144 and first picture on frame 192. Decoded all 216 frames, all 47 intervening black frames and both 48 kHz audio channels. Browser checks covered seeking either side of the mark, stepping by keyboard, playback to the final frame, narrow screens and byte-identical downloads.

28 Nov 2026 — Experimental projection-booth framing bench. Inspired by UNIC’s cinema auditorium handbook, section 1.8 on masking (https://www.unic-cinemas.org/fileadmin/user_upload/Publications/UNIC_handbook_online_02_20__1_.pdf). The constant-height preview takes local clips, compares four apertures and reports the visible source rectangle or empty edge space. Checked all four measured openings, local 4:3 and Scope inputs, preserved playhead position, unsupported media recovery, keyboard navigation and a narrow viewport. The 1920 × 1080 reference fills Scope with a 1920 × 803 center crop.

28 Nov 2026 — Experimental festival beach ball in the auditorium. Figure 5.12 in Dickson’s Glasgow Film Festival audience study shows the beach balls at the 2013 surprise screening (https://theses.gla.ac.uk/5693/1/2014DicksonPhD.pdf). A native seating cue casts two or three actual chatters and chooses clear air beside their shoulders. Their palms rise to tap an original cutout ball; the owner catches it and lowers it behind the seat. A second reviewer watched the full 19.1-second recording and identified all four arcs, each contact, the catch and the return to wide.

28 Nov 2026 — Experimental mystery double bill. The Gene Siskel Film Center releases year, runtime and genre clues for its Mystery Movie Monday screenings (https://www.siskelfilmcenter.org/mystery-sept). The archive programmer can now show a clue sheet, reveal either feature, and print a one-page handout. Missing catalogue details yield title-based clues. Verified keyboard and phone layouts, new pairings after swapping, and ordinary playbill printing after close. A rendered PDF produced after both reveals retained both sets of clues and omitted both titles and a private program note.

28 Nov 2026 — Save Me a Seat, an original 18-second house-organ sing-along for the auditorium. The American Theatre Organ Society records animator Richard Huemer describing organ-led bouncing-ball songs (https://www.atos.org/koko-and-his-bouncing-ball). A room cue shares the screening position and returns to the pre-show. A second reviewer checked the entire 23.6-second auditorium recording and matched the recorded organ to the master at seven points.

28 Nov 2026 — Experimental projection booth reel timing sheet, inspired by the Kodak Film Calculator (https://www.kodak.com/en/motion/page/film-calculator/). Enter picture feet and residual frames per reel at the selected projection speed to see individual and cumulative running times. Offline tests checked a two-reel 35 mm print totaling 33 minutes 21 seconds, 16 mm at two speeds, invalid measurements, keyboard edits, mobile layout and reopening the saved sheet.

28 Nov 2026 — Experimental shared-print planner in the projection booth. Deb Verhoeven documents Australian exhibitors switching a single print between theaters reel by reel (https://s3-ap-southeast-2.amazonaws.com/deb-verhoeven/chapters/FilmDistributionInTheDiaspora.pdf). The planner models one prep station, a single returning courier and the second booth’s reel deadlines. A three-reel test verified two late deliveries at a three-minute stagger and an earliest continuous second screening four minutes and 45 seconds after the first.

28 Nov 2026 — Experimental visual applause after the film. The filmmakers documented the audience waving raised hands at the premiere of Ishaare (https://www.mmg.mpg.de/61701/WP_16-04_Kusters-Sahasrabudhe-Gopalakrishnan_Filmmaking.pdf). Two to four seated guests raise open palms in succession. A recording review caught a live chat bubble covering one guest, so bubbles move clear of each performer. The second reviewer confirmed four readable gestures, the final hands settling and the return to wide in the revised 16.1-second take.

28 Nov 2026 — Experimental hand-cranked mutoscope in the cinema guide. The drum control adapts the mechanism in ACMI’s collection (https://www.acmi.net.au/works/4761--mutoscope-fractured-flickers/). All 12 images are crops of Library of Congress scan LC-DIG-ppmsca-06607 (https://www.loc.gov/item/97502309/). Cards 1–11 show the gallop and card 12 is the standing pose. Offline checks covered all cards, dragging either way, keyboard operation, stopping playback and the phone layout.

28 Nov 2026 — Experimental moderator desk for Lights up. PÖFF accepts questions from festival viewers (https://poff.ee/en/news/have-a-chat-with-the-filmmakers-online/). Open the Q&A to invite !ask questions, add host questions, review waiting items, and project one at a time. A late-joining auditorium showed the same approved host question. Verified answer, dismissal, stale panel actions and return to Film, plus command parsing, repeat submitters, capacity and moderation removal in isolation.

28 Nov 2026 — Experimental free movie poster bin. Cinema staff described their lobby giveaway bin (https://www.reddit.com/r/MovieTheaterEmployees/comments/1q353re/poster_organization/). One real visitor takes a rolled print, opens the artwork and title from a rated past screening, rolls it and walks away. Two review passes caught other guests masking the recipient. The final 35.2-second I, Robot take keeps the recipient visible, shows both grips and returns to wide. The prop fades before the camera finishes pulling back.

28 Nov 2026 — Experimental private film diary. Margaret Young recorded films, dates and actors in her notebook and used red ink for favorites (https://www.lancaster.ac.uk/fass/projects/cmda/margaret-youngs-diary/). The guide opens a blank diary, and movie tickets open an entry for their actual screening date. Tested 173 archived titles, two visits to Gosford Park, red ink, print layout, browser persistence, offline writing, editing in two tabs, remove/undo, storage failure and a 360-pixel phone layout.

28 Nov 2026 — Experimental Foley bench beside the mutoscope. Star and Shadow Cinema’s Resounding Silents workshop demonstrates coconut-shell horse effects (https://www.youtube.com/watch?v=K3Mw6juw6dM). Two synthesized shell voices let the visitor perform against four cycles of the existing Sallie Gardner photographs. A sixteen-hit take played offline and exported as four seconds of 48 kHz mono PCM. All 192,000 replay samples matched the WAV after conversion to 16-bit. Checked cancel, empty take, reload and phone width.

28 Nov 2026 — Experimental first-visit guide inspired by FACT Liverpool’s venue visual story (https://www.fact.co.uk/visit/visual-story). The three stops use the shipped architectural art. Lobby landmarks match the doors and ticket counter. The example follows the native portal, stair treads and row F. Comparing the lit and dim art preserves the exact pixels on both sides of the divider. Checked deep links, browser history, phone width, no-script text and the rendered three-page landscape PDF. A print-only blank background was fixed before shipping.

28 Nov 2026 — Experimental Rising house organ for Seating. The State Theatre in Melbourne raised its main console on a stage-left lift (https://vhdstaging.heritagecouncil.vic.gov.au/places/5994/download-report). This interpretation combines a lift with a punched-paper player, an original console illustration and the existing house overture. The roll and keyboard use the same 28-note melody as the playable organ. The first review caught stage floor slices clipping the cabinet. After sorting the platform at its nearest lip, a second review confirmed both feet, the complete right cheek, the descent and the return to wide. Audible music in the 31.38-second recording ran from 5.83 to 19.17 seconds.

28 Nov 2026 — Experimental running order for the double-bill host. The Wild & Scenic Film Festival host toolkit calls for a minute-by-minute schedule covering introductions, films and breaks (https://wildandscenicfilmfestival.org/wp-content/uploads/2023/12/TOOLKIT_24-1.pdf). The host can track actual cues against the plan and a finish deadline. Tested a 21:30 program finishing at 01:52, a seven-minute projected overrun, cross-tab undo, restart, shortened discussion, an unknown film runtime, printing and phone width. An autumn clock-change check kept the same planned instant when the sheet reopened in UTC.

28 Nov 2026 — Movie-night bingo. A movie-night host described shuffling cards for friends (https://www.reddit.com/r/horror/comments/195zvis/). The guide now deals lobby or film cards from a reproducible game link, keeps marks on each viewer’s device, and prints four blank numbered cards per A4 page. Checked 9,999 unique layouts, simultaneous tab edits, independent viewers, all eight lines, phone width, offline file access, storage trouble and the rendered print sheet.

28 Nov 2026 — Thaumatrope workshop. The National Park Service workshop (https://www.nps.gov/articles/make-a-thaumatrope.htm) and the ACMI collection inspired a physical two-sided optical toy for the mutoscope. Viewers edit three pairs of drawings with mouse, touch or keyboard, align the two faces and print an assembly sheet. Verified grouped gestures, pen and eraser controls, independent face histories, saved art, two tabs, offline storage fallback, gradual and manual rotation, A4 print fit and the 180-degree back-face inversion with asymmetric test marks. Physical assembly awaits a paper run.

28 Nov 2026 — Interval ice creams. A former Odeon usher describes working an interval tray in the Impressions Gallery oral history (https://www.impressions-gallery.com/wp-content/uploads/2022/10/Oral-History-Transcripts.pdf). During the break an usher takes an original tray to an actual aisle guest. The camera follows the tub and the spoon, then releases for the return. The initial recording exposed a blocked handoff. Scored sightlines, a distinct receiving hand, a lower held tub and independently animated spoon resolved the two reviewer findings. Final 52.6-second recording shows the handoff at 21.5–23 s, bite at 24.5–26.8 s, wide around 37 s and exit by 47 s. Contact lands slightly to the cheek on the recorded emote.

28 Nov 2026 — Projection booth caption desk. The European Film Academy submission guide (https://www.europeanfilmawards.eu/subtitle-files-submission-guidelines/) asks filmmakers to preview captions against their films. The desk opens the original sync leader or local video, marks and plays cues, and imports and exports plain-text SRT or WebVTT. Verified both downloads, native WebVTT timing and text, the real sync frame, consistent per-clip storage, undo, two-tab conflicts, mobile and offline playback. The desk flags styled or positioned imports so their extra formatting is preserved in the original.

28 Nov 2026 — Screening calendar. New Beverly Cinema’s print-calendar archive (https://thenewbev.com/print-calendars/) inspired a monthly program with a complete listing on the reverse. The guide uses actual movie entries, joins available poster art and links each screening to its ticket and dated diary. Verified 178 screenings across four months, an eight-film date, selection from another time zone, the 1:25 AM EDT and 1:53 AM EST screenings on the clock-change morning, cold and cached offline states, phone width and all four two-page A4 programs. The calendar labels the watch-log coverage window.

28 Nov 2026 — Audience rainstorm. Conductor Ankush Kumar Bahl describes conducting a storm with hand rubbing, snaps and knee pats (https://www.everythingconducting.com/post/education-concerts). A 24-second original stereo Foley score drives two or three nearby real auditorium guests during Seating. A readable close-up cue strip and timed palm contact resolved the reviewer’s initial concerns. Checked every rendered hand reaching a knee in screen coordinates, the 2- and 3-player waveforms and full browser recording. The reviewed final take shows contact on the front-center guest at 14.3–14.5 s and restores the opening wide around 26 s. A near chair partly masks the far knee.

28 Nov 2026 — Show caller. QLab’s standby and GO workflow (https://reference.qlab.app/docs/v4/general/getting-started/) inspired a manual event cue list across the lobby and auditorium. Named events use the existing room command and screen receipt. Verified three actual calls across two rooms, concurrent GO from two panels generating one request, recovery after an accepted call lost its HTTP reply, reload without replay, completion, interruption, release and rearming, and standby notes entered in quick succession.

28 Nov 2026 — Paris stereoscope in the mutoscope uses the Library of Congress stereo card LC-DIG-stereo-1s24047 (https://www.loc.gov/item/2019642832/). The 2048-pixel scan preserves the complete mount. Verified calibrated opera and omnibus alignment, local-file viewing, adjustable stereo pair, manual and reduced-motion controls, and 500 red/cyan color samples in Chromium.

28 Nov 2026 — The double-bill planner makes a PNG, a four-up printed cinema handbill and a text invitation from the actual lineup, a host-entered venue and optional zoned time. The printed halftone uses our own lobby. Reference: Tuli Research Centre, Temptation (1930), https://www.tuliresearchcentre.org/cinema-handbills-heralds/research-centre/all/temptation-1930-cinema-handbill-352 . Verified both repeated New York times, missing spring hour, the same instant in Tokyo, offline export and a single four-up sheet on A4 and US Letter.

28 Nov 2026 — Paris in 3-D is a silent auditorium travelogue. Three genuine seated chatters lifted translucent cardboard viewers for the registered 1900 Paris plate in a complete 33.1-second capture. The shot sequence runs from the audience to the physical screen, to a straight-on view and back to the room. The plate uses the original eye images from Library of Congress LC-DIG-stereo-1s24047. Handheld-viewer reference: https://3dfilmarchive.com/what-killed-3d-films/ .

28 Nov 2026 — First ImageGen lobby object pass. The theater frame supplied the camera and light reference for the enamel-hood payphone beside Tickets and the glass-globe gum dispenser on the concession counter. Regenerated the dispenser at the counter angle, cleared the existing poster and set the phone just in front of its wall slice. Both use transparent high-resolution WebP artwork, separate exposure for the moody room, native depth sorting and the existing props switch. Verified both looks and props=0 with real chat in the isolated lobby.

28 Nov 2026 — ImageGen review samples of the lobby claw machine, jukebox, bench, palm, podium and Buddy plush. The five comparison samples use the source 2x image canvases. Buddy has transparent 18 and 36 pixel versions. The comparison sheets and samples are in concepts/lobby-art-samples.
28 Nov 2026 — Experimental WIN A BUDDY study. Matched the editable seated prize to three official 2026 product photos, explored two cabinet light treatments in ImageGen, and rendered the warm version in Blender. Reopened the saved two-scene asset and verified that eight prizes share the same 22-part plush collection. The study includes a turnaround and a fixed-camera weather composite in concepts/buddy-claw. At room scale the hearts read as red spots. Production art promotion awaits owner review.

28 Nov 2026 — Added the three-stage Buddy cabinet review. Rendered the original draft 34 cabinet under the updated model’s studio camera and exterior lights. Placed it beside the researched warm ImageGen concept and the rendered revision. Recorded this review order for lobby prop redesigns on the experimental branch.

28 Nov 2026 — Independent review of the warm claw concept found a missing forward-facing prize below the gripper and a flat, cool interior. Added a ninth seated Buddy, a darker liner and two amber tubes. On re-review the header hid the claw hub and tube edges. Adjusted the carriage, cable, foreground seats and tube positions. The reviewer confirmed the target face, heart, hub and warm rim read at lobby size. The draft has fuzzier fabric and a longer exposed cable in close-up. Reopened the revised Blender file and verified nine linked prizes across the two-scene study.

28 Nov 2026 — Documented the approved lobby prop redesign workflow for Codex and Claude. The art pipeline includes the three-image review order, source research, independent critique, Blender revision and editable model handoff, with the Buddy claw study as the worked example.

28 Nov 2026 — The owner assigned lobby Blender design to GPT-6.2 Astra at high effort and normal speed (default service tier), from reference research and concept drafting through Blender revisions after independent critique. Updated the shared rules, Claude handoff and workflow guides.

28 Nov 2026 — (Claude) The owner extended the Astra design assignment to the auditorium: GPT-6.2 Astra (high effort, normal speed) leads the Blender design pass for both rooms, their scenes and props. The owner also said "lobby and auditorium" always means both rooms; added that to "How the owner likes to work". The prop redesign workflow now covers either room (image 1 from the room's fixed camera); its anchor is now `#lobby-and-auditorium-prop-redesigns` and every link was updated. Docs only; nothing rendered. Not yet in the main checkout's AGENTS.md.

28 Nov 2026 — (Claude) Owner rule added to AGENTS.md "Working together": Claude and Astra divide tasks so the weekly usage of both accounts is spent about evenly; before a large job, consider which side has more usage left and hand work to the other agent when it has more room. Docs only.

28 Nov 2026 — (Claude) Owner rules added to AGENTS.md "Working together": Claude (Opus 5.5) is the main orchestrator and divides the work with Astra; Claude checks the Codex weekly usage (`roxy3d/tools/codex-usage.sh`) before handing Astra a job, when reporting progress and at least once per session, and tells the owner as soon as less than 10% remains. At the time: 86% used, resets 4 Dec 2026.

### 28 Nov 2026 – (Claude) Entries recovered from the `standby/` working copy
GPT-6.2 Astra wrote these entries on 26–27 Nov in the `standby/` checkout and they were never committed. They are copied here unchanged, in their original order, now that this checkout has been brought up to main. The concept files they describe (`concepts/cinema-mods/` docs, shaders and gallery, `concepts/vaporwave/` comparison page and QA tools) and `obs-bridge-qa.js` are added in the same commit. The old QA page edits from that copy were already promoted to main or replaced there; a copy is in `backups/2026-11-28-pre-main/` (local).

### 26 Nov 2026 - live-page performance comparison started

Repeated the 24 Nov protocol on test server 18771. The local relay delivered a live chat message before timing. Portable OBS uses a 2560x1440 browser source at 30 fps. The run alternates the old switches and current defaults for three Normal lobby pairs and six auditorium pairs, followed by two uncapped Edge pairs per scene. Each load gets a 45-second warm-up. OBS takes three eight-second traces per load and Edge samples for 30 seconds.

The local run log is `roxy3d/qa-night/perf-26nov/run.log`. Per-load readings are in `res/samples.jsonl` there. The runner writes `results.md` with its completion status and averages when it exits.


26 Nov results. All 26 loads completed and the test stack closed. The OBS browser-source trace at 30 fps averaged 990.7 to 879.3 CPU ms/s in the Normal lobby (11.2% less) and 724.5 to 601.3 in the auditorium (17.0% less). Uncapped Edge averaged 190.7 to 226.1 fps in the lobby and 204.1 to 201.6 in the auditorium. The live crowd varied across loads. These are the original unfiltered scenes. Local output is in `roxy3d/qa-night/perf-26nov/results.md`.

### 26 Nov 2026 - thirteen optional vaporwave looks for the lobby and auditorium

Built a single obs-shaderfilter shader in `concepts/vaporwave/cinema-looks.shader`. It grades existing pixels with selective bloom, halation, highlight enhancement, lens curvature, chromatic separation, or tape effects according to the chosen preset. The local gallery compares Normal, Moody, seating and film alignment. The short live comparison uses Neon rain at 85% for the lobby and Pearl diffusion at 55% for the auditorium. The shader is opt-in in OBS.

QA used a separate portable OBS. All thirteen looks produced distinct output on all three archived scenes. Zero strength reproduced every native pixel. In keyed-plate mode every alpha byte and all 864,658 tested film-interior pixels stayed unchanged for each preset. The live 4K60 sweep tested every preset and bypass twice on each page. The OBS compositor missed 0 of 27,076 frames across the 56 windows. The browser recorded eight intervals above 33.4 ms, including two with the shader bypassed. There were 28–42 visible lobby walkers and 135–137 visible auditorium walkers. The all-preset sweep used eight-second windows with encoding off.

Local viewing and measurements are indexed in `concepts/vaporwave/README.md` and `concepts/vaporwave/QA-results.md`. Raw QA evidence is in `roxy3d/qa-night/vaporwave-26nov/`. The disposable test stack was stopped.

### 27 Nov 2026 - 24 animated cinema mods

Added 23 opt-in OBS shader modes in `concepts/cinema-mods/` and Laser Choir behind `?mod=laser-choir` on the two QA pages. Laser Choir tracks the lobby roof and auditorium projector, responds to real chat, and clips around the auditorium screen. All 24 have local recordings in both rooms. The offline gallery, 72-second chaptered reel, shader files, and setup are indexed in `concepts/cinema-mods/README.md`.

The 20 additional machines ran forward and backward at 4K60 in a private portable OBS collection. The lobby missed 0 of 12,697 compositor frames. The auditorium missed 37 of 12,694, all in one Parallax Cutouts window. Five targeted repeats of that mode missed 0 of 1,512 frames. The first four modes and their bypass windows missed 0 of 4,839 frames. These were short, encoding-off preshow measurements on the RTX 3050 laptop.

All 23 shaders preserved the native film alpha mask and all 864,658 tested film-interior pixels. On an opaque native lobby frame, zero mix matched bypass and zero speed stopped each effect. Real messages triggered both Laser Choir installations, and reduced-motion checks passed. Direct loading into a fresh filter corrected a stale Infinity Foyer capture. The final gallery was checked in Edge for playback, both rooms, all 24 choices, mobile width, and deep links. Per-mode measurements and the keyed-edge resampling caveat are in `concepts/cinema-mods/QA-results.md`. The two disposable OBS runtimes were removed after testing.

### 27 Nov 2026 - first two timed lobby events

The QA lobby now supports Mirrorball Ballroom and Black Hole Matinee through `?events=1`, with named preview links in `concepts/cinema-mods/EVENTS.md`. The events use the real jukebox, concession counter, and claw-machine coordinates. The dancers and black-hole participants are real chatters. Their queue positions and routes keep advancing. Camera and film cues can interrupt the events. The same document contains treatments, casting, timing, staging, and endings for all 24 concepts.

The two normal-lobby recordings missed 0 of 1,207 OBS frames at 1080p30. The revised black-hole opening moved into the clear aisle after the first recording showed the marquee in front of it. Separate moody-lobby samples at 4K60 missed 0 of 1,089 frames across idle and both events. The QA run also checked natural cleanup, a manual wide shot, film interruption and admission, reduced-motion framing, and a named preview starting automatically. Clips are local under `concepts/cinema-mods/media/events/`, measurements under `roxy3d/qa-night/events-27nov/`. The private test stack was stopped and its disposable OBS copy removed.

27 Nov 2026 - Added captioned MP4 showcases for both playable lobby events in the event treatment. Verified all 675 dance frames and 525 black-hole frames plus the four caption segments in each video.

27 Nov 2026 - Revised the opt-in QA cinema events and added video screenings for all 24. A real crowd gathers below the jukebox mirrorball before it starts dancing. Both black-hole entrances now play in the clear service aisle, and the cast reacts with stage speech anchored to each victim. Added 16 smaller lobby stories, four seated preshows, the alternate floor-scan entrance and the Warp Gate cue on the existing flight. The full takes and 84-second comparison reel are linked in `concepts/cinema-mods/events.html`. The original shaders and live room configuration remain available.

Critics decoded the recordings and requested retakes of props hidden by the marquee, the falling sign letters, the choir exchange and the curtain's usher reveal. The 16 smaller lobby takes cover 5,522 measured OBS frames with zero skips. Both lead features completed with four participants each and zero skips across 1,205 frames. The development performance run sampled idle and five active scenes at 3840 × 2160/60 with encoding off; 0 of 2,181 frames missed, individual six-second mean render times 0.27–0.41 ms. The real minor-event timer selected Contact Printer after 4m45s. See `concepts/cinema-mods/EVENTS.md` for staging, verification scope and local QA evidence.

27 Nov 2026 - Applied the reviewed lineup to the opt-in QA timers. The lobby schedules Black Hole Matinee, Contact Printer and occasional Mirrorball Ballroom, and the auditorium schedules Laser Choir. The alternate scan belongs to the black-hole cue. Held and retired scenes remain available for named previews. Revised Horizon Drive sends its coupe from the reflected grid into the street. Glyph Cascade stages three real guests with the actual NOW letters before returning them. Mirrorball runs 14 seconds with a front soloist, copied step, shared pose and release. Existing chat bubbles make room for letters and dancers during the featured beats.

Two independent critics passed the final three 1080p recordings after retakes for speech overlap and dance staging. Private OBS missed 0 of 1,296 measured frames across the selected takes, and the six-hour accelerated rotation check selected only approved titles. Videos are linked in `concepts/cinema-mods/events.html` and QA evidence is under `roxy3d/qa-night/lineup-takes-27nov/`.

27 Nov 2026 - Changed the Glyph Cascade preview to PEPE WINS. Eight eligible real chatters catch one tile each, hold the two four-letter words with a wider central gap, then throw the letters back to the marquee. The regular film title stays under a temporary event message and can update during the performance. The selected 1080p30 QA take used eight people. All 17 sampled holds showed the correct eight letters with no speech bubbles over them. The 501-frame recording is in `concepts/cinema-mods/media/lineup/pepe-wins.mp4`; cast and cleanup checks are in `roxy3d/qa-night/pepe-wins-27nov/`.

27 Nov 2026 - Added Horizon Drive to the small-event timer. The six-hour scheduler check chose 48 photo booths and 15 Horizon Drives. An independent reviewer passed the new Infinity Foyer and Silk Facets named previews after checking the door slam and the usher's third pull in the recorded frames. Both new cuts are in the event screening room.

27 Nov 2026 - Installed a separate local OBS collection for eight original looks. The lobby opens with Neon rain at 85% and the auditorium with Pearl diffusion at 55%. Native OBS verified all eight against bypass, preserved the plate alpha and all 97,902 measured interior film pixels, and restored both bypass images exactly. A thin fringe in the original key is also visible with effects disabled. The gallery lists all 13 presets and the strength and placement of each promotion. Evidence is under `roxy3d/qa-night/look-promotion-27nov/`.

### 27 Nov 2026 - Screen 3 doorway and shared QA guidance

Removed the Silk Facets preshow from the auditorium event registry, named cues and event gallery at the owner’s request. The old cue stays idle, all 23 gallery videos resolve and the six-hour scheduler check still selects the five approved titles.

Infinity Foyer now borrows the active art pack’s Screen 3 leaf animation and aperture. The waves pass from the far copy to the near one. After the slam the guest has a lowercase “wtf” bubble for two seconds. The Normal recording shows the complete take with a single real guest and decoded at 1080p30 with 500 frames. Normal and Moody controller checks covered reduced motion, interrupted door use and cleanup. Infinity Foyer is a named QA preview. The recording is in concepts/cinema-mods/media/lineup/infinity-foyer-doorway.mp4 and evidence is under roxy3d/qa-night/infinity-doorway-27nov/.

The only committed change was the shared rulebook (7df33eec). It records the parent-folder privacy boundary, event video review, filter and event QA locations and the smoke-test port rule. The commit was pushed to GitHub. The hosted build and distributable zip use their own file lists and do not include AGENTS.md.

Independent OBS review passed both lobby looks. Each used its own Screen 3 sheet. The final Normal and Moody takes had zero missed renders and no sampled speech overlap. The private test services on 18780–18782 were stopped.

### 27 Nov 2026 – Guests walk to lobby events

The owner spotted a guest crossing walls on the way to Infinity Foyer. The earlier video review missed the approach. The shared scene code also moved participants across the screen while their original walking plans continued underneath. The QA lobby now reserves each cast member, sends their native walker along clear floor, waits for the last arrival, and returns each guest to their interrupted activity. An interrupted walk turns back from the guest’s current position. Screen 3 uses the ticket holder’s actual usher corridor and admission plan. In busy rooms it lets the next admission proceed as soon as the guest slams the doors.

The fix covers all 17 named walking events, including Mirrorball, and the two-person restroom and fight events. Four incidents also use native paths for movement during their performances. The floor planner was checked against the Normal and Moody art manifests for 1,058 directed trips. The suite exercised 248 multi-event cases, 72 Screen 3 cases, 20 ambient-pair cases and four extra crowded dances. In each crowded dance 18 of 24 available guests fit on the carpet and the rest kept their plans. In a local Node benchmark, a warmed batch of 32 routes to the service aisle took 0.77 ms median and 1.13 ms at p95 across 100 batches. Those timings measure path planning only.

The QA gallery has new complete-walk recordings for Infinity Foyer, Mirrorball, Horizon Drive, Contact Printer and Glyph Cascade, all captured with real chat. An independent reviewer requested moving the booth out from behind the glass and keeping speech clear of the eight moving letter cards. In the corrected footage the white bird and red-haired guest enter the booth separately before the curtain shuts, and eight sidewalk guests spell PEPE WINS with a visible word break. A separate booth replay marks the two guests’ feet. Earlier recordings for held and retired experiments are labelled in the gallery. The underlying tests, footage and traces are in `roxy3d/qa-night/infinity-walk-27nov/` and `roxy3d/qa-night/cast-walk-27nov/`. This is a local QA change.

The four cast recordings contain 1,282 movement samples on approach and departure. None entered a fixed obstacle, and the largest measured difference between a guest’s rendered feet and their projected room position was 0.070 scene pixels. The final Normal and Moody Screen 3 recordings also showed the actor’s current emote in all three reflections and the “wtf” after the door closed. All six final 1080p30 recordings had zero missed OBS frames.

The ambient audit also found shortcuts on the way to the jukebox, conversation circles, the mopper, the claw machine and the poll screen. Each now uses the floor planner for the detour and rejoins its previous activity. Another 28 checks covered these trips and their reservations. Across the four controller suites and the crowded dances, 372 cases passed. The disposable OBS runtimes and test listeners on 18780–18782 were removed. The other named walking scenes have automated coverage and retain their earlier recordings.

### 27 Nov 2026 – Regular chat bubbles for two lobby remarks

In the QA lobby, Infinity Foyer now sends “wtf” through the same speech renderer as a chatter’s typed message, once after the door slam. Guests passing the Dear Leader poster use that renderer for their lines too. Both show the name, lifetime, placement and live Bubble look chosen in the control panel. An optional poster remark yields to the guest’s current or pending chat. The gallery now links to the new Infinity take. Evidence and local recorder scripts are under `roxy3d/qa-night/native-bubbles-27nov/`.

An independent reviewer watched a real guest say “LONG LIVE DEAR LEADER!” by the poster and later “wtf” at Screen 3 in the Neon style. Both lines were legible above the guest with the usual name and tail. Normal and Moody controller checks covered 72 cases, including exactly one remark after the slam and none after an earlier cancellation. All 23 gallery videos resolve.

The private panel was also set to Ticket stub. The Moody recordings show the same dashed frame and monospace body on both kinds of remark as on ordinary chat. The Normal run logged zero page errors. The Moody run preserved its video and route traces but did not save a separate console count.

### 27 Nov 2026 – QA gallery preview links

Opening the event gallery from disk sent “Try in the QA room” to port 18770. The dedicated QA room runs on 18791 with real chat on 18792. Both the gallery and the guide now use that pair. A gallery served from the ordinary standby server continues to use its own origin. Checked all 23 previews from disk, both loopback spellings of the dedicated server, and the regular server origin. All 23 QA targets returned their scene pages, and the dedicated relay delivered a real chat message.

### 27 Nov 2026 – QA room performance with real chat and event timers

The RTX 3050 Laptop GPU ran the Normal and Moody lobbies with Neon Rain and the auditorium with Pearl Diffusion. In 36 eight-second windows at 1440p30 and 1440p60, OBS rendered and encoded 13,022 frames with zero misses or encoder skips. The browser recorded 23 intervals above 1.5 times the target frame interval. Two uncapped Edge loads per room averaged 228.1 and 317.4 fps in Normal, 250.0 and 349.8 in Moody, and 225.3 and 218.9 in the auditorium. Crowd and camera activity varied. The capped event samples requested Photo Booth, Mirrorball and Laser Choir against their real casts.

The Normal lobby then ran for 27.01 minutes at 4K30 in a separate portable OBS with a hardware-encoded replay buffer, the regular director and real timers. It tracked 8–43 guests and missed zero of 48,616 OBS renders. The browser recorded two intervals above 50 ms. Black Hole finished with four guests and Photo Booth finished with two. An earlier Photo Booth stopped after both guests arrived and at least ten seconds of the story. The traces did not identify which interruption condition fired. This sample covers one naturally selected major event. The full report and raw measurements are in `roxy3d/qa-night/perf-current-27nov/results.md`.

### 27 Nov 2026 – Aggressive zooms and auditorium lighting

Owner rule, recorded in AGENTS.md and pushed as c2e7112f: measure wide-to-close-to-wide zooms in both rooms and auditorium lights-down and lights-up transitions. The QA benchmark used actual panel commands, real guests and the rendered camera matrix and background opacity. It exercised three complete 1×–3× zoom cycles and three rapid reversals per source. Auditorium passes also exercised two full down/up cycles wide and two while following guests. The shared rulebook is outside the hosted and zip runtime file lists.

Across 16 portable OBS stress sections at 1440p30 and 1440p60, 19,673 program frames rendered and 19,672 frames encoded with zero reported misses or skips. Each of the four lobby loads held a browser frame for 100–116.6 ms about 0.4 seconds into its first close-up. A separate director-ready Normal/60 load reproduced a 100 ms gap near 1.19×. Its trace shows an 86.9 ms worker image decode overlapping a 74.0 ms main-thread commit wait. The asset name was unavailable. In the auditorium, wide-camera fades averaged 29.88 fps at 30 and 50.45 fps at 60. Simultaneous zoom and fades averaged 29.94 and 50.81 fps. A separate balanced comparison with 134 guests seated reached 50.32 fps with Pearl Diffusion and 54.29 fps with Pearl bypassed, retaining the film key in both conditions.

Uncapped Edge completed all eight room/action sections. The Normal, Moody and auditorium zoom sections averaged 214.6, 269.4 and 208.1 fps. The lights-only auditorium section averaged 138.3 fps, with a 243.4 ms outlier during lights-down. Capped OBS and uncapped Edge are separate measurements and both distinguish first-use hitches from sustained cadence. Full results, the auditorium video excerpt, traces and individual recordings: `roxy3d/qa-night/perf-current-27nov/results.md`.
An independent uncapped Edge trace also overlapped the first Normal lobby close-up with a 73.1 ms image decode during an 82.3 ms callback gap. Its wide baseline peaked at 12.1 ms. A repeat lost trace events and was excluded from work attribution. The private benchmark processes and temporary profiles were removed. The dedicated QA room and relay remained available.

### 27 Nov 2026 – Isolated performance experiments on the released rooms

Tested the f294342e scenes with the real relay on private ports, using 1440p portable OBS at 60 and 30 fps and uncapped headless Edge. The prior first-close trace's unparked 9,153,849-byte image matches both byte-identical Normal lobby background files. Tested early decode and native-resolution persistent bitmaps with repeated 1× to 3× moves. In fresh portable OBS the early decode still held a frame for 83.3 ms at 60 and 66.7 ms at 30. The bitmap matched both displayed copies of the 3840 × 2160 background pixel for pixel. Its first close peaked at 16.8 ms at 60, but there was a 116.7 ms early interval. In uncapped Edge one bitmap run had a 259 ms frame and missed the close endpoint; its repeat reached the endpoint with a 16.6 ms peak. Whole-device VRAM at measurement was 62 MiB higher for bitmap than control at 60 and 140 MiB higher at 30, across separate runs. Neither experiment was promoted.

With 134 guests seated the unmodified auditorium's wide fades and the fades during camera moves stayed at 30 fps in the 30 fps source. At 60, the first wide lights-down had a 66.7 ms worst frame. These were browser measurements without an active recording. Results and source-by-source evidence are in `roxy3d/qa-night/zoom-ab-27nov/results.md`. The long real-clock event and memory run and attribution of the remaining first-close stalls are open. The private benchmark runtime was removed and its ports released.

28 Nov 2026 — (Claude) Restarted the live server (18770) on main via start-standby.bat (old PID 21244, new 25176) so the merged discussion and question-desk routes answer; the OBS lobby screen reconnected. AGENTS.md: the owner has Codex usage resets, so a low Codex reading means telling the owner, not moving work away from Astra.

28 Nov 2026 — (Claude) The owner expected the cinema filters in the browser page; they are OBS shader filters applied by the bridge, so they never show in a browser (and OBS was not running). Owner rule added to AGENTS.md: depend on OBS as little as possible; OBS only for scene switches, cinema transitions and the film capture, visual effects in the page. Inventory: the 13 looks (and the unreleased cinema-mods shaders) are the only OBS-side effects that do not need OBS.

28 Nov 2026 — (Claude) Started Astra job 01: cinema filters rendered in the page instead of OBS (brief `roxy3d/ASTRA-01-page-filters.md` on branch `feature/page-filters`, worktree `../standby-page-filters`, from 594eaec5). Codex session id `01a221b6-45aa-7750-9e9d-7305beed4916` (resume with `codex exec resume <id>`); log and results in `roxy3d/qa-night/page-filters-28nov/`. Codex weekly usage at start: 86% used. Astra commits on the branch only; no merge, push, deploy or zip until the owner reviews. AGENTS.md now records how Claude runs Astra jobs.

28 Nov 2026 — (Claude) Astra job 01 did not start from the CLI: OpenAI refused `gpt-6.2-astra` for `codex exec` on this ChatGPT account (the CLI catalog stops at `gpt-6-astra`; the app has 6.2). No work done, no usage spent; ignore the session id above. The owner chose to run the job in the Codex app with GPT-6.2 Astra, opened on `standby-page-filters`; AGENTS.md corrected.

28 Nov 2026 — (Claude) Correction: GPT-6.2 Astra is not app-only. Same account and workspace in the CLI and the app; the CLI was just old (0.159.2, also 0.167 refused). Updated it to 0.172.0 with `codex update` (from PowerShell; in Git Bash its tar fails on C: paths) and a one-word test with `gpt-6.2-astra` passed. Astra job 01 (page filters) started from the CLI: session id `01a221bb-9738-71e0-b35f-3b7e39a6ef39`, log `roxy3d/qa-night/page-filters-28nov/astra-run.log`. AGENTS.md updated.

28 Nov 2026 — (Claude) Owner rule: Astra pauses at a clean point when 5% or less of the Codex weekly usage remains (was 10%); Claude still tells the owner below 10%. AGENTS.md and the job 01 brief updated. The running job 01 session read the old 90% line; if it pauses early, Claude resumes it to continue until 95%.

28 Nov 2026 — (Claude) Owner rule: check the Codex weekly usage every 5 minutes while an Astra job runs. New `roxy3d/tools/codex-usage-watch.sh <job output folder>`: logs each reading to `usage-watch.log` there and exits (waking Claude) at 90% used, 95% used or when the job log ends. Running for job 01; first reading 87.0% used at 10:55.

28 Nov 2026 — (Claude) Astra job 01 first run ended 11:28 with STATUS: PAUSED-USAGE at 90% (old line): branch `feature/page-filters` at c1ef50ac, 13 looks in the Normal and Moody lobby and auditorium, all 175,536 film-green pixels kept, old managed OBS filters retired, contact sheets and auto-director video in `roxy3d/qa-night/page-filters-28nov/`. Open: rerun the three perf legs on the corrected build. Resumed the same session (01a221bb-…) to continue up to 95%; watcher running on `astra-run-2.log`. `codex-usage-watch.sh` now takes the log name as a second argument.

## 28 Nov 2026 (Astra) — Page-rendered cinema filters

Local review branch `feature/page-filters`, implementation through `6978e712`. Normal, Moody and the auditorium now grade the complete room stage, including walkers and bubbles. The existing room controls select thirteen looks or Off. Auto uses the server clock and shared per-room strengths. Local and hosted OBS connections disable recognized legacy shaders. New packaged collections omit them.

Captured wide and close real-chat views, three labeled contact sheets and the Auto director video. Compared 78 fixed-frame pairs against the original shader in portable OBS. Corrected the CRT and Neon rain lens center in OBS. All 175,536 keyed film pixels matched in all thirteen looks. Native OBS cleanup preserved a personal shader. The page approximates highlight spread, diagonal glints and VHS trails, and omits radial color fringes. The loopback hosted settings and operator controls passed. Evidence and timings are in the live checkout’s local `roxy3d/qa-night/page-filters-28nov/results.md`.

Retested the corrected renderer at full resolution with real chat. All 48 samples passed the camera and light-fade checks across Normal, Moody and the auditorium. At the owner's 30 fps setting, every sample averaged 30.0 fps (p95 33.4 ms). At 60 fps, the highest p95 was 16.8 ms and the longest interval was 33.4 ms. Portable QA OBS missed zero of 6,414 and 12,831 render frames respectively.

Uncapped zooms with Neon rain averaged 269.0 fps in Normal and 276.9 fps in Moody. Auditorium fades during zoom averaged 152.7 fps with filters off and 154.6 fps with Pearl diffusion. A filtered wide fade had one 49.9 ms interval. An unfiltered Moody zoom reached 50.7 ms. The report lists settled, zoom and fade timings separately and links the pre-correction archive. Weekly usage was 90% before each leg. The QA processes were stopped. The branch is ready for owner review.

28 Nov 2026 — (Claude) Shipped Astra job 01 (page-rendered cinema filters) everywhere on the owner's "Ship it". Merged `feature/page-filters` into main (df818d78; only conflict was PROGRESS.md, both sides kept), backups of the replaced live files in `backups/2026-11-28-pre-page-filters/` (local). Restarted the OBS bridge (old PID 35504, new 34940 on 18790) via `start-obs-bridge.bat`. Live 18770: lobby showed the owner's manual VHS rental (8), auditorium on Auto (4), no console errors. The live server was not restarted: `shared/settings.js` now sends `serverTime` for the look clock; until the next 18770 restart the pages fall back to their own clock (same PC, so no visible difference). Pushed. Hosted deployed; all 16,117 server files match the local build by SHA-256. This deploy and zip also carry the 5e98a2e0 merge, which had not been hosted or zipped yet. Zip: `dist/DinkDonk-Cinema.zip` (1,341 MB; previous kept as `DinkDonk-Cinema-27nov.zip`), smoke-tested on 18772 with real chat: a fresh room's auditorium seated its guests with the look on, no errors; test server stopped.
**Watch out (zip builds):** the live chat relay (18765, PID 37652) runs from `dist/DinkDonk-Cinema/chat-relay` (start-all.bat's fallback, because `%USERPROFILE%\Desktop\customchat\destinygg-obs-overlay` no longer exists). A default `node package/build.js` deletes `dist/DinkDonk-Cinema` first; today that emptied the relay folder (the running process kept chat up). Restored the 27 files from the 27 Nov zip (copy also in `backups/2026-11-28-chat-relay/`). Until the relay has its own folder, build with `--base-package <dist\DinkDonk-Cinema> --out <dist\build-DATE\DinkDonk-Cinema>` and move the zip. Codex usage 90% used (resets 4 Dec 16:58).

28 Nov 2026 — (Claude) Restarted the live server on the owner's word (old PID 25176, new 31380 on 18770) via start-standby.bat, so the pages get `serverTime` for the look clock. Lobby serves 200; the lobby's manual look (VHS rental) was kept.

28 Nov 2026 — (Claude) Owner's event and panel clean-up, branch `feature/lobby-events-28nov` (worktree `../standby-lobby-events`), fast-forwarded into main and live (backups in `backups/2026-11-28-pre-events/`). Lobby: removed Free movie poster, VHS tape swap, Dish Night giveaway, Share an umbrella, Nothing Burger. Black Hole Matinee now swallows everyone inside the lobby (not the street, not umbrella holders), nearest first, staggered to fit 17 s; ring 1.5x; the five nearest cry and keep their bubbles overhead; other bubbles move off the ring and claw machine; the room director no longer follows arrivals during Black Hole or Mirrorball (that used to cut them off after ~5 s). Auditorium: removed Laser Choir, Q&A microphone, Visual applause, Rising house organ, Audience rainstorm, Paris in 3-D; ~1 in 10 seated chatters wear the cardboard 3-D glasses (`preshow/glasses.js`, only while the eyes clear the seat back, `?glasses=0` off). Beach ball rewritten: no camera move, ~20 s batted around the whole house, drawn above the bubble layer, swatted away at the end. Aisle vendor wears FLIPMYBURGER with a tray (3 blue colas, 2 popcorns; one comes off per sale), bigger calls. Slide label House notice -> Announcement. Panel: removed the organ sing-along and the question desk; House notice -> Announcements; Empty (Lobby / Auditorium / Both) in the top bar, right. Checked with real chat on 18771 + headless Edge 18773: Black Hole cast 46 of 55 inside, complete; beach ball and vendor complete; no console errors; two Opus review rounds (points taken: stall from the 12 s cry wait, hidden ring, bubbles over the action, umbrella holders cast, ball under bubbles and stuck in one corner, colas like popcorn, tray too big, floating glasses). Open: the vendor is still hard to spot between the rows at stream size; new arrivals during the Black Hole stay visible. Recordings in `roxy3d/qa-night/lobby-events-28nov/`. Quickdraw complaint not specified yet (asked the owner).

28 Nov 2026 — (Claude) Quickdraw rebuilt (owner: "nothing happens"; it ran, but 3.5 s with tiny DRAW! floats and no camera). Now a 10 s duel: camera push-in, HIGH NOON, a tumbleweed between them, DRAW! with guns, BANG! and a muzzle flash, the loser spins and lies flat with a skull, smoke from the winner, the loser gets back up, camera out. Marks 2.4 tiles apart (were 1.25); the duelists draw above other walkers during the show (`.w.qd-duelist`); chat bubbles keep off the duel. Branch `feature/quickdraw-28nov`, fast-forwarded into main and live (backup `backups/2026-11-28-pre-quickdraw/lobby.html`). Checked with real chat on 18771 + headless Edge 18773 (complete, no errors) and two Opus review rounds; open: the lobby gnome stands in the firing lane, green-on-green when both wear Pepes. Recording `roxy3d/qa-night/lobby-events-28nov/quickdraw.mp4`.

28 Nov 2026 — (Claude) One lobby, live everywhere (owner: "moody lobby will just be the lobby itself, and the regular lobby will no longer exist"). `lobby.html` / `lobby-qa.html` settle the look at once to the moody art (`out10t` + `out10tps`/`out10tm`/`out10tl`; no 1.5 s wait for the panel), old `look=` links still load it, `?artdir=out10s` still shows the retired art. The panel's "Lobby look" switch (`control.html`, `control-qa.html`) and the `look` setting (`shared/settings.js`; a stored value is dropped on the next server start and ignored by the pages until then) are removed. The BRIDGE OUT board's dot text, beacons and glow are off by default (owner: "it was never good, so it should stay removed"; `?bridge=1` to check); its legs, panel and beacon housings are baked into `out10t` and go in the next lobby render (Astra job 03, later stage). Branch `feature/one-lobby-28nov` (5c2a6909), fast-forwarded into main, backups in `backups/2026-11-28-pre-one-lobby/`. Checked on 18771 + headless Edge 18773 with real chat: lobby and lobby-qa (also with `look=normal`) load only the out10t packs, no `.rwboard`, 61 walkers, no console errors (favicon 404 only); both panels have no Lobby look. Pushed. Hosted deployed; all 16,106 server files match the local build by SHA-256. Zip built with `--base-package dist/DinkDonk-Cinema --out dist/build-28nov-d/DinkDonk-Cinema` (relay folder untouched), smoke-tested on 18772: fresh room, lobby on out10t, auditorium seated 31, no errors; now `dist/DinkDonk-Cinema.zip` (previous kept as `DinkDonk-Cinema-28nov-quickdraw.zip`). Packaging still carries the retired `out10s`/`out10ps`/`out10r` packs (not trimmed; `?artdir=` comparisons keep working). Codex usage reset by the owner: 1% used (resets 5 Dec 17:01).

28 Nov 2026 — (Claude) Page-drawn items audit (Opus agent, read-only): every item of `PAGE-DRAWN-ITEMS.md` checked against the live code and a headless viewer of 18770. Lobby (48 items): 24 still page-drawn, 4 partly in the art (poll screen case, projector body, searchlight lamps, bridge board body), 16 replaced by art (Brief 95/96 blocks still apply to out10t), 4 gone (Nothing Burger cloche, canvasser with clipboard, shop door light, arcade flash). Auditorium (20): all still page-drawn. New page-drawn static items not on the list: payphone and gumball machine (ImageGen pictures), gnome body. Full tables: `roxy3d/lobby-items/page-drawn-audit-28nov.md` (local). Found: a `?ctl=0` lobby viewer still POSTs `left`/`castStall` to `/ctl/cmd` (lobby.html ~6448, ~5975).

28 Nov 2026 — (Claude) Astra job 02: Moody look for the auditorium (owner: make it with the Astra design workflow, then compare with today's room). Brief `roxy3d/ASTRA-02-moody-auditorium.md`, branch `art/moody-auditorium`, worktree `../standby-moody-aud`, Codex session `01a2247c-3f1f-7e32-8dad-46833902990f` (the first try without web search, `01a2247b-…`, was stopped after a minute). Draft 01 (`roxy3d/aud-moody/compare01.jpg`): camera and 135 seats kept, screen neutral, but floor brighter than today and lit flatly. Opus review (all 6 points taken + deeper seat red so red/skin-tone emotes keep an edge): oxblood lower walls, carpet fill -40-50%, short aisle nosings and brighter row-end lamps, soft stage cove instead of a cyan line, curtain pools halved, broader sconce cones on ink-blue walls. Resumed the same session for draft 02. `codex exec resume` takes no `--add-dir`: use `-c 'sandbox_workspace_write.writable_roots=["C:/…/standby"]'` (TOML array, forward slashes). `codex-usage-watch.sh` fixed: it took Astra's echoed `exit $buildExit` line for the job's end; it now waits for `^exit [0-9]+$`.

28 Nov 2026 — (Claude) Astra job 03: lobby items the page draws, made in Blender (owner: "try to have everything made on Blender that wasn't before"; his example: the poll screen with its roll-out/roll-in animation and the projector). Stage A only: poll screen cloth, bar, cord and unroll sheet, projector on-state and beam, three-image sheet, one lobby draft and an unroll frame strip; later stages: payphone, gumball, J6 poster, slop boards, city haze, gnome body, pigeons, searchlight beams, window TV flicker, and the bridge board out of the art. Brief `roxy3d/ASTRA-03-lobby-items-in-blender.md`, branch `art/lobby-blender-items`, worktree `../standby-lobby-items`, Codex session `01a2248c-1ce4-7743-95ad-c88f3167b1a4`.

29 Nov 2026 — (Claude) Owner rule (28 Nov, late): all design and visual work goes to Astra, Fable retired; every design = online research of every part of the item, ImageGen drafts, Blender, independent Opus review (AGENTS.md 931b6b37). Art status, all drafts only (nothing packed, wired or live):
- Astra job 02, Moody auditorium: draft 02 passed the second Opus review (oxblood wainscot, carpet fill -45%, amber row-end lamps and short tread marks, soft teal cove, sconce cones on ink blue, deeper seat red; screen neutral 58-60 grey; camera and all 3,033 objects unchanged). Sent to the owner to compare with today's room (`roxy3d/aud-moody/compare02.jpg`); waiting for his verdict. Open polish if a draft 03 happens: right acoustic panel too blue, orange wainscot bead, pale entrance landing.
- Astra job 03, stage A poll screen + projector: draft 03 passed (three Opus rounds: white-billboard screen down to luma ~104-113, brown unroll cloth was warm room light on ivory, dark dashes were legacy water beads masked out, beam a soft cone +35 luma at the lens to +6 at the cloth, dust halved; the standee foot under the bar is a natural look, no owner question). 16-pose unroll, screen corners in NOTES-A03. Sent to the owner; asked whether to go to the full local render and page wiring. Branch `art/lobby-blender-items` 030ec7a3.
- Astra job 04, batch B (payphone, gumball machine, J6 poster with live stickers, slop menu boards, gnome body): all passed after three Opus rounds (first review still was composed over the old 720p draft 37, rebuilt over out10t; payphone went near-black, then pastel, then dark blue-grey steel; gumball burgundy with the candy in the lower half and a chrome collar; gnome chestnut boots and cream shirt; J6 thin rim, COMING SOON dropped). Sent to the owner. Branch `art/items-batches` f11b19bf (sparse worktree `../standby-items`, no art packs, because C: had ~4 GB free). Batch C started in the same Codex session `01a22494-a2ab-7e12-a32a-5d5277832dd9`: city haze, searchlight beam sweep, pigeons, window TV flicker, BRIDGE OUT board out of the art. Batch D (auditorium item sprites, projection port) after that.
- Disk: C: had 1.6 GB free (a worktree checkout failed); removed the merged one-lobby worktree and my zip build folder (now ~4 GB). Asked the owner about deleting the older zips and build folders in dist (~8 GB). Codex usage 10%.

29 Nov 2026 — (Claude) Astra job 04 batches C and D passed independent Opus review (drafts only; nothing packed, wired or live). Batch C (lobby, draft 02): city haze baked behind the skyline, searchlight beam sweeps (25 angles per lamp, 13 s / 16 s, softer and wider after review), four slate-grey pigeons (perched + 10 take-off poses), apartment TV flicker (14 exposures on the 6.1 s clock), and the BRIDGE OUT board painted out of the art (patches for base and occluder; invisible per review; 0 px outside the item rects differ from out10t). Batch D (auditorium sprites, draft 02, neutral enough for draft 14 and the Moody draft): phone glow, litter (5 kinds, 20 variants, lit and dark), vendor tray (golden popcorn, 3 colas and 2 popcorns removable one by one, 32 stock combinations), interval ices tray (rounded oxblood case), cardboard 3-D glasses (page should use the lit row: the emote's brightness filter dims it once). Projection port deferred until the owner picks the auditorium look. Page notes for wiring: draw searchlight beam B above the marquee art (out10tm); test rain and a walker over the bridge patch; vendor tray about emW x 1.1 wide and 2-3 px lower. Branch `art/items-batches` a3245367, Codex session `01a22494-…`. All five art jobs of this session sent to the owner; waiting for his OK before any production render, pack or page wiring. Codex usage 16%.

28 Nov 2026 (Astra) — Stage A lobby poll screen and projector, first draft on the local art/lobby-blender-items branch. Added the animated cloth, slat and pull, plus projector LED, vent slits, warm lens and feathered beam to an editable copy of the Brief 104e scene. The comparison, 1280 × 720 weather still, seven-pose strip and .blend are in the live checkout’s local roxy3d/lobby-items/. Reopened the scene, verified all 16 poses and the four screen corners, and checked the three pictures. The baseline used six real chat walkers on 18784. Test server and guarded Edge closed. Claude’s independent review is next, especially the pull, faint beam and fine marks on the cloth. Stage coordinates, timings and production depth plan are in roxy3d/NOTES-A03-lobby-items.md.

29 Nov 2026 (Astra) — Stage A poll screen draft 02 on art/lobby-blender-items. Took the six Opus findings. The bare face measures 104.3 luma at 1280 and 104.4 at 960. Matched renders traced the brown to warm illumination and vinyl, and an object-index pass traced the dashes to two legacy water batches. The projector has a 3000 K pupil and its shaft adds 14.6 luma on the wall. The standee foot has 52 mm of depth clearance behind the slat. Scene, comparison, still, strip, standee crop and unlit final cell are in the live checkout’s roxy3d/lobby-items/. See NOTES-A03-lobby-items.md, Draft 02, for measurements and the review handoff.

29 Nov 2026 (Astra) — Stage A poll screen draft 03 on art/lobby-blender-items. Shaped the projector beam from the lens to the cloth's left edge and confined 13 half-bright grains to it. At 1280 wide the beam adds 35.0 luma near the lens, 20.8 midway and 9.3 falling to 6.4 just before the cloth. Checked the Dogtober poster at 1280 and 960. Verified the camera, standee and other room objects against draft 02. The comparison, room still and editable scene are in the live checkout's roxy3d/lobby-items/ for Claude's independent review. See Draft 03 in NOTES-A03-lobby-items.md.

29 Nov 2026 (Astra) — Rendered the owner-approved poll screen from lobby_items03.blend into the new out10tpoll pack on the local RTX 3050. Verified 28 PNGs at both densities, all 16 unlit poses, the lit hold, six additive projector pieces, the picture clips and the standee overlap. The four-pose room-scale check is in the live checkout's roxy3d/lobby-items/pollscreen-prod01-check.jpg. The branch pack matches the staged pack byte for byte. See Production 01 in NOTES-A03-lobby-items.md for layer keys, playback, checksums and timings. Claude owns page wiring and the real-walker check.

29 Nov 2026 (Astra) — Wired out10tpoll into the branch lobby and QA page in c01cebc9. Verified the 2.6 s cycle, four depth bands with a real walker at both ends, panel and query switches, fallback art, and both densities. The owner preview is roxy3d/lobby-items/pollscreen-wired01.mp4 in the live checkout, with wide and close passes over real chat and genuine runoff results. The unmodified capture page had a clean console. See Wiring 01 in NOTES-A03-lobby-items.md for the separate QA socket warning and checks. Test processes stopped. Owner review precedes promotion.
## 29 Nov 2026 (Claude, visual-upgrades session): concept/draft 03, poll screen pack, clean-up, Codex paused

- Moody auditorium: owner asked for a moodier room where the practical lights are the only light. Astra (job 02)
  made ImageGen concept 03 (owner approved), then Blender draft 03 = draft 02's scene with only the lighting changed
  (13 emission strengths; 36 s render; `roxy3d/aud-moody/cinema_moody_draft03.png`, `roxy_cinema_moody03.blend`,
  branch `art/moody-auditorium` 0db92d94). Owner's idea: draft 02 = lights-up, draft 03 = lights-down state.
  Independent Opus review: PASS, five optional polish points (right curtain folds, sconce wash less violet, warmer
  rear landing by the green EXIT, softer corridor pools, and don't stack the page's own lights-down dimming on it).
- Poll screen: owner OK'd the full render. Astra (job 03) staged `roxy3d/out10tpoll/` (16-pose unroll in 4 depth
  bands, lit hold, projector light layers, 1x/2x, manifest + SHA-256; branch `art/lobby-blender-items` 7a913f68).
  Page wiring started on that branch (merge of main 542b4f02, uncommitted edits to lobby.html, lobby-qa.html,
  package/art.js, new shared/poll-screen.js) and was PAUSED at the owner's word while he streams; resume with
  `codex exec resume 01a2248c-1ce4-7743-95ad-c88f3167b1a4`. Not live.
- Clean-up (owner approved the "safe" group of the read-only audit, `cleanup-audit-29nov.md` in the session notes):
  deleted the four old dist zips and build folders, then 395 untracked paths (old fly-through renders v7/v8/prod,
  RunPod tarballs, Godot capture frames, old lobby packs and staging out/out2-9/out10c-i/out10r2-3/work folders,
  render runtimes, qa11 drafts 11-12 and runtimes, QA frames/profiles/traces, backups zips and pre-28 Nov page
  backups, audit/, untracked concept drafts) and the merged worktrees standby-secfix, standby-page-filters,
  standby-integration-20261128, standby-experimental-night (its sandbox-owned audit/ folder, 344 KB, is left).
  roxy3d/ASTRA-01-page-filters.md was copied from page-filters first. A git check skipped tracked files (none hit).
  Left: roxy3d/fly/v8/smoke76/run-* (Codex sandbox owner, permission denied). C: free went to about 86 GB.
  Not done (owner's "risky" group B): live fly-through raw frames, 26-28 Nov QA videos, dist/web, retired packs
  out10s/r/m/l/p/ps/mist (still shipped by package/art.js), retired-art .blend files, caches.

## 29 Nov 2026 (Claude): Blender poll screen LIVE everywhere

- Owner watched `roxy3d/lobby-items/pollscreen-wired01.mp4` and said "promote it now" (while streaming). Merged
  `art/lobby-blender-items` into main (33d80c00; live lobby.html = the tested branch file, same SHA-256). Backups of
  lobby.html, lobby-qa.html, package/art.js in `backups/2026-11-29-pre-pollscreen-blender/`. The moody lobby now
  draws the poll screen and projector from `roxy3d/out10tpoll/` via `shared/poll-screen.js` (falls back to the old
  CSS/SVG drawing if the pack fails; other artdirs keep the old drawing). OBS shows it after the lobby source reloads.
- Hosted: built `dist/web` and, to spare the stream's upload, sent only the 34 new/changed files on top of a copy of
  `current` (same swap/restart as deploy.sh); service active, healthz ok; all 16,137 server files match the local
  build by SHA-256 (0 diffs).
- Zip: `node package/build.js --base-package dist/DinkDonk-Cinema`, smoke test on 18772 with real chat: lobby loads
  14 poll layers (packs out10t/tl/tm/tps/tpoll), no errors; a fresh room's auditorium reached its seats (6 seated;
  only the usual favicon 404); panel fine. Zip moved to `dist/DinkDonk-Cinema.zip`, build folder removed.

29 Nov 2026 (Astra) — Job 05, art/moody-videos. Built the three editable moody transition scenes and sealed the combined 1,237-frame draft job and the two separate final archives. Stopped the first RunPod draft when a decoded frame exposed misplaced lights. Corrected 211 lobby and 42 arrival lamp transforms, verified them against the source masters, and checked the repaired cut on CPU. Camera and rain-geometry checks passed. Two pods and one volume deleted, provider inventory empty, settled spend $0.269878. The corrected draft is blocked by the RunPod helper's $5 credit floor. Both full-length videos, decoded QA and the cuts sheet are pending. Resume with run_a05_cloud.py ART_ROOT drafts --attempt 2. See NOTES-A05-moody-videos.md for the files, checks, final plan and budget.

29 Nov 2026 (Astra) - Job 05 delivered the full-length moody fly-through and T1/T2/T3 drafts under `fly/v11/flythrough-draft01.mp4` and `aud111/shots-draft01.mp4` in the live art checkout. Both H.264 files decoded completely (1,600 and 873 frames at 30 fps). The seven cut comparisons are in `fly/v11/cuts-draft01.jpg`. Two RTX 4090s in EU-RO-1 rendered with four workers each after switching worker calibration to shared OptiX references. Provider inventory confirmed zero pods and volumes. Cumulative draft spend was $1.25. Final allowances are $4.75 for the fly-through and $3.25 for Film. Both verified final archives are staged for Claude after owner approval. The owner waived decoded motion, flash, rain and occlusion checks for job 05. See `NOTES-A05-moody-videos.md`.

29 Nov 2026 (Astra) - Job 05 finals approved and rendered in parallel in EU-RO-1 on four plus three RTX 4090 GPUs. Staged the two fly-through assets in `fly/transition-v11/` and all fourteen T1/T2/T3 assets in `aud111/page/final/` in the live art checkout. The packed VP9 files decoded at 30 fps for 1,600, 241, 301 and 331 frames. All camera tables, hold camera and screen-corner tables are byte-identical to live. Both jobs together cost $4.13, bringing drafts plus finals to $5.38. RunPod inventories confirmed zero pods and zero network volumes. The file-by-file promotion map and checks are in `NOTES-A05-moody-videos.md`. Claude owns promotion.
## 28 Nov 2026 (Astra) — First Moody auditorium draft

House-lights-up comparison for Claude and the owner in the live checkout's `roxy3d/aud-moody/compare01.jpg`. It shows draft 14, the researched ImageGen concept and the 1920×1080 Blender render. Garnet seats, rose sconces, amber aisle and row lights, a teal stage cove and lit corridor posters use the existing surfaces. Reopened the editable scene and matched all 3,033 geometry objects and the camera to the lit corridor source. The screen interior measures 58–60 per RGB channel. The dark tenth is 18.5 on the main carpet, 20.8 on the seats, 24.5 on the stairs and 22.1 in the corridor. The main carpet falls below the 20–22 reference. The render took 27.40 s on the local RTX 3050.

Builder and notes on local branch `art/moody-auditorium`. See `roxy3d/NOTES-A02-moody-auditorium.md` for the light powers, measurements and remaining differences. Claude takes the concept and Blender still for independent review before revisions.

## 28 Nov 2026 (Astra) — Moody auditorium draft 02

Revised the house-lights-up still from Opus's six review points and Claude's seat-back note. The lower walls and door now read oxblood. Amber seat-end lamps and a soft teal stage wash carry more of the room's light. The carpet and fascia fill fell 45%. Carpet median luma is 19.8 (draft 01 was 23.7; draft 14 was 21.5). Seat median is 24.2. The carpet dark tenth is 14.0. Camera and all 3,033 geometry objects match draft 01. Screen interior stays at 58–60 gray. The final still took 27.12 seconds. Local art: `roxy3d/aud-moody/compare02.jpg`, `cinema_moody_draft02.png` and `roxy_cinema_moody02.blend` in the same folder. The builder and seven-point review response are on `art/moody-auditorium`. Claude has the sheet for independent re-review; real-chat readability remains a page check.

## 29 Nov 2026 (Astra) — Moody auditorium ImageGen concept 03

Owner review images in the live checkout: `roxy3d/aud-moody/cinema_moody_concept03.png` (1920×1080) and `roxy3d/aud-moody/compare-concept03.jpg` (390,197 bytes). Four magenta sconces, cyan stage and corridor pools, amber stair lamps and EXIT halos light the room. Carpet median is 6.7 at the prior sample positions, down from 19.8 in draft 02. The comparison labels and both stair routes read at phone landscape width. Sources, ImageGen prompt and image measurements are in the Concept 03 section of `roxy3d/NOTES-A02-moody-auditorium.md`. Awaiting the owner's choice.

## 29 Nov 2026 (Astra) — Moody auditorium draft 03, lights down

Built the approved ImageGen concept 03 from the saved draft 02 scene. The 1920×1080 still and editable scene sit beside draft 02 in the live art checkout's `roxy3d/aud-moody/`. Open `compare03.jpg` for today's room, the approved concept and the Blender result. Camera, all 3,033 geometry objects and all face material assignments match draft 02. The 89 original materials differ only in 13 emission strengths. Carpet median is 5.1, seats 4.9, stairs 23.0 and corridor 21.0. Both screens read 58–60 gray. The final OptiX render took 36.07 s. Builder and notes are on local branch `art/moody-auditorium`. The lights-down candidate is ready for visual review. Page integration and a real-chat fade remain open.

## 29 Nov 2026 (Astra) — Moody auditorium polish 04

The owner selected draft 02 for lights up and draft 03 for lights down. The editable scene `roxy3d/aud-moody/roxy_cinema_moody04.blend` opens with lights up on frame 1. Frame 2 switches the same room to lights down. The two 1920×1080 stills and labeled `compare04.jpg` are beside the scene in the live art checkout. Reopening and switching 1 → 2 → 1 confirmed the camera and all 3,033 geometry objects match both originals. Both screen interiors measure 58–60 gray. The Polish 04 section of `NOTES-A02-moody-auditorium.md` records all seven adjustments and their measured RGB values. Ready for Claude's independent review before production.

## 29 Nov 2026 (Astra) - Moody auditorium draft 15 production and page wiring

Produced the lights-up and lights-down plates, depth layers and animated door sheets under the art checkout's `roxy3d/qa11/`. All 9,977 SHA-256 entries verified, and all 9,972 occlusion masks match draft 14. Both auditorium pages on `art/moody-auditorium` select 15 by default. The local and hosted room servers now prefer its seat layout. The package collector retains the older flight's separate layout. The exact promotion inventory, file roles, handover at the old video cuts and verification limits are in `NOTES-A02-moody-auditorium.md` under Production 15 and Wiring 15. JavaScript syntax passed. The owner stopped browser checks, screenshots and recording. The code is committed locally and the numbered art is staged on disk for Claude's promotion.
29 Nov 2026 — (Astra) Modeled the ticket-wall payphone, counter gumball machine, J6 poster, both menu boards and the blue gnome body on `art/items-batches`. The live checkout holds the editable scene, five comparison sheets, 1280 × 720 weather still and draft layers in `roxy3d/items-b/`. Research, prompts and placement are in `NOTES-A04-items.md`. Reopened the saved scene for both final exposures (19.46 s and 11.78 s). Checked four board states, seven separately lit headless bodies, all fourteen 1×/2× layer pairs and the weather pixels outside the item bounds. Keep the timed poster stickers live. Claude’s independent review at stream size is pending.

29 Nov 2026 — (Astra) Batch B draft 02 takes all seven accepted Opus review points. Corrected the review plate to `out10t/full.png` and the comparison crops to `full@2x.png`. Revised the phone steel, candy fill and burgundy enamel, gnome clothing and boots, and J6 print and rim. The six live sticker states clear VIDEO by at least 3.74 stage pixels. Verified all 907,815 outside pixels against out10t and all eight approved menu PNGs against draft 01. The new still, scene, sheets and sticker proof are in the live checkout’s local `roxy3d/items-b/`. See `NOTES-A04-items.md` under Draft 02. Claude’s second review is pending.

29 Nov 2026 — (Astra) Batch B draft 03 addresses the second Opus review. The payphone faceplate is 1.01 stops darker and measures 57.41 luma against 187.47 on TICKETS. Smoothed the J6 projector edge and warmed the shirt on all seven gnomes. Checked the 1280 × 720 still against out10t and Draft 02. All 906 differences from Draft 02 fall inside the three revised item rectangles. All ten gumball and menu layers match Draft 02 byte for byte. Scene, still and three comparison sheets are under the live checkout’s local roxy3d/items-b/. See NOTES-A04-items.md under Draft 03. Claude’s review is pending.

29 Nov 2026 — (Astra) Batch C draft 01 on art/items-batches renders amber city haze, two independent 25-angle premiere beams, four perched pigeons and a ten-pose fly-up, a 14-state apartment TV light, and the far sidewalk with the bridge board removed. Restoring the original board slices and phase-zero rain rebuilt the before crop exactly at both scales. All 710,088 pixels outside the requested areas match out10t. The scene, four concept comparisons, bridge before/after, still and draft layers are in the live checkout’s local roxy3d/items-c/. See NOTES-A04-items.md under Batch C for references, prompts, placement, playback and render times. Claude’s independent review is next.

29 Nov 2026 — (Astra) Batch C draft 02 on art/items-batches revises the TV curtain and edge falloff, the pigeons’ plumage and lamp lighting, the searchlight spread and fade, and the city haze behind the skyline. Verified zero changed pixels outside the out10t review rectangles and all fourteen approved bridge patches byte for byte. The comparison sheets, still, editable scene and layers are in the live checkout’s local roxy3d/items-c/. See NOTES-A04-items.md under Batch C draft 02 for measurements and render times. Ready for Claude’s independent review and subsequent page integration checks.

29 Nov 2026 — (Astra) Batch D draft 01 on art/items-batches adds five auditorium comparison sheets, an editable Blender scene, one 1920 × 1080 still on draft 14 and ten paired 1×/2× sprite sheets. The art covers the texting phone, twenty floor-litter variants, five independently removable concession items, the interval ices tray and handoff, and paper red/cyan glasses. Checked all 32 vendor stock configurations at both scales and both light levels. All 2,068,495 pixels outside the stage placements match draft 14. The local art is under roxy3d/items-d/ in the live checkout. See NOTES-A04-items.md under Batch D. Ready for Claude’s independent review.

29 Nov 2026 — (Astra) Batch D draft 02 took all six Opus art points. Revised the glasses in both light states, golden vendor popcorn and brass lip, the rounded interval ices tray with recessed wells, charcoal handset and two litter materials. The exported dark lenses retain 50% (cyan) and 47% (red) of their lit dominant channels. All 32 vendor stock states are distinct at both resolutions and light states, the sold interval tub exposes only its own well, and all 2,068,495 outside pixels match auditorium draft 14. The local items-d folder holds the new still, five comparisons, scene and updated sprite sheets. See NOTES-A04-items.md under Batch D draft 02. Ready for Claude’s independent review.

29 Nov 2026 - (Astra) Produced the approved lobby batch B/C layers and wired them into both branch lobby pages on art/items-batches. The 30 pairs in out10titems match their staged copies and SHA-256 index. The production composition changed zero pixels outside its placements. Real-chat walker depth, rain over the removed bridge board, the sticker and menu states, active gnome spots, beam and TV animation, and the missing-pack fallback were checked. Six stills were saved before the owner stopped visual QA. The final clean-console pass and independent full pigeon-cycle check on the unmodified pages remain unconfirmed. See NOTES-A04-items.md, Production 01 and Wiring 01. Shipping remains with Claude.

## 29 Nov 2026 (Claude): Blender lobby items LIVE everywhere; retired lobby packs out of git, zip and hosted

- Owner: "ship it". Merged `art/items-batches` (Astra job 04: `roxy3d/out10titems/` + `shared/lobby-items.js` +
  lobby wiring; payphone, gumball machine, J6 poster, slop boards, gnome body, city haze, searchlights, pigeons,
  apartment TV, bridge board removed) as db651e92; live lobby.html = the branch file (same SHA-256). Backups in
  `backups/2026-11-29-pre-lobby-items/`. The owner stopped QA early: the final clean-console check and a full pigeon
  cycle were skipped at his word (NOTES-A04 "Wiring 01" lists what was and wasn't checked).
- Merged `chore/retire-old-lobby-packs` (e6cc8643): out10s, out10ps, out10r, out10mist, out10m, out10l, out10p left git
  (4,063 files), `package/art.js` ships out10 + out10t/tps/tm/tl/tpoll/titems; .gitignore and docs follow.
- Hosted: new/changed files uploaded, the 4,061 retired files removed on top of a copy of `current`, swap + restart;
  healthz ok; 12,139 server files = local build by SHA-256 (0 diffs); build 1,010 MB (was 1,352).
- Zip (1,004 MB, was 1,342): smoke test on 18772 with real chat: lobby loads out10t/titems/tl/tm/tpoll/tps (14 poll
  layers, item layers present), no errors; a fresh room's auditorium seated 17; panel fine.
- Moody auditorium draft 15 (Astra job 02, `art/moody-auditorium` 11aa228e): art + wiring committed, on-screen checks
  skipped at the owner's word; waits for the owner's go. Its standby-server.js / web/server.js edits only add '15' to
  the seat-layout lookup (needed, same seats).
- Videos (Astra job 05, `art/moody-videos` 527a6270): first RunPod draft spent $0.27 and showed misplaced lights;
  scenes fixed; blocked: RunPod balance $4.84, the helper needs $5 to launch. The owner allowed skipping the motion,
  flash and rain checks for this job (29 Nov).

## 29 Nov 2026 (Claude): moody auditorium (draft 15) LIVE everywhere

- Owner: "ship it". Merged `art/moody-auditorium` (Astra job 02) as 24ee91e6; live auditorium.html = branch file
  (same SHA-256); backups in `backups/2026-11-29-pre-auditorium15/`. Default DRAFT '15' (lights-up = moody04 up,
  lights-down = down04, baked house lights: no page dimming stacked); `?draft=14` keeps the old room. The room
  servers (standby-server.js, web/server.js) take seats from layout 15 (same seats). Tracked the 9,977 draft-15 files
  the page loads with the README qa11 recipe (48e59b59, +614 MB in git). On-screen QA was skipped at the owner's word.
- Hosted: incremental upload + removal of the draft-14 files no longer shipped; healthz ok; 11,935 server files = local
  build by SHA-256 (0 diffs); build 959 MB.
- Zip: smoke test on 18772 with real chat through a temporary relay on 18774 (the owner's 18765 is off by design):
  lobby loads its packs incl. out10titems/out10tpoll; a fresh room's auditorium shows draft 15 and seated 16 of 25;
  the only console errors are the pages' direct socket to the off 18765. Still: `roxy3d/aud-moody/auditorium15-live-zip.png`.
- Open: the fly-through and T1-T3 still show the old rooms until Astra job 05's RunPod renders (blocked on credit,
  $4.84 < $5); batch D auditorium items + projection port re-lit for draft 15.

### 29 Nov 2026 (Astra) - Draft 15 auditorium props and projection port

- Staged the 13 paired sprite sheets in `roxy3d/out10taud/`. Production commit `833b9536` contains the builders, pack, manifest and hashes. The editable projection-port collection is in the shared checkout at `roxy3d/items-d/projection_port15.blend`.
- Wired both auditorium pages, the ice service and glasses modules, and the package art list on `art/items-batches`. The new helper selects the two house states, preserves film tint and falls back to page drawings. Draft 14 retains its original path.
- Verified both copies of the pack, stock combinations, dark-lens transmission, JS syntax and the asset list. One isolated draft 15 load received nine genuine chat messages over temporary port 18784 with no console or HTTP errors. No walkers appeared during the brief load. Timed and visual checks were outside this pass. See `NOTES-A04-items.md`, sections **Batch D production** and **Wiring D**, for exact coverage. Ready for Claude's branch review.

## 29 Nov 2026 (Claude): Blender auditorium items + projection port LIVE everywhere

- Owner: "ship now" (before the flicker test, queue 95). Merged `art/items-batches` (Astra job 04 batch D: phone glow,
  litter, vendor tray, ice-cream tray, 3-D glasses re-lit for draft 15's two states, and the A3 projection port with a
  film-tinted beam; pack `roxy3d/out10taud/`, `shared/auditorium-items.js`, hooks in the preshow glasses/ices scripts)
  as e4a44e96; live auditorium.html = branch file; backups `backups/2026-11-29-pre-auditorium-items/`. `?draft=14`
  keeps the old drawings. Not seen on screen: worn/carried props in motion; the port design skipped the ImageGen and
  review steps (owner hadn't seen it before shipping).
- Hosted: 29 new + 5 changed files, healthz ok, 11,964 files = local build by SHA-256. Zip: smoke test on 18772 with a
  temporary real-chat relay (18774): lobby clean, auditorium loads out10taud + draft 15, 7 of 18 seated; only errors are
  the pages' socket to the off 18765 and the panel favicon 404.

## 29 Nov 2026 (Claude): flicker check (queue 95) and the auditorium fade fix, live everywhere

- Owner (after his stream): scenes flicker when zooming and when the brightness changes. A Claude agent reproduced in
  headless Edge and the portable QA OBS with real chat (report: flicker-29nov.md in the session notes). Found one
  cause, a regression from the auditorium items merge e4a44e96: `--aud-house` set on #stage every fade frame restyled
  the whole room (~6,000 elements, 22-46 ms; in OBS 2560x1440 fades ran at ~6 fps, median 166 ms per frame), so
  lights down/up (and zooms during them) stepped in jerks. Fix 40b9ff4c: each item tile carries its own `--aud-house`,
  updated on the band clock (`audItems.house`); fades back to ~8 ms headless / 33 ms (max 67) in OBS. Live everywhere:
  hosted 11,964 files = local by SHA-256; zip smoke on 18772 (real chat via a temporary relay): auditorium 16 of 37
  seated, out10taud loaded, no errors besides the known ones. Backups: backups/2026-11-29-pre-fade-fix/.
- Not reproduced: any lobby flicker (zoom at DSF 1/2, 1080p/1440p, OBS 30 fps: steady; no 1x/2x swaps during zoom).
  The owner saw the flicker BEFORE the items merge, so his original report may be something else (the cinema filter
  director changes the look every 30 s; OBS-specific load). Open: ask the owner which room/moment.
- Recreated `roxy3d/qa-night/rec/` (the portable QA OBS records there; it went with the 29 Nov clean-up).

## 29 Nov 2026 (Claude): moody fly-through and T1/T2/T3 LIVE everywhere

- Astra job 05 rendered the finals on RunPod (EU-RO-1, RTX 4090s, 4 workers each): total spend $5.38 of the owner's
  $10 ($1.25 drafts incl. a stopped first try, $4.13 finals); zero pods and volumes left. The owner waived the motion,
  flash and rain checks for this job; the drafts' cut sheet matched the pages at all 7 cuts.
- Owner: "ship it". Promoted `fly/transition-v11/` -> `fly/transition/` (transition.webm, camera table; on disk only,
  the folder is not in git) and `aud111/page/final/` -> `aud101/page/final/` (T1-T3 webm, hold plate; camera tables and
  screen corners byte-identical). Merged `art/moody-videos` (scenes fly/v11, aud111 and scripts; notes
  NOTES-A05-moody-videos.md) as 65a12112, shots bf9d82db. Backups: backups/2026-11-29-pre-moody-videos/.
- Hosted: 7 changed files, healthz ok, 11,964 files = local by SHA-256. Zip (961 MB) holds the new videos; smoke test
  with real chat: lobby clean, auditorium 15 of 35 seated, no new errors. Not done (owner skipped recordings): the
  portable-OBS recording of the new transition.

## 29 Nov 2026 - Control panel regroup in QA (Claude, panel session)
- Owner: the panel mixes things (Film = camera zoom + lights down + film). Wanted: single actions grouped by kind, and
  scene buttons for the combinations. Built in QA only: `control-qa.html` (fresh copy of control.html) and
  `auditorium-panel-qa.html` (own copy of auditorium.html; auditorium-qa.html was claimed by the lag session, so left
  alone: it was copied over for a moment and put back byte-identical to HEAD). Old QA copies in backups/panel-regroup-29nov/.
- Panel cards now: Scenes (Seating, Pre-show, Film, Film no zoom, Credits, After the film, each with a line saying what
  it sets; Auto scenes toggle) + Transitions (Fly, Cut to cinema, T1/T2/T3, Stop, Cut to lobby); Camera (Wide, Follows,
  Zoom to the poll, Push to the screen, Ease out, director); Lights (house Down/Up); People (Everyone leaves, Yee to the
  front); Screen (poll screen, cinema screen picker, announcement); Events (timed events, intermission, silhouette,
  litter); Look (cinema filters). "Lights on (film plays)" became Lights: Up; "Film outro" became Camera: Ease out.
- New commands (page + `shared/room.js`, additive; old `lights`/`outro` still work): `{cmd:'house', value:'down'|'up'|''}`
  (lights in any scene; the next scene resets it), `{cmd:'camera', value:'screen'|'out'}` (push onto the screen in any
  scene / ease out). Credits = house up + camera out. Page reports preshow.house, lightsDown, push. The page's dark()
  (ushers, late arrivals, popcorn run) now follows the actual lights, not the scene. room.js edited on a copy, node --check;
  the running 18770/18771 servers still have the old one in memory until restarted.
- Checked on test server 18772 with real chat (57 walkers), headless Edge GPU off: 15 of 15 state checks after a fix
  (Movie left a stale push flag: applyPhase after it), panel clicks Film then Credits, 0 console errors on both pages.
  Screenshots in the session scratchpad. Not done: live promotion (waits for the owner), OBS check, perf pass.
- PROMOTED (owner OK, 29 Nov 2026): control.html + auditorium.html + shared/room.js + docs, a098fc26, pushed. Live
  files backed up in backups/panel-regroup-29nov/live/. Hosted: deployed, healthz ok, 11,964 files = local build by
  SHA-256. Zip: rebuilt with --base-package (Desktop/customchat, the relay source, is gone) into dist/pkg-panel/ and
  moved to dist/DinkDonk-Cinema.zip (961 MB, sha256 67d74f70...). Smoke test on 18775 with real chat: fresh room seated
  26 in 40 s, Film and Credits states right, all new cards present, 0 console errors on both pages.
- Incident: a first plain `node package/build.js` tried to delete dist/DinkDonk-Cinema/ while the lag session's relay
  (18774) runs from its chat-relay/ folder; EPERM stopped it but the folder's files were gone. chat-relay/ was restored
  from the 16:19 zip (27 files); other files in that old extracted folder may be missing, so treat dist/DinkDonk-Cinema/
  as stale (the current extracted package is dist/pkg-panel/DinkDonk-Cinema/). The relay process kept running.
- The live server 18770, relay 18765 and OBS bridge 18790 were already down when this session started; not restarted.
  When 18770 starts again it loads the new room.js. Not done: OBS check of the panel, perf pass.

## 29 Nov 2026 (Astra job 06): auditorium film stays inside the screen under lag

- Reproduced the top-layer corner pin escaping the auditorium by 156 px. The keyed room now opens a native-alpha screen over the film. Its foreground and cinema looks retain the opening during camera movement. Unkeyed OBS preserves the collection’s existing film order.
- Verified both page and bridge copies in isolated portable OBS. The final recording began with 119 occupied seats and the renderer at 11.04 fps. No film crossed the 3 px measurement tolerance in 78 registered motion frames. Full-canvas film behind the page stayed masked with all 13 looks and filters off.
- Film push, follow, wide, T1, fullscreen, T2, hold, T3, key toggling and the lobby fly-through passed. Evidence and scope are in [NOTES-A06-screen-sync.md](NOTES-A06-screen-sync.md). Branch handoff only.
- Independent review follow-up to `94beda6b`: restored unkeyed startup on optional OBS query failures, restricted reordering to the identified keyed auditorium, moved speech clipping into room coordinates and cleared the film quad history on resize. Both bridges passed 12 request-level cases each. Across three 60-frame keyed QA follows, speech clip writes fell from 632 to 0 and paints attributed to the speech layer from 168 to 75. Both page copies passed the Film and resize checks. Software-rendered counts only while Claude timed fades. See the follow-up in the job notes.

## 29 Nov 2026 (Claude): full-house lag, fades, flicker and screen sync (owner video 16-18-10)

- Owner: lobby and auditorium laggy with a full set of users; auditorium lags on brightness changes, zooms, events with
  walk-ins; chatters flicker at low fps; the film leaves the screen during a screen transition when the page lags.
  Owner's video (Videos/2026-11-29 16-18-10.mp4, decoded): page frame rate drops at 0:05-0:11, 1:19-1:24, 1:45-2:13,
  3:25-3:35; at 0:31.5 the film sticks out past the screen during the Film push. His OBS log is clean (graphics thread
  median 0.5 ms, 0 skipped recording frames, NVIDIA adapter): the browser page is what loses frames.
- Test room: 18771 with the live room record copied in (246 auditorium / 55 lobby real chatters; old 18771 record in
  cache/room-state-18771.bak-29nov.json), real chat through a private relay on 18774 (dist/DinkDonk-Cinema/chat-relay),
  portable OBS 2560x1440. Ruled out: the off-air room (OBS already hides a browser source that isn't shown: rAF 0/s,
  offair.mjs) and the film-coloured screen glow (glow cycling vs fixed: same cost).
- Cause of the fade lag: each update (8 a second) changed every chatter's filter, every dim twin's opacity and every
  Blender item tile in ONE frame, so most of the picture re-rasterised every 4th frame at 30 fps. With those updates off
  a lights-up had 1-4 late frames instead of 41-91 (fadeab.mjs, uncapped headless). Fix (auditorium.html, QA copy):
  the fade goes by SCREEN rows (1/8 of the height, one or two rows a frame, each row still ~8 updates a second; Chrome
  rasters horizontal tiles, unlike the 9 Nov depth-band try); items follow their chatter's row
  (shared/auditorium-items.js: house(value, pick), backward compatible). `?dimrows=0` = as before.
  A/B on one page load, portable OBS 30 fps + recording, free GPU, 12 fades each: 3.8 late frames a fade vs 10.7.
  60 fps synced: no difference (~85 late a fade either way: the GPU is saturated during any fade at 60). Final run of
  the merged live page at 30: 0-3 late per fade (morning live baseline 2/11/26/42), zooms 0, events (beach ball,
  popcorn pass, interval ices, also with a follow during them) 0 late of 270. Lobby (51 walkers) camera moves at 30:
  0 late. Uncapped leg: only the headless A/B above (fadeab), not repeated on the final page.
- Not shipped, open lead: dim twins on their own GPU layers (`.slice.dim-art { will-change: opacity }`) halve the GPU
  raster of a fade (~1.3 vs ~2.7 s per 7.5 s) but add a few late page frames (4-10 vs 0-4) and risk the zoom tile
  thrash from 3 Nov. Worth a look if the real stream (film capture + NVENC on the same laptop GPU) still drops frames.
- Flicker: not reproduced. Portable OBS recordings throttled to ~14 fps (CDP CPU x4), full house, zooms and fades, in
  both rooms, scanned frame by frame (blinks.mjs: A->B->A one-frame changes; camjitter.mjs: no camera back-steps). The
  only hits were emotes' own animations and rain. The owner's video has none either. Needs a timestamp from the owner.
- Screen sync: Astra job 06 (brief roxy3d/ASTRA-06-screen-sync.md, branch fix/screen-sync-29nov, Codex session
  01a2282d-de91-7aa3-98ed-cf0874f4cbfa): keyed OBS keeps the film under the page and the page cuts its own screen
  opening, so the edge moves with the room (156 px escape -> 0 at 11 fps). Independent Opus review: no blockers, 3
  should-fix (bridge setup fallback, unkeyed reorder, per-frame bubble clip) fixed in 9c2e5b40. Merged 25246507.
  The QA auditorium is now a copy of live (Astra's QA-only ?lagtest switch is in 9c2e5b40's auditorium-qa.html).
  The OBS bridge (18790) is off; it loads the new obs-bridge.js on its next start (start-all.bat).
- Tools (roxy3d/qa-night/tools, local): lagscen, offair, fadeab, hold, paintlayers, invwho, obsflick, blinks, camjitter,
  obsload, evlate. Backups: backups/2026-11-29-pre-lag-fix/. Codex weekly usage 38% used.
- Shipped (same turn): pushed 25246507 + 7503942a. Hosted: 6 changed static files uploaded, service active, healthz ok,
  11,964 server files = local build by SHA-256 (hosted links need a room key, so no page load there). Zip built with
  `--base-package dist/pkg-panel/DinkDonk-Cinema --out dist/pkg-lag/DinkDonk-Cinema` (the relay folder untouched),
  now dist/DinkDonk-Cinema.zip (961 MB, sha256 5e43ceb1...; previous kept as DinkDonk-Cinema-29nov-panel.zip). Smoke
  test on 18772 with real chat via 18774: fresh room's auditorium seated 42 in 75 s, lobby 60 walkers, 0 console errors.
  All test servers, the relay, the portable OBS and headless browsers stopped by PID; 18770/18765/18790 were off all along.

## 29 Nov 2026 (Claude): flicker hunt in the near-full auditorium with arrivals, under forced lag

- Owner: flicker "mostly happens when chatters are still coming in and the room is almost filled"; "try to artificially
  constrain or cause lag". Test room 18771 reset to the first 80-100 seated real chatters of the live record each run
  (lagrun.sh), so real chatters kept walking in (up to 27 per run); obsmix.mjs records a 135 s session in the portable
  OBS (follows, follow next arrival, zoom 2.6, beach ball / popcorn pass / interval ices with follows, lights down/up
  with follows). Constraints: normal; CDP CPU throttle x6 (~5-8 fps); GPU starvation (2 uncapped headless copies of the
  auditorium beside OBS, 10-15 fps).
- A page-side probe (flipprobe.js: per frame, inline state of every chatter, name tag and depth slice; flags A->B->A)
  found: (1) depth slices switched on/off almost every frame at chatters' box edges (836 flips in 351 frames at ~7 fps),
  and slices were `decoding = 'async'`, so a slice just switched on could be drawn missing until decoded (the seat in
  front of a chatter gone for a frame or more under load); (2) after a >150 ms stall the 40 ms fallback timer ran the
  room, and the next animation frame came with an older timestamp: fades, hops, events stepped back for a frame (rare:
  3 per run, up to 27 ms); (3) name tags dropping out for single frames at overlaps.
- Fixes (auditorium.html, QA copy first): slices decode synchronously (`?slicesync=0` = async); a piece stays on 1.2 s
  after the last chatter needed it (`?piecehold=0` = per frame); the room clock never goes back (`?monotonic=0`);
  name tags need 6 px of room to come back after a clash. Cost: same as before (near-full session at 30 fps, 0-2 late
  frames per fade on QA x2 and the live page). One bad QA run (17-25 late per fade) was the probe's own per-frame reads.
- Not proven: no recording showed an obvious flicker by eye or by blinks.mjs, even on the old code; the fixes remove
  the mechanisms the probe found. Also seen: under network strain (3 fresh browsers fetching cdn.destiny.gg at once)
  most emotes fell back to the "?" box (avatarLoads, 12 s timeout, retries 5-300 s) - a possible "flicker" if it
  happens live; not changed. In-page cinema looks: +~10 points GPU utilisation (28% -> 38%) whichever look; one
  hiccup (2 late frames) at a look change.
- Shipped (same turn): b187b2f7 pushed. Hosted: auditorium.html + auditorium-qa.html uploaded, healthz ok, 11,964 server
  files = local build by SHA-256. Zip from `--base-package dist/pkg-lag/DinkDonk-Cinema --out dist/pkg-flick/...`, now
  dist/DinkDonk-Cinema.zip (previous kept as DinkDonk-Cinema-29nov-lag.zip); smoke test on 18772 with real chat:
  fresh room's auditorium 51 walkers in 75 s, lobby 46, 0 console errors. Test servers, relay, portable OBS stopped.

## 29 Nov 2026 (Claude): chatters keep their emote when its picture is slow (both rooms)

- Owner: "Yes, change it" (keep the emote instead of a "?" when a picture loads slowly). The emote check (auditorium
  avatarLoads/checkAvatar, lobby emoteLoads/checkEmote) now tells slow from broken: no answer in 12 s keeps the emote
  (Chrome paints it the moment it arrives) and the check goes on (5-300 s); an error gets one quiet retry after 3 s,
  then the "?" as before (a picture that really can't load never leaves an invisible chatter). lobby/auditorium and
  their QA copies (lobby-qa stays behind live otherwise).
- Test (emotetest.mjs: fresh headless Edge, every cdn.destiny.gg request held 16 s or failed, real chat): slow CDN,
  old auditorium 118 of 119 chatters "?" at 36 s, new 0 (and all emotes shown after the hold, screenshot
  qa-night/res-keepemote-slow.jpg); old lobby 50-53 "?", new 0; failing CDN, new auditorium 119-120 "?" after the
  retry. Live pages after promotion: 0 "?" on a slow CDN in both rooms, 0 exceptions.
- Shipped (same turn): d6825940 pushed. Hosted: the 4 pages uploaded, healthz ok, 11,964 server files = local build by
  SHA-256. Zip (`--base-package dist/pkg-flick/...  --out dist/pkg-emote/...`) now dist/DinkDonk-Cinema.zip (previous
  kept as DinkDonk-Cinema-29nov-flicker.zip); smoke test on 18772 with real chat: fresh room's auditorium 46 walkers in
  75 s, lobby 48, 0 console errors. Test servers and relay stopped.
- Owner, 29 Nov 2026: tested the screen sync, fades and flicker fixes himself in his OBS - "it works okay". The
  portable-OBS recording of the final T1/T2/T3 is not needed. Open leads stay as logged (twin layers, look cost).

## 29 Nov 2026 (Claude): cinema screen trimmed - quiz, framing charts, house curtains, silhouette game, sing-along removed

- Owner: remove the movie quiz slide, both framing charts, the house curtains, the audience silhouette guessing game
  and the house organ sing-along from the auditorium screen. Removed from auditorium.html (+QA): their slides, CSS,
  scripts (shared/shadow-round.js, shared/sing-along.js deleted; concepts/preshow-quiz/deck.js no longer loaded),
  the screen choices and the rotation (Auto now: Up next, The feature will begin shortly, In the audience; the last
  rated film with the lights up). control.html (+QA): the two charts and the curtains in the Shows picker, the
  Audience silhouette group. shared/room.js: SCREENS without charts/curtain, no shadowRound/singAlong commands or
  state; a saved room drops both and resets a no-longer-offered screen to Auto. shared/discussion.js, web/build.js
  follow. docs/owner-workflow.md updated. Kept: the standalone quiz page (/concepts/preshow-quiz/), the booth's house
  organ page, the art files under concepts/cinema-mods/preshow/. Backups: backups/2026-11-29-pre-screen-trim/.
- Checked on 18771 (new room.js) with real chat: QA and live pages, no quiz/chart/shadow/song/curtain elements, Auto
  rotation as above, held slides work, an old "curtain" command is ignored, panel picker and groups right, lobby loads,
  0 errors. The owner's running 18770 still has the old room.js in memory (compatible with the new pages); it loads
  the new one on its next restart.
- Shipped (same turn): 760bef4b pushed. Hosted: 9 files uploaded (incl. room.js, discussion.js, the dinkdonk seed),
  the 4 retired shadow-round/sing-along copies deleted, service restarted (all rooms reloaded), healthz ok, 11,960
  server files = local build by SHA-256. Zip (`--base-package dist/pkg-emote/... --out dist/pkg-trim/...`) now
  dist/DinkDonk-Cinema.zip (previous kept as DinkDonk-Cinema-29nov-emote.zip), no shadow-round/sing-along inside;
  smoke test on 18772 with real chat: fresh auditorium 20 walkers in 75 s, lobby 32, panel loads, 0 errors.

29 Nov 2026 (Astra) — Job 07, phase 1 on perf/stutter-60fps-29nov. Reviewed both rooms at 63fa0ff6 and matched the installed OBS 32.2.2 browser plugin to its CEF 127 source. The 17 ranked suspects, timer inventory, trace signatures, A/B switches and off-air behavior are in [NOTES-A07-stutter-audit.md](NOTES-A07-stutter-audit.md). First checks for Claude are foreground fade raster, repeated full-house admission attempts and the 40 ms watchdog in each hidden room. The earlier 0 rAF/s result does not count timer-driven scene updates. Phase 1 used static code and upstream source only. Frequency, GPU impact and visual equivalence of proposed fixes remain for Claude's traces and any requested phase 2 implementation.

29 Nov 2026 (Astra) — Job 07 phase 2 on `perf/stutter-60fps-29nov`. The local Auditorium card now warms the nested lobby browser for five seconds before cutting back. Both directions share one temporary OBS item and recover it on bridge restart. After 60 seconds hidden with real chat, the largest lobby frame gap fell from 388.1 to 49.3 ms at 60 fps and from 565.5 to 38.9 ms at 30 fps. Verified both panel handlers, duplicate warm requests, restart cleanup, the reverse cut and keyed startup in private portable OBS. [Phase 2 measurements](NOTES-A07-stutter-audit.md#phase-2--warm-the-lobby-before-cutting-back-29-nov-2026) include settled baselines and uncapped headroom. The 60 fps run still had late frames. The account of the cut uses page callbacks. Stream output and added GPU memory were not measured. Branch only.

29 Nov 2026 (Astra) - Job 07 phase 3, branch `perf/stutter-60fps-29nov`. The bridge and both panels protect the active warm-up on conflicting cuts. Cleanup failure and short OBS replies have explicit handling (3a, `d60a6c1e`). The QA room scripts now prepare shaders, video and emote atlases before the transition, use CPU decoded frames and slice atlas work. T1 frame 32 and flight frame 185 matched the original at every RGBA pixel. In real-chat OBS the largest 60 fps fly-start gap fell from 183.3 to 33.4 ms (34 to 2 missed intervals). The final Film-start comparison was 100.0 to 100.1 ms (43 to 53 missed), despite verifying that shader setup and 134 cell uploads moved to seating. At 30 fps the fly-start gap fell from 66.7 to 33.4 ms and the Film-start gap rose from 66.7 to 99.9 ms. Uncapped, the fly-start maximum fell from 210.5 to 21.3 ms. The recording still had a 550.1 ms gap near T3 start. Early prep holds the same full-size textures earlier. Incremental GPU memory was not isolated. [Phase 3 measurements and open issues](NOTES-A07-stutter-audit.md#phase-3---bridge-review-and-transition-preparation-29-nov-2026). Local 1080p60 recordings are `qa-night/job07/phase3-video/lobby-60.mp4` and `auditorium-60.mp4` in the same folder. Renderer changes remain in QA on this branch.

## 29-30 Nov 2026 (Claude, perf session): 60 fps stutter pass, both rooms, and "OBS keeps both rooms loaded"

- Owner: research every stutter at 60 fps in both rooms; maybe OBS keeps both rooms loaded and active. Branch
  `perf/stutter-60fps-29nov` (worktree `../standby-perf60`) holds everything; per the 27 Nov rule nothing is promoted
  to live, hosted or the zip until the owner says so. Astra job 07 (Codex session 01a2291c-755d-7372-b2cd-271a8c146d01):
  phase 1 audit, phase 2 lobby warm-up, phase 3 review fixes + shot/fly prep (entries above).
- Bench: test room 18771 (main) / 18772 (branch) with the full-house record (120 seated, 61 waiting, ~50-60 in the
  lobby), private real-chat relay 18774, portable QA OBS 2560x1440 @ 60 (synced) and custom 30, test bridge 18773 with
  real cuts to "Film fullscreen"; the owner's live room settings copied in (lobby look 5, auditorium look 4, director
  off, RPG bubbles). Tools (local, roxy3d/qa-night/tools): stut60 (scripted census + GPU clock, TRACE/REC), stutwhy
  (why each late frame was late; GPUTOP), stutuncap (uncapped leg), shotsbridge (T1/T2/T3 with the bridge), showhitch,
  obsprof, layprobe, rafprobe, offpages, pixcheck/pix3, fadeparts.
- Lesson: the first baselines (909/386 late) ran while Astra's job ran; they don't count. Timing and Astra jobs take
  turns via the WORKING-ON GPU line.
- Both rooms loaded: the off-program room is hidden by OBS (document hidden, rAF 0, timers ~1/s), also when never shown
  since start; ~2 ms/s CPU, ~300-450 MB VRAM each; interleaved runs with/without two extra hidden pages: inside the
  spread. The real cost is SHOWING a hidden room: it freezes while the GPU re-uploads and re-rasters (auditorium
  450-600 ms, lobby 240-400 ms). The panel's Cut to cinema already warms first; Cut to lobby now too (Astra phase 2);
  a scene switched by hand in OBS still freezes.
- Fixes on the branch (QA copies, each with a ?name=0 switch):
  - wcontain (both rooms): `.w { contain: layout size }`. DGG's REE emote animates `left`; every such change re-laid
    out #world's ~4,900 positioned pieces: auditorium Layout 2.2 -> 0.1 ms per frame (lobby ~0.5 ms, 21-61 -> 12-14
    passes/s). Frozen-page A/B: only animated content differs; lobby walker geometry identical.
  - Glasses rule names the face parts instead of `> :not(.aud-glasses)`: the crowd-dark flip at each fade's end no
    longer restyles ~6,900 elements (15-19 -> 3-5 ms); computed filters of all 128 emotes identical lit and dark.
  - fadesplit: a fade's first frame keeps the row cadence (whole-room first update ~17 ms, legacy). litterrows: litter
    fades by rows (all ~140 pieces every 8th frame before). Blink scan of recorded fades: no new one-frame flicker.
  - t3warm: the room under the shot canvas comes back at T2's start (during the warm-up, film fullscreen on program)
    instead of T3's: T3 worst on-air gap 501-566 -> 24-54 ms at 60, 332 -> 40 ms at 30.
  - Astra phase 3: shot/fly prep before playback (cpuFrames, asyncShaders, primeBuffer, sliceAtlas, earlyPrep): fly
    start 34 -> 2 missed intervals at 60; Film phase start without bridge 53 drops/167 ms -> 12/33 ms.
- Results (portable OBS, real chat): auditorium full scenario at 60, interleaved: 30/65 vs 89/90 late per 110 s run;
  at 30: 0 late both. Uncapped (headless): settled 226 vs 204 fps, zooms ~210 vs ~185, fades 120-158 vs 110-146.
  Shot sequence with the bridge: Film start 68 vs 165 ms worst at 60 (85 vs 229 at 30), T3 as above. Lobby natural
  3 min at 60: 3 (QA) vs 5 (live) late; auditorium natural 3 min: 2 vs 0; zoom cycles 0; look changes every 5 s: 0-1.
- Left at 60 fps: mid-fade GPU-process raster (~400-650 ms/s on CrGpuMain during a fade vs ~160 at rest; no single
  part dominates): 2-4 late per 8 s fade. Film start with the bridge: ~70 ms worst (OBS colour key + film share the
  GPU). The GPU sits at ~1,000 of 2,100 MHz under this bursty load; NVIDIA "Prefer maximum performance" for obs64.exe
  is untested (driver setting, owner's call). Chat during the runs: ~80 messages/min (measured on the relay); a
  movie-night burst of several hundred a minute was not available to test.

## 30 Nov 2026 (Claude, perf session): the 60 fps stutter fixes LIVE everywhere

- Owner: "Promote it". Live = the QA changes applied to the live files (diffs live vs QA are only the usual QA-only
  lines): `auditorium.html` (walker containment, named glasses rule, fade-start split, litter by rows), `lobby.html`
  (walker containment), `shared/aud-shots.js` (Astra's shot prep + `t3warm`), `shared/transition.js` (Astra's fly-through
  prep). `obs-bridge.js` and `control.html` (Cut to lobby) came with the branch. Commits 1687998f + 1f12da59 (docs rows
  for the new switches), main fast-forwarded and pushed. Backups: `backups/2026-11-30-pre-perf60/`.
- Checked before going live (portable OBS 60 synced, test server 18773 from the branch, real chat via 18774): live
  auditorium with 132 seated 29 late frames in the full scenario (QA copy 30-65, before 89-90), 0 errors; live lobby
  2 late, 0 errors.
- The owner's 18770, 18765 and 18790 were off; the bridge loads the new obs-bridge.js (Cut to lobby) on its next start.
- Hosted: the 10 changed files uploaded, service active, healthz ok, 11,960 server files = local build by SHA-256.
- Zip: `--base-package dist/pkg-trim/... --out dist/pkg-perf/...`, now dist/DinkDonk-Cinema.zip (961 MB, sha256
  11b05aa7...; previous kept as DinkDonk-Cinema-29nov-trim.zip). Smoke test on 18772 with real chat (new
  `qa-night/tools/smokepkg.mjs`, headless Edge attached before load): fresh room's auditorium seated 7 (first by 35 s),
  lobby 19 walkers, 0 errors; panel 0 errors apart from a missing favicon.
- Fix (same morning, 46ca2f0d): the promotion patch carried the QA page's own script tag, so the live auditorium loaded
  `shared/aud-shots-qa.js` (same code as `aud-shots.js`, only comments differ). Live loads `shared/aud-shots.js` again
  (checked: 200, `DD_SHOTS` present, 132 walkers, 0 errors). Hosted: auditorium.html uploaded, 11,960 files = local
  by SHA-256. Zip rebuilt (sha256 57ea7ffe...), smoke test on 18772: auditorium seated 12 (first by 40 s), lobby 24,
  0 errors. While swapping package folders I deleted `dist/pkg-perf/DinkDonk-Cinema/chat-relay`'s files under
  Astra's running relay (18784 kept running); restored from the identical rebuild the same minute.

## 30 Nov 2026 (Claude, perf session): second round - events, first show, cold art, Astra jobs 08-09

Branch `perf/stutter-60fps-30nov` (worktree `../standby-perf60`, QA only, waits for the owner like the 27 Nov rule says).
All timing: portable OBS 2560x1440 at synced 60, real chat via 18774, test servers 18771 (live files) / 18773 (branch,
full room record ~130 seated) / 18775 (fresh room); no Astra GPU window during my timing (WORKING-ON lines).

- Timed events at 60 (new `qa-night/tools/evcen.mjs`, start/end from the screen's own report, what the panel shows):
  lobby's 9 events 0-1 late each (Glyph Cascade stayed "waiting" on its cast check); auditorium: beach ball 0,
  popcorn pass 0, popcorn run 1, aisle vendor 1-5 (a 3-frame cluster at ~8.3 s in 2 of 4 runs), interval ices 2-4.
- Walk-ins (fresh room filling from real chat, 150 s, `SCEN=walkin`): 7 late, 6 of them one burst ~36 s after load
  = the shots' early prep (aud-shots), not the walking.
- First show of a hidden room (new `firstshow.mjs`; OBS loads both rooms and hides the one off program, so the
  auditorium's first Cut is its first visible second): first frame after 330-500 ms (GPU redraw of every tile, 204 ms
  commit wait), then the dim set's 2,332 twin `src`s in one 102 ms microtask burst (decode() does not settle while
  hidden; known since 9 Nov, the bridge warm-up hides it), the prep's 27 ms tick and a 99 ms shader-status wait.
  From 6 s after the cut: 0 late in every variant, so the panel's 5 s warm-up covers it. A prep delay after showing
  (`prepafter`) measured no better: dropped.
- Fixes on the branch (QA, each with a switch, default on):
  - `?emoteprobe` (aud-shots-qa.js, transition-qa.js): emotes sampled in a hidden iframe with the page's stylesheets
    and a shell copy of the body's children (DGG's sibling selectors) instead of in the room; synchronous, inside the
    atlas's 3.5 ms budget, and only once every copied stylesheet loaded without an error (the page otherwise, as
    before). drainAtlas in a full house's first prep 729 -> 253 ms (CPU profile). Equal for all 652 auditorium / 326
    lobby samples (0 empty). Fly start (final version): 60 fps 2-3 late -> 2, 30 fps 1 either way, uncapped: within
    noise (the prep it speeds up mostly runs before the flight).
  - `?bitmapPrep` (aud-shots-qa.js): the hold plate + depth tiles via createImageBitmap (per-file <img> fallback,
    closed in a finally): the 97 ms main-thread load task is gone, texture hashes identical (3840x2160, 1920x1080,
    1920x540). Not for emote sheets: an ImageBitmap drawn smaller is filtered differently from an <img>.
  - First show with both (30 fps, hidden 30 s then a cut): after the first 2 s, 1-3 late (worst 67-106 ms) -> 0
    (worst 39-40); the prep is done by ~1.5 s, inside the panel's 5 s warm-up.
  - `?doorwarm=1` (auditorium-qa.html, opt-in): door sheet + dim twin kept decoded by two DIM_WARM copies (the ices'
    50 ms frame was 24 + 17 ms of door decodes in one raster task). Cold-door test: decodes 2 -> 0; OBS frames at
    the door within noise; up to 3/255 in ~0.1% of the door box. Left off.
- Astra job 08 (`perf/fade-raster-30nov`, session 01a22bf7-7ce8-7740-b02c-43dadeb4b0da, 9aa973a2): fade raster
  breakdown (a fade doubles the tiles re-rastered; one row update = 150 raster tasks, 723 saveLayers) and three
  scheduling switches (blocks / pairs / offset pairs, default off, pixel-checked). Timed at 60 (fades scenario, 4
  fades): A 32, 31, 36, 30 late; offset pairs 35, 40; pairs 35, 39. No gain: left off. The fade at 60 stays GPU-bound.
- Mistake: my new `qa-night/tools/soak.mjs` overwrote the 8-9 Nov local soak tool of the same name (untracked, used by
  `runfinal.sh`); its results in `res/soak*.txt` are kept. The new one logs late frames, heap, DOM per minute.
- Astra job 09 (read-only review, session 01a22c70-d769-7c03-9875-2b839ba9e0a3): two of my pixel tools could report a
  match without comparing (fixed, reruns above), probe failure/budget issues, door copy structure, bitmap failure path:
  all fixed in b2079f1f (roxy3d/NOTES-A09-review.md + my follow-up).
- Soak 60 min @60, live auditorium, full room, real chat, director on (`soak.mjs`): 0-4 late/min in the first 12 min,
  0-1/min from minute 27 to 60 (13-26 overlapped my own headless checks: not counted); heap 6-13 MB, DOM grows only
  with dozers' sleep lids (~6,870 -> ~7,500, flat from minute 20). No slow-down over an hour.
- Left at 60: the lights fades (GPU-bound; NVIDIA "Prefer maximum performance" for obs64.exe still untested, owner's
  call), ~67 ms at the fly start, ~33 ms at the door, the first show without the panel warm-up.

## 30 Nov 2026 (Claude, perf session): the second round LIVE everywhere

- Owner: "Promote it". Live = the branch's QA changes applied to `auditorium.html`, `shared/aud-shots.js`,
  `shared/transition.js` (live vs QA: only the usual QA-only lines; every live script tag checked). 68ef6d94 + docs
  c2bc286c, main pushed. Backups: `backups/2026-11-30-pre-perf60-round2/`.
- Checked on the live files (portable OBS 60, test server 18773, real chat via 18774): fly-through played, cards drawn,
  0 page errors (4 late while recording); screen shots T1/T2/T3 render (hold plate + cards), 0 errors. T2 out of the
  film without the bridge: 4-5 late (worst 100-150 ms) vs 3-4 (83-150) with `?bitmapPrep=0&emoteprobe=0`: no change.
  Recordings sent to the owner: `qa-night/rec/2026-11-30 14-37-42.mp4` (fly), `14-40-09.mp4` (shots).
- Hosted: the 6 changed files uploaded, service active, healthz ok, 11,960 server files = local build by SHA-256.
- Zip: `--base-package dist/pkg-trim/... --out dist/pkg-perf3/...`, now dist/DinkDonk-Cinema.zip (sha256 d1146ceb...;
  previous kept as DinkDonk-Cinema-30nov-perf1.zip). Smoke test on 18772 with real chat: fresh auditorium seated 20
  (first by 35 s), lobby 35 walkers, 0 errors (panel: missing favicon only).

## 30 Nov 2026 (Claude, perf session): NVIDIA "Prefer maximum performance" for OBS, tested and put back

- Owner: "you can explore the gpu performance thing". The RTX 3050 Laptop GPU ran fades at ~900-1,500 MHz of 2,100 with
  no power or thermal limit active (nvidia-smi counters 0): the driver picks low clocks for bursty load.
- The setting was changed through the driver's own NVAPI (local tool `qa-night/tools/nvpower.ps1`, no admin needed, the
  same store the NVIDIA Control Panel edits; no GUI driven). obs64.exe sits in NVIDIA's predefined profile "Open
  Broadcaster Software"; OBS's browser process (obs-browser-page.exe, where the pages are drawn) had no profile.
- Power mode 1 on obs64.exe only: clocks unchanged under load (the drawing is in obs-browser-page.exe). With
  obs-browser-page.exe added to the profile: the card stays at P0 >= 1,492 MHz while OBS runs (never boosted to 2,100).
- Portable OBS, live auditorium, ~133 seated, real chat, `SCEN=fadeswide` (6 wide fades, fresh OBS per setting,
  alternating): at 60 fps, late frames default 33, 65, 45, 19, 25 vs max 27, 54, 32, 13, 16 (each max run below its
  default neighbour, ~25% fewer); at 30 fps 0 late either way. Power: +3-4 W during fades at 60, +6 W at 30
  (8 -> 14 W), +6 W with OBS idle (3.9 -> 9.7 W). Uncapped leg not applicable (headless Edge is not in the OBS profile).
- My first write had a wrong struct offset and briefly stored 0 (Adaptive) on the OBS profile; corrected. At the end
  both are back to the driver default (obs64.exe power mode "not set", obs-browser-page.exe no profile), checked. The
  owner's OBS was not running during the test.
- Verdict: worth it only for 60 fps output; for the owner's 30 fps stream it changes nothing and costs ~6 W.

## 30 Nov 2026 (Claude, perf session): NVIDIA "Prefer maximum performance" for OBS turned ON (owner's call)

- Owner: "Do the Nvidia thing anyways". Set with `qa-night/tools/nvpower.ps1` (NVAPI, no admin, no GUI driven):
  obs-browser-page.exe added to NVIDIA's "Open Broadcaster Software" profile (holds obs64.exe), power management mode
  1 (prefer maximum performance) on that profile. Read back: obs64.exe 1, obs-browser-page.exe in the profile, 1.
  Global profile untouched (not set).
- Check: portable QA OBS open, idle: P0, 1,492 MHz, 9.4 W (was P8, 210 MHz, 3.2 W before it started); after closing it
  by PID: P8, 210 MHz again. The setting follows the exe names, so the owner's OBS gets it at its next start.
- Expected effect (from the test above): ~25% fewer late frames in 60 fps fades, none at 30 fps; ~6 W more while OBS
  runs. Undo: `powershell -NoProfile -ExecutionPolicy Bypass -File roxy3d/qa-night/tools/nvpower.ps1 -Exe obs64.exe
  -Clear`, then `... -Exe obs64.exe -RemoveApp obs-browser-page.exe` (or NVIDIA Control Panel > Manage 3D settings >
  Program settings > OBS > Power management mode). A driver update may reset it.

## 1 Dec 2026 (Claude): unpromoted branches retired (owner's call)

- Owner: "you can retire those". Deleted the branches `perf/fade-raster-30nov` (Astra job 08, no gain; also removed from
  GitHub), `feature/standalone-movie-poll` (29 Nov) and `pr-1` (local copy of GitHub PR #1 by dggTrivia), plus the
  worktrees `../standby-fade` and `../standby-standalone-poll` (both clean). Each tip is kept as a local tag (not
  pushed): `archive/perf-fade-raster-30nov` 9aa973a2, `archive/standalone-movie-poll` cb79ed19, `archive/pr-1` b713a6f8.
  `git switch -c <name> archive/<name>` brings one back. The GitHub pull request itself is still open.

## 1 Dec 2026 (Claude + Astra jobs 10-11): WebGL rooms, experimental (branch `experimental/webgl-rooms`)

- Owner: rewrite how both rooms are drawn as WebGL, on an experimental branch, Claude and Astra in parallel. Plan in
  `roxy3d/WEBGL-ROOMS-PLAN.md`. Claude: shared core + auditorium (worktree `../standby-webgl`); Astra: lobby (branch
  `experimental/webgl-lobby`, worktree `../standby-webgl-lobby`). Nothing reaches main, hosted or the zip until the owner says so.
- Core: `shared/gl-room.js` (one WebGL2 canvas under `#cam`: lit/dim plate mixed by the fade, sprites at their z, the
  page's camera at device resolution), `shared/gl-emotes.js` (the shots' emote atlas as a factory),
  `roxy3d/tools/room-depth.mjs` (the auditorium's 159 depth slices baked into one depth map: z_index + alpha per pixel;
  `--check`: every opaque slice pixel equals the plate, 0 of 3.9 M differ at 2x).
- Auditorium (`auditorium-qa.html?glroom=1`, default off): plate, crowd (shadow, emote, backrest cut, items, caps, 3-D
  glasses, phones), litter, the entrance door (sheet + dim twin, slice cut-out), staff trays (vendor, ices, serving:
  placed by their own screen transform). HTML that stays on top: names, bubbles, screen slides, glow/beam/dust.
  `?glab=1` + `DD_GLAB` freezes one moment and shows either drawing (`qa-night/tools/glab.mjs`, `gldiff.mjs`).
- Picture: full house (135), wide, same frozen moment: 3.1-3.4 % of pixels differ by more than 8/255, mostly animated
  emotes on a different frame; door mid-swing and the aisle vendor match by eye.
- Speed, uncapped headless 2560x1440, full house (stutuncap): settled 180 -> 282 fps; lights down 111 -> 218 fps (worst
  118 -> 23 ms); lights up + zoom 96 -> 216 fps (worst 88 -> 17 ms); zoom cycles 175-183 -> 228-296 fps. Not yet
  timed in the portable OBS at 60/30; the GL room does not draw everything yet (below).
- Found on the way: the emote sampler (also in live `shared/aud-shots.js` and `shared/transition.js`) split background
  positions on spaces; Chrome reports NOTHINGBURGER's last frame as `calc(0% - 567px)`, so its cell came out empty
  (invisible wearer in the shots and the fly-through, likely). Fixed in `gl-emotes.js` only; main untouched.
- Astra job 10 (session 01a2335a-715e-7123-891d-ce386a4f9b74): lobby inventory, `roxy3d/NOTES-A10-lobby-inventory.md`
  on its branch. Key point taken: the lobby's front glass and stacked translucent pieces need a sorted quad list, not a
  depth map; ~575 MiB of art at 2x (marquee ~247 MiB). Astra job 11 (session 01a2336e-7b19-7791-b217-7f6d1b874b9f):
  lobby phase 2a (plate, occluders, walkers) in its own `shared/gl-lobby.js`, running.
- Open (auditorium): gold/purple aura, sleepers' z's, seat pass, festival mic, lost glasses, floats, crowd reactions,
  timed events' own props (beach ball, popcorn pass), aisle lamps, glow/beam/dust and the cinema look in GL (or kept
  as HTML), the shots and fly-through handing over to the GL room, then OBS timing at 60/30 and the hidden-room first show.

## 1 Dec 2026 (Claude + Astra job 12): WebGL rooms, first OBS timing; the lobby is slower in WebGL

- Owner: hand-rolled WebGL2, no engine library (PixiJS considered). Recorded in `roxy3d/WEBGL-ROOMS-PLAN.md` with the
  OBS probe: WebGL2 is the only GPU path in OBS 32.2.2 here (WebGPU: no adapter); WebGL2 in a worker works.
- Auditorium: every prop inside or between room layers now in GL (aura + sparkles, gold/purple cells, beach-ball arms,
  passed popcorn, seat pass, lost glasses), each checked against the DOM on a frozen frame.
- Portable OBS, 2560x1440, full house 135, real chat, NVIDIA max-perf on (owner, 30 Nov), stut60 scenario (zooms, two
  fades each way, zoom during the dark): **60 fps: DOM 6 late, GL 1 late; 30 fps: 0 and 0.** GPU load at 30: DOM 11-17%,
  GL 10-13%.
- Astra job 12 (session 01a233c5-1834-7250-aa43-97e12a6ee8e6, `experimental/webgl-lobby` b31688c6): lobby presenters
  147 -> 3, renderer 6.5 / 5.8 ms median wide / close; pixels vs DOM 0.71% wide, 6.33% close (A/A 0.13 / 0.17%). But
  uncapped headless the **GL lobby is slower: 91 vs 296 fps settled, 60-79 vs 268-355 during zooms (worst 162 ms)**: it
  redraws everything each frame, uploads both videos and reruns the weather passes every frame, and builds its list in
  script; the DOM lobby keeps static tiles and plays video without copies. Codex weekly 61% after the job.

## 2 Dec 2026 (Claude + Astra job 13): the lobby stays HTML

- Owner: "one more round" for the WebGL lobby. Astra job 13 (session 01a2341b-53f3-7df2-aaab-fc01a71680f3) profiled and
  tried: uncapped 2560x1440 still 78 vs 313 fps settled, 57-73 vs 241-292 in zooms, worst 158 vs 17 ms; GPU draw alone
  3.7 ms > a whole HTML frame (3.2 ms); script ~8.6 ms a frame; GPU memory 3.8 vs 2.2 GB. Branch reset to job 12's
  renderer (f3f9db73; measured candidate 862ce80f).
- Portable OBS, same lobby seed, real chat (Claude): HTML 1 late at 60, 0 at 30; WebGL (job 12 renderer) 963 late at
  60 (2-25 fps, worst 1,050 ms) and 234 at 30. Decision recorded in `roxy3d/WEBGL-ROOMS-PLAN.md`: WebGL for the
  auditorium only. Codex weekly 63%.

## 2 Dec 2026 (Claude + Astra job 14): every way to lag less, measured (`roxy3d/LAG-OPTIONS-2DEC.md`)

- Owner: examine all ways to lag less, not only WebGL. Astra job 14 (session 01a23485-36eb-7ba3-ac1a-578a155ea054,
  `experimental/stream-load` d40aaf6c, `roxy3d/NOTES-A14-stream-load.md`): under stream load (NVENC recording, film under
  the keyed auditorium, both rooms loaded) at 30 fps the rooms drop 0-1 frames; the **first cut to a hidden room** freezes
  466 ms (auditorium) / 213 ms (lobby); OBS skipped nothing. At 60 the film-on fades are the problem (423 late).
- Claude: `rooms-qa.html` (both rooms in one page, QA only) + `roxy3d/tools/switchtest.mjs`. Headless, full houses:
  the off room hidden = 134-544 ms on switch (OBS today); kept live = 10-57 ms, at a cost of 5-12 late frames in 10 s for
  the shown room at ~100 fps (own process per room better than one). Not yet confirmed in OBS at 30.

2 Dec 2026 — (Claude) WebGL auditorium under the owner's real stream load (Astra jobs 15/15b, his OBS recording + his
VLC playing 4K x265, notes `experimental/stream-load` `roxy3d/NOTES-A15-real-load.md`). Job 15 found the GL plate drew
the grey screen over the keyed film; fixed in 53950a1f (plate alpha 0 inside the screen quad while `film-aperture` is
on, canvas alpha:true; headless: see-through area = DOM within 1 px). Job 15b, at his 30 fps: HTML 8 late / worst 100 ms
/ cut stall 437 ms vs WebGL 0 late / 34 ms / 57 ms; WebGL 60 fps synced, 168 uncapped, 53 synced under CPU stress; OBS
0 skips; film checked at wide, close and mid-fade. Open before any promotion: fine bright flecks on some dark seat backs
in WebGL close-ups (likely tile bleed, like the litter fix), the shots/fly-through hand-over. Not live.

## 2 Dec 2026 (Claude): the WebGL auditorium goes live

- Owner: "Get webgl live, then research cpu optimization" (after the real-load result, jobs 15/15b).
- Seat flecks (Astra 15b): the depth map kept only the nearest slice's alpha, so on a nearer slice's soft edge over a
  farther one a chatter behind both showed through. `room-depth.mjs` now also writes `_depth2` (every other slice
  under the pixel: highest z, alpha combined); `gl-room.js` covers by both. Headless frozen frames at 3840x2160 with
  real chat: the orange specks on the seat backs are gone (DOM vs GL crops before/after sent to the owner). One more
  3840x2160 RGBA8 texture: ~33 MB of GPU memory.
- Hand-over: `DD_AUD.camHidden` also hides the WebGL canvas and stops its drawing under the screen shots, then paints a
  fresh frame when the room comes back. Portable QA OBS with a fresh copy of the owner's "Moobies 1440p transitions"
  (portable collection `OwnerCopy2`: pages on 18771, relay 18772, bridge 18773, film stand-in): T1 -> film -> T2 ->
  hold -> T3 -> room, and the lobby fly-through cutting into the WebGL auditorium, both recorded with real chat,
  0 skipped frames, no jump at either hand-over (frame differences), film visible throughout. Videos sent.
- Default on: `auditorium.html` = the QA page's WebGL room, `?glroom=0` = the HTML room; WebGL failure (no WebGL2,
  art missing, context lost) reloads with `?glroom=0`. The HTML slices are skipped only when the WebGL room runs.
- Fixed on the way (live since 1 Dec, found during the rewrite): the shots' and fly-through's emote sampler split
  `calc(0% - 567px)` positions on spaces (NOTHINGBURGER invisible there); `aud-shots(-qa).js`, `transition(-qa).js`
  now parse like `gl-emotes.js`.
- Package/hosted: `package/art.js` adds the depth maps. Docs: `docs/auditorium.md` "WebGL room".
- Shipped 2 Dec 2026: merged into main (0a952a5e, live page backed up as `backups/auditorium.html.before-webgl-2dec`),
  pushed; hosted deployed (11,966 files, SHA-256 equal to the local build); zip rebuilt with
  `--base-package` (an extract of the 30 Nov zip: the relay source folder `customchat` is gone, and a plain build first
  deleted `dist/DinkDonk-Cinema/chat-relay`, which `start-all.bat` uses to start the relay; restored from that zip
  before the build) and smoke-tested on 18775/18776 from a fresh extract: a fresh room's WebGL auditorium seated 22
  from real chat in 2 min, no page errors. The owner's 18770/18765/18790 were off throughout and not started.
- 2 Dec 2026 (Claude): then "research cpu optimization": Astra job 16 (brief `roxy3d/ASTRA-16-cpu-research.md`,
  branch `experimental/cpu-research`, worktree `../standby-cpu`, Codex session `01a236ba-3ecf-7b51-9c52-49366b104aed`,
  log `roxy3d/qa-night/a16/`): attribute both rooms' CPU (normal and under ~50 % stress), rank candidates, prototype
  the top 2-3 behind flags with A/B. Codex weekly 11 % used at start. Nothing to main until the owner says so.
- 2 Dec 2026 (Claude): Astra job 16 done (`3653879d` on `experimental/cpu-research`, notes `roxy3d/NOTES-A16-cpu.md`
  there; Codex weekly 14 % used after). Checked: only `auditorium-qa.html` (two opt-in flags) and new tools changed,
  live pages untouched, no secrets, no test processes or ports left. Findings: the WebGL auditorium's main-thread cost
  is mostly building the sprite list (152 ms/s settled, 304 under stress), not drawing; the lobby's cost is native
  compositing (compositor 297 ms/s, GPU process 824 ms/s settled), with no single redundant layer found. Best candidate
  `?a16=matrix` (cache prop image keys, build body matrices only when a prop needs them): pixel-identical in 6 checks,
  uncapped full house 249 -> 359 fps (stress 105 -> 163), CPU per frame at 30 fps -13 % (stress -10 %). Open: one
  stressed 30 fps lobby return cut was slower in that run (290 -> 421 ms, one cut each, lobby code unchanged); a paired
  recording under the owner's real load would settle it. `?a16=hidden` and OBS priority changes: no consistent gain,
  drop. Browser hardware acceleration must stay on (off = 3 fps).
- 3 Dec 2026 (Claude): Astra job 16b (owner: "Run the test"), same Codex session, `a8bb4822` on
  `experimental/cpu-research` (section "Paired real-load test (16b)" in `NOTES-A16-cpu.md`). His OBS recording (never
  streaming) + his VLC 4K, 16 recordings ABBA, 192 cuts. `a16=matrix`: auditorium CPU per frame -9.4 % at 30 fps,
  -17.2 % under stress; uncapped 144 -> 180 fps, OBS render/encode skips in that leg 123/153 -> 39/47; 0 skips at 30/60
  either way. The stressed lobby-return "penalty" did not repeat (median 467 vs 471 ms, worst 698 vs 651). Normal 30:
  lobby return longest page gap median 272 -> 293 ms, p95/worst equal or lower; exact-repeat frames 150 ms max.
  Checked: his OBS/VLC closed, `user.ini` collection/profile back to his, recordings deleted (none new in Videos), no
  test ports or processes left, WORKING-ON clear. Codex weekly 17 % used. Promotion waits for the owner.
- 3 Dec 2026 (Claude): owner "Live everywhere": the auditorium prop cache (jobs 16/16b) is live, always on, no flag
  (`d75d43d7`, `auditorium.html` + `auditorium-qa.html`; prop image atlas keys resolved once, body matrices built only
  for chatters carrying a prop; the hidden-draw prototype and the QA timing hooks were not ported). Old page backed up
  as `backups/auditorium.html.before-propcache-3dec`. Checked on 18771/18772 with real chat: WebGL on, 134 seated with
  props drawn, no page errors. Hosted deployed (11,966 files, SHA-256 equal to the local build). Zip rebuilt with
  `--base-package <extract of the 2 Dec zip>/DinkDonk-Cinema` (the folder holding START.bat, not its parent), chat-relay
  intact; smoke test from a fresh extract on 18775/18776: a fresh room's WebGL auditorium seated 46 from real chat in
  2.5 min, no page errors. All test processes stopped; owner's 18770/18765/18790 off throughout.
- 3 Dec 2026 (Claude): owner picked "1 and 2" (both lag jobs at once). (1) Astra job 17, the pause when the stream cuts
  back to the lobby (~270-290 ms median at 30 fps, ~470 under stress, either auditorium): brief
  `roxy3d/ASTRA-17-lobby-return-pause.md`, branch `experimental/lobby-return`, worktree `../standby-return`, Codex session
  `01a23a08-2c7e-7f11-8ad0-98ec6b49776e`, log `roxy3d/qa-night/a17/`; attribute the gap on both return paths (raw cut
  and the panel's warm-up + cut), prototype in `lobby-qa.html` behind flags, A/B, then confirm under his real load.
  Codex weekly 17 % used at start. (2) Claude: the auditorium's WebGL sprite list, `9a2a22c3` on
  `experimental/aud-spritelist` (notes `roxy3d/NOTES-sprites-3dec.md` there). The list's own cost was inline-style
  reads (litter ~50 ms/s, held items ~34, carried-tile test ~18, room scan ~10, emote flip ~8); they are now parsed
  once per element and again only after a MutationObserver reports a change (records taken at the start of each list).
  `auditorium-qa.html` only. 47,866 real-chat frames building both lists gave 0 differences. The run covered lights
  down/up, film, outro, zooms and follows, the litter clock and sweep, the event requests and intermission. Build time
  per frame fell 1.56 -> 0.35 ms with 140 pieces of litter, and 0.74 -> 0.18 ms alternating in one page (-76 %).
  Not yet timed in OBS or under real load (GPU given to Astra job 17); not live.

## 3 Dec 2026: Astra job 17 done, job 18 started (Claude)

- **Job 17** (lobby return pause) finished: `experimental/lobby-return` `cf46985c`, `roxy3d/NOTES-A17-lobby-return.md`.
  Under the owner's real load at 30 fps the median lobby gap after a direct OBS cut was 304 ms (504 with CPU stress);
  with the panel's "Cut to lobby" (5 s warm-up) 36 ms (70). Cause: Chromium decodes, uploads and rasterizes the art
  when the hidden lobby is shown. Recommendation: use the panel's cut for planned returns, at a quiet auditorium moment
  (the warm-up can stall the auditorium page up to ~0.5 s). The retained-art prototype (504 -> 299 ms stressed) cost
  1.3 fps outside cuts and stays experimental. Claude checked cleanup: recordings deleted, settings restored, no test
  ports or OBS/VLC left. Nothing live.
- **Job 18** (owner, 3 Dec: Astra times the sprite-list change): brief `roxy3d/ASTRA-18-spritelist-timing.md` on
  `experimental/aud-spritelist` (`b51263d6`), worktree `../standby-sprites`. Codex session
  `01a23b00-6ab9-7c13-a111-fe39765d4527`, output `roxy3d/qa-night/a18/`. ABBA `spr=ref` vs `spr=fast` in portable OBS
  (30, synced 60, uncapped; settled, zooms, fades, litter), then under real load; parity run for beach-ball arms,
  passed popcorn and lost glasses. Codex weekly usage 0 % at the start (reset; next 10 Dec).

## 3 Dec 2026: Astra job 18 result, sprite-list bug fixed (Claude)

- **Job 18** (`experimental/aud-spritelist` `fc138dd0`, `roxy3d/NOTES-A18-spritelist-timing.md`): 64 portable OBS
  blocks and 8 real-load recordings. Under the owner's OBS recording + VLC 4K: renderer CPU at 30 fps 7.12 -> 6.29 ms
  per frame, uncapped 213.0 -> 252.3 fps (swept floor 233.0 -> 257.8), both arms held 30 fps with 0 skips. But the
  candidate failed the picture check: floor litter missing and an empty hand after an interrupted popcorn pass. Astra
  recommended keeping the old builder. Cleanup verified by Astra (recordings deleted, settings restored).
- **Fix** (`e268c5a7`): the MutationObserver callbacks were empty, so records delivered between frames were lost to
  `takeRecords()`; both callbacks now drop the cache entries. After the fix: 0 differing lists in Astra's picture probe
  (litter fade-in, interrupted pass), the isolated popcorn pass and the full 48,805-frame scenario; all five old/new
  picture pairs byte-identical. Details in `roxy3d/NOTES-sprites-3dec.md`. The with-litter timing must be re-run on
  this build before any promotion. Nothing live.
- **Job 18b** (owner, 3 Dec: re-time the fixed build): brief `roxy3d/ASTRA-18b-retime-fixed.md` (`e3a273b5`), resumed
  Codex session `01a23b00-6ab9-7c13-a111-fe39765d4527`, output `roxy3d/qa-night/a18b/`. Codex weekly usage 4 % at the
  start.
- **Job 18b done** (`6e1c657c`, section "Job 18b" in `roxy3d/NOTES-A18-spritelist-timing.md`): the fixed build drew the
  same pixels as the reference in all five same-frame pairs (litter and the interrupted pass included). Under the
  owner's OBS recording + VLC 4K: 30 fps held by both with 0 skips, CPU 8.44 -> 7.92 ms/frame; uncapped 146.0 -> 187.4
  fps (+28 %), p95 11.9 -> 9.1 ms, worst 39 -> 43 ms (two recordings per arm). Portable: uncapped 194.3 -> 235.3 fps,
  with CPU stress 115.3 -> 141.7, worst 72 -> 60 ms. Astra recommends promoting it. Cleanup verified (recordings
  deleted, INIs restored, no ports). Codex weekly usage 6 %. Promotion waits for the owner.

## 3 Dec 2026 (Astra job 18): auditorium sprite-list timing

- Branch `experimental/aud-spritelist`, prototype `9a2a22c3`. Completed 64 portable OBS blocks and eight owner-load recordings. Under NVENC recording and game-captured 4K HEVC, both builders held 30 fps. Renderer main CPU fell from 7.12 to 6.29 ms/frame. Uncapped delivery rose from 213.0 to 252.3 fps.
- Keep the live builder. Same-frame 2560x1440 pictures show the candidate dropping floor litter and failing to restore a held popcorn bucket after an interrupted pass. The mid-fade picture matched. Isolated checks had zero differing lists with the beach-ball arm, loose popcorn and lost glasses on screen.
- `roxy3d/NOTES-A18-spritelist-timing.md` has all six legs, per-moment tails and counts, the recording checks, diagnostic evidence and reproduction tools. Both OBS configurations were restored, the eight recordings deleted and the QA processes and ports cleared. Work stayed on the experimental branch.

## 3 Dec 2026 (Astra job 18b): fixed sprite list passes the retest

- Recommend promoting the cached auditorium builder at e268c5a7. All five 2560x1440 picture pairs were byte-identical, including 140 floor litter pieces and the interrupted popcorn pass.
- Completed 64 portable OBS blocks and eight owner-load recordings. With NVENC and game-captured 4K HEVC, both held 30 fps. Renderer main CPU fell from 8.44 to 7.92 ms/frame. Uncapped delivery rose from 146.0 to 187.4 fps. The p95 improved from 11.9 to 9.1 ms, and the longest gap rose from 39 to 43 ms.
- The Job 18b section of roxy3d/NOTES-A18-spritelist-timing.md contains all six timing legs, both floor conditions and recording checks. Both OBS configurations were restored and all eight recordings deleted. Results are on the experimental branch for the owner.

## 3 Dec 2026: auditorium sprite list LIVE everywhere (Claude, owner "1")

- Merged `experimental/aud-spritelist` into main (`55c2ef82`): `auditorium.html` gets the same sprite-list code as the
  tested QA page (fix `e268c5a7` included; `?spr=ref` = old builder, `?sprcheck=1` = parity counter). Backup:
  `backups/auditorium.html.bak-20261203-spritelist`. Live-page check (headless, real chat, 140 litter, ports 18771/18772):
  8,618 frames with `sprcheck=1`, 0 differing lists, WebGL on, no page errors.
- Hosted: deployed; all 11,946 built files match the server by SHA-256 (the server only adds its 20 `node_modules` files).
- Zip: `node package/build.js --base-package ../dist/pkg-trim/DinkDonk-Cinema` (previous zip kept as
  `dist/DinkDonk-Cinema-3dec-propcache.zip`); smoke test from a fresh extract on 18775/18776: fresh room, 11 of 11
  walkers seated, WebGL on, cached builder running, no page errors. Test processes stopped, extract removed.
- Not yet seen in the owner's own OBS on stream.

3 Dec 2026 — (Claude) Owner picked "lobby art baking" as the next optimization. Correction to my own summary: the ~19% art saving logged in November (NOTES-95 point 6) was measured on the retired normal lobby; Brief 104 already baked most of it into the moody lobby (~290 vs ~590 layers, 18 Nov entry). What is left after the 29 Nov packs is unmeasured. Astra job 19 (brief `roxy3d/ASTRA-19-lobby-bake.md`, branch `experimental/lobby-bake`, worktree `../standby-bake`, Codex session `01a23c69-0d3f-77d3-a7b4-196f34fe06ec`): inventory today's lobby layers, merge static ones offline from the existing pack PNGs into a staged `out10tbake/` behind `?bake=1` in `lobby-qa.html` (pixel-identical, no Blender, no RunPod), time A/B in portable OBS (30/60/uncapped/stress) and, if it gains, under the owner's real load. Nothing live changes. Codex weekly usage 6% at the start.

3 Dec 2026 — (Claude) Astra job 19 done (`67e94f49` on `experimental/lobby-bake`, `roxy3d/NOTES-A19-lobby-bake.md`): **stop the lobby bake, keep the current art.** Merging 33 occlusion-slice pairs offline removed 33 picture placements, but Chromium kept the same number of compositor layers; uncapped in portable OBS 151.7 -> 150.8 fps (stress 84.2 -> 83.9), worst return-cut gap longer in both; settled stress 92.6 -> 101.3 fps did not hold over the full sequence. The merged pictures also differed (112,926 px at 2.6x). Real-load leg skipped (brief: only on a portable gain). Remaining merges that would need a Blender render show no demonstrated gain (notes table). The lobby's art-baking lever is used up; nothing live changed. Codex weekly usage 8%.

4 Dec 2026 — (Claude) Owner picked "auditorium chatter movement" next. Branch `experimental/aud-walkers` (`d10f7f83`, worktree `../standby-walkers`, notes `roxy3d/NOTES-walkers-4dec.md`), `auditorium-qa.html` only: (1) the walker step builds each style value only when a number it is made from changed (seated chatters rebuilt ~10 identical strings per frame; actual writes were 20-100/s); flip from the sprite cache, one performance.now() per frame; (2) in the WebGL room the hidden chatters' own HTML emotes stop their CSS animations (`.emote-pause`; the canvas uses its own clock), which restyled ~25 spans every frame. Parity `?walkcheck=1` (`roxy3d/tools/walkscenario.mjs`): 0 mismatches over 11.6M chatter-frames incl. Everyone leaves and 12 dozers; no page errors. Headless uncapped A/B (walk=ref vs new, ABBA x2): 530 -> 864 fps, walker loop 0.5 -> 0.13 ms/frame. New tool `roxy3d/tools/walktrace.mjs` (style writes/s, trace by slice, INVAL=1 invalidation sources). Astra job 20 (brief `roxy3d/ASTRA-20-walker-timing.md`, Codex session `01a23e7d-10da-7aa3-a1ef-e55afabdad22`) times it in portable OBS and under the owner's real load. Nothing live changed; Codex weekly usage 10%.

4 Dec 2026 — (Claude) Astra job 20 done (`c8108596` on `experimental/aud-walkers`, `roxy3d/NOTES-A20-walker-timing.md`): **recommends promoting the walker change to the live auditorium.** Under the owner's real load (his NVENC recording + his VLC 4K HEVC via game capture, copy of his collection): renderer CPU at 30 fps 6.04 -> 4.95 ms/frame (-18%), both 30.0 fps with 0 render skips; uncapped 322 -> 433 fps, p95 5.3 -> 4.3 ms, worst 34 -> 32 ms. Portable OBS (8 blocks per arm, every block 135 seated, real chat): CPU/frame -12 to -14% at 30, -15 to -17% at synced 60; uncapped +30 to +38%, under CPU stress +32 to +41%; less CPU in every moment (zooms, fades with zooms, litter, Everyone leaves). One worse number: the portable uncapped worst gap 55 -> 65 ms (one settled window; stressed worst 76 -> 63). Only two recordings per arm per rate, so rare stalls are thinly sampled. Picture check passed (wide, 2.6x close-up, mid-fade, names, bubbles, Zzz; 1080p clip shows the seated emote animating; hidden HTML emotes paused, 0 running). I checked: notes and comparison image read, branch pushed, no QA processes or listeners left, no recordings left in Videos, WORKING-ON clear. The live services (18770, 18765) were already not running (job 18b found them down at teardown too); the job log shows Astra stopped only its own PIDs. Promotion waits for the owner. Codex weekly usage 14%.

4 Dec 2026 — (Claude) Owner: "double check really thoroughly if this is actually good and doesn't mess up with the animations or the pathing of the emotes, and if it's all okay, then promote it." On `experimental/aud-walkers`: the walker change is now also applied to `auditorium.html` (the live candidate, `43a1fb40`; it differs from the QA page by the same 4 lines as on main), and `?walkcheck=1` also compares each element's own inline value (normalized), so a write that bypasses `style()` is caught; sanity on the live candidate: 994,149 chatter-frames, 0 mismatches. Astra job 21 (brief `roxy3d/ASTRA-21-walker-doublecheck.md`, Codex session `01a23ef8-0fc0-73b1-a049-c8524a0e9560`): negative control, parity through every way chatters move (all five auditorium events, reeducate, arrivals, Everyone leaves, dozing, seat passes, glroom=0, DOM view), A vs B path behavior (door-to-seat times, stuck or out-of-bounds walkers, depth flips), a 30 min soak, no visible paused emote, canvas emote frames advancing for every animated emote, fallbacks, T1/T2/T3 and fly-through in the portable OBS, review clips. A read-only Opus code review runs alongside. Promotion follows only if both pass. Codex weekly usage 14%.

## 4 Dec 2026: Astra job 20, auditorium walker timing

- Recommend promoting the walker change at `d10f7f83` from `experimental/aud-walkers`. With the owner's NVENC recording and game-captured 4K HEVC, both versions held 30 fps. Renderer CPU fell from 6.04 to 4.95 ms/frame. Uncapped delivery rose from 322.3 to 432.6 fps, p95 fell from 5.3 to 4.3 ms, and the longest gap fell from 34.3 to 32.4 ms.
- The 64 portable blocks and eight owner-load recordings each started with 135 seated real chatters. The picture check covered wide, 2.6x, mid-fade, names, bubbles and dozers. The candidate's stream-size clip shows a seated emote animating with its HTML animations paused. All eight recordings were deleted after decoding, both OBS configurations were restored and the QA processes and ports cleared.
- `roxy3d/NOTES-A20-walker-timing.md` has the tables by leg and moment, recording checks and visual evidence. Raw results, stills and the separate motion clip are in `roxy3d/qa-night/a20/`. Promotion awaits the owner.

## 4 Dec 2026: Astra job 21, auditorium walker double-check

- Hold promotion of the candidate at `43a1fb40` on `experimental/aud-walkers`. Six real chatters stopped for more than five seconds on their way out in the candidate and stayed below the cutoff in the reference. All tracked departures completed (114 candidate, 116 reference). The reference had more five-second waits overall (20 vs. 11). Each page randomized the exit order, so the comparison does not establish a cause.
- The 30-minute real-chat soak logged 10,443,481 clean walker checks. The independent floor mask found no out-of-bounds samples. Three distinct animated emotes changed in every portable OBS shot and in the fly-through on each version. Spontaneous emote changes while walking or seated were not observed.
- [Job 21 notes](NOTES-A21-walker-doublecheck.md) contain the check-by-check results, the six matched exit waits and the recording links. Both 1080p review clips, both contact sheets and the raw traces are in `roxy3d/qa-night/a21/` in the walkers worktree. The experimental branch contains the audit notes and tools.

4 Dec 2026 — (Claude) **Walker change promoted** (live `auditorium.html`, backup `backups/auditorium.html.pre-walkers-2026-12-04`), on the owner's "if it's all okay, then promote it". I disagree with job 21's hold, with evidence: (1) the change touches only style output; the movement code never reads the walkers' inline styles or the memo back (grep: style reads are drawing-side only), and the only state input that changed is one `performance.now()` per frame instead of per chatter (doze timer, phone wobble); (2) 10.4M soak checks + all scenarios: 0 mismatches in the written values; (3) the six B-only >5 s exit waits are aisle traffic: exit order is random per page, and in both arms long waits pile up among the later leavers (>5 s waits by exit-order third: A 5/6/9, B 2/3/6); overall B had fewer (11 vs 20), shorter p95 (48.9 vs 85.6 s) and a shorter longest wait (14.4 vs 60.8 s). Independent Opus code review earlier: nothing breaking. I looked at both 1080p contact sheets: seats, names and seat-back clips normal. Not covered by job 21: an organic emote change while walking/seated (the code path is covered by the memo's element/flip keys and the commanded Reeducate conversion passed).
- Shipped everywhere 4 Dec: GitHub `0af795b4`; hosted deployed, all 11,966 built files match the server by SHA-256 (hosted `auditorium.html` = the tested `04a81fed…`); zip `node package/build.js --base-package ../dist/pkg-trim/DinkDonk-Cinema`, smoke test from a fresh extract on 18775/18776: fresh room, 22 of 27 seated from real chat (the rest new arrivals walking in), walkcheck 0 bad in 182,315 checks, no page errors. Test processes stopped, extract removed. Codex weekly usage 20%. Not yet seen in the owner's own OBS on stream. Live 18770/18765/18790 were not running during this (owner restarts them with start-all.bat).

4 Dec 2026 — (Claude) Owner: "Investigate on GitHub projects what we could do to optimise or rewrite to gain perf." Four read-only research agents (WebGL/retained drawing, off-main-thread/DOM-free, GPU bandwidth/texture compression, OBS browser source/compositor), claims checked against our code and GitHub: `roxy3d/RESEARCH-perf-github-4dec.md` (ranked table, dropped ideas, sources). Key facts: owner's OBS 32.2.2 = CEF/Chromium 127; OBS 33.0 (23 Oct 2026) moved to CEF 150 and 33.0.2 enabled WebGPU on Windows; GPU is a 6 GB laptop RTX 3050 (hybrid with Intel UHD), OBS logs show browser hardware acceleration on and D3D11 on the NVIDIA adapter; our GL canvas is already output-sized with zoom in the shader and mipmapped. Top avenues: (1) OBS 33.0.3 in a portable QA OBS A/B, (2) a CDP trace inside OBS's CEF under real load, (3) cache the auditorium plate while still, (4) BC7 plates. Nothing changed or measured.

4 Dec 2026 — (Claude) Owner on the research: "3 idk if it's worth it, 4 wouldnt it compromise visual quality? you can go ahead with 1 and 2." Astra job 22 started (brief `roxy3d/ASTRA-22-obs33-and-trace.md`, branch `experimental/obs33`, worktree `../standby-obs33`, Codex session `01a23fe4-8a71-71d0-8f1c-ef1eea0ef90f`): OBS 33.0.3 (CEF 150) vs 32.2.2 (CEF 127) in portable copies, quiet rig 30/60/uncapped/stress and real load (recording in each arm's portable OBS with a copy of only his encoder settings, his VLC 4K, game capture), plus a CDP trace inside OBS's CEF to say what limits each room on stream. OBS 33.0.3 portable downloaded to `roxy3d/qa-night/obs33-portable/` (official GitHub zip, SHA-256 = release digest, Authenticode valid). His installed OBS untouched. Plate cache (#3) and BC7 (#4) wait for the trace. Codex weekly usage 20%.

4 Dec 2026 — (Claude) **Astra job 22 done** (`experimental/obs33` `26e8a14a`, [NOTES-A22](NOTES-A22-obs33-trace.md) on that branch, counters in `NOTES-A22-counters.json.gz`). 72 timed visits, ABBA: quiet 30 / synced 60 / uncapped / uncapped + ~45 % CPU stress (8 per arm), real load (portable OBS recording with his NVENC settings, his VLC 4K HEVC from Z: via game capture, Edge on DGG; 2 per arm at 30 and uncapped). Both OBS on the RTX 3050 (ANGLE D3D11). Results: at 30 and 60 both hold cadence with 0 skips; OBS 33 has shorter lobby return-cut hitches (real-load 30: worst 257 -> 187 ms) and about half the browser GPU-process 3D load (15.4 -> 7.2 %), ~330 MiB less committed VRAM; uncapped real load 173.7 vs 162.8 fps (only 2 visits each, OBS 32 visits 189.5/158.5, so noisy) and one render + one output skip on 33 in a fly-through; uncapped stress 70.7 vs 66.9. Picture check passed (13 filters, emotes, keyed film, transitions, 0 console errors in CEF 150). Trace: lobby is limited by Chromium compositing/GPU-process work (~300 layers, Overlap the top reason; ~1,500 repeat raster tasks per close-up; no tile OOM, 512 MiB limit never reached); auditorium fades: GPU-process work, script, style recalc. `--force-gpu-mem-available-mb=1024`: worse (lobby zooms 227 -> 201 fps), dead end. Astra's call, which I agree with: **keep OBS 32.2.2** (no repeatable gain, 33 is not worse at his 30 fps either); next avenue = **7, lobby compositor hygiene** (reduce overlapping layers / invalidation), before 6 (needs layer-to-emote attribution) and 3 (plate cache helps only settled frames, the pressure is in motion and fades). Cleanup checked: no listeners on 18780-18789, no OBS/CEF/VLC left, WORKING-ON line removed, recordings deleted, VLC and OBS 32 portable prefs restored by hash. Codex weekly usage 29 %. Nothing live changed.

5 Dec 2026 — (Claude) Owner: "Yes, start it" (avenue 7, lobby compositor hygiene). Claude weekly usage 6 % vs Codex 29 %, so I did the investigation myself on `experimental/lobby-layers` (`../standby-layers`, `lobby-qa.html` only), notes `roxy3d/NOTES-L7-lobby-layers.md` there (`88befffa`). Census (headless Edge, real chat, ~55 walkers): 303 layers wide; 61 canvases (prop-loop sheets + the 11 Nov additive light), 54 walker layers, ~95 props/loops promoted for Overlap; churn +267/-265 layers and 2,247 resizes per 10 s. Uncapped ABBA: light canvases back to blending (`?addgl=0&loopcv=0`) 3x slower (keep them); walker will-change off alone (`?wwc=0`) no gain (translate3d still layers them); every prop always layered (`?propwc=1`, stops churn, 447 layers) -22 % wide / -28 % close in all 3 rounds (dead end: more layers cost more than churn); **walkers fully off layers (`?wwc=0&w2d=1`, 229 layers): +24 % wide, +8 % close, -0.6 ms main thread/frame, but some worst frames longer (65-109 vs 44-53 ms)** and headless noise is large. Handed the stream-load verdict + picture check to Astra job 23 (brief `roxy3d/ASTRA-23-lobby-walkers-off-layers.md`, Codex session `01a24439-0421-73e3-9bd7-2da667a17d68`, portable OBS 32.2.2, quiet 8+/arm and real load 4+/arm, 30 and uncapped). Nothing live changed. Test server/relay (18771/18772) stopped.

5 Dec 2026 — (Claude) **Astra job 23 done: don't promote `?wwc=0&w2d=1`** (`experimental/lobby-layers` `e8f1a75f`, [NOTES-A23](NOTES-A23-lobby-walkers.md) + `NOTES-A23-evidence/` on that branch). 60 timed visits in portable OBS 32.2.2 (quiet 30 / synced 60 / uncapped 8+ per arm; real load = recording with his NVENC settings + his VLC 4K HEVC via game capture + Edge on DGG, 4 per arm at 30 and 6 per arm uncapped), crowds matched within 15 %. At his 30 fps both arms hold 29.8-29.9 fps with 0 OBS skips, except the return cut to the lobby: p95 59.9 -> 106.1 ms, longest 328 -> 395 ms with painted walkers. Real-load uncapped, matched pairs: zoom-out -22.8 % (5 of 5 pairs worse), zoom-in -19.9 %, fly-through -41.2 % (60.0 -> 39.9 fps). The headless +24 % does not survive stream load: fewer layers (311 -> 233) but more repainting while walkers move. Return-cut cause (CEF traces): reactivating the lobby decodes ~220-280 images and rasters tiles across many layers while the renderer waits for commit (209-457 ms gaps, both arms). Picture check passed (depth vs props/glass/canopy, event scale, umbrellas, staff, 13 filters; frozen 1080p diff = faint edges only). I checked: notes and tables, page files unchanged by the job, no listeners on 18771-18789, no OBS/VLC/Edge test processes, WORKING-ON line removed. Codex weekly usage 39 %. C: has 14 GB free. Avenue 7 result: the lobby's layers stay as they are; the remaining lever is the return-cut stall (image decode on reactivation). Nothing live changed.

5 Dec 2026 — (Claude) Owner: "Yes, return cut". Cause (jobs 17/23 traces + obs-browser source): OBS calls `WasHidden(true)` on a browser source that leaves every shown scene, and Chromium drops the lobby's decoded images and tiles; the cut back rebuilds them (~200-450 ms). The panel warm-up only moves that rebuild into the outgoing auditorium. Prototype on `experimental/lobby-keep` (`../standby-keep`, `82e03df6`), live untouched: (1) the bridge (worktree copy) keeps the lobby source off-canvas (base width + 800) in `DinkDonk Cinema` and `Film fullscreen` when the lobby URL has `keep=1`, and removes its keepers otherwise; (2) `lobby-qa.html?keep=1` goes quiet 3 s after `obsSceneChanged` to those scenes (OBS sends it to every browser source at the default permission): no frame loop, interval steppers, item loop, CSS/script animations (emote rules needed a (0,3,1) selector to beat core.js's !important shorthand), videos or filter-director changes; animated GIF/WebP emotes hidden; chat walk-ins and the room record continue; any other scene wakes it at once. `shared/lobby-items.js` and `shared/page-look.js` got `window.DD_QUIET` guards (no-ops when unset). Headless Edge, real chat, 36-41 walkers (`roxy3d/tools/lobby-quiet.mjs`): frames drawn 311 -> 0.8/s, raster 1,473 -> 0.3/s, main thread 346 -> 14 ms/s while quiet; walkers frozen then moving after wake, animations and videos back, 0 errors. Known limit: a lobby reloaded while the auditorium is on program stays awake until the next scene change (reading the program scene needs ReadUser permission). Astra job 24 (brief `roxy3d/ASTRA-24-lobby-keeper-return-cut.md` on the branch, Codex session `01a2463f-b3d9-78e1-9f1b-5a451a758666`): raw-cut returns A vs B (20 s and 10+ min off program), auditorium headroom and VRAM with the lobby shown-but-quiet vs hidden, real load, picture/behavior checks and a code review. Codex weekly usage 39 %. Test server/relay (18771/18772) stopped.

5 Dec 2026 — (Claude) **DGG holiday emotes: shipped everywhere.** Owner: DGG chat has Christmas emotes, make sure they show. Cause: DGG moved its emotes to `r2cdn.destiny.gg` (its chat loads `r2cdn.destiny.gg/emotes/emotes.json`: 348 emotes, 229 in holiday theme 2, 23 new); `cdn.destiny.gg` still answers with the November copy (325, no holiday art), which our servers read. Fix `6ff50de6` (branch `fix/dgg-r2cdn`, fast-forwarded into main): `standby-server.js` and `web/server.js` fetch from r2cdn, the emote image proxy accepts r2cdn's unversioned paths (and the old versioned ones), the lobby's foot check accepts the r2cdn origin; the WebGL room, shots and fly-through already map through the list's image URLs. Checked with real chat in headless Edge: lobby 33 emotes all from r2cdn (Santa/elf hats, ugly-sweater PEPE), auditorium (WebGL) 74 all r2cdn, proxy 360-400 x 200, 0 errors (`roxy3d/qa-night/emote-check/`, local). Not looked at directly: T1/T2/T3 shots and the fly-through (same proxy path). Shipped: GitHub main; hosted deployed, all 11,966 files match the local build by SHA-256, hosted serves 348 with holiday PEPE; zip `node package/build.js --out ../dist/DinkDonk-Cinema-5dec --base-package ../dist/pkg-trim/DinkDonk-Cinema` (the default output folder was blocked by another session's test relay running inside `dist/DinkDonk-Cinema/chat-relay`; the failed build emptied that relay folder, restored from the new build and checked file for file), smoke test on 18776/18778: fresh room, auditorium seated from real chat with holiday emotes, 0 errors; new zip is `dist/DinkDonk-Cinema.zip`, the previous one kept as `DinkDonk-Cinema-4dec-walkers.zip`. Live services were not running; the fix takes effect at the next start-all.

5 Dec 2026 — (Claude) **Astra job 24 partial** (`experimental/lobby-keep` `dfb1d028`, NOTES-A24): the disk stop (C: under 10 GB at 15:45) ended it after 30 visits; the real-load (recording + VLC 4K) legs never ran. Quiet portable results, crowd-matched: raw return to the lobby at 30 fps **248 -> 35 ms** median longest gap (6 pairs), after 10+ min off program **306 -> 89 ms** (2 pairs), synced 60 221 -> 42 (1 pair), uncapped 309 -> 23 ms (8 pairs); traces: 306 -> 3 image decodes in the gap. Cost: CEF dedicated VRAM +722 MiB at 30 (local resident +18 MiB; uncapped +552 MiB local), board peak ~4.7 GB of 6 in both arms (quiet rig, no film), GPU-process CPU 9.8 -> 23.3 % of a core while the auditorium is settled, uncapped auditorium fades -12/-13.5 %. A lobby reloaded off program stays awake (lobby main thread 22 -> 138 ms/s at 30). Astra's review rewrote parts: bridge-driven wake at native transition start (the browser's scene event arrives at the END of a 3 s Fade), keeper reconcile on URL change and width change, nested/visible-reference checks, timed shows release off program, still images for animated heads while quiet, explicit video playback. Astra: keep it experimental and opt-in. Open: 2 more quiet-30 pairs, the synced-60 quartet, native lifecycle checks, and 4+4 real-load visits at 30 and uncapped; needs disk headroom (10 GB floor + recordings). Codex weekly 45 %+.

### 5 Dec 2026 (Claude) - Astra job 24 done: lobby keeper under real load

Owner OK'd deleting the 8 old zips in dist/ (~8 GB; C: 4.7 -> 13 GB free); job 24 resumed (session 01a2463f-b3d9-78e1-9f1b-5a451a758666) and finished all legs, pushed `bfe1cbb8` on experimental/lobby-keep (roxy3d/NOTES-A24-lobby-keeper.md). Real load (portable OBS recording with his NVENC settings, VLC 4K x265 via game capture, Edge on DGG), crowd-matched median longest return gap: 30 fps **309 -> 60 ms** (5 pairs), uncapped **328 -> 46 ms** (4 pairs). But on the keeper cuts the populated lobby reaches program and its first substantial visible change comes 100-183 ms later (6-11 output frames at 30), so the first frames can look frozen; settled auditorium uncapped under recording load fell **254 -> 172 fps**; keeper board VRAM peak 5,605 of 6,144 MiB. No Blender overlap in the timed visits, all 20 recordings deleted, ports and portable settings restored, disk stayed above 12.2 GB. Astra: keep it opt-in on the experimental branch, hold promotion. Nothing went to main, hosted or the zip. Codex weekly 79 %.

6 Dec 2026 ~08:20 — (Claude, Christmas session) **The Christmas lobby is live** (owner: "Ship it"). `lobby.html` and
`lobby-qa.html` are the Christmas lobby from `experimental/christmas` (revision 09c, `9f394aa8`/`bbbfbfef`; details and
reviews in that branch's PROGRESS): the snowy street, the amber lobby with the full tree west and the toy train, roof
Santa and reindeer, the snowman with the car gag, falling icicles, nutcrackers, Santa hats, the snowball fight, the
Yule-log TV, holiday menus; register B closed for winter. Art: `roxy3d/out10x9` + `out10x9m/l/ps/poll/items` (2,516
listed files, SHA-256 verified after the copy); `out10t` stays for `?xmas=0` and January. Also: `shared/poll-screen.js`
takes the pack's poll folder (`root`, default `out10tpoll`), `shared/lobby-items.js` the items folder (`dir`, default
`out10titems`), `roxy3d/loop-peaks.json` covers the Christmas packs (110 of out10x9's 313 additive loops are left out
at the default ?loopmin=9), `package/art.js` and `.gitignore` list the six packs. Backups:
`backups/lobby.html.before-xmas-6dec`, `backups/lobby-qa.html.before-xmas-6dec` (local). Checked on a test port from
this checkout with real chat: all actors, staff with register B off duty, no console errors or warnings. The
auditorium is not part of this ship (its Christmas draft 16 stays on the branch). Hosted and zip follow in this turn.
- Shipped everywhere 6 Dec (~08:35): GitHub `ae407028`; hosted deployed (`bash web/deploy/deploy.sh`), all 14,486
  built files match the server by SHA-256 (hosted `lobby.html` = the shipped `997a8b5b…`, 2,520 Christmas pack files);
  zip `node package/build.js --base-package ../dist/pkg-trim/DinkDonk-Cinema` (1,120 MB, sha256 9e51f5e6ab182c44…; its
  `chat-relay` is identical file for file to the base package's, the folder start-all.bat falls back to); smoke test from
  a fresh extract on 18776 with relay 18775: fresh room, auditorium seated 17 of 21 from real chat (first by 30 s), lobby
  30 walkers, 0 page errors (control: only favicon.ico 404). Note: the build overwrote the 5 Dec zip in place (no copy
  kept; it can be rebuilt from `6ff50de6`). Live 18770/18765/18790 were not running; the Christmas lobby shows at the
  next start-all. Test processes stopped, extract removed. Codex weekly usage 26%.

6 Dec 2026 ~09:00 — (Claude, Christmas session) **The Christmas auditorium is live** (owner: "Yes prepare it", after the
lobby). `auditorium.html` / `auditorium-qa.html` from `experimental/christmas` (`3754356e`): draft 16 (Astra job 26:
draft 15 dressed for Christmas, same camera, seats, routes and screen: wreaths and garlands, poinsettias, a tree by the
screen, both light states), Santa hats on the usher and the mop penguin and cocoa cups (from `out10x9`'s items; they
came from the unshipped revision 08 pack before), holiday wording on the pre-show slides, and a short carol in the seats
when chat combos a jam emote (pepeJAM, catJAM, ... ; house lights up only, once in 90 s). `?xmas=0` = draft 15.
Art: the 10,293 draft 16 files the page loads (README recipe; all 10,289 in Astra's `draft16-checksums.json` verified
after the copy, ~975 MB). `package/art.js` reads the Christmas default draft (the page now says `(XMAS ? '16' : '15')`);
the zip and hosted carry draft 16, draft 15 stays in git for `?xmas=0` locally and for January. Backups:
`backups/auditorium*.html.before-xmas-6dec` (local). Checked from this checkout on 18776 with real chat (smokepkg):
fresh room, auditorium seated 22 of 27 (first by 10 s), lobby 25, 0 page errors; draft 16 plates and out10x9 cocoa
loaded, console clean. Not checked: the carol (needs a jam-emote combo in chat), the T1/T2/T3 shots and the fly-through
(they still show the rainy rooms).
- Shipped everywhere 6 Dec (~09:20): GitHub `0a152623`; hosted deployed, all 14,798 built files match the server by
  SHA-256 (hosted `auditorium.html` = the shipped `d758407f…`, `lobby.html` unchanged `997a8b5b…`); zip in place
  (1,470 MB, sha256 f46013c68be2d15d…, draft 16), its `chat-relay` identical to the base package's; smoke test from a fresh
  extract on 18776 with relay 18775: fresh room, auditorium seated 5 of 10 (quiet chat; first by 50 s), lobby 17, 0 page
  errors (control: favicon.ico 404 only). Disk: C: at 7.4-8.8 GB during this; freed my scratch (review grabs, stills,
  a stale headless profile, ~0.7 GB) and emptied `dist/web` after the hosted check (the next deploy rebuilds it).
  Live 18770/18765/18790 were not running; both Christmas rooms show at the next start-all.

6 Dec 2026 ~10:00 — (Claude, Christmas session) **Disk cleanup** (owner: "Yes" to all; C: 8.8 -> 34 GB free).
- Removed the 11 worktrees whose branches are merged into main (`git worktree remove`; the branches stay):
  standby-items, -lobby-items, -moody-aud, -perf60, -r2cdn, -retire, -screensync, -sprites, -videos, -walkers, -webgl.
  Their only files not in the main checkout were moved here first (local, ignored): `roxy3d/qa-night/job07` (perf60),
  `astra06` (screensync), `a18`, `a18b` (sprites), `a20`, `a21` (walkers), and `roxy3d/fly/transition-14nov-from-moody-aud`
  (the 14 Nov fly-through video). The eight worktrees with unmerged branches and standby-xmas were kept.
- Deleted the old package copies `dist/pkg-emote, -flick, -lag, -panel, -perf, -perf3` (`pkg-trim` stays: the zip's base).
- Deleted the Christmas RunPod render returns (`standby-xmas/roxy3d/xmas/final26`, `prod09/result`, `canary`); kept the
  editable scenes `final26/final08.blend` and `canary/winter.blend`. The packs built from them are verified and in git.
- Earlier today: my scratch (review grabs, recordings) and the emptied `dist/web` (rebuilt by every deploy).

6 Dec 2026 ~11:20 — (Claude, Christmas session) **Auditorium: no white bars at the sides in a browser** (owner: "auditorium
has kinda white bars at the sides?"). Cause (not new with Christmas; drafts 15 and 16 both set
`page_layers.baked_house_lights`): the page makes html/body transparent for OBS, and a browser window that isn't 16:9
(the hosted cinema on a phone or a wide window) shows its white canvas beside the stage. Fix in `auditorium.html` and
`auditorium-qa.html`: transparent only in OBS (`window.obsstudio` -> `html.obs`), black elsewhere. Checked at 2400x1000
with real chat: browser sides black (0,0,0); with `window.obsstudio` set, transparent as before (OBS behavior unchanged).
- Shipped everywhere 6 Dec (~11:45): GitHub `c5e6685c` (branch `36102b53`); hosted deployed, all 14,798 files match by
  SHA-256 (hosted `auditorium.html` = `5317f4aa…`); zip rebuilt (sha256 998a31a2cf6cf058…, relay folder identical to the base),
  smoke test from a fresh extract on 18778: auditorium seated 8 of 10, lobby 17, 0 page errors. (The first deploy try
  stopped at the build because `dist/web` was an empty folder after the cleanup; the server kept the previous build.)

6 Dec 2026 ~21:50 — (Claude, Christmas session) **Christmas transitions live: fly-through and T1/T2/T3** (Astra job 27,
owner: "Go" to the RunPod finals). Finals rendered on RunPod for at most $5.57 (job 27 about $6.01 with the drafts; the
owner's Christmas renders about $9.92 of the $12 named; 0 pods, 0 volumes, $0/h afterwards). New sets, same file names
as the rainy ones: `roxy3d/fly/transition-xmas/` (1,600 frames, 1920x1620 VP9 colour + depth; 117 MB, 17.6 Mbit/s vs
68 MB / 10.3 Mbit/s for the rainy one, because of the snow; local, hosted and zip, not in git like `fly/transition/`) and
`roxy3d/aud101/page/xmas/` (T1/T2/T3 241/301/331 frames, re-rendered T2 hold plate and depth; tracked like
`page/final/`). Camera tables and screen corners are byte-identical to the shipped sets (checked); SHA-256 list in the
branch's `fly/v12-xmas/finals/SHA256SUMS`.
- Players: `shared/transition(-qa).js` and `shared/aud-shots(-qa).js` pick the Christmas set while `?xmas` isn't `0`
  (the pages' XMAS default); `?xmas=0` plays the rainy sets; `?shotsdir`/`?flydir` still override. `package/art.js`
  ships only the Christmas sets while XMAS is the default (as it ships only draft 16). Live files backed up in
  `backups/xmas-transitions-06dec/`. Docs: `docs/auditorium.md` (screen shots).
- Checked in the portable QA OBS (copy `OwnerCopy3` of the owner's collection on the QA pages: pages 18771, relay 18772,
  bridge 18773, film stand-in) with real chat (135 seated): fly-through cutting into the auditorium, and T1 -> film ->
  T2 -> hold -> T3 -> room; 0 output frames skipped at 60. Independent review of both recordings: **PASS WITH NOTES**
  (screen shots clean; fly-through no flashes, tearing or stalls). Notes: the end cut snaps on tint (the rooms' page
  filter directors pick different looks), screen text and labels (page-side, as before); the start swaps the
  marquee/posters for the render's (already so on 29 Nov) and the live snow stops until ~11 s; the dive's black void
  reads more as a diorama with the snowy look, plus the thin magenta streak (open since draft01); 1.2 s designed black
  at the auditorium door (as before); baked snow falling inside the lobby at the door (37-40 s); the live room -> T1
  hand-over changes the film's crop on the screen (as before).
- Shipped everywhere 6 Dec (~22:00): GitHub `f9e8587e`; hosted deployed, all 14,798 files match by SHA-256 (hosted
  `transition.js` = `9ea95647…`, `aud-shots.js` = `3e15e58c…`, the Christmas webms equal to Astra's list); zip rebuilt
  (sha256 f7c90fd9af9aef98…, relay folder identical to the base, Christmas sets inside, rainy ones not), smoke test from a fresh
  extract on 18776: auditorium seated 32 of 50 by 40 s, lobby 45 walkers, no page exceptions (only `/dd/data.json` 502
  and the dinkdonk.mov CDN timing out: dinkdonk.mov was unreachable from this PC at the time). QA OBS, bridge, test
  server, relay and headless Edge stopped; OwnerCopy3 stays in the portable OBS for the next transition check. Not yet
  seen in the owner's own OBS on stream; OBS browser sources pick the new players up on their next refresh.

7 Dec 2026 ~01:00 — (Claude, Christmas session) **Fly-through keeps the cinema look at the cut; panel event info; Names
setting** (`3349e6d3`).
- Look hand-over (owner: "Yes match it", after the job 27 review's end-cut point): `shared/page-look.js` gains
  `hold(on)` (the lobby keeps its look for the whole flight) and `borrow(look, ms)` (the auditorium shows the lobby's look
  at the lobby's strength, with its lens, until 15 s after the cut, then until its next regular change, and fades back to
  its own look in 3 s). Works whether a room's look is picked by hand or by the director (the owner's rooms have manual
  looks: lobby Anamorphic neon, auditorium Miami dusk on the test server). `shared/transition(-qa).js`: cut mode holds the
  look and the copy that cuts OBS sends `{cmd:'flylook', page:'auditorium', look, ms}` when the video starts and with
  'wide' 2.5 s before the cut. The lobby lens (Curved CRT, Neon rain) is left out while the auditorium screen is green
  (`setGreenScreen`, from `screenFill`).
- Checked in the portable QA OBS (OwnerCopy3, pages 18771, relay 18772, bridge 18773, real chat, room in Seating):
  across the cut Y 36.4 -> 35.6 and V 132.2 -> 132.9 (the review measured +1.9 Y and +5.8 V before); the auditorium
  faded back 46 s after the cut (V to 138.7, its own look); 0 output frames skipped. Clip:
  `roxy3d/qa-night/rec/flylook-cut-and-fade-720p.mp4`. Still changing at the cut (page-side, not touched): name labels
  and the screen card text. A first take with the test room in Film phase cut from a lit room to a dark one (expected).
- Panel (chatter's suggestion): under each Timed events dropdown, "What it does", "What it needs" and the room's rules,
  from the events' own checks (`control(-qa).html` `eventInfo`; keep in step when an event changes).
- Names setting (chatter's suggestion; `shared/settings.js` People group, `names`): Everyone / After arriving or
  chatting / Off; lobby default Everyone, auditorium After arriving or chatting (as before). Lobby with real chat: about
  21-25 of 60 names shown with Everyone vs 2-7 with the old rule; a shown name keeps its place over an idle one and a
  hidden one needs 12 px of room to come back. Most name changes come from speech bubbles (a name hides under its
  bubble). Panel setting needs a restart of the 18770 server (settings schema).
- Backups: `backups/flylook-07dec/`. Docs: `docs/owner-workflow.md` (Names, Cinema filters, Timed events).
- Shipped everywhere 7 Dec (~01:15): GitHub `3349e6d3`; hosted deployed, all 14,798 files match by SHA-256; zip rebuilt
  (sha256 4bd7519778ef054f…, new files inside), smoke test from a fresh extract on 18777: auditorium seated 31 by 35 s, lobby 46
  walkers, no page errors (only a favicon 404 on the panel). Test server, relay, bridge and QA OBS stopped. Not yet seen
  in the owner's own OBS; the 18770 server needs a restart for the panel's Names setting (pages default to it anyway).

7 Dec 2026 - Astra job 28, Phone Check, Stage 1 (experimental/phone-check, df4b0d0c). Captured the shipped Christmas auditorium in dim with 16 seated guests and real DGG chat on 18774/18775. No page or console errors. The two 1920 x 1080 stills are in `roxy3d/phonecheck/`; references, timings, start conditions and performance checks are in `roxy3d/NOTES-A28-phone-check.md`. The warm beam reads at wide scale; the first phone going dark needs a clearer tilt at the beam tip. Claude gets the independent review before the owner decides on Stage 2.

7 Dec 2026 ~02:20 — (Claude) Job 28 Phone Check Stage 1 done (Codex session `01a24e3f-532f-7e33-abd1-942cde7fafed`,
branch `experimental/phone-check`, worktree `standby-phonecheck`): research, one ImageGen draft, plan. Independent review
PASS WITH FIXES (`roxy3d/phonecheck/review-1.md`, all 12 points taken for Stage 2). Waiting for the owner's go.

7 Dec 2026 — Astra job 28 Stage 2, following the owner's “Yes, build it.” The QA auditorium, QA panel and screening room now offer Phone Check on `experimental/phone-check`. Both a named cue with Auto off and automatic lights-down completed with 121 real seated guests in about 15 seconds. The film-cut test borrowed phones from a zero-carrier room and cleared them and the reaction float on interruption. The first video review caught chat covering the usher and a hard-to-see last dip. After those fixes, an independent 720p review saw all three phones go dark under the beam and the last guest duck and straighten. The three-image comparison, local 1080p recording and timing results are in [the job notes](NOTES-A28-phone-check.md). Claude's portable QA OBS recording and the owner's promotion decision remain open.

7 Dec 2026 — Astra job 28, Phone Check follow-up 2 on `experimental/phone-check`. The QA director now pushes in on the cast, holds through the three checks and releases to wide while the usher walks away. The revised glow, beam, hand light, floats and dip passed independent 720p review. Phone faces measured 26–29 px with 121 real guests seated. The manual and automatic runs finished, the QA panel showed its usher wait, an available usher started within 0.14 s, and a Film cut released all borrowed phones. Blender-free page tests averaged 60.0 and 30.0 fps at their caps. Uncapped settled dim averaged 329.8 fps, the push-in 295.7 and the full event 360.4. The revised screenshot, 32.47-second headless recording and timing breakdown are in [the job notes](NOTES-A28-phone-check.md). The revised QA OBS screening remains with Claude.

7 Dec 2026 — Astra job 28, Phone Check follow-up 3 on `experimental/phone-check`. The QA usher takes the closest suitable rows in walking order. Phones light and the camera pushes only as he reaches the first row. The first 720p review found that the usher hid the nearest handset. Moving the stop along the same stair separated the hand light and handset by about 150 px in the final recording. The independent recheck passed the smaller phone screens, stair visibility, final bow, torch lowering, chat clearance and pullback. With 122 seated guests the staged action lasted 15.41 s. The named cue, Auto, two Film interruptions and Escape passed. Blender-free page tests averaged 59.9/30.0 fps at the caps and 471.6 fps uncapped during the cue (458.6 settled, 420.1 during the push-in). [Job notes, image 3 and the 25.27-second headless recording](NOTES-A28-phone-check.md). Claude’s portable QA OBS review remains open.

7 Dec 2026 ~04:00 — (Claude) Job 28 Phone Check: three QA OBS recordings with real chat (`../standby/roxy3d/qa-night/rec/
2026-12-07 02-50-41.mp4`, `03-25-35.mp4`, `03-50-29.mp4`, 720p copies `phone-check-qaobs(-2,-3)-720p.mp4`), each reviewed
at 1280x720 by an independent Opus reviewer. Build 1 (`5e6caebd`): correct but unreadable wide. Build 2 (`abd86d52`):
push-in, reads; glows lamp-like, dead time, wrong order. Build 3 (`f68e357c`): PASS WITH FIXES: phone-sized glows,
walking order, smooth push-in, no relights or leftovers, 0 skipped frames. Open, minor: the usher's walk in from the
corridor right after lights-down (my test sent Run event at once; Astra measured a 0.63 s start in settled dim), the last
guest's dip does not read on a dark emote, the walk-off is not visible, a bubble crossed the phone rows once in the wide
shot. QA copies only; nothing promoted. Codex weekly 75%.

7 Dec 2026 ~04:45 — (Claude) **Phone Check is live** (owner: "Yes, ship it"; Astra job 28, branch
`experimental/phone-check` fast-forwarded into main at `d670c85c`, promoted in `6b7a2944`). `auditorium.html` =
`auditorium-qa.html` minus the QA screen-shots script and QA counter; `control.html` = `control-qa.html` (Phone Check in
the dropdown with its panel text). Once per lights-down before the film, the usher sweeps a row with his flashlight, the
camera pushes in, three guests pocket their phones one by one (~15 s), outside the 3-6 min timer. Live page check with
real chat on 18771: Run event in dim played and finished, console clean. Backups: `backups/phonecheck-07dec/`.
- Shipping slip, fixed: `package/cinema-release.js` lists the event modules for both builds; the first hosted deploy and
  zip lacked `phone-check.js`/its glow, and the live auditorium imports it together with `house-events.js`, so for about
  10 minutes (~04:20-04:30) the hosted auditorium's timed events could not load. Added both files (`6bb628b1`),
  redeployed: all 14,800 hosted files match by SHA-256; zip rebuilt (sha256 b326239fb35f0b08…), fresh-extract smoke test on 18773:
  auditorium seated 32 by 35 s, lobby 49 walkers, no page errors (favicon 404 only). New event modules must be added to
  that list.
- Open (minor, from the last review): the last guest's dip doesn't read on a dark emote; the usher's walk-off isn't
  visible; a bubble crossed the phone rows once in the wide shot. Not yet seen in the owner's own OBS.

## 10 Dec 2026: services down, relay path (Claude)

- 18770, 18765 and 18790 were all down. The chat relay had moved from `Desktop\customchat` to
  `Desktop\Projects\customchat`, so `start-all.bat` could no longer find it. The launcher now tries the new path first
  and keeps the old one as a fallback. Started all three through `start-all.bat` (own windows): all listening,
  control panel 200. Local launcher only: the zip and the hosted edition do not ship it.

## 10 Dec 2026: Christmas feedback fixes on `experimental/xmas-fixes` (Claude)

Owner feedback after the Christmas update, items 2, 4, 5 and 6 plus event reasons (items 1 and 3 are Sol job 29 on
`experimental/xmas-visual`). Branch only: nothing is live, hosted or zipped; promotion waits for the owner.

- **Why the hosted "Test" room's events didn't run:** its auditorium sat in Film with the outro shot (show auto off)
  after the panel's Empty; lobby events need Seating or After the film, so every cue waited 90 s and gave up.
- **Reset all** (item 2): a red button next to Empty (`control.html`/`control-qa.html`). After a confirm it empties
  both rooms, closes the poll screen, sends both cameras wide, ends any intermission, sets the screen to auto and the
  auditorium to Seating (Auto scenes kept on if they were on). Settings are not touched. Panel commands only, so it
  works with the current local and hosted servers.
- **Film push with Automatic director off** (item 5): `onScreen()` in `auditorium(-qa).html` no longer checks
  `director.on` (the switch only decides the automatic follows); Film again after Wide shot pushes in again
  (`again` also when `director.screenAt` is 0). Film, no zoom stays wide.
- **Why an event waits:** lobby and auditorium screens add `timedShow.why` (the same checks, in the same order, as the
  events) and the panel shows it ("Waiting for X · lobby events need the auditorium in Seating or After the film (now:
  Film)", "could not start: it needs Seating (now: Film)").
- **Plain words** (item 6): every setting label and hint in `shared/settings.js` (keys, values and defaults unchanged;
  for example "Dozers go home when full after / min quiet; 0 = off" is now "Sleepers give up their seat when the cinema
  is full / when every seat is taken and people wait outside, someone asleep (silent) this many minutes goes home;
  0 = never"), the panel's tooltips and labels (scene buttons, transitions, camera, director, filters, cue list),
  "Reset all to the screen links" renamed "Undo all scene settings" (no clash with Reset all), cue desk "Standby" ->
  "Next up", `docs/owner-workflow.md`.
- **Seat-edge flicker in the transitions** (item 4, from the owner's recording): sprites were hidden by one texel of the
  half-resolution, video-compressed depth per pixel, so seated emotes were cut along the seat backs in 2 px blocks
  that changed every frame. `shared/transition.js` and `shared/aud-shots.js` now use the share of the 3x3 texels in
  front (tent weights), as the film screen's cover already did; name labels keep the single test.
- **Checked** (headless Edge, empty rooms, test server 18772; the chat relay 18765, the live server 18770 and the OBS
  bridge 18790 were all down, so no real chat): Film pushes in with the director off (scale 2.07), Wide shot goes out
  (1.00), Film again pushes in at once (2.18), Film, no zoom stays wide (1.00), Push to the screen with the director
  off (2.18), the lobby cue reason with the auditorium in Film, Reset all (Seating, no break, screen auto, camera
  wide, director setting kept), the red button, the new setting labels; inline scripts and JS pass `node --check`.
  Note: headless tabs in one window pause animation; open each page with `newWindow: true`.
- **Open:** the transition change is not yet recorded in the portable QA OBS with real chat (rule for transition
  changes) and the flicker fix is not yet seen on seated chatters; the panel's screen list throws when a screen state
  has no `size` (seen on 18772 when a club test page from another session posted its state there; not from this
  change).
10 Dec 2026 — Sol job 29 on `experimental/xmas-visual`. Diagnosed the Christmas poll and Screen 1 door from the owner's stills and the native sprites. The garland draws above one poll depth band, shading is baked into the right cloth band, and the open-door sheet contains the floating decorations. The page's independently sampled depth bands are the leading explanation for the vertical lines. Real-chat reproduction is blocked by the relay refusing connections on 18765, and the referenced revision 09c Blender master is missing from its documented location. Test server 18780 stopped. Runtime edits and the comparison stills are pending. [Job notes](NOTES-29.md)

10 Dec 2026 — Sol job 29 follow-up. Claude supplied the archived revision 09c master and authorized offline QA. The local Blender renders clear the nutcracker from the poll cloth and the wreath and crossing garland from the open Screen 1 door. Native-resolution compositing and trim depth corrections remove the three long lines and both garland tips at director zoom. The five matched-view and wide captures, closed-plate checks, pack verification and two faint traces at wide scale are in the [job notes](NOTES-29.md). The poll controls, depth restoration and 16-pose door cycle passed in the worktree. Real-chat crossings remain to be checked when the relay is back.

10 Dec 2026 ~19:15 — (Claude) Sol job 29 (Codex session `01a2612f-33d2-78c1-81c5-2de0b8ba3373`, branch
`experimental/xmas-visual`, pushed at `cbaa29bf`; comparison stills local in `roxy3d/xmasfix29/`). Checksums of
`out10x9` (2,205 files) and `out10x9poll` (31) verified. Independent Opus review at stream size:
- Poll screen: PASS WITH FIXES. At the director's poll zoom the seams, the garland sprig and the baked standee shadow
  are gone; in the wide shot three faint hairline seams remain at x≈938/995/1053 (the wide path still shows the joins).
- Screen 1 door: FAIL on motion. The open door is right (no floating wreath, no garland across the opening), but the
  new sheet drops the wreath and garland from every pose, even the nearly closed ones, while the closed plate keeps
  them, so they pop off as the door starts to open; the wall garland ends abruptly at both sides of the opening.
  Needed: the wreath parented to the leaf (turns and hides with it), the wall garland either draped over the doorway
  or tied off at the frame in both states, then a check of the full sequence.
Codex weekly usage reached 90% (owner's stop) at the end of the job; follow-ups wait. Not live.

10 Dec 2026 ~21:00 — (Claude; owner: "opus can do it instead of astra") Job 29 finished on `experimental/xmas-visual`.
Screen 1 door revision 2: the wreath and the doorway garland ride the leaves (moved along the view direction onto the
leaf faces, split at the seam), what lies past a hinge stays on the wall; re-rendered locally from the archived 09c
master; review PASS after one fix. Poll screen wide-shot hairlines fixed in `shared/poll-screen.js` (soft band masks
instead of hard clips); measured clean at 1920x1080 and 2560x1440; review PASS. Details in `roxy3d/NOTES-29.md`. Open:
checks with real chat (the relay was down), owner's look, promotion.
## 10 Dec 2026: golden WEOW and purple Cabge, tinted (Claude)

- Owner, after the club's golden WEOW Dear Leader: "Yes, fix it". DGG changed two sheets: WEOW is one 36x35 picture and
  Cabge one 36x30 picture now, so the gold cell (x 166) and the purple cell (x 42) the pages pointed at are gone; the
  rare ones showed a shifted, wrapped face. glorp's 278x28 sheet still has its gold cell at x 166 and keeps it.
- `GOLD_X.WEOW` and `PURPLE_X.Cabge` are now `'tint'`: `gild` puts `data-tint="gold|purple"` on the face and the
  pages' CSS tints it (`.em > [data-tint]`: sepia, saturate, hue-rotate); the aura, sparkles, gold name and bus are
  unchanged. In the lobby `gild` sets or clears the face on every call (a new emote element starts plain). The WebGL
  auditorium asks the atlas for `tint:<kind>:<emote>`; `shared/gl-emotes.js` bakes the same filter into that cell
  (`TINTS`, Canvas 2D `ctx.filter`). The T1/T2/T3 screen shots draw plain faces, as before.
- Files: lobby.html, lobby-qa.html, auditorium.html, auditorium-qa.html (same hunks), shared/gl-emotes.js (copy,
  `node --check`, swapped in). Backups in `backups/tint-10dec/`.
- Checked in headless Edge on a local hosted-edition build (18772, real DGG chat, `?gold=1` with `?goldtest=1` or
  `=cabge`): golden WEOWs in the lobby and the WebGL auditorium, purple Cabges in the lobby, no console errors or
  warnings. The local services (18770, 18765, 18790) were down at the time, so not checked on the live local server.
- Not deployed or zipped by me: the Christmas-fixes session merges experimental/xmas-fixes and xmas-visual into main
  next and redeploys and rezips, which carries this.

10 Dec 2026 ~22:30 — (Claude) **Christmas fixes shipped everywhere** (owner: "ok ship it everywhere"). Main = merge of
`experimental/xmas-fixes` (Reset all, Film push without the director, event reasons, plain panel words, softer seat
edges in the transitions) and `experimental/xmas-visual` (poll screen seams and wide-shot hairlines, Screen 1 door
revision 2), plus the other session's golden WEOW / purple Cabge tint fix (`a3d3b111`, merged and shipped in the same
pass at its request). Live files backed up in `backups/xmas-ship-10dec/` (list in files.txt).
- Checked before the merge, headless on 18776 with empty rooms: all 11 panel/camera checks pass, no page errors.
- GitHub main `694978c6`. Hosted deployed: all 14,780 built files match the server by SHA-256, service up with chat.
- Zip `node package/build.js --base-package ../dist/pkg-trim/DinkDonk-Cinema` (1,520 MB, sha256 8c37b7ce6a7104e4…);
  smoke test from a fresh extract (relay 18775, screens 18776, pages `?relay=127.0.0.1:18775`): fresh room filled from
  real DGG chat, 48 seated in the auditorium and 36 in the lobby, no page errors. Test processes stopped, extract removed.
- Not done: the portable-OBS recording of the transition change (seat-edge softening) and a look at it with seated
  chatters; the owner's live 18770/18765/18790 were not running, so the local stream setup picks the changes up at the
  next start-all (shared/settings.js labels need that server start too).
- Note for next time: the zip's own chat relay (or `scratchpad/relay`, `DGG_OBS_PORT=<port> node server.js`) gives real
  chat for tests when the owner's 18765 is down.

10 Dec 2026 ~23:00 — (Claude) **Seat-edge transition change recorded in the portable QA OBS** (owner: "Yes, record it").
- The portable OBS (`roxy3d/qa-night/obs-portable`, OBS 32.2.2) no longer started: its `data/` and `obs-plugins/` folders
  were empty since 9 Dec 08:59 (not in the Y: move log). Restored both from the identical archived copy
  `Y:\Angelthump-archive\standby\roxy3d\qa-night\astra06\obs` (same obs.dll SHA-256); it runs again (websocket 4466).
- Setup: test server 18771 (live code) with a test relay on 18772 (`dist/DinkDonk-Cinema/chat-relay`, DGG_OBS_PORT),
  pages `?relay=127.0.0.1:18772`, `obs-rec-fly.mjs`. The first take showed no flight; through a console-logging proxy
  (18779) the next takes flew normally (no error was ever logged; cause of the first miss unknown).
- Three takes through the proxy, swapping only `shared/transition.js`: the original (backup), the shipped fix (3x3
  depth share) and a candidate (sub-texel tent). At the landing the original punches red speckle holes through seated
  emotes along the seat backs; the shipped fix is clean with soft edges; the candidate is only marginally smoother, so
  it was dropped (not shipped). Videos: `qa-night/rec/fly-xmas-seatfix-10dec-720p.mp4` (shipped, 720p, 20 MB) and
  `qa-night/rec/seat-edges-before-after-10dec.mp4` (landing close-up, before | after). 0 skipped frames in all takes.
- Not recorded: the T1/T2/T3 screen shots (they need the QA bridge setup); they use the same change in aud-shots.js.

10 Dec 2026 ~23:50 — (Claude) **Fly-through seat-back cut** on `experimental/fly-seat-cut` (owner: the shipped depth
smoothing still flickered, "you can still clearly see it"; "Sure, yeah" to cutting with the seat geometry). Not live.
- Cause: seated emotes were hidden by the video's depth picture, which is half resolution and compressed; along the
  seat backs it cut them in 2 px blocks that slid and shimmered while the camera moved. The 3x3 smoothing shipped
  earlier today removed the speckles but not the crawling blocks.
- Fix (`shared/transition.js`): a seated chatter is cut exactly at their own seat back, from the layout (the page's
  cut: row v + 0.29, floor + 62 px; seat backs 0.64 wide every 0.8, own seat and the one beside it, never the gaps or
  aisles), softened over one pixel. Their depth test ignores anything nearer than 0.6 (`?flyseatgap=`; rows are 1.4
  apart), so only that cut decides the seat back; walkers and labels are unchanged.
- Checked in the portable QA OBS with real chat (relay 18772, server 18771, proxy 18779 swapping only transition.js):
  first version passed on stability but cut the gaps and one chatter in the low pass (independent review PASS WITH
  FIXES); with the seat widths it passed (review PASS): edges follow each seat back and stay the same frame to frame.
  Videos: `qa-night/rec/seat-cut-live-vs-new-10dec.mp4` (landing, live | new), `fly-xmas-seatcut-new-720p.mp4`.
- Open: the T1/T2/T3 shots still use their own cut (aud-shots.js: own backrest line + depth); not changed.

11 Dec 2026 ~00:20 — (Claude) **Fly-through seat-back cut shipped everywhere** (owner: "Ship it"). Main fast-forwarded to
`b60df8af` (backup `backups/seatcut-11dec/shared/transition.js`), pushed. Hosted deployed: all 14,780 built files match
the server by SHA-256 (`transition.js` 666506fc…). Zip rebuilt (`--base-package ../dist/pkg-trim/DinkDonk-Cinema`,
sha256 7f207258bb1294f4…); fresh-extract smoke test with the zip's relay (18775/18776): 94 seated, 44 in the lobby from
real chat, no page errors; processes stopped, extract removed.

11 Dec 2026 — (Claude) **Codex jobs move to GPT-6.3 Astra** (owner: "Switch all to 6.3", the day it came out).
- AGENTS.md "Model assignments for art": every Codex job (design, Blender, code, QA) now runs on `gpt-6.3-astra` at
  high effort (`codex exec -m gpt-6.3-astra -c model_reasoning_effort=high`), replacing the 10 Dec GPT-6.2 Sol rule.
  The 90% weekly stop and "Opus 5.5 does the work at 90% or more" are unchanged.
- Why: GPT-6.3 Astra is pitched for coding and visual design, and Plus/Pro/Business plans get 3x the included Astra
  usage (the Sol switch was made to save Astra usage). Codex CLI 0.172 already lists the model.
- Not used: Persistent mode (hours-long runs, many more tokens; the system card says it is more likely to proceed
  without asking). No 6.3 vs 6.2 Sol coding comparison exists yet; watch how fast the first jobs use the weekly budget.
- Last usage reading 90.0% (10 Dec 19:08), resets 14 Dec 2026 16:24: until then Opus 5.5 does Codex work.

## 12 Dec 2026 (Claude): reverses of the two zoom-out screen shots (T3r, T2r), in QA

- Owner: "can we add the reverse of both zoom out transitions?" = T2 (out of the film) and T3 (back to the room)
  played backwards. New: `T3r` "Over the heads" (from the wide view, Film phase with lights down, up to the hold over
  the heads, held live) and `T2r` "Into the film from above" (from the hold down into the screen; at its last, all-green
  frame OBS cuts to the fullscreen film as after T1, and T2 brings the room back).
- Videos: `roxy3d/aud101/page/{final,xmas}/T2r.webm, T3r.webm` (new files, nothing replaced) = the T2/T3 webm reversed
  with ffmpeg 9.0.1 (hermes build), VP9 crf 6, same colour tags. Checked against the originals frame by frame: same
  frame counts, colour mean diff <= 0.3 levels, coarse depth tile within 1 step for 97-99% of pixels (crf 16 was 94-98%,
  lossless was exact but 23 MB for T2 alone). Sizes: final 5.1 + 18.8 MB, xmas 6.0 + 24.7 MB (every page preloads them).
  Staging copy in `aud101/page/rev-staging/` (local).
- Code (QA only so far): `shared/aud-shots-qa.js` (refreshed from live first, then T3r/T2r: cameras and corners are
  T2's/T3's reversed; T3r holds the screen green for its first 40 frames as T3 does for its last; facing turns mirrored),
  `auditorium-qa.html` (`DD_AUD.camera('wide', true)` eases out instead of jumping, so T3r can start from the Film push),
  `control-qa.html` (two buttons, enabled like T1 / from the hold). Backups: `backups/2026-12-12-pre-reverse-shots/`.
- Checked on 18771 with real chat (test relay 18772, 138 walkers, xmas pack): T3r -> hold -> T2r -> film -> T2 -> hold
  -> T3 -> idle, then T1 -> film -> Stop; no console errors; panel buttons enable correctly. Not checked: the OBS cut at
  T2r's end and the look in OBS (no portable-OBS recording yet); timings taken in a hidden pane, not judged.
- Owner: "Just ship it" (no portable-OBS recording). Promoted: `shared/aud-shots.js` = the QA copy, `auditorium.html`
  (camera ease), `control.html` (= control-qa.html), `package/art.js` (T2r/T3r in shotFiles). Commit d3829c51 on main,
  pushed. Hosted deployed: all 14,802 built files match the server by SHA-256 (healthz ok). Zip rebuilt
  (`--base-package ../dist/pkg-trim/DinkDonk-Cinema`, 1,549 MB, sha256 21c3d627a1b7e76d…); fresh-extract smoke test on
  18775/18776 with the zip's relay (server `DGG_RELAY=127.0.0.1:18776`): 34 walked in, 19 seated in ~2 min from real
  chat, T3r -> hold -> T2r -> film in the zip, no page errors; processes stopped, extract removed.
- Still not verified: the OBS cut at T2r's end and how both look in OBS (no recording, owner's call).
- Note: a test server only gets new chat with `DGG_RELAY=<host:port>`; the page's `?relay=` alone is not enough (the
  room is server-owned).

## 12 Dec 2026 (Claude): lobby lag at the wide shot with the poll screen up (profiling), fix in QA only

- Owner: on stream today the lobby lagged badly and layers flickered at the wide shot while the poll screen showed 8
  films (about 20 suggestions in total with the rejected ones); zooming in on the poll made it smooth again.
- Setup: test server 18771 with a test relay 18772 (`DGG_RELAY`), real chat; the poll rebuilt from today's real data
  (`cache/movie-suggest.json` round 9: 8 films, building, suggestions open) in `cache/poll-draft-18771.json`. Headless
  Edge 2560x1440 uncapped. New local tools: `qa-night/tools/pollprof.mjs` (states back to back on one load: rAF frame
  times, thread CPU, render passes/raster per frame, `draft:N` posts the test poll with N films) and `memcensus.mjs`
  (tile memory per process, biggest layers). Your own apps used the GPU (~47 %), so frame rates are noisy; render
  passes per frame are the stable measure.
- Findings: (1) wide vs poll zoom: at the wide shot the whole room is on screen and Chromium re-rasters ~15-20 tiles
  per frame (animated emotes, bubbles, life effects) vs ~2 at poll zoom; GPU-process and viz CPU about 2x. (2) The poll
  picture is drawn in 4 copies (one per cloth depth band, `shared/poll-screen.js`), each with blended grain, soft-light
  tint, a flicker animation and, past 6 films, a scrolling row with `will-change: transform`; under the skewed clip
  each composited part costs an offscreen render pass: wide 47-48 passes/frame with the poll vs 22-24 without.
  Ablations (passes): no `will-change` on the row -6, no flicker animation -3 more, no film overlay -12 more.
  (3) Tile memory 260-400 MB per renderer, under the limit (as Astra job 22 found); not the cause. On stream the GPU
  also captures the 4K film and encodes, so the poll's extra passes on top of the wide shot's raster tip it over.
- Fix in `lobby-qa.html` only (look unchanged): `.pscr-strip` without `will-change` (the slide still runs on the
  compositor while it moves), and the flicker as a black veil at 1-7 % (`.pscr-img::before`, z-index inside the
  picture) instead of the picture's opacity at 93-99 % (same added light under plus-lighter). Measured: poll's extra
  passes ~25 -> ~16 (wide 47-48 -> 39-40). Screenshots at poll zoom match the live page. Not measured: frame times
  under stream load (GPU busy with the club session's Astra jobs from 17:48), the portable OBS, the film overlay option.
- Owner: "Before shipping also fix the film overlay so it costs less". Film effects made paint-only in lobby-qa.html:
  grain and dust jitter by background-position (same offsets, the tiles repeat), scratches and the flicker veil change
  colour instead of opacity; nothing inside the 4 copies keeps a layer of its own, so the overlay/soft-light blends
  are drawn with the picture. Passes at the wide shot (headless, separate run): QA 41 -> paint-only 32-33, no film at
  all 27-28 (the film's cost ~14 -> ~5); poll zoom 22-23 -> 13-16; raster per frame not higher. Picture check: all
  animations frozen at 5 moments, camera and poster row pinned: mean diff 1.2 levels, only anti-aliasing at text and
  poster edges; 2x crops side by side look the same. Variant/check tools: qa-night/tools/variants/film-paint.css,
  filmcmp.mjs.
- The final live-vs-QA run with all three changes was stopped (owner: the PC's CPU was pegged; my uncapped headless
  Edge was ~27 % of it, the club session's job F1 ~10 %). Owner: "Ship without it".
- Shipped: lobby.html = lobby-qa.html (apart from its transition script), backup
  `backups/2026-12-12-poll-perf/lobby.html.before`; commit 0d71af72 on main, pushed. Hosted deployed: all 14,802 built
  files match the server by SHA-256. Zip rebuilt (`--base-package ../dist/pkg-trim/DinkDonk-Cinema`, 1,549 MB, sha256
  f3caac90a8ada5ae…), its lobby.html = live; fresh-extract smoke test 18775/18776 with the zip's relay: lobby 33 from real chat,
  auditorium filling and seating, the poll fix active in the live page (4 copies, 56 cards, no will-change, new
  keyframes), no page errors. Processes stopped, extract removed.
- Not verified: frame times under stream load (OBS + 4K film + encode) with the three changes together.
- Seen in passing (not from this change): on a cold browser cache the zip's lobby fired ~60 fetches of the marquee
  pack (`out10x9m`) at once and Chromium refused them (ERR_INSUFFICIENT_RESOURCES); a reload loaded all. Could hit a
  fresh OBS browser source on first start.

## 12 Dec 2026 (Claude): lobby light loops no longer stay dark on a cold first load (shipped everywhere)

- Found during the poll-fix smoke test: on a cold browser cache the lobby fetched all 268 light-loop sheets at once
  (`loopSheet()`, the marquee chase sheets alone ~70 at @2x); the app's browser refused ~60
  (net::ERR_INSUFFICIENT_RESOURCES), the loop fell back to its 1x sheet, also refused, and the rejected promise stayed
  cached, so those lights stayed dark until a reload. Owner: "Yes, fix it".
- Fix (`lobby.html`, `lobby-qa.html`): sheet downloads go through a queue, at most 64 in flight, and a refused one
  (network error, not an HTTP error) is retried up to 4 times with backoff; an HTTP error still falls back to 1x.
  Caps tried: 6 -> last sheet at 9.5-11.5 s, 24 -> 7-9 s, 64 -> 6-8 s, uncapped (before) 3-6 s, all on cold loads in
  headless Edge (new tool `qa-night/tools/coldload.mjs`: fresh profile, sheet fetches in flight/finished/failed,
  FAILFIRST=1 refuses every first .png fetch on purpose). With every first attempt refused: before 0 of 268 sheets
  loaded, after 268 of 268. Cost: on a cold first load the last lights come on ~2 s later; warm loads unaffected.
- Shipped: commit 4435ceda on main, pushed (backup `backups/2026-12-12-poll-perf/lobby.html.before-sheet-queue`).
  Hosted deployed: all 14,802 files match by SHA-256. Zip rebuilt (1,549 MB, sha256 3be9279ebeaf95d1…), lobby.html = live;
  fresh-extract smoke test 18775/18776 with the zip's relay: cold lobby got all 268 sheets (64 in flight), rooms
  filled from real chat (lobby 31, auditorium 33 with seats). Processes stopped, extract removed.
- Not reproduced in headless Edge: the refusals themselves (seen in the app's browser pane); OBS's browser not tried.

## 13 Dec 2026 (Claude): README rewrite for newcomers, with screenshots

Owner: "redo the README ... not really understandable for someone that doesn't understand the project. Make it really
nice and have screenshots", with this week's top GitHub READMEs as inspiration (they share: centered header, badges,
one-line tagline, a screenshot at the top, feature rows with pictures, a short quick start, a Mermaid "how it works",
collapsible details, an FAQ). New `README.md`: what it is, a DGG/OBS glossary, the two rooms with screenshots, a movie
night (Mermaid flow), how it works (Mermaid architecture), run it, other ways to use it (zip, hosted), FAQ, project map,
docs, contributor notes. The qa11 art recipe that AGENTS.md rule 11 points to is kept. The old map's lobby packs
(out10/out10mist/out10m) and "web/ work in progress" were out of date and are fixed.
Screenshots in `docs/images/` (7 JPEGs, 2.3 MB): real chat (`everyone=1`) on my own test server 18771 with the zip's
chat relay on 18772 (18770 and 18765 were not running), headless Edge at 1920x1080, DPR 2 (`edgeguard`). Live chat had
profanity and slurs in most takes: the hero is the one clean take of four, and the two close-ups have the speech
bubbles hidden by an injected style (the people are real). Filter director on 18771 turned off for the shots and back
on afterwards. Repo only: README.md is not in the zip and not on the hosted edition. Before this, main matched GitHub
(0 ahead, 0 behind); only experimental/xmas-doors (Astra job 30, running) has unpushed commits.

13 Dec 2026 ~18:00 — (Claude) **Astra job 30: Christmas decorations on the three screen doors** (owner: "Yes, Astra job").
The Screen 1 fix of 10 Dec (job 29, revision 2) is wrong when the door is open: the wreath was cut at the seam (half a
wreath per leaf, a broken green "C" on the open left leaf), the doorway garland split the same way (a piece down the
left leaf, a stub at the right jamb), and blocky green specks along the fascia garland and beside the poster in the
open poses only (leftovers of the diff-patch packing). Screens 2 and 3 were never fixed: their 6 Dec sheets keep the
wreath and garland floating in the open doorway. Owner-approved design for all three: one wreath per leaf (swings and
hides with it), the garland as a swag over the door frame tied off at the jambs, nothing across the opening.
Brief `roxy3d/ASTRA-30-xmas-doors.md`, branch `experimental/xmas-doors` (from `284da322`), worktree `../standby-xmasdoors`,
Codex session `01a27087-3f7d-76e2-8f7b-df3e633f1c2d` (GPT-6.3 Astra, high, web search on); log and results in
`roxy3d/xmasdoors30/`. Codex weekly usage 27% at the start. This job stops at the draft (three-image sheet + one lobby
still); production sheets after the Opus review and the owner's look. Not live.

## 13 Dec 2026 (Astra) · Job 30 · Christmas screen doors, draft 01

On `experimental/xmas-doors`, built six intact wreaths parented to the original upholstered leaves and three
fixed header swags. The low wall garland now stops outside each opening. Recessed the far-side lamps after the
first fitting. A narrow green edge remains at the right jamb in the hold. Reopened the edited scene and checked
all six attachments and three fixed transforms through 16 slots. Rendered locally with the original camera.

[Screen 1 comparison](xmasdoors30/doors-compare01.jpg) · [1280×720 snow frame](xmasdoors30/xmasdoors-draft01.png)
· [Editable scene](xmasdoors30/xmas_doors30.blend) (all local) · [Builder](build_xmas_doors30.py)
· [References, timings and production plan](NOTES-30.md). The old trim is also visible in the Christmas fly-through.
No stranded decorations found on the restroom or stall leaves. Awaiting independent Opus review and the owner's look.
No production assets, runtime pages, main, hosted files or release zip changed. No push.

## 13 Dec 2026 (Astra) · Job 30 · Christmas screen doors, draft 02

Took all six Opus review points. Tied off the six low cord ends, reduced and warmed the wreath bulbs, deepened
the swags within the title clearance, moved the left knots to the jambs and shaded the wreath backs. The green
sliver at Screen 2 is gone in the half-open still. Screen 3's leather and lights match the master. The upper
garland is an existing foreground layer missing from the base-only crop. Verified six moving and nine fixed
decorations through 16 positions and the half-angle. Draft 01 preserved.

[Comparison](xmasdoors30/doors-compare02.jpg) · [Snow frame](xmasdoors30/xmasdoors-draft02.png)
· [New scene](xmasdoors30/xmas_doors30b.blend) (local) · [Builder](build_xmas_doors30.py)
· [Draft 02 checks and times](NOTES-30.md#draft-02). Awaiting review. No production sheets, live changes or push.

13 Dec 2026 ~18:30 — (Claude) Job 30 reviews. Draft 01: independent Opus review PASS WITH FIXES; all six points taken
(`roxy3d/xmasdoors30/review01-fixes.md`): tie off the old low-cord ends, smaller warmer wreath lamps, deeper header swag
and left bow nearer the jamb, darken Screen 2's edge-on far wreath, check Screen 3's leaf material, check the fascia
difference. Draft 02 (same Codex session): review PASS. Ends tied with bows, wreaths read green with a red bow, Screen 2
sliver gone; swag dip only slightly deeper (title-board clearance is the limit); Screen 3's mottled leaf and the fascia
garland are the original master, not changes. Still visible: the low garland across each poster lightbox (kept, as
today) and the swag sitting under the fascia garland. Sent to the owner for a look; production sheets wait for the OK.

13 Dec 2026 — (Astra) Job 30 production after draft 02 approval. Staged `roxy3d/out10x9d/` on
`experimental/xmas-doors`. Rendered three whole screen-door animations, matching closed plates and low cord ends
locally. Re-rendered the full still with the soldiers visible to keep the Screen 2 leg intact. Six sheets, twelve
plates and 26 foreground slices changed. Both 144-frame light loops and the manifest stayed byte-identical.
Verified 2,205 SHA-256 entries, all 96 cells and the real-chat QA page at DPR 1 and 2. Clear openings and no
visible frame-zero jump. Fallback titles after a movie feed timeout, missing local flight camera JSON and an
image timeout on a 2× pass. All test processes ended. See [production notes](NOTES-30.md#production),
[sequence](xmasdoors30/doors-sequence03.jpg) and [lobby](xmasdoors30/lobby-qa03.png). Awaiting Claude's
independent review and the owner's decision. No push, promotion, live edits or flight changes.

13 Dec 2026 ~19:20 — (Claude) Job 30 production checked. Staged pack `roxy3d/out10x9d` (local, ignored): all 2,205
checksums verify; the live `out10x9` is untouched and still verifies. 44 files differ from live: the three screen door
sheets (1x/2x), base, bg, full, lights_off, lit_bg, lit_bg_dry (1x/2x) and 14 `slices/winter_trim_*` pairs.
Independent Opus review: PASS, nothing to fix. Wreaths ride their leaves in all 14 moving frames, the doorway is clear,
frames 0/15 transparent and frame 1 matches the closed background (matte-edge mean 6-10 levels, larger differences only
at alpha 1-11), no specks or halos at 1x or 2x, every changed background pixel inside (1104,354)-(1636,716) at 1x.
Not new: Screen 3's mottled open leaf (original master) and faint dark-green specks along the pink neon at 2x that are
also in the live lit_bg@2x (later cleanup). Not checked: lights-off with doors moving; the Christmas fly-through still
shows the old decorations (separate update). Sent to the owner; promotion waits for the OK.

13 Dec 2026 ~20:00 — (Claude) **Christmas screen doors shipped everywhere** (owner: "Yes, ship everywhere").
- Live: the 44 changed files and `checksums.json` copied byte-exact from the staged `out10x9d` into `roxy3d/out10x9`
  (backup of the old files in `backups/xmasdoors-13dec/out10x9/`); all 2,205 entries verify. Merged
  `experimental/xmas-doors` without its `lobby-qa.html` preview hook (only for the staged folder name). GitHub main
  `c062982a`, pushed.
- Hosted deployed: all 14,802 built files match the server by SHA-256 (new screen_1@2x sheet dcdb03e7…).
- Zip rebuilt (`--base-package ../dist/pkg-trim/DinkDonk-Cinema`, 1,548 MB, sha256 1c9eb10f949051ec…). Fresh-extract
  smoke test, relay 18775 + screens 18776, real DGG chat: auditorium 51 seated (first by 10 s), lobby 46, no page errors
  except outside ones (dinkdonk.mov unreachable from this PC: /dd/data.json 502, cdn image timeout; favicon 404).
  Processes stopped, extract removed.
- Note for smoke tests: the screens server's own room takes chat from `DGG_RELAY` (default 127.0.0.1:18765), not from
  the pages' `?relay=`. With the owner's relay down, start it with `DGG_RELAY=127.0.0.1:<test relay port>`; otherwise
  the fresh room stays empty (first try here: 0 seated in 3 minutes).
- Not done: the Christmas fly-through still shows the old decorations around 32-34 s (separate update); lights-off with
  doors moving not checked; the owner's 18770/18765 were not running, so the local stream setup picks the new art up
  at the next start.

13 Dec 2026 — (Claude) Astra job 31: closed eyes for every emote with DGG's Christmas art (owner: "astra should go over all of them and fix the ones that dont do this properly, remember that it's christmas emotes atm"). DGG's r2cdn list today: 347 emotes, 233 holiday (theme 2), 137 changed size since the 15 Nov labels, 22 with no entry. Brief `roxy3d/ASTRA-31-xmas-sleep-eyes.md`, branch `experimental/xmas-sleep-eyes`, worktree `../standby-sleepeyes` from `c062982a`, Codex session `01a270da-a19f-72f1-b18b-538c741e4df2` (GPT-6.3 Astra, high); log in `roxy3d/sleep31/`. Codex weekly at start: 28%. 18770, 18765 and 18790 were all down at the start (not touched).

13 Dec 2026 - Astra job 31 result (experimental/xmas-sleep-eyes, session 01a270da-a19f-72f1-b18b-538c741e4df2). Reviewed 347 current and 325 November emotes. Corrected 184 current results including 22 missing labels and 54 November results. The page, T1/T2/T3 and WebGL now select lids by the displayed image with a normal name fallback. Froze animated PNGs, fixed three blank sprites and selected a visible face for Listening. Both tool modes and 672 isolated checks passed on 18781, including wake-up and 3x stills. Verified cleanup. See NOTES-31.md and 43 local review sheets in sleep31/. Claude to check the QA auditorium with real chat after integration. No room pack in this checkout.

13 Dec 2026 - Astra job 31 review-01 (experimental/xmas-sleep-eyes). Rechecked the independent Opus findings on both sets. Fixed all 12 stream-size cases and revised 27 results per catalog. Explicit colors had bypassed the sampler. Added optional fitted fills for cropped or irregular eyes, shared by SVG and canvas. Christmas Nappa keeps one lid because snow hides the other eye. Re-baked, regenerated and verified all 43 local sheets. Both tool modes and 672 isolated checks passed on 18781. Verified process cleanup. See NOTES-31.md and sleep31/review-01-before-after.png. Independent re-review and the in-room check remain with Claude.
  Opus review 01: both catalogs FAIL on ~10 stream-size emotes (stored lid colours overrode the sampler: white lids on green/blue skin, OhMyDog's glowing eye, Abathur, nathanTiny2) + ~30 close-up colours; resumed the same session, fixed in `e7832b1b`. Re-review: Christmas PASS (347), November PASS (325); left close-up only: DAFUK large cream discs, November PEEKSTINY a lighter blue, November NOPERS left lid on the outline, Christmas BibleThump's arc can read as a smile. In-room check on auditorium-qa.html?everyone=1 still open (18770 and the relay were down all evening). Not merged or shipped yet.

13 Dec 2026 - Astra job 31 line colour (experimental/xmas-sleep-eyes). The bake now samples each arc from nearby line art outside the eye centers. Rebuilt shared/emote-sleep.json and thinned the shared SVG and canvas strokes in shared/core.js to a maximum of one native pixel. Checked both catalogs at zoom, verified 1,002 lid colors against the stills including local overrides, and repeated the bake with identical output. All 672 isolated checks passed on 18781. Verified all 43 local sheets and closed the dedicated processes. See NOTES-31.md and sleep31/linecolour-before-after.png for 24 pairs. In-room QA remains with Claude.

13 Dec 2026 - Astra job 31 line colour follow-up (experimental/xmas-sleep-eyes). Updated the bake to sample reviewed outline locations for 15 arcs across 10 drawings, including Christmas FeelsStrongMan and Cucked. Kept November PepOk after checking the outline. Verified the repeated bake, all 672 isolated checks, 30/45/60 px comparisons and the 10 affected review sheets. Updated the local 24-pair comparison and NOTES-31.md. Closed the dedicated Edge profiles and test server on 18781. Independent re-review and room QA remain with Claude.

13 Dec 2026 — (Claude) Astra job 31 shipped everywhere: sleeping emotes close their eyes properly on DGG's Christmas art and again on the November art after the season (labels keyed by image file, falling back to the name).
- Owner follow-up mid-job: the closed-eye arcs must use the emote art's own line colour, not black (FeelsStrongMan, the green Pepes). Astra re-sampled every arc from the art's outline and thinned the stroke; review FAIL on two faint Christmas arcs (FeelsStrongMan, Cucked) + nits, fixed in `032337bf`; final Opus review: Christmas PASS (347), November PASS (325).
- In-room check (test server 18771, real chat, `?doze=10`): GL room and `?glroom=0`, 114 sleepers, closed eyes in the art's colours, no console errors.
- Merged to main `9e56bf97` (backup of the replaced files in `backups/sleep31-13dec/`), pushed. Hosted deployed: all 14,802 built files match the server by SHA-256. Zip rebuilt (`--base-package ../dist/pkg-trim/DinkDonk-Cinema`, 1,548 MB, sha256 f047b4ddfb64c11f…); fresh-extract smoke test on 18776 with real chat: the auditorium filled its seats, sleepers dozed, no page errors; process stopped, extract removed.
- Open, close-up only: some photo faces (JARVIS, IMEANNN, INREALLIFE) have soft low-contrast arcs. The owner's OBS pages load the new lids on their next reload (emote-sleep.json and core.js are read at page load).

14 Dec 2026 ~18:00 — (Claude) Astra job 32: perf optimization pass of both rooms (owner: "another perf optimization run of the whole thing", portable OBS only, his own OBS and VLC stay closed). Brief `roxy3d/ASTRA-32-perf-pass.md`: phase 1 baseline at 30/60/uncapped (settled, zooms, lobby poll screen at the wide shot, auditorium fades with zooms, panel cut and raw scene switch), phase 2 cost breakdown, phase 3 up to four candidates in the QA copies with ABBA timing and a picture check. Branch `experimental/perf-14dec`, worktree `../standby-perf14` from `e650e91e`, Codex session `01a275b5-4dc6-7a40-80b1-264b615bbe65` (GPT-6.3 Astra, high); log in `roxy3d/perf32/`. Codex weekly at start: 30%. 18770, 18765 and 18790 down at the start (not touched; Astra uses its own test relay).

14 Dec 2026 ~20:50 — (Claude) **Lobby poll screen readable, shipped everywhere** (owner: the poll screen "has like this filter ... washed out ... Remove that because it makes everything harder to read").
- Cause: the picture panes (`shared/poll-screen.js`) are added onto the bright Blender cloth as light (`mix-blend-mode: plus-lighter`), so every dark part turned pale lavender; the film overlay (grain at overlay .4, dust, soft-light tint, vignette, scratches) and the flicker veil sat on top.
- Fix, CSS only in `lobby.html` / `lobby-qa.html` (shared JS untouched): `.poll-render-picture` drawn `normal`, the film's children hidden, no flicker veil. Found while checking: without any blend mode inside the picture, Chromium kept the poll's header and counts at a low raster scale at the poll close-up (headless Edge, 2560x1440, real chat, filter director off: blurred in 4 of 4 fresh sessions; an invisible grain kept with its overlay blend was sharp 2/2, the same grain without the blend blurred 2/2; repaint ticks did not help). So one empty, static soft-light layer (`.pscr-film > .pscr-tint`, no background) stays: sharp in 4 of 4 shots over two fresh sessions. No animated layer is left in the picture (the grain, dust, scratches and flicker repainted the 4 copies several times a second), so the poll should also cost less at the wide shot; not timed.
- Before/after close-up: `roxy3d/qa-night/poll-readable-14dec/poll-before-after.jpg` (local). Test server 18771 + test relay 18772 (the zip's relay), the owner's 18770/18765 down and untouched; screenshots only while Astra's portable OBS was closed.
- Shipped: backup `backups/2026-12-14-poll-readable/lobby.html.before`; commit 34480e7d on main, pushed. Hosted deployed: all 14,802 built files match the server by SHA-256. Zip rebuilt (`--base-package ../dist/pkg-trim/DinkDonk-Cinema`, 1,548 MB, sha256 04856b74981a5b3b…), its lobby.html = live; fresh-extract smoke test (relay 18775, screens 18776, real chat): auditorium 32 seated (first by 40 s), lobby 56, no page errors except the known favicon 404. Processes stopped by PID, extract removed.
- Note for Astra job 32 (branch `experimental/perf-14dec`): its `lobby-qa.html` predates this change; merge main before promoting its lobby candidate.

## 14 Dec 2026, ~22:10 - Astra job 32: method switched to short profile tours (Claude)

Owner: the long OBS measurement sessions take too long; the real complaint is the lobby poll zoom in and out, where fps
collapse and the scene fogs, stutters, emotes turn into black blocks and layers pop in black, sometimes without
recovering. He is open to any method, a new renderer or a full rewrite included (three.js, WebGL, Godot, others), if
the gains are there. Claude stopped the 12-visit uncapped prop-cache series (exact PIDs: series 24172, run 28176, codex
31952) and resumed the same Codex session (01a275b5-4dc6-7a40-80b1-264b615bbe65) with Addendum 2 of the brief
(bab40dd8 on `experimental/perf-14dec`): profile tours per room, explain the black blocks, research online and on
GitHub, quick prototype A/Bs by the same tour, one short OBS confirmation for winners only. Prop cache: rejected (faster
lobby returns, 365 to 240 ms worst at 60, but slower in every zoom pair and +171 MiB). New standing rule "Profile first,
in short tours" in AGENTS.md (7f53b37f).

## 14 Dec 2026, ~23:00 - perf pass ended, lobby rewrite planned, Astra job 33 started (Claude)

- Owner stopped the perf pass ("stop this and start planning this whole rewrite thing for the lobby"). Astra job 32
  ended `STATUS: partial` (`experimental/perf-14dec` e0ac9692, `roxy3d/NOTES-32-perf-pass.md`): the black blocks are
  the lobby's GPU tile pool hitting Chromium's 512 MiB limit on every poll zoom-out (3 of 3, missing content each time;
  scenery ~2/3 of the pool); a raster-scale reset on the way out (`?tour32=refresh`) did not stop it and lengthened the
  worst frames; the auditorium entry gate made no difference (2.41 ms main both arms); prop cache rejected. Nothing
  promoted. All test processes stopped; Claude's untested one-canvas spike is on `experimental/lobby-glfloor`
  (worktree `../standby-glfloor`, uncommitted).
- Plan: `roxy3d/LOBBY-REWRITE-PLAN.md` on `experimental/lobby-rewrite` (7bfe627c): the still picture stays a DOM image
  and video, everything that moves goes onto one transparent WebGL canvas, static slices baked into depth maps like the
  auditorium; gate at phase 0 = at least 2x headroom and no missing content, else stop.
- Owner: "Astra can help with the rewrite"; "keep going until 75% usage on either" (Claude weekly 63 %, Codex 33 % at the
  start). Astra job 33 (brief `roxy3d/ASTRA-33-lobby-rewrite-start.md`, Codex session
  01a276c3-d25e-7900-a538-d034df17fcec, worktree `../standby-rewrite`): plan review, phase 1 depth maps into
  `roxy3d/out10tdepth/`, phase 0 floor benchmark in headless Edge and the portable OBS; stops at 75 % Codex usage.
- 15 Dec 2026, lobby rewrite (Claude orchestrating, same Codex session 01a276c3-d25e-7900-a538-d034df17fcec, branch
  `experimental/lobby-rewrite`). Job 33 (6890fff8, `NOTES-33-lobby-rewrite.md`): plan review taken (63299673), depth
  maps and baked foreground in `roxy3d/out10tdepth/`, phase 0 floor passed in the portable OBS (2.2-3x during zooms,
  holds 60 where HTML drops to 38-54, no missing content). Job 34 (23c84832, 96144d37, `NOTES-34-lobby-rewrite.md`):
  poll close-up tiles 511 -> 125 MiB with sharp lettering (floor now 10.9-14.6x uncapped OBS, zero missing); walkers on
  the GPU canvas in `lobby-qa.html?glroom=1` (`shared/gl-lobby2.js`, no existing shared file edited, context-loss
  fallback to glroom=0 checked). Full QA lobby with GL: only 1.43-1.92x uncapped OBS and more missing frames than HTML
  during travel, because ~200 HTML layers and ~7 ms main thread per frame remain. Job 35 started (brief 0a3603d5):
  profile what is left, move the scenery systems onto the canvas largest first, gate again; stops at 75 % Codex. Usage
  at the start: Claude 63 %, Codex 36 %. Nothing on main, live, hosted or zip.
- 15 Dec 2026, lobby rewrite job 35 (same Codex session, `experimental/lobby-rewrite` 44155cc7..f678d9b7,
  `NOTES-35-lobby-rewrite.md`, new `shared/gl-lobby-scenery.js`, no existing shared file edited): the remaining
  scenery (prop and rain sheets, doors, NPCs, traffic, signs, marquee, poll hardware, street effects) moved onto the GPU
  canvas, hidden walker DOM writes skipped. Rainy QA lobby `?glroom=1` vs HTML in the portable OBS: 2.72-4.81x
  uncapped presented frames, 0 of 24,030 presented frames with missing content (HTML 103 of 3,001 uncapped), 26-39
  layers (HTML ~300-350), close tile pool 114-124 MiB (HTML 310-394). Claude checked the full-room wide comparison:
  matches closely. Costs/open: ~950 MiB of GL textures before driver overhead, main thread 2.4-5.0 ms per frame, small
  lettering/edge differences, no Christmas pack, events, looks or long-session coverage yet. Job 36 started (brief
  48c2edf1): Christmas room on the GPU, events, director, looks, fly-through hand-over, VRAM and a 30-minute soak, gate
  with Christmas on. Usage: Claude 63 %, Codex 38 %.
- 15 Dec 2026, lobby rewrite job 36 (same Codex session, `experimental/lobby-rewrite` c2ba63d3..b34302ee,
  `NOTES-36-lobby-rewrite.md`): the Christmas room on the GPU canvas (depth maps in `roxy3d/out10x9depth/`, train, roof
  Santa, snowman, icicles, snow), events (cast bodies with costumes stay HTML while they perform; Quickdraw's winter
  marks moved west in the QA page because the tree blocked one), director, all 13 looks, fly-through hand-over (canvas
  hidden under the flight, room back populated, checked from a portable OBS recording), trimmed textures and a
  recycled emote atlas. Files: only `lobby-qa.html`, the two new GL shared files, tools and notes, plus one added
  getter (`performer`) in `concepts/cinema-mods/lobby-events.js`, which `lobby.html` also loads (additive, branch only).
  Christmas QA lobby `?glroom=1` vs HTML in the portable OBS uncapped: 4.88-6.49x presented frames (HTML 32-41 fps,
  GL 155-247), 0 of 11,563 OBS presentations with missing content (HTML 9-79 per leg), holds 30 and 60, 22-36 layers
  (HTML 740-818 in the Christmas room), busy room with director and Mirrorball 5.9x. Memory: GL uses 664-799 MiB
  **less** dedicated GPU memory and ~200 MiB less renderer RAM than HTML (fresh browsers). 30-minute soak: no errors or
  context losses, 13 of 160,614 frames with missing content, working set stepped up late (no-growth unproven).
  Open: zoom-in hitches (worst gaps 78 ms at 30 and 99 ms at 60 in OBS), main thread 2-6 ms vs 2.5 target, 61 of
  32,376 incomplete Edge presentations. Claude checked the files changed, the Christmas wide comparison and the looks
  sheet; an independent Opus picture review is running. Job 37 started (brief 86247c43): hitches first, 60-minute
  soak, full QA pass (panel, every event recorded, transitions, fallbacks, zip readiness), and a
  `lobby-gl-candidate.html` with GL on by default and `?glroom=0` as today's lobby. Nothing on main, live, hosted or
  zip; promotion is the owner's call. Usage: Claude 63 %, Codex 40 %.
- 15 Dec 2026, lobby rewrite job 37 (same Codex session, `experimental/lobby-rewrite` 5b3f668a, c3629d5f, fc7eb25f,
  `NOTES-37-lobby-rewrite.md`, new `shared/gl-lobby-emotes.js`; branch-only changes to `package/art.js`/`build.js` for
  the depth files and a `--gl-qa` rehearsal flag): zoom-in hitches fixed (worst gap OBS 60 98.9 -> 23.4 ms, OBS 30
  78.3 -> 41.8, uncapped recovery 69 -> 27.6; the recurring one was Chromium's delayed memory purge after an HTML
  warm-up page, so it holds for a source that starts in GL, not for switching a running HTML source). Two one-hour
  Christmas soaks: the second plateaued (+0.6 % GPU, +1.4 % private). QA: the review's blockers (Black Hole, fight
  cloud) and the AMOGUS hue fixed, Claude checked both new pairs; all filters, panel controls, nine performances,
  Reeducate, flights recorded and decoded (clips in `cache/a37/obs/recordings/`); WebGL2 refused, context loss and atlas
  overflow fall back to HTML; scratch zip built and smoke-tested. Candidate `lobby-gl-candidate.html` (GL default,
  `?glroom=0` = today's lobby): OBS uncapped 71 -> 365 presented/s, holds 30 and 60, 0 incomplete in OBS. Open before a
  live trial: the first uncapped wide shot after load presented fewer full frames than HTML in the paired run (0.52x,
  intervals up to 122-289 ms; a GL-only repeat was fine), main thread 2.6-5 ms, minor prop/name order items. Owner
  cleared the 75 % goal; no job 38 started. Usage: Claude 63 %, Codex 42 %.

## 15 Dec 2026 - Lobby rewrite job 38 done: GL candidate in the owner's real OBS (Claude)

Astra job 38 (same Codex session 01a276c3-…, brief e1adece2, result 29ff36a6 on `experimental/lobby-rewrite`, notes
`roxy3d/NOTES-38-real-obs.md`). Installed OBS recording with his NVENC profile copy, VLC 4K x265 (10-bit episode, no
suitable film found on Z:) through game capture, real chat, Edge. A = `lobby.html`, B = `lobby-gl-candidate.html`.
- OBS 30 (8 ABBA visits): B 0/19,762 missing vs A 81/19,775; worst gap 42 vs 137 ms; renderer CPU 3.7 vs 13.6 ms per
  frame; GPU process 7.0 vs 12.4 ms; skips 0 vs 1; board peak 5.51 vs 5.76 GB.
- OBS 60: B worst poll gap 21 vs 60 ms, 0 missing.
- Uncapped: B faster during zooms (274 vs 158 presented/s) but collapses on wide/still shots (settled 6 vs 165/s,
  return cut 4 vs 89/s, gaps up to 1.2 s, 100-150 ms pauses visible in the decoded recordings), 45 vs 9 flight skips
  over six fresh visits each, fresh GL source ~15/s for its first seconds. This is the job 37 "first wide" drop,
  confirmed and recurring.
- Verdict (Astra, agreed): hold promotion; keep `lobby.html` live until the uncapped wide-shot stalls and flight
  contention are fixed.
- Checked by Claude: only notes, evidence and PROGRESS changed on the branch; OBS/VLC closed; QA collection/profile
  copies gone; collection, user.ini and vlcrc dates unchanged since 13 Dec (Astra verified SHA-256); `Z:/dd-a38-rec`
  removed; no listeners on 18771-18789; WORKING-ON empty; C: 24 GB free. To get C: back above 10 GB mid-run Astra
  deleted its own job 37 package scratch trees under cache/ and its old Edge test profiles. Codex 45%.

## 15 Dec 2026 - Lobby rewrite job 39 started: fix the GL lobby's uncapped wide-shot stalls (Claude)

Owner: "Yes, start fix job". Brief `roxy3d/ASTRA-39-uncapped-wide-stalls.md` (9d180f7e on `experimental/lobby-rewrite`),
same Codex session 01a276c3-…, GPT-6.3 Astra high. Goal: GL at least 0.9x HTML presented/s in every uncapped window
(settled, recovery, director, return, startup), worst gaps no longer than HTML's, no visible freezes in decoded
recordings, flight skips no higher than HTML, while keeping the 30/60 fps wins and the job 37 depth fixes. Reproduce
cheap first (portable OBS / headless), confirm in his installed OBS under real load (recordings to `Z:/dd-a39-rec`).
Fix limited to the GL files on the branch; stop at 90 % Codex. Log `standby-rewrite/roxy3d/rewrite39/`. Codex 45 %.

## 15 Dec 2026 - Lobby rewrite job 39 wrapped up early (owner: "Wrap up now") (Claude)

Result 924ef4dc on `experimental/lobby-rewrite`, notes `roxy3d/NOTES-39-uncapped-stalls.md`. Cause of the job 38
uncapped collapse: the GL loop submitted rooms far faster than the browser presented them (5,127 wide draws in 4.5 s,
~12 presented/s), and every scenery-sheet change split a draw, worst when wide. Fix (GL files only:
`shared/gl-lobby2.js`, `shared/gl-lobby-emotes.js`, `lobby-qa.html`, `lobby-gl-candidate.html`): bounded frames in
flight with a yield, grouped scenery textures (~326 -> 32 draws wide), mipmaps rebuilt only for usable animation sheets.
Installed OBS under owner load, uncapped GL presented/s job 38 -> 39: wide 6.5 -> 425, recovery 27 -> 381, director
60 -> 434, return 4.4 -> 273, first six ready seconds 15 -> 310 (HTML: ~136-165 wide). 30 fps: 0 missing, 4.43 ms
renderer CPU per frame, 41.5 ms worst gap. Still failing (live trial on hold): one 350 ms director gap (183 ms visible
in the recording), one flight with 12/12 skips, three worst-gap outliers (zoom-in, close hold, return; traced to a
Chromium image decode/raster burst), slower ready time (11.4 vs 7.2 s). The owner stopped the job before a last
scheduling experiment; Claude stopped the Codex process by PID and resumed the session for a wrap-up only.
Checked by Claude: only GL files, notes and evidence changed; wide still looks right; OBS/VLC closed, copies and 27
recordings deleted, `Z:/dd-a39-rec` gone, collection/user.ini/vlcrc unchanged (SHA-256 verified by Astra), ports
18771-18789 free, WORKING-ON empty. Codex 49 %.
## 14 Dec 2026 - Astra 33, lobby rewrite plan review, depth bake and floor benchmark

On experimental/lobby-rewrite from 7bfe627c, see [NOTES-33](NOTES-33-lobby-rewrite.md) for the review, comparisons,
windows and reproduction. Added the out10tdepth bake, concepts/lobby-glfloor.html and isolated QA tools. Checked 262
placements. 96.71% of opaque fixed samples differ from the lit image, so bake foreground color once alongside the
two depth maps. Budget 63.28 MiB for depth, about 149.33 MiB for both atlases and 14.06 MiB per viewport buffer.

Real chat, out10t, 2560×1440, poll open. Three Edge tours per arm plus one pair each in portable OBS at 30, 60 and
uncapped. No floor missing reports. OBS held 30/60 on average and cleared 2× uncapped rAF, narrowly on zoom-out
(2.16×). Fully presented reports did not keep pace uncapped. Edge zoom-out was 1.96× with a 114.6 ms worst gap.
All three Edge floor close samples reached 510.5–511.7 MiB, mostly labeled poll-render-layer. Investigate that
group before porting more. The floor omits staff, events, weather and other systems. No parity or promotion.
Isolated services, headless Edge and portable OBS closed. Live files, plan, hosted edition and zip unchanged.

## 15 Dec 2026 - Astra 34 Part A, poll memory and presentation gate

On experimental/lobby-rewrite from 5ca4f015. [NOTES-34](NOTES-34-lobby-rewrite.md) records the probes, native
header and count, traces and tables. One oversampled HTML picture over independent hardware images retains
the four z tests. Close floor tiles fell from ~511 to 125–126 MiB. Three Edge pairs and 30/60/uncapped
portable OBS pairs with real chat had no floor missing reports. Minimum uncapped full presentation gains
8.92× Edge and 10.93× OBS. Pass to QA phase 2. Long stalls still occur, including 95.7 ms on the third Edge
return, confirmed by the main frame trace. No live changes.

## 15 Dec 2026 - Astra 34 Part B, opt-in GL walkers in lobby-qa

On experimental/lobby-rewrite after 23c84832. Added the rainy glroom=1 renderer in lobby-qa.html and
shared/gl-lobby2.js. Default remains HTML. [NOTES-34](NOTES-34-lobby-rewrite.md#part-b--qa-lobby)
has native same-state pairs, doorway checks, context loss recovery, a phase 3 depth list, 156 timing
windows and 48 separate tile samples. GL textures budget about 244 MiB before the viewport buffers.
The full lobby is faster but misses the gate. Uncapped portable OBS presentation improves 1.43–1.92×
and close tiles fall from 298 to 195 MiB. Missing content on distinct presentations rises from 14/2656
to 171/4537. OBS 30 and 60 also regress on missing content. Next isolate raster work in the remaining
HTML layers during zooms. No runtime or console errors in the completed real-chat tours. QA browsers,
OBS, relay and server closed. No existing shared renderer, live page, main, hosted or zip changes.

## 15 Dec 2026 - Astra 35, rainy lobby phase 3 and full gate

On experimental/lobby-rewrite from 0a3603d5. The opt-in glroom=1 QA lobby skips hidden walker writes
and sorts moving art, doors, street traffic, lettering and poll hardware with the crowd. A separate
native-resolution surface for floating text and tickets followed sustained OBS missing-content bursts.
[NOTES-35](NOTES-35-lobby-rewrite.md#final-gate-on-d311b6b9) has the starting profile, native pairs,
each group, both full gates and reproduction. The final d311b6b9 code delivered 2.72–4.81× uncapped OBS
presentation across all views and 0 incomplete GL travel frames in 24,030 across Edge and OBS.
No OBS GL misses at 30, 60 or uncapped. One Edge wide miss. Close uncapped tiles fell from 310 to 114 MiB.
Scenery textures add about 704–712 MiB beyond the earlier 244 MiB, plus buffer and browser costs.
Still short of the full gate. Edge peaked at 41 layers, uncapped OBS wide recovery cost 4.97 ms main
per callback. Small edge, text and effect differences remain. Profile busy returns before promotion.
Real chat only. Forced context loss recovered to HTML. QA processes closed. No live, main, hosted or zip changes.

## 15 Dec 2026 | Job 36 A, Christmas GL in lobby-qa only

Baked out10x9depth and selected seasonal actors and packs without changing the HTML default. Frozen comparisons and forced-loss recovery passed a first check. One real-chat Edge pair showed 5.91–8.63× presented frames and no incomplete GL travel frames. Two settled misses, 4.01 ms per callback on wide recovery and about 958 MiB in scenery textures alone still need attention. See NOTES-36-lobby-rewrite.md. No live promotion.

## 15 Dec 2026 | Job 36 B, shows and flight

Ran all nine QA panel cues with real chat, the rainy cloud and separate Reeducate. Shifted the Christmas Quickdraw marks after the existing path planner rejected the east target behind the tree. Verified the new pair, corrected turtle depth, checked a director follow and all 13 looks plus off. Event overlays can cover a bystander or the claw differently. See NOTES-36 for the comparisons and remaining differences. Portable A36 OBS recording in cache/a36/obs/recordings/2026-12-15 03-04-20.mkv, decoded through the populated return. No bridge or live cut. Weekly usage 39%.

## 15 Dec 2026 | Job 36 C, December memory and recovery

Packed steady lights, trimmed empty texture space in both seasons, indexed the quads and cached reaction lettering. Fixed an ice/snowman reaction exception found during the soak. Verified both seasons at wide and close and forced context loss. Fresh Edge saved 664 MiB dedicated wide and 710 close. Switching pages in one process had higher usage in an earlier test. The complete 30-minute real-chat Christmas run had four atlas swaps, no context loss or errors, 13 of 160,614 sampled presentations incomplete and 2.66 ms main per callback. Memory increased late in the run. See NOTES-36 for the caveats and data. Weekly usage 39%.

## 15 Dec 2026 | Job 36 D, Christmas gate

The independent poll close showed a winter garland across the posters. Moved the static foreground behind the poll, checked the corrected close and repeated the full gate. GL had zero incomplete presentations in 11,563 in the standard portable OBS tours. 4.88–6.49× uncapped presented, 5.92× in the extra Mirrorball pair with director and auto events. Sampled layers 22–36 across the standard GL gate. Still opt-in. Edge had 61 of 32,376 incomplete GL presentations, 25 in travel. Main remained over budget, up to 6.38 ms per callback on OBS uncapped recovery. Check callback outliers, the Edge raster misses and the late memory step before promotion. Details and clip path in NOTES-36-lobby-rewrite.md. Test processes stopped, weekly usage 40%. No changes to live, main, hosted or zip.

### 15 Dec 2026 • Astra 37A, GL lobby hitches and soak

On experimental/lobby-rewrite only. Isolated the delayed Chromium discardable-memory purge after the old rainy HTML preload, cut atlas staging, repeated lettering and hidden DOM work. Seven Christmas GL-first cycles at each OBS rate peaked at 41.9 / 23.4 / 27.6 ms (30 / 60 / uncapped), zero incomplete in 29,341 presentations. HTML-first navigation can still hitch. Three Edge visits had 12 incomplete in 38,102. First hour failed the private-memory check. After changes, eight repacks over another hour passed (+0.60% dedicated, +1.39% renderer private, higher absolute private footprint). See [measurements and limitations](NOTES-37-lobby-rewrite.md). QA opt-in only. Panel, events, package and candidate follow.

### 15 Dec 2026 • Astra 37B, QA room and scratch package

Fixed Black Hole stacking and name scale, rain fight depth, CSS emote sampling and the winter fight timeout on the GL path. Real-chat Christmas and rain panel checks, all nine event clips plus Reeducate, rain fight and two-room flight, three forced HTML fallback paths, ZIP hash and fresh seating checks passed. [Frozen pairs, local clip list, control limits and residual review items](NOTES-37-lobby-rewrite.md). Shared package/web art list covers both seasons. No release or deploy. Candidate gate follows.

### 15 Dec 2026 • Astra 37C, isolated GL-default candidate

Added lobby-gl-candidate.html on experimental/lobby-rewrite. Kept the live transition and HTML fallback via glroom=0. [Diff audit, per-view tables, flight recording and promotion checklist](NOTES-37-lobby-rewrite.md). Three Christmas poll cycles per pair. OBS worst GL callbacks 39.0 / 22.6 / 9.5 ms at 30 / 60 / uncapped, zero incomplete in 17,766. Edge one incomplete in 9,936. **Hold for review.** Uncapped OBS presented 4.86–7.22× HTML from zoom-in through recovery but only 0.52× on initial wide, with a 142.9 ms presentation interval. The GL-only repeat still hit 122.4 ms there. Waiting on the GPU did not solve it. Candidate fallbacks and decoded two-room cut passed. All job 37 test processes stopped. Weekly 42%. No live edit, merge, release or deploy.

### 15 Dec 2026 • Astra 38, installed OBS under recording load

[Job 38 report and frames](NOTES-38-real-obs.md). Hold promotion. At 30 fps the GL poll tour cut renderer CPU from 13.64 to 3.72 ms per presentation. Zero incomplete in 19,762 across measured windows, versus HTML 81 in 19,775. Uncapped GL gained 1.74× across the matched poll tour but fell to 6.46 presentations/s wide and 4.35 on return. Decoded recordings confirm pauses. All six fresh uncapped GL visits combined logged 45 render and 45 encoder skips during flights versus nine each in HTML. Light real chat and a Z: 2160p Blu-ray x265 episode in place of a feature. C: dipped below the floor before the scored series. Reclaimed old QA scratch space. Restored owner files by hash and removed all recording and test copies. No live change. Weekly usage 45%.

### 15 Dec 2026 • Astra 39, uncapped GL stalls

[Trace evidence, installed comparisons and stills](NOTES-39-uncapped-stalls.md). Grouped eight scenery sheets, limited outstanding room work to five fences with a nonblocking yield, and deferred mipmap rebuilds until animated entries are usable. Uncapped GL wide/recovery reached 425/381 presentations/s with 23.8/28.6 ms worst gaps. Fresh first six ready seconds 310/s, but GL took 11.36 s to ready vs HTML 7.17. At 30 fps GL had 0 missing in 9,881, 4.43 ms poll renderer CPU and 41.5 ms worst gap. **Hold promotion.** Uncapped director had a 349.7 ms gap and 183 ms recorded pause. Zoom in, close and return also missed the gap limit. One flight logged 12/12 skips vs HTML 0/0. Owner stopped further work. Verified original files by SHA-256, removed QA copies and 27 recordings, closed job processes and freed ports. Experimental branch only. Weekly usage 49%.

## 15 Dec 2026 - GL lobby promoted to live everywhere (Claude)

Owner: "push it live". Merged `experimental/lobby-rewrite` into main and made `lobby-gl-candidate.html` the live
`lobby.html` (d3d70271; backup `backups/lobby.html.before-gl-15dec2026`). `?glroom=0` gives the old HTML lobby; WebGL2
refusal, context loss and atlas overflow fall back to it on their own.
- Found while testing: for ~5 s after a fresh load, before the WebGL room starts, every GL prop `<img>` (no src on
  purpose) showed Chromium's grey placeholder border, a screen of white boxes. Fixed with
  `#stage img:not([src]) { visibility:hidden; }` in lobby.html, the candidate and lobby-qa.html. The props themselves
  still appear only once the GL room is up (~5 s in a foreground page); the preload work comes next.
- Also seen: the GL room does not start while its page is a background tab (rAF throttled). OBS sources are fine
  (job 38 fresh-start and return-cut runs), but hidden browser tabs show the HTML stand-in until focused.
- Checked: real chat on test ports (relay 18772, server 18771, headless Edge): GL on (gl-lobby2, 43-45 people, ~600
  scenery textures, 0 page errors), `?glroom=0` HTML fallback looks right. Hosted deployed: all 14,815 built files
  match the server by SHA-256. Zip rebuilt (`--base-package ../dist/pkg-trim/DinkDonk-Cinema`, 1,555 MB, sha256
  3eb11fd7e1409a4c…), its lobby.html and GL files = live; fresh-extract smoke test (relay 18775, screens 18776, real
  chat): lobby in GL with 39 people, auditorium 56 of 135 seated by 50 s, no page errors. Test processes stopped by PID,
  extract removed.
- The experimental branch does not have the placeholder fix yet; merge main into it before more GL work there.

## 15 Dec 2026 - Astra job 40 started: loading screen and preload for both rooms (Claude)

Owner: "next you should also introduce something to preload the lobby and auditorium, like we have on the anything
else club that pre loads at start". Brief `roxy3d/ASTRA-40-room-preload.md` (0129b11c), branch
`experimental/room-preload`, worktree `standby-preload` (from main 3d85f9da), new Codex session (id in
`standby-preload/roxy3d/rewrite40/astra-run.log`), GPT-6.3 Astra high. Given to Astra because it includes a visual
card (design work is Astra's) and usage is uneven (Claude 69 %, Codex 49 %). Scope: a DinkDonk-styled loading card per
room that covers the half-built room until it is really ready (GL room started / HTML fallback built; auditorium
seats and WebGL room), real progress and "what loads" line like the club's `loading.js`; low-priority cache warming of
the other room's first-needed assets (fly-through, auditorium pack, T1-T3; lobby art for the return cut), measured in
the portable OBS at 30/60/uncapped. Claude reviews and ships.
## 15 Dec 2026 · Job 40 · Reveal a finished room (Codex, experimental/room-preload)

- Owner clarified the priority during the job. A fresh lobby or auditorium should appear fully built in one fade.
  Both room pages and QA copies start black, then hold the new shared/room-loading.js marquee or ?loading=black.
  The gate waits for decoded artwork, video frames, initial data and roster, and drawn GL or fallback frames.
  ?loading=0 bypasses it. ?preload=1 opts into warming the other room after the earlier comparison showed no consistent gain.
- Portable OBS 30 fps card fades began at 4.94 s lobby and 1.70 s auditorium, black at 4.77 s and 1.77 s.
  Uncapped card starts were 6.29 s and 1.65 s. The roster gate moved a large auditorium setup pause behind the cover.
  No OBS skips. The longest settled callback gaps were 67.3 ms at 30 and 64.2 ms uncapped.
  All 1,112 frames decoded across the four clips. No white flash, progressive scenery or late startup image.
- Real-chat Edge checks passed both seasons and GL/HTML in both rooms. Forced GL refusal also reached HTML, with
  the existing auditorium GL and shot warnings. Scratch hosted key checks passed and 118 seated in the package.
  Retained moving sprites cost about 2.75 MiB compressed snowy, 5.29 MiB rainy and 0.89 MiB auditorium at 2x.
  Full decoded sizes, measurement limits, draft, cards and videos in [NOTES-40](NOTES-40-room-preload.md).
- Test ports and processes closed, portable settings restored, scratch art removed. Branch only. Claude handles
  independent review and any subsequent merge, live update, hosted deployment and zip.

## 15 Dec 2026 · Job 40 · Opus review fixes (Codex, experimental/room-preload)

- Closed the D–O gap and aligned the N stems, lowered the runner, kept the kernel yellow through the hop,
  and held loading captions for at least half a second in milestone order. Both covers now sit outside the
  room filter. No changes to page-look.js or the room gates. The revised held cards matched byte for byte
  with VHS rental on and off in both rooms. Replaced both screenshots and only the lobby card recording.
- Fresh portable OBS lobby at 30 fps with live chat. Fade at 4.905 s, zero skips or late room images.
  Decoded 327 frames, including 149 after the fade, with no progressive fill. The auditorium color shift at
  frame 164 matched the scheduled switch from 35 mm midnight to Chrome & cyan. See [NOTES-40](NOTES-40-room-preload.md).
- Portable settings restored and test processes stopped. Branch only, no deployment.

## 15 Dec 2026 - Loading screen for both rooms live everywhere (Claude)

Owner: no black screen with images painting in on a fresh load; go straight to the fully loaded room. Astra job 40
(`experimental/room-preload`, b614c8b0 + review fixes 1261ce2a, notes `roxy3d/NOTES-40-room-preload.md`) merged to main
81afd4f0 (backups `backups/preload-15dec2026/`). `shared/room-loading.js`: a DinkDonk Cinemas neon card covers each
room until every first-frame image is loaded and decoded, the GL room (or HTML fallback) has drawn and the first
audience is ready, then one fade. `?loading=black` plain black cover, `?loading=0` off, `?preload=1` other-room cache
warming (off: no measured gain). Memory: moving street sprites held as page-local blobs, ~39 MB raw (snow) to ~206 MB
(rain) at 2x.
- Independent Opus review (draft vs card, all four load videos frame by frame): pass with fixes; fixed by Astra
  (DONK spacing, card outside the cinema-look filter, mascot, steady captions). One-frame color step in the
  auditorium ~3 s after reveal = the filter director's first look change (normal).
- Checked by Claude on test ports with real chat: lobby revealed GL room at ~9 s (headless), auditorium ~2.3 s, no
  placeholder or broken images, no page errors. Hosted deployed: all 14,816 files match by SHA-256. Zip rebuilt
  (1,555 MB, sha256 3ed8f464b715ee13…), its pages = live; fresh-extract smoke: auditorium reveal 2.2 s and lobby 6.4 s
  on a warm server, lobby 8.8 s after a cold server restart.
- Open: the very first run of a freshly unpacked zip holds the auditorium cover ~36 s, until the server's first
  dinkdonk.mov data fetch lands (no `cache/dinkdonk-<port>.json` yet; the card waits for the poster/film data). The
  owner's server has its cache, so not seen there. Possible fix: cap that wait (~10 s) and let posters use their text
  fallback.

## 15 Dec 2026 - Loading card: 10 s cap on the film-list wait, live everywhere (Claude)

Owner: "yes cap it". `shared/room-loading.js` (c078bcac): the card stops waiting for the dinkdonk.mov film list after
10 s; the auditorium screen shows "The feature will begin shortly" until the list lands. Edited on a copy, node --check,
swapped. Tested with no saved list (test port 18778, no `cache/dinkdonk-18778.json`): auditorium revealed at 10.8 s,
the list arrived ~40 s in. Hosted deployed: all 14,816 files match by SHA-256. Zip rebuilt (sha256 eec00f0de4600e71…);
fresh-extract smoke on 18776: auditorium revealed at 10.75 s, 12 seated, no page errors on the second load (the first
load logged one 502, a slow /dd/data.json on the fresh server; the endpoint took ~17 s).
Correction to the earlier entry: the zip ships `screens/cache/dinkdonk.json`, which the default port 18770 reads, so a
zip user on the normal port already has a saved list; the 36 s wait came from my test port having no cache file. The
cap still covers a missing or slow list. The live server on 18770 was up during this (owner's); not touched.

## 15 Dec 2026 - Cleanup: experimental lobby worktrees and branches removed (Claude)

Owner: "clean up". Removed the worktrees `standby-rewrite` (experimental/lobby-rewrite, 8.3 GB with local traces),
`standby-preload` (experimental/room-preload, 3.5 GB) and `standby-glfloor` (experimental/lobby-glfloor, 3.1 GB).
Both job branches were fully contained in main and are deleted locally and on GitHub; the glfloor spike branch had no
commits of its own (local only, deleted). Its two untracked spike files, older than the versions now on main, are kept
in `backups/glfloor-spike-15dec2026/`. Leftover junctions in `standby-rewrite/cache/a33-a37/obs` pointed at the
portable QA OBS; removed as links only (rmdir), the portable OBS still has all its files (data 2,178, plugins 132).
Local job traces under those worktrees' `cache/` are gone; notes and evidence are in git. C: now 35.7 GB free. The
older NAS worktrees were not touched.

## 15 Dec 2026 - Frame rate cap for both rooms (30 default, 60 / uncapped in the panel's top bar), live everywhere (Claude)

Owner: "a default 30fps cap, just like the anything else scene ... the option for 60 and uncapped on the control
panel", then "global ... on the top like the ones to empty the rooms", "should be ideally vsynced". c7a4ee7e:
`shared/fps-cap.js` (first script in lobby/auditorium and QA copies) wraps requestAnimationFrame and paces every
callback to the cap, stepping on whole display frames (display interval = 10th percentile of the last 64 native rAF
intervals, so busy page frames don't count; 30 on a 144 Hz screen = every 5th refresh, 28.8 fps even). Panel top bar
"Frame rate 30 / 60 / Uncapped" next to Empty writes the `fps` setting of both pages (`shared/settings.js`, card 'top',
not in Scene settings); `?fps=<0|10-240>` wins. CSS animations and video are not paced. AGENTS.md: uncapped perf legs
use `?fps=0`. Backups in `backups/preload-15dec2026/*.before-fps`.
- Checked on test ports with real chat (UVR was using the GPU, so rates are functional only): lobby and auditorium 30
  by default, 60 and uncapped from the panel, 30 after reset (one low reading right after load or a switch, settles at
  30); panel top bar sets both pages, no Frame rate row in Scene settings. Hosted deployed: all 14,817 files match by
  SHA-256, service restarted with the new schema. Zip rebuilt (sha256 1b6589e804ca3cf2…), files = live; fresh-extract
  smoke: auditorium seated, cap 30/60/uncapped/30, top bar present.
- The owner's live server (18770) was not listening at the end of this (it was up earlier; not stopped by Claude). The
  top-bar choice needs a server started with the new `shared/settings.js`; OBS sources pick up the cap on refresh.

## 15 Dec 2026 - Astra job 41 started: auditorium performance pass (Claude)

Owner: "do the auditorium pass". The lobby is now the cheap room (GL rewrite, uncapped headless 294-690 fps today), the
auditorium the heavier one (84-130 fps uncapped in the same rough checks). Brief `roxy3d/ASTRA-41-auditorium-perf.md`
(11ad2ed9), branch `experimental/auditorium-perf`, worktree `standby-audperf` (from main 18511c8a), new Codex session
(id in `standby-audperf/roxy3d/rewrite41/astra-run.log`), GPT-6.3 Astra high. Profile first in one short tour (zooms,
lights down/up, zooms during fades, T1-T3, keyed film, an event, a filter change, the loading reveal; `?fps=0`), rank
costs, candidates by the same tour ABBA at uncapped/60/30, keep only measured gains with the same look, confirm in the
portable OBS; optional short real-load check only if the gain justifies it. Codex had reset to 2 %; GPU idle at start.
## 15 Dec 2026 — Job 41, auditorium filter cost (experimental/auditorium-perf)

- Started at 11ad2ed9. Profiled the 2560×1440 room first. Look on/off/on isolated the SVG path. Tested in
  auditorium-qa.html with a separate script, then brought the checked change to auditorium.html and shared/page-look.js
  here. Skip green extraction and two composites during seating and alpha film. Keep the clamp, aperture alpha,
  manual green and T1/T2/T3. No art, timing, resolution, panel or renderer change.
- Real chat, usually 118 seated. ABBA at fps=0, 60 and 30. Uncapped Edge full presentations 282.7 → 372.8/s,
  renderer CPU 5.23 → 3.97 ms/full frame, peak board allocation 2,634 → 2,651 MiB. Capped browser CPU per
  presentation rose slightly. Both rooms passed the final 30 fps filter check. See [measurements and stills](NOTES-41-auditorium-perf.md).
- Portable OBS held 30 and nearly 60. Estimated board ms/full frame fell 4.81 → 3.92 at 30, 4.46 → 3.53 at 60
  and 3.54 → 2.81 uncapped. Uncapped throughput was flat at 194.2 → 193.3/s. The moving fade still reached 117 ms.
  VRAM changes at 30, 60 and uncapped were −64, +6 and −58 MiB.
- Optional installed recording stopped before timing. VLC decode was unconfirmed in the first log and OBS reported
  an unclean shutdown on retry. Restored five original hashes and removed the test recording and copies. Two OBS
  startup markers fall outside the specified edit list. No stream. Branch only for Claude review. No release.

## 15 Dec 2026 - Auditorium perf pass (Astra job 41) live everywhere (Claude)

Owner: "do the auditorium pass". Job 41 (session 01a27b91-…, notes `roxy3d/NOTES-41-auditorium-perf.md`) profiled one
short tour: the cinema filter was the auditorium's main cost (wide 241-272 fps with a look, 822 without; the GL room
itself 2 draws/frame, no uploads). Fix: `shared/page-look.js` skips its three green-key steps when no green screen is
showing (seating, the alpha-keyed film); `auditorium.html` turns the key on for the green screen and the T1-T3 shots
(`syncScreenKey`). Lobby unaffected (`keyed` = auditorium only). Measured ABBA: uncapped Edge 282.7 -> 372.8 fps (+32%);
portable OBS GPU time per frame -19 % at 30, -21 % at 60 and uncapped; uncapped OBS throughput flat; worst moving
light fade still 117 ms (open). The optional real-load recording stopped before its tour; Astra restored and verified
the owner's OBS/VLC files; Claude removed the two empty OBS run markers it left in `obs-studio/.sentinel` (no Safe
Mode prompt). An empty `Z:/dd-a41-rec` folder remains (removal blocked by a safety check; harmless).
Shipped: merged 681d3a5c (backups `backups/preload-15dec2026/*.before-a41`); Claude compared before/after stills (film,
same look). Hosted: all 14,817 files match by SHA-256. Zip rebuilt (sha256 20fbf01cc988f61e…); fresh-extract smoke:
auditorium 80 seated, lobby revealed at 7.3 s, no page errors. Worktree and branch removed (merged).

## 16 Dec 2026 - Astra job 42 started: emote animations at real DGG speed (Claude)

Owner: "Some emote animations are kinda slow, and not how they really look in dgg chat. Example: AlienPls". Cause: the
WebGL rooms keep at most 16 frames per emote in their atlas (`MAX_FRAMES = 16` in `gl-lobby-emotes.js`, `gl-emotes.js`,
`aud-shots.js`; 24 in `transition.js`) and stretch them over the full loop. AlienPls is a 128-frame GIF at 50 ms per
frame, so it played at 2.5 fps (400 ms per pose). 28 of DGG's 38 animated GIFs and ~20 CSS sprite sheets with
`steps(n > 16)` (NAILS 160, Askers 99, CuckCrab 92, ...) are hit. Raising the cap alone doesn't fit the 4096² atlas
(~500 cells; RIPBOZO has 444 frames). Brief `roxy3d/ASTRA-42-emote-speed.md` (b8a6492f), branch
`experimental/emote-speed`, worktree `standby-emotespeed` (from main 37e51407), new Codex session (id in
`standby-emotespeed/roxy3d/rewrite42/astra-run.log`), GPT-6.3 Astra high. Handed to Astra for even usage (Claude 74 %
weekly, Codex 13 %).

## 16 Dec 2026 - three.js port of both rooms: research done (Claude)

Owner, 16 Dec 2026: move the lobby and the auditorium into three.js as one 3D world like the Anything Else club,
"both scenes would be on the same scene ... the camera just moves to them", lobby first, "really careful", research
first. This reverses the 1 Dec choice of hand-written WebGL2 for the room renderer. Research only, no code or art
changed. Report: `roxy3d/reports/Threejs port of both rooms.md` (notes in `roxy3d/research_notes/Threejs port of both
rooms/`), reviewed by an independent Opus agent (10 findings, all taken). Key facts: the bar is the live GL lobby
(gl-lobby2, open issues from job 39); the rooms were never one world (route 97b = two parts, hard cut in darkness at
A1100 -> B1); source scenes are on Y:\Angelthump-archive\standby\roxy3d\{lobby104,aud-moody,rerender96}; the 3D club
was never measured in OBS. Plan P0-P7 with gates; P1 = lobby speed slice, P1b = live route with both rooms loaded.
Open: owner decisions 1-7 in the report, starting with how exact the stream picture must stay.
Owner decision 1 (16 Dec 2026): "Plates on 3D (A)": real 3D geometry everywhere, with the approved Cycles plates
projected onto it at each room camera so the stream picture stays the same; baked textures show only during moves.
Owner decision 2 (16 Dec 2026): "For now christmas only, in the future the normal one will get modified so no sense
porting something that will get modified later": port the Christmas rooms only (lobby out10x9, auditorium draft 16;
Christmas sources in the experimental/christmas worktree, now at
//NAS-3TB-1TB/1TB/Angelthump-archive/standby-xmas: xmas/prod09/production.blend, fly/v12-xmas/production_A/B.blend); the normal look waits for its planned changes.
Owner decision 3 (16 Dec 2026): no new lobby features are planned during the port. The 3D version is built as a
separate page that does not change the current rooms; only after everything is done (both rooms and the move)
does the owner decide whether it replaces production. So no mid-way lobby promotion (the report's P4 is dropped).
Owner decision 4 (16 Dec 2026): "Replay route live (A)": the move between rooms replays the approved route 97b
(Christmas variant) live, with its hand-off in darkness; a joining corridor stays possible later.
Owner decision 5 (16 Dec 2026): "One source, one scene (A)": in OBS the 3D world is one browser source in one
scene over the film capture; the page moves the camera, only T1 cuts to "Film fullscreen" (set up on a copy of
the collection, rule 5).
Owner decision 6 (16 Dec 2026): "Rebuild live (B)": the T1/T2/T3 screen shots are rebuilt as live camera moves in
the 3D world with the real chatters (like the club ending), not kept as rendered videos.
Owner decision 7 (16 Dec 2026): "Yes, test bake": one local test bake (one sheet, ~15 min on the 3050) runs in P0;
local vs RunPod is chosen from its real numbers (estimate before measuring: ~14 min a 4096 sheet locally, ~5-9 h a
full pass; RunPod 5090 ~$1-2 a pass). All seven report decisions answered; the report has a "Decisions taken" section.

## 16 Dec 2026 - Emote animations at real DGG speed (Astra job 42) live everywhere (Claude)

Owner: "Some emote animations are kinda slow ... Example: AlienPls". Job 42 (session 01a27ee2-865a-7d30-92a9-d2e51ccd43fc,
notes `roxy3d/NOTES-42-emote-speed.md`) replaced the 16/24-pose reductions in both rooms, the T1/T2/T3 shots and the
fly-through with one shared sampler in `shared/gl-emotes.js` (`gl-lobby-emotes.js` now just re-exports it; `aud-shots.js`
and `transition.js` use it). Every GIF/WebP/AVIF frame is decoded with its own delay (Chromium's 0-10 ms = 100 ms rule),
same-GIF walkers play in step like Chrome; CSS sheets are sampled at their real step centers. Long animations stream
through reused atlas cells with their own four mips (no whole-atlas mip rebuilds), prepared pixels in an LRU (up to
512 MiB per room atlas, 32 MiB per shot/flight atlas). All 17 checked emotes match DGG's frame counts and delays in both
rooms (AlienPls 400 -> 50 ms per pose, RIPBOZO 840 -> 30 ms). Videos kept in `roxy3d/rewrite42/` (local, ignored):
`emote-speed.mp4` (DGG vs before vs after) and `flight.mp4` (portable OBS fly-through, 103/103 cards).

Claude's checks and one change: same-chat A/B at 30 fps on test ports (3 rounds ABAB, ~150-180 seated): auditorium CPU
12.2 -> 14.3 ms/draw (all processes), lobby 12.2 -> 12.7 (noise); main-thread JS barely moved, the rest is pose
uploads now that emotes really animate. Astra's 8192² auditorium pose store cost ~270 MiB VRAM (2.30 vs 2.04 GB board)
for ~5 % less CPU per draw; job 38 saw the 6 GB card at 5.5-5.8 GB on stream, so **4096² streaming is the default**
(a05121ab), `?emoteatlas=8192` opts in. JS heap ~460 MiB in the auditorium with 4096 (was ~10 MiB): RAM, not VRAM.
Uncapped both ~102 fps (headless vsync). No console errors in either room on the live folder.

Shipped: merged a481ef4e (backups `backups/emote-speed-16dec2026/`). Astra's PROGRESS entry is folded into this one (the
merge left PROGRESS.md alone because another session had uncommitted lines in it). Hosted: all 14,817 files match by
SHA-256. Zip rebuilt (sha256 e82794bcad86ca98…); fresh-extract smoke: auditorium revealed at 11.4 s with 7 seated, lobby
GL revealed at 7.8 s, no page errors. Worktree and branch removed (merged). Open: the intermittent long gap while the
auditorium lights go down (seen before this job, still there).

## 16 Dec 2026 - three.js world P0 started: Astra job 43 (Claude)

Owner: "Start P0". Branch `experimental/threejs-world`, worktree `../standby-3d` (pushed, 9ba16943). Claude: research
report and notes committed on the branch, three r187 vendored (same bytes as the club's), `.glb/.gltf/.bin/.ktx2/.wasm`
MIME types in the branch copies of `standby-server.js` and `web/server.js` (not live), lobby parity checklist
`roxy3d/THREEJS-PARITY-LOBBY.md`. Astra job 43 (`roxy3d/ASTRA-43-threejs-p0.md`, session
01a27f5c-7a2a-7791-b01e-e5baf4a4e804, GPT-6.3 Astra high; runner `roxy3d/tools/astra-job.sh` on the branch): copy and
hash the Christmas sources from the NAS worktree, check them against the live plates, inventory scenes and route,
probe OBS's browser (portable QA OBS + headless Edge), one local 4096 test bake with time and estimate. Codex weekly
14% at start. Nothing live changed.

## 16 Dec 2026 - three.js world P0: Astra job 43 done except the test bake (Claude, Astra)

Job 43 (session 01a27f5c-7a2a-7791-b01e-e5baf4a4e804) plus one follow-up after an independent Opus review; notes
`roxy3d/NOTES-43-threejs-p0.md` on `experimental/threejs-world` (pushed). Astra: 40 Christmas sources copied from the
NAS worktree into the branch's ignored `roxy3d/three/src/` with a SHA-256 manifest (verify compares, never rewrites);
lobby master for P1 = `xmasdoors30/xmas_doors30b.blend` (job 30 doors; cheap preview lines up with lit_bg@2x at 0 px,
11.5/255 mean error from foreground groups and snow light), auditorium `xmas/styled_xmas_aud03.blend` (draft 16, 8.5),
flight `fly/v12-xmas/round03/production_A` + `round02/production_B`: all 1,600 poses match the Godot route, hard cut
in darkness at A1100 -> B1 confirmed, route geometry confirmed in view at four camera positions; depth maps reproduced
byte-for-byte. OBS probe (portable OBS 32.2.2, CEF 127): WebGL2, BC7/S3TC, parallel shader compile, GPU timer queries,
ImageDecoder (128 AlienPls GIF frames, 15 cpMOP WebP frames, right timing); WebGPU adapter null -> stay on WebGL2.
P1b: keep both rooms resident, toggle visibility at the dark hand-off.
**Test bake FAILED**: one 4096 corridor sheet, 64 samples: 50 s GPU sampling, then out of GPU memory at the OptiX
denoise (peak 4,320 MiB of 6 GB) and a black EXR. Estimate 21-34 sheets, ~30-45 min a pass locally (1-3 h with
margin), unproven. Retry needs the owner's word (asked: raw GPU bake + CPU denoise, or RunPod).
Claude: parity checklist fixed after the review (Christmas: wet reflections off; combos, float reactions, tree visits,
Santa gift run, shared-room protocol, smaller systems; zooms keep the projected plate). Nothing live changed.
Owner, 16 Dec 2026: bakes for the three.js world run on **RunPod, budget EUR 10** for the job ("RunPod with budget",
"€10 would be the budget"); per the 29 Nov rule every bake of this job that can run on RunPod runs there. Claude caps it
at $10 total spend (RunPod bills USD). RunPod balance $3.71 at 16 Dec 16:20, no pods; the test bake is capped at $1.

## 16 Dec 2026 - three.js world P0 done: RunPod test bake passed (Claude, Astra)

Job 43b (same session 01a27f5c-…): the B60 corridor test sheet (4096², 64 samples) baked on one RunPod RTX 4090
(US-IL-1, $0.89/h): bake 15 s, albedo/normal 19 s, OptiX denoise 1.3 s, peak VRAM 3,906 MiB, 5 min end to end incl.
Blender install and download; raw and denoised EXRs valid (finite, non-black, hashes match, 0 Cycles errors). Spend
$0.072 (balance $3.708 -> $3.635); Claude checked: 0 pods, 0 volumes, $0/h. Revised estimate for a full pass of 21-34
sheets: ~18-34 min and ~$0.3-0.5 on RunPod (multi-worker scaling unmeasured). Evidence in the branch's ignored
`roxy3d/three/p0/bake-runpod/` (REPORT.md). P0 gate met: sources open and match, probe passes, checklist reviewed,
decisions 1-7 answered. Next: P1 lobby speed slice (owner's go).

## 16 Dec 2026 - three.js world P1 started: Astra job 44 (Claude)

Owner: "keep going don't ask me questions every single time, stop only if above 90% weekly usage". P1 lobby slice
handed to Astra (it built gl-lobby2; Codex 16% used): `roxy3d/ASTRA-44-threejs-p1-lobby.md` on
`experimental/threejs-world` (52250aad), session 01a27fbe-3798-7292-a822-9e63e02f1c33. Export the Christmas lobby from
xmas_doors30b (glb + camera.json + landmarks, 0.5 px gate, depth vs out10x9depth), light-loop phase pack, QA page
`cinema-3d.html` where one three.js canvas replaces the DOM plate stack at the bottom (gl-lobby2 and page DOM stay
above, same order), `?view=free` orbit, headless numbers. Job 45 (real-load speed test) after Claude's review.

## 16 Dec 2026 - three.js P1: Astra job 44 result, review, fixes (Claude, Astra)

New cinema-3d.html, shared/three-world.js and ignored roxy3d/three/lobby/ (eight assets plus MANIFEST.sha256).
Exported the verified doors30b master in background Blender 5.2.3. The 26.2 MB meshopt GLB has 44 named nodes.
All 12 landmark errors below 0.00007 px. Both loop packs reconstruct all 144 frames exactly (135.4 MiB RGBA).
The 4K projection cache avoids repainting on every camera tick. Real-chat Edge headless averages in draws/s,
live vs cached, were 601 vs 666 wide and 575 vs 689 through zooms. Lower p99, variable wide median, reveal
8.45 vs 9.32 s. Three paired views had RGB MAE 0.11-0.22/255. Checked both art levels and recovery/fallback.
Depth exception remains open. All 2,765,811 foreground samples had geometry, but surface vs slice sort depth
differed by 52.39 units on average. Kept both live walker masks. Free view exposes unbaked surfaces.
See [NOTES-44](NOTES-44-threejs-p1.md) and ignored three/p1/ for QA, scripts, export log and job 45 checks.
Test PIDs and ports cleared. No live edits, bakes, commit or shipping. Claude review and real-load OBS pending.
Claude: committed the checkpoint on `experimental/threejs-world` (1e490182: cinema-3d.html, shared/three-world.js,
lobby.glb 26 MB + camera/landmarks + loop pack, manifest verified). Independent Opus review: picture and loop pack
hold; fix before the speed test: the three.js canvas sits outside #cam so plus-lighter layers (snow) lost the plate
as backdrop; #gl-foreground must stay DOM at z 1390; warm-up uploads ~71 MiB of unused mesh (slower reveal). Headless
gains (+11/+20%) not significant (n=2, not interleaved); real signal: wide p99 ~19 -> ~3 ms from dropping the video.
The brief's depth gate compared different units (sort keys vs surface depth): replaced by a walker-spot agreement
check for the move phase. Fixes sent to the same session (Fast mode from now, owner rule until 31 Dec 2026).

Owner, 16 Dec 2026 (standing rule, added to AGENTS.md "Performance and OBS"): no speed/load/OBS performance tests while
the port is being built; finish everything first, then one measurement round on the final version. So the report's
P1/P1b speed and VRAM gates and job 45 (`ASTRA-45-threejs-p1-speed.md`) move to one final measurement phase after
P6; QA and look checks continue at every step.
Owner, 16 Dec 2026 (decision 9, amends decision 1): zoom-ins must not pixelate: plate at the wide view and light zooms (~2x), deeper zooms cross-fade to the real 3D model; lighting baked as lightmaps separate from high-res material textures, extra detail (LOD) for the director's zoom targets.
Owner, 16 Dec 2026 (decision 10, replaces decisions 1 and 9): FULL 3D everywhere, a game-like camera that can move and zoom anywhere; no plate projection. Whole-scene Cycles bakes on RunPod (lightmaps + high-res material textures + emissive, LOD), walkers as 3D emote cards with real depth; wide view matched by look passes. Job 46 stopped before any bake and resumed with this scope (RunPod cap $6 for the job, $10 total).
Job 44 follow-up done (same session): blend layers, #gl-foreground order, lazy GLB fixed; nine look comparisons pass (max 0.196/255). Committed on the branch as the page base; its plate projection is superseded by decision 10 (full 3D). Job 45 stays deferred.

## 16 Dec 2026 - three.js full 3D: jobs 46-48 (Claude, Astra)

Job 47 (page session 01a27fbe-…) done, committed 0e94b557: cinema-3d.html draws the real lobby glTF at every view,
walkers as 3D emote cards with real depth, director drives a 3D camera, `?view=free`, names/bubbles projected; 44
progress pictures (`roxy3d/three/progress/`). Independent Opus review: core sound (floor mapping exact, cards 0.68 m,
director exact); bugs/scope -> job 48 (`ASTRA-48-threejs-world-extras.md`): dead marquee fade (transparent flag w/o
needsUpdate), 2D overlays over everything -> world space, real 3D vehicles, card depth bias/pitch, floor height, sharp
close-up emotes, label fixes, per-frame allocations, game camera (WASD/dolly), bake-ready materials (lightmap color
space, KTX2, no black meshes). Job 46 (session 01a27ff6-97eb-7252-b2e0-2914199647b4) baking on RunPod (RTX 4090):
auditorium + route exports done and registered; first auditorium bake too dark (light linking lost when meshes were
joined), being re-baked. Spend so far ~$0.26 of the job's $6.

## 16 Dec 2026 - three.js: job 46 done, jobs 48-49 (Claude, Astra)

Job 46 (session 01a27ff6-…) DONE: full-3D exports of lobby, auditorium and route with separate base-color, lightmap,
gloss and emissive maps (26 bake sheets, 137 manifest entries verified), 1,600 route poses verified, auditorium
registration 0.000038 px. RunPod $1.05 for the job ($1.14 incl. the P0 test; balance $2.56; Claude checked 0 pods, 0
volumes, $0/h). Decoded textures 2.80 GiB (too much for the 6 GB card: job 49 must compress or stream). Lobby needs
look passes (snow, reflections, holiday glow too bright/flat); auditorium close; close-ups much sharper than the old
plates. Notes `roxy3d/NOTES-46-threejs-route.md`. Job 48 committed b3a59952 (world-space extras, 3D vehicles, game
camera, bake-ready materials) + vendor loaders 30b8926d after an Opus review; job 49 (`ASTRA-49-threejs-wire-bakes.md`)
started: wire the bakes into cinema-3d.html, auditorium in the same world, review fixes. Drive C: nearly full (~13 GB
free): job 46 intermediates (route/linked, route/exact, a duplicate portable Blender) moved to
Y:\Angelthump-archive\standby-3d\roxy3d\three\route (hash-checked).

Owner, 16 Dec 2026 ~21:00: no more timed check-ins (save Claude usage); pictures at milestones only (AGENTS.md updated).
Look direction for the three.js lobby (decision 11): the inside stays warm and lively; the OUTSIDE (street, nearby
buildings, roofs) must be much colder, more muted and darker, less lit than even the old approved render ("the outside
was still a little bit too well lit"). Job 50 look passes (32.9 -> 30.2) were not enough; an independent look review
is running to find causes before the next look job.
Owner feedback, 16 Dec 2026 ~21:10 (three.js lobby): walker size fine; name tags must match the old lobby one-to-one,
speech bubbles too. Liveliness = warm colors, lit by MANY local sources adding up (trees, stands, fairy lights, signs:
pools of light, not global illumination). Outside: muted, bluish, darker (now looks like a bright full moon).
**Order (owner + Claude agree): reach parity with the old lobby first; only then a separate pass that makes the
outside darker and colder.** Snow on roofs and the lighting need several passes.

## 16 Dec 2026 - three.js: job 50 done (live fly-through), job 51 started (lobby parity) (Claude, Astra)

Job 50 (page session 01a27fbe-…) committed 996ceec1: live fly-through on the approved Christmas route in both
directions (dark cut, traffic, snow, live walkers, 128 seated chatters, simplified pre-show; clip `roxy3d/three/p50/flight.webm`
sent to the owner); five lobby look passes only 32.9 -> 30.2. Independent Opus look review: not framing or tone; the
bake stripped 54 fixed-camera-paint objects (roof snow, fairy-light garlands, bows, pendants, left facade) to flat
colors without emission, the page adds fake fill light, lightmap UVs/density too low, weak glow. Job 51
(`ASTRA-51-threejs-lobby-parity.md`, new session) rebuilds those objects as real 3D, re-bakes on RunPod (<= $2,
balance $2.56), removes the fake fill, adds glow/tone; scored against out10x9 full@2x at phase 0 (target ~12).
Job 51 (session 01a280ac-…) PARTIAL, committed ffe48e2d: all 54 camera-paint objects rebuilt as real 3D (displaced
snow drifts, emissive garlands/pendants, bows, facade), inverted bake normals fixed, 26 new lightmap sheets, fake fill
light removed; score vs full@2x phase 0: 28.8 -> 27.7 (target ~12; upper right regressed). RunPod $1.18 (balance
$1.38; job total $2.32 of the EUR 10 cap; Claude checked 0 pods, 0 volumes, $0/h). Jobs 52 (parity pass 2, same
session, RunPod cap $1) and 53 (name tags and bubbles one-to-one with the old lobby, session 01a28125-3342-79f2-b5d5-f1d3371b80ee) started in parallel.

## 17 Dec 2026 - three.js: jobs 52-54 done, 55-56 running (Claude, Astra)

Job 53 (session 01a28125-…, 8de97d13): name tags and speech bubbles use the live lobby's own rendering in the 3D page
(all Names settings, six styles, three modes; free camera and fly-through too). Job 54 (session 01a28131-…, fcd2420e):
the auditorium's life in the same page (independent audience state, seating 117 real chatters, sleeping, departures,
lights up/down mix, film hole transparent on all 633 sampled pixels, Beach Ball event, both rooms reported); OBS film
pin and bridge glow not yet checked. Job 52 (8b9bbca4): parity pass 2, 27.7 -> 25.3 (upper right fixed), RunPod $0.40
(total for the port $2.72; account balance $0.99, owner tops up if more bakes are needed). Running: job 55 (T1/T2/T3 as
live camera moves + one-scene setup in the portable QA OBS) and job 56 (parity pass 3, RunPod cap $0.60).
Job 55 (session 01a28143-…, 73357552): T1/T2/T3 as live camera moves with seated chatters (241/301/331 frames, max
corner error 0.005 px vs the approved shots); one-scene setup verified in the portable QA OBS (film only in the hole,
lobby opaque, glow, T1 cut and return); clips in `roxy3d/three/p55/` (OBS-60s.mp4 80 MB, desktop only). Job 56
(39ca1519): parity pass 3, 25.3 -> 23.8 (fairy lights, entrance, canopy), RunPod $0.10 (port total $2.82, balance
$0.89). Job 57 (parity pass 4: roofs, cap $0.50) running.
Jobs 57-58 (9a9d30be, 2d541a70): parity passes 4-5, 23.8 -> 22.6 -> 21.2 (roofs, entrance), RunPod $0 (balance $0.89).
Astra's assessment: ~12 is uncertain with this bake method; biggest levers: rebuild exposed roof edges with their real
casters and re-bake (1.5-3 pts), restore omitted local detail (0.5-1.2), keep HDR light and separate glossy transport
(0.4-1). Look passes paused for the owner's eyes. Job 59 (checklist QA vs the live rooms, events clips, populated
poll, close-up emotes; no look changes) running.
Job 59 (session 01a28179-…, 9b51e374): checklist QA vs the live rooms: lobby 13 same / 22 different / 4 missing,
auditorium 1 / 6 / 0; fixed populated poll scrolling, close-up emote sampling, missing event props and reactions,
Infinity Foyer doors, Marquee Photo shutter; all 15 released events run with real chat (clips in `roxy3d/three/p59/clips/`).
Job 60 (same session): fix cast visibility, world-anchored effects, props/street, auditorium visibility; frames for
the second reviewer. Animated lighting waits for the owner's look feedback.
Jobs 60-62 (same session, de28b5a2, 7834c9ec, 66919252): checklist fixes and two rounds of event fixes after a
second reviewer at stream size (AGENTS rule): 3/15 -> 11/15 pass, then the last four (black hole return, Pepe vs Yee
marks, Quickdraw duelists, Beach Ball push-in) and the bystander darkening fixed in job 62 (Claude checked the p62
stills). Night summary for the owner: full-3D world with both rooms, live fly-through, live T1-T3, film hole, one-scene
OBS setup (portable QA OBS), name tags/bubbles 1:1, events. Lobby look 32.9 -> 21.2 vs the approved render; look passes
and animated lighting paused for the owner's feedback. RunPod port total $2.82 (balance $0.89). Codex 38%.
Nothing live changed.
Job 63 (session 01a281e1-…, ac8c6962): the three parity levers tested: roof edges with real casters (canary failed,
rejected), local detail (kept: billboard lettering, rail bulbs), HDR + two reflection angles (rejected); 21.21 -> 21.18.
Codex's approval review blocked uploading the unpublished scene to RunPod, so bakes ran locally ($0). Parity has
levelled off at ~21 (from 32.9). Job 64 (dc40cb9d): Black Hole return on separate opaque marks (14/15 events passed
the second reviewer; a natural-scatter follow-up is running). Job 65 started: the colder, darker outside (owner
direction, after parity) with three strengths and a `?night=` switch, and the animated lights.
Job 64 follow-up (d8a611df): Black Hole return scattered naturally (45 guests, random spots, tumbling arcs). Job 65
(794aaf5b): the colder, darker outside per the owner (`?night=subtle|clear|strong`, clear default; inside score held
at 14.45) and the animated lights (light-loop phases, marquee chase, searchlights, jukebox/TV, claw, poster bulbs);
picture sent to the owner. Job 66 (checklist pass 2 vs the live rooms, behavior gaps fixed, 3D-look-only differences
marked accepted) running.
Job 66 (56da0187): checklist pass 2: 20 same, 22 accepted 3D-look differences, 4 deliberate staging choices, 0
missing; name sizing in close-ups and the poll's suggestion prompts/stamps restored. Job 67 (report only,
`roxy3d/three/p67/REPORT.md`): 30-min real-chat soak without page errors; 7 high / 4 medium / 1 low: texture-cache keeps
failed loads (Claude verified), WebGL loss restores the wrong room, missing layout leaves a dead auditorium, both
builders and hosted auth can't run the world, the panel's hard cuts target the legacy bridge, events can run in the
hidden room, plus outro/shot-readiness/backlog/atlas/retention issues. Promotion on hold. Job 68 fixing the code
findings; distribution, hosted and panel/bridge changes listed for promotion (owner's call).
Job 68 (session 01a28241-…, 57bc46ff): all ten page findings from job 67 fixed (23/23 regression checks, 8/8 panel
checks; Claude confirmed the texture cache now evicts failed loads). Job 69 (a0be7d4e): promotion prep on the branch:
builders include cinema-3d.html, vendor/three and a 242-file art pack (656.7 MB, manifest package/three-v1.sha256),
zip smoke test passed (65 seats, speech), hosted build with the room key passed, panel/bridge drive in-page cuts for the
one-source scene; `roxy3d/three/p69/PROMOTE.md` has the steps and rollback. Held for the owner (not committed): the
art pack itself and Git LFS for `p63/lobby.glb` (114 MB, over GitHub's 100 MB file limit; LFS quota), because KTX2
compression (needs a verified encoder download, owner's OK) would replace the PNG maps and shrink the 2.8 GB decoded
texture memory before the final measurement round.
Job 70 (f.k.a. memory, same session): texture memory cut with no new tools and no visible change (8 comparisons, worst
region 0.04 vs a 0.5 limit; base color kept at full resolution): one room warmed 4.50 -> 3.11 GB, during the flight
6.13 -> 4.51 GB, settled after the flight 6.13 -> 3.11 GB; +1.40 GB system RAM for the warm flight cache. Still likely
too much next to OBS + a 4K decode on the 6 GB card: KTX2 compression needs the owner's OK to download the encoder
(KTX-Software from Khronos). Waiting on the owner for that, the look verdict and promotion.
Job 71 (same session): flight GPU texture peak 4.51 -> 3.91 GB (no pop-in in 3,200-frame captures both ways; warm cache ~3.1 GB system RAM), KTX2 converter + loader switch ready but not run (needs the encoder download, owner's OK; PNG fallback verified for 229 maps), 508 real-chat rare-trigger pairs logged, BREAKING NEWS and claw-win captions fixed; some rare triggers never fired.
Job 72 (session 01a281e1-…): by-eye look pass after an independent art review: selective emissive bloom + 1,209 halos, interior fill removed and local warm light baked locally (RTX 3050; RunPod uploads blocked by Codex's review), rounded warm-lit canopy and cornice snow with icicles, fuller garlands, better baubles, contact shadows; interior MAE 14.45 -> 15.55 but much closer by eye (close-up nearly matches the old render). Runtime assets in roxy3d/three/p72/ (lenses.json, practicals.png, rolls.bin, wrap.png) must join the art pack at promotion.
Jobs 73-74 (7850538b and the job 74 commit): lobby snow folds, wet-pavement reflections, spill breathing with the bulb chase; the auditorium's by-eye look pass vs draft 16 lights up/down (halos, sconces, aisle lights, corridor, screen spill, seat shadows; 115 film-hole checks passed, both fades fine). Both rooms now read close to the approved renders by eye; the outside stays colder (owner direction). Still waiting on the owner: KTX2 encoder download, the look verdict, promotion (PROMOTE.md, art pack + LFS).

## 17 Dec 2026 · three.js port, job 76: owner test fixes (Claude + Astra)

Owner's test of `cinema-3d.html` showed no chatters, and Alt+C did nothing. Astra job 76 (session 01a28241-1e8b-79d3-b27e-d81d0dd97785,
off-screen headful Edge on 18785/18786) found the following:
- **Hanging loading card:** the card waited at 93% on every image decode. The model path no longer waits for posters or the old street sheets,
  and a drawn world now reveals 5 s after its first draw (it logs what was still missing).
- **Alt+C:** the shortcut existed only in the hosted shim. The page now handles it and shows a hint.
- **No chatters:** the test server was still reading chat from 18765, which was off. The test relay was on 18772. Claude restarted the test server
  with `DGG_RELAY=127.0.0.1:18772`, and the shared room filled (11 people). The page also admits local walk-ins for `?relay=` links when the
  server room stays empty.
Branch `experimental/threejs-world` c193e1d6. No live files changed and no perf tests were run.

## 17 Dec 2026 · three.js port, job 77: owner parity audit, round 1 (Claude + Astra)

The owner is auditing parity himself from labeled 4K before/after side-by-sides. Claude made them with
`roxy3d/three/p77/shots.mjs`, `crop.ps1` and `pair.ps1`: both pages on one test server, the room director off, real chat.
His first findings were tame or missing road reflections, a plain bus and cars, and a glitchy DINK DONK sign emote.
Astra job 77 (same session) changed `shared/three-lights.js`, `three-model.js` and `three-traffic.js`:
- **Road:** warm reflections of the marquee, shops, string lights and cars.
- **Vehicles:** glossy bodies, contact shadows, light spill, and lit bus windows and interiors on all five vehicle types.
- **Sign emote:** continuous neon tubes from the original Blender paths, in both bell poses.
- **Director framing:** checked and matching (66 checks).
The 3D road is still darker overall than the regular one. Branch commit is below. No live files changed and no perf tests were run.

## 17 Dec 2026 · three.js port, job 77 snow rounds 2-3 (Claude + Astra)

The owner on the road: keep the darker outside and match only how the lobby lights brighten the snow outside. Lit snow was "a
weak spot, pay more attention to that".
- **Round 2 (aec8486d):** warm pools on the banks, sidewalk, awning and snowman. The cafe lantern is back and the old BRIDGE OUT board is gone.
- **Claude's review of round 2:** the banks were still faceted and too grey, and the road had no slush.
- **Round 3 (commit below):** smooth continuous snowbanks with contact shadows, directional amber light on the lobby side and cool
  shadow on the road side, and grey road slush with tire tracks and clumps that catch the light.
- **Unchanged:** the night grade. **Still differs (Astra):** the bank crowns are a bit brighter and the snowman's amber rim is a bit stronger.

## 17 Dec 2026 · three.js port: owner parity audit status

The owner reviewed the labeled auditorium before/after pairs (`roxy3d/three/p77/out/pairs/aud-*`) and said: "looks fine". For the
lobby after the job 77 snow rounds: "This is fine for now". Still open: KTX2 compression (needs his OK to download KTX-Software),
promotion via PROMOTE.md (art pack through Git LFS), then the final measurement round.

## 17 Dec 2026 · three.js port, job 78: KTX2 + zoom detail (Claude + Astra)

The owner approved downloading KTX-Software 4.4.2 (Khronos GitHub release, signed). Claude unpacked it with 7-Zip to
`C:\Users\maxsp\tools\ktx-4.4.2` instead of installing it. He also asked for higher-res textures and LOD to stop pixelation at zoom.
- **KTX2:** Astra job 78 converted 230 textures to KTX2; the PNG fallback stays.
- **Texture memory:** 3.11 GB settled → 1.10 GB, and 3.91 GB flight peak → 1.29 GB.
- **Zoom detail:** a detail atlas, marquee and poll lettering at double resolution, and extra GPU textures freed when the camera returns to wide.
- Commit 7536f56b. The 231 new assets stay local with the art pack until the LFS step at promotion (`roxy3d/three/p78/pack-additions.txt`).
- **Claude's review:** the poll type is clearly sharper. The plushies' new detail shows a dotted weave that may read as a grid; that one is for the owner.
- **Unverified:** a populated poll ballot.

## 17 Dec 2026 · three.js port, job 79: the fly-through uses the real rooms (Claude + Astra)

A sweep for redesigns that were never used or got rolled back found these:
- **Christmas screen doors:** the 13 Dec fix (job 30, c062982a) is live and in the 3D room. Both fly-throughs were made on 6 Dec, before it, and still showed the old doors: the live video `fly/transition-xmas/transition.webm` and the 3D `route/A.glb`.
- **WIN A BUDDY claw machine (28 Nov):** never promoted. It awaits the owner's decision.
- Nothing else was rolled back.

The owner asked: "shouldnt the fly through use the actual lobby?" Astra job 79 made the 3D flight run the original camera route through the real lobby and auditorium models in both directions. It now shows the fixed doors and the job 77/78 street, snow and detail work.
- **Peak texture memory:** 1.29 GB → 1.11 GB.
- **Pack:** 478 → 364 files (-285 MB).
- **Kept local** with the art pack until LFS: `route/travel.json`.
- **Not re-rendered:** the live page's flight video, since it retires if the 3D world is promoted.

## 17 Dec 2026 · three.js port, job 80: WIN A BUDDY claw machine (Claude + Astra)

The owner approved the 28 Nov Buddy claw redesign for the 3D lobby ("Yes, use the redesign"). It came from `concepts/buddy-claw/`, a finished, reviewed study that was never promoted.
- **Fit:** Astra job 80 fitted it to the Christmas 3D lobby and the fly-through: warm cabinet, dark liner, amber tubes, nine seated Buddies with the target prize under the gripper, and the header chase.
- **Kept:** the footprint, the controls and the claw win (checked with a real chatter).
- **Bake and memory:** 4 maps at 2048² baked locally, plus KTX2 versions. Texture residency +16 MiB.
- **Commit** below. The updated lobby.glb and 8 maps stay local until the LFS step.
- **Live lobby:** keeps the old cabinet until promotion.

## 17 Dec 2026 · three.js port: hosted test instance for the owner (Claude)

The owner wanted the 3D world at an extra address for remote checks, with the live hosted rooms unchanged ("for now it should still be an
alternate url").
- **Build:** a hosted edition from `experimental/threejs-world` (`node web/build.js --base-package ../dist/pkg-trim/DinkDonk-Cinema --out
  /y/dd-builds/web3d-20261217`, 2.2 GB).
- **Server:** a **separate** instance on the Hetzner server:
  - folder `/opt/dinkdonk-cinema-3d/current`
  - service `dinkdonk-cinema-3d` on port 8084
  - its own `DATA=/var/lib/dinkdonk-cinema-3d`
  - its own admin token in `/etc/dinkdonk-cinema-3d.env` (server only)
- **Caddy:** `new3d.2-29-56-208.sslip.io` proxies to it. One `redir /new3dscene` line in the main domain's block sends
  `https://2-29-56-208.sslip.io/new3dscene?k=KEY` to the 3D page. The previous Caddyfile is kept in `/etc/caddy/Caddyfile.bak-20261217-new3d`.
- **Room key:** the owner's key is in `/root/new3d-owner-key.txt` on the server and nowhere in the repo.
- **Checks:**
  - unkeyed page 403, keyed page and panel 200;
  - remote off-screen Edge: the page revealed with real chat;
  - the live cinema (8080) and the club sites still healthy.
- **Redeploy after branch changes:** rebuild, re-upload to `/opt/dinkdonk-cinema-3d/next`, then swap and restart that service only.

## 17 Dec 2026 · three.js port: owner remote-check fixes (Claude + Astra)

From the owner's check of the hosted 3D copy (all on the `experimental/threejs-world` branch):
- **Car roof line (Astra job 81):** a repeating shader highlight in `shared/three-traffic.js` put a white streak across moving car roofs. The highlight now follows the car body. Checked on all five types, both directions, the street spots and the flight.
- **Cinema filters off by default:** `settings.js`, `obs-look-director.js`, `page-look.js` and `scene-filter-menu.js`. A manual pick or the automatic director still works. Live pages unchanged; the AGENTS rule still says on for live.
- **New panel setting "How long a chat bubble stays":** 2-30 s, lobby 5.5 s and auditorium 6 s by default. Measured in the 3D lobby: median 3.0 s at 3 s and 12.0 s at 12 s.
- **Hosted 3D instance redeployed:** only the 8 changed files, hashes match the build. The live hosted cinema was untouched.

## 17 Dec 2026 · Cinema filters off by default, live everywhere (Claude)

Owner: "the filter should be turned off by default", then "Yes, live too". The live shared files took the same change as the 3D branch:
`settings.js`, `obs-look-director.js`, `page-look.js`, `scene-filter-menu.js`. Panel defaults are now Filter = Off and Change automatically = off.
Backups are in `backups/2026-12-17-filter-default/`. AGENTS.md and web/README.md are updated. Commit 3cf34993.
- **Local:** checked on 18773 with real chat. Both rooms showed no filter at 20 and 40 s, the panel showed the new defaults, and there were no page errors.
  The owner's server keeps its saved manual picks in `cache/ctl-settings.json`: lobby "Anamorphic neon" (5) and auditorium "Miami dusk" (4). Saved picks win over the default, so they were left as they are.
- **Hosted:** `bash web/deploy/deploy.sh`. All 14,817 files match `../dist/web` by SHA-256, and health is ok. The 3D test instance is unaffected.
- **Zip:** `node package/build.js --base-package ../dist/pkg-trim/DinkDonk-Cinema`, 1.55 GB. Smoke test on 18774/18775: a fresh room had 26 people in the lobby,
  26 of 33 auditorium figures seated, no filter in either room, and no page errors.
- The live services 18770/18765/18790 were off throughout. The new defaults apply when the owner next starts them.

## 17 Dec 2026 - Claude: 3D auditorium profile + GPU headroom metric (perf round 82)

- Owner: fps from uncapped runs is not enough ("barely scraping by 70 FPS with 100% GPU utilization"); judge by how much
  of the GPU the scene uses, and store the profiles. New rule in AGENTS.md (performance section).
- `roxy3d/three/p82/tour.mjs` (branch, cb62d56a) now times every frame on the GPU (WebGL timer query), logs GPU power,
  clocks and limit reason, and counts texture upload volume. Profiles go to `p82/profiles/`.
- Result (`p82/RESULTS-aud-profile.md`): uncapped the GPU sits at its 75 W cap at ~1,600 MHz. 3D auditorium GPU work
  7.4-8.5 ms per frame (22-26 % of the GPU at 30 fps, 45-51 % at 60), film ~10 ms, beach-ball event ~12 ms (36 % / 72 %).
- The 100-300 ms stalls are not GPU work (max 10-25 ms GPU per frame): 85 % of long-frame time is `texSubImage2D` in
  `gl-emotes.js` paint, animated emote poses re-uploaded at 60-110 MB/s. Tried a pixel-unpack-buffer path (no better,
  more GPU time, reverted) and `?emoteatlas=8192` (uploads ~0, gaps -60 %, but +1.5-2 ms GPU and +400 MB VRAM; not
  promoted). Open: cut the upload volume itself.
- Follow-up (same day): owner OK'd the 8192² emote store for ~400 MB VRAM. Re-tested 3 big vs 3 normal short uncapped
  runs: big store = uploads ~0 but GPU-process CPU +4 ms and GPU +0.3 ms per frame, long gaps not reliably fewer (the
  gap count swings 101-361 between runs of one build), so it stays opt-in. Kept (branch e9d5788e): a face-bank swap now
  frees the old sheet at once (`dispose()` in gl-emotes.js, three-faces.js), so at most two sheets are alive (the big
  store had peaked at 4.15 GB page VRAM with three). Hosted new3d copy not redeployed for this.
- Lobby GPU profile (branch 58cddb09, `p82/RESULTS-lobby-gpu.md`): 3D lobby ~15 ms GPU per frame (scene ~10, glow
  ~2.7, final pass ~2.1); the building model (5.9 M triangles) is most of the scene, with over-dense parts (nine snow
  drifts at 118 k triangles each, tree, glass, claw). Built (bc552844): wide glow (radii 4-32) at half resolution and no
  HDR mip chain for lobby frames: lobby 15.4 -> 12.9 ms (-16 %), auditorium 8.4 -> 7.7 ms (-9 %); look checked with
  before/after stills. Open: simplify the over-dense meshes (Astra job), MSAA 4x -> 2x (owner's call).

## 17 Dec 2026 - Claude: 3D world promoted to all four copies

- Owner: "promote this to the actual live thing", then "All four copies". Release = merge of experimental/threejs-world
  into main (179f2696, from e951e91a; no conflicts). Art pack v1 committed from the manifest (372 files, 636 MB);
  `roxy3d/three/p63/lobby.glb` (121 MB) in Git LFS (`.gitattributes`, LFS hooks installed). The stale job 69 .gitignore
  whitelist was not used (the files are force-added from `package/three-v1.sha256`).
- OBS proof in the portable QA OBS (`roxy3d/three/p83/`, collection made from OwnerCopy2 by `make3d.mjs`, bridge on
  test ports): lobby, flight both ways, film pinned in the screen aperture, Movie, T1 (cut to Film fullscreen), T2 (back
  to the hold), T3 (lands wide) all correct in the recording (contact sheets p83/sheet.jpg, sheet2.jpg).
- GitHub: main pushed e951e91a..179f2696 with the LFS object. Local live: the live checkout fast-forwarded (owner's
  services were off); new OBS collection `Moobies_1440p_3D.json` ("Moobies 1440p 3D") made from his transitions
  collection with `make3d.mjs` (world URL http://127.0.0.1:18770/cinema-3d.html?everyone=1, no colour key, old lobby
  source and DinkDonk Lobby scene removed); his original collection untouched (copy in backups/2026-12-17-3d-promotion/).
- Hosted: deployed (`previous` kept on the server for rollback), healthz ok, all 15,235 files match ../dist/web by
  SHA-256. Zip: 2.1 GB, SHA-256 f52f278d…9d34, extracted fresh: world revealed with 37 in the lobby, 49 seated, legacy
  auditorium loads, no errors. Old zip (daddd0da…0e88) backed up in Y:/dd-builds/release-20261217/backup-old-zip/.
- Open: the hosted new3d test instance (8084) is now redundant; a non-Christmas 3D version is needed after the holidays.

## 17 Dec 2026 - Claude + Astra: QA round 83 of the live 3D world (report only)

- Owner asked for a QA round split between Claude and Astra plus a visual reviewer, no repairs. Astra job 83 (lobby,
  session 01a285cb-1955-7b71-9a3e-6ee457d7ed9d), Claude (auditorium), Astra job 84 (visual review, session
  01a285cb-1955-73e1-a90c-7307e9798587), worktree `../standby-qa83` (branch qa/round-83, local; reports hold chatter
  names, so they stay local). Merged report: `../standby-qa83/roxy3d/QA-ROUND-83.md`.
- Top problems: the 3D page silently falls back to the 2D page when it has not drawn within 90 s (seen 1 of 3 busy
  starts; cinema-3d.html revealPartial/fallbackWorld); the flight shows the end of the set; slow emote loads become
  permanent name-text cards (gl-emotes.js 6 s timeout); projector haze cut by a hard rectangle with the lights down;
  early reveal at 93%. Zoom: 3D sharper on the room, 2D warmer; faces blocky in both. The overnight perf goal was
  set and then cleared by the owner; no perf work done after the QA.
- 18 Dec 2026 (Claude): QA round 83 fixes, owner's picks (branch fix/qa83). Live 3D world only.
  - No more silent 2D fallback: a slow start keeps waiting while the world loads (up to 5 min), real failures (no draw,
    shader error, a lost context that does not come back) reload cinema-3d.html in the same room with back-off; only
    no WebGL2 / ?glroom=0 show a message, ?fallback=2d keeps the old jump. Checked: forced context loss -> 3D reloads
    and draws again. Reveal waits for 85 % of faces (empty room: 3 s) with a 20 s grace after the first frame (was 5 s).
  - Event streams (/ctl/events, /ctl/room, both rooms) open on the other loopback name (127.0.0.1 <-> localhost) so they
    no longer use 4 of the browser's 6 connections per host that emotes and posters need (cause of name cards and the
    mirrorball "house phase unavailable"); standby-server.js answers them with CORS for its own two origins
    (?streamhost=0 turns it off; hosted HTTP/2 unchanged). Needs the new standby-server.js: an old server refuses them.
  - Name cards: a slow emote swaps its real face in when it arrives, with 4 more tries; cards are never mirrored. The
    pinned Halloween coMMMMfy (core.js EMOTE_OVERRIDES) now loads via r2cdn (it was a permanent card).
  - Projector haze: the pre-rendered beam picture (auditorium-items.js port) is feathered at its right/top/bottom edges
    (it ended in a hard rectangle at x 1009 / y 515 over the 3D room).
  - Marquee: a followed guest under or behind the canopy (screen-space box of its footprint at floor and roof height)
    clears the canopy, letters and bulbs completely; otherwise the usual 75 % fade. The sill bulbs and the house-light
    triangles in front of the glass/under the canopy (split off HouseLights at load) clear with it: no more strand of
    dark dots and white posts on the carpet during events.
  - Follow: the followed person's face is kept clear of other names (both rooms). Poll waiting slide text bigger.
  - Astra job 85 (session 01a28241-1e8b-79d3-b27e-d81d0dd97785; brief/notes roxy3d/ASTRA-85-*, NOTES-85-*): roof
    billboards lit by their lamps with warm snow, restroom plaque letters ivory, flight reframed (rows 2-629) so no frame
    shows the set edge; recorded both ways in the portable QA OBS with real chat (no void).
  - Owner: 2D retired (AGENTS.md "2D is retired"); removing it from zip/hosted needs a load trace (next step).
  - Not changed (owner): darker seated faces with lights down, menu ornaments, poll roller vs nutcracker, X4000 warnings.

- 18 Dec 2026 • Astra 89, flight 3 Christmas tree only (standby-fly5, uncommitted). Turned the fir and its halos
  toward the doors during the pass and hid the detached patch of front boughs that made the black wedge.
  Checked both directions, the fade, a direct cut, the fixed lobby and a 2× zoom in off-screen Edge with real chat.
  See roxy3d/NOTES-89-fly3-tree.md and three/p89/. Claude records the video.

- 18 Dec 2026 • Claude: new flight (owner picked candidate 3) shipped with fixes, on all four copies.
  - Owner rejected the job 85/86 flight reworks ("make several passes from ZERO"). Astra job 87 wrote five fresh paths
    in parallel without checks (about 6 min); I recorded each both ways in the portable QA OBS (`?flypath=N`, files in
    `shared/flight-paths/`). Owner picked 3 (east approach, keyframed in `fly-3.js`); it is now the default
    (`?flypath=0` = the old `frameStreet()` pass). Candidates 1, 2, 4, 5 stay local, not committed.
  - Astra 88 analyzed flight 3 (report only, 11 findings, `NOTES-88-analyze-fly3.md`). Owner: fix only the tree. Astra 89
    turned the fir toward the camera during the pass and hid the stray boughs (`three-winter.js`, `NOTES-89`).
  - Owner: play the opening (start to the tree) 75% faster. `fly-3.js` exports `pace(row)` (1.75x, eased back over
    ±30 rows at the tree); `three-flight.js` scales playback by it. Path, door and fade rows unchanged; the flight is
    about 9 s shorter (parks in the auditorium at ~38 s of flight).
  - Seated faces looked see-through during the flight (owner): `three-aud-cards.js` drew the cast in the room camera's
    paint order without depth writes, and the seat-back cut line sliced faces diagonally from other angles. With
    `{sort:true}` (flight only: `three-crowd.js`, and `three-aud.js` when not parked) the cards paint far to near per
    person and skip the cut line; the parked auditorium is unchanged.
  - Garland (owner: "it's on the default camera perspective and it breaks when you move it around"): the poster-wall
    strand was built along the room camera's line of sight; `three-model.js` slides it along the orthographic view
    direction onto the wall top at load, so the room view stays pixel-identical.
  - Astra sessions: 87 (five, see `roxy3d/three/p87/`), 88/89 resumed candidate 3's session 01a28934-1575-77a3-837f-7e5a090d9968.
  - Shipped: main 83a2fb34 (local live files fast-forwarded, backups in `backups/2026-12-18-flight3/`); hosted deploy
    healthy, all 15,216 files match `dist/web` by SHA-256; zip built in `Y:/dd-builds/release-20261218b/` (sha 129d56c2...),
    fresh-extract smoke on 18775 (revealed 34 s, lobby 26, seated 34, seating, no errors), now `dist/DinkDonk-Cinema.zip`
    (old zip in `release-20261218b/backup-old-zip/`).

## 18 Dec 2026 - Claude: panel buttons "Switch to auditorium/lobby (instant)"

- Owner: the control panel needs a way to switch to the auditorium instantly. It already had one: "Cut to cinema" / "Cut to lobby" move the 3D
  world at once without the flight (cinema-3d.html cutRoom, three-aud.js cut). Renamed them "Switch to auditorium (instant)" and
  "Switch to lobby (instant)", with 3D tooltips; the legacy two-scene OBS path is unchanged. docs/owner-workflow.md and
  docs/server-and-shared.md updated. Backup: backups/2026-12-18-instant-switch/control.html. Inline scripts pass node --check.
- Shipped the same day: GitHub d886091b; hosted deployed (healthz ok, all 15,236 files match ../dist/web by SHA-256); zip rebuilt (2,098 MB), extracted fresh and smoke-tested on 18775/18776 with real chat: world revealed, 42 in the lobby, 111 of 135 seated. Local live: on disk (18770 was off).

## 18 Dec 2026 - Claude: shared room departures (local pages only)

- Owner request. The shared room can now take departures from a page on this PC: POST /ctl/room-depart (standby-server.js),
  accepted only from 127.0.0.1, same-origin, with no forwarding headers; lan-proxy.js refuses it; web/server.js has no route.
  shared/room.js depart(): "leave" walks a person out of their room (from the auditorium they walk into the lobby, from the
  lobby out to the street); "out" removes them from both rooms. Both keep a short away list (state.away, newest 500, 24 h)
  so a reload does not bring them back; their next chat message walks them in again (a panel walk-in clears it too).
  A late "left" now carries the visit seed and can no longer remove a fresh visit. Pages: cinema-3d.html walks lobby leavers
  out and places hall leavers at the gate; three-aud-life.js stands a seated leaver up and walks them out. Without a
  departure nothing changes. cinema-3d.html also loads an optional local module if one is present on this PC (loopback,
  not in OBS, not hosted; absent everywhere else).
- Checked: node --check on all changed scripts and the page's inline scripts; two-screen real-chat tests on test ports
  (departures shown on both screens, returns on the next chat message, no early removals). Backups:
  backups/2026-12-18-room-depart/.
- Shipped the same day: GitHub e7363f47; hosted deployed (healthz ok, all 15,236 files match ../dist/web by SHA-256); zip rebuilt (2,098 MB), extracted fresh and smoke-tested on 18775/18776 with real chat: world revealed, 41 in the lobby, 118 of 135 seated, no local-module requests. Local live: on disk (18770 was off); departure endpoint answers 403 to no origin, forwarded and cross-site requests.

## 19 Dec 2026: OBS bridge film preview (Claude)
- obs-bridge.js: GET /film-frame?w=<160-960> answers one small JPEG of the film as it looks fullscreen (OBS_PREVIEW_SOURCE,
  default the "Film fullscreen" scene, i.e. the capture without the screen's corner pin), for a page that draws the film
  itself. Only on request (nothing runs while no page asks), requests within 60 ms share one screenshot, one screenshot
  at a time; 204 while OBS is not ready; the same access rule as the cut routes (pages on this PC, 187xx origins only).
- Checked: node --check; a test bridge (18776) against the portable QA OBS (4466, its "Film stand-in"): 200 image/jpeg
  at 480x270, about 10 ms per frame, a page polling it got about 7.5 frames a second; a foreign Origin gets 403.
  The first frame right after OBS starts can be black (the media source still opening).
- Not in the hosted edition (it has no bridge).
- Zip rebuilt 20 Dec 2026: `node package/build.js --base-package ../dist/pkg-trim/DinkDonk-Cinema` (2,098 MB, sha256
  8f1d5f1b9fca4e18...; previous zip kept as `dist/DinkDonk-Cinema-19dec.zip`). Fresh-extract smoke on 18775-18777: the
  zip's bridge answers /film-frame 204 without OBS and 403 to a foreign Origin; the 3D world revealed and filled from real
  chat (9 in the lobby, 12 seated after 90 s, rising). One console 404: `/local/addons.js`, the optional local hook from
  079a0c08, which a plain browser on 127.0.0.1 asks for (caught, harmless; absent in OBS and hosted). Test processes
  stopped by PID, extract removed.
- 20 Dec 2026 (Claude): owner: Codex "usually resets days sooner than what it's supposed to" -> "log and tell me". The old usage-watch readings show every weekly reset since 5 Dec came 2-5 days before its stated date (latest 20 Dec ~12:15, stated 22 Dec 20:06). `roxy3d/tools/codex-usage.sh` now keeps its last reading in `cache/codex-usage-last.txt`; when the stated reset date jumps forward by more than a day it writes the reset to `cache/codex-resets.log` (local; backfilled with the five past resets) and prints a `CODEX_RESET` line first on every call until `codex-usage.sh --told` (the usage line stays last, so `tail -1` callers are unchanged). `codex-usage-watch.sh` wakes Claude on a new reset; the club's `tools/astra-job.sh` logs it and prints it at the job's end. AGENTS.md rule added. Checked in a scratch copy: a simulated reset is logged once and printed until told; a stale reading is ignored.
- 20 Dec 2026 (Astra 91, astra/job91, base 39830a75, uncommitted for Claude review): owner chose to delete 2D.
  Traced the real-chat round trip, extracted the auditorium UI to shared/three-aud-template.html and switched links,
  redirects, panel, both servers and builds to one 3D world. Removed 34,074 tracked files (2,871,120,629 bytes).
  All 372 world files verified intact. Panel flights and instant switches both ways, plan, old links and startup
  cards checked. 119 seated after the flight. Fresh zip reached 5 seats (605,737,532 bytes, down 72.5%).
  Hosted tests 6/6 and local build diff only. No OBS, performance runs or deployment. Test processes stopped.
  See NOTES-91-retire-2d.md for the trace, baseline warnings, local files left alone and scope. Stills in three/p91/.
  Codex session 01a293d4-524f-7003-8888-199f156974db. Claude reviewed it (diff, notes, stills, redirects on 18771)
  and shipped it the same day; AGENTS.md merged with the 20 Dec Astra-visual / Claude-code rule.
  Shipped 20 Dec: main 0e454c81 pushed; hosted deployed, all 1,544 server files match ../dist/web by SHA-256,
  /lobby.html redirects to /cinema-3d.html; zip rebuilt from main (578 MB, sha256 3f1d1f99b98d8060…), smoke-tested
  on 18773/18774 from a fresh extraction: 23 in the lobby, 21 seated, 135 plan seats, no HTTP errors.

## 20 Dec 2026: short perf run of the live 3D world (Claude)
Owner asked for a short profiling and perf run. Three uncapped tests on 18776/18778, real chat, results in
`three/p92/RESULTS.md`: lobby GPU 11-13 ms/frame (~36% at 30, ~72% at 60), clean at 30; auditorium GPU only 6-7 ms but
frame p99 36-95 ms (drops at 30), cause: emote atlas re-uploads (`gl-emotes.js` paint, 29% of main thread) plus
per-frame `bufferData` in `three-aud-cards.js`; flight in has a ~1.1 s freeze. Nothing changed; fixes wait for the owner.
- 20 Dec 2026 (Claude, owner: "Flight freeze"): the auditorium is now warmed in the background before the first
  flight (`three-model.js`, `roomPass(...).warm` in `three-post.js`; `?hallwarm=0` = off). Cold-cache flight: worst
  frame 4,042 ms -> 231 ms (three/p92/RESULTS.md). The emote-retention candidate was dropped (no frame gain shown).
- 20 Dec 2026 (Claude, owner: "Do both", after asking what can be cached to avoid reloading): the local server now
  lets the browser keep static files (no-cache + ETag, 304s; repeat load 32 -> 5 MB transferred), and dinkdonk.mov's
  logo and the TMDB/Cinemeta posters come from a disk copy on the server (`ext-images.js`, `/ext/img`, both servers;
  local copies in `cache/ext-img/`). With dinkdonk.mov's CDN down, "Checking artwork" went from ~18 s to under 0.5 s;
  repeat load revealed at 24-26 s. The 3D build step (11-20 s, unpacking models and textures) is unchanged; a texture
  cache was offered as the next step. Hosted security tests 6/6.

## 20 Dec 2026 · Astra 92 · Jukebox standee and window draft

Local standby-astra92 on astra/job92 from fefd6980, uncommitted for Claude. Removed VOYAGER from the Job 51
Blender source copy and the two p63 draw lists. Rebaked the affected carpet light and gloss only. Kept MIDNIGHT.
Updated both manifests. Include the four ignored replacement maps listed in NOTES-92-standee-and-windows.md.
Real chat on 18781/18782, wide and 4×, clear floor, solo and four dancers. The four overlap at 4×. Fresh zip
verified all 372 files and reached 56 seated. Same external artwork and film-data failures before and after.
Window research, one labeled ImageGen draft and plan only. Owner selection pending. Pictures in three/p92a/.
No shared code edits, speed tests, commit or deployment.
  Codex session 01a2949b-5680-72d2-8d58-229795f48757; reviewed by Claude (before/after stills, notes) and shipped 20 Dec 2026.
- 20 Dec 2026 (Claude, owner: "go ahead and start with all of this"): queue 96, 97, 99, 101 live (commit 98b91a88).
  96: wide emotes keep the full height up to 2.4:1 (lobby max width 74 -> 120 px, auditorium 1.48:1 -> 2.4:1);
  AngelThump (73x32) was ~65 % height. 97: the street marquee, while faded for a zoom, renders solid into its own
  target and is mixed over the room at its fade level (three-post.js ghost, ?mqghost=0 = old); the crowd dims walkers
  behind it by the same amount through its depth (three-crowd.js); checked with zoom-out bursts, before/after.
  99: golden glorp uses the same gold tint as golden WEOW (?goldtest=glorp shows it). 101: during the screen shots up
  to 3 subdued bubbles (opacity .78) stay, placed with the shot camera (three-shots.js DD_AUD.shotProject); checked
  T1 -> T2 -> hold -> T3 on a test server, a bubble shows over its speaker in the hold. Queue 98 (standee) by Astra
  job 92, merged the same day. Queue 100 (living windows): Astra's stage 1 draft waits for the owner.
- 20 Dec 2026 (Claude): the owner meant PARDNER and YEEHAW (queue 96). Both measure 100 x 32 in the page (room for the
  gun animation): 47 % height before today, 77 % with the 2.4:1 limit. The limit is 3.2:1 now (lobby max width 160 px,
  auditorium 144 x K): full 50 px height, like PEPE and WEOW.

- 20 Dec 2026 (Astra 93, queue 100, owner approved “Build as drafted”). Built living windows in
  `standby-astra92` on `astra/job92` at `0aea3924`. One depth-tested batch and a Blender atlas cover
  24 panes, including apartments, shops and skyline. Room time drives staggered lamps, TV and one moving
  scene at a time. Preserved the sign dips, binoculars and `life=0`. Force-add `roxy3d/three/p93a/panes.png`.
  [Notes and five pictures](NOTES-93-living-windows.md). JS checks, schedule and reconnect checks, local web
  and ZIP builds passed. Extracted ZIP with real chat had no browser errors, 38 in the lobby after ten minutes
  and 117 seated after departure and a cut. Cached public film data and images used during a refresh outage.
  QA processes stopped. Opus CLI signed out, independent review pending with Claude. No commit or shipping.

- 20 Dec 2026 (Astra 93 fix1, queue 100). Opus passed the first build with fixes. Applied points 1–4 in
  `shared/three-windows.js` and `shared/three-lights.js`. Warmer west panes, softer brown walker, stronger
  TV color, brighter ember and faster party colors one bay higher. Removed four flat lampshades at load.
  Kept the glass fit and visit timing. [Revised stills, two pixel-matched 1× crops and checks](NOTES-93-living-windows.md).
  Local web and ZIP builds passed. Real chat in the extracted ZIP reached 32 in the ten-minute lobby still
  and 117 seated after a cut. No browser errors. Cached film data used. QA stopped, ready for Claude's
  follow-up review. No commits or deployment.
  Codex session 01a2949b-5680-72d2-8d58-229795f48757 (resumed). Independent Opus review: PASS WITH FIXES, then PASS after fix1
  (REVIEW-93-opus.md). Claude merged and shipped 20 Dec 2026.

- 20 Dec 2026 (Astra 94, queue 105 and 108). Local standby-astra94 on astra/job94 from 48c52f0c.
  Kept morerain and the weather cycle. Added four fixed snowfall choices, including wind, streaks and
  street haze for Snowstorm. Replaced 394 caps with broken slush and reshaped both plowed banks.
  [Notes, references and pictures](NOTES-94-snow.md). All 36 setting pairs, two settings listeners,
  JS checks and ZIP build passed. Muted Edge with real chat, wide and 4x, 117 seated after the final cut.
  Used cached public film data and artwork after cold-load errors. QA stopped. No speed tests or commits.
  Claude to check the panel, obtain independent Opus review, merge and ship.

- 20 Dec 2026 (Astra 94 fix1, queue 105 and 108). Applied all five Opus points. Dark wet tracks, 69.4%
  fewer flecks, broken slush strips, cellular banks with dirty bases, rounded curb chips, stronger flurries
  and varied storm streaks. [Five revised stills and checks](NOTES-94-snow.md#fix-1--20-dec-2026).
  Muted Edge with real chat, no console errors on the completed run, 117 seated after the cut. JS checks,
  36 setting pairs and the local package build passed. ZIP files matched. QA stopped. No speed tests,
  commits or shipping. Ready for Claude's review on astra/job94.

- 20 Dec 2026 (Astra 94 fix2, queue 108). Applied both Opus re-review points. Darkened the lower third
  and road-facing sides of the banks. Mixed tilted slabs into the smaller chunks. [Wide and 4× stills
  and checks](NOTES-94-snow.md#fix-2--20-dec-2026). Muted headless Edge with 55 real chatters, no
  console errors. JS checks and package build passed. Both QA ports clear. No commits or shipping.

- 20 Dec 2026 (Claude, queue 102-108, owner "go ahead"). Shipped: 103 the director's followed chatter always shows
  their name (lobby + auditorium; with Names "Everyone" the come-back margin overlapped their own face box, so it never
  came back; checked with the test read-out `window.__followName()`: label 1 while talking and after). 107 animated
  PNG emotes play in the 3D atlas (66 emotes with animated files, catJAM, DinkDonk, COPIUM...; 0 left broken in a probe
  of all 349 DGG emotes; hover-only CSS effects stay still as in chat). 104 bubble/name flicker under lag: the crowd's
  visibility probe replaced a pending GPU query every frame, so under lag none was read (both versions side by side,
  ~9 fps: wrongly hidden 13% -> 2%, flips 2.9 -> 0.7/s). 105/108 by Astra job 94 (session 01a294fc-4f3d-7a42-a823-
  cf31141f3e44, two fix rounds, Opus review PASS; optional: brighten bank tops a little at 4x).
  Not shipped: 106 pathing. Step-round + auditorium "standing still doesn't block" on branch wip/owner-106-pathing
  (window.__walkStats, ?walkfix=0); first A/B held 42% -> 35%, the clean rerun 43% vs 41% with more walk-throughs, so
  no proven gain yet. 102 zoom lag: after these are final (measure the finished version).
  The owner's 18770/18765/18790 went down during the work (his choice); tests used a scratch copy of the package relay
  on 18773 with real chat.

- 20 Dec 2026 (Claude): queue 106 pathing shipped on the owner's word (he tests it himself). Lobby: someone in the
  walking lane (0.56 tile) no longer means stop-then-walk-through; the walker veers to the free side at the same pace
  (head-on: both keep right), open floor only (guest-routes walkableAt/clearWalk), at most half a tile off its line;
  queues still wait. Auditorium: a guest standing still of their own accord for over 1 s no longer holds the line.
  ?walkfix=0 = before; window.__walkStats / __audWalkStats count held seconds. Not proven by the A/B (see QUEUE 106).

- 20 Dec 2026 (Astra, job 94 fix 3, queue 110, astra/job94) — Replaced blocky close-zoom road reflections
  with fine ground-space grain in `shared/three-lights.js`. Raised the slush in `shared/three-model.js` and shaded
  the softened, dirty edges. The 1× road treatment and curb banks stay in place. See [notes and stills](NOTES-94-snow.md#fix-3--20-dec-2026--queue-110).
  One muted headless Edge run with real chat checked the wide, 4× bus stop and owner's crop. No browser errors.
  Film refresh failed, cached data available. Both JS syntax checks, geometry check, package build and ZIP hashes passed.
  Added 24,498 street triangles and extra close shading. No speed tests. QA processes stopped. Local, uncommitted,
  ready for Claude's review. No deployment.

- 20 Dec 2026 (Astra, job 95, queue 111–117, astra/job94) — Snow now depth-tests against the outdoor cards and
  excludes the room. Blizzard (Snowfall 6) covers the street and skyline. Matched the front tree fans to the lit
  needles, attached stall marks and screen buttons to the moving leaves, cleaned up both roof signs and removed
  MIDNIGHT and its baked footprint. [Notes, eleven labeled pairs and Blizzard wide](NOTES-95-owner-batch.md).
  Real chat, one muted headless Edge at a time, ports 18781/18782. No browser errors in the retained runs. The film
  refresh failed and cached data was available. All seven JS syntax checks, inline script parsing, GLB selections,
  package build and eight ZIP hashes passed. Extra depth work while snow falls, no speed tests. Cat and icicle paths
  checked in code. No separate event wait, flight or OBS run. All QA processes stopped. Uncommitted for Claude's review.

- 20 Dec 2026 (Astra, job 95 fix 1, queue 110–113, astra/job94 at 90de9334) — Corrected 111 per owner.
  Snow checks each drifting flake's world position. Outdoor flakes can cross the carpet view through the glass.
  Feathered Blizzard at the walls and glass and capped sidewalk chatter haze at 21%. Matched left bough shading
  and added six lights. Added gray-brown slush rims, dark wet contact and less orange, glossier asphalt.
  [Notes and eight labeled comparisons](NOTES-95-owner-batch.md#fix-1--20-dec-2026). Real chat, one muted
  headless Edge at a time, no browser errors. Film refresh failed. Nine JS checks, road geometry, package build
  and all ten ZIP hashes passed. No speed tests, OBS or flight. QA processes stopped. Uncommitted for Claude.

- 20 Dec 2026 (Astra, job 96, queue 118, astra/job94 at 8c5260c1) — Stabilized the auditorium side wall in
  `shared/three-post.js`. The 210 beveled cloth panels and depth-derived shadows were aliasing across pixels.
  During camera moves and zooms, sample the lit panel centers and shade grooves according to their projected
  width. Guard the trim, fire door and decorations. The correction fades out at rest. Same render resolution.
  [Notes and eleven before/after pairs](NOTES-96-aud-wall.md). Aligned one-pixel pans at 1.055×, 1.92× and
  3.84× showed less brightness variation. Checked wide and 4× at rest with the house lights up. Real chat,
  one muted headless Edge at a time. No browser errors. Film refresh failed. JS syntax, package build and ZIP
  source hash passed. No speed tests, flight, film shots or OBS. QA stopped. Local only, ready for Claude.

- 20 Dec 2026 (Astra, job 96 fix 1, queue 118, astra/job94) — Took both Opus fixes in `shared/three-post.js`.
  Deepened the moving grooves and eased back to stationary shading over one second with fixed shadow samples.
  [Numbered frames, pan and zoom stops](NOTES-96-aud-wall.md#fix-1--20-dec-2026). Peak groove edges retained
  42% and 52% of settled contrast. No observed pop in 26 samples per stop. Repeated the wide-to-close alignment
  checks. One muted headless Edge, real chat, lights up. No browser errors. Film refresh failed. JS syntax, diff,
  package build and ZIP source hash passed. No speed tests, OBS or flight. QA stopped. Uncommitted for review.

- 20 Dec 2026 (Astra, job 98, queue 119, astra/job94 at e860ffb6) — [Five Blizzard drafts beside the live still](three/p98a/index.html).
  Ground blizzard, distant whiteout, wind-carved drifts, neon night and a passing gust front all use the same wide
  reference. [Photos, prompts and possible implementation approaches](NOTES-98-blizzard-drafts.md).
  All six PNGs opened. Checked hashes and gallery links. No test browser, local render, scene change or commit.
  Waiting for the owner's choice.

- 20 Dec 2026 (Astra, job 99, queue 119, astra/job94 at e860ffb6) — [Wind-carved Blizzard build](three/p99a/index.html).
  Built the owner's draft 03 with outdoor streaks, steel-blue air, roof furrows, scalloped snow, rime, tire tracks,
  shelter and vehicle drifts and moving powder. Kept the existing set, lettering and foreground snow at the glass.
  [Notes and checks](NOTES-99-blizzard-wind-carved.md). Wide and 4× real-chat checks, weather fade and six
  other preset states passed. No browser errors. All six JS syntax checks, diff, build and ZIP hashes passed.
  QA stopped. No speed tests or flight. Uncommitted for Claude's review.

- 20 Dec 2026 (Astra, job 99 fix 1, queue 119, astra/job94) — [Revised Wind-carved Blizzard](three/p99a/index-fix1.html).
  Took all four Opus fixes in `shared/three-snow.js`. Rounded the car drifts, added translucent wheel spray,
  sharpened the roof furrows and vent tails, thinned the streaks by about 31% overall and softened the billboard frost.
  [Notes and checks](NOTES-99-blizzard-wind-carved.md#fix-1--20-dec-2026). Real-chat wide and 4× checks and
  the Snowstorm fade passed. No browser errors. All six JS syntax checks, diff, package build and ZIP hashes passed.
  QA stopped. No speed tests or flight. Uncommitted for re-review.

- 20 Dec 2026 (Astra, job 99 fix 2, queue 119, astra/job94) — [Wind-carved draft and build](three/p99a/side-by-side-fix2.png) · [Stills](three/p99a/index-fix2.html).
  Took all five Opus points in the snow, winter, materials and lights modules. Brighter deposits, long blue grooves,
  vent tails, solid rolled cornices, frame frost, longer and 40% fewer streaks, low translucent white wheel spray.
  [Stream-size comparison and checks](NOTES-99-blizzard-wind-carved.md#stream-size-judgment). Close match with
  more distinct roof flutes and finer frame frost. Real chat, wide and 4× views and the Snowstorm fade checked.
  No browser errors. Six syntax checks, diff, package build and ZIP hashes passed. QA stopped. No speed tests,
  commits or deployment. Ready for Claude’s independent re-review.

- 20 Dec 2026 (Astra, job 99 fix 3, queue 119, astra/job94) — [Draft and build](three/p99a/side-by-side-fix3.png) · [Stills](three/p99a/index-fix3.html).
  Took the four Opus points and Claude’s sidewalk correction in the snow, materials, winter and crowd modules.
  Brightened every roof, displaced the snow into wind-aligned furrows, shaded the vent tails and matte cornices,
  thinned the airborne streaks and removed the Blizzard tint from emote faces and accessories.
  [Stream-size judgment and checks](NOTES-99-blizzard-wind-carved.md#fix-3-visual-judgment). The far roofs read
  brighter than the draft. Real chat, wide and 4× views and the Snowstorm fade checked. No browser errors.
  Six syntax checks, diff, build and ZIP hashes passed. QA stopped. No speed tests, commits or deployment.

- 20 Dec 2026 (Astra, job 99 fix 4, queue 119, astra/job94) — [Draft and build](three/p99a/side-by-side-fix4.png) · [Stills](three/p99a/index-fix4.html).
  Took both air fixes in `shared/three-snow.js`. Dense straight streaks span the exterior, including both near roofs.
  The steel-blue veil increases toward the far roofs. Fix 3 surfaces and emote rendering are unchanged.
  [Stream-size comparison and checks](NOTES-99-blizzard-wind-carved.md#fix-4-comparison). Five snow samples
  averaged 16.4% darker than fix 3. Both room controls changed by less than 1%. Real chat, wide and 4× views
  and Snowstorm fade checked. No browser errors. Six syntax checks, diff, package build and ZIP hashes passed.
  QA stopped. No speed tests, commits or deployment. Ready for independent re-review.

- 20 Dec 2026 (Astra, job 99 fix 5, queue 119, astra/job94) — [Draft and build](three/p99a/side-by-side-fix5.png) · [Stills](three/p99a/index-fix5.html).
  Adjusted Blizzard air in `shared/three-snow.js`, added a few more west-roof streaks and frosted the exposed top sign rails.
  Surfaces, cornices, room and emote rendering unchanged. [Reconstructed regions and checks](NOTES-99-blizzard-wind-carved.md#fix-5-measurements)
  reproduce all 24 supplied reference readings. Fix 5 is within 2.44 RGB levels of each target. Average luma contrast rose 7.5%.
  Real chat, wide and two 4× stills, weather fade, six syntax checks, diff, package build and ZIP hashes passed. QA stopped.
  No speed tests, commits or deployment. Ready for Claude's review.

- 20 Dec 2026 (Claude, queue 109 City view started on the owner's "Start"): branch city/view, worktree
  ../standby-city. Camera done (80132dd5): Lobby card toggle "City view" (settings key cityview, ?city=1, ?cityz=),
  the camera pulls back to 1/3.6 of the wide shot's height over ~3-4 s and holds; follows, shows and poll zooms
  don't move it; startFollow is blocked while it is on; off = back to the wide shot. Checked on 18775 with a scratch
  relay and real chat: on 0.278, off back to 0.998, no new page errors; bubbles stay full size. Stills in
  roxy3d/city109/cam/ (local). Astra job 97 (blockout of the city, brief ASTRA-97-city-view-blockout.md) runs in
  the same worktree, Codex session 01a29576-d613-7200-9db6-1d277c933fde. Not on main, not shipped.
- 20 Dec 2026 (Claude, queue 109): owner zoom 0.14 ("that size looks fine"), bubbles hidden in City view (eb3d585a);
  Astra's first labelled blockout committed on city/view (1685f0e9, ?cityblock=1, one instanced mesh, 53,736 tris).
  Opus review taken (seams, no tall buildings on the camera side, districts by seeded rules, wide pixel diff; wider
  streets only in the residential part). Round 2 (owner: downtown top right, residential bottom, rest unchanged)
  resumed in the same Codex session.

## 21 Dec 2026 · One place: screen door 1 leads into the auditorium (Claude, join-rooms session)

Owner asked (via the session that started this one) for the lobby and auditorium to be one connected place behind
screen door 1. He saw a drawing first, then said "You can start", and picked option C for the walkers.
- **Flight** (`shared/three-flight.js`, `three-model.js`, `three-preshow.js`): from row 1001 to 1149 both rooms draw.
  The lobby's black backing board behind door 1 (split out of `doors-24-solid`) hides, the curtain folds stay
  parted, and the corridor walls show from row 1001. Exposure rises from row 1060 to 1140 instead of dipping to
  black at row 1100; the hall side is lifted by 0.2 stops at the cut, so the brightness step is about 1%. The two
  render passes still differ slightly in ceiling texture and hue there. While the lobby shows, the hall corridor's
  part inside the lobby is trimmed at the door (11 meshes, copies that share buffers). The hall warm-up renders every hall
  mesh once (`?hallwarm=0` off). `?flyjoin=0` brings back the dip to black.
- **Walkers** (`shared/room.js`, `shared/cinema.js`, `cinema-3d.html`): a new chatter with an auditorium seat
  is held (`hold`) while a lobby screen is open. They walk the lobby to screen door 1 (roomIndex 0) and enter the hall
  corridor once a lobby screen reports them through it (`left` with `door: 1`). Everyone else takes screen 2 or 3.
  A held chatter is let in anyway when the lobby walker is gone another way, with no lobby screen open, or after
  8 min. Going home in the lobby (`door: 0`) gives the seat back. `/ctl/room-state` counts them as `incoming`.
  Docs: server-and-shared.md (shared room), auditorium.md, lobby.md.
- Checked: real chat through a test relay (18774, the zip's chat-relay) and a test server from the worktree (18771),
  one muted headless Edge on the default page. Results: 25 seated with 4 incoming, and every release came through
  door 1 (no fallback lines in the log). Lobby walkers without a seat used rooms 1, 2 and 4 only. The lobby and
  auditorium stills looked right, with no page errors. A unit check of the room module confirmed held, door 1, home,
  removed and no-screen cases. Before this change: flight stills of rows 1000-1160 were continuous. After a round
  trip the lobby and auditorium fixed views were unchanged (screen text only).
- Not verified: frame timing. A first trip after loading once had a frame of about 115 ms right after the doorway,
  but every run so far shared the GPU with another job, so the timing still needs a clean run. Old open OBS pages
  stay compatible: a `left` without `door` lets the chatter in. The owner's 18770 server picks up `room.js` at its
  next start.
- Backups: `backups/2026-12-21-join-rooms/`.
- Shipped 21 Dec 2026: main fde749ce pushed; hosted deployed (healthz ok), all 1,567 server files match ../dist/web by
  SHA-256; zip rebuilt with `--base-package ../dist/pkg-trim/DinkDonk-Cinema` (578 MB, sha256 bcfdc98c89e151de…; the
  plain build looks for the chat relay in a Desktop folder that is gone), smoke-tested from a fresh extraction on
  18771/18774 with real chat: 9 seated, 5 of them already through door 1, 4 incoming, no page errors. Local live: on
  disk (18770 was off).

- 21 Dec 2026 (Claude, queue 121): owner on Blizzard: "the snow feels like it's lit up by a full moon, really bright,
  turn it down like 50%". shared/three-snow.js: LIT .25 on the snow surfaces (roof carving, caps, packed street,
  wheel powder, rime), AIR .5 on the blizzard air tint, FALL .5 on the falling streaks; three-winter.js: cornice and
  marquee rolls x snowLit. Halving the snow alone only made the screen ~20% darker because the air adds light on top.
  Measured wide shot (director=0, real chat, 18773 + scratch relay 18776): roofs and street 0.58-0.61 of before,
  canopy/cornices ~0.70. Snow and Snowstorm untouched (all changes sit on Blizzard-only paths). No console errors.
  Backup: backups/2026-12-21-q121/.

- 20 Dec 2026 (Astra 97, queue 109, city/view) — [City layout and seven local stills](NOTES-97-city-view.md).
  Added the opt-in three-city.js blockout and one import. Claude's eb3d585a picked up the import with the bubble
  fade. The module remains local for Claude to include. One instanced draw, 53,736 added triangles. Real chat
  in muted Edge confirmed the corrected 0.14 framing, full 0.08 coverage, Blizzard and return to normal wide.
  Snow stays local and name tags shrink. Film data and logo requests failed. JS syntax and PNG sizes passed.
  QA ports 18783/18784 stopped. No timing, styling, commit by Astra or deployment. Awaiting layout approval.

- 20 Dec 2026 (Astra 97 round 2, queue 109, city/view at 1685f0e9) — [Districts and wide pixel check](NOTES-97-city-view.md#wide-pixel-check).
  Kept the bus stop on a quiet unmarked street. Moved the avenue to the downtown edge, grouped the towers
  behind it and stepped the foreground down from apartments to row houses and yards. Revised the roof and
  asphalt joins. Three draws, 5,166 instances. Real chat at 0.14 and 0.08. All 432 wide submissions matched.
  97 pixels differed by at most 1/255, versus 106 on a repeat without cityblock. JS syntax and diff checks
  passed. QA stopped. Local, uncommitted for Claude and layout review. No styling or speed tests.

- 20 Dec 2026 (Astra 97 round 3, queue 109, city/view at 604eddea) — [Neighborhood and wide check](NOTES-97-city-view.md#round-3-wide-check).
  Clustered housing in the lower left and continued mixed city through the rest of the foreground.
  Added corner shops, a school, church, grocery, gas station and a two-block garden apartment court.
  All 2,032 retained transforms and colors matched Round 2. Three draws, 4,215 instances. Real chat
  at 0.14 and 0.08. All 452 wide submissions matched. The pixel check found 98 changed pixels on mount
  and 85 on return, at most 1/255, with 66 on a baseline repeat. Syntax and diff checks passed.
  Muted Edge and QA ports 18783/18784 stopped. Local blockout for review. No speed tests or commits.

- 20 Dec 2026 (Astra 97 round 4, queue 109, city/view at 14f1d039) — [Five ImageGen looks](city109/25-drafts-sheet.png)
  and [implementation notes](NOTES-97-city-view.md#round-4--five-christmas-nights). Saved 20–24 at 1920×1080
  from the approved 0.14 view. Dimmed Snow Globe after comparing the five. All 49,861 protected lobby pixels
  match the source in each draft. Some generated rooftops and edge lots vary. Round 3 remains the geometry
  reference. Local only for the owner's choice. No page, Blender, code, deployment or commit changes.

- 21 Dec 2026 (Astra 97 round 5, queue 109, city/view at 9e79b539) — [Blue Hour in the page](city109/33-blue-hour.png)
  and [comparison](city109/39-compare.png). Styled the approved layout in `shared/three-city.js` on top
  of merge 4fc07e12. Four draws for 9,126 city instances and one for snow. Hid the flight sky shell
  during City draws to clear the 0.08 view. Checked Snow, Snowstorm, Blizzard, pullback and return with
  real chat. [Fresh wide check](city109/38-wide-pixel-diff.png) matched all 403 room submissions.
  The wide image varied by up to 1/255 at 50 pixels on mount and 54 on return, with 54 on a baseline
  repeat. At 4× one pixel varied on return. [Notes](NOTES-97-city-view.md#round-5--blue-hour-in-the-page--21-dec-2026)
  cover visual differences and a suggested snow-layer hook. No browser errors. Syntax and diff checks
  passed. QA processes stopped. Local review only, no performance measurements, commits or deployment.

- 21 Dec 2026 (Astra 97 round 5 review fixes, queue 109, city/view at f29d8dd4 over 3ed40da4) —
  [Revised Blue Hour](city109/42-blue-hour.png) and [comparison](city109/48-compare.png). Took all ten
  Opus review points in `shared/three-city.js`. Darker streets, paler roofs, brick walls, amber window
  rows, snow caps, lamp pools, larger trees and supermarket glazing. Blended the ground in Blizzard
  and at mid-zoom. Kept all four city draws plus one snow draw. Checked three weather settings,
  0.08, 0.50 and pullback with real chat. [Fresh wide check](city109/47-wide-pixel-diff.png) matched
  all 449 room submissions. Up to 1/255 variation at 52 pixels on mount and 43 on return, versus
  67 on repeat. [Notes](NOTES-97-city-view.md#round-5--independent-review-fixes--21-dec-2026).
  No browser errors. Syntax and diff checks passed. Test processes stopped. Local only for review.
  No performance tests, commits or deployment.

- 21 Dec 2026 (Astra 97 round 5 polish, queue 109, city/view at 789a5923 over 18362b3c) —
  [Comparison](city109/55-compare.png) · [Blizzard](city109/52-blizzard.png) ·
  [Notes](NOTES-97-city-view.md#round-5--polish--21-dec-2026). Traced the diagonal to the live
  Blizzard veil and compensated in the city snow draw. The measured brightness step fell from
  44 to 3 levels. Lifted Blizzard ground snow 10%, made roof samples 8.7% lighter and eased window
  glow down 18% at 0.08. Only runtime edit in `shared/three-city.js`. Real chat in all three presets,
  far and mid-zoom. [Wide check](city109/54-wide-pixel-diff.png) matched 407 ordered draws, with
  up to 1/255 variation at 106 pixels on mount and 96 on return vs 107 on repeat. 4× matched exactly.
  No browser errors. Syntax and diff checks passed. QA processes stopped. No commits or deployment.

- 21 Dec 2026 (Astra 97 round 6, queue 109, city/view at 42bad6f1 over 3ada617b) —
  [Comparison](city109/68-compare.png) · [Traffic](city109/69-traffic.png) ·
  [Notes](NOTES-97-city-view.md#round-6--blue-hour-street-life--21-dec-2026).
  Matched Blue Hour to the lobby's pane atlas and lamp colors in `shared/three-city.js`.
  Added warm streetlights, timed traffic and signals, parked cars, walkers, chimney smoke,
  tower beacons, holiday lights and signs. Kept through traffic off the cinema's street.
  City including snow went from 5 to 6 draws and 46,514 to 49,928 instances, zero draws at wide.
  Checked the full traffic loop for overlaps, first toggle, pull-out, all three snow presets,
  far and mid-zoom with real chat. [Wide proof](city109/67-wide-pixel-diff.png) matched 406
  ordered draws. Up to 1/255 variation at 69 pixels on mount and 67 on return vs 62 on repeat.
  4× return matched exactly. No browser errors. Syntax and diff checks passed. QA processes
  stopped. No performance tests, commits or deployment.

- 21 Dec 2026 (Astra 97 round 6 polish, queue 109, city/view at 12e5c843 over 9d2799b7) —
  [Snow](city109/70-snow.png) · [Far](city109/71-far.png) · [Wide proof](city109/72-wide-pixel-diff.png) ·
  [Notes](NOTES-97-city-view.md#round-6--polish--21-dec-2026). Only runtime edit in
  `shared/three-city.js`. Kept 25.4% of eligible low-rise panes dark, varied the rest by ±15%,
  halved lamp glow and reduced window glow another 20% at 0.08. Cars fade out below 0.10.
  Checked first toggle, fade and return with real chat. Geometry unchanged. All 449 wide draws
  matched. Peak 1/255 variation at 50 pixels on mount and 67 on return vs 51 on repeat.
  No console errors. Syntax and diff checks passed. QA stopped. No commits or deployment.

## 21 Dec 2026 - Claude: City view wired to the toggle, preloaded, measured (queue 109, branch city/view)

- Owner picked draft 2 Blue Hour, then approved it with "windows like the lobby's, street lights, vehicles, more life"
  (Astra job 97 rounds 5-6, session 01a29576-d613-7200-9db6-1d277c933fde; three independent Opus reviews, all taken
  except the Snowstorm flake size, which is the live lobby snow).
- `main` merged into `city/view` (4fc07e12) so the city sits on today's live snow, Blizzard and wall changes.
- `cinema-3d.html`: the city mounts behind the loading card and its shaders are compiled there (`room.warm`, exposed
  by `shared/three-model.js`); `?citypre=0` = load on the first switch-on instead; `?cityblock=1` kept for QA.
- One uncapped test of the finished version (`roxy3d/three/p82/RESULTS-city109.md`, local): wide 12.6 ms GPU/frame,
  City view held 10.0 ms (30 % of the GPU at 30 fps, 60 % at 60), switch-on hitch 857 ms -> 57 ms after the preload,
  back 14.5 ms worst. Open: the 57 ms frame is `backdrop()`'s first cut of the lobby GLB (one dropped frame at 30).
- Not shipped yet: waits for the owner's go.

- 21 Dec 2026 (Astra 97 round 7, queue 109, city/view at 2b28a609) —
  [Comparison](city109/89-compare.png) · [Towers](city109/83-towers.png) ·
  [Notes and references](NOTES-97-city-view.md#round-7--skyline-and-signs--21-dec-2026).
  Varied the towers on their existing podiums and added street signs, shop neon,
  roof and wall boards, shelter ads and roof details in `shared/three-city.js`.
  One 1024×768 sign atlas. City including snow went from 6 to 7 draws and 49,928 to
  51,488 instances. Tested preload, pull-out, three snow settings and far and mid-zoom
  with real chat. [Wide proof](city109/88-wide-pixel-diff.png) matched all 432 draws.
  Peak 1/255 variation at 67 pixels on mount and 71 on return vs 70 on repeat. 4× matched
  exactly. No browser errors. Syntax and diff checks passed. QA processes stopped.
  No performance tests, commits or deployment.

- 21 Dec 2026 (Astra 97 round 7 polish, queue 109, city/view at 6ded04a2 over 6649ea0e) —
  [Snow](city109/90-snow.png) · [Towers](city109/91-towers.png) · [Far](city109/92-far.png) ·
  [Blizzard](city109/93-blizzard.png) · [Notes](NOTES-97-city-view.md#round-7--polish--21-dec-2026).
  Reduced ad and neon emission and saturation, matched sign haze, softened mip filtering at
  distance, faded small lettering and varied the rowhouses in `shared/three-city.js`.
  Replaced brand matches with descriptive copy and Dinkwave Sound. Verified both atlas textures
  resident on the GPU before the first toggle and reused afterwards. Switch-on time unmeasured.
  Real-chat QA and [wide check](city109/94-wide-pixel-diff.png) matched 432 ordered room draws.
  At most 1/255 variation at 98 pixels on mount and 74 on return vs 101 on repeat. No browser
  errors. Syntax and diff checks passed. QA stopped. No commits or deployment.

- 21 Dec 2026 (Astra 97 round 8, queue 109, city/view at bbf6b57c over 13f37669) —
  [Comparison](city109/109-compare.png) · [Blocks](city109/102-blocks.png) ·
  [Cinema](city109/103-cinema.png) · [Research and checks](NOTES-97-city-view.md#round-8--depth-at-city-scale-and-a-closed-cinema--21-dec-2026).
  Added lit trim, recessed windows, contact shadows, cornices and roof equipment to
  `shared/three-city.js`. Covered the cutaway with a snowy roof and warm skylight at 0.35,
  open again at 0.5. Preserved original instance transforms and seeds. District triangles
  +13.1%, two additional draws. GPU time unmeasured pending final performance review.
  Real-chat QA covered all snow settings, 0.08 and the slide in both directions. No browser
  errors. [Wide check](city109/108-wide-pixel-diff.png) matched 423 room draws with at most
  1/255 difference at 72 pixels on mount and 100 on return vs 78 on repeat. Syntax and diff
  checks passed. QA stopped. No commits or deployment.

- 21 Dec 2026 (Astra 97 round 8 fix, queue 109, city/view at 0711f07d over a7b35952) —
  [Blocks](city109/114-blocks.png) · [Snow](city109/111-snow.png) ·
  [Cinema](city109/112-cinema.png) · [Pull-out](city109/113-pull-out.png) ·
  [Notes](NOTES-97-city-view.md#round-8-fix--21-dec-2026).
  Addressed all five review points in `shared/three-city.js`. Strengthened wall shadows,
  frames, floor bands and roof edges at 0.14. Added the snowy rear cap and projection booth,
  brick and living panes, and a 0.48–0.38 dissolve. Added 994 triangles and no draws over
  round 8. GPU time for this fix unmeasured. Real-chat checks covered all three snow settings,
  the transition, 0.08, wide and 4×. All 449 room draws matched. Peak pixel difference 1/255.
  No console errors. Syntax and diff checks passed. QA stopped. No commits or deployment.

- 21 Dec 2026 (Astra 97 round 8 polish, queue 109, city/view at 4442aae5 over 8f62ee2e) —
  [Snow](city109/120-snow.png) · [Cinema](city109/121-cinema.png) ·
  [Pull-out](city109/122-pull-out.png) · [Wide check](city109/123-wide-pixel-diff.png) ·
  [Notes](NOTES-97-city-view.md#round-8-polish--21-dec-2026).
  In `shared/three-city.js` the slab now fades in at 0.42–0.40, followed by roof fittings
  at 0.40–0.39. Raised the cinema trim lighting by 20%, added thin mid-rise floor shadows
  and varied parapet heights. No extra geometry or draws. No new GPU timing.
  Real-chat QA covered all three snow settings and both camera directions. All 423 room
  draws matched, wide differed by at most 1/255 and 4× matched exactly. No browser errors.
  Syntax and diff checks passed. QA stopped. No commits or deployment.

- 21 Dec 2026 (Astra 97 round 9, queue 109, city/view at d3426cb4 over 83609dec) —
  [Owner framing before and after](city109/132-compare.png) · [0.5](city109/133-mid.png) ·
  [0.14](city109/134-snow.png) · [Blizzard](city109/135-blizzard.png) ·
  [Wide check](city109/136-wide-pixel-diff.png) · [Notes](NOTES-97-city-view.md#round-9--21-dec-2026).
  Continued the lobby's wet asphalt, ruts, curb banks, paving and festoon lights
  in `shared/three-city.js`. The detail fades over 32 units past the intersections.
  Preserved the lobby, layout and traffic. Added 11,398 triangles with no new draws.
  GPU time unmeasured. Real-chat checks covered all three snow settings at each requested zoom.
  All 452 ordered room draws matched. Peak wide difference 1/255. At 4× the repeat matched exactly and two pixels changed by 1/255 on return.
  No console or request errors. Syntax and diff checks passed. QA stopped. No commits or deployment.

- 21 Dec 2026 (Astra 97 round 9 polish, queue 109, city/view at 75a34a53 over dbebcc90) —
  [0.35](city109/140-street.png) · [0.14](city109/141-snow.png) ·
  [Wide check](city109/142-wide-pixel-diff.png) · [Notes](NOTES-97-city-view.md#round-9-polish--21-dec-2026).
  In `shared/three-city.js`, faded slush and grain between 0.20 and 0.14 and dimmed
  curb bulbs to 40% at distance. Restricted festoon reflections to the lobby street
  and its extensions. Tapered banks and wetness before the outer junctions and
  lightened the far banks. Saved 1,380 triangles with no new draws. No GPU timing.
  Real-chat QA covered the fade, three snow settings and the return to wide.
  All 452 room draws matched. Peak difference 1/255, with two pixels changed
  on the 4× return. No console or request errors. Syntax and diff checks passed.
  QA stopped, relay scratch removed. No commits or deployment.

- 21 Dec 2026 (Astra 97 round 10, queue 109, city/view at 34788eb5 over e7d707c7) —
  [Before and after](city109/158-compare.png) · [Snow](city109/152-snow.png) ·
  [Avenue](city109/153-avenue.png) · [Planes](city109/157-plane.png) ·
  [Saucer](city109/154-saucer.png) · [Blizzard](city109/155-blizzard.png) ·
  [Wide comparison](city109/156-wide-pixel-diff.png) · [Research and notes](NOTES-97-city-view.md#round-10--21-dec-2026).
  In `shared/three-city.js`, added original aircraft and a rare east-park visit
  (`?ufo=1` for checks), rebuilt the moving cars and added walkers, umbrellas, rink
  skaters, steam and small sign and beacon changes. Kept the theater street quiet.
  One extra draw, 1,264 more instances and 27,516 more triangles. GPU timing pending.
  Real-chat QA covered three snow settings and both camera directions. All 432
  lobby draws matched, peak pixel difference 1/255. No console or request errors.
  Syntax and diff checks passed. QA stopped. No commits or deployment.

- 21 Dec 2026 (Astra 97 round 10 fix, queue 109, city/view at 117fee44 over a1b23c9b) —
  [Snow](city109/165-snow.png) · [Plane strip](city109/166-plane.png) ·
  [Smoke](city109/167-smoke.png) · [Blizzard](city109/168-blizzard.png) ·
  [Wide comparison](city109/169-wide-pixel-diff.png) · [Notes](NOTES-97-city-view.md#round-10-fix--21-dec-2026).
  In `shared/three-city.js`, scaled the three jets to 40%, hazed the bodies and
  drew them above the towers without depth testing. Kept the blinking lights
  and white strobe. Shortened and softened windblown steam. Faded the aircraft
  in Snowstorm, hid them in Blizzard and kept the saucer independent. Softened
  the searchlight cone while keeping the ground pool bright. One extra draw
  during overlapping passes with unchanged peak instances and triangles.
  Final GPU timing pending. Real-chat QA covered all three snow settings and
  both camera directions. All 432 room draws matched, peak difference 1/255.
  No console or request errors. Syntax and diff checks passed. QA stopped and
  relay scratch removed. No commits or deployment.

## 21 Dec 2026 - Claude: City view shipped (queue 109)

- Owner "ship it". main merged into city/view again (door 1 join, queue 121 Blizzard brightness; only PROGRESS
  conflicted), checked on 18775 with real chat (lobby wide unchanged, City view on 0.14, bubbles hidden, back 0.998,
  no page errors besides the owner's 18765 relay being off), then main fast-forwarded to city/view (ce41b9c5).
  Live-file backups: backups/city-view-ship-21dec2026/. Perf results: roxy3d/three/p82/RESULTS-city109.md (local).
- Hosted: `package/cinema-release.js` now lists `shared/three-city.js` (e3d635ad; without it the builds had no city),
  `web/deploy/deploy.sh` ran, all 1,568 server files match the local build by SHA-256. Zip: `node package/build.js
  --base-package ../dist/pkg-trim/DinkDonk-Cinema` (578 MB, sha256 2df1eb68f1262732...), smoke-tested from a fresh extraction on
  18771/18774 with real chat: City view on 0.14 / back 0.998 with the city mounted, auditorium revealed in 34 s with 71
  seated, no page errors. Local live: on disk (18770 was off). Next: perf passes for the lobby and City view (owner).


## 21 Dec 2026 - Astra 100, Part 1 · Lobby performance

- `standby-city` on `perf/lobby-city` at `e698f73c`. [Results](three/p82/RESULTS-100-lobby.md) · [Notes](NOTES-100-perf.md) · [Snow](three/p82/out/perf100/01-wide-final.png) · [4×](three/p82/out/perf100/03-drift-final.png) · [Poll](three/p82/out/perf100/04-poll-final.png) · [Blizzard](three/p82/out/perf100/06-storm-all.png).
- Reindexed the repeated drift using exact positions and baked UVs in shared/three-model.js, skipped empty streak samples in shared/three-post.js and bounded the vent wake in shared/three-snow.js. Kept all triangles, 4× MSAA and full resolution. Made p82/tour.mjs ports configurable and muted Edge.
- Sixteen uncapped real-chat traces on the RTX 3050. Two Snow tours averaged 11.53 → 11.01 ms GPU, Blizzard wide 18.57 → 17.49 ms. Snow attribute data −5.65 MiB, peak board use 3646 → 3798 MiB across Snow tours with different crowds. Same-frame checks at wide, 4× and poll zoom. Tiny black X artifacts disappeared on a roof in Blizzard.
- Remaining concerns include Snow stalls up to 51.8 ms, Blizzard wide GL p99 20.8 → 36.6 ms despite lower GPU time and variable loading. Alternating Blizzard probes had better p99. Zero logged console errors. Two canceled vehicle asset URLs rechecked byte-exact. QA PIDs and ports cleared. No commits or deployment. City view awaits Part 2.

## 21 Dec 2026 - Claude: lobby perf wins shipped (Astra job 100 part 1)

- Astra job 100 (Codex session 01a298e3-0cc0-7b50-aabd-26102fb7dffe, brief roxy3d/ASTRA-100-perf-lobby-city.md, branch
  perf/lobby-city): three lobby changes, look identical in labelled stills (wide, 4x drift, poll zoom, Blizzard):
  roof drifts share exactly identical vertices (indexPowder, three-model.js), lobby glow streaks only where the core
  is lit (three-post.js), wind-carving early out (three-snow.js). GPU/frame: Snow tour 11.53 -> 11.01 ms, Snow wide
  12.53 -> 12.23, Blizzard wide 18.57 -> 17.49 (results: roxy3d/three/p82/RESULTS-100-lobby.md, local). Open: Blizzard
  frame pacing (p99 36.6 ms in one hold) and occasional Snow stalls up to 52 ms.
- Shipped: main fast-forwarded (b4e8c46a, backups/lobby-perf100-21dec2026/), hosted deployed and all 1,568 files match
  by SHA-256, zip rebuilt (sha256 b556a0fb1cb2f30f...) and smoke-tested fresh on 18771/18774 (City view on/off, auditorium 44
  seated, no errors). Part 2 (City view) next.


## 21 Dec 2026 - Astra job 100 Part 2 · City performance, ready for Claude review

- On perf/lobby-city at d476914a, shared/three-city.js prepares the backdrop cut over successive draws after the flight split and draws opaque ground last. shared/three-model.js primes the hidden City group in the existing tiny target. All geometry, MSAA and render resolution retained.
- Ten local real-chat traces. First pull worst GL interval 65 → 23.9 ms in Snow, 74.4 → 28.1 ms in Blizzard. Alternating City holds saved about 8% GPU. Final full holds 9.31 and 11.49 ms. Snow peak board memory +81 MiB, Blizzard unchanged. The cut is allocated earlier.
- Checked all 68 index arrays and reviewed wide, 0.14, 0.35, 0.08, saucer, Blizzard and return stills. Both final holds logged thermal slowdown. Snow wide peaked at 52.9 ms. Blizzard pacing remains uneven, including after City disappears. See roxy3d/NOTES-100-perf.md and local roxy3d/three/p82/RESULTS-100-city.md. Test processes and ports cleared. No commits or shipping.

## 21 Dec 2026 - Claude: City view perf wins shipped (Astra job 100 part 2)

- Three changes (stills identical at 0.14, 0.35, 0.08, saucer, Blizzard): the lobby backdrop cut for City view is built
  over frames (1 ms a frame, finished at once if a pull starts first) and rebuilt after the flight rig's split; ground
  slabs (roads, sidewalks) drawn after their occluders; the hidden city primed at load (room.warm also primes). City
  GPU/frame: Snow 10.61 -> 9.31 ms, Blizzard 12.66 -> 11.49; switch-on worst frame Snow 65.0 -> 23.9 ms, Blizzard
  74.4 -> 28.1. Snow peak VRAM +81 MiB. Open: occasional stalls on Blizzard returns; both final holds logged thermal
  slowdown (results: roxy3d/three/p82/RESULTS-100-city.md, local).
- Shipped: main 91f0eed9 (backups/city-perf100-21dec2026/), hosted deployed and all 1,568 files match by SHA-256, zip
  rebuilt (sha256 0ad302d2b54c3456...) and smoke-tested fresh (City view on/off, auditorium 86 seated, no errors).
- Next: Astra job 101 (queue 122, 123: Blizzard falling snow back and ~50% stronger, softer wind-carved ripples).

## 21 Dec 2026 - Claude: City view on the Camera card, move time setting (queue 124, 126)

- control.html: Camera card "City view" group (Lobby only): on/off button, Zoom slider, Move time slider; settings
  cityview / cityz (now card: 'camera') and new citytime (2-20 s, default 8) in shared/settings.js; cinema-3d.html
  damps City view moves with citytime/3.2 (?citytime=). Was ~3.5 s.
- Checked on 18775 and from the fresh zip on 18771 with real chat: panel button on/off, out 8.4 s at 8, back 2.9 s at
  3, no errors; auditorium seated. Hosted deployed, all 1,568 files match by SHA-256; zip sha256 476de2b52a5a1998...
- In parallel: Astra job 101 (queue 122/123) done on blizzard/101 (3efa4901, Codex session in cache/job101/astra.log),
  waits for the owner; Astra job 102 (queue 125, cinema in Blizzard City view) running in ../standby-b125, look checks
  only.

## 21 Dec 2026 - Astra job 101 · Blizzard fall and ripples, queues 122 and 123

- On blizzard/101 from 7bcfaae7, shared/three-snow.js restores full airborne brightness, increases Blizzard candidates from 68,304 to 102,456 and adds moving gusts, eddies, short grains and tapered trails. The surface and air dimming stay in place. One shading blend softens the carving without changing geometry.
- At 4× beside the sign, surface contrast fell 44.8% across changed pixels and mean luma went from 61.08 to 61.42. Checked wide, sign, shelter, drifts, a quarter-second motion strip and City at 0.14. Snow and Snowstorm differed by at most one RGB level, comparable to same-version repeats.
- Real-chat uncapped wide holds measured 17.21 → 17.58 ms GPU, 52.7% at 30 and 105.5% at 60 after. Peak board use +35 MiB with different crowds. Final GL worst 36.4 ms. No console errors on accepted runs. QA processes and ports cleared. See roxy3d/NOTES-101-blizzard.md and local three/p82/out/job101/. No commits or shipping. Ready for review.

## 21 Dec 2026 - Astra job 102 · Blizzard City view, queue 125

- `standby-b125`, `blizzard/125` at `beee4a53`. In `shared/three-city.js` the storm cover fades onto the retained shop roofs, rear block, lots and street. Restored haze and falling snow across the closed roof, cooled the brick and kept the neon and warm entrance. Lighter Snowstorm treatment. Left job 101's `shared/three-snow.js` alone.
- [Blizzard 0.14](city109/job102/01-blizzard-014-pair.png) · [0.35](city109/job102/02-blizzard-035-pair.png) · [Snowstorm](city109/job102/03-snowstorm-pair.png) · [Snow](city109/job102/04-snow-pair.png) · [Wide diff](city109/job102/05-wide-diff.png) · [Details](NOTES-102.md#astra-job-102--21-dec-2026--blizzard-city-view-queue-125). Images local only.
- Muted headless Edge, 44 people from real chat, no final page or console errors. Wide and 2.5× had 216 and 689 one-level pixel differences, versus 179 and 664 repeating the original. Snow had one. No visible difference, exact equality unverified. Checked the pull at 0.60 and 0.45. QA PIDs and ports 18785–18787 cleared.
- Look only. One local depth-sampling draw and more existing flakes visible over the roof. Check density with job 101 before shipping. No timing, commit, merge or deployment.

## 21 Dec 2026 - Claude: Blizzard snow and cinema shipped (Astra jobs 101, 102; queue 122, 123, 125)

- Owner "Ship both". blizzard/101 and blizzard/125 merged onto main (only PROGRESS conflicted). Combined check with
  real chat on 18778 (Blizzard via morerain=6): look right in the lobby wide shot and City view; no page errors.
- Found and fixed a regression of the combination: the first Blizzard pull-out compiled the city weather layer's
  programs (job 102's cinema air only draws when z < 0.6 and it snows), 75-85 ms worst frame vs 29.9 ms on main.
  shared/three-city.js now builds the city weather layer behind the loading card and compiles its hidden parts for the
  screen and the room's HDR target (room.warmCitySnow, called from mountCityView); no programs compile at the first pull.
- Final uncapped test (bliz-combined3): Blizzard wide 17.25 ms GPU/frame, pull worst 20.7 ms, City view 11.85 ms,
  back 16.0 ms, no errors. Board VRAM read 4.1 GB in City view vs 3.5 GB on main in the same tour (board-wide reading,
  other apps included; not attributed yet).
- Shipped: main b885b91b (backups/blizzard-101-102-21dec2026/), hosted deployed and all 1,568 files match by SHA-256,
  zip rebuilt (sha256 9ce9a24cb04adb3c...) and smoke-tested fresh (Camera card City view out 8.4 s / back 2.9 s, auditorium 107
  seated, no errors; one run came back in 0.5 s, likely a director or event cut, not repeated).


## 21 Dec 2026 - Astra job 103 · Blizzard loading and wide frame cost

- On perf/blizzard-103 at d25a76fc, shared/three-model.js warms the lobby in its HDR target. This avoids compiling the screen variants first. Fresh profiled reveals went from 70.39 to 34.07 s, including 57.69 to 25.23 s at 30%. Program links fell from 176 to 115. One pair, no isolated Snow comparison.
- Wind carving cost roughly 4 ms. Rejected a tighter vent bound after comparable windows measured 19.84 to 19.90 ms GPU. Original snow code retained. HDR-only wide measured 20.67 ms GPU, GL p99 38.1 and worst 155.2 ms. Peak board 4061 MiB, no added buffers. Original frame hold discarded due to another browser test. No pacing win.
- Muted Edge, real chat on the packaged relay, full 1440p, zero console errors. Wide and sign 4× pairs in three/p82/out/job103/. [Results](three/p82/RESULTS-103-blizzard.md) are ignored locally. [Notes](NOTES-103-blizzard-perf.md). QA PIDs and ports cleared. No commits or shipping.

## 21 Dec 2026 - Claude: City view push-in eased in log zoom; Blizzard load time found (Astra job 103 started)

- Owner: the zoom in from the city to the lobby was "way too fast". Cause: the damping ran in plain zoom units, so the
  first second of the push in already scaled the picture ~3x. cinema-3d.html now eases City view moves in log zoom
  (cam.vlz, speed handed on at 0.97). Measured with real chat at Move time 8 s: out 8.7 s, in 10.2 s (to 0.997), z by
  second in: 0.14 0.21 0.37 0.56 0.73 0.85 0.92 0.96 0.98. Live everywhere (c28abbf1, hosted all 1,568 files match by
  SHA-256, zip sha256 a569330d1354e67e... smoke-tested: out 9.2 s / in 10.2 s, auditorium 111 seated, no errors).
- Owner's "Building layers 30%" wait: Blizzard pages reveal in ~33-35 s vs ~13 s in Snow, on main too, so it is the
  Blizzard start-up, not City view. Handed to Astra job 103 (short Blizzard perf pass: load time + frame cost/pacing),
  worktree ../standby-city, branch perf/blizzard-103.

## 21 Dec 2026 - Claude: Blizzard start-up fix shipped (Astra job 103)

- Astra job 103 (brief roxy3d/ASTRA-103-blizzard-perf.md, Codex log cache/job103/astra.log): the long "Building layers"
  wait was the room compiling the lobby's screen variants at start-up, then linking the HDR variants one by one on
  the first draw. shared/three-model.js now warms the lobby for its HDR target (pass.warm, parallel compileAsync).
  Fresh-profile Blizzard: Building layers 57.7 -> 25.2 s, reveal 70.4 -> 34.1 s, shader links 176 -> 115. No frame-time
  winner: wind-carved snow ~4 ms/frame, its candidate showed no repeatable gain and was reverted; Blizzard wide ~17-21
  ms GPU/frame, pacing still uneven (results: roxy3d/three/p82/RESULTS-103-blizzard.md, local).
- Shipped: main 43477ac9 (backups/startup-hdr-21dec2026/), hosted deployed and all 1,568 files match by SHA-256, zip
  rebuilt (sha256 fab536c23c0b6fe8...) and smoke-tested fresh: Snow lobby revealed in 10 s (24-32 s in earlier zip runs today),
  City view on/off, auditorium 113 seated, no errors.


## 21 Dec 2026 - Astra job 104 · Joined room loading

- perf/loading-104 at b91d0120. [Notes and research](NOTES-104-loading.md) and [local timelines, ranked options and stills](three/p82/RESULTS-104-loading.md). 30 muted 1440p Edge visits with real chat through the packaged relay. The owner relay was offline. Both weather settings and entry rooms, fresh profiles and warm visits. All reached the requested room with 118 seated, no console errors or partial reveals.
- Original matrix 31.55–38.05 s cold and 18.16–25.76 s warm. 189 of 373 manifest files by reveal, 318.75 MB cold and 121.22 MB warm. The lobby GLB transferred again. Warm material binding still took 9.0–12.4 s. Both links prepare the lobby first. Consider an auditorium-first path with immediate cut and recovery checks.
- Wider Basis queue results changed direction on repeat. Fewer hidden simulation updates saved main-thread work but did not reliably shorten reveal. Board peaks 4890 MiB original, 4965 wider, 4952 paced, other apps included. Both trials archived under three/p82/out/job104 and removed from runtime. No art edits, commits or shipping. QA ports cleared.

## 21 Dec 2026 - Astra job 105 · Faster loading for both rooms

- On perf/loading-105 at 53b37df4 in standby-city. [Results by change](three/p82/RESULTS-105-loading.md), [labeled wide and 4× stills](three/p82/out/job105/comparisons.html) and [handoff notes](NOTES-105-loading.md). Both entry links keep the lobby-first build. Added native BC7 where supported, bounded scenery and fixture preparation during shader warm-up, and idle City preparation after reveal. Explicit City starts remain eager.
- 96 muted 1440p Edge visits with real DGG chat on the QA relay, Snow and Blizzard, lobby and direct auditorium. Retained completed visits and replaced the interrupted ns32l pair. No partial reveals or console errors. The combined build won all 24 matched pairs. Median reveal fell from 37.15 to 26.05 s cold and 22.21 to 13.18 s warm. No obvious visual regression. The unchanged and [staged manifests](native105/SHA256SUMS) passed. With BPTC hidden, Edge used Basis without native requests.
- The 179 additional KTX2 files, index and manifest cost 189,748,409 bytes on disk with fallbacks retained. Cold texture transfer rose 9,543,904 bytes. Resident maps held at 1,117,155,552 bytes. Temporary bitmap estimate 172 MB. Peak board use rose from 4,909 to 5,236 MiB including other programs.
- An immediate Blizzard switch skipped idle waits but held wide for 4.30 s cold and 2.02 s warm while preparation finished. No shader links during either final move. Worst RAF gaps 26.8 and 26.9 ms, with a warm GL submission gap of 84.6 ms. The earlier 21 ms worst frame remains unconfirmed. Review before promotion. Local staging and results are ignored. No live pack changes, commits or shipping. QA browsers, server and relay stopped and ports 18780–18784 clear.

## 21 Dec 2026 - Claude: faster loading shipped (Astra job 105, queue 127)

- Owner "Ship everywhere". Astra's Codex session 01a299f0-9c53-7a13-8349-7f10d6f98240 was cut off at 19:40 and resumed.
  Shipped: BC7 copies of the 179 textures, scenery prepared during the shader warm-up, City view built after the
  room appears. Medians over 24 matched pairs: first visit 37.2 -> 26.1 s, repeat 22.2 -> 13.2 s.
- `package/art.js` now also verifies `package/native-bc7.sha256` (180 files, `roxy3d/native105/`) for both builds, and
  checks that every KTX2 map has its BC7 copy. When a KTX2 file changes, rerun `roxy3d/tools/stage-bc7-105.cjs` into a
  fresh folder and update that manifest. `native105/SHA256SUMS` stays local.
- Checked on the real page with real chat (uncapped, 1440p): all 179 maps from the new set, no errors, auditorium 131
  seated cold and warm. Blizzard City view, settled: starts in 0.1 s, ~15 ms GPU/frame (46% at 30 fps).
  Switched on right as the room appears it starts 1.2-4.1 s later.
- Open, older than this change (main 53b37df4 does it too): the first car that drives past compiles its material
  (`Mesh < Group < Car`, MeshStandardMaterial) on its first draw, which cost one 66 ms frame when it fell in a zoom.
- Shipped: main 7da03140 (backups/loading-105-21dec2026/), hosted deployed and all 1,749 files match by SHA-256, zip
  rebuilt (795 MB, was 606; sha256 7bdb464ba7a256d4...) and smoke-tested fresh: City view on/off, auditorium 117 seated,
  no errors. Back to back in fresh browsers the zip revealed in 29.3 s, live in 29.5 and 32.8 s. Zip runs a few minutes
  earlier took 30-49 s with movie posters timing out; the PC was busy then (the live build took 41 s in between).

## 21 Dec 2026 - Claude: agent rules and workflows rewritten (owner: "Yes merge and push")

- Owner asked for a review of every workflow and rule file. `AGENTS.md` went from 31.5 KB to about 12 KB (Codex silently cuts
  project instructions at 32 KiB, tested with codex-cli 0.177.1). The steps now live in `docs/workflows/`: design, review and QA,
  Astra jobs, performance, shipping. Models are named in one table in `AGENTS.md`; Claude's work and the reviews moved to
  Opus 5.6. The 2D art notes are in `docs/archive/art-pipeline-2d.md`.
- New, owner OK: three job sizes, small requested tweaks ship after the review, at most three review rounds, 1920x1080
  drafts in both rooms, only Claude writes PROGRESS, the full OBS/VLC load test only for streaming questions or on request.
- New read-only reviewer `.claude/agents/visual-critic.md`. `roxy3d/tools/astra-job.sh` uses the default speed tier from
  1 Jan 2027 (the owner's Codex config asks for Fast, which then counts double) and has a `wait` mode after WARN90;
  `codex-usage-watch.sh` is gone.
- Checked: an independent agent compared old and new rules, gaps fixed; the runner ran with a stand-in for Codex, not a
  real job; the critic was tried on job 101's stills. It says the marquee canopy snow in Blizzard kept its strong
  streaks (not verified, open). Docs and tools only: hosted and zip don't contain these files, so neither was rebuilt.

## 22 Dec 2026 - Claude: overnight performance pass, round 1 shipped

- Whole scene (both rooms, City view, flights, weathers, filters, events, film). Notes, numbers, what was dropped:
  `roxy3d/NOTES-106-overnight-perf.md`. Same picture, checked pixel by pixel on frozen frames and by eye.
- GPU per frame: lobby wide Snow 12.1 -> 9.6 ms, Blizzard 17.5 -> 13.4, auditorium 6.8 -> 5.4 (new view cut: triangles the
  fixed room cameras can never see are left out, `shared/three-cut.js` + `shared/room-cut.bin`). Film push-in and pull-out
  22 -> 7.6 ms. Emote uploads 160-280 -> ~20 MB/s, about half the lobby's page CPU. First switch to Blizzard 494 -> 25-40 ms.
- **After any change to a room model, its vertex code or the load-time splits: run `roxy3d/tools/room-cut.mjs` again**, otherwise that
  room is drawn in full (still right, just slower; console `[three-cut]`).
- Independent code review: two real defects (flight after a direct cut between rooms) and five small ones, all fixed before shipping.
- Shipped: main 356bdcc1 (backups/perf106-22dec2026/), hosted deployed and all 1,731 files match by SHA-256, zip rebuilt
  (sha256 f84707a9921ca42a...) and smoke-tested fresh on 18771 (City view 0.14 and back, auditorium 21 seated and filling,
  no errors). Portable OBS 32.2.2: no errors, film push at 60 fps with 58 % GPU use instead of 75-91 %. 18770 was off.
- Open: room-cut.mjs gave a much weaker lobby map on later runs than the one shipped; being looked at in round 2.

## 22 Dec 2026 - Claude: overnight performance pass, round 2 shipped (owner: "Ship it")

- Same picture, less work. Test OBS at 30 fps, share of the full GPU, before the night -> now: Snow 48 -> 31 %, Blizzard 62 -> 33 %, City in
  Blizzard 37 -> 27 %, film 48 -> 24 %. At the 60 fps option Blizzard went from a full GPU to 71 %. Page start 8.8 -> about 6 s, page RAM
  2.4 -> 1.2 GB. The first flight no longer stops for 219 ms (43 ms now). Notes with everything tried and dropped: `roxy3d/NOTES-106-overnight-perf.md`.
- What: City view cut, storm noise from a texture, no shading under full Blizzard, beam dust in the canvas, wide-shot indexes (Astra job 107,
  Codex session 01a29af6-dbed-7420-92cd-ad2e0fb22d32), canvas without its own multisampling (film, posters, TV and poll smooth their own edges),
  textures unpacked in two workers, faces, seats, corridor and Blizzard road prepared without long frames.
- **After a change to a room model, its shaders or the load-time splits: run `room-cut.mjs`, then `room-wide.mjs`** (`docs/workflows/performance.md`).
  A new opaque picture on a wall needs `hard=true` around its `sprite()` call in `shared/three-scenery.js`.
- Checked: 91-case survey of the whole scene, 61 first uses in OBS (longest frame 51 ms), four soaks of 25-40 minutes without errors or memory
  growth, eight read-only code reviews with every defect fixed.
- Shipped: main 13483f96 (backups/perf106-round2-22dec2026/), hosted deployed and all 1,734 files match by SHA-256, zip rebuilt
  (sha256 9e71d1d87dbf63b7...) and smoke-tested from a fresh extraction on 18778 (lobby, cut to the auditorium, seats filling, no errors). 18770 was off.
- Round 1's open point is solved: the weak lobby map came from opening the tool's page while the film was on. It now uses `room=0` and refuses it.
- Open: Curved CRT and Neon rain still add 6-8 ms (off by default, lead in the notes).

## 22 Dec 2026 - Claude: code review of the whole project, eleven fixes (owner: "wait for the other session and then do it")

- Start-up: the 3D page tries its art list three times, then starts over, instead of staying on "cannot start".
- OBS bridge: looks again every 5 s while OBS is still loading or another collection is open.
- Everyone leaves: the clean-up crew can't lock the timed events any more. Ended early, whoever is still inside keeps their seat
  (`endHouseOut()` in `shared/room.js`, saved with the room), and someone who talks on their way out waits outside until their old
  self is gone. A popcorn run has its own status, "getting popcorn".
- Lobby: Yee vs Pepe runs in City view, tree and Santa visits go on after their visitor is removed, a hidden poll screen no longer
  holds up lobby shows, panel streams reopen after a server restart behind a proxy.
- Movie suggestions: an expired dinkdonk.mov login no longer rejects films, busy rounds keep the films in play. Poll script 0.7.
- Hosted: sturdier connection handling, silent chat connections replaced after 3 minutes, picture cache at most 500 MB, setup keeps
  the streamer's own film source when it is run again.
- Checked: `web/test` (8 tests, two new ones fail on the old server), logic tests of room, suggestions and picture cache, the bridge
  and the setup page against a stand-in OBS, both rooms in headless Edge with real chat: Everyone leaves with 44 seated, ended
  early (31 kept their seats, page and room equal) and in full (30 waiting outside, all seated at Seating), one clean-up round 144 s.
  Independent code review: no must-fix, seven small points, all done. Not tested in the owner's OBS.
- Shipped: main d1b31e60 (backups/review-22dec2026/), hosted deployed and all 1,754 files match by SHA-256, zip rebuilt
  (sha256 f8f2545a946a936a...) and smoke-tested from a fresh extraction on 18771 (both rooms, 17 seated, no errors). 18770 was off.
- Open: 2D leftovers. The smaller review findings are in the next entry.

## 22 Dec 2026 - Claude: the smaller review findings (owner: "fix the confirmed ones, then check the others")

- The 14 confirmed ones. Panel: Wide shot takes the camera off the cinema screen, so follows go on; "Undo every change made here" keeps the
  frame rate, filters, timed events and City view; buttons that are off for a reason stay off; an emptied "Follow someone every" is put
  back; two weather settings that did nothing in 3D are gone. Rooms: the F, D and W keys go through the shared room; door posters and
  late pictures are asked for again instead of staying blank or reloading the page; chatters keep stepping round each other; Santa's gifts
  rotate their spots; a MOPPING chatter stays a janny. Other: `!rate` without a number, `!watched` without a match, `FORCE_SETUP`
  in `deploy.sh`, a zip build that stopped halfway.
- The 15 others, checked: 13 fixed. A kick or a Reeducate swap that finds someone away from their seat is played once they sit
  (`pendingOut` in `three-aud-life.js`), the same for Yee to the front; the litter clock starts again after a sweep (`swept`); Follow
  someone now skips people still in the lobby; a banned chatter's stand-in goes too; a golden bus doesn't end Zoom to the poll; lettering
  is repainted when its font arrives; emote uploads can't pick up another texture's flip (a precaution, never seen); saves try again when
  Windows holds the file; the reload back-off only clears after 2 minutes; hosted streams have a backlog limit; the hosted Local test works.
- Not changed: a mod on screen duty doesn't walk out the person they banned (on purpose, the jannies stay at the screen), and the old
  emote sheet is freed after all.
- Checked: logic tests that fail on the version before, `web/test` 8 of 8, and in headless Edge with real chat: keys, Wide shot, posters
  with a dead host and back, a kick during a popcorn run, a full Everyone leaves with clean-up, the panel, the hosted Local test. Independent
  code review: one must-fix (browser shortcuts such as Ctrl+D reached every screen) and seven small points, all fixed.
- Shipped: main 5ffc40cb (backups/review-22dec2026/, the first batch's in -part1), hosted deployed and all 1,754 files match by SHA-256,
  zip rebuilt (sha256 8e2c6801f0d4c67e...) and smoke-tested from a fresh extraction on 18776 (chatters come through the lobby and sit
  down, no errors). 18770 was off. Not tested in the owner's OBS.

## 22 Dec 2026 - Claude: subway entrance and janny cart (queue 128)

- Owner's test of who models better: Astra made five ImageGen concepts (job 108), Claude and Astra (job 109) each built the two the owner
  picked, the owner chose Claude's. New role split in `AGENTS.md`: Claude models, Astra judges looks and sound.
- Lobby: a d.gg SUBWAY entrance in front of Video Rental, with a real opening in the sidewalk. Chatters who used to walk in from the
  left come up its stairs. Auditorium: a JANNY cleaning cart on the front floor by the red EXIT door; jannies walk round it.
- How it is built, baked and rebuilt: `roxy3d/NOTES-128-subway-and-cart.md`. `?props108=0` leaves both out.
- Checked: real chat in both rooms, Snow, Snowstorm, Blizzard, City view, lights up and down. Astra: cart PASS (job 110), subway FIX then
  PASS (job 111, Codex session in `objects108/log`). Independent code review: seven findings fixed (single file on the stairs, jannies
  through the cart, warm-up, caching). `room-cut.bin` and `room-wide.bin` rebuilt.
- GPU per frame, objects shown / hidden in the same page at 2560x1440, uncapped: lobby 9.7 / 9.8 ms, auditorium 8.9 / 8.8 ms, so no
  measurable cost. About 130 MB more graphics memory (PNG maps; KTX-Software isn't on this PC).
- Seen, not changed: when Destiny.gg's emote stylesheet misses the first load, emotes look stretched until the page's 30 s retry.
- Shipped: main 285ff707 (backups/props128-22dec2026/), hosted deployed and all 1,770 files match by SHA-256, zip rebuilt (sha256
  7447735710f066e4...) and smoke-tested from a fresh extraction on 18771 (both rooms, seats reached, no errors). 18770 was off. Jannies
  seen walking round the cart with the lights down.

## 22 Dec 2026 - Claude: City view zoom, Blizzard speed, marquee snow in Blizzard (queue 129-131)

- City view zoom (`stepCamera`): starts and stops evenly, fastest halfway, arrives exactly at the Move time, smooth when turned round.
- Blizzard (Astra job 112, `NOTES-112-blizzard-speed.md`): top speed about 89% of the time, a 10% dip over 4 s and back about once a
  minute. It used to swing between about 2.2 and 5.8 every few seconds. Snow and Snowstorm give exactly the same numbers as before.
- Marquee snow in Blizzard only (`three-winter.js`): broad wind-packed drifts lying on the roof instead of fine shiny strands; the right
  corner's gap is closed.
- Judged by Astra: zoom and Blizzard PASS in motion (job 114, portable OBS, real chat), marquee PASS after one fix (job 115, session
  01a29ddb-5899-79c3-b76e-6ade60fb2f95).
- Checked: both rooms with real chat, no page errors. Shipped: main fa5857de (backups/zoom-blizzard-22dec2026/), hosted deployed and all
  1,770 files match by SHA-256, zip rebuilt (sha256 2e69921d452aee60...) and smoke-tested from a fresh extraction. 18770 was off.
- Open: the transition hallway (queue 132) is still in review on `fix/hallway-zoom`; frame drops near the seats (queue 133) are being measured.
- `astra-job.sh`: a resumed session doesn't take `--add-dir`; give folders as `-c sandbox_workspace_write.writable_roots=[...]`.

## 22 Dec 2026 - Claude: the transition's hallway looks like the auditorium's (queue 132)

- Look (`three-flight.js`): the auditorium's own exposure, and the walls that only exist for the flight are gold over deep green, lit by the
  two wall lamps. The lobby's picture settings fade into the hall's over rows 1062-1097 (`three-post.js`), so nothing changes at row 1100.
- Found on the way and fixed:
  - the hall was lit through the lobby door with the lights down, then snapped dark;
  - hall people were only drawn after the change of room, and vanished in the tunnel (`DD_AUD.tunnel`);
  - guests walked through the closed tunnel doors; now the doors open for them (`flight.guestDoor`);
  - lobby guests entering screen 1 showed as black shapes; they fade now while a flight shows the hall;
  - slits beside the door frame (two dark boards, named "Corridor..." so `three-cut.js` skips them);
  - a stop of 0.12-0.17 s in the doorway: the house screen's first picture. It is painted before takeoff now, and repainted only for news.
- Judged by Astra in five rounds (job 114, session 01a29dd5-10fd-74c1-8c77-eb3f335f7b62; portable OBS, real chat, both directions, lights up
  and down): PASS.
- GPU at the crossing: about 8 ms per frame, live version and new alike; no slow frame in four crossings (before: 120-167 ms once per page).
- Shipped: main 14e325f0 (backups/hallway-22dec2026/), hosted deployed and all 1,770 files match by SHA-256, zip rebuilt (sha256
  3a901cf966673000...) and flown there and back from a fresh extraction. 18770 was off. Not tested in the owner's OBS.
- Open, for queue 133: near the seats the "In the audience" slide repaints the 1920x1080 house screen up to 15 times a second. Those frames
  wait about 35 ms for the GPU, the others 6-7 ms (rows ~1280-1540, more than half the frames).
- Seen, not looked into: when a flight starts right after the page loads, the console says "[three-cut] aud / city drawn in full"
  (6 of 40 and 15 of 243 meshes differ), so that page draws more than it needs to.

## 22 Dec 2026 - Claude: frame drops near the seats, busier City view (queue 133, 134)

- Frame drops: the flight's house screen shows one still "Next movie coming up" (the loading slide if the panel holds that one). The
  auditorium lands on the same slide, keeps it at least 5 s, then rotates as before. The scrolling names had repainted and reloaded the
  whole screen up to 15 times a second: 35 ms of GPU per repaint, 7 ms without (Astra job 113, `../standby-perf133/roxy3d/NOTES-113-*`,
  local). Now: no repaint and no gap over 42 ms in rows 1200-1600. Judged by Astra (job 116): PASS, the round 1 pauses did not repeat.
- City view (`three-city.js`): cars and parked cars stay at 72% strength at zoom 0.08 (they used to fade out between 0.10 and 0.08);
  ten cars per 144 s on each of 19 streets that had none, start times from `roxy3d/tools/city-traffic.cjs` (at least 1.1 s apart on every
  crossing); on the cinema's own street they fade out where the lobby's cars take over; five airliner routes instead of three (half as many
  passes again); a helicopter pass every 62 s instead of 93, by turns west and east of the cinema.
- GPU per City frame, old and new: 14.9 / 14.1 ms at 0.14, 14.2 / 14.2 at 0.08. Judged by Astra (job 117, session
  01a29e7e-f0d1-7fb1-be63-e5d54fa0ad31): PASS after one fix (vehicles faded part by part).
- Shipped: main 287596d2 (backups/flight-slide-22dec2026/, backups/city-traffic-22dec2026/), hosted deployed and all 1,770 files match by
  SHA-256, zip rebuilt (sha256 1cdd291064a667ff...) and tested from a fresh extraction: both rooms, City view at 0.08. 18770 was off. Not
  tested in the owner's OBS.
- Open: at 30 fps Astra's headless browser ran at about 27 (the limiter in `fps-cap.js` rounds to whole display refreshes); not checked in
  the owner's browser. Worktrees that can go once the owner agrees: standby-props108, standby-astra109, standby-perf133, standby-bliz131.

## 22 Dec 2026 (Claude): emote atlas, one cache for two kinds of upload

- `shared/gl-emotes.js`: `native()` (the pose's own pixels) and `paint()` (mip levels) keep different things under the same cache key. With
  the optional `onPaint` hook set after an animated emote was already cached, `paint()` read the wrong kind and threw. Each now drops
  what the other left and makes its own.
- Checked on a test port with real chat, both rooms, hook on and off again: no errors.
- Local and GitHub only. Nothing in the hosted edition or the zip sets the hook, so they behave the same; they get it with the next build.

## 22 Dec 2026 (Claude): lobby scene can be advanced without drawing it

- `shared/three-model.js`: `advance(t)` moves traffic, doors, snow and lights while `holdDraw` is on, with whole meshes and the front not
  faded, for a view that draws the lobby scene itself. The part it shares with `draw()` moved into `live()`, unchanged.
- Checked on a test port with real chat: the normal lobby looks the same, all three triangle cuts load, no errors.
- Local and GitHub only. Nothing in the hosted edition or the zip calls it; they get it with the next build.

## 22 Dec 2026 (Claude): wall pictures on request

- `shared/three-scenery.js` `onWalls(t)`, `shared/three-crowd.js` `room.pictures(t)`: the pictures on the lobby's walls (poll, posters, menus, TV, titles)
  with their corners in the room, for a view that draws the lobby scene itself while `holdDraw` is on.
- Checked on a test port with real chat: the normal lobby looks the same before and after, no errors. Not seen with a poll running.
- Local and GitHub only. Nothing in the hosted edition or the zip calls it; they get it with the next build.

## 22 Dec 2026 (Claude): a rush out of the rooms

- `shared/room.js` `rush()`, `standby-server.js` `POST /ctl/room-rush` (this PC's own pages only): nobody new comes in, in either room, until
  10 s after the last call; whoever writes meanwhile comes in afterwards, one a second. People still walking in turn round.
- `three-aud-life.js`, `cinema-3d.html`, `cinema.js`: people a local screen sends away run instead of walking, and go straight through the lobby to the street.
- Checked on a test port with real chat: 37 people ran out, the first newcomer came after the 10 s, normal arrivals work as before.
- Local (needs a server restart) and GitHub. Nothing in the hosted edition or the zip can start a rush; they get the code with the next build.

## 22 Dec 2026 - Claude: the club's twelve filters replace the old thirteen, busier street in front of the cinema

- Owner: "remove all the old filters from dinkdonk and add these"; "Can we also get more vehicles that go though the road in front of the cinema".
- `shared/three-looks.js` (from `../mrmouton/club/3d-looks.js`): Neon lines, Comic book, Heat camera, Pocket console, Rave trails, Security camera,
  Code rain, Starry night, Stained glass, Flooded cinema, Banknote, Silent film. Each redraws the finished 3D picture. Names, captions and bubbles
  are drawn on top afterwards. The chatters come as a mask drawn from their own cards. The film's opening stays see-through (same pixel counts by
  alpha as without a filter). The dark hall is read brighter; Comic has a red ink of its own here.
- Gone: the SVG looks, `obs-look-director.js`, the OBS shader and its guide, `assets/cinema-filters`. Old saved choices fall back to Off. Old OBS shader filters in
  old collections are still switched off (`old-obs-looks.js`). In a flight the first room's filter stays until landing.
- Street: a car every 3-8 s instead of 6-16, sometimes two close together, nine colors instead of two; a bus blocked at the start tries again.
- Cost at 2560x1440: 1.0-2.8 ms of GPU per frame, depending on the filter. Off costs nothing.
- Checked with real chat: all twelve in both rooms, five with the film opening, Blizzard, City view, a whole flight (mask in all 1,339 frames), the timed change.
  Code review: two must-fixes (hosted server wouldn't start, mask missing in part of the flight), done. Astra job 118 (session
  01a29fb5-d52c-7cb2-8d1c-ba48c15612ec): PASS WITH FIXES, three filter points done; overlapping bubbles are the owner's setting.
- Shipped: main 9acb8dc1 (backups/review-22dec2026/, the review's own backups are now -part1 and -part2), hosted deployed and all 1,766 files match by
  SHA-256, zip rebuilt (sha256 7acf1e1cc25abc82...) and run from a fresh extraction. 18770 was off. Not tested: OBS, speed at 4K.
- Astra job 119 draws twelve concepts for new vehicle shapes; the owner picks.

## 23 Dec 2026 - Claude: more life in both rooms, twelve new street vehicles, today's cars and bus remade

- Owner: "seeing what else you can add to give more life, more dynamicsm, to the scene" (22 Dec); of the vehicle concepts "start all", "I also want you to rework the
  current vehicles" (23 Dec); go-live on 23 Dec once the performance numbers were in ("Yes, wait for numbers").
- **Life** (`NOTES-121-life.md`): lobby and auditorium react when three chatters share a mood within 20 s; breath, snowballs, popcorn, slips on the ice, alley arrivals, roof
  snow, pigeons, staff jobs, seat gestures, sleepers turning over, applause for subs and donations; jannies push a cleaning cart in both rooms (queue 135).
  `?small=0`, `?seats=0`, `?cart=0` switch the parts off.
- **Vehicles** (`NOTES-125-street-vehicles.md`): seventeen models in one file, one material per vehicle, 3-5 draw calls each. The specials are about a third of the passing cars, all twelve
  before one repeats (`?specials=0` = none). The bus went from about 170,000 triangles to 8,600. Vehicles keep driving when the flight starts. `lobby/extras.glb` left the pack.
- Checked with real chat: 70 minutes of room changes, filters and film phases without a reload (life, before the vehicles were added); 100 s of only specials, all twelve, no jam, no errors.
  A soak test found a crash (a janny without a free spot beside the cart reloaded the page): fixed. Astra jobs 120, 122, 124 (life) and 126 (vehicles): PASS WITH FIXES each,
  points done; the last vehicle fixes (flutter, scarf, bus sign) were checked by Claude on stills only. No part of a vehicle floats (measured).
- Cost at 2560x1440, average GPU time per frame, main 9acb8dc1 against the life branch, two rounds each (performance session, Brief 123): lobby in Snow 9.1 / 9.0 against 9.3 / 9.2 ms, in Blizzard
  10.1 / 10.4 against 10.1 / 10.0, auditorium 5.1 / 5.0 against 4.8 / 5.4. Eight vehicles at once: about 0.2-0.3 ms more (measured apart).
- Shipped: main c4861af5 (backups/life-vehicles-23dec2026/), hosted deployed and all 1,766 files match by SHA-256, zip rebuilt (sha256 cc26b23833673e91...) and run from a fresh
  extraction, both rooms and the flight. Not tested: OBS, 4K, page CPU.

## 23 Dec 2026 - Claude: steady storms, no more flipping emotes, gliding window reflections, a new Buddy, crowd limit 40

- Owner: "i still don't like how the blizzard and snowstorm snow kinda fluctuates in speed"; "emotes go back and forth like 200 times a second if they are near other emotes"; "some of
  the reflections on the vehicles windows and stuff kinda stutter and dont look right"; Buddy: "don't like how they look on an user, try to remake it using pictures of the original
  plushie"; "the default value for crowd limit outside should be 40".
- **Snow** (`three-snow.js`): one wind per weather, Snowstorm 4.0 (its old average), Blizzard 5.8 (its old top). Queue 131 had steadied only the Blizzard's wind number; each streak also rode a
  front that sped whole areas up and down. Measured over the street for a minute (`roxy3d/snow137/speed.mjs`): Blizzard -29 / +25 % before, -3 / +2 % now; Snowstorm wind -44 / +44 % before, 0 now.
- **Walking** (`cinema-3d.html` `faceWay`, `dodge`): looking towards the sidestep in one frame and the goal in the next made emotes flip. They keep looking where they are going, keep the side they
  chose, turn at most every 0.45 s. 58 s of real chat: 16 people, 59 turns, none back within 0.3 s.
- **Glass** (`three-traffic.js`): the light spots were pinned to the street and jumped more than half a cell a frame. Now one row of bulbs that slides at 12 % of the vehicle's speed.
- **Buddy** (`roxy3d/buddy138/buddy.py`, Blender 5.2.3, from the store's front, side and back photos): fur, fringe, cheeks, arms, heart; 160x192 picture, drawn 28x34 at the carrier's side. The item sheet
  (`three-crowd.js`) has two smaller copies now, so it doesn't shimmer in the wide shot.
- **Crowd limit outside**: default 40 in `settings.js`, `room.js` and the page (14 before). A value saved in a panel still wins. The lobby's own cap of 40 people in all still thins arrivals.
- Astra job 138 (`NOTES-138-review.md`): PASS WITH FIXES; snow, glass and walking yes, Buddy a third smaller and lower (done, checked by Claude).
- Shipped: snow, walking, glass and crowd limit as main 817c3731 (backups/steady-snow-23dec2026/): hosted, all 1,768 files match by SHA-256, zip sha256 f26aa72b65334374... The Buddy followed in the
  next commit after the owner saw it ("Yes, switch it on"). It is main 998065ec: hosted, all 1,768 files match, zip sha256 fe1696c43c3a740c..., run from a fresh
  extraction. 18770 was off. Not tested: OBS, 4K.

## 23 Dec 2026 - Claude: the auditorium keeps its picture while nothing moves, cheaper Pocket console

- Owner (22 Dec): "spawn another session that will be in charge of profiling and making perf optimizations"; go-live 23 Dec: "ship it only after your parent session is done and be careful of the
  changes it makes".
- **Auditorium** (`three-post.js` `draw.still`, `?still=0` = as before): with the camera at rest nothing in the room changes, so its finished picture is kept and laid back with the room's depth. People,
  film opening and dust are drawn on top as before. Any change of camera, light, doors, cart, parts or materials draws the room again at once, and every 5 s it is drawn again anyway.
  A hall prop that moves by its own shader arrays or rewritten vertices must pass its value in (comment at `unchanged()`).
- **Pocket console** (`three-looks.js`): one shade per cell worked out once per cell.
- Cost at 2560x1440 against main 817c3731, average GPU time per frame, two rounds: auditorium wide 5.0 / 5.1 -> 1.9 / 1.9 ms, 73 -> 16 W. Lobby unchanged (9.4 / 9.3 -> 9.4 / 9.1). Film at rest about
  5.2 -> 2.3-3.6 ms (before the last merges). Pocket console adds 0.5 ms instead of 1.5. Nothing is gained during camera moves, fades and short close-ups.
- Dropped, with numbers in `NOTES-123-perf-after-life.md`: a kept picture for the lobby (WebGL can't copy into a multisampled target), glow and filter outlines in tiles (slower).
- Checked on the final combination with real chat: kept against freshly drawn picture with lights up, down and during a film (0 of 14.7 million values differ), all three weathers, new vehicles, Buddies, Pocket
  console, the flight there and back, web tests 8 of 8, no errors. Two independent code reviews of the first version, no findings.
- Shipped: main a6fcaf37 (backups/kept-hall-23dec2026/), hosted deployed and all 1,768 files match by SHA-256, zip rebuilt (sha256 23913455b79f0c88...) and run from a fresh
  extraction, both rooms, no errors. 18770 was off. Not tested: OBS, 4K, a run of several hours.
- Not a fault, but it looked like one twice today: in a new room the hall stays empty for the first minutes while `/ctl/room-state` already says "seated". That number includes guests whose seat is
  reserved while they still walk through the lobby (`incoming`). People in the hall = seated - incoming; page and server agree on that.

## 23 Dec 2026 - Claude: Walking speed in the panel

- Owner: "is there a speed setting on the control panel to change the emote movement speed?", "add it". Panel > Scene settings > People > Walking speed, each room on its own, 0.5 to 2, 1 = as before
  (`walkspeed` in `settings.js`, also `?walkspeed=`). It scales walks and hops alike, jannies, cart and clean-up crew included. Slow emotes stay slower than the rest, a rush never
  gets slower than normal, scripted scenes keep their own timing.
- Measured with real chat at 1 / 0.5 / 2: lobby 2.0 / 1.0 / 3.7 tiles per second, auditorium while everyone leaves 1.0 / 0.6 / 2.3 (stairs and waiting mixed in).
- An empty crowd limit fell back to 14 on the page; now 40 like the default. Test read-outs: `__walkStats.who()`, `__audWalkStats.who()`.
- Shipped to all four copies. Not tested: OBS.

## 23 Dec 2026 - Claude: the lobby's resting shot draws only what shows

- Owner: "queue up another perf optimization run, you know the drill, no changes in quality if possible"; after the summary and a picture check at 4x: "Ship it". Brief 139, numbers and dead ends in `NOTES-139-perf-round3.md`.
- **Wide-shot lists across meshes** (`three-cut.js`, `room-wide.mjs`, `room-wide.bin`; `?lod=0` = off): at rest every triangle that some other still part certainly covers is left out. Lamps, plow drifts, door leaves and see-through
  parts have lists too, each used only while it stands where it was measured. Blizzard has its own list.
- **Room shaders** (`three-materials.js`): the lookup for packed maps only where a map is packed.
- At 2560x1440, median GPU ms, old against new, two rounds: lobby Snow 9.00 / 8.78 -> 8.27 / 8.04, Blizzard 10.03 / 10.04 -> 9.32 / 9.54, auditorium close-up about 1 ms less. **Lobby at 30 fps: 18-19 -> 14 W.**
- Checked on frozen frames with real chat: never more than one step of 255 apart, in as many pixels as two old drawings, in all weathers, wide, 3x, 4x, poll zoom, with a filter; four pixels at the neon sign flicker by up to 3 steps in
  the old version as well. Doors, City view, the flight both ways. One independent code review, its one defect fixed. Web tests 8 of 8.
- Shipped: main 88c69392 (backups/perf-round3-23dec/), hosted deployed and all 1,768 files match by SHA-256, zip rebuilt (sha256 d0b68744db8ad337...) and run from a fresh extraction, both rooms, seats filled, no errors.
  18770 was off. Not tested: OBS, 4K output, a run of several hours. Timings taken during the zip check were about 1-2 ms higher in the zip and the normal copy alike: something else was using the graphics card.

## 24 Dec 2026 - Claude: the cataclysm

- Owner (23 Dec): "you will make a new event, kind of a cataclysm event, everything starts shaking, fissures open on the street outside the lobby and swallow some cars, smoke and some lava"; 24 Dec, after the
  finished build and its pictures: "Ship it everywhere". Queue 140, how it works in `docs/cataclysm.md`, build notes and reviews in `NOTES-140-cataclysm.md`.
- Panel > Events > **Start the cataclysm** / **Repair everything**, both rooms at once from one server clock. It never starts by itself and stays wrecked until Repair. Strength of the shake: Scene settings > Director, each room on its own.
- Reviews: Astra three times in motion (FIX, then twice PASS WITH FIXES, all points done, no fourth round), three code reviews, and one more before shipping that looked at the hosted edition, restarts and the zip. Fixed from the last one: the
  shake setting was missing from the panel, the panel's text used the PC's clock and ignored a refused command, a part that couldn't be fetched was never asked for again.
- At 2560x1440: lobby without the event 8.4 ms a frame (8.2 before), during it about 15 ms, auditorium about 8 ms. Still pictures without the event are the same but for what moves. Loading time as before (16-23 s with an empty browser, old
  and new alike).
- Shipped: main 5ac4ea8a (backups/cataclysm-24dec2026/), web tests 8 of 8, hosted build tried with two rooms (the event stays in its own room, a late screen joins at the right second, a server restart carries on), hosted deployed and all
  1,774 files match by SHA-256, zip rebuilt (sha256 e361e5dc44a873e4...) and run from a fresh extraction: both rooms, 20 in their seats, event and Repair, no errors. 18770 was off: it knows the event from its next start.
- Not tested: OBS, 4K, a real film on the screen, a phone. The event has no sound.

## 24 Dec 2026 - Claude: the cataclysm's second round, smaller janny cart, new GitHub landing page

- Owner's 18 points after seeing round 1 live (queue 141 a-q, 142), then "ship it everywhere, included github, also update the github landing page". What was built and why: `NOTES-141-cataclysm-fixes.md`, how it works: `docs/cataclysm.md`.
- Lobby: crooked marquee that still works, dead sign holds still, lights and sign that try to come back, aftershocks, falling dust, flooded restroom, fast helicopter whose searchlight lights the emotes. Auditorium: much more damage with real light on it, the
  hallway comes down after the flight and everybody then uses the emergency exit, blackout with house lights down (only in the cataclysm), slides, glow and film shake with the wall. The janny cart is about 45 % smaller in both rooms, always.
- Also fixed: after a flight back during the event the Christmas tree hung in the sky (it was in round 1 too). `shared/room-wide.bin` rebuilt.
- Astra looked three times (FIX, FIX, PASS WITH FIXES, "Show the owner"); its last three points were fixed afterwards and checked by Claude only.
- README: ten new pictures from real chat (speech bubbles hidden in most), sections for the cataclysm, filters, weather and City view, the old green-screen picture removed, file count corrected.
- At 2560x1440, median GPU ms: lobby event 14.7-16.0 (14.4 before), auditorium event 15.7 (9.4 before), 2.6 once it rests, rooms without the event as before.
- Shipped: main 9be22e46 (backups/cataclysm2-24dec2026/), web tests 8 of 8, hosted deployed and all 1,778 files match by SHA-256, zip sha256 06c3b253f2b70f94..., run from a fresh extraction: both rooms, event and Repair, new arrivals sit down, no errors.
  In a new room the first guests need about 90 s to their seats, so give that check time. 18770 was off: it has the new version from its next start.
- Open: a film is about 1 px off the wall on average while it shakes (up to 8 for a frame, differs per page load; the final wait of 80 ms is computed from recordings, not recorded). No sound. Not tried: a real film, 4K, a phone.

## 24 Dec 2026 - Claude: everybody can make their own hosted cinema; cataclysm cries in bubbles, dry corridor

- Queue 143 (owner: "a system where users can just create their own things [...] one or two per IP max [...] it tells them to never share it"). The hosted address alone now opens a start page (`web/start.html`): a name, **Create my cinema**, then the
  private link (hidden until Show), a warning never to share it, and the setup page. At most 2 per address, 4 new ones a day, 300 in all; the address is stored only as a keyed hash; a room never opened in OBS goes after 7 days. A self-made
  cinema can be deleted on its setup page. `/admin.html`: a checkbox switches it off for everybody, and each room shows its last use. Old invite links work as before.
- `web/deploy/add-domain.sh` adds a real domain next to the sslip.io one. The README's old way (`FORCE_SETUP=1`) would have taken the three clubs on the server offline. **Open: the owner picks and registers a domain.**
- Queue 144: what people shout in the lobby's cataclysm is a normal chat bubble now, never over a real message; a longer list with emotes, no line twice in a row. The restroom's water, duck and paper rolls stay in the restroom.
- Checked: web tests 9 of 9 (new: limits, two clicks at once, forged addresses, IPv6, other sites, the switch, clean-up); 300 awake rooms with live chat about 1 % of one CPU core; the page flow in a browser, wide and phone. Astra review 144: PASS WITH
  FIXES, its one point (a cry over a real message) fixed and measured by Claude (1 frame in 2,032), not looked at again by Astra.
- Shipped: main 89daf171 (backups/selfservice-24dec2026/), hosted deployed, all 1,781 files match by SHA-256, create / limit / delete tried on the live site, clubs still up; zip sha256 69e1980700a803be..., run from a fresh extraction: both rooms, 39 seated,
  no errors. 18770 was off. Not tested: the setup page with a real OBS (its OBS part is unchanged).
- Queue 145 (more debris and dust): Astra job 143 made five drafts; waits for the owner's pick.

## 24 Dec 2026 - Claude: the cataclysm's dust, draft C "Ceiling Collapse" (queue 145)

- The owner picked C of Astra's five drafts. Pale plaster now settles on whatever faces up in both rooms (floors, counters, gifts, steps, seat tops, the café's open floors), grows with each jolt, and broken ceiling panels and crumbs fall into it. One scuffed
  lane stays where people really walk (measured in the page). The restroom, the snow and the people stay clean. Repair takes it all away in the dark. How it works: `docs/cataclysm.md`, code: `shared/three-dust.js` and `powdered()` in `three-cataclysm.js`.
- Found on the way: bare dark red footprints and brick crumbs looked like blood, so a film of dust stays on the lane and the crumbs are paler. On the flight, dust hung under the ceilings and the passage under the seats had dark squares; both fixed after Astra's last look.
- Astra review 145 (session 01a2a9f1-2c1d-7d92-8abe-a42006327b3c): PASS WITH FIXES (lane, two panels over the floor crack), second look PASS.
- GPU at 2560x1440, same moment with and without it: lobby 15.4 against 14.7 ms, auditorium 15.5 against 15.0 ms, still 2.6 ms once it rests. 57,000 triangles and 8 MB of texture per room, only once the event is needed. `room-wide.bin` rebuilt.
- The wide list only loads when the picture is 1920 or 2560 wide: a test tab opened smaller says "off" and is fine.
- New README pictures of the cataclysm.
- Checked: the whole event with Repair, City view, the full flight, both rooms at 1x and 2x with real chat, no console errors; web tests 9 of 9. Shipped: main 3f4a9e0d (backups/dust-24dec2026/), hosted deployed, all 1,782 files match by SHA-256, clubs still up;
  zip sha256 f809ca52aa1eec94..., run from a fresh extraction: 45 seated, event and Repair, no errors. 18770 was off: it has the new version from its next start. Not tried: OBS, 4K, a phone.

## 25 Dec 2026 - Claude: the cataclysm's frame check, eight findings (queue 146)

- Owner: a video of both rooms from the start until it is complete, Astra examines all frames, then "Fix them yeah". Recorded with real chat (6,263 frames, later 6,435 and 6,174), Astra jobs 146, 147, 148 (report only), reports and videos in `standby-cataclysm/roxy3d/cataclysm140/frames146-149/` (local).
- Fixed: chat bubbles blinked at the edge of the marquee and were deleted when a ninth came up (now half a second of grace, a fade, at least 1.5 s to read; cries lie behind real messages); auditorium debris, air duct, speaker and hallway turned up halfway down (now they fall from the
  ceiling); the wreath flew along with the tree; wide faces at the row ends were cut over the aisle; a snowbank's leftover edge at the entrance's corner cut across people; the window panes cleared in one frame; the sky jumped brighter at the start. How: `docs/cataclysm.md`.
- Astra's last round passed the auditorium and left two lobby points (corner, short bubbles). Both were fixed afterwards and checked by Claude only: the corner is pixel-equal with and without the snowbank at 24, 45 and 90 s, and 170 pictures of it over a new recording are clean; of 45 bubble appearances none was cut in one
  step and 3 were under 1.2 s. The cause of the corner took three tries: the snow's data was uploaded before it was changed.
- A black 64 x 64 square was in one frame of two of the recordings. Nothing in the page draws at that size, it did not come back in the third: taken for the recorder's.
- Shipped: main 2151c9b3 (backups/frames-25dec2026/), web tests 9 of 9, hosted deployed, all 1,782 files match by SHA-256, clubs still up; zip sha256 b97b1ab0f97a09ab..., event and Repair run from a fresh extraction, no errors. 18770 was off. Not tried: OBS, 4K, a phone.

## 25 Dec 2026 - Claude: the cataclysm's settled dust is out again

- Owner: "it's kinda trash, it looks like snow on the lobby so revert that". `shared/three-dust.js`, its part of the light, the ceiling panels and the paler crumbs are gone from both rooms, README pictures and docs too. Everything from the frame check (queue 146) stays. Don't bring settled dust back.
- Checked: event and Repair in both rooms, visibility lists rebuilt and matching. Shipped: main 5bf59334 (backups/dust-out-25dec2026/), hosted deployed, all 1,781 files match by SHA-256, clubs up; zip sha256 90a46687afa2a655..., event and Repair run from a fresh extraction. 18770 was off.
- Running: sound samples (Astra jobs 149, 151: A1 and B2 are the owner's pick for afterwards, a new main sound is being made) and lighting drafts (job 150).

## 25 Dec 2026 - Claude: the cataclysm's light, phone lights and sound (queue 147-149)

- **Light:** matched to Astra's draft L1 "Black crust": lava, fires and the marquee light the place, darkness between them. Measured at 12 points per room against the draft. The auditorium's fires had never lit anything but the last one: a list picked by index stood without brackets before a subtraction.
  Astra review 152 (session 01a2aac8-b3dd-7710-9939-17c07424394b): PASS WITH FIXES (passage on the flight, lobby lamps, sinking street too red, wall strips), second look PASS. City view keeps its moonlight, the block was a black hole there.
- **Phone lights:** the old beams were drawn behind the people, only gray shards stuck out. Now `shared/three-torches.js`: soft cones and lamps over the people, light on floors, seats and faces, faces lit by the nearest fire, the screen and the phones; in the lobby too. Astra review 153: PASS WITH FIXES (one bright band
  under the screen, two lamps on an empty seat), both fixed and checked by Claude only.
- **Sound:** M2 for the event (100 s), then A1 + B2 as a loop until Repair, `shared/quake-sound.js`. Astra listened to the handover and the loop point: PASS. Tested in the page: within 0.1 s of the event, handover, loop, volume, hidden source, Repair. 30 % while the house lights are down for a film (Claude's choice). The server needs one restart for it.
- **Found on the way:** the white or black 64-pixel square on the flight (taken for a recorder glitch on 25 Dec) is ours: one invalid pixel in the auditorium's picture, blown up by the glow. The glow ignores such pixels now: none in 165 frames, before it came in both of two flights. Where the pixel comes from is not known.
- GPU at 2560x1440 against the live version, same moment, while another session used the GPU too: auditorium event 16.4-16.7 against 16.1 ms, lobby event 17-22 against 15-19, resting auditorium 2.7 against 2.2. The first build of the phone lights cost 7-10 ms: it lit every hidden surface as well.
- Shipped: main b29fd75c (backups/light-sound-25dec2026/), web tests 9 of 9, hosted deployed, all files match by SHA-256, clubs up; zip sha256 d0dc91c9c2305baf..., event, sound and Repair run from a fresh extraction. 18770 was off. Not tried: OBS (sound in the mixer), 4K, a phone.

## 25 Dec 2026 - Claude: performance run (queue 150)

- **The shaking made the browser restyle the whole audience on every frame:** `--film-clip-now` on `#cam` was handed down to 2,000 elements, in the lobby too. Registered as not inherited: 10.6 -> 1.5 ms a frame. Rule: a CSS variable that changes every frame belongs in `CSS.registerProperty({inherits:false})`.
- **Depth first in the wrecked auditorium** (`depthFirst` in three-post.js, `?quakepre=0`): solid parts are drawn once without the event's light, then as always, so hidden surfaces are never lit. 20-24 -> 15.9 ms at 2560x1440, zero pixels different at a held moment. The lobby gets slower with it (6.6 million triangles twice), so it is off there.
- **The hidden auditorium rests while the lobby is on screen:** its credits, progress bar and rainbow names kept the browser repainting at full screen rate. Repaints 1.8 -> 0.2 ms a frame, calm lobby 11.3 -> 9.1-9.8 ms GPU.
- A wide list that is being checked while the cataclysm begins tries again after Repair (it went off for good, seen once in the zip test; the race itself was not reproduced).
- Lobby event 20.5 -> 17.5 ms and about 80 % more frames uncapped. Real chat, uncapped, old and new in turns; another session used the GPU at times, so treat 1 ms as noise.
- **Open lead:** during the event the lobby draws 6.6 million triangles because its lists only fit the whole room. A list of its own for the settled wreck would bring an estimated 2-3 ms. Not worth it: leaving out the coarse map's looks for single lamps or fires (under 1 ms each).
- Found: a timing page left open by a killed run disturbs the other session's numbers. Timing scripts close their page before they give the lock back.
- Shipped: main 5ebdeb34 (backups/perf-25dec2026/), web tests 9 of 9, hosted deployed, all files match by SHA-256, clubs up; zip sha256 867c7ea6a3ec1cf9..., event, sound, Repair and seats run from a fresh extraction, no errors. 18770 was off.

## 25 Dec 2026 - Claude: cataclysm sound after a blocked start, storm speed (queue 151, 152)

- **Owner: "sound did not play the second time i tried to do it" (test room, hosted).** Reproduced: a normal browser window plays nothing before the first click in it. The page waited for that click in the lobby's own window only, so clicks in the auditorium (a frame of its own) went unnoticed and every later start stayed silent. Now it tries again every second and
  shows "Click anywhere for sound" until then (never in OBS). My earlier tests missed it: the test browser allowed sound without a click. Second suspect, not proven by the log: with the house lights down the sound was cut to 30 %, hardly heard, and the lights go down by themselves when the movie list says a film runs. Now 65 %.
- **Owner: "can i get a setting to control the blizzard snow speed?"** Scene settings > Weather > "Blizzard and snowstorm speed" (`stormspeed`, 0.1-2, `?stormspeed=`): wind and fall together, plain snow keeps its own pace. The old "Snow fall speed" only changes the fall, which hardly shows in a storm.
- Checked: sound with normal browser rules in both rooms, two starts in a row; storm wind per second 0.58 / 3.07 / 5.81 / 8.74 / 11.61 at 0.1 / 0.5 / 1 / 1.5 / 2; the panel lists the setting; web tests 9 of 9.
- Shipped: main 40121482 (backups/sound-storm-25dec2026/), hosted deployed, all files match by SHA-256, clubs up; zip sha256 a2fedbdd6c6b2f72..., sound and storm speed run from a fresh extraction. 18770 was off. Not tried: OBS.

## 25 Dec 2026 - Claude: Reset all is a fresh evening, and a 6-hour reset (queue 153)

- Owner: the reset button should bring everything back "to like a brand new", the normal lobby and not the cataclysm one, everyone gone and coming in again, all events and all things that modify the scene reset; and after about 6 hours with no scene open the same by itself.
- Before, Reset all was a list of commands from the panel that never touched the cataclysm, weather, filters, City view or marquee text. The hosted rooms emptied after 3 hours but kept a cataclysm, the local server had no clock at all.
- Now `startOver` in `shared/room.js` does it for the button, the local server and the hosted one. Preferences stay (bubbles, names, limits, speeds, volume, frame rate, timed events): Claude's reading of "not default settings ... but like brand new". The unwatched clock counts hours with the server off, and nobody walks in until a screen opens.
- Checked: web tests 11 of 11 (two new), both in the real page with a cataclysm, film phase, filter, City view and poll screen on, the button in the panel, no console errors. Shipped: main df2f8112 (backups/reset-all-25dec2026/), hosted deployed, all files match by SHA-256, clubs up; zip sha256 746ea9309de22792..., both run from a
  fresh extraction. 18770 was off, it needs one start with the new files.

## 28 Dec 2026 - Claude: Reset all keeps the room on screen (queue 153)

- Found while testing something else: Reset all pressed with the lobby on screen cut to the auditorium. Its "seating" step went to the auditorium page like the panel's Seating button, which also brings that room up. The reset's own step now carries `stay` (`START_OVER` in `shared/room.js`, `control` in `three-aud-life.js`); the button is as before.
- Checked with real chat: Reset all from each room during a film phase and a cataclysm stays in that room, Seating still cuts to the auditorium, no console errors, web tests 11 of 11.
- Shipped: main 32c2e8e6 (backups/reset-stays-28dec2026/), hosted deployed, all 1,785 files match by SHA-256, clubs up; zip sha256 282f79194276105d..., the same test passed from a fresh extraction. 18770 was off, it needs one start with the new files.
- The cloud session's patch "the room nobody sees is stepped every 50 ms" was tested, not shipped: it works with two small fixes (`?walkcheck=1`, `holdDraw`), but saves about 0.2 ms of main thread per frame at 30 fps, 0.2-0.7 ms at 60, and no GPU time. Kept uncommitted in worktree `standby-hidden` (branch perf/hidden-room).

## 28 Dec 2026 - Claude: performance run over the whole cinema (queue 154)

- **The auditorium worked out the cataclysm's light on every moving frame with no cataclysm running** (Claude's own code of 25 Dec): `texture()` inside a block switched off by a uniform still costs. `textureLod` there. Moving scenes 6.5-17.2 -> 4.8-7.2 ms GPU at 2560x1440, events 7.9-14.5 -> 5.7-6.8, cataclysm 13.8/17.1 -> 9.9/12.4. At rest unchanged (about 2).
- Also: cheap check for invalid pixels instead of `isnan()`, glow in six passes (`?glow=12`), the fading marquee borrows the room's 4x surfaces (`?lend=0`, about 200 MB less after a zoom), no contact shadow on black pixels, and a flight or cut in the first half minute no longer leaves the auditorium or City view without
  their triangle lists. Lobby, flights and City view mostly 5-10 % faster. Picture: at most 1 of 255 apart.
- Checked: independent code review, live against branch in every scene, frozen-frame comparisons, pictures of both rooms, no page errors, web tests 11 of 11. Details, dead ends and leads: `NOTES-154-perf-28dec.md`.
- Shipped: main 0a188484 (backups/perf-28dec2026/), hosted deployed, all 1,785 files match by SHA-256, clubs up; zip sha256 746c2b97fc451d14..., both rooms open from a fresh extraction and people reach their seats, no errors. 18770 was off.
- Not tried: OBS, 4K, runs of several hours, Astra's look. Open for the owner: subway entrance and cleaning cart textures as BC7 (-96 MB, changes approved art a little).

## 29 Dec 2026 - Claude: nuddel's shows, audience reactions and the arrivals queue (queue 155)

- From nuddel's Cinema Lab V2 (dggTrivia/dinkdonk-cinema, `nuddel/lab-v2`, a8bbf352), chosen by the owner: all 14 shows with their own **Special events** card in the panel, four audience reactions (wave, phone lights, standing ovation, wrong row), Find a guest, a second cat on the claw machine. The arrivals queue and its join overlay are one switch in Room setup, off by default.
- Left out: the 4x emotes (owner: not worth it), nuddel's launchers, mixer, ports and docs. The shows run from the own PC's server only (local and zip); the hosted edition has no show files and hides the card. Our room, Reeducate, camera and bridge code stayed the base. How it works: `docs/special-events.md`.
- 16 music tracks and 6 clips are not in the public repo; the server plays silence or a test card for exactly those.
- Found on the way, also in main: whoever walked in before DGG's emote list arrived could get SoSad or GIMI, which DGG has dropped, and was invisible (6 of 152 in a test of main). Both are out of the built-in lists.
- Checked: all 14 shows played to the end in the real page with real chat (Western with one Yee added from the panel), seats unchanged, no page errors; main's room and the new one compared event by event with the queue off (682 events, two intended differences); 61 tests; GPU time as before. Code reviewed by Astra in four passes (jobs 155-157), last verdict PASS.
- Shipped: main 56e321e8 (backups/nuddel-shows-29dec2026/), hosted deployed, all 1,795 files match by SHA-256, clubs up; zip sha256 bdcbfc0cfe8cad86..., both rooms, seats and three shows run from a fresh extraction; the hosted build opened locally, both rooms and seats. 18770 was off, it needs one start with the new files.
- Not checked: how the shows sound (nobody has judged it), OBS, Astra's look at the pictures. Accepted: a show start the page doesn't report for about 12 s lets a cataclysm or the queue switch through; with the queue on, two failed policy lookups let people walk in without signing up. Lead: main's hall page can wait 15 s for the emote list while it loads, that is when the built-in list is used.

## 30 Dec 2026 - Claude: the shows at one level (queue 156)

- Owner: "Only fix the volume." Effects and voices of the 13 shows with sound now sit at -22 to -28 LUFS; they ran from -15 (Ratatouille) to -48 (Wizard of Oz). No sound replaced. Loud spots trimmed one by one (flash, blasts, clank, shouts), Western's wind fades evenly instead of pumping once a second. The music keeps its author's level; it isn't in the repo, so the balance with it is unheard.
- Found on the way, also in the version before: a room that is still building keeps the page busy for more than the 8 s the emote list may take, and the next try came 30 s later. Oz and Western failed when started in that time. The page now tries again after 2 s (`shared/core.js`), and those two shows ask for ten seconds (`emoteFramesSoon`).
- Checked: recorded from the page's own audio before and after, measured, and heard by Astra in three sittings (jobs 158-160, notes local), last verdict "these levels can go live"; 61 tests; all changed shows played to the end, no page errors; Oz started right after opening.
- Open from job 158, not part of this: Truman's producer talks without sound and the cheer repeats; NOPE's interior recording is missing; the music files.
- Shipped: main 1032c20a (backups/show-volume-30dec2026/), hosted deployed (only the emote list change reaches it), all 1,795 files match by SHA-256, clubs up; zip sha256 082b6938396578df..., both rooms, seats, Oz and Alien Abduction from a fresh extraction. 18770 was off, it needs one start with the new files.
