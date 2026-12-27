// Every leaf, ear, berry and tuft texture of the flora module, painted with canvas 2D into one atlas at start-up.
// Convention: neutral grey pixels are tinted by the season colour in the shader, coloured pixels (twigs, fruit, petals) are used as painted.
// Mip levels are built here: colour bleeds under transparent texels and alpha coverage is preserved per cell,
// so crowns and grass do not thin out with distance.
import * as THREE from 'three';
import { mulberry32 } from '../core/rng.js';

/** cell id -> [x, y, w, h] in 1/8 of the atlas, y counted from the top */
export const CELLS = {
  almond: [0, 0, 2, 2], blossom: [2, 0, 2, 2], pistachio: [4, 0, 2, 2], oak: [6, 0, 2, 2],
  hawthorn: [0, 2, 2, 2], twigs: [2, 2, 2, 2], pistFruit: [4, 2, 2, 2], hawFruit: [6, 2, 2, 2],
  almFruit: [0, 4, 2, 2], thorn: [2, 4, 2, 2], einkorn: [4, 4, 2, 2], barley: [6, 4, 2, 2],
  grass: [0, 6, 2, 2], earE: [2, 6, 1, 2], earB: [3, 6, 1, 2], reed: [4, 6, 1, 2],
  lentil: [5, 6, 1, 1], herbLeaf: [6, 6, 1, 1], umbel: [7, 6, 1, 1], nettle: [5, 7, 1, 1], plume: [6, 7, 1, 1], solid: [7, 7, 1, 1],
  straw: [7, 7, 1, 1], reedStem: [7, 7, 1, 1], // same white patch, own season tint
  // the stands worth harvesting: same pictures as the wild carpet, but riper colours of their own
  ripeEarE: [2, 6, 1, 2], ripeEarB: [3, 6, 1, 2], ripeStraw: [7, 7, 1, 1], ripeE: [4, 4, 2, 2], ripeB: [6, 4, 2, 2], mat: [0, 6, 2, 2],
};
export const CELL_ID = Object.fromEntries(Object.keys(CELLS).map((k, i) => [k, i]));
export const N_CELLS = Object.keys(CELLS).length;
export const cellRects = () => Object.values(CELLS).map((c) => new THREE.Vector4(c[0] / 8, c[1] / 8, c[2] / 8, c[3] / 8));
const TAU = Math.PI * 2;

