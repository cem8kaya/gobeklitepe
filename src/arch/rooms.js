// Two buildings of Göbeklitepe's own (v0.5): the one on the bedrock floor, after Building E, and a rectangular room of troughs and querns.
// Until v0.4 copies of the pillar room of Karahantepe and the relief room of Sayburç stood here; those now stand only in their own places (sites/).
import { KARAHAN as KA, SAYBURC as SB } from '../world/layout.js';
import { Batch, wallFace, wallCore, block, boulder, ringFrame, lineFrame, yawAxes, limestone, sheet, EARTH, mulberry32, noise2, clamp, lerp, smoothstep, UP } from './batch.js';
import { sculpt, placer, smax, smin, box, cap, ell } from './sdf.js';
import { bowlField, troughField } from './figures.js';
import { quernField, handField } from './sites/kar_figures.js';
import { tPillar } from './pillar.js';
const TAU = Math.PI * 2, ROCK = [0.50, 0.445, 0.35], BASALT = [0.115, 0.112, 0.11];

/** Building E: a floor smoothed out of the living rock, two pedestals left standing from it, two pits cut into the plateau north of it.
 *  Known: floor, pedestals, pits. Our own: the wall, the bench, the plain pillars and the basin for the rite with water */
export function buildRockFloor(ctx, mats, add, q) {
  const rng = mulberry32(ctx.seed + 202), floor = ctx.heightAt(KA.x, KA.z), top = floor + KA.depth, S = new Batch({ n: 26000 }), C = new Batch({ n: 3000 }), P = new Batch({ rel: true, n: 3000 }), n = q.low ? 72 : 120, half = KA.gapHalfWidth;
  const ux = Math.cos(KA.gap), uz = Math.sin(KA.gap), gapAt = (r) => Math.asin(Math.min(0.99, half / r)), W = (a, r) => [KA.x + Math.cos(a) * r, KA.z + Math.sin(a) * r], shade = (y) => lerp(0.52, 1, smoothstep(floor - 0.1, top + 0.2, y));
  const cut = 1.05, wTop = top + 0.42, wob = (s, k) => 0.09 * noise2(s * 0.4, k, 7) + 0.05 * noise2(s * 1.5, k, 8), strata = (y, a) => 0.05 * noise2(y * 3.1, a * 0.9 + 3, 12) + 0.035 * noise2(y * 7.7 + 4, a * 2.2, 13), rI = 4.42;
  const g = gapAt(4.5), a0 = KA.gap + g, span = TAU - 2 * g;
  // the lower part of the wall is the rock itself, picked back in ledges; a dry-stone wall stands on it
  S.set({ c: ROCK, dress: 0.32, seed: 0.42 });
  sheet(S, n, q.low ? 5 : 8, (u, v) => { const a = a0 + span * u, y = lerp(floor - 0.03, floor + cut + 0.05, v), r = rI + strata(y, a) + 0.03 * v, p = W(a, r); return [p[0], y, p[1]]; }, { ao: (u, v, p) => shade(p[1]) * lerp(0.7, 1, smoothstep(0, 0.2, v)), flip: true });
  sheet(S, n, 2, (u, v) => { const a = a0 + span * u, p = W(a, lerp(rI + strata(floor + cut + 0.05, a) + 0.03, rI + 0.24, v)); return [p[0], floor + cut + 0.05 + 0.015 * noise2(a * 9, v, 14), p[1]]; }, { ao: () => 0.8, flip: true });
  S.set({ dress: 0, foot: 0 }); const sl = q.low ? 0.48 : 0.38, ch = q.low ? 0.215 : 0.175, pts = q.low ? 6 : 8, tone = { warm: 0.5 }, core = (fr, y0, y1, len, seg) => { C.set({ c: EARTH, earth: 1, seed: 0.4, ao: 1 }); wallCore(C, fr, y0, y1, { len, seg }); };
  { const r = rI + 0.16, gi = gapAt(r), len = (TAU - 2 * gi) * r, fr = ringFrame(KA.x, KA.z, r, KA.gap + gi, 1), y1 = (s) => wTop + wob(s, 1); wallFace(S, fr, () => floor + cut, y1, { len, ch, sl, rng, pts, tone, ao: shade, jut: 0.04, batter: 0.03, seed: 3 }); core(fr, () => floor + cut, y1, len, 60); }
  { const r = KA.rOuter - 0.5, go = gapAt(r), len = (TAU - 2 * go) * r, fr = ringFrame(KA.x, KA.z, r, KA.gap - go, -1), y0 = () => top - 0.5, y1 = (s) => wTop + wob((TAU - 2 * go) * (rI + 0.16) - s * (rI + 0.16) / r, 1); wallFace(S, fr, y0, y1, { len, ch, sl, rng, pts, tone, jut: 0.045, batter: 0.07, seed: 5, foot: (y) => clamp(1 - (y - top) / 0.4) * 0.7 }); core(fr, y0, y1, len, 60); }
  { const r0 = rI + 0.2, r1 = KA.rOuter - 0.55, gc = gapAt(r0) + 0.02; for (let a = KA.gap + gc; a < KA.gap + TAU - gc;) { const w = Math.min((0.36 + 0.4 * rng()) / 5, KA.gap + TAU - gc - a), am = a + w / 2, m = 2; for (let i = 0; i < m; i++) { const d = (r1 - r0) / m, p = W(am, r0 + d * (i + 0.5)); S.set({ c: limestone(rng, { warm: 0.45, dark: 0.12 }), seed: rng(), dress: 0, foot: 0 }); block(S, [p[0], wTop + wob((am - KA.gap - gapAt(rI + 0.16)) * (rI + 0.16), 1) - 0.12 + 0.03 * rng(), p[1]], ...yawAxes(am + (rng() - 0.5) * 0.14), d + 0.05, 0.12 + 0.06 * rng(), w * (r0 + d * i) + 0.05, { rng, pts, irr: 0.14 }); } a += w; } }
  // way in: rock-cut cheeks and worn steps down the ramp
  S.set({ c: ROCK, dress: 0.3, seed: 0.42, foot: 0 });
  for (const s of [1, -1]) sheet(S, q.low ? 10 : 20, 6, (u, v) => { const r = lerp(4.15, KA.rampEnd + 0.1, u), lat = s * (half + 0.03 + 0.16 * v + 0.05 * noise2(r * 2.2, v * 3 + s, 16)), x = KA.x + ux * r - uz * lat, z = KA.z + uz * r + ux * lat, h0 = ctx.heightAt(KA.x + ux * r, KA.z + uz * r) - 0.1, h1 = Math.max(ctx.heightAt(KA.x + ux * r - uz * s * 2.6, KA.z + uz * r + ux * s * 2.6), h0) + 0.14 * (1 - u) + 0.36 * smoothstep(5.7, 5.2, r); return [x, lerp(h0, h1 + 0.05, v), z]; }, { ao: (u, v) => lerp(0.62, 1, v), flip: s < 0 });
  for (const s of [1, -1]) sheet(S, 14, 2, (u, v) => { const r = lerp(4.15, KA.rampEnd + 0.1, u), lat = s * (half + 0.16 + 1.25 * v), x = KA.x + ux * r - uz * lat, z = KA.z + uz * r + ux * lat, h = ctx.heightAt(KA.x + ux * r - uz * s * 2.6, KA.z + uz * r + ux * s * 2.6), hh = ctx.heightAt(x, z); return [x, v < 0.99 ? Math.max(h, hh) + 0.19 * (1 - u) + 0.04 * (1 - v) : hh - 0.08, z]; }, { flip: s < 0 });
  const ramp = (r) => ctx.heightAt(KA.x + ux * r, KA.z + uz * r); S.dress = 0.55;
  for (let i = 0; i < 11; i++) { const r = 4.62 + i * 0.58, y = ramp(r); S.c = limestone(rng, { warm: 0.4, fresh: 0.1 }); S.seed = rng(); S.foot = 0.45; const k = (ramp(r + 0.3) - ramp(r - 0.3)) / 0.6 * 0.55, L = Math.hypot(1, k), F = [ux / L, k / L, uz / L], Z = [-uz, 0, ux], Y = [-ux * k / L, 1 / L, -uz * k / L]; block(S, [KA.x + ux * r - Y[0] * 0.13, y - 0.15, KA.z + uz * r - Y[2] * 0.13], F, Y, Z, 0.57, 0.175, 2.36, { rng, irr: 0.035, bev: 0.035, taper: 0 }); }
  // the floor: one piece with the hill, smoothed like skin
  S.set({ c: [0.545, 0.49, 0.395], dress: 0.98, foot: 0.03, seed: 0.77 }); sheet(S, 64, 8, (u, v) => { const a = u * TAU, r = v * (rI + 0.2), p = W(a, r); return [p[0], floor + 0.022 + 0.003 * noise2(p[0], p[1], 2), p[1]]; }, { ao: (u, v) => lerp(0.96, 0.55, smoothstep(0.66, 0.96, v)), flip: true });
  // bench along the wall, cut from the rock and covered with slabs
  const bR = 3.72, bH = 0.44, gb = gapAt(bR) + 0.03; S.set({ c: ROCK, dress: 0.62, foot: 0.2, seed: 0.42 });
  sheet(S, n, 3, (u, v) => { const a = KA.gap + gb + (TAU - 2 * gb) * u, p = W(a, bR + 0.02 * v + 0.02 * noise2(a * 6, v * 2, 17)); return [p[0], floor + v * bH, p[1]]; }, { ao: (u, v) => lerp(0.6, 0.95, v), flip: true });
  S.set({ dress: 0.62, foot: 0.08 }); for (let a = KA.gap + gb; a < KA.gap + TAU - gb - 1e-3;) { let w = (0.6 + 0.6 * rng()) / bR; if (KA.gap + TAU - gb - a < w * 1.4) w = KA.gap + TAU - gb - a; const am = a + w / 2, d = rI - bR + 0.12, p = W(am, bR - 0.05 + d / 2); S.c = limestone(rng, { warm: 0.45, fresh: 0.25 }); S.seed = rng(); S.ao = 0.9; block(S, [p[0], floor + bH - 0.012, p[1]], ...yawAxes(am), d, 0.075, w * bR + 0.05, { rng, irr: 0.035, bev: 0.02 }); a += w; } S.set({ dress: 0, foot: 0, ao: 1 });
  // two pedestals left standing when the floor was cut, a plain pillar in the slot of each. The pair looks towards the way in
  const pillars = []; for (const s of [1, -1]) { const x = KA.x - uz * s * 1.22, z = KA.z + ux * s * 1.22; S.set({ c: [0.53, 0.475, 0.38], dress: 0.8, foot: 0.12, seed: 0.42 }); block(S, [x, floor - 0.02, z], ...yawAxes(KA.gap), 1.62, 0.32, 0.92, { rng, irr: 0.05, bev: 0.05, taper: 0.05 });
    tPillar(P, [x, floor + 0.2, z], KA.gap, { H: 3.35, sw: 0.86, hw: 1.52, hh: 0.68, t: 0.34, th: 0.37, over: 0.56 }, { rng, hidden: 0.12, foot: 0.1, tone: { fresh: 0.3 } }); ctx.colliders.push({ type: 'box', x, z, hx: 0.82, hz: 0.47, rot: KA.gap, top: floor + 3.5 }); pillars.push([x, z]); }
  // a basin on the floor by the north wall, a shallow groove leads to it from the bench
  const aB = KA.gap + Math.PI + 1.72, bas = W(aB, 2.95); S.set({ c: ROCK, dress: 0.66, foot: 0.15, seed: 0.42 }); sculpt(S, bowlField(0.40, 0.36), [-0.48, -0.02, -0.48], [0.48, 0.43, 0.48], q.low ? 0.06 : 0.04, { place: placer(bas[0], floor, bas[1], 0) }); ctx.colliders.push({ type: 'circle', x: bas[0], z: bas[1], r: 0.42 });
  S.set({ c: [0.05, 0.062, 0.058], dress: 1, foot: 0, earth: 0.5, ao: 0.9 }); sheet(S, 18, 2, (u, v) => { const a = u * TAU; return [bas[0] + Math.cos(a) * v * 0.29, floor + 0.285, bas[1] + Math.sin(a) * v * 0.29]; }, { flip: true });
  // two pits in the plateau to the north, their rims worn smooth; the larger one has a few steps
  for (const [da, r, R, steps] of [[-0.30, 9.7, 1.25, 4], [0.24, 9.4, 0.95, 0]]) {
    const a = -Math.PI / 2 + da, [px, pz] = W(a, r), y = ctx.heightAt(px, pz), lip = (t) => R * (1 + 0.06 * noise2(Math.cos(t) * 1.5 + 4, Math.sin(t) * 1.5, 21)); S.set({ c: ROCK, dress: 0.55, foot: 0.25, seed: 0.42, earth: 0, ao: 1 });
    sheet(S, 40, 5, (u, v) => { const t = u * TAU, rr = lerp(lip(t) + 0.55, lip(t), Math.min(1, v * 1.6)), x = px + Math.cos(t) * rr, z = pz + Math.sin(t) * rr, h = ctx.heightAt(x, z); return [x, v < 0.62 ? h + lerp(-0.08, 0.17, smoothstep(0, 0.5, v)) : lerp(y + 0.17, y + 0.03, (v - 0.62) / 0.38), z]; }, { ao: (u, v) => lerp(1, 0.5, smoothstep(0.5, 1, v)), flip: true });
    S.set({ c: [0.028, 0.036, 0.036], dress: 1, foot: 0, earth: 0.6 }); sheet(S, 30, 2, (u, v) => { const t = u * TAU, rr = lip(t) * v * 1.01; return [px + Math.cos(t) * rr, y + 0.035, pz + Math.sin(t) * rr]; }, { ao: (u, v) => lerp(1, 0.6, v), flip: true });
    S.set({ earth: 0, dress: 0.5, foot: 0.3 }); for (let i = 0; i < steps; i++) { const rr = R - 0.12 - i * 0.2, t = a + Math.PI; S.c = ROCK.map((c) => c * (1 - 0.17 * i)); S.seed = 0.42; S.ao = 1 - 0.18 * i; block(S, [px + Math.cos(t) * rr, y + 0.02 - 0.012 * i, pz + Math.sin(t) * rr], ...yawAxes(t), 0.24, 0.12 - 0.022 * i, 0.72 - 0.05 * i, { rng, irr: 0.05, bev: 0.03 }); } S.ao = 1; ctx.colliders.push({ type: 'circle', x: px, z: pz, r: R + 0.12 });
  }
  S.set({ ao: 1, earth: 0, foot: 0, dress: 0 }); add(S.mesh(mats.stone, { name: 'rock-floor' })); add(C.mesh(mats.stone, { name: 'rock-floor-core' })); add(P.mesh(mats.relief, { name: 'rock-floor-pillars' }));
  ctx.colliders.push({ type: 'ring', x: KA.x, z: KA.z, r0: bR - 0.02, r1: KA.rOuter - 0.45, gap: KA.gap, gapHalf: half + 0.02, top: wTop });
  for (const s of [1, -1]) { const r = 7.6, lat = s * (half + 0.42); ctx.colliders.push({ type: 'box', x: KA.x + ux * r - uz * lat, z: KA.z + uz * r + ux * lat, hx: 2.6, hz: 0.28, rot: KA.gap }); }
  return { floor, top, basin: bas, basinY: floor + 0.32, pillars };
}

