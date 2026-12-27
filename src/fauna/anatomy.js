// Anatomical specs, traced as dorsal/ventral contours of the standing animal in side view. Units: cm. +Z forward, +Y up.
// body/head rows: [zTop, yTop, zBottom, yBottom, halfWidth, bone, widestAt 0..1, roundness top, roundness bottom]
//   bone: 0 pelvis, 1 loin, 2 chest, 3 lower neck, 4 upper neck, 5 head (fractions blend)
// joints: spine [z,y]; limbs [x,y,z] = pivot, stifle/elbow, hock/carpus, fetlock, toe.
// Proportions follow published shoulder heights and body lengths of the living species (aurochs: Holocene bull skeletons, 1.6-1.8 m at the withers).
import { hex, mix, mul, smoothstep, clamp, noise2, M } from './loft.js';
const H = hex, n3 = (x, y, z, f) => noise2(x * f + 3.1, (y + z * 1.3) * f, 7) * 0.5 + noise2((z - y) * f, x * f - 9.2, 8) * 0.5;
const near = (z, y, a, b, r) => Math.exp(-((z - a) ** 2 + (y - b) ** 2) / (r * r));
const leaf = (t) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)), 0.75), point = (t) => (1 - t) * (0.86 + 0.6 * t) + 0.03, round = (t) => Math.sqrt(Math.max(0.002, 1 - Math.pow(t, 2.6))) * (0.82 + 0.25 * t);

export const SPEC = {};

