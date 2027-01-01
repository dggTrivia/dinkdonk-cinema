import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import test from 'node:test';
import {eventManager,registry} from './shared/event-manager.js';
import {disposeOwned,setBorrowedTextureImage} from './shared/event-dispose.js';
import {waitForMedia} from './shared/feature-media.js';

const settle=()=>new Promise(resolve=>setImmediate(resolve));

function deferred(){
 let resolve,reject;
 const promise=new Promise((yes,no)=>{resolve=yes;reject=no});
 return {promise,resolve,reject};
}

async function browserImports(t){
 const html=await readFile(new URL('cinema-3d.html',import.meta.url),'utf8');
 const {imports}=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
 const hook=registerHooks({resolve(specifier,context,next){
  const prefix=Object.keys(imports).find(key=>key.endsWith('/')&&specifier.startsWith(key));
  const path=imports[specifier]??(prefix&&imports[prefix]+specifier.slice(prefix.length));
  return next(path?new URL(path,import.meta.url).href:specifier,context);
 }});
 t.after(()=>hook.deregister());
}

test('each registered show resolves with the browser import map and has inert imports',async t=>{
 await browserImports(t);
 const reject=()=>assert.fail('Event attempted to allocate or schedule work at import time');
 const globals={
  window:Object.assign(new EventTarget(),{fetch:reject,requestAnimationFrame:reject}),
  Path2D:class {},
  document:{createElement:reject,createElementNS:reject},
  Audio:reject,AudioContext:reject,OfflineAudioContext:reject,Image:reject,
  fetch:reject,requestAnimationFrame:reject,setTimeout:reject,setInterval:reject
 };
 for(const [key,value] of Object.entries(globals)){
  const previous=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
  t.after(()=>previous?Object.defineProperty(globalThis,key,previous):delete globalThis[key]);
 }
 for(const [id,[folder,factory]] of Object.entries(registry)){
  assert.equal(folder,id);
  const show=await import('./special-events/'+folder+'/event.js');
  assert.equal(typeof show[factory],'function',id);
 }
 assert.equal(typeof (await import('./special-events/_template/event.js')).createEvent,'function');
});

test('room event compilation selects HDR and restores the live target before waiting',async t=>{
 await browserImports(t);
 const previousLocation=Object.getOwnPropertyDescriptor(globalThis,'location');
 Object.defineProperty(globalThis,'location',{value:{search:''},configurable:true});
 t.after(()=>previousLocation?Object.defineProperty(globalThis,'location',previousLocation):delete globalThis.location);
 const {HalfFloatType}=await import('three');
 const {roomPass}=await import('./shared/three-post.js');
 const waiting=deferred();
 const previous={};
 let current=previous;
 const setRenderTarget=t.mock.fn(target=>{current=target});
 const renderer={
  setClearColor(){},getRenderTarget:()=>current,getActiveCubeFace:()=>3,getActiveMipmapLevel:()=>2,
  setRenderTarget,
  compileAsync(){assert.equal(current.texture.type,HalfFloatType);return waiting.promise}
 };
 const pass=roomPass(renderer);
 assert.equal(pass.compileEvent({}, {}, {}),waiting.promise);
 assert.equal(current,previous);
 assert.deepEqual(setRenderTarget.mock.calls.at(-1).arguments,[previous,3,2]);
 waiting.resolve();
 await waiting.promise;
 renderer.compileAsync=()=>{throw Error('Compile failed')};
 assert.throws(()=>pass.compileEvent({}, {}, {}),/Compile failed/);
 assert.equal(current,previous);
});

test('Stop targets one Run, including cold preparation, and leaves the next preload alone',async t=>{
 const finish=t.mock.fn(),waiting=deferred();
 let cold=true;
 const manager=eventManager({},()=>{},finish,60000,async()=>({createEvent:()=>({
  prepare:()=>cold?waiting.promise:undefined
 })}));
 t.after(manager.stop);
 manager.request('ufo','first',()=>manager.begin());
 await settle();
 assert.equal(manager.stopRun('first'),true);
 cold=false;
 manager.request('ufo','preview');
 await settle();
 assert.equal(manager.stopRun(),false);
 assert.equal(manager.status().state,'ready');
 manager.request('ufo','second',()=>manager.begin());
 waiting.resolve();
 await settle();
 assert.equal(manager.stopRun('first'),false);
 assert.equal(manager.status().state,'playing');
 assert.equal(manager.stopRun('second'),true);
 assert.equal(manager.stopRun('second'),false);
 assert.equal(finish.mock.callCount(),1);
 assert.equal(finish.mock.calls[0].arguments[1],false);
});

