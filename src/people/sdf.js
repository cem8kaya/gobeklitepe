// Small signed-distance modeller + sparse surface nets. Used once at load time to grow bodies, heads, hands and hair
// as ONE smoothly blended surface instead of glued tubes. No three.js dependency.
// ops: 0 ellipsoid | 1 tapered capsule. mode: +1 smooth union, -1 smooth subtraction
export class Sdf {
  constructor() { this.P = []; this.n = 0; this.off = 0; }
  /** ellipsoid, optional rotation about X then Z (radians) */
  ell(cx, cy, cz, rx, ry, rz, k = 0.03, rotX = 0, rotZ = 0, mode = 1) { this.P.push([0, mode, k, cx, cy, cz, rx, ry, rz, Math.cos(rotX), Math.sin(rotX), Math.cos(rotZ), Math.sin(rotZ), rotX || rotZ ? 1 : 0]); this.n++; return this; }
  /** tapered capsule a->b */
  cap(ax, ay, az, bx, by, bz, ra, rb, k = 0.03, mode = 1) { const vx = bx - ax, vy = by - ay, vz = bz - az; this.P.push([1, mode, k, ax, ay, az, vx, vy, vz, 1 / (vx * vx + vy * vy + vz * vz || 1), ra, rb - ra]); this.n++; return this; }
  sym(name, x, ...r) { this[name](x, ...r); this[name](-x, ...r); return this; }
  add(o) { for (const p of o.P) this.P.push(p); this.n = this.P.length; return this; }
  eval(x, y, z) {
    let d = 1e3; const L = this.P;
    for (let i = 0; i < L.length; i++) { const p = L[i]; let e;
      if (p[0] === 0) { let a = x - p[3], b = y - p[4], c = z - p[5];
        if (p[13]) { const b1 = b * p[9] + c * p[10], c1 = -b * p[10] + c * p[9]; b = b1; c = c1; const a1 = a * p[11] + b * p[12]; b = -a * p[12] + b * p[11]; a = a1; }
        const rx = p[6], ry = p[7], rz = p[8], ux = a / rx, uy = b / ry, uz = c / rz, k0 = Math.sqrt(ux * ux + uy * uy + uz * uz); if (k0 < 1e-3) e = -Math.min(rx, ry, rz); else { const vx = ux / rx, vy = uy / ry, vz = uz / rz; e = k0 * (k0 - 1) / Math.sqrt(vx * vx + vy * vy + vz * vz); }
      } else { const a = x - p[3], b = y - p[4], c = z - p[5]; let h = (a * p[6] + b * p[7] + c * p[8]) * p[9]; h = h < 0 ? 0 : h > 1 ? 1 : h; const u = a - p[6] * h, v = b - p[7] * h, w = c - p[8] * h; e = Math.sqrt(u * u + v * v + w * w) - p[10] - p[11] * h; }
      const k = p[2];
      if (p[1] > 0) { const q = k - Math.abs(d - e); d = Math.min(d, e); if (q > 0) d -= q * q / (4 * k); }
      else { e = -e; const q = k - Math.abs(d - e); d = Math.max(d, e); if (q > 0) d += q * q / (4 * k); }
    }
    return d + this.off;
  }
  /** distance of one primitive */
  _one(p, x, y, z) { const q = _tmp; q.P[0] = p[1] < 0 ? [p[0], 1, ...p.slice(2)] : p; const e = q.eval(x, y, z); return e; }
  /** only the primitives that can matter inside the ball (c, R) */
  prune(x, y, z, R) { const d = this.eval(x, y, z) - this.off, o = new Sdf(); o.off = this.off; const m = 2.6 * R; for (const p of this.P) { const e = this._one(p, x, y, z); if (p[1] > 0 ? e < d + m + p[2] : e < m + p[2] - Math.min(d, 0)) o.P.push(p); } if (!o.P.length) o.P.push(this.P[0]); o.n = o.P.length; return o; }
  /** copy scaled by s about the point o */
  scaled(s, o) { const r = new Sdf(); for (const p of this.P) { const q = p.slice(); for (let i = 0; i < 3; i++) q[3 + i] = (p[3 + i] - o[i]) * s + o[i]; for (let i = 6; i < 9; i++) q[i] = p[i] * s; q[2] = p[2] * s; if (p[0] === 1) { q[9] = p[9] / (s * s); q[10] = p[10] * s; q[11] = p[11] * s; } r.P.push(q); } r.n = r.P.length; return r; }
}
const _tmp = new Sdf(); _tmp.P = [null];
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }; // quadratic smooth minimum as given on https://iquilezles.org/articles/smin/
/** smooth union of several Sdf groups (blend width k) with an optional displacement post(d, x, y, z) */
export class Field { constructor(groups, k = 0.022, post = null) { this.g = groups; this.k = k; this.post = post; }
  eval(x, y, z) { let d = this.g[0].eval(x, y, z); for (let i = 1; i < this.g.length; i++) d = smin(d, this.g[i].eval(x, y, z), this.k); return this.post ? this.post(d, x, y, z) : d; }
  prune(x, y, z, R) { return new Field(this.g.map((q) => q.prune(x, y, z, R)), this.k, this.post); } }
