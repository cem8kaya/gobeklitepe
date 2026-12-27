// What the interface knows about skilled hands: skills, grades, the house, scores of the hand work. No DOM; reads the rules defensively.
import { HOUSE_FURNITURE, HOUSE_SHAPES, HOUSE_STAGES, KNAP_FOR, KNAP_STEPS, QUALITY, QUALITY_ITEMS, SKILLS, SKILL_TIERS, skillTier } from '../data/craftwork.js';
import { PLOTS } from '../world/layout.js';
import { ITEMS } from '../data/items.js';
import { gradeFor as ruleGrade } from '../game/skills.js';
import * as Content from '../data/content.js';
import { L, SAY_HANDS, pick, t } from './strings.js';

export { HOUSE_FURNITURE, HOUSE_SHAPES, HOUSE_STAGES, KNAP_FOR, PLOTS, QUALITY, SKILLS };
const call = (game, f, ...a) => { try { return typeof game?.[f] === 'function' ? game[f](...a) : undefined; } catch (e) { console.error(e); return undefined; } };
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
// ---- skills
export const SKILL_IDS = Object.keys(SKILLS), SKILL_SIGN = { knap: 'flintSign', carve: 'hammer', hide: 'hideSign', weave: 'basket', build: 'house', hunt: 'bow' };
export function skillOf(game, id) { const r = call(game, 'skill', id), value = cl(+(r?.value ?? game?.state?.skills?.[id] ?? 0) || 0, 0, 100), tier = cl(r?.tier ?? skillTier(value), 0, 3); return { value, tier, name: L(SKILL_TIERS[tier]), next: tier < 3 ? L(SKILL_TIERS[tier + 1]) : null }; }
/** 0..4: four notches, one per tier, the last one fills on the way to full mastery */
export function skillFill(v) { const k = skillTier(v), lo = SKILL_TIERS[k].min, hi = SKILL_TIERS[k + 1]?.min ?? 100; return Math.min(4, k + cl((v - lo) / (hi - lo))); }
export const skillIntro = (id) => L(Content.SKILL_TEXT?.[id]?.intro) || pick(SAY_HANDS[id]);
// ---- grade of a piece
export const graded = (id) => QUALITY_ITEMS.includes(id);
export const gradeOf = (game, id) => { if (!graded(id)) return null; const q = game?.state?.quality?.[id]; return q === 0 || q === 1 || q === 2 ? q : null; };
/** the grade the rules will give this score: the word on screen and the tool in the bag always agree */
export const gradeFor = (game, score, skill = 'knap') => ruleGrade(score, skillOf(game, skill).value);
// ---- hand work: how good was it
export const stepsFor = (recipe) => KNAP_FOR[recipe] || null, cleanSteps = (list) => (Array.isArray(list) ? KNAP_STEPS.filter((s) => list.includes(s)) : []);
/** 1 inside the tolerance, falling to 0 over `soft` */
export const near = (d, tol, soft) => 1 - cl((Math.abs(d) - tol) / soft);
const WEIGHT = { core: .2, strike: .34, retouch: .28, haft: .22 };
export const total = (parts) => { let a = 0, w = 0; for (const k in parts) { a += WEIGHT[k] * parts[k]; w += WEIGHT[k]; } return w ? cl(a / w) : 0; };
/** one blow: point and angle miss (0 = on the ridge), force and the force the ridge asks for */
export function blow(dx, da, f, want, tier = 0) {
  const k = 1 + tier * .14, P = near(dx, 9 * k, 34), A = near(da, 4.5 * k, 20), F = near(f - want, .075 * k, .36), aim = Math.sqrt(P * A), over = f - want;
  if (aim < .3) return { kind: 'crush', q: .1 + aim * .3, aim, len: .12 }; if (over > .13 * k) return { kind: 'hinge', q: Math.min(.55, aim * F * .7 + .12), aim, len: cl(.72 - over * .7, .34, .7) };
  if (over < -.17 * k) return { kind: 'short', q: Math.min(.6, aim * F), aim, len: cl(.35 + F * .3, .3, .62) }; return { kind: 'clean', q: Math.sqrt(aim * F), aim, len: .8 + .2 * aim };
}
/** retouch: hits per stretch of the edge -> coverage less the notches made by pressing one place again and again */
export function evenness(hits, tier = 0) { const n = hits.length, cov = hits.filter((x) => x > 0).length / n, extra = hits.reduce((a, x) => a + Math.max(0, x - 1), 0); return cl(cov * cov * (1 - extra * (.75 - tier * .1) / n * 1.6)); }
/** winding speed in turns per second -> -1 slack, 0 taut, 1 too hasty */
export const tension = (w, tier = 0) => (w < .62 - tier * .04 ? -1 : w > 2.1 + tier * .15 ? 1 : 0);
/** one row of reed: bundles laid at xs (sorted or not), each `bw` wide over a roof of width W -> covered share and overlap */
export function rowCover(xs, bw, W) { const s = [...xs].sort((a, b) => a - b); let cov = 0, end = 0; for (const x of s) { const a = Math.max(end, x - bw / 2), b = Math.min(W, x + bw / 2); if (b > a) cov += b - a; end = Math.max(end, Math.min(W, x + bw / 2)); } return { cover: cl(cov / W), used: xs.length * bw / W }; }
/** 1 = every beat alike, whatever its tempo */
export function steadiness(gaps) { if (gaps.length < 3) return .7; const m = gaps.reduce((a, b) => a + b, 0) / gaps.length, v = Math.sqrt(gaps.reduce((a, b) => a + (b - m) ** 2, 0) / gaps.length) / m; return near(v, .16, .6); }
// ---- the house
export const plotOf = (id) => PLOTS.find((p) => p.id === id) || PLOTS[0], houseOf = (game) => game?.state?.house || null;
export const stageIndex = (s) => { const i = typeof s === 'string' ? HOUSE_STAGES.findIndex((x) => x.id === s) : +s; return i < 0 || !Number.isFinite(i) ? HOUSE_STAGES.length : Math.min(HOUSE_STAGES.length, i); };
/** {stage, work, need:[{id, need, have, pack, store}], ready} */
export function houseView(game) {
  const H = houseOf(game); if (!H) return null; const r = call(game, 'houseNeeds'), stage = stageIndex(H.stage ?? r?.stage ?? 0), S = HOUSE_STAGES[stage], src = r?.need || Object.fromEntries(Object.entries(S?.need || {}).map(([i, n]) => [i, { need: n, have: H.stored?.[i] || 0 }]));
  const need = S ? Object.entries(src).filter(([i]) => ITEMS[i]).map(([id, v]) => ({ id, need: v.need ?? v, have: Math.min(v.need ?? v, v.have ?? H.stored?.[id] ?? 0), pack: game.state.inv?.[id] || 0, store: game.state.storage?.[id] || 0 })) : [];
  return { H, stage, S: S || null, work: cl(H.work ?? r?.work ?? 0), need, ready: need.every((n) => n.have >= n.need), reason: r && r.ok === false ? L(r.reason) : '', done: !S };
}
export const stageText = (id, k = 'line') => L(Content.HOUSE_TEXT?.[id]?.[k]) || (k === 'line' ? pick(SAY_HANDS[id]) : L(HOUSE_STAGES.find((s) => s.id === id)));
export const plotText = (id) => L(Content.HOUSE_TEXT?.plots?.[id]);
export const furnitureText = (id) => { const x = Content.HOUSE_TEXT?.furniture?.[id] ?? Content.HOUSE_TEXT?.[id]; return L(x?.line ?? x) || pick(SAY_HANDS['f_' + id]); };
export const comfortWord = (c) => t('comfort' + (c >= 80 ? 4 : c >= 55 ? 3 : c >= 30 ? 2 : c > 0 ? 1 : 0));
export const canFurnish = (game, id) => Object.entries(HOUSE_FURNITURE[id].need).every(([i, n]) => (game.state.inv?.[i] || 0) + (game.state.storage?.[i] || 0) >= n);
// ---- the player's drawing: how much of the stone is used
export const designLoad = (items, max, pts) => { let n = 0; for (const it of items) if (it[0] !== 's') n += (it.length - 2) >> 1; return cl(Math.max(items.length / max, n / pts)); };
