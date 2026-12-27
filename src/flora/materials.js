// Flora materials: Lambert with shadows, point lights and the shared fog, extended by wrap lighting, transmission toward the sun, wind and seasons.
// Grass techniques adapted from:
//  - spacejack/terra, Mike Linkovich 2017, grass shaders MIT, https://github.com/spacejack/terra (tiles of blades wrapped around the viewer, blade shape from a vertex index)
//  - Quick_Grass, SimonDev 2023, MIT, https://github.com/simondevyoutube/Quick_Grass (normals blended toward "up" and rounded across the blade, wrap light + backscatter, root occlusion by density)
//  - GodotGrass, Ethan Truong 2024, MIT, https://github.com/2Retr0/GodotGrass (blades thicken with distance and when seen edge-on, crushed by the player)
//  - al-ro grass, https://al-ro.github.io/projects/grass (forward transmission term pow(dot(-L,V), n))
import * as THREE from 'three';
import { attachShared } from '../core/shared.js';
import { SHARED_UNIFORMS_GLSL, NOISE_GLSL } from '../shaders/common.glsl.js';
import { GRASS_TINT_GLSL } from '../world/terrain_tint.js';
import { N_CELLS, CELL_ID, cellRects } from './atlas.js';
export const CUTOFF = 0.42, N_CUT = 12, MAX_TILES = 96;

export function floraUniforms(atlas, mask) {
  const v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4());
  return {
    uRect: { value: cellRects() }, uCell: { value: v4(N_CELLS) }, uTint: { value: v4(N_CELLS) }, uTint2: { value: v4(N_CELLS) }, uFloraTex: { value: mask }, uAtlas: { value: atlas },
    uWindOff: { value: new THREE.Vector2() }, uW: { value: new THREE.Vector4(1, 0, 2, 0) }, // wind direction xz, speed, flutter phase
    uGrass: { value: new THREE.Vector4(1, 1, 0, 0) },   // cover, height, seed-stalk share, flower share
    uCereal: { value: new THREE.Vector4(1, 1, 1, 0) },  // cover, height, share of straws that still carry an ear, ripeness
    uCerCol: { value: [new THREE.Color(), new THREE.Color()] }, uHead: { value: new THREE.Color() },
    uCut: { value: Array.from({ length: N_CUT }, () => new THREE.Vector3(1e5, 1e5, 0)) },
  };
}
const PARS = /* glsl */ `
uniform vec4 uRect[${N_CELLS}], uCell[${N_CELLS}], uTint[${N_CELLS}], uTint2[${N_CELLS}];
uniform vec4 uW, uGrass, uCereal; uniform vec2 uWindOff; uniform sampler2D uFloraTex; uniform vec3 uCerCol[2]; uniform vec3 uHead; uniform vec3 uCut[${N_CUT}];
/* travelling gusts 0..1: noise that drifts with the integrated wind path */
float gtGust(vec2 p){ vec2 q = p - uWindOff; return smoothstep(0.28, 0.8, vnoise(q*0.052)*0.62 + vnoise(q*0.17+7.3)*0.38); }
/* picked places 0..1; the list is filled from the front, so an empty first slot means nothing to do */
float gtCut(vec2 p){ float c = 0.0; if (uCut[0].x < 9e4) for (int i = 0; i < ${N_CUT}; i++) c = max(c, 1.0 - smoothstep(uCut[i].z*0.75, uCut[i].z, distance(p, uCut[i].xy))); return c; }
/* a harvest node near the player: 1 inside ~9 m, 0 beyond 14 m */
float gtCue(float node, vec2 o){ return node * smoothstep(14.0, 9.0, distance(o, uPlayerPos.xz)); }
/* leaning in a breath of wind of its own */
vec2 gtNod(float cue, float ph){ return cue * (0.35 + 0.65*sin(uTime*0.55 + ph)) * vec2(sin(uTime*2.05 + ph), cos(uTime*1.63 + ph*1.7)) * 0.035; }
/* sun catching single ears, leaves or cut ends for a moment */
float gtGlint(float cue, float r, float y){ return cue * (1.0 - 0.8*uNight) * pow(0.5 + 0.5*sin(uTime*1.35 + r*6.283 - y*2.2), 18.0); }
vec2 gtCellUv(int c, vec2 uv){ vec4 r = uRect[c]; return r.xy + vec2(uv.x, 1.0-uv.y)*r.zw; }
`;
const VARY = /* glsl */ `varying vec3 vFCol; varying vec4 vFx; varying vec4 vFl;\n`; // colour; (transmission, tint flag, side, extra); flower rgb + share

/** shared fragment side: wrap diffuse + transmission inside the light loop, so both are shadowed */
const LIGHT_PARS = /* glsl */ `
varying vec3 vViewPosition;
struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
vec3 gtTrans = vec3(0.0); float gtWrap = 0.35;
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  float nl = dot( geometryNormal, directLight.direction );
  float front = saturate( ( nl + gtWrap ) / ( 1.0 + gtWrap ) );
  float back = saturate( 0.45 - 0.55 * nl ), vl = saturate( dot( geometryViewDir, - directLight.direction ) );
  float fw = vl * vl; fw = fw * fw * ( 0.55 + 0.9 * fw );
  reflectedLight.directDiffuse += RECIPROCAL_PI * directLight.color * ( front * material.diffuseColor + gtTrans * ( 0.42 * back + 1.35 * fw ) );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert
`;
const SOFT_NORMAL = 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;';
function patch(mat, F, key, { vPars, vNormalMain, vPosMain, fColor, depth }) {
  mat.onBeforeCompile = (s) => {
    attachShared(s); for (const k in F) s.uniforms[k] = F[k];
    s.vertexShader = SHARED_UNIFORMS_GLSL + NOISE_GLSL + GRASS_TINT_GLSL + PARS + VARY + vPars + s.vertexShader;
    if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `${vNormalMain}\n${vPosMain}`);
    else { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', vNormalMain).replace('#include <begin_vertex>', vPosMain);
      s.fragmentShader = s.fragmentShader.replace('#include <lights_lambert_pars_fragment>', LIGHT_PARS).replace('#include <normal_fragment_begin>', SOFT_NORMAL).replace('#include <color_fragment>', fColor).replace('#include <common>', '#include <common>\n' + VARY); }
  };
  mat.customProgramCacheKey = () => 'flora-' + key; return mat;
}

