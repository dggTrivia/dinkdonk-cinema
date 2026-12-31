import {winterDetails} from './three-winter.js';
import {cataclysm} from './three-cataclysm.js';
import {lobbyLights,driftMaterial} from './three-lights.js';
import {flightRig} from './three-flight.js';
import {materialLibrary,retryAsset} from './three-materials.js';
import {snowfall,snowLattice} from './three-snow.js';
import {roomPass} from './three-post.js';
import {vehicles} from './three-traffic.js';
import {roomCut,wideFile,along} from './three-cut.js';
import {addProp,subway} from './three-props.js';
// Christmas lobby. Coordinates are glTF (u, height, v), in Blender units.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const V=T.Vector3, clamp=T.MathUtils.clamp;
const W=1920,H=1080;
export function floor(x,y,stand=0,out=new V()){
  const a=(x-900)/120,b=(y+stand-350)/60;
  return out.set(b+a,stand/Math.sqrt(5400),b-a);
}


// Sample the exported footprints once, preserving gaps at the stop and
// doors. The plow leaves high fractured banks and much lower, dragged
// strips between wheel paths. Both share the street's lighting.
function driftGeometry(piles,road,flecks=[]){
  const step=40,positions=[],occlusion=[],indices=[];
  function hash(x,z){
    let h=Math.imul(x,374761393)+Math.imul(z,668265263);
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/2147483648-1;
  }
  // Linear interpolation leaves creases along the chopped faces.
  function noise(x,z){
    const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;
    return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j))+
      v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1));
  }
  // Rounded Voronoi blocks with recessed seams. Give each block its own
  // level so only a few large fragments break the silhouette.
  function block(x,z){
    let first=Infinity,second=Infinity,level=0;
    for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++){
      for(let j=Math.floor(z)-1;j<=Math.floor(z)+1;j++){
        const dx=x-i-.5-.37*hash(i,j),dz=z-j-.5-.37*hash(j+17,i);
        const d=dx*dx+dz*dz;
        if(d<first){
          second=first;first=d;level=hash(i+43,j-21);
        }else second=Math.min(second,d);
      }
    }
    const edge=T.MathUtils.smoothstep(second-first,0,.24);
    return edge*(.7+.55*level)-.48-.2*first;
  }
  for(const z0 of road?[10.65,11.55,12.4]:[9.86,13.08]){
    const span=road ? .74 : 1.13;
    const row=piles.filter(b=>b.c.z>z0&&b.c.z<z0+span);
    if(!row.length)continue;
    const x0=Math.floor(Math.min(...row.map(b=>b.c.x)))-1;
    const width=(Math.ceil(Math.max(...row.map(b=>b.c.x)))+1-x0)*step+1;
    const depth=Math.ceil(span*step);
    const heights=new Float32Array(width*(depth+1)).fill(-.032);
    const chips=new Float32Array(heights.length).fill(-.032);
    for(const {c,r} of row){
      const chip=!road&&r.y<.115;
      const spread=road?noise(2.7*c.x,c.z*4):0;
      const u=(c.x-x0)*step,v=(c.z-z0+.048*noise(c.x*2.1,c.z))*step;
      const a=r.x*step*(road?1.46+.69*spread:1.13);
      const b=r.z*step*(road?1.05+.51*spread:chip?1.6:1.14);
      for(let j=Math.max(0,Math.floor(v-1.4*b));j<=Math.min(depth,v+1.4*b);j++){
        for(let i=Math.max(0,Math.floor(u-1.4*a));i<=Math.min(width-1,u+1.4*a);i++){
          const dx=Math.abs((i-u)/a),dz=Math.abs((j-v)/b),k=j*width+i;
          if(chip){
            // Roll small fragments into the curb. Never run the bank
            // displacement over a chip only two samples across.
            const dome=Math.max(0,1-.64*(dx*dx+dz*dz));
            const peak=Math.min(.061,.012+.49*r.y);
            chips[k]=Math.max(chips[k],(peak+.018)*dome*dome-.018);
            continue;
          }
          const s=1-Math.sqrt(dx*dx+dz*dz);
          const h=c.y+r.y*(road ? .55 : 1.16)*Math.min(.9,1.63*s);
          heights[k]=Math.max(h,heights[k]);
        }
      }
    }
    // Long tilted slabs where the blade packed a solid section. Keep
    // them on existing snow, well clear of boarding and doorway gaps.
    // Each entry gives center, half length, crest height and tilt.
    const slabs=z0<12
      ? [[-3.46,.86,.35,.055],[-.96,.47,.29,-.034],[4.28,.78,.37,-.057],
         [6.63,.37,.31,.043],[11.52,1.03,.34,.062],[15.94,.52,.33,-.04]]
      : [[-4.5,.83,.31,-.043],[.21,.69,.36,.065],[3.14,.42,.29,-.027],
         [5.06,1.07,.37,-.061],[8.95,.58,.33,.041],[13.2,.92,.35,-.056]];
    const offset=positions.length/3;
    for(let j=0;j<=depth;j++)for(let i=0;i<width;i++){
      const k=j*width+i,base=heights[k];
      if(base<=-.032){heights[k]=chips[k];continue;}
      const x=x0+i/step,z=z0+j/step;
      if(road){
        const rut=noise(x*6,z*23);
        const patch=noise(3.2*x,8*z);
        // Lift the slush above the asphalt without spreading into the ruts.
        const h=base+.024*rut+.039*patch+.011*hash(i,j)-.018;
        heights[k]=h+.014*T.MathUtils.smoothstep(h,.01332,.041);
      }else{
        const slab=block(2.46*x+z*.8,3.8*z-.45*x);
        const cut=block(6.7*x-2.2*z,8.4*z+2.7*x);
        const broken=noise(1.34*x+z0,z0);
        let h=base*(.68+.37*broken)+.107*slab+.046*cut+.012*hash(i,j);
        const cross=z-z0-.55;
        for(const [center,half,crest,tilt] of slabs){
          const u=(x-center+.34*cross)/half;
          if(Math.abs(u)>1.15)continue;
          // Sheared ends, a broad top and small fractures along the lip.
          const side=Math.abs(cross+.038*u)*3.65;
          const edge=Math.max(Math.abs(u),side)+.084*cut;
          const face=1-T.MathUtils.smoothstep(edge,.63,1.09);
          const fill=face*T.MathUtils.smoothstep(base,.005,.115);
          const top=crest+tilt*u-.095*cross+.031*cut+.018*slab;
          h+=fill*(top-h);
        }
        heights[k]=Math.max(chips[k],Math.min(.38,h));
      }
    }
    // Soften the top and the edges of each small chip in both axes.
    if(!road){
      const raw=heights.slice();
      for(let j=1;j<depth;j++)for(let i=1;i<width-1;i++){
        const k=j*width+i;
        const sides=raw[k-1]+raw[k+1]+raw[k-width]+raw[k+width];
        const corners=raw[k-width-1]+raw[k-width+1]+raw[k+width-1]+raw[k+width+1];
        heights[k]=.4*raw[k]+.11*sides+.04*corners;
      }
    }
    // Normalize the road grime against the local crest. The same lower
    // third stays dark on both broken fragments and the tallest slabs.
    const crest=new Float32Array(width).fill(.115);
    if(!road)for(let k=0;k<heights.length;k++){
      const i=k%width;
      crest[i]=Math.max(crest[i],heights[k]);
    }
    for(let j=0;j<=depth;j++)for(let i=0;i<width;i++){
      const k=j*width+i,h=heights[k];
      const x=x0+(i+.29*hash(i,j))/step,z=z0+(j+.29*hash(j,i+31))/step;
      positions.push(x,h,z);
      // Nearby higher lobes shelter the valleys from the sky.
      const ridge=d=>Math.max(0,(heights[k-d]+heights[k+d])*.5-h);
      const shade=i>3&&i<width-4&&j>3&&j<depth-3?ridge(4)+ridge(4*width):0;
      const peak=i>2&&i<width-3?Math.max(crest[i],.86*crest[i-3],.86*crest[i+3]):crest[i];
      occlusion.push(1-Math.min(.68,6.7*shade),road?-1:h/peak);
      if(!i||!j||Math.max(h,heights[k-1],heights[k-width],heights[k-width-1])<0)continue;
      const a=offset+k,b=a-width;
      indices.push(b-1,a-1,b,b,a-1,a);
    }
  }
  // Replace the export's six-sided scatter with irregular, low remnants
  // in the gaps. Leave four clean wheel paths at the traffic axle offsets.
  // Keep the old ten-vertex scatter seed as each fleck gains a shoulder.
  let seed=positions.length/3;
  for(const {c,r} of flecks){
    const x=c.x,z=c.z;
    const lane=Math.min(Math.abs(z-11),Math.abs(z-12.75));
    const a=r.x*(.72+.35*hash(x*791,z*143)),b=r.z*.93;
    if(Math.abs(lane-.32)<.16+b||hash(x*197,z*501)>-.34)continue;
    const start=positions.length/3;
    const rise=.007+1.25*r.y;
    positions.push(x,.01332+rise,z);occlusion.push(.96,-2);
    for(let i=0;i<9;i++){
      const angle=(i+.23*hash(seed,i))*2*Math.PI/9;
      const reach=.93+.32*hash(i,seed);
      const dx=a*reach*Math.cos(angle),dz=b*reach*Math.sin(angle);
      const shoulder=.01332+rise*(.68+.12*hash(seed+1,i));
      // Spread the last few millimeters of melt around the dry shoulder.
      positions.push(x+.66*dx,shoulder,z+.66*dz,x+1.16*dx,.012,z+1.16*dz);
      occlusion.push(.9,-2,.59,-2);
      const u=start+1+2*i,v=start+1+2*((i+1)%9);
      indices.push(start,v,u,u,v,v+1,u,v+1,u+1);
    }
    seed+=10;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('shelter',new T.Float32BufferAttribute(occlusion,2));
  geo.setAttribute('loose',new T.Float32BufferAttribute(new Float32Array(positions.length/3),1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// The export split each snow ellipsoid across lightmap charts and up to
// four materials. Weld only for identification. Never join the UVs or
// alter the original walk surface used for actor and traffic placement.
function roundSnow(root,lights){
  const points=new Map(),parts=[];
  function find(v){
    if(v.parent!==v)v.parent=find(v.parent);
    return v.parent;
  }
  root.traverse(o=>{
    if(!o.isMesh||!/^doors-(?:[5678]|21)-solid$/.test(o.material.name))return;
    if(!o.userData.walkable&&o.parent.name!=='Static')return;
    const g=o.geometry,idx=g.index?.array,p=g.attributes.position;
    if(!idx)return;
    const refs=[];
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),z=p.getZ(i);
      if(z<9.86||z>14.1||y<-.41||y>.41)continue;
      const x=p.getX(i);
      if(x<-12||x>23)continue;
      // Pack the bounded street coordinates, allowing a tenth of a
      // millimeter for copies on opposite sides of a chart seam.
      const key=(Math.round(x*1e4)*1e4+Math.round(y*1e4))*5e4+Math.round(z*1e4);
      let v=points.get(key);
      if(!v){v={x,y,z};v.parent=v;points.set(key,v);}
      refs[i]=v;
    }
    if(!refs.length)return;
    for(let i=0;i<idx.length;i+=3){
      const a=refs[idx[i]],b=refs[idx[i+1]],c=refs[idx[i+2]];
      if(a&&b&&c){find(b).parent=find(a);find(c).parent=find(a);}
    }
    parts.push({g,idx,refs});
  });
  const groups=[];
  for(const v of points.values()){
    const top=find(v);
    if(!top.box){top.box=new T.Box3();groups.push(top);}
    top.box.expandByPoint(v);
  }
  const shapes=[],banks=[],flecks=[];
  for(const group of groups){
    const box=group.box,c=box.getCenter(new V()),r=box.getSize(new V()).multiplyScalar(.5);
    if(c.z>10.62&&c.z<13.51&&Math.abs(box.min.y-.013)<.00001&&box.max.y<.026&&r.y>0&&r.x<.12&&r.z<.06){
      group.snow=true;
      flecks.push({c,r});
      continue;
    }
    // Snow rings share a bed at .012 and an elliptical footprint. Exclude
    // curbstones, poles, fence feet and the flat scatter on the road.
    if(Math.abs(c.y-.012)>.0001||r.y<.02||r.x<=0||Math.abs(r.z/r.x-.5847)>.002)continue;
    group.snow=true;
    if(c.z<10.82||c.z>13.2)banks.push({c,r});
    else shapes.push({c,r});
  }
  if(!shapes.length||!banks.length)return;
  for(const {g,idx,refs} of parts){
    const keep=idx.slice();
    let n=0;
    for(let i=0;i<idx.length;i+=3){
      const a=refs[idx[i]];
      if(a&&find(a).snow&&refs[idx[i+1]]&&refs[idx[i+2]])continue;
      keep[n++]=idx[i];keep[n++]=idx[i+1];keep[n++]=idx[i+2];
    }
    if(n<idx.length)g.setIndex(new T.BufferAttribute(keep.subarray(0,n),1));
  }
  const mat=driftMaterial(lights);
  const drifts=new T.Mesh(driftGeometry(banks,false),mat);
  drifts.name='CurbBanks';
  const snow=new T.Mesh(driftGeometry(shapes,true,flecks),mat);
  snow.name='StreetDrifts';
  root.add(snow,drifts);
}

// Rasterize walkable top faces once in glTF coordinates. Keep the highest
// sample at each cell, omitting signs, chair seats and vehicle bodies.
function heightField(root){
  const step=32,width=32*step,heights=new Float32Array(width*width);
  const a=new V(),b=new V(),c=new V();
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!o.isMesh||!o.userData.walkable)return;
    const g=o.geometry,p=g.attributes.position,idx=g.index;
    const read=(out,i)=>out.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);
    for(let i=0;i<(idx?.count??p.count);i+=3){
      read(a,i);read(b,i+1);read(c,i+2);
      if(Math.min(a.y,b.y,c.y)<-.15||Math.max(a.y,b.y,c.y)>.48)continue;
      b.sub(a);c.sub(a);
      const det=b.x*c.z-b.z*c.x;
      if(Math.abs(det)<1e-8||Math.hypot(b.y*c.z-b.z*c.y,b.x*c.y-b.y*c.x)>1.4*Math.abs(det))continue;
      const lo=(x,e,f)=>Math.max(0,Math.ceil((x+8+Math.min(0,e,f))*step));
      const hi=(x,e,f)=>Math.min(width-1,Math.floor((x+8+Math.max(0,e,f))*step));
      const x0=lo(a.x,b.x,c.x),x1=hi(a.x,b.x,c.x),z1=hi(a.z,b.z,c.z);
      for(let z=lo(a.z,b.z,c.z);z<=z1;z++)for(let x=x0;x<=x1;x++){
        const dx=x/step-8-a.x,dz=z/step-8-a.z;
        const u=(dx*c.z-dz*c.x)/det,v=(dz*b.x-dx*b.z)/det;
        if(u>=0&&v>=0&&u+v<=1){
          const j=z*width+x;
          heights[j]=Math.max(heights[j],a.y+b.y*u+c.y*v);
        }
      }
    }
  });
  return (x,z)=>{
    const u=(x+8)*step,v=(z+8)*step;
    if(u<0||v<0||u>=width-1||v>=width-1)return 0;
    const j=Math.floor(v)*width+Math.floor(u),lerp=T.MathUtils.lerp;
    const row=i=>lerp(heights[i],heights[i+1],u%1);
    return lerp(row(j),row(j+width),v%1);
  };
}

