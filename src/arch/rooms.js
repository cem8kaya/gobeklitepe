// The rock-cut pillar room (after Karahantepe Structure AB) and the relief room (after Sayburc).
import { KARAHAN as KA, SAYBURC as SB } from '../world/layout.js';
import { Batch, wallFace, wallCore, block, boulder, ringFrame, lineFrame, yawAxes, limestone, sheet, pole, EARTH, mulberry32, noise2, clamp, lerp, smoothstep, UP } from './batch.js';
import { sculpt, placer, smax, smin, box } from './sdf.js';
import { headField, HEAD_BOX, postField, bowlField } from './figures.js';
import { SAY, tPillar } from './pillar.js';
const TAU = Math.PI * 2, wrap = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const ROCK = [0.50, 0.445, 0.35];

export function buildKarahan(ctx, mats, add, q) {
  const rng = mulberry32(ctx.seed + 202), floor = ctx.heightAt(KA.x, KA.z), top = floor + KA.depth, S = new Batch({ n: 26000 }), C = new Batch({ n: 3000 }), n = q.low ? 72 : 128, half = KA.gapHalfWidth;
  const ux = Math.cos(KA.gap), uz = Math.sin(KA.gap), gapAt = (r) => Math.asin(Math.min(0.99, half / r)), W = (a, r) => [KA.x + Math.cos(a) * r, KA.z + Math.sin(a) * r];
  const shade = (y) => lerp(0.50, 1, smoothstep(floor - 0.1, top + 0.2, y));
  // plan: rounded trapezoid. strata: ledges and undercuts left by picking the rock along its bedding
  const plan = (a) => 4.42 + 0.20 * Math.cos(2 * (a - 0.5)) + 0.14 * noise2(Math.cos(a) * 1.6 + 5, Math.sin(a) * 1.6, 3), strata = (y, a) => 0.085 * noise2(y * 3.1, a * 0.9 + 3, 12) + 0.05 * noise2(y * 7.7 + 4, a * 2.2, 13) + 0.045 * noise2(a * 9, y * 2.4, 14);
  const g = gapAt(4.5), a0 = KA.gap + g, span = TAU - 2 * g, wallY = (v) => lerp(floor - 0.03, top + 0.16, v), rimY = (a, r) => Math.max(ctx.heightAt(...W(a, r)), lerp(top, -1e3, smoothstep(5.6, 5.7, r))) ;
  S.set({ c: ROCK, dress: 0.28, seed: 0.42 });
  sheet(S, n, q.low ? 9 : 16, (u, v) => { const a = a0 + span * u, y = wallY(v), r = plan(a) + strata(y, a) + 0.10 * v - 0.10 * smoothstep(0.12, 0, v), p = W(a, r); return [p[0], y, p[1]]; }, { ao: (u, v, p) => shade(p[1]) * lerp(0.7, 1, smoothstep(0, 0.12, v)), flip: true, each: (B, u, v, p) => { B.foot = clamp(1 - v * 4) * 0.55; } });
  S.foot = 0; // rock lip running out under the soil
  sheet(S, n, 5, (u, v) => { const a = a0 + span * u, r = lerp(plan(a) + 0.10 + strata(top + 0.16, a), 7.0, v), p = W(a, r), h = ctx.heightAt(...p), k = 0.16 + 0.09 * noise2(a * 5, r * 1.3, 15) - 0.05 * v; return [p[0], lerp(Math.max(top, h) + k, h - 0.12, smoothstep(0.45, 1, v)), p[1]]; }, { ao: (u, v) => lerp(1, 0.8, v), flip: true });
  // entry: side cheeks and worn rock-cut steps following the ramp
  for (const s of [1, -1]) sheet(S, q.low ? 10 : 20, 6, (u, v) => { const r = lerp(4.15, KA.rampEnd + 0.1, u), lat = s * (half + 0.03 + 0.16 * v + 0.05 * noise2(r * 2.2, v * 3 + s, 16)), x = KA.x + ux * r - uz * lat, z = KA.z + uz * r + ux * lat, h0 = ctx.heightAt(KA.x + ux * r, KA.z + uz * r) - 0.1, h1 = Math.max(ctx.heightAt(KA.x + ux * r - uz * s * 2.6, KA.z + uz * r + ux * s * 2.6), h0) + 0.14 * (1 - u); return [x, lerp(h0, h1 + 0.05, v), z]; }, { ao: (u, v) => lerp(0.62, 1, v), flip: s < 0 });
  for (const s of [1, -1]) sheet(S, 14, 2, (u, v) => { const r = lerp(4.15, KA.rampEnd + 0.1, u), lat = s * (half + 0.16 + 1.25 * v), x = KA.x + ux * r - uz * lat, z = KA.z + uz * r + ux * lat, h = ctx.heightAt(KA.x + ux * r - uz * s * 2.6, KA.z + uz * r + ux * s * 2.6), hh = ctx.heightAt(x, z); return [x, v < 0.99 ? Math.max(h, hh) + 0.19 * (1 - u) + 0.04 * (1 - v) : hh - 0.08, z]; }, { flip: s < 0 });
  const ramp = (r) => ctx.heightAt(KA.x + ux * r, KA.z + uz * r); S.dress = 0.55;
  for (let i = 0; i < 11; i++) { const r = 4.62 + i * 0.58, y = ramp(r); S.c = limestone(rng, { warm: 0.4, fresh: 0.1 }); S.seed = rng(); S.foot = 0.45; const sl = (ramp(r + 0.3) - ramp(r - 0.3)) / 0.6 * 0.55, L = Math.hypot(1, sl), F = [ux / L, sl / L, uz / L], Z = [-uz, 0, ux], Y = [-ux * sl / L, 1 / L, -uz * sl / L]; block(S, [KA.x + ux * r - Y[0] * 0.13, y - 0.15, KA.z + uz * r - Y[2] * 0.13], F, Y, Z, 0.57, 0.175, 2.36, { rng, irr: 0.035, bev: 0.035, taper: 0 }); }
  // floor
  S.set({ c: [0.47, 0.42, 0.335], dress: 0.85, foot: 0.07, seed: 0.77 }); sheet(S, 60, 6, (u, v) => { const a = u * TAU, r = v * 4.75, p = W(a, r); return [p[0], floor + 0.022 + 0.005 * noise2(p[0], p[1], 2), p[1]]; }, { ao: (u, v) => lerp(0.92, 0.50, smoothstep(0.62, 0.96, v)), flip: true });
  // low bench of living rock along the western wall, posts rising from it and from the floor
  const west = KA.gap + Math.PI; // wall opposite the entrance
  S.set({ c: ROCK, dress: 0.5, foot: 0.3, seed: 0.42 });
  const bench = (aA, aB, rI, h) => { const m = 40; sheet(S, m, 5, (u, v) => { const a = lerp(aA, aB, u), e = Math.min(1, Math.min(u, 1 - u) * 9), r = v < 0.45 ? rI - 0.05 * (0.4 - v) + 0.04 * noise2(a * 7, v * 3, 17) : lerp(rI + 0.02, plan(a) + 0.12, (v - 0.4) / 0.6), y = floor + (v < 0.35 ? v / 0.4 * h * 0.92 : h + 0.012 * noise2(a * 9, r * 3, 18)) * (0.25 + 0.75 * Math.sqrt(e)), p = W(a, r); return [p[0], y, p[1]]; }, { ao: (u, v) => lerp(0.55, 0.9, Math.min(1, v * 2.4)), flip: true }); };
  bench(west - 1.05, west + 1.02, 3.35, 0.42);
  const posts = [], post = (a, r, h, w, base) => { const p = W(a, r), k = rng(); S.c = [ROCK[0] * (0.95 + 0.14 * k), ROCK[1] * (0.95 + 0.14 * k), ROCK[2] * (0.95 + 0.12 * k)]; S.seed = k; S.dress = 0.72; S.foot = 0; const f = postField(h, w, k); sculpt(S, f, [-w - 0.30, 0.0, -w - 0.30], [w + 0.30, h + 0.06, w + 0.30], q.low ? 0.09 : 0.068, { place: placer(p[0], floor + base - 0.04, p[1], a), ao: (x, y) => lerp(0.55, 1, smoothstep(0, 0.9, y)) }); posts.push(p); ctx.colliders.push({ type: 'circle', x: p[0], z: p[1], r: w + 0.08 }); };
  for (const [da, r, h] of [[-0.46, 2.72, 1.66], [-0.86, 2.86, 1.72], [0.46, 2.72, 1.70], [0.86, 2.86, 1.62]]) post(west + da, r, h, 0.165, 0); // front row, two on each side of the head
  for (const [da, h, w] of [[-0.98, 1.30, 0.19], [-0.66, 1.05, 0.17], [-0.36, 1.18, 0.18], [0.36, 1.14, 0.19], [0.66, 1.34, 0.17], [0.97, 1.02, 0.20]]) post(west + da, 3.86, h - 0.2, w, 0.40); // shorter back row on the bench
  { const p = W(west + 1.32, 3.2); S.c = limestone(rng, { fresh: 0.2 }); S.dress = 0.7; S.foot = 0.3; block(S, [p[0], floor - 0.02, p[1]], ...yawAxes(west + 1.32), 0.13, 1.42, 0.44, { rng, irr: 0.07, bev: 0.03 }); ctx.colliders.push({ type: 'circle', x: p[0], z: p[1], r: 0.26 }); posts.push(p); } // the eleventh: a flat slab set in a groove
  // the head: grows out of the wall, neck like a snake, turned towards the steps
  { const a = west - 0.02, p = W(a, 3.55); S.set({ c: [0.535, 0.475, 0.375], dress: 0.62, foot: 0, seed: 0.42 }); sculpt(S, headField, ...HEAD_BOX, q.low ? 0.055 : 0.030, { place: placer(p[0], floor + 1.62, p[1], KA.gap + 0.05, 1.12, 0.06), ao: (x, y, z) => lerp(0.6, 1, smoothstep(-1.4, -0.4, z)) }); ctx.colliders.push({ type: 'circle', x: p[0], z: p[1], r: 0.45 }); }
  // channel along the north ledge, falling into a small basin
  const aB = west + 1.72, bas = W(aB, 3.12); { const m = 44, aE = aB + 1.02, path = (t) => [lerp(aB + 0.10, aE, t), lerp(3.42, 4.02, t) + 0.16 * Math.sin(t * 9.5) * (1 - 0.4 * t)], yT = (t) => floor + lerp(0.50, 0.98, t * t * 0.6 + t * 0.4);
    S.set({ c: ROCK, dress: 0.55, foot: 0.25, seed: 0.42 });
    sheet(S, m, q.low ? 12 : 20, (u, v) => { const [ac, rc] = path(u), rI = lerp(3.02, 3.55, u) + 0.03 * noise2(u * 9, 3, 19), a = ac, yt = yT(u), w = (v - 0.25) / 0.75; if (v < 0.25) { const p = W(a, rI + 0.02 * v); return [p[0], lerp(floor, yt - 0.03, v / 0.25), p[1]]; } const r = lerp(rI + 0.02, plan(a) + 0.14, w), d = Math.abs(r - rc), p = W(a, r); return [p[0], yt - 0.11 * smoothstep(0.115, 0.05, d) + 0.025 * smoothstep(0.20, 0.13, d) + 0.01 * noise2(a * 20, r * 5, 20), p[1]]; }, { ao: (u, v, p) => { const [, rc] = path(u); const r = Math.hypot(p[0] - KA.x, p[2] - KA.z); return lerp(0.6, 0.95, Math.min(1, v * 4)) * (v > 0.25 && Math.abs(r - rc) < 0.075 ? 0.5 : 1); }, flip: true });
    S.foot = 0.15; sculpt(S, bowlField(0.40, 0.40), [-0.48, -0.02, -0.48], [0.48, 0.47, 0.48], q.low ? 0.06 : 0.04, { place: placer(bas[0], floor, bas[1], 0) }); ctx.colliders.push({ type: 'circle', x: bas[0], z: bas[1], r: 0.42 });
    // still water in the basin and a thread of it in the channel
    S.set({ c: [0.045, 0.055, 0.05], dress: 1, foot: 0, earth: 0.6, ao: 0.9 }); }
  S.set({ ao: 1, earth: 0, foot: 0, dress: 0 });
  // stones laid along the straight upper edge
  for (let a = a0 + 0.1; a < west - 1.1; a += 0.085 + 0.05 * rng()) { const p = W(a, plan(a) + 0.42 + 0.1 * rng()), h = top + 0.12; S.c = limestone(rng, { warm: 0.45, dark: 0.1 }); S.seed = rng(); block(S, [p[0], h, p[1]], ...yawAxes(a + rng() * 0.2), 0.42 + 0.2 * rng(), 0.13 + 0.09 * rng(), 0.36 + 0.14 * rng(), { rng, pts: 6 }); }
  // simple shadow caster: the pit wall
  C.set({ c: ROCK, earth: 1 }); sheet(C, 60, 1, (u, v) => { const a = a0 + span * u, p = W(a, plan(a) + 0.34); return [p[0], lerp(floor - 0.2, top + 0.02, v), p[1]]; });
  add(S.mesh(mats.stone, { name: 'karahan' })); add(C.mesh(mats.stone, { name: 'karahan-core' }));
  ctx.colliders.push({ type: 'ring', x: KA.x, z: KA.z, r0: 4.22, r1: 5.3, gap: KA.gap, gapHalf: half + 0.02, top: top + 0.16 });
  for (const s of [1, -1]) { const r = 7.6, lat = s * (half + 0.42); ctx.colliders.push({ type: 'box', x: KA.x + ux * r - uz * lat, z: KA.z + uz * r + ux * lat, hx: 2.6, hz: 0.28, rot: KA.gap }); }
  { const da = 2.05, p = W(west, 3.74); ctx.colliders.push({ type: 'circle', x: p[0], z: p[1], r: 0.5 }); for (const d of [-0.75, -0.35, 0.35, 0.75]) { const w = W(west + d, 3.95); ctx.colliders.push({ type: 'circle', x: w[0], z: w[1], r: 0.55 }); } for (const d of [0.2, 0.55, 0.9]) { const w = W(aB + d, 4.05); ctx.colliders.push({ type: 'circle', x: w[0], z: w[1], r: 0.55 }); } }
  return { floor, top, basin: bas, basinY: floor + 0.36 };
}

