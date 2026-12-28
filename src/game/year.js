// v0.5 "Yılın çarkı": seasons that follow one another within one life, what the weeks between them cost, getting ready for winter,
// the first trial with sowing, and the life that goes on with one of the children. Numbers: src/data/year.js.
// state.year = {start, turns, from, gen, name, who, log, line}; state.trial = null | {stage, sown, seeds, care, tended, kept, crops}. priv.year = {base, pick, told}.
// A season is over after SEASON_DAYS days, but it turns only when main calls turnSeason(): the world is built anew for it. Until then the old one simply goes on.
import { YEAR, SEASON_DAYS, seasonAfter, HARD, KEEP, SPOIL, DRY_STORE, WEEKS, PREP, READY, readyTier, TRIAL, HEIR, childName } from '../data/year.js';
import { SKILLS } from '../data/craftwork.js';
import { SITE_IDS } from '../data/network.js';
import { clamp } from '../core/rng.js';
import { sunTimes } from '../core/astro.js';
import { addVital } from './vitals.js';
import { rngNext } from './rng.js';
import { START_HOUR, phaseAt } from './clock.js';
import { initWeather } from './weather.js';
import { portionOf } from './inventory.js';
import { freeSocket, passed, withStone } from '../data/kin.js';
import { CHILDREN, seasonCommunity, stepCommunity, passRelations } from './community.js';
import { stepNetwork, tie } from './network.js';
import { newDayTasks } from './tasks.js';
import { isAway } from './place.js';
import { R, NET, YEAR_TEXT } from './text.js';

const no = (reason, extra) => ({ ok: false, reason, ...extra }), r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100, rnd = (g) => rngNext(g.priv.rng, 'year');
const FOODS = Object.keys(KEEP).sort((a, b) => KEEP[a].keep - KEEP[b].keep), worthOf = (id) => KEEP[id]?.worth ?? portionOf(id);   // what spoils first is eaten first
const LOG = 12;

export const freshYear = (season) => ({ start: season, turns: 0, from: 1, gen: 1, name: null, who: null, handover: false, log: [], line: [] });
export const freshYearPriv = () => ({ base: {}, pick: 0.5, told: 0 });
/** a save from before the seasons turned has its whole season still ahead of it */
export function adoptYear(state, priv) { state.year.start = state.season; state.year.from = state.day; priv.year.base = { ...state.stats }; }

/** the stone the last ones raised takes its place among the old ones, and another place in the ring falls empty. An unfinished stone waits for the heir */
function leaveStone(s, gen, name) {
  const p = s.pillar; if (p.stage < 5) return p.stage || p.progress ? 'left' : 'none';
  s.raised = withStone(s.raised, { gen, name, motif: p.motif || 'fox', design: p.motif === 'own' && s.design ? structuredClone(s.design) : null, socket: freeSocket(s.raised) });
  s.pillar = { stage: 0, progress: 0, motif: null }; s.won = false; return 'new';
}
/** a save of v0.5: the stone of the generation before is still in the player's place, and there is nothing left to do at the quarry */
/** the raised stones of a saved state, also of an older save that has not been opened yet */
export function stonesOf(s) { if (s.raised) return s.raised; if (!s.year) return []; const c = { year: s.year, pillar: { ...s.pillar }, design: s.design, raised: [] }; adoptStone(c); return c.raised; }
export function adoptStone(s) { const l = s.year.line.at(-1); if (l?.pillar && s.pillar.stage >= 5) leaveStone(s, l.gen, l.name); }

// ---- where in the year ----
/** the choice of the first season goes on being felt; the first season itself is as it always was */
export const hard = (s) => (s.year?.turns ? HARD[s.year.start] ?? 1 : 1);
const past = (s) => s.day - s.year.from + 1;
const isDue = (s) => s.day >= s.year.from + SEASON_DAYS && s.hour >= 5;
function turnReason(g) {
  const s = g.state; if (s.over) return R.over; if (s.journey) return NET.onRoad; if (!isDue(s)) return YEAR_TEXT.notYet(Math.max(1, SEASON_DAYS - past(s) + 1)); return s.site.id !== 'home' ? YEAR_TEXT.away : null;
}
/** day = 1.. of this season, left = days after today. due: the season is over; ok: it could turn right now */
export function seasonView(g) {
  const s = g.state, Y = s.year, day = past(s), reason = turnReason(g);
  return { season: s.season, next: seasonAfter(s.season), day, length: SEASON_DAYS, left: Math.max(0, SEASON_DAYS - day), due: isDue(s), ok: !reason, reason, year: Math.floor(Y.turns / 4) + 1, turns: Y.turns, start: Y.start, gen: Y.gen, wheel: YEAR.map((id) => ({ id, now: id === s.season })), full: (Y.turns + 1) % 4 === 0, handover: canPass(g) };
}

