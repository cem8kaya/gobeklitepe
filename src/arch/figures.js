// Sculptures as signed distance fields. Local space: Y up, front = +Z, metres. Simplified, original interpretations.
import { ell, cap, box, smin, smax, tube, sph } from './sdf.js';
const A = Math.abs;
/** life-size boar on a plinth: high shoulders, long wedge snout, tusks */
export const BOAR_BOX = [[-0.36, -0.03, -0.80], [0.36, 0.80, 0.86]];
export function boarField(x, y, z) {
  const X = A(x); let d = ell(x, y, z, 0, 0.44, -0.12, 0.20, 0.22, 0.50); d = smin(d, ell(x, y, z, 0, 0.49, 0.18, 0.19, 0.23, 0.26), 0.12); d = smin(d, cap(x, y, z, 0, 0.45, 0.36, 0, 0.33, 0.72, 0.135, 0.062), 0.09);
  d = smin(d, box(x, y, z, 0, 0.66, 0.0, 0.028, 0.055, 0.38, 0.02), 0.07); // mane
  d = smin(d, cap(X, y, z, 0.13, 0.36, 0.22, 0.135, 0.08, 0.24, 0.072, 0.05), 0.05); d = smin(d, cap(X, y, z, 0.12, 0.38, -0.40, 0.13, 0.08, -0.38, 0.085, 0.052), 0.05); // legs
  d = smin(d, cap(X, y, z, 0.10, 0.58, 0.36, 0.13, 0.69, 0.33, 0.035, 0.012), 0.03); // ears
  d = smin(d, cap(X, y, z, 0.055, 0.32, 0.62, 0.085, 0.405, 0.655, 0.020, 0.008), 0.012); // tusks
  d = smax(d, -sph(X, y, z, 0.105, 0.475, 0.505, 0.022), 0.012); d = smax(d, -cap(X, y, z, 0.09, 0.315, 0.52, 0.045, 0.29, 0.76, 0.010), 0.012); d = smax(d, -sph(X, y, z, 0.022, 0.335, 0.79, 0.012), 0.008);
  d = Math.min(d, cap(x, y, z, 0.0, 0.52, -0.60, 0.05, 0.36, -0.66, 0.02, 0.014)); return Math.min(d, box(x, y, z, 0, 0.03, -0.04, 0.24, 0.06, 0.62, 0.03));
}
/** traces of red and black pigment, as on the painted boar from Building D */
export function boarTint(B, x, y, z) { const d = Math.sin(x * 31 + z * 17) * Math.sin(y * 27 - z * 23); if (z > 0.55 && y < 0.36 && y > 0.2) B.c = [0.36, 0.10, 0.05]; else if (y > 0.62 && A(x) < 0.06) B.c = [0.12, 0.10, 0.09]; else if (y > 0.2 && d > 0.35) B.c = [0.46, 0.26, 0.17]; else B.c = [0.55, 0.49, 0.40]; }
/** standing figure, hands together in front, V-shaped collar, deep eye sockets, no mouth (in the manner of the Urfa statue) */
export const HUMAN_BOX = [[-0.36, -0.04, -0.26], [0.36, 1.90, 0.30]];
export function humanField(x, y, z) {
  const X = A(x); let d = box(x, y, z, 0, 0.55, 0, 0.17, 0.62, 0.13, 0.10); d = smin(d, box(x, y, z, 0, 1.12, 0, 0.225, 0.30, 0.135, 0.11), 0.12);
  d = smin(d, ell(x, y, z, 0, 1.63, 0.01, 0.135, 0.185, 0.145), 0.05); d = smin(d, cap(X, y, z, 0.225, 1.32, 0, 0.265, 0.98, 0.03, 0.068, 0.056), 0.03); d = smin(d, cap(X, y, z, 0.265, 0.98, 0.03, 0.05, 0.82, 0.165, 0.054, 0.040), 0.025);
  for (let i = 0; i < 3; i++) d = smin(d, cap(X, y, z, 0.075, 0.80 - i * 0.035, 0.165, 0.012, 0.74 - i * 0.03, 0.172, 0.014, 0.010), 0.008);
  d = smin(d, cap(x, y, z, 0, 1.70, 0.135, 0, 1.585, 0.175, 0.020, 0.030), 0.03); d = smin(d, box(x, y, z, 0, 1.725, 0.125, 0.085, 0.018, 0.03, 0.015), 0.03); d = smin(d, ell(X, y, z, 0.14, 1.635, 0.0, 0.018, 0.045, 0.03), 0.02);
  d = smax(d, -ell(X, y, z, 0.052, 1.675, 0.155, 0.026, 0.030, 0.032), 0.012); // eye sockets
  for (const k of [0, 0.045]) d = smin(d, cap(X, y, z, 0.15, 1.40 - k, 0.105, 0.0, 1.20 - k, 0.142, 0.013, 0.013), 0.008); return d; // double collar
}
/** head in the bedrock wall of Karahantepe Structure AB: long serpent-like neck, heavy brow, narrow beard. Head looks along +Z */
export const HEAD_BOX = [[-0.62, -1.15, -1.55], [0.62, 0.66, 0.52]];
export function headField(x, y, z) {
  const X = A(x); let d = ell(x, y, z, 0, 0.02, 0.05, 0.255, 0.345, 0.285); d = smin(d, box(x, y, z, 0, -0.16, 0.10, 0.17, 0.17, 0.17, 0.12), 0.08);
  d = smin(d, box(x, y, z, 0, 0.125, 0.275, 0.195, 0.034, 0.055, 0.03), 0.06); // brow
  d = smin(d, cap(x, y, z, 0, 0.12, 0.30, 0, -0.015, 0.375, 0.038, 0.050), 0.035); // nose
  d = smax(d, -ell(X, y, z, 0.098, 0.045, 0.325, 0.058, 0.042, 0.05), 0.03); d = smin(d, ell(X, y, z, 0.098, 0.040, 0.268, 0.040, 0.026, 0.030), 0.012); // sockets, lids
  d = smin(d, ell(x, y, z, 0, -0.128, 0.312, 0.092, 0.027, 0.042), 0.012); d = smin(d, ell(x, y, z, 0, -0.186, 0.306, 0.084, 0.027, 0.042), 0.012); d = smax(d, -cap(X, y, z, 0, -0.157, 0.352, 0.080, -0.157, 0.318, 0.011), 0.008); // lips
  d = smin(d, cap(x, y, z, 0, -0.28, 0.20, 0, -0.43, 0.23, 0.085, 0.050), 0.05); // beard
  d = smin(d, ell(X, y, z, 0.262, 0.0, 0.02, 0.03, 0.075, 0.05), 0.03); d = smax(d, -ell(X, y, z, 0.292, 0.0, 0.035, 0.016, 0.040, 0.026), 0.012); // ears
  const n = tube(x, y, z, [[0, -0.14, -0.08, 0.175], [0, -0.42, -0.20, 0.185], [0, -0.72, -0.42, 0.20], [0, -0.78, -0.76, 0.225], [0, -0.60, -1.10, 0.27], [0, -0.50, -1.60, 0.36]]); return smin(d, n, 0.10) + 0.004 * Math.sin(y * 60 + z * 60) * (z < -0.16 ? 1 : 0); // neck ringed like a snake
}
/** slender rock-cut post: slight swelling, softly rounded flat top; k varies the shape */
export const postField = (h, r, k) => (x, y, z) => { const t = y / h, R = r * (1.10 - 0.20 * t + 0.10 * Math.sin(t * 5 + k * 6)) , ax = x - 0.05 * Math.sin(t * 2.4 + k * 9), az = z - 0.04 * Math.sin(t * 2 + k * 5); const q = Math.pow(A(ax) ** 2.6 + A(az * 1.12) ** 2.6, 1 / 2.6) - R; return smax(smin(q, y - 0.0, 0.16), y - h, 0.13); };
export const bowlField = (R, h) => (x, y, z) => { const r = Math.hypot(x, z); let d = smax(Math.hypot(r, (y - h) * 0.95) - R, y - h, 0.05); d = smin(d, smax(r - R * 0.64, y - 0.13, 0.03), 0.05); d = smax(d, -y, 0.02); return smax(d, -(Math.hypot(r, (y - h - 0.05) * 1.35) - R * 0.80), 0.04); };
/** hollowed block (trough): outer half sizes hx, h, hz */
export const troughField = (hx, h, hz) => (x, y, z) => smax(box(x, y, z, 0, h / 2, 0, hx, h / 2, hz, 0.13) + 0.012 * Math.sin(x * 9 + 2) * Math.sin(z * 11), -box(x, y, z, 0, h * 0.72 + 0.2, 0, hx - 0.15, h * 0.42 + 0.2, hz - 0.14, 0.13), 0.05);
