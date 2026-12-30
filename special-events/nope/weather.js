import {createNeutralShell} from '../../shared/auditorium-neutral-shell.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {NOPE_CLOUD_DIRECTION} from './predator.js';

const ROOM_OPENS = 1.12;
const ROOM_CLOSES = 96.6;
const TAU = Math.PI * 2;

function randomGenerator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function createSky(T) {
  const random = randomGenerator(81723);
  const samples = Uint8Array.from({length: 256 ** 2}, () => random() * 256);
  const noise = new T.DataTexture(samples, 256, 256, T.RedFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.magFilter = noise.minFilter = T.LinearFilter;
  noise.needsUpdate = true;
  const time = {value: 0};
  const sky = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({
    uniforms: {cloudNoise: {value: noise}, time},
    side: T.BackSide,
    depthWrite: false,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec3 skyRay;
      void main() {
        skyRay = position;
        vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.);
        gl_Position = p.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D cloudNoise;
      uniform float time;
      varying vec3 skyRay;

      float noise(vec2 p) {
        vec2 cell = floor(p), f = fract(p);
        return texture2D(cloudNoise, (cell + f*f*(3.-2.*f) + .5) / 256.).r;
      }

      float billows(vec2 p) {
        mat2 turn = mat2(.84, -.54, .54, .84);
        float a = .56 * noise(p);
        p = turn * p * 2.06 + vec2(13.6, 27.1);
        a += .26 * noise(p);
        p = turn * p * 2.12 + vec2(37.1, -19.8);
        a += .12 * noise(p);
        return a + .06 * noise(p * 2.1 + vec2(12.4, 31.7));
      }

      void main() {
        vec3 d = normalize(skyRay);
        const vec3 sun = vec3(-.53, .376, .76);
        const vec3 still = vec3(${NOPE_CLOUD_DIRECTION.join(', ')});
        const vec3 across = vec3(.929, 0., -.371);
        const vec3 upslope = vec3(-.298, .596, -.746);
        vec2 stillUV = vec2(dot(d, across), dot(d, upslope)) * vec2(4.3, 7.4);
        float stillDistance = length(stillUV);
        float bankBearing = dot(d, still);
        #ifdef NOPE_CLOUD_MIST
          if (bankBearing < .63 || stillDistance > 3.2) discard;
        #endif
        float sunAngle = max(0., dot(d, sun));
        float height = max(0., d.y);
        float haze = (1. - smoothstep(.04, .65, height));
        float glow = .52 * pow(sunAngle, 4.) + .45 * pow(sunAngle, 19.);
        vec3 sky = mix(vec3(.145, .207, .267), vec3(.57, .386, .205), haze);
        sky += glow * vec3(.64, .37, .13);

        // Both drifting layers share a horizon but travel at different speeds
        // and bearings. Rounded low-frequency lobes carry the softer detail.
        vec2 plane = d.xz / (.42 + height);
        vec2 high = plane * vec2(7., 12.) + vec2(35., 19.) - time * vec2(.035, -.021);
        float veilNoise = billows(high);
        float veil = smoothstep(.34, .7, veilNoise) * smoothstep(.02, .35, height);
        vec3 veilColor = mix(vec3(.285, .298, .325), vec3(.76, .49, .25), .2 + .8 * glow);
        sky = mix(sky, veilColor, .53 * veil);

        float clearing = (1. - smoothstep(.75, 1.75, stillDistance)) * smoothstep(.55, .87, bankBearing);

        vec2 low = mat2(.91, -.41, .41, .91) * plane * vec2(4.7, 7.6)
          + vec2(9.4, 58.1) - time * vec2(.089, -.026);
        vec2 cloudWarp = vec2(noise(low * .43 + 32.), noise(low * .48 + 15.8)) - .5;
        vec2 cloudP = low + 1.26 * cloudWarp;
        float bank = billows(cloudP);
        float depth = smoothstep(.435, .7, bank);
        float bankMask = smoothstep(.385, .59, bank) * smoothstep(.015, .18, height)
          * (1. - .89 * clearing);
        float edge = smoothstep(-.115, .18, bank - billows(cloudP + vec2(-.42, .26)));
        vec3 belly = mix(vec3(.047, .053, .078), vec3(.12, .09, .087), glow);
        vec3 crest = mix(vec3(.39, .39, .404), vec3(.78, .47, .235), .23 + .77 * glow);
        vec3 bankColor = mix(belly, crest, clamp(.7 - depth * .55 + edge * .35, 0., 1.));
        sky = mix(sky, bankColor, .95 * bankMask);

        // One still bank has its own coordinate system. No clock influences
        // its interior, even when wisps slide across the rest of the opening.
        vec2 stillP = stillUV * 2.25 + vec2(75.3, 23.1);
        float stillGrain = billows(stillP);
        float form = 1. - stillDistance + .76 * (stillGrain - .4);
        float scallop = smoothstep(-.15, .29, form) * smoothstep(.55, .87, bankBearing);
        float cap = smoothstep(-.32, .72, stillUV.y + (stillGrain - .5) * 1.6);
        float fringe = (1. - smoothstep(.07, .54, form)) * (.46 + .54 * cap);
        vec3 stillColor = mix(vec3(.085, .088, .118), vec3(.39, .29, .211),
          .35 * cap + .65 * fringe);
        sky = mix(sky, stillColor, .94 * scallop);
        sky += .004 * (noise(d.xz * 290. + 84.1) - .5);
        float opacity = 1.;
        #ifdef NOPE_CLOUD_MIST
          // Near layers part and roll off the disc. The bank underneath
          // remains in the same direction before and after the encounter.
          bool returning = time > 81.;
          float age = time - (returning ? 85.35 : 21.4);
          vec2 peel = stillUV - clamp(age, -.7, 3.3) * vec2(-.37, -.20);
          vec2 shear = vec2(noise(peel * 1.9 + age * .74 + 32.4),
            noise(peel * 1.77 - age * .8 + 18.4)) - .5;
          float mist = billows(3.35 * peel + 1.8 * shear + vec2(36.2, 77.7));
          float curl = billows(2.4 * peel + 2.5 * shear - age * vec2(.77, .34) + 16.2);
          float raggedEdge = 1.8 * (mist - .46) + .57 * (curl - .44) + .18 * stillUV.x;
          float bankFront = smoothstep(-.42, -.06, form);
          float passingThrough = returning
            ? smoothstep(-.70, 1.22, age + raggedEdge)
            : 1. - smoothstep(.10, 2.65, age + raggedEdge);
          float plumeLifetime = returning
            ? smoothstep(-1.22, -.14, age) * (1. - smoothstep(.67, 1.89, age))
            : smoothstep(-.05, .73, age) * (1. - smoothstep(1.54, 3.38, age));
          float shreds = (1. - smoothstep(.45, 1.61, length(peel + .6 * shear)))
            * smoothstep(.45, .67, curl) * smoothstep(.34, .64, mist) * plumeLifetime;
          float silver = smoothstep(.12, .27, curl - mist) * shreds;
          sky += vec3(.29, .177, .098) * shreds + vec3(.29, .19, .11) * silver;
          opacity = max(bankFront * passingThrough, shreds * .62);
          if (opacity < .006) discard;
        #endif
        gl_FragColor = vec4(sky, opacity);
        #include <colorspace_fragment>
      }
    `
  }));
  sky.name = 'Late afternoon · drifting cloud banks';
  sky.frustumCulled = false;
  sky.renderOrder = 50;
  // Reproject only the bank and its condensate in front of the disc.
  const fog = new T.Mesh(sky.geometry, new T.ShaderMaterial({
    defines:{NOPE_CLOUD_MIST:1},uniforms:sky.material.uniforms,side:T.BackSide,depthTest:false,depthWrite:false,
    transparent:true,toneMapped:false,vertexShader:sky.material.vertexShader,
    fragmentShader:sky.material.fragmentShader
  }));
  fog.frustumCulled=false;fog.renderOrder=500;
  sky.add(fog);
  return {sky, time, fog};
}

const roomVertex = /* glsl */ `
  uniform mat4 weatherWorldToRoom;
  varying vec3 weatherPoint;
`;

const roomFragment = /* glsl */ `
  uniform vec3 weatherShadowCenter;
  uniform vec2 weatherShadowScale;
  uniform float weatherDark, weatherShadow;
  varying vec3 weatherPoint;
  vec3 weatherLight(vec3 color) {
    vec2 offset = weatherPoint.xz - weatherShadowCenter.xz - weatherPoint.y * vec2(-.21, .14);
    vec2 rotated = vec2(.92 * offset.x + .39 * offset.y, -.39 * offset.x + .92 * offset.y);
    vec2 footprint = rotated * weatherShadowScale;
    footprint.y += .13 * sin(footprint.x * 5.);
    float shade = weatherShadow * (1. - smoothstep(.25, 1.26, length(footprint)));
    float spill = smoothstep(.5, 6.9, weatherPoint.y) * (1. - .42 * smoothstep(2.5, 13., weatherPoint.x));
    float rim = smoothstep(6.64, 6.86, weatherPoint.y) * weatherDark;
    vec3 fill = vec3(.41, .33, .34) + spill * vec3(.44, .28, .15);
    color *= mix(vec3(1.), fill, weatherDark);
    color += sqrt(max(color, vec3(0.))) * vec3(.115, .076, .046) * spill * weatherDark;
    color += rim * vec3(.048, .031, .019);
    return color * (1. - .74 * shade);
  }
`;

function toneWalls(shell, uniforms) {
  for (const wall of shell.children) {
    const material = wall.material;
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = roomVertex + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nweatherPoint = (weatherWorldToRoom * modelMatrix * vec4(position, 1.)).xyz;'
      );
      shader.fragmentShader = roomFragment + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight = weatherLight(outgoingLight);\n#include <opaque_fragment>'
      );
    };
    material.customProgramCacheKey = () => 'nope-wall-sky';
  }
}

function shadeBakedRoom(T, root, uniforms) {
  const variants = new Map();
  const meshes = [];
  const project = 'gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);';
  const output = 'gl_FragColor=vec4(rgb,alpha);';

  function variant(source) {
    if (!source?.isShaderMaterial || !source.vertexShader.includes(project) ||
        !source.fragmentShader.includes(output)) return source;
    if (variants.has(source)) return variants.get(source);
    const material = source.clone();
    // The auditorium retains ownership of its bake textures and live uniforms.
    material.uniforms = {...source.uniforms, ...uniforms};
    material.onBeforeCompile = source.onBeforeCompile;
    material.customProgramCacheKey = source.customProgramCacheKey;
    material.vertexShader = roomVertex + source.vertexShader.replace(project,
      'weatherPoint = (weatherWorldToRoom * modelMatrix * vec4(point, 1.)).xyz;\n' + project
    );
    material.fragmentShader = roomFragment + source.fragmentShader.replace(output,
      'rgb = weatherLight(rgb);\n' + output
    );
    variants.set(source, material);
    return material;
  }

  for (const name of ['Static', 'Seats']) {
    root.getObjectByName(name)?.traverse(object => {
      if (!object.isMesh) return;
      const original = object.material;
      const sources = [original].flat();
      const shaded = sources.map(variant);
      if (shaded.some((material, i) => material !== sources[i])) {
        meshes.push({object, original, shaded: Array.isArray(original) ? shaded : shaded[0]});
      }
    });
  }

  return {
    warm(compileEvent) {
      const copies = new T.Group();
      for (const {object, shaded} of meshes) {
        const copy = new T.Mesh(object.geometry, shaded);
        copies.add(copy);
      }
      return compileEvent(copies);
    },
    show() {
      for (const {object, original, shaded} of meshes) {
        if (object.material === original) object.material = shaded;
      }
    },
    close() {
      for (const {object, original, shaded} of meshes) {
        if (object.material === shaded) object.material = original;
      }
    },
    dispose() {
      for (const material of variants.values()) material.dispose();
      variants.clear();
      meshes.length = 0;
    }
  };
}

function ticketGeometry(T) {
  const bands = [
    [-.128,-.056,.044,.007], [-.107,-.07,.069,0], [-.079,-.07,.069,.003],
    [-.061,-.07,.069,-.008], [-.037,-.07,.069,-.015], [.057,-.069,.069,-.012],
    [.093,-.069,.069,.007], [.118,-.048,.058,.018], [.131,-.017,.057,.013]
  ];
  const inks = [0xa78963,0xc7a572,0xa8784d,0x604432,0xdbba8d,0xcda977,0xa9825e,0xe8c492];
  const positions = [];
  const colors = [];
  const color = new T.Color();
  for (let i = 0; i < inks.length; i++) {
    color.setHex(inks[i]);
    for (const [band, side] of [[i,1],[i+1,1],[i+1,2],[i,1],[i+1,2],[i,2]]) {
      const [x, bottom, top, z] = bands[band];
      positions.push(x, side === 1 ? bottom : top, z);
      color.toArray(colors, colors.length);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return geometry;
}

function popcornGeometry(T) {
  const geometry = new T.IcosahedronGeometry(.062, 2);
  const points = geometry.attributes.position;
  const colors = [];
  const color = new T.Color();
  const ivory = new T.Color(0xf2deb2);
  const toasted = new T.Color(0x967349);
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i) / .062;
    const y = points.getY(i) / .062;
    const z = points.getZ(i) / .062;
    const wrinkle = Math.sin(x * 5.1 + y * 3.8) * Math.cos(z * 4.2 - y * 2.7);
    const lobe = 1 + .29 * wrinkle + .11 * Math.sin(8. * z - 4. * x);
    points.setXYZ(i, x * .062 * lobe, y * .055 * lobe, z * .064 * lobe);
    color.copy(ivory).lerp(toasted, T.MathUtils.clamp(.22 - .2 * y - .38 * wrinkle, 0, 1));
    color.toArray(colors, colors.length);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return geometry;
}

function cupGeometry(T) {
  const profile = [[0,-.107],[.063,-.107],[.074,-.058],[.087,.022],
    [.099,.104],[.104,.108],[.104,.117],[.098,.121],[.093,.112],[.069,-.092],[0,-.092]];
  const geometry = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 12);
  const points = geometry.attributes.position;
  const colors = [];
  const color = new T.Color();
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    const x = points.getX(i);
    const z = points.getZ(i);
    const band = y > .106 || y < -.073 || (y > .02 && Math.cos(Math.atan2(z, x) * 6) > .1);
    color.setHex(band ? 0xc8ac8b : 0x654840).multiplyScalar(.8 + .2 * Math.cos(2.1 + Math.atan2(z, x)));
    color.toArray(colors, colors.length);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return geometry;
}

function createDebris(T, group, time) {
  const random = randomGenerator(451986);
  const smooth = T.MathUtils.smoothstep;
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    color: 0xcdbca8,
    side: T.DoubleSide
  });
  const batches = [
    [ticketGeometry(T), 11, 12],
    [popcornGeometry(T), 19, 24],
    [cupGeometry(T), 3, 2]
  ].map(([geometry, gustCount, vortexCount]) => {
    const mesh = new T.InstancedMesh(geometry, material, gustCount + vortexCount);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.name = 'Wind carried cinema debris';
    group.add(mesh);
    const items = Array.from({length: gustCount + vortexCount}, (_, i) => {
      const drawn = i >= gustCount;
      return {
        drawn,
        start: drawn ? 43.6 + random() * 5.7 : 25.7 + random() * 17.75,
        duration: drawn ? 3.15 + random() * 1.25 : 2.6 + random() * 2.4,
        radius: 1.2 + random() * (drawn ? 2.8 : 4.1),
        angle: random() * TAU,
        scale: .47 + random() * .82,
        seed: random(),
        spin: (random() - .5) * 7.
      };
    });
    return {mesh, items};
  });
  const dustGeometry = new T.BufferGeometry();
  dustGeometry.setAttribute('position', new T.Float32BufferAttribute(
    Float32Array.from({length: 72 * 3}, () => random()), 3
  ));
  const dustUniforms = {
    time, air: {value: 0}, pull: {value: 0}, top: {value: new T.Vector3()}
  };
  const dust = new T.Points(dustGeometry, new T.ShaderMaterial({
    uniforms: dustUniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: /* glsl */ `
      uniform float time, air, pull;
      uniform vec3 top;
      varying float alpha;
      void main() {
        float phase = fract(position.x + time * (.27 + .29 * position.z));
        float angle = position.y * 6.283185 + phase * (2.2 + position.z * 8.2);
        float radius = (.3 + 3.5 * position.z) * pow(1. - phase, 1.15);
        vec3 drawn = vec3(cos(angle) * radius, .39, sin(angle) * radius) + top * pow(phase, 1.6);
        vec3 passing = vec3((phase - .5) * 15., .22 + 2.9 * position.z, (position.y - .5) * 11.);
        passing.y += .48 * sin(angle);
        passing.z += 2.5 * phase;
        vec4 view = modelViewMatrix * vec4(mix(passing, drawn, pull), 1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(16. * (.65 + position.z) / max(1., -view.z), 1.25, 4.4);
        alpha = air * smoothstep(.08, .31, phase) * (1. - smoothstep(.72, .98, phase));
      }
    `,
    fragmentShader: /* glsl */ `
      varying float alpha;
      void main() {
        vec2 p = (gl_PointCoord * 2. - 1.) * vec2(.58, 1.);
        float feather = 1. - smoothstep(.01, .66, dot(p,p));
        gl_FragColor = vec4(.68, .51, .32, alpha * feather * .31);
        #include <colorspace_fragment>
      }
    `
  }));
  dust.name = 'Sparse ochre dust';
  dust.frustumCulled = false;
  group.add(dust);
  const transform = new T.Object3D();

  return (t, mouth, seat, wind, lift) => {
    if (!mouth || !seat || wind <= .005) {
      group.visible = false;
      return;
    }
    group.visible = true;
    group.position.copy(seat);
    dustUniforms.air.value = wind;
    dustUniforms.pull.value = smooth(t, 43.9, 46.25) * (1 - smooth(t, 50.7, 53.1));
    dustUniforms.top.value.subVectors(mouth, seat);
    const top = dustUniforms.top.value;
    for (const {mesh, items} of batches) {
      let count = 0;
      for (const item of items) {
        const p = (t - item.start) / item.duration;
        if (p <= 0 || p >= 1) continue;
        const flutter = .16 * Math.sin(p * 28. + item.angle) * Math.sin(Math.PI * p);
        if (item.drawn) {
          const u = p ** (1.45 - .18 * lift);
          const radius = item.radius * (1 - p) ** 1.38;
          const angle = item.angle + p * (6.9 + 6.2 * item.seed) + flutter;
          transform.position.set(
            u * top.x + radius * Math.cos(angle),
            .28 * (1 - u) + u * top.y + flutter,
            u * top.z + radius * Math.sin(angle)
          );
        } else {
          const arch = Math.sin(Math.PI * p) * (.85 + .96 * item.seed) * wind;
          transform.position.set(
            item.radius * Math.cos(item.angle) + p * (3.2 + .7 * item.seed),
            .25 + arch + flutter,
            item.radius * Math.sin(item.angle) + p * 1.6
          );
        }
        transform.rotation.set(1.4 + (t - item.start) * item.spin,
          item.angle + p * 4.2, item.seed * 6. + p * item.spin);
        transform.scale.setScalar(item.scale * Math.sqrt(wind)
          * smooth(p, 0, .12) * (1 - smooth(p, .83, 1)));
        transform.updateMatrix();
        mesh.setMatrixAt(count++, transform.matrix);
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

export async function createWeather(T, root, stage, signal) {
  const weather = new T.Group();
  weather.name = 'Roof opening, cloud cover and wind';
  const shell = await createNeutralShell(T, signal);
  weather.add(shell);
  const ceiling = shell.getObjectByName('Auditorium coffered ceiling');
  let bakedRoom;
  try {
    signal?.throwIfAborted();
    if (ceiling) disposeOwned(ceiling);
    const {sky, time, fog} = createSky(T);
    const uniforms = {
      weatherWorldToRoom: {value: new T.Matrix4()},
      weatherShadowCenter: {value: new T.Vector3()},
      weatherShadowScale: {value: new T.Vector2(.151, .27)},
      weatherDark: {value: 0},
      weatherShadow: {value: 0}
    };
    toneWalls(shell, uniforms);
    bakedRoom = shadeBakedRoom(T, root, uniforms);
    const debris = new T.Group();
    weather.add(sky, debris);
    const animateDebris = createDebris(T, debris, time);
    shell.visible = true;
    weather.visible = false;
    stage.add(weather);
    const smooth = T.MathUtils.smoothstep;
    let disposed = false;

    function warm(compileEvent) {
      weather.visible = true;
      debris.visible = true;
      try {
        return Promise.all([compileEvent(weather), bakedRoom.warm(compileEvent)]);
      } finally {
        weather.visible = false;
      }
    }

    function close() {
      weather.visible = false;
      bakedRoom.close();
      uniforms.weatherShadow.value = 0;
    }

    function frame(t, mouth, seat, dark, wind, lift) {
      if (disposed) return;
      const visible = t >= ROOM_OPENS && t < ROOM_CLOSES;
      if (!visible) {
        if (weather.visible) close();
        return;
      }
      if (!weather.visible) bakedRoom.show();
      weather.visible = true;
      time.value = t;
      fog.visible = t < 1.28 || (t >= 21 && t < 25.2) || (t >= 83.85 && t < 88.15);
      uniforms.weatherDark.value = dark;
      uniforms.weatherWorldToRoom.value.copy(root.matrixWorld).invert();
      const passage = smooth(t, 22.55, 25.85);
      const lock = smooth(t, 25.7, 29.12);
      const leave = smooth(t, 81.9, 86.2);
      const spread = smooth(t, 29, 39) * (1 - smooth(t, 78, 82));
      uniforms.weatherShadowScale.value.set(.171 - .05 * spread, .263 - .067 * spread);
      const shadow = uniforms.weatherShadowCenter.value;
      if (mouth) {
        const {lerp} = T.MathUtils;
        // The bank first crosses the spectators and only then settles onto
        // the seat. Draw the same projected oval on the room and its cards.
        shadow.set(
          lerp(lerp(2.1, 16.5, passage), mouth.x + .24 * (1 - leave), lock) + 12 * leave,
          0,
          lerp(lerp(-2, 11.5, passage), mouth.z - .54 * (1 - leave), lock) + 9 * leave
        );
      }
      uniforms.weatherShadow.value = mouth
        ? smooth(t, 22.25, 23.32) * (1 - smooth(t, 83.15, 86.15)) * (1 - .27 * lock) : 0;
      animateDebris(t, mouth, seat, wind, lift);
    }

    // Cards are rendered separately from the baked seat materials.
    function shadowAt(x, z, y = 0) {
      const center = uniforms.weatherShadowCenter.value;
      const scale = uniforms.weatherShadowScale.value;
      const dx = x - center.x + .21 * y;
      const dz = z - center.z - .14 * y;
      const lateral = (.92 * dx + .39 * dz) * scale.x;
      const longitudinal = (-.39 * dx + .92 * dz) * scale.y + .13 * Math.sin(lateral * 5);
      return uniforms.weatherShadow.value * (1 - smooth(Math.hypot(lateral, longitudinal), .25, 1.26));
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      close();
      bakedRoom.dispose();
      disposeOwned(weather);
      weather.clear();
    }

    return {warm, frame, close, dispose, shadowAt};
  } catch (error) {
    bakedRoom?.dispose();
    disposeOwned(weather);
    throw error;
  }
}
