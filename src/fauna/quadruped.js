// Turns an anatomical spec (contours in cm, see species_*.js) into a skinned mesh + rig. Pure math, no three.js.
import { MeshBuilder, M, interp, section, smoothstep, clamp, hex, mix } from './loft.js';
export const B = { TRUNK: 0, PELVIS: 1, CHEST: 2, NECK1: 3, NECK2: 4, HEAD: 5, EARL: 6, EARR: 7, HORN: 8, TAIL1: 9, TAIL2: 10, TAIL3: 11, LEG: 12 /* +leg*4+segment; legs: 0 LH, 1 LF, 2 RH, 3 RF */, JAW: 28 };
export const NB = 29;
const SPINE = [B.PELVIS, B.TRUNK, B.CHEST, B.NECK1, B.NECK2, B.HEAD];
const spineW = (b) => { b = clamp(b, 0, 5); const i = Math.min(4, Math.floor(b)), f = b - i; return f < 0.001 ? [SPINE[i], 1] : [SPINE[i], 1 - f, SPINE[i + 1], f]; };
/** compact row [zT,yT,zB,yB,w, bone, m, nT, nB] -> full row in metres */
const rowM = (r, s) => [r[0] * s, r[1] * s, r[2] * s, r[3] * s, r[4] * s, r[6] ?? 0.5, r[7] ?? 2, r[8] ?? 2, r[5] ?? 0, 0];
const steps = (n, sub) => { const o = []; for (let i = 0; i < n - 1; i++) for (let k = 0; k < sub; k++) o.push(i + k / sub); o.push(n - 1); return o; };

// Limb templates. Sizes are the half extents in front of / behind the bone line and to the side, in units of the species' limb scale.
// a: offset from the pivot in units of the first segment ; k,t: position along bone k ; pw: weight kept by the trunk ; lo: kept in the low LOD
const UNG_F = [
  { a: [-0.42, 0.6], f: 2.2, b: 2.2, w: 0.5, out: -1.6, pw: 1, up: 1 }, { a: [-0.2, 0.34], f: 5.2, b: 5.0, w: 2.3, pw: 0.85, up: 1, lo: 1 }, { a: [0.05, 0.02], f: 7.2, b: 6.6, w: 3.3, pw: 0.5, up: 1 },
  { k: 0, t: 0.45, f: 7.6, b: 6.6, w: 3.5, pw: 0.2, up: 1, lo: 1 }, { k: 0, t: 0.8, f: 5.4, b: 5.6, w: 3.0, up: 1 }, { k: 1, t: 0.02, f: 3.6, b: 4.4, w: 2.5, up: 0.6, lo: 1 },
  { k: 1, t: 0.24, f: 2.9, b: 2.9, w: 2.2, up: 0.4 }, { k: 1, t: 0.55, f: 1.95, b: 2.0, w: 1.7, up: 0.1, lo: 1 }, { k: 1, t: 0.86, f: 1.5, b: 1.45, w: 1.45 },
  { k: 2, t: 0.0, f: 1.85, b: 1.65, w: 1.7, lo: 1 }, { k: 2, t: 0.17, f: 1.2, b: 1.45, w: 1.25 }, { k: 2, t: 0.55, f: 1.05, b: 1.2, w: 1.1, lo: 1 }, { k: 2, t: 0.88, f: 1.25, b: 1.45, w: 1.25 },
  { k: 3, t: 0.0, f: 1.5, b: 1.95, w: 1.5, lo: 1 }, { k: 3, t: 0.4, f: 1.25, b: 1.3, w: 1.28 }];
