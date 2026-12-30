const READ_START = 9.15;
const VERDICT_START = 15.94;

// Jaw, rounding, spread, lip press and lower-lip tuck. The vowels drive the jaw,
// while the felt edges sell the consonants and keep the opening from flapping.
const shapes = {
  rest: [0, 0, 0, 0, 0],
  seal: [0, .03, 0, .92, 0],
  hum: [.025, .18, 0, .75, 0],
  bite: [.12, .01, .13, .06, .79],
  dental: [.19, .02, .23, .04, .34],
  hiss: [.13, .01, .42, .1, .25],
  tongue: [.21, .01, .16, .07, .11],
  lax: [.32, .08, .1, 0, .08],
  ee: [.32, .01, .67, 0, .08],
  eh: [.53, .02, .38, 0, .03],
  ah: [.76, .05, .13, 0, 0],
  oh: [.47, .62, .01, 0, 0],
  oo: [.27, .81, 0, .01, 0],
  call: [.95, .05, .33, 0, 0],
  cheer: [.76, .01, .8, 0, 0],
};

const clamp = value => Math.max(0, Math.min(1, value));
const mix = (from, to, weight) => from + (to - from) * weight;

function ease(value, start, end) {
  const x = clamp((value - start) / (end - start));
  return x * x * (3 - 2 * x);
}

function gesture(time, start, peak, release, end) {
  return ease(time, start, peak) * (1 - ease(time, release, end));
}

function blink(time, start) {
  return gesture(time, start, start + .065, start + .083, start + .205);
}

function track(text, wordStarts, marks) {
  const words = [...text.matchAll(/[A-Za-z]+/g)].map((match, i) => ({
    index: match.index,
    time: wordStarts[i],
  }));
  const keys = marks.map(([time, name, strength = 1]) => ({
    time,
    pose: shapes[name].map(value => value * strength),
  }));
  return { words, keys, end: keys[keys.length - 1].time };
}

// Times are relative to the decoded Lab dialogue clips. The quiet reverb tails
// do not count as more syllables. The first pose sometimes leads the sound.
const reads = [
  track('Hmm... difficult. Very difficult.', [.04, 1.40, 2.99, 3.38], [
    [-.105, 'rest'], [.015, 'seal', .46], [.13, 'hum'], [.255, 'hum', .87],
    [.35, 'seal', .43], [.45, 'rest'],
    [1.31, 'rest'], [1.41, 'tongue'], [1.47, 'ee', .8], [1.54, 'bite'],
    [1.62, 'eh', .83], [1.7, 'tongue'], [1.79, 'lax', .91], [1.91, 'tongue'],
    [2.02, 'dental', .52], [2.115, 'rest'],
    [2.9, 'rest'], [3, 'bite'], [3.105, 'eh', .93], [3.215, 'lax', .85],
    [3.275, 'ee', .72], [3.362, 'tongue'], [3.426, 'ee', .89], [3.50, 'bite'],
    [3.56, 'eh', .94], [3.65, 'tongue'], [3.752, 'lax'], [3.861, 'tongue'],
    [3.94, 'dental', .65], [4.075, 'rest'],
  ]),
  track('Ah, right then. Plenty of courage, I see.', [.034, .48, .765, 2.14, 2.46, 2.73, 3.405, 3.53], [
    [-.095, 'rest'], [.028, 'lax', .8], [.125, 'ah', .89], [.205, 'ah', .66],
    [.32, 'rest'], [.42, 'rest'], [.493, 'oh', .53], [.548, 'ah', .89],
    [.646, 'ee', .65], [.723, 'tongue'], [.783, 'dental'], [.858, 'eh', .78],
    [.958, 'tongue', .68], [1.09, 'rest'],
    [2.05, 'rest'], [2.13, 'seal'], [2.181, 'tongue'], [2.261, 'eh', .98],
    [2.337, 'tongue'], [2.405, 'ee', .75], [2.49, 'lax', .76],
    [2.59, 'bite', .7], [2.668, 'tongue', .55], [2.738, 'tongue', .8],
    [2.81, 'ah', .74], [2.89, 'oh', .79], [2.99, 'ee', .71],
    [3.124, 'dental', .77], [3.235, 'rest'], [3.342, 'rest'],
    [3.456, 'ah', .78], [3.511, 'ee', .59], [3.583, 'hiss'],
    [3.725, 'ee', 1.02], [3.804, 'ee', .73], [3.955, 'rest'],
  ]),
  track('Interesting. You typed that with the film still playing?', [
    .025, 1.797, 1.956, 2.335, 2.547, 2.697, 2.825, 3.115, 3.547,
  ], [
    [-.105, 'rest'], [.047, 'ee', .79], [.139, 'lax', .65], [.22, 'tongue'],
    [.297, 'eh', .84], [.397, 'lax', .68], [.465, 'hiss'], [.545, 'tongue'],
    [.631, 'ee', .76], [.734, 'tongue', .55], [.842, 'rest'],
    [1.698, 'rest'], [1.801, 'ee', .68], [1.883, 'oo'], [1.947, 'tongue', .73],
    [2.057, 'ah', .89], [2.133, 'ee', .73], [2.21, 'seal', .93],
    [2.289, 'tongue', .58], [2.343, 'dental'], [2.395, 'ah', .8],
    [2.484, 'tongue', .81], [2.55, 'oo', .83], [2.612, 'ee', .67],
    [2.677, 'dental'], [2.752, 'lax', .68], [2.837, 'bite'],
    [2.947, 'ee', .83], [3.036, 'tongue'], [3.104, 'hum', .87],
    [3.206, 'hiss'], [3.292, 'tongue', .8], [3.365, 'ee', .89],
    [3.445, 'tongue', .76], [3.53, 'seal'], [3.585, 'tongue'],
    [3.658, 'eh'], [3.736, 'ee', .98], [3.796, 'ee', .63],
    [3.912, 'tongue', .53], [4.042, 'rest'],
  ]),
];

