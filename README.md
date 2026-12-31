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

**[Nuddel Cinema](#nuddel-cinema)** · [📸 All 16 shows](#special-events-gallery) · **[🎬 Cinema Tools](#cinema-tools)** · [Set up with Codex](#set-up-the-lab-with-codex) · [Create a show](#make-and-test-an-event-with-codex) · [Release notes](https://github.com/dggTrivia/dinkdonk-cinema/releases)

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

This is nuddel’s version of [RBH’s DinkDonk Cinema](https://github.com/reothrowaway/dinkdonk-cinema). The rooms and movie-night guide above still apply. This fork opens on [`nuddel/integrated`](https://github.com/dggTrivia/dinkdonk-cinema/tree/nuddel/integrated).

### 🍿 What nuddel added for hosts

| For hosts | How to use it |
| --- | --- |
| [16 special events](#special-events-gallery) | Try Kiss Cam, Golden Heist, Whiplash or Two Knocks. Choose eligible guests where supported, preload a show, run it or stop it early. |
| Dashboard shortcuts | Open the Lobby and Auditorium in separate tabs while keeping the controls visible. |
| [4× avatars](avatar-4x/manifest.json) and test audience | Off air, choose **Auditorium → Seating → Fill 90%** to see a crowd with YEE in front. **Clear tests** removes only the test guests. |
| [Music Sync](music-sync/README.md) | Run **Music Sync.bat** with your indexed music folder, then open **Special events → Check music**. File matches and cue rules are checked separately from measured playback starts. |

Keep your music folder and its `index.json` outside Git. Tracks are matched by content, so renamed files still work. Private songs, film clips, OBS settings and personal launchers are excluded. Some shows use stand-ins without the originals. A silent preview cannot confirm soundtrack timing.

### Special events gallery

These are **16 screenshots from local rehearsals**, one per show. Select a still to see it full size, or follow a title to the [event source](special-events/README.md). The test guests stand in for chatters. Some scenes use private media on the host’s PC, so a fresh clone can look or sound different.

[🍿 Front row](#-from-the-front-row) · [🎭 On stage](#-guests-take-the-stage) · [🔑 Beyond the auditorium](#-beyond-the-auditorium) · [🌘 After dark](#-after-dark) · [🛠️ Cinema Tools](#cinema-tools)

#### 🍿 From the front row

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/events/kiss.jpg"><img src="docs/images/events/kiss.jpg" width="100%" alt="Two seated emotes framed by a glowing pink heart"></a><br>
      <strong><a href="special-events/kiss/">Kiss Cam</a></strong><br>
      Two neighbors get the spotlight. Will they kiss or pass?
    </td>
    <td width="50%" valign="top">
      <a href="docs/images/events/ufo.jpg"><img src="docs/images/events/ufo.jpg" width="100%" alt="A green tractor beam reaches down into the auditorium"></a><br>
      <strong><a href="special-events/ufo/">Alien Abduction · Glorp</a></strong><br>
      A UFO lifts a guest out of their seat and sends them back as Glorp.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/events/dig.jpg"><img src="docs/images/events/dig.jpg" width="100%" alt="A first-person view down a blocky shaft with a pickaxe"></a><br>
      <strong><a href="special-events/dig/">Minecraft · Never Dig Straight Down</a></strong><br>
      A miner hits lava. The janitor has to hide the evidence.
    </td>
    <td width="50%" valign="top">
      <a href="docs/images/events/kernel.jpg"><img src="docs/images/events/kernel.jpg" width="100%" alt="A green guest in a Santa hat peers over the red seats"></a><br>
      <strong><a href="special-events/kernel/">Ratatouille · The First Kernel</a></strong><br>
      One bite of popcorn sends MovieCritic back to a classic DGG clip.
    </td>
  </tr>
</table>

#### 🎭 Guests take the stage

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/events/western.jpg"><img src="docs/images/events/western.jpg" width="100%" alt="PEPE and YEE in cowboy hats facing off in the desert"></a><br>
      <strong><a href="special-events/western/">Western Showdown · PEPE vs YEE</a></strong><br>
      PEPE and YEE face off at sunset. Who draws first?
    </td>
    <td width="50%" valign="top">
      <a href="docs/images/events/whiplash.jpg"><img src="docs/images/events/whiplash.jpg" width="100%" alt="A guest behind a drum kit under warm stage lights"></a><br>
      <strong><a href="special-events/whiplash/">Whiplash</a></strong><br>
      A guest slips through the side door and takes the drum stool.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/events/dune-training.jpg"><img src="docs/images/events/dune-training.jpg" width="100%" alt="Two emotes practicing with blades in a sunlit training room"></a><br>
      <strong><a href="special-events/dune-training/">Dune · The Slow Blade</a></strong><br>
      A trainee learns why the slow blade gets through the shield.
    </td>
    <td width="50%" valign="top">
      <a href="docs/images/events/sorting.jpg"><img src="docs/images/events/sorting.jpg" width="100%" alt="The Sorting Hat floating above a stool before the professors"></a><br>
      <strong><a href="special-events/sorting/">Harry Potter · The Sorting Hat</a></strong><br>
      The hat sorts up to three audience members into Hogwarts houses.
    </td>
  </tr>
</table>

#### 🔑 Beyond the auditorium

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/events/heist.jpg"><img src="docs/images/events/heist.jpg" width="100%" alt="Two guests in a blue-lit ventilation shaft"></a><br>
      <strong><a href="special-events/heist/">The Golden Heist</a></strong><br>
      Two guests crawl through the vents to steal the Golden Glorp.
    </td>
    <td width="50%" valign="top">
      <a href="docs/images/events/agent.jpg"><img src="docs/images/events/agent.jpg" width="100%" alt="Two suited agents flank a cat in a shaft of light"></a><br>
      <strong><a href="special-events/agent/">Men in Black · Double Exposure</a></strong><br>
      A cat leads two agents to a secret observatory.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/events/horizon.jpg"><img src="docs/images/events/horizon.jpg" width="100%" alt="A guest on a staircase rising into a blue sky"></a><br>
      <strong><a href="special-events/horizon/">The Truman Show · Sky Exit</a></strong><br>
      A guest spots a hidden camera and climbs toward a door in the sky.
    </td>
    <td width="50%" valign="top">
      <a href="docs/images/events/oz.jpg"><img src="docs/images/events/oz.jpg" width="100%" alt="A guest crosses a bridge toward the yellow brick road"></a><br>
      <strong><a href="special-events/oz/">The Wizard of Oz · Now Showing</a></strong><br>
      A guest brings back a poster that turns the cinema into Oz.
    </td>
  </tr>
</table>

#### 🌘 After dark

**Content note** · NOPE includes blood and claustrophobic scenes. The gallery shows the creature from outside.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/events/tunnel.jpg"><img src="docs/images/events/tunnel.jpg" width="100%" alt="A guest tilted sideways in a rotating hotel corridor"></a><br>
      <strong><a href="special-events/tunnel/">Inception · The Long Way Back</a></strong><br>
      The doors open onto a spinning hotel corridor. One guest has to find a way home.
    </td>
    <td width="50%" valign="top">
      <a href="docs/images/events/lotr.jpg"><img src="docs/images/events/lotr.jpg" width="100%" alt="A guest beside a blade in a stone passage"></a><br>
      <strong><a href="special-events/lotr/">Two Knocks</a></strong><br>
      A guest follows two knocks to a bridge beneath the cinema.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/events/cctv.jpg"><img src="docs/images/events/cctv.jpg" width="100%" alt="A green night-vision view of a guest between the seats"></a><br>
      <strong><a href="special-events/cctv/">Paranormal Activity · Night Vision</a></strong><br>
      A security camera catches an unseen force dragging a guest toward the tunnel.
    </td>
    <td width="50%" valign="top">
      <a href="docs/images/events/nope.jpg"><img src="docs/images/events/nope.jpg" width="100%" alt="A dark opening in a vast creature above the cinema"></a><br>
      <strong><a href="special-events/nope/">NOPE · The Last Showing</a></strong><br>
      A cloud opens above the cinema. One seat stays empty.
    </td>
  </tr>
</table>

### Cinema Tools

<img src="docs/images/cinema-tools.svg" alt="Create a paper plane in the event SDK, rehearse its flight over a test audience, then review the MP4 and timing." width="100%">

Want to see a paper plane fly over 50 test guests? Build the effect in the SDK and watch the recorded flight before movie night. The [Paper Planes prompt](#make-and-test-an-event-with-codex) below walks Codex through that example.

[🧰 Install Cinema Tools](cinema-tools/README.md#first-run) · [🤖 Set up with Codex](#set-up-the-lab-with-codex) · [🎬 Make your first show](#make-and-test-an-event-with-codex)

#### What changes when you use the Lab?

On movie night, the dashboard lets you run a show for the crowd that’s there. During development, you often need the **same audience and the same shot twice**. The Lab gives you a separate room where you can repeat a test without interrupting a screening.

| What you’re trying to find out | What to do in Cinema Tools |
| --- | --- |
| 🪑 **Does the Kiss Cam frame both guests?** Waiting for chat to fill the right seats makes a camera fix hard to compare. | Reuse the same guest count, seating layout and seed before and after the edit. Compare the final spotlight pair’s shot. The opening pairs can vary. |
| 🚪 **Can I stop Two Knocks halfway through?** Watching the ending only tells you how a normal run finishes. | Stop during the scene and check the guest, camera and door. Then preload and replay to catch leftover props or a second run that won’t start. |
| 🎵 **Did the Men in Black cue move after a merge?** A matching filename tells you very little about timing. | Check the recording and cue rules with Music Sync first. Use the Lab to measure the actual start, then listen to the captured mix. |
| 🎥 **Why did that shot stutter?** A live preview disappears as soon as the moment passes. | Open the saved MP4 at the chapter marker and compare it with frame and audio gaps in the report. Follow up in OBS if the issue affects a live scene. |

#### ⚡ Pick the shortest useful check

Once you’ve [set up the Lab](#set-up-the-lab-with-codex) and staged `next`, run these examples from `cinema-tools`. They use the same 24 test guests and seed.

```powershell
# Check that Kiss Cam starts and can be stopped. No recording.
python cinema.py rehearse kiss --target next --guests 24 --seed 42 --scenario quick --no-fx

# Test Stop, preload and two full plays. Save the last play at 720p.
python cinema.py rehearse kiss --target next --guests 24 --seed 42 --quality quick --no-fx --record --repeat 2
```

**`--scenario quick` shortens the test. `--quality quick` sets recording resolution.** These examples leave sound effects off. For a soundtrack check, restore the local media before staging and replace `--no-fx` with `--music` in the recording command.

#### 🛠️ Create a show with the event SDK

Give the [event generator](cinema-tools/README.md#try-a-new-show) a name like `paper-planes`. Preview the files first, then generate a starter scene, placeholder cover, tests and the changes that put the show on the dashboard. You can focus on how the plane banks around a guest and where the camera should be when it lands.

| Choose a workspace | Use it for |
| --- | --- |
| 🧪 **Lab** · `next` | Check an existing show or room change in a separate copy of your current checkout. |
| 🧰 **Event SDK** · `next-sdk` | Draft a new show and rehearse it in the same copy. Bring approved edits back to your branch when you’re happy with them. |

#### 🎟️ Rehearse with a test audience

- **🪑 Crowd tests** · Try an empty room, a small group or a packed row. Check who gets picked and whether another guest blocks the shot.
- **🔦 Room tours** · Inspect models, cameras and lighting. Compare saved views before and after a change.
- **🔁 Playback tests** · Start the show without preloading, stop it early, then preload and play twice. Check that Stop restores the room. After a full play, check the intended ending. Some shows deliberately change the cast.

#### 🎞️ Review the take

The [rehearsal recorder](cinema-tools/README.md#rehearse-and-review) saves the last full play. By default, the run folder is under `<checkout>-lab/evidence` beside your checkout. Open its `index.html` for the review and `result.json` for the individual checks. Start with the storyboard, then open the MP4 to watch the motion and hear the mix. The test browser stays muted.

| What you want to know | Where to look |
| --- | --- |
| 📷 Did the camera catch the landing? | The storyboard and chapter markers help you find the shot. |
| 🎵 Did the right recording start on cue? | [Music Sync](music-sync/README.md) matches your local files. [Cue checks](cinema-tools/tools/check_cues.py) check playback starts separately. |
| 📈 Did a frame hang or audio drop out? | The run’s `result.json` flags long frames and missing samples. [Recorder calibration](cinema-tools/tools/calibrate.py) checks picture and sound timing. |

These checks cover the isolated browser. Verify your OBS output separately. Keep recordings and private media on your own PC.

### Set up the Lab with Codex

On Windows, install Git and Git LFS. Clone the branch in PowerShell to get the Git history and large artwork required by the tools. The isolated Lab works without OBS, a live chat relay or private songs.

```powershell
git lfs install
git clone --branch nuddel/integrated https://github.com/dggTrivia/dinkdonk-cinema.git
cd dinkdonk-cinema
git lfs pull
```

Open the **dinkdonk-cinema** folder in Codex. Paste this once or follow the [manual setup](cinema-tools/README.md#first-run).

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

### Make and test an event with Codex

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

After approval, transfer the reviewed show, registration, panel edits and tests to your development branch before restaging the SDK. For music-enabled shows, restore the files before staging and add `--music` to the rehearsal. Keep the private `<checkout>-lab` workspace outside Git.

[GitHub Releases](https://github.com/dggTrivia/dinkdonk-cinema/releases) · [Change history](CHANGELOG.md)

<div align="center">
<br>
<sub>Please silence your sleigh bells. 🔔</sub>
</div>
