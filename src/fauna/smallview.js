// Draws the small life of small.js and the dust that a clear mind notices around distant animals (setSense).
// Every kind is one instanced mesh whose parts (wings, head, legs, ears) are moved in the vertex shader. Own work.
import * as THREE from 'three';
import { attachShared, shaderMaterial } from '../core/shared.js';
import { MeshBuilder, hex as H, mix, smoothstep, interp } from './loft.js';
const FLOCK_SCALE = 0.36, TAU = Math.PI * 2, W0 = () => [0, 1], row = (r) => [r[0], r[1], r[2], r[3], r[4], r[5] ?? 0.5, 2, 2, 0, 0], seq = (n) => Array.from({ length: n }, (_, i) => i);

// ---------------------------------------------------------------- models. The vertex attribute `kind` carries the part number, see PARTS below
const flat = (m, rows, part, col) => { const v0 = m.count, i0 = m.idx.length; for (const [a, b] of rows) for (const q of [a, b]) m.vert(...q, col(q), 0, 0, part, W0()); for (let i = 0; i < rows.length - 1; i++) { const a = v0 + i * 2; m.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } m.normals(v0, i0); for (let k = v0; k < m.count; k++) if (m.n[k * 3 + 1] < 0) { m.n[k * 3] *= -1; m.n[k * 3 + 1] *= -1; m.n[k * 3 + 2] *= -1; } };
/** body length 1, bill at +z, feet at y = 0 */
function bird(big) {
  const m = new MeshBuilder(), k = big ? 1.22 : 1, C = big ? { back: H('#94867a'), belly: H('#b98f5e'), wing: H('#7a6a57'), tip: H('#5e4f42'), tail: H('#8a4a2c'), bill: H('#b23a24'), leg: H('#b0452e') } : { back: H('#8c7050'), belly: H('#dccdae'), wing: H('#604a34'), tip: H('#33281e'), tail: H('#3a2d22'), bill: H('#5a4a38'), leg: H('#9a7358') };
  const body = [[-0.34, 0.37, -0.33, 0.31, 0.03], [-0.24, 0.42, -0.22, 0.22, 0.10 * k], [-0.06, 0.48, -0.05, 0.15, 0.15 * k], [0.10, 0.51, 0.12, 0.17, 0.148 * k], [0.21, 0.52, 0.25, 0.27, 0.105 * k], [0.24, 0.56, 0.29, 0.38, 0.075]].map(row);
  m.sagittal('body', body, seq(6), 8, { weights: W0, kind: 0, col: (u, h, x, y, z) => { if (big && Math.abs(x) > 0.07 && h > 0.25 && h < 0.72 && z > -0.14 && z < 0.2) return Math.sin(z * 78) > 0.1 ? H('#e6dcc6') : H('#2a2320'); return mix(C.belly, h > 0.62 && !big && Math.sin(z * 60) > 0.3 ? mix(C.back, C.tip, 0.4) : C.back, smoothstep(0.42, 0.62, h)); } });
  const head = [[0.17, 0.52, 0.19, 0.42, 0.05], [0.21, 0.615, 0.24, 0.41, 0.095], [0.30, 0.635, 0.32, 0.42, 0.095], [0.375, 0.585, 0.375, 0.46, 0.055], [0.42, 0.54, 0.42, 0.485, 0.024], [0.50, 0.505, 0.50, 0.495, 0.004]].map(row);
  m.sagittal('head', head, seq(6), 7, { weights: W0, kind: 2, col: (u, h, x, y, z) => (z > 0.395 ? C.bill : big ? (h > 0.6 ? H('#9a9088') : h > 0.42 || z < 0.22 ? H('#1f1b1a') : H('#efe8d8')) : h > 0.55 ? mix(C.back, C.tip, 0.35) : C.belly) });
  for (const s of [1, -1]) {
    m.along('eye' + s, [[s * 0.06, 0.55, 0.322], [s * 0.092, 0.553, 0.326]], 4, () => 0.018, { up: [0, 1, 0], weights: W0(), kind: 2, col: () => H('#0a0807') });
    flat(m, [[0.08, 0.18, -0.16], [0.3, 0.22, -0.2], [0.55, 0.17, -0.18], [0.76, 0.07, -0.15], [0.86, -0.04, -0.14]].map(([x, a, b]) => [[s * x, 0.45, a], [s * x, 0.435, b * (big ? 0.9 : 1)]]), 1, (q) => (q[2] > 0.02 ? C.wing : Math.abs(q[0]) > 0.5 ? C.tip : mix(C.wing, C.tip, 0.55)));
    m.along('leg' + s, [[s * 0.055, 0.21, 0], [s * 0.055, 0.1, -0.02], [s * 0.055, 0.004, 0.02], [s * 0.055, 0.004, 0.09]], 3, () => 0.012 * k, { up: [0, 0, 1], weights: W0(), kind: 3, col: () => C.leg });
  }
  flat(m, [[[-0.045, 0.37, -0.28], [0.045, 0.37, -0.28]], [[-0.075, 0.34, -0.45], [0.075, 0.34, -0.45]], [[-0.095, 0.32, -0.57], [0.095, 0.32, -0.57]]], 0, (q) => (Math.abs(q[0]) > 0.09 && !big ? H('#e0d4bd') : C.tail));
  return m.build();
}
function hare() { // metres, crouching stance
  const m = new MeshBuilder(), back = H('#8b7a60'), dark = H('#4f4234'), belly = H('#e2d5bd'), fur = (x, y, z, h) => mix(belly, mix(back, dark, 0.35 * (0.5 + 0.5 * Math.sin(z * 90 + x * 60))), smoothstep(0.2, 0.42, h));
  m.sagittal('body', [[-0.265, 0.17, -0.245, 0.10, 0.03], [-0.225, 0.255, -0.20, 0.065, 0.078], [-0.12, 0.30, -0.10, 0.058, 0.098], [0, 0.28, 0, 0.08, 0.086], [0.10, 0.265, 0.10, 0.09, 0.07], [0.17, 0.27, 0.18, 0.13, 0.052], [0.20, 0.29, 0.22, 0.18, 0.04]].map(row), seq(7), 9, { weights: W0, kind: 11, col: (u, h, x, y, z) => fur(x, y, z, h) });
  m.sagittal('head', [[0.165, 0.305, 0.19, 0.20, 0.035], [0.21, 0.352, 0.23, 0.205, 0.05], [0.27, 0.34, 0.27, 0.21, 0.046], [0.325, 0.288, 0.32, 0.225, 0.029], [0.348, 0.262, 0.342, 0.237, 0.01]].map(row), seq(5), 8, { weights: W0, kind: 12, col: (u, h, x, y, z) => fur(x, y, z, h + 0.1) });
  for (const s of [1, -1]) {
    m.along('eye' + s, [[s * 0.036, 0.288, 0.268], [s * 0.05, 0.289, 0.27]], 5, () => 0.0105, { up: [0, 1, 0], weights: W0(), kind: 12, col: () => H('#120c08') });
    flat(m, [[0.33, 0.012], [0.38, 0.021], [0.43, 0.019], [0.468, 0.004]].map(([y, w]) => [[s * (0.022 + (y - 0.33) * 0.16) - w * 0.62, y, 0.2 - s * w * 0.95], [s * (0.022 + (y - 0.33) * 0.16) + w * 0.62, y, 0.2 + s * w * 0.95]]), 13, (q) => (q[1] > 0.44 ? H('#1c1511') : mix(back, belly, 0.25)));
    m.along('fore' + s, [[s * 0.036, 0.15, 0.125], [s * 0.038, 0.07, 0.15], [s * 0.038, 0.012, 0.165], [s * 0.038, 0.01, 0.2]], 5, (t) => 0.021 - 0.009 * t, { up: [1, 0, 0], weights: W0(), kind: 14, col: (t) => mix(back, belly, t * 0.5) });
    m.along('hind' + s, [[s * 0.062, 0.18, -0.13], [s * 0.076, 0.09, -0.05], [s * 0.072, 0.045, -0.16], [s * 0.07, 0.013, -0.18], [s * 0.07, 0.011, -0.04]], 5, (t) => 0.056 * (1 - t) ** 1.3 + 0.0125, { up: [1, 0, 0], weights: W0(), kind: 15, col: (t) => mix(back, belly, t * 0.45) });
  }
  m.along('tail', [[0, 0.20, -0.25], [0, 0.235, -0.285], [0, 0.262, -0.29]], 5, (t) => 0.02 - 0.01 * t, { up: [1, 0, 0], weights: W0(), kind: 11, col: (t) => (t < 0.6 ? H('#efe8da') : H('#6b5c4a')) });
  return m.build();
}
function lizard() { // a starred agama, 30 cm with the tail
  const m = new MeshBuilder(), base = H('#4b4438'), star = H('#8a7142'), pale = H('#857962');
  const rows = [[-0.185, 0.008, -0.185, 0.003, 0.002], [-0.12, 0.014, -0.12, 0.003, 0.006], [-0.055, 0.022, -0.055, 0.004, 0.012], [-0.03, 0.028, -0.03, 0.004, 0.02], [0.01, 0.031, 0.01, 0.004, 0.026], [0.05, 0.03, 0.05, 0.006, 0.02], [0.066, 0.03, 0.068, 0.01, 0.0135], [0.08, 0.036, 0.082, 0.012, 0.02], [0.1, 0.032, 0.102, 0.014, 0.0155], [0.115, 0.022, 0.115, 0.016, 0.005]].map(row);
  m.sagittal('body', rows, seq(10), 7, { weights: W0, kind: 21, col: (u, h, x, y, z) => (z < -0.05 ? (Math.sin(z * 210) > 0.1 ? base : pale) : h > 0.8 && Math.sin(z * 170) > 0.55 ? star : mix(pale, base, smoothstep(0.1, 0.45, h))) });
  for (const [z, f] of [[0.045, 1], [-0.03, -1]]) for (const s of [1, -1]) m.along(`leg${z}${s}`, [[s * 0.014, 0.018, z], [s * 0.04, 0.024, z + f * 0.004], [s * 0.05, 0.002, z + f * 0.022], [s * 0.058, 0.001, z + f * 0.036]], 3, (t) => 0.0055 - 0.003 * t, { up: [0, 0, 1], weights: W0(), kind: 22, col: () => base });
  return m.build();
}
function insect() { // wing span about 1
  const m = new MeshBuilder(), white = [1, 1, 1], dark = [0.09, 0.07, 0.055];
  for (const s of [1, -1]) { const v = [[0.03, 0.16, 0], [0.42, 0.36, 0], [0.5, 0.12, 0], [0.3, -0.04, 0], [0.36, -0.26, 0], [0.16, -0.34, 0], [0.03, -0.14, 0]], b = m.count; v.forEach(([x, z], i) => { m.vert(s * x, 0, z, i === 1 || i === 2 ? mix(white, dark, 0.6) : white, 0, 0, 31, W0()); m.n[(b + i) * 3 + 1] = 1; }); for (let i = 1; i < 6; i++) if (i !== 3) m.idx.push(b, b + i, b + i + 1); m.idx.push(b, b + 3, b + 4); }
  m.along('b', [[0, -0.01, 0.26], [0, 0.0, 0.05], [0, -0.02, -0.26]], 3, (t) => 0.035 * (1 - t * 0.5), { up: [0, 1, 0], weights: W0(), kind: 30, col: () => dark });
  return m.build();
}

