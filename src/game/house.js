// v0.3: a house of one's own, built stage by stage with dry stone, posts and reed. Numbers: src/data/craftwork.js.
// state.house = null | {plot, shape, yaw, stage 0..4 (4 = roofed), work 0..1, stored, furniture, comfort, since}
import { HOUSE_STAGES, HOUSE_SHAPES, HOUSE_FURNITURE } from '../data/craftwork.js';
import { PLOTS, HEARTH } from '../world/layout.js';
import { clamp } from '../core/rng.js';
import { sunTimes } from '../core/astro.js';
import { addVital } from './vitals.js';
import { rngNext } from './rng.js';
import { ITEM_IDS } from '../data/items.js';
import { portionOf } from './inventory.js';
import { grow, tierIn, TIER } from './skills.js';
import { everyoneCloser } from './community.js';
import { R, HANDS } from './text.js';

export const HOUSE = { perDay: 3, hours: 1, roofed: HOUSE_STAGES.length, warming: 8 };
const H = HANDS.house, no = (reason, extra) => ({ ok: false, reason, ...extra }), r3 = (x) => Math.round(x * 1000) / 1000;
const total = (s, id) => (s.inv[id] || 0) + (s.storage[id] || 0);
export const roofed = (g) => (g.state.house?.stage ?? 0) >= HOUSE.roofed;
/** 0..1, felt while sleeping */
export const homeComfort = (g) => (roofed(g) ? g.state.house.comfort / 100 : 0);
const lacks = (h) => { const N = HOUSE_STAGES[h.stage].need; for (const id in N) if ((h.stored[id] || 0) < N[id]) return true; return false; };

export function houseStart(g, plotId, shape = 'round') {
  const s = g.state, plot = PLOTS.find((p) => p.id === plotId); if (s.over) return no(R.over); if (s.house) return no(H.already); if (!plot) return no(H.noPlot); if (!Object.hasOwn(HOUSE_SHAPES, shape)) return no(H.noShape);
  s.house = { plot: plot.id, shape, yaw: r3(Math.atan2(HEARTH.z - plot.z, HEARTH.x - plot.x)), stage: 0, work: 0, stored: {}, furniture: [], comfort: 0, since: s.day }; // the door looks toward the hearth
  g.emit('house', { stage: 0, finished: false }); g.toast(H.started, 'work'); g.note('houseStart'); return { ok: true, reason: null };
}

