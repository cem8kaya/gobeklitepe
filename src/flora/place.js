// Deterministic plant placement and the baked flora mask. Pure JS, no three.js, no DOM (host-testable).
import * as L from '../world/layout.js';
import { heightAt, slopeAt, waterAt, streamInfo, groundMask, pathDistance, STREAM } from '../world/height.js';
import { mulberry32, fbm2, noise2, smoothstep, clamp } from '../core/rng.js';

export const MASK_N = 1024;
const TAU = Math.PI * 2;
const lakeDist = (x, z) => Math.hypot(x - L.LAKE.x, z - L.LAKE.z) - L.LAKE.r;

/** distance to the nearest building, work place or quarry edge (negative = inside) */
export function builtDistance(x, z) {
  let d = Math.hypot(x - L.HEARTH.x, z - L.HEARTH.z) - 6;
  for (const H of L.HOUSES) d = Math.min(d, Math.hypot(x - H.x, z - H.z) - H.r);
  for (const P of L.PLOTS) d = Math.min(d, Math.hypot(x - P.x, z - P.z) - 4.2);
  if (L.SITE.id === 'home') d = Math.min(d, Math.hypot(x - L.TRIAL_PLOT.x, z - L.TRIAL_PLOT.z) - L.TRIAL_PLOT.r - 0.3);
  { const k = L.kiteInfo(x, z); d = Math.min(d, k.pen ? 0 : k.d - 0.4); }
  for (const S of [L.ENCLOSURE, L.KARAHAN, L.SAYBURC]) {
    const dx = x - S.x, dz = z - S.z; d = Math.min(d, Math.hypot(dx, dz) - S.rOuter);
    const ux = Math.cos(S.gap), uz = Math.sin(S.gap), al = clamp(dx * ux + dz * uz, 0, S.rampEnd);
    d = Math.min(d, Math.hypot(dx - ux * al, dz - uz * al) - S.gapHalfWidth);
  }
  for (const k in L.STATIONS) d = Math.min(d, Math.hypot(x - L.STATIONS[k].x, z - L.STATIONS[k].z) - 1.6);
  return Math.min(d, Math.hypot(x - L.QUARRY.x, z - L.QUARRY.z) - L.QUARRY.r);
}
const mineDistance = (x, z) => { let d = 1e9; for (const S of [...L.FLINT, ...L.BASALT, ...L.OCHRE]) d = Math.min(d, Math.hypot(x - S.x, z - S.z) - S.r); return d; };
/** wild cereal cover 0..1: ragged natural drifts, never a field edge */
export function cerealDensity(kind, x, z) {
  let k = 0;
  for (const Z of L.ZONES[kind]) {
    const d = Math.hypot(x - Z.x, z - Z.z) / Z.r; if (d > 1.15) continue;
    k = Math.max(k, smoothstep(1.05, 0.35, d + 0.34 * fbm2(x / 15, z / 15, 3, kind === 'einkorn' ? 301 : 331)));
  }
  if (k <= 0) return 0;
  const p = 0.5 + 0.5 * fbm2(x / 9, z / 9, 3, kind === 'einkorn' ? 311 : 341);
  return clamp(k * smoothstep(0.26, 0.56, p));
}

