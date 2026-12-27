// Water module without WebGL: levels, watertight mouth, interaction spots, rebuild with a second ctx.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three';
import { U } from '../src/core/shared.js';
import { Interactions } from '../src/core/interact.js';
import { heightAt, waterAt, STREAM } from '../src/world/height.js';
import * as L from '../src/world/layout.js';
import { createWater, waterSurfaceAt } from '../src/world/water.js';
const mk = () => ({ THREE, U, quality: 'medium', seed: 9500, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), renderer: { capabilities: { maxTextureSize: 4096, getMaxAnisotropy: () => 1 } }, colliders: [], interact: new Interactions(), heightAt, waterAt,
  env: { season: 'spring', day: 1, hour: 9, time: 0, wind: new THREE.Vector2(2, 1), cloud: 0.2, night: 0, dry: 0.1, snow: 0, temp: 15 } });
const ctx = mk(), w = createWater(ctx);
const same = (a, b, e = 1e-6) => (a === null || b === null ? a === b : Math.abs(a - b) < e);

test('full level equals the shared waterAt()', () => {
  w.setLevel(1); let wet = 0; for (let z = -140; z <= 215; z += 2.3) for (let x = -215; x <= 215; x += 2.3) { const a = waterAt(x, z), b = waterSurfaceAt(x, z); if (a !== null) wet++; assert.ok(same(a, b), `${x},${z}: ${a} vs ${b}`); } assert.ok(wet > 800);
});
test('drought: lake 0.9 m lower, stream shallower but wet and descending all the way', () => {
  w.setLevel(0.45); assert.ok(same(waterSurfaceAt(L.LAKE.x, L.LAKE.z), L.LAKE.level - 0.9)); let prev = 1e9;
  for (const p of STREAM) { const y = waterSurfaceAt(p.x, p.z); assert.notEqual(y, null, `dry at s=${p.s}`); assert.ok(y <= p.y + 1e-6 && y > heightAt(p.x, p.z) + 0.05); assert.ok(y <= prev + 0.02); prev = y; }
  assert.equal(waterSurfaceAt(0, 0), null); let full = 0, dry = 0; for (const p of STREAM) for (let l = -5; l <= 5; l += 0.5) { const x = p.x - p.tz * l, z = p.z + p.tx * l; if (waterAt(x, z) !== null) full++; if (waterSurfaceAt(x, z) !== null) dry++; } assert.ok(dry < full * 0.9, `${dry}/${full}`);
  w.setLevel(1);
});
test('the level eases inside a season and jumps on a season change', () => {
  w.setLevel(1); w.update(0.1, ctx); w.setLevel(0.45); const a = waterSurfaceAt(L.LAKE.x, L.LAKE.z); w.update(1, ctx); const b = waterSurfaceAt(L.LAKE.x, L.LAKE.z); assert.ok(a === 0 && b < 0 && b > -0.2); ctx.env.season = 'summer'; w.update(0.1, ctx); assert.ok(same(waterSurfaceAt(L.LAKE.x, L.LAKE.z), -0.9)); ctx.env.season = 'spring'; w.setLevel(1); w.update(0.1, ctx);
});
test('lake and stream share their border vertices at every level (no seam, no overlap)', () => {
  const s = w.meshes.stream.geometry, l = w.meshes.lake.geometry, sp = s.attributes.position, sy = s.attributes.aY, lp = l.attributes.position, ly = l.attributes.aY, key = (p, y, i) => [p.getX(i), p.getZ(i), y.getX(i), y.getY(i)].join(); const K = new Set(); for (let i = 0; i < lp.count; i++) K.add(key(lp, ly, i));
  for (let i = sp.count - 9; i < sp.count; i++) assert.ok(K.has(key(sp, sy, i)), `last row vertex ${i}`);
  const inTri = (px, pz, a, b, c) => { const d = (i, j) => (lp.getX(j) - lp.getX(i)) * (pz - lp.getZ(i)) - (lp.getZ(j) - lp.getZ(i)) * (px - lp.getX(i)); const p = d(a, b), q = d(b, c), r = d(c, a); return (p > 1e-3 && q > 1e-3 && r > 1e-3) || (p < -1e-3 && q < -1e-3 && r < -1e-3); };
  const cover = (x, z) => { let n = 0; for (let t = 0; t < l.index.count; t += 3) if (inTri(x, z, l.index.getX(t), l.index.getX(t + 1), l.index.getX(t + 2))) n++; return n; };
  const e = STREAM.at(-1); for (let d = -8; d < 9.5; d += 0.7) for (const f of [-3, 0.1, 3]) assert.equal(cover(e.x + e.tx * d - e.tz * f, e.z + e.tz * d + e.tx * f), 0, `lake under the ribbon at ${d}`);
  for (let i = 0; i < 40; i++) { const a = i * 0.7, r = 4 + i; assert.ok(cover(L.LAKE.x + Math.cos(a) * r, L.LAKE.z + Math.sin(a) * r) <= 1); } assert.equal(cover(L.LAKE.x - 5.3, L.LAKE.z + 2.1), 1);
});
test('interaction spots: stable ids, on dry ground next to water at both levels', () => {
  const ids = [...ctx.interact.map.keys()].filter((k) => k.startsWith('water:')).sort(); assert.ok(ids.length > 120 && ids.includes('water:spring'));
  for (const k of [0.45, 1]) { w.setLevel(k); ctx.env.season = k === 1 ? 'spring' : 'summer'; w.update(0.1, ctx); assert.deepEqual([...ctx.interact.map.keys()].filter((q) => q.startsWith('water:')).sort(), ids);
    for (const id of ids) { const o = ctx.interact.get(id); assert.equal(o.kind, 'water'); assert.ok(Math.abs(o.y - heightAt(o.x, o.z)) < 1e-6); let near = false; for (let a = 0; a < 6.3 && !near; a += 0.4) near = waterSurfaceAt(o.x + Math.cos(a) * o.r * 0.9, o.z + Math.sin(a) * o.r * 0.9) !== null; assert.ok(near, `${id} has no water in reach at k=${k}`); } }
});
test('a second world works after the first one', () => {
  w.setLevel(0.45); const c2 = mk(), w2 = createWater(c2); assert.ok(same(waterSurfaceAt(L.LAKE.x, L.LAKE.z), 0)); w2.setLevel(0.8); w2.update(0.016, c2); assert.ok(waterSurfaceAt(L.LAKE.x, L.LAKE.z) < -0.2);
  assert.equal(c2.interact.map.size, ctx.interact.map.size); assert.equal(c2.colliders.length, ctx.colliders.length); assert.equal(c2.scene.children.length, 4); assert.notEqual(w2.meshes.lake.material, w.meshes.lake.material);
});
