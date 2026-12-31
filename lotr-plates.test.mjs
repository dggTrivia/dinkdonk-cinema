import test from 'node:test';
import assert from 'node:assert/strict';
import {makePlates} from './special-events/lotr/plates.js';
import {resolveObjectURL} from 'node:buffer';

function fixture(t, getBlob) {
  const controller = new AbortController();
  const videos=[];
  const doc={createElement(){
    const video={dataset:{},readyState:2,duration:28,videoWidth:1008,videoHeight:480,
      pause(){}, removeAttribute(){delete this.src},load(){}};
    videos.push(video);return video;
  }};
  t.mock.method(globalThis,'fetch',async url=>({ok:true,
    json:async()=>({fps:24,frames:Array(28*24)}),blob:getBlob}));
  const [plate]=makePlates({document:doc},controller.signal);
  return {plate,controller,video:videos[0]};
}
test('Two Knocks waits for film bytes and releases the object URL on unload',async t=>{
  const transfer=Promise.withResolvers();
  const {plate,video}=fixture(t,()=>transfer.promise);
  const ready=plate.prepare();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(video.src,undefined);
  transfer.resolve(new Blob(['film']));
  await ready;
  const url=video.src;
  assert.equal(await resolveObjectURL(url).text(),'film');
  plate.dispose();plate.dispose();
  assert.equal(resolveObjectURL(url),undefined);
});
test('Late plate data cannot resurrect a cancelled preparation',async t=>{
  const transfer=Promise.withResolvers();
  const {plate,controller,video}=fixture(t,()=>transfer.promise);
  const ready=plate.prepare();
  await new Promise(resolve=>setImmediate(resolve));
  controller.abort();plate.dispose();
  transfer.resolve(new Blob(['film']));
  await assert.rejects(ready,{name:'AbortError'});
  assert.equal(video.src,undefined);
});
