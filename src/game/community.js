// v0.2 "Topluluk": twelve people who give, receive and remember. Relations, exchange, requests, shared work, lessons.
// Numbers and ids: src/data/community.js. VALUE is an inner measure: it never leaves this file.
// state.community is public (docs/MODULLER.md); priv.community holds what the player does not need to see.
import { VALUE, TIERS, tierOf, ROLE_TRADE, REQUESTS, JOBS, JOB_IDS, LESSONS, LESSON_IDS } from '../data/community.js';
import { VILLAGER_DEFS } from '../people/villagers.js';
import { ITEMS, ITEM_IDS } from '../data/items.js';
import { SEASONS } from '../data/seasons.js';
import { clamp, mulberry32 } from '../core/rng.js';
import { addVital } from './vitals.js';
import { rngNext } from './rng.js';
import { absHour } from './clock.js';
import { QUALITY_ITEMS } from '../data/craftwork.js';
import { BASE_CAP, basketCap, skinSips, SIP_KG, TROUGH_CAP } from './inventory.js';
import { carve, helperGate } from './pillar.js';
import { houseGate, houseHelp } from './house.js';
import { grow, lifeOf } from './skills.js';
import { RESIDENTS, SITE_GOODS } from '../data/network.js';
import { dealt, present, siteOfNpc, greetGuest, riteAsGuest } from './network.js';
import { isAway, awayReason } from './place.js';
import { R, COMM, HANDS, NET, YEAR_TEXT } from './text.js';

// WHO knows everybody one can meet; IDS are the twelve at home, and only they count for the sums, requests, work and lessons
const WHO = Object.fromEntries([...VILLAGER_DEFS, ...RESIDENTS].map((v) => [v.id, v])), IDS = VILLAGER_DEFS.map((v) => v.id);
export const CHILDREN = IDS.filter((id) => WHO[id].role === 'child');
const LIKED = 1.4, PLENTY = 0.6, SMALL = 3.5, FAVOUR_HOURS = 48, GOOD = 1.4, LESSON_HOURS = 0.5, PASS = 0.4;
const GIFT_DAY = 8, GIFT_SOFT = 10;          // one person's gratitude in a day: up to 8, half of it for the first ~7 worth
const r1 = (x) => Math.round(x * 10) / 10, no = (reason, extra) => ({ ok: false, reason, ...extra });
export const nameOf = (npc) => WHO[npc]?.name ?? { tr: 'Bu kişi', en: 'This person' };
const roleOf = (npc) => WHO[npc].role;
const rnd = (g, key = 'people') => rngNext(g.priv.rng, key);
/** 2.4 -> 2, now and then 3 */
const roll = (g, x, key) => { const n = Math.floor(x + 1e-9); return n + (rnd(g, key) < x - n ? 1 : 0); };

/** how much of the usual stock a season leaves in people's hands (missing = 1) */
const STOCK_SEASON = {
  spring: { einkorn: 0.6, lentil: 0.8, almond: 0.3, pistachio: 0, hawthorn: 0 },
  autumn: { einkorn: 0.4, lentil: 0.5, herbs: 0.6, meat_raw: 0.9 },
  summer: { herbs: 0.3, almond: 0.6, pistachio: 0.4, lentil: 0.6, hawthorn: 0, fiber: 0.7, meat_raw: 0.7, wood: 0.8 },
  winter: { einkorn: 0, almond: 0, herbs: 0, lentil: 0.3, pistachio: 0.3, hawthorn: 0.4, fiber: 0.6, meat_raw: 0.3, fat: 0.6, feather: 0.5, flour: 0.3, flatbread: 0.3, roasted_grain: 0.35, porridge: 0.25, dried_meat: 0.45, wood: 0.7 },
};
/** beyond the season filters in REQUESTS: things that cannot be made from what the season gives */
const NOT_NOW = { winter: ['porridge', 'herbs', 'almond'], summer: ['herbs'], spring: [], autumn: [] };
/** first-day requests: all of it lies within a few minutes' walk */
const EASY = new Set(['wood', 'stick', 'fiber', 'herbs']);
const FALLBACK = { hunter: 'tendon', forager: 'fiber', carver: 'beads', hideworker: 'tendon', grinder: 'roasted_grain', storyteller: 'beads', firekeeper: 'wood', child: 'stick' };

// ---- state ----
export function freshCommunity(seed) {
  const r = mulberry32((Math.imul(seed + 3, 73856093) ^ 0x2f1b) >>> 0), rel = {};
  for (const id of IDS) rel[id] = r1(['child', 'grinder'].includes(roleOf(id)) ? 8 + 4 * r() : 8 * r());
  return { rel, met: {}, requests: [], helpers: [], lessons: Object.fromEntries(CHILDREN.map((c) => [c, Object.fromEntries(LESSON_IDS.map((l) => [l, 0]))])), stock: {}, taught: {}, visits: {} };
}
export const freshCommunityPriv = () => ({ day: 0, seq: 0, handed: {}, favour: {}, asked: {}, lastReq: {}, weak: {}, news: [] });

