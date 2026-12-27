// Procedural trees. Growth scheme after Daniel Greenheck's EZ-Tree (https://github.com/dgreenheck/ez-tree, MIT):
// branches are chains of sections, gnarliness grows as the radius shrinks, children are stratified along the parent,
// and cheaper levels of detail keep every n-th leaf card at a larger scale. Rewritten here for multi-stemmed shrubs,
// folded cards with crown-sphere normals, baked ambient occlusion and wind weights.
import * as THREE from 'three';
import { mulberry32, smoothstep, clamp, lerp } from '../core/rng.js';
import { Geo } from './geo.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
export const BARK = { oak: 0, pistachio: 1, almond: 2, hawthorn: 3, dead: 4, cut: 5, stick: 6 };

// per level: 0 stem, 1 limb, 2 branch, 3 twig
const SPEC = {
  oak: { stems: [1, 1], tilt: 0.1, len: [2.9, 3.3, 1.6, 0.62], rad: [0.36, 0.15, 0.05, 0.016], kids: [0, 8, 5, 3], start: [0, 0.45, 0.3, 0.35], ang: [0, 1.12, 0.85, 0.8], gnarl: [0.13, 0.3, 0.3, 0.2], up: [0.05, 0.1, 0.05, 0.05], sec: [7, 6, 3, 1], seg: [10, 6, 4, 3], leaves: [0, 1, 2, 3], card: 0.86, stiff: 0.5, col: [1, 1, 1] },
  pistachio: { stems: [1, 2], tilt: 0.22, len: [2.1, 2.0, 0.95], rad: [0.19, 0.085, 0.026], kids: [0, 9, 5], start: [0, 0.38, 0.3], ang: [0, 0.98, 0.85], gnarl: [0.16, 0.2, 0.2], up: [0.05, 0.13, 0.08], sec: [6, 5, 2], seg: [8, 5, 3], leaves: [0, 2, 6], card: 0.72, stiff: 0.65, col: [1, 1, 1] },
  almond: { stems: [2, 3], tilt: 0.36, len: [1.75, 1.45, 0.7], rad: [0.1, 0.045, 0.015], kids: [0, 6, 4], start: [0, 0.35, 0.25], ang: [0, 0.72, 0.7], gnarl: [0.14, 0.17, 0.2], up: [0.07, 0.12, 0.1], sec: [6, 4, 2], seg: [6, 4, 3], leaves: [0, 2, 4], card: 0.6, stiff: 0.8, col: [1, 1, 1] },
  hawthorn: { stems: [4, 5], tilt: 0.52, len: [1.25, 0.85, 0.42], rad: [0.05, 0.022, 0.01], kids: [0, 5, 3], start: [0, 0.22, 0.25], ang: [0, 0.85, 0.85], gnarl: [0.18, 0.26, 0.2], up: [0.06, 0.05, 0.05], sec: [5, 3, 1], seg: [5, 3, 3], leaves: [0, 2, 3], card: 0.48, stiff: 0.7, col: [1, 1, 1] },
};
export const SPECIES = Object.keys(SPEC);

