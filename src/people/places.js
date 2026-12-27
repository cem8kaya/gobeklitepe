// v0.4: where people go. Everything here comes from the layout of the settlement one is in (home, Karahantepe, Sayburc, Cakmaktepe);
// what really stands there (pillars, walls, trees) is asked of the colliders in survey(). Pure functions, no three.js: tests/people_sites.test.mjs.
import * as L from '../world/layout.js';
import { heightAt, waterAt, pathDistance } from '../world/height.js';
import { residentsOf } from '../data/network.js';
const { cos, sin, atan2, hypot, abs, min, max } = Math, TAU = Math.PI * 2;
/** a place where somebody stands and looks at (tx, tz) */
export const facing = (x, z, tx, tz) => ({ x, z, ry: atan2(tx - x, tz - z) });
export const wetDepth = (x, z) => (waterAt(x, z) ?? -9) - heightAt(x, z);
const BUILT = () => [L.ENCLOSURE, L.KARAHAN, L.SAYBURC];
/** metres to the nearest thing that is built, dug or worked on (negative = inside its outline). The ways into the sunken buildings count as well */
export function clearance(x, z, { stations = 1.6, houses = true } = {}) {
  let d = 99; if (houses) for (const h of L.HOUSES) d = min(d, hypot(x - h.x, z - h.z) - h.r * (h.shape === 'rect' ? 1.24 : 1.1));
  for (const b of BUILT()) { const dx = x - b.x, dz = z - b.z; d = min(d, hypot(dx, dz) - b.rOuter); for (const [g, end] of [[b.gap, b.rampEnd], [b.gap2, b.rampEnd2]]) { if (g == null) continue; const a = dx * cos(g) + dz * sin(g), l = abs(-dx * sin(g) + dz * cos(g)); if (a > 0) d = min(d, max(l - b.gapHalfWidth - 0.4, a - end)); } }
  d = min(d, hypot(x - L.QUARRY.x, z - L.QUARRY.z) - L.QUARRY.r); if (stations) for (const k in L.STATIONS) d = min(d, hypot(x - L.STATIONS[k].x, z - L.STATIONS[k].z) - stations); return d;
}
/** the closest point to (x, z) that has `room` metres around it */
export function pushOut(x, z, room = 1, o) { if (clearance(x, z, o) >= room) return [x, z]; for (let r = 0.8; r < 40; r += 0.8) { const n = Math.ceil(r * 4); for (let i = 0; i < n; i++) { const a = i / n * TAU + r, X = x + cos(a) * r, Z = z + sin(a) * r; if (clearance(X, Z, o) >= room) return [X, Z]; } } return [x, z]; }

