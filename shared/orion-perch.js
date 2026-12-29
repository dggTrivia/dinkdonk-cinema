import * as T from 'three';
import {loadCat} from '../special-events/agent/cat.js';

// Coordinates are in the lobby's world space at the claw machine top.
export async function mountPerch(lobby,signal){
 const cat=await loadCat(T,signal);
 if(signal.aborted){cat.dispose();return}
 const perch=new T.Group();
 perch.name='OrionPerch';
 perch.position.set(12.398,1.254,7.898);
 perch.rotation.y=.42;
 cat.root.scale.setScalar(1.32);
 cat.root.traverse(o=>{
   if(o.material?.emissive&&o.material.color){
     // GLB fur uses per-vertex color. Keep the tabby markings in the baked lobby.
     const mat=o.material;
     mat.emissive.setScalar(.56);
     mat.emissiveIntensity=1;
     mat.onBeforeCompile=shader=>{
       shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
         '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
     };
   }
 });
 const shade=new T.Mesh(new T.CircleGeometry(.23,24),new T.MeshBasicMaterial({
   color:0x1c0922,transparent:true,opacity:.47,depthWrite:false
 }));
 shade.rotation.x=-Math.PI/2;
 shade.scale.x=.72;
 perch.add(shade,cat.root);
 lobby.updateWorldMatrix(true,false);
 lobby.attach(perch);
 let last=-Infinity;
 function step(t){
   if(t-last<1/24)return;
   last=t;
   const cycle=t%70;
   const sleeping=cycle>=36&&cycle<62;
   const blend=T.MathUtils.smoothstep(Math.min(Math.abs(cycle-36),Math.abs(cycle-62)),0,1);
   cat.pose(t,cycle<28?'sit':cycle<36?'groom':sleeping?'sleep':'sit',{blend});
 }
 signal.addEventListener('abort',()=>{
   perch.removeFromParent();
   shade.geometry.dispose();shade.material.dispose();cat.dispose();
 },{once:true});
 return step
}
