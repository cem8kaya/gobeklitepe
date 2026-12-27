// One-shots: steps, tools, body, water. Each entry: n = variants kept, g = level, ref = distance (m) of full level, make(sr, r) -> samples.
import { buf, rr, ri, finish, burst, ping, modal, bubble, grit, swish, thud, voice, filt, mix } from './dsp.js';
const HARD = (u) => Math.pow(1 - u, 1.6);              // many collisions first, few later
const HUMP = (u) => Math.sin(Math.PI * Math.pow(u, 0.7));
const two = (c) => (u) => Math.max(Math.exp(-(((u - 0.16) / 0.13) ** 2)), 0.8 * Math.exp(-(((u - c) / 0.17) ** 2))); // heel, then ball of the foot

// ---------- feet ----------
function grass(sr, r) { const x = buf(sr, 0.55), t2 = rr(r, 0.10, 0.16);
  thud(x, sr, r, 0.004, rr(r, 70, 100), 0.02, 0.16);
  swish(x, sr, r, 0, rr(r, 0.13, 0.19), 0.7, { f: rr(r, 2600, 3600), q: 0.45, ms: 3, depth: 0.95, peak: 0.3 });
  swish(x, sr, r, t2, rr(r, 0.16, 0.24), rr(r, 0.45, 0.8), { f: rr(r, 3200, 4600), q: 0.5, ms: 2.5, depth: 0.95, peak: 0.35 });
  grit(x, sr, r, 0, 0.36, ri(r, 28, 46), { lo: 2200, hi: 9000, d0: 0.0004, d1: 0.0022, a: 0.7, shape: two(0.55) }); return finish(x, sr, { fadeIn: 0.004 }); }
function earth(sr, r) { const x = buf(sr, 0.45), t2 = rr(r, 0.09, 0.14);
  thud(x, sr, r, 0.002, rr(r, 78, 108), rr(r, 0.018, 0.028), 0.9); thud(x, sr, r, t2, rr(r, 95, 130), 0.016, rr(r, 0.3, 0.5));
  swish(x, sr, r, 0.01, rr(r, 0.16, 0.24), 0.22, { f: rr(r, 900, 1500), q: 0.5, ms: 5, depth: 0.9, peak: 0.35 });
  grit(x, sr, r, 0, 0.3, ri(r, 18, 34), { lo: 1500, hi: 6500, d1: 0.002, a: 0.35, shape: two(0.5) }); return finish(x, sr); }
function stoneStep(sr, r) { const x = buf(sr, 0.4), t2 = rr(r, 0.08, 0.13);
  burst(x, sr, r, 0.001, { f: rr(r, 1000, 1500), q: 0.7, d: 0.006, a: 0.8 }); thud(x, sr, r, 0, rr(r, 120, 160), 0.012, 0.55);
  burst(x, sr, r, t2, { f: rr(r, 1300, 2100), q: 0.7, d: 0.007, at: 0.002, a: rr(r, 0.3, 0.5) });
  swish(x, sr, r, t2 * 0.6, rr(r, 0.12, 0.18), 0.13, { f: rr(r, 2600, 3800), q: 0.6, ms: 4, depth: 0.95, peak: 0.45 });
  grit(x, sr, r, 0, 0.24, ri(r, 8, 18), { lo: 2500, hi: 8000, d1: 0.0016, a: 0.3, shape: two(0.5) }); return finish(x, sr); }
function gravel(sr, r) { const x = buf(sr, 0.5); thud(x, sr, r, 0, rr(r, 90, 125), 0.018, 0.55);
  grit(x, sr, r, 0, rr(r, 0.24, 0.32), ri(r, 55, 85), { lo: 1300, hi: 7000, d0: 0.0012, d1: 0.007, a: 0.55, pow: 2.4, shape: two(0.55) });
  grit(x, sr, r, 0.01, 0.2, ri(r, 5, 10), { lo: 700, hi: 1900, d0: 0.003, d1: 0.009, a: 0.4, pow: 1.5, shape: HUMP });
  swish(x, sr, r, 0, 0.3, 0.14, { f: 3400, q: 0.4, ms: 3, depth: 0.95, peak: 0.4 }); return finish(x, sr); }
function snow(sr, r) { const x = buf(sr, 0.6), D = rr(r, 0.27, 0.36); // compaction: a dense shower of grain fractures, gently slowing down
  for (let t = 0.005, gap = 0.0022; t < D; t += gap * rr(r, 0.35, 1.9)) { const u = t / D; gap = 0.0021 + 0.0042 * u; const e = Math.sin(Math.PI * Math.pow(u, 0.62)); ping(x, sr, t, rr(r, 420, 1500) * (1 - 0.25 * u), rr(r, 0.0016, 0.005), 0.42 * e * rr(r, 0.35, 1), r() * 6.28); }
  grit(x, sr, r, 0, D, 90, { lo: 1800, hi: 6500, d1: 0.0016, a: 0.4, pow: 2, shape: HUMP }); swish(x, sr, r, 0, D + 0.05, 0.5, { f: 750, f2: 520, q: 0.5, ms: 7, depth: 0.7, peak: 0.35 }); thud(x, sr, r, 0.01, 75, 0.025, 0.25); return finish(x, sr, { fadeIn: 0.006 }); }
