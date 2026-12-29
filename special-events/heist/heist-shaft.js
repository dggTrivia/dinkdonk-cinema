export function buildShaft(T, faces) {
  const [lead, second, gold = lead] = faces;
  const scene = new T.Scene();
  scene.background = new T.Color(0x10171b);
  const camera = new T.PerspectiveCamera(43, 16 / 9, .035, 40);
  const {lerp, clamp, smoothstep} = T.MathUtils;
  const v = (x, y, z) => new T.Vector3(x, y, z);
  const turn = Math.PI / 2;
  const vertical = v(0, 1, 0);
  const floats = new Set();
  const colors = new Set();
  const geometry = new Set();
  let seed = 714902;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function canvasTexture(w, h, paint) {
    const surface = document.createElement('canvas');
    surface.width = w;
    surface.height = h;
    paint(surface.getContext('2d'), w, h);
    const map = new T.CanvasTexture(surface);
    map.colorSpace = T.SRGBColorSpace;
    floats.add(map);
    return map;
  }

  function finish(kind) {
    const metal = kind === 'metal';
    const block = kind === 'block';
    return canvasTexture(512, 512, (ctx, w, h) => {
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const grain = random() - .5;
        for (let x = 0; x < w; x++) {
          const cloud = Math.sin(x * .029 + Math.sin(y * .053)) + Math.sin(x * .054 - y * .021);
          const dust = random() - .5;
          const level = metal ? 196 + 9 * grain + 7 * dust + 4 * cloud
            : 186 + 23 * dust + 8 * cloud + 8 * Math.sin(x * .009 + y * .011);
          const i = (y * w + x) * 4;
          image.data[i] = level + (metal ? -5 : 2);
          image.data[i + 1] = level;
          image.data[i + 2] = level + (metal ? 3 : -3);
          image.data[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
      for (let i = 0; i < 230; i++) {
        const x = random() * w;
        const y = random() * h;
        const edge = i % 4 === 0;
        ctx.fillStyle = edge ? 'rgba(90,84,65,.17)' : 'rgba(240,241,232,.17)';
        ctx.fillRect(x, y, 1 + random() * (metal ? 86 : 4), 1 + random() * (metal ? .7 : 3));
      }
      if (!block) return;
      for (let row = 0; row < 5; row++) {
        const y = row * h / 5;
        ctx.fillStyle = 'rgba(63,61,58,.36)';
        ctx.fillRect(0, y, w, 3);
        ctx.fillStyle = 'rgba(237,235,217,.25)';
        ctx.fillRect(0, y + 3, w, 2);
        for (let x = row % 2 ? -w / 4 : 0; x < w; x += w / 2) {
          ctx.fillStyle = 'rgba(82,79,65,.32)';
          ctx.fillRect(x, y + 3, 3, h / 5 - 3);
        }
      }
    });
  }

  const concrete = finish('concrete'), block = finish('block'), brushed = finish('metal');
  const glow = canvasTexture(96, 96, (ctx) => {
    const ramp = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    ramp.addColorStop(0, '#ffffff');
    ramp.addColorStop(.22, '#ffffff88');
    ramp.addColorStop(.54, '#ffffff2c');
    ramp.addColorStop(1, '#ffffff00');
    ctx.fillStyle = ramp;
    ctx.fillRect(0, 0, 96, 96);
  });
  const shadowMap = canvasTexture(96, 96, (ctx) => {
    const ramp = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    ramp.addColorStop(0, '#ffffffff');
    ramp.addColorStop(.26, '#ffffffc8');
    ramp.addColorStop(.6, '#ffffff48');
    ramp.addColorStop(1, '#ffffff00');
    ctx.fillStyle = ramp;
    ctx.fillRect(0, 0, 96, 96);
  });

  function surface(color, roughness = .8, metalness = .06, map = null) {
    const material = new T.MeshStandardMaterial({color, roughness, metalness, map});
    colors.add(material);
    return material;
  }

  function basic(color, params = {}) {
    const material = new T.MeshBasicMaterial({color, ...params});
    colors.add(material);
    return material;
  }

  const plaster = surface(0x7d7970, .94, 0, block);
  const basePaint = surface(0x4c5650, .82, .12, concrete);
  const oldStone = surface(0x717173, .92, 0, concrete);
  const floor = [0x79726a, 0x746e66, 0x7d776e, 0x72716e].map(color => surface(color, .91, 0, concrete));
  const black = surface(0x222424, .79, .10);
  const rail = surface(0xbe6d2b, .48, .28, brushed);
  const worn = surface(0xb89a73, .43, .44, brushed);
  const rubber = surface(0x292928, .83);
  const hotPipe = surface(0x86513a, .52, .3, brushed);
  const bluePipe = surface(0x3f5f63, .43, .32, brushed);
  const rustySteel = surface(0x66655e, .59, .32, brushed);
  const silver = surface(0x90a3ac, .44, .32, brushed);
  const lip = surface(0xaab7b9, .38, .39, brushed);
  const panel = surface(0x515b54, .47, .25, brushed);
  const darkPanel = surface(0x343b3b, .57, .27, brushed);
  const cream = surface(0xa9a296, .68, .1, concrete);
  const amber = basic(0xffd19b);
  const ice = basic(0xc9ebfe);
  const red = basic(0xf06038);
  const diodeGreen = basic(0x9cf9a0);
  const doorPaint = surface(0x302c38, .57, .06, concrete);
  const doorTrim = surface(0x42333a, .51, .2, brushed);
  const cinemaWall = surface(0x342631, .82, .07, concrete);
  const hardware = surface(0x7a6a57, .41, .42, brushed);
  const grille = surface(0x252e30, .62, .24);

  const cube = new T.BoxGeometry(1, 1, 1);
  const cylinder = new T.CylinderGeometry(.5, .5, 1, 12);
  geometry.add(cube);
  geometry.add(cylinder);
  const matrix = new T.Matrix4();
  const rotation = new T.Quaternion();
  const euler = new T.Euler();
  const batches = new Map();

  function place(material, shape, dimensions, point, quaternion, parent) {
    if (parent) {
      const object = new T.Mesh(shape, material);
      object.position.copy(point);
      object.scale.copy(dimensions);
      object.quaternion.copy(quaternion);
      parent.add(object);
      return object;
    }
    let shapes = batches.get(material);
    if (!shapes) batches.set(material, shapes = new Map());
    let entries = shapes.get(shape);
    if (!entries) shapes.set(shape, entries = []);
    entries.push(new T.Matrix4().compose(point, quaternion, dimensions));
  }

  function box(material, w, h, d, x, y, z, pose = [0, 0, 0], parent) {
    rotation.setFromEuler(euler.set(...pose));
    return place(material, cube, v(w, h, d), v(x, y, z), rotation, parent);
  }

  function pipe(material, radius, start, end) {
    const from = v(...start), to = v(...end);
    const delta = to.clone().sub(from);
    rotation.setFromUnitVectors(vertical, delta.clone().normalize());
    place(material, cylinder, v(radius * 2, delta.length(), radius * 2),
      from.lerp(to, .5), rotation);
  }

  function decal(w, h, x, y, z, heading, paint, pose = [0, 0, 0], parent = scene) {
    const texture = canvasTexture(512, 256, paint);
    const material = basic(0xffffff, {map:texture, transparent:true, depthWrite:false});
    const shape = new T.PlaneGeometry(w, h);
    geometry.add(shape);
    const sign = new T.Mesh(shape, material);
    sign.position.set(x, y, z);
    sign.rotation.set(pose[0], heading, pose[2]);
    parent.add(sign);
    return sign;
  }

  function label(title, subtitle, serial, bg = '#242c2b', ink = '#ddd2b5') {
    return (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = ink;
      ctx.font = '700 51px Arial';
      ctx.fillText(title, 34, 106);
      ctx.font = '700 25px Arial';
      ctx.fillText(subtitle, 36, 155);
      ctx.font = '700 20px monospace';
      ctx.fillText(serial, 36, 206);
      for (const x of [24, w - 24]) for (const y of [24, h - 24]) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    };
  }

  function hazard(ctx, w, h) {
    ctx.fillStyle = '#2b2927';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#aa792f';
    for (let x = -256; x < w; x += 86) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 42, h);
      ctx.lineTo(x + 146, 0);
      ctx.lineTo(x + 104, 0);
      ctx.fill();
    }
    ctx.fillStyle = '#2d26231d';
    for (let i = 0; i < 450; i++) ctx.fillRect(random() * w, random() * h, random() * 8, 1 + random() * 3);
  }

  function practical(x, y, z, color, width, power, reach, heading = 0, cold = false) {
    const pose = [0, heading, 0];
    box(black, width + .16, .16, .17, x, y, z, pose);
    box(cold ? ice : amber, width, .081, .18, x, y - .018, z, pose);
    for (const end of [-1, 1]) {
      box(rustySteel, .062, .17, .22, x + Math.cos(heading) * end * width / 2, y,
        z - Math.sin(heading) * end * width / 2, pose);
    }
    const lamp = new T.PointLight(color, power, reach, 1.62);
    lamp.position.set(x + .06, y - .24, z + .12);
    scene.add(lamp);
    const bloom = new T.Sprite(new T.SpriteMaterial({
      map:glow, color, transparent:true, opacity:.26, blending:T.AdditiveBlending, depthWrite:false,
    }));
    colors.add(bloom.material);
    bloom.position.copy(lamp.position);
    bloom.position.y += .16;
    bloom.scale.set(width * 2.1, cold ? .62 : .78, 1);
    scene.add(bloom);
    return lamp;
  }

  // The left auditorium doorway, machine shop, and open ladder chase.
  for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) {
    box(floor[(i + 3 * j) % floor.length], 1.27, .11, 1.18, -3.855 + i * 1.285, -.06, -2.72 + j * 1.193);
  }
  box(black, 9.2, .14, 7.55, 0, -.16, .31);
  box(oldStone, 8.9, 3.7, .23, 0, 1.85, -3.36);
  for (const x of [-4.55, 4.55]) {
    box(plaster, .25, 3.75, 7.4, x, 1.875, .25);
    box(basePaint, .3, 1.07, 7.4, x, .535, .25);
    box(rustySteel, .32, .06, 7.4, x, 1.08, .25);
  }
  box(basePaint, 8.95, 1.07, .27, 0, .535, -3.34);
  box(rustySteel, 8.95, .06, .29, 0, 1.08, -3.33);
  for (const [x, w] of [[-3.83, 1.45], [1.52, 6.02]]) {
    box(plaster, w, 3.7, .28, x, 1.85, 3.85);
    box(cinemaWall, w, 3.7, .08, x, 1.85, 4.029);
    box(basePaint, w, 1.02, .3, x, .51, 3.83);
  }
  box(plaster, 1.76, 1.17, .3, -2.28, 3.11, 3.84);
  box(cinemaWall, 1.76, 1.17, .09, -2.28, 3.11, 4.041);
  box(oldStone, 9.25, .22, 5.19, 0, 3.81, 1.37);
  box(oldStone, 4.46, .22, 2.34, -2.37, 3.81, -2.37);
  box(oldStone, 1.7, .22, 2.34, 3.72, 3.81, -2.37);
  for (const z of [1.25, 3.19, -1.26]) box(rustySteel, 8.93, .17, .105, 0, 3.63, z);

  box(cinemaWall, .24, 3.52, 3.7, -3.61, 1.76, 5.71);
  box(cinemaWall, .24, 3.52, 3.7, -.86, 1.76, 5.71);
  box(doorPaint, 2.64, .09, 3.84, -2.24, -.06, 5.87);
  box(black, 2.95, .12, 3.6, -2.24, 3.14, 5.87);
  for (const x of [-3.13, -1.44]) {
    box(doorTrim, .13, 2.52, .36, x, 1.26, 3.93);
    box(hardware, .041, 2.5, .36, x + (x < -2 ? .049 : -.049), 1.25, 3.914);
  }
  box(doorTrim, 1.82, .13, .39, -2.285, 2.54, 3.93);
  box(rail, 1.77, .029, .26, -2.285, .012, 3.9);
  box(doorTrim, 1.78, .11, .053, -2.285, 2.51, 4.139);
  const door = new T.Group();
  scene.add(door);
  door.position.set(-3.085, 0, 3.858);
  box(doorPaint, 1.64, 2.45, .085, .82, 1.24, 0, undefined, door);
  box(doorTrim, 1.45, 2.22, .039, .82, 1.23, .054, undefined, door);
  box(doorPaint, 1.37, 2.17, .045, .82, 1.23, .065, undefined, door);
  box(hardware, .88, .046, .064, 1.081, 1.02, .112, undefined, door);
  box(doorTrim, 1.56, .26, .035, .82, .17, .064, undefined, door);
  decal(.81, .405, -2.28, 2.8, 4.122, 0, label('SERVICE', 'AUTHORIZED ACCESS', 'DOOR M04'));
  decal(.9, .45, -2.3, 2.86, 3.683, Math.PI, label('AUDITORIUM', 'KEEP CLOSED', 'DOOR M04'));

  // The utility panels, drain, conduit, and overhead plumbing.
  for (const [i, x] of [-3.34, -2.33, -1.3].entries()) {
    box(black, .89, 2.03, .62, x, 1.087, -2.98);
    box(panel, .85, 1.98, .62, x, 1.1, -2.926);
    box(darkPanel, .77, .87, .03, x, 1.50, -2.599);
    box(cream, .64, .47, .03, x, 1.66, -2.57);
    box(grille, .66, .472, .023, x, .5, -2.595);
    for (let n = 0; n < 8; n++) {
      box(rustySteel, .61, .018, .03, x, .323 + n * .05, -2.576);
    }
    box(rustySteel, .04, .29, .06, x + .32, 1.09, -2.555);
    for (let n = 0; n < 3; n++) {
      box(black, .08, .082, .027, x - .24 + n * .135, 1.19, -2.555);
      box(n === i ? red : diodeGreen, .036, .029, .012, x - .24 + n * .135, 1.19, -2.536);
    }
    decal(.582, .291, x, 1.65, -2.548, 0, label(['SUPPLY', 'EXHAUST', 'BYPASS'][i], 'AIR HANDLING', 'CTRL 0' + (i + 1)));
  }
  decal(1.48, .74, -2.42, 2.72, -3.23, 0, label('MECHANICAL', 'AIR HANDLING / 04', 'ACCESS ABOVE'));
  decal(.88, .44, 2.62, 1.62, -3.228, 0, label('CAUTION', 'LADDER ACCESS', 'FALL HAZARD', '#b27e37', '#29261f'));
  for (const [i, z] of [-2.78, -2.46, -2.11].entries()) {
    const y = 3.35 - i * .13;
    const finish = i ? hotPipe : bluePipe;
    pipe(finish, .091 - i * .012, [-4.43, y, z], [.25, y, z]);
    pipe(finish, .072 - i * .012, [-4.38, 1.48, z], [-4.38, y, z]);
    for (const x of [-3.83, -2.4, -.78]) {
      pipe(rustySteel, .107 - i * .011, [x - .04, y, z], [x + .04, y, z]);
      box(black, .046, .29, .046, x, 3.56, z);
    }
  }
  for (const x of [-3.76, -2.34, -1.31]) {
    pipe(rustySteel, .036, [x, 2.03, -2.81], [x, 3.24, -2.81]);
    pipe(rustySteel, .040, [x - .095, 3.24, -2.811], [x + .095, 3.24, -2.811]);
  }
  for (const y of [.42, .63, 2.37]) {
    pipe(bluePipe, .047, [4.35, y, -2.92], [4.35, y, 2.11]);
    for (const z of [-2.2, -.57, 1.18]) pipe(rustySteel, .062, [4.35, y, z - .048], [4.35, y, z + .048]);
  }
  box(darkPanel, .52, 1.53, .74, 4.28, 1.47, .45);
  box(rustySteel, .046, 1.37, .64, 3.995, 1.48, .45);
  box(red, .054, .107, .112, 3.955, 1.91, .45);
  box(amber, .054, .069, .075, 3.951, 1.71, .45);
  decal(.65, .325, 3.964, 1.21, .45, -turn, label('ISOLATOR', 'MAIN FEED', '480 V'));
  box(black, 1.76, .024, .43, 1.41, .008, -1.71);
  for (let i = 0; i < 22; i++) box(rustySteel, .018, .009, .389, .584 + i * .078, .026, -1.71);
  decal(2.01, .21, 1.38, .031, -1.37, 0, hazard, [-turn, 0, 0]);

  // Continuous aluminum rungs and their wall anchors make the height legible.
  const ladderX = 1.43, ladderZ = -2.67, rungPitch = .403;
  for (const side of [-1, 1]) {
    const x = ladderX + side * .46;
    box(rail, .092, 8.67, .114, x, 4.365, ladderZ);
    box(worn, .016, 8.67, .026, x - side * .05, 4.365, ladderZ + .052);
    for (let y = .4; y < 8.2; y += 1.24) {
      box(rail, .118, .095, .57, x, y, -2.955);
      box(rustySteel, .204, .165, .052, x, y, -3.167);
      for (const dy of [-.052, .052]) {
        pipe(worn, .019, [x, y + dy, -3.14], [x, y + dy, -3.105]);
      }
    }
    box(rustySteel, .26, .071, .3, x, .035, ladderZ);
    box(rail, .105, .1, .109, x, 8.694, ladderZ);
  }
  for (let i = 0; i <= 19; i++) {
    const y = rungPitch * i + .292;
    pipe(worn, .033, [ladderX - .468, y, ladderZ], [ladderX + .468, y, ladderZ]);
    pipe(rustySteel, .038, [ladderX - .368, y, ladderZ], [ladderX + .368, y, ladderZ]);
    for (const end of [-1, 1]) {
      box(rail, .108, .071, .105, ladderX + end * .432, y, ladderZ);
    }
  }

  // Three sides and a front wall leave a real vertical path through the room ceiling.
  for (let i = 0; i < 4; i++) {
    const y = 4.48 + i * 1.2;
    box(oldStone, 2.78, i===3 ? .65 : 1.17, .2, 1.42, i===3 ? y-.26 : y, -3.367);
    box(silver, .16, 1.18, 2.29, .032, y, -2.242);
    box(silver, .16, 1.18, 2.29, 2.81, y, -2.242);
    box(darkPanel, 2.768, 1.19, .14, 1.42, y, -1.104);
    for (const x of [.135, 2.705]) {
      box(lip, .075, 1.195, .072, x, y, -3.17);
      box(rustySteel, .044, .044, 2.13, x, y - .59, -2.19);
      box(black, .09, 1.2, .079, x, y, -1.22);
    }
    box(rustySteel, 2.76, .042, .043, 1.43, y - .595, -3.206);
    for (const x of [.57, 2.32]) {
      pipe(lip, .024, [x, y - .47, -3.264], [x, y - .47, -3.223]);
    }
  }
  for (const x of [.18, 2.67]) box(rustySteel, .145, .23, 2.51, x, 3.84, -2.28);
  box(rustySteel, 2.55, .23, .13, 1.42, 3.84, -1.03);
  decal(2.48, .16, 1.42, 3.83, -.96, 0, hazard);
  pipe(bluePipe, .059, [.42, 3.62, -3.03], [.42, 8.22, -3.03]);
  pipe(rustySteel, .042, [2.47, 3.45, -3.14], [2.47, 8.88, -3.14]);
  for (const y of [4.42, 5.66, 6.89, 8.07]) {
    pipe(rustySteel, .078, [.42, y - .048, -3.03], [.42, y + .048, -3.03]);
    pipe(black, .06, [2.47, y - .041, -3.14], [2.47, y + .041, -3.14]);
  }
  for (const x of [.46, 2.39]) box(silver, .48, .101, 2.19, x, 8.09, -2.23);
  box(lip, 2.25, .097, .32, 1.43, 8.099, -3.112);
  box(lip, 2.27, .108, .16, 1.42, 8.10, -1.18);
  box(silver, 2.8, 1.22, .16, 1.42, 8.97, -1.07);
  for (const x of [.053, 2.807]) box(silver, .15, 1.63, 2.23, x, 8.94, -2.21);
  box(lip, 2.87, .11, 2.42, 1.43, 9.73, -2.24);
  for (const x of [.252, 2.608]) box(darkPanel, .59, 1.42, .12, x, 8.81, -3.29);
  box(darkPanel, 2.75, .31, .13, 1.43, 9.56, -3.28);

  // Cold end of the chase uses separate galvanized sections and flange ribs.
  for (let i = 0; i < 6; i++) {
    const z = -3.8 - i * 1.104;
    for (const side of [-1, 1]) {
      const x = 1.43 + side * .92;
      box(silver, .106, 1.32, 1.095, x, 8.788, z);
      box(lip, .18, 1.36, .069, x - side * .041, 8.795, z + .52);
      box(darkPanel, .023, .14, 1.083, x - side * .057, 8.159, z);
      box(rustySteel, .032, .026, 1.09, x - side * .073, 9.37, z);
    }
    box(silver, 1.91, .1, 1.095, 1.43, 8.09, z);
    box(silver, 1.90, .09, 1.095, 1.43, 9.443, z);
    box(lip, 1.77, .025, .058, 1.43, 8.147, z + .516);
    box(lip, 1.77, .05, .079, 1.43, 9.385, z + .516);
  }
  box(grille, 1.83, 1.29, .105, 1.43, 8.79, -10.09);
  decal(.8, .4, 2.706, 8.93, -2.45, -turn, label('AIR RETURN', 'AHU 04 / UPPER', 'SHAFT M04', '#253438', '#d8ded6'));

  scene.add(new T.HemisphereLight(0xb5cbd2, 0x61504a, 1.38));
  practical(-2.76, 2.58, -2.91, 0xffae61, .96, 17, 7.7);
  practical(2.96, 2.93, -2.988, 0xffb977, .79, 10, 6.8);
  practical(-3.76, 3.51, .53, 0xffbf83, 1.72, 19, 7.4, turn);
  practical(-2.27, 2.74, 4.16, 0xa0a3cf, .5, 2.1, 3.4, 0, true);
  practical(.31, 5.14, -2.76, 0xffb36a, .45, 6.0, 4.7, turn);
  practical(2.58, 6.95, -2.62, 0xafd6ec, .54, 7.3, 4.5, turn, true);
  practical(1.45, 9.22, -3.57, 0xa8d6f6, .97, 8.7, 5.2, 0, true);
  practical(1.40, 9.28, -6.92, 0x9bc2e0, 1.06, 4.4, 4.4, 0, true);
  const roomFill = new T.PointLight(0xc9b5a6, 8, 10.5, 1.7);
  roomFill.position.set(.95, 2.42, 1.85);
  scene.add(roomFill);
  const coolFill = new T.PointLight(0xb2d4ef, 4.5, 6.1, 1.6);
  coolFill.position.set(1.7, 8.67, -1.98);
  scene.add(coolFill);

  for (const [material, shapes] of batches) for (const [shape, entries] of shapes) {
    const group = new T.InstancedMesh(shape, material, entries.length);
    entries.forEach((transform, index) => group.setMatrixAt(index, transform));
    group.computeBoundingSphere();
    scene.add(group);
  }

  const plane = new T.PlaneGeometry(1, 1);
  geometry.add(plane);
  const portraits = [lead, second, gold].map(({map}) => basic(0xffffff, {
    map, alphaTest:.12, side:T.DoubleSide,
  }));
  const actors = [0, 1].map(i => {
    const card = new T.Mesh(plane, portraits[i]);
    const size = i ? .64 : .69;
    card.scale.set(size, size, 1);
    scene.add(card);
    return card;
  });
  const contact = actors.map(() => {
    const shadow = new T.Mesh(plane, basic(0x0a0809, {
      map:shadowMap, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1,
    }));
    shadow.rotation.x = -turn;
    shadow.scale.set(1.08, .63, 1);
    scene.add(shadow);
    return shadow;
  });
  const wallContact = actors.map(() => {
    const shadow = new T.Mesh(plane, basic(0x17120e, {
      map:shadowMap, transparent:true, depthWrite:false,
    }));
    shadow.scale.set(.9, .8, 1);
    scene.add(shadow);
    return shadow;
  });
  const goldGlint = new T.Sprite(new T.SpriteMaterial({
    map:glow, color:0xffce74, transparent:true, opacity:.36,
    blending:T.AdditiveBlending, depthWrite:false,
  }));
  colors.add(goldGlint.material);
  goldGlint.scale.set(1.36, 1.36, 1);
  scene.add(goldGlint);

  function ease(t, a, b) {
    return smoothstep(t, a, b);
  }

  function progress(t, a, b) {
    return clamp((t - a) / (b - a), 0, 1);
  }

  function follow(card, t, keys) {
    let next = keys.findIndex(key => t < key[0]);
    next = next < 0 ? keys.length - 1 : Math.max(1, next);
    const [a, x, y, z] = keys[next - 1];
    const [b, xx, yy, zz] = keys[next];
    const u = progress(t, a, b);
    card.position.set(lerp(x, xx, u), lerp(y, yy, u), lerp(z, zz, u));
  }

  const mount = [3.68, 4.49];
  const rungTime = .27, holdStart = 6.11, holdLength = .49, rungCount = 19;
  const climbEnd = mount.map(start => start + rungCount * rungTime + holdLength);
  const approach = [
    [[0,-2.54,.38,5.15], [.8,-2.53,.38,4.18], [1.33,-2.33,.38,3.23],
      [2.08,-1.18,.38,1.45], [2.84,.64,.38,-.91], [3.48,1.61,.42,-2.30],
      [mount[0],1.62,.89,-2.25], [climbEnd[0],1.62,8.547,-2.25], [9.56,1.59,8.68,-2.5],
      [9.74,1.59,8.65,-2.77], [10.08,1.58,8.60,-3.35], [12,1.70,8.49,-5.58]],
    [[0,-1.88,.36,5.92], [1.05,-1.92,.36,4.68], [1.76,-2.06,.36,3.46],
      [2.35,-1.66,.36,1.70], [3.11,-.09,.36,-.37], [4.24,1.22,.38,-2.16],
      [mount[1],1.22,.89,-2.21], [climbEnd[1],1.22,8.547,-2.21], [10.37,1.22,8.64,-2.52],
      [10.55,1.19,8.61,-2.79], [10.96,1.18,8.55,-3.47], [12,1.14,8.47,-4.74]],
  ];
  const slideStart = [.96, 1.38], touchdown = [2.90, 3.37];
  const retreat = [
    [[0,1.71,8.49,-4.89], [.62,1.67,8.58,-3.39], [slideStart[0],1.63,8.54,-2.31],
      [1.20,1.64,8.11,-2.27], [1.48,1.65,7.24,-2.25], [2.25,1.66,3.39,-2.27],
      [2.74,1.67,.82,-2.17], [touchdown[0],1.60,.305,-1.82], [3.16,1.14,.37,-1.39],
      [3.53,.43,.38,-.65], [4.22,-1.15,.38,1.03], [4.90,-2.41,.38,3.08],
      [5.28,-2.61,.38,4.24], [6,-2.66,.38,5.60]],
    [[0,1.11,8.47,-5.55], [1.08,1.15,8.56,-3.48], [slideStart[1],1.22,8.54,-2.32],
      [1.69,1.20,8.02,-2.24], [1.99,1.19,6.98,-2.23], [2.74,1.19,3.15,-2.26],
      [3.21,1.18,.83,-2.15], [touchdown[1],1.18,.302,-1.87], [3.62,.95,.35,-1.42],
      [4.01,.28,.36,-.58], [4.61,-1.03,.36,1.04], [5.25,-1.98,.36,3.12],
      [5.62,-1.89,.36,4.13], [6,-1.88,.36,5.08]],
  ];

  function climbPose(card, time, index) {
    const elapsed = time - mount[index] - clamp(time - holdStart, 0, holdLength);
    const rungs = clamp(elapsed / rungTime, 0, rungCount);
    const phase = rungs % 1;
    const step = Math.floor(rungs) + ease(phase, .12, .84);
    const side = Math.sin(Math.PI * step);
    const settle = Math.sin(Math.PI * ease(phase, 0, 1));
    const look = ease(time, holdStart, holdStart + .20)
      * (1 - ease(time, holdStart + .31, holdStart + holdLength));
    card.position.x += .105 * side + (index ? -.08 : .06) * look;
    card.position.y = .89 + rungPitch * step - .07 * look;
    card.position.z += .065 * settle + .071 * look;
    return [.23 * side + (index ? -.14 : .20) * look, -.23 * look, .16 * look];
  }

  function shot(position, target, fov, roll = 0) {
    camera.position.set(...position);
    camera.up.set(0, 1, 0);
    camera.lookAt(...target);
    camera.rotateZ(roll);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function frame(t, back = false) {
    const routes = back ? retreat : approach;
    const time = clamp(t, 0, back ? 6 : 12);
    const e = (a, b) => ease(time, a, b);
    const open = back ? e(4.16, 4.82) : e(0, .72) * (1 - e(2.02, 3.25));
    door.rotation.y = open * 1.82;
    actors[0].material = portraits[back ? 2 : 0];
    const posing = [];
    for (const [i, card] of actors.entries()) {
      follow(card, time, routes[i]);
      const land = touchdown[i];
      const impact = back ? e(land - .05, land) * (1 - e(land, land + .17)) : 0;
      const run = back ? e(land + .09, land + .32) : 1 - e(mount[i] - .43, mount[i] - .18);
      const cadence = (back ? 21 : 12) * time + i * 2.43;
      const bounce = (back ? .094 : .066) * Math.abs(Math.sin(cadence)) * run;
      const sliding = back ? e(slideStart[i], slideStart[i] + .17) * (1 - e(land - .16, land)) : 0;
      const stumble = !back ? e(climbEnd[i], climbEnd[i] + .25)
        * (1 - e(climbEnd[i] + .47, climbEnd[i] + .76)) : 0;
      card.position.y += bounce;
      card.position.x += .04 * Math.sin(cadence) * run + .086 * Math.sin(time * 34 + i) * sliding;
      card.position.z += .03 * Math.cos(time * 28 + i * 1.4) * sliding;
      const size = (i ? .64 : .69) * (1 + impact * .22);
      card.scale.set(size, size * (1 - impact * .28 - stumble * .12), 1);
      let roll = (.1 * Math.sin(cadence) + (back ? -.11 : .035)) * run;
      roll += sliding * ((i ? .22 : -.26) + .18 * Math.sin(time * 26 + i));
      roll += stumble * (i ? -.31 : .27);
      const climbs = !back && time >= mount[i] && time < climbEnd[i];
      const [climbRoll, pitch, yaw] = climbs ? climbPose(card, time, i) : [0, 0, 0];
      const inDuct = card.position.z < -3.33 && card.position.y > 8.14;
      const onFloor = back ? e(land - .10, land + .08) : 1 - e(mount[i] - .17, mount[i]);
      posing.push({roll:roll + climbRoll, pitch:pitch + .11 * sliding + .23 * stumble,
        yaw, bounce, inDuct, onFloor});
      const shadow = contact[i];
      shadow.visible = inDuct || onFloor > 0;
      shadow.position.set(card.position.x + .036, inDuct ? 8.161 : .038, card.position.z + .057);
      shadow.scale.set(.94 + bounce * 2 + .36 * impact, .7 + bounce * 2, 1);
      shadow.material.opacity = (.84 - bounce * 1.85) * (inDuct ? .94 : onFloor);
      const wall = wallContact[i];
      wall.visible = climbs || sliding > .01;
      wall.position.set(card.position.x + .14, card.position.y - .12, -3.207);
      wall.material.opacity = card.position.y > 7.94 ? 0 : .49;
    }
    const y = actors[0].position.y;
    const otherY = actors[1].position.y;
    const middle = actors[0].position.clone().lerp(actors[1].position, .49);

    if (!back && time < 1.62) {
      const dolly = e(.3, 1.62);
      shot([-2.26, .78 + .14 * dolly, 7.43 - 1.06 * dolly],
        [-2.27, .51, middle.z - .52], 56);
    } else if (!back && time < 2.01) {
      const track = e(1.62, 2.01);
      shot([-3.02 + .44 * track, .85, 1.15 - .28 * track],
        [middle.x, .47, middle.z], 62, -.02);
    } else if (!back && time < 3.51) {
      const track = e(2.01, 3.51);
      shot([2.62 - .85 * track, 1.18 - .21 * track, 1.86 - .47 * track],
        [middle.x, .5 + .1 * track, middle.z], 60 + 3 * track, -.02);
    } else if (!back && time < 4.72) {
      const tilt = e(3.51, 4.72);
      shot([.11 + .36 * tilt, .69 + .82 * tilt, .23 - .92 * tilt],
        [middle.x, middle.y + .17, -2.28], 63 + 17 * tilt, -.035);
    } else if (!back && time < 10.91) {
      const pull = e(7.4, 10.91);
      const overhead = e(7.33,8.72)*(1-e(9.22,10.5));
      const glance = e(holdStart, holdStart + .28) * (1 - e(holdStart + .31, holdStart + holdLength));
      shot([2.65 - .48 * pull - .40 * overhead, Math.min(9.33, y + .37 + .15 * glance + .65 * overhead), -1.25 + .028 * pull - .32 * overhead],
        [middle.x -.04, middle.y + .1 -.11 * glance, middle.z - .05], 73 + 3 * glance - 4 * pull,
        -.075 + .16 * pull);
    } else if (!back) {
      const carry = e(10.91, 12);
      shot([1.00 + .04 * carry, 8.77 + .06 * carry, -6.26 - 1.26 * carry],
        [middle.x, middle.y, middle.z], 56 - 6 * carry);
    } else if (time < .9) {
      const draw = e(0, .9);
      shot([1.42 + .21 * draw, 8.80 + .13 * draw, -2.36 + 1.04 * draw],
        [middle.x, middle.y, middle.z], 55 + 8 * draw);
    } else if (time < 2.76) {
      const drop = e(.90, 2.76);
      const chase = e(1.78, 2.19);
      shot([2.03 + .34 * chase, Math.min(9.29, otherY + .40), -1.43 - .06 * chase],
        [middle.x, middle.y + .34 * e(1.26, 1.76), middle.z], 78 + 5 * drop,
        .12 + .028 * Math.sin(time * 27));
    } else if (time < 3.92) {
      const skid = e(2.76, 3.92);
      const catchUp = e(2.76, 2.91) * (1 - e(3.10, 3.33));
      const kick = .024 * (Math.sin((time - touchdown[0]) * 57) * e(2.90, 2.92) * (1 - e(2.93, 3.12))
        + Math.sin((time - touchdown[1]) * 60) * e(3.37, 3.39) * (1 - e(3.40, 3.57)));
      shot([2.22 + .59 * skid, .92 + kick, .27 + .88 * skid],
        [middle.x, .25 + Math.min(1.38, middle.y * .91) - .23 * catchUp, middle.z],
        65 - 6 * skid + 6 * catchUp, -.062 + kick);
    } else if (time < 4.62) {
      const pull = progress(time, 3.92, 4.62);
      shot([.65 - 1.56 * pull, .81 + .13 * pull, 2.76 + .74 * pull],
        [middle.x, middle.y + .04, middle.z], 64, .035);
    } else {
      const pull = progress(time, 4.62, 6);
      shot([-2.77, .76 + .17 * pull, 5.72 + 1.84 * pull],
        [middle.x, middle.y + .04, middle.z], 55 + 8 * pull, .05 * (1 - pull));
    }

    for (const [i, card] of actors.entries()) {
      card.quaternion.copy(camera.quaternion);
      const {roll, pitch, yaw, bounce, inDuct, onFloor} = posing[i];
      card.rotateX(pitch);
      card.rotateY(yaw);
      card.rotateZ(roll);
      const face = i ? second : back ? gold : lead;
      if (inDuct || onFloor > 0) {
        const clearance = (face.floorClearance?.(card.quaternion) ?? .5)
          * Math.min(card.scale.x, card.scale.y);
        const floorY = (inDuct ? 8.165 : .025) + clearance + bounce;
        card.position.y = lerp(card.position.y, floorY, inDuct ? .75 : onFloor);
      }
    }
    goldGlint.visible = back;
    goldGlint.position.copy(actors[0].position).add(v(0, 0, -.04).applyQuaternion(camera.quaternion));
    goldGlint.material.opacity = .21 + .06 * Math.sin(time * 6.3);
  }

  function dispose() {
    geometry.forEach(shape => shape.dispose());
    colors.forEach(material => material.dispose());
    floats.forEach(texture => texture.dispose());
    scene.clear();
  }

  frame(0);
  return {scene, camera, frame, dispose};
}
