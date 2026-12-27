// Body model. All rates are per GAME hour unless they say "per second".
import { SEASONS } from '../data/seasons.js';
import { ITEMS } from '../data/items.js';
import { clamp, lerp } from '../core/rng.js';
import { sunDirection } from '../core/astro.js';
import { QUALITY } from '../data/craftwork.js';
import { TOAST, OVER } from './text.js';
import { hard } from './year.js';

export const RATES = {
  hunger: 3.35, water: 4.3, energy: 2.35,           // idle-to-walking day, before season multipliers
  sleepEnergy: 9.5, restEnergy: 8,                  // gained while sleeping / resting
  run: 7.5, breath: 12,                             // breath per real second: lost running, regained standing
  heal: 3.2,                                        // health regained when well kept
  starve: 6, thirst: 8.5, cold: 15, heat: 10,       // health lost at the extreme end
};
const COLD = 21;                                    // warmth below this costs health, a little at first
const ACT = { // multipliers: hunger, water, energy
  idle: [0.85, 0.85, 0.6], sneak: [1, 1, 1], walk: [1.05, 1.1, 1.1], run: [1.9, 2.4, 3.0],
};
export const WARN = { low: 28, critical: 11, rearm: 9, hot: 80, hotCritical: 91, hotRearm: 74 };

const wearSum = (s, key) => { let n = 0; for (const id in s.wear) if (s.wear[id] && ITEMS[id]?.wear?.[key]) { const x = ITEMS[id].wear[key]; n += x > 0 ? x * QUALITY[s.quality[id] ?? 1].power : x; } return n; };

const FEEL = { t: 0, eq: 50, sun: 0 };              // reused, tick runs every frame
/** what the air feels like (C) and where warmth would settle (0..100) if nothing changed */
export function feel(g, act, mode) {
  const s = g.state, w = s.weather, shelter = clamp(act.shelter || 0), shade = Math.max(clamp(act.shade || 0), shelter), heat = clamp(act.heat || 0);
  const out = 1 - shelter * 0.92, wet = g.priv.bodyWet;
  const alt = Math.max(0, sunDirection(s.hour, s.season)[1]);
  let t = lerp(w.temp, 17, (w.temp < 10 ? 0.2 : 0.38) * shelter);         // earth-sunk rooms soften both extremes, stone walls alone do not beat frost
  const sun = alt * (1 - 0.85 * w.cloud) * (1 - shade);
  t += 9 * sun;
  if (w.temp > 26) t -= 3.5 * shade * (1 - w.cloud * 0.5);              // shade is noticeably cooler
  t -= (t < 20 ? 0.5 : 0.18) * w.windSpeed * out;
  t -= (t < 24 ? 8 : 6) * wet;
  t += mode === 'sleep' ? 2 + 4 * (act.comfort || 0) : act.moving === 'run' ? 7 : act.moving === 'walk' ? 2.5 : act.working ? 3.5 : act.moving === 'sneak' ? 1.5 : 0;
  if (heat > 0) t += 25 * heat * (t < 22 ? 1 : 0.35);                   // people step back from a fire when it is warm
  let eq = 50;
  if (t < 17) { const f = Math.max(0, 5 - t); eq = Math.min(54, 50 + (t - 17) * 2.3 - 0.12 * f * f + wearSum(s, 'cold') * (mode === 'sleep' ? 0.6 : 1)); }
  else if (t > 27) eq = 50 + (t - 27) * 1.75 - Math.max(0, wearSum(s, 'heat')) * clamp(sun * 1.4 + 0.15) - Math.min(0, wearSum(s, 'heat'));
  else eq = 50 + (t - 22) * 0.6;
  if (heat > 0.3 && t < 24) eq = Math.max(eq, 40 + 16 * heat);
  FEEL.t = t; FEEL.eq = clamp(eq, 0, 100); FEEL.sun = sun; return FEEL;
}

function damage(g, cause, amount) { g.state.vitals.health -= amount; g.priv.dmg[cause] = (g.priv.dmg[cause] || 0) + amount; }

