# Astra 155 | Nuddel port code review

29 Dec 2026 · `standby-nuddel` · `shows/nuddel-v2` at `b916c699c8f9bf8d6a77d1ecdd3d564c6c4fcbfd`
Compared with `main` at `b8480631324a77b8186d5a9625958e73ac509488`.

**FIX before merging.** The default queue-off path still changes behavior from main. A guest who chats during Everyone leaves can vanish in either edition. The highest-risk problems involve Reset all, reusing saved room state, and disagreement between the server and the screen about who owns a seat.

Line numbers refer to the reviewed branch unless marked main. “Reproduced” means an isolated Node check with in-memory state and the relevant production functions. Timing tests forced a specific ordering. They do not measure how often it happens on stream.

## High severity

### 1. Reset all can stop the show and leave the auditorium in Pre-show

**High confidence, reproduced.** `standby-server.js:314–321,332–338,432–440`, `shared/room.js:288–293,1276–1285,1557–1561`, `shared/three-aud-life.js:4727–4730,5062–5085,5257–5285,5305–5315`.

During a locked show such as Heist in Pre-show, deliver the reset's control messages before the room stream's clear. The two connections have no shared delivery order. The cast lock discards settings, house, phase, wide and phaseAuto. Clear stops the show and empties the hall, but resetHall never restores phase or auto. The room show handler also omits those fields. In the check, the screen stayed at `dim` with auto off and applied zero settings messages while the server said `seating`. The next lead report can write the wrong phase back. With a shared server but a disconnected room stream, even the stop depends on receiving clear.

**Expected** — One reset should stop playback or preparation and restore the full advertised state regardless of stream order. Deliver an explicit reset to the control stream that bypasses the lock and applies the complete reset together.

### 2. Turning the queue off restores the room it was supposed to empty

**High confidence, reproduced.** `standby-server.js:209–229`, `shared/room.js:194–227,791–795,1197–1205,1537–1540`, `control.html:1764–1767,1789–1794`, `docs/special-events.md:44–47`.

With guests in both rooms, set admission to !cinema only and turn the queue off. Close saves the current rosters, then the replacement reads the same file. Only the queue-on load skips rosters. The in-memory round trip retained one lobby guest, one assigned seat, `joinCommand=true` and a null tag. The panel still says !cinema while the room accepts everyone. Someone walking with a queue hold no longer has a queue handoff or a matching ordinary hall hold. In the other direction, loading during Everyone leaves also keeps the old exit list and houseOut flag, blocking admission even with an empty hall.

**Expected** — Both switch directions should clear visits, holds and exit state. Keep ordinary server restarts distinct from mode changes and display only an admission rule the new mode enforces.

### 3. A closed room can overwrite the new room's save

**High confidence, reproduced with controlled timers.** `shared/room.js:162–165,178–192,554–566,1085–1089,1550`, `standby-server.js:223–229`.

Reeducate a front-row Yee with another Yee waiting, then switch the queue on within 25 seconds. Close clears the intervals but leaves the delayed seatQueue callback alive. It seats the waiting guest in the retired room and schedules a save to the shared filename. The check went from zero saved guests to two while the new room still had zero. A subsequent off-mode load can revive the old roster. A failed save also leaves a retry capable of writing after close.

**Expected** — Once the replacement takes ownership, the previous room must never mutate that file. Cancel pending callbacks and guard against saves from a closed room.

### 4. A running show can lose its protection before its first report

**High confidence in the gap, timing-dependent impact.** `standby-server.js:271–281,375–381,414–425`, `shared/three-aud-life.js:5248–5251,5396–5399,5425–5431`, `shared/room.js:243–246,1352–1354`.

Run immediately after a state post. The server's provisional lock lasts exactly one reporting interval. The guard returned true at 1,499 ms and false at 1,500 ms without an active report. Network delay or a pending post can push the next report past that boundary. Another panel can then start the cataclysm, which stops the show, or send a second Run to another screen. The same renderer has its own busy guard. A matching Stop also clears the provisional lock on dispatch before the renderer confirms teardown.

**Expected** — Hold the room through a matching start, failure or stop acknowledgment, with a timeout that allows for late or skipped reports. Keep the cataclysm out through a Stop fade.

### 5. The queue switch can replace the room under a live cast

