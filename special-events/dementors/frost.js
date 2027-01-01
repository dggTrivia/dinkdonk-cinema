import {DADO_BREAKS, DADO_HEIGHTS} from '../../shared/auditorium-wall-finish.js';
import {addFrostSurfaces, crystalGrain, handrailHeight, handrailX, seeded, treadHeight} from './frost-geometry.js';
import {makeColdAir} from './frost-air.js';

const chaseMarks = [73.5,76.7,79.5,81,83,85.9,87.8,93.6];

const growing = /* glsl */ `
  uniform float stormTime;
  uniform vec3 frostSource;

  float arrival(vec3 p, float role) {
    vec3 fromMop = p-frostSource;
    float wet = 5.35 + length(fromMop.xz*vec2(.43,.58))+.48*max(0.,fromMop.y);
    float room = 7.45 + .33*max(0.,p.z-3.) + .19*abs(p.x-14.55);
    float due = min(wet,room) + .31*max(0.,p.y-1.);
    // Start on the handrail, then roll across the nearest upholstery.
    vec2 hero = p.xz-vec2(14.38,5.72);
    float close = 1.-smoothstep(1.2,2.8,length(hero));
    float handrail = step(3.5,role);
    float insert = 8.48+length(hero*vec2(.87,1.03))+.29*(1.-min(1.,role))-.58*handrail;
    due = mix(due-.29*handrail,insert,close);
    return due;
  }
`;

const melting = /* glsl */ `
  uniform vec4 thawPath[8];

  float thaw(vec3 p) {
    if (stormTime<73.5) return 0.;
    float withdraw = smoothstep(95.3+p.z*.35,99.45+p.z*.30,stormTime);
    for (int i=0; i<8; ++i) {
      vec4 mark = thawPath[i];
      float r = length((p-mark.xyz)*vec3(1.,.47,1.));
      float heat = smoothstep(mark.w+r*.68, mark.w+1.6+r*.68, stormTime);
      withdraw = max(withdraw,heat*(1.-smoothstep(.77,2.06,r)));
    }
    return withdraw;
  }
`;