const UNG_H = [
  { a: [0.0, 0.46], f: 4.0, b: 2.6, w: 0.5, out: -1.8, pw: 1, up: 1 }, { a: [-0.02, 0.24], f: 7.8, b: 6.0, w: 2.9, pw: 0.85, up: 1, lo: 1 }, { k: 0, t: 0.08, f: 9.0, b: 8.6, w: 4.2, pw: 0.5, up: 1 },
  { k: 0, t: 0.48, f: 7.6, b: 10.2, w: 4.5, pw: 0.2, up: 1, lo: 1 }, { k: 0, t: 0.86, f: 5.0, b: 10.0, w: 4.0, up: 1 }, { k: 1, t: 0.14, f: 3.9, b: 7.2, w: 3.3, up: 0.8, lo: 1 },
  { k: 1, t: 0.4, f: 2.8, b: 4.4, w: 2.4, up: 0.5 }, { k: 1, t: 0.68, f: 1.9, b: 2.7, w: 1.75, up: 0.2, lo: 1 }, { k: 1, t: 0.9, f: 1.6, b: 2.4, w: 1.4 },
  { k: 2, t: 0.0, f: 1.75, b: 2.7, w: 1.65, lo: 1 }, { k: 2, t: 0.15, f: 1.45, b: 1.7, w: 1.45 }, { k: 2, t: 0.5, f: 1.15, b: 1.3, w: 1.15, lo: 1 }, { k: 2, t: 0.88, f: 1.3, b: 1.5, w: 1.28 },
  { k: 3, t: 0.0, f: 1.5, b: 1.95, w: 1.5, lo: 1 }, { k: 3, t: 0.4, f: 1.25, b: 1.3, w: 1.28 }];
const CAR_F = [
  { a: [-0.42, 0.56], f: 2.2, b: 2.2, w: 0.5, out: -1.6, pw: 1, up: 1 }, { a: [-0.2, 0.32], f: 5.0, b: 5.0, w: 2.4, pw: 0.85, up: 1, lo: 1 }, { a: [0.08, 0.02], f: 6.4, b: 6.2, w: 3.2, pw: 0.5, up: 1 },
  { k: 0, t: 0.45, f: 6.0, b: 6.4, w: 3.4, pw: 0.2, up: 1, lo: 1 }, { k: 0, t: 0.8, f: 4.4, b: 5.4, w: 3.0, up: 1 }, { k: 1, t: 0.02, f: 3.0, b: 4.0, w: 2.6, up: 0.6, lo: 1 },
  { k: 1, t: 0.24, f: 2.7, b: 2.9, w: 2.35, up: 0.3 }, { k: 1, t: 0.55, f: 2.1, b: 2.2, w: 1.95, lo: 1 }, { k: 1, t: 0.86, f: 1.8, b: 1.8, w: 1.85 },
  { k: 2, t: 0.02, f: 1.95, b: 2.1, w: 2.05, lo: 1 }, { k: 2, t: 0.4, f: 1.75, b: 1.75, w: 2.0 }, { k: 2, t: 0.95, f: 1.6, b: 1.5, w: 1.9, lo: 1 }];
const CAR_H = [
  { a: [0.0, 0.44], f: 4.0, b: 2.6, w: 0.5, out: -1.8, pw: 1, up: 1 }, { a: [-0.02, 0.24], f: 7.4, b: 5.6, w: 2.7, pw: 0.85, up: 1, lo: 1 }, { k: 0, t: 0.08, f: 8.0, b: 7.6, w: 3.8, pw: 0.5, up: 1 },
  { k: 0, t: 0.48, f: 6.8, b: 8.8, w: 4.1, pw: 0.2, up: 1, lo: 1 }, { k: 0, t: 0.86, f: 4.4, b: 8.2, w: 3.6, up: 1 }, { k: 1, t: 0.14, f: 3.4, b: 5.8, w: 3.0, up: 0.8, lo: 1 },
  { k: 1, t: 0.4, f: 2.5, b: 3.9, w: 2.3, up: 0.5 }, { k: 1, t: 0.7, f: 1.9, b: 2.5, w: 1.75, up: 0.1, lo: 1 }, { k: 1, t: 0.92, f: 1.6, b: 2.3, w: 1.5 },
  { k: 2, t: 0.02, f: 1.75, b: 2.4, w: 1.7, lo: 1 }, { k: 2, t: 0.2, f: 1.55, b: 1.7, w: 1.6 }, { k: 2, t: 0.6, f: 1.45, b: 1.5, w: 1.65, lo: 1 }, { k: 2, t: 0.96, f: 1.4, b: 1.4, w: 1.75 }];
