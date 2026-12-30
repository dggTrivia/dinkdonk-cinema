import {NOPE_CLOUD_DIRECTION,NOPE_CLOUD_EYE} from './predator.js';
export function cameraTrack(T){
 const V=T.Vector3,sm=T.MathUtils.smoothstep;
 const base=new V(...NOPE_CLOUD_EYE),cloud=new V(...NOPE_CLOUD_DIRECTION).normalize().multiplyScalar(12).add(base);
 const offset=new V();
 return function shot(t,eye,aim,seat,mouth,hero,props,opening,swirl){
  const {x,y,z}=seat,dir=x<9.3?1:-1;
  const step=(a,b)=>sm(t,a,b);
  const closeSeat=(height,range)=>{
   aim.set(x,y+height,z-.08);
   eye.set(x+.52*dir,y+1.53,Math.max(.76,z-range));
  };
  const shake=size=>{
   eye.x+=size*(Math.sin(37*t)+.4*Math.cos(21*t));
   eye.y+=size*.7*Math.sin(29*t+.7);
  };
  if(t<6){
   const u=step(1.4,5.95);
   closeSeat(.49+.24*u,3.05-.24*u);eye.x+=dir*.19*(1-u);
   return 1.28-.56*u;
  }
  if(t<12.55){
   const u=step(5.7,13.15);
   aim.set(5.88+5.35*u,1.66,2.65);eye.set(5.1+5.2*u,1.82,-2.68);
   return 2.26-.14*u;
  }
  if(t<24.26){
   eye.copy(base);
   aim.set(8.65,3.95,11.25).lerp(cloud,step(12.7,17.1)).lerp(mouth,step(22.2,24.78));
   return eye.distanceTo(aim)*(.485-.181*step(12.85,20.7)+.062*step(21.8,24.9));
  }
  if(t<26.88){
   const u=step(24.24,26.92);
   eye.set(8.55+1.42*u,1.68,-4.8);aim.set(8.9+1.52*u,1.94-.28*u,2.6);
   return 2.48-.43*u;
  }
  if(t<29){closeSeat(.46,2.47);return 1.08-.28*step(26.88,29)}
  if(t<40){
   const u=step(29,39);
   aim.copy(mouth);aim.y+=.42*opening;
   eye.set(x+dir*(1.32-1.1*u),4.35+1.05*u,z-11.4);
   return 3.36+2.19*step(29,37.3);
  }
  if(t<44.19){
   const push=step(40,44.1),snap=step(42.29,42.49)*(1-step(42.5,43.28));
   aim.copy(mouth);aim.y-=.43;eye.set(x,y+1.1+push*.85,z-.95);
   shake(.021*snap);
   return 3.55-1.87*push-.15*snap;
  }
  if(t<46.54){
   closeSeat(.36+.44*step(44.6,46.6),3.1);shake(.012*step(45,46));
   return 1.68+.18*step(45,46.5);
  }
  if(t<51.1){
   const u=step(46.35,50.7);
   aim.copy(hero);aim.y+=.55+.53*u;
   eye.set(x+dir*(1.28+1.21*u),y+2.04+2.8*u,z-5.8);
   shake(.034*swirl);
   return 2.1+1.21*swirl+.42*u;
  }
  if(t<52){
   const u=step(51.1,52);
   aim.copy(mouth);aim.y-=.37;aim.z-=.10;
   eye.copy(mouth).add(offset.set(.06,-4.95+3.63*u,-1.29+.95*u));
   return 1.46-1.365*u;
  }
  if(t<65)return 1;
  if(t<68){
   const u=step(65,68);
   aim.copy(mouth);aim.y-=.42;eye.set(x,mouth.y-5.5,z-1.55-1.93*u);
   return 1.23+1.93*u;
  }
  if(t<70){closeSeat(.28,2.92);return 1.25-.08*step(68,70)}
  if(t<72.51){
   const u=step(70,72.46);
   aim.copy(props.watch.position);
   eye.copy(aim).add(offset.set(.53*dir,-2.43+3.47*u,-2.35));
   return .68-.27*u;
  }
  if(t>=75.97&&t<78){
   const u=step(75.97,77.99);
   aim.copy(props.drip);aim.y-=.025;
   eye.copy(aim).add(offset.set(.14*dir,.16+.17*u,-.47));
   return .14+.16*u;
  }
  if(t<78){
   const u=step(72.51,75.42),pull=step(75.55,78);
   aim.copy(props.watch.position);aim.y+=.03;aim.lerp(props.drip,.36*pull);
   eye.copy(aim).add(offset.set(.27*dir,.67,-.52));
   return .435-.23*u+.28*pull;
  }
  if(t<82){
   eye.set(x,4.8,z-11.8);aim.copy(mouth);aim.y+=.44*opening;
   return 5.7-1.95*step(78.5,82.1);
  }
  if(t<89.04){
   eye.set(x,4.8,z-11.8).lerp(base,step(82,85.55));aim.copy(mouth).lerp(cloud,step(85,87.35));
   return eye.distanceTo(aim)*(.286+.088*step(82,83.2)-.122*step(83.2,87)+.035*step(87.25,89.05));
  }
  if(t<91.27){
   const u=step(89,92);
   aim.copy(props.roller.position);
   eye.copy(aim).add(offset.set(.14*dir,.43+.15*u,-.64-.23*u));
   return .206+.17*u;
  }
  if(t<93.47){
   // Repeat the front dolly, letting the last blower catch up on screen.
   const u=step(91.2,93.7);
   eye.set(10.15-.68*u,1.64,-3.36);aim.set(10.8-.68*u,1.88,2.55);
   return 2.16+.19*u;
  }
  closeSeat(.15+.13*step(93.5,96),2.92);eye.x-=dir*.41*step(93.5,96.1);
  return .79+.89*step(93.45,96.44);
 };
}