// The linked roof drifts have a third UV set for print, unused by their
// powder shader. Its chart seams split otherwise identical vertices. Share
// those vertices across triangles, keeping the order and both lit UVs exact.
function indexPowder(root){
  const seen=new Set();
  root.traverse(o=>{
    const g=o.geometry,m=o.material;
    if(!o.isMesh||m.name!=='doors-25-ridge'||!m.isShaderMaterial||
       !m.defines.FINISH_ridge||m.defines.PRINTED||!g.index||seen.has(g))return;
    seen.add(g);
    const {position:p,uv:a,uv1:b}=g.attributes;
    if(!a||!b||Object.keys(g.attributes).some(k=>!['position','uv','uv1','uv2'].includes(k)))return;
    const table=new Uint32Array(2**Math.ceil(Math.log2(p.count*2)));
    const mask=table.length-1,remap=new Uint32Array(p.count);
    let count=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      // Hash only selects the bucket. Never weld by proximity.
      let h=(Math.imul(x*1e5,130321)^Math.imul(y*1e5,57451)^Math.imul(z*1e5,153733))&mask;
      while(table[h]){
        const j=table[h]-1;
        if(x===p.getX(j)&&y===p.getY(j)&&z===p.getZ(j)&&
           a.getX(i)===a.getX(j)&&a.getY(i)===a.getY(j)&&
           b.getX(i)===b.getX(j)&&b.getY(i)===b.getY(j))break;
        h=(h+1)&mask;
      }
      if(!table[h]){table[h]=i+1;remap[i]=count++;}
      else remap[i]=remap[table[h]-1];
    }
    const pos=new Float32Array(count*3),uv=new Float32Array(count*2),light=new Float32Array(count*2);
    for(let i=0;i<p.count;i++){
      const j=remap[i];
      pos[3*j]=p.getX(i);pos[3*j+1]=p.getY(i);pos[3*j+2]=p.getZ(i);
      uv[2*j]=a.getX(i);uv[2*j+1]=a.getY(i);
      light[2*j]=b.getX(i);light[2*j+1]=b.getY(i);
    }
    const ids=g.index.array.map(i=>remap[i]);
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setAttribute('uv1',new T.BufferAttribute(light,2));
    g.deleteAttribute('uv2');
    g.setIndex(new T.BufferAttribute(ids,1));
  });
}