const verdicts = {
  PEPE: track('Pep eh!', [.042, .418], [
    [-.145, 'rest'], [-.026, 'seal', .77], [.052, 'seal'], [.122, 'eh', .76],
    [.214, 'call'], [.278, 'eh', .87], [.341, 'seal'], [.395, 'seal'],
    [.475, 'call', .95], [.565, 'eh', .94], [.647, 'cheer', .72], [.81, 'rest'],
  ]),
  YEE: track('Ye!', [.066], [
    [-.105, 'rest'], [.032, 'ee', .61], [.107, 'cheer', .83],
    [.184, 'cheer'], [.267, 'cheer', .87], [.346, 'ee', .9],
    [.42, 'ee', .45], [.54, 'rest'],
  ]),
};

function mouthAt({ keys }, time) {
  const nextIndex = keys.findIndex(key => time < key.time);
  if (nextIndex < 1) return shapes.rest;
  const before = keys[nextIndex - 1];
  const after = keys[nextIndex];
  const amount = ease(time, before.time, after.time);
  return before.pose.map((value, axis) => mix(value, after.pose[axis], amount));
}

function mouthClock(track, kind, fallback, speech) {
  if (speech?.kind !== kind || !Number.isFinite(speech.elapsed)) return fallback;
  if (speech.ended) return Math.max(track.end + .2, speech.elapsed);
  if (speech.index < 0 || !Number.isFinite(speech.wordAge)) return speech.elapsed;

  // Speech synthesis reports character positions. The local files have no
  // boundary events and already provide the exact elapsed sample time.
  const word = track.words.findLast(word => word.index <= speech.index);
  return word ? word.time + Math.max(0, speech.wordAge) : speech.elapsed;
}

