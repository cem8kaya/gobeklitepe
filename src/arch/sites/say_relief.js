// The narrative relief on the bench front at Sayburc: what is drawn, where it sits, and the man in high relief as a sculpted field.
// Own drawing after the published description (E. Ozdogan 2022): a crouching man with a snake before a bull with big horns; a man seen
// from the front between two leopards. All numbers of the drawings are centimetres: X along the bench from the left, Y down from its upper edge (0..80).
import { ell, cap, box, smin, smax } from '../sdf.js';
/** H height of the bench front, L length of the frieze; two texture layers side by side: from = where a layer starts (m). w = layer width = up the bench */
export const FRIEZE = { H: 0.80, L: 3.72, w: 0.96, u0: 0.08, v0: 0.02, split: [0, 1.80], manX: 2.755 };
/** places of the figures along the frieze (m) */
export const FIGURES = [{ id: 'bull', x: 0.55, w: 1.08 }, { id: 'snake_man', x: 1.42, w: 0.56 }, { id: 'leopards', x: 2.15, w: 0.68 }, { id: 'man', x: 2.755, w: 0.46 }];
/** turn the pen: local x = right along the bench, y = down from its edge, in cm */
const upright = (p, k, fn) => { const s = 0.01 * k; for (const g of [p.f, p.c]) { g.save(); g.setTransform(0, s, -s, 0, (FRIEZE.u0 + FRIEZE.H) * k, FRIEZE.v0 * k); } fn(p); p.f.restore(); p.c.restore(); };
const shift = (p, dx, flipAt, fn) => { for (const g of [p.f, p.c]) { g.save(); if (flipAt) { g.translate(flipAt, 0); g.scale(-1, 1); } else g.translate(dx, 0); } fn(p); p.f.restore(); p.c.restore(); };