function waterStep(sr, r) { const x = buf(sr, 0.95);
  burst(x, sr, r, 0.002, { f: rr(r, 700, 1000), f2: rr(r, 1800, 2600), q: 0.5, at: 0.012, d: 0.055, a: 0.5 }); thud(x, sr, r, 0, 95, 0.022, 0.3);
  swish(x, sr, r, 0.08, rr(r, 0.35, 0.5), 0.3, { f: 1500, f2: 800, q: 0.5, ms: 8, depth: 0.85, peak: 0.25 });
  for (let i = ri(r, 14, 24); i--;) bubble(x, sr, 0.03 + 0.6 * Math.pow(r(), 1.7), 420 * Math.pow(7, r()), rr(r, 0.06, 0.34), rr(r, 0.1, 0.3)); return finish(x, sr, { fadeOut: 0.06 }); }
function stomp(sr, r) { const x = buf(sr, 0.75); // a ring of people landing on packed earth, never together
  for (let i = ri(r, 7, 11); i--;) { const s = (i % 3 ? earth : gravel)(sr, r), t = 0.02 + 0.13 * r() + 0.05 * r() * r(); mix(x, s, Math.floor(t * sr), rr(r, 0.25, 0.9)); }
  swish(x, sr, r, 0.03, 0.42, 0.3, { f: 1100, f2: 700, q: 0.4, ms: 10, depth: 0.8, peak: 0.3 }); return finish(x, sr, { fadeOut: 0.05 }); }

// ---------- plants ----------
function rustle(sr, r) { const x = buf(sr, 1.0); let t = 0; for (let i = ri(r, 2, 4); i--;) { const d = rr(r, 0.16, 0.36); swish(x, sr, r, t, d, rr(r, 0.35, 0.8), { f: rr(r, 2800, 5200), q: 0.45, ms: 3, depth: 0.97, peak: rr(r, 0.3, 0.6) }); grit(x, sr, r, t, d, 34, { lo: 1800, hi: 9000, d1: 0.0025, a: 0.7, shape: HUMP }); t += d * rr(r, 0.45, 0.9); } return finish(x, sr, { fadeIn: 0.01, fadeOut: 0.05 }); }
function pick(sr, r) { const x = buf(sr, 0.5), t = rr(r, 0.05, 0.1); // leaves brushed, stem fibres part, stem gives
  swish(x, sr, r, 0, 0.2, 0.3, { f: 3800, q: 0.5, ms: 3, depth: 0.95 });
  for (let i = ri(r, 5, 9), k = t; i--; k += rr(r, 0.003, 0.014)) { burst(x, sr, r, k, { f: rr(r, 1200, 3600), q: 1.4, at: 0.0003, d: rr(r, 0.001, 0.003), a: rr(r, 0.3, 0.9) }); }
  burst(x, sr, r, t + 0.075, { f: rr(r, 800, 1300), q: 1.6, at: 0.0004, d: 0.005, a: 1 }); swish(x, sr, r, t + 0.08, rr(r, 0.14, 0.24), 0.32, { f: 4300, q: 0.5, ms: 2.5, depth: 0.95, peak: 0.25 }); return finish(x, sr, { fadeIn: 0.006 }); }
function branch(sr, r) { const x = buf(sr, 0.5); let t = 0.01;
  for (let i = ri(r, 2, 5); i--; t += rr(r, 0.004, 0.028)) burst(x, sr, r, t, { f: rr(r, 1500, 4200), q: 1, at: 0.0003, d: rr(r, 0.001, 0.003), a: rr(r, 0.12, 0.4) });
  burst(x, sr, r, t, { f: 2600, q: 0.4, at: 0.0002, d: 0.0035, a: 1.4 }); modal(x, sr, t, [[430, 0.014, 0.5], [820, 0.011, 0.6], [1500, 0.008, 0.5], [2350, 0.006, 0.4], [3700, 0.004, 0.3]], 1, r, 0.18);
  grit(x, sr, r, t + 0.01, 0.14, ri(r, 8, 18), { lo: 1500, hi: 6000, d1: 0.003, a: 0.4, shape: HARD }); return finish(x, sr); }

