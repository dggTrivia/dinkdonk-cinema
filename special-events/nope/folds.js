// The sensor, passage and chamber are one offstage set. +Z points deeper
// inside, and the live audience atlas card occupies the same depth as the tissue.
const tissueVertex = `
 uniform float time, pressure, seal, mode, wipeAmount;
 uniform vec4 layer;
 varying vec3 eyePoint, bodyPoint, restPoint, smoothNormal;
 varying float rim;

 vec2 rotate2(vec2 p, float a) {
   return mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
 }

 // v is the height along the lip; u runs back into the wall. The leading
 // edges roll and pull across the guest faster than the attached roots.
 vec3 lip(float u, float v, vec4 form, float closeAmount) {
   float seed = form.w;
   float flutter = .12*sin(3.1*v+seed+2.6*time)
                 + .052*sin(7.4*v-3.4*time+seed*2.);
   float reach = form.x - .46*pressure + flutter
               + .1*sin(v*2.2+seed) - .12*v*v;
   reach = mix(reach,-.66+.1*sin(v*6.+seed),closeAmount);
   float root = u*2.75;
   float wrinkle = sin(27.*u+2.5*sin(1.9*v)+seed-3.2*time)
                 + .3*sin(48.*u+5.5*v-seed);
   float curl = .31*sin(3.14159*pow(u,.54))
              + wrinkle*(.032+.024*pressure)
              + .11*sin(13.*u)*exp(-6.*u);
   vec2 crossSection = rotate2(vec2(reach+root,v+.08*sin(u*6.+seed)),form.z);
   float z = form.y-curl+.1*cos(v*2.8+seed)-pressure*.16;
   return vec3(crossSection,z);
 }

 void main() {
   vec3 p;
   smoothNormal=vec3(0.);
   rim=0.;
   if (mode < .5) {
     // Throat to bowel. The main walls close at the far end. Longitudinal
     // scallops break up the peristaltic rings and soften the square throat.
     float z=position.z+47.21;
     float angle=atan(position.y,position.x);
     vec2 rDirection=normalize(position.xy);
     float chamber=smoothstep(41.,45.2,z);
     float wall=mix(.49,1.98,chamber) + .26*sin(z*.87)*chamber;
     float wave=z*2.95-time*5.+.79*sin(3.*angle+z*.53);
     float ripple=pow(.5+.5*cos(wave),3.);
     wall*=1.-.25*ripple*(1.-chamber*.55);
     wall+=sin(angle*15.+z*2.1+.8*sin(z*2.8))*mix(.028,.081,chamber);
     wall*=1.+.12*sin(3.*angle+z*.71)+.07*cos(5.*angle-z*.66);
     float square=pow(pow(abs(rDirection.x),8.)+pow(abs(rDirection.y),8.),-.125);
     wall*=mix(1.,square,1.-smoothstep(39.4,41.65,z));
     wall*=1.-smoothstep(52.2,54.8,z);
     vec2 bend=vec2(.12*sin(z*1.12),.117*cos(z*.93)) * smoothstep(39.5,41.4,z);
     p=vec3(rDirection*wall*vec2(1.1,.85)+bend,z);
     restPoint=vec3(rDirection*(.58+.61*chamber),z);
   } else if (mode < 1.5) {
     float v=uv.y*5.4-2.7;
     p=lip(uv.x,v,layer,seal);
     vec3 normal=cross(lip(uv.x+.004,v,layer,seal)-p,lip(uv.x,v+.006,layer,seal)-p);
     smoothNormal=mat3(modelViewMatrix)*normalize(normal);
     restPoint=vec3(uv.x*2.75+.31*layer.w,v,layer.y*.36);
     rim=exp(-uv.x*19.);
   } else if (mode < 2.5) {
     // The pale exterior folds give way to the dark rounded-square sensor.
     float a=uv.x*6.2831853;
     vec2 direction=vec2(cos(a),sin(a));
     float square=pow(pow(abs(direction.x),8.)+pow(abs(direction.y),8.),-.125);
     float r=mix(.27,2.8,uv.y);
     float pleat=sin(21.*a+1.9*r+.53*sin(a*5.));
     vec2 edge=direction*r*mix(1.,square,1.-smoothstep(.38,.89,r));
     p=vec3(edge*(1.+.037*pleat),39.51-.21*uv.y-.105*sin(uv.y*10.)*pleat);
     restPoint=vec3(edge,1.5);
     rim=exp(-uv.y*11.);
   } else if (mode < 3.5) {
     p=lip(uv.x,uv.y*4.6-2.3,layer,0.);
     p.x+=.94-1.73*wipeAmount;
     p.z+=.14*sin(time*4.+p.y);
     restPoint=vec3(uv.x*2.75,uv.y*4.6-2.3,4.6);
     rim=exp(-uv.x*18.);
   } else {
     // A deep scrim catches light while the silhouette moves behind it.
     vec2 st=position.xy*vec2(4.4,3.5);
     float z=49.01+.19*sin(st.x*2.+st.y*1.2)+.11*cos(st.x*5.-time*1.79);
     p=vec3(st+vec2(.17*sin(st.y*5.4+time),.08*cos(st.x*3.+time)),z);
     restPoint=vec3(st,2.3);
   }
   bodyPoint=p;
   vec4 viewPoint=modelViewMatrix*vec4(p,1.);
   eyePoint=viewPoint.xyz;
   gl_Position=projectionMatrix*viewPoint;
 }`;

