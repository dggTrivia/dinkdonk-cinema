'use strict';

// Builds the hosted edition into ..\..\dist\web\ (next to the zip package): server.js + ws, and site\ with the 3D world, only the art they load (package/art.js), the shim, setup/admin pages and the corner-pin shader.
// The live files are only read. Deploy with web/deploy/deploy.sh.
// Usage: node web/build.js [--out <folder>]

const fs = require('node:fs');
const path = require('node:path');
const { artFiles } = require('../package/art');
const { sharedFiles, eventFiles, extrasFiles } = require('../package/cinema-release');

const WEB = __dirname;
const STANDBY = path.resolve(WEB, '..');
const SHADER = 'C:/Program Files/obs-studio/data/obs-plugins/obs-shaderfilter/examples/corner-pin.shader';
const args = process.argv.slice(2);
const base = args.includes('--base-package') && path.resolve(args[args.indexOf('--base-package') + 1]);
const OUT = path.resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(STANDBY, '..', 'dist', 'web'));
const SITE = path.join(OUT, 'site');

const fail = (msg) => { console.error(`build failed: ${msg}`); process.exit(1); };
let bytes = 0;
function copy(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  bytes += fs.statSync(to).size;
}
function copyTree(from, to) {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.isDirectory()) copyTree(path.join(from, e.name), path.join(to, e.name));
    else copy(path.join(from, e.name), path.join(to, e.name));
  }
}
// A text edit that must apply exactly `times` times, so a changed source fails the build instead of shipping unpatched.
function patch(file, from, to, times = 1) {
  const s = fs.readFileSync(file, 'utf8');
  if (s.split(from).length !== times + 1) fail(`patch target not found ${times}x in ${path.relative(OUT, file)}: ${from}`);
  fs.writeFileSync(file, s.split(from).join(to));
}

if (fs.existsSync(OUT)) {
  if (!fs.existsSync(path.join(OUT, 'server.js'))) fail(`${OUT} exists and does not look like an earlier build; not touching it`);
  fs.rmSync(OUT, { recursive: true, force: true });
}

// server
copy(path.join(STANDBY, 'shared', 'cinema-redirect.js'), path.join(OUT, 'cinema-redirect.js'));
for (const f of ['server.js', 'package.json']) copy(path.join(WEB, f), path.join(OUT, f));
copy(path.join(STANDBY, 'shared', 'room.js'), path.join(OUT, 'room.js'));   // shared room state (web/PLAN-shared-rooms.md)
copy(path.join(STANDBY, 'shared', 'house-notice.js'), path.join(OUT, 'house-notice.js'));
copy(path.join(STANDBY, 'shared', 'avatar-blocklist.json'), path.join(OUT, 'avatar-blocklist.json'));   // room.js asks for it
copy(path.join(STANDBY, 'shared', 'discussion.js'), path.join(OUT, 'discussion.js'));
copy(path.join(STANDBY, 'shared', 'settings.js'), path.join(OUT, 'settings.js'));   // the panel's scene settings (per room)
copy(path.join(STANDBY, 'shared', 'look-director.js'), path.join(OUT, 'look-director.js'));   // the filters' names, for settings.js
copyTree(path.join(WEB, 'node_modules'), path.join(OUT, 'node_modules'));
copyTree(path.join(WEB, 'deploy'), path.join(OUT, 'deploy'));
// they run on Linux: no CRLF from a Windows checkout
for (const f of fs.readdirSync(path.join(OUT, 'deploy'))) {
  const p = path.join(OUT, 'deploy', f);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'));
}
if (fs.existsSync(path.join(STANDBY, 'cache', 'dinkdonk.json'))) copy(path.join(STANDBY, 'cache', 'dinkdonk.json'), path.join(OUT, 'seed', 'dinkdonk.json'));

// pages (unchanged; the server injects web/shim.js into them)
for (const f of ['cinema-3d.html', 'control.html', 'dinkdonk.js', 'ext-images.js', 'poll-draft.js', 'movie-suggest.js', 'movie-test-list.js']) copy(path.join(STANDBY, f), path.join(SITE, f));
for (const f of [...sharedFiles, ...eventFiles, ...extrasFiles]) copy(path.join(STANDBY, f), path.join(SITE, f));
copyTree(path.join(STANDBY, 'vendor', 'three'), path.join(SITE, 'vendor', 'three'));
copy(path.join(STANDBY, 'userscripts', 'dinkdonk-poll-draft.user.js'), path.join(SITE, 'userscripts', 'dinkdonk-poll-draft.user.js'));   // template for each room's poll script
copyTree(path.join(STANDBY, 'assets'), path.join(SITE, 'assets'));
for (const f of ['start.html', 'setup.html', 'admin.html']) copy(path.join(WEB, f), path.join(SITE, f));
copy(path.join(STANDBY, 'docs', 'images', 'lobby.jpg'), path.join(SITE, 'web', 'start.jpg'));   // the start page's picture
copy(path.join(WEB, 'shim.js'), path.join(SITE, 'web', 'shim.js'));
copy(path.join(WEB, 'room-looks.js'), path.join(SITE, 'web', 'room-looks.js'));
copy(path.join(WEB, 'testfilm.html'), path.join(SITE, 'web', 'testfilm.html'));
copyTree(path.join(WEB, 'guide'), path.join(SITE, 'web', 'guide'));   // OBS screenshots for setup.html
copy(base ? path.join(base, 'obs', 'corner-pin.shader') : SHADER, path.join(SITE, 'web', 'corner-pin.shader'));

// the server keeps dinkdonk.mov's cache in its data folder, outside the served site: dinkdonk.js reads DINKDONK_CACHE
// itself since 15 Nov 2026 (it used to be patched in here); fail the build if that ever goes away
if (!fs.readFileSync(path.join(SITE, 'dinkdonk.js'), 'utf8').includes('process.env.DINKDONK_CACHE')) throw new Error('dinkdonk.js no longer reads DINKDONK_CACHE');
patch(path.join(SITE, 'control.html'), 'The standby server is not reachable (start-standby.bat).', 'The cinema server is not reachable, or this room key is no longer valid.', 2);

// art
const art = artFiles(STANDBY, fail);
for (const rel of art.files) copy(path.join(STANDBY, rel), path.join(SITE, rel));
console.log(`3D world: ${art.worldCount} files, ${art.worldBytes} bytes`);
console.log(`web build: ${OUT} (${(bytes / 1048576).toFixed(0)} MB)`);
