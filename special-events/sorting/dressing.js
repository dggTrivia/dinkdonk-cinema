// Set dressing stays on the ceremony model so it shares the stage reveal and lifecycle.
export function createDressing({T, model, stage, at, win}) {
 const table = at('HighTable');
 const shadow = contactShadows(T, stage, table);
 const glass = windowGlass(T, stage, win);
 finishMaterials(T, model);
 tableSettings(T, table, win);
 const atmosphere = roomAtmosphere(T, stage, win);
 return (t, _u, light) => {
  glass.emissiveIntensity = .43 + .04 * light;
  shadow.opacity = .83 + .13 * light;
  atmosphere(t, light);
 };
}

function canvasTexture(T, win, width, height, draw) {
 const canvas = win.document.createElement('canvas');
 canvas.width = width;
 canvas.height = height;
 draw(canvas.getContext('2d'), width, height);
 const texture = new T.CanvasTexture(canvas);
 texture.colorSpace = T.SRGBColorSpace;
 texture.anisotropy = 4;
 return texture;
}

function finishMaterials(T, model) {
 const seen = new Set();
 model.traverse(mesh => {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const material of materials) {
   if (!material?.isMeshStandardMaterial || seen.has(material)) continue;
   seen.add(material);
   const {name} = material;
   if (name === 'French polish' || name === 'Ebony') {
    const ebony = name === 'Ebony';
    material.color.set(ebony ? 0x2d1813 : 0x6a3823);
    material.roughness = ebony ? .5 : .32;
    changeFinish(material, 'walnut', [
     'vec3 p = ceremonySurface;',
     'float bend = sin(p.x * .9 + p.z * 2.7) * 2.2 + sin(p.x * 3.1) * .42;',
     'float grain = sin((p.y + p.z * .62) * 124.0 + bend);',
     'float curl = sin((p.z + p.y) * 14.0 + sin(p.x * 1.6) * 2.7);',
     'diffuseColor.rgb *= .73 + .22 * curl + .14 * grain + .09 * sin(p.y * 312.0 + bend);'
    ]);
   } else if (/Hammered brass|Antique filigree|Burnished gold leaf|High points of worn gold|Gold scroll work/.test(name)) {
    material.roughness = name === 'Antique filigree' ? .46 : .32;
    material.metalness *= .74;
    material.emissive.copy(material.color).multiplyScalar(.024);
    changeFinish(material, 'brass', [
     'vec3 p = ceremonySurface;',
     'float patina = sin(p.x * 68.0 + sin(p.z * 110.0)) * sin(p.y * 53.0);',
     'diffuseColor.rgb *= vec3(1.0, .93, .80) * (.83 + .18 * patina);'
    ]);
   } else if (/Loden velvet|Bottle green|Velvet cuffs/.test(name)) {
    if (!material.vertexColors) material.color.lerp(new T.Color(0x23543d), .42);
    material.roughness = .87;
    changeFinish(material, 'velvet', [
     'vec3 p = ceremonySurface;',
     'float weave = sin(p.y * 310.0 + p.z * 129.0) * sin(p.x * 271.0 + p.z * 257.0);',
     'diffuseColor.rgb *= (1.03 + weave * .08);'
    ], 'outgoingLight += diffuseColor.rgb * vec3(.105, .126, .089) * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);');
   }
  }
 });
}

function changeFinish(material, finish, color, light = '') {
 const before = material.onBeforeCompile;
 material.onBeforeCompile = shader => {
  before.call(material, shader);
  shader.vertexShader = shader.vertexShader
   .replace('#include <common>', '#include <common>\nvarying vec3 ceremonySurface;')
   .replace('#include <project_vertex>', 'ceremonySurface = position;\n#include <project_vertex>');
  shader.fragmentShader = shader.fragmentShader
   .replace('#include <common>', '#include <common>\nvarying vec3 ceremonySurface;')
   .replace('#include <color_fragment>', '#include <color_fragment>\n' + color.join('\n'))
   .replace('#include <opaque_fragment>', light + '\n#include <opaque_fragment>');
 };
 material.customProgramCacheKey = () => 'sorting:' + finish;
}

