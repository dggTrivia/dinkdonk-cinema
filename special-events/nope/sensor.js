// Radius, depth into the body, square profile, fluting, and pigment per cross-section.
export const FEED_BEATS = [65.25, 66.18, 67.04];

const profile = [
  [.001, .24, 0, 0, 0x020304],
  [.24, .22, .86, .01, 0x020304],
  [.37, .12, 1, .022, 0x080d0c],
  [.43, -.035, 1, .042, 0x1d241b],
  [.50, -.105, 1, .067, 0x4d5140],
  [.62, -.08, .83, .12, 0x66634a],
  [.83, -.012, .62, .15, 0x767458],
  [1.06, .075, .34, .15, 0x6a6851],
  [1.27, .18, .19, .11, 0x5a5946],
  [1.46, .29, .10, .047, 0x484739],
  [1.53, .41, 0, .017, 0x444336],
];

export async function createSensor(T, signal) {
  const {sin, cos, PI, abs} = Math;
  const sides = 336;
  const subdivisions = 7;
  const rings = (profile.length - 1) * subdivisions + 1;
  const vertexCount = rings * (sides + 1);
  const positions = new Float32Array(vertexCount * 3);
  const contracted = new Float32Array(positions.length);
  const uv = new Float32Array(vertexCount * 2);
  const colors = new Float32Array(positions.length);
  const faces = [];
  const pigment = new T.Color();
  const palette = profile.map(([, , , , color]) => new T.Color(color));
  const reflection = new T.Color(0x446763);
  const lerp = T.MathUtils.lerp;

  for (let ring = 0; ring < rings; ring++) {
    const section = Math.min(profile.length - 2, Math.floor(ring / subdivisions));
    const t = ring / subdivisions - section;
    const [radius, depth, square, fluting] = profile[section].map((value, index) =>
      lerp(value, profile[section + 1][index], t));
    for (let side = 0; side <= sides; side++) {
      const a = side / sides * 2 * PI;
      const x = cos(a), z = sin(a);
      const contour = lerp(1, (abs(x)**8 + abs(z)**8)**(-1 / 8), square);
      const wave = 21 * a + .38 * sin(5 * a + 4 * radius) + 2.5 * radius;
      const rib = cos(wave) * .68 + cos(2 * wave + .4) * .32;
      const drift = .58 * sin(3 * a - .6) + .42 * cos(5 * a + .9);
      const r = radius * contour * (1 + .10 * radius * drift + fluting * .46 * rib);
      const y = depth - fluting * rib + fluting * .23 * sin(9 * a + 7 * radius);
      const vertex = ring * (sides + 1) + side;
      uv.set([side / sides, radius / 1.53], vertex * 2);
      positions.set([r * x, y, r * z], vertex * 3);
      const pinch = .46 * Math.exp(-4 * (radius - .43)**2);
      contracted.set([r * x * (1 - pinch), y - .26 * pinch * (1 + .40 * drift),
        r * z * (1 - .79 * pinch)], vertex * 3);

      const cool = Math.max(0, .66 * cos(a + 1.03) + .31 * cos(2 * a - .6));
      const grain = .054 * sin(63 * a + 55 * radius) + .037 * sin(58 * a - 92 * radius);
      pigment.copy(palette[section]).lerp(palette[section + 1], t);
      pigment.lerp(reflection, (fluting / .15) * cool * (.14 + .18 * Math.max(0, rib)));
      pigment.multiplyScalar(1 + (fluting / .15) * (.38 * rib + .16 * drift + grain));
      colors.set([pigment.r, pigment.g, pigment.b], vertex * 3);

      if (ring < rings - 1 && side < sides) {
        const next = vertex + sides + 1;
        faces.push(vertex, next, vertex + 1, vertex + 1, next, next + 1);
      }
    }
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  geometry.morphAttributes.position = [new T.BufferAttribute(contracted, 3)];
  geometry.setIndex(faces);
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  // Baked in Blender. Keep the data in linear space, attached to the moving pleats.
  const response = await fetch(new URL('./models/sensor.png', import.meta.url), {signal});
  if (!response.ok) throw Error('Sensor texture unavailable');
  const image = await createImageBitmap(await response.blob(), {colorSpaceConversion:'none'});
  if (signal?.aborted) { image.close(); signal.throwIfAborted(); }
  const map = new T.Texture(image);
  map.wrapS = T.RepeatWrapping;
  map.flipY = false;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const material = new T.MeshBasicMaterial({map, vertexColors:true, side:T.DoubleSide});
  const gulpAge = {value: new T.Vector3(-2, -2, -2)};
  const focusAmount = {value: 0};
  material.onBeforeCompile = shader => {
    shader.uniforms.nopeGulpAge = gulpAge;
    shader.uniforms.nopeFocus = focusAmount;
    shader.vertexShader = /* glsl */ `
      uniform vec3 nopeGulpAge;
      varying float nopeWrinkle;
      float swallowRing(float age, float radius) {
        float sweep = smoothstep(.015, .73, age);
        float edge = (radius - mix(.89, .22, sweep)) / .107;
        float swell = smoothstep(-.09, .07, age) * (1. - smoothstep(.53, .78, age));
        return exp(-edge * edge) * swell;
      }
    ` + shader.vertexShader.replace('#include <morphtarget_vertex>', /* glsl */ `
      #include <morphtarget_vertex>
      float radius = uv.y;
      nopeWrinkle = clamp(swallowRing(nopeGulpAge.x, radius) + swallowRing(nopeGulpAge.y, radius)
        + swallowRing(nopeGulpAge.z, radius), 0., 1.);
      transformed.xz *= 1. - .16 * nopeWrinkle;
      transformed.y -= .092 * nopeWrinkle;
    `);
    shader.fragmentShader = 'uniform float nopeFocus;\nvarying float nopeWrinkle;\n'
      + shader.fragmentShader.replace('#include <map_fragment>', /* glsl */ `
      vec3 detail = texture2D(map,vMapUv).rgb;
      float r = vMapUv.y;
      float a = vMapUv.x*6.2831853;
      float lip = smoothstep(.15,.29,r)*(1.-smoothstep(.34,.49,r));
      float folds = smoothstep(.22,.34,r)*(1.-smoothstep(.78,1.,r));
      float fiber = (detail.r-.525)*1.85+(detail.b-.5)*.48;
      float crest = .5+.5*cos(21.*a+.38*sin(5.*a+6.12*r)+3.825*r);
      float sideLight = max(0.,cos(a+1.1));
      diffuseColor.rgb *= 1.+folds*(fiber+.28*(crest-.6));
      diffuseColor.rgb *= mix(vec3(1.),vec3(.70,.82,.81),lip);
      diffuseColor.rgb += vec3(.036,.085,.075)*lip*sideLight*(.3+detail.g)*(.3+crest);
      diffuseColor.rgb += vec3(.11,.092,.056)*folds*pow(crest,6.)*detail.g*sideLight;
      diffuseColor.rgb *= 1. - .25 * nopeFocus * lip - .23 * nopeWrinkle;
      diffuseColor.rgb += vec3(.034,.056,.047) * lip * nopeFocus * sideLight * crest;
    `);
  };
  const object = new T.Mesh(geometry, material);
  object.name = 'Pleated ventral sensor';
  object.rotation.x = .26;
  return {
    object,
    update(open, feed, breath, focus = 0, seconds = 0) {
      object.visible = open > 0;
      const size = .30 + .70 * open;
      object.position.set(0, -.11 - .26 * open + .025 * open * breath - .065 * focus, -.10 * open);
      object.rotation.x = .26 - .082 * focus;
      object.scale.set(size * (1 + .025 * breath), size, size * (1 - .017 * breath + .041 * focus));
      object.morphTargetInfluences[0] = Math.max(feed, .65 * focus);
      focusAmount.value = focus;
      gulpAge.value.set(seconds - FEED_BEATS[0], seconds - FEED_BEATS[1], seconds - FEED_BEATS[2]);
    },
  };
}
