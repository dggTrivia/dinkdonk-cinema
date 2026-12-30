// The room clock starts as soon as begin resolves. Match it to the audible
// output time, not to a newly constructed device's first queued sample.
export async function effectClock(ctx,win,signal){
 signal.throwIfAborted();
 await new Promise((resolve,reject)=>{
  let frame,timer,done=false;
  function finish(error){
   if(done)return;
   done=true;
   win.cancelAnimationFrame(frame);
   win.clearTimeout(timer);
   signal.removeEventListener('abort',cancel);
   if(error)reject(error);else resolve();
  }
  function cancel(){finish(signal.reason)}
  function ready(){
   if(signal.aborted)return cancel();
   const stamp=ctx.getOutputTimestamp?.();
   if(ctx.state==='running'&&ctx.currentTime>0&&(!stamp||stamp.contextTime>0))return finish();
   frame=win.requestAnimationFrame(ready);
  }
  signal.addEventListener('abort',cancel,{once:true});
  timer=win.setTimeout(()=>finish(Error('Kiss Cam effects could not start. Enable audio or retry with effects off.')),3000);
  Promise.resolve().then(()=>{signal.throwIfAborted();return ctx.resume()}).then(()=>{
   if(!done)ready();
  },finish);
 });
 signal.throwIfAborted();
 const stamp=ctx.getOutputTimestamp?.();
 if(!stamp)return ctx.currentTime;
 const zero=stamp.contextTime+(win.performance.now()-stamp.performanceTime)/1000;
 // Ignore invalid or stale device reports. The earliest cue is over two seconds away.
 return Number.isFinite(zero)&&zero>=0&&zero<=ctx.currentTime&&ctx.currentTime-zero<.5?zero:ctx.currentTime;
}
