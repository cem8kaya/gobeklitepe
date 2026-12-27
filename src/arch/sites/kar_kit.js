// Karahantepe tool kit: everything here is cut out of the living rock. One outline (room + stairs) is traced as a single line; the worked face,
// the rim and the natural limestone round it hang on that line, so corners stay seamless. All own work on top of ../batch.js.
import { Batch, sheet, block, limestone, yawAxes, EARTH, mulberry32, noise2, clamp, lerp, smoothstep, UP } from '../batch.js';
import { smin } from '../sdf.js';
export const TAU = Math.PI * 2, ROCK = [0.505, 0.448, 0.352], PALE = [0.565, 0.505, 0.405], SOIL = [0.315, 0.235, 0.148], SOOT = [0.075, 0.066, 0.058];
const H = Math.hypot;

/** closed form of a rounded room with one or two straight ways in. s runs along the axis, t to the left of it; < 0 inside */
export const roomField = ({ x, z, ax, az, rs, rt, e = 2.3, half, k = 0.5, both = false }) => (px, pz) => {
  const s = (px - x) * ax + (pz - z) * az, t = -(px - x) * az + (pz - z) * ax, a = ((Math.abs(s) / rs) ** e + (Math.abs(t) / rt) ** e) ** (1 / e), room = (a - 1) * Math.min(rs, rt), way = Math.max(Math.abs(t) - half, both ? -1e9 : -s);
  return smin(room, way, k);
};
/** walks along f = 0 with the open side on the left-hand normal; returns {len, at(s) -> [x, z, nx, nz]} with n pointing into the open */
export function outline(f, x, z, stop, ds = 0.05) {
  const X = [], Z = [], NX = [], NZ = [], e = 0.02; let hx = 0, hz = 0;
  for (let i = 0; i < 4000; i++) {
    let gx, gz; for (let k = 0; k < 3; k++) { gx = f(x + e, z) - f(x - e, z); gz = f(x, z + e) - f(x, z - e); const l = H(gx, gz) || 1; gx /= l; gz /= l; const d = f(x, z) / (l / (2 * e)); x -= gx * d; z -= gz * d; }
    X.push(x); Z.push(z); NX.push(-gx); NZ.push(-gz); if (i > 20 && stop(x, z)) break; hx = -gz; hz = gx; x += hx * ds; z += hz * ds;
  }
  const n = X.length - 1, len = n * ds, at = (s) => { const q = clamp(s / ds, 0, n - 1e-6), i = Math.floor(q), t = q - i, j = i + 1, a = lerp(NX[i], NX[j], t), b = lerp(NZ[i], NZ[j], t), l = H(a, b) || 1, over = s < 0 ? s : s > len ? s - len : 0; return [lerp(X[i], X[j], t) + b * over, lerp(Z[i], Z[j], t) - a * over, a / l, b / l]; };
  /** arc length of the point nearest to (px, pz) */
  const near = (px, pz) => { let b = 1e9, q = 0; for (let i = 0; i <= n; i++) { const d = (X[i] - px) ** 2 + (Z[i] - pz) ** 2; if (d < b) { b = d; q = i; } } return q * ds; };
  return { len, at, near };
}
/** the line d metres further into the rock; rev = the back of it, seen from outside */
export const shifted = (L, d, rev = false) => { const f = rev ? (s) => { const p = L.at(L.len - s); return [p[0] - p[2] * d, p[1] - p[3] * d, -p[2], -p[3]]; } : (s) => { const p = L.at(s); return [p[0] - p[2] * d, p[1] - p[3] * d, p[2], p[3]]; }; f.len = L.len; return f; };
/** sheet over explicit column and row values: rows may crowd at ledges, joints and edges */
export const skin = (B, us, vs, fn, o = {}) => { const nu = us.length - 1, nv = vs.length - 1, U = (u) => us[Math.round(u * nu)], V = (v) => vs[Math.round(v * nv)]; return sheet(B, nu, nv, (u, v) => fn(U(u), V(v)), { ...o, ao: o.ao && ((u, v, p) => o.ao(U(u), V(v), p)), each: o.each && ((b, u, v, p) => o.each(b, U(u), V(v), p)) }); };
export const steps = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)); };
/** evenly spaced columns with extra ones crowding round the given places */
export function columns(len, d, marks = []) { const c = steps(0, len, d).filter((s) => !marks.some((m) => Math.abs(m[0] - s) < d * 0.45)); for (const [s, ...o] of marks) for (const q of o.length ? o : [0]) if (s + q > 0 && s + q < len) c.push(s + q); c.sort((a, b) => a - b); return c.filter((s, i) => !i || s - c[i - 1] > 0.004); }