// ---------------------------------------------------------------- shader. aA: position, yaw | aB: pitch, bank, scale, bee | aC: pose numbers | aD: colour
const PARTS = /* glsl */ `
attribute float aKind; attribute vec4 aA, aB, aC; attribute vec3 aD;
vec3 gP, gN;
void rx(inout vec3 p, inout vec3 n, vec3 o, float a){ float c = cos(a), s = sin(a); p -= o; p.yz = vec2(c*p.y - s*p.z, s*p.y + c*p.z); n.yz = vec2(c*n.y - s*n.z, s*n.y + c*n.z); p += o; }
void smallPose(){
  vec3 p = position, n = normal; int k = int(aKind + 0.5);
  if (k == 1) { float s = sign(p.x), r = abs(p.x) - 0.07, a = aC.x*(0.7 + 0.7*r), o = aC.y; n = normalize(vec3(-s*sin(a), cos(a), 0.0)); p = vec3(s*(0.07 + r*cos(a)*mix(0.12, 1.0, o)), 0.45 + r*sin(a)*o - (1.0 - o)*(0.04 + 0.05*r), mix(0.06 - r*0.45 + (p.z - 0.1)*0.55, p.z, o)); p.y += (position.y - 0.45); }   // wings: flap angle, spread
  else if (k == 2) rx(p, n, vec3(0.0, 0.46, 0.17), aC.z);                                                       // bird head
  else if (k == 3) { p.y = mix(0.2, p.y, aC.w); p.z -= (1.0 - aC.w)*0.12; }                                     // bird legs tuck away in flight
  else if (k >= 11 && k <= 15) { float ph = aC.x*6.2832, g = aC.y, sit = aC.z;
    if (k == 13) { rx(p, n, vec3(0.0, 0.33, 0.2), -1.55*aC.w); k = 12; }
    if (k == 12) rx(p, n, vec3(0.0, 0.25, 0.17), max(sit, 0.0)*0.78 + g*0.18*sin(ph + 1.2));
    if (k == 14) rx(p, n, vec3(0.0, 0.15, 0.125), max(sit, 0.0)*0.55 - g*1.05*sin(ph + 2.3));
    if (k == 15) rx(p, n, vec3(0.0, 0.16, -0.12), g*0.95*sin(ph + 0.5));
    else rx(p, n, vec3(0.0, 0.12, -0.15), -max(sit, 0.0)*0.8 - g*0.24*sin(ph));
    p.z *= 1.0 + g*0.16*cos(ph); if (sit < 0.0) p.y *= 1.0 + sit*0.45; }
  else if (k == 21 || k == 22) { float w = aC.x*6.2832, g = aC.y; p.x += sin(p.z*34.0 - w)*g*(0.006 + 0.09*max(0.0, -p.z)); if (k == 22) p.z += g*0.022*sin(w + (p.x*p.z > 0.0 ? 0.0 : 3.1416)); else p.y += max(0.0, p.z)*(0.12 + 0.3*aC.z); }
  else if (k == 31) { float s = sign(p.x), a = mix(sin(aC.x)*1.15, 1.38, aC.y), r = abs(p.x); p.x = s*r*cos(a); p.y += r*sin(a); n = vec3(-s*sin(a)*0.5, 1.0, 0.0); }
  p.xy = mat2(cos(aB.y), sin(aB.y), -sin(aB.y), cos(aB.y)) * p.xy; n.xy = mat2(cos(aB.y), sin(aB.y), -sin(aB.y), cos(aB.y)) * n.xy;
  vec3 z0 = vec3(0.0); rx(p, n, aKind < 10.0 ? vec3(0.0, 0.3, 0.0) : z0, aB.x);
  float c = cos(aA.w), s = sin(aA.w); p *= aB.z; gP = vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z) + aA.xyz; gN = normalize(vec3(c*n.x + s*n.z, n.y, -s*n.x + c*n.z));
}
`;
const PUFF_V = /* glsl */ `attribute vec4 aA, aB; varying vec2 vQ; varying vec4 vC;
void main(){ vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float t = aB.x; vec3 p = aA.xyz + (r*position.x + u*position.y*0.72)*aA.w*(0.45 + 0.75*sqrt(t));
  vQ = position.xy; vC = vec4(aB.yz, smoothstep(0.0, 0.14, t)*(1.0 - t)*(1.0 - t), fract(aB.w)*17.0); vFogWorld = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const PUFF_F = /* glsl */ `varying vec2 vQ; varying vec4 vC;
