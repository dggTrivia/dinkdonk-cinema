// A small, alpha-safe unsharp mask at the source frame's resolution. Smaller
// projections use ordinary mip filtering, including the distant card in a reverse.
export function sharpenPortrait(shader, actor) {
  shader.uniforms.portraitStep = {value: actor.face.detailStep};
  shader.fragmentShader = 'uniform float portraitStep;\n' + shader.fragmentShader.replace(
    '#include <map_fragment>', `
    #include <map_fragment>
    float detail = 1.0 - smoothstep(portraitStep * .42, portraitStep, max(fwidth(vMapUv.x), fwidth(vMapUv.y)));
    if (detail > .0 && diffuseColor.a > .85) {
      vec2 delta = vec2(portraitStep, .0);
      vec4 around = .25 * (
        texture2D(map, vMapUv + delta.xy) + texture2D(map, vMapUv - delta.xy) +
        texture2D(map, vMapUv + delta.yx) + texture2D(map, vMapUv - delta.yx));
      vec3 high = clamp(diffuseColor.rgb - around.rgb, -.09, .09);
      float weight = .58 * detail * smoothstep(.83, .99, around.a);
      diffuseColor.rgb = clamp(diffuseColor.rgb + weight * high, .0, 1.0);
    }`);
}
