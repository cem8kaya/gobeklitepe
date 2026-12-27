// Prints pressed into wet clay: the outline becomes a height field and is lit like every stone in the interface.
import { figurePath, polyPath, strokePath } from './figures.js';
import { blur, boxSdf, canvas, hash, maskOf, stone } from './stone.js';
import { SPECIES } from './tracks_data.js';
/** add one print to a path. x,y centre; s = pixels per cm; rot 0 = walking up */
export function printPath(g, id, x, y, s, rot = 0) { const S = SPECIES[id]; g.save(); g.translate(x, y); g.rotate(rot); for (const p of S.p || []) polyPath(g, p, 0, 0, s); for (const l of S.s || []) strokePath(g, l, 0, 0, s); g.restore(); }
/** a child's hand, about 12 cm */
const handPath = (g, x, y, s, rot) => { g.save(); g.translate(x, y); g.rotate(rot); figurePath(g, 'hand', -50 * .118 * s, -52 * .118 * s, .118 * s); g.restore(); };
/** mud patch w x h with prints [{id,x,y,rot,s}], hand {x,y,s,rot}, pool {x,y,rx,ry} */
export function mud(w, h, { prints = [], hand, pool, seed = 1, depth = 1 }) {
  const M = maskOf(w, h, (g) => { g.beginPath(); for (const p of prints) printPath(g, p.id, p.x, p.y, p.s, p.rot); if (hand) handPath(g, hand.x, hand.y, hand.s, hand.rot); g.fill(); }), n = w * h, a = blur(M.slice(), w, h, 1.6, 2), b = blur(M.slice(), w, h, 5, 2), H = new Float32Array(n), wet = new Float32Array(n), pl = (x, y) => { if (!pool) return 9; const q = Math.atan2(y - pool.y, x - pool.x); return Math.hypot((x - pool.x) / pool.rx, (y - pool.y) / pool.ry) * (1 + .07 * Math.sin(q * 3 + 1) + .04 * Math.sin(q * 7)); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, d = pl(x, y); H[i] = (-10.5 * a[i] + 6.4 * Math.max(0, b[i] - a[i])) * depth + (d < 1.25 ? -7 * Math.max(0, Math.min(1, (1.25 - d) / .3)) : 0); wet[i] = Math.max(a[i], d < 1.5 ? Math.min(1, (1.5 - d) / .4) : 0); }
  const box = boxSdf(w, h, 7, 34), c = stone({ w, h, sdf: (x, y) => box(x, y) - 5 * Math.sin(x * .021 + seed) - 4 * Math.sin(y * .03 + seed * 2), H, bevel: 9, chip: 3, rough: .62, cell: .2, seed: seed + 30, base: [143, 109, 77], grain: .8, tone: 1.02 }), g = c.getContext('2d', { willReadFrequently: true });
  const im = g.getImageData(0, 0, w, h), D = im.data; for (let i = 0; i < n; i++) { const k = i * 4, q = 1 - wet[i] * .34; D[k] *= q; D[k + 1] *= q * .985; D[k + 2] *= q * .97; } g.putImageData(im, 0, 0);
  if (pool) { const p = canvas(w, h), q = p.getContext('2d'); q.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * 6.283, r = 1 / (1 + .07 * Math.sin(t * 3 + 1) + .04 * Math.sin(t * 7)); q.lineTo(pool.x + Math.cos(t) * pool.rx * r, pool.y + Math.sin(t) * pool.ry * r); } q.fillStyle = '#4d5f63'; q.fill(); q.clip(); const s = q.createLinearGradient(0, pool.y - pool.ry, 0, pool.y + pool.ry); s.addColorStop(0, 'rgba(203,214,206,.85)'); s.addColorStop(.6, 'rgba(120,140,140,.35)'); s.addColorStop(1, 'rgba(52,60,56,.5)'); q.fillStyle = s; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(240,238,220,.4)'; q.lineWidth = 1.4; for (let i = 0; i < 5; i++) { q.beginPath(); q.ellipse(pool.x + (hash(i, seed, 4) - .5) * pool.rx, pool.y + (hash(i, seed, 5) - .5) * pool.ry, 9 + i * 4, 3 + i, 0, .4, 2.6); q.stroke(); } g.drawImage(p, 0, 0); }
  return c;
}
