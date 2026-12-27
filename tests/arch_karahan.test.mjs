// Karahantepe: the place builds within its budget, can be walked as intended (in by one stair, past the shafts, out by the other), and its spots are complete.
import test from 'node:test'; import assert from 'node:assert/strict';
import { setLayout, ENCLOSURE as E, KARAHAN as KA, SAYBURC as SB, QUARRY as Q, PATHS } from '../src/world/layout.js';
import { heightAt } from '../src/world/height.js';
import { build } from '../src/arch/sites/karahantepe.js';
import { ColliderWorld } from '../src/core/collide.js';
import { Interactions } from '../src/core/interact.js';
setLayout('karahantepe');
const make = async (quality) => { const ctx = { seed: 9500, heightAt, colliders: [], interact: new Interactions(), quality }, meshes = [], layers = [], cards = [], uGlow = { value: new Float32Array(16) }; const r = await build({ ctx, mats: { uGlow }, q: { low: quality === 'low', high: quality === 'high' }, add: (m) => (meshes.push(m), m), bake: (l) => layers.push(l), breathe: async () => {}, marker: (id, x, z, a, card) => cards.push(card) }); return { ctx, meshes, layers, cards, r, uGlow }; };
const W = await make('high'), walk = (w, p, pts, r = 0.35) => { let left = 0; for (const [x, z] of pts) for (let i = 0; i < 4000; i++) { const dx = x - p.x, dz = z - p.z; left = Math.hypot(dx, dz); if (left < 0.1) break; const s = Math.min(left, 0.04); p.x += dx / left * s; p.z += dz / left * s; w.resolve(p, r); } return left; }, at = (S, a, r, t = 0) => [S.x + Math.cos(a) * r - Math.sin(a) * t, S.z + Math.sin(a) * r + Math.cos(a) * t];
test('budget and sound geometry, also at low quality', async () => {
  for (const w of [W, await make('low')]) { let n = 0; for (const m of w.meshes) { n += m.geometry.index.count / 3; for (const k of ['position', 'normal']) for (const v of m.geometry.attributes[k].array) if (!Number.isFinite(v)) assert.fail('NaN in ' + m.name); } assert.ok(n < 260000, 'triangles ' + n); assert.ok(w.meshes.length < 14); } assert.ok(W.layers.every((l) => l !== 13 && l < 16)); assert.equal(new Set(W.layers).size, W.layers.length);
});
test('procession: down one stair, between the shafts, out by the other', () => {
  const w = new ColliderWorld(W.ctx.colliders), P = W.r.api.procession; assert.deepEqual(P.map((p) => p.id), ['stair', 'pillars', 'head', 'basin', 'out']); for (const p of P) assert.ok(Number.isFinite(p.yaw)); const s = at(KA, KA.gap, KA.rampEnd + 2.5), p = { x: s[0], z: s[1] };
  for (const q of P) assert.ok(walk(w, p, [[q.x, q.z]]) < 0.2, 'reaches ' + q.id); assert.ok(heightAt(P[2].x, P[2].z) < heightAt(P[0].x, P[0].z) - 1.5); const b = { x: P[4].x, z: P[4].z }; for (const q of [...P].reverse()) assert.ok(walk(w, b, [[q.x, q.z]]) < 0.2, 'and back to ' + q.id);
  for (const l of [-0.45, 0.45]) { const q = at(KA, KA.gap, KA.rampEnd + 1, l), c = { x: q[0], z: q[1] }; assert.ok(walk(w, c, [at(KA, KA.gap, -KA.rampEnd2 - 1, l)]) < 0.2, 'lane ' + l); }
});
test('walls hold, buildings can be entered through their doors', () => {
  const w = new ColliderWorld(W.ctx.colliders); for (const [S, r1, stop] of [[E, 13, 9], [KA, 9, 4.4], [SB, 7, 4]]) for (let k = 0; k < 24; k++) { const a = S.gap + k / 24 * Math.PI * 2, off = (g) => Math.abs(((a - g + 9 * Math.PI) % (2 * Math.PI)) - Math.PI); if (off(S.gap) < 0.4 || S.gap2 !== undefined && off(S.gap2) < 0.4) continue; const s = at(S, a, r1), p = { x: s[0], z: s[1] }; walk(w, p, [[S.x, S.z]]); assert.ok(Math.hypot(p.x - S.x, p.z - S.z) > stop, `wall ${S === E ? 'hall' : S === KA ? 'room' : 'house'} ${k}`); }
  const h = at(E, E.gap, 19), p = { x: h[0], z: h[1] }; assert.ok(walk(w, p, [[E.x, E.z], at(E, E.gap + Math.PI, 6.4)]) < 0.2, 'to the seated man'); const d = at(SB, SB.gap, 9), f = { x: d[0], z: d[1] }; assert.ok(walk(w, f, [at(SB, SB.gap, 3.2), at(SB, SB.gap, -0.7)]) < 0.2, 'to the face');
  const L = PATHS.find((P) => P[0][0] === -62), q = { x: -58, z: -16 }; assert.ok(walk(w, q, [[Q.x, Q.z], [-74, -48]]) < 0.2, 'through the quarry'); assert.ok(L);
});
test('spots, fires, glow', () => {
  const I = [...W.ctx.interact.map.values()]; assert.equal(I.filter((s) => s.kind === 'siterite' && s.data.id === 'procession').length, 1); const cards = [...W.cards, ...I.filter((s) => s.kind === 'knowledge').map((s) => s.data.card)]; for (const c of ['karahan_hall', 'karahan_pillars', 'karahan_head', 'karahan_statue', 'face_pillar']) assert.ok(cards.includes(c), c);
  for (const f of W.r.fires) { for (const k of 'xyz') assert.ok(Number.isFinite(f[k])); assert.ok(f.y > heightAt(f.x, f.z) - 0.1); } assert.ok(W.r.markers); assert.equal(W.r.pillars.filter((p) => !p.central).length, 10); for (const p of W.r.pillars) { p.setGlow(1); p.setGlow(0); } assert.ok(W.uGlow.value.every((v) => v === 0));
});