export function placeAll(seed) {
  const trees = [], nodes = [], reeds = [];
  const cell = new Map(), KEY = (x, z) => Math.floor(x / 8) * 1000 + Math.floor(z / 8);
  const addPt = (x, z, r) => { const k = KEY(x, z); let a = cell.get(k); if (!a) cell.set(k, a = []); a.push([x, z, r]); };
  const free = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = cell.get(KEY(x + i * 8, z + j * 8)); if (a) for (const p of a) if (Math.hypot(p[0] - x, p[1] - z) < Math.max(r, p[2])) return false; } return true; };

  // ---------------- trees and shrubs ----------------
  const treeOk = (x, z) => !L.kiteInfo(x, z).inside && Math.hypot(x, z + 2) > 60 && builtDistance(x, z) > 8 && pathDistance(x, z) > 8 && streamInfo(x, z).d > 8.5 && lakeDist(x, z) > 9 && mineDistance(x, z) > 1.5 && slopeAt(x, z) < 0.2;
  const addTree = (sp, x, z, rng, o = {}) => { const t = { sp, x, z, y: heightAt(x, z), rot: rng() * TAU, s: 0.82 + rng() * 0.36, v: Math.floor(rng() * 3), seed: rng(), ...o }; trees.push(t); return t; };
  { // a few old trees with character around the edge of the settlement: search outward from the wished-for spot for legal ground
    const rng = mulberry32(seed + 1);
    for (const [sp, x0, z0, s, v] of [['oak', 47, 33, 1.12, 0], ['pistachio', -46, 42, 1.12, 1], ['almond', -52, 8, 1.15, 0], ['hawthorn', 42, -38, 1.15, 1]]) {
      let done = false;
      for (let r = 0; r < 26 && !done; r += 1) for (let a = 0; a < 24 && !done; a++) {
        const x = x0 + Math.cos(a / 24 * TAU) * r, z = z0 + Math.sin(a / 24 * TAU) * r;
        if (builtDistance(x, z) > 8 && pathDistance(x, z) > 8 && slopeAt(x, z) < 0.12 && Math.hypot(x, z) > 40 && free(x, z, 9)) { addTree(sp, x, z, rng, { s, v, edge: true }); addPt(x, z, 9); done = true; }
      }
    }
  }
  const scatter = (sp, k, zones, gap, tries, share) => {
    const rng = mulberry32(seed + k);
    zones.forEach((Z, zi) => {
      const want = share[zi]; let n = 0;
      for (let i = 0; i < tries && n < want; i++) {
        const a = rng() * TAU, r = Z.r * Math.pow(rng(), 0.58), x = Z.x + Math.cos(a) * r, z = Z.z + Math.sin(a) * r, u = rng();
        if (u > 0.35 + 0.65 * smoothstep(-0.35, 0.25, fbm2(x / 24, z / 24, 2, k + 7))) continue; // groves and clearings
        if (!treeOk(x, z) || !free(x, z, gap * (0.8 + rng() * 0.6))) continue;
        addTree(sp, x, z, rng); addPt(x, z, gap * 0.8); n++;
      }
    });
  };
  scatter('oak', 11, L.ZONES.oak, 6.6, 2500, [74, 36]);
  scatter('pistachio', 12, L.ZONES.pistachio, 6.2, 2000, [40, 30, 9]);
  scatter('almond', 13, L.ZONES.almond, 5.0, 2000, [46, 22, 9]);
  scatter('hawthorn', 14, L.ZONES.hawthorn, 3.6, 2000, [22, 18, 18]);
  { // lone trees of the open steppe and a thin open woodland on the slopes beyond the play area
    const rng = mulberry32(seed + 15); let n = 0;
    for (let i = 0; i < 900 && n < 46; i++) {
      const a = rng() * TAU, r = 80 + rng() * 150, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!treeOk(x, z) || !free(x, z, 16)) continue; const u = rng(); addTree(u < 0.34 ? 'pistachio' : u < 0.62 ? 'almond' : u < 0.85 ? 'hawthorn' : 'oak', x, z, rng); addPt(x, z, 8); n++;
    }
    n = 0; for (let i = 0; i < 1500 && n < 90; i++) {
      const a = rng() * TAU, r = 238 + rng() * 62, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) > 312 || Math.abs(z) > 312 || slopeAt(x, z) > 0.3 || fbm2(x / 40, z / 40, 2, 99) < -0.1 || !free(x, z, 7) || waterAt(x, z) != null) continue;
      addTree(rng() < 0.65 ? 'oak' : 'pistachio', x, z, rng, { far: true }); addPt(x, z, 7); n++;
    }
  }
  { // thorn cushions on thin stony soil
    const rng = mulberry32(seed + 16); let n = 0;
    for (let i = 0; i < 6000 && n < 190; i++) {
      const a = rng() * TAU, r = 44 + 205 * Math.sqrt(rng()), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (builtDistance(x, z) < 3 || pathDistance(x, z) < 2.4 || streamInfo(x, z).d < 9 || lakeDist(x, z) < 8 || slopeAt(x, z) > 0.3 || !free(x, z, 2)) continue;
      const m = groundMask(x, z); if (m.village > 0.3 || rng() > 0.12 + 0.88 * m.rock) continue;
      addTree('thorn', x, z, rng, { s: 0.75 + rng() * 0.6 }); addPt(x, z, 1.2); n++;
    }
  }

  // ---------------- harvest nodes ----------------
  const near = (x, z) => Math.hypot(x - L.HEARTH.x, z - L.HEARTH.z);
  const groundOk = (x, z, built = 2.2, path = 1.7) => builtDistance(x, z) > built && pathDistance(x, z) > path && waterAt(x, z) == null && slopeAt(x, z) < 0.16 && Math.hypot(x, z) < 246 && mineDistance(x, z) > 0;
  const count = {};
  const addNode = (plant, item, x, z, rng, o = {}) => { const i = count[plant] = (count[plant] || 0) + 1; const n = { id: `flora:${plant}:${i - 1}`, plant, item, x, z, y: heightAt(x, z), rot: rng() * TAU, s: 0.9 + rng() * 0.25, v: Math.floor(rng() * 3), seed: rng(), r: 1.7, d: near(x, z), ...o }; nodes.push(n); return n; };
  const inZone = (plant, k, zones, share, gap, accept) => {
    const rng = mulberry32(seed + k); zones.forEach((Z, zi) => { let n = 0;
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 3000 && n < share[zi]; i++) { const a = rng() * TAU, r = Z.r * (pass ? 1 : 0.88) * Math.sqrt(rng()), x = Z.x + Math.cos(a) * r, z = Z.z + Math.sin(a) * r; if (!groundOk(x, z) || !free(x, z, gap * (pass ? 0.7 : 1)) || !accept(x, z, pass)) continue; addNode(plant, plant, x, z, rng); addPt(x, z, gap * 0.7); n++; } });
  };
  inZone('einkorn', 21, L.ZONES.einkorn, [40, 20], 3.4, (x, z, p) => cerealDensity('einkorn', x, z) > (p ? 0.25 : 0.6) && groundMask(x, z).rock < 0.5);
  inZone('barley', 22, L.ZONES.barley, [31, 14], 3.4, (x, z, p) => cerealDensity('barley', x, z) > (p ? 0.25 : 0.6) && groundMask(x, z).rock < 0.5);
  inZone('lentil', 23, L.ZONES.lentil, [16, 14], 3.0, (x, z) => groundMask(x, z).shore < 0.3 && groundMask(x, z).village < 0.3);
  // fruit hangs on real trees: the closest ones first, spread out, so a picked grove empties visibly
  for (const [plant, sp, n] of [['almond', 'almond', 25], ['pistachio', 'pistachio', 25], ['hawthorn', 'hawthorn', 20]]) {
    const rng = mulberry32(seed + 24 + n), T = trees.filter((t) => t.sp === sp && !t.far).sort((a, b) => near(a.x, a.z) - near(b.x, b.z));
    const step = Math.max(1, Math.min(2, T.length / n)); for (let i = 0; i < n && Math.floor(i * step) < T.length; i++) { const t = T[Math.floor(i * step)]; t.node = addNode(plant, plant, t.x, t.z, rng, { tree: t, r: sp === 'hawthorn' ? 2.3 : 2.6 }); }
  }
  { // under trees: acorns, fallen branches
    const rng = mulberry32(seed + 31), under = (t, r0, r1) => { for (let k = 0; k < 20; k++) { const a = rng() * TAU, r = (r0 + rng() * (r1 - r0)) * t.s, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; if (groundOk(x, z) && free2(x, z, 1.5)) { pts2.push([x, z]); return [x, z]; } } return null; };
    const pts2 = [], free2 = (x, z, r) => pts2.every((p) => Math.hypot(p[0] - x, p[1] - z) > r);
    const by = (sp) => trees.filter((t) => t.sp === sp && !t.far).sort((a, b) => near(a.x, a.z) - near(b.x, b.z));
    const oaks = by('oak'), all = trees.filter((t) => t.sp !== 'thorn' && !t.far).sort((a, b) => near(a.x, a.z) - near(b.x, b.z));
    for (let i = 0, k = 0; k < 12 && i < oaks.length; i += i < 2 ? 1 : 5) { const p = under(oaks[i], 1.3, 3.2); if (p) { addNode('acorn', 'acorn', p[0], p[1], rng); k++; } }
    const inner = (plant, n, r0, r1) => { let c = 0; for (let i = 0; i < 4000 && c < n; i++) { const a = rng() * TAU, r = r0 + rng() * (r1 - r0), x = L.HEARTH.x + Math.cos(a) * r, z = L.HEARTH.z + Math.sin(a) * r; if (!groundOk(x, z, 2.4, 1.6) || !free2(x, z, 6) || !free(x, z, 1.4)) continue; pts2.push([x, z]); addNode(plant, plant, x, z, rng); c++; } };
    inner('wood', 14, 20, 58); inner('stick', 11, 20, 58);
    for (let i = 0; count.wood < 52 && i < all.length * 3; i++) { const t = all[(i * 7) % all.length], p = under(t, 1.1, 3.6); if (p) addNode('wood', 'wood', p[0], p[1], rng); }
    for (let i = 0; count.wood < 60 && i < 400; i++) { const p = STREAM[Math.floor(rng() * STREAM.length)], s = rng() < 0.5 ? -1 : 1, d = 6 + rng() * 3, x = p.x - p.tz * d * s, z = p.z + p.tx * d * s; if (groundOk(x, z) && free2(x, z, 8)) { pts2.push([x, z]); addNode('wood', 'wood', x, z, rng); } }
    for (let i = 0; count.stick < 40 && i < all.length * 3; i++) { const t = all[(i * 11 + 3) % all.length], p = under(t, 1.0, 3.0); if (p) addNode('stick', 'stick', p[0], p[1], rng); }
    // edible herbs: anywhere with soil, more on moist ground
    const spread = (plant, n, r0, r1, gap, accept) => { let c = 0; for (let i = 0; i < 9000 && c < n; i++) { const a = rng() * TAU, r = Math.sqrt(r0 * r0 + rng() * (r1 * r1 - r0 * r0)), x = L.HEARTH.x + Math.cos(a) * r, z = L.HEARTH.z + Math.sin(a) * r; if (!groundOk(x, z) || !free2(x, z, gap) || !free(x, z, 1.2) || !accept(x, z)) continue; pts2.push([x, z]); addNode(plant, plant, x, z, rng); c++; } };
    const soil = (x, z) => { const m = groundMask(x, z); return m.rock < 0.45 && m.shore < 0.5 && m.village < 0.6; };
    spread('herbs', 16, 19, 58, 6, soil); spread('herbs', 44, 62, 226, 9, (x, z) => soil(x, z) && rng() < 0.3 + 0.7 * groundMask(x, z).fertile);
    spread('fiber', 12, 21, 58, 7, (x, z) => groundMask(x, z).village < 0.7);
    // tall fibre plants: moist banks and the reed belt
    for (let i = 0; count.fiber < 34 && i < 3000; i++) { const p = STREAM[Math.floor(rng() * STREAM.length)], s = rng() < 0.5 ? -1 : 1, d = 5.6 + rng() * 5, x = p.x - p.tz * d * s, z = p.z + p.tx * d * s; if (groundOk(x, z) && free2(x, z, 9)) { pts2.push([x, z]); addNode('fiber', 'fiber', x, z, rng); } }
    for (let i = 0; count.fiber < 50 && i < 4000; i++) { const a = rng() * TAU, r = L.LAKE.r - 3 + rng() * 16, x = L.LAKE.x + Math.cos(a) * r, z = L.LAKE.z + Math.sin(a) * r, h = heightAt(x, z); if (h > 0.12 && h < 1.6 && groundOk(x, z) && free2(x, z, 7)) { pts2.push([x, z]); addNode('fiber', 'fiber', x, z, rng); } }
  }
  // rank 0..1 per plant: a node is enabled when rank < abundance. Near and far nodes alternate so scarce seasons still offer something close by.
  for (const plant in count) {
    const a = nodes.filter((n) => n.plant === plant).sort((p, q) => p.d - q.d), h = Math.min(a.length, Math.max(a.filter((n) => n.d < 62).length, Math.ceil(a.length * 0.25))), A = a.slice(0, h), B = a.slice(h), rng = mulberry32(seed + 77 + a.length);
    for (let i = B.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [B[i], B[j]] = [B[j], B[i]]; }
    let i = 0, ia = 0, ib = 0; while (ia < A.length || ib < B.length) { const n = (ib >= B.length || (ia < A.length && ia <= ib)) ? A[ia++] : B[ib++]; n.rank = (i++ + 0.5) / a.length; }
  }
  // ---------------- reeds ----------------
  { const rng = mulberry32(seed + 41);
    for (let i = 0; i < 9000 && reeds.length < 300; i++) {
      const a = rng() * TAU, r = L.LAKE.r - 12 + rng() * 24, x = L.LAKE.x + Math.cos(a) * r, z = L.LAKE.z + Math.sin(a) * r, h = heightAt(x, z);
      if (h < -0.75 || h > 0.4 || rng() > smoothstep(-0.28, 0.2, noise2(x / 11, z / 11, 71)) || reeds.some((q) => Math.hypot(q.x - x, q.z - z) < 0.95)) continue; // beds with gaps, so the water stays reachable
      reeds.push({ x, z, y: h, rot: rng() * TAU, s: 0.72 + rng() * 0.45, v: Math.floor(rng() * 2), seed: rng() });
    }
    for (let i = 0, n = 0; i < 1500 && n < 46; i++) { const k = Math.floor((0.35 + 0.62 * rng()) * STREAM.length), p = STREAM[k], s = rng() < 0.5 ? -1 : 1, d = 3.2 + rng() * 1.6, x = p.x - p.tz * d * s, z = p.z + p.tx * d * s; if (pathDistance(x, z) < 6 || noise2(x / 15, z / 15, 72) < 0.05 || reeds.some((q) => Math.hypot(q.x - x, q.z - z) < 1.1)) continue; reeds.push({ x, z, y: heightAt(x, z), rot: rng() * TAU, s: 0.5 + rng() * 0.3, v: Math.floor(rng() * 2), seed: rng() }); n++; }
  }
  return { trees, nodes, reeds };
}