test('rapid selections dispose old preparations and keep the newest request',async t=>{
 const versions=[];
 const manager=eventManager({},()=>{},()=>{},60000,async()=>({
  createEvent({signal}){
   const preparation=deferred();
   const show={signal,preparation,dispose:t.mock.fn(),prepare:()=>preparation.promise};
   versions.push(show);
   return show;
  }
 }));
 t.after(manager.stop);
 for(const [id,request] of [['ufo','1'],['western','2'],['ufo','3']]){
  manager.request(id,request);
  await settle();
 }
 for(const show of versions.slice(0,2)){
  assert.equal(show.signal.aborted,true);
  assert.equal(show.dispose.mock.callCount(),1);
  show.preparation.resolve();
 }
 versions[2].preparation.resolve();
 await settle();
 assert.deepEqual(manager.status(),{id:'ufo',request:'3',state:'ready'});
});

test('idle staging expires and a cold restart commits once',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const prepare=t.mock.fn(),dispose=t.mock.fn(),start=t.mock.fn(),finish=t.mock.fn();
 const manager=eventManager({},start,finish,60000,async()=>({createEvent:()=>({prepare,dispose})}));
 t.after(manager.stop);
 manager.request('ufo','preload');
 await settle();
 t.mock.timers.tick(59999);
 manager.request('ufo','preload');
 t.mock.timers.tick(1);
 assert.equal(dispose.mock.callCount(),1);
 assert.deepEqual(manager.status(),{state:'idle'});

 const commit=()=>{assert.equal(manager.busy,true);assert.equal(manager.begin(),true)};
 manager.request('ufo','run',commit);
 manager.request('western','other',commit);
 await settle();
 assert.equal(start.mock.callCount(),1);
 assert.equal(prepare.mock.callCount(),2);
 assert.deepEqual(manager.status(),{id:'ufo',request:'run',state:'playing'});
 manager.stop(true);
 manager.stop(true);
 assert.equal(dispose.mock.callCount(),2);
 assert.equal(finish.mock.callCount(),1);
 assert.equal(finish.mock.calls[0].arguments[1],true);
});

test('a cold Run is exclusive during preparation and can be stopped before cast assignment',async t=>{
 const preparation=deferred();
 const start=t.mock.fn(),finish=t.mock.fn(),dispose=t.mock.fn();
 const manager=eventManager({},start,finish,60000,async()=>({
  createEvent:()=>({prepare:()=>preparation.promise,dispose})
 }));
 t.after(manager.stop);
 const commit=t.mock.fn(()=>manager.begin());
 manager.request('ufo','original',commit);
 await settle();
 manager.request('ufo','duplicate',commit);
 manager.request('western','another',commit);
 assert.deepEqual(manager.status(),{id:'ufo',request:'original',state:'preparing'});
 manager.stop();
 preparation.resolve();
 await settle();
 assert.deepEqual(manager.status(),{state:'idle'});
 for(const call of [commit,start,finish])assert.equal(call.mock.callCount(),0);
 assert.equal(dispose.mock.callCount(),1);
});

test('a cancelled import cannot allocate a show after a replacement is ready',async t=>{
 const importing=deferred();
 const oldFactory=t.mock.fn();
 const manager=eventManager({},()=>{},()=>{},60000,id=>
  id==='ufo'?importing.promise:Promise.resolve({createEvent:()=>({})}));
 t.after(manager.stop);
 manager.request('ufo','old');
 manager.request('western','new');
 importing.resolve({createEvent:oldFactory});
 await settle();
 assert.equal(oldFactory.mock.callCount(),0);
 assert.deepEqual(manager.status(),{id:'western',request:'new',state:'ready'});
});

