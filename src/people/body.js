// Anatomy: signed-distance body, head, hands and feet -> simplified skinned mesh sections.
import { Sdf, Field, smin, surfaceNets } from './sdf.js';
import { BI, AD, LEN } from './rig.js';
import { reduce, clip, KIND, lin } from './builder.js';
import { grown, once, mirror } from './templates.js';
import { clamp, lerp, smoothstep } from '../core/rng.js';
const ss = smoothstep;
/** head geometry is scaled about the head joint (children have larger heads) */
export const HEAD_O = [0, 1.522, 0.004];
export function shapes(S, rig) {
  const f = S.sex === 'f' ? 1 : 0, ch = S.age === 'child' ? 1 : 0, el = S.age === 'elder' ? 1 : 0, g = S.girth ?? 1, sx = rig.shX, hx = rig.hipX, m = (S.muscle ?? 1) * (ch ? 0.72 : 1) * (f ? 0.84 : 1);
  // --- torso
  const T = new Sdf(); const wx = lerp(0.128, 0.114, f) * g * (ch ? 0.86 : 1), px = lerp(0.142, 0.155, f) * g * (ch ? 0.84 : 1), rx = lerp(0.150, 0.129, f) * g * (ch ? 0.82 : 1), zz = g * (ch ? 0.9 : 1), belly = (S.belly ?? 0) + el * 0.006;
  T.ell(0, 0.935, -0.004, px, 0.105, 0.104 * zz, 0.05); T.ell(0, 1.06, 0.002 + belly, wx, 0.13, 0.088 * zz + belly, 0.07); T.ell(0, 1.235, -0.012, rx, 0.165, lerp(0.107, 0.097, f) * zz, 0.07);
  T.ell(0, 1.355, -0.022, sx * 0.90, 0.066, 0.078 * zz, 0.06); T.sym('ell', sx * 0.66, 1.30, -0.030, 0.050 * (1 - ch * 0.15), 0.085, 0.058 * zz, 0.05); T.sym('ell', 0.070 * g, 1.295, 0.050 * zz - ch * 0.018, 0.07, 0.052, 0.036 - f * 0.008, 0.04); T.sym('cap', 0.085, 1.392, -0.022, sx * 0.94, 1.392, -0.022, 0.034 * m + 0.004, 0.036 * m + 0.004, 0.05); if (f && !ch) T.sym('ell', 0.066, 1.262, 0.068, 0.056, 0.056, 0.048, 0.03);
  T.sym('ell', hx * 0.82, 0.905, -0.052, 0.078 * g, 0.084, 0.066 * zz, 0.05); T.sym('cap', 0.022, 1.475, -0.032, sx * 0.80, 1.398, -0.026, 0.032 * m + 0.004, 0.030 * m + 0.004, 0.04); T.sym('ell', 0.075, 1.30, -0.078, 0.07, 0.09, 0.03, 0.05);
  // neck
  const nr = lerp(0.053, 0.0415, f) * (ch ? 0.82 : 1); T.cap(0, 1.39, -0.028, 0, 1.545, 0.0, nr * 1.08, nr, 0.045);
  // --- arms
  const A = new Sdf(), arm = (s) => { const P = (d, y = 0, z = 0) => [s * (sx + AD[0] * d) + s * 0.766 * y, 1.385 + AD[1] * d + 0.643 * y, -0.02 + z], e = LEN.upper, w = e + LEN.fore, k = 0.03; // y = offset to the outer side
    A.ell(...P(0.022, 0.0, 0), 0.052 * m + 0.003, 0.054 * m + 0.003, 0.054 * m + 0.003, 0.045); A.cap(...P(0.02, 0.004), ...P(0.13, 0.008), 0.052 * m + 0.002, 0.041 * m + 0.002, k); A.cap(...P(0.02), ...P(e), 0.044 * m + 0.002, 0.032 * m + 0.004, k);
    A.cap(...P(0.10, -0.004, 0.010), ...P(0.20, -0.004, 0.012), 0.036 * m, 0.031 * m, k); A.cap(...P(0.09, 0.0, -0.014), ...P(0.20, 0.0, -0.012), 0.033 * m, 0.028 * m, k);
    A.cap(...P(e - 0.015, 0, -0.006), ...P(e + 0.02, 0, -0.008), 0.030 * m + 0.003, 0.028 * m + 0.003, k); A.cap(...P(e + 0.045, 0.004, 0.004), ...P(w - 0.01), 0.037 * m + 0.002, 0.0225 * m + 0.002, k); A.cap(...P(w - 0.05, 0, 0.004), ...P(w + 0.02, 0, 0.004), 0.0235 * m + 0.002, 0.021 * m + 0.002, 0.02); }; arm(1); arm(-1);
  // --- legs
  const L = new Sdf(), lr = m * 0.5 + 0.5; for (const s of [1, -1]) { const h = hx * s, k = (hx + 0.004) * s, a = (hx + 0.007) * s; L.cap(h * 1.02, 0.86, 0, k, 0.50, 0.004, 0.077 * lr * g, 0.049 * lr, 0.04); L.cap(h * 0.86, 0.84, 0.004, k * 0.97, 0.62, 0.0, 0.07 * lr * g, 0.047 * lr, 0.03); L.ell(k * 1.01, 0.68, 0.022, 0.05 * lr, 0.13, 0.05 * lr, 0.04);
    L.cap(k, 0.50, 0.004, k, 0.44, 0.0, 0.047 * lr, 0.043 * lr, 0.03); L.ell(k, 0.478, 0.034, 0.026, 0.032, 0.022, 0.025); L.cap(k, 0.45, -0.002, a, 0.09, -0.012, 0.043 * lr, 0.0275 * lr + 0.002, 0.03); L.ell(k * 1.04, 0.345, -0.030, 0.040 * lr, 0.092, 0.040 * lr, 0.035); L.ell(k * 0.86, 0.33, -0.024, 0.033 * lr, 0.075, 0.036 * lr, 0.03); foot(L, a, s); }
  return { T, A, L, f, ch, el, m, g };
}
function foot(L, x, s) { // ankle at (x, .075, -.012), toes point +Z and slightly out
  L.ell(x + 0.024 * s, 0.078, -0.012, 0.012, 0.014, 0.012, 0.012); L.ell(x - 0.024 * s, 0.084, -0.006, 0.012, 0.014, 0.012, 0.012); L.ell(x, 0.036, -0.045, 0.029, 0.034, 0.034, 0.022); L.cap(x, 0.06, -0.006, x + 0.002 * s, 0.036, 0.085, 0.033, 0.021, 0.03); L.ell(x + 0.004 * s, 0.022, 0.095, 0.040, 0.019, 0.040, 0.03); L.cap(x + 0.012 * s, 0.022, -0.03, x + 0.020 * s, 0.02, 0.09, 0.018, 0.018, 0.02);
  L.cap(x - 0.022 * s, 0.018, 0.115, x - 0.020 * s, 0.0165, 0.158, 0.0165, 0.0135, 0.010); for (let i = 0; i < 4; i++) L.cap(x + (0.002 + i * 0.0135) * s, 0.016, 0.118 - i * 0.006, x + (0.004 + i * 0.0145) * s, 0.0125, 0.150 - i * 0.0095, 0.0115 - i * 0.0008, 0.0092 - i * 0.0006, 0.006); }
