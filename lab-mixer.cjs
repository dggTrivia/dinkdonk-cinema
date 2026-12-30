// This worker survives the lab server stopping long enough to restore the mixer.
const fs=require('node:fs'),hash=s=>require('node:crypto').createHash('sha256').update(s).digest('base64');
const allowed=new Set(['iTunes','itunes','chill_brazil','afro_beat_jazz_mix','New York Jazz Lounge - Merry Christmas','A Classic Christmas Playlist','4K Christmas Jazz Mix','Cozy Christmas Jazz & Crackling Fireplace Ambience']);
const changed=new Map(), duck=process.argv[2]==='duck';
let closing=false,busy=false,timer,deadline=Date.now()+(duck?61000:42000);
function open(){
 return new Promise((ok,fail)=>{
  const ws=new WebSocket('ws://127.0.0.1:4455');
  let seq=0,pending;
  function abort(){clearTimeout(timeout);fail(Error('OBS offline'));pending?.reject(Error('OBS lost'));ws.close()}
  let timeout=setTimeout(abort,3000);
  ws.onerror=abort;ws.onclose=()=>{clearTimeout(timeout);pending?.reject(Error('closed'))};
  const send=(op,d)=>ws.send(JSON.stringify({op,d}));
  ws.onmessage=e=>{
   try{
    const {op,d}=JSON.parse(e.data);
    if(op===0){
     const a=d.authentication;
     const password=a?JSON.parse(fs.readFileSync(process.env.APPDATA+'/obs-studio/plugin_config/obs-websocket/config.json')).server_password:'';
     send(1,{rpcVersion:1,eventSubscriptions:0,authentication:a?hash(hash(password+a.salt)+a.challenge):undefined})
    }
    if(op===2){clearTimeout(timeout);ok({ws,req:(requestType,requestData={})=>new Promise((resolve,reject)=>{
      pending={resolve,reject};timeout=setTimeout(abort,2200);send(6,{requestType,requestData,requestId:String(++seq)})
    })})}
    if(op===7){clearTimeout(timeout);if(d.requestStatus.result)pending.resolve(d.responseData);else pending.reject(Error('OBS request failed'));pending=null}
   }catch{abort()}
  }
 })
}
async function mixer(restore){
 const {req,ws}=await open();
 try{
  if((await req('GetSceneCollectionList')).currentSceneCollectionName!=='DGG Cinema 3D')throw Error('collection');
  if(!restore&&!['DinkDonk Cinema','DinkDonk Lobby'].includes((await req('GetCurrentProgramScene')).currentProgramSceneName))throw Error('Cinema inactive');
  const inputs=(await req('GetInputList')).inputs;
  if(restore)for(const id of changed.keys())if(!inputs.some(i=>i.inputUuid===id))changed.delete(id);
  for(const {inputName,inputUuid} of inputs){
   if(!allowed.has(inputName))continue;
   const key={inputUuid};
   if(restore){
    const saved=changed.get(inputUuid);
    if(!saved)continue;
    if(duck){
     const now=(await req('GetInputVolume',key)).inputVolumeMul;
     // A manual fader move during the cue wins.
     if(Math.abs(now-saved.target)<1e-6)await req('SetInputVolume',{...key,inputVolumeMul:saved.original})
    }else await req('SetInputMute',{...key,inputMuted:false});
    changed.delete(inputUuid)
   }else if(!closing&&!(await req('GetInputMute',key)).inputMuted){
    if(duck){
     const original=(await req('GetInputVolume',key)).inputVolumeMul;
     if(!original||closing)continue;
     const target=original*10**(-16/20);
     changed.set(inputUuid,{original,target});
     await req('SetInputVolume',{...key,inputVolumeMul:target})
    }else{
     changed.set(inputUuid,{inputName});await req('SetInputMute',{...key,inputMuted:true})
    }
   }
  }
 }finally{ws.close()}
}
function beat(){clearTimeout(timer);timer=setTimeout(stop,Math.max(0,Math.min(5500,deadline-Date.now())))}
async function stop(){
 closing=true;if(busy)return;busy=true;clearTimeout(timer);
 for(let i=0;i<60&&changed.size;i++){
  try{await mixer(true)}catch{}
  if(changed.size)await new Promise(r=>setTimeout(r,1800))
 }
 process.exit(changed.size?1:0)
}
process.on('disconnect',stop);process.on('message',m=>m==='beat'?beat():stop());
busy=true;beat();
mixer(false).then(()=>{busy=false;if(closing||!process.connected)return stop();process.send('ready')}).catch(()=>{busy=false;stop()});