/** 0..1: the rock slips under the soil near both ends of the line, the further out the sooner */
const ends = (L, s, d, x, z) => smoothstep(0.75, 0.1, Math.min(s, L.len - s) - 0.62 * Math.max(0, d) + 0.35 * noise2(x * 1.1, z * 1.1, 77));
/** more columns where the line turns sharply */
const fine = (L, us) => us.flatMap((s, i) => { if (!i) return [s]; const a = L.at(us[i - 1]), b = L.at(s), n = Math.min(4, Math.floor(Math.acos(clamp(a[2] * b[2] + a[3] * b[3], -1, 1)) / 0.13)); return [...Array.from({ length: n }, (_, k) => lerp(us[i - 1], s, (k + 1) / (n + 1))), s]; });
/**
 * Worked rock face along line L with rim and weathered outcrop.
 * o: {y0 floor, foot(s), rim(s), ground(s), joints [heights], cracks [s], niches [{s, w, y0, y1, d}], col, wide (reach of the outcrop), lip (false: stop at the rim), back (extra depth at the rim), seed, rows}
 */
export function cutRock(B, L, ctx, o) {
  const { y0, foot, rim, joints = [], cracks = [], niches = [], col = 0.17, wide = 2.8, seed = 1, batter = 0.05, lip = true, pit = () => 1 } = o, marks = [...cracks.map((s) => [s, -0.075, -0.022, 0, 0.022, 0.075]), ...niches.flatMap((n) => [[n.s - n.w / 2, -0.05, 0, 0.022], [n.s + n.w / 2, -0.022, 0, 0.05]])], us = fine(L, columns(L.len, col, marks));
  let top = 0; for (let s = 0; s <= L.len; s += 0.25) top = Math.max(top, rim(s) - y0); const R = []; // rows: heights above the floor
  for (let y = 0; y < top + 0.12; y += o.rows || 0.17) if (!joints.some((j) => Math.abs(j - y) < 0.09) && !niches.some((n) => Math.abs(n.y0 - y) < 0.05 || Math.abs(n.y1 - y) < 0.05)) R.push(y);
  for (const j of joints) R.push(j - 0.075, j - 0.018, j + 0.004, j + 0.026, j + 0.085); for (const n of niches) R.push(n.y0 - 0.03, n.y0, n.y0 + 0.02, n.y1 - 0.02, n.y1, n.y1 + 0.03); R.push(0.05); R.sort((a, b) => a - b); const rows = R.filter((y, i) => !i || y - R[i - 1] > 0.006).map((y) => ({ y }));
  if (lip === 'ledge') rows.push({ d: 0.02 }, { d: 0.07 }, { d: 0.30 }); else if (lip) for (const d of [0.02, 0.06, 0.13, 0.26, 0.44, 'a0', 'a1', 'a2', 0.98, 1.3, 'b0', 'b1', 'b2', 2.0, 2.35, 2.62, 1e3]) rows.push({ d });
  const und = (s, y) => 0.085 * noise2(s * 0.42, y * 0.8 + 3, seed + 1) + 0.02 * noise2(s * 1.7, y, seed + 2);
  const crackAt = (s, y) => { let k = 0; for (const c of cracks) { const d = Math.abs(s - c); if (d < 0.075) k = Math.max(k, smoothstep(0.03, 0, d) * smoothstep(-0.1, 0.35, y) * (0.55 + 0.45 * noise2(c * 3, y * 2.1, seed + 3))); } return k; };
  const wander = (s, y) => { for (const c of cracks) if (Math.abs(s - c) < 0.08) return 0.10 * noise2(c * 5, y * 1.5, seed + 4); return 0; };
  const nicheAt = (s, y) => { for (const n of niches) if (s > n.s - n.w / 2 - 0.004 && s < n.s + n.w / 2 + 0.004 && y > n.y0 - 0.004 && y < n.y1 + 0.004) return n; return null; };
  const jointAt = (y) => { let k = 0; for (const j of joints) k = Math.max(k, smoothstep(0.03, 0, Math.abs(y - j - 0.004))); return k; };
  /** how far the face lies behind the line */
  const back = (s, y) => { let b = 0; while (b < joints.length && y > joints[b]) b++; const n = nicheAt(s, y), v = clamp(y / Math.max(top, 0.5)); return batter * v * top * 0.5 + 0.055 * noise2(s * 0.5, y * 0.55, seed + 5) + 0.030 * noise2(s * 0.62 + b * 9.1, b * 3.3, seed + 6) + 0.014 * noise2(s * 2.3, y * 2.6, seed + 7) - 0.085 * smoothstep(0.20, 0, y) + 0.030 * jointAt(y) + 0.075 * crackAt(s, y) + (n ? n.d : 0); };
  const prof = { a: (s) => 0.62 + 0.24 * noise2(s * 0.55, 1, seed + 8), b: (s) => 1.62 + 0.30 * noise2(s * 0.42, 2, seed + 9) }, dist = (s, d) => { if (typeof d === 'number') return Math.min(d, wide); const m = prof[d[0]](s); return Math.min(wide, m + [-0.05, 0.012, 0.055][+d[1]]); };
  const bump = (s, d) => 0.13 + 0.050 * noise2(s * 0.7, d * 0.8, seed + 10) + 0.026 * noise2(s * 1.9, d * 1.8, seed + 14) + 0.012 * noise2(s * 3.1, d * 3, seed + 11) - 0.060 * smoothstep(-0.03, 0.03, d - prof.a(s)) - 0.055 * smoothstep(-0.03, 0.03, d - prof.b(s)) - 0.05 * smoothstep(0.10, 0, d);
  const G = (s) => o.ground(s);
  const P = (s, r) => { const p = L.at(s); if (r.d === undefined) { const f = foot(s) - 0.06, t = rim(s), y = clamp(y0 + r.y + und(s, r.y) * smoothstep(0, 0.4, r.y), f, t), h = y - y0, b = back(s, h), w = wander(s, h); return [p[0] - p[2] * b + p[3] * w, y, p[1] - p[3] * b - p[2] * w]; }
    const b = back(s, rim(s) - y0), d = dist(s, r.d), x = p[0] - p[2] * (b + d), z = p[1] - p[3] * (b + d); if (lip === 'ledge') return [x, rim(s) + (d < 0.05 ? 0.012 : 0.022), z]; const h = ctx.heightAt(x, z), k = Math.max(smoothstep(wide - 0.7, wide, d + 0.32 * noise2(x * 0.7, z * 0.7, seed + 12) * smoothstep(0, wide - 0.5, d)), ends(L, s, d, x, z)); return [x, r.d === 1e3 ? h - 0.16 : lerp(Math.max(rim(s) + (d < 0.05 ? 0 : (bump(s, d) - 0.08) * smoothstep(0, 0.25, d)) - (rim(s) - G(s) - 0.08) * smoothstep(0, 0.5, d), h + 0.03 + 0.4 * bump(s, d)), h - 0.10, k), z]; };
  B.set({ c: o.c || ROCK, seed: o.tone ?? 0.42, dress: 0.5, foot: 0, earth: 0, ao: 1 });
  skin(B, us, rows, P, { flip: true,
    ao: (s, r, p) => { if (lip === 'ledge' && r.d !== undefined) return r.d > 0.1 ? 0.55 : 0.95; if (r.d !== undefined) { const d = dist(s, r.d); return clamp(1 - 0.42 * Math.max(smoothstep(0.05, 0, Math.abs(d - prof.a(s) - 0.03)), smoothstep(0.05, 0, Math.abs(d - prof.b(s) - 0.03)))) * (r.d === 1e3 ? 0.7 : 1); } const h = p[1] - y0, n = nicheAt(s, h); return (n?.ao ?? 1) * pit(p[1]) * lerp(0.58, 1, smoothstep(0, 0.42, p[1] - foot(s))) * (1 - 0.5 * jointAt(h)) * (1 - 0.72 * crackAt(s, h)) * (n ? 0.5 : 1); },
    each: (b, s, r, p) => { b.earth = 0; if (lip === 'ledge' && r.d !== undefined) { b.c = o.c || ROCK; b.dress = 0.4; b.foot = 0; } else if (r.d !== undefined) { const d = dist(s, r.d), k = smoothstep(0.12, 0.42, noise2(p[0] * 0.8, p[2] * 0.8, seed + 13) + 0.34 * smoothstep(0.9, wide, d) - 0.12); b.dress = lerp(0.35, 0.02, smoothstep(0.1, 0.6, d)); b.foot = 0; const e = k * smoothstep(0.30, 1.05, d); b.earth = e; b.c = ROCK.map((v, i) => lerp(v, SOIL[i], e)); } else { b.dress = o.dress ?? 0.55; b.foot = clamp(1 - (p[1] - foot(s)) / 0.5) * 0.55; b.c = o.stain ? o.stain(s, p[1] - y0, p) : (o.c || ROCK); } } });
  B.set({ earth: 0, foot: 0, dress: 0 });
}
/** weathered limestone and thin soil round a wall whose outer foot lies d0 behind the line; dives under the ground at `wide` */
export function apron(B, L, ctx, { ground, d0, wide = 3, seed = 1, col = 0.34, soil = 0.2 }) {
  const ledge = (s) => lerp(d0, wide, 0.42 + 0.16 * noise2(s * 0.4, 1, seed)), rows = [d0 - 0.12, d0, d0 + 0.08, 'a', 'b', 'c', lerp(d0, wide, 0.62), lerp(d0, wide, 0.78), lerp(d0, wide, 0.9), 1e3], D = (s, d) => (typeof d === 'number' ? Math.min(d, wide) : ledge(s) + { a: -0.05, b: 0.015, c: 0.07 }[d]), h = (x, z) => ctx.heightAt(x, z), us = steps(0, L.len, col), G = us.map(ground);
  B.set({ c: ROCK, seed: 0.42, dress: 0.05, foot: 0, earth: 0, ao: 1 });
  skin(B, us.map((s, i) => ({ s, i })), rows, ({ s, i }, r) => { const p = L.at(s), d = D(s, r), x = p[0] - p[2] * d, z = p[1] - p[3] * d, y = h(x, z), g = G.slice(Math.max(0, i - 3), i + 4).reduce((a, b, _, A) => a + b / A.length, 0), b = 0.07 + 0.03 * noise2(x * 0.9, z * 0.9, seed + 1) + 0.012 * noise2(x * 3.7, z * 3.7, seed + 2) - 0.055 * smoothstep(-0.03, 0.03, d - ledge(s)); return [x, r === 1e3 ? y - 0.18 : lerp(Math.max(g + b, y + 0.03), y - 0.08, Math.max(smoothstep(wide - 0.8, wide, d + 0.4 * noise2(x * 0.6, z * 0.6, seed + 3)), ends(L, s, d - d0, x, z))), z]; },
    { flip: true, ao: ({ s }, r) => (r === d0 - 0.12 ? 0.35 : r === d0 ? 0.6 : r === 'c' || r === 'b' ? 0.66 : r === 1e3 ? 0.7 : 1), each: (b, u, r, p) => { const k = smoothstep(0.0, 0.3, noise2(p[0] * 0.75, p[2] * 0.75, seed + 4) + soil); b.earth = k; b.c = ROCK.map((v, i) => lerp(v, SOIL[i], k)); } }); B.set({ earth: 0, dress: 0 });
}
/** rock-cut stair following the ramp of the terrain, worn hollow in the middle. axis (ux, uz) points from the room outwards */
export function stair(B, ctx, { x, z, ux, uz, r0, r1, half, n, seed = 1, c = ROCK, off = 0.056, tilt = 0.5 }) {
  const y = (r) => ctx.heightAt(x + ux * r, z + uz * r), run = (r1 - r0) / n, vs = [], hw = half + 0.12, lat = [-1, -0.9, -0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72, 0.9, 1];
  for (let k = 0; k < n; k++) vs.push([k, 0], [k, 1], [k, 2], [k, 3], [k, 4]); vs.push([n - 1, 5], [n - 1, 6]);
  const edge = (k, l) => r0 + k * run + (k > 0 && k < n ? 0.045 * noise2(l * 2.2, k * 3.7, seed) : 0), tread = (k, r, l) => { const m = r0 + (k + 0.5) * run, sl = (y(m + run / 2) - y(m - run / 2)) / run; return y(m) + sl * tilt * (r - m) + off + 0.008 * noise2(l * 2, k * 5 + r, seed + 1) - 0.022 * (1 - l * l) * smoothstep(0.30, 0, r - edge(k, l)); };
  B.set({ c, seed: 0.61, dress: 0.62, earth: 0, foot: 0.16, ao: 1 });
  skin(B, vs, lat, ([k, q], l) => { const a = edge(k, l), b = edge(k + 1, l), prev = k ? tread(k - 1, a, l) : y(a) - 0.05, r = q === 0 ? a - 0.003 : q === 1 ? a + 0.010 : q === 2 ? a + 0.050 : q === 3 ? lerp(a, b, 0.5) : q === 4 ? b - 0.055 : b, t = tread(k, r, l), yy = q === 0 ? prev : q === 1 ? lerp(prev, t, 0.86) : t, w = l * hw, px = x + ux * r - uz * w, pz = z + uz * r + ux * w; let up = -1; for (const e of [-0.18, 0, 0.18, 0.32]) for (const g of [-0.17, 0, 0.17]) up = Math.max(up, ctx.heightAt(px + ux * e - uz * g, pz + uz * e + ux * g) - y(r + e)); if (q === 6) { const e = r + 0.10 + 0.05 * noise2(l * 3, 7, seed), ex = x + ux * e - uz * w, ez = z + uz * e + ux * w; return [ex, ctx.heightAt(ex, ez) - 0.10, ez]; } const side = smoothstep(0.55, 0.92, Math.abs(l)), low = y(r) + up + 0.02; return [px, lerp(Math.max(yy, low), Math.max(low, y(r) + 0.075) + 0.03 * side, side), pz]; },
    { flip: false, ao: ([, q], l) => (q === 0 ? 0.5 : q === 4 ? 0.82 : 1) * lerp(1, 0.62, smoothstep(0.72, 1, Math.abs(l))) });
  B.set({ dress: 0, foot: 0 });
}
/** plain rounded shaft, carved free of the rock: it grows out of the floor with a soft flare. (x, y, z) = foot */
export function shaft(B, x, y, z, h, r, o = {}) {
  const { seed = 1, n = 26, lean = 0.05, ex = 2.5, squash = 0.9, yaw = 0, c = ROCK, flare = 0.30 } = o, vs = [0, 0.03, 0.08, 0.16, 0.28, 0.45, 0.65, 0.88, 1.12, 1.34, 1.52, 1.66, 1.77, 1.86, 1.93, 1.975, 2].map((v) => v / 2), us = Array.from({ length: n + 1 }, (_, i) => i / n * TAU), la = noise2(seed * 7.1, 1, 4) * 3, dome = r * 0.44;
  B.set({ c, seed: 0.42 + 0.3 * noise2(seed * 3.3, 2, 9), dress: 0.72, earth: 0, foot: 0, ao: 1 });
  const at = (a, v) => { const yy = v < 0.86 ? v / 0.86 * (h - dome) : h - dome + dome * Math.sin((v - 0.86) / 0.14 * Math.PI / 2), t = yy / h, cap = yy > h - dome ? Math.sqrt(Math.max(0, 1 - ((yy - h + dome) / dome) ** 3)) : 1, co = Math.cos(a), si = Math.sin(a), sq = (Math.abs(co) ** ex + Math.abs(si) ** ex) ** (-1 / ex);
    const R = r * (1.09 - 0.20 * t + 0.05 * Math.sin(t * 4.4 + seed * 5) + 0.055 * noise2(co * 1.1 + seed * 9, si * 1.1 + yy * 1.5, 31) + flare * Math.exp(-yy / 0.075)) * cap * sq + 0.005 * noise2(co * 3 + seed, si * 3 + yy * 7, 32) * cap, lx = Math.cos(la) * lean * t * t * h, lz = Math.sin(la) * lean * t * t * h, a2 = a + yaw, k = R * (1 - (1 - squash) * si * si); return [x + Math.cos(a2) * k + lx, y + yy, z + Math.sin(a2) * k + lz]; };
  skin(B, us, vs, at, { flip: false, ao: (a, v, p) => lerp(0.5, 1, smoothstep(0, 0.55, p[1] - y)), each: (b, a, v, p) => { b.foot = clamp(1 - (p[1] - y) / 0.4) * 0.35; } });
  B.set({ dress: 0, foot: 0 });
}
/** closes the end of a swept profile: pts in order, fan round their mean */
export function fan(B, pts, n, flip = false, ao = 0.8) { const m = [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length), c = B.v(m[0], m[1], m[2], ...n, ao), v = pts.map((p) => B.v(p[0], p[1], p[2], ...n, ao)); for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; if (flip) B.tri(c, v[j], v[i]); else B.tri(c, v[i], v[j]); } }

