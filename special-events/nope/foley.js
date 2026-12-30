// Short non-musical Foley cues. The reserved interior slot accepts a local
// clip later without changing the camera timeline or preloading anything idle.
export function playFoley(win,inside,seat){
 const ac=new win.AudioContext(), bus=ac.createGain(),t0=ac.currentTime+.02;
 bus.gain.value=.68;bus.connect(ac.destination);
 ac.resume().catch(()=>{});
 const air=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
 const data=air.getChannelData(0);
 let seed=91725;
 for(let i=0;i<data.length;i++)data[i]=((seed=Math.imul(seed,1664525)+1013904223|0)/2147483648);
 function cue(kind,at,duration,from,to,peak,attack=.04,q=1,pan=0){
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
  src.connect(filter).connect(g);
  if(pan){
   const stereo=ac.createStereoPanner();
   stereo.pan.value=pan;
   g.connect(stereo).connect(bus);
  }else g.connect(bus);
  src.start(t);src.stop(t+duration);
 }
 // Fan motors, power loss and the wake rolling over the front row.
 const rustle=(t,pan,level)=>cue('wind',t,.23,3000,340,level,.05,.67,pan);
 for(const at of [9.62,10.13,10.42,94.15,96.22])rustle(at,0,.26);
 cue('triangle',.05,10.42,58,53,.026);
 for(const pan of [-.74,.27,.65]){
  cue('wind',5.88,17.8+pan*1.18,467,204,.153,.11,.7,pan);
  cue('triangle',6,17.82+pan*1.1,86+pan*3,67,.011,.08,1,pan);
 }
 for(const t of [23.2,23.8,24.35,24.8,25.6,26.1])rustle(t,(t-24.65)*.48,.25);
 cue('wind',25.43,.83,205,490,.44,.33,.62,.46);
 cue('wind',11.8,11.7,152,282,.18,.38,.54);
 cue('sine',19.2,6.26,52,32,.108,.5);
 cue('wind',20.45,8.68,750,149,.34,.41,.54,-.32);
 cue('wind',21.8,10.85,272,870,.19,.33,.68,.46);
 for(const at of [29.71,31.27,32.06,33.95,35.04,36.56,38.2,39.2,78.68,79.59,80.38,81.21]){
  const pan=Math.sin(at*3.37)*.7;
  cue('wind',at-.22,.72,1790,157,.36,.32,.57,pan);
  rustle(at+.037,pan,.22);
  cue('sine',at,.22,117,36,.057);
 }
 cue('wind',31.6,9.59,142,311,.22,.61,.6);
 cue('wind',42.29,.18,1850,198,.48,.02,.45);
 cue('sine',42.32,.4,121,35,.11);
 cue('wind',43.31,8.66,176,960,.61,.56,.64);
 cue('wind',44.8,7.15,880,182,.59,.63,.9);
 cue('sine',45,6.97,44,72,.11,.61);
 for(let i=0;i<11;i++)rustle(45.3+i*.51+.16*Math.cos(i),Math.sin(i*2.38)*.86,.164);
 // Air pressure and resonating folds. The optional recording has a separate cue.
 cue('wind',51.96,13.32,114,237,.41,.13,.4);
 for(const t of [52.3,54.18,56.39,58.26,60.29,62.76]){
  cue('wind',t,1.69,316,82,.39,.48,.61,Math.sin(t)*.38);
  cue('sine',t+.12,1.29,54,32,.079,.5);
 }
 if(inside){
  const src=ac.createBufferSource();src.buffer=inside;src.connect(bus);
  src.start(t0+52);src.stop(t0+68);
 }
 for(const t of [65.25,66.18,67.04]){
  cue('wind',t-.09,.74,460,78,.51,.18,.39);
  cue('sine',t,.63,73,32,.12);
 }
 // Silence from 68 to 70. The falling watch is the first thing we hear.
 cue('wind',70.11,2.39,158,1240,.16,.63,1);
 for(const [t,level] of [[72.5,.135],[72.77,.055],[73.01,.018]]){
  rustle(t,0,level*2);
  cue('sine',t,.29,1923,1892,level);
  cue('sine',t,.19,2821,2790,level*.42);
 }
 for(const t of [73.55,74.55]){
  cue('wind',t,.037,4900,2730,.24,.02,.76);
  cue('sine',t,.034,2860,2034,.045);
 }
 for(const t of [73.85,75.22,76.63,77.97])cue('sine',t,.09,460,890,.035,.06);
 for(const t of [75.92,76.44,76.96])rustle(t,.14,.095);
 cue('wind',78.02,10.42,490,125,.36,.49,.8);
 cue('wind',82.14,5.8,130,788,.31,.31,1.1,.21);
 cue('wind',87.7,8.65,185,386,.132,.48,.74);
 const row=Math.max(5.69,seat.z-.025);
 for(let i=1;i<=100;i++){
  const u=i/100,dist=(row-3.46)*u*u*(3-2*u);
  const prev=u-.01,prior=(row-3.46)*prev*prev*(3-2*prev);
  if(Math.floor(dist/.7)>Math.floor(prior/.7))rustle(88+7*u,-.19,.088);
 }
 return ()=>{bus.disconnect();ac.close().catch(()=>{})};
}
