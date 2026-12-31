import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from './vendor/three/build/three.module.js';
import {createHall} from './special-events/oz/oz-hall.js';

const shader=`
  vec3 houseLight(vec3 rgb){return rgb;}
  vec3 calculateLight(vec3 rgb){return houseLight(rgb);}
  void main(){
    vec3 local=vec3(0.),rgb=calculateLight(vec3(1.));
    float alpha=1.;
    gl_FragColor=vec4(rgb,alpha);
  }
`;

function fixture(fragmentShader=shader){
  const source=new T.ShaderMaterial({
    name:'Auditorium test',
    uniforms:{houseDim:{value:0.5}},
    fragmentShader
  });
  const mesh=new T.Mesh(new T.BoxGeometry(),source);
  const root=new T.Group().add(mesh);
  const camera=new T.Camera();
  const roomTarget=new T.WebGLRenderTarget();
  let target=roomTarget,compiled;
  const renderer={
    getRenderTarget:()=>target,
    setRenderTarget:value=>{target=value},
    async compileAsync(scene){compiled=scene.children[0].material},
    render(){}
  };
  const create=()=>createHall({
    T,root,world:{renderer,camera},guest:new T.Group(),poster:new T.Texture(),travel(){}
  });
  async function warm(hall){
    await hall.warm(new AbortController().signal);
    assert.equal(renderer.getRenderTarget(),roomTarget);
    return compiled;
  }
  return {source,mesh,root,create,warm};
}

test('Oz warms a dedicated variant and restores the room on Stop and replay',async()=>{
  const {source,mesh,root,create,warm}=fixture();
  const neighbor=new T.Mesh(mesh.geometry,source);
  root.add(neighbor);
  let sourceDisposals=0;
  source.addEventListener('dispose',()=>sourceDisposals++);
  let priorVariant;
  for(const returnBeat of [false,true]){
    const hall=create();
    const variant=await warm(hall);
    assert.notEqual(variant,source);
    assert.notEqual(variant,priorVariant);
    assert.equal(variant.uniforms.houseDim,source.uniforms.houseDim);
    assert.equal(variant.fragmentShader.match(/vec3 delta=/g)?.length,1);
    assert.equal(source.fragmentShader,shader);
    assert.equal(mesh.material,source);
    hall.bind({seat:{u:6,v:7,z:65},pos:[6,7,65]});
    hall.update(0,{sprites:[]});
    assert.equal(mesh.material,variant);
    assert.equal(neighbor.material,variant);
    if(returnBeat){
      hall.update(15,{sprites:[]});
      assert.equal(mesh.material,source);
    }
    let variantDisposals=0;
    variant.addEventListener('dispose',()=>variantDisposals++);
    hall.dispose();
    hall.dispose();
    assert.equal(mesh.material,source);
    assert.equal(neighbor.material,source);
    assert.equal(variantDisposals,1);
    assert.equal(sourceDisposals,0);
    assert.deepEqual(root.children,[mesh,neighbor]);
    priorVariant=variant;
  }
});

test('Oz rejects an already enchanted room material before compilation',async()=>{
  const {mesh,source,create,warm}=fixture();
  const hall=create();
  const variant=await warm(hall);
  mesh.material=variant;
  assert.throws(create,/already enchanted auditorium material/);
  assert.equal(mesh.material,variant);
  mesh.material=source;
  hall.dispose();
});

test('Oz requires exactly one shader output injection point',()=>{
  for(const output of ['', 'gl_FragColor=vec4(rgb,alpha); gl_FragColor=vec4(rgb,alpha);']){
    const {create}=fixture(shader.replace('gl_FragColor=vec4(rgb,alpha);',output));
    assert.throws(create,/unique auditorium shader output/);
  }
});

test('Oz restores late room copies and resolves detached copies before the next warmup',async()=>{
  const {root,mesh,source,create,warm}=fixture();
  const hall=create();
  const enchanted=await warm(hall);
  hall.bind({seat:{u:6,v:7,z:65},pos:[6,7,65]});
  hall.update(0,{sprites:[]});
  const late=mesh.clone(),delayed=mesh.clone(),external=mesh.clone();
  const replacement=new T.MeshBasicMaterial();
  external.material=replacement;
  root.add(late,external);
  hall.update(15,{sprites:[]});
  assert.equal(late.material,source);
  assert.equal(external.material,replacement);
  hall.dispose();
  assert.equal(delayed.material,enchanted);
  root.add(delayed);
  const second=create();
  assert.equal(delayed.material,source);
  const next=await warm(second);
  assert.equal(next.fragmentShader.match(/vec3 delta=/g)?.length,1);
  second.dispose();
  replacement.dispose();
});