function contactShadows(T, stage, table) {
 // One low-cost gradient supplies soft occlusion for the table, stool, chairs and props.
 const size = 48, pixels = new Uint8Array(size * size * 4);
 for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
   const radius = Math.hypot((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1);
   pixels[(y * size + x) * 4 + 3] = 98 * Math.max(0, 1 - radius * radius) ** 2.8;
  }
 }
 const map = new T.DataTexture(pixels, size, size);
 map.minFilter = map.magFilter = T.LinearFilter;
 map.needsUpdate = true;
 const material = new T.MeshBasicMaterial({map, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2});
 const geometry = new T.PlaneGeometry(1, 1);
 geometry.rotateX(-Math.PI / 2);
 function shadow(parent, x, y, z, width, depth) {
  const patch = new T.Mesh(geometry, material);
  patch.scale.set(width, 1, depth);
  patch.position.set(x, y, z);
  parent.add(patch);
 }
 for (const x of [-2.55, 0, 2.55]) shadow(stage, x, .006, -.48, 3.7, 1.01);
 shadow(stage, 0, .008, .62, .83, .8);
 shadow(stage, -.66, .007, .27, .67, .62);
 for (const x of [-3.02, -1.56, 0, 1.56, 3.02]) {
  shadow(stage, x, .007, -.95, .84, .62);
  shadow(table, x, .738, .013, .43, .39);
  shadow(table, x + .223, .738, .066, .19, .18);
 }
 return material;
}

function windowGlass(T, stage, win) {
 const texture = canvasTexture(T, win, 1728, 768, (c, width, height) => {
  c.fillStyle = '#090d18';
  c.fillRect(0, 0, width, height);
  for (let i = 0; i < 9; i++) {
   const panelX = ((i - 4) * 1.14 + 5.099) / 10.198 * width;
   c.save();
   c.translate(panelX, 0);
   paintLancet(c, height, i);
   c.restore();
  }
 });
 stage.updateMatrixWorld(true);
 const inverse = stage.matrixWorld.clone().invert();
 let glass;
 stage.traverse(mesh => {
  if (mesh.material?.name !== 'Leaded glass') return;
  glass = mesh.material;
  const matrix = new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
  const positions = mesh.geometry.getAttribute('position');
  const projected = new Float32Array(positions.count * 2);
  const point = new T.Vector3();
  for (let i = 0; i < positions.count; i++) {
   point.fromBufferAttribute(positions, i).applyMatrix4(matrix);
   projected[2 * i] = (point.x + 5.099) / 10.198;
   projected[2 * i + 1] = (point.y - .4) / 4.64;
  }
  mesh.geometry.setAttribute('uv', new T.BufferAttribute(projected, 2));
  glass.map = texture;
  glass.emissiveMap = texture;
  glass.color.set(0x7699d5);
  glass.emissive.set(0xaac3f1);
  glass.roughness = .62;
  glass.metalness = .04;
 });
 return glass;
}