// ---- filled anew whenever the layout changes
/** round of the hunters over the open ground in the north, towards the nearest gazelle herd */
export const HUNT = [];
/** middle of the ground where children play, SHADE = houses whose north side people like at noon, BENCH = id -> seat on the logs around the hearth, for those who live here */
export const PLAY = { x: 0, z: 0 }, SHADE = [], BENCH = {};
let water = [];
L.onLayout(() => {
  const H = L.HEARTH, home = L.SITE.id === 'home', s = L.FAUNA.gazelle[0].x < 0 ? -1 : 1; water = [];
  HUNT.length = 0; for (const [x, z] of [[-24, -62], [-20, -92], [14, -104], [44, -98], [34, -66]]) HUNT.push(home ? [x, z] : pushOut(x * s, z, 3));
  let best = [H.x + 5, H.z + 15], top = -1e9; if (!home) for (let a = 0; a < TAU; a += TAU / 24) for (const r of [11, 13.5, 16, 19]) { const x = H.x + cos(a) * r, z = H.z + sin(a) * r, q = min(clearance(x, z), 7) - 0.11 * hypot(x - H.x - 5, z - H.z - 15); if (q > top) { top = q; best = [x, z]; } } [PLAY.x, PLAY.z] = best;
  SHADE.length = 0; SHADE.push(...L.HOUSES.filter((h) => h.id !== 'home').sort((a, b) => hypot(a.x - H.x, a.z - H.z) - hypot(b.x - H.x, b.z - H.z)).map((h) => h.id));
  for (const k in BENCH) delete BENCH[k]; if (home) Object.assign(BENCH, { v9: 0, v6: 1, v8: 2, v4: 3, v3: 5, v7: 6, v5: 10 }); else residentsOf(L.SITE.id).filter((d) => d.age !== 'child').sort((a, b) => (b.age === 'elder') - (a.age === 'elder')).forEach((d, i) => { BENCH[d.id] = [0, 1, 3, 5, 6, 8][i]; });
});
/** patch of wild cereals or pulses close to the village where forager n works: [x, z, r] */
export function fieldOf(n) { const z = (n % 2 ? L.ZONES.barley : L.ZONES.einkorn)[1]; return [z.x, z.z - 4, min(13, z.r * 0.5 + 1)]; }
/** dry bank at the end of the water path. depth(x, z) -> water depth or <= 0 on land */
export function streamPlace(depth, k = 0) { const P = L.PATHS[0], e = P[P.length - 1], x = e[0] + [0, -1.7, 1.7, -3.4, 3.4][k % 5]; let z = e[1] - 9; while (z < e[1] + 14 && !(depth(x, z) > 0.02)) z += 0.1; return { x, z: z - 0.38, ry: 0.25 }; }
export const waterPlace = (k) => (water[k % 5] ||= streamPlace(wetDepth, k % 5));
/** a seat in the shade on the north side of a house, beside its door, off the paths. side = angle from due north */
export function shadePlace(id, side = 0) {
  const h = L.HOUSES.find((q) => q.id === id), at = (a) => facing(h.x + cos(a) * (h.r + 1.25), h.z + sin(a) * (h.r + 1.25), h.x + cos(a) * 9, h.z + sin(a) * 9), fine = (p) => { const dx = p.x - h.x, dz = p.z - h.z, al = dx * cos(h.gap) + dz * sin(h.gap), la = abs(-dx * sin(h.gap) + dz * cos(h.gap)); if (al > 0 && la < 1.3) return false; if (pathDistance(p.x, p.z) < 1.0) return false; return L.HOUSES.every((q) => q === h || hypot(p.x - q.x, p.z - q.z) > q.r * 1.15 + 0.7) && clearance(p.x, p.z, { houses: false }) > 0.4; };
  for (let k = 0; k < 13; k++) { const p = at(-Math.PI / 2 + side + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.17 * (side < 0 ? -1 : 1)); if (fine(p)) return p; } return at(-Math.PI / 2 + side);
}
/** companion's mat in the guest house (see arch/houses.js): lying along the axis of the house, beside the fire */
export const guestMat = () => { const h = L.HOUSES[0], a = 0.32, b = -h.r * 0.5, c = cos(h.gap), s = sin(h.gap); return { x: h.x + c * a - s * b, z: h.z + s * a + c * b, ry: -h.gap }; };

