// Sayburc: the room with the narrative relief at its real width, seven T stones round one in the middle, the building with the two-stepped
// bench where the great pillar lies broken. After E. Ozdogan's publications; heights of walls and small furniture are our reconstruction.
import { ENCLOSURE as E, KARAHAN as KA, SAYBURC as SB, ringSocket } from '../../world/layout.js';
import { Batch, block, boulder, ringFrame, wallCore, yawAxes, limestone, sheet, mulberry32, noise2, clamp, lerp, smoothstep, UP } from '../batch.js';
import { tPillar, bar } from '../pillar.js';
import { drawMotif } from '../relief.js';
import { sculpt, placer } from '../sdf.js';
import { bowlField } from '../figures.js';
import { hearthRing } from '../rooms.js';
import { TAU, ROCK, MORTAR, local, rockFloor, rockWall, rockLip, pitCore, steps, stoneRing, passage, buildingColliders, slab, brokenShaft, scatter, dirtFoot } from './say_kit.js';
import { FRIEZE as F, FIGURES, friezeRelief, manField, MAN_BOX } from './say_relief.js';

/** panel of the smaller standing stones here: signs of one animal each (layers 2-4) */
const PAN = { w: 1.5, head: { x: 0.75, y: 0.01, W: 1.46, H: 0.62 }, shaft: { x: 0.52, y: 0.66, W: 1.02, H: 2.3 }, front: { x: 1.28, y: 0.66, W: 0.42, H: 2.3 } };
const at = (p, k, R, id, x, y, size, o) => drawMotif(p, id, (R.x + x) * k, (R.y + y) * k, size * k, o);
const SIGNS = { // ring index -> what is carved on it; 'c' = the stone in the middle
  c: { motif: 'leopard', draw: (p, k) => { at(p, k, PAN.shaft, 'leopard', 0, 0.50, 0.90); at(p, k, PAN.shaft, 'leopard', 0, 1.26, 0.76, { flip: true }); at(p, k, PAN.front, 'crescent', 0, 0.26, 0.26); at(p, k, PAN.front, 'ring', 0, 0.50, 0.18); } },
  3: { motif: 'aurochs', draw: (p, k) => { at(p, k, PAN.shaft, 'aurochs', 0, 0.44, 0.72); at(p, k, PAN.front, 'bucranium', 0, 0.36, 0.26); } },
  1: { motif: 'snake', draw: (p, k) => { at(p, k, PAN.shaft, 'snake', 0, 0.58, 0.70); at(p, k, PAN.front, 'snake', 0, 0.55, 0.26); } },
};
const bowl = (S, L, al, la, R, h, q, rng, ctx) => { const [x, z] = L.P(al, la); S.set({ seed: rng(), dress: 0.6, foot: 0.4, earth: 0 }); sculpt(S, bowlField(R, h), [-R - 0.09, -0.02, -R - 0.09], [R + 0.09, h + 0.08, R + 0.09], q.low ? 0.06 : 0.042, { place: placer(x, L.floor, z, 0), tint: (B, X, Y, Z) => { const i = Math.hypot(X, Z) < R * 0.78 && Y > 0.18; B.earth = i ? 0.8 : 0; B.c = i ? [0.06, 0.05, 0.045] : [0.46, 0.40, 0.31]; } }); S.set({ earth: 0, dress: 0, foot: 0 }); ctx.colliders.push({ type: 'circle', x, z, r: R }); return { x, z, y: L.floor + 0.28 }; };
const near = (I, id, x, z, y, r, rite) => I.add({ id: 'site-' + id, kind: 'siterite', x, z, y, r, pri: 0.3, data: { id: rite } });

