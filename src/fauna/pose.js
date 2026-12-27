// Procedural skeleton animation for quadrupeds: gait clock -> foot targets -> reciprocal-apparatus leg IK -> bone matrices.
// Angles: rotation about X, positive = nose down / leg swings backwards. Animals face +Z. Pure math, no allocations per call.
import { B, NB } from './quadruped.js';
import { clamp, lerp, smoothstep } from '../core/rng.js';
const TAU = Math.PI * 2, R = new Float64Array(NB * 9), P = new Float64Array(NB * 3), D2R = Math.PI / 180;
export const poseR = R, poseP = P;
const frac = (x) => x - Math.floor(x);

function local(b, pb, J, rx, ry, rz) { // R_b = R_parent * Ry * Rx * Rz ; pivot follows the parent
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  const l0 = cy * cz + sy * sx * sz, l1 = -cy * sz + sy * sx * cz, l2 = sy * cx, l3 = cx * sz, l4 = cx * cz, l5 = -sx, l6 = -sy * cz + cy * sx * sz, l7 = sy * sz + cy * sx * cz, l8 = cy * cx, q = pb * 9, o = b * 9;
  for (let i = 0; i < 3; i++) { const a = R[q + i * 3], c = R[q + i * 3 + 1], d = R[q + i * 3 + 2]; R[o + i * 3] = a * l0 + c * l3 + d * l6; R[o + i * 3 + 1] = a * l1 + c * l4 + d * l7; R[o + i * 3 + 2] = a * l2 + c * l5 + d * l8; }
  pivot(b, pb, J);
}
function pivot(b, pb, J) { const x = J[b * 3] - J[pb * 3], y = J[b * 3 + 1] - J[pb * 3 + 1], z = J[b * 3 + 2] - J[pb * 3 + 2], q = pb * 9; for (let i = 0; i < 3; i++) P[b * 3 + i] = P[pb * 3 + i] + R[q + i * 3] * x + R[q + i * 3 + 1] * y + R[q + i * 3 + 2] * z; }
function rootR(b, rx, ry, rz) { const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), o = b * 9; // Rz * Ry * Rx (legs: abduct about the body axis, then swing)
  R[o] = cz * cy; R[o + 1] = cz * sy * sx - sz * cx; R[o + 2] = cz * sy * cx + sz * sx; R[o + 3] = sz * cy; R[o + 4] = sz * sy * sx + cz * cx; R[o + 5] = sz * sy * cx - cz * sx; R[o + 6] = -sy; R[o + 7] = cy * sx; R[o + 8] = cy * cx; }

/** gait parameters by speed. off: LH LF RH RF touch-down phases */
const WALK = { off: [0, 0.25, 0.5, 0.75], duty: 0.64, S: 0.8, lift: 0.1, bob: 0.010, hop: 0, pitch: 0.012, flex: 0.02, carpus: 0.95, nod: 0.05 };
const TROT = { off: [0, 0.5, 0.5, 1.0], duty: 0.42, S: 0.9, lift: 0.17, bob: 0.022, hop: 0.02, pitch: 0.0, flex: 0.02, carpus: 1.35, nod: 0.01 };
const GAL = { off: [0, 0.46, 0.11, 0.58], duty: 0.21, S: 1.22, lift: 0.3, bob: 0.0, hop: 0.05, pitch: 0.075, flex: 0.16, carpus: 1.9, nod: 0.04 };
const PRONK = { off: [0, 0.03, 0.0, 0.03], duty: 0.26, S: 0.55, lift: 0.05, bob: 0, hop: 0.85, pitch: 0.05, flex: 0.05, carpus: 0.25, nod: 0 };
const KEYS = ['duty', 'S', 'lift', 'bob', 'hop', 'pitch', 'flex', 'carpus', 'nod'], G = { off: [0, 0, 0, 0] };
export function gait(rig, v, stot = 0) {
  const s = rig.S.speeds, tw = smoothstep(s.walk * 1.25, s.trot * 0.95, v), gw = smoothstep(s.trot * 1.05, s.trot + (s.run - s.trot) * 0.4, v);
  for (const k of KEYS) G[k] = lerp(lerp(lerp(WALK[k], TROT[k], tw), GAL[k], gw), PRONK[k], stot); for (let i = 0; i < 4; i++) G.off[i] = lerp(lerp(lerp(WALK.off[i], TROT.off[i], tw), GAL.off[i], gw), PRONK.off[i], stot);
  G.flex *= rig.S.flex ?? 1; G.gw = gw; G.tw = tw; return G;
}
/** advance the stride clock */
export function advance(rig, p, dt) { if (p.v > 0.02) { const g = gait(rig, p.v / p.size, p.stot || 0); p.phase = frac(p.phase + dt * (p.v / p.size) * g.duty / (g.S * rig.legLen)); } }

