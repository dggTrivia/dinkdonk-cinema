const { sin, cos } = Math;

function smooth(value, start, end) {
  const p = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return p * p * (3 - 2 * p);
}

function candlelight(time, phase) {
  return .90 + .061 * sin(time * 3.9 + phase) + .029 * sin(time * 8.7 + 2 * phase)
    + .02 * cos(time * 13.4 - phase);
}

function createCandles(T, model, taper, x, floor, z) {
  const candles = [];
  for (let i = 0; i < 78; i++) {
    const row = Math.floor(i / 13);
    candles.push({
      x: .95 + (i % 13) * 1.302 + .32 * sin(i * 19),
      y: 3.17 + 1.92 * sin(i * 9.31) ** 2 + .13 * row,
      z: .85 + row * 1.76 + .37 * cos(i * 18),
      size: .82 + .35 * sin(i * 4) ** 2,
      delay: (i % 13) * .094 + row * .175,
    });
  }
  for (const offset of [-3.31, -2.78, -2.02, -1.12, -.87, .67, .92, 1.78, 2.32, 3.18]) {
    candles.push({
      x: x + offset,
      y: 2.22 + .53 * sin(9 * offset) ** 2,
      z: z - .53 + .32 * cos(offset * 7),
      size: .91,
      delay: (candles.length - 78) * .11 + .83,
    });
  }
  const floatingCount = candles.length;
  for (const holder of [-3.66, -2.314, -.778, .778, 2.314, 3.66]) {
    for (const arm of [-1, 0, 1]) {
      candles.push({
        x: x + holder + arm * .122,
        y: floor + 1.367 - .122 * Math.abs(arm),
        z: z - .447,
        size: .9,
      });
    }
  }

  taper.visible = false;
  taper.updateWorldMatrix(true, true);
  const taperInverse = taper.matrixWorld.clone().invert();
  const wax = [];
  taper.traverse(source => {
    if (!source.isMesh) return;
    const instance = new T.InstancedMesh(source.geometry, source.material, floatingCount);
    instance.instanceMatrix.setUsage(T.DynamicDrawUsage);
    instance.frustumCulled = false;
    instance.count = 0;
    model.add(instance);
    wax.push({ instance, relative: taperInverse.clone().multiply(source.matrixWorld) });
  });

  // One camera-facing batch supplies every flame and its halo in the HDR pass.
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([
    -1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0,
  ], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const origins = new T.InstancedBufferAttribute(new Float32Array(4 * candles.length), 4);
  const phases = new T.InstancedBufferAttribute(new Float32Array(candles.length), 1);
  origins.setUsage(T.DynamicDrawUsage);
  phases.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('origin', origins);
  geometry.setAttribute('phase', phases);
  geometry.instanceCount = 0;
  const clock = { value: 0 };
  const flames = new T.Mesh(geometry, new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float clock;
      attribute vec4 origin;
      attribute float phase;
      varying vec2 plane;
      varying float flicker;
      varying float lean;
      void main() {
        plane = position.xy;
        flicker = sin(clock * 9.4 + phase) * .13 + sin(clock * 16.8 - phase * 1.2) * .055;
        lean = sin(clock * 4.9 + phase) * .078 + sin(clock * 11.7 - phase) * .018;
        vec4 center = modelViewMatrix * vec4(origin.xyz, 1.);
        center.xy += plane * origin.w;
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: `
      varying vec2 plane;
      varying float flicker;
      varying float lean;
      void main() {
        float y = (plane.y + .024) / (.27 + flicker * .31);
        float x = plane.x - lean * max(0., y);
        float neck = mix(.10, .029, smoothstep(-.17, .82, y));
        float edge = length(vec2(x / neck, y));
        float flame = 1. - smoothstep(.65, 1., edge);
        float core = 1. - smoothstep(.21, .75, length(vec2(x / .055, y + .24)));
        float radius = length(plane * vec2(1.05, .88));
        float halo = exp(-5.8 * radius) * (1. - smoothstep(.55, .99, radius));
        vec3 color = vec3(1., .28, .06) * (halo * .52 + flame * 2.1)
          + vec3(1., .71, .34) * core * 2.6;
        gl_FragColor = vec4(color * (1. + flicker), 1.);
      }`,
  }));
  flames.frustumCulled = false;
  model.add(flames);

  const transform = new T.Object3D(), matrix = new T.Matrix4();
  function frame(t, end, showTable) {
    clock.value = t;
    let waxCount = 0, flameCount = 0;
    for (const [index, candle] of candles.entries()) {
      const { x, y, z, size, delay } = candle;
      const phase = index * 2.399963;
      if (delay === undefined) {
        if (!showTable) continue;
        origins.setXYZW(flameCount, x, y - .022, z, .162 * size);
      } else {
        const rise = smooth(t, .10 + delay, 3.70 + delay)
          * smooth(end - t, .04 + delay, 3.66 + delay);
        if (rise <= 0) continue;
        const height = 8.1 + (y - 8.1) * rise + .052 * sin(t * .94 + phase);
        const driftX = .038 * sin(t * .65 + phase);
        const driftZ = .026 * cos(t * .54 + phase);
        const tilt = .038 * cos(t * .82 + phase);
        transform.position.set(x + driftX, height, z + driftZ);
        transform.rotation.z = tilt;
        transform.scale.setScalar(size);
        transform.updateMatrix();
        for (const { instance, relative } of wax) {
          instance.setMatrixAt(waxCount, matrix.multiplyMatrices(transform.matrix, relative));
        }
        waxCount++;
        origins.setXYZW(flameCount, x + driftX - .374 * size * sin(tilt),
          height + .382 * size, z + driftZ, .176 * size);
      }
      phases.setX(flameCount++, phase);
    }
    for (const { instance } of wax) {
      instance.count = waxCount;
      instance.instanceMatrix.needsUpdate = true;
    }
    geometry.instanceCount = flameCount;
    origins.needsUpdate = phases.needsUpdate = true;
  }

  return { frame };
}

