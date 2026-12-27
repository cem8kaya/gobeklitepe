// v0.4: people of the network. The companion's habits, guests who come and go by the cairn, the welcome at the edge of a settlement,
// the procession and the burying of a building. Used by people.js; the rules behind it (lines, rims) are in places.js.
import * as THREE from 'three';
import { itemMesh, createTorchFlame } from '../props/items.js';
import { HEARTH, ROAD, SITE, ENCLOSURE, KARAHAN, SAYBURC } from '../world/layout.js';
import { residentsOf } from '../data/network.js';
import { FILE, makeLine, onLine, alongLine, fileStep, rimPlaces } from './places.js';
import { mulberry32, clamp, lerp } from '../core/rng.js';
const { sin, cos, atan2, hypot, max, min } = Math, wrap = (a) => atan2(sin(a), cos(a));
/** a companion is up and about in these hours, otherwise asleep in the guest house */
export const companyTime = (h) => h >= 5.2 && h < 22.6;
/** what the player does while the companion sits down as well */
export const RESTING = new Set(['sit', 'eat', 'sleep', 'warm', 'kneel', 'knap']);
/** who comes to meet a traveller: the eldest who can speak for the place, a grown-up, a child. defs -> up to n of them */
export function welcomers(defs, n = 3) { const elder = defs.find((d) => d.role === 'storyteller') || defs.find((d) => d.age === 'elder') || defs[0], kid = defs.find((d) => d.age === 'child' && d !== elder), adult = defs.filter((d) => d !== elder && d !== kid && d.age === 'adult'), out = [elder, adult.find((d) => d.role === 'hunter') || adult[0], kid || adult.find((d) => d.role !== 'hunter')]; return out.filter(Boolean).slice(0, n); }
/** env: {ctx, scene, villagers, nav, place, hide, go(v,x,z), usable(x,z)} */
export function createGuests({ ctx, scene, villagers, nav, place, hide, usable }) {
  const Q = {}, rng = mulberry32(ctx.seed + 404); const waiting = []; let wait = 0, file = null, bury = null, meet = null, earthGeo = null, earthMat = null, clods = null;
  // ---- welcome: some come down the path, raise a hand, say a few words and lead the way
  function welcome() {
    if (meet || SITE.id === 'home' || file || bury) return []; const ids = welcomers(residentsOf(SITE.id)).map((d) => d.id), crew = ids.map((id) => villagers.find((v) => v.id === id)).filter((v) => v && !v.slot); if (!crew.length) return []; nav.sync(); const p = ctx.playerPos, line = makeLine([[HEARTH.x, HEARTH.z], ...pairs(nav.find(HEARTH.x, HEARTH.z, p.x, p.z))]);
    crew.forEach((v, i) => { if (v.inside || hypot(v.pos.x - p.x, v.pos.z - p.z) > 27) { onLine(line, max(0, line.length - 17 - i * 1.3), Q); const w = i % 2 ? 0.9 : -0.6; hide(v, false); place(v, Q.x + cos(Q.ry) * w, Q.z - sin(Q.ry) * w, Q.ry); } v.away = false; v.busy = true; v.talkT = 0; v.key = ''; v.think = 0; v.met = 0; }); meet = { crew, t: 0, phase: 'come', x: NaN, z: NaN, line }; aim(); return crew.map((v) => v.id);
  }
  /** the player has just arrived: those who will come to meet stand on the path already, a little way up. Without welcome() they go back to their day */
  function expect() { const p = ctx.playerPos; nav.sync(); const line = makeLine([[HEARTH.x, HEARTH.z], ...pairs(nav.find(HEARTH.x, HEARTH.z, p.x, p.z))]); welcomers(residentsOf(SITE.id)).forEach((d, i) => { const v = villagers.find((o) => o.id === d.id); if (!v || v.slot) return; onLine(line, max(0, line.length - 19 - i * 1.2), Q); const w = i % 2 ? 0.9 : -0.6, x = Q.x + cos(Q.ry) * w, z = Q.z - sin(Q.ry) * w; hide(v, false); place(v, x, z, Q.ry); v.errand = { key: 'await', x: v.pos.x, z: v.pos.z, ry: Q.ry, anim: 'idle', tools: v.role === 'storyteller' ? ['staff'] : null, mine: true }; v.key = ''; v.think = 0; waiting.push(v); }); wait = 14; }
  function aim() { const p = ctx.playerPos, m = meet; if (hypot(m.x - p.x, m.z - p.z) < 0.8) return; m.x = p.x; m.z = p.z; const n = m.crew.length, v0 = m.crew[0], a0 = atan2(v0.pos.x - p.x, v0.pos.z - p.z); m.crew.forEach((v, i) => { let x = 0, z = 0; for (const [da, r] of [[0, 2.5], [0.25, 2.8], [-0.25, 2.8], [0, 3.4]]) { const a = a0 + (i - (n - 1) / 2) * 0.62 + da; x = p.x + sin(a) * r; z = p.z + cos(a) * r; if (usable(x, z)) break; } v.errand = { key: 'meet' + x.toFixed(1) + z.toFixed(1), x, z, ry: atan2(p.x - x, p.z - z), anim: 'idle', tools: v.role === 'storyteller' ? ['staff'] : null, mine: true, speed: 1.55, meet: true }; v.think = 0; }); }
  function meetTick(dt) {
    const m = meet, p = ctx.playerPos; m.t += dt; if (m.phase === 'come') { aim(); const near = m.crew.filter((v) => hypot(v.pos.x - p.x, v.pos.z - p.z) < 4.2).length; for (const v of m.crew) if (!v.met && hypot(v.pos.x - p.x, v.pos.z - p.z) < 9) { v.met = 1; v.human.play('greet', 2.2); v.human.lookAt(p.x, p.y + 1.5, p.z); } if (near === m.crew.length || near && m.t > 26) { m.phase = 'talk'; m.t = 0; ctx.emit?.('people:welcome', { npcs: m.crew.map((v) => v.id) }); } else if (m.t > 60) return meetEnd(); }
    else if (m.phase === 'talk') { m.crew.forEach((v, i) => { v.human.lookAt(p.x, p.y + 1.5, p.z); if (v.path || v.human.once) return; if (i === 0 && m.t < 6.5) v.human.play(m.t < 1 ? 'thank' : 'talk', m.t < 1 ? 2.2 : 3.4); else if (v.met < 2 && m.t > 1.2 + i * 0.9) { v.met = 2; v.human.play(v.child ? 'laugh' : 'nod', v.child ? 1.8 : 1.1); } }); if (m.t > 8 || hypot(m.x - p.x, m.z - p.z) > 5) meetEnd(); }
  }
  function meetEnd() { for (const v of meet.crew) { v.errand = null; v.key = ''; v.think = 0; v.busy = false; v.human.lookFree(); } meet = null; }
  // ---- guests: they come and leave by the cairn
  const roadSide = (i) => [ROAD.x + 1.6 + i * 0.9, ROAD.z - 1.4 - i * 0.4];
  function arrive(v, onFoot) { v.visitor.stay = onFoot ? 0 : 1e9; if (onFoot) { const [x, z] = roadSide(v.visitor.i); place(v, x, z, atan2(HEARTH.x - x, HEARTH.z - z)); v.key = ''; v.think = 0; } else v.jump = true; }
  function leave(v) { const [x, z] = roadSide(v.visitor.i); v.leaving = true; v.talkT = 0; v.errand = { key: 'leave', x, z, ry: atan2(ROAD.x - x, ROAD.z - z), anim: 'idle', tools: null, mine: true, speed: 1.5 }; v.key = ''; v.think = 0; if (v.spot) v.spot.enabled = false; }
  const gone = (v) => v.leaving && (v.inside || !v.path && v.key === 'leave' && v.arrived || hypot(v.pos.x - ROAD.x, v.pos.z - ROAD.z) < 2.4);
  // ---- procession: points = the stations of the rite, the player walks in front
  const pairs = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
  function startFile(crew, points) {
    nav.sync(); const pts = [], P = points?.length ? points : [{ x: HEARTH.x, z: HEARTH.z + 6 }]; let [x, z] = [HEARTH.x, HEARTH.z]; for (const p of P) { pts.push(...pairs(nav.find(x, z, p.x, p.z))); [x, z] = [p.x, p.z]; } const line = makeLine(pts), marks = []; let s = 0; P.forEach((p, i) => { s = alongLine(line, p.x, p.z, s, i ? min(line.length, s + hypot(p.x - P[i - 1].x, p.z - P[i - 1].z) * 2.5 + 2) : line.length); marks.push(s); }); const pp = ctx.playerPos, s0 = alongLine(line, pp.x, pp.z, 0, marks[0] + 1); onLine(line, s0, Q); const start = (hypot(Q.x - pp.x, Q.z - pp.z) < 3.5 ? min(s0, marks[0]) : marks[0]) - FILE.behind;
    const order = [...crew].sort((a, b) => rankOf(a) - rankOf(b)); file = { line, marks, at: 0, crew: order, want: start, flames: [], t: 0, still: 0 };
    order.forEach((v, k) => { const m = v.file = { k, s: start - k * FILE.gap, v: 0, light: k === 0 || k === 3, rest: 0, side: k % 2 ? 0.16 : -0.16 }; onLine(line, m.s, Q); v.path = null; v.arrived = true; v.busy = true; v.key = 'gather'; v.talkT = 0; v.perch = null; v.human.seat = 0; v.human.lookFree(); v.human.setTools(!m.light && v.role === 'storyteller' ? ['staff'] : null); if (v.inside || v.away || hypot(v.pos.x - Q.x, v.pos.z - Q.z) > 5) { hide(v, false); v.away = false; place(v, Q.x, Q.z, Q.ry); }
      if (m.light && !v.child) { v.torch ||= itemMesh('torch'); v.human.setHeld(v.torch); const f = createTorchFlame(ctx); f.position.set(0, v.torch.userData.flameY ?? 0.4, 0); v.torch.add(f); file.flames.push(f); } });
  }
  const rankOf = (v) => (v.company ? -1 : v.role === 'storyteller' ? 0 : v.age === 'elder' ? 1 : v.child ? 2 : 3);
  /** the player is at (or walking to) station i: the line closes up behind */
  function processionTo(i) { if (!file) return false; file.at = clamp(Math.round(i) || 0, 0, file.marks.length - 1); return true; }
  function fileTick(dt) { const f = file, p = ctx.playerPos; f.t += dt; const goal = f.marks[f.at], s = alongLine(f.line, p.x, p.z, max(0, f.want - 4), min(f.line.length, goal + 3)); onLine(f.line, s, Q); const onIt = hypot(Q.x - p.x, Q.z - p.z) < 3; f.want = max(f.want, min(goal, onIt ? s : goal) - FILE.behind); for (const fl of f.flames) fl.update(dt); }
  /** -> {anim, speed} for somebody in the line */
  function fileMove(v, dt) {
    const m = v.file, f = file, front = m.k ? f.crew[m.k - 1].file.s : Infinity; fileStep(m, m.k ? Infinity : f.want, front, dt); onLine(f.line, m.s, Q); const tx = Q.x + cos(Q.ry) * m.side, tz = Q.z - sin(Q.ry) * m.side, dx = tx - v.pos.x, dz = tz - v.pos.z, d = hypot(dx, dz), st = min(d, max(m.v * 1.35, 1.1) * dt); const ox = v.pos.x, oz = v.pos.z; if (d > 0.01) { Q.x = ox + dx / d * st; Q.z = oz + dz / d * st; nav.world.resolve(Q, 0.24); v.pos.x = Q.x; v.pos.z = Q.z; } const sp = hypot(v.pos.x - ox, v.pos.z - oz) / max(dt, 1e-3);
    v.speed = lerp(v.speed, sp, 1 - Math.exp(-dt * 8)); const moving = v.speed > 0.18; m.rest = moving ? 0 : m.rest + dt; v.yaw += wrap((moving && d > 0.05 ? atan2(dx, dz) : Q.ry) - v.yaw) * (1 - Math.exp(-dt * 4)); const p = ctx.playerPos; if (m.k < 2) v.human.lookAt(p.x, p.y + 1.4, p.z); const R = (m.r ||= {}); R.speed = v.speed; R.anim = moving ? 'walk' : m.light && !v.child ? 'idle' : m.rest > 0.9 + m.k * 0.25 ? 'raise' : 'idle'; return R;
  }
  function endFile() { for (const f of file.flames) f.dispose(); for (const v of file.crew) { v.file = null; if (v.human.held === v.torch) v.human.setHeld(null); v.human.lookFree(); } file = null; }
  // ---- burying: baskets of earth from a heap to the rim, tipped over the wall. o: {heap: {x, z}, tips: [{x, z, yaw}]} (earthHeap and tipPoints of the building), both optional
  const near = (c) => [ENCLOSURE, KARAHAN, SAYBURC].find((b) => hypot(b.x - c.x, b.z - c.z) < 3);
  function startBury(crew, c, o = {}) {
    nav.sync(); const b = near(c) || { x: c.x, z: c.z, r: c.r || 2.6 }, R = b.rOuter ?? b.r, a0 = atan2(HEARTH.z - b.z, HEARTH.x - b.x); let h = o.heap ? { x: o.heap.x, z: o.heap.z } : null; for (let k = 0; k < 20 && !h; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.22, r = R + 5.5, x = b.x + cos(a) * r, z = b.z + sin(a) * r; if (usable(x, z) && (b.gap == null || Math.abs(wrap(a - b.gap)) > 0.35)) h = { x, z }; } h ||= { x: HEARTH.x + 6, z: HEARTH.z };
    const tips = (o.tips || []).filter((p) => usable(p.x, p.z)).map((p) => ({ x: p.x, z: p.z, ry: p.yaw ?? atan2(b.x - p.x, b.z - p.z) })), rim = [...tips, ...rimPlaces(b, h, (x, z) => usable(x, z) && tips.every((p) => hypot(p.x - x, p.z - z) > 0.9), max(3, crew.length - tips.length))].slice(0, max(3, crew.length, tips.length)); if (!rim.length) rim.push({ x: h.x, z: h.z, ry: atan2(b.x - h.x, b.z - h.z) }); bury = { crew: [...crew], b, h, rim, t: 0, tipped: 0 };
    crew.forEach((v, i) => { v.busy = true; v.talkT = 0; v.bury = { i, n: 0, t: 0, step: 'take' }; v.human.setTools(null); if (v.inside || v.away || hypot(v.pos.x - h.x, v.pos.z - h.z) > 26) { const a = i / crew.length * 6.28; hide(v, false); v.away = false; place(v, h.x + cos(a) * 2.4, h.z + sin(a) * 2.4, a); } next(v); });
  }
  function next(v) {
    const B = v.bury, h = bury.h; B.t = 0; B.n++; if (B.step === 'take') { let x = h.x, z = h.z; for (let k = 0; k < 54; k++) { const a = B.i * 1.05 + (k % 9) * 0.7, r = 1.25 + Math.floor(k / 9) * 0.45; x = h.x + cos(a) * r; z = h.z + sin(a) * r; if (usable(x, z)) break; } v.errand = { key: 'take' + B.n, x, z, ry: atan2(h.x - x, h.z - z), anim: 'gather', tools: null, mine: true, speed: 1.55 }; }
    else { const p = bury.rim[(B.i + (B.n >> 1)) % bury.rim.length]; v.errand = { key: 'tip' + B.n, ...p, anim: 'pour', tools: null, mine: true, carry: 'carry', load: 'earth', speed: 1.2 }; } v.key = ''; v.think = 0;
  }
  function basket(v) { if (!earthGeo) { earthGeo = new THREE.SphereGeometry(0.135, 10, 5, 0, 6.2832, 0, 1.5708); earthGeo.scale(1, 0.55, 1); earthMat = new THREE.MeshStandardMaterial({ color: '#6b4f38', roughness: 1 }); } if (!v.basket) { const m = itemMesh('basket'), e = new THREE.Mesh(earthGeo, earthMat); e.position.y = -0.200; e.castShadow = m.castShadow = true; m.add(e); m.userData.liftY = 0.20; m.userData.liftZ = 0.05; m.userData.earth = e; v.basket = m; } v.basket.userData.earth.visible = true; v.basket.rotation.set(0, 0, 0); return v.basket; }
  function buryTick(dt) {
    bury.t += dt; for (const v of bury.crew) { const B = v.bury; if (!B || v.path || v.key !== v.errand?.key || !v.arrived || v.talkT > 0) continue; B.t += dt;
      if (B.step === 'take') { if (B.t > 2.1 + B.i % 3 * 0.35) { v.human.setLoad(basket(v)); B.step = 'tip'; next(v); } }
      else { const m = v.basket, k = clamp((B.t - 0.7) / 0.5); m.rotation.x = 1.75 * k * (1 - clamp((B.t - 2.0) / 0.4)); if (B.t > 1.05 && m.userData.earth.visible) { m.userData.earth.visible = false; bury.tipped++; spill(v); ctx.emit?.('people:tip', { npc: v.id, x: v.pos.x + sin(v.yaw) * 0.8, z: v.pos.z + cos(v.yaw) * 0.8, n: bury.tipped }); } if (B.t > 2.4) { v.human.setLoad(null); B.step = 'take'; next(v); } } }
  }
  function endBury() { for (const v of bury.crew) { v.bury = null; v.errand = null; v.human.setLoad(null); v.key = ''; } bury = null; }
  /** clods and crumbs falling out of the basket */
  const N = 40, dummy = new THREE.Object3D(); let bits = [];
  function spill(v) { if (!clods) { clods = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.022, 0), earthMat, N); clods.name = 'clods'; clods.castShadow = false; clods.frustumCulled = false; bits = Array.from({ length: N }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1 })); scene.add(clods); } const s = sin(v.yaw), c = cos(v.yaw); let k = 0; for (const b of bits) { if (b.l > 0 || k >= 20) continue; k++; const w = (rng() - 0.5) * 0.22, f = 0.52 + rng() * 0.14; Object.assign(b, { l: 0.75 + rng() * 0.3, x: v.pos.x + s * f + c * w, y: v.pos.y + (0.86 + rng() * 0.12) * v.human.scale, z: v.pos.z + c * f - s * w, vx: s * (0.7 + rng() * 0.5), vy: -0.2 - rng() * 0.5, vz: c * (0.7 + rng() * 0.5), s: 0.6 + rng() * 1.5 }); } }
  function clodTick(dt) { if (!clods) return; let any = false; bits.forEach((b, i) => { if (b.l > 0) { any = true; b.l -= dt; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const g = ctx.heightAt(b.x, b.z) + 0.01; if (b.y < g) { b.y = g; b.vx = b.vz = b.vy = 0; } } dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(i, b.x * 3, 0); dummy.scale.setScalar(b.l > 0 ? b.s * min(1, b.l * 5) : 0); dummy.updateMatrix(); clods.setMatrixAt(i, dummy.matrix); }); clods.visible = any; clods.instanceMatrix.needsUpdate = true; }
  return {
    welcome, arrive, leave, gone, processionTo, fileMove, startFile, startBury, get filing() { return !!file; }, get burying() { return bury; }, get meeting() { return meet; },
    end() { if (file) endFile(); if (bury) endBury(); }, cancelMeet() { if (wait > 0) { wait = 0; for (const v of waiting) if (v.errand?.key === 'await') { v.errand = null; v.key = ''; } waiting.length = 0; } if (meet) meetEnd(); },
    expect, tick(dt) { if (wait > 0 && (wait -= dt) <= 0) { for (const v of waiting) if (v.errand?.key === 'await') { v.errand = null; v.key = ''; } waiting.length = 0; } if (meet) meetTick(dt); if (file) fileTick(dt); if (bury) buryTick(dt); clodTick(dt); },
    dispose() { waiting.length = 0; if (file) endFile(); if (bury) endBury(); meet = null; earthGeo?.dispose(); earthMat?.dispose(); if (clods) { scene.remove(clods); clods.geometry.dispose(); clods.dispose(); } },
  };
}
