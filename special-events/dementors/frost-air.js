import {seeded} from './frost-geometry.js';

const vaporNoise = /* glsl */ `
  uniform sampler2D vaporGrain;

  float noiseAt(vec2 p) {
    vec2 f = fract(p);
    return texture2D(vaporGrain,(floor(p)+f*f*(3.-2.*f)+.5)/128.).r;
  }

  float vaporAt(vec2 p) {
    float outflow = noiseAt(p);
    p = mat2(1.85,.74,-.74,1.85)*p + vec2(44.,17.);
    return outflow*.62 + noiseAt(p)*.27 + noiseAt(p*2.09+19.)*.11;
  }
`;

function mist(T, parent, uniforms) {
  const random = seeded(631427);
  const poses = [], kinds = [];
  function puff(x,z,phase,kind,width,height) {
    poses.push(x,z,phase,kind);
    kinds.push(width,height,random());
  }
  for (const aisle of [3.56,15.08]) {
    for (let i=0; i<16; i++) {
      puff(aisle+(random()-.5)*1.06,1.26+i*.83,random(),0,1.6+random()*2.6,.26+random()*.35);
    }
  }
  for (let i=0; i<15; i++) {
    puff(.8+random()*15.92,1.5+random()*2.8,random(),0,2.1+random()*3.8,.28+random()*.32);
  }
  for (let i=0; i<9; i++) {
    puff(.95+random()*15.5,11.8+random()*2.8,random(),0,2.1+random()*3.9,.25+random()*.27);
  }
  for (const actor of [1,2]) {
    for (let i=0; i<7; i++) puff(0,0,i/7,actor,.28+random()*.28,.13+random()*.19);
  }
  const plane = new T.PlaneGeometry(2,2);
  const geometry = new T.InstancedBufferGeometry().copy(plane);
  plane.dispose();
  geometry.setAttribute('puffPose',new T.InstancedBufferAttribute(Float32Array.from(poses),4));
  geometry.setAttribute('puffSize',new T.InstancedBufferAttribute(Float32Array.from(kinds),3));
  geometry.instanceCount = poses.length/4;
  const material = new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, toneMapped:false, side:T.DoubleSide,
    vertexShader: /* glsl */ `
      uniform mat4 roomFromWorld;
      uniform float stormTime, silverStrength;
      uniform vec3 casterPlace, victimPlace, silverPlace;
      attribute vec4 puffPose;
      attribute vec3 puffSize;
      varying vec2 airUV;
      varying vec3 airPoint;
      varying vec4 air;

      float floorAt(float z) {
        return .3266 + step(5.2,z)*(.5443+.21773*floor((z-5.2)/1.4));
      }

      void main() {
        vec3 eye = (roomFromWorld*vec4(cameraPosition,1.)).xyz;
        float seed = puffSize.z, kind = puffPose.w;
        vec2 size = puffSize.xy;
        vec3 center;
        float density, swirl = 0.;
        if (kind<.5) {
          float z = puffPose.y + .44*sin(.39*stormTime+seed*6.28);
          float x = puffPose.x + .64*cos(.26*stormTime+seed*5.7);
          center = vec3(x,floorAt(z)+.12+.19*seed,z);
          float start = 6.3+max(0.,z-3.)*.30 + seed*1.98;
          density = smoothstep(start,start+2.6,stormTime);
          density *= 1.-smoothstep(92.9+.37*z,101.2+.24*z,stormTime);
          density *= .44+.43*sin(seed*3.4+stormTime*.29)*sin(seed*3.4+stormTime*.29);
          size.y *= .84+.25*sin(stormTime*.47+puffPose.z*9.);
          swirl = .17*sin(.33*stormTime+seed*7.);
        } else {
          bool guest = kind>1.5;
          vec3 actor = guest ? victimPlace : casterPlace;
          float life = fract(stormTime*(guest?.43:.48)+puffPose.z);
          float pulse = pow(max(0.,sin((stormTime-life*2.1)*2.5+kind)),3.);
          vec3 toward = normalize(vec3(eye.x-actor.x,0.,eye.z-actor.z)+vec3(.0001,0.,0.));
          vec3 side = vec3(toward.z,0.,-toward.x);
          center = actor + toward*(.19+life*.31) + side*(guest?-.14:.15);
          center += vec3(.06*life,.01+.17*life*life,.04*life);
          size *= .38+1.03*life;
          density = guest ? smoothstep(37.,40.8,stormTime)*(1.-smoothstep(45.8,49.,stormTime))
            : smoothstep(5.2,8.5,stormTime)*(1.-smoothstep(65.7,71.,stormTime));
          density *= pulse*pow(max(0.,sin(life*3.14159)),1.48)*1.12;
          swirl = -.24;
        }

        vec3 toward = normalize(eye-center+vec3(.0001,0.,0.));
        vec3 right = normalize(cross(vec3(0.,1.,0.),toward)+vec3(.0001,0.,0.));
        vec3 up = normalize(cross(toward,right));
        airUV = position.xy;
        vec2 rotated = mat2(cos(swirl),sin(swirl),-sin(swirl),cos(swirl))*airUV;
        airPoint = center + right*rotated.x*size.x + up*rotated.y*size.y;
        float reveal = smoothstep(.32,1.59,length(eye-center));
        if (kind>.5) reveal = smoothstep(.13,.76,length(eye-center));
        vec3 light = silverPlace-center;
        air = vec4(seed,kind,density*reveal,silverStrength*exp(-.22*dot(light,light)));
        gl_Position = projectionMatrix*modelViewMatrix*vec4(airPoint,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      ${vaporNoise}
      uniform float stormTime, roofOpening;
      varying vec2 airUV;
      varying vec3 airPoint;
      varying vec4 air;
      void main() {
        vec2 p = airUV;
        float ellipse = max(0.,1.-dot(p,p));
        if (ellipse < .013 || air.z < .002) discard;
        float vapor = vaporAt(p*vec2(6.1,2.2) + vec2(air.x*30.-stormTime*.39,air.x*63.+stormTime*.13));
        float wisps = smoothstep(.263,.681,vapor + ellipse*.13);
        float base = .3266+step(5.2,airPoint.z)*(.5443+.21773*floor((airPoint.z-5.2)/1.4));
        float height = airPoint.y-base;
        float cover = smoothstep(-.05,.09,height)*(1.-smoothstep(.27,.68,height));
        float breath = step(.5,air.y);
        vec3 cold = mix(vec3(.039,.066,.099),vec3(.084,.131,.191),roofOpening*.75);
        cold = mix(cold,vec3(.142,.231,.313),breath);
        cold += air.w*vec3(.125,.218,.352);
        float opacity = pow(ellipse,1.54)*wisps*air.z*mix(cover*.36,.34,breath);
        gl_FragColor = vec4(cold,opacity);
        #include <colorspace_fragment>
      }
    `
  });
  const cloud = new T.Mesh(geometry,material);
  cloud.name = 'Low mist along aisle treads and visible breath';
  cloud.renderOrder = 5;
  cloud.frustumCulled = false;
  parent.add(cloud);
}