function paintLancet(c, height, panel) {
 const half = 82, base = height - 1;
 const path = () => {
  c.beginPath();
  c.moveTo(-half, base);
  c.lineTo(-half, 240);
  c.bezierCurveTo(-half, 128, -38, 77, 0, 20);
  c.bezierCurveTo(38, 77, half, 128, half, 240);
  c.lineTo(half, base);
  c.closePath();
 };
 c.save();
 path();
 c.clip();
 c.fillStyle = '#131d35';
 c.fillRect(-half, 0, half * 2, height);
 const colors = ['#233951','#1b415d','#224872','#293453','#1e526c','#303a63','#403657','#386278','#77505f','#62543c'];
 for (let row = -1; row < 24; row++) {
  for (let col = -3; col <= 3; col++) {
   const x = col * 32 + (row % 2) * 16;
   const y = row * 35;
   const index = Math.abs(row * 23 + col * 11 + panel * 17 + row * panel * 3) % 47;
   c.beginPath();
   c.moveTo(x, y - 36);
   c.lineTo(x + 16, y);
   c.lineTo(x, y + 36);
   c.lineTo(x - 16, y);
   c.closePath();
   c.fillStyle = colors[index < 38 ? index % 8 : 8 + index % 2];
   c.fill();
   c.strokeStyle = '#121b2ac0';
   c.lineWidth = 2.2;
   c.stroke();
   c.beginPath();
   c.moveTo(x - 12, y);
   c.lineTo(x, y - 29);
   c.lineTo(x + 6, y - 15);
   c.lineWidth = 1;
   c.strokeStyle = '#add4dc46';
   c.stroke();
  }
 }
 for (const x of [-66, 66]) {
  c.fillStyle = '#9a79516c';
  c.fillRect(x - 1.4, 140, 2.8, base - 140);
  c.fillStyle = '#151926d8';
  c.fillRect(x + 2.4, 140, 2.5, base - 140);
 }
 const rosetteY = 220 + 40 * (panel % 3);
 const radial = c.createRadialGradient(-18, 106, 5, -18, 125, 440);
 radial.addColorStop(0, '#8fcaff78');
 radial.addColorStop(.47, '#73b8ff30');
 radial.addColorStop(1, '#334b8200');
 c.fillStyle = radial;
 c.fillRect(-half, 0, half * 2, height);
 const shade = c.createLinearGradient(0, 40, 0, height);
 shade.addColorStop(0, '#090f1700');
 shade.addColorStop(.58, '#090f1722');
 shade.addColorStop(1, '#080c19b0');
 c.fillStyle = shade;
 c.fillRect(-half, 0, half * 2, height);
 c.translate(0, rosetteY);
 c.fillStyle = '#203a59';
 c.strokeStyle = '#15192c';
 c.lineWidth = 3;
 c.beginPath();
 c.ellipse(0, 0, 36, 42, 0, 0, Math.PI * 2);
 c.fill();
 c.stroke();
 for (let i = 0; i < 8; i++) {
  c.rotate(Math.PI / 4);
  c.fillStyle = i % 2 ? '#457f93' : '#81695c';
  c.beginPath();
  c.moveTo(0, 4);
  c.quadraticCurveTo(18, -9, 0, -32);
  c.quadraticCurveTo(-18, -9, 0, 4);
  c.fill();
  c.stroke();
 }
 c.fillStyle = '#a4b6ae';
 c.beginPath();
 c.arc(0, 0, 6, 0, Math.PI * 2);
 c.fill();
 c.restore();
 path();
 c.lineWidth = 11;
 c.strokeStyle = '#101522';
 c.stroke();
 path();
 c.lineWidth = 2.5;
 c.strokeStyle = '#7284a74e';
 c.stroke();
}

