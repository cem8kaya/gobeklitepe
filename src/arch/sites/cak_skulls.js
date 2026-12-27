// Animal skulls for the building at Cakmaktepe: wild cattle, sheep, onager, gazelle. Bone as a distance field, horns as swept tubes.
// Local space: Y up, muzzle towards +Z, origin on the ground under the braincase. Each kind is built once and stamped.
import { Batch, clamp, lerp, cross, norm } from '../batch.js';
import { ell, cap, box, smin, smax, sculpt } from '../sdf.js';
const BONE = [0.62, 0.545, 0.41], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** l = whole length, w = width over the eyes, h = height; brow = how broad and flat the forehead is, snout = width of the muzzle (share of w) */
export const skullField = ({ l, w, h, brow = 0.42, snout = 0.17, boss = 0 }) => (x, y, z) => {
  const X = Math.abs(x); let d = ell(x, y, z, 0, 0.60 * h, -0.12 * l, brow * w, 0.38 * h, 0.19 * l); d = smin(d, box(x, y, z, 0, 0.74 * h, -0.02 * l, 0.30 * w, 0.14 * h, 0.12 * l, 0.10 * w), 0.10 * w);
  d = smin(d, cap(x, y, z, 0, 0.62 * h, 0.02 * l, 0, 0.36 * h, 0.60 * l, 0.31 * w, snout * w), 0.12 * w); d = smin(d, ell(X, y, z, 0.40 * w, 0.66 * h, 0.03 * l, 0.14 * w, 0.17 * h, 0.10 * l), 0.07 * w); d = smin(d, cap(X, y, z, 0.38 * w, 0.44 * h, 0.12 * l, 0.42 * w, 0.42 * h, -0.10 * l, 0.045 * w), 0.05 * w); // orbits, cheek arch
  d = smin(d, box(X, y, z, 0.20 * w, 0.17 * h, 0.26 * l, 0.055 * w, 0.17 * h, 0.17 * l, 0.03 * w), 0.05 * w); d = smin(d, cap(X, y, z, 0.07 * w, 0.20 * h, 0.52 * l, 0.075 * w, 0.12 * h, 0.71 * l, 0.06 * w, 0.045 * w), 0.05 * w); // teeth, front of the muzzle
  if (boss) d = smin(d, cap(X, y, z, 0.28 * w, 0.84 * h, -0.20 * l, (0.42 + boss) * w, 0.88 * h, -0.21 * l, 0.15 * w), 0.06 * w);
  d = smax(d, -ell(X, y, z, 0.53 * w, 0.66 * h, 0.05 * l, 0.15 * w, 0.125 * h, 0.066 * l), 0.03 * w); return smax(d, -ell(x, y, z, 0, 0.44 * h, 0.66 * l, 0.105 * w, 0.17 * h, 0.13 * l), 0.03 * w); // eye sockets, nose opening
};
/** curved horn through points [x, y, z, r]; ringed like a sheep's horn when rib > 0 */
export function horn(B, pts, { n = 14, seg = 8, rib = 0, c0 = [0.26, 0.20, 0.13], c1 = [0.13, 0.105, 0.08] } = {}) {
  const at = (t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), P = (k) => pts[clamp(k, 0, pts.length - 1)]; return [0, 1, 2, 3].map((k) => cr(P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k], f - i)); }; let X = null, prev = null;
  for (let i = 0; i <= n; i++) { const t = i / n, p = at(t), q = at(Math.min(1, t + 0.01)), o = at(Math.max(0, t - 0.01)), d = norm([q[0] - o[0], q[1] - o[1], q[2] - o[2]]); if (!X) X = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)); { const k = X[0] * d[0] + X[1] * d[1] + X[2] * d[2]; X = norm([X[0] - d[0] * k, X[1] - d[1] * k, X[2] - d[2] * k]); } const Y = cross(d, X), r = Math.max(0.0015, p[3] * (1 + rib * (i % 2 ? 1 : -1))), row = []; B.c = [0, 1, 2].map((k) => lerp(c0[k], c1[k], t)); B.ao = rib && i % 2 === 0 ? 0.7 : 1;
    for (let j = 0; j <= seg; j++) { const a = j / seg * 6.2832, c = Math.cos(a), s = Math.sin(a), N = [0, 1, 2].map((k) => X[k] * c + Y[k] * s); row.push(B.v(p[0] + N[0] * r, p[1] + N[1] * r, p[2] + N[2] * r, N[0], N[1], N[2])); } if (prev) for (let j = 0; j < seg; j++) B.quad(prev[j], prev[j + 1], row[j + 1], row[j]); prev = row; }
  B.ao = 1;
}
const both = (B, pts, o) => { horn(B, pts, o); horn(B, pts.map(([x, y, z, r]) => [-x, y, z, r]), o); };
const KINDS = {
  cattle: { f: { l: 0.62, w: 0.29, h: 0.25, brow: 0.44, snout: 0.20, boss: 0.14 }, cell: 0.023, horns: (B) => both(B, [[0.15, 0.222, -0.13, 0.054], [0.30, 0.225, -0.12, 0.050], [0.43, 0.25, -0.02, 0.042], [0.48, 0.35, 0.10, 0.029], [0.43, 0.47, 0.15, 0.010]], { n: 14, seg: 9 }) },
  sheep: { f: { l: 0.27, w: 0.135, h: 0.13, brow: 0.45, snout: 0.16, boss: 0.02 }, cell: 0.0125, lift: 0.035, horns: (B) => both(B, Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = 1.25 + t * 4.7, R = 0.108 * (1 - 0.18 * t); return [0.034 + 0.115 * t, 0.105 + R * Math.sin(a), -0.075 + R * Math.cos(a), 0.033 * (1 - t) ** 0.6 + 0.005]; }), { n: 26, seg: 8, rib: 0.07, c0: [0.34, 0.27, 0.17], c1: [0.20, 0.155, 0.10] }) },
  onager: { f: { l: 0.50, w: 0.19, h: 0.20, brow: 0.38, snout: 0.19 }, cell: 0.0175 },
  gazelle: { f: { l: 0.20, w: 0.09, h: 0.09, brow: 0.45, snout: 0.15 }, cell: 0.0095, horns: (B) => both(B, [[0.017, 0.078, -0.025, 0.0135], [0.030, 0.150, -0.058, 0.0115], [0.052, 0.220, -0.075, 0.0085], [0.058, 0.280, -0.062, 0.0055], [0.044, 0.325, -0.040, 0.002]], { n: 14, seg: 6, rib: 0.09, c0: [0.19, 0.15, 0.11], c1: [0.10, 0.08, 0.065] }) },
};
export function skull(kind, q) { const K = KINDS[kind], F = K.f, T = new Batch({ n: 3000 }); T.set({ c: BONE, dress: 0.9, seed: 0.2, earth: 0, foot: 0 }); const f = skullField(F), h = K.cell * (q.low ? 1.3 : 1); sculpt(T, f, [-0.66 * F.w, -0.03, -0.36 * F.l], [0.66 * F.w, 1.12 * F.h, 0.80 * F.l], h, { tint: (B, x, y, z) => { const k = clamp(0.82 + 0.5 * (y / F.h) - 0.10 * Math.abs(Math.sin(z * 40 + x * 23))); B.c = [BONE[0] * k, BONE[1] * k * lerp(0.95, 1, k), BONE[2] * k * lerp(0.86, 1, k)]; } }); T.set({ dress: 0.95 }); K.horns?.(T); if (K.lift) for (let i = 0; i < T.nv; i++) T.P[i * 3 + 1] += K.lift; return T; }