test('a stopped async start cannot publish playback or clean up its replacement',async t=>{
 const starting=deferred();
 const start=t.mock.fn(o=>o.id==='ufo'?starting.promise:undefined), finish=t.mock.fn();
 const manager=eventManager({},start,finish,60000,async()=>({createEvent:()=>({})}));
 t.after(manager.stop);
 manager.request('ufo','1',()=>manager.begin());
 await settle();
 assert.equal(manager.status().state,'starting');
 manager.stop();
 manager.request('western','2',()=>manager.begin());
 await settle();
 starting.reject(Error('Late failure'));
 await settle();
 assert.deepEqual(manager.status(),{id:'western',request:'2',state:'playing'});
 assert.equal(finish.mock.callCount(),1);
 assert.equal(finish.mock.calls[0].arguments[1],false);
});

test('load and cast failures release the slot and allow a retry',async t=>{
 t.mock.method(console,'warn',()=>{});
 const dispose=t.mock.fn();
 const load=t.mock.fn(async()=>({createEvent:()=>({dispose,prepare(){
  if(load.mock.callCount()===1)throw Error('Missing asset');
 }})}));
 const manager=eventManager({},()=>{},()=>{},60000,load);
 t.after(manager.stop);
 manager.request('ufo','load',()=>manager.begin());
 await settle();
 assert.equal(manager.status().message,'Missing asset');
 manager.request('ufo','unavailable',()=>{});
 await settle();
 assert.equal(manager.status().state,'error');
 assert.match(manager.status().message,/available guests/);
 assert.equal(dispose.mock.callCount(),2);
 manager.request('ufo','retry',()=>manager.begin());
 await settle();
 assert.equal(manager.status().state,'playing');
});

test('owned resource disposal deduplicates shared textures and closes their image once',t=>{
 const image={close:t.mock.fn()};
 const texture={isTexture:true,image,dispose:t.mock.fn()};
 const alternate={isTexture:true,image,dispose:t.mock.fn()};
 const material={isMaterial:true,map:texture,uniforms:{maps:{value:[texture,alternate]}},dispose:t.mock.fn()};
 const geometry={dispose:t.mock.fn()};
 const mesh={geometry,material};
 const root={isObject3D:true,removeFromParent:t.mock.fn(),traverse:visit=>visit(mesh)};
 disposeOwned(root,material,texture,geometry);
 for(const resource of [texture,alternate,material,geometry])assert.equal(resource.dispose.mock.callCount(),1);
 assert.equal(image.close.mock.callCount(),1);
 assert.equal(root.removeFromParent.mock.callCount(),1);
});

test('event textures release their GPU allocation and preserve the borrowed avatar image',t=>{
 const image={close:t.mock.fn()};
 const texture={isTexture:true,dispose:t.mock.fn()};
 setBorrowedTextureImage(texture,image);
 assert.equal(texture.needsUpdate,true);
 disposeOwned(texture);
 assert.equal(texture.dispose.mock.callCount(),1);
 assert.equal(image.close.mock.callCount(),0);
});

test('media preparation waits for the requested seek and removes listeners on cancellation',async t=>{
 class Track extends EventTarget {
  readyState=1;
  seeks=[];
  set currentTime(at){this.seeks.push(at);this.seeking=true}
 }
 const controller=new AbortController();
 const media=new Track();
 const remove=t.mock.method(media,'removeEventListener');
 const prepared=waitForMedia(media,controller.signal,'Missing media',16000,46);
 assert.deepEqual(media.seeks,[46]);
 const cancel=Error('Stop');
 const result=assert.rejects(prepared,cancel);
 controller.abort(cancel);
 await result;
 assert.equal(remove.mock.callCount(),5);
});

test('the shows never ask for another program\'s sound',async t=>{
 Object.defineProperty(globalThis,'window',{value:new EventTarget(),configurable:true});
 t.after(()=>{delete globalThis.window});
 const asked=t.mock.method(globalThis,'fetch',()=>Promise.resolve({ok:true}));
 const {duckMusic,silence}=await import('./shared/agents-sound.js');
 assert.equal(await duckMusic(),true);
 silence();
 assert.equal(asked.mock.callCount(),0);
});

