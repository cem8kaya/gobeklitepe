// Pure parts of the people module: job places, trip timing, free places, following children, schedule.   node --test tests/people.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { WORK, jobPlace, choosePlace, freeSpot, woodPlace, streamPlace, jobHours, leaveAt, roundFits, pathLength, followStep, followPoint, followTime, clearDoorway, besideDoor, freeHand, FOLLOW, HUNT_EXIT, HIDE_R, SPEED } from '../src/people/jobs.js';
import { plan, SEATS, SEAT_OF, spot } from '../src/people/schedule.js';
import { Nav } from '../src/people/nav.js';
import { VILLAGER_DEFS } from '../src/people/villagers.js';
import { JOBS } from '../src/data/community.js';
import { HEARTH, HOUSES, STATIONS, ZONES, QUARRY } from '../src/world/layout.js';
import { heightAt, waterAt } from '../src/world/height.js';
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), depth = (x, z) => (waterAt(x, z) ?? -9) - heightAt(x, z), yes = () => true;

test('every job has a place, a look and somewhere to bring the result', () => {
  for (const [id, j] of Object.entries(JOBS)) { const W = WORK[j.place]; assert.ok(W, id); assert.ok(W.anim); const p = jobPlace(j.place, 0, { depth }); assert.ok(Number.isFinite(p.x + p.z + p.ry), id); if (W.load) assert.ok(STATIONS[W.drop], id); assert.equal(jobHours(id), j.hours); }
  assert.equal(WORK.stream.drop, 'trough'); assert.equal(WORK.wood.drop, 'storage');
});
test('job places lie where the module guide puts them', () => {
  const w = woodPlace(null), d = D(w, HEARTH); assert.ok(d > 35 && d < 120, 'woodland edge ' + d);
  const near = woodPlace([{ x: 60, z: 40 }, { x: 5, z: 20 }, { x: 90, z: 50 }]); assert.ok(D(near, { x: 60, z: 40 }) < 1, 'nearest fallen wood outside the village');
  for (let k = 0; k < 5; k++) { const s = streamPlace(depth, k); assert.ok(depth(s.x, s.z) <= 0.02, 'dry feet'); assert.ok(depth(s.x, s.z + 1.2) > 0, 'water within reach'); assert.ok(D(s, { x: 10, z: 112 }) < 6); }
  assert.ok(D(jobPlace('field', 0), ZONES.einkorn[1]) < ZONES.einkorn[1].r); assert.ok(D(jobPlace('quarry', 1), QUARRY) < 5);
  assert.ok(D(HUNT_EXIT, HEARTH) > HIDE_R && HUNT_EXIT.z < HEARTH.z, 'hunters leave to the north');
});
test('two people never get the same place', () => {
  for (const j of Object.values(JOBS)) { const taken = []; for (let i = 0; i < 6; i++) { const p = choosePlace(j.place, taken, yes, { depth }, 2, j.place === 'stream' ? 5 : 3); for (const t of taken) assert.ok(D(t, p) >= 0.799, `${j.place} ${i}`); taken.push({ x: p.x, z: p.z }); } }
  const g = spot('knap', 0), q = freeSpot(g, [g], (x) => x < g.x); assert.ok(q.x < g.x && D(q, g) >= 0.8); assert.equal(freeSpot(g, [], yes), g);
});
test('the way back starts early enough', () => {
  const until = 14, l = leaveAt(until, 100, SPEED.back); assert.ok(l < until && until - l < 2); assert.ok((until - l) * 45 >= 100 / SPEED.back);
  assert.equal(roundFits(10, 13, 40), true); assert.equal(roundFits(12.8, 13, 40), false); assert.equal(pathLength(0, 0, [3, 4, 3, 10]), 11);
});
test('following: keeps its distance, runs to catch up, sneaks, waits at water, gives up', () => {
  const s = { d: 2, pv: 0, moving: false, sneak: false, depth: -1, hour: 10, night: 0 }, f = (o) => followStep({ ...s, ...o });
  assert.equal(f({}).act, 'stay'); assert.equal(f({ d: 2.8 }).act, 'stay', 'no fidgeting when the player stands'); assert.equal(f({ d: 2.8, pv: 2.5 }).act, 'go'); assert.ok(f({ d: 9, pv: 2.5 }).speed > 4, 'runs'); assert.ok(f({ d: 30, pv: 6 }).speed <= FOLLOW.max);
  const q = f({ d: 5, pv: 1.2, sneak: true }); assert.ok(q.sneak && q.speed <= 1.5); assert.equal(f({ d: 6, depth: 0.4 }).act, 'wait'); assert.equal(f({ d: 61 }).act, 'stop'); assert.equal(f({ hour: 22 }).act, 'stop'); assert.equal(f({ night: 0.9 }).act, 'stop'); assert.equal(followTime(12, 0), true);
});
test('following: the walk settles 2-3 m from the player', () => {
  let x = 0, z = -12, v = 0; const p = { x: 0, z: 0 }, dt = 0.05; let last = 0;
  for (let t = 0; t < 40; t += dt) { const pv = t < 20 ? 2.5 : 0; p.z += pv * dt; const o = followPoint(p.x, p.z, 0, 1), d = Math.hypot(p.x - x, p.z - z), a = followStep({ d, pv, moving: v > 0.25, depth: -1, hour: 10, night: 0 }); v = a.act === 'go' ? a.speed : 0; const l = Math.hypot(o[0] - x, o[1] - z) || 1, m = Math.min(l, v * dt); x += (o[0] - x) / l * m; z += (o[1] - z) / l * m; last = d; if (t > 12 && t < 20) assert.ok(d > 1.9 && d < 3.4, 'walking ' + d); }
  assert.ok(last > 1.9 && last < 3.2, 'standing ' + last); const o = followPoint(0, 0, 0, 1); assert.ok(o[1] < 0, 'behind'); assert.ok(Math.hypot(...o) > 2 && Math.hypot(...o) < 3);
});
test('nobody waits in a doorway', () => {
  for (const h of HOUSES) { const x = h.x + Math.cos(h.gap) * (h.r + 0.4), z = h.z + Math.sin(h.gap) * (h.r + 0.4), q = clearDoorway(x, z); assert.ok(q, h.id); assert.equal(clearDoorway(q[0], q[1]), null, h.id); for (const s of [1, -1]) { const b = besideDoor(h, s); assert.equal(clearDoorway(b[0], b[1]), null, h.id); assert.ok(Math.hypot(b[0] - h.x, b[1] - h.z) > h.r + 0.6); } }
  assert.equal(clearDoorway(HEARTH.x, HEARTH.z + 5), null);
});
test('which hand can wave', () => { assert.equal(freeHand([]), 1); assert.equal(freeHand(['spear']), 0); assert.equal(freeHand(['core', 'hammer']), -1); assert.equal(freeHand(['basket', 'grain']), -1); assert.equal(freeHand(['basket']), 1); });
test('evening seats: log and stone seats around the hearth, one person each', () => {
  assert.ok(SEATS.length >= 8); const used = Object.values(SEAT_OF); assert.equal(new Set(used).size, used.length); for (const k of used) assert.ok(SEATS[k], 'seat ' + k);
  for (const s of SEATS) { assert.ok(s.h > 0.25 && s.h < 0.5); assert.ok(Math.abs(D(s, HEARTH) - 8.1) < 0.6); assert.ok(D({ x: s.fx, z: s.fz }, HEARTH) < D(s, HEARTH)); }
  const env = { temp: 18, season: 'spring', rain: 0, snowfall: 0, storm: 0 }, P = VILLAGER_DEFS.map((d) => plan(d, 20, 0, env)); assert.equal(P.filter((p) => p.perch).length, used.length); for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) { const a = P[i].perch || P[i], b = P[j].perch || P[j]; if (!P[i].home && !P[j].home) assert.ok(D(a, b) > 0.75, i + ' ' + j); }
  assert.ok(VILLAGER_DEFS.every((d) => !plan(d, 19, 0, { ...env, temp: -2, season: 'winter' }).perch), 'close to the fire in the cold');
});
test('paths go around walls and reach places outside the grid', () => {
  const ctx = { colliders: [{ type: 'ring', x: 0, z: 0, r0: 5, r1: 6, gap: Math.PI / 2, gapHalf: 1.6 }], heightAt: () => 0, waterAt: () => null }, nav = new Nav(ctx), p = nav.find(0, -20, 0, 0); assert.deepEqual(p.slice(-2), [0, 0]);
  let x = 0, z = -20; const pts = [[x, z]]; for (let i = 0; i < p.length; i += 2) { const n = Math.ceil(Math.hypot(p[i] - x, p[i + 1] - z) / 0.2) || 1; for (let k = 1; k <= n; k++) pts.push([x + (p[i] - x) * k / n, z + (p[i + 1] - z) * k / n]); x = p[i]; z = p[i + 1]; }
  for (const [a, b] of pts) { const r = Math.hypot(a, b); if (r > 4.95 && r < 6.05) assert.ok(b > 0 && Math.abs(a) < 1.6, `through the wall at ${a},${b}`); }
  assert.equal(nav.clear(0, -20, 0, 0), false); assert.equal(nav.clear(0, 20, 0, 0), true); assert.equal(nav.open(5.5, 0), false); const q = nav.find(20, 0, HUNT_EXIT.x, HUNT_EXIT.z); assert.deepEqual(q.slice(-2), [HUNT_EXIT.x, HUNT_EXIT.z]); assert.ok(q.length > 20);
});

