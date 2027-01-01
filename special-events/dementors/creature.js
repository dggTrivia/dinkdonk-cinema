import {disposeOwned} from '../../shared/event-dispose.js';
import {loadEventModel} from '../../shared/event-model.js';

const TAU = Math.PI * 2;
const SCULPT = new URL('./models/veil.glb', import.meta.url);
const DIGIT_LENGTHS = [.284, .343, .310, .233, .196];
const RECOIL_MARKS = [87, 80, 83];
const DIGIT_CURL = [.68, .76, .90, 1.09, .82];
const REACH_EXTENSION = [.59, .69, .46, .25, .28];
const REACH_SPREAD = [-.18, -.080, .111, .208];

function ease(a, b, value) {
  const q = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return q * q * (3 - 2 * q);
}

function swell(value, start, peak, hold, end) {
  return ease(start, peak, value) * (1 - ease(hold, end, value));
}

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function surface() {
  return {position: [], uv: [], color: [], cloth: [], index: []};
}

function patch(data, rows, columns, vertex, keep = () => true, reverse = false) {
  const first = data.position.length / 3;
  const stride = columns + 1;
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const [x, y, z, u, v, tint, phase = 0, edge = 0] = vertex(row / rows, column / columns, row, column);
      data.position.push(x, y, z);
      data.uv.push(u, v);
      data.color.push(tint, tint, tint);
      data.cloth.push(phase, edge);
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      if (!keep((row + 0.5) / rows, (column + 0.5) / columns)) continue;
      const a = first + row * stride + column;
      const b = a + 1;
      const c = b + stride;
      const d = a + stride;
      data.index.push(...(reverse ? [a, b, d, b, c, d] : [a, d, b, b, d, c]));
    }
  }
}

function geometry(T, data) {
  const result = new T.BufferGeometry();
  for (const [name, size] of [['position', 3], ['uv', 2], ['color', 3], ['cloth', 2]]) {
    result.setAttribute(name, new T.Float32BufferAttribute(data[name], size));
  }
  result.setIndex(data.index);
  result.computeVertexNormals();
  return result;
}

