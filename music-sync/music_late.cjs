'use strict';

// Evaluate verbatim audio logic from the selected candidate against a fixed clock.
// Extracts have explicit source anchors and fail closed when those anchors change.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {readFileSync, writeFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const [, , candidate, output] = process.argv;
if (!candidate || process.argv.length > 4) {
  console.error('Usage: node tools/music_late.cjs CANDIDATE [RESULT.json]');
  process.exit(2);
}

let inputs;
function read(name) {
  const bytes = readFileSync(path.join(candidate, name));
  const text = bytes.toString('utf8');
  inputs[name] = createHash('sha256').update(text.replace(/\r\n/g, '\n'), 'utf8').digest('hex');
  return text;
}

function extract(text, from, to) {
  const begin = text.indexOf(from);
  const end = text.indexOf(to, begin + from.length);
  assert.ok(begin >= 0 && end >= 0 && text.lastIndexOf(from) === begin,
    'Cue source anchors changed: ' + from.trim());
  return text.slice(begin, end);
}

function sourceLine(text, start) {
  return extract(text, start, '\n');
}

function evaluate(source, env = {}) {
  return vm.runInNewContext(source, env, {timeout: 1000});
}

function eventSource(event, file = 'event.js') {
  return read('special-events/' + event + '/' + file);
}

function scoreFade() {
  const text = read('shared/feature-media.js');
  const source = extract(text, 'export function scoreFade(', '// Each show has one active score.');
  return evaluate(source.replace('export ', '') + ';scoreFade;');
}

function smoothstep(t, a, b) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-6, 'Expected ' + expected + ', got ' + actual);
}

function media(options = {}) {
  const calls = [];
  return {
    currentTime: 0,
    volume: 1,
    duration: 120,
    paused: true,
    readyState: 4,
    playbackRate: 1,
    ...options,
    calls,
    play() {
      this.paused = false;
      calls.push({action: 'play', second: this.currentTime});
      return Promise.resolve();
    },
    pause() {
      this.paused = true;
      calls.push({action: 'pause', second: this.currentTime});
    },
  };
}

function audioClock() {
  const zero = 10;
  const gains = [];
  const node = () => ({connect(target) { return target; }});
  return {
    currentTime: zero,
    gains,
    destination: node(),
    resume() { return Promise.resolve(); },
    createMediaElementSource: node,
    createGain() {
      const cues = [];
      const gain = {
        value: 1, cues,
        setValueAtTime(value, second) { cues.push(['set', second - zero, value]); },
        linearRampToValueAtTime(value, second) { cues.push(['ramp', second - zero, value]); },
        setValueCurveAtTime(curve, second, duration) {
          cues.push(['curve', second - zero, duration, curve[0], curve.at(-1)]);
        },
      };
      gains.push(gain);
      return {...node(), gain};
    },
  };
}

const abort = {aborted: false};
const duckMusic = () => {};

function nope() {
  const js = eventSource('nope');
  const mix = extract(js, ' let held=false;', ' function frame(t,s){');
  const score = media({paused: false});
  const run = evaluate(mix + ';mixScore;', {score, signal: abort, scoreFade: scoreFade(), sm: smoothstep});
  let previous = 0;
  const samples = Object.fromEntries([49, 52.3, 63, 65.3, 67.9, 68, 77.99, 78, 79.9, 90, 92]
    .map(second => {
      if (!score.paused) score.currentTime += second - previous;
      run(second);
      previous = second;
      return [second, {gain: score.volume, songTime: score.currentTime}];
    }));
  for (const [second, gain] of [[49,.4],[52.3,.128],[63,.128],[68,0],[77.99,0],
    [78,0],[79.9,.4],[90,.2],[92,0]]) {
    near(samples[second].gain, gain);
  }
  assert.deepEqual(score.calls, [{action: 'pause', second: 68}, {action: 'play', second: 68}]);
  near(samples[77.99].songTime, 68);
  near(samples[90].songTime, 80);
  assert.ok(samples[67.9].gain < samples[65.3].gain);
  assert.ok(js.includes('  mixScore(t);'));
  const aborted = media();
  const cannotResume = evaluate(mix + ';mixScore;', {
    score: aborted, signal: {aborted: true}, scoreFade: scoreFade(), sm: smoothstep,
  });
  cannotResume(68);
  cannotResume(78);
  assert.deepEqual(aborted.calls.map(row => row.action), ['pause']);
  return {samples, calls: score.calls, abortCalls: aborted.calls,
    scope: 'Interior duck, fade to pause, held interval, resume at song 68, fade to silence at show 92 and aborted resume.'};
}

