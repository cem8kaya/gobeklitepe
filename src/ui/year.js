// The wheel of the year: the page in the memory panel, the stone that tells the turn of a season, and the choice to let the years pass.
import { CHILD_NAMES, childName, SEASON_DAYS, YEAR } from '../data/year.js';
import { ITEMS } from '../data/items.js';
import { SEASONS } from '../data/seasons.js';
import * as Content from '../data/content.js';
import { canvas, PIG, pigment } from './stone.js';
import { clamp, ground, h, sign } from './dom.js';
import { SKILL_IDS, SKILL_SIGN, SKILLS } from './hands.js';
import { icon } from './hud.js';
import { nameTo } from './net.js';
import { portrait } from './portrait.js';
import { lessonName } from './social.js';
import { paintScene } from './scenes.js';
import { L, lang, Lraw, low, num, pick, STATS, t } from './strings.js';
import { levels } from './villager.js';

const GROOVE = [84, 66, 46], SIGN = { spring: 'leaf', summer: 'sun', autumn: 'tree', winter: 'snow' };
const call = (g, f, ...a) => { try { return typeof g?.[f] === 'function' ? g[f](...a) : null; } catch (e) { console.error(e); return null; } };
/** everything the page shows, read defensively: works without rules and with an old save */
export function yearView(game) {
  const s = game?.state || {}, v = call(game, 'seasonStatus') || { season: s.season || 'spring', next: 'summer', day: 1, length: SEASON_DAYS, left: SEASON_DAYS - 1, due: false, ok: false, year: 1, gen: 1, handover: false }, p = call(game, 'prep'), q = call(game, 'trial');
  return { ...v, prep: p, trial: q, line: s.year?.line || [], me: s.year?.name || null, seeds: (s.inv?.seed || 0) + (s.storage?.seed || 0) };
}
/** four quarters of six dots; the lived days of the present season are painted */
function wheel(v, size = 236) {
  const c = canvas(size * 2, size * 2), g = c.getContext('2d'), R = size * .82, m = size, now = YEAR.indexOf(v.season); g.translate(m, m);
  YEAR.forEach((id, i) => {
    const a0 = -Math.PI / 2 + i * Math.PI / 2, on = i === now;
    for (let d = 0; d < SEASON_DAYS; d++) { const a = a0 + (d + .5) / SEASON_DAYS * Math.PI / 2 * .9 + .05 * Math.PI / 2, lived = on && d < v.day; g.fillStyle = lived ? 'rgba(134,42,22,.96)' : on ? 'rgba(84,66,46,.62)' : 'rgba(84,66,46,.34)'; g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R, lived ? 13 : 10, 0, 7); g.fill(); }
    const a = a0 + Math.PI / 4, z = on ? 150 : 108; g.globalAlpha = on ? 1 : .55; g.drawImage(pigment(SIGN[id], z, on ? PIG.ochre : GROOVE, { dry: .25 }), Math.cos(a) * R * .56 - z / 2, Math.sin(a) * R * .56 - z / 2); g.globalAlpha = 1;
  });
  g.strokeStyle = 'rgba(84,66,46,.4)'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + i * Math.PI / 2; g.beginPath(); g.moveTo(Math.cos(a) * R * .2, Math.sin(a) * R * .2); g.lineTo(Math.cos(a) * R * 1.12, Math.sin(a) * R * 1.12); g.stroke(); }
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', t('y_wheel', { s: L(SEASONS[v.season]) })); c.className = 'ywheel'; return c;
}
const bar = (k, label) => h('span.groove', { role: 'img', 'aria-label': `${label}: ${Math.round(k * 100)}%`, style: { '--f': clamp(k).toFixed(3) } }, h('b'));
export function prepRows(p) {
  const yes = (b) => t(b ? 'y_yes' : 'y_no'), W = p.wear.have, R = p.roof.have;
  return h('div.yprep', [['food', 'haunch', 'y_food', `${num(p.food.have)} / ${p.food.full}`], ['wood', 'bundle', 'y_wood', `${num(p.wood.have, 0)} / ${p.wood.full}`], ['wear', 'hideSign', 'y_wear', `${low(L(ITEMS.cloak))}: ${yes(W.cloak)}, ${low(L(ITEMS.sandals))}: ${yes(W.sandals)}`], ['roof', 'house', 'y_roof', yes(R.own || R.store)]].map(([k, sg, name, val]) => h('div', sign(sg, 28, p[k].k >= .99 ? PIG.ochre : GROOVE, { dry: .2 }), h('div', h('p', h('span', t(name)), h('span.num.soft', val)), bar(p[k].k, t(name))))));
}
/** the tab in the memory panel */
export function yearBody({ ui }) {
  const g = ui.game, v = yearView(g), S = SEASONS[v.season], when = v.due ? t(v.ok || g?.state?.site?.id === 'home' ? 'y_last' : 'y_dueAway') : v.left < 1 ? t('y_left1') : t('y_left', { n: v.left + 1 }), T = v.trial;
  const line = v.line.length ? h('div.yline', h('h3', t('y_line')), h('ol', v.line.map((x, i) => h('li', h('b', i ? Lraw(x.name) : t('y_first')), h('span.soft', [x.years && t('y_years', { n: x.years }), x.best && t('y_bestAt', { s: low(L(SKILLS[x.best])) }), x.house && t('y_house'), x.pillar && t('y_stone')].filter(Boolean).join(', ')))), h('li', h('b', t('y_nowYou', { n: Lraw(v.me) }))))) : null;
  return h('div.pbody', h('div.side.ycol', wheel(v), h('div.yday', h('h3', t('y_day', { s: L(S), a: Math.min(v.day, v.length), b: v.length })), h('p', when), h('p.soft', `${t('y_year', { n: v.year })}. ${t('y_next', { s: low(L(SEASONS[v.next])) })}.`))),
    h('div.scroll.main', { style: { flex: 1 }, 'data-sc': 'yr', tabindex: 0 }, v.handover ? h('p.yhand', sign('hand', 28, PIG.ochre), h('span', t('y_handover')), h('button.btn.sm', { 'data-fk': 'handover', onclick: () => { ui.panels.close(); ui.actions.handover?.(); } }, t('y_choose'))) : null,
      v.prep ? [h('h3', t('y_prep'), h('span.soft', low(L(v.prep.name)))), prepRows(v.prep), h('p.soft', t('y_foodTip'))] : null,
      T ? h('div.ytrial', h('h3', t('y_trial')), h('p', t('y_t_' + T.stage)), T.reason && !T.ok && T.stage !== 'wild' ? h('p.soft', L(T.reason)) : null, h('p.soft', [t('y_seeds', { n: v.seeds }), T.crops ? t('y_crops', { n: T.crops }) : null, T.stage !== 'wild' ? t('y_kept', { n: num(T.kept) }) : null].filter(Boolean).join(' ').replace(/(\d) (?=[A-ZÇĞİÖŞÜ])/g, '$1. '))) : null,
      line, h('p.soft', t('y_note'))));
}