/** unit gradient of f at p -> out[3] (4 tetrahedral samples), returns its length */
export function gradient(f, x, y, z, out, e = 0.0015) {
  const a = f.eval(x + e, y - e, z - e), b = f.eval(x - e, y - e, z + e), c = f.eval(x - e, y + e, z - e), d = f.eval(x + e, y + e, z + e), gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; out[0] = gx / l; out[1] = gy / l; out[2] = gz / l; return l / (4 * e);
}
/**
 * Mesh the zero set of f inside a box with cubic cells of size h. Open where the box cuts the surface.
 * -> {pos: Float32Array, nor: Float32Array, idx: Uint32Array}
 */
export function surfaceNets(F, min, max, h, project = 1) {
  const fld = typeof F === 'function' ? { eval: F } : F, nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1, sx = nx, sxy = nx * ny, V = new Float32Array(sxy * nz), BL = 4, BB = 16, bx = Math.ceil(nx / BL), by = Math.ceil(ny / BL), loc = new Array(bx * by * Math.ceil(nz / BL)).fill(null), rad = (n) => (n - 1) * h * 0.5 * 1.7321;
  const fill = (i0, j0, k0, n, c) => { for (let k = k0; k < Math.min(nz, k0 + n); k++) for (let j = j0; j < Math.min(ny, j0 + n); j++) V.fill(c, i0 + j * sx + k * sxy, Math.min(nx, i0 + n) + j * sx + k * sxy); }, near = (c, R) => Math.abs(c) < R * 1.22 + h * 1.8;
  for (let K = 0; K < nz; K += BB) for (let J = 0; J < ny; J += BB) for (let I = 0; I < nx; I += BB) { const o = (BB - 1) * h * 0.5, X = min[0] + I * h + o, Y = min[1] + J * h + o, Z = min[2] + K * h + o, C = fld.eval(X, Y, Z), RR = rad(BB); if (!near(C, RR)) { fill(I, J, K, BB, C); continue; } const big = fld.prune ? fld.prune(X, Y, Z, RR + h) : fld;
    for (let bk = K; bk < Math.min(nz, K + BB); bk += BL) for (let bj = J; bj < Math.min(ny, J + BB); bj += BL) for (let bi = I; bi < Math.min(nx, I + BB); bi += BL) { const p = (BL - 1) * h * 0.5, cx = min[0] + bi * h + p, cy = min[1] + bj * h + p, cz = min[2] + bk * h + p, c = big.eval(cx, cy, cz), R = rad(BL); if (!near(c, R)) { fill(bi, bj, bk, BL, c); continue; } const q = big.prune ? big.prune(cx, cy, cz, R + h * 1.5) : big; loc[bi / BL + (bj / BL) * bx + (bk / BL) * bx * by] = q;
      for (let k = bk; k < Math.min(nz, bk + BL); k++) for (let j = bj; j < Math.min(ny, bj + BL); j++) for (let i = bi; i < Math.min(nx, bi + BL); i++) V[i + j * sx + k * sxy] = q.eval(min[0] + i * h, min[1] + j * h, min[2] + k * h); } }
  const map = new Int32Array(sxy * nz).fill(-1), pos = [], idx = [], g = [0, 0, 0], own = [], src = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v8 = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * sx + k * sxy; let m = 0; for (let q = 0; q < 8; q++) { const v = V[o + (q & 1) + ((q >> 1) & 1) * sx + (q >> 2) * sxy]; v8[q] = v; if (v < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) { if (((m >> a) & 1) === ((m >> b) & 1)) continue; const t = v8[a] / (v8[a] - v8[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    x = min[0] + (i + x / n) * h; y = min[1] + (j + y / n) * h; z = min[2] + (k + z / n) * h;
    const f = loc[Math.floor(i / BL) + Math.floor(j / BL) * bx + Math.floor(k / BL) * bx * by] || fld; own.push(f);
    for (let r = 0; r < project; r++) { const d = f.eval(x, y, z), l = gradient(f, x, y, z, g, h * 0.2), s = Math.max(-0.6 * h, Math.min(0.6 * h, d / Math.max(l, 0.35))); x -= g[0] * s; y -= g[1] * s; z -= g[2] * s; }
    map[o] = pos.length / 3; pos.push(x, y, z);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = i + j * sx + k * sxy, s = V[o] < 0;
    if (s !== V[o + 1] < 0) quad(map[o], map[o - sx], map[o - sx - sxy], map[o - sxy], s === false);
    if (s !== V[o + sx] < 0) quad(map[o], map[o - sxy], map[o - 1 - sxy], map[o - 1], s === false);
    if (s !== V[o + sxy] < 0) quad(map[o], map[o - 1], map[o - 1 - sx], map[o - sx], s === false); }
  // drop unused vertices (box border)
  const used = new Int32Array(pos.length / 3).fill(-1), P = [], I = new Uint32Array(idx.length); for (let i = 0; i < idx.length; i++) { let u = used[idx[i]]; if (u < 0) { u = used[idx[i]] = P.length / 3; P.push(pos[idx[i] * 3], pos[idx[i] * 3 + 1], pos[idx[i] * 3 + 2]); src.push(own[idx[i]]); } I[i] = u; }
  const nor = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { gradient(src[i / 3], P[i], P[i + 1], P[i + 2], g, h * 0.25); nor[i] = g[0]; nor[i + 1] = g[1]; nor[i + 2] = g[2]; }
  return { pos: Float32Array.from(P), nor, idx: I };
}
