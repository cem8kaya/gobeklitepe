// Gobeklitepe - Anadolu : the rules of the game. Pure JavaScript, no three.js, no DOM. API: docs/MODULLER.md, "game API".
import { SEASONS } from '../data/seasons.js';
import { SITE_RITES, JOURNEY } from '../data/network.js';
import { QUALITY } from '../data/craftwork.js';
import { clamp } from '../core/rng.js';
import { rngNext } from './rng.js';
import { HOUR_SECONDS, phaseAt, stepClock } from './clock.js';
import { initWeather, stepWeather, computeWeather } from './weather.js';
import { stepVitals, stepBreath, checkWarnings, checkDeath, addVital } from './vitals.js';
import { stepFires, addFuel, kindle } from './fire.js';
import * as I from './inventory.js';
import * as C from './craft.js';
import * as Pl from './pillar.js';
import { ritualStatus, ritualFinish } from './rituals.js';
import * as Co from './community.js';
import * as Sk from './skills.js';
import * as Ho from './house.js';
import * as Hu from './hunt.js';
import * as Ne from './network.js';
import * as Jo from './journey.js';
import * as Ye from './year.js';
import { isAway, awayReason, fireState } from './place.js';
import { newDayTasks, noteAction, offerTask } from './tasks.js';
import { freshState, freshPriv, serialize, restore } from './save.js';
import { R, TOAST, DREAMS, NET } from './text.js';

export { HOUR_SECONDS, phaseAt } from './clock.js';
export { TASK_IDS, TASKS } from './tasks.js';
export { MOTIFS, PILLAR } from './pillar.js';
export { RITUAL_IDS } from './rituals.js';
export { portionOf } from './inventory.js';
export { HOUSE } from './house.js';

const STEP = 0.1;                     // longest simulation step in game hours
const IDLE = { moving: 'idle', working: false, heat: 0, shelter: 0, shade: 0, inWater: 0 };
const KIT = { hammerstone: 1, blade: 1, roasted_grain: 2, waterskin: 1, torch: 1, bow: 1 };
const GIFTS = { spring: 'roasted_grain', autumn: 'almond', summer: 'flatbread', winter: 'dried_meat' };

