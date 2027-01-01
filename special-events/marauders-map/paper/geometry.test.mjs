// Run with "node --test special-events/marauders-map/paper/geometry.test.mjs"
// in a Lab checkout. These tests only evaluate poses; no WebGL or service required.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../../../vendor/three/build/three.module.js';
import {createPaper} from './index.js';

const {rows}=JSON.parse(readFileSync(new URL('../../../roxy3d/three/aud/seats.json',import.meta.url),'utf8'));
function seat(row,bank,index){
  const data=rows.find(r=>r.row===row);
  return {row,bank,u:data.seat_u_by_block[bank].at(index),v:data.v,z:data.floor_zpx_world};
}

function fixture(t) {
  const previous=globalThis.document;
  const noop=()=>{};
  const gradient=()=>({addColorStop:noop});
  const drawing=new Proxy({}, {get:(_,key)=>key==='createLinearGradient'||key==='createRadialGradient'?gradient:noop});
  globalThis.document={createElement:()=>({getContext:()=>drawing})};
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
  const stage=new T.Group(), camera=new T.PerspectiveCamera(48,16/9,.045,180);
  const texture=new T.Texture();
  const travel=(_snapshot,aim,eye,fov)=>{
    camera.position.copy(eye);
    camera.lookAt(aim);
    camera.fov=fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  };
  const paper=createPaper({T,stage,travel,texture});
  const portrait={width:160,height:160};
  const cast={seat:seat('F','main',6),finder:{key:'viewer',emote:'portrait'},variant:'4THOT',portrait:()=>portrait};
  async function setup(){
    await paper.prepare(new AbortController().signal);
    paper.begin(cast);
    const group=stage.children[0];
    return {group,page:group.getObjectByName('Map • folding folio'),face:group.getObjectByName('Map finder')};
  }
  function sample(seconds,sprites=[]){
    const snapshot={sprites};
    paper.frame(seconds,cast,snapshot);
    stage.updateMatrixWorld(true);
    return snapshot;
  }
  return {paper,cast,portrait,texture,stage,camera,sample,setup};
}

test('folds clear the tread through the pickup, release and both seat orientations',async t=>{
  const {paper,cast,sample,setup}=fixture(t);
  const {page}=await setup();
  t.after(()=>paper.dispose());
  const pos=page.geometry.attributes.position,p=new T.Vector3();
  for(const selected of [seat('B','left',0),seat('F','main',6),seat('I','right',-1)]){
    cast.seat=selected;
    paper.begin(cast);
    let minY=Infinity,minZ=Infinity;
    for(let f=0;f<=66*30;f++){
      if(f>14*30&&f<56*30)continue;
      sample(f/30);
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(page.matrix);
        minY=Math.min(minY,p.y);
        minZ=Math.min(minZ,p.z);
      }
    }
    assert.ok(minY>=0,'the sheet must never pierce the floor');
    assert.ok(minY<.02,'the dropped sheet must return to the floor');
    assert.ok(minZ>-.70,'the free edge must not enter the next tread');
  }
});

test('both fullscreen joins cover the exact same four viewport corners',async t=>{
  const {paper,cast,camera,sample,setup}=fixture(t);
  const {page}=await setup();
  t.after(()=>paper.dispose());
  const {position,uv}=page.geometry.attributes;
  const v=new T.Vector3();
  for(const selected of [seat('B','right',0),seat('H','left',1),seat('I','main',12)]){
    cast.seat=selected;
    paper.begin(cast);
    for(const seconds of [14,56]){
      sample(seconds);
      let corners=0;
      for(let i=0;i<uv.count;i++){
        const x=2*uv.getX(i)-1,y=2*uv.getY(i)-1;
        if(Math.abs(x)!==1||Math.abs(y)!==1)continue;
        v.fromBufferAttribute(position,i).applyMatrix4(page.matrixWorld).project(camera);
        assert.ok(Math.abs(v.x-x)<1e-5 && Math.abs(v.y-y)<1e-5);
        corners++;
      }
      assert.equal(corners,4);
    }
  }
});

test('the folded cover and the full portrait fit before the shoulder cut',async t=>{
  const {paper,cast,camera,sample,setup}=fixture(t);
  const {page,face}=await setup();
  t.after(()=>paper.dispose());
  const v=new T.Vector3();
  for(const selected of [seat('B','left',0),seat('I','right',-1)]){
    cast.seat=selected;
    for(const width of [80,160,420]){
      const source={width,height:160};
      cast.portrait=()=>source;
      paper.begin(cast);
      for(const seconds of [7,7.5,8,8.5,9,9.4,9.8,59,59.7]){
        sample(seconds);
        for(const obj of [page,face]){
          const pos=obj.geometry.attributes.position;
          for(let i=0;i<pos.count;i++){
            v.fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld).project(camera);
            if(Math.max(Math.abs(v.x),Math.abs(v.y))>.97)
              assert.fail('framing '+obj.name+' at '+seconds+'s for '+width+'px');
          }
        }
      }
    }
  }
});

test('staging keeps aspect, masks duplicate cards and releases only its own objects',async t=>{
  const {paper,cast,portrait,texture,stage,sample,setup}=fixture(t);
  const {face,group}=await setup();
  cast.displaced='occupant';
  portrait.width=340;
  const input=['viewer','occupant','other'].map(actorKey=>({actorKey}));
  const result=sample(5,input);
  assert.deepEqual(result.sprites,[input[2]]);
  assert.equal(input.length,3);
  assert.ok(Math.abs(face.scale.x/face.scale.y-portrait.width/portrait.height)<1e-6);
  const finalPrint=group.getObjectByName('Escaped heel');
  sample(65);assert.equal(finalPrint.visible,true);
  cast.variant='Bing';
  sample(65);assert.equal(finalPrint.visible,false);
  const resources=new Set();
  stage.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material)}});
  for(const r of resources)r.addEventListener('dispose',()=>resources.delete(r));
  texture.addEventListener('dispose',()=>assert.fail('the parent owns the map canvas'));
  portrait.close=()=>assert.fail('the portrait image is borrowed');
  paper.close();
  paper.dispose();
  assert.equal(resources.size,0);
  assert.equal(stage.children.length,0);
  paper.dispose();
});

test('releasing before preparation leaves the empty stage untouched',async t=>{
  const {paper,stage}=fixture(t);
  paper.dispose();
  assert.equal(stage.children.length,0);
});


test('both moving leaves stay within the shoulder shot throughout both folds',async t=>{
  const {paper,cast,camera,sample,setup}=fixture(t);
  const {page}=await setup();
  t.after(()=>paper.dispose());
  const v=new T.Vector3();
  for(const selected of [seat('B','left',0),seat('I','right',-1)]){
    cast.seat=selected;
    paper.begin(cast);
    for(const [start,end] of [[9.83,12.09],[57.17,58.99]]){
      for(let time=start;time<=end;time+=1/60){
        sample(time);
        const pos=page.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){
          v.fromBufferAttribute(pos,i).applyMatrix4(page.matrixWorld).project(camera);
          if(Math.max(Math.abs(v.x),Math.abs(v.y))>.94||v.z>=1||v.z<=-1)
            assert.fail('fold clipping at '+time+'s '+v.toArray());
        }
      }
    }
  }
});
