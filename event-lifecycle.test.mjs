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
