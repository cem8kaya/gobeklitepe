// Finding the way by the land. Somebody told you what to look for: the shape of a hill and the side the sun stands on.
// You turn on the spot along a painted horizon and choose. Your own shadow on the ground always tells where the sun is.
import { clamp } from './dom.js';
import { bearingRounds, bearingScore, judge, markAt, norm, sunSide } from './bearing_data.js';
import { figurePath, strokePath } from './figures.js';
import { horizonText, lightAt } from './net.js';
import { portrait } from './portrait.js';
import { personOf } from './social.js';
import { canvas, hash, maskOf, PIG, pigment, rub } from './stone.js';
import { L, t } from './strings.js';

const U = 10, Q = 1.25, HZ = 74, SW = 400, SH = 250, ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), noise = (x, s) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i, s, 91) * (1 - k) + hash(i + 1, s, 91) * k; };
/** outline of a landmark: height at x 0..1 */
const FORM = {
  ridge: (x) => (54 * ss(.02, .16, x) * (1 - ss(.9, .99, x)) + 60 * bump(x, .6, .17) + 26 * bump(x, .3, .16) + 24 * bump(x, .87, .055)) * (1 - .34 * bump(x, .765, .05)), // a bull lying down, its head at the right end
  twin: (x) => 146 * bump(x, .29, .135) + 146 * bump(x, .71, .135), flat: (x) => 142 * ss(.12, .27, x) * (1 - ss(.73, .88, x)),
  notch: (x) => 136 * ss(.02, .2, x) * (1 - ss(.8, .98, x)) * (1 - .84 * clamp(1 - Math.abs(x - .5) / .085)) + 10 * bump(x, .36, .08), lonetree: (x) => 38 * bump(x, .5, .3),
};
let ART = null;
/** all pieces are rubbed once: five landmarks with light from both sides, two ranges of hills, grass */
function art() {
  if (ART) return ART; const mk = (w, h, col, dry, draw, seed = 4) => rub(maskOf(w * Q, h * Q, (g) => { g.scale(Q, Q); g.beginPath(); draw(g); g.fill(); }), Math.round(w * Q), Math.round(h * Q), col, dry, seed, 2.4), M = {};
  for (const id in FORM) { const N = 90, f = (i) => { const x = i / N; return Math.max(0, FORM[id](x) + (noise(x * 15, id.length) - .5) * 7 * ss(0, .12, x) * (1 - ss(.88, 1, x))); }, Y = Array.from({ length: N + 1 }, (_, i) => [i / N * SW, SH - 26 - f(i) + 20 * (1 - ss(0, .14, i / N) * (1 - ss(.86, 1, i / N)))]), body = (q) => { q.moveTo(0, SH - 5); Y.forEach(([x, y]) => q.lineTo(x, y)); q.lineTo(SW, SH - 5); q.closePath(); };
    // strokes along the slope that faces the light, hatching on the other one
    const slope = (dir) => (q) => { for (let i = 2; i < N - 1; i += 2) { const s = (Y[i + 1][1] - Y[i - 1][1]) * dir, d = SH - 26 - Y[i][1]; if (s > 1.1 && d > 12) { const [x, y] = Y[i], l = Math.min(d * .72, 74), k = dir * l * .34; strokePath(q, [[x, y + 5, 1.5], [x + k * .4, y + l * .5, 2.6], [x + k, y + l, .5]]); } } };
    const tree = id === 'lonetree'; M[id] = { body: mk(SW, SH, [128, 78, 44], .34, body, 3), crest: mk(SW, SH, [58, 36, 24], .3, (q) => { strokePath(q, Y.filter((_, i) => i % 3 === 0).map(([x, y]) => [x, y, SH - 26 - y > 5 ? 1.9 : .3])); if (tree) figurePath(q, 'tree', SW / 2 - 66, SH - 62 - 124, 1.32, 1, 1); }, 6), lit: [mk(SW, SH, [238, 206, 146], .3, slope(-1), 7), mk(SW, SH, [238, 206, 146], .3, slope(1), 7)], dark: [mk(SW, SH, [66, 40, 28], .35, slope(-1), 8), mk(SW, SH, [66, 40, 28], .35, slope(1), 8)] }; }
  const range = (w, h, n, amp, s) => (q) => { q.moveTo(0, h); for (let i = 0; i <= 120; i++) { const a = i / 120 * 6.2832; q.lineTo(i / 120 * w, h - 14 - amp * (.5 + .5 * (Math.sin(a * n + s) * .45 + Math.sin(a * (n * 2 + 1) + s * 2) * .3 + Math.sin(a * (n * 4 + 3) + s) * .16))); } q.lineTo(w, h); q.closePath(); };
  const tufts = (w, h, n, big) => (q) => { for (let i = 0; i < n; i++) { const x = 24 + hash(i, 1, 77) * (w - 48), y = h - 8 - hash(i, 2, 77) * h * .5, s = (.6 + hash(i, 3, 77) * .7) * big; for (let j = -2; j <= 2; j++) strokePath(q, [[x + j * 2.6 * s, y, 1.5 * s], [x + j * 5 * s, y - 13 * s, 1.1 * s], [x + j * 8.4 * s, y - (25 - Math.abs(j) * 4) * s, .4]]); } };
  return (ART = { M, far: mk(900, 130, [158, 128, 108], .3, range(900, 130, 3, 96, 1)), base: mk(1200, 70, [150, 98, 54], .35, range(1200, 70, 4, 34, 2)), grass: mk(630, 90, [116, 78, 34], .3, tufts(630, 90, 13, 1.1)), near: mk(720, 150, [54, 34, 22], .25, tufts(720, 150, 11, 2)) });
}

