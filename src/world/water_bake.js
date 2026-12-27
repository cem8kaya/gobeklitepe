// CPU-baked, tileable detail textures for the water shader (no image files, no per-pixel octave loops at run time).
//
// tWave   R,G = unit-rms surface slope, B = slope squared (its mip chain gives the variance that filtering removes),
//         A = height 0..1
// tDetail R,G = two caustic frames, B = foam pattern, A = distance to the nearest crack line (ice)
import * as THREE from 'three';
import { mulberry32, clamp } from '../core/rng.js';

export const SLOPE_MAX = 3.5; // slopes are stored in units of the texture's rms slope, clipped here

/**
 * Wave height field.
 * Adapted from "Very fast procedural ocean" by afl_ext (2017-2023), https://www.shadertoy.com/view/MdXyzX - MIT.
 * Kept: the exp(sin(x) - 1) wave, the "position drag" that sharpens crests, and the octave factors.
 * Changed: wave vectors are snapped to integers so that the sum tiles, longer falloff, evaluated once into a texture.
 */
const TAU = Math.PI * 2;
function waveSet() {
  const K = []; let f = 3.1, w = 1, it = 0;
  for (let i = 0; i < 30; i++) {
    const kx = Math.round(Math.sin(it) * f), ky = Math.round(Math.cos(it) * f);
    if (kx || ky) { const l = Math.hypot(kx, ky); K.push({ kx, ky, dx: kx / l, dy: ky / l, l, w, ph: (it * 0.37) % TAU }); }
    w *= 0.88; f *= 1.105; it += 1232.399963;
  }
  return K;
}
function bakeWaves(n) {
  const K = waveSet();
  const h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let x = i / n, y = j / n, s = 0, sw = 0;
    for (const k of K) {
      const a = (x * k.kx + y * k.ky) * TAU + k.ph, v = Math.exp(Math.sin(a) - 1), d = -v * Math.cos(a);
      x += k.dx * d * k.w * 0.0085; y += k.dy * d * k.w * 0.0085; // DRAG_MULT, in tile units
      s += v * k.w / Math.sqrt(k.l); sw += k.w / Math.sqrt(k.l);
    }
    h[j * n + i] = s / sw;
  }
  const sx = new Float32Array(n * n), sy = new Float32Array(n * n); let q = 0, lo = 1e9, hi = -1e9;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i; lo = Math.min(lo, h[k]); hi = Math.max(hi, h[k]);
    sx[k] = h[j * n + ((i + 1) % n)] - h[j * n + ((i + n - 1) % n)]; sy[k] = h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i];
    q += sx[k] * sx[k] + sy[k] * sy[k];
  }
  const inv = 1 / Math.sqrt(q / (n * n)), out = new Uint8Array(n * n * 4), M = SLOPE_MAX;
  for (let k = 0; k < n * n; k++) {
    const a = clamp(sx[k] * inv, -M, M), b = clamp(sy[k] * inv, -M, M);
    out[k * 4] = Math.round((a / M * 0.5 + 0.5) * 255); out[k * 4 + 1] = Math.round((b / M * 0.5 + 0.5) * 255);
    out[k * 4 + 2] = Math.round(Math.min(1, (a * a + b * b) / (M * M)) * 255); out[k * 4 + 3] = Math.round((h[k] - lo) / (hi - lo) * 255);
  }
  return out;
}

/** tileable cellular noise: writes F1 and F2-F1 (both in cell units) */
function cells(n, c, seed) {
  const r = mulberry32(seed), px = new Float32Array(c * c), py = new Float32Array(c * c); for (let i = 0; i < c * c; i++) { px[i] = 0.1 + 0.8 * r(); py[i] = 0.1 + 0.8 * r(); }
  const f1 = new Float32Array(n * n), e = new Float32Array(n * n);
  return { at(u, v) { // u,v in tile units, may be outside 0..1
    const x = (u - Math.floor(u)) * c, y = (v - Math.floor(v)) * c, ix = Math.floor(x), iy = Math.floor(y); let a = 9, b = 9;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const cx = ((ix + i) % c + c) % c, cy = ((iy + j) % c + c) % c, dx = ix + i + px[cy * c + cx] - x, dy = iy + j + py[cy * c + cx] - y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    a = Math.sqrt(a); b = Math.sqrt(b); this.f1 = a; this.edge = b - a; }, f1: 0, edge: 0, _f1: f1, _e: e };
}

/**
 * Caustic web, own work: light refracted through the waves and gathered on a flat bed.
 * The longer waves of waveSet() make a smooth, tileable surface. A fine grid of vertical rays goes through it; at each point
 * the ray leans by about (1 - 1/1.33) of the surface slope, so on the bed it lands `focus` * slope away. Where neighbouring
 * rays meet, light piles up into the bright web. The gathered light is blurred a little (the sun is a disc, not a point) and
 * tone-mapped to 0..1. Two moments are baked, the shader slides one over the other and takes the minimum.
 */
