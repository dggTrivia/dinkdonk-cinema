import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {camera} from './choreography.js';
import {walls} from './plan.js';
import {track} from './ribbons.js';

const {rows}=JSON.parse(await readFile(new URL('../../../roxy3d/three/aud/seats.json',import.meta.url)));
const cast={seat:{u:2,v:14.3},route:'stairs',variant:'4THOT'};

test('every discovery seat reaches the same full room for a readable hold before 20s',()=>{
  const hold=camera(19,cast);
  for(const r of rows)for(const u of Object.values(r.seat_u_by_block).flat()){
    const config={...cast,seat:{u,v:r.v}};
    assert.deepEqual(camera(18.32,config),hold);
    assert.deepEqual(camera(19.99,config),hold);
    assert(Math.abs(u-hold.x)<hold.width/2);
    assert(Math.abs(r.v-hold.y)<hold.width*9/32);
  }
  assert(camera(20,cast).width<6);
});

function trace(){
  const calls=[],stack=[];
  const c=new Proxy({globalAlpha:1,
    save(){stack.push(c.globalAlpha)},
    restore(){c.globalAlpha=stack.pop()}
  },{get(obj,k){return obj[k]??((...args)=>calls.push([k,...args]))}});
  return {c,calls,stack};
}

test('ink grows and recedes without invalid tile rectangles or unbalanced context saves',()=>{
  const p={lines:Array(4).fill({width:2048,height:112})},cam=camera(19,cast);
  const count=t=>{
    const {c,calls,stack}=trace();
    walls(c,p,t,cam,rows);
    assert.equal(stack.length,0);
    const draws=calls.filter(a=>a[0]==='drawImage');
    for(const [,tile,x,y,w,h,left,top,width,height] of draws){
      assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=tile.width+.00001&&y+h<=tile.height);
      assert(width>0&&height>0&&Number.isFinite(left+top));
    }
    return draws.length;
  };
  assert.equal(count(15.6),0);
  assert.equal(count(18.32),count(49));
  assert.equal(count(54),0);
  for(const t of [15.94,16.7,17.4,51.6,52.4,53.12])assert(count(t)>0);
});

test('shoes plant heel first and alternate without flipping old impressions',()=>{
  const pts=[[1,0,0],[1.5,0,1]],shoes=[{}];
  const sample=t=>{
    const {c,calls,stack}=trace();
    track(c,shoes,t,pts);
    assert.equal(stack.length,0);
    return calls;
  };
  const initial=sample(1.018);
  assert(initial.some(([kind,x,top])=>kind==='rect'&&top>0));
  assert(!initial.some(([kind])=>kind==='scale'));
  const settled=sample(1.8);
  assert.equal(settled.filter(([kind])=>kind==='drawImage').length,2);
  assert.equal(settled.filter(([kind,x])=>kind==='scale'&&x===-1).length,1);
  assert(!settled.some(([kind])=>kind==='clip'));
});
