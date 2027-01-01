import {smooth,mix,ink,roman} from './atelier.js';
import {banner,print,track} from './ribbons.js';

const lerp=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
const rad=Math.PI/180;

// All centres are in room units. Widths exclude the bleed margin. The places
// where shots meet are chosen to keep a landmark in the viewer's sightline.
export function camera(t,cast){
  const {seat,route}=cast;
  const finder=[seat.u,seat.v-.56,3.9,-2],establish=[8.75,7.52,29.62,0];
  const landing=[2.02,9.33,7.76,2.3], turn=[.61,8.74,3.01,3.5];
  const reveal=[.91,8.63,3.51,3.5];
  let view;
  if(t<20)view=lerp(finder,establish,smooth(15.53,18.32,t));
  else if(t<23)view=route==='stairs'?
    lerp([4.4,4.26,5.52,-3],[3.65,5.31,5,-2],smooth(20,23,t)):
    lerp([8.83,1.31,5.96,-3],[6.77,1.31,5.11,-2],smooth(20,23,t));
  else if(t<26)view=lerp([4.79,13.87,6.46,3],[4.79,12.29,6.31,3],smooth(23,26,t));
  else if(t<29)view=lerp([3.49,9.16,13.89,-2.3],[3.49,9.36,7.57,-1.8],smooth(26,28.5,t));
  else if(t<32)view=lerp([1.67,11.52,3.78,-2.8],[1.79,9.99,3.55,-2.8],smooth(29.22,32,t));
  else if(t<35)view=lerp(landing,[1.95,9.34,7.67,2.5],smooth(32,35,t));
  else if(t<40){
    view=lerp([1.22,8.89,3.32,3.5],turn,smooth(35,37.72,t));
    view=lerp(view,reveal,smooth(37.79,39.92,t));
  }else if(t<43)view=lerp(reveal,[.88,8.63,3.26,3.5],smooth(40,42.76,t));
  else if(t<46)view=landing;
  else if(t<(cast.variant==='Bing'?49.85:49))view=lerp([.89,8.66,3.13,3.5],[.55,8.74,2.59,3.5],smooth(46,48.93,t));
  else if(t<53)view=lerp([2.02,9.33,7.76,2.3],establish,smooth(50.79,52.91,t));
  else view=lerp(establish,finder,smooth(53,54.6,t));
  const [x,y,width,deg]=view;
  return {x,y,width,angle:deg*rad,left:x-width*.59,right:x+width*.59,top:y-width*.36,bottom:y+width*.36};
}

function is(c,name){return c?.nick?.toLowerCase()===name.toLowerCase()}
const A='RiN_LuX', B='RightToBearArmsLOL';
function supportingCast(cast){
  const chosen=[];
  for(const g of cast.guests||[]){
    if(chosen.length===6)break;
    if(!g.nick||!Number.isFinite(g.u)||!Number.isFinite(g.v)||is(g,A)||is(g,B)||is(g,cast.variant)||is(g,cast.finder.nick))continue;
    if(Math.abs(g.v-cast.seat.v)<1.3&&Math.abs(g.u-cast.seat.u)<4.1)continue;
    if(g.u<6||g.u>16||chosen.some(h=>Math.abs(h.u-g.u)<4.3&&Math.abs(h.v-g.v)<1.6))continue;
    chosen.push(g);
  }
  const named=n=>[cast.finder,...(cast.professors||[]),...(cast.guests||[])].find(g=>is(g,n));
  return {chosen,r:named(A),b:named(B)};
}
export function mapPortraits(cast){
  const {chosen,r,b}=supportingCast(cast);
  return [...new Set([cast.finder,...chosen,r,b].map(g=>g?.emote).filter(Boolean))];
}
function face(cast,g){return g?.emote?cast.portrait?.(g.emote):null}

export function friends(c,t,cast){
  if(t<17.29||t>52.31||t>=20&&t<51.3)return;
  const {chosen}=supportingCast(cast);
  for(const [i,g] of chosen.entries()){
    const alpha=t<20?smooth(17.29+i*.126,17.78+i*.126,t)*(1-smooth(19.7,20,t)):
      smooth(51.3,51.78,t)*(1-smooth(51.8,52.3,t));
    if(!alpha)continue;
    banner(c,g.nick,g.u,g.v-.39,Math.min(3.3,1.87+g.nick.length*.12),{
      open:alpha,alpha,portrait:face(cast,g),tilt:Math.sin(i*55)*.063
    });
  }
}

