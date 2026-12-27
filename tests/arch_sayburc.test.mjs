// Sayburc: the three buildings stand within budget, one walks in by the ramps to every spot, the walls hold, the relief api is sound.
import nodeTest from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import * as L from '../src/world/layout.js'; import { heightAt } from '../src/world/height.js'; import { ColliderWorld } from '../src/core/collide.js'; import { Interactions } from '../src/core/interact.js';
import { build } from '../src/arch/sites/sayburc.js'; import { manField, MAN_BOX, FRIEZE, FIGURES } from '../src/arch/sites/say_relief.js';
const test = /arch_sayburc\.test\.mjs$/.test(process.argv[1] || '') ? nodeTest : () => {}; // arch_cakmak.test.mjs borrows the helpers below without running this file's tests
export async function make(id, build, ql = 'medium') {
  L.setLayout(id); const ctx = { seed: 9500, heightAt, colliders: [], interact: new Interactions(), quality: ql }, meshes = [], bakes = [], marks = [], m = () => new THREE.MeshBasicMaterial(), mats = { stone: m(), relief: m(), organic: m(), uGlow: { value: new Float32Array(16) } };
  const r = await build({ ctx, mats, add: (o) => (meshes.push(o), o), q: { low: ql === 'low', high: ql === 'high' }, bake: (l) => bakes.push(l), root: new THREE.Group(), breathe: async () => {}, marker: (i, x, z, a, card) => { marks.push(card); ctx.colliders.push({ type: 'circle', x, z, r: 0.2 }); ctx.interact.add({ id: 'know-' + i, kind: 'knowledge', x, z, r: 1.5, data: { card } }); } });
  for (const f of r.fires) ctx.colliders.push({ type: 'circle', x: f.x, z: f.z, r: f.size * 0.8 }); return { ctx, r, meshes, bakes, marks, mats, W: new ColliderWorld(ctx.colliders), tris: meshes.reduce((s, o) => s + o.geometry.index.count / 3, 0) };
}
/** walk in straight lines, sliding along whatever is in the way; returns what is left to the last point */
export const walk = (W, p, pts, r = 0.35) => { let left = 0; for (const [x, z] of pts) for (let i = 0; i < 3000; i++) { const dx = x - p.x, dz = z - p.z; left = Math.hypot(dx, dz); if (left < 0.1) break; const s = Math.min(left, 0.04); p.x += dx / left * s; p.z += dz / left * s; W.resolve(p, r); } return left; };
export const frame = (S) => { const c = Math.cos(S.gap), s = Math.sin(S.gap); return (al, la) => [S.x + c * al - s * la, S.z + s * al + c * la]; };
export function common(w, S, name) { // the way in and out is free, the walls are not
  for (const la of [-0.6, 0, 0.6]) { const P = frame(S), [x, z] = P(S.rampEnd + 2, la), p = { x, z }; assert.ok(walk(w.W, p, [P(S.rampEnd - 1, la), P(S.rInner - 2.2, la)]) < 0.15, `${name}: way in ${la}`); walk(w.W, p, [P(S.rampEnd + 2, la)]); assert.ok(Math.hypot(p.x - S.x, p.z - S.z) > S.rampEnd, name + ': way out'); }
  walls(w, S, name);
}
export function walls(w, S, name) {
  for (let k = 1; k < 16; k++) { const a = S.gap + 0.35 + (Math.PI * 2 - 0.7) * k / 16, p = { x: S.x + Math.cos(a) * (S.rOuter + 3), z: S.z + Math.sin(a) * (S.rOuter + 3) }; for (let i = 0; i < 200; i++) { p.x -= Math.cos(a) * 0.04; p.z -= Math.sin(a) * 0.04; w.W.resolve(p, 0.35); } assert.ok(Math.hypot(p.x - S.x, p.z - S.z) > S.rInner, `${name}: wall ${k}`); }
}
export const sound = (w) => { assert.ok(w.tris < 260000, 'triangles ' + w.tris); assert.ok(w.meshes.length < 14); for (const o of w.meshes) for (const k of ['position', 'normal']) for (const v of o.geometry.attributes[k].array) if (!Number.isFinite(v)) assert.fail('NaN in ' + o.name); for (const c of w.ctx.colliders) for (const k of Object.keys(c)) if (typeof c[k] === 'number') assert.ok(Number.isFinite(c[k]), c.type + ' ' + k); for (const f of w.r.fires) assert.ok([f.x, f.y, f.z, f.size].every(Number.isFinite) && Math.abs(f.y - heightAt(f.x, f.z)) < 0.5, f.id); };