/** a hand; s = +1 left, -1 right. (a along the hand, n towards the palm side, t towards the thumb) */
export function handFrame(s, rig) { const w = LEN.upper + LEN.fore, O = [s * (rig.shX + AD[0] * w), 1.385 + AD[1] * w, -0.02], D = [AD[0] * s, AD[1], 0], N = [-0.766 * s, -0.643, 0]; return { O, D, N, at: (a, n, t) => [O[0] + D[0] * a + N[0] * n, O[1] + D[1] * a + N[1] * n, O[2] + t] }; }
function handSdf(s, rig, k) { const H = new Sdf(), F = handFrame(s, rig).at, c = (a, b, ra, rb, kk) => H.cap(...F(...a), ...F(...b), ra * k, rb * k, kk); c([-0.06, 0, 0.004], [0.014, 0, 0.004], 0.0255, 0.0225, 0.02); const t = [0.0285, 0.0095, -0.0095, -0.027], l = [0.070, 0.079, 0.073, 0.057];
  for (let i = 0; i < 4; i++) c([0.012, 0.001, t[i] * 0.55], [0.086, -0.002, t[i]], 0.0135, 0.0112, 0.018); c([0.03, 0.006, 0.012], [0.075, 0.006, -0.012], 0.014, 0.012, 0.02); c([0.02, 0.005, 0.018], [0.05, 0.012, 0.040], 0.0155, 0.0118, 0.016); c([0.05, 0.012, 0.040], [0.088, 0.016, 0.052], 0.0112, 0.0082, 0.008);
  for (let i = 0; i < 4; i++) { const e = 0.086 + l[i]; c([0.084, -0.001, t[i]], [0.084 + l[i] * 0.55, 0.0035, t[i] * 1.03], 0.0101, 0.0091, 0.0045); c([0.084 + l[i] * 0.55, 0.0035, t[i] * 1.03], [e, 0.010, t[i] * 1.02], 0.0091, 0.0073, 0.0045); } return H; }
