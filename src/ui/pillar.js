// The title screen's T-shaped pillar: a real height field with relief animals, the bent arm and hands of the
// Göbeklitepe pillars and the game title cut into the head, lit from the upper left.
import { stone, maskOf, blur, ss } from './stone.js';
import { figurePath, strokePath } from './figures.js';

/** o: {w, h, head:{x,y,w,h}, shaft:{x,w}, title, font, titleSize, s (pixel scale), motifs:[{id,x,y,k,flip}], arm:bool} in css px -> canvas (w*s x h*s) */
export function drawPillar(o) {
  const s = o.s, W = Math.round(o.w * s), Hh = Math.round(o.h * s), hd = o.head, sh = o.shaft;
  const box = (x, y, cx, cy, hx, hy, r) => { const dx = Math.abs(x - cx) - hx + r, dy = Math.abs(y - cy) - hy + r; return r - (Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0)); };
  const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };
  const sdf = (x, y) => { x /= s; y /= s; const lean = (y - hd.y) * .006; const a = box(x + (y - hd.y - hd.h / 2) * .02, y + (x - hd.x) * .012, hd.x + hd.w / 2, hd.y + hd.h / 2, hd.w / 2, hd.h / 2, 13), b = box(x + lean, y, sh.x + sh.w / 2, o.h * .5 + hd.y + hd.h * .4 + 60, sh.w / 2, o.h * .5 + 60, 8); return smax(a, b, 26) * s; };
  const H = new Float32Array(W * Hh);
  // raised relief
  const rel = maskOf(W, Hh, (g) => { g.scale(s, s); for (const m of o.motifs || []) { g.beginPath(); figurePath(g, m.id, m.flip < 0 ? m.x + 100 * m.k : m.x, m.y, m.k, m.flip || 1); g.fill(); }
    if (o.arm) { const L = sh.x, R = sh.x + sh.w, y0 = hd.y + hd.h + 26, y1 = o.h - 78, m = (L + R) / 2; g.beginPath(); // arms come down the edges, bend, and the long fingers meet above the belt
      for (const d of [1, -1]) { const e = d > 0 ? L + 9 : R - 9; strokePath(g, [[e, y0, 5], [e - d, (y0 + y1) / 2, 6], [e + d * 2, y1 - 34, 6.5], [e + d * 14, y1 - 12, 6.5], [e + d * 40, y1, 6]]); for (let k = 0; k < 4; k++) strokePath(g, [[e + d * 40, y1 - 5 + k * 3.4, 3], [m - d * (15 - k * 1.5), y1 - 9 + k * 6.2, 2.1]]); } g.fill(); } });
  const relB = blur(rel.slice(), W, Hh, 1.6 * s, 2), relIn = blur(rel.slice(), W, Hh, 5 * s, 2);
  // incised title with ochre left in the grooves
  const cut = maskOf(W, Hh, (g) => { g.scale(s, s); g.font = `${o.titleSize}px ${o.font}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.translate(hd.x + hd.w / 2, hd.y + hd.h / 2); g.rotate(-.012); for (const [t, y] of o.lines) g.fillText(t, 0, y); });
  const cutB = blur(cut.slice(), W, Hh, 1.1 * s, 2), cutW = blur(cut.slice(), W, Hh, 2.2 * s, 2);
  for (let i = 0; i < H.length; i++) H[i] = (relB[i] * 3.4 + relIn[i] * 2.6 - (cutB[i] * 2 + cutW[i] * 1.6)) * s;
  const stain = cutB; for (let i = 0; i < stain.length; i++) stain[i] = ss(.3, .62, stain[i]) * .97;
  return stone({ w: W, h: Hh, sdf, H, stain, bevel: 11 * s, chip: 3.2 * s, rough: .9, grain: .9, seed: 4 });
}
