// Local installation check. Run before starting a rehearsal or after updating RBH.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const missing = [];
function check(name, expected) {
  const file = path.join(__dirname, name);
  if (!fs.existsSync(file) || !fs.statSync(file).size) return missing.push(name);
  if (expected && createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== expected)
    missing.push(name + ' (checksum mismatch or Git LFS pointer)');
}
let art = 0;
for (const name of ['three-v1', 'native-bc7']) {
  const list = fs.readFileSync(path.join(__dirname, 'package', name+'.sha256'), 'utf8');
  for (const line of list.trim().split(/\r?\n/)) {
    const [,hash,file] = /^([\da-f]{64})\s+(.+)$/.exec(line);
    check(file, hash);
    art++;
  }
}
const avatars = require('./avatar-4x/manifest.json');
for (const a of avatars) check('avatar-4x/' + a.file);
const media = require('./.private/media.json');
const local = [...require('./shared/local-scores.json'), ...require('./shared/local-clips.json')];
for (const file of ['shared/horizon-tv.webm','special-events/tunnel/plate.mp4']) {
  if (!media[file]) missing.push(file + ' (missing film checksum)');
  else check('.private/originals/' + file, media[file]);
}
for (const file of local) {
  if (!media[file]) missing.push(file + ' (missing private checksum)');
  else check(file, media[file]);
}
for (const line of fs.readFileSync(path.join(__dirname, 'package/avatar-4x.sha256'), 'utf8').trim().split(/\r?\n/)) {
  const [, digest, file] = /^([a-f0-9]{64})  (.+)$/.exec(line);
  check(file, digest);
}
for (const file of ['shared/lotr-fit.js','shared/whiplash-fit.js','shared/whiplash-guide.js','shared/tunnel-fit.js','shared/nope-fit.js','shared/special-desk.css','lab-mixer.cjs',
    'local-carryover/cinema-chat-relay.py','local-carryover/preshow-media.js','local-carryover/video-response.js',
    'local-carryover/media/Commercials/player.html','local-carryover/media/Commercials/playlist.js']) check(file);
console.log('Checked %d art hashes, %d avatar paths and %d local media paths plus two original film soundtracks.', art, avatars.length, local.length);
if (missing.length) {
  console.error('Missing or invalid files:\n' + missing.join('\n'));
  process.exitCode = 1;
}
