// v0.3: snares set in cover and looked at in the morning, and the communal drive hunt at the stone trap.
import { SNARE, DRIVE } from '../data/craftwork.js';
import { HEARTH, PLAY_RADIUS } from '../world/layout.js';
import { clamp } from '../core/rng.js';
import { sunTimes } from '../core/astro.js';
import { addVital } from './vitals.js';
import { rngNext } from './rng.js';
import { absHour } from './clock.js';
import { CARCASS } from './craft.js';
import { grow, tierIn } from './skills.js';
import { closer, everyoneCloser, willing } from './community.js';
import { knows } from './network.js';
import { isAway, awayReason } from './place.js';
import { R, HANDS } from './text.js';

const S = HANDS.snare, D = HANDS.drive, no = (reason, extra) => ({ ok: false, reason, ...extra }), r1 = (x) => Math.round(x * 10) / 10;
const rnd = (g) => rngNext(g.priv.rng, 'wild');
const ROB = { spring: 0.14, autumn: 0.14, summer: 0.16, winter: 0.24 }, TAKEN_MAX = 6, SESSION_ENERGY = 14;

// ---- snares ----
/** chance that a snare holds something in the morning */
export function snareChance(g, cover) { const P = SNARE.prey[g.state.season]; return SNARE.chance * (0.2 + 0.8 * clamp(cover)) * Math.min(1.1, (P.hare + P.partridge) / 9) * (1 + 0.06 * tierIn(g, 'hunt')) * (knows(g, 'patience') ? 1.2 : 1); }
export function snareSet(g, x, z, cover = 0.5) {
  const s = g.state; if (s.over) return no(R.over); if (isAway(g)) return no(awayReason(g)); if (!Number.isFinite(x) || !Number.isFinite(z) || Math.hypot(x, z) > PLAY_RADIUS + 8) return no(S.place); if (!g.inv.has('snare')) return no(S.noSnare);
  if (Math.hypot(x - HEARTH.x, z - HEARTH.z) < SNARE.minHome) return no(S.near); if (s.snares.length >= SNARE.max) return no(S.full(SNARE.max));
  g.inv.remove('snare', 1); const id = 's' + ++g.priv.hunt.seq; s.snares.push({ id, x: r1(x), z: r1(z), day: s.day, cover: Math.round(clamp(Number.isFinite(+cover) ? +cover : 0.5) * 100) / 100, state: 'set', prey: null, seen: s.day });
  addVital(g, 'energy', -0.6); s.stats.snares++; g.note('snareSet'); g.emit('snare', { id, state: 'set' }); return { ok: true, id, reason: null };
}
const drop = (g, sn) => { g.state.snares.splice(g.state.snares.indexOf(sn), 1); g.emit('snare', { id: sn.id, state: 'gone' }); };
/** caught: take the animal, the noose is set again; sprung: set it again; still set: look at it first, a second time takes it down */
export function snareTake(g, id) {
  const s = g.state, sn = s.snares.find((x) => x.id === id), out = { got: {} }; if (s.over) return no(R.over, out); if (isAway(g)) return no(awayReason(g), out); if (!sn) return no(S.gone, out);
  const got = {}, put = (i, n) => { n = Math.min(n, g.inv.room(i)); if (n > 0) { g.inv.add(i, n); got[i] = n; } }, reset = () => { sn.state = 'set'; sn.prey = null; sn.seen = s.day; g.emit('snare', { id, state: 'set' }); };
  if (sn.state === 'caught') {
    if (g.inv.room('meat_raw') < 1) return no(R.tooHeavy('meat_raw'), out); const prey = sn.prey; put('meat_raw', 1);
    if (prey === 'hare') { put('bone', 1); if (rnd(g) < 0.5) put('tendon', 1); if (rnd(g) < 0.45) put('hide_raw', 1); } else put('feather', 3);
    s.stats.hunted++; s.hunts[prey] = (s.hunts[prey] || 0) + 1; grow(g, 'hunt', 0.6, 0.4); reset(); addVital(g, 'energy', -0.6); g.note('snareCheck'); return { ok: true, got, prey, reason: null };
  }
  if (sn.state === 'sprung') { reset(); g.toast(S.reset, 'info'); g.note('snareCheck'); return { ok: true, got, reason: null }; }
  if (sn.seen !== s.day) { sn.seen = s.day; g.toast(S.empty, 'info'); g.note('snareCheck'); return { ok: true, got, reason: null }; }
  if (sn.day === s.day) put('snare', 1); else { put('stick', 2); put('fiber', 2); } drop(g, sn); return { ok: true, got, reason: null };           // weathered cord is only good for its fibre
}
/** what the night did */
export function dawnSnares(g) {
  const s = g.state, news = new Set(); for (const sn of [...s.snares]) {
    const age = s.day - sn.day; if (age < 1) continue;
    if (sn.state === 'set' && rnd(g) < snareChance(g, sn.cover)) {
      const P = SNARE.prey[s.season], hare = rnd(g) * (P.hare + P.partridge) < P.hare; if (rnd(g) < ROB[s.season]) { sn.state = 'sprung'; news.add('robbed'); } else { sn.state = 'caught'; sn.prey = hare ? 'hare' : 'partridge'; news.add('caught'); }
      g.emit('snare', { id: sn.id, state: sn.state });
    } else if (sn.state === 'caught' && rnd(g) < 0.35) { sn.state = 'sprung'; sn.prey = null; news.add('robbed'); g.emit('snare', { id: sn.id, state: 'sprung' }); }
    if (age > SNARE.lifeDays || (age === SNARE.lifeDays && sn.state !== 'caught')) { drop(g, sn); news.add('worn'); }
  }
  for (const n of news) g.priv.community.news.push('wild:' + n);
}

