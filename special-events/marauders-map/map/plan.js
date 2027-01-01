import {roman,hand,ink,smooth} from './atelier.js';

// The words *are* the walls. A line can turn in either direction. Its crop
// remains tied to the floor plan as the camera crawls along a single letter.
function line(c,p,k,x,y,X,Y,h,shift=0,dry=1){
  if(dry<.001)return;
  const tile=p.lines[k%4];
  c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));
  const L=Math.hypot(X-x,Y-y),w=h*tile.width/tile.height;
  // Draw the settled text as one strip per repeat. Only the advancing wet
  // edge needs individual flecks, even for the longest inscription.
  const span=Math.min(L,h*4.2);
  const front=dry*(L+span)-span, limit=Math.min(L,front+span);
  let a=0,src=(shift%1)*w;
  const opacity=c.globalAlpha;
  while(a<limit-.0001){
    const d=Math.min(w-src,limit-a),solid=Math.min(d,Math.max(0,front-a));
    if(solid>0)c.drawImage(tile,src/w*tile.width,0,solid/w*tile.width,tile.height,a,-h/2,solid,h);
    if(solid<d){
      // Keep fibres anchored to the sheet while the nib creeps across it.
      const pitch=h*.405;
      for(let b=Math.floor(solid/pitch)*pitch;b<d;b+=pitch){
        const left=Math.max(solid,b),q=Math.min(b+pitch,d)-left;
        if(q<=0)continue;
        const grain=Math.sin((a+b+X+x)*617.14+Y*12.09);
        const level=smooth(.04,.89,(front+span-a-b)/span+.14*grain);
        if(level<.012)continue;
        c.globalAlpha=opacity*level;
        const wet=(1-level)*h*.09;
        c.drawImage(tile,(src+left)/w*tile.width,0,q/w*tile.width,tile.height,
          a+left,-h/2-wet*(1+grain),q,h+wet*2);
      }
      c.globalAlpha=opacity;
    }
    a+=d;src=0;
  }
  c.restore();
}
function stroke(c,points,thick=.008,shade=1){
  c.save();c.globalAlpha*=shade;c.strokeStyle=ink;c.lineWidth=thick;c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.stroke();c.restore();
}
function label(c,s,x,y,h,rot=0,font=roman){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(h/100,h/100);
  c.font='100px '+font;c.textAlign='center';c.fillStyle=ink;c.fillText(s,0,34);c.restore();
}
function ring(c,x,y,r,words){
  const count=words.length;
  for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2;
    label(c,words[i],x+Math.sin(a)*r,y-Math.cos(a)*r,7.6*r/count,a);
  }
}
function flight(c,u,v,width,n=5){
  const left=u-width/2,right=u+width/2;
  // Shallow pen hatching along the nose of each tread.
  c.save();c.strokeStyle='#5128087d';c.lineWidth=.004;c.beginPath();
  for(let i=1;i<=n;i++){
    const y=v+.32*i/n;
    for(let j=0;j<5;j++){
      const a=.011+j*.014;
      c.moveTo(left+a,y-.008);c.lineTo(left+a+.012,y-.031+.004*j);
      c.moveTo(right-a,y-.008);c.lineTo(right-a-.012,y-.031+.004*j);
    }
  }
  c.stroke();c.restore();
  for(let i=0;i<=n;i++){
    const y=v+(.32*i/n);
    stroke(c,[[left,y],[u,y+.003*Math.cos(i*2)],[right,y-.002]],.009);
  }
  stroke(c,[[left-.1,v-.05],[left,v],[left,v+.32],[left-.09,v+.36]],.012);
  stroke(c,[[right+.1,v-.05],[right,v],[right,v+.32],[right+.09,v+.36]],.012);
}

