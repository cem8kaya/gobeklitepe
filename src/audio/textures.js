// Long looping textures and thunder. All are generators (they yield between slices) so the bank can build them a few ms per frame.
import { SVF, buf, rr, ri, noise, white, filt, ping, bubble, burst, loopify, toRms, finish, mix } from './dsp.js';
const SL = 220;                                                             // events per slice
const slowWalk = (r, lo, hi, k) => { let v = rr(r, lo, hi), t = v; return () => { if (r() < k) t = rr(r, lo, hi); v += (t - v) * k * 1.6; return v; }; };

export const TEXTURES = {
  /** -3 dB/oct noise: raw material of wind, rush of water, rain body, snow hush */
  *pink(sr, r) { const N = Math.floor(sr * 11.3), F = Math.floor(sr * 0.8), x = noise(N + F, r, 'pink'); yield; filt(x, sr, 'hp', 25); yield; return toRms(loopify(x, N), 0.1); },
  *brown(sr, r) { const N = Math.floor(sr * 13.7), F = Math.floor(sr * 1.2), x = noise(N + F, r, 'brown'); yield; filt(x, sr, 'hp', 28); yield; return toRms(loopify(x, N), 0.1); },
  /** brook: hundreds of small bubbles in loose clusters over a little filtered hiss */
  *babble(sr, r) {
    const T = 12.7, N = Math.floor(sr * T), x = buf(sr, T); let n = 0;
    for (let c = 0; c < 330; c++) { const t0 = r() * T, m = ri(r, 2, 9), f0 = 400 * Math.pow(6.8, Math.pow(r(), 1.02)), span = rr(r, 0.03, 0.22);          // one eddy = one cluster around a common size
      for (let i = 0; i < m; i++) { const f = f0 * Math.pow(2, rr(r, -0.45, 0.45)); bubble(x, sr, t0 + span * r(), f, 0.6 * Math.pow(r(), 1.7) * Math.pow(700 / f, 0.2), rr(r, 0.04, 0.22), true); if (++n % 60 === 0) yield; } }
    const F = Math.floor(sr * 0.6), h = white(N + F, r, 1), s = new SVF(sr, 1300, 0.55), w = slowWalk(r, 0.4, 1, 0.012), q = slowWalk(r, 800, 2100, 0.01); let g = 0.6;
    for (let i = 0; i < h.length; i++) { if (!(i & 255)) { s.set(q(), 0.55); g = w(); } s.tick(h[i]); h[i] = s.bp * g; if (!(i & 131071)) yield; }
    toRms(x, 0.085); mix(x, toRms(loopify(h, N), 0.04)); return toRms(x, 0.1); },
  /** steady fine rain on dry grass, soil and stone: thousands of ticks, no two alike */
  *rain(sr, r) {
    const T = 9.1, N = Math.floor(sr * T), x = buf(sr, T);
    for (let i = 0; i < 5200; i++) { const f = 900 * Math.pow(8.5, r()); ping(x, sr, r() * T, f, 0.0005 + 0.0026 * r() * r(), Math.pow(r(), 3.2), r() * 6.28, true); if (i % SL === 0) yield; }
    const F = Math.floor(sr * 0.5), h = white(N + F, r); filt(h, sr, 'hp', 1400, 0.5); yield; filt(h, sr, 'lp', 8200, 0.5); yield; filt(x, sr, 'hp', 420, 0.6); toRms(x, 0.075); mix(x, toRms(loopify(h, N), 0.045)); return toRms(x, 0.1); },
  /** dry blades and leaves touching: high, crisp, uneven */
  *leaves(sr, r) {
    const T = 10.3, N = Math.floor(sr * T), x = buf(sr, T);
    for (let c = 0; c < 420; c++) { const t0 = r() * T, m = ri(r, 4, 16), a = Math.pow(r(), 1.6), span = rr(r, 0.05, 0.3); for (let i = 0; i < m; i++) ping(x, sr, t0 + span * r(), 1700 * Math.pow(4.8, r()), 0.0004 + 0.0022 * r(), a * r() * r(), r() * 6.28, true); if (c % 30 === 0) yield; }
    const F = Math.floor(sr * 0.5), h = white(N + F, r), s = new SVF(sr, 4200, 0.45); let am = 0, tg = 0, left = 0;
    for (let i = 0; i < h.length; i++) { if (--left <= 0) { left = sr * rr(r, 0.002, 0.012); tg = Math.pow(r(), 2.2); } am += (tg - am) * 0.02; s.tick(h[i]); h[i] = s.bp * am; if (!(i & 131071)) yield; }
    toRms(x, 0.06); mix(x, toRms(loopify(h, N), 0.08)); return toRms(x, 0.1); },
  /** the breath of a fire: low turbulent flutter, no pitch, no pulse */
  *flame(sr, r) {
    const N = Math.floor(sr * 9.7), F = Math.floor(sr * 0.7), h = white(N + F, r), lo = new SVF(sr, 140, 0.6), hi = new SVF(sr, 620, 0.5), A = slowWalk(r, 0.15, 1, 0.09), B = slowWalk(r, 0.1, 1, 0.16), C = slowWalk(r, 95, 240, 0.05); let a = 0.5, b = 0.5, ta = 0.5, tb = 0.5;
    for (let i = 0; i < h.length; i++) { if (!(i & 255)) { ta = A(); tb = B(); lo.set(C(), 0.6); } a += (ta - a) * 0.004; b += (tb - b) * 0.006; lo.tick(h[i]); hi.tick(h[i]); h[i] = lo.bp * a * a * 1.6 + hi.bp * b * b * 0.33; if (!(i & 131071)) yield; }
    filt(h, sr, 'hp', 45); return toRms(loopify(h, N), 0.1); },
  /** one cicada: broad 4-9 kHz band chopped by fast tymbal clicks whose rate and strength keep drifting */
  *cicada(sr, r) {
    const T = 6.1, N = Math.floor(sr * T), F = Math.floor(sr * 0.4), x = new Float32Array(N + F), n = white(N + F, r, 0.5), f0 = rr(r, 4900, 6300), s1 = new SVF(sr, f0, 2.6), s2 = new SVF(sr, f0 * 1.42, 3), rate = slowWalk(r, 165, 225, 0.02), am = slowWalk(r, 0.45, 1, 0.05); let ph = 0, c = 0, a = 0.7, rt = 190, imp = 0;
    for (let i = 0; i < x.length; i++) { if (!(i & 511)) { rt = rate(); a = am(); } ph += rt / sr; if (ph >= 1) { ph -= 1 + 0.12 * (r() - 0.5); imp = rr(r, 0.6, 1); } imp *= 0.991; c = imp * (0.35 + n[i] * 1.6); s1.tick(c + n[i] * 0.16); s2.tick(c + n[i] * 0.1); x[i] = (s1.bp + 0.45 * s2.bp) * a; if (!(i & 65535)) yield; }
    filt(x, sr, 'hp', 2500, 0.7); return toRms(loopify(x, N), 0.1); },
};