test('the private OBS viewer ducks and restores background music with one lease', async t=>{
 Object.defineProperty(globalThis,'window',{value:{obsstudio:{},location:{port:'19170',search:'?bridge=127.0.0.1:19190'}},configurable:true});
 t.after(()=>{delete globalThis.window});
 const calls=[];
 t.mock.method(globalThis,'fetch',async(url,{headers})=>{calls.push([url,headers['X-Lab-Action'],headers['X-Lab-Session']]);return {ok:true}});
 const {duckMusic,silence}=await import('./shared/agents-sound.js');
 assert.equal(await duckMusic(),true);
 assert.equal(await duckMusic(),false);
 silence();
 assert.deepEqual(calls.map(c=>c.slice(0,2)),[['/lab-music','duck'],['/lab-music','stop']]);
 assert.equal(calls[0][2],calls[1][2]);
});

test('tunnel guest list matches available animation atlases and the entire camera track',async()=>{
 const load=name=>readFile(new URL('special-events/tunnel/'+name,import.meta.url));
 const cast=JSON.parse(await load('cast.json'));
 const keys=JSON.parse(String(await load('cast.js')).match(/freeze\((\[.*\])\)/)[1]);
 assert.deepEqual(keys,Object.keys(cast));
 for(const key of keys){
  const img=await load(key+'.png'), c=cast[key];
  assert.equal(img.readUInt32BE(16),c.cols*c.w,key);
  assert.equal(img.readUInt32BE(20),Math.ceil(c.delays.length/c.cols)*c.h,key);
 }
 for(const name of ['track','lighting'])assert.equal(JSON.parse(await load(name+'.json')).length,44*24);
});

test('tunnel disposal before preparation leaves no media or stage attached',async t=>{
 await browserImports(t);
 const T=await import('three'), root=new T.Group(), signal=AbortSignal.abort();
 const {createEvent}=await import('./special-events/tunnel/event.js');
 let released=0;
 const document={createElement:()=>({dataset:{},style:{},append(){},remove(){},pause(){},removeAttribute(){},load(){released++}})};
 const event=createEvent({T,root,signal,win:{document}});
 await assert.rejects(event.prepare(),{name:'AbortError'});
 event.dispose();event.dispose();
 assert.equal(released,1);
 assert.equal(root.children.length,0);
});

test('event modules use the room HDR helper for main renderer warmup',async ()=>{
 for(const id of Object.keys(registry)){
  const source=await readFile(new URL('./special-events/'+id+'/event.js',import.meta.url),'utf8');
  assert.ok(!/\bworld\s*\.\s*renderer\s*\.\s*compile(?:Async)?\s*\(/.test(source),id);
 }
});

test('tunnel holds black for three seconds, compensates walk duration and cancels cleanly', async t=>{
 await browserImports(t);
 const hook=registerHooks({resolve(name,ctx,next){
  if(name==='./portrait.js' && ctx.parentURL.endsWith('event.js?door-test'))
   return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(
    'export async function openTunnelPortrait(){return {choose:()=>true,draw(){},dispose(){}}}')};
  return next(name,ctx);
 }});
 t.after(()=>hook.deregister());
 const {createEvent}=await import('./special-events/tunnel/event.js?door-test');
 const T=await import('three');
 for(const [walk,track,stop] of [[9.6,'time',false],[10.8,'destabilization',false],[10,'time',true],[11,null,false]]){
  const root=new T.Group(), ctrl=new AbortController(),media={};
  let shut,attached=false,hidden=false,restored=0;
  const document={
   getElementById:()=>({append:()=>{attached=true}}),
   createElement:tag=>media[tag]=Object.assign(new EventTarget(),{
    style:{},dataset:{},videoWidth:1280,videoHeight:536,duration:44,readyState:4,
    paused:true,currentTime:0,playbackRate:1,append(){},remove(){attached=false},
    removeAttribute(){},load(){},pause(){this.paused=true},async play(){this.paused=false},
    requestVideoFrameCallback(){return 1},cancelVideoFrameCallback(){}
   })
  };
  const show=createEvent({T,root,signal:ctrl.signal,win:{document},world:{compileEvent(){}}});
  const opts={track,music:!!track,emote:'CHILLS',walkSeconds:walk,depart(cb){shut=cb;return true},
   hide(){hidden=true;return true},restore(ok){assert.equal(ok,false);restored++}};
  await show.prepare(opts);
  await show.begin(opts);
  show.frame(0);
  if(track){
   assert.ok(media.audio.src.endsWith('/'+track+'.webm'));
   assert.ok(Math.abs(media.audio.currentTime+walk+3-20)<.001);
   media.audio.currentTime=17;
  }else assert.equal(media.audio,undefined);
  assert.equal(attached,false);
  shut();show.frame(walk);
  assert.equal(attached,true);
  if(track)media.audio.currentTime=19.99;
  show.frame(walk+2.99);
  assert.ok(media.video.paused&&!hidden);
  if(!stop){
   if(track)media.audio.currentTime=20;
   show.frame(walk+3.001);
   await settle();
   assert.ok(!media.video.paused&&hidden);
   assert.equal(media.canvas.style.visibility,'visible');
   if(track)assert.equal(media.audio.playbackRate,1);
  }
  ctrl.abort();show.close(false);show.dispose();
  assert.ok(!attached&&media.video.paused&&(!track||media.audio.paused));
  assert.equal(restored,1);
  assert.equal(root.children.length,0);
 }
});

