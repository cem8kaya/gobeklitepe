// v0.3 "Usta eller": skills, tool quality, house building, snares, drive hunt. Pure data shared by every module.
/** practice makes the hand: 0..100 per skill */
export const SKILLS = {
  knap:  { tr: 'Taş yontma', en: 'Knapping' }, carve: { tr: 'Kabartma', en: 'Carving' }, hide: { tr: 'Deri işi', en: 'Hide work' },
  weave: { tr: 'Örgü', en: 'Weaving' }, build: { tr: 'Yapı', en: 'Building' }, hunt: { tr: 'Av', en: 'Hunting' },
};
export const SKILL_TIERS = [{ min: 0, tr: 'Acemi', en: 'Beginner' }, { min: 20, tr: 'Eli alışkın', en: 'Practised' }, { min: 45, tr: 'Becerikli', en: 'Skilled' }, { min: 75, tr: 'Usta', en: 'Master' }];
export const skillTier = (v) => { let t = 0; for (let i = 0; i < SKILL_TIERS.length; i++) if (v >= SKILL_TIERS[i].min) t = i; return t; };
/** tool quality: 0 rough, 1 sound, 2 fine. life = durability factor, power = damage / yield factor */
export const QUALITY = [{ id: 'rough', tr: 'Kaba', en: 'Rough', life: 0.7, power: 0.85 }, { id: 'sound', tr: 'Sağlam', en: 'Sound', life: 1, power: 1 }, { id: 'fine', tr: 'Usta işi', en: 'Masterly', life: 1.45, power: 1.2 }];
export const QUALITY_ITEMS = ['blade', 'obsidian_blade', 'scraper', 'awl', 'bow', 'arrow', 'spear', 'hammerstone', 'basket', 'waterskin', 'cloak', 'sandals', 'sunhat'];
/** knapping runs through these steps; a recipe lists the ones it needs (default: all three) */
export const KNAP_STEPS = ['core', 'strike', 'retouch', 'haft'];
export const KNAP_FOR = { blade: ['core', 'strike', 'retouch'], obsidian_blade: ['strike', 'retouch'], scraper: ['core', 'strike', 'retouch'], arrows: ['strike', 'retouch', 'haft'], spear: ['core', 'strike', 'retouch', 'haft'] };
/** house building. need = material for the stage, work = good sessions (about 1 h each) */
export const HOUSE_SHAPES = { round: { tr: 'Yuvarlak', en: 'Round' }, oval: { tr: 'Oval', en: 'Oval' }, rect: { tr: 'Dörtgen', en: 'Rectangular' } };
export const HOUSE_STAGES = [
  { id: 'pit',   tr: 'Çukur ve temel', en: 'Pit and footing', need: { limestone: 2 }, work: 1 },
  { id: 'wall',  tr: 'Taş duvar', en: 'Stone wall', need: { limestone: 12 }, work: 3 },
  { id: 'frame', tr: 'Direkler', en: 'Posts and rafters', need: { wood: 6, stick: 6, rope: 2 }, work: 1 },
  { id: 'roof',  tr: 'Çatı', en: 'Roof', need: { fiber: 14, stick: 4 }, work: 2 },
];
/** furnishing, each once, after the roof */
export const HOUSE_FURNITURE = {
  hearth: { tr: 'Ocak', en: 'Hearth', need: { limestone: 3 }, comfort: 25 }, mat: { tr: 'Hasır', en: 'Reed mat', need: { fiber: 6 }, comfort: 12 },
  bed:    { tr: 'Post yatak', en: 'Hide bed', need: { leather: 1, fiber: 4 }, comfort: 25 }, bench: { tr: 'Taş seki', en: 'Stone bench', need: { limestone: 4 }, comfort: 10 },
  store:  { tr: 'Ev deposu', en: 'House store', need: { basket: 1, stick: 2 }, comfort: 8 }, horns: { tr: 'Boynuz süs', en: 'Horns on the wall', need: { horn: 2 }, comfort: 8 },
  slab:   { tr: 'Kendi kabartman', en: 'Your own relief slab', need: { limestone: 2, ochre: 1 }, comfort: 12 },  // shows the player's design
};
/** snares: chance per night at good cover, animal weights by season */
export const SNARE = { max: 4, minHome: 60, chance: 0.55, lifeDays: 4, prey: { spring: { hare: 5, partridge: 4 }, autumn: { hare: 5, partridge: 5 }, summer: { hare: 3, partridge: 4 }, winter: { hare: 5, partridge: 2 } } };
/** communal drive hunt at the stone trap */
export const DRIVE = { everyDays: 3, from: 6, to: 15, bond: 35, helpers: 2, helperTier: 1, seconds: 95, hours: 3, keepShare: 0.4 };
