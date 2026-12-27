// Analytic terrain -> non-uniform grid. heightAt() matches the rendered mesh exactly.
// No three.js dependency (host-testable).
import { noise2, fbm2, smoothstep, lerp, clamp } from '../core/rng.js';
import * as L from './layout.js';

// ---------- stream centreline ----------
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
}
/** dense samples {x,z,y(water surface),s(arc length),tx,tz} spring -> lake */
export const STREAM = [];
L.onLayout(() => {
  STREAM.length = 0; const P = L.STREAM_PTS, N = 24;
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < N; k++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], t = k / N;
    STREAM.push({ x: catmull(a[0], b[0], c[0], d[0], t), z: catmull(a[1], b[1], c[1], d[1], t), y: 0, s: 0, tx: 0, tz: 0 });
  }
  const e = P[P.length - 1]; STREAM.push({ x: e[0], z: e[1], y: 0, s: 0, tx: 0, tz: 0 });
});
function hill(x, z, cx, cz, h, rIn, rOut) {
  const d = Math.hypot(x - cx, z - cz) + 7 * noise2(x / 26, z / 26, 5);
  return h * smoothstep(rOut, rIn, d);
}
export function baseHeight(x, z) {
  let h = 4 + L.SITE.tilt[0] * x + L.SITE.tilt[1] * z;
  h += 1.7 * fbm2(x / 95, z / 95, 3, 1) + 0.28 * noise2(x / 17, z / 17, 9) * smoothstep(40, 80, Math.hypot(x, z + 2));
  for (const H of L.HILLS) h += hill(x, z, H[0], H[1], H[2], H[3], H[4]); // the tepe first
  const r = Math.hypot(x, z);
  h += 42 * Math.pow(smoothstep(232, 345, r), 1.4) * (0.75 + 0.5 * fbm2(x / 70, z / 70, 4, 31)); // rim mountains
  return h;
}
L.onLayout(() => { // water surface: monotone descending
  let y = 1e9, s = 0;
  for (let i = 0; i < STREAM.length; i++) {
    const p = STREAM[i], q = STREAM[Math.min(STREAM.length - 1, i + 1)], o = STREAM[Math.max(0, i - 1)];
    y = Math.min(y - 0.004, baseHeight(p.x, p.z) - 1.15); p.y = Math.max(y, L.LAKE.level); y = p.y;
    if (i) s += Math.hypot(p.x - o.x, p.z - o.z); p.s = s;
    const l = Math.hypot(q.x - o.x, q.z - o.z) || 1; p.tx = (q.x - o.x) / l; p.tz = (q.z - o.z) / l;
  }
  const n = STREAM.length, k = 30, y0 = STREAM[n - k].y;  // ease into the lake level
  for (let i = 0; i < k; i++) STREAM[n - k + i].y = lerp(y0, L.LAKE.level, smoothstep(0, 1, i / (k - 1)));
});
/** nearest stream sample: {d, y, i} ; d = distance to centreline */
export function streamInfo(x, z) {
  let best = 1e18, bi = 0;
  for (let i = 0; i < STREAM.length; i += 3) { const p = STREAM[i], q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < best) { best = q; bi = i; } }
  const a = Math.max(0, bi - 3), b = Math.min(STREAM.length - 1, bi + 3); let d = 1e9, y = STREAM[bi].y;
  for (let i = a; i < b; i++) {
    const p = STREAM[i], q = STREAM[i + 1], vx = q.x - p.x, vz = q.z - p.z;
    const t = clamp(((x - p.x) * vx + (z - p.z) * vz) / (vx * vx + vz * vz || 1));
    const e = Math.hypot(p.x + vx * t - x, p.z + vz * t - z); if (e < d) { d = e; y = lerp(p.y, q.y, t); bi = i; }
  }
  return { d, y, i: bi };
}
function sunk(h, x, z, S) { // sunken building with a ramped entrance
  const dx = x - S.x, dz = z - S.z, r = Math.hypot(dx, dz); if (r > (S.rampEnd || S.rOuter) + 6) return h;
  const top = S._y ?? (S._y = baseHeight(S.x, S.z)), floor = top - S.depth;
  h = lerp(top, h, smoothstep(S.rOuter + 1, S.rOuter + 6, r));
  let g = lerp(floor, h, smoothstep(S.rInner + 0.5, S.rOuter - 0.1, r));
  for (const [gap, end] of S.gap2 === undefined ? [[S.gap, S.rampEnd]] : [[S.gap, S.rampEnd], [S.gap2, S.rampEnd2]]) {
    const ux = Math.cos(gap), uz = Math.sin(gap), along = dx * ux + dz * uz, lat = Math.abs(-dx * uz + dz * ux);
    if (along > 0 && end) { const ramp = lerp(floor, h, clamp((along - S.rInner + 0.6) / (end - S.rInner))); g = Math.min(g, lerp(ramp, Math.max(g, ramp), smoothstep(S.gapHalfWidth, S.gapHalfWidth + 0.9, lat))); }
  }
  return g;
}
export function rawHeight(x, z) {
  let h = baseHeight(x, z);
  // stream valley + channel
  const st = streamInfo(x, z);
  if (st.d < 34) {
    h = lerp(h, Math.min(h, st.y + 0.9 + 0.03 * st.d), smoothstep(34, 9, st.d));
    h = Math.max(h, lerp(st.y + 0.35, -1e3, smoothstep(9, 12, st.d))); // banks never sink below water nearby
    h = lerp(h, st.y - 0.75, smoothstep(6.4, 1.6, st.d));
  }
  // lake
  const lr = Math.hypot(x - L.LAKE.x, z - L.LAKE.z) + 5 * noise2(x / 21, z / 21, 77);
  if (lr < 90) {
    h = lerp(h, 0.9, smoothstep(88, 58, lr));
    h = lerp(h, L.LAKE.level - 3.6, smoothstep(L.LAKE.r + 7, 18, lr));
  }
  // keep the channel open where the lake shaping would fill it back in
  if (lr < 95 && st.d < 6.4) h = Math.min(h, lerp(h, st.y - 0.75, smoothstep(6.4, 1.6, st.d)));
  // quarry: stepped limestone cut
  const qd = Math.hypot(x - L.QUARRY.x, z - L.QUARRY.z);
  if (qd < 20) { const q0 = baseHeight(L.QUARRY.x, L.QUARRY.z); h = lerp(h, q0 - 0.9 - 0.9 * smoothstep(9, 7.5, qd), smoothstep(L.QUARRY.r + 2.5, L.QUARRY.r - 0.5, qd)); }
  // houses
  for (const H of L.HOUSES) {
    const d = Math.hypot(x - H.x, z - H.z); if (d > H.r + 4) continue;
    const y0 = H._y ?? (H._y = baseHeight(H.x, H.z)); h = lerp(y0, h, smoothstep(H.r + 1.4, H.r + 4, d)); h = lerp(y0 - 0.3, h, smoothstep(H.r - 0.2, H.r + 0.5, d));
  }
  const hd = Math.hypot(x - L.HEARTH.x, z - L.HEARTH.z); if (hd < 14) h = lerp(L.HEARTH._y ?? (L.HEARTH._y = baseHeight(L.HEARTH.x, L.HEARTH.z)), h, smoothstep(7, 14, hd));
  h = sunk(h, x, z, L.ENCLOSURE); h = sunk(h, x, z, L.KARAHAN); h = sunk(h, x, z, L.SAYBURC);
  return h;
}
// ---------- non-uniform grid ----------
const pos = [0]; { let v = 0; while (v < L.WORLD_HALF - 1e-6) { v += v < 76 ? 1 : v < 180 ? 2 : 4; pos.push(v); } }
/** grid axis (same for x and z), ascending, length GRID_N */
export const AXIS = Float32Array.from([...pos.slice(1).reverse().map((v) => -v), ...pos]);
export const GRID_N = AXIS.length;
const MID = (GRID_N - 1) / 2;
function axisIndex(v) { // analytic cell index
  const a = Math.abs(v); let k = a < 76 ? a : a < 180 ? 76 + (a - 76) / 2 : 76 + 52 + (a - 180) / 4;
  const f = v >= 0 ? MID + k : MID - k; return clamp(f, 0, GRID_N - 1.0001);
}
/** heights[iz*GRID_N+ix] */
export const HEIGHTS = new Float32Array(GRID_N * GRID_N);
L.onLayout(() => { for (let j = 0; j < GRID_N; j++) for (let i = 0; i < GRID_N; i++) HEIGHTS[j * GRID_N + i] = rawHeight(AXIS[i], AXIS[j]); });
/** Terrain height; triangle split matches the mesh: cells split along the (i,j+1)-(i+1,j) diagonal. */
export function heightAt(x, z) {
  const fi = axisIndex(x), fj = axisIndex(z), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j, k = j * GRID_N + i;
  const a = HEIGHTS[k], b = HEIGHTS[k + 1], c = HEIGHTS[k + GRID_N], d = HEIGHTS[k + GRID_N + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** normal as [x,y,z] */
export function normalAt(x, z, e = 0.9) {
  const nx = heightAt(x - e, z) - heightAt(x + e, z), nz = heightAt(x, z - e) - heightAt(x, z + e), ny = 2 * e, l = Math.hypot(nx, ny, nz);
  return [nx / l, ny / l, nz / l];
}
export const slopeAt = (x, z) => 1 - normalAt(x, z)[1];
/** water surface height at xz or null when dry land */
export function waterAt(x, z) {
  const h = heightAt(x, z), st = streamInfo(x, z);
  if (st.d < 6 && h < st.y) return st.y;
  if (Math.hypot(x - L.LAKE.x, z - L.LAKE.z) < 70 && h < L.LAKE.level) return L.LAKE.level;
  return null;
}
const segD = (x, z, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], t = clamp(((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz)); return Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z); };
export function pathDistance(x, z) { let d = 1e9; for (const P of L.PATHS) for (let i = 0; i < P.length - 1; i++) d = Math.min(d, segD(x, z, P[i], P[i + 1])); return d; }
/** ground masks 0..1: village (trodden earth), rock (bare limestone), shore (wet gravel/mud), fertile (lush) */
export function groundMask(x, z) {
  const n = fbm2(x / 14, z / 14, 3, 51), r = Math.hypot(x, z - 6);
  let village = smoothstep(46, 30, r + 9 * n) * 0.85;
  village = Math.max(village, smoothstep(1.9, 0.7, pathDistance(x, z) + 0.8 * n));
  for (const H of L.HOUSES) village = Math.max(village, smoothstep(H.r + 3.5, H.r + 1, Math.hypot(x - H.x, z - H.z) + n));
  const s = slopeAt(x, z); let rock = smoothstep(0.045, 0.16, s + 0.03 * n + L.SITE.rocky * 0.12);
  rock = Math.max(rock, smoothstep(18, 10, Math.hypot(x - L.QUARRY.x, z - L.QUARRY.z) + 3 * n));
  for (const S of [L.ENCLOSURE, L.KARAHAN, L.SAYBURC]) { const d = Math.hypot(x - S.x, z - S.z); if (d < S.rInner + 0.4) { rock = 1; village = 0; } }
  for (const S of [...L.FLINT, ...L.BASALT, ...L.OCHRE]) rock = Math.max(rock, 0.9 * smoothstep(S.r + 4, S.r - 3, Math.hypot(x - S.x, z - S.z) + 5 * n));
  rock = Math.max(rock, smoothstep(0.42 - L.SITE.rocky, 0.62 - L.SITE.rocky, fbm2(x / 33, z / 33, 3, 88)) * 0.75 * (1 - village));
  const st = streamInfo(x, z), ld = Math.hypot(x - L.LAKE.x, z - L.LAKE.z) - L.LAKE.r;
  const shore = Math.max(smoothstep(8.5, 4.2, st.d + 1.5 * n), smoothstep(12, 1, ld + 4 * n));
  const fertile = clamp(Math.max(smoothstep(46, 10, st.d), smoothstep(52, 10, ld)) + 0.25 * n);
  return { village: clamp(village), rock: clamp(rock * (1 - shore)), shore: clamp(shore), fertile };
}
