// Architecture of the settlement. createArch(ctx) builds everything once; update() only animates the roof fade.
import * as THREE from 'three';
import { ENCLOSURE as E, KARAHAN as KA, SAYBURC as SB, HOUSES, SITE } from '../world/layout.js';
import { clamp, lerp, smoothstep } from '../core/rng.js';
import { ReliefBaker } from './relief.js';
import { createMaterials } from './materials.js';
import { RING, CENTRAL, PORT, COMPOSE, central, composeOwn, portRelief } from './pillar.js';
import { buildEnclosure, ringMotifs } from './enclosure.js';
import { buildRockFloor, buildTroughRoom } from './rooms.js';
import { createTrial } from './trial.js';
import { buildHouses } from './houses.js';
import { buildVillage } from './village.js';
import { buildQuarry } from './quarry.js';
import { buildKite } from './kite.js';
import { createSiteArch, buildCairn } from './sites/base.js';
import { createPlayerHouse, slabRelief, SLAB, SLAB_LAYER } from './ownhouse.js';
export { MOTIF_NAMES } from './motifs.js';
const breathe = () => new Promise((r) => setTimeout(r, 0)); // lets the loading bar paint between bakes
export async function createArch(ctx) {
  if (SITE.id !== 'home') return createSiteArch(ctx);
  const q = { low: ctx.quality === 'low', high: ctx.quality === 'high' }, LW = q.low ? 384 : q.high ? 640 : 512, N = 16, baker = new ReliefBaker(LW, LW * 2, N), mats = createMaterials(ctx.quality, baker), root = new THREE.Group(); root.name = 'arch'; ctx.scene.add(root);
  const add = (m) => { m.matrixAutoUpdate = false; root.add(m); return m; };
  const bake = (l, W, fn, o = {}) => { const k = LW / W; baker.bake(l, fn, { k, depth: 0.026, bevel: 0.020, ...o }); mats.uRelMeta.value[l].set(o.depth || 0.026, k / (LW * 2)); };
  let l = 0; const raised = ctx.line?.raised || []; for (const [i, id] of ringMotifs(raised).entries()) if (id) { const d = id === 'own' && raised.find((r) => r.socket === i)?.design; bake(l++, RING.w, d ? composeOwn(d) : COMPOSE[id] || COMPOSE.fox); if (l % 3 === 0) await breathe(); }
  for (const e of [1, 0]) bake(e ? 10 : 11, CENTRAL.w, central(!!e), { depth: 0.048, bevel: 0.034, dome: 0.4, cutDepth: 0.3 }); bake(13, PORT.w, portRelief); await breathe();
  const enc = buildEnclosure(ctx, mats, add, q); await breathe(); const kar = buildRockFloor(ctx, mats, add, q), say = buildTroughRoom(ctx, mats, add, q); await breathe(); const hs = buildHouses(ctx, mats, add, q); await breathe(); const vil = buildVillage(ctx, mats, add, q), qu = buildQuarry(ctx, mats, add, q), kite = buildKite(ctx, mats, add, q); buildCairn(ctx, mats, add);
  root.traverse((m) => { if (m.isMesh) m.frustumCulled = m.name !== 'player-pillar-stone' && m.name !== 'sledge' && m.name !== 'wedges'; }); root.updateMatrixWorld(true);
  // ---- the player's pillar
  let motif = 'fox', stock = 'fox', design = null, baked = null; const own = qu.api; own._bake = () => { const mine = motif === 'own' && design, id = mine ? design : COMPOSE[motif] ? motif : stock; if (baked === id) return; baked = id; bake(12, RING.w, mine ? composeOwn(design) : COMPOSE[id]); };
  own.setMotif = (id) => { if (!COMPOSE[id] && id !== 'own') return; motif = id; if (id !== 'own') stock = id; own.own.data.motif = id; if (own.stage >= 3) own._bake(); }; /** the player's drawing (cleanDesign format); shown while the motif is 'own' */ own.setDesign = (d) => { d = d?.items?.length ? d : null; if (JSON.stringify(d) === JSON.stringify(design)) return; design = d && { v: 1, items: d.items.map((i) => i.slice()) }; if (motif === 'own' && own.stage >= 3) own._bake(); }; own.setGlow = (k) => { mats.uGlow.value[12] = k; }; own.setStage(0, 0); own.own.data.motif = motif;
  // ---- registry
  const glow = mats.uGlow.value, pillars = enc.pillars.map((p) => ({ i: p.i, x: p.x, z: p.z, y: p.y, h: p.h, motif: p.motif, central: !!p.central, raised: p.raised || null, setGlow(k) { glow[p.layer] = k; } })), I = ctx.interact;
  for (const p of pillars) I.add({ id: 'pillar-' + p.i, kind: 'pillar', x: p.x, z: p.z, y: p.y, r: 2.0, data: { i: p.i, motif: p.motif, central: p.central, raised: p.raised } });
  I.add({ id: 'rite-ancestors', kind: 'ritual', x: E.x, z: E.z + 0.2, y: enc.floor, r: 1.7, pri: 0.2, data: { id: 'ancestors' } }); I.add({ id: 'rite-story', kind: 'ritual', x: vil.fire.x, z: vil.fire.z, y: vil.fire.y, r: 3, data: { id: 'story' } }); I.add({ id: 'rite-feast', kind: 'ritual', x: vil.fire.x, z: vil.fire.z, y: vil.fire.y, r: 3, data: { id: 'feast' } });
  I.add({ id: 'rite-pour', kind: 'ritual', x: kar.basin[0], z: kar.basin[1], y: kar.basinY, r: 1.7, pri: 0.3, data: { id: 'pour' } }); I.add({ id: 'know-pole', kind: 'knowledge', x: say.pole[0], z: say.pole[1], y: say.floor, r: 1.4, pri: -0.1, data: { card: 'totem_pole' } }); I.add({ id: 'rite-raising', kind: 'ritual', x: qu.socket.x, z: qu.socket.z, y: enc.floor + enc.benchH, r: 2.4, pri: 0.3, data: { id: 'raising' } });
  const firePlaces = [vil.fire, ...hs.fires, ...enc.fires, say.fire];
  // ---- shelter / shade fields (sun only matters by day)
  const D = (S, x, z) => Math.hypot(x - S.x, z - S.z);
  function shelterAt(x, z) { for (const h of hs.houses) if (D(h, x, z) < h.r + 0.3 && h.inside(x, z)) return h.shelter ?? (h.roofed ? 1 : h.half ? 0.6 : 0.35); let s = 0; s = Math.max(s, 0.35 * smoothstep(E.rOuter + 1, E.rInner - 0.5, D(E, x, z)), 0.6 * smoothstep(KA.rOuter + 0.6, KA.rInner - 0.4, D(KA, x, z)), 0.3 * smoothstep(SB.rInner + 0.2, SB.rInner - 1.2, D(SB, x, z))); return s; }
  const wallShade = (S, height, x, z) => { const sd = ctx.env.sunDir, d = D(S, x, z); if (d > S.rInner || sd.y < 0.02) return 0; const l = Math.hypot(sd.x, sd.z) || 1e-3, dx = sd.x / l, dz = sd.z / l, px = x - S.x, pz = z - S.z, b = px * dx + pz * dz, t = -b + Math.sqrt(Math.max(0, b * b - (d * d - S.rInner * S.rInner))); return smoothstep(t * sd.y / l - 0.5, t * sd.y / l + 0.3, height - 1.1); };
  function shadeAt(x, z) { for (const h of hs.houses) if (D(h, x, z) < h.r + 0.3 && h.inside(x, z)) return h.shelter ?? (h.roofed ? 1 : h.half ? 0.6 : 0.3); return clamp(Math.max(wallShade(E, 2.7, x, z), wallShade(KA, 2.45, x, z), wallShade(SB, 1.18, x, z))); }
  const fade = mats.uFade.value, houses = hs.houses.map((h) => ({ id: h.id, x: h.x, z: h.z, y: h.y, r: h.r, bed: h.bed || null, inside: h.inside }));
  const refs = hs.houses, playerHouse = createPlayerHouse(ctx, mats, root, { refs, houses, q, bakeSlab: (d) => bake(SLAB_LAYER, SLAB.w, slabRelief(d, COMPOSE[motif] ? motif : stock), { depth: 0.014, bevel: 0.010 }) });
  const trial = createTrial(ctx, mats, root);
  // the roof dissolves only when it would hang between the camera and the player: a camera that is itself under the roof keeps it
  function update(dt) { const p = ctx.playerPos, c = ctx.camera.position; kite.cull(c.x, c.z); for (let i = 0; i < refs.length; i++) { const h = refs[i]; let want = 0; if (h.inside(p.x, p.z)) { const d = Math.hypot(c.x - h.x, c.z - h.z); want = d < h.r - 0.1 && c.y < lerp(h.apex, h.eave, d / h.r) - 0.05 ? 0 : 1; } h.fade += (want - h.fade) * Math.min(1, dt * 4); if (Math.abs(want - h.fade) < 0.003) h.fade = want; fade[h.slot] = h.fade; } }
  return { ready: () => baker.ready(), update, pillars, playerPillar: own, playerHouse, trial, firePlaces, houses, shelterAt, shadeAt, root };
}
