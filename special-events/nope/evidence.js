/** An isolated, inward-facing muscular passage. The camera travels along +Z.
 * Rings contract in sequence; the spiral seam never needs a transparent sort. */
export function makePassage(T, stage){
 const tube=new T.CylinderGeometry(1,1,26,240,324,1,true);
 tube.rotateX(Math.PI/2);
 const clock={value:0};
 const tissue=new T.ShaderMaterial({
  uniforms:{clock},side:T.BackSide,
  vertexShader:`
    uniform float clock;
    varying vec3 vp;
    varying vec3 tissue;
    void main(){
      float z=position.z+13.,a=atan(position.y,position.x);
      float wave=z*2.7-clock*3.8+.42*sin(a*3.+z);
      float squeeze=smoothstep(.34,1.,sin(wave));
      float pinch=smoothstep(8.1,10.3,clock);
      float seam=a*9.+z*.84+.6*sin(2.*z+.9*clock);
      float r=1.38+.14*cos(seam)+.045*cos(seam*2.1+z)+.055*sin(wave*3.)
             -.6*squeeze-.18*sin(a*2.+z*.7-clock);
      r*=1.-.91*pinch*smoothstep(2.,4.,z-1.05*clock);
      vec2 bend=vec2(.2*cos(z*.68+clock),.18*sin(z*.49+clock*.5));
      vec3 p=vec3(position.xy*r+bend,position.z);
      tissue=vec3(position.xy,z);
      vec4 eye=modelViewMatrix*vec4(p,1.);
      vp=eye.xyz;
      gl_Position=projectionMatrix*eye;
    }`,
  fragmentShader:`
    uniform float clock;
    varying vec3 vp,tissue;
    void main(){
      vec3 n=normalize(cross(dFdx(vp),dFdy(vp)));
      vec3 v=normalize(-vp);
      vec3 l=normalize(vec3(.34,.72,-2.7)-vp);
      float wet=pow(max(0.,dot(n,normalize(l+v))),34.);
      float a=atan(tissue.y,tissue.x),z=tissue.z;
      float filament=sin(87.*a+sin(z*5.+a)*4.+3.*z);
      float vein=pow(.5+.5*sin(18.*a+z+sin(a*7.+z*3.)*1.7),10.);
      float pulse=.56+.28*sin(z*1.7-clock*4.)+.11*sin(9.*a-z);
      vec3 skin=mix(vec3(.12,.008,.004),vec3(.82,.132,.062),pulse);
      skin*=1.-.45*vein+.08*filament;
      vec3 color=skin*(.18+.76*max(0.,dot(n,l)))+vec3(1.,.69,.54)*wet*.18;
      color*=exp(-.26*length(vp))*(1.-smoothstep(8.6,10.4,clock));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
 });
 const tunnel=new T.Mesh(tube,tissue);
 tunnel.position.set(0,0,53);tunnel.frustumCulled=false;
 const stop=new T.Mesh(new T.CircleGeometry(3,32),new T.MeshBasicMaterial({color:0x080002,side:T.DoubleSide}));
 stop.position.set(0,0,65);
 const set=new T.Group();set.add(tunnel,stop);stage.add(set);
 set.visible=false;
 return {frame(t,eye,aim){
   set.visible=t>=47.6&&t<50.5;
   if(!set.visible)return;
   const u=clock.value=t-47.6;
   eye.set(.071*Math.cos(3.3*u),.095*Math.sin(2.2*u),40.45+1.05*u);
   aim.set(.14*Math.sin(1.6*u),.16*Math.cos(u),eye.z+2.9);
 }};
}

// A broken leather strap, brass bezel, separate second hand and two kernels.
export function makeEvidence(T,stage){
 const group=new T.Group(),watch=new T.Group();
 stage.add(group);group.add(watch);
 const mat=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide});
 const brass=mat(0xb48746),edge=mat(0xfdd495),ink=mat(0x191418),hide=mat(0x492319),blood=mat(0x810e10);
 function part(parent,geo,m,x,y,z){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;
 }
 function box(x,y,z,w,h,d,m){return part(watch,new T.BoxGeometry(w,h,d),m,x,y,z)}
 for(const s of [-1,1]){
  box(0,s*.156,0,.092,.15,.025,hide);
  box(0,s*.113,-.008,.14,.021,.03,brass);
  for(let j=0;j<3;j++)box(0,s*(.14+j*.032),-.014,.01,.012,.003,ink);
 }
 for(const [r,z,m] of [[.123,0,brass],[.106,-.013,ink],[.093,-.016,mat(0xffebbf)]]){
  part(watch,new T.CircleGeometry(r,44),m,0,0,z);
 }
 part(watch,new T.TorusGeometry(.113,.008,6,48),edge,0,0,-.009);
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6;
  box(.079*Math.sin(a),.079*Math.cos(a),-.018,.005,.015,.002,ink).rotation.z=-a;
 }
 box(.015,.018,-.021,.008,.066,.003,ink).rotation.z=-.7;
 box(-.024,-.012,-.022,.005,.07,.003,ink).rotation.z=2.03;
 const hand=new T.Group();watch.add(hand);
 part(hand,new T.BoxGeometry(.003,.085,.002),blood,0,.029,-.024);
 for(let i=0;i<17;i++){
  const a=i*19.71;
  part(watch,new T.CircleGeometry(.003+(i%4)*.003,9),blood,.055+Math.cos(a)*.046,-.048+Math.sin(i*6.73)*.055,-.026);
 }
 const seeds=[0,1,2].map(()=>{
  const o=new T.Group();group.add(o);
  for(let i=0;i<5;i++){
   const a=i*1.257;
   part(o,new T.DodecahedronGeometry(.027,0),mat([0xf1be61,0xfbe7ae,0xfff8dc,0xd88d33,0xffe396][i]),.021*Math.sin(a),.018*Math.cos(a),.012*Math.sin(a*2));
  }
  return o;
 });
 const pool=new T.Group();group.add(pool);
 for(let i=0;i<33;i++){
  const d=.07+(i%11)*.019;
  const o=part(pool,new T.CircleGeometry(i===0?.132:.004+(i%5)*.003,14),i%3===0?mat(0x560b0d):blood,
   i===0?0:d*Math.sin(i*8),.001,i===0?0:d*Math.cos(i*3.4));
  o.rotation.x=-Math.PI/2;o.scale.y=.67;
 }
 const sm=T.MathUtils.smoothstep;
 return {watch,kernel:seeds[0],frame(t,seat,mouth){
  const {x,y,z}=seat;
  const first=seeds[0];
  first.visible=t>=.6&&t<5;
  first.position.set(x+.25+.045*Math.sin(3*t),y+.17+sm(t,.7,4.45)*.71,z-.14);
  first.rotation.set(t*2,t*1.8,0);
  watch.visible=t>=61.6&&t<78.6;
  pool.visible=t>=64.15&&t<78.6;
  const fall=sm(t,61.6,64.15),hop=Math.max(0,t-64.15);
  const bounce=Math.abs(Math.sin(hop*10))*Math.exp(-hop*5);
  watch.position.copy(mouth).lerp(seat,fall*fall);
  watch.position.y+=.065+.17*bounce;
  watch.position.z-=.13;
  watch.rotation.set(1.04*fall+(1-fall)*10+.47*bounce,4.2*(1-fall),-.52+(1-fall)*19);
  hand.rotation.z=Math.floor(2*t)*Math.PI/60;
  pool.position.set(x,y+.018,z-.14);pool.scale.setScalar(sm(t,64.14,64.9));
  for(let i=1;i<3;i++){
   const k=seeds[i],u=t-64.37-.23*i;
   k.visible=u>-.7&&t<78.6;
   k.position.set(x+(i===1?-.2:.19),y+.056+(u<0?4.9*u*u:.18*Math.abs(Math.sin(u*12))*Math.exp(-4*u)),z-.23);
   k.rotation.set(2*i+5*Math.min(0,u),u<0?u*8:0,0);
  }
 }};
}
