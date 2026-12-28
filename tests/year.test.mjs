// v0.5: the seasons follow one another, winter wants preparing, the trial plot, the life that goes on, older saves.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createGame, TASKS } from '../src/game/index.js'; import { chooseTasks } from '../src/game/tasks.js'; import { mulberry32 } from '../src/core/rng.js';
import { YEAR, SEASON_DAYS, seasonAfter, KEEP, WEEKS, TRIAL, READY, readyTier, HEIR, CHILD_NAMES, childName, renamePeople } from '../src/data/year.js';
import { SEASON_IDS, SEASONS } from '../src/data/seasons.js'; import { ITEMS } from '../src/data/items.js'; import { SKILLS } from '../src/data/craftwork.js'; import { SITE_IDS } from '../src/data/network.js';
import { runYear } from '../tools/sim_balance.mjs';

const comfort = (g) => Object.assign(g.state.vitals, { health: 100, hunger: 80, water: 80, energy: 90, warmth: 50, breath: 100 });
/** live on, well looked after, until `day` at `hour` */
const until = (g, day, hour = 6) => { let n = 0; while ((g.state.day - 1) * 24 + g.state.hour < (day - 1) * 24 + hour - 0.05 && n++ < 9000) { comfort(g); g.rest(Math.min(2, Math.max(0.1, (day - 1) * 24 + hour - (g.state.day - 1) * 24 - g.state.hour))); } comfort(g); };
const toEnd = (g) => until(g, g.state.year.from + SEASON_DAYS, 6);
const turn = (g) => { toEnd(g); const r = g.turnSeason(); assert.ok(r.ok, r.reason?.en); return r; };
const bilingual = (r) => assert.ok(r && r.tr.length > 3 && r.en.length > 3);
const finite = (o, path = '') => { for (const k in o) { const v = o[k]; if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path}.${k} = ${v}`); else if (v && typeof v === 'object') finite(v, `${path}.${k}`); } };
const whole = (s) => { for (const src of ['inv', 'storage']) for (const id in s[src]) assert.ok(s[src][id] > 0 && Number.isInteger(s[src][id]), `${src} ${id} ${s[src][id]}`); };

test('the wheel: spring, summer, autumn, winter, and round again, from every beginning', () => {
  assert.deepEqual([...YEAR].sort(), [...SEASON_IDS].sort()); assert.equal(seasonAfter('winter'), 'spring');
  for (const start of SEASON_IDS) {
    const g = createGame({ season: start, seed: 4 }), seen = [start]; let v = g.seasonStatus(); assert.deepEqual([v.day, v.length, v.left, v.due, v.year, v.gen], [1, SEASON_DAYS, SEASON_DAYS - 1, false, 1, 1]); assert.equal(v.next, seasonAfter(start)); const early = g.turnSeason(); assert.equal(early.ok, false); bilingual(early.reason);
    for (let i = 0; i < 4; i++) { const r = turn(g); seen.push(r.to); assert.equal(g.state.season, r.to); assert.equal(g.env().season, r.to); assert.equal(g.env().abundance.plants, SEASONS[r.to].plants); assert.equal(g.seasonStatus().day, 1); assert.equal(r.full, i === 3); assert.equal(r.days, SEASON_DAYS); }
    assert.deepEqual(seen.slice(0, 4).sort(), [...YEAR].sort()); assert.equal(seen[4], start); assert.equal(g.seasonStatus().year, 2); assert.equal(g.state.day, 1 + 4 * SEASON_DAYS); finite(g.serialize()); whole(g.state);
  }
});

test('nothing turns by itself, and only at home', () => {
  const g = createGame({ season: 'spring', seed: 5 }); until(g, 30, 9); assert.equal(g.state.season, 'spring'); assert.ok(g.seasonStatus().due);
  const a = createGame({ season: 'spring', seed: 5 }); until(a, SEASON_DAYS, 7); assert.ok(a.journeyStart('sayburc', {}).ok); assert.equal(a.seasonStatus().ok, false); for (let i = 0; i < 40; i++) { const q = a.journeyStep(); if (q.arrived) break; if (q.event) a.journeyChoose(q.event.choices.find((c) => c.ok).id, 0.8); } a.journeyArrive(); until(a, SEASON_DAYS + 2, 8);
  const v = a.seasonStatus(); assert.ok(v.due && !v.ok); bilingual(v.reason); assert.equal(a.turnSeason().ok, false); assert.equal(a.state.season, 'spring');
});

test('a late turn starts the next morning, never earlier the same day', () => { const g = createGame({ season: 'summer', seed: 2 }); until(g, SEASON_DAYS + 1, 15); const d = g.state.day; assert.ok(g.turnSeason().ok); assert.equal(g.state.day, d + 1); assert.equal(g.state.hour, 5.5); assert.equal(g.state.phase, 'dawn'); assert.ok(g.state.weather.storm < 0.05); });

test('house, skills, ties, stone and memory go along; what was under way ends', () => {
  const g = createGame({ season: 'summer', seed: 7 }), s = g.state; until(g, 3, 9); s.skills.knap = 40; s.house = { plot: 'east', shape: 'round', yaw: 0, stage: 4, work: 0, stored: {}, furniture: ['hearth'], comfort: 25, since: 2 }; s.community.rel.v1 = 70; s.network.ties.sayburc = 50; s.pillar = { stage: 2, progress: 0.4, motif: null }; g.learn('flint');
  s.inv.snare = 1; assert.ok(g.snareSet(90, 40, 0.8).ok); s.community.rel.v3 = 50; assert.ok(g.assignJob('v3', 'wood').ok); const r = turn(g);
  assert.equal(s.season, 'autumn'); assert.equal(s.skills.knap, 40); assert.equal(s.house.stage, 4); assert.ok(s.community.rel.v1 >= 60); assert.ok(s.network.ties.sayburc >= 50); assert.equal(s.pillar.stage, 2); assert.ok(s.known.includes('flint'));
  assert.deepEqual([s.snares.length, s.community.helpers.length, s.network.visitors.length], [0, 0, 0]); assert.ok(s.tasks.length >= 8 && s.tasks.every((t) => !t.done)); assert.equal(r.carry.skills.knap, 40); assert.equal(r.carry.pillar, 2); assert.ok(r.carry.ties.some((t) => t.id === 'sayburc')); assert.equal(s.year.log.length, 1);
});

test('the summary counts this season only', () => { const g = createGame({ season: 'spring', seed: 3 }); g.gather('herbs'); g.gather('wood'); const r = turn(g); assert.ok(r.deeds.gathered >= 2); const q = turn(g); assert.equal(q.deeds.gathered, undefined); });

test('fresh food rots, dried food keeps; heat is worse than frost, a dry store halves it', () => {
  const loss = (season, id, store) => { let n = 0; for (let seed = 1; seed <= 12; seed++) { const g = createGame({ season, seed }), s = g.state; until(g, 2, 6); s.storage = { [id]: 40 }; if (store) s.house = { plot: 'east', shape: 'round', yaw: 0, stage: 4, work: 0, stored: {}, furniture: ['store'], comfort: 8, since: 1 }; until(g, 3, 6); n += 40 - (s.storage[id] || 0); } return n / 480; };
  for (const id of ['dried_meat', 'dried_fruit', 'almond', 'einkorn']) assert.equal(loss('summer', id), 0, id); const su = loss('summer', 'meat_raw'), sp = loss('spring', 'meat_raw'), wi = loss('winter', 'meat_raw'), st = loss('summer', 'meat_raw', true); assert.ok(su > sp && sp > wi, `${su} ${sp} ${wi}`); assert.ok(st < su * 0.65, `${st} ${su}`);
  const g = createGame({ season: 'summer', seed: 1 }), T = []; g.on('toast', (t) => T.push(t.tr)); until(g, 2, 12); g.state.storage.meat_raw = 30; until(g, 3, 9); assert.ok(T.some((t) => /bozulmuş/.test(t)));
  for (const id in KEEP) { assert.ok(ITEMS[id], id); assert.ok(KEEP[id].keep >= 0 && KEEP[id].keep <= 1 && KEEP[id].night >= 0 && KEEP[id].night < 1); } for (const id in ITEMS) if (ITEMS[id].cat === 'food') assert.ok(KEEP[id], `${id} has no keeping rule`);
});

test('drying berries: a recipe whose fruit lasts', () => { const g = createGame({ season: 'autumn', seed: 3 }); g.state.storage.hawthorn = 8; g.take('hawthorn', 8); assert.ok(g.craft('dried_fruit').ok && g.craft('dried_fruit').ok); assert.equal(g.state.inv.dried_fruit, 4); g.state.vitals.hunger = 40; assert.ok(g.eat('dried_fruit').ok); });

const autumnEnd = (fit) => { const g = createGame({ season: 'autumn', seed: 11 }); toEnd(g); const s = g.state; s.storage = {}; for (const id of Object.keys(s.inv)) g.drop(id, 99); fit?.(s, g); return g; };
test('preparing for winter decides how it begins, and never kills', () => {
  const bare = autumnEnd(), full = autumnEnd((s) => { s.storage = { dried_meat: 10, dried_fruit: 10, einkorn: 14, wood: 24, cloak: 1, sandals: 1 }; }); const p = bare.prep(), q = full.prep(); assert.ok(p.k < 0.2 && p.tier === 0, `${p.k}`); assert.ok(q.k > 0.8, `${q.k}`); assert.ok(q.food.k === 1 && q.wood.k === 1 && q.wear.k === 1); assert.ok(q.name.tr && q.name.en);
  const a = bare.turnSeason(), b = full.turnSeason(); assert.equal(a.to, 'winter'); assert.equal(b.weeks.short.food, 0); assert.equal(b.weeks.short.wood, 0); assert.ok(a.weeks.short.food > 4 && a.weeks.short.wood === WEEKS.winter.wood); assert.ok(b.weeks.vitals.health > a.weeks.vitals.health + 20, `${b.weeks.vitals.health} ${a.weeks.vitals.health}`); assert.ok(a.weeks.vitals.health >= 35 && a.weeks.vitals.hunger >= 28 && a.weeks.vitals.warmth >= 30); assert.equal(bare.state.over, null);
  assert.equal(b.weeks.burned, WEEKS.winter.wood); assert.ok(full.state.storage.wood === 16); assert.ok(full.state.storage.dried_meat >= 4); assert.equal(READY[readyTier(0.95)].id, 'full'); whole(full.state);
});
test('a cloak at hand is worn when winter comes and put away in summer', () => { const g = autumnEnd((s) => { s.inv.cloak = 1; s.inv.sandals = 1; s.storage = { dried_meat: 20, wood: 40 }; }); assert.equal(g.state.wear.cloak, false); assert.ok(g.turnSeason().ok); assert.ok(g.state.wear.cloak && g.state.wear.sandals); turn(g); assert.ok(g.state.wear.cloak); turn(g); assert.equal(g.state.season, 'summer'); assert.equal(g.state.wear.cloak, false); assert.ok(g.state.wear.sandals); });
test('clothing and the neighbours count', () => {
  const food = { dried_meat: 20, wood: 30 }, cold = autumnEnd((s) => { s.storage = { ...food }; }).turnSeason(), warm = autumnEnd((s) => { s.storage = { ...food, cloak: 1, sandals: 1 }; }).turnSeason(); assert.ok(warm.weeks.vitals.health > cold.weeks.vitals.health + 4); assert.ok(warm.weeks.short.warm < cold.weeks.short.warm);
  const alone = autumnEnd((s) => { s.vitals.bond = 10; }).turnSeason(), loved = autumnEnd((s) => { s.vitals.bond = 80; }).turnSeason(); assert.equal(alone.weeks.helped, 0); assert.ok(loved.weeks.helped >= 2.5); assert.ok(loved.weeks.vitals.hunger > alone.weeks.vitals.hunger);
});
test('what spoils soonest is eaten first', () => { const g = autumnEnd((s) => { s.storage = { roast_meat: 3, dried_meat: 6, wood: 20 }; }), r = g.turnSeason(); assert.equal(r.weeks.eaten.roast_meat, 3); assert.ok((r.weeks.eaten.dried_meat || 0) <= 4); assert.equal(g.state.storage.roast_meat, undefined); });

test('the first season is untouched, later ones carry the difficulty of the beginning', () => {
  const drain = (start, turns) => { const g = createGame({ season: start, seed: 2 }), s = g.state; s.year.turns = turns; Object.assign(s.vitals, { hunger: 90, water: 90, energy: 95 }); for (let i = 0; i < 45 * 5; i++) g.tick(1, { moving: 'walk' }); return 90 - s.vitals.hunger; };
  assert.ok(drain('spring', 1) < drain('spring', 0)); assert.ok(drain('winter', 1) > drain('winter', 0)); assert.equal(drain('autumn', 1), drain('autumn', 0));
});

test('the trial plot: seed picked in summer, sown in autumn, reaped a year later, hardly better than the hillside', () => {
  const g = createGame({ season: 'autumn', seed: 6 }), s = g.state, seen = []; g.on('trial', (e) => seen.push(e.action)); until(g, 2, 9); assert.equal(g.trial().action, 'open'); assert.ok(g.trialWork(0.8).ok); assert.equal(s.trial.stage, 'empty'); const no = g.trialWork(0.8); assert.equal(no.ok, false); bilingual(no.reason);
  s.storage.einkorn = 12; g.take('einkorn', 12); assert.ok(g.craft('seed', 0.9).ok && g.craft('seed', 0.9).ok); assert.equal(s.inv.seed, 8); assert.ok(g.trialWork(0.8).ok); assert.equal(s.trial.stage, 'sown'); assert.equal(s.inv.seed, undefined); assert.equal(g.trialWork(1).ok, false, 'once a day');
  const care = () => { for (let i = 0; i < 4; i++) { until(g, s.day + 1, 10); const r = g.trialWork(0.9); assert.ok(r.ok || s.weather.storm > 0.55, r.reason?.en); } }; care(); let r = turn(g); assert.equal(r.trial.stage, 'sprout'); care(); r = turn(g); assert.equal(r.trial.stage, 'green'); care(); r = turn(g); assert.equal(r.trial.stage, 'ripe'); assert.equal(s.season, 'summer'); until(g, s.day, 8);
  const h = g.trialWork(0.9); assert.ok(h.ok && h.action === 'harvest'); assert.ok(h.got.einkorn >= 12 && h.got.einkorn <= 24, `${h.got.einkorn}`); assert.equal(s.trial.crops, 1); assert.ok(s.trial.kept < 3); assert.ok(seen.includes('harvest'));
});
test('ripe wild ears fall apart; winter ground and dry ground take no seed; spring seed is thin', () => {
  const ripe = (sown) => { const g = createGame({ season: 'summer', seed: 8 }), s = g.state; s.trial = { stage: 'ripe', sown, seeds: 7, care: 0, tended: 0, kept: 2, crops: 0 }; until(g, 1, 8); return g; };
  const a = ripe('autumn'); until(a, 4, 9); assert.ok(a.state.trial.seeds < 5); const r = turn(a); assert.ok(r.trial.lost); assert.equal(a.state.trial.stage, 'empty'); assert.ok(ripe('autumn').trialWork(0.6).got.einkorn > ripe('spring').trialWork(0.6).got.einkorn * 1.5);
  for (const season of ['summer', 'winter']) { const g = createGame({ season, seed: 1 }); until(g, 2, 11); g.trialWork(1); g.state.storage.seed = 8; const v = g.trial(); assert.equal(v.action, 'sow'); assert.equal(v.ok, false); bilingual(v.reason); }
});
test('generations of careful picking move the ears a little, never to a crop', () => { const g = createGame({ season: 'autumn', seed: 1 }), s = g.state; until(g, 2, 9); g.trialWork(1); for (let i = 0; i < 40; i++) { s.storage.einkorn = 6; g.take('einkorn', 6); comfort(g); g.craft('seed', 1); s.trial.crops = i + 1; s.trial.stage = 'empty'; s.trial.tended = 0; s.hour = 10; comfort(g); assert.ok(g.trialWork(1).ok); s.inv.seed && g.drop('seed', 99); } assert.ok(s.trial.kept > 5 && s.trial.kept <= TRIAL.keptMax); });

const year = (start = 'spring', fit) => { const g = createGame({ season: start, seed: 9 }); fit?.(g.state, g); for (let i = 0; i < 4; i++) { const r = turn(g); if (i === 3) return { g, r }; } };
test('after a full year the life can go on with a child who was taught', () => {
  const { g, r } = year('spring', (s) => { s.skills = { knap: 80, carve: 60, hide: 40, weave: 50, build: 30, hunt: 70 }; Object.assign(s.community.lessons.v11, { tracks: 3, plants: 0, stone: 0 }); Object.assign(s.community.lessons.v12, { tracks: 0, plants: 2, stone: 3 }); }), s = g.state;
  assert.ok(r.full && g.seasonStatus().handover); assert.equal(r.heirs.length, 2); const [a, b] = r.heirs; assert.ok(a.skills.hunt > b.skills.hunt && b.skills.knap > a.skills.knap); for (const h of r.heirs) for (const k in SKILLS) assert.ok(h.skills[k] <= s.skills[k]);
  s.house = { plot: 'east', shape: 'round', yaw: 0, stage: 4, work: 0, stored: {}, furniture: [], comfort: 0, since: 3 }; s.vitals.bond = 80; s.community.rel.v1 = 90; s.community.rel.v12 = 90; s.network.ties.sayburc = 60; s.pillar.stage = 5; s.storage.dried_meat = 8; assert.equal(g.passOn('v3').ok, false); const p = g.passOn('v12'); assert.ok(p.ok); assert.equal(p.heir.name.tr, 'Beno'); assert.equal(p.other.id, 'v11'); assert.equal(p.other.site, 'sayburc');
  assert.deepEqual([s.year.gen, s.year.who, s.year.turns, s.year.start], [2, 'v12', 0, 'spring']); assert.equal(s.skills.knap, r1(80 * HEIR.share[3])); assert.equal(s.house.stage, 4); assert.equal(s.pillar.stage, 0); assert.equal(s.raised.length, 1); assert.equal(p.stone, 'new'); assert.ok(s.community.rel.v1 >= 60 && s.community.rel.v1 < 90); assert.equal(s.community.rel.v12, 14); assert.equal(s.community.met.v12, undefined); for (const c of ['v11', 'v12']) for (const l in s.community.lessons[c]) assert.equal(s.community.lessons[c][l], 0); assert.ok(s.vitals.bond >= 55 && s.vitals.bond <= 65); assert.equal(s.year.line.length, 1); assert.equal(s.year.line[0].pillar, true); assert.ok(s.storage.dried_meat === 3); assert.equal(g.passOn('v11').ok, false, 'once'); finite(g.serialize()); whole(s);
  for (let i = 0; i < 4; i++) turn(g); assert.ok(g.seasonStatus().handover); assert.equal(g.heirs()[0].name.tr, 'Zelu');
});
const r1 = (x) => Math.round(x * 10) / 10;
test('the offer stands on the first day only, and a life may simply go on', () => { const { g } = year(); assert.ok(g.seasonStatus().handover); until(g, g.state.day + 1, 8); assert.equal(g.seasonStatus().handover, false); const r = g.passOn('v11'); assert.equal(r.ok, false); bilingual(r.reason); assert.equal(g.state.year.gen, 1); });

test('names of the children: endings stay, whole words only', () => { for (const [a, b] of CHILD_NAMES) { assert.ok(a.endsWith('u') && b.endsWith('o')); } assert.equal(new Set(CHILD_NAMES.flat()).size, CHILD_NAMES.length * 2); assert.equal(childName('v11', 5), 'Lilu'); assert.equal(renamePeople('Lilu\'nun ipi Beno\'da, Benota değil.', 2), 'Zelu\'nun ipi Dabo\'da, Benota değil.'); assert.equal(renamePeople('Lilu', 1), 'Lilu'); });

test('saves: a year goes round exactly; games of v0.1 to v0.4 have their whole season ahead', () => {
  const g = createGame({ season: 'autumn', seed: 21 }); turn(g); until(g, g.state.day + 2, 11); const json = JSON.stringify(g.serialize()), b = createGame({ save: JSON.parse(json) }); assert.equal(JSON.stringify(b.serialize()), json); assert.equal(b.state.season, 'winter'); turn(g); turn(b); assert.equal(JSON.stringify(b.serialize()), JSON.stringify(g.serialize()));
  for (const v of [1, 2, 3, 4]) { const a = createGame({ season: 'summer', seed: 3 }); a.gather('herbs'); until(a, 14, 10); const old = JSON.parse(JSON.stringify(a.serialize())); old.v = v; delete old.state.year; delete old.state.trial; delete old.priv.year; delete old.priv.rng.year; if (v < 4) for (const k of ['network', 'site']) delete old.state[k]; const n = createGame({ save: old }), q = n.seasonStatus(); assert.equal(n.state.day, 14); assert.deepEqual([q.day, q.due, q.start], [1, false, 'summer'], `v${v}`); assert.equal(Object.keys(n.deeds()).length, 0); assert.equal(n.serialize().v, 5); assert.equal(turn(n).to, 'autumn'); finite(n.serialize()); }
});

test('tasks of the season take the place of an errand, never more than two at a time', () => {
  for (const season of SEASON_IDS) for (let day = 1; day <= 24; day++) for (const y of [{ wood: true }, { dry: true }, { sow: true }, { tend: true }, { tend: true, dry: true }]) { const ids = chooseTasks({ season, day, seed: 3, year: y }), per = {}; for (const id of ids) per[TASKS[id].phase] = (per[TASKS[id].phase] || 0) + 1; assert.ok(Object.values(per).every((n) => n <= 2), `${season} ${day}`); if (y.wood) assert.ok(ids.includes('stock_wood')); if (y.tend) assert.ok(ids.includes('tend_trial')); }
  const g = createGame({ season: 'autumn', seed: 3 }), s = g.state, got = []; g.on('task', (e) => got.push(e.id)); until(g, 3, 8); assert.ok(s.tasks.some((t) => t.id === 'stock_wood')); s.storage.wood = 0; delete s.storage.wood; s.inv.wood = 5; g.store('wood', 5); assert.ok(got.includes('stock_wood')); until(g, 4, 12); assert.ok(s.tasks.some((t) => t.id === 'dry_food')); s.inv.meat_raw = 2; g.craft('dried_meat'); g.craft('dried_meat'); assert.ok(got.includes('dry_food'));
});

test('two years of restless hands with every new call: no NaN, no broken stock, the same twice', () => {
  const go = (seed) => { const g = createGame({ season: 'summer', seed }), r = mulberry32(seed), s = g.state; let gens = 0; for (let i = 0; i < 1500; i++) { comfort(g); if (s.over) break; const k = r(); if (k < 0.1) g.trialWork(r()); else if (k < 0.2) g.craft('seed', r()); else if (k < 0.3) g.gather('einkorn'); else if (k < 0.35) g.passOn(r() < 0.5 ? 'v11' : 'v99') .ok && gens++; else if (k < 0.45) g.turnSeason(); else if (k < 0.5) g.teach('v11', 'stone', r()); else if (k < 0.55) g.prep(); else if (k < 0.6 && s.load > 8) for (const id of Object.keys(s.inv)) g.drop(id, 9); g.rest(1 + r() * 2); whole(s); } finite(g.serialize()); return JSON.stringify(g.serialize()); };
  for (const seed of [1, 2]) assert.equal(go(seed), go(seed)); assert.ok(JSON.parse(go(1)).state.year.line.length + JSON.parse(go(2)).state.year.line.length > 0);
});

test('balance of a year: a careful life sees the next spring, a careless one does not get through winter', () => {
  const pack = (season, style, n) => Array.from({ length: n }, (_, i) => runYear(season, style, i + 1)), alive = (R) => R.filter((r) => r.alive).length / R.length; assert.ok(alive(pack('spring', 'careful', 6)) >= 0.8); assert.ok(alive(pack('autumn', 'careful', 8)) >= 0.6); assert.ok(alive(pack('spring', 'careless', 6)) <= 0.4);
  const c = pack('autumn', 'careful', 6).flatMap((r) => r.turns).filter((t) => t.to === 'spring'); for (const t of c) assert.ok(t.vitals.health >= 35); assert.ok(SITE_IDS.length === 3);
});