// ---- food that keeps and food that does not ----
const dryStore = (g) => (g.state.house?.stage ?? 0) >= 4 && g.state.house.furniture.includes('store');
const have = (s, id) => (s.inv[id] || 0) + (s.storage[id] || 0);
function takeAway(g, id, n) { const s = g.state, a = Math.min(n, s.storage[id] || 0); if (a) g.inv.storeRemove(id, a, true); if (n > a) g.inv.remove(id, n - a); }
/** nights: fresh food goes bad in the store and in the pack, quicker in the heat. Called at dawn, before anybody brings something new. -> true when it was enough to notice */
export function dawnStore(g) {
  const s = g.state, k = SPOIL[s.season]; if (s.day < 2) return false; const lost = {};
  for (const id of FOODS) {
    const p = KEEP[id].night * k; if (!p) continue;
    for (const src of ['storage', 'inv']) { const n = s[src][id] || 0; if (!n) continue; const x = n * p * (src === 'storage' && dryStore(g) ? DRY_STORE : 1), f = Math.floor(x), m = Math.min(n, f + (rnd(g) < x - f ? 1 : 0)); if (!m) continue; if (src === 'inv') g.inv.remove(id, m); else g.inv.storeRemove(id, m); lost[id] = (lost[id] || 0) + m; }
  }
  return Object.keys(lost).some((id) => worthOf(id) * lost[id] >= 0.6);
}

// ---- ready for winter? ----
/** four measures and the whole, each 0..1. Raw grain counts as what it can become */
export function prepView(g) {
  const s = g.state, h = s.house, roofed = (h?.stage ?? 0) >= 4; let food = 0; for (const id of FOODS) if (KEEP[id].keep >= 0.5) food += worthOf(id) * have(s, id);
  const warm = (id) => (s.inv[id] || s.storage[id] ? 1 : 0), wear = 0.7 * warm('cloak') + 0.3 * warm('sandals'), roof = 0.5 + (roofed ? 0.25 : 0) + (dryStore(g) ? 0.25 : 0), wood = have(s, 'wood');
  const out = { food: { have: r1(food), full: PREP.food.full, k: clamp(food / PREP.food.full) }, wood: { have: wood, full: PREP.wood.full, k: clamp(wood / PREP.wood.full) }, wear: { have: { cloak: !!warm('cloak'), sandals: !!warm('sandals') }, k: r2(wear) }, roof: { have: { own: roofed, store: dryStore(g) }, k: r2(roof) } };
  let k = 0; for (const id in PREP) k += PREP[id].weight * out[id].k; k = r2(k); const tier = readyTier(k); return { ...out, k, tier, name: { tr: READY[tier].tr, en: READY[tier].en } };
}
/** the weeks nobody plays: the household eats, burns wood and mends; neighbours close half of a gap. Nobody dies of them */
function passWeeks(g, to, prep) {
  const s = g.state, W = WEEKS[to], v = s.vitals, eaten = {}, spoiled = {}, dry = dryStore(g); let left = W.food;
  for (const id of FOODS) { const w = worthOf(id); if (!(w > 0)) continue; const n = Math.min(have(s, id), Math.ceil(left / w - 1e-9)); if (n > 0) { takeAway(g, id, n); eaten[id] = n; left = Math.max(0, left - n * w); } if (left <= 0.01) break; }
  for (const id of FOODS) { const n = have(s, id), keep = KEEP[id].keep, k = keep && dry ? 1 - (1 - keep) * DRY_STORE : keep, bad = n - Math.round(n * k); if (bad > 0) { takeAway(g, id, bad); spoiled[id] = bad; } }
  const burned = Math.min(W.wood, have(s, 'wood')); if (burned) takeAway(g, 'wood', burned);
  const lack = left < 0.3 ? 0 : r1(left), helped = v.bond >= 35 ? r1(lack / 2) : 0, noWood = W.wood - burned, f = (lack - helped) / W.food, w = noWood / W.wood, bare = W.cold * (1 - (0.75 * prep.wear.k + 0.25 * prep.roof.k));
  Object.assign(v, { health: Math.round(clamp(95 - 28 * f - (W.cold > 0.5 ? 18 : 5) * w - 18 * bare, 35, 100)), hunger: Math.round(clamp(74 - 38 * f, 28, 100)), water: 66, energy: Math.round(clamp(90 - 22 * f - 12 * w * W.cold - 8 * bare, 45, 100)), warmth: Math.round(clamp((to === 'winter' ? 45 : 49) - 12 * w * W.cold - 8 * bare, 30, 50)), breath: 100 });
  return { eaten, spoiled, burned, need: { ...W }, short: { food: lack, wood: noWood, warm: r2(bare) }, helped, vitals: { health: v.health, hunger: v.hunger, energy: v.energy, warmth: v.warmth } };
}

