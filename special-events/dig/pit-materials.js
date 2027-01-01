// Keep the house source for each borrowed floor override, including across runs.
const sources = new WeakMap();

function houseMaterial(material) {
  const original = sources.get(material);
  if (original) return original;
  if (!Array.isArray(material)) return material;
  const originals = material.map(item => sources.get(item) ?? item);
  return originals.some((item, index) => item !== material[index]) ? originals : material;
}

export function preparePitMaterials(T, root, {hole, glow, paint, repairMap}) {
  const variants = new Map();
  const bindings = new Map();
  const warmScene = new T.Group();
  const output = 'gl_FragColor=vec4(rgb,alpha);';
  function variantFor(original, mesh) {
    if (!original?.isShaderMaterial || !original.fragmentShader.includes(output)) return original;
    if (variants.has(original)) return variants.get(original);
    const variant = new T.ShaderMaterial({
      name:'Mining '+original.name,defines:{...original.defines},
      uniforms:{...original.uniforms,pitOpen:hole,pitGlow:glow,patchTime:paint,repairMap:{value:repairMap}},
      vertexShader:original.vertexShader,side:original.side,transparent:original.transparent,
      depthWrite:original.depthWrite,depthTest:original.depthTest,toneMapped:original.toneMapped,
      fragmentShader:'uniform float pitOpen,pitGlow,patchTime;uniform sampler2D repairMap;\n'+original.fragmentShader.replace(output,`
        vec3 delta=local-vec3(9.3,0.,1.55);
        if(pitOpen>.5 && max(abs(delta.x),abs(delta.z))<.502 && delta.y<.65)discard;
        if(patchTime>0. && max(abs(delta.x),abs(delta.z))<.5 && delta.y<.65){
          vec2 uv=delta.xz+.5;
          vec2 cell=floor(uv*16.);
          float edge=(15.-cell.x+mod(cell.y,4.)*.6+fract(sin(dot(cell,vec2(8.,3.)))*127.))*0.05;
          rgb=mix(rgb,texture2D(repairMap,uv).rgb*.74,smoothstep(edge,edge+.09,patchTime));
        }
        rgb+=pitGlow*vec3(1.,.18,.015)*max(0.,1.-length(delta)*.26);
        `+output)
    });
    variants.set(original, variant);
    sources.set(variant, original);
    const example = mesh.isInstancedMesh
      ? new T.InstancedMesh(mesh.geometry, variant, 1)
      : new T.Mesh(mesh.geometry, variant);
    warmScene.add(example);
    return variant;
  }

  for (const name of ['Static', 'Seats']) root.getObjectByName(name)?.traverse(mesh => {
    if (!mesh.isMesh || bindings.has(mesh)) return;
    const before = mesh.material;
    const original = houseMaterial(before);
    let variant;
    if (Array.isArray(original)) {
      variant = original.map(item => variantFor(item, mesh));
      if (variant.every((item, index) => item === original[index])) return;
      sources.set(variant, original);
    } else {
      variant = variantFor(original, mesh);
      if (variant === original) return;
    }
    bindings.set(mesh, {before, original, variant});
  });

  function restore() {
    for (const [mesh, {original, variant}] of bindings)
      if (mesh.material === variant) mesh.material = original;
  }
  return {
    warmScene,
    activate() {
      for (const [mesh, {before, original, variant}] of bindings)
        if (mesh.material === before || mesh.material === original) mesh.material = variant;
    },
    restore,
    dispose() {
      restore();
      for (const variant of variants.values()) variant.dispose();
      bindings.clear();
      variants.clear();
      warmScene.clear();
    }
  };
}
