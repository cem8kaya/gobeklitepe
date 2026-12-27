// Scripted players for tuning: node tools/sim_balance.mjs [--days 7] [--seeds 12] [--season winter] [--style careful] [--log 1]
//   node tools/sim_balance.mjs --year 1 [--seeds 8]   four seasons in a row, with the turns between them (v0.5)
// The bots walk the real map (src/world/layout.js) at the real speeds and call the same game API as main.js.
import { createGame } from '../src/game/index.js';
import { mulberry32 } from '../src/core/rng.js';
import { SEASONS, SEASON_IDS } from '../src/data/seasons.js';
import { ITEMS } from '../src/data/items.js';
import { HEARTH, HOUSES, STATIONS, QUARRY, ENCLOSURE, KARAHAN, ZONES, OCHRE, FLINT, PLOTS, KITE } from '../src/world/layout.js';
import { HOUSE_STAGES, HOUSE_FURNITURE, SKILLS } from '../src/data/craftwork.js';
import { portionOf } from '../src/game/inventory.js';

const HOUR = 45, DT = 0.5, HOME = HOUSES[0], STREAM = { x: 10, z: 108 }, SCRUB = { x: 34, z: 84 }, PLOT = PLOTS.find((p) => p.id === 'quarry'); // the snares lie near the water route
export const STYLES = {
  // social: how often a day includes a neighbour's request, a swap, a helper or a lesson
  // craft: how often a day includes snares, the house or a drive hunt; snares: how many are kept out; herd: gazelles that end up in the pen
  // drinkAt / eatAt: looks after a vital only below this; aim: chance a stalk ends in a kill; q: mini-game score
  careless: { drinkAt: 14, eatAt: 14, aim: 0.18, q: 0.35, fire: false, plan: false, shade: false, bedtime: 25, runs: 0.5, social: 0.12, craft: 0.12, snares: 1, herd: 1.2, days: 'wander' },
  average:  { drinkAt: 36, eatAt: 40, aim: 0.42, q: 0.6, fire: true, plan: false, shade: true, bedtime: 23, runs: 0.25, social: 0.45, craft: 0.45, snares: 2, herd: 2.6, days: 'mixed' },
  careful:  { drinkAt: 55, eatAt: 58, aim: 0.62, q: 0.85, fire: true, plan: true, shade: true, bedtime: 21.6, runs: 0.35, social: 0.85, craft: 0.8, snares: 3, herd: 4.2, days: 'plan' },
  builder:  { drinkAt: 55, eatAt: 58, aim: 0.55, q: 0.75, fire: true, plan: true, shade: true, bedtime: 21.6, runs: 0.35, social: 0.6, craft: 0.9, snares: 2, herd: 3.4, home: true, days: 'plan' }, // the house comes before the pillar
};

