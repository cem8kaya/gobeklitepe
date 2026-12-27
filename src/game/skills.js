// v0.3 "Usta eller": practice makes the hand. Skills grow with the fitting work; the grade of a tool follows score and skill.
import { SKILLS, SKILL_TIERS, skillTier, QUALITY, QUALITY_ITEMS, KNAP_FOR } from '../data/craftwork.js';
import { clamp } from '../core/rng.js';
import { cleanDesign } from '../arch/design.js';
import { rngNext } from './rng.js';
import { R, HANDS } from './text.js';

/** recipe -> [skill, how much of a full lesson it is] */
export const RECIPE_SKILL = {
  hammerstone: ['knap', 0.5], blade: ['knap', 1], obsidian_blade: ['knap', 1], scraper: ['knap', 1], arrows: ['knap', 1], spear: ['knap', 1], bow: ['knap', 0.7], awl: ['knap', 0.4], beads: ['carve', 0.5],
  leather: ['hide', 1], waterskin: ['hide', 1], cloak: ['hide', 1.2], dried_meat: ['hide', 0.15],
  rope: ['weave', 0.35], snare: ['weave', 0.35], basket: ['weave', 1], sunhat: ['weave', 0.8], sandals: ['weave', 0.8],
};
/** what each tier brings (index = tier) */
export const TIER = {
  shatter: [0.15, 0.1, 0.05, 0], spare: [0, 0.08, 0.15, 0.22],   // knap: below this score the flint is lost; chance that the core gives one more piece
  time: [1, 0.92, 0.84, 0.75],                                   // hide, weave: hours
  build: [1, 1.1, 1.2, 1.3], carve: [1, 1.06, 1.12, 1.18],       // work per session
  meat: [0, 0.05, 0.1, 0.15],                                    // hunt: more of the animal is used
};
export const valueOf = (g, id) => g.state.skills[id] || 0;
export const tierIn = (g, id) => skillTier(valueOf(g, id));
/** next = the way to the next tier, 0..1 */
export function skillView(g, id) {
  if (!SKILLS[id]) return { value: 0, tier: 0, next: 0 }; const value = Math.round(valueOf(g, id) * 10) / 10, tier = tierIn(g, id), a = SKILL_TIERS[tier].min, b = SKILL_TIERS[tier + 1]?.min;
  return { value, tier, next: b ? clamp((valueOf(g, id) - a) / (b - a)) : 1 };
}
/** about 5 good pieces to a practised hand, 15 to a skilled one, 45 to mastery */
export function grow(g, id, score = 0.6, weight = 1) {
  const S = g.state.skills, a = S[id] || 0, t = skillTier(a), q = clamp(Number.isFinite(score) ? score : 0.6);
  S[id] = Math.min(100, Math.round((a + weight * (1.4 + 3.4 * q) * Math.pow(1 - a / 110, 1.2)) * 100) / 100);
  const tier = skillTier(S[id]); if (tier > t) { g.emit('skill', { id, tier }); g.toast(HANDS.skillUp(id, tier), 'good'); }
}

// ---- grades ----
const GRADED = new Set(QUALITY_ITEMS);
export const isGraded = (id) => GRADED.has(id);
/** a beginner reaches the fine grade only with a near-perfect score; a master even on an ordinary day */
export const gradeFor = (score, skill) => (score >= 0.95 - 0.0028 * skill ? 2 : score < 0.45 - 0.003 * skill ? 0 : 1);
/** work without a mini-game is as good as the practised hand */
export const handScore = (g, recipe, q, skill) => (recipe.mini || KNAP_FOR[recipe.id] ? q : clamp(q + 0.004 * skill + (rngNext(g.priv.rng, 'loot') - 0.5) * 0.08));
export const lifeOf = (grade) => QUALITY[grade]?.life ?? 1;
/** damage / yield factor of the piece in use */
export const powerOf = (g, id) => QUALITY[g.state.quality[id] ?? 1].power;
/** n things with a fine or rough edge: 4 -> 4.8 -> 4 or 5. Never less than one; a sound tool never rolls */
export function scaled(g, n, k) { if (k === 1) return n; const x = n * k, f = Math.floor(x + 1e-9); return Math.max(1, f + (rngNext(g.priv.rng, 'loot') < x - f ? 1 : 0)); }

/** how steady the bow is held, 0..1 */
export function aim(g) {
  const s = g.state, v = s.vitals, low = (x, at, k) => (x < at ? k * (1 - x / at) : 0);
  return clamp(0.35 + 0.0055 * valueOf(g, 'hunt') + 0.07 * ((s.quality.bow ?? 1) - 1) + (s.buffs.calm > 0 ? 0.05 : 0) - low(v.energy, 30, 0.2) - low(v.warmth, 28, 0.15) - low(v.breath, 45, 0.2));
}

// ---- the player's own relief ----
/** opt.pillar === false keeps it for the slab at home only */
export function setDesign(g, design, opt = {}) {
  const s = g.state, p = s.pillar, locked = p.stage > 3 || (p.stage === 3 && p.progress > 0); if (s.over) return { ok: false, reason: R.over };
  if (p.motif === 'own' && locked) return { ok: false, reason: HANDS.designLocked };
  if (design == null) { s.design = null; if (p.motif === 'own') p.motif = null; return { ok: true, design: null, motif: p.motif }; }
  const d = cleanDesign(design); if (!d) return { ok: false, reason: HANDS.designEmpty };
  s.design = d; if (!locked && opt?.pillar !== false) p.motif = 'own'; return { ok: true, design: d, motif: p.motif };
}
