// v0.4: the road between the settlements. A journey is walked in JOURNEY.LEGS stretches through the normal clock, weather and body; at the end of
// each of the first ones something may happen that wants a decision. Nobody dies on the way: the body stops at JOURNEY.minHealth. Numbers: src/data/network.js.
// state.journey = null | {from, to, leg, legs, hours, companion, event, log}; priv.road = {used, meal, sip, night}. state.site changes only on arrival, so a save made on the way starts again from where one set out.
import { REGION, SITE_IDS, JOURNEY, EVENTS, EVENT, residentsOf } from '../data/network.js';
import { VALUE } from '../data/community.js';
import { ITEMS } from '../data/items.js';
import { clamp } from '../core/rng.js';
import { sunTimes } from '../core/astro.js';
import { rngNext } from './rng.js';
import { absHour } from './clock.js';
import { eat, drink, fillSkin, portionOf } from './inventory.js';
import { grow } from './skills.js';
import { willing, closer, nameOf } from './community.js';
import { addTie, tie, openSite, keepNews, freshSite } from './network.js';
import { newDayTasks } from './tasks.js';
import { R, NET } from './text.js';

const no = (reason, extra) => ({ ok: false, reason, ...extra }), r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100, rnd = (g) => rngNext(g.priv.rng, 'road');
const FLOOR = JOURNEY.minHealth, DRY = { spring: 1, autumn: 1, summer: 1.7, winter: 0.8 };           // DRY: how much more often one drinks
const MEAL_EVERY = 4.2, SIP_EVERY = 2.7, STOPS = 0.8, EVENT_CHANCE = 0.88, BEARING_LOSS = 2;
const LATE = 1.5;                        // hours before sunset after which nobody sets out
export const freshRoad = () => ({ used: [], meal: 0, sip: 0, night: false, day: 0 });

// ---- the body on the road (index.js calls hold() inside every step) ----
/** nothing falls below the floor; whoever is down there with hunger, thirst or tiredness pays with health instead, but never with life */
export function hold(g, was, h) {
  const v = g.state.vitals; let toll = 0; for (const k of ['hunger', 'water', 'energy']) { const low = Math.min(was[k], FLOOR); if (v[k] <= low) { v[k] = low; toll += { hunger: 1.5, water: 3, energy: 1 }[k]; } }
  v.warmth = clamp(v.warmth, Math.min(was.warmth, FLOOR), Math.max(was.warmth, 100 - FLOOR)); v.health = Math.max(Math.min(was.health, FLOOR), v.health - toll * h);
}
const floorAll = (g) => { const v = g.state.vitals; for (const k of ['health', 'hunger', 'water', 'energy']) v[k] = clamp(v[k], FLOOR, 100); v.warmth = clamp(v.warmth, FLOOR, 100 - FLOOR); };
const push = (g, k, n) => { const v = g.state.vitals; if (n > 0) v[k] = Math.min(100, v[k] + n); else if (n < 0) v[k] = Math.max(Math.min(v[k], FLOOR), v[k] + n); };

