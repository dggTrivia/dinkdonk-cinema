import {fadeOnStop} from './feature-media.js';
// One renderer, one prepared or playing show. Cast selection runs only at commit.
export const registry=Object.freeze({
 agent:['agent','createEvent'], dig:['dig','createDig'],kiss:['kiss','createKiss'],
 ...Object.fromEntries(['western','kernel','ufo','nope','tunnel','whiplash','lotr','cctv','horizon','dune-training','oz','sorting','heist','marauders-map','dementors'].map(id=>[id,[id,'createEvent']]))
});
export function eventManager(context, start, finish, ttl=60000, importEvent=id=>import('../special-events/'+id+'/event.js')){
 let slot=null, error=null, timer, next=0, cleaning=false;
 const known=id=>Object.hasOwn(registry,id);
 const busy=()=>!!slot?.run;
 const safe=fn=>{try{fn()}catch(e){console.error('Event cleanup',e)}};
 function stop(done=false){
  if(cleaning)return;
  const o=slot;
  clearTimeout(timer);slot=null;error=null;
  if(!o)return;
  cleaning=true;
  try{
   clearTimeout(o.timeout);
   o.controller.abort();
   if(o.started)safe(()=>finish(o,done===true&&!o.stopFade&&o.state==='playing'));
   safe(()=>o.show?.dispose?.());
  }finally{cleaning=false}
 }
 function fail(o,e){
  if(o!==slot)return;
  console.warn('Lab event',o.id,e);
  stop();error={id:o.id,request:o.request,state:'error',message:String(e?.message||e||'Event failed').slice(0,120)}
 }
 function commit(o){
  if(slot!==o||!o.run||!o.show||o.state!=='ready')return;
  try{
   o.state='starting';
   o.resolving=true;
   try{o.run()}finally{o.resolving=false}
   if(!o.started)throw Error('Check seating, available guests and camera, then retry.');
  }catch(e){fail(o,e)}
 }
 function ready(o){
  if(slot!==o)return;
  clearTimeout(o.timeout);
  o.state='ready';
  if(o.run)commit(o);else timer=setTimeout(()=>{if(slot===o&&!o.run)stop()},ttl)
 }
 async function load(o,options){
  try{
   const [file,name]=registry[o.id],mod=await importEvent(file);
   if(slot!==o)return;
   o.show=mod[name]({...context,signal:o.controller.signal});
   await o.show.prepare?.(options);
   ready(o)
  }catch(e){fail(o,e)}
 }
 function request(id,request,run=null,options={}){
  if(!known(id)||busy()||cleaning)return;
  if(slot?.id===id){
   if(!run&&request&&slot.request===request)return;
   clearTimeout(timer);slot.request=request||String(++next);slot.run=run;
   if(slot.state==='ready')ready(slot);
   return
  }
  stop();
  const o=slot={id,request:request||String(++next),run,state:'preparing',controller:new AbortController()};
  o.timeout=setTimeout(()=>fail(o,Error('Preparation timed out')),45000);
  load(o,options)
 }
 function begin(...args){
  const o=slot;
  if(!o?.resolving||o.started)return;
  o.started=true;
  o.timeout=setTimeout(()=>fail(o,Error('Event start timed out')),45000);
  const pending=start(o,...args);
  const playing=()=>{if(slot===o){clearTimeout(o.timeout);o.state='playing';o.time=performance.now()}};
  if(pending?.then)Promise.resolve(pending).then(playing,e=>fail(o,e));else playing();
  return true
 }
 // A delayed host command must never dispose the next show or an idle preload.
 function stopRun(request){
  if(!busy()||(request!=null&&request!==slot.request))return false;
  const o=slot;
  if(o.stopFade)return false;
  if(o.state==='playing'){
   o.stopFade=fadeOnStop(o.controller.signal,()=>{if(slot===o)stop()});
   if(o.stopFade)return true;
  }
  stop();
  return true
 }
 return {request,stop,stopRun,begin,fail,get current(){return slot},get busy(){return busy()},
  status:()=>slot?{id:slot.id,request:slot.request,state:slot.state}:error||{state:'idle'}}
}