const tissueFragment = `
 uniform float time, mode, reveal, red, obscure;
 varying vec3 eyePoint, bodyPoint, restPoint, smoothNormal;
 varying float rim;

 vec2 hash2(vec2 p) {
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.xx+q.yz)*q.zy);
 }

 float grain(vec2 p) {
   vec2 cell=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash2(cell).x,hash2(cell+vec2(1,0)).x,f.x),
              mix(hash2(cell+vec2(0,1)).x,hash2(cell+vec2(1,1)).x,f.x),f.y);
 }

 // Two scales of warped cellular boundaries give branching capillaries
 // with smaller veins most visible alongside the primary vascular network.
 float vessels(vec2 p) {
   vec2 base=floor(p), f=fract(p);
   float closest=10.,next=10.;
   for (int y=-1; y<=1; ++y) for (int x=-1; x<=1; ++x) {
     vec2 n=vec2(float(x),float(y));
     vec2 d=n+.12+.76*hash2(base+n)-f;
     float v=dot(d,d);
     next=min(next,max(v,closest));
     closest=min(closest,v);
   }
   return next-closest;
 }

 void main() {
   vec2 q=restPoint.xy*2.25+restPoint.z*vec2(.88,.61);
   q+=vec2(grain(q*1.19),grain(q*.96+17.))*1.22;
   float broad=grain(q*.73)+.44*grain(2.28*q+5.);
   float mainDistance=vessels(q*vec2(.77,1.24));
   float smallDistance=vessels(q*vec2(2.14,2.61)+4.8);
   float largeVein=1.-smoothstep(.011,.083+fwidth(mainDistance),mainDistance);
   float thinVein=1.-smoothstep(.008,.036+fwidth(smallDistance),smallDistance);
   float network=largeVein*.71+thinVein*.38*smoothstep(.31,.83,broad);
   vec2 scar=q*vec2(2.52,1.31)+vec2(1.9*grain(q+9.),0.);
   float fibers=sin(scar.x*14.+4.*sin(scar.y+1.4*grain(q*1.2)));
   fibers*=1.-smoothstep(1.,3.5,fwidth(scar.x*14.));
   float pores=grain(q*25.);
   float relief=broad*.22+grain(q*11.)*.052;

   // View-space surface normal with a small wet micro-relief. Depth comes
   // from the animated surfaces rather than from the procedural pigment.
   vec3 dpdx=dFdx(eyePoint),dpdy=dFdy(eyePoint);
   vec3 n=normalize(cross(dpdx,dpdy));
   vec3 look=normalize(-eyePoint);
   if (mode > .5 && mode < 1.5) {
     n=normalize(smoothNormal)*(dot(smoothNormal,look)<0.?-1.:1.);
   }
   vec2 bump=vec2(dFdx(relief)/max(.001,length(dpdx)),dFdy(relief)/max(.001,length(dpdy)));
   n=normalize(n-vec3(clamp(bump,vec2(-.19),vec2(.19))*.28,0.));
   vec3 key=normalize(vec3(-.48,.7,1.08));
   vec3 edge=normalize(vec3(.63,-.48,.51));
   float wet=pow(max(0.,dot(n,normalize(key+look))),37.);
   float wetEdge=pow(max(0.,dot(n,normalize(edge+look))),23.);
   float lip=pow(clamp(1.-dot(n,look),0.,1.),2.2);
   float broadLight=.29+.53*max(0.,dot(n,key))+.17*max(0.,dot(n,edge));
   float mottled=smoothstep(.08,1.08,broad);
   vec3 flesh=mix(mix(vec3(.029,.004,.006),vec3(.58,.197,.039),mottled),
                  mix(vec3(.036,.0012,.005),vec3(.51,.035,.027),mottled), red);
   flesh*=1.-.54*network+.105*fibers+.125*pores;
   float transmit=(broad*.23+rim*.38+lip*.30)*(.67+.22*sin(time*3.6+bodyPoint.z*.81));
   vec3 glow=mix(vec3(.48,.116,.018),vec3(.59,.025,.009),red);
   vec3 col=flesh*broadLight+glow*transmit;
   col+=vec3(1.,.74,.51)*wet*(.12+.18*mottled+.08*pores);
   col+=vec3(.7,.25,.20)*wetEdge*(.067+.09*lip)+glow*rim*.085;
   float vignette=1.-.57*smoothstep(.11,1.,length(eyePoint.xy)/max(.14,-eyePoint.z));
   float depth=exp(-.079*length(eyePoint));
   if (mode < .5) {
     float backlight=exp(-.52*dot(bodyPoint.xy-vec2(1.1,.32),bodyPoint.xy-vec2(1.1,.32)));
     col*=(.54+.34*smoothstep(40.,45.,bodyPoint.z))
           *mix(.028,1.,smoothstep(.47,1.14,time))
           *mix(1.,.13,smoothstep(49.1,54.8,bodyPoint.z));
     col+=vec3(.52,.072,.025)*reveal*backlight*smoothstep(48.8,52.,bodyPoint.z);
     vignette*=mix(.62,1.,smoothstep(39.4,40.45,bodyPoint.z));
   }
   if (mode > 1.5 && mode < 2.5) {
     vec3 oxidized=mix(vec3(.012,.014,.010),vec3(.16,.126,.064),mottled);
     col=mix(col*.41,oxidized*broadLight,.65);
     col*=1.-.91*rim;
   }
   if (mode > 2.5 && mode < 3.5) {
     // The sheet physically crosses the lens. Less contrast up close reads
     // as a wet, defocused contact smear.
     col=mix(col,glow*.15,.65*(1.-smoothstep(.12,.85,length(eyePoint))));
   }
   float alpha=1.;
   if (mode > 3.5) {
     alpha=(.13+.27*network+.22*lip)*reveal;
     col+=glow*.15;
   }
   col*=depth*vignette*(1.-.83*obscure);
   gl_FragColor=vec4(col,alpha);
   #include <colorspace_fragment>
 }`;

