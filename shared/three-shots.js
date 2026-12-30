import * as T from 'three';

// The Christmas pack contains the original per-frame Blender matrices, including
// the long-lens approach to the orthographic endpoints. Never interpolate eye
// distances across that projection change. The GLB parent supplies the room offset.
const tracks = {T1:241, T2:301, T3:331};
const toBlender = new T.Matrix4().set(1,0,0,0, 0,0,-1,0, 0,1,0,0, 0,0,0,1);
async function loadTrack(name) {
  const response = await fetch('roxy3d/aud101/page/xmas/'+name+'-camera.json');
  if (!response.ok) throw Error(name+' camera unavailable');
  const {fps,cam} = await response.json();
  if (fps!==30 || cam.length!==tracks[name]) throw Error(name+' camera length');
  return cam.map(({g,view,proj,near,far},i)=>{
    if (g!==i+1 || view.length!==16 || proj.length!==16 ||
        ![...view,...proj,near,far].every(Number.isFinite)) throw Error(name+' camera sample '+g);
    const localView = new T.Matrix4().set(...view).multiply(toBlender);
    const projection = new T.Matrix4().set(...proj);
    return {matrix:localView.clone().invert(),projection,near,far,
      vp:projection.clone().multiply(localView)};
  });
}

const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
const clamp = x => Math.min(1,Math.max(0,x));
function turnAt(key) {
  let h=2166136261;
  for (let i=0;i<key.length;i++) h=Math.imul(h^key.charCodeAt(i),16777619);
  return .35+.25*(h>>>0)/4294967296;
}

// Keep the hall's animated atlas, carried props and sleep poses. The fixed
// cut across the bottom of a seated face belongs to the wide camera only.
// During travel, depth-tested seat backs already provide that occlusion.
function cast(win) {
  const turns=new Map(), point=new T.Vector3(), unit=Math.sqrt(5400);
  let previous=0;
  return function pose(state,frame,hold,progress,now) {
    const dt=Math.max(0,Math.min(100,now-previous));
    previous=now;
    const people=new Map(win.DD_AUD.figures().map(f=>[f.pos.join(),f]));
    const group=new Map();
    const k=state.layout.camera.k;
    const center=state.layout.screen.corners_wall;
    const middle=Object.values(center).reduce((sum,[u,v,h])=>
      sum+point.set(u,h/unit,v).applyMatrix4(hold.vp).x,0)/4;
    for (const s of state.sprites) {
      if (!s.anchor) continue;
      const [u,v,h,x]=s.anchor;
      let person=group.get(s.anchor);
      if (!person) {
        const f=people.get([u,v,h].join());
        if (!f) continue;
        const z=h/unit+f.lift/(unit*k);
        const size=f.grow*Math.max(f.emW,f.emH);
        const w=frame.vp.elements;
        // Clip W is positive eye depth in perspective but always one at
        // the two orthographic endpoints. Never apply near fade to those.
        const clipW=w[3]*u+w[7]*z+w[11]*v+w[15];
        const nearFade=frame.projection.elements[15]===1 ? 1 : clamp((clipW-.35)/.9);
        const px=size*960*frame.projection.elements[0]/(Math.sqrt(7200)*k*Math.max(clipW,.001));
        let flip=f.flip;
        const facing=win.SB.emoteFacing?.(f.em)||'front';
        if (progress<turnAt(f.key) && facing!=='front') {
          flip=(facing==='right')!==(point.set(u,z,v).applyMatrix4(hold.vp).x<middle);
        }
        let t=turns.get(f.key);
        if (!t) turns.set(f.key,t={flip,from:flip,at:0,small:px<295,alpha:px<295?1:0});
        if (flip!==t.flip) { t.from=t.flip; t.flip=flip; t.at=now; }
        if (px>307) t.small=false;
        if (px<283) t.small=true;
        t.alpha=clamp(t.alpha+(t.small?1:-1)*dt/400);
        const p=clamp((now-t.at)/320);
        const a=t.alpha*t.alpha*(3-2*t.alpha)*nearFade;
        person={alpha:a,mirror:(p<.5?t.from:t.flip)!==f.flip,
          width:t.from===t.flip?1:Math.max(.04,Math.abs(Math.cos(Math.PI*p)))};
        group.set(s.anchor,person);
      }
      s.alpha=(s.alpha??1)*person.alpha;
      if (s.local && !s.kind) {
        s.clip=null;
        if (person.mirror) [s.uv.u0,s.uv.u1]=[s.uv.u1,s.uv.u0];
        if (person.width!==1) for (const p of s.quad) p[0]=x+(p[0]-x)*person.width;
      }
    }
    const present=new Set([...people.values()].map(f=>f.key));
    for (const key of turns.keys()) if (!present.has(key)) turns.delete(key);
  };
}

