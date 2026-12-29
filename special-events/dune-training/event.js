const assetBase = new URL('../../shared/', import.meta.url);
import {AVATAR_HEIGHT, createPracticeSword} from './dune-practice-sword.js';
import {createTrainingRoom, disposeTrainingRoom, trainingRenderer} from './dune-room.js';
import {createLeftDoor} from '../../shared/auditorium-left-door.js';
import {decodeEventAudio,registerScore,releaseMedia,scoreFade,waitForMedia} from '../../shared/feature-media.js';

// Scale the complete rig about the feet. Keep doorway coordinates in room units.
const RIG_SCALE = .65;
const STRIDES = 11;
const ENTER = 10.3;
const RETURN = 82;
const TOTAL = 94;
const SCORE_FADE_SECONDS = 4;
const ASSETS = new URL('../tools/dune-training/', assetBase);
const blocked = [
  {time:28.25, striker:0, height:1.33, windup:.90, arc:1.19},
  {time:30.03, striker:0, height:.64, windup:.57, arc:-.87},
  {time:32.05, striker:1, height:1.04, windup:.82, arc:.86},
  {time:37.1, striker:0, height:.92, windup:.65, arc:-.71},
  {time:38.25, striker:1, height:1.39, windup:.61, arc:1.11},
  {time:45.55, striker:1, height:.86, windup:.84, arc:-.63},
  {time:47.10, striker:0, height:1.13, windup:.48, arc:.93},
  {time:67.15, striker:0, height:.74, windup:.58, arc:-.87}
];
const breakthrough = 60.34;
const shieldClash = 48.62;
const endLesson = 74.7;
// Apply the same delay at both ends so the follower never shortens the walk.
const EXIT_GAP = 1.30;
const exitEnd = RETURN - .17 - EXIT_GAP;