function surfaceMaterial(T, uniforms) {
  return new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, toneMapped:false,
    polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-3,
    vertexShader: /* glsl */ `
      attribute vec2 surface;
      varying vec3 point;
      varying vec2 finish;
      void main() {
        point = position;
        finish = surface;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(point,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      ${growing}
      ${melting}
      uniform mat4 roomFromWorld;
      uniform sampler2D grain;
      uniform vec3 moonRay,silverPlace;
      uniform float silverStrength,roofOpening;
      uniform vec4 shadows[3],train[3];
      varying vec3 point;
      varying vec2 finish;

      // Project the head and trailing mantle onto the actual frosted seat tops,
      // rails and carpet. Shadows spread and soften with height above the row.
      float crossing(vec3 p) {
        float shade=0.;
        for(int i=0;i<3;i++){
          vec4 f=shadows[i];
          float h=f.y-p.y;
          if(h<=0. || f.w<.001)continue;
          vec2 d=p.xz-f.xz+h*moonRay.xz/moonRay.y;
          vec2 axis=train[i].xz-train[i].y*moonRay.xz/moonRay.y;
          float s=clamp(dot(d,axis)/max(.001,dot(axis,axis)),0.,1.);
          vec2 r=d-s*axis;
          float width=.42+.16*h+.18*train[i].w+.19*sin(s*3.14159);
          float falloff=exp2(-1.68*dot(r,r)/(width*width));
          shade=max(shade,falloff*f.w*(1.-.52*s*s)*(1.-smoothstep(2.,8.,h)));
        }
        return shade;
      }

      vec4 triplanar(vec3 p,vec3 weights) {
        return texture2D(grain,p.zy)*weights.x + texture2D(grain,p.xz)*weights.y
          + texture2D(grain,p.xy)*weights.z;
      }

      void main() {
        vec3 p = point;
        float role = finish.x;
        float frostClock = stormTime-arrival(p,role);
        if (frostClock<0.) discard;
        vec3 eye = (roomFromWorld*vec4(cameraPosition,1.)).xyz;
        vec3 view = normalize(eye-p);
        vec3 normal = normalize(cross(dFdx(p),dFdy(p)));
        vec3 weights = pow(abs(normal),vec3(7.));
        weights /= max(.001,weights.x+weights.y+weights.z);
        float floor = 1.-step(.5,abs(role-2.));
        float cloth = 1.-step(.5,role);
        float rail = step(2.5,role);
        float handrail = step(3.5,role);
        float timberTrim = rail-handrail;
        float crown = timberTrim*smoothstep(6.34,6.58,p.y);
        float crest = smoothstep(.48,.84,finish.y);
        float horizontal = smoothstep(.06,.96,normal.y);
        vec4 structure = triplanar(p*mix(1.59,.74,floor)+vec3(.13,.42,.87),weights);
        float banks = texture2D(grain,p.xz*.092 + p.y*.121).g;
        float wind = texture2D(grain,p.xz*.26 - vec2(p.y*.23,p.y*.12)).g;
        float branch = smoothstep(.19,.62,structure.r);
        float crystals = smoothstep(.52,.79,structure.b + .18*branch);
        float base = .36*banks+.34*wind+.24*structure.g+.18*branch;
        base += .19*(1.-cloth)*(1.-floor)+.20*crest*cloth+.12*horizontal*floor+.17*handrail;
        float skin = smoothstep(.36,.74,base);
        float coverage = max(branch*.69,skin);
        float frost = frostClock-1.28*(1.-coverage)-.30*structure.g;
        float visible = smoothstep(0.,1.04,frost);
        float melt = thaw(p);
        float ice = visible*(1.-smoothstep(.22+.33*coverage,.98,melt));
        float mopGap = smoothstep(.21,.68,length((p.xz-frostSource.xz)*vec2(.79,1.2)));
        ice *= mix(1.,mix(mopGap,1.,smoothstep(9.6,13.2,stormTime)),floor);
        float deposit = ice*(.31*skin+.53*coverage+.15*branch+.21*handrail);
        deposit *= 1.-.38*timberTrim-.24*crown;
        if (deposit < .022) discard;

        float waning = 4.*melt*(1.-melt)*smoothstep(.29,.61,melt);
        float glass = pow(max(0.,dot(normal,normalize(moonRay+view))),19.);
        float rim = pow(1.-max(0.,dot(normal,view)),3.);
        float facet = .48*branch + .20*crystals*coverage + .23*glass + .16*rim;
        float advance = smoothstep(.01,.35,frost)*(1.-smoothstep(.32,1.06,frost));
        float insert = smoothstep(8.24,8.75,stormTime)*(1.-smoothstep(10.6,12.1,stormTime));
        float nearInsert = insert*exp(-.41*dot(p-vec3(14.11,1.48,5.8),p-vec3(14.11,1.48,5.8)));
        vec3 lamp = (silverPlace-p)*vec3(.86,.76,.86);
        float silver = silverStrength*exp2(-.88*dot(lamp,lamp));
        vec3 color = mix(vec3(.034,.068,.108),vec3(.26,.43,.58),facet);
        color *= .77+.23*roofOpening+.18*rail;
        color += handrail*vec3(.062,.098,.144)*(.22+.58*horizontal+.30*glass);
        color *= 1.-.72*crossing(p);
        color += vec3(.13,.23,.33)*(nearInsert*.5 + advance*.56 + silver*1.8)*(branch*.73+glass*.33+crystals*.35);
        color += vec3(.045,.088,.114)*waning*(.30+glass+rim)-vec3(.025,.042,.062)*floor;
        color *= 1.-.12*timberTrim-.22*crown;
        gl_FragColor = vec4(max(vec3(0.),color),clamp(deposit*.92+ice*.11*advance,0.,.94));
        #include <colorspace_fragment>
      }
    `
  });
}