**High confidence, code trace.** `control.html:906–910,1789–1794`, `standby-server.js:223–229,280,405–408`, `shared/three-aud-life.js:5233–5241,5258–5282,5920`.

Turn the queue on during a show. The switch is a setting and passes both command guards. It destroys the room, disconnects subscribers and sends a fresh roster on reconnect. A tunnel actor missing from the new roster stops that show. Other shows can keep playing with the old cast while the server has already forgotten them and can accept new signups. The switch is also available during preparation, before the cast locks.

**Expected** — Refuse the switch on the server while a Run owns the room and explain why in the panel, or finish a coordinated Stop before replacing the room.

### 6. MovieCritic can occupy a real guest's assigned seat indefinitely

**High confidence, reproduced the blocked spawn.** `shared/three-aud-life.js:1570–1589,2835–2843,3631–3649,4834–4852,4876–4885,5186–5190`, `shared/room.js:507–512`.

Auto-cast MovieCritic into a free seat. The extra is local, so the server can assign the same seat to a real guest or reserve it for someone crossing the lobby. Spawn explicitly spares the critic and snapshots keep him. In a full test hall, spawn returned false for the assigned guest. With space they can sit elsewhere, but their return depends on the critic leaving. The local ten-minute trim can eventually drop the blocked arrival even though the server still counts them as seated.

**Expected** — Keep the character after the show as requested, while making the seat visible to the allocator or relocating the extra when a real assignment arrives. Never expire an assigned visit as an unseated waiter.

### 7. Sorting changes the seat only on the show screen

**High confidence in the callback, reproduced the snapshot mismatch.** `control.html:694,1385–1388`, `shared/three-aud-life.js:2815–2842,4913–4922,5194–5199`, `shared/room.js:507–512`.

With Keep house emotes enabled, the result callback changes the emote and moves the actor to the first locally untaken seat of the right row type. It ignores server reservations and incoming guests. No room command moves the assignment. The old seat remains recorded in roomSeat, so even a same-visit snapshot of that old assignment returns early. In the check the server still named seat 1, the walker occupied seat 2 and no correction was pending. A second guest can be assigned seat 2.

**Expected** — Commit a persistent seat change through the room with the visit seed and an available destination, then broadcast it. A local costume change should leave the assigned seat intact.


### 8. A late exit can evict a newer visit with the queue off

**High confidence, reproduced at the room command boundary.** `shared/three-aud-life.js:3343–3344,3643,4934,5005,5092–5097,5341–5348`, `shared/room.js:642–651,1021–1025`.

After the same nick returns, an old screen can finish a kick or a show departure for the previous visit. The screen sends the seed, but only a queue-enabled room checks it. With the queue off, a kick for seed 11 removed seed 12. The outgoing removal then carries the new seed, so even screens checking the visit obey it. This leaves an existing nickname-only hazard in both editions and exposes new departure paths to it.

**Expected** — Reject a supplied stale seed in every mode. Keep deliberate panel removals separate from a screen reporting the end of one visit.

### 9. Interrupted reeducation can leave the displaced guest in a reassigned seat

**High confidence, code trace.** `shared/room.js:1077–1092`, `shared/three-aud-life.js:1652–1671,4140,4357–4365,4432–4445,4463–4468`.

In a full hall the room removes a victim without a remove event and immediately gives their seat to the subject. Remove the subject from the panel during the 12.5-second animation. The active plan lives in the timer closure, outside the pending plans removeWalker releases. The callback skips the move because the subject is gone. During the subsequent walk, removal can also give the victim their seat back locally. The room has already dropped the victim and can assign that seat again.

**Expected** — Track the displacement through all stages. On interruption, complete the original victim's departure once or restore the assignment on the server as well.

## Medium severity

### 10. Everyone leaves silently removes a guest who chats before their turn

**High confidence, reproduced with the queue off.** `shared/room.js:609–616,697–705,865–867,884–893`, `shared/three-aud-life.js:1635–1642,3147–3159,5184–5191`. Compare `main` at `shared/three-aud-life.js:1580–1586`.

The room moves seated guests to its exit list. A qualifying message creates a new visit while the previous one is still seated. The new replacement check runs before the houseOut branch and deletes the seated walker. The check ended with zero walkers, one waiting arrival and a freed seat. A reconnect can take the same path through snapshot reconciliation. Both editions use this logic, even with no show running.