export function createEvent({ T, root, win, marks, travel, signal }) {
  const V = T.Vector3;
  const sm = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
  let door, room, roomCameras, flank, prepared, backdrop, captured;
  const reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const contactPoint = new V();
  const tip = new V();
  const blue = new T.Color(0x528eff);
  let dialogue = [], voices, effects, score, audioStarted;

  const document = win.document;
  const cover = document.createElement('div');
  cover.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:black;opacity:0';
  const stage = document.createElement('div');
  stage.style.cssText = 'position:absolute;inset:0;display:none;place-items:center;background:#100e0e;pointer-events:none';
  const caption = document.createElement('div');
  caption.style.cssText = 'position:absolute;bottom:10%;left:0;right:0;text-align:center;color:#fff3da;font:600 31px Georgia;text-shadow:0 2px 9px #000;padding:0 11%;box-sizing:border-box';
  let cast, paths, dress, renderer, sound;

  function actorBillboard(index) {
    const group = new T.Group();
    group.scale.setScalar(RIG_SCALE);
    const texture = new T.CanvasTexture(document.createElement('canvas'));
    texture.colorSpace = T.SRGBColorSpace;
    const canvas = texture.image;
    canvas.width = canvas.height = 192;
    const ctx = canvas.getContext('2d');
    const hip = {left:.36,right:.36};
    let updateFace=()=>{};
    function bindFace(job){
      if(!group.parent || !job?.frames.length)return;
      const {frames,w,h}=job;
      const size=Math.max(192,Math.min(768,Math.ceil(Math.max(frames[0].sw,frames[0].sh))));
      const scale=size/Math.max(w,h);
      const dw=w*scale, dh=h*scale;
      if(canvas.width!==size){
        texture.dispose();
        canvas.width=canvas.height=size;
      }
      let total=0,last=-1;
      const ends=frames.map(f=>total+=f.ms||100);
      const intro=job.intro||0, loop=total-intro;
      updateFace=seconds=>{
        let time=reduced?0:seconds*1000;
        if(job.plays && time>=loop*job.plays)time=total;
        else if(!job.seek && !job.once && time>=intro && loop>0)
          time=intro+(time-intro+(job.offset||0))%loop;
        const index=job.seek ? Math.floor(time/(job.tick||16)) :
          Math.min(frames.length-1,ends.findIndex(end=>time<end));
        const key=index<0?frames.length-1:index;
        if(key===last)return;
        last=key;
        const f=job.seek?job.seek(time):frames[key];
        ctx.clearRect(0,0,size,size);
        ctx.save();
        ctx.translate((size-dw)/2,size-dh);
        ctx.scale(scale,scale);
        if(f.tf?.startsWith('matrix(')){
          const [x,y]=job.origin;
          ctx.translate(x,y);ctx.transform(...f.tf.slice(7,-1).split(',').map(Number));ctx.translate(-x,-y);
        }
        ctx.globalAlpha=f.op??1;
        if(f.hue)ctx.filter=f.hue;
        ctx.drawImage(f.src,f.sx,f.sy,f.sw,f.sh,0,0,w,h);
        const nw=f.src.naturalWidth||f.src.width;
        if(f.repeat && f.sx+f.sw>nw+.001)ctx.drawImage(f.src,f.sx-nw,f.sy,f.sw,f.sh,0,0,w,h);
        ctx.restore();
        texture.needsUpdate=true;
      };
      updateFace(0);
      // Keep the sword grip stable as the face animates.
      const probe=document.createElement('canvas');
      probe.width=probe.height=192;
      const measure=probe.getContext('2d');
      measure.drawImage(canvas,0,0,192,192);
      const pixels=measure.getImageData(0,0,192,192).data;
      let left=192, right=0;
      // Measure the lower portion of the visible portrait, clear of the
      // transparent card padding. Small isolated pixels do not define the hip.
      for(let x=0;x<192;x++){
        let occupied=0;
        for(let y=105;y<142;y++) if(pixels[(y*192+x)*4+3]>145) occupied++;
        if(occupied<11) continue;
        left=Math.min(left,x);
        right=Math.max(right,x);
      }
      const width = x=>T.MathUtils.clamp(Math.abs(x-96)*AVATAR_HEIGHT/192,.16,.69);
      if(right>left){
        const mirrored=texture.repeat.x<0;
        hip.left=width(mirrored?right:left);
        hip.right=width(mirrored?left:right);
      }
    }
    async function loadFace(walker, runSignal){
      const name=walker.kernelFace||walker.emName;
      const facing=win.SB.emoteFacing?.(name);
      // The rehearsal cameras stay on one side of the action. Mirror directional
      // art in place so both cards can face inward while still facing the lens.
      if ((facing === 'left' && index === 0) || (facing === 'right' && index === 1)) {
        texture.repeat.x = -1;
        texture.offset.x = 1;
      }
      ctx.font = 'bold 92px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#eedcb4';
      ctx.fillText(walker.emName.slice(0, 2), 96, 139);
      texture.needsUpdate=true;
      // Same 4x sprite sheet crops, APNG timing and local cpMOP as the auditorium.
      const job=await win.GLEmotes.emoteFrames(name).catch(()=>null);
      runSignal.throwIfAborted();
      if(job?.frames.length){bindFace(job);return}
      const src=win.SB.emotes.imageUrls.get(name);
      if(!src&&!walker.jan)return;
      const img=new win.Image();
      img.src=walker.jan?'assets/cpMOP.webp':'/dgg/emote-img?u='+encodeURIComponent(new URL(src,location.href).href);
      const cancel=()=>img.removeAttribute('src');
      runSignal.addEventListener('abort',cancel,{once:true});
      try{
        await img.decode();
        runSignal.throwIfAborted();
        const shape=walker.jan?{w:144,h:128}:win.SB.emoteSize(name);
        bindFace({...shape,frames:[{src:img,sx:0,sy:0,sw:Math.min(img.width,img.height*shape.w/shape.h),sh:img.height}]});
      }finally{runSignal.removeEventListener('abort',cancel)}
    }
    const card = new T.Sprite(new T.SpriteMaterial({ map: texture, alphaTest: .08, color: 0xe6d5bd }));
    card.center.set(.5, 0);
    card.scale.setScalar(AVATAR_HEIGHT);
    card.position.y = .02;
    group.add(card);
    const shadow = new T.Mesh(new T.CircleGeometry(.33, 36),
      new T.MeshBasicMaterial({ color: 0x130c07, transparent: true, opacity: .31, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.y = .63;
    shadow.position.y = .017;
    group.add(shadow);
    const {group:rig,blade} = createPracticeSword(T,index===1);
    const sleeve = new T.Mesh(new T.CapsuleGeometry(.068,1,4,9),
      new T.MeshBasicMaterial({color:index===1?0x535a5b:0x807a66}));
    // Opaque props draw first. Leave the depth buffer clear for the transparent
    // portrait, whose billboard depth is constant even on high camera angles.
    sleeve.material.depthWrite=false;
    sleeve.renderOrder=-1;
    let layer=1;
    rig.traverse(part=>{
      if(!part.isMesh)return;
      part.material.depthWrite=false;
      part.renderOrder=layer++;
    });
    group.add(sleeve,rig);
    // Sample the actual rendered portraits and room once per active frame.
    // The framebuffer is already display-encoded. Do not tone-map it again.
    const shield = new T.Mesh(new T.SphereGeometry(1, 48, 32),
      new T.ShaderMaterial({
        transparent:true, depthWrite:false,
        uniforms:{
          sceneColor:{value:backdrop}, tint:{value:new T.Color()}, power:{value:0},
          source:{value:new T.Vector2()}, age:{value:0}, bend:{value:reduced?0:1}
        },
        vertexShader:`
          varying vec3 n, v;
          void main(){
            vec4 q=modelViewMatrix*vec4(position,1.);
            n=normalMatrix*normal;
            v=-q.xyz;
            gl_Position=projectionMatrix*q;
          }`,
        fragmentShader:`
          varying vec3 n, v;
          uniform sampler2D sceneColor;
          uniform vec3 tint;
          uniform vec2 source;
          uniform float age, power, bend;
          void main(){
            vec2 size=vec2(textureSize(sceneColor,0));
            vec2 uv=gl_FragCoord.xy/size;
            vec2 delta=(uv-source)*size;
            float d=length(delta);
            float rim=pow(1.-clamp(dot(normalize(n),normalize(v)),0.,1.),1.85);
            float phase=d-410.*age;
            float wave=exp(-abs(phase)*.024);
            float crest=exp(-abs(phase)*.12);
            float hot=exp(-d*.045-age*5.);
            vec2 shift=delta/max(1.,d)*wave*sin(phase*.14)*9.;
            vec3 behind=texture2D(sceneColor,uv+shift*bend*power/size).rgb;
            vec3 glow=tint*(.07+.79*rim+.45*crest+.14*wave)+vec3(.96)*hot;
            gl_FragColor=vec4(behind+glow*power,.96);
          }`
      }));
    shield.onBeforeRender=r=>{
      if(!captured) r.copyFramebufferToTexture(backdrop);
      captured=true;
    };
    shield.scale.set(.94, 1.07, .76);
    shield.position.y = .86;
    // A feathered spark on the blade replaces the floating target ring.
    const contact=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{color:{value:new T.Color()},strength:{value:0}},
      vertexShader:`varying vec2 p; void main(){p=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p; uniform vec3 color; uniform float strength;
        void main(){
          float h=exp(-length(p)*10.);
          float ray=exp(-abs(p.y)*80.-abs(p.x)*9.);
          gl_FragColor=vec4(color+vec3(h),strength*(h+ray));
        }`
    }));
    const sweepGeometry=new T.PlaneGeometry(1,1,12,1);
    const sweep=new T.Mesh(sweepGeometry,new T.MeshBasicMaterial({
      color:0xc4d5dd,transparent:true,opacity:0,depthWrite:false,
      side:T.DoubleSide,blending:T.AdditiveBlending
    }));
    sweep.frustumCulled=false;
    const spill=new T.PointLight(0x679aff,0,3.2*RIG_SCALE,2);
    spill.position.y=.88;
    shield.renderOrder=20; contact.renderOrder=21;
    group.add(shield,contact,sweep,spill);
    room.add(group);
    return { group, card, loadFace, updateFace:t=>updateFace(t), holder: rig, blade, sleeve, shield, contact, sweep, spill, hip };
  }

  // Soft-limit only the loudest summed peaks. Scale into the shaper's
  // [-1,1] domain first so it can roll off the crest without hard clipping.
  function scoreBus(){
    const bus=sound.createGain();
    bus.gain.value=.25;
    const limiter=sound.createWaveShaper();
    limiter.curve=Float32Array.from({length:8193},(_,i)=>{
      const x=(i-4096)/1024;
      if(Math.abs(x)<=.78)return x;
      return Math.sign(x)*(.78+.14*Math.tanh((Math.abs(x)-.78)/.14));
    });
    bus.connect(limiter);
    limiter.connect(sound.destination);
    return bus;
  }

  // All stems run on one clock, independent of the rendering frame rate.
  function playStem(buffer, start, t, gain, now, output) {
    if (!buffer || t >= start + buffer.duration) return;
    const source = sound.createBufferSource();
    const level = sound.createGain();
    source.buffer = buffer;
    level.gain.value = gain;
    source.connect(level).connect(output);
    source.start(now + Math.max(0, start-t), Math.max(0, t-start));
  }

  function playScore(t,now,output,runSignal) {
    if(!score)return;
    const remaining=Math.min(TOTAL,score.duration)-t;
    if(remaining<=0)return;
    const gain=3;
    const level=sound.createGain();
    level.gain.value=gain;
    // Keep the score's ending independent of the speech ducking automation.
    const fade=sound.createGain();
    const fadeSeconds=Math.min(SCORE_FADE_SECONDS,remaining);
    const curve=Float32Array.from({length:33},(_,i)=>scoreFade(fadeSeconds*(1-i/32),SCORE_FADE_SECONDS));
    fade.gain.value=curve[0];
    fade.gain.setValueCurveAtTime(curve,now+remaining-fadeSeconds,fadeSeconds);
    sound.createMediaElementSource(score).connect(level).connect(fade).connect(output);
    if (voices) {
      // Join nearby speech cues so the score does not pump between replies.
      const spans = [];
      for (const {time, duration} of dialogue) {
        const previous = spans.at(-1);
        if (previous && time - previous.end < 1.2) previous.end = time + duration;
        else spans.push({time, end:time + duration});
      }
      for (const {time, end} of spans) {
        if (end + .45 <= t) continue;
        const at = second => now + Math.max(0, second - t);
        level.gain.setValueAtTime(gain, at(time - .24));
        level.gain.linearRampToValueAtTime(gain * .80, at(time));
        level.gain.setValueAtTime(gain * .80, at(end));
        level.gain.linearRampToValueAtTime(gain, at(end + .45));
      }
    }
    if(t>.05)score.currentTime=t;
    score.play().catch(error=>{if(!runSignal.aborted)console.warn('Training score',error)});
  }

  function prepareAudio(p,options) {
    function track(name,enabled,load) {
      if(!enabled)return null;
      if(!p.tracks.has(name)){
        p.tracks.set(name,load().catch(error=>{
          if(!p.signal.aborted)console.warn(name,error);
          return null;
        }));
      }
      return p.tracks.get(name);
    }
    async function loadStem(name){
      p.decoder??=new win.OfflineAudioContext(1,1,48000);
      const into=AbortSignal.any([p.signal,AbortSignal.timeout(25000)]);
      return decodeEventAudio(p.decoder,new URL(name,ASSETS).href,into);
    }
    async function loadScore(){
      const music=p.score=registerScore(signal,new win.Audio());
      music.preload='auto';
      music.src=new URL('kiss-the-ring.webm?v=swell94',ASSETS).href;
      try{
        await waitForMedia(music,p.signal,'Dune score unavailable',25000);
        return music;
      }catch(error){
        if(p.score===music){releaseMedia(music);p.score=null}
        throw error;
      }
    }
    return Promise.all([
      track('Training dialogue',options.voice!==false,()=>loadStem('training-dialogue.webm')),
      track('Training effects',options.sound!==false,()=>loadStem('training-fx-steps.webm?v=stagger130')),
      track('Training score',options.music!==false,loadScore)
    ]);
  }

  function prepare(options={}) {
    signal?.throwIfAborted();
    if(prepared)return prepared.ready;
    const controller=new AbortController();
    const p=prepared={controller,signal:signal?AbortSignal.any([signal,controller.signal]):controller.signal,tracks:new Map()};
    door=createLeftDoor({T,root,travel,enter:ENTER,back:RETURN,duration:TOTAL,exitGap:EXIT_GAP});
    p.ready=prepareSet(p,options);
    return p.ready;
  }

  async function prepareSet(p,options) {
    const loading=AbortSignal.any([p.signal,AbortSignal.timeout(25000)]);
    const [,lines] = await Promise.all([
      createTrainingRoom(loading,RIG_SCALE).then(lesson=>{
        if(p.signal.aborted)disposeTrainingRoom(lesson.room);
        p.signal.throwIfAborted();
        ({room, roomCameras, flank}=lesson);
      }),
      fetch(new URL('dialogue.json',ASSETS),{signal:loading})
        .then(response=>response.ok?response.json():[]).catch(()=>[]),
      prepareAudio(p,options)
    ]);
    p.signal.throwIfAborted();
    dialogue=lines;
    renderer = trainingRenderer(T);
    backdrop = new T.FramebufferTexture(renderer.domElement.width,renderer.domElement.height);
    backdrop.minFilter=backdrop.magFilter=T.LinearFilter;
    roomCameras[2].userData.drillFov=roomCameras[2].fov;
    dress=[];
    dress.push(actorBillboard(0));
    dress.push(actorBillboard(1));
    await renderer.compileAsync(room,roomCameras[0]);
    p.signal.throwIfAborted();
    roomFrame(ENTER);
  }

  async function begin(options) {
    const ready=prepare(options),p=prepared;
    if (options.sound!==false || options.voice!==false || options.music!==false) {
      try {
        sound = new win.AudioContext();
        sound.resume().catch(() => {});
      } catch (error) { console.warn('Training audio', error); }
    }
    await ready;
    p.signal.throwIfAborted();
    const routes = options.cast.map((actor, i) => door.route(actor, options.paths[i]));
    const [audio] = await Promise.all([
      prepareAudio(p,options),
      ...dress.map((actor,i)=>actor.loadFace(options.cast[i],p.signal).catch(error=>{
        if(!p.signal.aborted)console.warn('Dune portrait',options.cast[i]?.emName,error);
      }))
    ]);
    p.signal.throwIfAborted();
    [voices,effects,score]=audio;
    if(options.music===false){releaseMedia(p.score);p.score=null}
    for(const actor of dress)renderer.initTexture(actor.card.material.map);
    cast=options.cast;
    paths=routes;
    audioStarted=false;
    caption.textContent='';
    renderer.domElement.style.cssText = 'display:block;width:100%;height:auto';
    stage.append(renderer.domElement, caption);
    marks.append(stage, cover);
    door.mount();
  }

  const trainingMarks=[new V(-1.38,0,.15),new V(1.14,0,-.12)].map(mark=>mark.multiplyScalar(RIG_SCALE));
  const threshold=[new V(-9.33,0,6.61),new V(-6.65,0,6.5),new V(-4.64,0,4.36)];
  const hallway=new T.CurvePath();
  for(let i=1;i<threshold.length;i++) hallway.add(new T.LineCurve3(threshold[i-1],threshold[i]));

  const up = new V(0,1,0);
  const swordAxis = new V(0,0,1);
  const twist = new T.Quaternion();
  const grip = new V();
  const shoulder = new V();
  const arm = new V();
  const offset = new V();
  const facingRight = new V();
  const viewDepth = new V();
  const viewUp = new V();
  const pulse = (t, begin, peak, end) => sm(t,begin,peak)*(1-sm(t,peak,end));
  const lerp=T.MathUtils.lerp;
  const turnAngle=(i,angle)=>i===0?angle:Math.PI-angle;

  function moveGuest(t, actor, index) {
    const outward=sm(t-ENTER,.02+index*1.55,5.64+index*1.28);
    const back=sm(t-index*EXIT_GAP,endLesson,exitEnd);
    const walk=Math.max(outward-back,0);
    actor.group.visible=walk>.003;
    actor.group.position.copy(hallway.getPointAt(Math.min(1,walk*1.58)))
      .lerp(trainingMarks[index],sm(walk,.54,1));
    // Footfalls are rendered from these same stride boundaries in build-effects.py.
    const phase=walk*STRIDES*Math.PI;
    const lift=Math.abs(Math.sin(phase));
    actor.group.position.y+=RIG_SCALE*.087*lift;
    actor.sway=Math.sin(phase)*(back>0?-1:1);
    actor.plant=sm(walk,.02,.12)*(1-sm(walk,.88,1))*(1-lift)**3;
  }

  // Project the contact from the painted blade, after both poses are updated.
  function lightField(actor,i,t,activeCamera) {
    const {group,shield,contact,spill,impact}=actor;
    const u=shield.material.uniforms;
    const energy=u.power.value;
    shield.visible=energy>.002;
    contact.visible=false;
    spill.intensity=0;
    if(!shield.visible)return;
    const lesson=i===1 && t>57 && t<64;
    const red=lesson && t>=breakthrough;
    const clash=Math.abs(t-shieldClash)<.6;
    const strike=lesson || clash || !!impact;
    let start=i?23.82:24.35;
    if(impact) start=impact.time;
    else if(clash) start=shieldClash;
    else if(lesson) start=t>=62.79 ? 62.79 : red ? breakthrough : 59.71;
    const age=Math.max(0,t-start);
    const dir=i===0?1:-1;
    const color=red?0xff391d:0x528eff;
    u.age.value=age*(red ? .39:1);
    u.tint.value.setHex(color);
    if(lesson && red)u.tint.value.lerp(blue,1-sm(t,breakthrough,breakthrough+.085));
    contact.position.set(0,impact?impact.height-.20:.86,0)
      .addScaledVector(facingRight,strike?dir*.79:0).addScaledVector(viewDepth,.25);
    if(lesson || impact){
      const attacker=dress[1-i];
      tip.set(i ? .92:.81,0,0);
      attacker.holder.localToWorld(tip);
      group.worldToLocal(tip);
      contact.position.lerp(tip,lesson?1:1-sm(age,.015,.14));
    }
    contactPoint.copy(contact.position);
    group.localToWorld(contactPoint).project(activeCamera);
    u.source.value.set(.5+.5*contactPoint.x,.5+.5*contactPoint.y);
    // Spread the bounce out over the boards, then let it outlast the spark.
    spill.position.copy(contact.position).multiplyScalar(.72);
    spill.position.y=T.MathUtils.clamp(spill.position.y,.51,.85);
    spill.color.copy(u.tint.value);
    spill.intensity=RIG_SCALE**2*energy*(strike?10+6*Math.exp(-age*8):5);
    contact.visible=strike && age<(red ? .84:.27);
    if(contact.visible){
      contact.quaternion.copy(activeCamera.quaternion);
      contact.scale.set(1.02,.61,1);
      contact.material.uniforms.color.value.setHex(red?0xff6040:0x94ccff);
      contact.material.uniforms.strength.value=energy*1.6*(1-sm(age,.045,red ? .84:.27));
    }
  }

  function roomFrame(t) {
    // Ease to the surface, resist, then push the last few inches in slow motion.
    const advance=sm(t,57.43,59.79)*.80+.20*sm(t,59.79,62.96);
    const slow=advance*(1-sm(t,63.12,64.15));
    const crest=pulse(t,62.15,62.9,63.68);
    const closeFields=pulse(t,48.02,shieldClash,49.24);
    const fieldFlash=pulse(t,shieldClash-.04,shieldClash+.065,shieldClash+.52);
    const camera=t>=44.7 && t<52.8 ? flank :
      roomCameras[t<13.2 || t>=79.15?0:t<22.5?1:t<57?2:t<64.2?3:t<75.1?2:1];
    // Track the whole route from the threshold. The fixed wide lens
    // previously lost the second walker below the near edge of the frame.
    if (camera===roomCameras[1]) {
      const pan=sm(t,13.35,17.45)*(1-sm(t,75.1,78.6));
      camera.position.set(lerp(4.5,.93,pan),lerp(2.64,2.42,pan),8.06);
      camera.lookAt(lerp(-4.7,.05,pan),lerp(.83,1.48,pan),lerp(4.2,.05,pan));
      camera.fov=lerp(36,33,pan);
      camera.updateProjectionMatrix();
    } else if(camera===flank){
      // Start on the equipment wall, then travel toward the crossed fields.
      const push=sm(t,44.7,48.64);
      const settle=sm(t,48.69,52.8);
      camera.position.set(4.65-2.22*push+.31*settle,2-.87*push+.24*settle,
                          6.15-1.68*push+.54*settle);
      camera.lookAt(-.04,.64,-.02);
      camera.fov=33-5.6*push+2*settle;
      camera.updateProjectionMatrix();
    } else if(camera===roomCameras[2]){
      // Drift toward each speaker between rounds, keeping both cards readable.
      const focus=pulse(t,32.8,34.7,36.8)-pulse(t,39,40.85,42.95)
        +pulse(t,42.95,43.53,44.7)+pulse(t,52.8,54.1,56.78)
        +pulse(t,67.9,69.71,71.4)-pulse(t,71.5,73.27,75.1);
      camera.lookAt(-.20-.39*focus,.61,-.28);
      camera.fov=camera.userData.drillFov-Math.abs(focus)*4.1;
      camera.updateProjectionMatrix();
    } else if (camera===roomCameras[3]) {
      const insert=sm(t,57,62.95);
      camera.lookAt(lerp(-.03,.22,insert),lerp(.55,.52,insert),.02);
      camera.fov=lerp(32,23.3,insert);
      camera.updateProjectionMatrix();
    }
    // A short, deterministic lens kick on the heavy blows only. It never
    // accumulates on a reused camera or shifts the separate subtitle layer.
    if (!reduced) {
      const age=t-(t>=shieldClash?shieldClash:t>=38.25?38.25:28.25);
      if(age>=0 && age<.35){
        const amount=(t>=shieldClash?5.4:3.1)*Math.exp(-age*12);
        camera.setViewOffset(1280,518,amount*Math.sin(age*67),amount*Math.sin(age*92),1280,518);
      } else if(camera.view?.enabled) camera.clearViewOffset();
    }
    camera.updateMatrixWorld();
    const line=dialogue.find(cue=>t>=cue.time && t<cue.time+cue.duration);
    caption.textContent=line?.text ?? (t>=60.6 && t<64.5?'The slow blade penetrates the shield.':'');
    caption.style.color=line?.highlight?'#ffe19f':'#fff3da';
    caption.style.fontSize=line?.highlight?'39px':'31px';

    facingRight.set(1,0,0).applyQuaternion(camera.quaternion);
    viewDepth.set(0,0,1).applyQuaternion(camera.quaternion);
    viewUp.set(0,1,0).applyQuaternion(camera.quaternion);
    const circling=pulse(t,33,35.5,37.1)-pulse(t,38.6,41.2,44.3);
    const feint=pulse(t,43.34,43.85,44.48);
    const speaking=line?.role==='Instructor'?1:0;
    dress.forEach((actor,i) => {
      const {group,card,holder,blade,sleeve,shield,sweep,hip}=actor;
      moveGuest(t,actor,i);
      if(group.visible)actor.updateFace(t-ENTER);

      const ready=sm(t,26.52+i*.31,27.45+i*.31)*(1-sm(t,70.5-i*.30,71.35-i*.30));
      const nod=line && speaking===i && !line.highlight
        ? pulse(t,line.time,line.time+.19,line.time+.52):0;
      const dir=i===0?1:-1;
      let extension=0, weightBack=0, recoil=0, parry=0, angle=0, height=.67;
      let impact=null, sweepHit=null;
      let foot=0, brace=0, guardLift=0, deflect=0;
      for(const hit of blocked){
        const dt=t-hit.time;
        if(dt < -hit.windup || dt>.63)continue;
        const cut=Math.sign(hit.arc);
        if(hit.striker===i){
          // Plant on the footfall. Let the blade overtake the body, stop
          // briefly against the field, then kick back in the opposite direction.
          const prep=pulse(dt,-hit.windup,-.24,-.065);
          const windup=sm(dt,-hit.windup,-.24)*(1-sm(dt,-.19,0));
          const swing=sm(dt,-.19,0)*(1-sm(dt,.043,.38));
          const kick=pulse(dt,.035,.143,.42);
          foot=sm(dt,-.30,-.095)*(1-sm(dt,.19,.57));
          weightBack=prep;
          extension=swing;
          height+=(hit.height-.67)*swing+(cut>0 ? .31:.055)*windup+.095*cut*kick;
          angle+=(cut>0 ? .53*hit.arc : hit.arc-.34)*windup+(cut>0?-.10:.13)*swing+.46*cut*kick;
          if(dt>=-.18 && dt<.045)sweepHit=hit;
        } else {
          // Catch high cuts upright and turn low ones aside with a dropped
          // point. The wrist yields first, then the defender takes a step.
          parry=pulse(dt,-.27,-.032,.26);
          guardLift=(hit.height-1)*.78*parry;
          deflect=(cut>0 ? .48:-1.28)*parry+.27*cut*pulse(dt,.01,.12,.38);
          brace=sm(dt,-.16,-.025)*(1-sm(dt,.09,.36));
          recoil=pulse(dt,-.008,.092,.49);
          if(dt>=0 && dt<.49) impact=hit;
        }
      }
      // A half-step feint draws the guard. Both fighters brace on collision
      // and spring apart on the rebound rather than sliding together.
      const bounce=pulse(t,shieldClash+.04,shieldClash+.37,shieldClash+.92);
      if(i===0)extension+=feint*.36;
      else parry+=feint*.55;
      const reach=i===0?slow:0;
      const yieldGuard=i===1?slow:0;
      const breath=Math.sin(3.2*t+i*1.65)*(1-Math.min(1,extension+weightBack+recoil+slow));
      group.position.x+=RIG_SCALE*dir*(.27*foot+.055*extension-.14*weightBack-.20*recoil+.22*reach+.35*closeFields-.19*bounce);
      group.position.z+=dir*RIG_SCALE*.27*circling;
      // Keep both feet grounded while bracing and recoiling.
      group.position.z+=RIG_SCALE*(.16*weightBack-.17*parry);
      card.material.rotation=.056*actor.sway+dir*(-.046*nod-.12*closeFields+.16*bounce-.19*extension+.13*weightBack+.20*recoil-.065*reach+.052*yieldGuard+.012*breath);
      card.scale.y=AVATAR_HEIGHT*(1-.048*actor.plant-.04*nod-.046*brace-.038*foot-.074*closeFields-.073*weightBack-.067*recoil+.018*extension+.011*breath);
      card.scale.x=AVATAR_HEIGHT*(1+.036*actor.plant+.026*brace+.042*closeFields+.055*weightBack+.055*recoil);

      const nearHip=i===0?hip.right:hip.left;
      const farHip=i===0?hip.left:hip.right;
      const held=lerp(-farHip-.155,nearHip*.91,ready)+.08*extension+.07*reach;
      const crease=lerp(.29,height-.20,ready)+guardLift+.075*parry+.16*reach-.12*yieldGuard+.018*breath;
      // Keep the entire grip on the far side of the portrait in every camera.
      holder.position.set(0,crease,0).addScaledVector(facingRight,dir*held)
        .addScaledVector(viewDepth,lerp(-.28,-.075,ready));
      const restAngle=-.23+.096*actor.sway;
      const guardAngle=.90+angle-.83*extension+deflect+.24*feint*i-.88*reach+.94*yieldGuard+.18*closeFields+.16*bounce+.10*circling+.033*breath;
      const turn=lerp(restAngle,guardAngle,ready);
      holder.quaternion.copy(camera.quaternion).multiply(
        twist.setFromAxisAngle(swordAxis,turnAngle(i,turn))
      );
      // The prop origin is by the guard. Offset the model so the glove remains
      // planted on the same grip as it winds up and changes angle.
      offset.set(-.135,0,0).applyQuaternion(holder.quaternion);
      grip.copy(holder.position);
      holder.position.sub(offset);
      shoulder.set(0,.70,0).addScaledVector(facingRight,dir*nearHip*.43)
        .addScaledVector(viewDepth,-.09);
      arm.copy(grip).sub(shoulder);
      sleeve.position.copy(shoulder).lerp(grip,.5);
      sleeve.scale.y=Math.max(.045,arm.length()-.07);
      sleeve.quaternion.setFromUnitVectors(up,arm.normalize());
      holder.visible=t>15.0;
      const draw=sm(t,15,15.52)*(1-sm(t,75.5,76.13));
      holder.scale.setScalar(draw);
      // In the low carry, the silhouette covers the scabbard. Reveal the
      // blade along its length as the grip clears the edge of the card.
      blade.visible=ready>.19;
      blade.scale.x=Math.max(.01,sm(ready,.19,.82));
      sleeve.visible=ready>.52 && t<71.35;

      sweep.visible=!!sweepHit;
      if(sweepHit){
        const verts=sweep.geometry.attributes.position;
        // A brief arc follows the far third of the moving blade on the
        // camera plane, tapering away from the current blade position.
        const phase=sm(t,sweepHit.time-.18,sweepHit.time);
        const width=(.21+.35*phase)*Math.sign(sweepHit.arc)*dir;
        for(let j=0;j<13;j++){
          const fraction=j/12;
          const arc=turnAngle(i,turn)+width*fraction;
          const radius=i===0?1.055:.945;
          for(let row=0;row<2;row++){
            const r=radius-row*.28*(1-fraction*.86);
            offset.copy(grip).addScaledVector(facingRight,r*Math.cos(arc));
            offset.addScaledVector(viewUp,r*Math.sin(arc)).addScaledVector(viewDepth,-.055);
            verts.setXYZ(row*13+j,offset.x,offset.y,offset.z);
          }
        }
        verts.needsUpdate=true;
        sweep.material.opacity=.23*pulse(t,sweepHit.time-.18,sweepHit.time-.045,sweepHit.time+.045);
      }

      const activate=i===0?pulse(t,24.18,24.35,25.08):pulse(t,23.66,23.82,24.65);
      // Hold the point in the field through the final word of the lesson.
      const resistance=i===1 ? .38*pulse(t,59.56,59.92,60.41) : 0;
      const red=i===1 ? pulse(t,breakthrough-.14,breakthrough+.13,61.65)
        + .34*pulse(t,60.6,61.38,63.65) + .73*crest : 0;
      shield.material.uniforms.power.value=Math.min(.90,resistance+activate*.62+recoil*.87+red*.93+fieldFlash*.92);
      actor.impact=impact;
    });
    dress.forEach((actor,i)=>lightField(actor,i,t,camera));
    captured=false;
    renderer.render(room,camera);
  }

  // Reuse the audience's atlas tiles in transient draw calls. No messages,
  // timers or edits to the walkers survive cancellation or the final cut.
  function cheer(t,state) {
    if(t<85.12 || t>=93.75)return;
    const cheers=[];
    for(const card of state.sprites){
      if(!card.face || !card.anchor || !card.actorKey || cast.some(a=>a.key===card.actorKey))continue;
      let seed=0;
      for(const c of String(card.actorKey))seed=(seed*31+c.charCodeAt(0))>>>0;
      // Avalanche sequential rehearsal IDs so adjacent seats do not all
      // pop on the same frame.
      seed=Math.imul(seed^(seed>>>16),0x45d9f3b)>>>0;
      if(seed%5>2)continue;
      const start=85.12+((seed>>>4)%266)/100;
      for(let j=0;j<(reduced?1:3);j++){
        const age=t-start-j*2.21;
        if(age<=0 || age>=1.62)continue;
        const u=age/1.62;
        const anchor=card.anchor.slice();
        anchor[2]+=reduced?42:31+43*u;
        if(!reduced)anchor[0]+=(seed%2?1:-1)*.22*Math.sin(u*Math.PI);
        const [a,,,d]=card.quad;
        const x=(a[0]+d[0])/2, y=(a[1]+d[1])/2;
        const scale=reduced ? .54:.36+.21*Math.sin(Math.PI*u);
        cheers.push({...card,anchor,clip:null,bright:1.4,
          alpha:(card.alpha??1)*pulse(u,0,.22,1),
          quad:card.quad.map(([px,py])=>[x+(px-x)*scale,y+(py-y)*scale])});
      }
    }
    state.sprites.push(...cheers);
  }

  function frame(t,state) {
    if (!cast) return;
    if (!audioStarted && sound?.state==='running') {
      const now=sound.currentTime;
      const output=score?scoreBus():sound.destination;
      playStem(voices,0,t,.93,now,output);
      playStem(effects,10,t,.85,now,output);
      playScore(t,now,output,prepared.signal);
      audioStarted=true;
    }
    const inRoom=t>=ENTER && t<RETURN;
    stage.style.display=inRoom?'grid':'none';
    const cut=Math.max(1-Math.abs(t-ENTER)/.45,1-Math.abs(t-RETURN)/.48,0);
    cover.style.opacity=String(Math.min(1,cut*1.23));
    if (inRoom) {
      door.hide();
      roomFrame(t);
    } else {
      if (t>=RETURN && room) releaseSet();
      door.frame(t,state,cast,paths);
      if(t>=RETURN)cheer(t,state);
    }
  }

  function releaseSet() {
    if (!dress?.length) backdrop?.dispose();
    dress=null;
    if (room) disposeTrainingRoom(room);
    room=null;
    roomCameras=flank=null;
    backdrop=null;
    renderer?.dispose();
    renderer?.forceContextLoss();
    renderer=null;
    stage.replaceChildren();
  }

  function close() {
    door?.unmount();
    stage.remove();
    cover.remove();
    cast=paths=null;
    if(!signal)dispose();
  }

  function dispose() {
    const p=prepared;
    prepared=null;
    p?.controller.abort();
    if(p){releaseMedia(p.score);p.score=null;p.tracks.clear();p.decoder=null}
    dialogue=[];
    voices=null;
    effects=null;
    score=null;
    if (sound) sound.close().catch(() => {});
    sound=null;
    releaseSet();
    door?.dispose();
    door=null;
  }

  function status(t) {
    if (t<ENTER) return 'Walking to the left door';
    if (t<23.7) return 'Entering the training room';
    if (t<44.7) return 'Shield drills';
    if (t<52.8) return 'Shield clash';
    if (t<57) return 'Resetting guard';
    if (t<64.2) return 'The slow blade';
    if (t<endLesson) return 'End of the lesson';
    if (t<RETURN) return 'Leaving the training room';
    return 'Returning to seats';
  }

  return { prepare, begin, frame, close, dispose, status, duration:TOTAL };
}