/** the relief room */
function reliefRoom({ ctx, mats, add, q, marker }) {
  const L = local(ctx, SB), rng = mulberry32(ctx.seed + 611), S = new Batch({ n: 42000 }), K = new Batch({ n: 1000 }), P = new Batch({ rel: true, n: 12000 }), bR = 5.25, bH = F.H, nose = bH + 0.026, aP = L.out(), wTop = L.top + 0.85, y1 = (a) => wTop + 0.10 * noise2(a * 2.4, 1, 7) + 0.05 * noise2(a * 9, 1, 8), pit = (y) => lerp(0.62, 1, smoothstep(L.floor, wTop, y));
  const hp = L.W(aP + 0.64, 3.25); rockFloor(S, L, bR + 0.12, { soot: [[hp[0], hp[1], 1.5, 0.8], [...L.W(aP - 0.74, 4.3), 0.95, 0.6]] });
  // bench front, cut from the rock, with the frieze opposite the door. The rest of the face is a shade darker, like the ground of the relief
  const g0 = L.ga(bR), c = [0.545, 0.485, 0.385], face = c.map((v) => v * 0.90), M = 4; P.set({ seed: 0.3, dress: 0.8 });
  const strip = (a0, a1, m, layer) => { const v0 = P.nv; P.layer = layer; P.t = UP; P.c = layer < 0 ? face : c; for (let i = 0; i <= m; i++) for (let j = 0; j <= M; j++) { const a = lerp(a0, a1, i / m), y = j / M * bH, x = (a - aP) * bR + F.L / 2, p = L.W(a, bR + 0.025 * y); P.foot = layer < 0 ? clamp(0.7 - y / bH) * 0.45 : clamp(0.16 - y) * 1.5; P.v(p[0], L.floor + y, p[1], -Math.cos(a), 0.03, -Math.sin(a), lerp(0.70, 1, smoothstep(0, 0.5, y)), 0, 0, (F.u0 + y) / F.w, (F.v0 + x - F.split[Math.max(0, layer)]) / (2 * F.w)); } for (let i = 0; i < m; i++) for (let j = 0; j < M; j++) { const k = v0 + i * (M + 1) + j; P.quad(k, k + M + 1, k + M + 2, k + 1); } }, xa = (x) => aP + (x - F.L / 2) / bR;
  strip(xa(-0.03), xa(F.split[1]), 24, 0); strip(xa(F.split[1]), xa(F.L + 0.05), 24, 1); strip(L.S.gap + g0, xa(-0.03), 40, -1); strip(xa(F.L + 0.05), L.S.gap + TAU - g0, 40, -1); P.set({ layer: -1, t: [1, 0, 0], foot: 0 });
  { const a = xa(F.manX), p = L.W(a, bR + 0.004); P.set({ c: c.map((v) => v * 1.04), seed: 0.3, dress: 0.85 }); sculpt(P, manField, ...MAN_BOX, q.low ? 0.017 : q.high ? 0.0105 : 0.0125, { place: placer(p[0], L.floor + 0.004, p[1], a + Math.PI), ao: (x, y, z) => lerp(0.42, 1, smoothstep(-0.005, 0.05, z)) }); }
  // seat: smoothed rock with a worn nose, hollowed where people sit
  P.set({ c: [0.53, 0.475, 0.38], dress: 0.7, foot: 0.05, seed: 0.3 }); sheet(P, 120, 7, (u, v) => { const a = lerp(L.S.gap + g0, L.S.gap + TAU - g0, u), k = [0, 0.018, 0.055, 0.12, 0.28, 0.46, 0.64, 0.86][Math.round(v * 7)], p = L.W(a, bR + 0.02 + k), h = [0, 0.017, 0.026, 0.028, 0.022, 0.020, 0.024, 0.03][Math.round(v * 7)]; return [p[0], L.floor + bH + h + (v > 0.2 ? 0.010 * noise2(a * 5, k * 3, 18) : 0), p[1]]; }, { ao: (u, v) => (v > 0.75 ? lerp(0.95, 0.5, (v - 0.75) * 4) : 1), flip: true });
  // the wall of field stones on the bench, tall slabs set into it at even distances: two frame the relief
  stoneRing(S, K, L, { rI: 6.0, rO: 7.5, y0I: L.floor + nose - 0.05, y0O: L.top - 0.42, y1, rng, q, ao: pit });
  for (const da of [0.49, 1.13, 1.77, 2.41]) for (const s of [1, -1]) { const a = aP + s * da, p = L.W(a, 6.0); slab(P, [p[0], L.floor + nose - 0.03, p[1]], a + Math.PI, { H: wTop - L.floor - nose + 0.24 + 0.16 * rng(), w: 0.50 + 0.12 * rng(), t: 0.25, narrow: 0.06, slope: 0.03, rough: 0.6 }, { rng, dress: 0.75, foot: 0.25, tone: { fresh: 0.3 } }); }
  passage(S, K, L, { r0: 5.97, rO: 7.5, r1: 10.7, y1: (al, s) => (al < 7.55 ? wTop : L.h(al, s * (L.half + 1.5)) + lerp(0.62, 0.26, smoothstep(7.5, 10.7, al))), rng, q, kerb: false, tone: { warm: 0.55 } });
  steps(S, L, { r0: 5.75, n: 9, d: 0.62, rng });
  hearthRing(S, hp[0], L.floor + 0.02, hp[1], 0.5, 0, rng); ctx.colliders.push({ type: 'circle', x: hp[0], z: hp[1], r: 0.52 }); const b = (() => { const a = -0.74, r = 4.3; return bowl(S, L, -Math.cos(a) * r, -Math.sin(a) * r, 0.36, 0.42, q, rng, ctx); })();
  add(S.mesh(mats.stone, { cast: false, name: 'say-room-stones' })); add(K.mesh(mats.stone, { name: 'say-room-core' })); add(P.mesh(mats.relief, { name: 'say-room-relief' }));
  buildingColliders(ctx, L, [[bR - 0.05, 6.0, L.floor + bH], [6.0, 7.52, wTop + 0.05]], { r0: 7.4, r1: 10.75, th: 0.55 });
  const view = L.W(aP, bR - 3.3), rite = L.W(aP, bR - 1.8); near(ctx.interact, 'relief', rite[0], rite[1], L.floor, 2.3, 'relief'); { const m = L.P(11.4, -2.6); marker('relief', m[0], m[1], SB.gap, 'saybuc_relief'); }
  const relief = FIGURES.map((f) => { const a = xa(f.x), p = L.W(a, bR - 1.55), w = L.W(a, bR); return { id: f.id, x: p[0], z: p[1], y: L.floor, yaw: Math.atan2(Math.cos(a), Math.sin(a)), wx: w[0], wy: L.floor + 0.45, wz: w[1], w: f.w }; });
  return { fires: [{ id: 'say_room', x: hp[0], y: L.floor + 0.06, z: hp[1], size: 0.44, kind: 'enclosure' }, { id: 'say_bowl', ...b, size: 0.33, kind: 'brazier' }], api: { relief, reliefView: { x: view[0], z: view[1], y: L.floor, yaw: Math.atan2(Math.cos(aP), Math.sin(aP)) } } };
}

