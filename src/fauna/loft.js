// Mesh building for animals: smooth lofts through anatomical sections. Pure math, no three.js.
import { smoothstep, clamp, noise2 } from '../core/rng.js';
export const M = { FUR: 0, HORN: 1, EYE: 2, SKIN: 3, FEATHER: 4, ROSETTE: 5 }; // material kind (vertex attribute)
export const hex = (s) => { const n = parseInt(s.slice(1), 16), f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return [f(n >> 16), f((n >> 8) & 255), f(n & 255)]; };
export const mix = (a, b, t) => { t = clamp(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export { smoothstep, clamp, noise2 };

/** Catmull-Rom through numeric rows; t in [0, rows.length-1] */
export function interp(rows, t) {
  const i = Math.min(rows.length - 2, Math.max(0, Math.floor(t))), f = t - i, a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)], o = new Array(b.length);
  for (let k = 0; k < b.length; k++) { const p0 = a[k], p1 = b[k], p2 = c[k], p3 = d[k]; o[k] = 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); }
  return o;
}
/** section point: angle index 0..seg starts at the belly line and goes over +x to the back. returns [x (unit), h 0..1] */
export function section(j, seg, m, nT, nB) {
  const th = (2 * Math.PI * j) / seg, c = -Math.cos(th), s = Math.sin(th);
  if (c >= 0) { const e = 2 / nT; return [Math.sign(s) * Math.pow(Math.abs(s), e), m + (1 - m) * Math.pow(c, e)]; }
  const e = 2 / nB; return [Math.sign(s) * Math.pow(Math.abs(s), e), m - m * Math.pow(-c, e)];
}
export class MeshBuilder {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.k = []; this.w = []; this.idx = []; this.parts = {}; }
  get count() { return this.p.length / 3; }
  vert(x, y, z, col, u, v, kind, w) { this.p.push(x, y, z); this.n.push(0, 0, 0); this.c.push(col[0], col[1], col[2]); this.uv.push(u, v); this.k.push(kind); this.w.push(w); return this.count - 1; }
  /**
   * rings: [{pts:[[x,y,z],...seg points], u, w(j)->weights | weights, ...}] ; col(ringIndex, j, x, y, z) -> rgb ; kind number | fn
   * capA / capB: close the ends with a fan ; bumps: (x,y,z) -> displacement along the normal
   */
  tube(name, rings, { col, kind = M.FUR, capA = true, capB = true, bump = null }) {
    const v0 = this.count, i0 = this.idx.length, seg = rings[0].pts.length, N = seg + 1, R = rings.length;
    let u = 0; const cen = rings.map((r) => { const c = [0, 0, 0]; for (const q of r.pts) { c[0] += q[0] / seg; c[1] += q[1] / seg; c[2] += q[2] / seg; } return c; });
    for (let i = 0; i < R; i++) {
      const r = rings[i]; if (i) u += Math.hypot(cen[i][0] - cen[i - 1][0], cen[i][1] - cen[i - 1][1], cen[i][2] - cen[i - 1][2]); r._u = u;
      let per = 0; const g = [0]; for (let j = 0; j < seg; j++) { const a = r.pts[j], b = r.pts[(j + 1) % seg]; per += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); g.push(per); }
      for (let j = 0; j <= seg; j++) { const q = r.pts[j % seg]; this.vert(q[0], q[1], q[2], [1, 1, 1], u, g[j] - per / 2, typeof kind === 'function' ? kind(i, j % seg, q) : kind, r.w ? r.w(j % seg, q) : r.weights); }
    }
    const q = (a, b, c) => this.idx.push(a, b, c);
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < seg; j++) { const a = v0 + i * N + j, b = a + 1, c = a + N, d = c + 1; q(a, b, c); q(b, d, c); }
    const cap = (i, rev) => { const r = rings[i], c = cen[i], k = typeof kind === 'function' ? kind(i, 0, c) : kind, w = r.w ? r.w(0, r.pts[0]) : r.weights, o = this.vert(c[0], c[1], c[2], [1, 1, 1], r._u, 0, k, w); for (let j = 0; j < seg; j++) { const a = v0 + i * N + j; if (rev) q(o, a + 1, a); else q(o, a, a + 1); } return o; };
    const ca = capA ? cap(0, true) : -1, cb = capB ? cap(R - 1, false) : -1;
    // orient outwards whatever the ring direction or mirroring was
    { let o = 0; for (let t = i0; t < i0 + (R - 1) * seg * 6; t += 6) { const a = this.idx[t] * 3, b = this.idx[t + 1] * 3, c = this.idx[t + 2] * 3, i = Math.floor((t - i0) / 6 / seg), p = this.p, ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[c] - p[a], by = p[c + 1] - p[a + 1], bz = p[c + 2] - p[a + 2]; o += (ay * bz - az * by) * (p[a] - cen[i][0]) + (az * bx - ax * bz) * (p[a + 1] - cen[i][1]) + (ax * by - ay * bx) * (p[a + 2] - cen[i][2]); }
      if (o < 0) for (let t = i0; t < this.idx.length; t += 3) { const k = this.idx[t + 1]; this.idx[t + 1] = this.idx[t + 2]; this.idx[t + 2] = k; } }
    this._weld = this._weld || {}; const weld = (this._weld[name] = () => { this.normals(v0, i0, v0 + R * N + (capA ? 1 : 0) + (capB ? 1 : 0), i0 + (R - 1) * seg * 6 + (capA ? seg * 3 : 0) + (capB ? seg * 3 : 0)); for (let i = 0; i < R; i++) { const a = (v0 + i * N) * 3, b = (v0 + i * N + seg) * 3; let x = this.n[a] + this.n[b], y = this.n[a + 1] + this.n[b + 1], z = this.n[a + 2] + this.n[b + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; this.n[a] = this.n[b] = x; this.n[a + 1] = this.n[b + 1] = y; this.n[a + 2] = this.n[b + 2] = z; } });
    weld();
    if (bump) { for (let v = v0; v < this.count; v++) { const k = v * 3, d = bump(this.p[k], this.p[k + 1], this.p[k + 2]); if (d) { this.p[k] += this.n[k] * d; this.p[k + 1] += this.n[k + 1] * d; this.p[k + 2] += this.n[k + 2] * d; } } weld(); }
    for (let i = 0; i < R; i++) for (let j = 0; j <= seg; j++) { const v = v0 + i * N + j, k = v * 3, c = col(i, j % seg, this.p[k], this.p[k + 1], this.p[k + 2]); this.c[k] = c[0]; this.c[k + 1] = c[1]; this.c[k + 2] = c[2]; }
    for (const [o, i] of [[ca, 0], [cb, R - 1]]) if (o >= 0) { const k = o * 3, c = col(i, 0, this.p[k], this.p[k + 1], this.p[k + 2]); this.c[k] = c[0]; this.c[k + 1] = c[1]; this.c[k + 2] = c[2]; }
    return (this.parts[name] = { v0, v1: this.count, i0, i1: this.idx.length });
  }
  /** recompute the normals of one tube after moving its vertices */
  reweld(name) { this._weld[name](); }
  normals(v0, i0, v1 = this.count, i1 = this.idx.length) {
    const { p, n, idx } = this; for (let k = v0 * 3; k < v1 * 3; k++) n[k] = 0;
    for (let t = i0; t < i1; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[c] - p[a], by = p[c + 1] - p[a + 1], bz = p[c + 2] - p[a + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } }
    for (let k = v0 * 3; k < v1 * 3; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; }
  }
  /** make part a melt into part b: near b's surface, a takes b's normal and colour (hides the crease where two lofts meet) */
  melt(a, b, R, colour = 1, filter = null) {
    const A = this.parts[a], B = this.parts[b], { p, n, c } = this;
    for (let v = A.v0; v < A.v1; v++) {
      const i = v * 3; if (filter && !filter(p[i], p[i + 1], p[i + 2])) continue; let bd = 1e9, k = -1; for (let q = B.v0 * 3; q < B.v1 * 3; q += 3) { const d = (p[q] - p[i]) ** 2 + (p[q + 1] - p[i + 1]) ** 2 + (p[q + 2] - p[i + 2]) ** 2; if (d < bd) { bd = d; k = q; } }
      if (Math.sqrt(bd) > R * 4) continue; const d = (p[i] - p[k]) * n[k] + (p[i + 1] - p[k + 1]) * n[k + 1] + (p[i + 2] - p[k + 2]) * n[k + 2], lat = Math.sqrt(Math.max(0, bd - d * d)), t = smoothstep(R, 0, d + Math.max(0, lat - R) * 0.8); if (t <= 0) continue;
      let x = n[i] + (n[k] - n[i]) * t, y = n[i + 1] + (n[k + 1] - n[i + 1]) * t, z = n[i + 2] + (n[k + 2] - n[i + 2]) * t; const l = Math.hypot(x, y, z) || 1; n[i] = x / l; n[i + 1] = y / l; n[i + 2] = z / l; for (let h = 0; h < 3; h++) c[i + h] += (c[k + h] - c[i + h]) * t * colour;
    }
  }
  /** loft along the sagittal plane from rows [zT,yT, zB,yB, w, m, nT, nB, bone, cx] ; ts = list of row parameters */
  sagittal(name, rows, ts, seg, o) {
    const rings = ts.map((t) => { const r = interp(rows, t), pts = []; for (let j = 0; j < seg; j++) { const [sx, h] = section(j, seg, clamp(r[5], 0.05, 0.95), Math.max(1, r[6]), Math.max(1, r[7])); pts.push([(r[9] || 0) + sx * Math.max(0.0005, r[4]), r[3] + (r[1] - r[3]) * h, r[2] + (r[0] - r[2]) * h]); } return { pts, weights: o.weights ? o.weights(r[8], r) : null, w: o.wfn ? (j, q) => o.wfn(r[8], q) : null }; });
    return this.tube(name, rings, { ...o, col: (i, j, x, y, z) => { const s = section(j, seg, 0.5, 2, 2); return o.col(ts[i] / (rows.length - 1), s[1], x, y, z, ts[i]); } });
  }
  /** round tube along 3D points; radius(t) (or [rx, ry]) ; frames by parallel transport from `up` */
  along(name, P, seg, radius, o) {
    const rings = [], up = o.up || [0, 1, 0]; let nx = up[0], ny = up[1], nz = up[2];
    for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; let l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx, t = i / (P.length - 1), r = radius(t), rn = Array.isArray(r) ? r[1] : r, rb = Array.isArray(r) ? r[0] : r, pts = [];
      for (let j = 0; j < seg; j++) { const th = (2 * Math.PI * j) / seg, c = -Math.cos(th) * rn, s = Math.sin(th) * rb; pts.push([P[i][0] + nx * c + bx * s, P[i][1] + ny * c + by * s, P[i][2] + nz * c + bz * s]); }
      rings.push({ pts, weights: typeof o.weights === 'function' ? o.weights(t) : o.weights }); }
    return this.tube(name, rings, { ...o, col: (i, j, x, y, z) => o.col(i / (P.length - 1), j / seg, x, y, z) });
  }
  /** flat blade (feather, crest): quads along points with half width dir ; both sides */
  strip(name, L, R, { col, kind = M.FEATHER, weights }) {
    const v0 = this.count, i0 = this.idx.length, n = L.length;
    for (const s of [0, 1]) { const b = this.count; for (let i = 0; i < n; i++) { const c = col(i / (n - 1), s), w = typeof weights === 'function' ? weights(i / (n - 1)) : weights; this.vert(...L[i], c, i * 0.05, -0.02, kind, w); this.vert(...R[i], c, i * 0.05, 0.02, kind, w); } for (let i = 0; i < n - 1; i++) { const a = b + i * 2; if (s) this.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else this.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    this.normals(v0, i0); return (this.parts[name] = { v0, v1: this.count, i0, i1: this.idx.length });
  }
  build() {
    const V = this.count, si = new Uint8Array(V * 4), sw = new Uint8Array(V * 4);
    for (let v = 0; v < V; v++) { const w = this.w[v]; let s = 0; const q = []; for (let k = 0; k < w.length; k += 2) if (w[k + 1] > 0.004) { q.push([w[k], w[k + 1]]); } q.sort((a, b) => b[1] - a[1]); q.length = Math.min(4, q.length); for (const e of q) s += e[1]; let left = 255; for (let k = q.length - 1; k >= 0; k--) { const b = k ? Math.round((q[k][1] / s) * 255) : left; left -= b; si[v * 4 + k] = q[k][0]; sw[v * 4 + k] = b; } }
    return { position: new Float32Array(this.p), normal: new Float32Array(this.n), color: new Float32Array(this.c), uv: new Float32Array(this.uv), kind: new Float32Array(this.k), skinIndex: si, skinWeight: sw, index: V > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), tris: this.idx.length / 3, verts: V };
  }
}
