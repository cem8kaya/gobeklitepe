// Work the player asks for (docs/MODULLER.md): where it is done, what it looks like, what is carried home,
// plus the small decisions behind following children. Pure functions, no three.js: tests/people.test.mjs.
import * as L from '../world/layout.js';
import { JOBS } from '../data/community.js';
import { spot, field, quarry } from './schedule.js';
import { streamPlace } from './places.js';
const { cos, sin, atan2, hypot } = Math, TAU = Math.PI * 2;
/** place -> looks. out = tools on the way there, tools = at work, load = carried back, carry = walking pose, pile = item left at the drop place */
export const WORK = {
  wood:   { anim: 'gather', out: null, tools: null, load: ['logs'], carry: 'shoulder', drop: 'storage', pile: 'wood', moves: 11 },
  stream: { anim: 'drink', out: ['skin'], tools: ['skin'], load: ['skin'], carry: 'walk', drop: 'trough', dropAnim: 'pour', speed: 2.2, back: 1.9 },
  field:  { anim: 'gather', out: ['basket'], tools: ['basket'], load: ['basket', 'grain'], carry: 'carry', drop: 'storage', pile: 'basket', moves: 13 },
  hunt:   { anim: 'sneak', out: ['spear'], tools: ['spear'], load: ['hide'], carry: 'drape', drop: 'storage', pile: 'hide_raw', hidden: true },
  grind:  { anim: 'grind', out: null, tools: ['handstone'], load: ['basket'], carry: 'walk', drop: 'storage', pile: 'flour' },
  hides:  { anim: 'scrape', out: null, tools: ['scraper'], load: ['hide'], carry: 'drape', drop: 'storage', pile: 'leather' },
  knap:   { anim: 'knap', out: null, tools: ['core', 'hammer'], load: null },
  quarry: { anim: 'strike', out: null, tools: ['pick'], load: null },
  plot:   { anim: 'stack', out: null, tools: null, load: null, build: true },
};
/** the building site, by index into HOUSE_STAGES (pit, wall, frame, roof): what the hands do, what is fetched from the heap. way = tools on the way there, load = item carried in both arms, heap = what lies in the heap */
export const BUILD_LOOK = [
  { anim: 'strike', tools: ['pick'], way: ['pick'], load: null, heap: 'limestone', carry: null, stay: 16 },
  { anim: 'stack', tools: null, way: null, load: 'limestone', heap: 'limestone', carry: 'carry', stay: 14 },
  { anim: 'lash', tools: null, way: ['logs'], load: null, heap: 'wood', carry: 'shoulder', stay: 17 },
  { anim: 'thatch', tools: null, way: null, load: 'fiber', heap: 'fiber', carry: 'carry', stay: 15 },
];
export const buildLook = (stage) => BUILD_LOOK[Math.max(0, Math.min(3, Math.floor(stage ?? 1)))];
/** the heap of material lies on the side of the plot that looks to the village */
export function heapOf(plot) { const d = hypot(L.HEARTH.x - plot.x, L.HEARTH.z - plot.z) || 1, r = (plot.r || 3.1) + 3.2; return { x: plot.x + (L.HEARTH.x - plot.x) / d * r, z: plot.z + (L.HEARTH.z - plot.z) / d * r }; }
/** k even: at the heap, k odd: at the next stretch of wall, going around the house */
export function plotPlace(plot, stage, k, seed = 0) {
  const B = buildLook(stage), h = heapOf(plot); if (k % 2 === 0) { const a = atan2(h.z - plot.z, h.x - plot.x) + (seed % 2 ? 1 : -1) * (0.9 + (seed % 3) * 0.35), x = h.x + cos(a) * 1.05, z = h.z + sin(a) * 1.05; return { ...face(x, z, h.x, h.z), anim: 'gather', tools: null, way: null, load: null, carry: null, stay: 2.6 }; }
  const a = seed * 1.7 + (k >> 1) * 1.15, r = (plot.r || 3.1) + (B.anim === 'thatch' ? 0.85 : 0.6); return { ...face(plot.x + cos(a) * r, plot.z + sin(a) * r, plot.x, plot.z), anim: B.anim, tools: B.tools, way: B.way, load: B.load, carry: B.carry, stay: B.stay + (seed % 4) };
}
export const SPEED = { out: 1.9, back: 1.65, elder: 0.82 };
export const HIDE_R = 130, HUNT_EXIT = { x: 7, z: -127 };           // north of the settlement, over the rise
const face = (x, z, tx, tz) => ({ x, z, ry: atan2(tx - x, tz - z) });
const H = L.HEARTH, fromHearth = (p) => hypot(p.x - H.x, p.z - H.z);
/** woodland edge: fallen wood near the village if the plant module offers any, else the near side of the closest grove. k = which bough (they walk from one to the next) */
export function woodPlace(nodes, k = 0) {
  const Z = [...L.ZONES.pistachio, ...L.ZONES.almond, ...L.ZONES.hawthorn, ...L.ZONES.oak].map((z) => { const d = fromHearth(z), e = z.r * 0.62; return { x: z.x + (H.x - z.x) / d * e, z: z.z + (H.z - z.z) / d * e, d: d - e }; }).filter((z) => z.x > L.HEARTH.x - 104 && z.x < 112 && z.z > -114 && z.z < 106).sort((a, b) => a.d - b.d)[0];
  const near = (nodes || []).filter((n) => { const d = fromHearth(n); return d > 42 && d < 120 && n.x > -108 && n.x < 112 && n.z > -114 && n.z < 106; }).sort((a, b) => fromHearth(a) - fromHearth(b));
  if (near.length) { const f = near[0], g = near.filter((n) => hypot(n.x - f.x, n.z - f.z) < 16), n = g[k % g.length], d = fromHearth(n), s = 0.75; return face(n.x + (H.x - n.x) / d * s, n.z + (H.z - n.z) / d * s, n.x, n.z); }
  const a = k * 2.4, r = k ? 2.6 + (k % 3) : 0, x = Z.x + cos(a) * r, z = Z.z + sin(a) * r; return { x, z, ry: a + 2 };
}
export { streamPlace };
/** where job `id` is done; k = number of the place there. world: {nodes, depth} */
export function jobPlace(place, k, world = {}, seed = 0) {
  if (place === 'wood') return woodPlace(world.nodes, k); if (place === 'stream') return streamPlace(world.depth || (() => 1), k);
  if (place === 'field') { const z = L.ZONES.einkorn[1]; return field(z.x + 3, z.z - 3, 13, k + 1, seed); }
  if (place === 'hunt') return { ...HUNT_EXIT, x: HUNT_EXIT.x + (k % 5) * 2.4 * (k % 2 ? 1 : -1), ry: Math.PI };
  if (place === 'plot') return plotPlace(world.plot || L.PLOTS[0], world.stage ?? 1, k * 2 + 1, seed);
  if (place === 'quarry') return quarry(k); return spot(place, k);
}
/** first of up to n places that nobody else uses, or a free spot next to the best one */
export function choosePlace(place, taken, ok, world, seed = 0, n = 3) { let first = null; for (let k = 0; k < n; k++) { const p = jobPlace(place, k, world, seed); first ??= p; if (ok(p.x, p.z) && taken.every((t) => hypot(t.x - p.x, t.z - p.z) >= 0.8)) return { ...p, k }; } return { ...freeSpot(first, taken, ok), k: 0 }; }
/** g itself, or the closest free position around it that still faces the same work. taken: [{x,z}] */
export function freeSpot(g, taken, ok = () => true, d = 0.8) {
  const free = (x, z) => taken.every((t) => hypot(t.x - x, t.z - z) >= d) && ok(x, z); if (free(g.x, g.z)) return g; const ry = g.ry || 0, fx = g.x + sin(ry), fz = g.z + cos(ry), a0 = ry - Math.PI / 2;
  for (const r of [0.9, 1.3, 1.8, 2.5, 3.4]) for (let k = 0; k < 14; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU / 14, x = g.x + sin(a) * r, z = g.z + cos(a) * r; if (free(x, z)) { const { perch, ...o } = g; return { ...o, x, z, ry: atan2(fx - x, fz - z) }; } } return g;
}
export const pathLength = (x, z, p) => { let l = 0; for (let i = 0; i < p.length; i += 2) { l += hypot(p[i] - x, p[i + 1] - z); x = p[i]; z = p[i + 1]; } return l; };
/** game hours a job lasts and the hour at which the way back has to start so that the load arrives in time */
export const jobHours = (id) => JOBS[id]?.hours ?? 2;
export const leaveAt = (until, metres, speed, hourSeconds = 45) => until - (metres / speed + 5) / hourSeconds;
/** another round fits before the job ends? */
export const roundFits = (now, until, metres, hourSeconds = 45) => until - now > (metres * 2 / 1.8 + 14) / hourSeconds;

