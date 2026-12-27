// Sculptures of Karahantepe as signed distance fields (Y up, front = +Z, metres). Free, calm interpretations of published finds; own work.
import { clamp, smoothstep } from '../batch.js';
// same primitives as ../sdf.js, written without Math.hypot and object traffic: these fields are sampled some 400 000 times while the place is built
const Q = Math.sqrt, sph = (x, y, z, cx, cy, cz, r) => { x -= cx; y -= cy; z -= cz; return Q(x * x + y * y + z * z) - r; };
const ell = (x, y, z, cx, cy, cz, a, b, c) => { const X = (x - cx) / a, Y = (y - cy) / b, Z = (z - cz) / c, k0 = Q(X * X + Y * Y + Z * Z), U = X / a, V = Y / b, W = Z / c, k1 = Q(U * U + V * V + W * W); return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb = ra) => { x -= ax; y -= ay; z -= az; bx -= ax; by -= ay; bz -= az; let h = (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz); h = h < 0 ? 0 : h > 1 ? 1 : h; x -= bx * h; y -= by * h; z -= bz * h; return Q(x * x + y * y + z * z) - ra - (rb - ra) * h; };
const box = (x, y, z, cx, cy, cz, hx, hy, hz, r = 0) => { x -= cx; y -= cy; z -= cz; const a = (x < 0 ? -x : x) - hx + r, b = (y < 0 ? -y : y) - hy + r, c = (z < 0 ? -z : z) - hz + r, m = Math.max(a, b, c); if (m <= 0) return m - r; const u = a > 0 ? a : 0, v = b > 0 ? b : 0, w = c > 0 ? c : 0; return Q(u * u + v * v + w * w) - r; };
const smin = (a, b, k) => { const d = a < b ? b - a : a - b, m = a < b ? a : b; if (d >= k) return m; const h = (k - d) / k; return m - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
const tube = (x, y, z, pts) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; d = Math.min(d, cap(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3])); } return d; };
const A = Math.abs, S = Math.sin, bell = (a, b, w, v) => smoothstep(a - w, a + w, v) * smoothstep(b + w, b - w, v);

/** a stone face, about 0.68 m high, centre of the head at the origin. o: {long, wide, brow, nose, lips, beard, ears, chin} (all about 1) */
export const faceField = ({ long = 1, wide = 1, brow = 1, nose = 1, lips = 1, beard = 0, ears = 1, chin = 1 } = {}) => (x0, y0, z) => {
  const x = x0 / wide, y = y0 / long, X = A(x); let d = ell(x, y, z, 0, 0.055, -0.03, 0.228, 0.285, 0.265); if (d > 0.35) return d * 0.8;
  d = smin(d, box(x, y, z, 0, -0.135, 0.045, 0.150, 0.165, 0.165, 0.10), 0.09); d = smax(d, z - 0.232, 0.05);       // jaw, front planed flat
  d = smin(d, ell(X, y, z, 0.118, -0.075, 0.165, 0.060, 0.085, 0.062), 0.05);                                       // cheek bones
  d = smin(d, cap(X, y, z, 0.146, 0.086, 0.180, 0.0, 0.108, 0.232, 0.023 * brow, 0.033 * brow), 0.034);             // brow, one line with the nose
  d = smax(d, -ell(X, y, z, 0.096, 0.036, 0.262, 0.060, 0.043, 0.060), 0.014);                                      // deep sockets
  d = smin(d, ell(X, y, z, 0.096, 0.030, 0.196, 0.043, 0.020, 0.026), 0.008);                                       // closed lids
  d = smin(d, cap(x, y, z, 0, 0.112, 0.230, 0, -0.050, 0.270, 0.029 * nose, 0.046 * nose), 0.024); d = smin(d, ell(X, y, z, 0.038 * nose, -0.064, 0.246, 0.027, 0.024, 0.030), 0.014);
  d = smin(d, cap(X, y, z, 0.0, -0.140, 0.236, 0.062, -0.150, 0.216, 0.017 * lips, 0.009 * lips), 0.012); d = smin(d, cap(X, y, z, 0.0, -0.180, 0.234, 0.052, -0.174, 0.214, 0.018 * lips, 0.009 * lips), 0.012); d = smax(d, -cap(X, y, z, 0, -0.160, 0.258, 0.066, -0.162, 0.234, 0.008), 0.006);
  d = smin(d, ell(x, y, z, 0, -0.262 * chin, 0.165, 0.082, 0.058, 0.072), 0.05);
  if (beard) d = smin(d, cap(x, y, z, 0, -0.26, 0.15, 0, -0.375 * beard, 0.160, 0.098, 0.062), 0.06);
  if (ears) { d = smin(d, ell(X, y, z, 0.228, 0.005, -0.015, 0.026, 0.070, 0.044), 0.02); d = smax(d, -ell(X, y, z, 0.256, 0.005, 0.004, 0.018, 0.040, 0.022), 0.010); }
  return d * 0.92;
};
/** the watcher of the pillar room: heavy long face with a beard-like chin on a serpent neck that comes out of the rock. neck: points [x, y, z, r] from the head into the wall */
export const watcherField = (neck) => { const f = faceField({ long: 1.06, brow: 1.18, nose: 1.12, lips: 1.25, beard: 0.98, chin: 1.03 }); return (x, y, z) => { const n = tube(x, y, z, neck), ring = 0.0042 * S(Math.hypot(x - neck[1][0], y * 1.2, z - neck[1][2]) * 74), h = f(x, y, z); return smin(h, n + (h > 0.05 ? ring : 0), 0.075); }; };
/** head on a short stump of neck, set into a wall niche */
export const nicheField = (o) => { const f = faceField(o); return (x, y, z) => smin(f(x, y, z), cap(x, y, z, 0, -0.16, -0.08, 0, -0.42, -0.34, 0.150, 0.19), 0.07); };

