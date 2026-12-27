// Materials of the interface, all computed: limestone lit from a height field, ochre pigment, soot, hide.
// Own work: signed-distance slab + value noise + Lambert shading on the CPU, cached per size.
import { figurePath, strokePath, FIG } from './figures.js';

const N = 256; // seamless noise tile
let TILE = null;
function hash(x, y, s) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function octave(out, cells, amp, seed) {
  const st = N / cells;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = x / st, fy = y / st, ix = Math.floor(fx), iy = Math.floor(fy); let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = hash(ix % cells, iy % cells, seed), b = hash((ix + 1) % cells, iy % cells, seed), c = hash(ix % cells, (iy + 1) % cells, seed), d = hash((ix + 1) % cells, (iy + 1) % cells, seed);
    out[y * N + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v - 0.5);
  }
}
function tiles() {
  if (TILE) return TILE; const mk = (...o) => { const f = new Float32Array(N * N); o.forEach(([c, a], i) => octave(f, c, a, i * 17 + o.length)); return f; };
  TILE = { soft: mk([4, 1], [8, .6], [16, .35]), mid: mk([16, 1], [32, .7], [64, .4]), fine: mk([64, .7], [128, .7], [256, .5]) };
  const pits = new Float32Array(N * N); // pecked marks of the stone hammer
  for (let i = 0; i < 240; i++) { const cx = hash(i, 1, 5) * N, cy = hash(i, 2, 5) * N, r = 1 + hash(i, 3, 5) * 2.4, a = .4 + hash(i, 4, 5) * .6, R = Math.ceil(r + 1);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y * 1.2) / r; if (d < 1) { const k = ((Math.floor(cy) + y + N) % N) * N + (Math.floor(cx) + x + N) % N; pits[k] = Math.max(pits[k], a * (1 - d * d)); } } }
  TILE.pits = pits;
  const cel = (c) => { const f = new Float32Array(N * N), q = N / c; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const cx = Math.floor(x / q), cy = Math.floor(y / q); let b = 1e9, v = 0; // Voronoi cells: angular spalls along broken edges
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = (cx + i + c) % c, d = (cy + j + c) % c, px = (cx + i + .15 + .7 * hash(a, d, 21)) * q, py = (cy + j + .15 + .7 * hash(a, d, 22)) * q, e = (px - x) ** 2 + (py - y) ** 2; if (e < b) { b = e; v = hash(a, d, 23); } } f[y * N + x] = v; } return f; };
  TILE.cellA = cel(11); TILE.cellB = cel(26); return TILE;
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** separable box blur, in place, on a Float32Array */
export function blur(f, w, h, r, passes = 2) {
  r = Math.max(1, Math.round(r)); const t = new Float32Array(Math.max(w, h)), q = 1 / (2 * r + 1);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) { const o = y * w; let s = 0; for (let i = -r; i <= r; i++) s += f[o + Math.min(w - 1, Math.max(0, i))]; for (let x = 0; x < w; x++) { t[x] = s * q; s += f[o + Math.min(w - 1, x + r + 1)] - f[o + Math.max(0, x - r)]; } for (let x = 0; x < w; x++) f[o + x] = t[x]; }
    for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) s += f[Math.min(h - 1, Math.max(0, i)) * w + x]; for (let y = 0; y < h; y++) { t[y] = s * q; s += f[Math.min(h - 1, y + r + 1) * w + x] - f[Math.max(0, y - r) * w + x]; } for (let y = 0; y < h; y++) f[y * w + x] = t[y]; }
  }
  return f;
}
/** alpha of whatever draw(g) paints, as floats 0..1 */
export function maskOf(w, h, draw) { const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); draw(g); const d = g.getImageData(0, 0, w, h).data, f = new Float32Array(w * h); for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] / 255; return f; }

