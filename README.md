<div align="center">

# 🎬 DinkDonk Cinema

**A living, pixel-sharp movie theater for your stream, filled by your chat.**

Every chatter who talks becomes a tiny moviegoer wearing their emote. They walk in off a snowy street, queue for
tickets, grab popcorn, chat in speech bubbles, and take a seat while the film plays on the big screen.
Then, if you press the button, the street splits open.

![Runs in OBS](https://img.shields.io/badge/runs%20in-OBS%20browser%20source-302E31?logo=obsstudio&logoColor=white)
![Node 22+](https://img.shields.io/badge/node-22%2B-5FA04E?logo=nodedotjs&logoColor=white)
![Windows](https://img.shields.io/badge/platform-Windows-0078D4?logo=windows&logoColor=white)
![Art: Blender](https://img.shields.io/badge/art-Blender%205.2-E87D0D?logo=blender&logoColor=white)
![Three.js](https://img.shields.io/badge/3D-Three.js%20%2F%20WebGL2-000000?logo=threedotjs&logoColor=white)
![No build step](https://img.shields.io/badge/build%20step-none-brightgreen)

<img src="docs/images/lobby.jpg" alt="The DinkDonk Cinema lobby on a snowy night: an isometric late-90s cinema with a neon DINK DONK CINEMAS sign, a bus at the stop and Santa on the roof. Chatters wearing their emotes stand on the street and at the snack bar; one says Merry Christmas everyone." width="100%">

<sub>The lobby with real Destiny.gg chat, 24 December 2026. Every little figure is a real chatter.</sub>

[What is this?](#-what-is-this) ·
[The two rooms](#-the-two-rooms) ·
[The cataclysm](#-the-cataclysm) ·
[Looks and weather](#-looks-weather-and-the-city) ·
[A movie night](#-a-movie-night) ·
[How it works](#-how-it-works) ·
[Run it](#-run-it) ·
[FAQ](#-faq) ·
[Docs](docs/README.md)

</div>

**[Nuddel Cinema](#nuddel-cinema)** · **[🎬 Cinema Tools](#cinema-tools)** · [Set up with Codex](#set-up-the-lab-with-codex) · [Create a show](#make-and-test-an-event-with-codex) · [Release notes](https://github.com/dggTrivia/dinkdonk-cinema/releases)

---

## 👋 What is this?

DinkDonk Cinema runs the lobby and auditorium in **one 3D OBS browser source**, [cinema-3d.html](cinema-3d.html).
On movie nights [Destiny.gg](https://www.destiny.gg) chat votes on a film and watches it together.

Instead of a plain "starting soon" screen, viewers see a whole cinema that reacts to them:

- 💬 **Chat becomes people.** Anyone who chats walks into the scene as a small figure wearing their emote, with their
  name above them and their messages in speech bubbles.
- 🏛️ **Two rooms.** A **lobby** to wait in while the poll runs, and an **auditorium** where everyone takes a seat for
  the film.
- 🎞️ **The real film on the screen.** In the auditorium, the movie the streamer is playing is pinned onto the cinema
  screen, so the audience watches it in the room.
- 🎥 **A camera director.** The camera follows arrivals, zooms in on conversations and flies from the lobby into the
  auditorium, all at full resolution so close-ups stay sharp.
- 🌋 **An earthquake on demand.** One button wrecks both rooms at the same moment, one button repairs them.

Nothing in the scenes is fake: no scripted chatters, no filler crowd. If chat is quiet, the cinema is quiet.

<details>
<summary><b>New to Destiny.gg or streaming? A small glossary</b></summary>

| Word | Meaning |
|---|---|
| **DGG** | [Destiny.gg](https://www.destiny.gg), the streamer Destiny's website and its chat community |
| **Emote** | A small picture used in chat (like a custom emoji). Each chatter's figure wears the emote they use |
| **dinkdonk.mov** | The community site for movie nights: suggestions, polls and the watch log with ratings |
| **OBS** | [OBS Studio](https://obsproject.com), free software that streamers use to compose and broadcast their screen |
| **Browser source** | An OBS layer that shows a web page. Both rooms are web pages shown this way |
| **Jannies** | Chat moderators ("janitors"). In the cinema they show up as staff, not as customers |

</details>

---

## 🏛️ The two rooms

<table>
<tr>
<td width="50%" valign="top">

### The lobby
An isometric late-90s cinema on a city block at night. Chatters arrive on foot, by bus or by taxi, queue at
the box office and the snack bar, hang out by the jukebox and the claw machine, and head into the screens. The street
marquee shows tonight's film, and a screen in the lobby shows the live dinkdonk.mov poll. Cars, taxis, plows and
an ice cream truck pass by outside.

**Start here** with `cinema-3d.html?everyone=1`.

</td>
<td width="50%" valign="top">

<img src="docs/images/lobby-closeup.jpg" alt="Close-up of the lobby: chatters with emote heads between the ticket queue ropes, the snack bar with staff in Santa hats, and the Christmas tree with presents and a toy train track.">
<sub>A close-up: the ticket queue, the snack bar and the tree. (Speech bubbles hidden in this shot.)</sub>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<img src="docs/images/auditorium.jpg" alt="The auditorium with the house lights up: 135 red seats filled with chatters' emotes, garlands and wreaths on the wall, and a wide screen reading The feature will begin shortly.">
<sub>The auditorium with the lights up and a full house: 135 seats.</sub>

</td>
<td width="50%" valign="top">

### The auditorium
"Screen 1": chatters come in through the corridor at the back, climb the stairs and find a seat. The page runs the
show in phases: **seating → lights down → film → lights up**. The pre-show plays on the big screen, the house lights
fade, and the film appears on the screen itself.

**Start here** with `cinema-3d.html?everyone=1&room=aud`.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Lights down, film on
The room goes dark and the 3D screen opens a transparent window onto the film capture beneath it. The bridge follows
the screen's corners as the camera moves, so the film stays on the wall.

</td>
<td width="50%" valign="top">

<img src="docs/images/auditorium-lights-down.jpg" alt="The auditorium with the house lights down: dim red wall lamps, glowing garlands and the audience in the dark in front of a screen reading Next movie coming up.">
<sub>House lights down, just before the film.</sub>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<img src="docs/images/auditorium-closeup.jpg" alt="Close-up of the seated audience: rows of red seats with emote heads wearing Santa hats and 3D glasses, below a wall with wreaths and garlands.">
<sub>Up close: popcorn, 3D glasses, Santa hats.</sub>

</td>
<td width="50%" valign="top">

### Life in the room
The rooms are meant to feel alive, the way a real cinema does:

- **Timed events** such as *PEPE vs. YEE*, *Quickdraw*, *Share an umbrella*, a beach ball passed across the seats,
  an usher selling ice creams at intermission, a rising house organ.
- **Staff:** moderators never queue as customers; they show up as jannies who clean up after the crowd.
- **Reactions:** sleepy emotes doze off with their eyes closed, and chat memes turn into small scenes (*PEPE WINS*).

</td>
</tr>
</table>

---

## 🌋 The cataclysm

**Control panel → Events → Start the cataclysm.** It never starts by itself. The ground shakes, the snow slides off the
roofs, the street splits open and swallows the cars, the lights fail section by section, and lava rises to the curb.
Both rooms run on one clock, so it hits everywhere at the same second.

<img src="docs/images/cataclysm-lobby.jpg" alt="The lobby after the earthquake: lava in the broken street, collapsed roofs, a burst pipe in the restroom, a crooked marquee that still works, and people with phone lights in the dark." width="100%">
<sub>The lobby a minute in. The marquee hangs crooked but keeps its job. There is a rubber duck in the restroom.</sub>

<table>
<tr>
<td width="55%" valign="top">

<img src="docs/images/cataclysm-auditorium.jpg" alt="The wrecked auditorium: holes in the walls, moonlight through one of them, fires, fallen beams, a toppled tree and a collapsed hallway, with the audience still in their seats.">
<sub>The auditorium. The audience has paid for the ticket and stays.</sub>

</td>
<td width="45%" valign="top">

- **People react.** They run, shout, flee into the auditorium and hold up their phone lights.
- **The hallway comes down** soon after the camera has flown through it. From then on, everybody uses the emergency exit.
- **It isn't over when it's over.** Aftershocks, falling dust, lights that try to come back, and a helicopter
  that is in a hurry.
- **House lights down** means real darkness now.
- **It has a sound.** Groaning steel while everything breaks, then a low hum until you repair it. The volume is
  in the control panel; in a normal browser window, click once first.
- **The film keeps playing**, and shakes with the wall it is on.
- **Repair everything** puts it all back in a few seconds. Nobody gets hurt.

How it works: [docs/cataclysm.md](docs/cataclysm.md)

</td>
</tr>
</table>

---

## 🎨 Looks, weather and the city

**Twelve filters** redraw the whole 3D picture in the page itself, one by one or in rotation: Neon lines, Comic book, Heat camera,
Pocket console, Rave trails, Security camera, Code rain, Starry night, Stained glass, Flooded cinema, Banknote and Silent film.

<img src="docs/images/filters.jpg" alt="Six filters on the same lobby: Comic book, Starry night, Neon lines, Silent film, Stained glass and Flooded cinema with fish and bubbles." width="100%">
<sub>Comic book, Starry night, Neon lines · Silent film, Stained glass, Flooded cinema</sub>

<table>
<tr>
<td width="50%" valign="top">

<img src="docs/images/blizzard.jpg" alt="The lobby in a blizzard: streaks of snow across the street and roofs, the warm light of the lobby in the middle.">
<sub><b>Three kinds of snow:</b> Snow, Snowstorm and this one, Blizzard.</sub>

</td>
<td width="50%" valign="top">

<img src="docs/images/city.jpg" alt="City view: hundreds of snowy blocks with lit streets, the cinema a small bright spot in the middle.">
<sub><b>City view:</b> the camera pulls out until the cinema is one lit roof among hundreds.</sub>

</td>
</tr>
</table>

---

## 🍿 A movie night

```mermaid
flowchart LR
    A["🌧️ Lobby<br/>chat arrives,<br/>poll runs"] -->|"Fly to the auditorium"| B["🪑 Seating<br/>everyone finds<br/>a seat"]
    B --> C["🌑 Lights down"]
    C --> D["🎞️ Film<br/>on the big screen"]
    D --> E["💡 Lights up<br/>rating card,<br/>Q&A"]
```

1. **Before the film**, the stream shows the lobby. People drift in as they chat, and the dinkdonk.mov poll runs on the
   lobby screen. Chat can suggest films with `!rqmovie`.
2. **Fly to the auditorium.** Use the control panel to fly through the building, switch instantly, or return to the lobby in the same source.
3. **Seating, lights down, film.** The auditorium fills, the lights fade, and the film plays on the screen. Camera
   shots can push into the screen to show the film full-frame and pull back out into the room.
4. **Lights up.** The house lights come back, the screen shows the latest rated film from the watch log, and the
   room can run an audience Q&A from chat.

Everything is driven from one **control panel** in a normal browser (or a phone):

<p align="center">
<img src="docs/images/control-panel.jpg" alt="The Cinema control panel: scene switch between Lobby and Auditorium, room counts (39 people in the lobby, 135 of 135 seats), transition buttons, camera and city view controls and a list of chatters with Follow and Remove buttons." width="85%">
</p>

---

## ⚙️ How it works

```mermaid
flowchart LR
    DGG(["Destiny.gg chat"]) --> R["Chat relay<br/>:18765"]
    DD(["dinkdonk.mov<br/>polls · watch log"]) --> S
    R --> S["standby-server.js<br/>:18770<br/>serves pages · keeps the room"]
    S --> W["cinema-3d.html"]
    P["control.html<br/>(browser or phone)"] <--> S
    W -->|one browser source| OBS(["OBS"])
    W -->|"screen corners"| B["obs-bridge.js<br/>:18790"]
    B -->|"obs-websocket:<br/>pin the film onto the screen,<br/>cut scenes"| OBS
```

- **One WebGL2 world.** Three.js renders the Blender models, camera flight and live audience. The page uses a
  1920×1080 coordinate system and keeps close-ups sharp at the device pixel ratio and camera zoom.
- **Christmas only.** Other seasons have no 3D pack yet. Unsupported setups stay on the startup card.
- **Steady 30 fps on purpose**, drawn at full resolution. 60 fps and uncapped are one click away in the panel.
- **One shared room.** The server keeps who is in the lobby and who sits where in the auditorium, so every screen
  shows the same crowd, and a reload doesn't empty the room.
- **The film** stays in the streamer's own player (VLC). `obs-bridge.js` reads the screen's corners from the
  3D world and moves the OBS capture onto them with a corner-pin filter.

---

## 🚀 Run it

> **Needs:** Windows, [Node.js 22+](https://nodejs.org), [OBS Studio 30+](https://obsproject.com).
> For the film on the screen: the [obs-shaderfilter](https://github.com/exeldro/obs-shaderfilter/releases) plugin,
> OBS's WebSocket server turned on, and VLC. The rooms also run without film placement.

```bash
node standby-server.js
```

Then open:

| Page | URL |
|---|---|
| 3D lobby | http://127.0.0.1:18770/cinema-3d.html?everyone=1 |
| Start in auditorium | http://127.0.0.1:18770/cinema-3d.html?everyone=1&room=aud |
| Control panel | http://127.0.0.1:18770/control.html |

Chat comes from a local Destiny.gg relay on port 18765 (not part of this repo; the zip package below includes one).
By default only chatters who mention the streamer's DGG name walk in; `?everyone=1` lets everyone in.
`start-all.bat` starts the server and OBS bridge. For chat, supply the relay separately or use the packaged edition.

<details>
<summary><b>Other ways to use it</b></summary>

| Option | For | How |
|---|---|---|
| **Zip package** | A streamer who wants it on their own PC | `node package/build.js` builds a folder and zip with both rooms, only the art they load, the server, the OBS bridge, a chat relay and ready-made OBS scene collections (1080p, 1440p, 2160p). Unzip, run `START.bat`, import the collection. |
| **Hosted edition** | Other streamers who only want OBS | The same pages served from a web server, no Node.js, no relay. Anyone can create their own cinema on its start page and gets a private link. A setup page creates the OBS scenes. See [web/README.md](web/README.md). |
| **This repo** | Collaborators | Run the server as above. |

</details>

<details>
<summary><b>URL options</b></summary>

The room guides cover the URL options for each part of the 3D world.
[lobby options](docs/lobby.md), [auditorium options](docs/auditorium.md). A few common ones:

| Option | Effect |
|---|---|
| `everyone=1` | Every chatter walks in, not only those who mention the streamer |
| `director=0` | Turns off the automatic camera director |
| `fit=cover` | Fills a squarer OBS source by cropping the sides instead of showing black bars (lobby) |
| `phase=seating\|dim\|film\|up` | Starts the auditorium in a given phase |

</details>

---

## ❓ FAQ

<details>
<summary><b>Is there a demo with fake chat?</b></summary>

The normal rooms use real chat. For an off-air preview, use **Fill 90%** in Auditorium seating.
For repeatable tests without chat, use the [isolated Lab](#set-up-the-lab-with-codex).
</details>

<details>
<summary><b>What happens without the OBS plugin or VLC?</b></summary>

Both rooms run without OBS. Automatic film placement requires the bridge and obs-shaderfilter.
</details>

<details>
<summary><b>Where did the 2D pages go?</b></summary>

They were deleted on 20 Dec 2026, when the 3D world took over both rooms. Git history before that change keeps them.
</details>

<details>
<summary><b>Why are the files called <code>roxy</code> in places?</b></summary>

The servers redirect old Roxy links to the 3D world. The folder keeps its `roxy3d/` name because scripts and notes depend on it.
</details>

<details>
<summary><b>Where are the Blender renders and drafts?</b></summary>

Only the art the pages load is in the repo. Drafts, QA renders, old art packs, render caches and Blender itself (about
30 GB) stay on the owner's PC. The scripts, briefs, notes and source `.blend` files are in `roxy3d/`.
</details>

<details>
<summary><b>How is it made?</b></summary>

The streamer directs it; AI coding agents (Claude Code and the Codex CLI) write the code and make the art from written
briefs. Each art change goes from a researched concept to a Blender model and render, and an independent reviewer
compares the two. Large final renders run on rented cloud GPUs. The workflow is in
[docs/workflows](docs/workflows/design.md).
</details>

---

## 🗺️ Project map

| Path | What |
|---|---|
| `cinema-3d.html`, `shared/three-*` | Both rooms, camera flight and auditorium UI |
| `control.html` | The control panel: scenes, camera, director, events, filters |
| `shared/` | Code the pages share: stage and chat (`core.js`), walkers (`cinema.js`), the room (`room.js`), WebGL room, transitions, filters, settings |
| `standby-server.js` | Local server: pages, art, video byte ranges, the shared room, control commands, DGG and dinkdonk.mov data |
| `obs-bridge.js` | Pins the film onto the auditorium screen and cuts OBS scenes through obs-websocket |
| `dinkdonk.js` | dinkdonk.mov data: polls, watch log, ratings |
| `lan-proxy.js` | Optional view-only proxy for phones and tablets on the local network |
| `package/` | Builds the zip package; `package/art.js` lists exactly the art the pages load |
| `web/` | The hosted edition ([web/README.md](web/README.md)) |
| `roxy3d/` | Blender sources, briefs, notes and the 3D art pack |
| `intro-dinkdonk/` | The DINK DONK intro video |
| `concepts/` | Side projects and experiments: [cinema mods](concepts/cinema-mods/README.md), the cinema guide, mutoscope, projection booth and more |
| `docs/` | Developer documentation ([index](docs/README.md)) |

## 📚 Docs

| Doc | For |
|---|---|
| [docs/owner-workflow.md](docs/owner-workflow.md) | How the streamer runs it on movie nights |
| [docs/lobby.md](docs/lobby.md) | The lobby: structure, URL options, art layers, chatters, director |
| [docs/auditorium.md](docs/auditorium.md) | The auditorium: layout, seating, phases and lights, the film screen |
| [docs/cataclysm.md](docs/cataclysm.md) | The earthquake: clock, files, tests |
| [docs/server-and-shared.md](docs/server-and-shared.md) | The server, chat relay, OBS bridge, control protocol, `shared/` APIs |
| [docs/art-pipeline.md](docs/art-pipeline.md) | The 3D art pack, cloud rendering, the intro video |
| [docs/workflows](docs/workflows/design.md) | How the AI agents design, review, measure and ship |
| [AGENTS.md](AGENTS.md) | Rules for AI coding agents working in this repo (read it first if you are one) |

---

## 🛠️ For contributors

- **No build step.** See [Cinema Tools](cinema-tools/README.md) for optional offline tests and review recordings.
- **Files are byte-exact.** The art packs carry SHA-256 manifests, and `.gitattributes` turns off line-ending
  conversion. Don't re-save or reformat art or manifests.
- **This repo is public.** No passwords, tokens, keys or account details in code or docs.

### 3D art

Run `git lfs pull` before starting the world. Both builds verify all 388 files in `package/three-v1.sha256`
and the 180 files in `package/native-bc7.sha256` (the same textures, ready for graphics cards that read BC7).
`package/art.js` also lists the live sprite sheets, camera tracks and the two layouts in `roxy3d/qa11/`.
The seating plan reads layout 14 and the world and servers read layout 16. Keep their seat IDs in sync.

---

## Nuddel Cinema

**Nuddel Cinema** extends [RBH’s DinkDonk Cinema](https://github.com/reothrowaway/dinkdonk-cinema) with custom [special events](special-events/README.md), 4× emote avatars and AI-assisted tools for building your own shows.

- 🎛️ **Dashboard** — Open either room in a new tab, preload events or try **Auditorium → Seating → Fill 90%** off air. **Clear tests** removes only test guests.
- 🎬 **Event development** — Plan with [Cinema Event Director](#from-an-idea-to-a-finished-event), rehearse in the isolated Lab and review the MP4.
- 🎵 **Music Sync** — Match local tracks to events and check cue timings after updates.

**Private media.** LOTR Balrog includes the Great Hall, bridge, dialogue and effects. The optional opening and main scores stay in your private music folder. Some other shows need songs or film clips excluded from GitHub. You can build and rehearse new events without those files.

### Cinema Tools

**Give Codex a scene to build and a way to test it.** Describe what the audience should see, then ask for a recording of the result. You can also run the same checks yourself from PowerShell.

[🎬 Plan an event](#from-an-idea-to-a-finished-event) · [Set up with Codex](#set-up-the-lab-with-codex) · [Build your first event](#make-and-test-an-event-with-codex) · [Manual setup and commands](cinema-tools/README.md)

<img src="docs/images/cinema-tools.svg" alt="Create a show in the SDK, rehearse with test guests, then watch the MP4 and check timing." width="100%">

| Tool | What it does | When to use it |
| --- | --- | --- |
| 🛠️ [Event SDK](cinema-tools/README.md#try-a-new-show) | Creates a starter scene, dashboard entry and tests. | Start a new show without copying an existing one or wiring up the controls by hand. |
| 🔍 [Room sandbox](cinema-tools/README.md#check-a-room-change) | Tours the rooms, inspects 3D objects and compares saved views. | Check whether a lighting or model change looks right from several angles without playing a show. |
| 🎥 [Rehearsal runner and recorder](cinema-tools/README.md#rehearse-and-review) | Runs a show with test guests. Recording adds an MP4, storyboard and timing report. | Test an interruption, check a camera cut or catch a problem that only appears on replay. |
| 🎵 [Music Sync](music-sync/README.md) | Finds matching recordings in your indexed folder and checks cue rules offline. | After an update, identify missing tracks before rehearsing the affected scenes. |

#### From an idea to a finished event

**🎬 [Cinema Event Director](.agents/skills/cinema-event-director/SKILL.md)** is a Codex skill for directing special events. Tell it what you want viewers to notice. It helps you choose the first shot to test, decide which Cinema tools to use and review the recording before you approve the show.

<p align="center">
  <img src="docs/images/cinema-event-director.svg" alt="Five stages for a new event. Plan the idea, prototype one shot, build the scene, rehearse in the Lab, then review and approve." width="680">
</p>

**💡 Start one Codex chat per event.** Open the repository in Codex and describe your idea in plain language. Codex can suggest the skill, or you can ask for `$cinema-event-director` directly. If it doesn’t appear, ask Codex to read [the bundled guide](.agents/skills/cinema-event-director/SKILL.md). Planning needs no Lab setup.

```text
My Cinema event idea is [describe it].
I want viewers to [notice or feel this].
Recommend a reference approach, setting, cast and scale.
What should we test first and why?
Plan only for now.
```

##### 🎞️ 1. How closely should the event follow a reference?

Choose one approach from each table, or let Codex recommend a pair. Attach any footage in the event chat and mention the timestamps that matter.

| Reference approach | What to ask Codex to do |
| --- | --- |
| **Original idea** | Start from the audience reaction you want. Invent the action and camera moves. |
| **Visual or audio inspiration** | Study a quality like lighting, composition, camera movement or rhythm. Keep the story original. |
| **Selected moments** | Adapt a few specific gestures, reveals or transitions. Decide how to connect them in Cinema. |
| **Shot-by-shot study** | Map each cut, camera angle, action and sound cue in the supplied sequence. Plan the event timeline separately. |

##### 🏗️ 2. Where does the event happen?

| Environment | When to choose it |
| --- | --- |
| **Existing auditorium** | The action depends on familiar seats, aisles, the screen or the audience. |
| **Transformed auditorium** | The room changes around the guests. Keep a familiar landmark visible so viewers can follow the change. |
| **Separate set** | The scene needs different scenery, scale or camera angles. Test the set from the intended viewpoints. |
| **Connected spaces** | The journey between the auditorium and a new set matters. Plan the transition, the guest’s seat and the return. |

**Mix and match.** A shot-by-shot study can stay in the auditorium. A lighting reference alone can guide a whole new set.

**Event type and scale.** Tell Codex whether you’re aiming for a gag, suspense, a performance, action or a transformation. A small interaction might need one pose to test. For a longer sequence, try the hardest shot or transition first.

[Reference study guide](.agents/skills/cinema-event-director/references/reference-study.md) · [Choosing a setting and scale](.agents/skills/cinema-event-director/references/direction.md)

<details>
<summary><strong>🛠️ Build a new event, rehearse it and decide when it’s ready</strong></summary>

1. **Plan the idea.** Describe the moment that should land. Pick the participants and the first thing worth testing. You can leave the ending open.
2. **Prototype one shot.** [Set up the isolated Lab](#set-up-the-lab-with-codex). For a new show, preview the [Event SDK starter](cinema-tools/README.md#try-a-new-show) on `next-sdk` before writing it. For an existing show, edit its current files and use `next`. Preserve pending edits before refreshing either copy.
3. **Build the scene.** Try the hardest shot with simple props and animated emote guests. Check framing with stills and motion with short clips. If sound drives the action, [check the cue](.agents/skills/cinema-event-director/references/sound.md) against the recording.
4. **Rehearse in the Lab.** Test cold Run, Stop, preload and two full plays. [Check the MP4 and run report](cinema-tools/README.md#rehearse-and-review) for the intended cast, sound, timing and return to the room.
5. **Review and approve.** Watch once as a viewer. Did the moment land? Ask for a revision or approve it. Transfer approved files, tests and registration changes to your branch, then recheck the combined build. Keep private media local.

**Continue in the same event chat** once you’re ready to build.

```text
Use the Event SDK in the isolated Lab.
Build our first shot with simple props.
Show me a short preview and explain
what works and what needs to change.
Leave OBS and the live room alone.
```

[Full build and rehearsal guide](.agents/skills/cinema-event-director/references/workflow.md) · [Review checklist](.agents/skills/cinema-event-director/references/review.md) · [Complete event example](#make-and-test-an-event-with-codex)

</details>

#### 🛠️ What does the Event SDK give you?

**SDK means software development kit.** In Cinema, it’s the starter files, shared playback controls and tests you use to build a special event. You can ask Codex to use the kit or work with it yourself.

Imagine a paper plane flying over the audience and landing in a popcorn tub.

- **The SDK sets up the show.** Its generator creates a folder for *Paper Planes*, gives it a dashboard entry and adds a starter scene and tests. The shared player handles Preload, Run and Stop.
- **You or Codex build the scene.** Decide how the plane banks around a guest, where the camera follows it and what disappears if you press Stop mid-flight.
- **The Lab is where you try it.** Rehearse the scene with test guests, watch the recording and ask for changes before copying the approved work back.

[Try the Paper Planes prompt →](#make-and-test-an-event-with-codex)

#### 🔍 What if you only changed the room?

<img src="docs/images/cinema-sandbox.svg" alt="Illustrated comparison of the same auditorium before and after brighter wall lamps and aisle lights." width="100%">

Can you see the steps without washing out the screen? Save a room tour, edit the lighting, then [repeat the same tour and compare the views](cinema-tools/README.md#check-a-room-change). You can check the room without playing a whole event.

#### 🛡️ How the Lab keeps tests separate

The Lab runs a private copy on your PC with up to 135 test guests. It works without live chat or OBS. Keep tests away from live screenings and preserve your edits before refreshing the copy.

**Working on several shows?** Agents can write code and run unit tests in parallel in separate workspaces. Have one coordinator run browser rehearsals one at a time on each PC. Another agent can review a saved recording while the next show plays. [Multi-agent instructions →](cinema-tools/README.md#working-with-multiple-agents)

#### 🎥 Try it on an existing show

Suppose Kiss Cam cuts off the guest on the right. Keep the crowd size and seed fixed so Codex can compare the final pair before and after a camera adjustment. The opening pairs can vary.

<img src="docs/images/cinema-framing.svg" alt="Illustration of a close shot cutting off the second guest and a wider shot showing both faces." width="100%">

After [setup](#set-up-the-lab-with-codex), paste this into Codex for a first recording. No music library is needed.

```text
In the isolated Lab, rehearse Kiss Cam with 24 guests and seed 42.
Test Stop, then preload and play twice. Record the last run without
music or effects. Show me the MP4 and a still of the final pair.
Are both guests in frame? Does the camera return to its starting view?
Report any failed checks. Leave the live room and OBS alone.
```

**How much do you need to run?** For a rule change, start with unit tests. For the opening, [stop after three seconds](cinema-tools/README.md#choose-a-check) and check cleanup. Before approving a show, review the full replay and ending.

<details>
<summary><strong>⏱️ Read a rehearsal report and find a frame gap</strong></summary>

Open the run folder under `<checkout>-lab/evidence`. Use `index.html` to jump between chapters, `playback.mp4` to watch the recording and `result.json` for precise timing.

<img src="docs/images/cinema-timeline.svg" alt="A 12-guest Kiss Cam recording passed audio and room reset checks but had four long frames near the end." width="100%">

In this separate run with sound, the pink marks point to four long frames. Jump to **23 seconds** to inspect the return to the auditorium. These measurements describe the browser recording. Verify OBS output separately.

</details>

<details>
<summary><strong>🎵 Check a soundtrack after an update</strong></summary>

Run **Music Sync.bat** with your private music folder and its `index.json`. Restore missing matches before staging the Lab copy, then open **Special events → Check music**. A file match tells you which recording you have. To verify when the music actually starts, run a [rehearsal with sound](cinema-tools/README.md#rehearse-and-review) and listen to the MP4. Private songs and film clips are excluded from this repository.

</details>

### Set up the Lab with Codex

<details>
<summary><strong>1 · Get the Windows setup commands and copy the setup prompt</strong></summary>

On Windows, install Git and Git LFS. Run these commands in PowerShell to get the project and its artwork. The Lab can run without OBS, a live chat relay or private songs.

```powershell
git lfs install
git clone https://github.com/dggTrivia/dinkdonk-cinema.git
cd dinkdonk-cinema
git lfs pull
```

Open **dinkdonk-cinema** in Codex and paste this prompt.

```text
Set up Nuddel Cinema for isolated development on this Windows PC.
Read AGENTS.md, cinema-tools/AGENTS.md and cinema-tools/README.md.
Check nuddel/integrated, local edits and Git LFS artwork. Preserve my work.
Check for Edge with WebGL2, Python 3.11 or 3.12, Node.js 24+, FFmpeg and
ffprobe. Ask before installing missing system software. Install the Python
requirements in a dedicated virtual environment outside the checkout.

From cinema-tools, run python cinema.py sandbox list. Preserve existing
Lab and SDK edits before staging. Stage and preflight next, run doctor,
then run a quick room tour. Stage and preflight next-sdk too.
Run one job at a time. Leave OBS and live rooms alone.
Report build IDs, evidence paths, missing dependencies and anything you
could not verify. Do not commit, publish or deploy.
```

</details>

### Make and test an event with Codex

<details>
<summary><strong>2 · Copy the Paper Planes prompt for a 15-second show and recorded rehearsal</strong></summary>

Replace the idea and ID with your own. This silent example works without a music library.

```text
Create a 15-second silent event called Paper Planes (ID paper-planes).
A paper plane glides from the back row, circles a seated guest and
lands in a popcorn tub. Follow it with the camera, then ease back to
the original auditorium view.

Read the repository and cinema-tools agent guides, special-events/README.md
and docs/lab-event-lifecycle.md. Work only in the isolated next-sdk copy.
Verify its revision and preserve existing work. From cinema-tools, preview
the generator with the following command. If the ID is free, repeat it
with --write. Never regenerate an existing show.
python cinema.py create-event paper-planes

Implement the scene and tests. Keep startup and restored selections idle.
Run the generated event tests and event-lifecycle.test.mjs from the SDK
snapshot root. Preflight the edited build. From cinema-tools, run:
python cinema.py rehearse paper-planes --target next-sdk --guests 50 --quality quick --no-fx --record --repeat 2

Verify cold Run, Stop, preload, two complete plays and cleanup. Inspect
the last play’s MP4, camera movement, guest positions, frame gaps and
return to the room. Fix issues and retest. Give me the local MP4 and
review links, build ID, verdict and anything untested. Leave the show
in the SDK for review. Do not change the live room, commit or publish.
```

After approval, transfer the reviewed show, registration, panel edits and tests to your development branch before restaging. Keep the private Lab workspace outside Git.

</details>

[Release notes](https://github.com/dggTrivia/dinkdonk-cinema/releases) · [Change history](CHANGELOG.md)

<div align="center">
<br>
<sub>Please silence your sleigh bells. 🔔</sub>
</div>