// ---- before setting out ----
const placeAt = (g) => g.state.site.id;
/** 1 with a light pack, JOURNEY.maxLoadK with a full one */
const slowness = (s) => 1 + (JOURNEY.maxLoadK - 1) * clamp((s.load / s.cap - 0.4) / 0.6);
function hoursFor(g, to) {
  const s = g.state, base = REGION[to === 'home' ? placeAt(g) : to].hours; return r1(base * slowness(s) * (s.weather.snow > 0.3 ? 1 + 0.12 * s.weather.snow : 1) * (s.vitals.energy < 50 ? 1 + 0.12 * (1 - s.vitals.energy / 50) : 1));
}
const dark = (s, hour = s.hour) => { const sun = sunTimes(s.season); return hour > sun.set + 0.4 || hour < sun.rise - 0.6; };
/** when one would be there, with the usual stops; night = darkness falls on the way */
function forecast(g, hours) {
  const s = g.state, sun = sunTimes(s.season); let t = absHour(s), night = false;
  for (let i = 1; i <= JOURNEY.LEGS; i++) { t += (hours + STOPS) / JOURNEY.LEGS; if (i < JOURNEY.LEGS && !night && dark(s, t % 24)) { night = true; t += (sun.rise - 0.2 - (t % 24) + 24) % 24; } }
  return { arrival: { day: Math.floor(t / 24) + 1, hour: r1(t % 24) }, night };
}
const packed = (s) => { let n = 0; for (const id in s.inv) n += portionOf(id) * s.inv[id]; return r1(n); };
/** home adults who know the player and are free; from a site the one who came along walks back too */
const companions = (g) => { const s = g.state; if (s.journey) return []; return s.site.id === 'home' ? willing(g, JOURNEY.companionTier) : s.site.companion ? [s.site.companion] : []; };
function roadReason(g, to, companion) {
  const s = g.state, here = placeAt(g), sun = sunTimes(s.season); if (s.over) return R.over; if (s.journey) return NET.onRoad; if (to !== 'home' && !SITE_IDS.includes(to)) return NET.noPlace; if (to === here) return NET.sameHere; if (here !== 'home' && to !== 'home') return NET.homeFirst;
  if (s.hour < sun.rise - 0.5 || s.hour > sun.set) return NET.dark; if (s.hour > sun.set - LATE) return NET.late; if (s.weather.storm > 0.5) return NET.storm; if (s.vitals.health < 20) return NET.weak; if (s.vitals.energy < 18) return NET.tired; if (s.load > s.cap + 1e-6) return NET.heavy;
  if (companion && here === 'home' && !companions(g).includes(companion)) return NET.companion(nameOf(companion)); return null;
}
/** food and water are advice, not a gate: whoever leaves without them walks hungry */
export function journeyStatus(g, to, opt) {
  const s = g.state, reason = roadReason(g, to, opt?.companion), known = to === 'home' ? placeAt(g) !== 'home' : SITE_IDS.includes(to), hours = known ? hoursFor(g, to) : 0, f = known ? forecast(g, hours) : { arrival: { day: s.day, hour: r1(s.hour) }, night: false }, k = f.night ? 1.5 : 1;
  return { ok: !reason, reason, hours, ...f, food: { need: Math.ceil(JOURNEY.foodPerDay * k), have: packed(s) }, water: { need: Math.ceil(JOURNEY.sipsPerDay * k * Math.max(1, DRY[s.season])), have: s.sips }, load: { ok: s.load <= s.cap + 1e-6, kg: r1(s.load), cap: s.cap, slow: r2(slowness(s)) }, companions: companions(g) };
}
export function journeyStart(g, to, opt) {
  const reason = roadReason(g, to, opt?.companion); if (reason) return no(reason, { journey: null }); const s = g.state, from = placeAt(g);
  s.journey = { from, to, leg: 0, legs: JOURNEY.LEGS, hours: hoursFor(g, to), companion: from === 'home' ? opt?.companion || null : s.site.companion, event: null, log: [] };
  Object.assign(g.priv.road, freshRoad(), { day: s.day }); s.hand = s.hand === 'torch' ? null : s.hand; return { ok: true, reason: null, journey: { ...s.journey, log: [] } };
}