/** first morning of a new game, or a v0.1 save meeting its neighbours */
export function openCommunity(g) {
  const s = g.state, C = s.community; if (g.priv.community.day) return;
  if (s.day > 1) for (const id of IDS) C.rel[id] = r1(clamp(C.rel[id] + Math.max(0, s.vitals.bond - 20) * 0.15, 0, 100)); // people already knew this player
  g.priv.community.day = s.day; for (const id of IDS) restock(g, id); askAround(g, true);
}

// ---- relations ----
export function relation(g, npc) {
  const value = g.state.community.rel[npc] ?? 0, tier = tierOf(value), a = TIERS[tier].min, b = TIERS[tier + 1]?.min;
  return { value, tier, next: b ? clamp((value - a) / (b - a)) : 1 };
}
const tierFor = (g, npc) => tierOf(g.state.community.rel[npc] ?? 0);
/** returns what was really gained or lost; tells the world when the tier changes */
function addRel(g, npc, n, quiet = false) {
  const rel = g.state.community.rel, a = rel[npc] ?? 0, t = tierOf(a), b = clamp(a + n, 0, 100); rel[npc] = Math.round(b * 100) / 100;
  const tier = tierOf(rel[npc]); if (tier !== t) { const up = tier > t; g.emit('relation', { npc, tier, up }); if (!quiet) g.toast(up ? COMM.tierUp[tier](nameOf(npc)) : COMM.tierDown(nameOf(npc)), up ? 'bond' : 'info'); }
  return r1(rel[npc] - a);
}
const known = (g, npc) => { const C = g.state.community; if (!C.met[npc]) C.met[npc] = g.state.day; };
const favour = (g, npc) => { g.priv.community.favour[npc] = r1(absHour(g.state)); };
const average = (g) => { let n = 0; for (const id of IDS) n += g.state.community.rel[id]; return n / IDS.length; };
const mastered = (g) => { let n = 0; for (const c of CHILDREN) for (const l of LESSON_IDS) if (g.state.community.lessons[c][l] >= 3) n++; return n; };

/** the first words of the day with somebody (index.js counts the days) */
export function onTalk(g, npc) {
  if (!WHO[npc]) return { rel: 0, first: false }; const C = g.state.community, first = !C.met[npc];
  known(g, npc); C.visits[npc] = (C.visits[npc] || 0) + 1; g.note('talk'); const out = { rel: addRel(g, npc, 1.5), first }; if (!siteOfNpc(npc)) return out;
  const gift = greetGuest(g, npc); return { ...out, tie: dealt(g, npc, 0.8), ...(gift ? { gift } : null) };
}
/** eating, dancing and remembering together: everybody a little closer, twice a day at most */
export function onRite(g) {
  const d = g.today(); if (d.rites >= 2) return; d.rites++; if (isAway(g)) riteAsGuest(g); else everyoneCloser(g, 1);
}
export function everyoneCloser(g, n) {
  const t = IDS.map((id) => tierFor(g, id)); for (const id of IDS) addRel(g, id, n, true);
  const up = IDS.filter((id, i) => tierFor(g, id) > t[i]); if (up.length) g.toast(up.length > 1 ? COMM.manyCloser : COMM.tierUp[tierFor(g, up[0])](nameOf(up[0])), 'bond');
}
/** what belonging loses overnight: less among good neighbours and with children who learned from you */
export const holdFade = (g, fade) => Math.max(0.3, fade * (1 - 0.35 * Math.min(1, average(g) / 60)) - 0.25 * mastered(g));

export const closer = (g, npc, n, quiet) => (WHO[npc] ? addRel(g, npc, n, quiet) : 0);
/** adults close enough to come along and free now: hunters first, then those who know the player best */
export const willing = (g, tier) => IDS.filter((id) => roleOf(id) !== 'child' && tierFor(g, id) >= tier && !helping(g, id)).sort((a, b) => (roleOf(b) === 'hunter') - (roleOf(a) === 'hunter') || g.state.community.rel[b] - g.state.community.rel[a]);

// ---- who can be spoken to ----
const asleep = (s) => s.hour >= 22 || s.hour < 5, stormy = (s) => s.weather.storm > 0.55;
const helping = (g, npc) => g.state.community.helpers.some((h) => h.npc === npc);
function closed(g, npc) {
  const s = g.state; if (s.over) return R.over; if (!WHO[npc]) return COMM.nobody; if (!present(g, npc)) return NET.notHere(nameOf(npc));
  return asleep(s) ? COMM.asleep(nameOf(npc)) : stormy(s) ? COMM.storm : helping(g, npc) ? COMM.away(nameOf(npc)) : null;
}