function minecraft() {
  const js = eventSource('dig');
  const load = sourceLine(js, '  const musicReady=waitForMedia(');
  const score = media();
  let startOffset;
  evaluate(load, {track: score, signal: abort, waitForMedia(track, signal, message, timeout, start) {
    startOffset = track.currentTime = start;
  }});
  near(startOffset, 46);
  const ctx = audioClock();
  const run = evaluate(extract(js, 'function audio(ctx,', 'export function createDig(') + ';audio;',
    {duckMusic});
  run(ctx, {localTrack: true, sound: false}, score, null, abort);
  const cues = ctx.gains[0].cues;
  assert.deepEqual(cues.map(row => row[0]), ['set', 'set', 'ramp']);
  for (const [index, second, gain] of [[0,0,.32],[1,50.8,.32],[2,53.97,0]]) {
    near(cues[index][1], second);
    near(cues[index][2], gain);
  }
  assert.deepEqual(score.calls, [{action: 'play', second: 46}]);
  const mutedClock = audioClock();
  run(mutedClock, {localTrack: false, sound: false}, score, null, abort);
  assert.equal(mutedClock.gains.length, 0);
  assert.equal(score.calls.length, 1);
  return {startOffset, cues, scope: 'Preload seek, score-only start and scheduled closing gain ramp.'};
}

function oz() {
  const js = eventSource('oz');
  const constants = sourceLine(js, 'const prelude=') + '\n' + sourceLine(js, 'const scoreVolume=');
  const audio = extract(js, '  function frame(clock,state){', '    s.foley?.(clock);');
  const score = media({volume: .88});
  const live = {music: score};
  const frame = evaluate(constants + '\n' + audio + '};frame;', {live, scoreFade: scoreFade()});
  const samples = Object.fromEntries([0, 5, 86, 88, 90].map(second => {
    frame(second);
    return [second, score.volume];
  }));
  for (const [second, gain] of [[0,.88],[5,.88],[86,.88],[88,.44],[90,0]]) near(samples[second], gain);
  assert.deepEqual(score.calls, [{action: 'play', second: 0}]);
  live.music = media();
  delete live.started;
  frame(3.2);
  assert.deepEqual(live.music.calls, [{action: 'play', second: 3.2}]);
  return {samples, calls: score.calls, lateFirstFrameAtSong: live.music.currentTime,
    scope: 'Score tracks the show clock including its prelude, with fade from 86 to 90.'};
}

function dune() {
  const js = eventSource('dune-training');
  const dialogue = JSON.parse(read('tools/dune-training/dialogue.json'));
  const shield = dialogue.find(row => row.highlight && /shield/i.test(row.text));
  assert.ok(shield);
  const constants = sourceLine(js, 'const TOTAL =') + '\n' + sourceLine(js, 'const SCORE_FADE_SECONDS =');
  const play = extract(js, '  function playScore(', '  function prepareAudio(');
  const score = media();
  const sound = audioClock();
  const run = evaluate(constants + '\n' + play + ';playScore;',
    {score, sound, scoreFade: scoreFade(), dialogue, voices: true});
  run(0, sound.currentTime, sound.destination, abort);
  assert.deepEqual(score.calls, [{action: 'play', second: 0}]);
  const duck = sound.gains[0].cues;
  assert.ok(duck.some(([action, t, v]) => action === 'ramp' && Math.abs(t-shield.time) < 1e-6 && Math.abs(v-2.4) < 1e-6));
  assert.ok(duck.some(([action, t, v]) => action === 'ramp' &&
    Math.abs(t - 75.55) < 1e-6 && Math.abs(v-3) < 1e-6));
  assert.deepEqual(sound.gains[1].cues[0], ['curve', 90, 4, 1, 0]);
  const pulse = sourceLine(js, '  const pulse =');
  const crest = sourceLine(js, '    const crest=');
  const visual = evaluate(pulse + '\n(t)=>{' + crest + ';return crest;}', {sm: smoothstep});
  const visualCrest = [62.15, 62.9, 63.68].map(t => ({t, amount: visual(t)}));
  assert.deepEqual(visualCrest.map(row => row.amount), [0,1,0]);
  run(62.9, sound.currentTime, sound.destination, abort);
  near(score.currentTime, 62.9);
  return {shieldLine: {start: shield.time, end: shield.time + shield.duration}, duck,
    fade: sound.gains[1].cues[0], visualCrest, lateFirstFrameAtSong: score.currentTime,
    scope: 'Dialogue-driven score duck, song clock alignment, authored visual crest and independent closing fade. The audio swell within the recording is unmeasured.'};
}