/** extra solver data for a rig (tables, neck reach, folded legs) */
export function prepRig(rig) {
  const { J } = rig; rig.hindTab = null;
  for (const L of rig.legs) { const b = L.b, v = (i, k) => [J[(b + k) * 3 + 1] - J[(b + i) * 3 + 1], J[(b + k) * 3 + 2] - J[(b + i) * 3 + 2]]; L.v = [v(0, 1), v(1, 2), v(2, 3)]; L.len = L.v.map((a) => Math.hypot(a[0], a[1])); L.dir = L.v.map((a) => Math.atan2(a[1], -a[0])); L.past = [J[(b + 3) * 3 + 1] - 0, J[(b + 3) * 3 + 2] - L.toe[2]]; L.dir.push(Math.atan2(-L.past[1], L.past[0]));
    if (L.hind) { const N = 72, Q = new Float64Array(N), Dt = new Float64Array(N), A = new Float64Array(N); let i0 = 0; for (let i = 0; i < N; i++) { const q = -0.8 + (i / (N - 1)) * 3.1, k = rot(L.v[1], q), c = rot(L.v[2], -0.08 * q), y = L.v[0][0] + k[0] + c[0], z = L.v[0][1] + k[1] + c[1]; Q[i] = q; Dt[i] = Math.hypot(y, z); A[i] = Math.atan2(z, y); if (Dt[i] > Dt[i0]) i0 = i; } L.Q = Q.slice(i0); L.D = Dt.slice(i0); L.A = A.slice(i0); for (let i = 1; i < L.D.length; i++) if (L.D[i] >= L.D[i - 1]) L.D[i] = L.D[i - 1] - 1e-6; }
    L.lie = (L.hind ? [58, -74, 82, 84] : [-14, 80, -96, -112]).map((d, i) => L.dir[i] - d * D2R); L.dead = (L.hind ? [L.dir[0] / D2R - 12, L.dir[1] / D2R + 14, -12, -30] : [L.dir[0] / D2R + 14, 16, -14, -42]).map((d, i) => L.dir[i] - d * D2R); L.leap = (L.hind ? [-28, -66, -52, -80] : [38, 74, 66, 84]).map((d, i) => L.dir[i] - d * D2R); }
  // neck: how far must it bend to bring the muzzle to the ground
  const n1 = B.NECK1 * 3, n2 = B.NECK2 * 3, h = B.HEAD * 3, N = rig.nose, bindHead = Math.atan2(-(N[1] - J[h + 1]), N[2] - J[h + 2]), want = (rig.S.grazeHead ?? 62) * D2R;
  const noseY = (a, q, o) => { const a2 = a * q, hd = clamp(want - bindHead - a - a2, -1.5, 1.2); const v1 = rot([J[n2 + 1] - J[n1 + 1], J[n2 + 2] - J[n1 + 2]], a), v2 = rot([J[h + 1] - J[n2 + 1], J[h + 2] - J[n2 + 2]], a + a2), v3 = rot([N[1] - J[h + 1], N[2] - J[h + 2]], a + a2 + hd); if (o) { o[0] = a; o[1] = a2; o[2] = hd; } return J[n1 + 1] + v1[0] + v2[0] + v3[0]; };
  // first bend that touches the ground, otherwise the lowest reach (the forequarters then bow for the rest)
  let best = null; rig.graze = [0, 0, 0]; for (const q of [0.12, 0.25, 0.4, 0.55]) for (let a = 0; a <= (rig.S.neckMax ?? 1.75); a += 0.02) { const y = noseY(a, q), c = Math.max(0, y - 0.015) + a * 0.012; if (!best || c < best.c) best = { c, a, q, y }; if (y <= 0.015) break; } noseY(best.a, best.q, rig.graze); rig.bow = Math.max(0, best.y - 0.01);
  rig.trunkY = J[B.TRUNK * 3 + 1]; return rig;
}
function rot(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; }
const ang = (y, z) => Math.atan2(z, y);

