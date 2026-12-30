import {disposeOwned} from '../../shared/event-dispose.js';
import {loadEventModel} from '../../shared/event-model.js';

const watchUrl = new URL('./models/recovered-watch.glb', import.meta.url);
const units = Math.sqrt(5400);
const rowCenters = [2.9, 5.9, 7.3, 8.7, 10.1, 11.5, 12.9, 14.3];
const treadEnds = [4.85, 5.2, 5.55, 5.9, 6.6, 7.3, 8, 8.7, 9.4, 10.1, 10.8, 11.5, 12.2, 12.9, 13.6, 14.3];
const impactTime = 72.5;
const endTime = 96.6;

function mixRandom(index) {
  const n = Math.sin(13.141 + index * 41.239) * 43758.5453;
  return n - Math.floor(n);
}

function treadHeight(z) {
  const idx = treadEnds.findIndex(end => z < end);
  const edge = z < 4.5 ? 4.5 : treadEnds[idx];
  if (idx < 0) return 160 / units;
  const level = z < 4.5 ? 24 : idx < 4 ? 34 + idx * 10 : 72 + (idx - 4) * 8;
  // Let the kernel carry horizontally off each nosing. Its fall matches the
  // lower tread before the next contact bounce rather than snapping down.
  const drop = Math.min(1, (edge - z) / .14);
  const oldHeight = (z < 5.55 ? 10 : 8) * (1 - drop * drop);
  return (level + oldHeight) / units;
}

function fillKernels(T, object) {
  const colors = [0xd5a152, 0xf4d69a, 0xffe9bd, 0xba792c, 0xffdc83];
  const materials = colors.map(color => new T.MeshBasicMaterial({color}));
  const lobe = new T.DodecahedronGeometry(.027, 0);
  function addKernel() {
    const kernel = new T.Group();
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4;
      const mesh = new T.Mesh(lobe, materials[i]);
      mesh.position.set(.022 * Math.sin(a), .016 * Math.cos(a), .012 * Math.sin(2 * a));
      mesh.scale.set(.8 + i * .07, .57 + i * .11, .99 - i * .075);
      mesh.rotation.set(a, -a * .5, .29 * i);
      kernel.add(mesh);
    }
    object.add(kernel);
    return kernel;
  }
  return Array.from({length: 5}, addKernel);
}

