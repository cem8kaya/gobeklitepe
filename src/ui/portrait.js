// Painted portraits: a head and shoulders rubbed on a limestone tablet with ochre, soot, yellow earth and lime.
// Everything comes from a few traits (age, sex, hair, beard, wear), so a face can also change its expression.
import { polyPath, strokePath } from './figures.js';
import { canvas, hash, maskOf, PIG, pigment, rub, tablet } from './stone.js';
import { VILLAGER_DEFS } from '../people/villagers.js';
import { RESIDENTS } from '../data/network.js';
import { lookOf } from '../people/looks.js';
import { kin } from '../data/kin.js';
import { lang } from './strings.js';

/** what a role holds up beside the head */
export const ROLE_SIGN = { hunter: 'bow', forager: 'basket', carver: 'hammer', hideworker: 'hideSign', grinder: 'quern', storyteller: 'moon', firekeeper: 'flame', child: 'feather' };
const SKIN = [178, 104, 68], SHADE = [122, 48, 28], LINE = [44, 30, 22], WHITE = [240, 230, 208], GREY = [134, 122, 106];
const CLOTH = [[150, 104, 58], [176, 132, 74], [128, 84, 50], [188, 150, 96]];
export function traitsOf(id, gen = lang.gen || 1) {
  const d = VILLAGER_DEFS.find((v) => v.id === id) || RESIDENTS.find((v) => v.id === id) || { id, role: 'child', age: 'adult', sex: 'm' }, l = lookOf(id, gen) || {}, K = kin(id, gen), turn = d.role === 'child' && /^v/.test(id) ? gen - 1 : K.turn, n = turn * 7 + (+String(id).slice(1) || 1) + ({ k: 14, s: 31, c: 46 }[String(id)[0]] || 0);
  return { id, n, gen: turn + '.' + K.age, grey: d.age === 'adult' && gen > 1 ? K.age * .36 : 0, role: d.role, age: d.age, sex: d.sex, hair: l.hair || (d.sex === 'f' ? 'braid' : 'short'), beard: d.sex === 'm' && d.age !== 'child' ? l.beard ?? .5 : 0, necklace: !!l.necklace, band: !!l.band, pelt: !!l.pelt, paint: l.paint || null, top: l.top || 'tunic', sign: id === 'v12' ? 'lizard' : ROLE_SIGN[d.role] || 'hand' };
}
export const CROP = { bust: [0, 0, 100, 124], face: [22, 13, 78, 77] };
// how a mood moves the face: brow height/slant (left, right), eyes, look aside, mouth curve, width, skew
const MOOD = {
  calm: { b: [0, 0], s: [0, 0], c: 1.1, w: 5 }, empty: { b: [.5, .5], s: [0, 0], c: .3, w: 4.6 }, refuse: { b: [1.7, 1.7], s: [1.7, 1.7], c: -2.4, w: 4.8, lid: .5, look: -1.4 },
  little: { b: [-2.2, 1], s: [-.4, 1], c: -.6, w: 4.6, skew: 1.3, look: 1.2 }, fair: { b: [-.6, -.6], s: [-.5, -.5], c: 2.5, w: 5.8 }, generous: { b: [-2.2, -2.2], s: [-.9, -.9], c: 3.6, w: 7, open: 1, shut: 1 },
};
const cache = new Map();
/** -> canvas. o: {w, crop:'bust'|'face', mood, ground:true, sign:true} */
export function portrait(who, o = {}) {
  const T = typeof who === 'string' ? traitsOf(who, o.gen) : who, w = Math.round(o.w || 200), key = [T.id, T.gen, w, o.crop, o.mood, o.ground, o.sign].join(); if (cache.has(key)) return cache.get(key);
  if (cache.size > 160) cache.clear(); const c = paint(T, w, o); cache.set(key, c); return c;
}
function paint(T, W, { crop = 'bust', mood = 'calm', ground = true, sign = true }) {
  const B = CROP[crop] || CROP.bust, k = W / (B[2] - B[0]), H = Math.round(k * (B[3] - B[1])), c = canvas(W, H), g = c.getContext('2d'), M = MOOD[mood] || MOOD.calm; let n = T.n * 5 + 1;
  if (ground) g.drawImage(tablet(W, H, T.n + 2, { r: Math.max(8, W * .06), chip: W > 130 ? 2.6 : 1.8 }), 0, 0);
  const min = .62 / k; // thin lines never get thinner than a hair
  const lay = (col, draw, o = {}) => { const m = maskOf(W, H, (q) => { q.scale(k, k); q.translate(-B[0], -B[1]); q.beginPath(); draw(q); q.fill(); if (o.cut) { q.globalCompositeOperation = 'destination-out'; q.beginPath(); o.cut(q); q.fill(); } if (o.clip) { q.globalCompositeOperation = 'destination-in'; q.beginPath(); o.clip(q); q.fill(); } }); g.globalAlpha = o.a ?? 1; g.drawImage(rub(m, W, H, col, o.dry ?? .4, n++, Math.min(1.5, k * .55)), 0, 0); g.globalAlpha = 1; };
  const P = (q, pts) => polyPath(q, pts, 0, 0, 1), S = (q, ...pts) => strokePath(q, pts.map(([x, y, r]) => [x, y, Math.max(min, r)])), dot = (q, x, y, r) => { q.moveTo(x + r, y); q.arc(x, y, r, 0, 7); }, ell = (q, x, y, a, b, rot = 0) => { q.moveTo(x + a * Math.cos(rot), y + a * Math.sin(rot)); q.ellipse(x, y, a, b, rot, 0, 7); };
  const kid = T.age === 'child', old = T.age === 'elder', fem = T.sex === 'f', R = (i) => hash(T.n, i, 31), tn = T.n % 2 ? 1 : -1, tx = tn * 1.7; // a slight turn of the head
  const cx = 50, cy = kid ? 54 : old ? 48 : 45, rx = kid ? 16 : fem ? 14.6 : 15.6, ry = kid ? 17.6 : fem ? 20 : 21, sy = kid ? 95 : old ? 90 : 86, sw = kid ? 25 : fem ? 31 : old ? 34 : 38, eye = cy + (kid ? 3 : 1), nose = cy + ry * .47, mouth = cy + ry * .68;
  const jaw = kid ? .9 : fem ? .72 : old ? .74 : .86, face = [[cx, cy - ry], [cx + rx * .72, cy - ry * .8], [cx + rx, cy - ry * .2], [cx + rx * .97, cy + ry * .3], [cx + rx * jaw * .82, cy + ry * .78], [cx + rx * .3, cy + ry * 1.03], [cx - rx * .3, cy + ry * 1.03], [cx - rx * jaw * .82, cy + ry * .78], [cx - rx * .97, cy + ry * .3], [cx - rx, cy - ry * .2], [cx - rx * .72, cy - ry * .8]];
  const body = [[cx - 9, sy - 12], [cx - sw * .6, sy - 5], [cx - sw * .95, sy + 4], [cx - sw * 1.06, sy + 22], [cx - sw * 1.1, 134], [cx + sw * 1.1, 134], [cx + sw * 1.06, sy + 22], [cx + sw * .95, sy + 4], [cx + sw * .6, sy - 5], [cx + 9, sy - 12]];
  const hairCol = old ? GREY : T.grey ? LINE.map((v, i) => Math.round(v + (GREY[i] - v) * T.grey)) : LINE, cloth = CLOTH[T.n % 4], side = -tn; // the sign stands on the side the face is turned from
  // breath of sprayed yellow earth around the head, as around the hand prints in caves
  lay(PIG.yellow, (q) => { for (let i = 0; i < 260; i++) { const a = R(i) * 6.283, r = 1 + Math.pow(R(i + 400), 1.7) * .62; dot(q, cx + Math.cos(a) * (rx + 7) * r, cy + Math.sin(a) * (ry + 6) * r, .5 + R(i + 800) * 1.3); } }, { a: .34, dry: .5, clip: (q) => q.rect(7, 7, 86, 110) });
  if (sign) { const z = T.sign === 'bow' ? 40 : 29, x = side > 0 ? 94 - z : 6, y = T.sign === 'bow' ? 9 : 10; g.drawImage(pigment(T.sign, Math.max(24, z * k), PIG.ochre, { dry: .3, flip: side > 0 ? 1 : -1 }), (x - B[0]) * k, (y - B[1]) * k, z * k, z * k); }
  // hair that falls behind the neck
  if (['long', 'braids', 'braid'].includes(T.hair)) lay(hairCol, (q) => { P(q, [[cx - rx - 2, cy - 6], [cx - rx - 3.4, cy + 14], [cx - rx + (T.hair === 'long' ? -4 : 2), sy - 2], [cx, sy + 1], [cx + rx - (T.hair === 'long' ? -4 : 2), sy - 2], [cx + rx + 3.4, cy + 14], [cx + rx + 2, cy - 6]]); }, { dry: .3 });
  // clothes: scraped hide, wrap, neckline
  const deep = T.top === 'vneck' ? 13 : T.top === 'wrap' ? 17 : 5; lay(cloth, (q) => P(q, body), { dry: .55, clip: (q) => q.rect(4, 0, 92, 119.5) });
  lay(SHADE, (q) => { P(q, [[cx + side * -sw * .2, sy + 16], [cx + side * -sw * .5, sy + 4], [cx + side * -sw * .98, sy + 3], [cx + side * -sw * 1.16, 134], [cx + side * -sw * .3, 134]]); }, { a: .26, dry: .6, clip: (q) => q.rect(4, 0, 92, 119.5) });
  lay(SKIN, (q) => { P(q, [[cx - 6.6, cy + ry * .6], [cx - 7, sy - 8], [cx - 13, sy - 4], [cx - (T.top === 'wrap' ? 12 : 8), sy + deep * .5], [cx, sy + deep], [cx + 8, sy + deep * .5], [cx + 13, sy - 4], [cx + 7, sy - 8], [cx + 6.6, cy + ry * .6]]); if (T.top === 'wrap') P(q, [[cx + 6, sy - 7], [cx + sw * .62, sy - 5], [cx + sw * 1.02, sy + 6], [cx + sw * 1.1, sy + 30], [cx + sw * .74, sy + 28], [cx, sy + 16]]); }, { dry: .3, clip: (q) => q.rect(4, 0, 92, 119.5) });
  lay(SHADE, (q) => { P(q, [[cx - 7, cy + ry * .86], [cx + 7, cy + ry * .86], [cx + 6.6, cy + ry + 5], [cx, cy + ry + 8], [cx - 6.6, cy + ry + 5]]); }, { a: .5, dry: .4 }); // shadow under the chin
  lay(LINE, (q) => { // neckline, seams, stitches, fringe
    if (T.top === 'wrap') { S(q, [cx - 13, sy - 5, .9], [cx + 1, sy + 17, 1.1], [cx + sw * .74, sy + 29, .9], [cx + sw * .98, sy + 32, .6]); for (let i = 0; i < 6; i++) { const u = i / 5; S(q, [cx - 11 + u * 24, sy - 1 + u * 24, .5], [cx - 14.4 + u * 24, sy + 1.6 + u * 24, .3]); } }
    else { S(q, [cx - 13, sy - 5, .8], [cx - 8, sy + deep * .5, 1], [cx, sy + deep + .8, 1.1], [cx + 8, sy + deep * .5, 1], [cx + 13, sy - 5, .8]); for (let i = -2; i <= 2; i++) S(q, [cx + i * 4.6, sy + deep * (1 - Math.abs(i) * .24) + 3, .55], [cx + i * 5, sy + deep * (1 - Math.abs(i) * .24) + 6.4, .4]); }
    for (const s of [-1, 1]) if (!(T.top === 'wrap' && s > 0)) S(q, [cx + s * sw * .72, sy + 8, .4], [cx + s * sw * .8, sy + 22, .7], [cx + s * sw * .78, 122, .5]);
    if (T.pelt) for (let i = 0; i < 16; i++) { const x = cx - sw * .84 + R(i + 60) * sw * .66, y = sy + 5 + R(i + 80) * 26; S(q, [x, y, .6], [x - 1.4, y + 4.4, .25]); }
  }, { a: .8, dry: .25, clip: (q) => q.rect(4, 0, 92, 119.5) });
  // head
  lay(SKIN, (q) => { P(q, face); for (const s of [-1, 1]) ell(q, cx + s * (rx + .3) - tx * .3, eye + 3, 2.3, 4, s * -.15); }, { dry: .22 });
  lay(SHADE, (q) => { const s = -tn; P(q, [[cx + s * rx * .55, cy - ry * .7], [cx + s * rx * 1.02, cy - ry * .3], [cx + s * rx * 1.02, cy + ry * .34], [cx + s * rx * .5, cy + ry * 1.02], [cx + s * rx * .42, cy + ry * .5], [cx + s * rx * .72, cy + ry * .1]]); }, { a: old ? .42 : .32, dry: .45, clip: (q) => P(q, face) });
  if (!old) lay(PIG.ochre, (q) => { for (const s of [-1, 1]) ell(q, cx + tx + s * rx * .56, nose - .6, 3.4, 2.4); }, { a: kid || fem ? .36 : .2, dry: .5 });
  // beard
  if (T.beard > .3) { const L = 2 + T.beard * 13; lay(hairCol, (q) => { P(q, [[cx - rx * 1.0, cy + ry * .12], [cx - rx * .98, cy + ry * .5], [cx - rx * .72, cy + ry * .95], [cx - rx * .34, cy + ry + L * .8], [cx + tx * .6, cy + ry + L], [cx + rx * .34, cy + ry + L * .8], [cx + rx * .72, cy + ry * .95], [cx + rx * .98, cy + ry * .5], [cx + rx * 1.0, cy + ry * .12], [cx + rx * .78, cy + ry * .42], [cx + rx * .44, cy + ry * .5], [cx + tx, cy + ry * .53], [cx - rx * .44, cy + ry * .5], [cx - rx * .78, cy + ry * .42]]); }, { dry: .3, cut: (q) => { ell(q, cx + tx, mouth + .4 + M.c * .2, M.w * .86, M.open ? 3 : 1.7); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4.4; S(q, [cx + tx + u * rx * .62, mouth + 5 + Math.abs(u), .32], [cx + tx + u * rx * .5, cy + ry + L * (.8 - Math.abs(u) * .55), .22]); } } }); }
  else if (T.beard > .1) lay(LINE, (q) => { P(q, [[cx - rx, cy + ry * .3], [cx - rx * .7, cy + ry * .62], [cx + tx - 5, cy + ry * .56], [cx + tx + 5, cy + ry * .56], [cx + rx * .7, cy + ry * .62], [cx + rx, cy + ry * .3], [cx + rx * .8, cy + ry], [cx, cy + ry * 1.05], [cx - rx * .8, cy + ry]]); }, { a: .3, dry: .8, clip: (q) => P(q, face), cut: (q) => ell(q, cx + tx, mouth + .6, 4.6, 2) });
  // eyes
  const ex = kid ? 6.7 : 6.3, es = kid ? 1.18 : 1; const E = [-1, 1].map((s) => [cx + tx + s * ex - (s === -tn ? tx * .35 : 0), eye]);
  lay(SHADE, (q) => { for (const [x, y] of E) ell(q, x, y - .3, 4.3 * es, 3.1 * es); }, { a: .38, dry: .3 });
  if (!M.shut) { lay(WHITE, (q) => { for (const [x, y] of E) P(q, [[x - 3.7 * es, y + .3], [x - 1.4, y - 1.6 * es], [x + 1.4, y - 1.6 * es], [x + 3.7 * es, y + .3], [x + 1.4, y + 1.9 * es], [x - 1.4, y + 1.9 * es]]); }, { dry: .05 }); lay([26, 18, 14], (q) => { for (const [x, y] of E) dot(q, x + tn * .4 + (M.look || 0) * .8, y + .05, (kid ? 2.05 : 1.8)); }, { dry: 0 }); }
  lay(LINE, (q) => {
    E.forEach(([x, y], i) => { const s = i ? 1 : -1; if (M.shut) S(q, [x - 3.6, y + 1.2, .5], [x, y - 1.3, 1], [x + 3.6, y + 1.2, .5]); else { const ld = (M.lid || 0) * 1.5; S(q, [x - 4 * es, y + .5 + ld * .4, .45], [x - 1.4, y - 1.55 * es + ld, .9], [x + 1.4, y - 1.55 * es + ld, .9], [x + 4 * es, y + .5 + ld * .4, .45]); S(q, [x - 2.4, y + 2.1 * es, .25], [x + 2.4, y + 2.1 * es, .25]); }
      const by = y - (kid ? 6.4 : 5.6) + M.b[i], sl = M.s[i], w = fem || kid ? .75 : 1.15; S(q, [x - s * 3.8, by + sl + .4, w * .9], [x, by - .7, w], [x + s * 4.4, by - sl * .7 + .8, w * .45]); });
    const s = tn, nx = cx + tx * 1.6; S(q, [nx - s * 1.9, eye - 1.6, .35], [nx + s * .5, nose - 4, .5], [nx + s * (kid ? 1.5 : 2.3), nose - .8, .8], [nx + s * .4, nose + .9, .85], [nx - s * 2.2, nose + .1, .5]);
    const my = mouth + (kid ? 0 : .3), w = M.w * (kid ? .86 : 1), sk = M.skew || 0; if (M.open) P(q, [[cx + tx - w, my - 1.4], [cx + tx, my - .4], [cx + tx + w, my - 1.4], [cx + tx + w * .55, my + 2.8], [cx + tx, my + 4], [cx + tx - w * .55, my + 2.8]]); else S(q, [cx + tx - w, my - M.c * .5 + sk, .45], [cx + tx - w * .4, my + M.c * .32 + sk * .3, .75], [cx + tx + w * .4, my + M.c * .32 - sk * .3, .75], [cx + tx + w, my - M.c * .5 - sk, .45]);
    if (old) for (const s2 of [-1, 1]) { S(q, [cx + tx + s2 * 4.6, nose - .4, .3], [cx + tx + s2 * 7, mouth - 1, .42], [cx + tx + s2 * 6.6, mouth + 2.6, .25]); S(q, [cx + tx + s2 * 11, eye - .8, .25], [cx + tx + s2 * 13, eye - 2, .25]); S(q, [cx + tx + s2 * 11, eye + 1, .25], [cx + tx + s2 * 13, eye + 1.8, .25]); }
    if (old) for (const y of [-11, -13.6]) S(q, [cx + tx - 7, eye + y + .6, .25], [cx + tx, eye + y - .4, .4], [cx + tx + 7, eye + y + .6, .25]);
  }, { dry: .06 });
  if (M.open) lay(WHITE, (q) => { P(q, [[cx + tx - M.w * .72, mouth - .5], [cx + tx, mouth + .4], [cx + tx + M.w * .72, mouth - .5], [cx + tx + M.w * .5, mouth + 1], [cx + tx, mouth + 1.7], [cx + tx - M.w * .5, mouth + 1]]); }, { dry: 0 }); else lay(PIG.ochre, (q) => ell(q, cx + tx, mouth + 1.9 + M.c * .3, 3.1, 1.15), { a: .72, dry: .2 });
  // hair over the brow
  const top = cy - ry, line = old && T.hair === 'thin' ? -2 : kid ? 7.6 : 6.4; const cap = (q) => P(q, [[cx, top - 3.4], [cx + rx * .8, top - .4], [cx + rx * 1.16, cy - ry * .44], [cx + rx * 1.16, cy + (fem || T.hair === 'long' ? 4 : -2)], [cx + rx * .93, cy + (fem || T.hair === 'long' ? 3 : -4)], [cx + rx * .84, cy - ry * .42], [cx + rx * .4, top + line], [cx + tn * 2.4, top + line - 1.6], [cx - rx * .4, top + line], [cx - rx * .84, cy - ry * .42], [cx - rx * .93, cy + (fem || T.hair === 'long' ? 3 : -4)], [cx - rx * 1.16, cy + (fem || T.hair === 'long' ? 4 : -2)], [cx - rx * 1.16, cy - ry * .44], [cx - rx * .8, top - .4]]);
  if (T.hair === 'thin') lay(hairCol, (q) => { for (const s of [-1, 1]) P(q, [[cx + s * rx * .74, cy - ry * .74], [cx + s * rx * 1.2, cy - ry * .4], [cx + s * rx * 1.2, cy + 5], [cx + s * rx * .96, cy + 3], [cx + s * rx * .9, cy - ry * .3]]); for (let i = 0; i < 6; i++) S(q, [cx - 9 + i * 3.4, top + 1.4 + Math.abs(i - 2.5) * .5, .45], [cx - 6 + i * 3.6, top - .6 + Math.abs(i - 2) * .6, .3]); }, { dry: .25 });
  else {
    lay(hairCol, (q) => { cap(q); if (T.hair === 'bun') { ell(q, cx + side * 3, top - 5.4, 7.4, 6.2); } }, { dry: .2 });
    lay(old ? WHITE : [128, 92, 64], (q) => { for (let i = 0; i < 11; i++) { const u = (i - 5) / 5.4; S(q, [cx + tn * 1.8 + u * 4, top - 1.6 + Math.abs(u) * 1.4, .28], [cx + tn * 1.4 + u * rx * .8, top + 3 + Math.abs(u) * 4.6, .36], [cx + u * rx * 1.06, cy - ry * .48 + Math.abs(u) * 5, .22]); } if (T.hair === 'bun') for (let i = -1; i < 2; i++) S(q, [cx + side * 3 - 5, top - 6 + i * 2.4, .3], [cx + side * 3 + 5, top - 5 + i * 2.4, .3]); }, { a: old ? .55 : .6, dry: .5, clip: (q) => { cap(q); ell(q, cx + side * 3, top - 5.4, 7.4, 6.2); } });
  }
  const braid = (s) => { const x0 = cx + s * (rx + 1.6), y0 = cy + 10, len = kid ? 6 : 8; lay(hairCol, (q) => { for (let i = 0; i < len; i++) { const y = y0 + i * 4.5, x = x0 + s * Math.sin(i * .35) * 3.4; ell(q, x - 1.1, y, 2.7 - i * .1, 3.3, .55); ell(q, x + 1.1, y + 1.7, 2.7 - i * .1, 3.3, -.55); } }, { dry: .15, cut: (q) => { for (let i = 0; i < len; i++) { const y = y0 + i * 4.5, x = x0 + s * Math.sin(i * .35) * 3.4; S(q, [x - 3, y - 2.2, .28], [x + .4, y + 1.6, .34]); S(q, [x + 3, y - .4, .28], [x - .2, y + 3.6, .3]); } } }); lay(PIG.ochre, (q) => { const y = y0 + len * 4.5 + 1, x = x0 + s * Math.sin(len * .35) * 3.4; ell(q, x, y - .6, 2.6, 1.5); }, { dry: .1 }); lay(hairCol, (q) => { const y = y0 + len * 4.5 + 1, x = x0 + s * Math.sin(len * .35) * 3.4; P(q, [[x - 1.6, y], [x + 1.6, y], [x + 1.9, y + 5], [x, y + 7], [x - 1.9, y + 5]]); }, { dry: .2 }); };
  if (T.hair === 'braid') braid(-side); if (T.hair === 'braids') { braid(-1); braid(1); }
  // band, paint, beads
  if (T.band) { lay(PIG.ochre, (q) => S(q, [cx - rx * 1.08, cy - ry * .38, 1.5], [cx - rx * .5, top + line + .4, 1.7], [cx + rx * .5, top + line + .4, 1.7], [cx + rx * 1.08, cy - ry * .38, 1.5]), { dry: .15 }); lay(WHITE, (q) => { for (let i = -2; i <= 2; i++) dot(q, cx + i * 4.4, top + line + .5 + Math.abs(i) * .34, .8); }, { dry: 0 }); }
  if (T.paint) lay([152, 44, 22], (q) => { if (T.paint === 'cheeks') for (const s of [-1, 1]) for (const d of [0, 2.8]) S(q, [cx + tx + s * 6, nose - 2.4 + d, .7], [cx + tx + s * 11.6, nose - 4.4 + d, .5]); else if (T.paint === 'brow') for (const d of [-2.6, 0, 2.6]) dot(q, cx + tx + d, eye - 9 - (d ? 0 : 1), .95); else for (const d of [-2, 0, 2]) S(q, [cx + tx + d, mouth + 4.4, .55], [cx + tx + d, cy + ry * .98, .4]); }, { dry: .05 });
  if (T.necklace || fem) { const r = T.role === 'storyteller' ? 9 : 6.6, N = 13; lay(LINE, (q) => { for (let i = 0; i < N; i++) { const a = .18 + i / (N - 1) * 2.78; dot(q, cx - Math.cos(a) * 11.6, sy - 5 + Math.sin(a) * r, 1.65); } }, { a: .8, dry: .1 }); for (const m of [0, 1]) lay(m ? PIG.ochre : WHITE, (q) => { for (let i = m; i < N; i += 2) { const a = .18 + i / (N - 1) * 2.78; dot(q, cx - Math.cos(a) * 11.6, sy - 5 + Math.sin(a) * r, 1.25); } }, { dry: .05 }); }
  return c;
}
