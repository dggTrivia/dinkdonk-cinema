// The hero stays live. Resolve the GLEmotes frame once per video tick.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=(a,b,x)=>{let u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
function sampler(job){
  if(!job?.frames?.length || !(job.w>0&&job.h>0))throw Error('Bridge needs a valid crowd portrait');
  let total=0;const ends=job.frames.map(fr=>total+=fr.ms||100);
  const intro=job.intro||0,loop=total-intro;
  return t=>{
    let ms=Math.max(0,t*1000);
    if(job.plays && ms>=intro+loop*job.plays)return job.frames.at(-1);
    if(job.seek)return job.seek(ms);
    if(!job.once && loop>0 && ms>=intro)ms=intro+((ms-intro+(job.offset||0))%loop+loop)%loop;
    return job.frames[ends.findIndex(e=>e>ms)]||job.frames.at(-1);
  }
}
function sprite(win,job,c,f){
  const w=job.w,h=job.h;c.save();c.clearRect(0,0,w,h);
  if(f.tf && f.tf!=='none'){
    const m=new win.DOMMatrixReadOnly(f.tf);
    const [ax,ay]=job.origin||[w/2,h/2];
    c.translate(ax,ay);
    c.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    c.translate(-ax,-ay);
  }
  c.globalAlpha=f.op??1;
  if(f.hue)c.filter=typeof f.hue==='number' ? 'hue-rotate('+f.hue+'deg)' : f.hue;
  const sx=f.sx||0,sy=f.sy||0,sw=f.sw||w,sh=f.sh||h;
  const nw=f.src.naturalWidth||f.src.width, nh=f.src.naturalHeight||f.src.height;
  if(f.repeat && (sx<0 || sy<0 || sx+sw>nw+.001 || sy+sh>nh+.001)){
    const pattern=c.createPattern(f.src,'repeat');
    pattern.setTransform(new win.DOMMatrix([w/sw,0,0,h/sh,-sx*w/sw,-sy*h/sh]));
    c.fillStyle=pattern;
    c.fillRect(0,0,w,h);
  }else c.drawImage(f.src,sx,sy,sw,sh,0,0,w,h);
  c.restore();
}
// Robust bounds from several phases. Do not change scale as animated pixels move.
function measure(win,job,c){
  const w=job.w,h=job.h;
  try {
    let l=w,r=-1,top=h,bottom=-1;
    for(let i=0;i<job.frames.length;i+=Math.max(1,Math.ceil(job.frames.length/8))){
      sprite(win,job,c,job.frames[i]);const data=c.getImageData(0,0,w,h).data;
      for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)if(data[(y*w+x)*4+3]>60){
        l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
      }
    }
    if(r-l>w*.23 && bottom-top>h*.21)return [l,top,r+1,bottom+1];
  }catch{}
  return [0,0,w,h];
}
export function makeCast(win, job){
  const current=sampler(job);
  const canvas=win.document.createElement('canvas');canvas.width=job.w;canvas.height=job.h;
  const c=canvas.getContext('2d',{willReadFrequently:true}),[l,top,r,b]=measure(win,job,c);
  let last;
  return (ctx,t,X,Y,angle,unit,heat,flare,lash)=>{
    const fr=current(t);
    if(fr!==last){sprite(win,job,c,fr);last=fr}
    // Only scale the portrait uniformly. The coil and its keyframes are shared.
    const aspect=(r-l)/(b-top);
    const width=1.10;
    const height=Math.min(1.09,1.18/aspect);
    const fit=clamp(width/aspect,.08,1.28);
    const h=height+(fit-height)*lash, k=unit*h/(b-top);
    const left=-k*(l+r)*.5, y=-k*b-(1-h)*.34*unit*lash;
    ctx.save();ctx.translate(X,Y);ctx.rotate(angle);
    const frost=clamp(flare,0,1);
    ctx.shadowBlur=clamp(unit*(.036+.05*frost),1,25);
    ctx.shadowColor='rgba(143,201,255,'+(.22+.50*frost)+')';
    ctx.filter='brightness('+(0.90+.72*frost+.11*heat)+') saturate('+(1.01-.41*frost)+')';
    ctx.drawImage(canvas,left,y,job.w*k,job.h*k);
    ctx.restore()
  };
}
export function bridgeCompositor(win,track,job){
 const guest=makeCast(win,job);
 return function draw(ctx,src,t,w,h){
   const i=clamp(Math.floor(t*24+.00001),0,track.frames.length-1);
   const row=track.frames[i];
   ctx.save();ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
   const W=Math.min(w,h*768/364),H=W*364/768;
   ctx.translate((w-W)*.5,(h-H)*.5);ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
   ctx.drawImage(src,0,0,W,H);
   // v11 adds 6s in the crane and 4.5s before the returning lash.
   if(row.witness){ctx.restore();return}
   const impact=t-74;
   const hot=ease(-.04,.23,impact)*(1-ease(.24,1.62,impact));
   const hanging=i>=2350 && i<2614;
   const arc=t-42.5;
   const clash=ease(-.085,.072,arc)*(1-ease(.125,1.18,arc));
   function bloom(x,y,r,power,rgb){
     if(power<.002)return;
     ctx.save();ctx.globalCompositeOperation='screen';
     const g=ctx.createRadialGradient(x,y,0,x,y,r);
     for(const [a,b] of [[0,1],[.06,.93],[.18,.51],[.38,.20],[.68,.041],[1,0]])
       g.addColorStop(a,'rgba('+rgb+','+clamp(b*power,0,1)+')');
     ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()
   }
   if(row.visible){
     const q=row.quad.map(([x,y])=>[x*W,y*H]);
     let X=(q[2][0]+q[3][0])/2,Y=(q[2][1]+q[3][1])/2;
     const dx=(q[0][0]+q[1][0])/2-X,dy=(q[0][1]+q[1][1])/2-Y;
     const height=Math.hypot(dx,dy);
     if(height>1 && height<h*2 && X>=-height && X<=W+height && Y>=-height && Y<=H+height){
       if(t<96.62 && !row.shadowBaked){
         ctx.save();ctx.translate(X,Y);ctx.scale(height*.64,height*.105);
         const g=ctx.createRadialGradient(0,0,0,0,0,1);
         g.addColorStop(0,'rgba(5,4,8,.67)');g.addColorStop(1,'rgba(4,4,4,0)');
         ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
       }
       let unit=height,angle=Math.atan2(dx,-dy);
       if(hanging && row.whip){
         // Fit the camera-facing sprite inside the physical coil's visible extrema.
         // Use the same action for every cast, including very wide emotes.
         const loop=row.whip.slice(74,104).map(p=>p[0]*W);
         const l=Math.min(...loop),r=Math.max(...loop);
         unit=clamp((r-l)/1.22,.83*height,height);
         angle*=.66;
         X=(l+r)*.5-Math.sin(angle)*unit*.37;
         Y-=.36*(height-unit);
       }
       // The tall hat puts RATTED’s eyes at the usual belt line. Let the tug
       // lift that portrait within the same coil, then settle on the way down.
       if(job.emote==='RATTED') {
         const lift=.145*unit*ease(2290,2304,i)*(1-ease(2588,2614,i));
         X+=Math.sin(angle)*lift;
         Y-=Math.cos(angle)*lift;
       }
       guest(ctx,t,X,Y,angle,unit,ease(94.15,95.5,t),hot+.5*clash,ease(93.6,95.42,t));
       // Clip back in the foreground segments of the original lit 3D geometry.
       for(const path of [row.shaft,row.whip]){
         if(!path || (hanging && path===row.shaft))continue;
         let left=0,right=0;
         if(hanging){
           right=left=82;
           for(let j=76;j<105;j++){
             if(path[j][0]>path[right][0])right=j;
             if(path[j][0]<path[left][0])left=j;
           }
         }
         ctx.save();ctx.beginPath();let touched=false;
         for(let j=1;j<path.length;j++){
           const a=path[j-1],b=path[j];
           if((hanging ? (j>72 && (j<=right || j>left)) : a[2]+b[2]<=.001) || a[3]+b[3]<.00009)continue;
           const x=a[0]*W,y=a[1]*H,u=b[0]*W,v=b[1]*H;
           if(Math.abs(x-X)>height*1.2 || Math.abs(y-Y)>height*1.48)continue;
           const len=Math.hypot(u-x,v-y);if(len<.001)continue;
           const radius=(a[3]+b[3])*W*.25+(path===row.whip?.92:.26);
           const sx=(u-x)*radius/len,sy=(v-y)*radius/len;
           ctx.moveTo(x-sy-sx,y+sx-sy);ctx.lineTo(u-sy+sx,v+sx+sy);ctx.lineTo(u+sy+sx,v-sx+sy);ctx.lineTo(x+sy-sx,y-sx-sy);ctx.closePath();touched=true
         }
         if(touched){ctx.clip();ctx.drawImage(src,0,0,W,H)}
         ctx.restore()
       }
     }
   }
   if(clash>.001){
     const x=W*(.624+.004*clamp(arc,0,1)),y=H*(.665+.020*Math.sin(arc*41+.75)*Math.exp(-6*arc));
     bloom(x,y,W*.305,.90*clash,'121,196,255');
     bloom(x,y,W*(.064+.083*clamp(arc*1.3,0,1)),clash,'239,252,255');
   }
   if(hanging && row.tip){
      for(const onset of [2496/24,2539/24]){
         const u=t-onset;
         if(u>=0 && u<.64)bloom(row.tip[0]*W,row.tip[1]*H,W*.12,.65*Math.exp(-5.5*u),'178,220,255');
      }
   }
   if(hot>0){
     const g=ctx.createRadialGradient(.58*W,.64*H,0,.58*W,.64*H,W*.71);
     g.addColorStop(0,'rgba(240,250,255,'+.93*hot+')');g.addColorStop(1,'rgba(163,206,235,'+.36*hot+')');
     ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
   }
   ctx.restore()
 };
}
