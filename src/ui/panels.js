// Stone slabs that open over the game: belongings, making, store, memory (journal), map, help, pause.
import { PIG } from './stone.js';
import { arrowFocus, clamp, ground, h, sign } from './dom.js';
import { FIRST, S, L, lang, low, MOTIF_NAMES, num, PHASE_LINES, pick, PLACES, t, tp, WHERE } from './strings.js';
import { icon, taskText, VITALS } from './hud.js';
import { langSeg, qualitySeg, seg } from './title.js';
import { mapPanel } from './map.js';
import { communityBody } from './community.js';
import { gradeMark } from './grade.js';
import { gradeOf, skillOf, stepsFor } from './hands.js';
import { houseBody, skillsBody } from './house.js';
import { roadBody } from './road.js';
import { yearBody } from './year.js';
import { WORKS } from './guide_data.js';
import { access, ACTIONS, grabKey, keyLabel, rebind, SIZES } from './access.js';
import { designTile } from './relief_draw.js';
import { carveTile } from './mini_carve.js';
import { ITEMS } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { SEASONS } from '../data/seasons.js';
import * as Content from '../data/content.js';

const GROOVE = [84, 66, 46], BONE = [242, 233, 214], CATS = ['tool', 'wear', 'food', 'ritual', 'raw', 'material'];
const NAV = [['inventory', 'bag', 'I'], ['craft', 'tools', 'U'], ['journal', 'tally', 'J'], ['community', 'bond', 'K'], ['map', 'mapSign', 'M'], ['help', 'question', 'H']];
const STATIONS = ['hand', 'hearth', 'grind', 'knap', 'hides', 'weave', 'trough'], PHASES = [['dawn', '05.00', '07.00'], ['morning', '07.00', '11.00'], ['noon', '11.00', '15.00'], ['afternoon', '15.00', '18.00'], ['evening', '18.00', '22.00'], ['night', '22.00', '05.00']];
export const FREEZES = { pause: 1, access: 1, help: 1, map: 1, journal: 1, community: 1, road: 1 };
const bar = (f, o) => h('span.groove', { style: { '--f': clamp(f).toFixed(3) }, ...o }, h('b'));
const cap = (s) => s.charAt(0).toLocaleUpperCase(lang.v === 'en' ? 'en' : 'tr') + s.slice(1);