/** seven standing stones in a ring, one in the middle */
function stoneCircle({ ctx, mats, add, q, bake, marker }) {
  const L = local(ctx, E), rng = mulberry32(ctx.seed + 622), S = new Batch({ n: 40000 }), K = new Batch({ n: 1000 }), P = new Batch({ rel: true, n: 5000 }), bR = 6.48, bH = 0.42, layers = {};
  Object.keys(SIGNS).forEach((id, i) => { layers[id] = 2 + i; bake(2 + i, PAN.w, SIGNS[id].draw, { depth: 0.024 }); });
  const plan = (a) => 7.26 + 0.10 * noise2(Math.cos(a) * 1.8 + 9, Math.sin(a) * 1.8, 3), rim = (a) => L.top + 0.10 + 0.05 * noise2(a * 1.7, 5, 6), crown = (a) => L.top + 0.74 + 0.09 * noise2(a * 2.2, 2, 7) + 0.05 * noise2(a * 8, 2, 8), fl = L.P(1.7, -3.5);
  rockFloor(S, L, bR + 0.12, { n: 72, m: 16, soot: [[fl[0], fl[1], 1.1, 0.6]] }); rockWall(S, L, { plan, y1: rim, n: q.low ? 96 : 160, y0: () => L.floor + bH - 0.05 }); rockLip(S, L, { plan, y1: rim, n: q.low ? 96 : 150 }); pitCore(K, L, { plan, y1: rim });
  // ledge left standing along the wall when the pit was cut
  { const g = L.ga(bR), n = q.low ? 90 : 150; S.set({ c: [0.515, 0.46, 0.365], dress: 0.6, seed: 0.42 }); sheet(S, n, 7, (u, v) => { const a = lerp(L.S.gap + g, L.S.gap + TAU - g, u), j = Math.round(v * 7), r = j < 5 ? bR + [0, -0.012, 0.0, 0.02, 0.07][j] + 0.03 * noise2(a * 6, j * 0.4, 17) : lerp(bR + 0.07, plan(a) + 0.12, (j - 4) / 3), y = [-0.02, 0.16, 0.33, bH - 0.03, bH, bH + 0.012, bH + 0.005, bH + 0.02][j] + (j > 3 ? 0.014 * noise2(a * 7, r * 3, 18) : 0), p = L.W(a, r); return [p[0], L.floor + y, p[1]]; }, { ao: (u, v) => (v < 0.4 ? lerp(0.6, 0.95, v * 2.5) : v > 0.9 ? 0.6 : 1), flip: true, each: (B, u, v) => { B.foot = clamp(0.5 - v) * 0.8; } }); S.foot = 0; }
  stoneRing(S, K, L, { rI: 7.74, rO: 8.64, y0I: L.top + 0.02, y0O: L.top - 0.02, y1: crown, rng, q, tone: { warm: 0.45 }, seed: 5, caps: 1 });
  passage(S, K, L, { r0: 7.22, rO: 8.6, r1: 12.7, th: 0.5, y1: (al, s) => (al < 8.68 ? L.top + 0.74 : L.h(al, s * (L.half + 1.5)) + lerp(0.56, 0.24, smoothstep(8.6, 12.7, al))), rng, q, tone: { warm: 0.45 }, seed: 21, kerb: false, capFrom: 7.55 }); steps(S, L, { r0: 7.05, n: 10, d: 0.60, rng, gaps: 0.10 });
  const pillars = []; for (let i = 0; i < E.pillars; i++) { const k = ringSocket(i), p = L.W(k.a, E.pillarR + 0.02), H = 2.24 + 0.34 * ((i * 0.618) % 1), sg = SIGNS[i]; tPillar(P, [p[0], L.floor, p[1]], k.a + Math.PI, { H, sw: 0.78 + 0.05 * rng(), hw: 1.30 + 0.08 * rng(), hh: 0.52, t: 0.30 + 0.04 * rng(), over: 0.56 }, { layer: sg ? layers[i] : -1, panel: PAN, rng, hidden: bH, foot: 0.32, tone: { fresh: 0.25 } }); pillars.push({ i, x: k.x, z: k.z, y: L.floor, h: H, motif: sg?.motif || null, layer: sg ? layers[i] : -1, a: k.a }); ctx.colliders.push({ type: 'circle', ...(([x, z]) => ({ x, z }))(L.W(k.a, 6.42)), r: 0.30 });
    for (let j = 0; j < 7; j++) { const t = (j + 0.5) / 7 * Math.PI - Math.PI / 2, e = [-Math.cos(t) * 0.55, Math.sin(t) * 0.34], o = L.W(k.a, E.pillarR + 0.02 + e[0] * 0.9), x = o[0] - Math.sin(k.a) * e[1], z = o[1] + Math.cos(k.a) * e[1]; if (Math.hypot(x - E.x, z - E.z) < bR + 0.1) continue; S.set({ c: limestone(rng, { warm: 0.5 }), seed: rng(), foot: 0.3 }); block(S, [x, L.floor + bH - 0.02, z], ...yawAxes(rng() * 6), 0.18, 0.08 + 0.06 * rng(), 0.15, { rng, pts: 6, irr: 0.25 }); } }
  // the tall one in the middle: a low round socle of the living rock, wedge stones in the slot
  { sheet(S.set({ c: [0.51, 0.455, 0.365], dress: 0.7, seed: 0.42 }), 40, 5, (u, v) => { const j = Math.round(v * 5), a = u * TAU, r = [1.12, 1.10, 1.06, 0.99, 0.72, 0.1][j] * (1 + 0.04 * noise2(Math.cos(a) * 2, Math.sin(a) * 2, 4)), p = [E.x + Math.cos(a) * r, E.z + Math.sin(a) * r]; return [p[0], L.floor + [-0.02, 0.08, 0.15, 0.175, 0.175, 0.17][j] + 0.006 * noise2(p[0] * 4, p[1] * 4, 5), p[1]]; }, { ao: (u, v) => (v < 0.2 ? 0.6 : v > 0.9 ? 0.5 : 1), flip: false, each: (B, u, v) => { B.foot = clamp(0.45 - v) * 0.8; } });
    tPillar(P, [E.x, L.floor + 0.10, E.z], E.gap, { H: 3.16, sw: 1.0, hw: 1.72, hh: 0.70, t: 0.44, over: 0.55 }, { layer: layers.c, panel: PAN, rng, hidden: 0.08, foot: 0.3, tone: { fresh: 0.38 } }); pillars.push({ i: 100, x: E.x, z: E.z, y: L.floor, h: 3.3, motif: SIGNS.c.motif, layer: layers.c, central: true, a: E.gap });
    for (let j = 0; j < 14; j++) { const t = j / 14 * TAU, ex = Math.cos(t), ez = Math.sin(t), f = (Math.abs(ex) ** 6 + Math.abs(ez) ** 6) ** (-1 / 6), p = L.P(ex * f * 0.60, ez * f * 0.32); S.set({ c: limestone(rng, { warm: 0.5 }), seed: rng(), foot: 0.35 }); block(S, [p[0], L.floor + 0.15, p[1]], ...yawAxes(rng() * 6), 0.17 + 0.08 * rng(), 0.08 + 0.07 * rng(), 0.14, { rng, pts: 6, irr: 0.25 }); } ctx.colliders.push({ type: 'circle', x: E.x, z: E.z, r: 0.98 }); }
  const f = bowl(S, L, 1.7, -3.5, 0.42, 0.44, q, rng, ctx); S.set({ foot: 0, dress: 0 });
  add(S.mesh(mats.stone, { cast: false, name: 'say-ring-stones' })); add(K.mesh(mats.stone, { name: 'say-ring-core' })); add(P.mesh(mats.relief, { name: 'say-ring-pillars' }));
  buildingColliders(ctx, L, [[bR - 0.05, 7.25, L.floor + bH], [7.25, 8.66, L.top + 0.78]], { r0: 8.5, r1: 12.75, th: 0.5 }); { const m = L.P(15.3, -2.6); marker('ring', m[0], m[1], E.gap, 'sayburc_ring'); }
  const glow = mats.uGlow.value; for (const p of pillars) if (p.motif) ctx.interact.add({ id: 'pillar-' + p.i, kind: 'pillar', x: p.central ? p.x : L.W(p.a, 6.2)[0], z: p.central ? p.z : L.W(p.a, 6.2)[1], y: p.y, r: p.central ? 2.2 : 1.7, data: { i: p.i, motif: p.motif, central: !!p.central } });
  return { fires: [{ id: 'say_ring', ...f, size: 0.38, kind: 'brazier' }], pillars: pillars.map((p) => ({ i: p.i, x: p.x, z: p.z, y: p.y, h: p.h, motif: p.motif, central: !!p.central, setGlow(k) { if (p.layer >= 0) glow[p.layer] = k; } })) };
}

