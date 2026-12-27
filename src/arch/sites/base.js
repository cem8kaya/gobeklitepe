// v0.4: a settlement other than home. Shared frame: materials, houses, hearth, stores, cairn, registry. What makes a place itself
// comes from its own builder (karahantepe.js, sayburc.js, cakmaktepe.js): build(kit) -> {fires, shelters, update, cull, dispose}.
import * as THREE from 'three';
import { ENCLOSURE as E, KARAHAN as KA, SAYBURC as SB, SITE, ROAD } from '../../world/layout.js';
import { clamp, lerp, smoothstep, mulberry32 } from '../../core/rng.js';
import { ReliefBaker } from '../relief.js';
import { createMaterials } from '../materials.js';
import { Batch, boulder, limestone } from '../batch.js';
import { PORT, portRelief } from '../pillar.js';
import { buildHouses } from '../houses.js';
import { buildVillage } from '../village.js';
import * as karahantepe from './karahantepe.js';
import * as sayburc from './sayburc.js';
import * as cakmaktepe from './cakmaktepe.js';
const BUILDERS = { karahantepe, sayburc, cakmaktepe }, breathe = () => new Promise((r) => setTimeout(r, 0));
/** the cairn at the roadside, home and away */
export function buildCairn(ctx, mats, add) {
  const rng = mulberry32(ctx.seed + 909), S = new Batch({ n: 1200 }), y = ctx.heightAt(ROAD.x, ROAD.z); let h = y - 0.12;
  for (let i = 0; i < 11; i++) { const r = 0.62 * (1 - i / 12) ** 0.8, t = 0.17 + 0.05 * rng(), n = i < 5 ? 4 : i < 8 ? 2 : 1; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + i * 1.3, d = n > 1 ? r * 0.55 : 0; S.set({ c: limestone(rng, { warm: 0.6 }), seed: rng(), dress: 0.1, foot: i ? 0 : 0.6 }); boulder(S, ROAD.x + Math.cos(a) * d, h + t / 2, ROAD.z + Math.sin(a) * d, r * (n > 1 ? 0.95 : 1.5), t * 1.25, r * (n > 1 ? 0.8 : 1.25), rng() * 6, rng, { n: 4 }); } h += t * 0.92; }
  add(S.mesh(mats.stone, { name: 'cairn' })); ctx.colliders.push({ type: 'circle', x: ROAD.x, z: ROAD.z, r: 0.6 }); ctx.interact.add({ id: 'road', kind: 'road', x: ROAD.x, z: ROAD.z, y, r: 2.2, pri: 0.4, data: {} });
}
export async function createSiteArch(ctx) {
  const q = { low: ctx.quality === 'low', high: ctx.quality === 'high' }, LW = q.low ? 384 : q.high ? 640 : 512, N = 16, baker = new ReliefBaker(LW, LW * 2, N), mats = createMaterials(ctx.quality, baker), root = new THREE.Group(); root.name = 'arch'; ctx.scene.add(root);
  const add = (m) => { m.matrixAutoUpdate = false; root.add(m); return m; };
  const bake = (l, W, fn, o = {}) => { const k = LW / W; baker.bake(l, fn, { k, depth: 0.026, bevel: 0.020, ...o }); mats.uRelMeta.value[l].set(o.depth || 0.026, k / (LW * 2)); };
  bake(13, PORT.w, portRelief); await breathe(); // layer 13 = signs on the marker stones; layers 0-12, 14, 15 are free for the site
  const hs = buildHouses(ctx, mats, add, q); await breathe(); const vil = buildVillage(ctx, mats, add, q); buildCairn(ctx, mats, add); await breathe();
  const own = await BUILDERS[SITE.id].build({ ctx, mats, add, q, bake, root, breathe, marker: vil.marker }); if (own.markers) vil.finish(); // marker(id, x, z, facing, cardId) during build, then return {markers: true}
  root.traverse((m) => { if (m.isMesh) m.frustumCulled = true; }); root.updateMatrixWorld(true);
  const I = ctx.interact; for (const id of ['story', 'feast']) I.add({ id: 'rite-' + id, kind: 'ritual', x: vil.fire.x, z: vil.fire.z, y: vil.fire.y, r: 3, data: { id } });
  const D = (S, x, z) => Math.hypot(x - S.x, z - S.z), open = (S, x, z, k) => k * smoothstep(S.rOuter + 0.8, S.rInner - 0.5, D(S, x, z));
  const inHouse = (x, z) => { for (const h of hs.houses) if (D(h, x, z) < h.r + 0.3 && h.inside(x, z)) return h.shelter ?? (h.roofed ? 1 : h.half ? 0.6 : 0.35); return 0; };
  const shelterAt = (x, z) => inHouse(x, z) || own.shelterAt?.(x, z) || Math.max(open(E, x, z, 0.35), open(KA, x, z, 0.5), open(SB, x, z, 0.45));
  const wallShade = (S, height, x, z) => { const sd = ctx.env.sunDir, d = D(S, x, z); if (d > S.rInner || sd.y < 0.02) return 0; const l = Math.hypot(sd.x, sd.z) || 1e-3, dx = sd.x / l, dz = sd.z / l, px = x - S.x, pz = z - S.z, b = px * dx + pz * dz, t = -b + Math.sqrt(Math.max(0, b * b - (d * d - S.rInner * S.rInner))); return smoothstep(t * sd.y / l - 0.5, t * sd.y / l + 0.3, height - 1.1); };
  const shadeAt = (x, z) => inHouse(x, z) || own.shadeAt?.(x, z) || clamp(Math.max(wallShade(E, E.depth + 0.6, x, z), wallShade(KA, KA.depth + 0.5, x, z), wallShade(SB, SB.depth + 0.9, x, z)));
  const fade = mats.uFade.value, houses = hs.houses.map((h) => ({ id: h.id, x: h.x, z: h.z, y: h.y, r: h.r, bed: h.bed || null, inside: h.inside })), refs = hs.houses;
  function update(dt) { const p = ctx.playerPos, c = ctx.camera.position; for (const h of refs) { let want = 0; if (h.inside(p.x, p.z)) { const d = Math.hypot(c.x - h.x, c.z - h.z); want = d < h.r - 0.1 && c.y < lerp(h.apex, h.eave, d / h.r) - 0.05 ? 0 : 1; } h.fade += (want - h.fade) * Math.min(1, dt * 4); if (Math.abs(want - h.fade) < 0.003) h.fade = want; fade[h.slot] = h.fade; } own.update?.(dt); }
  const none = () => {}, playerPillar = { stage: 0, own: { data: {} }, setMotif: none, setStage: none, setDesign: none, setGlow: none };
  return { ready: () => baker.ready(), update, pillars: own.pillars || [], playerPillar, playerHouse: null, firePlaces: [vil.fire, ...hs.fires, ...(own.fires || [])], houses, shelterAt, shadeAt, root, siteApi: own.api || {} };
}