/** ok = a session could begin now. have = what lies at the site */
export function houseNeeds(g) {
  const s = g.state, h = s.house, need = {}; if (!h) return { stage: -1, need, work: 0, ok: false, reason: H.none }; if (roofed(g)) return { stage: h.stage, need, work: 0, ok: false, reason: H.done };
  const N = HOUSE_STAGES[h.stage].need; for (const id in N) need[id] = { need: N[id], have: h.stored[id] || 0 };
  const sun = sunTimes(s.season), light = s.hour >= sun.rise - 0.2 && s.hour <= sun.set + 0.1;
  const reason = s.over ? R.over : lacks(h) ? H.material : !light ? H.dark : s.weather.storm > 0.55 ? H.storm : g.today().build >= HOUSE.perDay ? H.enough : s.vitals.energy < 12 ? R.tooTired : null;
  return { stage: h.stage, need, work: h.work, ok: !reason, reason };
}
/** from the pack first, then from the store; never more than the stage asks for */
export function houseDeliver(g, id, n = Infinity) {
  const s = g.state, h = s.house, bad = (reason) => no(reason, { given: 0 }); if (s.over) return bad(R.over); if (!h) return bad(H.none); if (roofed(g)) return bad(H.done);
  const N = HOUSE_STAGES[h.stage].need; if (!Object.hasOwn(N, id)) return bad(H.notNeeded(id)); const left = N[id] - (h.stored[id] || 0); if (left <= 0) return bad(H.plenty(id)); if (!total(s, id)) return bad(H.haveNone(id));
  const given = Math.min(left, total(s, id), n === Infinity || n == null ? Infinity : Math.max(1, Math.floor(+n) || 1)), own = Math.min(given, s.inv[id] || 0); g.inv.remove(id, own); if (given > own) g.inv.storeRemove(id, given - own);
  h.stored[id] = (h.stored[id] || 0) + given; return { ok: true, given, reason: null };
}
/** adds `sessions` of work; a stage that is all but done counts as done */
function build(g, sessions) {
  const h = g.state.house, S = HOUSE_STAGES[h.stage]; h.work = r3(h.work + sessions / S.work); if (h.work < 0.88) return null;
  const stage = h.stage++; h.work = 0; h.stored = {}; const done = roofed(g); if (done) { h.since = g.state.day; g.state.stats.houses++; }
  g.toast(H.stage[stage], done ? 'bond' : 'work'); if (done) { g.addBond(HOUSE.warming); everyoneCloser(g, 1); }   // the neighbours bring the first fire
  g.emit('house', { stage: h.stage, finished: done }); return stage;
}
/** one session of about an hour. finished = the roof is closed; stageDone = the stage this session completed, or null */
export function houseWork(g, quality = 0.6) {
  const s = g.state, out = (ok, reason, extra) => ({ ok, stage: s.house?.stage ?? -1, work: s.house?.work ?? 0, reason, finished: false, ...extra }), n = houseNeeds(g); if (!n.ok) return out(false, n.reason);
  const q = clamp(Number.isFinite(quality) ? quality : 0.6), numb = s.vitals.warmth < 30 || s.vitals.warmth > 82; g.today().build++; s.stats.work++; addVital(g, 'energy', -7);
  g.advance(HOUSE.hours, { moving: 'idle', working: true }, 'work'); if (s.over) return out(false, R.over);
  const stageDone = s.house.stage === n.stage ? build(g, (0.66 + 0.46 * q) * TIER.build[tierIn(g, 'build')] * (numb ? 0.8 : 1)) : null; // a helper may have closed the stage meanwhile
  grow(g, 'build', q, 1.2); g.note('houseWork'); return out(true, null, { finished: stageDone !== null && roofed(g), stageDone, left: Math.max(0, HOUSE.perDay - g.today().build) });
}
/** may somebody go and build? null, or why not */
export function houseGate(g) {
  const s = g.state, h = s.house; if (!h) return H.none; if (roofed(g)) return H.done; return lacks(h) ? H.material : s.hour + 2 > sunTimes(s.season).set ? H.dark : null;
}
/** a neighbour's good session; false when there was nothing to build with */
export function houseHelp(g, k = 1) { const h = g.state.house; if (!h || roofed(g) || lacks(h)) return false; build(g, k); return true; }

export function houseFurnish(g, id) {
  const s = g.state, h = s.house, F = Object.hasOwn(HOUSE_FURNITURE, id) ? HOUSE_FURNITURE[id] : null; if (s.over) return no(R.over); if (!h) return no(H.none); if (!roofed(g)) return no(H.notRoofed); if (!F) return no(H.noFurniture); if (h.furniture.includes(id)) return no(H.furnished);
  if (id === 'slab' && !s.design) return no(HANDS.slabDesign); for (const i in F.need) if (total(s, i) < F.need[i]) return no(H.lacks(i, F.need[i])); if (s.vitals.energy < 6) return no(R.tooTired);
  for (const i in F.need) { const st = Math.min(F.need[i], s.storage[i] || 0); if (st) g.inv.storeRemove(i, st, true); if (F.need[i] > st) g.inv.remove(i, F.need[i] - st); }
  h.furniture.push(id); h.comfort = Math.min(100, h.furniture.reduce((a, f) => a + HOUSE_FURNITURE[f].comfort, 0)); addVital(g, 'energy', -3); grow(g, 'build', 0.6, 0.4); g.advance(0.4, { moving: 'idle' }, 'work');
  g.toast(H.furnish(id), 'good'); g.emit('house', { stage: h.stage, finished: true, furniture: id }); return { ok: true, reason: null, comfort: h.comfort };
}

/** mornings: a loved home warms belonging a little; in winter damp and mice get at the food unless there is a store in the house */
export function dawnHouse(g) {
  const s = g.state, F = roofed(g) ? s.house.furniture : []; if (F.includes('horns')) g.addBond(0.5, true); if (F.includes('slab')) g.addBond(0.6, true);
  if (s.season !== 'winter' || s.day < s.year.from + 2 || F.includes('store')) return;
  let kept = 0; const foods = ITEM_IDS.filter((id) => portionOf(id) >= 0.3 && s.storage[id] > 0); for (const id of foods) kept += portionOf(id) * s.storage[id]; if (kept < 4) return;
  const id = foods[Math.floor(rngNext(g.priv.rng, 'wild') * foods.length)]; g.inv.storeRemove(id, Math.min(s.storage[id], Math.max(1, Math.round(kept * 0.1 / portionOf(id))))); g.priv.community.news.push('wild:mice');
}
