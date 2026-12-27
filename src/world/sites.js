// v0.4: the settlements one can walk to. Pure data, no three.js. Edited only by the integrator.
// Every site carries the same keys as the home layout in layout.js, so all modules work without knowing where they are.
// Slots: ENCLOSURE = the largest communal building, KARAHAN and SAYBURC = the two smaller special buildings of that place
// (at Karahantepe KARAHAN is the pillar room itself, at Sayburc SAYBURC is the room with the relief). What stands in a slot is decided by src/arch/sites/.
// Conventions that keep shared code valid everywhere: village centre near (0, 6), stream passes z ~ 118 near x = 8, open hunting ground to the north.
const P = Math.PI;
/** region map: km east (+) and south (+) of the home settlement; hours = walking time of a rested adult with a light load. Distances rounded from the literature, see docs/ARASTIRMA.md */
export const REGION = {
  home:        { tr: 'Göbeklitepe', en: 'Göbeklitepe', x: 0, z: 0 },
  karahantepe: { tr: 'Karahantepe', en: 'Karahantepe', x: 36, z: 22, hours: 10, km: 46 },
  sayburc:     { tr: 'Sayburç', en: 'Sayburç', x: -36, z: 8, hours: 9, km: 40 },
  cakmaktepe:  { tr: 'Çakmaktepe', en: 'Çakmaktepe', x: -24, z: 27, hours: 8, km: 36 },
};
export const SITE_IDS = ['karahantepe', 'sayburc', 'cakmaktepe'];

const karahantepe = {
  SITE: { id: 'karahantepe', tr: 'Karahantepe', en: 'Karahantepe', rocky: 0.16, tilt: [-0.010, -0.012], arrive: { x: -44, z: 66, yaw: 2.55 } },
  HILLS: [[0, -2, 15, 54, 128], [-196, -196, 30, 10, 95], [205, -120, 24, 10, 88], [-222, 40, 19, 8, 82], [120, 225, 15, 8, 70], [60, -205, 20, 8, 84]],
  LAKE: { x: 152, z: 152, r: 48, level: 0 },
  STREAM_PTS: [[-200, -130], [-168, -70], [-142, -5], [-112, 58], [-66, 100], [4, 118], [60, 128], [107, 147]],
  ENCLOSURE: { x: -22, z: -22, rInner: 9.0, rOuter: 11.2, depth: 2.6, gap: P * 0.5, gapHalfWidth: 1.5, rampEnd: 17, pillars: 11, emptySocket: 5, pillarR: 8.4, centralOffset: 1.9 }, // great hall (after structure AD)
  KARAHAN: { x: 27, z: -33, rInner: 5.4, rOuter: 6.8, depth: 2.4, gap: P * 0.75, gapHalfWidth: 1.1, rampEnd: 12, gap2: -P * 0.25, rampEnd2: 11 },   // pillar room (after AB): in by one stair, out by the other
  SAYBURC: { x: 46, z: -8, rInner: 4.0, rOuter: 5.2, depth: 0.7, gap: P, gapHalfWidth: 1.2, rampEnd: 8 },                                          // house with the pillar that has a human face
  HEARTH: { x: 4, z: 14 },
  HOUSES: [
    { id: 'home', x: 12, z: 34, r: 3.2, shape: 'round', gap: -P * 0.6 }, { id: 'h2', x: -4, z: 39, r: 2.9, shape: 'rect', gap: -P * 0.45 }, { id: 'h3', x: -20, z: 34, r: 3.1, shape: 'rect', gap: -P * 0.3 },
    { id: 'h4', x: -32, z: 19, r: 2.7, shape: 'round', gap: P * 0.05 }, { id: 'h5', x: 28, z: 28, r: 3.0, shape: 'oval', gap: -P * 0.7 }, { id: 'h6', x: 36, z: 14, r: 2.7, shape: 'round', gap: P },
    { id: 'h7', x: 28, z: -7, r: 3.0, shape: 'rect', gap: P * 0.72 }, { id: 'h8', x: 7, z: -19, r: 3.2, shape: 'rect', gap: P * 0.5 },
  ],
  STATIONS: { grind: { x: -6, z: 23 }, knap: { x: 17, z: 15 }, hides: { x: -14, z: 12 }, storage: { x: 20, z: 3 }, weave: { x: 5, z: 25 }, trough: { x: -5, z: 6 } },
  QUARRY: { x: -66, z: -30, r: 11 },
  FLINT: [{ x: 122, z: -60, r: 13 }, { x: -98, z: 24, r: 8 }], BASALT: [{ x: -196, z: -20, r: 12 }, { x: 96, z: 92, r: 7 }], OCHRE: [{ x: 74, z: -118, r: 7 }], SPRING: { x: -200, z: -130 },
  ZONES: {
    einkorn: [{ x: -90, z: -100, r: 34 }, { x: 62, z: 74, r: 22 }], barley: [{ x: 112, z: 34, r: 36 }, { x: -42, z: 78, r: 18 }], lentil: [{ x: -76, z: 60, r: 18 }, { x: 88, z: -12, r: 18 }],
    almond: [{ x: -132, z: 112, r: 50 }, { x: 40, z: -104, r: 34 }, { x: -58, z: -76, r: 18 }], pistachio: [{ x: -178, z: 70, r: 50 }, { x: 100, z: -104, r: 44 }, { x: 72, z: 42, r: 20 }], oak: [{ x: 190, z: -60, r: 56 }, { x: -30, z: 192, r: 46 }],
    hawthorn: [{ x: 30, z: 100, r: 28 }, { x: -108, z: 88, r: 26 }, { x: 150, z: -10, r: 30 }], reeds: [{ x: 152, z: 152, r: 62 }], herbs: [{ x: 0, z: 0, r: 230 }],
  },
  FAUNA: {
    gazelle: [{ x: -110, z: -160, r: 60, n: 11 }, { x: 0, z: -190, r: 50, n: 8 }], aurochs: [{ x: 190, z: 60, r: 38, n: 2 }], boar: [{ x: 90, z: 192, r: 32, n: 4 }], sheep: [{ x: -196, z: -150, r: 40, n: 8 }], onager: [{ x: -188, z: 24, r: 45, n: 7 }],
    fox: [{ x: 90, z: -70, r: 60, n: 2 }], wolf: [{ x: 200, z: -150, r: 45, n: 2 }], leopard: [{ x: -200, z: -205, r: 40, n: 1 }], crane: [{ x: 128, z: 122, r: 20, n: 3 }], vulture: [{ x: 0, z: -60, r: 90, n: 4 }],
  },
  PATHS: [
    [[4, 14], [0, 26], [4, 40], [7, 78], [10, 112]], [[4, 14], [-10, 6], [-21, -2], [-22, -9]], [[-34, 2], [-50, -12], [-62, -24]],
    [[4, 14], [16, -6], [18, -23], [21, -28]], [[33, -39], [42, -46], [56, -30], [40, -9]], [[4, 14], [-20, 27], [-32, 40], [-44, 66], [-70, 92]], [[-62, -24], [-80, -60], [-92, -92]],
  ],
  ROAD: { x: -41, z: 60 },
};

