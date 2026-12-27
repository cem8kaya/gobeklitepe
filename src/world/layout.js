// World layout: single source of truth for where everything is.
// Units: metres. +X = east, +Z = south, +Y = up. World is 640 x 640 m centred on the settlement.
// No three.js dependency (host-testable).
// v0.4: the exported objects and arrays are filled anew by setLayout(siteId) when the player travels. Read them when you need them;
// anything computed from them at import time has to be computed inside onLayout(() => {...}).
import { SITES } from './sites.js';
export const WORLD_HALF = 320;      // terrain mesh half-extent
export const PLAY_RADIUS = 252;     // the player is softly kept inside this radius
export const LAKE = { x: -150, z: 150, r: 48, level: 0 };
/** Stream control points, spring -> lake (Catmull-Rom smoothed in height.js). */
export const STREAM_PTS = [[205, -120], [170, -70], [140, -10], [118, 55], [70, 98], [10, 118], [-50, 128], [-105, 145]];
export const STREAM_HALF_WIDTH = 3.2; // visible water half width

/** angle convention for gaps/sockets: a = atan2(dz, dx); 0 = +X east, PI/2 = +Z south. */
export const ENCLOSURE = {           // the great T-pillar building (after Goebekli Tepe Building D)
  x: 20, z: -18, rInner: 9.2, rOuter: 11.4, depth: 2.0,
  gap: Math.PI * 0.5, gapHalfWidth: 1.5, // ramped entrance faces south, ramp runs out to r = 17
  rampEnd: 17,
  pillars: 11,                       // ring pillars evenly spaced starting at the gap; index 0 sits just clockwise of the gap
  emptySocket: 5,                    // ring index left empty: the pillar the player helps to raise
  pillarR: 8.6,                      // ring pillar centre radius (embedded in the inner bench)
  centralOffset: 1.9,                // two central pillars at x +- centralOffset
};
/** world position + facing of ring socket i */
export function ringSocket(i) {
  const E = ENCLOSURE, gapA = 0.34;  // leave free angle on both sides of the entrance
  const span = Math.PI * 2 - gapA * 2;
  const a = E.gap + gapA + (span * i) / (E.pillars - 1);
  return { a, x: E.x + Math.cos(a) * E.pillarR, z: E.z + Math.sin(a) * E.pillarR };
}
export const KARAHAN = { x: -32, z: -38, rInner: 4.6, rOuter: 6.0, depth: 2.3, gap: Math.PI * 0.25, gapHalfWidth: 1.2, rampEnd: 11 }; // v0.5: the building on the bedrock floor (after Building E); at Karahantepe the pillar room
export const SAYBURC = { x: -46, z: -6, rInner: 4.4, rOuter: 5.6, depth: 0, gap: 0, gapHalfWidth: 1.3, rampEnd: 8 };                  // v0.5: the rectangular room of troughs, on level ground; at Sayburc the relief room
export const HEARTH = { x: -4, z: 14 };          // communal hearth + gathering ground (r ~7 kept free)
export const HOUSES = [                          // shape: 'round' | 'oval' | 'rect'; gap = doorway direction
  { id: 'home', x: -12, z: 34, r: 3.2, shape: 'round', gap: -Math.PI * 0.4 },
  { id: 'h2', x: 4, z: 39, r: 2.8, shape: 'round', gap: -Math.PI * 0.55 },
  { id: 'h3', x: 20, z: 34, r: 3.0, shape: 'oval', gap: -Math.PI * 0.7 },
  { id: 'h4', x: 32, z: 19, r: 2.6, shape: 'round', gap: Math.PI * 0.95 },
  { id: 'h5', x: -28, z: 28, r: 3.0, shape: 'oval', gap: -Math.PI * 0.3 },
  { id: 'h6', x: -36, z: 14, r: 2.7, shape: 'round', gap: 0 },
  { id: 'h7', x: -29, z: -10, r: 3.1, shape: 'rect', gap: Math.PI * 0.25 },
  { id: 'h8', x: -12, z: -16, r: 3.3, shape: 'rect', gap: Math.PI * 0.5 },
];
/** v0.3: free places at the edge of the village where the player may build a house of their own */
export const PLOTS = [
  { id: 'north', x: -14, z: -38, tr: 'Kuzey sırtı', en: 'North ridge' },
  { id: 'east', x: 42, z: 9, tr: 'Doğu yamacı', en: 'East slope' },
  { id: 'west', x: -48, z: -34, tr: 'Batı ucu', en: 'West end' },
  { id: 'quarry', x: 57, z: -13, tr: 'Taş ocağı yolu', en: 'Quarry path' },
];
/** v0.5: a few steps of ground past Sela's doorstep where picked seed is put into the earth */
export const TRIAL_PLOT = { x: 29, z: 43, r: 2.3 };
/** v0.3: drive-hunt trap after the stone-walled "desert kites" around the Harran plain. Two low walls lead from the open mouth
 *  (facing `dir`, angle = atan2(dz,dx)) to the gate; behind it lies a walled enclosure. */