// Lead the lip movement with the folds. Peering favors one side, and a blink
// releases to that expression a few frames later on the other side.
function readActing(read, time) {
  if (read === reads[0]) {
    const listen = gesture(time, -.34, .18, .47, 1.39);
    const doubt = gesture(time, .55, 1.19, 1.71, 2.4);
    const weigh = gesture(time, 2.13, 2.58, 2.85, 3.33);
    const insist = gesture(time, 2.93, 3.16, 3.25, 3.51);
    const finish = gesture(time, 3.51, 3.92, 4.25, 4.91);
    return {
      pitch: .047 * listen - .058 * doubt + .064 * insist + .045 * finish,
      yaw: -.052 * listen + .041 * doubt + .059 * weigh - .054 * finish,
      roll: .055 * listen - .04 * doubt + .032 * weigh + .057 * finish,
      corner: .11 * listen + .24 * finish,
      brow: .19 * weigh + .15 * insist,
      tip: .21 * listen + .18 * insist + .14 * finish,
      left: .35 * listen + .46 * doubt - .28 * weigh + .36 * finish,
      right: -.19 * listen - .31 * doubt + .52 * weigh - .12 * insist + .19 * finish,
      blinkLeft: .79 * blink(time, .886) + .72 * blink(time, 2.381),
      blinkRight: .91 * blink(time, .858) + .62 * blink(time, 2.423),
    };
  }
  if (read === reads[1]) {
    const recognize = gesture(time, -.23, .08, .26, .73);
    const assess = gesture(time, .54, .985, 1.55, 2.26);
    const praise = gesture(time, 2.09, 2.83, 3.12, 3.42);
    const smile = gesture(time, 2.67, 3.57, 3.98, 4.61);
    return {
      pitch: -.092 * recognize + .03 * assess + .054 * praise + .038 * smile,
      yaw: .047 * recognize + .061 * assess - .045 * smile,
      roll: -.052 * recognize + .038 * assess + .044 * smile,
      corner: .08 * praise + .29 * smile,
      brow: .44 * recognize + .18 * praise,
      tip: .37 * recognize + .2 * praise + .12 * smile,
      left: -.48 * recognize + .4 * assess - .17 * praise + .25 * smile,
      right: -.22 * recognize - .18 * assess + .22 * praise + .32 * smile,
      blinkLeft: .81 * blink(time, 1.474) + .54 * blink(time, 3.909),
      blinkRight: .91 * blink(time, 1.442) + .65 * blink(time, 3.93),
    };
  }
  const curious = gesture(time, -.28, .29, .8, 1.48);
  const suspicion = gesture(time, .95, 1.61, 2.09, 2.41);
  const challenge = gesture(time, 1.82, 2.57, 3.04, 3.58);
  const question = gesture(time, 3.24, 3.8, 4.12, 4.86);
  return {
    pitch: -.043 * curious + .047 * suspicion + .073 * challenge - .1 * question,
    yaw: .056 * curious + .025 * suspicion - .09 * challenge + .052 * question,
    roll: -.072 * curious - .029 * suspicion + .066 * challenge - .082 * question,
    corner: .19 * curious + .21 * challenge - .15 * question,
    brow: .24 * curious + .11 * suspicion + .44 * question,
    tip: .27 * curious + .24 * challenge + .23 * question,
    left: -.39 * curious + .59 * suspicion + .17 * challenge - .36 * question,
    right: .29 * curious - .26 * suspicion + .55 * challenge + .17 * question,
    blinkLeft: .84 * blink(time, 1.193) + .65 * blink(time, 4.143),
    blinkRight: .7 * blink(time, 1.233) + .68 * blink(time, 4.118),
  };
}

function readFor(line) {
  if (line?.startsWith('Ah,')) return reads[1];
  if (line?.startsWith('Interesting.')) return reads[2];
  return reads[0];
}