// ---- the turn ----
const DEEDS = ['gathered', 'hunted', 'crafted', 'work', 'shared', 'rituals', 'tasks', 'talks', 'requests', 'lessons', 'journeys', 'snares', 'drives'];
/** what this season held; counted from the day it began */
export function deeds(g) { const a = g.priv.year.base, b = g.state.stats, out = {}; for (const k of DEEDS) { const n = r1((b[k] || 0) - (a[k] || 0)); if (n > 0) out[k] = n; } return out; }
/** what goes along into the next season */
function carried(g) {
  const s = g.state, rel = s.community.rel, close = Object.keys(rel).filter((id) => rel[id] >= 60).length;
  return { house: s.house ? { stage: s.house.stage, comfort: s.house.comfort } : null, skills: Object.fromEntries(Object.keys(SKILLS).filter((id) => s.skills[id] >= 1).map((id) => [id, r1(s.skills[id])])), friends: close, ties: SITE_IDS.map((id) => ({ id, tier: tie(g, id).tier })).filter((t) => t.tier > 0), pillar: s.pillar.stage, known: s.known.length };
}
/** everything that was under way comes to its end */
function wrapUp(g) {
  const s = g.state, P = g.priv; for (const h of s.community.helpers) h.until = { day: 1, hour: 0 }; stepCommunity(g); for (const v of s.network.visitors) v.until = { day: 1, hour: 0 }; P.network.next = null; stepNetwork(g);
  s.snares = []; Object.assign(P.hunt, { last: 0, on: false, helpers: [], t0: 0, meal: false }); s.network.news = [];
}
export function turnSeason(g) {
  const s = g.state, Y = s.year, reason = turnReason(g); if (reason) return no(reason);
  const from = s.season, to = seasonAfter(from), prep = prepView(g), did = deeds(g), days = s.day - Y.from; g.asleep = true; wrapUp(g);
  const weeks = passWeeks(g, to, prep), trial = turnTrial(g, to); s.season = to; Y.turns++;
  if (s.hour > 6.5) s.day++; s.hour = Math.max(START_HOUR, s.hour > 6.5 ? 0 : s.hour); s.phase = phaseAt(s.hour); Y.from = s.day; Y.handover = Y.turns % 4 === 0;
  startSeason(g); if (!weeks.short.food && !weeks.short.wood) g.addBond(1.5, true); g.asleep = false;
  Y.log.push({ season: from, days, ready: prep.tier, helped: weeks.helped }); if (Y.log.length > LOG) Y.log.shift();
  g.emit('season', { from, to }); return { ok: true, reason: null, from, to, days, year: Math.floor(Y.turns / 4) + 1, turns: Y.turns, full: Y.handover, deeds: did, prep, weeks, trial, carry: carried(g), heirs: Y.handover ? heirs(g) : [] };
}
/** weather, fires, neighbours and tasks of a first morning */
function startSeason(g) {
  const s = g.state, P = g.priv, winter = s.season === 'winter', base = (s.day - 1) * 24; initWeather(g, base); s.feels = s.weather.temp; P.bodyWet = 0; P.dmg = {}; P.warned = {}; P.day.n = 0; Object.assign(P.community, { asked: {} }); Object.assign(P.year, { base: { ...s.stats }, told: 0 });
  Object.assign(s.hearth, { fuel: 0.15, lit: false, ember: 0.5 }); Object.assign(s.home, { fuel: winter ? 0.25 : 0, lit: false, ember: winter ? 0.4 : 0 }); s.trough = s.season === 'summer' ? 3 : 6; s.buffs = { calm: 0, vision: 0 }; s.vision = s.winded = false; s.wear.ochre = false; s.site.rites = Object.fromEntries(Object.entries(s.site.rites).map(([id, r]) => [id, { ...r, day: 0 }]));
  for (const id of ['cloak', 'sandals']) if (s.inv[id]) s.wear[id] = winter || (s.wear[id] && !(id === 'cloak' && s.season === 'summer'));   // whoever has a cloak at hand has long put it on, and taken it off again
  seasonCommunity(g); newDayTasks(g);
}
/** mornings: the player hears of spoiled food, and once that the season is ending */
export function dawnYear(g, spoiled) {
  const s = g.state, P = g.priv.year, v = seasonView(g); if (spoiled) g.priv.community.news.push('wild:spoiled'); if (s.year.handover && s.day > s.year.from) s.year.handover = false; shatter(g);
  if (P.told < 1 && v.left === 1 && !v.due) { P.told = 1; g.priv.community.news.push('year:' + v.next); }
}

