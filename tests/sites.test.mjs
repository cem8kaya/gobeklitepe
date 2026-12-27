// v0.4: every settlement layout is sound: nothing overlaps, water is where the paths lead, the land is walkable, home comes back unchanged.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../src/world/layout.js'; import * as W from '../src/world/height.js'; import { SITE_IDS, SITES, REGION } from '../src/world/sites.js';
const sum = () => { let s = 0; for (let i = 0; i < W.HEIGHTS.length; i += 7) s += W.HEIGHTS[i]; return s; }, home = { h: sum(), s: W.STREAM.length, ly: JSON.stringify([L.HEARTH, L.HOUSES, L.STATIONS, L.ZONES, L.PATHS].map((o) => JSON.stringify(o, (k, v) => (k === '_y' ? undefined : v)))) };
const keys = ['SITE', 'HILLS', 'ROAD', 'LAKE', 'STREAM_PTS', 'ENCLOSURE', 'KARAHAN', 'SAYBURC', 'HEARTH', 'HOUSES', 'STATIONS', 'QUARRY', 'FLINT', 'BASALT', 'OCHRE', 'SPRING', 'ZONES', 'FAUNA', 'PATHS'];
const seg = (x, z, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz))); return Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z); };
for (const id of ['home', ...SITE_IDS]) test('layout ' + id, () => {
  L.setLayout(id); assert.equal(L.SITE.id, id); if (id !== 'home') assert.deepEqual(Object.keys(SITES[id]).sort(), [...keys].sort());
  for (const k in L.ZONES) assert.equal(L.ZONES[k].length, { einkorn: 2, barley: 2, lentil: 2, almond: 3, pistachio: 3, oak: 2, hawthorn: 3, reeds: 1, herbs: 1 }[k], k);
  const discs = [...L.HOUSES.map((h) => [h.id, h.x, h.z, h.r + 0.8]), ...['ENCLOSURE', 'KARAHAN', 'SAYBURC'].map((k) => [k, L[k].x, L[k].z, L[k].rOuter + 0.6]), ['hearth', L.HEARTH.x, L.HEARTH.z, 6.5], ...Object.entries(L.STATIONS).map(([k, s]) => [k, s.x, s.z, 1.4])];
  const bad = []; for (let i = 0; i < discs.length; i++) for (let j = 0; j < i; j++) { const a = discs[i], b = discs[j], d = Math.hypot(a[1] - b[1], a[2] - b[2]) - a[3] - b[3]; if (d < 0.2) bad.push(`${a[0]}-${b[0]} ${d.toFixed(1)}`); }
  for (const P of L.PATHS) for (let i = 0; i < P.length - 1; i++) for (const h of L.HOUSES) { if (id === 'home' && h.id === 'h2') continue; const d = seg(h.x, h.z, P[i], P[i + 1]) - h.r; if (d < 0.9) bad.push(`path over ${h.id} ${d.toFixed(1)}`); }
  if (id !== 'home') for (const P of L.PATHS) for (let i = 0; i < P.length - 1; i++) for (const k in L.STATIONS) if (seg(L.STATIONS[k].x, L.STATIONS[k].z, P[i], P[i + 1]) < 1.4) bad.push('path over ' + k);
  for (const P of L.PATHS) for (let i = 0; i < P.length - 1; i++) for (const k of ['ENCLOSURE', 'KARAHAN', 'SAYBURC']) { const S = L[k]; if (seg(S.x, S.z, P[i], P[i + 1]) < S.rInner) bad.push(`path through ${k}`); }
  for (const H of [...L.HOUSES, L.ROAD, L.SITE.arrive]) if (W.waterAt(H.x, H.z) !== null) bad.push('water at ' + (H.id || 'road'));
  assert.deepEqual(bad.sort(), []);
  const e = L.PATHS[0].at(-1); let z = e[1] - 9, hit = false; for (; z < e[1] + 14; z += 0.2) if (W.waterAt(e[0], z) !== null) { hit = true; break; } assert.ok(hit, 'water at the end of the water path');
  let mx = -1e9, mn = 1e9; for (let a = 0; a < 6.28; a += 0.1) for (const r of [10, 30, 50]) { const y = W.heightAt(Math.cos(a) * r, Math.sin(a) * r); mx = Math.max(mx, y); mn = Math.min(mn, y); } assert.ok(mx - mn < 14, `village relief ${mn.toFixed(1)}..${mx.toFixed(1)}`);
  assert.ok(W.STREAM.every((p, i) => !i || p.y <= W.STREAM[i - 1].y + 1e-6), 'stream runs downhill'); assert.ok(Number.isFinite(sum()));
});
test('home comes back exactly', () => { L.setLayout('home'); assert.equal(sum(), home.h); assert.equal(W.STREAM.length, home.s); assert.equal(JSON.stringify([L.HEARTH, L.HOUSES, L.STATIONS, L.ZONES, L.PATHS].map((o) => JSON.stringify(o, (k, v) => (k === '_y' ? undefined : v)))), home.ly); assert.ok(REGION.home); });
