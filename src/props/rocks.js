// Rock outcrops, scattered boulders and the minable nodes: one BatchedMesh (a single draw call, culled per rock, two LODs). Own work.
import * as THREE from 'three';
import * as L from '../world/layout.js';
import { heightAt, normalAt, groundMask, pathDistance, waterAt } from '../world/height.js';
import { mulberry32, clamp, lerp, smoothstep, noise2 } from '../core/rng.js';
import { Kit, M, COL, hx, mixc, mulc, noise3, propMaterial } from './kit.js';
import { flintNodule } from './items.js';

const soil = hx('#8a7452');
const stained = (c, amt = 0.55) => (x, y) => mixc(c, soil, amt * smoothstep(-0.05, -0.42, y)); // earth-stained foot, y in unit-rock space
function rockGeo(seed, detail, kind) {
  const k = new Kit(seed), b = { seed, detail, lp: seed * 1.7 };
  if (kind === 'lime') k.rock({ ...b, r: [1, 0.72, 0.86], rough: 0.26, freq: 1.3, cuts: 13, cutD: 0.56, mat: M.LIME, col: stained(COL.lime) });
  if (kind === 'chalk') { const d = Math.max(2, Math.round(detail * 0.62)), R = k.rng; let y = -0.34; for (let i = 0; i < 3; i++) { const h = 0.2 + 0.05 * R(), w = 1 - i * 0.09 + 0.05 * R(); y += h * 0.6; k.at({ p: [k.J(0.12), y, k.J(0.1)], r: [k.J(0.04), k.J(0.22), k.J(0.04)] }, () => k.rock({ seed: seed + (i % 2) * 7, detail: d, lp: seed * 1.7 + i, r: [w, h * 1.25, w * 0.82], rough: 0.16, freq: 1.7, cuts: 11, cutD: 0.6, flatBase: 0.8, mat: M.LIME, col: (X, Y) => mixc(mulc(i % 2 ? COL.limePale : COL.lime, 1 - 0.3 * smoothstep(-0.4 * h, -1.0 * h, Y)), soil, i ? 0 : 0.45 * smoothstep(0, -h, Y)) })); y += h * 0.5; } }
  if (kind === 'basalt') k.rock({ ...b, r: [1, 0.78, 0.9], rough: 0.16, freq: 1.2, cuts: 16, cutD: 0.54, mat: M.BASALT, col: (x, y) => mixc(COL.basalt, mulc(soil, 0.6), 0.5 * smoothstep(-0.1, -0.45, y)) });
  if (kind === 'ochre') k.rock({ ...b, r: [1, 0.42, 0.72], rough: 0.42, freq: 1.7, cuts: 3, cutD: 0.7, crease: 40, mat: M.OCHRE, col: (x, y, z) => mixc(mixc(COL.ochre, soil, 0.16), COL.ochreYellow, smoothstep(0.1, 0.5, noise3(x * 1.4, y * 6, z * 1.4, seed)) * 0.45) });
  return k.geometry();
}
function nodeGeo(item, seed, hi) { // y=0 = ground, about 0.6 m wide
  const k = new Kit(seed), R = k.rng, d = hi ? 1 : 0; k.ground = () => -0.02;
  const ring = (n, r0, f) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * 0.7, r = r0 * (0.7 + 0.5 * R()); k.at({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], r: [k.J(0.4), R() * 6.28, k.J(0.4)] }, () => f(i)); } };
  if (item === 'flint') { // white-rinded nodules broken open to the glassy core, sitting in chalk rubble
    k.at({ p: [0, 0.10, 0], r: [0.2, R() * 6, 0] }, () => flintBig(k, 0.17, seed + 1, hi)); k.at({ p: [0.24, 0.07, 0.08], r: [0, R() * 6, 0.3] }, () => flintBig(k, 0.115, seed + 2, hi)); k.at({ p: [-0.18, 0.06, 0.17], r: [0.4, R() * 6, 0] }, () => flintBig(k, 0.1, seed + 3, hi));
    ring(hi ? 9 : 4, 0.34, () => k.rock({ r: [0.07, 0.035, 0.055], detail: d, cuts: 5, mat: M.LIME, col: COL.limePale })); ring(hi ? 6 : 0, 0.26, () => k.at({ p: [0, 0.01, 0] }, () => k.knapped(0.07, () => 0.022, 0.006, { rows: 3, cols: 2, wmax: 0.022, seed: (R() * 999) | 0 }))); }
  if (item === 'basalt') { k.at({ p: [0, 0.12, 0], r: [0.2, R() * 6, 0.1] }, () => k.rock({ r: [0.23, 0.16, 0.19], detail: hi ? 6 : 2, cuts: 9, cutD: 0.56, mat: M.BASALT, col: COL.basalt })); k.at({ p: [0.27, 0.08, 0.1], r: [0, R() * 6, 0.3] }, () => k.rock({ r: [0.14, 0.105, 0.12], detail: hi ? 5 : 2, cuts: 8, cutD: 0.56, mat: M.BASALT, col: mulc(COL.basalt, 1.15) })); k.at({ p: [-0.2, 0.06, 0.2], r: [0, R() * 6, 0] }, () => k.rock({ r: [0.12, 0.08, 0.1], detail: hi ? 4 : 2, cuts: 8, cutD: 0.56, mat: M.BASALT, col: mulc(COL.basalt, 0.9) })); ring(hi ? 7 : 0, 0.33, () => k.rock({ r: [0.045, 0.026, 0.036], detail: 0, cuts: 3, mat: M.BASALT, col: COL.basaltPale })); }
  if (item === 'limestone') { for (const [x, y, z, s] of [[0, 0.12, 0, 0.24], [0.3, 0.085, 0.09, 0.17], [-0.06, 0.29, 0.01, 0.16], [-0.24, 0.07, 0.17, 0.14]]) k.at({ p: [x, y, z], r: [k.J(0.12), R() * 6, k.J(0.15)] }, () => k.rock({ r: [s, s * 0.52, s * 0.74], detail: hi ? 5 : 2, cuts: 14, cutD: 0.48, rough: 0.12, mat: M.LIME, col: mulc(COL.limePale, 1.08) })); ring(hi ? 9 : 0, 0.38, () => k.rock({ r: [0.05, 0.024, 0.04], detail: 0, cuts: 3, mat: M.LIME, col: COL.limePale })); }
  if (item === 'ochre') { k.grid(14, 2, (u, v, q) => { const a = u * 6.283, r = (1 - v) * (0.42 + 0.07 * Math.sin(a * 3 + seed)); q[0] = Math.cos(a) * r; q[2] = Math.sin(a) * r; q[1] = 0.012 + 0.035 * v; q[3] = q[0]; q[4] = q[1]; q[5] = q[2]; }, { mat: M.OCHRE, col: COL.ochreDark, wrap: true }); for (const [x, y, z, s] of [[0, 0.09, 0, 0.17], [0.2, 0.06, 0.1, 0.115], [-0.17, 0.055, 0.12, 0.1], [0.05, 0.05, -0.2, 0.09]]) k.at({ p: [x, y, z], r: [k.J(0.4), R() * 6, k.J(0.4)] }, () => k.rock({ r: [s, s * 0.66, s * 0.84], detail: hi ? 4 : 2, cuts: 6, cutD: 0.6, rough: 0.3, mat: M.OCHRE, col: mixc(COL.ochre, hx('#a8472a'), R() * 0.8) })); }
  return k.geometry();
}
function flintBig(k, s, seed, hi) { const R = mulberry32(seed), a = R() * 6.28, n = [Math.cos(a) * 0.7, 0.6, Math.sin(a) * 0.5], ln = Math.hypot(...n); k.rock({ r: [s, s * 0.74, s * 0.82], seed, detail: hi ? 6 : 2, rough: 0.34, cuts: 0, crease: 24, mat: M.FLINT, col: (x, y, z) => { const d = (x * n[0] + y * n[1] + z * n[2]) / ln / s; return d > 0.3 + 0.12 * noise3(x / s * 3, y / s * 3, z / s * 3, 4) ? mixc(COL.flint, COL.flintPale, 0.3 * R()) : mulc(COL.cortex, 0.8 + 0.3 * R()); } }); }
function spentGeo(item) { const k = new Kit(5); k.ground = () => -0.02; const [mat, col] = { flint: [M.LIME, COL.limePale], basalt: [M.BASALT, COL.basaltPale], limestone: [M.LIME, COL.limePale], ochre: [M.OCHRE, COL.ochreDark] }[item]; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.33 * Math.sqrt(i / 12), s = 0.02 + 0.03 * k.rng(); k.at({ p: [Math.cos(a) * r, 0.006, Math.sin(a) * r], r: [k.J(0.5), a, 0] }, () => k.rock({ r: [s * 1.4, s * 0.6, s], detail: 0, cuts: 3, mat, col })); } if (item === 'flint') for (let i = 0; i < 6; i++) k.at({ p: [k.J(0.25), 0.006, k.J(0.25)], r: [1.4, k.rng() * 6, 0] }, () => k.knapped(0.05, () => 0.014, 0.004, { rows: 2, cols: 2, wmax: 0.014, seed: i })); return k.geometry(); }