test('tunnel host and room share exact-case casting metadata without loading a show',async()=>{
 const {runInNewContext}=await import('node:vm');
 const script=await readFile(new URL('shared/tunnel-fit.js',import.meta.url),'utf8');
 const window={};
 runInNewContext(script,{window});
 const fit=window.TunnelFit;
 assert.ok(Object.isFrozen(fit.names));
 assert.equal(fit.names.length,263);
 assert.equal(new Set(fit.names).size,fit.names.length);
 assert.ok(fit.names.every(name=>fit.has(name)&&fit.priority.includes(fit.grade(name))));
 assert.equal(fit.names.filter(name=>['S+','S'].includes(fit.grade(name))).length,87);
 assert.equal(fit.grade('widepeepoHappy'),'');
 const legacy=JSON.parse(await readFile(new URL('special-events/tunnel/cast.json',import.meta.url),'utf8'));
 assert.ok(Object.keys(legacy).every(name=>fit.has(name)));
 assert.ok(fit.has('Askers')&&fit.has('CINEMA'));
 assert.ok(!fit.has('widepeepoHappy')&&!fit.has('WEEWOO'));
 assert.ok(!fit.has('chills')&&!fit.has('CHILLS-extra')&&!fit.has('constructor'));
});

test('tunnel random draws use only the highest populated checked tier, recalculated at Run',async()=>{
 const {runInNewContext}=await import('node:vm');
 const window={};
 runInNewContext(await readFile(new URL('shared/tunnel-fit.js',import.meta.url),'utf8'),{window});
 const fit=window.TunnelFit;
 const ranks=['S+','S','A','B','C'];
 assert.deepEqual([...fit.priority],ranks);
 assert.deepEqual([...fit.defaults],['S+','S','A']);
 const actors=ranks.map(tier=>{
  const emote=fit.names.find(name=>fit.grade(name)===tier);
  assert.ok(emote,`No emote in tier ${tier}`);
  return {emote};
 });
 const ungraded={emote:'widepeepoHappy'};
 assert.equal(fit.randomPool(actors).tier,'S+');
 assert.equal(fit.randomPool(actors.slice(1)).tier,'S');
 assert.equal(fit.randomPool(actors.slice(2)).tier,'A');
 assert.equal(fit.randomPool(actors.slice(3)).players.length,0);
 // All checkbox states against all tier occupancy patterns. A second
 // guest wearing the same emote must retain their own chance in the draw.
 const combinations=1<<ranks.length;
 for(let active=0;active<combinations;active++)for(let present=0;present<combinations;present++){
  const enabled=ranks.filter((_,i)=>active&(1<<i)).reverse();
  const roster=actors.flatMap((guest,i)=>present&(1<<i)?[guest,{...guest}]:[]);
  roster.push(ungraded);
  const expected=ranks.find((_,i)=>active&present&(1<<i))||'';
  const pool=fit.randomPool(roster,enabled);
  assert.equal(pool.tier,expected);
  assert.equal(pool.players.length,expected?2:0);
  if(expected)assert.equal(pool.players[0],actors[ranks.indexOf(expected)]);
  const preview=fit.randomPool(roster.map(p=>['',null,p.emote]),enabled,p=>p[2]);
  assert.equal(preview.tier,expected);
  assert.equal(preview.players.length,pool.players.length);
  for(const [i,t] of ranks.entries())assert.equal(preview.counts[t],present&(1<<i)?2:0);
 }
});

