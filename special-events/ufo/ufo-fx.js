// Alien Abduction's light is composited into the auditorium's existing HDR pass.
function roomLight(T, root, uniforms) {
  const variants = new Map(), meshes = [];
  const output = 'gl_FragColor=vec4(rgb,alpha);';
  const project = 'gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);';
  for (const name of ['Static', 'Seats']) {
    root.getObjectByName(name)?.traverse(object => {
      if (!object.isMesh) return;
      const original = object.material;
      const apply = source => {
        if (!source.isShaderMaterial || !source.vertexShader.includes(project) ||
            !source.fragmentShader.includes(output)) return source;
        if (variants.has(source)) return variants.get(source);
        const material = source.clone();
        // The room continues to own and update its bake textures and light uniforms.
        material.uniforms = {...source.uniforms, ...uniforms};
        material.onBeforeCompile = source.onBeforeCompile;
        material.customProgramCacheKey = source.customProgramCacheKey;
        material.vertexShader = /* glsl */ `
          uniform mat4 ufoWorldToRoom;
          varying vec3 ufoRoomPoint;
        ` + material.vertexShader.replace(project, /* glsl */ `
          ufoRoomPoint = (ufoWorldToRoom * modelMatrix * vec4(point, 1.)).xyz;
          ${project}
        `);
        material.fragmentShader = /* glsl */ `
          uniform float ufoDark, ufoScan, ufoBeam, ufoLift;
          uniform vec3 ufoSpot;
          varying vec3 ufoRoomPoint;
        ` + material.fragmentShader.replace(output, /* glsl */ `
          if (ufoDark + ufoScan + ufoBeam > 0.) {
            rgb *= mix(vec3(1.), vec3(.27, .36, .48), ufoDark);
            vec3 offset = ufoRoomPoint - ufoSpot;
            vec2 footprint = offset.xz * vec2(1., 1.18);
            float radius2 = dot(footprint, footprint);
            float atSeat = smoothstep(-.7, -.23, offset.y) *
                           (1. - smoothstep(.62, 1.32, offset.y));
            float pilotPool = exp(-6.4 * radius2);
            float mainPool = .84 * exp(-2.7 * radius2) + .16 * exp(-.98 * radius2);
            // The cushion receives the shadow only while the emote is near it.
            vec2 contact = (offset.xz - vec2(0., .04)) * vec2(1., 1.25);
            float shadow = exp(-dot(contact, contact) * mix(20., 9., ufoLift));
            shadow *= (1. - smoothstep(.22, .65, abs(offset.y - .29))) *
                      (1. - ufoLift) * ufoBeam;
            vec3 reflected = clamp(rgb * 2., 0., 1.);
            rgb *= 1. - .38 * shadow;
            rgb += atSeat * (1. - .75 * shadow) * (
              ufoScan * pilotPool * vec3(.024, .14, .11) +
              ufoBeam * mainPool * (vec3(.025, .18, .113) + reflected * vec3(.03, .16, .09))
            );
          }
          ${output}
        `);
        variants.set(source, material);
        return material;
      };
      const sources = [original].flat(), lit = sources.map(apply);
      if (lit.some((material, i) => material !== sources[i])) {
        meshes.push({object, original, lit: Array.isArray(original) ? lit : lit[0]});
      }
    });
  }
  return {
    warm(compile) {
      const copies = new T.Group();
      for (const {object, lit} of meshes) {
        const copy = object.clone(false);
        copy.material = lit;
        copies.add(copy);
      }
      return compile(copies);
    },
    show() {
      for (const {object, original, lit} of meshes) {
        if (object.material === original) object.material = lit;
      }
    },
    hide() {
      for (const {object, original, lit} of meshes) {
        if (object.material === lit) object.material = original;
      }
    },
    dispose() {
      for (const material of variants.values()) material.dispose();
      variants.clear();
      meshes.length = 0;
    }
  };
}

