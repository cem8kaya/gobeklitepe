import test from 'node:test'; import assert from 'node:assert/strict';
import { createGame, TASK_IDS, TASKS, PILLAR, MOTIFS, phaseAt } from '../src/game/index.js';
import { chooseTasks } from '../src/game/tasks.js';
import { ITEMS } from '../src/data/items.js'; import { RECIPES } from '../src/data/recipes.js'; import { SEASONS, SEASON_IDS } from '../src/data/seasons.js';

const HS = 45, idle = { moving: 'idle' }, walk = { moving: 'walk' };
const hours = (g, h, act = walk) => { for (let i = 0; i < h * HS; i++) g.tick(1, act); };
/** rest until the clock shows `hour` (at most a day), keeping the player alive and well */
const until = (g, hour) => { let n = 0; while (Math.abs(((g.state.hour - hour + 36) % 24) - 12) > 0.06 && n++ < 500) { comfort(g); g.rest(Math.max(0.1, Math.min(4, ((hour - g.state.hour + 24) % 24) || 0.1))); } comfort(g); };
const comfort = (g) => Object.assign(g.state.vitals, { health: 100, hunger: 80, water: 80, energy: 90, warmth: 50, breath: 100 });
const give = (g, id, n) => { g.state.storage[id] = (g.state.storage[id] || 0) + n; const r = g.take(id, n); assert.ok(r.ok && r.n === n, `take ${n} ${id}: ${r.reason?.en}`); };
const bilingual = (r, what) => { assert.ok(r && typeof r.tr === 'string' && r.tr.length > 3 && typeof r.en === 'string' && r.en.length > 3, `bilingual reason: ${what}`); };
const walkNumbers = (o, path = '') => { for (const k in o) { const v = o[k]; if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path}.${k} = ${v}`); else if (v && typeof v === 'object') walkNumbers(v, `${path}.${k}`); } };

test('start: kit, clock and state shape follow the module guide', () => {
  for (const season of SEASON_IDS) {
    const g = createGame({ season, seed: 4 }), s = g.state, w = season === 'winter';
    assert.equal(s.season, season); assert.equal(s.day, 1); assert.equal(s.hour, 5.5); assert.equal(s.phase, 'dawn'); assert.equal(s.seed, 4);
    assert.deepEqual(s.inv, { hammerstone: 1, blade: 1, roasted_grain: 2, waterskin: 1, torch: 1, bow: 1, arrow: w ? 8 : 6, ...(w ? { cloak: 1, sandals: 1 } : {}) });
    assert.equal(s.sips, 2); assert.equal(s.skinCap, 5); assert.equal(s.hand, null); assert.equal(s.over, null); assert.equal(s.won, false);
    for (const k of ['health', 'hunger', 'water', 'energy', 'breath', 'warmth', 'bond']) assert.ok(s.vitals[k] >= 0 && s.vitals[k] <= 100, k);
    for (const k of ['fuel', 'lit']) assert.ok(k in s.hearth && k in s.home); assert.deepEqual(s.pillar, { stage: 0, progress: 0, motif: null });
    const e = g.env(); for (const k of ['season', 'day', 'hour', 'cloud', 'rain', 'snowfall', 'mist', 'storm', 'snow', 'wet', 'dry', 'temp', 'windX', 'windZ', 'abundance']) assert.ok(k in e, k);
    assert.ok(e.abundance.plants && e.abundance.game > 0); assert.ok(s.load > 0 && s.load < s.cap);
  }
});

test('vitals fall slowly, faster in the hard seasons, and running costs breath, water and energy', () => {
  const after = (season, act, h = 6) => { const g = createGame({ season, seed: 2 }), v = g.state.vitals; Object.assign(v, { hunger: 90, water: 90, energy: 95 }); const a = { ...v }; hours(g, h, act); return { hunger: a.hunger - v.hunger, water: a.water - v.water, energy: a.energy - v.energy, breath: v.breath }; };
  const sp = after('spring', walk), wi = after('winter', walk), su = after('summer', walk);
  assert.ok(sp.hunger > 12 && sp.hunger < 25, `spring hunger ${sp.hunger}`); assert.ok(sp.water > 16 && sp.water < 32, `spring water ${sp.water}`); assert.ok(sp.energy > 8 && sp.energy < 22, `spring energy ${sp.energy}`);
  assert.ok(wi.hunger > sp.hunger * 1.5); assert.ok(su.water > sp.water * 1.8);
  const run = after('spring', { moving: 'run' }, 1), still = after('spring', idle, 1); assert.ok(run.water > still.water * 2 && run.energy > still.energy * 3 && run.breath === 0);
  const g = createGame({}); for (let i = 0; i < 8; i++) g.tick(1, { moving: 'run' }); const low = g.state.vitals.breath; assert.ok(low > 20 && low < 60, `breath after 8 s ${low}`); for (let i = 0; i < 6; i++) g.tick(1, idle); assert.ok(g.state.vitals.breath > low + 40);
});

test('the frame rate does not change the outcome', () => {
  const A = createGame({ season: 'autumn', seed: 8 }), B = createGame({ season: 'autumn', seed: 8 }); for (let i = 0; i < 45 * 8; i++) A.tick(1, walk); for (let i = 0; i < 45 * 8 * 30; i++) B.tick(1 / 30, walk);
  for (const k of ['hunger', 'water', 'energy', 'warmth']) assert.ok(Math.abs(A.state.vitals[k] - B.state.vitals[k]) < 0.5, `${k} ${A.state.vitals[k]} ${B.state.vitals[k]}`); assert.ok(Math.abs(A.state.weather.temp - B.state.weather.temp) < 0.1);
});

test('warmth: cold, fire, clothing, shade and sunhat all matter', () => {
  const settle = (season, hour, act, wear = {}) => { const g = createGame({ season, seed: 5 }); g.state.hour = hour; g.tick(0.01, act); Object.assign(g.state.wear, { cloak: false, ...wear }); for (let i = 0; i < 45 * 3; i++) { const w = g.state.vitals.warmth; comfort(g); g.state.vitals.warmth = w; g.tick(1, act); } return g.state.vitals.warmth; };
  const bare = settle('winter', 6, idle), cloak = settle('winter', 6, idle, { cloak: true }), fire = settle('winter', 6, { moving: 'idle', heat: 0.8 }, { cloak: true });
  assert.ok(bare < 18, `bare ${bare}`); assert.ok(cloak > bare + 6, `cloak ${cloak}`); assert.ok(fire > 45 && fire < 65, `fire ${fire}`);
  const sun = settle('summer', 12, walk), shade = settle('summer', 12, { moving: 'idle', shade: 1 }), hat = settle('summer', 12, walk, { sunhat: true }); assert.ok(sun > 72, `sun ${sun}`); assert.ok(shade < sun - 10, `shade ${shade}`); assert.ok(hat < sun - 5, `hat ${hat}`);
  const run = settle('summer', 12, { moving: 'run' }); assert.ok(run > 83 && run > sun, `run ${run}`); const mild = settle('spring', 13, walk); assert.ok(mild > 40 && mild < 62, `spring noon ${mild}`);
});

test('phase and day events fire once each, in order; a night asleep reports only where it ends', () => {
  const g = createGame({ season: 'spring', seed: 3 }), seen = []; g.on('phase', (e) => seen.push(e.phase)); g.on('day', (e) => seen.push(e.day));
  for (let i = 0; i < 45 * 24; i++) { comfort(g); g.tick(1, idle); } assert.deepEqual(seen, ['morning', 'noon', 'afternoon', 'evening', 'night', 2, 'dawn']);
  const h = createGame({ season: 'spring', seed: 3 }); until(h, 22.5); const ev = []; h.on('phase', (e) => ev.push(e.phase)); h.on('day', (e) => ev.push(e.day)); const r = h.sleep(8); assert.ok(Math.abs(r.hours - 8) < 0.01); assert.deepEqual(ev, [2, 'dawn']); assert.equal(h.state.phase, 'dawn'); assert.ok(h.state.vitals.energy > 95);
  assert.equal(phaseAt(4.9), 'night'); assert.equal(phaseAt(5), 'dawn'); assert.equal(phaseAt(11), 'noon'); assert.equal(phaseAt(21.99), 'evening'); const off = h.on('day', () => assert.fail('unsubscribed')); off(); h.sleep(12);
});

test('weather stays inside its season, changes smoothly and opens gently', () => {
  for (const season of SEASON_IDS) { const S = SEASONS[season]; for (const seed of [1, 2, 77]) {
    const g = createGame({ season, seed }), w = g.state.weather, kinds = new Set(); let p = null;
    for (let i = 0; i < 24 * 30 * 5; i++) {
      comfort(g); g.rest(0.2); kinds.add(w.kind); for (const k of ['cloud', 'rain', 'snowfall', 'mist', 'storm', 'snow', 'wet', 'dry']) assert.ok(w[k] >= 0 && w[k] <= 1, `${k} ${w[k]}`);
      assert.ok(w.temp >= S.nightTemp - 5.01 && w.temp <= S.dayTemp + 3.01, `${season} ${w.temp}`); assert.ok(Math.hypot(w.windX, w.windZ) < 24);
      if (p) { for (const k of ['cloud', 'rain', 'snowfall', 'storm', 'mist']) assert.ok(Math.abs(w[k] - p[k]) < 0.5, `${k} jumps`); assert.ok(Math.abs(w.temp - p.temp) < 3.5); } p = { ...w };
      if (g.state.day === 1) assert.ok(w.storm < 0.05, 'no storm on the first day');
      if (season === 'spring' && g.state.day === 1 && g.state.hour < 11) assert.ok(w.rain < 0.05 && w.cloud < 0.4);
    }
    if (season === 'spring' || season === 'summer') assert.equal(w.snow, 0); if (season === 'winter') assert.ok(w.snow >= 0.35); if (season === 'summer') assert.ok(!kinds.has('rain') && !kinds.has('snow')); assert.ok(kinds.size >= 3, `${season}: ${[...kinds]}`);
  } }
  const m = createGame({ season: 'spring', seed: 1 }).env().mist; assert.ok(m > 0.15 && m < 0.5, `dawn mist ${m}`);
});

test('every recipe can be made; missing things are named', () => {
  for (const r of RECIPES) for (const set of [r.in, r.alt].filter(Boolean)) {
    const g = createGame({ season: 'spring', seed: 11 }), s = g.state; s.storage = {}; s.trough = 0; for (const id in s.inv) if (id !== 'waterskin') g.drop(id, 99); s.sips = 0;
    let e = g.recipesAt(r.station).find((x) => x.recipe.id === r.id); assert.ok(e && !e.ok && e.missing.length, r.id); bilingual(e.reason, r.id); const bad = g.craft(r.id, 0.9); assert.equal(bad.ok, false); bilingual(bad.reason, r.id);
    for (const id in set) give(g, id, set[id]); for (const t of r.tool || []) give(g, t, 1); s.sips = r.water || 0; s.hearth.lit = true; s.hearth.fuel = 0.8;
    e = g.recipesAt(r.station).find((x) => x.recipe.id === r.id); assert.ok(e.ok, `${r.id}: ${JSON.stringify(e.missing)} ${e.reason?.en}`); const h0 = s.hour, c = g.craft(r.id, 0.7); assert.ok(c.ok, r.id); for (const id in r.out) assert.ok(c.got[id] >= 1 && s.inv[id] >= c.got[id], `${r.id} gives ${id}`);
    assert.ok(Math.abs(s.hour - h0 - r.hours) < 1e-6, 'takes its hours'); for (const id in set) if (!(id in r.out)) assert.ok(!s.inv[id], `${r.id} uses ${id}`); if (r.water) assert.equal(s.sips, 0);
  }
  const g = createGame({}); g.state.hearth.lit = false; give(g, 'einkorn', 2); const m = g.recipesAt('hearth').find((x) => x.recipe.id === 'roasted_grain'); assert.deepEqual(m.missing, [{ fire: true }]); bilingual(g.craft('nothing').reason, 'unknown');
});

test('quality: better hands make longer-lasting tools; only flint can be lost', () => {
  const blade = (q) => { const g = createGame({ seed: 6 }); give(g, 'flint', 1); g.drop('blade', 1); const r = g.craft('blade', q); return { r, dur: g.state.dur.blade, flint: g.state.inv.flint || 0 }; };
  const a = blade(0.2), b = blade(1), c = blade(0.05); assert.ok(a.r.ok && b.r.ok && b.dur > a.dur * 1.5); assert.equal(c.r.ok, false); bilingual(c.r.reason, 'flint'); assert.equal(c.flint, 0);
  const n = (q) => { const g = createGame({ seed: 6 }); for (const [id, k] of [['flint', 1], ['stick', 2], ['tendon', 1]]) give(g, id, k); return g.craft('arrows', q).got.arrow; }; assert.equal(n(0.2), 4); assert.equal(n(1), 7);
  const g = createGame({ seed: 6 }); give(g, 'einkorn', 3); assert.ok(g.craft('flour', 0).ok); const o = createGame({ seed: 6 }); give(o, 'obsidian', 1); o.drop('blade', 1); assert.ok(o.craft('blade', 0.5).ok); assert.ok(o.state.dur.blade > 24);
});

test('inventory: weight limit, basket, waterskins, store and take keep tool wear', () => {
  const g = createGame({ seed: 1 }), s = g.state; let n = 0, r; while ((r = g.gather('wood', 'wood')).ok && n++ < 40); assert.equal(r.ok, false); bilingual(r.reason, 'heavy'); assert.ok(s.load <= s.cap); s.storage.basalt = 3; assert.equal(g.take('basalt', 1).ok, false);
  s.storage.basket = 1; const cap = s.cap; assert.ok(g.take('basket', 1).ok); assert.ok(s.cap > cap); assert.ok(g.gather('wood', 'wood').ok); s.storage.waterskin = 1; assert.ok(g.take('waterskin', 1).ok); assert.equal(s.skinCap, 10); assert.ok(g.fillSkin().ok); assert.equal(s.sips, 10); g.drop('waterskin', 1); assert.equal(s.sips, 5); assert.equal(s.skinCap, 5);
  const d = createGame({ seed: 1 }); d.gather('einkorn', 'einkorn'); const left = d.state.dur.blade; assert.equal(left, 23); assert.ok(d.store('blade', 1).ok); assert.equal(d.state.dur.blade, undefined); d.take('blade', 1); assert.equal(d.state.dur.blade, left); assert.equal(d.store('blade', 5).n, 1); assert.equal(d.drop('cloak').ok, false);
  const kg = Object.entries(d.state.inv).reduce((a, [id, q]) => a + q * ITEMS[id].w, 0) + d.state.sips * 0.2; assert.ok(Math.abs(kg - d.state.load) < 1e-6);
});

test('a tool breaks, the hand empties, and the next one takes over', () => {
  const g = createGame({ seed: 2 }), s = g.state, toasts = []; g.on('toast', (t) => toasts.push(t)); give(g, 'spear', 1); assert.equal(g.spearHit().damage, 0); assert.ok(g.equip('spear').ok); let k = 0; while (s.inv.spear && k++ < 100) assert.ok(g.spearHit().damage > 20); assert.equal(k, 36); assert.equal(s.hand, null); assert.equal(s.dur.spear, undefined); assert.ok(toasts.some((t) => /Mızrak/.test(t.tr)));
  g.equip('bow'); let shots = 0; while (g.shoot().ok) shots++; assert.equal(shots, 6); bilingual(g.shoot().reason, 'no arrow'); assert.ok([...Array(10)].map(() => g.recoverArrow().ok).filter(Boolean).length >= 4); assert.ok(g.equip(null).ok); assert.equal(s.hand, null); assert.equal(g.shoot().ok, false); assert.equal(g.equip('flint').ok, false);
});

test('gathering, mining and butchering', () => {
  const g = createGame({ season: 'autumn', seed: 9 }), s = g.state, sum = (f, n = 6) => { let t = 0; for (let i = 0; i < n; i++) { const r = f(); assert.ok(r.ok); t += Object.values(r.got)[0]; } return t; };
  const cut = sum(() => g.gather('einkorn', 'einkorn')); g.drop('einkorn', 99); g.drop('blade', 1); const hand = sum(() => g.gather('einkorn', 'einkorn')); assert.ok(cut > hand * 1.5); g.drop('einkorn', 99); assert.equal(g.gather('nothing', 'nowhere').ok, false); assert.ok(g.gather(undefined, 'almond').got.almond >= 2);
  for (const id of ['flint', 'basalt', 'limestone', 'ochre']) { const r = g.mine(id); assert.ok(r.ok && r.got[id] >= 1, id); } const no = g.butcher('gazelle'); assert.equal(no.ok, false); bilingual(no.reason, 'blade'); s.storage = {}; for (const id of ['basalt', 'limestone', 'flint', 'almond', 'ochre']) g.drop(id, 99); s.storage.blade = 1; g.take('blade', 1);
  const r = g.butcher('gazelle'); assert.deepEqual(r.got, { tendon: 2, fat: 1, hide_raw: 1, meat_raw: 4, bone: 2, horn: 1 }); const big = g.butcher('aurochs'); assert.ok(big.ok && s.load <= s.cap); assert.equal((big.got.meat_raw || 0) + (big.stored.meat_raw || 0), 14); assert.ok(s.storage.meat_raw > 0); assert.ok(g.butcher('crane').ok);
});

test('eating and drinking', () => {
  const g = createGame({ seed: 2 }), s = g.state, v = s.vitals; v.hunger = 40; assert.ok(g.eat('roasted_grain').ok); assert.equal(Math.round(v.hunger), 52); v.water = 30; assert.ok(g.eat('waterskin').ok); assert.equal(v.water, 50); assert.equal(s.sips, 1); g.eat('waterskin'); bilingual(g.eat('waterskin').reason, 'empty skin');
  v.water = 20; assert.ok(g.drink().ok); assert.equal(v.water, 80); assert.ok(g.fillSkin().ok); assert.equal(s.sips, 5); assert.equal(g.fillSkin().ok, false); give(g, 'meat_raw', 1); bilingual(g.eat('meat_raw').reason, 'raw'); bilingual(g.eat('blade').reason, 'blade'); v.hunger = 99; assert.equal(g.eat('roasted_grain').ok, false); assert.ok(g.drink('trough').ok);
});

test('fires burn down to an ember that can be rekindled; without one it takes fibre and a branch', () => {
  const g = createGame({ season: 'spring', seed: 5 }), s = g.state; assert.equal(s.hearth.lit, false); const k = g.kindle('hearth'); assert.ok(k.ok && k.easy); assert.ok(s.hearth.lit); assert.equal(g.kindle('hearth').ok, false); give(g, 'wood', 4); for (let i = 0; i < 4; i++) assert.ok(g.addFuel('hearth').ok); assert.equal(g.addFuel('hearth').ok, false);
  s.home = { fuel: 0, lit: false, ember: 0 }; s.hearth.lit = false; bilingual(g.kindle('home').reason, 'no wood'); give(g, 'wood', 1); bilingual(g.kindle('home').reason, 'no kindling'); give(g, 'fiber', 1); give(g, 'stick', 1); const hard = g.kindle('home'); assert.ok(hard.ok && !hard.easy); assert.ok(!s.inv.fiber && !s.inv.stick && !s.inv.wood);
  const h = createGame({ season: 'spring', seed: 5 }); until(h, 21); let lit = 0; h.sleep(8); assert.equal(h.state.hearth.lit, false, 'only ember at dawn'); assert.ok(h.state.hearth.ember > 0.05); for (let i = 0; i < 45 * 4; i++) { h.tick(1, idle); lit += h.state.hearth.lit; } assert.ok(lit > 30, 'the neighbour rekindles it by 08:00'); assert.equal(h.addFuel('nowhere').ok, false);
});

test('tasks: valid for every day and season, detected from actions, pay bond', () => {
  const all = new Set(); for (const season of SEASON_IDS) for (let day = 1; day <= 12; day++) { const ids = chooseTasks({ season, day, seed: 3, pillarStage: day > 8 ? 4 : 1 }); assert.equal(new Set(ids).size, ids.length); const per = {}; for (const id of ids) { assert.ok(TASKS[id], id); all.add(id); per[TASKS[id].phase] = (per[TASKS[id].phase] || 0) + 1; } for (const p of ['dawn', 'morning', 'noon', 'afternoon', 'evening', 'night']) assert.ok(per[p] >= 1 && per[p] <= 2, `${season} ${day} ${p}: ${per[p]}`); }
  assert.deepEqual([...all, 'guests', 'stock_wood', 'dry_food', 'sow_trial', 'tend_trial'].sort(), [...TASK_IDS].sort()); for (let day = 1; day <= 12; day++) { const ids = chooseTasks({ season: 'spring', day, seed: 3, road: { guests: true } }); assert.ok(ids.includes('guests')); assert.ok(ids.filter((id) => TASKS[id].phase === 'afternoon').length <= 2); } // only while a guest is in the village
  const g = createGame({ season: 'spring', seed: 3 }), s = g.state, done = []; g.on('task', (e) => done.push(e.id)); const T = (id) => s.tasks.find((t) => t.id === id) || (s.tasks.push({ id, phase: TASKS[id].phase, done: false, n: 0, goal: TASKS[id].goal, day: 1 }), s.tasks.at(-1)); const OLD = TASK_IDS.filter((id) => !['learn_knap', 'set_snare', 'check_snare', 'start_house', 'build_house', 'drive_hunt', 'journey_first', 'journey_all', 'shell_necklace', 'obsidian_blade', 'guests', 'stock_wood', 'dry_food', 'sow_trial', 'tend_trial'].includes(id)); for (const id of OLD) T(id); // the v0.3 ones: craftwork.test.mjs, v0.4: network.test.mjs, v0.5: year.test.mjs
  const b = s.vitals.bond; g.kindle('hearth'); assert.ok(T('kindle_ember').done); assert.ok(s.vitals.bond > b); g.fillSkin(); g.share('water', 5); assert.ok(T('carry_water').done); give(g, 'einkorn', 3); g.craft('flour'); assert.ok(T('grind_flour').done); g.gather('einkorn'); assert.equal(T('gather_cereal').n > 0, s.hour >= 6);
  until(g, 8); for (let i = 0; i < 4; i++) { g.gather('einkorn'); g.gather('herbs'); g.gather('wood'); } assert.ok(T('gather_cereal').done && T('gather_wild').done && T('gather_wood').done); g.butcher('gazelle'); assert.ok(T('hunt').done); assert.ok(!T('butcher').done); assert.ok(!T('rest_shade').done);
  for (const id of ['meat_raw', 'wood', 'hide_raw', 'bone']) g.store(id, 9); until(g, 11.5); hours(g, 0.7, { moving: 'idle', shade: 1, heat: 0.5 }); assert.ok(T('rest_shade').done && T('warm_fire').done); give(g, 'fiber', 4); g.craft('rope'); assert.ok(T('make_tool').done); g.talk('v1'); g.talk('v1'); assert.equal(T('meet_people').done, false); g.talk('v2'); assert.ok(T('meet_people').done); assert.ok(g.teach('v11', 'plants', 0.9).ok && T('teach_child').done); s.community.rel.v10 = 20; assert.ok(g.assignJob('v10', 'wood').ok && T('ask_help').done); until(g, 15.2); const rq = g.requests()[0]; s.storage[rq.item] = rq.n; g.take(rq.item, rq.n); assert.ok(g.fulfil(rq.id).ok && T('help_neighbour').done); s.community.stock.v5 = { flint: 1 }; give(g, 'basalt', 2); assert.ok(g.barter('v5', { basalt: 2 }, { flint: 1 }).ok && T('swap_goods').done); assert.ok(g.pillarWork(0.8).ok); assert.ok(T('quarry_work').done); g.take('meat_raw', 1); assert.ok(g.craft('dried_meat').ok); assert.ok(T('butcher').done);
  until(g, 19.2); give(g, 'dried_meat', 2); g.share('dried_meat', 2); assert.ok(T('share_food').done); s.hearth.lit = true; s.hearth.fuel = 0.5; assert.ok(g.ritualFinish('story', 0.8, { story: 'x', card: 'y' }).ok); assert.ok(T('hear_story').done); give(g, 'roast_meat', 4); comfort(g); assert.ok(g.ritualFinish('feast', 0.8).ok); assert.ok(T('ceremony').done); until(g, 22); const night = s.tasks; g.sleep(8); assert.ok(night.find((t) => t.id === 'sleep_home').done); assert.equal(done.length, OLD.length); assert.ok(s.tasks.every((t) => !t.done && t.day === 2));
});

test('bond: talking counts once a day, sharing has a daily limit, it fades a little overnight', () => {
  const g = createGame({ seed: 4 }), s = g.state; assert.ok(g.talk('v1').bond > 0); assert.equal(g.talk('v1').bond, 0); assert.ok(g.talk('v2').bond > 0); give(g, 'roast_meat', 10); const a = g.share('roast_meat', 2); assert.ok(a.ok && a.bond > 1); g.share('roast_meat', 7); assert.equal(g.share('roast_meat', 1).bond, 0); assert.equal(g.share('blade', 1).ok, false);
  const b = s.vitals.bond; until(g, 20); until(g, 6); assert.equal(s.day, 2); assert.ok(s.vitals.bond < b && s.vitals.bond > b - 5); assert.ok(g.talk('v1').bond > 0); s.vitals.bond = 50; const food = s.storage.roasted_grain; until(g, 5.6); until(g, 12); assert.ok(s.storage.roasted_grain >= food); s.storage.necklace = 1; g.take('necklace', 1); const c = s.vitals.bond; g.wearToggle('necklace'); assert.equal(Math.round(s.vitals.bond - c), 6); g.wearToggle('necklace'); g.wearToggle('necklace'); assert.equal(Math.round(s.vitals.bond - c), 6);
});

test('the pillar: about ten good sessions, three a day, then haul and raise', () => {
  const g = createGame({ season: 'spring', seed: 7 }), s = g.state; let sessions = 0, won = 0; g.on('won', () => won++); s.storage.hammerstone = 3; s.storage.blade = 4; g.take('hammerstone', 2); g.take('blade', 3); s.vitals.bond = 30;
  until(g, 10); assert.equal(g.pillarNeeds().ok, true); assert.equal(g.pillarNeeds().haul, false); let guard = 0;
  while (!g.pillarNeeds().haul && guard++ < 12) {
    until(g, 15); let today = 0; for (;;) { comfort(g); if (s.pillar.stage === 3 && !s.pillar.motif) { const r = g.pillarWork(0.8); assert.equal(r.ok, false); bilingual(r.reason, 'motif'); assert.equal(g.setMotif('cat').ok, false); assert.ok(g.setMotif('fox').ok); } if (g.pillarNeeds().haul) break; const r = g.pillarWork(0.8); if (!r.ok) { bilingual(r.reason, 'session'); break; } assert.ok(r.stage >= 1 && r.progress >= 0 && r.progress <= 1); today++; sessions++; } assert.ok(today <= PILLAR.perDay); s.vitals.bond = 30;
  }
  assert.ok(sessions >= 9 && sessions <= 11, `sessions ${sessions}`); assert.ok(guard <= 4); assert.equal(s.pillar.stage, 3); assert.equal(s.pillar.progress, 1); assert.equal(g.setMotif('crane').ok, false); until(g, 9); s.vitals.bond = 40; let n = g.pillarNeeds(); assert.ok(!n.ok && n.haul && n.needs.some((x) => x.id === 'bond' && !x.ok)); bilingual(n.reason, 'haul'); for (const x of n.needs) if (!x.ok) bilingual(x.reason, x.id); assert.equal(g.pillarWork(1).ok, false);
  s.vitals.bond = 50; s.storage.rope = 1; s.storage.wood = 4; assert.equal(g.pillarNeeds().ok, false); give(g, 'rope', 1); s.storage.rope = 1; assert.ok(g.pillarNeeds().ok); const w = g.pillarWork(0.7); assert.ok(w.ok && w.hauled && w.stage === 4); assert.ok(!s.storage.rope && !s.inv.rope && !s.storage.wood); assert.equal(g.pillarWork(1).ok, false);
  s.storage = {}; s.vitals.bond = 58; assert.equal(g.ritualStatus('raising').ok, false); s.vitals.bond = 66; until(g, 16); s.vitals.bond = 66; g.drop('roasted_grain', 9); let st = g.ritualStatus('raising'); assert.equal(st.ok, false); assert.ok(st.needs.some((x) => x.id === 'food' && x.need === 6)); s.storage.roast_meat = 6; assert.ok(g.ritualStatus('raising').ok); const r = g.ritualFinish('raising', 0.9); assert.ok(r.ok && r.rewards.bond > 0 && r.rewards.card); assert.equal(s.pillar.stage, 5); assert.equal(s.won, true); assert.equal(won, 1); assert.ok(!s.storage.roast_meat); assert.equal(g.ritualStatus('raising').ok, false); assert.equal(g.pillarNeeds().ok, false); hours(g, 1); assert.equal(s.over, null); assert.equal(MOTIFS.length, 8);
});

test('rites: time window, needs, once a day, rewards grow with the score', () => {
  const at = (hour, setup) => { const g = createGame({ season: 'spring', seed: 12 }); until(g, hour); s0(g); setup?.(g); return g; }, s0 = (g) => { g.state.hearth.lit = true; g.state.hearth.fuel = 0.8; g.state.storage = {}; g.state.vitals.health = 60; g.state.vitals.bond = 30; };
  const RITES = { story: [20, () => {}, 12], ancestors: [18, (g) => { give(g, 'ochre', 2); give(g, 'dried_meat', 2); }, 12], pour: [5.8, (g) => g.fillSkin(), 12], feast: [19, (g) => { g.state.storage.flatbread = 8; }, 12] };
  for (const id in RITES) { const [h, setup, wrong] = RITES[id];
    let g = at(wrong, setup), st = g.ritualStatus(id); assert.equal(st.ok, false, id); bilingual(st.reason, id); assert.equal(g.ritualFinish(id, 1).ok, false);
    const lo = at(h, setup), hi = at(h, setup); st = hi.ritualStatus(id); assert.ok(st.ok, `${id}: ${st.reason?.en}`); assert.ok(Array.isArray(st.needs)); const a = lo.ritualFinish(id, 0.1), b = hi.ritualFinish(id, 1, { card: 'test_card' }); assert.ok(a.ok && b.ok); assert.ok(b.rewards.bond > a.rewards.bond, `${id} bond`); assert.ok(b.rewards.health >= a.rewards.health); assert.equal(b.rewards.card, 'test_card'); assert.ok(hi.state.known.includes('test_card'));
    st = hi.ritualStatus(id); assert.equal(st.ok, false); assert.match(st.reason.en, /today/); assert.equal(hi.state.rituals[id].count, 1); assert.equal(hi.state.rituals[id].best, 1); until(hi, h); setup(hi); hi.state.hearth.lit = true; assert.ok(hi.ritualStatus(id).ok, `${id} next day: ${hi.ritualStatus(id).reason?.en}`);
  }
  const anc = at(18, RITES.ancestors[1]); anc.ritualFinish('ancestors', 1); assert.ok(anc.state.buffs.calm > 20); assert.equal(anc.state.inv.ochre, 1); const p = at(5.8, RITES.pour[1]); p.ritualFinish('pour', 1); assert.equal(p.state.vision, true); assert.equal(p.state.sips, 3); until(p, 16); assert.equal(p.state.vision, false); const f = at(19, RITES.feast[1]); give(f, 'brew', 1); f.state.vitals.hunger = 40; const r = f.ritualFinish('feast', 0.8); assert.equal(r.rewards.brew, 1); assert.ok(r.rewards.hunger > 20); assert.equal(f.state.storage.flatbread, 4); const cold = at(20); cold.state.hearth.lit = false; assert.match(cold.ritualStatus('story').reason.en, /hearth/); assert.equal(cold.ritualStatus('dance').ok, false);
});

test('sleep: wakes from cold, home fire helps, dreams come, collapse is survivable once', () => {
  const night = (fire) => { const g = createGame({ season: 'winter', seed: 21 }); until(g, 21.5); g.state.home = { fuel: fire ? 1 : 0, lit: fire, ember: fire ? 1 : 0 }; if (!fire) { g.state.wear.cloak = false; } const r = g.sleep(8); return { r, w: g.state.vitals.warmth, g }; };
  const c = night(false), w = night(true); assert.equal(c.r.woke, 'cold'); assert.ok(c.r.hours < 7); assert.equal(w.r.woke, null); assert.ok(w.r.hours > 7.9 && w.w > 40);
  let dreams = 0; const d = createGame({ season: 'spring', seed: 2 }); for (let i = 0; i < 12; i++) { until(d, 22); d.state.home.lit = true; d.state.home.fuel = 1; const r = d.sleep(7.5); if (r.dream) { dreams++; bilingual(r.dream, 'dream'); } } assert.ok(dreams >= 2 && dreams < 12, `dreams ${dreams}`);
  const g = createGame({ season: 'spring', seed: 2 }); let fell = 0; g.on('collapse', () => fell++); g.state.vitals.energy = 0.01; g.tick(1, walk); g.tick(1, walk); assert.equal(fell, 1); assert.ok(g.state.vitals.energy > 15 && g.state.vitals.health > 50 && !g.state.over); assert.ok(g.state.hour > 7);
});

test('dying takes minutes, never a moment, and names the cause gently', () => {
  const doom = (season, set, act = idle, wear) => { const g = createGame({ season, seed: 3 }); let o = null, t = 0; g.on('over', (e) => (o = e)); if (wear) Object.assign(g.state.wear, wear); while (!o && t < 6000) { set(g.state.vitals); g.tick(1, act); t++; } return { o, t }; };
  const keep = (v, k) => { for (const x of ['hunger', 'water', 'energy']) v[x] = 80; v.warmth = 50; Object.assign(v, k); }; const h = doom('spring', (v) => keep(v, { hunger: 0 })), w = doom('spring', (v) => keep(v, { water: 0 })), c = doom('winter', (v) => keep(v, { warmth: 4 }), idle, { cloak: false }), s = doom('summer', (v) => keep(v, { warmth: 99 }));
  assert.equal(h.o.cause, 'hunger'); assert.equal(w.o.cause, 'thirst'); assert.equal(c.o.cause, 'cold'); assert.equal(s.o.cause, 'heat'); for (const x of [h, w, c, s]) { assert.ok(x.t > 180, `${x.o.cause} in ${x.t}s`); bilingual(x.o, 'over'); } assert.ok(h.t > w.t);
  const g = createGame({}); let o = null, n = 0; g.on('over', (e) => { o = e; n++; }); g.hurt(40, 'wolf'); assert.equal(o, null); assert.equal(Math.round(g.state.vitals.health), 60); g.hurt(80, 'animal'); assert.equal(o.cause, 'animal'); assert.equal(g.state.over.cause, 'animal'); g.hurt(10); g.tick(1, idle); assert.equal(n, 1);
  for (const f of ['drink', 'fillSkin', 'sleep', 'rest', 'shoot', 'pillarWork']) assert.equal(g[f]().ok, false, f); for (const [f, ...a] of [['eat', 'roasted_grain'], ['gather', 'herbs'], ['mine', 'flint'], ['butcher', 'fox'], ['craft', 'rope'], ['kindle', 'hearth'], ['addFuel', 'hearth'], ['share', 'roasted_grain'], ['take', 'wood'], ['store', 'blade'], ['ritualStatus', 'story'], ['ritualFinish', 'story']]) assert.equal(g[f](...a).ok, false, f);
});

test('warnings come once per threshold, not every frame', () => {
  const g = createGame({ season: 'spring', seed: 3 }), got = []; g.on('warn', (e) => got.push(`${e.kind}:${e.level}`)); let toasts = 0; g.on('toast', (t) => { bilingual(t, 'toast'); toasts++; }); g.state.vitals.water = 30; hours(g, 5, { moving: 'idle', shelter: 1 }); assert.equal(got.filter((x) => x === 'water:low').length, 1); assert.ok(got.filter((x) => x === 'water:critical').length <= 1); assert.ok(toasts < 10); g.drink(); hours(g, 0.1); g.state.vitals.water = 20; hours(g, 0.1); assert.equal(got.filter((x) => x === 'water:low').length, 2);
});
