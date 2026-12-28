// Fresh state, serialize, restore. Everything that matters lives in two plain objects: state (public) and priv (internal).
import { SEASONS } from '../data/seasons.js';
import { freshCommunity, freshCommunityPriv } from './community.js';
import { freshSite, freshNetwork, freshNetworkPriv } from './network.js';
import { freshRoad } from './journey.js';
import { freshYear, freshYearPriv, adoptYear, adoptStone } from './year.js';
import { SITE_IDS } from '../data/network.js';
import { SKILLS } from '../data/craftwork.js';
import { START_HOUR, phaseAt } from './clock.js';

export const SAVE_VERSION = 5; // 1 = v0.1, before the community; 2 = v0.2, before skills, houses and snares; 3 = v0.3, before the other settlements; 4 = v0.4, before the seasons turned; all still load
const clone = (o) => JSON.parse(JSON.stringify(o));

const STORAGE = {
  spring: { roasted_grain: 2, einkorn: 4, wood: 6, fiber: 4, stick: 2, flint: 1 },
  autumn: { almond: 6, lentil: 3, barley: 4, wood: 6, fiber: 4, stick: 2, flint: 1 },
  summer: { dried_meat: 2, einkorn: 8, wood: 4, fiber: 6, stick: 2, flint: 1 },
  winter: { dried_meat: 2, roasted_grain: 2, almond: 4, wood: 10, fiber: 6, stick: 3, flint: 2, hide_raw: 1, fat: 1, tendon: 2 },
};

export function freshState(season, seed) {
  const winter = season === 'winter';
  return {
    season, seed, day: 1, hour: START_HOUR, phase: phaseAt(START_HOUR),
    vitals: { health: 100, hunger: winter ? 68 : 72, water: 62, energy: 90, breath: 100, warmth: winter ? 44 : 49, bond: 20 },
    inv: {}, dur: {}, sips: 0, skinCap: 5, load: 0, cap: 16, hand: null,
    wear: { cloak: false, sandals: false, sunhat: false, necklace: false, shell_necklace: false, ochre: false },
    hearth: { fuel: 0.15, lit: false, ember: 0.5 }, home: { fuel: winter ? 0.25 : 0, lit: false, ember: winter ? 0.4 : 0 },
    trough: 4, storage: { ...STORAGE[season] }, torch: 4,
    pillar: { stage: 0, progress: 0, motif: null }, raised: [],   // raised: the stones of earlier generations, see data/kin.js
    rituals: Object.fromEntries(['story', 'ancestors', 'pour', 'feast', 'raising'].map((id) => [id, { lastDay: 0, best: 0, count: 0 }])),
    tasks: [], known: [], buffs: { calm: 0, vision: 0 }, vision: false, winded: false, feels: SEASONS[season].dayTemp,
    community: freshCommunity(seed),
    skills: Object.fromEntries(Object.keys(SKILLS).map((id) => [id, 0])), quality: {}, design: null, house: null, snares: [],
    site: freshSite(), network: freshNetwork(), journey: null, year: freshYear(season), trial: null,
    stats: { gathered: 0, hunted: 0, crafted: 0, eaten: 0, drunk: 0, shots: 0, fires: 0, tasks: 0, rituals: 0, work: 0, shared: 0, talks: 0, slept: 0, gifts: 0, swaps: 0, requests: 0, jobs: 0, lessons: 0, houses: 0, snares: 0, drives: 0, journeys: 0, siteRites: 0, visitors: 0 }, hunts: {},
    over: null, won: false, weather: null,
  };
}

export function freshPriv(seed) {
  return {
    seed, rng: { loot: (seed ^ 0x51ab3d) >>> 0, weather: (Math.imul(seed + 11, 2654435761) ^ 0x9e37) >>> 0, night: (Math.imul(seed + 5, 40503) ^ 0x77f1) >>> 0, people: (Math.imul(seed + 17, 48271) ^ 0x3c6e) >>> 0, wild: (Math.imul(seed + 29, 69621) ^ 0x1d2b) >>> 0, road: (Math.imul(seed + 41, 16807) ^ 0x5b93) >>> 0, net: (Math.imul(seed + 53, 39373) ^ 0x2e77) >>> 0, year: (Math.imul(seed + 61, 26699) ^ 0x4a1f) >>> 0 },
    weather: null, bodyWet: 0, dmg: {}, warned: {}, flags: {}, day: { n: 0, work: 0, shared: 0, water: 0, talked: [], gifts: {}, lean: {}, giftBond: 0, rites: 0, build: 0 }, taskDay: 1, timed: {}, tools: {}, stored: {}, grades: {}, storedGrades: {}, shot: [], hunt: { seq: 0, last: 0, on: false, helpers: [], t0: 0, meal: false }, community: freshCommunityPriv(), network: freshNetworkPriv(), road: freshRoad(), year: freshYearPriv(),
  };
}

export function serialize(g) {
  return { v: SAVE_VERSION, seed: g.priv.seed, season: g.state.season, state: clone(g.state), priv: clone(g.priv) };
}

/** older or partial saves are filled from a fresh game */
function fill(target, saved) {
  for (const k in saved) {
    const a = target[k], b = saved[k];
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b) && !['inv', 'dur', 'storage', 'tools', 'stored', 'grades', 'storedGrades', 'quality', 'dmg', 'warned', 'flags', 'hunts', 'timed', 'base'].includes(k)) fill(a, b); else target[k] = b;
  }
  return target;
}
export function restore(save) {
  const s = clone(save), season = SEASONS[s.season] ? s.season : SEASONS[s.state?.season] ? s.state.season : 'spring', seed = (s.seed ?? s.state?.seed ?? 1) >>> 0;
  const out = { v: +s.v || 1, state: fill(freshState(season, seed), s.state || {}), priv: fill(freshPriv(seed), s.priv || {}) }, at = out.state.site;
  if (!s.state?.year) adoptYear(out.state, out.priv); if (!s.state?.raised) adoptStone(out.state);
  // a save made on the way (main writes one just before the first step) starts again from the place of departure
  if (out.state.journey) { out.state.journey = null; out.priv.road = freshRoad(); }
  if (at.id !== 'home' && !SITE_IDS.includes(at.id)) Object.assign(at, freshSite()); if (at.id === 'home') at.companion = null;
  return out;
}
