# Performance night 27-28 Dec 2026 (queue 154) · branch perf/overnight-28dec, not live

Setup: RTX 3050 laptop, headless Edge at 2560x1440, uncapped unless noted, real chat and the saved crowd of 23 Dec (135 seated, about 45 in the lobby).
Old and new in turns inside one page, one GPU lock per run. Scripts: `cache/night/` (local). Not tested: OBS, 4K, hours-long runs.

**The laptop's processor was held at 15 W until about 00:37** (its firmware does that whenever the lid is shut; the M16 session lifted it). Every timing below is from after that.

## Built

**1. The auditorium worked out the cataclysm's light on every frame, cataclysm or not** (live since 25 Dec). Its shader looked into the 3D map of the debris with
`texture()`. A look that picks its own mip level needs its neighbours, so the compiler can't jump over the block it stands in: `if(quake>0.)` skipped nothing.
`textureLod(quakeVol,q,0.)` gives the same value (the map has one level). Rule: **inside a block that is switched off by a uniform use `textureLod` or `texelFetch`, never `texture()`.**

| Auditorium, moving frame | Live | Now |
|---|---:|---:|
| No event | 9.5 ms | 4.2-5.1 ms |
| Shaking / collapse / wreck | 12.4 / 16.2 / 16.3 | 10.1 / 11.7 / 11.6 |

At rest the kept picture hid it. Every zoom, fade, film push and flight paid. Held frames, old against new: 8 to 23 of 14.7 million values differ.

**2. `isnan()` and `isinf()` are dear** (also mine, 25 Dec, against invalid pixels): .25 ms in the auditorium's final picture, and they doubled the cost of every glow pass. A comparison is false
for what is no number: `s>-1.&&s<6.e4?c:vec3(0.)`. Checked on this card with NaN, +/- infinity and inf-inf.

**3. The glow in six passes instead of twelve** (`?glow=12`). Two blurs along one axis with tap spacings 1 and 2 are one blur of 13 taps. Along the picture's edge the second one used to look at
the blurred edge again, so a thin strip is worked out nested. At most one step of 255 apart, anywhere. Lobby 7.49 -> 7.24 ms, auditorium 4.53 -> 4.34, and one full-size surface less (28 MB).

**4. 170 MB of graphics memory** (`?lend=0`): the fading street marquee had 4x surfaces of its own, from the first zoom on for good. It now borrows the room's, which are free by then. Same pixels. Own ones
during the cataclysm (another depth format).

**5. A flight in the first half minute left the auditorium and City view without their triangle lists until the next reload** (`[three-cut] ... drawn in full`). The check now waits for the flight as it does for the
cataclysm. Reproduced before, gone after.

**6. Small:** the walking routes keep the checked floor per list of obstacles (about 1 % of the lobby's CPU). `matchMedia().matches` is asked once, not per frame: it forces pending style work. (No measurable gain: the work moves.)

`shared/room-wide.bin` is rebuilt for the changed shader.

## Tried and dropped (don't repeat)

- Objects grouped by shader (109 -> 43 program switches): 4.10 -> 4.30 ms.
- `textureLod` for the room's own maps, and shading the auditorium once instead of twice at full light: lobby 0, auditorium .08 ms.
- The cataclysm's steps of the final picture in a shader of their own: 0.
- One filtered look for two texels in the wide blurs: only right where the texels lie side by side.
- The resting lobby kept sample by sample (four masked passes into the 4x surfaces): not built. Laying back 350 MB a frame costs more than the 1.5-2 ms it could save.
- Doubled corners in the models: only 22 of 259 MB.
- Emote sheets that grow on demand: 40 MB at most.

## Leads for the owner

- The subway entrance and the cleaning cart keep eight maps uncompressed: 128 MB, 32 as BC7 like the rest. Needs the encoder (KTX-Software, not on the PC any more) and changes approved art a little.

## Second part, 28 Dec 2026, 08:20-09:15

**7. No contact shadow where the auditorium's picture is black** (half of it): final picture .92 -> .80 ms. 21 of 14.7 million values differ, by 1.
**Independent code review:** nothing blocking. Fixed: the lobby's and City view's lists now also wait while the fir is still turned (a cut to the auditorium in the middle of an early flight; tested: City view's list
comes when the lobby is back); lent surfaces are let go together with the room; browsers without those surfaces keep their own. Left: at an odd window width or height the six-pass glow may differ a little more than 1 of 255.
The 6,153 differing values after Repair were TV windows and car doors moving between two draws: with the clock frozen, lent against own differs no more than own against own (max 1). The cheap check for
invalid pixels also holds in a shader without isnan().

Live against branch, GPU ms per frame, each once, one after the other (`cache/night/pairs.sh`, `cmp.py`), no errors on either:

| Scene | Live | Branch |
|---|---:|---:|
| Auditorium: zoom, lights, film, outro | 6.5-17.2 | 4.8-7.2 |
| Auditorium events | 7.9-14.5 | 5.7-6.8 |
| Auditorium at rest, with or without filters | 1.6-2.3 | 1.6-2.2 |
| Cataclysm in the auditorium, shaking / wreck | 13.8 / 17.1 | 9.9 / 12.4 |
| Cataclysm in the lobby | 15.2-19.4 | 14.1-15.9 |
| Flight there / back | 9.1 / 9.7 | 8.3 / 8.8 |
| City view: snow / snowstorm / blizzard | 8.1 / 8.2 / 9.2 | 7.6 / 7.7 / 8.7 |
| Lobby, weather (wide) | 9.3-11.0 | 8.1-10.6 |

Two runs to repeat: lobby filter 6 (p99 152 ms on the branch, 10 live; median the same) and the mirrorball (p99 29 against 19, median lower).

## Last checks, 28 Dec 2026, 22:20-22:40 (all done; shipped the same evening, main 0a188484)

- **Lobby filter 6** (live, branch, branch, live; three times in each run): p99 9.6-12.6 ms live, 11.2-14.6 on the branch, median 8.5-9.4 / 8.5-8.9. The 152 ms did not come back.
- **Mirrorball** in a settled lobby (live, branch, branch, live): median at the start 9.5-9.7 / 9.6-9.9, after it 8.6-9.4 / 8.7-10.5, p99 26-30 / 19-31. No clear difference. One stall of 300 ms on the branch was a new
  4096 emote sheet being set up (`gl-emotes.js`, not changed here). Right after loading, both versions stall while shaders finish.
- **`room-wide.bin`** fits the changed code: lists and wide masks of both rooms `ready`, no warning.
- **Pictures** of the lobby (wide, close, City view) and the auditorium (wide, close, lights down), live next to branch: same light, colors and geometry by eye. No page errors in any run.

Not tried: OBS, 4K, runs of several hours, Astra's look.
Tools and data stay in `cache/night/` (local); `up.sh` starts relay 18777, server 18778 and the old-version proxy 18775.
Seen: after a zoom the lobby takes 12-20 s to reach its short triangle list (the camera's spring creeps under .05 px), about 1 ms a frame until then.
Heat with the lid shut: graphics card up to 86 C at 75 W.
