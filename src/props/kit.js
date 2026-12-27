// Geometry kit + one shared "prop" material for hand items, settlement dressing, rocks and fire beds.
// Everything is merged into geometry with the same attributes, so a whole work place is a single draw call:
//   color rgb (linear, 8 bit) | aLp xyz = material-space coordinates in metres, w = surface kind (M.*) | aX x = wind sway, y = snow catch
// Own work (procedural surfaces). The derivative bump follows the usual "perturbNormalArb" form used by three.js itself.
import * as THREE from 'three';
import { attachShared } from '../core/shared.js';
import { SHARED_UNIFORMS_GLSL } from '../shaders/common.glsl.js';
import { mulberry32, clamp, lerp, smoothstep } from '../core/rng.js';

export const M = { PLAIN: 0, WOOD: 1, LIME: 2, BASALT: 3, FLINT: 4, HIDE: 5, FUR: 6, WEAVE: 7, REED: 8, BONE: 9, CHAR: 10, OCHRE: 11, MEAT: 12, CORD: 13, LEAF: 14, RINGS: 15 };
const hexCache = new Map(), tmpC = new THREE.Color();
/** '#rrggbb' -> linear [r,g,b] */
export function hx(h) { let c = hexCache.get(h); if (!c) { tmpC.set(h); hexCache.set(h, c = [tmpC.r, tmpC.g, tmpC.b]); } return c; }
export const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const mulc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const COL = Object.fromEntries(Object.entries({
  wood: '#94704a', woodDark: '#664a30', woodPale: '#b48d5e', bark: '#6d553f', heart: '#c39a68', straw: '#bfa36c', strawPale: '#d3be8e', reed: '#a48f68', reedGreen: '#93865f', fibre: '#b59a66',
  lime: '#bfb197', limePale: '#d2c6ae', limeDark: '#9d917c', basalt: '#46423f', basaltPale: '#6a645e', flint: '#3b332e', flintPale: '#80705c', cortex:'#cabda2', obsidian: '#0f0d10',
  hide: '#a97f55', hidePale: '#c9a578', hideDark: '#6f4e33', raw: '#b98a72', fur: '#7a5a3c', furDark: '#4c3726', furPale: '#a8875c', sinew: '#d9c59c', bone: '#d9caa8', bonePale: '#e8dcc0', horn: '#5a4a3a', hornPale: '#92795a',
  ochre: '#8a432c', ochreDark: '#5f2415', ochreYellow: '#b07a34', meat: '#7d2a20', meatDark: '#4a1a14', fat: '#d3be8f', char: '#17130f', ash: '#8f8a83', leaf: '#6b7a3c', leafDark: '#465428', berry: '#8f1f18', grain: '#b8935a', flour: '#d8c9a4',
}).map(([k, v]) => [k, hx(v)]));

// ---------- small 3D value noise for shaping ----------
const h3 = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s + 1, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
export function noise3(x, y, z, s = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), L = lerp;
  return L(L(L(h3(X, Y, Z, s), h3(X + 1, Y, Z, s), u), L(h3(X, Y + 1, Z, s), h3(X + 1, Y + 1, Z, s), u), v), L(L(h3(X, Y, Z + 1, s), h3(X + 1, Y, Z + 1, s), u), L(h3(X, Y + 1, Z + 1, s), h3(X + 1, Y + 1, Z + 1, s), u), v), w);
}
export const fbm3 = (x, y, z, s = 0, o = 3) => { let r = 0, a = 0.55; for (let i = 0; i < o; i++) { r += a * noise3(x, y, z, s + i * 7); x *= 2.07; y *= 2.07; z *= 2.07; a *= 0.48; } return r; };
const ico = new Map();
function icosphere(d) { // welded icosphere with 20*(d+1)^2 triangles
  if (ico.has(d)) return ico.get(d); const g = new THREE.IcosahedronGeometry(1, d).getAttribute('position'), map = new Map(), P = [], I = [];
  for (let i = 0; i < g.count; i++) { const x = g.getX(i), y = g.getY(i), z = g.getZ(i), k = `${Math.round(x * 4096)},${Math.round(y * 4096)},${Math.round(z * 4096)}`; let q = map.get(k); if (q === undefined) { map.set(k, q = P.length / 3); P.push(x, y, z); } I.push(q); }
  const r = { P, I }; ico.set(d, r); return r;
}