export function headSdf(S) { // unscaled head; F = face features 0..1-ish
  const F = { nose: 1, brow: 1, jaw: 1, cheek: 1, chin: 1, lips: 1, len: 0, width: 1, ...S.face }, f = S.sex === 'f' ? 1 : 0, ch = S.age === 'child' ? 1 : 0, el = S.age === 'elder' ? 1 : 0, H = new Sdf(), jw = lerp(1, 0.84, f) * F.jaw * (ch ? 0.92 : 1), w = F.width * (f && !ch ? 0.965 : 1); if (f) F.lips *= 1.25;
  H.ell(0, 1.622, -0.016, 0.0735 * w, 0.079, 0.093, 0.03); H.ell(0, 1.632, 0.026, 0.060 * w, 0.050, 0.053, 0.04); H.ell(0, 1.562, 0.026, 0.056 * w, 0.066, 0.052, 0.04); H.ell(0, 1.522, 0.026, 0.049 * jw, 0.034, 0.046, 0.03); H.sym('ell', 0.045 * jw, 1.527, -0.002, 0.018, 0.022, 0.024, 0.03);
  const cy = 1.4955 - F.len * 0.006 + ch * 0.006; H.ell(0, cy, 0.0655 + 0.004 * F.chin, 0.0185 * jw, 0.015, 0.0145, 0.026); H.sym('ell', 0.041 * w, 1.572 + 0.002 * F.cheek, 0.0525, 0.020, 0.0135 + ch * 0.004, 0.0185 + (F.cheek - 1) * 0.004, 0.022); if (ch || f) H.sym('ell', 0.034, 1.545, 0.052, 0.02, 0.018, 0.02, 0.03);
  const br = (0.0105 - 0.0035 * f - 0.005 * ch) * F.brow; H.sym('cap', 0.010, 1.6115, 0.0795, 0.043 * w, 1.6135, 0.060, br, br * 0.9, 0.020); // brow
  H.sym('ell', 0.0318, 1.5935, 0.0868, 0.0185, 0.0118, 0.0145, 0.012, 0, 0, -1); // orbits
  const nl = 0.012 * F.nose * (ch ? 0.55 : 1); H.cap(0, 1.606, 0.0795, 0, 1.5665, 0.0885 + nl, 0.0074, 0.0098 - f * 0.0012 - ch * 0.001, 0.012); H.ell(0, 1.5625, 0.0905 + nl, 0.0108, 0.0088, 0.0098, 0.008); H.sym('ell', 0.0118 - ch * 0.002, 1.5595, 0.0835 + nl * 0.4, 0.0078, 0.0068, 0.0098, 0.006);
  H.ell(0, 1.5335, 0.0705, 0.0300, 0.0185, 0.0150, 0.022); H.sym('ell', 0.0070, 1.5388, 0.0832, 0.0150, 0.0046 * F.lips, 0.0052, 0.008); H.ell(0, 1.5280, 0.0822, 0.0170, 0.0052 * F.lips, 0.0062, 0.008); // mouth
  { const ex = 0.0735 * w - 0.0735, R = [[0.0715, 1.584, 0.004], [0.0755, 1.6035, 0.002], [0.0800, 1.6135, -0.0085], [0.0845, 1.6050, -0.0195], [0.0835, 1.5860, -0.0205], [0.0785, 1.5680, -0.0120], [0.0735, 1.5585, -0.0030]]; for (let i = 0; i < 6; i++) { const a = R[i], b = R[i + 1]; H.sym('cap', a[0] + ex, a[1], a[2], b[0] + ex, b[1], b[2], i === 0 ? 0.0036 : 0.0040, i === 5 ? 0.0058 : 0.0040, 0.004); } H.sym('ell', 0.0770 + ex, 1.5865, -0.0075, 0.0070, 0.0285, 0.0155, 0.007, -0.16, 0.10); } // ears
  if (el) H.sym('ell', 0.047, 1.548, 0.062, 0.016, 0.017, 0.010, 0.014, 0, 0.4, -1); // sunken cheeks of age
  return H; }
