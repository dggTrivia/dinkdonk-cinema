const TAU = Math.PI * 2;
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));

function ease(start, end, time) {
  const x = clamp((time - start) / (end - start));
  return x * x * (3 - 2 * x);
}

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function release(root) {
  const resources = new Set();
  root.traverse(object => {
    if (object.geometry) resources.add(object.geometry);
    if (object.material) resources.add(object.material);
    if (object.isInstancedMesh) resources.add(object);
    if (object.shadow) resources.add(object.shadow);
  });
  root.removeFromParent();
  resources.forEach(resource => resource.dispose());
  root.clear();
}

const galaxyTextures = new WeakMap();

function getGalaxyTexture(T) {
  const cached = galaxyTextures.get(T);
  if (cached) {
    cached.users++;
    return cached.texture;
  }

  // Analogous to a grand-design spiral, with split star lanes and dust on their inner edges.
  const size = 512;
  const pixels = new Uint8Array(size * size * 4);
  const random = seededRandom(882091);
  const grid = Float32Array.from({length: 128 * 128}, random);
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const a = x - ix, b = y - iy;
    const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
    const row = (iy & 127) * 128, next = ((iy + 1) & 127) * 128;
    const col = ix & 127, right = (ix + 1) & 127;
    return (grid[row + col] * (1 - u) + grid[row + right] * u) * (1 - v)
      + (grid[next + col] * (1 - u) + grid[next + right] * u) * v;
  }
  const encode = linear => Math.round(255 * Math.pow(1 - Math.exp(-linear), 0.455));
  for (let j = 0; j < size; j++) {
    const y = (j + 0.5) / size * 2 - 1;
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / size * 2 - 1;
      const r = Math.hypot(x, y);
      if (r > 1) continue;
      const angle = Math.atan2(y, x);
      const cloud = noise(x * 9 + 29, y * 9 + 91);
      const filament = noise(x * 28 + 93, y * 28 + 31);
      const granule = noise(x * 63 + 87, y * 63 + 41);
      const phase = angle * 2 - 5.8 * Math.log(0.195 + r) + cloud * 0.95 + Math.sin(angle) * 0.4;
      const arm = Math.pow(0.5 + 0.5 * Math.cos(phase), 5.2);
      const wing = Math.pow(0.5 + 0.5 * Math.cos(phase + 0.93 + 0.4 * filament), 9);
      const dust = 1 - 0.78 * Math.pow(0.5 + 0.5 * Math.cos(phase + 0.34), 15) * granule;
      const texture = 0.19 + 0.62 * cloud + 0.14 * filament + 0.13 * granule;
      const leadingEdge = 0.78 + 0.11 * Math.sin(angle * 2.0 + 0.8) + 0.05 * cloud;
      const edge = Math.pow(1 - ease(0.42, leadingEdge, r), 1.58);
      const disk = Math.exp(-r * 3.65) * edge;
      const core = (3.8 * Math.exp(-r * 22) + 0.68 * Math.exp(-r * 8.7) * texture)
        * (1 - ease(0.42, 0.86, r));
      const streak = (arm * 0.84 + wing * 0.3) * dust * disk * texture * 5.4;
      const star = Math.pow(noise(x * 174, y * 174), 11) * arm * disk * 4.8;
      const warm = Math.exp(-r * 3.4);
      const cloudPink = 2.3 * Math.pow(cloud * 0.58 + filament * 0.42, 4) * arm * disk;
      const diffuse = disk * (0.021 + 0.091 * texture);
      const index = (j * size + i) * 4;
      pixels[index] = encode(core * 1.25 + streak * (0.31 + 0.53 * warm) + cloudPink * 1.2 + star + diffuse * 0.62);
      pixels[index + 1] = encode(core * 0.96 + streak * (0.52 + 0.25 * warm) + cloudPink * 0.32 + star + diffuse * 0.8);
      pixels[index + 2] = encode(core * 0.74 + streak * (1.04 - 0.24 * warm) + cloudPink * 0.74 + star + diffuse * 1.28);
      pixels[index + 3] = 255;
    }
  }
  const texture = new T.DataTexture(pixels, size, size);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  galaxyTextures.set(T, {texture, users: 1});
  return texture;
}

function releaseGalaxyTexture(T) {
  const cached = galaxyTextures.get(T);
  if (--cached.users === 0) {
    cached.texture.dispose();
    galaxyTextures.delete(T);
  }
}