function cctv() {
  const js = eventSource('cctv', 'cctv-audio.js');
  const start = extract(js, ' function start(){', '  if(!sound)return;');
  const c = audioClock();
  const track = media();
  const run = evaluate(start + '};start;', {
    stopped: false, c, zero: 0, trackReady: true, track, main: c.destination,
    requestSignal: abort, duckMusic,
  });
  run();
  const cues = c.gains[0].cues;
  const expected = [[0,0],[1.85,1.12],[13.65,1.12],[14.7,.34],[15.6,.34],
    [16.8,1.12],[27.8,1.12],[30.7,.52],[32.15,.32],[33.2,.32],[36.6,0]];
  assert.equal(cues.length, expected.length);
  for (const [i, [second,gain]] of expected.entries()) {
    near(cues[i][1], second);
    near(cues[i][2], gain*.733);
  }
  assert.deepEqual(track.calls, [{action: 'play', second: 0}]);
  return {cues, calls: track.calls, scope: 'All staged score ramps and silence by 36.6.'};
}

function horizon() {
  const js = eventSource('horizon');
  const start = extract(js, '   if(o.music){', '   function track(buffer,');
  const ac = audioClock();
  const music = media();
  const env = {o: {music: true, voice: true}, music, ac, zero: ac.currentTime, active: true, signal: abort};
  evaluate(start, env);
  const cues = ac.gains[0].cues;
  const expected = [[0,1],[96,1],[97.4,.32],[105.55,.32],[107,1],
    [115,1],[116,.44],[126,.44],[129,1]];
  assert.equal(cues.length, expected.length);
  for (const [i, [second,fraction]] of expected.entries()) {
    near(cues[i][1], second);
    near(cues[i][2], fraction*.384);
  }
  assert.deepEqual(music.calls, [{action: 'play', second: 0}]);
  env.o.voice = false;
  evaluate(start, env);
  assert.deepEqual(ac.gains[1].cues, [['set', 0, .384]]);
  return {cues, voiceOffCues: ac.gains[1].cues,
    scope: 'Two score dips are conditional on voice. Private TV audio is unmeasured.'};
}

function sorting() {
  const js = eventSource('sorting');
  const slot = sourceLine(js, 'const guestSlot=');
  const clock = sourceLine(js, '   const id=++token;opts=o;duration=');
  const smooth = sourceLine(js, 'const smooth=');
  const mix = extract(js, '   mixScore(t,end){', '   ready,pose(i){');
  assert.ok(js.includes('const end=duration,') && js.includes('fx.mixScore(t,end);'));
  const cases = [54,73.5,93].map((end, index) => {
    const options = {cast: Array(index+1)};
    const actualDuration = evaluate(slot + ';let token=0,opts,duration;' + clock + ';duration;', {o: options});
    near(actualDuration, end);
    const score = media();
    const scoreGain = {gain: {value: 1, setTargetAtTime(value) {this.value = value;}}};
    const track = evaluate(smooth +
      ';let scoreLevel,scoreStarted=false;({' + mix + '}).mixScore;', {
      score, scoreGain, ctx: {currentTime: 0}, closed: false, signal: abort,
    });
    const samples = [0, end-5.5, end-2.8, end-.1, end].map(second => {
      track(second, actualDuration);
      return {second, gain: scoreGain.gain.value};
    });
    near(samples[0].gain, 1.35*4.5);
    near(samples[1].gain, 1.35*1.85);
    near(samples[2].gain, 1.35*1.85/2);
    near(samples[3].gain, 0);
    near(samples[4].gain, 0);
    assert.deepEqual(score.calls, [{action: 'play', second: 0}]);
    return {cast: options.cast.length, end, samples};
  });
  return {cases, scope: 'All three supported cast lengths align their closing fades.'};
}

