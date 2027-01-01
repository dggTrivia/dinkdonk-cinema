import {disposeOwned} from '../../shared/event-dispose.js';
import {loadEventModel,loadEventGltf} from '../../shared/event-model.js';
import {score} from '../../shared/agents-sound.js';
import {decodeEventAudio,registerScore,releaseMedia,waitForMedia} from '../../shared/feature-media.js';
import {loadCat} from './cat.js';
import {createOrb,createSky} from './sky.js';

const assetBase=new URL('../../shared/',import.meta.url);
export function createEvent({T,root,world,win,travel,overlay,marks,puzzled,signal}){
 const group=new T.Group();
 const castRoot=new T.Group();
 group.add(castRoot);
 let low,react,mix,clip,cat,sky,orb,caption,captionPosition;
 let flash,theme,themeReady,disposed=false;
 const rig=new Map();
 const at=name=>rig.get(name),V=T.Vector3,pi=Math.PI;
 const sm=(a,b,x)=>T.MathUtils.smoothstep(x,a,b),sat=x=>T.MathUtils.clamp(x,0,1);
 const tint=new T.Color(),warmWhite=new T.Color(0xfff6d9);
 function prepareAudio({sound=true,music=true}={}){
   if(sound&&!flash){
    const decoder=new win.OfflineAudioContext(1,1,48000);
    flash=decodeEventAudio(decoder,new URL('lab-flash.webm',assetBase),signal);
   }
   if(music&&!theme){
    theme=registerScore(signal,new win.Audio());
    theme.preload='auto';theme.src=new URL('./men-in-black.webm',import.meta.url).href;
    themeReady=waitForMedia(theme,signal,'Could not load Agents score');
   }
   return Promise.all([sound&&flash,music&&themeReady]);
 }
 async function prepare(options){
   await Promise.all([prepareScene(),prepareCat(),prepareAudio(options)]);
   signal.throwIfAborted();
   // At this cue the saucer, beam, and floor dot are all visible for shader warmup.
   sky.frame(36);
   await world.compileEvent(group);
   signal.throwIfAborted();
   sky.frame(0);
   sky.root.visible=false;
   orb.root.visible=false;
 }
 let turbine,aperture;
 async function instrument(file,attach){
   const model=await loadEventModel(new URL(file,import.meta.url),signal,'Observatory '+file);
   if(signal.aborted||disposed){disposeOwned(model);signal.throwIfAborted();return}
   attach(model);
 }
 async function prepareCat(){
   const loaded=await loadCat(T,signal);
   if(signal.aborted){loaded.dispose();signal.throwIfAborted()}
   cat=loaded;borrowPerch();
   castRoot.add(cat.root);
   sky=createSky(T);
   sky.root.position.copy(observatory);
   group.add(sky.root);
   orb=createOrb(T);
   group.add(orb.root);
   const catLight=new T.PointLight(0xffd5a1,4.2,3.5,2);
   catLight.position.set(.65,1.3,.8);
   cat.root.add(catLight);
   await Promise.all([
    instrument('./collector.glb',model=>{
      sky.root.getObjectByName('Collector').add(model);
      turbine=model.getObjectByName('Turbine');aperture=model.getObjectByName('Aperture');
    }),
    instrument('./star-chart.glb',model=>{
      const sibling=model.clone();
      for(const [i,piece] of [model,sibling].entries()){
        piece.position.set(i?3.18:-3.18,0,-2.1);
        piece.rotation.y=i?-.42:.42;
        const feet=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x020710,transparent:true,opacity:.57,depthWrite:false}));
        feet.scale.set(.91,.47,1);feet.rotation.x=-Math.PI/2;feet.position.y=.009;
        piece.add(feet);
        sky.root.add(piece);
      }
    })
   ]);
   const blueLight=new T.PointLight(0x9aaffe,2.6,2.8,2);
   blueLight.position.set(-.65,.8,-.55);
   cat.root.add(blueLight);
 }
 async function prepareScene(){
   const g=await loadEventGltf(new URL('double-exposure.glb',assetBase),signal,'Agents');
   if(signal.aborted){disposeOwned(...g.scenes);signal.throwIfAborted()}
   castRoot.add(g.scene);
   const replacedMaterials=new Set();
   g.scene.traverse(o=>{
    if(o.name)rig.set(o.name,o);
    if(!o.isMesh)return;
    replacedMaterials.add(o.material);
    const color=o.material.color.clone();
    const mat=new T.MeshBasicMaterial({color});
    const chrome=o.material.metalness>.8,glass=o.name.startsWith('Obsidian');
    mat.side=T.DoubleSide;
    mat.customProgramCacheKey=()=>chrome?'chrome':glass?'glass':'suit';
    mat.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 agentNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nagentNormal=normalize(normalMatrix*normal);');
     shader.fragmentShader='varying vec3 agentNormal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 n=normalize(agentNormal);if(n.z<0.)n=-n;
      float key=max(0.,dot(n,normalize(vec3(-.48,.82,.68))));
      float rim=pow(1.-abs(n.z),3.);
      diffuseColor.rgb*=vec3(.48,.46,.54)+key*vec3(.86,.74,.62);
      diffuseColor.rgb+=rim*vec3(.041,.062,.099)+.019*pow(key,22.);
      ${chrome||glass?`vec3 r=reflect(vec3(0.,0.,-1.),n);
      float strip=pow(max(0.,1.-abs(r.x+.53)),8.)+pow(max(0.,1.-abs(r.x-.83)),12.);
      float skylight=smoothstep(.18,.23,r.y)*(1.-smoothstep(.42,.92,r.y));
      ${chrome?'diffuseColor.rgb=diffuseColor.rgb*(.25+.45*skylight)+vec3(.85,.92,1.)*strip+.32*pow(abs(r.y),8.);':'diffuseColor.rgb=vec3(.003,.005,.009)+vec3(.035,.062,.101)*skylight+vec3(.18,.25,.32)*strip*skylight;'}`:''}
     `);
    };
    const skin=/^(KaySkin|JaySkin)/.test(o.name),hair=/^(KaySweep|JayCrop)/.test(o.name),kay=o.name.startsWith('Kay');
    if(skin||hair){
     mat.customProgramCacheKey=()=>o.name;
     const base=mat.onBeforeCompile;
     mat.onBeforeCompile=shader=>{
      base(shader);
      shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;');
      shader.fragmentShader='varying vec3 localP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 p=localP;float x=abs(p.x),y=p.y;
       float grain=fract(sin(dot(floor(p*490.),vec3(24.76,83.2,97.3)))*618.34);
       float sideLight=max(0.,dot(n,normalize(vec3(-.58,.62,.62))));
       ${skin?`
       float stress=smoothstep(.11,.198,p.z);
       float lip=y+.16+.012*pow(x/.095,2.)-.002*sin(91.*x);
       float mouth=exp(-pow(abs(lip)/.018,2.)-pow(x/.078,4.));
       float eye=exp(-pow(abs(x-.106)/.072,2.)-pow(abs(y)/.043,2.));
       float nose=${kay?'exp(-pow(abs(x-.035)/.014,2.)-pow(abs(y+.099)/.006,2.))':'.49*exp(-pow(abs(x-.044)/.019,2.)-pow(abs(y+.103)/.005,2.))'};
       float stubble=(1.-smoothstep(-.25,-.10,y));
       outgoingLight*=.80+.26*sideLight+.064*grain;
       outgoingLight*=1.-stress*(.37*eye+.77*nose+.14*stubble);
       outgoingLight=mix(outgoingLight,outgoingLight*vec3(.79,.42,.46),stress*mouth);
       outgoingLight*=1.-stress*.8*exp(-pow(abs(lip)/.0035,2.)-pow(x/.089,6.));
       ${kay?`outgoingLight*=1.-.16*stress*exp(-pow(abs(x-.079+.48*(y+.1))/.009,2.)-pow(abs(y+.145)/.056,2.));`:
       `float mustache=exp(-pow(abs(y+.129+.016*pow(x/.088,2.))/.011,2.)-pow(x/.089,8.));
       outgoingLight*=1.-stress*mustache*(.68+.13*grain);`}
       `:`
       ${kay?`
       float f=atan(p.x,y-.075)+.25*p.z+.19*sin(6.*p.z);
       f+=.056*sin(f*6.+p.z*3.);
       float locks=.44+.08*sin(f*84.)+.14*sin(f*176.+sin(f*33.))+.10*sin(338.*f)+.14*grain;
       float grey=.17+.42*smoothstep(.115,.24,x)+.12*smoothstep(.25,.352,y);
       outgoingLight=vec3(.94,.94,1.)*(.02+grey*locks*.46)*(.44+sideLight*.8+rim*.45);
       `:`outgoingLight=vec3(.91,.84,.89)*(.004+grain*.021+pow(grain,6.)*.048)*(.44+sideLight+rim*.8);`}
       `}
       #include <opaque_fragment>`);
     }
    }
    o.material=mat;
   });
   for(const name of ['Ace','Rook','Pulse','AceShades','RookShades','FlashUnit']){
    if(!at(name))throw Error('Missing '+name);
   }
   disposeOwned(...replacedMaterials);
   if(g.animations.length){
    mix=new T.AnimationMixer(g.scene);
    clip=mix.clipAction(g.animations[0]);
    clip.setLoop(T.LoopOnce,1);
    clip.clampWhenFinished=true;
   }
   for(const name of ['Ace','Rook','Orion']){
    const shade=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({
     color:0x09040a,transparent:true,opacity:name==='Orion'?.45:.51,depthWrite:false
    }));
    shade.rotation.x=-pi/2;
    shade.scale.set(name==='Orion'?.34:.43,name==='Orion'?.43:.28,1);
    shade.name=name+'Shadow';
    castRoot.add(shade);
    rig.set(shade.name,shade);
   }
 }

 // Borrow the lobby's static meshes for a closing shot without changing room routing.
 const homeSet=new T.Group(),homeSpot=new V(12.398,1.254,7.898);
 homeSet.position.y=-95;
 function borrowPerch(){
  if(!world.lobbyRoot)return;
  const area=new T.Box3(new V(6,-.2,1),new V(14,4,9));
  const box=new T.Box3();
  world.lobbyRoot.updateWorldMatrix(true,true);
  function collect(o){
   if(!o.visible||o.name==='OrionPerch')return;
   if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.geometry.attributes.position){
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    if(box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(area)){
     const copy=new T.Mesh(o.geometry,o.material);
     copy.matrixAutoUpdate=false;copy.matrix.copy(o.matrixWorld);
     copy.renderOrder=o.renderOrder;homeSet.add(copy);
    }
   }
   for(const child of o.children)collect(child);
  }
  for(const child of world.lobbyRoot.children)collect(child);
  homeSet.visible=false;group.add(homeSet);
 }
 const observatory=new V(0,-46,0);
 const galaxyCloseup=new V(0,-37,36);
 const route=new T.CatmullRomCurve3([
  [1.45,0,24],[1.45,0,15],[1.45,0,10.5],[2.1,0,9.65],
  [2.1,.11,9.2],[1.35,.11,7.55],[1.35,.22,7.24],[1.65,.22,6.05],
  [1.65,.327,5.8],[1.65,.327,4.45],[1.94,.327,4.15],[3.15,.327,4.15],
  [3.475,.327,3.82],[3.475,.327,1.85],[3.86,.327,1.57],[10.12,.327,1.57]
 ].map(p=>new V(...p)));
 const len=route.getLength(),point=d=>route.getPointAt(sat(d/len));
 const direction=d=>{
  const v=route.getTangentAt(sat(d/len));
  return Math.atan2(v.x,v.z);
 };
 const facing=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
 const turn=(from,to,amount)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*amount;
 const lerp=T.MathUtils.lerp;
 const vec=(x,y,z)=>new V(x,y,z);
 const catEnd=len-.83,guestMark=len-7.5;
 const catPosition=new V(),roomOrigin=new V(),orbPosition=new V();
 const pulse=(start,rise,fall,end,t)=>sm(start,rise,t)*(1-sm(fall,end,t));

 // Travel at walking speed between short ease-in and ease-out ramps.
 function pace(start,end,t){
  const u=sat((t-start)/(end-start)),ramp=.12,scale=1/(1-ramp);
  if(u<ramp)return u*u/(2*ramp)*scale;
  if(u>1-ramp)return 1-(1-u)**2/(2*ramp)*scale;
  return (u-ramp/2)*scale;
 }

 function placeCat(t,inSky){
  const actor=cat.root;
  let d=0,angle=0,mode='walk',poseTime=t,cycles=0,stride=.4;
  let seated=0,watch=0,blend=1;
  if(inSky){
   const v=t-35;
   const dot=sm(36.72,41.08,v);
   const advance=pace(3.2,6.6,v);
   const pounce=sm(40.82,41.68,v);
   catPosition.set(1.73*dot+.31*pounce,0,lerp(1.82,0,advance)+.12*Math.sin(pi*dot));
   angle=v<35.8?turn(pi,.15,sm(6.1,7.4,v)):turn(.15,pi/2,sm(35.8,36.5,v));
   stride=.29;
   cycles=(1.82*advance+1.73*dot)/stride;
   seated=Math.max(1-sm(2.65,3.24,v),pulse(19.45,20.18,25.58,26.22,v),sm(41.63,42.26,v));
   watch=Math.max(pulse(6.43,7.18,19.3,19.98,v),pulse(25.66,26.38,35.54,36,v));
   if(v<3.2)mode='sit';
   else if(v<6.6)mode='walk';
   else if(v<20)mode='look';
   else if(v<26)mode='sit';
   else if(v<35.8)mode='look';
   else if(v<40.82)mode='walk';
   else if(v<41.68){mode='jump';poseTime=v-40.82}
   else mode='sit';
   if(mode==='walk')blend=Math.max(pulse(3.2,3.62,6.18,6.6,v),pulse(35.8,36.6,40.7,40.82,v));
   if(v>=41.68)angle=turn(angle,-.7,sm(41.68,42.55,v));
  }else{
   const into=pace(0,8.1,t),onward=pace(10.75,17.9,t),out=pace(97.8,114.05,t);
   d=lerp(5.3,guestMark,into);
   d=lerp(d,catEnd,onward);
   d=lerp(d,0,out);
   cycles=(t>=97.8?2*catEnd-d:d)/stride;
   catPosition.copy(point(d));
   // The nearest row stays seated while Orion investigates the end of the aisle.
   catPosition.x+=.24*pulse(7.6,8.5,10.25,11.2,t);
   catPosition.z=lerp(catPosition.z,1.57,pulse(17.4,18.3,97.5,100.3,t));
   angle=direction(d);
   if(t>=7.6&&t<11.2)angle=turn(angle,.96,pulse(7.6,8.5,10.25,11.2,t));
   if(t>=17.4&&t<99.1)angle=turn(angle,.1,pulse(17.4,18.5,97.4,99.1,t));
   if(t>=97.4)angle=turn(angle,direction(d)+pi,sm(97.4,99.05,t));
   if(t>=8.1&&t<10.75)mode='look';
   if(t>=17.9&&t<97.8)mode='sit';
   if(t>=25.9&&t<29.2)mode='look';
   if(t>=93.65&&t<96.7)mode='groom';
   seated=pulse(17.55,18.45,97.37,98.12,t);
   watch=Math.max(pulse(7.8,8.4,10.45,10.98,t),pulse(25.62,26.32,28.92,29.68,t));
   if(mode==='walk')blend=Math.max(pulse(-.4,.36,7.76,8.1,t),
    pulse(10.75,11.16,17.43,17.9,t),pulse(97.8,98.29,113.72,114.05,t));
   if(mode==='groom')blend=pulse(93.65,94.12,96.18,96.7,t);
  }
  actor.position.copy(catPosition);
  actor.rotation.y=angle;
  actor.visible=t<114.05;
  cat.pose(poseTime,mode,{cycles,stride,blend,seated,watch});
  shadow('Orion',actor,catPosition.y);
  return inSky?0:doorAt(catPosition);
 }

 function doorAt(p){
  return (1-sm(.35,2.3,Math.abs(p.z-14.868)))*(1-sm(2.5,3,p.x));
 }
 function shadow(name,actor,y){
  const shade=at(name+'Shadow');
  shade.visible=actor.visible;
  shade.position.copy(actor.position);
  shade.position.y=y+.018;
  shade.rotation.z=-actor.rotation.y;
 }

 function placeAgent(t,inSky,k,i){
  const actor=at(k),end=len-(i?0:1.44),start=11.4+i*.77,depart=95.2+i*.86;
  const progress=pace(start,start+12.9,t),exit=pace(depart,depart+15.35,t);
  const distance=end*(progress-exit);
  const walking=Math.max(pulse(start,start+.72,start+12.15,start+12.9,t),
   pulse(depart,depart+.7,depart+14.7,depart+15.35,t));
  let stride=walking,phase=distance*4.3,yaw=direction(distance);
  const sign=i?1:-1;
  if(inSky){
   const v=t-35,enter=pace(.25+i*.75,4.9+i*.6,v);
   const mark=vec(i?2.66:-1.45,0,i?-.62:.15);
   actor.position.set(lerp(sign*2.8,mark.x,enter),0,lerp(2.35-i*.37,mark.z,enter));
   yaw=turn(facing(actor.position,mark),i?-.43:.34,sm(3.6,5.6,v));
   stride=pulse(.25+i*.75,1+i*.75,4.45+i*.6,4.9+i*.6,v);
   phase=enter*12;
  }else{
   actor.position.copy(point(distance));
   actor.position.z+=.14*sm(.88,1,progress)*(1-sm(0,.16,exit));
   const checkCat=pulse(.88,1,1,1.1,progress)*(1-sm(0,.09,exit));
   yaw=turn(yaw,i?-.64:.92,checkCat);
   yaw=turn(yaw,i?-.17:.09,pulse(82.2,85.7,94.2,95.55,t));
   yaw=turn(yaw,direction(distance)+pi,sm(depart-.5,depart+.7,t));
  }
  actor.visible=inSky||(t>=start&&t<depart+15.35);
  const ground=actor.position.y;
  actor.position.y+=.037*Math.abs(Math.sin(phase))*stride;
  actor.rotation.y=yaw;
  shadow(k,actor,ground);

  // The original glasses handoff and flash poses follow the investigation.
  const cue=t-76;
  const raise=pulse(10.26+i*.18,11.14+i*.18,11.91+i*.18,12.62+i*.18,cue);
  const slide=sm(11.17+i*.18,11.77+i*.18,cue);
  const aim=i?0:pulse(12.53,13.6,15.46,16.55,cue);
  const step=Math.sin(phase)*stride;
  const dome=inSky?pulse(40.6,46.5,64.7,72,t):0;
  const studying=inSky?pulse(60.5,63,68,71.8,t):pulse(20,24,32.8,34.5,t);
  at(k+'Body').rotation.y=step*.072;
  const head=at(k+'Head');
  head.rotation.y=sign*(.2*studying+.09*Math.sin(t*1.64))*(1-raise);
  head.rotation.x=.13*raise-.07*aim+(i?.09:-.025)+.28*studying-.61*dome;
  const shades=at(k+'Shades');
  shades.position.set(0,.224-.225*slide,.036*(1-slide)+.045*Math.sin(slide*pi));
  const indicate=i===0&&inSky?pulse(52.7,54.5,57,58.6,t):0;
  for(const side of ['L','R']){
   const sideSign=side==='L'?-1:1,bend=side==='L'?raise:0;
   const reach=side==='R'?aim:0,pointUp=side==='R'?indicate:0;
   at(k+'Leg'+side).rotation.x=.45*step*sideSign;
   at(k+'Knee'+side).rotation.x=.55*Math.max(0,sideSign*Math.cos(phase))*stride;
   at(k+'Arm'+side).rotation.set(
    -step*sideSign*.41-bend*(2.44-.51*slide)-1.155*reach-1.78*pointUp,0,sideSign*(.065+.23*bend));
   at(k+'Elbow'+side).rotation.set(-.13-bend*(.52+.33*slide)-.285*reach-.45*pointUp,0,0);
  }
  if(raise>0)reachForShades(k,raise);
  return inSky||!actor.visible?0:doorAt(actor.position);
 }

 function reachForShades(name,amount){
  const upper=at(name+'ArmL'),fore=at(name+'ElbowL'),body=at(name+'Body');
  const goal=body.worldToLocal(at(name+'Shades').localToWorld(vec(-.236,.02,.255)));
  const reach=goal.sub(upper.position),distance=T.MathUtils.clamp(reach.length(),.09,.517);
  reach.normalize();
  const pole=vec(-.78,-.44,.8);
  pole.addScaledVector(reach,-pole.dot(reach)).normalize();
  const along=(distance**2+.218**2-.30**2)/(2*distance);
  const joint=reach.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,.218**2-along**2)));
  const down=vec(0,-1,0);
  const upperRotation=new T.Quaternion().setFromUnitVectors(down,joint.clone().normalize());
  const foreRotation=new T.Quaternion().setFromUnitVectors(down,reach.multiplyScalar(distance).sub(joint).normalize());
  upper.quaternion.slerp(upperRotation,amount);
  fore.quaternion.slerp(upperRotation.clone().invert().multiply(foreRotation),amount);
 }

 function camera(t,s,inSky){
  const a=at('Ace').position,r=at('Rook').position;
  const pair=a.clone().lerp(r,.5).add(vec(0,.92,0));
  let focus,eye,fov,amount=1,zoom=1;
  if(t<5.2){
   focus=catPosition.clone().add(vec(0,.33,0));
   eye=focus.clone().add(vec(.13,.48,-2.85));
   amount=sm(0,1.8,t);
   zoom=amount;
   fov=39;
  }else if(t<9.2){
   focus=catPosition.clone().add(vec(0,.38,-.5));
   eye=catPosition.clone().add(vec(-.31,1.17,2.35));
   fov=43;
  }else if(t<12.5){
   focus=catPosition.clone().add(vec(.45,.38,0));
   eye=vec(4.12,.96,2.65);
   fov=38;
  }else if(t<18.2){
   focus=a.clone().lerp(r,.34).add(vec(0,1.17,0));
   eye=a.clone().add(vec(0,1.51,-2.78));
   fov=44;
  }else if(t<20.35){
   focus=pair;
   eye=vec(2.38,1.79,2.18);
   fov=49;
  }else if(t<24.35){
   focus=pair;
   eye=a.clone().add(vec(2.34,1.67,-1.03));
   fov=55;
  }else if(t<26.4){
   focus=vec(9.37,1.11,1.63);
   eye=vec(9.32,2.2,3.48);
   fov=48;
  }else if(t<30.85){
   const push=sm(26.4,30.42,t);
   focus=vec(9.37,1.11,1.63).lerp(orbPosition,push);
   const toward=orbPosition.clone().add(vec(.01,-.014,.11));
   eye=vec(9.32,2.2,3.48).lerp(toward,push);
   fov=lerp(48,28,push);
  }else if(t<35){
   const push=sm(31.3,34.76,t);
   focus=galaxyCloseup.clone();
   eye=galaxyCloseup.clone().add(vec(.16,0,lerp(4.85,1.27,push)));
   fov=lerp(28,36,push);
  }else if(inSky){
   const v=t-35;
   if(v>=4.46&&v<6.36){
    // The dial signals the dome motors. Look across it toward the shutter.
    focus=vec(-3.18,.75,-2.1);
    eye=vec(-1.88,1.38,-.13).lerp(vec(-2.3,1.19,-.24),sm(4.46,6.36,v));
    fov=44;
   }else if(v<6){
    focus=vec(0,.7,.12);
    eye=vec(-2.65,2.65,5.85).lerp(vec(-.95,2.3,5.38),sm(0,6,v));
    fov=49;
   }else if(v<14){
    const reveal=sm(6.6,13.6,v);
    focus=vec(0,.94,-.2).lerp(vec(.05,4.73,-1.15),reveal);
    eye=vec(-.95,2.3,5.38).lerp(vec(-.22,2,5.09),reveal);
    fov=lerp(48,58,reveal);
   }else if(v<25.5){
    focus=vec(-.26,4.05,-.85);
    eye=vec(.15,2.8,7.5).lerp(vec(2.35,2.65,7.56),sm(15,25,v));
    fov=60;
   }else if(v<34.7){
    const down=sm(28,32,v);
    focus=vec(0,4.05,-.6).lerp(vec(.04,.62,.1),down);
    eye=vec(2.35,2.65,7.56).lerp(vec(1.2,1.17,4.6),down);
    fov=lerp(59,43,down);
   }else if(v<42.05){
    focus=vec(.4+.35*catPosition.x,.82,0);
    eye=vec(.24+catPosition.x*.45,1.61,4.24);
    fov=46;
   }else{
    focus=vec(.25,.72,.15);
    eye=vec(-.45,2.15,5.2);
    fov=47;
   }
   focus.add(observatory);
   eye.add(observatory);
  }else if(t<85.7){
   focus=vec(9.37,1.14,1.63);
   eye=vec(9.32,2.28,3.57);
   fov=46;
  }else if(t<92.3){
   const push=sm(88.4,90.75,t);
   focus=vec(9.35,1.437,1.71).lerp(vec(8.98,1.507,1.77),push);
   eye=vec(9.36,1.867,4.62).lerp(vec(8.9,1.637,3.14),push);
   fov=lerp(38,30,push);
  }else if(t<94.6){
   focus=vec(8.6,.89,6.8);
   eye=vec(8.12,1.56,1.97);
   fov=51;
  }else if(t<102.7){
   focus=pair.lerp(catPosition.clone().add(vec(0,.36,0)),sm(98.4,101.5,t));
   eye=focus.clone().add(vec(-.94,1.83,1.65));
   fov=48;
  }else if(t<109.3){
   focus=catPosition.clone().add(vec(0,.48,.38));
   eye=catPosition.clone().add(vec(0,1.04,-2.22));
   fov=45;
  }else{
   focus=catPosition.clone().add(vec(.05,.37,-.17));
   eye=catPosition.clone().add(vec(.48,.82,2.12));
   fov=42;
   amount=1-sm(112.5,114.85,t);
   zoom=amount;
  }
  travel(s,focus,eye,fov,amount,zoom);
 }

 const captionPositions={
  lowerCenter:{top:'',bottom:'9%',insetInline:'14%',textAlign:'center'},
  upperLeft:{top:'9%',bottom:'',insetInline:'9% 14%',textAlign:'left'}
 };
 const script=[
  [14,16.4,'Ace','You called me in for a cat?'],
  [16.65,19.5,'Rook','He’s carrying a missing galaxy.'],
  [23.15,25.72,'Ace','You let him wear it?'],
  [26.45,29.35,'Rook','We tried a leash.'],
  [36.4,39.35,'Ace','This wasn’t on the floor plan.'],
  [47.7,50.65,'Rook','Neither was the sky.','upperLeft'],
  [54.45,57.83,'Ace','Is that your ride?','upperLeft'],
  [63.3,66.45,'Rook','I think it’s his.','upperLeft'],
  [73.6,76.55,'Ace','Interstellar technology.'],
  [77.05,79.22,'Rook','Still a red dot.'],
  [82.2,85.23,'Ace','What do we tell the room?'],
  [85.5,88.13,'Rook','The cat was the projectionist.'],
  [94.8,97.62,'Ace','Should we write this up?'],
  [98.2,101.3,'Rook','Only if he signs it.']
 ];
 function subtitles(t){
  const line=script.find(([start,end])=>t>=start&&t<end);
  const content=line?(line[2]==='Ace'?'J':'K')+': '+line[3]:'';
  if(caption.textContent!==content)caption.textContent=content;
  const position=line?.[4]??'lowerCenter';
  if(captionPosition!==position){
   Object.assign(caption.style,captionPositions[position]);
   captionPosition=position;
  }
  caption.style.opacity=line?String(pulse(line[0],line[0]+.14,line[1]-.12,line[1],t)):'0';
 }

 function frame(t,s){
  const inSky=t>=35&&t<80,local=t-35;
  castRoot.position.copy(inSky?observatory:roomOrigin);
  sky.root.visible=inSky;
  if(inSky){
    sky.frame(local);
    if(turbine)turbine.rotation.y=-local*.51-2*sm(26,33,local);
    if(aperture)aperture.position.y=-.11*pulse(25,27,35,37,local);
  }

  const door=Math.max(placeCat(t,inSky),placeAgent(t,inSky,'Ace',0),placeAgent(t,inSky,'Rook',1));
  s.door=Math.max(s.door||0,1.48*door);
  if(t>=26.4&&t<30.85){
   cat.orb.localToWorld(orbPosition.set(0,-.006,.004));
   group.worldToLocal(orbPosition);
  }
  orb.root.visible=t>=30.85&&t<35;
  if(orb.root.visible){
   orb.root.position.copy(galaxyCloseup);
   orb.frame(t);
  }
  const flashLevel=pulse(90.77,90.91,91.05,92.16,t);
  const veil=Math.max(
   pulse(30.69,30.83,30.89,31.18,t)*.43,
   pulse(33.9,34.98,35.05,35.94,t),
   pulse(79.05,79.95,80.06,80.95,t));
  overlay.style.opacity=String(Math.max(flashLevel*(low?.26:1),veil));
  overlay.style.background=flashLevel>0?
   'radial-gradient(ellipse at 51% 55%,#fff 34%,#f5fcff 69%,#bedfff 100%)':
   'radial-gradient(ellipse at 50% 47%,#061127,#050914 59%,#020308 100%)';
  if(t>=90.48&&clip){
   if(!clip.isRunning()&&!clip.paused)clip.play();
   mix.setTime(Math.min(.76,t-90.48));
  }
  at('Pulse').material.color.copy(tint.setHex(0xff4338)).lerp(warmWhite,sm(90.77,90.92,t));
  if(t>=92.94&&react){react();puzzled();react=null}
  subtitles(t);
  homeSet.visible=t>=111.2&&homeSet.children.length>0;
  if(homeSet.visible){
   const v=t-111.2;
   const landing=sm(.06,.83,v);
   const spot=homeSpot.clone().add(homeSet.position);
   const actor=cat.root;
   actor.visible=true;
   actor.scale.setScalar(1.32);
   actor.position.copy(spot);
   actor.position.x+=.62*(1-landing);
   actor.position.y-=.88*(1-landing);
   actor.rotation.y=lerp(-1.48,.42,sm(.78,1.75,v));
   cat.pose(v,v<.86?'jump':'sit',{blend:v<.86?1:sm(1.36,1.98,v)});
   const shade=at('OrionShadow');
   shade.visible=v>.69;shade.position.copy(spot);shade.position.y+=.004;
   shade.scale.set(.21,.31,1);
   const focus=spot.clone().add(vec(.06,.19,0));
   travel(s,focus,spot.clone().add(vec(1.03,.88,1.15)),45,1,1);
   const fade=sm(114.38,114.94,t);
   overlay.style.opacity=String(fade);
   overlay.style.background='#090811';
  }else camera(t,s,inSky);
 }

 function status(t){
  if(t<11.4)return 'Orion in the auditorium';
  if(t<26.4)return 'Agents on the trail';
  if(t<35)return 'Galaxy on the collar';
  if(t<54)return 'Observatory';
  if(t<71)return 'Visitors overhead';
  if(t<80)return 'Orion investigates';
  if(t<86)return 'Back in the auditorium';
  if(t<90.9)return 'Glasses on';
  if(t<94.6)return 'Audience reaction';
  return t>=111.2?'Home in the lobby':'Exit through the tunnel';
 }

 return {prepare,duration:115,frame,status,async begin(o){
   const [effect]=await prepareAudio(o);
   signal.throwIfAborted();
   root.add(group);
   low=o.soft;
   react=o.react;
   clip?.reset();
   overlay.style.display='block';
   caption=win.document.createElement('div');
   caption.style.cssText='position:absolute;white-space:normal;color:#f7f7f9;font:600 31px/1.35 Arial,sans-serif;text-shadow:0 2px 5px #000,0 1px 16px #000;pointer-events:none;opacity:0';
   captionPosition='lowerCenter';
   Object.assign(caption.style,captionPositions[captionPosition]);
   marks.append(caption);
   if(o.sound||o.music)score(effect,o.music?theme:null);
  },close(){
   react=null;
   caption?.remove();
   group.removeFromParent();
   mix?.stopAllAction();
  },dispose(){
   if(disposed)return;
   disposed=true;
   releaseMedia(theme);
   theme=themeReady=flash=null;
   if(mix){mix.stopAllAction();mix.uncacheRoot(mix.getRoot());mix=clip=null}
   caption?.remove();
   for(const asset of [orb,sky,cat])asset?.root.removeFromParent();
   try{cat?.dispose()}finally{
    try{sky?.dispose()}finally{
     try{orb?.dispose()}finally{homeSet.removeFromParent();homeSet.clear();disposeOwned(group);group.clear()}
    }
   }
 }};
}
