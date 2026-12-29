// All cues run from the event clock. The downstage side of the portal is +Z.
const pi = Math.PI, sin = Math.sin, cos = Math.cos;
const mix = (a,b,t) => a + (b-a)*t;
const ease = (t,a,b) => {
  const u = Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
};

// Time-aware cubic keys keep the dolly moving as it passes through the door.
// Turnarounds and holds have zero tangent to avoid overshooting the rails.
function track(keys) {
  const v = keys.map((k,i) => k.map((x,j) => {
    const a = keys[i-1], b = keys[i+1];
    if (!a || !b) return 0;
    const l = (x-a[j])/(k[0]-a[0]), r = (b[j]-x)/(b[0]-k[0]);
    return l*r<=0 ? 0 : 2*l*r/(l+r);
  }));
  const out = new Float64Array(keys[0].length-1);
  return t => {
    let i = 0;
    while (i<keys.length-2 && t>keys[i+1][0]) ++i;
    const a = keys[i], b = keys[i+1], span = b[0]-a[0];
    const u = Math.min(1,Math.max(0,(t-a[0])/span));
    for (let j=1;j<a.length;++j) {
      out[j-1] = mix(a[j],b[j],u*u*(3-2*u)) +
        span*u*(1-u)*((1-u)*v[i][j]-u*v[i+1][j]);
    }
    return out;
  };
}