/** bull in profile, head bent down and seen from above, the two horns wide open */
function bull(p) {
  p.limb([[8, 25, 2.6], [3.6, 34, 2], [3.4, 48, 1.9], [5, 58, 2.6], [5.2, 65, 3.2], [4.6, 70, 1.6]]); // tail with its tuft
  p.limb([[29, 44, 9], [35, 56, 6], [33, 67, 4.6], [35, 73.5, 4], [40.5, 76, 3]]).limb([[71, 44, 9], [77, 55, 6], [75, 66, 4.6], [77, 73.5, 4], [82.5, 76, 3]]); // far legs
  p.limb([[18, 33, 13.5], [32, 34, 15.5], [48, 33.5, 16], [61, 32.5, 17.5], [72, 33, 14.5], [80, 36, 11]]); // body with the high shoulder
  p.limb([[17, 38, 11.5], [13, 53, 7], [18, 63, 4.9], [14, 73, 4.4], [20.5, 76, 3.2]], 1.2).limb([[61, 42, 11], [59.5, 56, 6.6], [56, 66, 5], [57, 73.5, 4.6], [63.5, 76, 3.2]], 1.2); // near legs
  p.limb([[84, 34, 10.5], [88, 44, 8.6], [91.5, 54, 6.6], [94, 61, 6.4], [94.4, 63, 5.6]], 1.4); // head from above
  p.limb([[79, 40, 2.8], [74, 45, 2.6], [71, 47.5, 1.4]], 1).limb([[94, 36.5, 2.6], [100, 39.5, 2.4], [103, 40, 1.3]], 1); // ears
  p.limb([[80, 29.5, 4.6], [70, 25, 4.3], [64.6, 14.5, 3.6], [68, 5.4, 2.6], [74.5, 2.6, 1.4]], 1.5).limb([[90, 28.5, 4.6], [101, 25, 4.3], [107.5, 15, 3.5], [105, 6, 2.5], [99, 2.8, 1.4]], 1.4); // horns
  p.ring(82.6, 41, 1.7, 1.1).ring(93.4, 40, 1.7, 1.1).dot(91.6, 63.5, 1.2).dot(97, 62.6, 1.2).line([[86, 47], [89, 56]], 0.9).line([[92, 46], [93.4, 55]], 0.9);
  p.line([[33, 20.5], [30.4, 32], [33, 45]], 1.1).line([[41, 21], [39, 31], [41, 42]], 0.9);
}
/** crouching man, side-on, one hand raised open towards the bull, a snake in the other */
function snakeMan(p) {
  p.limb([[151, 58, 8.5], [142, 57, 7], [136, 57, 6], [141, 69, 4.6], [135.5, 74.5, 3]]); // far leg
  p.limb([[149, 32, 9], [152.5, 42, 9.6], [153, 52, 10.6], [150.5, 60, 11]]); // back and seat
  p.limb([[149.5, 25, 5], [149, 30, 5.4]]).limb([[147.6, 15.5, 8.6], [148.6, 12.6, 8.8]], 1.1).limb([[140.6, 15, 2.8], [137.6, 18, 2]]).limb([[142.6, 21.4, 3.8], [143.6, 22, 3.6]]); // neck, head, nose, chin
  p.dot(143.4, 13.6, 1.5).line([[139.4, 21.4], [143.4, 21]], 0.9).limb([[152.4, 14.4, 1.5], [152.6, 16.8, 1.3]], 0.7); // eye, mouth, ear
  p.limb([[151, 61, 10.5], [139.5, 53.5, 8.6], [131, 50.5, 7.4]], 1.2).limb([[130.6, 51.5, 6.8], [133, 62, 5.4], [135, 71, 4.4]], 0).limb([[135, 73, 4], [128.6, 74.6, 3.3], [125, 75.6, 2.6]]); // near thigh, shin, foot
  p.limb([[144.5, 32, 5.2], [135, 36.5, 4.3], [126.5, 28.5, 3.6], [122, 21, 3.9]], 1.1); for (const [a, l] of [[-1.05, 8], [-0.55, 9.6], [-0.1, 10.4], [0.35, 9.8], [0.85, 7.6]]) p.limb([[122 + Math.sin(a) * 3, 19.4 - Math.cos(a) * 3, 1.6], [122 + Math.sin(a) * l, 19.4 - Math.cos(a) * l, 1.15]]); // open hand
  { const P = []; for (let i = 0; i <= 18; i++) { const t = i / 18; P.push([116.6 + Math.sin(t * 9.2 + 0.6) * 2.9, 35.5 + t * 33.5, 1.2 + 1.5 * Math.min(1, t * 4)]); } p.limb(P, 0.9); const e = P[18]; p.poly([[e[0] - 2, 68], [e[0] - 4.4, 71.6], [e[0] - 3.2, 75.4], [e[0], 77.4], [e[0] + 3.2, 75.4], [e[0] + 4.4, 71.6], [e[0] + 2, 68]]); p.dot(e[0] - 2, 72.4, 0.8).dot(e[0] + 2, 72.4, 0.8); } // snake, head down
  p.limb([[153.5, 34, 5.2], [147.5, 44.5, 4.4], [134, 44, 3.7], [121.5, 42.5, 3.4]], 1.1).limb([[119.6, 42.6, 3.8], [116.6, 42.8, 3.4]], 0.9); for (const y of [40.9, 43, 45]) p.line([[114.4, y], [118.6, y]], 0.7); // arm and fist
  p.line([[143.4, 27.4], [148, 30.8], [153.4, 29]], 1.1);
}
/** leopard in profile facing right: tail curled over the back, jaws open, long teeth */
function leopard(p) {
  p.limb([[10, 37, 4.6], [4.4, 28, 3.5], [4.8, 16, 3.1], [12, 8.6, 3], [22, 8.4, 3], [28.4, 13.6, 3], [26.4, 19.4, 2.7]]); // tail
  p.limb([[22, 47, 7], [28, 58, 5], [25, 68, 3.9], [31.6, 73.6, 3.3]]).limb([[49, 42, 7], [57, 53, 4.8], [60.5, 63, 3.7], [67, 64.5, 3]]); // far legs, one paw lifted
  p.limb([[13, 41, 9.5], [24, 40.5, 10.8], [36, 39.5, 11], [46, 36, 10.6]]).limb([[46, 34, 10.4], [51, 27.5, 10.2], [54, 21.5, 10.6]]); // body, neck and skull
  p.limb([[57, 19.2, 7.6], [63.4, 19.6, 5.8], [68, 20.4, 4.2]]).limb([[54, 31, 5], [60, 35.4, 3.5], [65.4, 37.6, 2.6]]); // open jaws
  p.poly([[60.4, 23.4], [63, 23.6], [61.4, 31.8]]).poly([[66.2, 23], [69, 22.6], [68, 31.4]]).poly([[63.6, 35.6], [66.2, 36.4], [65.6, 28.4]]).poly([[58.4, 33], [60.6, 34], [59.8, 27.4]]); // teeth
  p.limb([[47, 14.6, 4], [45.2, 11.6, 3.4]], 0.9).limb([[56.4, 10.4, 3.7], [56.4, 8, 3.1]], 0.9); // ears
  p.limb([[14.5, 45, 9.6], [10.4, 57, 6.4], [15, 65.5, 4.6], [11.4, 73, 4], [18.6, 75.8, 3.2]], 1.2).limb([[45, 43, 8.6], [47.4, 54, 5.6], [44.4, 65.5, 4.4], [46.4, 73, 4], [53.6, 75.8, 3.2]], 1.2); // near legs
  p.ring(58.6, 18.4, 1.7, 1.1).dot(69.4, 19.6, 0.9).line([[46.6, 22], [49.6, 30], [55, 35]], 1);
  for (const [x, y] of [[17, 36], [24, 43.4], [25.4, 34.6], [32, 39], [38.6, 44], [38.4, 33.6], [44.6, 38.6], [44, 28.8], [13, 50.6], [47, 48.4], [18.4, 43.4], [31, 32.4], [32, 45.6], [51, 34.6], [12, 58], [47.4, 56]]) p.ring(x, y, 1.6, 0.9);
  for (const x of [17, 19, 21]) p.line([[x, 73.8], [x + 0.6, 78]], 0.6); for (const x of [52, 54, 56]) p.line([[x, 73.8], [x + 0.6, 78]], 0.6);
}
/** the flat ground of the frontal man: a little smaller than the sculpted figure, it only gives the dark contact line round him */
function manGround(p) { const m = 95.5; p.limb([[m, 14, 7], [m, 11, 7]]).limb([[m, 24, 5], [m, 34, 10], [m, 46, 10]]); for (const s of [1, -1]) p.limb([[m + s * 12, 29.6, 3.6], [m + s * 18, 41.6, 2.8], [m + s * 10, 47, 2.4]]).limb([[m + s * 6, 52, 5], [m + s * 7, 66, 3.4], [m + s * 7, 76, 2.6]]); }
/** layer 0: bull and crouching man; layer 1: leopard, man, leopard */
export const friezeRelief = [(p, k) => upright(p, k, () => { bull(p); snakeMan(p); }), (p, k) => upright(p, k, () => { shift(p, 1.5, 0, leopard); manGround(p); shift(p, 0, 189.5, leopard); })];

