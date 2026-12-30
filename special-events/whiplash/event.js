import {createOpening} from './opening.js';
import {makeCoverage} from './coverage.js';
import {dressRoom} from './room.js';
import {loadEventModel, primeEventTextures} from '../../shared/event-model.js';
import {registerScore, releaseMedia, waitForMedia} from '../../shared/feature-media.js';
import {duckMusic} from '../../shared/agents-sound.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {createWhiplashWalk, ROOM_ENTER, ROOM_EXIT, DURATION} from './walk.js';
import {createPerformance} from './performance.js';
import {createCast, addPodium} from './company.js';
import {createLens} from './lens.js';

const LEAD = 12.012, END = LEAD + 4886 * 1001 / 30000;
const file = path => new URL(path, import.meta.url);

// Hold the last authored tuple for sparse channels. All transforms are local, Y up.
function offset(track, frame) {
  if (track.constant) return 0;
  if (!track.frames) return (frame - 1) * 10;
  let lo = 0, hi = track.frames.length;
  while (lo + 1 < hi) {
    const i = (lo + hi) >> 1;
    if (track.frames[i] <= frame) lo = i;
    else hi = i;
  }
  return 10 * lo;
}

function pose(object, track, frame, camera = false) {
  const i = offset(track, frame), data = track.data;
  object.position.fromArray(data, i);
  object.quaternion.fromArray(data, i + 3);
  if (!camera) object.scale.fromArray(data, i + 7);
  else {
    object.fov = data[i + 7];
    object.focus = data[i + 8];
    object.userData.stop = data[i + 9];
  }
}