export function firstSteps(c,p,t,cast){
  if(t<12.2||t>55.94||t>19.96&&t<51.31)return;
  const {seat:s,finder:f}=cast;
  const x=s.u,y=s.v;
  const floor=f.floor&&Number.isFinite(f.u)&&Number.isFinite(f.v);
  const shift=floor?smooth(16.1,17.85,t)*(1-smooth(53.01,54.12,t)):0;
  const clear=1-smooth(53.32,54.27,t),start=smooth(13.72,14.63,t);
  const a=start*clear;
  c.save();c.translate(x,y);
  const q=smooth(15.61,16.31,t)*(1-smooth(16.49,17.47,t));
  if(q>0){
    c.save();c.globalAlpha=q;c.lineWidth=.012;c.strokeStyle=ink;c.beginPath();
    c.moveTo(-.305,-.25);c.bezierCurveTo(-.29,.08,.30,.08,.30,-.25);c.stroke();
    c.restore();
  }
  if(t<18.45){
    track(c,p.shoes,t,[[12.2,-1.29,-.26,1.48],[12.74,-1.04,-.39,1.5],[13.2,-.82,-.26,1.67],[13.55,-.55,-.38,1.44],[14.28,-.32,-.28,1.18],[14.81,-.15,-.44,.31],[15.21,.077,-.159,.11],[15.8,-.079,-.193,-.12]],{size:.174,alpha:1-smooth(17.57,18.4,t)});
  }else{
    track(c,p.shoes,t,[[54,-.08,-.175,-.12],[54.1,.08,-.151,.15],[54.54,.38,-.33,1.36],[54.92,.66,-.238,1.61],[55.16,.955,-.36,1.41],[55.41,1.245,-.26,1.73]],{size:.174,alpha:smooth(54,54.42,t)*(1-smooth(55.45,55.93,t))});
  }
  if(a>.002){
    if(floor){
      c.translate((f.u-x)*shift,(f.v-y+1.12)*shift);
      if(shift>.65){
        print(c,p.shoes,-.086,-.86,.02,.17,0,a*shift);
        print(c,p.shoes,.086,-.874,-.03,.17,0,a*shift);
      }
    }
    const width=mix(Math.min(2.86,1.75+f.nick.length*.077),3.44,smooth(16.13,18.22,t));
    const tilt=.016+.021*Math.sin((t-14)*3.1);
    const known=!is(f,cast.variant)||t>=51;
    const head=face(cast,f);
    if(known){
      banner(c,f.nick,.20,-1.12,width,{open:a,tilt,alpha:a});
    }
    if(head?.width&&head.height){
      const aspect=head.width/head.height, h=Math.min(.65,.72/aspect);
      const k=smooth(14.75,15.25,t)*(1-smooth(15.76,16.34,t));
      c.save();c.globalAlpha*=a;c.translate(known?.17-width*.509:0,-1.08+k*.054);c.rotate(tilt+.225*k);
      c.drawImage(head,-aspect*h*.5,-h*.5,aspect*h,h);c.restore();
    }
  }
  c.restore();
}

