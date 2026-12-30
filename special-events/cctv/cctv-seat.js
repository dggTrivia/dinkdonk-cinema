// Fold one of the auditorium's baked seat pans around its real hinge crossbar.
// The pan is split from Seats only for this shot, so its baked finish and the
// fixed armrests and backrest stay in register with the auditorium.
export function createSeat(T, root) {
  const hinge = new T.Group();
  hinge.name = 'WitnessSeatHinge';
  hinge.visible = false;

  const pieces = [];
  const hingeY = .368;
  const hingeZ = .080;
  let selected;

  function close() {
    for (const {index, tris, piece} of pieces) {
      for (const [offset, , b, c] of tris) {
        index.array[offset + 1] = b;
        index.array[offset + 2] = c;
      }
      updateIndex(index, tris);
      piece.geometry.dispose();
      hinge.remove(piece);
    }
    pieces.length = 0;
    selected = undefined;
    hinge.visible = false;
  }

  function split(mesh, x, y, z) {
    const source = mesh.geometry;
    const index = source.index;
    const pos = source.getAttribute('position');
    if (!index || !pos) return;

    // Seat pan in the baked model. Restrict candidates to this one seat,
    // then follow welded positions to exclude the narrow hinge brackets.
    const candidates = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const dx = pos.getX(i) - x, dy = pos.getY(i) - y, dz = pos.getZ(i) - z;
      if (Math.abs(dx) <= .246 && dy >= .353 && dy <= .491 && dz >= -.251 && dz <= .171) {
        candidates[i] = 1;
      }
    }

    const vertices = new Map(), welded = new Map(), parents = [], reachesFront = [];
    function component(i) {
      if (vertices.has(i)) return vertices.get(i);
      const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => Math.round(v * 1e5)).join(',');
      if (!welded.has(key)) {
        welded.set(key, parents.length);
        reachesFront.push(pos.getZ(i) < z - .20);
        parents.push(parents.length);
      }
      const id = welded.get(key);
      vertices.set(i, id);
      return id;
    }
    function find(i) {
      while (parents[i] !== i) i = parents[i];
      return i;
    }

    const pool = [];
    for (let i = 0; i < index.count; i += 3) {
      const a = index.array[i], b = index.array[i + 1], c = index.array[i + 2];
      if (!candidates[a] || !candidates[b] || !candidates[c]) continue;
      const first = find(component(a)), second = find(component(b)), third = find(component(c));
      reachesFront[first] ||= reachesFront[second] || reachesFront[third];
      parents[second] = parents[third] = first;
      pool.push([i, a, b, c]);
    }
    const tris = pool.filter(([, a]) => reachesFront[find(vertices.get(a))]);
    if (!tris.length) return;

    const geometry = new T.BufferGeometry();
    const ids = tris.flatMap(([, a, b, c]) => [a, b, c]);
    for (const [name, attr] of Object.entries(source.attributes)) {
      const values = new Float32Array(ids.length * attr.itemSize);
      for (let i = 0; i < ids.length; i++) {
        for (let axis = 0; axis < attr.itemSize; axis++) {
          values[i * attr.itemSize + axis] = attr.getComponent(ids[i], axis);
        }
      }
      if (name === 'position') {
        for (let i = 0; i < values.length; i += 3) {
          values[i] -= x;
          values[i + 1] -= y + hingeY;
          values[i + 2] -= z + hingeZ;
        }
      }
      geometry.setAttribute(name, new T.BufferAttribute(values, attr.itemSize));
    }
    const piece = new T.Mesh(geometry, mesh.material);
    piece.renderOrder = mesh.renderOrder;
    hinge.add(piece);
    pieces.push({index, tris, piece});
    for (const [offset, a] of tris) {
      index.array[offset + 1] = index.array[offset + 2] = a;
    }
    updateIndex(index, tris);
  }

  function updateIndex(index, tris) {
    const start = tris[0][0];
    index.addUpdateRange(start, tris.at(-1)[0] + 3 - start);
    index.needsUpdate = true;
  }

  function frame(t, x, floor, z) {
    if (t < 4 || t >= 17.4 || ![x, floor, z].every(Number.isFinite)) {
      if (selected) close();
      return;
    }
    if (!selected || selected[0] !== x || selected[1] !== floor || selected[2] !== z) {
      close();
      selected = [x, floor, z];
      hinge.position.set(x, floor + hingeY, z + hingeZ);
      root.getObjectByName('Seats')?.traverse(mesh => {
        if (mesh.isMesh && /^aud-\d+-solid$/.test(mesh.material?.name)) split(mesh, x, floor, z);
      });
      hinge.visible = pieces.length > 0;
    }

    const sm = (a, b) => T.MathUtils.smoothstep(t, a, b);
    const slip = .10 * sm(7.10, 7.44) + .21 * sm(7.67, 8.70);
    const drop = .97 * sm(8.70, 9.23);
    const rebound = .065 * (sm(9.23, 9.34) - sm(9.34, 9.50));
    const snap = 1.28 * sm(15.04, 15.32);
    const settle = .045 * (sm(15.25, 15.32) - sm(15.32, 15.56));
    hinge.rotation.x = 1.28 - slip - drop + rebound + snap + settle;
  }

  return {
    frame, close,
    attach(){root.add(hinge)},
    dispose(){close();hinge.removeFromParent()}
  };
}