/**
 * p: {x,y,z,yaw,size, v, phase, seed, t, graze, lie, sleep, stalk, alert, headYaw, headPitch, die, side, leap, stot, charge, hurt, limp, turn, horn, ears, detail}
 * out: Float32Array, 12 floats per bone written at off (3 rows of a 3x4 matrix)
 */
export function poseQuad(rig, p, heightAt, out, off) {
  const { J, S } = rig, g = gait(rig, p.v / p.size, p.stot), leg = rig.legLen, die = p.die, live = 1 - smoothstep(0, 0.35, die), mv = smoothstep(0, S.speeds.walk * 0.5, p.v / p.size) * live, ph = p.phase, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), inv = 1 / p.size, T = p.t + p.seed * 17;
  // ground under the feet, in body units
  let gF = 0, gH = 0, gL = 0, gR = 0; for (let l = 0; l < 4; l++) { const t = rig.legs[l].toe, h = (heightAt(p.x + (t[0] * cy + t[2] * sy) * p.size, p.z + (-t[0] * sy + t[2] * cy) * p.size) - p.y) * inv; GH[l] = h; if (l & 1) gF += h / 2; else gH += h / 2; if (l < 2) gL += h / 2; else gR += h / 2; }
  const baseZ = rig.legs[1].toe[2] - rig.legs[0].toe[2], baseX = rig.legs[0].toe[0] * 2, slope = -Math.atan((gF - gH) / baseZ), tilt = Math.atan((gL - gR) / baseX), grav = p.air ? 0 : 1;
  const c1 = Math.cos(TAU * ph), s2 = Math.sin(TAU * ph * 2), hopT = g.hop * leg * mv; let hop = 0; if (p.stot > 0.01) { const f = frac(ph - 0.26) / 0.74; hop = frac(ph) > 0.26 ? 4 * f * (1 - f) * hopT * p.stot : 0; } const gal = g.gw * (1 - p.stot);
  const breathe = Math.sin(T * 1.7) * 0.0025 * live, crouch = p.stalk * 0.2 * leg, lieK = smoothstep(0, 1, p.lie), dead = smoothstep(0.12, 0.8, die), bounce = die > 0.8 && die < 1 ? Math.sin((die - 0.8) * 5 * Math.PI) * 0.02 : 0;
  let dy = (gF + gH) / 2 + breathe + g.bob * leg * s2 * mv + hop + Math.cos(TAU * (ph - 0.92)) * 0.045 * leg * gal * mv - gal * mv * 0.07 * leg - crouch - p.charge * 0.03 * leg; dy = lerp(dy, (gF + gH) / 2 - rig.belly + 0.02 * leg, lieK); dy = lerp(dy, (gF + gH + gL + gR) / 4 - rig.trunkY + rig.halfW * 0.93 + bounce, dead) - Math.sin(Math.min(1, die * 3) * Math.PI) * 0.12 * leg * (die < 0.34 ? 1 : 0); dy += p.air * inv;
  const bow = rig.bow * p.graze, pit = slope * 0.9 * (1 - 0.5 * p.leap) - Math.cos(TAU * (ph - 0.17)) * g.pitch * mv * (1 - p.stot) + p.pitch + bow * 0.55 / Math.max(0.2, baseZ) - p.stalk * 0.03 + (die < 0.4 ? Math.sin(Math.min(1, die * 2.5) * Math.PI) * 0.22 : 0), roll = tilt * (0.35 + 0.65 * Math.max(dead, lieK)) + clamp(p.turn * p.v * 0.035, -0.22, 0.22) * mv + lieK * 0.12 * p.side, rollAll = roll + dead * p.side * Math.PI / 2;
  // --- trunk
  const t0 = B.TRUNK * 3; rootR(B.TRUNK, pit * (1 - dead) + slope * dead, 0, rollAll); P[t0] = Math.sin(TAU * ph) * 0.008 * leg * mv * (1 - gal); P[t0 + 1] = J[t0 + 1] + dy - bow * 0.62; P[t0 + 2] = J[t0 + 2];
  const flex = Math.cos(TAU * (ph - 0.93)) * g.flex * mv + p.stalk * 0.04 - p.leap * 0.18 * (S.flex ?? 1), bend = clamp(p.turn * 0.22, -0.3, 0.3) * (1 - dead) + lieK * 0.18 * p.side, sway = Math.sin(TAU * ph) * 0.035 * mv * (1 - gal);
  local(B.PELVIS, B.TRUNK, J, -flex * 0.62, -bend * 0.6 + sway * 0.7, Math.cos(TAU * ph) * 0.03 * mv * (1 - gal)); local(B.CHEST, B.TRUNK, J, flex * 0.38, bend * 0.6 - sway * 0.5, -Math.cos(TAU * (ph + 0.25)) * 0.03 * mv * (1 - gal));
  // --- neck + head
  const gr = p.graze, G3 = rig.graze, run = S.neckRun ?? [0.3, 0.1, -0.25], wk = S.neckWalk ?? [0.1, 0.05, -0.05], ch = S.neckCharge ?? [0.35, 0.15, 0.55], al = p.alert, rx = S.neckRest ?? [0.12, 0.05, -0.05], st = S.neckStalk ?? [0.3, 0.05, -0.3], rk = (1 - al) * (1 - gr) * (1 - lieK * 0.6), rw = gal * mv, ww = mv * (1 - gal), dn = S.neckDead ?? [0.1, 0.05, -0.25];
  const nod = Math.sin(TAU * (ph * 2 + 0.1)) * g.nod * mv * (1 - gal * 0.5), tug = gr * live * (Math.sin(T * 2.3) * 0.5 + 0.5) * Math.sin(T * 0.7) * 0.03, off1 = -pit * 0.75 * (1 - dead) * (1 - gr * 0.55), hy = (p.headYaw * (1 - gr) + gr * Math.sin(T * 0.43) * 0.2) * live, dY = -p.side * Math.asin(clamp((rig.halfW * 0.93 - (S.neckHalf ?? 0.05)) / Math.max(0.12, S.neckReach ?? 0.4), 0, 0.8)) * dead, slp = p.sleep * lieK;
  const f = (i) => (G3[i] * gr + (rx[i] * rk + wk[i] * ww * (1 - gr) + run[i] * rw) * live + ch[i] * p.charge + st[i] * p.stalk) * (1 - dead) + dn[i] * dead;
  local(B.NECK1, B.CHEST, J, f(0) + nod * 0.6 + off1 * 0.6 + tug + slp * 0.55, hy * 0.36 + dY + slp * p.side * 0.9, 0); local(B.NECK2, B.NECK1, J, f(1) + nod * 0.4 + off1 * 0.2 + slp * 0.5, hy * 0.36 - dY * 0.25 + slp * p.side * 0.9, 0); local(B.HEAD, B.NECK2, J, f(2) + off1 * 0.2 - nod * 1.2 + p.headPitch * live - tug * 2, hy * 0.3 - dY * 0.6 + slp * p.side * 0.5, (hy * 0.12 + Math.sin(T * 0.31) * 0.03 * live) * (1 - gr));
  // --- ears: forward when alert, back when running, random flicks
  const ear = (p.alert - rw * 1.1 - p.charge * 0.8) * live, fl = (o) => { const q = frac(T * 0.21 + o); return q < 0.05 ? Math.sin(q * 20 * Math.PI) * 0.7 * live * (1 - rw) : 0; }; const eb = S.earBack ?? 0.7, e1 = ear > 0 ? ear * 0.12 : -ear * -eb; local(B.EARL, B.HEAD, J, e1 - die * 0.3, fl(0.13), 0); local(B.EARR, B.HEAD, J, e1 - die * 0.3, -fl(0.61), 0);
  local(B.HORN, B.HEAD, J, 0, 0, 0); if (p.horn !== 1) { const o = B.HORN * 9, h = Math.max(0.001, p.horn); for (let i = 0; i < 9; i++) R[o + i] *= h; } local(B.JAW, B.HEAD, J, 0, 0, 0);
  // --- tail
  const tr = S.tailRun ?? [0.3, 0.1, 0.1], ta = S.tailAlert ?? [0, 0, 0], tk = p.stalk, ts = S.tailStalk ?? tr, tw = S.tailSwish ?? 0.12, sw = Math.sin(T * (S.tailRate ?? 1.3)) * tw * live * (1 - rw * 0.6) + Math.sin(TAU * ph) * 0.06 * mv, rr = Math.max(rw, p.stot), a = (i) => (tr[i] * rr + ta[i] * al * (1 - rr) + ts[i] * tk) * (1 - dead) + (i ? 0.05 : -0.1) * dead;
  local(B.TAIL1, B.PELVIS, J, a(0) + flex * 0.4 * mv, sw - dY * 0.3, 0); local(B.TAIL2, B.TAIL1, J, a(1), sw * 1.3 * Math.cos(T * 0.9), 0); local(B.TAIL3, B.TAIL2, J, a(2) + Math.sin(T * 1.9) * tw * 0.4 * live, sw * 1.6 * Math.cos(T * 0.8 - 0.6), 0);
  // --- legs
  const SL = g.S * leg * mv, fkLie = lieK * (1 - dead), fkDead = smoothstep(0.1, 0.45, die), fkLeap = p.leap * (1 - fkDead), fk = Math.max(fkLie, fkDead, fkLeap);
  for (let l = 0; l < 4; l++) { const L = rig.legs[l], b = L.b, par = L.hind ? B.PELVIS : B.CHEST, up = b * 3; pivot(b, par, J);
    const lp = frac(ph - g.off[l] + 2), limp = p.limp && l === 1 ? 0.5 : 0; let fz, fy = 0, fl2 = 0, cx = 0, sw2 = 0; if (lp < g.duty) { const k = lp / g.duty; fz = SL * (0.5 - k); fl2 = Math.max(0, k - 0.55) * 0.9 * mv; } else { const k = (lp - g.duty) / (1 - g.duty), e = k * k * (3 - 2 * k), w = Math.sin(Math.PI * Math.pow(k, 0.82)); fz = SL * (e - 0.5); fy = w * g.lift * leg * mv * (1 - limp); sw2 = w; cx = Math.pow(w, 1.25) * g.carpus * mv; fl2 = (Math.sin(Math.PI * Math.min(1, k * 1.25)) * 1.05 + 0.4 * (1 - k) * (k < 0.3 ? 1 - k / 0.3 : 0)) * mv; }
    if (hop > 0) { fy += hop * 0.92; cx += 0.15 * p.stot; }
    const splay = L.hind ? 0 : bow * 0.5; fz += L.hind ? -gal * mv * 0.02 * leg : gal * mv * 0.05 * leg + splay; const pz = P[up + 2] + (L.hind ? 0.03 : 0.1) * fz; P[up + 2] = pz;
    const gz = GH[l] + slopeAdj(slope, fz), psi = fl2, sP = Math.sin(psi), cP = Math.cos(psi), ty = gz + fy + L.past[0] * cP - L.past[1] * sP + p.air * inv * 0.7, tz = L.toe[2] + fz + L.past[0] * sP + L.past[1] * cP;
    let vy = ty - P[up + 1], vz = tz - pz; const nar = 1 - 0.35 * mv * (g.gw * 0.6 + 0.4) + p.stalk * -0.1, abdI = Math.atan2(L.toe[0] * nar + (L.toe[0] > 0 ? splay : -splay) - P[up], Math.max(0.05, -vy)); vy /= Math.cos(abdI);
    let d = Math.hypot(vy, vz), a0, a1, a2, a3; const dirT = ang(vy, vz);
    if (L.hind) { const Dt = L.D, n = Dt.length; d = clamp(d, Dt[n - 1] + 1e-5, Dt[0] - 1e-5); let i = 0, j = n - 1; while (j - i > 1) { const m = (i + j) >> 1; if (Dt[m] > d) i = m; else j = m; } const k = (Dt[i] - d) / (Dt[i] - Dt[j]), q = lerp(L.Q[i], L.Q[j], k); let A0 = L.A[i], A1 = L.A[j]; if (A1 - A0 > Math.PI) A1 -= TAU; if (A1 - A0 < -Math.PI) A1 += TAU; a0 = dirT - lerp(A0, A1, k); a1 = a0 + q; a2 = a0 - 0.08 * q; }
    else { const cc = cx, c = Math.cos(cc), s = Math.sin(cc), wy = L.v[1][0] + L.v[2][0] * c - L.v[2][1] * s, wz = L.v[1][1] + L.v[2][0] * s + L.v[2][1] * c, l1 = L.len[0], l2 = Math.hypot(wy, wz); d = clamp(d, Math.abs(l1 - l2) + 1e-4, (l1 + l2) * 0.9985); const al2 = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), u = dirT + al2; a0 = u - ang(L.v[0][0], L.v[0][1]); const ey = Math.cos(u) * l1, ez = Math.sin(u) * l1; a1 = ang(Math.cos(dirT) * d - ey, Math.sin(dirT) * d - ez) - ang(wy, wz); a2 = a1 + cc; }
    a0 = wrap(a0); a1 = wrap(a1); a2 = wrap(a2); a3 = psi + (sw2 > 0 ? 0 : 0) + slope * 0; let ab = abdI + 0;
    if (fk > 0) { const F = fkDead > 0 ? L.dead : fkLeap > fkLie ? L.leap : L.lie, w = fk; const tw2 = fkDead > 0 ? Math.sin(l * 2.3 + p.seed * 9) * 0.1 : 0; a0 = lerp(a0, F[0] + tw2, w); a1 = lerp(a1, F[1] + tw2, w); a2 = lerp(a2, F[2] + tw2 * 1.5, w); a3 = lerp(a3, F[3] + tw2 * 2, w); const top = (L.toe[0] > 0 ? 1 : -1) * p.side, hx = Math.abs(J[up]), dA = -p.side * Math.asin(clamp((rig.halfW * 0.93 + top * hx * 0.9 - 0.03) / (L.len[0] + L.len[1] + L.len[2]), 0, 0.9)); ab = lerp(ab, fkDead > 0 ? dA : (L.toe[0] > 0 ? 1 : -1) * (fkLie > 0 ? (L.hind ? 0.12 : 0.02) : 0), w); }
    const base = rollAll * Math.max(dead, fkLie * 0.8) ; seg(b, a0, base + ab); chain(b + 1, b, J); seg(b + 1, a1, base + ab); chain(b + 2, b + 1, J); seg(b + 2, a2, base + ab); chain(b + 3, b + 2, J); seg(b + 3, a3 - (1 - fk) * slope * 0.8, base + ab); }
  // --- write
  for (let b = 0; b < NB; b++) { const q = b * 9, k = b * 3, x = J[k], y = J[k + 1], z = J[k + 2]; for (let i = 0; i < 3; i++) { const r0 = R[q + i * 3], r1 = R[q + i * 3 + 1], r2 = R[q + i * 3 + 2], o = off + b * 12 + i * 4; out[o] = r0; out[o + 1] = r1; out[o + 2] = r2; out[o + 3] = P[k + i] - r0 * x - r1 * y - r2 * z; } }
}
const GH = new Float64Array(4), slopeAdj = (s, fz) => -Math.tan(s) * fz, wrap = (a) => (a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a), seg = (b, a, z) => rootR(b, a, 0, z), chain = (b, pb, J) => pivot(b, pb, J);
/** a point of the bind pose (metres) carried by bone b in the last pose */
export function carried(b, J, x, y, z, o) { const q = b * 9, k = b * 3; x -= J[k]; y -= J[k + 1]; z -= J[k + 2]; for (let i = 0; i < 3; i++) o[i] = P[k + i] + R[q + i * 3] * x + R[q + i * 3 + 1] * y + R[q + i * 3 + 2] * z; return o; }
/** shared with birds.js */
export const kit = { local, rootR, pivot, seg, write(J, out, off) { for (let b = 0; b < NB; b++) { const q = b * 9, k = b * 3, x = J[k], y = J[k + 1], z = J[k + 2]; for (let i = 0; i < 3; i++) { const r0 = R[q + i * 3], r1 = R[q + i * 3 + 1], r2 = R[q + i * 3 + 2], o = off + b * 12 + i * 4; out[o] = r0; out[o + 1] = r1; out[o + 2] = r2; out[o + 3] = P[k + i] - r0 * x - r1 * y - r2 * z; } } }, scale(b, s) { const o = b * 9; for (let i = 0; i < 9; i++) R[o + i] *= s; } };