function rig(camera,cal,canvas,free){
  const basis=new T.Matrix4().fromArray(cal.gltfWorld);
  const back=new V().setFromMatrixColumn(basis,2).normalize();
  const distance=cal.gltfWorld[13]/back.y;
  const target=floor(960,540);
  const position=target.clone().addScaledVector(back,distance);
  const height=cal.scale*H/W;
  const spherical=new T.Spherical(),offset=new V();
  let shot={position,target,height,perspective:0},flight=null,manual=free;
  const snapshot=()=>({...shot,position:shot.position.clone(),target:shot.target.clone()});
  const axis=v=>Array.isArray(v)?new V(...v):v.clone();
  function flyTo(pose,ms=900){
    const from=snapshot(),to=snapshot();
    if(pose.position)to.position.copy(axis(pose.position));
    if(pose.target)to.target.copy(axis(pose.target));
    if(pose.perspective!=null)to.perspective=clamp(+pose.perspective,0,1);
    const d=to.position.distanceTo(to.target);
    if(d<.01)throw Error('camera and target coincide');
    to.height=pose.fov?2*d*Math.tan(pose.fov*Math.PI/360):(pose.height??from.height);
    if(!(to.height>0))throw Error('invalid camera height');
    manual=true;
    flight={from,to,ms,start:performance.now()};
  }
  function orbit(yaw,pitch){
    flight=null;manual=true;
    spherical.setFromVector3(offset.subVectors(shot.position,shot.target));
    spherical.theta+=yaw;
    spherical.phi=clamp(spherical.phi+pitch,.025,Math.PI-.025);
    shot.position.setFromSpherical(spherical).add(shot.target);
  }
  function pan(x,y){
    flight=null;manual=true;
    offset.set(x,-y,0).applyQuaternion(camera.quaternion).multiplyScalar(shot.height/H);
    shot.position.add(offset);shot.target.add(offset);
  }
  function zoom(factor){
    flight=null;manual=true;
    shot.height=clamp(shot.height/factor,.15,65);
  }
  const keys=new Set(),velocity=new V(),wish=new V(),look=new V();
  let wheel=0,last=0;
  function reset(){
    if(manual)parked=snapshot();
    manual=false;flight=null;keys.clear();wheel=0;velocity.setScalar(0);
  }
  let parked=null;
  function takeControl(){
    if(!manual&&parked){
      shot=parked;
      parked=null;
    }
    flight=null;manual=true;
  }
  function drive(t){
    const dt=clamp((t-last)/1000,0,.1);
    last=t;
    if(flight||!manual)return;
    const axis=(a,b)=>Number(keys.has(a)||keys.has(b));
    const forward=axis('KeyW','ArrowUp')-axis('KeyS','ArrowDown');
    const strafe=axis('KeyD','ArrowRight')-axis('KeyA','ArrowLeft');
    const vertical=axis('KeyE')-axis('KeyQ');
    const speed=axis('ShiftLeft','ShiftRight')?8:2.4;
    wish.set(strafe,0,-forward).applyQuaternion(camera.quaternion);
    wish.y+=vertical;
    const k=1-Math.exp(-11*dt);
    velocity.lerp(wish.normalize().multiplyScalar(speed),k);
    offset.copy(velocity).multiplyScalar(dt).addScaledVector(look.subVectors(shot.target,shot.position).normalize(),wheel*k);
    wheel*=1-k;
    shot.position.add(offset);shot.target.add(offset);
  }
  if(free){
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches?.('input,textarea,[contenteditable=true]'))return;
      if(e.code==='Home'||e.code==='Escape'){e.preventDefault();reset();return;}
      if(!/^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code))return;
      e.preventDefault();keys.add(e.code);
      if(!e.code.startsWith('Shift'))takeControl();
    });
    window.addEventListener('keyup',e=>keys.delete(e.code));
    window.addEventListener('blur',()=>{keys.clear();wheel=0;velocity.setScalar(0);});
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('pointerdown',e=>canvas.setPointerCapture(e.pointerId));
    canvas.addEventListener('pointermove',e=>{
      if(!canvas.hasPointerCapture(e.pointerId)||!e.buttons)return;
      takeControl();
      const s=H/canvas.getBoundingClientRect().height;
      const yaw=-e.movementX*.004*s,pitch=e.movementY*.004*s;
      if(e.buttons&4)pan(-e.movementX*s,-e.movementY*s);
      else if(e.buttons&2||e.shiftKey)orbit(yaw,-pitch);
      else{
        manual=true;flight=null;
        spherical.setFromVector3(offset.subVectors(shot.target,shot.position));
        spherical.theta+=yaw;
        spherical.phi=clamp(spherical.phi+pitch,.025,Math.PI-.025);
        shot.target.setFromSpherical(spherical).add(shot.position);
      }
    });
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();takeControl();
      wheel-=clamp(e.deltaY*(e.deltaMode?16:1)*.006,-3,3)*(e.shiftKey?3:1);
    },{passive:false});
    flyTo({position:[11.4,1.52,10.6],target:[7.4,1,4.2],perspective:1,fov:62},0);
  }
  const viewProjection=new T.Matrix4();
  function update(cam,t){
    if(free)drive(t);
    if(!manual){
      floor(cam.x,cam.y,0,shot.target);
      // Look down the stall aisle on the directed follow. Leave orbit and flights alone.
      shot.height=height/cam.z;
      shot.position.copy(back);
      shot.position.y += (cam.stallLift || 0) * .92;
      // City view (queue 109): a wide orthographic view reaches ground in front of the camera's usual spot, so the
      // camera backs off along its own axis (same framing) to keep the near streets in front of the near plane.
      shot.position.setLength(Math.max(distance,.9*shot.height+12)).add(shot.target);
      shot.perspective=0;
    }else if(flight){
      const {from,to,ms,start}=flight;
      const u=ms>0?clamp((t-start)/ms,0,1):1,k=u*u*(3-2*u);
      shot.target.lerpVectors(from.target,to.target,k);
      shot.position.lerpVectors(from.position,to.position,k);
      for(const key of ['height','perspective'])shot[key]=T.MathUtils.lerp(from[key],to[key],k);
      if(u===1)flight=null;
    }
    const {position,target,height:h,perspective:p}=shot;
    if(p<.01)camera.far=Math.max(cal.far,position.distanceTo(target)+.9*h+60);   // City view: reach the far blocks
    camera.position.copy(position);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    // Clip w = 1-p + p*distance/focus. The target plane keeps its exact
    // framing through a lens blend. Remap near and far to -w and +w.
    const n=camera.near,f=camera.far,a=1-p,b=p/Math.max(.01,position.distanceTo(target));
    const z=(2*a+b*(n+f))/(f-n);
    camera.projectionMatrix.set(2*H/(W*h),0,0,0, 0,2/h,0,0, 0,0,-z,-a-n*(b+z), 0,0,-b,a);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    canvas.parentElement.classList.toggle('detached-camera',manual);
  }
  return {update,viewProjection,flyTo,orbit,pan,zoom,snapshot,get zoomScale(){return height/shot.height;},
    resume:reset,get perspective(){return shot.perspective;},get manual(){return manual;},get moving(){return !!flight;}};
}

