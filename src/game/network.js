// v0.4 "Taş Tepeler ağı": ties to three other settlements, being a guest there, and having guests at home. Ids and numbers: src/data/network.js.
// state.network = {ties, visited, learned, visitors, news}; state.site = {id, companion, since, meal, rites}. priv.network holds what the player does not see.
import { TIE_TIERS, tieOf, RESIDENTS, residentsOf, SITE_IDS, SITE_RITES, JOURNEY, REGION } from '../data/network.js';
import { ITEMS } from '../data/items.js';
import { clamp } from '../core/rng.js';
import { addVital } from './vitals.js';
import { rngNext } from './rng.js';
import { absHour } from './clock.js';
import { portionOf } from './inventory.js';
import { closer, deliver, restockAll } from './community.js';
import { isAway, siteOf } from './place.js';
import { R, NET } from './text.js';

const RES = Object.fromEntries(RESIDENTS.map((r) => [r.id, r])), zero = () => Object.fromEntries(SITE_IDS.map((id) => [id, 0]));
const no = (reason, extra) => ({ ok: false, reason, ...extra }), r1 = (x) => Math.round(x * 10) / 10, rnd = (g) => rngNext(g.priv.rng, 'net');
export const siteOfNpc = (npc) => RES[npc]?.site ?? null;
export const FRIENDLY_DAYS = 3;          // a guest is a joy for three days; after that ties stop growing until the next visit
const DEAL_DAY = 7, NEWS = 5;            // what talk and exchange can add to a tie in one day; lines kept for the return

export const freshSite = () => ({ id: 'home', companion: null, since: 1, meal: 0, rites: {} });
export const freshNetwork = () => ({ ties: zero(), visited: zero(), learned: [], visitors: [], news: [] });
export const freshNetworkPriv = () => ({ deal: { day: 0 }, stocked: zero(), lastVisitor: 0, next: null, left: 0 });

// ---- ties ----
export function tie(g, site) {
  const value = g.state.network.ties[site] ?? 0, tier = tieOf(value), a = TIE_TIERS[tier].min, b = TIE_TIERS[tier + 1]?.min;
  return { value, tier, next: b ? clamp((value - a) / (b - a)) : 1 };
}
const tierAt = (g, site) => tieOf(g.state.network.ties[site] ?? 0);
export const friends = (g) => SITE_IDS.filter((id) => tierAt(g, id) >= 2);
/** have the hosts had their guest for longer than three days? */
export const longStay = (g, site) => siteOf(g) === site && g.state.day - g.state.site.since >= FRIENDLY_DAYS;
/** returns what was really gained. deal = everyday dealings, limited per day */
export function addTie(g, site, n, { deal = false } = {}) {
  const T = g.state.network.ties; if (!SITE_IDS.includes(site) || !(n > 0) || longStay(g, site)) return 0;
  if (deal) { const D = g.priv.network.deal; if (D.day !== g.state.day) { for (const k in D) delete D[k]; D.day = g.state.day; } n = Math.min(n, DEAL_DAY - (D[site] || 0)); if (!(n > 0)) return 0; D[site] = (D[site] || 0) + n; }
  const a = T[site] || 0, t = tieOf(a), b = Math.round(clamp(a + n * (1 - a / 170), 0, 100) * 100) / 100; T[site] = b; const tier = tieOf(b);
  if (tier > t) { g.emit('tie', { site, tier }); g.toast(NET.tierUp[tier](site), 'bond'); } return r1(b - a);
}
/** a resident was spoken to, given something or exchanged with: their settlement hears of it */
export const dealt = (g, npc, n) => (RES[npc] ? addTie(g, RES[npc].site, n, { deal: true }) : 0);
export const places = (g) => SITE_IDS.map((id) => ({ id, tie: tie(g, id), visited: g.state.network.visited[id] || 0, hours: REGION[id].hours }));

// ---- who is here ----
export function present(g, npc) {
  const s = g.state, r = RES[npc]; if (s.journey) return !!npc && npc === s.journey.companion;
  if (s.site.id === 'home') return !r || s.network.visitors.some((v) => v.npc === npc);
  return r ? r.site === s.site.id : npc === s.site.companion;
}
const nameOf = (npc) => RES[npc].name;

