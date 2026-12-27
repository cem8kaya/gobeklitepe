// v0.2 community data: shared ids and numbers. Pure data, edited only by the integrator.
// There is no money and no market: people give and receive, and remember it. `VALUE` is only an inner measure, never shown as a number.
export const VALUE = {
  einkorn: 1, barley: 1, lentil: 1.2, almond: 1.5, pistachio: 1.5, hawthorn: 1, herbs: 0.7, acorn: 0.7, fiber: 0.8, wood: 1.2, stick: 0.8,
  flint: 2.5, basalt: 2.5, limestone: 1.5, ochre: 3.5, obsidian: 12, shell: 9, obsidian_blade: 16, shell_necklace: 46, meat_raw: 3, fat: 2.5, bone: 1.2, tendon: 2, hide_raw: 5, horn: 5, feather: 1.5,
  flour: 3.5, roasted_grain: 2.5, porridge: 4, flatbread: 4, roast_meat: 5, meat_grain: 6.5, dried_meat: 4, dried_fruit: 2.4, seed: 1.6, brew: 5, leather: 9, rope: 3.5,
  hammerstone: 3, blade: 5, scraper: 5, awl: 3, bow: 14, arrow: 1.6, spear: 9, torch: 4, snare: 5, basket: 9, waterskin: 14, cloak: 24, sandals: 8, sunhat: 6, beads: 1.8, necklace: 14,
};
/** relation 0..100 per villager. The tier is what the player sees. */
export const TIERS = [
  { min: 0, tr: 'Yabancı', en: 'Stranger' }, { min: 15, tr: 'Tanıdık', en: 'Acquaintance' }, { min: 35, tr: 'Komşu', en: 'Neighbour' }, { min: 60, tr: 'Dost', en: 'Friend' }, { min: 85, tr: 'Can dostu', en: 'Close friend' },
];
export const tierOf = (rel) => { let t = 0; for (let i = 0; i < TIERS.length; i++) if (rel >= TIERS[i].min) t = i; return t; };
/** what each role likes to receive (pays up to 1.5x) and tends to have at hand (restocked every morning) */
export const ROLE_TRADE = {
  hunter:      { likes: ['arrow', 'flint', 'flatbread', 'rope'], stock: { meat_raw: 3, tendon: 2, bone: 2, hide_raw: 1, horn: 1, fat: 1, feather: 2 } },
  forager:     { likes: ['basket', 'blade', 'roast_meat', 'sunhat'], stock: { einkorn: 6, herbs: 4, almond: 5, pistachio: 4, lentil: 3, fiber: 6 } },
  carver:      { likes: ['basalt', 'hammerstone', 'meat_grain', 'ochre'], stock: { limestone: 3, flint: 3, hammerstone: 1, beads: 4, scraper: 1 } },
  hideworker:  { likes: ['hide_raw', 'fat', 'scraper', 'awl'], stock: { leather: 2, tendon: 3, rope: 1, waterskin: 1, sandals: 1, cloak: 1 } },
  grinder:     { likes: ['einkorn', 'barley', 'basalt', 'herbs'], stock: { flour: 3, flatbread: 2, roasted_grain: 3, porridge: 1 } },
  storyteller: { likes: ['ochre', 'feather', 'porridge', 'beads'], stock: { beads: 6, ochre: 2, necklace: 1, obsidian: 1, hawthorn: 3 } },
  firekeeper:  { likes: ['wood', 'fat', 'roast_meat', 'acorn'], stock: { torch: 2, wood: 5, roasted_grain: 2, dried_meat: 2 } },
  child:       { likes: ['almond', 'hawthorn', 'feather', 'beads'], stock: { stick: 3, feather: 1, hawthorn: 2, flint: 1 } },
};
/** requests a villager may make, by role: item, how many, from which relation tier. Season filters keep them possible. */
export const REQUESTS = {
  hunter: [{ item: 'arrow', n: 4, tier: 0 }, { item: 'flint', n: 2, tier: 0 }, { item: 'rope', n: 1, tier: 1 }, { item: 'tendon', n: 2, tier: 2 }],
  forager: [{ item: 'fiber', n: 5, tier: 0 }, { item: 'herbs', n: 4, tier: 0, not: ['summer', 'winter'] }, { item: 'basket', n: 1, tier: 2 }, { item: 'blade', n: 1, tier: 1 }],
  carver: [{ item: 'basalt', n: 1, tier: 0 }, { item: 'hammerstone', n: 1, tier: 1 }, { item: 'ochre', n: 2, tier: 1 }, { item: 'roast_meat', n: 2, tier: 2 }],
  hideworker: [{ item: 'hide_raw', n: 1, tier: 1 }, { item: 'fat', n: 2, tier: 1 }, { item: 'awl', n: 1, tier: 0 }, { item: 'scraper', n: 1, tier: 0 }],
  grinder: [{ item: 'einkorn', n: 6, tier: 0, not: ['winter'] }, { item: 'barley', n: 6, tier: 0, not: ['winter'] }, { item: 'basalt', n: 1, tier: 1 }, { item: 'wood', n: 3, tier: 0 }],
  storyteller: [{ item: 'ochre', n: 1, tier: 0 }, { item: 'feather', n: 2, tier: 2 }, { item: 'porridge', n: 1, tier: 1 }, { item: 'necklace', n: 1, tier: 3 }],
  firekeeper: [{ item: 'wood', n: 4, tier: 0 }, { item: 'stick', n: 4, tier: 0 }, { item: 'fat', n: 1, tier: 1 }, { item: 'dried_meat', n: 1, tier: 2 }],
  child: [{ item: 'almond', n: 3, tier: 0, only: ['autumn', 'spring', 'summer'] }, { item: 'feather', n: 1, tier: 1 }, { item: 'stick', n: 1, tier: 0 }, { item: 'beads', n: 1, tier: 2 }],
};
/** work the player can ask an adult to do for the community. hours = game hours away, tier = needed relation, roles = who is good at it (better yield) */
export const JOBS = {
  wood:    { tr: 'Odun getir', en: 'Fetch wood', hours: 3, tier: 1, roles: ['firekeeper', 'forager'], out: { wood: 6 }, place: 'wood' },
  water:   { tr: 'Su taşı', en: 'Carry water', hours: 2, tier: 1, roles: ['grinder', 'forager'], out: {}, place: 'stream' },             // fills the trough
  gather:  { tr: 'Yiyecek topla', en: 'Gather food', hours: 4, tier: 1, roles: ['forager'], out: { einkorn: 5, herbs: 3, almond: 3, lentil: 2 }, place: 'field' }, // season-dependent
  hunt:    { tr: 'Ava çık', en: 'Go hunting', hours: 5, tier: 2, roles: ['hunter'], out: { meat_raw: 4, hide_raw: 1, tendon: 2, bone: 1, fat: 1 }, place: 'hunt' },
  grind:   { tr: 'Tahıl öğüt', en: 'Grind grain', hours: 3, tier: 1, roles: ['grinder'], out: { flour: 3 }, place: 'grind' },
  quarry:  { tr: 'Dikilitaşta çalış', en: 'Work on the pillar', hours: 3, tier: 2, roles: ['carver'], out: {}, place: 'quarry' },         // half a good session of pillar progress
  hides:   { tr: 'Deri işle', en: 'Work hides', hours: 4, tier: 2, roles: ['hideworker'], out: { leather: 1 }, place: 'hides' },
  build:   { tr: 'Evimde çalış', en: 'Work on my house', hours: 3, tier: 2, roles: ['carver', 'forager'], out: {}, place: 'plot' },            // v0.3: a good building session; needs an open building site with material
  mend:    { tr: 'Aletlerini onar', en: 'Mend your tools', hours: 2, tier: 2, roles: ['carver', 'hideworker', 'hunter'], out: {}, place: 'knap' },  // restores tool durability
};
/** lessons for the two children, level 0..3 each. mini = mini-game id */
export const LESSONS = {
  tracks: { tr: 'İz sürme', en: 'Reading tracks', mini: 'tracks', perk: { tr: 'Gördüğü sürülerin yerini haritaya işaretler.', en: 'Marks the herds they have seen on your map.' } },
  plants: { tr: 'Bitkileri tanıma', en: 'Knowing plants', mini: 'plants', perk: { tr: 'Sabahları depoya ot ve yemiş getirir.', en: 'Brings herbs and berries to the storage in the morning.' } },
  stone:  { tr: 'Taş yontma', en: 'Knapping', mini: 'knap', perk: { tr: 'Ara sıra sana bıçak ya da ok ucu yapar.', en: 'Now and then makes you a blade or arrows.' } },
};
export const JOB_IDS = Object.keys(JOBS), LESSON_IDS = Object.keys(LESSONS);