/** thunder. near 0..1: 1 = the bolt is within a few hundred metres, 0 = only the low roll arrives */
export function* thunder(sr, r, near) {
  const T = rr(r, 7, 10.5), x = buf(sr, T + 1), n = x.length;
  // 1. tearing crack: shock fronts from the nearest branches
  if (near > 0.15) { const L = rr(r, 0.18, 0.5); let k = 0; for (let t = 0.02; t < L; t += rr(r, 0.002, 0.02) * (1 + 3 * t / L)) { burst(x, sr, r, t, { f: rr(r, 900, 3800), q: 0.5, at: 0.0004, d: rr(r, 0.002, 0.012), a: near * rr(r, 0.3, 1.5) * (1 - 0.6 * t / L) }); if (++k % 20 === 0) yield; } }
  // 2. claps: overlapping low N-waves of the distant parts of the channel, arriving over seconds
  let env = new Float32Array(Math.ceil(n / 64) + 1); const P = ri(r, 9, 15);
  for (let p = 0; p < P; p++) { const t0 = p === 0 ? 0.02 : 0.05 + (T * 0.62) * Math.pow(r(), 1.5), at = p === 0 ? rr(r, 0.01, 0.05) + 0.35 * (1 - near) : rr(r, 0.04, 0.3), d = rr(r, 0.25, 1.05), a = (p === 0 ? 1 : rr(r, 0.2, 0.85)) * Math.exp(-t0 / (T * 0.42)); for (let i = 0; i < env.length; i++) { const u = i * 64 / sr - t0; if (u > 0) env[i] += a * Math.min(1, u / at) * Math.exp(-Math.max(0, u - at) / d); } }
  yield; const w = noise(n, r, 'brown'); yield; const lo = new SVF(sr, 120, 0.6), mid = new SVF(sr, 500, 0.5), h = white(n, r, 0.5); let fl = 1, ft = 1, left = 0;
  for (let i = 0; i < n; i++) { const t = i / sr, e = env[i >> 6] + (env[(i >> 6) + 1] - env[i >> 6]) * (i & 63) / 64; if (--left <= 0) { left = sr * rr(r, 0.012, 0.09); ft = rr(r, 0.35, 1.25); } fl += (ft - fl) * 0.004;
    if (!(i & 63)) { lo.set(70 + (150 + 160 * near) * Math.exp(-t / 2.4), 0.55); mid.set(160 + (260 + 900 * near) * Math.exp(-t / 1.3), 0.5); }
    lo.tick(w[i] * 2.2); mid.tick(h[i]); x[i] += (lo.lp * 1.5 + mid.lp * (1.1 + 1.6 * near) * Math.exp(-t / 2.2)) * e * fl; if (!(i & 32767)) yield; }
  return finish(x, sr, { hp: 30, fadeIn: near > 0.4 ? 0.002 : 0.12, fadeOut: 1.4 });
}

