// Two pleated membranes in front of the live atlas card. Their depth actually
// occludes its edges, so a transparent avatar can keep animating normally.
export function makeFolds(T,stage){
 const group=new T.Group(), clock={value:0}, pressure={value:0};
 stage.add(group);group.visible=false;
 const plane=new T.PlaneGeometry(1,1,128,100);
 for(const sign of [-1,1,0]){
  const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{clock,pressure,dir:{value:sign}},
   vertexShader:`
   varying vec3 p;
   uniform float clock,pressure,dir;
   void main(){
    float u=uv.x,v=uv.y*4.-2.,t=clock;
    float w=sin(v*3.+dir+t*2.8)+.38*sin(v*6.1-t*3.);
    float edge=.46-.33*pressure+.062*w+.06*sin(t*2.)*dir-.104*v*v;
    edge-=.55*smoothstep(5.48,6.65,t);
    float fold=u*18.+w*.35+sin(v*1.9+t)*.64;
    float bulge=.39*sin(3.14159*pow(u,.56))+.1*sin(fold)+.04*cos(fold*1.8);
    p=vec3(dir*(edge+2.85*u),v,42.84-bulge-.32*pressure);
    if(dir==0.)p=vec3(position.xy*7.,44.5+.24*sin(v*4.+t));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`
   varying vec3 p;
   uniform float clock,pressure,dir;
   void main(){
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float t=clock;
    vec2 q=p.xy+vec2(.1*sin(p.y*3.+t),.16*t);
    float grain=.5+.5*sin(q.x*53.+3.*sin(q.y*6.)+1.6*sin(q.x*21.));
    float strand=.5+.5*cos(q.x*18.+3.*sin(q.y*3.+q.x*4.));
    float amber=.52+.38*sin(3.*q.x+q.y*2.+.55*sin(5.*q.y));
    vec3 light=normalize(vec3(-dir,.36,-.23));
    float diffuse=max(0.,dot(n,light));
    float film=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,-1.)))),8.);
    vec3 col=mix(vec3(.064,.006,.002),vec3(.76,.173,.017),amber);
    col*=.13+.45*diffuse+.12*strand+.035*grain;
    col+=vec3(.24,.07,.019)*film;
    if(dir==0.)col=mix(vec3(.31,.009,.006),vec3(1.,.275,.043),amber)*(.65+.21*strand);
    else col*=.88; // Shade only the foreground membranes.
    col*=exp(-.75*dot(p.xy,p.xy))*(1.-.47*pressure)*(.86+.12*sin(t*5.));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`});
  const mesh=new T.Mesh(plane,m);mesh.frustumCulled=false;group.add(mesh);
 }
 const sm=T.MathUtils.smoothstep;
 return function squeeze(t,s,guest,eye,aim){
  group.visible=t>=50.5&&t<58.4;
  if(!group.visible)return false;
  const u=clock.value=t-50.5;
  const k=pressure.value=.65*sm(u,.7,1.65)*(1-sm(u,1.9,2.6))+.8*sm(u,2.8,3.6)*(1-sm(u,4,4.7))+sm(u,4.8,5.9);
  eye.set(.024*Math.sin(u*3),.05*Math.cos(u*2),40.36+.44*sm(u,0,6));
  aim.set(0,0,43);
  s.sprites=s.sprites.filter(o=>o.actorKey===guest.key&&o.face);
  for(const o of s.sprites){
   const angle=.15*Math.sin(u*5)+k*.12,co=Math.cos(angle),si=Math.sin(angle);
   const w=Math.hypot(...o.quad[1].map((v,i)=>v-o.quad[0][i]));
   const h=Math.hypot(...o.quad[2].map((v,i)=>v-o.quad[0][i]));
   const ratio=T.MathUtils.clamp(w/h,.58,1.64);
   o.cctvCorners=[0,1,2,3].map(i=>{
    const a=(i%2?-.5:.5)*Math.min(1.16,1.08*ratio)*(1-.32*k);
    const b=(i<2?.5:-.5)*Math.min(1.2,1.16/ratio)*(1+.09*k);
    return {x:a*co-b*si+.053*Math.sin(u*5),y:b*co+a*si+.082*Math.sin(u*3.8)-.38+.41*sm(u,0,1.3),z:43};
   });
   o.clip=null;o.pixelX=o.pixelY=0;o.ozSepia=.76;
   o.bright=.97-.23*k; // Keep facial detail through peak pressure.
  }
  return true;
 };
}
