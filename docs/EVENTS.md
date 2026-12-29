# Special events

Durations are in seconds and start after preparation. A live route or media variation can affect the overall time. Eligible guests and controls appear in **Special Events** while the auditorium is in **Seating**. Named options depend on the current room.

| Event | ID | Duration | Cast and action |
| --- | --- | ---: | --- |
| Men in Black · Double Exposure | `agent` | 115 | No guests required. A cat leads two agents to an observatory. |
| Minecraft · Never Dig Straight Down | `dig` | 54 | One miner digs through the auditorium floor and finds lava. A janitor covers the hole. |
| Kiss Cam | `kiss` | 12, 17.15 or 22.3 | Two guests in the final pair, with up to two other pairs in the crowd search. |
| Western Showdown · PEPE vs YEE | `western` | 75 | Two guests face off. The host can pick a winner or leave the result random. |
| Ratatouille · The First Kernel | `kernel` | Approx. 57–84 | Zero or one seated guest is used for MovieCritic. Clip length and the return sequence determine the end time. |
| Alien Abduction · Glorp | `ufo` | 33 | One guest is beamed up and returned as Glorp. |
| NOPE · The Last Showing | `nope` | 82 | Creature horror with one guest and an intentional seat departure. Includes a bloody attack. |
| Inception · The Long Way Back | `tunnel` | Approx. 70 | One eligible seated guest crosses the auditorium, enters a rotating corridor and returns to the same seat. The current cut includes a three-second blackout and a 44-second film. |
| Paranormal Activity · Night Vision | `cctv` | 37 | One guest is dragged toward the exit in a night-vision feed. |
| The Truman Show · Sky Exit | `horizon` | 152 | One guest finds a hidden camera and escapes through the sky. |
| Dune · The Slow Blade | `dune-training` | 94 | A trainee and an instructor demonstrate shield combat. The roles can be assigned or randomized. |
| The Wizard of Oz · Now Showing | `oz` | 90 | One guest brings back a poster that transforms the room. |
| Harry Potter · The Sorting Hat | `sorting` | 54, 73.5 or 93 | One to three guests are sorted into houses. Duration depends on cast size. |
| The Golden Heist | `heist` | 108 | Two guests play the operative and accomplice. Available in Seating and Pre-show. |

The registry lives in `shared/event-manager.js`. Each event has its own entry point under `special-events/<id>/`. Some events still resolve models, textures, video, audio or avatar assets under their original shared or top-level paths. Review the relevant factory and asset references before porting it. See [the event structure](../special-events/README.md) and [dependency notes](KNOWN-ISSUES.md).