export function createFX(T, root, rig) {
  const uniforms = {
    ufoWorldToRoom: {value: new T.Matrix4()},
    ufoSpot: {value: new T.Vector3()},
    ufoDark: {value: 0},
    ufoScan: {value: 0},
    ufoBeam: {value: 0},
    ufoLift: {value: 0}
  };
  const room = roomLight(T, root, uniforms);
  const time = {value: 0};
  const scan = uniforms.ufoScan;
  const beam = uniforms.ufoBeam;
  // Preserve the destination alpha used by the auditorium's bloom and background.
  const additive = {
    transparent: true, depthWrite: false, toneMapped: false,
    blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor,
    blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor
  };
  const coneMaterial = new T.ShaderMaterial({
    ...additive,
    uniforms: {time, scan, beam},
    vertexShader: /* glsl */ `
      varying vec3 positionInView, normalInView;
      varying vec2 beamUV;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        positionInView = view.xyz;
        normalInView = normalMatrix * normal;
        beamUV = uv;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float time, scan, beam;
      varying vec3 positionInView, normalInView;
      varying vec2 beamUV;
      void main() {
        vec3 view = isOrthographic ? vec3(0., 0., 1.) : normalize(-positionInView);
        float chord = clamp(dot(normalize(normalInView), view), 0., 1.);
        float height = beamUV.y;
        float ends = smoothstep(0., .16, height) * (1. - smoothstep(.94, 1., height));
        float density = smoothstep(.025, .87, chord) * ends;
        float drift = .89 + .08 * sin(18. * height - 2.9 * time + sin(beamUV.x * 12.56637))
                          + .04 * sin(41. * height + 1.3 * time);
        float filament = pow(chord, 7.) * (.48 + .52 * height);
        vec3 tint = mix(vec3(.23, .86, .71), vec3(.31, 1.15, .79), beam / max(.001, scan + beam));
        gl_FragColor = vec4(tint, density * drift * (.073 * scan + beam * (.14 + .085 * filament)));
      }
    `
  });
  const volume = new T.Mesh(new T.CylinderGeometry(.23, .88, 1, 48, 1, true), coneMaterial);
  volume.name = 'Alien light shaft';

  const seeds = new Float32Array(32 * 3);
  for (let i = 0; i < seeds.length / 3; i++) {
    seeds[i * 3] = (i * .618033989) % 1;
    seeds[i * 3 + 1] = (i * .754877666) % 1;
    seeds[i * 3 + 2] = (i * .414213562) % 1;
  }
  const dustGeometry = new T.BufferGeometry();
  dustGeometry.setAttribute('position', new T.BufferAttribute(seeds, 3));
  const dustMaterial = new T.ShaderMaterial({
    ...additive,
    uniforms: {time, scan, beam},
    vertexShader: /* glsl */ `
      uniform float time, scan, beam;
      varying float brightness;
      void main() {
        float phase = fract(position.x + time * (.10 + position.z * .095));
        float angle = position.y * 6.283185 + time * (.19 + .21 * position.z);
        float radius = mix(.88, .23, phase) * (.12 + .71 * sqrt(position.z));
        vec3 p = vec3(radius * cos(angle), phase - .5, radius * sin(angle));
        vec4 view = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp((7. + 9. * position.z) / max(1.4, -view.z), 1.25, 4.);
        float fade = smoothstep(.04, .22, phase) * (1. - smoothstep(.82, .99, phase));
        brightness = fade * (.23 + .55 * position.z) * (beam + .16 * scan);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float brightness;
      void main() {
        vec2 p = gl_PointCoord * 2. - 1.;
        float coverage = 1. - smoothstep(.02, 1., dot(p, p));
        gl_FragColor = vec4(.51, 1.03, .76, brightness * coverage);
      }
    `
  });
  const dust = new T.Points(dustGeometry, dustMaterial);
  dust.name = 'Alien light dust';
  dust.frustumCulled = false;

  const light = new T.Group();
  light.add(volume, dust);
  light.visible = false;
  rig.add(light);
  const direction = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);

  function frame(t, source, spot, scanAmount, beamAmount, dark, lift) {
    time.value = t;
    scan.value = scanAmount;
    beam.value = beamAmount;
    uniforms.ufoDark.value = dark;
    uniforms.ufoLift.value = lift;
    uniforms.ufoSpot.value.copy(spot);
    uniforms.ufoWorldToRoom.value.copy(root.matrixWorld).invert();

    direction.subVectors(source, spot);
    const length = direction.length();
    light.visible = scanAmount + beamAmount > .001 && length > .04;
    if (!light.visible) return;

    const spread = T.MathUtils.lerp(.57, 1, beamAmount / (scanAmount + beamAmount));
    light.position.copy(source).lerp(spot, .5);
    light.quaternion.setFromUnitVectors(up, direction.multiplyScalar(1 / length));
    light.scale.set(spread, length, spread);
  }

  function close() {
    room.hide();
    light.visible = false;
    scan.value = beam.value = uniforms.ufoDark.value = uniforms.ufoLift.value = 0;
  }

  return {frame, close, show: room.show, warm: room.warm, dispose: room.dispose};
}
