// Shade the modeled surfaces in world space so the camera can defocus them
// at their actual distances from the lens.
function shadeSurface(material, key, fragment) {
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.vertexShader = 'varying vec3 vRoomPosition;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      'vRoomPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>'
    );
    shader.fragmentShader = 'varying vec3 vRoomPosition;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `${fragment}\n#include <opaque_fragment>`
    );
  };
  material.customProgramCacheKey = () => `whiplash-room-${key}`;
  material.needsUpdate = true;
}

const floorFinish = /* glsl */`
  vec2 boards = vRoomPosition.xz;
  vec2 aisle = (boards - vec2(.36, 3.21)) / vec2(3.9, 1.64);
  vec2 rhythm = (boards - vec2(.26, -.22)) / vec2(2.36, 1.62);
  float keyPool = exp(-dot(aisle, aisle)) + .51 * exp(-dot(rhythm, rhythm));
  float edge = smoothstep(0., .83, min(boards.x + 3.7, min(boards.y + 5.2, 7.1 - boards.y)));
  outgoingLight *= (.48 + .47 * min(1., keyPool)) * (.74 + .26 * edge);

  // Trace the reflected sight line to the practicals. The streak moves with
  // the view and breaks up across the board grain of the used varnish.
  vec2 sight = boards - cameraPosition.xz;
  float rise = max(.26, cameraPosition.y - vRoomPosition.y);
  vec2 reflected = boards + sight * ((2.60 - vRoomPosition.y) / rise);
  vec2 a = (reflected - vec2(-3.49, 6.02)) / vec2(2.05, .43);
  vec2 b = (reflected - vec2(-3.49, 2.71)) / vec2(1.62, .39);
  vec2 c = (reflected - vec2(-3.49, -.58)) / vec2(1.22, .38);
  float sheen = .78 * exp(-dot(a, a)) + exp(-dot(b, b)) + .51 * exp(-dot(c, c));
  float grazing = smoothstep(.38, .96, length(sight) / length(vec3(sight, rise)));
  float worn = .58 + .28 * cos(42.2 * boards.x) + .10 * sin(123. * boards.x + 14. * boards.y);
  outgoingLight += vec3(.126, .050, .013) * sheen * (.40 + .60 * grazing) * worn * edge;
`;

const wallFinish = /* glsl */`
  vec2 wallPoint = vRoomPosition.xz;
  float corner = smoothstep(.22, 1.40, min(wallPoint.y + 5.2, 7.1 - wallPoint.y));
  float height = smoothstep(.12, 2.65, vRoomPosition.y);
  float sockets = .81 + .19 * cos(1.93 * (wallPoint.y - 2.71));
  float west = 1. - smoothstep(.4, .91, wallPoint.x + 3.7);
  outgoingLight *= (.59 + .19 * corner + .09 * height) * mix(.93, sockets, west);
`;

const patchVertex = /* glsl */`
  varying vec2 vPatch;
  varying vec3 vStrength;
  void main() {
    vPatch = uv * 2. - 1.;
    vStrength = vec3(1.);
    vec4 p = vec4(position, 1.);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vStrength = instanceColor;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * p;
  }
`;

function roomPatch(T, fragment, blending) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending,
    vertexShader: patchVertex,
    fragmentShader: `varying vec2 vPatch; varying vec3 vStrength;\n${fragment}`
  });
}

function sconceGlow(T, group, plane, objects) {
  const sconces = [...objects].filter(([name]) => /^Room \| Sconce [ENWS][1-3]/.test(name));
  const material = roomPatch(T, /* glsl */`
    void main() {
      float d = dot(vPatch, vPatch);
      float rim = 1. - smoothstep(.66, 1., d);
      float glow = (exp(-12. * d) * .57 + exp(-4.8 * d) * .112) * rim;
      gl_FragColor = vec4(vec3(1., .409, .109), glow);
    }
  `, T.AdditiveBlending);
  const halo = new T.InstancedMesh(plane, material, sconces.length);
  halo.name = 'Sconce diffuser bloom';
  const patch = new T.Object3D();
  const intoRoom = new T.Vector3();
  const front = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
  sconces.forEach(([, sconce], i) => {
    sconce.getWorldPosition(patch.position);
    sconce.getWorldQuaternion(patch.quaternion);
    patch.position.add(intoRoom.set(0, .003, -.237).applyQuaternion(patch.quaternion));
    patch.quaternion.multiply(front);
    patch.scale.set(.48, .59, 1);
    patch.updateMatrix();
    halo.setMatrixAt(i, patch.matrix);
  });
  group.add(halo);
}