// ---------------------------------------------------------------- the turn of a season
const things = (label, m) => { const ids = Object.keys(m || {}).filter((i) => m[i] > 0 && ITEMS[i]); return ids.length ? h('div.ythings', h('span.soft', label), ids.map((i) => h('span', { title: L(ITEMS[i]) }, icon(i, 34), h('span.num', `${m[i]}`), h('span.vh', L(ITEMS[i]))))) : null; };
/** a stone over everything; own keys through ui.trap. build(done) -> children */
function overlay(ui, cls, label, seed, build) {
  return new Promise((res) => {
    const back = document.activeElement, box = h('section.turn', { cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': label }), layer = h('div.layer', { style: { background: 'rgba(20,12,6,.62)', zIndex: 41 } }, box), was = ui.trap;
    const done = (v) => { layer.remove(); ui.endOpen = false; ui.trap = was; ui.closedAt = performance.now(); if (back?.isConnected) back.focus?.({ preventScroll: true }); ui.sync?.(); res(v); }, show = (kids, one) => { if (one) box.classList.add('one'); box.replaceChildren(...[].concat(kids).filter(Boolean)); ground(box, 'slab', seed); (box.querySelector('.btn.main') || box.querySelector('button'))?.focus({ preventScroll: true }); };
    ui.endOpen = true; ui.trap = layer; ui.el.append(layer); show(build(done, show)); ui.sync?.();
  });
}
function carryLine(c) {
  const s = Object.entries(c.skills || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => low(L(SKILLS[id]))), out = [c.house && t(c.house.stage >= 4 ? 'y_c_house' : 'y_c_site'), s.length && t('y_c_skills', { s: s.join(', ') }), c.friends && t('y_c_friends', { n: c.friends }), c.ties?.length && t('y_c_ties', { n: c.ties.length }), c.pillar >= 5 ? t('y_c_pillarUp') : c.pillar > 0 && t('y_c_pillar')].filter(Boolean); return out.length ? out : [t('y_c_none')];
}
const TRIAL_LINE = { sprout: 'y_tr_sprout', green: 'y_tr_green', ripe: 'y_tr_ripe' };
/** r = game.turnSeason(). -> {pass: null | child id} */
export function seasonScreen(ui, r) {
  const T = Content.TURN_TEXT?.[r.to] || {}, W = r.weeks, sh = W.short, V = [['health', 'heart'], ['hunger', 'haunch'], ['energy', 'foot'], ['warmth', 'flame']];
  return overlay(ui, '', L(T.title), 23, (done, show) => {
    const deeds = Object.keys(STATS).filter((k) => r.deeds[k] > 0).slice(0, 6), first = () => [
      h('div.tscene', paintScene(h('canvas.scene', { 'aria-hidden': 'true' }), r.to, 360, 300), h('h3', t('y_ahead')), h('p', L(T.ahead)), h('p.soft', L(Content.SEASON_TEXT?.[r.to]?.hard))),
      h('div.tx', h('h2', L(T.title)), h('div.scroll', { tabindex: 0, 'data-sc': 'turn' }, h('p.article', L(T.weeks)),
        h('h3', t('y_weeks')), things(t('y_ate'), W.eaten), things(t('y_burned'), { wood: W.burned }), things(t('y_spoiled'), W.spoiled),
        r.to === 'winter' ? h('p', t('y_ready', { r: low(L(r.prep.name)) })) : null,
        sh.food || sh.wood || sh.warm > .25 ? [sh.food ? h('p.short', t('y_shortFood', { n: num(sh.food) }), W.helped ? ' ' + t('y_helped', { n: num(W.helped) }) : '') : null, sh.wood ? h('p.short', t('y_shortWood', { n: Math.max(1, Math.round(sh.wood / 2)) })) : null, sh.warm > .25 ? h('p.short', t('y_cold')) : null] : h('p', t('y_fine')),
        r.trial && (r.trial.lost ? h('p.short', t('y_tr_lost')) : TRIAL_LINE[r.trial.stage] && h('p', t(TRIAL_LINE[r.trial.stage]))) || null,
        h('h3', t('y_state')), h('div.yvit', V.map(([k, g]) => h('div', sign(g, 24, W.vitals[k] < 45 ? PIG.ochre : GROOVE, { dry: .2 }), bar(W.vitals[k] / 100, t(k))))),
        h('h3', t('y_carry')), h('ul.ycarry', carryLine(r.carry).map((x) => h('li', sign('check', 17, GROOVE, { dry: .1 }), h('span', x)))),
        deeds.length ? [h('h3', t('y_behind')), h('dl.stats', deeds.map((k) => h('div', h('dt', pick(STATS[k])), h('dd.num', num(r.deeds[k], 0)))))] : null),
      h('div.acts', h('button.btn.main', { onclick: () => (r.full ? show(heirPage(r.heirs, done), true) : done({ pass: null })) }, t(r.full ? 'next' : 'y_go'))))]; return first();
  });
}
/** stay, or go on as one of the two children */
function heirPage(heirs, done, canStay = 'y_stay') {
  const H = Content.HEIR_TEXT, card = (x) => { const taught = Object.values(x.lessons).some((n) => n > 0), k = SKILL_IDS.filter((id) => x.skills[id] >= 1).sort((a, b) => x.skills[b] - x.skills[a]).slice(0, 4);
    return h('div.heir', h('img.face', { src: portrait(x.id, { w: 180, crop: 'bust', sign: false }).toDataURL(), alt: '' }), h('div', h('h3', Lraw(x.name)), h('p.soft', t('y_learned')), h('div.hles', Object.entries(x.lessons).map(([id, n]) => h('span', lessonName(id), levels(n)))), taught ? null : h('p.soft', t('y_noLesson')), k.length ? h('p.hsk', h('span.soft', t('y_hands') + ': '), k.map((id) => h('span', sign(SKILL_SIGN[id], 22, PIG.ochre, { dry: .1 }), low(L(SKILLS[id]))))) : null, h('button.btn', { 'data-fk': x.id, onclick: () => done({ pass: x.id }) }, t('y_with', { n: Lraw(x.name) })))); };
  return [h('div.tx.wide', h('h2', t('y_full')), h('div.scroll', { tabindex: 0 }, h('p.article', L(H.lead)), h('p.soft', L(H.keeps)), h('div.heirs', heirs.map(card))), h('div.acts', h('button.btn.main', { onclick: () => done({ pass: null }) }, t(canStay))))];
}
/** opened again from the memory panel on the first day of a new year */
export const heirScreen = (ui, heirs) => overlay(ui, 'one', t('y_full'), 24, (done) => heirPage(heirs, done));
const names = (l) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} ${lang.v === 'en' ? 'and' : 've'} ${l.at(-1)}`);
/** p = game.passOn(id): eight winters in a few lines */
export function generationScreen(ui, p) {
  const H = Content.HEIR_TEXT, n = Lraw(p.heir.name), put = (o, m) => { let s = Lraw(o); for (const k in m) s = s.replace(`{${k}}`, m[k]); return s; };
  return overlay(ui, 'one', n, 25, (done) => [h('div.tx.wide', h('h2', n), h('div.heirs.solo', h('img.face', { src: portrait(p.heir.id, { gen: p.gen - 1, w: 220, crop: 'bust', sign: false }).toDataURL(), alt: '' }), h('div.scroll', { tabindex: 0 }, h('p.article', put(H.passed, { n })), h('p', put(H.wed, { n: Lraw(p.other.name), p: nameTo(p.other.site) })), h('p', put(H.small, { a: childName('v11', p.gen), b: childName('v12', p.gen) })), h('p', p.gone?.length ? put(p.gone.length > 1 ? H.gone : H.goneOne, { a: names(p.gone.map((x) => x.from)), b: names(p.gone.map((x) => x.to)) }) : Lraw(H.grey)), p.stone ? h('p', Lraw(H.stone[p.stone])) : null, h('p', Lraw(H.morning)))), h('div.acts', h('button.btn.main', { onclick: () => done() }, t('y_morning'))))]);
}
export const GENERATIONS = CHILD_NAMES.length;