// ---------- stone, flint, bone, wood ----------
const LIME = [[610, 0.012, 0.5], [980, 0.012, 0.7], [1620, 0.009, 0.8], [2480, 0.007, 0.6], [3650, 0.005, 0.4], [5100, 0.003, 0.25]];
const FLINTM = [[1750, 0.009, 0.35], [2620, 0.014, 0.4], [3380, 0.018, 0.55], [4270, 0.02, 0.6], [5310, 0.017, 0.5], [6480, 0.014, 0.42], [7750, 0.011, 0.35], [9300, 0.008, 0.25], [11200, 0.005, 0.18]];
function stone(sr, r) { const x = buf(sr, 0.4), t = 0.002; burst(x, sr, r, t, { f: 2200, q: 0.4, at: 0.0003, d: 0.0025, a: 0.9 }); modal(x, sr, t, LIME, 0.8, r, 0.12); thud(x, sr, r, t, rr(r, 130, 190), 0.016, 0.5);
  if (r() < 0.6) { const u = t + rr(r, 0.05, 0.11); modal(x, sr, u, LIME, 0.2, r, 0.16); burst(x, sr, r, u, { f: 2600, q: 0.5, at: 0.0004, d: 0.002, a: 0.2 }); } grit(x, sr, r, 0.01, 0.2, 9, { lo: 2000, hi: 6000, a: 0.16, shape: HARD }); return finish(x, sr); }
function knap(sr, r) { const x = buf(sr, 0.75), t = 0.002; burst(x, sr, r, t, { f: 5200, q: 0.35, at: 0.0002, d: 0.0018, a: 1.5 }); modal(x, sr, t, FLINTM, 0.62, r, 0.13); modal(x, sr, t, [[380, 0.008, 0.6], [900, 0.006, 0.6]], 0.8, r, 0.2);
  for (let i = ri(r, 1, 4), u = rr(r, 0.07, 0.16); i--; u += rr(r, 0.018, 0.12)) { const a = rr(r, 0.03, 0.14); for (let k = 5; k--;) ping(x, sr, u, 3400 * Math.pow(3, r()), rr(r, 0.003, 0.012), a * rr(r, 0.4, 1), r() * 6); } // flake lands
  grit(x, sr, r, 0.004, 0.12, 14, { lo: 3500, hi: 11000, d1: 0.002, a: 0.25, shape: HARD }); return finish(x, sr); }
function grind(sr, r) { const D = rr(r, 0.42, 0.56), x = buf(sr, 1.05); // push, then a lighter pull; crushed kernels crackle underneath
  for (const [t, d, a, f] of [[0, D, 0.8, rr(r, 850, 1100)], [D + rr(r, 0.03, 0.08), rr(r, 0.26, 0.36), 0.36, rr(r, 1050, 1350)]]) {
    swish(x, sr, r, t, d, a, { f, f2: f * 1.25, q: 0.7, ms: 6, depth: 0.75, peak: 0.45, sharp: 0.9 }); swish(x, sr, r, t, d, a * 0.6, { f: 330, f2: 420, q: 0.9, ms: 14, depth: 0.7, peak: 0.45 }); swish(x, sr, r, t, d, a * 0.3, { f: 3900, q: 0.5, ms: 2.5, depth: 0.95, peak: 0.5 });
    grit(x, sr, r, t, d, Math.floor(70 * d / 0.5), { lo: 900, hi: 4600, d0: 0.0008, d1: 0.004, a: a * 0.9, pow: 2.6, shape: HUMP }); } return finish(x, sr, { fadeIn: 0.01, fadeOut: 0.05 }); }
function scrape(sr, r) { const D = rr(r, 0.26, 0.4), x = buf(sr, 0.55), f = rr(r, 1500, 2100); swish(x, sr, r, 0, D, 0.8, { f, f2: f * rr(r, 1.35, 1.7), q: 1.1, ms: 2.2, depth: 0.85, peak: 0.6, sharp: 0.8 }); swish(x, sr, r, 0, D, 0.4, { f: 480, f2: 620, q: 0.8, ms: 9, depth: 0.7, peak: 0.55 });
  let t = 0.01; while (t < D) { ping(x, sr, t, f * rr(r, 0.5, 1.6), rr(r, 0.001, 0.003), 0.3 * r() * Math.sin(Math.PI * t / D), r() * 6); t += rr(r, 0.004, 0.012); } return finish(x, sr, { fadeIn: 0.008 }); }
function carve(sr, r) { const x = buf(sr, 0.5), t = 0.002; burst(x, sr, r, t, { f: 3100, q: 0.5, at: 0.0002, d: 0.0022, a: 1 }); modal(x, sr, t, [[720, 0.007, 0.5], [1240, 0.007, 0.7], [2050, 0.006, 0.7], [3300, 0.004, 0.5], [4900, 0.0025, 0.3]], 0.8, r, 0.12); thud(x, sr, r, t, 170, 0.009, 0.35);
  grit(x, sr, r, 0.015, rr(r, 0.2, 0.36), ri(r, 14, 30), { lo: 1700, hi: 7000, d1: 0.0022, a: 0.26, pow: 2.5, shape: HARD }); swish(x, sr, r, 0.02, 0.2, 0.05, { f: 4000, q: 0.4, ms: 5, depth: 0.9, peak: 0.2 }); return finish(x, sr); }
