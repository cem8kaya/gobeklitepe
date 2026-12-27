import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPlayerHouse, buildOwn, outline, OWN_R } from '../src/arch/ownhouse.js';
import { buildKite } from '../src/arch/kite.js';
import { ColliderWorld } from '../src/core/collide.js';
import { Interactions } from '../src/core/interact.js';
import { PLOTS, KITE as K, HEARTH } from '../src/world/layout.js';
import { heightAt } from '../src/world/height.js';
import { HOUSE_STAGES, HOUSE_FURNITURE, HOUSE_SHAPES } from '../src/data/craftwork.js';
const mats = { uFade: { value: new Float32Array(12) } }, ALL = Object.keys(HOUSE_FURNITURE);
const world = () => { const ctx = { seed: 7, heightAt, colliders: [], interact: new Interactions() }, refs = [], houses = [], baked = []; return { ctx, refs, houses, baked, home: createPlayerHouse(ctx, mats, new THREE.Group(), { refs, houses, bakeSlab: (d) => baked.push(d) }) }; };
const state = (o = {}) => ({ plot: 'north', shape: 'round', yaw: 0, stage: 0, work: 0, stored: {}, furniture: [], comfort: 0, since: 1, ...o });
const kinds = (ctx) => [...ctx.interact.map.values()].map((s) => s.kind).sort().join();
const walk = (W, p, pts, r = 0.35) => { let left = 0; for (const [x, z] of pts) for (let i = 0; i < 4000; i++) { const dx = x - p.x, dz = z - p.z; left = Math.hypot(dx, dz); if (left < 0.1) break; const s = Math.min(left, 0.04); p.x += dx / left * s; p.z += dz / left * s; W.resolve(p, r); } return left; };