// pigments: only what the plateau offers
export const PIG = { stone: [205, 192, 163], stoneLit: [232, 222, 197], stoneShade: [120, 104, 82], ochre: [134, 42, 22], yellow: [186, 132, 48], soot: [34, 26, 21], lime: [241, 233, 214] };

/**
 * Light a height field. o: { w, h, sdf(x,y)->px inside (+) / outside (-), H: extra height Float32Array, bevel, rough, chip, tone, stain:Float32Array(0..1 red ochre), seed, flat }
 * returns a canvas with a transparent outside.
 */
export function stone(o) {
  const { w, h, sdf, H, bevel = 7, rough = 1, chip = 2.2, tone = 1, stain, seed = 0, grain = 1, base = PIG.stone, lift = 1, cell = 1 } = o, T = tiles(), n = w * h;
  const hf = new Float32Array(n), al = new Float32Array(n), ox = (seed * 71) % N, oy = (seed * 37) % N;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, a = ((y + oy) % N) * N + (x + ox) % N, b = (((y >> 1) + oy) % N) * N + ((x >> 1) + ox) % N; const d0 = sdf(x + .5, y + .5);
    if (d0 < -chip * 2 - 2) continue; const near = d0 < bevel * 3 ? ss(bevel * 3, 0, d0) : 0, ca = T.cellA[a], cb = T.cellB[a];
    const d = d0 - (T.mid[a] + .5) * chip * .35 - near * chip * cell * ((ca > .62 ? (ca - .62) * 7.5 : 0) + cb * .8) - near * Math.max(0, T.soft[b] - .3) * chip * 5;
    al[i] = ss(-.6, .9, d); if (d <= -1) continue;
    const e = Math.min(1, Math.max(0, d / bevel)); hf[i] = (e * .55 + (1 - (1 - e) * (1 - e)) * .45) * bevel * .5 * lift + near * (ca + cb * .5) * bevel * .15 * cell + (T.mid[a] * .5 + T.fine[a] * .34) * rough - T.pits[a] * .75 * rough + (H ? H[i] : 0);
  }
  const pat = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, b = (((y >> 1) + oy + 40) % N) * N + ((x >> 1) + ox) % N; if (al[i] > 0) pat[i] = ss(.05, .55, T.soft[b] * .8 + T.mid[b] * .2 + ss(bevel * 7, 0, sdf(x, y)) * .34); }
  const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h); light(im.data, hf, al, w, h, 0, 0, w, h, { T, ox, oy, tone, stain, grain, base, pat }); g.putImageData(im, 0, 0); c._hf = hf; c._al = al; c._o = { T, ox, oy, tone, stain, grain, base, pat }; return c;
}
/** shade a rectangle of a height field into RGBA data (data covers the whole w x h) */
export function light(D, hf, al, w, h, x0, y0, x1, y1, { T = tiles(), ox = 0, oy = 0, tone = 1, stain, grain = 1, base = PIG.stone, pat, dir }) {
  const [lx, ly, lz] = dir || [-.52, -.62, .59];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = y * w + x, k = i * 4; if (al && al[i] <= 0) { D[k + 3] = 0; continue; }
    const l = hf[x > 0 ? i - 1 : i], r = hf[x < w - 1 ? i + 1 : i], u = hf[y > 0 ? i - w : i], dn = hf[y < h - 1 ? i + w : i];
    let nx = (l - r) * .5, ny = (u - dn) * .5; const q = 1 / Math.sqrt(nx * nx + ny * ny + 1), dif = Math.max(0, (nx * lx + ny * ly + lz) * q);
    const a = ((y + oy) % N) * N + (x + ox) % N, b = (((y >> 1) + oy) % N) * N + ((x >> 1) + ox + 90) % N, v = T.soft[b] * .07 + T.fine[a] * .06 * grain + T.mid[a] * .035 * grain;
    const L = (.47 + dif * .9) * (1 + v) * tone, warm = 1 + (dif - .59) * .1;
    let R = base[0] * L * warm, G = base[1] * L, B = base[2] * L * (2 - warm) * (1 - T.soft[b] * .07);
    if (pat) { const p = pat[i] * .3; R *= 1 - p * .62; G *= 1 - p * .56; B *= 1 - p * .5; } // grey weathering crust
    if (stain) { const s = stain[i] * (.86 + T.fine[a] * .7 * grain); if (s > 0.003) { const m = Math.min(1, s), sh = .72 + dif * .5; R += (PIG.ochre[0] * sh - R) * m; G += (PIG.ochre[1] * sh - G) * m; B += (PIG.ochre[2] * sh - B) * m; } }
    D[k] = R; D[k + 1] = G; D[k + 2] = B; D[k + 3] = al ? al[i] * 255 : 255;
  }
}
/** rounded-rectangle distance field */
export const boxSdf = (w, h, pad = 3, r = 8) => { const hx = w / 2 - pad - r, hy = h / 2 - pad - r; return (x, y) => { const dx = Math.abs(x - w / 2) - hx, dy = Math.abs(y - h / 2) - hy; return r - (Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0)); }; };
export const ellipseSdf = (w, h, pad = 2, sq = 2.4) => { const a = w / 2 - pad, b = h / 2 - pad; return (x, y) => { const dx = Math.abs(x - w / 2) / a, dy = Math.abs(y - h / 2) / b; return (1 - Math.pow(Math.pow(dx, sq) + Math.pow(dy, sq), 1 / sq)) * Math.min(a, b); }; };