function chop(sr, r) { const x = buf(sr, 0.5), t = 0.002; burst(x, sr, r, t, { f: 1500, q: 0.4, at: 0.0004, d: 0.005, a: 1.1 }); modal(x, sr, t, [[165, 0.022, 0.7], [310, 0.02, 0.8], [520, 0.016, 0.7], [890, 0.011, 0.5], [1500, 0.007, 0.3]], 0.8, r, 0.14);
  for (let i = ri(r, 2, 5), u = 0.01; i--; u += rr(r, 0.006, 0.03)) burst(x, sr, r, u, { f: rr(r, 1500, 3800), q: 1.1, at: 0.0003, d: 0.002, a: rr(r, 0.1, 0.3) }); grit(x, sr, r, 0.05, 0.24, 9, { lo: 1200, hi: 4500, d1: 0.004, a: 0.2, shape: HARD }); return finish(x, sr); }
function haul(sr, r) { const D = rr(r, 1.5, 2.0), x = buf(sr, 2.3); // tonnes of limestone creeping over poles and earth
  swish(x, sr, r, 0, D, 0.9, { f: 210, f2: 260, q: 0.7, ms: 38, depth: 0.9, peak: 0.4, sharp: 0.7 }); swish(x, sr, r, 0.03, D, 0.42, { f: 700, f2: 900, q: 0.6, ms: 16, depth: 0.95, peak: 0.45, sharp: 0.8 });
  for (let t = 0.05; t < D; t += rr(r, 0.03, 0.2)) { modal(x, sr, t, [[190, 0.014, 0.6], [420, 0.012, 0.6], [830, 0.008, 0.5]], 0.5 * r() * Math.sin(Math.PI * t / D), r, 0.25); } grit(x, sr, r, 0, D, 160, { lo: 900, hi: 5000, d1: 0.004, a: 0.4, shape: HUMP }); return finish(x, sr, { fadeIn: 0.05, fadeOut: 0.15 }); }
function stoneSet(sr, r) { const x = buf(sr, 1.3); thud(x, sr, r, 0.01, 62, 0.075, 1); burst(x, sr, r, 0.01, { f: 420, q: 0.5, at: 0.003, d: 0.05, a: 0.8 }); modal(x, sr, 0.012, [[240, 0.02, 0.6], [510, 0.016, 0.7], [930, 0.012, 0.5], [1700, 0.007, 0.3]], 0.7, r); swish(x, sr, r, 0.04, 0.6, 0.35, { f: 600, f2: 350, q: 0.5, ms: 14, depth: 0.9, peak: 0.15 }); grit(x, sr, r, 0.05, 0.9, 60, { lo: 900, hi: 5000, d1: 0.004, a: 0.4, shape: HARD }); return finish(x, sr, { fadeOut: 0.1 }); }

// ---------- hunting ----------
function bowDraw(sr, r) { const D = rr(r, 0.65, 0.85), x = buf(sr, 1.0); let t = 0.03; // stick-slip creaks of wood and sinew, tightening
  while (t < D) { const u = t / D, a = (0.25 + 0.75 * u) * rr(r, 0.2, 1); modal(x, sr, t, [[520, 0.003, 0.7], [980, 0.003, 0.9], [1730, 0.002, 0.7], [2900, 0.0014, 0.4]], a * 0.5, r, 0.12); t += r() < 0.12 ? rr(r, 0.04, 0.12) : rr(r, 0.011, 0.024) * (1.2 - 0.5 * u); }
  swish(x, sr, r, 0, D, 0.16, { f: 1200, f2: 2100, q: 0.6, ms: 9, depth: 0.8, peak: 0.6 }); return finish(x, sr, { fadeIn: 0.02 }); }
function bow(sr, r) { const x = buf(sr, 0.4), f = rr(r, 104, 128); burst(x, sr, r, 0.001, { f: 1300, q: 0.5, at: 0.0006, d: 0.007, a: 0.9 }); // sinew slaps the stave, heavily damped
  for (let k = 1; k < 9; k++) ping(x, sr, 0.002, f * k * (1 + 0.004 * k * k), 0.03 / Math.pow(k, 0.55), 0.5 / k * rr(r, 0.5, 1.2), r() * 6); modal(x, sr, 0.003, [[280, 0.013, 0.5], [640, 0.008, 0.4]], 0.7, r); swish(x, sr, r, 0.005, 0.17, 0.4, { f: 2300, f2: 1100, q: 0.7, ms: 5, depth: 0.5, peak: 0.15 }); return finish(x, sr); }