/** RGBA8 mask over the whole world: R grass height factor, G wild einkorn cover, B wild barley cover, A tree canopy (shade, litter) */
export function bakeFloraMask({ trees, nodes }) {
  const N = MASK_N, S = 2 * L.WORLD_HALF, m = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) m[i * 4] = 255;
  const splat = (x, z, r, fn) => { const px = (v) => (v / S + 0.5) * N - 0.5, i0 = Math.max(0, Math.floor(px(x - r))), i1 = Math.min(N - 1, Math.ceil(px(x + r))), j0 = Math.max(0, Math.floor(px(z - r))), j1 = Math.min(N - 1, Math.ceil(px(z + r))); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const wx = ((i + 0.5) / N - 0.5) * S, wz = ((j + 0.5) / N - 0.5) * S; fn((j * N + i) * 4, Math.hypot(wx - x, wz - z) / r, wx, wz); } };
  for (const [ch, kind] of [[1, 'einkorn'], [2, 'barley']]) for (const Z of L.ZONES[kind]) splat(Z.x, Z.z, Z.r * 1.15, (k, d, x, z) => {
    let c = cerealDensity(kind, x, z); if (c <= 0) return; const g = groundMask(x, z); c *= (1 - 0.75 * g.rock) * (1 - smoothstep(0.1, 0.5, g.village)) * (1 - smoothstep(0.25, 0.6, g.shore)); m[k + ch] = Math.max(m[k + ch], c * 255);
  });
  // every stand worth harvesting stands alone: the wild carpet stays thin right around it
  for (const n of nodes) if (n.plant === 'einkorn' || n.plant === 'barley') splat(n.x, n.z, 2.2, (k, d) => { const w = 0.12 + 0.88 * smoothstep(0.52, 1, d); m[k + 1] *= w; m[k + 2] *= w; });
  const CR = { oak: 4.4, pistachio: 3.1, almond: 2.1, hawthorn: 1.6, thorn: 0.6 };
  for (const t of trees) splat(t.x, t.z, CR[t.sp] * t.s, (k, d) => { m[k + 3] = Math.max(m[k + 3], 255 * smoothstep(1, 0.45, d) * (t.sp === 'thorn' ? 0.5 : 1)); });
  const LOW = { herbs: [1.0, 0.45], lentil: [1.1, 0.4], wood: [1.25, 0.3], stick: [1.5, 0.3], acorn: [1.3, 0.22], fiber: [0.9, 0.6], einkorn: [1.2, 0.5], barley: [1.2, 0.5] };
  for (const n of nodes) { const w = LOW[n.plant]; if (w) splat(n.x, n.z, w[0] + 0.7, (k, d) => { m[k] = Math.min(m[k], 255 * (w[1] + (1 - w[1]) * smoothstep(0.55, 1, d))); }); }
  return m;
}