/** null, or why this person cannot be spoken to here: they are somewhere else */
export const notHere = (g, npc) => (WHO[npc] && !present(g, npc) ? NET.notHere(nameOf(npc)) : null);

// ---- exchange ----
const smallThing = (id) => ITEMS[id].cat === 'food' || VALUE[id] <= SMALL;
/** what somebody likes and tends to have: by role, and for people of another place also what that place has plenty of and longs for */
const TRADE = Object.fromEntries(VILLAGER_DEFS.map((v) => [v.id, ROLE_TRADE[v.role]]));
for (const r of RESIDENTS) {
  const a = ROLE_TRADE[r.role], b = SITE_GOODS[r.site], stock = { ...a.stock }; for (const id in b.stock) if (r.role !== 'child' || smallThing(id)) stock[id] = (stock[id] || 0) + b.stock[id];
  TRADE[r.id] = { likes: [...new Set([...a.likes, ...b.likes])], stock };
}
const base = (npc, season, id) => (TRADE[npc].stock[id] || 0) * (STOCK_SEASON[season][id] ?? 1);
/** from how many on somebody has plenty of a thing */
const enough = (g, npc, id) => { const b = TRADE[npc].stock[id]; return b ? Math.max(1, b) : Math.max(2, Math.ceil(10 / VALUE[id])); };
function restock(g, npc) {
  const C = g.state.community, usual = TRADE[npc].stock, key = siteOfNpc(npc) ? 'net' : 'people', season = g.state.season, old = C.stock[npc] || {}, out = {};
  for (const id in old) { const n = Math.floor(old[id] * 0.5); if (n > 0) out[id] = n; }                     // the rest was used or passed on
  for (const id in usual) { const b = base(npc, season, id), dear = Math.min(1, 9 / VALUE[id]), n = Math.min(Math.ceil(usual[id] * 1.5), (out[id] || 0) + roll(g, b * dear * (0.6 + 0.6 * rnd(g, key)), key)); if (n > 0) out[id] = n; }
  C.stock[npc] = out;
}
export const restockAll = (g, ids) => { for (const id of ids) restock(g, id); };
/** {id: whole number > 0}, known things only */
function tidy(o) { const out = {}; for (const id in o || {}) { const n = Math.floor(+o[id]); if (n > 0 && ITEMS[id] && VALUE[id]) out[id] = n; } return out; }
const empty = (o) => { for (const _ in o) return false; return true; };
/** how good each of the n pieces is that would leave the pack (the plainest go first): remaining life 0..1 times what its grade is worth */
const GRADE_WORTH = [0.7, 1, 1.5], graded = new Set(QUALITY_ITEMS);
const lives = (g, id, n) => {
  if (!graded.has(id)) return null; const D = ITEMS[id].dur, t = g.priv.tools[id], q = g.priv.grades[id] || [], from = Math.max(0, (g.state.inv[id] || 0) - n);
  return Array.from({ length: n }, (_, i) => { const k = q[from + i] ?? 1; return (D && t ? Math.min(1, (t[from + i] ?? D) / (D * lifeOf(k))) : 1) * GRADE_WORTH[k]; });
};
/** what the things are worth to this person. What they have plenty of, or handed over lately, moves them less */
function worthTo(g, npc, items) {
  const stock = g.state.community.stock[npc] || {}, handed = g.priv.community.handed[npc] || {}, likes = TRADE[npc].likes; let sum = 0;
  for (const id in items) { const life = lives(g, id, items[id]), k = VALUE[id] * (likes.includes(id) ? LIKED : 1), full = enough(g, npc, id) - (stock[id] || 0), back = handed[id] || 0; for (let i = 0; i < items[id]; i++) sum += k * (life ? life[i] ?? 1 : 1) * (i >= full || i < back ? PLENTY : 1); }
  return sum;
}
/** what parting with it means to them: liked things are given less gladly */
const costTo = (npc, items) => { const likes = TRADE[npc].likes; let sum = 0; for (const id in items) sum += items[id] * VALUE[id] * (likes.includes(id) ? LIKED : 1); return sum; };

