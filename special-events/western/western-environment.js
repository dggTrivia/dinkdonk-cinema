import {sharpenPortrait} from './western-portrait.js';

// Match the live key light to the shadows baked into the sand during preparation.
export const shadowSlope = {x: .91, z: 1.07};

function makeParticles(T, stage) {
  const capacity = 256;
  const plane = new T.PlaneGeometry(1, 1);
  const geometry = new T.InstancedBufferGeometry();
  geometry.copy(plane);
  plane.dispose();
  geometry.instanceCount = 0;
  const vectors = name => {
    const attribute = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    attribute.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name, attribute);
    return attribute;
  };
  const center = vectors('particleCenter'), shape = vectors('particleShape');
  const color = vectors('particleColor'), style = vectors('particleStyle');
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 particleCenter, particleShape, particleColor, particleStyle;
      varying vec2 vPattern;
      varying vec3 vColor, vStyle;
      void main() {
        vPattern = uv * 2.0 - 1.0;
        vColor = particleColor;
        vStyle = particleStyle;
        vec2 p = position.xy * particleShape.xy;
        float c = cos(particleShape.z), s = sin(particleShape.z);
        vec4 view = modelViewMatrix * vec4(particleCenter, 1.0);
        view.xy += mat2(c, s, -s, c) * p;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      varying vec2 vPattern;
      varying vec3 vColor, vStyle;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(43.17, 4.93))) * 4963.163); }
      float particleNoise(vec2 p) {
        vec2 i = floor(p), f = smoothstep(vec2(0.0), vec2(1.0), fract(p));
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float radius = length(vPattern);
        if (radius > 1.0) discard;
        float alpha = 1.0 - smoothstep(0.04, 1.0, radius);
        if (vStyle.y > 0.0) {
          vec2 p = vPattern * 3.2 + vec2(vStyle.z, vStyle.z * 0.31);
          float edge = clamp(radius + 0.43 * (0.5 - particleNoise(p)), 0.0, 1.0);
          alpha = (1.0 - smoothstep(0.0, 0.97, edge)) * (0.42 + 0.58 * particleNoise(p * 1.7 + 4.8));
        }
        gl_FragColor = vec4(vColor, vStyle.x * alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Western Â· drifting sand, smoke and flash';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  stage.add(mesh);
  let count = 0;
  return {
    set(x, y, z, w, h, angle, tint, opacity, mottled = false, seed = 0) {
      center.setXYZ(count, x, y, z);
      shape.setXYZ(count, w, h, angle);
      color.setXYZ(count, tint.r, tint.g, tint.b);
      style.setXYZ(count, opacity, Number(mottled), seed);
      count++;
    },
    upload() {
      geometry.instanceCount = count;
      for (const attribute of [center, shape, color, style]) attribute.needsUpdate = true;
      count = 0;
    },
  };
}

function makeTumbleweed(T, stage, floor, map, weed) {
  const shadow = new T.Mesh(new T.PlaneGeometry(.53, .31), new T.MeshBasicMaterial({
    map, color: 0x403431, transparent: true, depthWrite: false,
  }));
  shadow.rotation.x = -Math.PI / 2;
  stage.add(weed, shadow);
  return t => {
    const u = t - 11.25;
    weed.visible = shadow.visible = u >= 0 && u < 10.8;
    if (!weed.visible) return null;
    const distance = .70 * u + .021 * u * u;
    const hop = Math.max(0, Math.sin((distance + .46) * 7.9)) ** 3 * .083;
    weed.position.set(5.55 + distance, floor + .147 + hop + .007 * Math.sin(distance * 23), 4.05 + .07 * Math.sin(u * .83));
    weed.rotation.set(.15 * Math.sin(u * 1.8), .22 * Math.sin(u * .76), -distance * 7.6);
    shadow.position.set(weed.position.x + .095, floor + .003, weed.position.z + .11);
    shadow.material.opacity = .50 - hop * 3.1;
    return weed.position;
  };
}

function makeCrow(T, stage) {
  const crow = new T.Group();
  crow.name = 'Western Â· cemetery crow';
  stage.add(crow);
  const body = new T.MeshStandardMaterial({color: 0x242431, roughness: .82});
  const wing = new T.MeshStandardMaterial({color: 0x242937, roughness: .87, side: T.DoubleSide});
  const beak = new T.MeshStandardMaterial({color: 0x423631, roughness: .7});
  const eye = new T.MeshBasicMaterial({color: 0x8c6751});
  const oval = new T.IcosahedronGeometry(1, 1);
  const piece = (parent, material, pos, size, geometry = oval) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(...pos);
    mesh.scale.set(...size);
    parent.add(mesh);
    return mesh;
  };
  const shoulder = new T.Group();
  shoulder.position.y = .068;
  crow.add(shoulder);
  piece(shoulder, body, [0,.043,0], [.143,.073,.071]).rotation.z = .25;
  piece(shoulder, wing, [-.117,.014,0], [.142,.015,.052]).rotation.z = .15;
  const head = new T.Group();
  head.position.set(.083, .103, 0);
  shoulder.add(head);
  piece(head, body, [.007,.018,0], [.057,.052,.052]);
  piece(head, beak, [.061,.009,0], [.024,.073,.023], new T.ConeGeometry(1,1,5)).rotation.z = -1.66;
  const wings = [-1, 1].map(side => {
    piece(head, eye, [.026,.023,side * .044], [.006,.006,.004]);
    piece(shoulder, beak, [-.012,-.024,side * .023], [.008,.045,.007]).rotation.z = -.1;
    piece(shoulder, beak, [.018,-.057,side * .023], [.030,.006,.008]);
    const pivot = new T.Group();
    pivot.position.set(.018,.060,side * .047);
    shoulder.add(pivot);
    const primaries = [[.014,.003,.021], [.008,.015,.13], [-.033,.008,.205], [-.105,0,.256],
      [-.093,0,.213], [-.135,-.006,.238], [-.122,0,.192], [-.164,0,.198], [-.169,0,.137], [-.119,0,.112], [-.097,0,.045]];
    const geometry = new T.BufferGeometry();
    const vertices = [-.067, .017, side * .097];
    for (const [x,y,z] of primaries) vertices.push(x, y, side * z);
    const indices = [];
    for (let i = 1; i <= primaries.length; i++) indices.push(0, i, i % primaries.length + 1);
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    pivot.add(new T.Mesh(geometry, wing));
    return pivot;
  });
  return (t, fire, smoothstep) => {
    const flight = Math.max(0, t - fire - .16);
    crow.visible = flight < 3.25;
    if (!crow.visible) return;
    const spread = smoothstep(flight, 0, .14);
    const bank = Math.sin(flight * 3);
    crow.position.set(6.17 - flight * (.89 + .31 * flight),
      .958 + flight * (.89 + .17 * bank), 1.485 - .21 * flight);
    const headTurn = .22 + .25 * Math.sin(t * 1.19) + .16 * Math.sin(t * 2.23);
    crow.rotation.set(.06 * spread * bank, -.62 + (Math.PI + .81) * spread, .21 * spread);
    head.rotation.y = headTurn * (1 - spread);
    head.rotation.z = -.30 * smoothstep(t % 6.15, 4.2, 4.62) * (1 - smoothstep(t % 6.15, 4.66, 5.26));
    shoulder.position.y = .068 + .012 * spread * Math.sin(flight * 19.0);
    wings.forEach((pivot, i) => {
      const side = i * 2 - 1;
      const stroke = Math.sin(flight * 20 - .54);
      pivot.rotation.x = side * (.46 * (1 - spread) + spread * (.19 + .88 * stroke));
      pivot.rotation.y = side * (-1.11 * (1 - spread) + .11 * spread * stroke);
    });
  };
}