export function connectShots(world,hall,clock=()=>performance.now()) {
  const {api,win}=hall, page=win.DD_AUD, {flight}=world;
  const production=()=>page.productionBridge?.()===true;
  const ref=world.audRoot.getObjectByName('RoomCamera');
  const home={matrix:ref.matrix.clone(),projection:ref.projectionMatrix.clone(),near:ref.near,far:ref.far};
  const auto=ref.matrixAutoUpdate, read=api.read, draw=hall.draw;
  const pending=new Map();
  let paths,loading,gen=0,rid=0,state='idle',note='',shot=null,index=0,start=null,pose;
  const prepare=()=>loading??=Promise.all(Object.keys(tracks).map(loadTrack))
    .then(([T1,T2,T3])=>paths={T1,T2,T3}).catch(e=>{loading=null;throw e;});
  function setCamera(frame) {
    ref.matrixAutoUpdate=false;
    ref.matrix.copy(frame.matrix);
    ref.matrixWorldNeedsUpdate=true;
    ref.projectionMatrix.copy(frame.projection);
    ref.projectionMatrixInverse.copy(frame.projection).invert();
    ref.near=frame.near; ref.far=frame.far;
  }
  // The page places its chat bubbles with this while a shot plays (queue 101): page units (u, v, zpx) and a rise in
  // stage px to stage px in this view, or null when behind the camera.
  const projected=new T.Vector3();
  let current=null,currentK=1;
  page.shotProject=(pos,rise=0)=>{
    if(!current||!shot)return null;
    const [u,v,h]=pos;
    projected.set(u,h/Math.sqrt(5400)+rise/(Math.sqrt(5400)*currentK),v).applyMatrix4(current.vp);
    if(!Number.isFinite(projected.x)||Math.abs(projected.z)>1)return null;
    return [960*(1+projected.x),540*(1-projected.y)];
  };
  function finish(wide=false,message='') {
    gen++;current=null;
    for (const done of pending.values()) done({ok:false,error:'stopped'});
    state='idle'; note=message; shot=null; index=0; pose=null;
    setCamera(home);
    ref.matrixAutoUpdate=auto;
    page.camHidden(false);
    page.afterShots(wide);
  }
  function ask(what) {
    if (!page.inObs()) return Promise.resolve({ok:true});
    return new Promise(resolve=>{
      const id='three-'+(++rid);
      const done=result=>{clearTimeout(timer);pending.delete(id);resolve(result);};
      const timer=setTimeout(()=>done({ok:false,error:'bridge timeout'}),5000);
      pending.set(id,done);
      if (!page.bridgeSend({shot:what,rid:id})) done({ok:false,error:'bridge offline'});
    });
  }
  function play(name) {
    shot=name; index=0; start=null; state=name.toLowerCase();
    note=name+' live';
    page.camHidden(true);
  }
  async function begin(name,my) {
    state='prep'; note='Preparing '+name;
    if (name === 'T1' && production()) {
      const ready = await ask('check-film');
      if (my !== gen) return;
      if (!ready.ok) { finish(false, 'Movie capture check failed: ' + ready.error); return; }
    }
    await prepare();
    if (my!==gen) return;
    page.shotsOn(true);
    await Promise.all([page.camera(name==='T1'?'film':'wide',true),wait(1700)]);
    if (my!==gen) return;
    pose=cast(win);
    play(name);
  }
  async function returnFromFilm(my) {
    state='t2wait'; note='Bringing the cinema back';
    if (page.inObs() && (shot==='T1'||(shot==='T2r' && production()))) {
      const warm=await ask('warm');
      if (my!==gen) return;
      await wait(warm.ok ? 2500 : 300);
      if (my!==gen) return;
      const cut=await ask('cut-cinema');
      if (my!==gen) return;
      if (!cut.ok) { state='film'; note='T2 return failed: '+cut.error; return; }
      await wait(120);
    }
    if (my===gen) play('T2');
  }
  // The legacy panel treats idle as enabled. Publish blocked with the
  // same reason the command uses, without misreporting the actual phase.
  function readiness(){
    const film=page.filmReady();
    if (!hall.ready()) return 'the auditorium layout and textures';
    if (hall.room()!=='aud' || flight.loading) return 'the settled auditorium on air';
    if (film!==true) return film;
    if (!page.filmVisible() || !api.film) return 'the film visible on the screen';
    if (page.inObs() && !page.bridgeReady()) return 'the OBS bridge connected';
    return '';
  }
  function command(value) {
    const s=String(value).toLowerCase();
    if (s==='stop') { if (state!=='idle') finish(false,'Stopped'); return true; }
    const reason=readiness();
    if (reason) { note=s.toUpperCase()+' needs '+reason; return false; }
    if (state==='idle' && (s==='t1'||s==='t3r')) {
      const my=++gen;
      begin(s==='t1'?'T1':'T3r',my).catch(e=>{if(my===gen) finish(false,'Shot failed: '+e.message);});
    } else if (state==='film' && s==='t2') returnFromFilm(++gen);
    else if (state==='hold' && s==='t3') play('T3');
    else if (state==='hold' && s==='t2r') {
      if (!production()) { play('T2r'); return true; }
      const my=++gen;
      state='checking';note='Checking Movie capture';
      ask('check-film').then(result=>{
        if(my!==gen)return;
        if(!result.ok){state='hold';note=result.error;return;}
        play('T2r');
      });
    }
    else return false;
    return true;
  }
  // The hall reads this reference immediately before it computes the crop,
  // depth pass, transparent opening and bridge quad. All use the same sample.
  api.read=()=>{
    const live=read();
    if (!shot) return live;
    const now=clock(), track=paths[shot.slice(0,2)];
    start??=now;
    index=Math.min(track.length-1,Math.round((now-start)*.03));
    const i=shot.endsWith('r')?track.length-1-index:index;
    setCamera(track[i]);
    current=track[i];currentK=live.layout?.camera?.k||1;
    live.cam={x:960,y:540,z:1};
    const progress=track===paths.T3?(i+1)/track.length:track===paths.T2?0:1;
    pose(live,track[i],paths.T2.at(-1),progress,now);
    return live;
  };
  // Present the endpoint before changing state or asking for an OBS cut.
  hall.draw=looks=>{
    draw(looks);
    if (!shot || state!==shot.toLowerCase() || index+1!==tracks[shot.slice(0,2)]) return;
    if (shot==='T3') finish(true);
    else if (shot==='T2'||shot==='T3r') {state='hold';note='Live over the seats';}
    else if (!production()) {
      state='film'; note='Film fullscreen';
      if (shot==='T1') {
        const my=gen;
        ask('cut-film').then(result=>{if (my===gen&&!result.ok) note='Fullscreen cut failed: '+result.error;});
      }
    } else {
      state='cutting'; note='Switching to Movie';
      const my=gen;
      ask('cut-film').then(result=>{
        if(my!==gen)return;
        if(!result.ok){finish(false,'Fullscreen cut failed: '+result.error);return;}
        state='film';note='Film fullscreen';
      });
    }
  };
  const prepareHall=hall.prepare;
  hall.prepare=()=>{
    if (state!=='idle' && (flight.part!=='aud'||flight.direction||!api.film||page.filmReady()!==true)) finish();
    return prepareHall();
  };
  window.DD_SHOTS=win.DD_SHOTS={command,prepare,onBridge:m=>pending.get(m.rid)?.(m),
    active:()=>state!=='idle',ownsBridge:()=>false,
    state:()=>{
      const reason=readiness(), blocked=!!reason && ['idle','film','hold'].includes(state);
      return {active:state!=='idle', phase:state, state:blocked?'blocked':state, ready:!reason && ['idle','film','hold'].includes(state),
        movieReady: production() ? page.movieCaptureReady() : undefined,
        reason,note:blocked?'Needs '+reason:note,shot,frame:shot?index+1:0,frames:shot?tracks[shot.slice(0,2)]:0};
    }};

}
