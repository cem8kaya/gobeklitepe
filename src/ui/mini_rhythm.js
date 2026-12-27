// Moving together: the circle dance (footprints come round the ring) and hauling (the rope goes taut). Visual beat only.
import { PIG, pigment, stone, boxSdf, maskOf, blur } from './stone.js';
import { L, t } from './strings.js';
import { Bits, glow, INK, tally } from './mini_kit.js';
const LIT = [214, 122, 72], FAR = [150, 84, 52], ME = [244, 214, 160];
export function rhythm(opts) {
  const haul = opts.mode === 'haul', raise = haul && /dik(il|i)/i.test(opts.title?.tr || '') && /dik$/i.test(opts.title.tr), beats = [], res = [], bits = new Bits(); { let b = 2.3; const n = haul ? 11 : 16; for (let i = 0; i < n; i++) { beats.push({ t: b, v: null, rang: false }); b += haul ? 1.32 : i > 8 && i % 4 === 1 ? .62 : 1.02; } }
  const total = beats.length, last = beats[total - 1].t; let tm = 0, step = 0, pull = 0, moved = 0, flash = 0, miss = 0;
  const T = haul ? (() => { const w = 300, hh = 118, m = maskOf(w, hh, (g) => { g.beginPath(); g.rect(4, 30, 220, 60); g.rect(206, 5, 88, 108); g.fill(); }), d = blur(m.slice(), w, hh, 5, 2); return stone({ w, h: hh, seed: 14, bevel: 10, chip: 3, rough: .9, sdf: (x, y) => { const i = (Math.min(hh - 1, y | 0)) * w + Math.min(w - 1, x | 0); return (d[i] - .5) * 26; } }); })() : null;
  const G = { title: L(opts.title) || t(haul ? 'm_haul' : 'm_rhythm'), how: t(haul ? 'm_haul_h' : 'm_rhythm_h'), done: false, score: 0,
    update(dt, inp) {
      tm += dt; G.dt = dt; pull = Math.max(0, pull - dt * 1.9); flash = Math.max(0, flash - dt * 2.6); miss = Math.max(0, miss - dt * 3);
      if (inp.pressed) { let b = null, bd = .42; for (const q of beats) if (q.v == null && Math.abs(q.t - tm) < bd) { bd = Math.abs(q.t - tm); b = q; } if (b) { b.v = bd < .11 ? 1 : 1 - (bd - .11) / .31 * .9; res.push(b.v); flash = b.v; pull = 1; moved += b.v / total; bits.burst(haul ? -70 : 0, haul ? 96 : 186, 6 + b.v * 9 | 0, { c: ['#d8b98a', '#a98357'], speed: 120, r: 3, spread: 2.8 }); } else miss = 1; }
      for (let i = 0; i < total; i++) { const b = beats[i]; if (!b.rang && tm >= b.t) { b.rang = true; step++; opts.onBeat?.(i, { hit: b.v != null }); } if (b.v == null && tm > b.t + .42) { b.v = 0; res.push(0); } }
      if (tm > last + 1) { G.score = beats.reduce((a, b) => a + (b.v || 0), 0) / total; G.done = true; }
    },
    draw(g, V) {
      const fl = V.calm ? 1 : .93 + .07 * Math.sin(V.t * 11) * Math.sin(V.t * 6.3); if (haul) return drawHaul(g, V, fl); const rx = 268, ry = 132, cy = 20; glow(g, 0, cy - 30, 470 * fl, '226,132,58', .42);
      g.strokeStyle = 'rgba(214,160,104,.32)'; g.lineWidth = 30; g.beginPath(); g.ellipse(0, cy + 14, rx, ry, 0, 0, 7); g.stroke();
      const fire = () => { const s = 118 * fl; g.drawImage(pigment('flame', 220, [226, 128, 52], { dry: .3 }), -s / 2, cy - 136 - (s - 118) / 2, s, s); g.drawImage(pigment('flame', 120, [250, 214, 132], { dry: .1 }), -27, cy - 78, 54, 54); for (let i = 0; i < 5; i++) { g.fillStyle = '#3a2a1e'; g.beginPath(); g.ellipse(-46 + i * 23, cy - 19 + Math.sin(i * 1.05) * 9, 15, 9, 0, 0, 7); g.fill(); } };
      const N = 11, spin = V.t * .1, P = []; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + spin; if (Math.abs(((a - Math.PI / 2) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI) < .4) continue; P.push([a, i]); } P.sort((p, q) => Math.sin(p[0]) - Math.sin(q[0])); let fired = false;
      for (const [a, i] of P) { const s = Math.sin(a); if (!fired && s > 0) { fire(); fired = true; } const k = .8 + s * .22, z = 118 * k, hop = V.calm ? 0 : Math.max(0, 1 - (tm - (beats[Math.max(0, step - 1)]?.t || 0)) * 3.4) * 10; g.drawImage(pigment((i + step) % 2 ? 'dancerA' : 'dancerB', 200, s < 0 ? FAR : LIT, { dry: .35 }), Math.cos(a) * rx - z / 2, cy + s * ry - z + 14 - (step ? hop : 0), z, z); } if (!fired) fire();
      // the stone in front and the footprints on their way to it
      const mx = 0, my = cy + ry + 16; g.fillStyle = `rgba(242,226,190,${.2 + flash * .6})`; g.beginPath(); g.ellipse(mx, my, 52 + flash * 8, 21 + flash * 3, 0, 0, 7); g.fill(); g.strokeStyle = miss > .1 ? INK.yellow : INK.bone; g.lineWidth = 4; g.stroke();
      const nx = beats.find((b) => b.v == null); for (const b of beats) { const d = b.t - tm; if (b.v != null || d > 2.5 || d < -.42) continue; const a = Math.PI / 2 + d * .68, x = Math.cos(a) * rx * 1.12, y = cy + 16 + Math.sin(a) * ry; g.save(); g.globalAlpha = Math.min(1, (2.5 - d) * 2) * (d < 0 ? 1 + d * 2.2 : 1); g.translate(x, y); g.scale(1, .62); g.rotate(-1.57 + (a - Math.PI / 2)); const z = b === nx ? 62 : 48; g.drawImage(pigment('foot', 128, b === nx ? [246, 196, 128] : [206, 112, 70], { dry: .15, flip: beats.indexOf(b) % 2 ? -1 : 1 }), -z / 2, -z / 2, z, z); g.restore(); }
      const j = V.calm ? 0 : pull * 20, me = 126; g.drawImage(pigment(res.length % 2 ? 'dancerA' : 'dancerB', 300, ME, { dry: .2 }), -me / 2, my - me + 4 - j, me, me); bits.draw(g, G.dt || .016); tally(g, res, total, 0, 252);
    } };
  function drawHaul(g, V, fl) {
    glow(g, -40, 20, 500, '206,150,92', .36); const gy = 118, nb = beats.find((b) => b.v == null) || beats[total - 1], d = nb.t - tm, taut = Math.max(0, 1 - Math.abs(d) / .55), sag = (1 - taut) * 58 + 4, dx = (moved - .5) * 70; g.fillStyle = '#4a3626'; g.beginPath(); g.moveTo(-470, gy + 24); for (let i = 0; i <= 20; i++) g.lineTo(-470 + i * 47, gy + 22 + Math.sin(i * 1.9) * 4); g.lineTo(470, 190); g.lineTo(-470, 190); g.fill();
    let ax, ay; if (raise) { const a = -Math.min(1, moved * 1.12) * 1.5 - .06; g.fillStyle = '#2a1d14'; g.fillRect(-296, gy + 16, 86, 40); g.save(); g.translate(-268, gy + 26); g.rotate(a); g.drawImage(T, 0, -90, 300, 118); g.restore(); ax = -268 + Math.cos(a) * 262 + Math.sin(a) * 40; ay = gy + 26 + Math.sin(a) * 262 - Math.cos(a) * 40; }
    else { g.fillStyle = '#6b4527'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(-430 + i * 52, gy + 16, 9, 9, 0, 0, 7); g.fill(); } g.fillStyle = '#7f5633'; g.beginPath(); g.roundRect(-398 + dx, gy - 8, 330, 16, 8); g.fill(); g.drawImage(T, -384 + dx, gy - 114); ax = -78 + dx; ay = gy - 24; }
    const hx = 24 + dx * .7, hy = gy - 62; for (const [w, c] of [[11, 'rgba(18,12,8,.6)'], [7, '#c79f64']]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + hx) / 2, (ay + hy) / 2 + sag, hx, hy); g.lineTo(hx + 372, hy - 4); g.stroke(); }
    for (let i = 0; i < 5; i++) { const lean = (.12 + pull * .22 + taut * .1) * (V.calm ? .6 : 1), z = 140; g.save(); g.translate(hx + 36 + i * 74, gy + 22); g.rotate(lean); g.drawImage(puller(i === 0 ? ME : LIT), -z / 2, -z + 6, z, z); g.restore(); }
    const mx = (ax + hx) / 2, my = (ay + hy) / 2 + sag * .5; if (d < 1.1 && d > -.2) { g.strokeStyle = taut > .7 ? INK.ochre : INK.bone; g.lineWidth = 5; g.beginPath(); g.arc(mx, my, 20 + Math.max(0, d) * 62, 0, 7); g.stroke(); } g.fillStyle = flash > .1 ? INK.ochre : miss > .1 ? INK.yellow : INK.bone; g.beginPath(); g.arc(mx, my, 9 + flash * 7, 0, 7); g.fill(); bits.draw(g, G.dt || .016); tally(g, res, total, 0, 240);
  }
  return G;
}
const PULL = [[[64, 16, 7]], [[60, 23, 4], [54, 31, 5.6]], [[54, 30, 7.6], [46, 42, 6.6], [40, 55, 7]], [[52, 31, 4], [38, 42, 3], [24, 46, 2.6]], [[55, 34, 4], [44, 46, 3], [30, 47, 2.6]], [[43, 57, 5.6], [58, 68, 4], [66, 84, 3], [74, 93, 2.6], [80, 92, 1.8]], [[37, 57, 5.6], [40, 74, 4], [32, 88, 3], [28, 95, 2.4], [36, 96, 1.8]]];
const pc = {}; import { strokePath } from './figures.js'; import { rub } from './stone.js';
function puller(c) { return (pc[c] ||= rub(maskOf(260, 260, (g) => { g.beginPath(); for (const s of PULL) strokePath(g, s, 0, 0, 2.6); g.fill(); }), 260, 260, c, .3)); }
