async ({operation, objectName, room, ports}) => {
  const world = window.__threeRoom;
  const state = world?.hall?.status();
  if (!world || world.lost || !state?.room || state.direction || state.destination || world.holdDraw ||
      world.scene?.userData.labPlaying || world.hall?.win?.worldHall?.agents?.active)
    throw Error('The V2 room renderer is not idle and ready');
  const actualRoom = state.room === 'aud' ? 'auditorium' : state.room;
  if (room && actualRoom !== room) throw Error('Viewer is in ' + actualRoom + ', expected ' + room);
  const root = actualRoom === 'lobby' ? world.lobbyRoot : world.audRoot;
  const camera = world.camera;
  const assetPath = actualRoom === 'auditorium' ? 'roxy3d/three/aud/aud.glb' :
    new URLSearchParams(location.search).get('model') === 'p1' ? 'roxy3d/three/lobby/lobby.glb' :
    'roxy3d/three/p63/lobby.glb';
  const nodes = [];
  function walk(node, path, exportNames, segment) {
    const nodePath = path + '/' + segment;
    const names = node === root ? [] : [...exportNames, node.userData.name || node.name];
    if (node.isMesh || node.children.some(child => child.isMesh)) nodes.push({node, nodePath, names});
    const totals = new Map();
    const indices = new Map();
    for (const child of node.children) {
      const name = child.name || '<unnamed>';
      totals.set(name, (totals.get(name) || 0) + 1);
    }
    for (const child of node.children) {
      const name = child.name || '<unnamed>';
      const index = (indices.get(name) || 0) + 1;
      indices.set(name, index);
      walk(child, nodePath, names, totals.get(name) > 1 ? name + '[' + index + ']' : name);
    }
  }
  walk(root, '', [], root.name || actualRoom);
  function visible(node) {
    for (let parent = node; parent; parent = parent.parent) if (!parent.visible) return false;
    return true;
  }
  const identify = ({node, nodePath}) => ({
    name: node.name, path: nodePath, source: node.userData.source ?? null, visible: visible(node)
  });
  const sorted = nodes.map(identify).sort((a, b) => a.path.localeCompare(b.path));
  if (operation === 'list') return sorted;
  const query = (objectName || (actualRoom === 'lobby' ? 'Dressing6994' : '')).trim().toLowerCase();
  if (!query) throw Error('Specify an auditorium object name or scene path');
  const exact = nodes.filter(({node, nodePath}) =>
    [node.name, nodePath, nodePath.slice(1), node.userData.source].some(value =>
      typeof value === 'string' && value.toLowerCase() === query));
  const matches = exact.length ? exact : nodes.filter(({node, nodePath}) =>
    [node.name, nodePath, node.userData.source].some(value =>
      typeof value === 'string' && value.toLowerCase().includes(query)));
  if (matches.length !== 1) throw Error(matches.length ?
    'Ambiguous model. Specify one of ' + matches.slice(0, 12).map(entry => entry.nodePath).join(', ') :
    'Model not found in ' + actualRoom + ': ' + query);
  const entry = matches[0];
  const {node} = entry;
  const T = await import(new URL('vendor/three/build/three.module.js', document.baseURI).href);
  const assetUrl = new URL(assetPath, document.baseURI).href;
  const assetRequests = performance.getEntriesByName(assetUrl).map(request => ({
    initiator: request.initiatorType, status: request.responseStatus || null,
    decodedBytes: request.decodedBodySize || null
  }));

  function observation() {
    const box = new T.Box3().setFromObject(node);
    if (box.isEmpty()) throw Error('The selected model has empty bounds');
    return {
      ...identify(entry),
      worldBounds: {min: box.min.toArray(), max: box.max.toArray(),
        center: box.getCenter(new T.Vector3()).toArray(), size: box.getSize(new T.Vector3()).toArray()},
      transform: {position: node.position.toArray(), quaternion: node.quaternion.toArray(),
        scale: node.scale.toArray(), matrixWorld: node.matrixWorld.toArray()},
    };
  }
  const original = observation();
  const originalPosition = node.position.clone();
  const originalMatrix = node.matrix.clone();
  const materialSlots = [];
  const geometry = [];
  node.traverse(mesh => {
    if (!mesh.isMesh) return;
    const g = mesh.geometry;
    for (const material of [mesh.material].flat()) {
      const textures = Object.fromEntries(Object.entries({...material, ...material.uniforms})
        .map(([key, value]) => [key, value?.isTexture ? value : value?.value])
        .filter(([, value]) => value?.isTexture)
        .map(([key, value]) => [key, {name: value.name, width: value.image?.width ?? null,
          height: value.image?.height ?? null}]));
      materialSlots.push({mesh: mesh.name, name: material.name, type: material.type,
        transparent: material.transparent, opacity: material.opacity, side: material.side, textures});
    }
    geometry.push({mesh: mesh.name, vertices: g.attributes.position.count, indices: g.index?.count ?? null,
      normals: Boolean(g.attributes.normal), castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow});
  });
  const model = {...original, runtimeId: node.uuid, type: node.type, units: 'glTF metres, Y up',
    assetPath, assetRequests, exportNames: entry.names, geometry, materialSlots};
  const originalDraw = world.draw;
  const inspectionCamera = new T.PerspectiveCamera();
  const center = new T.Vector3().fromArray(original.worldBounds.center);
  const size = new T.Vector3().fromArray(original.worldBounds.size);
  const front = camera.getWorldDirection(new T.Vector3()).negate();
  front.y = 0;
  if (front.lengthSq() < .01) front.set(0, 0, 1);
  front.normalize();
  let override = null, altered = false, closed = false, frames = 0;
  const cameraMismatches = new Set();
  let timer = null;
  function currentCamera() {
    return {position: camera.position.toArray(), quaternion: camera.quaternion.toArray(),
      projection: camera.projectionMatrix.toArray(), near: camera.near, far: camera.far,
      fov: camera.fov ?? null, manual: world.controls?.manual ?? null};
  }
  function inspectionDraw(...args) {
    const before = currentCamera();
    const scale = camera.scale.clone(), matrix = camera.matrix.clone(), matrixWorld = camera.matrixWorld.clone();
    const matrixWorldInverse = camera.matrixWorldInverse.clone();
    const projectionInverse = camera.projectionMatrixInverse.clone();
    const viewProjection = world.controls?.viewProjection;
    const originalViewProjection = viewProjection?.clone();
    const matrixDirty = camera.matrixWorldNeedsUpdate;
    try {
      camera.position.copy(inspectionCamera.position);
      camera.quaternion.copy(inspectionCamera.quaternion);
      camera.near = inspectionCamera.near;
      camera.far = inspectionCamera.far;
      camera.projectionMatrix.copy(inspectionCamera.projectionMatrix);
      camera.projectionMatrixInverse.copy(inspectionCamera.projectionMatrixInverse);
      camera.updateMatrixWorld(true);
      viewProjection?.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      originalDraw.apply(world, args);
      frames++;
    } finally {
      // V2 draws the crowd, signs and weather synchronously after world.draw.
      // Keep the matching projection through that pass, then restore before
      // the browser can run another frame or an inspection command.
      queueMicrotask(() => restoreFrame());
    }
    function restoreFrame() {
      camera.position.fromArray(before.position);
      camera.quaternion.fromArray(before.quaternion);
      camera.scale.copy(scale);
      camera.matrix.copy(matrix);
      camera.matrixWorld.copy(matrixWorld);
      camera.matrixWorldInverse.copy(matrixWorldInverse);
      camera.projectionMatrix.fromArray(before.projection);
      camera.projectionMatrixInverse.copy(projectionInverse);
      camera.near = before.near;
      camera.far = before.far;
      if (before.fov !== null) camera.fov = before.fov;
      camera.matrixWorldNeedsUpdate = matrixDirty;
      if (originalViewProjection) viewProjection.copy(originalViewProjection);
      const after = currentCamera();
      for (const [key, expected] of Object.entries(before)) {
        const actual = after[key];
        const equal = Array.isArray(expected) ?
          expected.every((value, index) => Math.abs(actual[index] - value) < 1e-10) :
          actual === expected;
        if (!equal) cameraMismatches.add(key);
      }
    }
  }
  function restoreCamera() {
    if (world.draw === inspectionDraw) world.draw = originalDraw;
    override = null;
  }
  function restore() {
    closed = true;
    clearTimeout(timer);
    restoreCamera();
    if (altered) {
      node.visible = original.visible;
      node.position.copy(originalPosition);
      node.matrix.copy(originalMatrix);
      node.updateWorldMatrix(true, true);
    }
    const restored = observation();
    return {camera: world.draw === originalDraw && cameraMismatches.size === 0,
      cameraMismatches: [...cameraMismatches], originalDrawRestored: world.draw === originalDraw, model: restored,
      placement: restored.visible === original.visible && JSON.stringify(restored.transform) === JSON.stringify(original.transform) &&
        JSON.stringify(restored.worldBounds) === JSON.stringify(original.worldBounds)};
  }
  function expire() {
    clearTimeout(timer);
    timer = setTimeout(restore, 30000);
  }
  async function displace(hide = false) {
    if (location.hostname !== '127.0.0.1' || !ports.includes(Number(location.port)))
      throw Error('Displacement requires an owned loopback rehearsal viewer');
    const response = await fetch('/__owned', {cache: 'no-store', signal: AbortSignal.timeout(2000)});
    const owner = response.ok ? await response.json() : null;
    if (!Number.isInteger(owner?.pid) || owner.port !== Number(location.port))
      throw Error('Displacement could not verify ownership of the rehearsal viewer');
    if (closed || altered) throw Error('The inspection is closed or already displaced');
    if (!original.visible || size.length() > 8 || !node.matrixAutoUpdate)
      throw Error('Displacement requires a visible standalone-sized prop with an editable transform');
    expire();
    altered = true;
    if (hide) {
      node.visible = false;
      return {...observation(), intentional: true};
    }
    const delta = Math.max(.6, size.y * .65);
    const origin = node.getWorldPosition(new T.Vector3());
    origin.y += delta;
    node.position.copy(node.parent.worldToLocal(origin));
    node.updateWorldMatrix(true, true);
    return {...observation(), intentional: true, offsetWorld: [0, delta, 0]};
  }
  async function view(name) {
    restoreCamera();
    if (name !== 'normal') {
      if (closed) throw Error('The inspection camera was already restored');
      const direction = front.clone();
      if (name === 'side') direction.applyAxisAngle(new T.Vector3(0, 1, 0), -Math.PI / 2);
      direction.y = .18;
      const distance = Math.max(.7, size.length() * 1.5);
      inspectionCamera.position.copy(center).addScaledVector(direction.normalize(), distance);
      inspectionCamera.lookAt(center);
      inspectionCamera.fov = 41;
      inspectionCamera.near = .035;
      inspectionCamera.far = camera.far;
      const canvas = world.renderer.domElement;
      inspectionCamera.aspect = canvas.width / canvas.height;
      inspectionCamera.updateProjectionMatrix();
      override = name;
      world.draw = inspectionDraw;
      expire();
    }
    const oldFrames = frames, oldDraws = window.__glLobby2?.stats().draws;
    const deadline = performance.now() + 3500;
    while (performance.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 35));
      if (name === 'normal' ? window.__glLobby2?.stats().draws > oldDraws : frames > oldFrames) {
        return override ? {name, temporary: true, layers: 'shared-projection', fov: inspectionCamera.fov,
          position: inspectionCamera.position.toArray(), target: center.toArray(),
          projection: inspectionCamera.projectionMatrix.toArray()} : {name, temporary: false, ...currentCamera()};
      }
    }
    throw Error('No viewer frame for ' + name + ' model view');
  }
  return {model, restore, displace, view};
}