const sayburc = {
  SITE: { id: 'sayburc', tr: 'Sayburç', en: 'Sayburç', rocky: 0.05, tilt: [0.010, -0.012], arrive: { x: 52, z: 62, yaw: -2.5 } },
  HILLS: [[0, -2, 8, 50, 118], [-40, -235, 34, 22, 150], [120, -200, 22, 14, 110], [-225, -90, 20, 10, 95], [225, 90, 10, 8, 70]],
  LAKE: { x: -142, z: 166, r: 48, level: 0 },
  STREAM_PTS: [[210, -62], [180, -16], [150, 40], [112, 84], [68, 107], [12, 117], [-44, 124], [-98, 152]],
  ENCLOSURE: { x: 24, z: -20, rInner: 7.4, rOuter: 9.4, depth: 1.5, gap: P * 0.5, gapHalfWidth: 1.4, rampEnd: 14, pillars: 7, emptySocket: 5, pillarR: 6.6, centralOffset: 0 },   // seven standing stones around one in the middle
  KARAHAN: { x: -47, z: 1, rInner: 4.6, rOuter: 5.9, depth: 1.3, gap: 0, gapHalfWidth: 1.2, rampEnd: 9 },                                                                        // building with the two-stepped bench and the fallen pillar
  SAYBURC: { x: -22, z: -29, rInner: 6.0, rOuter: 7.5, depth: 1.2, gap: P * 0.4, gapHalfWidth: 1.3, rampEnd: 12 },                                                              // the room with the narrative relief, at its real width
  HEARTH: { x: 0, z: 16 },
  HOUSES: [
    { id: 'home', x: -10, z: 37, r: 3.1, shape: 'round', gap: -P * 0.4 }, { id: 'h2', x: 8, z: 42, r: 2.8, shape: 'round', gap: -P * 0.55 }, { id: 'h3', x: 25, z: 36, r: 3.0, shape: 'oval', gap: -P * 0.72 },
    { id: 'h4', x: 37, z: 20, r: 2.7, shape: 'round', gap: P }, { id: 'h5', x: -28, z: 31, r: 2.9, shape: 'round', gap: -P * 0.3 }, { id: 'h6', x: -38, z: 17, r: 2.6, shape: 'round', gap: 0 },
    { id: 'h7', x: 44, z: 0, r: 2.9, shape: 'rect', gap: P * 0.85 }, { id: 'h8', x: 1, z: -23, r: 3.0, shape: 'rect', gap: P * 0.5 },
  ],
  STATIONS: { grind: { x: 11, z: 24 }, knap: { x: -14, z: 20 }, hides: { x: 18, z: 13 }, storage: { x: -17, z: 4 }, weave: { x: -2, z: 28 }, trough: { x: 9, z: 6 } },
  QUARRY: { x: 66, z: -36, r: 11 },
  FLINT: [{ x: -118, z: -74, r: 13 }, { x: 92, z: 34, r: 8 }], BASALT: [{ x: 196, z: 20, r: 11 }, { x: -96, z: 88, r: 7 }], OCHRE: [{ x: 60, z: -124, r: 7 }], SPRING: { x: 210, z: -62 },
  ZONES: {
    einkorn: [{ x: 92, z: -92, r: 50 }, { x: -58, z: 74, r: 30 }], barley: [{ x: -114, z: 30, r: 46 }, { x: 44, z: 78, r: 24 }], lentil: [{ x: 78, z: 60, r: 22 }, { x: -86, z: -20, r: 20 }],
    almond: [{ x: 130, z: 132, r: 46 }, { x: -44, z: -108, r: 32 }, { x: 56, z: -76, r: 16 }], pistachio: [{ x: 184, z: 96, r: 40 }, { x: -100, z: -106, r: 38 }, { x: -70, z: 44, r: 18 }], oak: [{ x: -190, z: -120, r: 60 }, { x: 40, z: 194, r: 44 }],
    hawthorn: [{ x: -30, z: 98, r: 28 }, { x: 104, z: 60, r: 24 }, { x: -150, z: -20, r: 30 }], reeds: [{ x: -142, z: 166, r: 62 }], herbs: [{ x: 0, z: 0, r: 230 }],
  },
  FAUNA: {
    gazelle: [{ x: 120, z: -160, r: 60, n: 13 }, { x: 0, z: -180, r: 50, n: 10 }], aurochs: [{ x: -190, z: 60, r: 42, n: 6 }], boar: [{ x: -60, z: 196, r: 32, n: 4 }], sheep: [{ x: -120, z: -200, r: 40, n: 5 }], onager: [{ x: 194, z: 40, r: 42, n: 5 }],
    fox: [{ x: -90, z: -70, r: 60, n: 2 }], wolf: [{ x: -200, z: -160, r: 45, n: 2 }], leopard: [{ x: -40, z: -215, r: 40, n: 2 }], crane: [{ x: -122, z: 134, r: 20, n: 6 }], vulture: [{ x: 0, z: -60, r: 90, n: 2 }],
  },
  PATHS: [
    [[0, 16], [2, 44], [12, 78], [10, 112]], [[0, 16], [14, 4], [23, -2], [24, -8]], [[36, -2], [50, -18], [62, -30]],
    [[0, 16], [-12, -2], [-16, -12], [-19, -20]], [[-12, -2], [-28, 0], [-39, 1]], [[0, 16], [20, 25], [33, 34], [52, 62], [84, 84]], [[62, -30], [80, -62], [92, -90]],
  ],
  ROAD: { x: 47, z: 63 },
};