**Expected** — Preserve the previous visit until it walks out in order. Queue the return separately, as on main.

### 11. Kiss Cam throws when MovieCritic appears in a pair

**High confidence, reproduced.** `shared/three-aud-life.js:2029–2036,2059–2079,2083–2096,4838–4850`.

Leave the extra from The First Kernel beside an awake guest. The pair list uses the visible name MovieCritic. The cast builder looks up `moviecritic`, but the extra is stored as `#moviecritic`. Random Run with these two neighbors threw `Cannot read properties of undefined (reading 'seat')`. Even a manually selected pair elsewhere can fail if the search picks the critic as a background participant.

**Expected** — Carry the actual walker key through selection or exclude extras. Revalidate each pair before reading seats.

### 12. Controls can report success while the show screen drops the change

**High confidence, code trace and lock check.** `control.html:953–955,1780,1810–1816`, `standby-server.js:280,405–412`, `shared/room.js:1238–1241,1276–1285`, `shared/three-aud-life.js:4714–4721,4728–4730,4809–4813,5284`.

Change frame rate or house lights during a cast lock, then Stop normally. The server accepts settings and guards a command called lights while the panel sends house. Other screens can act on the change. The locked screen discards the control, and replay of deferred room events does not replay controls. A saved setting can disagree with the screen until another update or reconnect.

**Expected** — Reject conflicting controls with a visible reason, or reapply the latest accepted values on release. Use the actual house command in the guard.

### 13. Most shows can start while the OBS source is hidden

**High confidence in the missing check, no OBS run.** `docs/special-events.md:7–9`, `cinema-3d.html:686–690`, `control.html:1360–1368,1410,1422–1448,2265–2274`, `shared/three-aud-life.js:2106–2110,5408–5413`, `shared/double-exposure.js:38–42`.

Leave the auditorium selected in Seating and hide the source, or hide it during preparation. Room selection can remain aud. The panel and common start check accept that state even though onAir reports the source hidden. The Long Way Back adds its own check. For example, the agent show can consume its opening off air.

**Expected** — Check visibility and source activity at Run and again before taking the camera. Keep idle preparation independent.

### 14. Queue guests can enter the wrong theater

**High confidence, code trace.** `shared/room.js:45–52,709–739,862–881`, `cinema-3d.html:2323–2333,2592–2596,2648,8985–8989`.

Ordinary hall holds send guests through screen 1. A queue admission reserves an auditorium seat but keeps a random or remembered room index. The lobby routes it modulo three and reports the door crossed. The leader and seed checks pass even for doors 2 and 3, so the same guest can enter another theater and then appear in our auditorium.

**Expected** — Bind auditorium reservations to door 1 before routing. Handle an unexpected crossing without losing or duplicating the visit.

### 15. A slow initial room connection can bypass closed admissions locally

**Medium confidence, depends on chat arriving before the first snapshot.** `shared/cinema.js:166–170,199–202,212–233,250–254`.

Open a new screen while the queue is paused. Before its first snapshot, handoff defaults to false. A ten-second delay or a closed event stream enables local walk-ins if chat still works. These guests can appear without signup, release or a seat reservation and disappear on reconciliation. A screen that already learned handoff is on has a guard against this fallback.

**Expected** — Establish whether admission is managed before enabling local walk-ins on a new screen. Preserve the ordinary fallback for a confirmed queue-off room.

## Low severity

### 16. The lobby never receives usable avatar previews

**High confidence, reproduced the filter rejection.** `cinema-3d.html:604,1951–1965,9092`, `standby-server.js:439`, `shared/room.js:354–356,1465–1472`, `shared/cinema.js:173–175,203`.

The advertised capability `avatarpreload` has 13 letters. The server admits at most 12, so neither initial nor periodic previews reach this screen. Even if the token gets through, the client converts the guest objects to strings and the lobby reads emote and alt from those strings. The resulting preload list is empty.

**Expected** — Agree on a valid capability and pass one consistent payload through to the loader. The impact is limited to warmup.

### 17. Avatar filtering does not follow a queue change, and the hosted lookup misses

