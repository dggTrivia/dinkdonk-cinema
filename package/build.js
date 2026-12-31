'use strict';

// Builds the shareable DinkDonk Cinema package with the single 3D world and
// the art they load, the standby server, the OBS film-screen bridge, the DSA chat relay, ready-to-import OBS scene
// collections (1080p / 1440p / 2160p) and one START.bat. The live files here are only read, never changed.
// Usage: node package/build.js [--out <folder>] [--no-zip] [--zip-dir <folder>] [--base-package <previous extracted package>]
// Output: ..\dist\DinkDonk-Cinema\ and ..\dist\DinkDonk-Cinema.zip (next to the standby folder's parent).

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { artFiles } = require('./art');
const { sharedFiles, eventFiles, extrasFiles, showDirs, showShared } = require('./cinema-release');

const STANDBY = path.resolve(__dirname, '..');
const SHADER = 'C:/Program Files/obs-studio/data/obs-plugins/obs-shaderfilter/examples/corner-pin.shader';

const args = process.argv.slice(2);
const OUT = path.resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(STANDBY, '..', 'dist', 'DinkDonk-Cinema'));
const baseIndex = args.indexOf('--base-package');
if (baseIndex !== -1 && (!args[baseIndex + 1] || args[baseIndex + 1].startsWith('--'))) throw Error('Expected an extracted package after --base-package');
const base = baseIndex === -1 ? null : path.resolve(args[baseIndex + 1]);
if (base && (!fs.existsSync(path.join(base, 'START.bat')) || [path.relative(OUT, base), path.relative(base, OUT)].some(p => !p || (!path.isAbsolute(p) && p.split(path.sep)[0] !== '..')))) {
  throw Error('The base package and output must be separate package directories.');
}
// Older base packages supplied a separate lobby and an auditorium with a color key.
const template = base && ['DinkDonk Cinema 3D 1440p.json', 'DinkDonk Cinema 1440p.json']
  .map(name => path.join(base, 'obs', name)).find(file => fs.existsSync(file));
if (base && !template) throw Error('Missing 1440p scene template in base package');
const RELAY = base ? path.join(base, 'chat-relay') : path.join(process.env.USERPROFILE || '', 'Desktop', 'customchat', 'destinygg-obs-overlay');
const OBS_SCENES = template || path.join(process.env.APPDATA || '', 'obs-studio', 'basic', 'scenes', 'Moobies_1440p_poll.json');
const SCREENS = path.join(OUT, 'screens');

const log = (...a) => console.log(...a);
const fail = (msg) => { console.error(`build failed: ${msg}`); process.exit(1); };
let bytes = 0;

function copy(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  bytes += fs.statSync(to).size;
}
function copyTree(from, to, skip = () => false) {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (skip(a, e)) continue;
    if (e.isDirectory()) copyTree(a, b, skip);
    else copy(a, b);
  }
}
// A text edit that must apply exactly once, so a changed source fails the build instead of shipping unpatched.
function patch(file, from, to) {
  const s = fs.readFileSync(file, 'utf8');
  if (s.split(from).length !== 2) fail(`patch target not found once in ${path.relative(OUT, file)}: ${from}`);
  fs.writeFileSync(file, s.replace(from, to));
}

// ---------- 0. clean ----------
if (fs.existsSync(OUT)) {
  // (UNFINISHED: a build that stopped halfway)
  if (!fs.existsSync(path.join(OUT, 'START.bat')) && !fs.existsSync(path.join(OUT, 'UNFINISHED'))) fail(`${OUT} exists and does not look like an earlier build; not touching it`);
  fs.writeFileSync(path.join(OUT, 'UNFINISHED'), '');
  for (const f of fs.readdirSync(OUT)) if (f !== 'UNFINISHED') fs.rmSync(path.join(OUT, f), { recursive: true, force: true });   // (a locked file: the marker stays)
}
fs.mkdirSync(SCREENS, { recursive: true });
fs.writeFileSync(path.join(OUT, 'UNFINISHED'), '');

