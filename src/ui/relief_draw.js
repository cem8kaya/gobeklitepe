// The player's drawing as cut stone: the same raised / engraved canvases the 3D baker uses (arch/design.js), turned into a lit height field.
import { DESIGN_H, DESIGN_W, drawDesign } from '../arch/design.js';
import { drawMotif, Pen } from '../arch/motifs.js';
import { blur, boxSdf, canvas, light, PIG, rub, stone, url } from './stone.js';
const ctx2 = (w, h) => canvas(w, h).getContext('2d', { willReadFrequently: true });
/** masks (raised, engraved) of a design at k px per unit */
export function designMasks(design, k, pad = 0) { const w = Math.round(DESIGN_W * k + pad * 2), h = Math.round(DESIGN_H * k + pad * 2), p = new Pen(ctx2(w, h), ctx2(w, h)); drawDesign(p, design, pad, pad, k); return { w, h, f: alpha(p.f, 0, 0, w, h), c: alpha(p.c, 0, 0, w, h) }; }
const alpha = (g, x, y, w, h) => { const d = g.getImageData(x, y, w, h).data, f = new Float32Array(w * h); for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] / 255; return f; };
/** height from the two masks, in px; u = px size of one third of a unit */
export function heights(f, c, w, h, u) { const a = blur(f.slice(), w, h, 1.3 * u, 2), b = blur(f.slice(), w, h, 4.5 * u, 2), q = blur(c.slice(), w, h, .8 * u, 1), H = new Float32Array(w * h); for (let i = 0; i < H.length; i++) H[i] = (a[i] * 5.4 + b[i] * 3.4 - q[i] * 4.6) * u; return H; }
/** light from an angle in degrees: -90 = from above, -180 = from the left, 0 = from the right; low, so that relief stands out */
export const raking = (deg) => { const a = deg * Math.PI / 180; return [Math.cos(a) * .84, Math.sin(a) * .84, .54]; };

/** a face of the pillar that is redrawn piece by piece while you work on it */
export function reliefFace(k, pad = 12, seed = 9) {
  const w = Math.round(DESIGN_W * k + pad * 2), h = Math.round(DESIGN_H * k + pad * 2), c = stone({ w, h, sdf: boxSdf(w, h, 4, 10), bevel: 11, chip: 4, rough: .62, seed }), g = c.getContext('2d'), base = c._hf.slice(), hf = c._hf, im = g.createImageData(w, h), pen = new Pen(ctx2(w, h), ctx2(w, h)), keep = [canvas(w, h), canvas(w, h)], u = k / 3, M = Math.ceil(14 * u) + 2; let dir = raking(-125);
  const F = { c, w, h, k, pad,
    refresh(x0 = 0, y0 = 0, x1 = w, y1 = h) { x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1)); if (x1 <= x0 || y1 <= y0) return; const X0 = Math.max(0, x0 - M), Y0 = Math.max(0, y0 - M), W = Math.min(w, x1 + M) - X0, Hh = Math.min(h, y1 + M) - Y0, H = heights(alpha(pen.f, X0, Y0, W, Hh), alpha(pen.c, X0, Y0, W, Hh), W, Hh, u); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * w + x; hf[i] = base[i] + H[(y - Y0) * W + x - X0]; } F.light(x0 - 1, y0 - 1, x1 + 1, y1 + 1); },
    light(x0 = 0, y0 = 0, x1 = w, y1 = h) { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); light(im.data, hf, c._al, w, h, x0, y0, x1, y1, { ...c._o, dir }); g.putImageData(im, 0, 0, x0, y0, x1 - x0, y1 - y0); },
    lamp(deg) { dir = raking(deg); F.light(); },
    /** draw everything that is finished; `live` strokes go on top of this */
    set(items) { for (const q of [pen.f, pen.c]) { q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); } drawDesign(pen, { items }, pad, pad, k); [pen.f, pen.c].forEach((q, i) => { const m = keep[i].getContext('2d'); m.clearRect(0, 0, w, h); m.drawImage(q.canvas, 0, 0); }); F.refresh(); },
    live(items, boxes = [[0, 0, DESIGN_W, DESIGN_H]]) { [pen.f, pen.c].forEach((q, i) => { q.clearRect(0, 0, w, h); q.drawImage(keep[i], 0, 0); }); drawDesign(pen, { items }, pad, pad, k); for (const b of boxes) F.refresh(b[0] * k + pad - 2, b[1] * k + pad - 2, b[2] * k + pad + 2, b[3] * k + pad + 2); },
  }; F.light(); return F;
}
const tiles = new Map();
/** small picture of the whole design on its stone, for panels */
export function designTile(design, height) { const k = Math.min(3, height * 1.5 / 230), key = JSON.stringify(design?.items || []) + height; let c = tiles.get(key); if (!c) { if (tiles.size > 6) tiles.clear(); const F = reliefFace(k, Math.round(5 * k)); F.set(design?.items || []); tiles.set(key, c = F.c); } const o = canvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); o.style.height = height + 'px'; o.style.width = Math.round(height * c.width / c.height) + 'px'; o.setAttribute('aria-hidden', 'true'); return o; }
const pics = new Map();
/** flat ochre picture of a known figure, for the palette */
export function motifSign(id, size, color = PIG.ochre) { const key = id + size + color; let u = pics.get(key); if (!u) { const p = new Pen(ctx2(size, size), ctx2(size, size)); drawMotif(p, id, size / 2, size / 2, size * .92); const f = alpha(p.f, 0, 0, size, size), c = alpha(p.c, 0, 0, size, size); for (let i = 0; i < f.length; i++) f[i] = Math.max(0, f[i] - c[i]); pics.set(key, u = url(rub(f, size, size, color, .3, 3, 1))); } return u; }
/** points over the raised area in walking order, for the carving game */
export function walk(m, w, h, n) { const P = []; for (let y = 4; y < h - 4; y += 5) for (let x = 4; x < w - 4; x += 5) if (m[y * w + x] > .5) P.push([x, y]); if (!P.length) return []; const S = [P[0]], D = P.map(() => 1e9); while (S.length < Math.min(n, P.length)) { const a = S[S.length - 1]; let b = 0; P.forEach((p, i) => { D[i] = Math.min(D[i], (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2); if (D[i] > D[b]) b = i; }); S.push(P[b]); } const o = [S.sort((a, b) => a[1] - b[1]).shift()]; while (S.length) { const a = o[o.length - 1]; let b = 0, d = 1e9; S.forEach((p, i) => { const q = Math.hypot(p[0] - a[0], p[1] - a[1]); if (q < d) { d = q; b = i; } }); o.push(S.splice(b, 1)[0]); } return o; }
