# Astra 156 | Nuddel fix check

29 Dec 2026 · `standby-nuddel` · `shows/nuddel-v2` at `aec10670` · fixes `30f9ee0e` since `b916c699` · main `b8480631`

**Hold the merge.** Eight findings are fixed and eleven are partly fixed. The first three failures occur with the queue off and no show running. Both editions share that code.

**Hall** means `shared/three-aud-life.js`, **Room** means `shared/room.js`, **Server** means `standby-server.js` and **Cinema** means `shared/cinema.js`. High confidence in the reproduced outcomes. Forced timing does not measure frequency.

## High severity

**9 · Partly fixed. Reeducate can still strand a guest.** Room 1078–1094, Hall 1664–1674, 4362–4383, 4438–4476. Removing the subject during the timer or walk now releases an already seated victim. But if the victim spawns during those 12.5 seconds, the stored walker reference stays undefined. Even without interruption, the server gave the subject C:main:4.5 while the screen kept them in B:left:0.8 and left the victim seated. Main 3897 looked up the victim at move time. Track the displaced visit by seed through arrival and departure.

**Missed in 155 · Reeducate before entry.** `control.html` 2417–2421, Hall 4432–4434, 5337–5345, Room 1083–1094. Reproduced with a front-row Yee still waiting to spawn. The panel permits the command. The server drops the victim and moves the Yee, but the screen ignores the plan and spawns the original assignment. Update queued arrivals and resolve the victim even without a subject walker.

**Missed in 155 · A delayed panel Remove deletes the return.** Server 402–413, `web/server.js` 653–665, Hall 1685–1689, 5051, 5348–5355. Deliver the seeded room removal, readmit the nick, then deliver the duplicate nickname-only control. Visit 2 vanished locally while still assigned. This also exists on main (Hall 4272). Use only the room removal on connected screens.

**1 · Partly fixed. Reset can still restore Pre-show.** Server 315–323, Hall 4738–4741, 5176–5178, 5279–5292, 5312–5321. Both ordinary stream orders restored Seating and auto. Reconnect during locked Heist, then deliver reset controls before room clear. The deferred snapshot replayed after Stop. The next lead report wrote `dim` and auto off back to the server. Discard pre-reset snapshots before unlocking.

**4 and 5 · Both partly fixed.** Server 275–281, 379, 415–425, Room 247. Run now survives 1,500 ms and Stop dispatch. Reported preparation and playback block queue changes. Three unrelated idle reports from the target before delayed Run delivery released protection at 4,500 ms. Both queue and cataclysm guards then opened. With no reports the guard expires at eight seconds. Require a matching outcome before releasing on reports.

**6 · Partly fixed.** Hall 1572–1584, 2843–2846, 4373–4383, 1965–1967. A full-hall spawn now displaces MovieCritic. Reeducate bypasses both checks. With his seat the only available destination on the server, the guest stayed pending through repeated retries. Apply the same priority to every seat transfer.

**2 · Partly fixed.** Server 223–230, Room 185–193, 212–222, 1553–1562. Both normal switches emptied the room. Forcing the final rename to fail restored one guest and `joinCommand=true` on switch-off. A queue-on restart during Everyone leaves also restored the exit list and blocked admission. Initialize a clean roster independently of saving.

## Medium severity

**10 · Partly fixed.** Hall 1637–1644, 5193–5216, Room 633–641, 1259–1261. Chat and reconnect now preserve the seated guest during Everyone leaves. Cancel early with the same seat reassigned. The snapshot removed the walker before spawn could adopt the seed at Hall 1559. Chat beating the houseOut control also erased the guest. Reconcile both visits in room order.

**12 · Partly fixed.** Server 281, Room 994, Hall 4740–4741, 4824, 5044. Settings applied and house commands were blocked. Changing the director interval during lock left 300 seconds on the server and 150 on screen after Stop. Reject or replay `every`.

**14 · Partly fixed.** Room 711–718, 874, `cinema-3d.html` 9312, 9463–9467. Normal reservations use door 1. Quake routing selected door 3 and handoff accepted it. Preserve reserved routes and validate crossings.

**15 · Partly fixed.** Cinema 56–63, 175–179, 223–244, 263. A timeout plus a missing snapshot enabled local admission after ten seconds. Conversely, a successful queue policy now silences `?room=0` walk-ins even though that page never subscribes. Limit handoff to participating pages and distinguish unknown from confirmed off.

## Low severity

**17 · Partly fixed.** Cinema 64–79, 208–212. Hosted lookup is gone. Switching on then off restored AYAYA eligibility but left it out of the default pool. Rebuild from the original names before mapping the snapshot.

## Fixed findings

- **3** Room 163–167, 193, 1552–1553. Delayed seating and save retry produced zero late writes.
- **7** Hall 4924–4930. Sorting preserved the assigned seat through reconnect.
- **8** Room 1024–1028. Stale kicks failed and current kicks succeeded.
- **11** Hall 2062–2081. Random Kiss Cam excluded the extra without throwing.
- **13** Hall 2109–2111, 4756, `shared/double-exposure.js` 38–56. Hidden sources failed readiness. Begin rechecks it.
- **16** Server 441, Room 355, Cinema 214, `cinema-3d.html` 9092. Preload passed and delivered names.
- **18** `control.html` 1543, 2123, 2187. Both switch directions invalidated the settings rows.
- **19** Hall 6297, 6359. Vendor readiness failed at 50 seconds and passed at 96.

All 43 Node tests passed. The test filter included extra show imports, synthetic chat fixtures and a self-cleaning temporary save. I checked syntax for 33 scripts and eight inline blocks and found all 203 release paths. No servers, browsers, GPU, OBS, builds or commits.

STATUS: FIX — Hold the merge.