function glowMaterial(T, color, opacity) {
  return new T.ShaderMaterial({
    uniforms: {tint: {value: new T.Color(color)}, opacity: {value: opacity}},
    vertexShader: `
      varying vec2 center;
      void main() {
        center = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float opacity;
      varying vec2 center;
      void main() {
        float r = length(center);
        float halo = exp(-r*r*5.5) * (1.0 - smoothstep(.38, 1.0, r));
        gl_FragColor = vec4(tint, opacity * halo);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
  });
}

function points(T, entries, ordered = false) {
  const size = entries.length;
  const positions = new Float32Array(size * 3);
  const hues = new Float32Array(size * 3);
  const radii = new Float32Array(size);
  const alpha = new Float32Array(size);
  entries.forEach(({x, y, z, color, radius, opacity}, index) => {
    positions.set([x, y, z], index * 3);
    hues.set([color.r, color.g, color.b], index * 3);
    radii[index] = radius;
    alpha[index] = opacity;
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('hue', new T.BufferAttribute(hues, 3));
  geometry.setAttribute('radius', new T.BufferAttribute(radii, 1));
  geometry.setAttribute('alpha', new T.BufferAttribute(alpha, 1));
  const material = new T.ShaderMaterial({
    uniforms: {time: {value: 0}},
    vertexShader: `
      uniform float time;
      attribute vec3 hue;
      attribute float radius, alpha;
      varying vec3 tint;
      varying float glow, flare;
      void main() {
        tint = hue;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(radius / -mv.z, 1.2, 18.0);
        flare = smoothstep(4.5, 10.0, gl_PointSize) * smoothstep(.3,.65,alpha);
        glow = alpha * (.87 + .13 * sin(time * 1.4 + position.x * 61.0 + position.y * 22.0));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float glow, flare;
      void main() {
        vec2 p = (gl_PointCoord - .5) * 2.0;
        float sparkle = max(exp(-dot(p,p)*6.5) - .012, 0.0);
        float cross = max(exp(-abs(p.x)*25.0-abs(p.y)*4.0),exp(-abs(p.y)*24.0-abs(p.x)*4.4));
        sparkle += cross * flare * (1.0 - smoothstep(.48,1.0,length(p)));
        gl_FragColor = vec4(tint, sparkle * glow);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending
  });
  const objects = new T.Points(geometry, material);
  if (ordered) objects.renderOrder = 4;
  return objects;
}

function makeGalaxy(T, texture, width, amount, colorStrength, seed) {
  const root = new T.Group();
  const disk = new T.Mesh(
    new T.PlaneGeometry(width, width),
    new T.MeshBasicMaterial({
      color: new T.Color(colorStrength, colorStrength, colorStrength),
      map: texture, transparent: true, depthWrite: false,
      blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false
    })
  );
  root.add(disk);
  const random = seededRandom(seed);
  const palette = [0x7aaeff, 0xb2daff, 0xffffff, 0xffdfad, 0xf194b5].map(color => new T.Color(color));
  const stars = [];
  for (let i = 0; i < amount; i++) {
    const probability = random();
    const r = (0.035 + 0.95 * Math.pow(probability, 1.5));
    const angle = (i % 2) * Math.PI + 2.9 * Math.log(0.195 + r) + (random() - 0.5) * (0.49 + 0.7 * r) - 0.24;
    const center = width * r * 0.5;
    const thickness = r > 0.2 ? 0.014 : 0.035;
    const color = palette[Math.floor(random() * palette.length)];
    stars.push({
      x: center * Math.cos(angle),
      y: center * Math.sin(angle),
      z: (random() - 0.5) * width * thickness,
      color,
      radius: width * (0.16 + 8 * Math.pow(random(), 12)),
      opacity: (0.11 + 0.6 * Math.pow(random(), 3)) * (1 - r * 0.6)
    });
  }
  const sparkling = points(T, stars, true);
  root.add(sparkling);
  return {root, disk, sparkling};
}

function makeOrbVolume(T) {
  const width = 192, depth = 42;
  const volume = new Uint8Array(width * width * depth * 4);
  const random = seededRandom(427701);
  const terrain = Float32Array.from({length: 256 * 256}, random);

  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = (iy & 255) * 256, b = ((iy + 1) & 255) * 256;
    const c = ix & 255, d = (ix + 1) & 255;
    return (terrain[a + c] * (1 - u) + terrain[a + d] * u) * (1 - v)
      + (terrain[b + c] * (1 - u) + terrain[b + d] * u) * v;
  }
  const encode = value => Math.round(255 * Math.sqrt(clamp(value)));
  for (let j = 0; j < width; j++) {
    const y = (j + 0.5) * 2 / width - 1;
    for (let i = 0; i < width; i++) {
      const x = (i + 0.5) * 2 / width - 1;
      const r = Math.hypot(x, y);
      if (r >= 0.97) continue;
      const angle = Math.atan2(y, x);
      const eddies = noise(x * 9 + 42, y * 9 + 87);
      const knots = noise(x * 32 + 106, y * 32 + 32);
      const lace = noise(x * 83 + 41, y * 84 + 63);
      const grain = noise(x * 94 + 22, y * 96 + 129);
      const phase = 2 * angle - 4.9 * Math.log(r + 0.115)
        + 0.57 * Math.sin(angle * 1.03 + r * 2.4) + eddies * 0.9 + lace * 0.22;
      const arm = offset => 0.5 + 0.5 * Math.cos(phase + offset);
      const region = (1 - ease(0.69, 0.97, r)) * (0.68 + 0.32 * Math.cos(angle + r * 2.5) ** 2);
      const motion = 0.45 + eddies * .55 + knots * .32;
      const crook = grain * 0.112 + knots * 0.258 + lace * 0.334 + eddies * 0.296;
      const cloud = region * motion * (0.12 + 0.88 * crook ** 2) * (1 - Math.exp(-r * 15));
      const bifurcation = Math.pow(arm(-0.72 - eddies * 0.59), 19);
      const ribbon = Math.pow(arm(0.05 + 0.19 * Math.sin(r * 17)), 11.6);
      const thread = Math.pow(arm(-0.28 + 0.23 * Math.sin(r * 21 + eddies)), 38);
      const crossedDust = Math.pow(arm(0.48 + eddies * 0.32), 28);
      const longDust = Math.pow(arm(0.20 + lace * 0.4), 45);
      const shadow = 1 - 0.91 * Math.max(crossedDust * (0.34 + crook * 0.66), longDust * 0.72);
      const ribbing = (.07 + lace * .48 + knots * .39 + grain * .2) ** 1.65;
      const teal = cloud * (ribbon * shadow * .88 + bifurcation * 0.37 + thread * .28) * ribbing * 1.75;
      const violet = cloud * (Math.pow(arm(0.88 - eddies * 0.4), 5.3) * 0.64 +
        Math.pow(arm(-1.57 + knots * 0.55), 3.8) * 0.24) * (0.3 + crook * crook);
      const cobalt = cloud * Math.pow(arm(-0.94), 3.7) * (0.26 + crook * 0.59);
      const young = Math.pow((knots + lace) * 0.5, 8) * cloud * ribbon * 5;
      const birthplaces = (teal * 0.24 + violet * 0.12) * (0.36 + motion * 0.31);
      const centralLane = 1 - Math.pow(arm(0.51), 11) * 0.53 * ease(.022, .13, r);
      const nucleus = Math.exp(-r * 17) * (.53 + .73 * Math.exp(-r * 18)) * centralLane;
      const champagne = Math.exp(-r * 6.2) * ribbon * crook * (1 - ease(.27, .57, r)) * .51;
      const glow = Math.exp(-r * 4.2) * shadow * (.05 + crook * .13);
      const axis = Math.cos(angle * 2.0 + r * 5) * r * .093 + (eddies - .5) * .115;
      const armThickness = .059 + r * .074 + (knots - .5) * .035;
      const purpleAxis = -.21 + Math.cos(angle * 1.4 - r * 4.1) * r * .14;
      const extraCloudAxis = .23 + Math.sin(angle - r * 8.5) * r * .16;
      let index = (j * width + i) * 4;

      for (let slice = 0; slice < depth; slice++) {
        const z = (slice + 0.5) * 2 / depth - 1;
        const terminal = 1 - ease(.76, .96, Math.hypot(r, z));
        if (terminal > 0) {
          const hot = nucleus * Math.exp(-3.1 * (z * z) / ((.115 + r * .29) ** 2));
          const centralGas = Math.exp(-2.1 * (z * z) / (.19 + r * .2) ** 2);
          const arms = Math.exp(-1.65 * ((z - axis) / armThickness) ** 2);
          const mist = Math.exp(-1.87 * ((z - purpleAxis) / (.155 + r * .068)) ** 2);
          const foreground = Math.exp(-2.0 * ((z - extraCloudAxis) / (.14 + eddies * .086)) ** 2);
          const green = teal * arms;
          const blue = cobalt * (arms * .63 + foreground * .34);
          const plum = violet * mist + violet * foreground * (.16 + knots * .2);
          const sparks = young * arms;
          const gold = (champagne * arms + glow * centralGas * .38) * 0.86;
          const fog = (birthplaces * (mist + foreground) * 0.21 + glow * centralGas * 0.24);

          volume[index] = encode((hot * .99 + gold * .84 + green * .035 + blue * .028 + plum * .54
            + sparks * .95 + fog * .24) * terminal);
          volume[index + 1] = encode((hot * .37 + gold * .32 + green * .92 + blue * .19 + plum * .054
            + sparks * .65 + fog * .26) * terminal);
          volume[index + 2] = encode((hot * .065 + gold * .073 + green * .60 + blue * .77 + plum * .74
            + sparks * .62 + fog * .81) * terminal);
          volume[index + 3] = encode((cloud * crossedDust * arms * .19 + violet * mist * .09
            + hot * .043) * terminal);
        }
        index += width * width * 4;
      }
    }
  }
  const texture = new T.Data3DTexture(volume, width, width, depth);
  texture.format = T.RGBAFormat;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function nebulaMaterial(T, texture) {
  return new T.ShaderMaterial({
    uniforms: {nebula: {value: texture}},
    transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 surface;
      varying vec3 eye;
      void main() {
        surface = position;
        eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      precision highp sampler3D;
      uniform sampler3D nebula;
      varying vec3 surface, eye;
      void main() {
        vec3 d = normalize(surface - eye);
        float middle = -dot(eye, d);
        float halfPath = sqrt(max(0., middle * middle - dot(eye, eye) + .99*.99));
        float nearHit = max(0.,middle-halfPath);
        float farHit = middle+halfPath;

        // Only integrate over the depth occupied by the disc and its dust clouds.
        float reciprocal = 1. / (abs(d.z) < .001 ? -.001 : d.z);
        float planeA = (-.70 - eye.z) * reciprocal;
        float planeB = ( .70 - eye.z) * reciprocal;
        float start = max(nearHit, min(planeA, planeB));
        float stop = min(farHit, max(planeA, planeB));
        float pathLength = max(0., stop - start);
        // Randomize subpixel sample phase without a tiled pattern. Concentrate taps
        // around the denser spiral disc while preserving the foreground material.
        vec3 pixelHash = fract(vec3(gl_FragCoord.xyx) * .1031);
        pixelHash += dot(pixelHash,pixelHash.yzx + 33.33);
        float jitter = fract((pixelHash.x + pixelHash.y) * pixelHash.z);
        vec3 radiance = vec3(0.);
        float transmission = 1.;
        for (int sampleIndex = 0; sampleIndex < 24; sampleIndex++) {
          float normalized = ((float(sampleIndex) + .21 + .58*jitter) / 24.) * 2. - 1.;
          float distanceFromMidpoint = abs(normalized);
          float offset = normalized * (.54 + .46*distanceFromMidpoint) * .5 + .5;
          float stride = pathLength * (.54 + .92*distanceFromMidpoint) / 24.;
          vec3 samplePoint = eye + d * (start + pathLength * offset);
          vec4 sampleColor = texture(nebula, samplePoint * .5 + .5);
          sampleColor *= sampleColor;
          radiance += sampleColor.rgb * (transmission * stride);
          transmission *= 1. - sampleColor.a * stride * 6.5;
        }
        float nucleusDistance = length(cross(eye, d));
        float glow = exp(-nucleusDistance * nucleusDistance * 251.) * .42;
        float nucleus = exp(-nucleusDistance * nucleusDistance * 3160.) * 1.7;
        gl_FragColor = vec4(radiance * 8.3 + vec3(1., .49, .116) * glow
          + vec3(1., .67, .28) * nucleus, 1.);
        #include <colorspace_fragment>
      }`
  });
}

function orbStars(T) {
  const random = seededRandom(90371);
  const entries = [];
  const palette = [0xbfffef, 0x9bcbed, 0xc5a8fe, 0xffd395, 0xfff5dc, 0xffb5e0]
    .map(value => new T.Color(value));
  for (let star = 0; star < 4800; star++) {
    const r = .012 + .94 * random() ** .85;
    const arm = star % 3 !== 0;
    const along = star % 2 * Math.PI + 2.45 * Math.log(r + .115);
    const angle = arm ? along + (random() + random() - 1) * (.27 + r * .61) + .22 : random() * TAU;
    const scatter = Math.sin(angle * 2 + r * 5) * r * .086;
    const z = scatter + (random() + random() - 1) * (arm ? .22 : .47);
    if (r * r + z * z >= .95 * .95) continue;

    const brightness = random() ** 10;
    const pick = Math.floor(random() * palette.length);
    entries.push({
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
      z,
      color: r < .21 ? palette[3 + pick % 2] : palette[pick],
      radius: (1.75 + brightness * 20.0) * (arm ? 1 : .76),
      opacity: (.105 + .72 * brightness) * (arm ? 1 : .59) * (1 - r * .51)
    });
  }
  const stars = points(T, entries);
  stars.renderOrder = 3;
  return stars;
}

function diffractionStars(T) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([
    -.66,.17,-.09, .52,.34,.17, -.29,.51,-.13, .34,-.60,-.2,
    -.27,-.37,.26, .70,-.17,.11, -.33,.12,.28, .23,.25,-.29,
    .20,-.41,.20, -.57,-.37,-.2, .095,.16,.10
  ], 3));
  const material = new T.ShaderMaterial({
    vertexShader: `
      varying float type;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position,1.);
        type = .5 + .5 * sin(position.x*31. + position.y*21.4);
        gl_PointSize = clamp((30. + 23.*type) / -mv.z, 3.5, 27.);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float type;
      void main() {
        vec2 xy = abs(gl_PointCoord * 2. - 1.);
        float r = dot(xy,xy);
        float glint = max(exp(-xy.x * 36. - xy.y * 5.),
                          exp(-xy.x * 4.4 - xy.y * 39.));
        float intensity = 1.32*exp(-r*58.) + .089*exp(-r*9.) + glint*.96;
        vec3 color = mix(vec3(.54,.96,1.),vec3(1.,.74,.44),type);
        gl_FragColor = vec4(color * intensity * (1. - smoothstep(.62,1.,r)), 1.);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
  });
  const stars = new T.Points(geometry, material);
  stars.renderOrder = 4;
  return stars;
}

function orbShell(T, sphere) {
  const shell = new T.Mesh(sphere, new T.ShaderMaterial({
    vertexShader: `
      varying vec3 normalView, towardEye;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        towardEye = -mv.xyz;
        normalView = normalMatrix * normal;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 normalView, towardEye;
      void main() {
        vec3 n = normalize(normalView);
        vec3 v = normalize(towardEye);
        vec3 reflection = reflect(-v, n);
        float facing = clamp(dot(n, v),0.,1.);
        float fresnel = pow(1.-facing,8.8);
        vec2 direction = n.xy / max(.001,length(n.xy));
        vec2 iceKey = normalize(vec2(-.73,.65));
        vec2 mintKey = normalize(vec2(.66,-.62));
        float blueArc = pow(max(0.,dot(direction,iceKey)),7.);
        float mintArc = pow(max(0.,dot(direction,mintKey)),11.);
        float violetArc = pow(max(0.,dot(direction,normalize(vec2(.45,.7)))),19.);

        vec2 longAxis = normalize(vec2(.59,.81));
        vec2 shortAxis = vec2(-longAxis.y,longAxis.x);
        vec2 position = reflection.xy - vec2(-.60,.66);
        float u = dot(position,longAxis), w = dot(position,shortAxis);
        float softbox = exp(-u*u*24.-w*w*440.) * smoothstep(-.69,-.12,reflection.z);
        float skirt = exp(-u*u*15.-w*w*101.) * .16 * smoothstep(-.73,-.1,reflection.z);
        float cool = min(1.,softbox+skirt) * .24;
        float firstRim = exp(-pow(abs(facing-.11)*28.,2.));
        float secondRim = exp(-pow(abs(facing-.26)*25.,2.));
        vec3 rim = fresnel * (vec3(.01,.018,.036)
          + vec3(.12,.36,.64)*blueArc + vec3(.045,.35,.19)*mintArc + vec3(.23,.074,.37)*violetArc);
        rim += firstRim * vec3(.24,.62,.93) * blueArc * .24;
        rim += secondRim * vec3(.27,.71,.57) * mintArc * .048;
        gl_FragColor = vec4(rim + vec3(.48,.72,1.) * cool, 1.);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
  }));
  shell.renderOrder = 5;
  return shell;
}

export function createOrb(T) {
  const root = new T.Group();
  const interior = new T.Group();
  const geometry = new T.SphereGeometry(.99, 64, 38);
  const texture = makeOrbVolume(T);
  const atmosphere = new T.Mesh(geometry, nebulaMaterial(T, texture));
  atmosphere.renderOrder = 2;
  const stars = orbStars(T);
  interior.add(atmosphere, stars, diffractionStars(T));
  root.add(interior, orbShell(T, geometry));

  let disposed = false;
  return {
    root,
    frame(time) {
      const age = time - 30.85;
      interior.rotation.set(-.29 + age * .037, .19 + Math.sin(age * .78) * .12, -.51 + age * .21);
      stars.material.uniforms.time.value = time;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      release(root);
      texture.dispose();
    }
  };
}


function makePlanet(T) {
  const root = new T.Group();
  const planet = new T.Mesh(new T.SphereGeometry(1.62, 48, 26), new T.ShaderMaterial({
    vertexShader: `
      varying vec3 surface;
      void main() {
        surface = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 surface;
      void main() {
        vec3 n = normalize(surface);
        vec3 light = normalize(vec3(-.85, .56, .12));
        float lit = max(0., dot(light,n));
        float warp = n.y + .012*sin(n.x*15.+n.z*12.) + .018*sin(n.x*4.-n.z*9.);
        float bands = .53 + .14*sin(warp*54.0) + .14*sin(warp*21.0) + .045*sin(warp*132.);
        vec3 fog = mix(vec3(.24, .135, .102), vec3(.93,.66,.44), bands);
        float edge = pow(1.-abs(n.z), 3.0);
        vec3 body = fog * (.048 + lit * 1.18) + vec3(.36,.51,.7) * edge * (.024+lit*.25);
        gl_FragColor = vec4(body,1.);
        #include <colorspace_fragment>
      }`
  }));
  root.add(planet);
  const rings = new T.Mesh(new T.RingGeometry(1.92, 3.62, 144, 1), new T.ShaderMaterial({
    vertexShader: `
      varying vec2 local;
      void main() {
        local = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 local;
      void main() {
        float r = length(local);
        float bands = .46 + .15*sin(r*94.)+.13*sin(r*269.)+.1*sin(r*35.0);
        float gap = 1.-.9*(smoothstep(2.85,2.89,r)-smoothstep(2.99,3.02,r));
        float edges = smoothstep(1.93,2.16,r)*(1.-smoothstep(3.44,3.62,r));
        float shade = .55+.45*smoothstep(-.6,.9,-local.x/r);
        vec3 tint = mix(vec3(.24,.165,.13),vec3(.8,.58,.45),bands*shade);
        gl_FragColor = vec4(tint, gap * edges * (.46 + bands * .49) * shade);
        #include <colorspace_fragment>
      }`,
    side: T.DoubleSide, transparent: true, depthWrite: false
  }));
  rings.rotation.x = -1.13;
  rings.rotation.z = 0.24;
  rings.renderOrder = 2;
  root.add(rings);
  root.rotation.z = 0.24;
  return root;
}

function spaceBackground(T) {
  const root = new T.Group();
  const backdrop = new T.Mesh(new T.SphereGeometry(70, 28, 14), new T.ShaderMaterial({
    vertexShader: `
      varying vec3 dir;
      void main() {
        dir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 dir;
      void main() {
        vec3 d = normalize(dir);
        float band = exp(-abs(d.y-d.x*.4-.11)*7.);
        float detail = .6+.17*sin(d.x*31.+d.y*23.)+.20*sin(d.x*13.-d.y*18.);
        vec3 base = vec3(.0011,.00165,.0045);
        vec3 mist = vec3(.0028,.0020,.0095)*detail*band;
        gl_FragColor = vec4(base+mist,1.);
        #include <colorspace_fragment>
      }`,
    side: T.BackSide
  }));
  root.add(backdrop);

  const random = seededRandom(2148268);
  const starColors = [0xace3ff, 0xbdc9ff, 0xffe4d5, 0xffffff, 0xe7efff].map(color => new T.Color(color));
  const entries = [];
  for (let i = 0; i < 3200; i++) {
    const longitude = random() * TAU;
    const latitude = Math.asin(2 * random() - 1);
    const distance = 54 + random() * 10;
    const magnitude = Math.pow(random(), 6);
    entries.push({
      x: Math.cos(latitude) * Math.cos(longitude) * distance,
      y: Math.sin(latitude) * distance,
      z: Math.cos(latitude) * Math.sin(longitude) * distance,
      color: starColors[i % starColors.length],
      radius: 70 + magnitude * 350,
      opacity: 0.15 + magnitude * 0.71
    });
  }
  const stars = points(T, entries);
  root.add(stars);
  return {root, stars};
}

function basic(T, color) {
  return new T.MeshBasicMaterial({color, toneMapped: false});
}

function buildRoom(T) {
  const root = new T.Group();
  const graphite = basic(T, 0x131f32);
  const steel = basic(T, 0x405267);
  const edge = basic(T, 0x72849a);
  const black = basic(T, 0x080e1c);
  const amber = basic(T, 0xd89951);
  const cyan = basic(T, 0x57c2d9);
  const steelSide = basic(T, 0x233446);
  const deck = new T.ShaderMaterial({
    vertexShader: `
      varying vec2 walk;
      void main() {
        walk = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 walk;
      void main() {
        float r = length(walk);
        vec2 panel = abs(fract(walk*.81+.5)-.5);
        float groove = smoothstep(.481,.498,max(panel.x,panel.y));
        float diamond = sin((walk.x+walk.y)*105.)*sin((walk.x-walk.y)*105.);
        float central = exp(-r*r*.093);
        float plate = smoothstep(2.46,2.48,r)-smoothstep(4.15,4.21,r);
        float seam = smoothstep(2.37,2.42,r)-smoothstep(2.44,2.48,r);
        vec3 color = vec3(.017,.027,.044) + vec3(.029,.034,.041)*central;
        color += (.0021*diamond)*vec3(.8,1.,1.25);
        color += plate * vec3(.011,.013,.017);
        color += seam * vec3(.1,.13,.17);
        color *= 1.-.44*groove;
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`
  });

  const floor = new T.Mesh(new T.CylinderGeometry(8.7, 8.7, 0.22, 96), deck);
  floor.position.y = -0.112;
  root.add(floor);
  const fixedBoxes = new Map();
  const boxGeometry = new T.BoxGeometry(1, 1, 1);
  function box(parent, w, h, d, material, x, y, z) {
    const mesh = new T.Object3D();
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    if (!fixedBoxes.has(material)) fixedBoxes.set(material, []);
    fixedBoxes.get(material).push(mesh);
    return mesh;
  }
  function tube(parent, coordinates, radius, material) {
    const curve = new T.CatmullRomCurve3(coordinates);
    const tube = new T.Mesh(new T.TubeGeometry(curve, coordinates.length * 2, radius, 5, false), material);
    parent.add(tube);
  }

  const ringRadius = 8.35, rimHeight = 2.05, sectors = 8;
  const sectorAngle = TAU / sectors;
  const ring = new T.Mesh(new T.TorusGeometry(ringRadius, 0.13, 8, 96), steel);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = rimHeight;
  root.add(ring);
  const track = new T.Mesh(new T.TorusGeometry(ringRadius - 0.24, 0.035, 5, 96), edge);
  track.rotation.x = Math.PI * 0.5;
  track.position.y = rimHeight - 0.36;
  root.add(track);

  const ribs = [];
  const shutters = [];
  const shell = new T.ShaderMaterial({
    vertexShader: `
      varying vec2 panel;
      varying vec3 slope;
      void main() {
        panel = uv;
        slope = normalize(normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 panel;
      varying vec3 slope;
      void main() {
        float sweep = .55 + .43 * cos(panel.y*2.5 - .5);
        float seams = smoothstep(.959,.985,fract(panel.y*9.));
        float along = smoothstep(.04,.11,panel.x)*(1.-smoothstep(.89,.96,panel.x));
        float rim = 1.-smoothstep(.04,.069,panel.y);
        float scored = .5+.5*sin(panel.y*280.0);
        vec3 cold = vec3(.015,.026,.051);
        vec3 tone = vec3(.028,.044,.063)*sweep + slope.y*.004;
        float shoulder = smoothstep(.92,.975,panel.x) + (1.0-smoothstep(.025,.08,panel.x));
        float grain = panel.x*350.+sin(panel.y*20.);
        float brushed = .78+.22*sin(grain)*(1.-smoothstep(.8,2.4,fwidth(grain)));
        vec3 light = vec3(.022,.041,.068)*rim + vec3(.028,.045,.063)*shoulder;
        light += vec3(.009,.014,.023)*brushed*sweep;
        gl_FragColor = vec4((cold+tone*along)*(1.-.55*seams)+light+scored*.0013,1.);
        #include <colorspace_fragment>
      }`,
    side: T.DoubleSide
  });
  const shutterMaterial = new T.ShaderMaterial({
    vertexShader: `
      varying vec2 panel;
      void main() {
        panel = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 panel;
      void main() {
        float lip = smoothstep(.88,.95,panel.y);
        float channel = smoothstep(.92,.98,fract(panel.x*8.0));
        float lightStrip = smoothstep(.62,.635,panel.y)-smoothstep(.645,.66,panel.y);
        float slats = .5+.5*sin((panel.x*31.-panel.y*7.)*6.28318);
        float trim = (smoothstep(.69,.7,panel.y)-smoothstep(.76,.77,panel.y)) * step(.52,slats);
        trim *= smoothstep(.415,.43,panel.x) * (1.-smoothstep(.53,.55,panel.x));
        vec3 plate = vec3(.008,.016,.03) + vec3(.025,.036,.05)*lip;
        plate -= vec3(.004,.006,.008)*channel;
        plate += vec3(.012,.044,.062)*lightStrip + vec3(.21,.104,.027)*trim;
        gl_FragColor = vec4(plate,1.);
        #include <colorspace_fragment>
      }`,
    side: T.BackSide
  });
  const local = (u, v) => new T.Vector3(
    ringRadius * Math.sin(u) * Math.cos(v),
    ringRadius * Math.sin(v),
    ringRadius * (Math.cos(u) * Math.cos(v) - 1)
  );

  for (let index = 0; index < sectors; index++) {
    // The group places the hinge on the ring. The petal rotates about its tangent.
    const bearing = new T.Group();
    bearing.rotation.y = (index + 0.5) * sectorAngle;
    root.add(bearing);
    const pivot = new T.Group();
    pivot.position.set(0, rimHeight, ringRadius);
    bearing.add(pivot);
    const rib = new T.Group();
    pivot.add(rib);
    ribs.push(rib);
    const shutter = new T.Mesh(new T.CylinderGeometry(
      ringRadius + 0.018, ringRadius + 0.018, 2.06, 22, 1, true, -sectorAngle * .503, sectorAngle * 1.006
    ), shutterMaterial);
    shutter.position.y = 1.02;
    bearing.add(shutter);
    shutters.push(shutter);

    const points = [], uv = [], triangles = [];
    const columns = 18, rows = 19;
    const span = sectorAngle * 0.503;
    for (let row = 0; row <= rows; row++) {
      const v = row / rows;
      for (let column = 0; column <= columns; column++) {
        const u = column / columns;
        const vertex = local((u * 2 - 1) * span, v * Math.PI * 0.5);
        points.push(vertex.x, vertex.y, vertex.z);
        uv.push(u, v);
        if (column && row) {
          const last = points.length / 3 - 1;
          triangles.push(last, last - 1, last - columns - 2, last, last - columns - 2, last - columns - 1);
        }
      }
    }
    const mesh = new T.BufferGeometry();
    mesh.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    mesh.setIndex(triangles);
    mesh.computeVertexNormals();
    rib.add(new T.Mesh(mesh, shell));
    for (const side of [-1, 1]) {
      const path = [];
      for (let step = 0; step <= 14; step++) {
        path.push(local(span * side, step / 14 * Math.PI * 0.499).multiplyScalar(1.008));
      }
      tube(rib, path, 0.067, steelSide);
    }
    const strip = [];
    for (let step = 0; step <= 16; step++) {
      const p = local(0, 0.095 + step / 16 * 1.35);
      p.z -= 0.09;
      strip.push(p);
    }
    tube(rib, strip, 0.022, steel);

    const housing = box(bearing, 1.04, 0.56, 0.48, steelSide, 0, rimHeight - 0.19, ringRadius - 0.03);
    box(bearing, 0.71, 0.062, 0.62, edge, 0, housing.position.y + 0.17, ringRadius - 0.069);
    box(bearing, 0.55, 0.045, 0.035, amber, 0, housing.position.y + 0.01, ringRadius - 0.29);
    box(bearing, 0.1, 1.65, 0.26, steel, 0, 0.87, ringRadius - 0.18);
    box(bearing, 0.26, 0.11, 0.28, cyan, 0, 0.56, ringRadius - 0.31);

    const railRadius = ringRadius - 0.34;
    const railArc = Array.from({length: 13}, (_, segment) => {
      const a = (segment / 12 - 0.5) * sectorAngle;
      return new T.Vector3(Math.sin(a) * railRadius, 0.84, Math.cos(a) * railRadius);
    });
    tube(bearing, railArc, 0.037, steel);
    railArc.forEach((post, segment) => {
      if (segment % 4 === 0) box(bearing, 0.042, 0.8, 0.055, steelSide, post.x, 0.41, post.z);
    });

    // Radial rim cabinets are shallow enough to preserve the field of view.
    if (index > 0 && index < sectors - 1) {
      const console = new T.Group();
      console.position.set(0, 0, ringRadius - 1.18);
      bearing.add(console);
      box(console, 1.48, 0.55, 0.52, graphite, 0, 0.28, 0);
      box(console, 1.34, 0.59, 0.065, steel, 0, 0.68, 0).rotation.x = -0.41;
      box(console, 1.15, 0.43, 0.05, black, 0, 0.67, -0.045).rotation.x = -0.41;
      for (let light = 0; light < 6; light++) {
        box(console, 0.068, 0.028, 0.032, light === 0 ? amber : cyan, (light - 2.5) * 0.14, 0.62, -0.123);
        box(console, 0.12, 0.012, 0.018, steel, (light - 2.5) * 0.14, 0.73 + light * 0.008, -0.075);
      }
    }
  }

  const plateRing = new T.Mesh(new T.TorusGeometry(2.47, 0.014, 5, 100), steel);
  plateRing.rotation.x = Math.PI * 0.5;
  plateRing.position.y = 0.005;
  root.add(plateRing);
  for (let index = 0; index < 16; index++) {
    const a = index / 16 * TAU;
    const x = Math.cos(a), z = Math.sin(a);
    box(root, 0.1, 0.013, 0.073, index % 4 === 0 ? amber : cyan, x * 2.69, 0.007, z * 2.69)
      .rotation.y = -a;
    if (index % 4 === 0) {
      box(root, 0.8, 0.014, 0.075, steel, x * 3.64, 0.006, z * 3.64).rotation.y = -a;
    }
  }
  root.updateMatrixWorld(true);
  for (const [material, boxes] of fixedBoxes) {
    const batch = new T.InstancedMesh(boxGeometry, material, boxes.length);
    boxes.forEach((box, index) => {
      batch.setMatrixAt(index, box.matrixWorld);
      box.removeFromParent();
    });
    batch.computeBoundingSphere();
    root.add(batch);
  }
  return {root, ribs, shutters};
}

function makeShip(T) {
  const root = new T.Group();
  const metal = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 n, p;
      void main() {
        p = position;
        n = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 n, p;
      void main() {
        vec3 normal = normalize(n);
        float key = max(0.,dot(normal,normalize(vec3(-.35,.66,.67))));
        float back = max(0.,dot(normal,normalize(vec3(.56,-.2,.81))));
        float streak = pow(max(0.,normal.z),6.) * pow(key,2.0);
        float etch = .5+.5*sin(p.y*280.+length(p.xz)*65.);
        vec3 color = vec3(.018,.028,.045) + vec3(.075,.106,.16)*key
          + vec3(.21,.34,.51)*streak + vec3(.045,.062,.079)*back + etch*.003;
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`
  });
  const veil = basic(T, 0x14243b);
  const pale = basic(T, 0xabcbe1);
  const lamp = basic(T, 0x9beaff);
  const warm = basic(T, 0xffcb7b);
  const profile = [
    [0, -.38], [.65, -.38], [.88, -.31], [1.33, -.26], [1.83, -.15], [2.24, -.03],
    [2.3, .045], [2.04, .14], [1.65, .21], [1.27, .29], [.94, .36],
    [.72, .49], [.51, .53], [.29, .55], [0, .565]
  ];
  root.add(new T.Mesh(new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), 68), metal));
  function trim(radius, thickness, height, material) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, thickness, 7, 80), material);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = height;
    root.add(ring);
  }
  trim(2.28, 0.025, 0.034, pale);
  trim(2.13, 0.031, -0.063, veil);
  trim(1.68, 0.022, -0.174, pale);
  trim(1.15, 0.027, -0.293, lamp);
  trim(0.641, 0.04, -0.396, pale);
  const port = new T.Mesh(new T.CylinderGeometry(0.62, 0.56, 0.045, 44), veil);
  port.position.y = -0.409;
  root.add(port);

  const lightGeometry = new T.SphereGeometry(0.057, 10, 7);
  const windowGeometry = new T.BoxGeometry(0.14, 0.028, 0.035);
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * TAU;
    const navigation = new T.Mesh(lightGeometry, i % 5 === 0 ? warm : lamp);
    navigation.position.set(2.117 * Math.cos(a), -.079, 2.117 * Math.sin(a));
    navigation.scale.set(1.32, .57, .74);
    root.add(navigation);
    const window = new T.Mesh(windowGeometry, i % 4 === 0 ? warm : veil);
    window.position.set(.79 * Math.cos(a), .442, .79 * Math.sin(a));
    window.rotation.y = Math.PI * .5 - a;
    root.add(window);
  }
  const engineGlow = new T.Mesh(new T.PlaneGeometry(3.3, 3.3), glowMaterial(T, 0x6dbefe, 0.27));
  engineGlow.rotation.x = -Math.PI * .5;
  engineGlow.position.y = -.45;
  root.add(engineGlow);
  return root;
}

function makeBeam(T, height) {
  const root = new T.Group();
  const material = new T.ShaderMaterial({
    uniforms: {strength: {value: 0}, time: {value: 0}},
    vertexShader: `
      varying vec3 p, viewDirection, viewNormal;
      varying vec2 tex;
      void main() {
        p = position;
        tex = uv;
        viewNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position,1.);
        viewDirection = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float strength, time;
      varying vec3 p, viewDirection, viewNormal;
      varying vec2 tex;
      void main() {
        float sides = pow(abs(dot(normalize(viewNormal),normalize(viewDirection))),1.35);
        float bands = .63+.22*sin(tex.x*77.+tex.y*4.)+.15*sin(tex.x*249.-time*.42);
        float waves = .95+.05*sin(tex.y*119.-time*10.);
        float ends = smoothstep(0.,.06,tex.y)*(1.-smoothstep(.9,1.,tex.y));
        float alpha = strength * sides * bands * waves * ends;
        gl_FragColor = vec4(vec3(.37,.69,1.),alpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    side: T.DoubleSide
  });
  const cone = new T.Mesh(new T.CylinderGeometry(0.46, 2.09, height, 48, 1, true), material);
  cone.position.y = height / 2;
  cone.renderOrder = 5;
  root.add(cone);
  const glow = new T.Mesh(new T.PlaneGeometry(4.54, 4.54), glowMaterial(T, 0xa4d8ff, 0));
  glow.rotation.x = -Math.PI * 0.5;
  glow.position.y = 0.023;
  root.add(glow);
  const light = new T.SpotLight(0xbbdeff, 0, 12, 0.3, 0.63, 1.75);
  light.position.set(0, height, 0);
  light.target.position.set(0, 0.03, 0);
  root.add(light, light.target);
  return {
    root,
    frame(time) {
      const strength = ease(26.9, 28, time) * (1 - ease(35.5, 36.25, time));
      material.uniforms.time.value = time;
      material.uniforms.strength.value = strength * 0.24;
      glow.material.uniforms.opacity.value = strength * 0.69;
      light.intensity = strength * 95;
      cone.visible = strength > 0;
      glow.visible = strength > 0;
    }
  };
}

function makeDot(T) {
  const root = new T.Group();
  const core = new T.Mesh(new T.CircleGeometry(0.044, 18), basic(T, 0xff3744));
  core.rotation.x = -Math.PI * 0.5;
  core.position.y = 0.019;
  const halo = new T.Mesh(new T.PlaneGeometry(0.39, 0.39), glowMaterial(T, 0xff1931, 0.88));
  halo.rotation.x = -Math.PI * 0.5;
  halo.position.y = 0.016;
  root.add(halo, core);
  return {
    root,
    frame(time) {
      root.visible = time >= 36 && time < 41.1;
      root.position.x = 2 * ease(36, 41, time);
      // A slight forward offset makes the spot legible in front of the performer's paws.
      root.position.z = 0.36 - Math.sin(ease(36, 41, time) * Math.PI) * 0.11;
      halo.material.uniforms.opacity.value = 0.8 + 0.1 * Math.sin(time * 18);
    }
  };
}

export function createSky(T) {
  const root = new T.Group();
  const background = spaceBackground(T);
  const galaxy = makeGalaxy(T, getGalaxyTexture(T), 37, 1630, 1.08, 187823);
  const planet = makePlanet(T);
  const room = buildRoom(T);
  const ship = makeShip(T);
  ship.name='Collector';
  const shipHeight = 7;
  const beam = makeBeam(T, shipHeight - 0.42);
  const dot = makeDot(T);

  // Fit the reveal, celestial foreground and floor mark in one lens from +Z.
  galaxy.root.position.set(-3.9, 9.7, -26);
  galaxy.root.rotation.x = -.25;
  galaxy.root.rotation.y = .24;
  galaxy.root.scale.y = .72;
  planet.position.set(11, 8.15, -25);
  root.add(background.root, galaxy.root, planet, room.root, ship, beam.root, dot.root);

  let disposed = false;
  function frame(time) {
    room.ribs.forEach((rib, i) => {
      const opposedDelay = Math.min(i % 4, 4 - i % 4) * 0.33;
      const opening = ease(6 + opposedDelay, 13.25 + opposedDelay, time);
      rib.rotation.x = opening * 2.54;
      const retracting = ease(6.7 + opposedDelay, 12.4 + opposedDelay, time);
      room.shutters[i].position.y = 1.02 - 2.08 * retracting;
      room.shutters[i].visible = retracting < 1;
    });
    galaxy.root.rotation.z = -.42 + time * .007;
    galaxy.sparkling.material.uniforms.time.value = time;
    background.stars.material.uniforms.time.value = time;

    const arrival = ease(19, 27, time);
    const departure = ease(36.6, 41.2, time);
    ship.visible = time >= 19 && time < 41.2;
    ship.position.set(
      (1 - arrival) * 13 - departure * 12,
      shipHeight + (1 - arrival) * 3.7 + departure * 4,
      (1 - arrival) * -20 - departure * 18
    );
    ship.rotation.y = time * .27;
    ship.rotation.z = (1 - arrival) * -.19 + departure * .25;

    beam.frame(time);
    dot.frame(time);
  }
  frame(0);

  return {
    root,
    frame,
    dispose() {
      if (disposed) return;
      disposed = true;
      release(root);
      releaseGalaxyTexture(T);
    }
  };
}