/** limb rows for sagittal(): the ring normal turns smoothly from bone to bone */
function legRows(J, tpl, L, s, lo) { // J: 5 joints [x,y,z] (cm) ; L: {u, uw, d, dw} scales
  const ang = []; for (let k = 0; k < 4; k++) ang.push(Math.atan2(J[k + 1][2] - J[k][2], -(J[k + 1][1] - J[k][1]))); // 0 = straight down, + = forward
  const angAt = (c) => { c -= 0.5; if (c <= 0) return ang[0]; if (c >= 3) return ang[3]; const i = Math.floor(c); return ang[i] + (ang[i + 1] - ang[i]) * (c - i); };
  const L0 = Math.hypot(J[1][1] - J[0][1], J[1][2] - J[0][2]), rows = [];
  for (const q of tpl) { if (lo && !q.lo) continue; let c, a, bone;
    if (q.a) { c = [J[0][0], J[0][1] + q.a[1] * L0, J[0][2] + q.a[0] * L0]; a = q.tilt || 0; bone = -1; } else { const A = J[q.k], Bq = J[q.k + 1]; c = [A[0] + (Bq[0] - A[0]) * q.t, A[1] + (Bq[1] - A[1]) * q.t, A[2] + (Bq[2] - A[2]) * q.t]; a = angAt(q.k + q.t); if (q.k === 3) a *= 0.8; bone = q.k + q.t; }
    const up = q.up || 0, kd = L.d + (L.u - L.d) * up, kw = L.dw + (L.uw - L.dw) * up, nz = Math.cos(a), ny = Math.sin(a), f = q.f * kd, b = q.b * kd;
    rows.push({ r: [(c[2] + nz * f) * s, (c[1] + ny * f) * s, (c[2] - nz * b) * s, (c[1] - ny * b) * s, q.w * kw * s, b / (f + b), 2.2, 2.0, 0, (c[0] + (q.out || 0) * kw) * s], bone, pw: q.pw || 0 }); }
  return rows;
}
const legW = (bone, pw, leg, parent) => { const b0 = B.LEG + leg * 4; if (bone < 0) return [parent, pw, b0, 1 - pw]; const k = Math.min(3, Math.floor(bone)), t = bone - k, w = [];
  let pk = 0; const r = 0.2; if (k > 0 && t < r) { const m = 0.5 - 0.5 * t / r; w.push(b0 + k - 1, m, b0 + k, 1 - m); } else if (k < 3 && t > 1 - r) { const m = 0.5 * (t - 1 + r) / r; w.push(b0 + k + 1, m, b0 + k, 1 - m); } else w.push(b0 + k, 1);
  if (pw) { for (let i = 1; i < w.length; i += 2) w[i] *= 1 - pw; w.push(parent, pw); } return w; };

/** lateral extent of a sagittal loft at a given (z,y) in metres */
export function surfaceX(rows, z, y) { let best = 1e9, x = 0; for (let t = 0; t <= rows.length - 1; t += 0.08) { const r = interp(rows, t); for (let j = 0; j <= 24; j++) { const [sx, h] = section(j / 2, 24, r[5], r[6], r[7]), py = r[3] + (r[1] - r[3]) * h, pz = r[2] + (r[0] - r[2]) * h, d = (pz - z) ** 2 + (py - y) ** 2; if (d < best) { best = d; x = sx * r[4]; } } } return Math.abs(x); }