// ------------------------------------------------------------------ static plants (BatchedMesh)
const LEAF_V = /* glsl */ `
attribute vec4 aData; attribute vec4 aCol;
vec3 gP, gN; vec2 gUv; vec4 gInst;
/* inst: seed, random + 2 for a harvest node, share of cards shown (cross-fade of detail levels), random */
void gtLeaf(mat4 bm, vec4 inst){
  float node = step(1.5, inst.y); inst.y -= 2.0*node;
  gInst = inst; int c0 = int(aData.w + 0.5); int c = c0; float r1 = fract(aData.y*7.31 + inst.x), r2 = fract(aData.y*13.7 + inst.x*3.1); bool hug = aData.x < -0.5; float flex = max(aData.x, 0.0);
  bool gone = inst.z < 0.999 && fract(r2*5.3 + r1*2.7) > inst.z;
  if (aData.y < 1.5) { vec4 cm = uCell[c0]; if (r1 < cm.z) c = int(cm.y + 0.5); else c = int(cm.x + 0.5); gone = gone || r2 > cm.w * (0.9 + 0.1*fract(inst.w*7.3)); }
  if (gone) { gP = vec3(0.0); gN = vec3(0.0,1.0,0.0); gUv = vec2(0.0); return; }
  gUv = gtCellUv(c, uv); gN = normal; gP = position;
  mat3 m3 = mat3(bm); float s2 = dot(m3[0], m3[0]); vec3 o = bm[3].xyz; vec3 wp = (bm * vec4(position, 1.0)).xyz;
  // wind: slow lean of the whole plant in the gusts + leaf flutter
  float g = gtGust(o.xz + wp.xz*0.25), W = min(uW.z, 16.0), ph = inst.x*6.283 + aData.y*2.4, cue = aData.y < 2.5 ? gtCue(node, o.xz) : 0.0;
  vec2 lean = uW.xy * W * (0.018 + 0.062*g) + vec2(-uW.y, uW.x) * W * 0.012 * sin(uTime*1.7 + ph) + gtNod(cue, inst.x*6.283);
  vec3 d = vec3(lean.x, -0.18*length(lean), lean.y) * flex;
  d += vec3(sin(uW.w*1.9 + ph*3.0 + wp.x*2.0), 0.6*sin(uW.w*2.3 + ph*5.0), cos(uW.w*1.7 + ph*4.0 + wp.z*2.0)) * (0.006 + 0.0028*W*g) * flex * 1.6;
  // brushing past low plants pushes them aside
  vec2 pd = wp.xz - uPlayerPos.xz; float pl = length(pd), hy = wp.y - uPlayerPos.y; d.xz += pd/max(pl, 0.05) * smoothstep(0.75, 0.15, pl) * smoothstep(1.7, 0.4, hy) * min(1.0, flex*5.0) * 0.28;
  if (hug) d.y += gtHeight(wp.xz) - o.y; // litter and trampled straw follow the ground
  gP += (d * m3) / s2;
  vec3 wn = normalize(m3 * normal);
  vec4 t1 = uTint[c], t2 = uTint2[c]; float hue = fract(r1*5.3 + inst.y);
  vec3 tint = mix(t1.rgb, t2.rgb, smoothstep(1.0 - t2.w, 1.02 - t2.w*0.6, hue)) * (0.86 + 0.28*r2) * (0.92 + 0.16*inst.w);
  if (aData.y > 1.5 && aData.y < 2.5) tint = vec3(1.0);
  float gl = gtGlint(cue, r1 + inst.x, wp.y - o.y);
  vFCol = tint; vFx = vec4(t1.w + gl*0.3, aCol.a, aData.z, uSnow * smoothstep(-0.1, 0.75, wn.y) * (0.75 + 0.5*r2) * (1.0 - 0.7*node)); vFl = vec4(aCol.rgb * (1.0 + gl*vec3(0.95, 0.82, 0.5)), wp.y);
}
`;
const BATCH_INST = 'getBatchingColor( getIndirectIndex( gl_DrawID ) )';
const LEAF_F = /* glsl */ `
{ vec3 tx = diffuseColor.rgb; float mx = max(tx.r, max(tx.g, tx.b)), mn = min(tx.r, min(tx.g, tx.b));
  float tm = (1.0 - smoothstep(0.10, 0.30, (mx - mn)/max(mx, 0.004))) * vFx.y; // grey texels take the season tint
  vec3 c = tx * mix(vec3(1.0), vFCol, tm) * vFl.rgb;
  float sn = clamp(vFx.w * (0.5 + 0.9*mx), 0.0, 1.0) * 0.85; c = mix(c, vec3(0.78, 0.82, 0.88), sn);
  c *= mix(1.0, 0.78, uWet * 0.6); diffuseColor.rgb = c * vFx.z;
  gtTrans = c * vec3(1.18, 1.22, 0.62) * vFx.x * vFx.z * tm * (1.0 - sn); gtWrap = 0.42; }
`;
export function leafMaterials(F) {
  const base = { map: F.uAtlas.value, alphaTest: CUTOFF, side: THREE.DoubleSide };
  const vNormalMain = `gtLeaf( batchingMatrix, ${BATCH_INST} ); vMapUv = gUv; vec3 objectNormal = gN;`, vPosMain = 'vec3 transformed = gP;';
  return { mat: patch(new THREE.MeshLambertMaterial(base), F, 'leaf', { vPars: LEAF_V, vNormalMain, vPosMain, fColor: LEAF_F }),
    depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, ...base }), F, 'leafd', { vPars: LEAF_V, vNormalMain, vPosMain, depth: true }) };
}
const BARK_V = /* glsl */ `
attribute vec4 aData; attribute vec4 aCol; varying vec2 vBuv;
vec3 gP;
void gtBark(mat4 bm, vec4 inst){
  float node = step(1.5, inst.y); inst.y -= 2.0*node;
  if (inst.z < 0.999 && aData.y < 1.5 && fract(aData.y*13.7 + inst.x) > inst.z) { gP = vec3(0.0); vBuv = vec2(0.0); vFCol = vec3(0.0); vFx = vec4(0.0); vFl = vec4(0.0); return; } // cross-fade branch by branch, stems (id >= 2) stay
  mat3 m3 = mat3(bm); float s2 = dot(m3[0], m3[0]); vec3 o = bm[3].xyz; vec3 wp = (bm * vec4(position, 1.0)).xyz; gP = position;
  float g = gtGust(o.xz + wp.xz*0.25), W = min(uW.z, 16.0), ph = inst.x*6.283;
  vec2 lean = uW.xy * W * (0.018 + 0.062*g) + vec2(-uW.y, uW.x) * W * 0.012 * sin(uTime*1.7 + ph);
  gP += (vec3(lean.x, -0.18*length(lean), lean.y) * aData.x * m3) / s2;
  vec3 wn = normalize(m3 * normal); vBuv = uv + vec2(0.0, inst.x*9.0 + aData.y*5.0);
  float gl = gtGlint(gtCue(node, o.xz), fract(aData.y*3.7) + inst.x, wp.y - o.y);
  vFCol = aCol.rgb * (0.88 + 0.24*inst.w) * (1.0 + gl*0.6); vFx = vec4(aData.w, wn.y - 0.42*node, aData.z, wp.y - o.y); vFl = vec4(0.0);
}
`;
const BARK_F = /* glsl */ `
float gtBk;
{ float ty = vFx.x; vec2 q = vBuv; vec3 dk, lt; float h;
  if (ty < 0.5) { float w = vnoise(q*vec2(7.0,3.0))*0.6; float f = abs(2.0*fbm(vec2(q.x*15.0 + w, q.y*3.4))-1.0); h = smoothstep(0.02, 0.42, f); dk = vec3(0.085,0.068,0.052); lt = vec3(0.225,0.188,0.146); }
  else if (ty < 1.5) { float f = vnoise(q*vec2(24.0,15.0))*0.55 + vnoise(q*vec2(9.0,6.0)+4.0)*0.45; h = smoothstep(0.22, 0.62, f); dk = vec3(0.105,0.088,0.07); lt = vec3(0.25,0.215,0.175); }
  else if (ty < 2.5) { float f = vnoise(q*vec2(20.0,11.0))*0.6 + vnoise(q*vec2(5.0,38.0))*0.4; h = smoothstep(0.25, 0.7, f); dk = vec3(0.062,0.05,0.042); lt = vec3(0.17,0.136,0.112); }
  else if (ty < 3.5) { float f = vnoise(q*vec2(30.0,8.0)); h = smoothstep(0.2, 0.75, f); dk = vec3(0.08,0.066,0.052); lt = vec3(0.215,0.185,0.15); }
  else if (ty < 4.5) { float f = abs(2.0*vnoise(vec2(q.x*70.0, q.y*4.0))-1.0); h = smoothstep(0.0, 0.5, f); dk = vec3(0.085,0.066,0.05); lt = vec3(0.27,0.215,0.155); }
  else if (ty < 5.5) { h = 0.8 + 0.2*vnoise(q*90.0); dk = vec3(0.2,0.14,0.08); lt = vec3(0.56,0.44,0.28); }
  else { float f = vnoise(vec2(q.x*60.0, q.y*9.0)); h = smoothstep(0.15, 0.7, f); dk = vec3(0.17,0.125,0.08); lt = vec3(0.44,0.345,0.225); } // straight shoots: smooth, pale bark
  float pal = vnoise(q*vec2(3.0,1.7)+2.0); vec3 c = mix(dk, lt, h) * (0.8 + 0.4*pal);
  if (ty < 1.5) c = mix(c, vec3(0.30,0.30,0.21), smoothstep(0.62, 0.8, vnoise(q*vec2(6.0,4.0)+9.0))*0.35*h); // lichen
  gtBk = h; float sn = uSnow * smoothstep(0.32, 0.72, vFx.y + 0.25*pal - 0.1); c = mix(c * vFCol, vec3(0.80,0.84,0.90), sn);
  c *= mix(1.0, 0.62, uWet*(1.0-sn)); diffuseColor.rgb = c * vFx.z; gtWrap = 0.12; gtBk *= 1.0 - sn; }
`;
const BARK_BUMP = /* glsl */ `
{ float ft = smoothstep(16.0, 5.0, length(vViewPosition)); if (ft > 0.0) { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(gtBk), hy = dFdy(gtBk);
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); vec3 gr = sign(det)*(hx*r1 + hy*r2)*0.010*ft; normal = normalize(abs(det)*normal - gr); } }
`;
export function barkMaterials(F) {
  const vNormalMain = `gtBark( batchingMatrix, ${BATCH_INST} ); vec3 objectNormal = normal;`, vPosMain = 'vec3 transformed = gP;';
  const mat = patch(new THREE.MeshLambertMaterial(), F, 'bark', { vPars: BARK_V, vNormalMain, vPosMain, fColor: BARK_F }), pre = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => { pre(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', BARK_BUMP).replace(VARY, VARY + 'varying vec2 vBuv;\n'); };
  return { mat, depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), F, 'barkd', { vPars: BARK_V, vNormalMain, vPosMain, depth: true }) };
}

