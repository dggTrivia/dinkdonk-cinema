// All surfaces and fonts are owned by one performance, never by the module.
export const ink='#361a0b', roman='"MapFell", "Palatino Linotype", Georgia, serif',
  hand='"Segoe Script", cursive';
export const smooth=(a,b,x)=>{const s=Math.max(0,Math.min(1,(x-a)/(b-a)));return s*s*(3-2*s)};
export const mix=(a,b,s)=>a+(b-a)*s;
export function rng(seed) {
  let n=seed;
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
export function surface(w,h) {
  const c=document.createElement('canvas'); c.width=w; c.height=h; return c;
}
export function path(ctx,svg,fill,line=ink,weight=1){
  const p=new Path2D(svg);
  if(fill){ctx.fillStyle=fill;ctx.fill(p)}
  if(line){ctx.strokeStyle=line;ctx.lineWidth=weight;ctx.stroke(p)}
}
const yieldPage=()=>new Promise(resolve=>setTimeout(resolve,0));

// A wrapping field of short fibres, mould spots and washes, in paper space.
async function parchment(signal){
  const size=1024,paper=surface(size,size),c=paper.getContext('2d'),r=rng(229);
  const im=c.createImageData(size,size), D=im.data;
  const levels=new Float32Array(size*size);
  for(const [step,amp] of [[128,13],[64,9],[32,9],[16,9],[8,8],[4,9],[2,11]]){
    const d=size/step, tile=Float32Array.from({length:d*d},()=>(r()-.5)*amp);
    for(let y=0;y<size;y++){
      const iy=y/step|0,fy=y/step-iy,a=iy*d,b=((iy+1)%d)*d;
      for(let x=0;x<size;x++){
        const i=x/step|0,j=(i+1)%d,fx=x/step-i;
        levels[y*size+x]+=mix(mix(tile[a+i],tile[a+j],fx),mix(tile[b+i],tile[b+j],fx),fy);
      }
    }
    signal.throwIfAborted(); await yieldPage();
  }
  for(let i=0;i<levels.length;i++){
    const v=levels[i]+(r()+r()-1)*12;
    D[i*4]=210+v;D[i*4+1]=191+v;D[i*4+2]=151+1.13*v;D[i*4+3]=255;
  }
  c.putImageData(im,0,0);
  for(let i=0;i<13000;i++){
    const x=r()*size,y=r()*size,phi=r()*6.28,rad=.3+r()**5*4;
    c.beginPath();c.ellipse(x,y,rad,.2+r()*.42,phi,0,6.29);
    c.fillStyle=r()<.5?'#fffae224':'#4829081b';c.fill();
  }
  for(let i=0;i<140;i++){
    const x=8+r()*1008,y=8+r()*1008,s=.4+r()**5*6;
    const wash=c.createRadialGradient(x,y,0,x,y,s);
    wash.addColorStop(0,'#79440445');wash.addColorStop(.5,'#79440430');wash.addColorStop(1,'#79440400');
    c.fillStyle=wash;c.fillRect(x-s,y-s,s*2,s*2);
  }
  // The longest strands catch the light across the darker wash. Batch
  // the curves during prepare so the close-up costs no extra draw calls.
  for(const shade of ['#48240c20','#fff6cd3a']){
    c.beginPath();c.strokeStyle=shade;c.lineWidth=.72;
    for(let i=0;i<820;i++){
      const x=r()*size,y=r()*size,length=1+r()**3*12;
      const theta=(r()-.5)*2.54,dx=Math.cos(theta)*length,dy=Math.sin(theta)*length;
      c.moveTo(x,y);
      c.quadraticCurveTo(x+dx*.55+(r()-.5)*2,y+dy*.55+(r()-.5)*2,x+dx,y+dy);
    }
    c.stroke();
  }
  // Sparse speckled halos around a few old stains.
  for(let i=0;i<22;i++){
    const x=15+r()*(size-30),y=15+r()*(size-30),rad=1.5+r()**3*8;
    c.beginPath();
    for(let j=0;j<23;j++){
      const a=r()*6.28,d=rad*(.59+r()*.49);
      const u=x+d*Math.cos(a),v=y+d*.74*Math.sin(a);
      c.moveTo(u,v);c.arc(u,v,.15+.76*r(),0,6.29);
    }
    c.fillStyle='#6a340f30';c.fill();
  }
  return paper;
}

function inscription(text,script,seed){
  const tile=surface(2048,112),c=tile.getContext('2d'),r=rng(seed);
  c.fillStyle=ink;
  let x=2,i=0;
  c.font=script?'bold 68px '+hand:'103px '+roman;
  while(x<2048){
    const ch=text[i++%text.length],k=.76+.35*r();
    c.save();c.translate(x,86+r()*7);c.rotate(.16*(r()-.5));c.scale(k,.9+r()*.18);
    c.fillText(ch,0,0);c.restore();
    x+=c.measureText(ch).width*k*(script?.86:.97);
  }
  return tile;
}

// The impression breaks up into paper-coloured pores as it dries.
function shoeTiles(){
  const c=surface(116,209).getContext('2d',{willReadFrequently:true}),r=rng(84);
  c.fillStyle='#301708';
  c.fill(new Path2D('M25 139 C16 107 1 86 7 51 C13 13 34 2 61 5 Q96 10 106 48 C116 88 96 107 91 136 Q44 135 25 139 Z M27 155 Q56 151 91 154 L88 180 Q84 206 54 204 Q26 202 27 184 Z'));
  const src=c.getImageData(0,0,116,209),pits=Float32Array.from({length:116*209},(_,i)=>{
    const x=i%116,y=i/116|0;return r()+.16*Math.sin(x*.19)*Math.cos(y*.23)+.05*Math.cos(x+y*.75);
  });
  return [0,.08,.16,.25,.4,.5,.63,.75,.85,.93,1.04].map(q=>{
    const t=surface(116,209),cc=t.getContext('2d'),im=cc.createImageData(116,209);
    im.data.set(src.data);
    for(let j=0;j<pits.length;j++) im.data[j*4+3]*=smooth(q-.11,q+.15,pits[j]);
    cc.putImageData(im,0,0);return t;
  });
}

export function atelier(){
  let fonts=[],surfaces=[],released=false;
  const documents=new Set();
  function install(doc){
    if(!doc||documents.has(doc))return;
    for(const f of fonts)doc.fonts.add(f);
    documents.add(doc);
  }
  return {
    install,
    async prepare(signal){
      const fontFiles=[['normal','IMFeENrm28P.woff2'],['italic','IMFeENit28P.woff2']];
      const faces=await Promise.all(fontFiles.map(async ([style,file])=>{
        const response=await fetch(new URL('./fonts/'+file,import.meta.url),{signal});
        if(!response.ok)throw Error('Missing map lettering: '+file+' ('+response.status+')');
        const data=await response.arrayBuffer();
        signal.throwIfAborted();return new FontFace('MapFell',data,{style}).load();
      }));
      signal.throwIfAborted(); if(released)return;
      fonts=faces;install(document);
      const paper=await parchment(signal);
      signal.throwIfAborted(); if(released)return;
      const lines=[
        inscription('CINEMA · VMBRA ET LVX · SPECTATORES · ',false,50),
        inscription('vigilia  per angusta ad astra  spectacula  ',true,121),
        inscription('AVDITORIVM · ADITVS · TABVLARIVM · ',false,41),
        inscription('scalae  tacite ambula  inter lumina  ',true,207)
      ];
      const shoes=shoeTiles();surfaces=[paper,...lines,...shoes];
      return {paper,lines,shoes};
    },
    dispose(){
      released=true;for(const doc of documents)for(const f of fonts)doc.fonts.delete(f);
      documents.clear();
      for(const s of surfaces)s.width=s.height=1;
      fonts=[];surfaces=[];
    }
  };
}