function arrowFly(sr, r) { const D = rr(r, 0.42, 0.6), x = buf(sr, 0.7), f = rr(r, 1900, 2700); swish(x, sr, r, 0, D, 0.7, { f, f2: f * 0.42, q: 1.1, ms: 7, depth: 0.45, peak: 0.3, sharp: 1.8 }); swish(x, sr, r, 0, D, 0.25, { f: f * 2.2, f2: f, q: 0.8, ms: 5, depth: 0.7, peak: 0.27, sharp: 2.2 }); return finish(x, sr, { fadeIn: 0.02 }); }
function arrowHit(sr, r) { const x = buf(sr, 0.45); thud(x, sr, r, 0.001, rr(r, 110, 150), 0.02, 0.9); burst(x, sr, r, 0.001, { f: 900, q: 0.6, at: 0.0005, d: 0.006, a: 0.8 }); let t = 0.012; for (let i = 0; i < 9; i++, t += rr(r, 0.0105, 0.0145)) modal(x, sr, t, [[340, 0.006, 0.8], [760, 0.004, 0.5], [1500, 0.002, 0.25]], 0.4 * Math.exp(-i / 2.6), r, 0.08); return finish(x, sr); } // shaft shivers
function spear(sr, r) { const x = buf(sr, 0.5), D = rr(r, 0.24, 0.32), f = rr(r, 750, 1000); swish(x, sr, r, 0, D, 0.9, { f, f2: f * 1.5, q: 0.8, ms: 10, depth: 0.35, peak: 0.62, sharp: 1.8 }); swish(x, sr, r, 0, D, 0.3, { f: 2600, f2: 3400, q: 0.6, ms: 6, depth: 0.5, peak: 0.66, sharp: 2 }); swish(x, sr, r, D * 0.7, 0.16, 0.14, { f: 420, q: 0.6, ms: 9, depth: 0.7 }); return finish(x, sr, { fadeIn: 0.02 }); }
function butcher(sr, r) { const x = buf(sr, 0.85), D = rr(r, 0.35, 0.5); // blade through hide, wet parting underneath
  swish(x, sr, r, 0, D, 0.5, { f: 1500, f2: 2300, q: 0.8, ms: 3, depth: 0.95, peak: 0.5 }); swish(x, sr, r, 0.06, D + 0.1, 0.8, { f: 420, f2: 640, q: 1.1, ms: 13, depth: 0.95, peak: 0.55 });
  for (let i = ri(r, 9, 17); i--;) bubble(x, sr, 0.05 + D * r(), rr(r, 260, 1100), rr(r, 0.08, 0.35), rr(r, 0.4, 1)); grit(x, sr, r, 0, D, 40, { lo: 900, hi: 3600, d1: 0.0025, a: 0.5, shape: HUMP }); return finish(x, sr, { fadeIn: 0.01, fadeOut: 0.05 }); }
function bodyFall(sr, r) { const x = buf(sr, 0.9); thud(x, sr, r, 0.01, 68, 0.05, 1); thud(x, sr, r, rr(r, 0.12, 0.2), 88, 0.035, 0.5); swish(x, sr, r, 0.02, 0.5, 0.4, { f: 900, f2: 600, q: 0.4, ms: 7, depth: 0.9, peak: 0.2 }); grit(x, sr, r, 0, 0.6, 50, { lo: 1300, hi: 6000, a: 0.3, shape: HARD }); return finish(x, sr, { fadeOut: 0.08 }); }
function gallop(sr, r) { const x = buf(sr, 2.0); let t = 0.02, a = 1; for (let s = 0; s < 5; s++) { for (const o of [0, 0.075, 0.15, 0.2]) { thud(x, sr, r, t + o + 0.012 * r(), rr(r, 85, 125), 0.014, 0.6 * a * rr(r, 0.5, 1)); grit(x, sr, r, t + o, 0.06, 7, { lo: 1200, hi: 5000, a: 0.3 * a }); } t += rr(r, 0.33, 0.39); a *= 0.78; } return finish(x, sr, { fadeOut: 0.1 }); }