function grow(sp, seed) {
  const S = SPEC[sp], rng = mulberry32(seed), R = (a, b) => a + (b - a) * rng(), out = { branches: [], leaves: [] }, L = S.len.length;
  const branch = (lv, p, dir, len, r0) => {
    const n = S.sec[lv] * (lv === 0 ? 1 : 1), pts = [p.clone()], rad = [r0], d = dir.clone(), q = p.clone(), r1 = r0 * (lv === L - 1 ? 0.35 : lv === 0 ? 0.62 : 0.4);
    for (let i = 1; i <= n; i++) { const g = S.gnarl[lv]; d.x += R(-g, g); d.y += R(-g, g) * 0.7 + S.up[lv]; d.z += R(-g, g); d.normalize(); q.addScaledVector(d, len / n); if (q.y < 0.35) { q.y = 0.35; d.y = Math.abs(d.y); } pts.push(q.clone()); rad.push(lerp(r0, r1, i / n)); }
    out.branches.push({ lv, pts, rad, id: rng() });
    const at = (t) => { const f = Math.min(n - 1e-4, t * n), i = Math.floor(f); return { p: V().lerpVectors(pts[i], pts[i + 1], f - i), t: V().subVectors(pts[i + 1], pts[i]).normalize(), r: lerp(rad[i], rad[i + 1], f - i) }; };
    const side = (T, az, ang) => { const a = V(Math.abs(T.y) > 0.92 ? 1 : 0, Math.abs(T.y) > 0.92 ? 0 : 1, 0); a.addScaledVector(T, -a.dot(T)).normalize(); const b = V().crossVectors(T, a); return V().addScaledVector(T, Math.cos(ang)).addScaledVector(a, Math.sin(ang) * Math.cos(az)).addScaledVector(b, Math.sin(ang) * Math.sin(az)).normalize(); };
    if (lv < L - 1) { const k = S.kids[lv + 1], off = R(0, TAU); for (let i = 0; i < k; i++) { const t = S.start[lv + 1] + (1 - S.start[lv + 1]) * (i + R(0.15, 0.85)) / k, a = at(t), c = side(a.t, off + i * 2.4 + R(-0.35, 0.35), S.ang[lv + 1] * R(0.75, 1.2) * (1.15 - 0.45 * t)); branch(lv + 1, a.p, c, S.len[lv + 1] * R(0.72, 1.2) * (lv === 0 ? 1.12 - 0.35 * t : 1.05 - 0.4 * t), Math.min(a.r * 0.8, S.rad[lv + 1] * R(0.8, 1.2))); } }
    const m = S.leaves[lv]; for (let i = 0; i < m; i++) { const t = m === 1 ? 1 : 0.3 + 0.7 * (i + 1) / m, a = at(t), dd = i === m - 1 ? a.t.clone() : side(a.t, R(0, TAU), R(0.5, 1.0)); dd.y += 0.1; out.leaves.push({ p: a.p, d: dd.normalize(), s: R(0.8, 1.22), id: rng(), roll: R(0, TAU) }); }
  };
  const ns = S.stems[0] + Math.floor(rng() * (S.stems[1] - S.stems[0] + 1)), az0 = R(0, TAU);
  for (let i = 0; i < ns; i++) { const az = az0 + i / ns * TAU + R(-0.4, 0.4), k = ns > 1 ? S.tilt * R(0.75, 1.25) : S.tilt; branch(0, V(ns > 1 ? Math.cos(az) * S.rad[0] * 0.9 : 0, -0.18, ns > 1 ? Math.sin(az) * S.rad[0] * 0.9 : 0), V(Math.cos(az) * k, 1, Math.sin(az) * k).normalize(), (S.len[0] + 0.18) * (i ? R(0.8, 1.05) : 1), S.rad[0] * (i ? R(0.7, 0.95) : 1)); }
  // crown ellipsoid for normals and occlusion
  const lo = V(1e9, 1e9, 1e9), hi = V(-1e9, -1e9, -1e9); for (const l of out.leaves) { lo.min(l.p); hi.max(l.p); } out.c = V().addVectors(lo, hi).multiplyScalar(0.5); out.r = V().subVectors(hi, lo).multiplyScalar(0.5).addScalar(S.card * 0.45); out.h = hi.y + S.card * 0.6; out.lo = lo.y;
  return out;
}

