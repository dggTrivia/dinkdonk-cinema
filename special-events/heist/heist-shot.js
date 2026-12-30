import {createVent} from './heist-vent.js';
import {createVault} from './heist-vault.js';
import {createLoot} from './heist-loot.js';
import {portrait} from './heist-face.js';
import {createSweat} from './heist-drop.js';

export const length=70;
const extraction=64.5;
const transform=58.35;
export const beats=[[0,'Inside the duct'],[7,'The grate'],[12,'Looking down'],[18,'The prize'],[22,'Descent'],[29,'An unexpected visitor'],[35,'The slip'],[37,'Close call'],[44,'A bead of sweat'],[51,'Safe again'],[55,'Golden Glorp'],[61,'Extraction']];
export async function shoot(T,win,cast,width=1280){
  const [lead,second,gold]=await Promise.all([...cast.map(w=>portrait(T,win,w.kernelFace||w.emName)),portrait(T,win,'glorp',true)]);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
  renderer.setSize(width,width*9/16,false);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,16/9,.012,55);
  const V=T.Vector3,pi=Math.PI,clamp=x=>Math.max(0,Math.min(1,x));
  const vent=createVent(T),vault=createVault(T),loot=createLoot(T,gold.map);
  const shaft=mesh(vault.group,new T.PlaneGeometry(1.7,1.7),new T.MeshBasicMaterial({color:0x10151c,side:T.DoubleSide}),0,6.2,0);shaft.rotation.x=pi/2;
  const actors=new T.Group();
  scene.background=new T.Color(0x101723);
  vent.group.position.y=5.2;
  scene.add(vault.group,vent.group,actors);actors.add(loot.group);
  function mesh(p,geo,color,x=0,y=0,z=0){
    const o=new T.Mesh(geo,typeof color==='number'?new T.MeshStandardMaterial({color}):color);
    p.add(o);o.position.set(x,y,z);return o;
  }
  function card(parent,face,size){
    return mesh(parent,new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:face.map,alphaTest:.14,side:T.DoubleSide}));
  }
  const face=card(actors,lead,.64),helper=card(scene,second,.58);
  const originalFace=face.material;
  const sweat=createSweat(T,lead);
  sweat.mesh.renderOrder=3;
  actors.add(sweat.mesh);
  const up=new V(0,1,0);
  const cablePose=new T.Object3D(),cableDelta=new V();
  function makeCable(radius,dark,highlight,count){
    const geometry=new T.CylinderGeometry(radius,radius,1,8,1,true);
    const normals=geometry.attributes.normal,colors=[];
    const core=new T.Color(dark),edge=new T.Color(highlight),tint=new T.Color();
    for(let i=0;i<normals.count;i++){
      tint.copy(core).lerp(edge,Math.pow(Math.max(0,normals.getX(i)*.6+normals.getZ(i)*.8),2));
      colors.push(tint.r,tint.g,tint.b);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const cable=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({vertexColors:true}),count);
    cable.frustumCulled=false;
    cable.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(cable);
    return cable;
  }
  const line=makeCable(.007,0x263045,0x8a9bab,24);
  const wire=makeCable(.015,0x30363d,0xb8c4cd,18);
  const previous=new V(),next=new V();
  function layCable(cable,pointAt){
    pointAt(previous,0);
    for(let i=0;i<cable.count;i++){
      pointAt(next,(i+1)/cable.count);
      cableDelta.subVectors(next,previous);
      cablePose.scale.y=cableDelta.length()+.003;
      cablePose.position.copy(previous).lerp(next,.5);
      cablePose.quaternion.setFromUnitVectors(up,cableDelta.normalize());
      cablePose.updateMatrix();
      cable.setMatrixAt(i,cablePose.matrix);
      previous.copy(next);
    }
    cable.instanceMatrix.needsUpdate=true;
  }
  // Copy world transforms only. The reflection shares geometry, textures and frame timing.
  const mirror=new T.Group(),copies=[];mirror.scale.y=-1;scene.add(mirror);
  actors.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const twin=new T.Mesh(o.geometry,o.material);twin.matrixAutoUpdate=false;mirror.add(twin);copies.push([o,twin])});
  const shadowMap=document.createElement('canvas');shadowMap.width=shadowMap.height=128;
  const ctx=shadowMap.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#101728');grad.addColorStop(.38,'rgba(18,25,46,.73)');grad.addColorStop(1,'rgba(18,25,46,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  const shadowTexture=new T.CanvasTexture(shadowMap);
  function shadow(w,d){const o=mesh(scene,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));
    o.rotation.x=-pi/2;o.renderOrder=4;return o}
  const shade=shadow(.94,.57),base=shadow(.95,.8);
  const contact=shadow(.72,.32),beadShade=shadow(.1,.08);
  const ductShadows=[shadow(.86,.52),shadow(.86,.52)];
  // The glittering portrait change carries back to the existing rare Glorp cell.
  const halo=mesh(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:shade.material.map,transparent:true,depthWrite:false,depthTest:false,
    color:0xffffff,blending:T.AdditiveBlending
  }));
  const radiance=mesh(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:shade.material.map,transparent:true,depthWrite:false,color:0xffffff,blending:T.AdditiveBlending
  }));
  const lamp=document.createElement('canvas');lamp.width=lamp.height=128;
  const pen=lamp.getContext('2d'),light=pen.createRadialGradient(64,64,0,64,64,64);
  for(const [r,col] of [[0,'#fff7e1'],[.16,'#ffd789'],[.47,'#bc66022f'],[1,'#ffac0400']])light.addColorStop(r,col);
  pen.fillStyle=light;pen.fillRect(0,0,128,128);
  halo.material.map=radiance.material.map=new T.CanvasTexture(lamp);
  halo.renderOrder=9;radiance.renderOrder=8;
  const hook=new V(.08,5.28,.28),grip=new V(),attachment=new V(),impact=new V(),behind=new V();
  const goldStart=new V(),goldFinish=new V(),screenRight=new V(),screenUp=new V();
  const fixed=new V(-1.41,0,.25);loot.plinth.position.copy(fixed);base.position.copy(fixed);base.position.y=.004;base.material.opacity=.46;
  function frame(t,portraitTime=t+12){
    const s=(x,y)=>T.MathUtils.smoothstep(t,x,y),span=(x,y)=>clamp((t-x)/(y-x)),pulse=(x,y,z)=>s(x,y)*(1-s(y,z));
    const duct=t<12||t>=29&&t<35.65||t>=36.18&&t<36.47||t>=extraction;
    scene.background.set(duct?0x182432:0xe4eaf3);
    vault.group.visible=!duct;vent.group.visible=duct;
    const shut=s(66.42,67.83);
    vent.update(t,s(7,11)*(1-shut),span(29,36.6));vault.update(t);
    vent.group.traverse(o=>{if(o.isLight)o.visible=duct});
    const run=s(-2,9),panic=pulse(34.87,35.28,35.76)+.44*pulse(36.19,36.42,36.84);
    const step=phase=>Math.abs(Math.sin(t*5.2+phase))*(1-run);
    helper.visible=duct;
    helper.position.set(4.56-3.37*run+.3*panic,5.49+.058*step(1)+.28*panic,-.4+.12*s(29,34));
    const sprint=s(65.62,66.15),flee=s(66.45,67.05);
    if(t>=extraction){
      const hustle=Math.max(0,t-66.46);
      helper.position.set(1.15-.16*pulse(64.5,65.2,65.63)+1.72*hustle*flee,
        5.49+.085*Math.abs(Math.sin(hustle*15))*flee,.02-.46*pulse(64.67,65.8,66.64)-.44*flee);
    }
    lead.update(portraitTime);second.update(portraitTime);
    // Slack starts to run out, then the taut line brakes the last 6%
    // of the fall. Position and velocity match at the braking point.
    const after=Math.max(0,t-36.92),u=span(36.04,36.92),brake=.94;
    const drop=u<brake?u*u/brake:1-(1-u)**2/(1-brake);
    const rebound=.048*(1-Math.cos(12*after))*Math.exp(-4.5*after);
    const tip=s(10.8,13.9)*(1-s(22,27)),escape=s(61.4,65.54);
    const sway=.13*Math.sin(2.25*t)*s(21,26)*(1-s(35,37));
    const hit=Math.max(0,t-transform),transfer=Math.sin(hit*7.8)*Math.exp(-2.05*hit);
    const roll=pi*tip+.075*Math.sin(t*4)*(1-run)+.19*pulse(36,36.55,36.98)
      -.054*Math.sin(after*8)*Math.exp(-2.8*after)+.041*Math.sin(t*3)*(1-s(36,36.9))
      -.235*pulse(56.22,57.8,59.22)-.20*transfer;
    const bottom=t>=36&&t<40.4 ? .64*lead.clearance(roll) : .32;
    const stop=bottom+.012+.014*s(36.92,38)+rebound;
    const close=s(36.04,36.5)*(1-s(39.7,40.4));
    const y=5.525+.065*step(0)-1.39*s(11.3,17)-2.25*s(20,29)
      -(1.885-T.MathUtils.lerp(.385,stop,close))*drop+.126*s(52,55)+5.13*escape+.075*transfer;
    const x=2.89*(1-s(-2,10))+.02+sway-.56*s(52,56)+.54*s(59,62)
      +.076*Math.sin(4.4*after)*Math.exp(-1.35*after)+.14*transfer;
    const head=face.position;
    head.set(x,y,.42*(1-s(6,11)));
    const sweatShot=sweat.update(t,face,roll,head);
    face.visible=!(duct&&t>=29&&t<extraction);
    if(t>=extraction){
      const pop=s(extraction,65.21),settle=s(65.21,65.91),dash=Math.max(0,t-65.79);
      head.set(.08+.32*pop+.64*s(65.12,65.98)+1.66*dash*sprint,
        4.83+1.13*pop-.47*settle+.083*Math.abs(Math.sin(dash*15.5))*sprint,
        .11+.54*s(64.86,65.94)-.21*s(67.08,68.4));
    }
    for(const [i,actor] of [face,helper].entries()){
      const o=ductShadows[i],p=actor.position;
      o.visible=duct&&actor.visible&&(t<extraction||p.x>.82);
      o.position.set(p.x,5.209,p.z);
      const aboveFloor=Math.max(0,p.y-5.46);
      o.scale.setScalar(1+aboveFloor*.8);
      o.material.opacity=(i?.88:.82)*Math.exp(-aboveFloor*3.9)*(i||t>=extraction?1:1-s(5.5,8.6));
    }
    line.visible=!duct&&!(t>=26.4&&t<29||t>=40.4&&t<43.95);
    wire.visible=duct&&t>=8.7&&(t<extraction||t<65.27);
    const release=pulse(35.18,35.64,36.48),jerk=pulse(34.91,35.19,35.59);
    if(wire.visible){
      grip.copy(helper.position);
      grip.x-=.16+.28*s(36.18,36.55);
      grip.y-=.19;
      grip.z+=.25;
      grip.lerp(attachment.set(.46,5.238,.32),release);
      if(t>=extraction)grip.lerp(head,.19*s(extraction,65.14));
      layCable(wire,(point,u)=>{
        point.copy(hook).lerp(grip,u);
        const bend=Math.sin(pi*u);
        point.y+=bend*(.022+.27*jerk-.075*release);
        point.z+=bend*(.25*jerk+.13*release+.058*Math.sin(t*19-4*u)*release);
      });
    }
    const lift=s(55,56.7),pick=span(56.44,transform)**1.56,burst=t>=transform?Math.exp(-3.05*hit):0;
    const prize=loot.prize;
    goldStart.copy(fixed);goldStart.y=.401+.02*Math.sin(t*2)+.16*lift;
    prize.scale.setScalar(1+.27*pick);prize.visible=!duct&&t<transform;
    face.material=t<transform?originalFace:loot.foil;
    shade.position.set(head.x,.002,head.z);shade.material.opacity=.49/(1+Math.max(0,head.y-.25)*4);
    shade.visible=base.visible=!duct;
    contact.visible=!duct&&t>=36.47&&t<61.6;
    contact.position.set(head.x,.003,head.z);
    beadShade.visible=sweat.mesh.visible&&t>=46.05;
    if(beadShade.visible){
      const {point}=sweatShot;
      beadShade.position.set(point.x,.006,point.z);
      beadShade.material.opacity=.84*Math.exp(-Math.max(0,point.y-.029)*10)*sweat.mesh.scale.x;
    }
    // All shots use the same physical stage. Lens moves are evaluated from absolute time for scrubbing.
    function shot(pos,target,fov,roll=0){
      cam.position.set(...pos);cam.up.set(0,1,0);cam.lookAt(...target);cam.rotateZ(roll);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    }
    if(t<6.6)shot([x-2.2+.31*s(0,6.6),5.86,-.58],[x+.18,5.56,.09],39);
    else if(t<12)shot([-.94,6.72,-1.21],[.31,5.39,.04],59-4*s(7,12),.09);
    else if(t<18)shot([-.25,3.01-.67*s(12,18),1.89],[0,4.83-.73*s(12,17),0],42-9*s(12,18));
    else if(t<22)shot([-.9,.47,1.56-.45*s(18,22)],[-1.41,.348,.25],35);
    else if(t<26.4)shot([-3.36,2.1,3.24],[0,y-.13,0],29-9*s(22,26.4),.035);
    else if(t<29)shot([.05+.076*s(26.4,29),5.02,.015],[-.46,.3,.12],36,.85+.26*s(26.4,29));
    else if(t<32.4)shot([-.42+.10*s(29,32.4),5.57,1.26],[1.82,5.43,.18],45);
    else if(t<35.65)shot([-.22+.18*s(32.4,35.65),5.56,1.25],[1.06,5.44,.12],43-6*s(32.4,35.65));
    else if(t<36.18)shot([-2.81+.08*s(35.65,36.18),.26,2.24],[0,1.33,0],32,-.08);
    else if(t<36.47)shot([.06,5.70,1.23],[.91,5.41,.17],41,.09);
    else if(t<40.4){
      const follow=1-s(36.47,36.97),push=s(37.16,40.38);
      shot([-.23+.11*push,.104,2.34-.18*push],[.02,.26+.71*follow,0],27+16*follow-.35*push);
    }
    else if(t<43.95)shot([.015+.13*s(40.4,43.95),4.95-.12*s(40.4,43.95),.07],[-.63,.12,.1],25,-.99+.24*s(40.4,44));
    else if(t<46.33){
      const {point}=sweatShot,push=s(43.95,46.25);
      shot([point.x+.08,point.y+.031,1.22-.13*push],[point.x-.032,point.y-.032,point.z],25-.95*push);
    }
    else if(t<49.06){
      const {point,fall}=sweatShot;
      shot([point.x-.098-.055*fall,point.y+.039,point.z+.82],[point.x-.030,point.y-.043,point.z],24.8-.8*fall,-.024);
    }
    else if(t<50.43){
      const brace=s(49.06,49.52);
      shot([-.10+.13*brace,.60+.05*brace,1.60-.10*brace],[.235,.252,.10],31.5-1.1*brace);
    }
    else if(t<52.85)shot([.54,.46,1.65],[head.x+.026,.31,.069],31-1.2*s(50.43,52.85));
    else if(t<56.7)shot([-1.32+.24*s(52.85,56.7),.54,1.92],[-.85,.415,.14],36-4*s(53,56.7));
    else if(t<61.4)shot([-1.35+.44*s(56.7,60.5),.49+.1*s(56.7,61.4),1.84+.31*s(58,61.4)],[x-.36*(1-pick),.54,0],32);
    else if(t<extraction)shot([-2.88+.22*s(61.4,extraction),.3,2.2],[0,y+.12,0],32);
    else if(t<67.98)shot([-.48+.24*s(65.42,67.98),6.58,1.20],
      [.58+.73*s(65.6,67.98),5.27,.12],62-.8*s(65.6,67.98),.035);
    else shot([7.57-.12*s(68,70),5.80+.08*s(68,70),.86],
      [2.7+.14*s(68,70),5.46,.06],46-2*s(68,70),.02);
    const vaultRoll=t<extraction?roll:-.32*pulse(64.68,65.24,65.95)+.185*Math.sin((t-65.79)*14)*sprint;
    if(!sweatShot){face.quaternion.copy(cam.quaternion);face.rotateZ(vaultRoll)}
    helper.quaternion.copy(cam.quaternion);helper.rotateZ(.074*Math.sin(t*4+.4)-.31*panic+.2*pulse(31,33,34.8));
    if(t>=extraction)helper.rotateZ(.23*pulse(64.85,65.37,66.11)+.17*Math.sin((t-66.46)*15)*flee);
    const prizeRoll=.05*Math.sin(t*2)+.19*Math.sin(pi*pick);
    prize.quaternion.copy(cam.quaternion);prize.rotateZ(prizeRoll);
    screenRight.set(1,0,0).applyQuaternion(cam.quaternion);
    screenUp.set(0,1,0).applyQuaternion(cam.quaternion);
    prize.position.copy(goldStart);
    if(pick>0&&t<transform){
      // Line up the visible portrait edges in the camera plane so the
      // approach actually reaches the flash instead of passing through it.
      const leadEdge=.64*lead.clearance(roll+pi/2);
      const prizeEdge=.39*prize.scale.x*gold.clearance(prizeRoll-pi/2);
      goldFinish.copy(head).addScaledVector(screenRight,-.008-leadEdge-prizeEdge);
      goldFinish.addScaledVector(screenUp,.022);
      prize.position.lerp(goldFinish,pick);
      prize.position.addScaledVector(screenUp,.11*Math.sin(pi*pick));
    }
    if(contact.visible){
      const floor=t<40.4?bottom:.64*(t<transform?lead:gold).floorClearance(face.quaternion);
      contact.material.opacity=.87*Math.exp(-Math.max(0,head.y-floor)*10);
    }
    impact.copy(head).addScaledVector(screenRight,-.28*Math.exp(-4*hit));
    loot.update(t,burst,head,impact,transform);
    // Tuck the line behind the avatar so it never crosses the eyes.
    behind.set(0,0,-.045).applyQuaternion(cam.quaternion);
    if(line.visible){
      attachment.set(sweatShot?-.072:0,sweatShot?.24:.095,-.084).applyQuaternion(face.quaternion).add(head);
      layCable(line,(point,u)=>{
        point.copy(attachment).lerp(hook,u);
        const belly=Math.sin(pi*u);
        const slack=pulse(35.85,36.3,36.91)*.26;
        const ring=.19*Math.exp(-1.85*after)*Math.sin(after*15.6-1.15*u)*s(36.92,37.01);
        point.x+=belly*(slack+ring);
        point.z+=belly*.34*ring;
      });
    }
    const flash=t<transform?0:Math.exp(-7.8*hit);
    for(const o of [halo,radiance]){
      o.visible=o===halo?!duct&&flash>.004:!duct||t>=extraction;
      o.quaternion.copy(cam.quaternion);
    }
    halo.position.copy(impact);halo.scale.setScalar(1.62*flash);halo.material.opacity=flash;
    radiance.position.copy(t<transform?prize.position:head).add(behind);
    radiance.scale.setScalar(.88+.07*Math.sin(t*6)+.54*pick);
    radiance.material.opacity=t<extraction?.78:.43*(1-.66*s(67.2,70));
    actors.updateMatrixWorld(true);mirror.visible=!duct&&cam.position.y<2;
    if(mirror.visible)for(const [o,m] of copies){
      m.visible=true;for(let p=o;p;p=p.parent)if(!p.visible)m.visible=false;
      m.material=o.material;m.matrix.copy(o.matrixWorld);m.matrixWorldNeedsUpdate=true;
    }
    renderer.render(scene,cam);
  }
  function dispose(){
    const shared=new Set([originalFace,lead.map,second.map,gold.map,loot.env]);
    scene.traverse(o=>{if(o.geometry)shared.add(o.geometry);for(const m of [o.material].flat())if(m){shared.add(m);for(const v of Object.values(m))if(v?.isTexture)shared.add(v)}});
    shared.forEach(v=>v?.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  }
  return {canvas:renderer.domElement,renderer,faces:[lead,second,gold],frame,dispose,goldPortrait:gold.map.image.toDataURL()};
}