function buildVestibule(T,scene,soft) {
  const hall = new T.Group(), leaf = new T.Group();
  hall.name = 'Velvet vestibule';
  leaf.name = 'Sunburst exit';
  leaf.position.set(-1.16,0,.005);
  hall.add(leaf);
  scene.add(hall);
  const finishes = [];
  function finish(sepia,colour,metalness=0,lit=false) {
    const m = lit ? new T.MeshBasicMaterial({color:sepia}) :
      new T.MeshStandardMaterial({color:sepia,roughness:.56,metalness});
    finishes.push([m,m.color.clone(),new T.Color(colour)]);
    return m;
  }
  const velvet = finish(0x644f3a,0x972444);
  const ebony = finish(0x281e16,0x24112b);
  const honey = finish(0x9e8059,0xae5837);
  const burl = finish(0x6a513c,0x602034);
  const gild = finish(0xe5c78d,0xffc24a,.34);
  const bronze = finish(0x977a4d,0xca7b25,.47);
  const shadow = finish(0x181412,0x170f23);
  const milk = finish(0xfff5d1,0xfff2c9,0,true);
  const amber = finish(0xfed494,0xffae4b,0,true);
  const grain = [honey,burl,ebony];
  for (const m of grain) {
    m.customProgramCacheKey = () => 'portal-veneer';
    m.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 veneer;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nveneer = position;');
      shader.fragmentShader = 'varying vec3 veneer;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>', `#include <color_fragment>
        float grain=veneer.x*62.+.9*sin(8.*veneer.y+veneer.x*14.)
          +1.9*sin(veneer.x*31.+veneer.y*2.);
        diffuseColor.rgb*=.97+.045*sin(grain)+.045*sin(grain*6.)+.035*sin(grain*2.1);`);
    };
  }

  // Batch all stationary mouldings, inlays and studs per finish and hinge.
  const batches = new Map(), unit = new T.BoxGeometry(), ball = new T.SphereGeometry(1,24,14);
  const stamp = new T.Object3D(), p = new T.Vector3(), n = new T.Vector3(), N = new T.Matrix3();
  let part = hall;
  function shape(m,x,y,z,w,h,d,rz=0,geometry=unit) {
    if (!batches.has(part)) batches.set(part,new Map());
    const group = batches.get(part);
    if (!group.has(m)) group.set(m,{pos:[],norm:[],index:[]});
    const {pos,norm,index} = group.get(m), off = pos.length/3;
    stamp.position.set(x,y,z);
    stamp.rotation.z = rz;
    stamp.scale.set(w,h,d);
    stamp.updateMatrix();
    N.getNormalMatrix(stamp.matrix);
    const {position,normal} = geometry.attributes;
    for (let i=0;i<position.count;i++) {
      p.fromBufferAttribute(position,i).applyMatrix4(stamp.matrix);
      n.fromBufferAttribute(normal,i).applyNormalMatrix(N);
      pos.push(p.x,p.y,p.z);
      norm.push(n.x,n.y,n.z);
    }
    for (const k of geometry.index.array) index.push(k+off);
  }
  function stud(m,x,y,z,r,depth=r) { shape(m,x,y,z,r,r,depth,0,ball); }
  function bar(m,x,y,X,Y,z,r,d=r) {
    shape(m,(x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),r,d,Math.atan2(Y-y,X-x));
  }
  function trim(m,x,y,z,w,h,r,d) {
    for (const s of [-1,1]) {
      shape(m,x+s*(w-r)/2,y,z,r,h,d);
      shape(m,x,y+s*(h-r)/2,z,w-2*r,r,d);
    }
  }
  const carpet = finish(0x5c4033,0x86223c);
  carpet.customProgramCacheKey=()=>'velvet-carpet';
  carpet.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 pile;\n'+s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\npile=position.xz;');
    s.fragmentShader='varying vec2 pile;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec2 knot=abs(fract(mat2(.94,.94,-.94,.94)*pile)-.5);
      float r=max(knot.x,knot.y);
      float edging=1.-smoothstep(.0,.01,abs(r-.41))+.56*(1.-smoothstep(.0,.04,r));
      float thread=sin(230.*pile.x)*sin(229.*pile.y);
      float shade=1.-.52*clamp(abs(pile.x)-.94,0.,1.);
      diffuseColor.rgb*=shade*(.87+.45*edging+.055*thread);`);
  };
  shape(carpet,0,-.054,4,12,.1,8.02);
  shape(ebony,0,3.97,0,12,1.54,.24);
  for(const s of [-1,1]) {
    shape(velvet,3.58*s,1.6,0,4.84,3.2,.24);
    shape(ebony,3.58*s,.57,.16,4.84,1.14,.11);
    for(const [y,h,m] of [[.075,.14,shadow],[.155,.024,bronze],[1.04,.06,honey],
      [1.09,.026,gild],[1.15,.073,ebony],[1.21,.018,gild],[3.17,.09,bronze]]) {
      shape(m,3.58*s,y,.24,4.84,h,.085);
    }
    // Fluted pilasters, wainscot and a linked diamond pattern in the damask.
    for(let j=0;j<6;++j) {
      const x = (1.87+.76*j)*s;
      trim(honey,x,.585,.235,.695,.76,.033,.034);
      trim(bronze,x,.585,.241,.595,.65,.012,.02);
      for(let i=-1;i<=1;i++) {
        const a = x+i*.25;
        for(let k=0;k<4;++k) {
          const y = 1.46+k*.48;
          for(const r of [-1,1]) {
            bar(honey,a,y-.23,a+r*.116,y,.13,.009,.012);
            bar(honey,a,y+.23,a+r*.116,y,.13,.009,.012);
          }
          shape(bronze,a,y,.136,.035,.035,.012,pi/4);
        }
      }
    }
    shape(ebony,s*1.33,1.64,.25,.355,3.28,.19);
    for(let k=-2;k<=2;k++) shape(k===-2||k===2?gild:honey,s*(1.336+k*.067),1.65,.345,.037,3.18,.065);
    for(const y of [.16,3.14]) {
      shape(burl,1.34*s,y,.30,.415,.32,.205);
      shape(bronze,1.34*s,y,.405,.42,.053,.035);
      shape(gild,1.34*s,y+.107,.41,.42,.018,.024);
    }
    for(const dx of [1.01,1.08,1.52]) shape(dx===1.08?bronze:gild,s*dx,-.0008,3.86,.021,.006,7.72);
    for(let j=0;j<22;j++) shape(bronze,s*1.304,-.001,.25+j*.35,.164,.006,.164,pi/4);
    // Ribbed opaline shades, bent brass brackets and reflected wall light.
    const x = s*2.245;
    shape(ebony,x,2,.22,.43,.78,.14);
    trim(gild,x,2,.303,.4,.749,.023,.025);
    shape(bronze,x,1.77,.39,.14,.1,.29);
    for(let k=-3;k<=3;k++) {
      const h = .68-.063*Math.abs(k);
      shape(Math.abs(k)===3?amber:milk,x+.054*k,2.16,.503-.022*Math.abs(k),.049,h,.088);
    }
    for (const y of [1.92,2.40]) shape(gild,x,y,.565,.4,.032,.045);
    stud(bronze,x,1.76,.503,.082);
    const lamp = new T.PointLight(0xffe4b2,1.24,2.7,1.65);
    lamp.position.set(x,2.16,.77);
    hall.add(lamp);
    const halo = new T.Sprite(new T.SpriteMaterial({map:soft,color:0xffd69b,
      opacity:.23,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
    halo.position.set(x,2.16,.63);
    halo.scale.set(1.75,2.1,1);
    hall.add(halo);
  }
  shape(burl,0,3.23,.28,2.79,.23,.2);
  shape(gild,0,3.135,.388,2.62,.026,.04);
  shape(ebony,0,3.407,.363,1.22,.44,.12);
  trim(bronze,0,3.407,.435,1.185,.395,.025,.04);
  for(let k=0;k<3;k++) {
    shape(amber,-.35,3.305+k*.098,.438,.145,.03,.02);
  }
  shape(milk,-.416,3.403,.44,.03,.22,.02);
  for(const s of [-1,1]) bar(milk,-.11-s*.071,3.30,-.11+s*.071,3.51,.44,.032,.024);
  shape(milk,.088,3.405,.44,.033,.22,.02);
  shape(milk,.297,3.405,.44,.033,.22,.02);
  shape(milk,.297,3.5,.44,.185,.033,.02);

  part = leaf;
  shape(ebony,1.16,1.597,0,2.32,3.194,.136);
  shape(burl,1.16,1.59,.072,2.22,3.08,.066);
  trim(gild,1.16,1.59,.114,2.14,2.995,.021,.016);
  trim(honey,1.16,1.59,.111,2.02,2.87,.029,.05);
  for (const [y,h] of [[.621,.714],[2.041,1.906]]) {
    shape(ebony,1.16,y,.113,1.758,h,.036);
    trim(bronze,1.16,y,.138,1.795,h+.035,.05,.04);
    trim(gild,1.16,y,.153,1.654,h-.10,.014,.021);
  }
  for(let i=-7;i<=7;i++) shape(honey,1.16+i*.096,.622,.134,.045,.46,.026);
  for(let i=0;i<32;i++) {
    const a = 2*pi*i/32;
    const len = Math.min(.758/Math.abs(cos(a)),.837/Math.abs(sin(a))) * (i%2?.78:1);
    bar(i%2?bronze:gild,1.16,2.042,1.16+len*cos(a),2.042+len*sin(a),.143,i%2?.011:.021,.022);
  }
  // Reel medallion, stepped kick plate and a latch that turns independently.
  stud(bronze,1.16,2.042,.153,.375,.031);
  stud(ebony,1.16,2.042,.178,.347,.027);
  stud(gild,1.16,2.042,.198,.303,.032);
  for(let j=0;j<5;j++) stud(burl,1.16+.193*sin(2*pi*j/5),2.042+.193*cos(2*pi*j/5),.221,.078,.015);
  stud(ebony,1.16,2.042,.233,.061,.018);
  stud(gild,1.16,2.042,.245,.026);
  shape(bronze,1.16,.107,.133,2.12,.126,.039);
  shape(bronze,2.085,1.117,.16,.154,.392,.115);
  trim(gild,2.085,1.117,.22,.136,.373,.018,.025);
  stud(gild,2.085,1.145,.245,.083);
  stud(ebony,2.085,1.006,.233,.023);
  const latch = new T.Group();
  latch.position.set(2.085,1.145,.336);
  leaf.add(latch);
  part = latch;
  shape(gild,-.117,0,0,.282,.045,.046);
  stud(bronze,-.258,0,0,.034);
  for(const [parent,materials] of batches) for(const [material,{pos,norm,index}] of materials) {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    g.setIndex(index);
    const mesh = new T.Mesh(g,material);
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
  unit.dispose();
  ball.dispose();
  const spill = new T.PointLight(0xffecbb,0,4.5,1.5);
  spill.position.set(.43,1.28,.03);
  hall.add(spill);
  // The slice of daylight fans across the tiled floor with the moving latch.
  const beam = new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{opening:{value:0}},
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st; uniform float opening;
      void main(){
        float z=1.-st.y;
        float x=(st.x-.5)*6.+z*1.7;
        float penumbra=.04+.27*z;
        float band=smoothstep(1.-2.04*opening-penumbra,1.-2.04*opening+penumbra,x)
          *(1.-smoothstep(1.-penumbra,1.+penumbra,x));
        gl_FragColor=vec4(1.,.83,.47,.46*opening*band*pow(1.-z,1.6));
      }`
  }));
  beam.rotation.x=-pi/2;beam.scale.set(6,5,1);beam.position.set(0,.025,2.51);hall.add(beam);
  return t => {
    const swing = ease(t,2.52,5.95), back = ease(t,34.8,38.4);
    leaf.rotation.y = 1.718*swing;
    beam.material.uniforms.opening.value=swing;
    latch.rotation.z = .42*(ease(t,2.24,2.58)-ease(t,2.7,3.18));
    spill.intensity = 3.4*ease(swing,0,.83);
    spill.position.x = .95-.91*swing;
    for(const [m,a,b] of finishes) m.color.copy(a).lerp(b,back);
  };
}

