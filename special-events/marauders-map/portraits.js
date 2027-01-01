// Rasterize only the active sprite cell. Keep the room's native frame delays,
// CSS poses, wrapped strips, hue and opacity when a portrait is magnified.
export function paintCell(canvas, job, f) {
  const w=job.w, h=job.h;
  const width=Math.max(1,Math.round(w*4)),height=Math.max(1,Math.round(h*4));
  if (canvas.width!==width || canvas.height!==height) {
    canvas.width=width; canvas.height=height;
  }
  const c=canvas.getContext('2d');
  c.clearRect(0,0,width,height);
  c.save();
  c.scale(width/w,height/h);
  const matrix=/matrix\(([^)]+)\)/.exec(f.tf||'');
  if (matrix) {
    const [x,y]=job.origin||[w/2,h/2];
    c.translate(x,y);
    c.transform(...matrix[1].split(',').map(Number));
    c.translate(-x,-y);
  }
  c.globalAlpha=f.op??1;
  if(f.hue)c.filter=f.hue;
  const {src,sx,sy,sw,sh}=f;
  c.drawImage(src,sx,sy,sw,sh,0,0,w,h);
  const nw=src.naturalWidth||src.width;
  if(f.repeat&&sx+sw>nw+.001)c.drawImage(src,sx-nw,sy,sw,sh,0,0,w,h);
  c.restore();
}

export function frameAt(job, ms) {
  if(job.seek)return job.seek(ms);
  const duration=job.frames.reduce((n,f)=>n+f.ms,0), intro=job.intro||0;
  if(job.plays&&ms>=duration*job.plays)return job.frames.at(-1);
  if(!job.once&&duration>intro&&ms>=intro)
    ms=intro+(ms-intro+(job.offset||0))%(duration-intro);
  for(const f of job.frames)if((ms-=f.ms)<0)return f;
  return job.frames.at(-1);
}

export function portraits(signal) {
  const entries=new Map();
  let time=0, closed=false;
  async function load(name) {
    if (!name||closed||signal.aborted)return;
    if (entries.has(name))return entries.get(name).ready;
    const cell={};
    entries.set(name,cell);
    cell.ready=window.GLEmotes.emoteFrames(name).then(job=>{
      if(closed||signal.aborted)return;
      if(!job?.frames?.length)throw Error('Cannot load map portrait for '+name);
      cell.job=job;
      cell.canvas=document.createElement('canvas');
    });
    return cell.ready;
  }
  function portrait(name){
    const cell=entries.get(name);
    if(!cell?.job)return null;
    if(cell.time!==time){
      const frame=frameAt(cell.job,time*1000);
      if(frame!==cell.frame)paintCell(cell.canvas,cell.job,frame);
      cell.frame=frame;
      cell.time=time;
    }
    return cell.canvas;
  }
  return {load,portrait,at(t){time=t},dispose(){
    closed=true;
    for(const cell of entries.values())if(cell.canvas)cell.canvas.width=cell.canvas.height=1;
    entries.clear();
  }};
}
