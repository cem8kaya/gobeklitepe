// One conversation: who they are, how close you are, and what you can do together. Opened by ui.villager().
import { ITEMS } from '../data/items.js';
import { arrowFocus, clamp, ground, h, sign } from './dom.js';
import { icon } from './hud.js';
import { portrait } from './portrait.js';
import { PIG, url } from './stone.js';
import { L, low, num, pick, SAY, t, WHERE } from './strings.js';
import * as Q from './social.js';
import { gradeMark } from './grade.js';

const GROOVE = [84, 66, 46], CAT = ['tool', 'wear', 'food', 'ritual', 'raw', 'material'];
/** painted face as an element */
export const face = (id, w, o = {}) => { const c = portrait(id, { w: Math.round(w * Math.min(2, Math.max(1.25, devicePixelRatio || 1))), ...o }); return h('img.face', { src: url(c), alt: '', draggable: 'false', style: { width: w + 'px', height: Math.round(w * c.height / c.width) + 'px' } }); };
/** five carved notches that fill with ochre */
export function notches(value, label, cls = '') { const f = Q.notchFill(value); return h('span.nts', { role: 'img', 'aria-label': label, cls }, [0, 1, 2, 3, 4].map((i) => h('i', { style: { '--f': clamp(f - i).toFixed(3) } }, h('b')))); }
export const levels = (n) => h('span.nts.lv', { role: 'img', 'aria-label': t('levelOf', { a: n }) }, [0, 1, 2].map((i) => h('i', { style: { '--f': i < n ? 1 : 0 } }, h('b'))));
const sorted = (m) => Object.keys(m || {}).filter((i) => m[i] > 0 && ITEMS[i]).sort((a, b) => CAT.indexOf(ITEMS[a].cat) - CAT.indexOf(ITEMS[b].cat));

