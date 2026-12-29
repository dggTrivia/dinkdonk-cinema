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