/** crown radius (m at scale 1) per species; thorn cushions give no shade */
export const CROWN = { oak: 4.4, pistachio: 3.1, almond: 2.2, hawthorn: 1.5 };
/** how much shade a crown throws: full leaf, thin, or bare branches */
export const LEAF_SHADE = { spring: { oak: 1, pistachio: 0.9, almond: 0.75, hawthorn: 0.9 }, summer: { oak: 1, pistachio: 1, almond: 0.85, hawthorn: 0.95 }, autumn: { oak: 0.85, pistachio: 0.8, almond: 0.55, hawthorn: 0.7 }, winter: { oak: 0.3, pistachio: 0.2, almond: 0.15, hawthorn: 0.2 } };
/** shade lookup over an 8 m grid: shadeAt(x, z, season) -> 0..1. Holds no module-level state. */
export function shadeGrid(trees) {
  const G = new Map(), C = 8;
  for (const t of trees) { const r = (CROWN[t.sp] || 0) * t.s; if (!r) continue; for (let i = Math.floor((t.x - r) / C); i <= Math.floor((t.x + r) / C); i++) for (let j = Math.floor((t.z - r) / C); j <= Math.floor((t.z + r) / C); j++) { const k = i * 1000 + j; let a = G.get(k); if (!a) G.set(k, a = []); a.push(t); } }
  return (x, z, season) => { const a = G.get(Math.floor(x / C) * 1000 + Math.floor(z / C)); if (!a) return 0; let s = 0; const L0 = LEAF_SHADE[season] || LEAF_SHADE.summer; for (const t of a) { const d = Math.hypot(x - t.x, z - t.z) / (CROWN[t.sp] * t.s); if (d < 1) s = Math.max(s, smoothstep(1, 0.7, d) * L0[t.sp]); } return s; };
}

