// Small offline DSP toolbox: every sound is computed into Float32Arrays from noise, damped modes and glottal pulses.
// Pure math, no WebAudio and no DOM, so it can be rendered and measured in node as well.
export const TAU = Math.PI * 2;
export const rr = (r, a, b) => a + (b - a) * r();
export const ri = (r, a, b) => Math.floor(rr(r, a, b + 1));
export const pickOf = (r, arr) => arr[Math.floor(r() * arr.length)];
export const buf = (sr, sec) => new Float32Array(Math.ceil(sr * sec));

// shared white noise table: reading it from a random offset is several times cheaper than drawing a number per sample
const NW = 1 << 17, NM = NW - 1, WN = new Float32Array(NW); { let a = 0x9e3779b9; for (let i = 0; i < NW; i++) { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; WN[i] = (a >>> 0) / 2147483648 - 1; } }
const wo = (r) => Math.floor(r() * NW), ws = (r) => 1 + 2 * Math.floor(r() * 3); // offset, stride

/** state variable filter (trapezoidal integration): stays stable while it is being swept */
export class SVF {
  constructor(sr, f = 1000, q = 0.7) { this.sr = sr; this.a = 0; this.b = 0; this.lp = 0; this.bp = 0; this.hp = 0; this.set(f, q); }
  set(f, q) { const g = Math.tan(Math.PI * Math.min(f, this.sr * 0.47) / this.sr); this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2; return this; }
  tick(x) {
    const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3;
    this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; this.lp = v2; this.bp = v1 * this.k; this.hp = x - this.k * v1 - v2; return v2;
  }
}
export function filt(x, sr, type, f, q = 0.7) {
  const g = Math.tan(Math.PI * Math.min(f, sr * 0.47) / sr), k = 1 / q, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, H = type === 'hp' ? 1 : 0, B = type === 'bp' ? k : type === 'hp' ? -k : 0, P = type === 'lp' ? 1 : type === 'hp' ? -1 : 0; let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) { const v0 = x[i], v3 = v0 - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; x[i] = H * v0 + B * v1 + P * v2; } return x;
}
/** white | pink | brown noise, roughly unit variance scaled to 0.3 rms */
export function noise(n, r, color = 'white') {
  const x = new Float32Array(n);
  if (color === 'white') for (let i = 0; i < n; i++) x[i] = (r() * 2 - 1) * 0.52;
  else if (color === 'brown') { let y = 0; for (let i = 0; i < n; i++) { y = y * 0.9965 + (r() * 2 - 1) * 0.052; x[i] = y * 0.86; } }
  else { let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; a = 0.99765 * a + w * 0.0990460; b = 0.96300 * b + w * 0.2965164; c = 0.57000 * c + w * 1.0526913; x[i] = (a + b + c + w * 0.1848) * 0.17; } } // -3 dB/oct (Paul Kellet's three-pole fit)
  return x;
}
export function mix(dst, src, at = 0, g = 1) { const n = Math.min(src.length, dst.length - at); for (let i = Math.max(0, -at); i < n; i++) dst[at + i] += src[i] * g; }
export function peakOf(x) { let p = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > p) p = a; } return p; }
export function rmsOf(x) { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / x.length); }
/** removes DC / subsonics, trims the silent tail, fades both ends, scales the peak */
export function finish(x, sr, { peak = 0.9, hp = 35, fadeIn = 0.001, fadeOut = 0.02 } = {}) {
  filt(x, sr, 'hp', hp, 0.7);
  const p = peakOf(x) || 1, th = p * 0.0012; let e = x.length; while (e > 64 && Math.abs(x[e - 1]) < th) e--;
  e = Math.min(x.length, e + Math.floor(sr * 0.012)); const y = e < x.length ? x.slice(0, e) : x, g = peak / p, fi = Math.max(1, sr * fadeIn), fo = Math.max(1, sr * fadeOut);
  for (let i = 0; i < y.length; i++) y[i] *= g * Math.min(1, i / fi, (y.length - 1 - i) / fo);
  return y;
}
/** seamless loop: equal-power crossfade of the surplus tail into the head */
export function loopify(x, N) { const F = x.length - N, y = x.slice(0, N); for (let i = 0; i < F; i++) { const u = (i + 0.5) / F * Math.PI / 2; y[i] = x[i] * Math.sin(u) + x[N + i] * Math.cos(u); } return y; }
export function toRms(x, target) { let m = 0; for (let i = 0; i < x.length; i++) m += x[i]; m /= x.length; for (let i = 0; i < x.length; i++) x[i] -= m; const g = target / (rmsOf(x) || 1); for (let i = 0; i < x.length; i++) { const v = x[i] * g; x[i] = v > 0.7 || v < -0.7 ? Math.sign(v) * (0.7 + 0.28 * Math.tanh((Math.abs(v) - 0.7) / 0.28)) : v; } return x; }

