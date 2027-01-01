import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createScore} from './special-events/lotr/score.js';
import {fadeOnStop} from './shared/feature-media.js';

function setup(){
 const controller=new AbortController();
 const track={duration:244,readyState:4,currentTime:0,volume:1,paused:true,
  async play(){this.starts++;this.paused=false},starts:0,
  pause(){this.paused=true},load(){},removeAttribute(key){delete this[key]}};
 const intro={...track,duration:56};
 const media=[track,intro];
 const doc={createElement(type){assert.equal(type,'audio');return media.shift()}};
 return {score:createScore(doc,controller.signal),track,intro,controller};
}
test('Music off leaves no audio request, including after a later direct Run',async()=>{
 const {score,track,intro}=setup();
 await score.prepare(false);
 await score.select(false);
 score.opening();
 score.follow(0,21);
 assert.equal(intro.src,undefined);
 assert.equal(track.src,undefined);
 assert.equal(track.starts,0);
 score.dispose();
});
test('A variable walk hands off to the same hall cue without doubling the music',async()=>{
 for(const walk of [17.2,23.1,43.6]){
  const {score,track,intro}=setup();
  await score.prepare();
  assert.match(String(intro.src),/departure.webm$/);
  assert.ok(intro.paused&&track.paused);
  await score.select(true);
  score.opening();score.opening();
  assert.equal(intro.starts,1);
  assert.equal(track.starts,0);
  intro.currentTime=walk;
  score.follow(0,walk);
  assert.equal(track.currentTime,0);
  assert.equal(track.volume,0);
  assert.equal(intro.volume,1);
  score.follow(.375,walk+.375);
  assert.ok(Math.abs(intro.volume**2+track.volume**2-1)<.0001);
  assert.ok(intro.volume>0&&track.volume>0);
  score.follow(.75,walk+.75);
  assert.ok(intro.paused&&!intro.src);
  assert.equal(track.volume,1);
  score.follow(19.043,walk+19.043);
  assert.equal(track.currentTime,19.043);
  score.dispose();
 }
});
test('Stop controls both music layers during the door transition',async()=>{
 const {score,track,intro,controller}=setup();
 await score.select(true);
 score.opening();
 score.follow(.375,22);
 const before=[track.volume,intro.volume];
 assert.equal(fadeOnStop(controller.signal,()=>{}),true);
 await new Promise(resolve=>setTimeout(resolve,65));
 assert.ok(track.volume<before[0]&&intro.volume<before[1]);
 controller.abort();
 score.dispose();
 assert.ok(track.paused&&intro.paused&&!track.src&&!intro.src);
});
test('Missing opening cue leaves the main cue usable',async t=>{
 const {score,track,intro}=setup();
 t.mock.method(console,'warn',()=>{});
 intro.readyState=0;
 intro.error=new Error('missing intro');
 intro.addEventListener=intro.removeEventListener=()=>{};
 await score.select(true);
 score.opening();
 score.follow(0,23);
 assert.equal(intro.starts,0);
 assert.equal(track.starts,1);
 assert.equal(track.volume,1);
 score.dispose();
});
test('Selection overrides the preload and the private score starts on the video clock',async()=>{
 const {score,track}=setup();
 await score.prepare(false);
 await score.select(true);
 assert.match(String(track.src),/fellowship.webm$/);
 assert.equal(track.starts,0);
 score.follow(0,42.55);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(track.starts,1);
 track.currentTime=49.98;
 score.follow(50,92.55);
 assert.equal(track.currentTime,49.98);
 score.follow(50,92.77);
 assert.equal(track.paused,true);
 score.follow(50.03,92.81);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(track.starts,2);
 assert.equal(track.currentTime,50.03);
 score.follow(145.583333,188.44);
 assert.equal(track.currentTime,145.583333);
 score.follow(169,212);
 assert.equal(track.currentTime,169);
 score.follow(203,246,3.9);
 assert.ok(Math.abs(track.volume-.5)<.001);
 score.follow(205,248,5.9);
 assert.equal(track.volume,0);
 score.dispose();score.dispose();
 assert.ok(track.paused && !track.src);
});
test('Music can be turned off after preparing and preparation abort propagates',async()=>{
 const {score,controller,track}=setup();
 await score.prepare();
 await score.select(false);
 score.follow(0,23);
 assert.equal(track.starts,0);
 controller.abort();
 await assert.rejects(score.select(true),{name:'AbortError'});
 score.dispose();
});
test('Missing music preserves the effects-only route',async t=>{
 const {score,track}=setup();
 t.mock.method(console,'warn',()=>{});
 track.readyState=0;
 track.error=new Error('unavailable');
 track.addEventListener=track.removeEventListener=()=>{};
 await score.prepare();
 await score.select(true);
 score.follow(0,21);
 assert.equal(track.starts,0);
 assert.equal(console.warn.mock.calls.length,1);
 score.dispose();
});