/** outer x of a limb loft over the point (z,y), or null when the limb does not cover it */
function limbCover(rows, z, y) { let best = 1e9, x = null; const n = rows.length - 1; for (let t = 0; t <= n; t += 0.125) { const r = interp(rows, t), vz = r[0] - r[2], vy = r[1] - r[3], L2 = vz * vz + vy * vy || 1e-9, h = ((z - r[2]) * vz + (y - r[3]) * vy) / L2; if (h < 0 || h > 1) continue; const d = Math.abs((z - r[2]) * vy - (y - r[3]) * vz) / Math.sqrt(L2); if (d < best) { best = d; const m = r[5], k = h > m ? (h - m) / (1 - m) : (m - h) / m; x = r[9] + r[4] * Math.sqrt(Math.max(0, 1 - k * k)); } } return best < Math.abs(rows[0][0] - rows[0][2]) * 0.6 + 0.02 ? x : null; }
/** pull the end rings of the neck inside the head so that both lofts cross in one clean line */
const shrinkEnd = (rows, k) => { const r = rows[rows.length - 1].slice(), cz = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2; r[0] = cz + (r[0] - cz) * k; r[2] = cz + (r[2] - cz) * k; r[1] = cy + (r[1] - cy) * k; r[3] = cy + (r[3] - cy) * k; r[4] *= k; rows[rows.length - 1] = r; return rows; };
export function buildQuadruped(S, lod = 0) {
  const s = 0.01, lo = lod > 0, m = new MeshBuilder(), P = S.paint, body = shrinkEnd(S.body.map((r) => rowM(r, s)), 0.72), head = shrinkEnd(S.head.map((r) => rowM(r, s)).reverse(), S.headIn ?? 0.7).reverse(), J = S.joints, FURK = S.kind ?? M.FUR, SHORT = FURK === M.FUR ? M.FUR + 0.2 : FURK;
  const side = (v, sg) => [v[0] * sg, v[1], v[2]];
  const legJ = (sg, h) => (h ? J.hind : J.fore).map((v) => side(v, sg));
  // --- trunk + neck
  const hipP = J.hind[0], shP = J.fore[0], rL = Math.hypot(J.hind[1][1] - hipP[1], J.hind[1][2] - hipP[2]) * s * 0.75, rF = Math.hypot(J.fore[1][1] - shP[1], J.fore[1][2] - shP[2]) * s * 0.7;
  const bodyW = (b, q) => { const w = spineW(b), sg = q[0] >= 0 ? 0 : 2, ax = Math.abs(q[0]); let a = 0, c = 0; const lat = smoothstep(0.02 * J.hind[0][0], 0.9 * J.hind[0][0] * s, ax);
    a = 0.42 * lat * Math.exp(-(((q[1] - (hipP[1] * 0.55 + J.hind[1][1] * 0.45) * s) / rL) ** 2) - (((q[2] - (hipP[2] * 0.6 + J.hind[1][2] * 0.4) * s) / rL) ** 2)); c = 0.36 * lat * Math.exp(-(((q[1] - (shP[1] * 0.6 + J.fore[1][1] * 0.4) * s) / rF) ** 2) - (((q[2] - (shP[2] * 0.6 + J.fore[1][2] * 0.4) * s) / rF) ** 2));
    const o = w.slice(); for (let i = 1; i < o.length; i += 2) o[i] *= 1 - a - c; if (a > 0.01) o.push(B.LEG + sg * 4, a); if (c > 0.01) o.push(B.LEG + (sg + 1) * 4, c); return o; };
  const bumps = (S.bumps || []).map((b) => b.map((v, i) => v * s)), bumpFn = (list) => list.length ? (x, y, z) => { let d = 0; x = Math.abs(x); for (const b of list) d += b[6] * Math.exp(-(((x - b[0]) / b[3]) ** 2) - (((y - b[1]) / b[4]) ** 2) - (((z - b[2]) / b[5]) ** 2)); return d; } : null;
  m.sagittal('body', body, lo ? steps(body.length, 1).filter((t) => !S.lowSkip?.includes(t)) : steps(body.length, S.sub || 2), lo ? 8 : S.seg || 18, { wfn: bodyW, kind: FURK === M.ROSETTE ? (i, j, q) => FURK + 0.95 * Math.max(smoothstep(J.neck1[0] * s, J.neck2[0] * s, q[2]), smoothstep(J.hind[1][1] * 1.12 * s, J.hind[1][1] * 0.86 * s, q[1])) : FURK, bump: bumpFn(bumps), col: (u, h, x, y, z, t) => P.body(u, h, x / s, y / s, z / s, t) });
  // shoulders and haunches: the body skin is lifted over the upper limbs, so muscle and trunk read as one surface
  { const pt = m.parts.body; for (const h of [true, false]) { const j = h ? J.hind : J.fore, L = h ? S.limbs.hind : S.limbs.fore, rw = legRows(legJ(1, h), S.paw ? (h ? CAR_H : CAR_F) : h ? UNG_H : UNG_F, L, s, false).filter((q) => q.bone < 1.3).map((q) => q.r), pad = 0.004 * L.u, y0 = (j[1][1] * 0.8 + j[0][1] * 0.2) * s, y1 = (j[1][1] * 0.35 + j[0][1] * 0.65) * s;
      for (let v = pt.v0; v < pt.v1; v++) { const k = v * 3, ax = Math.abs(m.p[k]); if (ax < 0.01) continue; const x = limbCover(rw, m.p[k + 2], m.p[k + 1]); if (x == null) continue; const y = m.p[k + 1], c = smoothstep(-0.02, 0.012, x + pad - ax + 0.01) * smoothstep(0.1, 0.4, Math.abs(m.n[k])), g = smoothstep(0.12, 0.45, Math.abs(m.n[k])) * smoothstep(y0, y1, y);
        if (FURK !== M.ROSETTE && c > 0) { const q = P.leg(h, y / s, 0.7, 99, m.p[k + 2] / s, 0.5), t = c * smoothstep(y1 * 1.12, y1 * 0.92, y); for (let i = 0; i < 3; i++) m.c[k + i] += (q[i] - m.c[k + i]) * t; }
        if (g > 0 && x + pad > ax) m.p[k] = Math.sign(m.p[k]) * (ax + (x + pad - ax) * g); } }
    m.reweld('body'); }
  // --- head
  const HW = [B.HEAD, 1], hb = (S.headBumps || []).map((b) => b.map((v) => v * s)), jawAt = S.jawT ?? 99;
  m.sagittal('head', head, lo ? steps(head.length, 1).filter((t) => t % 2 === 0 || t === head.length - 1) : steps(head.length, 2), lo ? 6 : S.headSeg || 14, { weights: () => HW, kind: (i, j, q) => (P.nose && P.nose(q[0] / s, q[1] / s, q[2] / s) ? M.SKIN : FURK === M.ROSETTE ? FURK + (q[2] > S.head[4][0] * s ? 0 : 0.95) : SHORT), bump: bumpFn(hb), col: (u, h, x, y, z, t) => P.head(u, h, x / s, y / s, z / s, t) });
  m.melt('head', 'body', S.meltHead ?? 0.05, 0.9);
  // --- legs
  for (let l = 0; l < 4; l++) { const hind = l % 2 === 0, sg = l < 2 ? 1 : -1, j = legJ(sg, hind), tpl = S.paw ? (hind ? CAR_H : CAR_F) : hind ? UNG_H : UNG_F, L = hind ? S.limbs.hind : S.limbs.fore, rw = legRows(j, tpl, L, s, lo), parent = hind ? B.PELVIS : B.CHEST;
    const rows = rw.map((q) => q.r), W = rw.map((q) => legW(q.bone, q.pw, l, parent)), kinds = rw.map((q) => (q.bone > 0.9 || q.bone < 0 && 0 ? SHORT : FURK)), foot = [B.LEG + l * 4 + 3, 1];
    if (!S.paw) { const H = S.hoof, F = j[4], X = F[0] * s, pz = j[3][2], cz = F[2]; // hoof: coronet, wall, sole
      const top = H.h * s; for (const [y, f, b, w] of lo ? [[top, H.f * 0.55, H.b * 0.8, H.w * 0.85], [0, H.f, H.b, H.w]] : [[top * 1.05, H.f * 0.5, H.b * 0.75, H.w * 0.82], [top * 0.98, H.f * 0.56, H.b * 0.85, H.w * 0.88], [top * 0.45, H.f * 0.82, H.b * 0.95, H.w * 0.97], [0, H.f, H.b, H.w]]) { const c = (cz + (pz - cz) * (y / s) / Math.max(1, j[3][1]) * 0.6) * s; rows.push([c + f * s, y, c - b * s, y, w * s, 0.45, 2.3, 2.2, 0, X]); W.push(foot); kinds.push(M.HORN); } if (!lo) kinds[kinds.length - 4] = SHORT; }
    const rings = rows.map((_, i) => i), nR = rows.length; m.sagittal('leg' + l, rows, rings, lo ? 5 : S.legSeg || 9, { weights: null, kind: (i) => (kinds[i] === M.ROSETTE ? M.ROSETTE + 0.95 * smoothstep(0.2, 1.15, rw[i]?.bone ?? 4) : kinds[i]), col: (u, h, x, y, z, t) => (kinds[t] === M.HORN ? S.hoof.col : P.leg(hind, y / s, h, x / s, z / s, rw[t]?.bone ?? 4)), wfn: null });
    const pt = m.parts['leg' + l], N = (lo ? 5 : S.legSeg || 9) + 1; for (let i = 0; i < nR; i++) for (let k = 0; k < N; k++) m.w[pt.v0 + i * N + k] = W[i]; m.w[pt.v0 + nR * N] = W[0]; m.w[pt.v0 + nR * N + 1] = W[nR - 1];
    // the hidden upper end of the limb must stay under the body skin
    rw.forEach((q, i) => { if (q.bone >= 0) return; for (let k = 0; k <= N; k++) { const v = (k < N ? pt.v0 + i * N + k : i === 0 ? pt.v0 + nR * N : -1) * 3; if (v < 0) continue; const xb = limbCover(body, m.p[v + 2], m.p[v + 1]), lim = xb == null ? Math.abs(j[0][0]) * 0.45 * s : xb * (0.72 + 0.1 * i); if (Math.abs(m.p[v]) > lim) m.p[v] = Math.sign(m.p[v]) * lim; } });
    m.melt('leg' + l, 'body', L.u * 3.2 * s, 1, (x, y) => y > j[1][1] * s * 0.95);
    if (S.paw) { const A = j[3], T = j[4], k = S.paw * (hind ? 0.9 : 1), dz = T[2] - A[2], X = A[0], pr = [[A[2] - 1.7 * k, A[1] + 0.6 * k, A[2] - 1.5 * k, 0.6 * k, 1.4 * k], [A[2] + 0.4 * k, A[1] + 1.7 * k, A[2] - 0.6 * k, 0, 2.2 * k], [A[2] + dz * 0.45, A[1] + 0.6 * k, A[2] + dz * 0.45, 0, 2.75 * k], [T[2] - 0.6 * k, 3.0 * k, T[2] - 0.4 * k, 0, 2.7 * k], [T[2] + 1.3 * k, 1.7 * k, T[2] + 1.2 * k, 0.15 * k, 1.9 * k]].map((r) => { const q = rowM([...r, 0, 0.36, 2, 3.4], s); q[9] = X * s; return q; });
      m.sagittal('paw' + l, pr, lo ? [0, 2, 4] : [0, 1, 1.7, 2.4, 3, 3.6, 4], lo ? 5 : 10, { weights: () => foot, kind: FURK === M.ROSETTE ? FURK + 0.95 : SHORT, bump: lo ? null : (x, y, z) => (z > (T[2] - 1.5 * k) * s && y < 3 * k * s ? -0.0045 * k * Math.pow(Math.abs(Math.cos((x - X * s) / (2.7 * k * s) * Math.PI)), 6) * 0.8 : 0), col: (u, h, x, y, z) => P.leg(hind, y / s, h, x / s, z / s, 3.6) }); m.melt('paw' + l, 'leg' + l, 0.012, 1); } }
  // --- ears: closed crescent lofts
  if (S.ear) for (const sg of [1, -1]) { const E = S.ear, w0 = [sg > 0 ? B.EARL : B.EARR, 1], n = lo ? 2 : 5, rings = [], d = E.dir, f = E.face, l = Math.hypot(...d), D = d.map((v) => v / l); let F = f.map((v, i) => v); const fd = F[0] * D[0] + F[1] * D[1] + F[2] * D[2]; F = F.map((v, i) => v - D[i] * fd); const fl = Math.hypot(...F); F = F.map((v) => v / fl); const Sd = [D[1] * F[2] - D[2] * F[1], D[2] * F[0] - D[0] * F[2], D[0] * F[1] - D[1] * F[0]];
      for (let i = 0; i <= n; i++) { const t = i / n, w = E.w * E.prof(t), dep = E.w * E.prof(t) * (E.cup ?? 0.75), bend = (E.bend || 0) * t * t, pts = []; const c = [0, 1, 2].map((k) => E.at[k] + D[k] * E.len * t + F[k] * bend); const ph = lo ? [0, 0.5, 1, -0.5] : [0, 0.25, 0.5, 0.75, 1, -0.75, -0.5, -0.25]; for (const q of ph) { const a = Math.abs(q) * Math.PI, inn = q < 0, cx = Math.cos(a) * w * (inn ? 0.86 : 1), cy = -Math.sin(a) * dep * (inn ? 0.55 : 1) - (inn ? 0.0 : 0.06 * E.w); pts.push([(c[0] + Sd[0] * cx + F[0] * cy) * s * sg, (c[1] + Sd[1] * cx + F[1] * cy) * s, (c[2] + Sd[2] * cx + F[2] * cy) * s]); } rings.push({ pts, weights: w0 }); }
      m.tube('ear' + sg, rings, { kind: SHORT, col: (i, j) => ((lo ? j === 3 : j > 4) ? P.ear(i / n, 1) : P.ear(i / n, 0)) }); if (!lo) m.melt('ear' + sg, 'head', 0.012, 0.6); }
  // --- horns, tusks
  if (S.horn) for (const sg of [1, -1]) { const H = S.horn, rows = H.pts.map((p) => p.slice()), n = lo ? 5 : H.n || 16, pts = []; for (let i = 0; i <= n; i++) { const q = interp(rows, (i / n) * (rows.length - 1)); pts.push([q[0] * s * sg, q[1] * s, q[2] * s]); }
      m.along('horn' + sg, pts, lo ? 4 : H.seg || 7, (t) => { const r = H.r * s * Math.pow(1 - t * 0.97, H.taper || 0.8) * (H.ring ? 1 + (lo ? 0 : H.ring * Math.max(0, 1 - t * 1.25) * Math.sin(t * n * Math.PI)) : 1); return H.flat ? [r * H.flat, r] : r; }, { weights: H.fixed ? HW : [B.HORN, 1], kind: M.HORN, col: (t) => H.col(t), up: H.up }); }
  // --- eyes
  if (!lo) { const E = S.eye, x = surfaceX(head, E.z * s, E.y * s) - E.r * s * (E.in ?? 0.35); for (const sg of [1, -1]) { const rings = [], R = E.r * s, fw = E.fwd || 0; for (const a of [-0.2, 0.3, 0.75]) { const pts = [], ca = Math.cos(a * Math.PI / 2), sa = Math.sin(a * Math.PI / 2); for (let j = 0; j < 7; j++) { const th = (j / 7) * Math.PI * 2; pts.push([(x + sa * R * (1 - fw * 0.5)) * sg, E.y * s + Math.sin(th) * ca * R * 0.92, E.z * s + Math.cos(th) * ca * R + sa * R * fw]); } rings.push({ pts, weights: HW }); } m.tube('eye' + sg, rings, { kind: M.EYE, capA: false, col: (i) => (i === 2 && E.pupil ? E.pupil : E.col) }); } }
  // --- tail
  if (S.tail) { const T = S.tail, n = lo ? 4 : T.n || 9, pts = []; for (let i = 0; i <= n; i++) { const q = interp(T.pts, (i / n) * (T.pts.length - 1)); pts.push([0, q[1] * s, q[0] * s]); }
    m.along('tail', pts, lo ? 4 : T.seg || 7, (t) => { const r = interp(T.r, t * (T.r.length - 1)); return [r[1] * s, r[0] * s]; }, { weights: (t) => { const q = t * 3; if (q < 0.25) { const a = q / 0.25; return [B.PELVIS, 1 - a, B.TAIL1, a]; } if (q < 0.8) return [B.TAIL1, 1]; if (q < 1.2) { const a = (q - 0.8) / 0.4; return [B.TAIL1, 1 - a, B.TAIL2, a]; } if (q < 1.8) return [B.TAIL2, 1]; if (q < 2.2) { const a = (q - 1.8) / 0.4; return [B.TAIL2, 1 - a, B.TAIL3, a]; } return [B.TAIL3, 1]; }, kind: FURK === M.ROSETTE ? FURK + 0.95 : FURK, col: (t, j, x, y, z) => P.tail(t, j, x / s, y / s, z / s), up: T.up || [0, 0, 1] }); }
  // --- mane / crest: thin ridge loft over the dorsal line
  for (const [i, R] of (S.ridges || []).entries()) { const rows = R.rows.map((r) => rowM(r, s)), sub = lo ? 1 : R.sub || 3; const ts = steps(rows.length, sub); m.sagittal('ridge' + i, rows, ts, lo ? 4 : 6, { weights: (b) => spineW(b), kind: FURK, bump: R.jag && !lo ? (x, y, z) => R.jag * s * (Math.sin(z * 157) * 0.5 + Math.sin(z * 311 + 1) * 0.5) : null, col: (u, h, x, y, z) => P.ridge(i, u, h, z / s) }); }
  // baked occlusion: belly, armpits, inner thighs
  { const pt = m.parts.body; for (let v = pt.v0; v < pt.v1; v++) { const k = v * 3, f = 1 - 0.3 * smoothstep(-0.55, -1, m.n[k + 1]); m.c[k] *= f; m.c[k + 1] *= f; m.c[k + 2] *= f; }
    for (let l = 0; l < 4; l++) { const q = m.parts['leg' + l], sg = l < 2 ? 1 : -1, y1 = (l % 2 ? J.fore : J.hind)[1][1] * s, y0 = (l % 2 ? J.fore : J.hind)[2][1] * s; for (let v = q.v0; v < q.v1; v++) { const k = v * 3, f = 1 - 0.42 * smoothstep(0.1, -0.7, m.n[k] * sg) * smoothstep(y0, y1 * 1.05, m.p[k + 1]); m.c[k] *= f; m.c[k + 1] *= f; m.c[k + 2] *= f; } } }
  S.extra?.(m, { s, lo, HW, B, M });
  return m.build();
}

