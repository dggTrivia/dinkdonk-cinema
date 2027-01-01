import {setBorrowedTextureImage,disposeOwned} from '../../../shared/event-dispose.js';
import {createSheet,H} from './sheet.js';
import {addReverseWalls} from './linings.js';

const PI=Math.PI;
const shoulder=9.83;
const clamp=x=>Math.min(1,Math.max(0,x));
const sm=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
const mix=(a,b,k)=>a+(b-a)*k;
const pulse=(a,b,c,t)=>sm(a,b,t)*(1-sm(b,c,t));
const rebound=(t,d,f)=>t<0?0:Math.sin(f*t)*Math.exp(-d*t);

// All camera points are measured from the seat centre on its own tread.
// In the current GLB the front lip is at -.25 and the next tread starts at -.70.
export function createPaper({T,stage,world,travel,texture,trail}){
  const group=new T.Group(), V=T.Vector3;
  const walls=new T.Group();
  walls.name='Reverse angle';
  group.name='Under Your Seat';
  const origin=group.position;
  const sheet=createSheet(T,texture,trail);
  const page=sheet.mesh;
  group.add(page);
  const cardTexture=new T.Texture();
  cardTexture.colorSpace=T.SRGBColorSpace;
  cardTexture.generateMipmaps=false;
  cardTexture.minFilter=T.LinearFilter;
  const hero=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:cardTexture, transparent:true, alphaTest:.01, side:T.DoubleSide
  }));
  hero.name='Map finder';
  hero.renderOrder=12;
  group.add(hero);

  function floorMark(name,color,order,foot=false){
    const material=new T.ShaderMaterial({
      uniforms:{density:{value:1}, tint:{value:new T.Color(color)}},
      transparent:true,depthWrite:false,
      vertexShader:`
        varying vec2 st;
        void main(){
          st=uv*2.-1.;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader:`
        varying vec2 st;
        uniform float density;
        uniform vec3 tint;
        void main(){
          float a=${foot?`max(1.-smoothstep(.90,1.,length((st-vec2(0.,.31))*vec2(1.3,1.58))),
             1.-smoothstep(.88,1.,length((st-vec2(0.,-.68))*vec2(1.75,3.7))))`:
            'pow(max(0.,1.-dot(st,st)),2.)'};
          gl_FragColor=vec4(tint,a*density);
        }
      `
    });
    const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material);
    mesh.rotation.x=-PI/2;
    mesh.renderOrder=order;
    mesh.name=name;
    group.add(mesh);
    return mesh;
  }
  const pool=floorMark('Paper spill',0xffcb82,2);
  const shade=floorMark('Contact penumbra',0x090202,3);
  const sole=floorMark('Escaped heel',0x160702,4,true);
  const eye=new V(),aim=new V();
  let fov=48,side=1,ratio=1,front=false;
  const normal=new V();
  const look=new T.Matrix4();
  const up=new V(0,1,0);
  const grip=new V(),offset=new V(),offsetZ=new V();
  let anchor=.39;
  function gripHeight(img){
    // Portraits vary in alpha padding. Measure the lowest solid strip near
    // the middle of the very first frame, then hold that anchor through the loop.
    if(!img.getContext)return .39;
    const x=Math.floor(img.width*.34), w=Math.max(1,Math.floor(img.width*.32));
    const d=img.getContext('2d').getImageData(x,0,w,img.height).data;
    for(let y=img.height-1;y>0;y--){
      for(let i=0;i<w;i++)if(d[4*(y*w+i)+3]>100)
        return Math.max(-.18,y/img.height-.546);
    }
    return .39;
  }
  const pose=(x,y,z,fx,fy,fz,angle)=>{
    eye.set(x*side,y,z);aim.set(fx*side,fy,fz);fov=angle;
  };

  async function prepare(signal){
    signal.throwIfAborted();
    const panel=addReverseWalls(T,walls);
    stage.add(group,walls);
    sheet.fold(1,1,0,0,1,0);
    world?.renderer.initTexture(panel);
    // The parent owns the one main-renderer compile pass.
  }
  function begin(cast){
    const {seat,finder}=cast;
    origin.set(seat.u,seat.z/Math.sqrt(5400),seat.v);
    side=seat.u>9.3?-1:1;
    front=!!finder.floor;
    sheet.setRow(seat.row);
  }

  function animatePaper(t,cast){
    const returning=t>=56;
    const bing=cast.variant==='Bing';
    const dance=returning?(bing?pulse(63.99,64.07,64.11,t)+pulse(64.19,64.30,64.34,t):0):
      pulse(1.48,1.74,1.82,t)+pulse(1.84,1.98,2.05,t)+pulse(3.34,3.71,4.23,t);
    // The leading edge emerges first, pulls taut against the support, then lets go.
    const creep=returning?1:sm(.14,1.83,t)+.052*pulse(1.63,1.89,2.12,t);
    const draw=returning?1-sm(60.64,61.72,t):sm(4.82,5.67,t);
    const lift=returning?1-sm(59.96,60.64,t)**2:sm(5.17,6.68,t);
    const release=returning?.065*rebound(t-60.64,8,22):.073*rebound(t-6.33,5.5,16);
    const dip=returning?0:pulse(7.5,8.22,8.98,t);
    const read=returning?1-sm(58.25,59.62,t):sm(8.82,10.47,t);
    const centre=returning?1-sm(56.15,57.17,t):sm(12.09,13.76,t);
    const drag=returning?0:pulse(4.95,5.79,6.12,t);
    const slip=returning?pulse(59.91,60.63,61.6,t):0;
    // Remain a little tented over the lap until the lens reaches the paper.
    const left=returning?sm(58.24,58.94,t):1-sm(9.12,10.74,t);
    const right=returning?clamp(sm(57.2,58.02,t)-.138*pulse(58.02,58.22,58.54,t)):1-sm(10.38,11.93,t);
    const fallAngle=returning?.4*pulse(59.96,60.36,60.68,t):0;
    const twist=(Math.sin(left*PI)-Math.sin(right*PI))*.065;
    const rotX=mix(-PI/2,-.19,lift)+drag*.29-.54*read-fallAngle+twist*.58;
    const low=.006+(H/2)*Math.abs(Math.cos(rotX));
    const y=low+Math.max(0,release)+lift*(.412+.118*read+.024*dip);
    const z=mix(-.087-.132*creep,-.426,draw)-.032*read;
    page.position.set(side*(.017-.043*lift+.032*slip)+twist*.21,y,z);
    page.rotation.set(rotX,(side*(.05+.25*lift-.44*dip)-twist)*(1-centre),
      (side*(.07+.19*slip-.21*dip+.08*drag)+twist)*(1-centre),'YXZ');
    const curl=.008+.041*dance+.031*drag;
    const lamplight=.89+.075*Math.sin(t*3.3)+.045*Math.cos(t*5.75);
    const tent=read*(1-centre);
    // Crease memory leaves a tent after the free edge settles.
    const settleL=returning?0:rebound(t-10.60,5.8,15);
    const settleR=returning?0:rebound(t-11.79,5.2,14);
    sheet.fold(mix((.066-.078*settleL)*tent,1,left),mix((.096-.105*settleR)*tent,1,right),
      curl*(1-lift),1-centre,
      mix(lamplight,1.27,centre),returning?0:sm(6.93,8.69,t));
    shade.position.set(page.position.x,.002,z+.019+.078*tent);
    shade.scale.set(.452+.309*lift+.167*tent,.54+.03*lift,1);
    shade.material.uniforms.density.value=.9-.67*lift+.23*tent;
    pool.position.set(.012,.001,-.372);
    pool.scale.set(.96,.641,1);
    pool.material.uniforms.density.value=.122-.069*lift+.006*Math.cos(t*3);
    sole.visible=!bing&&t>64.55;
    sole.position.set(.015*side,.006,-.474);
    sole.rotation.z=side*(2.8+.57*sm(64.73,65.19,t));
    sole.scale.set(.044,.089,1);
    sole.material.uniforms.density.value=sm(64.55,64.71,t);
    return centre;
  }

  function animateFinder(t,cast){
    const img=cast.portrait(cast.finder.emote);
    hero.visible=!!img&&(t<shoulder||t>=59);
    if(!hero.visible)return;
    if(img!==cardTexture.image){
      setBorrowedTextureImage(cardTexture,img);
      ratio=(img.naturalWidth||img.width)/(img.naturalHeight||img.height);
      anchor=gripHeight(img);
    }else cardTexture.needsUpdate=true;
    const width=Math.min(.587,.467*ratio);
    const height=width/ratio;
    hero.scale.set(width,height,1);
    const late=t>=59;
    const curiosity=late?pulse(60.44,61.32,63.95,t):
      sm(2.43,3.22,t)*(1-sm(5.2,6.34,t));
    const crouch=late?.6*pulse(61.2,62.7,63.65,t):pulse(3.99,5.18,6.15,t);
    const holding=late?1-sm(59.97,60.55,t):sm(5.39,6.59,t);
    const tilt=late?pulse(61.36,62.8,63.61,t):pulse(2.96,3.44,4.1,t);
    const pop=late?0:.12*rebound(t-6.21,4.2,13);
    const y=.565-.08*curiosity-.405*crouch+.14*holding+.5*height+pop;
    hero.position.set(side*(.065*curiosity+.024*holding-.06*tilt),
      y+.006*Math.sin(4.6*t),.012-.344*curiosity-.108*crouch-.184*holding);
    if(front){
      const k=late?sm(63.38,64.04,t):1-sm(.1,2.43,t);
      hero.position.lerp(new V(0,.5*height+.055,-.60),k);
    }
    look.lookAt(eye,aim,up);
    hero.quaternion.setFromRotationMatrix(look);
    hero.rotateZ(side*(.22*tilt-.059*curiosity+.08*holding*Math.sin(3.18*t)));
    // Keep the page in contact until the instant it slips free. The paper
    // occludes the bottom edge of the portrait in the pickup and return.
    const clutch=sm(4.68,5.21,t)*(1-sm(59.95,60.2,t));
    if(clutch){
      grip.set(side*.018,H*.462,0).applyQuaternion(page.quaternion).add(page.position);
      offset.set(0,height*anchor,0).applyQuaternion(hero.quaternion);
      offsetZ.set(0,0,-.055).applyQuaternion(hero.quaternion);
      hero.position.lerp(grip.add(offset).add(offsetZ),.962*clutch);
    }
  }

  function camera(t,centre){
    if(t<2.5){
      const a=sm(0,2.68,t);
      pose(.902-.29*a,.46-.092*a,-.955,0,.455-.026*a,-.139,58);
    }else if(t<4.5||(t>=62&&t<64)){
      const a=t<4.5?sm(2.5,3.5,t):1-sm(63.33,64,t);
      pose(.112,.055,-.656,0,.367-.031*a,-.244,96);
    }else if(t<7){
      const a=sm(5.1,6.84,t);
      pose(.84+.13*a,.175+.31*a,-.591,0,.348+.457*a,-.318,53);
    }else if(t<9){
      pose(.256+.038*Math.sin(t*3),1.018,-1.181,-.017,.79,-.356,57);
    }else if(t<shoulder){
      const cut=sm(9,shoulder,t);
      pose(-.394+.14*cut,.989+.049*cut,-1.21+.016*cut,-.014,.81+.013*cut,-.429,59);
    }else if(t<59){
      // Hold both hinges in frame, then make one unbroken move into the ink.
      // Chase the page normal so its texture meets all four viewport corners.
      const fit=(H/2)/Math.tan(48.8*PI/360);
      const open=t<14?sm(shoulder,12.15,t):1-sm(57.21,59,t);
      const depth=mix(.685,.708,open);
      const offset=(1-centre)*(.065-.114*open);
      aim.copy(page.position);
      normal.set(offset,.048*(1-centre),mix(depth,fit,centre)).applyQuaternion(page.quaternion);
      eye.copy(aim).add(normal);
      fov=48.8;
    }else if(t<62){
      const a=sm(60.03,60.71,t);
      pose(.266+.32*a,1.014-.799*a,-1.17+.55*a,0,.774-.608*a,-.265,57);
    }else{
      pose(.332,.137,-.635,0,.031,-.379,35);
    }
  }

  function frame(t,cast,snapshot){
    walls.visible=group.visible=t<=14||t>=56;
    if(!group.visible)return;
    const centre=animatePaper(t,cast);
    camera(t,centre);
    animateFinder(t,cast);
    const {finder,displaced}=cast;
    snapshot.sprites=snapshot.sprites.filter(o=>{
      if(o.actorKey&&(o.actorKey===finder.key||o.actorKey===displaced))return false;
      if(!o.anchor)return true;
      const x=o.anchor[0]-origin.x,v=o.anchor[1]-origin.z;
      if(Math.abs(x)<.39&&Math.abs(v)<.39)return false;
      if(v<-.4&&v>-2&&Math.abs(x)<1.34)return false;
      return true;
    });
    travel(snapshot,aim.clone().add(origin),eye.clone().add(origin),fov,1,1);
  }
  function close(){walls.visible=group.visible=false;}
  function dispose(){
    sheet.release();
    disposeOwned(group,walls);
    cardTexture.image=null;
  }
  return {prepare,begin,frame,close,dispose};
}
