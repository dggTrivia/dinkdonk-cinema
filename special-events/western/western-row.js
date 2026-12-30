import {prepareBudget} from './prepare-budget.js';

// Build a reversible event-only index for each auditorium primitive.
// Share vertex attributes and keep the original geometry and seat assignments intact.
export async function frontRowMask(T,root,signal){
 const changes=[],yieldIfBusy=prepareBudget(signal);
 const apply=hidden=>{
  for(const {mesh,original,masked} of changes){
   if(hidden&&mesh.geometry===original)mesh.geometry=masked;
   if(!hidden&&mesh.geometry===masked)mesh.geometry=original;
  }
 };
 apply.dispose=()=>{
  apply(false);
  for(const {masked} of changes){
   for(const name of Object.keys(masked.attributes))masked.deleteAttribute(name);
   masked.dispose();
  }
 };
 try{
  for(const name of ['Static','Seats']){
   const meshes=[];
   root.getObjectByName(name)?.traverse(mesh=>{if(mesh.isMesh)meshes.push(mesh)});
   for(const mesh of meshes){
    const original=mesh.geometry,p=original.attributes.position,idx=original.index?.array;
    const seats=name==='Seats',blocked=new Uint8Array(p.count);
    for(let start=0;start<p.count;start+=4096){
     const pause=yieldIfBusy();if(pause)await pause;
     const end=Math.min(start+4096,p.count);
     for(let i=start;i<end;i++){
      const z=p.getZ(i),y=p.getY(i);
      blocked[i]=seats?z<4.35:z>1.1&&z<4.7&&y>.34&&y<1.9;
     }
    }
    const count=idx?.length??p.count;
    const keep=p.count>65535?new Uint32Array(count):new Uint16Array(count);
    let written=0;
    for(let start=0;start<count;start+=6144){
     const pause=yieldIfBusy();if(pause)await pause;
     const end=Math.min(start+6144,count);
     for(let i=start;i<end;i+=3){
      const a=idx?.[i]??i,b=idx?.[i+1]??i+1,c=idx?.[i+2]??i+2;
      if(blocked[a]||blocked[b]||blocked[c])continue;
      keep[written++]=a;keep[written++]=b;keep[written++]=c;
     }
    }
    if(written===count)continue;
    const masked=new T.BufferGeometry();
    for(const [key,attr] of Object.entries(original.attributes))masked.setAttribute(key,attr);
    masked.setIndex(new T.BufferAttribute(keep.slice(0,written),1));
    changes.push({mesh,original,masked});
   }
  }
 }catch(error){
  apply.dispose();
  throw error;
 }
 return apply;
}
