import {disposeOwned} from '../../shared/event-dispose.js';

// Bright rectangular reflectors above the kit and dark walls between them.
// Reflection lighting only. The modeled hall supplies the whole visible frame.
function reflections(T) {
  const width=256,height=128, data=new Float32Array(width*height*4);
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const u=x/width,v=y/height;
    const band=Math.cos(2*Math.PI*u*7);
    const panel=(v>.6&&v<.84&&band>.48)||(v>.43&&v<.54&&Math.abs(band)<.16);
    const k=panel?3.4:v>.54?.081:.029;
    data.set([k,.73*k,.46*k,1],(y*width+x)*4);
  }
  const tex=new T.DataTexture(data,width,height,T.RGBAFormat,T.FloatType);
  tex.mapping=T.EquirectangularReflectionMapping;
  tex.needsUpdate=true;
  return tex;
}

function lights(T,scene,list) {
  scene.background = new T.Color(0x100906);
  scene.environment = reflections(T);
  scene.environmentIntensity=.411;
  scene.add(new T.HemisphereLight(0xffe4c3,0x735253,.218));
  for (const source of list) {
    const area=source.type==='AREA';
    const bulb=new T.PointLight(new T.Color().fromArray(source.color),source.power*(area?.164:.078),area?8.8:3.1,1.77);
    bulb.position.fromArray(source.position);
    if(!area)bulb.position.lerp(new T.Vector3(1.1,2.1,.6),.055);
    scene.add(bulb);
  }
}

const vertexShader = 'varying vec2 v;void main(){ v=uv;gl_Position=vec4(position.xy,0.,1.); }';
const fragmentShader = `
varying vec2 v;
uniform sampler2D picture;
uniform sampler2D depths;
uniform vec2 pixel;
uniform float focus,blur,grain,closeUp,practical;
uniform vec2 lamp;
float depthAt(vec2 p){
  return 1.5/(60.-texture2D(depths,p).r*59.975);
}
void main(){
  float z=depthAt(v);
  float radius=clamp(abs(1./z-1./focus)*blur,0.,17.);
  vec3 c=texture2D(picture,v).rgb;
  if(radius>.5){
    float total=1.;
    vec2 spin=vec2(.707,.707);
    for(int i=0;i<18;++i){
      spin=mat2(-.73737,.67549,-.67549,-.73737)*spin;
      vec2 p=v+spin*pixel*sqrt((float(i)+.5)/18.)*radius;
      float weight=smoothstep(-.1,.04,depthAt(p)-z);
      c+=texture2D(picture,p).rgb*weight;total+=weight;
    }
    c/=total;
  }
  vec2 edge=2.*v-1.;
  // Let the wall recede behind the focal plane. Preserve highlights on the brass.
  float rear=smoothstep(.32,2.02,z-focus);
  c*=1.-rear*(.17+.49*closeUp);
  // Dim the near player to frame the focused performer.
  float front=1.-smoothstep(.69,.952,z/focus);
  c*=mix(vec3(1.),vec3(.50,.376,.288),front*closeUp);
  if(practical>0.){
    float d=length((v-lamp)*vec2(2.4,1.));
    float glare=.31*exp(-9.*d)+1.46*(1.-smoothstep(.036,.128,d));
    c+=vec3(1.,.43,.116)*rear*practical*glare;
  }
  c+=vec3(.002,.0024,.005)*rear*(1.-smoothstep(.005,.1,c.r));
  c*=max(.21,1.-.364*dot(edge,edge));
  c=pow(max(vec3(0.),c),vec3(1.07,1.075,1.065));
  c+=vec3(.005,.003,.0025);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+grain));
  gl_FragColor.rgb+=.019*(noise-.5);
}`;

export function createLens(T,win,scene,sources) {
  const canvas=win.document.createElement('canvas');
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  const width=1920, height=800;
  renderer.setSize(width,height,false);
  canvas.style.cssText='display:block;width:100%;height:auto';
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  lights(T,scene,sources);
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const target=new T.WebGLRenderTarget(width,height,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(width,height)
  });
  const u={
    picture:{value:target.texture},depths:{value:target.depthTexture},
    pixel:{value:new T.Vector2(1/width,1/height)},
    lamp:{value:new T.Vector2()},closeUp:{value:0},practical:{value:0},focus:{value:1},blur:{value:0},grain:{value:0}
  };
  const screen=new T.Scene(), ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const pass=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,depthTest:false,depthWrite:false});
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),pass));
  function draw(camera,frame) {
    if(renderer.getContext().isContextLost())throw Error('Rehearsal renderer lost');
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    u.focus.value=camera.focus;
    u.blur.value=42/Math.max(.72,camera.userData.stop);
    const n=camera.userData.cut;
    u.closeUp.value=n>=18&&n<=62?1:n===63?.61:0;
    u.practical.value=n===63?.18:[40,42,52,62].includes(n)?.94:n===32?.51:n===57?.86:0;
    if(n===63)u.lamp.value.set(.024,.916);
    else if(n===32)u.lamp.value.set(.357,.976);
    else if(n===57)u.lamp.value.set(.937,.666);
    else if(n===62)u.lamp.value.set(.213,.61);
    else u.lamp.value.set(n===52?.135:.192,n===52?.638:.392);
    u.grain.value=(frame%101)*.437;
    renderer.render(screen,ortho);
  }
  function dispose(){
    u.picture.value=u.depths.value=null;
    disposeOwned(screen);
    target.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  return {canvas,renderer,draw,dispose};
}
