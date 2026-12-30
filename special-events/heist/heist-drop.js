const RELEASE = 46.05;
const CATCH = 49.52;
const RADIUS = .029;

export function createSweat(T, portrait) {
  const vertexShader = `
    uniform float tension;
    varying vec3 worldPosition;
    varying vec3 viewNormal;
    void main() {
      float crown = max(0.0, position.y / ${RADIUS});
      vec3 point = position;
      point.xz *= 1.0 - 0.62 * tension * crown;
      point.y *= 1.0 + 0.54 * tension * crown;
      worldPosition = (modelMatrix * vec4(point, 1.0)).xyz;
      viewNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
    }
  `;
  const fragmentShader = `
    varying vec3 worldPosition;
    varying vec3 viewNormal;

    // Sample the shapes of the vault's overhead diffusers in both the
    // reflected and transmitted directions. Their image inverts inside water.
    float diffuser(vec3 ray, vec3 light, vec2 shape) {
      vec3 offset = ray - normalize(light);
      return 1.0 - smoothstep(0.50, 1.0,
        max(abs(offset.x) / shape.x, abs(offset.z) / shape.y));
    }
    vec3 worldDirection(vec3 v) {
      return vec3(dot(v, viewMatrix[0].xyz), dot(v, viewMatrix[1].xyz),
                  dot(v, viewMatrix[2].xyz));
    }
    void main() {
      vec3 incident = normalize(mat3(viewMatrix) * (worldPosition - cameraPosition));
      vec3 normal = normalize(viewNormal);
      float facing = clamp(dot(-incident, normal), 0.0, 1.0);
      float fresnel = pow(1.0 - facing, 3.4);
      vec3 reflected = worldDirection(reflect(incident, normal));
      vec3 transmitted = worldDirection(refract(incident, normal, 0.752));
      float strip = diffuser(reflected, vec3(-.43, .68, .59), vec2(.25, .10));
      float edge = diffuser(reflected, vec3(.72, .43, .24), vec2(.09, .20));
      float floorLight = 1.0 - smoothstep(-.68, -.02, transmitted.y);
      float invert = diffuser(transmitted, vec3(.30, -.50, -.92), vec2(.15, .29));
      float darkEdge = smoothstep(.02, .44, fresnel);
      float metal = smoothstep(.14, .62, reflected.y);
      vec3 color = mix(vec3(.23, .45, .47), vec3(.022, .071, .094), darkEdge);
      color = mix(color, vec3(.64, .76, .74), .23 * floorLight);
      color += vec3(.23, .32, .35) * metal * darkEdge;
      color += vec3(.32, .45, .44) * invert;
      color += vec3(1.0, 1.07, 1.12) * strip;
      color += vec3(.39, .67, .73) * edge;
      float sparkle = 1.0-smoothstep(.115,.215,length(normal.xy-vec2(-.31,.44)));
      float caustic = (1.-smoothstep(.045,.17,abs(length(normal.xy)-.72)))*smoothstep(.05,.53,-normal.y);
      color = mix(color,vec3(.018,.23,.42),.38);
      color += vec3(.34,.85,1.)*caustic + vec3(1.5)*sparkle;
      color = mix(color,vec3(.009,.065,.12),smoothstep(.27,.83,fresnel));
      float alpha = min(1.0, .73 + sparkle + caustic + .66 * darkEdge + .75 * strip + .43 * edge + .34 * invert);
      gl_FragColor = vec4(color, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
  const material = new T.ShaderMaterial({
    uniforms: {tension: {value: 0}},
    vertexShader, fragmentShader, transparent: true, depthWrite: false,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(RADIUS, 48, 32), material);
  mesh.name = 'Perspiration bead';
  mesh.visible = false;

  const V = T.Vector3;
  const toSpot = (u, v) => new V(...portrait.surfacePoint(u, v), 0).multiplyScalar(.64);
  const temple = toSpot(.81, .77), cheek = toSpot(.83, .60), cup = toSpot(.74, .22);
  const start = new V(), landing = new V(), point = new V(), offset = new V();
  const orientation = new T.Quaternion();
  const profile = new T.Euler();
  const smooth = T.MathUtils.smoothstep;
  const contact = new V(.422, .09, .19);
  const catchPose = new T.Quaternion();

  function pose(quaternion, roll, tip) {
    profile.set(-.77 * tip, -.12 * tip, roll, 'ZXY');
    orientation.setFromEuler(profile);
    quaternion.copy(orientation);
  }

  function update(t, face, roll, head) {
    const active = t >= 43.95 && t < 52.85;
    mesh.visible = t >= 43.95 && t < 51.52;
    if (!active) return null;

    const reach = smooth(t, 48.98, CATCH);
    const recover = smooth(t, 50.16, 52.76);
    const tip = reach * (1 - recover);
    const arrest = smooth(t, CATCH, 49.62) * (1 - smooth(t, 49.62, 49.91));
    pose(face.quaternion, roll + .30 * Math.sin(Math.PI * tip) + .15 * tip - .05 * arrest, tip);

    // The bead stops at the lip of the tilted portrait, with room for the
    // lowest part of its alpha silhouette and the underside of the water.
    pose(catchPose, roll + .15, 1);
    const clearance = .019 + .64 * portrait.floorClearance(catchPose);
    contact.y = Math.max(RADIUS + .009, clearance + offset.copy(cup).applyQuaternion(catchPose).y + .018);

    offset.copy(cup).applyQuaternion(face.quaternion);
    landing.copy(contact).sub(offset);
    landing.y -= .018;
    if (tip > 0) landing.y = Math.max(landing.y, .019 + .64 * portrait.floorClearance(face.quaternion));
    // Sweep the tilted emote beneath the bead. Everything is keyed to absolute
    // time so the swat, contact and liquid deformation survive arbitrary seeks.
    const retreat = smooth(t, RELEASE, 46.93) * (1 - recover);
    head.x -= .205 * retreat;
    head.z -= .04 * retreat;
    head.lerp(landing, tip);
    if (tip > 0) head.y = Math.max(head.y, .019 + .64 * portrait.floorClearance(face.quaternion));

    const creep = smooth(t, 44.35, RELEASE);
    start.copy(temple).lerp(cheek, creep).add(new V(.018, -.004, .011));
    const fall = T.MathUtils.clamp((t - RELEASE) / (CATCH - RELEASE), 0, 1);
    if (t < RELEASE) {
      point.copy(start).applyQuaternion(face.quaternion).add(head);
      // The free trajectory opens from this same position at release.
      start.copy(point);
    } else {
      start.copy(cheek).add(new V(.018, -.004, .011));
      start.add(new V(.02, .385, 0));
      point.copy(start).lerp(contact, fall ** 2.12);
      point.x += .075 * Math.sin(Math.PI * fall);
      point.z += .024 * Math.sin(Math.PI * fall);
    }
    const absorbed = smooth(t, 50.27, 51.52);
    if (t >= CATCH) {
      point.copy(cup).lerp(cheek, .30 * absorbed).applyQuaternion(face.quaternion);
      point.add(head).add(new V(0, .018 * (1 - absorbed), .002));
    }
    mesh.position.copy(point);
    const volume = (.49 + .51 * smooth(t, 44, 45.6)) * (1 - .97 * absorbed);
    mesh.scale.set(volume * (1 + .43 * arrest), volume * (1 - .57 * arrest), volume);
    mesh.rotation.z = .09 * Math.sin((t - RELEASE) * 5.6) * fall;
    material.uniforms.tension.value = smooth(t, 45.45, RELEASE) * (1 - smooth(t, RELEASE, 46.6));
    return {point, fall};
  }

  return {mesh, update};
}