const cakmaktepe = {
  SITE: { id: 'cakmaktepe', tr: 'Çakmaktepe', en: 'Çakmaktepe', rocky: 0.13, tilt: [-0.009, -0.012], arrive: { x: -50, z: 62, yaw: 2.5 } },
  HILLS: [[0, -2, 18, 56, 132], [-205, -60, 26, 14, 100], [190, -190, 32, 14, 120], [218, 60, 20, 10, 90], [-70, -225, 24, 10, 100], [-190, 160, 16, 8, 84]],
  LAKE: { x: 124, z: 178, r: 48, level: 0 },
  STREAM_PTS: [[-186, -152], [-170, -86], [-148, -16], [-118, 50], [-68, 94], [4, 118], [46, 132], [81, 160]],
  ENCLOSURE: { x: 22, z: -20, rInner: 8.0, rOuter: 9.8, depth: 1.8, gap: P * 0.5, gapHalfWidth: 1.4, rampEnd: 15, pillars: 6, emptySocket: 5, pillarR: 7.2, centralOffset: 0 }, // round communal building about 16 m wide, plain standing stones
  KARAHAN: { x: -27, z: -26, rInner: 5.0, rOuter: 6.4, depth: 1.6, gap: P * 0.3, gapHalfWidth: 1.2, rampEnd: 10 },                                                           // older building with the animal skulls
  SAYBURC: { x: -47, z: -2, rInner: 4.2, rOuter: 5.4, depth: 1.2, gap: 0, gapHalfWidth: 1.2, rampEnd: 8 },                                                                   // the building that is being buried
  HEARTH: { x: -2, z: 13 },
  HOUSES: [
    { id: 'home', x: -13, z: 33, r: 3.0, shape: 'round', gap: -P * 0.4 }, { id: 'h2', x: 3, z: 38, r: 2.7, shape: 'round', gap: -P * 0.55 }, { id: 'h3', x: 19, z: 35, r: 2.8, shape: 'round', gap: -P * 0.7 },
    { id: 'h4', x: 33, z: 22, r: 2.6, shape: 'round', gap: P * 0.95 }, { id: 'h5', x: -29, z: 27, r: 2.8, shape: 'round', gap: -P * 0.3 }, { id: 'h6', x: -37, z: 13, r: 2.6, shape: 'round', gap: 0 },
    { id: 'h7', x: 41, z: 5, r: 2.7, shape: 'round', gap: P * 0.9 }, { id: 'h8', x: -6, z: -18, r: 2.9, shape: 'round', gap: P * 0.5 },
  ],
  STATIONS: { grind: { x: 9, z: 22 }, knap: { x: -16, z: 15 }, hides: { x: 15, z: 11 }, storage: { x: -19, z: 3 }, weave: { x: -4, z: 25 }, trough: { x: 6, z: 4 } },
  QUARRY: { x: 64, z: -34, r: 11 },
  FLINT: [{ x: -110, z: -70, r: 15 }, { x: 94, z: 26, r: 10 }], BASALT: [{ x: 192, z: -30, r: 11 }, { x: -90, z: 92, r: 6 }], OCHRE: [{ x: -66, z: -122, r: 8 }], SPRING: { x: -186, z: -152 },
  ZONES: {
    einkorn: [{ x: 92, z: -92, r: 38 }, { x: -58, z: 72, r: 24 }], barley: [{ x: 116, z: 70, r: 34 }, { x: 40, z: 78, r: 20 }], lentil: [{ x: 70, z: 56, r: 18 }, { x: -84, z: -14, r: 18 }],
    almond: [{ x: 150, z: 110, r: 44 }, { x: -40, z: -102, r: 36 }, { x: 54, z: -74, r: 20 }], pistachio: [{ x: 180, z: 30, r: 46 }, { x: -92, z: -108, r: 42 }, { x: -72, z: 40, r: 20 }], oak: [{ x: 120, z: -170, r: 60 }, { x: -10, z: 192, r: 46 }],
    hawthorn: [{ x: 34, z: 98, r: 26 }, { x: 108, z: 104, r: 24 }, { x: -140, z: 100, r: 30 }], reeds: [{ x: 124, z: 178, r: 62 }], herbs: [{ x: 0, z: 0, r: 230 }],
  },
  FAUNA: {
    gazelle: [{ x: 120, z: -150, r: 60, n: 14 }, { x: 10, z: -185, r: 50, n: 11 }], aurochs: [{ x: 194, z: 110, r: 36, n: 4 }], boar: [{ x: 60, z: 198, r: 32, n: 5 }], sheep: [{ x: -205, z: -50, r: 40, n: 9 }], onager: [{ x: 196, z: 10, r: 42, n: 6 }],
    fox: [{ x: -90, z: -70, r: 60, n: 3 }], wolf: [{ x: -200, z: 150, r: 45, n: 3 }], leopard: [{ x: 190, z: -200, r: 40, n: 1 }], crane: [{ x: 100, z: 142, r: 18, n: 4 }], vulture: [{ x: 0, z: -60, r: 90, n: 3 }],
  },
  PATHS: [
    [[-2, 13], [3, 27], [11, 38], [10, 78], [10, 112]], [[-2, 13], [12, 4], [21, -2], [22, -8]], [[33, 0], [48, -14], [60, -28]],
    [[-2, 13], [-20, -4], [-22, -14], [-24, -20]], [[-20, -4], [-39, -2]], [[-2, 13], [-34, 42], [-50, 62], [-74, 90]], [[60, -28], [80, -60], [92, -90]],
  ],
  ROAD: { x: -45, z: 62 },
};
export const SITES = { karahantepe, sayburc, cakmaktepe };
