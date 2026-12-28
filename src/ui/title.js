// Title: a T-shaped pillar standing over the live scene, the choice of season, credits, loading and the ending.
import { drawPillar } from './pillar.js';
import { PIG } from './stone.js';
import { clamp, ground, h, sign } from './dom.js';
import { L, lang, num, pick, SEASON_LINES, STATS, t } from './strings.js';
import { paintScene } from './scenes.js';
import { SEASONS, SEASON_IDS } from '../data/seasons.js';
import { FAMILY } from './style.js';
import * as Content from '../data/content.js';

const GROOVE = [84, 66, 46], BONE = [242, 233, 214];
export const seg = (label, opts, val, on) => { const e = h('div.seg', { role: 'radiogroup', 'aria-label': label }, opts.map(([v, tx, name]) => h('button', { role: 'radio', 'aria-checked': String(v === val), 'aria-label': name || null, onclick: () => { if (v === val) return; val = v; for (const b of e.children) b.setAttribute('aria-checked', String(b._v === v)); on(v); } }, tx))); [...e.children].forEach((b, i) => (b._v = opts[i][0])); return e; };
export const langSeg = (ui) => seg(t('language'), [['tr', 'TR', 'Türkçe'], ['en', 'EN', 'English']], lang.v, (v) => ui.changeLang(v));
export const qualitySeg = (ui) => seg(t('graphics'), ['low', 'medium', 'high'].map((q) => [q, t(q)]), ui.settings.quality, (v) => ui.changeSetting('quality', v));
export const marks = (n, size = 20) => h('span.marks', { role: 'img', 'aria-label': `${t('difficulty')}: ${n} / 4` }, [1, 2, 3, 4].map((i) => { const s = sign('mark', size, i <= n ? PIG.ochre : GROOVE, { dry: .2 }); s.style.marginRight = -size * .42 + 'px'; if (i > n) s.style.opacity = .3; return s; }), h('i', { style: { width: size * .42 + 'px' } }));