function weigh(g, npc, giveIn, getIn) {
  const shut = closed(g, npc); if (shut) return { ok: false, mood: 'refuse', reason: shut };
  const s = g.state, give = tidy(giveIn), get = tidy(getIn), stock = s.community.stock[npc] || {}, out = { give, get };
  for (const id in give) if (get[id]) { const n = Math.min(give[id], get[id]); if (!(give[id] -= n)) delete give[id]; if (!(get[id] -= n)) delete get[id]; } // wood for wood is no exchange
  const bad = (reason) => ({ ok: false, mood: 'refuse', reason, ...out });
  if (empty(give) && empty(get)) return { ok: false, mood: 'empty', reason: COMM.nothing, ...out };
  for (const id in give) if (!g.inv.has(id, give[id])) return bad(R.noSuch(id));
  for (const id in get) if ((stock[id] || 0) < get[id]) return bad(COMM.notTheirs(nameOf(npc), id));
  if (roleOf(npc) === 'child' && [...Object.keys(give), ...Object.keys(get)].some((id) => !smallThing(id))) return bad(COMM.childSmall);
  const a = worthTo(g, npc, give), b = costTo(npc, get), surplus = a - b; if (b === 0) return { ok: true, mood: 'generous', surplus, ...out };
  // a friend asks for less, but nobody can give away more than so much in one day
  const t = tierFor(g, npc), left = Math.max(0, 4 + 5 * t - (g.today().lean[npc] || 0)), want = Math.max(b * (1.15 - 0.09 * t), b - left);
  if (a + 1e-9 < want) return { ok: false, mood: a < want * 0.45 ? 'refuse' : 'little', reason: a < want * 0.45 ? COMM.unwilling(nameOf(npc)) : COMM.little(nameOf(npc)), ...out };
  return { ok: true, mood: a + 1e-9 >= b * 1.6 ? 'generous' : 'fair', surplus, ...out };
}
export function barterView(g, npc) {
  if (!WHO[npc]) return { stock: [], likes: [], closed: COMM.nobody }; const st = g.state.community.stock[npc] || {};
  return { stock: ITEM_IDS.filter((id) => st[id] > 0).map((id) => ({ id, n: st[id] })), likes: [...TRADE[npc].likes], closed: closed(g, npc) };
}
export function barterMood(g, npc, give, get) { const { ok, mood, reason } = weigh(g, npc, give, get); return ok ? { ok, mood } : { ok, mood, reason }; }

/** would the pack hold it? skins and baskets change what can be carried */
function fits(g, give, get) {
  const s = g.state, n = (id) => (s.inv[id] || 0) - (give[id] || 0) + (get[id] || 0); let kg = 0; for (const id of ITEM_IDS) kg += n(id) * ITEMS[id].w;
  const after = (id) => [...(g.priv.grades[id] || []).slice(0, (s.inv[id] || 0) - (give[id] || 0)), ...Array(get[id] || 0).fill(1)].sort((a, b) => b - a);
  kg += Math.min(s.sips, skinSips(after('waterskin'))) * SIP_KG; const over = kg - BASE_CAP - (n('basket') > 0 ? basketCap(after('basket')[0]) : 0);
  return over <= 1e-6 || (over <= s.load - s.cap + 1e-6 && kg <= s.load);
}
/** gifts and generosity warm people; the second gift of a day a little less than the first */
function thank(g, npc, surplus) {
  if (!(surplus > 0)) return 0; const d = g.today(), a = d.gifts[npc] || 0, f = (x) => GIFT_DAY * (1 - Math.exp(-x / GIFT_SOFT)); d.gifts[npc] = a + surplus;
  const rel = addRel(g, npc, f(a + surplus) - f(a)), raw = Math.min(rel * 0.15, Math.max(0, 2.4 - d.giftBond)); d.giftBond += Math.max(0, raw); g.addBond(raw); if (surplus >= 3) favour(g, npc); return rel;
}
export function barter(g, npc, giveIn, getIn) {
  const m = weigh(g, npc, giveIn, getIn); if (!m.ok) return no(m.reason, { rel: 0, mood: m.mood }); const { give, get, mood, surplus } = m, s = g.state, C = s.community, P = g.priv.community;
  if (!empty(get) && !fits(g, give, get)) return no(COMM.tooHeavy, { rel: 0, mood });
  const st = (C.stock[npc] ??= {}), handed = (P.handed[npc] ??= {}), gift = empty(get);
  for (const id in give) { g.inv.remove(id, give[id]); st[id] = (st[id] || 0) + give[id]; if (handed[id] && (handed[id] -= give[id]) <= 0) delete handed[id]; }
  for (const id in get) { if (!(st[id] -= get[id])) delete st[id]; handed[id] = (handed[id] || 0) + get[id]; g.inv.add(id, get[id], ITEMS[id].dur ? { durs: Array(get[id]).fill(ITEMS[id].dur) } : undefined); }
  const day = g.today(); if (surplus < 0) day.lean[npc] = (day.lean[npc] || 0) - surplus;
  known(g, npc); if (gift) s.stats.gifts++; else { s.stats.swaps++; g.note('swap'); }
  const rel = mood === 'generous' ? thank(g, npc, surplus) : 0; if (!siteOfNpc(npc)) return { ok: true, reason: null, mood, gift, rel };
  const got = greetGuest(g, npc); return { ok: true, reason: null, mood, gift, rel, tie: dealt(g, npc, (gift ? 0 : 1) + 0.5 * rel), ...(got ? { brought: got } : null) };
}

