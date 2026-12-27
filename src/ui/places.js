// The other stone hills in the community tab: how close they are, what they long for, whom you know there, what they taught you.
import { ITEMS } from '../data/items.js';
import { clamp, h, sign } from './dom.js';
import { icon } from './hud.js';
import { arriveLine, placeLine, placesView, tieFill } from './net.js';
import { relationOf, siteName } from './social.js';
import { PIG } from './stone.js';
import { L, num, t } from './strings.js';
import { face, notches } from './villager.js';

const LEARN = { face: 'faceSign', tale: 'moon', patience: 'snareSign' };
/** four notches for a whole settlement */
export function tieRow(tie, cls = '') { const f = tieFill(tie.value); return h('span.nts', { role: 'img', 'aria-label': t('j_tie', { t: tie.name }), cls }, [0, 1, 2, 3].map((i) => h('i', { style: { '--f': clamp(f - i).toFixed(3) } }, h('b')))); }
export function placesBody({ ui, mem, render }) {
  const g = ui.game, list = placesView(g); if (!list.some((p) => p.id === mem.place)) mem.place = (list.find((p) => p.here) || [...list].sort((a, b) => b.tie.value - a.tie.value)[0]).id; const P = list.find((p) => p.id === mem.place);
  const rows = h('div.plist', list.map((p) => h('button.row', { 'data-fk': 'pl' + p.id, 'aria-pressed': String(p.id === mem.place), 'aria-label': `${p.name}. ${t('j_tie', { t: p.tie.name })}`, onclick: () => { mem.place = p.id; render(); } }, sign(p.sign, 44, PIG.ochre, { dry: .25 }), h('span', h('b', p.name), h('span.tl', p.tie.name), tieRow(p.tie, 'sm')))));
  const goods = (label, ids) => h('div.jgood', h('span.soft', label), ids.map((i) => h('span', { title: L(ITEMS[i]) }, icon(i, 34), h('span.vh', L(ITEMS[i]))))), visits = P.here ? t('j_guestOf') : P.visited > 1 ? t('j_visits', { n: P.visited }) : t(P.visited ? 'j_once' : 'j_never');
  const met = P.met.length ? h('div', h('p.soft', t('p_know')), h('div.ppl', P.met.map((r) => { const q = relationOf(g, r.id); return h('span', face(r.id, 54, { crop: 'face', sign: false }), h('span', L(r.name)), notches(q.value, t('relation', { t: q.name }), 'sm')); }))) : h('p.soft', t('p_nobody'));
  return h('div.pbody', rows, h('div.scroll.main', { style: { flex: 1 }, 'data-sc': 'pl' + P.id, tabindex: 0 }, h('div.jdet', h('div.jt', h('h3', P.name), h('span.soft', `${t(P.dir)}, ${t('j_walk', { h: num(P.hours) })}`)), h('div.jtie', tieRow(P.tie), h('span', P.tie.name), P.tie.next && h('span.soft', t('p_next', { t: P.tie.next }))), h('p.soft', visits), h('p', placeLine(P.id)), goods(t('j_long'), P.likes), goods(t('j_plenty'), P.stock), P.learned.map((l) => h('p.pq', sign(LEARN[l], 26, PIG.ochre, { dry: .1 }), h('span', h('span.soft', t('p_learned') + ': '), t('learn_' + l)))), met, !P.visited && h('p.soft', t('p_none')))));
}
/** name of the place and one line, shown as soon as the screen is free */
export function arrival(ui, hud, to, info) { ui._after = () => hud.banner(siteName(to), arriveLine(to, info), 7); }