test('live tunnel portraits keep their aspect and clear the foreground mask edges',async()=>{
 const {placement}=await import('./special-events/tunnel/portrait.js');
 for(const aspect of [.25,2/3,1,1.25,1.6,3.3,5]){
  let last;
  for(let f=1;f<=1056;f++){
   const rect=placement(aspect,f);
   const [x,y,w,h]=rect;
   assert.ok(w>0&&h>0&&Math.abs(w/h-aspect)<1e-6);
   assert.ok(x-w/2>=-.5&&x+w/2<=1.5&&y-h/2>=-1e-6&&y+h/2<=1.000001);
   if(f<=306||f>=867)assert.ok(Math.abs(y+h/2-1)<1e-6);
   if(f<=73||f>=1020)assert.ok(w<=1.171);
   if(last)assert.ok(rect.every((v,i)=>Math.abs(v-last[i])<.075));
   last=rect;
  }
 }
});

test('tunnel borrows the selected room emote, advances poses on film time and releases its canvas',async()=>{
 const {livePortrait}=await import('./special-events/tunnel/live-portrait.js');
 const abort=new AbortController(),calls=[];
 const src={width:16,height:4};
 const context={
  save(){},restore(){},setTransform(){},clearRect(){},drawImage(...args){calls.push(args)},
  getImageData(){const data=new Uint8Array(18*6*4); data[19*4+3]=data[34*4+3]=255;return {data}}
 };
 const win={performance,document:{createElement:()=>({getContext:()=>context})},GLEmotes:{
  async emoteFrames(name,still,pos){
   assert.deepEqual([name,still,pos],['Unlisted',false,'10% 0px']);
   return {w:4,h:1,frames:[src,{...src}].map(src=>({src,sx:0,sy:0,sw:16,sh:4,ms:50}))};
  }
 }};
 const live=await livePortrait(win,'Unlisted',abort.signal,'sepia(1)','10% 0px');
 assert.equal(live.width,16);
 const first=live.frame(0);
 assert.equal(live.frame(41),first);
 assert.equal(live.frame(83).version,1);
 assert.equal(live.frame(0).version,2);
 assert.equal(calls.at(-1)[0],src);
 assert.equal(context.filter,'sepia(1)');
 abort.abort();
 assert.equal(first.source.width,0);
 assert.equal(live.frame(99),null);
 live.dispose();
 await assert.rejects(livePortrait(win,'Unlisted',abort.signal),{name:'AbortError'});
});

test('Whiplash uses its media clock and tolerates an unload before preparation',async t=>{
 await browserImports(t);
 const opts={configurable:true,writable:true};
 const before=Object.getOwnPropertyDescriptor(globalThis,'window');
 Object.defineProperty(globalThis,'window',{...opts,value:new EventTarget()});
 t.after(()=>before?Object.defineProperty(globalThis,'window',before):delete globalThis.window);
 const T=await import('three');
 const {createEvent}=await import('./special-events/whiplash/event.js');
 const root=new T.Group(), controller=new AbortController();
 let loads=0;
 const audio={currentTime:0,pause(){this.paused=true},removeAttribute(){},load(){loads++}};
 const win={document:{createElement:tag=>tag==='audio'?audio:{style:{},setAttribute(){},remove(){}}}};
 const show=createEvent({T,win,root,signal:controller.signal,world:{},travel(){}});
 assert.equal(show.duration,180.05);
 assert.equal(show.clock(0),0);
 audio.currentTime=51.925;
 assert.equal(show.clock(55),51.925);
 audio.ended=true;
 assert.equal(show.clock(180),show.duration);
 controller.abort();
 show.dispose();
 show.dispose();
 assert.equal(root.children.length,0);
 assert.equal(audio.paused,true);
 assert.equal(loads,1);
});