**High confidence in routing and caching, visible effect depends on the emote.** `shared/cinema.js:54–69,199–203`, `standby-server.js:227–229,562–564`, `shared/room.js:129`, `web/build.js:48–50,65`, `web/server.js:722,835–845,875–882`.

Open screens reuse the policy fetched at page load while the server switches between the fixed queue blocklist and ordinary filtering. A fresh screen can choose a different body from an existing screen. In the hosted edition both rooms request /dgg/avatar-policy.json, which has no route or matching static file. The failed lookup falls back to local detection.

**Expected** — Refresh and replace mode-specific exclusions on a handoff change. Skip the local-only request on hosted screens.

### 18. An open panel can show the wrong automatic departure control

**High confidence, code trace.** `control.html:1542–1545,1739,1789–1794,2114–2122,2152–2164,2183–2185`, `shared/three-aud-life.js:3636`.

Keep Auditorium selected and change the queue from another panel. The queue display updates, but the settings rows are built only on a page change. The leave control can remain visible when the room ignores it, or stay missing after the queue turns off.

**Expected** — Rebuild the affected row when the queue state changes, including on the first room response.

### 19. A timed event can appear ready during the cataclysm

**Medium confidence, depends on the other readiness checks passing.** `shared/three-aud-life.js:2105,3628,6217,6289–6293,6350–6363`, `concepts/cinema-mods/preshow/house-events.js:195–196,286–290`.

During the first 96 seconds, eventWhy knows the cataclysm is running. The ready check omits it, and the desk consults the reason only when ready fails. With an otherwise eligible camera, phase and cast, a timed event can start and immediately be interrupted by the quake loop.

**Expected** — Use the same shaking check for eligibility, the displayed reason and the actual start.

## What checked out

- **Ordinary admission and movement.** The queue defaults to off and the hosted schema omits the switch (`shared/settings.js:152–156,222`). The ordinary lobby hold, door 1 route, Yee front-row eligibility and waiting-seat allocation remain in place. I traced spawn, message delivery, removal, staff duty, seat moves, reeducation, snapshots, room changes and hall reset. The movement and roster tests passed for the cases they cover. In queue mode the handoff checks the lead screen and visit seed, and repeating a completed transfer for the same seat holder does not add a second guest.
- **Shows and reactions.** A currently reported active show blocks competing starts and the cataclysm. An existing cataclysm blocks preparation and Run. Clear calls Stop before hall cleanup. The selected lifecycle cases passed for targeted Stop, cancellation, late completion, cast checks, disposal and media preparation. Reaction selection filters for awake, seated guests. The timed-event eligibility probes can explain ordinary blockers without starting a performance.
- **Hosted edition and OBS.** The hosted page gates the show runner and hides the local show desk. The shared release list includes the perch, cat and cast helpers. The hosted server forwards audience controls and handles the sleepers query (`web/server.js:620,635–679`, `control.html:1419–1422,1456–1474`). The OBS bridge and web shim are unchanged against main. I found no new bridge command targeting OBS audio in the reviewed integration.
- **Zip and hosted file lists.** All 203 explicit source paths checked in the release lists existed, including 197 tracked files and six directory roots. The 22 local-only media entries were absent from tracked files and direct copies. I checked the tree exclusions and local server's silence and test-card routes in `package/cinema-release.js`, `package/build.js:75–80`, `web/build.js:48–65` and `standby-server.js:599–615`. This checks packaging references only.
- **Read-only checks.** All 33 selected tests passed under Node 26.7.0. That includes 16 across audience-movement, audience-roster and score-fade, six selected room-v2 and queue-movement cases, and 11 selected event-lifecycle cases. Syntax passed for 33 changed JavaScript files outside the excluded show directory and eight inline scripts across both pages. The panel check found no duplicate IDs or missing literal ID lookups. The scoped runtime diff passed the whitespace check.

## Coverage limits

This was a source comparison and isolated in-memory testing. I did not launch servers, browsers, OBS or GPU work, connect to live chat, build a zip, deploy, inspect art or review show internals under `special-events/`. I skipped tests that needed excluded modules, fixture writes or simulated chat traffic. Runtime appearance, audio, network timing and end-to-end behavior of an installed build remain unverified. Only this report was written.

STATUS: FIX — Hold the merge for the high-severity findings.
