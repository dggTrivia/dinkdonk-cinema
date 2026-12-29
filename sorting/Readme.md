# The Sorting Hat

Open the experimental [Cinema Lab](http://127.0.0.1:18781/lab.html) and load the 3D viewer and controls. Refresh both once if they were open before installation. Choose Auditorium, then Seating. In Special events → Film & TV → The Sorting Hat, choose the number of guests. Each slot accepts a name or Random, and PEPE, YEE or Random house. Run event starts when enough distinct guests are seated and awake.

**Keep house emotes** starts unchecked. Checking it applies the result to the current viewer after the whole event finishes. A new YEE walks to a free front seat when one is available. With a full front row the guest keeps the old seat. A PEPE in the front row moves to an available regular seat. Stop cancels pending changes.

[Candlelight timing, controls and build notes](Candlelight.md) cover the current version. The event runs 54, 79 or 104 seconds. Dialogue includes local guide voices. Sound effects include the three claps. Music remains open.

## Previous versions

### Stage

* Sorting Stage.blend is the editable stage with a preview camera and lights. Rigid parts have named pivots. The live animation, effects, lighting, guest routes and camera live in shared/sorting.js.
* The Lab serves sorting/ceremony.glb and sorting/poster.jpg. The GLB is loaded on first use and reused. The director registers the module in shared/double-exposure.js. Control wiring is in control.html and shared/three-aud-life.js.
* Rebuild the stage with Blender 5.2 in this folder. Run build.py on an empty background instance, finish.py on Midnight Sorting.blend, then shade.py on that same saved file. The shaded pack/rich.glb is the runtime export to use as ceremony.glb. The Blender preview pose includes offsets and lighting that belong only to that preview.
* The recorded rehearsal uses archived chat emotes in a separate muted client with control transport disabled. The audio track contains captured event effects. Browser speech is separate from the Web Audio stream.


## Portrait and talking hat update

Use closeup/Sorting Portrait.blend for the current editable cast. The Blender file contains a posed preview with facial shape keys. The ceremony plays in the Lab. The original stage and pack/rich.glb above are the base version only.

Keep closeup/cast.glb, show.js and hat-motion.js together. They correspond to sorting/ceremony.glb, shared/sorting.js and shared/hat-motion.js in the Lab. Run python install-portrait.py from closeup to check the export and add --apply to install it. Reload the viewer to clear any previously loaded cast.

Sorting Hat - Two Houses.mp4 is the 79-second rehearsal with captions and event effects. Browser voices play separately when Dialogue is enabled. Portraits.jpg compares the old portrait on the left with the new one on the right.
