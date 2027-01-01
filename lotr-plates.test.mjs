import test from 'node:test';
import assert from 'node:assert/strict';
import {makePlates,coverRoom} from './special-events/lotr/plates.js';
import {resolveObjectURL} from 'node:buffer';
import {withGuestTint} from './special-events/lotr/portrait.js';
import {readFileSync} from 'node:fs';

test('Rare guests use the auditorium tint on static and sampled poses without changing shared frames',()=>{
  const atlas=readFileSync(new URL('./shared/gl-emotes.js',import.meta.url),'utf8');
  const pose=Object.freeze({sx:12,hue:'none'});
  const job={frames:[pose],seek(ms){return {...this.frames[0],ms}}};
  for(const tint of ['gold','purple']){
    const cast=withGuestTint(job,tint);
    const hue=cast.frames[0].hue;
    assert.ok(atlas.includes(tint+": '"+hue+"'"));
    assert.deepEqual(cast.seek(77),{sx:12,hue,ms:77});
    assert.equal(withGuestTint({frames:[pose]},tint).frames[0].hue,hue);
  }
  assert.equal(withGuestTint(job,null),job);
  assert.equal(withGuestTint(job,'unknown'),job);
  assert.equal(job.frames[0].hue,'none');
});

function fixture(t, getBlob) {
  const controller = new AbortController();
  const videos=[];
  const doc={createElement(){
    const video={dataset:{},readyState:2,duration:50,videoWidth:1008,videoHeight:480,
      pause(){}, removeAttribute(){delete this.src},load(){}};
    videos.push(video);return video;
  }};
  t.mock.method(globalThis,'fetch',async url=>({ok:true,
    json:async()=>({fps:24,frames:Array(50*24)}),blob:getBlob}));
  const [plate]=makePlates({document:doc},controller.signal);
  const create=doc.createElement;
  doc.createElement=tag=>tag==='canvas'?{getContext:()=>({})}:create();
  return {plate,controller,video:videos[0]};
}
test('LOTR Balrog waits for film bytes and releases the object URL on unload',async t=>{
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

test('LOTR paints one foreground pass per decoded frame and stops observing after unload',async t=>{
  const {plate,video}=fixture(t,async()=>new Blob(['film']));
  let callback, cancelled;
  video.requestVideoFrameCallback=fn=>{callback=fn;return 27};
  video.cancelVideoFrameCallback=id=>{cancelled=id};
  await plate.prepare();
  const stub=()=>{};
  let passes=0;
  const ctx=new Proxy({drawImage(){passes++}}, {get:(obj,k)=>obj[k]||stub});
  // A minimal guest is sufficient here. The test projection hides the portrait.
  const guest={frames:[{ms:100}],w:4,h:4};
  plate.setCast(guest,true);
  const draw=t=>plate.draw(ctx,t,1920,1080);
  draw(0);draw(.01);draw(.03);
  assert.equal(passes,1);
  callback(0,{mediaTime:1/24});
  draw(.046);draw(.068);
  assert.equal(passes,2);
  draw(.5);
  assert.equal(passes,3);
  plate.dispose();plate.dispose();
  assert.equal(cancelled,27);
});

test('The interior yields room rendering on return and repeated Stop without replacing a newer owner',()=>{
  const room={};
  const release=coverRoom(room);
  assert.ok(room.holdDraw);
  release();release();
  assert.equal(Object.hasOwn(room,'holdDraw'),false);
  const older=room.holdDraw={};
  coverRoom(room)();
  assert.equal(room.holdDraw,older);
  const end=coverRoom(room);
  const newer=room.holdDraw={};
  end();
  assert.equal(room.holdDraw,newer);
});
