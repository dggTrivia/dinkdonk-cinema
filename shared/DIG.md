Never Dig Straight Down — Cinema Lab only
=========================================
Host → Auditorium → Seating → Special Events. Run with one awake seated chatter.
A stop before lava restores the seat. A death at 32.82 seconds releases it unless Respawn
is checked. Respawn reserves the original seat and sends the avatar back through the door.
The janitor closes the opening at 42.22 seconds. Camera control returns at 54 seconds after four seconds of local audience tributes.

The optional local track goes in shared/dig-music.mp3. Choose Mice on Venus in the host.
Playback starts 46 seconds into the file. Allow 100 seconds for the whole cue.
Music and effects play through the lab browser source. With event music enabled the Lab lowers configured OBS music inputs by 16 dB and restores untouched faders at the end or on Stop. No music leaves the mixer alone.
Use Test crowd → Fill or Clear in the header. These avatars are local, yield to real arrivals and never enter the server queue.

Blender build command: blender -b --factory-startup -P shared/build-dig.py
The iron pick is based on supplied views. Cobblestone and ore sample the top faces of
the user's images at runtime. Keep these assets local.
The lava pool uses the supplied dig-lava.png. Four starting hearts, one full heart lost every 0.8 seconds from 30.42 seconds.
Red wool by Cisoun, Minetest Game, CC BY-SA 3.0.
https://github.com/luanti-org/minetest_game/tree/master/mods
https://creativecommons.org/licenses/by-sa/3.0/
Original PNG files with prefixed filenames. In-game tiling, tint and scrolling are applied at runtime.
See dig-default-README.md and dig-wool-README.md. The four damage ticks use shared/dig-hit.mp3. Other effects and optional piano are synthesized in shaft.js.
