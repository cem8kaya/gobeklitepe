// The "Topluluk" tab: twelve people, how close you are, who needs something, who is away working for you.
import { ITEMS } from '../data/items.js';
import { h, sign } from './dom.js';
import { icon } from './hud.js';
import { L, low, pick, t, USUAL } from './strings.js';
import * as Q from './social.js';
import { face, levels, notches } from './villager.js';
import { placesBody } from './places.js';

export function communityBody(o) {
  const { mem, render } = o, tabs = h('div.tabs.sub-tabs', { role: 'tablist', style: { margin: '0 0 6px', flex: 'none' } }, ['people', 'places'].map((k) => h('button', { role: 'tab', 'aria-selected': String(mem.ctab === k), 'data-fk': 'ct' + k, onclick: () => { mem.ctab = k; render(); } }, h('span.lb', t(k))))); return [h('div.pcol', tabs, mem.ctab === 'places' ? placesBody(o) : h('div.pbody', peopleBody(o)))];
}
function peopleBody({ ui, mem, render }) {
  const g = ui.game, s = g?.state || {}, reqs = Q.openRequests(g), home = Q.siteOf(g) === 'home', sl = home ? Q.helperSlots(g) : { max: 0 }, ALL = Q.peopleHere(g); if (!ALL.some((p) => p.id === mem.person)) mem.person = reqs[0]?.npc || ALL[0].id;
  const small = Math.min(innerWidth, innerHeight) < 480, info = (p) => ({ p, r: Q.relationOf(g, p.id), q: reqs.find((x) => x.npc === p.id), w: home && Q.helperOf(g, p.id), k: home && p.age === 'child' && !Q.isResident(p.id) && Q.canTeach(g, p.id), v: home && Q.isResident(p.id), c: !home && p.id === Q.companionOf(g) });
  const tile = ({ p, r, q, w, k, v, c }) => { const back = w && Q.backAt(w.until, s.day, s.hour), notes = [r.name, q && t('asksFor', { i: low(L(ITEMS[q.item])) }), w && t('atWork', { j: low(Q.jobName(w.job)), w: back }), k && t('canTeach'), v && t('p_guest', { p: Q.siteName(p.site) }), c && t('p_hereWith')].filter(Boolean);
    return h('button.pers', { 'data-fk': 'p' + p.id, 'aria-pressed': String(p.id === mem.person), 'aria-label': `${L(p.name)}, ${L(p.roleName)}. ${notes.join('. ')}`, onclick: () => { mem.person = p.id; render(); } }, h('span.pf', face(p.id, small ? 62 : 78, { crop: 'face', sign: false }), q && h('span.bdg', icon(q.item, 24)), w && h('span.bdg.wk', sign(Q.JOB_SIGN[w.job] || 'tools', 20)), k && h('span.bdg.tc', sign('tally', 18)), (v || c) && h('span.bdg.gu', sign('cairn', 19))), h('span.pn', L(p.name)), notches(r.value, r.name, 'sm'), h('span.ps', { cls: w || v || c ? 'away' : '' }, w ? t('atWorkS', { w: back }) : v ? Q.siteName(p.site) : c ? t('p_hereWith') : L(p.roleName))); };
  const I = info(ALL.find((p) => p.id === mem.person)), { p, r, q, w } = I, a = q ? Q.have(g, q.item) : 0;
  const detail = h('div.side.scroll.pdet', { 'data-sc': 'pd' + p.id, tabindex: 0 }, h('div.phd', face(p.id, small ? 82 : 118), h('div', h('h3', L(p.name)), h('p.soft', L(p.roleName)), I.v || I.c ? h('p.soft.from', I.v ? t('p_guest', { p: Q.siteName(p.site) }) : t('p_hereWith')) : null, notches(r.value, t('relation', { t: r.name })), h('p', r.name))),
    w && h('p.pq', sign(Q.JOB_SIGN[w.job] || 'tools', 24), h('span', t('atWork', { j: low(Q.jobName(w.job)), w: Q.backAt(w.until, s.day, s.hour) }))), q && h('p.pq', icon(q.item, 30), h('span', `${t('asksFor', { i: low(L(ITEMS[q.item])) })}, `, h('span.num', `${Math.min(a, q.n)} / ${q.n}`), h('small.soft', Q.waitsText(q, s.day || 0)))),
    home && p.age === 'child' && !I.v && h('div.pls', Q.levelsOf(g, p.id).map((l) => h('div', sign(Q.LESSON_SIGN[l.id], 22), h('span', Q.lessonName(l.id)), levels(l.level))), h('p.soft', Q.taughtToday(g, p.id) ? t('taughtToday') : I.k ? t('canTeach') + '.' : '')),
    ...Q.aboutOf(p.id, r.tier).map((x) => h('p', x)), home && !I.v && h('div', h('p.soft', t('seldom')), h('p', pick(USUAL[p.role] || USUAL.child))));
  return [h('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 60%', minHeight: 0, minWidth: 0 }, cls: 'main pmain' }, h('div.scroll', { style: { flex: 1 }, 'data-sc': 'pp' }, h('div.people', ALL.map((x) => tile(info(x))))), sl.max ? h('p.soft.num.slt', t('slots', { a: sl.used, b: sl.max })) : null), detail];
}
