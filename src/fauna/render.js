// GPU side of the animals: one instanced mesh per species and LOD, bones of every animal in one float texture.
import * as THREE from 'three';
import { attachShared } from '../core/shared.js';
import { SHARED_UNIFORMS_GLSL, NOISE_GLSL } from '../shaders/common.glsl.js';
import { NB } from './quadruped.js';

const SKIN_PARS = /* glsl */ `
attribute vec4 aSkinI; attribute vec4 aSkinW; attribute float aKind; attribute vec4 aInst; // x bone row, y fade, z seed, w eye shine
attribute vec3 aTint; uniform highp sampler2D uBones; varying vec3 vInst;
void gtBones(out vec4 a, out vec4 b, out vec4 c){ a = b = c = vec4(0.0); int row = int(aInst.x + 0.5);
  for (int i = 0; i < 4; i++) { float w = aSkinW[i]; if (w <= 0.0) continue; int k = int(aSkinI[i] + 0.5) * 3; a += w * texelFetch(uBones, ivec2(k, row), 0); b += w * texelFetch(uBones, ivec2(k + 1, row), 0); c += w * texelFetch(uBones, ivec2(k + 2, row), 0); } }
`;
const SKIN_POS = /* glsl */ `vec4 gA, gB, gC; gtBones(gA, gB, gC); vec4 gP = vec4(position, 1.0); vec3 transformed = vec3(dot(gA, gP), dot(gB, gP), dot(gC, gP)); vInst = aInst.yzw;`;
const FADE = /* glsl */ `if (vInst.x < 0.995 && hash12(floor(gl_FragCoord.xy) + 0.37) > vInst.x) discard;`;
const FUR_FRAG = /* glsl */ `
varying vec3 vInst; varying vec2 vFurUv; varying vec2 vPat; varying float vKind; varying vec3 vWN; varying vec3 vTint;
uniform float uEyeShine;
float gtFur(vec2 uv, float seed, float fw, float shortK){ // hair clumps running along the loft
  vec2 q = uv + vec2(0.012, 0.007) * (vec2(vnoise(uv * 31.0 + seed), vnoise(uv * 27.0 + 9.0 + seed)) - 0.5) * 2.0;
  float fine = vnoise(q * vec2(75.0, 480.0) + seed * 3.0), mid = vnoise(q * vec2(34.0, 170.0) + seed), big = vnoise(q * vec2(11.0, 37.0) + 5.0);
  float a = 1.0 - smoothstep(0.3, 1.1, fw * 480.0), b = 1.0 - smoothstep(0.3, 1.1, fw * 170.0), c = 1.0 - smoothstep(0.3, 1.1, fw * 37.0);
  return ((fine - 0.5) * a * 0.5 + (mid - 0.5) * b * 0.42 * (1.0 - 0.6 * shortK) + (big - 0.5) * c * 0.22 * (1.0 - 0.5 * shortK)) * (1.0 - 0.25 * shortK); }
/* Own cell search for the coat: every unit square owns one spot centre, kept away from its borders by COAT_IN, so the nearest
   centre is always in the 2x2 block of squares around the point (four looks instead of nine).
   Returns the vector from the spot centre to p (xy) and two random numbers of that spot (zw). */
const float COAT_IN = 0.27;
vec4 gtCell(vec2 p){
  vec2 sq = floor(p - 0.5), bestV = vec2(9.0), bestId = sq; float bestL = 99.0;
  for (int k = 0; k < 4; k++) {
    vec2 id = sq + vec2(k == 1 || k == 3, k > 1), v = p - id - mix(vec2(COAT_IN), vec2(1.0 - COAT_IN), hash22(id + 3.1)); float l = dot(v, v);
    if (l < bestL) { bestL = l; bestV = v; bestId = id; }
  }
  return vec4(bestV, hash22(bestId * 1.9 + 41.7)); }
vec3 gtRosettes(vec3 col, vec2 p, float spot, float lum, float seed, float fw){
  p += (vec2(vnoise(p * 14.0 + seed), vnoise(p * 14.0 + 40.0 + seed)) - 0.5) * 0.024;
  float keep = 1.0 - smoothstep(0.012, 0.05, fw);
  vec4 c = gtCell(p / 0.056 * vec2(0.92, 1.06)); float d = length(c.xy), N = 3.0 + floor(c.z * 2.99), size = mix(0.25, 0.33, c.w), pd = 9.0; // 3-5 petals around a tawny centre
  for (int i = 0; i < 5; i++) { float k = float(i); if (k >= N) break; vec2 h = hash22(vec2(c.z * 91.0 + k, c.w * 57.0)); float an = (k + 0.55 * (h.x - 0.5)) * 6.2832 / N + c.w * 6.2832; vec2 dr = vec2(cos(an), sin(an)), q = c.xy - dr * size; q = vec2(dot(q, dr), dot(q, vec2(-dr.y, dr.x))); pd = min(pd, length(q * vec2(1.25, 0.82)) - mix(0.085, 0.135, h.y)); }
  float ring = smoothstep(0.03, -0.02, pd + (vnoise(p * 210.0) - 0.5) * 0.05), inside = smoothstep(size + 0.05, size - 0.12, d);
  vec4 s = gtCell(p / 0.033 + 7.0); float dot1 = smoothstep(0.36 + 0.1 * s.z, 0.24 + 0.1 * s.z, length(s.xy * vec2(1.0, 1.15)) + (vnoise(p * 160.0) - 0.5) * 0.12);
  float k = smoothstep(0.35, 0.6, spot), m = mix(ring, dot1, k) * mix(0.35, 1.0, keep) * smoothstep(0.02, 0.2, lum);
  col = mix(col, col * vec3(0.78, 0.64, 0.5), inside * (1.0 - k) * 0.7); return mix(col, vec3(0.017, 0.011, 0.007), m * 0.92); }
/* cloth BRDF from Google Filament, https://github.com/google/filament (shaders/src/surface_brdf.fs), Apache-2.0:
   D_Charlie after Estevez & Kulla 2017, V_Neubelt after Neubelt & Pettineo 2013. Used unchanged as the halo of fur tips. */
float gtCharlie(float roughness, float NoH){ float invAlpha = 1.0 / roughness, cos2h = NoH * NoH, sin2h = max(1.0 - cos2h, 0.0078125); return (2.0 + invAlpha) * pow(sin2h, invAlpha * 0.5) / (2.0 * PI); }
float gtNeubelt(float NoV, float NoL){ return 1.0 / (4.0 * (NoL + NoV - NoL * NoV) + 1e-4); }
/* bump from a scalar height: Mikkelsen 2010, as in three.js bumpmap_pars_fragment (MIT). Changed: takes the height value directly, guards degenerate pixels. */
vec3 gtBump(vec3 surf, vec3 n, float h, float side){ vec3 sx = dFdx(surf), sy = dFdy(surf); vec3 r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * side; vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); vec3 r = abs(det) * n - g; float l = dot(r, r); return l > 1e-24 && l < 1e24 ? r * inversesqrt(l) : n; }
`;
export function faunaMaterials(bones) {
  const uni = { uBones: { value: bones }, uEyeShine: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    attachShared(sh); Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${SKIN_PARS}\nvarying vec2 vFurUv; varying vec2 vPat; varying float vKind; varying vec3 vWN; varying vec3 vTint;`)
      .replace('#include <beginnormal_vertex>', `${SKIN_POS}\nvec3 objectNormal = vec3(dot(gA.xyz, normal), dot(gB.xyz, normal), dot(gC.xyz, normal));
        vFurUv = uv; vKind = aKind; vTint = aTint; vWN = mat3(modelMatrix) * (mat3(instanceMatrix) * objectNormal);
        vPat = uv;`)
      .replace('#include <begin_vertex>', '').replace('#include <uv_vertex>', '');
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', `#include <fog_pars_fragment>\n${SHARED_UNIFORMS_GLSL}\n${NOISE_GLSL}\n${FUR_FRAG}`)
      .replace('void main() {', `void main() {\n ${FADE}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float kd = floor(vKind + 0.25), fur = (kd < 0.5 || kd > 3.5) ? 1.0 : 0.0, fw = max(length(fwidth(vFurUv)), 1e-5), fs = 0.0; float lum0 = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
        if (kd != 2.0) diffuseColor.rgb *= mix(vTint, vec3(1.0), smoothstep(0.12, 0.5, lum0));
        if (vKind > 4.6) diffuseColor.rgb = gtRosettes(diffuseColor.rgb, vPat, clamp(vKind > 6.5 ? 0.9 : vKind - 5.0, 0.0, 1.0), lum0, vInst.y * 40.0, length(fwidth(vPat)));
        if (fur > 0.5) { fs = gtFur(vFurUv, vInst.y * 31.0, fw, clamp((vKind - kd) * 5.0, 0.0, 1.0) * step(kd, 0.5)) * (kd == 4.0 ? 0.6 : 1.0); diffuseColor.rgb *= 1.0 + fs * 0.95; diffuseColor.rgb *= 0.92 + 0.16 * vnoise(vPat * 13.0 + vInst.y * 50.0); }
        else if (kd == 1.0) diffuseColor.rgb *= 0.8 + 0.4 * vnoise(vFurUv * vec2(160.0, 60.0));
        diffuseColor.rgb *= 1.0 - 0.28 * uWet * fur;
        float snowK = uSnow * step(0.4, uSnow) * fur * smoothstep(0.72, 0.98, normalize(vWN).y) * smoothstep(0.35, 0.75, vnoise(vFurUv * 26.0 + 3.0)) * 0.55; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.86, 0.92), snowK);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = kd == 2.0 ? 0.12 : kd == 1.0 ? 0.55 : kd == 3.0 ? 0.42 : mix(0.88, 0.6, uWet);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n if (fur > 0.5) normal = gtBump(-vViewPosition, normal, fs * 0.0032, faceDirection);`)
      .replace('#include <opaque_fragment>', /* glsl */ `
        if (fur > 0.5) { vec3 V = normalize(vViewPosition), L = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz); float NV = clamp(dot(normal, V), 0.0, 1.0), NL = clamp(dot(normal, L) * 0.7 + 0.3, 0.0, 1.0), NH = clamp(dot(normal, normalize(L + V)), 0.0, 1.0);
          vec3 tip = mix(diffuseColor.rgb, sqrt(diffuseColor.rgb), 0.35); vec3 sky = skyColor(normalize(vWN)); float up = smoothstep(-0.05, 0.06, uSunDir.y);
          outgoingLight += tip * uSunColor * up * gtCharlie(0.45, NH) * gtNeubelt(NV, NL) * NL * 0.30 * (kd == 4.0 ? 0.5 : 1.0);
          outgoingLight += tip * sky * pow(1.0 - NV, 3.5) * 0.35;
          outgoingLight += tip * uSunColor * up * pow(1.0 - NV, 3.0) * pow(clamp(dot(-V, L), 0.0, 1.0), 2.0) * 0.45; }
        else if (kd == 2.0) { float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); outgoingLight += vec3(0.62, 0.9, 0.38) * pow(nv, 3.0) * uEyeShine * vInst.z; }
        if (!(dot(outgoingLight, vec3(1.0)) < 1e4)) outgoingLight = diffuseColor.rgb * 0.25;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'gt-fauna';
  const depth = new THREE.MeshDepthMaterial();
  depth.onBeforeCompile = (sh) => { attachShared(sh); Object.assign(sh.uniforms, uni); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${SKIN_PARS}`).replace('#include <begin_vertex>', SKIN_POS).replace('#include <uv_vertex>', ''); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${SHARED_UNIFORMS_GLSL}\n${NOISE_GLSL}\nvarying vec3 vInst;`).replace('void main() {', `void main() {\n ${FADE}`); };
  depth.customProgramCacheKey = () => 'gt-fauna-depth';
  return { mat, depth, uni };
}
const MX = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), FR = new THREE.Frustum(), PM = new THREE.Matrix4(), SP = new THREE.Sphere();

export class FaunaView {
  constructor(ctx, rows) {
    this.ctx = ctx; this.rows = rows; this.stride = NB * 12; this.data = new Float32Array(rows * this.stride); const t = (this.tex = new THREE.DataTexture(this.data, NB * 3, rows, THREE.RGBAFormat, THREE.FloatType)); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    Object.assign(this, faunaMaterials(t)); this.sets = new Map(); this.group = new THREE.Group(); this.group.name = 'fauna'; ctx.scene.add(this.group);
  }
  /** geos: [high, low] arrays from MeshBuilder.build() */
  add(species, geos, max) {
    const lods = geos.map((g, i) => {
      const b = new THREE.InstancedBufferGeometry().copy(new THREE.BufferGeometry()); b.setAttribute('position', new THREE.BufferAttribute(g.position, 3)); b.setAttribute('normal', new THREE.BufferAttribute(g.normal, 3)); b.setAttribute('color', new THREE.BufferAttribute(g.color, 3)); b.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2)); b.setAttribute('aKind', new THREE.BufferAttribute(g.kind, 1)); b.setAttribute('aSkinI', new THREE.BufferAttribute(g.skinIndex, 4)); b.setAttribute('aSkinW', new THREE.BufferAttribute(g.skinWeight, 4, true)); b.setIndex(new THREE.BufferAttribute(g.index, 1));
      const inst = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), tint = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); inst.setUsage(THREE.DynamicDrawUsage); tint.setUsage(THREE.DynamicDrawUsage); b.setAttribute('aInst', inst); b.setAttribute('aTint', tint);
      const m = new THREE.InstancedMesh(b, this.mat, max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.customDepthMaterial = this.depth; m.frustumCulled = false; m.castShadow = i === 0; m.receiveShadow = i === 0; m.count = 0; m.visible = false; m.name = `fauna-${species}-${i}`; this.group.add(m); return { m, inst, tint, n: 0, tris: g.tris };
    }); this.sets.set(species, lods); return lods;
  }
  begin() { const c = this.ctx.camera; c.updateMatrixWorld(); PM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); FR.setFromProjectionMatrix(PM); for (const l of this.sets.values()) for (const s of l) s.n = 0; this.dirty = false; }
  visible(x, y, z, r) { SP.center.set(x, y, z); SP.radius = r; return FR.intersectsSphere(SP); }
  bones(row) { this.dirty = true; return row * this.stride; }
  put(species, lod, row, x, y, z, yaw, size, fade, seed, shine, tint) {
    const s = this.sets.get(species)[lod]; const i = s.n++; Q.setFromAxisAngle(Y, yaw); MX.compose(V.set(x, y, z), Q, SC.set(size, size, size)); MX.toArray(s.m.instanceMatrix.array, i * 16); const a = s.inst.array, o = i * 4; a[o] = row; a[o + 1] = fade; a[o + 2] = seed; a[o + 3] = shine; const t = s.tint.array; t[i * 3] = tint[0]; t[i * 3 + 1] = tint[1]; t[i * 3 + 2] = tint[2];
  }
  end() { if (this.dirty) this.tex.needsUpdate = true; for (const l of this.sets.values()) for (const s of l) { s.m.count = s.n; s.m.visible = s.n > 0; if (s.n) { s.m.instanceMatrix.needsUpdate = true; s.inst.needsUpdate = true; s.tint.needsUpdate = true; } } }
}