/** the pole from the wall of a rectangular room: beings one above the other. Free and simplified; the lowest part is worn away, as on the original */
export const POLE_BOX = [[-0.27, -0.02, -0.24], [0.27, 1.95, 0.30]];
export function poleField(x, y, z) {
  const X = Math.abs(x); let d = cap(x, y, z, 0, 0.16, 0, 0, 1.72, 0, 0.165, 0.150); d = smin(d, box(x, y, z, 0, 0.11, 0, 0.18, 0.12, 0.16, 0.06), 0.06);
  d = smin(d, ell(x, y, z, 0, 1.70, 0.07, 0.170, 0.165, 0.185), 0.05); d = smin(d, ell(x, y, z, 0, 1.655, 0.225, 0.085, 0.070, 0.075), 0.03); d = smin(d, ell(X, y, z, 0.125, 1.835, 0.02, 0.042, 0.052, 0.034), 0.02); d = smax(d, -ell(X, y, z, 0.075, 1.745, 0.232, 0.026, 0.022, 0.026), 0.01);   // an animal's head: ears, snout, eyes
  d = smin(d, cap(X, y, z, 0.165, 1.50, 0.02, 0.135, 1.24, 0.135, 0.050, 0.040), 0.03); d = smin(d, cap(X, y, z, 0.135, 1.24, 0.135, 0.075, 1.27, 0.205, 0.040, 0.032), 0.02);                                                                                                     // its forelegs come round and hold
  d = smin(d, ell(x, y, z, 0, 1.30, 0.165, 0.092, 0.122, 0.085), 0.02); d = smin(d, cap(x, y, z, 0, 1.36, 0.238, 0, 1.29, 0.252, 0.012, 0.020), 0.015); d = smax(d, -ell(X, y, z, 0.038, 1.335, 0.246, 0.017, 0.013, 0.018), 0.008);                                                // a human head
  d = smin(d, cap(X, y, z, 0.172, 1.02, 0.02, 0.150, 0.74, 0.120, 0.044, 0.036), 0.03); d = smin(d, cap(X, y, z, 0.150, 0.74, 0.120, 0.040, 0.70, 0.176, 0.036, 0.026), 0.02); for (let i = 0; i < 3; i++) d = smin(d, cap(X, y, z, 0.060, 0.715 - i * 0.03, 0.172, 0.010, 0.690 - i * 0.03, 0.182, 0.012, 0.009), 0.008); // arms and hands of the next being
  d = smin(d, ell(x, y, z, 0, 0.98, 0.115, 0.080, 0.095, 0.075), 0.03); d = smin(d, ell(x, y, z, 0, 0.47, 0.150, 0.058, 0.066, 0.052), 0.03);
  const sx = 0.168 + 0.012 * Math.sin(y * 17); d = smin(d, smax(Math.hypot(X - sx, z + 0.015 + 0.02 * Math.sin(y * 17)) - 0.030, Math.abs(y - 0.40) - 0.26, 0.02), 0.015); d = smin(d, ell(X, y, z, 0.176, 0.67, 0.0, 0.042, 0.052, 0.036), 0.015);                                     // a snake on either side
  return d * 0.94;
}
/** a rectangular room for grinding and feeding many: huge limestone troughs, querns, a hearth, the pole in the north-eastern wall */
export function buildTroughRoom(ctx, mats, add, q) {
  const rng = mulberry32(ctx.seed + 303), y0 = ctx.heightAt(SB.x, SB.z), S = new Batch({ n: 24000 }), K = new Batch({ n: 2500 }), hx = 3.25, hz = 2.75, th = 0.56, door = 0.86, H = 1.18, sl = q.low ? 0.46 : 0.37, ch = q.low ? 0.21 : 0.17, pts = q.low ? 6 : 8, tone = { warm: 0.55 }, X = (x) => SB.x + x, Z = (z) => SB.z + z;
  S.set({ c: [0.49, 0.44, 0.355], dress: 0.86, seed: 0.5, foot: 0.12 }); sheet(S, 14, 12, (u, v) => { const x = X(lerp(-hx - 0.2, hx + th + 0.1, u)), z = Z(lerp(-hz - 0.2, hz + 0.2, v)); return [x, y0 + 0.024 + 0.004 * noise2(x, z, 2), z]; }, { ao: (u, v) => lerp(0.62, 1, smoothstep(0, 0.12, Math.min(u, 1 - u, v, 1 - v))) }); S.set({ dress: 0, foot: 0 });
  // walls: two faces with a fill, no roof (whether there was one is not known). rise = a little higher where the pole stands
  const top = (x, z) => y0 + H + 0.30 * smoothstep(1.3, 0.4, Math.hypot(x - 1.95, z + hz)) + 0.07 * noise2(x * 0.8 + 3, z * 0.8, 7), base = (x, z) => Math.min(y0, ctx.heightAt(X(x), Z(z))) - 0.12;
  const wall = (ax, az, bx, bz, seed) => { // inner face runs a -> b with its normal into the room
    const fi = lineFrame(X(ax), Z(az), X(bx), Z(bz)), nx = fi(0)[2], nz = fi(0)[3], fo = lineFrame(X(bx) - nx * th, Z(bz) - nz * th, X(ax) - nx * th, Z(az) - nz * th), T = (f) => (s) => { const p = f(s); return top(p[0] - SB.x, p[1] - SB.z); }, B = (f) => (s) => { const p = f(s); return base(p[0] - SB.x, p[1] - SB.z); };
    for (const [f, k, o] of [[fi, 0, { batter: 0.02 }], [fo, 1, { batter: 0.06, foot: (y) => clamp(1 - (y - y0) / 0.4) * 0.7 }]]) { wallFace(S, f, k ? B(f) : () => y0 - 0.03, T(f), { len: f.len, ch, sl, rng, pts, tone, jut: 0.04, seed: seed + k, ...o }); K.set({ c: EARTH, earth: 1, seed: 0.4, ao: 1 }); wallCore(K, f, B(f), T(f), { len: f.len, seg: Math.max(3, Math.round(f.len * 2)) }); }
    for (let s = 0; s < fi.len - 0.05;) { const w = Math.min(0.34 + 0.4 * rng(), fi.len - s), p = fi(s + w / 2); S.set({ c: limestone(rng, { warm: 0.45, dark: 0.1 }), seed: rng(), dress: 0, foot: 0 }); block(S, [p[0] - nx * th / 2, T(fi)(s + w / 2) - 0.09, p[1] - nz * th / 2], [nx, 0, nz], UP, [nz, 0, -nx], th + 0.06, 0.12 + 0.05 * rng(), w + 0.02, { rng, pts, irr: 0.12 }); s += w; }
    const m = fi(fi.len / 2); ctx.colliders.push({ type: 'box', x: m[0] - nx * th / 2, z: m[1] - nz * th / 2, hx: fi.len / 2 + (Math.abs(nz) > 0.5 ? th : 0), hz: th / 2 + 0.03, rot: Math.atan2(bz - az, bx - ax), top: y0 + H });
  };
  wall(-hx, -hz, hx, -hz, 11); wall(hx, hz, -hx, hz, 21); wall(-hx, hz, -hx, -hz, 31); wall(hx, -hz, hx, -door, 41); wall(hx, door, hx, hz, 51);
  for (const s of [1, -1]) for (const e of [1, -1]) { S.set({ c: limestone(rng, { warm: 0.5 }), seed: rng(), dress: 0.3, foot: 0.2 }); block(S, [X(e * (hx + th / 2)), y0 - 0.1, Z(s * (hz + th / 2))], ...yawAxes(0.04 * e), th + 0.06, H + 0.02, th + 0.06, { rng, irr: 0.06, bev: 0.05 }); } // corner stones
  for (const s of [1, -1]) { S.set({ c: limestone(rng, { warm: 0.4, fresh: 0.25 }), seed: rng(), dress: 0.7, foot: 0.3 }); block(S, [X(hx + th / 2), y0 - 0.08, Z(s * (door + 0.02))], ...yawAxes(0), th + 0.08, H + 0.10, 0.17, { rng, irr: 0.05, bev: 0.03 }); } S.set({ c: limestone(rng, { fresh: 0.2 }), dress: 0.85, foot: 0.4 }); block(S, [X(hx + th / 2), y0 - 0.075, Z(0)], ...yawAxes(0), th + 0.2, 0.13, door * 2 - 0.1, { rng, irr: 0.04, bev: 0.03 });
  // the troughs: carved where they stand, too heavy to move
  const trough = (x, z, a, lx, h, lz, fill, c) => { S.set({ c: [0.52, 0.465, 0.37], seed: rng(), dress: 0.52, foot: 0.25, earth: 0 }); sculpt(S, troughField(lx, h, lz), [-lx - 0.08, -0.06, -lz - 0.08], [lx + 0.08, h + 0.08, lz + 0.08], q.low ? 0.078 : 0.052, { place: placer(X(x), y0 - 0.03, Z(z), a + Math.PI / 2), ao: (x1, y1, z1) => (Math.abs(x1) < lx - 0.16 && Math.abs(z1) < lz - 0.15 && y1 < h - 0.04 ? 0.55 : lerp(0.65, 1, smoothstep(0, 0.35, y1))) }); K.set({ c, earth: 1, seed: 0.5, foot: 0, ao: 0.9 }); const co = Math.cos(a), si = Math.sin(a); sheet(K, 6, 3, (u, v) => { const p = (u - 0.5) * 2 * (lx - 0.15), r = (v - 0.5) * 2 * (lz - 0.14); return [X(x) + p * co - r * si, y0 + fill + 0.012 * noise2(p * 5, r * 5, 9), Z(z) + p * si + r * co]; }); ctx.colliders.push({ type: 'box', x: X(x), z: Z(z), hx: lx, hz: lz, rot: a }); };
  trough(-0.55, -2.12, 0.02, 1.02, 0.74, 0.54, 0.46, [0.21, 0.145, 0.065]); trough(-2.62, 0.10, Math.PI / 2 + 0.04, 0.88, 0.66, 0.50, 0.36, [0.30, 0.225, 0.115]);
  // querns with their hand stones along the south wall, a mat of chaff around them
  for (const [x, z, a, l, w, h] of [[-1.75, 2.02, 0.25, 0.34, 0.20, 0.17], [-0.55, 2.10, -0.12, 0.38, 0.22, 0.19], [0.72, 2.04, 0.16, 0.33, 0.19, 0.16]]) { S.set({ c: BASALT.map((v) => v * (0.9 + 0.4 * rng())), seed: rng(), dress: 0.35, foot: 0.12, earth: 0 }); sculpt(S, quernField(l, w, h), [-w - 0.03, -0.05, -l - 0.03], [w + 0.03, h + 0.06, l + 0.03], q.low ? 0.055 : 0.036, { place: placer(X(x), y0 + 0.02, Z(z), a - Math.PI / 2) }); S.c = BASALT.map((v) => v * 1.5); sculpt(S, handField(0.115, 0.052), [-0.13, -0.02, -0.07], [0.13, 0.10, 0.07], q.low ? 0.04 : 0.026, { place: placer(X(x + 0.02), y0 + h * 0.55, Z(z - 0.05), a) }); ctx.colliders.push({ type: 'circle', x: X(x), z: Z(z), r: 0.3 }); }
  for (let i = 0; i < 9; i++) { const x = -2.4 + 3.6 * rng(), z = 1.2 + 0.5 * rng(); S.set({ c: limestone(rng), seed: rng(), dress: 0, foot: 0.4 }); boulder(S, X(x), y0 - 0.01, Z(z), 0.08 + 0.06 * rng(), 0.06, 0.08, rng() * 6, rng, { n: 2 }); }
  // the pole: a third of it stands in the ground, its back in the wall
  const px = 1.95, pz = -hz + 0.05; S.set({ c: [0.56, 0.50, 0.40], seed: 0.62, dress: 0.66, foot: 0, earth: 0 }); sculpt(S, poleField, ...POLE_BOX, q.low ? 0.05 : 0.026, { place: placer(X(px), y0 - 0.32, Z(pz), Math.PI / 2, 1), ao: (x, y) => lerp(0.62, 1, smoothstep(0.3, 0.75, y)) }); ctx.colliders.push({ type: 'circle', x: X(px), z: Z(pz), r: 0.32 });
  const fx = X(1.25), fz = Z(0.15); hearthRing(S, fx, y0 + 0.01, fz, 0.52, 0, rng);
  add(S.mesh(mats.stone, { name: 'trough-room' })); add(K.mesh(mats.stone, { name: 'trough-room-core' }));
  return { floor: y0, wTop: y0 + H, pole: [X(px), Z(pz + 0.6)], fire: { id: 'sayburc', x: fx, y: y0 + 0.06, z: fz, size: 0.5, kind: 'enclosure' } };
}
/** ring of hearth stones with an ash bed */
export function hearthRing(B, x, y, z, r, big, rng) {
  const n = Math.round(TAU * r / (big ? 0.44 : 0.27)); B.set({ dress: 0, foot: 0.75, earth: 0 }); for (let i = 0; i < n; i++) { const a = i / n * TAU + rng() * 0.1, s = (big ? 0.46 : 0.28) * (0.8 + 0.45 * rng()); B.c = limestone(rng, { warm: 0.6, dark: 0.55 }); boulder(B, x + Math.cos(a) * r, y - 0.05, z + Math.sin(a) * r, s, s * (0.62 + 0.3 * rng()), s * 0.86, a + rng() * 0.5, rng, { n: big ? 4 : 3 }); }
  B.set({ c: [0.075, 0.068, 0.062], earth: 1, foot: 0, seed: 0.1 }); sheet(B, 16, 3, (u, v) => { const a = u * TAU, q = v * r * 0.92; return [x + Math.cos(a) * q, y + 0.035 + 0.05 * (1 - v * v) + 0.015 * noise2(a * 3, q * 8, 3), z + Math.sin(a) * q]; }, { ao: (u, v) => lerp(1, 0.6, v), flip: true }); B.set({ earth: 0 });
}
