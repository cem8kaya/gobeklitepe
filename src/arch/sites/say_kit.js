// Building pieces shared by Sayburc and Cakmaktepe: local frame of a sunken building, rock-cut walls, dry-stone rings, ramps, slabs, broken shafts, stamps.
import { wallFace, wallCore, block, ringFrame, lineFrame, yawAxes, limestone, sheet, EARTH, noise2, clamp, lerp, smoothstep } from '../batch.js';
import { bar } from '../pillar.js';
export const TAU = Math.PI * 2, ROCK = [0.50, 0.445, 0.35], MORTAR = EARTH.map((v) => v * 1.15);

/** local frame: P(al, la) = along the entrance axis / sideways (+ = growing angle), W(a, r) = polar with world angle, h = ground height at (al, la) */
export function local(ctx, S) {
  const c = Math.cos(S.gap), s = Math.sin(S.gap), half = S.gapHalfWidth, floor = ctx.heightAt(S.x, S.z), P = (al, la) => [S.x + c * al - s * la, S.z + s * al + c * la];
  return { S, c, s, half, floor, top: floor + S.depth, P, W: (a, r) => [S.x + Math.cos(a) * r, S.z + Math.sin(a) * r], H: ctx.heightAt, h: (al, la) => ctx.heightAt(...P(al, la)), ga: (r, w = half) => Math.asin(Math.min(0.99, w / r)), out: (da = 0) => S.gap + Math.PI + da };
}
/** beds and tool-worn hollows in a face cut through living rock */
export const strata = (y, a, k = 0) => 0.085 * noise2(y * 3.1, a * 0.9 + 3 + k, 12) + 0.05 * noise2(y * 7.7 + 4, a * 2.2 + k, 13) + 0.045 * noise2(a * 9 + k, y * 2.4, 14);

