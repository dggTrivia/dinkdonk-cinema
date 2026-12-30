let playback,lease;
const request=(id,action)=>fetch('/lab-music',{method:'POST',keepalive:true,headers:{'X-Lab-Session':id,'X-Lab-Action':action}});
export function silence(){
 const old=playback,session=lease;
 playback=lease=null;
 if(old){
  clearTimeout(old.startTimer);
  old.theme?.pause();
  old.bus?.disconnect();
  old.ctx.close().catch(()=>{});
 }
 if(session){
  clearInterval(session.beat);
  request(session.id,'stop').catch(()=>{});
 }
}
window.addEventListener('pagehide',silence);
async function mixer(action){
 // Only the production OBS viewer should touch background music.
 if(!window.obsstudio || window.location?.port!=='19170' || !new URLSearchParams(window.location.search).has('bridge'))return true;
 if(lease)return false;
 const session=lease={id:crypto.randomUUID()};
 try{
  const r=await request(session.id,action);
  if(lease!==session){if(r.ok)await request(session.id,'stop');return false}
  if(!r.ok)throw Error('Mixer returned '+r.status);
  session.beat=setInterval(()=>request(session.id,'beat').catch(()=>{}),1500);
  return true
 }catch(e){
  if(lease===session){lease=null;console.warn('Background mixer unavailable',e);return true}
  return false
 }
}
export const duckMusic=()=>mixer('duck');
export function score(flash,theme){
 silence();
 const ctx=new AudioContext(), run=playback={ctx,theme};
 const report=e=>{if(playback===run)console.warn(e)};
 ctx.resume().catch(report);
 const out=run.bus=ctx.createGain();out.gain.value=1.9;const limit=ctx.createDynamicsCompressor();
 limit.threshold.value=-4;limit.knee.value=0;limit.ratio.value=18;limit.attack.value=.001;limit.release.value=.08;
 out.connect(limit).connect(ctx.destination);
 const zero=ctx.currentTime;
 if(theme){
  const gain=ctx.createGain();
  ctx.createMediaElementSource(theme).connect(gain).connect(out);
  mixer('start').then(started=>{if(started&&playback===run)playTheme()}).catch(report);
  function playTheme(){
   const now=ctx.currentTime;
   const elapsed=now-zero-69;
   if(elapsed<0){
    run.startTimer=setTimeout(()=>{if(playback===run)playTheme()},-1000*elapsed);
    return
   }
   if(elapsed>0)theme.currentTime=Math.min(elapsed,theme.duration);
   gain.gain.setValueAtTime(0,now);
   gain.gain.linearRampToValueAtTime(.163,now+.32);
   theme.play().catch(report);
  }
 }
 out.gain.setValueAtTime(1.9,zero+104);out.gain.linearRampToValueAtTime(0,zero+106);
 if(!flash)return;
 const src=ctx.createBufferSource(),gain=ctx.createGain();
 src.buffer=flash;gain.gain.value=.14;
 src.connect(gain).connect(out);src.start(zero+90.5);
 function note(t,f,end,d,g,type='sine',dest=out){
  const o=ctx.createOscillator(),v=ctx.createGain(),a=zero+t;
  o.type=type;o.frequency.setValueAtTime(f,a);o.frequency.exponentialRampToValueAtTime(end,a+d);
  v.gain.setValueAtTime(.0001,a);v.gain.exponentialRampToValueAtTime(g,a+Math.min(.018,d*.3));v.gain.exponentialRampToValueAtTime(.0001,a+d);
  o.connect(v).connect(dest);o.start(a);o.stop(a+d+.01)
 }

 for(const [start,end] of [[11.55,24],[12.32,24.8],[35.4,39.8],[36.15,40.5],[95.35,105],[96.21,105]]){
   let step=0;
   for(let t=start;t<end;t+=.39){
    note(t,step++%2?140:155,56,.12,.073,'triangle');
    note(t+.025,510,230,.047,.018,'triangle');
   }
 }
 // Close mechanical details, with the original shades and bulb cues preserved.
 for(const t of [87.73,87.91,89.54]){note(t,2450,780,.058,.063,'triangle');note(t+.035,680,180,.084,.14)}
 for(const t of [41,48.9,61.9,70.9,79.3]){
  note(t,105,35,.85,.19,'triangle');note(t,710,130,.12,.055)
 }
 for(const [t,d] of [[41,8],[54,8],[62,9]])note(t,48,88,d,.095,'triangle');
 for(const t of [4,15,31,71,74,99]){note(t,2410,2270,.23,.031);note(t+.07,3270,3100,.24,.019)}
}