// ---------- 1. pages, server, bridge ----------
// (poll-draft.js: the server requires it since 7 Nov; the userscript is what the server hands out for the poll builder)
// (movie-suggest.js + movie-test-list.js: chat movie suggestions, required by the server since 15 Nov 2026)
for (const f of ['cinema-3d.html', 'control.html', 'standby-server.js', 'dinkdonk.js', 'ext-images.js', 'poll-draft.js', 'movie-suggest.js', 'movie-test-list.js', 'obs-bridge.js', 'lan-proxy.js',
  'userscripts/dinkdonk-poll-draft.user.js']) {
  copy(path.join(STANDBY, f), path.join(SCREENS, f));
}
copyTree(path.join(STANDBY, 'vendor', 'three'), path.join(SCREENS, 'vendor', 'three'));
copyTree(path.join(STANDBY, 'assets'), path.join(SCREENS, 'assets'));
for (const file of [...sharedFiles, ...eventFiles, ...extrasFiles, ...showShared]) copy(path.join(STANDBY, file), path.join(SCREENS, file));
// the special events; music and clips that only exist on this PC (git-ignored) stay here
const localMedia = new Set([...require('../shared/local-scores.json'), ...require('../shared/local-clips.json')]);
// Keep the playback fallback inventory intact. Only ship the reviewed clip bytes.
const { bundledClips } = require('../music-sync/music-manifest.json');
for (const [name, expected] of Object.entries(bundledClips)) {
  const data = fs.readFileSync(path.join(STANDBY, name));
  if (require('node:crypto').createHash('sha256').update(data).digest('hex') !== expected)
    throw new Error('Bundled clip differs from the reviewed version: ' + name);
  localMedia.delete(name);
}
for (const dir of showDirs) copyTree(path.join(STANDBY, dir), path.join(SCREENS, dir), a => localMedia.has(path.relative(STANDBY, a).replace(/\\/g, '/')) || path.basename(a) === '_template');
// last good dinkdonk.mov data, so the screens have film titles before the first refresh
if (fs.existsSync(path.join(STANDBY, 'cache', 'dinkdonk.json'))) copy(path.join(STANDBY, 'cache', 'dinkdonk.json'), path.join(SCREENS, 'cache', 'dinkdonk.json'));

// the bridge points the corner-pin filter at the shader shipped in obs\ instead of an OBS install path
patch(path.join(SCREENS, 'obs-bridge.js'), `const SHADER = '${SHADER}';`,
  "const SHADER = path.join(__dirname, '..', 'obs', 'corner-pin.shader').replace(/\\\\/g, '/');");
copy(base ? path.join(base, 'obs', 'corner-pin.shader') : SHADER, path.join(OUT, 'obs', 'corner-pin.shader'));

// ---------- 2. art: only what the world loads ----------
const art = artFiles(STANDBY, fail);
for (const rel of art.files) copy(path.join(STANDBY, rel), path.join(SCREENS, rel));
log(`3D world: ${art.worldCount} files, ${art.worldBytes} bytes`);

// ---------- 3. chat relay (DSA OBS overlay) ----------
if (!fs.existsSync(path.join(RELAY, 'server.js'))) fail(`chat relay not found at ${RELAY}`);
copyTree(RELAY, path.join(OUT, 'chat-relay'), (a, e) => /tests?\.c?js$/i.test(e.name) || e.name === 'start-unix.sh');

// ---------- 4. OBS scene collections ----------
// Keep one browser above the film holder. No separate lobby or color key.
const live = JSON.parse(fs.readFileSync(OBS_SCENES, 'utf8'));
const byName = Object.fromEntries(live.sources.map((s) => [s.name, s]));
const FULL = 'Film fullscreen', CINEMA = 'DinkDonk Cinema', FILM = 'Film screen (src)';
const SCENES = [CINEMA, FILM, FULL];
if (!byName[FULL] && !template) {
  const transitions = path.join(process.env.APPDATA, 'obs-studio', 'basic', 'scenes', 'Moobies_1440p_transitions.json');
  byName[FULL] = JSON.parse(fs.readFileSync(transitions, 'utf8')).sources.find(s => s.name === FULL);
}
for (const name of SCENES) if (!byName[name]) fail('Missing scene ' + name);
const AUD = byName['DinkDonk Cinema'].settings.items.map((it) => byName[it.name]).find((s) => s?.id === 'browser_source')?.name;
if (!AUD) fail('Missing cinema browser source');
const W0 = live.resolution?.x || 2560;