// ---------------------------------------------------------------- children who tag along
export const FOLLOW = { near: 2.3, far: 3.1, lost: 60, wade: 0.16, max: 4.9 };
/** may a child be outside with the player now? */
export const followTime = (hour, night = 0) => hour >= 5.6 && hour < 20.6 && night < 0.6;
/** s: {d distance to the player, pv player speed, moving (this child was moving), sneak, depth water ahead, hour, night} -> {act: 'stay'|'go'|'wait'|'stop', speed, sneak} */
export function followStep(s, o = {}) { // o = reused result object
  o.speed = 0; o.sneak = !!s.sneak;
  if (s.d > FOLLOW.lost || !followTime(s.hour, s.night)) { o.act = 'stop'; return o; }
  if (s.d < (s.moving || s.pv > 0.3 ? FOLLOW.near : FOLLOW.far)) { o.act = 'stay'; return o; }
  if (s.depth > FOLLOW.wade) { o.act = 'wait'; return o; }
  const k = Math.min(s.max ?? FOLLOW.max, s.pv * 0.98 + (s.d - FOLLOW.near) * 0.95 + 0.35); o.act = 'go'; o.speed = s.sneak ? Math.min(1.5, k) : Math.max(0.9, k); return o;
}
/** place behind and beside the player; side = -1 | 1; yaw = where the player looks */
export const followPoint = (px, pz, yaw, side, o = [0, 0]) => { const b = 1.95, w = 1.05 * side, s = sin(yaw), c = cos(yaw); o[0] = px - s * b + c * w; o[1] = pz - c * b - s * w; return o; };
const GATES = []; L.onLayout(() => { GATES.length = 0; GATES.push(...L.HOUSES.map((h) => ({ x: h.x, z: h.z, gap: h.gap, r0: h.r - 0.6, r1: h.r + 1.7, w: 0.95, house: h.id })), ...[L.ENCLOSURE, L.KARAHAN, L.SAYBURC].map((e) => ({ x: e.x, z: e.z, gap: e.gap, r0: e.rInner, r1: e.rampEnd, w: e.gapHalfWidth }))); });
/** somebody standing in a doorway: -> [x, z] of the closest place beside it, or null */
export function clearDoorway(x, z) { for (const g of GATES) { const c = cos(g.gap), s = sin(g.gap), dx = x - g.x, dz = z - g.z, al = dx * c + dz * s, la = -dx * s + dz * c; if (al < g.r0 || al > g.r1 || Math.abs(la) > g.w) continue; if (!g.house && Math.abs(la) > g.w - 0.55) return null; const out = g.house ? Math.max(al, g.r1 - 0.5) + 0.4 : al, w = (g.house ? g.w + 0.6 : g.w - 0.4) * (la < 0 ? -1 : 1); return [g.x + c * out - s * w, g.z + s * out + c * w]; } return null; }
/** where a child waits while the player is inside house h */
export const besideDoor = (h, side = 1) => { const c = cos(h.gap), s = sin(h.gap), o = h.r + 1.5, w = 1.55 * side; return [h.x + c * o - s * w, h.z + s * o + c * w]; };
/** may somebody who is greeted wave, or only nod? by tools in the hands */
const BUSY_R = ['spear', 'staff', 'hammer', 'pick', 'scraper', 'handstone', 'awl', 'food', 'stick'], BUSY_L = ['bow', 'chisel', 'core'], BOTH = ['bundle', 'grain'];
export const freeHand = (tools) => { const t = [...tools]; if (t.some((k) => BOTH.includes(k))) return -1; const r = t.some((k) => BUSY_R.includes(k) || k === 'logs' || k === 'hide'), l = t.some((k) => BUSY_L.includes(k)); return !r ? 1 : !l ? 0 : -1; }; // 1 right, 0 left, -1 none