/** weights along the torso + arm/leg chains for a bind-space point */
export function makeWeights(Z, rig) {
  const w = [], b = BI; return (x, y, z, only) => {
    w.length = 0; const s = x >= 0 ? 1 : -1, k = s > 0 ? 'L' : 'R', sx = rig.shX, dT = Z.T.eval(x, y, z), dA = Z.A.eval(x, y, z), rx = Math.abs(x) - sx, ry = y - 1.385, t = rx * AD[0] + ry * AD[1]; let arm = y > 0.9 && Math.abs(x) > 0.05 ? ss(-0.030, 0.032, dT - dA) : 0; if (only === 'torso') arm *= 0.0; if (t > 0.16) arm = Math.max(arm, Math.abs(x) > 0.22 ? 1 : 0);
    if (arm > 0.002) { const e = LEN.upper, wr = e + LEN.fore, fo = ss(e - 0.036, e + 0.036, t), tw = ss(e + 0.05, e + 0.20, t), ha = ss(wr - 0.026, wr + 0.012, t); w.push(b['arm' + k], arm * (1 - fo), b['fore' + k], arm * fo * (1 - tw), b['tw' + k], arm * fo * tw * (1 - ha), b['hand' + k], arm * ha); }
    const r = 1 - arm; if (r > 0.002) { const leg = ss(0.985, 0.815, y + (z < 0 ? -z * 0.35 : 0) - Math.max(0, Math.abs(x) - 0.05) * 0.4), L = ss(-0.018, 0.018, x);
      if (leg > 0) for (const [kk, q] of [['L', L], ['R', 1 - L]]) { if (q <= 0) continue; const kn = ss(0.525, 0.428, y), an = ss(0.112, 0.062, y), to = y < 0.1 ? ss(0.100, 0.136, z) : 0, a = r * leg * q; w.push(b['thigh' + kk], a * (1 - kn), b['shin' + kk], a * kn * (1 - an), b['foot' + kk], a * an * (1 - to), b['toe' + kk], a * an * to); }
      const up = r * (1 - leg); if (up > 0.002) { const sp = ss(0.975, 1.085, y), c = ss(1.12, 1.26, y), n = ss(1.405, 1.478, y + Math.max(0, z) * 0.15), h = ss(1.485, 1.548, y + z * 0.55 + Math.max(0, 0.03 - Math.abs(z)) * 0), cl = ss(0.15, 0.03, Math.hypot(rx, ry * 0.9, z + 0.02)) * 0.75 * (1 - n); w.push(b.hips, up * (1 - sp), b.spine, up * sp * (1 - c), b.chest, up * c * (1 - n) * (1 - cl), b['clav' + k], up * c * (1 - n) * cl, b.neck, up * n * (1 - h), b.head, up * n * h); } }
    return w.slice(); };
}
/** signed distance (m) to the edge of the upper garment, > 0 = covered */
export function garmentFn(S, Z, rig) {
  const top = S.top || 'tunic'; return (x, y, z) => {
    const dT = Z.T.eval(x, y, z), t = (Math.abs(x) - rig.shX) * AD[0] + (y - 1.385) * AD[1]; let g = 1;
    if (top === 'wrap') { const d = ((y - 1.268) - (x + 0.150) * 0.93) * 0.732 + 0.006 * Math.sin(x * 26); g = Math.min(-d, 0.020 - dT); if (z < 0 && x < -0.1) g = Math.min(-d, 0.020 - dT); } // hide passed under the right arm, pinned on the left shoulder
    else { const vy = top === 'vneck' ? Math.max(0, z + 0.02) * 0.9 : 0, nd = Math.hypot(x * (1.05 + vy * 3), (y - 1.475 + vy * 0.25) * 0.9, (z + 0.018) * 0.95) - (0.082 + (S.neckR ?? 0)); g = nd; if (top === 'sleeve') g = Math.min(g, Math.max(0.018 - dT, (S.sleeve ?? 0.15) - t)); else g = Math.min(g, 0.018 - dT); }
    if (y < 0.98) g = Math.max(-1, y - ((S.skirt ?? 0.5) + 0.06)); if (y > 1.42) g = Math.min(g, 1.462 - y); return g; }; // under the skirt the legs count as covered
}
const skinAO = (Z, x, y, z, nx, ny, nz) => { let a = 1; for (const d of [0.02, 0.05]) { const q = Math.min(Z.T.eval(x + nx * d, y + ny * d, z + nz * d), Z.A.eval(x + nx * d, y + ny * d, z + nz * d), Z.L.eval(x + nx * d, y + ny * d, z + nz * d)); a -= clamp((d - q) / d) * 0.3; } return a; };
/** the body in steps (a generator): one part per step, so that a guest can be made over several frames */
export function* bodySteps(B, S, rig, hs) {
  const Z = shapes(S, rig), full = new Sdf().add(Z.T).add(Z.A).add(Z.L), W = makeWeights(Z, rig), G = garmentFn(S, Z, rig), skin = lin(S.skin), q = S.detail ?? 1, wr = LEN.upper + LEN.fore;
  const H = headSdf(S).scaled(hs, HEAD_O), hsd = (x, y, z) => H.eval(x, y, z), nsF = new Field([Z.T, H], 0.022), neckSkull = (x, y, z) => nsF.eval(x, y, z), fAll = new Field([full, H], 0.022);
  const armT = (x, y) => (Math.abs(x) - rig.shX) * AD[0] + (y - 1.385) * AD[1], cut = 1.468;
  // body. grp = people who share a mesh topology (same skeleton); weights and occlusion belong to the topology
  const grp = (S.age === 'child' ? 'c' : S.sex) + ':', raw = (k, make) => once(grp + k, make), kq = '@' + q;
  let m = grown(grp + 'body' + kq, fAll, () => { const r = raw('bodyRaw', () => clip(surfaceNets(fAll, [-0.62, 0.06, -0.22], [0.62, cut + 0.03, 0.24], 0.0155), (x, y, z) => y < cut + 0.008 && y > 0.086 && !(armT(x, y) > wr + 0.004 && y < 1.1 && Math.abs(x) > 0.2))), o = reduce(r, 2350 * q); o.w = []; o.ao = []; for (let i = 0; i < o.pos.length; i += 3) { const [x, y, z] = [o.pos[i], o.pos[i + 1], o.pos[i + 2]]; o.w.push(W(x, y, z)); o.ao.push(skinAO(Z, x, y, z, o.nor[i], o.nor[i + 1], o.nor[i + 2])); } return o; });
  B.section('body').mesh(m, (x, y, z, a, b, c, i) => { const g = G(x, y, z), under = Math.abs(x) < 0.2 ? ss(0.40, 0.58, y) * (1 - ss(0.95, 1.0, y)) : 0, lift = g > 0 ? 0.0065 * ss(0, 0.012, g) + 0.004 * ss(0.03, 0.10, g) * ss(1.30, 1.10, y) : 0; return { c: skin, kind: KIND.skin, edge: g, ao: m.ao[i] * (1 - 0.3 * under), w: m.w[i], lift: y > 0.99 ? lift : 0, u: S.sex === 'm' ? 1 : 0 }; });
  yield;
  // hands
  let hL = null; for (const s of [1, -1]) { const k = s > 0 ? 'L' : 'R', hk = (S.sex === 'f' ? 0.92 : 1.0) * (S.age === 'child' ? 0.95 : 1), hf = handSdf(s, rig, hk), fr = handFrame(s, rig), mkA = (a1, h1) => ({ eval: (x, y, z) => { const t = armT(x, y); return t < wr + 0.012 ? lerp(a1.eval(x, y, z), h1.eval(x, y, z), ss(wr - 0.012, wr + 0.012, t)) : h1.eval(x, y, z); }, prune: (x, y, z, R) => mkA(a1.prune(x, y, z, R), h1.prune(x, y, z, R)) }), fA = mkA(Z.A, hf);
    const c = fr.at(0.07, 0, 0), mk = () => reduce(clip(surfaceNets(fA, [c[0] - 0.10, c[1] - 0.115, -0.085], [c[0] + 0.10, c[1] + 0.105, 0.065], 0.0052), (x, y) => armT(x, y) > wr - 0.004), 460 * q, { wn: 0.25 }), h = s > 0 ? (hL = grown(`${grp}${S.sex}hand${kq}`, fA, mk, { keep: (x, y) => armT(x, y) > wr + 0.03 })) : mirror(hL);
    B.section('hand' + k).mesh(h, (x, y, z) => { const a = armT(x, y) - wr, tz = z + 0.02, th = ss(0.030, 0.040, tz - Math.max(0, a - 0.06) * 0.08) * ss(0.026, 0.045, a) * (1 - ss(0.102, 0.112, a)) , f1 = ss(0.076, 0.098, a) * (1 - th), f2 = ss(0.118, 0.134, a) * (1 - th), wh = ss(-0.026, 0.012, a), b = BI; const pn = (x - fr.O[0]) * fr.N[0] + (y - fr.O[1]) * fr.N[1]; const palm = ss(0.004, 0.014, pn); return { c: [skin[0] * (1 + 0.22 * palm), skin[1] * (1 + 0.16 * palm), skin[2] * (1 + 0.16 * palm)], kind: KIND.skin, edge: -1, ao: 1, w: [b['tw' + k], (1 - wh), b['hand' + k], wh * (1 - f1 - th), b['finA' + k], f1 * (1 - f2) * wh, b['finB' + k], f1 * f2 * wh, b['thumb' + k], th * wh] }; }); }
  yield;
  // feet + shoes
  let fL = null, sL = null; for (const s of [1, -1]) { const x0 = (rig.hipX + 0.01) * s, box = [[x0 - 0.075, -0.012, -0.10], [x0 + 0.075, 0.125, 0.19]], fm = s > 0 ? (fL = grown(`${grp}foot${kq}`, Z.L, () => reduce(clip(surfaceNets(Z.L, ...box, 0.0066), (x, y) => y < 0.1), 330 * q), { steps: 1 })) : mirror(fL); B.section('feet').mesh(fm, (x, y, z) => ({ c: skin, kind: KIND.skin, edge: -1, ao: 0.75 + 0.25 * ss(0, 0.05, y), w: W(x, y, z) }));
    const shoe = () => new Field([Z.L], 0.02, (d0, x, y, z) => { const d = d0 - 0.0085, sole = Math.hypot(Math.max(0, d + 0.012), y - 0.004) - 0.010; return Math.max(smin(d, sole, 0.008), -(y + 0.002)); }), sm2 = s > 0 ? (sL = once(`${grp}shoe${kq}`, () => reduce(clip(surfaceNets(shoe(), [x0 - 0.085, -0.014, -0.115], [x0 + 0.085, 0.175, 0.205], 0.0078), (x, y, z) => y < 0.150 + 0.01 * Math.sin(z * 60)), 330 * q))) : mirror(sL);
    B.section('shoes').mesh(sm2, (x, y, z, a, b, c) => ({ c: lin('#a08a5c', y < 0.012 ? 0.6 : 0.95), u: Math.atan2(x - x0, z - 0.02) * 0.085, v: y * 0.9 + z * 0.15, kind: KIND.weave, edge: 0.150 - y, ao: 0.7 + 0.3 * ss(0, 0.05, y), w: W(x, y, z) })); }
  yield;
  // head
  const h = grown(`${grp}${S.sex}head${kq}`, nsF, () => reduce(clip(surfaceNets(nsF, [-0.1 * hs, cut - 0.012, -0.125 * hs], [0.1 * hs, HEAD_O[1] + 0.19 * hs, 0.118 * hs], 0.0047 * hs), (x, y) => y > cut), 1350 * q, { wn: 0.5 }), { steps: 3, bin: 0.045, max: 0.012 });
  const face = 1; B.section('head').mesh(h, (x, y, z, a, b, c) => { const hy = (y - HEAD_O[1]) / hs + HEAD_O[1], hz = (z - HEAD_O[2]) / hs + HEAD_O[2], wt = W(x, y, z, 'torso'); return { c: [skin[0] * face, skin[1] * face, skin[2] * face], kind: KIND.skin, edge: G(x, y, z), ao: 1 - 0.45 * ss(1.505, 1.485, hy) * ss(0.075, 0.03, hz) * ss(-0.2, -0.7, b), w: hy > 1.555 ? [BI.head, 1] : wt }; });
  yield;
  // eyes + lids
  for (const s of [1, -1]) { const R = S.age === 'child' ? 0.0146 : S.sex === 'f' ? 0.0141 : 0.0134, E = [0.0315 * s, 1.594, 0.0668], hp = (p) => p.map((v, i) => (v - HEAD_O[i]) * hs + HEAD_O[i]), sph = (r, a, ph) => hp([E[0] + r * Math.sin(a) * s, E[1] + r * Math.cos(a) * Math.sin(ph), E[2] + r * Math.cos(a) * Math.cos(ph)]), wH = [BI.head, 1], wL = [BI.lids, 1], lash = lin('#1c120c'), sk = skin.map((v) => v * 0.93);
    B.section('eyes').loft(6, 8, (j, i) => sph(R, lerp(-1.15, 1.15, i / 7), lerp(-0.75, 0.75, j / 5)), (j, i, p) => ({ c: lin(S.eye || '#3b2415'), kind: KIND.eye, u: ((p[0] - HEAD_O[0]) / hs + HEAD_O[0] - E[0]) / R + 0.05 * s, v: ((p[1] - HEAD_O[1]) / hs + HEAD_O[1] - E[1]) / R - 0.02, w: wH }), { out: hp(E) });
    const NC = 9, al = (i) => lerp(-1.12, 1.12, i / (NC - 1)), sh = (i) => { const q = al(i) / 1.0; return Math.max(0, 1 - q * q); }, tilt = 0.05; const op = S.age === 'elder' ? 0.8 : 1;
    const lid = (up) => { const e0 = (i) => (up ? 0.37 * op * Math.pow(sh(i), 0.7) : -0.26 * op * Math.pow(sh(i), 0.9)) + tilt * al(i), row = [[R * 1.0, 0], [R * 1.055, 0.02], [R * 1.085, 0.16], [R * 1.09, 0.45], [R * 1.045, 0.95]]; B.section('eyes').loft(5, NC, (j, i) => { const [r, d] = row[j], e = e0(i); return sph(r, al(i), up ? Math.min(1.35, e + d * (1.35 - e)) : Math.max(-1.25, e - d * (1.25 + e))); }, (j, i) => ({ c: j < 2 ? (up ? lash : lash.map((v, q) => lerp(v, sk[q], 0.6))) : sk.map((v) => v * (j === 2 ? 0.9 : 1)), kind: KIND.skin, edge: -1, ao: j < 2 ? 0.7 : 1, w: up ? wL : wH }), { out: hp(E) }); }; lid(true); lid(false); }
  return { Z, W, G, full, hsd, neckSkull, nsF, skin, hs, rig };
}