// ---- the hosts' evening table ----
const TABLE = { karahantepe: { roast_meat: 1, flatbread: 1 }, sayburc: { porridge: 1, flatbread: 1, almond: 2 }, cakmaktepe: { roast_meat: 1, hawthorn: 3 } };
function mealReason(g) {
  const s = g.state, id = siteOf(g); if (s.over) return R.over; if (s.journey) return NET.onRoad; if (!id) return NET.meal.place; if (s.site.meal === s.day) return NET.meal.done;
  if (s.hour < 17 || s.hour > 23) return NET.meal.time; return tierAt(g, id) >= 1 || (s.network.visited[id] || 0) <= 1 ? null : NET.meal.tier;
}
export const mealStatus = (g) => { const reason = mealReason(g); return { ok: !reason, reason }; };
/** eaten on the spot; got = what was on the table */
export function hostMeal(g) {
  const reason = mealReason(g), s = g.state, v = s.vitals; if (reason) return no(reason, { got: {} }); const id = siteOf(g), got = { ...TABLE[id] }; s.site.meal = s.day;
  for (const i in got) { const f = ITEMS[i].food; addVital(g, 'hunger', got[i] * (f.hunger || 0)); addVital(g, 'water', got[i] * (f.water || 0)); if (f.warm && v.warmth < 56) v.warmth = Math.min(56, v.warmth + f.warm); }
  addVital(g, 'water', 20); s.stats.eaten++; g.advance(0.7, { moving: 'idle', heat: 0.6 }, 'rest'); const bond = g.addBond(1.2), gain = addTie(g, id, 2); for (const r of residentsOf(id)) closer(g, r.id, 0.7, true);
  g.note('hostMeal'); return { ok: true, got, reason: null, bond, tie: gain };
}

// ---- one shared act per place ----
const RITE = { // [base, extra at score 1]; first = the first time, again = later days. got: a small thing taken home from the first one
  procession: { act: { moving: 'walk', heat: 0.35 }, mode: 'awake', energy: -4, got: { ochre: 1 } },
  relief: { act: { moving: 'idle' }, mode: 'rest', energy: 3, got: { shell: 1 } },
  burial: { act: { moving: 'walk', working: true }, mode: 'work', energy: -9, got: { horn: 1 } },
};
function riteReason(g, id, slack = 0) {
  const s = g.state, D = Object.hasOwn(SITE_RITES, id) ? SITE_RITES[id] : null; if (s.over) return R.over; if (!D) return NET.rite.unknown; if (s.journey) return NET.onRoad; if (s.site.id !== D.site) return NET.rite.place(D.site);
  if (tierAt(g, D.site) < D.tier) return NET.rite.tier; if (s.site.rites[id]?.day === s.day) return NET.rite.done; if (s.hour < D.from || s.hour > D.to + slack) return NET.rite.time(D.from, D.to);
  if (s.weather.storm > 0.55) return NET.rite.storm; return s.vitals.energy < 10 && RITE[id].energy < 0 ? R.tooTired : null;
}
/** done = the player has taken part in it at least once */
export function siteRite(g, id) {
  const reason = riteReason(g, id), D = Object.hasOwn(SITE_RITES, id) ? SITE_RITES[id] : null, log = g.state.site.rites[id]; return { ok: !reason, reason, label: D ? { tr: D.tr, en: D.en } : { tr: 'Tören', en: 'Rite' }, done: !!log?.count, hours: D?.hours ?? 0 };
}
export function siteRiteDone(g, id, score = 0.5) {
  const reason = riteReason(g, id, 1.5); if (reason) return no(reason, { tie: 0, bond: 0, learned: null, got: {} });
  const s = g.state, D = SITE_RITES[id], X = RITE[id], q = clamp(Number.isFinite(score) ? score : 0.5), log = (s.site.rites[id] ??= { day: 0, count: 0, best: 0 }), first = !log.count;
  log.day = s.day; log.count++; log.best = Math.max(log.best, q); s.stats.siteRites++; g.advance(D.hours, X.act, X.mode); if (s.over) return no(R.over, { tie: 0, bond: 0, learned: null, got: {} });
  addVital(g, 'energy', X.energy); const gain = addTie(g, D.site, first ? 8 + 7 * q : 2 + 3 * q), bond = g.addBond(first ? 3 + 4 * q : 1.2 + 2 * q); for (const r of residentsOf(D.site)) closer(g, r.id, first ? 3 : 1, true);
  let learned = null; if (!s.network.learned.includes(D.learn)) { learned = D.learn; s.network.learned.push(learned); }
  const got = first ? { ...X.got } : {}; if (first) deliver(g, got); g.note('ritual', 'site'); return { ok: true, reason: null, tie: gain, bond, learned, line: learned ? NET.learned[learned] : null, got };
}
export const knows = (g, what) => g.state.network.learned.includes(what);
/** a story or a feast at the hosts' fire */
export function riteAsGuest(g) { const id = siteOf(g); if (!id) return; addTie(g, id, 1.5); for (const r of residentsOf(id)) closer(g, r.id, 1, true); }