const PI=Math.PI;
const wetRoute=[
  [20.14,9.89,1.46,-1.51],[20.55,9.34,1.64,-1.55],[21,8.49,1.46,-1.65],[21.74,8.86,1.62,-1.57],
  [22.14,8.09,1.45,-1.47,1.14],[22.52,7.49,1.62,-1.62,1.08],
  [23.1,6.47,1.53,-1.55],[23.58,5.52,1.55,-1.58],[24.06,4.25,1.54,-1.55],[24.54,3.51,1.87,PI],
  [25.02,3.39,3.31,PI],[25.50,3.55,4.61,PI],[25.98,3.38,6.08,PI],[26.46,3.56,7.08,PI],
  [26.94,3.39,7.78,PI-.05],[27.42,3.555,8.52,PI-.06],[27.9,3.38,8.90,PI+.09],[28.16,3.555,8.94,PI-.11]
];
const stairsRoute=[
  [20.14,5.22,4.06,-1.48],[20.55,4.72,4.23,-1.65],[21,4.25,4.03,-1.55],[21.74,3.68,4.21,-2.17],
  [22.14,3.39,4.53,3.14],[22.52,3.56,4.91,3.07],[23.1,3.39,5.21,PI],[23.58,3.56,5.45,PI],
  [24.06,3.39,5.68,PI],[24.54,3.56,5.94,PI],[25.02,3.39,6.35,PI],[25.50,3.56,6.68,PI],
  [25.98,3.39,6.98,PI],[26.46,3.56,7.48,PI],...wetRoute.slice(-4)
];
const bearRoute=[
  [23.15,3.38,14.55,-.08],[23.6,3.57,14.12,.04],[24.1,3.39,13.52,-.025],[24.74,3.562,12.93,.061],
  [25.2,3.39,12.42,-.12],[25.65,3.562,11.91,.1],[26.3,3.39,11.43,-.07],[26.75,3.56,10.98,.03],
  [27.22,3.39,10.36,-.05],[27.68,3.56,9.95,.055],[28.05,3.39,9.9,-.051]
];
function tap(t,beats){
  let y=0;
  for(const b of beats)y+=smooth(b-.155,b-.045,t)*(1-smooth(b-.045,b,t));
  return y;
}
function water(c,t){
  const v=smooth(21.74,22.37,t);
  c.save();c.translate(8.87,1.55);c.strokeStyle='#69513968';
  for(let i=0;i<11;i++){
    c.lineWidth=.006+i%3*.004;c.beginPath();c.arc(-.8,0,.80+i*.012,-.49,.51);c.stroke();
  }
  if(v>0){
    c.globalAlpha*=1-v;
    for(let i=0;i<3;i++){
      c.beginPath();c.ellipse(0,.07,.043+.18*v+i*.022,.021+.1*v+i*.021,-.25,0,6.29);c.stroke();
    }
  }
  c.restore();
}
export function professors(c,p,t,cast){
  if(t<20||t>52)return;
  const {r,b}=supportingCast(cast);
  const out=1-smooth(51.1,51.95,t);
  const bing=cast.variant==='Bing';
  const rsteps=cast.route==='stairs'?stairsRoute:wetRoute;
  const start=t<23,bear=t>=23&&t<26;
  const far=t>=35&&t<(bing?49.85:49)&&!(t>=43&&t<46);
  if(far||t>=29&&t<32)return;
  const pulseR=bing?tap(t,[40.08,40.4]):0;
  const pulseB=bing?tap(t,[43.2,43.51,44.23]):0;
  if(!bear){
    if(start&&cast.route!=='stairs')water(c,t);
    const extra=!bing&&t>=43.7?[[43.7,3.11,8.966,-1.66]]:[];
    const pts=rsteps.slice(0,-2);
    pts.push([27.9,3.38,8.9,PI+.09+smooth(32.22,32.67,t)*1.29],[28.16,3.555,8.94,PI-.11+smooth(33,33.45,t)*1.16],...extra);
    track(c,p.shoes,t,pts,{size:.18,alpha:out});
    let x=3.71,y=8.16,width=1.86;
    if(start){
      const stairs=cast.route==='stairs';
      x=stairs?mix(4.80,3.66,smooth(20,23,t)):mix(9.36,6.92,smooth(20,23,t));
      y=stairs?mix(3.44,4.37,smooth(20,23,t)):.84;width=2.16;
    }else y=mix(5.74,8.16,smooth(25.7,27.4,t));
    x-=.11*smooth(43.7,44,t)*(bing?0:1);
    banner(c,A,x,y+pulseR*.036,width,{alpha:out,open:out,tilt:.061,phase:Math.sin(t*2),flap:Math.sin(t*2.7)*.39,portrait:face(cast,r)});
  }
  if(t>=23){
    const pts=bearRoute.slice(0,-2);
    pts.push([27.68,3.56,9.95,.055-smooth(33.91,34.31,t)*1.06],[28.05,3.39,9.9,-.051-smooth(33.35,33.84,t)*1.21]);
    track(c,p.shoes,t,pts,{size:.188,alpha:out});
    const stuck=smooth(23.81,24.38,t)*(1-smooth(24.62,24.82,t));
    const ring=smooth(24.64,24.75,t)*Math.sin((t-24.73)*21)*Math.exp(-Math.max(0,t-24.73)*4);
    const x=bear?5.61-.13*stuck:mix(5.61,3.73,smooth(26.03,27.87,t));
    const y=bear?mix(14.27,12.47,smooth(23,26,t))+.09*stuck-.07*ring:mix(12.47,10.37,smooth(25.84,27.73,t));
    banner(c,B,x,y-pulseB*.047,bear?3.38:2.76,{alpha:out,open:out*smooth(22.77,23.69,t),
      tilt:-.065+.04*stuck-.049*ring,phase:Math.sin(t*1.8),flap:stuck*1.5+ring,portrait:face(cast,b)});
  }
}