export function createSortingLighting({ T, model, taper, x, floor, z }) {
  const candles = createCandles(T, model, taper, x, floor, z);
  const roomFill = new T.HemisphereLight(0x9aaef4, 0x835039, 0);
  model.add(roomFill);

  function spot(color, position, target, range, angle) {
    const light = new T.SpotLight(color, 0, range, angle, .82, 2);
    light.position.set(...position);
    light.target.position.set(...target);
    model.add(light, light.target);
    return light;
  }
  const sidelight = spot(0xffd5a9, [x - 1.88, 2.54, z + 1.62],
    [x - .14, 1.62, z + .59], 5.2, .75);
  const rim = spot(0xb5cbff, [x + 2.66, 3.82, z - 1.36],
    [x - .02, 1.66, z + .64], 6.5, .56);

  const bounces = [-2.36, 1.7].map((offset, index) => {
    const light = new T.PointLight(index ? 0xffb975 : 0xffb167, 0, 4.3, 2);
    model.add(light);
    return { light, offset, phase: index * 2.63 + .81 };
  });
  const accent = new T.PointLight(0xffb75d, 0, 7.2, 2);
  accent.position.set(x, 1.65, z + .84);
  model.add(accent);

  // The auditorium's baked materials receive a localized pool on the carpet.
  const pools = new T.Mesh(new T.PlaneGeometry(10, 7.5), new T.ShaderMaterial({
    uniforms: { color: { value: new T.Color() }, intensity: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      uniform vec3 color;
      uniform float intensity;
      void main() {
        float radius = length(coord);
        float glow = exp(-4. * radius) * (1. - smoothstep(.55, 1., radius));
        gl_FragColor = vec4(color * glow * intensity, 1.);
      }`,
  }));
  pools.rotation.x = -Math.PI / 2;
  pools.position.set(x, floor + .034, z + 1.35);
  model.add(pools);

  const faceColor = new T.Color(), candleColor = new T.Color(0xffd9af);
  const gold = new T.Color(0xffb74c), green = new T.Color(0x43e1a0);
  let pulse = 0, reading = 0, level = 0;
  function frame(t, end, u, verdictTime, house, showTable) {
    reading = smooth(u, 8.34, 9.48) * (1 - smooth(u, 13.45, 14.2));
    level = smooth(t, .35, 5.3) * smooth(end - t, .4, 5.2);
    const reveal = u - verdictTime;
    pulse = smooth(reveal, 0, .14) * (1 - smooth(reveal, .22, 2.55));
    const color = house === 'YEE' ? gold : green;
    roomFill.intensity = level * (.38 - .20 * reading);
    sidelight.intensity = level * (7.2 + 1.2 * reading) * candlelight(t, .78);
    rim.intensity = level * (7.7 + 3.4 * reading);
    for (const { light, offset, phase } of bounces) {
      light.position.set(x + offset + .13 * sin(t * .72 + phase),
        1.93 + .065 * sin(t * 1.9 + phase), z + .17 + .12 * cos(t * .6 + phase));
      light.intensity = level * (3.15 - 1.38 * reading) * candlelight(t, phase);
    }
    accent.color.copy(color);
    accent.intensity = 3.6 * pulse;
    pools.material.uniforms.color.value.copy(color);
    pools.material.uniforms.intensity.value = 1.05 * pulse;
    candles.frame(t, end, showTable);
    faceColor.setRGB(1, 1, 1).lerp(candleColor, .21 * level).lerp(color, .25 * pulse);
  }

  function audienceBrightness(cardX, cardZ) {
    const distance = Math.hypot(cardX - x, (cardZ - z - 1.4) * 1.12);
    const spill = 1 - smooth(distance, .65, 5.1);
    const warm = level * (.91 + .09 * candlelight(cardZ * .71, cardX));
    return 1 + spill * (.18 * warm + .74 * pulse);
  }

  return { frame, faceColor, audienceBrightness };
}
