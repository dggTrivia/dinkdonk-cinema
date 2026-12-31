// The last 27 s, in the live auditorium. Coordinates here are metres, including Y.
// The paper, emote texture and walker belong to the show. Never dispose them here.
const UNIT=Math.sqrt(5400), PI=Math.PI, CLICK=6.8, HOME=21.6;
const sat=x=>Math.min(1,Math.max(0,x));
const smooth=(t,a,b)=>{const x=sat((t-a)/(b-a));return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
// A scene builder can borrow a mesh's current material and attach the copy
// after Oz has returned. Remember only variants that this module created.
const sourceByVariant=new WeakMap(), retired=new WeakSet();
const hallOutput='gl_FragColor=vec4(rgb,alpha);';

// Only the baked room receives the sepia wash. Its existing day/night lighting,
// weave, emission and depth still run. The wave also lights the actual stair
// treads and risers, without a second set of slightly displaced stairs.
const enchant=`
  vec3 delta=local-vec3(.13,1.49,6.92);
  float lead=ozRadius-length(delta);
  float restore=smoothstep(-.36,.22,lead);
  float luma=dot(rgb,vec3(.26,.64,.10));
  rgb=mix((luma*1.06+.009)*vec3(1.19,.82,.48),rgb,restore);
  // The leading edge illuminates the original house palette for a moment.
  float crest=exp(-16.*lead*lead);
  rgb+=ozMagic*(crest*vec3(2.6,1.48,.37)+exp(-1.7*lead*lead)*vec3(.07,.26,.16));
`;

export function createHall({T,root,world,travel,guest,poster}){
  const v=(...p)=>new T.Vector3(...p);
  const roomMeshes=[],sources=new Set();
  root.traverse(o=>{
    if(o.isMesh&&retired.has(o.material))o.material=sourceByVariant.get(o.material);
    const m=o.material,shader=m?.fragmentShader;
    if(!o.isMesh||!shader?.includes('return houseLight('))return;
    if(!sources.has(m)){
      if(/\buniform\s+float\s+ozRadius\b/.test(shader))
        throw new Error('Oz found an already enchanted auditorium material: '+(m.name||m.id));
      const anchor=shader.indexOf(hallOutput);
      if(anchor===-1||anchor!==shader.lastIndexOf(hallOutput))
        throw new Error('Oz could not locate a unique auditorium shader output: '+(m.name||m.id));
      sources.add(m);
    }
    roomMeshes.push(o);
  });
  const rig=new T.Group(), uniform={ozRadius:{value:-1},ozMagic:{value:0},ozTime:{value:0}};
  rig.name='Oz • The return';
  const variants=new Map();
  for(const m of sources){
    // Borrow the original uniforms by reference. Cloning these uniforms would
    // duplicate the KTX textures and disconnect the house-light control.
    variants.set(m,new T.ShaderMaterial({
      name:'Oz '+m.name,defines:{...m.defines},uniforms:{...m.uniforms,...uniform},
      vertexShader:m.vertexShader,side:m.side,transparent:m.transparent,
      depthWrite:m.depthWrite,depthTest:m.depthTest,toneMapped:m.toneMapped,
      fragmentShader:'uniform float ozRadius,ozMagic,ozTime;\n'+m.fragmentShader.replace(
        hallOutput,enchant+'\n '+hallOutput)
    }));
  }
  for(const [source,variant] of variants)sourceByVariant.set(variant,source);
  const bindings=roomMeshes.map(o=>[o,o.material,variants.get(o.material)]);
  const box=new T.BoxGeometry(),quad=new T.PlaneGeometry(),ball=new T.SphereGeometry(1,12,8);
  const basic=(color,opts)=>new T.MeshBasicMaterial({color,...opts});
  const mesh=(parent,geo,mat,x,y,z,w=1,h=1,d=1)=>{
    const o=new T.Mesh(geo,mat);
    o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
  };
  const metal=basic(0xffffff);
  metal.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 ozNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n ozNormal=normalize(normalMatrix*mat3(instanceMatrix)*normal);');
    s.fragmentShader='varying vec3 ozNormal;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n=normalize(ozNormal);
      float sun=max(0.,dot(n,normalize(vec3(.33,.73,.52))));
      float spec=pow(abs(dot(n,normalize(vec3(.14,.27,.95)))),16.);
      outgoingLight*=.28+sun+.83*spec;
      #include <opaque_fragment>`);
  };
  const shapes=[];
  function shape(x,y,z,w,h,d,color,angle=0,tilt=0){
    shapes.push([x,y,z,w,h,d,color,angle,tilt]);
  }
  const dummy=new T.Object3D(),color=new T.Color();
  function batch(parent,geo,mat){
    const o=new T.InstancedMesh(geo,mat,shapes.length);
    shapes.forEach(([x,y,z,w,h,d,c,a,b,side],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(b,0,a,'ZXY');
      if(side)dummy.rotateOnWorldAxis(v(0,1,0),PI/2);
      dummy.scale.set(w,h,d);dummy.updateMatrix();
      o.setMatrixAt(i,dummy.matrix);o.setColorAt(i,color.setHex(c));
    });
    shapes.length=0;parent.add(o);return o;
  }
  // Recessed velvet backing, tiered brass mouldings and a fluted sunrise finial.
  const frame=new T.Group();
  frame.position.set(.084,1.49,6.92);frame.rotation.y=PI/2;rig.add(frame);
  const H=1.275,W=H*1399/2093, gold=0xffc354, bronze=0xa45519, ivory=0xffe5a5;
  shape(0,0,0,W+.255,H+.255,.055,0x362120);
  shape(0,0,.034,W+.209,H+.209,.022,0x123431);
  shape(0,0,.047,W+.026,H+.026,.012,0x301317);
  for(const [offset,depth,width,c] of [[.013,.062,.016,ivory],[.029,.059,.017,bronze],
      [.085,.053,.014,gold],[.103,.06,.023,bronze],[.12,.046,.014,ivory]]){
    for(const sign of [-1,1]){
      shape(sign*(W/2+offset),0,depth,width,H+2*offset,.028,c);
      shape(0,sign*(H/2+offset),depth,W+2*offset+width,width,.028,c);
    }
  }
  for(const i of [-1,1])for(const j of [-1,1]){
    shape(i*(W/2+.07),j*(H/2+.07),.079,.087,.087,.024,gold,PI/4);
    shape(i*(W/2+.07),j*(H/2+.07),.095,.046,.046,.02,0x0baf76,PI/4);
  }
  for(let i=-5;i<=5;i++){
    const a=i*.23,h=.205-.011*Math.abs(i);
    shape(-Math.sin(a)*h*.64,H/2+.103+Math.cos(a)*h*.64,.012,.036,h,.039,i%2?bronze:gold,a);
  }
  batch(frame,box,metal);
  for(let i=-1;i<=1;i+=2){
    for(let j=-6;j<=6;j++)shape(i*(W/2+.06),j*.096,.073,.017,.017,.017,ivory);
    for(let j=-4;j<=4;j++)shape(j*.091,i*(H/2+.059),.073,.017,.017,.017,ivory);
  }
  const bulbs=batch(frame,ball,basic(0xffffff));
  const latch=mesh(frame,ball,basic(0x078654),0,H/2+.108,.099,.074,.074,.043);
  const paper=mesh(frame,quad,basic(0xffffff,{map:poster,side:T.DoubleSide}),0,0,.086,W,H);
  const flash=mesh(frame,quad,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:uniform,
    vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float ozTime;
      void main(){
        float age=ozTime-6.8;
        float d=length(p);
        float ring=exp(-2200.*pow(abs(d-.08-age*.32),2.));
        float star=.004/(.002+abs(p.x*p.y)*32.);
        float glow=exp(-18.*d*d)*exp(-1.75*age)*(star+.53)+.3*ring;
        gl_FragColor=vec4(vec3(1.,.72,.24)*glow,1.-smoothstep(.4,1.25,age));
      }`
  }),0,H/2+.105,.158,2,2);
  const shadow=mesh(rig,quad,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p;void main(){gl_FragColor=vec4(.005,.002,.007,.79*(1.-smoothstep(.04,.49,length(p))));}'
  }),0,0,0,.43,.97);
  shadow.rotation.x=-PI/2;

  // The model has a cutaway back and right side. Complete the reverse angle
  // with matching pleated velvet wings and gold scallops during the crane.
  const drape=new T.ShaderMaterial({uniforms:uniform,side:T.DoubleSide,
    vertexShader:`varying vec2 st;void main(){
      st=uv*vec2(22.,12.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 st;uniform float ozTime;void main(){
      float u=st.x,y=st.y;
      float pleat=sin(u*14.+.26*sin(u*8.6)+.03*sin(ozTime+y));
      float sheen=pow(.5+.5*pleat,3.);
      float arch=pow(abs(fract(u/4.4)-.5)*2.,2.);
      float top=5.35+1.42*arch;
      float edge=abs(y-top);
      float trim=1.-smoothstep(.017,.032,min(edge,abs(edge-.146)));
      vec3 cloth=mix(vec3(.012,.002,.006),vec3(.28,.015,.026),.2+.8*sheen);
      vec3 col=cloth*(.23+.75*exp(-.9*edge)+.15*sin(u*3.));
      col+=trim*vec3(.91,.44,.048)*(.6+.3*pleat);
      float bulb=length(vec2((fract(u/.275)-.5)*.275,y-top+.08));
      col+=vec3(2.6,1.45,.38)*exp(-1800.*bulb*bulb);
      gl_FragColor=vec4(col,1.);
    }`});
  const wings=new T.Group();rig.add(wings);
  mesh(wings,quad,drape,8.8,6,15.03,22,12);
  mesh(wings,quad,drape,17.57,6,7.3,22,12).rotation.y=PI/2;

  let seed=1219;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // One instanced draw for stems, folded leaves, cupped petals and pollen.
  // Each flower opens from its own foot, as the crest arrives at that point.
  const roots=[];
  function bloom(x,y,z,h,r){
    const before=shapes.length;
    const c=[0xff3358,0xff9a19,0xff496b,0xf6d6ff,0xd44cfc,0xfff08e][Math.floor(random()*6)];
    const phase=random()*6, tilt=-.5+random()*.75;
    shape(x,y+h/2,z,.012,h*.55,.012,0x22864b);
    for(const i of [-1,1])
      shape(x+i*.064,y+.35*h,z,.044,.143,.035,0x4bc76e,-i*.77,.2);
    for(let i=0;i<7;i++){
      const a=phase+i*PI*2/7,dx=Math.sin(a)*r*.53,dy=Math.cos(a)*r*.53;
      shape(x+dx,y+h+dy,z+dx*tilt,r*.36,r*.58,r*.31,c,-a,.22);
    }
    shape(x,y+h,z,r*.47,r*.47,r*.39,0xffc324);
    if(x<.37){
      // Face the wall border toward the aisle. Keep the two stair borders
      // facing the audience camera at the front of the hall.
      for(let i=before;i<shapes.length;i++){
        const part=shapes[i];
        const xx=part[0]-x,zz=part[2]-z;
        part[0]=x+zz;part[2]=z-xx;
        part[9]=true;
      }
    }
    for(let i=before;i<shapes.length;i++)roots.push(x,y,z,phase);
  }
  for(let i=0;i<74;i++){
    const x=.52+i*.224;
    if(Math.min(Math.abs(x-3.475),Math.abs(x-15.15))<.64)continue;
    bloom(x,.327,2.37+random()*.12,.28+random()*.36,.09+random()*.094);
    bloom(x,.327,4.71+random()*.15,.24+random()*.25,.085+random()*.077);
  }
  for(const x of [3.475,15.15])for(const side of [-1,1])for(let i=0;i<24;i++){
    const z=5.9+(i+.5)*.35,y=(72+8*Math.floor(i/2))/UNIT;
    bloom(x+side*.475,y,z,.19+.25*random(),.095+.062*random());
  }
  for(let i=0;i<28;i++)bloom(.18+random()*.12,i<14?.218:.109,5.36+i*.144,.17+.32*random(),.095);
  const petals=new T.SphereGeometry(1,8,5);
  petals.setAttribute('foot',new T.InstancedBufferAttribute(new Float32Array(roots),4));
  const flowers=batch(rig,petals,new T.ShaderMaterial({
    uniforms:uniform,
    vertexShader:`attribute vec4 foot;uniform float ozTime,ozRadius,ozMagic;
      varying vec3 rgb;void main(){
        float age=ozRadius-length(foot.xyz-vec3(.13,1.49,6.92));
        float growth=smoothstep(-.1,1.86,age)*ozMagic;
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz-foot.xyz;
        p.x+=sin(ozTime*2.9+foot.w)*.12*p.y;
        p=foot.xyz+p*growth*(1.+.14*sin(growth*3.14159));
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        rgb=instanceColor*(.52+max(0.,dot(n,vec3(.25,.86,-.47)))+.6*normal.z*normal.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:'varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}'
  }));
  // Billboards in room space so a fleck behind a seat stays behind it.
  const motes=new T.InstancedMesh(quad,new T.ShaderMaterial({
    uniforms:uniform,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float ozTime,ozRadius,ozMagic;varying vec2 p;varying vec3 light;
      void main(){
        p=uv-.5;
        vec4 seed=instanceMatrix[3];
        float a=seed.w;
        vec3 q=seed.xyz;
        float growth=smoothstep(-.4,.25,ozRadius-length(q-vec3(.13,1.49,6.92)));
        float cycle=fract(a+.29*ozTime);
        q.y+=cycle*1.03;
        q.x+=sin(ozTime*2.+a*16.)*.11;
        float flare=pow(max(0.,sin(a*112.+ozTime*4.)),8.);
        light=mix(vec3(1.9,1.14,.26),vec3(.16,1.4,.74),step(.72,a));
        vec4 eye=modelViewMatrix*vec4(q,1.);
        eye.xy+=p*(.06+.21*flare)*sin(3.14159*cycle)*growth*ozMagic;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying vec2 p;varying vec3 light;
      void main(){
        float f=1.-smoothstep(.15,.5,length(p));
        float star=f*f/(1.+1500.*abs(p.x*p.y));
        gl_FragColor=vec4(light*(star+exp(-70.*dot(p,p))),1.);
      }`
  }),520);
  for(let i=0;i<motes.count;i++){
    const local=i<115;
    const m=new T.Matrix4().makeTranslation(local?.18+random()*.7:random()*17,
      local?.4+random()*1.9:.55+random()*4.1,local?5.8+random()*2.3:2.3+random()*12.4);
    m.elements[15]=random();motes.setMatrixAt(i,m);
  }
  motes.frustumCulled=false;rig.add(motes);

  let walker,seat,route,dist,home;
  function bind(guestWalker){
    walker=guestWalker;
    // Join the open cross-aisle, take the nearer stair, then follow the legroom
    // of the guest's real row. Never interpolate a diagonal through the seats.
    seat=walker.seat;
    const aisle=seat.u>9.31?15.15:3.475;
    route=new T.CurvePath();
    let last=v(.88,.218,6.20);
    function point(x,y,z){
      const next=v(x,y,z);
      if(next.distanceToSquared(last)>.00001)route.add(new T.LineCurve3(last,next));
      last=next;
    }
    point(1.18,.327,5.78);point(1.7,.327,4.12);
    point(aisle,.327,4.12);
    const leg=seat.v-(seat.v<4?.89:.52);
    for(let i=0;i<16;i++){
      const z=i<4?4.675+i*.35:6.25+(i-4)*.7;
      if(z>=leg)break;
      point(aisle,(i<4?34+i*10:72+8*(i-4))/UNIT,z);
    }
    point(aisle,seat.z/UNIT,leg);point(seat.u,seat.z/UNIT,leg);
    dist=route.getLength();home=v(walker.pos[0],walker.pos[2]/UNIT,walker.pos[1]);
  }
  const eye=v(),aim=v();
  function perform(t){
    const sm=(a,b)=>smooth(t,a,b),approach=sm(-.41,3.16),lift=sm(2.78,4.61);
    const hop=(a,b)=>Math.sin(PI*sm(a,b));
    const stride=(1-approach)*2.24;
    const stomp=.066*Math.abs(Math.sin(stride*10));
    const spring=.35*hop(3.33,4.5)+.26*hop(5.44,6.33)+.17*hop(6.76,7.31);
    const floor=.109*(1+smooth(approach,.41,.49));
    const bob=.012*Math.sin(t*3.5);
    guest.position.set(.88+.19*(1-approach)-.29*hop(3.12,5.27)-.24*sm(3.3,5.1)*(1-sm(7.1,8.1)),floor+stomp+spring,
      6.20+stride+.14*hop(3.25,4.65)+.11*hop(5.4,6.12));
    guest.visible=t<HOME;
    // Paper carried at the leading corner. The guest hoists it onto the hook,
    // sees it list, knocks it too far the other way and nudges it level.
    const straighten=sm(5.53,5.98),fit=sm(6.42,CLICK);
    const lean=.083*(1-straighten)-.043*straighten*(1-fit)+.032*hop(5.71,6.22);
    const sway=.033*Math.sin(stride*8);
    paper.position.set(-stride*(1-lift),mix(floor-.856+stomp+bob,0,lift)+.089*hop(3.44,4.7),
      mix(.996+.19*(1-approach),.158,lift)-.073*fit);
    paper.rotation.set(-.08*(1-lift),-.13*(1-lift),mix(-.14+sway,lean,lift));
    const size=.70+.30*lift;paper.scale.set(W*size,H*size,1);
    const on=sm(CLICK,7.1),hot=on*(1-sm(23.5,26));
    bulbs.material.color.setRGB(.36+3.3*hot,.179+1.54*hot,.048+.43*hot);
    latch.material.color.setRGB(.02+hot*.23,.22+hot*2.4,.09+hot*.67);
    flash.visible=t>=CLICK&&t<8.05;
    let base=floor;
    if(t>8.15&&guest.visible){
      const walk=sm(8.15,20.67);
      guest.position.copy(route.getPointAt(walk));
      base=guest.position.y;
      guest.position.y+=.069*Math.abs(Math.sin(walk*dist*7.6))*(1-sm(20.1,20.67));
      // The enchanted runner carries the guest just above the flowers and
      // chair arms. This also clears the front-row border in the reverse angle.
      guest.position.y+=.65*sm(14.55,18.17);
      guest.position.lerp(home,sm(20.7,HOME));
      guest.position.y+=.32*hop(20.7,HOME);
    }
    const scale=mix(.566,.445,sm(8.35,12.2))*(1-.16*sm(20.7,HOME));
    guest.scale.setScalar(scale);
    shadow.visible=t<20.74;
    shadow.position.set(guest.position.x,base+.009,guest.position.z);
    return {stride,sway};
  }

  function camera(t,s,{stride,sway}){
    const sm=(a,b)=>smooth(t,a,b);
    const pull=sm(0,3.8),up=sm(2.2,4.9),insert=sm(4.59,6.48);
    const rise=sm(6.95,9.85),cross=sm(7.82,12.74),pan=sm(8.65,13.36),drift=sm(12.7,18.28);
    aim.set(.94-.42*pull-.18*insert,.702+.38*pull+.12*up+.018*insert,6.55+stride+.05*insert);
    eye.set(2.72+.025*pull-.078*insert,1.01+.48*pull+.08*up,6.55+stride+.19*pull);
    aim.lerp(v(1.12,1.6,6.6),rise).lerp(v(8.91,2.12,8.65),pan);
    eye.lerp(v(2.66,4.82,5.93),rise).lerp(v(8.33,6.26,.57),cross);
    eye.x+=1.67*drift;eye.y-=1.25*drift;eye.z+=.45*drift;
    let fov=mix(43.4+10.7*pull-1.4*insert,62,rise)-3.8*drift;
    let weight=1;
    if(t>=16.46&&t<HOME){
      // Stay above both stair banks until the traveller is actually seated.
      const lift=sm(16.46,21.51);
      eye.lerp(v(9.13,8.82,.38),lift);
      aim.lerp(v(8.97,1.38,6.52),lift);
      fov=mix(fov,69,lift);
    }else if(t>=HOME&&t<23.25){
      // Now look at the real atlas card, with the next row clear of the lens.
      const land=sm(HOME,23.25);
      aim.copy(home);aim.y+=.34;
      eye.copy(aim).add(v((seat.u<9.3?1:-1)*(.19-.13*land),.99-.25*land,-2.86+.31*land));
      eye.z=Math.max(.56,eye.z);
      // A Christmas tree and two planters occupy the first metre by the
      // screen. For the two outer front blocks, look past them from the aisle.
      if(seat.v<4&&(seat.u>14.7||seat.u<2.95)){
        eye.x=aim.x+(seat.u<3?1:-1)*1.51;
        eye.z=Math.max(1.6,eye.z);eye.y+=.3;
      }
      fov=44-2*land;
    }else if(t>=23.25){
      // An unobstructed final view of both aisles from the normal cutaway side.
      aim.set(8.2,2,7.53);eye.set(19.95,12.45,19.2);fov=41;
      weight=1-sm(23.31,26.32);
    }
    wings.visible=t>=7.33&&t<23.25;
    // Clear the prop under the reaction cut, before the home camera sees the wall.
    frame.visible=t<HOME;
    const dir=eye.clone().sub(aim);
    guest.rotation.order='YXZ';
    guest.rotation.set(-Math.atan2(dir.y,Math.hypot(dir.x,dir.z))*.82,
      Math.atan2(dir.x,dir.z),sway+.072*Math.sin(t*3.1)*(1-sm(7.4,9.7)),'YXZ');
    travel(s,aim,eye,fov,weight,weight);

    // Keep each live atlas animation intact. The normal seat-back mask was
    // drawn for the cutaway camera only. Geometry occludes these views instead.
    if(weight<.01)return;
    const u=dir.normalize();
    for(const [index,card] of s.sprites.entries()){
      if(!card.anchor||!card.actorKey)continue;
      const [x,z,h]=card.anchor;
      if(weight>.26)card.clip=null;
      if(t>=HOME&&t<23.25&&card.actorKey!==walker.key){
        const dx=x-aim.x,dz=z-aim.z,ahead=dx*u.x+dz*u.z;
        const depth=Math.hypot(u.x,u.z);
        const cover=smooth(ahead/depth,.12,.45)*(1-smooth(Math.abs(dx*u.z-dz*u.x)/depth,.52,.92));
        if(cover>0)card.alpha=(card.alpha??1)*(1-cover);
      }
      if(card.face&&t<18.28){
        const reach=uniform.ozRadius.value-Math.hypot(x-.13,z-6.92,h/UNIT-1.49);
        if(reach<.28)s.sprites[index]={...card,ozSepia:1-smooth(reach,-.42,.28)};
        // A second wave travels through the audience once both staircases
        // are in shot. Lift the live cards, preserving all atlas UVs and timing.
        const delay=13.52+.141*x+.23*Math.sin(z*4.9+x*.22);
        const cheer=Math.sin(PI*smooth(reach,-.1,2.85))+
          .86*Math.sin(PI*smooth(t,delay,delay+.99));
        if(cheer>.001){
          card.anchor=card.anchor.slice();
          card.anchor[2]+=16*cheer;
          card.bright=(card.bright??1)*(1+.28*cheer);
        }
      }
    }
  }

  let mounted=false,closed=false;
  async function warm(signal){
    // Compile the material variants in exactly the linear HDR pass used by
    // three-post.js. Restore the target before yielding to normal room draws.
    const renderer=world.renderer,scene=new T.Scene();
    const target=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType});
    function withTarget(draw){
      const prev=renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      try{return draw()}finally{renderer.setRenderTarget(prev)}
    }
    // Match the room's real attribute layouts so the driver builds pipelines
    // here too. compileAsync alone can defer work until the first visible draw.
    const warmed=new Set();
    for(const [o,,mat] of bindings){
      if(warmed.has(mat))continue;
      warmed.add(mat);scene.add(new T.Mesh(o.geometry,mat));
    }
    scene.add(rig);rig.add(guest);
    const initial=[];
    scene.traverse(o=>{
      initial.push([o,o.frustumCulled,o.visible]);o.frustumCulled=false;o.visible=true;
    });
    try{
      await withTarget(()=>renderer.compileAsync(scene,world.camera));
      signal.throwIfAborted();
      withTarget(()=>renderer.render(scene,world.camera));
    }finally{
      for(const [o,c,v] of initial){o.frustumCulled=c;o.visible=v}
      target.dispose();rig.removeFromParent();
    }
  }
  let restored=false;
  function restoreMaterials(){
    // Original bindings may now be detached. Late copies may instead be in
    // the hall without being in the startup binding list. Restore both,
    // without touching a material another effect has since installed.
    for(const [o,orig,mat] of bindings)if(o.material===mat)o.material=orig;
    root.traverse(o=>{
      const base=sourceByVariant.get(o.material);
      if(o.isMesh&&base&&variants.get(base)===o.material)o.material=base;
    });
    restored=true;
  }
  function update(t,state){
    if(closed)return;
    if(!mounted){
      for(const [o,orig,mat] of bindings)if(o.material===orig)o.material=mat;
      if(guest.parent!==rig)rig.add(guest);
      root.add(rig);mounted=true;
    }
    // Release the shader variants while the room is already fully restored.
    if(t>14.8&&!restored)restoreMaterials();
    uniform.ozTime.value=t;
    const age=t-CLICK;
    uniform.ozRadius.value=age<0?-1:age*(1.07+.418*age);
    uniform.ozMagic.value=smooth(t,6.8,6.99)*(1-smooth(t,16.2,18.9));
    flowers.visible=motes.visible=uniform.ozMagic.value>0;
    camera(t,state,perform(t));
  }
  function dispose(){
    if(closed)return;
    closed=true;
    for(const mat of variants.values())retired.add(mat);
    restoreMaterials();
    rig.removeFromParent();guest.removeFromParent();
    const resources=new Set(variants.values());
    // The hall has its own cloned card material and shares its source texture.
    guest.traverse(o=>{if(o.material)resources.add(o.material)});
    rig.traverse(o=>{
      if(o.isInstancedMesh)resources.add(o);
      if(o.geometry)resources.add(o.geometry);
      if(o.material)resources.add(o.material);
    });
    for(const item of resources)item.dispose();
  }
  return {warm,bind,update,dispose};
}
