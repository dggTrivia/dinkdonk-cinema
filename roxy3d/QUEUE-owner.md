# Owner's queued changes (do NOT start yet)

Collected 02 Nov 2026 ~10:15, after the fresh GPT-6 Astra (xhigh) feedback (reviews/fresh-xhigh-feedback.md).
The owner will look at the final out8b pass first and then add more changes; do all of these together
with those, not before.

1. **Billboard panel better integrated** (fresh feedback #1, owner agrees): today it reads as a heavy,
   layered frame pasted on, crowding the Screen 3/4 signs. Make it part of the venue/tower (slimmer, physical
   billboard construction, maybe a cinema-style label like "Coming Attractions"). Open question for the owner
   when we do it: the green aperture x1296 y40 576x324 is used by OBS - keep it exactly, or may it move/resize?
2. **Movie signs in the walls' isometric perspective** (owner): the five screen title signs (and their DOM
   text) are flat, screen-aligned rectangles; they should sit on the wall planes like the posters do (skewed
   to the u = 0 / v = 0 walls). Needs Codex (rendered marquee boxes) + page (text transformed onto the plane).
3. **Remove the top-left HUD text** (owner): no "INTERMISSION"/standby wording, no schedule bar (clock +
   next movie night). Fresh feedback #3 (return message) and #4 (schedule bar) are rejected. Check with the
   owner whether the "The Roxy" neon logo goes too.
4. **Gate sign as a physical directional sign** (fresh feedback #5, owner agrees): the "◀ 1-2 · 3-5 ▶" box
   looks like a UI pagination control; make it a real cinema wayfinding sign with distinct left/right groups
   (Codex re-renders the baked sign).
5. **More restrained ambient animation** (fresh feedback #6, owner agrees): gentle puddle ripples, occasional
   single-tube neon flicker, popcorn machines, janitor idle (most exist - extend and make them more visible),
   rain softer around text; never everything moving at once.

## Round 2 feedback (02 Nov ~11:00) - for the NEXT pass (after out9 lands), do not start yet
6. **Speech only in conversations.** Chatters no longer spawn with a bubble. They come in and do their thing
   (tickets, popcorn); then, instead of going straight to the screen, they hang around, walk up to another
   chatter (or a group of 3+) and chat - bubbles appear only then, for everyone in that conversation.
7. **Only three screens, all on the right.** Scrap screens 1-2 on the left (they would sit in the neighbour's
   building). Keep screens 3-5 (right wing) -> they become screens 1-3. The background buildings top-right are
   replaced by the exterior of those three auditoriums (their roofs/walls as a continuation of the cinema,
   not fully built).
8. **Left wing becomes the restroom.** The left side keeps only the restroom: its own rectangular room
   (reaching to where the ticket area ends), built in 3D and cut away like the lobby: toilet stalls, sinks,
   mirrors, etc. Walkers use it for real (stall doors).
   Owner's answers (11:05): messages sent while not in a conversation are SAVED and said at the next chat (a
   new message makes them go find a group); restroom = the left wing strip from the back corner to where the
   ticket counter ends (3-4 stalls, sinks + mirrors, hand dryer), the front-left corner stays lobby; the three
   screens show the last 3 films from dinkdonk.mov, newest on screen 1. Items 1-5 above were already sent to
   Codex in BRIEF-11-pass9 (out9) - re-check them in out9.
   Item 7 detail (owner, 11:30, with screenshot): right now the three doors look like "portal doors" with an
   apartment block directly behind them. Behind the right-wing wall there must be the three big auditorium
   boxes themselves (taller than the corridor wall, roofs with HVAC/projection booths, plain exterior walls),
   so the doors obviously lead into large halls. The apartment/tower block behind goes; the rooftop billboard
   (ad surface) moves onto the auditorium roof or another spot that stays clear of the walkers.

## Round 3 feedback (02 Nov ~12:15, after seeing out9) - next pass
9. Ticket queue marked with stanchions + red velvet ropes (the page queue slots follow the rope lane).
10. Snack counter populated: cash registers, napkin/straw dispensers, cup stacks, candy display case, tip jar,
    nacho cheese pump etc. - looks alive.
11. Doors open into a dark space (black vestibule / curtain), not a brick wall.
12. Corridors less empty: cardboard standees of other films, etc. (Claude to suggest a set).
13. Janitor = a DGG emote (inside joke) instead of the 3D janitor - owner pastes the emote name/image.
14. The cinema is called DINK DONK (as in dinkdonk.mov), with a neon of the DinkDonk emote. Placement open:
    over the entrance would block the view into the lobby - Claude to propose options.
15. The front wall beside the bus stop (next to the restroom, front of the left wing) is still the low
    half-height wall - make it full height like the rest of the front.
16. WORKFLOW: Codex does a quick DRAFT first (fast still render, no loops/sprites) for owner feedback, and only
    then the full render - shorter time between feedback rounds.
   Owner's answers (12:20): DINK DONK = big rooftop neon on the new auditorium block ("DINK DONK" letters + the
   DinkDonk emote in tubes), the entrance blade gets a small DinkDonk emote neon; d.gg stays as a small nod
   elsewhere (bus line "d.gg transit", a shop or street sign); the left-wing front wall = solid full-height
   wall (brick/plaster, maybe a small high window) - the restroom inside is mostly hidden from the camera.
   Corridor ideas from Claude (to confirm in the draft): cardboard standees of other films, a "coming soon"
   lightbox, a bench, a drinking fountain, an exit sign, a fire extinguisher, carpet runners, a trash can.
   Item 13 detail (12:25): the janitor emote is 7TV "cpMOP" (Club Penguin penguin mopping, animated,
   https://cdn.7tv.app/emote/01HVYG5N680004JB4FF7766GF8/4x.webp; local copy roxy3d/ref/janitor-emote/4x.webp).
   Page-side: the janitor NPC becomes this emote (same spots/routes, mops at each spot, waddles between them,
   mirrored by direction, contact shadow) - no Codex render needed; the 3D janitor sheets stay unused.

## Later (owner, 02 Nov ~12:55, after draft 2)
17. The big back-building roof is liked as is. Later: add decay/wear to it and the rain effects on it
    (puddle ripples, splashes, run-off) - not in pass 10.

## Round 4 feedback on draft 2 (02 Nov ~13:15) - collecting, do not start yet
18. Top-left neighbour: the low annex between the brick apartment block and the restroom covers the apartment
    block's windows - makes no sense. Instead the apartment block itself extends all the way to the restroom
    wall (one continuous building), and that part has NO windows facing the cinema (a blank party wall).
19. The corridor walls (the corner junction by the WC / 1-3 signs and the back walls) look empty - dress them:
    framed one-sheets of classic/fictional films, a "NOW SHOWING / COMING SOON" board, a wall clock, fire alarm
    + extinguisher cabinet, a framed cinema-history photo or two, a vending machine or payphone in the corner,
    more sconces / a neon accent - things attached to the walls, without blocking walker routes.
20. Roofs (the big theatre roof and the other roofs): more decay and imperfection now, not later - stains,
    patched felt, rust streaks, pooled water, debris, a tarp, a bent vent, moss/grime in corners, uneven
    parapet caps. Small charming flaws in the animation too: e.g. the AC fans spin in the loop, but one of
    them is dead (not spinning), another one wobbles; one sign tube flickers. (Supersedes item 17's "later".)
21. (owner sent 3 crops, no text - Claude's reading, to confirm) Surface details look fake/drawn:
    a) roof puddles are flat dark ovals (stickers) - make irregular, soft-edged, reflective (sky/neon), shallow;
    b) the thin ellipse rings on the street/sidewalk read as drawn outlines, not ripples - remove the static
       rings; ripples only as faint animated rings in the loop;
    c) road cracks are black scribble lines - make them subtle sealed asphalt cracks/tar snakes, lower contrast,
       broken, catching a little wet light.
    Owner confirmed (13:25): "most puddles and lines don't look natural, they look artificial" - rework all
    puddles, rings and crack lines across the scene (roofs, street, sidewalk), not just the cropped spots.
22. The back alley (right of the lobby, between the cinema and RECORDS & REPAIR / the apartments): make it a
    real back alley - dumpster(s), trash bags, a recycling bin, the cinema's emergency exit door (with a lit
    EXIT sign, maybe propped open with a brick), loading door, pallets, crates, a puddle with neon reflection,
    steam from a vent, graffiti/tags, a fire escape. Floor: not neat tiles - cracked, patched, uneven asphalt/
    concrete with potholes and grime, wet. (Owner: more things will come here later.)
23. The short white dashes all over the front glass are the "static rain traces" Codex baked into the panes in
    draft 1/2 - they read as random white rectangles. Remove them from the still; water on the glass only comes
    from the animated glass-water overlays (soft runnels/beads), and those must not look like dashes either.
24. Living windows on EVERY apartment/neighbour building (not just the video-rental block): lights switching
    on/off, a flickering bulb, TV glow changing colour, a silhouette walking past behind the curtain, a curtain
    moving, a cat on a sill, someone at a window smoking (ember), a party window with coloured light...
    Plan: these must not repeat every 6 s, so Codex delivers per-window data (`windows: [{quad_px, z_index,
    lit, building}]` for every visible window) + a small kit of additive/straight-alpha sprite sheets for each
    event type in window perspective; the page schedules random events per window over minutes (a few at a
    time, never everywhere at once), lights change state and stay changed.
25. Far top-left (left of the video-rental block, the cropped "REPAIR" building at the frame edge): doesn't make
    sense as a cut-off building - replace it with a small cafe: shopfront facing the street, a lit sign, and a
    little outdoor seating area on the sidewalk (tables, chairs, closed or open umbrellas/parasols, a menu
    A-board, string lights), wet from the rain, keeping the walker spawn lane (u ~ -6, v 9.78-10.05) clear.
26. The end of the back alley (right of screen 3, below the theatre building) is a flat black wall/void. It must be
    the cinema's own exterior side/back wall (same masonry as the theatre building), lit by the alley, with
    graffiti/tags, drainpipe, the emergency exit (item 22), a grimy service light - no black surfaces.
