// Shared table for the two "look and choose" games: a child asks, you point. Pointer, 1-6, arrows + Space.
import { portrait } from './portrait.js';
import { FAMILY } from './style.js';
import { INK, tally } from './mini_kit.js';
/** def: {title, how, child, rounds:n, layout(V), round(i) -> {ask, opts:[{x,y,w,h,ok,harm}], draw(g,V,q), tell(k)->text}, onPick(ok)} */
export function quiz(def, V) {
  const res = [], q = { i: -1, sel: -1, ph: 'ask', t: 0, pick: -1, cur: null, all: 0 }; let was = '', L = null, lk = '';
  const next = () => { q.i++; if (q.i >= def.rounds) { S.done = true; S.score = Math.max(0, res.reduce((a, b) => a + b, 0) / def.rounds); return; } q.cur = def.round(q.i); q.ph = 'ask'; q.t = 0; q.pick = q.sel = -1; S.say = q.cur.ask; };
  const hit = (x, y) => { const o = q.cur.opts; let b = -1, bd = 1e9; o.forEach((r, k) => { const dx = Math.max(0, Math.abs(x - r.x) - r.w / 2), dy = Math.max(0, Math.abs(y - r.y) - r.h / 2), d = Math.hypot(dx, dy) + Math.hypot(x - r.x, y - r.y) * .01; if (dx < 6 && dy < 6 && d < bd) { bd = d; b = k; } }); return b; };
  const pick = (k) => { const o = q.cur.opts[k]; if (!o) return; q.pick = k; q.ph = 'tell'; q.t = 0; res[q.i] = o.ok ? 1 : o.harm ? -.3 : 0; S.say = q.said = q.cur.tell(k); def.onPick?.(o.ok); };
  const move = (dx, dy) => { const o = q.cur.opts; if (q.sel < 0) { q.sel = 0; return; } const a = o[q.sel]; let b = -1, bs = 1e9; o.forEach((r, k) => { const ex = (r.x - a.x) * dx + (r.y - a.y) * dy, off = Math.abs((r.x - a.x) * dy) + Math.abs((r.y - a.y) * dx); if (k === q.sel || ex < 8) return; const s = ex + off * 1.9; if (s < bs) { bs = s; b = k; } }); if (b >= 0) q.sel = b; };
  const wrap = (g, s, w) => { const out = ['']; for (const x of s.split(' ')) { const l = out[out.length - 1], n = l ? l + ' ' + x : x; if (l && g.measureText(n).width > w) out.push(x); else out[out.length - 1] = n; } return out; };
  const S = { title: def.title, how: def.how, hint: 'keyPick', touchHint: 'tapPick', done: false, score: 0, say: '', q, res, probe: () => ({ ...q, results: res }),
    update(dt, inp) {
      q.t += dt; q.all += dt; if (!q.cur) return; if (q.ph === 'ask') { if (inp.pointer !== false && (inp.moved || inp.pressed)) { const k = hit(inp.x, inp.y); q.sel = k; } const d = inp.dir || ''; if (d && d !== was) move(d === 'l' ? -1 : d === 'r' ? 1 : 0, d === 'u' ? -1 : d === 'd' ? 1 : 0); was = d; if (inp.digit && inp.digit <= q.cur.opts.length) pick(inp.digit - 1); else if (inp.pressed && q.sel >= 0 && q.t > .12) pick(q.sel); }
      else { was = inp.dir || ''; const ok = q.cur.opts[q.pick].ok; if (q.t > (ok ? 1.25 : 2.7) || (q.t > .4 && (inp.pressed || inp.digit))) next(); }
    },
    draw(g, W) {
      const k = [W.vw, W.vh].map(Math.round).join(); if (k !== lk) { lk = k; const had = !!L; L = def.layout(W); if (had && q.i >= 0 && !S.done) { const p = q.pick; q.cur = def.round(q.i, true); q.pick = p; } } if (q.i < 0) next(); const c = q.cur; if (!c) return; c.draw(g, W, q);
      const fs = Math.max(27, 17 / W.s), f = L.face, wmax = L.askW - f - 18; g.font = `${fs}px ${FAMILY}`; g.textBaseline = 'middle'; g.textAlign = 'left'; const tx = q.ph === 'tell' ? q.said : c.ask, ln = wrap(g, tx, wmax), w = Math.max(...ln.map((l) => g.measureText(l).width)), x0 = -(w + f + 14) / 2; g.drawImage(portrait(def.child, { w: Math.min(220, Math.round(f * 2)), crop: 'face', mood: q.ph === 'tell' ? (c.opts[q.pick].ok ? 'generous' : c.opts[q.pick].harm ? 'refuse' : 'little') : 'fair', sign: false }), x0, L.askY - f / 2, f, f * 64 / 56); g.fillStyle = q.ph === 'tell' && !c.opts[q.pick].ok ? '#f0b184' : INK.bone; ln.forEach((l, i) => g.fillText(l, x0 + f + 14, L.askY + 3 + (i - (ln.length - 1) / 2) * fs * 1.18)); tally(g, res.map((r) => Math.max(0, r)), def.rounds, 0, L.tallyY);
    } }; return S;
}
export const LAY = (V) => { const tall = V.vh > V.vw * 1.12, f = tall ? 74 : Math.max(50, Math.min(64, 40 / V.s)); return { tall, face: f, askY: tall ? -V.vh / 2 + 52 : -248, askW: Math.min(V.vw - 24, 900), tallyY: tall ? V.vh / 2 - 18 : 266 }; };
