# Performance workflow

The aim is a cheaper scene, with no frame-rate collapse (black blocks, vanishing emotes, no recovery after zooms). Any method is
open, a new renderer included, if the measured gain is there. A full rewrite is the owner's call.

## Rules

- **Measure the finished version, not drafts** (16 Dec 2026). While something is being built, do look checks only.
- **Uncapped only, in short separate tests** (17 Dec 2026). One room or moment per test, 2-3 minutes, `?fps=0`, and
  report it before starting the next. No capped runs, no long series, and no re-measuring the live page unless the
  owner asks. Without `?fps=0` you measure the page's own 30 fps cap (`shared/fps-cap.js`).
- **Judge by GPU time per frame, not fps** (17 Dec 2026). Use `roxy3d/three/p82/tour.mjs` and report the GPU ms per frame,
  the GPU clock, power and limit reason, and the share of the GPU at 30 and 60 fps (GPU ms × fps ÷ 1000). At full
  power the RTX 3050 laptop GPU reaches its 75 W limit at about 1,600 MHz.
- p99 and worst frames under 33.3 ms mean no drops at 30 fps, and under 16.7 ms none at 60.
- **Take every measured gain that keeps the look** (14 Dec 2026), in both rooms, even when 30 and 60 fps are already clean.
- **Never lower the look or the resolution.** Compare before and after at wide and close framing, and during light
  changes.
- More RAM or VRAM for less stutter is fine. Write down how much.
- Real chat, muted browser, nothing else on the GPU.
- Look at the browser's own work too, not only the scripts (trace `UpdateLayoutTree`, `Paint`, 25 Dec 2026): a CSS variable that changes
  every frame is handed down to every element below it unless it is registered with `inherits: false`.
- **Shaders** (28 Dec 2026): inside a block a uniform switches off, read textures with `textureLod` or `texelFetch`, never
  `texture()`: that one is worked out even when the block is off. `isnan()` and `isinf()` make the whole shader dearer; a
  comparison does the same job (`s>-1.&&s<6.e4?c:vec3(0.)`).

## Steps

1. **Profile first.** One short scripted tour per room (2-3 minutes, every feature, the lobby poll zoom in and out
   included) under a trace. Rank what costs the most CPU, GPU and memory. Research methods online and on GitHub.
2. **Try one candidate at a time** and judge it with the same tour, a few runs before and after. Keep a change only if
   the gain repeats. Write down what didn't work, so nobody tries it again.
3. **Always include** repeated zooms from wide to close and back in both rooms, and the auditorium's lights going down
   and coming up, with zooms during the fades. Report moves and fades separately from the settled room.
4. **Store** the results and the test's profile (`profiles/`) next to each other, and put the summary in the notes.

## Data files the pages check (22 Dec 2026)

`shared/room-cut.bin` and `shared/room-wide.bin` list the triangles each fixed camera can't see. After any change to a room
model, its shaders or the splits made at load time, rebuild both on a test server with real chat, in this order:
`roxy3d/tools/room-cut.mjs`, then `roxy3d/tools/room-wide.mjs` (usage at the top of each file). Without that the page still looks
right, but draws the changed parts in full (console: `[three-cut]`). A new opaque picture on a wall needs `hard=true` around its
`sprite()` call in `shared/three-scenery.js`, because the canvas has no multisampling.

## The full stream load

Only when the question is about OBS or streaming itself, or the owner asks. The owner allows their own OBS and VLC for
this (2 Dec 2026): **recording, never streaming**, their NVENC settings, VLC playing a 4K x265 movie from `Z:` with GPU
decoding, game capture as on stream, both rooms with real chat, a browser open, optionally about 50% extra CPU/GPU load.
Test in a copy of the scene collection. Put OBS's state, profile and collection back afterwards and delete the
recordings.
