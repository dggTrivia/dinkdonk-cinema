# Astra 157 | Nuddel final code review

29 Dec 2026 · `standby-nuddel` · `shows/nuddel-v2` at `d80db79e` · main `b8480631` · changes since `aec10670`

**Hold the default merge.** With the queue off and no special event, both editions can lose a returning guest or make a seated guest disappear. Panel Remove also misses guests during Everyone leaves.

Hall = `shared/three-aud-life.js`, Room = `shared/room.js`, Server = `standby-server.js`, Cinema = `shared/cinema.js`.

## High

**9 partly closed. Reeducate can erase a later visit.** Hall 1666, 4361–4371, 4386–4388, 4415, Room 1083–1097. In a full hall, start the walk toward the victim, Reset all, then readmit that nick before the next 100 ms tick. The old interval cleared the new arrival by name. The server still assigned a seat. Main 3914 retained the arrival. Also reproduced by adding the victim back as Yee during the 12.5-second timer and removing the subject. The new visit was dropped or kicked. Include the displaced seed and release only that visit once. The original late spawn and interrupted timer/walk cases passed.

**10 partly closed. Canceling Everyone leaves can still remove a seated guest.** Hall 1637–1644, 5183–5185, 5417–5419, Room 626–641, 1263. Start, let a seated guest talk, wait for a lead report, then cancel. The report lists “seat B” then “waiting outside” for the same nick. The latter wins, so the room skips seed restoration and the screen replaces the walker. Main Room 514 has the same collision but main Hall 4383 keeps the walker. Match reports by visit. Cancel before that report and the original seat and seed survive. Chat arriving before the control now preserves the walker.

**1 partly closed.** Hall 3630, 4721–4725, 5278, Room 1282–1290. Locked Heist now resets to Seating with auto on in either order. Stop just before reset controls, before the next frame drains a deferred reconnect snapshot, then deliver room clear. The lead wrote `dim` and auto off back. Invalidate deferred state even when idle. A snapshot still in transit arriving between controls and clear also failed on main without a show.

**4 and 5 partly closed.** Server 275–282, 380, 416–426, Room 247. Three unrelated idle reports no longer unlock Run. Without a matching outcome or active report, queue switching and cataclysm still opened at 8,000 ms. Reject expired Runs on delivery.

## Medium and low

**Delayed Remove closed in the hall, new regression during exits.** Hall 5038, 5339–5346, Room 606–618, 645–652. A delayed control spared visit two. But Remove during Everyone leaves silently forgets an exit-list guest and emits nothing for that seed. They remain visible until their turn. Main Hall 4272 removed them immediately. Emit a seeded removal for the exit list. Lobby nickname removal is unchanged (`cinema-3d.html` 8927).

**14 partly closed.** `cinema-3d.html` 9312, Room 714–721, 748–752. Door 1 admitted once. Doors 2 and 3 now requeue instead of admitting. Quake routing still diverts reserved guests and requeue drops their specific seat. Keep their door 1 route.

**15 partly closed.** Cinema 63, 225–246. `?room=0` works again. Policy timeout plus no snapshot still enables local admission after ten seconds, bypassing a managed queue.

**17 partly closed.** Cinema 64–81, 210–215. The pool recovers, but the switch snapshot still uses the previous policy. Switching off mapped AYAYA to FeelsGoodMan before AYAYA returned.

## Closed in replay

- **Reeducate before entry and 6** — Hall 1958–1960, 2813–2820, 5329–5335. Queued Yee became PEPE at C:main:4.5, victim exited, and MovieCritic yielded on retry.
- **2** — Server 223–231, Room 201–230. Both switches emptied rosters despite failed rename. Queue-on restart cleared exits.
- **12** — Server 282, 380 blocks director interval changes during playback.

High confidence in repeated Node replays with controlled clocks and stubbed rendering. Frequency unknown. One test wrote a temporary `room` file. I removed it and repeated the save checks in memory. All 20 selected tests and four syntax checks passed. No servers, browsers, GPU, builds or commits.

STATUS: FIX — Hold the merge.

## Second pass

29 Dec 2026 · `036fa646` against `d80db79e` and main `b8480631`

**Hold the default merge.** With the queue off and no show, I reproduced two seating faults twice each.