// ---- guests at home ----
const GIFT = { karahantepe: [{ obsidian: 1, beads: 3 }, { obsidian: 2, ochre: 1 }], sayburc: [{ shell: 2, almond: 2 }, { shell: 4 }], cakmaktepe: [{ tendon: 2, dried_meat: 2 }, { flint: 2, dried_meat: 3 }] };
/** the ones who come to help when the pillar is raised: two or three from every friendly place, those who know the player best */
export function guests(g) {
  const rel = g.state.community.rel, out = []; for (const id of friends(g)) out.push(...residentsOf(id).filter((r) => r.role !== 'child').sort((a, b) => (rel[b.id] || 0) - (rel[a.id] || 0)).slice(0, tierAt(g, id)).map((r) => r.id)); return out;
}
export function thankGuests(g) { const ids = guests(g); if (!ids.length) return ids; for (const id of friends(g)) addTie(g, id, 5); for (const npc of ids) closer(g, npc, 3, true); g.toast(NET.raising(friends(g).length), 'bond'); g.note('guest'); return ids; }
const leaveAt = (v) => (v.until.day - 1) * 24 + v.until.hour;
function come(g, n) {
  const s = g.state, day = s.day; s.network.visitors.push({ npc: n.npc, site: n.site, day, until: { day: day + 1, hour: 9 }, gift: { ...n.gift }, given: 0, said: false }); g.priv.network.lastVisitor = day; s.stats.visitors++; restockAll(g, [n.npc]);
  g.emit('visitor', { npc: n.npc, phase: 'come', site: n.site }); g.toast(NET.visitor.come(nameOf(n.npc), n.site), 'bond', { npc: n.npc }); g.offer('guests');
}
function go(g, v) {
  const N = g.state.network; N.visitors.splice(N.visitors.indexOf(v), 1); if (!v.given) { for (const id in v.gift) g.inv.storeAdd(id, v.gift[id]); g.toast(NET.visitor.left(nameOf(v.npc), v.gift), 'bond'); }
  g.emit('visitor', { npc: v.npc, phase: 'go', site: v.site }); g.toast(NET.visitor.go(nameOf(v.npc), v.site), 'info', { npc: v.npc });
}
/** the first words with a guest: the gift is handed over. `said` turns true a little later, so that the talk panel can still show what was brought */
export function greetGuest(g, npc) {
  const v = g.state.network.visitors.find((x) => x.npc === npc); if (!v || isAway(g)) return null; g.note('guest'); if (v.given) return null; v.given = r1(absHour(g.state)); addTie(g, v.site, 3);
  deliver(g, v.gift); g.toast(NET.visitor.gift(nameOf(npc), v.gift), 'bond', { npc }); return { ...v.gift };
}
/** every step: guests come in the morning and leave the next one, whether or not the player is there to see it */
export function stepNetwork(g) {
  const N = g.state.network, P = g.priv.network; if (!P.next && !N.visitors.length) return; const now = absHour(g.state) + 1e-6;
  for (const v of [...N.visitors]) if (now >= leaveAt(v)) go(g, v); else if (v.given && !v.said && now >= v.given + 0.3) v.said = true;
  if (P.next && now >= P.next.at) { const n = P.next; P.next = null; if (!isAway(g) && now < n.at + 3) come(g, n); }
}
/** mornings: the hosts restock while one is with them; at home somebody may be on the way */
export function dawnNetwork(g) {
  const s = g.state, P = g.priv.network, id = siteOf(g); if (id) { restockAll(g, residentsOf(id).map((r) => r.id)); P.stocked[id] = s.day; }
  if (isAway(g)) { eatAtHome(g); return; }
  const from = friends(g); if (!from.length || P.next || s.network.visitors.length || s.day - P.lastVisitor < JOURNEY.visitGapDays || s.weather.storm > 0.3) return;
  if (rnd(g) > (s.season === 'winter' ? 0.25 : 0.4) + 0.08 * from.length) return;
  const site = from[Math.floor(rnd(g) * from.length)], who = residentsOf(site).filter((r) => r.role !== 'child'), npc = who[Math.floor(rnd(g) * who.length)].id;
  P.next = { npc, site, gift: GIFT[site][tierAt(g, site) - 2], at: absHour(s) - s.hour + 8.5 + r1(2 * rnd(g)) };
}
/** the store feeds a few mouths while its keeper is away: the plainest food first, never more than a small part */
function eatAtHome(g) {
  const s = g.state, ids = Object.keys(s.storage).filter((i) => portionOf(i) > 0).sort((a, b) => portionOf(a) - portionOf(b)); let all = 0; for (const i of ids) all += portionOf(i) * s.storage[i];
  let n = all < 2 ? 0 : Math.min(2, 0.5 + 0.1 * all); for (const i of ids) while (n > 0.01 && s.storage[i] > 0) { g.inv.storeRemove(i, 1, true); n -= portionOf(i); }
}
/** arriving somewhere: people who have things to show and time to talk */
export function openSite(g, id) { const P = g.priv.network, s = g.state; if (P.stocked[id] !== s.day) { P.stocked[id] = s.day; restockAll(g, residentsOf(id).map((r) => r.id)); } for (const r of residentsOf(id)) if (!(r.id in s.community.rel)) s.community.rel[r.id] = r1(3 + 5 * rnd(g)); }

// ---- what happened at home meanwhile ----
export function keepNews(g, text, kind) { const L = g.state.network.news; if (L.some((n) => n.tr === text.tr)) return; L.push({ tr: text.tr, en: text.en, kind }); if (L.length > NEWS) L.shift(); }
export function tellNews(g) { const L = g.state.network.news; if (!L.length || isAway(g)) return; g.state.network.news = []; for (const n of L) g.toast(n, n.kind || 'info'); }
