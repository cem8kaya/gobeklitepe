// Flora module: carpets (grass, cereals, flowers) that follow the player, trees and harvestable plants in two BatchedMeshes.
// createFlora(ctx) -> { update(dt, ctx), harvest(nodeId) -> {plant, item} | null, regrow(), setAbundance(plants), shadeAt(x, z) -> 0..1, dispose() }
import * as THREE from 'three';
import { SEASONS } from '../data/seasons.js';
import { hash2 } from '../core/rng.js';
import { placeAll, bakeFloraMask, shadeGrid, MASK_N } from './place.js';
import { paintAtlas, atlasTexture, CELL_ID } from './atlas.js';
import { floraUniforms, leafMaterials, barkMaterials, CUTOFF, N_CUT } from './materials.js';
import { buildTree, buildThorn, SPECIES } from './trees.js';
import { buildPlants } from './plants.js';
import { createCarpets } from './carpets.js';
import { applySeason } from './seasons.js';

const LOD = { high: [27, 78, 1, 1], medium: [20, 60, 0.85, 0.75], low: [12, 38, 0.7, 0.45] }; // near / middle limit for trees (m), factor for small plants, factor for the near bark
const FADE = 0.55, GHOSTS = { leaf: 48, bark: 24 };  // seconds of a cross-fade between two detail levels, and how many may run at once
const TRAMPLED = { einkorn: 1.45, barley: 1.45, lentil: 0.95, herbs: 0.75, fiber: 0.85 }; // radius (m) of the flattened patch after gathering
const TREE_SCALE = { oak: 1.24, pistachio: 1.22, almond: 1.08, hawthorn: 1.12, thorn: 1 }, TRUNK = { oak: 0.42, pistachio: 0.3, almond: 0.26, hawthorn: 0.4, thorn: 0.38 };