const fluidVertex = `
 uniform float time, pressure, strandStretch, seal;
 attribute float filament;
 varying float lightRun, strandLife, gleam;
 void main() {
   float u=position.y+.5;
   float f=filament;
   float hanging=step(4.5,f);
   float span=(.76+.21*sin(f*2.7)-.43*pressure)*strandStretch;
   float height=.48-.205*f+.24*sin(f*2.6);
   float y=height+.105*sin(f+time*2.7);
   float x=mix(-span,span,u);
   float z=45.42-.103*f+.11*sin(f*1.2);
   x=mix(x,(f-6.5)*.29+.14*sin(4.*u+f+time),hanging);
   y+=mix(.27*(u-.5)-(.16+.05*sin(f*3.))*sin(3.14159*u),1.61*(.52-u),hanging);
   z+=.18*sin(u*3.14159)*cos(f+time*3.);
   strandLife=(1.-seal)*(1.-smoothstep(.47,.97,pressure+f*.056));
   float diameter=mix(.004,.011,.5+.5*sin(f*6.2));
   diameter*=mix(.45,1.3,strandLife)*(.38+.62*sin(3.14159*u+.04));
   diameter+=.014*exp(-560.*pow(u-(.5+.29*sin(time*.63+f)),2.));
   vec3 p=vec3(x,y,z)+vec3(position.x*hanging,position.x*(1.-hanging),position.z)*diameter;
   lightRun=.49+.51*cos(u*19.+f*3.3-time*7.);
   gleam=max(0.,-position.z);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`;

