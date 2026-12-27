// Small paintings in the four pigments: seasons, endings. Drawn straight on the stone behind them.
import { canvas, maskOf, PIG, rub, hash } from './stone.js';
import { figurePath, strokePath } from './figures.js';
const O = PIG.ochre, Y = PIG.yellow, S = PIG.soot, W = [246, 240, 226];
/** scene kit: units are 0..360 x 0..h */
function kit(w, hh, uw) {
  const c = canvas(w, hh), g = c.getContext('2d'), k = w / uw; let n = 1;
  const lay = (col, draw, dry = .5) => { const m = maskOf(w, hh, (q) => { q.scale(k, k); q.beginPath(); draw(q); q.fill(); }); g.drawImage(rub(m, w, hh, col, dry, n++), 0, 0); };
  return { c, lay, fig: (q, id, x, y, s, f = 1) => figurePath(q, id, f < 0 ? x + s : x, y, s / 100, f), st: (q, ...p) => strokePath(q, p), dot: (q, x, y, r) => { q.moveTo(x + r, y); q.arc(x, y, r, 0, 7); } };
}
const R = (i, s = 3) => hash(i, s, 77);
export const SCENES = {
  spring({ lay, fig, st, dot }, H) {
    lay(Y, (q) => { dot(q, 292, 50, 21); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3; st(q, [292 + Math.cos(a) * 30, 50 + Math.sin(a) * 30, 2.4], [292 + Math.cos(a) * 40, 50 + Math.sin(a) * 40, 1]); } st(q, [0, H - 74, 3], [70, H - 98, 3.6], [150, H - 78, 3], [240, H - 104, 3.6], [360, H - 80, 2.4]); });
    lay(O, (q) => { fig(q, 'gazelleGraze', 30, H - 178, 118); fig(q, 'gazelleStand', 150, H - 212, 140, -1); fig(q, 'gazelleGraze', 268, H - 142, 74); });
    lay(Y, (q) => { for (let i = 0; i < 34; i++) { const x = 6 + i * 10.6 + R(i) * 6, y = H - 34 - R(i, 5) * 12, l = 14 + R(i, 6) * 18; st(q, [x, y, 1.8], [x + 3, y - l * .6, 1.5], [x + 7, y - l, .7]); } });
    lay(O, (q) => { for (let i = 0; i < 9; i++) dot(q, 20 + i * 40 + R(i, 8) * 14, H - 58 - R(i, 9) * 14, 3); });
    lay(W, (q) => { for (const d of [0, 11]) st(q, [0, H - 20 + d, 2], [50, H - 27 + d, 3.2], [110, H - 18 + d, 3], [180, H - 26 + d, 3.2], [250, H - 17 + d, 3], [320, H - 25 + d, 3], [360, H - 20 + d, 2]); }, .2);
    lay(S, (q) => { for (const [x, y] of [[60, 42], [92, 30], [126, 40]]) st(q, [x - 14, y - 5, .8], [x - 5, y - 3, 2], [x, y + 3, 2.4], [x + 5, y - 3, 2], [x + 14, y - 6, .8]); });
  },
  autumn({ lay, fig, st, dot }, H) {
    lay(S, (q) => { for (let i = 0; i < 7; i++) { const s = i < 4 ? -1 : 1, d = i < 4 ? i : i - 3, x = 232 + d * 17 * s * .9, y = 24 + d * 11; st(q, [x - 11, y - 4, .8], [x - 3, y - 2, 1.8], [x, y + 3, 2], [x + 3, y - 2, 1.8], [x + 11, y - 5, .8]); } });
    lay(Y, (q) => { st(q, [44, H - 34, 8], [48, H - 100, 6], [44, H - 140, 5]); st(q, [46, H - 120, 4], [20, H - 158, 2.4]); st(q, [46, H - 126, 4], [84, H - 164, 2.4]); for (let i = 0; i < 46; i++) dot(q, 6 + R(i) * 100, H - 224 + R(i, 4) * 88, 3 + R(i, 5) * 5); st(q, [0, H - 28, 3], [120, H - 34, 3.4], [240, H - 24, 3], [360, H - 32, 2.4]); });
    lay(O, (q) => { for (let i = 0; i < 12; i++) dot(q, 14 + R(i, 12) * 86, H - 214 + R(i, 13) * 72, 3); for (const [x, y, s] of [[232, H - 150, 116], [162, H - 176, 92], [128, H - 112, 84], [286, H - 196, 74], [214, H - 92, 64]]) fig(q, 'gazelle', x, y, s); });
    lay(Y, (q) => { for (let i = 0; i < 12; i++) { const x = 60 + R(i, 21) * 250, y = H - 10 - R(i, 22) * 200; st(q, [x, y, .8], [x + 4, y + 3, 2.4], [x + 9, y + 3, .7]); } }, .6);
  },
  summer({ lay, fig, st, dot }, H) {
    lay(O, (q) => { dot(q, 180, 84, 45); for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283, l = i % 2 ? 78 : 90; st(q, [180 + Math.cos(a) * 58, 84 + Math.sin(a) * 58, 3.6], [180 + Math.cos(a) * l, 84 + Math.sin(a) * l, 1.4]); } });
    lay(Y, (q) => { st(q, [0, H - 88, 3], [90, H - 96, 3.6], [200, H - 86, 3.4], [300, H - 97, 3.2], [360, H - 90, 2.4]); });
    lay(S, (q) => { // cracked bed of the stream
      const C = [[20, 72], [66, 78], [118, 70], [170, 80], [226, 71], [282, 79], [336, 72], [0, 40], [44, 46], [92, 38], [146, 47], [198, 40], [252, 48], [306, 40], [356, 46], [20, 10], [70, 16], [122, 8], [172, 16], [226, 8], [280, 15], [334, 9]].map(([x, y]) => [x, H - y]);
      const E = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [0, 7], [1, 8], [2, 9], [3, 10], [4, 11], [5, 12], [6, 13], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [8, 15], [8, 16], [9, 17], [10, 18], [11, 19], [12, 20], [13, 21], [15, 16], [16, 17], [18, 19], [19, 20], [20, 21]];
      for (const [a, b] of E) { const m = [(C[a][0] + C[b][0]) / 2 + (R(a * 9 + b) - .5) * 12, (C[a][1] + C[b][1]) / 2 + (R(a + b * 7) - .5) * 9]; st(q, [...C[a], 2.2], [...m, 1.3], [...C[b], 2.2]); }
      fig(q, 'vulture', 22, 30, 62); fig(q, 'vulture', 296, 62, 46); });
    lay(O, (q) => { fig(q, 'spearman', 246, H - 196, 118, -1); fig(q, 'gazelleStand', 44, H - 172, 92); });
  },
  winter({ lay, fig, st, dot }, H) {
    lay(S, (q) => { st(q, [-10, 64, 14], [90, 40, 20], [190, 58, 17], [290, 34, 21], [370, 58, 14]); st(q, [-10, 30, 18], [120, 14, 20], [250, 12, 20], [370, 24, 18]); fig(q, 'wolf', 206, H - 190, 74, -1); fig(q, 'wolf', 280, H - 204, 62, -1); }, .75);
    lay(O, (q) => { fig(q, 'cloaked', 84, H - 178, 134); });
    lay(S, (q) => { st(q, [26, H - 40, 4.4], [58, H - 54, 4]); st(q, [24, H - 54, 4], [60, H - 40, 4.4]); });
    lay(O, (q) => { fig(q, 'flame', 14, H - 112, 58); });
    lay(W, (q) => { st(q, [0, H - 24, 14], [90, H - 30, 13], [180, H - 26, 15], [270, H - 40, 15], [360, H - 46, 18]); st(q, [0, H - 8, 14], [180, H - 8, 16], [360, H - 12, 18]); for (let i = 0; i < 64; i++) dot(q, R(i, 31) * 356, 14 + R(i, 32) * (H - 70), 2 + R(i, 33) * 2.6); }, .16);
  },
  // endings, square 360 x 360
  over({ lay, fig, st, dot }, H) {
    lay(S, (q) => { for (let i = 0; i < 40; i++) { const x = R(i, 41) * 356, y = R(i, 42) * 150; dot(q, x, y, 1.3 + R(i, 43) * 1.8); } st(q, [0, 214, 3], [100, 206, 4], [220, 212, 4], [360, 204, 3]); }, .7);
    lay(S, (q) => { fig(q, 'vulture', 206, 28, 128); }, .6);
    lay(O, (q) => { fig(q, 'sitter', 14, 196, 100); fig(q, 'sitter', 246, 196, 100, -1); fig(q, 'cloaked', 72, 178, 96); });
    lay(Y, (q) => { fig(q, 'flame', 148, 196, 78); });
    lay(S, (q) => { st(q, [146, 282, 6], [214, 266, 5]); st(q, [146, 266, 5], [214, 284, 6]); });
    lay(O, (q) => { st(q, [40, 326, 8], [90, 318, 11], [170, 322, 12], [250, 318, 11], [300, 322, 7]); dot(q, 322, 320, 13); });
  },
  won({ lay, fig, st, dot }, H) {
    lay(Y, (q) => { dot(q, 180, 122, 96); }, .8);
    lay(S, (q) => { fig(q, 'tpillar', 92, 42, 176); }, .3);
    lay(PIG.stone, (q) => { fig(q, 'fox', 146, 116, 70); }, .1);
    lay(O, (q) => { ['dancerA', 'dancerB', 'dancerA', 'dancerB', 'dancerA'].forEach((f, i) => fig(q, f, -8 + i * 69, 226 - (i % 2 ? 6 : 0), 102)); for (let i = 0; i < 4; i++) st(q, [64 + i * 69, 238, 3], [71 + i * 69, 243, 3]); });
    lay(Y, (q) => { st(q, [6, 336, 4], [120, 342, 5], [240, 336, 5], [354, 341, 4]); });
  },
};
/** paint into a canvas element; w x h are css pixels */
export function paintScene(el, id, w = 360, hh = 300) { const k = kit(w, hh, 360); SCENES[id]?.(k, 360 * hh / w); el.width = w; el.height = hh; el.getContext('2d').drawImage(k.c, 0, 0); return el; }
