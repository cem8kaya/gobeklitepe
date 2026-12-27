// v0.4 network data: goods, ties, residents, journey events, rites. Shared ids and numbers, pure data, edited only by the integrator.
// Again: no money, no market, no chiefs. People visit, bring something, are fed, take something home and remember.
import { REGION, SITE_IDS } from '../world/sites.js';
export { REGION, SITE_IDS };
/** how close a whole settlement feels, 0..100 per site */
export const TIE_TIERS = [
  { min: 0, tr: 'Uzak ateş', en: 'Distant fire' }, { min: 15, tr: 'Konuk', en: 'Guest' }, { min: 40, tr: 'Dost ocak', en: 'Friendly hearth' }, { min: 75, tr: 'Kardeş ocak', en: 'Sister hearth' },
];
export const tieOf = (v) => { let t = 0; for (let i = 0; i < TIE_TIERS.length; i++) if (v >= TIE_TIERS[i].min) t = i; return t; };
/** six people one meets in every place. Same shape as VILLAGER_DEFS plus `site`; ids: k = Karahantepe, s = Sayburc, c = Cakmaktepe. The number after the letter sets the daily round. */
const R = (id, site, n, role, tr, en, age, sex, house) => ({ id, site, name: { tr: n, en: n }, role, roleName: { tr, en }, age, sex, house });
export const RESIDENTS = [
  R('k1', 'karahantepe', 'Ushan', 'hunter', 'Avcı', 'Hunter', 'adult', 'm', 'h2'), R('k3', 'karahantepe', 'Birra', 'forager', 'Toplayıcı', 'Forager', 'adult', 'f', 'h3'), R('k5', 'karahantepe', 'Orhu', 'carver', 'Yontu ustası', 'Sculptor', 'adult', 'm', 'h7'),
  R('k6', 'karahantepe', 'Nanu', 'carver', 'Yontu ustası', 'Sculptor', 'elder', 'f', 'h8'), R('k9', 'karahantepe', 'Etti', 'storyteller', 'Tören bilen', 'Keeper of rites', 'elder', 'm', 'h6'), R('k8', 'karahantepe', 'Sarru', 'grinder', 'Öğütücü', 'Grinder', 'adult', 'f', 'h5'),
  R('s1', 'sayburc', 'Kesh', 'hunter', 'Avcı', 'Hunter', 'adult', 'f', 'h2'), R('s4', 'sayburc', 'Dalu', 'forager', 'Toplayıcı', 'Forager', 'adult', 'm', 'h5'), R('s5', 'sayburc', 'Imru', 'carver', 'Kabartma ustası', 'Relief carver', 'adult', 'f', 'h7'),
  R('s9', 'sayburc', 'Tellu', 'storyteller', 'Hikâye anlatıcısı', 'Storyteller', 'elder', 'm', 'h6'), R('s7', 'sayburc', 'Zina', 'hideworker', 'Deri ustası', 'Hide worker', 'adult', 'f', 'h3'), R('s12', 'sayburc', 'Pilu', 'child', 'Çocuk', 'Child', 'child', 'm', 'h3'),
  R('c1', 'cakmaktepe', 'Baraq', 'hunter', 'Usta avcı', 'Master hunter', 'elder', 'm', 'h2'), R('c2', 'cakmaktepe', 'Yami', 'hunter', 'Avcı', 'Hunter', 'adult', 'f', 'h4'), R('c3', 'cakmaktepe', 'Suna', 'forager', 'Toplayıcı', 'Forager', 'adult', 'f', 'h3'),
  R('c7', 'cakmaktepe', 'Reddu', 'hideworker', 'Deri ustası', 'Hide worker', 'adult', 'm', 'h5'), R('c10', 'cakmaktepe', 'Ama', 'firekeeper', 'Ateş bekçisi', 'Fire keeper', 'elder', 'f', 'h6'), R('c11', 'cakmaktepe', 'Isha', 'child', 'Çocuk', 'Child', 'child', 'f', 'h3'),
];
export const residentsOf = (site) => RESIDENTS.filter((r) => r.site === site);
/** what a place has plenty of and what it longs for, on top of the roles in community.js. Obsidian comes from the volcanoes far to the north and north-west, shells from the seas and the great river. */
export const SITE_GOODS = {
  karahantepe: { stock: { obsidian: 3, limestone: 4, ochre: 3, beads: 6, obsidian_blade: 1 }, likes: ['rope', 'flatbread', 'dried_meat', 'shell', 'hammerstone'] },
  sayburc:     { stock: { shell: 5, einkorn: 8, basket: 1, ochre: 2, shell_necklace: 1 }, likes: ['obsidian', 'leather', 'horn', 'brew', 'feather'] },
  cakmaktepe:  { stock: { flint: 6, hide_raw: 2, tendon: 5, horn: 2, obsidian: 1, dried_meat: 4 }, likes: ['basket', 'flour', 'shell', 'beads', 'arrow'] },
};
/** one shared act per place and what it leaves behind for good. waypoints and spots come from src/arch/sites */
export const SITE_RITES = {
  procession: { site: 'karahantepe', tr: 'Geçit töreni', en: 'Procession', hours: 1, tier: 1, from: 16, to: 24, learn: 'face' },      // down one stair, past the pillars and the head, out by the other. Teaches the human face: a stamp for own reliefs
  relief:     { site: 'sayburc', tr: 'Kabartmanın hikâyesi', en: 'Story of the relief', hours: 0.8, tier: 0, from: 8, to: 21, learn: 'tale' }, // read the figures one after the other. Teaches a story that can be told at home
  burial:     { site: 'cakmaktepe', tr: 'Yapıyı gömme', en: 'Burying the building', hours: 2, tier: 1, from: 7, to: 19, learn: 'patience' },  // carry earth and stones together. Teaches the hunters' waiting: snares and the drive hunt go better
};
/** the road. A journey has LEGS stretches; one event may lie at the end of each of the first ones, and the way itself has to be found once ('bearing', mini-game). */
export const JOURNEY = { LEGS: 4, energyPerHour: 5.2, maxLoadK: 1.35, foodPerDay: 2, sipsPerDay: 3, companionTier: 1, minHealth: 12, visitGapDays: 2 };
/** choices: h hours, e energy, w warmth, hp health, water: sips or 'full', get items, need items (kept unless use), use items, risk {p, hp}, chance {p, get, skill}, rel companion, tie {n}, sound */
export const EVENTS = [
  { id: 'bearing', mini: 'bearing', once: true, choices: [{ id: 'go' }] },                                                        // score 1 = straight there, 0 = +2 h
  { id: 'spring', choices: [{ id: 'rest', h: 0.8, e: 10, water: 'full', sound: 'drink' }, { id: 'fill', h: 0.2, water: 'full', sound: 'drink' }, { id: 'pass' }] },
  { id: 'wolf', not: ['summer'], choices: [{ id: 'torch', need: { torch: 1 }, h: 0.1, sound: 'fireWhoosh' }, { id: 'detour', h: 1, e: -6 }, { id: 'press', risk: { p: 0.35, hp: -12 } }] },
  { id: 'herd', choices: [{ id: 'hunt', need: { bow: 1, arrow: 2 }, use: { arrow: 2 }, h: 1.2, e: -8, chance: { p: 0.45, skill: 'hunt', get: { meat_raw: 3, hide_raw: 1, tendon: 1 } }, sound: 'bow' }, { id: 'watch', h: 0.4, rel: 4 }, { id: 'pass' }] },
  { id: 'rain', only: ['spring', 'autumn', 'winter'], choices: [{ id: 'shelter', h: 1.5, e: 4 }, { id: 'walk', w: -18, e: -7 }] },
  { id: 'heat', only: ['summer'], choices: [{ id: 'shade', h: 2, e: 6, water: -1 }, { id: 'walk', w: 16, e: -9, water: -2 }] },
  { id: 'snow', only: ['winter'], choices: [{ id: 'cave', use: { wood: 1 }, h: 2, w: 20, e: 6, sound: 'fireWhoosh' }, { id: 'push', w: -22, e: -12, risk: { p: 0.25, hp: -8 } }] },
  { id: 'travellers', choices: [{ id: 'share', useAny: 'food', h: 0.7, tie: 8, get: { shell: 1 }, rel: 2 }, { id: 'news', h: 0.4, tie: 3 }, { id: 'greet' }] },
  { id: 'flint', choices: [{ id: 'take', h: 0.4, e: -3, get: { flint: 2 }, sound: 'knap' }, { id: 'pass' }] },
  { id: 'obsidian', far: true, choices: [{ id: 'look', h: 0.3, get: { obsidian: 1 } }, { id: 'pass' }] },                         // a worker's old resting place with black glass chips
  { id: 'sorefoot', companion: true, choices: [{ id: 'carry', e: -9, rel: 7 }, { id: 'slow', h: 1, rel: 3 }, { id: 'on', rel: -5 }] },
  { id: 'fruit', only: ['autumn', 'summer', 'spring'], choices: [{ id: 'gather', h: 0.5, get: { hawthorn: 3, almond: 2 }, sound: 'pick' }, { id: 'pass' }] },
  { id: 'camp', choices: [{ id: 'rest', h: 0.6, e: 8 }, { id: 'look', h: 0.2, card: 'old_camp' }, { id: 'pass' }] },
  { id: 'flood', only: ['spring', 'winter'], choices: [{ id: 'wade', w: -16, e: -5, risk: { p: 0.15, hp: -6 }, sound: 'splash' }, { id: 'stones', h: 0.9 }] },
  { id: 'night', forced: true, choices: [{ id: 'fire', use: { wood: 1 }, sleep: true, w: 14, sound: 'fireWhoosh' }, { id: 'dark', sleep: true, w: -12, risk: { p: 0.2, hp: -6 } }] }, // when darkness falls on the way
];
export const EVENT = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