export function createGame({ season = 'spring', seed = 1, save = null, hourSeconds = HOUR_SECONDS } = {}) {
  if (!SEASONS[season]) season = 'spring';
  const old = save ? restore(save) : null;
  const state = old ? old.state : freshState(season, seed >>> 0), priv = old ? old.priv : freshPriv(seed >>> 0);
  const handlers = new Map(), env = { season: state.season, day: 1, hour: 0, cloud: 0, rain: 0, snowfall: 0, mist: 0, storm: 0, snow: 0, wet: 0, dry: 0, temp: 0, windX: 0, windZ: 0, abundance: { plants: SEASONS[state.season].plants, game: 1 } };

  // ---- the bag every rule file works on
  const g = {
    state, priv, act: IDLE, inv: null, skipping: false, asleep: false, far: false,   // far: home is being looked after while the player is somewhere else
    emit(type, data) { const l = handlers.get(type); if (l) for (const fn of [...l]) fn(data); },
    toast(text, kind = 'info', extra) { if (g.far) { if (kind === 'work' || kind === 'bond' || kind === 'good') Ne.keepNews(g, text, kind); return; } if (g.asleep) return; g.emit('toast', { tr: text.tr, en: text.en, kind, ...extra }); },
    note(kind, a, n) { noteAction(g, kind, a, n); }, offer(id) { offerTask(g, id); },
    /** could the player still join the rite of this place today? */
    riteToday() { return Object.keys(SITE_RITES).some((id) => SITE_RITES[id].site === state.site.id && state.site.rites[id]?.day !== state.day && Ne.tie(g, SITE_RITES[id].site).tier >= SITE_RITES[id].tier); },
    /** today's counters (work sessions, sharing, who was talked to, gifts) */
    today() { const d = priv.day; if (d.n !== state.day) { d.n = state.day; d.work = 0; d.shared = 0; d.water = 0; d.talked = []; d.gifts = {}; d.lean = {}; d.giftBond = 0; d.rites = 0; d.build = 0; } return d; },
    /** belonging grows quickly at first and slowly near the top; returns what was gained */
    addBond(raw, exact = false) { if (!(raw > 0)) return 0; const v = state.vitals, a = v.bond; v.bond = clamp(a + (exact ? raw : raw * 0.72 * (1.25 - a / 100)), 0, 100); return Math.round((v.bond - a) * 10) / 10; },
    learn(id) { if (!id || state.known.includes(id)) return { ok: !!id, fresh: false }; state.known.push(id); g.emit('card', { id }); return { ok: true, fresh: true }; },
    /** let hours pass at once (crafting, work, rest, rites, sleep). act fields default to where the player stands. */
    advance(hours, act, mode, until) {
      const a = { ...IDLE, heat: g.act.heat || 0, shelter: g.act.shelter || 0, shade: g.act.shade || 0 };
      for (const k in act) if (act[k] !== undefined) a[k] = act[k];
      const phase = state.phase, day = state.day; g.skipping = true; let left = hours, spent = 0;
      while (left > 1e-9 && !state.over) { const h = Math.min(STEP, left); step(h, a, mode); left -= h; spent += h; if (until && until(spent, a)) break; }
      g.skipping = false; state.vitals.breath = 100; state.winded = false;
      if (state.day !== day) g.emit('day', { day: state.day });
      if (state.journey) return spent;                                                           // no banners or warnings over the map of the road
      if (state.phase !== phase) g.emit('phase', { phase: state.phase, day: state.day });
      if (!g.asleep && !state.over) checkWarnings(g);
      return spent;
    },
  };
  g.inv = I.createInventory(g);

  // ---- one step of the world, h game hours (h <= STEP)
  const was = {};
  function step(h, act, mode) {
    if (state.over) return;
    if (stepClock(state, h) && !g.skipping) g.emit('day', { day: state.day });
    const phase = phaseAt(state.hour);
    if (phase !== state.phase) { state.phase = phase; if (phase === 'dawn') dawn(); if (!g.skipping) g.emit('phase', { phase, day: state.day }); }
    if (priv.hunt.meal) Hu.sharedMeal(g);
    stepWeather(g, h); g.far = isAway(g); stepFires(g, h); Co.stepCommunity(g); Ne.stepNetwork(g); g.far = false; if (mode === 'awake') I.stepTorch(g, h);
    if (state.journey) { const v = state.vitals; was.health = v.health; was.hunger = v.hunger; was.water = v.water; was.energy = v.energy; was.warmth = v.warmth; stepVitals(g, h, act, mode); Jo.hold(g, was, h); return; }   // nobody dies on the road
    stepVitals(g, h, act, mode);
    if (mode === 'rest' || (mode === 'awake' && act.moving === 'idle' && !act.working)) {
      if (state.phase === 'noon' && Math.max(act.shade || 0, act.shelter || 0) > 0.4) g.note('shade', null, h);
      if (state.phase === 'noon' && (act.heat || 0) > 0.3) g.note('warm', null, h);
    }
    if (mode === 'sleep' && act.bed !== false) g.note('sleep', 'home', h);
    checkDeath(g);
  }

  /** a new day begins at 05:00: tasks, the neighbours' small gifts, a little fading of what is not tended */
  function dawn() {
    const v = state.vitals, bond = v.bond, away = isAway(g), worn = state.wear.shell_necklace ? 0.6 : state.wear.necklace ? 0.7 : 1; g.far = away;
    const bad = Ye.dawnStore(g);                                       // what the night spoiled, before anybody brings something fresh
    v.bond = clamp(bond - Co.holdFade(g, (1.2 + bond * 0.02) * worn) * (away ? 0.6 : 1), 0, 100); Co.dawnCommunity(g); Hu.dawnSnares(g); if (!away) Ho.dawnHouse(g); Ne.dawnNetwork(g); Ye.dawnYear(g, bad); g.far = false;   // whoever is on a journey is missed at home
    newDayTasks(g); state.trough = Math.max(state.season === 'summer' ? 2 : 4, state.trough * 0.6);
    if (bond >= 30 && !away) { const id = GIFTS[state.season]; g.inv.storeAdd(id, (id === 'almond' ? 3 : 1) * (bond >= 55 ? 2 : 1)); if (state.season === 'winter') g.inv.storeAdd('wood', 2); priv.flags.gift = 1; }
    if (state.day >= 3 && bond >= 35 && !priv.flags.traveller) { priv.flags.traveller = 1; g.inv.storeAdd('obsidian', 1); }
  }
  /** the gift is noticed when awake, not in one's sleep */
  function morningNews() { if (isAway(g)) return; Ne.tellNews(g); const f = priv.flags; if (f.gift) { f.gift = 0; g.toast(TOAST.gift, 'bond'); } if (f.traveller === 1) { f.traveller = 2; g.toast(TOAST.traveller, 'bond'); } Co.communityNews(g); }

  function sleep(hours = 8, { place = 'home' } = {}) {
    if (state.over) return { ok: false, hours: 0, reason: R.over }; if (state.journey) return { ok: false, hours: 0, reason: NET.onRoad };
    const v = state.vitals, guest = isAway(g), home = place === 'home' || place === 'own', h = clamp(Number.isFinite(+hours) ? +hours : 8, 0.25, 12), was = { hunger: v.hunger > 0, water: v.water > 0 };
    const act = home ? { shelter: 1, shade: 1, heat: 0, comfort: guest ? 0.3 : Ho.homeComfort(g) } : { shelter: Math.max(0.4, g.act.shelter || 0), bed: false };
    const warmHome = () => { const f = fireState(g, 'home'); return f.lit ? 0.62 : 0.14 * f.ember; }; if (home) act.heat = warmHome();
    let woke = null, last = v.warmth; const floor = Math.min(v.health, 6);
    g.asleep = true;
    const spent = g.advance(h, act, 'sleep', (t, a) => {
      if (home) a.heat = warmHome();
      if (t >= 0.5 && v.warmth < 15 && v.warmth < last) woke = 'cold'; last = v.warmth;
      if (was.water && v.water <= 0) woke = 'water'; else if (was.hunger && v.hunger <= 0) woke = 'hunger';
      if (home && t >= 1 && v.health < 20 && (v.warmth < 14 || v.water <= 0 || v.hunger <= 0)) woke ??= v.warmth < 14 ? 'cold' : v.water <= 0 ? 'water' : 'hunger';
      if (!home) { if (v.health < floor) v.health = floor; return v.energy > 45; }   // whoever covered you also watches over you
      return !!woke;
    });
    g.asleep = false; state.stats.slept += spent; state.wear.ochre = false;
    const out = { ok: true, hours: Math.round(spent * 100) / 100, woke };
    if (state.over) return out;
    if (woke) g.toast(woke === 'cold' ? TOAST.wokeCold : woke === 'water' ? TOAST.wokeThirst : TOAST.wokeHunger, 'warn');
    morningNews(); checkWarnings(g);
    const rite = Object.values(state.rituals).some((r) => r.lastDay && state.day - r.lastDay <= 1);
    if (home && !woke && spent >= 5 && rngNext(priv.rng, 'night') < (rite ? 0.75 : 0.35)) out.dream = { ...DREAMS[Math.floor(rngNext(priv.rng, 'night') * DREAMS.length)] };
    return out;
  }
  function rest(hours = 1) {
    if (state.over) return { ok: false, hours: 0, reason: R.over }; if (state.journey) return { ok: false, hours: 0, reason: NET.onRoad };
    const spent = g.advance(clamp(Number.isFinite(+hours) ? +hours : 1, 0.1, 4), {}, 'rest'); morningNews(); return { ok: true, hours: Math.round(spent * 100) / 100 };
  }
  /** at 0 energy the body gives up where it stands */
  function collapse() {
    g.toast(TOAST.collapse, 'warn'); state.vitals.health = Math.max(Math.min(state.vitals.health, 6), state.vitals.health - 6);
    const r = sleep(5, { place: 'ground' }); state.vitals.energy = Math.max(state.vitals.energy, 18); g.emit('collapse', { hours: r.hours });
  }

  /** house, quarry and drive hunt belong to the home village */
  const atHome = (fn, extra) => (...a) => (isAway(g) && !state.over ? { ok: false, ...(typeof extra === 'function' ? extra(fn(...a)) : extra), reason: awayReason(g) } : fn(...a));

  const game = {
    state,
    tick(dtSec, act) {
      if (state.journey || state.over || !(dtSec > 0) || !Number.isFinite(dtSec)) return;
      const a = act || IDLE, H = dtSec / hourSeconds, n = Math.max(1, Math.ceil(H / STEP)); g.act = a;
      for (let i = 0; i < n && !state.over; i++) step(H / n, a, 'awake');
      if (state.over) return;
      stepBreath(g, dtSec, a); if (priv.flags.gift || priv.flags.traveller === 1 || priv.community.news.length || state.network.news.length) morningNews(); checkWarnings(g);
      if (state.vitals.energy <= 0) collapse();
    },
    /** the same object every call: copy it if you need to keep it */
    env() {
      const w = state.weather; env.season = state.season; env.day = state.day; env.hour = state.hour; env.cloud = w.cloud; env.rain = w.rain; env.snowfall = w.snowfall; env.mist = w.mist; env.storm = w.storm; env.snow = w.snow; env.wet = w.wet; env.dry = w.dry; env.temp = w.temp; env.windX = w.windX; env.windZ = w.windZ;
      env.abundance.plants = SEASONS[state.season].plants; env.abundance.game = SEASONS[state.season].game * (1 - 0.4 * w.storm); return env;
    },
    on(type, fn) { if (!handlers.has(type)) handlers.set(type, new Set()); handlers.get(type).add(fn); return () => handlers.get(type).delete(fn); },

    gather: (item, plant) => C.gather(g, item, plant), mine: (item) => C.mine(g, item), butcher: (species) => C.butcher(g, species),
    drink: (from) => I.drink(g, from), fillSkin: () => I.fillSkin(g), eat: (id) => I.eat(g, id), equip: (id) => I.equip(g, id), wearToggle: (id) => I.wearToggle(g, id),
    drop: (id, n) => I.drop(g, id, n), store: (id, n) => I.store(g, id, n), take: (id, n) => I.take(g, id, n), share: (id, n) => I.share(g, id, n), portions: () => g.inv.portions(),
    recipesAt: (station) => C.recipesAt(g, station), craft: (id, quality) => C.craft(g, id, quality),
    addFuel: (where) => addFuel(g, where), kindle: (where) => kindle(g, where), sleep, rest,

    shoot() {
      if (state.over) return { ok: false, reason: R.over }; if (state.hand !== 'bow') return { ok: false, reason: R.noBow }; if (!g.inv.has('arrow')) return { ok: false, reason: R.noArrow };
      const bow = Sk.powerOf(g, 'bow'), grade = g.inv.useBest('arrow'), damage = Math.round(34 * (bow + QUALITY[grade].power) / 2); priv.shot.push(grade); if (priv.shot.length > 12) priv.shot.shift();
      g.inv.wearTool('bow', 1); state.stats.shots++; Sk.grow(g, 'hunt', 0.5, 0.08); return { ok: true, damage, grade };
    },
    /** arrows survive about three times in four */
    recoverArrow() { const grade = priv.shot.shift() ?? 1; if (rngNext(priv.rng, 'loot') < 0.75) { g.inv.add('arrow', 1, { grades: [grade] }); return { ok: true, got: { arrow: 1 } }; } g.toast(R.arrowBroke, 'info'); return { ok: false, got: {}, reason: R.arrowBroke }; },
    spearHit() { if (state.hand !== 'spear') return { ok: false, damage: 0, reason: R.noSpear }; const damage = Math.round(44 * Sk.powerOf(g, 'spear')); g.inv.wearTool('spear', 1); addVital(g, 'energy', -0.6); Sk.grow(g, 'hunt', 0.6, 0.15); return { ok: true, damage }; },
    hurt(amount, cause = 'injury') {
      if (state.over || !(amount > 0)) return { ok: false }; const c = ['hunger', 'thirst', 'cold', 'heat', 'exhaustion', 'injury'].includes(cause) ? cause : 'animal', n = amount * (state.wear.cloak && c === 'animal' ? 0.88 : 1);
      state.vitals.health = Math.max(0, state.vitals.health - n); priv.dmg[c] = (priv.dmg[c] || 0) + n * 1.5; if (state.journey) state.vitals.health = Math.max(JOURNEY.minHealth, state.vitals.health); else if (!checkDeath(g)) checkWarnings(g); return { ok: true, health: state.vitals.health };
    },

    pillarWork: (quality) => Pl.pillarWork(g, quality), setMotif: (id) => Pl.setMotif(g, id), pillarNeeds: () => Pl.pillarNeeds(g),
    ritualStatus: (id) => ritualStatus(g, id), ritualFinish: (id, score, extra) => ritualFinish(g, id, score, extra),
    talk(npcId) { if (state.over || !npcId) return { ok: false, bond: 0 }; const gone = Co.notHere(g, npcId); if (gone) return { ok: false, bond: 0, rel: 0, first: false, reason: gone }; const d = g.today(); if (d.talked.includes(npcId)) return { ok: true, bond: 0, rel: 0, first: false }; d.talked.push(npcId); state.stats.talks++; const bond = g.addBond(Math.max(0.4, 1.4 - d.talked.length * 0.15)); return { ok: true, bond, ...Co.onTalk(g, npcId) }; },
    // v0.2, docs/MODULLER.md
    relation: (npc) => Co.relation(g, npc), barterView: (npc) => Co.barterView(g, npc), barterMood: (npc, give, get) => Co.barterMood(g, npc, give, get), barter: (npc, give, get) => Co.barter(g, npc, give, get),
    requestOf: (npc) => Co.requestOf(g, npc), requests: () => Co.requests(g), fulfil: (id) => Co.fulfil(g, id), jobsFor: (npc) => Co.jobsFor(g, npc), assignJob: (npc, job) => Co.assignJob(g, npc, job), helperSlots: () => Co.helperSlots(g),
    lessonsFor: (child) => Co.lessonsFor(g, child), teach: (child, lesson, score) => Co.teach(g, child, lesson, score), perks: () => Co.perks(g),
    // v0.3, docs/MODULLER.md
    skill: (id) => Sk.skillView(g, id), aim: () => Sk.aim(g), setDesign: (design, opt) => Sk.setDesign(g, design, opt),
    houseStart: atHome((plot, shape) => Ho.houseStart(g, plot, shape)), houseNeeds: atHome(() => Ho.houseNeeds(g), (r) => ({ ...r, ok: false })), houseDeliver: atHome((id, n) => Ho.houseDeliver(g, id, n), { given: 0 }), houseWork: atHome((quality) => Ho.houseWork(g, quality), { stage: -1, work: 0, finished: false }), houseFurnish: atHome((id) => Ho.houseFurnish(g, id)),
    snareSet: (x, z, cover) => Hu.snareSet(g, x, z, cover), snareTake: (id) => Hu.snareTake(g, id), driveStatus: () => Hu.driveStatus(g), driveStart: () => Hu.driveStart(g), driveFinish: (r) => Hu.driveFinish(g, r || {}),
    // v0.4, docs/MODULLER.md
    places: () => Ne.places(g), tie: (site) => Ne.tie(g, site), fireState: (where) => fireState(g, where), guests: () => Ne.guests(g), present: (npc) => Ne.present(g, npc),
    hostMeal: () => Ne.hostMeal(g), mealStatus: () => Ne.mealStatus(g), siteRite: (id) => Ne.siteRite(g, id), siteRiteDone: (id, score) => Ne.siteRiteDone(g, id, score),
    journeyStatus: (to, opt) => Jo.journeyStatus(g, to, opt), journeyStart: (to, opt) => Jo.journeyStart(g, to, opt), journeyStep: () => Jo.journeyStep(g), journeyChoose: (choice, score) => Jo.journeyChoose(g, choice, score), journeyArrive: () => Jo.journeyArrive(g),
    // v0.5, docs/MODULLER.md
    seasonStatus: () => Ye.seasonView(g), turnSeason: () => Ye.turnSeason(g), prep: () => Ye.prepView(g), heirs: () => Ye.heirs(g), passOn: (child) => Ye.passOn(g, child), deeds: () => Ye.deeds(g),
    trial: () => Ye.trialView(g), trialWork: (score) => Ye.trialWork(g, score),
    learn: (cardId) => g.learn(cardId),
    serialize: () => serialize(g),
  };

  if (old) { g.inv.recalc(); if (old.v < 3) g.inv.markAll(); Co.openCommunity(g); if (priv.weather && state.weather) computeWeather(g); else initWeather(g); if (!state.tasks.length && old.v < 4) newDayTasks(g); } else {
    initWeather(g);
    const winter = state.season === 'winter'; for (const id in KIT) g.inv.add(id, KIT[id], { q: id === 'bow' ? 0.2 : 0.67 });
    g.inv.add('arrow', winter ? 8 : 6); state.sips = 2; if (winter) { g.inv.add('cloak', 1); state.wear.cloak = true; g.inv.add('sandals', 1); state.wear.sandals = true; }
    g.inv.recalc(); Co.openCommunity(g); newDayTasks(g);
  }
  return game;
}
