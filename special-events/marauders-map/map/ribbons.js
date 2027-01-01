import {roman,smooth,mix,ink,path} from './atelier.js';

const edge=(x,wave)=>Math.sin(x*Math.PI/500)*wave-.023*x;
const slope=(x,wave)=>Math.atan(Math.cos(x*Math.PI/500)*wave*Math.PI/500-.023);
function bow(c,wave,y,from,to){
  for(let i=1;i<=64;i++){
    const x=mix(from,to,i/64);
    c.lineTo(x,y+edge(x,wave));
  }
}
function tail(c,x,y,flip,open,flick,large){
  c.save();c.translate(x,y);c.scale(flip*open,flip*open);c.rotate(flick*.47);
  const g=c.createLinearGradient(-44,-27,18,126);
  g.addColorStop(0,'#37200e');g.addColorStop(.32,'#a4763c');g.addColorStop(.57,'#dec396');g.addColorStop(1,'#70411c');
  // The loose strand emerges from the inside of a rolled end.
  if(large&&flip<0){
    path(c,'M 42 -41 C -160 -44 -127 128 18 137 C 163 150 190 36 103 6 L 25 15 Q 84 55 34 68 C -31 81 -36 11 42 -41 Z',g,ink,3);
    path(c,'M -58 66 C -84 8 53 -43 114 31 Q 157 94 47 86 C -13 86 -38 71 -58 66','#66431d',ink,2.6);
    path(c,'M -58 66 Q 11 -22 93 26 Q 108 45 37 60 L 8 18 Q -39 30 -58 66','#3b1e0e',ink,2.6);
    c.strokeStyle='#3d210d8a';c.lineWidth=1.6;
    for(let i=0;i<15;i++){
      c.beginPath();c.moveTo(-60+i*2.6,39);c.bezierCurveTo(-82+i*2,150-i*3,198-i*4,173-i*3,137-i*2,43);c.stroke();
    }
  }else{
    path(c,'M 28 -35 C -122 -32 -110 90 -3 81 C 104 72 152 143 52 154 Q 154 137 43 108 C -103 99 -115 57 -108 30 C -101 -27 -75 -71 38 -74 Z',g,ink,2.75);
    path(c,'M -101 55 C -88 69 -61 47 -30 51 C 31 57 63 90 15 119 Q -35 141 -34 189 Q -57 135 -10 99 Q 11 74 -60 78 Q -94 77 -101 55',g,ink,2.75);
    path(c,'M -106 43 Q -83 6 63 12 L 68 -81 C -78 -94 -118 -38 -106 43','#543015',ink,3);
    for(let i=1;i<22;i++){
      const a=-78+i*4;
      c.beginPath();c.moveTo(64,a);c.quadraticCurveTo(-117,-92+i*5.3,-106+i*.38,36+i*.36);
      c.strokeStyle=i%3?'#25100695':'#bc985c98';c.lineWidth=1.9;c.stroke();
    }
  }
  c.restore();
}
function shade(c,x,y,side,h){
  c.save();c.translate(x,y);c.scale(side,1);
  const g=c.createLinearGradient(-37,0,137,0);
  g.addColorStop(0,'#2b1004f7');g.addColorStop(.42,'#542500ab');g.addColorStop(1,'#693b1600');
  c.fillStyle=g;c.fillRect(-60,-h,204,h*2);
  c.strokeStyle='#37180388';c.lineWidth=1.4;
  c.beginPath();
  for(let i=0;i<71;i++){
    const yy=(i/71-.5)*h;
    c.moveTo(-56,yy);c.quadraticCurveTo(2,yy-h*.018,93+Math.sin(i*8)*22,yy-yy*.094);
  }
  c.stroke();c.restore();
}