// ---------------- the same noise as src/shaders/common.glsl.js, for things on the CPU that must know where the GPU grows grass and flowers ----------------
const fract = (v) => v - Math.floor(v), hash12 = (x, y) => { let a = fract(x * 0.1031), b = fract(y * 0.1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fract((a + b) * c); };
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hash12(i, j), b = hash12(i + 1, j), c = hash12(i, j + 1), d = hash12(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
/** grass cover of the open ground 0..1 (gtCover() without canopy and season) */
export function grassCover(x, z) { const m = groundMask(x, z), n = vnoise(x * 0.21 + 3.1, z * 0.21 + 3.1) * 0.55 + vnoise(x * 0.83 + 9, z * 0.83 + 9) * 0.45; return (1 - smoothstep(0.10, 0.55, m.village + (n - 0.5) * 0.4)) * (1 - 0.94 * smoothstep(0.30, 0.85, m.rock + (n - 0.5) * 0.45)) * (1 - smoothstep(0.42, 0.80, m.shore + (n - 0.5) * 0.35)) * smoothstep(0.10, 0.48, n); }
/** how thick the spring flowers stand here 0..1 (gtFlower() in materials.js) */
export function flowerCover(x, z) { const a = Math.max(vnoise(x * 0.055 + 31, z * 0.055 + 31), vnoise(x * 0.07 + 77, z * 0.07 + 77), vnoise(x * 0.09 + 13, z * 0.09 + 13)); return smoothstep(0.42, 0.62, a) * smoothstep(0.12, 0.5, vnoise(x * 0.9 + 51, z * 0.9 + 51)) * grassCover(x, z); }