// ---- requests ----
const open = (r) => r.state === 'open';
export const requests = (g) => g.state.community.requests.filter(open);
export const requestOf = (g, npc) => g.state.community.requests.find((r) => r.npc === npc && open(r)) || null;
/** 1-3 open at a time; `until` is the last day it can be brought */
function askAround(g, first) {
  const s = g.state, C = s.community, P = g.priv.community, day = s.day, want = first ? 1 : 1 + (rnd(g) < 0.6 ? 1 : 0) + (rnd(g) < 0.3 ? 1 : 0); let n = requests(g).length, added = 0;
  while (n < want && added < 2) {
    const pool = []; let sum = 0;
    for (const npc of IDS) {
      if (requestOf(g, npc) || (P.lastReq[npc] && day - P.lastReq[npc] < 3)) continue; const tier = tierFor(g, npc);
      for (const q of REQUESTS[roleOf(npc)]) {
        if (q.not?.includes(s.season) || (q.only && !q.only.includes(s.season)) || NOT_NOW[s.season].includes(q.item) || C.requests.some((r) => open(r) && r.item === q.item)) continue;
        if (first ? !EASY.has(q.item) || q.tier > 0 : q.tier > tier) continue; const w = first ? 1 : (C.met[npc] ? 1.5 : 1) * (1 + 0.6 * q.tier); pool.push([npc, q, w]); sum += w;
      }
    }
    if (!pool.length) return; let k = rnd(g) * sum, i = 0; while (i < pool.length - 1 && (k -= pool[i][2]) > 0) i++;
    const [npc, q] = pool[i], r = { id: 'r' + ++P.seq, npc, item: q.item, n: q.n, day, until: day + 1, state: 'open' };
    C.requests.push(r); P.lastReq[npc] = day; n++; added++; g.emit('request', { id: r.id, npc, state: 'open' });
  }
  if (added) P.news.push('ask');
}
function expire(g) {
  const s = g.state, C = s.community; for (const r of C.requests) if (open(r) && s.day > r.until) { r.state = 'expired'; r.closed = s.day; g.emit('request', { id: r.id, npc: r.npc, state: 'expired' }); }
  C.requests = C.requests.filter((r) => open(r) || s.day - r.closed <= 1);
}
/** something useful from their own things, worth about 1.3 times what was brought */
function reward(g, npc, asked, target) {
  const s = g.state, st = (s.community.stock[npc] ??= {}), out = {}, plenty = (id) => ((s.inv[id] || 0) + (s.storage[id] || 0)) * VALUE[id] > 12; let left = target;
  for (let round = 0; round < 2 && left > target * 0.3; round++) {
    let best = null; for (const id in TRADE[npc].stock) {
      if (!(st[id] > 0) || id === asked || out[id]) continue; const n = clamp(Math.round(left / VALUE[id]), 1, st[id]), v = n * VALUE[id]; if (v > left * 1.4 && v > left + 2) continue;
      const score = Math.abs(v - left) / left + (plenty(id) ? 0.4 : 0) + 0.3 * rnd(g); if (!best || score < best.score) best = { id, n, v, score };
    }
    if (!best) break; out[best.id] = best.n; if (!(st[best.id] -= best.n)) delete st[best.id]; left -= best.v;
  }
  if (empty(out)) out[FALLBACK[roleOf(npc)]] = 1; return out;
}
/** into the pack while there is room, the rest is carried to the store for you */
export function deliver(g, items) {
  const stored = {}; for (const id in items) { const n = Math.min(items[id], g.inv.room(id)), D = ITEMS[id].dur; if (n > 0) g.inv.add(id, n, D ? { durs: Array(n).fill(D) } : undefined); if (items[id] > n) { stored[id] = items[id] - n; g.inv.storeAdd(id, stored[id]); } }
  return stored;
}
export function fulfil(g, id) {
  const s = g.state, r = s.community.requests.find((x) => x.id === id), none = { reward: null }; if (s.over) return no(R.over, none); if (!r) return no(COMM.noRequest, none);
  if (!present(g, r.npc)) return no(NET.notHere(nameOf(r.npc)), none);
  if (!open(r)) return no(r.state === 'done' ? COMM.requestDone : COMM.requestOver, none); if (asleep(s)) return no(COMM.asleep(nameOf(r.npc)), none); if (helping(g, r.npc)) return no(COMM.away(nameOf(r.npc)), none);
  if (!g.inv.has(r.item, r.n)) return no(s.storage[r.item] > 0 && (s.inv[r.item] || 0) + s.storage[r.item] >= r.n ? COMM.bringFromStore(r.item) : COMM.notYet(r.item), none);
  const life = lives(g, r.item, r.n), worth = VALUE[r.item] * (life ? life.reduce((a, b) => a + Math.max(0.3, b), 0) : r.n); g.inv.remove(r.item, r.n);
  r.state = 'done'; r.closed = s.day; s.stats.requests++; known(g, r.npc); favour(g, r.npc); const items = reward(g, r.npc, r.item, worth * 1.3), stored = deliver(g, items);
  const rel = addRel(g, r.npc, 7 + 3 * Math.min(1, worth / 9)), bond = g.addBond(1.6); g.note('help'); g.emit('request', { id: r.id, npc: r.npc, state: 'done' });
  return { ok: true, reason: null, reward: { items, stored, rel, bond } };
}

