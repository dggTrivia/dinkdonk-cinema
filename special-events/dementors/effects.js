import {createNeutralShell} from '../../shared/auditorium-neutral-shell.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {createFrost} from './frost.js';
import {seeded} from './frost-geometry.js';

const ceiling = 6.85;
const moonDirection = [-.23, .87, .44];

async function fillCutaway(T, stage, signal, uniforms) {
  const shell = await createNeutralShell(T,signal);
  if (signal.aborted) {
    disposeOwned(shell);
    signal.throwIfAborted();
  }
  stage.add(shell);
  shell.visible = true;
  shell.name = 'Complete auditorium walls for floor-level event cameras';
  const ceilingPanel = shell.getObjectByName('Auditorium coffered ceiling');
  if (ceilingPanel) disposeOwned(ceilingPanel);

  for (const wall of shell.children) {
    const original = wall.material;
    if (!original?.map) continue;
    wall.material = new T.ShaderMaterial({
      uniforms: {...uniforms, fabric: {value: original.map}},
      toneMapped: false,
      vertexShader: /* glsl */ `
        uniform mat4 roomFromWorld;
        varying vec2 fabricUV;
        varying vec3 wallPoint, wallNormal;
        void main() {
          fabricUV = uv;
          wallPoint = (roomFromWorld*modelMatrix*vec4(position,1.)).xyz;
          wallNormal = normalize(mat3(roomFromWorld*modelMatrix)*normal);
          gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D fabric;
        uniform float stormTime, roofOpening, silverStrength, cutawayPresence;
        uniform vec3 moonRay, silverPlace;
        uniform vec4 shadows[3];
        varying vec2 fabricUV;
        varying vec3 wallPoint, wallNormal;

        float flierShadow(vec3 p) {
          float shade = 0.;
          for (int i = 0; i < 3; i++) {
            vec4 flier = shadows[i];
            vec3 delta = p-flier.xyz;
            float travel = max(0.,dot(delta,-moonRay));
            float offset = length(delta+travel*moonRay);
            shade = max(shade,flier.w*exp(-offset*offset/(.8+travel*.51)));
          }
          return shade;
        }

        void main() {
          float grain = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if (grain >= cutawayPresence) discard;
          vec3 p = wallPoint;
          vec3 fabricColor = texture2D(fabric,fabricUV).rgb;
          float rear = smoothstep(.5,14.6,p.z);
          float cold = smoothstep(4.85,5.75,stormTime - (1.-rear)*3.05)
            *(1.-smoothstep(100.15,101.4,stormTime-rear*3.8));
          float wood = smoothstep(.19,.38,fabricUV.y);
          float corners = smoothstep(0.,.065,min(fabricUV.x,1.-fabricUV.x));
          float wallFall = exp(-.38*pow(max(0.,6.85-p.y),1.33));
          float drift = .70+.20*sin(p.x*.77+p.z*.51-stormTime*.17)
            + .10*cos(p.x*1.1-p.z*.51+stormTime*.11);
          float edgeLight = (.28 + .72*corners)*wallFall*drift*roofOpening;
          float shadow = flierShadow(p);
          vec3 color = mix(fabricColor,fabricColor*vec3(.073,.135,.255),cold);
          color *= .68 + .32*corners;
          color += edgeLight*(.24 + .76*wood)*(1.-.78*shadow)*vec3(.018,.023,.031);
          // Moonlight scrapes across the upper fabric. The shapes passing
          // in front of it stay legible between the dark sconces.
          float sweep = smoothstep(17.,19.6,stormTime)*(1.-smoothstep(39.4,44.15,stormTime));
          float scud = .52+.48*cos(p.x*.92+p.z*.72-p.y*.72-stormTime*.38);
          color += sweep*wallFall*(.55+.45*scud)*(1.-.81*shadow)*vec3(.022,.038,.065);
          // A cold bounce low on the fabric gives the hanging dark cloak
          // some separation while the high cloud break closes.
          float brake = smoothstep(35.,39.5,stormTime)*(1.-smoothstep(57.,60.,stormTime));
          float band = exp(-.17*(p.y-4.58)*(p.y-4.58));
          color += vec3(.022,.052,.087)*band*brake*drift*(.64+.36*scud)*(1.-.43*shadow);
          vec3 lightDelta = silverPlace-p;
          float incidence = max(0.,dot(normalize(lightDelta + vec3(.0001,0.,0.)),wallNormal));
          float reflection = exp(-.39*dot(lightDelta,lightDelta))*silverStrength*incidence;
          color += reflection*vec3(.17,.30,.46);
          gl_FragColor = vec4(color,1.);
          #include <colorspace_fragment>
        }
      `
    });
    // The shell's private canvas texture moves with its new material.
    original.dispose();
  }
  return shell;
}

