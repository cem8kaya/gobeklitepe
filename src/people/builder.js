// Collects vertices + per-section triangle lists of one person. All sections share one vertex buffer, so the whole
// person is a single draw call; wearing/holding things only changes which triangle lists are in the index.
import * as THREE from 'three';
import { MeshoptSimplifier as MS } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { once } from './templates.js';
export const KIND = { skin: 0, leather: 1, fur: 2, hair: 3, weave: 4, stone: 5, eye: 6, wood: 7 };
export const simplifierReady = MS.ready;
const _c = new THREE.Color();
/** sRGB hex -> linear [r,g,b] */
export const lin = (hex, k = 1) => { _c.set(hex); return [_c.r * k, _c.g * k, _c.b * k]; };
/** simplify a mesh {pos,nor,idx} to about n triangles and drop unused vertices */
export function reduce(m, n, { lock = true, wn = 0.35, err = 0.05 } = {}) {
  const target = Math.min(m.idx.length, Math.floor(n) * 3); let idx = m.idx;
  if (target < idx.length) [idx] = MS.simplifyWithAttributes(idx, m.pos, 3, m.nor, 3, [wn, wn, wn], null, target, err, lock ? ['LockBorder'] : []);
  const map = new Int32Array(m.pos.length / 3).fill(-1), pos = [], nor = [], out = new Uint32Array(idx.length); let c = 0;
  for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (map[v] < 0) { map[v] = c++; pos.push(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]); nor.push(m.nor[v * 3], m.nor[v * 3 + 1], m.nor[v * 3 + 2]); } out[i] = map[v]; }
  return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx: out };
}
/** keep triangles whose centroid passes the test */
export function clip(m, keep) { const o = []; const p = m.pos; for (let i = 0; i < m.idx.length; i += 3) { const a = m.idx[i] * 3, b = m.idx[i + 1] * 3, c = m.idx[i + 2] * 3; if (keep((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3)) o.push(m.idx[i], m.idx[i + 1], m.idx[i + 2]); } return { ...m, idx: Uint32Array.from(o) }; }
const W4 = [0, 0, 0, 0], I4 = [0, 0, 0, 0];
export class Builder {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.mat = []; this.si = []; this.sw = []; this.sec = {}; this.cur = null; this.n = 0; }
  section(id) { this.cur = this.sec[id] ??= { full: [], far: null }; return this; }
  /** w: flat list [bone, weight, bone, weight...] ; mat: [kind, edgeDistance, sway, ao] */
  vert(x, y, z, nx, ny, nz, c, u, v, kind, edge, sway, ao, w) {
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(c[0], c[1], c[2]); this.uv.push(u, v); this.mat.push(kind, edge, sway, ao);
    for (let i = 0; i < 4; i++) { W4[i] = 0; I4[i] = 0; } let t = 0; // keep the 4 strongest
    for (let i = 0; i < w.length; i += 2) { let b = w[i], k = w[i + 1]; if (k <= 0.002) continue; for (let j = 0; j < 4; j++) if (k > W4[j]) { const tb = I4[j], tk = W4[j]; I4[j] = b; W4[j] = k; b = tb; k = tk; } }
    for (let i = 0; i < 4; i++) t += W4[i]; t = t || 1; this.si.push(I4[0], I4[1], I4[2], I4[3]); this.sw.push(W4[0] / t, W4[1] / t, W4[2] / t, W4[3] / t); return this.n++;
  }
  tri(a, b, c) { this.cur.full.push(a, b, c); }
  /** add a mesh; f(x,y,z,nx,ny,nz,i) -> {c,u,v,kind,edge,sway,ao,w,lift} */
  mesh(m, f) { const base = this.n; for (let i = 0; i < m.pos.length / 3; i++) { const k = i * 3, x = m.pos[k], y = m.pos[k + 1], z = m.pos[k + 2], a = m.nor[k], b = m.nor[k + 1], c = m.nor[k + 2], r = f(x, y, z, a, b, c, i), l = r.lift || 0; this.vert(x + a * l, y + b * l, z + c * l, a, b, c, r.c, r.u || 0, r.v || 0, r.kind || 0, r.edge ?? 0, r.sway || 0, r.ao ?? 1, r.w); } for (const i of m.idx) this.cur.full.push(i + base); }
  /** loft: rows x cols grid. pt(j, i) -> [x,y,z]; info(j,i,p) -> {c,u,v,kind,edge,sway,ao,w}. closed wraps i. Smooth normals. */
  loft(rows, cols, pt, info, { closed = false, flip = false, capA = false, capB = false, out = null } = {}) {
    const P = [], nc = closed ? cols : cols - 1, id = (j, i) => j * cols + (i % cols), I = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) P.push(pt(j, i));
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < nc; i++) { const a = id(j, i), b = id(j, i + 1), c = id(j + 1, i), d = id(j + 1, i + 1); if (flip) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); }
    const cap = (j, f) => { let x = 0, y = 0, z = 0; for (let i = 0; i < cols; i++) { const p = P[id(j, i)]; x += p[0]; y += p[1]; z += p[2]; } P.push([x / cols, y / cols, z / cols]); const o = P.length - 1; for (let i = 0; i < nc; i++) { if (f) I.push(o, id(j, i + 1), id(j, i)); else I.push(o, id(j, i), id(j, i + 1)); } return o; };
    const cA = capA ? cap(0, !flip) : -1, cB = capB ? cap(rows - 1, flip) : -1;
    const N = P.map(() => [0, 0, 0]); for (let t = 0; t < I.length; t += 3) { const a = P[I[t]], b = P[I[t + 1]], c = P[I[t + 2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (let q = 0; q < 3; q++) for (let r = 0; r < 3; r++) N[I[t + q]][r] += n[r]; }
    if (out) { let d = 0; P.forEach((p, q) => { const o = typeof out === 'function' ? out(p) : out; d += N[q][0] * (p[0] - o[0]) + N[q][1] * (p[1] - o[1]) + N[q][2] * (p[2] - o[2]); }); if (d < 0) { for (const n of N) { n[0] *= -1; n[1] *= -1; n[2] *= -1; } for (let t = 0; t < I.length; t += 3) { const x = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = x; } } }
    const base = this.n; P.forEach((p, q) => { const n = N[q], l = Math.hypot(...n) || 1, j = q === cA ? 0 : q === cB ? rows - 1 : Math.floor(q / cols), i = q < rows * cols ? q % cols : 0, r = info(j, i, p); this.vert(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, r.c, r.u || 0, r.v || 0, r.kind || 0, r.edge ?? 0.1, r.sway || 0, r.ao ?? 1, r.w); });
    for (const i of I) this.cur.full.push(i + base); return base;
  }
  /** tapered tube along points, r(t) radius; w constant or function(t,p) */
  tube(pts, rad, sides, { c, kind = 1, w, sway = 0, ao = 1, uvk = 1, flat = 1, up = null, cap = true }) {
    const n = pts.length, T = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return d.map((v) => v / l); }); let U = up || (Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]); const F = [];
    for (let i = 0; i < n; i++) { const t = T[i], d = U[0] * t[0] + U[1] * t[1] + U[2] * t[2]; let u = [U[0] - t[0] * d, U[1] - t[1] * d, U[2] - t[2] * d]; const l = Math.hypot(...u) || 1; u = u.map((v) => v / l); F.push([u, [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]]); U = u; }
    let len = 0; const L = pts.map((p, i) => (len += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]) : 0));
    this.loft(n, sides, (j, i) => { const a = i / sides * Math.PI * 2, r = typeof rad === 'function' ? rad(j / (n - 1)) : rad, [u, v] = F[j], p = pts[j], ca = Math.cos(a) * r, sa = Math.sin(a) * r * flat; return [p[0] + v[0] * ca + u[0] * sa, p[1] + v[1] * ca + u[1] * sa, p[2] + v[2] * ca + u[2] * sa]; },
      (j, i, p) => { const t = j / (n - 1); return { c: typeof c === 'function' ? c(t, i) : c, u: i / sides * 0.08 * uvk, v: L[j], kind, w: typeof w === 'function' ? w(t, p) : w, sway: typeof sway === 'function' ? sway(t) : sway, ao, edge: 0.1 }; }, { closed: true, capA: cap, capB: cap, flip: true, out: pts.length > 2 ? null : pts[0].map((v, q) => (v + pts[1][q]) / 2) });
  }
  /** geometry + index composer */
  finish(farShare) {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(Float32Array.from(a), n), pos = Float32Array.from(this.pos), nor = Float32Array.from(this.nor);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', F(this.col, 3)); g.setAttribute('uv', F(this.uv, 2)); g.setAttribute('aMat', F(this.mat, 4)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(Uint8Array.from(this.si), 4)); g.setAttribute('skinWeight', F(this.sw, 4));
    let tot = 0, totF = 0; for (const k in this.sec) { const s = this.sec[k], full = Uint32Array.from(s.full), want = Math.max(4, Math.round(full.length / 3 * (farShare[k] ?? 0.2))); s.full = full;
      s.far = farShare[k] === 0 ? new Uint32Array(0) : want * 3 >= full.length ? full : farList(k, full, pos, want); }
    for (const k in this.sec) { const s = this.sec[k], full = s.full; tot += full.length; totF += s.far.length; }
    this.pos = this.nor = this.col = this.uv = this.mat = this.si = this.sw = null; g.setIndex(new THREE.BufferAttribute(new Uint16Array(tot + totF), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.7); return g;
  }
}
/** reduced triangle list; sections with the same topology (see templates.js) share the choice of triangles */
function farList(k, full, pos, want) { let lo = Infinity, h = 2166136261; for (let i = 0; i < full.length; i++) if (full[i] < lo) lo = full[i]; for (let i = 0; i < full.length; i++) h = Math.imul(h ^ (full[i] - lo), 16777619);
  const rel = once(`far:${k}:${full.length}:${h}:${want}`, () => { let f = MS.simplify(full, pos, 3, want * 3, 0.5, ['Prune'])[0]; if (f.length > want * 4.5) f = MS.simplifySloppy(full, pos, 3, null, want * 3, 0.5)[0]; return Uint32Array.from(f, (v) => v - lo); }); return Uint32Array.from(rel, (v) => v + lo); }
/** write the enabled sections into the index: [near | far] -> {near, far} counts */
export function composeIndex(g, sec, on) { const a = g.index.array; let o = 0; for (const k in sec) if (on(k)) { a.set(sec[k].full, o); o += sec[k].full.length; } const near = o; for (const k in sec) if (on(k)) { a.set(sec[k].far, o); o += sec[k].far.length; } g.index.needsUpdate = true; return { near, far: o - near }; }