export class Bot {
  constructor(season, style, seed, log) {
    this.season = season; this.S = STYLES[style]; this.g = createGame({ season, seed, hourSeconds: HOUR }); this.s = this.g.state; this.r = mulberry32(seed * 31 + 7); this.x = HOME.x + 1; this.z = HOME.z - 5; this.logging = log;
    this.low = { health: 100, hunger: 100, water: 100, energy: 100, warmth: 100 }; this.hot = 0; this.win = null; this.act = { moving: 'idle', working: false, heat: 0, shelter: 0, shade: 0, inWater: 0 }; this.stock = 0; this.did = {};
    this.g.on('won', () => { this.win = this.s.day; this.say('WON'); }); this.g.on('collapse', () => this.say('collapse')); this.g.on('over', (e) => this.say('OVER ' + e.cause));
    if (log) this.g.on('toast', (t) => this.say('· ' + t.en));
  }
  say(m) { if (this.logging) { const v = this.s.vitals; console.log(`d${this.s.day} ${this.s.hour.toFixed(1).padStart(4)}  H${v.health | 0} f${v.hunger | 0} w${v.water | 0} e${v.energy | 0} t${v.warmth | 0} b${v.bond | 0} | ${m}`); } }
  get up() { return !this.s.over; } get h() { return this.s.hour; }
  near(p, d = 6) { return Math.hypot(this.x - p.x, this.z - p.z) < d; }
  place() {
    const a = this.act, home = this.near(HOME, HOME.r + 0.6), hearth = this.near(HEARTH, 5) && this.s.hearth.lit;
    a.shelter = home ? 1 : this.near(ENCLOSURE, 9) ? 0.35 : 0; a.heat = home && this.s.home.lit ? 0.6 : hearth ? 0.75 : 0; a.shade = home ? 1 : this.inShade ? 0.75 : 0;
  }
  tick(sec, moving, working = false) { for (let t = 0; t < sec && this.up; t += DT) { this.place(); this.act.moving = moving; this.act.working = working; this.g.tick(DT, this.act); const v = this.s.vitals; for (const k in this.low) if (v[k] < this.low[k]) this.low[k] = v[k]; this.hot = Math.max(this.hot, v.warmth); } }
  go(p, off = 0) {
    this.inShade = false; let guard = 0; const tx = p.x + (this.r() - 0.5) * off, tz = p.z + (this.r() - 0.5) * off;
    while (this.up && guard++ < 4000) {
      const d = Math.hypot(tx - this.x, tz - this.z); if (d < 2) break; const v = this.s.vitals, run = this.r() < this.S.runs + (this.running ? 0.6 : 0) && v.breath > 25 && v.energy > 25 && !(this.S.shade && this.s.feels > 33);
      this.running = run; const sp = (run ? 5.6 : 2.5) * (v.energy < 15 ? 0.8 : 1), st = Math.min(d, sp * DT); this.x += (tx - this.x) / d * st; this.z += (tz - this.z) / d * st; this.tick(DT, run ? 'run' : 'walk');
      if (guard % 24 === 0) this.sip();
    }
  }
  // ---- looking after oneself
  sip() { const s = this.s; while (this.up && s.vitals.water < this.S.drinkAt && s.sips > 0) this.g.eat('waterskin'); if (s.vitals.hunger < this.S.eatAt) this.eatFrom(); }
  eatFrom(to = 82) { const s = this.s; let id; while (this.up && s.vitals.hunger < to && (id = Object.keys(s.inv).filter((i) => ITEMS[i].cat === 'food').sort((a, b) => ITEMS[b].food.hunger - ITEMS[a].food.hunger)[0])) if (!this.g.eat(id).ok) break; }
  water() { this.go(STREAM, 8); if (!this.up) return; this.tick(1.5, 'idle', true); this.g.drink(); this.g.fillSkin(); this.sip(); this.say('at the stream'); }
  drinkIfNeeded() { const s = this.s; this.sip(); if (s.vitals.water < this.S.drinkAt && s.sips === 0) this.water(); }
  stores(keep = 2) { // to the pits: put raw surplus down, take food
    this.go(STATIONS.storage); if (!this.up) return; const s = this.s;
    const KEEP = { hide_raw: 0, bone: 0, horn: 0, feather: 0, basalt: 0, limestone: 0, fat: 0, tendon: 1, fiber: 1, stick: 1, flint: 1, wood: this.season === 'winter' ? 3 : 0, torch: 0, barley: 0, lentil: 0 };
    for (const id in KEEP) if (s.inv[id] > KEEP[id]) this.g.store(id, s.inv[id] - KEEP[id]);
    for (const id of ['dried_meat', 'roasted_grain', 'almond', 'roast_meat']) while (this.carried() > 6 && s.inv[id] > 0) if (!this.g.store(id, 1).ok) break;
    const food = Object.keys(s.storage).filter((i) => ITEMS[i].cat === 'food').sort((a, b) => ITEMS[b].food.hunger - ITEMS[a].food.hunger);
    for (const id of food) { while (s.storage[id] > 0 && this.carried() < keep) if (!this.g.take(id, 1).ok) break; }
  }
  unload() { if (this.up && this.s.load > this.s.cap - 5) this.stores(4); }
  breather(min) { // sit down by a fire (or at home in the shade) before the body gives out
    const s = this.s; if (!this.up || s.vitals.energy >= min || !this.S.fire) return; this.go(this.season === 'summer' || !s.hearth.lit ? HOME : HEARTH, 1); let n = 0; while (this.up && s.vitals.energy < min + 12 && n++ < (this.S.plan ? 4 : 2)) { this.g.rest(1); this.sip(); } this.say('rested'); }
  carried() { let n = 0; for (const id in this.s.inv) n += portionOf(id) * this.s.inv[id]; return n; }
  eatWell() { const s = this.s; if (s.vitals.hunger < this.S.eatAt + 15) { this.eatFrom(85); if (s.vitals.hunger < this.S.eatAt) { this.stores(3); this.eatFrom(85); } } }
  // ---- work
  forage(plant, want, limitH = 2) {
    const ab = SEASONS[this.season].plants[plant === 'stick' ? 'wood' : plant] ?? 0; if (ab < 0.04) return 0;
    let zone; if (['wood', 'stick', 'fiber', 'herbs'].includes(plant)) zone = { x: -30 + this.r() * 60, z: 50 + this.r() * 20 }; else zone = [...ZONES[plant]].sort((a, b) => Math.hypot(a.x - this.x, a.z - this.z) - Math.hypot(b.x - this.x, b.z - this.z))[0];
    this.go({ x: zone.x * 0.85, z: zone.z * 0.85 }, 12); let got = 0; const t0 = this.time();
    while (this.up && got < want && this.time() - t0 < limitH) { this.tick(3 / (0.25 + ab) / 2.5 + 1, 'walk'); this.tick(1.2, 'idle', true); const r = this.g.gather(plant, plant); if (!r.ok) break; got += r.got[plant] || 0; this.sip(); }
    this.say(`gathered ${got} ${plant}`); return got;
  }
  time() { return this.s.day * 24 + this.s.hour; }
  hunt(limitH = 3.5) {
    const s = this.s; if (!s.inv.bow || !s.inv.arrow || !s.inv.blade) return false; this.g.equip('bow'); this.go({ x: 14, z: -150 }, 30); const t0 = this.time(); let ok = false;
    while (this.up && !ok && s.inv.arrow > 0 && this.time() - t0 < limitH) {
      this.tick(28 + 20 * this.r() / SEASONS[this.season].game, 'sneak'); this.sip(); if (!this.up) break; let shots = 1 + (this.r() * 2 | 0); for (; shots > 0 && s.inv.arrow > 0; shots--) { if (this.g.shoot().ok && this.r() < 0.7) this.arrows = (this.arrows || 0) + 1; }
      ok = this.r() < this.S.aim * Math.sqrt(SEASONS[this.season].game);
    }
    this.g.equip(null); while (this.arrows > 0) { this.arrows--; this.tick(2, 'walk'); this.g.recoverArrow(); }
    if (ok && this.up) { this.tick(3, 'idle', true); const r = this.g.butcher('gazelle'); this.say('hunted a gazelle ' + JSON.stringify(r.got)); } else this.say('hunt failed'); return ok;
  }
  make(id, at) { if (!this.up) return false; if (at) this.go(at, 2); if (!this.up) return false; this.tick(4, 'idle', true); const r = this.g.craft(id, this.S.q * (0.8 + 0.3 * this.r())); if (r.ok) this.say('made ' + id); return r.ok; }
  tools() { // keep blade, arrows and hammer going
    const s = this.s, g = this.g, wantFrom = (id, n = 1) => { while ((s.inv[id] || 0) < n && s.storage[id] > 0) if (!g.take(id, 1).ok) break; };
    const need = !s.inv.blade || (s.dur.blade < 8 && s.inv.blade < 2) || (s.inv.arrow || 0) < 3; if (!need && s.inv.hammerstone) return;
    this.go(STATIONS.storage); for (const id of ['flint', 'obsidian']) wantFrom(id, 2); wantFrom('stick', 2); wantFrom('tendon', 1);
    if (!s.inv.flint && !s.inv.obsidian && this.S.plan && this.up) { this.go(FLINT[1], 6); for (let i = 0; i < 2 && this.up; i++) { this.tick(3, 'idle', true); g.mine('flint'); } }
    if (!s.inv.blade || s.dur.blade < 8) this.make('blade', STATIONS.knap); if ((s.inv.arrow || 0) < 3) this.make('arrows', STATIONS.knap);
  }
  cook() {
    const s = this.s, g = this.g; this.go(HEARTH, 3); if (!this.up) return; if (!s.hearth.lit) { if (!g.kindle('hearth').ok) return; }
    let n = 0; while (this.up && s.inv.meat_raw > 0 && n++ < 6) if (!g.craft('roast_meat', this.S.q).ok) break;
    n = 0; while (this.up && ((s.inv.einkorn || 0) >= 2 || (s.inv.barley || 0) >= 2) && n++ < 4 && this.carried() < 8) if (!g.craft('roasted_grain', this.S.q).ok) break;
    this.say('cooked'); this.unload();
  }
  woodUp(n) { const s = this.s; if ((s.inv.wood || 0) >= n) return; if (s.storage.wood > 0) { this.go(STATIONS.storage); this.g.take('wood', Math.min(n, s.storage.wood)); } this.unload(); if ((s.inv.wood || 0) < n && this.up) this.forage('wood', n - (s.inv.wood || 0) + 2, 1.5); }
  quarry() {
    const s = this.s, g = this.g; let n = g.pillarNeeds(); if (s.pillar.stage >= 4 || !n.ok) return false; this.go(QUARRY, 6); this.inShade = true; let did = false;
    while (this.up && s.pillar.stage < 4) { if (!s.pillar.motif) g.setMotif('fox'); this.sip(); const r = g.pillarWork(this.S.q * (0.8 + 0.3 * this.r())); if (!r.ok) { this.say('quarry: ' + r.reason.en); break; } did = true; this.say(`pillar ${r.stage}/${r.progress.toFixed(2)}`); if (s.hour > 18) break; }
    this.inShade = false; return did;
  }
  rite(id, at, extra) { if (!this.up || !this.g.ritualStatus(id).ok) return false; this.go(at, 3); if (!this.up || !this.g.ritualStatus(id).ok) return false; this.tick(25, 'idle'); const r = this.g.ritualFinish(id, this.S.q * (0.85 + 0.25 * this.r()), extra); this.say(`rite ${id} ${JSON.stringify(r.rewards)}`); return r.ok; }
  bed() {
    const s = this.s, g = this.g; if (this.S.plan && s.vitals.water < 75 && s.sips < 2) this.water(); if (this.S.fire && (SEASONS[this.season].nightTemp < 9)) { this.woodUp(this.season === 'winter' ? 6 : 3); }
    this.go(HOME); if (!this.up) return;
    if (this.S.plan) { this.sip(); while (this.up && s.sips > 0 && s.vitals.water < 82) if (!g.eat('waterskin').ok) break; }
    if (this.S.fire && SEASONS[this.season].nightTemp < 9) { let n = 0; while (s.inv.wood > 0 && n++ < 6) if (!g.addFuel('home').ok) break; if (!s.home.lit) g.kindle('home'); }
    let guard = 0; while (this.up && guard++ < 5 && (s.hour >= 18.5 || s.hour < 5)) { const r = g.sleep(((5.5 - s.hour + 24) % 24) || 24); this.say(`slept ${r.hours} ${r.woke || ''}`); const v = s.vitals; for (const k in this.low) this.low[k] = Math.min(this.low[k], v[k]); if (r.woke) { this.sip(); this.eatFrom(60); if (r.woke === 'water') this.drinkIfNeeded(); if (r.woke === 'cold' && !this.S.plan) { if (s.inv.wood) { g.addFuel('home'); g.kindle('home'); } } this.go(HOME); } }
  }
  talkAll(n) { for (let i = 1; i <= n && this.up; i++) { this.tick(4, 'walk'); this.tick(2, 'idle'); this.g.talk('v' + i); } }
  // ---- neighbours (v0.2), all of it modest: one errand, one swap, one helper, one lesson a day at most
  neighbours() {
    const s = this.s, g = this.g, S = this.S, can = () => this.up && s.hour >= 6 && s.hour < 20 && s.weather.storm < 0.5 && s.vitals.energy > 18 && s.vitals.water > 22, count = (k) => (this.did[k] = (this.did[k] || 0) + 1), square = () => { this.go(HEARTH, 14); this.tick(3, 'idle'); };
    this.drinkIfNeeded(); if (!can()) return;
    if (this.r() < S.social) for (const q of g.requests().slice(0, 1)) { // a request: from the pack, from the store, or (the careful one) gathered on purpose
      if ((s.inv[q.item] || 0) < q.n && (s.storage[q.item] || 0) + (s.inv[q.item] || 0) >= q.n) { this.go(STATIONS.storage); g.take(q.item, q.n - (s.inv[q.item] || 0)); }
      if ((s.inv[q.item] || 0) < q.n && S.plan && ['wood', 'stick', 'fiber', 'herbs', 'einkorn', 'barley', 'almond'].includes(q.item) && can()) this.forage(q.item, q.n - (s.inv[q.item] || 0), 1);
      if ((s.inv[q.item] || 0) >= q.n && can()) { square(); const r = g.fulfil(q.id); if (r.ok) { count('requests'); this.say(`request ${q.n} ${q.item} -> ${JSON.stringify(r.reward)}`); } }
    }
    if (can() && this.r() < S.social && g.portions() < 12) this.swapForFood(square, count);
    if (can() && s.hour < 15 && this.r() < S.social) { // work asked of somebody who knows us
      const want = g.portions() < 12 ? ['hunt', 'gather', 'wood', 'water'] : ['quarry', 'build', 'hunt', 'wood', 'mend']; let done = false;
      for (const job of want) { for (const good of [true, false]) for (let i = 1; i <= 10 && !done; i++) { const j = g.jobsFor('v' + i).find((x) => x.id === job); if (j.ok && j.good === good) { square(); done = g.assignJob('v' + i, job).ok; if (done) { count('jobs'); this.say(`v${i} goes to ${job}`); } } } if (done) break; }
    }
    if (can() && this.r() < S.social * 0.7) for (const c of ['v11', 'v12']) { const l = g.lessonsFor(c).filter((x) => x.ok).sort((a, b) => b.level - a.level)[0]; if (l) { square(); if (g.teach(c, l.id, S.q * (0.7 + 0.5 * this.r())).ok) { count('lessons'); this.say(`taught ${c} ${l.id}`); } break; } }
  }
  swapForFood(square, count) {
    const s = this.s, g = this.g, KEEP = { hide_raw: 0, horn: 0, bone: 0, feather: 0, basalt: 0, limestone: 0, tendon: 2, fiber: 8, wood: this.season === 'winter' ? 8 : 4, stick: 2, fat: 0 }, spare = {};
    for (const id in KEEP) { const n = Math.min(4, (s.inv[id] || 0) + (s.storage[id] || 0) - KEEP[id]); if (n > 0) spare[id] = n; } if (!Object.keys(spare).length) return;
    this.go(STATIONS.storage); for (const id in spare) if ((s.inv[id] || 0) < spare[id]) g.take(id, spare[id] - (s.inv[id] || 0)); square(); if (!this.up) return;
    for (const npc of ['v10', 'v8', 'v1', 'v2', 'v3', 'v4']) for (const { id } of g.barterView(npc).stock.filter((x) => portionOf(x.id) >= 0.5 || x.id === 'meat_raw')) {
      const give = {}; for (const x in spare) for (let k = 0; k < spare[x] && (s.inv[x] || 0) > (give[x] || 0); k++) { give[x] = (give[x] || 0) + 1; if (g.barterMood(npc, give, { [id]: 1 }).ok) { const r = g.barter(npc, give, { [id]: 1 }); if (r.ok) { count('swaps'); this.say(`swap ${JSON.stringify(give)} for ${id}`); return; } } }
    }
  }
  // ---- skilled hands (v0.3), modest: a few snares on the water route, a drive when it is time, the house after the stone work
  count(k, n = 1) { this.did[k] = (this.did[k] || 0) + n; }
  snares() {
    const s = this.s, g = this.g, S = this.S; if (!this.up || s.day < 2 || s.weather.storm > 0.5) return;
    if (s.snares.length && s.hour < 12) { this.go(SCRUB, 4); for (const sn of [...s.snares]) { if (!this.up) return; this.tick(8, 'walk'); if (sn.state === 'set' && sn.seen === s.day) continue; const r = g.snareTake(sn.id); if (r.ok && r.prey) { this.count('snared'); this.say(`snare: ${r.prey} ${JSON.stringify(r.got)}`); } } }
    if (this.r() > S.craft || s.snares.length >= S.snares) return; const all = (id) => (s.inv[id] || 0) + (s.storage[id] || 0), n = Math.min(S.snares - s.snares.length, Math.floor(all('fiber') / 4), Math.floor(all('stick') / 2)); if (n < 1) return;
    this.go(STATIONS.storage); for (const [id, k] of [['fiber', 4 * n], ['stick', 2 * n]]) if ((s.inv[id] || 0) < k) g.take(id, k - (s.inv[id] || 0)); for (let i = 0; i < n; i++) if (!this.make('rope') || !this.make('snare')) break;
    if (!(s.inv.snare > 0) || !this.up) return; this.go(SCRUB, 4); while (this.up && s.inv.snare > 0 && s.snares.length < S.snares) { this.tick(12, 'walk'); this.tick(4, 'idle', true); if (!g.snareSet(this.x + this.r() * 12, this.z + this.r() * 12, 0.45 + 0.4 * S.q * this.r() + 0.15 * S.q).ok) break; this.count('snares'); } this.say('snares out: ' + s.snares.length);
  }
  drive() {
    const s = this.s, g = this.g, S = this.S; if (!this.up || this.r() > S.craft + 0.15 || s.vitals.energy < 45 || s.vitals.water < 45 || !g.driveStatus().ok) return false; this.go({ x: KITE.x + 40, z: KITE.z }, 6); if (!this.up) return false; const r0 = g.driveStart(); if (!r0.ok) return false;
    this.tick(55, 'walk'); this.tick(40, 'run'); if (!this.up) return true; const r = g.driveFinish({ inside: Math.floor(S.herd * (0.4 + 1.2 * this.r()) * Math.sqrt(SEASONS[this.season].game)), total: 8, player: S.q }); this.count('drives'); this.say(`drive ${r.taken} ${JSON.stringify(r.got)}`); return true;
  }
  /** material on the way, a session or two when there is light and strength left */
  house() {
    const s = this.s, g = this.g, S = this.S, all = (id) => (s.inv[id] || 0) + (s.storage[id] || 0); if (!this.up || s.day < 2 || s.weather.storm > 0.5 || s.hour < 7 || s.hour > 16.5 || s.vitals.energy < 40) return;
    if (!s.house) { if (!S.home && this.r() > S.craft) return; this.go(PLOT, 3); if (!this.up || !g.houseStart('quarry', 'round').ok) return; this.say('house begun'); }
    if (s.house.stage >= 4) { for (const id in HOUSE_FURNITURE) if (this.up && all('fiber') > 10 && g.houseFurnish(id).ok) { this.say('furnished ' + id); break; } return; }
    for (let round = 0; round < 6 && this.up && s.house.stage < 4 && s.vitals.energy > 28 && s.hour < 18; round++) {
      const N = HOUSE_STAGES[s.house.stage].need; for (const id in N) { let left = N[id] - (s.house.stored[id] || 0); if (left <= 0) continue;
        if (id === 'limestone') { this.go(QUARRY, 6); let k = 0; while (this.up && left > (s.inv.limestone || 0) && k++ < 9 && s.vitals.energy > 32) { this.tick(3, 'idle', true); if (!g.mine('limestone').ok) break; } }
        else if (id === 'rope') { while (all('fiber') >= 4 && (s.inv.rope || 0) < 2) { if (!s.inv.fiber || s.inv.fiber < 4) { this.go(STATIONS.storage); if (!g.take('fiber', 4).ok) break; } if (!this.make('rope')) break; } }
        else if (all(id) < left && s.vitals.energy > 40) this.forage(id, left - all(id), 1); }
      this.go(PLOT, 3); if (!this.up) return; let done = 0; for (const id in N) if (g.houseDeliver(id).ok) done = 0.1; this.sip(); while (this.up && s.vitals.energy > 26 && s.hour < 18 && done < (S.home ? 3 : 2)) { const st = s.house.stage, r = g.houseWork(S.q * (0.8 + 0.3 * this.r())); if (!r.ok) break; done++; this.count('sessions'); this.say(`house ${r.stage}/${r.work.toFixed(2)}`); if (r.finished) this.roof = s.day; if (s.house.stage !== st) break; } if (!done || done >= 2) break;
    }
  }
  // ---- days
  day() {
    const s = this.s, S = this.S, g = this.g, winter = this.season === 'winter', summer = this.season === 'summer', T = SEASONS[this.season]; const d0 = s.day;
    if (S.days === 'wander') {
      while (this.up && s.day === d0 && s.hour < 24 && s.hour >= 5) {
        const k = this.r(); this.drinkIfNeeded(); this.eatWellLazy(); if (!this.up) return;
        if (k < 0.04) this.snares(); else if (k < 0.07) this.house(); else if (k < 0.09) this.drive(); else if (k < 0.33) this.hunt(3); else if (k < 0.55) this.forage(['herbs', 'fiber', 'wood', 'almond', 'einkorn'][this.r() * 5 | 0], 6, 1.5); else if (k < 0.7) this.quarry(); else if (k < 0.8) { this.cook(); this.talkAll(2); this.neighbours(); } else { this.go({ x: (this.r() - 0.5) * 300, z: (this.r() - 0.5) * 300 }); }
        if (s.inv.meat_raw && this.r() < 0.5) this.cook(); if (s.hour > 23.3 || s.vitals.energy < 10) break;
      }
      if (this.up) this.bed(); return;
    }
    // dawn
    this.go(HEARTH, 3); if (this.up && !s.hearth.lit) { if (s.inv.wood) g.addFuel('hearth'); g.kindle('hearth'); } this.eatWell(); this.water(); this.snares(); if (S.plan && this.up) { this.go(STATIONS.trough); const keep = summer ? 5 : 3; if (s.sips > 2) g.share('water', winter ? 3 : Math.min(3, keep)); }
    this.eatWell(); this.tools(); const p = s.pillar, day = s.day, early = S.plan && summer && s.hour < 9; if (early) this.neighbours(); // before the heat
    // morning
    const portions = g.portions(), hungry = portions < (winter ? 9 : 6) || (p.stage >= 3 && portions < 14);
    const cereal = T.plants.einkorn > 0.2 ? 'einkorn' : null, fruit = T.plants.almond > 0.4 ? 'almond' : T.plants.pistachio > 0.4 ? 'pistachio' : null;
    if (this.up && s.hour < 11.5) { const wantHunt = S.plan ? hungry || day % 2 === 0 : this.r() < 0.55; if (this.drive()) { /* that was the morning */ } else if (wantHunt && s.inv.arrow >= 1) this.hunt(winter ? 4 : 3); else if (cereal && (S.plan || this.r() < 0.6)) this.forage(cereal, 8); else if (fruit) this.forage(fruit, 9); else this.forage('herbs', 8); }
    if (p.stage === 4 && s.hour >= 8) this.rite('raising', ENCLOSURE);
    this.drinkIfNeeded(); if (this.up && s.hour < 10.5 && (cereal || fruit)) this.forage(cereal || fruit, 6, 1);
    // noon: cook, eat, shade
    this.breather(15); this.cook(); this.eatWell(); if (!early) this.neighbours(); if ((S.plan || p.stage >= 3) && this.up) { if (S.plan) this.talkAll(6); if ((s.inv.fiber || 0) + (s.storage.fiber || 0) < 14 && !(s.inv.rope >= 2)) this.forage('fiber', 9, 0.8); while (s.inv.fiber >= 4 && (s.inv.rope || 0) < 2) if (!this.make('rope')) break; if (summer && !s.inv.sunhat && this.make('sunhat', STATIONS.weave)) g.wearToggle('sunhat'); } else this.talkAll(3);
    if (summer && s.sips < 3 && this.up) this.water();
    if (S.shade && this.up && s.hour < 14.5) { this.go(HOME); while (this.up && s.hour < (summer ? 14.6 : 12.5)) { g.rest(0.5); this.sip(); if (summer && s.vitals.water < 30) break; } }
    this.drinkIfNeeded(); this.eatWell();
    if (S.home && s.house?.stage !== 4) this.house();
    if (this.years && this.season === 'autumn' && S.fire) this.winterStore(); if (this.years && S.plan && (this.season === 'autumn' || this.season === 'winter')) this.winterWear();
    this.breather(35);
    // afternoon: the pillar
    if (this.up && (S.plan || this.r() < 0.75) && s.vitals.energy > 25) {
      if (p.stage < 4) { if (s.hour < 14) this.tick(10, 'idle'); if (g.pillarNeeds().haul) { this.woodUp(4); if (g.pillarNeeds().ok) { this.go(QUARRY); const r = g.pillarWork(S.q); this.say('haul ' + r.ok + ' ' + (r.reason?.en || '')); } } else this.quarry(); if (g.pillarNeeds().haul && s.hour < 17.5) { this.woodUp(4); this.go(QUARRY); const r = g.pillarWork(S.q); this.say('haul ' + r.ok + ' ' + (r.reason?.en || '')); } }
    }
    if (p.stage >= 4 || s.hour < 15.5 || this.r() < S.craft * 0.6) this.house();
    this.drinkIfNeeded(); if (summer && s.sips < 2 && this.up) this.water();
    // evening
    this.breather(14); if (this.up) { this.cook(); this.eatWell(); let given = 0; while (given < (S.plan ? 2 : 1) && this.carried() > (s.pillar.stage >= 3 ? 7 : 3)) { const id = Object.keys(s.inv).filter((i) => portionOf(i) >= 1).sort((a, b) => ITEMS[a].food.hunger - ITEMS[b].food.hunger)[0]; if (!id || !g.share(id, 1).ok) break; given++; } if (S.plan) this.talkAll(9); }
    if (this.up && s.pillar.stage === 4) this.rite('raising', ENCLOSURE); if (S.plan && !s.won && s.pillar.stage >= 3 && g.portions() < 11) { /* save food for the raising */ } else if (this.up && g.portions() >= 9) this.rite('feast', HEARTH);
    if (this.up && s.sips >= 3 && S.plan) this.rite('pour', KARAHAN); if (this.up && s.hour < 19.2 && s.hour > 17) { this.go(HEARTH, 3); this.tick((19.1 - s.hour) * HOUR, 'idle'); } this.rite('story', HEARTH, { card: 'c' + day });
    while (this.up && s.hour < S.bedtime && s.hour > 17 && s.vitals.energy > 20 && !S.plan) this.tick(20, 'idle'); if (this.up) this.bed();
  }
  /** autumn: wood into the store, meat and berries onto the drying frames */
  winterStore() {
    const s = this.s, g = this.g, want = this.S.plan ? 24 : 12; if (!this.up) return; if ((s.storage.wood || 0) + (s.inv.wood || 0) < want && s.hour < 15.5) { this.forage('wood', 9, 1.5); this.go(STATIONS.storage); if (s.inv.wood) g.store('wood', s.inv.wood); }
    if (this.up && this.S.plan && s.inv.meat_raw > 1) while (s.inv.meat_raw > 1) if (!this.make('dried_meat', STATIONS.hides)) break; if (this.up && this.S.plan && s.inv.hawthorn >= 4) this.make('dried_fruit', STATIONS.hides); if (this.up && s.hour > 13) { this.go(STATIONS.storage); for (const id of ['dried_meat', 'dried_fruit', 'almond', 'pistachio']) if (s.inv[id] > 2) g.store(id, s.inv[id] - 2); }
  }
  /** a cloak and footwear before the cold: hides from the hunt, or an exchange with the hide worker's work in the store */
  winterWear() {
    const s = this.s, g = this.g, get = (id, n) => { const k = Math.min(n - (s.inv[id] || 0), s.storage[id] || 0); if (k > 0) { this.go(STATIONS.storage); g.take(id, k); } return (s.inv[id] || 0) >= n; }; if (!this.up) return;
    if (!s.inv.cloak && !get('cloak', 1)) {
      if (!s.inv.awl && get('bone', 1)) this.make('awl'); if (!s.inv.scraper && get('flint', 1)) this.make('scraper', STATIONS.knap); let guard = 0; while (this.up && (s.inv.leather || 0) + (s.storage.leather || 0) < 2 && guard++ < 2 && get('hide_raw', 1) && get('fat', 1)) if (!this.make('leather', STATIONS.hides)) break;
      if (get('leather', 2) && get('tendon', 2)) this.make('cloak', STATIONS.hides);
    }
    if (!s.inv.sandals && get('fiber', 8)) { if (!s.inv.rope) this.make('rope'); this.make('sandals', STATIONS.weave); } for (const id of ['cloak', 'sandals']) if (this.season === 'winter' && s.inv[id] && !s.wear[id]) g.wearToggle(id);
  }
  /** the season is over: the rules let the weeks pass */
  turn() { const r = this.g.turnSeason(); if (!r.ok) return null; this.season = this.s.season; if (this.season === 'winter') for (const id of ['cloak', 'sandals']) if (this.s.inv[id] && !this.s.wear[id]) this.g.wearToggle(id); if (this.season === 'summer' && this.s.wear.cloak) this.g.wearToggle('cloak'); this.say(`--- ${r.from} -> ${r.to}: ready ${r.prep.tier}, short ${JSON.stringify(r.weeks.short)}`); return r; }
  eatWellLazy() { if (this.s.vitals.hunger < this.S.eatAt + 8) { this.eatFrom(50); if (this.s.vitals.hunger < this.S.eatAt) { this.stores(2); this.eatFrom(50); } } }
}

