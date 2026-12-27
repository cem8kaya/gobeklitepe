// Gathering, mining, butchering and crafting.
import { ITEMS } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { addVital } from './vitals.js';
import { rngNext } from './rng.js';
import { BASKET_CAP, edgeOf, edgePower } from './inventory.js';
import { siteOf, isAway, anyFire, troughOf, useTrough } from './place.js';
import { addTie } from './network.js';
import { grow, tierIn, valueOf, TIER, RECIPE_SKILL, isGraded, gradeFor, handScore, lifeOf, powerOf, scaled } from './skills.js';
import { R, TOAST, HANDS, NET } from './text.js';
import { pickedSeed } from './year.js';

const no = (reason, extra) => ({ ok: false, got: {}, reason, ...extra });
const BY_ID = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

// [least, most] by hand, and with a flint blade
const FORAGE = {
  einkorn: { hand: [1, 2], blade: [3, 4] }, barley: { hand: [1, 2], blade: [3, 4] },
  lentil: { hand: [1, 2] }, almond: { hand: [2, 4] }, pistachio: { hand: [2, 4] }, hawthorn: { hand: [2, 4] }, herbs: { hand: [2, 3] }, acorn: { hand: [2, 3] },
  fiber: { hand: [1, 2], blade: [3, 4] }, wood: { hand: [2, 3] }, stick: { hand: [1, 2] },
};
const MINE = { flint: [2, 3], basalt: [1, 1], limestone: [1, 2], ochre: [1, 2] };
export const CARCASS = {
  gazelle: { meat_raw: 4, hide_raw: 1, tendon: 2, bone: 2, fat: 1, horn: 1 },
  aurochs: { meat_raw: 14, hide_raw: 3, tendon: 5, bone: 6, fat: 4, horn: 2 },
  boar:    { meat_raw: 7, hide_raw: 1, tendon: 2, bone: 3, fat: 3 },
  sheep:   { meat_raw: 5, hide_raw: 1, tendon: 2, bone: 2, fat: 2, horn: 2 },
  onager:  { meat_raw: 9, hide_raw: 2, tendon: 4, bone: 4, fat: 2 },
  fox:     { meat_raw: 1, hide_raw: 1, tendon: 1, bone: 1 },
  wolf:    { meat_raw: 2, hide_raw: 1, tendon: 2, bone: 2, fat: 1 },
  leopard: { meat_raw: 3, hide_raw: 1, tendon: 2, bone: 2, fat: 1 },
  crane:   { meat_raw: 1, feather: 5, bone: 1 },
  vulture: { feather: 5, bone: 1 },
};
const SMALL = { meat_raw: 1, bone: 1 };
const PICK_ORDER = ['tendon', 'fat', 'hide_raw', 'meat_raw', 'bone', 'horn', 'feather']; // light and precious parts first

const range = (g, [a, b]) => a + Math.floor(rngNext(g.priv.rng, 'loot') * (b - a + 1));

/** item: what is picked; plant: the plant it grows on (used when the item alone says nothing) */
export function gather(g, item, plant) {
  const s = g.state; if (s.over) return no(R.over);
  const id = FORAGE[item] ? item : FORAGE[plant] ? plant : null; if (!id) return no(R.nothingHere);
  const F = FORAGE[id], room = g.inv.room(id); if (room < 1) return no(R.tooHeavy(id));
  const cut = F.blade && edgeOf(g);
  let n = cut ? scaled(g, range(g, F.blade), edgePower(g, cut)) : range(g, F.hand); const twig = id === 'wood' && rngNext(g.priv.rng, 'loot') < 0.3; if (cut) g.inv.wearTool(cut, 1);
  n = Math.min(n, room); const got = { [id]: n }; g.inv.add(id, n);
  if (twig && g.inv.room('stick') >= 1) { g.inv.add('stick', 1); got.stick = 1; }
  addVital(g, 'energy', id === 'wood' ? -0.6 : -0.25); s.stats.gathered += n; g.note('gather', id, n);
  return { ok: true, got };
}