// ---- walking ----
/** a bite and a sip when it is time for it, out of the pack: plain food first */
function tend(g, h, out) {
  const s = g.state, v = s.vitals, P = g.priv.road; P.meal += h; P.sip += h;
  if ((P.sip >= SIP_EVERY / DRY[s.season] || (v.water < 35 && P.sip >= 0.8)) && v.water < 88 && s.sips >= 1 && drink(g, 'skin').ok) { P.sip = 0; out.drank++; }
  if ((P.meal >= MEAL_EVERY || (v.hunger < 35 && P.meal >= 1.5)) && v.hunger < 86) {
    let n = 0; while (n < 0.95 && v.hunger < 96) { const id = Object.keys(s.inv).filter((i) => portionOf(i) > 0).sort((a, b) => VALUE[a] / portionOf(a) - VALUE[b] / portionOf(b) || (a < b ? -1 : 1))[0]; if (!id || !eat(g, id).ok) break; n += portionOf(id); out.ate[id] = (out.ate[id] || 0) + 1; }
    if (n > 0) P.meal = 0;
  }
}
/** hours pass; act and mode as in g.advance. The way itself costs JOURNEY.energyPerHour */
function pass(g, hours, act, mode, out, feed = true) { let t = 0; if (!(hours > 0)) return; g.advance(hours, { heat: 0, shelter: 0, shade: 0, ...act }, mode, (spent) => { if (feed) tend(g, spent - t, out); t = spent; return false; }); }
const WALK = { moving: 'walk', toil: JOURNEY.energyPerHour };
const walk = (g, hours, out) => pass(g, hours, { ...WALK, shade: g.state.season === 'summer' ? 0.5 : 0.15 }, 'road', out);
const none = () => ({ ate: {}, drank: 0 });

// ---- what happens on the way ----
/** does the sky and the land fit? */
const FITS = {
  rain: (s) => s.weather.rain > 0.1 || (s.weather.cloud > 0.55 && s.weather.snowfall < 0.1), heat: (s) => s.weather.temp > 29, snow: (s) => s.weather.snowfall > 0.08 || (s.weather.cloud > 0.4 && s.weather.temp < 2),
  obsidian: (s, J) => REGION[J.to === 'home' ? J.from : J.to].hours >= 9,
};
const WEIGHT = { wolf: (s) => (s.season === 'winter' ? 1.5 : 0.9), spring: (s) => (s.season === 'summer' ? 1.7 : 1.1), rain: (s) => (s.weather.rain > 0.1 ? 2.6 : 1), heat: () => 1.8, snow: () => 1.9, travellers: () => 1.3, herd: () => 1.2, camp: () => 0.9 };
function fits(g, e) {
  const s = g.state, J = s.journey; if (e.once || e.forced || g.priv.road.used.includes(e.id)) return false; if (e.not?.includes(s.season) || (e.only && !e.only.includes(s.season)) || (e.companion && !J.companion)) return false; return FITS[e.id]?.(s, J) ?? true;
}
/** the first darkness on the way asks for a camp, whatever else has happened there */
function nightfall(g) { const s = g.state, P = g.priv.road; if (P.night || !dark(s)) return false; P.night = true; P.used.push('night'); s.journey.event = 'night'; return true; }
function draw(g) {
  const s = g.state, J = s.journey, P = g.priv.road; let id = null; if (J.leg > 1 && nightfall(g)) return;
  if (J.leg === 1) id = 'bearing'; else if (rnd(g) < EVENT_CHANCE) {
    const pool = EVENTS.filter((e) => fits(g, e)), w = pool.map((e) => WEIGHT[e.id]?.(s) ?? 1); let k = rnd(g) * w.reduce((a, b) => a + b, 0), i = 0; while (i < pool.length - 1 && (k -= w[i]) > 0) i++; id = pool[i]?.id ?? null;
  }
  if (id) P.used.push(id); J.event = id;
}
const carried = (s) => { let n = 0; for (const id in s.inv) n += portionOf(id) * s.inv[id]; return n; };
function lacks(g, c) { const all = { ...c.need }; for (const id in c.use) all[id] = Math.max(all[id] || 0, c.use[id]); for (const id in all) if (!g.inv.has(id, all[id])) return NET.lacks(id, all[id]); return c.useAny === 'food' && carried(g.state) < 0.9 ? NET.noFood : null; }
const choicesOf = (g, id) => EVENT[id].choices.map((c) => { const reason = lacks(g, c); return { id: c.id, ok: !reason, reason, sound: c.sound ?? null }; });
function report(g, out) {
  const s = g.state, J = s.journey; return { ok: true, leg: J.leg, legs: J.legs, day: s.day, hour: r2(s.hour), vitals: { ...s.vitals }, got: {}, ate: out.ate, drank: out.drank, weather: s.weather.kind, event: J.event ? { id: J.event, mini: EVENT[J.event].mini ?? null, choices: choicesOf(g, J.event) } : null, arrived: J.leg >= J.legs };
}
/** one stretch of the way. An open decision is shown again; when night has fallen after the last one, that comes first and no ground is covered */
export function journeyStep(g) {
  const s = g.state, J = s.journey, out = none(); if (!J) return no(NET.notOnRoad, { leg: 0, legs: 0, day: s.day, hour: r2(s.hour), vitals: { ...s.vitals }, got: {}, ate: {}, drank: 0, event: null, arrived: false });
  if (J.event || J.leg >= J.legs) return report(g, out);
  if (J.leg > 0 && nightfall(g)) return report(g, out);
  walk(g, J.hours / J.legs, out); J.leg++; if (J.leg < J.legs) draw(g); return report(g, out);
}
const ON_FOOT = new Set(['bearing.go', 'wolf.detour', 'sorefoot.slow', 'flood.stones']);
/** the plainest food worth about one portion */
function giveFood(g) { const s = g.state, lost = {}; let n = 0; while (n < 0.9) { const id = Object.keys(s.inv).filter((i) => portionOf(i) > 0).sort((a, b) => VALUE[a] - VALUE[b] || (a < b ? -1 : 1))[0]; if (!id) break; g.inv.remove(id, 1); lost[id] = (lost[id] || 0) + 1; n += portionOf(id); } return lost; }