export function banner(c,label,x,y,width,{open=1,tilt=0,phase=0,alpha=1,short=false,draw=1,dot=true,flap=0,portrait=null}={}){
  if(alpha<=.004||open<=.004||!label)return;
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(width/1000,width/1000);c.translate(-500,12);
  c.globalAlpha*=alpha;
  const hero=label==='4THOT'||label==='Bing',half=hero?145:short?108:label.length>12?86:117;
  const wave=-28+phase*7, end=1000*open, size=Math.min(1,open*3);
  c.save();c.scale(1,size);
  tail(c,6,half-6,1,size,flap*.29,hero);
  tail(c,end-8,edge(end,wave)-half+8,-1,size,-.17*flap,hero);
  c.beginPath();
  c.moveTo(0,-half);
  bow(c,wave,-half,0,end);
  const ry=edge(end,wave);
  c.bezierCurveTo(end-19*size,ry-half*.48,end-47*size,ry+half*.24,end+7,ry+half);
  bow(c,wave,half,end,0);
  c.bezierCurveTo(32,half*.22,42,-half*.35,0,-half);
  c.closePath();
  const g=c.createLinearGradient(0,-half,0,half);
  g.addColorStop(0,'#b29564');g.addColorStop(.5,'#decca6');g.addColorStop(1,'#bda073');
  c.fillStyle=g;c.fill();c.strokeStyle=ink;c.lineWidth=3.35;c.stroke();c.clip();
  shade(c,0,0,1,half*2.3);shade(c,end,ry,-1,half*2.3);
  const chars=Array.from(label);
  const capSize=hero?184:half*1.15;
  c.font=(hero?'':'italic ')+capSize+'px '+roman;
  c.fillStyle='#311708';
  const widths=chars.map(ch=>c.measureText(ch).width+capSize*.024);
  const total=widths.reduce((a,b)=>a+b,0);
  const factor=Math.min(1.15,765/total);
  let pen=(1000-total*factor)/2;
  for(let i=0;i<chars.length;i++){
    const dx=widths[i]*factor, mid=pen+dx*.5;
    const a=smooth(0,1,draw*(chars.length+1)-i);
    if(!a){pen+=dx;continue}
    c.save();c.globalAlpha*=a;c.translate(mid,edge(mid,wave)+capSize*(hero?.34:.29));
    c.rotate(slope(mid,wave)+.022*Math.sin(i*38));c.scale(factor,1);
    if(hero&&a<1){
      // The ink wicks upwards along an uneven edge. This follows a single
      // glyph in local coordinates and reverses as it returns to the wall.
      const lip=capSize*(.29-a*1.3),w=widths[i]*.79;
      c.beginPath();c.moveTo(-w,capSize*.42);
      for(let j=0;j<=10;j++){
        const fibre=Math.sin(j*4.9+i)*.032+Math.cos(j*.73-i)*.052;
        c.lineTo(w*(j/5-1),lip+capSize*fibre);
      }
      c.lineTo(w,capSize*.42);c.closePath();c.clip();
    }
    if(hero&&chars[i]==='4'){
      path(c,'M -52 -35 Q 2 -72 48 -146 Q 45 -136 36 -118 L -46 -36 L 63 -47 Q 59 -28 45 -29 L -56 -22 Z M 41 -139 L 3 11 Q 0 26 -32 35 Q -4 38 16 18 L 49 -146 Z',ink,ink,1.3);
    }else c.fillText(chars[i]==='i'&&!dot?'ı':chars[i],-widths[i]/2,0);
    c.restore();pen+=dx;
  }
  c.restore();
  if(portrait&&portrait.width&&portrait.height){
    const ratio=portrait.width/portrait.height,h=Math.min(half*1.58,200/ratio);
    c.drawImage(portrait,-h*ratio*.54,-half*.85,h*ratio,h);
  }
  c.restore();
}

// Heel angle is measured clockwise from page-up. Each impression stays put as
// the next one stamps and older ones fragment back into the paper.
export function print(c,tiles,x,y,angle=0,size=.158,fade=0,alpha=1,lift=0,side=1) {
  if(fade>=1||alpha<=0)return;
  c.save();c.translate(x,y);c.rotate(angle);
  const v=fade*(tiles.length-1),i=Math.floor(v);
  const a=c.globalAlpha*alpha*(1-smooth(.43,1,fade));
  if(side<0)c.scale(-1,1);
  if(lift>0){
    // Plant the heel first, then roll the toe onto the page. Keep the
    // impression at full scale instead of shrinking it to a dot.
    const top=size*(lift-.5);
    c.translate(0,size*.39);c.rotate(.13*lift);c.translate(0,-size*.39);
    c.beginPath();c.rect(-size*.31,top,size*.62,size);c.clip();
  }
  c.globalAlpha=a;c.drawImage(tiles[i],-size*.278,-size*.5,size*.556,size);
  if(i+1<tiles.length&&v>i+.001){
    c.globalAlpha=a*(v-i)*.32;
    c.drawImage(tiles[i+1],-size*.278,-size*.5,size*.556,size);
  }
  c.restore();
}
export function track(c,tiles,t,points,{size=.158,lasting=2,alpha=1}={}){
  for(let i=0;i<points.length;i++){
    const [time,x,y,angle=0,scale=1,shade=1]=points[i];
    if(t<time)break;
    const newer=points[i+lasting],fade=newer?smooth(newer[0],newer[0]+1.34,t):0;
    if(fade>=1)continue;
    const side=i%2?-1:1;
    const heel=smooth(time,time+.126+.016*side,t);
    const settle=Math.sin(heel*Math.PI);
    print(c,tiles,x,y,angle+.036*side,size*scale*(1+.034*settle),fade,alpha*shade,1-heel,side);
  }
}