/** the man between the leopards, in high relief: X right, Y up from the foot of the bench, Z out of its face. Calm face, V-shaped collar, hands joined over a belt and a hanging pelt */
export const MAN_BOX = [[-0.25, -0.01, -0.045], [0.25, 0.79, 0.165]];
export function manField(x, y, z) { // parts far above or below the point are left out: same surface, a third of the work
  const X = Math.abs(x); let d = 1; if (y > 0.20 && y < 0.62) { d = box(x, y, z, 0, 0.405, 0.0, 0.108, 0.130, 0.066, 0.055); if (y > 0.36) d = smin(d, cap(X, y, z, 0, 0.500, 0.004, 0.128, 0.488, 0.006, 0.052, 0.043), 0.04); }
  if (y > 0.42) d = smin(d, cap(x, y, z, 0, 0.60, 0.012, 0, 0.52, 0.010, 0.046, 0.054), 0.03);
  if (y > 0.36 && y < 0.58) for (const k of [0, 0.032]) { d = smin(d, cap(X, y, z, 0.086, 0.536 - k, 0.040, 0.048, 0.486 - k, 0.070, 0.0085), 0.005); d = smin(d, cap(X, y, z, 0.048, 0.486 - k, 0.070, 0.0, 0.424 - k, 0.072, 0.0085), 0.005); } // collar
  if (y > 0.50) { let h = ell(x, y, z, 0, 0.665, 0.030, 0.076, 0.096, 0.080); h = smin(h, ell(x, y, z, 0, 0.603, 0.052, 0.046, 0.034, 0.046), 0.035); h = smin(h, box(x, y, z, 0, 0.695, 0.094, 0.056, 0.010, 0.020, 0.009), 0.022); h = smin(h, cap(x, y, z, 0, 0.690, 0.104, 0, 0.643, 0.120, 0.011, 0.017), 0.016);
    h = smax(h, -ell(X, y, z, 0.031, 0.668, 0.112, 0.019, 0.016, 0.022), 0.010); h = smax(h, -cap(X, y, z, 0, 0.612, 0.108, 0.022, 0.614, 0.100, 0.0045), 0.006); h = smin(h, ell(X, y, z, 0.079, 0.660, 0.018, 0.013, 0.029, 0.020), 0.010); d = Math.min(d, smin(h, d, 0.012)); }
  if (y < 0.38) { let l = cap(X, y, z, 0.056, 0.262, 0.010, 0.074, 0.142, 0.030, 0.054, 0.043); if (y < 0.24) { l = smin(l, cap(X, y, z, 0.074, 0.142, 0.026, 0.070, 0.036, 0.014, 0.041, 0.032), 0.02); l = smin(l, ell(X, y, z, 0.074, 0.146, 0.054, 0.030, 0.030, 0.022), 0.016); if (y < 0.12) l = smin(l, ell(X, y, z, 0.080, 0.020, 0.052, 0.036, 0.022, 0.056), 0.02); } d = smin(d, l, 0.02);
    if (y > 0.06) { d = smin(d, box(x, y, z, 0, 0.216, 0.010, 0.124 + (0.28 - y) * 0.09, 0.066, 0.074, 0.022), 0.006); d = smin(d, box(x, y, z, 0, 0.280, 0.012, 0.124, 0.0125, 0.076, 0.010), 0.004); d = smin(d, box(x, y, z, 0, 0.190, 0.082, 0.030, 0.078, 0.014, 0.011), 0.006); } } // hide, belt, pelt
  if (y < 0.24 || y > 0.60) return d; let a = cap(X, y, z, 0.136, 0.486, 0.014, 0.190, 0.366, 0.034, 0.037, 0.030); a = smin(a, cap(X, y, z, 0.190, 0.366, 0.034, 0.056, 0.326, 0.088, 0.029, 0.023), 0.014); a = smin(a, ell(X, y, z, 0.030, 0.324, 0.094, 0.036, 0.024, 0.017), 0.012); if (X < 0.08) for (const k of [-0.009, 0.003, 0.015]) a = smax(a, -cap(X, y, z, 0.050, 0.324 + k, 0.112, 0.004, 0.322 + k, 0.114, 0.0032), 0.004);
  return smin(d, a, 0.007);
}