export function createPanels(ui) {
  let cur = null, el = null, body = null, sig = '', tick = 0, prevFocus = null; const mem = { station: 'hand', recipe: null, item: null, jtab: 'today', card: null, amount: 1, view: 'near', person: null, plot: null, shape: 'round', ctab: 'people', place: null, to: null, mate: null };
  const st = () => ui.game?.state || {}, act = (n, ...a) => ui.actions[n]?.(...a), snd = (n) => ui.actions.sound?.(n);
  const itemsOf = (m) => Object.keys(m || {}).filter((i) => m[i] > 0 && ITEMS[i]).sort((a, b) => CATS.indexOf(ITEMS[a].cat) - CATS.indexOf(ITEMS[b].cat) || Object.keys(ITEMS).indexOf(a) - Object.keys(ITEMS).indexOf(b));
  function cell(id, n, o = {}) { const s = st(), I = ITEMS[id], d = o.dur !== false && I.dur && s.dur?.[id]; return h('button.cell', { 'data-fk': (o.key || 'i') + id, 'aria-pressed': o.sel ? 'true' : null, 'aria-label': `${L(I)}, ${n}`, title: L(I), onclick: o.onclick, ondblclick: o.ondblclick }, icon(id, 60), n > 1 && h('span.q.num', num(n, 0)), d ? bar(d / I.dur) : null, o.dur !== false && (s.hand === id || (s.wear?.[id])) ? h('span.worn', sign(s.hand === id ? 'hand' : 'check', 17)) : null, gradeMark(ui.game, id)); }

  // ------------------------------------------------------------- belongings
  function inventory() {
    const s = st(), ids = itemsOf(s.inv); if (!ids.includes(mem.item)) mem.item = ids[0] || null; const id = mem.item;
    const grid = ids.length ? h('div.grid', ids.map((i) => cell(i, s.inv[i], { sel: i === id, onclick: () => { mem.item = i; render(); }, ondblclick: () => primary(i)?.[1]() }))) : h('p.soft', t('emptyBag'));
    const left = h('div.main', { style: { flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0 } }, h('div.scroll', { style: { flex: 1 }, 'data-sc': 'inv' }, grid), h('div.weight', h('span', t('weight')), bar(s.load / s.cap, { role: 'img', 'aria-label': `${num(s.load)} / ${num(s.cap, 0)} kg` }), h('span.num', `${num(s.load)} / ${num(s.cap, 0)} kg`)));
    return [left, h('div.side.scroll', { 'data-sc': 'invd' }, id ? detail(id) : h('p.soft', t('pickItem')))];
  }
  function primary(id) {
    const s = st(), I = ITEMS[id]; if (id === 'snare') return [t('setSnare'), () => { close(); ui.actions.setSnare?.(); }]; if (id === 'waterskin') return [t('drink'), () => act('eat', 'waterskin'), !(s.sips > 0)]; if (I.food) return [t(id === 'brew' ? 'drink' : 'eat'), () => act('eat', id)];
    if (I.equip) return [t(s.hand === id ? 'unhold' : 'hold'), () => act('equip', id)]; if (I.wear) return [t(s.wear?.[id] ? 'unwear' : id === 'necklace' ? 'putOn' : 'wear'), () => act('wear', id)]; if (id === 'ochre') return [t(s.wear?.ochre ? 'unpaint' : 'paint'), () => act('wear', 'ochre')]; return null;
  }
  function effects(id) {
    const I = ITEMS[id], f = I.food, w = I.wear, out = []; const sg = (n) => (n > 0 ? '+' : '−') + Math.abs(n); if (f?.hunger) out.push(['haunch', `${t('hunger')} ${sg(f.hunger)}`]); if (f?.water) out.push(['drop', `${t('water')} ${sg(f.water)}`]); if (f?.warm) out.push(['flame', `${t('warmth')} ${sg(f.warm)}`]);
    if (w?.cold) out.push(['snow', t('coldGuard')]); if (w?.heat > 3) out.push(['sun', t('heatGuard')]); if (w?.bond || id === 'ochre') out.push(['bond', t('bondWear')]); if (id === 'basket') out.push(['bag', t('carryMore')]); if (id === 'waterskin') out.push(['drop', t('sips', { a: st().sips ?? 0, b: st().skinCap || 5 })]); return out;
  }
  const usedFor = (id) => RECIPES.filter((r) => r.in[id] || r.alt?.[id] || r.tool?.includes(id)).map((r) => low(L(ITEMS[Object.keys(r.out)[0]])));
  function detail(id) {
    const s = st(), I = ITEMS[id], n = s.inv[id], p = primary(id), fx = effects(id), used = usedFor(id), d = I.dur && s.dur?.[id];
    return h('div.detail', h('span.big', icon(id, 112)), h('h3', L(I)), h('p.soft.num', `${num(n, 0)} × ${num(I.w, 2)} kg`, s.hand === id ? `, ${low(t('inHand'))}` : s.wear?.[id] ? `, ${low(t('worn'))}` : ''), gradeOf(ui.game, id) != null ? h('div', gradeMark(ui.game, id, true), h('p.soft', t('gr' + gradeOf(ui.game, id)))) : null, fx.length ? h('ul.fx', fx.map(([g, x]) => h('li', sign(g, 20), x))) : null,
      d ? h('div', { style: { width: '100%' } }, h('span.soft', t('durability')), bar(d / I.dur, { role: 'img', 'aria-label': `${Math.round(d / I.dur * 100)}%` })) : null, used.length ? h('p.soft', t('usedIn') + [...new Set(used)].slice(0, 7).join(', ') + '.') : null,
      h('div.acts', p && h('button.btn.main', { onclick: p[1], disabled: p[2], 'data-fk': 'primary' }, p[0]), h('button.btn.sm', { 'data-fk': 'drop', onclick: () => { act('drop', id, 1); snd('pick'); } }, t('drop')), n > 1 && h('button.btn.sm', { 'data-fk': 'dropall', onclick: () => act('drop', id, n) }, t('dropAll'))));
  }
  // ------------------------------------------------------------- making
  function craft() {
    const here = cur.opts.station || 'hand', s = st(); if (!STATIONS.includes(mem.station)) mem.station = here; const at = mem.station, near = at === 'hand' || at === here, list = ui.game?.recipesAt?.(at) || RECIPES.filter((r) => r.station === at).map((recipe) => ({ recipe, ok: false, missing: [] }));
    if (!list.some((r) => r.recipe.id === mem.recipe)) mem.recipe = (list.find((r) => r.ok) || list[0])?.recipe.id; const R = list.find((r) => r.recipe.id === mem.recipe);
    const tabs = h('div.tabs.sub-tabs', { role: 'tablist', style: { margin: '0 0 6px', flexWrap: 'wrap', flex: 'none' } }, STATIONS.map((x) => h('button', { role: 'tab', 'aria-selected': String(x === at), 'data-fk': 'st' + x, style: x !== 'hand' && x !== here ? { opacity: .72 } : {}, onclick: () => { mem.station = x; mem.recipe = null; render(); } }, h('span.lb', x === 'hand' ? t('station_hand') : tp(PLACES, x)))));
    const rows = h('div.scroll.list', { style: { flex: '0 1 42%', minWidth: 0 }, cls: 'rl', 'data-sc': 'rc' + at }, list.map(({ recipe: r, ok }) => { const o = Object.keys(r.out)[0]; return h('button.row', { cls: ok && near ? '' : 'no', 'aria-pressed': String(r.id === mem.recipe), 'data-fk': 'r' + r.id, onclick: () => { mem.recipe = r.id; render(); } }, icon(o, 40), h('span', L(ITEMS[o]) + (r.out[o] > 1 ? ` × ${r.out[o]}` : '')), h('span.r', ok && near ? sign('check', 20) : null)); }));
    return [h('div', { style: { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, minWidth: 0 } }, tabs, h('div.pbody', rows, R ? recipe(R, near, at) : null))];
  }
  function recipe({ recipe: r, ok, missing = [], reason }, near, at) {
    const s = st(), o = Object.keys(r.out)[0], needs = [], use = r.alt && !Object.entries(r.in).every(([i, n]) => (s.inv?.[i] || 0) >= n) && Object.entries(r.alt).every(([i, n]) => (s.inv?.[i] || 0) >= n) ? r.alt : r.in; const mini = r.mini || (r.id === 'flour' ? 'grind' : null), mm = Math.round(r.hours * 60);
    for (const i in use) { const have = s.inv?.[i] || 0; needs.push([i, L(ITEMS[i]) + (r.alt ? ` ${t('or')} ${low(L(ITEMS[Object.keys(use === r.in ? r.alt : r.in)[0]]))}` : ''), `${num(have, 0)} / ${use[i]}`, have >= use[i], WHERE[i]]); }
    for (const i of r.tool || []) { const have = s.inv?.[i] > 0; needs.push([i, L(ITEMS[i]), t('tools'), have]); } if (r.water) { const bad = missing.some((m) => m.water); needs.push(['waterskin', t('sipsNeed'), String(r.water), ok || !bad]); }
    const lack = needs.filter((n) => !n[3] && n[4]), time = mm >= 60 ? `${Math.floor(mm / 60)} ${t('hours')}${mm % 60 ? ` ${mm % 60} ${t('minutes')}` : ''}` : `${mm} ${t('minutes')}`;
    const why = !near ? t('goTo', { s: low(t('station_' + at)) }) : !ok ? (reason ? L(reason) : t('missing')) : mini ? t('miniNote') : '';
    return h('div.scroll', { style: { flex: '1 1 58%', minWidth: 0 }, 'data-sc': 'rd' }, h('div.detail', h('div', { style: { display: 'flex', gap: '14px', alignItems: 'center' } }, h('span.big', { style: { margin: 0, width: '84px', height: '84px', flex: 'none' } }, icon(o, 84)), h('div', h('h3', L(ITEMS[o]) + (r.out[o] > 1 ? ` × ${r.out[o]}` : '')), h('p.soft', `${t('takes')} ${time}`), effects(o).length && ITEMS[o].food ? h('ul.fx', effects(o).map(([g, x]) => h('li', sign(g, 18), x))) : null)),
      h('div.need', needs.flatMap(([i, nm, q, good]) => [icon(i, 34), h('span', nm), h('span.num', { cls: good ? '' : 'bad' }, q)])), lack.length ? h('p.soft', t('where') + pick(lack[0][4]) + '.') : null, r.evidence ? evidence(r.evidence) : null, why && h('p', { cls: ok && near ? 'soft' : '' }, why),
      h('div.acts', h('button.btn.main', { disabled: !ok || !near, 'data-fk': 'make', onclick: () => make(r, mini) }, t('make')), mini && h('button.btn.sm', { disabled: !ok || !near, 'data-fk': 'quick', onclick: () => make(r, null) }, t('makeQuick')))));
  }
  let making = false;
  async function make(r, mini) {
    if (making) return; making = true; const keep = cur; try { let q = .5; if (mini) { el.style.visibility = 'hidden'; q = await ui.minigame(mini, { recipe: r.id, ...(mini === 'knap' && stepsFor(r.id) && { steps: stepsFor(r.id), skill: skillOf(ui.game, 'knap').tier, bonus: r.alt?.obsidian && Object.entries(r.in).some(([i, n]) => (st().inv?.[i] || 0) < n) ? .2 : 0 }), onStrike: () => snd(mini === 'knap' ? 'knap' : 'grind') }); } const res = await act('craft', r.id, q); if (res?.ok !== false && !mini) snd('pick'); } catch (e) { console.error(e); } finally { making = false; if (el) el.style.visibility = ''; } if (cur === keep) render();
  }
  // ------------------------------------------------------------- store
  function storage() {
    const s = st(), amt = (n) => (mem.amount === 'all' ? n : Math.min(n, mem.amount)), side = (title, m, fn, key, empty, extra) => { const ids = itemsOf(m); return h('section', h('div.bar', { style: { justifyContent: 'space-between', marginBottom: '6px' } }, h('h3', title), extra), h('div.scroll', { 'data-sc': key }, ids.length ? h('div.grid', ids.map((i) => cell(i, m[i], { key, dur: key === 'a', onclick: () => { act(fn, i, amt(m[i])); snd('pick'); } }))) : h('p.soft', empty))); };
    const seg = h('div.seg', { role: 'radiogroup', 'aria-label': t('amount') }, [1, 5, 'all'].map((v) => h('button', { role: 'radio', 'aria-checked': String(mem.amount === v), 'data-fk': 'am' + v, onclick: () => { mem.amount = v; render(); } }, v === 'all' ? t('all') : String(v))));
    return [h('div', { style: { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 } }, h('div.bar', { style: { marginBottom: '10px' } }, h('span.soft', t('storageHint')), h('span', { style: { marginLeft: 'auto' } }, t('amount')), seg), h('div.cols', side(t('onYou'), s.inv, 'store', 'a', t('emptyBag'), h('span.num.soft', `${num(s.load)} / ${num(s.cap, 0)} kg`)), side(t('inStore'), s.storage, 'take', 'b', t('emptyStore'))))];
  }
  // ------------------------------------------------------------- memory
  const EV = { strong: 3, debated: 2, reconstruction: 1 };
  function evidence(k) { const n = EV[k] || 1, m = h('span.marks.mk', { 'aria-hidden': 'true' }, [1, 2, 3].map((i) => { const s = sign('mark', 20, i <= n ? PIG.ochre : GROOVE, { dry: .2 }); if (i > n) s.style.opacity = .3; s.style.marginRight = '-8px'; return s; }), h('i', { style: { width: '8px' } })); return h('div.ev', m, h('p', t('ev_' + k), '. ', h('span.soft', t('evd_' + k)))); }
  function article(id) { const c = Content.KNOWLEDGE?.[id]; if (!c) return h('p.soft', t('noKnown')); return h('div.article', h('h3', { style: { fontSize: '23px' } }, L(c.title)), ...L(c.text).split('\n').filter(Boolean).map((x) => h('p', x)), h('hr.rule'), evidence(c.evidence || 'strong'), h('p.soft', { style: { fontSize: '14.5px' } }, [L(c.site), L(c.source)].filter(Boolean).join('. '))); }
  function journal() {
    const s = st(), tabs = h('div.tabs.sub-tabs', { role: 'tablist', style: { margin: '0 0 8px', flex: 'none' } }, [['today', 'today'], ['cards', 'knowledge'], ['stories', 'stories'], ['skills', 'skills'], ['year', 'yearTab']].map(([k, x]) => h('button', { role: 'tab', 'aria-selected': String(mem.jtab === k), 'data-fk': 'jt' + k, onclick: () => { mem.jtab = k; mem.card = null; render(); } }, h('span.lb', t(x))))); let inner;
    if (mem.jtab === 'today') {
      const day = h('ul.day', PHASES.map(([p, a, b]) => { const now = s.phase === p, P = Content.PHASE_TEXT?.[p]; return h('li', h('span.dot', sign({ dawn: 'flame', morning: 'gazelle', noon: 'sun', afternoon: 'tpillar', evening: 'hearth', night: 'moon' }[p], 28, now ? PIG.ochre : GROOVE, { dry: .2 })), h('div.c', { cls: now ? 'now' : '' }, h('h3', t(p), h('small.num', `${a}-${b}`)), h('p.soft', L(P?.line) || pick(PHASE_LINES[p])), (s.tasks || []).filter((x) => x.phase === p).map((x) => h('div.tk', sign(x.done ? 'check' : 'chevron', 18, x.done ? PIG.ochre : GROOVE, { dry: .1 }), h('span', taskText(x.id), x.goal > 1 && !x.done ? h('span.num', ` (${num(Math.floor(x.n), 0)}/${num(x.goal, 0)})`) : '', !x.done && taskText(x.id, 'hint') ? h('span.soft', { style: { display: 'block', fontSize: '14.5px', lineHeight: 1.35 } }, taskText(x.id, 'hint')) : ''))))); })), P = s.pillar || { stage: 0, progress: 0 };
      inner = h('div.pbody', h('div.scroll.main', { style: { flex: '1 1 62%' }, 'data-sc': 'day', tabindex: 0 }, day, h('p.soft', { style: { fontSize: '14px' } }, t('rhythmNote'))), h('div.side.scroll', { 'data-sc': 'pil' }, h('div.detail', h('h3', t('pillar')), carveTile(P.motif, 150, P.stage >= 3 ? (P.stage > 3 ? 1 : P.progress) : 0, P.stage, s.design), h('p', t('stage' + (P.stage || 0))), P.stage > 0 && P.stage < 4 ? bar(P.progress, { role: 'img', 'aria-label': `${Math.round(P.progress * 100)}%` }) : null, P.motif && h('p.soft', tp(MOTIF_NAMES, P.motif)), h('p.soft', `${L(SEASONS[s.season])}, ${low(t('dayN', { n: s.day }))}`))));
    } else if (mem.jtab === 'year') inner = yearBody({ ui });
    else if (mem.jtab === 'skills') inner = h('div.pbody', skillsBody(ui.game));
    else if (mem.jtab === 'cards') {
      const K = Content.KNOWLEDGE || {}, all = Object.keys(K), known = all.filter((k) => s.known?.includes(k)); if (!known.includes(mem.card)) mem.card = known[known.length - 1] || null; const listed = [...known].reverse();
      inner = known.length ? h('div.pbody', h('div.side.scroll.list', { 'data-sc': 'kl' }, h('p.soft', { style: { padding: '0 0 6px 8px' } }, t('knownOf', { a: known.length, b: all.length })), listed.map((k) => h('button.row', { style: { minHeight: '44px' }, 'aria-pressed': String(k === mem.card), 'data-fk': 'k' + k, onclick: () => { mem.card = k; render(); } }, L(K[k].title)))), h('div.scroll.main', { style: { flex: 1 }, 'data-sc': 'ka' + mem.card, tabindex: 0 }, article(mem.card))) : h('div', h('p', { style: { maxWidth: '56ch', marginBottom: '16px' } }, t('noKnown')), Object.keys(EV).map((k) => h('div', { style: { margin: '8px 0' } }, evidence(k))));
    } else {
      const heard = (Content.STORIES || []).filter((x) => s.known?.includes(x.card)); if (!heard.some((x) => x.id === mem.card)) mem.card = heard[0]?.id; const x = heard.find((y) => y.id === mem.card);
      inner = heard.length ? h('div.pbody', h('div.side.scroll.list', { 'data-sc': 'sl' }, heard.map((y) => h('button.row', { style: { minHeight: '44px' }, 'aria-pressed': String(y === x), 'data-fk': 's' + y.id, onclick: () => { mem.card = y.id; render(); } }, L(y.title)))), h('div.scroll.main', { style: { flex: 1 }, 'data-sc': 'sa' + x.id, tabindex: 0 }, h('div.article', h('h3', { style: { fontSize: '23px' } }, L(x.title)), x.pages.map((p) => h('p', L(p.text)))))) : h('p', { style: { maxWidth: '56ch' } }, t('noStories'));
    }
    return [h('div', { style: { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, minWidth: 0 } }, tabs, inner)];
  }
  // ------------------------------------------------------------- map
  let mapUp = null;
  function map() {
    const wrap = h('div.mapwrap'), side = h('div.side', { style: { flex: '0 0 210px', gap: '14px' } }, h('div.seg', { role: 'radiogroup', 'aria-label': t('map'), style: { flexDirection: 'column', alignItems: 'stretch' } }, [['near', 'mapNear'], ['far', 'mapFar']].map(([v, k]) => h('button', { role: 'radio', 'aria-checked': String(mem.view === v), 'data-fk': 'mv' + v, onclick: () => { mem.view = v; render(); } }, t(k)))), h('p.soft', h('span', sign('arrow', 20), ' ', t('you'))), mem.view === 'far' && h('p.soft', t('mapNote')), ui.getCtx?.()?.herdMarks && h('p.soft.herd', sign('gazelle', 22, PIG.ochre, { dry: .1, grow: 1 }), h('span', t('herds'))));
    const lay = () => { const w = wrap.clientWidth, hh = wrap.clientHeight; if (w < 40) return; const m = mapPanel(ui, mem.view, Math.floor(Math.min(w, hh, 760))); mapUp = m.update; wrap.replaceChildren(m.box); }; requestAnimationFrame(lay); wrap.onwheel = (e) => { const v = e.deltaY > 0 ? 'far' : 'near'; if (v !== mem.view) { mem.view = v; render(); } }; return [wrap, side];
  }
  // ------------------------------------------------------------- help
  /** the guide for the first steps can be opened again at any time */
  function guideToggle() { const on = ui.guide.toggle(); close(); if (on) ui.toast({ tr: S.gd_on[0], en: S.gd_on[1], kind: 'info' }); }
  function helpBody() {
    const K = (x) => (/^[A-Z]$/.test(x) ? keyLabel('Key' + x, lang.v) : x === 'Shift' ? keyLabel('ShiftLeft', lang.v) : x), k = (...a) => h('dt', a.map(K).map((x) => h('span.k', { cls: x.length > 2 ? 'w' : '' }, x))), d = (x) => h('dd', t(x)), touch = ui.touch, dl = touch ? h('dl.keys', h('dt', h('span.k.w', t('t_move'))), d('k_move'), h('dt', h('span.k.w', t('t_look'))), d('k_look'), h('dt', sign('hand', 28)), d('k_act'), h('dt', sign('bow', 28)), d('k_aim'), h('dt', sign('strike', 28)), d('k_fire'), h('dt', sign('run', 28)), d('k_run'), h('dt', sign('sneak', 28)), d('k_sneak'), h('dt', sign('eat', 28)), d('k_eat'), h('dt', sign('eye', 28)), d('k_view'), h('dt', sign('bond', 28)), d('t_community'))
      : h('dl.keys', k('W', 'A', 'S', 'D'), d('k_move'), k('Shift'), d('k_run'), k('C'), d('k_sneak'), k('E'), d('k_act'), k(t('rightMouse')), d('k_aim'), k(t('leftMouse')), d('k_fire'), k('1', '2', '3', '4'), d('k_quick'), k('F'), d('k_eat'), k('I', 'U', 'J', 'K', 'M'), d('k_panels'), k('V'), d('k_view'), k('P'), d('k_fps'), k('Esc'), d('k_pause'));
    const signs = h('ul.signs', [...VITALS.slice(0, 5), ['warmth', 'flame'], VITALS[5]].map(([v, g]) => h('li', sign(g, 32), h('div', h('b', t(v)), h('p', t('d_' + v))))));
    return h('div.pbody.helpb', h('div.scroll.main', { style: { flex: '1 1 50%' }, tabindex: 0 }, h('h3', { style: { marginBottom: '8px' } }, t('firstDay')), h('div', { style: { display: 'grid', gap: '6px', marginBottom: '18px' } }, FIRST.map((x) => h('p', pick(x)))), ui.game && (st().site?.id ?? 'home') === 'home' ? h('div.gbtn', h('button.btn.sm', { 'data-fk': 'guide', onclick: () => guideToggle() }, t(ui.guide?.on ? 'gd_stop' : 'gd_start')), h('p.soft', t('gd_note'))) : null, h('h3', { style: { marginBottom: '8px' } }, t('keysTitle')), dl), h('div.scroll', { style: { flex: '1 1 46%' }, tabindex: 0 }, ui.game ? null : h('p.soft', { style: { marginBottom: '14px' } }, t('gd_noteTitle')), h('h3', { style: { marginBottom: '10px' } }, t('worksTitle')), h('ul.signs.works', { style: { marginBottom: '20px' } }, WORKS.map(([g, id]) => h('li', sign(g, 30), h('div', h('b', t('w_' + id)), h('p', t('w_' + id + (touch && S['w_' + id + '_t'] ? '_t' : '_x'))))))), h('h3', { style: { marginBottom: '10px' } }, t('signsTitle')), signs));
  }
  // ------------------------------------------------------------- pause
  function pause() {
    const S = ui.settings, range = (key, lo, hi, step, name) => h('input', { type: 'range', min: lo, max: hi, step, value: S[key], 'aria-label': name, 'data-fk': key, oninput: (e) => ui.changeSetting(key, +e.target.value) });
    const inv = h('button.check', { role: 'checkbox', 'aria-checked': String(!!S.invert), 'data-fk': 'invert', onclick: () => { ui.changeSetting('invert', !S.invert); inv.setAttribute('aria-checked', String(!!S.invert)); } }, h('span.bx', sign('check', 24)), t('invert'));
    return [h('div.side', { style: { gap: '6px', flexBasis: '250px' } }, h('button.btn.main', { onclick: () => close(), 'data-fk': 'resume' }, t('resume')), h('button.btn', { onclick: () => act('save') }, t('save')), h('button.btn.alt', { onclick: () => open('help') }, t('how')), h('button.btn', { onclick: () => open('credits') }, t('credits')), h('button.btn.alt', { onclick: () => { close(); act('title'); } }, t('toTitle')), h('p.soft', { style: { fontSize: '14.5px', textAlign: 'center' } }, t('titleNote'))),
      h('div.scroll.main', { style: { flex: 1 } }, h('div.form', h('span', t('volume')), range('volume', 0, 1, .05, t('volume')), h('span', t('sens')), range('sens', .3, 2.5, .1, t('sens')), h('span', t('language')), langSeg(ui), h('span', t('graphics')), qualitySeg(ui)), inv, h('p.soft', { style: { marginTop: '8px', fontSize: '14.5px' } }, t('qualityNote')), h('div.bar', { style: { marginTop: '10px' } }, h('button.btn', { 'data-fk': 'access', onclick: () => open('access') }, t('access')), h('button.btn', { 'data-fk': 'measure', onclick: () => { close(); act('measure'); } }, t('m_go'))))];
  }
  // ------------------------------------------------------------- accessibility: also a sheet of the title
  function accessBody() {
    const row = (name, key, opts, note) => [h('span', t(name)), seg(t(name), opts, access[key], (v) => ui.setAccess({ [key]: v })), note && h('p.soft', t(note))], box = h('div.scroll.main', { style: { flex: 1 }, tabindex: 0, 'data-sc': 'acc' });
    const keys = h('div'), draw = (say, wait) => { keys.replaceChildren(h('h3', { style: { marginTop: '10px' } }, t('a_keys')), h('p.soft', { role: 'status', style: { fontSize: '14.5px' } }, say || t('a_keys_x')), h('div.akeys', ACTIONS.map((a) => { const b = h('button.btn.sm', { cls: wait === a ? 'wait' : '', 'data-fk': 'k' + a, 'aria-label': `${t('n_' + a)}: ${keyLabel(a, lang.v)}`, onclick: () => ask(a) }, wait === a ? t('a_wait') : keyLabel(a, lang.v)); return h('div', h('span', t('n_' + a)), b); })), Object.keys(access.keys).length ? h('button.btn.sm', { onclick: () => { ui.setAccess({ keys: {} }); draw(); } }, t('a_reset')) : ''); if (wait) keys.querySelector('.wait').focus({ preventScroll: true }); };
    const ask = (a) => { draw(null, a); grabKey((code, key) => { if (!keys.isConnected) return; if (code === 'Escape') return back(a); const K = rebind(access.keys, a, code, key === ' ' ? undefined : [...key].length === 1 ? key.toLocaleUpperCase(lang.v) : undefined); if (K) ui.setAccess({ keys: K }); back(a, K ? null : t('a_fixed')); }); }, back = (a, say) => { draw(say); keys.querySelector(`[data-fk=k${a}]`)?.focus({ preventScroll: true }); };
    box.append(h('div.acc', row('a_text', 'text', Object.keys(SIZES).map((v) => [v, t('a_' + v)])), row('a_contrast', 'contrast', [[false, t('a_normal')], [true, t('a_high')]]), row('a_calm', 'calm', [[false, t('a_normal')], [true, t('a_less')]], 'a_calm_x'), row('a_ease', 'ease', [['off', t('a_off')], ['calm', t('a_calmly')], ['slow', t('a_slowly')]], 'a_ease_x'), row('a_tap', 'tap', [[false, t('a_hold')], [true, t('a_once')]], 'a_tap_x'))); if (!ui.touch) { draw(); box.append(keys); } return box;
  }
  const community = () => communityBody({ ui, mem, render });
  const build = () => houseBody({ ui, mem, render, bar, act });
  const road = () => roadBody({ ui, mem, render, act });
  const BODY = { road, build, inventory, craft, storage, journal, community, map, help: () => [helpBody()], access: () => [accessBody()], pause, credits: () => [ui.creditsBody()] };

  // ------------------------------------------------------------- frame
  const signature = () => { const s = st(); return JSON.stringify([s.inv, s.storage, s.hand, s.wear, s.sips, s.dur, s.known?.length, s.tasks, s.pillar, s.phase, Math.round((s.load || 0) * 10), s.hearth?.lit, s.home?.lit, cur?.name === 'community' && s.community, cur?.name === 'community' && [s.network, s.site], cur?.name === 'road' && [s.vitals?.energy | 0, Math.floor((s.hour || 0) * 4), s.site], s.quality, s.house, cur?.name === 'build' && s.design, cur?.name === 'journal' && [s.skills, s.design, s.trial, s.day, s.year?.handover]]); };
  function render() {
    if (!cur) return; const f = document.activeElement?.dataset?.fk, inside = el?.contains(document.activeElement), sc = {}; el?.querySelectorAll('[data-sc]').forEach((x) => (sc[x.dataset.sc] = x.scrollTop)); mapUp = null; sig = signature(); const n = cur.name; grabKey(null); body.replaceChildren(...BODY[n]().filter(Boolean)); title.textContent = t(n);
    nav.replaceChildren(...(NAV.some((x) => x[0] === n) ? NAV.map(([k, g, key]) => h('button', { 'aria-current': k === n ? 'page' : null, 'aria-label': t(k), title: `${t(k)} (${keyLabel('Key' + key, lang.v)})`, 'data-fk': 'nav' + k, onclick: () => k !== n && open(k) }, sign(g, 21, k === n ? BONE : GROOVE, { dry: .1 }), h('span.lb', t(k)))) : []));
    for (const x of el.querySelectorAll('[data-sc]')) if (sc[x.dataset.sc]) x.scrollTop = sc[x.dataset.sc]; const back = f && el.querySelector(`[data-fk="${f}"]:not([disabled])`); if (back) back.focus({ preventScroll: true }); else if (inside || !el.contains(document.activeElement)) (el.querySelector('[data-fk=resume],[data-fk=work]:not([disabled]),[data-fk=start],[data-fk=depart]:not([disabled]),.cell,.row,.pers[aria-pressed=true],[aria-selected=true]') || closeB).focus({ preventScroll: true });
  }
  let title, nav, closeB;
  function open(name, opts = {}) {
    if (!BODY[name]) { if (name === 'motif') return motif(); return; } if (!el) prevFocus = document.activeElement; opts ||= {}; if (name === 'craft') { mem.station = opts.station || 'hand'; mem.recipe = null; } if (name === 'journal' && opts.tab) mem.jtab = opts.tab; if (name === 'community') { mem.person = opts.npc || mem.person; if (opts.tab || opts.npc) mem.ctab = opts.tab || 'people'; } if (name === 'build' && opts.plot) mem.plot = opts.plot;
    el?.remove(); cur = { name, opts }; title = h('h2'); nav = h('nav.tabs'); closeB = h('button.x', { 'aria-label': t('close'), onclick: () => close() }, sign('close', 24)); body = h('div.pbody'); const small = name === 'pause';
    const p = h('section.panel', { role: 'dialog', 'aria-modal': 'true', cls: small ? 'fit' : '', style: small ? { width: 'min(800px,100%)' } : {} }, h('header.phead', title, nav, closeB), body); if (small || name === 'storage' || name === 'credits' || name === 'access' || name === 'build' || name === 'road') closeB.style.marginLeft = 'auto'; ground(p, 'slab', { inventory: 5, craft: 9, storage: 11, journal: 14, community: 15, map: 6, help: 8, pause: 10, credits: 12, access: 16, build: 19, road: 22 }[name]); el = h('div.layer', { onpointerdown: (e) => { if (e.target === el) close(); } }, p); ui.el.append(el); p.setAttribute('aria-label', t(name)); render(); snd('cloth'); ui.sync?.();
  }
  function close() { if (!el) return; grabKey(null); el.remove(); el = cur = null; mapUp = null; ui.closedAt = performance.now(); if (prevFocus?.isConnected) prevFocus.focus?.({ preventScroll: true }); ui.opts.onResume?.(); }
  /** single knowledge stone, shown when something is examined */
  function card(id) { return new Promise((res) => { const c = Content.KNOWLEDGE?.[id]; if (!c) return res(); const done = () => { lay.remove(); ui.cardOpen = null; ui.closedAt = performance.now(); res(); }, box = h('section.talk', { role: 'dialog', 'aria-modal': 'true', 'aria-label': L(c.title), style: { alignSelf: 'center', margin: 0 } }, h('div.scroll', { tabindex: 0 }, article(id)), h('div.acts', { style: { justifyContent: 'flex-end' } }, h('button.btn.main', { onclick: done }, t('ok')))), lay = h('div.layer', { style: { zIndex: 28 } }, box); ground(box, 'slab', 17); ui.cardOpen = { el: lay, done }; ui.el.append(lay); box.querySelector('.btn').focus({ preventScroll: true }); snd('stone'); }); }
  /** ninth tile of the picker: the player's own drawing, or an empty stone that opens the editor */
  function ownTile(done, layer) {
    const wrap = h('div.own'), edit = async () => { const L0 = layer(); L0.hidden = true; let d = null; try { d = ui.actions.editDesign ? await ui.actions.editDesign() : await ui.reliefEditor({ design: st().design }); if (d && !ui.actions.editDesign) ui.game?.setDesign?.(d); } catch (e) { console.error(e); } L0.hidden = false; if (!L0.isConnected) return; if (d) return done('own'); fill(); wrap.querySelector('button').focus({ preventScroll: true }); };
    const fill = () => { const d = st().design; wrap.replaceChildren(h('button', { onclick: () => (st().design ? done('own') : edit()) }, d ? designTile(d, 236) : h('span.blank', sign('hammer', 64, GROOVE, { dry: .3 })), h('span', t('ownWork'))), ...(d ? [h('button.btn.sm', { onclick: edit }, t('edit'))] : [])); }; fill(); return wrap;
  }
  function motif() { return new Promise((res) => { const done = (v) => { lay.remove(); ui.cardOpen = null; ui.closedAt = performance.now(); if (v && v !== 'own') act('setMotif', v); res(v); }, box = h('section.panel.fit', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t('pickMotif'), style: { width: 'min(900px,100%)' } }, h('header.phead', h('h2', t('pickMotif')), h('button.x', { 'aria-label': t('close'), style: { marginLeft: 'auto' }, onclick: () => done(null) }, sign('close', 24))), h('div.scroll.motifs', Object.keys(MOTIF_NAMES).slice(0, 8).map((m) => h('button', { onclick: () => done(m) }, carveTile(m, 150, 1, 3), h('span', tp(MOTIF_NAMES, m)))), ownTile(done, () => lay))), lay = h('div.layer', { style: { zIndex: 28 } }, box); ground(box, 'slab', 18); ui.cardOpen = { el: lay, done: () => done(null) }; ui.el.append(lay); box.querySelector('.motifs button').focus({ preventScroll: true }); }); }
  return {
    open, close, render, card, motif, helpBody, accessBody, live(f) { mapUp = f; }, get name() { return cur?.name || null; }, get el() { return el; },
    update(dt) { if (!cur) return; if (cur.name === 'build') { const hid = ui.mini ? 'hidden' : ''; if (el.style.visibility !== hid) { el.style.visibility = hid; if (!hid) render(); } if (hid) return; } mapUp?.(); if ((tick -= dt) > 0) return; tick = .25; if (['inventory', 'craft', 'storage', 'journal', 'community', 'build', 'road'].includes(cur.name) && signature() !== sig) render(); },
    key(e) {
      if (!cur) return false; if (e.code === 'Escape') { close(); return true; } const hot = NAV.find((x) => 'Key' + x[2] === e.code); if (hot && cur.name !== 'pause') { hot[0] === cur.name ? close() : open(hot[0]); return true; } if (e.code.startsWith('Arrow')) return arrowFocus(el, e.code); return false;
    },
  };
}
