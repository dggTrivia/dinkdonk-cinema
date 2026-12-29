import test from 'node:test';
import assert from 'node:assert/strict';
import {scoreFade,registerScore} from './shared/feature-media.js';
import {eventManager} from './shared/event-manager.js';

test('fade is bounded, monotone and centered on the corridor cut',()=>{
  assert.equal(scoreFade(10),1);
  assert.equal(scoreFade(-1),0);
  let previous=1;
  for(let i=0;i<=480;i++){
    const level=scoreFade(4.8-i/100,4.8);
    assert.ok(level>=0 && level<=previous);
    if(i===240)assert.equal(level,.5);
    previous=level;
  }
  assert.equal(previous,0);
});

async function run(t,track) {
  const finish=t.mock.fn(),dispose=t.mock.fn();
  const manager=eventManager({},()=>{},finish,60000,async()=>({
    createEvent({signal}){
      registerScore(signal,track);
      return {dispose};
    }
  }));
  t.after(manager.stop);
  manager.request('tunnel','run',()=>manager.begin());
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(manager.current.state,'playing');
  return {manager,finish,dispose};
}

test('Stop fades the current level once and releases the slot without a frame loop',async t=>{
  let now=100;
  t.mock.method(performance,'now',()=>now);
  t.mock.timers.enable({apis:['setTimeout']});
  const track={volume:.34};
  const {manager,finish,dispose}=await run(t,track);
  assert.equal(manager.stopRun('previous'),false);
  assert.equal(manager.stopRun('run'),true);
  assert.equal(manager.stopRun('run'),false);
  assert.ok(manager.current.stopFade);
  manager.request('dig','next');
  assert.equal(manager.current.request,'run');
  now+=200;t.mock.timers.tick(200);
  assert.equal(track.volume,.17);
  assert.equal(finish.mock.callCount(),0);
  now+=200;t.mock.timers.tick(200);
  assert.equal(track.volume,0);
  assert.equal(manager.busy,false);
  assert.equal(finish.mock.callCount(),1);
  assert.equal(finish.mock.calls[0].arguments[1],false);
  assert.equal(dispose.mock.callCount(),1);
});

test('a forced teardown cancels the pending fade and preserves manual Stop semantics',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const track={volume:.6};
  const {manager,finish,dispose}=await run(t,track);
  manager.stopRun('run');
  manager.stop(true);
  t.mock.timers.tick(600);
  assert.equal(track.volume,.6);
  assert.equal(finish.mock.calls[0].arguments[1],false);
  assert.equal(dispose.mock.callCount(),1);
});

test('inactive music does not delay manual cleanup',async t=>{
  for(const track of [null,{paused:true,volume:.5},{ended:true,volume:.5},{volume:0}]){
    const {manager,dispose}=await run(t,track);
    manager.stopRun('run');
    assert.equal(manager.busy,false);
    assert.equal(dispose.mock.callCount(),1);
  }
});
