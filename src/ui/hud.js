// The heads-up display: river pebbles for the body, a sun arc for time, soot strips for words.
import { FIG } from './figures.js';
import { PIG, pigment, url } from './stone.js';
import { clamp, h, sign } from './dom.js';
import { L, lang, low, num, pick, placeName, t } from './strings.js';
import { ENCLOSURE, HEARTH, HOUSES, KARAHAN, KITE, PLOTS, LAKE, QUARRY, SAYBURC, SPRING, STATIONS, FLINT, OCHRE, STREAM_PTS, ROAD, SITE, TRIAL_PLOT, onLayout } from '../world/layout.js';
import { sunTimes } from '../core/astro.js';
import { ITEMS } from '../data/items.js';
import { SEASONS } from '../data/seasons.js';
import { SEASON_DAYS } from '../data/year.js';
import { itemIconURL } from '../props/icons.js';
import { FAMILY } from './style.js';
import * as Q from './social.js';
import { gradeMark } from './grade.js';
import { portrait } from './portrait.js';
import * as Content from '../data/content.js';
import { keyLabel, wordScale } from './access.js';

export const VITALS = [['health', 'heart'], ['hunger', 'haunch'], ['water', 'drop'], ['energy', 'foot'], ['bond', 'bond'], ['breath', 'breath']];
const LOW = { health: 30, hunger: 28, water: 28, energy: 22, bond: 12, breath: 18 }, CRIT = { health: 14, hunger: 11, water: 11, energy: 9 };
const BONE = [242, 233, 214], GROOVE = [84, 66, 46];
export const icon = (id, s) => h('img', { src: itemIconURL(id, s * 2), alt: '', draggable: 'false' });
/** places shown on the compass: [x, z, name, sign, range] */
const STREAM_MID = [], COMPASS = [];
onLayout(() => { STREAM_MID.splice(0, 9, ...STREAM_PTS.slice(1, 7)); COMPASS.length = 0; COMPASS.push(
  [HEARTH.x, HEARTH.z, 'hearth', 'hearth', 260], [HOUSES[0].x, HOUSES[0].z, 'home', 'house', 260], [ENCLOSURE.x, ENCLOSURE.z, 'enclosure', 'tpillar', 200], [QUARRY.x, QUARRY.z, 'quarry', 'stone', 150],
  [KARAHAN.x, KARAHAN.z, 'karahan', SITE.id === 'cakmaktepe' ? 'skullSign' : SITE.id === 'karahantepe' ? 'faceSign' : 'tpillar', 60], [SAYBURC.x, SAYBURC.z, 'sayburc', { karahantepe: 'faceSign', cakmaktepe: 'basket', sayburc: 'leopard' }[SITE.id] || 'quern', 60], ...(SITE.id === 'home' ? [[STATIONS.storage.x, STATIONS.storage.z, 'storage', 'bag', 45]] : []), [STATIONS.grind.x, STATIONS.grind.z, 'grind', 'ear', 32], [STATIONS.knap.x, STATIONS.knap.z, 'knap', 'flintSign', 32],
  ...(SITE.id === 'home' ? [[KITE.x, KITE.z, 'kite', 'gazelle', 150], [TRIAL_PLOT.x, TRIAL_PLOT.z, 'trial', 'ear', 55]] : []), [ROAD.x, ROAD.z, 'road', 'cairn', 190], [LAKE.x, LAKE.z, 'lake', 'waves', 130], [SPRING.x, SPRING.z, 'spring', 'waves', 90], ...FLINT.map((f) => [f.x, f.z, 'flint', 'flintSign', 90]), ...OCHRE.map((f) => [f.x, f.z, 'ochre', 'stone', 80]),
); });
export function weatherOf(e) { return !e ? 'clear' : e.storm > .4 ? 'storm' : e.snowfall > .15 ? 'snow' : e.rain > .15 ? 'rain' : e.mist > .4 ? 'mist' : e.cloud > .55 ? 'cloudy' : 'clear'; }
export const taskText = (id, f = 'title') => { const o = Content.TASK_TEXT?.[id]; return o ? L(o[f] ?? (f === 'title' ? o : '')) : f === 'title' ? id : ''; };

