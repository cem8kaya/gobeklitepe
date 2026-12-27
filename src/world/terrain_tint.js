// Grass colour shared by the ground shader and the flora module, so distant ground matches where grass blades fade out.
// Requires SHARED_UNIFORMS_GLSL + NOISE_GLSL (both already declared in fogged materials / shaderMaterial()).
//   vec3 grassTint(vec2 xz)            -> linear base colour (albedo) of the grass canopy at a world position
//   vec3 grassTintM(vec2 xz, vec4 m)   -> same, when you already have m = texture2D(uMaskTex, gtUv(xz))
// Snow and wetness are NOT included: apply your own (ground does it per pixel, blades per vertex).
// Suggested blade gradient: root = grassTint*0.55, tip = grassTint*1.25 (average over a blade ~ grassTint).
// No textures besides uMaskTex, no derivatives: safe in vertex shaders.
export const GRASS_TINT_GLSL = /* glsl */ `
#ifndef GT_GRASS_TINT
#define GT_GRASS_TINT
vec3 grassTintM(vec2 xz, vec4 m){
  float big = vnoise(xz * 0.021 + 3.7);                       // ~48 m drifts of different plant communities
  float mid = vnoise(xz * 0.093 + 17.3);                      // ~11 m
  float sml = vnoise(xz * 0.41 + 41.1);                       // ~2.4 m tussock scale
  float lush = clamp(m.a * 1.05 + (big - 0.5) * 0.35, 0.0, 1.0);
  // how much of the plant cover has cured to straw: the dry season first takes thin plateau soils, stream banks last
  float cure = clamp(uDry * 1.25 - 0.10 - 0.62 * lush * (1.0 - 0.35 * uDry) + (mid - 0.5) * 0.55 * smoothstep(0.02, 0.5, uDry) + (sml - 0.5) * 0.18, 0.0, 1.0);
  vec3 sage  = mix(vec3(0.205, 0.205, 0.092), vec3(0.165, 0.188, 0.066), big);  // steppe: grey-green / olive
  vec3 green = mix(vec3(0.112, 0.146, 0.044), vec3(0.142, 0.172, 0.056), mid);  // moist valley floor
  vec3 straw = mix(vec3(0.395, 0.285, 0.128), vec3(0.330, 0.225, 0.095), mid);  // cured grass: pale gold / tan
  vec3 c = mix(sage, green, smoothstep(0.15, 0.85, lush));
  c = mix(c, vec3(0.262, 0.222, 0.092), smoothstep(0.0, 0.45, cure) * 0.75);    // yellowing
  c = mix(c, straw, smoothstep(0.30, 0.95, cure));
  return c * (0.86 + 0.28 * sml);
}
vec3 grassTint(vec2 xz){ return grassTintM(xz, texture2D(uMaskTex, gtUv(xz))); }
#endif
`;