/** one damped mode (two-pole recurrence). d = decay time constant in s. Index wraps when `wrap` is set. */
export function ping(dst, sr, t, f, d, a, ph = 0, wrap = false) {
  if (f > sr * 0.46) return; const n = Math.floor(d * 6.5 * sr), R = Math.exp(-1 / (d * sr)), w = TAU * f / sr, c = 2 * R * Math.cos(w), r2 = R * R, L = dst.length;
  let y1 = a * Math.sin(ph - w) / R, y2 = a * Math.sin(ph - 2 * w) / r2, k = Math.floor(t * sr);
  for (let i = 0; i < n; i++, k++) { const y = c * y1 - r2 * y2; y2 = y1; y1 = y; if (wrap) dst[((k % L) + L) % L] += y; else if (k >= L) return; else if (k >= 0) dst[k] += y; }
}
/** struck body: list of [freq, decay, amp] with small random detune */
export function modal(dst, sr, t, list, a, r, spread = 0.06) { for (const [f, d, g] of list) ping(dst, sr, t, f * rr(r, 1 - spread, 1 + spread), d * rr(r, 0.75, 1.25), a * g * rr(r, 0.6, 1.2), r() * TAU); }
/** resonant bubble: f = 3/radius, damping grows as it shrinks, pitch rises slightly (after van den Doel's liquid model) */
export function bubble(dst, sr, t, f, a, rise = 0.1, wrap = false) {
  const rad = 3 / f, d = 0.13 / rad + 0.0072 * Math.pow(rad, -1.5), n = Math.floor(5.5 / d * sr), k0 = Math.floor(t * sr), L = dst.length, c = rise * d / sr, w = TAU * f / sr, dk = Math.exp(-d / sr), att = Math.max(4, sr * 0.0006); let e = a;
  for (let i = 0; i < n; i++) { const v = (i < att ? i / att : 1) * e * Math.sin(w * (1 + c * i) * i), k = k0 + i; e *= dk; if (wrap) dst[((k % L) + L) % L] += v; else if (k < L) dst[k] += v; else return; }
}
/** filtered noise burst: attack at, exponential decay d (s), centre f, optional glide to f2 */
export function burst(dst, sr, r, t, { f, f2 = f, q = 1, at = 0.001, d = 0.02, a = 1, type = 'bp', hold = 0 }) {
  const n = Math.floor((at + hold + d * 6) * sr), k0 = Math.floor(t * sr), lp = type === 'lp' ? a : 0, bp = type === 'bp' ? a : 0, L = dst.length, na = at * sr, nh = na + hold * sr, k = 1 / q, dk = Math.exp(-1 / (d * sr)); let o = wo(r), sd = ws(r), g, a1 = 0, a2 = 0, a3 = 0, s1 = 0, s2 = 0, e = 1;
  for (let i = 0; i < n; i++) { if (!i || (f2 !== f && !(i & 31))) { g = Math.tan(Math.PI * Math.min(sr * 0.47, f * Math.pow(f2 / f, Math.min(1, i / sr / (at + hold + d * 2.5)))) / sr); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const v3 = WN[(o += sd) & NM] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; if (i >= nh) e *= dk; const j = k0 + i; if (j >= L) return; if (j >= 0) dst[j] += (bp * v1 * k + lp * v2) * (i < na ? Math.sin(i / na * 1.5708) : e); }
}
/** cloud of tiny collisions; amplitudes follow a power law, times follow shape(u) by rejection */
export function grit(dst, sr, r, t, dur, n, { lo, hi, d0 = 0.0006, d1 = 0.003, a = 0.3, pow = 3, shape = null }) {
  for (let i = 0; i < n; i++) { let u = r(); if (shape) for (let k = 0; k < 8 && r() > shape(u); k++) u = r(); const f = lo * Math.pow(hi / lo, r()); ping(dst, sr, t + u * dur, f, rr(r, d0, d1), a * Math.pow(r(), pow), r() * TAU); }
}
/** breathy friction: noise band under a hump envelope, broken up by irregular micro-gusts of `ms` length */
export function swish(dst, sr, r, t, dur, a, { f = 2500, f2 = f, q = 0.7, ms = 4, depth = 0.8, peak = 0.4, sharp = 1.4 }) {
  const n = Math.floor(dur * sr), k0 = Math.floor(t * sr), L = dst.length, k = 1 / q, kc = Math.min(1, 3200 / (sr * ms)), ex = Math.log(0.5) / Math.log(peak), E = (i) => Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, i / n), ex)), sharp);
  let am = 0.5, tg = 0.5, left = 0, o = wo(r), sd = ws(r), g, a1 = 0, a2 = 0, a3 = 0, s1 = 0, s2 = 0, e = 0, de = 0;
  for (let i = 0; i < n; i++) {
    if (--left <= 0) { left = sr * ms * 0.001 * rr(r, 0.4, 1.8); tg = 1 - depth + depth * Math.pow(r(), 1.8) * 1.6; } am += (tg - am) * kc;
    if (!(i & 31)) { if (!i || f2 !== f) { g = Math.tan(Math.PI * Math.min(sr * 0.47, f * Math.pow(f2 / f, i / n)) / sr); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; } e = E(i); de = (E(i + 32) - e) / 32; }
    const v3 = WN[(o += sd) & NM] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; e += de; const j = k0 + i; if (j >= L) return; if (j >= 0) dst[j] += v1 * k * am * e * a; }
}
/** dull body/earth thud: noise dominated on purpose, dies within a few tens of ms so that it never reads as a drum */
export function thud(dst, sr, r, t, f, d, a) { burst(dst, sr, r, t, { f: f * 2.2, f2: f * 1.1, q: 0.6, type: 'lp', at: 0.003, d, a: a * 1.5 }); ping(dst, sr, t + 0.001, f, d * 0.7, a * 0.55, 0); }