function dust(T, parent, uniforms) {
  const geometry = new T.BufferGeometry();
  const random = seeded(215733);
  geometry.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from({length:540*3},random),3));
  const points = new T.Points(geometry,new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, toneMapped:false, blending:T.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float stormTime,roofOpening,silverStrength;
      uniform vec3 silverPlace;
      varying float strength,turn;
      void main() {
        vec3 seed = position;
        float flight = fract(seed.y+stormTime*(.043+.029*seed.z));
        float x = .3+16.9*fract(seed.x+stormTime*.006*(.24+seed.z));
        float z = 1.+13.8*fract(seed.z+stormTime*.010);
        float ground = .3266+step(5.2,z)*(.5443+.21773*floor((z-5.2)/1.4));
        vec3 p = vec3(x+.24*sin(seed.y*55.+stormTime*.5),ground+.13+1.61*flight*flight,z);
        vec4 view = modelViewMatrix*vec4(p,1.);
        turn = 6.283*seed.x+.82*stormTime;
        gl_Position = projectionMatrix*view;
        gl_PointSize = clamp((1.4+2.*seed.y)*3.6/max(.5,-view.z),1.,4.7);
        float cold = smoothstep(6.1+seed.z*3.,10.3+seed.z*2.,stormTime)*(1.-smoothstep(96.,104.,stormTime));
        float glimmer = .13+.87*pow(max(0.,sin(turn*1.07)),5.);
        vec3 light = p-silverPlace;
        float spark = silverStrength*exp(-.34*dot(light,light));
        strength = cold*sin(3.14159*flight)*glimmer*(.17+.23*roofOpening+.75*spark);
        strength *= smoothstep(.38,1.32,-view.z);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float strength,turn;
      void main() {
        vec2 p = gl_PointCoord*2.-1.;
        p = mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;
        float flash = 1.-smoothstep(.23,1.11,abs(p.x)*1.93+abs(p.y));
        gl_FragColor = vec4(.36,.68,.91,strength*flash*.61);
        #include <colorspace_fragment>
      }
    `
  }));
  points.name = 'Drifting ice dust';
  points.frustumCulled = false;
  points.renderOrder = 6;
  parent.add(points);
}

export function makeColdAir(T, parent, uniforms) {
  const random = seeded(67219);
  const vaporGrain = new T.DataTexture(Uint8Array.from({length:128**2},() => random()*255),128,128,T.RedFormat);
  vaporGrain.wrapS = vaporGrain.wrapT = T.RepeatWrapping;
  vaporGrain.minFilter = vaporGrain.magFilter = T.LinearFilter;
  vaporGrain.needsUpdate = true;
  mist(T,parent,{...uniforms,vaporGrain:{value:vaporGrain}});
  dust(T,parent,uniforms);
}
