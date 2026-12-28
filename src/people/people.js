// People of the settlement: the player's body and those who live here (twelve at home, six elsewhere) with a daily round, gatherings and conversation; companion and guests of v0.4: guests.js.
import * as THREE from 'three';
import { HEARTH, HOUSES, ENCLOSURE, QUARRY, PLOTS, PATHS, SITE, ringSocket } from '../world/layout.js';
import { RESIDENTS, residentsOf } from '../data/network.js';
import { VILLAGER_DEFS } from './villagers.js';
import { PLAYER_LOOK, HEIR_LOOKS, lookOf } from './looks.js';
import { Human, grow } from './human.js';
import { simplifierReady } from './builder.js';
import { plan, guestPlan, TICK, spot, seat } from './schedule.js';
import { survey, guestMat } from './places.js';
import { createGuests, companyTime, RESTING } from './guests.js';
import { WORK, SPEED, HIDE_R, jobHours, choosePlace, jobPlace, freeSpot, pathLength, leaveAt, roundFits, followStep, followPoint, followTime, clearDoorway, besideDoor, freeHand, plotPlace, buildLook, heapOf } from './jobs.js';
import { createHunt } from './hunt.js';
import { JOBS } from '../data/community.js';
import { itemMesh } from '../props/items.js';
import { Nav } from './nav.js';
import { mulberry32, clamp, lerp } from '../core/rng.js';
export { VILLAGER_DEFS };
const TAU = Math.PI * 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), HS = 45, LOWS = new Set(['sit', 'eat', 'kneel', 'knap', 'grind', 'scrape', 'gather']), HANDHELD = ['core', 'hammer', 'chisel', 'handstone', 'scraper', 'food'];
/** gestures and how long they take, seconds */
const REACT = { greet: 1.7, give: 1.7, take: 1.6, thank: 2.0, refuse: 1.8, laugh: 2.0, nod: 1.0 };
class Villager {
  constructor(def, human, i, ctx) { this.id = def.id; this.def = def; this.name = def.name; this.role = def.role; this.age = def.age; this.human = human; this.pos = human.root.position; this.i = i; this.busy = false; this.yaw = 0; this.speed = 0; this.path = null; this.pi = 0; this.plan = null; this.key = ''; this.tick = i * 3; this.tickT = i * 2.3; this.think = i * 0.11; this.inside = false; this.talkT = 0; this.talkYaw = 0; this.house = HOUSES.find((h) => h.id === def.house) || HOUSES[1]; this.acc = 0; this.skip = i % 4; this.stuck = 0; this.arrived = false; this.gest = 3 + i; this.slot = null; this.child = def.age === 'child'; this.tier = 0; this.job = null; this.follow = false; this.lesson = null; this.away = false; this.goal = null; this.maxSpeed = 0; this.perch = null; this.perchT = 0; this.greetT = 4 + i * 1.7; this.lookT = 0; this.fT = 0; this.side = i % 2 ? 1 : -1; this.wait = 0; this.beat = null; this.company = false; this.visitor = null; this.leaving = false; this.errand = null; this.file = null; this.bury = null; this.rest = null; this.still = 0; this.asleep = false; this.aside = 0;
    this.spot = ctx.interact?.add({ id: 'npc-' + def.id, kind: 'npc', x: 0, z: 0, y: 0, r: 2.1, pri: 0.15, data: { id: def.id } }) || null; }
  /** stop and turn to a point for some seconds (conversation) */
  faceTo(x, z, seconds = 4) { this.talkYaw = Math.atan2(x - this.pos.x, z - this.pos.z); this.talkT = seconds; this.tx = x; this.tz = z; }
  door(out) { const h = this.house, r = h.r + out; return [h.x + Math.cos(h.gap) * r, h.z + Math.sin(h.gap) * r]; }
}
export async function createPeople(ctx) {
  await simplifierReady; const scene = ctx.scene, rng = mulberry32(ctx.seed + 71), yieldNow = () => new Promise((r) => setTimeout(r)); let q = ctx.quality === 'low' ? 0.72 : 1;
  const player = new Human({ ...(HEIR_LOOKS[ctx.line?.heir] || PLAYER_LOOK), detail: q }); scene.add(player.root); player.root.position.copy(ctx.playerPos); const villagers = [];
  const abroad = SITE.id !== 'home', cast = abroad ? residentsOf(SITE.id) : VILLAGER_DEFS, look1 = (d) => ({ id: d.id, sex: d.sex, age: d.age, ...lookOf(d.id, ctx.line?.gen), detail: (d.age === 'child' ? 0.8 : 0.9) * q });
  for (let i = 0; i < cast.length; i++) { const d = cast[i]; await yieldNow(); const h = new Human(look1(d)); scene.add(h.root); villagers.push(new Villager(d, h, i, ctx)); }
  const nav = new Nav(ctx), P = { x: 0, z: 0 }; let seq = cast.length, W = null, wn = -1, settled = 0, waited = !abroad; const queue = [];
  /** what stands here: looked at again when colliders were added */
  const here = () => { if (!W || wn !== nav.n) { nav.sync(); wn = nav.n; W = survey(ctx, usable); } return W; }, usable = (x, z) => nav.usable(x, z, 0.3);
  // ---- people who join later (companion, guests) are made in small steps, one per frame
  function join(def, then) { queue.push({ def, then, it: grow(look1(def)) }); }
  function buildStep() { const j = queue[0], r = j.it.next(); if (!r.done) return; queue.shift(); const h = new Human(look1(j.def), r.value), v = new Villager(j.def, h, seq++, ctx); scene.add(h.root); villagers.push(v); byId.set(v.id, v); j.then(v); ctx.emit?.('people:join', { npc: v.id, as: v.company ? 'company' : 'visitor' }); }
  function part(v) { const i = villagers.indexOf(v); if (i < 0) return; villagers.splice(i, 1); byId.delete(v.id); v.bow?.geometry.dispose(); v.human.dispose(); scene.remove(v.human.root); ctx.interact?.remove('npc-' + v.id); ctx.emit?.('people:leave', { npc: v.id }); } let gather = null, lastHour = null, searches = 0, first = true;
  // ropes for hauling (one mesh, two lines)
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#a08758', roughness: 0.95 }), RN = 34, RS = 5, rg = new THREE.BufferGeometry(), rp = new Float32Array(2 * RN * RS * 3), ri = []; for (let k = 0; k < 2; k++) for (let j = 0; j < RN - 1; j++) for (let i = 0; i < RS; i++) { const o = k * RN * RS, a = o + j * RS + i, b = o + j * RS + (i + 1) % RS, c = a + RS, d = b + RS; ri.push(a, b, c, b, d, c); } rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(rp.length), 3)); rg.setIndex(ri); const rope = new THREE.Mesh(rg, ropeMat); rope.visible = false; rope.castShadow = true; rope.frustumCulled = false; scene.add(rope);
  function layRope(lines) { const nr = rg.attributes.normal.array; lines.forEach((pts, k) => { for (let j = 0; j < RN; j++) { const f = j / (RN - 1) * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(f)), u = f - a, p = [0, 1, 2].map((q2) => lerp(pts[a][q2], pts[a + 1][q2], u)), t = [0, 1, 2].map((q2) => pts[a + 1][q2] - pts[a][q2]), l = Math.hypot(t[0], t[2]) || 1, sx = t[2] / l, sz = -t[0] / l; for (let i = 0; i < RS; i++) { const an = i / RS * TAU, c = Math.cos(an), s = Math.sin(an), o = (k * RN * RS + j * RS + i) * 3; rp[o] = p[0] + sx * c * 0.016; rp[o + 1] = p[1] + s * 0.016; rp[o + 2] = p[2] + sz * c * 0.016; nr[o] = sx * c; nr[o + 1] = s; nr[o + 2] = sz * c; } } }); rg.attributes.position.needsUpdate = rg.attributes.normal.needsUpdate = true; }
  function place(v, x, z, yaw) { P.x = x; P.z = z; nav.world.resolve(P, 0.3); v.pos.set(P.x, ctx.heightAt(P.x, P.z), P.z); v.yaw = yaw; v.human.root.rotation.y = yaw; v.human.last.set(NaN, 0, 0); v.speed = 0; v.path = null; v.arrived = true; v.perchT = 0; v.perch = null; v.human.seat = 0; }
  function hide(v, on) { v.inside = on; v.human.visible = !on; if (v.spot) v.spot.enabled = !on; if (on) v.goal = null; }
  // ---- places: nobody plans to stand where somebody else stands or is going to stand
  const taken = []; function others(v) { taken.length = 0; for (const o of villagers) { if (o === v || o.inside || o.away || o.stale) continue; const g = o.slot || o.goal; if (g) taken.push(g); if (!o.path || !g) taken.push(o.pos); } return taken; }
  const open = (x, z) => nav.usable(x, z, 0.28);
  function claim(v, p) { const T = others(v); if (p.st && !T.every((t) => Math.hypot(t.x - p.x, t.z - p.z) >= 0.8)) for (let k = 0; k < 3; k++) { const q = spot(p.st, k); if (T.every((t) => Math.hypot(t.x - q.x, t.z - q.z) >= 0.8)) { v.goal = { x: q.x, z: q.z }; return { ...p, ...q, perch: null }; } } const at = p.perch || p, fits = p.perch || p.st || open(p.x, p.z); let q = fits && T.every((t) => Math.hypot(t.x - at.x, t.z - at.z) >= 0.8) ? p : freeSpot(p, T, open); if (q === p && !fits) q = { ...p, ...freeSpot(seat((v.i * 5) % 12), T, open), perch: null, anim: 'sit', tools: null }; // no way to get there: sit by the fire
    v.goal = q.perch ? { x: q.perch.x, z: q.perch.z } : { x: q.x, z: q.z }; return q; }
  // ---- gatherings
  function slots(mode, c, crew) { const n = crew.length, S = [];
    if (mode === 'haul') { const up = !abroad && Math.hypot(c.x - ENCLOSURE.x, c.z - ENCLOSURE.z) < 14, L = up ? ringSocket(ENCLOSURE.emptySocket) : abroad && Math.hypot(c.x - QUARRY.x, c.z - QUARRY.z) > 30 ? { x: c.x - 9, z: c.z - 4 } : QUARRY; let hx = up ? L.x - c.x : c.x - L.x, hz = up ? L.z - c.z : c.z - L.z; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l; const px = -hz, pz = hx, ry = Math.atan2(hx, hz), lines = [[], []]; let k = 0, kid = 0; // px,pz = right-hand side seen from above
      for (const v of crew) { if (v.child) { const s = kid++ ? 1 : -1; S.push({ x: c.x + px * s * 3.4 + hx * 0.5, z: c.z + pz * s * 3.4 + hz * 0.5, ry: Math.atan2(-px * s, -pz * s), anim: 'raise' }); continue; } const row = k % 2, j = Math.floor(k / 2); k++; const s = row ? 1 : -1, off = up ? 1.35 : 0.95, a = up ? -(1.7 + j * 1.05) : -0.6 + j * 1.3, x = c.x + px * s * off + hx * a, z = c.z + pz * s * off + hz * a; S.push({ x, z, ry, anim: 'haul', back: up }); const k2 = v.human.scale; lines[row].push(up ? [x + hx * 0.42, ctx.heightAt(x, z) + 1.03 * k2, z + hz * 0.42] : [x + px * 0.13 * k2 + hx * 0.40 * k2, ctx.heightAt(x, z) + 1.23 * k2, z + pz * 0.13 * k2 + hz * 0.40 * k2]); }
      for (let r = 0; r < 2; r++) { const s = r ? 1 : -1, ln = lines[r]; if (up) ln.reverse().push([L.x + px * s * 0.25, ctx.heightAt(L.x, L.z) + 3.1, L.z + pz * s * 0.25]); else { ln.unshift([L.x + hx * 2.2 + px * s * 0.5, ctx.heightAt(L.x + hx * 2.2, L.z + hz * 2.2) + 0.35, L.z + hz * 2.2 + pz * s * 0.5]); const e = ln[ln.length - 1]; ln.push([e[0] + hx * 0.20, e[1] - 0.20, e[2] + hz * 0.20], [e[0] + hx * 0.24, e[1] - 0.75, e[2] + hz * 0.24]); } } layRope(lines); return S; }
    const view = here().relief && mode === 'sit' && Math.hypot(c.x - HEARTH.x, c.z - HEARTH.z) > 9 ? W.view : null; if (view != null) { const s = Math.sin(view), k = Math.cos(view), T = []; for (const [a, b] of [[1.15, -0.4], [-1.15, -0.4], [0.62, -1.5], [-0.62, -1.5], [2.0, -1.1], [-2.0, -1.1], [0, -2.5], [1.6, -2.2]].slice(0, n)) { const p = freeSpot({ x: c.x + s * b + k * a, z: c.z + k * b - s * a, ry: view }, T, open); T.push(p); S.push({ x: p.x, z: p.z, ry: view, anim: 'sit' }); } return S; } // in front of the relief everybody looks at the wall
    const story = mode === 'story' || mode === 'sit', r = c.r || (mode === 'dance' ? 4.1 : story ? 3.0 : 4.4), gap = 0.62, a0 = Math.atan2(ctx.playerPos.z - c.z, ctx.playerPos.x - c.x), near = Math.hypot(ctx.playerPos.x - c.x, ctx.playerPos.z - c.z) < r + 3, base = story ? 0.39 : near ? a0 : Math.PI / 2; // leave the player's place free
    for (let i = 0; i < n; i++) { const a = base + gap + (TAU - 2 * gap) * i / Math.max(1, n - 1), rr = story ? r + (i % 2) * 0.55 : r; S.push({ x: c.x + Math.cos(a) * rr, z: c.z + Math.sin(a) * rr, a, r: rr, ry: Math.atan2(-Math.cos(a), -Math.sin(a)), anim: mode === 'dance' ? 'dance' : story ? 'sit' : 'raise' }); }
    if (abroad && mode !== 'dance') { const T = []; for (const s of S) { const p = freeSpot(s, T, open); if (p !== s) { s.x = p.x; s.z = p.z; s.ry = Math.atan2(c.x - s.x, c.z - s.z); } T.push(s); } } return S; }
  const hunt = createHunt({ ctx, villagers, nav, place, hide }), net = createGuests({ ctx, scene, villagers, nav, place, hide, usable });
  /** mode: story sit dance raise haul | beat, archers (the drive hunt: center = KITE, third argument {ids: [npc ids who come along]}) | procession (third argument {points: [{x, z}]}, then processionTo(i)) | bury (center = the building, third argument {heap: {x, z}, tips: [{x, z, yaw}]} optional) | null */
  function setGathering(mode, center, o) { net.cancelMeet(); net.end(); const drive = mode === 'beat' || mode === 'archers'; if (hunt.mode && !drive) { hunt.stop(); gather = null; } if (drive) { if (gather && !hunt.mode) setGathering(null); if (hunt.mode !== mode) { gather = { mode, c: { x: center?.x ?? 0, z: center?.z ?? 0 }, t: 0 }; hunt.start(mode, o?.ids || (Array.isArray(o) ? o : [])); } return; }
    if (mode === 'procession' || mode === 'bury') { if (gather) setGathering(null); const crew = crewNow(); for (const v of crew) { v.slot = null; v.rest = null; } gather = { mode, c: { x: center?.x ?? HEARTH.x, z: center?.z ?? HEARTH.z, r: center?.r }, t: 0 }; mode === 'bury' ? net.startBury(crew, gather.c, o) : net.startFile(crew, o?.points); return; }
    if (!mode) { if (!gather) return; gather = null; rope.visible = false; for (const v of villagers) { v.slot = null; v.busy = !!v.job; v.key = ''; if (v.job && v.job.phase !== 'done') v.job.n++; v.human.pullBack = false; v.think = v.i * 0.05; } return; }
    nav.sync(); const c = { x: center?.x ?? HEARTH.x, z: center?.z ?? HEARTH.z, r: center?.r }; const crew = crewNow(); for (const v of villagers) v.slot = null; gather = { mode, c, t: 0, teller: crew.find((v) => v.role === 'storyteller' && !v.visitor) || crew.find((v) => v.age === 'elder' && !v.visitor && !v.company) || crew[0] }; const S = slots(mode, c, crew); rope.visible = mode === 'haul'; crew.forEach((v, i) => { const s = S[i]; if (!s) return; v.slot = s; v.rest = null; v.busy = true; v.key = 'gather'; v.talkT = 0; v.human.setTools(mode === 'story' && v === gather.teller && v.human.sec.t_staff ? ['staff'] : null); v.human.pullBack = !!s.back; if (v.inside || Math.hypot(v.pos.x - s.x, v.pos.z - s.z) > 5) { hide(v, false); place(v, s.x, s.z, s.ry); } else { v.path = [s.x, s.z]; v.pi = 0; v.arrived = false; } }); }
  const crewNow = () => villagers.filter((v) => (!v.job || v.job.phase === 'done') && !v.leaving);
  // ---- one villager
  const byId = new Map(villagers.map((v) => [v.id, v])), now = () => ctx.env.day * 24 + ctx.env.hour, EMPTY = {}, piles = [], FS = { act: 'stay', speed: 0, sneak: false }, FI = {}, PT = [0, 0];
  let playerV = 0, lpx = NaN, lpz = NaN;
  const MAT = () => ({ key: 'mat', ...guestMat(), anim: 'sleep', tools: null, mine: true, mat: true }), indoors = (p, h) => Math.hypot(p.x - h.x, p.z - h.z) < h.r - 0.1;
  function dress(v) { const e = ctx.env, cold = e.temp < 8 || e.season === 'winter' || e.snowfall > 0.2 || (e.rain > 0.35 && e.temp < 16), h = v.human, L = h.S; h.setWear({ cloak: cold || !!L.cape && (e.temp < 19 || e.hour < 8 || e.hour > 19), shell_necklace: !!L.shells, sandals: cold || (v.i % 3 === 0 && !v.child) || v.role === 'hunter', sunhat: !cold && e.hour > 8.5 && e.hour < 17 && (L.hat ? e.temp > 13 && e.rain < 0.2 : e.temp > 26 && !L.feathers && (v.role === 'forager' || v.i % 4 === 1)), necklace: !!L.necklace }); }
  /** walk to (x, z), out of the house first when somebody is inside */
  function go(v, x, z) {
    searches++; v.pi = 0; v.arrived = false; v.away = false;
    if (!v.inside) { const o = v.perch; v.path = nav.find(o ? o.fx : v.pos.x, o ? o.fz : v.pos.z, x, z); return; }
    const [ix, iz] = v.door(-v.house.r * 0.4), [dx, dz] = v.door(1.2); hide(v, false); place(v, ix, iz, Math.atan2(Math.cos(v.house.gap), Math.sin(v.house.gap))); v.arrived = false; v.path = [dx, dz, ...nav.find(dx, dz, x, z)];
  }
  function decide(v, snap) {
    const e = ctx.env; dress(v); v.stale = false; if (snap && v.job) jobJump(v);
    let p = v.lesson || v.errand || (v.job && v.job.p && v.job.phase !== 'done' ? jobPlan(v) : v.company ? MAT() : v.visitor ? guestPlan(v.def, e.hour, v.tick, e, here(), v.visitor.i, v.visitor.stay) : plan(v.def, e.hour, v.tick, e, here())); if (p.bank && p.key !== v.key) p = { ...p, z: p.z + bankShift() };
    if (p.key === v.key && !snap) { v.anim = p.anim; return; } v.key = p.key;
    if (p.mat) { // the companion's bed in the guest house: in through the door, no hiding, the player sleeps in the same room
      v.plan = p; v.goal = { x: p.x, z: p.z }; v.human.setTools(null); if (snap) { hide(v, false); place(v, p.x, p.z, p.ry); return; } const [ix, iz] = v.door(-v.house.r * 0.4); if (indoors(v.pos, v.house)) v.path = [ix, iz]; else { const [dx, dz] = v.door(1.2); go(v, dx, dz); v.path.push(ix, iz); } v.path.push(p.x, p.z); v.pi = 0; v.arrived = false; return;
    }
    if (p.home) {
      v.plan = p; if (snap) { const [x, z] = v.door(-v.house.r * 0.6); place(v, x, z, v.house.gap); hide(v, true); return; } if (v.inside) return;
      v.goal = null; const [dx, dz] = v.door(1.2), [ix, iz] = v.door(-v.house.r * 0.55); go(v, dx, dz); v.path.push(ix, iz); return;
    }
    const q = v.plan = p.mine ? p : claim(v, p); if (p.mine) v.goal = { x: p.x, z: p.z };
    if (snap) { hide(v, false); v.goal = q.perch ? { x: q.perch.x, z: q.perch.z } : { x: q.x, z: q.z }; place(v, q.x, q.z, q.ry); v.human.setTools(q.tools); carryLoad(v, q.load); if (q.perch) { v.perch = q.perch; v.perchT = 1; } if (p.away) vanish(v); return; }
    if (v.inside || Math.hypot(v.pos.x - q.x, v.pos.z - q.z) > 0.12) { go(v, q.x, q.z); if (q.dir) { v.path = [q.x, q.z]; } } else { v.path = null; v.arrived = true; v.toolsOn = false; }
    v.human.setTools((q.way || q.tools)?.filter((t) => !HANDHELD.includes(t)) || null); carryLoad(v, q.load);
  }
  /** a stone or a bundle of reed in both arms (building site) */
  function carryLoad(v, id) { if (v.bury || (v.loadId || null) === (id || null)) return; v.loadId = id || null; if (!id) return v.human.setLoad(null); const m = itemMesh(id); m.castShadow = true; if (id === 'fiber') { m.rotation.z = Math.PI / 2; m.scale.setScalar(1.3); m.userData.liftY = 0.03; } else { m.scale.setScalar(1.55); m.rotation.y = v.i; } v.human.setLoad(m); }
  // ---- jobs: start -> go -> work -> load -> back -> drop -> (again | done). main ends a job with setJob(npc, null)
  const world = { nodes: null, depth: (x, z) => (ctx.waterAt(x, z) ?? -9) - ctx.heightAt(x, z) };
  function woodNodes() { const o = []; if (ctx.interact?.map) for (const s of ctx.interact.map.values()) if (s.kind === 'forage' && s.data?.item === 'wood') o.push(s); return o; }
  /** in a drought the water has drawn back from the bank: follow the water spots of the water module */
  function bankShift() { const P0 = PATHS[0], E = P0[P0.length - 1]; let b = null, d = 9; if (ctx.interact?.map) for (const s of ctx.interact.map.values()) if (s.kind === 'water') { const q = Math.hypot(s.x - E[0], s.z - E[1]); if (q < d) { d = q; b = s; } } if (!b) return 0; let z = E[1] - 9; while (z < E[1] + 14 && !(world.depth(b.x, z) > 0.02)) z += 0.1; return clamp(b.z - (z - 0.38), 0, 3); }
  function jobSpot(v, J) { if (J.place === 'plot') { const p = freeSpot(plotPlace(J.plot, J.stage, J.k, v.i), others(v), open); v.goal = { x: p.x, z: p.z }; J.w = 0; return p; } if (J.place === 'wood') world.nodes ||= woodNodes(); const moving = WORK[J.place].moves ? J.k : 0, T = others(v); let p = moving ? { ...freeSpot(jobPlace(J.place, moving + v.i, world, v.i), T, open) } : choosePlace(J.place, T, open, world, v.i, J.place === 'stream' || J.place === 'hunt' ? 5 : 3); if (J.place === 'stream') p = { ...p, z: p.z + bankShift() }; v.goal = { x: p.x, z: p.z }; return p; }
  function phase(v, name) { const J = v.job; J.phase = name; J.t = 0; J.n++; v.think = Math.min(v.think, 0); if (name === 'start') { J.p = jobSpot(v, J); J.k = 0; J.phase = 'go'; }
    if (name === 'back') { const W = WORK[J.place], T = others(v); let p = null; for (let k = 0; k < 3 && !p; k++) { const q = spot(W.drop, (k + v.i) % 3); if (T.every((t) => Math.hypot(t.x - q.x, t.z - q.z) >= 0.8)) p = q; } J.p = p || freeSpot(spot(W.drop, v.i % 3), T, open); v.goal = { x: J.p.x, z: J.p.z }; } }
  function jobPlan(v) {
    const J = v.job, W = WORK[J.place], p = J.p, el = v.def.age === 'elder' ? SPEED.elder : 1, key = 'job' + J.id + J.phase + J.n;
    if (W.build) return { ...p, st: null, mine: true, key: J.phase === 'go' || !J.k ? 'job' + J.id + J.round : key, speed: (p.carry ? 1.25 : J.phase === 'go' ? SPEED.out : 1.5) * el };
    if (J.phase === 'go' || J.phase === 'work') return { ...p, st: null, mine: true, key: J.phase === 'go' || !J.k ? 'job' + J.id + J.round : key, anim: J.phase === 'go' && W.hidden ? 'idle' : W.anim, tools: J.phase === 'go' && W.hidden ? W.out : W.tools || W.out, speed: (W.speed || SPEED.out) * el, away: W.hidden };
    if (J.phase === 'load') return { x: v.pos.x, z: v.pos.z, ry: v.yaw, mine: true, key, anim: 'gather', tools: W.tools };
    if (J.phase === 'back') return { ...p, st: null, mine: true, key, anim: W.dropAnim || 'gather', tools: W.load, carry: W.carry, speed: (W.back || SPEED.back) * el };
    return { x: v.pos.x, z: v.pos.z, ry: p.ry, mine: true, key: v.key, anim: W.dropAnim || 'gather', tools: W.load };                                              // drop
  }
  function vanish(v) { v.away = true; v.human.visible = false; if (v.spot) v.spot.enabled = false; v.goal = null; v.path = null; v.speed = 0; }
  function report(v, phase) { ctx.emit?.('people:job', { npc: v.id, job: v.job.id, phase }); }
  function endJob(v) { if (v.heap) { for (const m of v.heap) scene.remove(m); v.heap = null; } carryLoad(v, null); v.job = null; v.busy = false; v.key = ''; v.think = 0; if (v.away) { v.away = false; v.human.visible = true; if (v.spot) v.spot.enabled = true; } }
  /** the clock jumped (sleep, load): put the worker where the job would be by now */
  function jobJump(v) { const J = v.job, left = J.until - now(); v.away = false; if (left < 0.12 || J.phase === 'done') { J.phase = 'done'; v.human.visible = true; return; } J.n++; J.round++; if (J.place === 'plot') J.k |= 1; J.p = jobSpot(v, J); J.phase = 'work'; J.t = 1; J.leave = null; }
  function jobTick(v, dt) {
    const J = v.job, W = WORK[J.place]; J.t += dt; if (J.phase === 'start') return phase(v, 'start');
    const there = v.arrived && !v.path;
    if (J.phase === 'go' && there && v.plan?.mine && v.goal && J.t > 0.3 && v.key === 'job' + J.id + J.round) { J.phase = 'work'; J.t = 0; J.leave = null; report(v, 'arrive'); v.toolsOn = false; }
    if (J.phase === 'work') {
      if (W.hidden && !v.away && there && Math.hypot(v.pos.x - HEARTH.x, v.pos.z - HEARTH.z) > HIDE_R && Math.hypot(v.pos.x - ctx.playerPos.x, v.pos.z - ctx.playerPos.z) > 45) vanish(v);
      if (J.leave == null) { const d = W.load ? Math.hypot(v.pos.x - spot(W.drop, 0).x, v.pos.z - spot(W.drop, 0).z) * 1.18 : 0; J.metres = d; J.leave = W.load ? leaveAt(J.until, d, (W.back || SPEED.back) * (v.def.age === 'elder' ? SPEED.elder : 1), HS) : J.until; }
      if ((J.ending || now() >= J.leave) && (J.t > 5 || J.ending)) { if (!W.load) return J.ending ? endJob(v) : undefined; if (v.away) { v.away = false; hide(v, false); v.human.last.set(NaN, 0, 0); } report(v, 'leave'); return phase(v, W.hidden || J.place === 'stream' ? 'back' : 'load'); }
      if (W.build) { if (!v.heap) layHeap(v, J); if (there) J.w += dt; if (J.w > (J.p.stay || 12) && there) { J.k++; J.n++; J.p = jobSpot(v, J); v.think = 0; } }
      if (W.moves && J.t > W.moves + v.i % 4 && there) { J.t = 0; J.k++; J.n++; J.p = jobSpot(v, J); v.think = 0; }
    } else if (J.phase === 'load') { if (J.t > 1.3) phase(v, 'back'); }
    else if (J.phase === 'back') { if (there && v.key === 'job' + J.id + J.phase + J.n) { J.phase = 'drop'; J.t = 0; J.put = false; } }
    else if (J.phase === 'drop') {
      if (!J.put && J.t > (W.dropAnim ? 2.4 : 0.95)) { J.put = true; v.human.setTools(null); if (v.plan?.mine) { v.plan.tools = null; v.plan.carry = null; } if (W.pile) pile(W.pile, v); report(v, 'delivered'); }
      if (J.t > (W.dropAnim ? 3.0 : 2.0)) { J.round++; if (J.ending) return endJob(v); if (roundFits(now(), J.until, J.metres || 60, HS)) return phase(v, 'start'); J.phase = 'done'; v.key = ''; v.think = 0; }
    }
  }
  /** a few stones, poles or bundles beside the building site, as long as somebody works there */
  function layHeap(v, J) { const id = buildLook(J.stage).heap, h = heapOf(J.plot); if (villagers.some((o) => o !== v && o.heap && o.job?.plot?.x === J.plot.x)) { v.heap = []; return; } v.heap = []; for (let i = 0; i < 7; i++) { const m = itemMesh(id), s = id === 'wood' ? 1.9 : 1.6, a = i * 2.4 + 0.4, q = i < 5 ? 0.33 : 0.08, x = h.x + Math.cos(a) * q, z = h.z + Math.sin(a) * q; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; m.scale.setScalar(s); if (id === 'fiber') { m.rotation.set(0, a, Math.PI / 2); m.position.set(x, ctx.heightAt(x, z) + (i < 5 ? 0.1 : 0.27), z); } else { m.rotation.y = a * 1.7; m.position.set(x, ctx.heightAt(x, z) - b.min.y * s * 0.8 + (i < 5 ? 0 : (b.max.y - b.min.y) * s * 0.75), z); } m.castShadow = m.receiveShadow = true; m.name = 'heap:' + id; scene.add(m); v.heap.push(m); } }
  /** what was carried stays on the ground for a while */
  function pile(id, v) { if (piles.length > 3) scene.remove(piles.shift().m); const m = itemMesh(id), x = v.pos.x + Math.sin(v.yaw) * 0.62, z = v.pos.z + Math.cos(v.yaw) * 0.62; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const s = id === 'wood' ? 1.5 : 1; m.scale.setScalar(s); m.position.set(x, ctx.heightAt(x, z) - m.geometry.boundingBox.min.y * s, z); m.rotation.y = v.i * 1.3; m.name = 'pile:' + id; scene.add(m); piles.push({ m, t: 50 }); }
  // ---- a child tagging along
  function stopFollow(v, reason) { v.follow = false; v.path = null; v.key = ''; v.think = 0; v.maxSpeed = 0; v.human.lookFree(); ctx.emit?.('people:follow', { npc: v.id, on: false, reason }); }
  /** -> true while handled here; sets v.path / v.maxSpeed and v.fAnim */
  function followTick(v, dt) { const C = v.company; if (C && !companyTime(ctx.env.hour)) { stopFollow(v, 'night'); v.rest = null; return false; }
    const pp = ctx.playerPos, ps = ctx.playerState || EMPTY, e = ctx.env, yaw = player.root.rotation.y; let d = Math.hypot(pp.x - v.pos.x, pp.z - v.pos.z), tx, tz, house = null; for (const h of HOUSES) if (Math.hypot(pp.x - h.x, pp.z - h.z) < h.r - 0.1) house = h;
    if (C) { if ((v.think -= dt) <= 0) { v.think = 1; dress(v); } if (d > 42) { nearPlayer(v, 6); d = Math.hypot(pp.x - v.pos.x, pp.z - v.pos.z); } if (indoors(v.pos, v.house) && house !== v.house && !v.path) { v.path = [...v.door(-v.house.r * 0.4), ...v.door(1.4)]; v.pi = 0; v.maxSpeed = 1.5; v.fT = 2.6; v.rest = null; } if (restTick(v, dt, d, house, yaw)) return true; }
    if (v.inside || v.away) { if (!C && !followTime(e.hour, e.night)) return stopFollow(v, 'night'), false; const [ox, oz] = v.door(1.2); hide(v, false); const [ix, iz] = v.door(-v.house.r * 0.4); place(v, ix, iz, 0); v.path = [ox, oz]; v.pi = 0; v.maxSpeed = 1.5; v.fT = 1.2; }
    if (house) { const q = besideDoor(house, v.side); tx = q[0]; tz = q[1]; d = Math.hypot(tx - v.pos.x, tz - v.pos.z) + 1.9; } else { followPoint(pp.x, pp.z, yaw, v.side, PT); if (!nav.open(PT[0], PT[1], 0.25)) followPoint(pp.x, pp.z, yaw, -v.side, PT); tx = PT[0]; tz = PT[1]; }
    const k = v.path && v.pi < v.path.length - 2 ? v.pi : -1, ax = (k >= 0 ? v.path[k] : tx) - v.pos.x, az = (k >= 0 ? v.path[k + 1] : tz) - v.pos.z, al = Math.hypot(ax, az) || 1;
    FI.d = d; FI.pv = playerV; FI.moving = v.speed > 0.25; FI.sneak = ps.crouch || ps.moving === 'sneak'; FI.depth = world.depth(v.pos.x + ax / al * 0.7, v.pos.z + az / al * 0.7); FI.hour = C ? 12 : e.hour; FI.night = C ? 0 : e.night; FI.max = C ? (v.age === 'elder' ? 3.6 : 5.7) : undefined; if (C) FI.depth -= 0.4; followStep(FI, FS);
    if (FS.act === 'stop') { stopFollow(v, d > 60 ? 'lost' : 'night'); return false; }
    v.fT -= dt; v.aside -= dt;
    if (FS.act === 'go') { v.maxSpeed = FS.speed; if (v.fT <= 0) { v.fT = 0.35; if (nav.clear(v.pos.x, v.pos.z, tx, tz)) { v.path = [tx, tz]; v.pi = 0; } else if (searches < 2) { searches++; v.path = nav.find(v.pos.x, v.pos.z, tx, tz); v.pi = 0; v.fT = 1.1; } } }
    else if (!(v.aside > 0)) { v.path = null; // standing: not in a doorway, not in the player's way
      if (FS.act === 'stay' && v.fT <= 0) { v.fT = 0.4; const g = clearDoorway(v.pos.x, v.pos.z); if (g) { v.path = g; v.pi = 0; v.maxSpeed = 1.2; v.aside = 2; } else if (d < 0.95) { for (const s of [v.side, -v.side]) { const nx = v.pos.x + Math.cos(yaw) * s, nz = v.pos.z - Math.sin(yaw) * s; if (nav.open(nx, nz, 0.25)) { v.path = [nx, nz]; v.pi = 0; v.maxSpeed = 1.4; v.aside = 1.2; break; } } } } }
    v.human.lookAt(pp.x, pp.y + 1.45, pp.z); return true;
  }
  /** puts the companion a few steps behind the player (long way apart: a journey, a rite, a jump in time) */
  function nearPlayer(v, far = 1.95) { const pp = ctx.playerPos, yaw = player.root.rotation.y; let x = pp.x, z = pp.z; for (let k = 0; k < 24; k++) { const a = yaw + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.3 + 0.45 * v.side, r = far * (k < 12 ? 1 : 0.6); x = pp.x + Math.sin(a) * r; z = pp.z + Math.cos(a) * r; if (nav.usable(x, z, 0.28) && world.depth(x, z) < 0.2 && (far > 3 || nav.clear(x, z, pp.x, pp.z))) break; } hide(v, false); v.asleep = false; v.away = false; place(v, x, z, Math.atan2(pp.x - x, pp.z - z)); v.rest = null; }
  /** when the player sits, eats, warms up or sleeps (or stands still for long) the companion sits down beside, looking the same way. -> true while handled here */
  function restTick(v, dt, d, house, yaw) {
    const pp = ctx.playerPos, quiet = playerV < 0.2 && !(ctx.playerState?.crouch); v.still = quiet ? v.still + dt : 0; if (!quiet || (house && house !== v.house) || !(RESTING.has(player.name) && v.still > 0.8 || v.still > 40 && player.name === 'idle' && !net.meeting)) { if (v.rest) { v.rest = null; v.path = null; v.fT = 0; } return false; }
    if (!v.rest) { if (d > 6) return false; let q = null; for (const [a, b] of [[1.35, 0.1], [-1.35, 0.1], [1.5, -0.7], [-1.5, -0.7], [0.9, -1.4], [-0.9, -1.4], [2.2, 0.3], [-2.2, 0.3]]) { const s = v.side, x = pp.x + Math.cos(yaw) * a * s + Math.sin(yaw) * b, z = pp.z - Math.sin(yaw) * a * s + Math.cos(yaw) * b; if (nav.usable(x, z, 0.28) && nav.clear(v.pos.x, v.pos.z, x, z) && villagers.every((o) => o === v || o.inside || Math.hypot(o.pos.x - x, o.pos.z - z) > 0.8)) { q = { x, z }; break; } } q ||= { x: v.pos.x, z: v.pos.z }; const tx = pp.x + Math.sin(yaw) * 2.4, tz = pp.z + Math.cos(yaw) * 2.4; v.rest = { ...q, ry: Math.atan2(tx - q.x, tz - q.z) }; if (Math.hypot(q.x - v.pos.x, q.z - v.pos.z) > 0.15) { v.path = [q.x, q.z]; v.pi = 0; } v.maxSpeed = 1.2; }
    return true;
  }
  // ---- moving
  function move(v, dt) { // follow the path, keep apart, stay out of walls. returns true while walking
    const pa = v.path; if (!pa) return false; const last = pa.length - 2, p = v.plan || EMPTY, max = v.slot ? 1.8 : v.follow && !v.lesson && !v.errand ? v.maxSpeed : p.run ? 3.1 : (p.speed || (v.def.age === 'elder' ? 1.15 : v.child ? 1.6 : 1.45)), nearDoor = Math.hypot(v.pos.x - v.house.x, v.pos.z - v.house.z) < v.house.r + 2.2, inOut = nearDoor && (v.company && v.house && Math.hypot(v.pos.x - v.house.x, v.pos.z - v.house.z) < v.house.r + 1.3 || p.home && v.pi >= last - 2 || v.pi < 2 && pa.length > 2 && Math.hypot(v.pos.x - v.house.x, v.pos.z - v.house.z) < v.house.r + 1), tol = inOut ? 0.3 : 1.15; // through a doorway: straight along its middle
    while (v.pi < last && Math.hypot(pa[v.pi] - v.pos.x, pa[v.pi + 1] - v.pos.z) < tol) v.pi += 2; let dx = pa[v.pi] - v.pos.x, dz = pa[v.pi + 1] - v.pos.z; const d = Math.hypot(dx, dz), end = v.pi >= last; if (end && d < 0.10 + v.speed * 0.05) { v.path = null; v.speed = v.follow ? v.speed : 0; v.arrived = true; return false; } dx /= d || 1; dz /= d || 1;
    let sx = 0, sz = 0; if (!inOut) { if (!end || d > 1.2) for (const o of villagers) { if (o === v || o.inside || o.away) continue; const ox = v.pos.x - o.pos.x, oz = v.pos.z - o.pos.z, q2 = ox * ox + oz * oz; if (q2 < 1.1 && q2 > 1e-4) { const w = (1.05 - Math.sqrt(q2)) * 1.2; sx += ox * w - oz * w * 0.6; sz += oz * w + ox * w * 0.6; } } { const ox = v.pos.x - ctx.playerPos.x, oz = v.pos.z - ctx.playerPos.z, q2 = ox * ox + oz * oz; if (q2 < 1.2 && q2 > 1e-4) { const w = 1.3 - Math.sqrt(q2); sx += ox * w - oz * w; sz += oz * w + ox * w; } } }
    dx += sx; dz += sz; const l = Math.hypot(dx, dz) || 1, want = Math.atan2(dx / l, dz / l), turn = wrap(want - v.yaw); v.yaw += clamp(turn, -dt * 5, dt * 5); const target = max * clamp(1.1 - Math.abs(turn) * 0.6, 0.15, 1) * (end && !(v.follow && playerV > 0.5) ? clamp(0.35 + d * 0.9) : 1); v.speed = lerp(v.speed, target, 1 - Math.exp(-dt * 5)); const step = Math.min(v.speed * dt, end ? d : 9), ox = v.pos.x, oz = v.pos.z; P.x = v.pos.x + Math.sin(v.yaw) * step * 0.55 + dx / l * step * 0.45; P.z = v.pos.z + Math.cos(v.yaw) * step * 0.55 + dz / l * step * 0.45;
    nav.world.resolve(P, inOut ? 0.16 : 0.28); v.pos.x = P.x; v.pos.z = P.z; if (Math.hypot(P.x - ox, P.z - oz) < step * 0.25) { v.stuck += dt; if (v.stuck > 2.2) { v.stuck = 0; if (end || v.pi >= last - 2) { v.path = null; v.arrived = true; return false; } v.pi = Math.min(last, v.pi + 4); } } else v.stuck = Math.max(0, v.stuck - dt); return true; }
  /** sitting down on and getting up from a log or a stone. -> true while getting up */
  function seatStep(v, dt) {
    const h = v.human, want = !!v.plan?.perch && v.arrived && !v.path && !v.slot && !v.lesson && !(v.follow) && !v.file; if (want && !v.perch) { v.perch = v.plan.perch; v.perchT = 0; } const s = v.perch; if (!s) return false; const up = !(want && v.plan.perch === s);
    v.perchT = clamp(v.perchT + (up ? -dt : dt) / 0.8); const k = v.perchT * v.perchT * (3 - 2 * v.perchT); v.pos.x = lerp(s.fx, s.x, k); v.pos.z = lerp(s.fz, s.z, k); v.yaw += wrap(s.ry - v.yaw) * (1 - Math.exp(-dt * 7)); if (!up) h.seat = s.h / h.scale; if (up && v.perchT <= 0) { v.perch = null; h.seat = 0; } return up; }
  function updateVillager(v, dt, snap) {
    if (v.beat) { const q = hunt.step(v, dt); v.human.setAnim(q.anim, { speed: q.speed }); return show(v, dt, false, Math.hypot(ctx.camera.position.x - v.pos.x, ctx.camera.position.z - v.pos.z)); }
    if (v.file) { const q = net.fileMove(v, dt); v.human.setAnim(q.anim, { speed: q.speed }); return show(v, dt, false, Math.hypot(ctx.camera.position.x - v.pos.x, ctx.camera.position.z - v.pos.z)); }
    if (v.visitor && (v.visitor.stay > 0 || Math.hypot(v.pos.x - HEARTH.x, v.pos.z - HEARTH.z) < 7)) v.visitor.stay += dt; if (v.company && !v.follow && !v.slot && !v.errand && companyTime(ctx.env.hour)) { v.follow = true; v.plan = null; v.goal = null; v.path = null; v.aside = 0; v.fT = 0; v.key = ''; v.human.setTools(null); if (v.asleep) { v.asleep = false; if (v.spot) v.spot.enabled = true; } }
    const h = v.human, cam = ctx.camera.position, pp = ctx.playerPos, dc = Math.hypot(cam.x - v.pos.x, cam.z - v.pos.z), pd = Math.hypot(pp.x - v.pos.x, pp.z - v.pos.z); v.think -= dt; v.tickT += dt; const tk = TICK[v.visitor ? 'guest' : v.role]; if (tk && v.tickT > tk) { v.tickT = 0; if (v.arrived || !v.path) v.tick++; }
    if (v.job && !snap && !v.slot && !(v.talkT > 0)) jobTick(v, dt);
    const tag = v.follow && !v.slot && !v.lesson && !v.errand && (v.talkT > 0 || followTick(v, dt));
    if (!v.slot && !tag && !v.away && (snap || (v.think <= 0 && searches < 1))) { v.think = 0.8 + (v.i % 5) * 0.07; decide(v, snap); }
    if (v.inside || v.away) return; let anim = 'idle', speed = 0, wantYaw = null; const p = v.plan, carry = p?.carry && !v.slot && !tag && (p.tools || p.way || p.load) && (!v.bury || v.human.load) ? p.carry : null, up = seatStep(v, dt), low = v.arrived && !v.path && LOWS.has(p?.anim) && !tag;
    if (up) { anim = 'idle'; v.speed = 0; }
    else if (v.talkT > 0 && !v.slot && !v.asleep) { // conversation
      v.talkT -= dt; if (pd > 3.4 && v.talkT > 0.5) v.talkT = 0.5; wantYaw = v.talkYaw; h.lookAt(v.tx, ctx.heightAt(v.tx, v.tz) + 1.55, v.tz); const sits = v.rest && !v.path || low && ['sit', 'eat', 'kneel'].includes(p.anim); anim = sits ? (p?.anim === 'kneel' ? 'kneel' : 'sit') : carry || 'talk'; if (sits) { wantYaw = null; if (!h.once && v.talkT > 1.5) h.play('talk', Math.min(6, v.talkT)); } else if (!carry && p?.tools && !v.quiet) { v.quiet = true; h.setTools(p.tools.filter((t) => !HANDHELD.includes(t))); }
      v.speed = 0; if (v.talkT <= 0) { h.lookFree(); if (v.quiet) { v.quiet = false; v.key = v.job ? v.key : ''; if (v.arrived && !v.path) h.setTools(p?.tools); } } }
    else if (v.path && move(v, dt)) { speed = v.speed; const both = h.tools.has('bundle') || h.tools.has('grain'); if (tag) anim = FS.sneak && speed < 1.7 ? 'sneak' : speed > 2.45 ? 'run' : 'walk'; else { anim = p?.anim === 'sneak' && !v.slot && v.pi > v.path.length - 24 ? 'sneak' : speed > 2.55 ? 'run' : carry && carry !== 'walk' ? carry : both ? 'carry' : 'walk'; if (anim === 'sneak') v.speed = Math.min(v.speed, 1.2); } }
    else if (tag && v.rest) { v.speed = 0; anim = 'sit'; wantYaw = v.rest.ry; if (h.lookTarget && !(v.lookT > 0)) h.lookFree(); }
    else if (tag) { v.speed = lerp(v.speed, 0, 1 - Math.exp(-dt * 8)); anim = FS.sneak ? 'sneak' : 'idle'; if (pd > 0.5) wantYaw = Math.atan2(pp.x - v.pos.x, pp.z - v.pos.z); }
    else if (v.slot) { const s = v.slot, g = gather; wantYaw = s.ry; anim = s.anim; if (g?.mode === 'dance') { const w = Math.sin(g.t * 0.62) * 0.36, a = s.a + w; v.pos.x = g.c.x + Math.cos(a) * s.r; v.pos.z = g.c.z + Math.sin(a) * s.r; wantYaw = Math.atan2(-Math.cos(a), -Math.sin(a)); } if (g?.mode === 'story') { v.gest -= dt; if (v === g.teller) { if (v.gest < 0) { v.gest = 3.6; h.play('talk', 3.4); } } else h.lookAt(g.teller.pos.x, g.teller.pos.y + 0.75, g.teller.pos.z); } }
    else if (p?.home) { hide(v, true); return; }
    else if (p) { if (v.arrived && !v.toolsOn) h.setTools(p.tools); anim = v.anim = p.anim; wantYaw = v.perch ? null : p.ry; if (p.mat && !v.asleep) { v.asleep = true; if (v.spot) v.spot.enabled = false; } if (p.tell || p.key === 'eve' && v.role === 'storyteller') { v.gest -= dt; if (v.gest < 0) { v.gest = 5 + rng() * 4; h.play('talk', 3.2); } } if (p.run && !v.lesson) anim = v.tickT > 3.5 ? 'dance' : 'idle';
      if (v.lesson) { const s = Math.sin(ctx.env.time * 0.45 + v.i) > 0.55; if (s) h.lookAt(pp.x, pp.y + 1.3, pp.z); else h.lookAt(p.lx, ctx.heightAt(p.lx, p.lz) + 0.12, p.lz); } else if (pd < 3.6 && ['sit', 'idle', 'warm', 'eat'].includes(anim)) h.lookAt(pp.x, pp.y + 1.5, pp.z); else if (h.lookTarget && !(v.lookT > 0)) h.lookFree(); }
    if (v.perch && !up && v.perchT < 0.4) anim = 'idle';
    // people who know the player look up and greet when passing
    v.greetT -= dt; if (v.asleep || v.errand?.meet) v.lookT = 0; else if (v.lookT > 0) { v.lookT -= dt; h.lookAt(pp.x, pp.y + 1.5, pp.z); if (v.lookT <= 0 && !tag) h.lookFree(); } else if (v.greetT <= 0 && pd < 3.5 && v.tier >= 1 && !tag && !v.slot && !v.lesson && !(v.talkT > 0) && !snap) { v.greetT = 150 + rng() * 150; v.lookT = 2.6; const fh = freeHand(h.tools); h.play(v.tier >= 2 && fh >= 0 || fh >= 0 && rng() < 0.4 ? 'greet' : 'nod', 1.6); }
    v.toolsOn = v.arrived && !v.path && !(v.talkT > 0); if (wantYaw != null) v.yaw += wrap(wantYaw - v.yaw) * (1 - Math.exp(-dt * 6)); h.setAnim(anim, { speed: speed * 1 }); show(v, dt, snap, dc);
  }
  /** height, interaction spot, level of detail, pose */
  function show(v, dt, snap, dc) {
    const h = v.human, gy = ctx.heightAt(v.pos.x, v.pos.z); v.pos.y = snap || Math.abs(gy - v.pos.y) > 1 ? gy : lerp(v.pos.y, gy, 1 - Math.exp(-dt * 16)); h.root.rotation.y = v.yaw; if (v.spot && (Math.abs(v.spot.x - v.pos.x) > 0.15 || Math.abs(v.spot.z - v.pos.z) > 0.15)) ctx.interact.move(v.spot.id, v.pos.x, v.pos.z); if (v.spot) v.spot.y = v.pos.y;
    // far people: reduced mesh, fewer pose updates
    h.setLod(dc > 60 ? 2 : dc > 26 ? 1 : 0); h.mesh.castShadow = dc < 48; v.acc += dt; const every = dc > 90 ? 5 : dc > 45 ? 3 : dc > 24 ? 2 : 1; if (snap || ++v.skip % every === 0) { h.shelter = 0; h.update(v.acc, ctx); v.acc = 0; }
  }
  const api = { player, villagers, setGathering, nav,
    /** somebody from home who came along (null = nobody): walks with the player, sits when the player rests, sleeps in the guest house. Made over the next frames; event 'people:join' {npc, as} when there */
    setCompany(id) {
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].as === 'company' && queue[i].def.id !== id) queue.splice(i, 1); for (const v of [...villagers]) if (v.company && v.id !== id) { if (v.guest) part(v); else { v.company = false; if (v.follow) stopFollow(v, 'sent'); } }
      if (!id || queue.some((j) => j.def.id === id)) return; const v = byId.get(id); if (v) { if (!v.leaving && !v.visitor) v.company = true; return; } const d = VILLAGER_DEFS.find((q) => q.id === id); if (!d) return; join({ ...d, house: 'home' }, (o) => { o.company = o.guest = true; o.key = ''; dress(o); if (companyTime(ctx.env.hour)) nearPlayer(o); else o.jump = true; }); queue[queue.length - 1].as = 'company';
    },
    /** people from other places who are here for a day: they come up from the cairn, and walk back to it when they are no longer in the list */
    setVisitors(ids) {
      const want = [...new Set(ids || [])].filter((id) => RESIDENTS.some((r) => r.id === id && r.site !== SITE.id)); for (let i = queue.length - 1; i >= 0; i--) if (queue[i].as === 'visitor' && !want.includes(queue[i].def.id)) queue.splice(i, 1);
      for (const v of [...villagers]) { if (!v.visitor) continue; if (want.includes(v.id)) { if (v.leaving) { v.leaving = false; v.errand = null; v.key = ''; if (v.spot) v.spot.enabled = !v.inside; } } else if (!v.leaving) { if (v.inside && !companyTime(ctx.env.hour)) part(v); else { if (v.slot) v.slot = null; net.leave(v); } } }
      want.forEach((id, i) => { if (byId.has(id) || queue.some((j) => j.def.id === id)) return; const walk = settled > 4 && ctx.env.hour > 5 && ctx.env.hour < 20.5; join({ ...RESIDENTS.find((r) => r.id === id), house: 'h6' }, (o) => { o.visitor = { i, stay: 0 }; dress(o); net.arrive(o, walk); }); queue[queue.length - 1].as = 'visitor'; });
    },
    /** two or three of the hosts come to meet the player. -> their ids; event 'people:welcome' {npcs} when they have arrived */
    welcome: () => net.welcome(),
    /** the player reached (or walks to) station i of the procession */
    processionTo: (i) => net.processionTo(i),
    /** what the module knows about the place (tests, tools) */
    get places() { return here(); }, get building() { return queue.length; },
    /** the drive hunt, every frame: where the herd is ({x, z, dirX, dirZ} = fauna.driveState()). With over: true the beaters go to the gate as archers */
    beat: (d) => hunt.herd(d),
    /** [{x, z}] of the people at the hunt, for fauna.setBeaters(). The same array every call; empty without a hunt */
    beaters: () => hunt.positions(),
    get(id) { return byId.get(id) || null; },
    /** 'build': o.plot {x, z, r?} and o.stage (index into HOUSE_STAGES); without a plot the first of PLOTS */
    /** send somebody to work; null = finish, bring home what they have and go back to the daily round. o.hoursLeft: the job began earlier (saved game) */
    setJob(id, job, o = {}) {
      const v = byId.get(id); if (!v || (job && (!JOBS[job] || v.child || abroad || v.visitor))) return false;
      if (!job) { const J = v.job; if (!J) return true; J.ending = true; if (['start', 'go', 'done'].includes(J.phase)) endJob(v); return true; }
      const h = o.hoursLeft ?? jobHours(job); if (v.job) endJob(v); v.job = { id: job, place: JOBS[job].place, phase: 'start', until: now() + h, t: 0, k: 0, n: 0, round: 0, leave: null, metres: 0, ending: false, p: null, plot: o.plot || PLOTS[0], stage: o.stage ?? 1, w: 0 }; v.busy = true; v.key = ''; v.think = 0; if (o.hoursLeft != null && o.hoursLeft < jobHours(job) - 0.35) v.jump = true; return true;
    },
    /** a child walks along with the player. -> false when it cannot come (asleep, night, not a child) */
    follow(id, on = true) { const v = byId.get(id); if (!v || !v.child) return false; if (!on) { if (v.follow) stopFollow(v, 'sent'); return true; } if (!followTime(ctx.env.hour, ctx.env.night) || v.inside && Math.hypot(v.house.x - ctx.playerPos.x, v.house.z - ctx.playerPos.z) > 30) return false; v.follow = true; v.plan = null; v.goal = null; v.path = null; v.aside = 0; v.fT = 0; v.human.setTools(null); return true; },
    /** the child kneels opposite the player, facing the point (x, z); null = lesson over */
    lesson(id, x, z) {
      const v = byId.get(id); if (!v || !v.child) return false; if (x == null) { if (v.lesson) { v.lesson = null; v.key = ''; v.think = 0; v.goal = null; v.path = null; v.human.lookFree(); } return true; }
      const pp = ctx.playerPos, a0 = Math.atan2(x - pp.x, z - pp.z); let q = null; for (const da of [0, 0.7, -0.7, 1.3, -1.3, 1.9, -1.9]) { const a = a0 + da, X = x + Math.sin(a) * 0.72, Z = z + Math.cos(a) * 0.72; if (nav.open(X, Z, 0.26) && Math.hypot(X - pp.x, Z - pp.z) > 0.9) { q = [X, Z]; break; } } q ||= [x + Math.sin(a0) * 0.72, z + Math.cos(a0) * 0.72];
      v.lesson = { key: `lesson${x.toFixed(1)},${z.toFixed(1)}`, x: q[0], z: q[1], ry: Math.atan2(x - q[0], z - q[1]), anim: 'kneel', tools: null, run: true, mine: true, lx: x, lz: z }; v.talkT = 0; v.think = 0; if (v.inside || Math.hypot(v.pos.x - q[0], v.pos.z - q[1]) > 14) { hide(v, false); place(v, q[0], q[1], v.lesson.ry); v.key = v.lesson.key; v.plan = v.lesson; v.goal = { x: q[0], z: q[1] }; } return true;
    },
    /** a gesture over whatever the person is doing: greet give take thank refuse laugh nod */
    react(id, kind) {
      const v = id === 'player' ? null : byId.get(id), h = v ? v.human : player, d = REACT[kind]; if (!d || (id !== 'player' && (!v || v.inside || v.away))) return false; const near = v && Math.hypot(ctx.playerPos.x - v.pos.x, ctx.playerPos.z - v.pos.z) < 6;
      if (near && !v.slot) { if (v.path && !(v.talkT > 0) || v.follow) { v.lookT = d; } else v.faceTo(ctx.playerPos.x, ctx.playerPos.z, Math.max(v.talkT, d + 0.3)); }
      if (v && freeHand(h.tools) < 0) { const load = ['grain', 'bundle', 'logs', 'hide'].some((t) => h.tools.has(t)); if (load) kind = kind === 'laugh' ? 'laugh' : 'nod'; else { v.quiet = true; h.setTools(v.plan?.tools?.filter((t) => !HANDHELD.includes(t)) || null); } } h.play(kind, d); return true;
    },
    /** forget jobs, companions and lessons (new game in the same world) */
    reset() { if (hunt.mode || gather) setGathering(null); net.cancelMeet(); settled = 0; waited = !abroad; for (const v of [...villagers]) if (v.leaving) part(v); for (const v of villagers) { v.errand = null; v.rest = null; v.asleep = false; v.lesson = null; v.follow = false; v.away = false; if (v.job) endJob(v); v.key = ''; v.tier = 0; v.talkT = 0; } for (const p of piles) scene.remove(p.m); piles.length = 0; first = true; },
    update(dt) { const e = ctx.env; searches = 0; if (first) nav.sync(); else nav.world.sync(ctx.colliders); if (queue.length) buildStep(); settled += dt; if (!waited && !gather) { if (settled > 5) waited = true; else if (dt > 0 && Math.hypot(ctx.playerPos.x - SITE.arrive.x, ctx.playerPos.z - SITE.arrive.z) < 6) { waited = true; net.expect(); } } let dh = lastHour == null ? 0 : Math.abs(e.hour - lastHour); dh = Math.min(dh, 24 - dh); const snap = first || dh > 0.6 || !!e._jump && dh > 0.05; lastHour = e.hour; first = false; if (gather) gather.t += dt; hunt.tick(dt); net.tick(dt);
      const pp = ctx.playerPos; if (dt > 0) { const s = Math.hypot(pp.x - lpx, pp.z - lpz) / dt; playerV = s < 12 ? lerp(playerV, s, 1 - Math.exp(-dt * 6)) : 0; lpx = pp.x; lpz = pp.z; }
      for (let i = piles.length - 1; i >= 0; i--) if ((piles[i].t -= dt) < 0) { scene.remove(piles[i].m); piles.splice(i, 1); }
      player.pullBack = Math.hypot(player.root.position.x - ENCLOSURE.x, player.root.position.z - ENCLOSURE.z) < 14; player.update(dt, ctx); const S = snap && !gather; if (S) for (const v of villagers) v.stale = true; for (const v of villagers) { const j = S || v.jump; v.jump = false; updateVillager(v, dt, j); } if (S) for (const v of villagers) v.stale = false; for (let i = villagers.length - 1; i >= 0; i--) { const v = villagers[i]; if (net.gone(v)) part(v); } },
    dispose() { queue.length = 0; net.dispose(); scene.remove(rope); player.dispose(); scene.remove(player.root); hunt.dispose(); for (const p of piles) scene.remove(p.m); piles.length = 0; for (const v of villagers) { v.human.dispose(); scene.remove(v.human.root); ctx.interact?.remove('npc-' + v.id); } rg.dispose(); ropeMat.dispose(); } };
  return api;
}