function floorShadows(T, group, plane, objects, cast) {
  const material = roomPatch(T, /* glsl */`
    void main() {
      float d = dot(vPatch, vPatch);
      float alpha = exp(-3.6 * d) * (1. - smoothstep(.30, 1., d));
      gl_FragColor = vec4(.009, .0035, .0025, vStrength.r * alpha);
    }
  `, T.NormalBlending);
  const floor = [
    [0, .003, .32, 2.45, 1.56, .43],
    [.11, .003, -.11, .82, .64, .46],
    [-3.22, .003, -2.27, .66, 1.91, .59],
    [3.96, .003, -2.89, 5.24, .71, .58],
    [1.29, .003, -.30, .61, .66, .51]
  ];
  const v = new T.Vector3();
  for (const [name, object] of objects) {
    if (!/^Room \| (?:(?:Sax|Trombone|Trumpet) (?:chair|chart) \d|(?:Drummer|Conductor) chart)$/.test(name)) continue;
    object.getWorldPosition(v);
    const chair = name.includes('chair');
    floor.push([v.x, v.y + .003, v.z, chair ? .70 : .58, chair ? .73 : .60, chair ? .51 : .47]);
  }
  const patches = new T.InstancedMesh(plane, material, floor.length + 1);
  patches.name = 'Floor contact shadows';
  patches.frustumCulled = false;
  patches.renderOrder = 1;
  patches.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(patches);
  const patch = new T.Object3D();
  patch.rotation.x = -Math.PI / 2;
  const shade = new T.Color();
  function place(index, x, y, z, width, height, opacity) {
    patch.position.set(x, y, z);
    patch.scale.set(width, height, 1);
    patch.updateMatrix();
    patches.setMatrixAt(index, patch.matrix);
    patches.setColorAt(index, shade.setRGB(opacity, opacity, opacity));
  }
  floor.forEach((entry, i) => place(i, ...entry));
  place(floor.length, 0, .004, 5.3, 1.13, .95, .52);
  return () => {
    const conductor = cast.teacher.position;
    place(floor.length, conductor.x, .004, conductor.z, 1.13, .95, cast.teacher.visible ? .52 : 0);
    patches.instanceMatrix.needsUpdate = true;
    patches.instanceColor.needsUpdate = true;
  };
}

export function dressRoom(T, scene, stage, objects, cast) {
  const used = new Set();
  stage.traverse(object => {
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material || used.has(material)) continue;
      used.add(material);
      if (/^Room \| (?:Oak plank|Board seams)/.test(material.name)) {
        material.roughness = .48;
        shadeSurface(material, 'varnish', floorFinish);
      }
      if (/^Room \| (?:Walnut |Burnished walnut|Black walnut|Smoke brown|Aged print|Print pigment)/.test(material.name)) {
        shadeSurface(material, 'walnut', wallFinish);
      }
      if (/^Room \| (?:Warm opal diffuser|Opal filament bloom)$/.test(material.name)) {
        material.emissive.setRGB(1., .58, .25);
        material.emissiveIntensity = 2.75;
      }
    }
  });

  const dressing = new T.Group();
  dressing.name = 'Rehearsal room lighting details';
  scene.add(dressing);
  const plane = new T.PlaneGeometry();
  sconceGlow(T, dressing, plane, objects);
  return floorShadows(T, dressing, plane, objects, cast);
}