/** floor of smoothed bedrock, a skin just above the terrain. soot: [[x, z, radius, 0..1]] darkens it round the fires */
export function rockFloor(B, L, r, { n = 64, m = 14, c = [0.49, 0.44, 0.355], dress = 0.9, foot = 0.05, rough = 0.006, dark = 0.55, lift = 0.022, seed = 0.6, soot = [], y } = {}) {
  B.set({ dress, seed, earth: 0, ao: 1 }); sheet(B, n, m, (u, v) => { const p = L.W(u * TAU, v * r); return [p[0], L.floor + lift + rough * noise2(p[0] * 1.2, p[1] * 1.2, 2) + (y ? y(p[0], p[1]) : 0), p[1]]; }, { ao: (u, v) => lerp(1, dark, smoothstep(0.82, 1, v)) * 0.95, flip: true, each: (Q, u, v, p) => { let k = 0; for (const f of soot) k = Math.max(k, f[3] * smoothstep(f[2], f[2] * 0.35, Math.hypot(p[0] - f[0], p[2] - f[1]) + 0.12 * noise2(p[0] * 3, p[2] * 3, 9))); const w = 1 + 0.07 * noise2(p[0] * 0.7, p[2] * 0.7, 33); Q.c = [lerp(c[0] * w, 0.11, k), lerp(c[1] * w, 0.10, k), lerp(c[2] * w, 0.092, k)]; Q.foot = foot + 0.10 * smoothstep(0.86, 1, v); } }); B.set({ foot: 0, dress: 0 });
}
/** what throws the shadow of a pit: a plain cylinder behind the cut face */
export function pitCore(K, L, { plan, y1, n = 60, off = 0.30 }) { const g = L.ga(plan(L.S.gap)), a0 = L.S.gap + g, span = TAU - 2 * g; K.set({ c: ROCK, earth: 1, seed: 0.4, dress: 0, foot: 0, ao: 0.7 }); sheet(K, n, 1, (u, v) => { const a = a0 + span * u, p = L.W(a, plan(a) + off); return [p[0], lerp(L.floor - 0.2, y1(a) - 0.06, v), p[1]]; }); K.ao = 1; }
const ROWS = [0, 0.05, 0.12, 0.185, 0.215, 0.245, 0.33, 0.41, 0.455, 0.485, 0.515, 0.60, 0.67, 0.715, 0.745, 0.775, 0.86, 0.94, 1], JOINT = [4, 9, 14];
/** wall of the pit, cut into the bedrock: beds of rock with open joints between them. plan(a) = radius, y0/y1(a) = foot and head */
export function rockWall(B, L, { plan, y0 = () => L.floor - 0.03, y1, n = 128, dress = 0.28, c = ROCK, seed = 0.42, k = 0, dark = 0.52, w = L.half, amp = 1 }) {
  const g = L.ga(plan(L.S.gap), w), a0 = L.S.gap + g, span = TAU - 2 * g, m = ROWS.length - 1, open = (i, a) => (JOINT.includes(i) ? smoothstep(-0.35, 0.35, noise2(a * 1.4 + i, i * 3 + k, 24)) : 0), bed = (i) => (i < 4 ? 0 : i < 9 ? 1 : i < 14 ? 2 : 3); B.set({ dress, seed, earth: 0, ao: 1 });
  sheet(B, n, m, (u, v) => { const i = Math.round(v * m), a = a0 + span * u, lo = y0(a), hi = y1(a), f = ROWS[i] + (i && i < m ? 0.030 * noise2(a * 1.6, bed(i + (JOINT.includes(i) ? 1 : 0)) * 5 + k, 25) : 0), y = lerp(lo, hi, f), e = smoothstep(0, 0.02, Math.min(u, 1 - u)), r = plan(a) + (strata(y, a, k) * amp + 0.055 * noise2(a * 2.1, bed(i) * 7 + k, 26) * smoothstep(1, 0.93, v) + 0.075 * open(i, a)) * e + 0.10 * v - 0.08 * smoothstep(0.12, 0, v), p = L.W(a, r); return [p[0], y, p[1]]; }, { ao: (u, v, p) => lerp(dark, 1, smoothstep(L.floor - 0.1, L.top + 0.2, p[1])) * lerp(0.7, 1, smoothstep(0, 0.12, v)) * (1 - 0.62 * open(Math.round(v * m), a0 + span * u)), flip: true, each: (Q, u, v) => { const i = Math.round(v * m), a = a0 + span * u, t = 1 + 0.10 * noise2(a * 0.9, bed(i) * 9 + k, 27) - 0.35 * open(i, a); Q.c = [c[0] * t, c[1] * t, c[2] * t]; Q.foot = clamp(1 - v * 4) * 0.55; } }); B.foot = 0;
}
/** lip of bare rock running out under the soil; hides the slope of the terrain behind the wall */
export function rockLip(B, L, { plan, y1, r1 = L.S.rOuter + 1.1, n = 128, k = 0, w = L.half, amp = 1, c = ROCK, m = 5 }) {
  const g = L.ga(plan(L.S.gap), w), a0 = L.S.gap + g, span = TAU - 2 * g; B.set({ c, dress: 0.6, seed: 0.42, foot: 0, earth: 0 });
  sheet(B, n, m, (u, v) => { const a = a0 + span * u, e = smoothstep(0, 0.02, Math.min(u, 1 - u)), rI = plan(a) + 0.10 + strata(y1(a), a, k) * amp * e, r = lerp(rI, r1 + 0.35 * noise2(a * 2.3, 4 + k, 18) * v, v), p = L.W(a, r), h = L.H(...p), hi = Math.max(y1(a) + 0.02, h + 0.05) + (0.05 + 0.05 * noise2(a * 5, r * 1.3, 15)) * Math.min(1, v * 5); return [p[0], v === 0 ? y1(a) : lerp(hi, h - 0.14, smoothstep(0.5, 1, v)), p[1]]; }, { ao: (u, v) => lerp(1, 0.78, v), flip: true });
}
/** rock-cut sides of a ramp: two low cheeks that die out where the ramp meets the ground. They grow out of the ends of rockWall(plan); rim(s) = height of the pit's edge beside the entrance */
export function rockCheeks(B, L, { plan, r1 = L.S.rampEnd, n = 30, k = 0, head = 0.12, rim }) {
  const O = L.S.rOuter, g = L.ga(plan(L.S.gap)), rw = (v) => plan(L.S.gap) + 0.10 * v - 0.08 * smoothstep(0.12, 0, v), r0 = plan(L.S.gap) * Math.cos(g);
  for (const s of [1, -1]) {
    const al = (u) => lerp(r0, r1, u), ramp = (u) => L.h(al(u), 0), crest = (u) => lerp(rim(s) + 0.05, Math.max(ramp(u) + 0.02, L.h(al(u), s * (L.half + 1.35))) + (head + 0.05 * noise2(al(u) * 1.7, s * 3 + k, 21)) * smoothstep(1, 0.75, u), smoothstep(O - 0.2, O + 1.0, al(u))), lat = (u, v) => s * lerp(Math.sin(g) * rw(v) - 0.004, L.half + 0.02 + 0.14 * v + 0.07 * noise2(al(u) * 1.9, v * 2.4 + s + k, 16) + 0.03 * noise2(al(u) * 5, v * 6 + s, 17), smoothstep(0, 0.07, u));
    B.set({ c: ROCK, dress: 0.25, seed: 0.42, earth: 0 }); sheet(B, n, 7, (u, v) => { const p = L.P(u ? al(u) : Math.cos(g) * rw(v) - 0.004, lat(u, v)); return [p[0], lerp(ramp(u) - 0.12, crest(u), v), p[1]]; }, { ao: (u, v) => lerp(0.55, 1, v), flip: s < 0, each: (Q, u, v) => { Q.foot = clamp(1 - v * 3) * 0.5; } }); B.set({ foot: 0, dress: 0.6 });
    sheet(B, n, 5, (u, v) => { const w = 1.15 + 0.30 * noise2(al(u) * 0.8, 6 + s + k, 22), l = lat(u, 1) + s * w * v, p = L.P(al(u), l), h = L.H(...p), o = smoothstep(O + 0.1, O + 1.5, al(u)); return [p[0], lerp(Math.max(crest(u), (h + 0.03) * o + crest(u) * (1 - o)), lerp(crest(u) - 0.03, h - 0.12, o), smoothstep(0.25, 1, v)), p[1]]; }, { ao: (u, v) => lerp(1, 0.85, v), flip: s < 0 });
  }
}
/** worn stone steps lying on the slope of a ramp */
export function steps(B, L, { r0, n, d = 0.58, rng, w = L.half * 2 - 0.12, tone = { warm: 0.4, fresh: 0.1 }, h = 0.17, gaps = 0 }) {
  B.set({ dress: 0.55, earth: 0, ao: 1 }); for (let i = 0; i < n; i++) { const r = r0 + i * d, sl = (L.h(r + 0.3, 0) - L.h(r - 0.3, 0)) / 0.6 * 0.55, l = Math.hypot(1, sl), F = [L.c / l, sl / l, L.s / l], Z = [-L.s, 0, L.c], Y = [-L.c * sl / l, 1 / l, -L.s * sl / l], la = (rng() - 0.5) * gaps, p = L.P(r, la), y = L.h(r, la); B.c = limestone(rng, tone); B.seed = rng(); B.foot = 0.45; block(B, [p[0] - Y[0] * (h - 0.04), y - h + 0.03, p[1] - Y[2] * (h - 0.04)], F, Y, Z, d - 0.012, h, w - Math.abs(la) * 2 - gaps * rng(), { rng, irr: 0.035 + gaps * 0.1, bev: 0.035, taper: 0 }); } B.set({ dress: 0, foot: 0 });
}
/** dry-stone ring: inner face, outer face (only what the soil leaves free), mud core and cap stones. y1(a) = height of the head */
export function stoneRing(S, K, L, { rI, rO, y0I, y0O, y1, rng, q, tone = { warm: 0.55 }, seed = 3, w = L.half, ao, ch, sl, caps = 2, outer = true, footI = 0.4 }) {
  const gI = L.ga(rI, w), gO = L.ga(rO, w), pts = q.low ? 6 : 8; ch ??= q.low ? 0.21 : 0.17; sl ??= q.low ? 0.46 : 0.37; const base = { ch, sl, rng, pts, tone };
  { const len = (TAU - 2 * gI) * rI, fr = ringFrame(L.S.x, L.S.z, rI, L.S.gap + gI, 1), top = (s) => y1(L.S.gap + gI + s / rI), y0 = typeof y0I === 'function' ? (s) => y0I(L.S.gap + gI + s / rI) : () => y0I; wallFace(S, fr, y0, top, { ...base, len, ao, jut: 0.04, batter: 0.045, foot: (y, s) => clamp(1 - (y - y0(s)) / 0.4) * footI, seed }); K.set({ c: MORTAR, earth: 1, seed: 0.4, foot: 0, dress: 0, ao: 1 }); wallCore(K, fr, y0, top, { len, seg: 72, ao }); }
  if (outer) { const len = (TAU - 2 * gO) * rO, fr = ringFrame(L.S.x, L.S.z, rO, L.S.gap - gO, -1), top = (s) => y1(L.S.gap - gO - s / rO); wallFace(S, fr, () => y0O, top, { ...base, len, jut: 0.045, batter: 0.06, seed: seed + 2, skip: (s, y) => { const f = fr(s); return y + 0.24 < Math.min(L.H(f[0], f[1]), L.H(f[0] + f[2] * 0.3, f[1] + f[3] * 0.3)); }, foot: (y) => clamp(1 - (y - L.top) / 0.4) * 0.7 }); K.set({ c: MORTAR, earth: 1, seed: 0.4, ao: 1 }); wallCore(K, fr, () => y0O, top, { len, seg: 72 }); }
  if (caps) { const a1 = L.S.gap + TAU - gI - 0.01; for (let a = L.S.gap + gI + 0.01; a < a1;) { const wd = Math.min((0.34 + 0.42 * rng()) / rI, a1 - a), am = a + wd / 2; let r = rI + 0.03; const D = rO - rI, n = caps + (rng() < 0.4 ? 1 : 0); for (let i = 0; i < n; i++) { const d = i === n - 1 ? rO - 0.08 - r : D / n * (0.75 + 0.5 * rng()), p = L.W(am, r + d / 2); S.set({ c: limestone(rng, { ...tone, warm: 0.45, dark: 0.12 }), seed: rng(), foot: 0, dress: 0 }); block(S, [p[0], y1(am) - 0.13 + 0.03 * rng(), p[1]], ...yawAxes(am + (rng() - 0.5) * 0.12), d + 0.01, 0.11 + 0.06 * rng(), wd * (r + d / 2) + 0.02, { rng, pts, irr: 0.14 }); r += d; } a += wd; } }
}
/** axes of a coping stone that lies along a slope: a = direction, m = rise per metre */
function sloped(a, m) { m = clamp(m, -0.28, 0.28); const l = Math.hypot(1, m), c = Math.cos(a), s = Math.sin(a); return [[c / l, m / l, s / l], [-c * m / l, 1 / l, -s * m / l], [-s, 0, c]]; }
/** dry-stone walls on both sides of the ramp, running through the ring wall and out along the slope. y1(al) = height of the head; rO = where the outer faces begin */
export function passage(S, K, L, { r0, rO, r1, th = 0.55, y1, rng, q, tone = { warm: 0.5 }, seed = 11, kerb = true, capFrom = rO }) {
  const pts = q.low ? 6 : 8, base = { ch: q.low ? 0.23 : 0.19, sl: q.low ? 0.5 : 0.4, rng, pts, tone }, core = (fr, a, b, len, seg) => { K.set({ c: MORTAR, earth: 1, seed: 0.4, foot: 0, dress: 0, ao: 1 }); const low = (t) => { let y = b(t); for (const d of [-0.22, -0.11, 0.11, 0.22]) y = Math.min(y, b(clamp(t + d, 0, len))); return y - 0.03; }; wallCore(K, fr, a, low, { len, seg: Math.max(seg, Math.ceil(len / 0.14)), batter: 0.02 }); }; // the head of the wall falls steeply behind the ring: follow it closely, and stay under it
  for (const s of [1, -1]) {
    const line = (la, a, b) => { const p = L.P(a, la), o = L.P(b, la); return lineFrame(p[0], p[1], o[0], o[1]); }, wob = (al) => 0.035 * noise2(al * 1.1, s * 4 + seed, 9), Y = (al) => y1(al, s) + wob(al), la = s * L.half, lo = s * (L.half + th);
    { const fr = s > 0 ? line(la, r1, r0) : line(la, r0, r1), al = (t) => (s > 0 ? r1 - t : r0 + t), y0 = (t) => L.h(al(t), s * (L.half - 0.35)) - 0.08, top = (t) => Y(al(t)); wallFace(S, fr, y0, (t) => top(t) - 0.05, { ...base, len: fr.len, batter: 0.02, seed: seed + s, ao: (y, t) => lerp(0.62, 1, smoothstep(y0(t), top(t), y)) }); core(fr, y0, top, fr.len, 14); }
    { const fr = s > 0 ? line(lo, rO, r1) : line(lo, r1, rO), al = (t) => (s > 0 ? rO + t : r1 - t), y0 = (t) => L.h(al(t), s * (L.half + th + 0.25)) - 0.14, top = (t) => Y(al(t)); wallFace(S, fr, y0, (t) => top(t) - 0.05, { ...base, len: fr.len, batter: 0.03, seed: seed + 6 + s }); core(fr, (t) => y0(t) - 0.2, top, fr.len, 10); }
    { const a = L.P(r1, s > 0 ? lo : la), b = L.P(r1, s > 0 ? la : lo), fr = lineFrame(a[0], a[1], b[0], b[1]), y0 = () => Math.min(L.h(r1 + 0.2, la), L.h(r1 + 0.2, lo)) - 0.12, top = () => Y(r1); wallFace(S, fr, y0, top, { ...base, len: fr.len, batter: 0.02, seed: seed + 12 + s }); core(fr, y0, top, fr.len, 2); }
    for (let r = capFrom; r < r1 - 0.06;) { const w = Math.min(0.34 + 0.4 * rng(), r1 + 0.04 - r), n = rng() < 0.45 ? 1 : 2; for (let i = 0; i < n; i++) { const p = L.P(r + w / 2, s * (L.half + th / 2 + (n > 1 ? (i - 0.5) * th * 0.5 : 0))); S.set({ c: limestone(rng, { ...tone, dark: 0.1 }), seed: rng(), foot: 0, dress: 0 }); block(S, [p[0], Y(r + w / 2) - 0.09, p[1]], ...sloped(L.S.gap + rng() * 0.16 - 0.08, (Y(Math.min(r1, r + w)) - Y(r)) / w), w + 0.03, 0.09 + 0.05 * rng(), n > 1 ? th * 0.54 : th + 0.05, { rng, pts }); } r += w; }
    if (kerb) for (let r = rO - 0.9; r < r1 - 1.2;) { const w = 0.35 + 0.35 * rng(), p = L.P(r + w / 2, s * (L.half - 0.15)); S.set({ c: limestone(rng, tone), seed: rng(), foot: 0.6, dress: 0 }); block(S, [p[0], L.H(...p) - 0.08, p[1]], ...yawAxes(L.S.gap + rng() * 0.16 - 0.08), w, 0.20 + 0.12 * rng(), 0.30, { rng, pts }); r += w; }
  }
  S.set({ foot: 0, dress: 0 });
}
/** colliders of a building: rings [r0, r1, top] and the walls along the ramp */
export function buildingColliders(ctx, L, rings, ramp) {
  for (const [r0, r1, top] of rings) ctx.colliders.push({ type: 'ring', x: L.S.x, z: L.S.z, r0, r1, gap: L.S.gap, gapHalf: L.half + 0.03, top });
  if (ramp) for (const s of [1, -1]) { const p = L.P((ramp.r0 + ramp.r1) / 2, s * (L.half + ramp.th / 2 + 0.03)); ctx.colliders.push({ type: 'box', x: p[0], z: p[1], hx: (ramp.r1 - ramp.r0) / 2, hz: ramp.th / 2, rot: L.S.gap, ...(ramp.top ? { top: ramp.top } : {}) }); }
}
/** dirt at the foot of a stone that was made by bar(): height above y */
export function dirtFoot(B, v0, y, h, k) { for (let i = v0; i < B.nv; i++) B.S[i * 4 + 3] = Math.round(clamp(1 - (B.P[i * 3 + 1] - y) / h) * k * 120) + (B.open ? 128 : 0); }
/** standing slab as it came from the bed: narrow, uneven head, rounded arrises, no T. a = where its broad face looks; lean backwards, tip sideways (rad) */
export function slab(B, o, a, { H, w, t, lean = 0, tip = 0, narrow = 0.14, slope = 0.10, rough = 1 }, { rng, hidden = 0, foot = 0.45, tone, dress = 0.45, n = [7, 11, 4] } = {}) {
  const sd = rng() * 90, sgn = rng() < 0.5 ? -1 : 1, c = Math.cos(a), s = Math.sin(a), cl = Math.cos(lean), sl = Math.sin(lean), ct = Math.cos(tip), st = Math.sin(tip); B.set({ c: limestone(rng, { warm: 0.45, fresh: 0.12, ...tone }), seed: rng(), dress, earth: 0, foot: 0 });
  const map = (X, Y, Z) => { const x = X * ct - Y * st, y1 = X * st + Y * ct, y = y1 * cl + Z * sl, z = Z * cl - y1 * sl; return [o[0] + s * x + c * z, o[1] + y, o[2] - c * x + s * z]; }; // local Z -> direction a, local X -> its right
  const warp = (p) => { const v = clamp(p[1] / H), e = 0.045 * rough; p[0] *= 1 - narrow * v * v; p[0] += e * noise2(p[1] * 1.7 + sd, Math.sign(p[0]) * 3, 3) + e * 0.5 * noise2(p[1] * 4.3, sd + p[0], 5); p[2] += Math.sign(p[2]) * (0.022 * rough * noise2(p[0] * 2.3 + sd, p[1] * 1.6, 4) + 0.012 * rough * noise2(p[0] * 6, p[1] * 5 + sd, 7)); if (v > 0.86) p[1] += (sgn * slope * p[0] / w * 2 + 0.05 * rough * noise2(p[0] * 5 + sd, 2, 6) - 0.10 * rough * (Math.abs(p[0]) / w * 2) ** 3) * smoothstep(0.86, 1, v); };
  const v0 = B.nv; bar(B, [0, H / 2, 0], w / 2, H / 2, t / 2, Math.min(0.055, t * 0.24), n, map, { warp, ao: (y) => lerp(0.60, 1, smoothstep(hidden - 0.1, hidden + 1.1, y)) }); dirtFoot(B, v0, o[1] + hidden, 0.6, foot); B.set({ dress: 0, foot: 0 });
}
/** straight piece of a worked shaft with one or two broken ends. map(X, Y, Z) -> world, Y along the piece from 0 to H; breakLo/breakHi = depth of the ragged ends (m) */
export function brokenShaft(B, map, { H, w, t, breakLo = 0, breakHi = 0, rng, tone, dress = 0.8, n = [8, 12, 5], ao, seed }) {
  const sd = seed ?? rng() * 90, rag = (x, z, k) => 0.55 * noise2(x * 2.6 + sd + k, z * 3.1, 5) + 0.35 * noise2(x * 7.1, z * 6.3 + sd + k, 6) + 0.35 * x / w; B.set({ c: limestone(rng, { warm: 0.45, fresh: 0.36, ...tone }), seed: rng(), dress, earth: 0 });
  const warp = (p) => { const y = p[1]; p[2] += Math.sign(p[2]) * 0.011 * noise2(y * 1.1 - sd, p[0] * 1.6 + 7, 4); p[0] += 0.010 * noise2(y * 1.3 + sd, p[0] * 1.1, 3); if (breakHi) p[1] += breakHi * rag(p[0], p[2], 1) * smoothstep(H * 0.55, H, y); if (breakLo) p[1] += breakLo * rag(p[0], p[2], 8) * smoothstep(H * 0.45, 0, y); };
  bar(B, [0, H / 2, 0], w / 2, H / 2, t / 2, 0.035, n, map, { warp, ao }); B.set({ dress: 0 });
}
/** shallow conical hole seen on a floor skin at height y: true cone normals and a dark core, the skin swells a little round it */
export function coneHole(B, x, y, z, r, rng, { deep = 1.15, c = [0.44, 0.395, 0.31], n = 16 } = {}) {
  const sd = rng() * 50, R = [1.75, 1.22, 1.0, 0.72, 0.42, 0.14], Y = [-0.014, 0.036, 0.034, 0.024, 0.015, 0.011], A = [1, 1, 0.86, 0.46, 0.24, 0.10], S = [0, 0.05, deep * 0.6, deep, deep, deep * 0.6]; B.set({ c, seed: rng(), dress: 0.7, foot: 0, earth: 0, ao: 1 }); let prev = null;
  for (let i = 0; i < R.length; i++) { const row = []; for (let j = 0; j <= n; j++) { const a = j / n * TAU, k = 1 + 0.07 * noise2(Math.cos(a) * 1.6 + sd, Math.sin(a) * 1.6, 3), C = Math.cos(a), D = Math.sin(a), q = R[i] * r * k; row.push(B.v(x + C * q, y + Y[i], z + D * q, -C * S[i], 1, -D * S[i], A[i])); } if (prev) for (let j = 0; j < n; j++) B.quad(prev[j], row[j], row[j + 1], prev[j + 1]); prev = row; }
  const m = B.v(x, y + 0.011, z, 0, 1, 0, 0.08); for (let j = 0; j < n; j++) B.tri(m, prev[j + 1], prev[j]); B.dress = 0;
}
/** copy a finished piece (a Batch built at the origin) into B; place(p, n) turns and moves it in place; tone multiplies its colour */
export function stamp(B, T, place, { tone = 1, seed = 0, foot = null } = {}) {
  const v0 = B.nv, p = [0, 0, 0], n = [0, 0, 0], r = Math.sqrt(tone); for (let i = 0; i < T.nv; i++) { for (let k = 0; k < 3; k++) { p[k] = T.P[i * 3 + k]; n[k] = T.N[i * 3 + k]; } const h = p[1]; place(p, n); const v = B.v(p[0], p[1], p[2], n[0], n[1], n[2]), b = v * 4, a = i * 4; for (let k = 0; k < 3; k++) B.C[b + k] = Math.min(255, T.C[a + k] * r); B.C[b + 3] = T.C[a + 3]; B.S[b] = (T.S[a] + seed * 255) & 255; B.S[b + 1] = T.S[a + 1]; B.S[b + 2] = T.S[a + 2]; B.S[b + 3] = foot ? Math.round(clamp(1 - h / foot[0]) * foot[1] * 120) + (B.open ? 128 : 0) : T.S[a + 3]; }
  for (let i = 0; i < T.ni; i += 3) B.tri(v0 + T.I[i], v0 + T.I[i + 1], v0 + T.I[i + 2]);
}
/** low loose stones lying about; free(x, z) says where they may lie */
export function scatter(B, L, n, at, rng, { s0 = 0.10, s1 = 0.26, tone = { warm: 0.45, dark: 0.08 }, y } = {}) {
  for (let i = 0; i < n; i++) { const p = at(i); if (!p) continue; const s = lerp(s0, s1, rng() ** 1.6); B.set({ c: limestone(rng, tone), seed: rng(), dress: 0, foot: 0.45, earth: 0, ao: 1 }); block(B, [p[0], (y ? y(p[0], p[1]) : L.H(p[0], p[1])) - s * 0.18, p[1]], ...yawAxes(rng() * 6.3), s * (0.9 + 0.5 * rng()), s * (0.45 + 0.35 * rng()), s * (0.7 + 0.4 * rng()), { rng, pts: 6, irr: 0.28 }); } B.foot = 0;
}
