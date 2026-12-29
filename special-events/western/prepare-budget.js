// Yield CPU-heavy Western preparation so the normal cinema can keep drawing.
export function prepareBudget(signal) {
 let deadline=performance.now()+5;
 return function yieldIfBusy() {
  signal.throwIfAborted();
  if(performance.now()<deadline)return;
  return new Promise(resolve=>setTimeout(resolve,0)).then(()=>{
   signal.throwIfAborted();
   deadline=performance.now()+5;
  });
 };
}
