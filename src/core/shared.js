// Shared uniforms: one object, referenced by every material in the game.
import * as THREE from 'three';
import { SHARED_UNIFORMS_GLSL, NOISE_GLSL } from '../shaders/common.glsl.js';
import { heightAt, groundMask } from '../world/height.js';
import { WORLD_HALF } from '../world/layout.js';
const V3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) }), C = (r, g, b) => ({ value: new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace) });
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uSnow: { value: 0 }, uDry: { value: 0.2 }, uMist: { value: 0 }, uRain: { value: 0 },
  uFogDensity: { value: 0.0022 }, uFogHeight: { value: 2 }, uFogFalloff: { value: 0.03 },
  uSunDir: V3(0.4, 0.7, 0.5), uMoonDir: V3(-0.4, 0.5, -0.5), uPlayerPos: V3(0, 0, 0),
  uSunColor: C(3.0, 2.7, 2.2), uAmbient: C(0.35, 0.42, 0.55), uSkyZenith: C(0.12, 0.26, 0.6), uSkyHorizon: C(0.62, 0.72, 0.85), uSkyGround: C(0.28, 0.25, 0.2), uFogColor: C(0.62, 0.7, 0.8),
  uWind: { value: new THREE.Vector2(2, 0.8) }, uHeightTex: { value: null }, uMaskTex: { value: null },
};
/** attach shared uniforms to a program's uniforms (call it inside any custom onBeforeCompile!) */
export function attachShared(shader) { for (const k in U) shader.uniforms[k] = U[k]; return shader; }
/** built-in materials get the shared uniforms automatically */
THREE.Material.prototype.onBeforeCompile = function (shader) { attachShared(shader); };
// Declared in the fog chunks because every built-in lit material includes them.
const FC = THREE.ShaderChunk;
let currentFog = '';
export const FOG_CHUNK_ORIG = { pv: FC.fog_pars_vertex, v: FC.fog_vertex, pf: FC.fog_pars_fragment, f: FC.fog_fragment };
/** Install the atmosphere: replaces three's fog chunks. vFogWorld = world position. src/fx/atmosphere.js may call this again before any material compiles. */
export function installFog(glslApply) {
  currentFog = glslApply;
  FC.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vFogWorld;\n#endif`;
  FC.fog_vertex = `#ifdef USE_FOG
  { vec4 gtW = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    gtW = batchingMatrix * gtW;
  #endif
  #ifdef USE_INSTANCING
    gtW = instanceMatrix * gtW;
  #endif
  vFogWorld = ( modelMatrix * gtW ).xyz; }
#endif`;
  FC.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vFogWorld;\n${SHARED_UNIFORMS_GLSL}\n${NOISE_GLSL}\n${glslApply}\n#endif`;
  FC.fog_fragment = `#ifdef USE_FOG\n gl_FragColor.rgb = gtApplyFog( gl_FragColor.rgb, vFogWorld, cameraPosition );\n#endif`;
}
export const BASE_FOG_GLSL = /* glsl */ `
vec3 gtApplyFog(vec3 col, vec3 wp, vec3 cam){
  vec3 d = wp - cam; float L = length(d); d /= max(L, 1e-4);
  float hA = exp(-max(cam.y - uFogHeight, 0.0) * uFogFalloff), k = d.y * uFogFalloff;
  float od = uFogDensity * hA * (abs(k) > 1e-4 ? (1.0 - exp(-k * L)) / k : L);
  float f = 1.0 - exp(-max(od, 0.0));
  float s = pow(max(dot(d, uSunDir), 0.0), 6.0);
  vec3 fc = mix(uFogColor, uFogColor + uSunColor * 0.12, s);
  return mix(col, fc, f);
}`;
installFog(BASE_FOG_GLSL);
/**
 * ShaderMaterial helper. Your shaders may use the shared uniforms + NOISE_GLSL functions without declaring them.
 * For fog: write `vFogWorld = worldPos.xyz;` in the vertex shader and `gl_FragColor.rgb = gtApplyFog(gl_FragColor.rgb, vFogWorld, cameraPosition);`
 * in the fragment shader. Output LINEAR HDR colour: tone mapping + sRGB happen in the post pass, never in a material.
 */
export function shaderMaterial({ uniforms = {}, vertexShader, fragmentShader, fog = true, ...rest }) {
  const head = SHARED_UNIFORMS_GLSL + NOISE_GLSL + (fog ? 'varying vec3 vFogWorld;\n' : '');
  return new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: head + vertexShader, fragmentShader: head + (fog ? currentFog : '') + fragmentShader, ...rest });
}

/** bake height + mask textures (called once by createCtx) */
export function bakeWorldTextures(size = 512) {
  const h = new Uint16Array(size * size), m = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = ((i + 0.5) / size - 0.5) * 2 * WORLD_HALF, z = ((j + 0.5) / size - 0.5) * 2 * WORLD_HALF, k = j * size + i;
    h[k] = THREE.DataUtils.toHalfFloat(heightAt(x, z)); const g = groundMask(x, z);
    m[k * 4] = g.village * 255; m[k * 4 + 1] = g.rock * 255; m[k * 4 + 2] = g.shore * 255; m[k * 4 + 3] = g.fertile * 255;
  }
  const mk = (d, f, t) => { const x = new THREE.DataTexture(d, size, size, f, t); x.minFilter = x.magFilter = THREE.LinearFilter; x.needsUpdate = true; return x; };
  U.uHeightTex.value = mk(h, THREE.RedFormat, THREE.HalfFloatType); U.uMaskTex.value = mk(m, THREE.RGBAFormat, THREE.UnsignedByteType);
}