/** split vertices where faces meet at more than `deg` degrees: crisp fracture edges, smooth faces */
function creased(P, I, LP, deg) {
  const nf = I.length / 3, F = new Float32Array(nf * 4), adj = Array.from({ length: P.length / 3 }, () => []), c = Math.cos(deg * Math.PI / 180), oP = [], oL = [], oI = [], from = [], N = [], map = new Map();
  for (let f = 0; f < nf; f++) { const a = I[f * 3] * 3, b = I[f * 3 + 1] * 3, d = I[f * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1e-12; F.set([x / l, y / l, z / l, l], f * 4); for (let j = 0; j < 3; j++) adj[I[f * 3 + j]].push(f); }
  for (let f = 0; f < nf; f++) for (let j = 0; j < 3; j++) { const v = I[f * 3 + j]; let x = 0, y = 0, z = 0; for (const g of adj[v]) if (F[f * 4] * F[g * 4] + F[f * 4 + 1] * F[g * 4 + 1] + F[f * 4 + 2] * F[g * 4 + 2] > c) { const w = F[g * 4 + 3]; x += F[g * 4] * w; y += F[g * 4 + 1] * w; z += F[g * 4 + 2] * w; }
    const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const key = v + ',' + Math.round(x * 60) + ',' + Math.round(y * 60) + ',' + Math.round(z * 60); let q = map.get(key); if (q === undefined) { map.set(key, q = from.length); from.push(v); oP.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); oL.push(LP[v * 3], LP[v * 3 + 1], LP[v * 3 + 2]); N.push(x, y, z); } oI.push(q); }
  return { P: oP, LP: oL, I: oI, N, from };
}
const v3 = new THREE.Vector3(), mTmp = new THREE.Matrix4(), qTmp = new THREE.Quaternion(), eTmp = new THREE.Euler(), sTmp = new THREE.Vector3(), pTmp = new THREE.Vector3();
export function xform({ p = [0, 0, 0], r = [0, 0, 0], s = 1, order = 'YXZ' } = {}) { return new THREE.Matrix4().compose(pTmp.fromArray(p), qTmp.setFromEuler(eTmp.set(r[0], r[1], r[2], order)), typeof s === 'number' ? sTmp.set(s, s, s) : sTmp.fromArray(s)); }

