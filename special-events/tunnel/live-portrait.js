const pixelsPerCSS = 4;
const filmFrames = 1056;
const filmFPS = 24;
const identity = [1, 0, 0, 1, 0, 0];
const fullCell = Object.freeze([0, 0, 1, 1]);

function frameAt(job) {
  if (job.seek) {
    let lastTick, pose;
    return ms => {
      const tick = Math.floor(ms / job.tick + 1e-9);
      if (tick !== lastTick) {
        pose = job.seek(tick * job.tick);
        lastTick = tick;
      }
      return pose;
    };
  }

  let duration = 0;
  const ends = job.frames.map(frame => duration += frame.ms);
  const intro = job.intro || 0;
  const cycle = duration - intro;
  const offset = job.offset || 0;
  return ms => {
    if (job.plays > 0 && ms >= intro + cycle * job.plays) ms = duration;
    else if (!job.once && ms >= intro && cycle > 0) {
      const elapsed = (ms - intro + offset) % cycle;
      ms = intro + (elapsed < 0 ? elapsed + cycle : elapsed);
    }
    let low = 0, high = ends.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (ms < ends[mid]) high = mid;
      else low = mid + 1;
    }
    return job.frames[low];
  };
}

function affine(win, css, origin) {
  if (!css || css === 'none') return identity;
  const matrix = new win.DOMMatrixReadOnly(css);
  const [x, y, z = 0] = origin;
  // CSS applies the transform to the face plane relative to transform-origin.
  // Orthographic 3D matrices can also be drawn on that plane with Canvas 2D.
  const w = matrix.m44 - matrix.m34 * z;
  if (matrix.m14 || matrix.m24 || !w) throw Error('Unsupported perspective on the tunnel emote.');
  const a = matrix.m11 / w, b = matrix.m12 / w;
  const c = matrix.m21 / w, d = matrix.m22 / w;
  const e = x + (matrix.m41 - matrix.m31 * z) / w - a * x - c * y;
  const f = y + (matrix.m42 - matrix.m32 * z) / w - b * x - d * y;
  return [a, b, c, d, e, f];
}

function paint(win, ctx, job, frame, matrix, left, top, tint) {
  const {src, sx, sy, sw, sh} = frame;
  const {w, h} = job;
  const [a, b, c, d, e, f] = matrix;
  ctx.save();
  try {
    ctx.setTransform(a * pixelsPerCSS, b * pixelsPerCSS, c * pixelsPerCSS,
      d * pixelsPerCSS, e * pixelsPerCSS - left, f * pixelsPerCSS - top);
    ctx.globalAlpha = frame.op ?? 1;
    ctx.filter = tint || frame.hue || 'none';
    const nw = src.naturalWidth || src.width, nh = src.naturalHeight || src.height;
    const wraps = frame.repeat && (sx < 0 || sy < 0 || sx + sw > nw + .001 || sy + sh > nh + .001);
    if (wraps) {
      // Fill in one operation so opacity and filtering apply across the seam.
      const pattern = ctx.createPattern(src, 'repeat');
      pattern.setTransform(new win.DOMMatrix([w / sw, 0, 0, h / sh, -(sx * w) / sw, -(sy * h) / sh]));
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
    }
  } finally {
    ctx.restore();
  }
}

function poseBounds([a, b, c, d, e, f], w, h) {
  // Include the whole transformed rectangle and its antialiased edge.
  return {
    left: Math.floor((e + Math.min(0, a * w) + Math.min(0, c * h)) * pixelsPerCSS) - 1,
    top: Math.floor((f + Math.min(0, b * w) + Math.min(0, d * h)) * pixelsPerCSS) - 1,
    right: Math.ceil((e + Math.max(0, a * w) + Math.max(0, c * h)) * pixelsPerCSS) + 1,
    bottom: Math.ceil((f + Math.max(0, b * w) + Math.max(0, d * h)) * pixelsPerCSS) + 1,
  };
}

function includeAlpha(union, area, ctx, width, height) {
  const {data} = ctx.getImageData(0, 0, width, height);
  const stride = width * 4;
  for (let y = 0; y < height; y++) {
    const start = y * stride + 3;
    const end = start + stride;
    let first = start;
    while (first < end && !data[first]) first += 4;
    if (first === end) continue;
    let last = end - 4;
    while (!data[last]) last -= 4;
    union.left = Math.min(union.left, area.left + (first - start) / 4);
    union.right = Math.max(union.right, area.left + (last - start) / 4 + 1);
    union.top = Math.min(union.top, area.top + y);
    union.bottom = Math.max(union.bottom, area.top + y + 1);
  }
}