/** impulse responses, two channels. air: open plateau, sparse slaps from the slopes; stone: ring of limestone walls 4-10 m away */
export function impulse(sr, r, kind) {
  const stone = kind === 'stone', T = stone ? 0.85 : 1.9, out = [];
  for (let ch = 0; ch < 2; ch++) { const n = Math.floor(sr * T), x = new Float32Array(n), w = white(n, r, 1), s = new SVF(sr, 5000, 0.6);
    for (let i = 0; i < n; i++) { const t = i / sr; if (!(i & 63)) s.set(stone ? 900 + 5200 * Math.exp(-t / 0.16) : 420 + 2600 * Math.exp(-t / 0.35), 0.6); s.tick(w[i]); const on = stone ? Math.min(1, Math.max(0, (t - 0.012) / 0.03)) : Math.min(1, Math.max(0, (t - 0.05) / 0.25)); x[i] = s.lp * on * Math.exp(-t / (stone ? 0.13 : 0.42)) * (stone ? 0.5 : 0.35); }
    const E = stone ? 13 : 7; for (let k = 0; k < E; k++) { const t = stone ? rr(r, 0.011, 0.062) : rr(r, 0.09, 0.75), a = (stone ? 0.75 : 0.3) * Math.pow(0.012 / t, stone ? 0.45 : 0.25) * (r() < 0.5 ? -1 : 1), j = Math.floor(t * sr), m = stone ? 10 : 90; for (let i = 0; i < m && j + i < n; i++) x[j + i] += a * Math.sin(Math.PI * (i + 1) / (m + 1)) * (stone ? 0.5 : 0.06); }
    filt(x, sr, 'hp', stone ? 110 : 150, 0.7); let e = 0; for (let i = 0; i < n; i++) e += x[i] * x[i]; const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) x[i] *= g; out.push(x); }
  return out;
}