export function createFlora(ctx) {
  const { scene, quality } = ctx, [L0, L1, LK, LB] = LOD[quality] || LOD.high, P = placeAll(ctx.seed);
  // ---- textures and uniforms (owned by this instance: the world may be rebuilt with another season) ----
  const atlas = atlasTexture(paintAtlas(quality === 'high' ? 2048 : 1024), CUTOFF, quality === 'low' ? 1 : 4);
  const mask = new THREE.DataTexture(bakeFloraMask(P), MASK_N, MASK_N, THREE.RGBAFormat); mask.minFilter = mask.magFilter = THREE.LinearFilter; mask.needsUpdate = true;
  const F = floraUniforms(atlas, mask); let season = null;

  // ---- batches ----
  const geos = { leaf: [], bark: [] }, reg = (b, g) => { geos[b].push(g); return geos[b].length - 1; };
  const T = {}; for (const sp of SPECIES) T[sp] = [0, 1, 2].map((v) => { const t = buildTree(sp, ctx.seed + 100 + v * 17 + sp.length * 31); return { leaf: t.leaf.map((g) => reg('leaf', g)), bark: t.bark.map((g) => reg('bark', g)), fruit: t.fruit ? reg('leaf', t.fruit) : -1 }; });
  T.thorn = [0, 1, 2].map((v) => ({ leaf: buildThorn(ctx.seed + 7 + v).map((g) => reg('leaf', g)), bark: null, fruit: -1 }));
  const plants = buildPlants(), S = {}; for (const b of ['leaf', 'bark']) for (const k in plants[b]) S[k] = plants[b][k].map((g) => ({ batch: b, near: reg(b, g.near), far: reg(b, g.far), stub: g.stub ? reg(b, g.stub) : -1 }));
  const leafM = leafMaterials(F), barkM = barkMaterials(F), nFruit = P.nodes.filter((n) => n.tree).length, nLeaf = P.trees.length + P.reeds.length + P.nodes.length + GHOSTS.leaf, nBark = P.trees.length + P.nodes.length + GHOSTS.bark;
  const makeBatch = (b, n, M) => {
    let v = 0, i = 0; for (const g of geos[b]) { v += g.p.length / 3; i += g.i.length; } const m = new THREE.BatchedMesh(n, v, i, M.mat);
    for (const g of geos[b]) { const bg = g.build(); m.addGeometry(bg); bg.dispose(); } // geometry ids equal the order in geos[b]
    m.customDepthMaterial = M.depth; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'flora:' + b; scene.add(m); return m;
  };
  const leaf = makeBatch('leaf', nLeaf + nFruit, leafM), bark = makeBatch('bark', nBark, barkM); bark.sortObjects = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3(), col = new THREE.Vector4();
  /** instance colour: seed, random (+2: harvest node), share of cards shown, random. The third number runs the cross-fade */
  const tag = (o, k, out) => out.set(o.seed, hash2(o.x * 10 | 0, o.z * 10 | 0, 3) + (o.plant ? 2 : 0), k, hash2(o.x * 10 | 0, o.z * 10 | 0, 8));
  const put = (mesh, gid, o, s, sink = 0) => { const id = mesh.addInstance(gid); mesh.setMatrixAt(id, M.compose(pos.set(o.x, o.y - sink, o.z), Q.setFromAxisAngle(Y, o.rot), scl.setScalar(s))); mesh.setColorAt(id, tag(o, 1, col)); mesh.setVisibleAt(id, false); return id; };
  // entity: things with a level of detail. g* = geometry ids per level, d1/d2 = switch distances, dMax = hidden beyond
  const ents = [];
  for (const t of P.trees) {
    const g = T[t.sp][t.v], s = t.s * TREE_SCALE[t.sp], small = t.sp === 'thorn', k = small ? 0.55 : t.sp === 'hawthorn' ? 0.85 : 1;
    ents.push({ x: t.x, y: t.y, z: t.z, d1: L0 * k, d2: L1 * k, db: LB < 1 ? L0 * k * LB : 0, dMax: small ? 190 : 1e9, gl: g.leaf, gb: g.bark, li: put(leaf, g.leaf[2], t, s), bi: g.bark ? put(bark, g.bark[2], t, s) : -1, lod: -1 });
    if (!t.far) ctx.colliders.push({ type: 'circle', x: t.x, z: t.z, r: TRUNK[t.sp] * s });
    if (t.node) { t.node.fruitGeo = g.fruit; t.node.fruit = put(leaf, g.fruit, { ...t, plant: t.sp }, s); }
  }
  for (const r of P.reeds) { const g = S.reed[r.v]; ents.push({ x: r.x, y: r.y, z: r.z, d1: 26 * LK, d2: 1e9, dMax: 1e9, gl: [g.near, g.far, g.far], gb: null, li: put(leaf, g.near, r, r.s), bi: -1, lod: -1 }); }
  const nodes = new Map(), list = P.nodes;
  for (const n of list) {
    n.on = false; n.cut = false; nodes.set(n.id, n);
    if (n.tree) n.ent = null; else { const g = S[n.plant][n.v], lf = g.batch === 'leaf', gid = [g.near, g.far, g.far]; n.ent = { x: n.x, y: n.y, z: n.z, d1: 24 * LK, d2: 90 * LK, dMax: 90 * LK, gl: lf ? gid : null, gb: lf ? null : gid, li: lf ? put(leaf, g.near, n, n.s) : -1, bi: lf ? -1 : put(bark, g.near, n, n.s), lod: -1, node: n, stub: g.stub }; ents.push(n.ent); }
    n.spot = ctx.interact?.add({ id: n.id, kind: 'forage', x: n.x, z: n.z, y: n.y, r: n.r, enabled: false, data: { plant: n.plant, item: n.item, node: n.id } });
  }
  const carpets = createCarpets(scene, F, quality), shade = shadeGrid(P.trees);

  // ---- level of detail, picked plants ----
  const last = new THREE.Vector3(1e9, 0, 0); let dirty = true, soft = false;
  // cross-fade: the new level grows in card by card while a copy of the old one dissolves (no transparency, no extra draw call)
  const ghosts = { leaf: [], bark: [] }, fades = [], freeFades = [], blank = { x: 0, y: -900, z: 0, rot: 0, seed: 0 };
  for (const [b, mesh] of [['leaf', leaf], ['bark', bark]]) for (let i = 0; i < GHOSTS[b]; i++) ghosts[b].push(put(mesh, 0, blank, 1));
  const share = (mesh, id, k) => { mesh.getColorAt(id, col); col.z = k; mesh.setColorAt(id, col); };
  const busy = (mesh, id) => { for (const f of fades) if (f.mesh === mesh && f.id === id) return f; return null; };
  function endFade(f) { if (f.id >= 0) share(f.mesh, f.id, 1); if (f.ghost >= 0) { f.mesh.setVisibleAt(f.ghost, false); f.pool.push(f.ghost); } const i = fades.indexOf(f); fades[i] = fades[fades.length - 1]; fades.pop(); freeFades.push(f); }
  function startFade(mesh, id, from, to) { // from / to: geometry id or -1
    const old = busy(mesh, id); if (old) endFade(old); const pool = mesh === leaf ? ghosts.leaf : ghosts.bark, f = freeFades.pop() || {}; f.mesh = mesh; f.pool = pool; f.t = 0; f.id = to >= 0 ? id : -1; f.ghost = -1;
    if (from >= 0 && pool.length) { const q = f.ghost = pool.pop(); mesh.setGeometryIdAt(q, from); mesh.getMatrixAt(id, M); mesh.setMatrixAt(q, M); mesh.getColorAt(id, col); col.z = 1; mesh.setColorAt(q, col); mesh.setVisibleAt(q, true); }
    if (to >= 0) share(mesh, id, 0.001); if (f.id < 0 && f.ghost < 0) { freeFades.push(f); return; } fades.push(f);
  }
  function runFades(dt) { for (let i = fades.length - 1; i >= 0; i--) { const f = fades[i]; f.t += dt / FADE; if (f.t >= 1) { endFade(f); continue; } if (f.id >= 0) share(f.mesh, f.id, Math.min(1, f.t * 1.5)); if (f.ghost >= 0) share(f.mesh, f.ghost, Math.min(1, (1 - f.t) * 1.5)); } }
  const show = (mesh, id, gid) => { const vis = mesh.getVisibleAt(id), was = vis ? mesh.getGeometryIdAt(id) : -1; if (was === gid) return; if (gid < 0) mesh.setVisibleAt(id, false); else { if (mesh.getGeometryIdAt(id) !== gid) mesh.setGeometryIdAt(id, gid); if (!vis) mesh.setVisibleAt(id, true); } if (soft) startFade(mesh, id, was, gid); };
  function refresh() {
    const c = ctx.camera.position; soft = c.distanceToSquared(last) < 36; last.copy(c); // no fading after a jump of the camera
    for (const e of ents) {
      const d = Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z), h = e.lod >= 0 ? 1.06 : 1; let l = d < e.d1 * (e.lod === 0 ? h : 1) ? 0 : d < e.d2 * (e.lod === 1 ? h : 1) ? 1 : 2; if (d > e.dMax) l = 3;
      const n = e.node; if (n) { if (!n.on || (n.cut && e.stub < 0)) l = 3; else if (n.cut && l < 3) l = 4; }
      const lb = l === 0 && e.db && d > e.db * (e.lb === 0 ? h : 1) ? 1 : l; if (l === e.lod && lb === e.lb) continue; e.lod = l; e.lb = lb; if (e.li >= 0) show(leaf, e.li, l === 3 ? -1 : l === 4 ? e.stub : e.gl[l]); if (e.bi >= 0) show(bark, e.bi, l === 3 ? -1 : e.gb[lb]);
    }
    for (const n of list) if (n.tree && n.fruit !== undefined) { const v = n.on && !n.cut && Math.hypot(n.x - c.x, n.z - c.z) < 75; show(leaf, n.fruit, v ? n.fruitGeo : -1); }
    // grass and wild cereals lie flat around picked places: hand the nearest few to the shader, filled from the front
    const p = ctx.playerPos, cut = F.uCut.value; let k = 0; for (const r of [14, 60]) for (const n of list) { if (k >= N_CUT) break; const R = TRAMPLED[n.plant]; if (!n.cut || !n.on || !R) continue; const d = Math.hypot(n.x - p.x, n.z - p.z); if (r === 14 ? d < 14 : d >= 14 && d < 60) cut[k++].set(n.x, n.z, R); } for (; k < N_CUT; k++) cut[k].set(1e5, 1e5, 0);
  }
  const sync = (n) => { if (n.spot) n.spot.enabled = n.on && !n.cut; dirty = true; };
  function setAbundance(a) { for (const n of list) { const k = a[n.plant === 'stick' ? 'wood' : n.plant === 'acorn' ? 'almond' : n.plant] ?? 1; n.on = n.rank < k; sync(n); } }
  function harvest(id) { const n = nodes.get(id); if (!n || !n.on || n.cut) return null; n.cut = true; sync(n); return { plant: n.plant, item: n.item }; }
  let days = 0;
  function regrow() { days++; list.forEach((n, i) => { if (n.cut && hash2(i, days, ctx.seed) < 0.34) { n.cut = false; sync(n); } }); }
  function setSeason(s) { season = s; applySeason(F, s, CELL_ID); carpets.flowers.setOn(F.uGrass.value.w > 0); carpets.cereals.setOn(F.uCereal.value.x > 0.05); carpets.cerealCards.setOn(F.uCereal.value.x > 0.3); dirty = true; }
  setSeason(ctx.env.season); setAbundance((SEASONS[season] || SEASONS.spring).plants);

  function update(dt) {
    const e = ctx.env; if (e.season !== season) setSeason(e.season);
    const w = e.wind, W = Math.hypot(w.x, w.y), u = F.uW.value; if (W > 1e-3) { u.x = w.x / W; u.y = w.y / W; } u.z = W; u.w = (u.w + dt * (1 + 0.16 * W)) % 6283.185; F.uWindOff.value.x += w.x * dt * 1.25; F.uWindOff.value.y += w.y * dt * 1.25;
    const p = ctx.playerPos; carpets.update(p.x, p.z, ctx.camera); if (fades.length) runFades(dt);
    const c = ctx.camera.position; if (dirty || c.distanceToSquared(last) > 2.2) { dirty = false; refresh(); }
  }
  function dispose() { carpets.dispose(); for (const m of [leaf, bark]) { scene.remove(m); m.dispose(); } for (const m of [leafM, barkM]) { m.mat.dispose(); m.depth.dispose(); } atlas.dispose(); mask.dispose(); if (ctx.interact) for (const n of list) ctx.interact.remove(n.id); }
  return { update, harvest, regrow, setAbundance, shadeAt: (x, z) => shade(x, z, ctx.env.season), dispose, nodes: list, trees: P.trees };
}
