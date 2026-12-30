// Short non-musical Foley cues. The reserved interior slot accepts a local
// clip later without changing the camera timeline or preloading anything idle.
export function playFoley(win,inside){
 const ac=new win.AudioContext(), bus=ac.createGain(),t0=ac.currentTime+.02;
 bus.gain.value=1.08;bus.connect(ac.destination);
 ac.resume().catch(()=>{});
 const air=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
 const data=air.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 function cue(kind,at,duration,from,to,peak,attack=.04,q=1){
  const noise=kind==='wind';
  const src=noise?ac.createBufferSource():ac.createOscillator();
  const filter=ac.createBiquadFilter(),g=ac.createGain(),t=t0+at;
  if(noise){src.buffer=air;src.loop=true;filter.type='bandpass';filter.Q.value=q}
  else{src.type=kind;filter.type='lowpass';filter.frequency.value=6000}
  const f=noise?filter.frequency:src.frequency;
  f.setValueAtTime(from,t);f.exponentialRampToValueAtTime(to,t+duration);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+attack*duration);
  g.gain.linearRampToValueAtTime(peak*.73,t+duration*.76);
  g.gain.exponentialRampToValueAtTime(.00001,t+duration);
  src.connect(filter).connect(g).connect(bus);
  src.start(t);src.stop(t+duration);
 }
 for(const at of [3.81,4.12,4.52,78.32,79.1])cue('wind',at,.085,3100,380,.42);
 cue('triangle',.05,4.59,57,48,.045);
 cue('wind',5.14,15.2,375,180,.28,.08,.61);
 cue('triangle',5.2,12.5,88,105,.033);
 cue('sine',16.45,3,108,29,.062);
 cue('wind',14,16,178,550,.32,.32,.66);
 for(const at of [26.78,28.32,30.05,31.4,33.9,35.24,68.35,69.22]){
  cue('wind',at,.49,2300,175,.255,.06,.62);
  cue('sine',at,.26,121,36,.073);
 }
 cue('wind',30,15.5,195,1100,.36,.61,.64);
 cue('wind',38.3,7.1,812,131,.39,.57,.87);
 cue('sine',39,6.16,47,78,.1,.55);
 for(const t of [37.5,38.86,59.6]){
  cue('wind',t,.19,1800,125,.27,.04,.78);
  cue('sine',t,.64,86,31,.13);
 }
 if(inside){
  const src=ac.createBufferSource();src.buffer=inside;src.connect(bus);
  src.start(t0+45.6);src.stop(t0+61.6);
 }
 cue('wind',60.5,11.82,380,132,.21,.37,.74);
 for(const [t,level] of [[64.15,.095],[64.45,.06],[64.73,.025]]){
  cue('wind',t,.075,4800,920,level*2);
  cue('sine',t,.27,1785,1680,level);
  cue('sine',t,.21,2650,2460,level*.44);
 }
 for(const t of [65.4,66.4,67.4,68.4,69.4,70.4,71.4])cue('wind',t,.032,4200,2800,.116);
 cue('wind',69,6.3,820,62,.29,.24);
 return ()=>{bus.disconnect();ac.close().catch(()=>{})};
}