// ---------------------------------------------------------------- v0.3: building site, beaters, archers
import { plotPlace, buildLook, heapOf, BUILD_LOOK } from '../src/people/jobs.js'; import { beatSlots, archerSlots, beatStep, pickBeaters, BEAT } from '../src/people/beat.js'; import { toKite, fromKite, halfWidth, inPen, MOUTH, PEN_A } from '../src/fauna/drive.js'; import { PLOTS, KITE } from '../src/world/layout.js'; import { HOUSE_STAGES } from '../src/data/craftwork.js';
test('building: every stage has its own work, material comes from a heap on the village side, places go around the house', () => {
  assert.equal(BUILD_LOOK.length, HOUSE_STAGES.length); assert.deepEqual(BUILD_LOOK.map((b) => b.anim), ['strike', 'stack', 'lash', 'thatch']); assert.equal(buildLook(9).anim, 'thatch'); assert.equal(buildLook(undefined).anim, 'stack');
  for (const P of PLOTS) { const h = heapOf(P); assert.ok(D(h, HEARTH) < D(P, HEARTH)); assert.ok(D(h, P) > 5 && D(h, P) < 8); for (let k = 0; k < 8; k++) { const p = plotPlace(P, 1, k, 4); if (k % 2) { assert.equal(p.anim, 'stack'); assert.equal(p.load, 'limestone'); assert.ok(D(p, P) > 3 && D(p, P) < 4.5); } else { assert.equal(p.anim, 'gather'); assert.ok(D(p, h) < 1.2); } const t = k % 2 ? P : h; assert.ok(Math.abs(Math.sin(p.ry - Math.atan2(t.x - p.x, t.z - p.z))) < 1e-6, 'faces the work'); } assert.ok(D(plotPlace(P, 1, 1), plotPlace(P, 1, 3)) > 2, 'moves on'); }
  const a = jobPlace('plot', 0, {}), b = jobPlace('plot', 0, { plot: PLOTS[2], stage: 3 }); assert.ok(D(a, PLOTS[0]) < 5, 'first plot by default'); assert.ok(D(b, PLOTS[2]) < 5 && b.anim === 'thatch');
});
test('beaters: hunters first, no children, four to six', () => { const V = VILLAGER_DEFS, c = pickBeaters(V); assert.equal(c.length, 5); assert.deepEqual(c.slice(0, 2).map((v) => v.role), ['hunter', 'hunter']); assert.ok(c.every((v) => v.age === 'adult')); const d = pickBeaters(V, ['v7', 'v11']); assert.equal(d[0].id, 'v7'); assert.ok(d.every((v) => v.age !== 'child')); const busy = pickBeaters(V, [], (v) => ['v1', 'v8', 'v9', 'v10'].includes(v.id)); assert.equal(busy.length, 4, 'elders help when few are free'); });
test('beaters stand in a crescent on the side away from the gate, inside the arms, with room for the player', () => { for (const n of [4, 5, 6]) for (const [a, l] of [[110, 5], [70, -10], [40, 6], [15, 0]]) { const h = fromKite(a, l), S = beatSlots(n, h); assert.equal(S.length, n); S.forEach((s, i) => { const q = toKite(s.x, s.z); assert.ok(q.a > a - 7, 'not in front'); if (q.a < MOUTH) assert.ok(Math.abs(q.l) < halfWidth(q.a) - 0.5, 'inside the arms'); for (let j = 0; j < i; j++) assert.ok(D(s, S[j]) > 1.8, `${n} ${a} ${i} ${j} ${D(s, S[j])}`); }); const me = fromKite(a + 18, l * (1 + 18 / (a + 3))); if (a > 60) assert.ok(S.every((s) => D(s, me) > 6), 'the middle stays free'); } });
test('beaters walk and trot, give way to the player; archers fill the gate', () => {
  const h = fromKite(100, 0), S = beatSlots(5, h).map((s) => ({ ...s })), B = beatSlots(5, h, BEAT.start).map((s) => ({ x: s.x, z: s.z, yaw: s.ry, speed: 0 })), p = { x: S[0].x, z: S[0].z }; let top = 0; for (let t = 0; t < 20; t += 0.05) for (let i = 0; i < 5; i++) { beatStep(B[i], S[i], B, p, 0.05); top = Math.max(top, B[i].speed); assert.ok(D(B[i], p) > 0.79); } assert.ok(top > 2 && top <= BEAT.trot + 1e-9); assert.ok(D(B[0], p) > 1.4, 'makes room ' + D(B[0], p)); for (let i = 1; i < 5; i++) assert.ok(D(B[i], S[i]) < 1.5, 'arrives ' + D(B[i], S[i]));
  const G = archerSlots(5).map((s) => ({ ...s })), W = G.map((s, i) => { const q = fromKite(22 + i * 2, (i - 2) * 2); return { x: q.x, z: q.z, yaw: 0, speed: 0 }; }), far = { x: 0, z: 0 }; for (let t = 0; t < 20; t += 0.05) W.forEach((b, i) => beatStep(b, G[i], W, far, 0.05, 4.6, 1.05)); W.forEach((b, i) => assert.ok(D(b, G[i]) < 1.1 && b.speed < 0.3, `archer ${i} stands ${D(b, G[i])} ${b.speed}`));
  const A = archerSlots(6), c = { x: KITE.cx, z: KITE.cz }; A.forEach((s, i) => { const q = toKite(s.x, s.z); assert.ok(q.a > 0 && q.a < 4 && Math.abs(q.l) < KITE.gateHalf - 0.3); assert.ok(!inPen(q.a, q.l)); assert.ok(Math.cos(s.ry - Math.atan2(c.x - s.x, c.z - s.z)) > 0.999); for (let j = 0; j < i; j++) assert.ok(D(s, A[j]) > 1.1); }); assert.ok(PEN_A < 0);
});
