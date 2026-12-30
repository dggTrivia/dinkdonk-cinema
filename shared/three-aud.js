import * as T from 'three';
import {auditoriumCards} from './three-aud-cards.js';
import {beamDust} from './three-aud-dust.js';

// Two independent sets of globals, CSS, room subscriptions and settings. The
// embedded document owns only the live UI and simulation. The same canvas,
// depth buffer, renderer and GLBs travel between both stages.
async function controller(api) {
  const response = await fetch('shared/three-aud-template.html');
  if (!response.ok) throw Error('Missing auditorium UI');
  const source = new DOMParser().parseFromString(await response.text(), 'text/html');
  source.querySelectorAll('script').forEach(el => el.remove());
  const frame = document.createElement('iframe');
  frame.title = 'Screen 1';
  frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;opacity:0;pointer-events:none';
  document.body.append(frame);
  const win = frame.contentWindow, doc = frame.contentDocument;
  // Opening from this page gives core, cinema and the atlas the same origin,
  // query (everyone, relay, fps, etc.) and path as the main document.
  doc.open();
  doc.write('<!doctype html><html lang="en"><head></head><body></body></html>');
  doc.close();
  Object.assign(win, {worldHall:api, DD_ROOM_PAGE:'auditorium', DD_ROOM_CAPS:'vote'});
  // The parsed template has no scripts. Share the keyed parent transport before
  // loading core and cinema, including on reconnect. Keep separate room IDs.
  if (window.DD_WEB) Object.assign(win, {
    DD_WEB: window.DD_WEB, fetch: window.fetch, WebSocket: window.WebSocket, EventSource: window.EventSource
  });
  if (window.obsstudio) {
    win.obsstudio = window.obsstudio;
    doc.documentElement.classList.add('obs');
  }
  doc.head.append(...source.querySelectorAll('style,link[rel=stylesheet]'));
  doc.body.append(source.getElementById('stage'));
  const css = doc.createElement('style');
  css.textContent = `
    html,body,#stage {background:transparent!important}
    #three-room {position:absolute;inset:0;width:1920px;height:1080px}
    #stage.travelling > :not(#three-room) {display:none!important}
    /* Nobody sees the hall: its endless animations kept the browser repainting at full rate behind the lobby (perf, 25 Dec 2026) */
    .off-air :is(.rbt,#ps-credits,#ps-rider > *) {animation-play-state:paused !important}
    .off-air :is(#ps-fill,#ps-rider) {transition:none !important}
    .film-aperture #cam {clip-path:var(--film-clip-now,var(--film-world-clip))}
  `;
  doc.head.append(css);
  await Promise.all(['fps-cap','house-notice','look-director','page-look','core','cinema',
    'auditorium-items','gl-emotes','tunnel-fit','whiplash-fit','lotr-fit','nope-fit','three-aud-life','scene-filter-menu'].map(name => new Promise((resolve,reject) => {
    const script = doc.createElement('script');
    script.src = 'shared/'+name+'.js';
    script.async = false;
    script.dataset.room = 'auditorium';
    script.onload = resolve;
    script.onerror = () => reject(Error('Missing auditorium script '+name));
    doc.body.append(script);
  })));
  if (!win.DD_AUD || !api.read) throw Error('Auditorium initialization failed');
  window.DD_AUD = win.DD_AUD;
  Object.defineProperty(window,'auditoriumEvents',{get:()=>win.auditoriumEvents});
  return {frame,win,stage:doc.getElementById('stage')};
}