export function createVillager(ui) {
  let S = null, tick = 0, hold = 0, mute = 0; const G = () => ui.game, st = () => ui.game?.state || {}, act = (n, ...a) => ui.actions[n]?.(...a), snd = (n) => ui.actions.sound?.(n);
  function open({ npc, line } = {}) {
    if (S) finish(); const back = document.activeElement;
    return new Promise((res) => { const P = Q.personOf(npc); S = { npc, P, view: 'main', line: L(line) || Q.greetOf(npc, Q.relationOf(G(), npc).tier), mood: null, give: {}, get: {}, busy: false, res, back, born: performance.now(), sig: '' };
      S.box = h('section.talk.vil', { role: 'dialog', 'aria-modal': 'true', 'aria-label': L(P.name) }); S.in = h('div.vin'); S.box.append(S.in); ground(S.box, 'slab', 13 + (P.id.length * 3 + +P.id.slice(1)) % 7); S.el = h('div.layer.vlay', S.box); ui.el.append(S.el); render(true); ui.sync?.(); });
  }
  function finish() { if (!S) return; const s = S; stopHold(); S = null; s.el.remove(); ui.closedAt = performance.now(); if (s.back?.isConnected) s.back.focus?.({ preventScroll: true }); ui.sync?.(); s.res(); }
  function go(view, line) { if (!S) return; S.view = view; S.note = S.info = S.gain = null; if (line != null) S.line = line; if (view === 'trade') { S.give = {}; S.get = {}; S.line = null; } render(true); snd('cloth'); }
  const up = () => (S.view.startsWith('lesson:') ? go('lessons', t('lessonsLead')) : S.view === 'main' ? finish() : go('main', Q.greetOf(S.npc, Q.relationOf(G(), S.npc).tier)));
  /** run an action from main; keeps the panel quiet while it is answered */
  async function ask(fn) { if (!S || S.busy) return null; const me = S; S.busy = true; me.box.classList.add('wait'); try { return await fn(); } catch (e) { console.error(e); return null; } finally { me.busy = false; me.box.classList.remove('wait'); } }

  // ---------------------------------------------------------------- frame
  function who(small) { const r = Q.relationOf(G(), S.npc); return h('aside.who', h('div.pt', face(S.npc, small ? 84 : 176)), h('div.idn', h('h2', L(S.P.name)), h('p.soft', L(S.P.roleName)), Q.isResident(S.npc) ? h('p.soft.from', t(Q.siteOf(G()) === 'home' ? 'p_guest' : 'p_lives', { p: Q.siteName(S.P.site) })) : S.npc === Q.companionOf(G()) ? h('p.soft.from', t('p_hereWith')) : null, notches(r.value, t('relation', { t: r.name })), h('p.tier', r.name))); }
  const back = () => h('button.btn.sm.bk', { 'data-fk': 'back', onclick: up }, sign('chevron', 15, GROOVE, { dry: .1, flip: -1 }), t('back'));
  const row = (key, n, label, right, on, o = {}) => h('button.opt', { 'data-fk': key, cls: o.cls || '', disabled: o.off, onclick: on }, n ? h('span.n.num', { 'aria-hidden': 'true' }, n) : null, o.sign && sign(o.sign, 28, o.off ? GROOVE : PIG.ochre, { dry: .2 }), h('span.lb', label, o.sub && h('small', o.sub)), right && h('span.r', right));
  const speech = (x) => h('p.line', { 'aria-live': 'polite' }, x);
  function render(fresh) {
    if (!S) return; const f = document.activeElement?.dataset?.fk, sc = {}; S.in.querySelectorAll('[data-sc]').forEach((x) => (sc[x.dataset.sc] = [x.scrollTop, x.scrollLeft])); S.sig = sigOf(); const v = S.view, B = v.startsWith('lesson:') ? lesson(v.slice(7)) : { main, trade, wish, jobs, lessons }[v](); S.box.classList.toggle('wide', v === 'trade'); S.box.dataset.view = v.split(':')[0]; S.in.replaceChildren(...B);
    for (const x of S.in.querySelectorAll('[data-sc]')) if (!fresh && sc[x.dataset.sc]) [x.scrollTop, x.scrollLeft] = sc[x.dataset.sc];
    const same = !fresh && f && S.in.querySelector(`[data-fk="${f}"]:not([disabled])`); (same || S.in.querySelector('.opt:not([disabled]),.cell,.btn.main:not([disabled]),.btn') || S.box).focus?.({ preventScroll: true });
  }
  // ---------------------------------------------------------------- views
  function main() {
    const id = S.npc, far = Q.isResident(id) || Q.siteOf(G()) !== 'home', kid = S.P.age === 'child', req = Q.requestOf(G(), id), help = Q.helperOf(G(), id), sl = Q.helperSlots(G()), s = st(), O = []; let n = 0; const add = (k, label, right, on, o) => O.push(row(k, ++n, label, right, on, o));
    add('chat', t('chat'), null, async () => { const me = S, r = await ask(() => act('chat', id)); if (S !== me) return; S.line = L(r) || t('noTalk'); S.fresh = true; render(); });
    add('trade', t('trade'), null, () => go('trade'));
    if (req) { const a = Q.have(G(), req.item), ok = a >= req.n; add('wish', h('span', t('wish')), [icon(req.item, 30), h('span.num', { cls: ok ? 'ready' : '' }, `${Math.min(a, req.n)} / ${req.n}`)], () => go('wish', Q.askLine(id, req.item))); }
    if (!kid && !far) add('work', t('askWork'), help ? h('span.soft', t('returns', { w: Q.backAt(help.until, s.day, s.hour) })) : sl.max ? h('span.soft.num', `${sl.used} / ${sl.max}`) : null, () => go('jobs', help ? t('atWork', { j: low(Q.jobName(help.job)), w: Q.backAt(help.until, s.day, s.hour) }) : t('jobsLead')));
    if (kid && !far) add('teach', t('teach'), Q.taughtToday(G(), id) ? h('span.soft', t('taughtToday')) : Q.canTeach(G(), id) ? sign('check', 18) : null, () => go('lessons', t('lessonsLead')));
    add('leave', t('leave'), null, finish); const V = Q.visitOf(G(), id), items = V && !V.said ? Object.entries(Q.giftOf(V)) : [], gift = items.length ? h('div.vgift', h('span.soft', t('p_brought') + ':'), items.map(([i, k]) => h('span', icon(i, 36), h('span', ` ${k} × ${L(ITEMS[i])}`)))) : null; S.n = n; const p = speech(S.line); if (S.fresh) { p.classList.add('new'); S.fresh = false; }
    return [who(), h('div.say', h('div.scroll.words', { 'data-sc': 'w' }, p, gift), h('div.opts', O))];
  }
  function wish() {
    const id = S.npc, req = Q.requestOf(G(), id); S.n = 0; if (!req || S.gain) return [who(true), h('div.say', h('div.scroll.words', speech(S.line), S.gain?.items && Object.keys(S.gain.items).length ? h('div.gain', h('p.soft', t('inReturn')), h('div.gi', Object.entries(S.gain.items).filter(([i]) => ITEMS[i]).map(([i, n]) => h('span', icon(i, 40), h('span', `${n} × ${L(ITEMS[i])}`))))) : null), h('div.acts', back()))];
    const a = Q.have(G(), req.item), ok = a >= req.n, src = WHERE[req.item];
    return [who(true), h('div.say', h('div.scroll.words', { 'data-sc': 'w' }, speech(S.line), h('div.wq', h('span.big', icon(req.item, 84)), h('div', h('h3', `${req.n} × ${L(ITEMS[req.item])}`), h('p.num', { cls: ok ? '' : 'short' }, t('youHave', { a: num(a, 0), b: req.n })), h('p.soft', Q.waitsText(req, st().day || 0)))), !ok && src ? h('p.soft', t('where') + pick(src) + '.') : null, h('p.soft', t('thanksHint')), S.note && h('p.short', { role: 'status' }, S.note)), h('div.acts', back(), h('button.btn.main', { disabled: !ok, 'data-fk': 'give', onclick: async () => { const me = S, r = await ask(() => act('fulfil', req.id)); if (S !== me) return; if (r?.ok === false || !r) { S.note = L(r?.reason) || t('cannotNow'); return render(); } S.gain = r.reward || {}; S.line = Q.thanksLine(id); snd('pick'); render(true); } }, ok ? t('giveIt') : t('stillShort'))))];
  }
  function jobs() {
    const id = S.npc, s = st(), help = Q.helperOf(G(), id), sl = Q.helperSlots(G()), list = help ? [] : Q.jobsFor(G(), id).sort((a, b) => b.ok - a.ok || (b.ok && b.good) - (a.ok && a.good)); S.n = list.length;
    return [who(true), h('div.say', h('div.scroll.words', { 'data-sc': 'w' }, speech(S.line), S.info && help && h('p.soft', S.info), S.note && h('p.short', { role: 'status' }, S.note), h('div.opts', { cls: 'jobs' }, list.map((j, i) => row('j' + j.id, i + 1, h('span', Q.jobName(j.id)), j.ok ? h('span.soft', t('returns', { w: Q.backAt(j.hours, s.day, s.hour) })) : null, async () => { const me = S, r = await ask(() => act('assignJob', id, j.id)); if (S !== me) return; if (!r || r.ok === false) { S.note = L(r?.reason) || Q.jobLine(id, 'refuse'); return render(); } S.note = null; S.line = Q.jobLine(id, 'accept'); if (r.until) S.info = t('atWork', { j: low(Q.jobName(j.id)), w: Q.backAt(r.until, s.day, s.hour) }); snd('pick'); render(true); }, { sign: Q.JOB_SIGN[j.id], off: !j.ok, sub: j.ok ? (j.good ? t('skilled') : null) : L(j.reason) || t('cannotNow') })))), h('div.acts', back(), sl.max ? h('span.soft.num.sl', t('slots', { a: sl.used, b: sl.max })) : null))];
  }
  function lessons() {
    const list = Q.lessonsFor(G(), S.npc); S.n = list.length;
    return [who(true), h('div.say', h('div.scroll.words', { 'data-sc': 'w' }, speech(S.line), h('div.opts', { cls: 'jobs' }, list.map((l, i) => row('l' + l.id, i + 1, h('span', Q.lessonName(l.id)), levels(l.level), () => go('lesson:' + l.id, Q.lessonIntro(l.id)), { sign: Q.LESSON_SIGN[l.id], sub: l.ok ? L(Q.LESSONS_DATA[l.id]?.perk) : L(l.reason) || L(Q.LESSONS_DATA[l.id]?.perk) })))), h('div.acts', back()))];
  }
  function lesson(id) {
    const l = Q.lessonsFor(G(), S.npc).find((x) => x.id === id) || { id, level: 0 }, D = Q.LESSONS_DATA[id]; S.n = 0;
    return [who(true), h('div.say', h('div.scroll.words', speech(S.line), S.note && h('p', { role: 'status', cls: S.up ? 'upd' : 'short' }, S.note), h('div.wq', h('span.big', sign(Q.LESSON_SIGN[id], 64)), h('div', h('h3', Q.lessonName(id)), levels(l.level), h('p.soft', t('brings') + L(D?.perk))))), h('div.acts', back(), S.done === id ? null : h('button.btn.main', { disabled: !l.ok, 'data-fk': 'begin', onclick: () => run(id) }, l.ok ? t('begin') : L(l.reason) || t('cannotNow'))))];
  }
  async function run(id) { // main plays the mini-game over us and answers with the rule's result
    const me = S; S.up = false; const r = await ask(() => act('teach', S.npc, id)); if (S !== me) return; S.el.style.visibility = ''; if (!r || r.ok === false) { S.note = L(r?.reason) || t('cannotNow'); return render(true); }
    S.up = !!r.up; S.note = r.up ? `${t('lessonUp')} ${t('levelOf', { a: r.level ?? 0 })}.` : t('levelOf', { a: r.level ?? 0 }) + '.'; S.line = L(r.line) || Q.lessonLine(id, r.up ? 'up' : 'done'); S.done = id; render(true); S.done = null;
  }
  // ---------------------------------------------------------------- exchange: two hides between two people
  function shift(from, id, n) { const map = from === 'pack' || from === 'give' ? S.give : S.get, V = S.V, max = from === 'pack' ? Q.have(G(), id) : from === 'stock' ? V.stock.find((x) => x.id === id)?.n || 0 : 0; const cur = map[id] || 0, add = from === 'pack' || from === 'stock'; const to = add ? Math.min(max, cur + n) : Math.max(0, cur - n); if (to === cur) return false; if (to) map[id] = to; else delete map[id]; S.line = null; S.note = null; S.mood = null; render(); return true; }
  const stopHold = () => { clearTimeout(hold); hold = 0; };
  function cell(from, id, n, liked) {
    const key = from + id, go1 = (k) => { if (shift(from, id, k)) snd('pick'); }; return h('button.cell', { 'data-fk': key, 'aria-label': `${L(ITEMS[id])}, ${n}${liked ? ', ' + t('liked') : ''}`, title: ui.touch ? null : L(ITEMS[id]), oncontextmenu: (e) => e.preventDefault(),
      onpointerdown: (e) => { if (e.button) return; stopHold(); const rep = (k) => { mute = performance.now() + 1e6; if (!S || !shift(from, id, k > 7 ? 3 : 1)) return stopHold(); hold = setTimeout(rep, 130, k + 1); }; hold = setTimeout(rep, 400, 0); },
      onclick: (e) => { stopHold(); if (performance.now() < mute) { mute = 0; return; } go1(e.shiftKey ? 5 : 1); } }, icon(id, 56), n > 1 && h('span.q.num', num(n, 0)), from !== 'stock' && from !== 'get' && gradeMark(G(), id), liked && h('i.like', { 'aria-hidden': 'true' }));
  }
  function trade() {
    const id = S.npc, g = G(), s = st(), V = (S.V = Q.barterView(g, id)), nm = L(S.P.name), title = h('div.th', back(), h('h2', t('trade')), h('span.soft.thw', nm)); S.n = 0;
    if (V.closed) return [who(true), h('div.say', h('div.scroll.words', speech(L(V.closed))), h('div.acts', back()))];
    for (const i in S.give) { const m = Q.have(g, i); if (m <= 0) delete S.give[i]; else S.give[i] = Math.min(m, S.give[i]); } for (const i in S.get) { const m = V.stock.find((x) => x.id === i)?.n || 0; if (m <= 0) delete S.get[i]; else S.get[i] = Math.min(m, S.get[i]); }
    const nG = Object.keys(S.give).length, nT = Object.keys(S.get).length, M = Q.moodOf(g, id, S.give, S.get), mood = nG || nT ? M.mood : 'empty', load = (s.load || 0) - Q.weightOf(S.give) + Q.weightOf(S.get), heavy = nT > 0 && load > (s.cap || 1e9) && load > (s.load || 0), gift = nG > 0 && !nT, shown = S.done2 || mood;
    const like = new Set(V.likes || []), quote = S.note || S.line || (heavy ? t('tooHeavy') : gift ? t('giftNote') : nG || nT ? Q.barterLine(id, mood) : like.size ? t('likes') + [...like].filter((i) => ITEMS[i]).map((i) => low(L(ITEMS[i]))).join(', ') + '.' : Q.barterLine(id, 'open'));
    const grid = (from, list, empty, sc) => h('div.scroll.goods', { 'data-sc': sc }, list.length ? h('div.grid', list.map(([i, n]) => cell(from, i, n, from !== 'stock' && from !== 'get' && like.has(i)))) : h('p.soft', empty));
    const mat = (from, m, name) => { const el = h('div.mat', { role: 'group', 'aria-label': name, cls: from }, h('span.mt', name), !sorted(m).length && from === 'give' && h('p.mh', t(ui.touch ? 'tradeTap' : 'tradeKeys')), h('div.mc', { 'data-sc': 'm' + from }, sorted(m).map((i) => cell(from, i, m[i], from === 'give' && like.has(i))))); ground(el, 'hide', from === 'give' ? 4 : 9); return el; };
    const left = (m, all) => sorted(all).map((i) => [i, all[i] - (m[i] || 0)]).filter((x) => x[1] > 0), stock = Object.fromEntries(V.stock.map((x) => [x.id, x.n]));
    return [title, h('div.trade',
      h('section.yours', h('h3', t('yourThings')), grid('pack', left(S.give, s.inv || {}), t('emptyBag'), 'pk')), h('section.theirs', h('h3', t('theirThings', { n: nm })), grid('stock', left(S.get, stock), t('noSpare'), 'sk')), mat('give', S.give, t('youGive')), mat('get', S.get, t('youGet')),
      h('div.mood', { cls: shown }, face(id, 104, { crop: 'face', mood: shown, sign: false }), h('div.mw', h('b', { role: 'status' }, t('mood_' + shown)), !nG && !nT && !S.line && !S.note && like.size > 0 && h('p.op', Q.barterLine(id, 'open')), h('p', { cls: S.note || heavy ? 'short' : 'soft' }, quote)), h('button.btn.main', { 'data-fk': 'deal', disabled: !(M.ok ?? (mood === 'fair' || mood === 'generous')) || !nG || heavy, onclick: () => deal(gift) }, t(gift ? 'giveIt' : 'deal'))),
      h('div.weight', h('span', t('weight')), h('span.groove', { cls: heavy ? 'over' : '', style: { '--f': clamp(load / (s.cap || 1)).toFixed(3) } }, h('b')), h('span.num', { cls: heavy ? 'short' : '' }, `${num(load)} / ${num(s.cap || 0, 0)} kg`)))];
  }
  async function deal(gift) {
    const me = S, mood = Q.moodOf(G(), S.npc, S.give, S.get).mood, r = await ask(() => act('barter', S.npc, { ...S.give }, { ...S.get })); if (S !== me) return; if (!r || r.ok === false) { S.note = L(r?.reason) || Q.barterLine(S.npc, 'refuse'); return render(); }
    S.give = {}; S.get = {}; S.note = null; S.line = gift ? Q.thanksLine(S.npc) : Q.barterLine(S.npc, mood === 'generous' ? 'generous' : 'fair'); S.done2 = mood === 'generous' || gift ? 'generous' : 'fair'; snd('pick'); render(); S.done2 = null; S.keep = 1;
  }
  const sigOf = () => { const s = st(), c = s.community; return JSON.stringify([s.inv, c?.rel?.[S.npc], c?.helpers, c?.stock?.[S.npc], c?.lessons?.[S.npc], c?.taught?.[S.npc], c?.requests?.length, c?.requests?.filter((r) => r.state !== 'open').length, s.network?.visitors?.map((v) => v.npc + !!v.said).join(), Math.floor((s.hour || 0) * 2), S.view === 'trade' && !!Q.barterView(G(), S.npc).closed]); };
  addEventListener('pointerup', () => { stopHold(); if (mute > performance.now()) mute = performance.now() + 60; }, true); // only the click that ends a hold is ignored
  addEventListener('pointercancel', () => { stopHold(); mute = 0; }, true); addEventListener('blur', stopHold);
  return {
    open, close: finish, relang: () => S && render(), get el() { return S?.el || null; }, get npc() { return S?.npc || null; }, get view() { return S?.view; },
    update(dt) { if (!S) return; const hid = ui.mini ? 'hidden' : ''; if (S.el.style.visibility !== hid) S.el.style.visibility = hid; if (S.busy || ui.mini || hold || (tick -= dt) > 0) return; tick = .3; if (sigOf() !== S.sig) { if (S.keep) { S.keep = 0; S.sig = sigOf(); return; } render(); } },
    key(e) { const d = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (e.code === 'Escape') { up(); return true; } if (d) { if (S.view !== 'trade' && +d[2] <= S.n && performance.now() - S.born > 120) { const b = S.in.querySelectorAll('.opt')[d[2] - 1]; if (b && !b.disabled) b.click(); } return true; } return e.code.startsWith('Arrow') ? arrowFocus(S.box, e.code) : false; },
  };
}