// ---- the trial plot ----
const T = YEAR_TEXT.trial;
export const freshTrial = () => ({ stage: 'empty', sown: null, seeds: 0, care: 0, tended: 0, kept: TRIAL.kept, crops: 0 });
/** what can be done there now. action: open | sow | tend | wait | harvest */
export function trialView(g) {
  const s = g.state, t = s.trial, sun = sunTimes(s.season), light = s.hour >= sun.rise - 0.2 && s.hour <= sun.set + 0.1, seeds = have(s, 'seed');
  const base = { stage: t?.stage ?? 'wild', seeds: t?.seeds ?? 0, care: t?.care ?? 0, kept: t?.kept ?? TRIAL.kept, crops: t?.crops ?? 0, have: seeds, thin: t?.sown === 'spring' };
  const gate = s.over ? R.over : isAway(g) ? (s.journey ? NET.onRoad : NET.onlyHome) : !light ? T.dark : s.weather.storm > 0.55 ? T.storm : s.vitals.energy < 10 ? R.tooTired : null;
  const out = (action, reason) => ({ ...base, action, ok: !(gate || reason), reason: gate || reason || null });
  if (!t) return out('open', null); if (t.stage === 'empty') return out('sow', !TRIAL.sow.includes(s.season) ? T.when[s.season] : seeds < TRIAL.min ? T.noSeed(TRIAL.min) : null);
  if (t.stage === 'ripe') return out('harvest', null); return t.tended === s.day ? out('wait', T.tended) : out('tend', null);
}
/** one visit; score 0..1 from the hands */
export function trialWork(g, score = 0.6) {
  const s = g.state, v = trialView(g), q = clamp(Number.isFinite(score) ? score : 0.6); if (!v.ok) return no(v.reason, { action: v.action, stage: v.stage }); const got = {}, P = g.priv.year; let hours = 0.5, cost = -2, line = null;
  if (v.action === 'open') { s.trial = freshTrial(); hours = 1; cost = -7; line = T.opened; }
  else if (v.action === 'sow') { const n = Math.min(TRIAL.max, v.have), t = s.trial; takeAway(g, 'seed', n); Object.assign(t, { stage: 'sown', sown: s.season, seeds: r1(n * (0.85 + 0.15 * q)), care: 0, tended: s.day }); t.kept = r2(Math.min(TRIAL.keptMax, t.kept + (t.crops ? TRIAL.gain[0] + (TRIAL.gain[1] - TRIAL.gain[0]) * P.pick : 0))); hours = 0.6; cost = -4; line = T.sown[s.season]; }
  else if (v.action === 'tend') { const t = s.trial; t.care = r2(Math.min(1, t.care + TRIAL.care * (0.7 + 0.6 * q))); t.tended = s.day; line = T.tend[t.stage]; }
  else { const t = s.trial, n = Math.max(1, Math.round(t.seeds * TRIAL.yield[t.sown] * (0.8 + 0.4 * q))), fit = Math.min(n, g.inv.room('einkorn')); if (fit) g.inv.add('einkorn', fit); if (n > fit) g.inv.storeAdd('einkorn', n - fit); got.einkorn = n; Object.assign(t, { stage: 'empty', sown: null, seeds: 0, care: 0, crops: t.crops + 1 }); hours = 0.7; cost = -3; line = T.reaped; g.addBond(1.5); }
  addVital(g, 'energy', cost); g.advance(hours, { moving: 'idle', working: true }, 'work'); if (s.over) return no(R.over, { action: v.action, stage: v.stage });
  g.note('trial', v.action); g.emit('trial', { stage: s.trial.stage, action: v.action }); return { ok: true, reason: null, action: v.action, stage: s.trial.stage, got, line, kept: s.trial.kept };
}
function turnTrial(g, to) {
  const t = g.state.trial; if (!t || t.stage === 'empty') return t ? { stage: 'empty', from: 'empty', lost: false } : null; const from = t.stage, next = TRIAL.grow[to]?.[from] ?? from, k = TRIAL.survive[0] + (TRIAL.survive[1] - TRIAL.survive[0]) * t.care;
  t.stage = next; t.care = 0; t.tended = 0; const lost = from === 'ripe' && next === 'empty'; if (lost) Object.assign(t, { seeds: 0, sown: null }); else t.seeds = r1(t.seeds * k); return { stage: next, from, lost };
}
/** ripe wild ears do not wait: they fall apart and sow themselves */
function shatter(g) { const t = g.state.trial; if (t?.stage !== 'ripe') return; t.seeds = r1(t.seeds * (1 - TRIAL.shatter * (1 - t.kept / 100))); if (t.seeds < 0.8) { Object.assign(t, { stage: 'empty', sown: null, seeds: 0, care: 0 }); g.priv.community.news.push('year:shattered'); g.emit('trial', { stage: 'empty', action: 'lost' }); } }
/** the hands that picked the seed remember how carefully */
export const pickedSeed = (g, q) => { g.priv.year.pick = clamp(q); };