**High · 9.** Hall 1562–1585, 1639, 1663, 4383–4399. The old timer and Reset all now spare returning visits. A separate overlap already existed at `d80db79e`. Fill all 135 seats. During the first Reeducate walk, use the panel to bring the displaced guest back as Yee. Removing their old walker frees the destination because its new owner is still walking. After they sit, use Reeducate on another front-row Yee and add another Yee during the timer. The screen assigned 136 walkers to 135 seats. Two shared C:main:4.5 while the server assigned the newcomer B:left:1.6. Main kept the newcomer waiting. Preserve reservations for walkers in transit.

**Medium · 10.** Room 626–637, Hall 5188–5197. Cancellation now retains the seated visit after a duplicate report. But let a front-row Yee speak as PEPE during Everyone leaves, wait for that report, then cancel. The room copies the old seed and seat onto the new avatar. The original screen showed YEE and a fresh screen showed PEPE in the same Yee-only seat. Main also disagreed on appearance but assigned PEPE a regular row in this sequence. Restore the seated guest’s avatar too.

**4 and 5 partly closed.** Server 411–428, Hall 4745, 5433. Run was refused at 7,501 ms. A Run accepted at 7,400 ms still allowed queue switching and cataclysm at 8,001 ms before the next 1,500 ms report.

**15 and 17 partly closed.** Cinema 196–205, 236–263. Normal switches mapped AYAYA correctly. Two policy failures or a closed stream still enabled local arrivals. A successful retry set handoff without applying the blocklist, so the next snapshot still allowed AYAYA.

**Passed** — Exit-list and delayed Remove, 10’s original cancellation, 1’s deferred snapshot after Stop, 14’s reserved quake door 1, early Reeducate, 2’s fresh rooms, 6’s MovieCritic retry and 12’s interval guard.

**No worse than main** — A pre-reset snapshot arriving between controls and clear still restored Pre-show. Lobby Remove still uses nicknames.

All 20 selected tests and nine syntax checks passed. In-memory replays used controlled timing and stubbed rendering.

STATUS: FIX — Hold the default merge.

## Third pass

29 Dec 2026 · `07643ef0` against `036fa646` and main `b8480631`

**Hold the default merge.** Both reported seating faults passed twice. The 136th guest waited, and canceling Everyone leaves preserved the Yee’s seat, seed and avatar on both screens.

**High · Another Reeducate case is worse than main.** Hall 1663, 4406–4412. In a full hall, use panel Remove on the incoming Pepe during the 650 ms between the kick and the victim standing. The victim still holds the seat, so removal leaves it marked taken. The victim then switches to a copy and never frees the original. The server assigned C:main:4.5 to the next non-Yee, who stayed outside through reconnect and six retries. This also failed at `036fa646`. Main seated them. Removing Pepe after stand-up passed. Recheck ownership when detaching the victim.

**Policy · Cinema 56–60, 236–266.** Switches and successful retries now filter AYAYA correctly. Two failed lookups still permit local admission with a managed queue. A failed switch lookup also let AYAYA through. With the queue off, a closed stream now waits up to two seconds for policy before local arrivals resume. Main resumes immediately.

**Start lock · Server 411–428, Hall 5399–5433.** The 7,400 ms replay passed. Delivery after eight seconds was rejected. With no active report, a start accepted at 7,999 ms allowed queue switching and cataclysm at 12,001 ms.

20 selected tests passed. Timing was forced in memory.

STATUS: FIX — Hold the default merge.

## Fourth pass

29 Dec 2026 · `27f90878` against `07643ef0` · queue off, no show

**High fixed.** Hall 1663, 4407–4413. In a full hall, I replayed panel Remove on the incoming Pepe at every millisecond from 0 through 649 after the kick began. On the parent commit, all 650 runs stranded the next non-Yee through reconnect and six retries. With the fix, the seat stayed reserved until the victim stood. The next guest claimed C:main:4.5 on the first retry in all 650 runs.

Remove after stand-up at 650 and 651 ms also passed. Without Remove, Pepe kept the seat through the victim’s exit. Two Reeducates 20 ms apart took distinct seats. Removing one Pepe left the other seat reserved. A repeat on the same guest had no effect. Guest 136 waited until eligible space opened.

No new seating fault found. Replays used the room and hall code in memory with controlled timing and stubbed movement and rendering. Queue policy and start lock remain accepted.

STATUS: PASS — May merge with the queue off.
