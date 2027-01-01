import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createSound} from './special-events/dementors/sound.js';
import {fadeOnStop} from './shared/feature-media.js';

function fixture({missingScore = false} = {}) {
  const tracks = new Map();
  const win = {document:{createElement(tag) {
    assert.equal(tag,'audio');
    return new class extends EventTarget {
      readyState = 0;
      paused = true;
      volume = 1;
      plays = 0;

      load() {
        if (!this.src) {
          this.released = true;
          return;
        }
        const name = this.src.split('/').at(-1);
        tracks.set(name,this);
        if (missingScore && name === 'converge.webm') {
          this.dispatchEvent(new Event('error'));
          return;
        }
        this.readyState = 2;
        this.dispatchEvent(new Event('loadeddata'));
      }

      play() {
        this.paused = false;
        this.plays++;
        return Promise.resolve();
      }

      pause() {
        this.paused = true;
      }

      removeAttribute(name) {
        assert.equal(name,'src');
        delete this.src;
      }
    };
  }}};
  const controller = new AbortController();
  const sound = createSound(win,controller.signal);
  return {controller,sound,tracks};
}

test('keeps the Mix B stems independent and starts both at the opening',async () => {
  for(const effects of [true,false]){
    for(const music of [true,false]){
      const {controller,sound,tracks}=fixture();
      await sound.prepare();
      const score=tracks.get('converge.webm');
      const foley=tracks.get('janitor-boost.webm');
      assert.equal(score.plays,0);
      assert.equal(foley.plays,0);

      sound.begin({sound:effects,music,side:1,hook:-1});
      assert.equal(score.plays,Number(music));
      assert.equal(foley.plays,Number(effects));
      sound.frame(1);
      if(music) assert.equal(score.currentTime,1);
      if(effects) assert.equal(foley.currentTime,1);

      controller.abort();
      sound.dispose();
      assert.ok(score.paused && score.released);
      assert.ok(foley.paused && foley.released);
    }
  }
});

test('registers only the active score for the shared Stop fade',async () => {
  const {controller,sound,tracks}=fixture();
  await sound.prepare();
  const score=tracks.get('converge.webm');
  const foley=tracks.get('janitor-boost.webm');
  assert.equal(fadeOnStop(controller.signal,()=>{}),false);
  sound.begin({sound:true,music:true,side:1,hook:-1});
  await new Promise(resolve=>assert.equal(fadeOnStop(controller.signal,resolve),true));
  assert.equal(score.volume,0);
  assert.equal(foley.volume,1);
  controller.abort();
  sound.dispose();
});

test('an unavailable private score releases its media and preserves the effects switch',async t => {
  const warn=t.mock.method(console,'warn',()=>{});
  for(const effects of [true,false]){
    const {controller,sound,tracks}=fixture({missingScore:true});
    await sound.prepare();
    sound.begin({sound:effects,music:true,side:1,hook:-1});

    assert.equal(tracks.get('janitor-boost.webm').plays,Number(effects));
    assert.equal(tracks.get('converge.webm').plays,0);
    assert.equal(tracks.get('converge.webm').released,true);
    assert.equal(fadeOnStop(controller.signal,()=>{}),false);
    controller.abort();
    sound.dispose();
  }
  assert.equal(warn.mock.callCount(),2);
});
