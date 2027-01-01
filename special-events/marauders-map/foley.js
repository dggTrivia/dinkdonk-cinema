// Original sampled paper, ink and shoe sounds. All clocks belong to this run.
export function cues({variant,route}) {
  const out=[];
  const put=(kind,at,pan=0,gain=1)=>out.push({kind,at,pan,gain});
  const steps=(kind,times,pan,level)=>times.forEach((t,i)=>put(kind,t,pan+(i%2?.035:-.035),level*(i%2?.82:1)));
  steps('tick',[1.82,2.05],-.25,.8);
  put('creak',3.2);put('slide',4.93);put('snap',6.42);put('creak',6.7,0,.58);
  put('rustle',8.07,0,.52);put('slide',9.13,-.23,.52);put('flap',9.62,-.55);put('flap',10.92,.54,.85);put('rustle',10.37,.18,.7);put('rustle',11.73,.33,.43);
  steps('tick',[12.2,12.74,13.2,13.55,14.28,15.21,15.8],.1,.58);
  put('nib',15.65);put('nib',16.45,-.4);put('nib',17.02,.35,.73);put('nib',17.65,-.15);put('rustle',18.12,.3,.38);
  steps('step',[20.14,20.55,21,21.74,22.14,22.52,23.1],-.2,.8);
  if(route==='screen')put('squeak',21.74,-.2,.6);
  for(let i=1;i<=10;i++)put('step',23.1+i*.48,-.26,i%2?.67:.85);
  steps('heel',[23.15,23.6,24.1,24.74,25.2,25.65,26.3,26.75,27.22,27.68],.35,.88);
  put('snap',24.74,.32,.48);
  steps('hollow',[28.87,29.52,30.05,30.72,31.18,31.7],-.58,.75);
  steps('step',[32.3,32.98,33.55],-.35,1);
  steps('hollow',[35.45,35.96,36.46,36.97,37.47,38.08,38.63,39.24],-.44,.97);
  put('rustle',39.46,-.46,.46);put('nib',40.05,-.32);put('rustle',41.04,-.12,.5);
  if(variant==='Bing'){
    steps('tick',[40.08,40.4,43.2,43.51,44.23],.35,.99);
    steps('hollow',[44.5,44.81,45.53],-.48,.97);
    put('snap',47.1);put('tick',49.56,-.35);
    steps('tick',[64.11,64.34],.06,.92);steps('hollow',[64.91,65.14],.58,.9);
  }else{
    put('step',43.7,.34);put('hollow',44.58,-.5);
    put('nib',46.3,-.3,.7);put('tick',49.63,-.56);
    put('step',64.65,-.35,.85);
  }
  put('rustle',51.3);put('slide',52.65,0,.4);
  steps('tick',[54.54,54.92,55.16,55.41],0,.58);
  put('flap',57.42,.3);put('rustle',58.06,.22,.4);put('flap',58.43,-.24);put('snap',59.64,.12,.56);
  put('flap',60.48);put('slide',60.83);put('creak',63.48,0,.68);
  return out.sort((a,b)=>a.at-b.at);
}

// One-second cells, with tails padded in the asset. Different takes and
// playback speeds keep the two patrols distinct even when they overlap.
const takes={
  creak:[[0,4],.72,.28],slide:[[4,0],.86,.64],rustle:[[1,0,4,6],1,.52],
  flap:[[5,2,6,3],.92,.76],snap:[[7,3],1.05,.59],
  nib:[[8,11,9],.92,.44],squeak:[[10],1.44,.45],tick:[[12,13],1.31,.48],
  step:[[14,17,18,19],1.26,.78],heel:[[15,18,14],.96,.78],
  hollow:[[16,19,15,16],.86,.89]
};
export function createFoley(){
  let ac,bus,buffer,events,closed=false,index=0,track;
  async function prepare(signal){
    if(!window.AudioContext||!window.OfflineAudioContext)return;
    const res=await fetch(new URL('./audio/paper-and-stone.webm',import.meta.url),{signal});
    if(!res.ok)throw Error('Map foley unavailable ('+res.status+')');
    const bytes=await res.arrayBuffer();
    signal.throwIfAborted();
    const decoded=await new OfflineAudioContext(1,1,48000).decodeAudioData(bytes);
    signal.throwIfAborted();
    if(!closed)buffer=decoded;
  }
  function begin(cast,score){
    if(!buffer||closed||ac)return;
    ac=new AudioContext();
    ac.resume().catch(()=>{});
    const master=ac.createGain();
    master.connect(ac.destination);
    bus=ac.createGain();bus.gain.value=.505;bus.connect(master);
    events=cast.sound===false?[]:cues(cast);
    const counts={};
    for(const cue of events){
      const [cells,speed,level]=takes[cue.kind];
      const n=counts[cue.kind]||0;
      counts[cue.kind]=n+1;
      cue.cell=cells[n%cells.length];
      cue.rate=speed*(1+.062*Math.sin(121*cue.at));
      cue.gain*=level;
    }
    if(score){
      track=ac.createMediaElementSource(score);
      track.connect(master);
      return score.play();
    }
  }
  function play(cue,when){
    const source=ac.createBufferSource(),gain=ac.createGain(),pan=ac.createStereoPanner();
    source.buffer=buffer;
    source.playbackRate.value=cue.rate;
    gain.gain.value=cue.gain;
    pan.pan.value=cue.pan;
    source.connect(gain);
    if(cue.kind==='hollow'){
      const wall=ac.createBiquadFilter();
      wall.type='lowpass';wall.frequency.value=cue.at>=37.4?835:1550;
      wall.Q.value=-2;
      gain.connect(wall);wall.connect(pan);
    }else gain.connect(pan);
    pan.connect(bus);
    source.start(when,cue.cell,.94);
  }
  function frame(t){
    if(!ac||ac.state!=='running')return;
    while(index<events.length&&events[index].at<=t+.32){
      const cue=events[index++];
      if(cue.at>t-.10)play(cue,ac.currentTime+Math.max(.001,cue.at-t));
    }
  }
  function close(){
    closed=true;
    buffer=events=null;
    if(!ac)return;
    track?.disconnect();track=null;
    bus.disconnect();ac.close().catch(()=>{});
    ac=bus=null;
  }
  return {prepare,begin,frame,close};
}