function makeIcicles(T, group, uniforms) {
  const random = seeded(725915);
  const anchors = [], shapes = [];
  function icicle(x,y,z,width,length,kind) {
    anchors.push(x,y,z);
    shapes.push(width,length,random(),kind);
  }
  function fall(x,y,z,kind,scale,amount) {
    for (let i=0; i<amount; i++) {
      icicle(x+(random()-.5)*.055,y+(random()-.5)*.018,z+(random()-.5)*.10,
        (.008+.018*random())*scale,(.025+.17*random()**1.47)*scale,kind);
    }
  }
  for (let row=0; row<8; row++) {
    const z = row === 0 ? 2.9 : 4.5+1.4*row;
    const y = treadHeight(z)+.568;
    for (const arm of [.8,2.4,4.5,5.3,6.9,8.5,10.1,11.7,12.5,13.3,14.1,16.1,16.9]) {
      if (arm<3 && row>0 && row<4) continue;
      const hero = row === 1 && arm>12 && arm<15;
      if (hero || random()<.54) {
        const side = hero ? 1 : random()<.5 ? 1 : -1;
        fall(arm+.26*side,y,z-.198,1,hero?1.14:.79,hero?7:2);
      }
      if (row>0 && random()>.58) {
        icicle(arm+(random()-.5)*.45,y+.267,z+.226,.014+.01*random(),.035+.055*random(),0);
      }
    }
  }
  for (let section=0; section<8; section++) {
    const z0 = DADO_BREAKS[section-1] ?? .65, z1 = DADO_BREAKS[section] ?? 14.9;
    for (let d=z0+.12; d<z1-.08; d+=.11+.56*random()) {
      fall(17.592,DADO_HEIGHTS[section]-.007,d,3,.84,2);
    }
  }
  for (const x of handrailX) {
    for (let z=4.68; z<14.16; z+=.09+.34*random()) {
      const near = z<6.15 ? 1.04 : .76;
      const amount = z<6.15 ? 4 : 2;
      for (let i=0; i<amount; i++) {
        const onRail = z+(random()-.5)*.072;
        const inset = x+.008+(random()-.5)*.010;
        icicle(inset,handrailHeight(onRail)-.006,onRail,
          near*(.007+.009*random()),near*(.024+.147*random()**1.37),4);
      }
    }
  }
  for (let x=.24; x<17.45; x+=.17+.69*random()) {
    fall(x,6.625,15.145,3,1.36,3);
  }

  // A narrow faceted point reads as ice even in the closest armrest shot.
  const shape = new T.CylinderGeometry(.70,.062,1,5,3,false).translate(0,-.5,0);
  const geometry = new T.InstancedBufferGeometry().copy(shape);
  shape.dispose();
  geometry.setAttribute('anchor',new T.InstancedBufferAttribute(Float32Array.from(anchors),3));
  geometry.setAttribute('shape',new T.InstancedBufferAttribute(Float32Array.from(shapes),4));
  geometry.instanceCount = anchors.length/3;
  const material = new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, toneMapped:false,
    vertexShader: /* glsl */ `
      ${growing}
      ${melting}
      attribute vec3 anchor;
      attribute vec4 shape;
      varying vec3 crystalPoint,crystalNormal;
      varying float opacity;
      void main() {
        float lengthwise = 1.-smoothstep(.24,.94,thaw(anchor));
        float freeze = smoothstep(.45+shape.z*.68,2.8+shape.z*.68,stormTime-arrival(anchor,shape.w));
        float growth = freeze*lengthwise;
        float flex = position.y*position.y;
        vec3 p = position*vec3(shape.x,shape.y,shape.x)*(vec3(sqrt(growth),growth,sqrt(growth)));
        p.x += flex*shape.y*(.17-.34*shape.z)*growth;
        p.z += flex*shape.y*(.12+.09*shape.z)*growth;
        if (shape.w<.5) p.y *= -.62;
        crystalPoint = anchor+p;
        crystalNormal = normal;
        opacity = smoothstep(.01,.32,growth)*(.55+.45*shape.z)*(1.-.54*step(6.34,anchor.y));
        gl_Position = projectionMatrix*modelViewMatrix*vec4(crystalPoint,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform mat4 roomFromWorld;
      uniform vec3 silverPlace,moonRay;
      uniform float silverStrength;
      varying vec3 crystalPoint,crystalNormal;
      varying float opacity;
      void main() {
        if (opacity<.01) discard;
        vec3 eye = (roomFromWorld*vec4(cameraPosition,1.)).xyz;
        vec3 normal = normalize(crystalNormal), view = normalize(eye-crystalPoint);
        float body = .32+.41*max(0.,dot(normal,moonRay));
        float rim = pow(1.-max(0.,dot(normal,view)),3.);
        float gloss = pow(max(0.,dot(normal,normalize(view+moonRay))),9.);
        vec3 d = (silverPlace-crystalPoint)*vec3(.89,.81,.89);
        float light = silverStrength*exp2(-.9*dot(d,d));
        vec3 color = mix(vec3(.041,.107,.173),vec3(.28,.47,.66),body+.28*rim+.16*gloss);
        color += light*vec3(.21,.34,.49);
        gl_FragColor = vec4(color,opacity*(.44+.31*rim+.19*gloss));
        #include <colorspace_fragment>
      }
    `
  });
  const ice = new T.Mesh(geometry,material);
  ice.name = 'Rime needles and icicles on seat arms and timber';
  ice.renderOrder = 2;
  ice.frustumCulled = false;
  group.add(ice);
}

export function createFrost(T, stage, root, shared, signal) {
  const layer = new T.Group();
  layer.name = 'Room frost and condensation';
  const uniforms = {
    ...shared,
    frostSource: {value:new T.Vector3()},
    casterPlace: {value:new T.Vector3()},
    thawPath: {value:chaseMarks.map(() => new T.Vector4(0,0,0,999))},
    grain: {value:null}
  };
  stage.add(layer);
  return {
    async prepare(shell) {
      const material = surfaceMaterial(T,uniforms);
      try {
        await addFrostSurfaces(T,layer,root,shell,material,signal);
      } catch (error) {
        if (!layer.children.length) material.dispose();
        throw error;
      }
      signal.throwIfAborted();
      uniforms.grain.value = crystalGrain(T);
      makeIcicles(T,layer,uniforms);
      makeColdAir(T,layer,uniforms);
    },
    begin(ctx) {
      uniforms.frostSource.value.copy(ctx.janitor && ctx.mopContact ? ctx.mopContact : ctx.caster);
      uniforms.casterPlace.value.copy(ctx.caster);
      const position = new T.Vector3();
      for (const [i,t] of chaseMarks.entries()) {
        ctx.silverAt(t,position);
        uniforms.thawPath.value[i].set(position.x,position.y,position.z,t);
      }
    },
    frame(t,ctx) {
      if (ctx.janitor && ctx.mopContact) uniforms.frostSource.value.copy(ctx.mopContact);
      layer.visible = t>=4.87 && t<104.35;
    }
  };
}