const fluidFragment = `
 uniform float strandOn,red;
 varying float lightRun,strandLife,gleam;
 void main(){
   float alpha=strandOn*strandLife*(.15+.38*pow(gleam,4.)+.31*pow(lightRun,6.));
   vec3 c=mix(vec3(.59,.238,.089),vec3(.52,.077,.048),red);
   c*=.2+.45*gleam+.43*pow(lightRun,5.);
   gl_FragColor=vec4(c,alpha);
   #include <colorspace_fragment>
 }`;

function makeFilaments(T) {
  // Pack the hanging and cross-mouth threads into one deformable draw.
  const strand = new T.CylinderGeometry(1,1,1,6,32,1,true);
  const p = strand.attributes.position.array;
  const i = strand.index.array;
  const count = 9;
  const positions = new Float32Array(p.length*count);
  const fibers = new Float32Array(p.length/3*count);
  const indices = new Uint16Array(i.length*count);
  for (let f=0; f<count; f++) {
    positions.set(p,f*p.length);
    fibers.fill(f,f*p.length/3,(f+1)*p.length/3);
    for (let j=0; j<i.length; j++) indices[f*i.length+j]=i[j]+f*p.length/3;
  }
  strand.dispose();
  return new T.BufferGeometry()
    .setAttribute('position',new T.BufferAttribute(positions,3))
    .setAttribute('filament',new T.BufferAttribute(fibers,1))
    .setIndex(new T.BufferAttribute(indices,1));
}

function makeVictim(T) {
  // Only a backlit gesture gets through the rear lining.
  const object = new T.Group();
  const material = new T.MeshBasicMaterial({
    color:0x180509,transparent:true,depthWrite:false,
  });
  function limb(a,b,radius,parent=object) {
    const start=new T.Vector3(...a),end=new T.Vector3(...b);
    const axis=end.clone().sub(start);
    const shape=new T.Mesh(new T.CapsuleGeometry(radius,axis.length(),6,10),material);
    shape.position.copy(start).lerp(end,.5);
    shape.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
    parent.add(shape);
  }
  const head=new T.Mesh(new T.SphereGeometry(.18,20,14),material);
  head.scale.set(.87,1.23,.94);
  head.position.set(-.134,.486,.01);
  object.add(head);
  limb([.033,-.37,.04],[-.09,.24,0],.205);
  limb([.033,-.38,.04],[-.12,-.66,-.02],.132);
  limb([-.12,-.66,-.02],[-.02,-1.16,.024],.092);
  limb([.05,-.4,.04],[.25,-.81,.07],.128);
  limb([.25,-.81,.07],[.18,-1.21,.062],.086);
  limb([.045,.232,-.014],[.274,.01,-.045],.095);
  limb([.274,.01,-.045],[.316,-.237,.05],.069);
  const reach=new T.Group();
  reach.position.set(-.21,.25,-.03);
  object.add(reach);
  limb([0,0,0],[-.25,.194,-.034],.083,reach);
  limb([-.25,.194,-.034],[-.267,.481,-.085],.061,reach);
  limb([-.267,.481,-.085],[-.284,.54,-.085],.052,reach);
  for (let k=0;k<4;k++) {
    const x=-.325+.025*k;
    limb([x,.558,-.085],[x-.019+k*.01,.625+.008*Math.sin(k),-.10],.013,reach);
  }
  return {object,material,reach};
}