// ---------- water, food, fire ----------
function gulp(x, sr, r, t, a) { for (let i = 0; i < 2; i++) bubble(x, sr, t + i * rr(r, 0.035, 0.06), rr(r, 230, 330) * (1 + 0.5 * i), a, 1.6); burst(x, sr, r, t, { f: 520, q: 1, at: 0.01, d: 0.018, a: a * 0.35 }); }
function drink(sr, r) { const x = buf(sr, 1.9); let t = 0.02; for (let i = ri(r, 2, 3); i--;) { const d = rr(r, 0.2, 0.3); swish(x, sr, r, t, d, 0.24, { f: 1300, f2: 2500, q: 1, ms: 6, depth: 0.95, peak: 0.65 }); for (let k = 7; k--;) bubble(x, sr, t + d * r(), rr(r, 900, 2800), rr(r, 0.03, 0.13), 0.2); t += d + rr(r, 0.05, 0.1); gulp(x, sr, r, t, 0.75); t += rr(r, 0.2, 0.32); } return finish(x, sr, { fadeOut: 0.05 }); }
function pour(sr, r) { const D = rr(r, 1.5, 2.0), x = buf(sr, 2.6); swish(x, sr, r, 0, D, 0.2, { f: 1900, f2: 2300, q: 0.45, ms: 9, depth: 0.6, peak: 0.35, sharp: 0.6 }); let t = 0.03; while (t < D + 0.35) { const u = Math.min(1, t / D), e = Math.min(1, t / 0.12) * (t > D ? 0.35 : 1); bubble(x, sr, t, 380 * Math.pow(8, Math.pow(r(), 1.2)) * (1 + 0.25 * u), e * Math.pow(r(), 1.8) * 0.5, rr(r, 0.05, 0.25)); t += -Math.log(1 - r()) * (t > D ? 0.04 : 0.0075); } return finish(x, sr, { fadeIn: 0.03, fadeOut: 0.12 }); }
function splash(sr, r) { const x = buf(sr, 1.7); burst(x, sr, r, 0.004, { f: 900, f2: 2600, q: 0.4, at: 0.01, d: 0.09, a: 0.9 }); thud(x, sr, r, 0, 85, 0.035, 0.5); swish(x, sr, r, 0.06, 0.9, 0.35, { f: 2600, f2: 1100, q: 0.4, ms: 6, depth: 0.9, peak: 0.15 }); for (let i = 60; i--;) bubble(x, sr, 0.03 + 1.2 * Math.pow(r(), 2.2), 330 * Math.pow(9, r()), 0.4 * Math.pow(r(), 1.6), rr(r, 0.1, 0.35)); return finish(x, sr, { fadeOut: 0.15 }); }
function eat(sr, r) { const x = buf(sr, 1.7); let t = 0.01; for (let i = ri(r, 3, 5), k = 0; i--; k++) { const d = rr(r, 0.09, 0.15), a = k ? rr(r, 0.35, 0.6) : 1; grit(x, sr, r, t, d, k ? 16 : 34, { lo: 500, hi: k ? 2300 : 4200, d0: 0.0008, d1: 0.0035, a, pow: 1.8, shape: HARD }); swish(x, sr, r, t, d + 0.08, a * 0.2, { f: 700, q: 0.7, ms: 6, depth: 0.95, peak: 0.3 }); t += rr(r, 0.24, 0.36); } filt(x, sr, 'lp', 3600, 0.6); return finish(x, sr, { fadeOut: 0.05 }); }
function kindle(sr, r) { const x = buf(sr, 1.7); let t = 0; const n = ri(r, 6, 8); for (let i = 0; i < n; i++) { const d = rr(r, 0.14, 0.21), f = (i & 1 ? 1500 : 1180) * rr(r, 0.92, 1.1); swish(x, sr, r, t, d, 0.35 + 0.45 * i / n, { f, f2: f * 1.2, q: 1, ms: 3.5, depth: 0.7, peak: 0.5, sharp: 0.8 }); swish(x, sr, r, t, d, 0.2, { f: 380, q: 1, ms: 9, depth: 0.8, peak: 0.5 }); t += d + rr(r, 0.005, 0.03); } // palms spin the drill back and forth
  grit(x, sr, r, t * 0.6, t * 0.4, 12, { lo: 1800, hi: 6000, d1: 0.002, a: 0.4 }); return finish(x, sr, { fadeIn: 0.01, fadeOut: 0.05 }); }
function fireWhoosh(sr, r) { const x = buf(sr, 1.8); swish(x, sr, r, 0, 1.3, 0.9, { f: 160, f2: 330, q: 0.5, ms: 34, depth: 0.7, peak: 0.28, sharp: 1.1 }); swish(x, sr, r, 0.04, 1.1, 0.35, { f: 700, f2: 1300, q: 0.4, ms: 20, depth: 0.85, peak: 0.25 }); grit(x, sr, r, 0.12, 1.4, 26, { lo: 1300, hi: 8000, d1: 0.003, a: 0.9, pow: 2.4 }); return finish(x, sr, { fadeIn: 0.03, fadeOut: 0.2 }); }