function agent() {
  const js = read('shared/agents-sound.js');
  const caller = eventSource('agent');
  assert.ok(caller.includes('if(o.sound||o.music)score(effect,o.music?theme:null);'));
  const ctx = audioClock();
  ctx.createDynamicsCompressor = () => ({
    threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect(target) { return target; },
  });
  const mixCalls = [];
  const score = evaluate(extract(js, 'export function score(', ' const src=ctx.createBufferSource()')
    .replace('export ', '') + '};score;', {
    AudioContext: function AudioContext() {return ctx;}, silence() {}, playback: null,
    mixer(action) { mixCalls.push(action); return new Promise(() => {}); },
  });
  const theme = media({duration: 37});
  score(null, theme);
  assert.deepEqual(theme.calls, [{action: 'play', second: 0}]);
  assert.deepEqual(mixCalls, ['start']);
  const cues = ctx.gains[1].cues;
  assert.equal(cues.length, 4);
  for (const [i, [time, gain]] of [[0,0],[.32,.163],[35,.163],[37,0]].entries()) {
    near(cues[i][1], time);
    near(cues[i][2], gain);
  }
  // Ensure the production function does not schedule a second theme play in its effects branch.
  assert.equal((js.match(/theme\.play\(/g) || []).length, 1);
  return {cues, calls:theme.calls, scope: 'Opening and natural fade with a pending OBS duck, with no scheduled second theme start.'};
}

async function kiss() {
  const js = eventSource('kiss');
  const timing = sourceLine(js, 'const tease=');
  const cueSource = extract(js, '   const cue=(options.cast.length-1)', '   const zero=');
  const source = timing + '\n(async (options)=>{' + cueSource + ';return [cue,cue+finale];})';
  const cases = [];
  for (const pairs of [1,2,3]) {
    const track = media();
    const signal = new AbortController().signal;
    const begin = evaluate(source, {
      track, signal, waitForMedia(track, signal, message, timeout, seek) { track.currentTime = seek; },
    });
    const [lead, duration] = await begin({cast: Array(pairs), music: true});
    const sourceEnd = track.currentTime + duration;
    near(track.currentTime, [10.3,5.15,0][pairs-1]);
    near(sourceEnd, 22.3);
    cases.push({pairs, songStart:track.currentTime, lead, duration, sourceEnd});
  }
  assert.ok(js.includes('lead=cue;') && js.includes('duration:()=>lead+finale'));
  return {cases, scope: 'Each configured seek and authored show duration place the ending at song 22.3. Gain is not simulated.'};
}

function western() {
  const js = eventSource('western');
  const timing = sourceLine(js, 'const fire=');
  const start = sourceLine(js, '  if(music?.readyState>=2)');
  const music = media();
  const duration = evaluate(timing + '\n' + start + ';duration;', {music});
  near(duration,75);
  assert.deepEqual(music.calls,[{action:'play',second:0}]);
  return {duration, calls:music.calls, scope:'Ready score starts at zero. Authored cut length is 75 seconds. Baked ending is not simulated.'};
}

function kernel() {
  const js = eventSource('kernel');
  const track = media();
  const run = {music:track};
  const signal = new AbortController().signal;
  evaluate(sourceLine(js, '      run.musicReady=waitForMedia('), {
    run, signal, waitForMedia(track, signal, message, timeout, seek) { track.currentTime = seek; },
  });
  const start = evaluate(extract(js, '  function underscore(r){', '  function props(r){') + ';underscore;', {signal});
  start(run);
  assert.deepEqual(track.calls,[{action:'play',second:19}]);
  const values = ['  const eyeTime=', '  const pullStart=', '  const pullEnd='].map(anchor => sourceLine(js,anchor)).join('\n');
  const mix = evaluate(values + '\n' + extract(js, '  function acting(r,t){', '    if(show>0') + '};acting;', {
    smooth: (a,b,t) => smoothstep(t,a,b),
  });
  const probes = [
    ['movie',1,.43], ['taste',1,.76], ['taste',3,.43],
    ['outro',.08,.43], ['outro',4.5,.76], ['home',3,.55],
    ['home',17.4,.76], ['home',19.7,0],
  ];
  const samples = probes.map(([phase,time,expected]) => {
    const voice = media();
    mix({phase, since:0, outro:{duration:5,currentTime:time}, taste:{duration:3,currentTime:time},
      music:track, lines:[voice,voice], played:new Set()}, time);
    near(track.volume,expected);
    return {phase,time,gain:track.volume};
  });
  return {calls:track.calls,samples,scope:'Song 19 preload seek, film and spoken-line dips, iris recovery and closing fade.'};
}

async function whiplash() {
  const js = eventSource('whiplash');
  const walk = eventSource('whiplash','walk.js');
  const timing = sourceLine(walk,'export const DURATION =').replace('export ','');
  const audio = media();
  const duck = [];
  const signal = new AbortController().signal;
  const run = evaluate('let lastProgress=0,lastTime=0,failed=false;\n' + timing + '\n' +
    extract(js,'  async function begin(options)', '  function frame(t,snapshot)') +
    ';({begin,clock,failed:()=>failed});', {
    signal,audio,cast:{select(){}},walk:{begin(){}}, marks:{append(){}},layer:{},fade:{},
    registerScore(){},duckMusic(){duck.push('duck');},
  });
  await run.begin({sound:false});
  assert.equal(audio.muted,true);
  assert.equal(duck.length,0);
  await run.begin({sound:true});
  assert.equal(audio.muted,false);
  assert.equal(duck.length,1);
  audio.currentTime = 67.2;
  const showClock = run.clock(70);
  near(showClock,67.2);
  run.clock(74.01);
  assert.equal(run.failed(),true);
  audio.ended = true;
  const endedClock = run.clock(75);
  near(endedClock,180.05);
  return {showClock,endedClock,scope:'Sound switch mutes while preserving the media clock. Media stall detection and terminal clock are covered.'};
}

async function tunnel() {
  const js = eventSource('tunnel');
  const constants = extract(js,'const scoreTracks =','export function createEvent(');
  const cues = extract(js,'  function prepareScore(options)', '  function draw(');
  const begin = extract(js,'  async function begin(options)', '  function frame(time)');
  const signal = new AbortController().signal;
  const cases = [];
  for (const [track,walkSeconds,expected] of [['time',10,7],['destabilization',12,5],['time',20,0]]) {
    const video = media({duration:44});
    const score = media({addEventListener(){}});
    const source = constants + '\n' + cues + begin +
      ';({begin,syncScore,updateScoreVolume,pauseScoreForFilm,resumeScore});';
    const env = {
      score:null,scoreTrack:null,scoreReady:null,scorePausedForFilm:false,scoreSyncGain:1,
      scoreFadeOut:null,scoreFadeIn:null,beat:'film',changedAt:0,closed:false,failure:null,guest:null,
      signal,video,renderer:{choose:()=>true,draw(){}},root:{add(){}},stage:{},
      fault(error){throw error;},scoreFade:scoreFade(),asset(name){return {href:name};},
      doc:{createElement:()=>score},registerScore(signal,media){return media;},releaseMedia(){},
      waitForMedia(media, signal, message, timeout, position){media.currentTime=position;},
    };
    const act = evaluate(source,env);
    await act.begin({music:true,track,walkSeconds});
    assert.equal(score.src,track+'.webm');
    assert.deepEqual(score.calls,[{action:'play',second:expected}]);
    act.syncScore(20);
    act.syncScore(20.1);
    near(score.currentTime,20);
    act.syncScore(20.27);
    near(env.scoreSyncGain,1);
    act.pauseScoreForFilm();
    assert.equal(score.paused,true);
    act.resumeScore();
    assert.equal(score.paused,false);
    near(score.calls.at(-1).second,20);
    video.currentTime = 44;
    act.updateScoreVolume(64);
    near(score.volume,.17);
    const cutGain = score.volume;
    env.beat='back';env.changedAt=64;
    act.updateScoreVolume(64);
    near(score.volume,cutGain);
    act.updateScoreVolume(66.41);
    near(score.volume,0);
    assert.equal(score.paused,true);
    cases.push({track,walkSeconds,songStart:expected,filmEntrySong:20,cutGain,endGain:score.volume,calls:score.calls});
  }
  return {cases,scope:'Both track variants, walking/blackout lead, film-entry sync target, simulated media wait/resume and 4.8-second fade across the return cut.'};
}

async function lotr() {
  const js = eventSource('lotr');
  const sound = eventSource('lotr','sound.js');
  const signal = new AbortController().signal;
  const stems = [];
  const audio = evaluate(sound.slice(sound.indexOf('export function roomSound('))
    .replace('export ','').replace('import.meta.url','moduleUrl') + '\nroomSound(doc,signal);', {
    URL,moduleUrl:'file:///candidate/special-events/lotr/sound.js',signal,
    doc:{createElement(){const track=media();stems.push(track);return track;}},
    waitForMedia:()=>Promise.resolve(),releaseMedia:()=>{},
  });
  await audio.prepare();
  const frame = extract(js,'  function frame(time,s){','    if(phase===\'opening\')');
  const change = extract(js,'  function setPhase(key,time) {','  function aim(');
  const plate = extract(js,'  function startPlate(time){','  function frame(time,s){');
  const videos = [media({currentTime:4}),media({currentTime:7})];
  const env = {
    returnAt:null,score:{opening(){this.started=true}},world:{},uncover:null,coverRoom:()=>()=>{},
    audio,guest:{valid:()=>true,info:()=>({doorAngle:0})},firstFrame:true,phase:'opening',at:0,
    departDoorOpened:false,seated:false,openDoor:false,which:0,signal,closed:false,
    pane:{style:{}},raster:{fillRect(){}},plates:videos.map(video=>({video,draw(){}})),
    mediaProgressAt:0,mediaPosition:0,
  };
  const act = evaluate(change+plate+frame+'};({frame,setPhase,startPlate});',env);
  act.frame(0);
  assert.equal(stems[0].paused,false);
  env.phase='departure';
  act.frame(20);
  const departureLoopSong = stems[0].currentTime;
  near(departureLoopSong,17.47);
  assert.equal(env.score.started,true);
  env.guest.info=()=>({doorAngle:1,atThreshold:false});
  act.frame(21);
  assert.equal(env.departDoorOpened,false);
  env.guest.info=()=>({doorAngle:1,atThreshold:true});
  act.frame(22);
  near(stems[0].currentTime,21.10);
  act.startPlate(23);
  assert.equal(stems[0].paused,true);
  env.which=1;
  act.startPlate(30);
  for(const video of videos) assert.deepEqual(video.calls,[{action:'play',second:0}]);
  act.setPhase('return-seam',50);
  assert.equal(stems[1].paused,false);
  act.setPhase('return-walk',70);
  act.frame(82);
  const returnLoopSong = stems[1].currentTime;
  near(returnLoopSong,29.37);
  audio.setEnabled(false);
  act.setPhase('return-seam',100);
  assert.equal(stems[1].paused,true);
  assert.equal(stems[1].calls.filter(call=>call.action==='play').length,1);
  return {departureLoopSong,departureDoorSong:21.10,returnLoopSong,
    stemCalls:stems.map(track=>track.calls),plateCalls:videos.map(track=>track.calls),
    scope:'Departure/return stem cues, walk-loop wrapping, door alignment, private plate restarts and disabling the room stems. Plate audio content is unmeasured.'};
}

async function maraudersMap() {
  const js = eventSource('marauders-map');
  const foley = eventSource('marauders-map','foley.js');
  const music = eventSource('marauders-map','audio/score.js');
  const url = 'file:///candidate/special-events/marauders-map/event.js';
  const source = js.slice(js.indexOf('export function createEvent('))
    .replace('export function','function').replaceAll('import.meta.url','moduleUrl');
  const soundSource = foley.replaceAll('export function','function')
    .replaceAll('import.meta.url','moduleUrl');
  const scoreSource = music.slice(music.indexOf('export function createScore('))
    .replace('export function','function').replaceAll('import.meta.url',"new URL('audio/score.js',moduleUrl)");
  const cases = [];
  for (const [sound,music,missing,preloadMusic=music] of [
    [true,true,false], [true,false,false], [false,true,false], [false,false,false],
    [true,true,true], [true,true,false,false],
  ]) {
    const score = media({load(){},removeAttribute(){}});
    const signal = new AbortController().signal;
    const online = audioClock();
    let effects = 0;
    let registrations = 0;
    online.state = 'running';
    online.createBufferSource = () => ({
      playbackRate:{}, connect(){}, start(){effects += 1;},
    });
    online.createStereoPanner = () => ({pan:{},connect(){}});
    const createGain = online.createGain.bind(online);
    online.createGain = () => ({...createGain(),disconnect(){}});
    online.createMediaElementSource = () => ({connect(){},disconnect(){}});
    online.close = () => Promise.resolve();
    function AudioContext(){return online}
    function OfflineAudioContext(){return {decodeAudioData:async () => ({})}}
    const Win = {AudioContext,OfflineAudioContext,Audio:function Audio(){return score},worldHall:{},
      requestAnimationFrame:callback => queueMicrotask(callback),
      document:{
        createElement:() => ({style:{},dataset:{},getContext:() => ({}),remove(){}}),
        getElementById:() => ({append(){}}),
      },
    };
    const helpers = {
      Audio:Win.Audio, AudioContext, OfflineAudioContext, window:Win, URL, moduleUrl:url,
      console:{warn(){}},
      fetch:async () => ({ok:true,arrayBuffer:async () => new ArrayBuffer(0)}),
      waitForMedia:async () => {if(missing)throw new Error('Missing score');},
      registerScore(owner,track){assert.equal(owner,signal);assert.equal(track,score);registrations += 1;return track;},
      releaseMedia(track){track?.pause();},
      createMap:() => ({prepare(){},draw(){}}),mapPortraits:() => [],
      createPaper:() => ({prepare(){},begin(){},frame(){},close(){}}),
      portraits:() => ({load(){},portrait:null,at(){}}),
    };
    const factory = evaluate([soundSource,scoreSource,source,';createEvent;'].join('\n'),helpers);
    const event = factory({
      T:{Group:class {removeFromParent(){}},CanvasTexture:class {}},
      root:{add(){}},world:{compileEvent(){}},win:Win,signal,
    });
    await event.prepare({music:preloadMusic});
    assert.deepEqual(score.calls.filter(call => call.action === 'play'),[]);
    assert.equal(Boolean(score.src),preloadMusic);
    assert.equal(event.duration,66);
    await event.begin({finder:{emote:'PEPE'},variant:'4THOT',route:'screen',sound,music});
    if(music)assert.ok(score.src.endsWith('/audio/score.webm'));
    // Sample the first paper tick on the real event clock.
    event.frame(1.55,{});
    assert.equal(effects,sound ? 1 : 0);
    assert.deepEqual(score.calls.filter(call => call.action === 'play'),
      music && !missing ? [{action:'play',second:0}] : []);
    assert.equal(registrations,music && !missing ? 1 : 0);
    event.close();
    assert.equal(score.paused,true);
    cases.push({sound,music,missing,preloadMusic,effects,registrations});
  }
  return {duration:66,cases,scope:'Opening score, effects and Music switches, missing score fallback and close. Baked audio is not simulated.'};
}

async function dementors() {
  const js = eventSource('dementors');
  const sound = eventSource('dementors','sound.js');
  const source = sound.slice(sound.indexOf('export function createSound('))
    .replace('export function','function').replaceAll('import.meta.url','moduleUrl');
  assert.match(js,/\bduration:\s*112\b/);
  const cases = [];
  for (const [sound,music,missing] of [
    [true,true,false], [true,false,false], [false,true,false], [false,false,false],
    [true,true,true],
  ]) {
    const tracks = [];
    const registrations = [];
    const signal = new AbortController().signal;
    const win = {document:{createElement(){
      const track = media({load(){}});
      tracks.push(track);
      return track;
    }}};
    const createSound = evaluate(source + ';createSound;',{
      URL,moduleUrl:'file:///candidate/special-events/dementors/sound.js',
      console:{warn(){}},
      waitForMedia:async track => {
        if(missing && track.src.endsWith('/converge.webm'))throw new Error('Missing score');
      },
      registerScore(owner,track){assert.equal(owner,signal);registrations.push(track);return track;},
      releaseMedia(track){track.pause();},
    });
    const audio = createSound(win,signal);
    await audio.prepare();
    assert.equal(tracks.length,2);
    const [fx,score] = tracks;
    assert.ok(fx.src.endsWith('/audio/janitor-boost.webm'));
    assert.ok(score.src.endsWith('/audio/converge.webm'));
    const plays = track => track.calls.filter(call => call.action === 'play');
    assert.equal(plays(fx).length+plays(score).length,0);
    audio.begin({sound,music,side:1,hook:-1});
    assert.deepEqual(plays(fx),sound ? [{action:'play',second:0}] : []);
    assert.deepEqual(plays(score),music && !missing ? [{action:'play',second:0}] : []);
    assert.ok(registrations.every(track => track === score));
    if(music && !missing)assert.equal(registrations.length,1);
    if(missing)assert.equal(registrations.length,0);
    audio.frame(72);
    if(sound)near(fx.currentTime,72);
    if(music && !missing)near(score.currentTime,72);
    audio.close();
    assert.ok(fx.paused && score.paused);
    audio.dispose();
    cases.push({sound,music,missing});
  }
  return {duration:112,cases,scope:'Opening tracks, independent switches, missing score fallback, clock recovery and close. The mastered mix is not simulated.'};
}

function heist() {
  const js = eventSource('heist');
  const film = eventSource('heist','heist-film.js');
  const shot = eventSource('heist','heist-shot.js');
  const timing = [sourceLine(shot,'export const length=').replace('export const length','const vaultLength'),
    sourceLine(film,'const climb ='),sourceLine(film,'export const length =').replace('export ',''),
    sourceLine(js,'const ENTER ='),sourceLine(js,'const BACK ='),sourceLine(js,'  const trims=')].join('\n');
  const frame = extract(js,'  function frame(t,state){','    r.time=t;');
  const audio = media();
  const trims = [];
  const interiorFrames = [];
  const env = {
    run:{options:{sound:true},film:{frame(t){interiorFrames.push(t);}}},
    audio,signal:abort,sm:smoothstep,cover:{style:{}},stage:{style:{}},door:{hide(){}},
    amplify(){env.trim={gain:{setTargetAtTime(value){trims.push(value);}}};},trim:null,
    ctx:{currentTime:0},releaseFilm(r){r.film=null;},
  };
  const act = evaluate(timing+'\n'+frame+'};({frame,back:BACK});',env);
  act.frame(10.99);
  assert.equal(audio.calls.length,0);
  act.frame(11);
  assert.deepEqual(audio.calls,[{action:'play',second:0}]);
  act.frame(57.4);
  near(audio.currentTime,46.4);
  near(trims.at(-1),10**(-5/20));
  act.frame(act.back);
  assert.equal(audio.paused,true);
  assert.equal(env.run.film,null);
  env.run={options:{sound:false},film:{frame(){}}};
  act.frame(11);
  assert.equal(audio.calls.filter(call=>call.action==='play').length,1);
  return {start:11,stop:act.back,trims,interiorFrames,calls:audio.calls,
    scope:'Effects-only entry and exit, footage-relative foley seek and authored gain trim.'};
}

async function ufo() {
  const js = eventSource('ufo');
  const starts = [];
  const stops = [];
  let opens = 0;
  let closes = 0;
  const param = () => ({setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
  const node = () => ({connect(target) {return target;}});
  function AudioContext() {
    opens += 1;
    return {currentTime:10,destination:node(),resume:()=>Promise.resolve(),
      createGain:()=>({...node(),gain:param()}),
      createOscillator:()=>({...node(),frequency:param(),start(t){starts.push(t-10);},stop(t){stops.push(t-10);}}),
      close(){closes += 1;return Promise.resolve();},
    };
  }
  const sound = extract(js,'function flightSound(){','export function createEvent(');
  const begin = extract(js,' async function begin(options){',' function frame(t,s){');
  const actions = evaluate('let run;'+sound+begin+';({begin,finish:()=>run.quiet?.()});',{
    AudioContext,disposed:false,signal:abort,prepare:()=>null,root:{add(){}},rig:{},fx:{show(){}},
  });
  const cast = [{pos:[0,0,0]}];
  await actions.begin({sound:false,cast});
  assert.equal(opens,0);
  await actions.begin({sound:true,cast});
  assert.equal(opens,1);
  near(Math.min(...starts),0);
  near(Math.max(...stops),31.7);
  assert.ok(starts.some(t=>Math.abs(t-18.64)<1e-6));
  assert.ok(starts.some(t=>Math.abs(t-19.69)<1e-6));
  assert.equal(starts.length,stops.length);
  await actions.finish();
  assert.equal(closes,1);
  assert.ok(js.includes('current?.quiet?.();'));
  return {oscillators:starts.length,finalStop:Math.max(...stops),
    scope:'Effects-only synthesis scheduling and sound-off/cleanup paths. No media playback or rendered audio.'};
}

async function main() {
  const checker = createHash('sha256').update(readFileSync(__filename)).digest('hex');
  const checks = {nope, dig:minecraft, oz, 'dune-training':dune, cctv, horizon, sorting,
    agent,kiss,western,kernel,whiplash,tunnel,lotr,'marauders-map':maraudersMap,dementors,heist,ufo};
  const results = {};
  let failures = 0;
  for (const [event, test] of Object.entries(checks)) {
    inputs = {};
    try {
      results[event] = {status:'passed',inputs,...await test()};
    } catch (error) {
      failures += 1;
      results[event] = {status:'failed',inputs,error:String(error)};
      console.error(event + ': ' + error);
    }
  }
  const report = {version:1,method:'offline-event-logic',checker,results};
  const json = JSON.stringify(report,null,2) + '\n';
  if (output) writeFileSync(output,json);
  else process.stdout.write(json);
  process.exitCode = failures ? 1 : 0;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
