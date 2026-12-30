const assetBase = new URL('../../shared/', import.meta.url);
// Security feed Foley is authored against the same clock as the camera cuts.
import {registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';
import {duckMusic} from '../../shared/agents-sound.js';

export function prepareAudio(win, {sound,music,scare}, shots, hits=[], signal) {
 const Context=win.AudioContext||win.webkitAudioContext;
 if(!Context||!(sound||music))return null;
 const requests=new AbortController();
 const requestSignal=signal?AbortSignal.any([signal,requests.signal]):requests.signal;
 const c=new Context();
 const main=c.createGain(), compressor=c.createDynamicsCompressor();
 main.gain.value=1.2;
 compressor.threshold.value=-16;
 compressor.knee.value=16;
 compressor.ratio.value=3;
 main.connect(compressor).connect(c.destination);

 const noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate), samples=noise.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 let zero=0, stopped=false;
 function spatial(input,pan){
  if(!pan||!c.createStereoPanner){input.connect(main);return}
  const stereo=c.createStereoPanner();stereo.pan.value=pan;input.connect(stereo).connect(main)
 }
 function grain(at,len,from,to,level,pan=0,kind='bandpass',attack=.022,q=1.2){
  const start=zero+at;
  if(start<c.currentTime)return;
  const source=c.createBufferSource(), filter=c.createBiquadFilter(), gain=c.createGain();
  source.buffer=noise;source.loop=true;
  filter.type=kind;filter.Q.value=q;
  filter.frequency.setValueAtTime(from,start);
  filter.frequency.exponentialRampToValueAtTime(to,start+len);
  source.connect(filter).connect(gain);spatial(gain,pan);
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.exponentialRampToValueAtTime(level,start+Math.min(attack,len*.6));
  gain.gain.exponentialRampToValueAtTime(.0001,start+len);
  source.start(start,Math.random());source.stop(start+len);
 }
 function knock(at,weight,pan){
  grain(at,.31,260,72,weight,pan,'lowpass',.014,.65);
  grain(at+.014,.17,1300,540,weight*.19,pan,'bandpass',.009,2.4);
  grain(at+.12,.55,600,190,weight*.09,-pan*.7);
 }
 function scrape(at,len,level,pan){
  grain(at,len,230,480,level,pan,'bandpass',.07,4);
  grain(at+.035,len*.9,1920,740,level*.46,pan,'bandpass',.13,4.8);
  grain(at+.14,len*.7,860,330,level*.31,-pan*.7);
 }
 function relay(at,pan){
  grain(at,.052,2660,1050,.077,pan,'highpass',.007,.8);
  grain(at+.066,.19,370,1080,.036,-pan);
 }
 const track=music?registerScore(signal,win.document.createElement('audio')):null;
 let trackReady=false;
 if(track){
  track.preload='auto';
  track.src=new URL('./paranormal-theme.mp4',import.meta.url).href;
 }
 const musicReady=track&&waitForMedia(track,requestSignal,'CCTV theme failed to load',5000)
  .then(()=>{trackReady=true})
  .catch(error=>{if(!requestSignal.aborted)console.warn(error)});
 const clips={};
 const names=sound?['drag','breath','hinge','gasp','tunnel-scream',...(scare?['hit']:[])]:[];
 const effectsReady=Promise.all(names.map(async name=>{
  try{
   const r=await win.fetch(new URL('./cctv/'+name+'.webm',assetBase),{signal:requestSignal});
   if(!r.ok)throw Error(name+' '+r.status);
   const bytes=await r.arrayBuffer();
   if(stopped||signal?.aborted)return;
   const clip=await c.decodeAudioData(bytes);
   if(!stopped&&!signal?.aborted)clips[name]=clip;
  }catch(e){if(!stopped&&!signal?.aborted)console.warn('CCTV sample',e)}
 }));
 const ready=Promise.all([musicReady,effectsReady]);
 function play(name,at,volume,pan=0,rate=1,offset=0,length=60,envelope=[]){
  if(!clips[name])return;
  const src=c.createBufferSource(),level=c.createGain(),when=zero+at;
  src.buffer=clips[name];src.playbackRate.value=rate;
  const span=Math.min(length,(src.buffer.duration-offset)/rate);
  src.connect(level);spatial(level,pan);
  level.gain.setValueAtTime(volume,when);
  for(const [dt,v] of envelope)level.gain.linearRampToValueAtTime(volume*v,when+dt);
  level.gain.setTargetAtTime(0,when+span-.07,.017);
  src.start(when,offset);src.stop(when+span)
 }
 function start(){
  if(stopped)return;
  c.resume().catch(()=>{});
  zero=c.currentTime;
  if(trackReady){
   const level=c.createGain();
   c.createMediaElementSource(track).connect(level).connect(main);
   // Leave headroom for the first yank and the late reveal.
   level.gain.setValueAtTime(0,zero);
   for(const [at,gain] of [[1.85,1.12],[13.65,1.12],[14.7,.34],[15.6,.34],
    [16.8,1.12],[27.8,1.12],[30.7,.52],[32.15,.32],[33.2,.32],[36.6,0]]){
    level.gain.linearRampToValueAtTime(gain*.733,zero+at)   /* main went from .88 to 1.2; the theme keeps its level */;
   }
   track.play().then(()=>{if(!requestSignal.aborted)duckMusic()})
    .catch(error=>{if(!requestSignal.aborted)console.warn('CCTV theme playback',error)});
  }
  if(!sound)return;
  grain(.18,.81,140,62,.18,0,'lowpass',.41,.8);
  knock(.91,.29,0);
  relay(1.11,-.48);relay(1.44,.54);relay(1.78,-.23);
  grain(1.15,1.16,2980,670,.14,0,'bandpass',.11);
  grain(1.93,12.68,83,38,.092,0,'lowpass',2.5);
  for(const [at] of shots)if(at>=4&&at<33)relay(at,at%2?.45:-.45);
  // Shuttling tape slows to a stop, followed by a single spring-loaded seat.
  grain(4.28,2.61,430,1760,.046,-.2,'bandpass',.79,2.2);
  for(let k=0;k<16;k++)grain(4.36+k*.112+.0025*k*k,.047,910,400,.032,.16,'bandpass',.004);
  relay(6.91,-.35);
  play('hinge',7.09,.85,.13,.95);
  knock(9.74,.23,.63);
  play('breath',10.64,.39,.42,.91,0,2.5);
  knock(11.54,.16,-.76);knock(12.39,.23,-.43);knock(13.14,.31,-.19);
  scrape(13.46,1.07,.125,.36);
  knock(14.32,.23,.23);
  // Leave the final third of a second before the first pull empty.
  play('gasp',15.05,.85,.16);
  knock(15.29,.48,.24);
  for(const at of hits)knock(at,.26,-.24);
  play('drag',14.91,1.91,-.23,1.05,0,2.06);
  play('drag',17.55,1.31,.48,.69,2.32,1.45);
  play('drag',20.91,1.53,-.18,.87,1.12,1.58);
  play('drag',24.57,1.35,-.41,.73,1.77,3.9,[[1,1],[3.85,.08]]);
  // The guest catches the door latch at the threshold before the vestibule cut.
  const threshold=24.85;
  grain(threshold,.18,380,90,.48,-.26,'lowpass',.008,.8);
  grain(threshold+.012,.084,2470,940,.22,-.26,'bandpass',.005,2.2);
  grain(threshold+.056,.13,1200,530,.085,-.21,'bandpass',.007,3);
  grain(25.09,1.38,310,92,.21,.14,'bandpass',.36,8);
  knock(25.92,.51,-.14);
  for(const [at,v,p] of [[15,.78,.12],[16.74,.37,-.5],[18.92,.47,.3],[21.38,.5,-.12],[23.18,.41,-.57],[25.74,.36,.22],[28.91,.33,-.2]])knock(at,v,p);
  for(const [at,len,p] of [[15.16,1.28,.4],[17.1,1.57,-.31],[19.49,1.13,.62],[21.42,1.7,-.42],[23.22,1.56,.26],[25.7,1.8,-.32]])scrape(at,len,.225,p);
  grain(15,.88,140,34,.63,0,'lowpass',.018,.94);
  play('tunnel-scream',29.34,.83,-.28);
  play('breath',30.22,1.16,-.34,1.1,.19,2.73);
  grain(30.48,1.75,460,920,.099,-.32,'bandpass',.89,3);
  if(scare){
   play('hit',32.31,.92,0,.91,0,1.14,[[.57,1],[1.1,0]]);
   knock(32.35,.83,0);grain(32.35,.68,180,42,.69,0,'lowpass',.01)
  }else scrape(32.28,.68,.105,.25);
  grain(33,.22,2800,820,.16,0,'bandpass',.014);
  grain(33.17,1.74,1450,480,.1,0,'bandpass',.13);
  relay(35.01,-.28)
 }
 return {ready,start,stop(){
  if(stopped)return;
  stopped=true;
  requests.abort();
  releaseMedia(track);
  for(const name of Object.keys(clips))delete clips[name];
  main.disconnect();
  c.close().catch(()=>{});
 }}
}