/** the building with benches in two steps; its great pillar broke long ago and lies where it fell */
function steppedRoom({ ctx, mats, add, q, marker }) {
  const L = local(ctx, KA), rng = mulberry32(ctx.seed + 633), S = new Batch({ n: 34000 }), K = new Batch({ n: 1000 }), wTop = L.top + 0.62, y1 = (a) => wTop + 0.09 * noise2(a * 2.1, 3, 7) + 0.05 * noise2(a * 7, 3, 8), pit = (y) => lerp(0.62, 1, smoothstep(L.floor, wTop, y)), R = [3.22, 3.86, 4.55], Hh = [0.37, 0.76];
  const fl = L.P(1.15, -2.35); rockFloor(S, L, R[0] + 0.1, { n: 56, m: 10, soot: [[fl[0], fl[1], 0.9, 0.55]] });
  // each step: upright slabs in front, broad smoothed slabs as seats
  for (let i = 0; i < 2; i++) { const r = R[i], y0 = i ? Hh[0] : 0, h = Hh[i] - y0, g = L.ga(r, L.half + 0.02), a1 = L.S.gap + TAU - g; K.set({ c: MORTAR, earth: 1, seed: 0.4, ao: 0.8 }); wallCore(K, ringFrame(KA.x, KA.z, r, L.S.gap + g, 1), () => L.floor + y0 - 0.02, () => L.floor + Hh[i], { len: (TAU - 2 * g) * r, seg: 56, batter: 0, inset: 0.06 });
    for (let a = L.S.gap + g; a < a1 - 1e-3;) { let w = 0.42 + 0.5 * rng(); if ((a1 - a) * r < w + 0.28) w = (a1 - a) * r; const am = a + w / 2 / r, nx = -Math.cos(am), nz = -Math.sin(am), p = L.W(am, r + 0.09); S.set({ c: limestone(rng, { warm: 0.45, fresh: 0.14 }), seed: rng(), dress: 0.4, foot: i ? 0.2 : 0.5, ao: i ? 0.95 : 0.88 }); block(S, [p[0], L.floor + y0 + h * 0.5 - 0.02, p[1]], [-nz, 0, nx], [nx, 0, nz], UP, w - 0.012, 0.10 + 0.02 * rng(), h - 0.03, { rng, irr: 0.05, aoFoot: 0.5, bev: 0.018 }); a += w / r; }
    for (let a = L.S.gap + g; a < a1 - 1e-3;) { let w = (0.5 + 0.55 * rng()) / r; if (a1 - a < w * 1.45) w = a1 - a; const am = a + w / 2, d = R[i + 1] - r + (i ? 0.08 : 0.10), p = L.W(am, r - 0.05 + d / 2); S.set({ c: limestone(rng, { warm: 0.42, fresh: 0.2 }), seed: rng(), dress: 0.6, foot: 0.1, ao: 0.9 }); block(S, [p[0], L.floor + Hh[i] - 0.055, p[1]], ...yawAxes(am), d, 0.075 + 0.012 * rng(), w * (r + 0.32) - 0.010, { rng, irr: 0.04, bev: 0.018 }); a += w; } }
  S.set({ ao: 1, dress: 0, foot: 0 }); stoneRing(S, K, L, { rI: R[2], rO: 5.9, y0I: L.floor + Hh[1] - 0.05, y0O: L.top - 0.42, y1, rng, q, ao: pit, tone: { warm: 0.5 }, seed: 7 });
  passage(S, K, L, { r0: R[2] - 0.03, rO: 5.9, r1: 8.1, y1: (al, s) => (al < 5.95 ? wTop : L.h(al, s * (L.half + 1.5)) + lerp(0.5, 0.24, smoothstep(5.9, 8.1, al))), rng, q, seed: 31, kerb: false }); steps(S, L, { r0: 4.35, n: 7, d: 0.62, rng });
  // stump of the great pillar, still in its slot; the shaft beside it in two pieces with the head at the far end, a wedge of rubble under the broken end
  const T = 0.46, SW = 0.96, dir = Math.atan2(0.975, -0.22) + L.S.gap, D = [Math.cos(dir), Math.sin(dir)], N = [-D[1], D[0]], o = L.P(-0.30, -1.06), tone = { warm: 0.5, fresh: 0.3 };
  const st = L.P(-0.17, -1.68), v0 = S.nv; S.dress = 0.8; brokenShaft(S, (X, Y, Z) => [st[0] + N[0] * X - D[0] * Z, L.floor - 0.05 + Y - 0.10 * Z, st[1] + N[1] * X - D[1] * Z], { H: 0.66, w: SW, t: T, breakHi: 0.26, rng, tone, seed: 3 }); dirtFoot(S, v0, L.floor, 0.5, 0.4); ctx.colliders.push({ type: 'circle', x: st[0], z: st[1], r: 0.46 });
  const lie = (off, side, yaw, lift0, lift1, len, tip) => { const c = Math.cos(yaw), s = Math.sin(yaw), d = [D[0] * c + N[0] * s, D[1] * c + N[1] * s], n = [-d[1], d[0]], b = [o[0] + D[0] * off + N[0] * side, o[1] + D[1] * off + N[1] * side]; return (X, Y, Z) => [b[0] + d[0] * Y + n[0] * X, L.floor + T / 2 - 0.015 + lerp(lift0, lift1, Y / len) + Z + tip * X, b[1] + d[1] * Y + n[1] * X]; }, shade = (B, i0) => { for (let i = i0; i < B.nv; i++) { const h = B.P[i * 3 + 1] - L.floor; B.S[i * 4 + 1] = Math.min(B.S[i * 4 + 1], lerp(0.34, 1, smoothstep(0, 0.42, h)) * 255); B.S[i * 4 + 3] = Math.round(clamp(1 - h / 0.3) * 0.45 * 120) + 128; } };
  { const i0 = S.nv; brokenShaft(S, lie(0, 0, 0, 0.13, 0.03, 1.46, 0.02), { H: 1.46, w: SW, t: T, breakLo: 0.24, breakHi: 0.10, rng, tone, seed: 3 }); const m2 = lie(1.58, 0.06, 0.06, 0.02, 0.0, 1.5, -0.015); brokenShaft(S, m2, { H: 0.86, w: SW, t: T, breakLo: -0.10, rng, tone, seed: 3 }); S.dress = 0.8; bar(S, [0.08, 0.76 + 0.37, 0], 0.92, 0.37, T / 2 + 0.035, 0.05, [9, 6, 4], m2, { warp: (p) => { p[2] += Math.sign(p[2]) * 0.012 * noise2(p[0] * 2, p[1] * 3, 4); if (p[0] > 0.5) { p[0] -= 0.22 * smoothstep(0.86, 1.40, p[1]) * smoothstep(0.5, 0.95, p[0]); p[1] += 0.05 * noise2(p[0] * 9, p[2] * 7, 5); } } }); shade(S, i0); S.dress = 0; } // one corner of the head knocked off
  { const mid = (k, side = 0) => [o[0] + D[0] * k + N[0] * side, o[1] + D[1] * k + N[1] * side], a = mid(1.15), h = mid(2.72, 0.14); ctx.colliders.push({ type: 'box', x: a[0], z: a[1], hx: 1.20, hz: 0.48, rot: dir }, { type: 'box', x: h[0], z: h[1], hx: 0.40, hz: 0.94, rot: dir });
    for (const [k, side, s, hh] of [[-0.06, -0.24, 0.42, 0.17], [-0.10, 0.22, 0.36, 0.15], [0.24, 0.54, 0.30, 0.20], [3.12, 0.92, 0.32, 0.20], [3.26, 0.56, 0.20, 0.13], [0.1, -0.62, 0.26, 0.16]]) { const p = mid(k, side); S.set({ c: limestone(rng, tone), seed: rng(), dress: 0.5, foot: 0.4 }); block(S, [p[0], L.floor - 0.02, p[1]], ...yawAxes(rng() * 6), s, hh, s * 0.75, { rng, irr: 0.22 }); }
    S.set({ dress: 0, foot: 0 }); scatter(S, L, q.low ? 16 : 34, () => { const t = rng() * 3.0 - 0.3, sd = (rng() - 0.5) * 2.4, p = mid(t, sd); return Math.hypot(p[0] - KA.x, p[1] - KA.z) < 3.0 ? p : null; }, rng, { s0: 0.05, s1: 0.16, y: () => L.floor + 0.022 }); }
  const f = bowl(S, L, 1.15, -2.35, 0.34, 0.40, q, rng, ctx); add(S.mesh(mats.stone, { name: 'say-steps-stones' })); add(K.mesh(mats.stone, { name: 'say-steps-core' }));
  buildingColliders(ctx, L, [[R[0] - 0.05, R[2], L.floor + Hh[1]], [R[2], 5.92, wTop + 0.05]], { r0: 5.8, r1: 8.15, th: 0.55 }); { const m = L.P(8.7, 2.6); marker('bench', m[0], m[1], KA.gap, 'sayburc_bench'); }
  return { fires: [{ id: 'say_steps', ...f, size: 0.31, kind: 'brazier' }] };
}

export async function build(kit) {
  friezeRelief.forEach((draw, i) => kit.bake(i, F.w, draw, { depth: 0.052, bevel: 0.016, dome: 0.45, cutDepth: 0.45 })); await kit.breathe();
  const a = reliefRoom(kit); await kit.breathe(); const b = stoneCircle(kit); await kit.breathe(); const c = steppedRoom(kit);
  return { fires: [...a.fires, ...b.fires, ...c.fires], markers: true, pillars: b.pillars, api: a.api };
}
