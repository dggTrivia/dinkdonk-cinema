// A twisting volume seen edge-on, tapering to the moving throat. The axial
// coordinate is transported with the breath rather than pinned to the camera.
export function makeBreath(T,stage,phase){
  const uniforms={
    base:{value:new T.Vector3()},tip:{value:new T.Vector3()},
    side:{value:new T.Vector3()},up:{value:new T.Vector3()},
    clock:{value:0},strength:{value:0},size:{value:0}
  };
  const stream = `
    uniform vec3 base,tip,side,up;
    uniform float clock,strength,size;
    vec3 neck(float u){
      float width=size*sin(3.141593*u);
      float arc=.35*sin(5.7*u-2.2*clock)+.19*sin(u*13.-2.92*clock);
      return mix(base,tip,u)+width*(side*(arc-.2)+up*.39*sin(7.1*u-clock*2.03));
    }
    float diameter(float u){
      return size*(.23+.92*(1.-u)+.53*sin(u*3.141593))*(.91+.09*sin(23.*u-clock*6.4));
    }
  `;
  const vapor=new T.Mesh(new T.PlaneGeometry(1,1,48,1),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:stream+`
      varying vec2 st;
      void main(){
        st=vec2(uv.x,uv.y*2.-1.);
        vec3 p=neck(st.x)+side*st.y*diameter(st.x);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform float clock,strength;
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 q=vec4(0.,1.,67.,68.)+dot(i,vec2(1.,67.));
        q=fract(q*.1031);
        q*=q+33.33;
        q=fract(q*(q+q));
        return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);
      }
      void main(){
        float u=st.x;
        vec2 p=vec2(4.6*u-clock*2.1,st.y*5.);
        float coarse=noise(p+vec2(0.,clock*.53));
        float eddy=noise(p*1.87+coarse*1.85+vec2(-clock*.52,clock*.26));
        float fine=noise(p*4.51+eddy*1.83+coarse);
        float v=st.y+.34*(coarse-.5)+.14*(eddy-.5);
        float fineVein=exp(-98.*v*v)*(.14+.84*eddy);
        float core=exp(-15.*v*v)*(.16+.56*coarse+.28*fine);
        float veil=exp(-4.3*v*v)*smoothstep(.24,.8,coarse*.37+eddy*.41+fine*.22);
        float inhale=.71+.19*sin(clock*2.63-5.4*u)+.1*sin(clock*1.23+1.2);
        float ends=smoothstep(0.,.14,u)*(1.-smoothstep(.954,1.,u));
        float opacity=(fineVein*.23+core*.48+veil*.37)*inhale*strength*ends;
        gl_FragColor=vec4(vec3(.39,.67,.94)+u*vec3(.20,.14,.08),opacity);
      }`
  }));
  vapor.name='Cold exhalation · drawn into the veil';
  vapor.renderOrder=9;
  vapor.frustumCulled=false;
  stage.add(vapor);

  const dust=new T.BufferGeometry();
  let seed=5439;
  dust.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:3*138},()=>{
    seed=(seed*16807)%2147483647;
    return seed/2147483647;
  }),3));
  const motes=new T.Points(dust,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:stream+`
      varying float light;
      void main(){
        float age=fract(clock*(.37+.69*position.x)+position.y);
        float u=age*(.55+.45*age);
        float theta=6.28*position.z+age*3.8;
        vec3 p=neck(u)+diameter(u)*(side*cos(theta)+up*sin(theta))*(.18+.89*position.x);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((2.+position.z*8.)/max(.6,-eye.z),1.,6.);
        light=smoothstep(0.,.32,age)*(1.-smoothstep(.87,1.,age))*strength*(.08+.36*position.y);
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        vec2 p=gl_PointCoord-.5;
        gl_FragColor=vec4(.57,.82,1.16,exp(-18.*dot(p,p))*light);
      }`
  }));
  motes.frustumCulled=false;
  motes.name='Suspended ice crystals';
  motes.renderOrder=10;
  stage.add(motes);
  const axis=new T.Vector3(),toward=new T.Vector3();
  function frame(t,eye,origin,end,power,width,span=1){
    const {base,tip,side,up}=uniforms;
    tip.value.copy(origin).lerp(end,span);
    base.value.copy(origin);
    axis.subVectors(tip.value,base.value);
    vapor.visible=motes.visible=power>.002&&axis.lengthSq()>.003;
    if(!vapor.visible)return;
    axis.normalize();
    side.value.crossVectors(axis,toward.subVectors(eye,origin)).normalize();
    up.value.crossVectors(side.value,axis);
    uniforms.clock.value=t+phase;
    uniforms.strength.value=power;
    uniforms.size.value=width;
  }
  return {frame,close(){vapor.visible=motes.visible=false}};
}