// ---------- body ----------
function air(x, sr, r, t, dur, a, k) { for (const [f, q, g] of [[480 * k, 1.1, 0.6], [1450 * k, 1.8, 0.7], [2900 * k, 1.6, 0.4], [5200, 0.8, 0.14]]) swish(x, sr, r, t, dur, a * g, { f, f2: f * rr(r, 0.86, 1.08), q, ms: 22, depth: 0.25, peak: 0.36, sharp: 1.5 }); }
function breath(sr, r) { const x = buf(sr, 2.1), i = rr(r, 0.6, 0.8); air(x, sr, r, 0, i, 0.5, 1.18); air(x, sr, r, i + rr(r, 0.05, 0.12), rr(r, 0.8, 1.05), 0.8, 0.92); return finish(x, sr, { fadeIn: 0.04, fadeOut: 0.15 }); }
function breathHard(sr, r) { const x = buf(sr, 1.5), i = rr(r, 0.3, 0.38); air(x, sr, r, 0, i, 0.75, 1.22); air(x, sr, r, i + rr(r, 0.03, 0.07), rr(r, 0.42, 0.55), 1, 0.95); if (r() < 0.4) voice(x, sr, r, i + 0.08, { dur: 0.22, f: [118, 112, 100], a: 0.06, bright: 8, breath: 0.5, at: 0.05, rel: 0.12, form: [[520, 4, 1], [1250, 6, 0.5]] }); return finish(x, sr, { fadeIn: 0.02, fadeOut: 0.08 }); }
function heartbeat(sr, r) { const x = buf(sr, 0.85), g = rr(r, 0.27, 0.31); for (const [t, a, f] of [[0.02, 1, 50], [0.02 + g, 0.62, 60]]) { const F = f * rr(r, 0.95, 1.05), n = Math.floor(0.3 * sr), o = Math.floor(t * sr); let ph = 0; for (let i = 0; i < n; i++) { const s = i / sr, e = Math.min(1, s / 0.022) * Math.exp(-s / 0.055); ph += 6.2832 * F * (1 - 0.18 * Math.min(1, s / 0.12)) / sr; x[o + i] += a * e * (Math.sin(ph) + 0.35 * Math.sin(2 * ph + 0.5)); } burst(x, sr, r, t, { f: 130, q: 0.6, type: 'lp', at: 0.02, d: 0.03, a: a * 0.8 }); } return finish(x, sr, { hp: 28, fadeIn: 0.01, fadeOut: 0.05 }); }
function hurt(sr, r) { const x = buf(sr, 0.6), f = rr(r, 135, 170), d = rr(r, 0.2, 0.3); voice(x, sr, r, 0.005, { dur: d, f: [f * 0.9, f * 1.18, f * 0.95, f * 0.72], a: 0.6, at: 0.012, rel: 0.12, bright: 16, jit: 0.03, shim: 0.3, breath: 0.35, form: [[610, 5, 1], [1180, 7, 0.7], [2450, 8, 0.35]], dry: 0.05 }); air(x, sr, r, d * 0.55, 0.3, 0.3, 1); thud(x, sr, r, 0, 95, 0.02, 0.25); return finish(x, sr, { fadeOut: 0.06 }); }
function rub(sr, r) { const x = buf(sr, 1.4); let t = 0; const n = ri(r, 4, 6); for (let i = 0; i < n; i++) { const d = rr(r, 0.13, 0.2); swish(x, sr, r, t, d, rr(r, 0.5, 0.9), { f: (i & 1 ? 2300 : 2900) * rr(r, 0.92, 1.1), q: 0.55, ms: 4, depth: 0.6, peak: 0.5, sharp: 0.9 }); swish(x, sr, r, t, d, 0.25, { f: 620, q: 0.6, ms: 8, depth: 0.6 }); t += d + rr(r, 0.01, 0.05); } return finish(x, sr, { fadeIn: 0.01 }); }
function cloth(sr, r) { const x = buf(sr, 0.65); let t = 0; for (let i = ri(r, 1, 3); i--;) { const d = rr(r, 0.16, 0.3); swish(x, sr, r, t, d, rr(r, 0.4, 0.9), { f: rr(r, 650, 1100), f2: rr(r, 700, 1500), q: 0.4, ms: 9, depth: 0.75, peak: rr(r, 0.3, 0.6) }); t += d * 0.6; } if (r() < 0.5) for (let k = 5, u = rr(r, 0.05, 0.2); k--; u += rr(r, 0.012, 0.03)) modal(x, sr, u, [[430, 0.004, 1], [900, 0.003, 0.6]], 0.12, r); return finish(x, sr, { fadeIn: 0.015, fadeOut: 0.05 }); }

