const EDGE_PADDING = 1.36;

const vertexShader = `
  varying vec2 imageUv;
  void main() {
    imageUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const edgeShader = `
  uniform sampler2D portrait;
  uniform vec3 tint;
  varying vec2 imageUv;

  float outline(vec2 p) {
    return texture2D(portrait, clamp(p, .002, .998)).a
      * step(0., p.x) * step(p.x, 1.) * step(0., p.y) * step(p.y, 1.);
  }

  void main() {
    // Defocus the live portrait before blending its contour into the room.
    vec2 p = (imageUv - .5) * ${EDGE_PADDING} + .5;
    vec2 offset = vec2(.083, 0.);
    float alpha = outline(p) * .14;
    for (int i = 0; i < 8; i++) {
      offset = mat2(.7071, .7071, -.7071, .7071) * offset;
      alpha += outline(p + offset) * .1075;
    }
    float edge = sin(3.14159 * smoothstep(.05, .80, alpha));
    gl_FragColor = vec4(tint * (.30 + edge * .84), alpha * .98);
  }
`;

const cymbalShader = `
  varying vec2 imageUv;
  void main() {
    vec2 p = 2. * imageUv - 1.;
    float radius = length(p);
    float shape = 1. - smoothstep(.82, 1., radius);
    float shoulder = exp(-13. * abs(radius - .73));
    float lamp = exp(-4. * pow(p.x + .16, 2.));
    vec3 brass = vec3(.43, .21, .068) * (.25 + .50 * lamp + .62 * shoulder);
    gl_FragColor = vec4(brass, shape * .92);
  }