function bank(c,p,r,us,k,dry,viewport){
  const v=r.v;
  if(!us?.length||dry<.002||v<viewport.top-.55||v>viewport.bottom+.65)return;
  const x=us[0]-.35,end=us.at(-1)+.35;
  if(end<viewport.left-.25||x>viewport.right+.25)return;
  c.save();
  const distant=smooth(8,23,viewport.width);
  // Lettered rail behind the seat backs, smaller script along the lip.
  line(c,p,k%2===0?0:2,x,v+.23+.055*distant,end,v+.23+.055*distant,.186+.076*distant,k*.277,dry);
  line(c,p,k%2===0?3:1,end,v+.087,x,v+.087,.146+.044*distant,k*.241,dry);
  line(c,p,0,x,v+.17,x,v-.26,.139,k*.11,dry);
  line(c,p,1,end,v-.26,end,v+.14,.146,k*.077,dry);
  c.globalAlpha*=smooth(0,.31,dry);
  for(let i=0;i<us.length;i++){
    const u=us[i];
    if(u<viewport.left-.4||u>viewport.right+.4)continue;
    const a=smooth(0,.31,dry-.64*(i+.5)/us.length-.048*Math.cos((k+3)*(i+3)));
    if(!a)continue;
    c.save();c.globalAlpha*=a;
    const j=.006*Math.sin(u*3);
    // Each seat is a quiet interruption in the dense handwriting.
    stroke(c,[[u-.307,v-.25],[u-.29,v-.04+j],[u-.17,v+.003],[u+.12,v+.008],[u+.30,v-.055-j],[u+.302,v-.248]],.011+.011*distant);
    line(c,p,(k+i)%3,u-.29,v-.05,u-.29,v-.292,.108,.15*i,a);
    line(c,p,3,u+.30,v-.263,u+.30,v-.036,.119,.091*i,a);
    c.restore();
  }
  label(c,r.row,x-.06,v-.366,.145+.165*distant,-.06);
  c.restore();
}

function dryTime(t,i){
  return smooth(15.65+i*.14,17.13+i*.14,t)*(1-smooth(51+i*.109,52.52+i*.109,t));
}
function margins(c,p,cam,dry){
  if(cam.width<6)return;
  c.save();c.globalAlpha*=.61*smooth(6,13,cam.width)*dry;
  if(cam.left< -1.25){
    line(c,p,0,-1.7,14,-1.7,2,.30,.074);
    line(c,p,3,-2,2,-2,14,.21,.666);
    for(let i=0;i<4;i++){
      line(c,p,i,-6,2.6+i*3.3,-2,2.6+i*3.3,.23,.357*i);
      line(c,p,3,-2,2.82+i*3.3,-6,2.82+i*3.3,.18,.111*i);
    }
    ring(c,-3.8,7.55,1.13,'VMBRA · TACITVS · VESTIGIA · ');
    ring(c,-3.8,7.55,.83,'CINEMA · VIGILAT · ');
  }
  if(cam.right>18.4){
    for(let i=0;i<4;i++){
      line(c,p,i,18.5,4*i+1.6,25,4*i+1.6,.28,i*.37);
      line(c,p,3,24,4*i+1.86,18.5,4*i+1.86,.24,i*.08);
      line(c,p,1,18.53,4*i+1.85,18.53,4*i+5.52,.26,i*.061);
      line(c,p,0,18.8,4*i+5.52,18.8,4*i+1.85,.26,i*.42);
      ring(c,21.43,4*i+3.72,1.37,'OSTIVM · MVTVS · SILENTIVM ·');
    }
  }
  c.restore();
}
export function walls(c,p,t,cam,rows){
  const dry=dryTime(t,3);
  if(dry>.001){
    c.save();
    // Two skins of the outer wall, separated just enough for the hidden feet.
    if(cam.left<.55){
      line(c,p,1,-.79,-.41,-.79,15.25,.119,.24,dry);
      line(c,p,2,-.66,15.25,-.66,-.37,.178,.34,dry);
      line(c,p,1,-.532,-.41,-.532,15.25,.144,.88,dry);
      line(c,p,3,-.427,15.25,-.427,-.41,.113,.55,dry);
      line(c,p,3,-.031,15.24,-.031,-.41,.138,.65,dry);
      line(c,p,0,.083,-.41,.083,15.32,.168,.084,dry);
      line(c,p,1,.212,15.24,.212,-.41,.146,.36,dry);
      line(c,p,3,.334,9.23,.334,5.21,.153,.71,dry);
      stroke(c,[[-.374,-.4],[-.37,5.19],[-.378,9.63],[-.367,15.21]],.006,.78*dry);
      stroke(c,[[-.104,-.4],[-.098,6.11],[-.109,10.42],[-.102,15.21]],.006,.78*dry);
      line(c,p,1,.39,5.15,1.17,5.15,.15,.2,dry);
      line(c,p,2,1.05,5.29,.35,5.29,.12,.07,dry);
    }
    if(cam.right>17.35){
      line(c,p,3,17.45,15.27,17.45,-.41,.174,.11,dry);
      line(c,p,0,17.605,-.41,17.605,15.32,.19,.32,dry);
    }
    c.globalAlpha*=dry;
    if(cam.top<1){
      line(c,p,0,-.58,-.41,17.62,-.41,.235,.24);
      line(c,p,1,17.55,-.19,-.55,-.19,.191,.73);
      stroke(c,[[4.92,.08],[4.92,0],[13.87,0],[13.87,.08]],.029);
      if(cam.width>8)label(c,'D i n k D o n k   C i n e m a',9.4,.57,.65);
    }
    if(cam.bottom>14.5){
      line(c,p,2,2.71,15.17,17.61,15.17,.237);
      line(c,p,3,17.52,15.38,2.68,15.38,.174);
      label(c,'Entrance',1.49,15.29,.294,-.02,hand);
    }
    for(const u of [3.475,15.15]){
      if(u<cam.left-.73||u>cam.right+.73)continue;
      for(let i=0;i<7;i++){
        const y=5.02+1.4*i;
        if(y>cam.bottom+.33||y<cam.top-.35)continue;
        flight(c,u,y,.82);
        if(i===6)continue;
        line(c,p,3,u-.467,y+.39,u-.467,y+1.25,.126,i*.11);
        line(c,p,2,u+.48,y+1.33,u+.48,y+.38,.143,i*.073);
      }
    }
    if(cam.top<5.35&&cam.bottom>3){
      line(c,p,0,4.1,4.99,14.6,4.99,.16,.32);
      line(c,p,3,14.6,4.85,4.1,4.85,.141,.22);
    }
    // The floor between C and E is empty. Only the tunnel lip returns here.
    if(cam.left<3.2&&cam.bottom>9.2&&cam.top<9.7){
      line(c,p,3,.34,9.38,1.33,9.38,.147,.18);
      line(c,p,1,2.51,9.38,2.97,9.38,.147,.36);
      stroke(c,[[1.33,9.41],[1.33,9.55],[.34,9.55],[.34,9.39]],.012);
      stroke(c,[[2.51,9.41],[2.51,9.55],[2.97,9.55],[2.97,9.39]],.012);
    }
    c.restore();
    margins(c,p,cam,dry);
  }
  for(const [k,r] of rows.entries()){
    const a=dryTime(t,k),b=r.seat_u_by_block;
    for(const bankName of ['left','main','right'])bank(c,p,r,b[bankName],k,a,cam);
  }
}
export function buried(c,p,t){
  c.save();c.globalAlpha*=.39*smooth(15.71,17.32,t)*(1-smooth(53.13,54.14,t));
  if(c.globalAlpha>0){
    line(c,p,3,.41,9.55,.41,15,.16,.6);
    line(c,p,1,2.63,15,2.63,9.55,.14,.45);
    stroke(c,[[.41,9.5],[.41,14.91],[.81,14.91]],.015);
    stroke(c,[[2.63,9.5],[2.63,14.91],[2.13,14.91]],.015);
  }
  c.restore();
}

