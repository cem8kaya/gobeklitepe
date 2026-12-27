// T-shaped pillars: geometry, relief panels and what is carved on each of them.
import { cubeGrid, limestone, noise2, clamp, lerp, smoothstep } from './batch.js';
import { drawMotif } from './relief.js';
import { DESIGN_W, drawDesign } from './design.js';

/** ring pillar panel layout in metres; origin of the layer is its top-left corner. PX = layer width in metres */
export const RING = { w: 2.0, head: { x: 1.0, y: 0.01, W: 1.98, H: 0.86 }, shaft: { x: 0.6, y: 0.92, W: 1.18, H: 3.05 }, front: { x: 1.5, y: 0.92, W: 0.5, H: 3.05 } };
export const CENTRAL = { w: 2.2, shaft: { x: 0.70, y: 0.0, W: 1.38, H: 4.4 }, front: { x: 1.76, y: 0.0, W: 0.66, H: 4.4 } };

/** position of grid node: first and last cell are the rounded edge */
const edge = (t, n, h, r) => { const i = Math.round((t + 1) * 0.5 * n); if (i <= 0) return -h; if (i >= n) return h; if (n < 3) return lerp(-h, h, i / n); if (i === 1) return -h + r; if (i === n - 1) return h - r; return lerp(-h + r, h - r, (i - 1) / (n - 2)); };
/**
 * rounded, slightly irregular stone bar. c = centre, half sizes hx, hy, hz (local X = broad axis, Y up, Z thickness)
 * map(X,Y,Z) -> world [x,y,z]; warp(p) mutates the local point; uv(face, X, Y, Z) -> [u, v]; faces: 0 +Z, 1 -Z, 2 +X (front), 3 -X, 4 top, 5 bottom
 */
export function bar(B, c, hx, hy, hz, r, [nx, ny, nz], map, { warp, ao, uv, layerOf } = {}) {
  const fn = (u, v, w) => { const p = [edge(u, nx, hx, r), edge(v, ny, hy, r), edge(w, nz, hz, r)], q = [clamp(p[0], -hx + r, hx - r), clamp(p[1], -hy + r, hy - r), clamp(p[2], -hz + r, hz - r)], d = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], l = Math.hypot(...d); if (l > 1e-6) for (let i = 0; i < 3; i++) p[i] = q[i] + d[i] / l * r; p[0] += c[0]; p[1] += c[1]; p[2] += c[2]; fn.l = [p[0], p[1], p[2]]; if (warp) warp(p); return map(p[0], p[1], p[2]); };
  const U = uv ? (fi, u, v, w) => { const q = uv(fi, fn.l[0], fn.l[1], fn.l[2]); return q || [0, 0]; } : null; if (U) U.layer = layerOf; cubeGrid(B, nx, ny, nz, fn, ao ? (u, v, w) => ao(edge(v, ny, hy, r) + c[1]) : null, U);
}
/**
 * A T pillar standing at o = [x, y, z] (foot), front narrow edge towards angle a.
 * d: {H, sw shaft width, hw head width, hh head height, t thickness, th head thickness, over (front share of the overhang 0..1)}
 * layer < 0: plain. rough 0..1: unfinished surface (player pillar). frame overrides the world mapping (used by the moving pillar).
 */