function swatch(T, uniforms, {color, cloth = false, open = false, jaw = false,
  gauze = false, mouth = false, cheek = false, edgeLight = 1, surfaceLift = 0, weave = 1}) {
  const material = new T.MeshStandardMaterial({
    color,
    side: cloth || open ? T.DoubleSide : T.FrontSide,
    roughness: 0.96,
    vertexColors: true,
  });
  material.customProgramCacheKey = () => `dementor-${cloth}-${open}-${jaw}-${gauze}-${mouth}-${cheek}-${edgeLight}-${surfaceLift}-${weave}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const detail = mouth || cheek ? 'varying vec3 vDementorDetail;' : '';
    shader.vertexShader = `
      varying vec2 vDementorUV;
      ${detail}
    ` + shader.vertexShader;
    if (cloth) {
      shader.vertexShader = `
        uniform float uDementorTime;
        uniform vec4 uDementorPose;
        uniform vec4 uDementorDrift;
        uniform vec3 uDementorGravity;
        uniform vec3 uDementorWake;
        uniform vec3 uDementorTrail[6];
        uniform vec3 uDementorDepth;
        uniform float uDementorClearance;
        attribute vec2 cloth;
        vec3 previousRoute(float q) {
          float sampleAt = clamp(q * 5.23 - .34, 0., 4.9999);
          int i = int(sampleAt);
          return mix(uDementorTrail[i], uDementorTrail[i + 1], fract(sampleAt));
        }
        vec3 drape(vec3 p) {
          float q = clamp((-p.z - .40) / 4.17, 0., 1.);
          float clock = uDementorTime + uDementorPose.w;
          float hang = uDementorPose.x;
          float brake = uDementorPose.y;
          float air = uDementorPose.z;
          float uneven = sin(cloth.x * 1.13 + .7);
          float bias = (q + .12 * q * uneven + .10 * p.x);
          float reach = q*q;
          float weight = smoothstep(.011, .43, q);
          float catchWave = sin(clock * (1.41 + .32*air) - 5.9*q + uneven);
          float vortex = sin(clock * 2.81 - 11.2*q + cloth.x + 3.2*p.x);
          float edge = sin(clock * (4.12 + .74*air) - 20.0*q + 1.41*cloth.x);
          float since = max(0., uDementorDrift.w - .78*bias);
          float release = smoothstep(.035, .29, since) * (1. - smoothstep(.46, 1.45, since));
          float pass = brake * smoothstep(.025, .70, bias);
          float fold = pass * (.94 + .19*uneven) - uDementorDrift.z * reach*(.55 + .22*uneven);
          vec2 pivot = vec2(.12, -.65);
          mat2 hinge = mat2(cos(fold), sin(fold), -sin(fold), cos(fold));
          vec3 change = vec3(0., hinge * (p.yz - pivot) + pivot - p.yz);
          // Slow twists live in the broad panels. The uneven frayed tips
          // retain an extra beat of the turn and move independently.
          float spread = hang * weight * (1.0 - .68*reach);
          float twist = q * (.29*catchWave + .14*vortex);
          change += previousRoute(bias) * (weight * (.72 + .28*reach));
          change += uDementorGravity * (q*(.12 + .39*(1.-air)) + .22*spread);
          change += vec3(
            p.x * (.70*spread + .20*air*q - .26*release) + twist + .11*q*edge*cloth.y,
            q*(.21*catchWave + .095*vortex + .054*edge*cloth.y) + pass*.16*uneven,
            reach*(.22*vortex + .090*edge*cloth.y) + weight*(.76 + .96*reach)*hang + .41*release*q
          );
          change += uDementorWake * (release * weight);
          // Soft floor rests above the row crests and lets ripples lift off it.
          vec3 deformed = p + change;
          float clearance = uDementorClearance - .13 * dot(deformed, uDementorDepth);
          float above = clearance - dot(deformed, uDementorGravity);
          float floor = max(0., -above) + .12*log(1.+exp(-abs(above)/.12));
          return change - uDementorGravity * floor * weight;
        }
      ` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader
        .replace('#include <beginnormal_vertex>', `
          #include <beginnormal_vertex>
          vec3 n = normalize(objectNormal);
          vec3 t = normalize(cross(abs(n.y) > .94 ? vec3(0,0,1) : vec3(0,1,0), n));
          vec3 b = cross(n, t);
          vec3 d = drape(position);
          objectNormal = cross(t + (drape(position + t * .012) - d) / .012,
                               b + (drape(position + b * .012) - d) / .012);
        `)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += drape(position);');
    }
    if (jaw || gauze) {
      shader.vertexShader = 'uniform float uDementorJaw; uniform float uDementorGauze;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        ${gauze ? `
          float veilEdge = smoothstep(.02, .34, -position.y);
          transformed += vec3(-position.x*.39, .083, -.14) * veilEdge * uDementorGauze;
          transformed.x += .014 * veilEdge * sin(position.y*30. + 6.*uDementorJaw);
        ` : `
          float hinge = smoothstep(.033, .168, -position.y) * smoothstep(-.36, -.10, position.z);
          transformed.yz -= vec2(.065, .025) * hinge * uDementorJaw;
        `}
      `);
    }
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      vDementorUV = uv;
      ${detail ? 'vDementorDetail = transformed;' : ''}
    `);
    shader.fragmentShader = `
      uniform vec3 uDementorSilver;
      uniform float uDementorSilverPower;
      uniform vec3 uDementorSoul;
      uniform float uDementorSoulPower;
      uniform float uDementorCloudLift;
      varying vec2 vDementorUV;
      ${detail}
      float clothHash(vec2 p) {
        vec3 h = fract(vec3(p.xyx) * .1031);
        h += dot(h, h.yzx + 33.33);
        return fract((h.x + h.y) * h.z);
      }
      float clothNoise(vec2 p) {
        vec2 a = floor(p);
        vec2 b = fract(p);
        b *= b * (3.0 - 2.0*b);
        return mix(mix(clothHash(a),clothHash(a+vec2(1,0)),b.x),
                   mix(clothHash(a+vec2(0,1)),clothHash(a+vec2(1,1)),b.x),b.y);
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 fabric = vDementorUV;
        float stains = clothNoise(fabric * vec2(9.7, 6.1));
        float pills = clothNoise(fabric * vec2(69.0, 53.0));
        vec2 knots = fabric * vec2(194.0, 172.0);
        knots += vec2(.26 * sin(knots.y*.19), .27 * sin(knots.x*.17)) + vec2(.36, -.33) * stains;
        vec2 threads = abs(fract(knots) - .5)*2.0;
        float parity = mod(floor(knots.x) + floor(knots.y), 2.0);
        float warp = 1.0-smoothstep(.37, .98, threads.x);
        float weft = 1.0-smoothstep(.23, .91, threads.y);
        float weave = mix(warp*.82+weft*.18, warp*.18+weft*.82, parity);
        float textile = mix(.5, weave, 1.0 - smoothstep(.45, 1.55, max(fwidth(knots.x), fwidth(knots.y))));
        float wear = .49 + stains*.59 + pills*.27 + (textile-.5)*${weave.toFixed(2)};
        diffuseColor.rgb *= wear;
      `)
      .replace('#include <opaque_fragment>', `
        vec3 rimDirection = normalize(mat3(viewMatrix) * vec3(-.23,.87,.44));
        vec3 lowDirection = normalize(mat3(viewMatrix) * vec3(.24,-.64,.73));
        float viewEdge = pow(clamp(1.0 - abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.25);
        float rim = max(dot(normal, rimDirection), 0.0);
        float low = max(dot(normal, lowDirection), 0.0);
        vec3 toSilver = (viewMatrix * vec4(uDementorSilver, 1.0)).xyz + vViewPosition;
        float bounce = max(dot(normal, toSilver * inversesqrt(max(dot(toSilver, toSilver), .00001))), 0.0);
        float silverDistance2 = dot(toSilver, toSilver);
        float spill = uDementorSilverPower * bounce / (1.0 + .84 * silverDistance2);
        vec3 toSoul = (viewMatrix * vec4(uDementorSoul, 1.0)).xyz + vViewPosition;
        float soulBounce = max(dot(normal, toSoul * inversesqrt(max(dot(toSoul, toSoul), .00001))), 0.0);
        float soulSpill = uDementorSoulPower * soulBounce / (1.0 + 2.3 * dot(toSoul, toSoul));
        float raking = (.08 + .92 * rim) * (.36 + .64 * viewEdge);
        // Wet edges catch the sky even when the sheet is almost black.
        // The source is high and to one side so the opposing edge falls away.
        float threadLight = (.12+.88*rim)*viewEdge*wear;
        ${cloth || open ? `
          float nearbyFlash = clamp(uDementorSilverPower, 0., 1.) * (1.0-smoothstep(.62, 8.0, silverDistance2));
          outgoingLight *= 1.0 - .77 * nearbyFlash;
          spill *= .24 + .25 * viewEdge;
        ` : `
          float silverEdge = uDementorSilverPower * viewEdge * (.21+.79*bounce) / (1.0+2.8*silverDistance2);
          outgoingLight += diffuseColor.rgb * vec3(.29,.49,.75) * silverEdge;
        `}
        outgoingLight += vec3(.022,.041,.069)*threadLight*${edgeLight.toFixed(2)};
        outgoingLight += diffuseColor.rgb *
          (vec3(.34,.44,.56) * raking + vec3(.078,.095,.117) * low +
           vec3(.34,.49,.69) * spill + vec3(.74,.83,.89) * soulSpill);
        ${surfaceLift ? `
          // Diffuse backing from the cold room leaves a broad, dim edge
          // on the folds, including the ones turned away from the moon.
          float reflected = pow(max(0.0,dot(normal,normalize(vec3(-.55,.41,.55)))),1.32);
          float flood = .11 + .55*reflected + .32*rim*(.4+.6*viewEdge);
          outgoingLight += vec3(.027,.043,.063) * uDementorCloudLift * flood
            * (.29+.71*wear) * ${surfaceLift.toFixed(2)};
        ` : ''}
        ${cheek ? `
          float dampFold = (1.-smoothstep(.055,.16,vDementorDetail.y))
            * smoothstep(-.29,-.008,vDementorDetail.z);
          outgoingLight += vec3(.028,.043,.055) * dampFold * uDementorSoulPower
            * (.24+.76*soulBounce) * (.33+.67*wear);
        ` : ''}
        ${mouth ? `
          float wetLip = smoothstep(.058,.085,-vDementorDetail.y)
            * (1.0-smoothstep(.127,.168,-vDementorDetail.y))
            * smoothstep(-.105,-.016,vDementorDetail.z);
          outgoingLight += vec3(.052,.074,.090) * wetLip * (.29+.71*viewEdge)
            * uDementorSoulPower * (.27+.73*soulBounce) * wear;
        ` : ''}
        #include <opaque_fragment>
      `);
  };
  return material;
}

function mantleProfile(a, depth) {
  const shoulders = Math.exp(-(((depth - .77) / .28) ** 2));
  const scapula = Math.exp(-(((depth - 1.17) / .64) ** 2));
  const train = ease(1.14, 4.73, depth);
  const neck = ease(.40, .83, depth);
  const pleat = neck * (.037 * Math.sin(a * 7 - depth * 2.9) + .017 * Math.cos(a * 14 + depth * 3.7));
  const width = .158 + .322 * shoulders + .156 * scapula + .247 * train;
  const thickness = .139 + .084 * shoulders + .085 * scapula + .032 * train;
  const taper = ease(.55, 2.42, depth);
  return [
    Math.cos(a) * (width + pleat),
    .162 + Math.sin(a) * (thickness + pleat) - taper * .054 - train * .16,
  ];
}

function makeCloak(T, material, variant) {
  const data = surface();
  const rand = random(388 + variant * 47);
  // The collar is continuous. Large pleats in the fitted mantle start after
  // the shoulder and separate into a torn, layered rear hem.
  const skew = rand() * TAU;
  patch(data, 53, 86, (t, u) => {
    const a = u * TAU;
    const sag = ease(.28, 1, t);
    const shape = .28 * Math.sin(a + skew) + .18 * Math.sin(a * 3 + skew)
      + .14 * Math.cos(a * 7 - skew * 2) + .082 * Math.sin(a * 12);
    const d = .382 + .050 * Math.sin(a) * (1 - sag) + t * (1.99 + sag * shape);
    const [x, y] = mantleProfile(a + .10 * sag * Math.sin(a * 4 + skew), d);
    const fold = sag * (.055 * Math.cos(a * 9 - d * 6) + .022 * Math.sin(a * 15 + skew));
    return [
      x + fold * Math.cos(a), y + fold * Math.sin(a) - .092 * sag, -d,
      u * 1.78, d * .91 + skew * .033, .59 + .35 * Math.sin(a * 4 + d * 2.3) ** 2,
      a, sag * .36,
    ];
  }, (t, u) => {
    const split = t > .71 && Math.sin(u * 53 + skew + .39 * Math.sin(t * 27)) > 1.2 - t * .49;
    const holes = Math.sin(u * 36 + skew - 24 * t) * Math.cos(u * 81 + 12 * t) > .72;
    return !split && !(t > .60 && holes);
  });
  // Splayed banners carry the silhouette. Scattered yarn stalks pull off their sides.
  for (let strip = 0; strip < 29; strip++) {
    const broad = strip < 9;
    const a = strip * 2.399963 + rand() * .51;
    const start = broad ? 1.17 + rand() * .55 : 1.42 + rand() * .67;
    const width = broad ? .27 + rand() * .27 : .014 + rand() * .065;
    const side = Math.sin(a + skew);
    const end = broad ? 2.62 + rand() * 1.87 + side * .29 : 2.44 + rand() * 2.29 + side * .32;
    const drift = (rand() - .5) * (broad ? 1.06 : 1.62);
    const sag = .18 + .24 * rand() + .11 * side;
    const phase = rand() * TAU;
    const wax = rand();
    const breakAt = .55 + rand() * .28;
    patch(data, broad ? 45 : 32, broad ? 13 : 5, (t, u) => {
      const w = u - .5;
      const rag = ease(.57, 1, t);
      const pull = ease(.14, 1, t);
      const ragged = (.37 * Math.sin(u * 17 + phase) + .20 * Math.sin(u * 51 + phase)) * rag;
      const d = start + (end - start + ragged * width) * t;
      const angle = a + drift * pull + .088 * Math.sin(t * 8 + phase) * pull;
      const [cx, cy] = mantleProfile(angle, d);
      const curl = angle + .58 + (.88 * wax + .36 * Math.sin(t * 9 + phase)) * pull;
      const fold = Math.sin(u * 13 + phase + t * 9) * width * (.12 + rag * .044) * pull;
      const taper = (.34 + .66 * ease(0, .21, t)) * (1 - .82 * ease(.36, 1, t));
      const ribbon = w * width * taper * (1 + .25 * Math.sin(t * 17 + phase));
      return [
        cx + Math.cos(curl) * ribbon + Math.sin(curl) * fold
          + Math.cos(angle) * pull * (.13 + .33 * wax),
        cy + Math.sin(curl) * ribbon - Math.cos(curl) * fold - sag * pull
          + Math.sin(angle) * pull * .14,
        -d + w * .09 * Math.sin(t * 9 + phase), a + u * width, d + phase * .19,
        .55 + .29 * wax + .19 * Math.sin(t * 17 + phase + u * 5) ** 2,
        phase, broad ? .34 + rag * .66 : .95,
      ];
    }, (t, u) => {
      const split = broad && t > breakAt && Math.abs(u - .49 + .10 * Math.sin(t * 48 + phase)) < (t - breakAt) * .62;
      const abraded = t > .66 && (u < .18 || u > .81) && Math.sin(t * 92 + phase + u * 3) > .44;
      return !split && !abraded;
    });
  }
  const mesh = new T.Mesh(geometry(T, data), material);
  mesh.name = 'Torn mantle and trailing shrouds';
  mesh.frustumCulled = false;
  return mesh;
}

function slungGauze(T, material, variant) {
  const data = surface();
  patch(data, 21, 35, (t, u) => {
    const a = u * TAU;
    const channel = .020 * Math.sin(a * 4 + 8 * t) + .009 * Math.sin(a * 11 - t * 6);
    const r = (.213 - .105 * t + channel * (1 - .64 * t)) * (1 - .91 * ease(.81, 1, t));
    return [r * Math.cos(a), .91 * r * Math.sin(a), -.12 + t * 1.29, u * .43, t * .42,
      .59 + .21 * Math.sin(a * 3 + t * 8) ** 2];
  }, undefined, true);
  for (let i = 0; i < 3; i++) {
    const start = .35 + i * TAU / 3 + .13 * variant;
    patch(data, 27, 15, (t, u) => {
      const a = start + (u - .5) * (1.90 - t * .53) - .28 * t + .07 * Math.sin(t * 9 + i);
      const fold = .028 * Math.sin(u * 14 + t * 9 + i) + .011 * Math.sin(u * 32 + i);
      const r = (.247 - .145 * t + fold) * (1 - .80 * ease(.82, 1, t));
      const fringe = (1 - ease(.02, .39, t)) * (.13 * Math.sin(u * 14 + i) + .113 * Math.cos(u * 25));
      return [
        r * Math.cos(a), r * Math.sin(a) * .86, -.39 + t * 1.51 + fringe,
        .41 * u + .13 * i, t * .63, .52 + .30 * Math.sin(u * 17 + t * 3) ** 2,
      ];
    }, (t, u) => {
      const tear = t < .31 && Math.abs(u - .43 - .02 * Math.sin(t * 28 + i)) < (.31 - t) * .49;
      return !tear && !(t < .18 && Math.sin(u * 35 + i) > .70);
    }, true);
  }
  const mesh = new T.Mesh(geometry(T, data), material);
  mesh.name = 'Frayed throat and shoulder gauze';
  return mesh;
}

function wrappedLimb(T, material, radius, {taper = .33, frayed = 0, phase = 0, overlap = 0} = {}) {
  const data = surface();
  patch(data, frayed ? 29 : 14, frayed ? 27 : 22, (t, u) => {
    const a = u * TAU;
    const edge = frayed * ease(.62, 1, t);
    const longFold = .083 * Math.sin(a * 4 + t * 4.5 + phase) + .049 * Math.sin(a * 8 - t * 3 + phase);
    const crease1 = Math.exp(-(((t - .27 - .073 * Math.sin(a + phase)) / .093) ** 2));
    const crease2 = Math.exp(-(((t - .69 - .058 * Math.cos(a * 2 + phase)) / .062) ** 2));
    const shallow = .071 * crease1 * Math.sin(a * 2 + phase) + .052 * crease2 * Math.cos(a * 3 + .56);
    const r = radius * (.99 - taper * t) * (1 + longFold + shallow);
    const pinch = edge * (.49 * Math.sin(a * 4 + phase) + .29 * Math.sin(a * 9 + 1.8));
    return [
      r * Math.cos(a), r * Math.sin(a) * .86,
      t * (1 + overlap) + pinch,
      u * .26, t + .079 * Math.sin(a), .63 + .23 * Math.sin(t * 9 + a * 4 + phase) ** 2,
    ];
  }, (t, u) =>
    t < .81 || frayed === 0 || Math.sin(u * 34 + phase) + (t - .81) * 2.5 < .91, true);
  return new T.Mesh(geometry(T, data), material);
}

function makeAttacker(T, index, sculpt) {
  const group = new T.Group();
  group.name = ['Lead Dementor', 'Aisle Dementor', 'Rear Dementor'][index];
  group.scale.setScalar([1, .92, .87][index]);
  const uniforms = {
    uDementorTime: {value: 0},
    uDementorPose: {value: new T.Vector4(0, 0, 0, index * 7.36)},
    uDementorDrift: {value: new T.Vector4()},
    uDementorGravity: {value: new T.Vector3(0, -1, 0)},
    uDementorWake: {value: new T.Vector3()},
    uDementorTrail: {value: Array.from({length: 6}, () => new T.Vector3())},
    uDementorDepth: {value: new T.Vector3(0, 0, 1)},
    uDementorClearance: {value: 6},
    uDementorJaw: {value: 0},
    uDementorGauze: {value: 0},
    uDementorCloudLift: {value: 0},
    uDementorSilver: {value: new T.Vector3()},
    uDementorSilverPower: {value: 0},
    uDementorSoul: {value: new T.Vector3()},
    uDementorSoulPower: {value: 0},
  };
  const cloth = swatch(T, uniforms, {color: 0x343c40, cloth: true, surfaceLift: .72, weave: .31});
  const veil = swatch(T, uniforms, {color: 0x383930, jaw: true, cheek: true, edgeLight: .13, weave: .21});
  const bone = swatch(T, uniforms, {color: 0x5c5c4d, edgeLight: .56, surfaceLift: .22, weave: .13});
  const cuff = swatch(T, uniforms, {color: 0x343934, open: true, surfaceLift: .48, weave: .30});
  const head = new T.Group();
  head.name = 'Veiled head and mouth';
  head.add(new T.Mesh(sculpt.get('Veiled_head'), veil));
  const faceLayers = [
    ['Deep_cowl', {color: 0x353d40, open: true, cheek: true, edgeLight: .78, surfaceLift: 1.26, weave: .33}],
    ['Lower_gauze', {color: 0x333735, open: true, gauze: true, cheek: true, edgeLight: .48, surfaceLift: .86, weave: .34}],
    ['Mouth_interior', {color: 0x2e251d, open: true, jaw: true, mouth: true, edgeLight: .08, weave: .04}],
  ];
  for (const [name, dressing] of faceLayers) {
    if (sculpt.has(name)) head.add(new T.Mesh(sculpt.get(name), swatch(T, uniforms, dressing)));
  }

  const torso = new T.Group();
  const keel = new T.Mesh(sculpt.get('Vertebral_mantle'), cuff);
  const neck = slungGauze(T, cuff, index);
  torso.add(makeCloak(T, cloth, index), keel);
  if (sculpt.has('Shoulder_folds')) torso.add(new T.Mesh(sculpt.get('Shoulder_folds'), cuff));

  const makeArm = (side) => {
    const phase = side * .91 + index * 1.47;
    const upper = wrappedLimb(T, cuff, side === 1 ? .177 : .157, {taper: .28, frayed: .09, phase, overlap: .12});
    const fore = wrappedLimb(T, cuff, .137, {taper: .48, frayed: .19, phase: phase + .73});
    const wrist = wrappedLimb(T, bone, .044, {taper: .24, phase});
    const hand = new T.Group();
    hand.name = side > 0 ? 'Left skeletal hand' : 'Right skeletal hand';
    hand.scale.x = side;
    hand.add(new T.Mesh(sculpt.get('Claw_palm'), bone));

    const fingers = DIGIT_LENGTHS.map((length, number) => {
      const base = new T.Group();
      const thumb = number === 4;
      base.position.set(thumb ? -.056 : (number - 1.5) * .030, thumb ? -.014 : .009, thumb ? .076 : .174);
      const joints = [];
      let parent = base;
      for (let i = 0; i < 3; i++) {
        const joint = new T.Group();
        joint.position.z = i ? length * [.43, .32][i - 1] - .005 : 0;
        joint.add(new T.Mesh(sculpt.get('Claw_' + number + '_' + i), bone));
        parent.add(joint);
        joints.push(joint);
        parent = joint;
      }
      hand.add(base);
      return {base, joints, number};
    });
    torso.add(upper, fore, wrist, hand);
    return {side, upper, fore, wrist, hand, fingers};
  };
  const arms = [makeArm(-1), makeArm(1)];
  group.add(torso, neck, head);
  return {group, head, torso, neck, arms, uniforms, sculpted:sculpt.has('Mouth_interior')};
}

export function createCreatures({T, stage, signal}) {
  const attackers = [];
  const front = new T.Vector3(0, 0, 1);
  const worldUp = new T.Vector3(0, 1, 0);
  const direction = new T.Vector3();
  const forward = new T.Vector3();
  const cross = new T.Vector3();
  const up = new T.Vector3();
  const basis = new T.Matrix4();
  const limbBasis = new T.Matrix4();
  const limbX = new T.Vector3();
  const limbY = new T.Vector3();
  const roll = new T.Quaternion();
  const aim = new T.Quaternion();
  const inverse = new T.Quaternion();
  const shoulder = new T.Vector3();
  const elbow = new T.Vector3();
  const cuff = new T.Vector3();
  const knuckles = new T.Vector3();
  const neckPivot = new T.Vector3(0, .18, -.53);
  const hold = new T.Vector3();
  const soulWorld = new T.Vector3();
  const silverWorld = new T.Vector3();

  function point(mesh, from, to, setLength = true) {
    direction.subVectors(to, from);
    if (setLength) mesh.scale.z = direction.length();
    mesh.position.copy(from);
    direction.normalize();
    // Preserve the lateral axis when a trailing wrist points along -Z.
    limbX.set(1, 0, 0).addScaledVector(direction, -direction.x).normalize();
    limbY.crossVectors(direction, limbX);
    mesh.quaternion.setFromRotationMatrix(limbBasis.makeBasis(limbX, limbY, direction));
  }

  function poseArm(arm, seconds, {reach, recoil, turn, air, droop, lash, flare, tuck, hang, pull, near, wallClearance}) {
    const {side, upper, fore, wrist, hand, fingers} = arm;
    const phase = seconds * 1.36 + side * .77;
    const float = Math.sin(phase);
    const uncoil = reach * (near ? 1 : .27);
    const follow = Math.sin(phase - .52);
    const jerk = lash * (near ? 1 : .52);
    shoulder.set(
      side * (.37 - .09 * tuck + .092 * flare),
      .154 + side * .046 * turn + .126 * flare - (near ? .14 : .04) * pull,
      -.644 + (near ? .085 : -.075) * hang);
    elbow.copy(shoulder).addScaledVector(direction.set(
      side * (.31 + .94 * flare - .25 * tuck + .14 * air),
      -.19 - .36 * droop - .18 * uncoil - .15 * hang + .15 * float + .78 * jerk,
      -.94 + .58 * uncoil + .42 * flare).normalize(), .50);
    cuff.copy(elbow).addScaledVector(direction.set(
      side * (-.04 + .41 * flare - .34 * uncoil + .21 * recoil) - turn * .135,
      -.235 - .52 * droop - .17 * hang + .08 * follow + .35 * jerk + .11 * pull,
      -.66 + 1.46 * uncoil + .22 * flare - .29 * jerk - (near ? .29 + .28 * wallClearance : .09) * hang).normalize(), .59);
    knuckles.copy(cuff).addScaledVector(direction.subVectors(cuff, elbow).normalize(), .118 + .037 * uncoil);

    point(upper, shoulder, elbow);
    point(fore, elbow, cuff);
    point(wrist, cuff, knuckles);
    point(hand, cuff, knuckles, false);
    hand.position.copy(knuckles);
    hand.rotateZ(side * (.32 - .75 * uncoil - .22 * air + .31 * flare) + jerk * side * .55);
    hand.rotateY(side * (.18 - .28 * uncoil - .067 * follow - .26 * pull));
    hand.rotateX(.08 + .37 * uncoil + recoil * .61 - jerk * .24 + droop * .49 - .29 * pull);

    for (const {base, joints, number} of fingers) {
      const thumb = number === 4;
      const stir = .11 * Math.sin(seconds * 2.19 - number * .88 + side * .16);
      const lag = ease(45.59 + number * .13, 46.51 + number * .18, seconds);
      const span = uncoil * (.16 + .84 * lag + .12 * pull);
      const grip = span * swell(seconds, 47.99 + .16 * number, 49.2 + number * .22, 52.89, 54.9 + number * .32);
      const curl = DIGIT_CURL[number] - span * REACH_EXTENSION[number] + recoil * .44 + stir * (1 - .65 * span);
      base.rotation.y = thumb ? -.77 - .093 * span : (number - 1.5) * .045 + REACH_SPREAD[number] * span + stir * .19;
      base.rotation.x = thumb ? .46 - .17 * span + recoil * .12 : curl * .37;
      joints[0].rotation.x = curl * .38 + grip * .025;
      joints[1].rotation.x = curl * .67 + .06 * float + grip * (.073 + number * .043);
      joints[2].rotation.x = curl * .83 + .07 * follow + grip * (.12 + number * .035);
    }
  }

  return {
    async prepare() {
      const imported = await loadEventModel(SCULPT, signal, 'Dementor veil and claw');
      const sculpt = new Map();
      try {
        signal?.throwIfAborted();
        const names = ['Veiled_head', 'Claw_palm', 'Vertebral_mantle'];
        for (let digit = 0; digit < DIGIT_LENGTHS.length; digit++) {
          for (let part = 0; part < 3; part++) names.push('Claw_' + digit + '_' + part);
        }
        for (const name of names) {
          const mesh = imported.getObjectByName(name);
          if (!mesh?.isMesh || !mesh.geometry.attributes.color) throw new Error('Dementor sculpt is missing ' + name);
          sculpt.set(name, mesh.geometry);
        }
        for (const name of ['Deep_cowl', 'Lower_gauze', 'Mouth_interior', 'Shoulder_folds']) {
          const mesh = imported.getObjectByName(name);
          if (!mesh) continue;
          if (!mesh.isMesh || !mesh.geometry.attributes.color) throw new Error('Dementor sculpt is missing ' + name);
          sculpt.set(name, mesh.geometry);
        }
        for (let i = 0; i < 3; i++) {
          const attacker = makeAttacker(T, i, sculpt);
          attackers.push(attacker);
          stage.add(attacker.group);
        }
        // Draw the owned stage during shader warm-up, then hide above-roof fliers in frame.
        for (const name of sculpt.keys()) {
          const mesh = imported.getObjectByName(name);
          mesh.geometry = null;
        }
      } finally {
        disposeOwned(imported);
      }
    },
    frame(seconds, ctx) {
      stage.updateWorldMatrix(true, false);
      if (ctx.silver) silverWorld.copy(ctx.silver).applyMatrix4(stage.matrixWorld);
      if (ctx.soul) soulWorld.copy(ctx.soul).applyMatrix4(stage.matrixWorld);
      const tightPull = seconds >= 47.5 && seconds < 51.8;
      for (let index = 0; index < attackers.length; index++) {
        const {group, head, torso, neck, arms, uniforms, sculpted} = attackers[index];
        const flight = ctx.fliers[index];
        group.visible = flight.visible && (index === 0 || !tightPull);
        if (!group.visible) continue;
        const attack = flight.attack || 0;
        const recoil = flight.recoil || 0;
        const age = flight.recoilAge ?? recoil * .83;
        const hit = flight.recoilAt ?? RECOIL_MARKS[index];
        const windup = swell(seconds - hit, -1.05, -.23, -.06, .20);
        const headSnap = swell(age, 0, .10, .22, .54);
        const spineSnap = swell(age, index === 2 ? .01 : .10, .36, .47, 1.06);
        const armSnap = swell(age, .18, .47, .58, 1.06);
        const lowReach = index ? 0 : swell(seconds, 24.39, 25.62, 26.22, 26.98);
        const sweep = index ? 0 : swell(seconds, 30.37, 32.34, 34.01, 35.73);
        const tuck = index ? 0 : Math.max(swell(seconds, 18.74, 21.32, 22.85, 24.72),
          swell(seconds, 37.75, 39.13, 40.54, 41.93));
        const turn = Math.tanh(flight.turn || 0);
        const float = Math.sin(seconds * 1.19 + index * 2.17);
        const air = ease(.29, 3.45, flight.speed);
        const brace = attack * (1 - ease(.25, .91, age));
        const hang = index === 0 ? ease(41.74, 44.1, seconds) * (1 - ease(.28, 1.04, age))
          : (1 - air) * (index === 1 ? .37 : .49) * (1 - recoil);
        const hemLag = index ? 0 : swell(seconds, 41.76, 43.18, 43.59, 45.48);
        const hemPass = index ? 0 : swell(seconds, 43.4, 44.50, 44.82, 46.01);
        const inhale = index ? 0 : swell(seconds, 48.15, 49.19, 51.82, 54.67);
        const lastDraw = index ? 0 : swell(seconds, 53.47, 54.72, 55.1, 58.93);
        const still = index ? 1 : 1 - .89 * ease(57.1, 59.2, seconds) * (1 - ease(0, .3, age));
        group.position.copy(flight.pos);
        forward.copy(flight.dir);
        if (forward.lengthSq() < .000001) forward.copy(front);
        forward.normalize();
        cross.crossVectors(worldUp, forward);
        if (cross.lengthSq() < .000001) cross.set(1, 0, 0);
        cross.normalize();
        up.crossVectors(forward, cross).normalize();
        group.quaternion.setFromRotationMatrix(basis.makeBasis(cross, up, forward));
        group.quaternion.multiply(roll.setFromAxisAngle(front,
          (flight.bank || 0) + .044 * float * (1 - brace) + .075 * turn));

        inverse.copy(group.quaternion).invert();
        const eyeSide = ctx.eye ? Math.tanh(direction.subVectors(ctx.eye, flight.pos).applyQuaternion(inverse).x * 1.25) : 0;
        const hitSide = index ? ctx.side : ctx.hook;
        const nearSide = -ctx.hook;
        const leading = nearSide * swell(seconds, 41.04, 42.59, 43.42, 46.1) * (index ? 0 : 1);
        const foldBack = index === 2 ? 1.21 : index === 1 ? .20 : .53;
        torso.rotation.set(
          -.09 * air - .96 * hang + .18 * tuck + .19 * sweep - .23 * windup + .21 * recoil
            + float * .027 - foldBack * spineSnap,
          -.19 * turn + .22 * sweep * eyeSide + .21 * leading - .30 * spineSnap * hitSide,
          .115 * turn + .034 * float - .26 * leading + .147 * lastDraw * nearSide + .29 * spineSnap * hitSide
        );
        torso.position.copy(neckPivot).sub(hold.copy(neckPivot).applyQuaternion(torso.quaternion));
        direction.copy(flight.headDir).applyQuaternion(inverse).normalize();
        const trackSoul = brace * ease(46, 51.09, seconds) * (1 - .76 * ease(0, .19, age));
        if (trackSoul > 0) direction.lerp(hold.subVectors(ctx.soul, flight.pos).normalize().applyQuaternion(inverse), trackSoul).normalize();
        const silverWatch = windup * (1 - brace);
        if (silverWatch > 0) direction.lerp(hold.subVectors(ctx.silver, flight.pos).normalize().applyQuaternion(inverse), silverWatch * .80).normalize();
        head.quaternion.copy(aim.setFromUnitVectors(front, direction));
        head.rotateX(.032 + .061 * float * still + .16 * sweep + .14 * lastDraw - .31 * inhale - .91 * headSnap);
        head.rotateY(.046 * float * still - .59 * sweep * eyeSide + .058 * inhale * nearSide - .45 * headSnap * hitSide);
        head.rotateZ(.075 * still * Math.sin(seconds * 1.63 + index * 1.88)
          - .11 * turn - .18 * sweep * eyeSide + .16 * leading + .30 * headSnap * hitSide);
        head.position.set(.042 * nearSide * inhale, .031 * inhale - .044 * lastDraw, -.086 * inhale + .071 * headSnap);
        shoulder.copy(neckPivot).add(hold.set(0, .008, -.151).applyQuaternion(torso.quaternion));
        elbow.set(0, .131, -.345).applyQuaternion(head.quaternion).add(head.position);
        point(neck, shoulder, elbow);

        const handReach = brace * (.16 + .70 * ease(42.78, 46.58, seconds) - .15 * inhale + .16 * lastDraw);
        const edgeDistance = Math.min(ctx.victim.x, 17.5 - ctx.victim.x);
        const wallClearance = brace * (1 - ease(.64, 1.68, edgeDistance));
        for (const arm of arms) {
          const near = arm.side === nearSide;
          const shown = .5 + .5 * arm.side * eyeSide;
          const lag = near ? 0 : .33;
          const flare = index ? windup * .21 : swell(seconds - lag, 41.13, 42.73, 43.72, 46.4) * (near ? .76 : 1);
          const droop = shown * (.84 * sweep + .77 * lowReach + .69 * silverWatch)
            + (near ? .31 : .62) * hang + .41 * flare;
          poseArm(arm, seconds + index * .41, {
            reach: handReach, recoil, turn, air, droop, lash: armSnap, flare, tuck, hang, pull: lastDraw, near, wallClearance
          });
        }
        uniforms.uDementorTime.value = seconds;
        uniforms.uDementorCloudLift.value = .21 * ease(12.7, 17.9, seconds)
          + .62 * swell(seconds, 17.5, 21.4, 59.98, 60.28) + .40 * (index ? 0 : brace);
        uniforms.uDementorPose.value.set(hang, hemLag, air, index * 7.36);
        uniforms.uDementorDrift.value.set(0, 0, hemPass, age);
        const kick = index === 1 ? 1 : .46;
        uniforms.uDementorWake.value.set(hitSide * kick, index === 2 ? 1.33 : .43, index === 0 ? -.75 : .46);
        inverse.copy(group.quaternion).multiply(torso.quaternion).invert();
        uniforms.uDementorGravity.value.set(0, -1, 0)
          .applyQuaternion(inverse);
        uniforms.uDementorDepth.value.set(0, 0, 1).applyQuaternion(inverse);
        const torsoY = hold.copy(torso.position).applyQuaternion(group.quaternion).y * group.scale.x + flight.pos.y;
        uniforms.uDementorClearance.value = (torsoY - .94 - .143 * Math.max(0, flight.pos.z - 3.0)) / group.scale.x;
        for (let i = 0; i < flight.past.length; i++) {
          uniforms.uDementorTrail.value[i].copy(flight.past[i])
            .applyQuaternion(inverse).divideScalar(group.scale.x);
        }
        const draw = ease(44.08, 47.42, seconds);
        const gripLoss = 1 - ease(.02, .24, age);
        const jaw = attack * gripLoss * (.11 + .74 * draw + .16 * lastDraw + .035 * Math.sin(seconds * 5.3) * draw * still);
        uniforms.uDementorJaw.value = jaw;
        uniforms.uDementorGauze.value = brace * (.22 * draw + .69 * inhale + .24 * lastDraw);
        if (index === 0) {
          ctx.jaw.set(sculpted ? -.025 : 0, (sculpted ? -.042 : 0) - .012 * jaw, 0);
          ctx.jaw.applyQuaternion(head.quaternion).add(head.position)
            .multiplyScalar(group.scale.x).applyQuaternion(group.quaternion).add(group.position);
        }
        uniforms.uDementorSilver.value.copy(silverWorld);
        uniforms.uDementorSilverPower.value = ctx.silverPower || 0;
        uniforms.uDementorSoul.value.copy(soulWorld);
        uniforms.uDementorSoulPower.value = ctx.soul
          ? attack * gripLoss * (.12 + .56 * ease(44.3, 52.7, seconds) + .12 * lastDraw)
          : 0;
      }
    },
    close() {
      for (const {group} of attackers) group.visible = false;
    },
  };
}
