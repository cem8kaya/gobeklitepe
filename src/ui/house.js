// The house panel: choose a plot and a shape, bring material, work, furnish. Reads the rules through hands.js.
import { ITEMS } from '../data/items.js';
import { clamp, h, sign } from './dom.js';
import * as K from './hands.js';
import { BH, BW, planArt, sectionArt } from './house_art.js';
import { icon } from './hud.js';
import { mapPanel } from './map.js';
import { PIG } from './stone.js';
import { L, low, t } from './strings.js';
const GROOVE = [84, 66, 46], STAGE_SIGN = { pit: 'pitSign', wall: 'wallSign', frame: 'frameSign', roof: 'roofSign' };
export function houseBody({ ui, mem, render, bar, act }) {
  const g = ui.game, s = g?.state || {}, v = K.houseView(g); return v ? (v.done ? furnish(v) : site(v)) : choose();

  // ------------------------------------------------------------- no house yet: where and how
  function choose() {
    if (!K.PLOTS.some((p) => p.id === mem.plot)) mem.plot = K.PLOTS[0].id; if (!K.HOUSE_SHAPES[mem.shape]) mem.shape = 'round'; const wrap = h('div.strip'); let up = null;
    const lay = () => { const w = wrap.clientWidth; if (w < 60) return requestAnimationFrame(lay); const S = Math.min(w, 600), m = mapPanel(ui, 'near', S, K.PLOTS.map((p) => [p.x, p.z])), top = m.Y(-62), hh = Math.min(wrap.clientHeight || 1e9, m.Y(58) - top); m.box.style.marginTop = -top + 'px'; for (const p of K.PLOTS) { const on = p.id === mem.plot, b = h('button.plot', { cls: on ? 'on' : '', 'aria-pressed': String(on), 'data-fk': 'pl' + p.id, onclick: () => { mem.plot = p.id; render(); }, style: { left: m.X(p.x) + 'px', top: m.Y(p.z) + 'px' } }, h('i', sign('house', 24, on ? [242, 233, 214] : PIG.ochre, { dry: .1, grow: 1 })), h('span', L(p))); m.box.append(b); } const vw = h('div.sv', { style: { width: S + 'px', height: hh + 'px' } }, m.box); wrap.replaceChildren(vw); up = m.update; ui.panels.live?.(up); const f = mem.refocus && wrap.querySelector(`[data-fk="${mem.refocus}"]`); f?.focus?.({ preventScroll: true }); mem.refocus = null; }; mem.refocus = document.activeElement?.dataset?.fk?.startsWith('pl') ? document.activeElement.dataset.fk : null; requestAnimationFrame(lay);
    const shapes = h('div.shapes', { role: 'radiogroup', 'aria-label': t('b_shape') }, Object.keys(K.HOUSE_SHAPES).map((id) => h('button.shp', { role: 'radio', 'aria-checked': String(id === mem.shape), 'data-fk': 'sh' + id, onclick: () => { mem.shape = id; render(); } }, planArt(id, 96, 78), h('span', L(K.HOUSE_SHAPES[id])))));
    return [h('div.main.hmap', h('h3', t('b_where')), wrap), h('div.side.hside', h('div.scroll', { 'data-sc': 'hs' }, h('h3', t('b_shape')), shapes, h('p', K.plotText(mem.plot) || K.stageText('pit')), h('p.soft', t('b_startNote'))), h('div.acts', h('button.btn.main', { 'data-fk': 'start', onclick: () => { act('houseStart', mem.plot, mem.shape); render(); } }, t('b_start'))))];
  }
  function picture(v) { const f = h('div.hsec'), c = sectionArt({ shape: v.H.shape, stage: v.stage, work: v.work, furniture: v.H.furniture || [], design: s.design }), o = h('canvas', { width: c.width, height: c.height, role: 'img', 'aria-label': `${t('build')}, ${v.S ? L(v.S) : t('b_done')}`, style: { aspectRatio: `${BW}/${BH}` } }); o.getContext('2d').drawImage(c, 0, 0); f.append(o); return f; }
  function where(v) { return h('p.soft', `${L(K.plotOf(v.H.plot))}, ${low(L(K.HOUSE_SHAPES[v.H.shape]))}`); }
  // ------------------------------------------------------------- building
  function site(v) {
    const ladder = h('ol.stg', K.HOUSE_STAGES.map((S, i) => h('li', { cls: i < v.stage ? 'done' : i === v.stage ? 'now' : '', 'aria-current': i === v.stage ? 'step' : null }, h('i', sign(STAGE_SIGN[S.id], 30, i <= v.stage ? PIG.ochre : GROOVE, { dry: .15 })), h('span', L(S)))));
    const give = (n, key, k) => h('button.btn.sm', { 'data-fk': 'gv' + key + n.id, onclick: () => { act('houseDeliver', n.id, k); render(); } }, t(key, { n: k })), offers = (n) => { const left = n.need - n.have, a = Math.min(left, n.pack), b = Math.min(left, n.pack + n.store); return [a > 0 && give(n, 'fromPack', a), b > a && give(n, a ? 'giveAll' : 'fromStore', b)].filter(Boolean); }; // the rules take from the pack first
    const needs = v.need.length ? h('div.hneed', v.need.map((n) => { const ok = n.have >= n.need, a = offers(n); return h('div.hn', { cls: ok ? 'ok' : '' }, icon(n.id, 38), h('div', h('span', L(ITEMS[n.id]), h('span.num.soft', ` ${n.have} / ${n.need}`)), bar(n.have / n.need)), h('div.hg', ok ? h('span.soft.okk', sign('check', 20), t('delivered')) : a.length ? a : h('span.soft', t('noneLeft')))); })) : h('p.soft', t('b_nothing'));
    const w = v.S.work > 1 || v.work > 0 ? t('b_sessions', { a: t('work' + (v.work < .34 ? 0 : v.work < .75 ? 1 : 2)) }) : '';
    return [h('div.main.hmain', picture(v), ladder), h('div.side.hside', h('div.scroll', { 'data-sc': 'hb' + v.stage, tabindex: 0 }, h('h3', K.stageText(v.S.id, 'title')), h('p', K.stageText(v.S.id)), h('h4', t('b_needs')), needs, w && h('p.soft', w), v.work > 0 && bar(v.work, { role: 'img', 'aria-label': Math.round(v.work * 100) + '%' }), h('p.soft.hhelp', sign('bond', 22), h('span', t('b_help')))), h('div.acts.hact', h('button.btn.main', { disabled: !v.ready || !!v.reason, 'data-fk': 'work', onclick: () => work() }, t('b_work')), h('p.soft', v.reason && v.ready ? v.reason : t(v.ready ? 'b_ready' : 'b_short'))))];
  }
  async function work() { if (mem.working) return; mem.working = true; try { await act('houseWork'); } catch (e) { console.error(e); } finally { mem.working = false; render(); } }
  // ------------------------------------------------------------- living there
  function furnish(v) {
    const own = v.H.furniture || [], c = clamp(v.H.comfort || 0, 0, 100), row = (id) => { const F = K.HOUSE_FURNITURE[id], on = own.includes(id), ok = !on && K.canFurnish(g, id), slab = id === 'slab', draw = slab && !on && !s.design;
      return h('div.fur', { cls: on ? 'ok' : '' }, h('div', h('b', L(F)), h('p.soft', K.furnitureText(id)), on ? null : h('div.fn', Object.entries(F.need).map(([i, n]) => { const have = (s.inv?.[i] || 0) + (s.storage?.[i] || 0); return h('span', { cls: have >= n ? '' : 'bad', title: L(ITEMS[i]) }, icon(i, 26), h('span.num', `${L(ITEMS[i])} ${Math.min(have, n)}/${n}`)); }))), h('div.hg', on ? h('span.soft.okk', sign('check', 20), t('placed')) : draw ? h('button.btn.sm', { 'data-fk': 'draw', onclick: () => redraw() }, t('b_draw')) : h('button.btn.sm', { 'data-fk': 'fu' + id, disabled: !ok, onclick: () => { act('houseFurnish', id); render(); } }, t('place')), slab && (on || s.design) ? h('button.btn.sm', { 'data-fk': 'redraw', onclick: () => redraw() }, t('b_redraw')) : null)); };
    return [h('div.main.hmain', picture(v), h('div.hcom', h('h3', K.comfortWord(c)), where(v), h('p', t('b_done')))), h('div.side.hside', h('h3', t('b_furnish')), h('div.scroll', { 'data-sc': 'hf', tabindex: 0 }, Object.keys(K.HOUSE_FURNITURE).sort((a, b) => own.includes(a) - own.includes(b)).map(row)))];
  }
  async function redraw() { const d = ui.actions.editDesign ? await ui.actions.editDesign() : await ui.reliefEditor({ design: s.design }); if (d && !ui.actions.editDesign) g.setDesign?.(d); render(); }
}
/** six skills with their tier in words and notches */
export function skillsBody(game, bar) {
  return h('div.scroll.main', { style: { flex: 1 }, 'data-sc': 'sk', tabindex: 0 }, h('p.soft', { style: { marginBottom: '12px' } }, t('skillsNote')), h('div.skl', K.SKILL_IDS.map((id) => { const k = K.skillOf(game, id), f = K.skillFill(k.value); return h('div.sk', h('i.ski', sign(K.SKILL_SIGN[id], 44, k.tier ? PIG.ochre : GROOVE, { dry: .25 })), h('div', h('div.skh', h('h3', L(K.SKILLS[id])), h('span.nts', { role: 'img', 'aria-label': k.name }, [0, 1, 2, 3].map((i) => h('i', { style: { '--f': clamp(f - i).toFixed(3) } }, h('b'))))), h('p.skt', k.name, h('span.soft', k.next ? `. ${t('skillNext', { t: k.next })}` : `. ${t('skillTop')}`)), h('p.soft', K.skillIntro(id)))); })));
}