/** spots that must stay walkable */
export function clearOf(x, z, r = 0.3, { hearth = 7.3 } = {}) {
  if (pathDistance(x, z) < 1.5 + r) return false; if (Math.hypot(x - L.HEARTH.x, z - L.HEARTH.z) < hearth + r) return false;
  for (const H of L.HOUSES) { const dx = x - H.x, dz = z - H.z, d = Math.hypot(dx, dz), al = dx * Math.cos(H.gap) + dz * Math.sin(H.gap), la = Math.abs(-dx * Math.sin(H.gap) + dz * Math.cos(H.gap)); if (d < H.r + 0.7 + r) return false; if (al > 0 && la < 0.95 + r && d < H.r + 3.6) return false; }
  for (const S of [L.ENCLOSURE, L.KARAHAN, L.SAYBURC]) { const dx = x - S.x, dz = z - S.z, d = Math.hypot(dx, dz), al = dx * Math.cos(S.gap) + dz * Math.sin(S.gap), la = Math.abs(-dx * Math.sin(S.gap) + dz * Math.cos(S.gap)); if (d < S.rOuter + 1 + r) return false; if (al > 0 && la < S.gapHalfWidth + 1 + r && d < S.rampEnd + 3) return false; }
  if (L.SITE.id === 'home' && Math.hypot(x - L.TRIAL_PLOT.x, z - L.TRIAL_PLOT.z) < L.TRIAL_PLOT.r + 0.8 + r) return false;
  return true;
}