// ---------- grains used by the beds ----------
function crackle(sr, r) { const x = buf(sr, 0.12); for (let i = r() < 0.7 ? 1 : ri(r, 2, 4), t = 0.0005; i--; t += rr(r, 0.004, 0.022)) burst(x, sr, r, t, { f: 1500 * Math.pow(7, r()), q: rr(r, 0.6, 2.2), at: 0.0001, d: 0.0007 * Math.pow(9, r()), a: rr(r, 0.4, 1) }); return finish(x, sr, { fadeIn: 0.0002, fadeOut: 0.004 }); }
function pop(sr, r) { const x = buf(sr, 0.4); burst(x, sr, r, 0.001, { f: 2400, q: 0.4, at: 0.0002, d: 0.003, a: 1 }); modal(x, sr, 0.001, [[rr(r, 380, 700), 0.009, 0.8], [rr(r, 900, 1500), 0.006, 0.6]], 0.8, r); grit(x, sr, r, 0.01, 0.22, ri(r, 6, 16), { lo: 2000, hi: 9000, d1: 0.002, a: 0.5, shape: HARD }); return finish(x, sr, { fadeIn: 0.0002 }); }
function drop(sr, r) { const x = buf(sr, 0.09), k = r(); burst(x, sr, r, 0.0005, { f: 1100 * Math.pow(5, r()), q: rr(r, 0.7, 1.6), at: 0.0003, d: rr(r, 0.0012, 0.0045), a: 1 }); if (k < 0.45) ping(x, sr, 0.001, rr(r, 260, 700), rr(r, 0.003, 0.007), 0.5, 0); if (k > 0.8) bubble(x, sr, 0.004, rr(r, 1300, 3200), 0.4, 0.2); return finish(x, sr, { fadeIn: 0.0003, fadeOut: 0.005 }); }
function dripRoof(sr, r) { const x = buf(sr, 0.12); burst(x, sr, r, 0.0005, { f: rr(r, 260, 620), q: 0.9, at: 0.001, d: rr(r, 0.004, 0.009), a: 1 }); ping(x, sr, 0.001, rr(r, 140, 260), 0.008, 0.4, 0); return finish(x, sr, { fadeOut: 0.008 }); }
function plip(sr, r) { const x = buf(sr, 0.16), f = 420 * Math.pow(6.5, Math.pow(r(), 1.3)); bubble(x, sr, 0.001, f, 1, rr(r, 0.08, 0.3)); if (r() < 0.45) bubble(x, sr, rr(r, 0.008, 0.035), f * rr(r, 1.1, 1.7), rr(r, 0.3, 0.7), 0.15); return finish(x, sr, { fadeOut: 0.01 }); }
function lap(sr, r) { const D = rr(r, 1.1, 1.9), x = buf(sr, D + 1.2); // a small wave runs up the mud, folds and drains back
  swish(x, sr, r, 0, D, 0.8, { f: 380, f2: 900, q: 0.4, ms: 30, depth: 0.55, peak: 0.45, sharp: 1.6 }); swish(x, sr, r, D * 0.25, D, 0.3, { f: 2300, f2: 1300, q: 0.4, ms: 9, depth: 0.85, peak: 0.35, sharp: 1.6 });
  for (let i = ri(r, 14, 30); i--;) bubble(x, sr, D * 0.35 + (D * 0.75) * Math.pow(r(), 1.3), 300 * Math.pow(6, r()), 0.2 * Math.pow(r(), 1.5), rr(r, 0.1, 0.3)); return finish(x, sr, { fadeIn: 0.08, fadeOut: 0.25 }); }

const S = (make, g, ref = 3, n = 6) => ({ make, g, ref, n });
/** levels: g is the linear gain of a sound with peak 0.9 before distance, reverb and the master */
export const FOLEY = {
  'step:grass': S(grass, 0.17, 3, 10), 'step:earth': S(earth, 0.2, 3, 10), 'step:stone': S(stoneStep, 0.2, 3, 10), 'step:snow': S(snow, 0.2, 3, 10), 'step:water': S(waterStep, 0.26, 4, 8), 'step:gravel': S(gravel, 0.21, 3, 10),
  stomp: S(stomp, 0.42, 6, 8), rustle: S(rustle, 0.2, 3), pick: S(pick, 0.26, 3), branch: S(branch, 0.42, 5), stone: S(stone, 0.55, 5), knap: S(knap, 0.62, 5, 8), grind: S(grind, 0.24, 3, 8), scrape: S(scrape, 0.24, 3), carve: S(carve, 0.5, 5, 8), chop: S(chop, 0.45, 6), haul: S(haul, 0.45, 8, 4), stoneSet: S(stoneSet, 0.75, 12, 3),
  bowDraw: S(bowDraw, 0.16, 2, 5), bow: S(bow, 0.4, 4), arrowFly: S(arrowFly, 0.16, 4, 5), arrowHit: S(arrowHit, 0.42, 5), spear: S(spear, 0.24, 3), butcher: S(butcher, 0.26, 3), bodyFall: S(bodyFall, 0.4, 5, 3), gallop: S(gallop, 0.42, 7, 4),
  drink: S(drink, 0.26, 2), pour: S(pour, 0.26, 3, 4), splash: S(splash, 0.45, 6, 4), eat: S(eat, 0.22, 2), kindle: S(kindle, 0.22, 2, 5), fireWhoosh: S(fireWhoosh, 0.36, 5, 4),
  breath: S(breath, 0.09, 1.5, 5), breathHard: S(breathHard, 0.16, 1.5, 6), heartbeat: S(heartbeat, 0.34, 1.5, 5), hurt: S(hurt, 0.42, 4, 5), rub: S(rub, 0.15, 2, 5), cloth: S(cloth, 0.13, 2),
};
export const ALIAS = { hands: 'rub', handsRub: 'rub', rubHands: 'rub', stones: 'stone', knock: 'stone', snap: 'branch', step: 'step:earth', 'step:dirt': 'step:earth', 'step:sand': 'step:earth', 'step:mud': 'step:water', 'step:rock': 'step:stone', shoot: 'bow', hit: 'arrowHit', foot: 'stomp', cut: 'butcher', fire: 'fireWhoosh', whoosh: 'spear' };
export const GRAINS = { crackle: S(crackle, 1, 3, 26), pop: S(pop, 1, 4, 6), drop: S(drop, 1, 3, 26), dripRoof: S(dripRoof, 1, 3, 10), plip: S(plip, 1, 3, 26), lap: S(lap, 1, 5, 7) };
