// The room's original 4× PepoTurtle is a still. Let it swim in light without
// changing its drawing. All distances below are in auditorium metres.
const artwork=new URL('../../avatar-4x/images/6852dc338f9bf.png',import.meta.url);
const tau=Math.PI*2;

function makeSpirit(T,stage){
  const uniforms={art:{value:null},life:{value:0},clock:{value:0},face:{value:1},flash:{value:0},depart:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=(uv-.5)*1.44+.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D art;
      uniform float life,clock,face,flash,depart;
      vec4 sampleFace(vec2 p){
        vec2 d=abs(p-.5);
        vec4 col=texture2D(art,clamp(p,0.,1.));
        col.a*=1.-smoothstep(.485,.504,max(d.x,d.y));
        return col;
      }
      float field(vec2 p){
        vec2 k=floor(p);
        vec2 f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 q=dot(k,vec2(37.31,83.71))+vec4(0.,37.31,83.71,121.02);
        vec4 n=fract(sin(q)*4216.21);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
      void main(){
        vec2 p=vec2(.5+(st.x-.5)*face,st.y);
        vec4 a=sampleFace(p);
        vec2 texel=1./vec2(textureSize(art,0));
        vec3 blurred=(sampleFace(p+vec2(texel.x,0.)).rgb+sampleFace(p-vec2(texel.x,0.)).rgb+
          sampleFace(p+vec2(0.,texel.y)).rgb+sampleFace(p-vec2(0.,texel.y)).rgb)*.25;
        a.rgb=max(vec3(0.),a.rgb+.84*(a.rgb-blurred));
        float nearA=0.,farA=0.;
        for(int i=0;i<12;i++){
          float w=float(i)*.5235988;
          vec2 dir=vec2(cos(w)*.75,sin(w));
          nearA+=sampleFace(p+dir*.025).a;
          farA+=sampleFace(p+dir*.071).a;
        }
        nearA/=12.;farA/=12.;
        float fringe=abs(a.a-nearA)*1.65+abs(a.a-farA)*.58;
        float currents=field(p*6.+vec2(clock*.53,-clock*.87));
        float surface=.5+.5*sin(23.*p.y+11.*p.x+currents*4.-clock*5.);
        float v=dot(a.rgb,vec3(.25,.66,.09));
        vec3 cool=vec3(.24,.87,1.54);
        vec3 body=mix(a.rgb*1.56,vec3(.57,1.54,1.85)*v,.28);
        body+=v*(.15+.28*surface)*cool;
        // Keep the impact light outside the drawing, away from the eyes.
        float outline=fringe*(.66+currents*.51+.20*flash);
        float alpha=clamp(a.a*.95+outline+farA*.42,0.,1.);
        float broken=field(p*27.+vec2(0.,clock*.71));
        float dissolve=1.-smoothstep(.85,1.17,depart*1.77+.51*(1.-p.y)-.5*broken);
        if(alpha*life*dissolve<.003)discard;
        vec3 lit=mix(cool*.55,body,smoothstep(.15,.78,a.a));
        lit+=vec3(.83,1.88,2.63)*(outline*1.91+depart*broken*.56);
        lit*=1.-.22*flash*smoothstep(.70,.97,nearA);
        gl_FragColor=vec4(lit,alpha*life*dissolve);
      }`
  });
  const turtle=new T.Mesh(new T.PlaneGeometry(1.44*43/32,1.44),material);
  turtle.name='PepoTurtle · silver guardian';
  turtle.renderOrder=17;
  // Shield only the opaque drawing from the audience pass. Luminous wisps
  // remain translucent against the crowd. Share the same geometry and UVs.
  const matte=new T.Mesh(turtle.geometry,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:true,colorWrite:false,
    side:T.DoubleSide,forceSinglePass:true,vertexShader:material.vertexShader,
    fragmentShader:`
      varying vec2 st;uniform sampler2D art;uniform float face,life;
      void main(){
        vec2 p=vec2(.5+(st.x-.5)*face,st.y);
        if(max(abs(p.x-.5),abs(p.y-.5))>.526)discard;
        // Let the silver edge sit just in front of rear-row emotes too.
        // Preserve the open gaps between the feet, shell and head.
        float edge=texture2D(art,clamp(p,0.,1.)).a;
        for(int i=0;i<6;i++){
          float a=1.04719755*float(i);
          vec2 q=p+.022*vec2(.75*cos(a),sin(a));
          edge=max(edge,texture2D(art,clamp(q,0.,1.)).a);
        }
        if(edge*life<.49)discard;
        gl_FragColor=vec4(0.);
      }`
  }));
  matte.renderOrder=19;
  turtle.add(matte);stage.add(turtle);
  return {turtle,uniforms};
}

function makeWake(T,stage,size){
  const geometry=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(size*6),3).setUsage(T.DynamicDrawUsage);
  const uv=[],index=[];
  for(let i=0;i<size;i++){
    uv.push(i/(size-1),0,i/(size-1),1);
    const k=2*i;
    if(i)index.push(k-2,k-1,k,k,k-1,k+1);
  }
  geometry.setAttribute('position',position);
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(index);
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{energy:{value:0},clock:{value:0}},
    vertexShader:`varying vec2 flow;void main(){flow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 flow;
      uniform float energy,clock;
      void main(){
        float u=flow.x,v=flow.y*2.-1.;
        float wave=(.09+.38*u)*sin(6.2*u-clock*3.3+.6*sin(clock*1.37));
        float a=wave+.14*sin(12.*u-clock*4.1);
        float b=wave-.16+.24*cos(u*9.7-clock*3.);
        float swirl=.61+.24*sin(u*28.+v*13.-clock*8.6)+.15*sin(59.*u-clock*2.2-v*8.6);
        float light=.23*exp(-v*v*5.)+swirl*(.45*exp(-56.*(v-a)*(v-a))+.23*exp(-104.*(v-b)*(v-b)));
        float fade=pow(max(0.,1.-u),1.49)*smoothstep(.0,.12,u)*(1.-smoothstep(.69,1.,abs(v)));
        gl_FragColor=vec4(.36,1.31,2.16,light*energy*fade);
      }`
  }));
  mesh.frustumCulled=false;
  mesh.name='Moonlit wake';
  mesh.renderOrder=12;
  stage.add(mesh);
  return {mesh,position};
}

// A thin front of frost bursts sideways at contact. The lower edge breaks
// sooner, leaving a spray carried upward by the retreating cloth.
function makePressureWave(T,stage){
  const surface=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.AdditiveBlending,uniforms:{age:{value:0},seed:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st; uniform float age,seed;
      void main(){
        float d=length(st);
        float a=atan(st.y,st.x+.00001);
        float ripple=.56*sin(7.*a+seed+age*2.6)+.27*sin(17.*a+age*5.4)+.17*sin(37.*a+age*11.);
        float relief=.73+.27*sin(a*3.+seed);
        float r=d-.71-(.038+.13*age)*ripple;
        float edge=exp(-2400.*r*r)+.25*exp(-125.*r*r);
        float s=sin(12.*a+seed+2.1*sin(a*9.-3.*age)+d*9.);
        float fringe=smoothstep(.15,.86,s);
        float curl=.29*exp(-115.*(r+.11+.10*s)*(r+.11+.10*s))*fringe;
        float water=clamp(.31+.51*st.y+.55*ripple+.26*fringe-age*.78,0.,1.);
        float alpha=(edge+curl)*relief*water*(1.-age)*(1.-age);
        gl_FragColor=vec4(.52,1.29,1.88,alpha);
      }`
  }));
  surface.name='Displaced rime';
  surface.renderOrder=15;
  stage.add(surface);
  return surface;
}

