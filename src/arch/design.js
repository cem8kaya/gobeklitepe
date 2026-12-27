// The player's own relief: one compact format, drawn the same way by the editor preview and by the 3D relief baker.
// design = { v: 1, items: [ ['s', motifId, x, y, size, rotDeg, flip0/1],          stamp of a known figure (100-unit figure scaled to `size`)
//                           ['b', width, x, y, x, y, ...],                        raised stroke
//                           ['l', width, x, y, ...],                              engraved line
//                           ['e', width, x, y, ...] ] }                           rubbed out again (raised + engraved)
// Coordinates: DESIGN_W x DESIGN_H units, origin top left, integers. The face is the broad side of the pillar shaft.
import { MOTIFS } from './motifs.js';
export const DESIGN_W = 100, DESIGN_H = 220, DESIGN_MAX = 60, DESIGN_POINTS = 1600;
const stroke = (g, w, p, op) => { g.save(); g.globalCompositeOperation = op; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); if (p.length < 4) g.lineTo(p[0] + 0.01, p[1]); else { for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); g.lineTo(p[p.length - 2], p[p.length - 1]); } g.stroke(); g.restore(); };
/** pen = Pen (two canvases: raised area `f`, engraved lines `c`); ox, oy = top left in px, k = px per unit */
export function drawDesign(pen, design, ox, oy, k) {
  for (const it of design?.items || []) {
    if (it[0] === 's') { const [, id, x, y, size, rot, flip] = it; if (MOTIFS[id]) pen.at(ox + x * k, oy + y * k, size / 100 * k, MOTIFS[id], { rot: (rot || 0) * Math.PI / 180, flip: !!flip }); continue; }
    const p = it.slice(2); for (const g of [pen.f, pen.c]) { g.save(); g.translate(ox, oy); g.scale(k, k); if (it[0] === 'b' ? g === pen.f : it[0] === 'l' ? g === pen.c : true) stroke(g, it[1], p, it[0] === 'e' ? 'destination-out' : 'source-over'); g.restore(); }
  }
}
/** returns a safe copy (known ids, numbers in range, limited length) or null when there is nothing on it */
export function cleanDesign(d) {
  const out = [], N = (v, a, b) => Math.round(Math.min(b, Math.max(a, +v || 0)) * 10) / 10; let pts = 0;
  for (const it of Array.isArray(d?.items) ? d.items : []) { if (!Array.isArray(it) || out.length >= DESIGN_MAX) continue;
    if (it[0] === 's' && Object.hasOwn(MOTIFS, it[1])) out.push(['s', it[1], N(it[2], 0, DESIGN_W), N(it[3], 0, DESIGN_H), N(it[4], 12, 160), N(it[5], -180, 180), it[6] ? 1 : 0]);
    else if (['b', 'l', 'e'].includes(it[0]) && it.length >= 4) { const p = it.slice(2, 2 + 2 * Math.min((it.length - 2) >> 1, DESIGN_POINTS - pts)); if (p.length < 2) continue; pts += p.length / 2; out.push([it[0], N(it[1], 0.6, 24), ...p.map((v, i) => N(v, 0, i % 2 ? DESIGN_H : DESIGN_W))]); } }
  return out.some((i) => i[0] !== 'e') ? { v: 1, items: out } : null;
}
