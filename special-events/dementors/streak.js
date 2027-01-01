// A wet mop stroke freezes from the remote tip back to the handle. Each
// dendrite is laid down once at preparation; the moving front follows its axis.
function icePlate(T,doc){
  let seed=24712;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const c=doc.createElement('canvas');
  c.width=1536;c.height=768;
  const g=c.getContext('2d');
  g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);
  g.lineCap='round';g.lineJoin='round';
  g.globalCompositeOperation='lighter';
  const trace=(x,y,angle,len,r,depth)=>{
    const dx=Math.cos(angle),dy=Math.sin(angle);
    const xe=x+len*dx,ye=y+len*dy;
    g.beginPath();g.moveTo(x,y);g.lineTo(xe,ye);
    g.lineWidth=r*4.5;g.strokeStyle='rgba(12,15,19,.65)';g.stroke();
    g.lineWidth=r;g.strokeStyle=depth>0?'rgb(86,113,134)':'rgb(70,104,139)';g.stroke();
    if(!depth)return;
    const n=2+Math.floor(len/20);
    for(let i=0;i<n;i++){
      const u=(i+.23+rand()*.5)/n;
      const side=i%2?1:-1,ax=angle+side*(.95+.11*rand());
      const l=len*(.11+.34*rand())*(1-.68*u);
      trace(x+u*len*dx,y+u*len*dy,ax,l,Math.max(.66,r*.63),depth-1);
    }
  };
  for(let i=0;i<94;i++){
    const x=rand()*1380+66,u=x/1536;
    const y=390+(u-.45)**2*320+(rand()-.5)*96;
    const theta=rand()*Math.PI/3;
    const r=18+rand()**2*150;
    for(let j=0;j<6;j++){
      trace(x,y,theta+Math.PI*j/3,(.51+.56*rand())*r,1+rand()*1.5,r>105?3:2);
    }
  }
  // Broken filaments left by the mop, visible as long striations in the ice.
  for(let i=0;i<145;i++){
    const y=325+rand()*142,x=rand()*1180;
    const l=26+rand()*394;
    g.lineWidth=.45+rand()*1.2;
    g.strokeStyle='rgba(35,43,49,.72)';
    g.beginPath();
    for(let j=0;j<=20;j++){
      const p=x+l*j/20;
      g.lineTo(p,y+(p/1536-.45)**2*320+rand()*1.62);
    }
    g.stroke();
  }
  const tex=new T.CanvasTexture(c);
  tex.anisotropy=4;
  return tex;
}

export function wetStreak(T,doc){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{time:{value:0},silver:{value:0},plate:{value:icePlate(T,doc)}},
    vertexShader:`varying vec2 sheet;
      void main(){sheet=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 sheet;
      uniform sampler2D plate;
      uniform float time,silver;
      float noise(vec2 q) {
        vec2 p=floor(q),f=fract(q); f=f*f*(3.-2.*f);
        vec4 h=fract(sin(dot(p,vec2(54.21,97.34))+vec4(0.,54.21,97.34,151.55))*2714.6);
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
      }
      void main(){
        vec2 p=sheet;
        float center=.492-.417*(p.x-.45)*(p.x-.45);
        vec3 ice=texture2D(plate,p).rgb;
        float ridge=noise(p*vec2(83.,44.));
        float y=p.y-center;
        float fuzz=noise(p*vec2(21.,13.));
        float edge=abs(y)+.016*ridge+.027*fuzz;
        float span=smoothstep(.01,.115,p.x)*(1.-smoothstep(.82,.975,p.x));
        float wet=(1.-smoothstep(.055,.148,edge))*span;
        float track=abs(y-.047*sin(19.*p.x))*2.42;
        float front=.83*p.x+.49*track+.076*fuzz+.048*ridge-.156*ice.g;
        float growth=smoothstep(4.91,8.12,time)*1.53-.11;
        float melt=smoothstep(100.55,104.63,time);
        float dist=growth-front-2.*melt;
        float frozen=smoothstep(-.044,.029,dist);
        float needles=exp(-abs(dist)*27.);
        float rim=max(0.,1.-abs(edge-.083)*180.);
        float crystal=ice.b*span;
        float glitter=pow(ridge,7.)*(.63+.37*sin(119.*p.x+time*3.8));
        float drip=smoothstep(100.58,100.7,time)*(1.-smoothstep(100.7,101.55,time));
        float rings=drip*pow(.5+.5*sin(155.*length((p-vec2(.76,.49))*vec2(1.,.5))-time*28.),9.);
        vec3 water=vec3(.052,.046,.045)+vec3(.24,.28,.32)*(rim*.36+ice.r*.21+silver*.95+rings);
        vec3 frost=vec3(.024,.051,.083)+vec3(.21,.42,.71)*(wet*(.22+.34*ridge)+crystal*(.82+1.05*glitter));
        frost+=vec3(.46,.92,1.55)*needles*(wet*.18+1.29*crystal);
        float alpha=max(wet*mix(.61,.93,frozen),frozen*min(1.,crystal*3.7));
        if(alpha<.003)discard;
        gl_FragColor=vec4(mix(water,frost,frozen),alpha);
      }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(1.18,.59),mat);
  mesh.rotation.order='YXZ';mesh.rotation.x=-Math.PI/2;
  mesh.name='Ice ferns on the mop stroke';
  return mesh;
}
