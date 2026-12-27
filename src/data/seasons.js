// Difficulty = season. Pure data; the systems module may refine numbers but must keep the keys.
// dayTemp/nightTemp in C, drain multipliers relative to 1, plants = abundance multipliers, decl = solar declination (deg)
export const SEASONS = {
  spring: { order: 0, tr: 'İlkbahar', en: 'Spring', levelTr: 'Bereketli', levelEn: 'Abundant', decl: 12, dayTemp: 19, nightTemp: 7,
    weather: { clear: 0.45, cloudy: 0.25, rain: 0.2, mist: 0.1, storm: 0, snow: 0 }, dry: 0.05, snow: 0, water: 1,
    drain: { hunger: 0.85, water: 0.85, energy: 0.9 }, plants: { einkorn: 0.5, barley: 0.7, lentil: 0.7, almond: 0.3, pistachio: 0, hawthorn: 0, herbs: 1, fiber: 1, wood: 1 }, game: 1.0 },
  autumn: { order: 1, tr: 'Sonbahar', en: 'Autumn', levelTr: 'Göç zamanı', levelEn: 'Migration', decl: -8, dayTemp: 14, nightTemp: 1,
    weather: { clear: 0.35, cloudy: 0.3, rain: 0.2, mist: 0.15, storm: 0, snow: 0 }, dry: 0.45, snow: 0, water: 0.9,
    drain: { hunger: 1.3, water: 1.0, energy: 1.1 }, plants: { einkorn: 0.12, barley: 0.1, lentil: 0.2, almond: 0.65, pistachio: 0.75, hawthorn: 0.85, herbs: 0.4, fiber: 0.8, wood: 1 }, game: 0.6 },
  summer: { order: 2, tr: 'Yaz', en: 'Summer', levelTr: 'Kurak', levelEn: 'Drought', decl: 22, dayTemp: 38, nightTemp: 21,
    weather: { clear: 0.8, cloudy: 0.12, rain: 0, mist: 0, storm: 0.08, snow: 0 }, dry: 0.95, snow: 0, water: 0.45,
    drain: { hunger: 0.95, water: 1.9, energy: 1.2 }, plants: { einkorn: 1, barley: 0.8, lentil: 0.5, almond: 0.5, pistachio: 0.3, hawthorn: 0, herbs: 0.15, fiber: 0.6, wood: 1 }, game: 0.65 },
  winter: { order: 3, tr: 'Kış', en: 'Winter', levelTr: 'Sert', levelEn: 'Harsh', decl: -21, dayTemp: 3, nightTemp: -8,
    weather: { clear: 0.25, cloudy: 0.25, rain: 0, mist: 0.1, storm: 0.1, snow: 0.3 }, dry: 0.3, snow: 0.8, water: 0.8,
    drain: { hunger: 1.45, water: 0.8, energy: 1.25 }, plants: { einkorn: 0, barley: 0, lentil: 0.05, almond: 0.15, pistachio: 0.15, hawthorn: 0.3, herbs: 0.1, fiber: 0.45, wood: 0.8 }, game: 0.5 },
};
export const SEASON_IDS = ['spring', 'autumn', 'summer', 'winter'];