// The P1 export grouped the tufting, stitching and hardware by material,
// separate from the six swinging cores. Split only those index lists. Keep
// the common vertex buffers (including any UVs) and leave wall trim fixed.
function doorDetails(root,doors){
  const fixed=root.getObjectByName('Static');
  if(!fixed)return;
  const leaves=new Map();
  for(const d of doors){
    const pair=['L','R'].map(s=>root.getObjectByName('Screen'+d.screen+s));
    leaves.set(d,pair);
    for(const leaf of pair)if(leaf){
      // Christmas bows at the two jambs stay on the wall.
      for(const o of [...leaf.children]){
        if(['Christmas | balsam shadow','30 | claret velvet'].includes(o.material?.name))fixed.attach(o);
      }
    }
  }
  for(const mesh of [...fixed.children]){
    if(!mesh.isMesh||!/(oxblood leather upholstery|burgundy upholstery stitching|worn theatre brass plates|Pass6 rubbed metal)/i.test(mesh.material.name))continue;
    const g=mesh.geometry,points=g.attributes.position,index=g.index;
    const groups=new Map();
    for(let i=0;i<(index?.count??points.count);i+=3){
      const ids=[i,i+1,i+2].map(j=>index?index.getX(j):j);
      const x=ids.reduce((sum,id)=>sum+points.getX(id),0)/3;
      const door=doors.find(d=>Math.abs(x-d.at)<.46);
      const leaf=door&&ids.every(id=>points.getZ(id)>-.02&&points.getZ(id)<.13&&
        points.getY(id)>.02&&points.getY(id)<1.48&&Math.abs(points.getX(id)-door.at)<.47)
        ?leaves.get(door)[x<door.at?0:1]:null;
      if(!groups.has(leaf))groups.set(leaf,[]);
      groups.get(leaf).push(...ids);
    }
    if(groups.size===1&&groups.has(null))continue;
    for(const [parent,ids] of groups){
      const geometry=new T.BufferGeometry();
      for(const [name,data] of Object.entries(g.attributes))geometry.setAttribute(name,data);
      geometry.setIndex(ids);
      const part=new T.Mesh(geometry,mesh.material);
      part.name=mesh.name;
      fixed.add(part);
      if(parent)parent.attach(part);
    }
    fixed.remove(mesh);
  }
}

// Door sheets still own the simulation clocks (including hold and reversal).
// Move the named leaves in the GLB instead of painting a second set of doors.
function doorRig(root,art,shots){
  const drives=[];
  if(!root.userData.baked)doorDetails(root,art.door_anims||[]);
  function hinge(spec,name,x,z,direction){
    const leaf=root.getObjectByName(name)||root.getObjectByName(name.replace(/^Screen/,'Door'));
    if(!leaf)return;
    // The exported leather buttons and marker strokes are in static
    // batches. Attach their triangles while both parents are at rest.
    if(spec.screen){
      const center=spec.at-.235*direction;
      root.getObjectByName('HouseLights')?.traverse(o=>{
        if(o.isMesh&&o.material.name==='doors-18-leather')
          splitDetail(o,leaf,'Tufts',(u,h,v)=>Math.abs(u-center)<.226&&h>.22&&h<1.44&&v>.03&&v<.055);
      });
    }else if(name==='Stall2'||name==='Stall3'){
      const second=name==='Stall2';
      root.getObjectByName('Static')?.traverse(o=>{
        if(o.isMesh&&o.material.name==='doors-23-solid')
          splitDetail(o,leaf,'Marker',(u,h,v)=>u>1.1062&&u<1.1169&&
            (second?v>5.02&&v<5.81&&h>.57&&h<1.:v>6.48&&v<6.79&&h>.46&&h<.62));
      });
    }
    const pivot=new T.Group();
    pivot.name=name+'Hinge';
    pivot.position.set(x,0,z);
    root.add(pivot);
    pivot.attach(leaf);
    // Each DoorTrim contains a moving wreath above y=.835 and a fixed
    // jamb tie below .79. Keep the garland across the lintel stationary.
    const trim=spec.screen&&root.getObjectByName(name.replace(/^Screen/,'DoorTrim'));
    if(trim)trim.traverse(o=>{
      if(o.isMesh)splitDetail(o,leaf,'Wreath',(x,h)=>h>.81);
    });
    drives.push({spec,pivot,direction});
  }
  for(const d of art.door_anims||[]){
    if(!d.screen)continue;
    const [l,r]=d.opening_world;
    hinge(d,'Screen'+d.screen+'L',l[0]+.09,l[1],1);
    hinge(d,'Screen'+d.screen+'R',r[0]-.09,r[1],-1);
  }
  const wc=art.restroom?.door_anim;
  if(wc)hinge(wc,'WC',wc.opening_world[0][0]+.04,wc.opening_world[0][1],-1);
  for(const [i,stall] of (art.restroom?.stalls||[]).entries()){
    const d=stall.door_anim;
    if(d)hinge(d,'Stall'+(i+1),d.opening_world[0][0],d.opening_world[0][1],-1);
  }
  const rotation=new T.Matrix4(),offset=new T.Matrix4();
  return approach=>{
    for(const {spec,pivot,direction} of drives){
      // The production doors swing toward the camera on jambs slightly
      // forward of their normal simulation hinges. Move the whole leaf.
      if(approach&&spec.screen===1){
        const x=direction>0?4.335:5.265;
        pivot.matrixAutoUpdate=false;
        pivot.matrix.makeTranslation(x,0,.078).multiply(rotation.makeRotationY(direction*approach[5]))
          .multiply(offset.makeTranslation(pivot.position.x-x,0,pivot.position.z-.078));
        pivot.matrixWorldNeedsUpdate=true;
        continue;
      }
      pivot.matrixAutoUpdate=true;
      const shot=shots.find(s=>s.spec===spec);
      const t=shot?shot.t*(spec.fps||18)/spec.frames:0;
      // Infinity Foyer owns the doorway independently of playDoor shots.
      // Its 16 poses hold both leaves open through frames 5 to 10.
      const f=spec.incidentFrame;
      const k=f==null?clamp(Math.min(t,1-t)/.35,0,1):clamp(Math.min(f,spec.frames-1-f)*3/(spec.frames-1),0,1);
      pivot.rotation.y=direction*1.43*k*k*(3-2*k);
    }
  };
}