export function journeyChoose(g, choiceId, score = 0.5) {
  const s = g.state, J = s.journey, bad = (reason) => no(reason, { got: {}, lost: {}, hours: 0, hurt: 0, outcome: 'plain', tie: 0, rel: 0 }); if (!J) return bad(NET.notOnRoad); if (!J.event) return bad(NET.noEvent);
  const E = EVENT[J.event], c = E.choices.find((x) => x.id === choiceId); if (!c) return bad(NET.noChoice); const why = lacks(g, c); if (why) return bad(why);
  const v = s.vitals, q = clamp(Number.isFinite(score) ? score : 0.5), t0 = absHour(s), out = none(), got = {}, lost = {}, mate = J.companion; let outcome = 'plain', hurt = 0, gain = 0, rel = 0, card = null;
  for (const id in c.use) { g.inv.remove(id, c.use[id]); lost[id] = c.use[id]; } if (c.useAny === 'food') Object.assign(lost, giveFood(g));
  // time
  if (c.sleep) {
    const fire = !!c.use?.wood, sun = sunTimes(s.season), h = clamp((sun.rise - 0.2 - s.hour + 24) % 24, 1, 14); g.asleep = true;
    pass(g, Math.min(6, h), { moving: 'idle', bed: false, shelter: 0.35, heat: fire ? 0.5 : 0 }, 'sleep', out, false); pass(g, h - 6, { moving: 'idle', bed: false, shelter: 0.35, heat: fire ? 0.35 : 0 }, 'sleep', out, false); g.asleep = false; s.stats.slept += h; g.priv.road.meal += h * 0.4; g.priv.road.sip += h * 0.4;
  } else {
    const h = E.id === 'bearing' ? BEARING_LOSS * (1 - q) : c.h || 0;
    if (ON_FOOT.has(`${E.id}.${c.id}`)) walk(g, h, out); else if (h > 0) { const e = v.energy; pass(g, h, { moving: 'idle', shade: 0.9, shelter: c.w > 0 || c.id === 'shelter' ? 0.7 : 0.1, heat: c.w > 0 ? 0.5 : 0 }, 'rest', out); v.energy = Math.min(v.energy, e); }   // what rest gives is written in the choice
  }
  // body
  push(g, 'energy', c.e || 0); if (c.w) v.warmth = c.w > 0 && v.warmth < 60 ? Math.min(E.id === 'heat' ? 100 : Math.max(v.warmth, 58), v.warmth + c.w) : v.warmth + c.w; push(g, 'health', c.hp || 0);
  if (c.water === 'full') { drink(g); fillSkin(g); g.priv.road.sip = 0; } else if (c.water < 0) for (let i = 0; i < -c.water; i++) if (s.sips >= 1) { s.sips--; g.inv.recalc(); out.drank++; } else push(g, 'water', -10);
  // luck
  if (c.risk) { outcome = 'good'; if (rnd(g) < c.risk.p * (mate ? 0.75 : 1)) { const a = v.health; push(g, 'health', c.risk.hp); hurt = r1(Math.max(0, a - v.health)); outcome = 'bad'; } }
  const take = (items) => { for (const id in items) { const n = Math.min(items[id], g.inv.room(id)); if (n > 0) { g.inv.add(id, n); got[id] = (got[id] || 0) + n; } } };
  if (c.chance) { const k = c.chance.skill, p = c.chance.p + (k ? 0.004 * (s.skills[k] || 0) : 0) + (mate ? 0.08 : 0); if (rnd(g) < p) { outcome = 'good'; take(c.chance.get); if (k === 'hunt') { s.stats.hunted++; s.hunts.gazelle = (s.hunts.gazelle || 0) + 1; } } else outcome = 'bad'; if (k) grow(g, k, outcome === 'good' ? 0.8 : 0.4, 0.5); }
  if (c.get) take(c.get); if (E.id === 'bearing') { outcome = q >= 0.66 ? 'good' : q < 0.34 ? 'bad' : 'plain'; if (mate && q >= 0.66) rel += closer(g, mate, 1, true); }
  if (c.rel && mate) rel += closer(g, mate, c.rel, true); if (c.tie) gain = addTie(g, J.to === 'home' ? J.from : J.to, c.tie); if (c.card) { card = c.card; g.learn(card); }
  floorAll(g); J.event = null; J.log.push({ leg: J.leg, event: E.id, choice: c.id, outcome });
  return { ok: true, reason: null, got, lost, hours: r2(absHour(s) - t0), hurt, outcome, tie: gain, rel: r1(rel), card, ate: out.ate, drank: out.drank, day: s.day, hour: r2(s.hour), vitals: { ...v } };
}