// ---- shared work ----
export function helperSlots(g) { const b = g.state.vitals.bond; return { used: g.state.community.helpers.length, max: 1 + (b >= 45 ? 1 : 0) + (b >= 70 ? 1 : 0) }; }
/** every worn tool, the worst first: [{id, i, life, where}] */
function wornTools(g) {
  const out = []; for (const where of ['tools', 'stored']) for (const id in g.priv[where]) { const D = ITEMS[id]?.dur, q = g.priv[where === 'tools' ? 'grades' : 'storedGrades'][id]; if (D) g.priv[where][id].forEach((d, i) => { const full = Math.round(D * lifeOf(q?.[i] ?? 1)); if (d / full < 0.9) out.push({ id, i, life: d / full, full, where }); }); }
  return out.sort((a, b) => a.life - b.life);
}
const cereal = (s) => (s.storage.einkorn || 0) + (s.storage.barley || 0);
/** things the work itself asks for */
function workGate(g, job) {
  const s = g.state;
  if (job === 'water') return s.trough > TROUGH_CAP - 4 ? COMM.troughFine : null;
  if (job === 'grind') return cereal(s) < 3 ? COMM.noCereal : null;
  if (job === 'hides') return !(s.storage.hide_raw > 0) ? COMM.noHide : null;
  if (job === 'mend') return wornTools(g).length ? null : COMM.nothingToMend;
  return job === 'quarry' ? helperGate(g) : job === 'build' ? houseGate(g) : null;
}
function jobReason(g, npc, job) {
  const s = g.state, J = JOBS[job], who = WHO[npc]; if (s.over) return R.over; if (!who) return COMM.nobody; if (!J) return COMM.noJob; if (siteOfNpc(npc)) return NET.noWork; if (isAway(g)) return awayReason(g); if (who.role === 'child') return COMM.childWork;
  if (helping(g, npc)) return COMM.away(nameOf(npc)); if (asleep(s)) return COMM.asleep(nameOf(npc)); if (stormy(s)) return COMM.stormJob; if (s.hour < 6) return COMM.tooEarly; if (s.hour > 17) return COMM.tooLate;
  if (g.priv.community.asked[npc] === s.day) return COMM.workedToday(nameOf(npc)); if (tierFor(g, npc) < J.tier) return COMM.knowBetter(nameOf(npc));
  const h = helperSlots(g); if (h.used >= h.max) return h.max < 3 ? COMM.slotsFull : COMM.slotsMax; return workGate(g, job);
}
export function jobsFor(g, npc) {
  if (!IDS.includes(npc) || WHO[npc].role === 'child') return [];
  return JOB_IDS.map((id) => { const reason = jobReason(g, npc, id); return { id, ok: !reason, reason, hours: JOBS[id].hours, good: JOBS[id].roles.includes(roleOf(npc)) }; });
}
export function assignJob(g, npc, job) {
  const reason = jobReason(g, npc, job); if (reason) return no(reason, { until: null }); const s = g.state, P = g.priv.community, now = absHour(s), end = now + JOBS[job].hours, use = {};
  const useUp = (id, n) => { n = Math.min(n, s.storage[id] || 0); if (n > 0) { g.inv.storeRemove(id, n); use[id] = n; } return n; };
  if (job === 'grind') { let n = Math.min(9, Math.floor(cereal(s) / 3) * 3); n -= useUp('barley', n); useUp('einkorn', n); }
  if (job === 'hides') { useUp('hide_raw', 1); useUp('fat', 1); }
  if (job === 'quarry') g.today().work += 0.5;                 // their half session counts within the day's stone work
  const cost = tierFor(g, npc) >= 3 || now - (P.favour[npc] ?? -1e9) <= FAVOUR_HOURS ? 0 : addRel(g, npc, -1.5, true);
  const until = { day: Math.floor(end / 24) + 1, hour: Math.round((end % 24) * 1000) / 1000 }; P.asked[npc] = s.day; known(g, npc);
  s.community.helpers.push({ npc, job, from: { day: s.day, hour: Math.round(s.hour * 1000) / 1000 }, until, ...(empty(use) ? null : { use }) });
  g.note('ask'); g.emit('job', { npc, job, phase: 'start', got: {} }); return { ok: true, reason: null, until: { ...until }, rel: cost };
}
/** what somebody brings back */
function harvest(g, h) {
  const s = g.state, S = SEASONS[s.season], J = JOBS[h.job], k = J.roles.includes(roleOf(h.npc)) ? GOOD : 1, got = {}, put = (id, n) => { if (n > 0) got[id] = (got[id] || 0) + n; };
  switch (h.job) {
    case 'wood': put('wood', roll(g, J.out.wood * k)); break;
    case 'gather': for (const id in J.out) put(id, roll(g, J.out[id] * k * Math.min(1, S.plants[id] || 0))); if (empty(got)) put('hawthorn', 1); break;
    case 'hunt': for (const id in J.out) put(id, roll(g, J.out[id] * k * (s.season === 'winter' ? 0.5 : 1))); if (empty(got)) put('bone', 1); break;
    case 'grind': put('flour', Math.max(1, roll(g, ((h.use?.einkorn || 0) + (h.use?.barley || 0)) / 3 * k))); break;
    case 'hides': put('leather', 1); if (k > 1 && s.storage.hide_raw > 0 && rnd(g) < GOOD - 1) { g.inv.storeRemove('hide_raw', 1); put('leather', 1); } break;
    case 'water': s.trough = Math.min(TROUGH_CAP, s.trough + 12 * k); break;
    case 'quarry': carve(g, 0.12 * k); break;
    case 'mend': for (const t of wornTools(g).slice(0, 2)) { const a = g.priv[t.where][t.id]; a[t.i] = Math.min(t.full, Math.round(a[t.i] + t.full * 0.5 * k)); } g.inv.recalc(); break;
    case 'build': h.idle = !houseHelp(g, k > 1 ? 1.15 : 1); break;
  }
  for (const id in got) g.inv.storeAdd(id, got[id]); return got;
}
/** a little is learned from watching good hands at work */
const WATCH = { mend: 'knap', hides: 'hide', quarry: 'carve', build: 'build', hunt: 'hunt' };
/** called every step, also while hours are skipped: work ends when it ends */
export function stepCommunity(g) {
  const L = g.state.community.helpers; if (!L.length) return; const now = absHour(g.state) + 1e-6;
  for (let i = 0; i < L.length; i++) {
    const h = L[i]; if ((h.until.day - 1) * 24 + h.until.hour > now) continue; L.splice(i--, 1); const got = harvest(g, h); g.state.stats.jobs++; if (WATCH[h.job] && JOBS[h.job].roles.includes(roleOf(h.npc))) grow(g, WATCH[h.job], 0.6, 0.15);
    g.emit('job', { npc: h.npc, job: h.job, phase: 'done', got }); g.toast((h.idle ? HANDS.house.idle : COMM.jobDone[h.job] || COMM.jobDone.other)(nameOf(h.npc)), 'work', { npc: h.npc });
  }
}