void main(){ float d = dot(vQ, vQ); if (d > 1.0) discard; float n = vnoise(vQ*2.1 + vC.w)*0.65 + vnoise(vQ*4.7 - vC.w)*0.35, a = smoothstep(1.0, 0.1, d + (n - 0.5)*0.9) * vC.z * vC.y;
  vec3 v = normalize(vFogWorld - cameraPosition), base = mix(vec3(0.80, 0.67, 0.50), vec3(0.86, 0.90, 0.96), vC.x); float s = pow(max(dot(v, uSunDir), 0.0), 5.0);
  vec3 c = base * (uSunColor*(0.42 + 0.7*s)*0.55 + uAmbient*1.35 + uSkyHorizon*0.22) + base*uNight*0.02; gl_FragColor = vec4(gtApplyFog(c, vFogWorld, cameraPosition), a); }`;

const TINT = [[1.0, 0.97, 0.86], [1.0, 0.72, 0.12], [0.86, 0.36, 0.08], [0.32, 0.46, 0.86]], MOTH = [0.78, 0.68, 0.52], BEE = [0.30, 0.21, 0.09], PUFFS = 48;
export class SmallView {
  constructor(ctx, small) {
    this.ctx = ctx; this.small = small; const g = this.group = new THREE.Group(); g.name = 'fauna-small'; ctx.scene.add(g); this.sets = {};
    const patch = (sh) => { attachShared(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${PARTS}`).replace('#include <begin_vertex>', 'vec3 transformed = gP;'); };
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.mat.onBeforeCompile = (sh) => { patch(sh); sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'smallPose(); vec3 objectNormal = gN;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= aD;'); }; this.mat.customProgramCacheKey = () => 'gt-small';
    this.depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); this.depth.onBeforeCompile = (sh) => { patch(sh); sh.vertexShader = sh.vertexShader.replace('vec3 transformed = gP;', 'smallPose(); vec3 transformed = gP;'); }; this.depth.customProgramCacheKey = () => 'gt-small-depth';
    const n = small.n; this.add('songbird', bird(false), n.songbird); this.add('partridge', bird(true), n.partridge + 4, true); this.add('hare', hare(), n.hare + 4, true); this.prey = []; /* caught in snares */ this.add('lizard', lizard(), n.lizard); this.add('insect', insect(), n.insect);
    // dust and breath of distant animals
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.pA = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4); this.pB = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4); for (const a of [this.pA, this.pB]) a.setUsage(THREE.DynamicDrawUsage); q.setAttribute('aA', this.pA); q.setAttribute('aB', this.pB); q.instanceCount = 0;
    this.puff = new THREE.Mesh(q, shaderMaterial({ vertexShader: PUFF_V, fragmentShader: PUFF_F, transparent: true, depthWrite: false })); this.puff.frustumCulled = false; this.puff.visible = false; this.puff.renderOrder = 6; this.puff.name = 'fauna-sense'; g.add(this.puff);
    this.puffs = Array.from({ length: PUFFS }, () => ({ t: 1, life: 1, x: 0, y: 0, z: 0, s: 1, cold: 0, a: 0, id: 0, up: 0 })); this.next = 0; this.sense = false; this.beat = 0; this.pi = 0;
  }
  add(name, M, max, shadow = false) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(M.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M.normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(M.color, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(M.kind, 1)); g.setIndex(new THREE.BufferAttribute(M.index, 1)); g.instanceCount = 0;
    const at = {}; for (const [k, w] of [['aA', 4], ['aB', 4], ['aC', 4], ['aD', 3]]) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * w).fill(1), w); at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); }
    const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.customDepthMaterial = this.depth; m.visible = false; m.name = 'fauna-small-' + name; this.group.add(m); this.sets[name] = { m, g, at, n: 0, tris: M.tris };
  }
  put(S, x, y, z, yaw, pitch, bank, scale, w, a, b, c, d, r, g, bl) { const i = S.n++, A = S.at.aA.array, B = S.at.aB.array, C = S.at.aC.array, D = S.at.aD.array, k = i * 4; A[k] = x; A[k + 1] = y; A[k + 2] = z; A[k + 3] = yaw; B[k] = pitch; B[k + 1] = bank; B[k + 2] = scale; B[k + 3] = w; C[k] = a; C[k + 1] = b; C[k + 2] = c; C[k + 3] = d; D[i * 3] = r; D[i * 3 + 1] = g; D[i * 3 + 2] = bl; }
  draw(dt, animals) {
    const L = this.small, S = this.sets, cam = this.ctx.camera.position; for (const k in S) S[k].n = 0;
    for (const F of L.flocks) { if (F.mode === 'away') continue; const s = S[F.kind], far = F.kind === 'songbird' ? 80 : 120; for (const b of F.birds) { if (Math.hypot(b.x - cam.x, b.z - cam.z) > far) continue; const u = Math.sin(b.flap * TAU), t = 0.82 + b.seed * 0.34; this.put(s, b.x, b.y + b.air + (b.lift || 0), b.z, b.yaw, b.pitch, b.bank, F.S.scale * (0.92 + b.seed * 0.16), 0, b.flapA > 0.05 ? u * b.flapA + 0.1 : F.kind === 'partridge' ? -0.18 : 0.02, b.fly * (F.kind === 'songbird' && b.air > 1 ? 0.35 + 0.65 * b.flapA : 1), b.head * 0.9, 1 - b.fly, t, t, t); } }
    for (const h of L.hares) if (h.on && Math.hypot(h.x - cam.x, h.z - cam.z) < 130) this.put(S.hare, h.x, h.y + h.air, h.z, h.yaw, h.pitch, -h.turn * 0.05 * h.gallop, 1, 0, h.phase, h.gallop, h.sit, h.ear, 0.92 + h.seed * 0.16, 0.92 + h.seed * 0.16, 0.92 + h.seed * 0.16);
    for (const q of this.prey) { if (Math.hypot(q.x - cam.x, q.z - cam.z) > 90) continue; if (q.kind === 'hare') this.put(S.hare, q.x, q.y + 0.075, q.z, q.yaw, 0, q.side * 1.5, 1, 0, 0.62, 0.5, -0.05, 0.9, 1, 1, 1); else this.put(S.partridge, q.x, q.y + 0.055, q.z, q.yaw, 0, q.side * 1.35, FLOCK_SCALE, 0, -0.2, 0.12, 0.75, 0.6, 1, 1, 1); }
    for (const l of L.lizards) if (l.on && l.shown > 0.02) this.put(S.lizard, l.x, l.y + 0.002, l.z, l.yaw, l.pitch, 0, (0.95 + l.seed * 0.3) * l.shown, 0, l.phase, l.run, l.bob, 0, 0.85 + l.seed * 0.3, 0.85 + l.seed * 0.3, 0.85 + l.seed * 0.3);
    for (const q of L.insects) { if (!q.on || q.show < 0.02) continue; const c = q.kind === 'moth' ? MOTH : q.kind === 'bee' ? BEE : TINT[q.i % 4]; this.put(S.insect, q.x, q.y, q.z, q.yaw, q.sit > 0 ? 0 : -0.25, 0, q.size * q.show, 0, q.flap, q.fold, 0, 0, c[0], c[1], c[2]); }
    for (const k in S) { const s = S[k]; s.g.instanceCount = s.n; s.m.visible = s.n > 0; if (s.n) for (const a in s.at) s.at[a].needsUpdate = true; }
    this._puffs(dt, animals, cam);
  }
  /** a clear mind: animals within 90 m betray themselves by a little kicked-up dust, in the cold by their breath */
  _puffs(dt, animals, cam) {
    const e = this.ctx.env, P = this.ctx.playerPos, cold = e.temp < 7 ? 1 : 0, wet = Math.max(e.wet || 0, e.snow || 0);
    if (this.sense) { this.beat -= dt; if (this.beat <= 0) { this.beat = 0.11; for (let k = 0; k < 6; k++) { this.pi = (this.pi + 1) % animals.length; const a = animals[this.pi]; if (a.dead || a.off || a.gone || a.air > 0.5) continue; const d = Math.hypot(a.x - P.x, a.z - P.z); if (d > 90 || d < 14) continue; const q = this.puffs[this.next]; this.next = (this.next + 1) % PUFFS; const breath = cold || wet > 0.5 ? 1 : 0, h = a.S.up, f = breath ? h[0] * a.p.size : 0, big = Math.min(1.6, 0.7 + a.S.r); q.t = 0; q.life = 2.2 + a.p.seed * 1.2; q.x = a.x + Math.sin(a.yaw) * f; q.z = a.z + Math.cos(a.yaw) * f; q.y = a.y + (breath ? h[1] * a.p.size : 0.55); q.s = (breath ? 0.8 : 1.45) * big * (a.v > 2 ? 1.35 : 1); q.cold = breath; q.a = (0.38 + 0.2 * Math.min(1, a.v / 4)) * Math.min(1, (d - 14) / 16); q.up = breath ? 0.28 : 0.42; q.id = this.pi * 0.37 + this.next * 0.71; break; } } }
    let n = 0; const A = this.pA.array, B = this.pB.array; for (const q of this.puffs) { if (q.t >= 1) continue; q.t += dt / q.life; if (q.t >= 1) continue; q.x += e.wind.x * 0.22 * dt; q.z += e.wind.y * 0.22 * dt; q.y += q.up * (1 - q.t) * dt; const k = n * 4; A[k] = q.x; A[k + 1] = q.y; A[k + 2] = q.z; A[k + 3] = q.s; B[k] = q.t; B[k + 1] = q.cold; B[k + 2] = q.a; B[k + 3] = q.id; n++; }
    this.puff.geometry.instanceCount = n; this.puff.visible = n > 0; if (n) this.pA.needsUpdate = this.pB.needsUpdate = true;
  }
}
/** boulders a lizard can use: read from the rock batch of the props module when it is in the scene. -> {list, surface(x, z)} */
export function rockSites(scene, heightAt) {
  const mesh = scene.getObjectByName('rocks'), list = []; if (!mesh?.isBatchedMesh) return { list, surface: heightAt };
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), hits = [];
  for (let i = 0; i < mesh.instanceCount; i++) { mesh.getMatrixAt(i, m); m.decompose(p, q, s); const r = Math.min(s.x, s.z); if (r > 0.32 && r < 1.6 && s.y > 0.25) list.push({ x: p.x, z: p.z, r }); }
  return { list, surface(x, z) { const g = heightAt(x, z); ray.set(p.set(x, g + 4, z), down); ray.far = 4.2; hits.length = 0; mesh.raycast(ray, hits); let y = g; for (const h of hits) if (h.point.y > y) y = h.point.y; return y; } };
}
