import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFoley,cues} from '../foley.js';
import {createScore} from './score.js';
import {readFile} from 'node:fs/promises';

function fixture(t){
  const stats={starts:[],opens:0,closed:0};
  class Node {
    gain={};pan={};playbackRate={};Q={};frequency={};
    connect(){}
    disconnect(){}
    start(...args){stats.starts.push(args);}
  }
  class Context {
    constructor(){stats.opens++}
    currentTime=0;state='running';
    async resume(){}
    createBufferSource(){return new Node()}
    createGain(){return new Node()}
    createMediaElementSource(media){stats.music=media;return new Node()}
    createStereoPanner(){return new Node()}
    createBiquadFilter(){return new Node()}
    async close(){stats.closed++}
  }
  class Decoder {
    async decodeAudioData(data){
      assert.deepEqual([...new Uint8Array(data).slice(0,4)],[26,69,223,163]);
      return {};
    }
  }
  const fetch=async url=>new Response(await readFile(url));
  for(const [key,value] of Object.entries({window:{AudioContext:Context,OfflineAudioContext:Decoder},AudioContext:Context,OfflineAudioContext:Decoder,fetch})){
    const old=globalThis[key];
    globalThis[key]=value;
    t.after(()=>{if(old===undefined)delete globalThis[key];else globalThis[key]=old});
  }
  return stats;
}

test('prepared sound has no live context and every cue schedules one bounded region',async t=>{
  const stats=fixture(t);
  for(const variant of ['Bing','4THOT']){
    const cast={variant,route:'screen'};
    const fx=createFoley(),opens=stats.opens;
    stats.starts.length=0;
    await fx.prepare(new AbortController().signal);
    assert.equal(stats.opens,opens);
    fx.begin(cast);fx.begin(cast);
    for(let n=0;n<1980;n++)fx.frame(n/30);
    assert.equal(stats.starts.length,cues(cast).length);
    assert(stats.starts.every(([at,cell,d])=>at>0&&cell>=0&&cell+d<=20));
    fx.close();fx.close();fx.frame(66);
    assert.equal(stats.closed,opens+1);
  }
});
test('cancelled or unloaded sound cannot create a live context',async t=>{
  const stats=fixture(t);
  const ctrl=new AbortController(),fx=createFoley();
  const loading=fx.prepare(ctrl.signal);
  ctrl.abort();
  await assert.rejects(loading,{name:'AbortError'});
  fx.close();fx.begin({});
  assert.equal(stats.opens,0);
});

test('score plays once at its own level with effects disabled',async t=>{
  const stats=fixture(t);
  const sound=createFoley();
  const track={volume:1,plays:0,async play(){this.plays++}};
  await sound.prepare(new AbortController().signal);
  assert.equal(track.plays,0);
  const cast={sound:false,route:'stairs',variant:'4THOT'};
  await sound.begin(cast,track);
  await sound.begin(cast,track);
  for(let i=0;i<1980;i++)sound.frame(i/30);
  assert.equal(track.plays,1);
  assert.equal(stats.music,track);
  assert.equal(track.volume,1);
  assert.deepEqual(stats.starts,[]);
  sound.close();
  assert.equal(stats.closed,1);
});

function fakeScore(t){
  const tracks=[];
  class Track extends EventTarget {
    constructor(){
      super();
      tracks.push(this);
    }
    readyState=0;
    paused=true;
    releases=0;
    pause(){ this.paused=true }
    removeAttribute(key){ assert.equal(key,'src');this.src='' }
    load(){ this.releases++ }
    available(){ this.readyState=2;this.dispatchEvent(new Event('canplay')) }
    missing(){ this.dispatchEvent(new Event('error')) }
  }
  const original=globalThis.Audio;
  globalThis.Audio=Track;
  t.after(()=>{
    if(original===undefined)delete globalThis.Audio;
    else globalThis.Audio=original;
  });
  return tracks;
}

test('the optional score starts loading on request and releases once',async t=>{
  const tracks=fakeScore(t),score=createScore(new AbortController().signal);
  assert.equal(tracks.length,0);
  const loading=score.prepare(),track=tracks[0];
  assert.equal(score.prepare(),loading);
  assert.match(track.src,/\/audio\/score\.webm$/);
  track.available();
  assert.equal(await loading,track);
  assert.equal(track.paused,true);
  score.close();
  score.close();
  assert.equal(track.src,'');
  assert.equal(track.releases,1);
});

test('a missing score resolves to silence for the whole prepared slot',async t=>{
  const tracks=fakeScore(t),score=createScore(new AbortController().signal);
  const loading=score.prepare();
  tracks[0].missing();
  assert.equal(await loading,null);
  assert.equal(await score.prepare(),null);
  assert.equal(tracks.length,1);
  assert.equal(tracks[0].releases,1);
});

test('cancelled score loading aborts and releases its media even before begin',async t=>{
  const tracks=fakeScore(t),controller=new AbortController(),score=createScore(controller.signal);
  const loading=score.prepare();
  controller.abort();
  await assert.rejects(loading,{name:'AbortError'});
  tracks[0].available();
  score.close();
  assert.equal(tracks[0].releases,1);
});