function tableSettings(T, table, win) {
 const brass = new T.MeshStandardMaterial({color:0x9c582b, roughness:.3, metalness:.46, emissive:0x210c04});
 const darkBrass = new T.MeshStandardMaterial({color:0x5b3627, roughness:.55, metalness:.44});
 const glaze = new T.MeshStandardMaterial({color:0xb6a082, roughness:.36, metalness:.08, emissive:0x21140a});
 const enamel = new T.MeshStandardMaterial({color:0x163340, roughness:.31, metalness:.19, emissive:0x050b0e});
 const wine = new T.MeshStandardMaterial({color:0x381018, roughness:.21, emissive:0x0c0305, metalness:.12});
 const seal = new T.MeshStandardMaterial({color:0x792025, roughness:.65, emissive:0x170304});
 const torus = (radius, width) => {
  const shape = new T.TorusGeometry(radius, width, 6, 30);
  shape.rotateX(-Math.PI / 2);
  return shape;
 };
 const ring = torus(.1305, .002);
 const footRing = torus(.019, .0023);
 const cupRing = torus(.056, .0022);
 const knife = new T.BoxGeometry(.010, .005, .223);
 const handle = new T.CapsuleGeometry(.012, .061, 3, 6);
 handle.rotateX(Math.PI / 2);
 const liquid = new T.CircleGeometry(.046, 30);
 liquid.rotateX(-Math.PI / 2);
 const plateProfile = [[0,.008],[.063,.008],[.101,.009],[.121,.014],[.132,.021],[.135,.024],[.129,.025],[.117,.018],[.099,.014],[0,.014]];
 const plate = new T.LatheGeometry(plateProfile.map(p => new T.Vector2(...p)), 32);
 const enamelRim = torus(.123, .004);
 function place(parent, geometry, material, x, y, z) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
 }
 function settings(geometry, material, positions) {
  const mesh = new T.InstancedMesh(geometry, material, positions.length);
  const pivot = new T.Object3D();
  for (const [index, [x, y, z, angle = 0]] of positions.entries()) {
   pivot.position.set(x, y, z);
   pivot.rotation.y = angle;
   pivot.updateMatrix();
   mesh.setMatrixAt(index, pivot.matrix);
  }
  table.add(mesh);
 }
 const strip = canvasTexture(T, win, 1536, 96, (c, w, h) => {
  c.fillStyle = '#34151e';
  c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 2) {
   c.fillStyle = 'rgba(119,66,75,' + (.045 + .012 * Math.cos(x * 1.11)) + ')';
   c.fillRect(x, 0, 1, h);
  }
  for (const y of [9, h - 9]) {
   c.strokeStyle = '#a2774c';
   c.lineWidth = 1.8;
   c.beginPath();
   c.moveTo(0, y);
   c.lineTo(w, y);
   c.stroke();
   for (let x = 0; x < w; x += 10) {
    c.fillStyle = '#93604c';
    c.fillRect(x + 1, y + 3, 4, 1);
   }
  }
  c.strokeStyle = '#704138';
  c.lineWidth = 1;
  for (let x = 16; x < w; x += 32) {
   c.beginPath();
   c.moveTo(x - 9, h / 2);
   c.quadraticCurveTo(x - 2, h / 2 - 2, x, h / 2 - 10);
   c.quadraticCurveTo(x + 2, h / 2 - 2, x + 9, h / 2);
   c.quadraticCurveTo(x + 2, h / 2 + 2, x, h / 2 + 10);
   c.quadraticCurveTo(x - 2, h / 2 + 2, x - 9, h / 2);
   c.stroke();
  }
 });
 const runner = place(table, new T.PlaneGeometry(7.82, .33), new T.MeshStandardMaterial({map:strip, roughness:.94, emissive:0x100405}), 0, .7367, .004);
 runner.rotation.x = -Math.PI / 2;
 const spots = [-3.02,-1.56,0,1.56,3.02];
 settings(plate, glaze, spots.map(x => [x, .74, 0]));
 settings(ring, brass, spots.map(x => [x, .766, 0]));
 settings(enamelRim, enamel, spots.map(x => [x, .761, 0]));
 settings(knife, brass, spots.map((x, i) => [x - .196, .749, .017, i % 2 ? -.085 : .038]));
 settings(handle, darkBrass, spots.map(x => [x - .195, .754, .075]));
 const cups = table.children.filter(child => /^Chalice\d*$/.test(child.name)).map(child => child.position);
 settings(footRing, brass, cups.map(({x,y,z}) => [x, y + .086, z]));
 settings(cupRing, darkBrass, cups.map(({x,y,z}) => [x, y + .174, z]));
 settings(liquid, wine, cups.map(({x,y,z}) => [x, y + .158, z]));
 const parchment = canvasTexture(T, win, 256, 256, (c, w, h) => {
  const wash = c.createRadialGradient(126, 101, 15, 126, 101, 181);
  wash.addColorStop(0, '#e4c492');
  wash.addColorStop(.65, '#c4a072');
  wash.addColorStop(1, '#68452a');
  c.fillStyle = wash;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
   c.fillStyle = i % 5 ? '#704a2023' : '#fff3c833';
   c.fillRect((i * 127.13) % w, (i * 61.79) % h, 1 + i % 2, 1);
  }
  c.strokeStyle = '#605139bb';
  c.lineWidth = 2;
  c.strokeRect(19, 17, w - 38, h - 34);
  for (let y = 55; y < 205; y += 17) {
   const limit = 8 + (y * 9) % 7;
   for (let j = 0; j < limit; j++) {
    const x = 39 + j * 12;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x + 1, y - 10, x + 9, y + 4, x + 9, y - 4 - j % 6);
    c.stroke();
   }
  }
 });
 const paper = new T.MeshStandardMaterial({map:parchment, roughness:.97, emissive:0x201304});
 const roll = new T.CylinderGeometry(.012, .012, .215, 12);
 roll.rotateZ(Math.PI / 2);
 const stamp = new T.CylinderGeometry(.026, .028, .009, 14);
 const page = new T.PlaneGeometry(.234, .247, 3, 3);
 page.rotateX(-Math.PI / 2);
 const vertices = page.getAttribute('position');
 for (let i = 0; i < vertices.count; i++) {
  vertices.setY(i, .002 + .008 * Math.abs(vertices.getZ(i) / .1235) ** 3);
 }
 page.computeVertexNormals();
 for (const [x, z, angle] of [[-.361,.093,-.19],[1.13,-.121,.12],[-3.81,-.12,.22]]) {
  const stack = new T.Group();
  stack.position.set(x, .74, z);
  stack.rotation.y = angle;
  table.add(stack);
  place(stack, page, paper, .007, 0, .01).rotation.y = -.09;
  place(stack, page, paper, 0, .006, 0);
  place(stack, roll, paper, 0, .018, -.114);
  place(stack, stamp, seal, .067, .019, .072).rotation.y = angle;
 }
}

