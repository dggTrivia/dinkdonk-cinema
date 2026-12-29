const APERTURE = 1.65;
const CEILING = 5.2;
const CORNER = 0.52;

function createFloorMaps(T) {
  if (typeof document === 'undefined') return {};

  function surface() {
    const canvas = document.createElement('canvas');
    canvas.width = 2000;
    canvas.height = 1600;
    const ctx = canvas.getContext('2d');
    ctx?.setTransform(200, 0, 0, 200, 1000, 800);
    return { canvas, ctx };
  }

  const color = surface();
  const height = surface();
  if (!color.ctx || !height.ctx) return {};
  height.ctx.fillStyle = '#d2d2d2';
  height.ctx.fillRect(-5, -4, 10, 8);

  function stroke(ctx, points, tint, width) {
    ctx.beginPath();
    points.forEach(([x, z], index) => {
      if (index === 0) ctx.moveTo(x, z);
      else ctx.lineTo(x, z);
    });
    ctx.lineWidth = width;
    ctx.strokeStyle = tint;
    ctx.stroke();
  }

  function joint(points) {
    stroke(color.ctx, points, '#eef0ed', 0.031);
    stroke(color.ctx, points, '#abb1b2', 0.014);
    stroke(height.ctx, points, '#969696', 0.026);
    stroke(height.ctx, points, '#616161', 0.012);
  }

  const rows = [-4, -2.85, -1.77, -0.58, 0.57, 1.77, 2.85, 4];
  const columns = [
    [-5, -3.79, -2.55, -1.26, 0, 1.26, 2.55, 3.79, 5],
    [-5, -3.76, -2.55, -0.64, 0.64, 2.55, 3.76, 5],
  ];
  const tones = ['#d5dadd', '#d9dce0', '#dbdedf', '#d7dcde', '#dbdedc'];
  for (let row = 0; row < rows.length - 1; row++) {
    const z = rows[row];
    const depth = rows[row + 1] - z;
    const stops = columns[row % 2];
    for (let col = 0; col < stops.length - 1; col++) {
      const x = stops[col];
      const width = stops[col + 1] - x;
      const glaze = color.ctx.createLinearGradient(x, z, x + width, z + depth);
      glaze.addColorStop(0, tones[(row * 3 + col * 2) % tones.length]);
      glaze.addColorStop(1, tones[(row + col * 3) % tones.length]);
      color.ctx.fillStyle = glaze;
      color.ctx.fillRect(x, z, width, depth);
    }
  }

  function edgeShade(startX, startZ, endX, endZ) {
    const fade = color.ctx.createLinearGradient(startX, startZ, endX, endZ);
    fade.addColorStop(0, 'rgba(72, 86, 93, 0.15)');
    fade.addColorStop(0.34, 'rgba(72, 86, 93, 0.035)');
    fade.addColorStop(1, 'rgba(72, 86, 93, 0)');
    color.ctx.fillStyle = fade;
    color.ctx.fillRect(-5, -4, 10, 8);
  }
  edgeShade(-4.96, 0, -4.43, 0);
  edgeShade(4.96, 0, 4.43, 0);
  edgeShade(0, -3.96, 0, -3.47);
  edgeShade(0, 3.96, 0, 3.47);

  for (let row = 0; row < rows.length - 1; row++) {
    const z = rows[row];
    if (row > 0) joint([[-5, z], [5, z]]);
    for (const x of columns[row % 2].slice(1, -1)) {
      joint([[x, z], [x, rows[row + 1]]]);
    }
  }

  const frame = [[-2.55, -1.77], [2.55, -1.77], [2.55, 1.77], [-2.55, 1.77], [-2.55, -1.77]];
  stroke(color.ctx, frame, '#a3abad', 0.042);
  stroke(color.ctx, frame, '#ced1cf', 0.027);
  stroke(color.ctx, frame, '#f0f2ed', 0.009);
  for (const x of [-2.55, 2.55]) {
    for (const z of [-1.77, 1.77]) {
      color.ctx.fillStyle = '#b2b9ba';
      color.ctx.fillRect(x - 0.045, z - 0.045, 0.09, 0.09);
      color.ctx.fillStyle = '#dce0df';
      color.ctx.fillRect(x - 0.034, z - 0.034, 0.068, 0.068);
      stroke(color.ctx, [[x - 0.021, z + 0.014], [x + 0.021, z - 0.014]], '#a1a9ab', 0.008);
    }
  }

  // Flush equipment-rail covers flank the uninterrupted centre tiles.
  for (const z of [-0.58, 0.57]) {
    for (const x of [-1.27, 1.27]) {
      const rail = [[x - 0.42, z], [x + 0.42, z]];
      color.ctx.lineCap = 'round';
      stroke(color.ctx, rail, '#acb5b8', 0.044);
      stroke(color.ctx, rail, '#e9ebe6', 0.027);
      stroke(color.ctx, rail, '#c4ccce', 0.012);
      for (const end of [-1, 1]) {
        const screwX = x + end * 0.385;
        stroke(color.ctx, [[screwX, z - 0.009], [screwX, z + 0.009]], '#a1a9a9', 0.007);
      }
    }
  }

  const map = new T.CanvasTexture(color.canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const bumpMap = new T.CanvasTexture(height.canvas);
  bumpMap.anisotropy = 8;
  return { map, bumpMap };
}

function createFloor(T) {
  const outline = new T.Shape();
  outline.moveTo(-5 + CORNER, -4);
  outline.lineTo(5 - CORNER, -4);
  outline.lineTo(5, -4 + CORNER);
  outline.lineTo(5, 4 - CORNER);
  outline.lineTo(5 - CORNER, 4);
  outline.lineTo(-5 + CORNER, 4);
  outline.lineTo(-5, 4 - CORNER);
  outline.lineTo(-5, -4 + CORNER);
  outline.closePath();

  const geometry = new T.ShapeGeometry(outline);
  const uv = geometry.getAttribute('uv');
  for (let vertex = 0; vertex < uv.count; vertex++) {
    uv.setXY(vertex, (uv.getX(vertex) + 5) / 10, (uv.getY(vertex) + 4) / 8);
  }

  const maps = createFloorMaps(T);
  const material = new T.MeshPhysicalMaterial({
    ...maps, color: maps.map ? 0xffffff : 0xd7d9d9,
    roughness: 0.39, metalness: 0.025, bumpScale: 0.023,
    clearcoat: 0.28, clearcoatRoughness: 0.37,
    transparent: true, depthWrite: false,
  });
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      float incidence = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      diffuseColor.a = mix(0.67, 0.99, smoothstep(0.015, 0.58, incidence));
    `);
  };
  const floor = new T.Mesh(geometry, material);
  floor.name = 'Glazed porcelain floor';
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = 2;
  return floor;
}

/**
 * Build the vault in local coordinates with Y up. The floor is transparent
 * and drawn after lower-order reflection layers. Animation time is in seconds.
 */
export function createVault(T) {
  const group = new T.Group();
  group.name = 'Cinema Lab vault';
  const standard = (color, roughness = 0.48, metalness = 0.06) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const glow = color => new T.MeshBasicMaterial({ color, toneMapped: false });

  const shell = standard(0xd9dcdd, 0.7);
  const white = standard(0xe7e9ea, 0.58);
  const porcelain = standard(0xf1f1ef, 0.54);
  const blueWhite = standard(0xe3e7e9, 0.56);
  const cream = standard(0xe9e8e3, 0.58);
  const paintedMetal = standard(0xc6ccce, 0.51, 0.13);
  const silver = standard(0xb7bec2, 0.34, 0.34);
  const lip = standard(0xeef0ed, 0.51, 0.07);
  const reveal = standard(0x6b7888, 0.56);
  const shadow = standard(0x424e5d, 0.61);
  const display = standard(0x182834, 0.22);
  const glass = standard(0x264b63, 0.23, 0.05);
  const diffuser = glow(0xf9faf6);
  const diffuserEdge = glow(0xdfe5e4);
  const ice = glow(0xabcfff);
  const red = glow(0xe54d41);
  const green = glow(0x80d694);
  const cyan = glow(0x72dcff);
  const pulse = glow(0xff684e);

  // Simulate the diffuse bounce of the upper light band and glazed floor on the cabinet paint.
  function applyWallBounce(shader) {
    shader.vertexShader = `
      varying float vWallHeight;
      ${shader.vertexShader}
    `.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vWallHeight = (instanceMatrix * vec4(position, 1.0)).y;
      #else
        vWallHeight = (modelMatrix * vec4(position, 1.0)).y;
      #endif
    `);
    shader.fragmentShader = `
      varying float vWallHeight;
      ${shader.fragmentShader}
    `.replace('#include <opaque_fragment>', `
      float floorBounce = exp(-max(0.0, vWallHeight - 0.10) * 1.18);
      float upperBounce = exp(-abs(vWallHeight - 4.95) * 1.6);
      outgoingLight *= 0.985 + 0.13 * floorBounce + 0.16 * upperBounce;
      #include <opaque_fragment>
    `);
  }
  for (const material of [shell, white, porcelain, blueWhite, cream]) {
    material.onBeforeCompile = applyWallBounce;
  }

  diffuser.onBeforeCompile = shader => {
    shader.vertexShader = `
      varying vec2 vDiffuserFace;
      ${shader.vertexShader}
    `.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vDiffuserFace = position.xy;
    `);
    shader.fragmentShader = `
      varying vec2 vDiffuserFace;
      ${shader.fragmentShader}
    `.replace('#include <opaque_fragment>', `
      vec2 edges = smoothstep(vec2(0.29, 0.20), vec2(0.51), abs(vDiffuserFace));
      outgoingLight *= 1.035 - 0.06 * edges.x - 0.09 * edges.y;
      #include <opaque_fragment>
    `);
  };

  const unitBox = new T.BoxGeometry(1, 1, 1);
  const unitScrew = new T.CylinderGeometry(0.5, 0.5, 1, 10);
  unitScrew.rotateX(Math.PI / 2);
  const unitLens = new T.SphereGeometry(0.5, 10, 6);
  const batches = new Map();
  const local = new T.Matrix4();
  const position = new T.Vector3();
  const scale = new T.Vector3();
  const orientation = new T.Quaternion();
  const euler = new T.Euler();
  const roomFrame = new T.Matrix4();

  function instance(geometry, material, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, reflected = false) {
    let byMaterial = batches.get(geometry);
    if (!byMaterial) batches.set(geometry, byMaterial = new Map());
    let batch = byMaterial.get(material);
    if (!batch) byMaterial.set(material, batch = { surfaces: [], reflections: [] });
    position.set(x, y, z);
    scale.set(w, h, d);
    orientation.setFromEuler(euler.set(rx, ry, rz));
    local.compose(position, orientation, scale);
    const transform = new T.Matrix4().multiplyMatrices(roomFrame, local);
    batch.surfaces.push(transform);
    if (reflected) batch.reflections.push(transform);
  }

  function wall(x, z, yaw, build) {
    roomFrame.makeRotationY(yaw);
    roomFrame.setPosition(x, 0, z);
    build();
    roomFrame.identity();
  }

  function box(material, x, y, z, w, h, d, reflected = false) {
    instance(unitBox, material, x, y, z, w, h, d, 0, 0, 0, reflected);
  }

  function screw(x, y, z, diameter = 0.036) {
    instance(unitScrew, silver, x, y, z, diameter, diameter, 0.012);
    instance(unitBox, reveal, x, y, z + 0.008, diameter * 0.58, 0.004, 0.005, 0, 0, -0.43);
  }

  function led(material, x, y, z, size = 0.033) {
    instance(unitScrew, display, x, y, z, size * 1.62, size * 1.62, 0.016);
    instance(unitLens, material, x, y, z + 0.011, size, size, size * 0.64);
  }

  function clippedPanel(material, x, y, z, w, h, depth, clipping = 0.08) {
    const hw = w / 2;
    const hh = h / 2;
    const c = clipping;
    const shape = new T.Shape();
    shape.moveTo(-hw + c, -hh);
    shape.lineTo(hw - c, -hh);
    shape.lineTo(hw, -hh + c);
    shape.lineTo(hw, hh - c);
    shape.lineTo(hw - c, hh);
    shape.lineTo(-hw + c, hh);
    shape.lineTo(-hw, hh - c);
    shape.lineTo(-hw, -hh + c);
    shape.closePath();
    const geometry = new T.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.024, bevelThickness: 0.018,
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.updateMatrix();
    mesh.matrix.premultiply(roomFrame);
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }

  function plaque(content, x, y, z, w, h, options = {}) {
    if (typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.max(64, Math.round(512 * h / w));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (options.background) {
      ctx.fillStyle = options.background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.fillStyle = options.color ?? '#444e5b';
    ctx.textBaseline = 'middle';
    ctx.textAlign = options.align ?? 'center';
    ctx.font = `600 ${Math.floor(canvas.height * (options.fontScale ?? 0.55))}px "Courier New",monospace`;
    ctx.fillText(content, options.align === 'left' ? 15 : 256, canvas.height / 2, 480);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const material = new T.MeshBasicMaterial({
      map, transparent: true, alphaTest: 0.15, depthWrite: false, toneMapped: false,
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.updateMatrix();
    mesh.matrix.premultiply(roomFrame);
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }

  function grille(x, y, z, w, h, rows, bays = 1, reflected = false) {
    box(paintedMetal, x, y, z, w + 0.071, h + 0.057, 0.027, reflected);
    box(lip, x, y, z + 0.013, w + 0.052, h + 0.04, 0.028, reflected);
    box(reveal, x, y, z + 0.026, w, h, 0.01, reflected);
    const pitch = h / (rows + 1);
    for (let row = 1; row <= rows; row++) {
      const shelf = y + h / 2 - row * pitch;
      box(silver, x, shelf, z + 0.037, w - 0.018, pitch * 0.52, 0.02, reflected);
      box(lip, x, shelf + pitch * 0.19, z + 0.048, w - 0.018, pitch * 0.16, 0.009, reflected);
    }
    for (let bay = 1; bay < bays; bay++) {
      const divider = x - w / 2 + (bay * w) / bays;
      box(paintedMetal, divider, y, z + 0.046, 0.019, h + 0.004, 0.017, reflected);
    }
  }

  function serviceBay(x, width, serial, variant) {
    const main = [white, porcelain, blueWhite, cream][variant % 4];
    const face = 0.151;
    box(reveal, x, 2.57, 0.055, width + 0.026, 4.43, 0.044);
    box(main, x, 2.56, 0.105, width, 4.38, 0.088);
    box(lip, x - width / 2 + 0.012, 2.56, face, 0.02, 4.34, 0.019);
    box(paintedMetal, x + width / 2 - 0.016, 2.56, face - 0.002, 0.014, 4.32, 0.015);
    box(paintedMetal, x, 0.897, face, width - 0.05, 0.017, 0.009);
    box(paintedMetal, x, 4.398, face, width - 0.05, 0.017, 0.009);
    grille(x, 0.598, face + 0.016, width - 0.22, 0.246, 8, 3, true);
    const lowerWidth = width - 0.26;
    box(paintedMetal, x, 1.843, face + 0.008, width - 0.13, 1.577, 0.026);
    box(main, x, 1.849, face + 0.019, width - 0.153, 1.536, 0.03);
    grille(x, 1.878, face + 0.047, lowerWidth, 1.081, 28, variant % 3 === 0 ? 2 : 1);
    for (const labelY of [1.234, 2.516]) {
      box(paintedMetal, x, labelY, face + 0.047, lowerWidth, 0.089, 0.012);
      box(porcelain, x, labelY, face + 0.056, lowerWidth - 0.019, 0.063, 0.01);
      box(silver, x - lowerWidth * 0.18, labelY, face + 0.064, 0.012, 0.065, 0.01);
    }
    plaque(serial, x + lowerWidth * 0.08, 2.516, face + 0.065, lowerWidth * 0.6, 0.066);

    const left = x - width / 2;
    const right = x + width / 2;
    const statusX = left + width * 0.37;
    const meterX = right - width * 0.24;
    box(blueWhite, x, 3.43, face + 0.018, width - 0.15, 1.58, 0.025);
    const meterWidth = width * 0.23;
    box(lip, meterX, 3.78, face + 0.039, meterWidth + 0.036, 0.46, 0.025);
    box(display, meterX, 3.94, face + 0.055, meterWidth, 0.083, 0.018);
    box(variant % 3 === 0 ? glass : silver, meterX, 3.749, face + 0.055, meterWidth, 0.238, 0.02);
    for (let line = 0; line < 5; line++) {
      box(paintedMetal, meterX, 3.672 + line * 0.038, face + 0.068, meterWidth - 0.034, 0.006, 0.006);
    }
    for (let row = 0; row < 7; row++) {
      const rowY = 4.098 - row * 0.177;
      box(paintedMetal, statusX - 0.067, rowY, face + 0.041, 0.086, 0.012, 0.009);
      led(row === 6 ? green : row === 3 && variant % 3 === 0 ? pulse : red, statusX + 0.027, rowY, face + 0.047, 0.025);
    }
    if (variant % 2 === 0) {
      box(display, meterX, 3.233, face + 0.046, meterWidth, 0.037, 0.025);
      box(ice, meterX - meterWidth * 0.21, 3.233, face + 0.061, meterWidth * 0.36, 0.009, 0.006);
    }
    const handleX = right - 0.103;
    box(paintedMetal, handleX, 3.452, face + 0.024, 0.073, 0.243, 0.014);
    box(reveal, handleX, 3.452, face + 0.034, 0.045, 0.214, 0.012);
    box(lip, handleX + 0.007, 3.452, face + 0.044, 0.023, 0.161, 0.019);
    box(paintedMetal, x, 4.59, face + 0.007, width - 0.16, 0.011, 0.007);
    for (const side of [-1, 1]) {
      for (const y of [0.944, 2.616, 4.328]) screw(x + side * (width / 2 - 0.056), y, face + 0.006, 0.03);
    }
  }

  function wallEnvelope(length, lit = true) {
    box(shell, 0, 2.59, -0.11, length + 0.025, 5.28, 0.22);
    box(white, 0, 0.156, 0.044, length, 0.304, 0.08, true);
    box(paintedMetal, 0, 0.025, 0.091, length, 0.024, 0.039, true);
    box(lip, 0, 0.298, 0.086, length, 0.026, 0.041, true);
    box(blueWhite, 0, 4.967, 0.082, length, 0.483, 0.16);
    box(paintedMetal, 0, 4.723, 0.156, length, 0.022, 0.036);
    box(lip, 0, 4.753, 0.16, length, 0.026, 0.037);
    if (lit) {
      const count = Math.round(length / 3);
      const spacing = length / count;
      for (let section = 0; section < count; section++) {
        const x = (section - (count - 1) / 2) * spacing;
        box(lip, x, 4.967, 0.164, spacing - 0.165, 0.306, 0.023);
        box(paintedMetal, x, 4.967, 0.178, spacing - 0.204, 0.272, 0.011);
        box(diffuserEdge, x, 4.967, 0.185, spacing - 0.23, 0.241, 0.009, true);
        box(diffuser, x, 4.967, 0.189, spacing - 0.245, 0.227, 0.006, true);
      }
    }
  }

  function vaultDoor() {
    const x = 1.48;
    clippedPanel(paintedMetal, x, 2.34, 0.078, 2.75, 4.03, 0.09, 0.20);
    clippedPanel(lip, x, 2.34, 0.170, 2.62, 3.91, 0.075, 0.18);
    clippedPanel(reveal, x, 2.34, 0.245, 2.46, 3.75, 0.035, 0.15);
    clippedPanel(porcelain, x, 2.34, 0.267, 2.39, 3.68, 0.038, 0.15);
    clippedPanel(paintedMetal, x - 0.09, 2.61, 0.312, 1.55, 2.57, 0.024, 0.12);
    clippedPanel(white, x - 0.09, 2.61, 0.337, 1.49, 2.51, 0.025, 0.10);
    box(paintedMetal, x + 0.914, 2.26, 0.329, 0.128, 1.164, 0.089);
    box(shadow, x + 0.914, 2.26, 0.377, 0.071, 1.062, 0.037);
    box(silver, x + 0.914, 2.26, 0.425, 0.039, 0.902, 0.08);
    box(lip, x + 0.914, 2.26, 0.473, 0.016, 0.872, 0.018);

    for (const y of [1.13, 3.52]) {
      clippedPanel(white, x - 1.137, y, 0.329, 0.106, 0.421, 0.06, 0.029);
      box(silver, x - 1.137, y, 0.408, 0.046, 0.20, 0.022);
    }
    for (const side of [-1, 1]) {
      for (const y of [0.6, 3.99]) screw(x + side * 1.18, y, 0.257, 0.045);
    }
    box(silver, x, 0.339, 0.23, 2.46, 0.024, 0.286);
    box(lip, x, 0.349, 0.35, 2.42, 0.012, 0.083);
    grille(x + 0.2, 0.536, 0.31, 1.79, 0.237, 8, 3, true);
    const titleY = 4.504;
    box(white, x, titleY, 0.102, 2.69, 0.232, 0.083);
    box(glass, x - 1.065, titleY, 0.153, 0.225, 0.052, 0.022);
    box(ice, x - 1.065, titleY, 0.166, 0.158, 0.018, 0.012);
    plaque('CINEMA LAB / VAULT', x, titleY, 0.151, 1.75, 0.121);
  }

  function reader(x) {
    box(paintedMetal, x, 2.57, 0.078, 0.83, 4.34, 0.093);
    box(white, x, 2.57, 0.121, 0.797, 4.30, 0.082);
    grille(x, 0.626, 0.176, 0.564, 0.255, 8, 2, true);
    box(shadow, x, 2.75, 0.168, 0.51, 0.91, 0.047);
    box(silver, x, 2.75, 0.206, 0.469, 0.861, 0.062);
    box(lip, x, 2.757, 0.248, 0.42, 0.801, 0.047);
    box(display, x, 2.987, 0.279, 0.334, 0.189, 0.034);
    box(glass, x, 2.987, 0.302, 0.299, 0.146, 0.019);
    box(cyan, x, 2.959, 0.316, 0.196, 0.013, 0.009);
    plaque('LOCKED', x, 3.017, 0.314, 0.26, 0.057, { color: '#b5f1ff' });
    for (let key = 0; key < 12; key++) {
      const keyX = x + ((key % 3) - 1) * 0.101;
      const keyY = 2.807 - Math.floor(key / 3) * 0.081;
      box(shadow, keyX, keyY, 0.281, 0.085, 0.056, 0.027);
      box(key === 11 ? ice : paintedMetal, keyX, keyY + 0.003, 0.299, 0.066, 0.041, 0.014);
    }
    led(red, x - 0.132, 2.463, 0.279, 0.022);
    led(green, x + 0.132, 2.463, 0.279, 0.022);
    plaque('ACCESS', x, 2.263, 0.169, 0.525, 0.102);
    box(display, x, 3.55, 0.181, 0.533, 0.262, 0.058);
    plaque('03:19', x, 3.552, 0.216, 0.44, 0.179, { color: '#dff6ec' });
    screw(x - 0.322, 4.615, 0.173);
    screw(x + 0.322, 4.615, 0.173);
  }

  wall(0, -4, 0, () => {
    wallEnvelope(8.96);
    serviceBay(-3.61, 1.56, 'ENVIRONMENT 01', 0);
    serviceBay(-1.95, 1.65, 'RELAY 02', 1);
    serviceBay(-0.58, 0.99, 'FILTER 03', 2);
    vaultDoor();
    reader(3.39);
    box(white, 4.132, 2.57, 0.083, 0.584, 4.38, 0.14);
    box(blueWhite, 4.132, 2.92, 0.156, 0.388, 2.29, 0.023);
    grille(4.132, 0.594, 0.16, 0.353, 0.245, 8, 1, true);
  });

  for (const side of [-1, 1]) {
    wall(side * 5, 0, -side * Math.PI / 2, () => {
      wallEnvelope(6.96);
      for (let bay = 0; bay < 5; bay++) {
        const serial = `RACK ${side < 0 ? 'A' : 'B'}${bay + 1}`;
        serviceBay((bay - 2) * 1.387, 1.34, serial, bay + (side < 0 ? 2 : 0));
      }
    });
  }

  wall(0, 4, Math.PI, () => {
    wallEnvelope(8.96);
    for (let bay = 0; bay < 6; bay++) {
      serviceBay((bay - 2.5) * 1.482, 1.42, `POWER C${bay + 1}`, bay + 1);
    }
  });

  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const yaw = Math.atan2(-side, -end);
      wall(side * (5 - CORNER / 2), end * (4 - CORNER / 2), yaw, () => {
        const length = CORNER * Math.SQRT2;
        wallEnvelope(length, false);
        box(paintedMetal, 0, 2.55, 0.025, length - 0.055, 4.37, 0.071);
        box(blueWhite, 0, 2.55, 0.065, length - 0.12, 4.31, 0.073);
        box(lip, 0.17, 2.57, 0.112, 0.017, 4.19, 0.028);
        box(silver, -0.17, 2.57, 0.112, 0.017, 4.19, 0.028);
        box(paintedMetal, 0, 3.03, 0.117, 0.099, 2.67, 0.027);
        box(lip, 0, 3.03, 0.136, 0.054, 2.59, 0.019);
      });
    }
  }

  const ceilingJoint = glow(0xb8bdc0);
  const ceilingFace = glow(0xdfe2e1);
  ceilingFace.onBeforeCompile = shader => {
    shader.vertexShader = `
      varying vec2 vCeilingPosition;
      ${shader.vertexShader}
    `.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vCeilingPosition = (instanceMatrix * vec4(position, 1.0)).xz;
    `);
    shader.fragmentShader = `
      varying vec2 vCeilingPosition;
      ${shader.fragmentShader}
    `.replace('#include <opaque_fragment>', `
      vec2 wallDistance = vec2(5.0, 4.0) - abs(vCeilingPosition);
      float edgeBounce = exp(-max(0.0, min(wallDistance.x, wallDistance.y)) * 0.7);
      float broadFill = 0.035 * exp(-dot(vCeilingPosition, vCeilingPosition) * 0.085);
      outgoingLight *= 0.85 + 0.22 * edgeBounce + broadFill;
      #include <opaque_fragment>
    `);
  };

  function ceilingPanel(x, z, w, d) {
    box(ceilingJoint, x, CEILING + 0.114, z, w - 0.009, 0.215, d - 0.009);
    box(ceilingFace, x, CEILING + 0.095, z, w - 0.021, 0.203, d - 0.021);
  }

  const hole = APERTURE / 2;
  const xPanels = [-5.03, -3.4, -1.9, -hole, hole, 1.9, 3.4, 5.03];
  const zPanels = [-4.03, -2.63, -hole, hole, 2.63, 4.03];
  for (let ix = 0; ix < xPanels.length - 1; ix++) {
    for (let iz = 0; iz < zPanels.length - 1; iz++) {
      const x = xPanels[ix];
      const z = zPanels[iz];
      if (x === -hole && z === -hole) continue;
      const w = xPanels[ix + 1] - x;
      const d = zPanels[iz + 1] - z;
      ceilingPanel(x + w / 2, z + d / 2, w, d);
    }
  }
  const shaftLiner = standard(0x6f7c87, 0.62);
  const shaftRib = standard(0xadb7bb, 0.47, 0.18);
  const shaftGap = 0.034;
  for (const side of [-1, 1]) {
    const ventX = side * 3.92;
    const ventZ = -side * 1.52;
    box(lip, ventX, 5.188, ventZ, 0.461, 0.043, 1.298);
    box(paintedMetal, ventX, 5.164, ventZ, 0.41, 0.019, 1.243);
    for (let slat = -12; slat <= 12; slat++) {
      box(lip, ventX, 5.151, ventZ + slat * 0.048, 0.389, 0.02, 0.024);
    }

    const sprinklerX = side * 1.55;
    const sprinklerZ = -side * 1.61;
    instance(unitScrew, lip, sprinklerX, 5.176, sprinklerZ, 0.181, 0.181, 0.033, Math.PI / 2);
    instance(unitScrew, silver, sprinklerX, 5.128, sprinklerZ, 0.065, 0.065, 0.079, Math.PI / 2);
    instance(unitScrew, paintedMetal, sprinklerX, 5.087, sprinklerZ, 0.105, 0.105, 0.016, Math.PI / 2);

    // Recess the liner behind the rib faces and the lower trim.
    const linerWidth = APERTURE + shaftGap * 2;
    const linerOffset = linerWidth / 2 + 0.05;
    box(shaftLiner, 0, 5.72, side * linerOffset, linerWidth + 0.2, 1.01, 0.1);
    box(shaftLiner, side * linerOffset, 5.72, 0, 0.1, 1.01, linerWidth);
    for (const y of [5.47, 5.85, 6.17]) {
      box(shaftRib, 0, y, side * (hole + 0.027), APERTURE + 0.104, 0.026, 0.048);
      box(shaftRib, side * (hole + 0.027), y, 0, 0.048, 0.026, APERTURE + 0.006);
    }
  }

  function hatchTrim(material, outside, inside, y, depth, bevel) {
    function square(path, size) {
      const half = size / 2;
      path.moveTo(-half, -half);
      path.lineTo(half, -half);
      path.lineTo(half, half);
      path.lineTo(-half, half);
      path.closePath();
      return path;
    }
    const shape = square(new T.Shape(), outside);
    shape.holes.push(square(new T.Path(), inside));
    const geometry = new T.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelSegments: 1, bevelSize: bevel, bevelThickness: bevel,
    });
    const trim = new T.Mesh(geometry, material);
    trim.rotation.x = -Math.PI / 2;
    trim.position.y = y;
    group.add(trim);
  }

  hatchTrim(paintedMetal, 2.115, APERTURE + 0.084, 5.171, 0.124, 0.013);
  hatchTrim(lip, 2.025, APERTURE + 0.036, 5.133, 0.075, 0.012);
  hatchTrim(shaftRib, 1.836, APERTURE + 0.02, 5.155, 0.075, 0.008);

  group.add(createFloor(T));

  // Mirroring the batch parent keeps the grille slats and light panels aligned to the view.
  const reflectedBase = new T.Group();
  reflectedBase.name = 'Reflected grilles and diffusers';
  reflectedBase.scale.y = -1;
  group.add(reflectedBase);

  function addBatch(parent, geometry, material, transforms) {
    if (transforms.length === 0) return;
    const mesh = new T.InstancedMesh(geometry, material, transforms.length);
    transforms.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }
  for (const [geometry, byMaterial] of batches) {
    for (const [material, batch] of byMaterial) {
      addBatch(group, geometry, material, batch.surfaces);
      addBatch(reflectedBase, geometry, material, batch.reflections);
    }
  }

  group.add(new T.HemisphereLight(0xf7f8f7, 0xd6d6d4, 2.08));
  const key = new T.DirectionalLight(0xfbf7ed, 1.04);
  key.position.set(1.8, 5.1, 2.65);
  group.add(key);
  const fill = new T.DirectionalLight(0xe9f1fa, 0.52);
  fill.position.set(-3, 3, -3.2);
  group.add(fill);
  const bounce = new T.DirectionalLight(0xfaf6ea, 0.28);
  bounce.position.set(-1.5, -2.5, 1);
  group.add(bounce);

  function update(t) {
    const heartbeat = Math.pow(Math.max(0, Math.sin(t * 2.4)), 4);
    pulse.color.setRGB(0.76 + heartbeat * 0.24, 0.085 + heartbeat * 0.05, 0.038);
  }

  return { group, update };
}