export class Kit {
  constructor(seed = 1) { this.P = []; this.N = []; this.C = []; this.L = []; this.X = []; this.I = []; this.m = new THREE.Matrix4(); this.st = []; this.rng = mulberry32(seed); this.sway = 0; this.snow = 1; this.lite = false; this.tint = null; this.ground = null; }
  get tris() { return this.I.length / 3; }
  J(a = 1) { return (this.rng() - 0.5) * 2 * a; }
  /** run fn inside a local transform {p, r (YXZ euler), s} */
  at(t, fn) { this.st.push(this.m); this.m = new THREE.Matrix4().multiplyMatrices(this.m, t.isMatrix4 ? t : xform(t)); fn(this); this.m = this.st.pop(); return this; }
  /** raw triangles. P/LP flat xyz arrays, I indices, o: {mat, col: rgb | fn(x,y,z,i,ny)->rgb, flat, sway: n | fn(i), snow, seam: [[a,b]..]} */
  emit(P, I, LP, o = {}) {
    if (o.flat) { const p = [], l = [], i2 = [], from = []; for (const i of I) { from.push(i); i2.push(p.length / 3); p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); l.push(LP[i * 3], LP[i * 3 + 1], LP[i * 3 + 2]); } P = p; LP = l; I = i2; o = { ...o, from, seam: null }; }
    if (o.crease) { const r = creased(P, I, LP, o.crease); P = r.P; LP = r.LP; I = r.I; o = { ...o, seam: null, from: r.from, N: r.N }; }
    const n = P.length / 3, base = this.P.length / 3, W = new Float32Array(n * 3), N = new Float32Array(n * 3), e = this.m.elements, flip = this.m.determinant() < 0;
    for (let i = 0; i < n * 3; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; W[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; W[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; W[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + (flip ? 2 : 1)] * 3, c = I[i + (flip ? 1 : 2)] * 3, ux = W[b] - W[a], uy = W[b + 1] - W[a + 1], uz = W[b + 2] - W[a + 2], vx = W[c] - W[a], vy = W[c + 1] - W[a + 1], vz = W[c + 2] - W[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; } this.I.push(base + a / 3, base + b / 3, base + c / 3); }
    if (o.N) { const nm = new THREE.Matrix3().getNormalMatrix(this.m).elements, q = o.N; for (let i = 0; i < n * 3; i += 3) { N[i] = nm[0] * q[i] + nm[3] * q[i + 1] + nm[6] * q[i + 2]; N[i + 1] = nm[1] * q[i] + nm[4] * q[i + 1] + nm[7] * q[i + 2]; N[i + 2] = nm[2] * q[i] + nm[5] * q[i + 1] + nm[8] * q[i + 2]; } }
    if (o.seam) for (const [a, b] of o.seam) for (let k = 0; k < 3; k++) N[a * 3 + k] = N[b * 3 + k] = N[a * 3 + k] + N[b * 3 + k];
    const cf = typeof o.col === 'function' ? o.col : null, c0 = o.col || COL.wood, mat = o.mat ?? 0, sn = o.snow ?? this.snow;
    for (let i = 0; i < n; i++) { const k = i * 3, l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1; const ny = N[k + 1] / l; this.P.push(W[k], W[k + 1], W[k + 2]); this.N.push(N[k] / l, ny, N[k + 2] / l);
      let c = cf ? cf(P[k], P[k + 1], P[k + 2], o.from ? o.from[i] : i, ny) : c0; if (this.tint) c = [c[0] * this.tint[0], c[1] * this.tint[1], c[2] * this.tint[2]];
      if (this.ground) { const g = this.ground(W[k], W[k + 2]), h = W[k + 1] - g, ao = lerp(0.52, 1, smoothstep(-0.02, 0.16, h)); c = [c[0] * ao, c[1] * ao, c[2] * ao]; }
      this.C.push(c[0], c[1], c[2]); this.L.push(LP[k], LP[k + 1], LP[k + 2], mat); this.X.push(typeof o.sway === 'function' ? o.sway(P[k], P[k + 1], P[k + 2]) : o.sway ?? this.sway, sn); }
    return this;
  }
  /** parametric grid, f(u,v,out) -> out = [x,y,z, lx,ly,lz]; wrap closes u */
  grid(nu, nv, f, o = {}) {
    const P = [], LP = [], I = [], out = [0, 0, 0, 0, 0, 0], w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { out[5] = 0; f(i / nu, j / nv, out); P.push(out[0], out[1], out[2]); LP.push(out[3], out[4], out[5]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; if (o.flip) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); }
    return this.emit(P, I, LP, { ...o, seam: o.wrap ? Array.from({ length: nv + 1 }, (_, j) => [j * w, j * w + nu]) : null });
  }
  /** tube along control points (Catmull-Rom). r: number | fn(t); flat: [a,b] cross-section scale; o.n rings; caps */
  tube(pts, r, o = {}) {
    const seg = this.lite ? Math.max(3, Math.round((o.seg ?? 7) * 0.8)) : o.seg ?? 7, rf = typeof r === 'function' ? r : () => r, V = pts.map((p) => new THREE.Vector3(...p)), curve = V.length > 2 ? new THREE.CatmullRomCurve3(V, false, 'centripetal') : new THREE.LineCurve3(V[0], V[1]), n0 = o.n ?? (V.length > 2 ? (V.length - 1) * 3 : 1), n = this.lite && n0 > 2 ? Math.max(2, Math.round(n0 * 0.6)) : n0;
    const C = [], T = [], N = [], B = []; for (let i = 0; i <= n; i++) { C.push(curve.getPoint(i / n)); T.push(curve.getTangent(i / n).normalize()); }
    let nrm = o.up ? new THREE.Vector3(...o.up) : Math.abs(T[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); let len = 0; const S = [0];
    for (let i = 0; i <= n; i++) { nrm = nrm.clone().addScaledVector(T[i], -nrm.dot(T[i])).normalize(); N.push(nrm); B.push(new THREE.Vector3().crossVectors(T[i], nrm)); if (i) S.push(len += C[i].distanceTo(C[i - 1])); }
    const f = o.flat || [1, 1], ls = o.ls ?? this.rng() * 50, r0 = rf(0.5), wob = o.wob || 0, sd = (this.rng() * 1e4) | 0, circ = 2 * Math.PI * r0;
    this.grid(seg, n, (u, v, q) => { const i = Math.round(v * n), a = u * Math.PI * 2; let rr = rf(v); if (wob) rr *= 1 + wob * noise3(Math.cos(a) * 1.3, S[i] / r0 * 0.35, Math.sin(a) * 1.3, sd); const c = Math.cos(a) * rr * f[0], s = Math.sin(a) * rr * f[1], p = C[i]; q[0] = p.x + N[i].x * c + B[i].x * s; q[1] = p.y + N[i].y * c + B[i].y * s; q[2] = p.z + N[i].z * c + B[i].z * s; q[3] = u * circ; q[4] = S[i] + ls; }, { ...o, wrap: true, flip: true });
    if (o.caps !== false) for (const e of [0, n]) { const rr = rf(e / n); if (rr < 1e-4) continue; const P = [C[e].x, C[e].y, C[e].z], LP = [0, 0, 0], I = []; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, k = rr * (wob ? 1 + wob * noise3(Math.cos(a) * 1.3, S[e] / r0 * 0.35, Math.sin(a) * 1.3, sd) : 1), c = Math.cos(a) * k * f[0], s = Math.sin(a) * k * f[1]; P.push(C[e].x + N[e].x * c + B[e].x * s, C[e].y + N[e].y * c + B[e].y * s, C[e].z + N[e].z * c + B[e].z * s); LP.push(c, s, ls); const x = 1 + i, y = 1 + (i + 1) % seg; if (e) I.push(0, x, y); else I.push(0, y, x); }
      this.emit(P, I, LP, { ...o, col: o.capCol || o.col, mat: o.mat === M.WOOD ? M.RINGS : o.mat }); }
    return this;
  }
  /** surface of revolution, profile [[r,y]...]; wob(angle, y) -> radius factor */
  lathe(prof, o = {}) {
    const seg = o.seg ?? 16, S = [0]; let mx = 0; prof.forEach((p, i) => { if (i) S.push(S[i - 1] + Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1])); mx = Math.max(mx, p[0]); }); const nv = prof.length - 1, e = o.squash || [1, 1], ls = o.ls ?? this.rng() * 9;
    return this.grid(seg, nv, (u, v, q) => { const j = Math.round(v * nv), a = u * Math.PI * 2, r = prof[j][0] * (o.wob ? o.wob(a, prof[j][1]) : 1); q[0] = Math.cos(a) * r * e[0]; q[1] = prof[j][1] + (o.dy ? o.dy(a, prof[j][0]) : 0); q[2] = Math.sin(a) * r * e[1]; q[3] = u * Math.PI * 2 * mx; q[4] = S[j] + ls; if (o.lp3) { q[3] = q[0] + ls; q[4] = q[1]; q[5] = q[2]; } }, { ...o, wrap: true });
  }
  /** stone: displaced icosphere. r [x,y,z] half sizes; cuts = number of flat fracture planes; strata = ledge strength */
  rock(o) {
    const { P: S, I } = icosphere(this.lite ? Math.round((o.detail ?? 5) * 0.62) : o.detail ?? 5), r = o.r, rough = o.rough ?? 0.22, fr = o.freq ?? 1.4, sd = o.seed ?? ((this.rng() * 1e5) | 0), R = mulberry32(sd), P = new Array(S.length), LP = new Array(S.length), cuts = [];
    for (let i = 0; i < (o.cuts ?? 0); i++) { const a = R() * 6.283, y = o.cutUp ? 0.25 + R() * 0.75 : R() * 1.7 - 0.85, k = Math.sqrt(Math.max(0, 1 - y * y)); cuts.push([Math.cos(a) * k, y, Math.sin(a) * k, (o.cutD ?? 0.62) + R() * 0.24]); }
    const off = o.lp ?? R() * 40;
    for (let i = 0; i < S.length; i += 3) { let x = S[i], y = S[i + 1], z = S[i + 2]; const n = 1 + rough * fbm3(x * fr + sd % 97, y * fr, z * fr, sd % 1013); x *= n; y *= n; z *= n;
      for (const c of cuts) { const d = x * c[0] + y * c[1] + z * c[2] - c[3]; if (d > 0) { x -= c[0] * d * 0.94; y -= c[1] * d * 0.94; z -= c[2] * d * 0.94; } }
      if (o.strata) { const h = y * 3.2 + 0.35 * noise3(x * 1.6, 0, z * 1.6, 5), f = h - Math.floor(h), k = 1 - o.strata * smoothstep(0.55, 1, f) * 0.5; x *= k; z *= k; }
      if (o.flatBase !== undefined && y < -o.flatBase) y = -o.flatBase + (y + o.flatBase) * 0.12;
      P[i] = x * r[0]; P[i + 1] = y * r[1]; P[i + 2] = z * r[2]; LP[i] = P[i] + off; LP[i + 1] = P[i + 1] + off * 0.37; LP[i + 2] = P[i + 2]; }
    return this.emit(P, I, LP, { crease: o.flat ? 0 : o.crease ?? (cuts.length ? 27 : 0), ...o });
  }
  /** soft lump (food, bags, fur bundles) */
  blob(r, o = {}) { return this.rock({ rough: 0.12, cuts: 0, detail: 3, ...o, r }); }
  /** two-sided sheet, f(u,v,out xyz) in local space, size w x h metres for the surface pattern */
  sheet(w, h, nu, nv, f, o = {}) {
    const th = o.th ?? 0.003, q = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], ls = this.rng() * 20, e = 1e-3; const nrm = (u, v) => { const u1 = Math.min(1, u + e), u0 = Math.max(0, u - e), v1 = Math.min(1, v + e), v0 = Math.max(0, v - e); f(u1, v, a); f(u0, v, b); const ax = a[0] - b[0], ay = a[1] - b[1], az = a[2] - b[2]; f(u, v1, a); f(u, v0, b); const bx = a[0] - b[0], by = a[1] - b[1], bz = a[2] - b[2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
    for (const s of [1, -1]) this.grid(nu, nv, (u, v, out) => { f(u, v, q); const n = nrm(u, v); out[0] = q[0] + n[0] * th * 0.5 * s; out[1] = q[1] + n[1] * th * 0.5 * s; out[2] = q[2] + n[2] * th * 0.5 * s; out[3] = u * w + ls; out[4] = v * h + ls; }, { ...o, col: s > 0 ? o.col : o.back || o.col, mat: s > 0 ? o.mat : o.backMat ?? o.mat, flip: s > 0 });
    return this;
  }
  /** skin folded in n layers, lying on y=0: w across (x), d fold depth (z), gap between layers */
  folded(w, d, n, gap, o = {}) {
    const ln = [], sd = this.rng() * 90, L = n * d + (n - 1) * gap * 1.57, per = 8; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; for (let j = 0; j <= per; j++) ln.push([lerp(-s, s, j / per) * -d / 2 * (1 - 0.03 * i), gap * (i + 0.5)]); if (i < n - 1) for (let j = 1; j < 4; j++) { const a = j / 4 * Math.PI; ln.push([-s * -(-d / 2 * (1 - 0.03 * i) - Math.sin(a) * gap * 0.62) , gap * (i + 0.5) + gap * (1 - Math.cos(a)) / 2]); } }
    const nv = ln.length - 1; return this.sheet(w, L, 10, nv, (u, v, q) => { const f = v * nv, i = Math.min(nv - 1, Math.floor(f)), t = f - i, a = ln[i], b = ln[i + 1], x = u - 0.5, sag = 1 - 0.55 * Math.pow(Math.abs(x) * 2, 4); q[0] = x * w * (1 + 0.10 * noise3(v * 9, 1, x * 3, sd | 0)); q[2] = lerp(a[0], b[0], t) + 0.03 * d * noise3(x * 4, v * 7, 2, sd | 0); q[1] = lerp(a[1], b[1], t) * (0.86 + 0.14 * sag) + gap * 0.32 * noise3(x * 5 + 9, v * 6, 4, sd | 0); }, { th: gap * 0.62, ...o });
  }
  /** knapped flint piece along +Y from y=0: l length, w half width fn(t) (0..1), th half thickness */
  knapped(l, w, th, o = {}) {
    const R = mulberry32(o.seed ?? 5), rows = o.rows ?? 11, cols = o.cols ?? 6, P = [], LP = [], I = [], W = cols + 1;
    for (const s of [1, -1]) { const base = P.length / 3; for (let j = 0; j <= rows; j++) { const t = j / rows, ww = w(t) * (1 + (R() - 0.5) * 0.09); for (let i = 0; i <= cols; i++) { const u = i / cols * 2 - 1, edge = Math.abs(u) > 0.99 || j === 0 || j === rows, k = edge ? 0 : Math.sqrt(1 - u * u) * (0.8 + R() * 0.42), jx = edge ? (R() - 0.5) * 0.1 : (R() - 0.5) * 0.26 / cols * 2; const tt = clamp(t + (j > 0 && j < rows ? (R() - 0.5) * 0.7 / rows : 0)); P.push((u + (edge ? 0 : jx)) * ww + (o.bend || 0) * 0, tt * l, s * th * k * clamp(w(t) / (o.wmax || w(0.35)), 0.12, 1) + (o.curve || 0) * Math.sin(t * Math.PI)); LP.push(P[P.length - 3] + 3, P[P.length - 2], P[P.length - 1]); } }
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = base + j * W + i, b = a + 1, c = a + W, d = c + 1, dg = (i + j) % 2; const T = dg ? [a, b, c, b, d, c] : [a, b, d, a, d, c]; if (s < 0) for (let k = 0; k < 6; k += 3) [T[k], T[k + 1]] = [T[k + 1], T[k]]; I.push(...T); } }
    const c0 = o.col || COL.flint, c1 = o.pale || COL.flintPale; const tone = {}; // one tone per vertex column row -> facets get different greys
    return this.emit(P, I, LP, { mat: M.FLINT, flat: true, col: (x, y, z, i) => { const k = tone[i] ??= R(); return mixc(c0, c1, k * 0.55 + (Math.abs(x) > w(clamp(y / l)) * 0.86 ? 0.45 : 0)); }, ...o });
  }
  /** sleeve of wound cord / sinew around a straight piece of the Y axis */
  wind(y0, y1, r0, r1, o = {}) { const n = o.n ?? 3, f = o.flatten || [1, 1]; return this.grid(o.seg ?? 9, n, (u, v, q) => { const a = u * Math.PI * 2, b = v > 0.001 && v < 0.999 ? 1 : 0.9, r = lerp(r0, r1, v) * b; q[0] = Math.cos(a) * r * f[0] + (o.x || 0); q[1] = lerp(y0, y1, v); q[2] = Math.sin(a) * r * f[1] + (o.z || 0); q[3] = lerp(y0, y1, v) * 1.0 + u * 0.004; q[4] = u * 2 * Math.PI * r; q[5] = 1; }, { mat: M.CORD, col: COL.sinew, ...o, wrap: true }); }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.P.length / 3, C = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) C[i * 4 + k] = Math.round(Math.sqrt(clamp(this.C[i * 3 + k])) * 255); C[i * 4 + 3] = 255; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true));
    g.setAttribute('aLp', new THREE.BufferAttribute(new Float32Array(this.L), 4)); g.setAttribute('aX', new THREE.BufferAttribute(new Float32Array(this.X), 2));
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.I), 1) : new THREE.BufferAttribute(new Uint16Array(this.I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

/** log, axis +X, bark outside, rings at the cut ends */
export function log(k, l, r, col = COL.bark, n = 5) { k.tube([[-l / 2, 0, 0], [0, k.J(r * 0.35), k.J(r * 0.35)], [l / 2, 0, 0]], (t) => r * (1 - 0.12 * t), { seg: n > 3 ? 8 : 6, n, mat: M.WOOD, col: mulc(col, 0.8 + 0.5 * k.rng()), capCol: COL.heart, wob: 0.16 }); }

// ---------- the surface shader ----------
const PROP_FRAG = /* glsl */ `
varying vec4 vLp; varying vec2 vX; varying vec3 vPc;
#ifdef GT_EMBER
varying vec3 vEm; // x lit 0..1, y ember heat 0..1, z open to the sky 0..1 (aX.x = glow mask in this variant)
#endif
vec3 gtBump(vec3 N, float h, float fd){ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, N), b = cross(N, sx); float det = dot(sx, a) * fd; vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(det) * N - g); }
// kind-dependent micro surface: tints c, sets roughness ro, returns height in metres
float gtSurface(float k, vec3 q, float px, inout vec3 c, inout float ro){
  float h = 0.0; vec3 dl;
  #define FADE(f) (1.0 - smoothstep(0.22, 0.75, px * (f)))
  float lum = dot(c, vec3(0.33));
  if (k < 0.5) { float n = vnoise3(q * 60.0); c *= 0.86 + 0.28 * n; ro = 0.62; h = n * 0.0016 * FADE(60.0); }
  else if (k < 1.5) { float f = FADE(220.0), a = vnoise(vec2(q.x * 70.0, q.y * 4.0 + q.z)), b = vnoise(vec2(q.x * 260.0, q.y * 11.0)), kn = smoothstep(0.78, 0.9, vnoise(vec2(q.x * 26.0, q.y * 5.0 + 9.0)));
    c *= mix(0.62, 1.2, a) * mix(1.0, 0.72 + 0.5 * b, f); c = mix(c, c * vec3(0.42, 0.36, 0.32), kn * 0.7); ro = 0.8; h = (a * 0.0022 + b * 0.0009 * f) * FADE(70.0); }
  else if (k < 2.5) { float a = fbm3(q * 2.6), b = vnoise3(q * 34.0), d = vnoise3(q * 130.0), f = FADE(34.0), cr = smoothstep(0.013, 0.0, abs(vnoise3(q * vec3(3.4, 5.0, 3.4) + 11.0 + b * 0.06) - 0.5)) * smoothstep(0.45, 0.7, vnoise3(q * 2.1 + 3.0)) * FADE(12.0), li = smoothstep(0.58, 0.72, vnoise3(q * 1.7 + 31.0)) * smoothstep(0.35, 0.6, b * 0.6 + a * 0.5);
    c *= mix(0.72, 1.22, a); c *= 1.0 - 0.22 * f * smoothstep(0.55, 0.9, b); c *= mix(1.0, 0.86 + 0.24 * d, FADE(130.0)); c *= 1.0 - 0.34 * cr; c = mix(c, c * vec3(0.62, 0.6, 0.55), li * 0.55); c = mix(c, c * vec3(1.1, 0.92, 0.68), smoothstep(0.55, 0.75, vnoise3(q * 1.1 + 5.0)) * 0.6);
    ro = 0.94; h = a * 0.022 + (b * 0.006 + d * 0.0012 * FADE(130.0)) * f - cr * 0.004; }
  else if (k < 3.5) { float a = fbm3(q * 3.2), b = vnoise3(q * 190.0), f = FADE(190.0), pit = smoothstep(0.70, 0.86, b) * f; c *= mix(0.62, 1.4, a) * (1.0 - 0.62 * pit); c = mix(c, vec3(0.17, 0.165, 0.14), smoothstep(0.52, 0.8, vnoise3(q * 2.3 + 3.0) * 0.6 + a * 0.5) * smoothstep(0.3, 0.7, vnoise3(q * 21.0)) * 0.3); ro = 0.8; h = a * 0.016 - pit * 0.0016 + vnoise3(q * 30.0) * 0.006 * FADE(30.0); }
  else if (k < 4.5) { float cx = smoothstep(0.24, 0.46, lum), a = vnoise3(q * 21.0), b = vnoise3(q * 95.0); vec3 gl = c * mix(0.6, 1.5, a) + vec3(0.012, 0.009, 0.006) * smoothstep(0.6, 0.8, b); c = mix(gl, c * (0.78 + 0.4 * b), cx); ro = mix(0.27 + 0.12 * a, 0.93, cx); h = sin(length(q.xy * vec2(1.0, 0.7)) * 700.0) * 0.00012 * (1.0 - cx) * FADE(120.0) + cx * b * 0.003 * FADE(95.0); }
  else if (k < 5.5) { float a = vnoise(q.xy * 9.0), b = vnoise(q.xy * 140.0), w = vnoise(q.xy * vec2(26.0, 34.0)); c *= mix(0.72, 1.18, a) * mix(0.88, 1.08, w); ro = 0.72; h = (w * 0.0035 + b * 0.0006 * FADE(140.0)) * FADE(30.0); }
  else if (k < 6.5) { float a = vnoise(q.xy * 8.0), wv = vnoise(q.xy * 23.0) * 3.0; vec2 d2 = vec2(q.x * 150.0 + wv * 2.2, q.y * 38.0 + wv); float t = vnoise(d2), s = vnoise(vec2(q.x * 560.0 + wv * 6.0, q.y * 75.0 + wv * 3.0)), lk = fract(q.y * 26.0 + 0.9 * vnoise(q.xy * vec2(60.0, 14.0)) + t * 0.6); c *= mix(0.62, 1.3, a) * (0.62 + 0.62 * t) * mix(1.0, 0.5 + 0.95 * s, FADE(420.0) * 0.8) * mix(1.0, 0.72 + 0.42 * lk, FADE(60.0)); ro = 0.97; h = (t * 0.005 + lk * 0.004 + s * 0.0014 * FADE(420.0)) * FADE(110.0); }
  else if (k < 7.5) { vec2 g = q.xy / vec2(0.021, 0.0085); float row = floor(g.y), y = fract(g.y) - 0.5, s = sin(3.14159 * (g.x + mod(row, 2.0))), st = 1.0 - 4.0 * y * y, f = FADE(110.0), v = hash12(vec2(row, floor(g.x + mod(row, 2.0)))); float o = st * (0.5 + 0.5 * s);
    c *= mix(0.8, (0.34 + 0.95 * o) * (0.78 + 0.4 * v), f); c *= 0.8 + 0.35 * vnoise(q.xy * 14.0); ro = 0.86; h = o * 0.0045 * f; }
  else if (k < 8.5) { float x = q.x / 0.011, i = floor(x), u = fract(x) - 0.5, f = FADE(90.0), rnd = hash12(vec2(i, 3.0)), bind = smoothstep(0.10, 0.03, abs(fract(q.y / 0.17) - 0.5)); c *= mix(0.86, (0.42 + 0.72 * (1.0 - 4.0 * u * u)) * (0.72 + 0.5 * rnd), f); c *= 0.8 + 0.4 * vnoise(vec2(i * 3.1, q.y * 7.0)); c = mix(c, vec3(0.24, 0.17, 0.09), bind * 0.55); ro = 0.82; h = ((1.0 - 4.0 * u * u) * 0.004 + bind * 0.002) * f; }
  else if (k < 9.5) { float a = vnoise(q.xy * vec2(60.0, 12.0)), b = vnoise(vec2(q.x * 300.0, q.y * 30.0)); c *= mix(0.72, 1.14, a) * mix(1.0, 0.82 + 0.3 * b, FADE(200.0)); ro = 0.5 + 0.2 * a; h = a * 0.0012 * FADE(60.0); }
  else if (k < 10.5) { float a = vnoise3(q * 26.0), cr = smoothstep(0.08, 0.0, abs(vnoise3(q * vec3(44.0, 17.0, 44.0)) - 0.5)); c *= 0.55 + 0.8 * a; c *= 1.0 - 0.55 * cr * step(lum, 0.12); ro = 0.95; h = (a * 0.006 - cr * 0.004) * FADE(40.0); }
  else if (k < 11.5) { float a = fbm3(q * 4.2), b = vnoise3(q * 60.0); c *= mix(0.55, 1.5, a); c = mix(c, c * vec3(1.25, 1.45, 1.15), smoothstep(0.55, 0.75, vnoise3(q * vec3(2.0, 7.0, 2.0) + 4.0)) * 0.6); c *= 0.82 + 0.34 * b; ro = 0.97; h = a * 0.03 + b * 0.004 * FADE(60.0); }
  else if (k < 12.5) { float a = vnoise(vec2(q.x * 90.0, q.y * 14.0)); float m = smoothstep(0.62, 0.8, vnoise3(q * vec3(24.0, 50.0, 24.0))); c *= 0.6 + 0.75 * a; c = mix(c, vec3(0.62, 0.42, 0.3), m * 0.35 * smoothstep(0.03, 0.09, lum)); ro = 0.55 + 0.3 * a; h = (a * 0.0022 + vnoise3(q * 40.0) * 0.003) * FADE(90.0); }
  else if (k < 13.5) { float p = q.z > 0.5 ? q.x / 0.0032 + q.y * 14.0 : q.y / 0.0075 + q.x * 90.0; float s = abs(fract(p) - 0.5) * 2.0, f = FADE(q.z > 0.5 ? 200.0 : 100.0); c *= mix(0.78, 0.4 + 0.72 * s, f) * (0.85 + 0.3 * vnoise(q.xy * 60.0)); ro = 0.85; h = s * 0.0016 * f; }
  else if (k < 14.5) { float a = vnoise(q.xy * vec2(50.0, 12.0)); c *= 0.7 + 0.55 * a; ro = 0.7; h = a * 0.001; }
  else { float r = length(q.xy) + 0.004 * vnoise(q.xy * 60.0 + q.z), a = 0.5 + 0.5 * sin(r * 900.0), rad = smoothstep(0.06, 0.0, abs(fract(atan(q.y, q.x) * 1.4 + q.z) - 0.5)); c *= mix(0.95, 0.72 + 0.42 * a, FADE(160.0)); c *= 1.0 - 0.45 * rad; ro = 0.85; h = -rad * 0.002; }
  return h;
}`;
const PROP_MAIN = /* glsl */ `
{ float px = length(fwidth(vLp.xyz)); vec3 c = diffuseColor.rgb; float ro = roughnessFactor;
  float hh = gtSurface(floor(vLp.w + 0.5), vLp.xyz, px, c, ro); vec3 flatN = normal; normal = gtBump(normal, hh, faceDirection);
  float upN = inverseTransformDirection(flatN, viewMatrix).y, upB = inverseTransformDirection(normal, viewMatrix).y;
  float wet = uWet * mix(0.35, 1.0, vX.y);
  #ifdef GT_EMBER
  wet *= vEm.z;
  #endif
  c *= mix(vec3(1.0), vec3(0.6, 0.58, 0.56), wet); ro = mix(ro, max(0.3, ro * 0.55), wet * smoothstep(-0.2, 0.6, upB));
  #ifdef USE_FOG
  float sn = uSnow * vX.y;
  #ifdef GT_EMBER
  sn *= vEm.z;
  #endif
  if (sn > 0.01) { float n = vnoise(vFogWorld.xz * 9.0) * 0.6 + vnoise(vFogWorld.xz * 31.0) * 0.4; float s = smoothstep(0.42, 0.72, upN * 0.85 + upB * 0.15 + (n - 0.5) * 0.45 + (sn - 0.8) * 0.5) * smoothstep(0.0, 0.25, sn);
    c = mix(c, vec3(0.80, 0.84, 0.90), s * 0.94); ro = mix(ro, 0.82, s); normal = normalize(mix(normal, flatN, s * 0.8)); }
  #endif
  diffuseColor.rgb = c; roughnessFactor = ro;
  #ifdef GT_EMBER
  { float a = vnoise3(vLp.xyz * 22.0 + vec3(0.0, uTime * 0.12, 0.0)), b = vnoise3(vLp.xyz * 60.0 - vec3(0.0, uTime * 0.35, 0.0)), cr = smoothstep(0.16, 0.0, abs(vnoise3(vLp.xyz * vec3(44.0, 17.0, 44.0)) - 0.5));
    float heat = vEm.y * vX.x, g = clamp(heat * (0.25 + 0.55 * a + 0.75 * cr * b + 0.25 * vEm.x) - 0.16, 0.0, 1.0); g *= 0.82 + 0.18 * sin(uTime * 2.3 + a * 19.0) ;
    totalEmissiveRadiance += mix(vec3(0.7, 0.05, 0.004), vec3(1.0, 0.30, 0.045), g) * g * g * (2.2 + 7.0 * vEm.x); diffuseColor.rgb *= (1.0 - 0.6 * g) * mix(1.0, 0.38, vEm.x); }
  #endif
}`;
const cache = {};
/** shared prop material. kind: 'solid' | 'ember' (fire beds: per-instance aEmber vec3 lit, heat, fuel) */
export function propMaterial(kind = 'solid') {
  if (cache[kind]) return cache[kind]; const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 }), ember = kind === 'ember'; if (ember) m.defines = { ...m.defines, GT_EMBER: 1 };
  m.onBeforeCompile = (s) => { attachShared(s);
    s.vertexShader = SHARED_UNIFORMS_GLSL + 'attribute vec4 aCol; attribute vec4 aLp; attribute vec2 aX; varying vec4 vLp; varying vec2 vX; varying vec3 vPc;\n#ifdef GT_EMBER\nattribute vec3 aEmber; varying vec3 vEm;\n#endif\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vPc = aCol.rgb * aCol.rgb; vLp = aLp; vX = aX;
      #ifdef USE_INSTANCING
        vLp.xyz = vLp.xyz * length(instanceMatrix[0].xyz) + fract(instanceMatrix[3].xzx * 0.137) * 17.0;
      #endif
      #ifdef USE_BATCHING
        vLp.xyz = vLp.xyz * length(batchingMatrix[0].xyz) + fract(batchingMatrix[3].xzx * 0.137) * 17.0;
      #endif
      #ifdef GT_EMBER
        vEm = aEmber;
      #endif
      #ifndef GT_EMBER
      if (aX.x > 0.0) { float ph = dot(position.xz, vec2(1.7, 2.3)); float ws = length(uWind); transformed.xz += uWind / max(ws, 0.01) * aX.x * min(ws, 14.0) * (0.35 + 0.65 * sin(uTime * (1.4 + 0.12 * ws) + ph) * sin(uTime * 0.63 + ph * 0.4)); }
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + PROP_FRAG).replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vPc;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + PROP_MAIN); };
  m.customProgramCacheKey = () => 'gt-prop-' + kind; m.name = 'prop-' + kind; return cache[kind] = m;
}
