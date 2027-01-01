import {test} from 'node:test';
import assert from 'node:assert/strict';
import {frameAt,paintCell} from './special-events/marauders-map/portraits.js';
import {cues,createFoley} from './special-events/marauders-map/foley.js';
import {camera} from './special-events/marauders-map/map/choreography.js';
import {registry} from './shared/event-manager.js';
import {readFile} from 'node:fs/promises';
import {createEvent} from './special-events/marauders-map/event.js';

test('the registered map module imports without a browser or eager media',()=>{
  assert.equal(typeof createEvent,'function');
});

test('map uses the shared renderer and both branches have identical 66-second boundaries',()=>{
  assert.deepEqual(registry['marauders-map'],['marauders-map','createEvent']);
  for(const route of ['screen','stairs'])for(const variant of ['Bing','4THOT']){
    const events=cues({variant,route});
    assert(events.every(({at},i)=>at>=0&&at<66&&(!i||at>=events[i-1].at)));
    assert.equal(events.some(e=>e.kind==='squeak'),route==='screen');
    assert.equal(events.filter(e=>e.at>=64).length,variant==='Bing'?4:1);
    assert(!events.some(e=>e.at>28&&e.at<28.86));
  }
});
test('native frame timing includes intro, offset, seek, finite and one-shot cases',()=>{
  const frames=[{ms:100},{ms:65},{ms:70}];
  assert.equal(frameAt({frames,intro:100},235),frames[1]);
  assert.equal(frameAt({frames,plays:2},470),frames[2]);
  assert.equal(frameAt({frames,once:true},330),frames[2]);
  assert.equal(frameAt({frames,offset:105},1),frames[1]);
  assert.equal(frameAt({frames,seek:t=>t},906),906);
});
test('portrait draws just the wrapped 4× cell with CSS matrix and opacity',()=>{
  const calls=[];
  const ctx=new Proxy({},{get(o,k){return o[k]??((...a)=>calls.push([k,...a]))}});
  const c={getContext:()=>ctx};
  paintCell(c,{w:42,h:32,origin:[8,10]},{src:{width:840},sx:800,sy:0,sw:168,sh:128,repeat:true,op:.8,tf:'matrix(1,0,0,1,2,0)'});
  assert.deepEqual([c.width,c.height],[168,128]);
  assert.equal(ctx.globalAlpha,.8);
  assert.deepEqual(calls.filter(c=>c[0]==='drawImage').map(c=>c[2]),[800,-40]);
  assert(calls.some(c=>c[0]==='transform'));
});
test('the paper passes into the same framing it leaves, for every discovery seat',async()=>{
  const {rows}=JSON.parse(await readFile(new URL('./roxy3d/three/aud/seats.json',import.meta.url)));
  let count=0;
  for(const {row,v,seat_u_by_block} of rows)for(const u of Object.values(seat_u_by_block).flat()){
    count++;
    const cast={seat:{row,v,u},variant:'4THOT',route:'screen'};
    const open=camera(14,cast),end=camera(56,cast);
    for(const k of ['x','y','angle','width'])assert(Math.abs(open[k]-end[k])<1e-6);
    assert(Math.abs(open.x-u)<1e-6);
  }
  assert.equal(count,135);
});
test('sound is idle until begin and disposal before start is safe',()=>{
  const fx=createFoley();
  fx.frame(15);fx.close();fx.close();
});