export const KITE = { x: -20, z: -160, dir: 0.05, half: 0.34, arm: 82, gateHalf: 2.6, r: 10.5, cx: -20 - Math.cos(0.05) * 11.5, cz: -160 - Math.sin(0.05) * 11.5 };
/** distance to the nearest kite wall; `inside` = between the arms */
export function kiteInfo(x, z) {
  const K = KITE, dx = x - K.x, dz = z - K.z, c = Math.cos(K.dir), s = Math.sin(K.dir), a = dx * c + dz * s, l = -dx * s + dz * c; let d = Math.abs(Math.hypot(x - K.cx, z - K.cz) - K.r);
  for (const sg of [-1, 1]) { const ux = Math.cos(K.half), uz = sg * Math.sin(K.half), t = Math.max(0, Math.min(K.arm, a * ux + (l - sg * K.gateHalf) * uz)); d = Math.min(d, Math.hypot(a - ux * t, l - sg * K.gateHalf - uz * t)); }
  if (SITE.id !== 'home') return { d: 1e9, inside: false, along: a, lateral: l, pen: false }; const inside = a > 0 && a < K.arm * Math.cos(K.half) && Math.abs(l) < K.gateHalf + a * Math.tan(K.half); return { d, inside, along: a, lateral: l, pen: Math.hypot(x - K.cx, z - K.cz) < K.r };
}
export const STATIONS = {                        // work places in the settlement
  grind: { x: 6, z: 23 }, knap: { x: -17, z: 15 }, hides: { x: 14, z: 12 },
  storage: { x: -20, z: 3 }, weave: { x: -5, z: 25 }, trough: { x: 5, z: 6 },
};
export const QUARRY = { x: 64, z: -34, r: 11 };  // limestone quarry with the unfinished T-pillar
export const FLINT = [{ x: -128, z: -62, r: 13 }, { x: 96, z: 28, r: 8 }];
export const BASALT = [{ x: 196, z: -28, r: 12 }, { x: -92, z: 96, r: 7 }];
export const OCHRE = [{ x: -70, z: -120, r: 7 }];
export const SPRING = { x: 205, z: -120 };       // rocky spring feeding the stream
/** plant zones, densities are 0..1 at the centre, falling to 0 at r */
export const ZONES = {
  einkorn: [{ x: 96, z: -88, r: 46 }, { x: -60, z: 74, r: 26 }],
  barley: [{ x: -112, z: 34, r: 38 }, { x: 40, z: 78, r: 20 }],
  lentil: [{ x: 74, z: 58, r: 20 }, { x: -84, z: -14, r: 18 }],
  almond: [{ x: 128, z: 118, r: 56 }, { x: -40, z: -100, r: 34 }, { x: 52, z: -72, r: 18 }],
  pistachio: [{ x: 180, z: 60, r: 50 }, { x: -96, z: -100, r: 40 }, { x: -70, z: 40, r: 20 }],
  oak: [{ x: -185, z: -110, r: 74 }, { x: 30, z: 190, r: 50 }],
  hawthorn: [{ x: -30, z: 100, r: 32 }, { x: 104, z: 86, r: 26 }, { x: -150, z: -30, r: 30 }],
  reeds: [{ x: -150, z: 150, r: 62 }],           // only on the shore: use shore mask
  herbs: [{ x: 0, z: 0, r: 230 }],
};
/** animal home ranges */
export const FAUNA = {
  gazelle: [{ x: 120, z: -165, r: 60, n: 12 }, { x: 10, z: -190, r: 50, n: 9 }],
  aurochs: [{ x: -185, z: 70, r: 40, n: 4 }],
  boar: [{ x: -80, z: 195, r: 34, n: 5 }],
  sheep: [{ x: 205, z: 175, r: 38, n: 6 }],
  onager: [{ x: 190, z: 20, r: 45, n: 5 }],
  fox: [{ x: -90, z: -70, r: 60, n: 2 }],
  wolf: [{ x: -200, z: -150, r: 45, n: 3 }],
  leopard: [{ x: 195, z: -205, r: 40, n: 1 }],
  crane: [{ x: -128, z: 118, r: 22, n: 5 }],
  vulture: [{ x: 0, z: -60, r: 90, n: 3 }],
};
/** foot paths, polylines in xz. half width ~1.3 m */
export const PATHS = [
  [[-4, 14], [6, 40], [10, 78], [10, 112]],                    // hearth -> stream (water route)
  [[-4, 14], [12, 6], [20, 0], [20, -6]],                      // hearth -> enclosure entrance
  [[32, 2], [48, -14], [60, -28]],                             // to the quarry
  [[-4, 14], [-22, 2], [-26, -26], [-28, -34]],                // to the building on the rock
  [[-22, 2], [-40, -6]],                                       // to the room of troughs
  [[-4, 14], [-34, 40], [-60, 74]],                            // to the western wild wheat
  [[60, -28], [80, -60], [96, -88]],                           // to the eastern wild wheat
];