export function run(season, style, seed, days = 7, log = false) {
  const b = new Bot(season, style, seed, log); let guard = 0;
  while (b.up && b.s.day <= days && guard++ < days * 6) { const t = b.time(); b.day(); if (b.time() - t < 0.02) b.tick(20, 'idle'); }
  return { season, style, seed, alive: b.up, day: b.s.day, hour: b.s.hour, cause: b.s.over?.cause || null, low: b.low, hot: b.hot, win: b.win, did: b.did, friends: Object.values(b.s.community.rel).filter((x) => x >= 60).length, near: Object.values(b.s.community.rel).filter((x) => x >= 15).length, bond: b.s.vitals.bond, roof: b.roof || null, skills: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, b.s.skills[k]])), stage: b.s.pillar.stage, progress: b.s.pillar.progress };
}

/** a whole year from one season to the same again; turns = what every change of season found */
export function runYear(season, style, seed, seasons = 4, log = false) {
  const b = new Bot(season, style, seed, log), turns = []; b.years = true; let guard = 0;
  while (b.up && turns.length < seasons && guard++ < seasons * 60) { if (b.g.seasonStatus().ok) { const r = b.turn(); if (r) { turns.push({ to: r.to, ready: r.prep.tier, k: r.prep.k, short: r.weeks.short, helped: r.weeks.helped, vitals: r.weeks.vitals }); continue; } } const t = b.time(); b.day(); if (b.time() - t < 0.02) b.tick(20, 'idle'); }
  return { season, style, seed, alive: b.up, in: b.season, cause: b.s.over?.cause || null, turns, win: b.win, bond: b.s.vitals.bond, stage: b.s.pillar.stage, g: b.g };
}