export function createTitle(ui) {
  const el = h('div.title', { hidden: true }); let opt = {}, view = 'menu', cache = '', cv = null;
  function geometry() {
    const w = ui.root.clientWidth || innerWidth, H = ui.root.clientHeight || innerHeight, tall = H > w * 1.05, lowS = H < 480; let g;
    if (tall) { const hw = Math.min(w - 16, 560); g = { x: (w - hw) / 2 - 8, y: Math.max(26, H * .09), hw, hh: hw * .29, sw: Math.min(310, hw * .8), ts: hw * .0835 }; }
    else if (lowS) { const hw = Math.min(430, w * .54); g = { x: Math.max(8, w * .035), y: 8, hw, hh: 76, sw: Math.min(310, hw * .74), ts: hw * .081 }; }
    else { const hw = clamp(w * .47, 460, 660); g = { x: Math.max(26, w * .055), y: H * .065, hw, hh: hw * .235, sw: Math.min(350, hw * .57), ts: hw * .0835 }; }
    return { ...g, w, H, tall, lowS };
  }
  function menu() {
    const G = geometry(), W = Math.ceil(G.hw + 32), H = Math.ceil(G.H - G.y + 40), head = { x: 16, y: 10, w: G.hw, h: G.hh }, shaft = { x: 16 + (G.hw - G.sw) / 2, w: G.sw }, sc = Math.min(clamp(devicePixelRatio || 1, 1.15, 1.7), Math.sqrt(1.5e6 / (W * H)));
    const key = [W, H, sc, G.ts].map((x) => x.toFixed(2)).join(); const arm = !G.lowS && H - G.hh > 420;
    if (key !== cache) { cache = key; cv = drawPillar({ w: W, h: H, head, shaft, s: sc, font: FAMILY, titleSize: G.ts, lines: [[t('title'), G.lowS ? 2 : G.hh * .04]], arm, motifs: arm ? [{ id: 'fox', x: shaft.x + shaft.w * .5 - 46, y: H - 176 - (G.tall ? 40 : 0), k: .92 }] : [] }); cv.setAttribute('aria-hidden', 'true'); }
    const item = (k, fn, cls) => h('button.item', { cls, onclick: fn, 'data-fk': k }, t(k));
    const items = [opt.canContinue && item('cont', () => go({ continueSave: true }), 'first'), item('newLife', () => show('seasons'), opt.canContinue ? '' : 'first'), item('how', () => show('help')), item('access', () => show('access')), item('credits', () => show('credits'))];
    const mTop = head.y + G.hh + (G.lowS ? 4 : 22), stela = h('div.stela', { style: { left: G.x + 'px', top: G.y + 'px', width: W + 'px', height: H + 'px' } }, cv, h('h1.vh', t('title')),
      h('p.sub', { style: { left: head.x + 'px', width: G.hw + 'px', top: head.y + G.hh * (G.lowS ? .66 : .7) + 'px', fontSize: clamp(G.hw * .031, 13, 19) + 'px' } }, G.hw < 520 ? t('subtitleShort') : t('subtitle')),
      h('div.menu', { style: { left: shaft.x + (arm ? 26 : 14) + 'px', width: shaft.w - (arm ? 52 : 28) + 'px', top: mTop + 'px', gap: G.lowS ? '0' : '3px' } }, items, h('div.opts', { style: { marginTop: G.lowS ? '3px' : '12px' } }, h('span', t('language')), langSeg(ui), h('span', t('graphics')), qualitySeg(ui))));
    el.replaceChildren(stela); focusFirst();
  }
  const focusFirst = () => { if (!ui.touch) el.querySelector('button.item,.season,.btn')?.focus({ preventScroll: true }); };
  function seasons() {
    const cards = SEASON_IDS.map((id, i) => { const S = SEASONS[id], own = Content.SEASON_TEXT?.[id]; const c = h('button.season', { onclick: () => pickSeason(id), 'data-fk': id }, paintScene(h('canvas.scene', { 'aria-hidden': 'true' }), id, 360, 300), h('span.lvl', lang.v === 'en' ? S.levelEn : S.levelTr), h('span.nm', L(S), marks(i + 1)), h('span.tx', pick(SEASON_LINES[id]) || L(own?.hard))); ground(c, 'slab', i * 2 + 3); return c; });
    el.replaceChildren(h('div.scr.on-soot', { style: { background: 'rgba(20,13,8,.3)' } }, h('div.head', h('h2', t('chooseSeason')), h('p', t('seasonNote'))), h('div.seasons', cards), h('button.btn', { onclick: () => show('menu') }, sign('chevron', 16, GROOVE, { flip: -1 }), t('back')))); focusFirst();
  }
  async function pickSeason(id) { if (opt.canContinue) { const i = await ui.dialog({ name: { tr: 'Emin misin?', en: 'Are you sure?' }, text: t('overwrite'), choices: [t('overwriteYes'), t('cancel')] }); if (i !== 0) return; } go({ season: id }); }
  let busy = false;
  async function go(o) { if (busy) return; busy = true; el.style.pointerEvents = 'none'; try { await ui.opts.onStart?.({ season: null, lang: lang.v, quality: ui.settings.quality, continueSave: false, ...o }); } finally { busy = false; el.style.pointerEvents = ''; } }
  function sheet(name, body) { const p = h('section.panel', { role: 'dialog', 'aria-label': t(name), style: { width: 'min(860px,100%)' } }, h('header.phead', h('h2', t(name)), h('button.x', { 'aria-label': t('close'), style: { marginLeft: 'auto' }, onclick: () => show('menu') }, sign('close', 24))), body); ground(p, 'slab', 12); el.replaceChildren(h('div.layer', p)); p.querySelector('.x').focus({ preventScroll: true }); }
  const show = (v) => { view = v; if (v === 'menu') menu(); else if (v === 'seasons') seasons(); else if (v === 'help') sheet('how', ui.panels.helpBody()); else if (v === 'credits') sheet('credits', creditsBody(ui)); else if (v === 'access') sheet('access', h('div.pbody', ui.panels.accessBody())); };
  let to = 0; addEventListener('resize', () => { if (!el.hidden && view === 'menu') { clearTimeout(to); to = setTimeout(menu, 120); } });
  return { el, get open() { return !el.hidden; }, show(o = {}) { opt = o; el.hidden = false; el.style.pointerEvents = ''; show('menu'); }, hide() { el.hidden = true; el.replaceChildren(); }, relang() { if (!el.hidden) { const k = document.activeElement?.dataset?.fk; show(view); if (k) el.querySelector(`[data-fk="${k}"]`)?.focus(); } }, back() { if (view !== 'menu') { show('menu'); return true; } return false; } };
}
export function creditsBody(ui) {
  const link = (u, tx) => (/^https?:/.test(u || '') ? h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, tx) : h('span', tx)), C = ui.opts.credits || {}, seen = new Set(), tech = [], notices = document.getElementById('notices')?.textContent.trim();
  for (const m in C) for (const c of [].concat(C[m] || [])) { const k = (c.url || '') + c.title; if (seen.has(k)) continue; seen.add(k); tech.push(c); }
  return h('div.scroll.credits', { tabindex: 0, style: { flex: 1 } }, h('p.soft', t('version', { v: ui.opts.version || '0.1.0' })), h('hr.rule'), h('h3', lang.v === 'en' ? 'What the past rests on' : 'Geçmişi neye dayandırdık'), h('ul', { style: { margin: '10px 0 0' } }, (Content.SOURCES || []).map((s) => h('li', link(s.url, L(s.label ?? s.title ?? s)), s.note && h('small', L(s.note))))),
    tech.length ? [h('hr.rule'), h('h3', lang.v === 'en' ? 'Shaders, techniques and type' : 'Gölgelendiriciler, teknikler ve yazı tipi'), h('ul', { style: { margin: '10px 0 0' } }, tech.map((c) => h('li', link(c.url, L(c.title)), h('small', [L(c.author), L(c.licence)].filter(Boolean).join(', ')), c.used && h('small', L(c.used)))))] : null, notices && [h('hr.rule'), h('h3', lang.v === 'en' ? 'Licence texts' : 'Lisans metinleri'), h('pre.notices', notices)]);
}
export function createLoading(ui) {
  const steps = Array.from({ length: 9 }, (_, i) => { const s = sign('foot', 40, [205, 132, 84], { dry: .3, flip: i % 2 ? -1 : 1 }); s.style.transform = `rotate(90deg) translateX(${i % 2 ? 13 : -13}px)`; return s; });
  const tx = h('p', { role: 'status' }), el = h('div.loading', { hidden: true }, h('div.name', t('title')), h('div.walk', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Gobeklitepe - Anadolu' }, steps), tx);
  return { el, set(p, text) { if (p >= 1) { el.hidden = true; return; } el.hidden = false; steps.forEach((s, i) => s.classList.toggle('on', p * steps.length > i - .5)); el.children[1].setAttribute('aria-valuenow', Math.round(p * 100)); if (text) tx.textContent = L(text); }, get open() { return !el.hidden; } };
}
export function endScreen(ui, { won, cause, stats = {} }) {
  return new Promise((res) => {
    const E = Content.ENDINGS?.[won ? 'won' : cause] || (!won && Content.ENDINGS?.default), done = (v) => { layer.remove(); ui.endOpen = false; res(v); }, rows = Object.keys(STATS).filter((k) => typeof stats[k] === 'number' && (stats[k] > 0 || k === 'day'));
    const card = h('section.end', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t(won ? 'won' : 'died') }, paintScene(h('canvas.scene', { 'aria-hidden': 'true' }), won ? 'won' : 'over', 440, 440), h('div.tx', h('h2', E?.title ? L(E.title) : t(won ? 'won' : 'died')), h('div.scroll', { style: { display: 'grid', gap: '12px' } }, h('p.article', E?.text ? L(E.text) : t(won ? 'wonText' : 'diedText')), h('dl.stats', rows.map((k) => h('div', h('dt', pick(STATS[k])), h('dd.num', num(stats[k], 0)))))), h('div.acts', h('button.btn.main', { onclick: () => done('continue') }, t(won ? 'contWon' : 'contDay')), h('button.btn', { onclick: () => done('again') }, t('again')), h('button.btn', { onclick: () => done('title') }, t('toTitle')))));
    ground(card, 'slab', won ? 8 : 15); const layer = h('div.layer', { style: { background: won ? 'rgba(30,18,8,.35)' : 'rgba(12,8,5,.66)', zIndex: 40 } }, card); ui.endOpen = true; ui.el.append(layer); card.querySelector('.btn').focus({ preventScroll: true }); ui.trap = layer;
  });
}