function makeSky(T, stage, uniforms) {
  const roll = seeded(50221);
  const cloudMap = new T.DataTexture(
    Uint8Array.from({length: 256 * 256}, () => Math.floor(roll()*256)),
    256, 256, T.RedFormat
  );
  cloudMap.wrapS = cloudMap.wrapT = T.RepeatWrapping;
  cloudMap.magFilter = cloudMap.minFilter = T.LinearFilter;
  cloudMap.needsUpdate = true;
  const sky = new T.Mesh(new T.SphereGeometry(85, 32, 20), new T.ShaderMaterial({
    uniforms: {...uniforms, cloudMap: {value: cloudMap}},
    side: T.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec3 viewRay;
      void main() {
        viewRay = position;
        vec4 projected = projectionMatrix * vec4(mat3(modelViewMatrix)*position,1.);
        gl_Position = projected.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D cloudMap;
      uniform mat4 roomFromWorld;
      uniform vec3 moonRay;
      uniform float stormTime, roofOpening;
      varying vec3 viewRay;

      float grain(vec2 p) {
        vec2 f = fract(p);
        return texture2D(cloudMap,(floor(p) + f*f*(3.-2.*f) + .5)/256.).r;
      }

      float clouds(vec2 p) {
        const mat2 turn = mat2(.88,.474,-.474,.88);
        float sum = .54 * grain(p);
        p = turn*p*2.04 + vec2(10.8,22.4);
        sum += .26 * grain(p);
        p = turn*p*2.12 + vec2(15.3,-20.6);
        sum += .12 * grain(p);
        p = turn*p*2.07 + vec2(-25.4,17.3);
        sum += .055 * grain(p);
        return sum + .025 * grain(p*2.11 + vec2(83.1,16.));
      }

      void main() {
        vec3 ray = normalize(viewRay);
        vec3 eye = (roomFromWorld * vec4(cameraPosition,1.)).xyz;
        if (ray.y <= .025 || eye.y >= 6.85) discard;
        vec2 aperture = eye.xz + ray.xz*(6.85-eye.y)/ray.y;
        vec2 margin = min(aperture - vec2(-.11,-.12),vec2(17.59,15.22)-aperture);
        if (min(margin.x,margin.y) < 0.) discard;

        float luminous = max(0.,dot(ray,moonRay));
        float angle = sqrt(max(0.,1. - luminous));
        float halo = exp(-36.*angle*angle);
        float aureole = exp(-132.*angle*angle);
        float orb = 1.-smoothstep(.007,.028,angle);
        vec2 p = ray.xz / (.38+ray.y);
        vec3 zenith = vec3(.009,.011,.014);
        vec3 sky = zenith + vec3(.009,.012,.017)*(1.-smoothstep(.28,.87,ray.y));
        sky += halo*vec3(.036,.047,.061) + aureole*vec3(.233,.289,.370);
        sky += orb*vec3(.55,.66,.81);

        vec2 upper = p*vec2(9.3,14.6) + vec2(68.7,15.1) - vec2(.030,-.015)*stormTime;
        float high = clouds(upper);
        float strata = smoothstep(.41,.70,high) * (1.-.65*aureole);
        vec3 veil = vec3(.021,.024,.030) + halo*vec3(.045,.056,.076);
        sky = mix(sky,veil,strata*.43);

        vec2 lower = mat2(.984,.175,-.175,.984)*(p*vec2(7.4,12.));
        lower += vec2(29.4,97.2) - vec2(.083,-.031)*stormTime;
        lower += .87*(vec2(grain(lower*.58+20.),grain(lower*.49+55.))-.5);
        float large = clouds(lower);
        float bankBias = .07*sin(lower.y*.76 + sin(lower.x*.56)*1.31);
        float opening = .15*aureole + .055*halo + .10*smoothstep(.76,1.,roofOpening)*aureole;
        float density = large + bankBias - opening;
        float mask = smoothstep(.382,.546,density);
        float roll = smoothstep(-.17,.18,large - clouds(lower + vec2(-.32,.44)));
        float forward = halo*(.22+.78*aureole);
        float silverLining = mask*(1.-smoothstep(.44,.57,density))*(.42+.58*roll);
        vec3 belly = vec3(.006,.008,.011) + vec3(.017,.020,.027)*(.19+.81*roll);
        vec3 ledge = vec3(.025,.031,.040) + vec3(.155,.190,.243)*forward;
        vec3 denseCloud = mix(belly,ledge,clamp(.43*roll + .38*(1.-mask),0.,1.));
        sky = mix(sky,denseCloud,mask*.977);
        sky += silverLining*vec3(.145,.183,.233)*(.05+.95*forward);

        // A faster, lower band of torn cloud softens the disc as it passes.
        vec2 fast = p*vec2(13.5,21.6) + vec2(5.6,53.7) - vec2(.127,.04)*stormTime;
        float vapor = smoothstep(.51,.73,clouds(fast))*(.84-.47*aureole);
        sky = mix(sky,vec3(.016,.019,.024) + halo*vec3(.028,.036,.049),vapor*.73);
        sky *= .83 + .17*smoothstep(0.,.48,min(margin.x,margin.y));
        // Light leaks through a narrow opening in the high bank. Leave the
        // moving low shelf in shadow so the cloth reads across the break.
        float leak = smoothstep(.49,.74,high+.19*halo);
        float gap = aureole*(1.-.79*vapor) + .083*halo*leak;
        sky *= mix(vec3(.32,.39,.47),vec3(.78,.87,1.),min(1.,gap));
        sky += vec3(.026,.035,.047)*gap*(1.-.77*mask);
        // A broad second patch of moonlight grazes the upper cloud deck.
        // It breaks up behind the diving group as the lower bank passes.
        float crosslight = exp(-9.*angle*angle)*(.42+.58*roll);
        float clearing = smoothstep(12.5,16.8,stormTime)*(1.-smoothstep(18.,22.,stormTime));
        sky += vec3(.019,.031,.047)*crosslight*(.39+clearing)*(1.-.72*vapor);
        // The wind tears two windows across the side and back of the bank.
        // Keep the light fixed in the sky while each silhouette crosses it.
        vec3 rift = normalize(vec3(-.65,.5,.79));
        float sidelight = smoothstep(17.5,20.,stormTime)*(1.-smoothstep(24.9,27.,stormTime));
        float backlight = smoothstep(27.8,30.8,stormTime)*(1.-smoothstep(35.6,39.3,stormTime));
        float north = exp(-12.*max(0.,1.-dot(ray,rift)));
        float rear = exp(-25.*(ray.y-.54)*(ray.y-.54))*smoothstep(.52,.94,ray.z);
        float lining = (.32+.46*roll+.42*silverLining)*(.8+.5*leak)*(1.-.66*vapor);
        sky += vec3(.080,.112,.155)*lining*(north*sidelight+rear*backlight);
        float rimTime=smoothstep(37.,42.,stormTime)*(1.-smoothstep(53.,59.9,stormTime));
        sky += vec3(.023,.045,.075)*lining*rimTime*(.59+.41*roll);
        sky *= .84 + .16*roofOpening;
        float grainNoise = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        sky += (grainNoise-.5)*.0018;
        gl_FragColor = vec4(max(sky,vec3(0.)),1. + orb*.17*(1.-mask));
        #include <colorspace_fragment>
      }
    `
  }));
  sky.name = 'Moon, upper scud and moving storm banks';
  sky.renderOrder = -300;
  sky.frustumCulled = false;
  stage.add(sky);

  const roof = new T.Mesh(new T.PlaneGeometry(17.73,15.37), new T.ShaderMaterial({
    uniforms,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 roofUV;
      void main() {
        roofUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader: /* glsl */ `
        uniform float roofOpening, stormTime, cutawayPresence;
      varying vec2 roofUV;
      void main() {
        vec2 cell = abs(fract(roofUV * vec2(4.,3.))-.5);
        float border = max(cell.x,cell.y);
        float bead = smoothstep(.30,.345,border)*(1.-smoothstep(.374,.396,border));
        float rail = smoothstep(.39,.421,border);
        float top = .5 + .5*cos(12.*roofUV.x + .45*cos(22.*roofUV.y));
        vec3 rgb = mix(vec3(.026,.018,.018),vec3(.042,.028,.023),rail);
        rgb += bead*vec3(.017,.009,.004) + top*vec3(.004,.003,.002);
        float cold = smoothstep(5.2,8.7,stormTime)*(1.-smoothstep(101.4,105.,stormTime));
        rgb = mix(rgb,rgb*vec3(.095,.115,.18),cold);
        float dissolves = smoothstep(0.,1.,roofOpening);
        float folds = .29*sin(7.*roofUV.x - 2.5*roofUV.y + .45*cos(14.*roofUV.y))
          + .13*sin(18.*roofUV.x + 8.*roofUV.y) + .12*cos(6.1*roofUV.y);
        float hatch = .22 + .56*smoothstep(.12,.67,distance(roofUV,vec2(.49,.48))) + .42*folds;
        float pixel = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if (pixel >= cutawayPresence) discard;
        if (dissolves + .075*(pixel-.5) > hatch) discard;
        gl_FragColor = vec4(rgb,1.);
        #include <colorspace_fragment>
      }
    `
  }));
  roof.name = 'Coffered ceiling fading into the storm';
  roof.position.set(8.74,ceiling,7.55);
  roof.rotation.x = Math.PI / 2;
  stage.add(roof);
  return {sky, roof};
}

function makeProjector(T, stage, uniforms) {
  const beam = new T.Mesh(new T.PlaneGeometry(1,1,14,24), new T.ShaderMaterial({
    uniforms,
    blending: T.AdditiveBlending, transparent: true, depthWrite: false,
    side: T.DoubleSide, toneMapped: false,
    vertexShader: /* glsl */ `
      uniform mat4 roomFromWorld;
      varying vec2 beamUV;
      varying vec3 beamPoint;
      void main() {
        const vec3 lamp = vec3(9.4,5.94,14.82), screen = vec3(9.4,3.83,.09);
        vec3 eye = (roomFromWorld*vec4(cameraPosition,1.)).xyz;
        float progress = uv.y;
        vec3 center = mix(lamp,screen,progress);
        vec3 across = normalize(cross(lamp-screen,eye-center) + vec3(.0001,0.,0.));
        beamPoint = center + across * (uv.x-.5)*mix(.08,7.85,progress);
        beamUV = uv;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(beamPoint,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float stormTime, projectorPower;
      uniform vec4 shadows[3];
      varying vec2 beamUV;
      varying vec3 beamPoint;
      void main() {
        float width = abs(beamUV.x*2.-1.);
        float edge = 1.-smoothstep(.08,1.,width);
        float shade = 0.;
        for (int i = 0; i < 3; i++) {
          vec4 flier = shadows[i];
          vec3 delta = (beamPoint-flier.xyz)*vec3(.65,.85,.65);
          shade = max(shade,flier.w*(1.-smoothstep(.20,1.44,length(delta))));
        }
        float mist = .60 + .26*sin(beamUV.y*10.4 - stormTime*.83 + sin(beamUV.x*10.))
          + .14*sin(beamUV.y*84. - stormTime*1.3 + beamUV.x*12.);
        float envelope = smoothstep(0.,.056,beamUV.y)*(1.-smoothstep(.84,1.,beamUV.y));
        vec3 warm = vec3(.73,.80,.90), cold = vec3(.56,.72,1.);
        float hue = smoothstep(5.2,9.,stormTime)*(1.-smoothstep(99.5,104.7,stormTime));
        gl_FragColor = vec4(mix(warm,cold,hue),projectorPower*.111*envelope*mist*edge*edge*(1.-.9*shade));
        #include <colorspace_fragment>
      }
    `
  }));
  beam.name = 'Projector catching suspended cold air';
  beam.frustumCulled = false;
  beam.renderOrder = 3;
  stage.add(beam);
  return beam;
}

function makeFrostAir(T, stage, uniforms) {
  const random = seeded(246014);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(
    Float32Array.from({length: 96*3},random),3
  ));
  const motes = new T.Points(geometry,new T.ShaderMaterial({
    uniforms,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
    vertexShader: /* glsl */ `
      uniform float stormTime, frostAir;
      uniform vec3 victimPlace, soulPlace;
      varying float density;
      void main() {
        float flow = fract(position.y + stormTime*(.082+.09*position.z));
        float angle = position.x*6.283185 + sin(stormTime*.4+3.*position.z)*.3;
        float range = mix(.19,1.66,position.z)*(1.-.8*flow);
        vec3 p = mix(victimPlace - vec3(0.,.24,0.),soulPlace,flow*.86);
        p += vec3(cos(angle)*range,.11*sin(angle) + position.z*.35,sin(angle)*range);
        vec4 view = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*view;
        gl_PointSize = clamp(7.2*(.45+position.z)/max(.5,-view.z),1.05,4.2);
        density = frostAir*(.2+.8*position.z)*sin(3.14159*flow);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float density;
      void main() {
        vec2 p = gl_PointCoord*2.-1.;
        float speck = 1.-smoothstep(.012,.87,dot(p,p));
        gl_FragColor = vec4(.50,.73,1.,density*speck*.27);
        #include <colorspace_fragment>
      }
    `
  }));
  motes.name = 'Cold condensation around the breath stream';
  motes.frustumCulled = false;
  motes.renderOrder = 7;
  stage.add(motes);
  return motes;
}

export function createEffects({T, stage, root, world, signal}) {
  const uniforms = {
    roomFromWorld: {value: new T.Matrix4()},
    stormTime: {value: 0},
    roofOpening: {value: 0},
    cutawayPresence: {value: 1},
    moonRay: {value: new T.Vector3(...moonDirection).normalize()},
    victimPlace: {value: new T.Vector3()},
    frostAir: {value: 0},
    silverPlace: {value: new T.Vector3()},
    silverStrength: {value: 0},
    soulPlace: {value: new T.Vector3()},
    projectorPower: {value: 0},
    shadows: {value: Array.from({length: 3}, () => new T.Vector4(0,0,0,0))},
    train: {value: Array.from({length: 3}, () => new T.Vector4(0,0,0,0))}
  };
  const sky = makeSky(T,stage,uniforms);
  const projector = makeProjector(T,stage,uniforms);
  const condensation = makeFrostAir(T,stage,uniforms);
  const frost = createFrost(T,stage,root,uniforms,signal);
  const dimmer = world.uniforms.down;
  let houseLevel, lastDim, shell;
  const trim=[];
  const moon = new T.DirectionalLight(0xb5c2d5,0);
  const silver = new T.PointLight(0xc0e3ff,0,4.8,2);
  moon.position.copy(uniforms.moonRay.value).multiplyScalar(9);
  moon.name = 'Moonlight · stage key';
  silver.name = 'Moving reflected silver light';
  stage.add(moon,silver);

  function begin(ctx) {
    signal.throwIfAborted();
    root.updateWorldMatrix(true,false);
    uniforms.roomFromWorld.value.copy(root.matrixWorld).invert();
    houseLevel = dimmer.value;
    lastDim = undefined;
    frost.begin(ctx);
  }

  function frame(t,ctx,s) {
    const smooth = T.MathUtils.smoothstep;
    const cold = smooth(t,4.85,8.7)*(1.-smooth(t,100.1,105.2));
    if (dimmer.value !== lastDim) houseLevel = dimmer.value;
    lastDim = Math.max(houseLevel,cold);
    dimmer.value = lastDim;
    const open = smooth(t,9.0,14.1)*(1.-smooth(t,91.7,97.2));
    const moonPower = open*(.83+.17*Math.sin(t*.51+.75*Math.sin(t*.18)));
    const silverPower = ctx.silverPower || 0;
    const breath = smooth(t,43,48.8)*(1.-smooth(t,87,94));
    const presence=smooth(ctx.approach ?? 1,.54,.87);
    uniforms.cutawayPresence.value=presence;
    shell.visible=presence>0;
    for(const material of trim)material.opacity=presence;
    uniforms.stormTime.value = t;
    uniforms.roofOpening.value = open;
    uniforms.frostAir.value = breath;
    uniforms.soulPlace.value.copy(ctx.soul ?? ctx.victim);
    uniforms.victimPlace.value.copy(ctx.victim);
    uniforms.silverPlace.value.copy(ctx.silver ?? ctx.wand);
    uniforms.silverStrength.value = silverPower;
    // Dim the beam when the lens passes under the booth. That angle looks
    // along the shaft of light and would veil the moonlit descent.
    const underBeam = smooth(t,10.25,13.5)*(1.-smooth(t,18.6,22.4));
    const projectorIn=smooth(t,3.8,4.25)*(1.-smooth(t,104.95,105.4));
    uniforms.projectorPower.value = projectorIn*(.56+.27*cold)*(1.-.93*underBeam)
      * (1.-.66*smooth(t,44,55)*(1.-smooth(t,88,99)));
    sky.sky.visible = open > .001;
    sky.roof.visible = presence>0 && open < .999;
    projector.visible = projectorIn>0;
    condensation.visible = breath > .001;
    frost.frame(t,ctx);
    const opening = smooth(t,13,18)*(1-smooth(t,37.5,44));
    moon.intensity = moonPower*(.49+.14*opening);
    silver.position.copy(uniforms.silverPlace.value);
    silver.intensity = 3.2*silverPower;

    for (let i = 0; i < uniforms.shadows.value.length; i++) {
      const flier = ctx.fliers?.[i];
      const shadow = uniforms.shadows.value[i];
      if (flier?.visible && flier.pos.y < 13) {
        shadow.set(flier.pos.x,flier.pos.y,flier.pos.z,open*.91*(1.-smooth(flier.pos.y,7,13)));
        const tail = -(.76+1.68*smooth(flier.speed,.1,2.45));
        uniforms.train.value[i].set(tail*flier.dir.x,tail*flier.dir.y,tail*flier.dir.z,flier.attack);
      } else shadow.w = 0;
    }

    // Audience cards are drawn after the room pass. Light them in room space.
    for (const card of s?.sprites ?? []) {
      if (!card.anchor) continue;
      const [x,z,height] = card.anchor;
      const y = height/Math.sqrt(5400) + .33;
      const localCold = smooth(t,4.85,5.75 + (1.-smooth(z,.5,14.6))*3.05)
        * (1.-smooth(t,100.15+3.8*smooth(z,.5,14.6),101.4+3.8*smooth(z,.5,14.6)));
      let shade = 0;
      for (const p of uniforms.shadows.value) {
        const h = Math.max(0,p.y-y);
        const dx = x-p.x-h*.265, dz = z-p.z+h*.506;
        const u = (.84*dx-.54*dz)/(.83+.36*h);
        const v = (.54*dx+.84*dz)/(.51+.36*h);
        const footprint = Math.hypot(u,v)+.13*Math.sin(3.7*v+2*u);
        shade = Math.max(shade,p.w*(1.-smooth(footprint,.32,1.35)));
      }
      const p = uniforms.silverPlace.value;
      const spill = Math.exp(-.59*((x-p.x)**2+(y-p.y)**2+(z-p.z)**2))*silverPower;
      const principal = card.actorKey===ctx.cast[0].key || card.actorKey===ctx.cast[1].key;
      const level = principal ? .76 : card.face ? .33 : .21;
      card.bright = (card.bright ?? 1)*Math.max(.08,1.-(1.-level)*localCold-.13*shade+.055*moonPower+.68*spill);
    }
  }

  return {
    async prepare() {
      shell = await fillCutaway(T,stage,signal,uniforms);
      signal.throwIfAborted();
      for(const {material} of shell.children)if(material?.isMeshBasicMaterial){
        material.alphaHash=true;
        trim.push(material);
      }
      await frost.prepare(shell);
    },
    begin, frame,
    close() {
      if (lastDim !== undefined && dimmer.value === lastDim) dimmer.value = houseLevel;
      lastDim = undefined;
    }
  };
}