// ---- lessons ----
function lessonReason(g, child, id) {
  const s = g.state, C = s.community; if (s.over) return R.over; if (!CHILDREN.includes(child)) return COMM.notChild; if (!present(g, child)) return NET.notHere(nameOf(child)); if (!LESSONS[id]) return COMM.noLesson;
  if (C.lessons[child][id] >= 3) return COMM.knowsAll(nameOf(child)); if (C.taught[child] === s.day) return COMM.taughtToday(nameOf(child)); if (stormy(s)) return COMM.storm;
  if (s.hour < 6 || s.hour >= 21.5) return COMM.childAsleep; return s.hour >= 18.5 && !s.hearth.lit ? COMM.lessonFire : null;
}
export const lessonsFor = (g, child) => (CHILDREN.includes(child) ? LESSON_IDS.map((id) => { const reason = lessonReason(g, child, id); return { id, level: g.state.community.lessons[child][id], ok: !reason, reason }; }) : []);
export function teach(g, child, id, score = 0.5) {
  const s = g.state, C = s.community, why = lessonReason(g, child, id), at = () => C.lessons[child]?.[id] ?? 0; if (why) return no(why, { level: at(), up: false });
  const q = clamp(Number.isFinite(score) ? score : 0.5), P = g.priv.community, key = child + ':' + id; C.taught[child] = s.day; s.stats.lessons++; known(g, child);
  const up = q >= PASS || (P.weak[key] || 0) >= 1; if (up) { C.lessons[child][id]++; delete P.weak[key]; } else P.weak[key] = 1;
  const level = at(), rel = addRel(g, child, 4), bond = g.addBond(0.8 + (up && level === 3 ? 1.5 : 0)); g.note('teach');
  if (up) { g.emit('lesson', { npc: child, lesson: id, level }); g.toast(level === 3 ? COMM.lessonFull(nameOf(child)) : COMM.lessonUp(nameOf(child)), 'good'); }
  if (id === 'stone') grow(g, 'knap', q, 0.4); if (id === 'tracks') grow(g, 'hunt', q, 0.3);          // who teaches learns twice
  addVital(g, 'energy', -1); g.advance(LESSON_HOURS, { moving: 'idle' }, 'work'); return s.over ? no(R.over, { level, up }) : { ok: true, reason: null, level, up, rel, bond };
}
/** herdMarks: mark the herds on the map; helpers: how many people can be out at once; tracks/plants/stone: the best level any child has reached */
export function perks(g) {
  const L = g.state.community.lessons, best = (id) => Math.max(...CHILDREN.map((c) => L[c][id])), tracks = best('tracks');
  return { herdMarks: tracks >= 1, helpers: helperSlots(g).max, tracks, plants: best('plants'), stone: best('stone'), mastered: mastered(g) };
}
const BASKET = { // what a child who knows plants brings at dawn, by level 1..3
  spring: [{ herbs: 2 }, { herbs: 4 }, { herbs: 4, almond: 1 }], autumn: [{ hawthorn: 2 }, { hawthorn: 3, herbs: 1 }, { hawthorn: 4, herbs: 2 }],
  summer: [{ almond: 1 }, { almond: 2, herbs: 1 }, { almond: 3, herbs: 1 }], winter: [{ herbs: 1 }, { hawthorn: 1 }, { hawthorn: 2 }],
};
function childGifts(g) {
  const s = g.state, P = g.priv.community;
  for (const c of CHILDREN) {
    const L = s.community.lessons[c]; if (L.plants) { const b = BASKET[s.season][L.plants - 1]; for (const id in b) g.inv.storeAdd(id, b[id]); P.news.push('plants:' + c); }
    if (L.stone && rnd(g) < 0.12 + 0.08 * L.stone) { const blade = L.stone > 1 && rnd(g) < 0.5; if (blade) g.inv.storeAdd('blade', 1, { durs: [8 + 4 * L.stone], grades: [L.stone > 2 ? 1 : 0] }); else g.inv.storeAdd('arrow', 1 + L.stone); P.news.push((blade ? 'blade:' : 'arrow:') + c); }
  }
}

