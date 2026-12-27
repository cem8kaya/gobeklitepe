// Grinding on a saddle quern: keep pace with the shadow of the stone.
import { boxSdf, ellipseSdf, stone } from './stone.js';
import { t } from './strings.js';
import { Bits, glow, INK } from './mini_kit.js';
export function grind(opts) {
  const A = 168, T = 14.5, bed = stone({ w: 560, h: 210, seed: 31, bevel: 34, chip: 4, rough: 1.5, cell: .12, base: [112, 104, 98], sdf: ellipseSdf(560, 210, 8, 2.7) }), top = stone({ w: 178, h: 92, seed: 33, bevel: 34, chip: 2, rough: 1.2, cell: 0, base: [140, 130, 120], sdf: boxSdf(178, 92, 4, 40) }), bits = new Bits();
  let x = -A, v = 0, dir = 0, tm = 0, sum = 0, n = 0, flour = 0, lx = x, end = -1, near = 0; const ghost = (s) => -Math.cos(s * Math.PI / (1.12 - Math.min(.14, s * .012))) * A, grains = Array.from({ length: 90 }, (_, i) => [(Math.random() - .5) * 380, (Math.random() - .5) * 64, Math.random() * 3, i / 90]);
  const G = { title: t('m_grind'), how: t('m_grind_h'), hint: 'm_grind_k', touchHint: 'tapDrag', eatFirst: false, done: false, score: 0,
    update(dt, inp) {
      tm += dt; G.dt = dt; if (inp.pointer && inp.held) { x += (Math.max(-A, Math.min(A, inp.x)) - x) * Math.min(1, dt * 16); v = 0; } else { if (inp.left) dir = -1; else if (inp.right) dir = 1; else if (inp.pressed && !inp.pointer) dir = dir > 0 ? -1 : 1; else if (!inp.pointer && (dir === 0 || G.keyUsed)) dir = 0; if (inp.left || inp.right) G.keyUsed = true; v += (dir * 470 - v) * Math.min(1, dt * 11); x += v * dt; if (Math.abs(x) > A) { x = Math.sign(x) * A; v = 0; } }
      const d = Math.abs(x - ghost(tm)), q = 1 - Math.min(1, Math.max(0, d - 46) / 150); near += (q - near) * Math.min(1, dt * 6); if (tm > .8) { sum += q * dt; n += dt; } const mv = Math.abs(x - lx); lx = x; flour = Math.min(1, flour + mv * q / 4300); const e = Math.abs(x) > A - 12 ? Math.sign(x) : 0; if (e && e !== end) { end = e; if (tm > .4) { opts.onStrike?.(q); bits.burst(e * 232, 62, 9, { r: 2.6, c: ['#f3ead2', '#e0c98f'], speed: 90, g: 380 }); } } if (tm > T) { G.score = n ? sum / n : 0; G.done = true; }
    },
    draw(g, V) {
      glow(g, 0, 20, 440); g.fillStyle = 'rgba(12,7,4,.5)'; g.beginPath(); g.ellipse(8, 132, 286, 44, 0, 0, 7); g.fill(); g.drawImage(bed, -280, -64);
      for (const s of [-1, 1]) { const k = .3 + flour * .8, c = g.createRadialGradient(-12, -26, 3, 0, 0, 78); c.addColorStop(0, '#fbf4e0'); c.addColorStop(.62, '#dccba2'); c.addColorStop(.86, 'rgba(190,168,122,.75)'); c.addColorStop(1, 'rgba(190,168,122,0)'); g.save(); g.translate(s * 240, 118); g.scale(k, k * .42); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 78, 0, 7); g.fill(); g.restore(); }
      for (const [gx, gy, r, k] of grains) { const left = k > flour * .92; g.save(); g.translate(gx, 32 + gy); g.rotate(r); g.fillStyle = left ? '#d9a64f' : 'rgba(243,233,208,.5)'; g.beginPath(); g.ellipse(0, 0, left ? 5.4 : 3.4, left ? 2.5 : 2, 0, 0, 7); g.fill(); g.restore(); }
      const gx = G.done ? x : ghost(tm); g.globalAlpha = .9; g.strokeStyle = INK.ochre; g.lineWidth = 5; g.setLineDash([13, 10]); g.beginPath(); g.ellipse(gx, 18, 98, 54, 0, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; g.fillStyle = 'rgba(12,7,4,.42)'; g.beginPath(); g.ellipse(x + 8, 50, 92, 30, 0, 0, 7); g.fill(); g.drawImage(top, x - 89, -30 + (V.calm ? 0 : Math.sin(tm * 30) * Math.min(1, Math.abs(v) / 400))); bits.draw(g, G.dt || .016);
      const w = 300; g.fillStyle = 'rgba(20,13,8,.6)'; g.beginPath(); g.roundRect(-w / 2 - 5, 214, w + 10, 22, 11); g.fill(); g.fillStyle = near > .6 ? INK.ochre : INK.yellow; g.beginPath(); g.roundRect(-w / 2, 219, Math.max(12, w * Math.min(1, tm / T)), 12, 6); g.fill();
    } }; return G;
}