function samePose(a, b) {
  return a === b || (a && b && a.src === b.src && a.sx === b.sx && a.sy === b.sy &&
    a.sw === b.sw && a.sh === b.sh && a.tf === b.tf && a.op === b.op &&
    a.repeat === b.repeat && a.hue === b.hue);
}

async function visibleBounds(win, job, getFrame, transform, tint, signal) {
  const union = {left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity};
  const scratch = win.document.createElement('canvas');
  scratch.width = 0;
  scratch.height = 0;
  const ctx = scratch.getContext('2d', {willReadFrequently: true});
  const seen = new Map();
  const count = job.seek ? filmFrames : job.frames.length;
  let yieldAt = win.performance.now() + 8;
  let last;
  try {
    for (let i = 0; i < count; i++) {
      if (win.performance.now() >= yieldAt) {
        if (win.scheduler?.yield) await win.scheduler.yield();
        else await new Promise(resolve => win.setTimeout(resolve, 0));
        signal.throwIfAborted();
        yieldAt = win.performance.now() + 8;
      }
      // A seek job can have independent CSS and image clocks. Analyze the
      // same playback times as the plate, even if no shared loop is known.
      const frame = job.seek ? getFrame(i * 1000 / filmFPS) : job.frames[i];
      if (samePose(last, frame) || frame.op === 0) continue;
      last = frame;
      let poses = seen.get(frame.src);
      if (!poses) seen.set(frame.src, poses = new Set());
      const key = [frame.sx, frame.sy, frame.sw, frame.sh, frame.tf, frame.op, frame.repeat].join('|');
      if (poses.has(key)) continue;
      poses.add(key);
      const matrix = transform(frame);
      const area = poseBounds(matrix, job.w, job.h);
      if (area.left >= union.left && area.top >= union.top && area.right <= union.right && area.bottom <= union.bottom) continue;
      const width = area.right - area.left, height = area.bottom - area.top;
      if (scratch.width < width) scratch.width = width;
      if (scratch.height < height) scratch.height = height;
      ctx.clearRect(0, 0, width, height);
      paint(win, ctx, job, frame, matrix, area.left, area.top, tint);
      includeAlpha(union, area, ctx, width, height);
    }
  } finally {
    scratch.width = 0;
    scratch.height = 0;
  }
  return union;
}

export async function livePortrait(win, name, signal, tint, position) {
  signal.throwIfAborted();
  if (!win.GLEmotes) throw Error('The auditorium emote loader is unavailable.');
  let job = await win.GLEmotes.emoteFrames(name, false, position || null);
  signal.throwIfAborted();
  if (!job?.frames?.length) throw Error('Missing tunnel emote ' + name + '.');
  // The current Chatting sheet only gets its single-emote CSS in a .text
  // message. A seat has no chat wrapper, so it can expose all ten cells.
  // Restrict the repair to that sheet and only when it arrived uncut.
  if (job.scaled?.sourceFile === '6b18824861ed5.png' && job.w === 320 && job.frames.length === 1) {
    const raw = job.frames[0], sw = raw.sw / 10;
    job = {...job, w: 32, origin: [16,16], frames: [0,1,2,3].map(i =>
      ({...raw, sx: i * sw, sw, ms: 75}))};
  }

  const origin = job.origin || [job.w / 2, job.h / 2];
  const transform = frame => affine(win, frame.tf, origin);
  let getFrame = frameAt(job);
  const {left, top, right, bottom} = await visibleBounds(win, job, getFrame, transform, tint, signal);
  signal.throwIfAborted();
  if (!(right > left && bottom > top)) throw Error('No visible pixels in tunnel emote ' + name + '.');

  const source = win.document.createElement('canvas');
  const width = source.width = right - left;
  const height = source.height = bottom - top;
  const ctx = source.getContext('2d');
  let previous, result;
  function frame(ms) {
    if (!job) return null;
    const pose = getFrame(Math.max(0, ms));
    if (samePose(previous, pose)) return result;
    ctx.clearRect(0, 0, width, height);
    paint(win, ctx, job, pose, transform(pose), left, top, tint);
    previous = pose;
    return result = {source, cell: fullCell, version: (result?.version ?? -1) + 1};
  }
  function dispose() {
    if (!job) return;
    signal.removeEventListener('abort', dispose);
    job = null;
    getFrame = null;
    previous = null;
    result = null;
    source.width = 0;
    source.height = 0;
  }
  signal.addEventListener('abort', dispose, {once: true});
  return {width, height, frame, dispose};
}