test('free plots until a house stands, then the site, then the home', () => {
  const { ctx, home, houses, refs } = world(); assert.equal(kinds(ctx), 'plot,plot,plot,plot'); assert.equal(home.firePlace, null);
  assert.equal(home.sync(null), false, 'nothing changed'); for (let s = 0; s < HOUSE_STAGES.length; s++) { home.sync(state({ stage: s, work: 0.5 })); assert.equal(kinds(ctx), 'build'); assert.equal(houses.length, 0); }
  home.sync(state({ stage: 4 })); assert.equal(kinds(ctx), 'build,home'); assert.equal(ctx.interact.get('own-home').data.own, true); assert.equal(houses.length, 1); assert.equal(refs.length, 1); assert.ok(houses[0].inside(PLOTS[0].x, PLOTS[0].z)); assert.ok(!houses[0].inside(PLOTS[0].x + OWN_R + 0.3, PLOTS[0].z));
  home.sync(state({ stage: 4, furniture: ['hearth'] })); assert.equal(home.firePlace.id, 'own'); assert.equal(home.firePlace.kind, 'house'); for (const k of 'xyz') assert.ok(Number.isFinite(home.firePlace[k])); const f = home.firePlace; home.sync(state({ plot: 'west', stage: 4, furniture: ['hearth'] })); assert.equal(home.firePlace, f); assert.ok(Math.hypot(f.x - PLOTS[2].x, f.z - PLOTS[2].z) < 1);
  home.sync(state({ stage: 4, furniture: ALL })); assert.equal(kinds(ctx), 'home'); home.sync(null); assert.equal(kinds(ctx), 'plot,plot,plot,plot'); assert.equal(houses.length + refs.length, 0); assert.equal(home.firePlace, null); assert.ok(f.y < 0, 'fire gone'); assert.ok(ctx.colliders.every((c) => c.off));
});
test('every shape can be entered through the door and only there; colliders have a top and do not pile up', () => {
  const { ctx, home } = world(); let max = 0;
  for (let round = 0; round < 3; round++) for (const P of PLOTS.slice(0, 2)) for (const shape in HOUSE_SHAPES) {
    home.sync(state({ plot: P.id, shape, stage: 4, furniture: ALL, stored: { limestone: 9 } })); const W = new ColliderWorld(ctx.colliders), g = home.gap, b = ctx.interact.get('own-home'); assert.ok(Math.abs(g - Math.atan2(HEARTH.z - P.z, HEARTH.x - P.x)) < 1e-6);
    assert.ok(ctx.colliders.filter((c) => !c.off).every((c) => Number.isFinite(c.top))); const at = (a, r) => [P.x + Math.cos(a) * r, P.z + Math.sin(a) * r], p = { x: at(g, 7)[0], z: at(g, 7)[1] };
    walk(W, p, [at(g, 1.2), [b.x, b.z]]); assert.ok(Math.hypot(p.x - b.x, p.z - b.z) < 1.0, shape + ' bed'); walk(W, p, [at(g, 1.2), at(g, 6)]); assert.ok(Math.hypot(p.x - P.x, p.z - P.z) > 5.5, shape + ' way out');
    for (let k = 1; k < 12; k++) { const a = g + k * Math.PI / 6, q = { x: at(a, 6)[0], z: at(a, 6)[1] }; for (let i = 0; i < 90; i++) { q.x -= Math.cos(a) * 0.04; q.z -= Math.sin(a) * 0.04; W.resolve(q, 0.35); } assert.ok(Math.hypot(q.x - P.x, q.z - P.z) > 2.5, shape + ' wall ' + k); } }
  max = ctx.colliders.length; for (let i = 0; i < 8; i++) { home.sync(null); home.sync(state({ stage: i % 5, work: 0.7, furniture: i % 5 === 4 ? ALL : [], stored: { limestone: 9 } })); } assert.ok(ctx.colliders.length <= max + 1, 'reused');
});
test('walls rise, the roof grows, a rebuild is quick', () => {
  const { ctx } = world(), P = PLOTS[0], tris = (o) => { const t = performance.now(), B = buildOwn(ctx, {}, P, state(o)); return { t: performance.now() - t, wall: B.wall, S: B.S.tris, O: B.O.tris, P: B.P.tris, B }; }; tris({ stage: 4, furniture: ALL });
  let last = 0; for (const w of [0, 0.3, 0.6, 1]) { const b = tris({ stage: 1, work: w }); assert.ok(b.wall > last); last = b.wall; } last = 0; for (const w of [0.1, 0.4, 0.7, 1]) { const b = tris({ stage: 3, work: w }); assert.ok(b.O > last); last = b.O; }
  for (const shape in HOUSE_SHAPES) { const b = tris({ shape, stage: 4, furniture: ALL }); assert.ok(b.t < 120, b.t + ' ms'); assert.ok(b.S + b.O + b.P < 45000, 'triangles ' + (b.S + b.O + b.P)); assert.ok(b.P > 0); for (const K2 of ['S', 'O', 'P']) for (let i = 0; i < b.B[K2].nv * 3; i++) if (!Number.isFinite(b.B[K2].P[i])) assert.fail('NaN ' + K2); assert.ok(outline(shape)(1) > 2.4); }
});
test('the slab is redrawn only when the drawing changes', () => {
  const { home, baked } = world(), D = { v: 1, items: [['s', 'fox', 50, 50, 80, 0, 0]] }, s = state({ stage: 4, furniture: ['slab'] }); home.sync(state({ stage: 4 }), D); assert.equal(baked.length, 0); home.sync(s, D); home.sync(s, D); assert.equal(baked.length, 1); home.sync(s, { v: 1, items: [['b', 5, 1, 1, 50, 50]] }); home.sync(s, null); assert.deepEqual(baked.map((b) => !!b), [true, true, false]);
});
test('drive trap: cheap, walls hold, the gate is clear', () => {
  const ctx = { seed: 7, heightAt, colliders: [], interact: new Interactions() }, k = buildKite(ctx, {}, (m) => m, {}); assert.ok(k.tris < 60000, 'triangles ' + k.tris); assert.ok(k.meshes.length < 6); assert.equal(kinds(ctx), 'drive,knowledge'); assert.ok(ctx.colliders.filter((c) => c.type === 'box').every((c) => Number.isFinite(c.top)));
  const W = new ColliderWorld(ctx.colliders), c = Math.cos(K.dir), s = Math.sin(K.dir), at = (a, l) => [K.x + c * a - s * l, K.z + s * a + c * l], pt = (a, l) => ({ x: at(a, l)[0], z: at(a, l)[1] }); for (const l of [-1.9, 0, 1.9]) assert.ok(walk(W, pt(30, l * 3), [at(3, l), at(-4, l), [K.cx, K.cz]]) < 0.2, 'gate ' + l);
  for (const l of [-1, 1]) { const p = pt(40, l * 30); for (let i = 0; i < 900; i++) { p.x += s * l * 0.04; p.z -= c * l * 0.04; W.resolve(p, 0.35); } assert.ok(Math.abs(-(p.x - K.x) * s + (p.z - K.z) * c) > 12, 'arm holds'); } const d = ctx.interact.get('kite-gate'), a = at(0, 0); assert.ok(Math.hypot(d.x - a[0], d.z - a[1]) < 5); assert.ok(Math.hypot(d.x - at(0, 1.6)[0], d.z - at(0, 1.6)[1]) < 3, 'also from inside'); k.cull(0, 14); assert.ok(!k.meshes[0].visible); k.cull(K.x, K.z); assert.ok(k.meshes[0].visible);
});