/**
 * Surface nets like ../sdf.js sculpt(), for large figures at fine cells: only blocks near the surface are sampled, and three samples along the normal
 * give a wider contact shade. warp(x,y,z): small extra offset for tool marks.
 */
export function carve(B, f, lo, hi, h, { place, ao, tint, reach = 0.16 } = {}) {
  const N = 6, nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, D = new Float32Array(nx * ny * nz), V = new Int32Array(nx * ny * nz).fill(-1), sx = 1, sy = nx, sz = nx * ny, lim = N * h * 0.87 * 1.35 + h;
  for (let k = 0; k < nz; k += N) for (let j = 0; j < ny; j += N) for (let i = 0; i < nx; i += N) { const I = Math.min(nx, i + N), J = Math.min(ny, j + N), K = Math.min(nz, k + N), d = f(lo[0] + (i + I - 1) / 2 * h, lo[1] + (j + J - 1) / 2 * h, lo[2] + (k + K - 1) / 2 * h), far = Math.abs(d) > lim; for (let c = k; c < K; c++) for (let b = j; b < J; b++) for (let a = i, q = i + b * sy + c * sz; a < I; a++, q++) D[q] = far ? d : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h); }
  const C = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = h * 0.6, p = [0, 0, 0], n = [0, 0, 0];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + j * sy + k * sz; let m = 0; for (let c = 0; c < 8; c++) if (D[q + C[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, w = 0; for (const [a, b] of E) { const da = D[q + C[a]], db = D[q + C[b]]; if ((da < 0) === (db < 0)) continue; const t = da / (da - db); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); w++; }
    x = lo[0] + (i + x / w) * h; y = lo[1] + (j + y / w) * h; z = lo[2] + (k + z / w) * h;
    const f0 = f(x, y, z), g1 = f(x + e, y - e, z - e), g2 = f(x - e, y - e, z + e), g3 = f(x - e, y + e, z - e), g4 = f(x + e, y + e, z + e), gx = g1 - g2 - g3 + g4, gy = g3 + g4 - g1 - g2, gz = g2 + g4 - g1 - g3, l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; n[0] = gx / l; n[1] = gy / l; n[2] = gz / l; const st = clamp(f0 * 0.85, -h * 0.6, h * 0.6);
    p[0] = x - n[0] * st; p[1] = y - n[1] * st; p[2] = z - n[2] * st;
    let A = 0; for (const [r, g] of [[reach * 0.22, 0.42], [reach * 0.55, 0.34], [reach, 0.24]]) A += g * clamp(f(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r) / r); A = 0.28 + 0.72 * A; if (ao) A *= ao(p[0], p[1], p[2]); if (tint) tint(B, p[0], p[1], p[2]);
    if (place) place(p, n); V[q] = B.v(p[0], p[1], p[2], n[0], n[1], n[2], A);
  }
  const emit = (a, b, c, d, inv) => { const A = V[a], b2 = V[b], c2 = V[c], d2 = V[d]; if (A < 0 || b2 < 0 || c2 < 0 || d2 < 0) return; if (inv) B.quad(A, d2, c2, b2); else B.quad(A, b2, c2, d2); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = i + j * sy + k * sz, a = D[q] < 0; if (a !== D[q + sx] < 0) emit(q, q - sy, q - sy - sz, q - sz, !a); if (a !== D[q + sy] < 0) emit(q, q - sz, q - sx - sz, q - sx, !a); if (a !== D[q + sz] < 0) emit(q, q - sx, q - sx - sy, q - sy, !a); }
}
/** row of thin colliders along a line, so that rooms need not be round. skip(s) leaves holes */
export function fence(ctx, L, { step = 0.9, thick = 0.7, inset = 0, top, from = 0, to = L.len, skip }) { for (const a of steps(from, to, step).slice(0, -1)) { const n = Math.round((to - from) / step), w = (to - from) / Math.max(1, n), m = a + w / 2; if (skip && skip(m)) continue; const p = L.at(m); ctx.colliders.push({ type: 'box', x: p[0] - p[2] * (thick / 2 - inset), z: p[1] - p[3] * (thick / 2 - inset), hx: w / 2 + 0.10, hz: thick / 2, rot: Math.atan2(-p[2], p[3]), top: typeof top === 'function' ? top(m) : top }); } }
/** loose stones and chips lying about: put(rng) -> [x, z, size] or null */
export function litter(S, ctx, rng, n, put, { fresh = 0.2, warm = 0.4, foot = 0.35, dark = 0.05 } = {}) { for (let i = 0; i < n; i++) { const p = put(rng); if (!p) continue; const [x, z, s] = p; S.set({ c: limestone(rng, { warm, fresh, dark }), seed: rng(), dress: 0, foot, earth: 0, ao: 1 }); block(S, [x, ctx.heightAt(x, z) - 0.02, z], ...yawAxes(rng() * 6), s, s * (0.3 + 0.35 * rng()), s * (0.55 + 0.4 * rng()), { rng, pts: 6, irr: 0.32, bev: Math.min(0.02, s * 0.14) }); } }
export { Batch, block, limestone, yawAxes, EARTH, mulberry32, noise2, clamp, lerp, smoothstep, UP };
