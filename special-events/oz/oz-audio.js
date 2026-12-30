// Original foley. No soundtrack or dialogue from the film.
export function createFoley(win,score=true){
  const ctx=new win.AudioContext(),out=ctx.createGain();
  // Beside the score .32 was all but inaudible on stream. The limiter only holds the few closest steps and latches.
  const limit=ctx.createDynamicsCompressor();limit.threshold.value=-12;limit.knee.value=6;limit.ratio.value=8;limit.attack.value=.002;limit.release.value=.12;
  out.gain.value=score?3:1.1;out.connect(limit).connect(ctx.destination);
  const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const events=[];
  function cue(at,duration,frequency,end,volume,kind='noise',attack=.008){
    events.push({at:at+5+(at>=10?9:0),duration,frequency,end,volume,kind,attack});
  }
  // Projector gate, carpet footfalls, latch and opening hinges
  for(let i=-70;i<168;i++)cue(.1+i/17,.037,1450,560,.023*(1-Math.max(0,i)/185));
  const steps=(start,count,pace,wood=false)=>{
    for(let i=0;i<count;i++){
      const t=start+i*pace;
      cue(t,.13,310,96,i%2?.14:.105);
      cue(t,.18,wood?152:87,60,wood?.08:.04,'sine');
    }
  };
  steps(1.2,18,.46);
  cue(7.12,.12,1650,340,.17);cue(7.28,1.16,230,120,.031,'triangle',.21);
  const offset=events.length;steps(.26,3,.46,true);steps(2.43,14,.47,true);
  for(const e of events.slice(offset))e.at+=10;
  steps(10.2,5,.44,true);
  cue(12.62,.08,3300,680,.23);cue(12.71,.13,207,90,.13,'triangle');
  cue(12.84,2.28,310,130,.065,'triangle',.47);
  cue(13,4.8,380,900,.21,'noise',1.5);
  for(let i=0;i<14;i++)cue(14+i*2,3,2300,3100,.029,'noise',1);
  steps(16.4,7,.49);steps(20,13,.455,true);steps(26,16,.44);
  for(let i=0;i<90;i++){
    const t=18+i*.29;
    cue(t,.085,640+i*137%860,1340+i*77%550,.011,'sine');
  }
  cue(35.3,.69,5900,910,.135,'noise',.14);
  cue(36.58,.2,220,60,.12,'triangle');steps(37.7,30,.34,true);
  cue(51.9,.85,920,2700,.09,'noise',.32);
  cue(55.8,.065,3800,1050,.31);cue(55.86,.24,270,76,.19,'triangle');
  cue(56,2.9,120,640,.15,'noise',1.16);
  cue(57,5,1200,6670,.08,'noise',2);
  // The latch chord opens out over the bridge, then resolves row by row at home.
  function chime(at,note,gain=.085,length=2.3){
    const f=440*2**((note-69)/12);
    cue(at,length,f,f,gain,'sine',.016);
    cue(at,length*.8,f*2.001,f*2,gain*.27,'sine',.009);
    cue(at,length*.28,f*3,f*3,gain*.09,'sine');
    cue(at+.176,length,f,f,gain*.17,'sine',.02);
  }
  if(!score)for(const [at,notes,step] of [
    [13.1,[50,57,64,66,73,81],.37],[18.95,[76,73,69],.45],
    [22.85,[52,59,66,67,71],.42],[26.1,[47,54,62,69,74,78],.31],
    [31.34,[57,64,71,73,76],.27],[36.42,[66,54],.2],
    [55.94,[38,50,57,62,64,66,69,73,76,81],.23],
    [59.24,[43,50,59,64,69,71,74,78,81],.22],
    [62.32,[45,52,61,66,69,73,76],.3],[66.83,[43,55,62,66,71],.32],
    [70.65,[50,57,62,69,76,78],.26],[73.1,[74,86],.12]
  ])notes.forEach((n,i)=>chime(at+i*step,n,n<60?.12:.063,n<60?4.6:2.55));
  for(let i=0;i<24;i++)cue(56.5+i*.263,.32,1250+i*271%1700,1290+i*271%1700,.028,'sine',.03);
  cue(70.6,3.6,1100,270,.08,'noise',.7);
  events.sort((a,b)=>a.at-b.at);
  let index=0;
  function tick(t,horizon=.2){
    if(ctx.state!=='running')return;
    while(index<events.length&&events[index].at<=t+horizon){
      const {at,duration:d,frequency,end,volume,kind,attack}=events[index++];
      if(t-at>.18)continue;
      const start=ctx.currentTime+Math.max(0,at-t),g=ctx.createGain();
      let node,filter;
      if(kind==='noise'){
        node=ctx.createBufferSource();node.buffer=noise;node.loop=true;
        filter=ctx.createBiquadFilter();filter.type='bandpass';node.connect(filter);filter.connect(g);
      }else{node=ctx.createOscillator();node.type=kind;filter=node;node.connect(g)}
      filter.frequency.setValueAtTime(frequency,start);filter.frequency.exponentialRampToValueAtTime(end,start+d);
      g.connect(out);g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(volume,start+attack);
      g.gain.exponentialRampToValueAtTime(.00001,start+d);node.start(start);node.stop(start+d+.01);
    }
  }
  tick.close=()=>ctx.close().catch(()=>{});
  ctx.resume().catch(()=>{});
  return tick;
}
