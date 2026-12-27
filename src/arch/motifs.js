// Original low-relief drawings in the manner of the Goebekli Tepe pillars: strong flat silhouettes, few engraved details.
// Every motif lives in a 100 x 100 box, y down. A Pen writes to two canvases: `fill` (raised area) and `cut` (engraved lines).
export const MOTIF_NAMES = {
  fox: { tr: 'Tilki', en: 'Fox' }, snake: { tr: 'Yılan', en: 'Snake' }, crane: { tr: 'Turna', en: 'Crane' }, boar: { tr: 'Yaban domuzu', en: 'Boar' },
  aurochs: { tr: 'Yaban öküzü', en: 'Aurochs' }, vulture: { tr: 'Akbaba', en: 'Vulture' }, scorpion: { tr: 'Akrep', en: 'Scorpion' }, leopard: { tr: 'Leopar', en: 'Leopard' },
  spider: { tr: 'Örümcek', en: 'Spider' }, net: { tr: 'Yılan ağı', en: 'Net of snakes' },
};
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export class Pen {
  constructor(fill, cut) { this.f = fill; this.c = cut; }
  /** run fn with a transform applied to both canvases: centre (px), scale (px per unit), rotation, mirror */
  at(cx, cy, s, fn, { rot = 0, flip = false } = {}) { for (const g of [this.f, this.c]) { g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(flip ? -s : s, s); g.translate(-50, -50); } fn(this); this.f.restore(); this.c.restore(); }
  _trace(g, pts) { // union of discs along a smoothed variable-radius spine
    const n = pts.length; for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)], L = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.max(3, Math.ceil(L / 0.45));
      for (let q = 0; q <= k; q++) { const t = q / k, r = cr(a[2], b[2], c[2], d[2], t); g.beginPath(); g.arc(cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), Math.max(0.3, r + this._g), 0, 6.3); g.fill(); } } }
  /** body part; sep > 0 engraves a line around it so that it reads in front of what is below */
  limb(pts, sep = 0) { this._g = 0; this.f.fillStyle = '#fff'; this._trace(this.f, pts); if (sep) { this.c.fillStyle = '#fff'; this._g = sep; this._trace(this.c, pts); this.c.globalCompositeOperation = 'destination-out'; this._g = 0; this._trace(this.c, pts); this.c.globalCompositeOperation = 'source-over'; } return this; }
  poly(pts, sep = 0) { const P = (g) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }; this.f.fillStyle = '#fff'; P(this.f); this.f.fill(); if (sep) { this.c.strokeStyle = '#fff'; this.c.lineWidth = sep * 2; P(this.c); this.c.stroke(); this.c.globalCompositeOperation = 'destination-out'; this.c.fillStyle = '#000'; P(this.c); this.c.fill(); this.c.globalCompositeOperation = 'source-over'; } return this; }
  disc(x, y, r, sep = 0) { return this.limb([[x, y, r], [x + 0.01, y, r]], sep); }
  /** engraved line */
  line(pts, w = 1.3, closed = false) { const g = this.c; g.strokeStyle = '#fff'; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); const n = pts.length; g.moveTo(pts[0][0], pts[0][1]); for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)]; for (let q = 1; q <= 8; q++) g.lineTo(cr(a[0], b[0], c[0], d[0], q / 8), cr(a[1], b[1], c[1], d[1], q / 8)); } if (closed) g.closePath(); g.stroke(); return this; }
  dot(x, y, r) { const g = this.c; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); return this; }
  ring(x, y, r, w = 1.2) { const g = this.c; g.strokeStyle = '#fff'; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.stroke(); return this; }
  /** remove raised area */
  hole(pts) { const g = this.f; g.globalCompositeOperation = 'destination-out'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; return this; }
}
const M = {
  // leaping fox, bared teeth, heavy brush
  fox(p) {
    p.limb([[25, 45, 8], [16, 47, 5], [8, 54, 7.5], [4, 66, 8.5], [5, 80, 6.5], [9, 90, 2]]); // brush
    p.limb([[34, 52, 7], [30, 66, 5], [38, 77, 3.4], [47, 82, 3], [53, 82, 2.6]]); // far hind leg
    p.limb([[66, 50, 5.5], [70, 64, 3.8], [80, 72, 3], [88, 73, 2.6]]); // far fore leg
    p.limb([[27, 45, 9.5], [40, 42, 9.5], [54, 42, 9], [66, 40, 9]]); // body
    p.limb([[66, 40, 8.5], [74, 32, 7], [80, 27, 7.2]]); // neck
    p.poly([[74, 23], [75, 7], [83, 19]]).poly([[80, 21], [85, 8], [89, 22]], 0.8); // ears
    p.limb([[81, 27, 7.4], [89, 27, 4.6], [98, 28.5, 2.2]]).limb([[83, 32, 4], [91, 35.5, 2], [96, 37, 1.3]]); // jaws
    p.limb([[27, 48, 8], [20, 62, 5.4], [26, 75, 3.6], [36, 84, 3], [42, 85, 2.7]], 1.3); // near hind leg
    p.limb([[69, 46, 6], [78, 56, 4], [90, 59, 3.1], [97, 57, 2.6]], 1.3); // near fore leg
    p.ring(82.5, 24.6, 1.9, 1.2).line([[88, 31], [93, 32]], 1); for (const x of [89.5, 92, 94.5]) p.line([[x, 30.5], [x + 0.6, 32.8]], 0.8);
    p.line([[8, 58], [9, 70], [11, 80]], 1).line([[1.5, 64], [3, 75]], 1);
  },
  // two heavy snakes, broad heads down
  snake(p) {
    const s = (x0, ph, y0, n, k = 1) => { const P = []; for (let i = 0; i <= n; i++) { const t = i / n, y = y0 + (88 - y0) * t; P.push([x0 + Math.sin(t * Math.PI * 2.5 + ph) * 5.2 * k, y, 1.2 + 3.9 * Math.min(1, t * 4)]); } const e = P[P.length - 1]; p.limb(P); p.poly([[e[0] - 4, 82], [e[0] - 8.6, 88.5], [e[0] - 6.4, 95.5], [e[0], 99], [e[0] + 6.4, 95.5], [e[0] + 8.6, 88.5], [e[0] + 4, 82]]); p.dot(e[0] - 4.2, 90, 1.25).dot(e[0] + 4.2, 90, 1.25).line([[e[0] - 4.5, 95.2], [e[0], 96.6], [e[0] + 4.5, 95.2]], 0.9); for (let i = 4; i < n - 2; i += 2) { const q = P[i]; p.line([[q[0] - 2.4, q[1] - 1.6], [q[0], q[1] + 0.6], [q[0] + 2.4, q[1] - 1.6]], 0.9); } };
    s(14, 0, 4, 22); s(38, 0.5, 14, 20); s(62, 0, 2, 22); s(86, 0.5, 18, 19);
  },
  // walking crane with bent, almost human knees
  crane(p) {
    p.limb([[44, 58, 4], [42, 70, 2.2], [50, 80, 2.5], [44, 95, 1.7]]).limb([[44, 95, 1.7], [51, 97, 1.5], [57, 96.5, 1.2]]);
    p.limb([[30, 47, 4], [20, 55, 6], [10, 64, 5], [3, 72, 2.4]]).limb([[26, 50, 4], [16, 62, 4], [10, 73, 2]], 1); // tail plumes
    p.limb([[30, 47, 9], [42, 44, 13], [55, 40, 10], [62, 34, 6]]); // body
    p.limb([[60, 36, 6.5], [70, 28, 4.4], [71, 18, 3.4], [66, 10, 3.4], [72, 6, 4], [77, 8, 3.6]]); // S-neck, head
    p.limb([[78, 8.5, 2.6], [88, 13, 1.7], [97, 18, 0.8]]); // bill
    p.limb([[50, 54, 4.4], [56, 68, 2.4], [67, 75, 2.7], [64, 92, 1.8]], 1).limb([[64, 92, 1.8], [71, 95, 1.5], [78, 94.5, 1.2]]).limb([[64, 92, 1.7], [59, 96, 1.2]]);
    p.ring(76, 7.4, 1.5, 0.9).line([[33, 40], [44, 48], [56, 45]], 1.2).line([[27, 47], [39, 54], [51, 52]], 1.2).line([[24, 52], [34, 58]], 1);
  },
  // boar: wedge head, tusk, raised bristle ridge
  boar(p) {
    p.limb([[24, 58, 7], [27, 72, 4.4], [25, 86, 3.2], [30, 88, 2.6]]).limb([[62, 62, 6], [66, 76, 3.8], [65, 87, 3], [70, 89, 2.5]]);
    p.limb([[17, 40, 9], [24, 44, 15], [40, 44, 17], [56, 44, 18], [66, 48, 14], [76, 55, 10], [86, 62, 6.4], [95, 67, 4.6]]);
    { const R = [[16, 38], [20, 30]]; for (let i = 0; i < 13; i++) { const x = 23 + i * 3.9, t = i / 12, y = 25.5 - 6.5 * Math.sin(Math.PI * (0.12 + 0.8 * t)); R.push([x, y], [x + 2.6, y + 3.4]); } R.push([76, 36], [60, 44], [30, 44]); p.poly(R); } // bristle ridge
    p.poly([[70, 41], [77, 28], [81, 44]], 1.1); // ear
    p.limb([[10, 38, 2], [5, 44, 1.6], [6, 51, 1.5], [3, 55, 1.4]]); // tail
    p.limb([[18, 54, 8.5], [14, 70, 5], [11, 84, 3.4], [16, 87, 2.7]], 1.4).limb([[55, 60, 7.5], [53, 75, 4.4], [51, 87, 3.3], [57, 89, 2.7]], 1.4);
    p.limb([[84, 66.5, 1.8], [87.5, 61, 1.6], [87, 55.5, 0.9]], 1); // tusk
    p.ring(79.5, 52, 1.8, 1.2).dot(96.5, 66, 1).line([[78, 67], [86, 70.5], [94, 71]], 1.2); p.line([[24, 33], [38, 29.5], [54, 28.5], [68, 33]], 1.1);
  },
  // aurochs: body in profile, head bent and seen from above with both horns
  aurochs(p) {
    p.limb([[26, 58, 6.5], [30, 72, 4.3], [28, 87, 3.3], [33, 89, 2.7]]).limb([[62, 62, 6.5], [67, 76, 4.2], [65, 89, 3.2], [70, 91, 2.7]]);
    p.limb([[18, 38, 11], [32, 41, 15], [48, 40, 16], [62, 38, 17.5], [72, 42, 13], [80, 49, 9]]);
    p.limb([[9, 34, 2.6], [4, 42, 1.8], [4, 58, 1.8], [6, 68, 2.8]]);
    p.limb([[17, 50, 9], [15, 68, 5.2], [11, 86, 3.6], [17, 89, 2.8]], 1.4).limb([[56, 58, 8], [54, 74, 4.8], [51, 89, 3.5], [57, 91, 2.8]], 1.4);
    p.limb([[82, 50, 8.6], [85, 62, 6.4], [88, 73, 5], [89, 76, 4.4]], 1.4); // head from above
    p.limb([[76, 48, 3.4], [66, 44, 3], [62, 33, 2.4], [67, 23, 1.2]], 1.2).limb([[88, 46, 3.4], [97, 40, 3], [98, 29, 2.4], [91, 21, 1.2]], 1.2); // horns
    p.dot(80.4, 57, 1.3).dot(89, 55.4, 1.3).dot(86.6, 76, 0.9).dot(91, 75.4, 0.9).line([[84, 56], [87, 68]], 1); p.line([[30, 30], [28, 42], [31, 52]], 1.2);
  },
  // vulture with open wings, disc balanced over the wing
  vulture(p) {
    p.disc(83, 14, 9.5).ring(83, 14, 5.6, 1.1);
    p.limb([[44, 62, 4], [40, 78, 3], [37, 88, 2.4]]).limb([[37, 89, 2.2], [31, 94, 1.6]]).limb([[37, 89, 2.2], [40, 95, 1.6]]).limb([[37, 89, 2.2], [46, 93, 1.6]]);
    p.limb([[56, 62, 4], [59, 77, 3], [58, 88, 2.4]]).limb([[58, 89, 2.2], [52, 94, 1.6]]).limb([[58, 89, 2.2], [61, 95, 1.6]]).limb([[58, 89, 2.2], [68, 92, 1.6]]);
    p.poly([[42, 58], [36, 82], [44, 78], [50, 86], [56, 78], [64, 82], [58, 58]]); // tail
    p.poly([[44, 40], [28, 30], [8, 32], [2, 40], [4, 74], [10, 66], [14, 73], [19, 62], [24, 69], [29, 58], [34, 64], [42, 56]]); // left wing hangs
    p.poly([[56, 38], [66, 28], [82, 26], [97, 30], [99, 40], [92, 43], [95, 51], [86, 50], [87, 58], [78, 55], [77, 63], [69, 58], [58, 57]]); // right wing raised under the disc
    p.limb([[50, 38, 9], [50, 50, 11], [50, 60, 8]], 1.2);
    p.limb([[49, 36, 5], [46, 26, 3.8], [42, 18, 4], [37, 13, 6]], 1).limb([[34, 13, 4], [27, 14.5, 3], [23, 19, 1.6], [23.5, 23, 0.8]]); // neck, head, hooked bill
    p.ring(36.5, 11.5, 1.7, 1.1).line([[31, 17], [27, 18.5]], 0.9);
    for (const [a, b, c, d] of [[12, 40, 10, 58], [20, 39, 19, 54], [28, 40, 28, 52], [36, 42, 36, 53], [88, 34, 84, 46], [78, 34, 75, 50], [68, 36, 66, 52]]) p.line([[a, b], [c, d]], 1.1); p.line([[47, 66], [45, 76]], 1).line([[53, 66], [55, 76]], 1);
  },
  scorpion(p) {
    const legs = [[38, 45, 22, 38, 13, 46], [38, 51, 20, 50, 11, 60], [39, 57, 22, 62, 14, 73], [41, 62, 28, 72, 21, 84]]; for (const [a, b, c, d, e, f] of legs) { p.limb([[a, b, 2.6], [c, d, 2.2], [e, f, 1.4]]); p.limb([[100 - a, b, 2.6], [100 - c, d, 2.2], [100 - e, f, 1.4]]); }
    for (const s of [1, -1]) { const X = (x) => 50 + s * x; p.limb([[X(7), 34, 3.6], [X(20), 28, 3.2], [X(25), 17, 4.6], [X(21), 9, 4]]).limb([[X(20), 10, 3.4], [X(13), 5, 1.4]]).limb([[X(23), 11, 3], [X(20), 1.5, 1.2]]); }
    p.limb([[50, 33, 9], [50, 46, 13], [50, 58, 12], [50, 66, 8]]);
    p.limb([[50, 66, 5.4], [50, 74, 4.6], [54, 82, 4.3], [62, 87, 4.1], [71, 85, 3.9], [76, 78, 3.6]], 1).limb([[76, 76, 4.4], [74, 70, 2.6], [69, 67, 0.9]], 0.8);
    p.dot(46.5, 30, 1.2).dot(53.5, 30, 1.2); for (const [y, w] of [[41, 10], [47, 12], [53, 11.5], [59, 10]]) p.line([[50 - w, y - 1], [50, y + 1.6], [50 + w, y - 1]], 1.2); for (const [x, y] of [[50, 71], [52.5, 79], [58, 85], [66.5, 86.5]]) p.dot(x, y, 1);
  },
  // leopard: open jaws, claws, tail curled over the back
  leopard(p) {
    p.limb([[18, 44, 5], [9, 38, 3.4], [6, 26, 3], [13, 16, 2.8], [24, 13, 2.8], [33, 17, 3.2], [35, 22, 2.6]]);
    p.limb([[30, 52, 6], [34, 66, 4.4], [31, 79, 3.4], [38, 83, 3]]).limb([[64, 54, 6], [73, 65, 4.2], [80, 74, 3.4], [87, 75, 3]]);
    p.limb([[21, 46, 9.5], [36, 45, 10], [52, 44, 10.5], [66, 42, 10.5], [75, 36, 9]]);
    p.limb([[76, 34, 9], [83, 29, 9.4], [89, 30, 6.4], [95, 28, 3.6]]).limb([[83, 38, 5], [90, 41, 3], [94, 42.5, 2]]); p.limb([[76, 25, 4], [74.5, 19.5, 2.6]], 0.8).limb([[83, 22, 3.4], [82.5, 17.5, 2.2]], 0.8);
    p.limb([[20, 50, 8.5], [15, 65, 5.8], [19, 77, 4], [15, 87, 3.4], [22, 90, 3]], 1.4).limb([[66, 48, 7.5], [71, 61, 5], [68, 76, 3.8], [74, 84, 3.4], [80, 84.5, 2.8]], 1.4);
    p.ring(87, 26, 2, 1.2).line([[86, 35], [95, 34.6]], 1.5); for (const x of [88, 90.6, 93.2]) p.line([[x, 32.6], [x + 0.4, 36.8]], 0.9);
    for (const [x, y] of [[28, 43], [35, 49], [37, 40], [45, 45], [53, 39], [54, 49], [61, 45], [68, 38], [21, 57], [70, 53]]) p.ring(x, y, 1.7, 1.1);
    for (const [x, y] of [[21, 90], [78, 84.5]]) for (let i = 0; i < 3; i++) p.line([[x + i * 1.6 - 1, y - 1], [x + i * 1.6, y + 2]], 0.7);
  },
  spider(p) {
    for (const s of [1, -1]) { const X = (x) => 50 + s * x; for (const L of [[[7, 40], [24, 22], [26, 6]], [[9, 45], [32, 34], [42, 20]], [[9, 50], [34, 54], [45, 68]], [[7, 55], [25, 70], [30, 90]]]) p.limb([[X(L[0][0]), L[0][1], 2.8], [X(L[1][0]), L[1][1], 2.5], [X(L[2][0]), L[2][1], 1.4]]); }
    p.limb([[50, 58, 11], [50, 67, 14], [50, 74, 10]]).limb([[50, 40, 9], [50, 46, 10]], 1.2).limb([[46, 33, 2.2], [45, 27, 1.4]]).limb([[54, 33, 2.2], [55, 27, 1.4]]);
    p.dot(46.6, 38, 1.2).dot(53.4, 38, 1.2).line([[50, 57], [50, 78]], 1.2).line([[40, 64], [50, 60], [60, 64]], 1.2).line([[39, 71], [50, 67], [61, 71]], 1.2);
  },
  // interlaced snakes forming a net, heads at both ends
  net(p) {
    const n = 5; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const P = []; for (let k = 0; k <= 26; k++) { const t = k / 26; let x = (i + 0.5) / n * 84 + 8 + s * t * 84; const m = 168, y = ((x - 8) % m + m) % m, xx = y < 84 ? y : 168 - y; P.push([8 + xx, 10 + t * 80, 2.1]); } p.limb(P, 0.9); }
    for (let i = 0; i < 5; i++) { const x = 16.4 + i * 16.8; p.poly([[x - 3, 88], [x - 5, 93], [x, 99], [x + 5, 93], [x + 3, 88]], 0.8); p.dot(x - 2, 93, 0.8).dot(x + 2, 93, 0.8); p.poly([[x - 3, 12], [x - 5, 7], [x, 1], [x + 5, 7], [x + 3, 12]], 0.8); }
  },
  // small companions
  hsym(p) { p.poly([[22, 5], [40, 5], [40, 38], [60, 38], [60, 5], [78, 5], [78, 95], [60, 95], [60, 62], [40, 62], [40, 95], [22, 95]]); },
  hflat(p) { p.poly([[5, 22], [5, 40], [38, 40], [38, 60], [5, 60], [5, 78], [95, 78], [95, 60], [62, 60], [62, 40], [95, 40], [95, 22]]); },
  crescent(p) { const P = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = Math.PI * (-0.1 + 1.2 * t); P.push([50 + Math.cos(a) * 32, 42 + Math.sin(a) * 32, 2 + 7 * Math.sin(Math.PI * t)]); } p.limb(P); },
  ring(p) { p.disc(50, 50, 30).ring(50, 50, 14, 9); },
  bucranium(p) { p.limb([[50, 38, 15], [50, 56, 12], [50, 74, 9], [50, 84, 8]]); for (const s of [1, -1]) { const X = (x) => 50 + s * x; p.limb([[X(10), 32, 6.5], [X(28), 27, 5.6], [X(36), 12, 3.8], [X(28), 1, 1.6]]).limb([[X(13), 42, 3.4], [X(25), 46, 2.4]]); p.dot(X(7), 46, 2.4).dot(X(3.6), 84, 1.4); } p.line([[50, 34], [50, 66]], 1.6); },
  duck(p) { p.limb([[8, 58, 2], [20, 60, 7], [38, 62, 14], [56, 60, 12], [66, 50, 7]]).limb([[66, 50, 6], [70, 36, 5], [74, 27, 7.5]]).limb([[79, 27, 4.4], [88, 30, 3], [94, 31, 2]]).limb([[38, 74, 2.6], [38, 88, 2.2], [45, 90, 1.8]]).limb([[50, 73, 2.6], [51, 88, 2.2], [58, 90, 1.8]]); p.dot(76, 26, 1.9).line([[24, 58], [38, 68], [54, 62]], 2); },
  gazelle(p) { p.limb([[24, 50, 5], [26, 68, 3], [23, 86, 2.2]]).limb([[62, 52, 5], [68, 66, 3], [76, 78, 2.2]]); p.limb([[20, 42, 7], [34, 43, 9], [50, 42, 9], [64, 38, 9], [72, 28, 5.6], [78, 18, 5]]).limb([[79, 17, 5], [87, 21, 3.4], [92, 24, 2.4]]); p.limb([[76, 13, 1.8], [70, 5, 1.6], [74, -3, 1]]).limb([[13, 38, 2.4], [8, 46, 1.6]]); p.limb([[18, 47, 7], [15, 64, 3.8], [18, 78, 2.6], [13, 90, 2.2]], 1.2).limb([[64, 46, 6], [74, 58, 3.6], [86, 62, 2.6], [90, 58, 2]], 1.2); p.dot(80, 16, 1.4).poly([[73, 16], [64, 12], [70, 21]], 0.8); },
};
export const MOTIFS = M;
export const drawMotif = (pen, id, cx, cy, size, o) => pen.at(cx, cy, size / 100, M[id], o);