function makeStainMaterial(T, seed, wetness) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      seed: {value: seed},
      age: {value: 0},
      wetness: {value: wetness},
    },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float seed;
      uniform float age;
      uniform float wetness;
      varying vec2 p;
      float fleck(vec2 q) {
        return fract(sin(dot(floor(q), vec2(41.3, 19.17)) + seed) * 43758.5453);
      }
      void main() {
        float a = atan(p.y, p.x);
        float edge = .78 + .09 * sin(a * 5. + seed) + .043 * sin(a * 11. + seed)
                        + .031 * sin(a * 23. + seed);
        float r = length(p);
        float wet = (1. - .85 * smoothstep(.55, 5.3, age)) * wetness;
        float grain = fleck(p * 177.);
        float alpha = (1. - smoothstep(edge - .08 - .10 * (1. - wet), edge + .01, r)) * .95;
        vec3 blood = vec3(.116, .0022, .0045) * (.77 + .29 * grain);
        blood *= 1. - .55 * smoothstep(.48, edge, r);
        vec2 glint = vec2(p.x + .33 * p.y + .20, p.y + .33 + .09 * sin(p.x * 7.));
        float spec = exp(-9. * glint.x * glint.x - 102. * glint.y * glint.y);
        blood += wet * spec * (1. - smoothstep(.66, .87, r)) * vec3(.42, .172, .123);
        gl_FragColor = vec4(blood, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function makeAftermath(T, object) {
  const stainPlane = new T.PlaneGeometry(2, 2);
  stainPlane.rotateX(-Math.PI / 2);
  const stains = [
    {x: -.022, z: -.021, width: .243, length: .19, time: 72.5},
    {x: .112, z: -.101, width: .126, length: .093, time: 72.54},
    {x: .118, z: -.174, width: .051, length: .051, time: 73.16},
    {x: -.165, z: .072, width: .033, length: .038, time: 72.64},
    {x: .815, z: -.036, width: .047, length: .038, time: 78.09, adjacent: true},
    {x: .891, z: -.103, width: .029, length: .039, time: 79.42, adjacent: true},
    {x: -.777, z: .104, width: .039, length: .031, time: 80.12, adjacent: true},
    {x: -.852, z: -.011, width: .028, length: .038, time: 82.21, adjacent: true},
  ].map((data, n) => {
    const mesh = new T.Mesh(stainPlane, makeStainMaterial(T, n * 2.33, n === 0 ? 1 : .82));
    mesh.rotation.y = .75 * mixRandom(n + 5);
    mesh.renderOrder = 1 + n;
    object.add(mesh);
    return {...data, mesh};
  });

  const dropMaterial = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 n, v;
      void main() {
        vec4 positionEye = modelViewMatrix * vec4(position, 1.);
        n = normalize(normalMatrix * normal);
        v = -positionEye.xyz;
        gl_Position = projectionMatrix * positionEye;
      }`,
    fragmentShader: `
      varying vec3 n, v;
      void main() {
        vec3 normal = normalize(n);
        vec3 h = normalize(normalize(v) + vec3(-.29, .74, .49));
        float fresnel = pow(1. - max(0., dot(normal, normalize(v))), 3.);
        float glint = pow(max(0., dot(normal, h)), 34.);
        vec3 color = vec3(.146, .003, .007) + glint * vec3(.34, .12, .083) + fresnel * vec3(.035, .009, .014);
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dropGeometry = new T.SphereGeometry(1, 12, 8);
  const drops = Array.from({length: 11}, () => {
    const mesh = new T.Mesh(dropGeometry, dropMaterial);
    object.add(mesh);
    return mesh;
  });
  return {stains, drops};
}

function seatLayout(seat) {
  let rowIndex = 0;
  for (let i = 1; i < rowCenters.length; i++) {
    if (Math.abs(rowCenters[i] - seat.z + .2) < Math.abs(rowCenters[rowIndex] - seat.z + .2)) rowIndex = i;
  }
  const row = rowCenters[rowIndex];
  const side = seat.x < 9.3 ? 1 : -1;
  const rightEdge = seat.x >= 16.1 - .05;
  const leftEdge = seat.x <= 2.4 + .05;
  return {
    row,
    cushionY: (rowIndex === 0 ? 60 : 100 + (rowIndex - 1) * 16) / units,
    side,
    aisle: side > 0 ? 3.475 : 15.15,
    hasNeighbor(offset) {
      const x = seat.x + Math.sign(offset) * .8;
      if (leftEdge) return x >= .79 && x <= 2.41;
      if (rightEdge) return x >= 16.09 && x <= 16.91;
      return x >= 4.49 && x <= 14.11;
    },
  };
}

export async function makeEvidence(T, signal) {
  const watch = await loadEventModel(watchUrl, signal, 'recovered watch');
  const needle = watch.getObjectByName('Seconds_Needle');
  if (signal.aborted || !needle) {
    disposeOwned(watch);
    signal.throwIfAborted();
    throw new Error('Recovered watch model is missing its second hand.');
  }

  const object = new T.Group();
  object.name = 'Recovered watch, blood and popcorn';
  watch.name = 'Recovered watch';
  object.add(watch);
  const [kernel, firstBounce, secondBounce, thirdBounce, roller] = fillKernels(T, object);
  const bounceKernels = [firstBounce, secondBounce, thirdBounce];
  const {stains, drops} = makeAftermath(T, object);
  const {smoothstep: sm, lerp, clamp} = T.MathUtils;
  const cushion = new T.Vector3();
  const drip = new T.Vector3();
  const fallFrom = new T.Vector3();
  const seatKey = new T.Vector3(NaN, NaN, NaN);
  let layout;

  function frame(t, seat, mouth) {
    const {x, y, z} = seat;
    const live = t <= endTime;
    if (!seatKey.equals(seat)) {
      seatKey.copy(seat);
      layout = seatLayout(seat);

    }
    const {row, side, aisle, cushionY: surface} = layout;
    cushion.set(x, surface + .002, row - .045);
    drip.set(x + .075, surface - .024, row - .245);

    kernel.visible = t >= .6 && t < 6;
    kernel.position.set(x + .25 + .045 * Math.sin(3 * t), y + .17 + sm(t, .7, 4.45) * .71, z - .14);
    kernel.rotation.set(t * 2, t * 1.8, 0);

    watch.visible = t >= 70 && live;
    // Sample the ejection point on the current pose even on a direct seek.
    fallFrom.copy(mouth);
    fallFrom.y -= .38;
    if (watch.visible) {
      const flight = clamp((t - 70) / (impactTime - 70), 0, 1);
      const impactAge = Math.max(0, t - impactTime);
      const wobble = Math.sin(21 * impactAge) * Math.exp(-9.75 * impactAge);
      const bounce = Math.abs(Math.sin(13 * impactAge)) * Math.exp(-11 * impactAge);
      watch.position.lerpVectors(fallFrom, cushion, flight ** 1.85);
      watch.position.x += side * (.34 * Math.sin(Math.PI * flight) + .021 * sm(t, impactTime, impactTime + .42));
      watch.position.z += .075 * Math.sin(5.2 * flight) * (1 - flight) - .031 * sm(t, impactTime, impactTime + .33);
      watch.position.y += .023 + .14 * bounce;
      const spin = 1 - flight;
      watch.rotation.set(.025 + spin * 12.3 + .31 * wobble, Math.PI + .51 * side - spin * 3.7 + .24 * wobble,
        .046 + spin * 6.7 + .28 * wobble, 'YXZ');
      const tick = time => sm(t, time, time + .052) + .125 * Math.sin((t - time) * 65) *
        (sm(t, time + .052, time + .08) - sm(t, time + .105, time + .133));
      needle.rotation.y = -(tick(73.55) + tick(74.55)) * Math.PI / 30;
    }

    for (const {mesh, x: u, z: v, time, width, length, adjacent} of stains) {
      const neighbor = !adjacent || layout.hasNeighbor(u);
      mesh.visible = live && t >= time && neighbor;
      if (!mesh.visible) continue;
      const age = t - time;
      const spread = .41 + .43 * sm(age, 0, .2) + .16 * sm(age, .15, 2.8);
      mesh.position.set(x + u, surface + .0048, cushion.z + v);
      mesh.scale.set(spread * width, 1, spread * length);
      mesh.material.uniforms.age.value = age;
    }

    for (let n = 0; n < drops.length; n++) {
      const drop = drops[n];
      let px, py, pz, rad, stretch, active;
      if (n < 4) {
        const u = t - 73.14 - n * 1.28;
        const letGo = .45 + .11 * n;
        const fall = Math.max(u - letGo, 0);
        active = u >= 0 && fall < .27;
        px = drip.x + n * .011;
        py = drip.y - .085 * sm(u, 0, letGo) - fall * fall * 3.8;
        pz = drip.z - .006 - fall * .09;
        rad = (.0125 - .00065 * n) * (.7 + .3 * sm(u, 0, .19));
        stretch = 1 + 3.7 * sm(u, .11, letGo) * (1 - .64 * sm(fall, 0, .11));
      } else if (n < 7) {
        const u = t - impactTime;
        const speed = .45 + .21 * (n - 4);
        active = u >= 0 && u < .32;
        px = x - side * (n - 5) * (.04 + u * .33);
        py = cushion.y + Math.max(0, speed * u - 3.6 * u * u);
        pz = cushion.z - .091 - u * (.13 + .08 * (n - 4));
        rad = .0075 + .0022 * (n - 4);
        stretch = 1.15;
      } else {
        const info = stains[n - 3];
        const u = t - info.time;
        active = layout.hasNeighbor(info.x) && u >= -.44 && u < .013;
        px = x + info.x - .16 * u;
        py = cushion.y + 3.8 * u * u - .67 * u;
        pz = cushion.z + info.z + .12 * u;
        rad = .0107 - .00059 * n;
        stretch = 1.23 + Math.abs(u) * 4;
      }
      drop.visible = live && active;
      if (!drop.visible) continue;
      drop.position.set(px, py, pz);
      drop.scale.set(rad, rad * stretch, rad * .92);
    }

    for (let i = 0; i < bounceKernels.length; i++) {
      const k = bounceKernels[i];
      const age = t - 75.92 - .52 * i;
      k.visible = live && age > -.4;
      if (!k.visible) continue;
      const move = sm(age, 0, .91);
      const bounce = age < 0 ? -1.22 * age + 1.4 * age * age :
        .18 * Math.abs(Math.sin(age * 11)) * Math.exp(-3.45 * age);
      k.position.set(x + [-.156, .17, .028][i] + (.044 - .045 * i) * move, cushion.y + .029 + bounce,
        cushion.z + [.071, -.061, .099][i] - .06 * move);
      k.scale.setScalar(.86 - i * .09);
      k.rotation.set(1.7 * i + move * 3.8, move * 4.07, .35 * i + move);
    }

    const roll = sm(t, 88, 95);
    const start = Math.max(5.69, row - .025);
    const rollZ = lerp(start, 3.46, roll);
    const hop = (1 - sm(t, 94, 95)) * .042 * Math.abs(Math.sin((start - rollZ) * 18.7));
    roller.visible = live && t >= 88;
    roller.position.set(aisle + side * (.292 + .019 * Math.sin(6 * roll)), treadHeight(rollZ) + .035 + hop, rollZ);
    roller.rotation.set((start - rollZ) * 29, .35 * Math.sin(roll * 7), .29 * Math.sin(roll * 16));
    roller.scale.setScalar(.94);
  }

  return {object, watch, kernel, cushion, drip, roller, frame};
}