/** bind pose joints in metres, bone parents and leg solver data */
export function quadRig(S) {
  const s = 0.01, J = new Float64Array(NB * 3), parent = new Int8Array(NB).fill(0), set = (b, z, y, x = 0) => { J[b * 3] = x * s; J[b * 3 + 1] = y * s; J[b * 3 + 2] = z * s; }, j = S.joints; parent[B.TRUNK] = -1;
  set(B.TRUNK, ...j.trunk); set(B.PELVIS, ...j.pelvis); set(B.CHEST, ...j.chest); set(B.NECK1, ...j.neck1); parent[B.NECK1] = B.CHEST; set(B.NECK2, ...j.neck2); parent[B.NECK2] = B.NECK1; set(B.HEAD, ...j.head); parent[B.HEAD] = B.NECK2;
  const E = S.ear?.at || [3, j.head[1], j.head[0]]; set(B.EARL, E[2], E[1], E[0]); set(B.EARR, E[2], E[1], -E[0]); parent[B.EARL] = parent[B.EARR] = parent[B.HORN] = parent[B.JAW] = B.HEAD; const H = S.horn?.pts[0] || [0, j.head[1], j.head[0]]; set(B.HORN, H[2], H[1]); set(B.JAW, ...j.head);
  const T = S.tail?.pts || [[j.pelvis[0], j.pelvis[1]]], tp = (t) => interp(T.length > 1 ? T : [T[0], T[0]], t * (T.length - 1)); set(B.TAIL1, ...tp(0)); parent[B.TAIL1] = B.PELVIS; set(B.TAIL2, ...tp(1 / 3)); parent[B.TAIL2] = B.TAIL1; set(B.TAIL3, ...tp(2 / 3)); parent[B.TAIL3] = B.TAIL2;
  const legs = []; for (let l = 0; l < 4; l++) { const hind = l % 2 === 0, sg = l < 2 ? 1 : -1, q = hind ? j.hind : j.fore; for (let k = 0; k < 4; k++) { const b = B.LEG + l * 4 + k; set(b, q[k][2], q[k][1], q[k][0] * sg); parent[b] = k ? b - 1 : hind ? B.PELVIS : B.CHEST; } legs.push({ hind, b: B.LEG + l * 4, toe: [q[4][0] * s * sg, 0, q[4][2] * s] }); }
  let belly = 1e9, maxW = 0; for (const r of S.body) { if ((r[5] ?? 0) <= 2.2) belly = Math.min(belly, r[3]); maxW = Math.max(maxW, r[4]); }
  const nose = S.head[S.head.length - 1]; return { J, parent, legs, belly: belly * s, halfW: maxW * s, nose: [0, nose[3] * s, nose[0] * s], S, legLen: j.hind[0][1] * s, foreLen: j.fore[0][1] * s };
}
