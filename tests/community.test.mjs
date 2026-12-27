import test from 'node:test'; import assert from 'node:assert/strict';
import { createGame, TASKS } from '../src/game/index.js'; import { chooseTasks } from '../src/game/tasks.js'; import { mulberry32 } from '../src/core/rng.js'; import { COMM } from '../src/game/text.js';
import { VALUE, TIERS, tierOf, ROLE_TRADE, REQUESTS, JOBS, JOB_IDS, LESSON_IDS } from '../src/data/community.js'; import { VILLAGER_DEFS } from '../src/people/villagers.js';
import { ITEMS, ITEM_IDS } from '../src/data/items.js'; import { SEASON_IDS } from '../src/data/seasons.js'; import { run } from '../tools/sim_balance.mjs';

const IDS = VILLAGER_DEFS.map((v) => v.id), ROLE = Object.fromEntries(VILLAGER_DEFS.map((v) => [v.id, v.role])), MOODS = ['empty', 'refuse', 'little', 'fair', 'generous'];
const comfort = (g) => Object.assign(g.state.vitals, { health: 100, hunger: 80, water: 80, energy: 90, warmth: 50, breath: 100 });
const until = (g, hour) => { let n = 0; do { comfort(g); g.rest(Math.max(0.1, Math.min(4, ((hour - g.state.hour + 24) % 24) || 0.1))); } while (Math.abs(((g.state.hour - hour + 36) % 24) - 12) > 0.06 && n++ < 500); comfort(g); };
const pack = (g, id, n) => { g.state.storage[id] = (g.state.storage[id] || 0) + n; const r = g.take(id, n); assert.ok(r.ok && r.n === n, `take ${n} ${id}: ${r.reason?.en}`); };
const bilingual = (r, what) => assert.ok(r && typeof r.tr === 'string' && r.tr.length > 5 && typeof r.en === 'string' && r.en.length > 5 && !/undefined|\[object/.test(r.tr + r.en), `bilingual: ${what}`);
const finite = (o, path = '') => { for (const k in o) { const v = o[k]; if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path}.${k} = ${v}`); else if (v && typeof v === 'object') finite(v, `${path}.${k}`); } };
const at = (hour, o = {}) => { const g = createGame({ season: 'spring', seed: 5, ...o }); until(g, hour); return g; };
const calm = (g) => { g.state.weather.storm = 0; return g; };

test('start: twelve strangers, one easy request, a morning stock', () => {
  for (const season of SEASON_IDS) for (let seed = 1; seed <= 25; seed++) {
    const g = createGame({ season, seed }), C = g.state.community; assert.deepEqual(Object.keys(C.rel), IDS); for (const id of IDS) { const v = C.rel[id]; assert.ok(v >= 0 && v <= 12); if (['child', 'grinder'].includes(ROLE[id])) assert.ok(v >= 8); const r = g.relation(id); assert.equal(r.tier, 0); assert.ok(r.value === v && r.next >= 0 && r.next < 1); }
    const q = g.requests(); assert.equal(q.length, 1); assert.ok(['wood', 'stick', 'fiber', 'herbs'].includes(q[0].item)); assert.deepEqual(g.requestOf(q[0].npc), q[0]); assert.equal(q[0].state, 'open'); assert.ok(!(season === 'winter' || season === 'summer') || q[0].item !== 'herbs');
    for (const id of IDS) { const v = g.barterView(id); assert.equal(v.closed, null); assert.deepEqual(v.likes, ROLE_TRADE[ROLE[id]].likes); for (const x of v.stock) { assert.ok(x.n > 0 && Number.isInteger(x.n)); if (season === 'winter') assert.ok(!['einkorn', 'barley', 'almond', 'herbs'].includes(x.id)); } }
    assert.deepEqual(g.helperSlots(), { used: 0, max: 1 }); assert.equal(g.perks().herdMarks, false); assert.ok(g.state.tasks.some((t) => t.id === 'meet_people') && g.state.tasks.some((t) => t.id === 'help_neighbour'));
  }
  assert.equal(createGame({}).relation('v99').tier, 0); assert.ok(ITEM_IDS.every((id) => VALUE[id] > 0));
});

test('talk: a little closer once a day, the first time is a meeting, tiers are announced', () => {
  const g = createGame({ seed: 3 }), C = g.state.community, ev = [], said = []; g.on('relation', (e) => ev.push(e)); g.on('toast', (t) => said.push(t)); const a = C.rel.v3, r = g.talk('v3'); assert.ok(r.ok && r.first && r.bond > 0); assert.equal(r.rel, 1.5); assert.ok(Math.abs(C.rel.v3 - a - 1.5) < 0.01); assert.equal(C.met.v3, 1); assert.equal(C.visits.v3, 1);
  assert.equal(g.talk('v3').rel, 0); assert.equal(ev.length, 0); C.rel.v3 = 14; until(g, 9); until(g, 6); const again = g.talk('v3'); assert.equal(again.first, false); assert.deepEqual(ev, [{ npc: 'v3', tier: 1, up: true }]); assert.ok(said.some((t) => /Sela/.test(t.tr) && /Sela/.test(t.en)));
});

test('relations fade slowly above acquaintance and never below their tier', () => {
  const g = createGame({ seed: 3 }), C = g.state.community; Object.assign(C.rel, { v1: 10, v2: 20, v3: 50, v4: 35.2, v5: 100 }); until(g, 12); for (let i = 0; i < 3; i++) until(g, 12); assert.equal(g.state.day, 4); assert.ok(Math.abs(C.rel.v1 - 10) < 1e-9 && C.rel.v2 === 20); assert.ok(Math.abs(C.rel.v3 - 48.8) < 0.01); assert.equal(C.rel.v4, 35); assert.ok(Math.abs(C.rel.v5 - 98.8) < 0.01);
  const fade = (rel) => { const h = createGame({ seed: 3 }); for (const id of IDS) h.state.community.rel[id] = rel; h.state.vitals.bond = 60; until(h, 4); h.state.vitals.bond = 60; until(h, 6); return 60 - h.state.vitals.bond; }; assert.ok(fade(70) < fade(5) * 0.75, 'friends help belonging hold');
});

test('exchange: moods follow the inner measure, tiers soften it, likes count more, plenty counts less', () => {
  const g = calm(at(9)), s = g.state, C = s.community; C.stock.v1 = { meat_raw: 3, horn: 1 }; C.rel.v1 = 0; const mood = (give, get) => { const r = g.barterMood('v1', give, get); assert.ok(MOODS.includes(r.mood)); assert.equal(r.ok, r.mood === 'fair' || r.mood === 'generous'); if (!r.ok) bilingual(r.reason, r.mood); return r.mood; };
  assert.equal(mood({}, {}), 'empty'); assert.equal(mood(null, undefined), 'empty'); assert.equal(mood({ flint: 1 }, {}), 'refuse', 'does not have it'); pack(g, 'flint', 3); pack(g, 'almond', 6); pack(g, 'arrow', 4);
  assert.equal(mood({ flint: 1 }, { meat_raw: 1 }), 'fair'); assert.equal(mood({ almond: 2 }, { meat_raw: 1 }), 'little'); assert.equal(mood({ almond: 1 }, { meat_raw: 3 }), 'refuse'); assert.equal(mood({ flint: 2 }, { meat_raw: 1 }), 'generous'); assert.equal(mood({}, { meat_raw: 1 }), 'refuse'); assert.equal(mood({ flint: 1 }, { meat_raw: 4 }), 'refuse'); assert.equal(mood({ flint: 1 }, { cloak: 1 }), 'refuse'); assert.equal(mood({ almond: 1 }, {}), 'generous'); assert.equal(mood({ flint: 1 }, { flint: 1 }), 'empty');
  // tier thresholds: 1.15 - 0.09 * tier, give is 2 almonds = 3 against 1 raw meat = 3
  for (let t = 0; t < TIERS.length; t++) { C.rel.v1 = TIERS[t].min; assert.equal(tierOf(C.rel.v1), t); assert.equal(g.barterMood('v1', { almond: 2 }, { meat_raw: 1 }).ok, 3 >= 3 * (1.15 - 0.09 * t)); }
  C.rel.v1 = 0; C.stock.v1 = { meat_raw: 3, flint: 9 }; assert.equal(mood({ flint: 1 }, { meat_raw: 1 }), 'little', 'has plenty of flint'); assert.doesNotMatch(JSON.stringify(COMM.little({ tr: 'Aru', en: 'Aru' })), /\d/);
  const used = calm(at(9)); used.state.community.stock.v3 = { einkorn: 3 }; const whole = used.barterMood('v3', { blade: 1 }, { einkorn: 3 }).ok; used.state.dur.blade; for (let i = 0; i < 20; i++) used.gather('herbs'); let n = 0; while (used.state.dur.blade > 3 && n++ < 30) { used.gather('einkorn'); used.drop('einkorn', 99); } assert.ok(whole && !used.barterMood('v3', { blade: 1 }, { einkorn: 3 }).ok, 'a worn blade is worth less');
});

test('exchange: goods change hands, weight is checked, refusals and small offers cost nothing', () => {
  const g = calm(at(9)), s = g.state, C = s.community; C.stock.v7 = { cloak: 1, waterskin: 1, leather: 2 }; const rel = C.rel.v7; pack(g, 'almond', 5); let r = g.barter('v7', { almond: 5 }, { cloak: 1 }); assert.equal(r.ok, false); bilingual(r.reason, 'little'); assert.equal(r.rel, 0); assert.equal(C.rel.v7, rel); assert.equal(s.inv.almond, 5);
  g.store('almond', 9); pack(g, 'hide_raw', 4); r = g.barter('v7', { hide_raw: 4 }, { waterskin: 1 }); assert.ok(r.ok, r.reason?.en); assert.equal(r.gift, false); assert.equal(s.inv.waterskin, 2); assert.equal(s.skinCap, 10); assert.ok(!s.inv.hide_raw); assert.equal(C.stock.v7.hide_raw, 4); assert.equal(C.stock.v7.waterskin, undefined); assert.equal(s.stats.swaps, 1); assert.ok(C.met.v7);
  C.stock.v5 = { limestone: 9 }; pack(g, 'necklace', 1); r = g.barter('v5', { necklace: 1 }, { limestone: 8 }); assert.equal(r.ok, false); bilingual(r.reason, 'heavy'); assert.ok(s.load <= s.cap && s.inv.necklace === 1); assert.ok(g.barter('v5', { necklace: 1 }, { limestone: 2 }).ok); assert.ok(s.load <= s.cap);
  C.stock.v5 = { scraper: 1 }; pack(g, 'basalt', 2); assert.ok(g.barter('v5', { basalt: 2 }, { scraper: 1 }).ok); assert.equal(s.dur.scraper, ITEMS.scraper.dur);
  s.sips = 10; C.stock.v2 = {}; assert.ok(g.barter('v2', { waterskin: 1 }, {}).ok); assert.equal(s.sips, 5);
});

test('gifts: warmth grows with worth, less and less within a day', () => {
  const g = calm(at(9)), s = g.state, C = s.community; C.stock.v9 = {}; C.rel.v9 = 5; pack(g, 'ochre', 6); const b = s.vitals.bond, a = g.barter('v9', { ochre: 2 }, {}), c = g.barter('v9', { ochre: 2 }, {}), d = g.barter('v9', { ochre: 2 }, {}); assert.ok(a.ok && a.gift && a.mood === 'generous'); assert.ok(a.rel > 2 && c.rel < a.rel && d.rel < c.rel); assert.ok(a.rel + c.rel + d.rel <= 8.1); assert.ok(s.vitals.bond > b); until(g, 9); pack(g, 'ochre', 2); assert.ok(g.barter('v9', { ochre: 2 }, {}).rel > d.rel);
});

test('closed at night, in storms and while somebody works for you; children only swap small things', () => {
  const g = at(9), s = g.state; s.community.rel.v10 = 40; pack(g, 'almond', 4); s.weather.storm = 0.9; bilingual(g.barterView('v1').closed, 'storm'); assert.equal(g.barterMood('v1', { almond: 1 }, {}).mood, 'refuse'); assert.equal(g.assignJob('v10', 'wood').ok, false); assert.equal(g.teach('v11', 'plants', 1).ok, false); calm(g);
  assert.ok(g.assignJob('v10', 'wood').ok); bilingual(g.barterView('v10').closed, 'away'); g.store('blade', 1); pack(g, 'blade', 1); s.community.stock.v11 = { stick: 2 }; let r = g.barter('v11', { blade: 1 }, {}); assert.equal(r.ok, false); bilingual(r.reason, 'small'); assert.ok(g.barter('v11', { almond: 1 }, { stick: 1 }).ok);
  until(g, 22.5); bilingual(g.barterView('v1').closed, 'night'); assert.equal(g.barter('v1', { almond: 1 }, {}).ok, false); assert.ok(g.barterView('v99').closed); assert.equal(g.barter('v99', {}, {}).ok, false);
});

/** a greedy trader: random swaps, kept only when they gain in the inner measure. Goods rest in the store, so weight never ends it. Returns [gain after each round, all the neighbours had] */
function trader(rel, seed, rounds = 12) {
  const g = calm(at(9)), s = g.state, C = s.community, r = mulberry32(seed), pick = (a) => a[r() * a.length | 0], wealth = () => ITEM_IDS.reduce((a, id) => a + VALUE[id] * ((s.inv[id] || 0) + (s.storage[id] || 0)), 0); for (const id of IDS) C.rel[id] = rel;
  let had = 0, swaps = 0; for (const id of IDS) for (const x of g.barterView(id).stock) had += x.n * VALUE[x.id]; for (const id in s.inv) g.drop(id, 99); s.storage = { almond: 8, flint: 2, wood: 6 }; const start = wealth(), curve = [];
  for (let round = 0; round < rounds; round++) { for (let k = 0; k < 4000; k++) { const npc = pick(IDS), v = g.barterView(npc).stock, b = pick(Object.keys(s.storage)); if (!v.length || !b) continue; const a = pick(v), n = Math.min(s.storage[b], 1 + (r() * 8 | 0)), m = 1 + (r() * a.n | 0); if (n * VALUE[b] >= m * VALUE[a.id] || !g.take(b, n).ok) continue; if (g.barter(npc, { [b]: s.inv[b] }, { [a.id]: m }).ok) swaps++; for (const id in s.inv) g.store(id, 99); } curve.push(wealth() - start); }
  return { curve, had, swaps };
}
test('no endless exchange: there and back never pays, and a day of clever swapping runs dry', () => {
  let trips = 0; for (const rel of [0, 20, 40, 65, 90]) for (const npc of ['v1', 'v3', 'v5', 'v7', 'v8', 'v9', 'v10']) for (const mine of ['almond', 'flint', 'ochre', 'wood', 'arrow', 'fat', 'einkorn']) {
    const g = calm(at(9)), s = g.state, C = s.community; C.rel[npc] = rel; pack(g, mine, 6);
    for (const { id, n } of g.barterView(npc).stock) for (let give = 1; give <= 6; give++) for (let got = n; got >= 1; got--) {
      if (id === mine || (s.inv[mine] || 0) < give || !g.barterMood(npc, { [mine]: give }, { [id]: got }).ok) continue; const before = s.inv[mine]; if (!g.barter(npc, { [mine]: give }, { [id]: got }).ok) continue; trips++;
      for (let back = C.stock[npc][mine] || 0; back >= 1; back--) if (g.barter(npc, { [id]: got }, { [mine]: back }).ok) break; assert.ok((s.inv[mine] || 0) <= before, `${npc} tier ${tierOf(rel)}: ${give} ${mine} -> ${got} ${id} -> back`); if ((s.inv[id] || 0) >= got) g.drop(id, got);
    }
  }
  assert.ok(trips > 300, `${trips} round trips`);
  for (const rel of [5, 90]) for (const seed of [1, 2]) { const { curve, had, swaps } = trader(rel, seed); assert.ok(swaps > 0); assert.ok(curve.at(-1) <= had, `gain ${curve.at(-1)} of ${had}`); assert.equal(curve.at(-1), curve.at(-4), 'it runs dry'); }
});

test('requests: 1-3 open, valid two days, possible in the season and right for the tier', () => {
  for (const season of SEASON_IDS) { const seen = new Set(); for (const seed of [1, 2, 3]) { const g = createGame({ season, seed }), C = g.state.community, r = mulberry32(seed); let expired = 0; g.on('request', (e) => { if (e.state === 'expired') expired++; });
    for (let day = 1; day <= 20; day++) { const q = g.requests(); assert.ok(q.length >= 1 && q.length <= 3, `${season} day ${g.state.day}: ${q.length}`); assert.equal(new Set(q.map((x) => x.npc)).size, q.length); for (const x of q) { seen.add(x.item); const def = REQUESTS[ROLE[x.npc]].find((d) => d.item === x.item && d.n === x.n); assert.ok(def && def.tier <= Math.max(g.relation(x.npc).tier, 4 * (x.day !== g.state.day))); assert.ok(!def.not?.includes(season) && (!def.only || def.only.includes(season))); assert.ok(g.state.day - x.day <= 1 && x.until === x.day + 1); } for (const id of IDS) C.rel[id] = r() * 100; until(g, 6); }
    assert.ok(expired > 5); assert.ok(C.requests.length < 12); }
    if (season === 'winter') for (const id of ['einkorn', 'barley', 'herbs', 'almond', 'porridge']) assert.ok(!seen.has(id), `winter ${id}`); assert.ok(seen.size >= 6, `${season} ${[...seen]}`); }
});

test('fulfilling a request: takes the goods, gives something useful back, relation and bond grow', () => {
  for (let seed = 1; seed <= 40; seed++) { const g = createGame({ season: SEASON_IDS[seed % 4], seed }), s = g.state, C = s.community; until(g, 8); const q = g.requests()[0]; s.inv = { basket: 1 }; s.sips = 0; s.storage = {}; let r = g.fulfil(q.id); assert.equal(r.ok, false); assert.equal(r.reward, null); bilingual(r.reason, 'missing'); s.storage[q.item] = q.n; bilingual(g.fulfil(q.id).reason, 'in store'); assert.ok(g.take(q.item, q.n).ok);
    const rel = C.rel[q.npc], b = s.vitals.bond, ev = []; g.on('request', (e) => ev.push(e)); r = g.fulfil(q.id); assert.ok(r.ok); assert.ok(!s.inv[q.item]); assert.ok(r.reward.rel >= 7 && r.reward.rel <= 10); assert.ok(C.rel[q.npc] >= rel + 6.9 && s.vitals.bond > b && r.reward.bond > 0); const worth = Object.entries(r.reward.items).reduce((a, [id, n]) => a + n * VALUE[id], 0), given = q.n * VALUE[q.item]; assert.ok(worth > 0 && worth <= given * 1.3 * 1.4 + 2.1, `${given} -> ${worth}`); for (const id in r.reward.items) assert.ok((s.inv[id] || 0) + (s.storage[id] || 0) >= r.reward.items[id]);
    assert.deepEqual(ev, [{ id: q.id, npc: q.npc, state: 'done' }]); const twice = g.fulfil(q.id); assert.equal(twice.ok, false); bilingual(twice.reason, 'twice'); assert.equal(g.requestOf(q.npc), null); }
  const g = createGame({ seed: 1 }); bilingual(g.fulfil('nothing').reason, 'unknown'); const id = g.requests()[0].id; until(g, 7); until(g, 7); until(g, 6); assert.equal(g.fulfil(id).ok, false); until(g, 23); if (g.requests()[0]) assert.equal(g.fulfil(g.requests()[0].id).ok, false);
});

test('helpers: tiers, hours, slots, one job a day, no children', () => {
  const g = calm(at(7)), s = g.state, C = s.community; assert.deepEqual(g.jobsFor('v11'), []); assert.equal(g.assignJob('v11', 'wood').ok, false); bilingual(g.assignJob('v11', 'wood').reason, 'child'); assert.equal(g.assignJob('v1', 'fly').ok, false); const list = g.jobsFor('v1'); assert.deepEqual(list.map((j) => j.id), JOB_IDS); for (const j of list) { assert.equal(j.ok, false); bilingual(j.reason, j.id); assert.equal(j.hours, JOBS[j.id].hours); assert.equal(j.good, JOBS[j.id].roles.includes('hunter')); }
  for (const id of IDS) C.rel[id] = 20; assert.ok(g.jobsFor('v1').find((j) => j.id === 'wood').ok); assert.equal(g.jobsFor('v1').find((j) => j.id === 'hunt').ok, false); s.vitals.bond = 20; const ev = []; g.on('job', (e) => ev.push(e)); const a = g.assignJob('v1', 'wood'); assert.ok(a.ok); assert.equal(a.until.day, 1); assert.ok(Math.abs(a.until.hour - s.hour - 3) < 0.01); assert.equal(C.rel.v1, 18.5, 'asking costs a little'); assert.deepEqual(ev[0], { npc: 'v1', job: 'wood', phase: 'start', got: {} });
  bilingual(g.assignJob('v2', 'wood').reason, 'full'); s.vitals.bond = 45; assert.equal(g.helperSlots().max, 2); assert.ok(g.assignJob('v2', 'wood').ok); s.vitals.bond = 72; assert.deepEqual(g.helperSlots(), { used: 2, max: 3 }); C.rel.v3 = 65; assert.ok(g.assignJob('v3', 'gather').ok); assert.equal(C.rel.v3, 65, 'friends do not mind'); bilingual(g.assignJob('v4', 'wood').reason, 'max');
  until(g, 14); assert.equal(ev.filter((e) => e.phase === 'done').length, 3); assert.equal(C.helpers.length, 0); bilingual(g.assignJob('v1', 'wood').reason, 'again'); until(g, 17.5); bilingual(g.assignJob('v5', 'wood').reason, 'late'); until(g, 5.5); bilingual(g.assignJob('v5', 'wood').reason, 'early'); until(g, 7); calm(g); assert.ok(g.assignJob('v1', 'wood').ok, 'a new day');
  const f = calm(at(8)), q = f.requests()[0]; f.state.community.rel[q.npc] = 20; pack(f, q.item, q.n); f.fulfil(q.id); if (ROLE[q.npc] !== 'child') { const v = f.state.community.rel[q.npc]; assert.ok(f.assignJob(q.npc, 'wood').ok); assert.equal(f.state.community.rel[q.npc], v, 'one good turn deserves another'); }
});

test('jobs end on time whatever the clock does: ticking, resting, sleeping, crafting', () => {
  const go = (pass) => { const g = calm(at(9, { seed: 8 })), s = g.state; s.community.rel.v10 = 40; s.storage = {}; assert.ok(g.assignJob('v10', 'wood').ok); const seen = []; g.on('job', (e) => seen.push([s.day, s.hour, e.got.wood])); pass(g); assert.equal(seen.length, 1); assert.ok(Math.abs(seen[0][1] - 12) < 0.12, `ends at ${seen[0][1]}`); assert.equal(s.storage.wood, seen[0][2]); assert.equal(s.stats.jobs, 1); return seen[0][2]; };
  const n = go((g) => { for (let i = 0; i < 45 * 4; i++) g.tick(1, { moving: 'idle', shelter: 1 }); }); assert.ok(n >= 8 && n <= 9); assert.equal(go((g) => g.rest(4)), n); assert.equal(go((g) => { g.rest(2.9); assert.equal(g.state.community.helpers.length, 1); g.sleep(12); }), n); assert.equal(go((g) => { for (let i = 0; i < 9; i++) { comfort(g); pack(g, 'fiber', 4); g.craft('rope'); g.store('rope', 1); } }), n); assert.equal(go((g) => g.tick(45 * 5, { moving: 'idle', shelter: 1 })), n);
});

test('every job does its work; the good ones do it better', () => {
  const work = (npc, job, season = 'spring', set) => { const g = calm(at(7, { season, seed: 4 })), s = g.state; s.storage = { wood: 4 }; s.trough = 2; s.community.rel[npc] = 70; set?.(g); calm(g); const r = g.assignJob(npc, job); assert.ok(r.ok, `${npc} ${job}: ${r.reason?.en}`); let got; g.on('job', (e) => (got = e.got)); until(g, 13); assert.ok(got, job); return { g, s, got }; };
  assert.ok(work('v10', 'wood').got.wood >= 8); assert.equal(work('v1', 'wood').got.wood, 6); assert.ok(work('v8', 'water').s.trough >= 18); assert.ok(work('v5', 'water').s.trough >= 14);
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), f = work('v3', 'gather', 'spring').got; assert.ok(f.herbs >= 4); const w = work('v3', 'gather', 'winter').got; assert.ok(!w.einkorn && sum(w) >= 1 && sum(w) < sum(f)); const h = work('v1', 'hunt').got, hw = work('v1', 'hunt', 'winter').got; assert.ok(h.meat_raw >= 5 && hw.meat_raw <= 3 && hw.meat_raw >= 2);
  bilingual(calm(at(7)).jobsFor('v8').find((j) => j.id === 'grind').reason, 'x'); const none = calm(at(7)); none.state.storage = {}; none.state.community.rel.v8 = 70; bilingual(none.assignJob('v8', 'grind').reason, 'no grain'); bilingual(none.assignJob('v8', 'hides').reason, 'no hide'); const m = work('v8', 'grind', 'spring', (g) => { g.state.storage = { einkorn: 6, barley: 4 }; }); assert.ok(m.got.flour >= 4); assert.equal((m.s.storage.einkorn || 0) + (m.s.storage.barley || 0), 1); assert.equal(m.s.storage.flour, m.got.flour); const l = work('v7', 'hides', 'spring', (g) => { g.state.storage = { hide_raw: 1, fat: 1 }; }); assert.equal(l.got.leather, 1); assert.ok(!l.s.storage.hide_raw && !l.s.storage.fat);
  const mend = calm(at(7)), ms = mend.state; ms.community.rel.v5 = 70; for (let i = 0; i < 18; i++) { mend.gather('einkorn'); mend.drop('einkorn', 99); } const worn = ms.dur.blade; assert.ok(worn < 8); assert.ok(mend.assignJob('v5', 'mend').ok); until(mend, 12); assert.ok(ms.dur.blade >= worn + 12 && ms.dur.blade <= ITEMS.blade.dur);
});

test('help at the pillar: about half a session, within the daily limit and the stage gates', () => {
  const g = calm(at(12)), s = g.state, C = s.community; s.vitals.bond = 72; for (const id of ['v5', 'v6', 'v1', 'v2']) C.rel[id] = 70; const r = g.assignJob('v5', 'quarry'); assert.ok(r.ok, r.reason?.en); until(g, 15.2); s.vitals.bond = 30; assert.equal(s.pillar.stage, 1); const p = s.pillar.progress; assert.ok(p > 0.13 && p < 0.2, `helper ${p}`); let own = 0; while (g.pillarWork(0.8).ok) { own++; comfort(g); } assert.equal(own, 3); assert.equal(s.hour > 18, true);
  const h = calm(at(8)), hs = h.state; hs.vitals.bond = 72; for (const id of ['v5', 'v6', 'v1']) hs.community.rel[id] = 70; for (let i = 0; i < 3; i++) { h.pillarWork(0.8); comfort(h); } assert.ok(hs.hour < 12); bilingual(h.assignJob('v5', 'quarry').reason, 'enough'); until(h, 8); calm(h); hs.pillar = { stage: 3, progress: 0.1, motif: null }; bilingual(h.assignJob('v5', 'quarry').reason, 'motif'); h.setMotif('fox'); hs.pillar.progress = 0.95; assert.ok(h.assignJob('v5', 'quarry').ok); until(h, 13); assert.equal(hs.pillar.stage, 3); assert.equal(hs.pillar.progress, 1); assert.equal(h.pillarNeeds().haul, true); bilingual(h.assignJob('v6', 'quarry').reason, 'done');
});

test('lessons: one a day per child, two weak ones also do, the gifts follow', () => {
  const g = calm(at(9, { seed: 6 })), s = g.state, C = s.community, ev = []; g.on('lesson', (e) => ev.push(e)); assert.deepEqual(g.lessonsFor('v1'), []); assert.equal(g.teach('v1', 'plants', 1).ok, false); bilingual(g.teach('v11', 'cooking', 1).reason, 'unknown'); assert.deepEqual(g.lessonsFor('v11').map((l) => [l.id, l.level, l.ok]), LESSON_IDS.map((id) => [id, 0, true]));
  const rel = C.rel.v11; let r = g.teach('v11', 'tracks', 0.8); assert.ok(r.ok && r.up && r.level === 1); assert.ok(Math.abs(C.rel.v11 - rel - 4) < 0.02); assert.deepEqual(ev, [{ npc: 'v11', lesson: 'tracks', level: 1 }]); assert.equal(g.perks().herdMarks, true); r = g.teach('v11', 'plants', 1); assert.equal(r.ok, false); bilingual(r.reason, 'today'); for (const l of g.lessonsFor('v11')) assert.equal(l.ok, false);
  r = g.teach('v12', 'plants', 0.2); assert.ok(r.ok && !r.up && r.level === 0); until(g, 9); calm(g); r = g.teach('v12', 'plants', 0.2); assert.ok(r.up && r.level === 1); const herbs = s.storage.herbs || 0; until(g, 6); assert.ok(s.storage.herbs >= herbs + 2, 'brings herbs at dawn'); until(g, 9); calm(g); g.teach('v12', 'plants', 1); until(g, 9); calm(g); r = g.teach('v12', 'plants', 1); assert.equal(r.level, 3); until(g, 9); calm(g); bilingual(g.teach('v12', 'plants', 1).reason, 'full'); assert.equal(g.perks().mastered, 1);
  until(g, 20); s.hearth.lit = false; bilingual(g.teach('v12', 'stone', 1).reason, 'fire'); s.hearth.lit = true; s.hearth.fuel = 0.8; calm(g); assert.ok(g.teach('v12', 'stone', 1).ok); until(g, 23); bilingual(g.teach('v11', 'stone', 1).reason, 'asleep'); C.lessons.v11.stone = 3; C.lessons.v12.stone = 3; const n = (s.storage.arrow || 0) + (s.storage.blade || 0); for (let i = 0; i < 14; i++) until(g, 6); assert.ok((s.storage.arrow || 0) + (s.storage.blade || 0) > n + 2);
});

test('rites bring everybody closer, twice a day at most; no raising before the fourth day', () => {
  const g = at(18.5), s = g.state, C = s.community, a = { ...C.rel }; s.hearth.lit = true; s.hearth.fuel = 1; s.storage.flatbread = 20; assert.ok(g.ritualFinish('feast', 0.8).ok); for (const id of IDS) assert.ok(Math.abs(C.rel[id] - a[id] - 1) < 0.02); assert.ok(g.ritualFinish('story', 0.8).ok); pack(g, 'ochre', 1); comfort(g); g.ritualFinish('ancestors', 0.8); assert.ok(Math.abs(C.rel.v1 - a.v1 - 2) < 0.03);
  const h = at(12), hs = h.state; hs.pillar = { stage: 4, progress: 1, motif: 'fox' }; hs.storage.flatbread = 20; for (let day = 1; day <= 4; day++) { hs.vitals.bond = 90; assert.equal(hs.day, day); const st = h.ritualStatus('raising'); assert.equal(st.ok, day >= 4); if (day < 4) { bilingual(st.reason, 'guests'); assert.equal(h.ritualFinish('raising', 1).ok, false); until(h, 12); } } assert.ok(h.ritualFinish('raising', 1).ok && hs.won);
});

test('tasks about people are mixed in, never more than two per phase, and only when they can be done', () => {
  const none = { request: false, ask: false, teach: false, meet: false }; for (const season of SEASON_IDS) for (let day = 1; day <= 24; day++) for (const social of [undefined, none]) for (const pillarStage of [0, 4]) { const ids = chooseTasks({ season, day, seed: 9, pillarStage, social }), per = {}; for (const id of ids) per[TASKS[id].phase] = (per[TASKS[id].phase] || 0) + 1; assert.ok(Object.values(per).every((n) => n <= 2)); assert.equal(Object.keys(per).length, 6); if (social) assert.ok(!ids.some((id) => ['meet_people', 'help_neighbour', 'teach_child', 'ask_help'].includes(id))); }
});

test('a v0.1 save loads: the community appears, the old progress stays', () => {
  const a = createGame({ season: 'autumn', seed: 12 }); until(a, 10); until(a, 10); a.gather('wood'); a.state.vitals.bond = 60; a.state.pillar.stage = 2; const old = a.serialize(); old.v = 1; delete old.state.community; delete old.priv.community; delete old.priv.rng.people; for (const k of ['gifts', 'swaps', 'requests', 'jobs', 'lessons']) delete old.state.stats[k]; for (const k of ['gifts', 'lean', 'giftBond', 'rites']) delete old.priv.day[k];
  const g = createGame({ save: JSON.parse(JSON.stringify(old)) }), s = g.state; assert.equal(s.day, 2); assert.equal(s.pillar.stage, 2); assert.equal(s.inv.wood, a.state.inv.wood); assert.equal(Object.keys(s.community.rel).length, 12); assert.ok(g.requests().length === 1 && g.barterView('v3').stock.length > 0); assert.ok(g.relation('v1').value >= 6, 'not a stranger any more'); finite(g.serialize()); assert.equal(g.serialize().v, 5); g.talk('v1'); until(g, 10); assert.ok(g.requests().length >= 1); finite(g.serialize());
  const half = calm(at(9)); half.state.community.rel.v10 = 40; half.assignJob('v10', 'wood'); half.state.community.stock.v1 = {}; const copy = createGame({ save: JSON.parse(JSON.stringify(half.serialize())) }); assert.deepEqual(copy.state.community, half.state.community, 'an empty stock stays empty'); half.rest(4); copy.rest(4); assert.equal(JSON.stringify(copy.serialize()), JSON.stringify(half.serialize()));
});

/** a restless neighbour: every community call, with sense and nonsense */
function chatter(g, seed, days) {
  const r = mulberry32(seed), s = g.state, npcs = [...IDS, 'v99', undefined], pick = (a) => a[r() * a.length | 0], bag = () => { const o = {}; for (let i = r() * 3 | 0; i > 0; i--) o[pick([...Object.keys(s.inv), 'nonsense', 'cloak'])] = pick([1, 2, 3, 0.5, -1, NaN, 1e9, '2']); return o; }, want = (n) => { const st = g.barterView(n).stock, o = {}; if (st.length && r() < 0.8) { const x = pick(st); o[x.id] = 1 + (r() * x.n | 0); } return o; };
  while (s.day <= days) {
    comfort(g); s.vitals.bond = Math.max(s.vitals.bond, r() * 90); if (r() < 0.2) { const id = pick(ITEM_IDS); s.storage[id] = (s.storage[id] || 0) + 4; g.take(id, 2); } if (r() < 0.1) g.drop(pick(Object.keys(s.inv)), 9); g.rest(0.1 + r()); const n = pick(npcs), res = [() => g.talk(n), () => g.barter(n, bag(), want(n)), () => g.barter(n, bag(), bag()), () => g.barterMood(n, bag(), want(n)), () => g.fulfil(pick([...s.community.requests.map((q) => q.id), 'x', undefined])), () => g.assignJob(n, pick([...JOB_IDS, 'x'])), () => g.teach(n, pick([...LESSON_IDS, 'x']), pick([0, 0.3, 0.9, NaN, undefined, 5])), () => g.jobsFor(n), () => g.lessonsFor(n), () => g.relation(n), () => g.perks()]; const out = pick(res)(); if (out && out.ok === false && n) bilingual(out.reason, 'refusal');
    const C = s.community; for (const id of IDS) { assert.ok(C.rel[id] >= 0 && C.rel[id] <= 100); for (const k in C.stock[id]) assert.ok(C.stock[id][k] > 0 && Number.isInteger(C.stock[id][k]), `${id} ${k} ${C.stock[id][k]}`); } assert.deepEqual(Object.keys(C.rel), IDS); assert.ok(C.helpers.length <= 3 && g.requests().length <= 3); for (const src of ['inv', 'storage']) for (const id in s[src]) assert.ok(ITEMS[id] && s[src][id] > 0 && Number.isInteger(s[src][id]), `${src} ${id} ${s[src][id]}`); assert.ok(s.load <= s.cap + 5.01);
  }
}
test('twenty days in every season: no NaN, no broken stock; the same twice; the forecast does not care', () => {
  for (const season of SEASON_IDS) { const go = () => { const g = createGame({ season, seed: 17 }); chatter(g, 5, 20); finite(g.serialize()); return JSON.stringify(g.serialize()); }; assert.equal(go(), go(), season); }
  const sky = (busy) => { const g = createGame({ season: 'winter', seed: 4 }), l = []; for (let i = 0; i < 60; i++) { if (busy) { g.talk('v1'); g.barter('v1', { roasted_grain: 1 }, {}); g.requests().forEach((q) => g.fulfil(q.id)); } comfort(g); g.rest(2); l.push(g.state.weather.kind); } return l.join(); }; assert.equal(sky(true), sky(false));
});

test('balance with neighbours: autumn sits between spring and summer, nobody wins before day 4, winter stays hard', () => {
  const pack = (season, style, n) => Array.from({ length: n }, (_, i) => run(season, style, i + 1, 7)), alive = (R) => R.filter((r) => r.alive).length / R.length, careless = Object.fromEntries(SEASON_IDS.map((s) => [s, alive(pack(s, 'careless', 72))]));
  assert.ok(careless.spring > careless.autumn + 0.1 && careless.autumn > careless.summer + 0.1, JSON.stringify(careless)); assert.ok(careless.autumn >= 0.4 && careless.autumn <= 0.8); assert.ok(careless.winter <= 0.45); for (const s of ['spring', 'winter']) for (const r of pack(s, 'careful', 12)) assert.ok(r.win === null || r.win >= 4);
});