export function paintAtlas(size) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d', { willReadFrequently: true });
  const u = size / 8, rng = mulberry32(4711), R = (a, b) => a + (b - a) * rng(), grey = (v) => { v = Math.max(0, Math.min(255, Math.round(v * 255))); return `rgb(${v},${v},${v})`; };
  const rgb = (r, gg, b, k = 1) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, gg * k) | 0},${Math.min(255, b * k) | 0})`;
  /** cell space: x -0.5..0.5 (times aspect), y 0..1 upward */
  const cell = (name, fn) => { const [x, y, w, h] = CELLS[name], S = h * u; g.save(); g.beginPath(); g.rect(x * u + 1, y * u + 1, w * u - 2, h * u - 2); g.clip(); const m = /Fruit/.test(name) ? 1 : name === 'pistachio' ? 0.84 : 0.92; g.setTransform(S * m, 0, 0, -S * m, (x + w / 2) * u, (y + h) * u); g.lineCap = 'round'; g.lineJoin = 'round'; fn(w / h); g.restore(); };
  const line = (pts, w0, w1, col) => { g.strokeStyle = col; for (let i = 0; i < pts.length - 1; i++) { g.lineWidth = w0 + (w1 - w0) * (i / Math.max(1, pts.length - 2)); g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke(); } };
  const curve = (x, y, a, len, bend, n = 8) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { a += bend / n; x += Math.sin(a) * len / n; y += Math.cos(a) * len / n; p.push([x, y]); } p.a = a; return p; };
  const at = (p, t) => { const f = Math.min(p.length - 1.001, t * (p.length - 1)), i = Math.floor(f), k = f - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k, Math.atan2(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1])]; };
  /** one leaf: a = angle from +y, l length, w width, k brightness, kind */
  const leaf = (x, y, a, l, w, k, kind = 'lance', col = null) => {
    const C = col ? (f) => rgb(col[0], col[1], col[2], k * f) : (f) => grey(k * f);
    g.save(); g.translate(x, y); g.rotate(-a); const h = w / 2;
    const path = () => { g.beginPath(); g.moveTo(0, 0);
      if (kind === 'oak') { const n = 5; for (const s of [1, -1]) { g.moveTo(0, 0); for (let i = 1; i <= n; i++) { const t = i / (n + 0.6), ww = h * Math.sin(Math.PI * Math.pow(t, 0.8)) * 1.12, t0 = (i - 0.5) / (n + 0.6); g.quadraticCurveTo(s * ww * 1.1, l * (t0 - 0.02), s * ww, l * t); g.lineTo(s * ww * 0.66, l * (t + 0.03)); } g.quadraticCurveTo(s * h * 0.3, l * 0.97, 0, l); g.lineTo(0, 0); } }
      else if (kind === 'lobe') { for (const s of [1, -1]) { g.moveTo(0, 0); g.lineTo(s * h * 0.25, l * 0.25); g.lineTo(s * h, l * 0.42); g.lineTo(s * h * 0.42, l * 0.52); g.lineTo(s * h * 0.85, l * 0.75); g.lineTo(s * h * 0.35, l * 0.78); g.lineTo(0, l); g.lineTo(0, 0); } }
      else if (kind === 'oval') { g.bezierCurveTo(h * 1.25, l * 0.2, h * 1.15, l * 0.85, 0, l); g.bezierCurveTo(-h * 1.15, l * 0.85, -h * 1.25, l * 0.2, 0, 0); }
      else { g.bezierCurveTo(h * 1.2, l * 0.28, h * 0.75, l * 0.72, 0, l); g.bezierCurveTo(-h * 0.75, l * 0.72, -h * 1.2, l * 0.28, 0, 0); } };
    path(); g.fillStyle = C(1); g.fill(); g.save(); path(); g.clip(); g.fillStyle = C(0.8); g.fillRect(-w, 0, w, l * 1.02); g.restore();
    g.strokeStyle = C(1.2); g.lineWidth = Math.max(0.0016, w * 0.07); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, l * 0.9); g.stroke(); g.restore();
  };
  const BARK = [104, 86, 66];
  /** a leafy branch end: curved stem, side twigs, leaves in brightness layers. put(x,y,a,k) draws one leaf (or leaflet group) */
  const spray = ({ twigs = 9, side = [0.2, 0.36], step = 0.05, put, bark = BARK, tip = 0.93, w0 = 0.016, spread = [0.6, 1.15], forks = 2 }) => {
    // an uneven fan of forks, so that a card never reads as one big leaf
    const main = curve(R(-0.02, 0.02), 0.0, R(-0.1, 0.1), tip, R(-0.35, 0.35), 10), T = [[main, 1, 0]], stems = [[main, 1]];
    for (let i = 0; i < forks; i++) { const [x, y, a] = at(main, 0.08 + 0.2 * i), s = i % 2 ? 1 : -1, p = curve(x, y, a + s * R(0.55, 0.95), R(0.5, 0.68), -s * R(0.1, 0.7), 8); T.push([p, 1, 0.2]); stems.push([p, 0.62]); }
    for (const [m, k] of stems) for (let i = 0, n = Math.round(twigs * k); i < n; i++) { const t = 0.12 + 0.8 * (i + rng() * 0.6) / n, [x, y, a] = at(m, t), s = i % 2 ? 1 : -1; T.push([curve(x, y, a + s * R(spread[0], spread[1]), R(side[0], side[1]) * R(0.55, 1.1) * (1.12 - 0.55 * t) * (0.4 + 0.6 * k), -s * R(0.1, 0.6), 6), 0, t]); }
    const items = []; for (const [p, m] of T) { let L = 0; for (let i = 0; i < p.length - 1; i++) L += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); const n = Math.max(2, Math.round(L / step)); for (let i = 1; i <= n; i++) { const t = m ? 0.12 + 0.88 * i / n : i / n; for (const s of [-1, 1]) { if (rng() < 0.12) continue; const [x, y, a] = at(p, t); items.push([x, y, i === n ? a + s * 0.25 : a + s * R(0.45, 1.25), rng()]); } } }
    for (const [p, m] of T) line(p, m ? w0 : w0 * 0.55, m ? w0 * 0.4 : w0 * 0.22, rgb(bark[0], bark[1], bark[2], R(0.75, 1)));
    items.sort((p, q) => p[3] - q[3]); for (const [x, y, a, k] of items) if (Math.abs(x) < 0.45 && y < 0.97) put(x, y, a, 0.55 + 0.43 * k);
    return T;
  };
  const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const berry = (x, y, r, c) => { disc(x, y, r, rgb(c[0], c[1], c[2], 0.55)); disc(x - r * 0.12, y + r * 0.12, r * 0.86, rgb(c[0], c[1], c[2], 0.95)); disc(x - r * 0.32, y + r * 0.34, r * 0.3, rgb(c[0] + 50, c[1] + 50, c[2] + 45, 1.05)); };

  cell('almond', () => spray({ twigs: 9, step: 0.034, side: [0.24, 0.42], put: (x, y, a, k) => leaf(x, y, a + R(-0.3, 0.3), R(0.075, 0.115), R(0.02, 0.028), k) }));
  cell('blossom', () => spray({ twigs: 11, step: 0.04, side: [0.24, 0.44], bark: [92, 70, 58], put: (x, y, a, k) => {
    if (rng() < 0.2) return leaf(x, y, a, R(0.05, 0.08), 0.016, k, 'lance', [150, 176, 84]); const r = R(0.024, 0.036), q = R(0.42, 1), w = R(0, 1), a0 = R(0, TAU);
    g.save(); g.translate(x + Math.sin(a) * 0.02, y + Math.cos(a) * 0.02); g.rotate(a); g.scale(1, q); for (let i = 0; i < 5; i++) { const b = a0 + i / 5 * TAU; g.fillStyle = rgb(252, 226 + 18 * w, 232 + 14 * w, 0.72 + 0.3 * k + R(-0.05, 0.05)); g.beginPath(); g.ellipse(Math.cos(b) * r * 0.62, Math.sin(b) * r * 0.62, r * 0.56, r * 0.42, b, 0, TAU); g.fill(); } disc(0, 0, r * 0.28, rgb(196, 92, 112)); for (let i = 0; i < 5; i++) disc(Math.cos(i * 1.3) * r * 0.3, Math.sin(i * 1.3) * r * 0.3, r * 0.07, rgb(238, 214, 120)); g.restore(); } }));
  const pinnate = (x, y, a, k, l, lw, n, kind) => { const p = curve(x, y, a, l, R(-0.3, 0.3), 5); line(p, 0.004, 0.002, grey(k * 0.7)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const [px, py, pa] = at(p, 0.3 + 0.66 * i / n); leaf(px, py, pa + s * R(0.85, 1.15), lw * R(2.1, 2.6), lw, k * R(0.88, 1.06), kind); } const [px, py, pa] = at(p, 0.98); leaf(px, py, pa, lw * 2.5, lw, k, kind); };
  cell('pistachio', () => spray({ twigs: 8, step: 0.078, side: [0.22, 0.38], put: (x, y, a, k) => pinnate(x, y, a, k, R(0.1, 0.145), R(0.021, 0.027), 3, 'oval') }));
  cell('oak', () => spray({ twigs: 10, step: 0.045, side: [0.2, 0.36], w0: 0.018, put: (x, y, a, k) => leaf(x, y, a + R(-0.3, 0.3), R(0.075, 0.115), R(0.04, 0.054), k, 'oak') }));
  cell('hawthorn', () => spray({ twigs: 11, step: 0.038, side: [0.2, 0.38], put: (x, y, a, k) => leaf(x, y, a + R(-0.4, 0.4), R(0.05, 0.078), R(0.042, 0.058), k, 'lobe') }));
  cell('twigs', () => { const tree = (x, y, a, l, w, d) => { const p = curve(x, y, a, l, R(-0.5, 0.5), 6); line(p, w, w * 0.6, rgb(112, 98, 84, R(0.7, 1.1))); if (d > 0) for (let i = 0; i < (d > 2 ? 9 : d > 1 ? 5 : 3); i++) { const t = R(0.18, 1), [px, py, pa] = at(p, t); tree(px, py, pa + (i % 2 ? 1 : -1) * R(0.35, 1.0), l * R(0.32, 0.55), w * 0.62, d - 1); } }; tree(0, 0, 0, 0.62, 0.02, 3); tree(0, 0, -0.35, 0.5, 0.014, 2); tree(0, 0, 0.35, 0.5, 0.014, 2); });
  const fruitCell = (name, n, fn) => cell(name, () => { for (let i = 0; i < n; i++) { const x = R(-0.33, 0.33), y = R(0.24, 0.78); line([[x * 0.75, 0.98], [x * 0.9, y + 0.16], [x, y + 0.05]], 0.007, 0.004, rgb(110, 90, 62)); fn(x, y, i); } });
  fruitCell('pistFruit', 5, (x, y) => { const c = []; for (let i = 0; i < 24; i++) { const t = rng(); c.push([x + R(-1, 1) * (0.045 + 0.09 * (1 - Math.abs(t - 0.4))), y + 0.1 - t * 0.27]); } for (const [px, py] of c) { line([[x, py + 0.03], [px, py]], 0.005, 0.004, rgb(150, 80, 60)); } for (const [px, py] of c) berry(px, py, R(0.018, 0.025), rng() < 0.68 ? [196, 62, 50] : rng() < 0.6 ? [62, 116, 124] : [222, 132, 96]); });
  fruitCell('hawFruit', 7, (x, y) => { for (let i = 0; i < 4; i++) leaf(x, y + 0.05, R(0, TAU), 0.1, 0.075, R(0.5, 0.8), 'lobe'); for (let i = 0; i < 7; i++) { const a = R(0, TAU), r = Math.sqrt(rng()) * 0.1, px = x + Math.cos(a) * r, py = y - 0.02 + Math.sin(a) * r * 0.8; line([[x, y + 0.08], [px, py]], 0.005, 0.004, rgb(120, 110, 60)); berry(px, py, R(0.03, 0.04), rng() < 0.8 ? [206, 40, 26] : [226, 92, 34]); disc(px + 0.004, py - 0.028, 0.007, rgb(60, 30, 22)); } });
  fruitCell('almFruit', 6, (x, y) => { for (let i = 0; i < 2; i++) leaf(x, y + 0.08, Math.PI + R(-1.3, 1.3), R(0.13, 0.18), 0.03, R(0.4, 0.6)); for (let i = 0; i < 4; i++) { const px = x + R(-0.12, 0.12), py = y + R(-0.09, 0.09), a = R(-0.6, 0.6); g.save(); g.translate(px, py); g.rotate(a); for (const [f, k] of [[1, 0.5], [0.88, 0.98]]) { g.fillStyle = grey(k * R(0.94, 1.02)); g.beginPath(); g.ellipse(0, 0, 0.056 * f, 0.082 * f, 0, 0, TAU); g.fill(); } g.fillStyle = rgb(74, 42, 22); g.beginPath(); g.ellipse(0.006, -0.012, 0.021, 0.056, 0.08, 0, TAU); g.fill(); g.fillStyle = rgb(176, 116, 62); g.beginPath(); g.ellipse(0.007, -0.016, 0.012, 0.042, 0.08, 0, TAU); g.fill(); g.restore(); } });
  cell('thorn', () => { const T = spray({ twigs: 11, step: 0.036, side: [0.22, 0.44], bark: [128, 112, 92], w0: 0.017, spread: [0.45, 1.0], put: (x, y, a, k) => { if (rng() < 0.62) leaf(x, y, a, R(0.022, 0.042), 0.017, k, 'oval'); } }); for (const [p] of T) for (let i = 1; i < 9; i++) { const [x, y, a] = at(p, i / 9); const b = a + (i % 2 ? 1 : -1) * R(0.9, 1.4), l = R(0.035, 0.06); line([[x, y], [x + Math.sin(b) * l, y + Math.cos(b) * l]], 0.006, 0.003, rgb(170, 150, 118)); } });

  // ---- cereals. einkorn: narrow flat two-row ear, stiff awns; wild barley: slimmer, longer fan of awns ----
  const ear = (x, y, a, L, k, barley) => { const n = barley ? 11 : 10, sw = L * (barley ? 0.088 : 0.1), ax = Math.sin(a), ay = Math.cos(a); line([[x, y], [x + ax * L, y + ay * L]], L * 0.03, L * 0.02, grey(k * 0.6));
    for (let i = 0; i < n; i++) { const t = (i + 0.4) / n, px = x + ax * L * t, py = y + ay * L * t; for (const s of [-1, 1]) { const b = a + s * (barley ? 0.24 : 0.17) * (1.1 - t * 0.5), al = L * (barley ? 1.15 : 0.82) * R(0.85, 1.1) * (1 - 0.25 * t); line([[px + ay * s * sw * 0.6, py - ax * s * sw * 0.6], [px + Math.sin(b) * al, py + Math.cos(b) * al]], L * 0.014, L * 0.007, grey(k * R(0.8, 1.05))); } }
    for (let i = 0; i < n; i++) { const t = (i + 0.1) / n, px = x + ax * L * t, py = y + ay * L * t, taper = 0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, t + 0.18)); for (const s of [-1, 1]) leaf(px + ay * s * sw * 0.18, py - ax * s * sw * 0.18, a + s * 0.3, L * 0.155, sw * 1.3 * taper, k * R(0.74, 1.0), 'lance'); } };
  cell('earE', () => ear(0, 0.015, 0, 0.55, 1, false)); cell('earB', () => ear(0, 0.015, 0, 0.46, 1, true));
  const clump = (barley) => { const S = []; for (let i = 0; i < 38; i++) S.push([R(-0.36, 0.36), rng()]); S.sort((p, q) => p[1] - q[1]); for (const [x, d] of S) { const k = 0.42 + 0.55 * d, h = R(0.5, 0.76), p = curve(x, 0, x * 0.35 + R(-0.12, 0.12), h, barley ? R(0.1, 0.45) * (x < 0 ? -1 : 1) : R(-0.16, 0.16), 7); line(p, 0.0075, 0.005, grey(k * 0.82)); for (let i = 0; i < 2; i++) { const [lx, ly, la] = at(p, R(0.12, 0.6)), q = curve(lx, ly, la + R(0.25, 0.5) * (rng() < 0.5 ? -1 : 1), R(0.14, 0.26), R(-1.8, 1.8), 6); line(q, 0.012, 0.003, grey(k * 0.72)); } const e = p[p.length - 1]; ear(e[0], e[1], p.a + (barley ? Math.sign(p.a || 1) * R(0.5, 1.2) : 0), R(0.1, 0.125), k, barley); } };
  cell('einkorn', () => clump(false)); cell('barley', () => clump(true));

  // ---- grass tuft for the middle distance ----
  cell('grass', () => { const B = []; for (let i = 0; i < 135; i++) B.push([(R(-1, 1) + R(-1, 1) + R(-1, 1)) / 3 * 0.42, rng()]); B.sort((p, q) => p[1] - q[1]); // roots crowd toward the middle: no straight lower edge
    for (const [x, d] of B) { const k = 0.4 + 0.58 * d, head = rng() < 0.12, h = (head ? R(0.66, 0.93) : R(0.26, 0.74)) * (1 - 1.1 * x * x), p = curve(x, 0.10 * Math.min(1, x * x * 9), x * 1.9 + R(-0.3, 0.3), h, (head ? 0.5 : 1.5) * R(-0.6, 0.6) + x * 1.3, 7), w = head ? 0.0055 : R(0.009, 0.016); for (let i = 0; i < 7; i++) { g.strokeStyle = grey(k * (0.55 + 0.5 * i / 6)); g.lineWidth = w * (head ? 1 : 1 - 0.78 * (i / 6) ** 1.5) * (i ? 1 : 0.7); g.beginPath(); g.moveTo(...p[i]); g.lineTo(...p[i + 1]); g.stroke(); }
      if (head) for (let i = 0; i < 16; i++) { const [px, py, pa] = at(p, R(0.72, 1)), b = pa + R(-0.7, 0.7), l = R(0.012, 0.034); g.strokeStyle = grey(k * 1.12); g.lineWidth = 0.007; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(b) * l, py + Math.cos(b) * l); g.stroke(); } } });
  cell('reed', (A) => { const S = []; for (let i = 0; i < 13; i++) S.push([R(-0.34, 0.34) * A, rng()]); S.sort((p, q) => p[1] - q[1]); for (const [x, d] of S) { const k = 0.45 + 0.5 * d, h = R(0.62, 0.86), p = curve(x, 0, R(-0.05, 0.05), h, R(-0.12, 0.12), 8); line(p, 0.0085, 0.005, grey(k * 0.85)); for (let i = 0; i < 6; i++) { const [lx, ly, la] = at(p, 0.18 + 0.75 * (i + rng()) / 6), s = i % 2 ? 1 : -1, q = curve(lx, ly, la + s * R(0.3, 0.55), R(0.1, 0.17), s * R(0.4, 1.3), 5); line(q, 0.012, 0.002, grey(k * R(0.8, 1.05))); } const e = p[p.length - 1], sd = rng() < 0.5 ? -1 : 1; if (rng() < 0.8) for (let i = 0; i < 26; i++) { const t = rng(), b = p.a + sd * R(0.1, 0.9), l = 0.05 * (1.2 - t); line([[e[0], e[1] - 0.02 + t * 0.09], [e[0] + Math.sin(b) * l, e[1] - 0.02 + t * 0.09 + Math.cos(b) * l]], 0.006, 0.003, rgb(168, 138, 112, k * 1.1)); } } });
  cell('plume', () => { const p = curve(-0.08, 0.02, 0.05, 0.85, 0.5, 10); line(p, 0.016, 0.006, rgb(150, 122, 96)); for (let i = 0; i < 320; i++) { const t = Math.pow(rng(), 0.8), [x, y, a] = at(p, 0.12 + 0.86 * t), b = a + R(-0.25, 1.0), l = R(0.06, 0.24) * (1.05 - t * 0.75); g.strokeStyle = rgb(176, 146, 122, R(0.55, 1.15)); g.lineWidth = R(0.006, 0.014); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(a) * l * 0.5, y + Math.cos(a) * l * 0.6, x + Math.sin(b) * l, y + Math.cos(b) * l * 0.8); g.stroke(); } });

  // ---- small plants ----
  cell('lentil', () => { for (let k = 0; k < 7; k++) { const p = curve(R(-0.08, 0.08), 0, (k - 3) * 0.24, R(0.7, 0.9), (k - 3) * 0.16, 9); line(p, 0.014, 0.006, grey(0.62)); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const [x, y, a] = at(p, 0.14 + 0.84 * i / 9), q = curve(x, y, a + s * 0.8, 0.13, -s * 0.4, 4); line(q, 0.006, 0.003, grey(0.6)); for (let j = 1; j < 5; j++) for (const s2 of [-1, 1]) { const [px, py, pa] = at(q, j / 5); leaf(px, py, pa + s2 * 0.9, 0.05, 0.02, R(0.6, 1), 'oval'); } } }
    for (let i = 0; i < 16; i++) { const x = R(-0.36, 0.36), y = R(0.25, 0.85); g.save(); g.translate(x, y); g.rotate(R(-0.8, 0.8)); g.fillStyle = rgb(178, 140, 74); g.beginPath(); g.ellipse(0, 0, 0.026, 0.046, 0, 0, TAU); g.fill(); g.fillStyle = rgb(222, 188, 112); g.beginPath(); g.ellipse(-0.005, 0.004, 0.018, 0.036, 0, 0, TAU); g.fill(); g.restore(); } });
  cell('herbLeaf', () => { g.strokeStyle = grey(0.7); g.lineWidth = 0.04; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 0.3); g.stroke(); g.fillStyle = grey(0.82); g.beginPath(); g.moveTo(0, 0.2); const n = 26; for (let i = 0; i <= n; i++) { const t = i / n * TAU - Math.PI / 2 - 0.001, r = 0.37 * (1 + 0.1 * Math.cos(t * 7 + 1.57) + (i % 2 ? 0.05 : -0.03)) * (i === 0 || i === n ? 0.7 : 1); g.lineTo(Math.cos(t) * r, 0.57 + Math.sin(t) * r); } g.closePath(); g.fill(); for (let i = -3; i <= 3; i++) { const a = i * 0.42; line([[0, 0.24], [Math.sin(a) * 0.35, 0.36 + Math.cos(a) * 0.5]], 0.022, 0.008, grey(1)); line([[0.01, 0.23], [Math.sin(a + 0.17) * 0.3, 0.36 + Math.cos(a + 0.17) * 0.4]], 0.03, 0.02, grey(0.66)); } });
  cell('umbel', () => { line([[0, 0], [0.01, 0.55]], 0.03, 0.024, grey(0.7)); for (let i = 0; i < 13; i++) { const a = (i - 6) * 0.17 + R(-0.05, 0.05), l = 0.36 + R(-0.04, 0.02), x = 0.01 + Math.sin(a) * l * 1.1, y = 0.52 + Math.cos(a) * l * 0.92; line([[0.01, 0.52], [x, y]], 0.013, 0.01, grey(0.72)); for (let j = 0; j < 13; j++) disc(x + R(-0.055, 0.055), y + R(-0.03, 0.04), R(0.013, 0.022), rng() < 0.8 ? rgb(250, 240, 196, R(0.8, 1.02)) : rgb(226, 204, 120)); } });
  cell('nettle', () => { const p = curve(-0.02, 0, 0.03, 0.97, R(-0.12, 0.12), 12); line(p, 0.022, 0.009, grey(0.74)); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const t = 0.05 + i * 0.058 + R(-0.012, 0.012), [x, y, a] = at(p, t), l = (0.25 - 0.17 * (i / 15)) * R(0.75, 1.15); if (rng() < 0.12) continue; if (i < 11) leaf(x, y, a + s * R(0.75, 1.5), l, l * 0.3, R(0.6, 1), 'lance'); if (i > 6) for (let j = 0; j < 10; j++) { const d = R(0.01, 0.12) * (1.25 - t); disc(x + s * d, y + d * 0.7 + R(-0.02, 0.02), R(0.006, 0.011), rgb(196, 176, 120, R(0.65, 1.05))); } } });
  g.setTransform(1, 0, 0, 1, 0, 0); { const [x, y] = CELLS.solid; g.fillStyle = '#fff'; g.fillRect(x * u, y * u, u, u); }
  return g.getImageData(0, 0, size, size);
}

/** straight-alpha RGBA image -> texture with colour bleed and coverage-preserving mips */
export function atlasTexture(img, cutoff, aniso) {
  let w = img.width; const levels = [new Uint8Array(img.data.buffer.slice(0))], widths = [w];
  while (w > 4) { // alpha-weighted box filter
    const s = levels[levels.length - 1], W = w, h = w >> 1, d = new Uint8Array(h * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < h; i++) { const a = (j * 2 * W + i * 2) * 4, b = a + 4, c = a + W * 4, e = c + 4, A = s[a + 3], B = s[b + 3], C = s[c + 3], D = s[e + 3], t = A + B + C + D, k = (j * h + i) * 4; if (!t) continue; for (let q = 0; q < 3; q++) d[k + q] = (s[a + q] * A + s[b + q] * B + s[c + q] * C + s[e + q] * D) / t; d[k + 3] = Math.max(1, t >> 2); }
    levels.push(d); widths.push(w = h);
  }
  for (let l = levels.length - 2; l >= 0; l--) { const d = levels[l], p = levels[l + 1], W = widths[l], h = widths[l + 1]; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4; if (d[k + 3] > 3) continue; const q = ((j >> 1) * h + (i >> 1)) * 4; d[k] = p[q]; d[k + 1] = p[q + 1]; d[k + 2] = p[q + 2]; } }
  const cut = Math.round(cutoff * 255);
  for (const r of Object.values(CELLS)) { let base = 0; // match every level's share of opaque texels to level 0
    for (let l = 0; l < levels.length; l++) { const W = widths[l], c = W / 8; if (c < 2) break; const x0 = r[0] * c, y0 = r[1] * c, x1 = x0 + r[2] * c, y1 = y0 + r[3] * c, H = new Uint32Array(256), d = levels[l]; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) H[d[(j * W + i) * 4 + 3]]++; const n = (x1 - x0) * (y1 - y0);
      let s = 0; if (l === 0) { for (let v = cut; v < 256; v++) s += H[v]; base = s / n; continue; }
      let v = 255; for (; v > 1; v--) { s += H[v]; if (s / n >= base) break; } const k = Math.min(4, cut / v); if (k <= 1.02) continue; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const q = (j * W + i) * 4 + 3; d[q] = Math.min(255, d[q] * k); } } }
  const t = new THREE.DataTexture(levels[0], widths[0], widths[0], THREE.RGBAFormat); t.mipmaps = levels.map((data, i) => ({ data, width: widths[i], height: widths[i] }));
  for (let s = widths[widths.length - 1] >> 1; s >= 1; s >>= 1) t.mipmaps.push({ data: levels[levels.length - 1].slice(0, s * s * 4), width: s, height: s }); // complete the chain
  t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.flipY = false; t.needsUpdate = true; return t;
}
