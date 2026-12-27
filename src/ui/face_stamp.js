// The calm face of a pillar, learned at Karahantepe: one brow line, two deep eyes, a long blunt nose, no mouth. Own drawing.
// It is not a motif of the arch module: the editor keeps it as one movable figure and hands out plain strokes (see arch/design.js).
import { DESIGN_H, DESIGN_W } from '../arch/design.js';
export const FACE = 'pface';
// [kind, width, points...] in a unit box around the middle; y grows downwards
const LINES = [
  ['b', .085, -.4, -.27, -.41, .02, -.33, .3, -.15, .47, 0, .5, .15, .47, .33, .3, .41, .02, .4, -.27], // cheeks and chin, softly raised
  ['b', .135, -.42, -.27, -.22, -.335, 0, -.3, .22, -.335, .42, -.27],                                   // brow
  ['b', .125, 0, -.28, 0, -.02, 0, .17], ['b', .115, -.06, .2, .06, .2],                                  // nose, blunt at the end
  ['l', .15, -.245, -.1, -.185, -.1], ['l', .15, .185, -.1, .245, -.1],                                   // eyes, cut deep
];
export const FACE_ITEMS = LINES.length, FACE_POINTS = LINES.reduce((a, l) => a + (l.length - 2) / 2, 0);
const r1 = (v) => Math.round(v * 10) / 10, cl = (v, b) => Math.min(b, Math.max(0, v));
/** ['s', 'pface', x, y, size, rot, flip] -> its strokes */
export function faceStrokes([, , x, y, size, rot = 0, flip = 0]) {
  const a = rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), f = flip ? -1 : 1;
  return LINES.map(([kind, w, ...p]) => { const o = [kind, r1(Math.min(24, Math.max(.6, w * size)))]; for (let i = 0; i < p.length; i += 2) { const px = p[i] * f * size, py = p[i + 1] * size * 1.12; o.push(r1(cl(x + px * c - py * s, DESIGN_W)), r1(cl(y + px * s + py * c, DESIGN_H))); } return o; });
}
export const expand = (it) => (it[0] === 's' && it[1] === FACE ? faceStrokes(it) : [it]);
export const faceLearned = (game) => !!game?.state?.network?.learned?.includes('face');