export function tPillar(B, o, a, d, { layer = -1, panel = RING, rng, map, rough = 0, hidden = 0, foot = 0.5, tone, seedN = rng() * 90 } = {}) {
  const ca = Math.cos(a), sa = Math.sin(a), M = map || ((X, Y, Z) => [o[0] + ca * X - sa * Z, o[1] + Y, o[2] + sa * X + ca * Z]), dir = (X, Y, Z) => { const p = M(0, 0, 0), q = M(X, Y, Z); return [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; };
  const sh = d.H - d.hh, over = d.over ?? 0.54, extra = d.hw - d.sw, hcx = extra * (over - 0.5), W = panel.w, HV = W * (d.aspect || 2), k = rough, X1 = dir(1, 0, 0), X2 = dir(2, 0, 0), Zm = dir(0, 0, -1);
  B.c = limestone(rng, { warm: 0.45, fresh: 0.38, dark: 0, ...tone }); B.seed = rng(); B.dress = lerp(0.9, 0.12, k); B.earth = 0;
  const warp = (p) => { // hand-worked: faces are never quite flat. Unfinished: bulging, stepped
    const s = 0.011 + 0.075 * k, n1 = noise2(p[1] * 1.3 + seedN, p[0] * 1.1 + p[2] * 0.7, 3), n2 = noise2(p[1] * 1.1 - seedN, p[0] * 1.6 + 7, 4), n3 = noise2(p[0] * 3.1 + seedN, p[1] * 2.7 + p[2] * 3, 6), st = k ? Math.round(n3 * 2) * 0.5 * k * 0.05 : 0;
    p[2] += Math.sign(p[2]) * (n2 * s + k * 0.05 + st); p[0] += n1 * s * 0.9 + Math.sign(p[0]) * (k * 0.045 + st); p[1] += (p[1] > sh * 0.5 ? 1 : 0) * n1 * s * 0.6; };
  const setFace = (panelRect, front) => (fi) => { B.t = fi === 1 ? X2 : fi === 2 ? Zm : X1; return layer >= 0 && (panelRect && (fi === 0 || fi === 1) || front && fi === 2) ? layer : -1; };
  const aoY = (y) => lerp(0.62, 1, smoothstep(hidden - 0.1, hidden + 1.6, y)) * (y > sh - 0.3 && y < sh ? 0.86 : 1);
  B.foot = 0; // shaft
  const S = panel.shaft, F = panel.front, uvS = (fi, X, Y, Z) => fi < 2 ? [(S.x + X) / W, (S.y + (sh - Y)) / HV] : fi === 2 ? [(F.x - Z) / W, (F.y + (sh - Y)) / HV] : [0, 0];
  const v0 = B.nv; bar(B, [0, (sh + 0.12) / 2, 0], d.sw / 2, (sh + 0.12) / 2, d.t / 2, 0.035 + 0.05 * k, k > 0.01 ? [9, 16, 5] : [6, 10, 4], M, { warp, ao: aoY, uv: uvS, layerOf: setFace(S, F) });
  for (let i = v0; i < B.nv; i++) { const y = B.P[i * 3 + 1] - o[1]; if (!map) { const f = clamp(1 - (y - hidden) / 0.7) * foot; B.S[i * 4 + 3] = Math.round(f * 120) + (B.open ? 128 : 0); } }
  const Hd = panel.head, uvH = Hd ? (fi, X, Y, Z) => fi < 2 ? [(Hd.x + (X - hcx)) / W, (Hd.y + (d.H - Y)) / HV] : [0, 0] : null;
  const warpH = (p) => { warp(p); const v = (p[1] - sh) / d.hh, u = (p[0] - hcx) / (d.hw * 0.5); p[1] += -0.05 * d.hh * u * u * (v > 0.5 ? 1 : 0) + (v < 0.5 ? 0.09 * d.hh * Math.max(0, Math.abs(u) - 0.55) : 0); p[0] += (v - 0.5) * 0.035 * Math.sign(u); };
  bar(B, [hcx, sh + d.hh / 2, 0], d.hw / 2, d.hh / 2, (d.th || d.t) / 2 + 0.012, 0.05 + 0.05 * k, k > 0.01 ? [12, 7, 5] : [8, 5, 4], M, { warp: warpH, ao: (y) => (y < sh + 0.1 ? 0.75 : 1), uv: uvH, layerOf: setFace(Hd, false) });
  B.dress = 0; B.layer = -1; B.foot = 0;
}

// ---------- compositions (drawn in pixels; k = px per metre) ----------
const at = (p, k, R, id, x, y, size, o) => drawMotif(p, id, (R.x + x) * k, (R.y + y) * k, size * k, o); // x from the panel axis (+ = front), y down from the panel top
const snakes = (p, k, n, y0, y1, amp = 0.045, R = RING.front, seed = 0) => { const s = 1 / k; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * R.W / (n + 0.35), P = [], m = 26; for (let q = 0; q <= m; q++) { const t = q / m; P.push([(R.x + x + Math.sin(t * 9 + i * 0.6 + seed) * amp) * k, (R.y + lerp(y0, y1, t)) * k, (0.006 + 0.026 * Math.min(1, t * 5)) * k]); } const e = P[m], u = k / 100; p.limb(P); const h = [[-4, -9], [-7.6, -2], [-5.4, 4.5], [0, 8], [5.4, 4.5], [7.6, -2], [4, -9]].map(([a, b]) => [e[0] + a * u, e[1] + b * u]); p.poly(h); p.dot(e[0] - 3.6 * u, e[1] - 1 * u, 1.2 * u).dot(e[0] + 3.6 * u, e[1] - 1 * u, 1.2 * u); } };
const bags = (p, k, R, y) => { for (const x of [-0.56, 0, 0.56]) { const X = (R.x + x) * k, Y = (R.y + y) * k, u = k; p.poly([[X - 0.17 * u, Y], [X + 0.17 * u, Y], [X + 0.17 * u, Y + 0.2 * u], [X - 0.17 * u, Y + 0.2 * u]]); const P = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; P.push([X - Math.cos(a) * 0.11 * u, Y - Math.sin(a) * 0.13 * u, 0.02 * u]); } p.limb(P); } };
const zigzag = (p, k, R, y, n = 9) => { const P = []; for (let i = 0; i <= n; i++) P.push([(R.x + (i / n - 0.5) * R.W * 0.94) * k, (R.y + y + (i % 2 ? 0.05 : -0.05)) * k]); for (let i = 0; i < n; i++) p.limb([[...P[i], 0.016 * k], [...P[i + 1], 0.016 * k]]); };
const R = RING, C = CENTRAL;
export const COMPOSE = {
  fox: (p, k) => { at(p, k, R.shaft, 'fox', 0.02, 0.62, 1.02); at(p, k, R.shaft, 'hsym', -0.3, 1.42, 0.26); at(p, k, R.shaft, 'crescent', 0.08, 1.44, 0.3); at(p, k, R.shaft, 'duck', 0.36, 1.42, 0.3); snakes(p, k, 2, 0.1, 1.55); at(p, k, R.head, 'hflat', 0.1, 0.42, 0.34); },
  snake: (p, k) => { at(p, k, R.shaft, 'snake', 0, 0.86, 1.14); snakes(p, k, 3, 0.05, 1.7, 0.03); at(p, k, R.head, 'snake', -0.1, 0.45, 0.62); at(p, k, R.head, 'snake', 0.5, 0.45, 0.62); },
  crane: (p, k) => { at(p, k, R.shaft, 'crane', 0.0, 0.62, 1.1); at(p, k, R.shaft, 'crane', -0.2, 1.62, 0.66); at(p, k, R.shaft, 'spider', 0.32, 1.62, 0.36); at(p, k, R.front, 'crescent', 0, 0.3, 0.34); at(p, k, R.front, 'ring', 0, 0.56, 0.24); snakes(p, k, 2, 0.8, 1.7); },
  boar: (p, k) => { at(p, k, R.shaft, 'boar', 0.0, 0.7, 1.1); at(p, k, R.shaft, 'duck', -0.3, 1.5, 0.34); at(p, k, R.shaft, 'duck', 0.08, 1.5, 0.34); at(p, k, R.shaft, 'duck', 0.42, 1.5, 0.3); at(p, k, R.front, 'bucranium', 0, 0.4, 0.42); at(p, k, R.head, 'boar', 0.1, 0.44, 0.74); },
  aurochs: (p, k) => { at(p, k, R.shaft, 'aurochs', 0.0, 0.62, 1.1); at(p, k, R.shaft, 'fox', 0.02, 1.62, 0.74); at(p, k, R.front, 'bucranium', 0, 0.36, 0.46); at(p, k, R.front, 'hsym', 0, 0.86, 0.26); at(p, k, R.front, 'ring', 0, 1.2, 0.24); },
  vulture: (p, k) => { bags(p, k, R.head, 0.22); zigzag(p, k, R.head, 0.58); zigzag(p, k, R.head, 0.70); at(p, k, R.shaft, 'vulture', 0.0, 0.58, 1.12); at(p, k, R.shaft, 'scorpion', 0.18, 1.6, 0.72); at(p, k, R.shaft, 'hsym', -0.36, 1.45, 0.24); at(p, k, R.front, 'fox', 0, 0.4, 0.46); snakes(p, k, 1, 0.75, 1.6, 0.06); },
  scorpion: (p, k) => { at(p, k, R.shaft, 'scorpion', 0.0, 0.68, 1.12); at(p, k, R.shaft, 'snake', 0.0, 1.66, 0.6); at(p, k, R.head, 'duck', -0.42, 0.44, 0.5); at(p, k, R.head, 'duck', 0.1, 0.44, 0.5); at(p, k, R.head, 'duck', 0.6, 0.44, 0.5); at(p, k, R.front, 'hflat', 0, 0.3, 0.3); at(p, k, R.front, 'crescent', 0, 0.64, 0.32); },
  leopard: (p, k) => { at(p, k, R.shaft, 'leopard', 0.0, 0.66, 1.12); at(p, k, R.shaft, 'gazelle', -0.02, 1.62, 0.72); snakes(p, k, 2, 0.08, 1.4); at(p, k, R.head, 'hsym', -0.3, 0.44, 0.34); at(p, k, R.head, 'ring', 0.1, 0.44, 0.34); at(p, k, R.head, 'hsym', 0.5, 0.44, 0.34); },
  spider: (p, k) => { at(p, k, R.shaft, 'spider', 0.0, 0.64, 1.08); at(p, k, R.shaft, 'spider', -0.28, 1.52, 0.44); at(p, k, R.shaft, 'hflat', 0.28, 1.5, 0.32); at(p, k, R.front, 'snake', 0, 0.5, 0.48); at(p, k, R.front, 'hsym', 0, 1.0, 0.28); },
  net: (p, k) => { at(p, k, R.shaft, 'net', 0.0, 0.62, 1.12); at(p, k, R.shaft, 'gazelle', 0, 1.66, 0.7); snakes(p, k, 4, 0.04, 1.75, 0.018); at(p, k, R.head, 'aurochs', 0.05, 0.45, 0.78); },
};
/** the player's own drawing: once over the broad face (kept clear of the bench that hides the foot), its main figure three times on the head */
export const composeOwn = (design) => (p, k) => { const u = 0.0108, w = DESIGN_W * u, clip = (x, y, W, H, fn) => { for (const g of [p.f, p.c]) { g.save(); g.beginPath(); g.rect(x * k, y * k, W * k, H * k); g.clip(); } fn(); p.f.restore(); p.c.restore(); }; clip(R.shaft.x - 0.57, R.shaft.y, 1.14, 2.6, () => drawDesign(p, design, (R.shaft.x - w / 2) * k, (R.shaft.y + 0.06) * k, u * k));
  const st = design.items.filter((i) => i[0] === 's').sort((a, b) => b[4] - a[4])[0]; clip(0, 0, R.w, 0.88, () => { for (const x of [-0.58, 0.02, 0.62]) if (st) at(p, k, R.head, st[1], x, 0.45, 0.50, { flip: !!st[6] }); else drawDesign(p, design, (R.head.x + x - 0.16) * k, 0.10 * k, 0.0032 * k); }); };
