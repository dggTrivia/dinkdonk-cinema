function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function textureFromPixels(T, pixels, width, height = width) {
  const texture = new T.DataTexture(pixels, width, height);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function galvanizedFinish(T) {
  const size = 256;
  const across = 43;
  const high = 34;
  const noise = randomSequence(31891);
  const crystals = Array.from({ length: across * high }, () => ({
    x: .22 + noise() * .56, y: .22 + noise() * .56,
    tone: noise() - .5, angle: noise() * Math.PI,
  }));
  const tone = new Uint8Array(size * size * 4);
  const finish = new Uint8Array(tone.length);
  for (let y = 0; y < size; y++) {
    const v = y / size * high;
    const row = Math.floor(v);
    const grain = noise() - .5;
    const scratch = noise() > .964 ? 9 : 0;
    for (let x = 0; x < size; x++) {
      const u = x / size * across;
      const column = Math.floor(u);
      let nearest = Infinity;
      let next = Infinity;
      let crystal;
      let localX, localY;
      for (let j = row - 1; j <= row + 1; j++) {
        for (let i = column - 1; i <= column + 1; i++) {
          const spot = crystals[((j + high) % high) * across + (i + across) % across];
          const dx = u - i - spot.x;
          const dy = v - j - spot.y;
          const distance = dx * dx + dy * dy;
          if (distance < nearest) {
            next = nearest;
            nearest = distance;
            crystal = spot;
            localX = dx;
            localY = dy;
          } else {
            next = Math.min(next, distance);
          }
        }
      }
      const powder = noise() - .5;
      const spread = Math.atan2(localY, localX) + crystal.angle;
      const face = Math.cos(spread * 6 + nearest * 10) * 1.7 * Math.min(1, nearest * 9);
      const boundary = Math.max(0, 1 - (next - nearest) * 10);
      const cloud = Math.sin(x * .025 + Math.sin(y * .048) * 2) * 6
        + Math.sin(y * .067 - x * .041) * 3;
      const abrasion = scratch * (.5 + .5 * Math.sin(x * .045 + y * .11));
      const value = 208 + crystal.tone * 30 + face - boundary * 4
        + cloud + grain * 7 + powder * 11 + abrasion;
      const i = (y * size + x) * 4;
      tone[i] = value - 2;
      tone[i + 1] = value;
      tone[i + 2] = value + 1;
      tone[i + 3] = 255;
      finish[i] = 132 + crystal.tone * 12 + face * 2 + grain * 16 + powder * 9 - abrasion * 2;
      finish[i + 1] = 202 + crystal.tone * 39 + cloud + powder * 12 - abrasion * 2;
      finish[i + 3] = 255;
    }
  }
  return { color: textureFromPixels(T, tone, size), finish: textureFromPixels(T, finish, size) };
}

function ductReflections(T) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const surround = ctx.createLinearGradient(0, 0, 0, canvas.height);
  surround.addColorStop(0, "#778b94");
  surround.addColorStop(.28, "#455963");
  surround.addColorStop(.46, "#273940");
  surround.addColorStop(.58, "#53656a");
  surround.addColorStop(.76, "#30373e");
  surround.addColorStop(1, "#171b21");
  ctx.fillStyle = surround;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const [x, y, width, color] of [
    [25, 31, 72, "#b0d2e1"], [126, 35, 64, "#d5dbe0"], [195, 60, 48, "#cdc3aa"],
  ]) {
    ctx.fillStyle = color;
    ctx.globalAlpha = .25;
    ctx.fillRect(x, y - 3, width, 11);
    ctx.globalAlpha = .92;
    ctx.fillRect(x + 3, y, width - 6, 4);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function vaultFloor(T) {
  const width = 320;
  const height = 256;
  const pixels = new Uint8Array(width * height * 4);
  const longitudinal = [-4.02, -2.7, -1.38, 0, 1.38, 2.7, 4.02];
  const lateral = [-3.27, -1.97, -.655, .655, 1.97, 3.27];
  const seamAcross = Array.from({ length: width }, (_, column) => {
    const x = (column + .5) / width * 10 - 5;
    return Math.min(...longitudinal.map(edge => Math.abs(x - edge)));
  });
  for (let row = 0; row < height; row++) {
    const z = (row + .5) / height * 8 - 4;
    const seamAlong = Math.min(...lateral.map(edge => Math.abs(z - edge)));
    for (let column = 0; column < width; column++) {
      const x = (column + .5) / width * 10 - 5;
      const seam = Math.min(seamAcross[column], seamAlong);
      const trough = Math.max(0, 1 - seam / .029);
      const edgeFade = Math.max(0, (Math.abs(x) - 3.6) / 1.4)
        + Math.max(0, (Math.abs(z) - 2.85) / 1.15);
      const lightBands = Math.exp(-((Math.abs(z) - 2.62) ** 2) * 10) * 14
        + Math.exp(-((x - 3.62) ** 2) * 8) * 14;
      const value = Math.min(243, 213 - edgeFade * 13 + lightBands - trough * 25
        + 5 * Math.cos(x * .44 + z * .31));
      const index = (row * width + column) * 4;
      pixels[index] = value - 8;
      pixels[index + 1] = value;
      pixels[index + 2] = value + 9;
      pixels[index + 3] = 255;
    }
  }
  const map = textureFromPixels(T, pixels, width, height);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function edgeOcclusion(T, opacity) {
  const size = 64;
  const pixels = new Uint8Array(size * 4);
  for (let i = 0; i < size; i++) {
    const offset = i * 4;
    pixels[offset] = 5;
    pixels[offset + 1] = 11;
    pixels[offset + 2] = 15;
    pixels[offset + 3] = 255 * (i / (size - 1)) ** 3;
  }
  return new T.MeshBasicMaterial({
    map: textureFromPixels(T, pixels, 1, size),
    transparent: true, opacity, depthWrite: false, toneMapped: false,
  });
}

export function createVent(T) {
  const group = new T.Group();
  group.name = "Service ventilation shaft";
  const galvanized = galvanizedFinish(T);
  const reflections = ductReflections(T);
  const steel = (color, metalness = .59, roughness = .75, bumpScale = .012) => new T.MeshStandardMaterial({
    color, metalness, roughness, map: galvanized.color, roughnessMap: galvanized.finish,
    bumpMap: galvanized.finish, bumpScale, envMap: reflections, envMapIntensity: .72,
  });
  const dark = steel(0x263137, .30, .94, .004);
  const sheet = [steel(0x546068), steel(0x4b565f), steel(0x506168)];
  const tread = [steel(0x3d4b52, .44, .88), steel(0x435058, .46, .80), steel(0x48545a, .48, .82)];
  const steelRim = steel(0x707c82, .70, .56, .003);
  const bright = steel(0x919b9f, .61, .52, .002);
  const rubber = new T.MeshStandardMaterial({ color: 0x191f22, roughness: .91 });
  const hazard = new T.MeshStandardMaterial({ color: 0x9a7344, metalness: .26, roughness: .74 });
  const fixture = new T.MeshBasicMaterial({ color: 0xb8d8de });
  const amberFixture = new T.MeshBasicMaterial({ color: 0xefc991 });
  const marker = new T.MeshStandardMaterial({ color: 0x927041, roughness: .73 });
  const unitBox = new T.BoxGeometry();
  const hex = new T.CylinderGeometry(1, 1, 1, 6);
  const tube = new T.CylinderGeometry(1, 1, 1, 12);
  const batches = new Map();
  const pose = new T.Object3D();

  function instance(geometry, material, x, y, z, width, height, depth, rx = 0, ry = 0, rz = 0) {
    if (!batches.has(geometry)) batches.set(geometry, new Map());
    const materialBatches = batches.get(geometry);
    if (!materialBatches.has(material)) materialBatches.set(material, []);
    pose.position.set(x, y, z);
    pose.scale.set(width, height, depth);
    pose.rotation.set(rx, ry, rz);
    pose.updateMatrix();
    materialBatches.get(material).push(pose.matrix.clone());
  }

  const block = (...args) => instance(unitBox, ...args);
  const bolt = (x, y, z, angle = 0, size = .025) => {
    instance(tube, dark, x, y, z, size * 1.32, .009, size * 1.32, angle);
    instance(hex, bright, x, y, z, size, .018, size, angle, .15);
  };

  function mesh(parent, geometry, material, x, y, z, sx = 1, sy = 1, sz = 1) {
    const object = new T.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.scale.set(sx, sy, sz);
    parent.add(object);
    return object;
  }

  function flushGeometry(parent) {
    for (const [geometry, materials] of batches) {
      for (const [material, matrices] of materials) {
        const strip = new T.InstancedMesh(geometry, material, matrices.length);
        matrices.forEach((matrix, index) => strip.setMatrixAt(index, matrix));
        strip.instanceMatrix.needsUpdate = true;
        strip.receiveShadow = true;
        parent.add(strip);
      }
    }
    batches.clear();
  }

  // Black backing at the panel joints preserves visible seams under grazing light.
  block(dark, 3, 1.705, 0, 14.03, .11, 2.83);
  for (const side of [-1, 1]) block(dark, 3, .825, side * 1.402, 14.03, 1.76, .09);
  block(dark, 9.995, .825, 0, .095, 1.76, 2.83);
  block(dark, -3.995, .825, 0, .095, 1.76, 2.83);

  // Lay the floor around the 1.65 m square opening.
  const seams = [-3.95, -2.65, -.825, .825, 2.65, 4.48, 6.31, 8.14, 9.95];
  for (let i = 0; i + 1 < seams.length; i++) {
    const length = seams[i + 1] - seams[i];
    const x = seams[i] + length / 2;
    const finish = sheet[i % sheet.length];
    const floor = tread[(i + 1) % tread.length];
    for (const side of [-1, 1]) {
      if (i === 2) {
        block(floor, x, -.05, side * 1.0925, length, .10, .535);
      } else {
        block(dark, x, -.063, side * .677, length, .11, 1.355);
        block(floor, x, -.043, side * .680, length - .013, .087, 1.342);
      }
      block(finish, x, .823, side * 1.365, length - .016, 1.642, .03);
      block(sheet[(i + 1) % 3], x, 1.660, side * .675, length - .016, .031, 1.343);

      // The twin longitudinal swages interrupt reflections without blocking elbow room.
      for (const y of [.38, 1.23]) {
        block(dark, x, y - .025, side * 1.345, length - .105, .053, .023);
        block(finish, x, y, side * 1.334, length - .117, .046, .046);
      }
      for (const z of [.26, .94]) {
        block(dark, x, 1.639, side * z, length - .128, .027, .069);
        block(steelRim, x, 1.630, side * z, length - .14, .028, .025);
      }
    }
  }

  // Transverse ribs sit just proud of the sheet metal. Dark flanges retain the silhouette.
  for (const x of seams) {
    block(dark, x, 1.632, 0, .13, .062, 2.698);
    block(steelRim, x, 1.611, 0, .059, .052, 2.68);
    for (const side of [-1, 1]) {
      block(dark, x, .817, side * 1.336, .126, 1.633, .069);
      block(steelRim, x, .818, side * 1.307, .058, 1.634, .054);
      if (Math.abs(x) >= .825) {
        block(dark, x, .006, side * 1.101, .09, .017, .47);
        block(steelRim, x, .012, side * 1.101, .037, .014, .45);
      }
      for (const y of [.212, .825, 1.429]) bolt(x, y, side * 1.275, Math.PI / 2, .022);
      for (const z of [.54, 1.054]) bolt(x, 1.575, side * z, 0, .019);
      bolt(x, .025, side * 1.101, 0, .016);
    }
  }

  for (const side of [-1, 1]) {
    block(dark, 3, .068, side * 1.316, 14, .14, .15);
    block(steelRim, 3, .139, side * 1.293, 14, .038, .055);
    block(dark, 3, 1.568, side * 1.323, 14, .12, .13);
    block(steelRim, 3, 1.503, side * 1.3, 14, .023, .049);
    // Overhead conduit and standoff brackets.
    for (const z of [1.215, 1.155]) {
      instance(tube, dark, 3, 1.524, side * z, .021, 13.86, .022, 0, 0, Math.PI / 2);
      for (const x of seams) {
        instance(tube, steelRim, x, 1.524, side * z, .028, .068, .028, 0, 0, Math.PI / 2);
        block(dark, x, 1.565, side * z, .073, .074, .029);
      }
    }
  }

  // Painted steel takes on a soft shadow where the floor and vertical trim meet.
  const ambientShadow = edgeOcclusion(T, .65);
  const edge = new T.PlaneGeometry(1, 1);
  for (const side of [-1, 1]) {
    const floorShadow = mesh(group, edge, ambientShadow, 3.005, .0038, side * 1.21, 13.97, .295, 1);
    floorShadow.rotation.set(-Math.PI / 2, 0, side > 0 ? Math.PI : 0);
    const wallShadow = mesh(group, edge, ambientShadow, 3.005, .206, side * 1.345, 13.97, .236, 1);
    wallShadow.rotation.set(0, side > 0 ? Math.PI : 0, Math.PI);
  }
  // A service junction box and the rigid conduit entering it upstage.
  const junction = 4.37;
  block(dark, junction, 1.265, -1.322, .265, .286, .13);
  block(steelRim, junction, 1.265, -1.252, .235, .255, .034);
  block(sheet[0], junction, 1.265, -1.229, .216, .235, .0172);
  for (const x of [junction - .079, junction + .079]) {
    for (const y of [1.18, 1.35]) bolt(x, y, -1.211, Math.PI / 2, .010);
  }
  instance(tube, steelRim, junction, 1.428, -1.259, .020, .082, .020);
  instance(tube, dark, junction, 1.482, -1.259, .012, .061, .012);

  // A recessed flange and paired tracks outline the hatch at floor level.
  for (const side of [-1, 1]) {
    block(dark, 0, -.225, side * .867, 1.81, .45, .084);
    block(dark, side * .867, -.225, 0, .084, .45, 1.65);
    block(steelRim, 0, -.292, side * .823, 1.66, .038, .026);
    block(steelRim, side * .823, -.292, 0, .026, .038, 1.66);
    block(rubber, 0, -.433, side * .849, 1.77, .048, .072);
    block(rubber, side * .849, -.433, 0, .072, .048, 1.66);
    block(bright, 0, .008, side * .862, 1.859, .026, .074);
    block(bright, side * .862, .008, 0, .074, .026, 1.65);
    block(steelRim, -.852, .028, side * .910, 3.651, .038, .044);
    block(rubber, -.852, .017, side * .885, 3.651, .022, .024);
    block(dark, -2.683, .047, side * .900, .121, .079, .138);

    for (const x of [-2.6, -2.18, -1.75, -1.30, -.89, -.49, 0, .49, .89]) {
      bolt(x, .052, side * .932, 0, .017);
    }
    for (let z = -.66; z < .76; z += .21) {
      block(hazard, side * .925, .004, z, .137, .006, .068, 0, -.32);
    }
    block(marker, side * .912, .042, .95, .077, .016, .029);
  }

  const grate = new T.Group();
  grate.name = "Sliding floor grate";
  group.add(grate);
  for (const side of [-1, 1]) {
    mesh(grate, unitBox, steelRim, 0, .016, side * .803, 1.653, .063, .052);
    mesh(grate, unitBox, steelRim, side * .802, .016, 0, .054, .062, 1.56);
  }
  for (let i = -6; i <= 6; i++) {
    mesh(grate, unitBox, i % 3 === 0 ? bright : steelRim, i * .117, .014, 0, .033, .046, 1.56);
  }
  for (const z of [-.54, 0, .54]) {
    mesh(grate, unitBox, dark, 0, -.013, z, 1.593, .046, .042);
  }
  mesh(grate, unitBox, bright, .678, .045, 0, .071, .039, .193);

  // Thin work lamps provide practical sources for the directional pools on the floor.
  for (const [x, z] of [[-2.89, -.91], [2.22, -.91], [6.22, .91], [9.15, -.91]]) {
    block(dark, x, 1.628, z, .81, .065, .139);
    block(steelRim, x, 1.592, z, .70, .028, .105);
    block(fixture, x, 1.573, z, .64, .019, .057);
    for (const end of [-1, 1]) block(bright, x + end * .348, 1.579, z, .029, .035, .111);
  }
  block(rubber, .35, .465, 1.325, .215, .108, .072);
  block(steelRim, .35, .465, 1.281, .182, .076, .030);
  block(amberFixture, .35, .467, 1.265, .135, .031, .008);
  flushGeometry(group);

  // Only the look-down shots need a distant view past the dark throat of the hatch.
  const vaultBelow = new T.Group();
  vaultBelow.name = "Vault seen through the hatch";
  group.add(vaultBelow);
  const porcelain = new T.MeshBasicMaterial({ color: 0xcbd7e1 });
  const panelBase = new T.MeshBasicMaterial({ color: 0xd7e0e7 });
  const reveal = new T.MeshBasicMaterial({ color: 0xaebdc8 });
  const reflectedLight = new T.MeshBasicMaterial({ color: 0xf0f6fa });
  const floorMaterial = new T.MeshBasicMaterial({ map: vaultFloor(T) });
  const vaultSurfaces = [porcelain, panelBase, reveal, reflectedLight, floorMaterial]
    .map(material => ({ material, openColor: material.color.clone() }));
  const closedColor = new T.Color(0x1b2532);
  mesh(vaultBelow, new T.PlaneGeometry(10, 8), floorMaterial, 0, -5.2, 0).rotation.x = -Math.PI / 2;
  for (const side of [-1, 1]) {
    block(panelBase, side * 5.02, -2.83, 0, .14, 4.74, 8.04);
    block(panelBase, 0, -2.83, side * 4.02, 10, 4.74, .14);
    block(reveal, side * 4.90, -5.02, 0, .06, .35, 8);
    block(reveal, 0, -5.02, side * 3.90, 10, .35, .06);
    block(reflectedLight, side * 4.86, -.79, 0, .06, .09, 7.83);
    block(reflectedLight, 0, -.79, side * 3.86, 9.76, .09, .06);
    for (const z of [-3.30, -1.98, -.66, .66, 1.98, 3.30]) {
      block(reveal, side * 4.936, -2.82, z, .03, 4.13, 1.27);
      block(porcelain, side * 4.905, -2.82, z, .05, 4.09, 1.235);
      block(reflectedLight, side * 4.875, -1.47, z, .03, .04, 1.12);
      block(reveal, side * 4.875, -3.88, z, .024, .63, .99);
    }
    for (const x of [-4.19, -2.79, -1.39, 0, 1.39, 2.79, 4.19]) {
      block(reveal, x, -2.82, side * 3.936, 1.35, 4.13, .03);
      block(porcelain, x, -2.82, side * 3.905, 1.31, 4.09, .05);
      block(reflectedLight, x, -1.47, side * 3.875, 1.18, .04, .03);
      block(reveal, x, -3.88, side * 3.875, 1.05, .63, .024);
    }
    block(porcelain, side * 2.942, -.458, 0, 4.12, .038, 8);
    block(porcelain, 0, -.458, side * 2.442, 1.764, .038, 3.12);
  }
  flushGeometry(vaultBelow);

  // The fan is read through a circular safety grille at the vanishing point.
  const fan = new T.Group();
  fan.position.set(9.82, .825, 0);
  fan.rotation.y = -Math.PI / 2;
  group.add(fan);
  const disc = new T.CircleGeometry(.76, 48);
  mesh(fan, disc, rubber, 0, 0, -.054);
  mesh(fan, new T.TorusGeometry(.735, .044, 8, 40), dark, 0, 0, .008);
  mesh(fan, new T.TorusGeometry(.672, .024, 8, 40), bright, 0, 0, .103);
  mesh(fan, new T.TorusGeometry(.552, .010, 6, 36), steelRim, 0, 0, .114);
  mesh(fan, new T.TorusGeometry(.376, .010, 6, 36), steelRim, 0, 0, .114);
  mesh(fan, new T.TorusGeometry(.195, .010, 6, 28), steelRim, 0, 0, .114);
  for (let i = 0; i < 6; i++) {
    mesh(fan, unitBox, bright, 0, 0, .116, 1.313, .018, .022).rotation.z = i * Math.PI / 6;
  }
  const rotor = new T.Group();
  fan.add(rotor);
  const paddle = new T.Shape()
    .moveTo(.08, -.052)
    .quadraticCurveTo(.27, -.065, .565, -.229)
    .quadraticCurveTo(.653, -.143, .625, .014)
    .quadraticCurveTo(.35, .128, .085, .057)
    .closePath();
  const blade = new T.ExtrudeGeometry(paddle, { depth: .019, bevelEnabled: true, bevelSize: .01, bevelThickness: .009, bevelSegments: 1, curveSegments: 6 });
  for (let index = 0; index < 6; index++) {
    mesh(rotor, blade, steelRim, 0, 0, -.007).rotation.z = index * Math.PI / 3;
  }
  mesh(rotor, tube, bright, 0, 0, .035, .113, .083, .113).rotation.x = Math.PI / 2;

  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 162;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#2b393d";
    ctx.fillRect(0, 0, 512, 162);
    ctx.strokeStyle = "#9ca4a2";
    ctx.lineWidth = 3;
    ctx.strokeRect(9, 9, 494, 144);
    ctx.fillStyle = "#c5c4b0";
    ctx.font = "bold 56px monospace";
    ctx.fillText("04 / RETURN", 45, 76);
    ctx.font = "27px monospace";
    ctx.fillText("SERVICE ACCESS", 48, 123);
    const plate = new T.CanvasTexture(canvas);
    plate.colorSpace = T.SRGBColorSpace;
    mesh(group, new T.PlaneGeometry(.66, .21), new T.MeshStandardMaterial({ map: plate, roughness: .89 }), 2.08, 1.143, -1.309);
  }

  group.add(new T.HemisphereLight(0xbccbda, 0x4e4550, .91));
  const point = (color, intensity, distance, x, y, z) => {
    const light = new T.PointLight(color, intensity, distance, 2);
    light.position.set(x, y, z);
    group.add(light);
    return light;
  };
  point(0xc9dce8, 8.2, 6.1, -2.86, 1.46, -.9);
  point(0xa9d4de, 10, 6.5, 2.22, 1.45, -.86);
  point(0xe0cfb9, 4.1, 4.8, 3.94, .66, 1.01);
  point(0x81a9c2, 9.2, 5.2, 6.23, 1.44, .88);
  point(0x9cb3b8, 5.8, 4.1, 9.1, 1.425, -.75);
  const vaultSpill = point(0xcaddec, .2, 4.5, 0, -.48, 0);
  const ductBounce = point(0xcfe4f7, 0, 2.4, 0, .17, 0);
  const hatchTaskLamp = point(0xead2b1, 1.15, 1.84, .36, .47, 1.08);

  const rat = createChefRat(T);
  group.add(rat.group);

  function update(time, open, cameo) {
    const gate = T.MathUtils.clamp(open, 0, 1);
    const seeVault = (time >= 7 && time < 12 || time >= 64.5 && time <= 68) && gate > 0;
    grate.position.x = -1.74 * gate;
    vaultBelow.visible = seeVault;
    const lightThroughGrate = T.MathUtils.smoothstep(gate, 0, .23);
    if (seeVault) {
      for (const { material, openColor } of vaultSurfaces) {
        material.color.copy(closedColor).lerp(openColor, lightThroughGrate);
      }
    }
    vaultSpill.intensity = .20 + (seeVault ? 12 : 2.9) * gate;
    ductBounce.intensity = (seeVault ? 1.05 : .10) * gate;
    hatchTaskLamp.intensity = time >= 29 && time < 37 ? 1.6 : .36;
    rotor.rotation.z = time * .88;
    rat.update(time, T.MathUtils.clamp(cameo, 0, 1));
  }
  update(0, 0, 0);
  return { group, update };
}

function createChefRat(T) {
  const group = new T.Group();
  group.name = "Chef rat";
  const shadowSize = 64;
  const shadowPixels = new Uint8Array(shadowSize * shadowSize * 4);
  for (let y = 0; y < shadowSize; y++) {
    for (let x = 0; x < shadowSize; x++) {
      const u = (x + .5) / (shadowSize / 2) - 1;
      const v = (y + .5) / (shadowSize / 2) - 1;
      const body = Math.max(0, 1 - u * u - v * v) ** 2.8;
      const nearFeet = Math.exp(-((Math.abs(u) - .44) ** 2 * 49 + (Math.abs(v) - .33) ** 2 * 46));
      shadowPixels[(y * shadowSize + x) * 4 + 3] = 178 * body + 30 * nearFeet;
    }
  }
  const shadowMap = textureFromPixels(T, shadowPixels, shadowSize);
  const contactShadow = new T.Mesh(new T.PlaneGeometry(.58, .31), new T.MeshBasicMaterial({
    map: shadowMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  }));
  contactShadow.rotation.x = -Math.PI / 2;
  group.add(contactShadow);
  const bodyRig = new T.Group();
  group.add(bodyRig);
  const ball = new T.SphereGeometry(1, 20, 13);
  const soft = (color, roughness = .88) => new T.MeshStandardMaterial({ color, roughness });
  const pelt = soft(0x877870);
  const dorsal = soft(0x6d5b55);
  const cheek = soft(0xa08c7e);
  const muzzle = soft(0xb29d8d);
  const tailSkin = soft(0xa68079);
  const earSkin = soft(0xba8d89);
  const black = soft(0x170e13, .25);
  const nose = soft(0x613b40, .47);
  const pastry = soft(0xeee7d6, .85);
  const band = soft(0xc3baac, .89);

  const furPixels = new Uint8Array(64 * 64 * 4);
  const random = randomSequence(13264);
  for (let i = 0; i < furPixels.length; i += 4) {
    const grain = 234 + random() * 20;
    furPixels[i] = furPixels[i + 1] = furPixels[i + 2] = grain;
    furPixels[i + 3] = 255;
  }
  const hairs = textureFromPixels(T, furPixels, 64);
  for (const fur of [pelt, dorsal, cheek]) {
    fur.map = hairs;
    fur.bumpMap = hairs;
    fur.bumpScale = .002;
  }

  function oval(parent, material, x, y, z, sx, sy, sz, geometry = ball) {
    const shape = new T.Mesh(geometry, material);
    shape.position.set(x, y, z);
    shape.scale.set(sx, sy, sz);
    parent.add(shape);
    return shape;
  }

  const profile = new T.CatmullRomCurve3([
    new T.Vector3(-.231, .112, .001), new T.Vector3(-.197, .116, .067),
    new T.Vector3(-.118, .116, .091), new T.Vector3(-.038, .123, .085),
    new T.Vector3(.065, .132, .065), new T.Vector3(.118, .138, .043),
    new T.Vector3(.154, .142, .001),
  ]);
  const trunkLength = 22;
  const trunkSides = 20;
  const trunk = new T.PlaneGeometry(1, 1, trunkSides, trunkLength);
  const trunkPositions = trunk.attributes.position;
  const pigment = new Float32Array(trunkPositions.count * 3);
  const backColor = new T.Color(0x756661);
  const bellyColor = new T.Color(0xa39085);
  const furColor = new T.Color();
  for (let row = 0; row <= trunkLength; row++) {
    const crossSection = profile.getPoint(row / trunkLength);
    for (let col = 0; col <= trunkSides; col++) {
      const angle = col / trunkSides * Math.PI * 2;
      const vertical = Math.cos(angle);
      const index = row * (trunkSides + 1) + col;
      trunkPositions.setXYZ(index, crossSection.x, crossSection.y + crossSection.z * vertical,
        -crossSection.z * Math.sin(angle));
      furColor.copy(backColor).lerp(bellyColor, Math.max(0, -vertical) ** .7);
      furColor.toArray(pigment, index * 3);
    }
  }
  trunk.setAttribute("color", new T.BufferAttribute(pigment, 3));
  trunk.computeVertexNormals();
  const trunkNormals = trunk.attributes.normal;
  const normal = new T.Vector3();
  const seamNormal = new T.Vector3();
  for (let row = 0; row <= trunkLength; row++) {
    const first = row * (trunkSides + 1);
    const last = first + trunkSides;
    normal.fromBufferAttribute(trunkNormals, first)
      .add(seamNormal.fromBufferAttribute(trunkNormals, last)).normalize();
    trunkNormals.setXYZ(first, normal.x, normal.y, normal.z);
    trunkNormals.setXYZ(last, normal.x, normal.y, normal.z);
  }
  const coat = new T.MeshStandardMaterial({ vertexColors: true, map: hairs, bumpMap: hairs, bumpScale: .002, roughness: .93 });
  oval(bodyRig, coat, 0, 0, 0, 1, 1, 1, trunk);

  const head = new T.Group();
  head.position.set(.106, .146, 0);
  bodyRig.add(head);
  oval(head, pelt, .021, .018, 0, .097, .074, .066).rotation.z = -.16;
  oval(head, pelt, .066, .002, 0, .086, .051, .050).rotation.z = -.23;
  oval(head, muzzle, .122, -.014, 0, .044, .027, .031).rotation.z = -.07;
  oval(head, nose, .156, -.009, 0, .018, .016, .021);
  const glint = new T.MeshBasicMaterial({ color: 0xdedee0 });
  const whiskerMaterial = new T.LineBasicMaterial({ color: 0xc7baa9, transparent: true, opacity: .84 });
  for (const side of [-1, 1]) {
    oval(head, cheek, .048, -.021, side * .028, .052, .029, .032);
    oval(head, black, .070, .028, side * .043, .026, .030, .016);
    oval(head, glint, .076, .038, side * .056, .006, .006, .004);
    oval(head, glint, .061, .020, side * .056, .0028, .0028, .002);
    const ear = new T.Group();
    ear.position.set(-.027, .083, side * .051);
    ear.rotation.set(side * .45, side * -.15, .17);
    head.add(ear);
    oval(ear, dorsal, 0, 0, 0, .022, .045, .038);
    oval(ear, earSkin, .014, .003, 0, .012, .033, .029);
    oval(ear, cheek, .018, -.008, 0, .009, .018, .015);

    const whiskers = [];
    for (let i = 0; i < 3; i++) {
      whiskers.push(.125, -.025 + i * .009, side * .021, .120 + i * .011, -.029 + i * .017, side * .066);
      whiskers.push(.120 + i * .011, -.029 + i * .017, side * .066, .102 + i * .018, -.038 + i * .022, side * .108);
    }
    const feelers = new T.BufferGeometry();
    feelers.setAttribute("position", new T.Float32BufferAttribute(whiskers, 3));
    head.add(new T.LineSegments(feelers, whiskerMaterial));
  }

  const hat = new T.Group();
  hat.position.set(.009, .100, .003);
  hat.rotation.z = .14;
  head.add(hat);
  const cap = new T.CylinderGeometry(.056, .048, .068, 24);
  oval(hat, band, 0, .006, 0, 1, 1, 1, new T.CylinderGeometry(.052, .048, .024, 24));
  oval(hat, pastry, 0, .032, 0, 1, 1, 1, cap);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    oval(hat, pastry, Math.cos(angle) * .040, .071, Math.sin(angle) * .040, .037, .038, .037);
  }
  oval(hat, pastry, 0, .076, 0, .060, .034, .060);

  const paws = [];
  for (const side of [-1, 1]) {
    for (const front of [false, true]) {
      const foot = new T.Group();
      const x = front ? .109 : -.130;
      const z = side * (front ? .055 : .067);
      foot.position.set(x, .061, z);
      if (front && side === 1) foot.name = "Near front paw";
      bodyRig.add(foot);
      oval(foot, pelt, 0, 0, 0, front ? .018 : .040, .047, .027).rotation.z = front ? .19 : -.29;
      oval(foot, tailSkin, .017, -.041, 0, .033, .012, .023);
      for (let toe = -1; toe <= 1; toe++) {
        oval(foot, earSkin, .040, -.042, toe * .012, .014, .007, .006);
      }
      paws.push({ foot, front, side });
    }
  }

  // The tapering tail is a single skinned curve, updated in place.
  const rings = 21;
  const sides = 7;
  const points = new Float32Array(rings * sides * 3);
  const indices = [];
  for (let i = 0; i + 1 < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j;
      const b = i * sides + (j + 1) % sides;
      indices.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  const tail = new T.BufferGeometry();
  tail.setIndex(indices);
  tail.setAttribute("position", new T.BufferAttribute(points, 3).setUsage(T.DynamicDrawUsage));
  const tailMesh = new T.Mesh(tail, tailSkin);
  tailMesh.frustumCulled = false;
  bodyRig.add(tailMesh);

  const ease = (t) => {
    const unit = Math.max(0, Math.min(1, t));
    return unit * unit * (3 - 2 * unit);
  };

  function update(time, progress) {
    group.visible = progress > 0;
    if (!group.visible) return;
    const arrival = ease(progress / .58);
    const startle = T.MathUtils.clamp((progress - .753) / .126, 0, 1);
    const retreat = ease(startle);
    const hop = Math.sin(startle * Math.PI);
    const exit = T.MathUtils.smoothstep(time, 65.55, 67.42);
    const exitRun = Math.sin(exit * Math.PI);
    const running = (1 - ease((progress - .4) / .18)) * ease(progress / .12) + exitRun;
    const settle = ease((progress - .52) / .15);
    const settleDistance = ease((progress - .56) / .15);
    const touch = ease((progress - .65) / .095) * (1 - ease((progress - .755) / .069));
    const sniff = settleDistance * (1 - retreat);
    group.position.set(
      3.6 - 2.25 * arrival - .296 * settleDistance + .31 * retreat + .57 * exit,
      .091 * hop,
      .90 - .47 * arrival - .132 * settleDistance + .136 * retreat + .49 * exit,
    );
    contactShadow.position.set(-.025, .005 - group.position.y, 0);
    contactShadow.material.opacity = 1 - .52 * hop;
    contactShadow.scale.setScalar(1 + .15 * hop);
    group.rotation.y = Math.PI - .2 - .22 * sniff + .11 * retreat + 2.78 * exit;
    const gait = time * 26;
    bodyRig.position.y = .012 * Math.abs(Math.sin(gait)) * running + .003 * Math.sin(time * 7);
    bodyRig.rotation.z = .073 * Math.sin(gait) * running + .33 * hop;
    head.rotation.z = (.052 * Math.sin(time * 14) - .08) * sniff + .25 * hop;
    head.rotation.y = .068 * Math.sin(time * 8) - .36 * settle + .35 * retreat;
    hat.rotation.z = .14 + .10 * Math.sin(gait - .4) * running - .32 * hop;
    for (const { foot, front, side } of paws) {
      const offset = gait + (side * (front ? 1 : -1) < 0 ? Math.PI : 0);
      const reaching = Number(front && side === 1) * touch;
      foot.rotation.z = .52 * Math.sin(offset) * running + (front ? .60 : -.20) * hop + .71 * reaching;
      foot.position.x = (front ? .109 : -.130) + .105 * reaching;
      foot.position.y = .054 + .023 * Math.max(0, Math.cos(offset)) * running
        + .105 * reaching;
    }
    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1);
      const arch = Math.sin(t * Math.PI);
      const x = -.173 - t * .372;
      const y = .024 + .083 * Math.exp(-6 * t) + .046 * arch + .062 * hop * t;
      const z = .080 * Math.sin(t * 2.8 + time * 10) * t - .064 * arch;
      const radius = .019 * (1 - t) ** 1.3 + .002;
      for (let j = 0; j < sides; j++) {
        const angle = 2 * Math.PI * j / sides;
        const offset = (i * sides + j) * 3;
        points[offset] = x;
        points[offset + 1] = y + radius * Math.cos(angle);
        points[offset + 2] = z + radius * Math.sin(angle);
      }
    }
    tail.attributes.position.needsUpdate = true;
    tail.computeVertexNormals();
  }

  return { group, update };
}