function sparks(T,stage,count){
  const geometry=new T.BufferGeometry();
  const dots=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const gain=new T.BufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',dots);geometry.setAttribute('gain',gain);
  const points=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float gain; varying float g;
      void main(){
        g=gain;
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((6.+15.*g)/max(.6,-v.z),1.2,13.);
      }`,
    fragmentShader:`
      varying float g;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=exp(-dot(p,p)*23.)+exp(-dot(p,p)*122.)*1.4;
        gl_FragColor=vec4(.51,1.57,2.41,g*a);
      }`
  }));
  points.frustumCulled=false;
  points.renderOrder=18;
  points.name='Silver droplets · impact spray';
  stage.add(points);
  return {points,dots,gain};
}

export function createSilver({T,stage,signal}){
  const {turtle,uniforms}=makeSpirit(T,stage);
  const {mesh,position}=makeWake(T,stage,62);
  const {points,dots,gain}=sparks(T,stage,352);
  const shock=makePressureWave(T,stage);
  const core=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial({color:new T.Color(3,4,5)}));
  const glow=new T.Sprite(new T.SpriteMaterial({color:new T.Color(.32,1.1,1.9),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  const dim=128,pixels=new Uint8Array(dim*dim*4);
  for(let i=0;i<dim*dim;i++){
    const r=Math.hypot(i%dim-63.5,Math.floor(i/dim)-63.5)/64;
    pixels.set([255,255,255,Math.round(255*Math.max(0,1-r)**3.25)],4*i);
  }
  const tex=new T.DataTexture(pixels,dim,dim);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  glow.material.map=tex;
  glow.renderOrder=11;stage.add(glow,core);
  const v=()=>new T.Vector3(),p=v(),prev=v(),side=v(),toward=v(),vel=v(),dir=v(),right=v(),up=v().set(0,1,0);
  const hits=[80,83,87];
  const lastSide=v(),ahead=v(),behind=v();
  const rotation=new T.Matrix4();
  const hash=n=>{const h=Math.sin(n*7.123+1.53)*8341.8;return h-Math.floor(h)};
  const random=Array.from({length:dots.count},(_,i)=>[hash(i),hash(i+757),hash(i+1309),hash(i+2412)]);
  return {
    async prepare(){
      const response=await fetch(artwork,{signal});
      if(!response.ok)throw Error('Could not load the 4× PepoTurtle emote');
      const bmp=await createImageBitmap(await response.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none'});
      if(signal.aborted){bmp.close();signal.throwIfAborted()}
      const art=new T.Texture(bmp);art.colorSpace=T.SRGBColorSpace;art.needsUpdate=true;
      uniforms.art.value=art;
    },
    frame(t,c){
      const step=(a,b)=>T.MathUtils.smoothstep(t,a,b);
      const power=c.silverPower,life=step(71.8,72.65)*(1-step(98.1,99.72));
      // Reuse the wand's light before the caster enters the shot. A pin of
      // condensed breath tears away first, then the full living emote follows.
      const ember=step(44.48,45.62)*(1-step(46.6,48.15));
      turtle.visible=life>.002;
      core.visible=power>.001&&life<.98;
      mesh.visible=t>72&&t<94;
      glow.visible=power>.001;
      points.visible=t>69&&t<100;
      const at=t>=87?87:t>=83?83:t>=80?80:72;
      const wave=(t-at)/(at===87?1.06:.73);
      shock.visible=at>=80&&wave>=0&&wave<1;
      if(ember>.001){
        const draw=step(44.88,47.34);
        core.visible=glow.visible=true;
        core.position.copy(c.soul);
        core.position.x+=c.hook*(.063+.115*draw);
        core.position.y+=.145+.168*draw;
        core.position.z-=.11;
        core.scale.setScalar(ember*(.012+.002*Math.sin(13*t)));
        glow.position.copy(core.position);
        glow.scale.setScalar(.34+.19*draw);
        glow.material.opacity=ember*.78;
        return;
      }
      if(!power&&!points.visible)return;
      const flash=Math.max(...hits.map(at=>Math.exp(-((t-at)**2)/.073)));
      const push=c.strokeAt(t);
      const catchStroke=c.strokeAt(t+.32);
      const coast=c.strokeAt(t-.34);
      const size=(.17+.55*step(71.85,72.8)+.061*step(75,79)-.37*step(87.2,89.8)-.12*step(91,94))*(1-.53*step(98,99.5));
      const landing=step(88.25,89.84);
      turtle.position.copy(c.silver);
      dir.subVectors(c.focus,c.eye).normalize();
      right.crossVectors(dir,up).normalize();
      turtle.quaternion.setFromRotationMatrix(rotation.lookAt(c.eye,c.focus,up));
      if(shock.visible){
        c.silverAt(at,shock.position);
        shock.position.x+=at===87?.23*c.hook:.33*c.side;
        shock.position.y+=at===87?-.1:.093;
        shock.quaternion.copy(turtle.quaternion);
        shock.rotateY((at===83?.77:-.49)*c.side);
        shock.rotateX(.19+.38*wave);
        const spread=.29+(at===87?3.48:2.69)*(1-(1-wave)**2);
        shock.scale.set(spread,spread*.82,1);
        shock.material.uniforms.age.value=wave;
        shock.material.uniforms.seed.value=at;
      }
      c.silverAt(t+.08,vel);c.silverAt(t-.08,p);vel.sub(p);
      const heading=vel.dot(right);
      // Turn at the crest of a bound, then look back at the rescued guest.
      // Follow the projected course instead of guessing which aisle holds
      // the caster. A half-second lookahead lets the head lead on a bend.
      c.silverAt(t+.61,p);c.silverAt(t-.38,prev);
      p.sub(prev);
      // Both sides of the cut look up the aisle. Use its stable axis as
      // the camera changes angle so a near-vertical glide never double flips.
      const aisle=step(76.05,76.72)*(1-step(77.32,78.04));
      const projected=T.MathUtils.lerp(p.dot(right),-p.x,aisle);
      const course=Math.tanh(5.1*projected-.39*c.side);
      const turn=T.MathUtils.lerp(course,c.perch,step(84.4,85.36));
      const direction=T.MathUtils.lerp(turn,-c.perch,step(87.61,88.37))
        +2*c.perch*step(90.55,91.37);
      const facing=Math.sign(direction)||1;
      // A push tips the nose up. Let the shell settle before the next catch.
      // Keep the artwork at native aspect, using yaw for the foreshortening.
      const check=step(94.25,95.5)*(1-step(96.17,97.58));
      const nod=Math.sin(Math.PI*step(96.28,97.15));
      const tilt=(.14*push-.087*catchStroke-.068*coast+.245*Math.tanh(vel.y*3.4))*(1-landing)
        -.215*check+.061*nod+.082*flash;
      turtle.rotateZ(tilt*facing);
      const bank=1-Math.abs(direction);
      turtle.rotateY(facing*(bank*1.03+.12*coast-.065*push+.089*check)+.15*heading);
      turtle.scale.setScalar(size*(.1+.9*life));
      uniforms.clock.value=t;uniforms.life.value=life;uniforms.face.value=facing;
      uniforms.flash.value=flash;uniforms.depart.value=step(97.6,99.55);
      const radius=.045*power*(1+.12*Math.sin(t*7.5));
      core.scale.setScalar(radius*(1-life));
      core.position.copy(c.silver);
      glow.position.copy(turtle.position);
      glow.material.opacity=(.34+push*.07+flash*.046)*power;
      glow.scale.setScalar(radius*15+life*size*(2.25+flash*.86));
      if(mesh.visible){
        mesh.material.uniforms.energy.value=life*(.85+.35*coast)*(1-step(88.3,94));
        mesh.material.uniforms.clock.value=t;
        for(let i=0;i<62;i++){
          const u=i/61;
          const sample=t-u*1.13;
          c.silverAt(sample,p);
          // The camera sometimes looks straight along a turn. Preserve the
          // ribbon's handedness and keep both rails inside its bend radius.
          toward.subVectors(c.eye,p).normalize();
          c.silverAt(sample+.09,ahead).sub(p).cross(toward);
          c.silverAt(sample-.09,behind).sub(p).negate().cross(toward);
          side.addVectors(ahead,behind);
          const arc=side.length()*.5;
          const bend=ahead.normalize().distanceTo(behind.normalize());
          if(!i)lastSide.copy(arc>.0001?side:up).normalize();
          if(side.dot(lastSide)<0)side.negate();
          side.normalize().lerp(lastSide,1-.83*T.MathUtils.smoothstep(arc,.001,.038)).normalize();
          lastSide.copy(side);
          const bloom=c.strokeAt(sample);
          const width=size*(.28+.51*Math.sin(u*Math.PI))*(1-.65*u)*(.91+.56*bloom);
          const limit=.82*arc/(bend+.027);
          side.multiplyScalar(width*limit/Math.hypot(width,limit));
          position.setXYZ(i*2,p.x-side.x,p.y-side.y,p.z-side.z);
          position.setXYZ(i*2+1,p.x+side.x,p.y+side.y,p.z+side.z);
        }
        position.needsUpdate=true;
      }
      if(!points.visible)return;
      for(let i=0;i<dots.count;i++){
        const [a,b,r,j]=random[i];
        let intensity=0;
        if(i<200){
          const age=(t*.78+a)%1,angle=b*tau+age*1.8;
          c.silverAt(t-age*1.45,p);
          const spread=(.042+.29*life)*(.43+.64*r)*(.54+age)*(1+.38*c.strokeAt(t-age*1.45));
          p.x+=Math.cos(angle)*spread;
          p.z+=Math.sin(angle)*spread;
          p.y+=(j-.4)*spread*2+age*.23;
          intensity=(1-age)**2*(.23+.71*r)*power;
        }else{
          const age=(t-at)/1.4;
          c.silverAt(at,p);
          if(age>=0&&age<1){
            const distance=(1-(1-age)**3)*(.35+a*1.5);
            p.x+=distance*Math.cos(b*tau);
            p.z+=distance*Math.sin(b*tau);
            p.y+=distance*(j-.28)*2-age*age*.85;
            intensity=(1-age)**2*(.45+.55*r);
          }
        }
        dots.setXYZ(i,p.x,p.y,p.z);gain.setX(i,intensity);
      }
      dots.needsUpdate=gain.needsUpdate=true;
    }
  };
}
