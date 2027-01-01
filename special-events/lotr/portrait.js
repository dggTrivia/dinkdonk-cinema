// Match the auditorium atlas in shared/gl-emotes.js. The white costume
// uses a separate image. Never recolor the borrowed animation in place.
const tints = new Map([
  ['gold','sepia(1) saturate(3.4) hue-rotate(-12deg) brightness(1.12) contrast(1.05)'],
  ['purple','sepia(1) saturate(3) hue-rotate(228deg) brightness(1.02) contrast(1.05)']
]);
export function withGuestTint(job,tint) {
  const hue=tints.get(tint);
  if(!hue)return job;
  const apply=frame=>({...frame,hue});
  return {...job,frames:job.frames.map(apply),seek:job.seek?ms=>apply(job.seek(ms)):null};
}

export function makePortrait(T,win) {
  const surface=win.document.createElement('canvas');
  surface.width=256;
  surface.height=256;
  const ctx=surface.getContext('2d');
  const texture=new T.CanvasTexture(surface);
  texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:texture,transparent:true,alphaTest:.035,depthWrite:true,side:T.DoubleSide,toneMapped:false
  }));
  const pivot=new T.Group();
  pivot.add(mesh);
  let costume, job, timeline, key='', source, bounds=1;
  function setCast(value) {
    job=value;
    let total=0;
    timeline=job.frames.map(frame=>total+=frame.ms||16.67);
  }
  function choose(seconds) {
    let time=seconds*1000;
    if(job.seek)return job.seek(time);
    const end=timeline.at(-1),intro=job.intro||0;
    if(job.plays && time>=job.plays*end)time=end;
    else if(!job.once&&end>intro&&time>=intro)
      time=intro+(time-intro+(job.offset||0))%(end-intro);
    const index=timeline.findIndex(bound=>time<bound);
    return job.frames[index<0?timeline.length-1:index];
  }
  function image(asset,frame) {
    ctx.save();
    const {sx,sy,sw,sh}=frame||{sx:0,sy:0,sw:asset.width,sh:asset.height};
    const aspect=frame?job.w/job.h:1;
    const width=aspect>=1?248:248*aspect, height=aspect<=1?248:248/aspect;
    const x=128-width*.5,y=252-height;
    ctx.globalAlpha=frame?.op??1;
    if(frame?.hue&&frame.hue!=='none')
      ctx.filter=typeof frame.hue==='number'?'hue-rotate('+frame.hue+'deg)':frame.hue;
    if(frame?.tf&&frame.tf!=='none'){
      const pose=new win.DOMMatrixReadOnly(frame.tf), scale=height/job.h;
      ctx.translate(128,128);
      ctx.transform(pose.a,pose.b,pose.c,pose.d,pose.e*scale,pose.f*scale);
      ctx.translate(-128,-128);
    }
    const aw=asset.naturalWidth||asset.width,ah=asset.naturalHeight||asset.height;
    const cropW=Math.min(sw,aw-sx),cropH=Math.min(sh,ah-sy);
    if(cropW>0&&cropH>0)ctx.drawImage(asset,sx,sy,cropW,cropH,x,y,width*cropW/sw,height*cropH/sh);
    if(frame?.repeat&&cropW>0&&cropW<sw){
      const rest=Math.min(sw-cropW,aw);
      if(rest>0)ctx.drawImage(asset,0,sy,rest,cropH,x+width*cropW/sw,y,width*rest/sw,height*cropH/sh);
    }
    ctx.restore();
    bounds=height/248;
  }
  function draw(state,seconds,eye,white) {
    pivot.visible=!state.hidden;
    if(!pivot.visible)return 'hidden';
    // A return is a replacement, including the transparent parts of the hat.
    const frame=white?null:choose(seconds);
    const asset=white?costume:frame.src;
    const next=white?'wizard':[frame.sx,frame.sy,frame.sw,frame.sh,frame.hue,frame.tf,frame.op,frame.repeat].join(',');
    if(source!==asset||next!==key){
      ctx.clearRect(0,0,256,256);
      image(asset,frame);
      source=asset;
      key=next;
      texture.needsUpdate=true;
    }
    const scale=Math.sqrt(5400);
    const [x,z,h]=state.pos;
    const base=Math.max(.67,(state.emH||49)/scale);
    const size=base*(state.sitting?.91:1)/Math.max(.5,bounds);
    const squash=state.squash||1;
    pivot.position.set(x,h/scale+(state.lift||0)/scale+.025,z+(state.sitting?-.05:0));
    pivot.rotation.y=Math.atan2(eye.x-x,eye.z-z);
    mesh.position.y=.47*size*squash;
    mesh.rotation.z=-((state.tilt||0)+(white&&state.sitting?Math.sin(seconds*2.1)*.5:0))*Math.PI/180;
    mesh.scale.set(size*(2-squash)*(state.flip&&!white?-1:1),size*squash,1);
    return source===costume?'wizard':'guest';
  }
  function close() {
    costume?.close();
    costume=null;
    job=null;
    source=null;
    surface.width=surface.height=0;
  }
  return {pivot,setCast,draw,close,setCostume(value){costume=value;}};
}
