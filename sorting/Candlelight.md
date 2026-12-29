# Sorting Hat · Candlelight

The experimental [Cinema Lab](http://127.0.0.1:18781/lab.html) plays this version. Reload the viewer and controls after updating. Choose Auditorium → Seating → Special events → Movies → Harry Potter · The Sorting Hat.

Set one to three names or use Random. Pick YEE, PEPE or Random for each person. Random makes a separate draw per seat. The hat announces the result. Keep house emotes applies the change after the show ends and moves a guest if a suitable seat is available. Stopping the show cancels the pending changes.

## Film reference

I sampled [The Sorting Ceremony](https://www.youtube.com/watch?v=z4K2F_OALPQ) in the player and checked its English captions. The times below are observations from the 3 minute 31 second upload. They identify the shots visible at those times, without claiming exact edit boundaries.

| Film | Observed beat | Cinema direction |
|---|---|---|
| 0–11 s | McGonagall starts the instructions. At 4 s the students listen. By 9 s she looks down to read. | Open on her face, continue her voice over the seated audience, return to her parchment. |
| 12–21 s | First name, a nervous reaction, then two classmates exchange a look. | Follow the named guest out of the row. Use a short overhead approach so the stool remains visible. |
| 26–33 s | Wide placement with register, closer leather folds at 31 s, decision at 33 s. | Reveal the whole gesture, follow the mouth and brow, then widen to include the guest for the call. |
| 36–41 s | Classmates applaud, then Dumbledore claps in his tall chair. | Three measured contacts in a seated close-up. The lower hand stays nearly level. |
| 45–53 s | The next student gets an unusually quick verdict. | A new reading starts every 19.5 seconds. |
| 2 min 13–17 s | The hat hesitates before naming a character trait. | Contrast doubt, recognition and a cinema-specific line. Each variant has a different expression track. |

## Event timing

| Time | Action |
|---|---|
| 0–7.2 s | House lights fall. Candles descend. Camera dives and turns. At 4.26 s the table and faculty appear behind the lens. |
| 7.2–18 s | Three spoken instructions. Audience cut at 10.55 s and register at 14.15 s. |
| Each guest | Name at 0, hat lowered at 6.72, reading at 9.15, faculty reaction at 13.5, verdict at 15.94. Cut to Dumbledore at 17.06. Clap contacts at 17.54, 18.11 and 18.75. Cut to the next name after 19.5 seconds. The final guest returns to their seat. |
| Last 11 s | McGonagall bows. Reverse the turn, remove the stage out of view, lift candles and restore the room. |

The Lab runs for 54, 73.5 or 93 seconds with one, two or three guests. The hat shuffles its readings.

## Source and audio

The current editable cast is Sorting Portrait.blend. The saved Blender scene is a pose with shape keys. The camera, dialogue, lighting changes and acting run in Three.js. Rebuild from Sorting Stage.blend in the parent folder with Blender 5.2 in background mode and build-reveal.py as the Python script. Keep include-faculty present. Run python install-portrait.py to verify the GLB and add --apply to install a checked set in the experimental Lab.

The eight fixed clips under sorting/dialogue use locally synthesized Microsoft Hazel and George. Browser speech handles guest names. The MP4 uses separate spoken takes for the two rehearsal names. No movie recording or song is embedded. For replacement takes, intro0, intro1 and intro2 have 3.28, 3.50 and 3.76 seconds available respectively. read0, read1 and read2 each have about 4.3 seconds. PEPE and YEE have about 1.1 seconds. The performance uses decoded audio energy along with hand-authored speech shapes. Browser speech and timed shapes cover missing audio.

The 3D characters are stylized. Reverse angles magnify the cinema's pixel-art audience. Rehearsals use archived chat in a separate client with control transport off.