export function mine(g, item) {
  const s = g.state; if (s.over) return no(R.over); if (!MINE[item]) return no(R.nothingHere);
  const room = g.inv.room(item); if (room < 1) return no(R.tooHeavy(item));
  let n = range(g, MINE[item]);
  if (!g.inv.has('hammerstone')) n = 1; else { n = scaled(g, n, powerOf(g, 'hammerstone')); if (item !== 'ochre' && item !== 'basalt') g.inv.wearTool('hammerstone', 1); }
  n = Math.min(n, room); g.inv.add(item, n); addVital(g, 'energy', -1.2); s.stats.gathered += n;
  return { ok: true, got: { [item]: n } };
}

export function butcher(g, species) {
  const s = g.state; if (s.over) return no(R.over); const edge = edgeOf(g, true); if (!edge) return no(R.needBladeButcher);
  const parts = { ...(CARCASS[species] || SMALL) }, got = {}, stored = {}; let any = false;
  if (parts.meat_raw) parts.meat_raw = scaled(g, parts.meat_raw, 1 + TIER.meat[tierIn(g, 'hunt')] + 0.5 * (edgePower(g, edge) - 1)); // a keen edge and a practised eye waste less
  if (edge === 'obsidian_blade' && parts.hide_raw && rngNext(g.priv.rng, 'loot') < 0.2) parts.hide_raw++;
  for (const id of PICK_ORDER) {
    const n = parts[id] || 0; if (!n) continue; const fit = Math.min(n, g.inv.room(id));
    if (fit > 0) { g.inv.add(id, fit); got[id] = fit; } if (n > fit) { stored[id] = n - fit; any = true; }
  }
  const big = (parts.meat_raw || 0) >= 7;
  g.inv.wearTool(edge, big ? 3 : 2); addVital(g, 'energy', big ? -4 : -2);
  if (any && isAway(g)) { const site = siteOf(g); if (site) { g.toast(NET.hostsCarry, 'bond'); addTie(g, site, 2, { deal: true }); g.addBond(0.8); } }                                 // the hosts eat well tonight
  else if (any) { for (const id in stored) g.inv.storeAdd(id, stored[id]); g.toast(TOAST.helped, 'bond'); g.addBond(0.8); } // nothing is wasted: others carry the rest to the store
  s.stats.hunted++; s.hunts[species] = (s.hunts[species] || 0) + 1; grow(g, 'hunt', 0.7, big ? 1 : CARCASS[species] ? 0.8 : 0.3); g.note('butcher', species);
  return { ok: true, got, stored };
}

/** the ingredient set to use: the main one, else the alternative; blades may also be struck from obsidian */
function pickInputs(g, r) {
  const has = (set) => Object.keys(set).every((id) => g.inv.has(id, set[id]));
  if (has(r.in)) return r.in; if (r.alt && has(r.alt)) return r.alt;
  if (r.id === 'blade' && g.inv.has('obsidian')) return { obsidian: 1 };
  return null;
}
function check(g, r) {
  const s = g.state, missing = [], inputs = pickInputs(g, r), water = s.sips + Math.floor(troughOf(g)); let reason = null;
  if (!inputs) { for (const id in r.in) { const have = g.inv.count(id); if (have < r.in[id]) missing.push({ id, need: r.in[id], have }); } reason = R.missing; }
  for (const t of r.tool || []) if (!(t === 'blade' ? edgeOf(g) : g.inv.has(t))) { missing.push({ tool: t }); reason ??= R.missingTool(t); }
  if (r.water && water < r.water) { missing.push({ water: r.water, have: water }); reason ??= R.needWater; }
  if (r.station === 'hearth' && !anyFire(g)) { missing.push({ fire: true }); reason ??= R.needFire; }
  if (!missing.length && s.vitals.energy < r.energy + 1) reason = R.tooTired;
  return { ok: !missing.length && !reason, missing, reason, inputs };
}
export function recipesAt(g, station = 'hand') {
  return RECIPES.filter((r) => r.station === (station || 'hand')).map((recipe) => { const { ok, missing, reason } = check(g, recipe); return { recipe, ok, missing, reason }; });
}

