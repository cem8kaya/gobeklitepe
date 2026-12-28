// v0.5 "Yılın çarkı": the order of the seasons, what keeps and what rots, what the weeks between two seasons ask of a household,
// the trial plot and the next generation. Shared ids and numbers, pure data.
import { FOLK, kin } from './kin.js';
/** the way the year really goes; SEASON_IDS in seasons.js is sorted by difficulty instead */
export const YEAR = ['spring', 'summer', 'autumn', 'winter'];
/** days one lives through in every season. The weeks between are told, not played */
export const SEASON_DAYS = 6;
export const seasonAfter = (id) => YEAR[(YEAR.indexOf(id) + 1) % YEAR.length];
/** the season a life begins in sets how hard the later ones are: factor on hunger, thirst and tiredness */
export const HARD = { spring: 0.92, autumn: 1, summer: 1.04, winter: 1.1 };

/** food in the store. night: share lost in one mild night; keep: share still good after the weeks between two seasons; worth: portions (raw things count as what they become) */
export const KEEP = {
  porridge:   { night: 0.36, keep: 0 }, meat_grain: { night: 0.32, keep: 0 }, meat_raw: { night: 0.3, keep: 0, worth: 1.5 }, roast_meat: { night: 0.24, keep: 0 }, herbs: { night: 0.2, keep: 0 }, flatbread: { night: 0.12, keep: 0 },
  hawthorn:   { night: 0.08, keep: 0.15 }, brew: { night: 0.04, keep: 0.3 }, fat: { night: 0.02, keep: 0.6 }, flour: { night: 0, keep: 0.6, worth: 1 }, roasted_grain: { night: 0, keep: 0.7 }, acorn: { night: 0, keep: 0.85, worth: 0.3 },
  dried_fruit:{ night: 0, keep: 0.95 }, dried_meat: { night: 0, keep: 0.92 }, almond: { night: 0, keep: 0.92 }, pistachio: { night: 0, keep: 0.92 }, einkorn: { night: 0, keep: 0.92, worth: 0.5 }, barley: { night: 0, keep: 0.92, worth: 0.5 }, lentil: { night: 0, keep: 0.92, worth: 0.45 },
};
/** heat spoils, frost keeps */
export const SPOIL = { spring: 1, summer: 1.5, autumn: 0.8, winter: 0.25 };
/** a store inside the house (furniture 'store') is dry and out of reach of mice: this much of every loss remains */
export const DRY_STORE = 0.5;

/** the weeks before a season begins: portions eaten, logs burned, cold 0..1 = how much clothing and roof matter */
export const WEEKS = {
  summer: { food: 4, wood: 2, cold: 0 }, autumn: { food: 4, wood: 4, cold: 0.1 }, winter: { food: 6, wood: 8, cold: 0.6 }, spring: { food: 9, wood: 10, cold: 1 },
};
/** ready for winter: what a full measure is, and how much each counts */
export const PREP = { food: { full: 20, weight: 0.4 }, wood: { full: 20, weight: 0.25 }, wear: { full: 1, weight: 0.2 }, roof: { full: 1, weight: 0.15 } };
export const READY = [
  { min: 0, id: 'bare', tr: 'Hazırlıksız', en: 'Unprepared' }, { min: 0.35, id: 'thin', tr: 'Eksik', en: 'Not enough yet' }, { min: 0.65, id: 'fair', tr: 'Yeterli', en: 'Enough' }, { min: 0.9, id: 'full', tr: 'Hazır', en: 'Ready' },
];
export const readyTier = (k) => { let t = 0; for (let i = 0; i < READY.length; i++) if (k >= READY[i].min) t = i; return t; };

/** a few steps of cleared ground where picked grain is put back into the earth. In truth this took hundreds of human lives */
export const TRIAL = {
  stages: ['empty', 'sown', 'sprout', 'green', 'ripe'], max: 8, min: 4, sow: ['autumn', 'spring'],
  /** what the turn of a season does: [season that begins][stage] -> stage. Missing = nothing changes */
  grow: { winter: { sown: 'sprout' }, spring: { sprout: 'green', sown: 'green' }, summer: { green: 'ripe', sown: 'ripe' }, autumn: { ripe: 'empty' } },
  survive: [0.7, 0.98],                 // share of the plants that live through a turn, without and with care
  yield: { autumn: 2.6, spring: 1.4 },  // ears per plant by the season of sowing: spring rain is too short
  shatter: 0.14,                        // ripe wild ears fall apart: share lost every night
  kept: 2, keptMax: 12,                 // of a hundred ears, how many hold their grain; what one careful round of picking adds at most
  gain: [0.1, 0.8], care: 0.25,
};

/** the next generation. learn: which lesson feeds which skill; share: how much of the parent's skill a child has, by lesson level 0..3 */
export const HEIR = {
  years: 8, learn: { hunt: ['tracks'], knap: ['stone'], carve: ['stone'], weave: ['plants'], hide: ['plants', 'tracks'], build: ['stone', 'plants'] }, share: [0.25, 0.45, 0.65, 0.85],
  bond: [24, 0.45], rel: [18, 0.5], tie: 0.75, store: 0.5, wed: 8,
};
/** the two children of every generation. The endings stay the same, so that Turkish case endings in the texts keep fitting */
export const CHILD_NAMES = [['Lilu', 'Beno'], ['Zelu', 'Dabo'], ['Tilu', 'Arro'], ['Emmu', 'Kiso']];
const SLOT = { v11: 0, v12: 1 };
export const childName = (id, gen = 1) => CHILD_NAMES[(Math.max(1, gen) - 1) % CHILD_NAMES.length][SLOT[id] ?? 0];
/** texts were written for the people of the first generation: put in the names of this one */
const FIRST = { Lilu: 'v11', Beno: 'v12', ...Object.fromEntries(Object.keys(FOLK).map((id) => [FOLK[id][0][0], id])) }, NAMED = new RegExp(`(?<!\\p{L})(${Object.keys(FIRST).join('|')})(?!\\p{L})`, 'gu');
export const nameNow = (id, gen = 1) => (SLOT[id] != null ? childName(id, gen) : kin(id, gen).name);
export const renamePeople = (text, gen = 1) => (gen > 1 ? text.replace(NAMED, (n) => nameNow(FIRST[n], gen)) : text);
export const namesChild = (text) => /(?<!\p{L})(Lilu|Beno)(?!\p{L})/u.test(text);