export async function connectAuditorium(world,q,{recovery,onAir,worldState,settled}) {
  const {renderer,camera,controls,flight,audRoot} = world;
  const canvas = renderer.domElement, lobby = canvas.parentElement, home = canvas.nextSibling;
  const root = audRoot.getObjectByName('audRoot'), screen = root.getObjectByName('Screen');
  const doors = ['DoorL','DoorR'].map(name => root.getObjectByName(name));
  const cards = auditoriumCards(renderer,window.GLEmotes,root), dust = beamDust(renderer);
  let target = recovery || (['aud','auditorium'].includes(q.get('room')) ? 'aud' : null);
  let travelling = false, mounted = false, commanded = !!target;
  // A recovering hall must never expose default Seating while Film is
  // still in transit. A room=0 viewer has no server record to wait for.
  const ready = () => !!api.ready && flight.hallReady && (!recovery || api.recordReady);
  const room = () => flight.direction || world.lost ? null :
    ['lobby','aud'].includes(flight.part) ? flight.part : null;
  function status() {
    const error = world.lost ? 'WebGL lost, restoring ' + flight.part :
      api.layoutError || flight.hallError || flight.error;
    return {room:room(), destination:target || flight.destination, direction:flight.direction,
      loading:flight.loading || !!target, layoutReady:!!api.ready, hallReady:ready(), error};
  }
  const api = {cards,scene:cut,set layout(value){flight.layout=value;},film:false,quad:null,onAir:()=>onAir('aud'),worldState,
    recordReady:q.get('room')==='0',
    snapshot(phase) {
      api.recordReady=true;
      if (!commanded && !q.has('room') && !q.has('fly') && ['dim','film','up'].includes(phase)) cut('aud');
    }};
  const {frame,win,stage} = await controller(api);

  // The model's existing post pass restores scene depth. Replace the exact
  // Screen triangles with premultiplied transparent black AFTER bloom, before
  // the depth-tested foreground cards. No color key or rectangular CSS mask.
  const aperture = new T.Scene();
  // The canvas has no multisampling of its own (perf 22 Dec 2026: the room is smoothed in its HDR buffer, and this was
  // the only hard edge drawn after it). The quad reaches a little past the screen and fades by the share of each pixel
  // that the screen covers.
  screen.geometry.computeBoundingBox();
  const {min:low,max:high} = screen.geometry.boundingBox, wide = high.x-low.x+.2, tall = high.y-low.y+.2;
  const opening = new T.PlaneGeometry(wide,tall).translate((low.x+high.x)/2,(low.y+high.y)/2,(low.z+high.z)/2);
  const hole = new T.Mesh(opening,new T.ShaderMaterial({
    side:T.DoubleSide, depthWrite:false, transparent:true,
    blending:T.CustomBlending, blendSrc:T.ZeroFactor, blendDst:T.OneMinusSrcAlphaFactor,
    polygonOffset:true, polygonOffsetUnits:-4, polygonOffsetFactor:-1,
    uniforms:{box:{value:new T.Vector4(low.x,low.y,high.x,high.y)}},
    vertexShader:'varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 at;uniform vec4 box;
      void main(){
        vec2 pixel=max(fwidth(at),1e-6);
        vec2 inside=clamp((at-box.xy)/pixel+.5,0.,1.)*clamp((box.zw-at)/pixel+.5,0.,1.);
        gl_FragColor=vec4(0.,0.,0.,inside.x*inside.y);
      }`
  }));
  hole.matrixAutoUpdate=false;
  aperture.add(hole);
  renderer.compileAsync(aperture,camera).catch(()=>{});   // not in the frame the film starts
  let trolley=null, lookFor=0;
  const projection = new T.Matrix4(), crop = new T.Matrix4(), point = new T.Vector3();
  const pivot = new T.Matrix4();
  function cut(name) {
    if (api.agents?.active) return false;
    if (['auditorium','aud','cinema','cut-to-cinema'].includes(name)) target='aud';
    else if (['lobby','cut-to-lobby'].includes(name)) target='lobby';
    else return;
    commanded=true;
    if (target==='lobby' || ready()) {
      if (flight.part!==target || flight.destination || flight.error) flight.park(target==='aud');
      target=null;
    }
  }
  function fly(options) {
    if (api.agents?.active) return false;
    commanded=true;
    target=null;
    return flight.play(options);
  }
  function mount(on) {
    if (on===mounted) return;
    mounted=on;
    document.documentElement.classList.toggle('hall-on',on);
    if (on) stage.insertBefore(canvas,stage.querySelector('.cam-under')?.nextSibling||stage.firstChild);
    else lobby.insertBefore(canvas,home);
    frame.style.opacity=on?'1':'0';
    frame.style.pointerEvents=on?'auto':'none';
  }
  function prepare() {
    if (world.lost) return false;
    if (target==='lobby' || (target && ready())) cut(target);
    if (!api.ready) return false;
    if (room() && !target) settled(room());
    const parked=flight.part==='aud';
    const moving = !!flight.direction;
    if (moving !== travelling) {
      if (!moving && room()) api.flightLanded?.(room());
      travelling=moving;
      win.DD_AUD.camera(moving?'wide':null);
    }
    win.DD_AUD.tunnel(!parked && world.audRoot.visible);
    stage.classList.toggle('off-air',!parked && !world.audRoot.visible);
    api.tick();
    // the cleaning cart rolls along the front floor (three-aud-life.js takeCart); its contact shadow goes with it
    if (!trolley && performance.now()>lookFor) { lookFor=performance.now()+2000; trolley=root.getObjectByName('Prop108')||null; }
    if (trolley && api.cart) trolley.position.x=api.cart()-3.07;
    // The hallway already shows through screen door 1 before the camera is in the hall: dimmed there too, no snap at the door.
    if (flight.inHall || world.audRoot.visible) world.setLights(api.fade());
    // Preserve job 50's moving projection and job 53's roster speech in B.
    const film=flight.inHall && win.document.documentElement.classList.contains('film-aperture');
    mount(parked || film);
    if (!mounted) {
      if (api.film) { api.film=false; api.send(); }
      return false;
    }
    stage.classList.toggle('travelling',!parked);
    renderer.resetState();
    const state=api.read();
    renderer.resetState();
    api.state=state;
    if (parked) {
      const ref=root.getObjectByName('RoomCamera');
      ref.updateWorldMatrix(true,false);
      camera.matrixWorld.copy(ref.matrixWorld);
      camera.matrixWorldInverse.copy(ref.matrixWorldInverse);
      camera.matrix.copy(camera.matrixWorld);
      camera.matrix.decompose(camera.position,camera.quaternion,camera.scale);
      const {x,y,z}=state.cam;
      crop.set(z,0,0,(960-x)*z/960, 0,z,0,(y-540)*z/540, 0,0,1,0, 0,0,0,1);
      camera.projectionMatrix.multiplyMatrices(crop,ref.projectionMatrix);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.near=ref.near; camera.far=ref.far;
      controls.viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      const g=state.hinges;
      if (g) doors.forEach((door,i)=>{
        const x=g.hinges_u[i],v=g.plane_v;
        door.matrixAutoUpdate=false;
        door.matrix.makeTranslation(x,0,v).multiply(pivot.makeRotationY(i?-state.door:state.door))
          .multiply(pivot.makeTranslation(-x,0,-v));
        door.matrixWorldNeedsUpdate=true;
      });
    }
    // The flight helper appends a CanvasTexture plane to each screen.
    // Parked views use the original live slides. Film never uses that plane.
    const active=parked?audRoot:world.scene.children.find(o=>o.visible && o.getObjectByName('Screen'));
    const face=active?.getObjectByName('Screen');
    for (const mesh of face?.parent.children || []) {
      if (mesh.material?.map?.isCanvasTexture) mesh.visible=false;
    }
    screen.updateWorldMatrix(true,false);
    hole.matrix.copy(screen.matrixWorld);
    hole.matrixWorldNeedsUpdate=true;
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(screen.matrixWorld);
    const scale=Math.min(innerWidth/1920,innerHeight/1080);
    const {u,zpx_world:h,v}=state.layout.screen;
    api.quad=[[u[0],h[1]],[u[1],h[1]],[u[1],h[0]],[u[0],h[0]]].map(([x,y])=>{
      point.set(x,y/Math.sqrt(5400),v).applyMatrix4(projection);
      return [innerWidth/2+960*scale*point.x-scale*(state.lead?.[0]||0),innerHeight/2-540*scale*point.y-scale*(state.lead?.[1]||0)];
    });
    // (while the ground shakes OBS gets the corners as they were a moment ago: this picture reaches it later than they do)
    const grow=scale*(state.lead?.[2]||0),mid=[0,1].map(i=>api.quad.reduce((s,p)=>s+p[i]/4,0));
    api.quad=api.quad.map(p=>p.map((v,i)=>+(v+(grow?Math.sign(v-mid[i])*grow:0)).toFixed(2)));
    api.film=state.film;
    api.send();
    return true;
  }
  // looks: the filter to be drawn over this picture (three-looks.js), or null
  function draw(looks) {
    if (api.film || api.under) {
      const clear=renderer.autoClear;
      renderer.autoClear=false;
      try { renderer.render(aperture,camera); } finally { renderer.autoClear=clear; }
    }
    cards.draw(api.state,camera,Math.min(1,2**flight.stops),{sort:flight.part!=='aud'||!!api.state.lotrPerspective});
    looks?.crowd(cards.cover);
    // Over the parked room view only, like the page's light layers. Its level fades out by itself before a shot plays or
    // when the film goes.
    if (!stage.classList.contains('travelling')) dust(api.state.dust,api.state.cam);
  }
  return {api,win,prepare,draw,cut,fly,ready,room,status,
    reveal:()=>!target || (!recovery && !!(api.layoutError || flight.hallError)),get active(){return mounted;}};
}