// ---- the drive ----
/** why nobody goes today, or null. `plan` leaves out what may change within the day */
export function driveReason(g, plan = false) {
  const s = g.state, last = g.priv.hunt.last, wait = last ? last + DRIVE.everyDays - s.day : 0; if (s.over) return R.over; if (isAway(g)) return awayReason(g);
  if (wait > 0) return D.wait(wait); if (s.vitals.bond < DRIVE.bond) return D.bond; if (willing(g, DRIVE.helperTier).length < DRIVE.helpers) return D.helpers; if (plan) return null;
  if (s.hour < Math.max(DRIVE.from, sunTimes(s.season).rise - 0.3) || s.hour > DRIVE.to) return D.time; if (s.weather.storm > 0.4) return D.storm; return s.vitals.energy < SESSION_ENERGY + 8 ? R.tooTired : null;
}
export const driveStatus = (g) => { const reason = driveReason(g); return { ok: !reason, reason }; };
export function driveStart(g) {
  const st = driveStatus(g); if (!st.ok) return { ...st, helpers: [] }; const helpers = willing(g, DRIVE.helperTier).slice(0, 6); Object.assign(g.priv.hunt, { on: true, helpers, t0: absHour(g.state) }); return { ok: true, helpers: [...helpers], reason: null };
}
/** the player's part of the catch goes to the store, the rest feeds everyone that evening */
export function driveFinish(g, { inside = 0, player = 0.5 } = {}) {
  const s = g.state, P = g.priv.hunt; if (s.over) return no(R.over, { got: {}, share: {} }); if (!P.on) return no(D.notOn, { got: {}, share: {} });
  const n = Math.max(0, Math.floor(+inside) || 0), p = clamp(Number.isFinite(player) ? player : 0.5), wait = knows(g, 'patience'), taken = n ? clamp(Math.round(n * (0.6 + 0.4 * p + (wait ? 0.15 : 0))), 1, Math.min(n, TAKEN_MAX + (wait ? 1 : 0))) : 0, helpers = P.helpers, spent = absHour(s) - P.t0;
  Object.assign(P, { on: false, helpers: [], last: s.day }); s.stats.drives++; const got = {}, share = {};
  addVital(g, 'energy', -SESSION_ENERGY * (taken ? 1 : 0.6)); g.advance(clamp(DRIVE.hours - spent, taken ? 0.5 : 0.1, DRIVE.hours), { moving: 'walk', working: true }, 'work'); if (s.over) return no(R.over, { got, share });
  for (const id in taken ? CARCASS.gazelle : {}) { const all = CARCASS.gazelle[id] * taken, own = Math.round(all * DRIVE.keepShare); if (own) { got[id] = own; g.inv.storeAdd(id, own); } if (all > own) share[id] = all - own; }
  const bond = g.addBond(taken ? 3 + 1.1 * taken : 1); for (const npc of helpers) closer(g, npc, taken ? 4 : 1, true); if (taken) everyoneCloser(g, 1); grow(g, 'hunt', p, taken ? 1.3 : 0.4);
  if (taken) { s.stats.hunted += taken; s.hunts.gazelle = (s.hunts.gazelle || 0) + taken; P.meal = true; g.note('butcher', 'gazelle'); } g.note('drive'); g.emit('drive', { inside: n, taken }); g.toast(taken ? D.done(taken) : D.none, taken ? 'bond' : 'info');
  return { ok: true, got, share, taken, bond, helpers, reason: taken ? null : D.none };
}
/** the evening after a good drive nobody goes hungry */
export function sharedMeal(g) { const s = g.state, v = s.vitals; if (!g.priv.hunt.meal || s.phase !== 'evening') return; g.priv.hunt.meal = false; if (isAway(g)) return; v.hunger = Math.max(v.hunger, 80); g.toast(D.meal, 'bond'); g.note('share', 'meat_raw', 2); }