// ---- mornings ----
export function dawnCommunity(g) {
  const s = g.state, C = s.community, P = g.priv.community; P.day = s.day; P.news = [];
  for (const id of IDS) { const t = tierFor(g, id); if (t > 1) C.rel[id] = Math.round(Math.max(TIERS[t].min, C.rel[id] - 0.4) * 100) / 100; }
  for (const npc in P.handed) { const H = P.handed[npc]; for (const id in H) if (!(H[id] = Math.floor(H[id] / 2))) delete H[id]; if (empty(H)) delete P.handed[npc]; }
  expire(g); for (const id of IDS) restock(g, id); if (!isAway(g)) askAround(g, false); childGifts(g);        // nobody asks a favour of somebody who is not there
}
/** v0.5: weeks have gone by. Nobody waits for an old favour, everybody has the things of the new season at hand */
export function seasonCommunity(g) {
  const s = g.state, C = s.community, P = g.priv.community; Object.assign(C, { requests: [], helpers: [], taught: {} }); Object.assign(P, { day: s.day, handed: {}, asked: {}, lastReq: {}, favour: {}, news: [] }); for (const id of IDS) restock(g, id); askAround(g, false); P.news = [];
}
/** v0.5: a new generation. The grown-ups have known the heir since birth; the two children are new, and nobody has taught them yet */
export function passRelations(g, [base, k], gone = []) {
  const s = g.state, C = s.community, P = g.priv.community; for (const id in C.rel) C.rel[id] = r1(CHILDREN.includes(id) ? 14 : IDS.includes(id) ? Math.min(84, base + k * C.rel[id]) : k * C.rel[id]);
  for (const id of CHILDREN) { delete C.met[id]; delete C.visits[id]; for (const l of LESSON_IDS) C.lessons[id][l] = 0; } P.weak = {};
  for (const id of gone) { C.rel[id] = r1(Math.min(C.rel[id], base + 10)); delete C.met[id]; delete C.visits[id]; }   // somebody younger does their work now: known from childhood, but not yet a friend
}
/** told once the player is awake and the day has begun */
export function communityNews(g) {
  const P = g.priv.community; if (!P.news.length || (g.state.day === 1 && g.state.hour < 5.9)) return; const L = P.news; P.news = [];
  for (const n of L) { const [k, c] = n.split(':'); if (k === 'wild') { g.toast(HANDS.news[c], c === 'caught' ? 'good' : 'info'); continue; } if (k === 'year') { g.toast(YEAR_TEXT.news[c], c === 'shattered' ? 'info' : 'work'); continue; } g.toast(k === 'ask' ? COMM.someoneAsks : COMM.childGift[k](nameOf(c)), k === 'ask' ? 'info' : 'bond'); }
}
/** which of the daily tasks about people make sense today */
export const socialToday = (g) => ({ request: requests(g).length > 0, ask: IDS.some((id) => roleOf(id) !== 'child' && tierFor(g, id) >= 1), teach: CHILDREN.some((c) => LESSON_IDS.some((l) => g.state.community.lessons[c][l] < 3)), meet: IDS.filter((id) => g.state.community.met[id]).length < 6 });
