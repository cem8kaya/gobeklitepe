import test from 'node:test'; import assert from 'node:assert/strict';
import { createGame } from '../src/game/index.js'; import { mulberry32 } from '../src/core/rng.js';
import { ITEM_IDS } from '../src/data/items.js'; import { RECIPES } from '../src/data/recipes.js'; import { SEASON_IDS } from '../src/data/seasons.js'; import { run } from '../tools/sim_balance.mjs';

const finite = (o, path = '') => { for (const k in o) { const v = o[k]; if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path}.${k} = ${v}`); else if (v && typeof v === 'object') finite(v, `${path}.${k}`); } };
const pick = (r, a) => a[Math.floor(r() * a.length)];
/** a chaotic player: every API call with sensible and senseless arguments */
function chaos(g, seed, days, { immortal = true, script } = {}) {
  const r = mulberry32(seed), s = g.state, ids = [...ITEM_IDS, 'waterskin', 'nonsense', undefined], out = []; const act = {};
  const A = [() => g.gather(pick(r, ids), pick(r, ids)), () => g.mine(pick(r, ['flint', 'basalt', 'limestone', 'ochre', 'x'])), () => g.butcher(pick(r, ['gazelle', 'aurochs', 'crane', 'newt'])), () => g.drink(pick(r, [undefined, 'skin', 'trough'])), () => g.fillSkin(), () => g.eat(pick(r, ids)), () => g.equip(pick(r, ids)), () => g.wearToggle(pick(r, ids)), () => g.drop(pick(r, ids), 1 + r() * 4),
    () => g.store(pick(r, ids), 1 + r() * 4), () => g.take(pick(r, ids), 1 + r() * 4), () => g.share(pick(r, ['water', ...ids]), 2), () => g.craft(pick(r, RECIPES).id, r()), () => g.addFuel(pick(r, ['hearth', 'home'])), () => g.kindle(pick(r, ['hearth', 'home'])), () => g.pillarWork(r()), () => g.setMotif('fox'), () => g.pillarNeeds(), () => g.ritualFinish(pick(r, ['story', 'ancestors', 'pour', 'feast', 'raising', 'x']), r()), () => g.talk('v' + (1 + (r() * 12 | 0))), () => g.shoot(), () => g.recoverArrow(), () => g.spearHit(), () => g.hurt(r() * 6, 'boar'), () => g.rest(r() * 2), () => g.recipesAt(pick(r, ['hand', 'hearth', 'knap', 'hides', 'weave', 'grind', 'trough'])), () => (s.hour > 20 || s.hour < 4 ? g.sleep(1 + r() * 8) : null)];
  while (s.day <= days && (!s.over || immortal)) {
    if (s.over) { s.over = null; s.vitals.health = 100; }
    act.moving = pick(r, ['idle', 'walk', 'run', 'sneak']); act.working = r() < 0.3; act.heat = r() < 0.3 ? r() : 0; act.shelter = r() < 0.3 ? 1 : 0; act.shade = r(); act.inWater = r() < 0.05 ? r() : 0; for (let i = 0; i < 40; i++) g.tick(0.5 + r(), act);
    if (r() < 0.8) pick(r, A)(); if (r() < 0.05) { s.storage[pick(r, ITEM_IDS)] = 3; } if (immortal) { s.vitals.health = 100; }
    assert.ok(s.load <= s.cap + 5, `load ${s.load}/${s.cap}`); for (const k in s.vitals) assert.ok(s.vitals[k] >= 0 && s.vitals[k] <= 100, `${k} ${s.vitals[k]}`); for (const id in s.inv) assert.ok(s.inv[id] > 0 && Number.isInteger(s.inv[id]), `${id} ${s.inv[id]}`); for (const id in s.storage) assert.ok(s.storage[id] > 0 && Number.isInteger(s.storage[id]), `store ${id}`); assert.ok(s.sips >= 0 && s.sips <= s.skinCap && s.trough >= 0); if (s.hand) assert.ok(s.inv[s.hand]);
  }
  return out;
}

test('30 days of chaos in every season: no NaN, no broken stock, nothing out of range', () => { for (const season of SEASON_IDS) { const g = createGame({ season, seed: 5 }); chaos(g, 99, 30); assert.ok(g.state.day > 30); finite(g.serialize()); finite(g.env()); } });

test('save round trip: the restored game continues exactly like the original', () => {
  for (const season of SEASON_IDS) {
    const a = createGame({ season, seed: 31 }); chaos(a, 7, 4); const json = JSON.stringify(a.serialize()), b = createGame({ save: JSON.parse(json) }); assert.equal(JSON.stringify(b.serialize()), json); assert.equal(b.state.season, season); assert.equal(b.serialize().seed, 31); assert.deepEqual({ ...a.env() }, { ...b.env() });
    chaos(a, 8, 8); chaos(b, 8, 8); assert.equal(JSON.stringify(a.serialize()), JSON.stringify(b.serialize()), season);
  }
  const g = createGame({ season: 'winter', seed: 3 }), save = g.serialize(); g.gather('wood'); assert.equal(save.state.inv.wood, undefined, 'a save is a copy');
  const partial = createGame({ save: { season: 'autumn', seed: 9, state: { day: 3, hour: 12, vitals: { hunger: 40 } } } }); for (let i = 0; i < 300; i++) partial.tick(1, { moving: 'walk' }); assert.equal(partial.state.season, 'autumn'); assert.ok(partial.state.day === 3 && partial.state.vitals.hunger < 40 && partial.state.vitals.hunger > 0); finite(partial.serialize());
});

test('deterministic: same seed and same actions, same world; another seed, another sky', () => {
  const go = (seed) => { const g = createGame({ season: 'winter', seed }); chaos(g, 3, 5); return JSON.stringify(g.serialize()); }; assert.equal(go(12), go(12));
  const sky = (seed) => { const g = createGame({ season: 'autumn', seed }), l = []; for (let i = 0; i < 60; i++) { g.rest(2); g.state.vitals.health = 100; l.push(g.state.weather.kind); } return l.join(); }; const set = new Set([1, 2, 3, 4, 5, 6].map(sky)); assert.equal(set.size, 6);
  // what the player does never changes the forecast
  const f = (busy) => { const g = createGame({ season: 'spring', seed: 4 }), l = []; for (let i = 0; i < 40; i++) { if (busy) { g.gather('herbs'); g.gather('wood'); g.mine('flint'); g.drop('wood', 9); g.drop('flint', 9); g.drop('herbs', 9); } g.rest(1.5); g.state.vitals.health = 100; l.push(g.state.weather.kind); } return l.join(); }; assert.equal(f(true), f(false));
});

test('odd input is harmless', () => { const g = createGame({ season: 'nowhere', seed: NaN }); assert.equal(g.state.season, 'spring'); g.tick(NaN); g.tick(-5); g.tick(0); g.tick(1); g.tick(400, { moving: 'fly' }); g.sleep(NaN); g.rest(-3); g.craft('blade', NaN); g.take(); g.store(); g.drop(); g.hurt(NaN); g.share(); g.talk(); g.learn(); finite(g.serialize()); assert.ok(g.state.hour < 24); });

test('balance: spring is kind, winter punishes the careless and rewards the careful', () => {
  const pack = (season, style, n = 8) => Array.from({ length: n }, (_, i) => run(season, style, i + 1, 7)), alive = (R) => R.filter((r) => r.alive).length / R.length;
  assert.equal(alive(pack('spring', 'average')), 1); assert.ok(alive(pack('autumn', 'average')) >= 0.85); assert.ok(alive(pack('winter', 'careless')) <= 0.4); assert.ok(alive(pack('summer', 'careless')) <= 0.6);
  const w = pack('winter', 'careful'); assert.ok(alive(w) >= 0.85); assert.ok(w.filter((r) => r.win).length >= w.length / 2); const s = pack('spring', 'careful'); assert.ok(s.every((r) => r.win >= 4 && r.win <= 7), `spring wins on ${s.map((r) => r.win)}`);
});
