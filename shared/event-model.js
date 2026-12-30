import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {disposeOwned} from './event-dispose.js';

export async function loadEventGltf(url, signal, label){
 const response=await fetch(url,{signal});
 if(!response.ok)throw new Error('Could not load '+label+' ('+response.status+')');
 const bytes=await response.arrayBuffer();
 signal?.throwIfAborted();
 const gltf=await new GLTFLoader().parseAsync(bytes,new URL('.',url).href);
 if(signal?.aborted){
  disposeOwned(...gltf.scenes);
  signal.throwIfAborted();
 }
 return gltf;
}

export async function loadEventModel(url, signal, label){
 const {scene}=await loadEventGltf(url,signal,label);
 return scene;
}

export async function primeEventTextures(renderer, signal, ...roots){
 const textures=new Set();
 for(const root of roots)root.traverse(object=>{
  for(const material of [object.material].flat()){
   if(!material)continue;
   for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
   for(const uniform of Object.values(material.uniforms??{}))if(uniform.value?.isTexture)textures.add(uniform.value);
  }
 });
 for(const texture of textures){
  await new Promise(resolve=>setTimeout(resolve,0));
  signal?.throwIfAborted();
  renderer.initTexture(texture);
 }
}
