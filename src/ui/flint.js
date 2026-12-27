// Flint that can really be worked: a height field with a chalky rind. Flakes are cut out of it (concave scars with ripples,
// ridges appear where two scars meet), the outline is bitten back, and the light stays put while the stone turns. Own work.
import { hash, NOISE_N as N, ss, stone, tiles } from './stone.js';
const FLINT = [70, 63, 58], RIND = [216, 203, 174], cl = (x, a, b) => (x < a ? a : x > b ? b : x);
/** o: {w, h, sdf, seed, bevel, lift, rind 0..1, rough} */
export function flintStone(o) {
  const { w, h, seed = 3 } = o, c = stone({ chip: 2.6, rough: .4, cell: 0, ...o, base: FLINT }), hf = c._hf, al = c._al, T = tiles(), n = w * h, cx = new Float32Array(n), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data, ox = seed * 53 % N, oy = seed * 29 % N;
  const idx = (x, y) => ((y + oy) % N) * N + (x + ox) % N, soft = (x, y) => T.soft[(((y >> 1) + oy) % N) * N + ((x >> 1) + ox) % N];
  if (o.rind) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; cx[i] = cl(o.rind * 1.25 - .1 + soft(x, y) * .5, 0, 1); hf[i] += (T.mid[idx(x, y)] * .8 + T.fine[idx(x, y)] * .5 - T.pits[idx(x, y)] * 1.4) * cx[i]; }
  const F = { c, w, h, hf, al, cx, rot: 0,
    light(x0 = 0, y0 = 0, x1 = w, y1 = h) {
      const a = -F.rot, L0 = -.5, L1 = -.6, lx = L0 * Math.cos(a) - L1 * Math.sin(a), ly = L0 * Math.sin(a) + L1 * Math.cos(a), lz = .62, hx = lx * .55, hy = ly * .55, hz = .86; x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1)); if (x1 <= x0 || y1 <= y0) return;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = y * w + x, k = i * 4; if (al[i] <= 0) { D[k + 3] = 0; continue; } const l = x > 0 ? hf[i - 1] : hf[i], r = x < w - 1 ? hf[i + 1] : hf[i], u = y > 0 ? hf[i - w] : hf[i], d = y < h - 1 ? hf[i + w] : hf[i], nx = (l - r) * .5, ny = (u - d) * .5, q = 1 / Math.sqrt(nx * nx + ny * ny + 1);
        const dif = Math.max(0, (nx * lx + ny * ly + lz) * q), s0 = Math.max(0, (nx * hx + ny * hy + hz) * q), m = cx[i], j = idx(x, y), s2 = s0 * s0, s8 = s2 * s2 * s2 * s2, sp = s8 * s8 * s8 * (1 - m) * .3, thin = ss(11, 0, hf[i]) * (1 - m), v = 1 + soft(x, y) * .34 * (1 - m) + T.fine[j] * (.05 + m * .16), L = (.34 + dif * 1.12) * v;
        for (let c0 = 0; c0 < 3; c0++) { const b = FLINT[c0] + ([158, 122, 84][c0] - FLINT[c0]) * thin * .62; D[k + c0] = (b + (RIND[c0] - b) * m) * L + sp * [255, 246, 228][c0]; } D[k + 3] = al[i] * 255;
      }
      g.putImageData(im, 0, 0, x0, y0, x1 - x0, y1 - y0);
    },
    /** height just inside the outline, used to start a scar */
    at: (x, y) => { x = cl(Math.round(x), 0, w - 1); y = cl(Math.round(y), 0, h - 1); return hf[y * w + x]; }, solid: (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < w && y < h && al[y * w + x] > .5; },
    /** prepare a flake scar from (x,y) in direction a; cut(p) opens it up to the share p. A hinge ends in a step. */
    flake({ x, y, a, len, wid, depth = 6, hinge = false, ripple = .5 }) {
      const h0 = hf.slice(), ca = Math.cos(a), sa = Math.sin(a), m = Math.ceil(len) + 2, hl = new Float32Array(m), hr = new Float32Array(m), W = (u) => wid * (hinge ? Math.min(1, .42 + u * 2.4) : Math.min(1, .4 + u * 2.3) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 3.2))));
      const get = (px, py) => { px = cl(Math.round(px), 0, w - 1); py = cl(Math.round(py), 0, h - 1); return h0[py * w + px]; }; for (let i = 0; i < m; i++) { const u = i / len, q = W(Math.min(1, u)); hl[i] = get(x + ca * i + sa * q, y + sa * i - ca * q); hr[i] = get(x + ca * i - sa * q, y + sa * i + ca * q); }
      const R = Math.max(wid, 4) + 3, xs = [x + sa * R, x - sa * R, x + ca * len + sa * R, x + ca * len - sa * R], ys = [y - ca * R, y + ca * R, y + sa * len - ca * R, y + sa * len + ca * R], B = [cl(Math.min(...xs) - 6 | 0, 0, w), cl(Math.min(...ys) - 6 | 0, 0, h), cl(Math.max(...xs) + 6 | 0, 0, w), cl(Math.max(...ys) + 6 | 0, 0, h)];
      return { box: B, x, y, a, len, wid, W, cut(p) {
        for (let py = B[1]; py < B[3]; py++) for (let px = B[0]; px < B[2]; px++) { const i = py * w + px; if (al[i] <= 0) continue; const dx = px - x, dy = py - y, s = dx * ca + dy * sa, u = s / len; if (u < -.05 || u > Math.min(1, p)) continue; const q = W(Math.max(0, u)), v = (dx * -sa + dy * ca) / (q || 1); if (v < -1 || v > 1) continue;
          const j = cl(s | 0, 0, m - 1), r = Math.hypot(dx, dy), chord = hl[j] + (hr[j] - hl[j]) * (v + 1) / 2, bowl = depth * (1 - v * v) * (1 + .7 * Math.exp(-Math.max(0, u) * 9)) * (hinge ? 1 : 1 - Math.pow(Math.max(0, u), 4)), z = Math.max(1.2, chord - bowl) + Math.sin(r * .3 + v * v * 1.1) * ripple * (1 - .5 * u) * Math.min(1, r / 14);
          if (z < h0[i]) { hf[i] = z; cx[i] = 0; } else if (Math.abs(v) < .8) { hf[i] = h0[i] - depth * .12; cx[i] = 0; } }
        F.light(B[0], B[1], B[2], B[3]); } };
    },
    /** take a piece out of the outline itself */
    bite(x, y, r, a = 0, k = .6) { const ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(r + 4); for (let py = Math.max(0, y - R | 0); py < Math.min(h, y + R); py++) for (let px = Math.max(0, x - R | 0); px < Math.min(w, x + R); px++) { const dx = px - x, dy = py - y, d = Math.hypot(dx * ca + dy * sa, (dx * -sa + dy * ca) * k), i = py * w + px, q = ss(r - 1, r + .7, d); al[i] = Math.min(al[i], q); if (d < r + 5) hf[i] = Math.min(hf[i], 1.5 + Math.max(0, d - r) * 2.2); } F.light(x - R - 6, y - R - 6, x + R + 6, y + R + 6); },
    /** a missed blow: only the rim is crushed, a pale bruise */
    bruise(x, y, r = 12) { for (let k = 0; k < 26; k++) { const a = hash(k, x | 0, 3) * 6.3, d = Math.sqrt(hash(k, y | 0, 4)) * r, px = Math.round(x + Math.cos(a) * d), py = Math.round(y + Math.sin(a) * d); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = px + i, Y = py + j; if (X < 0 || Y < 0 || X >= w || Y >= h || i * i + j * j > 4) continue; const q = Y * w + X; cx[q] = Math.max(cx[q], .55); hf[q] -= .8; } } F.light(x - r - 5, y - r - 5, x + r + 5, y + r + 5); },
  };
  F.light(); return F;
}
/** signed distance to a closed outline (px, inside +) */
export function polySdf(P) { const n = P.length; return (x, y) => { let d = 1e9, inn = false; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = P[j][0], ay = P[j][1], bx = P[i][0], by = P[i][1], ex = bx - ax, ey = by - ay, k = cl(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1), q = (x - ax - ex * k) ** 2 + (y - ay - ey * k) ** 2; if (q < d) d = q; if ((ay > y) !== (by > y) && x < ex * (y - ay) / (by - ay) + ax) inn = !inn; } return (inn ? 1 : -1) * Math.sqrt(d); }; }
/** smooth closed or open curve through points */
export function curve(P, n = 8, closed = true) { const m = P.length, o = [], g = (i) => (closed ? P[(i + m) % m] : P[cl(i, 0, m - 1)]); for (let i = 0; i < (closed ? m : m - 1); i++) for (let k = 0; k < n; k++) { const q = k / n, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * q + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * q * q + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * q * q * q); o.push([f(0), f(1)]); } if (!closed) o.push(P[m - 1]); return o; }