export function bearing(o, V, ui) {
  const A = art(), R = bearingRounds(o.rnd || Math.random), who = o.companion || o.who || 'v9', name = L(personOf(who).name), light = lightAt(o.hour ?? 9, o.season || 'spring'), sunY = -128 - 74 * Math.sin(light.up * Math.PI), face = portrait(who, { w: 220, crop: 'face', sign: false }), misses = [0, 0, 0];
  let i = 0, yaw = R[0].from, vel = 0, ph = 'look', tm = 0, noteT = 0, grab = null, fromYaw = 0, seen = -2, still = 0, byKey = !o.touch && !ui.touch, dark = .42, end = false;
  const clue = () => t('b_told', { w: name, c: `${horizonText(R[i].shape)} ${horizonText('sun_' + R[i].side)}` });
  const G = {
    title: t('m_bearing'), how: clue(), hint: 'm_bearing_k', touchHint: 'm_bearing_t', done: false, score: 0, note: '', say: '', start() { G.say = clue(); },
    probe: () => ({ ph, i, yaw, sun: R[i].sun, side: R[i].side, target: R[i].marks[R[i].target].a, marks: R[i].marks, misses: [...misses], shape: R[i].shape, t: tm }),
    choose(a) { const m = markAt(R[i], a), r = judge(R[i], m); ui.actions.sound?.(r === 'yes' ? 'pick' : 'stone'); if (r === 'yes') { G.note = t('b_yes'); return leave(); } if (r !== 'none') misses[i]++; if (misses[i] > 2) { G.note = t('b_show'); return leave(); } G.note = G.say = t({ none: 'b_none', shape: 'b_shapeNo', sun: 'b_sunNo' }[r]); noteT = 2.8; },
    update(dt, inp) {
      tm += dt; dark = Math.max(0, dark - dt * 2.2); if (noteT > 0 && (noteT -= dt) <= 0 && ph === 'look') G.note = ''; const T = R[i].marks[R[i].target].a;
      if (ph === 'walk') { const k = ss(0, 1, tm / .7); yaw = norm(fromYaw + norm(T - fromYaw) * k); if (tm > (V.calm ? .9 : 1.7)) { if (i >= R.length - 1) { G.score = bearingScore(misses); G.done = true; end = true; return; } i++; ph = 'look'; tm = 0; dark = 1; yaw = R[i].from; vel = 0; grab = null; seen = -2; G.note = ''; G.how = G.say = clue(); } return; }
      if (inp.pointer) byKey = false; else if (inp.dir || inp.pressed) byKey = true;
      if (inp.pointer && inp.held) { if (!grab) grab = { x: inp.x, y: inp.y, yaw, far: 0, t: 0, px: inp.x }; grab.t += dt; grab.far = Math.max(grab.far, Math.abs(inp.x - grab.x), Math.abs(inp.y - grab.y)); if (grab.far > 9) { yaw = norm(grab.yaw - (inp.x - grab.x) / U); vel = clamp(-(inp.x - grab.px) / U / Math.max(dt, .008), -160, 160) * .6 + vel * .4; } grab.px = inp.x; }
      else { if (grab) { const q = grab; grab = null; if (q.far <= 9 && q.t < .7) { vel = 0; return G.choose(norm(yaw + q.x / U)); } } const want = inp.dir === 'l' ? -78 : inp.dir === 'r' ? 78 : 0; vel += (want - vel) * Math.min(1, dt * (want ? 7 : 5)); if (Math.abs(vel) < .6 && !want) vel = 0; yaw = norm(yaw + vel * dt); }
      if (inp.pressed && !inp.pointer) return G.choose(yaw);
      still = Math.abs(vel) < 3 ? still + dt : 0; const m = markAt(R[i], yaw); if (still > .45 && m !== seen) { seen = m; const s = sunSide(R[i].sun, yaw); G.say = `${m < 0 ? t('b_none') : t('b_' + R[i].marks[m].id)}. ${t('b_sun_' + s)}`; }
    },
    draw(g) {
      const pxs = g.canvas.width / V.d / V.s, top = -V.cy / V.s, bot = g.canvas.height / V.d / V.s + top, w = pxs, x0 = -w / 2, zoom = ph === 'walk' && !V.calm ? 1 + .34 * ss(.1, 1, tm / 1.7) : 1, D = R[i], B = Math.min(bot, 460), c = light.c;
      const sky = g.createLinearGradient(0, Math.min(top, -330), 0, HZ); sky.addColorStop(0, 'rgb(158,146,122)'); sky.addColorStop(.55, 'rgb(212,194,158)'); sky.addColorStop(1, 'rgb(242,222,180)'); g.fillStyle = sky; g.fillRect(x0, top, w, HZ - top + 2);
      g.save(); g.translate(0, HZ); g.scale(zoom, zoom); g.translate(0, -HZ); const vis = w / 2 + 210, X = (a) => norm(a - yaw) * U;
      { const x = X(D.sun); if (Math.abs(x) < w / 2 + 260) { const q = g.createRadialGradient(x, sunY, 10, x, sunY, 230); q.addColorStop(0, 'rgba(255,238,190,.95)'); q.addColorStop(.3, 'rgba(252,214,150,.4)'); q.addColorStop(1, 'rgba(250,206,140,0)'); g.fillStyle = q; g.fillRect(x - 230, sunY - 230, 460, 460); g.drawImage(pigment('sun', 190, PIG.ochre, { dry: .25, grow: 2 }), x - 48, sunY - 48, 96, 96); } }
      const strip = (img, W, H, f, y, a = 1) => { let x = -(((yaw + 180) * U * f) % W) - Math.ceil(vis / W) * W; g.globalAlpha = a; for (; x < vis; x += W) if (x + W > -vis) g.drawImage(img, x, y, W + .6, H); g.globalAlpha = 1; };
      strip(A.far, 900, 130, .5, HZ - 116, .8); g.fillStyle = 'rgb(186,140,92)'; g.fillRect(-vis - 40, HZ + 2, vis * 2 + 80, 40); const gr = g.createLinearGradient(0, HZ - 6, 0, B); gr.addColorStop(0, 'rgb(158,106,60)'); gr.addColorStop(.1, 'rgb(202,156,92)'); gr.addColorStop(.36, 'rgb(182,132,74)'); gr.addColorStop(1, 'rgb(112,74,44)');
      for (const m of D.marks) { const x = X(m.a); if (Math.abs(x) > vis) continue; const S = A.M[m.id], l = norm(D.sun - m.a) > 0 ? 1 : 0, y = HZ + 26 - SH; for (const [im, a] of [[S.body, 1], [S.dark[1 - l], .75], [S.lit[l], .85], [S.crest, .9]]) { g.globalAlpha = a; g.drawImage(im, x - SW / 2, y, SW, SH); } g.globalAlpha = 1; }
      strip(A.base, 1200, 70, 1, HZ - 34); g.fillStyle = gr; g.fillRect(-vis - 40, HZ + 30, vis * 2 + 80, bot - HZ + 40); strip(A.grass, 630, 90, 1.2, HZ + 10, .8);
      // what is meant right now: dabs of lime under it
      const aim = byKey ? yaw : hover, m = ph === 'look' && aim != null ? markAt(D, aim) : ph === 'walk' ? D.target : -1; if (m >= 0) { const x = X(D.marks[m].a); g.fillStyle = '#fbf2da'; for (let k = -4; k <= 4; k++) { g.beginPath(); g.ellipse(x + k * 23, HZ + 52 - k * k * .9, 6.4, 4.2, 0, 0, 7); g.fill(); } }
      g.restore();
      // your shadow: always away from the sun
      { const r = (D.sun - yaw + 180) * Math.PI / 180, len = 130 + 90 * (1 - Math.sin(light.up * Math.PI)), fy = Math.min(bot - 74, 330), sx = Math.sin(r) * len, sy = -Math.cos(r) * len * .5; g.fillStyle = 'rgba(38,22,14,.62)'; g.beginPath(); const P = (k, side) => [sx * k + side * (Math.cos(r)), fy + sy * k + side * Math.sin(r) * .5]; for (const s of [-9, 9]) strokePath(g, [[...P(0, s), 6], [...P(.42, s * .7), 7]]); strokePath(g, [[...P(.4, 0), 12], [...P(.62, 0), 15], [...P(.78, 0), 11], [...P(.84, 0), 5]]); strokePath(g, [[...P(.95, 0), 10], [...P(1, 0), 10]]); g.fill(); }
      if (ph === 'walk') for (let k = 0; k < 9; k++) if (tm * 7.5 > k || V.calm) { const u = k / 9, y = Math.min(bot - 90, 310) * (1 - u) + (HZ + 62) * u, s = 1 - u * .72; g.fillStyle = 'rgba(134,42,22,.92)'; g.beginPath(); g.ellipse((k % 2 ? 13 : -13) * s, y, 6 * s, 11 * s, 0, 0, 7); g.fill(); }
      strip(A.near, 720, 150, 1.7, bot - 118, .9);
      if (byKey && ph === 'look') { g.fillStyle = '#fbf2da'; g.strokeStyle = 'rgba(30,18,12,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, HZ + 78); g.lineTo(15, HZ + 108); g.lineTo(-15, HZ + 108); g.closePath(); g.stroke(); g.fill(); }
      // the hour lies over everything
      g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${c})`; g.fillRect(x0, top, w, bot - top); g.globalCompositeOperation = 'source-over'; const vt = Math.max(60, -V.vh / 2 - top) * 1.7, v = g.createLinearGradient(0, top, 0, top + vt); v.addColorStop(0, 'rgba(20,12,8,.92)'); v.addColorStop(.5, 'rgba(20,12,8,.76)'); v.addColorStop(1, 'rgba(20,12,8,0)'); g.fillStyle = v; g.fillRect(x0, top, w, vt); const b = g.createLinearGradient(0, bot - 130, 0, bot); b.addColorStop(0, 'rgba(20,12,8,0)'); b.addColorStop(1, 'rgba(20,12,8,.88)'); g.fillStyle = b; g.fillRect(x0, bot - 130, w, 130);
      { const z = Math.min(118, w * .15), y = bot - z * face.height / face.width - 16; g.drawImage(face, x0 + 18, y, z, z * face.height / face.width); }
      for (let k = 0; k < 3; k++) { const x = x0 + 18 + Math.min(118, w * .15) + 30 + k * 27, y = bot - 78, on = k < i || (k === i && ph === 'walk') || end; g.globalAlpha = on ? 1 : .42; g.drawImage(pigment('foot', 44, on ? [236, 150, 100] : [242, 233, 214], { dry: .1, grow: 1 }), x - 12, y, 24, 24); } g.globalAlpha = 1;
      if (dark > 0) { g.fillStyle = `rgba(16,10,7,${dark * dark})`; g.fillRect(x0, top, w, bot - top); }
    },
  };
  let hover = null; const base = G.update; G.update = (dt, inp) => { hover = inp.pointer && !ui.touch ? norm(yaw + inp.x / U) : null; base(dt, inp); };
  function leave() { ph = 'walk'; tm = 0; fromYaw = yaw; vel = 0; noteT = 0; G.say = G.note; }
  return G;
}
