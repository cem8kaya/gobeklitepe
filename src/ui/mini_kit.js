// Small shared pieces for the hand-skill games.
export const INK = { bone: '#f2e9d6', dim: '#c3b496', ochre: '#c4532f', deep: '#8e2f17', yellow: '#d79a45', soot: '#1b140f' };
/** dust and chips */
export class Bits { constructor() { this.a = []; }
  burst(x, y, n, o = {}) { for (let i = 0; i < n; i++) { const an = (o.dir ?? -1.57) + (Math.random() - .5) * (o.spread ?? 2.4), sp = (o.speed ?? 190) * (.35 + Math.random()); this.a.push({ x, y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, r: (o.r ?? 3) * (.4 + Math.random()), l: 1, d: (o.life ?? .7) * (.6 + Math.random() * .7), c: Array.isArray(o.c) ? o.c[i % o.c.length] : o.c || '#e8dcc0', q: Math.random() * 6, gy: o.g ?? 620 }); } }
  draw(g, dt) { for (let i = this.a.length - 1; i >= 0; i--) { const p = this.a[i]; p.l -= dt / p.d; if (p.l <= 0) { this.a.splice(i, 1); continue; } p.vy += p.gy * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, p.l * 1.6); g.fillStyle = p.c; g.beginPath(); for (let k = 0; k < 5; k++) { const a = p.q + k * 1.256, r = p.r * (k % 2 ? .75 : 1.1); g.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } g.fill(); } g.globalAlpha = 1; } }
/** soft light behind the work, so it does not float in the dark */
export function glow(g, x, y, r, c = '196,150,92', a = .34) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
/** progress as a row of tally strokes under the work */
export function tally(g, list, total, x, y) { for (let i = 0; i < total; i++) { const px = x + (i - (total - 1) / 2) * 24, v = list[i]; g.strokeStyle = v == null ? 'rgba(242,233,214,.32)' : v > .75 ? INK.ochre : v > .4 ? INK.yellow : '#7c6c58'; g.lineWidth = v == null ? 4 : 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(px + 1, y - 11); g.lineTo(px - 1, y + 11); g.stroke(); } }
