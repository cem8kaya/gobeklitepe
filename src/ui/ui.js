// The whole 2D interface. createUI() builds it into a root element; main.js drives it through the returned object.
import { CSS } from './style.js';
import { arrowFocus, coarse, FOCUS, ground, h, textures } from './dom.js';
import { L, lang, t } from './strings.js';
import { createHud } from './hud.js';
import { createGuideCard } from './guide.js';
import { createPanels, FREEZES } from './panels.js';
import { createLoading, createTitle, creditsBody, endScreen } from './title.js';
import { runMini } from './mini.js';
import { createTouch } from './touch.js';
import { installGuard } from './guard.js';
import { access, installKeys, setAccess } from './access.js';
import { createVillager } from './villager.js';
import { reliefEditor } from './relief_edit.js';
import { SKILL_SIGN } from './hands.js';
import { createJourney } from './journey.js';
import { arrival } from './places.js';
import { generationScreen, heirScreen, seasonScreen } from './year.js';
import * as Content from '../data/content.js';

export function createUI(opts = {}) {
  lang.v = opts.lang === 'en' ? 'en' : 'tr'; document.documentElement.lang = lang.v;
  if (!document.getElementById('gt-css')) { const s = h('style', { id: 'gt-css' }); s.textContent = CSS; document.head.append(s); }
  installKeys(); installGuard(); const root = opts.root || document.body, el = h('div.gt.mouse', { style: textures() }), fade = h('div.fade'); root.append(el);
  const ui = {
    opts, el, root: el, actions: {}, touch: null, game: null, mini: null, cardOpen: null, endOpen: false, trip: null, closedAt: -1e9, getCtx: () => opts.getCtx?.(),
    settings: { quality: opts.quality || 'high', volume: opts.volume ?? .8, sens: opts.sens ?? 1, invert: !!opts.invert },
    get lang() { return lang.v; },
    /** true while something other than the plain HUD has the keys and the mouse */
    get blocking() { return title.open || loading.open || !!panels.name || dialogs.length > 0 || !!vill.el || !!ui.mini || !!ui.cardOpen || !!ui.trip || ui.endOpen || performance.now() - ui.closedAt < 40; },
    /** true only while pause, help, map or journal is open: the simulation freezes */
    get paused() { return !!FREEZES[panels.name] || panels.name === 'credits'; },
    showTitle(o = {}) { setGen(1); guide.stop(); ui.game = null; ui._after = null; ui.trip?.drop(); hud.stop(); loading.set(1); closeAll(); title.show(o); sync(); },
    startHud(game) { if (game?.on && !heard.has(game)) { heard.add(game); game.on('skill', (e) => hud.signNext(SKILL_SIGN[e?.id])); } setGen(game?.state?.year?.gen || 1); ui.game = game; title.hide(); loading.set(1); hud.start(game); guide.relang(); sync(); },
    update(dt = 0) { if (ui.game) hud.update(dt); guide.update(dt); panels.update(dt); vill.update(dt); touch?.update(); if (ui._after && !ui.blocking) { const f = ui._after; ui._after = ui._late = null; f(); } else if (ui._late && !ui.blocking) ui.phaseBanner(...ui._late); sync(); },
    toast: (o) => hud.toast(o), setPrompt: (o) => hud.prompt(o), crosshair: (on, c) => hud.cross(on, c), sequence: (o) => hud.seq(o),
    open: (name, o) => panels.open(name, o), close: () => closeAll(true), card: (id) => panels.card(id), pickMotif: () => panels.motif(),
    phaseBanner(phase, day) { if (ui.trip || ui._after) return; if (ui.blocking && !ui.game?.skipping && (vill.el || dialogs.length || ui.mini || ui.cardOpen)) { ui._late = [phase, day]; return; } ui._late = null; const P = Content.PHASE_TEXT?.[phase]; hud.banner(L(P?.title) || t(phase), [day && t('dayN', { n: day }) + '.', L(P?.line)].filter(Boolean).join(' ').replace('gün.', 'gün.'), 5); },
    fade(to = 1, sec = 1) { return new Promise((res) => { fade.style.transition = `opacity ${sec}s ease-in-out`; void fade.offsetWidth; fade.style.opacity = to; fade.style.pointerEvents = to > .9 ? 'auto' : 'none'; setTimeout(() => { if (to >= 1 && title.open) title.hide(); res(); }, sec * 1000 + 20); }); },
    loading(p, text) { if (p < 1 && title.open) title.hide(); loading.set(p, text); sync(); },
    /** the player draws on the pillar face; resolves with a clean design or null */
    reliefEditor: (o) => reliefEditor(ui, o || {}), drive: (o) => hud.drive(o),
    minigame(name, o) { return runMini(ui, name, o || {}); },
    /** the road between two places: J.open, leg, event, result, approach, progress, close (see journey.js) */
    journey: (r) => createJourney(ui, r), arrival: (to, info) => arrival(ui, hud, to, info),
    /** v0.5: r = game.turnSeason() -> {pass: null | child}; heirs on the first day of a year; what became of the years */
    season: (r) => { closeAll(true); return seasonScreen(ui, r); }, heirs: (list) => { closeAll(true); return heirScreen(ui, list); }, generation: (p) => { setGen(p.gen); return generationScreen(ui, p); },
    /** one conversation: {npc, line:{tr,en}} -> resolves when it is over */
    villager: (o) => vill.open(o), get talkingTo() { return vill.npc; },
    showEnd(o) { closeAll(); return endScreen(ui, o || {}); },
    /** {text, contrast, calm, ease, tap, keys}, see access.js */
    setAccess(o, tell = true) { setAccess(o); const D = access; el.dataset.text = D.text; el.classList.toggle('hc', D.contrast); el.classList.toggle('calm', D.calm); hud.relang(); guide.relang(); if (tell) opts.onSettings?.({ access: { ...D } }); },
    dialog, setLang, changeLang(v) { setLang(v); opts.onSettings?.({ lang: v }); }, changeSetting(k, v) { ui.settings[k] = v; opts.onSettings?.({ [k]: v }); }, creditsBody: () => creditsBody(ui),
  };
  const heard = new WeakSet(), dialogs = [], hud = createHud(ui), title = createTitle(ui), loading = createLoading(ui), panels = ui.panels = createPanels(ui), vill = createVillager(ui), guide = ui.guide = createGuideCard(ui); let touch = null; hud.el.append(guide.el);
  el.append(hud.el, hud.toasts, title.el, fade, loading.el);
  const enableTouch = () => { if (touch) return; touch = createTouch(ui, hud); ui.touch = touch.state; el.classList.add('touchy'); hud.el.before(touch.el); hud.relang(); guide.relang(); title.relang(); };
  if (coarse()) enableTouch(); else addEventListener('pointerdown', function first(e) { if (e.pointerType === 'touch') { removeEventListener('pointerdown', first, true); enableTouch(); } }, true);

  let dim = null; function sync() { const d = !ui.game || title.open || loading.open || !!panels.name || !!ui.mini || !!ui.cardOpen || !!ui.trip || ui.endOpen; if (d !== dim) { dim = d; hud.el.classList.toggle('dim', d); } if (touch) touch.el.hidden = d || dialogs.length > 0 || !!vill.el; hud.toasts.hidden = !ui.game || !!ui.mini || !!ui.trip || ui.endOpen; el.classList.toggle('talking', !!vill.el || dialogs.length > 0 || !!ui.mini || !!ui.cardOpen); const mid = !!panels.name || !!ui.cardOpen || dialogs.length > 0 || !!vill.el; if (mid !== hud.toasts.classList.contains('mid')) { hud.toasts.classList.toggle('mid', mid); if (mid) hud.toasts.replaceChildren(); } }
  function closeAll(soft) { panels.close(); for (let i = 0; i < 3 && ui.cardOpen; i++) ui.cardOpen.done(); if (!soft) { while (dialogs.length) dialogs[0].done(-1); vill.close(); ui.mini?.finish(.3); } }
  /** the texts name the children of this generation */
  function setGen(n) { if (lang.gen !== n) { lang.gen = n; hud.relang(); } }
  function setLang(v) { lang.v = v === 'en' ? 'en' : 'tr'; document.documentElement.lang = lang.v; title.relang(); panels.render(); vill.relang(); hud.relang(); guide.relang(); touch?.relang(); }

  /** {name, text:{tr,en,sub?}, choices} -> index, or -1 when dismissed */
  function dialog({ name, text, choices = [{ tr: 'Tamam', en: 'All right' }] }) {
    return new Promise((res) => {
      const back = document.activeElement, D = { done(i) { const k = dialogs.indexOf(D); if (k < 0) return; dialogs.splice(k, 1); D.el.remove(); ui.closedAt = performance.now(); if (back?.isConnected) back.focus?.({ preventScroll: true }); res(i); } }; const born = performance.now(), many = choices.length > 5 || (choices.length > 3 && innerHeight < 480);
      const btn = choices.map((c, i) => h('button', { onclick: () => { if (performance.now() - born > 120) D.done(i); } }, h('span.n.num', { 'aria-hidden': 'true' }, choices.length > 1 ? i + 1 : ''), h('span', L(c)))), box = h('section.talk', { role: 'dialog', 'aria-modal': 'true', 'aria-label': L(name) }, h('h2', L(name)), h('div.scroll', L(text).split(/\n\s*\n/).map((p) => h('p', p)), text?.sub ? h('p.soft', { style: { fontSize: '15px' } }, L(text.sub)) : null), choices.length > 1 ? h('div.ch', { cls: many ? 'grid2' : '' }, btn) : h('div.acts', { style: { justifyContent: 'flex-end' } }, h('button.btn.main', { onclick: () => { if (performance.now() - born > 120) D.done(0); } }, L(choices[0]))));
      ground(box, 'slab', 13 + (String(L(name)).length % 5)); D.el = h('div.layer', { style: { zIndex: 26, background: 'linear-gradient(transparent 30%,rgba(16,10,6,.5))' } }, box); D.n = choices.length; dialogs.push(D); el.append(D.el); box.querySelector('button').focus({ preventScroll: true });
    });
  }
  addEventListener('keydown', () => el.classList.remove('mouse'), true); addEventListener('pointerdown', () => el.classList.add('mouse'), true); // focus ring only for keyboard players
  // keys inside panels and dialogs; the capture phase keeps them away from the game
  addEventListener('keydown', (e) => {
    if (ui.mini || loading.open) return; const D = dialogs[dialogs.length - 1], end = ui.endOpen, box = D?.el || (end && ui.trap) || ui.cardOpen?.el || ui.trip?.el || panels.el || vill.el || (title.open && title.el); if (!box) return; let used = false;
    if (e.code === 'Tab') { const f = [...box.querySelectorAll(FOCUS)].filter((x) => x.offsetParent), i = f.indexOf(document.activeElement); if (f.length) { f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); used = true; } }
    else if (e.repeat && !e.code.startsWith('Arrow')) used = e.code === 'Enter' || e.code === 'Escape';
    else if (D) { const n = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (e.code === 'Escape') { D.done(-1); used = true; } else if (n && +n[2] <= D.n) { D.done(n[2] - 1); used = true; } else if (e.code.startsWith('Arrow')) used = arrowFocus(box, e.code); }
    else if (end) { if (e.code.startsWith('Arrow')) used = arrowFocus(box, e.code); }
    else if (ui.cardOpen) { if (ui.cardOpen.key?.(e)) used = true; else if (e.code === 'Escape') { ui.cardOpen.done(); used = true; } else if (e.code.startsWith('Arrow')) used = arrowFocus(box, e.code); }
    else if (ui.trip) used = ui.trip.key(e);
    else if (panels.name) used = panels.key(e);
    else if (vill.el) used = vill.key(e);
    else if (title.open) { if (e.code === 'Escape') used = title.back(); else if (e.code.startsWith('Arrow')) used = arrowFocus(box, e.code); }
    if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  ui.sync = sync; ui.setAccess(opts.access || {}, false); sync(); return ui;
}
