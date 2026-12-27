// What the interface knows about the road and the other places: rules read defensively, texts, the lie of the land, light. No DOM.
import { EVENT, REGION, RESIDENTS, SITE_GOODS, SITE_IDS, SITE_RITES, TIE_TIERS, tieOf } from '../data/network.js';
import { ITEMS } from '../data/items.js';
import { sunTimes } from '../core/astro.js';
import { phaseAt } from '../game/clock.js';
import * as Content from '../data/content.js';
import { L, low, num, pick, t } from './strings.js';
import { EVENT_SAY, HORIZON_SAY, PLACE_SAY, SITE_CASE } from './strings_journey.js';
import { personOf, siteName, siteOf } from './social.js';

export { EVENT, REGION, SITE_IDS, TIE_TIERS };
const call = (game, f, ...a) => { try { return typeof game?.[f] === 'function' ? game[f](...a) : undefined; } catch (e) { console.error(e); return undefined; } };
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), any = (a) => (Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a), low1 = (s) => low(s.charAt(0)) + s.slice(1);
/** any {tr,en}, list of them, or function of nothing useful -> text */
const say = (o) => L(any(o));
// ---------------------------------------------------------------- places
export const PLACE_SIGN = { home: 'tpillar', karahantepe: 'faceSign', sayburc: 'leopard', cakmaktepe: 'skullSign' };
export const nameTo = (id) => (SITE_CASE[id] ? pick(SITE_CASE[id][0]) : siteName(id)), nameFrom = (id) => (SITE_CASE[id] ? pick(SITE_CASE[id][1]) : siteName(id));
const DIRS = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
/** the side of the sky a place lies on, seen from another */
export function dirOf(to, from = 'home') { const a = REGION[from] || REGION.home, b = REGION[to]; if (!b) return ''; return 'dir_' + DIRS[(Math.round(Math.atan2(b.z - a.z, b.x - a.x) / (Math.PI / 4)) + 8) % 8]; }
export const hoursTo = (to, from = 'home') => REGION[to]?.hours || REGION[from]?.hours || 8;
export function tieView(game, site) { const r = call(game, 'tie', site), value = cl(+(r?.value ?? game?.state?.network?.ties?.[site] ?? 0) || 0, 0, 100), tier = cl(r?.tier ?? tieOf(value), 0, TIE_TIERS.length - 1); return { value, tier, name: L(TIE_TIERS[tier]), next: tier < TIE_TIERS.length - 1 ? L(TIE_TIERS[tier + 1]) : null }; }
/** 0..4: four notches, one per tier; the first is on its way from the very first visit */
export function tieFill(v) { const k = tieOf(v), lo = TIE_TIERS[k].min, hi = TIE_TIERS[k + 1]?.min ?? 100; return Math.min(4, k + cl((v - lo) / (hi - lo))); }
export function placesView(game) {
  const list = call(game, 'places') || [], N = game?.state?.network || {}, here = siteOf(game);
  return SITE_IDS.map((id) => { const p = list.find((x) => x.id === id) || {}; return { id, name: siteName(id), sign: PLACE_SIGN[id], tie: tieView(game, id), visited: +(p.visited ?? N.visited?.[id] ?? 0) || 0, hours: p.hours ?? hoursTo(id), dir: dirOf(id), here: here === id, likes: SITE_GOODS[id].likes.filter((i) => ITEMS[i]), stock: Object.keys(SITE_GOODS[id].stock).filter((i) => ITEMS[i]), learned: Object.values(SITE_RITES).filter((r) => r.site === id && N.learned?.includes(r.learn)).map((r) => r.learn), met: RESIDENTS.filter((r) => r.site === id && (game?.state?.community?.rel?.[r.id] || 0) > 0) }; });
}
const PT = (id) => Content.PLACE_TEXT?.[id] || {};
export const placeLine = (id) => say(PT(id).line) || pick(PLACE_SAY[id] || PLACE_SAY.home);
/** the sentence under the name when you arrive. info: what journeyArrive said */
export function arriveLine(to, info) { return (info && !info.first && to !== 'home' && say(PT(to).back)) || say(PT(to).arrive) || say(info?.welcome) || placeLine(to); }
// ---------------------------------------------------------------- setting out
export function statusOf(game, to, companion = null) {
  const s = game?.state || {}, r = call(game, 'journeyStatus', to, { companion }), from = siteOf(game), hours = r?.hours ?? hoursTo(to, from), h1 = (s.hour || 6) + hours, two = (x) => (x && Number.isFinite(+x.need) ? { need: +x.need, have: +x.have || 0, ok: (+x.have || 0) >= +x.need } : null);
  return { ok: !!r && r.ok !== false, reason: L(r?.reason) || (r ? '' : t('cannotNow')), hours, arrival: r?.arrival || { day: (s.day || 1) + Math.floor(h1 / 24), hour: h1 % 24 }, food: two(r?.food), water: two(r?.water), night: !!r?.night, load: { ok: r?.load?.ok ?? (s.load || 0) <= (s.cap || 1e9), slow: (r?.load?.slow || 1) > 1.08 }, companions: (r?.companions || []).map((c) => c?.id || c).filter((id) => personOf(id).house) };
}
// ---------------------------------------------------------------- events on the way
const JT = (id) => Content.JOURNEY_TEXT?.[id] || {};
export const eventText = (id) => { const j = JT(id), f = EVENT_SAY[id]; return { title: say(j.title) || (f ? pick(f.t) : id), text: say(j.text) || (f ? pick(f.x) : '') }; };
export const choiceText = (id, c) => { const j = JT(id).choices?.[c], f = EVENT_SAY[id]?.c?.[c]; return say(j?.label) || (f ? pick(f) : t('next')); };
export const outcomeText = (id, c, outcome) => { const j = JT(id).choices?.[c] || {}; return (outcome === 'bad' ? say(j.bad) || say(j.good) && t('j_bad') : say(outcome === 'good' ? j.good : j.plain || j.good)) || t(outcome === 'bad' ? 'j_bad' : 'j_good'); };
export const EVENT_SIGN = { bearing: 'eye', spring: 'drop', wolf: 'wolf', herd: 'gazelleGraze', rain: 'rain', heat: 'sun', snow: 'snow', travellers: 'walkerA', flint: 'flintSign', obsidian: 'flintSign', sorefoot: 'foot', fruit: 'leaf', camp: 'hearth', flood: 'waves', night: 'moon' };
/** what a choice asks for: [{id, n, use}] and its time in hours */
export function choiceCost(id, c) { const x = EVENT[id]?.choices?.find((q) => q.id === c) || {}, out = []; for (const i in x.need || {}) if (!x.use?.[i]) out.push({ id: i, n: x.need[i], use: false }); for (const i in x.use || {}) out.push({ id: i, n: x.use[i], use: true }); return { items: out.filter((o) => ITEMS[o.id]), hours: x.h || 0 }; }
/** a clue for the way-finding game */
export const horizonText = (id) => say(Content.JOURNEY_TEXT?.horizon?.[id]) || pick(HORIZON_SAY[id] || HORIZON_SAY.ridge);
/** a line for a stretch without an event: leg[season][phase], leg[phase], leg[season] or a plain list */
export function legLine(season, hour, seed = 0) {
  const g = Content.JOURNEY_TEXT?.leg, ph = phaseAt(((hour % 24) + 24) % 24), night = ph === 'night' || ph === 'evening' && hour > 20, look = [g?.[season]?.[ph], night && (g?.[season]?.night || g?.night || g?.dark), (ph === 'dawn' || ph === 'evening' || seed % 2) && g?.[ph], g?.[season], g?.[ph], g?.any, g];
  const text = (o) => { if (!o) return ''; if (Array.isArray(o)) return L(o[Math.abs(seed) % (o.length || 1)]); return typeof o.tr === 'string' ? L(o) : Array.isArray(o.tr) ? L({ tr: o.tr[seed % o.tr.length], en: o.en?.[seed % o.en.length] }) : ''; };
  for (const o of look) { const x = text(o); if (x) return x; } return t(night ? 'j_walkNight' : 'j_walkDay');
}
export const timeText = (h) => (h < .95 ? t('j_minutes', { m: Math.max(5, Math.round(h * 12) * 5) }) : Math.abs(h - 1) < .06 ? t('j_hour1') : t('j_hours', { h: num(Math.round(h * 10) / 10) }));
/** "3. gün, öğleden sonra" */
export const whenText = (day, hour) => `${t('dayN', { n: day })}, ${low1(t(phaseAt(((hour % 24) + 24) % 24)))}`;
// ---------------------------------------------------------------- the land: trails as smooth lines in km, every one starts at home
const VIA = { karahantepe: [[0, 0], [6, 8.5], [15, 10.5], [24, 15], [30, 21], [36, 22]], sayburc: [[0, 0], [-7, 7], [-16, 7], [-24, 3.5], [-31, 5], [-36, 8]], cakmaktepe: [[0, 0], [-3.5, 9], [-10, 14], [-13, 20.5], [-19, 23], [-24, 27]] }, cr = (a, b, c, d, k) => .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k), lines = {};
/** evenly spaced points [x, z] from one place to another */
export function trail(from, to, n = 80) {
  const key = from + to + n; if (lines[key]) return lines[key]; const out = to === 'home', id = out ? from : to; let P = VIA[id]; if (from !== 'home' && !out) { const A = REGION[from], B = REGION[to], mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; P = [[A.x, A.z], [mx + 3, mz + 2], [B.x, B.z]]; } P ||= [[0, 0], [1, 1]]; if (out) P = [...P].reverse();
  const S = [], at = (i) => P[cl(i, 0, P.length - 1)]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 24; k++) S.push([0, 1].map((q) => cr(at(i - 1)[q], at(i)[q], at(i + 1)[q], at(i + 2)[q], k / 24))); S.push(P[P.length - 1]);
  const D = [0]; for (let i = 1; i < S.length; i++) D.push(D[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1])); const len = D[D.length - 1], R = []; let j = 0; for (let i = 0; i <= n; i++) { const d = len * i / n; while (j < D.length - 2 && D[j + 1] < d) j++; const k = cl((d - D[j]) / (D[j + 1] - D[j] || 1)); R.push([S[j][0] + (S[j + 1][0] - S[j][0]) * k, S[j][1] + (S[j + 1][1] - S[j][1]) * k]); } return (lines[key] = R);
}
/** point and heading at u 0..1 along a trail */
export function along(T, u) { const f = cl(u) * (T.length - 1), i = Math.min(T.length - 2, Math.floor(f)), k = f - i, a = T[i], b = T[i + 1]; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
/** how the region lies on a screen: k px per km, (x0, y0) = home, and the place kept free for words, never over the way */
export function viewOf(W, H, from, to) {
  const site = to === 'home' ? from : to, S = REGION[site] || REGION.home, east = S.x > 0, gap = Math.max(44, Math.min(60, W * .046));
  if (W < H * .95) { const Hm = Math.round(H * .5), dx = Math.abs(S.x) || 20, dz = Math.max(12, Math.abs(S.z)), k = Math.min((W - 104) / dx, (Hm - 148) / dz, W / 40), span = dx * k, x0 = east ? (W - span) / 2 : (W + span) / 2, y0 = 74 + (Hm - 74 - 64 - Math.max(dz, 9) * k) / 2 + 6; return { W, H, k, x0, y0, side: 'bottom', card: { x: 8, y: Hm, w: W - 16, h: H - Hm - 8 } }; }
  const k = Math.min(W / 98, H * .62 / 27), x0 = W * .53, y0 = H * .235, w = Math.min(520, (east ? x0 - gap : W - x0 - gap) - 12); return { W, H, k, x0, y0, side: east ? 'left' : 'right', card: { x: east ? 12 : W - 12 - w, y: 10, w, h: H - 20 } };
}
export const toScreen = (V, x, z) => [V.x0 + x * V.k, V.y0 + z * V.k];
// ---------------------------------------------------------------- light: a colour the hide is multiplied with, and how dark it is
const NIGHT = [126, 132, 172], DAWN = [246, 190, 150], DUSK = [238, 160, 112], DAY = { spring: [255, 253, 244], summer: [255, 247, 224], autumn: [255, 244, 226], winter: [236, 242, 250] }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ss = (a, b, x) => { const q = cl((x - a) / (b - a)); return q * q * (3 - 2 * q); };
export function lightAt(hour, season = 'spring') { const h = ((hour % 24) + 24) % 24, { rise, set } = sunTimes(DAY[season] ? season : 'spring'), day = DAY[season] || DAY.spring; let c, night; if (h < 12) { const a = ss(rise - 1.3, rise, h), b = ss(rise, rise + 1.7, h); c = mix(mix(NIGHT, DAWN, a), day, b); night = 1 - a; } else { const a = ss(set - 1.9, set, h), b = ss(set, set + 1.4, h); c = mix(mix(day, DUSK, a), NIGHT, b); night = b; } return { c: c.map(Math.round), night, up: cl((h - rise) / (set - rise)), day: h >= rise && h <= set }; }