`;

const conductorReverses = new Set([1, 3, 5, 7, 9, 11, 13, 19, 21, 23, 25]);
const kitReverses = new Set([2, 4, 6, 8, 10, 12]);
const silenceReverses = new Set([19, 21, 23]);
const drummerReactions = new Set([18, 20, 22, 24]);

export function createOpening(T, scene, cast) {
  const {student, teacher} = cast;
  const stage = new T.Group();
  stage.name = 'Foreground on the podium and kit axes';
  scene.add(stage);
  const plane = new T.PlaneGeometry();
  function foreground(fragmentShader, uniforms = {}) {
    const object = new T.Mesh(plane, new T.ShaderMaterial({
      vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false
    }));
    object.visible = false;
    stage.add(object);
    return object;
  }
  function portraitEdge(actor, tint) {
    return foreground(edgeShader, {
      portrait: {value: actor.children[0].material.map},
      tint: {value: new T.Color(tint)}
    });
  }
  const drummerEdge = portraitEdge(student, 0x82563b);
  const conductorEdge = portraitEdge(teacher, 0x644637);
  const cymbal = foreground(cymbalShader);
  const baton = new T.Mesh(
    new T.CylinderGeometry(.004, .008, 1, 10),
    new T.MeshBasicMaterial({color: 0x9a683b, transparent: true, opacity: .68, depthWrite: false})
  );
  stage.add(baton);
  baton.visible = false;

  // A low wall practical stays in the set's bay as the framing moves past it.
  const practical = new T.Group();
  practical.position.set(-.64, 1.93, 6.86);
  const brass = new T.MeshStandardMaterial({
    color: 0x654224, metalness: .59, roughness: .44
  });
  const globe = new T.Mesh(
    new T.SphereGeometry(.073, 20, 12),
    new T.MeshStandardMaterial({
      color: 0x957247, emissive: 0xffad4e, emissiveIntensity: 1.75, roughness: .34
    })
  );
  globe.scale.set(.64, 1.06, .68);
  const mount = new T.Mesh(
    new T.CylinderGeometry(.091, .098, .038, 24), brass
  );
  mount.rotateX(Math.PI * .5);
  mount.position.z = .078;
  const cap = new T.Mesh(new T.CylinderGeometry(.048, .032, .029, 20), brass);
  cap.position.set(0, -.071, -.004);
  const crest = new T.Mesh(new T.SphereGeometry(.023, 14, 10), brass);
  crest.position.set(0, .073, -.004);
  const halo = new T.Mesh(plane, new T.ShaderMaterial({
    vertexShader,
    fragmentShader: `
      varying vec2 imageUv;
      void main() {
        float d = length((imageUv - .5) * 2.);
        float glow = exp(-8. * d * d) * (1. - smoothstep(.67, 1., d));
        gl_FragColor = vec4(.77, .28, .06, glow * .24);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide
  }));
  halo.position.z = .107;
  halo.scale.set(.78, .84, 1);
  const glow = new T.PointLight(0xffa251, 0, 1.18, 2);
  glow.position.copy(practical.position);
  glow.position.z -= .10;
  practical.add(halo, mount, globe, cap, crest);
  stage.add(practical, glow);
  practical.visible = false;

  const {lerp, smoothstep, degToRad} = T.MathUtils;
  const target = new T.Vector3();
  const local = new T.Vector3();
  const right = new T.Vector3();
  const oldAngle = new T.Quaternion();
  const reframe = new T.Quaternion();
  function focusOn(camera, actor) {
    camera.focus = -local.copy(actor.position).applyMatrix4(camera.matrixWorldInverse).z;
  }
  function frameActor(camera, actor, x, y, fov) {
    camera.fov = fov;
    target.copy(actor.position);
    right.copy(camera.position).sub(target);
    const height = right.length() * Math.tan(degToRad(fov * .5));
    right.crossVectors(camera.up, right).normalize();
    target.addScaledVector(right, -x * height * camera.aspect);
    target.y -= y * height;
    camera.lookAt(target);
  }
  function place(camera, mesh, depth, x, y, w, h, roll = 0) {
    const halfHeight = depth * Math.tan(degToRad(camera.fov * .5));
    const halfWidth = camera.aspect * halfHeight;
    mesh.visible = true;
    mesh.position.set(x * halfWidth, y * halfHeight, -depth)
      .applyQuaternion(camera.quaternion).add(camera.position);
    mesh.quaternion.copy(camera.quaternion);
    mesh.rotateZ(roll);
    mesh.scale.set(w * halfWidth, h * halfHeight, 1);
  }
  function placeEdge(camera, mesh, actor, depth, inside, y, height, roll) {
    const {x, y: scaleY} = actor.children[0].scale;
    const width = height * Math.abs(x / scaleY) / camera.aspect;
    const center = inside + Math.sign(inside) * width / (2 * EDGE_PADDING);
    place(camera, mesh, depth, center, y, width, height, roll);
  }

  return function opening(camera, n, t, u) {
    drummerEdge.visible = conductorEdge.visible = cymbal.visible = baton.visible = practical.visible = false;
    glow.intensity = 0;
    if (n < 1 || n > 25) return;
    oldAngle.copy(camera.quaternion);
    const engage = smoothstep(u, .07, .91);
    let focus = null;
    if (conductorReverses.has(n)) {
      const first = n === 1 || n === 3;
      const hold = silenceReverses.has(n);
      if (n === 25) {
        // Give backward, preserving the feel of the podium covering real ground.
        camera.position.z -= .30 * smoothstep(u, .48, 1);
        frameActor(camera, teacher, lerp(-.25, -.10, engage), -.015, lerp(10.9, 28, engage * engage));
      } else if (n === 13) {
        frameActor(camera, teacher, -.45, .015, lerp(13.5, 17.9, smoothstep(u, .63, 1)));
      } else if (hold) {
        frameActor(camera, teacher, -.20, .13, 13.6);
      } else {
        if (n === 11) camera.position.x += .24 * engage;
        frameActor(camera, teacher, first ? -.36 : n === 11 ? -.37 - .11 * engage : -.40,
          first ? .16 : .11, first ? 11.75 : n === 11 ? 14.05 : 13.45);
      }
      camera.userData.stop = 1.05;
      focus = teacher;
      practical.visible = n !== 25;
      placeEdge(camera, drummerEdge, student, .61, n === 11 ? lerp(.66, .47, engage) : .52,
        -.19, 2.75, -.13);
      if (first || hold || n === 13) {
        place(camera, cymbal, .48, hold || n === 13 ? -.94 : -.27,
          hold || n === 13 ? -1.13 : -1.20, hold || n === 13 ? 1.03 : 1.45,
          hold || n === 13 ? .72 : .77, .055);
      }
    } else if (kitReverses.has(n)) {
      const moving = n === 10 ? .06 * engage : 0;
      camera.position.set(.60 - moving, 1.64, 3.84);
      frameActor(camera, student, -.28 + moving, .20, 17.9);
      camera.userData.stop = .92;
      focus = student;
      if (n === 6 || n === 8 || n === 10) {
        placeEdge(camera, conductorEdge, teacher, .65, n === 10 ? lerp(-.73, -.43, engage) : -.67,
          -.24, 2.52, .19);
      }
      if (n === 8) {
        const sweep = smoothstep(u, .28, .70);
        if (sweep > 0 && sweep < 1) place(camera, baton, .94, lerp(-1.24, -.69, sweep),
          -.51 - .60 * sweep, 1, .13, lerp(-.74, -1.76, sweep));
      }
    } else if (n === 14) {
      const windup = smoothstep(t, 38.63, 39.106);
      camera.position.set(8.07 - .39 * windup, 1.43, -.48);
      camera.lookAt(.39, 1.30 + .10 * windup, 2.20 - .38 * windup);
      camera.fov = 22.7;
      camera.userData.stop = 1.92;
      camera.focus = 7.65;
    } else if (n === 15) {
      // Start behind the release plane, then move in as the chair clears the kit.
      const advance = smoothstep(t, 39.24, 39.76);
      const drop = smoothstep(t, 39.46, 39.913);
      camera.position.set(lerp(1.26, .46, advance), lerp(2.10, 1.63, advance), lerp(5.82, 4.38, advance));
      camera.lookAt(.38 - .65 * drop, 1.58 - .62 * drop, -.33);
      camera.fov = lerp(25.4, 23.8, advance);
      camera.focus = lerp(4.15, 5.52, drop);
      camera.userData.stop = 1.62;
    } else if (n === 16) {
      frameActor(camera, cast.anchors.get('Band 03'), .10, .10, 13.12);
      focus = cast.anchors.get('Band 03');
    } else if (n === 17) {
      frameActor(camera, teacher, -.17, .12, 14.6);
      focus = teacher;
      practical.visible = true;
      place(camera, cymbal, .48, -1.06, -1.24, .96, .73, .16);
    } else if (drummerReactions.has(n)) {
      camera.position.set(1.28, 1.41, 1.92);
      if (n === 18) {
        const rise = smoothstep(u, .11, .65);
        student.position.y -= .12 * (1 - rise);
        camera.lookAt(-.32, 1.18, .18);
        camera.fov = 14;
      } else {
        const margin = n === 24 ? lerp(.36, .45, engage) : .38;
        frameActor(camera, student, margin, .10, 12.4);
      }
      camera.userData.stop = .91;
      focus = student;
    }

    // The cast faces were aligned before this camera adjustment. Keep their
    // local oblique turns while preserving the newly authored lens angle.
    reframe.copy(camera.quaternion).multiply(oldAngle.invert());
    for (const actor of cast.anchors.values()) actor.quaternion.premultiply(reframe);
    if (practical.visible) glow.intensity = .41;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (focus) focusOn(camera, focus);
  };
}
