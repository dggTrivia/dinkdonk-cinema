# Cinema Christmas setup for Windows

This is the `dggTrivia` local Christmas build of [DinkDonk Cinema](https://github.com/reothrowaway/dinkdonk-cinema). It runs the DGG lobby and auditorium in OBS and can put your browser, video player, local clips, or the built-in phone PSA on the angled theater screen.

## 1. Download and start

1. Install [Node.js](https://nodejs.org/en/download) 22 or later, [Python](https://www.python.org/downloads/windows/) 3.11 or later, and [OBS Studio](https://obsproject.com/download). Install a compatible Windows build of [obs-shaderfilter](https://github.com/exeldro/obs-shaderfilter/releases) for the projector. Restart OBS after installing it. [FFmpeg](https://ffmpeg.org/download.html), with `ffprobe` on PATH, is optional for trailer lengths in the menu.
2. Choose one writable destination before downloading, for example `Documents\Cinema Christmas`. If Codex is setting it up, have it ask for your preferred folder first. Keep the checkout and downloads together there. Download **Source code (zip)** from the [Cinema Christmas release](https://github.com/dggTrivia/dinkdonk-cinema/releases/tag/cinema-christmas-2026.1) and extract it there, or use `git clone --depth 1 --branch cinema-christmas-2026.1 https://github.com/dggTrivia/dinkdonk-cinema.git`.
3. Trailer and commercial folders start empty. To use your own MP4 or WebM clips, put trailers in `local-carryover/media/Commercials/trailers/` and commercials in the neighboring `videos/` folder. You can skip both folders and test the projector with the built-in phone PSA.
4. Double-click **Start-Cinema.bat**. It creates a local Python environment on the first run, starts the read-only DGG chat relay, cinema server and OBS bridge, then opens the host panel in your default browser. Open OBS yourself. On a fresh start chatters can sign up and arrivals stay held until you release the queue.

| Service | Local address |
| --- | --- |
| Host panel | [127.0.0.1:19070/control.html](http://127.0.0.1:19070/control.html) |
| Lobby | [127.0.0.1:19070/lobby.html?everyone=1](http://127.0.0.1:19070/lobby.html?everyone=1) |
| Auditorium | [127.0.0.1:19070/auditorium.html?everyone=1](http://127.0.0.1:19070/auditorium.html?everyone=1) |
| Pre-show player | [127.0.0.1:19090/preshow/player](http://127.0.0.1:19090/preshow/player) |
| OBS bridge status | [127.0.0.1:19090](http://127.0.0.1:19090/) |
| DGG relay status | [127.0.0.1:18865/healthz](http://127.0.0.1:18865/healthz) |
| OBS WebSocket | `ws://127.0.0.1:4455` |

The launcher reuses services from the same checkout. It reports a conflict if the cinema or bridge port belongs to another copy. Logs are in `cache/windows-launch/`. The DGG relay connects to public chat without signing in or sending messages.

The launcher keeps its Python environment, logs, settings, and cache inside the checkout. OBS stores the imported collection in its normal profile location. Check for existing prerequisites before installing anything, and ask before restarting an OBS session somebody is using.

## 2. Import and configure OBS

1. In OBS, open **Scene Collection → Import** and choose [obs/DGG Cinema Christmas.json](obs/DGG%20Cinema%20Christmas.json). Switch to **DGG Cinema Christmas**. Keep an export of any pre-existing collection with that name. Set the base canvas to **1920×1080** for this template.
2. Open **Tools → WebSocket Server Settings**, enable the server, and keep port **4455**. The bridge reads the local OBS WebSocket configuration automatically. For a portable OBS install, set `OBS_PASSWORD` only in the local PowerShell environment before launching if the bridge cannot read that install's settings. A custom connection can use `OBS_WS`, for example `ws://127.0.0.1:4456`. Keep these values out of saved project files.
3. Open your preferred video player and browser. In **Film screen (src)**, open **Properties → Window** on **Fresh Cinema mpv** and choose your video player, such as VLC. On **Fresh Cinema Firefox**, choose your browser, such as Chrome or Edge. Keep those two OBS source names so the bridge can find them. You can leave either slot unused. Capture audio once per app. The **Movie** scene uses the same player capture fullscreen, and you can set up a different fullscreen layout there if you prefer.
4. Verify the bridge reports **OBS ready**. It creates **Corner pin (live)** on **Film screen (src)** and handles projector source switching and alignment. Use the standard shaderfilter Windows install path. For a different location, set `OBS_CINEMA_SHADER` in the launching PowerShell session to the full path to the plugin's `examples/corner-pin.shader`.
5. With OBS idle, use **Show Lobby** and **Show Auditorium** on the host panel. Release a few **real** DGG chatters and confirm they move from the lobby to seats while Lobby is on Program. In **Auditorium projector**, test **Play browser**, **Play video player**, or add the built-in phone PSA and click **Play next**. The content should appear within the angled screen and disappear from Program when you switch to Lobby.

The supplied collection contains the cinema and projector sources. Music, text, and other personal overlays are optional. To share one of your own sources between the two rooms, add it once and use **Add Existing** in the other scene. The host panel's **Linked source visibility** shows eligible sources shared by both rooms and lets you opt in to linking their eyes. An empty list on the starter collection is expected.

## 3. Build the same OBS layout by hand

Use these exact names so the bridge can find and wire the sources.

| Scene / source | Setup |
| --- | --- |
| Collection `DGG Cinema Christmas` | Contains all four scenes below. |
| Scene `DinkDonk Lobby` | Add Browser Source `Christmas Cinema Lobby Browser` at `0,0` using the Lobby URL. |
| Scene `DinkDonk Cinema` | Add Browser Source `Christmas Cinema Auditorium Browser` at `0,0` using the Auditorium URL. Add existing scene `Film screen (src)` below the browser in the Sources list. Add **Color Key** to the auditorium browser, key color green, similarity and smoothness both 1. |
| Scene `Film screen (src)` | Add Window Capture sources `Fresh Cinema mpv` and `Fresh Cinema Firefox`. Add Browser Source `Fresh Cinema Commercials` using the Pre-show player URL. Enable **Control audio via OBS** on the commercials browser if you want it in the OBS mixer. Fit each source to the canvas. The bridge controls their visibility. |
| Scene `Movie` | Add your fullscreen movie capture. The template reuses `Fresh Cinema mpv` here. |

Set all three Browser Sources to **1920×1080**. Leave **Shutdown source when not visible** and **Refresh browser when scene becomes active** unchecked. The bridge keeps one off-canvas reference to each room loaded in the opposite scene at **base canvas width + 800, 0**. The template already includes these references at `2720,0`. Seeing both room eyes on is expected. [OBS Browser Source properties](https://obsproject.com/kb/browser-source)

## 4. Run movie night

- In **Lobby arrivals**, set the pickup rules under **Room setup**, toggle **Show join overlay**, and use **Release queue** or **Release with Fast fill**.
- In **Auditorium projector**, select your browser or video player, play one of your local trailers, or add cues. **Play next** starts the pre-show queue. It advances through any clips and phone PSA you put in the queue, then shows **Ready for movie** for a manual start.
- Use **Show Lobby** and **Show Auditorium** for room switches. The optional rendered lobby-to-auditorium fly-through pack is absent from this checkout. The separate auditorium T1, T2, and T3 shot assets are included.
- If OBS already had the pages loaded from an older version, reopen OBS or refresh the Lobby, Auditorium, and Commercials browsers once after starting the new services.
- If the bridge cannot find a source, compare the collection and source names above. If chat is quiet, check whether the relay reports `connected: true`. To relaunch with a changed Node or Python version, close the bridge console and stop only the previously launched cinema processes shown by the localhost port owner. Closing the host tab alone leaves the services running.

## Handoff prompt for Codex

> Set up this exact Cinema Christmas release on my Windows PC. Read the setup guide and ask where I want the project before downloading anything. Check which prerequisites are already installed. Use Start-Cinema.bat and verify the local server, relay, and bridge endpoints. Import the supplied OBS collection as a separate collection and preserve my other scenes. Ask which video player and browser I use, then select their windows in the two named OBS capture slots. Use my own trailer or commercial files only if I provide them. Leave music and text overlays optional. Use an idle OBS test with real DGG chat, verify the lobby-to-seat handoff and projector using my capture window or the built-in phone PSA, and tell me which checks passed. Keep all OBS credentials local.
