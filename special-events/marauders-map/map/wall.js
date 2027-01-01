import {ink,smooth,mix} from './atelier.js';
import {print,track,banner} from './ribbons.js';

const approach=[
  [28.87,1.47,11.9,.09,1,.49],[29.52,1.76,11.44,.16,1,.51],[30.05,1.64,11.08,.09,1,.55],
  [30.72,1.93,10.55,.15,1,.57],[31.18,1.82,10.09,.08,1,.6],[31.70,2.07,9.71,.12,1,.71],
  [32.3,1.94,9.35,-.13],[32.98,2.05,9.09,-.23],
  [33.55,1.85,8.84,-.1]
];
function tap(t,beats){
  let p=0;
  for(const b of beats)p+=smooth(b-.15,b-.04,t)*(1-smooth(b-.04,b,t));
  return p;
}
export function walker(c,p,t,bing){
  if(t<28.87||t>51.6)return;
  const pivot=smooth(34.98,35.35,t)*1.42;
  const next=approach.slice(0,-1);
  const turn=smooth(42.11,42.47,t);
  const pull=(1-smooth(47.12,48.61,t));
  next.push(
    [33.55,1.85-Math.sin(pivot)*.064,8.84+(1-Math.cos(pivot))*.064,-.1-pivot],
    [35.45,1.42,8.95,-1.56],[35.96,1.035,8.79,-1.48],
    [36.46,.64,8.93,-1.61],[36.97,.266,8.78,-1.49],
    [37.47,-.063,8.937,-1.73],[38.08,-.276,8.76,-.83],
    [38.63,-.136,8.57,.22+.89*turn],[39.24,-.275,8.34,.03]
  );
  if(!bing)next.push([44.58,-.121,8.86,.17]);
  // In the tunnel these marks sit under the printed seats. They come into
  // focus at its mouth and are occluded again by the script in the wall.
  const trace=smooth(38.43,39.94,t)*(1-smooth(44.55,45.34,t));
  if(trace){
    print(c,p.shoes,-.277,8.783,-.54,.156,.48,trace*.78);
    print(c,p.shoes,-.108,8.98,-1.37,.15,.76,trace*.69);
  }
  track(c,p.shoes,t,next,{size:.157,alpha:pull});
  if(bing){
    const y=tap(t,[40.08,40.4,44.5,44.81,45.53]);
    if(y>0)print(c,p.shoes,-.279,8.34+y*.011,.1,.157+y*.027,0,y*.48);
  }else{
    print(c,p.shoes,-.229,7.37,-.1,.17,0,smooth(49.62,49.73,t)*(1-smooth(50.67,51.48,t)));
  }
}

function dot(c,x,y,alpha){
  if(alpha<=0)return;
  c.save();c.translate(x,y);c.globalAlpha*=alpha;
  c.fillStyle=ink;c.beginPath();c.ellipse(0,0,.017,.021,.35,0,Math.PI*2);c.fill();
  c.restore();
}
export function wallName(c,p,t,bing){
  if(t<39.35||t>50.26)return;
  const open=smooth(39.35,40.94,t)*(1-smooth(46.42,bing?47.12:48.48,t));
  const text=smooth(40.05,41.85,t)*(1-smooth(46.11,bing?47.13:48.02,t));
  const movement=bing?tap(t,[40.08,40.4,44.5,44.81,45.53]):smooth(44.53,44.84,t);
  const y=8.6+.057*movement;
  const x=1.093-.025*movement;
  const width=1.904;
  const blink=bing?tap(t,[40.08,40.4]):0;
  const twist=smooth(46.3,bing?47.12:48.5,t);
  const curl=.42*Math.sin((t-39.1)*3.33)*(1-smooth(40,42,t))-.87*twist+.32*blink;
  banner(c,bing?'Bing':'4THOT',x,y,width,{
    open,draw:text,tilt:-.027+twist*.051,flap:curl,phase:.38+movement*.33,
    alpha:smooth(39.41,39.72,t)*(1-smooth(bing?46.84:48.06,bing?47.15:48.51,t)),
    dot:!bing
  });
  if(!bing)return;
  const carry=smooth(49.56,49.85,t);
  // Keep the dot in place when its scroll retracts, then collect it.
  const pos=mix(x-.096,-.203,carry);
  dot(c,pos,y-.108,.99*smooth(41.68,41.85,t)*(1-smooth(49.72,49.86,t)));
  const reach=smooth(49.02,49.53,t)*(1-carry);
  const shoe=mix(-.12,.965,reach);
  if(t>49&&t<49.9)print(c,p.shoes,shoe,y-.108,1.57,.151,0,1);
}