// ---- the life goes on ----
const canPass = (g) => { const s = g.state; return !!s.year.handover && s.day === s.year.from && !isAway(g) && !s.over; };
const lessonLevel = (g, child, skill) => { const L = g.state.community.lessons[child], ids = HEIR.learn[skill]; return Math.round(ids.reduce((a, id) => a + (L[id] || 0), 0) / ids.length); };
/** both children as they would be when they are grown: skills by what they were taught */
export function heirs(g) {
  const s = g.state; return CHILDREN.map((id) => ({ id, name: { tr: childName(id, s.year.gen), en: childName(id, s.year.gen) }, lessons: { ...s.community.lessons[id] }, skills: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, r1((s.skills[k] || 0) * HEIR.share[lessonLevel(g, id, k)])])) }));
}
/** years pass, the one who was taught takes over: house, stone and ties stay, the hands start again from what they learned */
export function passOn(g, child) {
  const s = g.state, Y = s.year; if (s.over) return no(R.over); if (!CHILDREN.includes(child)) return no(YEAR_TEXT.noChild); if (!canPass(g)) return no(YEAR_TEXT.notNow);
  const H = heirs(g), heir = H.find((h) => h.id === child), other = H.find((h) => h.id !== child), T0 = s.network.ties, site = [...SITE_IDS].sort((a, b) => T0[b] - T0[a])[0], best = Object.keys(SKILLS).sort((a, b) => s.skills[b] - s.skills[a])[0];
  Y.line.push({ gen: Y.gen, name: Y.name, years: Math.floor(Y.turns / 4), day: s.day, pillar: s.pillar.stage >= 5, house: (s.house?.stage ?? 0) >= 4, best: s.skills[best] >= 20 ? best : null, heir: heir.name, wed: site });
  const stone = leaveStone(s, Y.gen, Y.name); g.asleep = true; Y.gen++; Y.name = heir.name; Y.who = child; Y.turns = 0; Y.start = s.season; Y.handover = false; Object.assign(s.skills, heir.skills);
  for (const id of [...FOODS, 'seed']) { const n = have(s, id), keep = id === 'seed' ? 1 : KEEP[id].keep * HEIR.store; if (n) takeAway(g, id, n - Math.floor(n * keep)); } const wood = have(s, 'wood'); takeAway(g, 'wood', Math.floor(wood / 2));
  for (const id of SITE_IDS) T0[id] = r2(T0[id] * HEIR.tie); T0[site] = r2(Math.min(100, T0[site] + HEIR.wed)); for (const id of SITE_IDS) s.network.visited[id] = 0; for (const f of ['did_journey_first', 'did_journey_all']) delete g.priv.flags[f];
  const gone = passed(Y.gen); passRelations(g, HEIR.rel, gone.map((x) => x.id)); const v = s.vitals; Object.assign(v, { health: 100, hunger: 76, water: 68, energy: 95, warmth: 49, breath: 100, bond: Math.round(HEIR.bond[0] + HEIR.bond[1] * v.bond) }); if (s.trial && s.trial.stage !== 'empty') s.trial = { ...freshTrial(), kept: s.trial.kept, crops: s.trial.crops };
  startSeason(g); g.asleep = false; g.emit('generation', { gen: Y.gen, who: child }); return { ok: true, reason: null, gen: Y.gen, heir, other: { ...other, site }, years: HEIR.years, stone, gone };
}