export function createWesternEnvironment(T, stage, floor, map) {
  const sun = new T.DirectionalLight(0xffb46a, 3.3);
  sun.position.set(-shadowSlope.x, 1, -shadowSlope.z);
  const fill = new T.HemisphereLight(0xe1e4ff, 0x956c64, 1.38);
  const flashLight = new T.PointLight(0xffc274, 0, 2.55);
  stage.add(sun, sun.target, fill, flashLight);
  const flashPosition = {value: new T.Vector3()}, flashStrength = {value: 0};
  const shadowPoint = new T.Vector3(), shadowCards = [];
  const stageInverse = new T.Matrix4(), shadowTransform = new T.Matrix4();
  const wind = makeParticles(T, stage);
  const weed = new T.Group();
  const rollTumbleweed = makeTumbleweed(T, stage, floor, map, weed);
  const flyCrow = makeCrow(T, stage);
  const {smoothstep} = T.MathUtils;
  const dusk = new T.Color(0xe7a069), gold = new T.Color(0xffcd8b), smoke = new T.Color(0xa69b86);
  const ember = new T.Color(0xffac50).multiplyScalar(1.45);
  const flashWhite = new T.Color(0xffe9bd).multiplyScalar(2.4);

  function addPortrait(actor, portraits) {
    const card = actor.face.guest.children[0];
    // An unlit portrait still responds to the warm key and the brief muzzle light.
    const side = {value: Math.sign(actor.face.guest.scale.x)};
    card.material.customProgramCacheKey = () => 'western-portrait-lighting';
    card.material.onBeforeCompile = shader => {
      shader.uniforms.westernFlash = flashStrength;
      shader.uniforms.westernMuzzle = flashPosition;
      shader.uniforms.westernSide = side;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `
        #include <common>
        varying vec3 vWesternPosition;
      `).replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vWesternPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
        #include <common>
        varying vec3 vWesternPosition;
        uniform vec3 westernMuzzle;
        uniform float westernFlash, westernSide;
      `).replace('#include <map_fragment>', `
        #include <map_fragment>
        vec2 offset = vec2(-0.010 * westernSide, 0.013);
        float coverage = texture2D(map, vMapUv + offset).a;
        float rim = max(0.0, diffuseColor.a - coverage);
        float key = smoothstep(0.0, 0.94, vMapUv.y + 0.17 * westernSide * (0.5 - vMapUv.x));
        diffuseColor.rgb *= mix(vec3(0.82, 0.84, 0.92), vec3(1.07, 0.98, 0.88), key);
        diffuseColor.rgb += vec3(0.50, 0.26, 0.065) * rim;
        vec3 fromMuzzle = vWesternPosition - westernMuzzle;
        float flash = westernFlash * exp(-1.4 * dot(fromMuzzle, fromMuzzle));
        diffuseColor.rgb = diffuseColor.rgb * (1.0 + 0.49 * flash) + flash * vec3(0.19, 0.097, 0.032);
      `);
      sharpenPortrait(shader, actor);
    };
    const geometry = card.geometry.clone();
    geometry.attributes.position.setUsage(T.DynamicDrawUsage);
    const material = new T.MeshBasicMaterial({
      map: actor.face.texture, color: 0x423847, side: T.DoubleSide, transparent: true, depthWrite: false, opacity: .46,
    });
    material.customProgramCacheKey = () => 'western-projected-portrait-shadow';
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        vec2 offset = vec2(0.022, 0.023);
        float coverage = texture2D(map, vMapUv).a * 0.36;
        coverage += texture2D(map, vMapUv + offset).a * 0.16;
        coverage += texture2D(map, vMapUv - offset).a * 0.16;
        coverage += texture2D(map, vMapUv + vec2(offset.x, -offset.y)).a * 0.16;
        coverage += texture2D(map, vMapUv + vec2(-offset.x, offset.y)).a * 0.16;
        diffuseColor.a *= coverage;
      `);
    };
    const shadow = new T.Mesh(geometry, material);
    shadow.name = 'Western Â· projected portrait shadow';
    shadow.frustumCulled = false;
    shadow.renderOrder = 1;
    portraits.add(shadow);
    shadowCards.push({card, target: geometry.attributes.position});
  }

  function addImpact(t, time, position, spread, strength) {
    const age = t - time;
    if (age < 0 || age > .87) return;
    for (let i = 0; i < 9; i++) {
      const u = age - i * .011;
      if (u < 0) continue;
      const angle = i * 2.399963, radius = spread * (.08 + u * (.84 + .076 * i));
      const height = Math.max(0, u * (1 - .99 * u));
      wind.set(position.x + Math.cos(angle) * radius, floor + .021 + height * (.24 + .022 * i),
        position.z + Math.sin(angle) * radius, .10 + radius * .79, .07 + radius * .41, angle, dusk,
        strength * smoothstep(u, 0, .08) * (1 - smoothstep(u, .14, .82)), true, i * 4.13 + u * .58);
    }
  }

  function frame(t, {fire, shotOrigin, liveMuzzle, actors, winner, gunContact, hatContact, bodyContact}) {
    stage.updateWorldMatrix(true, false);
    stageInverse.copy(stage.matrixWorld).invert();
    for (const {card, target} of shadowCards) {
      const corners = card.geometry.attributes.position;
      card.updateWorldMatrix(true, false);
      shadowTransform.multiplyMatrices(stageInverse, card.matrixWorld);
      for (let i = 0; i < corners.count; i++) {
        shadowPoint.fromBufferAttribute(corners, i).applyMatrix4(shadowTransform);
        const height = shadowPoint.y - floor;
        target.setXYZ(i, shadowPoint.x + shadowSlope.x * height, floor + .0025,
          shadowPoint.z + shadowSlope.z * height);
      }
      target.needsUpdate = true;
    }

    const weed = rollTumbleweed(t);
    flyCrow(t, fire, smoothstep);
    const shot = t - fire;
    const direction = actors[winner].dir;
    const flash = shot >= 0 ? 1 - smoothstep(shot, .035, .123) : 0;
    flashLight.position.copy(liveMuzzle);
    flashPosition.value.copy(liveMuzzle).applyMatrix4(stage.matrixWorld);
    flashLight.intensity = 7.4 * flash ** 1.65;
    flashStrength.value = flash;

    // The same pulses carry ground wisps, airborne grit and seed fragments.
    const gust = .5 + .5 * Math.sin(t * 1.31 + 1.7 * Math.sin(t * .43));
    const drift = t * .87 - .28 * Math.cos(t * 1.31) - .21 * Math.cos(t * .54);
    const veil = t >= 43 && t < 59 ? .55 : 1;
    for (let i = 0; i < 144; i++) {
      const bank = i < 17, grit = i >= 17 && i < 56;
      const seed = i * 1.61803399;
      const height = .5 + .5 * Math.sin(i * 7.21 + t * .69 + Math.sin(seed + t * .83));
      const x = 4.6 + (seed * 3.93 + drift * (.69 + (i * .293) % .76)) % 9.6;
      const z = bank || grit ? 1.47 + (i * 1.73) % 2.53 : 1.35 + (i * 1.48) % 2.28;
      const edge = smoothstep(x,4.6,6.5) * (1 - smoothstep(x,12.5,14.2));
      const alpha = edge * (.36 + .64 * gust) * veil;
      if (bank) {
        wind.set(x, floor + .045 + height * (.095 + .14 * gust), z,
          1.28 + .74 * height, .12 + .31 * height, -.063 + .054 * Math.sin(seed+t),
          gold, alpha * .285, true, seed + t * .31);
      } else {
        const y = floor + .025 + (grit ? .22 : 1.86) * height;
        const size = .009 + .013 * ((i * .39) % 1);
        wind.set(x, y, z, size * (grit ? 2.5 : 1.17), size * .82, -.13 + .28 * Math.cos(seed+t),
          i % 3 ? gold : dusk, alpha * (.54 + .36 * height));
      }
    }
    for (let i = 0; i < 39; i++) {
      const low = i < 11;
      const x = 5.6 + (i * 1.77 + t * (low ? .46 : .32)) % 8.4;
      const y = low ? floor + .09 + .035 * Math.sin(t * .8 + i * 3.1) : .50 + .72 * (1 + Math.sin(i * 7.1 + t * .68));
      const z = low ? 2 + (i * .419) % 2.2 : 1.23 + (i * 1.576) % 1.45;
      const opacity = (.40 + .60 * Math.sin(t * .61 + i * 4.23) ** 2) * (low ? .20 : .43);
      wind.set(x, y, z, low ? 1.34 : .014, low ? .16 : .012, low ? -.045 : 0, low ? dusk : gold,
        opacity, low, i * 6.23 + t * .12);
    }
    if (weed) {
      for (let i = 0; i < 4; i++) {
        wind.set(weed.x - .15 - i * .17, floor + .055, weed.z - i * .016, .37 + i * .16, .11 + i * .022,
          .03, gold, .31 - i * .052, true, i * 2.71 + t * .81);
      }
    }
    // Muzzle smoke drifts with the same sideways wind as the sand.
    for (let i = 0; i < 13; i++) {
      const u = shot - i * .022;
      if (u < 0 || u > 3.65) continue;
      const spread = 1 - Math.exp(-u * 4.1);
      wind.set(shotOrigin.x + direction * (.31 * spread + .084 * Math.sin(i * 4.2) * spread) + .22 * u,
        shotOrigin.y + .23 * u + .068 * Math.cos(i * 4.3) * spread, shotOrigin.z - .20 * u + i * .005,
        .105 + u * .27, .088 + u * .21, .17 + i * .54, smoke,
        .35 * smoothstep(u, 0, .072) * (1 - smoothstep(u, .17, 3.65)), true, i * 5.39 + u * .68);
    }
    if (flash > 0) {
      // The flame rides the rising barrel. Smoke stays on the discharge line.
      const angle = actors[winner].gun.rotation.z;
      const dx = direction * Math.cos(angle), dy = direction * Math.sin(angle);
      const {x, y, z} = liveMuzzle;
      wind.set(x + .15 * dx, y + .15 * dy, z + .014, .56, .23, angle, ember, .94 * flash);
      wind.set(x + .058 * dx, y + .058 * dy, z + .018, .29, .092, angle, flashWhite, flash);
    }
    const loser = actors[1 - winner];
    addImpact(t, gunContact, loser.gun.position, .44, .41);
    if (loser.hat.visible) addImpact(t, hatContact, loser.hat.position, .57, .37);
    addImpact(t, bodyContact, loser.face.guest.position, 1.08, .62);
    wind.upload();
    return flash;
  }

  return {addPortrait, frame, weed};
}