export function createHatMotion(hat) {
  const morphNames = [
    'Open', 'Round', 'Spread', 'Press', 'LowerLip', 'Sneer', 'SneerLeft',
    'Brow', 'Tip', 'EyeFoldLeft', 'EyeFoldRight',
  ];
  const morphs = [];
  hat.traverse(object => {
    const weights = object.morphTargetInfluences;
    if (!weights || !object.morphTargetDictionary) return;
    const indices = morphNames.map(name => object.morphTargetDictionary[name]);
    if (indices.some(Number.isInteger)) morphs.push({ weights, indices });
  });

  // Stage placement resets the root transform before calling this pose function.
  return function animateHat({ t, u, line, house, drop, held, speech = null, take = 0 }) {
    const isPepe = house === 'PEPE';
    const tempo = [1, .82, 1.36, 1.12][take] ?? 1;
    const read = readFor(line);
    const verdict = verdicts[house] ?? verdicts.YEE;
    const isVerdict = u >= VERDICT_START - .145;
    const kind = isVerdict ? 'house' : 'read';
    const readTime = u - READ_START;
    const verdictTime = mouthClock(verdict, 'house', u - VERDICT_START, speech);
    const mouthTime = isVerdict ? verdictTime : mouthClock(read, 'read', readTime, speech);
    let [jaw, round, spread, press, lowerLip] = mouthAt(isVerdict ? verdict : read, mouthTime);
    const energy = speech?.kind === kind && Number.isFinite(speech.energy) ? speech.energy : null;
    // Alistair's pauses vary by take. Follow the decoded voice envelope.
    if (isVerdict && energy !== null) {
      const vowel = speech.ended ? 0 : ease(energy, .035, .74);
      const accent = take === 3 ? ease(verdictTime, .05, .52) : take === 1 ? 1 : .55;
      jaw = vowel * ((isPepe ? .85 : .72) + .13 * accent);
      spread = vowel * (isPepe ? .4 : .84);
      round = vowel * (isPepe ? .065 : .015);
      press = isPepe && !speech.ended ? .82 * (1 - vowel) * (1 - ease(verdictTime / tempo, .38, .62)) : 0;
      lowerLip = 0;
    } else if (!isVerdict && energy !== null) {
      const vowel = speech.ended ? 0 : ease(energy, .035, .78);
      jaw = vowel * (.63 + .12 * Math.sin(19 * mouthTime));
      round = vowel * (.28 + .19 * Math.sin(13 * mouthTime));
      spread = vowel * .48 - round * .7;
      press = (1 - vowel) * .17;
      lowerLip = vowel * .16;
    }
    const vocalEffort = energy === null ? 1 : .83 + .17 * ease(energy, .06, .58);

    const awake = drop * gesture(u, 7.28, 8.96, 18.4, 19.7);
    const settled = gesture(u, 7.36, 7.98, 8.09, 8.76);
    const recoil = gesture(u, 8.02, 8.32, 8.41, 8.88);
    const takeBreath = gesture(u, 8.71, 9.01, 9.09, 9.26);
    const actingTime = speech?.kind === 'read' && !speech.ended ? mouthClock(read, 'read', readTime, speech) : readTime;
    const readGesture = readActing(read, actingTime);
    const deliberate = gesture(u, 13.49, 14.25, 14.77, 15.48);
    const shiftFocus = gesture(u, 14.17, 14.78, 15.45, 15.98);
    const beat = (u - VERDICT_START) / tempo;
    const gather = gesture(beat, -.81, -.29, -.09, .12);
    const spring = gesture(beat, -.32, -.13, -.07, .14);
    const announce = (isPepe
      ? .77 * gesture(beat, .065, .208, .246, .393) + gesture(beat, .345, .523, .616, .897)
      : gesture(beat, .033, .183, .298, .71)) *
      (take === 1 ? 1.19 : take === 3 ? .64 + .52 * ease(beat, .03, isPepe ? .52 : .32) : 1);
    const tail = beat - (isPepe ? .62 : .32);
    const bounce = gesture(tail, .03, .2, .24, .49);
    const soundRelease = gesture(tail, .04, .29, .5, .94);
    const settleAfter = gesture(u, 16.81, 17.26, 17.63, 18.36);
    const lift = gesture(u, 18.75, 19.07, 19.25, 19.77);
    const breathe = Math.sin(t * 2.4) * held;

    hat.rotation.x += awake * (.054 * settled - .037 * recoil - .046 * takeBreath + readGesture.pitch +
      .063 * deliberate + .079 * gather - .102 * announce + .042 * settleAfter + .008 * breathe);
    hat.rotation.y += awake * (readGesture.yaw + .062 * deliberate - .032 * shiftFocus + (isPepe ? -.068 : .07) * announce);
    hat.rotation.z += awake * (-.068 * settled + .036 * recoil + readGesture.roll - .049 * deliberate +
      (isPepe ? .068 : -.054) * announce + .022 * settleAfter + .006 * breathe) - .048 * lift * drop;
    hat.position.y += awake * (-.012 * settled + .007 * recoil - .012 * gather + .012 * announce + .002 * breathe);

    const left = .04 + .27 * settled - .19 * takeBreath + readGesture.left + .39 * deliberate
      - .41 * shiftFocus - .25 * gather + (isPepe ? .15 : -.24) * announce + .42 * soundRelease;
    const right = .08 + .38 * settled - .28 * takeBreath + readGesture.right - .26 * deliberate
      + .35 * shiftFocus - .49 * gather + (isPepe ? -.28 : .21) * announce + .49 * soundRelease;
    const leftBlink = clamp(readGesture.blinkLeft + .77 * blink(u, 8.159) + .82 * blink(u, 14.676) + .59 * blink(u, 17.378));
    const rightBlink = clamp(readGesture.blinkRight + .86 * blink(u, 8.128) + .76 * blink(u, 14.642) + .71 * blink(u, 17.411));
    const foldLeft = Math.max(-1, Math.min(1, mix(left, 1, leftBlink))) * awake;
    const foldRight = Math.max(-1, Math.min(1, mix(right, 1, rightBlink))) * awake;
    const corner = readGesture.corner + .15 * deliberate + (isPepe ? .23 : .34) * settleAfter;
    const values = [
      jaw * vocalEffort * (1 - .5 * press) + .07 * takeBreath + .045 * gather,
      round + .064 * takeBreath,
      spread,
      press + .22 * deliberate * (1 - jaw) + .13 * settleAfter,
      lowerLip,
      corner + .066 * spread * (1 - .45 * jaw),
      .08 * spread + .11 * announce + .07 * soundRelease,
      .06 + .1 * recoil + .17 * takeBreath + readGesture.brow + .15 * spring + .37 * announce - .05 * bounce,
      .05 + .47 * settled + .18 * recoil + readGesture.tip + .21 * gather + .58 * announce +
        (take === 1 ? .27 : .17) * bounce + .12 * settleAfter,
    ].map(value => clamp(awake * value));
    values.push(foldLeft, foldRight);
    for (const { weights, indices } of morphs) {
      indices.forEach((index, i) => {
        if (Number.isInteger(index)) weights[index] = values[i];
      });
    }
  };
}
