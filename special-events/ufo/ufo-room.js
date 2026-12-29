import {createNeutralShell} from '../../shared/auditorium-neutral-shell.js';
import {disposeOwned} from '../../shared/event-dispose.js';

// A distant star field. Use the view rotation alone so a camera dolly doesn't
// drag stars across the sky. Stereographic coordinates avoid a seam overhead.
function nightSky(T){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=2048;
 const ctx=canvas.getContext('2d');
 let seed=47291;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const colors=['#a6bcff','#c3e8ff','#fff2d8','#f9f9ff'];
 for(let i=0;i<3700;i++){
  const x=random()*2048,y=random()*2048,r=.39+.89*random()**7;
  const color=colors[Math.floor(random()*colors.length)];
  if(r>1.17){
   const halo=ctx.createRadialGradient(x,y,0,x,y,r*3);
   halo.addColorStop(0,color+'32');halo.addColorStop(1,color+'00');
   ctx.fillStyle=halo;ctx.fillRect(x-10,y-10,20,20);
  }
  ctx.globalAlpha=.2+random()*.7;
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=1;
 }
 const stars=new T.CanvasTexture(canvas);
 const values=new Uint8Array(256*256);
 for(let i=0;i<values.length;i++)values[i]=random()*256;
 const grain=new T.DataTexture(values,256,256,T.RedFormat);
 grain.wrapS=grain.wrapT=T.RepeatWrapping;
 grain.magFilter=grain.minFilter=T.LinearFilter;
 grain.needsUpdate=true;
 const material=new T.ShaderMaterial({
  uniforms:{stars:{value:stars},grain:{value:grain}},
  side:T.BackSide,depthWrite:false,toneMapped:false,
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);
    gl_Position=p.xyww;
   }`,
  fragmentShader:`
   uniform sampler2D stars,grain;
   varying vec3 ray;
   float haze(vec2 p){
    vec2 cell=floor(p), f=fract(p);
    return texture2D(grain,(cell+f*f*(3.-2.*f)+.5)/256.).r;
   }
   void main(){
    vec3 d=normalize(ray);
    vec2 uv=d.xz/(1.+max(0.,d.y))*.5+.5;
    vec2 p=uv*vec2(9.,17.)+vec2(3.7,10.);
    float veil=.53*haze(p)+.27*haze(p*2.1)+.14*haze(p*4.3)+.06*haze(p*9.);
    float band=exp(-5.*abs(d.x*.36+d.z*.28+d.y*.68-.54+.24*(veil-.5)));
    vec3 sky=mix(vec3(.023,.029,.079),vec3(.003,.005,.021),smoothstep(.01,.93,d.y));
    sky+=vec3(.009,.041,.065)*band*smoothstep(.31,.82,veil);
    vec4 star=texture2D(stars,uv);
    sky+=star.rgb*star.a*.74*smoothstep(.015,.28,d.y);
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
   }`
 });
 const sky=new T.Mesh(new T.SphereGeometry(1,32,20),material);
 sky.name='Alien Abduction · night sky';
 sky.frustumCulled=false;
 sky.renderOrder=50;
 return sky;
}

export async function createRoom(T,rig,signal){
 const shell=await createNeutralShell(T,signal);
 if(signal?.aborted){disposeOwned(shell);signal.throwIfAborted()}
 rig.add(shell);
 // Only remove the overhead plane on this instance. Western keeps its roof.
 const walls=new Map();
 for(const panel of [...shell.children]){
  if(!panel.isMesh)continue;
  if(panel.geometry.type==='PlaneGeometry'&&Math.abs(panel.rotation.x)>1&&panel.position.y>6){
   panel.removeFromParent();
   panel.geometry.dispose();
   panel.material.dispose();
  }else{
   for(const mat of [].concat(panel.material)){
    if(mat.isMeshBasicMaterial&&!walls.has(mat))walls.set(mat,mat.color.clone());
   }
  }
 }
 shell.name='Alien Abduction · cinema lining';
 shell.add(nightSky(T));
 // A soft reflection on the upper wall follows the ship without changing
 // the room light count or adding a transparent layer over the audience.
 const emitter={value:new T.Vector3()},intensity={value:0};
 for(const wall of walls.keys()){
  const base=wall.onBeforeCompile;
  wall.onBeforeCompile=shader=>{
  base.call(wall,shader);
  Object.assign(shader.uniforms,{emitter,intensity});
  shader.vertexShader='varying vec3 liningPoint;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>',
   '#include <begin_vertex>\n liningPoint=(modelMatrix * vec4(position,1.)).xyz;');
  shader.fragmentShader='varying vec3 liningPoint; uniform vec3 emitter; uniform float intensity;\n'+
   shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 delta=liningPoint-emitter;
    float reflected=exp(-dot(delta,delta)*.074)*smoothstep(0.,3.6,-delta.y);
    // Thin moonlit edge at the top of each wall, fading down the fabric.
    diffuseColor.rgb+=vec3(.012,.033,.068)*smoothstep(5.7,6.9,liningPoint.y);
    diffuseColor.rgb+=vec3(.042,.068,.091)*smoothstep(6.865,6.89,liningPoint.y);
    diffuseColor.rgb+=vec3(.012,.125,.116)*reflected*intensity;
   `);
  };
 }
 const shade=new T.Color();
 return (visible,dark,ship,beam=0)=>{
  shell.visible=visible;
  if(!visible)return;
  if(ship)emitter.value.copy(ship).applyMatrix4(rig.matrixWorld);
  intensity.value=ship?(.37+.63*beam)*dark:0;
  shade.setRGB(1-.63*dark,1-.52*dark,1-.22*dark);
  for(const [mat,base] of walls)mat.color.copy(base).multiply(shade);
 };
}