export function createEvent(context) {
  const {T, win, marks, signal} = context;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(45, 2.4, .025, 60);
  const walk = createWhiplashWalk(context);
  const audio = win.document.createElement('audio');
  const layer = win.document.createElement('div');
  const fade = win.document.createElement('div');
  layer.style.cssText = 'position:absolute;inset:0;display:none;place-items:center;background:#000;pointer-events:none';
  fade.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none';
  let opening,coverage,room;
  let timeline, lens, cast, perform, podium, disposed = false, closed = false;
  let lastTime = -1, lastProgress = 0, failed = false;
  const bindings = [];
  let bass;

  async function prepare() {
    signal.throwIfAborted();
    audio.preload = 'auto';
    audio.src = file('audio/performance.webm');
    const [score] = await Promise.all([
      fetch(file('models/timeline.json'), {signal}).then(r => {
        if (!r.ok) throw Error('Missing Whiplash camera track');
        return r.json();
      }),
      waitForMedia(audio,signal,'Whiplash audio unavailable'),
      walk.prepare(signal)
    ]);
    signal.throwIfAborted();
    timeline = score;
    const stage = await loadEventModel(file('models/stage.glb'), signal, 'Whiplash stage');
    if (signal.aborted) { disposeOwned(stage); signal.throwIfAborted(); }
    scene.add(stage);
    const objects = new Map();
    const stained=new Set();
    stage.traverse(o => {
      objects.set(o.userData.whiplashName || o.name, o);
      if(/Upright.Bass/.test(o.userData.whiplashName||o.name))bass=o;
      const m=o.material;
      if(!m?.color||stained.has(m))return;
      stained.add(m);
      if(/Oak plank/.test(m.name)){m.color.multiplyScalar(.52);m.roughness=.53;}
      if(/Walnut field|walnut molding|Walnut satin|Smoke brown|print matte|pigment/i.test(m.name))m.color.multiplyScalar(.60);
      if(/Bass amber|Bass stained/.test(m.name))m.color.multiplyScalar(.46);
    });
    cast = createCast(T, win, scene, timeline.nodes, signal);
    for (const track of timeline.nodes) {
      const target = objects.get(track.name) || cast.anchors.get(track.name);
      if (!target) throw Error('Missing Whiplash actor ' + track.name);
      bindings.push({target,track});
    }
    podium = addPodium(T,scene,objects,cast);
    perform = createPerformance(T,stage,cast);
    await cast.prepare();
    signal.throwIfAborted();
    coverage=makeCoverage(T,scene,objects,cast);
    opening=createOpening(T,scene,cast);
    room=dressRoom(T,scene,stage,objects,cast);
    lens = createLens(T,win,scene,timeline.lights);
    layer.append(lens.canvas);
    draw(15, false);
    await primeEventTextures(lens.renderer,signal,scene);
    signal.throwIfAborted();
    await lens.renderer.compileAsync(scene,camera);
    signal.throwIfAborted();
    draw(15);
    draw(85);
  }

  function draw(t, render = true) {
    // Compress only the two silent Blender handles. Never stretch a V2 frame.
    const s = t < LEAD ? T.MathUtils.mapLinear(t, ROOM_ENTER, LEAD, 2.33, LEAD) :
      t > END ? T.MathUtils.mapLinear(t, END, ROOM_EXIT, END, 179.98) : t;
    const frame = T.MathUtils.clamp(1 + Math.floor(s * 30000 / 1001 + 1e-7),1,timeline.frameEnd);
    const track = timeline.cameras[timeline.activeCamera[frame-1]];
    pose(camera,track,frame,true);
    const next=timeline.shots.findIndex(cut=>cut.frame>frame);
    const n=next<0?timeline.shots.length-3:next-3;
    const a=timeline.shots[n+2].frame,b=timeline.shots[n+3]?.frame||timeline.frameEnd+1;
    const u=(frame-a)/Math.max(1,b-a-1);
    const elapsed=s-LEAD;
    camera.userData.cut=n;
    if(bass)bass.visible=![15,18,20,22,24,38,40,42,44,46,48,50,52,54,58,60,62].includes(n);
    if(n===56||n===57){
      camera.fov*=.845;
      camera.userData.stop=.81;
      if(n===56)camera.lookAt(3.43,1.23,-.99);
      if(n===57){
        camera.position.set(6.56,1.46,-1.82);
        camera.lookAt(5.45,1.226,-2.61);
        camera.fov=22.8;
      }
    }
    coverage.setLens(camera,n,elapsed,u);
    camera.updateProjectionMatrix();
    for (const {target,track} of bindings) pose(target, track, frame);
    cast.act(camera,s-LEAD,track.name,t);
    perform(s - LEAD);
    coverage.block(camera,n,elapsed,u);
    if (['10 student','12 single','07 recovery','09 teacher'].includes(track.name)) {
      camera.updateMatrixWorld();
      const principal=track.name==='09 teacher'?cast.teacher:cast.student;
      camera.focus=-principal.position.clone().applyMatrix4(camera.matrixWorldInverse).z;
    }
    if(n===16||n===56||n===57){
      camera.updateMatrixWorld();
      let best=Infinity;
      const v=new T.Vector3();
      for(const actor of cast.anchors.values()){
        if(!actor.name.startsWith('Band'))continue;
        v.copy(actor.position).project(camera);
        if(v.z>1||v.z<0)continue;
        const score=v.x*v.x+v.y*v.y*.08;
        if(score<best){best=score;camera.focus=-v.copy(actor.position).applyMatrix4(camera.matrixWorldInverse).z;}
      }
    }
    podium(s-LEAD);
    opening(camera,n,elapsed,u);
    room(camera,n,elapsed,u);
    if (render) lens.draw(camera,frame);
  }

  async function begin(options) {
    signal.throwIfAborted();
    await cast.select(options);
    signal.throwIfAborted();
    walk.begin(options);
    marks.append(layer,fade);
    audio.muted = options.sound === false;
    registerScore(signal,audio);
    await audio.play();
    signal.throwIfAborted();
    if (!audio.muted) duckMusic();
  }

  function clock(wall) {
    if (audio.ended) return DURATION;
    const now = audio.currentTime;
    if (now > lastTime) { lastProgress = wall; lastTime = now; }
    if (audio.error || wall - lastProgress > 4) failed = true;
    return now;
  }

  function frame(t,snapshot) {
    if (failed) throw Error('Whiplash audio stalled');
    walk.frame(t,snapshot);
    const inside = t >= ROOM_ENTER && t < ROOM_EXIT;
    layer.style.display = inside ? 'grid' : 'none';
    const dist = Math.min(Math.abs(t-ROOM_ENTER),Math.abs(t-ROOM_EXIT));
    fade.style.opacity = String(1-T.MathUtils.smoothstep(dist,.025,.24));
    if (inside) draw(t);
  }

  function close() {
    if (closed) return;
    closed = true;
    audio.pause();
    layer.remove(); fade.remove();
    walk.close();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    try { close(); }
    finally {
      releaseMedia(audio);
      try { walk.dispose(); disposeOwned(scene); }
      finally { lens?.dispose(); }
    }
  }
  return {duration:DURATION, prepare, begin, clock, frame, close, dispose,
    status(t) { return t < ROOM_ENTER ? 'Called to rehearsal' : t < END ? 'Whiplash' : 'Back to the auditorium'; }};
}