export function buildSayburc(ctx, mats, add, q) {
  const rng = mulberry32(ctx.seed + 303), floor = ctx.heightAt(SB.x, SB.z), top = floor + SB.depth, S = new Batch({ n: 26000 }), K = new Batch({ n: 3000 }), P = new Batch({ rel: true, n: 3000 }), half = SB.gapHalfWidth, ga = (r) => Math.asin(half / r), bR = 3.72, bH = SAY.H, wTop = top + 1.06, W = (a, r) => [SB.x + Math.cos(a) * r, SB.z + Math.sin(a) * r];
  const sl = q.low ? 0.46 : 0.37, ch = q.low ? 0.21 : 0.17, pts = q.low ? 6 : 8, pit = (y) => lerp(0.62, 1, smoothstep(floor, wTop, y)), wob = (s, k) => 0.10 * noise2(s * 0.4, k, 7) + 0.05 * noise2(s * 1.5, k, 8), tone = { warm: 0.55 };
  S.set({ c: [0.50, 0.445, 0.35], dress: 0.9, seed: 0.5, foot: 0.04 }); sheet(S, 56, 5, (u, v) => { const a = u * TAU, p = W(a, v * (bR + 0.3)); return [p[0], floor + 0.022, p[1]]; }, { ao: (u, v) => lerp(1, 0.6, smoothstep(0.75, 1, v)), flip: true }); S.set({ dress: 0, foot: 0 });
  const core = (fr, y0, y1, len, seg, ao) => { K.set({ c: EARTH, earth: 1, seed: 0.4, ao: 1 }); wallCore(K, fr, y0, y1, { len, seg, ao }); };
  { const g = ga(SB.rInner), len = (TAU - 2 * g) * SB.rInner, fr = ringFrame(SB.x, SB.z, SB.rInner, SB.gap + g, 1), y1 = (s) => wTop + wob(s, 1); wallFace(S, fr, () => floor + bH - 0.05, y1, { len, ch, sl, rng, pts, tone, ao: pit, jut: 0.04, foot: (y) => clamp(1 - (y - floor - bH) / 0.4) * 0.6, seed: 3 }); core(fr, () => floor, y1, len, 60, pit); }
  { const g = ga(SB.rOuter), len = (TAU - 2 * g) * SB.rOuter, fr = ringFrame(SB.x, SB.z, SB.rOuter, SB.gap - g, -1), y0 = () => top - 0.42, y1 = (s) => wTop + wob((TAU - 2 * g) * SB.rInner - s * SB.rInner / SB.rOuter, 1); wallFace(S, fr, y0, y1, { len, ch, sl, rng, pts, tone, jut: 0.045, batter: 0.07, seed: 5, skip: (s, y) => { const f = fr(s); return y + 0.24 < ctx.heightAt(f[0] + f[2] * 0.3, f[1] + f[3] * 0.3); }, foot: (y) => clamp(1 - (y - top) / 0.4) * 0.7 }); core(fr, y0, y1, len, 60); }
  for (const s of [1, -1]) { const r0 = SB.rInner - 0.02, r1 = SB.rOuter + 0.02, z = SB.z + s * half, fr = s > 0 ? lineFrame(SB.x + r1, z, SB.x + r0, z) : lineFrame(SB.x + r0, z, SB.x + r1, z), y0 = (t) => ctx.heightAt(SB.x + (s > 0 ? r1 - t : r0 + t), SB.z) - 0.05, y1 = () => wTop + 0.03; wallFace(S, fr, y0, y1, { len: fr.len, ch: ch * 1.25, sl: sl * 1.3, rng, pts, tone, batter: 0.01, seed: 8 + s }); core(fr, y0, y1, fr.len, 3); }
  { const g = ga(SB.rInner) + 0.01; for (let a = SB.gap + g; a < SB.gap + TAU - g;) { const w = Math.min((0.34 + 0.42 * rng()) / 5, SB.gap + TAU - g - a), am = a + w / 2; let r = SB.rInner + 0.03; const n = 2 + (rng() < 0.6 ? 1 : 0); for (let i = 0; i < n; i++) { const d = i === n - 1 ? SB.rOuter - 0.10 - r : 1.06 / n * (0.75 + 0.5 * rng()), p = W(am, r + d / 2); S.c = limestone(rng, { warm: 0.45, dark: 0.12 }); S.seed = rng(); block(S, [p[0], wTop + wob((am - SB.gap - ga(SB.rInner)) * SB.rInner, 1) - 0.13 + 0.03 * rng(), p[1]], ...yawAxes(am + (rng() - 0.5) * 0.12), d + 0.01, 0.11 + 0.06 * rng(), w * (r + d / 2) + 0.02, { rng, pts, irr: 0.14 }); r += d; } a += w; } }
  // bench cut in the rock; the narrative panel occupies the western side, opposite the doorway
  const g0 = ga(bR), L = SAY.L, aP = Math.PI, da = L / 2 / bR, W2 = SAY.w, HV = SAY.w * 2, bc = [0.545, 0.485, 0.385];
  P.set({ c: bc, seed: 0.3, dress: 0.8, foot: 0 }); const strip = (aA, aB, m, rel) => { const v0 = P.nv; for (let i = 0; i <= m; i++) for (let j = 0; j <= 4; j++) { const a = lerp(aA, aB, i / m), y = j / 4, nx = -Math.cos(a), nz = -Math.sin(a), p = W(a, bR + 0.02 * y); P.layer = rel ? 14 : -1; P.t = UP; P.foot = rel ? 0 : clamp(0.7 - y) * 0.5; P.v(p[0], floor + y * bH, p[1], nx, 0.03, nz, lerp(0.72, 1, y), 0, 0, (SAY.u0 + y * SAY.H) / W2, (SAY.v0 + i / m * L) / HV); } for (let i = 0; i < m; i++) for (let j = 0; j < 4; j++) { const k = v0 + i * 5 + j; P.quad(k, k + 5, k + 6, k + 1); } };
  strip(aP - da, aP + da, 40, true); strip(SB.gap + g0, aP - da, 40, false); strip(aP + da, SB.gap + TAU - g0, 40, false); P.layer = -1; P.t = [1, 0, 0]; P.foot = 0;
  // seat: broad slabs with a rounded nose
  S.set({ dress: 0.6, foot: 0.08 }); for (let a = SB.gap + g0; a < SB.gap + TAU - g0 - 1e-3;) { let w = (0.6 + 0.6 * rng()) / bR; if (SB.gap + TAU - g0 - a < w * 1.4) w = SB.gap + TAU - g0 - a; const am = a + w / 2, d = SB.rInner + 0.06 - bR + 0.06, p = W(am, bR - 0.06 + d / 2); S.c = limestone(rng, { warm: 0.5, fresh: 0.2 }); S.seed = rng(); S.ao = 0.9; block(S, [p[0], floor + bH - 0.012, p[1]], ...yawAxes(am), d, 0.075, w * bR + 0.05, { rng, irr: 0.035, bev: 0.02 }); a += w; } S.set({ dress: 0, foot: 0, ao: 1 });
  // four small T pillars that once divided the bench
  for (const a of [aP - 1.02, aP + 1.02, 0.95, -0.95]) { const p = W(a, 4.13); tPillar(P, [p[0], floor + 0.3, p[1]], a + Math.PI, { H: 1.95, sw: 0.44, hw: 0.86, hh: 0.36, t: 0.26, over: 0.6 }, { rng, hidden: bH - 0.3, foot: 0.3 }); }
  const fx = SB.x + 0.3, fz = SB.z; hearthRing(S, fx, floor, fz, 0.55, 0, rng);
  add(S.mesh(mats.stone, { cast: false, name: 'sayburc-stones' })); add(K.mesh(mats.stone, { name: 'sayburc-core' })); add(P.mesh(mats.relief, { name: 'sayburc-relief' }));
  const G = { type: 'ring', x: SB.x, z: SB.z, gap: SB.gap }; ctx.colliders.push({ ...G, r0: bR - 0.06, r1: SB.rInner, gapHalf: half + 0.05, top: floor + bH }, { ...G, r0: SB.rInner, r1: SB.rOuter + 0.05, gapHalf: half + 0.05, top: wTop + 0.05 });
  return { floor, wTop, fire: { id: 'sayburc', x: fx, y: floor + 0.05, z: fz, size: 0.5, kind: 'enclosure' } };
}
/** ring of hearth stones with an ash bed */
export function hearthRing(B, x, y, z, r, big, rng) {
  const n = Math.round(TAU * r / (big ? 0.44 : 0.27)); B.set({ dress: 0, foot: 0.75, earth: 0 }); for (let i = 0; i < n; i++) { const a = i / n * TAU + rng() * 0.1, s = (big ? 0.46 : 0.28) * (0.8 + 0.45 * rng()); B.c = limestone(rng, { warm: 0.6, dark: 0.55 }); boulder(B, x + Math.cos(a) * r, y - 0.05, z + Math.sin(a) * r, s, s * (0.62 + 0.3 * rng()), s * 0.86, a + rng() * 0.5, rng, { n: big ? 4 : 3 }); }
  B.set({ c: [0.075, 0.068, 0.062], earth: 1, foot: 0, seed: 0.1 }); sheet(B, 16, 3, (u, v) => { const a = u * TAU, q = v * r * 0.92; return [x + Math.cos(a) * q, y + 0.035 + 0.05 * (1 - v * v) + 0.015 * noise2(a * 3, q * 8, 3), z + Math.sin(a) * q]; }, { ao: (u, v) => lerp(1, 0.6, v), flip: true }); B.set({ earth: 0 });
}