export function craft(g, recipeId, quality = 0.6) {
  const s = g.state, r = BY_ID[recipeId]; if (s.over) return no(R.over); if (!r) return no(R.noRecipe);
  const q = Number.isFinite(quality) ? Math.min(1, Math.max(0, quality)) : 0.6, c = check(g, r); if (!c.ok) return no(c.reason, { missing: c.missing });
  const [skill, weight] = RECIPE_SKILL[r.id] || [], tier = skill ? tierIn(g, skill) : 0, knapped = skill === 'knap' && c.inputs.flint > 0;
  const out = { ...r.out };
  if (r.id === 'arrows') out.arrow = 3 + Math.round(q * 4);
  if (r.id === 'beads') out.beads = 3 + Math.round(q * 2);
  let delta = 0; for (const id in out) delta += out[id] * ITEMS[id].w; for (const id in c.inputs) delta -= c.inputs[id] * ITEMS[id].w;
  if (delta > 0 && s.load + delta > s.cap + (out.basket && !s.inv.basket ? BASKET_CAP : 0)) return no(R.tooHeavy(Object.keys(out)[0]));
  const ruined = q < TIER.shatter[tier] && r.mini === 'knap' && c.inputs.flint > 0;    // flint can shatter; everything else always gives something
  if (ruined) g.inv.remove('flint', 1); else for (const id in c.inputs) g.inv.remove(id, c.inputs[id]);
  for (const t of r.tool || []) g.inv.wearTool(t === 'blade' ? edgeOf(g) : t, 1);
  if (r.water) { const skin = Math.min(s.sips, r.water); s.sips -= skin; useTrough(g, r.water - skin); g.inv.recalc(); }
  addVital(g, 'energy', -r.energy);
  g.advance(r.hours * (skill === 'hide' || skill === 'weave' ? TIER.time[tier] : 1), { moving: 'idle', heat: r.station === 'hearth' ? Math.max(0.6, g.act.heat || 0) : g.act.heat }, 'work');
  if (s.over) return no(R.over);
  if (ruined) { grow(g, 'knap', 0, 0.5); return no(R.flintBroke, { failed: true }); }                          // a broken core teaches too
  if (r.id === 'flour' && q >= 0.8 && rngNext(g.priv.rng, 'loot') < 0.35) out.flour++;
  let grade; const res = { ok: true, got: out, quality: q };
  for (const id in out) {
    if (!isGraded(id)) { g.inv.add(id, out[id]); continue; }
    const own = id === 'obsidian_blade', obs = !!c.inputs.obsidian && !own, v = skill ? valueOf(g, skill) : 0; grade = gradeFor(handScore(g, r, q, v) + (obs ? 0.2 : own ? 0.1 : 0), v);   // obsidian takes a far keener edge
    const D = ITEMS[id].dur, life = D ? Math.max(2, Math.round(D * lifeOf(grade) * (0.94 + 0.1 * q) * (obs ? 1.25 : 1))) : 0; g.inv.add(id, out[id], { durs: Array(out[id]).fill(life), grades: Array(out[id]).fill(grade) }); res.grade = grade;
  }
  if (knapped && tier && rngNext(g.priv.rng, 'loot') < TIER.spare[tier] && g.inv.room('flint') >= 1) { g.inv.add('flint', 1); res.saved = { flint: 1 }; g.toast(HANDS.spare, 'good'); }
  if (r.id === 'seed') pickedSeed(g, q); if (skill) grow(g, skill, q, weight); if (skill === 'knap' && grade >= 1) g.note('sound', r.id);
  s.stats.crafted++; g.note('craft', r.id); return res;
}
