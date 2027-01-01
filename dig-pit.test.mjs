import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from './vendor/three/build/three.module.js';
import {preparePitMaterials} from './special-events/dig/pit-materials.js';

function room() {
  const root = new T.Group();
  const fixed = new T.Group();
  const seats = new T.Group();
  fixed.name = 'Static';
  seats.name = 'Seats';
  root.add(fixed);
  fixed.add(seats);
  const dimmer = {value:0.4};
  const material = new T.ShaderMaterial({
    name:'aud-2-solid',
    uniforms:{dimmer},
    fragmentShader:'void main(){vec3 rgb=vec3(1.);float alpha=1.;gl_FragColor=vec4(rgb,alpha);}'
  });
  const accent = new T.MeshBasicMaterial();
  const geometry = new T.BufferGeometry();
  const floor = new T.Mesh(geometry, material);
  const row = new T.Mesh(geometry, [material,accent]);
  fixed.add(floor);
  seats.add(row);
  const options = () => ({hole:{value:0},glow:{value:0},paint:{value:0},repairMap:new T.Texture()});
  return {root,floor,row,material,accent,dimmer,options};
}

test('a warmed Mining replay derives one pit shader from the house floor', () => {
  const {root,floor,row,material,accent,dimmer,options} = room();
  const houseRow = row.material;
  const first = preparePitMaterials(T,root,options());
  assert.equal(floor.material,material,'preload does not touch the house');
  first.activate();
  const previous = floor.material;
  assert.equal(row.material[0],previous);
  assert.equal(row.material[1],accent);

  const playback = options();
  const replay = preparePitMaterials(T,root,playback);
  assert.equal(floor.material,previous,'warming never changes an active binding');
  first.restore();
  assert.equal(floor.material,material);
  assert.equal(row.material,houseRow);
  replay.activate();
  first.dispose();
  const next = floor.material;
  assert.equal(next.name,'Mining aud-2-solid');
  for (const declaration of [/uniform float pitOpen/g,/vec3 delta=/g]) {
    assert.equal(next.fragmentShader.match(declaration)?.length,1);
  }
  assert.equal(next.uniforms.dimmer,dimmer);
  assert.equal(next.uniforms.pitOpen,playback.hole);
  assert.equal(next.uniforms.repairMap.value,playback.repairMap);
  assert.equal(row.material[0],next);
  replay.dispose();
  assert.equal(floor.material,material);
  assert.equal(row.material,houseRow);
});

test('Mining restores its floor override and allows later room material changes', () => {
  const {root,floor,row,material,accent,options} = room();
  const first = preparePitMaterials(T,root,options());
  first.activate();
  const previous = floor.material;
  row.material = [...row.material];
  const replay = preparePitMaterials(T,root,options());
  replay.activate();
  first.dispose();
  assert.notEqual(floor.material,previous);
  assert.deepEqual(row.material,[floor.material,accent]);

  let houseDisposals = 0;
  material.addEventListener('dispose',() => {houseDisposals += 1;});
  floor.material = accent;
  replay.dispose();
  assert.equal(floor.material,accent);
  assert.deepEqual(row.material,[material,accent]);
  assert.equal(houseDisposals,0);
});