function collection(w, h) {
  const f = w / W0, keep = new Set(SCENES), sources = [];
  keep.add(AUD);
  for (const n of [FILM, FULL]) for (const it of byName[n].settings.items) {
    if (!byName[it.name]) fail('Missing film source ' + it.name);
    keep.add(it.name);
  }
  for (const n of keep) {
    const s = structuredClone(byName[n]);
    s.filters = [];
    if (n === CINEMA) {
      s.settings.items = [FILM, AUD].map(name => {
        const item = s.settings.items.find(it => it.name === name);
        if (!item) fail('Missing 3D scene item ' + name);
        item.visible = name === AUD;
        return item;
      });
    }
    delete s.hotkeys;
    if (s.id === 'scene') {
      s.settings.items = s.settings.items.map((it) => {
        it.pos = { x: Math.round(it.pos.x * f), y: Math.round(it.pos.y * f) };
        if (it.bounds_type) it.bounds = { x: Math.round(it.bounds.x * f), y: Math.round(it.bounds.y * f) };
        for (const k of ['crop_left', 'crop_top', 'crop_right', 'crop_bottom']) if (it[k]) it[k] = Math.round(it[k] * f);
        return it;
      });
    }
    if (n === AUD) Object.assign(s.settings, {
      url: 'http://127.0.0.1:18770/cinema-3d.html?everyone=1',
      width: w, height: h, shutdown: false, restart_when_active: false
    });
    if (s.id === 'game_capture') {
      // any VLC window, whatever skin or film title (the live setup matches the skinned window by class)
      s.settings.window = 'VLC media player:Qt5QWindowIcon:vlc.exe';
      s.settings.priority = 2;
    }
    sources.push(s);
  }
  return {
    name: `DinkDonk Cinema 3D ${h}p`, sources, groups: [],
    scene_order: SCENES.map((name) => ({ name })),
    current_scene: 'DinkDonk Cinema', current_program_scene: 'DinkDonk Cinema',
    current_transition: 'Fade', transition_duration: 300, transitions: [], quick_transitions: [], saved_projectors: [],
    preview_locked: false, scaling_enabled: false, modules: {}, resolution: { x: w, y: h }, version: live.version,
  };
}
for (const [w, h] of [[1920, 1080], [2560, 1440], [3840, 2160]]) {
  const world = collection(w, h);
  fs.writeFileSync(path.join(OUT, 'obs', world.name + '.json'), JSON.stringify(world, null, 2));
}

// ---------- 5. launcher + readme ----------
copy(path.join(__dirname, 'START.bat'), path.join(OUT, 'START.bat'));
copy(path.join(__dirname, 'README.txt'), path.join(OUT, 'README.txt'));
fs.rmSync(path.join(OUT, 'UNFINISHED'));

log(`package: ${OUT} (${(bytes / 1048576).toFixed(0)} MB)`);

// ---------- 6. zip ----------
if (!args.includes('--no-zip')) {
  const dir = args.indexOf('--zip-dir');
  const zip = dir < 0 ? OUT + '.zip' : path.resolve(args[dir + 1], path.basename(OUT) + '.zip');
  if (dir >= 0) {
    if (fs.existsSync(zip)) fail('Choose a fresh zip destination');
    fs.mkdirSync(path.dirname(zip), { recursive: true });
  } else fs.rmSync(zip, { force: true });
  // Windows' own bsdtar writes real zips; a Git Bash tar earlier on PATH would write a tar named .zip
  const tar = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
  execFileSync(tar, ['-a', '-c', '-f', zip, '-C', path.dirname(OUT), path.basename(OUT)], { stdio: 'inherit' });
  log(`zip: ${zip} (${(fs.statSync(zip).size / 1048576).toFixed(0)} MB)`);
}