/* ---------------- goitered gazelle, Gazella subgutturosa ---------------- */
{ const back = H('#b48a5a'), flank = H('#c9a274'), band = H('#8d6440'), belly = H('#f2eadb'), white = H('#f6f0e4'), dark = H('#251a12'), leg = H('#d3b489'), brown = H('#6b4a30');
  SPEC.gazelle = {
    body: [[-35.5, 64, -35, 56, 3, 0], [-32.5, 69, -33.5, 50, 7.6, 0, 0.55], [-25, 72.4, -27, 45.5, 10, 0, 0.55, 2.2], [-15, 73.2, -16, 45, 9.6, 0.5, 0.5, 1.9], [-5, 72, -5, 44, 10.3, 1, 0.48, 1.8], [5, 70.8, 5, 41.8, 11, 1.6, 0.45, 1.75], [14, 70.6, 15, 40, 10.8, 2, 0.45, 1.7, 1.8], [21, 71.4, 24, 40.5, 9.8, 2.1, 0.45, 1.7, 1.7], [25.5, 73.4, 32.5, 45.5, 8.2, 2.5, 0.45, 1.8], [28.5, 77.4, 37, 53, 6.3, 2.95, 0.48], [31.5, 83, 39.8, 63, 5.0, 3.3, 0.5], [34.6, 89.5, 42, 73.5, 4.3, 3.8, 0.5], [37.6, 95.5, 44.4, 83, 4.1, 4.3, 0.5], [40, 99.8, 46.5, 90, 4.0, 4.8, 0.5]],
    sub: 2, seg: 18,
    head: [[39.6, 100, 43.6, 91, 2.7, 5], [41.6, 102.3, 45.6, 88.6, 4.2, 5, 0.6], [45.4, 102.3, 48.2, 87, 4.8, 5, 0.62], [49.4, 99.6, 51.2, 86.6, 4.1, 5, 0.6], [53.4, 96, 54.4, 86, 3.05, 5, 0.55], [57, 92.8, 57.4, 85.2, 2.5, 5], [60, 90, 59.4, 84.9, 2.25, 5], [61.6, 88.2, 60.8, 85.6, 1.3, 5]],
    headBumps: [[3.2, 98.8, 48, 2, 2, 2.6, 0.55], [2.4, 94, 50, 2, 2, 2.5, -0.35]],
    joints: { trunk: [-1, 57], pelvis: [-13, 66], chest: [7, 60], neck1: [27, 63], neck2: [35.5, 81], head: [42, 96], hind: [[5.8, 59.5, -23.5], [7.4, 45, -14.5], [5.8, 29.5, -31], [5.4, 8.2, -28.2], [5.4, 0, -24.2]], fore: [[6.6, 56.5, 24], [6.8, 42.5, 19.2], [5.6, 24.5, 21.6], [5.2, 8.2, 21.2], [5.2, 0, 25]] },
    limbs: { fore: { u: 0.98, uw: 0.95, d: 0.98, dw: 0.98 }, hind: { u: 1.0, uw: 1.0, d: 1.0, dw: 1.0 } }, hoof: { h: 3.4, f: 3.3, b: 1.9, w: 1.85, col: H('#1c1612') },
    ear: { at: [3.3, 101, 42.6], dir: [0.62, 0.78, -0.24], face: [0.62, 0.1, 0.78], len: 13, w: 2.9, prof: leaf, cup: 0.7, bend: 0.6 },
    // lyrate horns: back and out, then tips forward and inward
    horn: { pts: [[1.9, 102.3, 45.6], [2.6, 107, 43.6], [4.6, 112.5, 40.5], [7.6, 118, 38.2], [9.6, 123.5, 38], [9.4, 128.5, 40], [7.6, 132.5, 43]], r: 1.45, taper: 0.75, ring: 0.16, n: 22, seg: 7, col: (t) => mix(H('#3a2f26'), H('#17120e'), t * 1.4) },
    eye: { z: 48.6, y: 97.4, r: 1.75, in: 0.45, col: H('#1a100a') },
    tail: { pts: [[-34.6, 66.5], [-37.8, 62], [-39, 57], [-39, 51.5]], r: [[1.5, 1.7], [1.3, 1.9], [1.3, 1.9], [0.4, 0.6]], n: 8 },
    tailRun: [1.5, 0.35, 0.25], tailAlert: [0.1, 0, 0], tailSwish: 0.35, tailRate: 5, neckRun: [0.18, 0.05, -0.14], neckRest: [0.16, 0.06, -0.12], neckReach: 0.42, neckHalf: 0.045, flex: 1.15, grazeHead: 66,
    speeds: { walk: 1.0, trot: 3.8, run: 12.5 },
    paint: {
      body: (u, h, x, y, z) => { const e = n3(x, y, z, 0.16) * 0.05; if (z < -30.5 && Math.abs(x) < 7.5 && y < 70) return mix(white, back, smoothstep(66, 70, y)); if (z > 30) { const thr = smoothstep(0.5, 0.2, h + e); return mix(mix(back, flank, 0.45), white, thr * 0.95); } let c = mix(flank, back, smoothstep(0.55, 0.85, h + e)); const b = smoothstep(0.3, 0.36, h + e) * smoothstep(0.52, 0.42, h + e) * smoothstep(-24, -14, z) * smoothstep(24, 12, z); c = mix(c, band, b * 0.75); return mix(belly, c, smoothstep(0.27, 0.34, h + e)); },
      head: (u, h, x, y, z) => { let c = mix(white, back, smoothstep(0.55, 0.72, h) * smoothstep(0.92, 0.5, u) * 0.8); c = mix(c, H('#e9dcc3'), 0.3); const ax = Math.abs(x); const l = Math.abs((97 - y) - (z - 48.6) * 0.92); c = mix(c, brown, smoothstep(1.6, 0.4, l) * smoothstep(47.5, 50, z) * smoothstep(60, 56, z) * smoothstep(1.2, 2.2, ax) * 0.85); c = mix(c, dark, near(z, y, 48.6, 97.4, 2.1) * smoothstep(2, 3, ax)); if (z > 59.8 && y > 86.2) c = dark; return c; },
      nose: (x, y, z) => z > 60.3 && y > 86.4,
      leg: (hind, y, h, x, z, b) => { let c = mix(leg, flank, smoothstep(20, 42, y)); const inner = Math.abs(x) < 5.2; c = mix(c, white, inner ? 0.65 : hind && z < -30 && y > 34 ? 0.55 : 0.12); if (!hind && b > 1.9 && b < 2.12 && h > 0.6) c = mix(c, brown, 0.35); if (b > 3.3) c = mix(c, brown, 0.3); return c; },
      ear: (t, inn) => (inn ? mix(H('#d9c3a2'), H('#8d7458'), 0.3) : mix(back, dark, smoothstep(0.75, 1, t) * 0.6)), tail: (t) => mix(back, dark, smoothstep(0.05, 0.3, t)) } };
}
/* ---------------- aurochs, Bos primigenius ---------------- */
{ const coat = H('#3b291d'), low = H('#281c14'), stripe = H('#86683f'), ring = H('#d8c9ae'), nose = H('#15100d'), curl = H('#5a3820');
  SPEC.aurochs = {
    body: [[-91, 136, -90, 120, 6, 0], [-87.5, 148.5, -88, 108, 17, 0, 0.55], [-76, 157, -77, 97, 23, 0, 0.6, 2.2], [-57, 159, -57, 92, 24, 0.4, 0.58, 1.9], [-32, 155.5, -31, 86, 28.5, 1, 0.5, 1.75], [-6, 155.5, -4, 79, 33, 1.5, 0.47, 1.75], [17, 162, 20, 74.5, 32, 2, 0.46, 1.6, 1.8], [36, 171.5, 42, 73, 28.5, 2, 0.45, 1.5, 1.7], [50, 174, 61, 79, 25.5, 2.3, 0.45, 1.55, 1.6], [64, 172, 76, 89, 21.5, 2.8, 0.47, 1.7, 1.5], [78, 168, 88, 102, 18, 3.3, 0.5, 1.9, 1.5], [91, 165, 98, 115, 15.5, 3.9, 0.52, 2, 1.6], [102, 163.5, 107, 127, 13.5, 4.6, 0.52]],
    sub: 2, seg: 18,
    bumps: [[24, 140, 34, 12, 20, 11, 3.6], [19, 147, -60, 9, 9, 8, 3], [28, 122, -40, 14, 16, 9, -3.4], [28, 124, 14, 12, 26, 7, -2.2], [10, 100, 62, 14, 16, 12, 2]],
    head: [[100, 163, 105, 131, 10, 5], [105.5, 168, 113, 125, 14.5, 5, 0.6], [113.5, 166.5, 121, 119.5, 15.5, 5, 0.62, 2.3], [122.5, 158, 128, 114.5, 13.4, 5, 0.6, 2.4], [132, 146.5, 134.5, 109.5, 10.8, 5, 0.55, 2.4], [141, 134.5, 140.5, 104.8, 9.8, 5, 0.5, 2.4], [148, 125, 145.4, 101.6, 10.4, 5, 0.5, 2.6], [153, 117.4, 150, 102.6, 8.8, 5, 0.5, 2.6], [154.6, 113.5, 152, 106, 5.4, 5]],
    headBumps: [[10, 151, 121, 4, 4, 5, 1.4], [0, 160, 115, 8, 7, 7, 1.6], [12, 128, 118, 6, 7, 7, 1.2]], meltHead: 0.12,
    joints: { trunk: [-6, 122], pelvis: [-44, 142], chest: [18, 128], neck1: [60, 138], neck2: [82, 140], head: [104, 150], hind: [[17.5, 134, -60], [24, 100, -40], [18.5, 60, -78], [16.5, 17, -72], [16.5, 0, -62.5]], fore: [[20, 124, 50], [22, 91, 38], [17.5, 51, 44], [16, 17, 43], [16, 0, 52]] },
    limbs: { fore: { u: 2.85, uw: 2.95, d: 3.3, dw: 3.3 }, hind: { u: 2.75, uw: 2.85, d: 3.2, dw: 3.2 } }, hoof: { h: 8.8, f: 9.4, b: 6.8, w: 6.9, col: H('#17120e') },
    ear: { at: [11.5, 155.5, 106], dir: [0.93, -0.05, -0.36], face: [0.3, -0.25, 0.9], len: 22, w: 5.6, prof: leaf, cup: 0.65 },
    // forward-curved horns: out, forward, then up and in
    horn: { pts: [[8, 163, 107], [21, 166.5, 106], [35, 166.5, 111], [44, 167.5, 124], [44, 173, 139], [37, 182, 149], [29, 191, 151]], r: 5.6, taper: 0.62, n: 17, seg: 8, up: [0, 0, 1], col: (t) => mix(mix(H('#8f8468'), H('#cfc3a4'), smoothstep(0, 0.18, t)), H('#1d1813'), smoothstep(0.62, 0.86, t)) },
    eye: { z: 122.5, y: 150.5, r: 2.9, in: 0.5, col: H('#120b07') },
    tail: { pts: [[-90, 146], [-97, 128], [-99, 103], [-98, 76], [-97, 58]], r: [[3.2, 3.4], [2, 2.2], [1.7, 1.8], [3.2, 3.2], [1, 1]], n: 11 },
    tailRun: [0.5, 0.2, 0.2], tailSwish: 0.3, tailRate: 1.4, neckRun: [0.1, 0.05, 0.02], neckRest: [0.18, 0.1, 0.05], neckWalk: [0.12, 0.05, 0.02], neckCharge: [0.42, 0.22, 0.42], neckReach: 0.62, neckHalf: 0.14, flex: 0.45, grazeHead: 70, neckDead: [0.15, 0.1, -0.1],
    speeds: { walk: 1.15, trot: 3.6, run: 9.6 },
    paint: {
      body: (u, h, x, y, z) => { const e = n3(x, y, z, 0.06) * 0.06; let c = mix(low, coat, smoothstep(0.1, 0.7, h + e)); c = mix(c, H('#3d281a'), smoothstep(0.62, 0.9, h + e) * smoothstep(30, -40, z) * 0.7); return mix(c, stripe, smoothstep(4.6, 1.6, Math.abs(x) + e * 20) * smoothstep(0.8, 0.95, h) * smoothstep(75, 40, z)); },
      head: (u, h, x, y, z) => { let c = mix(low, coat, 0.6); c = mix(c, curl, near(z, y, 113, 163, 9) * 0.8); const r = smoothstep(138, 142, z + (120 - y) * 0.25) * smoothstep(152, 149, z); c = mix(c, ring, r * 0.95); if (z > 149.8) c = nose; return c; }, nose: (x, y, z) => z > 150.4,
      leg: (hind, y, h, x) => mix(mix(low, coat, smoothstep(60, 110, y)), H('#6b563c'), Math.abs(x) < (hind ? 14 : 13) && y < 100 ? 0.25 : 0), ear: (t, inn) => (inn ? H('#7a6248') : coat), tail: (t) => mix(coat, low, t) } };
}
/* ---------------- wild boar, Sus scrofa ---------------- */
{ const coat = H('#4b4035'), grey = H('#7d705f'), low = H('#2a231d'), black = H('#17120f'), pink = H('#6a5349');
  SPEC.boar = {
    body: [[-57, 62, -56.5, 54, 3.5, 0], [-54, 70, -54.5, 47.5, 9.5, 0, 0.5], [-44, 76.5, -45, 43, 12.6, 0, 0.56, 1.9], [-26, 80, -26, 41, 13.8, 0.6, 0.54, 1.8], [-6, 84, -6, 37, 17, 1.2, 0.48, 1.65], [12, 89, 14, 34, 18.6, 1.9, 0.47, 1.5], [26, 91.5, 30, 35, 17.4, 2, 0.46, 1.45, 1.9], [37, 90, 42, 38.5, 15.8, 2.5, 0.46, 1.5, 2], [47, 85.5, 51, 41, 14.2, 3.2, 0.47, 1.6, 2], [54, 81.5, 57, 42, 12.6, 4.2, 0.48]],
    sub: 2, seg: 16, neckMax: 0.75,
    head: [[45, 85, 49, 43, 11.5, 5, 0.45, 1.8], [51, 83, 54, 39.5, 13, 5, 0.42, 1.9], [59, 77.5, 60, 37, 12.2, 5, 0.42, 1.9], [67, 70, 67, 35.8, 9.8, 5, 0.45, 2], [75, 62.6, 74.5, 34.8, 7.4, 5, 0.48, 2], [83.5, 55.6, 82, 34.2, 5.7, 5, 0.5, 2.1], [91.5, 49.8, 89.5, 34.2, 4.8, 5, 0.52, 2.2], [97, 46.4, 95, 35.4, 4.8, 5, 0.5, 2.3], [98.2, 45.2, 96.6, 36.4, 4.2, 5, 0.5, 2.3]],
    headBumps: [[8, 62, 67, 3.5, 4, 4, 0.9], [9, 47, 62, 5, 6, 6, 1.3]], meltHead: 0.16,
    joints: { trunk: [-4, 60], pelvis: [-28, 70], chest: [14, 62], neck1: [42, 64], neck2: [48, 63], head: [54, 62], hind: [[9.2, 60, -39], [11.6, 42, -27], [9, 24, -46.5], [8.4, 7.4, -42.5], [8.4, 0, -37.5]], fore: [[11, 60, 24], [11, 39.5, 17], [8.6, 21.5, 20.5], [8, 7.6, 20], [8, 0, 24.5]] },
    limbs: { fore: { u: 1.5, uw: 1.6, d: 1.75, dw: 1.75 }, hind: { u: 1.4, uw: 1.55, d: 1.65, dw: 1.65 } }, hoof: { h: 4, f: 4.4, b: 3.3, w: 3.0, col: H('#120e0b') },
    ear: { at: [7.4, 77, 54.5], dir: [0.42, 0.86, 0.02], face: [0.55, -0.1, 0.8], len: 13.5, w: 4.8, prof: point, cup: 0.5 },
    horn: { pts: [[4.1, 41.5, 85], [5.6, 41.8, 86], [6.7, 44.5, 86.5], [6.6, 48.3, 85.2], [6, 51, 83]], r: 1.0, taper: 0.7, n: 6, seg: 5, fixed: true, col: () => H('#d9ccb0') }, // tusks
    eye: { z: 67.5, y: 62.3, r: 1.15, in: 0.4, col: H('#0d0806') },
    tail: { pts: [[-55.5, 67], [-60, 61], [-61, 52], [-60.5, 42]], r: [[1.4, 1.4], [0.9, 0.9], [0.8, 0.8], [1.7, 1.9], [0.5, 0.5]], n: 8 },
    ridges: [{ rows: [[-42, 77, -42, 72, 2, 0], [-20, 84, -20, 76, 3, 0.8], [0, 89.6, 0, 80, 3.6, 1.3], [18, 94.6, 18, 84, 4, 2], [32, 95.6, 33, 84, 4, 2.2], [44, 90.6, 46, 80, 3.6, 3], [54, 83.6, 55.5, 75, 2.4, 4.8]], jag: 1.5, sub: 6 }],
    tailRun: [2.0, 0.3, 0.2], tailSwish: 0.3, tailRate: 3, neckRun: [0.02, 0, -0.05], neckRest: [0.06, 0.02, 0.05], neckWalk: [0.08, 0.04, 0.05], neckCharge: [0.15, 0.1, 0.2], neckReach: 0.4, neckHalf: 0.1, flex: 0.6, grazeHead: 58, neckDead: [0.05, 0, -0.05], earBack: 0.5,
    speeds: { walk: 1.0, trot: 3.0, run: 9.2 },
    paint: {
      body: (u, h, x, y, z) => { const e = n3(x, y, z, 0.14) * 0.22; let c = mix(low, coat, smoothstep(0.08, 0.5, h + e)); return mix(c, grey, smoothstep(0.4, 0.75, h + e) * 0.45 * smoothstep(-50, 10, z)); },
      head: (u, h, x, y, z) => { const e = n3(x, y, z, 0.2) * 0.2; let c = mix(coat, low, smoothstep(0.4, 0.9, u)); c = mix(c, grey, smoothstep(0.62, 0.3, h) * smoothstep(0.05, 0.3, u) * smoothstep(0.75, 0.5, u) * (0.6 + e)); if (z > 95.8) c = pink; return mix(c, black, near(z, y, 67.5, 62.3, 2.2)); }, nose: (x, y, z) => z > 96,
      leg: (hind, y) => mix(black, coat, smoothstep(22, 50, y)), ear: (t, inn) => (inn ? H('#4a3a30') : mix(coat, black, 0.5)), tail: (t) => mix(coat, black, t), ridge: (i, u, h) => mix(coat, black, 0.45 + h * 0.4) } };
}
/* ---------------- Anatolian wild sheep, Ovis gmelini ---------------- */
{ const coat = H('#96602f'), dark = H('#38241a'), saddle = H('#d8c3a0'), white = H('#efe7d8'), face = H('#b99b78');
  SPEC.sheep = {
    body: [[-44, 72, -43.5, 62, 4, 0], [-41, 79, -42, 54, 11, 0, 0.55], [-31, 82.6, -33, 49, 14, 0, 0.55, 2.3], [-15, 83, -15, 47, 14.8, 0.6, 0.5, 2.0], [3, 82.4, 3, 45, 15.8, 1.4, 0.48, 1.9], [17, 83.4, 19, 43.6, 15.4, 2, 0.46, 1.85], [27, 85.4, 32, 45.5, 13.5, 2.2, 0.46, 1.8], [34, 89, 41, 53, 11.2, 2.7, 0.47], [39.4, 95, 47, 63, 9.4, 3.2, 0.5], [44.4, 102, 51.6, 75.5, 8.0, 3.9, 0.5], [48.6, 108.5, 55, 87.5, 7.2, 4.6, 0.52]],
    sub: 2, seg: 18,
    head: [[47, 109, 52, 92, 4.6, 5], [50.5, 112.6, 55, 89.8, 6.7, 5, 0.6], [55.4, 111.8, 59, 87.4, 7, 5, 0.62], [60, 107.2, 62.6, 86, 5.9, 5, 0.58], [64.6, 101.6, 66, 84.6, 4.6, 5, 0.52], [69, 95.4, 69, 82.8, 3.9, 5], [72.2, 90.4, 71.2, 81.8, 3.4, 5], [73.6, 87.4, 72.4, 83.2, 2, 5]],
    headBumps: [[5, 104.6, 58.5, 2.6, 2.6, 3, 0.7], [0, 100, 66, 3, 5, 4, 0.5]], meltHead: 0.07,
    joints: { trunk: [-2, 64], pelvis: [-17, 74], chest: [9, 68], neck1: [33, 72], neck2: [43, 86], head: [51, 101], hind: [[8.4, 68, -29], [10.6, 51, -18.5], [8, 32.5, -37], [7.4, 9.2, -33.5], [7.4, 0, -29]], fore: [[9.2, 65, 27], [9.6, 47.5, 20.6], [8, 27.6, 24], [7.4, 9.2, 23.4], [7.4, 0, 27.8]] },
    limbs: { fore: { u: 1.2, uw: 1.25, d: 1.25, dw: 1.3 }, hind: { u: 1.2, uw: 1.25, d: 1.24, dw: 1.28 } }, hoof: { h: 4.2, f: 4, b: 2.5, w: 2.4, col: H('#2a221b') },
    ear: { at: [5.8, 105, 53], dir: [0.9, 0.2, -0.38], face: [0.4, 0.1, 0.9], len: 10, w: 2.6, prof: leaf, cup: 0.7 },
    // ram horns: up, back, around and forward again below the ear
    horn: { pts: [[2.8, 107.5, 57.5], [4.6, 117, 55], [8.6, 122.5, 45.5], [13, 119.5, 36.5], [16.5, 111, 32], [18.4, 101.5, 35], [18.6, 95.4, 42.5], [17.4, 94.4, 50]], r: 4.1, taper: 0.8, ring: 0.1, n: 26, seg: 8, flat: 0.78, col: (t) => mix(H('#8d7957'), H('#5b4b36'), t) },
    eye: { z: 59, y: 103.8, r: 1.6, in: 0.42, col: H('#4a3216') },
    tail: { pts: [[-43.6, 75], [-46, 70], [-46.6, 66], [-46, 62]], r: [[1.4, 1.8], [1.2, 1.8], [1, 1.6], [0.4, 0.6]], n: 5 },
    tailRun: [0.5, 0.1, 0], tailSwish: 0.15, tailRate: 6, neckRun: [0.25, 0.1, -0.2], neckRest: [0.2, 0.08, -0.05], neckReach: 0.42, neckHalf: 0.08, flex: 0.75, grazeHead: 68, neckCharge: [0.5, 0.2, 0.5],
    speeds: { walk: 1.0, trot: 3.4, run: 10.5 },
    paint: {
      body: (u, h, x, y, z) => { const e = n3(x, y, z, 0.13) * 0.09; if (z < -37 && y < 77) return mix(white, coat, smoothstep(74, 77.5, y)); let c = mix(coat, H('#a8703c'), h); c = mix(c, saddle, near(z, y, -4, 71, 8.5) * 0.85); const bl = smoothstep(0.2, 0.36, h + e * 1.6); c = mix(dark, c, clamp(0.25 + smoothstep(0.34, 0.5, h + e) + smoothstep(-22, -30, z))); if (z > 24) c = mix(c, dark, smoothstep(0.55, 0.2, h + e) * smoothstep(22, 34, z) * smoothstep(56, 48, z) * 0.95); else c = mix(white, c, bl); return c; },
      head: (u, h, x, y, z) => { let c = mix(coat, face, smoothstep(0.25, 0.6, u)); c = mix(c, white, smoothstep(0.62, 0.86, u) * 0.85 + smoothstep(0.35, 0.05, h) * 0.5 * smoothstep(0.2, 0.4, u)); if (z > 72.2 && y > 84.6) c = H('#3b2f28'); return mix(c, H('#2c1e14'), near(z, y, 59, 103.8, 2.1) * 0.8); }, nose: (x, y, z) => z > 72.8 && y > 85,
      leg: (hind, y, h, x, z, b) => { let c = mix(coat, white, smoothstep(hind ? 34 : 31, hind ? 28 : 24, y)); if (!hind && y > 24 && y < 60 && h > 0.45) c = mix(c, dark, 0.7); if (y > 38 && Math.abs(x) < 7.5) c = mix(c, white, 0.6); return c; }, ear: (t, inn) => (inn ? H('#cbb497') : coat), tail: () => dark } };
}
/* ---------------- onager / Anatolian wild ass, Equus hemionus (hydruntinus) ---------------- */
{ const sand = H('#c39a66'), pale = H('#e9dcc2'), white = H('#f1e9d8'), mane = H('#3a281a'), grey = H('#6f6258');
  SPEC.onager = {
    body: [[-65, 99, -64.5, 84, 5, 0], [-61.5, 109, -62.5, 74, 15.5, 0, 0.56], [-49, 117.6, -51, 65.5, 21, 0, 0.55, 2.3], [-30, 118, -30, 64, 21, 0.6, 0.5, 2.1], [-8, 114.4, -8, 62, 22, 1.3, 0.48, 1.9], [13, 113.4, 15, 60.5, 21.5, 2, 0.46, 1.8], [27, 116, 32, 61.5, 19, 2, 0.46, 1.65], [37, 118.6, 47, 67.5, 15.6, 2.4, 0.46, 1.7], [45, 123, 56, 78, 12.2, 2.9, 0.48, 1.7], [53, 130.6, 62.4, 92, 9.6, 3.3, 0.5, 1.7], [61.4, 139, 69, 107, 8.0, 3.9, 0.5, 1.8], [69, 146.4, 75.6, 121, 7.2, 4.6, 0.5, 1.9]],
    sub: 2, seg: 18,
    head: [[66.5, 146.5, 72, 125, 5, 5], [71.5, 150, 77.4, 119.5, 7.8, 5, 0.6], [78.4, 147.4, 84.4, 115, 9.2, 5, 0.64], [85.6, 139.6, 90.4, 111.4, 8.1, 5, 0.62], [92.8, 130.6, 95, 106.6, 6.8, 5, 0.58], [99.8, 121.8, 99.6, 102.4, 6.1, 5, 0.52, 2.2], [105.6, 113.8, 103, 98.6, 6.5, 5, 0.5, 2.4, 2.3], [109, 107, 106, 98.8, 5.4, 5, 0.5, 2.4, 2.3], [110, 104, 107.6, 100.6, 3, 5]],
    headBumps: [[7, 137.5, 84, 3, 3, 4, 1.0], [8, 125, 81, 4, 6, 5, 0.8]], meltHead: 0.08,
    joints: { trunk: [-4, 90], pelvis: [-26, 106], chest: [14, 96], neck1: [46, 100], neck2: [60, 119], head: [73, 136], hind: [[12, 96, -44], [15, 72, -28], [11, 46.5, -56], [10, 13, -50.5], [10, 0, -44]], fore: [[12.6, 90, 37], [13, 66.5, 28.5], [11, 39.5, 33], [10, 13, 32.4], [10, 0, 38.6]] },
    limbs: { fore: { u: 1.75, uw: 1.75, d: 1.75, dw: 1.75 }, hind: { u: 1.78, uw: 1.75, d: 1.74, dw: 1.72 } }, hoof: { h: 5.4, f: 5, b: 3.8, w: 3.5, col: H('#2b231d') },
    ear: { at: [4.6, 149, 71.5], dir: [0.3, 0.94, -0.1], face: [0.45, 0.05, 0.88], len: 21, w: 4.2, prof: (t) => leaf(t) * 0.98, cup: 0.8 },
    eye: { z: 84.4, y: 137, r: 2.4, in: 0.5, col: H('#150c07') },
    tail: { pts: [[-64, 105], [-69.5, 95], [-71, 80], [-70.5, 64], [-69.5, 48]], r: [[2.4, 2.4], [1.7, 1.7], [1.8, 1.8], [3.4, 3.2], [0.8, 0.8]], n: 10 },
    ridges: [{ rows: [[36, 120.5, 38, 112, 1, 2.4], [44, 128.5, 48, 117, 1.6, 2.9], [51.5, 137.4, 56, 124, 1.8, 3.3], [59.4, 146, 64, 132, 1.8, 3.9], [66.5, 153, 71, 140, 1.7, 4.6], [73.5, 156, 77, 145, 1.3, 5]], jag: 0.7, sub: 4 }],
    tailRun: [0.7, 0.2, 0.1], tailSwish: 0.4, tailRate: 1.7, neckRun: [0.28, 0.1, -0.24], neckRest: [0.2, 0.08, -0.02], neckReach: 0.6, neckHalf: 0.09, flex: 0.6, grazeHead: 74, earBack: 0.9,
    speeds: { walk: 1.35, trot: 4.2, run: 13 },
    paint: {
      body: (u, h, x, y, z) => { const e = n3(x, y, z, 0.09) * 0.07; let c = mix(pale, sand, smoothstep(0.3, 0.44, h + e)); c = mix(white, c, smoothstep(0.16, 0.34, h + e)); if (z < -40) c = mix(c, white, smoothstep(-52, -61, z) * smoothstep(112, 100, y)); if (z > 40) c = mix(white, sand, smoothstep(0.28, 0.5, h + e)); return mix(c, mane, smoothstep(2.6, 0.9, Math.abs(x)) * smoothstep(0.85, 0.95, h) * smoothstep(48, 40, z)); },
      head: (u, h, x, y, z) => { let c = mix(pale, sand, smoothstep(0.35, 0.65, h)); c = mix(c, white, smoothstep(0.62, 0.82, u)); c = mix(c, grey, smoothstep(0.9, 0.98, u)); return mix(c, H('#3a2a1c'), near(z, y, 84.4, 137, 2.6) * 0.9); }, nose: (x, y, z) => z > 107.6,
      leg: (hind, y, h, x, z, b) => { let c = mix(white, sand, smoothstep(58, 86, y) * (hind && z < -55 ? 0.2 : 1)); if (Math.abs(x) < 10) c = mix(c, white, 0.5); return b > 3.3 ? mix(c, H('#b89a74'), 0.4) : c; }, ear: (t, inn) => (inn ? white : mix(sand, mane, smoothstep(0.75, 0.98, t))), tail: (t) => mix(sand, mane, smoothstep(0.35, 0.6, t)), ridge: (i, u, h) => mix(mane, H('#7d5c3c'), 0.15 + (1 - h) * 0.3) } };
}
/* ---------------- red fox, Vulpes vulpes ---------------- */
{ const red = H('#b4622b'), dark = H('#7c4320'), white = H('#efe7da'), black = H('#241912'), grey = H('#a48c74');
  SPEC.fox = {
    body: [[-25.5, 33.4, -25, 29, 2, 0], [-23.6, 36, -24, 25.4, 4.7, 0], [-17.5, 38, -18.4, 22.8, 5.6, 0], [-8, 38.2, -8, 22.4, 5.4, 0.6], [1, 37.8, 1, 20.8, 5.8, 1.5], [9, 38.2, 10, 19.6, 5.9, 2, 0.46, 1.8], [15, 39.6, 18, 20.8, 5.9, 2.3, 0.46], [20, 41.8, 23.6, 25, 5.6, 2.9, 0.48], [24.4, 44.4, 27.6, 31, 5.1, 3.7, 0.5], [27.8, 46.4, 30.6, 35.6, 4.4, 4.5, 0.5]],
    sub: 2, seg: 14, headSeg: 12,
    head: [[26.4, 45.8, 29, 35.6, 4, 5], [29.4, 48.1, 31.6, 34.8, 5.4, 5, 0.42], [33, 48.1, 34.2, 34.6, 5.3, 5, 0.42], [35.9, 46.3, 36.7, 35.3, 3.9, 5, 0.42], [38.2, 43.3, 38.8, 35.9, 2.5, 5, 0.42], [41.2, 41.4, 41.6, 36.2, 1.75, 5, 0.45], [44.2, 40.2, 43.8, 36.8, 1.25, 5], [45.4, 39.4, 44.7, 37.4, 0.85, 5]],
    meltHead: 0.035, joints: { trunk: [-3, 30], pelvis: [-10, 34], chest: [4, 32], neck1: [18.5, 33], neck2: [23.5, 37.5], head: [28.5, 41.5], hind: [[3.8, 31, -17.5], [4.6, 22.6, -11.2], [4, 12, -22.6], [3.8, 2.9, -19.8], [3.8, 0, -16.4]], fore: [[4.1, 29, 13], [4.1, 20.6, 9.4], [3.6, 9.4, 11], [3.6, 2.9, 11.4], [3.6, 0, 14.4]] },
    limbs: { fore: { u: 0.52, uw: 0.56, d: 0.5, dw: 0.5 }, hind: { u: 0.52, uw: 0.54, d: 0.5, dw: 0.5 } }, paw: 0.5,
    ear: { at: [3.4, 46, 31], dir: [0.3, 0.93, -0.06], face: [0.42, 0.05, 0.88], len: 8.6, w: 2.7, prof: point, cup: 0.7 },
    eye: { z: 36.2, y: 42.9, r: 0.72, in: 0.4, fwd: 0.35, col: H('#7a4a16'), pupil: H('#0a0705') },
    tail: { pts: [[-25, 33.4], [-32, 29], [-41, 24], [-51, 20.6], [-61, 20]], r: [[1.7, 1.7], [2.8, 2.8], [4.0, 4.0], [4.3, 4.3], [3.2, 3.2], [0.4, 0.4]], n: 10, seg: 8 },
    tailRun: [0.35, 0.05, 0.02], tailAlert: [0.05, 0, 0.1], tailStalk: [0.2, 0.1, 0], tailSwish: 0.1, neckRun: [0.2, 0.05, -0.22], neckRest: [0.08, 0.03, -0.06], neckWalk: [0.22, 0.08, -0.2], neckReach: 0.22, neckHalf: 0.04, neckMax: 1.3, flex: 1.1, grazeHead: 60,
    speeds: { walk: 0.8, trot: 2.3, run: 8.5 },
    paint: {
      body: (u, h, x, y, z) => { const e = n3(x, y, z, 0.3) * 0.1; let c = mix(red, dark, smoothstep(0.75, 0.95, h + e) * 0.55); if (z > 10) return mix(white, c, smoothstep(0.18, 0.4, h + e)); return mix(grey, c, smoothstep(0.12, 0.34, h + e)); },
      head: (u, h, x, y, z) => { const e = n3(x, y, z, 0.4) * 0.06; let c = mix(white, red, smoothstep(0.42, 0.56, h + e)); if (z > 38 && h > 0.6) c = mix(c, dark, 0.25); if (z > 44.6) c = black; const ax = Math.abs(x); c = mix(c, dark, smoothstep(1.2, 0.3, Math.abs((z - 36) * 0.5 + (y - 42))) * smoothstep(35, 37, z) * smoothstep(42, 39, z) * smoothstep(0.8, 1.6, ax) * 0.7); return mix(c, black, near(z, y, 36.2, 42.9, 0.9)); }, nose: (x, y, z) => z > 44.8,
      leg: (hind, y, h, x) => mix(black, mix(red, white, Math.abs(x) < 3.2 ? 0.5 : 0), smoothstep(hind ? 11 : 13, hind ? 19 : 22, y)), ear: (t, inn) => (inn ? mix(white, grey, 0.4) : mix(red, black, smoothstep(0.1, 0.45, t))), tail: (t, j) => mix(mix(red, dark, 0.35 + 0.35 * Math.abs(j - 0.5) * 2 * smoothstep(0.2, 0.5, t)), white, smoothstep(0.84, 0.9, t)) } };
}
/* ---------------- grey wolf, Canis lupus ---------------- */
{ const back = H('#4a4137'), flank = H('#857762'), pale = H('#bcae96'), white = H('#d9cfbc'), black = H('#1c1713'), tan = H('#98805e');
  SPEC.wolf = {
    body: [[-45.5, 65, -45, 57, 3.6, 0], [-43, 70.4, -44, 50.6, 8.8, 0], [-34, 74, -36, 47, 10.6, 0], [-19, 73.8, -19.6, 47.6, 9.8, 0.6, 0.5, 1.9], [-3, 73.4, -3, 43.4, 10.8, 1.5, 0.48, 1.8], [11, 74.6, 13, 39.6, 11.4, 2, 0.46, 1.7], [22, 77.4, 27, 40, 11.6, 2.2, 0.46, 1.7], [30, 80, 37.4, 44.4, 11.2, 2.8, 0.46, 1.8], [37.4, 83, 45.4, 52.6, 10.4, 3.5, 0.48], [44.4, 85.6, 51.6, 61.4, 8.8, 4.2, 0.5], [49.4, 87, 55, 68, 7.2, 4.8, 0.5]],
    sub: 2, seg: 16, bumps: [[11, 62, 25, 5, 10, 8, 0.8]],
    head: [[47.6, 86, 52, 68.6, 6.8, 5], [53, 90, 56.4, 67, 9, 5, 0.42], [59.4, 90, 60.6, 66.6, 8.4, 5, 0.42], [64, 87.4, 64.6, 67.4, 6.2, 5, 0.42], [67.6, 82.8, 68, 68, 4.4, 5, 0.42, 2.2], [72.6, 80.4, 72.6, 68, 3.5, 5, 0.45, 2.3], [77.4, 78.8, 76.4, 69, 2.9, 5, 0.5, 2.3], [79.4, 77, 78, 70.6, 1.9, 5]],
    headBumps: [[3.5, 84.4, 65.4, 2.4, 1.8, 2.6, 0.7]], meltHead: 0.06,
    joints: { trunk: [-4, 59], pelvis: [-20, 67], chest: [8, 62], neck1: [32, 65], neck2: [41, 71], head: [51, 78], hind: [[7, 59.5, -32], [8.6, 43.6, -20.6], [7.4, 23, -41.4], [7, 5.2, -36], [7, 0, -29.6]], fore: [[7.6, 57, 26], [7.8, 40.6, 19.4], [6.8, 19, 22], [6.8, 5.2, 22.8], [6.8, 0, 28.6]] },
    limbs: { fore: { u: 0.96, uw: 1.02, d: 0.92, dw: 0.9 }, hind: { u: 1.0, uw: 1.0, d: 0.92, dw: 0.92 } }, paw: 0.92,
    ear: { at: [5, 86.4, 56.4], dir: [0.36, 0.92, -0.02], face: [0.36, 0.02, 0.92], len: 11, w: 4.0, prof: point, cup: 0.6 },
    eye: { z: 65.4, y: 82, r: 1.15, in: 0.4, fwd: 0.4, col: H('#a5762a'), pupil: H('#0a0705') },
    tail: { pts: [[-45, 66], [-51, 59], [-54.6, 49], [-55, 38], [-53.4, 28]], r: [[2.6, 2.6], [3.6, 3.6], [4.6, 4.6], [4.2, 4.2], [0.6, 0.6]], n: 9, seg: 8 },
    tailRun: [0.95, 0.15, 0.05], tailAlert: [0.4, 0.1, 0], tailStalk: [0.1, 0, 0], tailSwish: 0.12, neckRun: [0.18, 0.05, -0.16], neckRest: [0.1, 0.04, -0.04], neckWalk: [0.24, 0.1, -0.22], neckStalk: [0.4, 0.12, -0.42], neckReach: 0.36, neckHalf: 0.07, neckMax: 1.3, flex: 1.0, grazeHead: 58,
    speeds: { walk: 1.1, trot: 3.0, run: 11 },
    paint: {
      body: (u, h, x, y, z) => { const e = n3(x, y, z, 0.22) * 0.16; let c = mix(flank, back, smoothstep(0.55, 0.85, h + e)); c = mix(c, black, smoothstep(0.86, 1.0, h + e * 1.3) * 0.6); if (z > 24) c = mix(c, tan, 0.15); return mix(pale, c, smoothstep(0.16, 0.42, h + e)); },
      head: (u, h, x, y, z) => { const e = n3(x, y, z, 0.3) * 0.07; let c = mix(white, mix(flank, tan, 0.3), smoothstep(0.38, 0.6, h + e)); c = mix(c, back, smoothstep(0.75, 0.95, h + e) * smoothstep(0.8, 0.4, u) * 0.8); if (z > 69) c = mix(c, back, smoothstep(0.72, 0.9, h) * 0.6); if (z > 78.2 && y > 72.6) c = black; return mix(c, black, near(z, y, 65.4, 82, 1.5) * 0.9); }, nose: (x, y, z) => z > 78.4 && y > 72.8,
      leg: (hind, y, h, x) => { let c = mix(mix(tan, pale, 0.45), flank, smoothstep(26, 50, y)); return mix(c, pale, Math.abs(x) < 6.4 ? 0.35 : 0); }, ear: (t, inn) => (inn ? mix(pale, back, 0.35) : mix(tan, black, smoothstep(0.4, 1, t) * 0.7)), tail: (t, j) => mix(mix(flank, back, 0.5), black, smoothstep(0.78, 0.92, t)) } };
}
/* ---------------- Anatolian leopard, Panthera pardus tulliana ---------------- */
{ const gold = H('#c8965a'), back = H('#b47f43'), pale = H('#efe6d2'), black = H('#1b1410'), pink = H('#8a5a4c');
  SPEC.leopard = {
    kind: M.ROSETTE,
    body: [[-53.5, 54, -53, 45, 4, 0], [-50, 60, -51.4, 38, 10.6, 0], [-39.4, 65, -41.6, 33.6, 13, 0, 0.5, 2.1], [-22, 65, -23, 34, 11.8, 0.6, 0.5, 2.0], [-4, 63, -4, 31, 12.6, 1.5, 0.48, 1.9], [12, 63.6, 14, 28.4, 13.2, 2, 0.46, 1.8], [25, 66.4, 29.6, 28.6, 13.2, 2.1, 0.46, 1.8], [34, 67.8, 40.4, 33.6, 12.4, 2.7, 0.48, 2], [42, 70, 48.4, 42, 10.6, 3.5, 0.5], [48.6, 72, 53.6, 50, 9, 4.5, 0.5]],
    sub: 3, seg: 18, bumps: [[12, 56, 23, 6, 9, 8, 1.4], [11, 50, -34, 6, 9, 9, 1.0], [9, 42, -14, 6, 8, 9, -0.9]],
    head: [[47, 71, 52, 52, 7, 5], [51.6, 75, 55.6, 51, 9.6, 5, 0.5], [57.4, 76.6, 60, 50.6, 10.2, 5, 0.5, 2.1], [62.6, 75.2, 64, 51, 9.2, 5, 0.48, 2.2], [66.6, 71.4, 67.6, 51.6, 7.4, 5, 0.42, 2.2, 2.3], [70.8, 67.6, 71, 52, 6.1, 5, 0.42, 2.3, 2.4], [74.6, 65, 74, 53, 5, 5, 0.45, 2.4, 2.2], [76.4, 62.6, 75.6, 55.2, 3.1, 5, 0.5]],
    headBumps: [[6, 71, 64.4, 2.5, 2.2, 3, 0.6], [4.2, 58.4, 72.4, 2.8, 2.6, 2.8, 0.9], [8.4, 60, 60, 3, 4, 4, 0.6]], meltHead: 0.07, headSeg: 16,
    joints: { trunk: [-5, 48], pelvis: [-24, 56], chest: [8, 51], neck1: [34, 53], neck2: [42, 57], head: [50, 62], hind: [[8.2, 52, -38], [10.4, 36.5, -23.6], [8.6, 19.5, -47], [8, 4.8, -40.4], [8, 0, -33]], fore: [[9, 50, 30], [9.6, 34, 22], [8.2, 14.6, 25.6], [8, 4.8, 27], [8, 0, 34]] },
    limbs: { fore: { u: 1.12, uw: 1.3, d: 1.5, dw: 1.5 }, hind: { u: 1.16, uw: 1.24, d: 1.36, dw: 1.36 } }, paw: 1.42,
    ear: { at: [6.8, 73, 56.4], dir: [0.55, 0.82, -0.12], face: [0.3, 0.02, 0.95], len: 6.6, w: 3.7, prof: round, cup: 0.6 },
    eye: { z: 66.6, y: 67.6, r: 1.45, in: 0.42, fwd: 0.55, col: H('#b59240'), pupil: H('#0a0705') },
    tail: { pts: [[-52.6, 56], [-62, 46], [-73, 32], [-86, 22], [-101, 20], [-115, 25], [-124, 34]], r: [[2.8, 2.8], [2.6, 2.6], [2.5, 2.5], [2.5, 2.5], [2.6, 2.6], [2.6, 2.6], [1.2, 1.2]], n: 16, seg: 8 },
    tailRun: [0.45, 0.05, 0.25], tailAlert: [0.1, 0, 0.1], tailStalk: [0.02, 0.12, 0.05], tailSwish: 0.26, tailRate: 0.9, neckRun: [0.14, 0.05, -0.12], neckRest: [0.08, 0.04, -0.04], neckWalk: [0.24, 0.08, -0.22], neckStalk: [0.42, 0.06, -0.42], neckReach: 0.34, neckHalf: 0.09, neckMax: 1.2, flex: 2.0, grazeHead: 55, earBack: 1.0,
    speeds: { walk: 1.1, trot: 3.0, run: 13 },
    paint: {
      body: (u, h, x, y, z) => { const e = n3(x, y, z, 0.14) * 0.07; const c = mix(gold, back, smoothstep(0.65, 0.95, h + e)); return mix(pale, c, smoothstep(0.04, 0.34, h + e)); },
      head: (u, h, x, y, z) => { let c = mix(pale, gold, smoothstep(0.3, 0.55, h)); if (z > 68) c = mix(c, pale, smoothstep(0.75, 0.5, h) * 0.8); const ax = Math.abs(x); c = mix(c, black, smoothstep(0.9, 0.3, Math.abs(ax - 4.4 + (67 - y) * 0.08)) * smoothstep(66, 68, z) * smoothstep(71.6, 69.6, z) * smoothstep(61, 64, y) * smoothstep(68, 66, y) * 0.7); if (z > 74.8 && y > 60.4 && ax < 3) c = pink; if (z > 71.6 && Math.abs(y - (57.4 + ax * 0.12)) < 0.8) c = mix(c, black, 0.7); return mix(c, black, near(z, y, 66.6, 67.6, 1.9) * 0.95); }, nose: (x, y, z) => z > 75.2 && y > 60.4 && Math.abs(x) < 2.6,
      leg: (hind, y, h, x) => mix(mix(pale, gold, 0.55 + 0.45 * smoothstep(10, 40, y)), pale, Math.abs(x) < 7.4 ? 0.65 : 0), ear: (t, inn) => (inn ? mix(pale, pink, 0.25) : t > 0.35 && t < 0.75 ? pale : black), tail: (t, j) => mix(mix(gold, pale, smoothstep(0.3, 0, Math.abs(j - 0.0)) + smoothstep(0.7, 1, j)), black, smoothstep(0.93, 0.97, t)) } };
}
export const QUADS = Object.keys(SPEC);
