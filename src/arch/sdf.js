// Signed distance sculpting for the carved figures (head, statues, posts, basin).
// The mesher is naive surface nets: technique after S. F. Gibson 1998 and Mikola Lysenko's SurfaceNets in JavaScript
// (MIT, https://github.com/mikolalysenko/mikolalysenko.github.com/blob/master/Isosurface/js/surfacenets.js), rewritten here for a callback field and shared Batch output.
import { clamp, lerp } from '../core/rng.js';
const H = Math.hypot;
export const sph = (x, y, z, cx, cy, cz, r) => H(x - cx, y - cy, z - cz) - r;
export const ell = (x, y, z, cx, cy, cz, a, b, c) => { const X = (x - cx) / a, Y = (y - cy) / b, Z = (z - cz) / c, k0 = H(X, Y, Z), k1 = H(X / a, Y / b, Z / c); return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
export const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb = ra) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)); return H(px - dx * h, py - dy * h, pz - dz * h) - lerp(ra, rb, h); };
export const box = (x, y, z, cx, cy, cz, hx, hy, hz, r = 0) => { const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r; return H(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
/** poly-capsule through [x,y,z,r] points */
export const tube = (x, y, z, pts) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; d = Math.min(d, cap(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3])); } return d; };

/**
 * Mesh field f(x,y,z) < 0 inside the box lo..hi with cell size h into Batch B.
 * place(p, n) maps local position/normal arrays in place (rotation + translation); ao(x,y,z) optional
 */
export function sculpt(B, f, lo, hi, h, { place, ao, tint } = {}) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, D = new Float32Array(nx * ny * nz), V = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) D[q] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const sx = 1, sy = nx, sz = nx * ny, C = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = h * 0.7;
  const p = [0, 0, 0], n = [0, 0, 0];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + j * sy + k * sz; let m = 0; for (let c = 0; c < 8; c++) if (D[q + C[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, w = 0; for (const [a, b] of E) { const da = D[q + C[a]], db = D[q + C[b]]; if ((da < 0) === (db < 0)) continue; const t = da / (da - db); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); w++; }
    x = lo[0] + (i + x / w) * h; y = lo[1] + (j + y / w) * h; z = lo[2] + (k + z / w) * h;
    const f0 = f(x, y, z); n[0] = f(x + e, y, z) - f(x - e, y, z); n[1] = f(x, y + e, z) - f(x, y - e, z); n[2] = f(x, y, z + e) - f(x, y, z - e); const l = H(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l;
    p[0] = x - n[0] * f0 * 0.8; p[1] = y - n[1] * f0 * 0.8; p[2] = z - n[2] * f0 * 0.8; // one projection step sharpens the carving
    const r = h * 3.2; let A = clamp(0.45 + 0.55 * clamp(f(x + n[0] * r, y + n[1] * r, z + n[2] * r) / r)); if (ao) A *= ao(x, y, z); if (tint) tint(B, x, y, z);
    if (place) place(p, n); V[q] = B.v(p[0], p[1], p[2], n[0], n[1], n[2], A);
  }
  const emit = (a, b, c, d, inv) => { const A = V[a], b2 = V[b], c2 = V[c], d2 = V[d]; if (A < 0 || b2 < 0 || c2 < 0 || d2 < 0) return; if (inv) B.quad(A, d2, c2, b2); else B.quad(A, b2, c2, d2); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + j * sy + k * sz, a = D[q] < 0; // quads around the +x, +y, +z edge leaving this corner
    if (a !== D[q + sx] < 0) emit(q, q - sy, q - sy - sz, q - sz, !a);
    if (a !== D[q + sy] < 0) emit(q, q - sz, q - sx - sz, q - sx, !a);
    if (a !== D[q + sz] < 0) emit(q, q - sx, q - sx - sy, q - sy, !a);
  }
}
/** yaw + translate placement for sculpt(): local +Z is turned to face angle a (atan2(dz,dx)) */
export const placer = (x, y, z, a, s = 1, tilt = 0) => { const c = Math.cos(a), d = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt); // local z -> (c,d), local x -> (d,-c)
  const R = (v) => { const X = v[0], Y = v[1] * ct - v[2] * st, Z = v[1] * st + v[2] * ct; v[0] = X * d + Z * c; v[1] = Y; v[2] = -X * c + Z * d; };
  return (p, n) => { p[0] *= s; p[1] *= s; p[2] *= s; R(p); R(n); p[0] += x; p[1] += y; p[2] += z; }; };
