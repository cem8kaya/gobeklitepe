// Winding a wet tendon or a cord: drag in circles round the joint. Slow hands leave it slack, hasty hands let it slip. Shared by hafting and lashing.
import { near, tension } from './hands.js';
import { INK } from './mini_kit.js';
const TAU = Math.PI * 2;
/** o: {turns, tier, cx, cy, r} in stage units; keyboard: hold Space or an arrow to speed up, let go to slow down */
export function winder({ turns = 6, tier = 0, cx = 0, cy = 0, r = 128, onTurn }) {
  let ang = -1.2, last = null, w = 0, prog = 0, dir = 0, good = 0, all = 0, idle = 0; const wraps = [];
  const W = { wraps, get p() { return Math.min(1, prog / turns); }, get done() { return prog >= turns; }, get state() { return all ? tension(w, tier) : -1; }, get speed() { return w; }, get score() { return all ? near(1 - good / all, .12 + tier * .04, .85) : 0; },
    probe: () => ({ ang, w, prog }),
    update(dt, inp) {
      if (W.done) return; let d = 0; if (inp.pointer) { if (inp.held) { const a = Math.atan2(inp.y - cy, inp.x - cx); if (last != null) { d = a - last; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; if (Math.abs(d) > 1.6) d = 0; } last = a; if (Math.hypot(inp.x - cx, inp.y - cy) < 22) d = 0; ang = a; } else last = null; w += (Math.abs(d) / TAU / dt - w) * Math.min(1, dt * 7); }
      else { last = null; const go = inp.held || !!inp.dir; w = Math.max(0, w + (go ? 1.35 : -1.7) * dt); w = Math.min(w, 2.9); d = w * TAU * dt; ang += d; }
      if (Math.abs(d) > .002 && !dir) dir = Math.sign(d); const f = d * (dir || 1) / TAU, was = Math.floor(prog); prog = Math.max(0, prog + f * (tension(w, tier) > 0 ? .55 : 1)); if (prog > 0) { all += dt; if (tension(w, tier) === 0) good += dt; else if (tension(w, tier) < 0) { idle += dt; } }
      while (wraps.length < Math.floor(prog)) wraps.push(tension(w, tier)); if (Math.floor(prog) > was) onTurn?.(Math.floor(prog), tension(w, tier)); if (prog < was) wraps.length = Math.floor(prog);
    },
    /** the free end: from the joint to the hand */
    draw(g, V, x0, y0) {
      if (W.done) return; const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r, s = W.state, sag = s < 0 ? 34 * (1 - Math.min(1, w / .6)) + 6 : 0, j = s > 0 && !V.calm ? Math.sin(V.t * 60) * 5 : 0; g.lineCap = 'round';
      g.strokeStyle = 'rgba(242,233,214,.16)'; g.lineWidth = 3; g.setLineDash([3, 13]); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.setLineDash([]);
      for (const [c, l] of [['rgba(24,15,9,.6)', 9], [s > 0 ? '#c9764f' : '#dcc79c', 5]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x) / 2 + j, (y0 + y) / 2 + sag + j, x, y); g.stroke(); }
      g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2); g.fillStyle = '#efe3c6'; g.strokeStyle = 'rgba(40,26,14,.8)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(-20, -7, 40, 14, 7); g.fill(); g.stroke(); g.strokeStyle = 'rgba(90,66,40,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-9, -3); g.lineTo(11, -2); g.moveTo(-12, 3); g.lineTo(5, 3); g.stroke(); g.restore(); // bone toggle in the hand
    },
    /** how taut: a small bow string under the work, straight when the pull is right */
    gauge(g, x, y) { const k = Math.min(1.3, w / 2.1), c = W.state === 0 ? INK.yellow : W.state > 0 ? INK.ochre : '#8b7b64'; g.fillStyle = 'rgba(20,13,8,.62)'; g.beginPath(); g.roundRect(x - 118, y - 13, 236, 26, 13); g.fill(); g.fillStyle = 'rgba(215,154,69,.3)'; g.beginPath(); g.roundRect(x - 110 + 220 * .23, y - 8, 220 * .55, 16, 8); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x - 110 + 220 * Math.min(1, k * .77), y, 10, 0, 7); g.fill(); g.strokeStyle = INK.soot; g.lineWidth = 2; g.stroke(); },
  }; return W;
}