27. Wall tops / cutaway: the purple band running along the top of the corridor walls (above the doors, under
    the theatre building's brick) is ambiguous. Make it read like a Sims cutaway: the walls are cut, and the cut
    shows the wall's cross-section - a clean cap showing the wall's thickness (plaster/brick core, the inner
    purple finish on the inside face, the outer brick/stucco on the outside), consistently on every cut wall
    (corridor walls, restroom walls, partitions, the left wing), so it's obvious we look into the building.

## Memes (02 Nov ~13:40)
28. Owner approved the whole Top 12 of memes/SHORTLIST.md (alley graffiti, inside posters/boards, billboard,
    shelter, bus side, poster wall, shop sign). Not implemented yet.

## Round 5 feedback on draft 3 (02 Nov ~13:50)
29. Top-left apartment block roof (the part extended to the restroom wall): it reads as an extra piece added
    on - the seam line between old and new roof is visible. Make it one continuous roof (same felt, no join
    line, one parapet all round). The rooftop kit (AC units, vents, skylights, hatch, pipes) is bunched
    together - spread it out across the whole roof in a believable layout.
30. WORKFLOW: drafts must show the real wet look (reflections, puddles, water on roofs/street) - render drafts as
    one final-quality frame with the wet materials and one composited weather frame, as long as that stays
    a few minutes (not ~30 min per frame).
    Owner (13:55): resolution doesn't matter for drafts - 720p is fine if it saves time. Draft standard from now
    on: ONE 1280x720 frame at final quality (final samples, wet materials, reflections) + one composited weather
    frame (rain, splashes, puddle reflections) = the real look, target ~1-2 min per draft.
31. The street reflection of the entrance blade sign doesn't match the sign: the big green smear on the road is
    left over from the old d.gg neon colours; the reflection must come from the current DinkDonk blade (yellow hood,
    green face, gold bell, "DD") - colours and shape - and likewise every reflection must match its real source
    (rooftop DINK DONK neon, cafe, shops). The new 720p final-quality drafts with one weather frame exist to check
    exactly this: rain, splashes on the ground, puddle reflections, wet roofs.

## Round 6 feedback on draft 4 (02 Nov ~14:35)
32. Reflections are real (Cycles ray-traced from the current scene, no proxy lights) but read as fake: under the
    DD blade the wet asphalt acts as a near-perfect mirror, so the reflection is a crisp copy of the emote ("looks
    like the image of the emote"); elsewhere small lights become round red/green blobs (isotropic roughness).
    Fix in the material, not with fakes: rough asphalt base with varied/micro roughness and grain, a thin water
    film of varying thickness on top (true puddles only in low spots, sharp-ish edges), fine rain-impact
    micro-ripple normals everywhere, so neon reflections stretch into long broken vertical streaks with roughly
    the source colour/shape, like a real rainy street (also sidewalk and roofs).
33. KEEP the ray-traced periodic ripples (owner loved the first 16 frames). Scene-wide water audit: draft 4 put
    ripples only on materials matched by name (puddle water, asphalt, paving, roof felt, wet stone/concrete) -
    everything else stayed dry-looking (e.g. the bus-shelter roof, AC unit tops). Every upward-facing outdoor
    surface gets the right rain response by material: water/puddles -> ripple rings; roof felt/asphalt/paving ->
    wet sheen + rings in puddles; metal (AC tops, shelter roof, dumpster lids, sign boxes, railings, fire
    escapes) -> beading, small splash crowns, drips falling off edges; glass (skylights, shelter roof) -> beads
    and runnels; fabric (awnings, cafe parasols) -> soaked darker look, drips off the hems; ledges/sills/parapet
    caps -> sheen, splashes, run-off streaks down the walls. Codex delivers a coverage map (which surfaces get
    which response) so nothing is missed.
34. Owner (14:50): the leftover noise in the ripple clip may actually read as tiny raindrops hitting the
    water ("rain drops come in all sizes; the small ones just make this noise effect"). Plan: keep the render
    itself clean (render noise is random everywhere - walls, dry interiors - and VP9 turns it into blocks), and
    add that effect on purpose: a fine micro-impact layer on WET surfaces only (tiny short-lived specular
    glints/pinpricks of many sizes, density following the rain), so it looks like small drops, stays seamless
    and compresses cleanly. Show it next to the noisy version in a draft so the owner can pick.

## Round 7 feedback on draft 5 (02 Nov ~16:15) - collecting
35. Move the YEE vs PEPE turf-war graffiti from the alley into the RESTROOM: vandalism on the stall partitions,
    stall doors, tiles or mirror - Sharpie/marker scrawl and a bit of scratched etching, the way public restrooms
    get tagged (YEE NEVA LOSE crossed out by PEPE WINS, the tiny dino re-tag), small and messy, readable at a glance
    when zoomed. The alley keeps ABSOLUTE CINEMA on the back wall.
Claude's own notes on draft 5 (to fix in the same round): the bus destination still says "95 ROXY" (make it the
d.gg transit line); the CABGE sign overlaps the NOODLES sign (give the greengrocer its own frontage); the
LOOKALIKE / RE-ELECT posters and the PEPE graffiti are on free-standing boards in the alley - paste/spray them
onto real walls; ripples read as ring outlines in a still - check they stay soft.
36. Rooftop DinkDonk emote neon = classic 2-state neon animation: two separate tube sets that switch on/off
    alternately - state A arm + bell DOWN, state B arm raised with the bell UP (Pepe ringing the bell). The off
    set stays visible as dark unlit glass. In the final it runs as part of the loop (state change ~2-3x/s, or a
    ring rhythm: up-down-up-down-pause); in the draft show both states.
37. New ad with the DGG emote "EatFresh" (ref: roxy3d/ref/eatfresh-emote/EatFresh.png + EatFresh-x12.png: a blue
    chibi character with rosy cheeks biting a sub sandwich): the emote + slogan "EAT OUR FRESH NOTHING BURGERS"
    (or close), 90s fast-food ad style, parody only - no real sandwich-chain logo, name, colours or typeface.
    Placement: a good free ad surface (second billboard, a bus side, the poster wall, a shop window poster).
38. The small DinkDonk emote neon on the entrance blade by the bus stop duplicates the big rooftop one: reimagine
    it as a different DGG meme neon, or remove it. Claude's proposal: the shortlist alternate #25 "Anything
    else?" as a small script neon (owner to confirm).
    Owner (16:25): yes - the entrance blade neon becomes "Anything else?" (small script neon, shortlist #25).
39. Back alley still too clean: really rough pavement (broken, heaved and patched asphalt/concrete, potholes with
    water, crumbling edges, oil stains, weeds in cracks, grime gradients along the walls) and loose litter ON the
    ground - flattened/unfolded soggy cardboard, scattered papers and flyers, a wet newspaper, crushed cups and cans,
    cigarette butts, a takeaway box - not trash bags. Wet and stuck to the ground, catching a bit of light; keep
    the walker/route areas readable.
40. Bus stop too simple: a proper 90s bus shelter - steel frame with scratched/etched glass or perspex side and
    back panels, a curved or flat roof with a lit route header ("95 / d.gg transit"), a bench (slatted or perch
    seat), the ad lightbox (keep the travel ad + PICK ONE call box), a route map/timetable case, a stop pole with
    its sign, a litter bin, maybe some stickers, a bit of graffiti and gum. Riders still step out of the bus at the
    stop and walk off along the sidewalk - keep that path clear; people may sit on the bench (page can use it).
41. Bus route number (owner: "keep a two-digit number related to DGG, you choose"): Claude picked 05 from the
    meme session's candidates (memes/SHORTLIST.md "Bus route number"): "Movie in 5". Destination "05  DINK DONK",
    plates "DGG 05", shelter timetable "Route 05 - every 5 min". Alternatives if the owner prefers: 13, 11.

## Round 8 feedback on draft 6 (02 Nov ~17:05) - collecting
42. Close-ups in drafts: use the same isometric camera, just zoomed (smaller ortho scale centred on the spot) -
    never extra angled "review" cameras (owner noticed the different perspectives).
43. The WCAT billboard (liked) moves from the theatre roof (top right) to the roof of the top-left apartment block,
    as a rooftop billboard facing the other way (northwest-pointing / the other iso axis, readable from this
    camera). Picture = the actual DGG emote "wcat" (ref roxy3d/ref/wcat-emote/wcat.png + wcat-x12.png: a beige cat
    in a dark suit, white shirt, red tie, holding a brown briefcase), painted large in billboard style. Copy is
    about business, e.g. "WCAT & ASSOCIATES - for all your bidness needs" / "let's do bidness." The theatre-roof
    billboard spot becomes free for another ad (EatFresh or a later meme).
    Style (owner, 17:10): the billboard matches the emote's serious-business tone - not mostly white: dark,
    rich ground (deep navy/charcoal or oxblood, maybe a subtle pinstripe or marble), gold serif lettering with a
    slight bevel/foil look, a thin gold rule/frame, small "EST." or "ATTORNEYS & ADVISORS"-style secondary line;
    lit by gooseneck lamps; weathered like everything else.
44. Wayfinding signs at the junction ("WC ◀" and "▶ 1-3" hanging sign) and the restroom sign read as floating.
    Either attach them clearly (flat on a wall, or a projecting blade on a visible bracket/ceiling rod) or drop
    them - owner is fine with not showing them at all.
    Copy (owner, 17:20): the billboard shows ONLY the wcat emote and the slogan "IT'S JUST BUSINESS." - no
    "WCAT & ASSOCIATES", no secondary lines. Same serious style (dark rich ground, gold serif lettering, gold rule).
45. Walls: the cutaway approach is fine (owner keeps the low cuts) - but make cut heights continuous: the
    tickets wall (box-office back, half height) and the restroom walls next to it (cut lower, showing a sink) must
    follow one rule - neighbouring/connected wall runs share the same cut height, with the wall-thickness cap.
46. Theatre doors: classic padded doors (diamond-button upholstered leather/vinyl, brass push and kick plates), no
    lit porthole windows (owner agreed, 17:30).

## Round 9 feedback on draft 7 (02 Nov ~17:55) - collecting
47. Move the EatFresh "nothing burgers" billboard from the theatre roof to the top-left apartment roof, to the
    right of the wcat billboard (same facing, a pair of rooftop billboards side by side); the theatre roof then has
    only the DINK DONK neon (and its kit).

## Ideas (05 Nov)
48. Frame-rate test: show how the whole lobby (and auditorium) would look with everything at 24 fps and at 48 fps -
    walking, hops, vehicles, camera, bubbles, the baked loops (now 24 fps) and the extra rain. Idea only, not started.

## To do later (08 Nov) - owner: "these are all things to do, not right now"
49. Poll zoom follows the panel's Zoom amount: done in lobby-qa.html (fit zoom x amount / 1.85, capped at 4x, slider
    re-aims live; PROGRESS 8 Nov). Waiting for the owner's OK to make it live in lobby.html. Note: at the default the
    poll already fills the view at ~4x, so the slider only zooms the poll out.
     -> 8 Nov first pass: still QA only, goes live with the rest on the owner OK.
50. Director: prefer chatters whose message contains "vote" when picking who to follow (the room's server director in
    shared/room.js for local + hosted, and the page fallback director in lobby.html). Idea only, not started.
     -> 8 Nov: built in QA (room voteFollow + lobby-qa fallback). Awaiting OK to go live.
51. Poll screen: show the poll's countdown (time left until it closes) on the lobby's roll-up poll screen. Idea only,
    not started.
     -> 8 Nov: built in QA (big countdown next to the poll title). Awaiting OK to go live.
52. Auditorium: every Yee emote always gets a front-row seat. Double-check it when this item comes up: the rule
    exists today (shared/room.js YEE_EMOTES, "the front (wheelchair) row is theirs", mirrored from auditorium.html),
    but check the emote list covers all Yee emotes in DGG's current emote list, and what happens when the front row
    is full or someone switches to/from a Yee emote. Not started.
    + Owner 8 Nov: the front row is ONLY for Yee emotes. Today shared/room.js chooseSeat() falls back to any free
    seat when the rest is full ("if (!free.length) free = all..."), so non-Yee chatters can end up in the front row.
    Fix: non-Yee never get a front-row seat (they wait outside when the other rows are full); same rule in
    auditorium.html's own (fallback) seating.
     -> 8 Nov: fixed in shared/room.js (live at the next server start) + auditorium-qa.html. Yee list complete.
53. Control panel: one button right at the top that empties both the lobby and the auditorium (zero people) in one
    go. Today they are separate (Clear lobby / Reset auditorium, each only when that scene is picked). Needs a
    confirm step (it can't be undone) and the same for the hosted panel (per room). Not started.
     -> 8 Nov: built in control-qa.html (top button, confirm). Awaiting OK to go live.
54. Control panel: pick what the auditorium's cinema screen shows right now (e.g. the pre-show slides like "Next movie
    coming up" / "In the audience" / "The feature will begin shortly", or the film), instead of it only following
    the phase automatically. Local and hosted panel. Not started; first list what the screen can show today.
     -> 8 Nov: built in QA (Auto / 3 slides / The film). Awaiting OK to go live.
55. Fly-through first cut of the evening: OBS doesn't load the auditorium browser source until its scene is first
    shown (8 Nov bridge log: the auditorium connected 15 s after the 08:15:43 cut), so the first cut lands on a
    loading auditorium. Plan (option 1, recommended): when Fly starts, obs-bridge.js places the auditorium source in
    the lobby scene outside the canvas (counts as shown, loads off-screen; ~50 s flight vs ~15 s load) and removes
    that item after the cut - no permanent scene change, no extra GPU the rest of the night. (Option 2: keep it
    off-canvas in the lobby scene permanently.) Hosted edition: same via the panel's OBS link. Test with a fresh OBS
    start. Not started.
     -> 8 Nov: built (obs-bridge /warm-cinema + hosted shim), fake-OBS tested. Needs a real OBS test from a fresh start.
56. Lobby director: besides chatters, now and then focus on interesting spots - the billboards, the staff emotes
    selling tickets and snacks (cashiers, clerks), and other things worth a look - for a short set time, max ~7 s,
    then back to wide / the next pick. Local and hosted (the room's server director picks; the page frames it, like
    "Zoom to the poll"). First list candidate spots with the owner. Not started.
     -> 8 Nov: built in QA with 11 candidate spots (billboards, sign, cashiers, snack, usher, posters, cat, shelter). Owner to confirm the list.
57. Lobby gag: every once in a while two chatters go into the restroom together, both into the same stall, and
    heart emojis float up out of it; the director follows them for the whole bit, max 30 s total, then back to
    normal. Rare (not every visit), same on every screen (the room decides who and when), local and hosted.
    Not started.
     -> 8 Nov: built in QA (room-picked, hearts, director max 30 s). Awaiting OK to go live.
58. Auditorium during the film: the cinema screen should glow and light the room - a soft bloom around the screen,
    and the film's light spilling onto the floor, the front rows/seats, the walls and the seated chatters, following
    the film's brightness/colour (owner screenshot 8 Nov: the film sits flat in a dark room). The film is the VLC
    capture pinned in OBS (corner pin), so the glow likely needs to come from the film itself (OBS-side filter, or a
    sampled average colour sent to the page). Look options + a draft first. Not started.
     -> 8 Nov: draft (bloom + floor spill, fixed colour) in auditorium-qa; qa-queue-0811/58-glow-draft.jpg. Owner to pick the look, then film-colour sampling.
     -> 8 Nov: owner OK'd the look ("Looks right"). Film-colour sampling built (obs-bridge + hosted shim/server), fake-OBS tested. Awaiting OK to go live; needs a real-OBS look during a film.
59. BLESSTINY, WAOW and NOBULLY are directional emotes but face the wrong way: shared/emote-facing.json has all
    three as "front"
    (treated as non-directional, never flipped). Fix = set each to "left" or "right" to match which way its art faces
    (check the image), so walkers turn it like the other directional emotes. Small, shared by lobby + auditorium +
    hosted. Not started.
     -> 8 Nov: done (all three "left"), shared file, live.
60. Auditorium litter over time: about 10 min after the theater is 60% full, popcorn and other litter (cups, boxes,
    wrappers) gradually appear on the floor and steps; a control-panel toggle turns it on/off (and clears it). Note:
    the draft 13 render already has a few baked popcorn groups (qa11/cinema_layout_13.json "litter"); this adds
    page-drawn litter on top. Same on every screen (room state), local + hosted. Not started.
     -> 8 Nov: built in QA (room clock + panel toggle + drawn litter). Awaiting OK to go live.
61. Owner 8 Nov picked from the improvement drafts (concepts/improve/, PNGs in drafts/): lobby L1 street marquee
    over the doors (art: blockout first), L3 premiere-night sky (searchlights, skyline, haze), L4 wet-street light
    (lobby spill + puddle streaks); auditorium A1 film lights the room (= item 58), A2 aisle/step/cove/exit lights,
    A3 projector beam. Not picked: L2, L5, A4, A5. Build page layers in the -qa copies first.
    -> 8 Nov: L3, L4, A2, A3 built in QA (lobby-qa.html, auditorium-qa.html). A1 was already live (item 58). L1 waits
    for a blockout. -> 8 Nov ~19:45: L3, L4, A2, A3 live (owner "Go live"); hosted deployed ~20:00 (owner OK). Zip not rebuilt. L1 later (owner).
    -> 9 Nov: owner wants L1 rendered in Blender at full quality as its own layer (not a pack re-render). Blockout
    done (Brief 79, marquee/blockout.png); waiting for layout OK.

-> 8 Nov 2026: items 49-60 promoted to the live pages (owner "Go live"). Server + bridge parts take effect at the next
   start-all.bat; hosted edition and zip not rebuilt yet.
62. Owner 8 Nov: every chatter who falls asleep (dozes off in the auditorium) turns into the BEARSLEEP emote (DGG
    emote "BEARSLEEP", exists in the emote list); back to their own emote when they wake up (they chat again or the
    lights come up). Hook: auditorium.html setDoze (w.dozing, ~line 1321). Same on every screen (room state), local +
    hosted. Not started (owner: "in the future").
63. Owner 9 Nov, picks from the round-2 improvement drafts (concepts/improve2/, PNGs in drafts/). "Don't do anything
    yet": recorded only, nothing started.
    Liked: lobby L6 chatters take the scene's light, L7 wet reflections under chatters, L8 headlights catch the rain,
    L9 neighborhood life (steam, windows, neon buzz).
    Okay: auditorium A7 chatters lit by the screen, row by row.
    Nice if it looks right: the entrance corridor from A8 ("the hole that leads into the cinema"). Owner's brief for
    it: dim, less lit than the hall, the same purple look as the cinema, maybe posters on the walls and some really
    dim lights. The A8 draft's corridor was too bright (pink neon line, bright posters). It is art: blockout first.
    Not picked: A6 house lights, A9 pre-show lights the room, A10 curtain reveal, L10 lightning, and the rest of A8
    (halo, plinth, projector housing) unless the owner says otherwise.
    Answered 9 Nov: the corridor is only a way in. Chatters on their way to a seat walk through it; nobody waits
    in it. People waiting for a seat (full house) stay out of it, in the lobby or wherever they wait today.
64. Owner 9 Nov: the scenes need more life (he liked L9's windows and steam for that reason). Keep looking for it:
    lobby outside and inside the cinema; the auditorium stays a real cinema (not much can be added); DGG memes from
    the wiki, the subreddit and elsewhere, at most one year old. Suggestions are in roxy3d/memes/LIFE-IDEAS.md
    (L11-L29, A11-A18). Nothing picked or started yet.
    + 9 Nov, owner on item 64: "I really like all of this" (L11-L29, A11-A18), then asked for a full year of
    r/Destiny, drama included ("don't try to avoid it"). Round 2 is in the same file: L30-L49, A19-A21. Still
    nothing picked for building, and nothing started.
65. Owner 9 Nov, picks from the Reddit-year ideas (roxy3d/memes/LIFE-IDEAS.md, round 2). Recorded only.
    Liked: L30 bridge out, L31 snarkers across the street, L32 the canvasser, L38 Dear Leader portrait, L39 salute
    the janny, L40 the gnome, L44 coming soon: the J6 video, L46 slop on the menu, L47 marquee one-liners.
    Added by him:
    - L50 Golden WEOW: once in a while a chatter who posts WEOW walks in as the golden WEOW, with a glowing aura,
      clearly different from every other emote (in chat the gold roll is about 0.41%). Open: the odds in the lobby.
    - L51 a poster for an upcoming documentary called "Dogtober 7th" (the community's name for the Hasan and Kaya
      clip). He asked for it by name. Build note: no name and no likeness on the poster.
    Not picked: L33-L37, L41-L43, L45, L48, L49, A19-A21.
    + 9 Nov, owner on L50: odds 1 in 20 ("1 in 10 is fine. No, actually 1 in 20 is fine"). WEOW stays in the normal
      default pool for chatters who posted no emote ("that's fine, you shouldn't change that"). Assumed: the gold roll
      is for chatters who posted WEOW, as he first described it; default-pool WEOW walkers stay plain.
    + 9 Nov, owner corrects the L50 assumption: any chatter wearing WEOW has the 1 in 20 gold roll, "it doesn't have
      to be one that specifically typed it". So default-pool WEOW walkers roll too. The line above about posted-only
      no longer holds.
66. Owner 10 Nov: the lobby control panel should have an option to control the text on the street marquee (item 61,
    L1). "Don't start yet." Recorded only. Today the board writes screen 1's film by itself (lobby-qa.html,
    setMarqueeText in applyRooms). Open, ask before building: free text for both lines or presets, and whether the
    automatic film text comes back when the field is cleared. Related: L47 marquee one-liners (item 65).
    + 10 Nov, item 61 L1: the marquee is live in lobby.html (local only; push, hosted and zip wait for the owner).
    + 10 Nov, item 66 done: "Marquee line 1/2" in the panel's Scene settings (lobby), 40 characters each, empty =
      the automatic film text, "-" = a blank line. Live locally (lobby.html, control.html, shared/settings.js).
67. Open, owner 10 Nov "Not now": the marquee at 60 fps. At 30 it is clean; at 60 the 451 small pinned light pieces
    (out10m/merged/pin) still put 10-47 frames per camera move one frame late. Fix = far fewer blended pieces (one
    per occluder, or fewer z-levels), then one more run by the perf session. Not started.
    + 10 Nov, owner: "start enacting your changes". Batch 1 built in lobby-qa.html only (PROGRESS, 10 Nov "life ideas,
      batch 1"): L50 golden WEOW, L47 marquee one-liners, L39 salute the janny (item 65) and L9 neighborhood life
      (item 63). Screenshots in concepts/life/. Waiting for the owner's OK to make it live in lobby.html.
    + 10 Nov ~11:20: batch 1 is live in lobby.html (owner: "Go live now"). Not pushed, not on the hosted edition,
      not in the zip. No OBS smoothness run yet.
    + 10 Nov, batch 2 built in the QA copies only (PROGRESS, "life ideas, batch 2"): L6 scene light on chatters and
      L7 wet reflections in lobby-qa.html, A7 row light in auditorium-qa.html (item 63). Needs an OBS smoothness run
      before going live. Screenshots in concepts/life/.
    + 10 Nov, owner: no performance checks until the build is done ("we'll leave them for when you are actually
      done"). Batch 3 built in lobby-qa.html only (PROGRESS, "life ideas, batch 3"): L8 headlights in the rain
      (item 63), L31 snarkers, L30 bridge-out board, L32 the canvasser (item 65). Screenshots in concepts/life/.
      Still to build from the picks: L38 Dear Leader portrait, L40 the gnome, L44 J6 video poster, L46 slop menu,
      L51 Dogtober 7th poster, the entrance corridor (A8, art), golden WEOW in the auditorium, then L11-L29 and
      A11-A18. Live so far: batch 1 only.
    + 10 Nov, batch 4 built in lobby-qa.html only (PROGRESS, "life ideas, batch 4"): L38 Dear Leader portrait (owner:
      "Destiny's WEOW face"), L44 J6 video poster, L51 Dogtober 7th poster, L46 slop menu, L40 the gnome. Left from
      the picks: entrance corridor (art), golden WEOW in the auditorium, then L11-L29 and A11-A18.
68. Owner 10 Nov, on L38 (after seeing the page-drawn portrait): "for the dear leader poster, it should be done really
    nicely, like old soviet iconography, etc and on blender fully baked in." So: a properly designed propaganda-style
    poster of Destiny (WEOW face), modelled and rendered in Blender as part of the lobby art (its own rendered layer
    over out10, like the marquee pack out10m), not a page drawing. The page-drawn portrait in lobby-qa.html is a
    placeholder until then and must not go live as the final. Art workflow applies: placement blockout, then one
    styled draft, a second-opinion critique, full render only on the owner's word. Open: where it hangs and how big.
    + 10 Nov, owner on item 68: the poster hangs by the box office. Brief 84 started (Codex): placement blockout,
      leader/blockout.png. Codex weekly usage 55% before the start.
    + 10 Nov ~13:10: blockout done (leader/blockout.png). The wall is only 1.2 m high: poster 0.66 x 0.99 m, 40 px
      wide, standing almost on the floor; walkers in front cover its lower part. Waiting for the owner's layout OK.
    + 10 Nov, owner: "Keep it on the wall" = layout OK for the Brief 84 blockout (0.66 x 0.99 m on the low wall).
    + 10 Nov ~13:20: poster design shown (leader/poster-design-sheet.png). Waiting for the owner's OK, then the
      styled Blender draft.
    + 10 Nov ~13:25, owner: design OK ("Yes, render it"). Brief 85 started: styled draft qa10/draft28-leader.png.
    + 10 Nov ~14:20: draft 28 done (qa10/draft28-leader.png). Waiting for the owner's OK; the layer render only on
      his word. Open: Codex's credit balance dropped ~61 during the run although the weekly figure is 59%.
    + 10 Nov ~14:30, owner: the poster says "DEAR LEADER", not "OUR". Artwork changed; draft 29 re-rendering locally.
    + 10 Nov ~15:26: draft 29 (DEAR LEADER) done, qa10/draft29-leader.png. Waiting for the owner's OK for the layer render.
    + 10 Nov ~15:35, owner: "Yes, render layer" (draft 29 approved). Critique done (critique-86.md); Brief 86 started:
      layer pack out10l/. Then the page side: load it in lobby-qa.html in place of the placeholder.
    + 10 Nov ~16:10: layer pack out10l rendered (6 images) and loaded in lobby-qa.html in place of the placeholder.
      QA only. To do at promotion: out10l in package/art.js, docs, the room's peek list.
    + 10 Nov ~16:40, item 64 (owner: "The liked lists"): batch 5 built in the QA copies only: A11-A13 the crowd reacts to
      combos and applauds at lights-up, L16 roof bell, L17 sirens, L22 pet the cat. Left: L11-L15, L18-L21, L23-L29, A14-A18.
    + 10 Nov ~17:15, item 64: batch 6 built in lobby-qa.html only: L11 puddle splash, L12 umbrellas in the wind, L13
      missed the bus, L14 pigeons, L15 newspaper, L19 dog in the window. L18 (TV) not built: needs an art change.
      Left: L20, L21, L23-L29, A14-A18.
    + 10 Nov ~18:00, item 64: batch 7 built in lobby-qa.html only: L20 emote walks, L23 dancers (no jukebox), L27 golden
      glorp (1 in 20 like WEOW), L21 Aristortle, L26 nothing burger, L28 quickdraw, L29 wet-floor sign.
      Left: A14-A18 in the hall; L18, L24, L25 and the L23 jukebox need art.
    + 10 Nov ~18:50, item 64: batch 8 built in auditorium-qa.html only: A14 snack run, A15 latecomers, A16 aisle vendor,
      A17 clean-up crew (untested), A18 the conductor. The page-side part of the liked lists is done; what is left
      needs art (L18, L23 jukebox, L24, L25, the A8 corridor) or is the golden WEOW in the auditorium.
    + 10 Nov ~19:00, owner: "Art items first". Brief 87 started: corridor blockout (qa11/corridor/blockout.png).
    + 10 Nov ~19:10: corridor blockout done (qa11/corridor/blockout.png): 2.2 m wide, 7.5 m in frame, far wall with 3
      poster frames and 2 lights, near side open, runs out of the left edge. Waiting for the owner's layout OK.
    + 10 Nov ~19:20, owner: corridor "Layout OK". Brief 88 started: styled draft qa11/cinema_draft_14_corridor.png.
69. Owner 10 Nov: art jobs (briefs, drafts, renders, critiques) go to Claude Fable 5.2 at high effort from now on, not
    to Codex. AGENTS.md updated. Brief 88 (already running in Codex) finishes as started.
    + 10 Nov ~19:50: corridor draft 14 done (qa11/cinema_draft_14_corridor.png). Critique and Brief 89 (lobby props
      blockout) are running as Fable 5.2 high agents.
    + 10 Nov ~20:05, owner: "Keep draft 14" (corridor look approved as rendered; critique fixes not taken). Brief 90
      started: full set as draft 14 (qa11/cinema_draft_14*.png, cinema_layout_14.json), Fable 5.2 high agent.
    + 10 Nov ~21:20: corridor full set delivered (auditorium draft 14, Brief 90) and wired into auditorium-qa.html
      (QA default draft=14; arrivals walk the corridor, the door opens when they reach it). QA only.
    + 10 Nov ~21:20: lobby props blockout done (props/blockout.png, Brief 89): TV fits; claw machine only behind the
      storefront glass, jukebox only small at the snack bar's east end. Waiting for the owner's layout OK.
    + 10 Nov ~21:35, owner: props layout OK, "All three as shown". Brief 91 started: styled draft qa10/draft30-props.png.
70. Owner 10 Nov, on the props blockout picture: "i really like the style on it" (the grey clay-model look of the
    Workbench preview with dark outlines and flat colour accents). Noted only; he asked what it is, not for anything
    to be built. Possible uses if he wants: a blueprint/model view of the lobby or auditorium as its own scene or card.
    Later the same evening, offered a clean picture in that style: "yes, make one, does it have to be with no colors?"
    Answer: no. Brief 92 makes two stills of the lobby in that look, one grey and one in the scene's own flat colours
    (`style/lobby_model_grey.png`, `style/lobby_model_color.png`). Pictures only; what to use them for is his call.
    Both shown 10 Nov; asked whether he wants the auditorium in the same look: "Not now". Do not start it unasked.
71. Owner 10 Nov (~20:45): "Keep going until 72% usage, dggware is deferred for now, do 5 and then 6 but skip the
    performance check. That will be handled by another session later." (Weekly usage at that moment: 62%.) Props
    layer render on RunPod, max $2 ("Do 2"). Order: props layers -> props in the QA lobby -> golden WEOW in the
    auditorium -> corridor checks -> go live (batches 2-8, poster pack, draft 14, props; backups first) -> docs ->
    push, hosted deploy, zip. No OBS performance run in this session. DGGWare screens (L25) deferred.
72. Owner 10 Nov (~21:40): "Golden weow will also be in the lobby right? It should always arrive by bus, and the
    director should always follow this chatter when it arrives". (It has been in the lobby since batch 1.) Built
    and live the same evening: `GOLD_BUS`, `goldRide`; `?goldbus=0` turns it off.
    + 11 Nov ~01:15: the three lobby props (L18 TV, L23 jukebox, L24 claw machine) are live: pack `out10p/`,
      `?props=0` turns them off. Pushed, hosted deploy and zip rebuilt (they now also have the golden bus).
      Left of item 64/71: DGGWare screens (L25, deferred), the fly-through (corridor and props missing in it,
      deferred), the OBS performance run (another session). Owner to decide: push `memes/LIFE-IDEAS.md` or not.
    + 11 Nov, owner on `memes/LIFE-IDEAS.md`: "Push it". Committed and pushed the same day.
73. Owner 11 Nov (~19:30), with two screenshots: "the tier 5 rainbow names look scuffed, emotes appear on top of the
    cutout of the bathroom wall, aristortle's name should always appear". Then: "some emotes that are queing behind
    the peepoturtle emote get kinda scuffed, make it so all emotes can go right through the turtle ones"; "just like
    the golden weow, there should be a similar purple cabge emote" (= the purple variant of DGG's Cabge emote; owner: "it's cabge"); "i want to be able to add
    the mopping emote cpMop on the add a chatter option, but call the emote MOPPING". Built in the QA pages, the panel
    and shared/core.js + shared/room.js on 11 Nov; see PROGRESS.
74. Owner 11 Nov (~19:35), for the next Blender re-render (listed in PAGE-DRAWN-ITEMS.md, "For the next Blender
    re-render"): the page-drawn graphics made in Blender; baked reflections on outside walls, roofs and other wet
    surfaces like the street has; remove the "ABSOLUTE CINEMA" lettering on the wall right of the cinema; the
    DELIVERIES cargo gate has a building in front of it. Needs a render: waits for his go.
75. Owner 12 Nov 2026, on the re-render list (queue 74, Brief 95): "do all the blender stuff" (Fable 5.2 high); gate
    fix "A"; then "just go full do it, no need for my feedback", "skip the critique"; full render on RunPod, 5 pods,
    several workers per GPU: "Max $8". Then wire in, go live, push, deploy, zip without asking.
76. Owner 12 Nov 2026 (~20:00), with a screen recording: reflections flicker all over the lobby (the out10r light loop:
    roof frame-to-frame change 0.86 vs 0.05 before). Fix without a new render (loop rebuilt from the phases, staged as
    out10r2, Opus agent). Also: "yes render them" (the leftover page items, NOTES-95 point 7) and "replace the arcade
    machine with the claw machine" (Brief 96, Fable 5.2 high: blockout first).
77. Owner 12 Nov 2026 (~22:20): draft 33's dark claw machine: keep it dark ("2"). Hosted deploy of the flicker fixes:
    "Deploy after the final render" -> one hosted deploy after the Brief 96 render is live locally.
78. Owner 13 Nov 2026, idea for later (no action now): zoomed in, the lobby interior looks samey and washed because
    it is lit evenly and brightly by design, while the street has reflections and drops. The restroom looks better: more
    darkness and a few light spots. Future lighting pass for the lobby: darker overall, light from specific sources
    (pools under lamps, sign and neon glow, the snack bar), more contrast. Also noted: at 1440p the 4K art is pixel-sharp
    up to a 1.5x zoom (director default 1.85x); the light loop video softens most when zoomed. Owner: "I don't do
    anything" on zoom/loop quality for now.
79. Owner 13 Nov 2026: "we're not even gonna do the fly-through, so don't think about that" (the fly-through
    refresh is off the list for now). coMMMMfy Halloween version: done in shared/core.js (EMOTE_OVERRIDES).
80. Owner 13 Nov 2026, fly-through redo: "first start with the Godot stage so I can see it" (Brief 97, Fable 5.2 high);
    on the 720p capture: pan right across the audience before the screen (97b); then "Looks good" on 97b. Still open:
    corridor shell + corridor exposure lift (agent's additions), marquee board text, the Cycles port and RunPod render
    (needs a money limit).
    + 13 Nov, owner on the corridor shell and corridor exposure lift: "Keep both".
    + 13 Nov, marquee boards in the fly-through: "DINK DONK CINEMAS" (line 1; line 2 the lobby's default "MOVIE NIGHT").
    + 13 Nov, final fly-through resolution: "1080p". Cycles port and RunPod bundle (draft + final) started; the money
      limit is asked once the estimate is in.
    + 13 Nov, RunPod for the fly-through draft + final: "Max $8" (balance $12.72 before).
    + 13 Nov ~18:35, the final turned out ~$6.5-8 (measured), so $8 can't cover draft + final; owner: "Go ahead" on my
      recommended option: limit raised to $12 total, finish the draft (fresh run, MAX_HOURS 1.0), then the final.
    + 13 Nov ~19:15, owner after the Cycles draft: "Render the final" (1080p, 5 pods, MAX_HOURS 2.3, inside the $12).
81. Owner 15 Nov 2026, todo for later (no action now): movie suggestions from chat on the hosted edition too. Today they
    run on the local 18770 server only; the hosted server has no /ms/ routes, so control.html hides the "Movie
    suggestions (chat)" card there. Needs a chat source per room (docs/movie-suggestions-plan.md, "Hosted edition").
82. Owner 17 Nov 2026: DGGWare screens (L25) scrapped ("scrap that"); the arcade cabinet it was meant for became the claw machine on 13 Nov.
83. Owner 17 Nov 2026: bonsai fountain (Brief 103, draft 1 approved) goes by the snack bar in the lobby. Not now: wait for his go (blockout first).
84. Owner 17 Nov 2026: do the lobby lighting pass (item 78: darker, light from real sources, more contrast) in ONE
    render together with the bonsai fountain by the snack bar (item 83) and the art-side perf saving (NOTES-95 point 6).
    Start after the owner has gone through the rest of the open list (17 Nov review). Draft still first, critique,
    full render only on his word (RunPod: ask the money limit).
85. Owner 17 Nov 2026, hosted movie suggestions (item 81) decided: the per-room poll script the hosted panel installs
    (/dd/poll-script.user.js?k=KEY) also carries the suggestions part; by default every hosted room takes !rqmovie
    (while that room has suggestions open), and the streamer can enter their name in the control panel so
    "@name Title" works too. Do after the 17 Nov review of the open list. DONE 17 Nov 2026: live everywhere (poll script 0.6).
86. Owner 17 Nov 2026: the like-for-like full-house auditorium measurement is scrapped; he will ask for a new performance pass himself later.
87. Owner 17 Nov 2026: fly-through stutter check (Codex: 7 frames over 40 ms in one run), a multi-hour soak (long GIF
    emotes vs the picture cache) and the marquee 60 fps clean-up all wait for the performance pass he will ask for later.
88. Owner 17 Nov 2026: the bridge (obs-bridge.js + hosted shim) removes its own leftover warm-up items when it starts
    (auditorium source at canvas width + 400 px in a scene other than DinkDonk Cinema). Do right after the 17 Nov review.
89. Owner 17 Nov 2026: the one-OBS-source idea (lobby + auditorium on one page / wrapper, 9 Nov) is scrapped.
90. Owner 17 Nov 2026, on draft 35 (Brief 104): "Yeah, it is too subtle. So crank it up. It really needs to be
    noticeable." -> draft 36 with the critique fixes, pushed much further (darkness, contrast, pools obvious at a glance).
    + Same day, new decision: the dark look becomes a SECOND lobby option, not a replacement: "On the lobby control panel,
      there will be a setting to have the normal lobby, and also a setting to have this gamer lobby that we are developing
      right now." The current lit lobby (out10s + layer packs) stays as the "normal" lobby; the dark one ships as its own
      art pack beside it; a lobby setting in the control panel switches between them (local and hosted, persisted like
      the other scene settings). Panel/page work after the art is approved. Open: is the fountain in the normal lobby
      too (needs a re-render of the normal pack as well)? Ask the owner when the full render is planned.
    + 17 Nov, owner on the fountain in the normal lobby: "No, the content is just be on the new render. It doesn't
      make sense to also do it on the other level because it's too expensive to render it again." -> fountain (and all
      Brief 104 content) only in the gamer lobby pack; the normal lobby is not re-rendered.
    + 17 Nov, owner approved draft 37 (gamer lobby, magenta/cyan) for the full render: "alrighty go ahead". RunPod; money
      limit proposed $6, to be confirmed before any pod starts. New pack out10t/ beside out10s.
    + 17 Nov, RunPod limit for the gamer lobby render: "Yes, $6" (test MAX_HOURS=0.5, final 1.2).
91. SCRAPPED 25 Nov 2026 (owner: "Scrap it", it costs money). Was: recreate the lobby cat with image-to-sculpt
    (https://github.com/gokayfem/image-to-sculpt). It is a skill for coding agents that turns one image into a 3D
    sculpt checked against that image: generated side views are registered and screened, one view is held out, every
    pass is recorded, and Blender replays the build (turntable, .blend, GLB/OBJ/STL).
    - Today's cat: `roxy3d/roxy_cat.blend`, rendered by `render_cat_pass5.py` and packed by `package_cat_pass5.py`
      (Pass 5, 2 Nov). The page needs the sheets sleep, sit, stretch and the four walks, 1x and 2x (docs/lobby.md,
      "Jannies, janitor, cat").
    - The tool gives a static sculpt only: the new cat still needs a rig and the same animations, rendered from the
      lobby camera with the same lighting, as before.
    - Needs a fal API key (FAL_KEY, about $2 per case; asks the money limit first, key never in files), Python with
      numpy/scipy/scikit-image/Pillow, Blender 5.2+ and ffmpeg. Read the skill's code before installing it.
    - Open: which picture to start from (Google Images search of his wording first, or his own image).
    - Usual art workflow: one draft still first, Opus critique, full render only on his word; Blender work by Fable.
92. Owner 28 Nov 2026: one lobby. The moody lobby is the lobby; the normal lobby and the panel's Lobby look are
    retired; the BRIDGE OUT sign goes. DONE 28 Nov: live everywhere (5c2a6909); the board's body leaves the art with
    the next lobby render (item 94).
93. Owner 28 Nov 2026: a Moody look for the auditorium, made with the Astra design workflow (research, ImageGen,
    Blender); he compares it with today's auditorium before anything goes live. Astra job 02, drafts in
    roxy3d/aud-moody/.
    29 Nov 2026, owner picked: Blender draft 02 = LIGHTS-UP state, draft 03 (concept 03, practical lights only) =
    LIGHTS-DOWN state of the moody auditorium (same geometry, only the lighting differs). Polish later (review
    points in review-moody-aud-draft03.md: right curtain folds, less violet sconce wash, warmer rear landing, softer
    corridor pools; the page must not stack its own lights-down dimming on draft 03). Production renders, layer
    packs and page wiring wait for the owner's word.
94. Owner 28 Nov 2026: everything static the page draws should be made in Blender, "so they look like the rest of the
    scene", with animations like the doors (example: the poll screen's roll-out/roll-in and its projector). Audit of
    the list: roxy3d/lobby-items/page-drawn-audit-28nov.md. Astra job 03, stage A = poll screen + projector (LIVE everywhere 29 Nov, out10tpoll).
95. Owner 29 Nov 2026: "the scenes are flickering when zooming in and out, and changing brightness" (both rooms, while
    he streamed). Test it AFTER he stops streaming (he says when): reproduce in the portable QA OBS and headless Edge
    with real chat at 60, 30 and uncapped, wide <-> close zooms in both rooms and the auditorium lights down/up (also
    zooms during the fades); then bisect against today's changes (Blender poll screen 33d80c00, lobby items db651e92,
    retired packs e6cc8643, auditorium draft 15 24ee91e6; backups in backups/2026-11-29-*) and the cinema filters.
    Fix the cause without lowering the render resolution; compare before/after at wide and close framing.
96. Owner 20 Dec 2026 ("you don't have to do this right now"): some emotes show at about half size because they are
    too horizontal (wide emotes fitted by width); make them read as big as the other emotes. 3D world, both rooms.
    (Spoken; he said "the partner and emotes", meaning to be confirmed.)
97. Owner 20 Dec 2026: zooming in on the lobby sometimes breaks the street marquee's layering and its transparency.
    Reproduce with real chat at several zoom levels, find the cause (draw order / blending), fix without lowering the
    render resolution, compare wide and close.
98. Owner 20 Dec 2026: remove the cardboard cutout (standee) in front of the jukebox in the lobby. He says he asked
    for this before and it never happened (no earlier queue entry found). 3D world: check whether it is in
    `p63/lobby.glb` or drawn by the page (cinema-3d.html `standee(...)`, `glStandee`), and take it out without
    leaving a hole or a baked shadow.
99. Owner 20 Dec 2026: the golden glorp doesn't glow as much as the golden WEOW; compare the two in the 3D world
    (both rooms) and make glorp's glow as prominent. Golden looks: `GOLD_X` in cinema-3d.html and
    three-aud-life.js (WEOW = tint, glorp = its sheet's gold cell at x 166), aura in three-aud-cards.js.
100. Owner 20 Dec 2026, from the review of the old list: bring item 24 (living windows) to the 3D world. Every
    neighbour building's windows get occasional life, never all at once and never on a short loop: lights switching
    on/off and staying changed, a flickering bulb, TV glow changing colour, a silhouette walking past behind the
    curtain, a curtain moving, a cat on a sill, someone smoking at a window (ember), a party window with coloured
    light. Only lights on/off and a TV exist today. Visual work: Astra's (design workflow), Claude wires it in.
    The same review: the other old leftovers don't matter (owner): items 48, 62, 65 (the canvasser), 70 and 87 are
    dropped.
101. Owner 20 Dec 2026: during the auditorium screen shots (T1/T2/T3, the shots where the cinema screen fills about
    three quarters of the frame and the audience's emotes sit along the bottom), the regular chat bubbles should
    still show, more subdued: at most two or three at a time. Today a shot turns bubbles off (`shotsActive` in
    shared/three-aud-life.js, "no glow/beam/dust, no bubbles"). Check every shot that shows the audience.
    STATUS 20 Dec 2026: 96, 97, 98, 99 and 101 LIVE everywhere; 100 stage 1 draft delivered
    (roxy3d/three/p92a/08-living-windows.png, local), waits for the owner's pick.
102. Owner 20 Dec 2026 ("fix that, not yet tho"): the director's zooms in the lobby lag (3D world). Not started; wait
    for the owner's go. When it starts: short uncapped tour (`?fps=0`, real chat, 2-3 min) with repeated director
    zooms wide <-> close, GPU ms per frame from `roxy3d/three/p82/tour.mjs`, profile what spikes during the moves
    (texture uploads, canvas resizes to devicePixelRatio x zoom, sprite/emote redraws), fix the cause without
    lowering the render resolution, compare wide and close before/after. Visual perf work: Astra's job (20 Dec rule).
103. Owner 20 Dec 2026 (queued, "add all of this to a queue"; not started): the chatter the director zooms in on and
    follows should always have their name showing. Both rooms. Lead (lobby, cinema-3d.html ~4165): `nameWant`
    already includes `director.follow?.w === w`, but `!w.bub` and `w.alpha > 0.3` still hide it (while they talk the
    name only heads the bubble), and showNames() ranks the followed one first (~4213). Check the auditorium's follow
    and name code too; keep neighbours' names from printing on top of it.
104. Owner 20 Dec 2026 (queued; not started): a general bug makes things flicker when the fps drops or the page lags;
    example: chat messages (bubbles) flicker. 3D world, both rooms. Likely frame-time dependent show/hide or fade
    logic (a big dt overshooting a clamp, or a toggle that flips back and forth between frames); find the cause, not
    one symptom. Reproduce under real load (uncapped and capped), compare with 95 (flicker while zooming) and 102
    (zoom lag), which may share it.
105. Owner 20 Dec 2026 (queued; not started): the control panel's Weather > "Extra rain" dropdown ("Follows the
    weather") does nothing. Turn it into a snow choice with several kinds of snowfall, including a heavy snowstorm
    (blizzard). Lead: the Christmas pack sets WINTER (cinema-3d.html ~898, "no rain-only page effects"), so the rain
    setting likely has nothing to drive. Research real snowfall kinds first (Google Images of the owner's words);
    the snow look is visual work (Astra), the panel wiring is Claude's. Both rooms where snow shows.
106. Owner 20 Dec 2026 (queued; not started): rework the walkers' (emotes') pathing so it is smarter and they don't get
    stuck so much. Keep the same pace, timing and behaviour as now; only the routing gets better (getting around each
    other and props, not freezing in crowds or at doors, gates and seats). 3D world, both rooms. Start by catching
    real stuck cases with real chat (room record: /ctl/room-state, /ctl/room-roster) and finding why each one sticks;
    fix causes. Code work (Claude); check the room record and a screenshot before/after.
107. Owner 20 Dec 2026 (queued; not started): some animated emotes don't animate in the 3D world, e.g. DINKDONK and
    catJAM. Check those two, then go through every animated DGG emote (the emote list's animated ones) and list
    which ones play and which don't, in both rooms (walkers, bubbles, T1/T2/T3 shots). Note: sleeping walkers are
    still on purpose (emote-sleep.json, closed eyes, no animation). Find the cause, fix all failing ones at once.
108. Owner 20 Dec 2026 (queued; not started): the snow clumps on the road (lobby street) look a bit fake; make them
    look more natural. Visual work (Astra, design workflow): research photos of real snow on a city street (piles at
    the curb, slush in the tyre tracks, dirty grey edges), draft, then Blender in the lobby's camera and lighting;
    check whether the clumps are in the lobby pack or drawn by the page first.
    STATUS 20 Dec 2026 (later): 100 LIVE everywhere (owner: "Build as drafted"; Astra job 93, Opus review PASS).
109. Owner 20 Dec 2026 (queued; storyboard approved, roxy3d/storyboard-109/ local; WAIT: the owner says when to start;
    Astra builds it, owner: "of course astra will do this"): **City view** in the lobby.
    A toggle on the control panel's Lobby card zooms the camera out so much more of the city shows; the lobby stays in
    the middle at about 5% of the screen (owner, later the same day: "maybe a bit more, like 5%";
    first said about 10%). The zoom-out stays until it is toggled off ("the zoom out stays, it's like
    a toggle on the control panel"); it is not a timed director shot. Storyboard: wide shot (lobby ~65%) -> smooth
    pull back (3-4 s) -> City view held -> toggle off pushes back in to the wide shot. Camera: the lobby camera is
    orthographic, so the view's `height` grows about 3.6x from today's wide (`rig.flyTo` in shared/three-model.js already animates
    it); Claude does the panel toggle, camera and director handling. City: the lobby GLB has only a thin skyline strip
    beyond today's frame (NOTES-65: a close roof angle shows its edges), so roughly 13x more ground has to be built
    (blocks, roofs, streets, traffic, lit windows, snow), cheap enough for a full screen of city. Visual work (Astra,
    design workflow): labelled box blockout from the City view camera first, styled draft after the owner approves
    the layout, then Blender. Director (owner 20 Dec 2026, "Pause follows"): while City view is on, automatic and
    queued follow shots pause; they resume after the toggle goes off.
    STARTED 20 Dec 2026 (owner: "Start"), branch city/view (worktree ../standby-city). Zoom changed after the first
    check: at 0.28 of the wide shot the lobby "looks way too big, like it takes one whole block"; now 0.14 by default
    ("that size looks fine") with a "City view zoom" slider on the Lobby card (0.08-0.5). The lobby is one building in
    a real-size city block. Chat bubbles are hidden in City view (owner: "the chat bubbles need to be hidden"); they
    fade back in when it goes off. Camera, slider and bubbles done by Claude; Astra job 97 builds the labelled box
    blockout.
    Layout (owner, after the first labelled blockout): "diverse buildings, like the top right should be like half of
    downtown with tall buildings and such, maybe the bottom more residential, and the rest just like astra was planning
    it"; "the lobby street is not a main Ave ... the city can have that but this street is a simple not so transited one"
    (the main avenue goes elsewhere in the grid).
    Round 2 blockout (city109/10-districts-labelled.png): owner "Approved except for the bottom half, it's too
    monotonous, have some variation some buildings, variety instead of just houses" (round 3 = bottom half only).
    Round 3 (city109/13-neighborhood-labelled.png, one residential neighbourhood lower left): owner "Layout approved,
    now astra should make 5 image gen drafts of how the final version would look and I pick one."
    Round 4 (city109/20-24 drafts, 25-drafts-sheet.png): owner 21 Dec 2026 "I like 2" = draft 2 Blue Hour (moonlit
    blue snow, sparse traffic, warm porches). Round 5: Astra builds Blue Hour in the page (shared/three-city.js).
    Round 5 result (city109/50-55): owner 21 Dec 2026 "approved but the ligting coming from the windows need to match the
    lighting of the windows from the lobby scene, also, need street lights, Also vehicles! more life to the city!"
    Round 6: Astra, window light like the lobby's living windows, visible street lights, traffic and parked cars, life.
    Round 6 result (city109/62-72; built when the page loads, City view 10.0 ms GPU/frame vs wide 12.6): owner 21 Dec 2026
    "more variety to the high rises on the top right, more street signs, more advert boards, all of this with the idea
    of it not looking to monotonous". Round 7: Astra.
    Round 7 result (city109/90-94; City view 10.1 ms GPU/frame): owner 21 Dec 2026 "the city still looks kinda blocky and
    low poly, research ways to make it look better without increasing the polygon count that much, also on this view
    the ceiling of the whole dinkdonk cinema needs to be covered so i'ts not a single cutout that stands out so much".
    Round 8: Astra (research + build; roof over the cinema only in City view).
    Round 8 result (city109/120-123; 10.6 ms GPU/frame): owner 21 Dec 2026 (screenshot of the roofed cinema) "the street
    from the lobby does not match the rest, the rest should accomodate so it matches what the lobby has, atleast that
    nearby section of street". Round 9: Astra, city streets near the lobby continue the lobby street's look.
    Round 9 result (city109/140-142): owner 21 Dec 2026 "damn i really like it, one more additional pass for it to be more
    lively, get sims city as a reference, when you zoom out you also see like planes going in the sky, as an easter egg
    you can also add a flying saucer, the same one as in sim city 4 would be nice. Also the way cars look and stuff".
    Round 10: Astra. SimCity 4 is a look/liveliness reference only; the saucer and cars are our own designs in that
    spirit (no copied game art in a public repo).
    STATUS 21 Dec 2026 (Claude): owner "ship it" -> LIVE: city/view merged into main (Blue Hour city, lobby-matched
    windows, lamps, traffic, towers, signs, billboards, cinema roof, matched streets, planes, helicopter, ?ufo=1 saucer);
    the city is built and warmed behind the loading card (?citypre=0 = lazy). City view 10.9 ms GPU/frame vs wide 12.6.
    Next: perf passes for the lobby and City view (owner).
    STATUS 20 Dec 2026 (Claude): 103, 104, 105, 107 and 108 LIVE everywhere; 106 built but not proven (branch
    wip/owner-106-pathing); 102 waits until the others are final.
    STATUS 20 Dec 2026 later (Claude): 106 shipped as built on the owner's word ("just ship it ... I'll check how it
    works when I test it myself"): lobby walkers step round people at the same pace, auditorium guests standing still
    don't hold the line. ?walkfix=0 = old behaviour. A/B was not conclusive (held 42%->35% once, 43% vs 41% once).
110. Owner 20 Dec 2026 (screenshot, close zoom on the street by the sidewalk; not started): the new road surface from
    Astra job 94 looks blocky and smeared up close, like a stretched low-res texture (brown/grey mosaic streaks),
    and the slush chips read as flat white cut-outs lying on it. Make the wet asphalt hold up at the director's close
    zooms (finer detail, no visible blocks or stretching) and give the chips some thickness and soft edges. Visual
    work: Astra, same session as job 94 (shared/three-lights.js street shader, shared/three-model.js slush).
111. Owner 20 Dec 2026 (screenshot roxy3d/three/p94a/owner-roof-santa.png in ../standby-astra94; not started): the
    rooftop Santa with his sleigh and reindeer (on the roof behind the DINK DONK sign) is drawn over the falling snow:
    the flakes go behind him. They should fall in front. Same for the snowman on the street. Check every outdoor
    page-drawn actor (train, icicles, roof Santa, snowman ...) against the snowfall's draw order and depth.
    Owner, later the same day: the same with the lobby cat and with every walker/emote: "everything is on top of the
    snow". Snow that is nearer the camera must cover whatever is behind it (sprites, emotes, the cat, names stay
    readable). (The flakes over the lobby carpet in the standee screenshot are fine, owner: that snow falls outside,
    in front of the entrance glass.)
112. Owner 20 Dec 2026: one more snowfall kind, "Blizzard" (or "Heavy blizzard"): the Snowstorm he likes, but with
    about 200% more of the fog/haze the storm puts on the street, and that fog everywhere outside, above the
    buildings too, "when you can barely see like 2 feet ahead of you". Panel: Weather > Snowfall gets the new choice.
    Visual work (Astra, after queue 110), lobby wide and close zooms; keep the room readable inside the glass.
113. Owner 20 Dec 2026 (screenshot roxy3d/three/p94a/owner-tree-dark-branches.png in ../standby-astra94; not
    started): the lobby Christmas tree, close zoom, has flat black branch shapes sticking out on its left side (no
    texture or light, hard stair-step edges) between the lit branches. Make every branch look like the rest of the tree
    (needles, lit like the others) at close zoom. Visual work, Astra, in the batch with 110-112.
114. Owner 20 Dec 2026 (screenshot roxy3d/three/p94a/owner-stall-graffiti.png in ../standby-astra94): the restroom
    stall graffiti ("YEE NEVA LOSE" crossed out, "PEPE WINS") stays floating in the air when the stall door opens. It
    must be painted on the door and swing with it. Astra batch.
115. Owner 20 Dec 2026 (screenshot roxy3d/three/p94a/owner-hall-door-dots.png): the screen-hall doors' decorative
    light dots stay floating when a door opens; only the leftmost door's dots move with it. Every door's decoration
    must swing with its door. Astra batch.
116. Owner 20 Dec 2026 (screenshots owner-6.png, owner-7.png in ../standby-astra94/roxy3d/three/p94a/): the rooftop
    billboards have stray vertical lines: "IT'S JUST BUSINESS" several, "NOTHING BURGERS" one. Remove them (seams,
    texture edges or lamp arms, whatever they are) without changing the billboards' look. Astra batch.
117. Owner 20 Dec 2026 (screenshot owner-8.png): remove the cardboard cutout standee in the lobby by the queue ropes
    (dark silhouette, "MIDNIGHT" at the foot): "it doesn't really serve any purpose. It doesn't look good." Like queue
    98: no hole, no baked shadow left. Astra batch.
118. Owner 20 Dec 2026 (screenshot owner-aud-wall-lines.png in ../standby-astra94/roxy3d/three/p94a/): the
    auditorium side wall's thin vertical lines (wall panelling behind the garland) flicker while the camera moves.
    He thinks the lines are on purpose. Keep them, stop the shimmer during moves and zooms (likely the baked texture
    seen in motion: owner decision 1, plates at rest, baked textures while moving; mipmaps/anisotropy or a softer
    bake), wide and close, no lower render resolution. Astra, after job 95.
    STATUS 20 Dec 2026 (Claude): 110-117 LIVE everywhere (Astra job 95, Opus review PASS, one fly-through checked).
    118 next for Astra. Joining the rooms through screen door 1 has its own session, waiting for the owner's go.
    STATUS 20 Dec 2026 (Claude): 118 LIVE everywhere (Astra job 96, Opus review PASS).
119. Owner 20 Dec 2026: he likes Blizzard but it is "too monotonous": the same haze over the street, the roofs and
    everything. It should differ by terrain (street vs roofs vs the rest). Astra makes 5 drafts of how Blizzard
    could look on the lobby scene; the owner picks one before anything is built.
    Owner picked draft 03 "Wind-carved" ("I like 3"); Astra job 99 builds it.
    Owner 20 Dec 2026 (going afk): "only pass when it looks almost exactly like the imagegen and ship it". Review bar
    for job 99: the built Blizzard must look almost exactly like draft 03 (scene geometry and signs stay as live).
120. Owner 20 Dec 2026: "you will only leave 3 weather effects, the normal snow, the snowstorm and the blizzard, the
    rest should be removed". Weather > Snowfall offers exactly Snow (today's Steady snow), Snowstorm and Blizzard;
    Light flurries, Big wet flakes, Follows the weather and Off go. Saved panels holding a removed value fall back
    to Snow. Claude, after job 99 is merged.
    STATUS 20 Dec 2026 (Claude): 119 (Blizzard = draft 03 Wind-carved, measured within 3 RGB levels of the draft) and
    120 (Snowfall: Snow, Snowstorm, Blizzard only) LIVE everywhere.
121. Owner 21 Dec 2026, on Blizzard: "its really good, only thing to change is that the snow feels like it's lit up by
    a full moon, really bright, turn it down like 50%". Claude.
    STATUS 21 Dec 2026 (Claude): Blizzard snow and air dimmed (roofs and street ~0.6 of before on screen, streaks
    half); LIVE everywhere.
122. Owner 21 Dec 2026, on the Blizzard wide shot (crop: roof/ground snow beside the DINK DONK sign): "the snow streaks
    look kinda way too much, any way to tone them down via like just making the difference between the dark and light
    part less prominent instea of doing an expensive remodel?" = lower the light/dark contrast of the wind-carved snow
    ripples (shared/three-snow.js windCarving, `lit`/ridge shading), no geometry change. Claude, after Astra job 100
    part 2's GPU timing (so the test browser doesn't skew it). More Blizzard notes from the owner may follow.
123. Owner 21 Dec 2026, on the Blizzard falling snow (queue 121 had halved the falling streaks' brightness): "ah so the
    snow falling did change? can it be switched back, made 50% more instense? That does not just mean making it 50%
    more but also adding the streak or blur effect that it has, turbulence, etc" = falling snow back to its original
    brightness (roofs, street and air stay dimmed as in 121), then about 50% more intense overall: more flakes and
    streaks, longer motion-blur streaks, more turbulence and gusts. Astra (with 122), after job 100 part 2.
124. Owner 21 Dec 2026 (screenshot of the hosted control panel's Camera card): City view "should be on the camera zoom
    section" = move the City view switch and the City view zoom slider out of the folded Scene settings (Look) onto the
    Camera card, next to the zoom controls (Shot / Director, "Follow zoom"), Lobby only. Code: Claude (control.html,
    shared/settings.js `card` like the other card settings); same setting keys, so screens and saved values keep working.
125. Owner 21 Dec 2026 (screenshot of City view in Blizzard, roxy3d/city109/owner/blizzard-cinema-out-of-place.webp in
    the city worktree): "on the blizzard mode the cinema still looks way out of place" = in Blizzard the city whitens
    under the snow and veil, but the cinema block (its City view roof, brick facade, the lobby's dark neighbouring roofs
    and the street) stays dark and warm, so it reads as a pasted patch. Astra, after job 101.
126. Owner 21 Dec 2026: "the zoom in and zoom out from and to the city should be slower, also give me a setting on the
    control panel to control this speed" = City view move time setting (seconds), slower default, on the Camera card
    with 124. Claude.
    STATUS 21 Dec 2026 (Claude): 124 + 126 LIVE everywhere (bb5c4206): Camera card "City view" group (on/off, Zoom,
    Move time 2-20 s, default 8 s, measured 8.4 s out; 3 s setting = 2.9 s back). 125: Astra job 102 running.
    122 + 123: Astra job 101 done on branch blizzard/101 (3efa4901), waits for the owner's look.
    STATUS 21 Dec 2026 later (Claude): owner "Ship both" -> 122, 123 (job 101) and 125 (job 102) LIVE everywhere
    (main b885b91b).
127. Owner 21 Dec 2026, on Astra job 104's ranked loading ideas (roxy3d/three/p82/RESULTS-104-loading.md): "dont like the
    auditorium thing, the rest is fine" = do NOT build the auditorium-first path (rank 1); build the others where they
    measure a gain: City prime after reveal without a first-pull hitch (2), scenery images prepared in batches during
    shader warm-up (3), native GPU-compressed texture alternatives (4, changes art files: approved, staged pack with
    SHA-256 manifest, backup, promote), and the small ones (6-12) that measure a gain. Astra job 105.

    STATUS 21 Dec 2026 (Claude): Astra job 105 done, owner "Ship everywhere" -> LIVE everywhere (main 7da03140): BC7
    texture copies (2-4), scenery prepared during the shader warm-up, City view built after the room appears. First
    visit 37.2 -> 26.1 s, repeat visit 22.2 -> 13.2 s (medians, 24 matched pairs). Auditorium-first path not built.

128. Owner 22 Dec 2026: try Opus 5.6 against Astra in Blender. "astra still should do the imagegen step, but then now we
    will decide wheter you or them does tghe final blender render from that imagegen. First, think of 5 objects that
    could be added either to the city lobby or auditorium and task astra to generate iamgegen, after that show them to me
    and i pick". Astra job 108 makes the five concepts (pinball machine, subway entrance, cocoa cart, snowplow, janny
    cleaning cart) in ../standby-props108. The owner picks one, then decides who builds it in Blender.
    STATUS 22 Dec 2026 (Claude): five concepts done (Codex session 01a29ced-db94-7873-a12f-d7484f8dc331, pictures in
    ../standby-props108/roxy3d/objects108/, notes NOTES-108-object-concepts.md there). Opus review: all PASS WITH FIXES,
    all fixes are for the build: fit each object to the live room, pinball and plow about 20% smaller, cocoa cart about
    30% smaller, subway narrower, janny cart clear of the front seats. Owner picked two: "let's do two, the janny cart on the auditorium and the subway entrance on the lobby scene". Claude and Astra (job 109, ../standby-astra109) each build both in Blender from the same files; the owner compares.
    STATUS 22 Dec 2026 (Claude): both builders finished both objects (Astra: Codex session
    01a29d25-8a16-7f53-801b-bd43dc3a13ac, ../standby-astra109/roxy3d/objects109; Claude: ../standby-props108/roxy3d/objects108,
    comparison sheets in compare/). Blind Opus review: Astra's version is the clear winner for both. Its fixes: warmer globes and
    stairwell, calmer orange step edges; cart moved to the open floor (concept spot) with a darker contact shadow.
    Claude's branch astra/job108 has the page code (shared/three-props.js: baked props, hole in the paving, arrivals from the
    left come up the stairs), tested with real chat in both rooms, uncommitted. Not done: BC7/KTX2 copies, room-cut and
    room-wide rebuild, performance, night weathers, lights down. Owner, 22 Dec 2026: "Your both" = Claude's versions go into the rooms, with the review's fixes first.
    DONE 22 Dec 2026 (Claude): both LIVE everywhere (main 285ff707). Astra: cart PASS, subway PASS in the second round.

129. Owner 22 Dec 2026, on the City view zoom ("would you rework this or think it's fine?" -> "queue it"): rework only the shape of the
    move. Now a damped move in log zoom: fastest at ~1.2 s and 80% done at ~3.7 s of the 8 s Move time, then a long creep. Instead ease
    in, peak halfway, ease out, and arrive exactly at Move time. Keep the proportional (log) zoom, both panel settings, the smooth
    turnaround when switched off halfway, and the hand-over to the room's own zoom near 1. `stepCamera` in cinema-3d.html. Test copy
    first, stills or numbers to the owner. Claude. **DONE 22 Dec 2026**, live everywhere (fa5857de).

130. Owner 22 Dec 2026: "Also queue up a review by you of the snow that's on top of the marquee". Claude looks at the snow on the street
    marquee (CanopySnow, CanopyDrift, WinterCanopy; `shared/three-winter.js`) in Snow, Snowstorm and Blizzard, wide and close, and
    tells the owner what it would change and why. Review only: no change to the snow until the owner says so. After 129.
    Reviewed; owner's choice: redo it "for blizzard only". **DONE 22 Dec 2026**, live everywhere (fa5857de). Snow and Snowstorm unchanged.

131. Owner 22 Dec 2026, on Blizzard: "changing how the snow switches from fast to slower on the blizzard weather effect, it's kinda too
    abrupt, if it changes at all it should be WAY more subtle". The falling snow's speed (gusts and lulls, from queue 123,
    `shared/three-snow.js`): make the change far smaller and slower, or keep one steady speed. Never a visible switch.
    Owner, later the same day: "ideally the blizzard should be most of the time at the high speed that it has now and barely slow down
    every once in a while" = today's top speed is the normal speed; now and then a small, slow dip, no more. (Today `gust` swings the
    rate between about 2.2 and 5.8 every few seconds, line ~696-703.) Weather is Astra's area (AGENTS.md); a different Astra session
    judges the motion. After 130.
    **DONE 22 Dec 2026**, live everywhere (fa5857de): top speed about 89% of the time, a 10% dip about once a minute.

132. Owner 22 Dec 2026, on stills of the auditorium hallway in the transition next to the auditorium view (both lights up): "make the
    transition hallway look like the auditorium one", "so queue that". Same dim pools of light round the two wall lamps, dark olive
    floor, deep green lower panel; the right wall, end wall and ceiling (only there during the flight) in the same gold over green
    instead of flat gray-teal. Lights up and down, both directions, no jump at the lobby door or at the handover to the auditorium view.
    Cause (read, not changed): `shared/three-flight.js` raises the exposure to +1.5 stops in rows ~1060-1200 and +1 after, the
    auditorium view runs at 0; the extra walls are `lining()` with gray-teal base colors. Stills:
    `../standby-props108/roxy3d/objects108/hallway/`. Astra judges the match (transition: portable QA OBS recording, design.md).
    After 131.
    **DONE 22 Dec 2026**, live everywhere (14e325f0).

133. Owner 22 Dec 2026: "on the transition, when the camera starts looking at the auditorium seats towards the final part of the
    transition, i saw some frame drops, so queue up examining that too". Examine first: frame times and GPU ms per row from the tunnel
    exit to the handover to the auditorium view (rows ~1260-1600 of `shared/three-flight.js`), full house and few guests, first
    flight and later ones, lights up and down, uncapped and at 30 fps; report the cause to the owner before changing anything.
    To check first (not measured): the hall's view cut is off while a flight runs (`cuts.aud` only works with the still room camera,
    three-model.js `draw`), so all 1.13 million hall triangles draw instead of 0.57; also the seated crowd's cards, the exposure
    and grade change, and the handover itself. Owner: seen in a browser, not
    OBS, and "it did happen on the later ones too i think", so not only a first-flight load: test repeated flights in a normal browser.
    Visual performance is Astra's area. After 132.
    Cause (Astra job 113 and Claude agree): the "In the audience" slide repainted the 1920x1080 house screen up to 15 times a second. Owner:
    "can we just not display those names while the transition is going?" **DONE 22 Dec 2026**, live everywhere (923762b4).

134. Owner 22 Dec 2026, on the City view at zoom 0.08: "on this zoom out distance, they don't show at all" (the cars); show them slightly
    dimmed; "also check some streets that dont seem to have any cars at all, also increase by 50% the amount of planes and helis".
    **DONE 22 Dec 2026**, live everywhere (287596d2).

135. Owner 22 Dec 2026 (dictated), on the JANNY cart of queue 128: "I want to do that functionality [...] that this is like a moving
    car, so janitors, people that are spawned with the mopping emote, can push it around the auditorium and the lobby and clean. They
    clean around, they push it to another area, they clean that area, stuff like that." Not started. Today: the cart stands still in
    the auditorium (part of the 3D hall, `three-props.js`; `roundCart` and one keep-out in `three-aud-life.js` steer jannies round it), the
    lobby has none, and MOPPING chatters (jannies) mop on their own in both rooms. To settle first: one cart per room, or one that
    travels through screen door 1; who pushes when nobody wears MOPPING.
    **DONE 23 Dec 2026**: one cart per room, pushed by the jannies (mods who write in chat); nobody pushes when no janny is in.

136. Owner 22 Dec 2026: "Can we also get more vehicles that go though the road in front of the cinema"; 23 Dec, of the twelve concepts: "start all", and "I also want you
    to rework the current vehicles". **DONE 23 Dec 2026** (Brief 125, Astra job 126).

137. Owner 23 Dec 2026: "i still don't like how the blizzard and snowstorm snow kinda fluctuates in speed" (after 131). Both at one steady speed. **DONE 23 Dec 2026.**

138. Owner 23 Dec 2026: Buddies "don't like how they look on an user, try to remake it using pictures of the original plushie from the internet"; emotes that flip to and fro near others; stuttering
    reflections in the vehicles' windows; default of "Crowd limit outside" 40. **DONE 23 Dec 2026.**

140. Owner 23 Dec 2026: "you will make a new event, kind of a cataclysm event, everything starts shaking, fissures open on the street outside the lobby and swallow some cars, smoke and some lava [...]" (full words in
    `cataclysm140/IDEA.md`). First our expansion and ImageGen concepts, labelled, for the owner to criticize. Astra job 140, branch event/cataclysm.
    STATUS 24 Dec 2026 (Claude): built over night after the owner's "let's keep going" and his order of 23 Dec (passes, then performance). Reviewed (Astra 140d-f, three code reviews), documented in
    `docs/cataclysm.md`, pictures in `cataclysm140/result/` (local only). Owner 24 Dec 2026: "Ship it everywhere". **DONE 24 Dec 2026.** It has no sound.

141. Cataclysm, fixes after the owner's look at the live version (24 Dec 2026). Owner: "you can start, take your time, verify and re verify, take astras opinion too as always". **DONE** 24 Dec 2026, live everywhere ("ship it everywhere, included github, also update the github landing page").
    - a. Lobby, marquee: "you could also make the marquee still be functional but kinda crooked and almost about to fall". (The showtimes sign over the entrance: still lit and changing, hanging askew.)
    - b. Lobby, DINK DONK sign: "the dinkdonk sign is not lit up but the animation of the emote there still works which shouldnt". The emote on the dead sign stands still and dark too.
    - c. Lobby lights: "every once in a while the lobby lights kinda flicker but never come back". While it stays wrecked, until Repair.
    - d. DINK DONK sign: "also the same with the sign". It tries to come on now and then and dies again; its emote only with it.
    - e. Lobby, aftershocks: "The lobby, after the cataclysm settles, should also shake every once in a while". From second 92 until Repair; follows the shake setting (`quakeshake`).
    - f. Lobby, bathroom: "also add something to the bathroom, this you have free range, it could be destoyed, it could be flooded, some of the pipes burst, whatever, be inventive".
      First idea (Claude, not decided): a pipe bursts in the wall and sprays, tiles drop off, a stall door hangs from one hinge, toilets shoot up like geysers one after another, the floor floods and the water runs out under the door
      into the lobby with toilet paper and a rubber duck floating on it. Whoever is in a stall runs out. An aftershock (e) sets the geysers off again. In Repair the water drains in the dark. Clean water only.
    - g. Lobby, helicopter: "every once in a while a military helicopter zooming by really fast, with lots of motion blur". New 3D model (photo research first, design.md).
      Idea (Claude, not decided): low over the roofs, its downwash whips up snow, smoke and embers, a searchlight sweeps the wreck once; a different direction each time. Only during the event, from about second 60 until Repair.
    - h. BUG, lobby, broken glass: "the glass thats broken on the front of the lobby kinda flickers". Screenshot (local): worktree standby-cataclysm, `cataclysm140/owner-141/glass-flicker.png`. The shards on the sidewalk show fine stripes there,
      as if they lie in the same plane as the ground (guess, not checked).
    - i. BUG, flight from the lobby to the auditorium: "there's this smoke flicker". Not looked at yet; check the way back too.
    - j. Auditorium, more damage: "the cinema needs way more destruction".
      Ideas (Claude, not decided): rows of seats torn out and tipped over, the floor split open across the rows, a second hole in the screen wall, wall panels and speakers hanging by their cables, a burst pipe, small fires, more dust. The room
      still stands, the film keeps playing, people still have somewhere to be. A labelled blockout for the owner first (design.md).
    - k. Auditorium, light on the damage: "the lightning on the distruction needs to look better, like look this part of destroyed wall, the lighting looks homogeneous and fake". Screenshot (local): `cataclysm140/owner-141/hall-wall-light.png`.
      Seen in it: hole, planks and rubble are all equally bright, no shadow under the rubble or inside the hole, no red falloff from the lamps beside it. Goes for the new damage in j as well; look at the lobby's broken houses too.
    - l. Auditorium, hallway: "after the transition to auditorium, the hallway should be destroyed, like an small event that gets triggered after the transition, and new emotes only come in via the emergency exit".
      Idea (Claude, not decided): a few seconds after the flight lands, a jolt, the hallway's ceiling and walls come down and block the double doors in a cloud of dust; whoever is still in it runs into the room first. Once per cataclysm, then it
      stays blocked until Repair. To solve: the start has to be shared by all screens of a room (server), and people who leave need the emergency exit as well.
    - m. Auditorium, what arrivals say: "when the new emotes come in, like 50% should come in saying something like "omggg i almost died" or " EatFresh (the emote) damn guys it's crazy out there" and stuff like that you know, half dgg jokes
      half serious". About half of those who come in through the emergency exit, with emotes drawn in the bubble. A long list, no line twice in a row, spaced out so bubbles don't pile up; a chatter's real message always wins. Research the DGG jokes
      first (nothing older than a year, AGENTS.md). The lines stand under real chatters' names, so nothing that would embarrass anyone if they had really written it.
    - n. Auditorium, lights and shaking: "also flicker on the cinema lights, also shaking but i think that's already there". Checked in the code: the lights flicker only from second 21 to 30, then stay dead under the steady red lamps, so
      the flicker in the wreck is new (as c). The shaking is there until second 92; after that both rooms get one weak tremor (0.28 for 2.2 s) about every 47 s, hardly visible. So e means: make those real aftershocks, in both rooms, together
      with the flicker, falling dust and swinging things.
    - o. Auditorium, house lights down: "when on the control panel we trigger the house lights down, they should just like flicker and go out, like real darkness".
      Owner, asked: "Only the cataclysm"; normal days keep the fade. The red lamps flicker and die instead of fading; left are only the film's light on the people, the phone lights and what burns (j). House lights up brings the red lamps back
      the same way. Flickers of n stop while it is dark.
    - p. BUG, auditorium, the screen in the shake: "be careful because when the auditorium shakes, the screen doesnt  and it looks kinda weird". Read in the code, not tried: the room, the people and the page's own
      slides move with the shake (`quakeHall.shift`, three-aud-life.js:5133, 5364); the corners of the film that go to OBS don't seem to. The film has to move with the wall. OBS moves it and may come a frame or two
      late: try it with a real film in the portable OBS, and if it swims, shake softer while a film runs. Before e and n, which shake more.
    - q. Both rooms, dust and debris: "add it so some dust and debry falls from the ceiling every once in a while". While it stays wrecked, until Repair: a trickle of dust with a few small chunks now and then at changing places, more of it
      with every aftershock (e, n). The rooms are drawn without a ceiling, so it comes from above the picture's cut edge. Chunks land and stay lying; nobody gets hit (people look up or step aside).
    Stays as it was: no flicker above three a second.

142. Janny cart smaller (24 Dec 2026): "also size down the janny cart overall, like 45% smaller, otherwise the emotes look way too small next to it, this is not just for the catacylsm". **DONE** 24 Dec 2026, live with 141.
    To 0.55 of today's size, always, in both rooms. Goes with it: where the janny stands and holds it, the things on it, its shadow, its parking places and paths, and the wrecked auditorium's cart.

143. Hosted edition: its own domain, and rooms people make themselves (24 Dec 2026). Owner: "the main domain of the website URL [...] Can we use another one? And second, right now, if a person tries to go inside of here, it basically tells them that to get an invite. Can we make some sort of system where users can just create their own things, instead of having to request something from me, maybe they just create um, one or two per IP max, and after it's created, it gives them the URL and it tells them to never share it". Rooms: **DONE** 24 Dec 2026, live. Domain: **waits for the owner** (pick and register one, then `web/deploy/add-domain.sh`).

144. Cataclysm, two fixes (24 Dec 2026). **DONE** 24 Dec 2026, live everywhere.
    - a. Lobby and auditorium: "emotes start saying things WTF or not like this and stuff like that. Can you make it so um, they actually say this with the chat bubble, like if it was a normal message?"
    - b. Restroom: "I do like the fact that you added water to the bathroom, but just the only thing that you should remove is don't make it spill outside of the bathroom. So just remove that and it's good."

145. Cataclysm, more debris and dust (24 Dec 2026). Owner: "when there's destruction, there's a lot of debris and dust. I want more dusty looking overall area, not like smoke, but just dust over surfaces. [...] Give this to Astra, ask it to create some around 5 different image and drafts [...] and I'll pick the one that you will try to accomplish". Astra job 143 makes the drafts. The owner picked **C, Ceiling Collapse** ("C then"). Live 24-25 Dec 2026, then **SCRAPPED** 25 Dec 2026: "it's kinda trash, it looks like snow on the lobby so revert that". Don't bring settled dust back.

146. Cataclysm, frame check (24 Dec 2026). Owner: "Make a video of both rooms while cataclysm starts and until it's complete. Then tell astra to examine all frames of those videos to look for errors in layering, flickering, etc and tell them to you", then "Fix them yeah". Eight findings, Astra jobs 146-148. **DONE** 25 Dec 2026, live everywhere.

147. Cataclysm, ambient sound (25 Dec 2026). Owner: "the thing that's lacking rn, is ambient sound, i want you to task astra to make a few samples, the theme is ambient horror music, first one should be the sound that plays while the cataclysm is unfolding [...] the second one is a loop that plays when everything is settled". References: the siren scene of Silent Hill (2006), the end credits of Chernobyl (HBO); mood only, original work. Astra job 149 makes three of each. The owner picked A1 + B2 for the background and, after a second round (job 151), M2 for the event. **DONE** 25 Dec 2026, live everywhere: `shared/quake-sound.js`, volume in the panel under Events.

148. Cataclysm, lighting (25 Dec 2026). Owner: "make a pass that specifically looks at the lighting of the lobby, also the auditorium, they look kinda washed out" and "prompt astra to make 5 drafts of each, imagegen, of how appropiate lighting for this cataclysm kinda mood would look, after that, you prompt it to choose the best one of those and you try to get the scenes close to that." Astra job 150 drafts and picks L1 "Black crust", Claude matches the page to it, job 152 passed it. **DONE** 25 Dec 2026, live everywhere.

149. Cataclysm, phone lights (25 Dec 2026). Owner: "Also can you make the lighting from all the emotes more prominent and better looking?" Read as the lights people hold up in the dark, and how the light falls on them. Astra job 153. **DONE** 25 Dec 2026, live everywhere.

150. General performance run (25 Dec 2026). Owner: "after ur fully done, make a general perf optimizations run and them ship it, care ful cause theres another session doing stuff too". **DONE** 25 Dec 2026, live everywhere.

151. Cataclysm, silent sound (25 Dec 2026). Owner: "sound did not play the second time i tried to do it, this is on the test one on the live web version". **DONE** 25 Dec 2026, live everywhere.

152. Blizzard speed (25 Dec 2026). Owner: "can i get a setting to control the blizzard snow speed?" **DONE** 25 Dec 2026, live everywhere: Scene settings > Weather.

153. Reset all and 6-hour reset (25 Dec 2026). Owner: "The reset button on the control panel should actually bring everything back [...] to like a brand new [...] the normal lobby, not the Cataclysm one [...] when none of the scenes are open for [...] like I don't know 6 hours, they should reset automatically." **DONE** 25 Dec 2026, live everywhere. Follow-up 28 Dec 2026: it no longer switches from the lobby to the auditorium. **DONE**, live everywhere.

154. Performance run over the whole cinema (28 Dec 2026). Owner: "you will start a whole profiling and perf optimization run that will iterate". **DONE** 28 Dec 2026, live everywhere: the auditorium in motion costs about half. Notes: `NOTES-154-perf-28dec.md`.

155. nuddel's shows, reactions and queue (29 Dec 2026). Owner: "I actually like these events so we should include them. On our main." **DONE** 29 Dec 2026: on this PC, GitHub and the zip; the website has everything except the shows and the queue. Polishing the shows comes later. How it works: `docs/special-events.md`.

156. The shows' volume (30 Dec 2026). Owner: "Only fix the volume". **DONE** 30 Dec 2026: on this PC, GitHub and the zip; the website has no shows.