// ---------------------------------------------------------------- what stands here
/** first place outside the solid thing at (x, z) on the way to (tx, tz) where a person can stand and be reached. ok(x, z) -> may one stand there */
export function besideStone(x, z, tx, tz, ok, far = 2.6) { const l = hypot(tx - x, tz - z) || 1, dx = (tx - x) / l, dz = (tz - z) / l; for (const t of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) { const c = cos(t), s = sin(t), ux = dx * c - dz * s, uz = dx * s + dz * c; for (let d = 0.45; d < far; d += 0.08) { const X = x + ux * d, Z = z + uz * d; if (ok(X, Z)) return facing(X, Z, x, z); } } return null; }
/** n places on the outer side of the wall of a round building, facing its middle, the ones closest to `from` first; never on the way in */
export function rimPlaces(b, from, ok, n = 6, apart = 0.95) {
  const out = [], a0 = atan2(from.z - b.z, from.x - b.x), R = b.rOuter ?? b.r ?? 2, half = (b.gapHalfWidth || 0) + 0.6, step = 0.3; const way = (x, z) => [b.gap, b.gap2].some((g) => g != null && (x - b.x) * cos(g) + (z - b.z) * sin(g) > 0 && abs(-(x - b.x) * sin(g) + (z - b.z) * cos(g)) < half);
  for (let k = 0; k * step < TAU && out.length < n; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step; for (let r = R + 0.25; r < R + 3; r += 0.15) { const x = b.x + cos(a) * r, z = b.z + sin(a) * r; if (way(x, z)) break; if (ok(x, z) && out.every((p) => hypot(p.x - x, p.z - z) >= apart)) { out.push(facing(x, z, b.x, b.z)); break; } } } return out;
}
/** looks at the finished place: pillars one can work at, stones in the quarry, the spots of the shared rites. ok(x, z) -> somebody can stand there and get there */
export function survey(ctx, ok) {
  const W = { pillars: [], quarry: [], relief: null, view: null, listen: [], stair: null, fill: [], look: [] }, E = L.ENCLOSURE, S = L.SAYBURC, K = L.KARAHAN, spots = [...(ctx.interact?.map?.values() || [])], rite = (id) => spots.find((s) => s.kind === 'siterite' && s.data?.id === id), solid = (c) => c.type !== 'ring' && !c.off, size = (c) => (c.type === 'box' ? max(c.hx, c.hz) : c.r);
  let P = spots.filter((s) => s.kind === 'pillar' && s.enabled !== false && hypot(s.x - E.x, s.z - E.z) < E.rOuter).map((s) => [s.x, s.z]); if (!P.length && L.SITE.id !== 'home') P = ctx.colliders.filter((c) => solid(c) && size(c) < 1.3 && hypot(c.x - E.x, c.z - E.z) < E.rInner).map((c) => [c.x, c.z]);
  for (const [x, z] of P) { const c = hypot(x - E.x, z - E.z) < 0.6 ? [E.x + cos(E.gap) * 4, E.z + sin(E.gap) * 4] : hypot(x - E.x, z - E.z) < 3.2 ? [x + (x - E.x), z + (z - E.z)] : [E.x, E.z], p = besideStone(x, z, c[0], c[1], ok); if (p) W.pillars.push(p); }
  const Q = L.QUARRY; for (const c of ctx.colliders) if (solid(c) && size(c) > 0.35 && hypot(c.x - Q.x, c.z - Q.z) < Q.r) { const p = besideStone(c.x, c.z, Q.x + (L.HEARTH.x - Q.x) * 0.2, Q.z + (L.HEARTH.z - Q.z) * 0.2, ok, size(c) + 2.2); if (p && W.quarry.every((q) => hypot(q.x - p.x, q.z - p.z) > 1.2)) W.quarry.push(p); } W.quarry.sort((a, b) => hypot(a.x - Q.x, a.z - Q.z) - hypot(b.x - Q.x, b.z - Q.z));
  const rl = rite('relief'); if (rl) { const l = hypot(rl.x - S.x, rl.z - S.z), a = l > 0.5 ? atan2(rl.z - S.z, rl.x - S.x) : S.gap + Math.PI, u = [cos(a), sin(a)]; W.view = atan2(u[0], u[1]); let far = 0; for (const side of [1.5, -1.5, 2, -2, 1.1, -1.1]) for (let d = S.rInner; d > max(far + 0.3, l - 1.5); d -= 0.1) { const x = S.x + u[0] * d - u[1] * side, z = S.z + u[1] * d + u[0] * side; if (ok(x, z)) { far = d; W.relief = { x, z, ry: W.view }; break; } } // as close to the bench as one can get, beside the middle
    for (const [b, o] of [[-1.6, 0], [-1.9, 1.2], [-1.9, -1.2], [-2.8, 0.6], [-2.8, -0.6]]) { const x = rl.x + u[0] * b - u[1] * o, z = rl.z + u[1] * b + u[0] * o; if (ok(x, z)) W.listen.push({ x, z, ry: atan2(u[0], u[1]) }); } }
  { const r = K.rampEnd + 0.8, g = K.gap; for (const s of [1, -1]) { const w = s * (K.gapHalfWidth + 1.1), x = K.x + cos(g) * r - sin(g) * w, z = K.z + sin(g) * r + cos(g) * w; if (!W.stair && ok(x, z)) W.stair = facing(x, z, K.x + cos(g) * r, K.z + sin(g) * r); } }
  if (rite('burial')) W.fill = rimPlaces(S, L.HEARTH, ok, 4);
  // guests stand just inside the entrance of the great building and look at what is in its middle
  for (const [d, o] of [[E.rInner - 3.2, 0.8], [E.rInner - 3.9, -0.7], [E.rInner - 2.6, -0.5], [E.rampEnd + 1, 2.4]]) { const x = E.x + cos(E.gap) * d - sin(E.gap) * o, z = E.z + sin(E.gap) * d + cos(E.gap) * o; if (ok(x, z)) W.look.push(facing(x, z, E.x, E.z)); } return W;
}