export function ground(c,p,cam,seat){
  // Draw a fine tiled grain under a larger wash. A tile is resampled in sheet
  // coordinates; the physical ink and folds share this transform.
  const {left,top,right,bottom}=cam;
  for(const [s,alpha] of [[8.2,1],[1.93,.39]]){
    c.save();c.globalAlpha=alpha;
    const pat=c.createPattern(p.paper,'repeat');
    pat.setTransform(new DOMMatrix().scale(s/p.paper.width));
    c.fillStyle=pat;c.fillRect(left,top,right-left,bottom-top);
    c.restore();
  }
  const y=seat.v;
  for(let x=seat.u-1.3-Math.floor((seat.u-1.3-left)/2.6)*2.6;x<right+.16;x+=2.6){
    const close=Math.abs(seat.u-x)<1.31;
    c.save();c.translate(x,y);c.transform(1,0,.002,1,0,0);
    const g=c.createLinearGradient(-.27,0,.12,0);
    g.addColorStop(0,'#49200700');g.addColorStop(.43,'#52240809');
    g.addColorStop(.93*.685,'#3c190830');g.addColorStop(.696,'#fff8cc61');g.addColorStop(1,'#fceec300');
    c.globalAlpha=close?.78:.51;c.fillStyle=g;c.fillRect(-.28,top-y,.42,bottom-top);
    c.restore();
  }
}

