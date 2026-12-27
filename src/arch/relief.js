// Relief baking: 2D drawing -> height field -> slope + cavity, stored in one RGBA8 texture array (one layer per carved stone).
// Distance transform after Felzenszwalb & Huttenlocher as written in mapbox/tiny-sdf (BSD-2-Clause, https://github.com/mapbox/tiny-sdf), adapted to float grids.
import * as THREE from 'three';
import { Pen, drawMotif, MOTIFS } from './motifs.js';
/** Self-contained on purpose: its source text is also what the background workers run. fa, ca = alpha of the two drawings (0-255). */
function computeRelief(fa, ca, w, h, SLOPE, k, depth, bevel, cutDepth, dome) {
  const INF = 1e20, N = w * h, m = Math.max(w, h), f = new Float64Array(m), z = new Float64Array(m + 1), v = new Uint16Array(m), a = new Float64Array(N), b = new Float64Array(N), H = new Float32Array(N), t = new Float32Array(N), B = new Float32Array(N), data = new Uint8Array(N * 4);
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function edt1d(g, o, st, n) { v[0] = 0; z[0] = -INF; z[1] = INF; f[0] = g[o]; for (let q = 1, k = 0; q < n; q++) { const fq = f[q] = g[o + q * st], q2 = q * q; let s; do { const r = v[k]; s = (fq - f[r] + q2 - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k], d = q - r; g[o + q * st] = f[r] + d * d; } }
  const edt = (g) => { for (let x = 0; x < w; x++) edt1d(g, x, w, h); for (let y = 0; y < h; y++) edt1d(g, y * w, 1, w); };
  const blur = (A) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; B[i] = (A[x ? i - 1 : i] + 2 * A[i] + A[x < w - 1 ? i + 1 : i]) * 0.25; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; A[i] = (B[y ? i - w : i] + 2 * B[i] + B[y < h - 1 ? i + w : i]) * 0.25; } };
  for (let i = 0; i < N; i++) { const q = fa[i] / 255; if (q <= 0) { a[i] = 0; b[i] = INF; } else if (q >= 1) { a[i] = INF; b[i] = 0; } else { const d = 0.5 - q; a[i] = Math.max(0, -d) ** 2; b[i] = Math.max(0, d) ** 2; } }
  edt(a); edt(b); const bv = bevel * k, dm = 0.09 * k;
  for (let i = 0; i < N; i++) { const d = Math.sqrt(a[i]); H[i] = ss(-0.12, 1, d / bv) * (1 - dome) * (d > 0 ? 1 : 0) + dome * Math.sqrt(1 - (1 - Math.min(1, d / dm)) ** 2); }
  // engraved lines, softened by a small tent blur
  for (let i = 0; i < N; i++) t[i] = ca[i] / 255; blur(t); for (let i = 0; i < N; i++) H[i] = Math.max(0, H[i] - cutDepth * t[i] * Math.min(1, H[i] * 1.6)); blur(H);
  const sc = depth * k / (2 * SLOPE) * 127; // dh/dx per metre / metre
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, xl = x ? i - 1 : i, xr = x < w - 1 ? i + 1 : i, yu = y ? i - w : i, yd = y < h - 1 ? i + w : i, dx = (H[xr] - H[xl]) * sc, dy = (H[yd] - H[yu]) * sc, q = i * 4;
    data[q] = Math.min(255, H[i] * 255); data[q + 1] = Math.max(0, Math.min(255, 128 + dx)); data[q + 2] = Math.max(0, Math.min(255, 128 + dy));
    const out = Math.sqrt(b[i]) / k, ins = Math.sqrt(a[i]) / k; // cavity: contact line around the figure + engraved lines
    data[q + 3] = 255 * Math.min(1, Math.max(b[i] > 0 ? Math.exp(-out / 0.016) : Math.exp(-ins / 0.007) * 0.8, t[i] * (fa[i] / 255) * 1.1)); }
  return data;
}
/** two background workers, shared by all worlds; null where workers are not available */
let pool; function workers() { if (pool !== undefined) return pool; try { const url = URL.createObjectURL(new Blob([`const f=${computeRelief.toString()};onmessage=(e)=>{const m=e.data,r=f(...m.a);postMessage({id:m.id,r},[r.buffer]);}`], { type: 'text/javascript' })), jobs = new Map(); let id = 0, turn = 0; const list = [0, 1, 2].slice(0, Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1))).map(() => { const w = new Worker(url); w.onmessage = (e) => { const j = jobs.get(e.data.id); jobs.delete(e.data.id); j?.res(e.data.r); }; w.onerror = () => { pool = null; for (const [, j] of jobs) j.res(computeRelief(...j.a)); jobs.clear(); }; return w; }); pool = { run: (a) => new Promise((res) => { jobs.set(++id, { res, a }); list[turn++ % list.length].postMessage({ id, a }); }) }; } catch { pool = null; } return pool; }
export const SLOPE = 3.0; // slope range stored in 8 bits
export class ReliefBaker {
  constructor(w, h, layers) { this.w = w; this.h = h; this.n = layers; this.data = new Uint8Array(w * h * 4 * layers); this.meta = [];
    for (let i = 0; i < w * h * layers; i++) { this.data[i * 4 + 1] = this.data[i * 4 + 2] = 128; }
    const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); }; this.fill = mk(); this.cut = mk(); this.pen = new Pen(this.fill, this.cut);
    this.pending = new Set(); this.rev = []; this.tex = null; }
  /** draw(pen, k = px per metre) in pixels; o: {k px/m, depth m, bevel m, cut m} */
  bake(layer, draw, { k, depth = 0.024, bevel = 0.022, cutDepth = 0.4, dome = 0.25 }) {
    const { w, h } = this, N = w * h; for (const g of [this.fill, this.cut]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); } draw(this.pen, k);
    const alpha = (g) => { const d = g.getImageData(0, 0, w, h).data, o = new Uint8Array(N); for (let i = 0; i < N; i++) o[i] = d[i * 4 + 3]; return o; }, args = [alpha(this.fill), alpha(this.cut), w, h, SLOPE, k, depth, bevel, cutDepth, dome];
    this.meta[layer] = { depth, k }; const rev = this.rev[layer] = (this.rev[layer] || 0) + 1, put = (r) => { if (this.rev[layer] !== rev) return; this.data.set(r, layer * N * 4); if (this.tex) { this.tex.addLayerUpdate(layer); this.tex.needsUpdate = true; } };
    const W = workers(); if (!W) return put(computeRelief(...args)); const p = W.run(args).then((r) => { put(r); this.pending.delete(p); }); this.pending.add(p);
  }
  /** resolves when every relief drawn so far is in the texture */
  async ready() { while (this.pending.size) await Promise.all([...this.pending]); }
  texture() { const t = this.tex = new THREE.DataArrayTexture(this.data, this.w, this.h, this.n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
}
export { drawMotif, MOTIFS };