test('Whiplash keeps 63 V2 marks, the handoff, and the full-rate return handle',async()=>{
 const timeline=JSON.parse(await readFile(new URL('special-events/whiplash/models/timeline.json',import.meta.url),'utf8'));
 const shots=timeline.shots.filter(s=>/^\d+$/.test(s.label));
 assert.equal(shots.length,63);
 assert.equal(shots[0].frame,361);
 assert.equal(shots.at(-2).frame,4838);
 assert.equal(shots.at(-1).frame,4890);
 assert.equal(timeline.shots.find(s=>s.label==='Return').frame-361,4886);
 assert.equal(timeline.activeCamera.length,timeline.frameEnd);
 for(const shot of timeline.shots){
  assert.equal(timeline.activeCamera[shot.frame-1],shot.camera);
  assert.ok(timeline.cameras[shot.camera]);
 }
});


test('LOTR Balrog shares a complete, exact-case 1–100 tier list with the host',async()=>{
 const {runInNewContext}=await import('node:vm');
 const window={};
 runInNewContext(await readFile(new URL('shared/lotr-fit.js',import.meta.url),'utf8'),{window});
 const fit=window.LotrFit;
 assert.ok(fit.entries.length>=354);
 assert.equal(new Set(fit.entries.map(e=>e.name)).size,fit.entries.length);
 assert.equal(fit.get('bingqilin'),null);
 assert.equal(fit.eligible('unrated-emote'),false);
 assert.equal(fit.entries.filter(e=>e.tier==='S+').length,24);
 assert.equal(fit.get('ChokeDank').tier,'S+');
 assert.equal(fit.get('SICKO').tier,'S');
 assert.ok(fit.compare(fit.get('ChokeDank'),fit.get('SICKO'))<0);
 for(const {name,score,tier} of fit.entries){
  assert.ok(Number.isInteger(score)&&score>=1&&score<=100,name);
  if(tier==='S+') assert.ok(score>=90,name);
  else assert.equal(tier,score>=90?'S':score>=80?'A':score>=70?'B':score>=60?'C':'D',name);
  assert.equal(fit.get(name).score,score);
  assert.equal(fit.eligible(name),tier==='S+'||tier==='S'||tier==='A',name);
 }
});

test('LOTR Balrog uses S+ then S then A, and checks manual picks at Run',async()=>{
 const {runInNewContext}=await import('node:vm');
 const load=file=>readFile(new URL('shared/'+file,import.meta.url),'utf8');
 const window={};
 runInNewContext(await load('lotr-fit.js'),{window});
 const emote=tier=>window.LotrFit.entries.find(e=>e.tier===tier).name;
 const roster=['B','S','A','D','S+','S+'].map((tier,i)=>({w:{key:'guest'+i,visitSeed:i,seat:{taken:true}},emote:emote(tier)}));
 let guests=roster, roll=0;
 const life=await load('three-aud-life.js');
 const start=runInNewContext('('+life.slice(life.indexOf('function startTunnel('),life.indexOf('function reactionStatus(')).trim()+')',{
  window,Math:{random:()=>roll,max:Math.max,floor:Math.floor},tunnelReady:()=>true,tunnelPlayers:()=>guests,
  tunnelWalkTime:()=>5,doorIndex:()=>null,clamp:n=>n,routeTo:()=>[[1,12,0],[1,17,0]],DOOR_V:14,
  CORRIDOR:[[1,20,0]],TUNNEL_STAND_WAIT:.4,TUNNEL_CLOSED_HOLD:.32,matchMedia:()=>({matches:false})
 });
 const pick=fields=>{
  let picked;
  start({show:'lotr',...fields},{run(...args){picked=args.at(-1)}});
  return picked.cast[0].key;
 };
 assert.equal(pick(),'guest4');
 roll=.999;
 assert.equal(pick(),'guest5');
 assert.equal(pick({first:'guest2'}),'guest2');
 guests=roster.slice(0,4);
 assert.equal(pick(),'guest1');
 guests=[roster[0],roster[2],roster[3]];
 roll=.999;
 assert.equal(pick(),'guest2');
 guests=[roster[0],roster[3]];
 assert.throws(()=>pick({cinematicFit:false}),/S or A/);
 assert.equal(pick({first:'Guest0',seed:0,emote:emote('B')}),'guest0');
 assert.throws(()=>pick({first:'Guest0',seed:9}),/changed/);
 assert.throws(()=>pick({first:'Guest0',emote:emote('A')}),/changed/);
});
