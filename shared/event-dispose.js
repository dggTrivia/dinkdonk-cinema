const borrowedImages=new WeakSet();

export function setBorrowedTextureImage(texture,image){
 borrowedImages.add(image);
 texture.image=image;
 texture.needsUpdate=true;
}

// Only for resources owned exclusively by one show. Never pass the auditorium or avatar atlas.
export function disposeOwned(...roots){
 const resources=new Set(),images=new Set();
 function texture(value){
  if(Array.isArray(value)){value.forEach(texture);return}
  if(!value?.isTexture)return;
  resources.add(value);
  for(const image of [value.image].flat())
   if(typeof image?.close==='function'&&!borrowedImages.has(image))images.add(image);
 }
 function material(m){
  if(!m||resources.has(m))return;
  resources.add(m);
  for(const item of Object.values(m))if(item?.isTexture)texture(item);
  for(const uniform of Object.values(m.uniforms||{}))texture(uniform?.value);
 }
 for(const root of roots){
  if(!root)continue;
  if(root.isMaterial){material(root);continue}
  if(root.isTexture){texture(root);continue}
  if(!root.isObject3D){resources.add(root);continue}
  root.removeFromParent();
  root.traverse(o=>{
   if(o.geometry&&!o.isSprite)resources.add(o.geometry);
   if(o.isInstancedMesh)resources.add(o);
   if(o.shadow)resources.add(o.shadow);
   if(o.skeleton)resources.add(o.skeleton);
   if(o.isScene){texture(o.background);texture(o.environment)}
   material(o.customDepthMaterial);
   material(o.customDistanceMaterial);
   if(Array.isArray(o.material))o.material.forEach(material);else material(o.material);
  });
 }
 const errors=[];
 for(const r of resources)try{r.dispose?.()}catch(error){errors.push(error)}
 for(const i of images)try{i.close()}catch(error){errors.push(error)}
 if(errors.length)throw new AggregateError(errors,'Could not release event resources');
}