/** -> { bark:[geo x3], leaf:[geo x3], fruit: geo|null, h, r } levels of detail: near, middle, far */
export function buildTree(sp, seed) {
  const S = SPEC[sp], K = grow(sp, seed), type = BARK[sp], rng = mulberry32(seed ^ 0x55aa), bark = [], leaf = [];
  const flexY = (y) => Math.pow(clamp(y / K.h), 1.7) * S.stiff, ao = (p) => lerp(0.62, 1, smoothstep(K.lo * 0.8, K.lo * 0.3, p.y));
  for (let L = 0; L < 3; L++) { const g = new Geo();
    for (const b of K.branches) { if (L === 1 && (b.lv > 2 || (b.lv === 2 && sp !== 'oak'))) continue; if (L === 2 && (b.lv > 1 || (b.lv === 1 && b.id < 0.35))) continue;
      const st = L === 0 ? 1 : b.lv === 0 ? 2 : L === 2 ? 99 : 3, pts = [], rad = []; b.pts.forEach((p, i) => { if (i % st === 0 || i === b.pts.length - 1) { pts.push(p); rad.push(b.rad[i]); } });
      const seg = L === 0 ? S.seg[b.lv] : L === 1 ? Math.max(3, Math.round(S.seg[b.lv] * 0.6)) : 3, big = b.lv === 0; if (big) rad.forEach((r, i) => { rad[i] = r * (1 + 0.55 * Math.exp(-Math.max(0, pts[i].y) * 3.6)); });
      g.tube(pts, rad, seg, { type, rnd: big ? 2 + b.id : b.id, rMin: S.rad[b.lv] * 0.8, flex: (p, t) => flexY(p.y) + (b.lv ? 0.05 * b.lv * t : 0), ao, lobe: big && L < 2 ? (a, p) => 1 + (0.13 * Math.sin(a * 3 + b.id * 9) + 0.07 * Math.sin(a * 5 + b.id * 20)) * (0.35 + 0.65 * Math.exp(-Math.max(0, p.y) * 2.2)) : null }); }
    bark.push(g); }
  const N = V(), out = V();
  const normal = (p, n) => { out.set((p.x - K.c.x) / K.r.x, (p.y - K.c.y + K.r.y * 0.25) / K.r.y, (p.z - K.c.z) / K.r.z).normalize(); const s = n.dot(out) < 0 ? -1 : 1; return N.copy(out).addScaledVector(n, 0.42 * s).normalize(); };
  const occl = (p) => { const q = Math.hypot((p.x - K.c.x) / K.r.x, (p.y - K.c.y) / K.r.y, (p.z - K.c.z) / K.r.z); return lerp(0.46, 1, smoothstep(0.3, 1.0, q)) * lerp(0.78, 1, smoothstep(K.c.y - K.r.y, K.c.y + K.r.y * 0.3, p.y)); };
  const side = V(), up = V();
  for (const [L, every, k] of [[0, 1, 1], [1, 2.6, 1.5], [2, 7, 2.3]]) { const g = new Geo(); let c = 0;
    K.leaves.forEach((l, i) => { if (Math.floor((i + 1) / every) === Math.floor(i / every)) return; c++; const s = S.card * l.s * k; up.set(Math.cos(l.roll), 0.35, Math.sin(l.roll)); side.crossVectors(l.d, up).normalize(); const f = flexY(l.p.y);
      g.card(V().copy(l.p).addScaledVector(l.d, -0.12 * s), l.d, { w: s, l: s, side: side.clone(), cell: sp, rnd: l.id, fold: L === 0 ? 0.36 : 0, droop: 0.08, flex: (p, t) => f + 0.06 + t * 0.12, ao: occl, normal }); });
    leaf.push(g); }
  // fruit: hanging cards on the lower, outer shell of the crown where they can be seen and reached
  const fg = new Geo(), cell = { almond: 'almFruit', pistachio: 'pistFruit', hawthorn: 'hawFruit' }[sp];
  if (cell) { const want = sp === 'hawthorn' ? 46 : 44, c = K.leaves.map((l) => ({ l, q: Math.hypot((l.p.x - K.c.x) / K.r.x, (l.p.z - K.c.z) / K.r.z) + 0.35 * (1 - (l.p.y - K.lo) / (K.h - K.lo)) + l.id * 0.3 })).sort((a, b) => b.q - a.q).slice(0, want);
    for (const { l } of c) { const a = rng() * TAU, s = (sp === 'hawthorn' ? 0.36 : 0.42) * (0.85 + rng() * 0.3), f = flexY(l.p.y); up.copy(l.d).setY(0).normalize(); for (const y of [0, Math.PI / 2]) fg.card(V(l.p.x + up.x * 0.16, l.p.y + 0.06 - s, l.p.z + up.z * 0.16), V(0, 1, 0), { w: s, l: s, side: V(Math.cos(a + y), 0, Math.sin(a + y)), cell, rnd: l.id, flex: (p, t) => f + 0.1 * (1 - t), ao: () => 1, normal }); }
    // windfall below the crown: seen from afar as a speckled patch, from close by as single nuts and berries
    const F = { almond: [[0.62, 0.47, 0.28], 0.021, 0.034, 26], pistachio: [[0.60, 0.20, 0.13], 0.016, 0.018, 30], hawthorn: [[0.66, 0.07, 0.035], 0.017, 0.018, 30] }[sp], R = Math.max(K.r.x, K.r.z);
    for (let i = 0; i < F[3]; i++) { const a = rng() * TAU, r = 0.35 + Math.sqrt(rng()) * Math.min(2.1, R * 0.95), k = 0.75 + rng() * 0.4; fg.nut(Math.cos(a) * r, 0.02, Math.sin(a) * r, rng() * TAU, F[1], F[2], F[0].map((v) => v * k), rng()); } }
  return { bark, leaf, fruit: cell ? fg : null, h: K.h, r: Math.max(K.r.x, K.r.z), trunk: S.rad[0] };
}

/** thorny cushion bush: only cards, three levels of detail */
export function buildThorn(seed) {
  const rng = mulberry32(seed), cards = []; for (let i = 0; i < 34; i++) { const a = i * 2.4 + rng() * 0.6, e = 0.15 + 1.25 * Math.pow(rng(), 0.8); cards.push([a, e, 0.5 + rng() * 0.32, rng(), rng() * 0.16]); }
  return [1, 2.4, 6].map((every, L) => { const g = new Geo(); cards.forEach(([a, e, l, id, r], i) => { if (Math.floor((i + 1) / every) === Math.floor(i / every)) return; const d = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), k = [1, 1.3, 1.75][L]; g.card(V(Math.cos(a) * r, -0.05, Math.sin(a) * r), d, { w: l * k, l: l * (L ? 1.12 : 1), side: V(-Math.sin(a), 0, Math.cos(a)).applyAxisAngle(d, id * 2 - 1), cell: 'thorn', rnd: id, fold: L ? 0 : 0.3, flex: (p, t) => t * 0.05, ao: (p) => lerp(0.4, 1, smoothstep(0.05, 0.5, Math.hypot(p.x, p.y, p.z))), normal: (p) => V(p.x, p.y + 0.35, p.z).normalize() }); }); return g; });
}