/** contour through equally spaced points (Catmull-Rom) */
export function curve(p, u) { const n = p.length - 1; if (!n) return p[0]; const x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), t = x - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
/** near-sinusoidal whistle (birds): frequency contour, soft envelope, optional buzz (am) and vibrato */
export function whistle(dst, sr, t, { dur, f, a = 1, at = 0.01, rel = 0.025, h2 = 0.04, h3 = 0, am = null, vib = null, env = null }) {
  const n = Math.floor(dur * sr), k0 = Math.floor(t * sr); let ph = 0, fr = curve(f, 0), df = 0;
  for (let i = 0; i < n; i++) { const s = i / sr; if (!(i & 15)) { const nx = curve(f, (i + 16) / n); df = (nx - fr) / 16; } fr += df; ph += TAU * (vib ? fr + vib[1] * Math.sin(TAU * vib[0] * s) : fr) / sr;
    let e = Math.min(1, s / at, (dur - s) / rel); e = e * e * (3 - 2 * e); if (env) e *= curve(env, i / n); if (am) e *= 1 - am[1] * (0.5 + 0.5 * Math.cos(TAU * am[0] * s));
    const k = k0 + i; if (k >= dst.length) return; if (k >= 0) dst[k] += a * e * (Math.sin(ph) + (h2 ? h2 * Math.sin(2 * ph + 0.6) : 0) + (h3 ? h3 * Math.sin(3 * ph + 1.1) : 0)); }
}
/** throat voice: jittered glottal pulses + breath noise through (gliding) formants. form = [[f, q, gain, fEnd?], ...] */
export function voice(dst, sr, r, t, o) {
  const { dur, f, a = 1, at = 0.03, rel = 0.08, bright = 14, jit = 0.015, shim = 0.15, sub = 0, breath = 0.15, form, dry = 0, am = null, env = null, drive = 0 } = o;
  const n = Math.floor(dur * sr), k0 = Math.floor(t * sr), F = form.map((p) => new SVF(sr, p[0], p[1])); let no = wo(r), ph = r(), j = 0, jt = 0, sh = 1, alt = 1, amPh = r(), amR = am ? am[0] : 0, fr = 0, df = 0, ev = 1, dv = 0;
  let mean = 0; for (let i = 0; i < 64; i++) mean += Math.exp(bright * (Math.cos(TAU * i / 64) - 1)) / 64;
  for (let i = 0; i < n; i++) { const u = i / n, s = i / sr; if (!(i & 63)) for (let q = 0; q < F.length; q++) if (form[q][3]) F[q].set(form[q][0] + (form[q][3] - form[q][0]) * u, form[q][1]);
    j += (jt - j) * 0.02; if (!(i & 15)) { fr = curve(f, u); df = (curve(f, Math.min(1, (i + 16) / n)) - fr) / 16; if (env) { ev = curve(env, u); dv = (curve(env, Math.min(1, (i + 16) / n)) - ev) / 16; } } fr += df; ev += dv; ph += fr * (1 + j) / sr; if (ph >= 1) { ph -= 1; jt = (r() * 2 - 1) * jit * 3; sh = 1 - shim * r(); alt = -alt; }
    let e = Math.min(1, s / at, (dur - s) / rel); e = e * e * (3 - 2 * e); e *= ev;
    if (am) { amPh += amR / sr; if (amPh >= 1) { amPh -= 1; amR = am[0] * rr(r, 0.8, 1.2); } e *= 1 - am[1] * (0.5 + 0.5 * Math.cos(TAU * amPh)); }
    const g = Math.exp(bright * (Math.cos(TAU * ph) - 1)), x = (g - mean) * sh * (1 + sub * alt) + WN[(no += 1) & NM] * breath * (0.35 + g); let y = x * dry;
    for (let q = 0; q < F.length; q++) { F[q].tick(x); y += F[q].bp * form[q][2]; } y *= e * a; if (drive) y = Math.tanh(y * drive) / drive; const k = k0 + i; if (k >= dst.length) return; if (k >= 0) dst[k] += y; }
}

/** in-place friction-free white noise source for long textures */
export function white(n, r, a = 1) { const x = new Float32Array(n); let o = wo(r); for (let i = 0; i < n; i++) { if (!(i & 65535)) o = wo(r); x[i] = WN[(o += 1) & NM] * a; } return x; }
