// Use the auditorium's decoded frame jobs, including CSS strips and animated 4x sheets.
export async function portrait(T,win,name,gold=false){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  let job=gold?null:await win.GLEmotes?.emoteFrames(name).catch(()=>null);
  if(!job?.frames?.length){
    const img=new Image();
    const asset=key=>win.heistFiles?.[key]||new URL('./textures/'+encodeURIComponent(key)+'.png',import.meta.url).href;
    img.src=asset(gold?'glorp':name);
    try{await img.decode()}catch{img.src=asset('PEPE');await img.decode()}
    const w=gold?112:img.width,h=img.height;
    job={w,h,frames:[{src:img,sx:gold?664:0,sy:0,sw:w,sh:h,ms:100}]};
    if(!gold&&win.ImageDecoder){
      // The standalone player has no auditorium emote clock. Decode APNG
      // frames once so seeking and pausing are deterministic there too.
      let decoder;
      try{
        const data=await (await fetch(img.src)).arrayBuffer();
        decoder=new win.ImageDecoder({type:'image/png',data});
        await decoder.tracks.ready;
        const count=decoder.tracks.selectedTrack.frameCount,frames=[];
        if(count>1)for(let i=0;i<count;i++){
          const {image}=await decoder.decode({frameIndex:i});
          const frame=document.createElement('canvas');frame.width=w;frame.height=h;
          frame.getContext('2d').drawImage(image,0,0);
          frames.push({src:frame,sx:0,sy:0,sw:w,sh:h,ms:image.duration/1000||80});
          image.close();
        }
        if(frames.length)job.frames=frames;
      }catch{/* A still image remains available on older browsers. */}
      finally{decoder?.close()}
    }
  }
  const {frames,w,h,intro=0}=job,scale=256/Math.max(w,h);
  let end=0,last,outline,pixels;
  const ends=frames.map(f=>end+=f.ms||100);
  function update(t){
    let u=Math.max(0,t*1000);
    if(job.plays&&u>=(end-intro)*job.plays)u=end;
    else if(!job.once&&u>=intro&&end>intro)u=intro+(u-intro+(job.offset||0))%(end-intro);
    const f=job.seek?job.seek(t*1000):frames[ends.findIndex(v=>u<v)]||frames.at(-1);
    if(last===f)return;last=f;
    ctx.clearRect(0,0,256,256);ctx.save();ctx.translate(128-w*scale/2,128-h*scale/2);ctx.scale(scale,scale);
    if(f.tf?.startsWith('matrix(')){let [x,y]=job.origin;ctx.translate(x,y);ctx.transform(...f.tf.slice(7,-1).split(',').map(Number));ctx.translate(-x,-y)}
    ctx.globalAlpha=f.op??1;if(f.hue)ctx.filter=f.hue;
    ctx.drawImage(f.src,f.sx,f.sy,f.sw,f.sh,0,0,w,h);
    const width=f.src.naturalWidth||f.src.width;
    if(f.repeat&&f.sx+f.sw>width+.001)ctx.drawImage(f.src,f.sx-width,f.sy,f.sw,f.sh,0,0,w,h);
    ctx.restore();map.needsUpdate=true;outline=pixels=null;
  }

  function alpha(x,y){
    pixels??=ctx.getImageData(0,0,256,256).data;
    return pixels[4*(y*256+x)+3];
  }

  // Both ends of each column are enough to project the whole alpha silhouette
  // onto a floor normal, even when the portrait pitches away from the lens.
  function contours(){
    if(!outline){
      const low=[],high=[];
      for(let x=0;x<256;x++){
        for(let y=255;y>=0;y--)if(alpha(x,y)>35){low.push([x-127.5,y-127]);break}
        for(let y=0;y<256;y++)if(alpha(x,y)>35){high.push([x-127.5,y-127]);break}
      }
      outline={low,high};
    }
    return outline;
  }
  function support(xDirection,yDirection){
    let extent=0;
    const {low,high}=contours();
    for(const [x,y] of yDirection>=0?low:high){
      extent=Math.max(extent,x*xDirection+y*yDirection);
    }
    return extent/256;
  }
  function clearance(angle){
    return support(-Math.sin(angle),Math.cos(angle));
  }
  const localDown=new T.Vector3(),inverse=new T.Quaternion();
  function floorClearance(quaternion){
    localDown.set(0,-1,0).applyQuaternion(inverse.copy(quaternion).invert());
    return support(localDown.x,-localDown.y);
  }
  function surfacePoint(u,v){
    const targetX=256*u,targetY=256*(1-v);
    let nearest=Infinity,point=[u-.5,v-.5];
    for(let y=5;y<251;y+=2)for(let x=5;x<251;x+=2){
      const distance=(x-targetX)**2+(y-targetY)**2;
      if(distance>=nearest||alpha(x,y)<180)continue;
      if(Math.min(alpha(x-5,y),alpha(x+5,y),alpha(x,y-5),alpha(x,y+5))<110)continue;
      nearest=distance;
      point=[(x-127.5)/256,(127.5-y)/256];
    }
    return point;
  }
  update(0);return {map,update,clearance,floorClearance,surfacePoint};
}