/** human features of the two central figures: arms, hands, belt, pelt, stole */
export const central = (east) => (p, k) => {
  const S = C.shaft, F = C.front, X = (x) => (S.x + x) * k, Y = (y) => (S.y + y) * k, G = (x) => (F.x + x) * k, limb = (pts, sep, fx = X) => p.limb(pts.map(([x, y, r]) => [fx(x), Y(y), r * k]), sep ? sep * k : 0), h = F.W / 2;
  // arm bent at the elbow, running on to the front edge
  limb([[0.02, -0.05, 0.12], [-0.06, 0.55, 0.115], [-0.17, 1.2, 0.108], [-0.24, 1.66, 0.112], [-0.10, 1.92, 0.105], [0.22, 2.12, 0.094], [0.52, 2.27, 0.086], [0.74, 2.36, 0.082]]);
  // hands: long fingers meeting above the belt
  for (const s of [1, -1]) { limb([[s * (h + 0.04), 2.36, 0.085], [s * (h - 0.07), 2.40, 0.088]], 0, G); for (let i = 0; i < 4; i++) limb([[s * (h - 0.10), 2.345 + i * 0.043, 0.019], [s * 0.10, 2.40 + i * 0.047, 0.0175], [s * 0.028, 2.415 + i * 0.049, 0.015]], 0.006, G); limb([[s * (h - 0.08), 2.33, 0.020], [s * (h - 0.17), 2.285, 0.017], [s * (h - 0.215), 2.29, 0.014]], 0.006, G); }
  // stole: two bands from the neck down the front edge
  for (const s of [1, -1]) p.poly([[G(s * 0.05), Y(0.0)], [G(s * 0.155), Y(0.0)], [G(s * 0.225), Y(0.35)], [G(s * 0.225), Y(2.12)], [G(s * 0.12), Y(2.12)], [G(s * 0.12), Y(0.45)]]), p.line([[G(s * 0.172), Y(0.4)], [G(s * 0.172), Y(2.08)]], 0.012 * k);
  // necklace sign
  if (east) { drawMotif(p, 'hsym', G(0), Y(0.60), 0.16 * k); drawMotif(p, 'crescent', G(0), Y(0.82), 0.2 * k); p.disc(G(0), Y(0.80), 0.028 * k); } else drawMotif(p, 'bucranium', G(0), Y(0.72), 0.2 * k);
  // belt with signs and buckle
  const y0 = 2.78, y1 = 3.0; p.poly([[X(-0.74), Y(y0)], [X(0.74), Y(y0)], [X(0.74), Y(y1)], [X(-0.74), Y(y1)]]); p.poly([[G(-h - 0.03), Y(y0)], [G(h + 0.03), Y(y0)], [G(h + 0.03), Y(y1)], [G(-h - 0.03), Y(y1)]]);
  for (const f of [X, G]) for (const y of [y0 + 0.022, y1 - 0.022]) p.line([[f(f === X ? -0.7 : -h), Y(y)], [f(f === X ? 0.7 : h), Y(y)]], 0.009 * k);
  const sg = (cx, f, r) => { const u = 0.055 * k, x = f(cx), y = Y((y0 + y1) / 2); if (r) { p.line([[x - u, y - u], [x - u, y + u]], 0.018 * k).line([[x + u, y - u], [x + u, y + u]], 0.018 * k).line([[x - u, y], [x + u, y]], 0.018 * k); } else { p.line([[x + u * 0.8, y - u], [x - u * 0.5, y - u * 0.8], [x - u, y], [x - u * 0.5, y + u * 0.8], [x + u * 0.8, y + u]], 0.018 * k); } }; for (let i = 0; i < 6; i++) sg(-0.55 + i * 0.22, X, i % 2 === (east ? 0 : 1)); sg(-0.22, G, 1); sg(0.22, G, 1);
  p.poly([[G(-0.085), Y(y0 - 0.02)], [G(0.085), Y(y0 - 0.02)], [G(0.085), Y(y1 + 0.03)], [G(-0.085), Y(y1 + 0.03)]], 0.01 * k); p.ring(G(0), Y((y0 + y1) / 2), 0.045 * k, 0.018 * k);
  // fox pelt hanging from the belt: hind legs apart, brush in the middle
  p.poly([[G(-0.17), Y(3.03)], [G(0.17), Y(3.03)], [G(0.15), Y(3.22)], [G(0.19), Y(3.42)], [G(0.08), Y(3.50)], [G(-0.08), Y(3.50)], [G(-0.19), Y(3.42)], [G(-0.15), Y(3.22)]]);
  for (const s of [1, -1]) limb([[s * 0.13, 3.38, 0.055], [s * 0.185, 3.56, 0.036], [s * 0.175, 3.72, 0.026], [s * 0.21, 3.80, 0.022]], 0, G); limb([[0, 3.42, 0.035], [0.012, 3.60, 0.058], [-0.012, 3.80, 0.066], [0.0, 3.98, 0.045], [0.004, 4.08, 0.012]], 0.009, G); for (const s of [-0.02, 0.02]) p.line([[G(s), Y(3.62)], [G(s * 0.6), Y(3.9)]], 0.007 * k);
  if (east) drawMotif(p, 'fox', X(0.29), Y(1.32), 0.70 * k, { rot: -0.12 }); // the fox in the crook of the arm
};
/** Sayburc bench: v runs along the bench (left to right), u upwards. X = metres from the left, Y = metres above the foot */
export const SAY = { w: 2.0, L: 3.72, H: 0.86, u0: 0.03, v0: 0.04, bird: { u0: 1.3, L: 1.7, H: 0.3 } };
export const saybucRelief = (p, k) => {
  // rotate the pen so that we can draw upright: canvas x = u (up), canvas y = v (right)
  const run = (ox, oy, s, fn) => { for (const g of [p.f, p.c]) { g.save(); g.setTransform(0, s * k, -s * k, 0, (SAY.u0 + oy) * k, (SAY.v0 + ox) * k); } fn(); p.f.restore(); p.c.restore(); }; // local x right, y down, origin at (ox, oy above foot)
  const draw = (id, x, y, size, flip) => run(x, y, size / 100, () => { for (const g of [p.f, p.c]) { g.save(); if (flip) { g.scale(-1, 1); } g.translate(-50, -50); } M(id); p.f.restore(); p.c.restore(); }), M = (id) => drawMotif(p, id, 50, 50, 100);
  draw('aurochs', 0.47, 0.43, 0.84);
  run(1.28, 0.43, 0.0084, () => { // crouching man, side-on, facing the bull (left)
    p.limb([[16, -8, 10], [14, 8, 10.5], [16, 22, 10]]); p.limb([[16, 24, 9], [-4, 22, 7.5], [-10, 26, 6.5], [-2, 38, 5.4], [2, 46, 4.6], [-8, 48, 3.6]], 1.4); // thigh, shin, foot
    p.limb([[17, -20, 6], [16, -32, 11.5], [16, -36, 10.5]], 1.2); p.dot(10, -35, 1.8).line([[7, -28], [12, -27]], 1.4); p.limb([[22, -33, 2.6], [23, -29, 2.2]], 0.8);
    p.limb([[14, -10, 5], [0, -4, 4], [-14, -14, 3.6], [-20, -24, 3.4]], 1.3); for (const a of [-1.1, -0.65, -0.2, 0.25, 0.7]) p.limb([[-21, -26, 2.4], [-21 + Math.sin(a) * 10, -26 - Math.cos(a) * 10, 1.4]]); // raised open hand
    p.limb([[13, 0, 4.6], [0, 8, 3.8], [-14, 6, 3.4]], 1.3); p.limb([[-15, 0, 2.2], [-18, 12, 2.4], [-14, 24, 2.4], [-18, 34, 2.6], [-17, 40, 4]], 1); // snake held head down
  });
  draw('leopard', 1.98, 0.42, 0.72);
  run(2.63, 0.44, 0.0086, () => { // seated man seen from the front, hands together, beaded collar
    p.limb([[0, -12, 13], [0, 6, 13.5], [0, 18, 12]]); for (const s of [1, -1]) { p.limb([[s * 8, 20, 8], [s * 24, 22, 7.5], [s * 25, 28, 6.6], [s * 18, 40, 5.4], [s * 15, 47, 4.8]], 1.4); p.limb([[s * 14, -12, 6], [s * 22, 0, 4.8], [s * 14, 12, 4.4], [s * 4, 14, 4.2]], 1.4); p.limb([[s * 13, -36, 3.6], [s * 15, -31, 3.2]]); }
    p.limb([[0, -30, 12.5], [0, -36, 13]], 1.4); p.dot(-5.2, -36, 2.5).dot(5.2, -36, 2.5).line([[0, -34], [0, -28]], 1.8).line([[-4.5, -23.5], [0, -24.5], [4.5, -23.5]], 2); p.line([[-10, -16], [0, -6], [10, -16]], 2.2).line([[-9, -11], [0, -1], [9, -11]], 1.6);
  });
  draw('leopard', 3.28, 0.42, 0.72, true);
  // row of birds for the pedestal of the eastern central pillar
  for (let i = 0; i < 7; i++) { const s = 0.0024; for (const g of [p.f, p.c]) { g.save(); g.setTransform(0, s * k, -s * k, 0, (SAY.bird.u0 + 0.15) * k, (SAY.v0 + 0.14 + i * 0.237) * k); g.translate(-50, -50); } drawMotif(p, 'duck', 50, 50, 100); p.f.restore(); p.c.restore(); }
};
/** portal slab: two foxes facing the opening, bucranium above; lower part of the layer holds the signs of the small marker stones */
export const PORT = { w: 2.4, W: 2.3, H: 1.95, x: 1.2, y: 0.01, mark: { y: 2.3, s: 0.62 } };
export const portRelief = (p, k) => {
  const X = (x) => (PORT.x + x) * k, Y = (y) => (PORT.y + y) * k; drawMotif(p, 'fox', X(-0.74), Y(1.02), 0.66 * k); drawMotif(p, 'fox', X(0.74), Y(1.02), 0.66 * k, { flip: true }); drawMotif(p, 'bucranium', X(0), Y(0.30), 0.42 * k); drawMotif(p, 'crescent', X(-0.62), Y(0.36), 0.28 * k); drawMotif(p, 'ring', X(0.62), Y(0.36), 0.26 * k);
  const P = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * 6.2832, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.abs(c) ** 4 + Math.abs(s) ** 4, -0.25) * 0.44; P.push([X(c * q), Y(1.08 + s * q), 0.05 * k]); } p.limb(P);
  ['hsym', 'crescent', 'ring', 'bucranium'].forEach((id, i) => drawMotif(p, id, (0.33 + i * 0.58) * k, (PORT.mark.y + 0.27) * k, 0.40 * k));
};