// ------------------------------------------------------------------ carpets wrapped around the player
const CARPET = /* glsl */ `
attribute vec4 aI; uniform vec4 uRing, uTiles[${MAX_TILES / 2}]; uniform int uPer; // tile size, fade-in radius, outer radius, kind specific | tile corners, two per vector | plants per tile
vec3 gP, gN; vec2 gUv, gT, gRoot; float gD;
bool gtRoot(){
  gP = vec3(0.0); gN = vec3(0.0,1.0,0.0); gUv = vec2(0.0); vFCol = vec3(0.0); vFx = vec4(0.0); vFl = vec4(0.0);
  int ti = gl_InstanceID / uPer; vec4 tv = uTiles[ti >> 1]; gT = (ti & 1) == 0 ? tv.xy : tv.zw; vec2 h = hash22(gT*0.371 + 11.3), o = aI.xy; if (h.x > 0.5) o.x = 1.0 - o.x; if (h.y > 0.5) o = o.yx;
  gRoot = gT + o*uRing.x; gD = distance(gRoot, uPlayerPos.xz); return gD < uRing.z && max(abs(gRoot.x), abs(gRoot.y)) < 318.0;
}
float gtEdge(){ return 1.0 - smoothstep(uRing.z*0.70, uRing.z, gD + (aI.w - 0.5)*uRing.z*0.24); }
/* plant cover of the steppe 0..1 */
float gtCover(vec2 p, vec4 m, vec4 f, float n){
  float d = (1.0 - smoothstep(0.10, 0.55, m.r + (n-0.5)*0.4)) * (1.0 - 0.94*smoothstep(0.30, 0.85, m.g + (n-0.5)*0.45)) * (1.0 - smoothstep(0.42, 0.80, m.b + (n-0.5)*0.35));
  return d * mix(smoothstep(0.10, 0.48, n), 1.0, clamp(m.a*0.9 + 0.12, 0.0, 1.0)) * (1.0 - 0.5*f.a) * uGrass.x;
}
/* flower drifts: rgb + share. poppies, yellow composites, white chamomile, purple */
vec4 gtFlower(vec2 p, float r){
  float a = vnoise(p*0.055 + 31.0), b = vnoise(p*0.07 + 77.0), c = vnoise(p*0.09 + 13.0);
  vec4 F = vec4(0.72, 0.70, 0.60, 0.16);
  if (a > 0.54 && r < smoothstep(0.50, 0.66, a)) F = vec4(0.62, 0.035, 0.012, 0.9);
  else if (b > 0.52 && r < 0.85) F = vec4(0.70, 0.43, 0.02, 0.8);
  else if (c > 0.57 && r < 0.8) F = vec4(0.26, 0.09, 0.40, 0.7);
  F.a *= smoothstep(0.30, 0.55, max(a, max(b, c))); return F;
}
/* bend: tip displacement in units of blade length */
vec2 gtBend(vec2 p, float ph){ float g = gtGust(p), W = min(uW.z, 15.0); return uW.xy * W*(0.022 + 0.075*g) / (1.0 + 0.055*W) + (uW.xy*0.6 + vec2(-uW.y, uW.x)*0.8) * sin(uW.w*2.1 + ph) * (0.012 + 0.0055*W*(0.3 + g)); }
vec2 gtPush(vec2 p, float y){ vec2 d = p - uPlayerPos.xz; float l = length(d); return d/max(l, 0.04) * smoothstep(0.62, 0.12, l) * smoothstep(1.2, 0.5, abs(y - uPlayerPos.y)); }
`;
const BLADE_V = CARPET + /* glsl */ `
void gtCarpet(){
  if (!gtRoot()) return; float e = gtEdge(); if (e <= 0.0) return;
  vec4 m = texture2D(uMaskTex, gtUv(gRoot)), f = texture2D(uFloraTex, gtUv(gRoot));
  float n = vnoise(gRoot*0.21 + 3.1)*0.55 + vnoise(gRoot*0.83 + 9.0)*0.45, dens = gtCover(gRoot, m, f, n) * mix(1.0, 0.52, smoothstep(5.0, 11.0, gD)), k = smoothstep(0.0, 0.16, dens - aI.z) * e; if (k <= 0.0) return;
  float side = position.x, t = position.y, id = position.z, b1 = fract(normal.y + aI.w*7.77), b2 = fract(normal.z + aI.w*3.31 + aI.z*5.1);
  float tuft = aI.w, H = mix(0.12, 0.33, vnoise(gRoot*0.13 + 21.0)) * mix(1.0, 1.75, m.a) * uGrass.y * f.r * (1.0 - 0.45*max(m.r, m.g)) * mix(0.8, 1.35, fract(tuft*5.7));
  float a = (id + b1)*2.399 + tuft*6.283, rad = mix(0.05, 0.27, sqrt(b2)) * mix(0.35, 1.25, smoothstep(0.25, 0.7, tuft)); vec2 dir = vec2(cos(a), sin(a));
  vec2 bp = gRoot + dir*rad; float y = gtHeight(bp) - 0.025;
  bool stalk = id > 6.5 && b2 < uGrass.z; float h = H * mix(0.62, 1.12, b1) * k * (stalk ? 1.65 : 1.0), lean = stalk ? 0.1 + 0.18*b1 : mix(0.22, 0.85, b1*b1) ;
  float fa = a + (b2 - 0.5)*2.2; vec2 fd = vec2(cos(fa), sin(fa));
  vec2 bend = gtBend(bp, a*2.0 + b2*6.0) * (stalk ? 1.25 : 0.95); vec2 push = gtPush(bp, y);
  float cut = gtCut(gRoot); vec2 off = fd*lean + bend; off = mix(off, fd*0.96, cut*0.9); float ol = length(off); off *= min(1.0, 0.95/max(ol, 1e-3)); off = mix(off, push*0.95, clamp(length(push)*1.1, 0.0, 0.92));
  float up = sqrt(max(0.06, 1.0 - 0.85*dot(off, off)));
  vec3 P1 = vec3(off.x*0.28, 0.62, off.y*0.28)*h, P2 = vec3(off.x, up, off.y)*h;
  if (stalk) t = t < 0.1 ? 0.0 : t < 0.5 ? 0.70 : t < 0.9 ? 0.84 : 1.0;
  vec3 c = 2.0*t*(1.0-t)*P1 + t*t*P2, T = normalize(2.0*(1.0-t)*P1 + 2.0*t*(P2-P1) + vec3(0.0,1e-4,0.0));
  vec3 S = normalize(vec3(-fd.y, 0.0, fd.x)), N = normalize(cross(S, T)); vec3 cam = cameraPosition - vec3(bp.x, y, bp.y); float cd = length(cam); cam /= cd;
  float ed = 1.0 - abs(dot(N, cam)); vec3 R = normalize(cross(cam, T)); R *= dot(R, S) < 0.0 ? -1.0 : 1.0; S = normalize(mix(S, R, ed*ed*0.85)); // never paper-thin edge-on
  float w = stalk ? (t < 0.75 ? 0.0026 : t < 0.9 ? 0.0072 : 0.0) : mix(0.0052, 0.0092, b2) * (1.0 - pow(t, 1.7)); w = max(w, (stalk && t > 0.9) || t > 0.99 ? 0.0 : w > 0.0 ? 0.00074*cd*(1.0 - 0.6*t) : 0.0);
  vec3 wp = vec3(bp.x, y, bp.y) + c + S*side*w; gP = wp;
  N *= dot(N, cam) < 0.0 ? -1.0 : 1.0; gN = normalize(vec3(0.0, 1.0, 0.0) + (N + S*side*0.5) * mix(0.62, 0.2, smoothstep(5.0, 16.0, cd)));
  vec3 g = grassTintM(gRoot, m); float dead = step(fract(b1*9.1 + b2*3.7), 0.14 + 0.2*uDry + 0.75*uSnow);
  vec3 col = mix(g, vec3(0.36, 0.265, 0.125), dead*mix(0.65, 0.85, uSnow)) * mix(0.8, 1.22, b2); col = mix(col, col*vec3(0.86, 0.98, 0.8), smoothstep(0.4, 1.0, f.a)*0.5);
  col = mix(col, vec3(0.34, 0.25, 0.125)*mix(0.75, 1.15, b2), cut*0.6); float occ = mix(0.34, 1.0, smoothstep(0.0, 0.75, t)); col *= occ * mix(1.0, 1.3, t*t); if (stalk) col = mix(col, uHead * mix(0.8, 1.2, b1), t > 0.6 ? 0.85 : 0.35);
  col = mix(col, col*0.75, uWet*0.6); float sn = uSnow * max(smoothstep(0.35, 0.95, t + 0.2*(b2-0.5)), 1.0 - smoothstep(0.04, 0.3, t)); vFCol = mix(col, vec3(0.78, 0.82, 0.88), sn*0.8);
  vFx = vec4((stalk ? 0.95 : 0.62) * smoothstep(0.05, 0.6, t) * (1.0 - sn), 0.0, side, 0.0);
}
`;
const CARPET_F = 'diffuseColor.rgb = vFCol * (1.0 - 0.16*(1.0 - abs(vFx.z))); gtTrans = vFCol * vec3(1.25, 1.2, 0.6) * vFx.x; gtWrap = 0.45;';
const CARD_V = CARPET + /* glsl */ `
void gtCarpet(){
  if (!gtRoot()) return; float e = gtEdge(); if (e <= 0.0) return;
  vec4 m = texture2D(uMaskTex, gtUv(gRoot)), f = texture2D(uFloraTex, gtUv(gRoot));
  float n = vnoise(gRoot*0.21 + 3.1)*0.55 + vnoise(gRoot*0.83 + 9.0)*0.45, k = smoothstep(0.0, 0.25, gtCover(gRoot, m, f, n) - aI.z) * e * mix(uRing.w, 1.0, smoothstep(uRing.y*0.5, uRing.y, gD)); if (k <= 0.02) return;
  // three separate tufts per plant, each turned roughly toward the camera and leaning back when seen from above (no star shapes from the hill)
  float q = position.z, rq = fract(aI.w*7.13 + q*0.381), a = aI.w*6.283 + q*2.0944, H = mix(0.17, 0.40, vnoise(gRoot*0.13 + 21.0)) * mix(1.0, 1.7, m.a) * uGrass.y * f.r * (1.0 - 0.45*max(m.r, m.g)) * mix(0.7, 1.35, rq) * k;
  float W = min(mix(0.42, 0.72, fract(rq*9.3)), H*2.4 + 0.1) * mix(0.6, 1.0, k);
  vec2 ctr = gRoot + vec2(cos(a), sin(a)) * mix(0.2, 0.55, rq); vec3 tc = cameraPosition - vec3(ctr.x, gtHeight(ctr), ctr.y); float el = clamp(tc.y/length(tc), 0.0, 1.0); vec2 cd2 = normalize(tc.xz + 1e-4); float ya = (fract(rq*5.7) - 0.5)*1.7, cy = cos(ya), sy = sin(ya); vec2 fc = vec2(cd2.x*cy - cd2.y*sy, cd2.x*sy + cd2.y*cy), s = vec2(-fc.y, fc.x);
  vec2 bp = ctr + s*position.x*W*0.5; float y = gtHeight(bp) - 0.03, t = position.y;
  vec2 b = (gtBend(ctr, aI.w*40.0 + q) + gtPush(bp, y)*0.8 + fc*(rq - 0.5)*0.4 - cd2*el*1.1) * t*t*H;
  vec3 wp = vec3(bp.x + b.x, y + t*H*(1.0 - 0.35*min(1.0, dot(b, b)/max(H*H, 1e-4))), bp.y + b.y); gP = wp;
  gN = normalize(vec3(s.x*position.x*0.25, 1.0, s.y*position.x*0.25)); gUv = gtCellUv(${CELL_ID.grass}, vec2((rq > 0.5 ? position.x : -position.x)*0.5 + 0.5, t*0.96));
  vec3 g = grassTintM(gRoot, m); float dead = smoothstep(0.75, 0.95, fract(aI.w*17.0)); vec3 col = mix(g, vec3(0.36, 0.265, 0.125), max(dead*0.4, uSnow*0.75)) * mix(0.88, 1.14, fract(aI.w*31.0));
  col *= mix(0.62, 1.5, t); col = mix(col, uHead*1.25, smoothstep(0.62, 0.92, t)*min(1.0, uGrass.z*1.6)); col = mix(col, col*0.75, uWet*0.6); float sn = uSnow*max(smoothstep(0.25, 1.0, t)*0.8, 1.0 - smoothstep(0.02, 0.3, t)); vFCol = mix(col, vec3(1.05, 1.1, 1.17), sn*0.85);
  vFx = vec4(0.5*t*(1.0 - sn), t, position.x, aI.w); vec4 F = gtFlower(gRoot, fract(aI.w*23.0)); vFl = vec4(F.rgb, F.a * uGrass.w * step(aI.z, 0.6));
}
`;
const CARD_F = /* glsl */ `
{ float l = diffuseColor.r; vec3 c = vFCol * (0.42 + 1.05*l); vec2 q = floor(vMapUv*vec2(300.0)); float h = hash12(q); float fl = step(h, vFl.a*0.10*smoothstep(0.35, 0.6, vFx.y)*smoothstep(1.0, 0.8, vFx.y));
  c = mix(c, vFl.rgb*1.1, fl); diffuseColor.rgb = c; gtTrans = c * vec3(1.25, 1.2, 0.6) * vFx.x; gtWrap = 0.45; }
`;
const FLOWER_V = CARPET + /* glsl */ `
void gtCarpet(){
  if (uGrass.w <= 0.0 || !gtRoot()) return; float e = gtEdge(); if (e <= 0.0) return;
  vec4 m = texture2D(uMaskTex, gtUv(gRoot)), f = texture2D(uFloraTex, gtUv(gRoot)); float n = vnoise(gRoot*0.21 + 3.1)*0.55 + vnoise(gRoot*0.83 + 9.0)*0.45;
  float cl = vnoise(gRoot*0.9 + 51.0); vec4 F = gtFlower(gRoot, fract(aI.w*23.0)); float p = F.a * uGrass.w * gtCover(gRoot, m, f, n + 0.15) * smoothstep(0.12, 0.5, cl); float k = smoothstep(0.0, 0.1, p - aI.z) * e; if (k <= 0.0) return;
  float H = (mix(0.16, 0.36, vnoise(gRoot*0.13 + 21.0)) * mix(1.0, 1.55, m.a) * f.r + 0.05) * mix(0.75, 1.2, fract(aI.w*5.7)) * k, y = gtHeight(gRoot) - 0.02;
  bool pop = F.r > 0.5 && F.g < 0.1, pur = F.b > 0.2 && F.g < 0.2; float R = (pop ? 0.036 : pur ? 0.026 : 0.023) * mix(0.8, 1.2, fract(aI.w*13.0)) * k, cup = pop ? 0.62 : pur ? 0.95 : 0.14;
  R = max(R, 0.0011*distance(cameraPosition, vec3(gRoot.x, y, gRoot.y))); float a = aI.w*6.283; vec2 fd = vec2(cos(a), sin(a)); vec2 b = (gtBend(gRoot, a*3.0)*1.1 + gtPush(gRoot, y)*0.8 + fd*0.16) * H; vec3 top = vec3(b.x, H, b.y); vec3 c; vec3 col;
  vec3 ax = normalize(vec3(b.x*1.2 + fd.x*0.25*H, H*0.9, b.y*1.2 + fd.y*0.25*H) + uSunDir*vec3(0.35, 0.0, 0.35)*H), u = normalize(cross(ax, vec3(0.31, 0.1, 0.95))), v = cross(ax, u);
  if (normal.x < 0.5) { float t = position.y; vec3 cm = normalize(cameraPosition - vec3(gRoot.x, y, gRoot.y)); vec3 S = normalize(cross(cm, vec3(0.0,1.0,0.0))); c = mix(vec3(0.0), top, t) + vec3(-b.x, 0.0, -b.y)*0.5*sin(3.1416*t)*0.6 + S*position.x*max(0.0022, 0.0005*gD); col = grassTintM(gRoot, m)*mix(0.45, 1.0, t); vFx = vec4(0.3, 0.0, 1.0, 0.0); gN = vec3(0.0,1.0,0.0); }
  else { float r = position.y, q = position.x*1.0472 + a; vec3 rd = u*cos(q) + v*sin(q); float lift = pop ? r*r : r; c = top + ax*R*cup*lift*1.1 + rd*R*r; gN = normalize(ax*0.9 + vec3(0.0,0.5,0.0) - rd*0.25*cup); col = F.rgb * mix(0.8, 1.15, fract(aI.w*41.0)); vFx = vec4(0.75, 1.0, 1.0, position.z); vFl = vec4(cos(position.x*1.0472)*r, sin(position.x*1.0472)*r, pop ? 4.0 : pur ? 5.0 : 9.0, pop ? 1.0 : pur ? 2.0 : 0.0); }
  vec3 wp = vec3(gRoot.x, y, gRoot.y) + c; gP = wp; vFCol = col;
}
`;
const FLOWER_F = /* glsl */ `
{ vec3 c = vFCol; if (vFx.y > 0.5) { float r = length(vFl.xy), a = atan(vFl.y, vFl.x), pet = abs(cos(a*vFl.z*0.5)); if (r > 0.60 + 0.42*sqrt(pet)) discard;
    float ctr = 1.0 - smoothstep(0.20, 0.30, r); vec3 cc = vFl.w > 1.5 ? vec3(0.5, 0.35, 0.05) : vFl.w > 0.5 ? vec3(0.015, 0.012, 0.014) : vec3(0.55, 0.30, 0.02); c = mix(c*(0.72 + 0.35*r)*(0.82 + 0.18*pet), cc, ctr); }
  diffuseColor.rgb = c; gtTrans = c*vFx.x; gtWrap = 0.45; }
`;
const CEREAL_PARS = /* glsl */ `
vec3 gtStraw(bool barley, float r, vec2 p){ return uCerCol[barley ? 1 : 0] * mix(0.78, 1.18, r) * mix(vec3(1.0), vec3(0.92, 1.0, 0.86), vnoise(p*0.12 + 5.0)); }
`;
const CEREAL_V = CARPET + CEREAL_PARS + /* glsl */ `
void gtCarpet(){
  if (uCereal.x <= 0.0 || !gtRoot()) return; float ed = gtEdge(); if (ed <= 0.0) return;
  vec4 f = texture2D(uFloraTex, gtUv(gRoot)); float cv = max(f.g, f.b), n = vnoise(gRoot*0.7 + 4.0); bool bar = f.b > f.g; float k = smoothstep(0.0, 0.15, cv*mix(0.55, 1.1, n)*uCereal.x*mix(1.0, 0.7, smoothstep(8.0, 16.0, gD)) - aI.z) * ed; if (k <= 0.0) return;
  float side = position.x, t = position.y, id = position.z, kind = normal.x, b1 = fract(normal.y + aI.w*7.77), b2 = fract(normal.z + aI.w*3.31 + aI.z*5.1);
  float a = id*2.399 + aI.w*6.283 + b1, rad = 0.05 + 0.24*sqrt(b2); vec2 dir = vec2(cos(a), sin(a)), bp = gRoot + dir*rad; float y = gtHeight(bp) - 0.02;
  float cut = gtCut(bp), h = mix(0.62, 0.96, b1) * mix(0.8, 1.1, vnoise(gRoot*0.1 + 60.0)) * uCereal.y * k; h = mix(h, 0.13, step(0.5, cut));
  float fa = a + (b2 - 0.5)*2.0; vec2 fd = vec2(cos(fa), sin(fa)); vec2 off = fd*(0.06 + 0.2*b2) + gtBend(bp, a*2.0)*0.85; off = mix(off, gtPush(bp, y)*0.9, clamp(length(gtPush(bp, y)), 0.0, 0.85)); float up = sqrt(max(0.1, 1.0 - dot(off, off)));
  float lo = smoothstep(uRing.w*0.62, uRing.w, gD); vec3 P1 = vec3(off.x*0.2, 0.6, off.y*0.2)*h, P2 = vec3(off.x, up, off.y)*h; if (bar && cut < 0.5) { P2 += vec3(fd.x*0.13, -0.075, fd.y*0.13)*h*mix(0.5, 1.3, b2); P1.y *= 1.18; } P1 = mix(P1, P2*0.5, lo);
  vec3 S = vec3(-fd.y, 0.0, fd.x), base = vec3(bp.x, y, bp.y), c; vec3 cm = cameraPosition - base; float cd = length(cm); cm /= cd; vec3 straw = gtStraw(bar, b2, gRoot), col = straw; float tr = 0.45;
  if (kind < 0.5) { c = 2.0*t*(1.0-t)*P1 + t*t*P2; vec3 T = normalize(2.0*(1.0-t)*P1 + 2.0*t*(P2-P1)); vec3 R = normalize(cross(cm, T)); c += R*side*max(0.0032*(1.0 - 0.35*t), 0.0006*cd); col *= mix(0.32, 1.0, smoothstep(0.0, 0.7, t)); gUv = gtCellUv(${CELL_ID.solid}, vec2(0.5)); }
  else if (kind < 1.5) { float l = h*mix(0.22, 0.36, b2), y0 = h*mix(0.18, 0.55, b1); l *= 1.0 - lo; if (cut > 0.5) l = 0.0; vec2 ld = vec2(cos(fa + 1.9), sin(fa + 1.9)); float q = t; c = vec3(off.x*0.15*h, y0, off.y*0.15*h) + vec3(ld.x*l*q, l*(1.15*q - 1.1*q*q), ld.y*l*q) + vec3(-ld.y, 0.0, ld.x)*side*0.0065*(1.0 - q*q); col *= mix(0.5, 0.9, y0/h) * 0.92; tr = 0.7; gUv = gtCellUv(${CELL_ID.solid}, vec2(0.5)); }
  else { if (cut > 0.5 || fract(b2*7.0 + b1*3.0) > uCereal.z) return; vec3 T = normalize(P2 - P1); if (bar) T = normalize(T + vec3(fd.x*0.5, -0.35 - 0.5*b2, fd.y*0.5)); vec3 A = normalize(cross(T, vec3(fd.x, 0.02, fd.y) + vec3(0.13, 0.0, 0.07))), B = cross(T, A); vec3 F1 = cross(T, cm); F1 = dot(F1, F1) > 1e-4 ? normalize(F1) : A; F1 *= dot(F1, A) < 0.0 ? -1.0 : 1.0; float ew = kind < 2.5 ? 1.0 + 0.12*lo : 1.0 - lo; A = kind < 2.5 ? normalize(mix(A, F1, lo)) : B; float L = (bar ? 0.245 : 0.215) * mix(0.85, 1.12, b1) * k; L *= 1.0 + 0.012*min(cd, 25.0);
    c = P2 + T*(L*t - 0.008) + A*side*L*0.25*ew*(1.0 + 0.012*min(cd, 25.0)); gUv = gtCellUv(bar ? ${CELL_ID.earB} : ${CELL_ID.earE}, vec2(side*0.5 + 0.5, t)); col *= vec3(1.2, 1.14, 1.05); tr = 0.85; }
  vec3 wp = base + c; gP = wp; gN = normalize(vec3(cm.x*0.35 + dir.x*0.2, 1.0, cm.z*0.35 + dir.y*0.2));
  float sn = uSnow*smoothstep(0.2, 0.8, t); vFCol = mix(col, vec3(0.8, 0.84, 0.9), sn*0.7); vFx = vec4(tr*(1.0 - sn), 0.0, side, 0.0);
}
`;
const CEREAL_CARD_V = CARPET + CEREAL_PARS + /* glsl */ `
void gtCarpet(){
  if (uCereal.x <= 0.0 || !gtRoot()) return; float ed = gtEdge() * smoothstep(uRing.y*0.8, uRing.y*1.25, gD + (aI.w - 0.5)*4.0); if (ed <= 0.0) return;
  vec4 f = texture2D(uFloraTex, gtUv(gRoot)); float cv = max(f.g, f.b), n = vnoise(gRoot*0.7 + 4.0); bool bar = f.b > f.g; float k = smoothstep(0.0, 0.2, cv*mix(0.6, 1.15, n)*uCereal.x - aI.z) * ed * (1.0 - gtCut(gRoot)); if (k <= 0.02) return;
  float a = aI.w*6.283 + position.z*1.5708, H = mix(0.95, 1.22, fract(aI.w*5.7)) * mix(0.8, 1.1, vnoise(gRoot*0.1 + 60.0)) * uCereal.y * k, W = 1.25*mix(0.7, 1.0, k); vec2 s = vec2(cos(a), sin(a)), bp = gRoot + s*position.x*W*0.5; float y = gtHeight(bp) - 0.03, t = position.y;
  vec2 b = gtBend(gRoot, aI.w*30.0)*t*t*H*0.8; gP = vec3(bp.x + b.x, y + t*H, bp.y + b.y); gN = normalize(vec3(-s.y*position.x*0.2, 1.0, s.x*position.x*0.2)); gUv = gtCellUv(bar ? ${CELL_ID.barley} : ${CELL_ID.einkorn}, vec2(position.x*0.5 + 0.5, t));
  float sn = uSnow*smoothstep(0.3, 1.0, t); vFCol = mix(gtStraw(bar, fract(aI.w*11.0), gRoot)*mix(0.45, 1.55, t), vec3(0.8, 0.84, 0.9), sn*0.7); vFx = vec4(0.6*t*(1.0 - sn), t, position.x, 0.0);
}
`;
const TEXTINT_F = '{ vec3 c = vFCol * (0.25 + 0.95*diffuseColor.r); diffuseColor.rgb = c; gtTrans = c * vec3(1.25, 1.12, 0.6) * vFx.x; gtWrap = 0.45; }';
const KINDS = { blades: [BLADE_V, CARPET_F, false], cards: [CARD_V, CARD_F, true], flowers: [FLOWER_V, FLOWER_F, false], cereals: [CEREAL_V, TEXTINT_F, true], cerealCards: [CEREAL_CARD_V, TEXTINT_F, true] };
export function carpetMaterial(kind, F, ring, tiles, per) {
  const [v, f, tex] = KINDS[kind], mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...(tex ? { map: F.uAtlas.value, alphaTest: CUTOFF } : {}) });
  return patch(mat, { ...F, uRing: { value: ring }, uTiles: { value: tiles }, uPer: { value: per } }, kind, { vPars: v, vNormalMain: `gtCarpet(); ${tex ? 'vMapUv = gUv;' : ''} vec3 objectNormal = gN;`, vPosMain: 'vec3 transformed = gP;', fColor: f });
}