const cache = new Map();
const memo = (k, f) => { let v = cache.get(k); if (!v) { if (cache.size > 400) cache.clear(); cache.set(k, v = f()); } return v; };
export const url = (c) => c._url || (c._url = c.toDataURL('image/png'));

/**
 * pigment drawing of a figure: rubbed by hand, so the edge wobbles and the colour thins out.
 * color [r,g,b]; dry 0..1 = how much stone shows through.
 */
export function pigment(id, size, color = PIG.ochre, { dry = .5, flip = 1, grow = 0, seed = 3 } = {}) {
  size = Math.round(size); return memo(`p|${id}|${size}|${color}|${dry}|${flip}|${grow}`, () => {
    const pad = Math.ceil(size * .06), k = (size - pad * 2) / 100, f = FIG[id];
    const m = maskOf(size, size, (g) => { g.beginPath(); figurePath(g, id, flip < 0 ? size - pad : pad, pad, k, flip, grow); g.fill(); if (f?.c?.length) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (const s of f.c) strokePath(g, s, flip < 0 ? size - pad : pad, pad, k, flip); g.fill(); } });
    return rub(m, size, size, color, dry, seed);
  });
}
/** turn a coverage mask into rubbed pigment */
export function rub(m, w, h, color, dry = .5, seed = 3, wob = 3) {
  const T = tiles(), c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data, amp = Math.min(wob, Math.max(.6, Math.min(w, h) * .016)), ox = (seed * 53) % N, z = w < 60 ? 3 : 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = ((y * z + ox) % N) * N + (x * z + ox) % N, b = ((y + ox) % N) * N + (x + ox) % N, sx = Math.round(x + T.mid[a] * amp * 1.5), sy = Math.round(y + T.mid[(a + 7919) % (N * N)] * amp * 1.5);
    let v = sx >= 0 && sy >= 0 && sx < w && sy < h ? m[sy * w + sx] : 0; v = v * .75 + m[y * w + x] * .25; if (v <= 0) continue;
    const t = 1 - dry * Math.max(0, T.mid[b] * .55 + T.fine[b] * .75 + .08), s = 1 + T.soft[b] * .16, i = (y * w + x) * 4;
    D[i] = color[0] * s; D[i + 1] = color[1] * s; D[i + 2] = color[2] * s; D[i + 3] = 255 * Math.min(1, v * t);
  }
  g.putImageData(im, 0, 0); return c;
}
/** a brushed patch of colour with dry ends, for primary buttons, selection and soot behind text over the landscape */
export function brush(w, h, color, { a = 1, dry = .6, seed = 1, soft = .1, streak = 1 } = {}) {
  w = Math.round(w); h = Math.round(h); return memo(`b|${w}|${h}|${color}|${a}|${dry}|${seed}|${soft}|${streak}`, () => {
    const T = tiles(), c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data, o = seed * 29;
    for (let y = 0; y < h; y++) { const row = hash(y >> 1, seed, 9), ey = Math.min(y, h - 1 - y) / (h * soft + 1);
      for (let x = 0; x < w; x++) {
        const n = ((y * 2 + o) % N) * N + (((x * .35) | 0) + o) % N, q = ((y + o) % N) * N + (x + o) % N, ex = Math.min(x, w - 1 - x) / (w * soft * .7 + 2);
        const st = (T.mid[n] * 1.1 + (row - .5) * .5) * streak, e = ss(.05, 1, ex + st * .55 + T.mid[q] * .3) * ss(.0, 1, ey + T.mid[q] * .7 + .25), i = (y * w + x) * 4;
        D[i] = color[0]; D[i + 1] = color[1]; D[i + 2] = color[2]; D[i + 3] = 255 * a * e * Math.min(1, Math.max(0, 1 - dry * Math.max(0, st * .8 + T.fine[q] * .7 - .1)));
      } }
    g.putImageData(im, 0, 0); return c;
  });
}
/** scraped hide: shape with leg stubs, warm brown skin, darker rim */
export function hide(w, h, seed = 2) {
  w = Math.round(w); h = Math.round(h); return memo(`h|${w}|${h}|${seed}`, () => {
    const T = tiles(), c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data, ox = seed * 31;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = Math.abs(x / w - .5) * 2, v = Math.abs(y / h - .5) * 2, b = (((y >> 1) + ox) % N) * N + ((x >> 1) + ox) % N, q = ((y + ox) % N) * N + (x + ox) % N;
      const ed = Math.max(u + .035 * (1 - Math.cos(v * 3.6)) * 1.4, v + .03 * (1 - Math.cos(u * 3.8)) * 1.3), d = (1 - ed) * Math.min(w, h) * .5 - 4 - (T.soft[b] + .3) * 7; if (d < -1) continue;
      const e = ss(0, 26, d), s = .82 + .18 * e + T.soft[b] * .1 + T.mid[q] * .05 + T.fine[q] * .035, i = (y * w + x) * 4;
      D[i] = 204 * s; D[i + 1] = 172 * s * (.94 + .06 * e); D[i + 2] = 126 * s * (.86 + .14 * e); D[i + 3] = 255 * ss(-1, 1, d);
    }
    g.putImageData(im, 0, 0); return c;
  });
}
/** a small stone (pebble) or tablet, cached */
export const pebble = (w, h, seed = 1, o = {}) => memo(`e|${w}|${h}|${seed}|${JSON.stringify(o)}`, () => stone({ w: Math.round(w), h: Math.round(h), sdf: ellipseSdf(w, h, 2.5, 2.5), bevel: Math.min(w, h) * .3, chip: 1.4, rough: .55, cell: 0, seed, ...o }));
export const tablet = (w, h, seed = 1, o = {}) => memo(`t|${w}|${h}|${seed}|${JSON.stringify(o)}`, () => stone({ w: Math.round(w), h: Math.round(h), sdf: boxSdf(w, h, 3, o.r ?? 7), bevel: 6, chip: 1.8, rough: .6, cell: .5, seed, ...o }));
export const slab = (w, h, seed = 1) => memo(`s|${w}|${h}|${seed}`, () => stone({ w: Math.round(w), h: Math.round(h), sdf: boxSdf(w, h, 5, 14), bevel: 11, chip: 4.2, rough: .62, grain: .7, tone: 1.02, seed }));
export { hash, ss, N as NOISE_N, tiles };
