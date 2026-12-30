// The prize shares its portrait with the returning guest.
export function createLoot(T,map){
  const group=new T.Group(),plinth=new T.Group();
  // Light the original sprite in UV space. The face and its reflection
  // share the same sweep and the auditorium keeps the unlit reward cell.
  const sweep={value:-1};
  const foil=new T.MeshBasicMaterial({map,alphaTest:.12,side:T.DoubleSide});
  foil.onBeforeCompile=shader=>{
    shader.uniforms.glint=sweep;
    shader.fragmentShader='uniform float glint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=vMapUv;
      vec3 src=diffuseColor.rgb;
      float lum=dot(src,vec3(.299,.587,.114));
      float v=smoothstep(.035,.74,lum);
      vec3 gold=mix(vec3(.14,.043,.004),vec3(1.,.48,.033),smoothstep(.03,.53,v));
      gold=mix(gold,vec3(1.,.88,.43),smoothstep(.50,1.,v));
      float edge=1.-smoothstep(.60,.97,diffuseColor.a);
      float eyes=1.-smoothstep(.038,.105,lum);
      float d=abs(p.x+.33*p.y-glint);
      float strip=.52*exp(-d*d*150.)+.24*exp(-d*d*1800.);
      vec3 color=mix(src,gold,.78)+vec3(1.,.81,.44)*(strip+.19*edge);
      diffuseColor.rgb=mix(color,src*.61,eyes);
      diffuseColor.a=smoothstep(.41,.72,diffuseColor.a);
    `);
  };
  const prize=new T.Mesh(new T.PlaneGeometry(.39,.39),foil);
  group.add(prize,plinth);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,0,256);
  for(const [y,col] of [[0,'#fff9df'],[.31,'#ffe8b3'],[.44,'#553919'],[.51,'#1e1608'],[.57,'#fff6cb'],[.8,'#98622a'],[1,'#ffe9bf']])g.addColorStop(y,col);
  c.fillStyle=g;c.fillRect(0,0,512,256);
  for(let i=0;i<8;i++){c.fillStyle=i%2?'#fffef1':'#281910';c.fillRect(i*65,15,21,100)}
  const env=new T.CanvasTexture(canvas);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
  const gold=new T.MeshStandardMaterial({color:0xffbc39,roughness:.215,metalness:.88,envMap:env,envMapIntensity:1.6});
  const black=new T.MeshStandardMaterial({color:0x131722,metalness:.45,roughness:.32,envMap:env});
  const light=new T.MeshBasicMaterial({color:0xffed98});
  function part(p,geo,m,x,y,z){const o=new T.Mesh(geo,m);p.add(o);o.position.set(x,y,z);return o}
  for(const [a,b,h,y,m] of [[.255,.28,.035,.018,black],[.226,.24,.012,.041,light],[.21,.22,.06,.075,black],[.2,.214,.01,.11,gold],[.18,.18,.02,.124,black]]){
    part(plinth,new T.CylinderGeometry(a,b,h,64),m,0,y,0)
  }
  const dial=new T.Group();plinth.add(dial);
  for(const radius of [.116,.153,.253]){
    const ring=part(plinth,new T.TorusGeometry(radius,.0024,6,80),radius===.153?light:gold,0,radius>.2?.036:.135,0);
    ring.rotation.x=Math.PI/2;
  }
  const ticks=new T.InstancedMesh(new T.BoxGeometry(.003,.002,.017),gold,48);
  const stamp=new T.Object3D();
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    stamp.position.set(.135*Math.sin(a),.136,.135*Math.cos(a));
    stamp.rotation.y=a;stamp.scale.z=i%4===0?1.52:.66;
    stamp.updateMatrix();ticks.setMatrixAt(i,stamp.matrix);
  }
  dial.add(ticks);
  const star=new T.Shape();
  star.moveTo(0,1);
  for(const [x,y] of [[.7,0],[0,-1],[-.7,0],[0,1]])star.quadraticCurveTo(0,0,x,y);
  const starShape=new T.ShapeGeometry(star);
  const starlight=light.clone();
  const stars=Array.from({length:8},()=>part(group,starShape,starlight,0,0,0));
  // Each band leaves the pedestal as the prize clears it. The etched
  // rings go dark once the transfer is complete, leaving an empty socket.
  const waves=[0,.28].map(()=>{
    const m=new T.MeshBasicMaterial({color:0xffdb75,transparent:true,opacity:0,
      blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
    const ring=part(plinth,new T.RingGeometry(.97,1,80),m,0,.14,0);
    ring.rotation.x=-Math.PI/2;
    return ring;
  });
  const asleep=new T.Color(0x625749),awake=new T.Color(0xffed98);
  const glow=new T.PointLight(0xffaf28,.32,1.6);
  group.add(glow);
  const dust=new T.BufferGeometry(),v=new Float32Array(300);
  dust.setAttribute('position',new T.BufferAttribute(v,3));
  const sparks=new T.Points(dust,new T.PointsMaterial({size:.016,color:0xffca45,transparent:true,depthWrite:false}));sparks.frustumCulled=false;group.add(sparks);
  return {group,prize,plinth,env,foil,update(t,burst,center,impact,transform){
    sweep.value=((t-18.35+30)%3)*1.13-.49;
    dial.rotation.y=t*.17;
    const won=t>=transform,after=Math.max(0,t-transform);
    stars.forEach((star,i)=>{
      const angle=i*2.4+.22*t,r=(won ? .39 : .255)+.026*Math.cos(t*3+i);
      const flash=Math.pow(Math.max(0,Math.cos(3.55*t+i*2.4)),6);
      star.visible=flash>.01&&(prize.visible||won)&&t>=18&&t<69.4;
      star.position.set(r*Math.cos(angle),r*.82*Math.sin(angle),.02)
        .applyQuaternion(prize.quaternion).add(won?center:prize.position);
      star.scale.setScalar((won ? .052 : .036)*flash*(1-.8*T.MathUtils.smoothstep(t,67,69.4)));
      star.quaternion.copy(prize.quaternion);star.rotateZ(.21*Math.sin(t*3+i));
    });
    waves.forEach((o,i)=>{
      const u=T.MathUtils.clamp((t-55.74-i*.28)/1.26,0,1);
      o.visible=u>0&&u<1;
      o.position.y=.14+.21*u;
      o.scale.setScalar(.128+.36*(1-(1-u)**2));
      o.material.opacity=.78*Math.sin(Math.PI*u)*(1-u);
    });
    light.color.copy(awake).lerp(asleep,T.MathUtils.smoothstep(t,56.45,58.34));
    glow.position.copy(won?center:prize.position);
    glow.visible=prize.visible||(won&&t<69.4);
    glow.intensity=.24+.06*Math.sin(t*4)+burst*2.1;
    sparks.visible=won&&burst>.005;sparks.material.opacity=burst;
    if(!sparks.visible)return;
    sparks.position.copy(impact);
    sparks.material.size=.018-.008*T.MathUtils.smoothstep(after,0,1);
    for(let i=0;i<100;i++){
      const a=i*2.4+after*.5,r=(.03+Math.min(after,1.2)*(.18+(i%13)*.038));
      const drift=((i*.618)%1-.48)*Math.min(after,1.2)*1.25;
      v.set([r*Math.cos(a)+after*.09,drift+r*Math.sin(a)-.09*after*after,.52*r*Math.sin(a*2)],i*3);
    }
    dust.attributes.position.needsUpdate=true;
  }}
}