// ---- being there ----
/** ends the journey, also when some of it is still left to walk */
export function journeyArrive(g) {
  const s = g.state, J = s.journey, N = s.network; if (!J) return no(NET.notOnRoad, { first: false, tie: null, welcome: null }); const out = none(); J.event = null; while (J.leg < J.legs) { walk(g, J.hours / J.legs, out); J.leg++; }
  const { to, companion } = J, v = s.vitals, home = to === 'home', wasAt = s.site, nights = s.day - g.priv.road.day; s.journey = null; s.stats.journeys++; Object.assign(g.priv.road, freshRoad());
  s.site = { ...freshSite(), id: to, companion: home ? null : companion, since: s.day, rites: wasAt.rites }; if (companion) closer(g, companion, home ? 3 : 4, true);
  if (v.water < 60) v.water = Math.min(60, v.water + 25);                                    // whoever comes off the road is handed water first
  if (home) {
    if (nights > 0 || s.day > (g.priv.network.left || s.day)) keepNews(g, NET.kept, 'bond'); newDayTasks(g, true);
    return { ok: true, first: false, tie: null, welcome: NET.welcome.home[companion ? 1 : 0], companion, news: N.news.map((n) => ({ ...n })) };
  }
  const first = !N.visited[to]; N.visited[to] = (N.visited[to] || 0) + 1; g.priv.network.left = J.from === 'home' ? s.day - nights : s.day; openSite(g, to); const gained = addTie(g, to, first ? 9 : 4); for (const r of residentsOf(to)) closer(g, r.id, first ? 1 : 2, true);
  newDayTasks(g, true); g.note('journey', to); return { ok: true, first, tie: { ...tie(g, to), gained }, welcome: NET.welcome[to][first ? 0 : 1], companion, news: [] };
}
