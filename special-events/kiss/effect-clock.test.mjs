import {test} from 'node:test';
import assert from 'node:assert/strict';
import {effectClock} from './effect-clock.js';

function fixture(){
 const jobs=new Map();
 const win={performance:{now:()=>1000},requestAnimationFrame:fn=>jobs.set('tick',fn),
   cancelAnimationFrame:()=>jobs.delete('tick'),setTimeout:fn=>jobs.set('timeout',fn),
   clearTimeout:()=>jobs.delete('timeout')};
 const ctx={state:'running',resume:async()=>{},currentTime:.2,
   getOutputTimestamp:()=>({contextTime:.14,performanceTime:990})};
 return {jobs,win,ctx,control:new AbortController()};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('waits for device startup and samples the output clock in its own realm',async()=>{
 const {jobs,win,ctx,control}=fixture();
 const stamp=ctx.getOutputTimestamp;
 ctx.getOutputTimestamp=()=>({contextTime:0,performanceTime:0});
 const start=effectClock(ctx,win,control.signal);
 await flush();
 assert.ok(jobs.has('tick'));
 ctx.getOutputTimestamp=stamp;
 jobs.get('tick')();
 assert.ok(Math.abs(await start-.15)<1e-6);
 assert.equal(jobs.size,0);
});

test('cancellation cleans up a suspended context even if resume resolves late',async()=>{
 const {jobs,win,ctx,control}=fixture();
 let wake;
 ctx.resume=()=>new Promise(resolve=>{wake=resolve});
 const start=effectClock(ctx,win,control.signal);
 await flush();
 control.abort();
 await assert.rejects(start,{name:'AbortError'});
 wake();
 await flush();
 assert.equal(jobs.size,0);
});

test('unavailable devices time out cleanly and unsupported timestamps fall back',async()=>{
 const {jobs,win,ctx,control}=fixture();
 ctx.state='suspended';
 const start=effectClock(ctx,win,control.signal);
 await flush();
 jobs.get('timeout')();
 await assert.rejects(start,/retry with effects off/);
 assert.equal(jobs.size,0);
 ctx.state='running';
 delete ctx.getOutputTimestamp;
 assert.equal(await effectClock(ctx,win,control.signal),ctx.currentTime);
});