function roomAtmosphere(T, stage, win) {
 const hazeMap = canvasTexture(T, win, 96, 96, (c, width, height) => {
  const glow = c.createRadialGradient(width/2, height/2, 0, width/2, height/2, width/2);
  glow.addColorStop(0, '#b4dcffac');
  glow.addColorStop(.23, '#96c6ff72');
  glow.addColorStop(.59, '#73a1f33a');
  glow.addColorStop(1, '#376aca00');
  c.fillStyle = glow;
  c.fillRect(0, 0, width, height);
 });
 const haze = new T.MeshBasicMaterial({map:hazeMap, transparent:true, depthWrite:false, blending:T.AdditiveBlending, opacity:.1});
 const shape = new T.PlaneGeometry(3.98, 3.52);
 for (const [x, y, angle] of [[-3.1,2.7,-.38],[-.66,3.42,.31],[2.58,3.06,-.33]]) {
  const beam = new T.Mesh(shape, haze);
  beam.position.set(x, y, -1.395);
  beam.rotation.z = angle;
  stage.add(beam);
 }
 const particles = new T.BufferGeometry();
 const positions = [];
 for (let i = 0; i < 112; i++) {
  positions.push(Math.sin(i * 39.277) * 4.91, .69 + 3.9 * Math.sin(i * 17.69) ** 2, -.98 + 2.67 * Math.cos(i * 31.71) ** 2);
 }
 particles.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 const dust = new T.ShaderMaterial({
  uniforms:{clock:{value:0}, opacity:{value:.29}, warm:{value:new T.Color(0xffc88a)}, cool:{value:new T.Color(0x91bacf)}},
  transparent:true, depthWrite:false, blending:T.AdditiveBlending,
  vertexShader:[
   'uniform float clock;',
   'varying float gleam;',
   'varying float blue;',
   'void main() {',
   ' vec3 p = position;',
   ' float phase = p.x * 6.2 + p.y * 17.4;',
   ' p.x += .14 * sin(clock * .24 + phase);',
   ' p.y += .20 * cos(clock * .31 + phase * .71);',
   ' p.z += .11 * cos(clock * .28 + phase);',
   ' vec4 eye = modelViewMatrix * vec4(p, 1.0);',
   ' gl_Position = projectionMatrix * eye;',
   ' gl_PointSize = clamp(7.0 / max(-eye.z, .1), 1.0, 3.3);',
   ' float breathe = .5 + .5 * sin(phase + clock * .74);',
   ' gleam = (.24 + .76 * breathe * breathe) * smoothstep(.30, .9, -eye.z);',
   ' blue = 1.0 - smoothstep(-.75, .47, p.z);',
   '}'
  ].join('\n'),
  fragmentShader:[
   'uniform float opacity;',
   'uniform vec3 warm;',
   'uniform vec3 cool;',
   'varying float gleam;',
   'varying float blue;',
   'void main() {',
   ' float halo = 1.0 - smoothstep(.08, .5, distance(gl_PointCoord, vec2(.5)));',
   ' gl_FragColor = vec4(mix(warm, cool, blue), halo * gleam * opacity);',
   ' #include <tonemapping_fragment>',
   ' #include <colorspace_fragment>',
   '}'
  ].join('\n')
 });
 stage.add(new T.Points(particles, dust));
 return (t, light) => {
  haze.opacity = (.07 + .018 * Math.sin(t * .123)) * light;
  dust.uniforms.clock.value = t;
  dust.uniforms.opacity.value = .37 * light;
 };
}
