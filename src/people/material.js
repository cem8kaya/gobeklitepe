// One material for everything a person is made of (skin, worked hide, fur, hair, woven fibre, stone, eyes).
// The kind is a vertex attribute. Detail comes from one small texture generated here; faces are painted per person.
// Hair: shifted-tangent strand highlight after T. Scheuermann, "Hair Rendering and Shading", GDC 2004 (slides, technique only).
import * as THREE from 'three';
import { attachShared } from '../core/shared.js';
import { SHARED_UNIFORMS_GLSL, NOISE_GLSL } from '../shaders/common.glsl.js';
import { mulberry32, clamp, lerp, smoothstep } from '../core/rng.js';
let detail = null;
/** RGBA 256: R worked-hide grain, G strands (along v), B twined weave, A soft mottling. Tileable. */
function detailTexture() {
  if (detail) return detail; const N = 256, d = new Uint8Array(N * N * 4), r = mulberry32(77), tab = Float32Array.from({ length: 4096 }, () => r());
  const vn = (x, y, px, py, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), h = (a, b) => tab[((((a % px) + px) % px) * 57 + (((b % py) + py) % py) * 131 + s * 977) & 4095]; return lerp(lerp(h(xi, yi), h(xi + 1, yi), ux), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), ux), uy); };
  const cells = 26, cp = Array.from({ length: cells * cells }, () => [r(), r()]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, k = (j * N + i) * 4; let f1 = 9, f2 = 9; const cx = u * cells, cy = v * cells, ci = Math.floor(cx), cj = Math.floor(cy);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const p = cp[((ci + a + cells) % cells) + ((cj + b + cells) % cells) * cells], q = (ci + a + p[0] - cx) ** 2 + (cj + b + p[1] - cy) ** 2; if (q < f1) { f2 = f1; f1 = q; } else if (q < f2) f2 = q; }
    const grain = clamp((Math.sqrt(f2) - Math.sqrt(f1)) * 2.2), wr = 1 - Math.abs(vn(u * 7 + vn(u * 5, v * 5, 5, 5, 3) * 1.6, v * 7, 7, 7, 1) * 2 - 1), leather = 0.42 * grain + 0.38 * (1 - Math.pow(wr, 5)) + 0.2 * vn(u * 60, v * 60, 60, 60, 2);
    const cl = vn(u * 9, v * 3, 9, 3, 5), st = 0.5 * vn(u * 64 + cl * 2, v * 4, 64, 4, 6) + 0.32 * vn(u * 128 + cl * 2, v * 7, 128, 7, 7) + 0.18 * cl;
    const row = v * 16, rj = Math.floor(row), tw = u * 16 + (rj & 1) * 0.5 + (row - rj) * 0.9, ft = tw - Math.floor(tw), fr = row - rj, weave = Math.pow(Math.sin(ft * Math.PI), 0.7) * Math.pow(Math.sin(fr * Math.PI), 0.55) * (0.8 + 0.2 * vn(u * 90, v * 30, 90, 30, 9));
    const mot = 0.5 * vn(u * 4, v * 4, 4, 4, 11) + 0.3 * vn(u * 9, v * 9, 9, 9, 12) + 0.2 * vn(u * 24, v * 24, 24, 24, 13);
    d[k] = leather * 255; d[k + 1] = st * 255; d[k + 2] = weave * 255; d[k + 3] = mot * 255; }
  detail = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.magFilter = THREE.LinearFilter; detail.minFilter = THREE.LinearMipmapLinearFilter; detail.generateMipmaps = true; detail.anisotropy = 4; detail.needsUpdate = true; return detail;
}
export const FACE = { w: 0.20, y0: 1.468, h: 0.24 };
/** paint a face: rgb = albedo multiplier (0.5 = x1), a = relief height */
export function faceTexture(S, size = 256) {
  const mk = (fill) => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = fill; g.fillRect(0, 0, size, size); return g; }, C = mk('rgb(128,128,128)'), H = mk('rgb(128,128,128)'), k = size, X = (x) => (x / FACE.w + 0.5) * k, Y = (y) => (1 - (y - FACE.y0) / FACE.h) * k, M = size / FACE.w, r = mulberry32(S.seed || 1), m = S.sex === 'm', child = S.age === 'child', elder = S.age === 'elder';
  const blob = (g, x, y, rx, ry, col, a) => { g.save(); g.translate(X(x), Y(y)); g.scale(rx * M, ry * M * FACE.w / FACE.h); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.55, `rgba(${col},${a * 0.55})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const line = (g, pts, w, col, a) => { g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = w * M; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X(pts[0][0]), Y(pts[0][1])); if (pts.length === 3) g.quadraticCurveTo(X(pts[1][0]), Y(pts[1][1]), X(pts[2][0]), Y(pts[2][1])); else for (const p of pts.slice(1)) g.lineTo(X(p[0]), Y(p[1])); g.stroke(); };
  // broad tone: warm cheeks and nose, darker orbits, sunburnt forehead
  for (const s of [1, -1]) { blob(C, 0.040 * s, 1.560, 0.026, 0.022, '172,112,100', 0.32); blob(C, 0.0315 * s, 1.594, 0.024, 0.016, '92,82,84', 0.5); blob(C, 0.030 * s, 1.580, 0.016, 0.006, '100,86,84', 0.35); } blob(C, 0, 1.562, 0.017, 0.013, '165,112,100', 0.4); blob(C, 0, 1.645, 0.06, 0.03, '140,124,116', 0.4);
  for (let i = 0; i < 420; i++) { const x = (r() - 0.5) * 0.17, y = 1.48 + r() * 0.2, v = r() < 0.5 ? 104 : 148; blob(C, x, y, 0.002 + r() * 0.004, 0.002 + r() * 0.004, `${v},${v - 4},${v - 6}`, 0.12); }
  // beard shadow
  if (m && !child && S.stubble !== 0) { blob(C, 0, 1.512, 0.062, 0.030, '86,84,88', 0.55 * (S.stubble ?? 0.6)); blob(C, 0, 1.5465, 0.030, 0.007, '88,86,90', 0.5 * (S.stubble ?? 0.6)); }
  // lips
  const lc = m ? '124,106,103' : '130,102,99', lp = (y0, y1, w) => { C.fillStyle = `rgba(${lc},0.8)`; C.beginPath(); C.moveTo(X(-w), Y(1.5335)); C.bezierCurveTo(X(-w * 0.5), Y(y0), X(-w * 0.18), Y(y0 + 0.001), X(0), Y(y0 - 0.0012)); C.bezierCurveTo(X(w * 0.18), Y(y0 + 0.001), X(w * 0.5), Y(y0), X(w), Y(1.5335)); C.bezierCurveTo(X(w * 0.5), Y(y1), X(-w * 0.5), Y(y1), X(-w), Y(1.5335)); C.fill(); }; C.filter = `blur(${0.0009 * M}px)`; lp(m ? 1.5412 : 1.5425, m ? 1.5210 : 1.5190, m ? 0.0225 : 0.0205); C.filter = 'none';
  line(C, [[-0.0245, 1.5330], [0, 1.5345], [0.0245, 1.5330]], 0.0013, '60,42,38', 0.75); line(H, [[-0.024, 1.5332], [0, 1.5342], [0.024, 1.5332]], 0.002, '60,60,60', 0.7); blob(H, 0, 1.518, 0.016, 0.004, '95,95,95', 0.5); line(H, [[0, 1.553], [0, 1.548], [0, 1.544]], 0.004, '105,105,105', 0.4);
  // nostrils, wings of the nose
  for (const s of [1, -1]) { blob(C, 0.0062 * s, 1.5553, 0.0042, 0.0026, '34,24,22', 0.95); line(C, [[0.0150 * s, 1.566], [0.0185 * s, 1.560], [0.0150 * s, 1.5555]], 0.0012, '84,66,62', 0.5); line(H, [[0.0150 * s, 1.5665], [0.0185 * s, 1.560], [0.0155 * s, 1.5550]], 0.002, '88,88,88', 0.5); }
  // upper lid fold
  for (const s of [1, -1]) { line(C, [[0.0165 * s, 1.5985], [0.031 * s, 1.6075], [0.0465 * s, 1.5975]], 0.0011, '84,68,64', 0.55); }
  // brows: many short strokes
  const bc = elder && S.greyBrow !== 0 ? '118,112,106' : '38,28,24', bn = m ? 130 : child ? 60 : 85, bt = m ? 0.0052 : child ? 0.003 : 0.0034; for (const s of [1, -1]) for (let i = 0; i < bn; i++) { const t = r(), x = lerp(0.0105, 0.0475, t), y = 1.6080 + 0.0062 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.72) - (t > 0.75 ? (t - 0.75) * 0.018 : 0) + (r() - 0.5) * bt * (1 - 0.55 * t), a = lerp(1.15, 0.12, t) + (r() - 0.5) * 0.4, l = 0.0045 + r() * 0.003; line(C, [[x * s, y], [(x + Math.cos(a) * l) * s, y + Math.sin(a) * l * 0.65]], 0.00065, bc, 0.75); line(H, [[x * s, y], [(x + Math.cos(a) * l) * s, y + Math.sin(a) * l * 0.65]], 0.0009, '170,170,170', 0.3); }
  // age: folds
  const w = elder ? 1 : child ? 0 : m ? 0.34 : 0.17; if (w > 0) { const f = (pts, wd, a) => { line(H, pts, wd, '62,62,62', a * w); line(C, pts, wd * 0.8, '88,72,66', a * w * 0.55); }; H.filter = `blur(${0.0006 * M}px)`;
    for (const s of [1, -1]) { f([[0.018 * s, 1.560], [0.030 * s, 1.550], [0.0315 * s, 1.534]], 0.0022, 0.9); for (let i = 0; i < 3; i++) f([[0.050 * s, 1.594 - i * 0.003], [0.056 * s, 1.597 - i * 0.0045], [0.063 * s, 1.600 - i * 0.008]], 0.0010, 0.6); f([[0.020 * s, 1.5815], [0.033 * s, 1.5755], [0.044 * s, 1.5835]], 0.0014, 0.6); f([[0.005 * s, 1.606], [0.0055 * s, 1.613], [0.0045 * s, 1.619]], 0.0012, 0.7); if (elder) f([[0.028 * s, 1.528], [0.031 * s, 1.518], [0.029 * s, 1.506]], 0.0016, 0.5); }
    for (let i = 0; i < 3; i++) { const y = 1.629 + i * 0.0105 + r() * 0.002, x = (r() - 0.5) * 0.012, l = 0.026 + r() * 0.012; f([[x - l, y - 0.002 + r() * 0.002], [x, y + 0.002 + r() * 0.004], [x + l, y - 0.002 + r() * 0.002]], 0.0018, 0.30); } H.filter = 'none'; }
  // red ochre face paint
  if (S.paint) { const oc = '158,62,40'; C.filter = `blur(${0.0007 * M}px)`; if (S.paint === 'cheeks') for (const s of [1, -1]) for (let i = 0; i < 3; i++) line(C, [[0.032 * s, 1.568 - i * 0.0065], [0.045 * s, 1.569 - i * 0.0065], [0.058 * s, 1.573 - i * 0.0065]], 0.0028, oc, 0.75); if (S.paint === 'brow') { line(C, [[-0.05, 1.632], [0, 1.637], [0.05, 1.632]], 0.0055, oc, 0.7); } if (S.paint === 'chin') for (let i = -1; i <= 1; i++) line(C, [[i * 0.0075, 1.517], [i * 0.008, 1.508], [i * 0.007, 1.497]], 0.0026, oc, 0.75); if (S.paint === 'dots') for (const s of [1, -1]) for (let i = 0; i < 4; i++) blob(C, (0.030 + i * 0.009) * s, 1.566 - Math.sin(i / 3 * 2.4) * 0.004, 0.0034, 0.0034, oc, 1); C.filter = 'none'; }
  const a = C.getImageData(0, 0, size, size).data, b = H.getImageData(0, 0, size, size).data, o = new Uint8Array(size * size * 4); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const q = (j * size + i) * 4, t = ((size - 1 - j) * size + i) * 4; o[t] = a[q]; o[t + 1] = a[q + 1]; o[t + 2] = a[q + 2]; o[t + 3] = b[q]; }
  const t = new THREE.DataTexture(o, size, size, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const VERT_PARS = /* glsl */ `
attribute vec4 aMat; varying vec4 vMat; varying vec3 vBind; varying vec3 vBN; varying vec2 vTex; uniform vec4 uSway; uniform vec3 uPersonWind; uniform float uGutter; uniform vec2 uFlex; uniform vec4 uExpr; uniform vec3 uFaceR; // uExpr: mouth open, smile, brows up, frown
`;
const VERT_SKIN = /* glsl */ `
float gDroop = 0.0;
if (fract(aMat.x) > 0.2) { // skirt: hide settles onto bent thighs instead of standing off like a tube
  float fx = mix(uFlex.y, uFlex.x, smoothstep(-0.07, 0.07, position.x)) * smoothstep(0.96, 0.76, position.y); float thick = position.z > 0.0 ? 0.36 : 0.55; transformed.z *= 1.0 - fx * thick; transformed.y += fx * 0.05 * smoothstep(0.8, 0.45, position.y);
  float ex = max(0.0, abs(position.x) - mix(0.146, 0.176, smoothstep(0.5, 0.86, position.y))) * fx; transformed.x -= sign(position.x) * ex * 0.78; gDroop = ex * 0.85; } // the width that would stand off beside the thighs hangs down instead
if (aMat.x < 0.5 && position.y > 1.44 && position.z > 0.03) { vec2 q = vec2(position.x * uFaceR.x, (position.y - uFaceR.y) * uFaceR.z); float fz = smoothstep(0.03, 0.06, position.z); // jaw and corners of the mouth
  float jaw = smoothstep(0.274, 0.252, q.y) * smoothstep(-0.02, 0.10, q.y) * smoothstep(0.24, 0.06, abs(q.x)) * fz; transformed.y -= uExpr.x * 0.0072 * jaw; transformed.z -= uExpr.x * 0.0020 * jaw;
  float cr = exp(-pow((abs(q.x) - 0.125) / 0.055, 2.0) - pow((q.y - 0.275) / 0.055, 2.0)) * fz; transformed.y += uExpr.y * 0.0028 * cr; transformed.x += sign(q.x) * uExpr.y * 0.0018 * cr; float ck = exp(-pow((abs(q.x) - 0.20) / 0.07, 2.0) - pow((q.y - 0.40) / 0.06, 2.0)) * fz; transformed.xyz += vec3(sign(q.x) * 0.3, 0.7, 0.8) * max(uExpr.y, 0.0) * 0.0022 * ck; }
#include <skinning_vertex>
transformed.y -= gDroop; vMat = aMat; vBind = position; vBN = normal; vTex = uv;
if (aMat.z > 0.0) { float s = aMat.z; // loose ends: spring lag, breeze, and cloth that settles on the ground
  float ph = uTime * 2.3 + position.x * 9.0 + position.y * 5.0 + uSway.w, wl = length(uPersonWind);
  transformed.xyz += uSway.xyz * s + uPersonWind * s * (0.55 + 0.45 * sin(ph)) + objectNormal * sin(ph * 1.7 + position.z * 14.0) * s * (0.006 + 0.012 * wl * 4.0);
  float lowY = uGutter + 0.012 * s, sink = lowY - transformed.y; if (sink > 0.0) { transformed.xz += normalize(transformed.xz + 1e-4) * sink * 0.55; transformed.y = lowY + sink * 0.03; } }
`;
const FRAG_PARS = /* glsl */ `
varying vec4 vMat; varying vec3 vBind; varying vec3 vBN; varying vec2 vTex;
uniform sampler2D tDetail, tFace; uniform vec3 uCloth, uOchreC, uFaceR; uniform vec4 uCut; uniform float uPaint; uniform vec4 uExpr; // uCut: ochre pattern id, dirt, stitch, paint
float gKind, gH, gRough, gSkin, gStrand, gStrandC; vec3 gAlb;
float gtBand(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }
vec3 gtHide(vec3 base, vec4 d, float e, vec3 p, float along, inout float h, inout float rough){
  float big = vnoise3(p * vec3(16.0, 7.0, 16.0)), w = max(fwidth(e), 1e-5);
  vec3 c = base * (0.78 + 0.34 * d.a + 0.14 * d.r) * (0.86 + 0.30 * big);
  c = mix(c, c * vec3(0.62, 0.52, 0.44), smoothstep(0.62, 0.95, vnoise3(p * 11.0 + 4.0)) * 0.5 * uCut.y);
  h = d.r * (gKind < 0.5 ? 0.00035 : 0.0008) + big * 0.0075 + vnoise3(p * vec3(34.0, 12.0, 34.0)) * 0.0022;
  float edge = 1.0 - smoothstep(0.0, 0.0045, e); c *= 1.0 - 0.45 * edge; h -= edge * 0.0012;                               // cut edge
  if (uCut.z > 0.5) { float st = gtBand(e, 0.0095, 0.0125, w * 0.7), ds = smoothstep(0.35, 0.5, abs(fract(along * 95.0) - 0.5) * 2.0); if (gKind < 0.5) ds = 0.35; c = mix(c, gKind < 0.5 ? c * 0.45 : vec3(0.42, 0.34, 0.23), st * ds * 0.75); h += st * ds * 0.0011 - gtBand(e, 0.007, 0.015, 0.002) * 0.0007; } // sinew stitching
  if (uCut.x > 0.5) { float zz = abs(fract(along * 21.0) - 0.5) * 2.0, b1 = gtBand(e, 0.022, 0.0255, w * 0.7), b2 = gtBand(e, 0.056, 0.0595, w * 0.7), t = 0.0325 + zz * 0.0155, z = gtBand(e, t - 0.0024, t + 0.0024, w * 0.8);
    if (gKind < 0.5) z = 0.0; else if (uCut.x > 1.5) z = 1.0 - smoothstep(0.0055, 0.0065, length(vec2((fract(along * 34.0) - 0.5) / 34.0, e - 0.0405)));
    c = mix(c, uOchreC * (0.75 + 0.5 * d.r), max(max(b1, b2), z) * (0.62 + 0.34 * d.a)); }
  rough = 0.86 - 0.12 * d.r; return c; }
`;
const FRAG_COLOR = /* glsl */ `
#include <color_fragment>
{ gKind = floor(vMat.x + 0.5); vec3 p = vBind, an = abs(normalize(vBN)); gH = 0.0; gRough = 0.8; gSkin = 0.0; gStrand = 0.0; gStrandC = 0.0; vec3 c = diffuseColor.rgb;
  vec2 bi = an.x > an.z ? p.zy : p.xy; vec4 d = texture2D(tDetail, (gKind < 0.5 ? bi * 13.0 : vTex * 12.0)); float back = gl_FrontFacing ? 1.0 : 0.0;
  if (gKind < 0.5) { float e = vMat.y, w = max(fwidth(e), 2e-4), cl = smoothstep(-w, w, e); vec3 sk = c * (0.88 + 0.24 * d.a); float hs = d.r * 0.00022, rs = 0.56 + 0.10 * d.a;
    vec2 fu = vec2(p.x * uFaceR.x + 0.5, (p.y - uFaceR.y) * uFaceR.z); if (p.y > 1.455 && fu.y < 1.0) { float fw = smoothstep(0.10, 0.45, normalize(vBN).z) * smoothstep(0.0, 0.05, fu.y) * smoothstep(1.0, 0.9, fu.y) * smoothstep(0.018, 0.034, p.z * uFaceR.x * 0.2); float mx = (fu.x - 0.5) / 0.1225, my = fu.y, bx = abs(fu.x - 0.5); fu.y -= smoothstep(0.075, 0.02, abs(my - 0.273)) * smoothstep(1.8, 1.0, abs(mx)) * uExpr.y * (mx * mx - 0.35) * 0.0125; // corners of the lips
      fu.y -= smoothstep(0.055, 0.020, abs(my - 0.594)) * smoothstep(0.02, 0.06, bx) * smoothstep(0.30, 0.22, bx) * (uExpr.z * 0.012 + uExpr.w * 0.020 * ((bx - 0.05) / 0.19 - 0.62)); // brows
      vec4 f = texture2D(tFace, fu); sk *= mix(vec3(1.0), f.rgb * f.rgb * 4.0, fw); hs += (f.a - 0.5) * 0.0042 * fw; rs = mix(rs, 0.50, fw); if (uExpr.x > 0.02) { float oy = (my - 0.2655) / (0.0015 + 0.0115 * uExpr.x), ox = mx / 0.74, oe = ox * ox + oy * oy; sk = mix(sk, vec3(0.040, 0.012, 0.010), (1.0 - smoothstep(0.55, 1.1, oe)) * min(1.0, uExpr.x * 5.0) * fw); } }
    if (uPaint > 0.5) { float hy = (p.y - uFaceR.y) * uFaceR.z, hx = abs(p.x) * uFaceR.x; float chk = p.y > 1.45 && p.z > 0.0 ? max(max(gtBand(hy, 0.405, 0.418, 0.003), gtBand(hy, 0.436, 0.449, 0.003)) * gtBand(hx, 0.16, 0.30, 0.006), 0.0) : 0.0; float ta = (abs(p.x) - 0.17) * 0.643 - (p.y - 1.385) * 0.766; float arm = abs(p.x) > 0.26 ? max(gtBand(ta, 0.175, 0.187, 0.0015), gtBand(ta, 0.200, 0.212, 0.0015)) : 0.0; sk = mix(sk, uOchreC * (0.8 + 0.4 * d.a), max(chk, arm) * 0.8); }
    float dust = smoothstep(0.42, 0.02, p.y) * 0.45 + 0.10; sk = mix(sk, vec3(0.42, 0.33, 0.24) * (0.6 + 0.4 * d.a), dust * (0.25 + 0.5 * d.a) * uCut.y);
    float hl, rl; vec3 le = gtHide(uCloth, d, e, p, p.x + p.y * 0.6 + p.z * 0.8, hl, rl); float cs = smoothstep(-0.012, 0.0, e) * (1.0 - cl); sk *= 1.0 - 0.38 * cs; c = mix(sk, le, cl); gH = mix(hs, hl, cl); gRough = mix(rs, rl, cl); gSkin = 1.0 - cl; }
  else if (gKind < 1.5) { c = gtHide(c, d, vMat.y, p, vTex.x, gH, gRough); if (back < 0.5) c *= vec3(1.12, 1.08, 1.0); }
  else if (gKind < 2.5) { vec4 d2 = texture2D(tDetail, vTex * vec2(3.0, 2.2) + 0.37); float s = d.g * 0.6 + d2.g * 0.4; c *= mix(vec3(0.42, 0.38, 0.35), vec3(1.45, 1.38, 1.28), smoothstep(0.28, 0.72, s)) * (0.82 + 0.36 * d2.a); gH = s * 0.0060; gRough = 0.82; gStrand = 0.35; gStrandC = vTex.y; }
  else if (gKind < 3.5) { vec3 q = p; vec2 r2 = vTex.x > 5.0 ? vec2(0.0) : q.xz - vec2(0.0, -0.012); float rr = length(r2); vec3 sp = vTex.x > 5.0 ? vec3(vTex * 40.0 - vec2(400.0, 0.0), 0.0) : vec3(r2 / max(rr, 1e-3) * 17.0, q.y * 7.0 - rr * 12.0); if (uCut.w > 0.5 && vTex.x < 5.0 && q.y > 1.5) { r2 = (q.xy - vec2(0.0, uFaceR.y + 0.155)); rr = length(r2); sp = vec3(r2 / max(rr, 1e-3) * 17.0, q.z * 8.0); }
    float n1 = vnoise3(sp * vec3(1.0, 1.0, 1.0)), n2 = vnoise3(sp * vec3(3.1, 3.1, 1.6) + 7.0), n3 = vnoise3(sp * vec3(7.0, 7.0, 2.0) + 3.0), px = length(fwidth(vBind)), fd = smoothstep(0.0022, 0.0007, px); n3 = mix(0.5, n3, fd); n2 = mix(0.5, n2, smoothstep(0.0065, 0.002, px)); float s = n1 * 0.45 + n2 * 0.33 + n3 * 0.22; c *= 0.55 + 0.95 * s; c = mix(c, vec3(0.27, 0.25, 0.23) * (0.6 + 0.8 * s), (0.45 + 0.55 * smoothstep(0.35, 0.75, n2 * 0.6 + n1 * 0.4)) * vMat.y); gH = s * 0.0058; gRough = 0.72; gStrand = 1.0; gStrandC = vTex.x > 5.0 ? vTex.y : q.y - rr * 0.8; }
  else if (gKind < 4.5) { vec4 dw = texture2D(tDetail, vTex * 5.0); c *= (0.38 + 0.85 * dw.b) * (0.8 + 0.4 * d.a); gH = dw.b * 0.0030; gRough = 0.9; }
  else if (gKind < 5.5) { c *= 0.8 + 0.4 * d.a; gRough = 0.45; }
  else if (gKind < 6.5) { float r = length(vTex), a = atan(vTex.y, vTex.x); vec3 ir = c * (0.7 + 0.9 * vnoise(vec2(a * 9.0, r * 8.0))) * (0.55 + 0.8 * smoothstep(0.18, 0.40, r)); vec3 scl = vec3(0.60, 0.54, 0.48) * (1.0 - 0.45 * smoothstep(0.55, 1.0, r)); c = mix(ir, scl, smoothstep(0.455, 0.50, r)); c *= 1.0 - 0.75 * gtBand(r, 0.40, 0.47, 0.03); c = mix(vec3(0.006), c, smoothstep(0.17, 0.215, r)); c *= 1.0 - 0.45 * smoothstep(0.1, 0.5, vTex.y); gRough = 0.12; }
  else { c *= (0.55 + 0.75 * texture2D(tDetail, vTex * vec2(6.0, 1.5)).g); gH = d.g * 0.0010; gRough = 0.75; }
  gRough = mix(gRough, gRough * 0.62, uWet * 0.55 * step(gKind, 4.6)); c *= mix(1.0, 0.72, uWet * 0.6 * (1.0 - gSkin) * step(gKind, 4.6));
  diffuseColor.rgb = c; gAlb = c; }
`;
const FRAG_NORMAL = /* glsl */ `
#include <normal_fragment_maps>
vec3 gStrT = vec3(0.0);
{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float det = dot(sx, R1), sd = sign(det) ; vec2 dH = vec2(dFdx(gH), dFdy(gH)); float px = length(sx) + length(sy); dH *= smoothstep(0.012, 0.0025, px) * 0.92 + 0.08;
  vec3 g = sd * (dH.x * R1 + dH.y * R2); float gl = length(g), lim = abs(det) * 1.6; if (gl > lim) g *= lim / gl; normal = normalize(abs(det) * normal - g);
  if (gStrand > 0.0) { vec2 dS = vec2(dFdx(gStrandC), dFdy(gStrandC)); vec3 t = sd * (dS.x * R1 + dS.y * R2); gStrT = t / max(length(t), 1e-6); } }
`;
const FRAG_LIGHT = /* glsl */ `
#include <aomap_fragment>
{ vec3 V = normalize(vViewPosition), irr = reflectedLight.directDiffuse / max(gAlb, vec3(0.004)); float nv = clamp(dot(normal, V), 0.0, 1.0), lum = dot(irr, vec3(0.333));
  if (gSkin > 0.0) { reflectedLight.directDiffuse *= mix(vec3(1.0), mix(vec3(1.16, 0.96, 0.88), vec3(1.0), smoothstep(0.0, 0.55, lum)), gSkin); reflectedLight.directDiffuse += gSkin * gAlb * vec3(0.12, 0.05, 0.03) * sqrt(max(irr, vec3(0.0))) * 0.35; }
  if (gStrand > 0.0) { vec3 Ld = normalize((viewMatrix * vec4(uNight > 0.6 ? uMoonDir : uSunDir, 0.0)).xyz), Hh = normalize(Ld + V), nn = normalize(normal); float sh = (gH * 180.0 - 0.5) * 0.35; vec3 T1 = normalize(gStrT + nn * (0.10 + sh)), T2 = normalize(gStrT + nn * (-0.16 + sh)); float a = dot(T1, Hh), b = dot(T2, Hh);
    float s1 = smoothstep(-1.0, 0.0, a) * pow(max(sqrt(max(0.0, 1.0 - a * a)), 0.0), 90.0), s2 = smoothstep(-1.0, 0.0, b) * pow(sqrt(max(0.0, 1.0 - b * b)), 24.0); reflectedLight.directSpecular += irr * gStrand * (vec3(0.055) * s1 + gAlb * 1.1 * s2); reflectedLight.directSpecular *= 0.8; }
  float rim = pow(1.0 - nv, 3.0); reflectedLight.indirectDiffuse += uAmbient * rim * (gKind > 0.5 && gKind < 4.5 ? 0.16 * (0.3 + gAlb) : vec3(0.035)); reflectedLight.directDiffuse += irr * rim * (gKind > 1.5 && gKind < 3.5 ? 0.35 * gAlb : 0.10 * gAlb);
  if (gKind > 5.5 && gKind < 6.5) { vec3 R = reflect(-V, normal), Rw = (vec4(R, 0.0) * viewMatrix).xyz; reflectedLight.indirectSpecular += skyColor(Rw) * (0.018 + 0.20 * rim); }
  float ao = vMat.w * (gl_FrontFacing ? 1.0 : 0.5); reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= mix(1.0, ao, 0.6); reflectedLight.indirectSpecular *= ao; }
`;
/** per-person material: same program, own uniforms */
export function personMaterial(S, headScale) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }), y0 = 1.522 + (FACE.y0 - 1.522) * headScale; const c = new THREE.Color(S.cloth || '#8a6a47');
  m.userData.u = { tDetail: { value: detailTexture() }, tFace: { value: faceTexture(S) }, uCloth: { value: c }, uOchreC: { value: new THREE.Color('#8c3620') }, uFaceR: { value: new THREE.Vector3(1 / (FACE.w * headScale), y0, 1 / (FACE.h * headScale)) }, uCut: { value: new THREE.Vector4(S.pattern || 0, S.dirt ?? 0.7, 1, ['bun', 'braid', 'braids'].includes(S.hair) ? 1 : 0) }, uSway: { value: new THREE.Vector4(0, 0, 0, S.seed || 0) }, uPersonWind: { value: new THREE.Vector3() }, uGutter: { value: 0.0 }, uPaint: { value: S.paint ? 1 : 0 }, uFlex: { value: new THREE.Vector2() }, uExpr: { value: new THREE.Vector4(0, 0.1, 0, 0) } };
  m.onBeforeCompile = (s) => { attachShared(s); Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = SHARED_UNIFORMS_GLSL + s.vertexShader.replace('void main() {', VERT_PARS + 'void main() {').replace('#include <skinning_vertex>', VERT_SKIN);
    s.fragmentShader = s.fragmentShader.replace('void main() {', NOISE_GLSL + FRAG_PARS + 'void main() {').replace('#include <color_fragment>', FRAG_COLOR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <normal_fragment_maps>', FRAG_NORMAL).replace('#include <aomap_fragment>', FRAG_LIGHT); };
  m.customProgramCacheKey = () => 'gt-person'; return m;
}
export { smoothstep };