test('Sayburc: budget, layers, cards, fires', async () => {
  const w = await make('sayburc', build, 'high'); sound(w); assert.ok(w.r.markers); assert.deepEqual(w.marks.sort(), ['saybuc_relief', 'sayburc_bench', 'sayburc_ring']); assert.ok(w.bakes.every((l) => l !== 13 && l >= 0 && l < 16)); assert.equal(new Set(w.bakes).size, w.bakes.length); assert.equal(w.r.pillars.length, 8); assert.equal(w.r.pillars.filter((p) => p.central).length, 1); for (const p of w.r.pillars) p.setGlow(0.5); assert.equal([...w.mats.uGlow.value].filter((v) => v > 0).length, 3); const low = await make('sayburc', build, 'low'); assert.ok(low.tris < w.tris);
});
test('Sayburc: ramps, walls and every spot', async () => {
  const w = await make('sayburc', build); for (const k of ['ENCLOSURE', 'KARAHAN', 'SAYBURC']) common(w, L[k], k); const P = frame(L.SAYBURC), A = w.r.api, start = () => { const [x, z] = P(L.SAYBURC.rampEnd + 1, 0); return { x, z }; };
  assert.deepEqual(A.relief.map((r) => r.id), ['bull', 'snake_man', 'leopards', 'man']); for (const s of [...A.relief, A.reliefView]) { const p = start(); assert.ok(walk(w.W, p, [P(4.5, 0), P(1, 0), [s.x, s.z]]) < 0.12, 'reach ' + (s.id || 'view')); assert.ok(Math.abs(s.y - heightAt(s.x, s.z)) < 0.05); }
  const v = A.reliefView, m = A.relief[1], to = Math.atan2(m.wx - v.x, m.wz - v.z); assert.ok(Math.abs(Math.atan2(Math.sin(to - v.yaw), Math.cos(to - v.yaw))) < 0.35, 'looks at the relief'); const b = A.relief[0], n = A.relief[3]; assert.ok(Math.hypot(b.wx - n.wx, b.wz - n.wz) > 1.9, 'spread over the bench');
  for (const s of w.ctx.interact.map.values()) { if (s.kind !== 'pillar') continue; const Q = frame(L.ENCLOSURE), [x, z] = Q(15, 0), p = { x, z }; walk(w.W, p, [Q(6, 0), Q(3, 1.6), [s.x, s.z]]); assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < s.r, s.id); } assert.equal(w.ctx.interact.get('site-relief').data.id, 'relief');
});
test('Sayburc: the figures keep apart and inside the bench front; the man is whole', () => {
  for (let i = 1; i < FIGURES.length; i++) assert.ok(FIGURES[i].x - FIGURES[i].w / 2 > FIGURES[i - 1].x + FIGURES[i - 1].w / 2 - 0.10); assert.ok(FRIEZE.L > 3.6 && FRIEZE.H >= 0.6 && FRIEZE.H <= 0.8); assert.ok(manField(0, 0.4, 0) < 0 && manField(0, 0.66, 0.03) < 0 && manField(0.07, 0.08, 0.015) < 0);
  const [lo, hi] = MAN_BOX; for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) { const u = lo[0] + (hi[0] - lo[0]) * i / 20, y = lo[1] + (hi[1] - lo[1]) * j / 20; assert.ok(manField(u, y, hi[2]) > 0, 'nothing cut off in front'); assert.ok(manField(u, hi[1], lo[2] + (hi[2] - lo[2]) * j / 20) > 0); }
});
test('home is left as it was', () => { L.setLayout('home'); assert.equal(L.SITE.id, 'home'); });
