// Picking seed at the grinding stone: ears of wild einkorn pass over the hide one by one; keep the full ones, leave the others.
import { hash, hide } from './stone.js';
import { clamp } from './dom.js';
import { t } from './strings.js';
import { FAMILY } from './style.js';
import { Bits, glow, INK, tally } from './mini_kit.js';
import { EARS, sortRounds, sortScore } from './sort_data.js';
const C = { straw: '#e2bd6c', pale: '#f1d896', deep: '#a9782f', stem: '#b99a55', hole: '#3c2614', husk: '#cdb27a' }, TIME = 4.6;

/** one ear, tip up, about 250 units tall, base at the origin */
function drawEar(g, e) {
  const R = (i) => hash(e.seed, i, 5), n = e.n, H = 205, gone = e.kind === 'broken' ? 3 + Math.floor(R(1) * 3) : 0; g.lineCap = 'round';
  g.strokeStyle = C.stem; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 96); g.quadraticCurveTo(e.lean * 40, 44, 0, 0); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -H * (1 - gone / n) + 4); g.stroke();
  const fat = e.kind === 'thin' ? .42 : 1, top = n - gone;
  for (let k = 0; k < top; k++) { const y = -k / n * H; for (const m of [-1, 1]) { g.strokeStyle = 'rgba(150,112,48,.85)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(m * 8, y - 14); g.quadraticCurveTo(m * 15, y - 62, m * (13 + 3 * R(k * 3 + m + 9)), y - 118 - 10 * R(k + 40)); g.stroke(); } }
  for (let k = 0; k < top; k++) { const y = -k / n * H, sc = 1 - .28 * (k / n); for (const m of [-1, 1]) {
    const w = 11.5 * fat * sc, l = 31 * sc, eaten = e.kind === 'moth' && R(k * 7 + (m > 0 ? 3 : 0) + 60) < .5; g.save(); g.translate(m * 7 * sc, y - 4); g.rotate(m * (.3 + .06 * R(k + 80))); g.fillStyle = e.kind === 'thin' ? C.husk : k % 2 ? C.pale : C.straw; g.strokeStyle = C.deep; g.lineWidth = 1.7;
    g.beginPath(); g.moveTo(0, 4); g.bezierCurveTo(-w, -l * .2, -w * .9, -l * .72, 0, -l); g.bezierCurveTo(w * .9, -l * .72, w, -l * .2, 0, 4); g.fill(); g.stroke(); if (fat > .6) { g.strokeStyle = 'rgba(255,246,214,.7)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-w * .28, -l * .2); g.lineTo(-w * .22, -l * .66); g.stroke(); }
    if (eaten) { g.fillStyle = C.hole; g.beginPath(); g.ellipse(w * .1, -l * .42, 3.6, 4.6, .4, 0, 7); g.fill(); } g.restore(); } }
}
export function sort(opts, V, ui) {
  const ears = opts.set || sortRounds(opts.rnd), kept = [], marks = [], bits = new Bits(); let i = 0, left = TIME, out = null, was = '', skin = null, said = '', saidT = 0;
  const S = { title: t('m_sort'), how: t('m_sort_h'), hint: 'm_sort_k', touchHint: 'm_sort_t', done: false, score: 0, say: '', get i() { return i; }, ears, kept,
    choose(keep) { if (out || i >= EARS) return; const e = ears[i], ok = keep === (e.kind === 'full'); kept[i] = keep; marks[i] = ok ? 1 : keep ? .1 : .5; out = { dir: keep ? 1 : -1, t: 0, ok }; said = ok && keep ? '' : t('s_' + e.kind); saidT = ok ? .7 : 1.5; S.say = t('s_' + e.kind); ui.actions?.sound?.(keep ? 'pick' : 'rustle'); if (e.kind === 'broken') bits.burst(0, -20, 9, { c: [C.straw, C.deep], speed: 120, r: 4 }); },
    update(dt, inp) {
      saidT -= dt; if (out) { out.t += dt * 3.1; if (out.t >= 1) { out = null; i++; left = TIME; if (i >= EARS) { S.done = true; S.score = sortScore(ears, kept); } } was = inp.dir || ''; return; }
      const d = inp.dir || ''; if (d !== was && (d === 'r' || d === 'l')) S.choose(d === 'r'); else if (inp.pressed) S.choose(inp.pointer === false ? true : inp.x > 0); else if ((left -= dt) <= 0) S.choose(false); was = d;
    },
    draw(g, W) {
      if (!skin) skin = hide(620, 470, 31); glow(g, 0, 0, 430); g.drawImage(skin, -310, -236, 620, 470); const fs = Math.max(20, 15 / W.s);
      // the bag on the right, the heap on the left
      const side = (x, label, on) => { g.save(); g.translate(x, 60); g.fillStyle = on ? 'rgba(196,83,47,.34)' : 'rgba(34,24,17,.28)'; g.beginPath(); g.ellipse(0, 0, 92, 58, 0, 0, 7); g.fill(); g.fillStyle = INK.soot; g.font = `${fs}px ${FAMILY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, 82); g.restore(); };
      side(204, t('m_sort_keep'), out?.dir > 0); side(-204, t('m_sort_leave'), out?.dir < 0); const heap = (x, on) => { let n = 0; for (let k = 0; k < i; k++) if (kept[k] === on) { g.save(); g.translate(x + (hash(k, 1, 7) - .5) * 70, 66 - n * 3); g.rotate((hash(k, 2, 7) - .5) * 1.4 + 1.5); g.scale(.36, .36); drawEar(g, ears[k]); g.restore(); n++; } }; heap(204, true); heap(-204, false);
      if (i < EARS) { const k = out ? clamp(out.t) : 0, e = k * k * (3 - 2 * k); g.save(); g.translate(out ? out.dir * 204 * e : 0, 62 + 14 * e - Math.sin(e * Math.PI) * 60); g.rotate(ears[i].lean + (W.calm ? 0 : Math.sin(W.t * 1.6) * .03) + (out ? out.dir * e * 1.2 : 0)); const s = 1 - .6 * e; g.scale(s, s); drawEar(g, ears[i]); g.restore(); }
      if (!out && i < EARS) { const f = clamp(left / TIME); g.fillStyle = 'rgba(66,48,32,.3)'; g.fillRect(-90, 178, 180, 7); g.fillStyle = f < .3 ? INK.ochre : INK.deep; g.fillRect(-90, 178, 180 * f, 7); }
      if (saidT > 0 && said) { g.font = `${fs}px ${FAMILY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(said).width + 28; g.fillStyle = 'rgba(34,24,17,.84)'; g.beginPath(); g.roundRect(-w / 2, -222, w, fs * 1.6, 8); g.fill(); g.fillStyle = INK.bone; g.fillText(said, 0, -222 + fs * .82); }
      bits.draw(g, 1 / 60); tally(g, marks, EARS, 0, 220);
    } };
  return S;
}