/** v0.4 -- the place itself: id, name, tilt of the land, extra bare rock (0..), where a traveller arrives */
export const SITE = { id: 'home', tr: 'Göbeklitepe', en: 'Göbeklitepe', rocky: 0, tilt: [0.010, -0.012], arrive: { x: -52, z: 60, yaw: 2.4 } };
/** hills as [x, z, height, inner radius, outer radius]; the first one is the tepe */
export const HILLS = [[0, -2, 13, 58, 138], [200, -220, 24, 12, 105], [-215, -45, 13, 10, 80], [215, 185, 14, 10, 90]];
/** cairn where journeys begin and end (interact kind 'road') */
export const ROAD = { x: -46, z: 61 };
const LIVE = { SITE, HILLS, ROAD, LAKE, STREAM_PTS, ENCLOSURE, KARAHAN, SAYBURC, HEARTH, HOUSES, STATIONS, QUARRY, FLINT, BASALT, OCHRE, SPRING, ZONES, FAUNA, PATHS };
const HOME = structuredClone(LIVE), watchers = [];
/** runs fn now and again after every setLayout, in the order of registration (= import order) */
export function onLayout(fn) { watchers.push(fn); fn(); return fn; }
export function setLayout(id = 'home') {
  if (SITE.id === id) return false; const src = id === 'home' ? HOME : SITES[id]; if (!src) throw new Error('unknown site ' + id);
  for (const k in LIVE) { const t = LIVE[k], v = structuredClone(src[k]); if (Array.isArray(t)) { t.length = 0; t.push(...v); } else { for (const q in t) delete t[q]; Object.assign(t, v); } }
  for (const fn of watchers) fn(); return true;
}