export function makeFolds(T,stage) {
  const group=new T.Group();
  group.name='Sensor, passage and contracting inner membranes';
  stage.add(group);
  group.visible=false;
  const {smoothstep:sm,lerp,clamp}=T.MathUtils;
  const time={value:0},pressure={value:0},seal={value:0},reveal={value:0};
  const red={value:0},obscure={value:0},wipeAmount={value:0};
  const strandOn={value:0},strandStretch={value:1};
  const skinUniforms={time,pressure,seal,reveal,red,obscure,wipeAmount};
  function tissue(geometry,mode,shape=[],transparent=false) {
    const material=new T.ShaderMaterial({
      uniforms:{...skinUniforms,mode:{value:mode},layer:{value:new T.Vector4(...shape)}},
      side:T.DoubleSide,shadowSide:T.DoubleSide,
      transparent,depthWrite:!transparent,toneMapped:false,
      vertexShader:tissueVertex,fragmentShader:tissueFragment,
    });
    const mesh=new T.Mesh(geometry,material);
    // Vertex deformation gives the rendered meshes different bounds.
    mesh.frustumCulled=false;
    group.add(mesh);
    return mesh;
  }

  tissue(new T.CylinderGeometry(1,1,15.18,104,120,1,true).rotateX(Math.PI/2),0);
  const surface=new T.PlaneGeometry(1,1,76,100);
  const chamber=new T.Group();
  group.add(chamber);
  const leaves=[
    [.94,47.22,.39,1.8], [.99,47.38,3.63,3.1],
    [.86,45.63,.045,.3], [.85,45.86,3.12,2.6],
    [1.03,45.87,1.68,4.2],
  ];
  for (const contour of leaves) chamber.add(tissue(surface,1,contour));
  const lowerLip=tissue(surface,1,[.75,45.24,-1.39,5.2]);
  chamber.add(lowerLip);
  const sensor=tissue(new T.PlaneGeometry(1,1,144,26),2);
  const wipe=tissue(surface,3,[.63,43.76,.29,2.2]);
  const veil=tissue(new T.PlaneGeometry(1,1,46,34),4,[],true);
  veil.renderOrder=2;
  chamber.add(veil);

  const fluids=new T.Mesh(makeFilaments(T),new T.ShaderMaterial({
    uniforms:{time,pressure,seal,red,strandOn,strandStretch},
    vertexShader:fluidVertex,fragmentShader:fluidFragment,
    side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
  }));
  fluids.frustumCulled=false;
  fluids.renderOrder=3;
  chamber.add(fluids);

  const victim=makeVictim(T);
  chamber.add(victim.object);
  const pulse=(u,inStart,inEnd,outStart,outEnd)=>sm(u,inStart,inEnd)*(1-sm(u,outStart,outEnd));

  return function interior(t,s,guest,eye,aim) {
    group.visible=t>=52&&t<65;
    if (!group.visible) return 0;

    const u=time.value=t-52;
    const strike=pulse(u,2.18,2.73,3.13,3.86);
    const convulsion=pulse(u,6.13,6.62,7.04,7.74);
    const shudder=pulse(u,8.46,8.94,9.27,9.98);
    const clampDown=sm(u,10.14,12.15);
    const tension=pressure.value=clamp(.13+.57*strike+.73*convulsion+.69*shudder+.86*clampDown,0,1);
    const shut=seal.value=sm(u,11.08,12.52);
    const glimpse=reveal.value=pulse(u,4.64,5.23,5.91,6.49);
    red.value=.06+.93*sm(u,2.54,11.38);
    obscure.value=sm(u,12.17,13);
    // The lower fold masks the straight base of wide and body-cropped atlas
    // frames. Ease it back at the strongest squeezes to keep the eye line.
    lowerLip.material.uniforms.layer.value.x=.75-.264*sm(u,2.08,2.65)*(1-.40*sm(tension,.55,.86));
    sensor.visible=u<.82;
    chamber.visible=u>1.04;
    const brush=pulse(u,7.09,7.62,7.76,8.22);
    const swallowing=sm(u,11.65,12.73);
    wipeAmount.value=Math.max(brush,swallowing);
    wipe.visible=wipeAmount.value>.024;
    strandOn.value=pulse(u,2.17,3.02,11.1,12.22);
    strandStretch.value=.67+.56*sm(u,2.44,4.7)+.27*convulsion;
    fluids.visible=strandOn.value>.018;
    victim.object.visible=glimpse>.009;
    victim.material.opacity=glimpse*.96;
    victim.object.position.set(1.02-.18*sm(u,5.6,6.4),.23-.23*sm(u,5.8,6.52),50.34);
    victim.object.rotation.set(.05,-.32,.096+.22*sm(u,5.65,6.31));
    victim.reach.rotation.z=.18*Math.sin(u*11.)-.54*sm(u,5.75,6.34);

    // Push through the square aperture on its axis, then hit the bend in
    // the passage and settle close to the guest's eye line.
    const through=sm(u,0,2.24);
    const rollIn=pulse(u,.42,1.19,1.36,2.29);
    const jerk=.55*strike+.9*convulsion+.76*shudder;
    const nx=.018*Math.sin(u*13)+.011*Math.sin(u*23);
    const ny=.014*Math.cos(u*16.2)+.02*Math.sin(u*20.3);
    eye.set(.112*rollIn+.105*glimpse+nx*(.31+jerk),
      -.098*rollIn+.046*glimpse+ny*(.3+jerk),
      lerp(37.89,42.87,through)+.20*sm(u,3.8,5.2)-.10*jerk);
    aim.set(.03+.25*rollIn+.40*glimpse+.069*Math.sin(u*3.8)*through,
      .005-.16*rollIn+.12*glimpse+.05*Math.sin(u*5.6)*through,
      lerp(39.57,46.24,through));

    const lift=sm(u,1.66,2.39);
    const vanish=sm(u,11.63,12.47);
    s.sprites=lift>.005&&vanish<.995
      ? s.sprites.filter(card=>card.actorKey===guest.key&&card.face)
      : [];
    for (const card of s.sprites) {
      const [a,b,c]=card.quad;
      const dx=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const dy=Math.hypot(c[0]-a[0],c[1]-a[1]);
      const ratio=clamp(dx/Math.max(.01,dy),.48,1.95);
      const width=Math.min(1.4,1.16*ratio)*(1-.35*tension);
      const height=Math.min(1.20,1.14/ratio)*(1+.12*tension);
      const angle=.096*Math.sin(u*6.4)+.081*jerk*Math.sin(u*14.6)+.32*shut;
      const co=Math.cos(angle),si=Math.sin(angle);
      const x=-.19*glimpse+(.095+.069*jerk)*Math.sin(u*5.26)+nx*1.7*jerk;
      const y=lerp(-.96,-.034,lift)+.058*Math.sin(u*4.85)+ny*2.2*jerk-.14*shut;
      const depth=46.24+.08*Math.sin(u*4.3)+.31*shut;
      card.cctvCorners=[0,1,2,3].map(i=>{
        // A left-to-right yaw is carried by depth instead of a mirrored UV.
        const a=(i%2?-.5:.5)*width;
        const b=(i<2?.5:-.5)*height;
        return {x:x+a*co-b*si,y:y+a*si+b*co,z:depth+.27*a*Math.sin(u*6.3)};
      });
      card.clip=null;
      card.pixelX=card.pixelY=0;
      card.ozSepia=.40+.40*red.value;
      card.alpha=(card.alpha??1)*(1-vanish);
      card.bright=(card.bright??1)*(.95-.22*tension-.12*shut+.075*glimpse);
    }
    return lerp(.66,.85,through)+.046*jerk-.095*clampDown;
  };
}