function caustic(n, time, focus) {
  const K = waveSet().filter((k) => k.l < 15), sx = new Float32Array(n * n), sy = new Float32Array(n * n), sn = new Float32Array(n), cs = new Float32Array(n); let q = 0;
  for (let i = 0; i < n; i++) { sn[i] = Math.sin(i / n * TAU); cs[i] = Math.cos(i / n * TAU); }
  for (const k of K) {
    const amp = k.w / Math.pow(k.l, 0.9), ph = k.ph + time * Math.sqrt(k.l), sp = Math.sin(ph), cp = Math.cos(ph); // deep-water waves: speed of the phase goes with sqrt(k)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (((k.kx * i + k.ky * j) % n) + n) % n, d = (cs[a] * cp - sn[a] * sp) * amp, m = j * n + i; sx[m] += d * k.kx; sy[m] += d * k.ky; }
  }
  for (let m = 0; m < n * n; m++) q += sx[m] * sx[m] + sy[m] * sy[m];
  const g = focus * n / Math.sqrt(q / (n * n)), S = 3, light = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const i1 = (i + 1) % n, j1 = (j + 1) % n, a = j * n + i, b = j * n + i1, c = j1 * n + i, d = j1 * n + i1;
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
      const fu = u / S, fv = v / S, wa = (1 - fu) * (1 - fv), wb = fu * (1 - fv), wc = (1 - fu) * fv, wd = fu * fv;
      const x = i + fu + g * (sx[a] * wa + sx[b] * wb + sx[c] * wc + sx[d] * wd) + 4 * n, y = j + fv + g * (sy[a] * wa + sy[b] * wb + sy[c] * wc + sy[d] * wd) + 4 * n;
      const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0, X = x0 % n, Y = (y0 % n) * n, X1 = (x0 + 1) % n, Y1 = ((y0 + 1) % n) * n;
      light[Y + X] += (1 - tx) * (1 - ty); light[Y + X1] += tx * (1 - ty); light[Y1 + X] += (1 - tx) * ty; light[Y1 + X1] += tx * ty;
    }
  }
  const out = new Float32Array(n * n), at = (x, y) => light[((y + n) % n) * n + ((x + n) % n)];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const e = (at(i, j) * 4 + (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) * 2 + at(i - 1, j - 1) + at(i + 1, j - 1) + at(i - 1, j + 1) + at(i + 1, j + 1)) / (16 * S * S); // 1 = as bright as without waves
    out[j * n + i] = 1 - Math.exp(-CAUSTIC_GAIN * Math.pow(e, CAUSTIC_POW));
  }
  return out;
}
const CAUSTIC_GAIN = 0.30, CAUSTIC_POW = 1.2;

function bakeDetail(n) {
  const out = new Uint8Array(n * n * 4), A = cells(n, 7, 11), B = cells(n, 15, 23), C = cells(n, 31, 37), I = cells(n, 6, 71), W = cells(n, 4, 5);
  const C1 = caustic(n, 2.0, 0.019), C2 = caustic(n, 9.3, 0.022);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / n, v = j / n, k = (j * n + i) * 4;
    out[k] = C1[j * n + i] * 255; out[k + 1] = C2[j * n + i] * 255;
    // foam: nested bubble rafts, borders of three cell sizes, warped, broken up at a large scale
    const wx = 0.022 * Math.sin(TAU * (2 * v + u)) + 0.012 * Math.sin(TAU * (5 * v - 2 * u)), wy = 0.022 * Math.sin(TAU * (2 * u - v)) + 0.012 * Math.cos(TAU * (4 * u + 3 * v));
    A.at(u + wx, v + wy); B.at(u - wy, v + wx); C.at(u + wy, v + wy); W.at(u + wy * 2, v - wx * 2);
    const net = 0.50 * clamp(1.15 - A.edge * 2.0) + 0.32 * clamp(1.1 - B.edge * 1.9) + 0.18 * clamp(1.1 - C.edge * 1.7);
    out[k + 2] = clamp(net * 1.05 + 0.30 * (W.f1 - 0.45)) * 255;
    I.at(u + 0.5 * wx, v + 0.5 * wy); out[k + 3] = clamp(I.edge * 1.6) * 255;
  }
  return out;
}

const tex = (data, n, aniso) => { const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
let cache = null;
export function waterTextures(renderer) {
  if (!cache) { const a = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 1); cache = { wave: tex(bakeWaves(256), 256, a), detail: tex(bakeDetail(256), 256, a) }; }
  return cache;
}