export function createHud(ui) {
  const el = h('div.hud'), S = { game: null, t: 0, slow: 0, sig: {}, cx: 1e9 }; let lum = 1;
  // --- body
  const vit = h('div.at.vit.intro', { role: 'group' }), V = {};
  VITALS.forEach(([k, s], i) => {
    const bg = (c) => `url(${url(pigment(s, 60, c, { dry: c === GROOVE ? .1 : .35 }))})`, e = h('div.v.stonelit', { role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': 100, cls: k, style: { backgroundImage: `var(--peb${i + 1})` } }, h('i.g', { style: { backgroundImage: bg(GROOVE) } }), h('i.f', { style: { backgroundImage: bg(PIG.ochre) } }), h('span.tag'));
    V[k] = { e, f: e.children[1], tag: e.children[2], v: -1 }; if (k !== 'breath') vit.append(e);
  });
  { const f = h('b'), e = h('div.v.warm.stonelit', { role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': 100, style: { backgroundImage: 'var(--long)' } }, sign('snow', 19, GROOVE), sign('sun', 19, PIG.ochre), h('span.groove', f), h('span.tag')); V.warmth = { e, f, tag: e.lastChild, v: -1 }; vit.append(e, V.breath.e); }
  // --- time
  const cv = h('canvas', { width: 312, height: 108 }), c1 = h('b'), c2 = h('span'), clock = h('div.at.clock.stonelit', { role: 'group' }, cv, c1, c2);
  // --- compass, tasks, gear
  const comp = h('canvas', { width: 860, height: 100, role: 'img' }), compass = h('div.at.compass', comp), todo = h('ul.at.todo'), gear = h('div.at.gear.stonelit'), heavy = h('div.at.heavy');
  // --- prompt
  const ring = h('div.ring.stonelit', { html: '<svg viewBox="0 0 58 58" aria-hidden="true"><circle class="bg" cx="29" cy="29" r="26"/><circle cx="29" cy="29" r="26"/></svg><span></span>' }), ptx = h('div.tx'), prompt = h('div.at.prompt', { hidden: true }, ring, ptx);
  const toasts = h('div.at.toasts', { role: 'status', 'aria-live': 'polite' });
  const cross = h('div.at.cross', { hidden: true, html: '<svg viewBox="-32 -32 64 64" width="64" height="64" aria-hidden="true"></svg>' }), seq = h('div.at.seq', { hidden: true }), drive = h('div.at.drive', { hidden: true, role: 'status' });
  el.append(clock, compass, todo, vit, gear, heavy, prompt, cross, seq, drive); let banner = null;

  function vital(k, v) {
    const o = V[k], r = Math.round(v); if (o.v === r && o.l === lang.v) return; o.v = r; o.l = lang.v; o.f.style.setProperty('--f', (r / 100).toFixed(3));
    const warm = k === 'warmth', lo = warm ? r < 27 || r > 76 : r < LOW[k], cr = warm ? r < 12 || r > 91 : r < (CRIT[k] ?? -1), tag = lo ? (warm ? t(r < 50 ? 'cold' : 'hot') : t('low_' + k)) : t(k);
    o.e.classList.toggle('low', lo); o.e.classList.toggle('crit', cr); o.tag.textContent = tag; o.e.setAttribute('aria-label', t(k)); o.e.setAttribute('aria-valuenow', r); o.e.setAttribute('aria-valuetext', `${r}%${lo ? ', ' + tag : ''}`); o.e.title = `${t(k)} ${r}`;
  }
  function drawClock(hour, season, weather) {
    const g = cv.getContext('2d'), w = 312, hh = 108, st = sunTimes(season), day = hour >= st.rise && hour <= st.set, k = day ? (hour - st.rise) / (st.set - st.rise) : ((hour - st.set + 24) % 24) / (24 - st.set + st.rise); g.clearRect(0, 0, w, hh);
    const X = (u) => w / 2 - Math.cos(u * Math.PI) * 126, Y = (u) => 92 - Math.sin(u * Math.PI) * 66;
    for (let i = 0; i <= 26; i++) { const u = i / 26, past = u <= k; g.fillStyle = past ? 'rgba(134,42,22,.95)' : 'rgba(84,66,46,.42)'; g.beginPath(); g.arc(X(u), Y(u), past ? 3.5 : 2.8, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(84,66,46,.7)'; g.beginPath(); for (let i = 0; i <= 40; i++) { const x = 8 + i * 7.4, y = 98 + Math.sin(i * 1.7) * 1.4; g.lineTo(x, y); } for (let i = 40; i >= 0; i--) g.lineTo(8 + i * 7.4, 101 + Math.sin(i * 2.3) * 1.2); g.fill();
    if (weather !== 'clear') { g.globalAlpha = .85; g.drawImage(pigment({ cloudy: 'cloud' }[weather] || weather, 46, GROOVE, { dry: .2 }), w / 2 - 23, 46); g.globalAlpha = 1; }
    g.drawImage(pigment(day ? 'sun' : 'moon', day ? 58 : 46, day ? PIG.ochre : PIG.soot, { dry: .3, grow: day ? 2 : 0 }), X(k) - (day ? 29 : 23), Y(k) - (day ? 29 : 23));
  }
  function drawCompass(ctx) {
    const m = ctx?.camera?.matrixWorld?.elements, p = ctx?.playerPos; if (!m || !p) return; const a = Math.atan2(-m[8], m[10]); // 0 = north (-Z), PI/2 = east
    const key = SITE.id + Math.round(a * 220) + Math.round(p.x * 2) * 7919 + Math.round(p.z * 2) * 104729 + lang.v; if (key === S.cx) return; S.cx = key;
    const r = compass.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr); if (W < 10) return; if (comp.width !== W || comp.height !== H) { comp.width = W; comp.height = H; }
    const g = comp.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); const w = r.width, half = w / 2, span = 1.05, d2 = (b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }, X = (d) => half + d / span * (half - 24), fade = (d) => clamp((span - Math.abs(d)) / .28); g.clearRect(0, 0, w, r.height);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const N = lang.v === 'en' ? ['N', 'E', 'S', 'W'] : ['K', 'D', 'G', 'B'], y0 = r.height - 13;
    for (let i = 0; i < 24; i++) { const d = d2(i * Math.PI / 12); if (Math.abs(d) > span) continue; g.globalAlpha = fade(d) * (i % 6 ? .55 : 1); g.fillStyle = '#f2e9d6'; if (i % 6 === 0) { g.font = `${17 * wordScale()}px ${FAMILY}`; g.fillText(N[i / 6], X(d), y0 + 1); } else g.fillRect(X(d) - .9, y0 - (i % 3 ? 5 : 8), 1.8, i % 3 ? 5 : 8); }
    let near = null, nd = .16; const own = SITE.id === 'home' && PLOTS.find((q) => q.id === S.game?.state?.house?.plot); for (const c of own ? [...COMPASS, [own.x, own.z, 'ownHouse', 'house', 200]] : COMPASS) { const dx = c[0] - p.x, dz = c[1] - p.z, D = Math.hypot(dx, dz); if (D < 7 || D > c[4]) continue; const d = d2(Math.atan2(dx, -dz)), x = X(d); if (Math.abs(d) > span) continue; const s = (D < 40 ? 22 : 17) * (r.height / 50); g.globalAlpha = fade(d) * (D < 60 ? 1 : .72); g.drawImage(pigment(c[3], 44, [236, 176, 128], { dry: .15, grow: 1 }), x - s / 2, 16 * r.height / 50 - s / 2, s, s); if (Math.abs(d) < nd) { nd = Math.abs(d); near = [c, D, x]; } }
    S.near = near ? `${placeName(near[0][2], SITE.id)}, ${Math.round(near[1] / 5) * 5} m` : ''; g.globalAlpha = 1; if (S.near !== S.nearT) { S.nearT = S.near; name.textContent = S.near; name.style.opacity = S.near ? 1 : 0; }
    g.fillStyle = '#f2e9d6'; g.beginPath(); g.moveTo(half - 5, r.height - 4); g.lineTo(half + 5, r.height - 4); g.lineTo(half, r.height - 10); g.fill();
  }
  const name = h('div.at.place', { style: { left: '50%', top: '100%', transform: 'translate(-50%,-6px)', whiteSpace: 'nowrap', fontSize: '14px', background: 'var(--sootS) center/100% 100% no-repeat', padding: '2px 16px 5px', opacity: 0, transition: 'opacity .25s' } }); compass.append(name);

  function drawTodo(s) {
    const order = ['dawn', 'morning', 'noon', 'afternoon', 'evening', 'night'], now = order.indexOf(s.phase), all = (s.tasks || []), cur = all.filter((x) => order.indexOf(x.phase) === now), late = all.filter((x) => !x.done && order.indexOf(x.phase) === now - 1), next = all.filter((x) => !x.done && order.indexOf(x.phase) === now + 1);
    const list = [...cur.filter((x) => !x.done), ...late, ...cur.filter((x) => x.done), ...(cur.every((x) => x.done) ? next : [])].slice(0, 3), asks = Q.openRequests(S.game).slice(0, 2).map((r) => ({ r, a: Math.min(r.n, Q.have(S.game, r.item)) })), sig = lang.v + JSON.stringify([list.map((x) => [x.id, x.done, Math.floor(x.n * 10)]), asks.map((x) => [x.r.npc, x.r.item, x.a])]); if (sig === S.sig.todo) return; S.sig.todo = sig;
    todo.hidden = !list.length && !asks.length; todo.replaceChildren(...list.map((x) => h('li', { cls: x.done ? 'done' : '' }, sign(x.done ? 'check' : 'chevron', 17, x.done ? [236, 176, 128] : BONE, { dry: .1 }), h('span', h('span.tt', taskText(x.id)), !x.done && x.goal > 1 && h('span.n.num', ` ${num(Math.floor(x.n), 0)}/${num(x.goal, 0)}`)))), ...asks.map(({ r, a }) => h('li.ask', { cls: a >= r.n ? 'ready' : '' }, sign('bond', 17, a >= r.n ? [236, 176, 128] : [217, 204, 178], { dry: .1, grow: 1 }), h('span', t('waiting', { w: L(Q.personOf(r.npc).name), i: low(L(ITEMS[r.item])) }), h('span.n.num', ` ${a}/${r.n}`)))));
  }
  function drawGear(s) {
    const inv = s.inv || {}, own = ['bow', 'spear', 'torch'].filter((i) => inv[i] > 0), sig = lang.v + s.hand + own + (inv.arrow || 0) + '|' + s.sips + '/' + (inv.waterskin ? s.skinCap : 0) + own.map((i) => Math.round((s.dur?.[i] ?? 1) / (ITEMS[i].dur || 1) * 12) + '' + s.quality?.[i]); if (sig === S.sig.gear) return; S.sig.gear = sig;
    const bar = (f) => h('span.groove', { style: { '--f': clamp(f) } }, h('b')), nodes = own.map((i) => h(ui.touch ? 'button.slot' : 'div.slot', { cls: s.hand === i ? 'on' : '', 'aria-label': L(ITEMS[i]) + (i === 'bow' ? `, ${L(ITEMS.arrow)} ${inv.arrow || 0}` : ''), onclick: ui.touch ? () => ui.actions.equip?.(i) : null }, icon(i, 60), h('kbd', { bow: 1, spear: 2, torch: 3 }[i]), i === 'bow' ? h('span.q.num', num(inv.arrow || 0, 0)) : ITEMS[i].dur && s.dur?.[i] != null ? bar(s.dur[i] / ITEMS[i].dur) : null, gradeMark(S.game, i)));
    if (inv.waterskin > 0) nodes.push(h('div.slot', { 'aria-label': t('sips', { a: s.sips, b: s.skinCap || 5 }) }, icon('waterskin', 60), h('span.q.num', `${s.sips}/${s.skinCap || 5}`))); gear.replaceChildren(...nodes);
  }
  const api = {
    el, toasts, start(game) { S.game = game; S.t = 0; S.sig = {}; vit.classList.add('intro'); toasts.replaceChildren(); api.update(0, true); },
    stop() { S.game = null; api.prompt(null); api.cross(false); api.seq(null); api.drive(null); },
    get game() { return S.game; },
    update(dt, force) {
      const G = S.game; if (!G) return; S.t += dt; S.slow -= dt; drawCompass(ui.getCtx?.()); if (S.slow > 0 && !force) return; S.slow = .12; const s = G.state, e = ui.getCtx?.()?.env || s.weather || {};
      for (const k in V) vital(k, s.vitals[k] ?? 100); V.breath.e.classList.toggle('on', (s.vitals.breath ?? 100) < 97); if (S.t > 26) vit.classList.remove('intro');
      const w = weatherOf(e), ck = Math.floor(s.hour * 12) + w; if (ck !== S.sig.clock) { S.sig.clock = ck; drawClock(s.hour, s.season, w); clock.setAttribute('aria-label', `${t('dayN', { n: s.day })}, ${low(t(s.phase))}, ${t(w)}`); } const a = t(s.phase), b = `${low(L(SEASONS[s.season]))}, ${s.year ? `${Math.min(SEASON_DAYS, s.day - s.year.from + 1)}/${SEASON_DAYS}` : t('dayN', { n: s.day })}, ${Math.round(e.temp ?? 15)}°`; if (c1.textContent !== a) c1.textContent = a; if (c2.textContent !== b) c2.textContent = b;
      const n = clamp(1 - (e.night || 0) * .3 - (e.storm || 0) * .08, .66, 1); if (Math.abs(n - lum) > .015) { lum = n; el.style.setProperty('--lum', n.toFixed(2)); }
      drawTodo(s); drawGear(s); const hv = s.load > s.cap * .85; if (heavy.hidden === hv) heavy.hidden = !hv; if (hv) { const q = `${t('heavy')}: ${num(s.load)} / ${num(s.cap, 0)} kg`; if (heavy.textContent !== q) heavy.textContent = q; }
      for (const x of [...toasts.children]) { x._t -= .12; if (x._t < .5) x.classList.add('out'); if (x._t <= 0) x.remove(); }
    },
    relang() { S.sig = {}; S.cx = 0; S.nearT = null; for (const k in V) V[k].v = -1; if (S.game) api.update(0, true); },
    toast(o) {
      if (!o) return; if (o.npc && !o.tr) { const w = L(Q.personOf(o.npc).name), g = Q.gotText(o.got), s = g ? t('jobBack', { w, g }) : t('jobBack0', { w, j: low(Q.jobName(o.job)) }); o = { ...o, kind: o.kind || 'work', tr: s, en: s }; } const text = L(o); if (!text) return; const last = toasts.lastElementChild; if (last?._s === text && last._t > .6) { last._t = 4.5; return; }
      const own = performance.now() - api.nextAt < 60 ? api.next : null; api.nextAt = -1e9; const k = own || { warn: 'drop', bond: 'bond', work: 'tpillar', rite: 'flame', card: 'eye', hunt: 'gazelle', dream: 'moon', item: null, good: 'check' }[o.kind], id = o.kind === 'item' && Object.keys(ITEMS).find((i) => o.tr?.includes(ITEMS[i].tr)); const who = o.npc || o.face || (o.kind === 'work' && Q.EVERYONE.find((p) => text.startsWith(L(p.name) + ' '))?.id), e = h('div.toast', who ? h('img.face', { src: url(portrait(who, { w: 68, crop: 'face', sign: false })), alt: '' }) : id ? icon(id, 28) : o.kind === 'warn' ? sign('close', 18, [236, 150, 110], { dry: .1 }) : k ? sign(k, 26, [236, 176, 128], { dry: .1, grow: 1 }) : null, h('span', text)); e._s = text; e._t = clamp(2.6 + text.length * .045, 3.4, 9); toasts.append(e); while (toasts.children.length > 4) toasts.firstElementChild.remove();
    },
    prompt(o) {
      if (!o) { if (!prompt.hidden) { prompt.hidden = true; S.sig.p = null; } return; } const sig = lang.v + L(o.label) + L(o.sub) + (o.key || 'E'); if (sig !== S.sig.p) { S.sig.p = sig; ring.lastChild.textContent = !o.key || o.key === 'E' ? keyLabel('KeyE', lang.v) : o.key; ptx.replaceChildren(L(o.label), o.sub ? h('small', L(o.sub)) : ''); prompt.hidden = false; }
      const p = o.progress == null ? 0 : clamp(o.progress); ring.style.setProperty('--p', p.toFixed(3)); ring.style.setProperty('--po', p > 0 ? 1 : 0); api.progress = p;
    }, progress: 0, next: null, nextAt: -1e9, /** the toast that follows at once carries this sign */ signNext(id) { api.next = id; api.nextAt = performance.now(); },
    cross(on, c = 0) { if (!on) { if (!cross.hidden) cross.hidden = true; return; } cross.hidden = false; const q = Math.round(c * 20); if (q === S.sig.x) return; S.sig.x = q; const r = 21 - c * 12, a = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, y]) => `M${x * r} ${y * r}L${x * (r + 7)} ${y * (r + 7)}`).join(''), arc = c > .02 ? `M0 -29A29 29 0 ${c > .5 ? 1 : 0} 1 ${(Math.sin(c * 6.2831) * 29).toFixed(1)} ${(-Math.cos(c * 6.2831) * 29).toFixed(1)}` : ''; cross.firstChild.innerHTML = `<path d="${a}" stroke="rgba(24,16,10,.7)" stroke-width="5"/><path d="${a}" stroke="#f2e9d6" stroke-width="2.4"/><circle r="1.8" fill="#f2e9d6" stroke="rgba(24,16,10,.7)" stroke-width=".8"/>${arc && `<path d="${arc}" stroke="rgba(24,16,10,.6)" stroke-width="6"/><path d="${arc}" stroke="${c >= .98 ? '#d9582f' : '#e2a06f'}" stroke-width="3.4"/>`}`; },
    seq(o) {
      if (!o || !o.order) { seq.hidden = true; return; } seq.hidden = false; seq.replaceChildren(h('p', t(o.state === 'show' ? 'seq_show' : 'seq_walk')), h('div.row', o.order.map((m, i) => { const seen = o.state !== 'show' || i <= o.step, done = o.state !== 'show' && i < o.step, id = { bull: 'aurochs', human: 'man', bird: 'crane' }[m] || (FIG[m] ? m : 'hand'); return h('div.m', { cls: (o.state === 'show' ? i === o.step : i === o.step) ? 'now' : done ? 'done' : '' }, seen ? sign(id, 40, done || (o.state === 'show' && i === o.step) ? PIG.ochre : GROOVE, { dry: .2 }) : null); })));
    },
    /** the communal drive: null | {inside, total, left (s), phase:'gather'|'drive'|'end'} */
    drive(o) {
      if (!o) { drive.hidden = true; S.sig.drive = null; S.dLeft = 0; return; } const n = Math.max(0, o.total | 0), a = clamp(o.inside | 0, 0, n || 99), ph = o.phase || 'drive', left = Math.max(0, o.left || 0); if (left > (S.dLeft || 0)) S.dLeft = left; const sg = lang.v + [n, a, ph, left > 0]; drive.hidden = false;
      if (sg !== S.sig.drive) { S.sig.drive = sg; const m = Math.min(n, 16), k = n ? Math.round(a / n * m) : 0; drive.replaceChildren(...[h('p', t('d_' + ph)), m && ph !== 'gather' ? h('div.hrd', { 'aria-hidden': 'true' }, Array.from({ length: m }, (_, i) => { const e = sign('gazelle', 27, i < k ? [236, 150, 100] : [217, 204, 178], { dry: .1, grow: 1 }); if (i < k) e.classList.add('in'); return e; })) : null, ph === 'drive' && left > 0 ? h('span.groove', h('b')) : null, ph === 'gather' ? null : h('small', a || ph !== 'end' ? t('d_inside', { a }) : t('d_none'))].filter(Boolean)); }
      const b = drive.querySelector('.groove'); if (b) b.style.setProperty('--f', (left / (S.dLeft || 1)).toFixed(3));
    },
    banner(title, sub, sec = 4.2) { banner?.remove(); clearTimeout(S.bt); const b = banner = h('div.at.banner', { role: 'status' }, h('b', title), sub && h('p', sub)); el.append(b); S.bt = setTimeout(() => { b.style.opacity = 0; S.bt = setTimeout(() => b.remove(), 950); }, sec * 1000); },
  };
  return api;
}
