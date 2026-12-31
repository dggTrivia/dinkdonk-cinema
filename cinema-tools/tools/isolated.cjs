// The reviewed Next server, with isolated storage and authenticated loopback requests.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { createHash } = require('node:crypto');
const { createRequire } = require('node:module');
const { Socket } = require('node:net');

const { REHEARSAL_TARGET: target, STANDBY_PORT: port, REHEARSAL_KEY: key, CINEMA_TOOLS_HOME: home } = process.env;
const runtime = process.cwd();
const checkout = path.resolve(__dirname, '../..');
function contains(parent, child) {
  const relative = path.relative(parent, child);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep));
}
if (!['next', 'next-sdk'].includes(target) || !['18891', '18892'].includes(port) ||
    !/^[a-f0-9]{48}$/.test(key) || process.env.CINEMA_RELEASE_ID || process.env.CINEMA_OBS_MIXER ||
    !home || !path.isAbsolute(home) || contains(checkout, home) || contains(home, checkout) ||
    path.relative(path.join(home, 'runtime'), path.dirname(runtime)) !== '') throw Error('Invalid Next QA session');
const root = path.join(home, 'stage', target);
if (fs.realpathSync(root).toLowerCase() !== root.toLowerCase()) throw Error('Redirected Next QA snapshot');

process.stdin.resume();
process.stdin.once('end', () => process.exit(0));
globalThis.fetch = async () => { throw Error('QA offline'); };
globalThis.WebSocket = undefined;
Socket.prototype.connect = () => { throw Error('Outbound socket disabled'); };

const read = name => fs.readFileSync(name, 'utf8');
const manifest = JSON.parse(read(path.join(root, 'avatar-4x/manifest.json')));
const byFile = new Map(manifest.map(entry => [path.basename(entry.file), entry]));
const images = new Map(manifest.map(entry => [entry.sourceFile, entry]));
const imagePath = entry => '/fixtures/' + entry.sourceFile;
const emotes = manifest.flatMap(entry => [entry.name, ...entry.aliases].map(prefix => ({
  prefix, image: [{ name: entry.sourceFile, url: imagePath(entry) }],
})));
const css = '.emote{display:inline-block}\n' + read(path.join(__dirname, 'fixture-emotes.css'))
  .replace(/image-set\(url\("images\/([^"]+)"\) 4x\)/g, (_, file) => {
    if (!byFile.has(file)) throw Error('Missing QA emote ' + file);
    return 'url("' + imagePath(byFile.get(file)) + '")';
  });
const data = { 'emotes.json': JSON.stringify(emotes), 'emotes.css': css, 'flairs.json': '[]' };
const media = new Set(['scores', 'clips'].flatMap(kind =>
  JSON.parse(read(path.join(root, 'shared/local-' + kind + '.json'))).map(name => '/' + name)));
const overrides = new Set(['/shared/horizon-tv.webm', '/special-events/tunnel/plate.mp4']);
const writableRoutes = new Set(['/ctl/cmd', '/ctl/state', '/ctl/room-depart', '/ctl/room-rush']);

function intercept(req, res, send) {
  if (req.headers['x-rehearsal'] !== key) {
    send(res, 403, 'text/plain', 'QA authentication required');
    return true;
  }
  const url = new URL(req.url, 'http://127.0.0.1'), pathname = url.pathname;
  if (pathname === '/lab-music') {
    send(res, 200, 'application/json', '{}');
    return true;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    if (req.method === 'POST' && writableRoutes.has(pathname)) return false;
    send(res, 403, 'text/plain', 'Route disabled in QA');
    return true;
  }
  if (pathname === '/__owned') {
    send(res, 200, 'application/json', JSON.stringify({ pid: process.pid, port: Number(port) }));
    return true;
  }
  if (pathname === '/__calibration') {
    send(res, 200, 'text/html', '<!doctype html><body></body>');
    return true;
  }
  if (pathname.startsWith('/fixtures/') || pathname === '/dgg/emote-img') {
    const name = pathname === '/dgg/emote-img' ? url.searchParams.get('u') || '' : pathname;
    const entry = images.get(path.basename(name));
    if (!entry) return false;
    const filename = path.join(root, 'avatar-4x', entry.file);
    const type = { '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif' }[path.extname(filename)];
    send(res, 200, type || 'image/png', fs.readFileSync(filename));
    return true;
  }
  if (media.has(pathname) || overrides.has(pathname)) {
    const from = overrides.has(pathname) ? path.join(root, '.private', 'originals', pathname) : path.join(root, pathname);
    const log = fs.existsSync(from) ? 'source-media.txt' : 'review-media.txt';
    fs.appendFileSync(log, pathname + '\n');
    // The audited server makes the regular byte-range response or chooses its declared fallback.
    return false;
  }
  if (pathname === '/dd/data.json') {
    send(res, 200, 'application/json', JSON.stringify({
      schedule: [], ratings: [], best: [], worst: [], polls: [], history: [],
      details: { polls: {}, ratings: {} },
    }));
    return true;
  }
  if (/^\/(?:qb|ext)\//.test(pathname)) {
    send(res, 200, 'application/json', '{}');
    return true;
  }
  return false;
}

const file = path.join(root, 'standby-server.js');
const bytes = fs.readFileSync(file);
const hash = createHash('sha256').update(bytes).digest('hex');
let src = bytes.toString('utf8').replaceAll('\r\n', '\n');
const normalizedHash = createHash('sha256').update(src).digest('hex');
const supported = JSON.parse(read(path.join(__dirname, 'supported-servers.json')));
if (!supported.includes(hash) && !supported.includes(normalizedHash)) {
  throw Error('Unknown Next server SHA-256 ' + hash);
}
function patch(anchor, replacement) {
  if (src.split(anchor).length !== 2) throw Error('Unexpected server version at ' + anchor);
  src = src.replace(anchor, () => replacement);
}
const urlLine = "    const url = new URL(req.url || '/', " + "\x60http://\${HOST}:\${PORT}\x60);";
patch(urlLine, urlLine + '\n    if (intercept(req, res, send)) return;');
patch('\nroomChat();   // (also without the room: movie suggestions read chat from it)', '\n// QA relay disabled');
patch('async function cdnAsset(key) {', 'async function cdnAsset(key) { return { body: data[key], type: TYPES[path.extname(key)] };');
patch('server.listen(PORT, HOST, () => {', "server.listen(PORT, HOST, () => {fs.writeFileSync('ready',String(process.pid));");
patch('  process.exitCode = 1;', '  process.exit(1);');
src = src.replaceAll("path.join(ROOT, 'cache',", "path.join(process.cwd(), 'cache',");
new Function('require', '__dirname', 'intercept', 'data', src)(createRequire(file), root, intercept, data);