// ---------------------------------------------------------------- processions
/** a line one can walk along: points [[x, z]...] thinned, with arc lengths. */
export function makeLine(pts) { const P = []; for (const p of pts) { const q = P[P.length - 1]; if (!q || hypot(p[0] - q[0], p[1] - q[1]) > 0.05) P.push([p[0], p[1]]); } for (let it = 0; it < 2; it++) for (let i = 1; i < P.length - 1; i++) { if (p0(P, i) > 1.6) continue; P[i] = [(P[i - 1][0] + 2 * P[i][0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * P[i][1] + P[i + 1][1]) / 4]; } const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, S, length: S[S.length - 1] || 0 }; }
const p0 = (P, i) => max(hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), hypot(P[i][0] - P[i + 1][0], P[i][1] - P[i + 1][1]));
/** position and direction at arc length s (extended backwards in a straight line) */
export function onLine(l, s, o = {}) { const { P, S } = l; if (P.length < 2) { o.x = P[0]?.[0] ?? 0; o.z = P[0]?.[1] ?? 0; o.ry = 0; return o; } let i = 1; while (i < P.length - 1 && S[i] < s) i++; const a = P[i - 1], b = P[i], d = S[i] - S[i - 1] || 1, u = min(1, (s - S[i - 1]) / d); o.x = a[0] + (b[0] - a[0]) * u; o.z = a[1] + (b[1] - a[1]) * u; o.ry = atan2(b[0] - a[0], b[1] - a[1]); return o; }
/** arc length of the point of the line closest to (x, z), looked for between s0 and s1 */
export function alongLine(l, x, z, s0 = 0, s1 = l.length) { let best = s0, bd = 1e9; const Q = {}; for (let s = s0; s <= s1; s += 0.25) { onLine(l, s, Q); const d = hypot(Q.x - x, Q.z - z); if (d < bd) { bd = d; best = s; } } return best; }
export const FILE = { gap: 1.2, speed: 0.95, behind: 1.7 };
/** one step of somebody in the line. m {s, v}, want = arc length to reach, ahead = arc length of the person in front (or Infinity) */
export function fileStep(m, want, ahead, dt) { const goal = min(want, ahead - FILE.gap), d = goal - m.s, top = d > 5 ? 1.9 : FILE.speed, v = d < 0.04 ? 0 : min(top, 0.25 + d * 0.9); m.v += max(-3 * dt, min(1.6 * dt, v - m.v)); m.s += max(0, min(m.v * dt, d)); if (d < 0.04) m.v = 0; return m; }