/** advance the body by h hours. mode: 'awake' | 'work' | 'rest' | 'sleep' */
export function stepVitals(g, h, act, mode) {
  const s = g.state, v = s.vitals, D = SEASONS[s.season].drain, tough = hard(s), asleep = mode === 'sleep', resting = mode === 'rest';
  const m = ACT[act.moving] || ACT.idle, work = act.working || mode === 'work' ? 1.25 : 1, burn = act.toil ? 1.2 : 1; // act.toil: energy per hour on a journey, a day-long march under a load
  const calm = s.buffs.calm > 0 ? 0.84 : 1;
  const F = feel(g, act, mode);
  s.feels = F.t;
  // wet clothes
  const pour = s.weather.rain * (1 - clamp((act.shelter || 0) * 1.1)) * 0.9 + s.weather.snowfall * (1 - clamp(act.shelter || 0)) * 0.25 + (act.inWater || 0) * 6;
  g.priv.bodyWet = clamp(g.priv.bodyWet + (pour * (s.wear.cloak ? 0.6 : 1) - g.priv.bodyWet * (0.35 + 1.8 * (act.heat || 0) + Math.max(0, F.t - 10) * 0.03)) * h);
  // hunger, water, energy
  const chill = F.t < 6 ? Math.min(0.35, (6 - F.t) * 0.022) : 0, sweat = F.t > 27 ? Math.min(1.1, (F.t - 27) * 0.048) : 0;
  v.hunger -= RATES.hunger * D.hunger * tough * calm * (asleep ? 0.42 : resting ? 0.7 : m[0] * work * burn) * (1 + chill) * h;
  v.water -= RATES.water * D.water * tough * calm * (asleep ? 0.4 : resting ? 0.65 : m[1] * work) * (1 + sweat) * h;
  if (asleep) v.energy += RATES.sleepEnergy * (1 + 0.2 * (act.comfort || 0)) * (act.bed === false ? 0.6 : 1) * (s.vitals.bond >= 40 ? 1.1 : 1) * (act.bed !== false && (act.heat || 0) > 0.3 ? 1.1 : 1) * (v.warmth < 25 || v.hunger < 8 ? 0.7 : 1) * h;
  else if (resting) v.energy += RATES.restEnergy * (F.sun > 0.45 && F.t > 30 ? 0.35 : 1) * h;
  else v.energy -= (act.toil || RATES.energy * m[2]) * D.energy * tough * calm * work * (v.warmth > 72 || v.warmth < 28 ? 1.25 : 1) * (v.hunger < 12 || v.water < 12 ? 1.25 : 1) * h;
  // warmth drifts toward its balance; fire and shade bring it back faster than the weather takes it away
  const toward = Math.abs(F.eq - 50) < Math.abs(v.warmth - 50) || (v.warmth - 50) * (F.eq - 50) < 0;
  const tau = toward ? ((act.heat || 0) > 0.3 ? 0.35 : 0.7) : asleep ? 2.2 : 1.7;
  v.warmth += (F.eq - v.warmth) * (1 - Math.exp(-h / tau));
  v.hunger = clamp(v.hunger, 0, 100); v.water = clamp(v.water, 0, 100); v.energy = clamp(v.energy, 0, 100); v.warmth = clamp(v.warmth, 0, 100);
  // health
  for (const k in g.priv.dmg) { g.priv.dmg[k] *= Math.exp(-h / 10); }
  const still = asleep ? 0.5 : 1;                                       // a sleeping body spends itself more slowly
  if (v.hunger <= 0) damage(g, 'hunger', RATES.starve * still * h);
  if (v.water <= 0) damage(g, 'thirst', RATES.thirst * still * h);
  if (v.warmth < COLD) damage(g, 'cold', RATES.cold * ((COLD - v.warmth) / COLD) * h);
  if (v.warmth > 86) damage(g, 'heat', RATES.heat * ((v.warmth - 86) / 14) * h);
  if (v.energy <= 0) damage(g, 'exhaustion', 1.5 * h);
  if (v.hunger > 30 && v.water > 30 && v.energy > 15 && v.warmth > 24 && v.warmth < 82)
    v.health += RATES.heal * (asleep ? 1.8 : resting ? 1.4 : 1) * clamp((Math.min(v.hunger, v.water) - 20) / 50, 0.3, 1) * h;
  v.health = Math.min(100, v.health);
  if (s.buffs.calm > 0) s.buffs.calm = Math.max(0, s.buffs.calm - h);
  if (s.buffs.vision > 0) s.buffs.vision = Math.max(0, s.buffs.vision - h);
  s.vision = s.buffs.vision > 0;
}

/** breath works in real seconds so a sprint feels the same whatever the clock speed */
export function stepBreath(g, dt, act) {
  const s = g.state, v = s.vitals;
  if (act.moving === 'run') v.breath -= RATES.run * (v.energy < 25 ? 1.35 : 1) * (v.warmth > 78 ? 1.2 : 1) * dt;
  else v.breath += RATES.breath * (act.moving === 'idle' ? 1 : act.moving === 'sneak' ? 0.8 : 0.62) * (v.energy < 30 ? lerp(0.4, 1, v.energy / 30) : 1) * dt;
  v.breath = clamp(v.breath, 0, 100);
  if (v.breath <= 0) s.winded = true; else if (s.winded && v.breath > 28) s.winded = false;
}

/** 'warn' events with hysteresis: each level fires once and re-arms only after a real recovery */
function raise(g, key, level) {
  const armed = g.priv.warned; if ((armed[key] || 0) >= level) return;
  armed[key] = level;
  g.emit('warn', { vital: key === 'cold' || key === 'heat' ? 'warmth' : key, kind: key, level: level === 2 ? 'critical' : 'low' });
  g.toast(TOAST.warn[key][level - 1], 'warn');
}
function watch(g, key, x, a, b) {
  const armed = g.priv.warned; if (x < b) raise(g, key, 2); else if (x < a) raise(g, key, 1);
  if (x > a + WARN.rearm) armed[key] = 0; else if (x > b + WARN.rearm && armed[key] === 2) armed[key] = 1;
}
export function checkWarnings(g) {
  const v = g.state.vitals;
  watch(g, 'hunger', v.hunger, WARN.low, WARN.critical); watch(g, 'water', v.water, WARN.low, WARN.critical); watch(g, 'energy', v.energy, 22, 8); watch(g, 'health', v.health, 40, 18); watch(g, 'cold', v.warmth, 28, 14);
  if (v.warmth > WARN.hotCritical) raise(g, 'heat', 2); else if (v.warmth > WARN.hot) raise(g, 'heat', 1); else if (v.warmth < WARN.hotRearm) g.priv.warned.heat = 0;
}

export function checkDeath(g) {
  const s = g.state; if (s.over || s.vitals.health > 0) return false;
  s.vitals.health = 0;
  let cause = 'exhaustion', best = 0; for (const k in g.priv.dmg) if (g.priv.dmg[k] > best) { best = g.priv.dmg[k]; cause = k; }
  s.over = { cause, day: s.day, hour: s.hour, tr: OVER[cause].tr, en: OVER[cause].en };
  g.emit('over', { cause, tr: OVER[cause].tr, en: OVER[cause].en });
  return true;
}

export function addVital(g, key, n) { const v = g.state.vitals; v[key] = clamp(v[key] + n, 0, 100); }