export function createRocks(ctx) {
  const R = mulberry32(ctx.seed + 610), low = ctx.quality === 'low', hiD = low ? 5 : 7, loD = 3, kinds = { lime: 4, chalk: 3, basalt: 3, ochre: 2 }, G = {}, items = ['flint', 'basalt', 'limestone', 'ochre'], geos = [];
  const reg = (g) => { geos.push(g); return geos.length - 1; }; for (const k in kinds) G[k] = Array.from({ length: kinds[k] }, (_, i) => [reg(rockGeo(900 + i * 13 + k.length * 101, hiD, k)), reg(rockGeo(900 + i * 13 + k.length * 101, loD, k))]);
  for (const k of items) { G['n_' + k] = [0, 1].map((i) => [reg(nodeGeo(k, 40 + i * 9 + k.length, true)), reg(nodeGeo(k, 40 + i * 9 + k.length, false))]); G['s_' + k] = reg(spentGeo(k)); }
  const rocks = [], nodes = []; const add = (kind, v, x, z, s, o = {}) => { const e = { kind, g: G[kind][v % G[kind].length], x, z, s: Array.isArray(s) ? s : [s, s, s], y: heightAt(x, z) + (o.dy ?? 0), ry: o.ry ?? R() * 6.283, tilt: o.tilt ?? 0, tint: o.tint ?? 0.88 + R() * 0.24, node: null }; e.R = Math.max(e.s[0], e.s[2]); rocks.push(e); return e; };
  const solid = (e, k = 0.8) => { if (e.R > 0.45) ctx.colliders.push({ type: 'circle', x: e.x, z: e.z, r: e.R * k }); };
  const hits = (x, z, r) => rocks.some((e) => Math.hypot(e.x - x, e.z - z) < e.R * 0.95 + r);
  // ---- outcrops: a broken ledge of big blocks, smaller ones tumbled in front
  const outcrop = (S, kind, si) => { const a0 = R() * 6.28, big = S.r > 10 ? 9 : 6, ux = Math.cos(a0), uz = Math.sin(a0); for (let i = 0; i < big; i++) { const t = (i / (big - 1) - 0.5) * 1.5, off = 0.22 * Math.sin(i * 1.7), s = (S.r > 10 ? 1.9 : 1.45) * (0.65 + 0.6 * R()) * (1 - 0.35 * Math.abs(t)); const x = S.x + (ux * t - uz * off) * S.r, z = S.z + (uz * t + ux * off) * S.r; if (waterAt(x, z) != null) continue; const e = add(kind, i, x, z, kind === 'ochre' ? [s * 1.7, s * 1.5, s * 1.25] : [s, s * (0.75 + 0.4 * R()), s * 0.95], { dy: s * (kind === 'ochre' ? 0.05 : 0.12), ry: kind === 'ochre' ? -a0 + k3(R) : undefined, tilt: 0.12 }); solid(e, 0.82); }
    for (let i = 0; i < big * 1.6; i++) { const a = R() * 6.28, d = S.r * (0.25 + 0.75 * Math.sqrt(R())), x = S.x + Math.cos(a) * d, z = S.z + Math.sin(a) * d, s = 0.22 + 0.55 * R() * R(); if (hits(x, z, s * 0.6) || waterAt(x, z) != null) continue; solid(add(kind === 'chalk' && i % 3 ? 'lime' : kind, i + si, x, z, s, { dy: s * 0.1, tilt: 0.3 })); } };
  const k3 = (R) => (R() - 0.5) * 0.7; L.FLINT.forEach((S, i) => outcrop(S, 'chalk', i)); L.BASALT.forEach((S, i) => outcrop(S, 'basalt', i)); L.OCHRE.forEach((S, i) => outcrop(S, 'ochre', i));
  // ---- steppe boulders on bare rock
  { const want = low ? 60 : 120; let n = 0; for (let t = 0; t < 9000 && n < want; t++) { const a = R() * 6.283, d = 48 + (L.PLAY_RADIUS + 22 - 48) * Math.sqrt(R()), x = Math.cos(a) * d, z = Math.sin(a) * d, m = groundMask(x, z); if (m.rock < 0.3 + 0.3 * R() || m.shore > 0.1 || m.village > 0.3) continue; if (waterAt(x, z) != null || !clearOf(x, z, 1.2) || hits(x, z, 0.5) || Math.hypot(x - L.QUARRY.x, z - L.QUARRY.z) < L.QUARRY.r + 3) continue;
      const s = 0.28 + 1.35 * R() ** 2.4; solid(add('lime', n, x, z, [s, s * (0.7 + 0.5 * R()), s], { dy: s * 0.08, tilt: 0.25 })); n++; for (let j = 0; j < 2 && R() < 0.55 && n < want; j++) { const b = R() * 6.28, q = s * 1.1 + 0.35, xx = x + Math.cos(b) * q, zz = z + Math.sin(b) * q; if (!hits(xx, zz, 0.05)) { add('lime', n + 1, xx, zz, 0.14 + 0.2 * R(), { dy: 0.02, tilt: 0.4 }); n++; } } } }
  // ---- minable nodes
  const node = (item, x, z, s = 1) => { const id = 'm' + nodes.length, e = add('n_' + item, nodes.length, x, z, s, { tint: 1 }); e.node = { id, item, x, z, used: false, spot: null, rock: e }; e.R = 0.42; nodes.push(e.node); return e; };
  const around = (S, item, n, rMin = 0) => { for (let i = 0, t = 0; i < n && t < 900; t++) { const a = R() * 6.283, d = S.r * lerp(rMin, 1, Math.sqrt(R())), x = S.x + Math.cos(a) * d, z = S.z + Math.sin(a) * d; if (waterAt(x, z) != null || hits(x, z, 0.62) || nodes.some((q) => Math.hypot(q.x - x, q.z - z) < 1.7) || pathDistance(x, z) < 1.2) continue; if (S !== L.QUARRY && !hits(x, z, 2.6) && t < 600) continue; node(item, x, z, 0.95 + 0.3 * R()); i++; } };
  around(L.FLINT[0], 'flint', 12); around(L.FLINT[1], 'flint', 8); around(L.BASALT[0], 'basalt', 7); around(L.BASALT[1], 'basalt', 5); around(L.OCHRE[0], 'ochre', 8); around({ ...L.QUARRY, r: L.QUARRY.r + 4 }, 'limestone', 7, 0.62);
  const ringed = (item, n, r0, r1, s, lone) => { for (let i = 0, t = 0; i < n && t < 4000; t++) { const a = (i + R()) / n * 6.283, d = lerp(r0, r1, R()), x = L.HEARTH.x + Math.cos(a) * d, z = L.HEARTH.z + Math.sin(a) * d; if (!clearOf(x, z, 0.8) || hits(x, z, 0.9) || waterAt(x, z) != null || groundMask(x, z).shore > 0.25 || Object.values(L.STATIONS).some((q) => Math.hypot(q.x - x, q.z - z) < 5) || Math.hypot(x - L.QUARRY.x, z - L.QUARRY.z) < L.QUARRY.r + 2) continue; node(item, x, z, s); i++; } };
  ringed('flint', 5, 22, 56, 0.72); ringed('basalt', 4, 24, 56, 0.78); ringed('limestone', 4, 26, 48, 0.95); ringed('limestone', 5, 62, 130, 1.1);
  for (const n of nodes) n.spot = ctx.interact?.add({ id: 'mine-' + n.id, kind: 'mine', x: n.x, z: n.z, y: heightAt(n.x, n.z), r: 1.7, data: { item: n.item, node: n.id } });
  // ---- batch
  let V = 0, I = 0; for (const g of geos) { V += g.attributes.position.count; I += g.index.count; } const mesh = new THREE.BatchedMesh(rocks.length, V, I, propMaterial('rock')); mesh.name = 'rocks'; mesh.sortObjects = false; mesh.castShadow = mesh.receiveShadow = true; const gid = geos.map((g) => mesh.addGeometry(g)); for (const g of geos) g.dispose();
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), nv = new THREE.Vector3(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  for (const e of rocks) { const nn = normalAt(e.x, e.z); nv.set(...nn); q0.setFromUnitVectors(up, nv); if (!e.node) q0.slerp(q1.identity(), 0.4); q0.multiply(q1.setFromAxisAngle(up, e.ry)); if (e.tilt) q0.multiply(q1.setFromAxisAngle(nv.set(Math.cos(e.ry * 3), 0, Math.sin(e.ry * 3)), e.tilt * (R() - 0.5) * 2)); e.lod = 1; e.id = mesh.addInstance(gid[e.g[1]]); m4.compose(p.set(e.x, e.y, e.z), q0, sc.set(...e.s)); mesh.setMatrixAt(e.id, m4); mesh.setColorAt(e.id, c.setRGB(e.tint, e.tint * (0.985 + 0.02 * R()), e.tint * (0.96 + 0.05 * R()))); }
  mesh.computeBoundingSphere?.(); ctx.scene.add(mesh); let acc = 9, cursor = 0, px = 1e9, pz = 0; const order = mulberry32(ctx.seed + 77);
  const refresh = (e, cx, cz) => { const d = Math.hypot(e.x - cx, e.z - cz), hi = d < (e.node ? 26 : 18 + e.R * 24) ? 0 : 1, vis = d < (e.R < 0.5 ? 120 : 420); const g = e.node?.used ? G['s_' + e.node.item] : e.g[hi]; if (e.cur !== g) { e.cur = g; mesh.setGeometryIdAt(e.id, gid[g]); } if (e.vis !== vis) { e.vis = vis; mesh.setVisibleAt(e.id, vis); } };
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return {
    mesh, nodes, rocks,
    update(dt) { acc += dt; const cx = ctx.camera.position.x, cz = ctx.camera.position.z; if (acc > 5 || Math.abs(cx - px) + Math.abs(cz - pz) > 12) { acc = 0; px = cx; pz = cz; for (const e of rocks) refresh(e, cx, cz); return; } for (let i = 0; i < 24; i++) { cursor = (cursor + 1) % rocks.length; refresh(rocks[cursor], cx, cz); } },
    mine(id) { const n = byId.get(id) || byId.get(String(id).replace(/^mine-/, '')); if (!n || n.used) return null; n.used = true; if (n.spot) n.spot.enabled = false; refresh(n.rock, ctx.camera.position.x, ctx.camera.position.z); return { item: n.item }; },
    regrow() { const used = nodes.filter((n) => n.used); let k = Math.ceil(used.length / 3); while (k-- > 0 && used.length) { const n = used.splice(Math.floor(order() * used.length), 1)[0]; n.used = false; if (n.spot) n.spot.enabled = true; refresh(n.rock, ctx.camera.position.x, ctx.camera.position.z); } },
    /** ids of exhausted nodes, for saving; restore with setUsed() */
    used: () => nodes.filter((n) => n.used).map((n) => n.id), setUsed(ids) { for (const n of nodes) { n.used = ids.includes(n.id); if (n.spot) n.spot.enabled = !n.used; } acc = 9; },
  };
}
