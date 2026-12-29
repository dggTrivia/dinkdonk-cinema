// Coordinates match the resting revolver: +X toward the muzzle, +Y toward the sights.
// The open mouth is swept forward so the grip and rear of the cylinder stay visible.
export function makeHolster(T) {
  const holster = new T.Group();
  holster.name = 'Saddle-stitched leather holster';

  // X, center Y, half height, half depth, mouth sweep, leather color.
  const profile = [
    // The trigger guard dips below the barrel and ends just behind the cylinder.
    [.086, .105, .146, .106, .043, 0x975635],
    [.098, .105, .150, .110, .039, 0xb37548],
    [.117, .107, .146, .108, .032, 0x754022],
    [.148, .112, .142, .104, .019, 0xa35e35],
    [.210, .133, .118, .100, .000, 0xa56238],
    [.325, .164, .078, .077, .000, 0x9c5730],
    [.444, .164, .068, .066, .000, 0x964d29],
    [.514, .165, .062, .059, .000, 0x854321],
    [.533, .165, .053, .050, .000, 0x69371d],
  ];
  const sides = 20;
  const turn = Math.PI * 2;
  const positions = [], colors = [], indices = [];
  const shade = new T.Color();
  const point = (station, angle, offset = 0) => {
    const [x, y, height, depth, sweep] = station;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const round = n => Math.sign(n) * Math.pow(Math.abs(n), .62);
    return [x + sweep * cos, y + (height + offset) * round(cos), (depth + offset) * round(sin)];
  };

  function vertex(position, color, brightness) {
    const id = positions.length / 3;
    positions.push(...position);
    shade.setHex(color).multiplyScalar(brightness);
    colors.push(shade.r, shade.g, shade.b);
    return id;
  }

  function ring(station, offset, color) {
    const start = positions.length / 3;
    for (let side = 0; side < sides; side++) {
      const angle = turn * side / sides;
      const brightness = 1 + .13 * Math.cos(angle) + .035 * Math.sin(3 * angle + 13 * station[0]);
      vertex(point(station, angle, offset), color, brightness);
    }
    return start;
  }

  function link(first, next) {
    for (let side = 0; side < sides; side++) {
      const after = (side + 1) % sides;
      indices.push(first + side, first + after, next + after, first + side, next + after, next + side);
    }
  }

  const shell = profile.map(station => ring(station, 0, station[5]));
  const lining = profile.slice(0, -1).map(station => ring(station, -.009, 0x542c1d));
  for (let i = 1; i < shell.length; i++) link(shell[i - 1], shell[i]);
  for (let i = 1; i < lining.length; i++) link(lining[i], lining[i - 1]);
  link(lining[0], shell[0]);

  // Close the rounded toe and the back of the cavity separately.
  const shellToe = vertex([.535, .165, 0], 0x69371d, 1);
  const liningToe = vertex([.520, .165, 0], 0x542c1d, .9);
  for (let side = 0; side < sides; side++) {
    const after = (side + 1) % sides;
    indices.push(shell.at(-1) + side, shell.at(-1) + after, shellToe);
    indices.push(lining.at(-1) + after, lining.at(-1) + side, liningToe);
  }

  const leatherGeometry = new T.BufferGeometry();
  leatherGeometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  leatherGeometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  leatherGeometry.setIndex(indices);
  leatherGeometry.computeVertexNormals();
  const leather = new T.MeshStandardMaterial({vertexColors: true, roughness: .82});
  holster.add(new T.Mesh(leatherGeometry, leather));

  const stitchCount = 17;
  const thread = new T.MeshStandardMaterial({color: 0xcf9c69, roughness: .92});
  const stitch = new T.InstancedMesh(new T.BoxGeometry(.011, .0026, .0035), thread, stitchCount * 2);
  const stitchAxis = new T.Vector3(1, 0, 0), tangent = new T.Vector3();
  const from = new T.Vector3(), to = new T.Vector3(), placement = new T.Object3D();

  function seamPoint(x, angle) {
    const index = profile.findIndex(station => station[0] >= x);
    const first = profile[index - 1], next = profile[index];
    const blend = (x - first[0]) / (next[0] - first[0]);
    return point(first.map((n, i) => T.MathUtils.lerp(n, next[i], blend)), angle, .0018);
  }

  for (let side = 0; side < 2; side++) {
    const sign = side === 0 ? 1 : -1;
    for (let i = 0; i < stitchCount; i++) {
      const x = .145 + i * .022;
      from.fromArray(seamPoint(x - .004, sign * 2.23));
      to.fromArray(seamPoint(x + .004, sign * 2.27));
      placement.position.copy(from).lerp(to, .5);
      placement.quaternion.setFromUnitVectors(stitchAxis, tangent.subVectors(to, from).normalize());
      placement.updateMatrix();
      stitch.setMatrixAt(side * stitchCount + i, placement.matrix);
    }
  }
  stitch.instanceMatrix.needsUpdate = true;
  holster.add(stitch);

  const rivet = new T.CylinderGeometry(.014, .018, .005, 10);
  const brass = new T.MeshStandardMaterial({color: 0xb67a38, metalness: .42, roughness: .44});
  for (const sign of [-1, 1]) {
    const fastener = new T.Mesh(rivet, brass);
    fastener.position.fromArray(point(profile[2], sign * 1.79, .0018));
    fastener.rotation.x = sign * 1.65;
    holster.add(fastener);
  }

  return holster;
}