const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
if (import.meta.url === `file://${process.argv[1]}`) {
  const o = { days: 7, seeds: 12 }; for (let i = 2; i < process.argv.length; i += 2) o[process.argv[i].slice(2)] = process.argv[i + 1];
  if (o.log) { const r = run(o.season || 'winter', o.style || 'careful', +(o.seed || 1), +o.days, true); console.log(r); process.exit(0); }
  if (o.year) {
    console.log(`one year, ${o.seeds} seeds. ready = median of 0..3, short = mean portions / logs missing\n\n| start | player | alive after a year | died in | ready for winter | short at winter | short at spring | health after winter | won |\n|---|---|---|---|---|---|---|---|---|`);
    for (const season of o.season ? [o.season] : SEASON_IDS) for (const style of o.style ? [o.style] : ['careless', 'average', 'careful']) {
      const R = []; for (let i = 1; i <= +o.seeds; i++) R.push(runYear(season, style, i)); const at = (to) => R.map((r) => r.turns.find((t) => t.to === to)).filter(Boolean), mean = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-'), w = at('winter'), p = at('spring'), dead = {}; for (const r of R) if (!r.alive) dead[r.in] = (dead[r.in] || 0) + 1;
      console.log(`| ${season} | ${style} | ${Math.round(100 * R.filter((r) => r.alive).length / R.length)}% | ${Object.entries(dead).map(([k, n]) => `${k} ${n}`).join(', ') || '-'} | ${med(w.map((t) => t.ready)) ?? '-'} | ${mean(w.map((t) => t.short.food))} / ${mean(w.map((t) => t.short.wood))} | ${mean(p.map((t) => t.short.food))} / ${mean(p.map((t) => t.short.wood))} | ${med(p.map((t) => t.vitals.health)) ?? '-'} | ${Math.round(100 * R.filter((r) => r.win).length / R.length)}% |`);
    }
    process.exit(0);
  }
  console.log(`${o.days} days, ${o.seeds} seeds. low = median of each run's lowest value\n`);
  console.log('| season | player | alive | median death | causes | low health | low hunger | low water | low energy | low warmth | peak warmth | won | median win day | bond | requests/swaps/jobs/lessons per run | snares set/caught, drives, house sessions | roofed | best skill |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const season of o.season ? [o.season] : SEASON_IDS) for (const style of o.style ? [o.style] : Object.keys(STYLES)) {
    const R = []; for (let i = 1; i <= +o.seeds; i++) R.push(run(season, style, i, +o.days)); const dead = R.filter((r) => !r.alive), w = R.filter((r) => r.win), c = {}; for (const r of dead) c[r.cause] = (c[r.cause] || 0) + 1; const L = (k) => Math.round(med(R.map((r) => r.low[k])));
    console.log(`| ${season} | ${style} | ${Math.round(100 * (R.length - dead.length) / R.length)}% | ${dead.length ? 'day ' + med(dead.map((r) => r.day + (r.hour - 5) / 24)).toFixed(1) : '-'} | ${Object.entries(c).map(([k, n]) => `${k} ${n}`).join(', ') || '-'} | ${L('health')} | ${L('hunger')} | ${L('water')} | ${L('energy')} | ${L('warmth')} | ${Math.round(med(R.map((r) => r.hot)))} | ${Math.round(100 * w.length / R.length)}% | ${w.length ? med(w.map((r) => r.win)) : '-'} | ${Math.round(med(R.map((r) => r.bond)))} | ${['requests', 'swaps', 'jobs', 'lessons'].map((k) => (R.reduce((a, r) => a + (r.did[k] || 0), 0) / R.length).toFixed(1)).join(' / ')} | ${['snares', 'snared', 'drives', 'sessions'].map((k) => (R.reduce((a, r) => a + (r.did[k] || 0), 0) / R.length).toFixed(1)).join(' / ')} | ${Math.round(100 * R.filter((r) => r.roof).length / R.length)}%${R.some((r) => r.roof) ? ' day ' + med(R.filter((r) => r.roof).map((r) => r.roof)) : ''} | ${Math.round(med(R.map((r) => Math.max(...Object.values(r.skills)))))} |`);
  }
}
