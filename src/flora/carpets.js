// Endless plant carpets that follow the player. Every plant is placed on the GPU from the height and mask textures.
// The carpet is cut into tiles for culling, but all visible tiles of one detail level go to the GPU as ONE instanced draw:
// gl_InstanceID / plants-per-tile picks the tile corner from a uniform array (see gtRoot in materials.js).
import * as THREE from 'three';
import { mulberry32, smoothstep } from '../core/rng.js';
import { heightAt, groundMask } from '../world/height.js';
import { ZONES } from '../world/layout.js';
import { cerealDensity } from './place.js';
import { carpetMaterial, MAX_TILES } from './materials.js';

/** per-plant vertices; position = (side, t along the plant, part id), normal = (kind, random, random). lo = cheaper version for distant tiles */
function plantGeometry(kind, lo) {
  const p = [], n = [], idx = [], rng = mulberry32(99), add = (x, y, z, k, a, b) => { p.push(x, y, z); n.push(k, a, b); return p.length / 3 - 1; };
  const strip = (rows, tip, id, k, a, b) => { let prev = null; for (const t of rows) { const l = add(-1, t, id, k, a, b), r = add(1, t, id, k, a, b); if (prev) idx.push(prev[0], prev[1], l, prev[1], r, l); prev = [l, r]; } if (tip) { const q = add(0, 1, id, k, a, b); idx.push(prev[0], prev[1], q); } };
  if (kind === 'blades') for (let i = 0; i < 9; i++) strip(lo ? [0, 0.5] : [0, 0.36, 0.72], true, i, 0, rng(), rng());
  if (kind === 'cards') for (let i = 0; i < 3; i++) strip([0, 1], false, i, 0, 0, 0);
  if (kind === 'cerealCards') for (let i = 0; i < 2; i++) strip([0, 1], false, i, 0, 0, 0);
  if (kind === 'cereals') for (let i = 0; i < 5; i++) { const a = rng(), b = rng(); strip(lo ? [0, 1] : [0, 0.5, 1], false, i, 0, a, b); if (!lo) strip([0, 0.55], true, i, 1, a, b); strip([0, 1], false, i, 2, a, b); if (!lo) strip([0, 1], false, i, 3, a, b); }
  if (kind === 'flowers') { strip(lo ? [0, 1] : [0, 0.5, 1], false, 0, 0, 0, 0); if (lo) { const r = [0, 1.5, 3, 4.5].map((a) => add(a, 1.45, 0, 1, 0, 0)); idx.push(r[0], r[1], r[2], r[0], r[2], r[3]); } else { const c = add(0, 0, 0, 1, 0, 0), r = []; for (let j = 0; j < 6; j++) r.push(add(j, 1.0, 0, 1, 0, 0)); for (let j = 0; j < 6; j++) idx.push(c, r[j], r[(j + 1) % 6]); } }
  return { p, n, idx };
}
const FR = new THREE.Frustum(), PM = new THREE.Matrix4(), BOX = new THREE.Box3(), PAD = 0.5;
class Carpet {
  /** levels: [{to: distance of the tile, lo: cheap plants, frac: share of the plants (densest rank first)}] */
  constructor(scene, F, { kind, tile, inner = 0, outer, perM2, near = 0, zones = null, levels = [{ to: 1e9 }], top = 1.4 }) {
    this.tile = tile; this.cover = new Map(); this.outer = outer; this.zones = zones; this.on = true; this.px = 1e9; this.pz = 1e9; this.top = top; this.kind = kind;
    const N = Math.max(1, Math.round(tile * tile * perM2)), rng = mulberry32(1234 + kind.length * 7 + tile), I = new Float32Array(N * 4), q = Math.ceil(Math.sqrt(N)), cells = Array.from({ length: q * q }, (_, i) => i);
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    for (let i = 0; i < N; i++) { const c = cells[i]; I[i * 4] = ((c % q) + rng()) / q; I[i * 4 + 1] = (Math.floor(c / q) + rng()) / q; I[i * 4 + 2] = (i + 0.5) / N; I[i * 4 + 3] = rng(); } // z = density rank, ascending: far tiles draw only the first part
    this.half = Math.ceil(outer / tile); const grid = (this.half * 2 + 1) ** 2, ring = new THREE.Vector4(tile, inner, outer, near); let from = 0;
    this.levels = levels.map((L) => {
      const per = Math.max(1, Math.ceil(N * (L.frac ?? 1))), max = Math.min(MAX_TILES, grid, (2 * Math.ceil(L.to / tile) + 1) ** 2), G = plantGeometry(kind, L.lo), g = new THREE.InstancedBufferGeometry(), A = new Float32Array(per * max * 4), src = I.subarray(0, per * 4); for (let i = 0; i < max; i++) A.set(src, i * per * 4);
      g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3)); g.setIndex(G.idx); g.setAttribute('aI', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = 0;
      const tiles = Array.from({ length: MAX_TILES / 2 }, () => new THREE.Vector4()), mat = carpetMaterial(kind, F, ring, tiles, per), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.userData.noReflect = true; m.visible = false; m.name = 'flora:' + kind; m.matrixAutoUpdate = false; scene.add(m);
      const o = { from, to: L.to, per, max, g, mat, m, tiles, n: 0 }; from = L.to; return o;
    });
    if (levels.length > 1 && kind === 'cereals') ring.w = levels[0].to;
    this.list = Array.from({ length: grid }, () => ({ x: 0, z: 0, d: 0, y0: 0, y1: 0, lv: 0 })); this.count = 0; this.order = (a, b) => a.d - b.d;
  }
  setOn(on) { this.on = on; this.px = 1e9; }
  /** which tiles are in reach (only when the player has moved), nearest first */
  collect(x, z) {
    this.px = x; this.pz = z; this.count = 0; if (!this.on) { for (const e of this.list) e.d = 1e9; return; }
    const T = this.tile, ci = Math.floor(x / T), cj = Math.floor(z / T), h = this.half; let k = 0;
    for (let j = -h; j <= h; j++) for (let i = -h; i <= h; i++) {
      const e = this.list[k++], x0 = (ci + i) * T, z0 = (cj + j) * T, dx = Math.max(x0 - x, 0, x - x0 - T), dz = Math.max(z0 - z, 0, z - z0 - T); e.d = Math.hypot(dx, dz); if (e.d >= this.outer) { e.d = 1e9; continue; }
      const c = this.info(x0, z0); if (!c.any) { e.d = 1e9; continue; } e.x = x0; e.z = z0; e.y0 = c.y0; e.y1 = c.y1; e.lv = 0; while (e.lv < this.levels.length - 1 && e.d >= this.levels[e.lv].to) e.lv++; this.count++;
    }
    this.list.sort(this.order);
  }
  update(x, z) {
    if (Math.abs(x - this.px) + Math.abs(z - this.pz) > 0.8) this.collect(x, z);
    const T = this.tile, L = this.levels; for (const l of L) l.n = 0;
    for (let i = 0; i < this.count; i++) { const e = this.list[i], l = L[e.lv]; BOX.min.set(e.x - PAD, e.y0 - 0.3, e.z - PAD); BOX.max.set(e.x + T + PAD, e.y1 + this.top, e.z + T + PAD); if (l.n >= l.max || !FR.intersectsBox(BOX)) continue; const v = l.tiles[l.n >> 1]; if (l.n & 1) { v.z = e.x; v.w = e.z; } else { v.x = e.x; v.y = e.z; } l.n++; }
    for (const l of L) { l.g.instanceCount = l.n * l.per; l.m.visible = l.n > 0; }
  }
  /** height range of a tile, and whether anything of this carpet can grow there at all (cached per world tile) */
  info(x0, z0) {
    const T = this.tile, key = Math.round(x0 / T) * 4096 + Math.round(z0 / T); let c = this.cover.get(key); if (c) return c; if (this.cover.size > 3000) this.cover.clear();
    c = { any: false, y0: 1e9, y1: -1e9 }; const n = Math.max(2, Math.ceil(T / 4)); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const h = heightAt(x0 + T * i / n, z0 + T * j / n); if (h < c.y0) c.y0 = h; if (h > c.y1) c.y1 = h; }
    if (this.zones) c.any = this.hasCereal(x0, z0);
    else { const m = Math.max(2, Math.ceil(T / 2)); for (let j = 0; j <= m && !c.any; j++) for (let i = 0; i <= m && !c.any; i++) { const g = groundMask(x0 + T * i / m, z0 + T * j / m); c.any = (1 - smoothstep(0.10, 0.55, g.village - 0.21)) * (1 - 0.94 * smoothstep(0.30, 0.85, g.rock - 0.24)) * (1 - smoothstep(0.42, 0.80, g.shore - 0.19)) > 0.03; } } // most generous case of gtCover() in materials.js
    this.cover.set(key, c); return c;
  }
  /** does this tile hold any wild cereal at all? */
  hasCereal(x0, z0) { const T = this.tile; if (!this.zones.some((Z) => Math.hypot(Z.x - x0 - T / 2, Z.z - z0 - T / 2) < Z.r * 1.12 + T * 0.71)) return false; const n = Math.ceil(T / 2); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + T * i / n, z = z0 + T * j / n; if (cerealDensity('einkorn', x, z) > 0.04 || cerealDensity('barley', x, z) > 0.04) return true; } return false; }
  dispose(scene) { for (const l of this.levels) { scene.remove(l.m); l.g.dispose(); l.mat.dispose(); } }
}
// The ground shader itself turns into the grass colour between 6 and 34 m, so tufts end at about 40 m.
const Q = {
  high: { blades: { tile: 6.4, outer: 19, perM2: 6.8, levels: [{ to: 6 }, { to: 9, lo: 1 }, { to: 1e9, lo: 1, frac: 0.66 }] }, cards: { tile: 14, outer: 42, perM2: 1.7, inner: 9, near: 0.7 }, cereals: { tile: 5.6, outer: 22, perM2: 4.6, levels: [{ to: 7 }, { to: 1e9, lo: 1 }] }, cerealCards: { tile: 25, inner: 15, outer: 100, perM2: 0.7 }, flowers: { tile: 8.8, outer: 26, perM2: 3.0, levels: [{ to: 9 }, { to: 1e9, lo: 1 }] } },
  medium: { blades: { tile: 4.8, outer: 14, perM2: 5.2, levels: [{ to: 4.5 }, { to: 9, lo: 1 }, { to: 1e9, lo: 1, frac: 0.66 }] }, cards: { tile: 13, outer: 38, perM2: 1.2, inner: 7, near: 0.75 }, cereals: { tile: 4.6, outer: 18, perM2: 3.2, levels: [{ to: 5.5 }, { to: 1e9, lo: 1 }] }, cerealCards: { tile: 22, inner: 12, outer: 85, perM2: 0.55 }, flowers: { tile: 8.4, outer: 25, perM2: 2.1, levels: [{ to: 7 }, { to: 1e9, lo: 1 }] } },
  low: { blades: { tile: 3.6, outer: 10.5, perM2: 3.8, levels: [{ to: 1e9, lo: 1 }] }, cards: { tile: 11.5, outer: 34, perM2: 0.8, inner: 5, near: 0.85 }, cereals: { tile: 4.4, outer: 13, perM2: 2.2, levels: [{ to: 3.5 }, { to: 1e9, lo: 1 }] }, cerealCards: { tile: 22, inner: 8, outer: 65, perM2: 0.42 }, flowers: { tile: 5.7, outer: 17, perM2: 1.5, levels: [{ to: 1e9, lo: 1 }] } },
};
export function createCarpets(scene, F, quality) {
  const q = Q[quality] || Q.high, zones = [...ZONES.einkorn, ...ZONES.barley], C = { blades: new Carpet(scene, F, { kind: 'blades', ...q.blades, top: 0.9 }), cards: new Carpet(scene, F, { kind: 'cards', ...q.cards, top: 1.3 }), cereals: new Carpet(scene, F, { kind: 'cereals', ...q.cereals, zones, top: 1.6 }), cerealCards: new Carpet(scene, F, { kind: 'cerealCards', ...q.cerealCards, zones, top: 1.6 }), flowers: new Carpet(scene, F, { kind: 'flowers', ...q.flowers, top: 0.9 }) }, all = Object.values(C);
  return { ...C, update(x, z, cam) { cam.updateMatrixWorld(); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PM); for (const c of all) c.update(x, z); }, dispose() { for (const c of all) c.dispose(scene); } };
}