// The baked mesh groups multiple objects by sheet. Extract triangles
// without copying the packed vertex attributes or changing their UVs.
// Both parents use the same local coordinates at rest.
function splitDetail(o,parent,name,inside){
  const g=o.geometry,idx=g.index,p=g.attributes.position;
  if(!idx)return;
  const selected=[];
  // Corners are shared by several triangles: ask once for each (1 inside, 2 outside).
  const known=new Uint8Array(p.count),corners=idx.array;
  const match=i=>(known[i]||(known[i]=inside(p.getX(i),p.getY(i),p.getZ(i))?1:2))===1;
  let n=0,fixed;
  for(let i=0;i<idx.count;i+=3){
    const a=corners[i],b=corners[i+1],c=corners[i+2];
    if(match(a)&&match(b)&&match(c)){
      fixed??=idx.array.slice();
      selected.push(a,b,c);
    }else{
      if(fixed){fixed[n]=a;fixed[n+1]=b;fixed[n+2]=c;}
      n+=3;
    }
  }
  if(!selected.length)return;
  g.setIndex(new T.BufferAttribute(fixed.subarray(0,n),1));
  if(!parent)return;
  const geo=new T.BufferGeometry();
  for(const [key,data] of Object.entries(g.attributes))geo.setAttribute(key,data);
  geo.setIndex(selected);
  geo.computeBoundingBox();geo.computeBoundingSphere();
  const part=new T.Mesh(geo,o.material);
  part.name=name;
  parent.add(part);
}

function canopyDetails(root,marquee){
  const fixed=root.getObjectByName('Static');
  if(!fixed||!marquee)return;
  // Include both storefront panes, their slender posts, the overhead
  // legend and the soffit trim. Never cut the floor or the ticket counter.
  // The ends of the red bow hang below the soffit, across the former
  // standee in projection. Clear them with the rest of the marquee.
  const inside=(x,h,v)=>(x>9.25&&x<9.70&&v>10.25&&v<10.36&&h>1.65&&h<1.9)||
    (x>=2.99&&x<=13.01&&v>=8.94&&v<=9.073&&h>=0&&h<=2.06)||
    (x>7.05&&x<11.99&&v>8.86&&v<10.45&&h>1.79&&h<3.45);
  fixed.traverse(o=>{
    if(o.isMesh&&o.visible)splitDetail(o,marquee,'CanopyDetail',inside);
  });
}

// The winter export retained three entire rain primitives without their
// support surfaces. Identify the individual draws by Blender bounds, not
// by the shared pane shader (also used by windows and the ticket counter).
function removeRunoff(root){
  const water=[
    [-21.602,-.081,-30.045,32.050,6.892,21.022], // edge drips and runnels
    [-36.582,-.081,-48.449,59.505,6.898,44.699], // surface beads
    [-20.115,-.004,-30.054,32.054,6.911,21.014] // splash crowns
  ];
  root.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    const bounds=[min.x,min.y,min.z,max.x,max.y,max.z];
    if(water.some(box=>box.every((v,i)=>Math.abs(v-bounds[i])<.003)))o.visible=false;
  });
}

