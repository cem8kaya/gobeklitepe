// The panel at the cairn: which stone hill, who comes along, is there enough to eat and drink. Away from home it knows only the way back.
import { ITEMS } from '../data/items.js';
import { h, sign } from './dom.js';
import { icon } from './hud.js';
import { placeLine, placesView, REGION, SITE_IDS, statusOf, toScreen } from './net.js';
import { tieRow } from './places.js';
import { paintRegion } from './region.js';
import { backAt, companionOf, personOf, siteName, siteOf } from './social.js';
import { PIG } from './stone.js';
import { L, num, t } from './strings.js';
import { face } from './villager.js';

const GROOVE = [84, 66, 46], ALL = ['home', ...SITE_IDS];
/** the small map: fits all four places into w x hh css px */
export function smallView(w, hh) { const k = Math.min((w - 156) / 72, (hh - 92) / 27); return { W: w, H: hh, k, x0: w / 2, y0: (hh - 27 * k) / 2 + 4, side: 'none' }; }
export function roadBody({ ui, mem, render, act }) {
  const g = ui.game, s = g?.state || {}, here = siteOf(g), away = here !== 'home', list = placesView(g); if (away) mem.to = 'home'; else if (!SITE_IDS.includes(mem.to)) mem.to = SITE_IDS[2];
  let S = statusOf(g, mem.to, mem.mate || null); if (away || !S.companions.includes(mem.mate)) { if (mem.mate) { mem.mate = null; S = statusOf(g, mem.to, null); } } const P = list.find((p) => p.id === mem.to), with0 = away ? companionOf(g) : null;
  // ---- the map: three signs to choose from
  const box = h('div.jmini', { role: 'radiogroup', 'aria-label': t('j_where') }), small = innerHeight < 480, tall = innerWidth < innerHeight; box.style.height = (small ? 168 : tall ? 226 : 330) + 'px';
  const lay = () => { const w = box.clientWidth, hh = box.clientHeight; if (w < 80) return requestAnimationFrame(lay); const V = smallView(w, hh), c = paintRegion(V, { season: s.season, plain: true }), cv = h('canvas', { 'aria-hidden': 'true', width: c.width, height: c.height }); cv.getContext('2d').drawImage(c, 0, 0);
    box.replaceChildren(cv, ...ALL.map((id) => { const [x, y] = toScreen(V, REGION[id].x, REGION[id].z), on = id === mem.to, up = id === 'home' || id === 'sayburc' || y > hh - 52, pos = { left: x + 'px', top: y + 'px' }; if (away ? id !== 'home' : id === 'home') return h('div.jpl.st', { cls: up ? 'up' : '', style: pos }, h('span', siteName(id))); return h('button.jpl', { role: 'radio', 'aria-checked': String(on), 'data-fk': 'to' + id, cls: up ? 'up' : '', style: pos, onclick: () => { mem.to = id; render(); } }, h('span', siteName(id))); })); const f = mem.refocus && box.querySelector(`[data-fk="${mem.refocus}"]`); mem.refocus = null; f?.focus({ preventScroll: true }); };
  mem.refocus = /^to/.test(document.activeElement?.dataset?.fk || '') ? document.activeElement.dataset.fk : null; requestAnimationFrame(lay);
  const visits = P && (P.visited > 1 ? t('j_visits', { n: P.visited }) : t(P.visited ? 'j_once' : 'j_never')), goods = (label, ids) => h('div.jgood', h('span.soft', label), ids.map((i) => h('span', { title: L(ITEMS[i]) }, icon(i, 34), h('span.vh', L(ITEMS[i])))));
  const det = P ? h('div.jdet', h('div.jt', h('h3', P.name), h('span.soft', `${t(P.dir)}, ${t('j_walk', { h: num(P.hours) })}`)), h('div.jtie', tieRow(P.tie), h('span', P.tie.name), h('span.soft', visits)), h('p', placeLine(P.id)), goods(t('j_long'), P.likes)) : h('div.jdet', h('div.jt', h('h3', siteName('home')), h('span.soft', t('j_walk', { h: num(S.hours) }))), h('p', t('j_backNote')));
  // ---- who and what
  const pick = (id) => { mem.mate = id; render(); }, comp = away ? (with0 ? h('div.pq', face(with0, 56, { crop: 'face', sign: false }), h('p', t('j_backWith', { w: L(personOf(with0).name) }))) : null)
    : h('div', h('h3', t('j_who')), S.companions.length ? h('div.jcomp', { role: 'radiogroup', 'aria-label': t('j_who') }, h('button', { role: 'radio', 'aria-checked': String(!mem.mate), 'data-fk': 'cm0', onclick: () => pick(null) }, h('span.al', sign('walkerA', 42, GROOVE, { dry: .1 })), h('span', t('j_alone'))), S.companions.slice(0, 11).map((id) => h('button', { role: 'radio', 'aria-checked': String(mem.mate === id), 'data-fk': 'cm' + id, onclick: () => pick(id) }, face(id, 56, { crop: 'face', sign: false }), h('span', L(personOf(id).name))))) : h('p.soft', t('j_noComp')));
  const row = (sg, name, val, ok) => [sign(sg, 24, PIG.ochre, { dry: .2 }), h('span', name), h('span.num.q', { cls: ok ? '' : 'bad' }, val), h('span', { role: 'img', 'aria-label': t(ok ? 'j_enough' : 'j_few') }, sign(ok ? 'check' : 'close', 18, ok ? GROOVE : PIG.ochre, { dry: .1 }))], two = (x) => `${num(Math.min(x.have, 99))} / ${num(x.need, 0)}`, lack = [S.food, S.water].some((x) => x && !x.ok);
  const chk = h('div', h('h3', t('j_ready')), h('div.jchk', S.food && row('haunch', t('j_food'), two(S.food), S.food.ok), S.water && row('drop', t('j_water'), two(S.water), S.water.ok), row('bag', t('j_load'), S.load.ok ? t(S.load.slow ? 'j_loadSlow' : 'j_loadOk') : t('j_loadBad'), S.load.ok)));
  const go = async () => { if (mem.going) return; mem.going = true; try { await act('depart', mem.to, away ? with0 : mem.mate || null); } finally { mem.going = false; } if (ui.panels.name === 'road') render(); };
  const note = !S.ok && S.reason ? h('p.short.jwhy', { role: 'status' }, S.reason) : lack ? h('p.short.jwhy', t('j_short')) : null; // stays beside the button, however low the screen
  return [h('div.jmain.main', h('div.scroll', { 'data-sc': 'jm' }, box, det)), h('div.side.jprep', h('div.scroll', { 'data-sc': 'jp' }, comp, chk, h('p', t('j_arrive', { w: backAt(S.arrival, s.day || 1, s.hour || 6) })), S.night && h('p.soft', t('j_night'))), h('div.acts', note, h('button.btn.main', { disabled: !S.ok, 'data-fk': 'depart', onclick: go }, away ? t('j_back') : t('j_go'))))];
}