/** seated man, 2.3 m: ribs, collar bones, hands together on the belly, feet on a plinth. Seat and legs, chest, and head are carved apart at different grain */
export const MAN_BOX = [[-0.62, -0.04, -0.62], [0.62, 1.06, 0.74]], MAN_CHEST = [[-0.56, 0.98, -0.42], [0.56, 1.98, 0.30]], MAN_HEAD = [0, 2.015, -0.035];
const ribs = (X, y) => S((y + X * 0.62 - 0.05) * 72), ribZone = (X, y, z) => bell(1.15, 1.56, 0.04, y) * smoothstep(0.022, 0.05, X) * smoothstep(-0.26, -0.10, z);
/** shade in the hollows between the ribs */
export const ribTint = (c) => (B, x, y, z) => { const X = A(x), g = X < 0.33 ? ribZone(X, y, z) * smoothstep(0.35, -0.25, ribs(X, y)) : 0; B.c = c.map((v) => v * (1 - 0.34 * g)); };
export function manField(x, y, z) {
  const X = A(x); let d = box(x, y, z, 0, 0.045, 0.07, 0.47, 0.07, 0.60, 0.045); d = Math.min(d, box(x, y, z, 0, 0.36, -0.22, 0.43, 0.36, 0.32, 0.05)); // plinth and seat are one block
  if (y > 0.60) {
    d = smin(d, box(x, y, z, 0, 0.98, -0.15, 0.225, 0.30, 0.150, 0.13), 0.05); d = smin(d, box(x, y, z, 0, 1.41, -0.145, 0.300, 0.255, 0.170, 0.15), 0.13);
    const rb = ribZone(X, y, z); if (rb > 0) { const r = ribs(X, y); d -= 0.0185 * rb * (r > 0 ? r * r : -0.25 * r * r); } // ribs run down and outwards
    d = smax(d, -cap(x, y, z, 0, 1.52, 0.052, 0, 1.20, 0.045, 0.016), 0.018); d = smin(d, cap(X, y, z, 0.035, 1.590, 0.010, 0.300, 1.640, -0.075, 0.022, 0.026), 0.020); // breast bone, collar bones
    d = smin(d, sph(X, y, z, 0.335, 1.575, -0.135, 0.108), 0.07); d = smin(d, cap(X, y, z, 0.372, 1.55, -0.125, 0.415, 1.150, -0.035, 0.092, 0.074), 0.03); d = smin(d, cap(X, y, z, 0.415, 1.150, -0.035, 0.130, 1.015, 0.150, 0.072, 0.058), 0.02);
    for (let i = 0; i < 4; i++) d = smin(d, cap(X, y, z, 0.135, 1.050 - i * 0.034, 0.150, 0.014, 1.030 - i * 0.036, 0.128 + 0.012 * i, 0.020, 0.016), 0.008); // long fingers meet
    d = smin(d, cap(x, y, z, 0, 1.62, -0.13, 0, 1.90, -0.085, 0.155, 0.138), 0.09);
  }
  if (y < 1.05) { d = smin(d, cap(X, y, z, 0.165, 0.775, -0.12, 0.205, 0.785, 0.335, 0.128, 0.112), 0.05); d = smin(d, cap(X, y, z, 0.205, 0.760, 0.345, 0.198, 0.200, 0.335, 0.108, 0.086), 0.03); d = smin(d, cap(X, y, z, 0.195, 0.165, 0.330, 0.205, 0.140, 0.540, 0.068, 0.050), 0.03); d = smin(d, sph(X, y, z, 0.205, 0.790, 0.385, 0.098), 0.03); }
  return d * 0.92;
}
/** standing vulture with folded wings, about 0.95 m with its plinth */
export const VULTURE_BOX = [[-0.32, -0.03, -0.52], [0.32, 1.02, 0.56]];
export function vultureField(x, y, z) {
  const X = A(x); let d = Math.min(box(x, y, z, 0, 0.05, 0.0, 0.23, 0.06, 0.38, 0.035), box(x, y, z, 0, 0.17, 0.02, 0.105, 0.12, 0.10, 0.05)); // plinth, legs left in one block
  d = smin(d, cap(X, y, z, 0.075, 0.30, 0.02, 0.085, 0.11, 0.08, 0.075, 0.045), 0.03); for (const k of [-0.045, 0, 0.045]) d = smin(d, cap(X, y, z, 0.085, 0.115, 0.10, 0.085 + k, 0.115, 0.21, 0.024, 0.016), 0.012);
  let b = cap(x, y, z, 0, 0.60, 0.075, 0, 0.36, -0.09, 0.158, 0.150); b = smin(b, cap(x, y, z, 0, 0.36, -0.12, 0, 0.17, -0.38, 0.110, 0.060), 0.07); d = smin(d, b, 0.05);
  const fe = 0.0075 * S((y * 0.55 - z * 0.95) * 62 + X * 20) * smoothstep(0.02, -0.10, z); d = smin(d, ell(X, y - (z + 0.13) * 0.62, z, 0.145, 0.475, -0.13, 0.066, 0.170, 0.335) + fe, 0.018); // wings with quills
  d = smin(d, ell(x, y, z, 0, 0.705, 0.105, 0.118, 0.055, 0.110), 0.03); d = smin(d, tube(x, y, z, [[0, 0.70, 0.11, 0.075], [0, 0.80, 0.19, 0.058], [0, 0.865, 0.245, 0.060]]), 0.03); // ruff and neck
  d = smin(d, ell(x, y, z, 0, 0.885, 0.275, 0.066, 0.062, 0.090), 0.02); d = smin(d, tube(x, y, z, [[0, 0.880, 0.335, 0.043], [0, 0.868, 0.430, 0.034], [0, 0.815, 0.476, 0.016], [0, 0.785, 0.472, 0.007]]), 0.012); d = smax(d, -sph(X, y, z, 0.066, 0.898, 0.310, 0.019), 0.008); d = smax(d, -cap(X, y, z, 0.045, 0.852, 0.33, 0.034, 0.842, 0.44, 0.006), 0.005);
  return d * 0.9;
}
/** T-head whose narrow front is a human face: straight brow, two deep sockets, broad blunt nose, no mouth. half sizes: t across, h up, l along Z */
export const tFaceField = (t, h, l) => (x, y, z) => {
  const X = A(x), w = 0.010 * S(y * 7 + z * 3) * S(x * 9 + z * 5); let d = box(x, y - 0.03 * h * (1 - (z / l) ** 2), z, 0, 0, 0, t, h, l, 0.055) + w * 0.6;
  if (z > l - 0.3) { d = smax(d, -box(x, y, z, 0, -h * 0.50, l + 0.010, t * 0.82, h * 0.755, 0.074, 0.030), 0.018); d = smin(d, box(x, y - 0.02, z - 0.05 * clamp((0.12 - y) / 0.3), 0, -h * 0.185, l - 0.066, 0.030 + 0.034 * clamp((0.14 - y) / 0.34), h * 0.46, 0.064, 0.026), 0.022); // recessed field, nose left standing
    d = smin(d, box(x, y, z, 0, h * 0.335, l - 0.030, t * 0.97, 0.040, 0.058, 0.026), 0.018); d = smax(d, -ell(X, y, z, t * 0.47, h * 0.03, l - 0.025, 0.066, 0.062, 0.115), 0.010); }
  return d * 0.93;
};
/** saddle quern: a boat-shaped basalt slab, hollow from use; hand stone */
export const quernField = (l, w, h) => (x, y, z) => smax(ell(x, y, z, 0, h * 0.22, 0, w, h * 0.80, l), y - h * (0.42 + 0.42 * (z / l) ** 2 + 0.10 * (x / w) ** 2), 0.02) + 0.004 * S(x * 40) * S(z * 34);
export const handField = (l, r) => (x, y, z) => ell(x, y, z, 0, r * 0.7, 0, l, r * 0.72, r);
/** upright slab with a rounded opening (porthole) and a raised collar round it. hw, hh half size, th half thickness, o centre height, r half opening */
export const holeField = (hw, hh, th, o, rw, rh) => (x, y, z) => { const X = A(x), sq = (Math.pow(X / rw, 4) + Math.pow(A(y - o) / rh, 4)) ** 0.25, hole = (sq - 1) * Math.min(rw, rh); let d = box(x, y, z, 0, hh, 0, hw, hh, th, 0.05) + 0.008 * S(y * 8 + x * 5) * S(x * 11); d = smin(d, Math.max(A(hole - 0.045) - 0.045, A(z - th) - 0.028), 0.02); return smax(d, -hole, 0.02); };