function daylight(T,scene,world) {
  scene.background = new T.Color(0xb1dbe3);
  scene.fog = new T.Fog(0xb1dbe3,14,56);
  const sky = new T.Mesh(new T.SphereGeometry(86,32,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
    void main(){
      dir=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec3 dir;
    void main(){
      vec3 d=normalize(dir);
      vec3 c=mix(vec3(.60,.84,.86),vec3(.044,.385,.795),smoothstep(.0,.62,d.y));
      c+=vec3(.76,.51,.28)*pow(max(0.,dot(d,normalize(vec3(-.6,.48,-.9)))),18.);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }));
  sky.renderOrder=-1;
  const key = new T.DirectionalLight(0xfff0d6,2.21);
  key.position.set(-14,25,-3);
  key.target.position.set(0,0,-14);
  key.castShadow = true;
  key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-18,right:18,top:16,bottom:-16,near:.5,far:62});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.021;
  key.shadow.bias=-.00014;
  const bulbs = new Set(), time = {value:0};
  const breeze=new Set();
  world.traverse(m => {
    if (!m.isMesh) return;
    m.castShadow = !/distant|pool|water/i.test(m.name);
    m.receiveShadow = true;
    if(/Camellias|Furled|Stalks|Lily.?pads|Water.?light/i.test(m.name)){
      if(!breeze.has(m.material)){
        m.material=m.material.clone();
        breeze.add(m.material);
        const water=/Lily|Water/i.test(m.name);
        m.material.customProgramCacheKey=()=>water?'oz-pond':'oz-breeze';
        m.material.onBeforeCompile=s=>{
          s.uniforms.windTime=time;
          s.vertexShader='uniform float windTime;\n'+s.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n'+(water?
              'transformed.y+=.007*sin(position.x*1.2+position.z*.6+windTime*1.75);':
              'transformed.x+=clamp(position.y,0.,4.)*.019*sin(position.z*.49+windTime*1.8+.65*sin(windTime*.61+position.x*.3));'));
        };
      }
    }
    if (m.material.name==='MarqueeBulbs') bulbs.add(m.material);
    if (m.material.name==='Pool') {
      m.material.customProgramCacheKey = () => 'lily-ripple';
      m.material.onBeforeCompile = s => {
        s.uniforms.playhead = time;
        s.fragmentShader = 'uniform float playhead;\n'+s.fragmentShader.replace(
          '#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          vec2 uvPool=(vec4(-vViewPosition,0.) * viewMatrix).xz+cameraPosition.xz;
          float flux=sin(uvPool.y*3.+2.*playhead+uvPool.x);
          float ripple=sin(uvPool.y*25.+uvPool.x*2.+flux*1.8+3.*playhead);
          diffuseColor.rgb*=1.+.055*ripple+.06*flux;
          normal=normalize(normal+vec3(.03*flux,.036*ripple,.045*ripple));`);
      };
    }
  });
  const sign = new T.PointLight(0xffc65a,4,5);
  const pollen=new T.BufferGeometry(), seeds=[];
  for(let i=1;i<=215;i++)seeds.push((i*7.618%13)-6.5,.35+i*3.8753%4,-.6-i*5.307%22);
  pollen.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
  const dust=new T.Points(pollen,new T.ShaderMaterial({
    uniforms:{clock:time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float clock; varying float alpha;
      void main(){
        vec3 p=position; float phase=clock*1.2+p.z*2.3+p.x;
        p.x+=.29*sin(phase*.54);p.y+=.24*sin(phase*.76);
        vec4 v=modelViewMatrix*vec4(p,1.);
        alpha=.58*pow(.5+.5*sin(phase),3.)*smoothstep(1.,3.,-v.z);
        gl_PointSize=clamp(52./max(.25,-v.z),1.,13.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying float alpha;void main(){float f=1.-smoothstep(0.,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.86,.43,f*alpha);}`
  }));
  scene.add(dust);
  sign.position.set(3.5,3.43,-22.28);
  scene.add(sky,key,key.target,new T.HemisphereLight(0xfff9ec,0xaf94b9,1.45),sign);
  return (t,camera) => {
    time.value=t;
    sky.position.copy(camera.position);
    const on = 1-ease(t,26.19,26.82);
    key.intensity=2.21+.52*ease(t,3.1,5.7)*(1-ease(t,6.2,9.2))-.32*(1-on);
    sign.intensity = 4*on;
    for(const m of bulbs) {
      m.emissiveIntensity = 2.8*on;
      m.color.setScalar(.055+.945*on);
    }
  };
}

