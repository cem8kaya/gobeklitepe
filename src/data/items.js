// Item catalogue: the ids are the shared vocabulary of every module. Pure data.
// cat: raw | food | tool | wear | material | ritual ; food: {hunger, water, warm} added on use (0..100 scale)
export const ITEMS = {
  // gathered plants
  einkorn:   { tr: 'Yabani siyez başağı', en: 'Wild einkorn ears', cat: 'raw', w: 0.1 },
  barley:    { tr: 'Yabani arpa', en: 'Wild barley', cat: 'raw', w: 0.1 },
  lentil:    { tr: 'Yabani mercimek', en: 'Wild lentils', cat: 'raw', w: 0.1 },
  almond:    { tr: 'Badem', en: 'Almonds', cat: 'food', w: 0.1, food: { hunger: 6 } },
  pistachio: { tr: 'Menengiç', en: 'Wild pistachio', cat: 'food', w: 0.1, food: { hunger: 5 } },
  hawthorn:  { tr: 'Alıç', en: 'Hawthorn berries', cat: 'food', w: 0.1, food: { hunger: 4, water: 3 } },
  herbs:     { tr: 'Yenilebilir ot', en: 'Edible herbs', cat: 'food', w: 0.05, food: { hunger: 2, water: 1 } },
  acorn:     { tr: 'Meşe palamudu', en: 'Acorns', cat: 'raw', w: 0.1 },
  seed:      { tr: 'Ayrılmış tohum', en: 'Picked seed', cat: 'material', w: 0.05 },                  // v0.5: the best grains, kept back for the trial plot
  fiber:     { tr: 'Bitki lifi', en: 'Plant fibre', cat: 'material', w: 0.05 },
  wood:      { tr: 'Odun', en: 'Firewood', cat: 'material', w: 0.8 },
  stick:     { tr: 'Düz dal', en: 'Straight branch', cat: 'material', w: 0.3 },
  // stone
  flint:     { tr: 'Çakmak taşı', en: 'Flint nodule', cat: 'material', w: 0.6 },
  basalt:    { tr: 'Bazalt', en: 'Basalt', cat: 'material', w: 1.5 },
  limestone: { tr: 'Kireç taşı', en: 'Limestone', cat: 'material', w: 1.5 },
  ochre:     { tr: 'Aşı boyası', en: 'Red ochre', cat: 'ritual', w: 0.2 },
  obsidian:  { tr: 'Obsidyen', en: 'Obsidian', cat: 'material', w: 0.3 },
  shell:     { tr: 'Deniz kabuğu', en: 'Seashell', cat: 'ritual', w: 0.02 },
  // animal
  meat_raw:  { tr: 'Çiğ et', en: 'Raw meat', cat: 'raw', w: 0.6 },
  fat:       { tr: 'Hayvan yağı', en: 'Animal fat', cat: 'raw', w: 0.2 },
  bone:      { tr: 'Kemik', en: 'Bone', cat: 'material', w: 0.3 },
  tendon:    { tr: 'Tendon', en: 'Tendon', cat: 'material', w: 0.05 },
  hide_raw:  { tr: 'Ham deri', en: 'Raw hide', cat: 'material', w: 1.0 },
  horn:      { tr: 'Boynuz', en: 'Horn', cat: 'ritual', w: 0.4 },
  feather:   { tr: 'Tüy', en: 'Feather', cat: 'material', w: 0.01 },
  // prepared food
  flour:     { tr: 'Kırma tahıl', en: 'Cracked grain', cat: 'material', w: 0.2 },
  roasted_grain: { tr: 'Kavrulmuş tahıl', en: 'Roasted grain', cat: 'food', w: 0.15, food: { hunger: 12 } },
  porridge:  { tr: 'Lapa', en: 'Porridge', cat: 'food', w: 0.4, food: { hunger: 24, water: 8, warm: 12 } },
  flatbread: { tr: 'Mayasız ince ekmek', en: 'Unleavened flatbread', cat: 'food', w: 0.25, food: { hunger: 22 } },
  roast_meat:{ tr: 'Közde et', en: 'Ember-roasted meat', cat: 'food', w: 0.5, food: { hunger: 34, warm: 8 } },
  meat_grain:{ tr: 'Etli tahıl', en: 'Meat and grain mash', cat: 'food', w: 0.6, food: { hunger: 46, water: 6, warm: 14 } },
  dried_meat:{ tr: 'Kurutulmuş et', en: 'Dried meat', cat: 'food', w: 0.25, food: { hunger: 22, water: -4 } },
  dried_fruit:{ tr: 'Kuru alıç', en: 'Dried hawthorn', cat: 'food', w: 0.08, food: { hunger: 8 } },   // v0.5: keeps through the winter, fresh berries do not
  brew:      { tr: 'Fermente tahıl içeceği', en: 'Fermented grain drink', cat: 'ritual', w: 0.6, food: { hunger: 6, water: 10, warm: 6 } },
  // worked materials
  leather:   { tr: 'İşlenmiş deri', en: 'Worked hide', cat: 'material', w: 0.7 },
  rope:      { tr: 'İp', en: 'Cord', cat: 'material', w: 0.1 },
  // tools
  hammerstone:{ tr: 'Vurgu taşı', en: 'Hammerstone', cat: 'tool', w: 0.7, dur: 60 },
  blade:     { tr: 'Çakmaktaşı bıçak', en: 'Flint blade', cat: 'tool', w: 0.15, dur: 24 },
  obsidian_blade: { tr: 'Obsidyen bıçak', en: 'Obsidian blade', cat: 'tool', w: 0.1, dur: 14 }, // sharper than flint, more brittle: works as a blade everywhere
  scraper:   { tr: 'Kazıyıcı', en: 'Scraper', cat: 'tool', w: 0.15, dur: 24 },
  awl:       { tr: 'Kemik biz', en: 'Bone awl', cat: 'tool', w: 0.05, dur: 30 },
  bow:       { tr: 'Yay', en: 'Bow', cat: 'tool', w: 0.8, dur: 70, equip: true },
  arrow:     { tr: 'Ok', en: 'Arrow', cat: 'tool', w: 0.05 },
  spear:     { tr: 'Mızrak', en: 'Spear', cat: 'tool', w: 1.2, dur: 36, equip: true },
  torch:     { tr: 'Meşale', en: 'Torch', cat: 'tool', w: 0.6, equip: true },
  snare:     { tr: 'İlmik tuzak', en: 'Snare', cat: 'tool', w: 0.3 },     // set in cover, checked in the morning
  basket:    { tr: 'Sepet', en: 'Basket', cat: 'tool', w: 0.4 },          // +carry capacity
  waterskin: { tr: 'Su tulumu', en: 'Waterskin', cat: 'tool', w: 0.4 },   // carries water (state: 0..5 sips)
  // wear
  cloak:     { tr: 'Kürk pelerin', en: 'Fur cloak', cat: 'wear', w: 1.6, wear: { cold: 26, heat: -14 } },
  sandals:   { tr: 'Örme çarık', en: 'Woven footwear', cat: 'wear', w: 0.3, wear: { cold: 5, heat: 2 } },
  sunhat:    { tr: 'Hasır başlık', en: 'Reed head cover', cat: 'wear', w: 0.2, wear: { cold: 0, heat: 14 } },
  beads:     { tr: 'Taş boncuk', en: 'Stone beads', cat: 'ritual', w: 0.02 },
  necklace:  { tr: 'Boncuk kolye', en: 'Bead necklace', cat: 'wear', w: 0.05, wear: { bond: 6 } },
  shell_necklace: { tr: 'Kabuk kolye', en: 'Shell necklace', cat: 'wear', w: 0.05, wear: { bond: 12 } },
};
export const ITEM_IDS = Object.keys(ITEMS);