export async function createThreeWorld({canvas,q,fail,art,shots,traffic,sirens,weather,prepare}){
  const stage=document.getElementById('stage');
  stage.insertBefore(canvas,document.getElementById('cam'));
  stage.classList.add('model-room');
  stage.classList.toggle('game-camera',q.get('view')==='free');
  const renderer=new T.WebGLRenderer({canvas,alpha:false,depth:true,antialias:q.get('model')==='p1'||q.get('aa')==='1',powerPreference:'high-performance'});
  renderer.debug.onShaderError=(gl,p,vs,fs)=>{
    const program=gl.getProgramInfoLog(p),vertex=gl.getShaderInfoLog(vs),fragment=gl.getShaderInfoLog(fs);
    console.error('[cinema-3d] Room shader failed\n'+JSON.stringify({program,vertex,fragment}));
    fail(program||vertex||fragment||'room shader');
  };
  let lost=false,timer;
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();lost=true;
    timer=setTimeout(()=>fail('room context did not recover'),3000);
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    clearTimeout(timer);
    // Rebuild the sprite atlas and all its raw GL resources too.
    location.reload();
  });

  const aud=q.get('room')==='aud',preview=!aud&&q.get('model')==='p1';
  const url=path=>new URL('roxy3d/three/'+path,document.baseURI);
  const lobbyDir=aud?'route':'p63';
  const lobbyUrl=url(preview?'lobby/lobby.glb':lobbyDir+'/lobby.glb'),audUrl=url('aud/aud.glb');
  const library=materialLibrary(renderer,aud?audUrl:lobbyUrl);
  const loader=new GLTFLoader().setKTX2Loader(library.ktx).setMeshoptDecoder(MeshoptDecoder);
  const [cal,model,hall,agx]=await Promise.all([
    fetch(url(preview?'lobby/camera.json':lobbyDir+'/lobby-camera.json')).then(r=>r.json()),
    retryAsset(()=>loader.loadAsync(lobbyUrl.href)),retryAsset(()=>loader.loadAsync(audUrl.href)),
    aud||preview?null:retryAsset(()=>new T.TextureLoader().loadAsync(url('p51/agx-base.png').href))
  ]);
  const scene=new T.Scene(),lobbyRoot=model.scene,audRoot=hall.scene;
  // Both rooms share world coordinates. Warm the hall independently of the optional flight.
  lobbyRoot.visible=!aud;audRoot.visible=aud;
  scene.add(lobbyRoot,audRoot);
  const fleet=aud?null:loader.loadAsync(url('vehicles125/vehicles-0187bc29efb7.glb').href).catch(error=>{
    console.warn('Optional traffic unavailable',error.message);
    return null;
  });
  const marquee=lobbyRoot.getObjectByName('Marquee');
  const cap=lobbyRoot.getObjectByName('CanopySnow');
  if(cap&&marquee)marquee.attach(cap);
  if(marquee){
    for(const name of ['CanopyDrift','WinterCanopy','SillLamps0','SillLamps1','CanopyLenses']){
      const piece=lobbyRoot.getObjectByName(name);
      if(piece)marquee.attach(piece);
    }
  }
  const housing=lobbyRoot.getObjectByName('PollScreen')||lobbyRoot.getObjectByName('Poll');
  // Clear the nutcracker along the isometric ray without moving the poll
  // in the fixed projection. The picture follows the actual face in space.
  if(housing)housing.position.add(new V(.19,.19*Math.sqrt(2/3),.19));
  lobbyRoot.traverse(o=>{
    if(/ \| (train |reindeer |rooftop Santa|street snowman|falling icicle )/.test(o.userData.source))o.visible=false;
  });
  removeRunoff(lobbyRoot);
  // The retired L30 BRIDGE OUT prop is still part of the static export.
  // Its feet overlap the separate walkable snow. Keep the snow and cable.
  if(!aud&&!preview&&q.get('bridge')!=='1'){
    lobbyRoot.getObjectByName('Static')?.traverse(o=>{
      if(o.isMesh&&/^doors-[678]-solid$/.test(o.material.name))
        splitDetail(o,null,null,(x,y,z)=>x>4.14&&x<5.6&&z>13.85&&z<14.21&&y>=0&&y<1.23);
    });
  }
  if(!aud&&!preview){
    lobbyRoot.getObjectByName('Static')?.traverse(o=>{
      if(!o.isMesh)return;
      // The MIDNIGHT board, artwork and foot sit above one intact carpet.
      if(/^doors-1[78]-solid$/.test(o.material.name))
        splitDetail(o,null,null,(x,y,z)=>x>7.14&&x<7.68&&z>8.41&&z<8.65&&y>=0&&y<1.26);
      // Thin vertical wires laid across the business sign, inside the frame.
      if(o.material.name==='doors-21-solid')
        splitDetail(o,null,null,(x,y,z)=>Math.abs(x+.898)<.0012&&y>3.63&&y<4.96&&z>3.62&&z<7.48);
    });
    canopyDetails(lobbyRoot,marquee);
  }
  const lights=!aud&&!preview?lobbyLights(lobbyRoot,q,art):null;
  if(lights){
    lights.uniforms.blizzard={value:0};
    lights.uniforms.stairwell={value:new T.Vector4(9,9,9,9)};
    lights.uniforms.snowLattice=snowLattice;
    const map=await retryAsset(()=>new T.TextureLoader().loadAsync(url('p72/practicals.png').href));
    map.flipY=false;
    lights.uniforms.practicals={value:map};
  }
  const fade=await library.bind(aud?hall:model,undefined,lights);
  // The sill bulbs hang on the marquee but their materials were never in its fade: with the front cleared for a
  // close-up or an event they stayed as a strand of black and bright dots on the carpet (QA round 83).
  if(marquee)for(const name of ['SillLamps0','SillLamps1','CanopyLenses'])lobbyRoot.getObjectByName(name)?.traverse(o=>{
    for(const m of [o.material].flat())if(m&&!fade.some(([f])=>f===m)){m.transparent=true;fade.push([m,m.opacity]);}
  });
  // The house-light mesh is merged for the whole room, the lamps of the glass front and under the canopy included:
  // with the front cleared (a close-up, an event) they stayed as a sagging strand of dark dots and two white posts
  // over the carpet (QA round 83). Split those triangles off at load; they clear with the canopy. They share the
  // room's materials, so its live light uniforms keep working.
  const canopyLights=[];
  const house=!aud&&marquee&&lobbyRoot.getObjectByName('HouseLights');
  if(house){
    lobbyRoot.updateMatrixWorld(true);
    const inFront=c=>c.z>8.95&&c.z<12.5&&c.x>2.5&&c.x<13.5&&c.y<3.6;
    const meshes=[];house.traverse(o=>{if(o.isMesh)meshes.push(o);});
    const lenses=lobbyRoot.getObjectByName('MiniatureLenses');
    if(lenses?.isMesh)meshes.push(lenses);
    for(const mesh of meshes){
      const src=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry;
      const pos=src.attributes.position,front=[],rest=[],c=new T.Vector3(),v=new T.Vector3();
      for(let t=0;t+2<pos.count;t+=3){
        c.set(0,0,0);
        for(let k=0;k<3;k++)c.add(v.fromBufferAttribute(pos,t+k));
        c.multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld);
        const moves=mesh===lenses
          ?c.z>10.31&&c.z<10.4&&c.x>7&&c.x<12&&c.y>1.65&&c.y<1.82:inFront(c);
        (moves?front:rest).push(t);
      }
      if(!front.length)continue;
      const pick=list=>{
        const g=new T.BufferGeometry();
        for(const [name,a] of Object.entries(src.attributes)){
          const n=a.itemSize,arr=new (a.array.constructor)(list.length*3*n);
          let j=0;
          for(const t of list)for(let k=0;k<3;k++)for(let e=0;e<n;e++)arr[j++]=a.getComponent(t+k,e);
          g.setAttribute(name,new T.BufferAttribute(arr,n,a.normalized));
        }
        return g;
      };
      const part=new T.Mesh(pick(front),mesh.material);
      part.name=mesh.name+'-front';
      part.position.copy(mesh.position);part.quaternion.copy(mesh.quaternion);part.scale.copy(mesh.scale);
      part.renderOrder=mesh.renderOrder;part.frustumCulled=mesh.frustumCulled;
      if(rest.length)mesh.geometry=pick(rest);else mesh.visible=false;
      mesh.parent.add(part);canopyLights.push(part);
    }
  }
  // One garland strand of the poster wall left of the glass front was built along the room camera's line of sight:
  // from the fixed camera it lies on the wall top, from anywhere else (the flight, a free camera) it hangs from the
  // restroom out over the street, up to 5 m high (owner, 18 Dec 2026: "it's on the default camera perspective and it
  // breaks when you move it around"). The room camera is orthographic, so sliding each piece of the strand along the
  // view direction keeps that view pixel-identical: put the strand's centre line on the wall top (y 2.3). It then runs
  // along the poster wall and on over the top rail of the glass front (both at z 9), as the room view shows it.
  if(!aud&&!preview){
    lobbyRoot.updateMatrixWorld(true);
    const view=new T.Vector3(-.6124,-.5,-.6124).normalize();
    const room=lobbyRoot.getObjectByName('RoomCamera');
    if(room?.isCamera)room.getWorldDirection(view);
    const stray=c=>c.x>3.86&&c.x<4.14&&c.z>8.45&&c.z<13.3&&c.y>1.75&&Math.abs(c.y-2-.85*(c.z-8.7))<.7;
    const meshes=[],seen=new Set(),c=new T.Vector3(),v=new T.Vector3();
    lobbyRoot.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh||seen.has(o.geometry))return;
      if(!['Glass','HouseLights'].includes(o.parent?.name)&&o.name!=='MiniatureLenses')return;
      seen.add(o.geometry);meshes.push(o);
    });
    // Centre line of the strand (y against z) from its triangles, then the slide that puts it on the wall top.
    const hits=[];let n=0,sz=0,sy=0,szz=0,szy=0;
    for(const o of meshes){
      const g=o.geometry,pos=g.attributes.position,idx=g.index,count=idx?idx.count:pos.count,at=k=>idx?idx.getX(k):k;
      const tris=[];
      for(let t=0;t+2<count;t+=3){
        c.set(0,0,0);
        for(let k=0;k<3;k++)c.add(v.fromBufferAttribute(pos,at(t+k)));
        c.multiplyScalar(1/3).applyMatrix4(o.matrixWorld);
        if(!stray(c))continue;
        tris.push(t);n++;sz+=c.z;sy+=c.y;szz+=c.z*c.z;szy+=c.z*c.y;
      }
      if(tris.length)hits.push([o,tris]);
    }
    if(n>50){
      const b=(n*szy-sz*sy)/(n*szz-sz*sz),a=(sy-b*sz)/n;
      const slide=z=>(2.3-(a+b*z))/view.y;
      for(const [o,tris] of hits){
        const g=o.geometry,pos=g.attributes.position,idx=g.index,at=k=>idx?idx.getX(k):k;
        const inv=o.matrixWorld.clone().invert(),moved=new Set();
        for(const t of tris){
          for(let k=0;k<3;k++){
            const i=at(t+k);
            if(moved.has(i))continue;
            moved.add(i);
            v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
            v.addScaledVector(view,slide(v.z)).applyMatrix4(inv);
            pos.setXYZ(i,v.x,v.y,v.z);
          }
        }
        pos.needsUpdate=true;
        g.computeBoundingSphere();g.computeBoundingBox();
      }
    }
  }
  lights?.mount(splitDetail);
  const winter=lights?await winterDetails(lobbyRoot,marquee,lights,url,fade,library.uniforms.treeFade):null;
  // The subway entrance (queue 128): steps go below the paving, people on them do too.
  const props=!preview&&q.get('props108')!=='0';
  const propTools={library,loader,url,lights};
  const entrance=props&&!aud?await addProp('subway',{root:lobbyRoot,...propTools})
    .catch(error=>{console.warn('[three-props] no subway entrance',error);return null;}):null;
  // (after the start: it is a small thing at the far end of the corridor)
  let trolley=null;
  if(props&&!aud&&q.get('cart')!=='0')setTimeout(()=>addProp('cart',{root:lobbyRoot,...propTools,lobby:true}).then(async g=>{
    g.visible=false;
    const parts=[];g.traverse(o=>{if(o.isMesh)parts.push(o);});
    await prime(parts).catch(()=>{});   // uploaded and compiled before it is first drawn
    trolley=g;
  })
    .catch(error=>console.warn('[three-props] no lobby cart',error)),4000);
  const paving=aud?()=>0:heightField(lobbyRoot);
  const groundHeight=entrance?(x,z)=>subway.height(x,z)??paving(x,z):paving;
  if(lights)roundSnow(lobbyRoot,lights);
  if(lights)indexPowder(lobbyRoot);
  const vehiclesModel=await fleet;
  const driveTraffic=vehiclesModel?vehicles(lobbyRoot,vehiclesModel.scene,traffic,sirens,groundHeight,lights):null;
  const snow=aud?null:snowfall(weather,lobbyRoot,lights);
  snow?.weave(renderer);
  const stepDoors=aud?null:doorRig(lobbyRoot,art,shots);
  if(preview){
    const key=new T.DirectionalLight(0xffe6d6,2.1);
    key.position.set(6,12,4);
    scene.add(new T.HemisphereLight(0xfff4ff,0xa6a6d8,1.3),key);
  }else if(!aud){
    // The linked interior has no hemisphere term. Only the separate
    // vehicle materials on the street use this sky light.
    scene.add(new T.HemisphereLight(0xfff4ff,0xa6a6d8,1.6));
  }
  const camera=aud?audRoot.getObjectByName('RoomCamera'):new T.OrthographicCamera(-1,1,1,-1,.035,cal.far);
  const controls=aud?null:rig(camera,cal,canvas,q.get('view')==='free');
  if(aud){
    camera.clearViewOffset();
    camera.updateWorldMatrix(true,false);
    stage.classList.add('aud-view');
  }else controls.update({x:960,y:540,z:1},0);
  const {uniforms}=library;
  function setLights(down){uniforms.down.value=clamp(down,0,1);}
  setLights((q.get('state')||q.get('lights'))==='down'?1:0);
  renderer.setSize(W,H,false);
  const pass=preview?()=>renderer.render(scene,camera):roomPass(renderer,agx,lights);
  const compileEvent=stage=>pass.compileEvent?.(stage,camera,scene)??renderer.compileAsync(stage,camera,scene);
  if(preview)renderer.setClearColor(0x16132a);
  // The lobby draws into HDR. Warming the screen variants instead makes
  // the first HDR draw link the same materials again, one at a time.
  if(!aud)prepare?.(lights);
  const quake=lights&&q.get('cataclysm')!=='0'?cataclysm({lobbyRoot,lights,warm:async(root,swaps=[],live=[])=>{   // compiled and uploaded piece by piece while the room is on screen
      if(!pass.warm)return;
      await pass.warm(scene,camera,root);
      // what is drawn over the resting auditorium goes straight to the screen: another program each (three-post.js, lively)
      for(const o of live){const was=renderer.getRenderTarget();renderer.setRenderTarget(null);const done=renderer.compileAsync(o,camera,scene);renderer.setRenderTarget(was);await done;}
      const parts=[];root.traverse(o=>{if(o.isMesh)parts.push(o);});
      await prime([...parts,...swaps],30000);
    },
    hall:()=>flight?.hallReady&&audRoot.getObjectByName('audRoot')||null,renderer}):null;
  const park=!aud&&q.get('carwarm')!=='0'?driveTraffic?.showcase?.():null;   // ?carwarm=0 = off
  if(!aud&&pass.warm)await pass.warm(scene,camera,lobbyRoot);
  else await renderer.compileAsync(scene,camera);
  pass(scene,camera,aud,uniforms.down.value);
  park?.();
  const gl=renderer.getContext();
  if(gl.getError()!==gl.NO_ERROR)throw Error('room warm-up failed');
  // Joined rooms (20 Dec 2026): the flight shows the hall from the lobby's doorway on, so it must not upload the hall's
  // buffers on screen. prime() draws each given mesh once into a 1x1 target, one mesh per frame, while it is hidden.
  // An item is a mesh or [mesh, geometry] (a geometry it swaps to later). With a batch size small ones share a page frame.
  const tiny=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});
  // three.js compiles a program per light setup. Drawn on its own a part has no sky light, so it linked a second
  // program nothing else uses (20 of them right after the reveal). Give it the scene's light count for the draw.
  const sky=new T.HemisphereLight(0,0,0);
  async function prime(items,batch=0){
    let sent=0;
    for(const item of items){
      if(lost)return;
      const [o,geometry]=Array.isArray(item)?item:[item,null];
      // A part nobody compiled yet would link inside the draw. Let the driver do it in parallel first.
      if(pass.warm&&[o.material].flat().some(m=>m&&!renderer.properties.get(m).currentProgram)){
        await pass.warm(scene,camera,o);
        if(lost)return;
      }
      const was=[o.visible,o.frustumCulled,o.geometry],mask=o.layers.mask,target=renderer.getRenderTarget();
      o.visible=true;o.frustumCulled=false;o.layers.enable(0);
      if(geometry)o.geometry=geometry;
      o.add(sky);
      try{renderer.setRenderTarget(tiny);renderer.render(o,camera);}
      finally{o.remove(sky);renderer.setRenderTarget(target);[o.visible,o.frustumCulled,o.geometry]=was;o.layers.mask=mask;}
      sent+=(geometry||o.geometry).index?.count||Infinity;
      if(sent<batch)continue;
      sent=0;
      await new Promise(r=>requestAnimationFrame(r));
    }
  }
  // Use the hall's tiny target for City too. Spread hidden instance
  // bounds and buffer uploads over idle slices after the card is gone.
  async function warm(scene,camera,root,pause){
    await pass.warm(scene,camera,root);
    if(root.visible)return;
    if(pause&&root.isGroup){
      for(const child of root.children){
        if(lost)return;
        await pause();
        await prime([child]);
      }
    }else await prime([root]);
  }
  const flight=aud||preview?null:flightRig({url,library,hall,audUrl,lobbyRoot,stage,camera,controls,split:splitDetail,
    prime:q.get('hallwarm')!=='0'?prime:null});
  // The cleaning cart joins the hall once the hall has its own materials (bind() goes over everything in it).
  const cartReady=!props?null:(async()=>{
    while(!aud&&!flight?.hallReady&&!lost){if(!flight)return;await new Promise(r=>setTimeout(r,300));}
    if(!lost)await addProp('cart',{root:audRoot.getObjectByName('audRoot')||audRoot,...propTools});   // the hall's own coordinates
  })().catch(error=>console.warn('[three-props] no cleaning cart',error));
  // Warm the auditorium before the first flight (perf run 92, 20 Dec 2026): it stays hidden until the flight enters
  // it, so its shaders and textures were prepared in that one frame, a ~1.1 s freeze. Once it is bound, compile its
  // programs in the background and upload its textures one per frame while the lobby is on screen. ?hallwarm=0 = off.
  const hallWarm=flight&&pass.warm&&q.get('hallwarm')!=='0'&&(async()=>{
    const later=ms=>new Promise(r=>setTimeout(r,ms));
    while(!flight.hallReady&&!lost)await later(500);
    await later(3000);
    await cartReady;
    try{
      if(lost)return;
      await pass.warm(scene,camera,audRoot);
      const textures=new Set();
      audRoot.traverse(o=>{
        for(const m of [o.material].flat()){
          if(!m)continue;
          for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
          for(const u of Object.values(m.uniforms||{}))if(u?.value?.isTexture)textures.add(u.value);
        }
      });
      for(const t of textures){
        if(lost)return;
        renderer.initTexture(t);
        await new Promise(r=>requestAnimationFrame(r));
      }
      const meshes=[];
      audRoot.traverse(o=>{if(o.isMesh)meshes.push(o);});
      await prime(meshes);
      // What only draws later: the storm layers of Blizzard and the marquee's zoom fade.
      if(!lost)await pass.warmGhost?.();
      if(!lost)await snow?.warm(renderer,camera,part=>warm(scene,camera,part));
      console.info('[three-model] auditorium warmed:',textures.size,'textures,',meshes.length,'meshes');
    }catch(error){console.warn('[three-model] auditorium warm-up failed',error);}
  })();
  // Skip the triangles each room's own camera can never see (three-cut.js), once the flight rig has made its last split
  // and the hall is ready. ?cut=0 = off.
  const cuts={},axes={lobby:camera.matrixWorld.clone(),aud:null};
  // A flight trims the hall's corridor while it lasts. Taken off within the first half minute, it left the hall and City view
  // without their lists until the next reload (28 Dec 2026).
  const apart=()=>quake?.active||!!flight?.direction||!!flight?.destination;
  // A cut to the auditorium in the middle of a flight leaves the lobby's tree turned until the lobby is drawn again.
  const fir=lobbyRoot.getObjectByName('Tree'),turned=()=>apart()||!!fir?.rotation.y;
  if(!aud&&!preview&&q.get('cut')!=='0')(async()=>{
    const later=()=>new Promise(r=>setTimeout(r,500)),url=new URL('shared/room-cut.bin',document.baseURI);
    while(!lost&&!lobbyRoot.getObjectByName('Cloud shell'))await later();
    if(lost)return;
    const wide=q.get('lod')==='0'||q.get('view')==='free'?null:
      {canvas,sized:()=>sized,read:wideFile(renderer,new URL('shared/room-wide.bin',document.baseURI))};
    cuts.lobby=roomCut(lobbyRoot,'lobby',url,()=>lost,prime,wide,turned);
    while(!lost&&flight&&!flight.hallReady)await later();
    await hallWarm;
    const room=audRoot.getObjectByName('RoomCamera');
    if(lost||!room||!flight)return;
    audRoot.updateMatrixWorld(true);
    axes.aud=room.matrixWorld.clone();
    cuts.aud=roomCut(audRoot,'aud',url,()=>lost,prime,wide,apart);
    // City view's module builds its index in the background once it is mounted.
    while(!lost&&!lobbyRoot.userData.cityCut)await later();
    if(!lost)cuts.city=roomCut(lobbyRoot,'city',url,()=>lost,prime,null,turned);
  })();
  // The flight's own data waits for all of that: its trimmed corridor builds on the hall's final geometry.
  if(flight)(async()=>{
    const later=()=>new Promise(r=>setTimeout(r,500));
    await hallWarm;
    for(let i=0;i<240&&!lost&&(!flight.layout||!flight.hallReady||Object.values(cuts).some(c=>c.state==='loading')||
      q.get('cut')!=='0'&&!cuts.aud);i++)await later();
    if(!lost)await flight.ready();
  })().catch(error=>console.warn('[three-model] flight data waits for the first flight',error.message));
  const hallScale=audRoot.getObjectByName('RoomCamera')?.projectionMatrix.elements[5];
  let updatePerch,perchStarted=false;
  const perchEnabled=!aud&&!preview&&q.get('perch')!=='0';
  function startPerch(){
    perchStarted=true;
    const controller=new AbortController();
    window.addEventListener('pagehide',e=>{if(!e.persisted)controller.abort()},{once:true});
    import('./orion-perch.js').then(m=>m.mountPerch(lobbyRoot,controller.signal))
     .then(update=>{updatePerch=update}).catch(e=>{if(!controller.signal.aborted)console.warn('Lobby cat unavailable',e)});
  }
  let previousFade;
  // The fading street marquee renders on its own (three-post.js, queue 97). isolate() hides everything else for that
  // render (lights stay), solid() gives its own materials their full opacity and depth for it.
  let ghost=null;
  const marqueeGhost=(()=>{
    if(aud||preview||!marquee||q.get('mqghost')==='0')return null;
    const mats=new Set();
    marquee.traverse(o=>{for(const m of [o.material].flat())if(m)mats.add(m);});
    const own=fade.filter(([m])=>mats.has(m));
    const hidden=[];
    return {root:marquee,opacity:1,
      isolate(on){
        if(!on){for(const o of hidden)o.visible=true;hidden.length=0;return;}
        for(let node=marquee;node.parent;node=node.parent)
          for(const o of node.parent.children)if(o!==node&&o.visible&&!o.isLight){o.visible=false;hidden.push(o);}
      },
      solid(on){
        for(const [m,base] of own){
          const value=on?base:base*this.opacity;
          m.opacity=value;
          if(m.uniforms?.alpha)m.uniforms.alpha.value=value;
          m.depthWrite=on||value>=1;
        }
      }};
  })();
  // three.js composes every matrix in the scene on every render, the hidden room's included. Once a frame, for what shows.
  function settle(){
    scene.matrixWorldAutoUpdate=false;
    for(const o of scene.children)if(o.visible)o.updateMatrixWorld();
  }
  // Everything on the street and in the lobby that moves by itself, for this moment.
  function live(t,h,opacity,approach){
    winter?.(h,opacity,flight?.row);
    stepDoors(approach);driveTraffic?.(t);snow.update(t,h,approach?camera.position.z:null);
    if(opacity===previousFade)return;
    for(const part of canopyLights)part.visible=opacity>.35;
    for(const [m,base] of fade){
      m.opacity=base*opacity;
      if(m.uniforms?.alpha)m.uniforms.alpha.value=m.opacity;
      m.depthWrite=m.opacity>=1;
    }
    previousFade=opacity;
  }
  // For a view that draws the lobby scene itself while holdDraw is on: whole meshes, the front not faded.
  function advance(t){
    if(lost||aud||preview)return;
    cuts.lobby?.set(false);cuts.city?.set(false);
    lights?.update(t,camera);
    live(t,canvas.height,1);
    ghost=null;if(marquee)marquee.visible=true;
    lobbyRoot.updateMatrixWorld();
  }
  let sized=false;
  function draw(cam,scale,t){
    if(lost)return;
    if(flight){
      const zoom=flight.part==='lobby'?controls.zoomScale:
        flight.part==='aud'&&hallScale?camera.projectionMatrix.elements[5]/hallScale:1;
      // Perspective close passes use the same material tier as free camera.
      const r=flight.row;
      const close=flight.approach?T.MathUtils.smoothstep(r,240,425):
        flight.part==='B'?1-T.MathUtils.smoothstep(r,1440,1540):0;
      library.zoomDetail(flight.approach||flight.part==='B'?1+3*close:zoom);
    }
    const w=Math.round(W*scale*devicePixelRatio),h=Math.round(H*scale*devicePixelRatio);
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    sized=true;
    if(aud){pass(scene,camera,true,uniforms.down.value);scene.userData.studioFeed?.(canvas);return;}
    lights?.update(t,camera);
    // Both every frame: around the doorway a flight draws both rooms, from a camera that turns.
    const still=!!flight&&!flight.direction&&!flight.approach&&!scene.userData.labPlaying;
    const front=still&&flight.part==='lobby'&&along(camera,axes.lobby),near=front&&cam.z>=.995&&!quake?.active,far=front&&!controls.manual&&cam.z<.6&&!quake?.active;
    if(!near)cuts.lobby?.set(false);
    cuts.city?.set(far);
    // snow.update runs below. Use this frame's weather weight, including the first frame of a fade.
    if(near)cuts.lobby?.set(true,controls.manual?null:camera,weather.weights?.[6]);
    cuts.aud?.set(still&&flight.part==='aud'&&along(camera,axes.aud)&&!quake?.active,camera);
    quake?.view(flight?.direction?flight.row||0:0,flight?.inHall||flight?.approach||controls.manual?1:cam.mqa??1);
    if(flight?.inHall){
      settle();
      cuts.aud?.settle(false);
      const args=[scene,camera,true,uniforms.down.value,flight.stops,flight.part];
      if(still&&flight.part==='aud'&&pass.still)pass.still(audRoot,[...args.slice(3,5),...library.look()],...args);
      else pass(...args);
      scene.userData.studioFeed?.(canvas);
      return;
    }
    if(perchEnabled&&lobbyRoot.visible){
      if(!perchStarted)startPerch();
      updatePerch?.(performance.now()/1000);
    }
    const approach=flight?.approach;
    const opacity=approach||controls.manual?1:cam.mqa??1;
    live(t,h,opacity,approach);
    ghost=null;
    if(marqueeGhost){
      marquee.visible=opacity>0;
      if(opacity>0&&opacity<1){marqueeGhost.opacity=opacity;ghost=marqueeGhost;}
    }
    settle();
    cuts.lobby?.settle(!!ghost);
    pass(scene,camera,false,0,flight?.stops,approach?'A':'',ghost,approach?flight.toHall:0);
    snow.prepare(renderer,camera,pass.roomDepth);
  }
  return {quake,get trolley(){return trolley;},roomDepth:pass.roomDepth,groundHeight,subway:entrance?subway:null,lights,scene,lobbyRoot,audRoot,aud,housing,uniforms,setLights,flight,compileEvent,get textureBytes(){return library.textureBytes;},
    get ghost(){return ghost?pass.ghost:null;},
    get snowVisible(){return snow?.visible&&!flight?.inHall;},
    get blizzard(){return snow?.blizzard||0;},
    drawSnow(){snow.draw(renderer,camera);},
    camera,renderer,controls,draw,advance,__lend:pass.lend,__longGlow:pass.longGlow,hallWarm,cuts,warm:pass.warm&&warm,update:flight?.update??controls?.update,get lost(){return lost;}};
}