function radial(T) {
  const data = new Uint8Array(128*128*4);
  for(let i=0;i<128*128;i++) {
    const d = Math.hypot((i%128)-63.5,(i>>7)-63.5)/64;
    data.set([255,255,255,Math.round(255*Math.max(0,1-d*d)**3)],4*i);
  }
  const texture = new T.DataTexture(data,128,128);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// The paper releases from the lower left corner first. Keep the same UVs
// throughout the peel, contraction and run so the show artwork stays legible.
function programme(T,scene,poster) {
  const g = new T.PlaneGeometry(2,3,20,34);
  const sheet = new T.Mesh(g,new T.MeshBasicMaterial({map:poster,side:T.DoubleSide}));
  sheet.name = 'Souvenir one-sheet';
  sheet.castShadow = true;
  scene.add(sheet);
  const {position,uv} = g.attributes;
  const start = new T.Vector3(3.5,2.15,-23.50), hand = new T.Vector3();
  const halfTurn = new T.Quaternion();
  let onWall=false;
  return (t,guest,phase,running) => {
    // Keep the sheet flat and stationary until it is actually touched.
    if(onWall&&t<=24.06)return sheet;
    onWall=t<=24.06;
    const tug = ease(t,24.06,25.21);
    const pull = ease(t,24.83,26.25);
    const snap = sin(pi*ease(t,25.95,26.62));
    const finish = ease(t,37.94,38.84);
    const scale = 1-.58*pull-.042*snap;
    const flutter = pull*running*(1-finish);
    sheet.scale.setScalar(scale);
    hand.set(.81+.146*ease(t,25.05,26.25)*(1-ease(t,35.8,37.6)),
      .85+.046*flutter*cos(phase),.155).applyQuaternion(guest.quaternion).add(guest.position);
    sheet.position.copy(start).lerp(hand,pull);
    sheet.position.z += (.22*tug+.39*sin(pull*pi))*(1-pull);
    sheet.position.y += .275*sin(pull*pi)+.093*snap;
    sheet.quaternion.copy(halfTurn).slerp(guest.quaternion,pull);
    sheet.rotateZ(-.107*sin(pull*pi)+.16*snap+.064*flutter*sin(phase+.9));
    sheet.rotateY(-.089*sin(pull*pi)+.076*flutter*sin(phase*.74));
    for(let i=0;i<position.count;i++) {
      const u=uv.getX(i), v=uv.getY(i);
      const peel = tug*(1-pull)*(1-u)*(1-v);
      const curl = peel*peel;
      const bend = .065*flutter*sin(6*v-3*u-2*phase)*(1-v);
      position.setXYZ(i,2*u-1+.32*curl,3*v-1.5+.37*curl,
        .45*curl-.17*tug*(1-pull)*v+bend+.14*sin(pull*pi)*cos(5*v));
    }
    position.needsUpdate = true;
    return sheet;
  };
}

export function createJourney({THREE:T,scene,camera,world,guest,poster,foyer}) {
  const soft = radial(T);
  scene.add(world,guest,foyer);
  // One camera move from the small side entrance through the foyer arch.
  const foyerLight=new T.PointLight(0xffdfb0,8,7);
  foyerLight.position.set(.35,3.24,9.42);
  scene.add(foyerLight);
  const sun = daylight(T,scene,world);
  const interior = buildVestibule(T,scene,soft);
  const paper = programme(T,scene,poster);
  const floorShade = new T.Mesh(new T.PlaneGeometry(1.69,.79),
    new T.MeshBasicMaterial({map:soft,transparent:true,opacity:.52,depthWrite:false,color:0x28131a}));
  scene.add(floorShade);
  const colour = {value:0};
  guest.traverse(o => {
    if(!o.isMesh || !o.material.isMeshBasicMaterial) return;
    o.material.customProgramCacheKey=()=>'sepia-guest';
    o.material.onBeforeCompile = s => {
      s.uniforms.fullColour = colour;
      s.fragmentShader = 'uniform float fullColour;\n'+s.fragmentShader.replace(
        '#include <color_fragment>',`#include <color_fragment>
          float gray=dot(diffuseColor.rgb,vec3(.213,.715,.072));
          diffuseColor.rgb=mix((gray+.008)*vec3(1.,.763,.495),diffuseColor.rgb,fullColour);`);
    };
  });
  camera.near = .036;
  camera.far = 125;
  // Feet, in world coordinates. The short pause at the side of the doorway
  // leaves a full view of the garden before the performer steps back in.
  const marks = track([
    [-9,.6,9.46],[-7.82,.43,8.65],[-6.72,.39,8.34],
    [-4.7,-.25,6.67],[-2.2,-1.02,4.19],[-.85,-1.08,2.62],
    [0,-.84,1.88],[1.32,-.227,1.092],[2.24,.118,.718],[2.57,.118,.718],
    [3.37,1.526,.768],[4.12,2.975,.95],[5.17,2.975,.95],
    [5.88,.754,.539],[6.34,.185,0],[7.93,-.04,-2.47],[9.36,-.13,-3.75],
    [9.89,.12,-3.75],[11.25,-.157,-5.29],[13.25,-.23,-8.22],
    [16.1,.56,-12.25],[18.35,.91,-15.35],[21.68,1.12,-20.146],
    [23.45,1.82,-22.61],[23.9,1.82,-22.61],[24.57,2.06,-22.835],
    [25.18,2.07,-22.835],[26.13,1.41,-21.79],[27.49,1.41,-21.79],
    [28.56,1.06,-20.245],[31.94,-.319,-12.99],[34.33,-.376,-8.08],
    [36.25,-.329,-4.01],[38.32,-.334,.30],[38.87,-.334,.865],[39,-.334,.865]
  ]);
  // Eye, look-at and vertical lens angle. One shot from latch to theft,
  // then a cut wide enough to see the empty case and unlit marquee.
  const dolly = track([
    [-9,-.09,1.37,12.53, 1.62,1.21,7.13,51],
    [-7.86,-.68,1.55,12.1, 1.11,1.41,7.09,54],
    [-6.4,-1.68,1.86,11.68, .62,1.42,6.29,57],
    [-4.75,-1.37,2.09,10.86, -.05,1.26,5,53],
    [-2.68,.19,1.82,9.05, -.69,1.14,3,47.5],
    [-1.15,.12,1.53,7.63, -.46,1.25,1.11,44.7],
    [0,-.73,1.47,6.28, 0,1.38,0,43],
    [2.54,-.27,1.32,4.735, .09,1.18,0,41.5],
    [3.37,-.181,1.28,4.37, .072,1.15,-.53,41.5],
    [4.12,-.098,1.338,3.71, .024,1.27,-1.76,40],
    [5.28,-.012,1.283,3.233, .058,1.196,-3.82,41.4],
    [6.42,-.078,1.183,2.782, .13,.682,-3.18,45.5],
    [7.94,-.205,1.386,1.106, .29,.954,-4.7,45.5],
    [9.83,-.509,1.886,-.045, .21,.888,-5.445,44],
    [11.9,-.95,2.626,-2.53, -.064,1.06,-7.82,44.5],
    [13.8,-3.108,3.946,-5.927, -.049,1.27,-10.81,46.8],
    [16.3,-4.196,8.744,-7.046, .417,1.78,-14.48,49.3],
    [18.41,-4.61,9.569,-9.089, 1.45,2.077,-17.577,49.5],
    [20.43,-3.04,5.23,-12.404, 1.98,2.146,-20.216,46],
    [22.76,.388,2.15,-15.51, 2.6,2.064,-22.015,42],
    [24.25,1.575,1.59,-16.586, 2.768,1.846,-22.94,40.7],
    [25.48,2.25,1.502,-17.338, 2.331,1.57,-22.31,38.5],
    [26.59,2.52,1.461,-17.55, 2.25,1.08,-21.904,38],
    [27.5,2.61,1.43,-17.42, 2.21,1.018,-21.7,37.4]
  ]);
  const home = track([
    [27.5,.214,2.4,-13.837, 2.51,2.253,-22.3,44],
    [28.83,.066,2.191,-13.56, 1.658,1.879,-20.194,43],
    [31.67,-.66,1.591,-9.66, .32,1.062,-13.93,41],
    [33.81,-.408,1.944,-6.046, .05,1.407,-9.15,41],
    [35.54,.424,1.785,-2.226, .041,1.112,-5.636,40],
    [37.26,.11,1.328,1.174, .034,.931,-2.245,39.5],
    [38.32,.056,1.115,2.92, .053,.828,.355,39.1],
    [39,.476,.85,3.37, .476,.85,.865,38]
  ]);
  const nearPoint = new T.Vector3(), cameraAim = new T.Vector3();
  return function update(t,portraitAspect=1) {
    foyer.visible=t<7;world.visible=t>=1.5;
    foyerLight.intensity=8*(1-ease(t,-3.5,2));
    const [x,z] = marks(t);
    const bridge = z<-4 && z>-12;
    const ramp = (-z-4)*pi/8;
    const y = bridge ? .6*sin(ramp) : 0;
    const stride = Math.hypot(marks(t+.033)[0]-x,marks(t+.033)[1]-z)/.033;
    const jogging = ease(t,27.5,28.45);
    const walking = ease(stride,.05,1.14);
    const phase = t*6.38+Math.max(0,t-27.5)*2.42;
    const hop = (.067+.041*jogging)*walking*sin(phase)**2;
    const [ex,ey,ez,tx,ty,tz,lens] = t<27.5 ? dolly(t) : home(t);
    camera.position.set(ex,ey,ez);
    cameraAim.set(tx,ty,tz);
    camera.lookAt(cameraAim);
    camera.fov = lens;
    camera.updateProjectionMatrix();
    guest.position.set(x,y+hop+.18*sin(pi*ease(t,25.56,26.23)),z);
    guest.quaternion.copy(camera.quaternion);
    guest.rotateZ(-.11*sin(pi*ease(t,-7.96,-6.42))+.056*walking*sin(phase)+.11*ease(t,2.03,2.4)*(1-ease(t,2.5,2.9))
      -.154*sin(pi*ease(t,23.79,25.4))+.117*sin(pi*ease(t,25.4,26.44))
      +.098*sin(pi*ease(t,26.55,27.45)));
    // The portrait is bottom-aligned. Adjust only the shadow on the curved deck.
    const onDeck = ease(z,-12.45,-11.85)*(1-ease(z,-4.15,-3.55));
    const width = Math.min(1,portraitAspect);
    const rise = hop/.11;
    floorShade.position.set(x,y+mix(.022,.013,onDeck),z);
    floorShade.rotation.x = -pi/2+(bridge ? Math.atan(.6*pi/8*cos(ramp)) : 0);
    floorShade.scale.set(mix(1,.22+.61*width+.07*rise,onDeck),
      mix(1,.50+.24*width+.08*rise,onDeck),1);
    floorShade.material.opacity = mix(.54-hop,.53-.23*rise,onDeck);
    colour.value = ease(t,4.28,5.04);
    interior(t);
    sun(t,camera);
    const sheet = paper(t,guest,phase,walking*jogging);
    if (t>38.1) {
      const close = ease(t,38.1,39);
      nearPoint.copy(sheet.position);
      nearPoint.y -= .144;
      nearPoint.z += .656;
      camera.position.lerp(nearPoint,close);
      nearPoint.z -= .656;
      camera.lookAt(cameraAim.lerp(nearPoint,close));
    }
  };
}
