// Knapping: a swinging angle, then a held force. Four flakes come off a flint core.
import { ellipseSdf, PIG, stone, hide } from './stone.js';
import { t } from './strings.js';
import { Bits, glow, INK, tally } from './mini_kit.js';
const rad = Math.PI / 180;
export function knap(opts) {
  const W = 420, H = 330, e = ellipseSdf(W, H, 14, 2.25), core = stone({ w: W, h: H, seed: 21, bevel: 60, chip: 3, rough: .34, cell: 0, grain: .5, lift: 1.1, base: [98, 89, 80], sdf: (x, y) => Math.min(e(x, y), (y - 46 - x * .035) * .9), stain: null }), rim = stone({ w: W, h: H, seed: 21, bevel: 60, chip: 3, rough: 1.1, cell: 0, lift: 1.1, base: [214, 200, 170], sdf: (x, y) => Math.min(e(x, y), (y - 46 - x * .035) * .9) });
  const cortex = document.createElement('canvas'); cortex.width = W; cortex.height = H; { const c = cortex.getContext('2d'); c.drawImage(rim, 0, 0); c.globalCompositeOperation = 'destination-out'; const q = c.createRadialGradient(W * .47, H * .4, 60, W * .5, H * .46, 205); q.addColorStop(0, '#000'); q.addColorStop(.6, 'rgba(0,0,0,1)'); q.addColorStop(.8, 'rgba(0,0,0,.72)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H); }
  { const c = core.getContext('2d'); c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .55; [[104, 60, 150, 5], [176, 58, 190, 6], [250, 62, 165, 7], [318, 66, 140, 8], [142, 150, 120, 4], [226, 170, 120, 3], [296, 160, 110, 2]].forEach(([x, y, l, k]) => scar(c, x, y, l, 1.6, k)); c.restore(); }
  const skin = hide(560, 300, 7), ham = stone({ w: 96, h: 84, seed: 5, bevel: 30, chip: 2, rough: .7, cell: 0, base: [150, 138, 122], sdf: ellipseSdf(96, 84, 3, 2.3) }), bits = new Bits(), N = 4;
  const shots = Array.from({ length: N }, (_, i) => ({ x: -112 + i * 72, a: [34, 42, 28, 38][i] * (i % 2 ? 1 : 1) + (Math.random() - .5) * 8, w: 11 - i * 1.3, f: .66 + Math.random() * .14, sp: 1.35 + i * .16, scar: null })), res = [];
  let i = 0, ph = 'aim', at = 0, ang = 0, force = 0, anim = 0, shake = 0, fly = null;
  const S = { probe: () => ({ ph, ang, force, s: shots[i] }), title: t('m_knap'), how: t('m_knap_h'), hint: 'pressHold', touchHint: 'tapHold', done: false, score: 0,
    update(dt, inp) {
      const s = shots[i]; if (ph === 'aim') { at += dt * s.sp; ang = 36 + Math.sin(at * 1.9 - 1.2) * 38; if (inp.pressed) { ph = 'force'; force = 0; } }
      else if (ph === 'force') { force += dt * 1.05; if (inp.released || !inp.held || force > 1.12) { ph = 'hit'; anim = 0; } }
      else if (ph === 'hit') { const b = anim; anim += dt; if (b < .13 && anim >= .13) { const A = 1 - Math.min(1, Math.max(0, Math.abs(ang - s.a) - s.w * .6) / 24), F = 1 - Math.min(1, Math.max(0, Math.abs(force - s.f) - .06) / .32), q = Math.sqrt(A * F); res[i] = q; s.scar = q; shake = q; opts.onStrike?.(q); bits.burst(s.x, -104, q > .5 ? 14 : 26, { c: ['#d8cfbd', '#8b8278', '#efe6d2'], r: q > .5 ? 3.4 : 2.2, dir: .9, spread: 2.2 }); if (q > .28) fly = { x: s.x + 6, y: -60, r: 0, l: 40 + q * 105, t: 0 }; }
        if (anim > .85) { i++; ph = 'aim'; at = 0; if (i >= N) { i = N - 1; S.score = res.reduce((a, b) => a + b, 0) / N; S.done = true; ph = 'end'; } } }
      shake *= Math.exp(-dt * 9); if (fly) { fly.t += dt; if (fly.t > .9) fly = null; } S.dt = dt;
    },
    draw(g, V) {
      const s = shots[i], sx = V.calm ? 0 : Math.sin(V.t * 90) * shake * 4; glow(g, 0, 20, 420); g.drawImage(skin, -300, 24, 600, 262); g.save(); g.translate(sx, shake * 3);
      g.fillStyle = 'rgba(16,9,5,.42)'; g.beginPath(); g.ellipse(8, 176, 196, 40, 0, 0, 7); g.fill(); g.drawImage(core, -W / 2, -152); g.drawImage(cortex, -W / 2, -152);
      shots.forEach((q, k) => { if (q.scar != null) scar(g, q.x, -100, 40 + q.scar * 118, q.scar, k); }); g.restore();
      const px = s.x, py = -104; if (ph !== 'end') {
        const R = 148, A = (d) => -Math.PI / 2 - d * rad * 1; // angle measured from the vertical, leaning left
        g.lineCap = 'butt'; g.strokeStyle = 'rgba(20,13,8,.6)'; g.lineWidth = 24; g.beginPath(); g.arc(px, py, R, A(82), A(-10)); g.stroke(); g.strokeStyle = 'rgba(242,233,214,.22)'; g.lineWidth = 17; g.beginPath(); g.arc(px, py, R, A(81), A(-9)); g.stroke();
        g.strokeStyle = INK.ochre; g.lineWidth = 19; g.beginPath(); g.arc(px, py, R, A(s.a + s.w), A(s.a - s.w)); g.stroke();
        const a = A(ang), c = Math.cos(a), n = Math.sin(a), far = ph === 'force' ? 1 + force * .22 : ph === 'hit' ? Math.max(.16, 1.2 - anim * 9) + Math.max(0, anim - .16) * .7 : 1; const hx = px + c * R * far * .86, hy = py + n * R * far * .86;
        g.strokeStyle = 'rgba(20,13,8,.55)'; g.lineWidth = 6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + c * (R + 18), py + n * (R + 18)); g.stroke(); g.strokeStyle = INK.bone; g.lineWidth = 3; g.stroke();
        g.save(); g.translate(hx, hy); g.rotate(a + 1.57); g.drawImage(ham, -48, -44); g.restore(); g.fillStyle = INK.ochre; g.strokeStyle = INK.soot; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill(); g.stroke();
        // force: a vertical groove on the right, line = the right blow
        const bx = 268, by = 118, bh = 236, on = ph === 'force' || ph === 'hit'; g.globalAlpha = on ? 1 : .5; g.fillStyle = 'rgba(20,13,8,.66)'; rr(g, bx - 17, by - bh - 6, 34, bh + 12, 14); g.fill(); g.fillStyle = 'rgba(242,233,214,.16)'; rr(g, bx - 11, by - bh, 22, bh, 10); g.fill(); g.fillStyle = 'rgba(196,83,47,.55)'; g.fillRect(bx - 11, by - bh * (s.f + .08) / 1.12, 22, bh * .16 / 1.12); g.fillStyle = INK.yellow; const fh = Math.min(1, force / 1.12) * bh; if (on) { g.save(); rr(g, bx - 11, by - bh, 22, bh, 10); g.clip(); g.fillRect(bx - 11, by - fh, 22, fh); g.restore(); } g.fillStyle = INK.bone; g.fillRect(bx - 22, by - bh * s.f / 1.12 - 2, 44, 4); g.globalAlpha = 1;
      }
      if (fly) { g.save(); const k = fly.t / .9; g.translate(fly.x + k * 190, fly.y + k * k * 330 - k * 60); g.rotate(k * 3.4); g.globalAlpha = 1 - k * k; scar(g, 0, -fly.l / 2, fly.l, 1, 9, true); g.restore(); }
      bits.draw(g, S.dt || .016); tally(g, res, N, 0, 252);
    } }; return S;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
/** the mark a flake leaves: a long leaf with ripples; a bad blow only crushes the edge */
function scar(g, x, y, l, q, k, solo) {
  if (q < .28) { g.strokeStyle = 'rgba(236,228,210,.8)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(x + (i - 3) * 5, y); g.lineTo(x + (i - 3) * 8, y + 10 + (i * 7 % 12)); g.stroke(); } return; }
  const w = 17 + q * 13; g.save(); g.translate(x, y); g.rotate(solo ? 0 : -.05 + (k % 3) * .05); const p = () => { g.beginPath(); g.moveTo(-w * .32, 0); g.bezierCurveTo(-w * 1.15, l * .25, -w * .95, l * .72, w * .1, l); g.bezierCurveTo(w * 1.1, l * .7, w * 1.05, l * .22, w * .36, 0); g.closePath(); }; p(); const c = g.createLinearGradient(-w, 0, w, l * .3); c.addColorStop(0, '#2f2a27'); c.addColorStop(.45, '#6d655e'); c.addColorStop(.8, '#a69c8e'); c.addColorStop(1, '#5b534c'); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(232,223,205,.75)'; g.stroke(); g.clip(); g.lineWidth = 1.6; for (let i = 1; i < 7; i++) { g.strokeStyle = i % 2 ? 'rgba(235,228,212,.34)' : 'rgba(18,14,12,.4)'; g.beginPath(); g.arc(0, -4, i * l / 6.4, .5, 2.64); g.stroke(); } g.restore();
}
