// The card of the first steps: one thing at a time, an arrow to where it is done, a bar that fills as it is done. Lives in the HUD, so panels and talks dim it.
import { HEARTH, SITE, STATIONS } from '../world/layout.js';
import { keyLabel } from './access.js';
import { clamp, h, sign } from './dom.js';
import { createGuide, STEPS } from './guide_data.js';
import { PIG } from './stone.js';
import { lang, t } from './strings.js';

const WARM = [236, 176, 128], BONE = [242, 233, 214];
export function createGuideCard(ui) {
  const G = createGuide(), el = h('section.at.guide', { hidden: true, 'aria-live': 'polite' }), at = {}; let sig = '', find = 0, praise = 0, fill = null, arrow = null, far = null;
  const ctx = () => ui.getCtx?.(), state = () => ui.game?.state;
  const WORK = [HEARTH, ...Object.values(STATIONS)]; // the key works the place first, so better meet somebody who stands free of one
  /** where the things of a step are; living and growing ones are looked for twice a second */
  function places(dt) {
    at.hearth = [HEARTH.x, HEARTH.z]; at.storage = [STATIONS.storage.x, STATIONS.storage.z]; at.knap = [STATIONS.knap.x, STATIONS.knap.z]; const kind = G.step?.to; if (!['npc', 'forage', 'water'].includes(kind)) return;
    if ((find -= dt) > 0 && at[kind]) return; find = .5; const p = ctx()?.playerPos, map = ctx()?.interact?.map; if (!p || !map) return; let b = null, bd = 1e9;
    for (const s of map.values()) { if (s.kind !== kind || s.enabled === false || (kind === 'forage' && s.data?.item === 'acorn')) continue; const d = Math.hypot(s.x - p.x, s.z - p.z) + (kind === 'npc' && WORK.some((q) => Math.hypot(s.x - q.x, s.z - q.z) < 2.6) ? 18 : 0); if (d < bd) { bd = d; b = s; } } at[kind] = b ? [b.x, b.z] : null;
  }
  const show = (on) => { if (el.hidden === on) { el.hidden = !on; ui.el.classList.toggle('guided', on); } };
  const heading = () => { const m = ctx()?.camera?.matrixWorld?.elements; return m ? [Math.atan2(-m[8], m[10]), Math.asin(clamp(m[9], -1, 1))] : null; };
  function draw() {
    const S = G.step, touch = !!ui.touch, key = `${lang.v}|${S?.id}|${touch}|${praise > 0}`; if (key === sig) return; sig = key; if (!S) { show(false); return; } const id = 'gd_' + S.id;
    fill = S.last ? null : h('b'); arrow = h('i.garr', { 'aria-hidden': 'true' }, sign('arrow', 26, WARM, { dry: .1, grow: 1 })); far = h('span.num', { 'aria-hidden': 'true' }); el.setAttribute('aria-label', t('gd_title')); const go = S.last ? 'gd_close' : 'gd_skip';
    el.classList.toggle('ok', praise > 0); el.replaceChildren(...[h('header', h('span', t('gd_title')), h('span.num', t('gd_of', { a: G.index + 1, b: STEPS.length }))), h('h3', sign(praise > 0 ? 'check' : S.sign, 27, WARM, { dry: .15, grow: 1 }), h('span', praise > 0 ? t('gd_done') : t(id))), h('p', t(id + (touch ? '_t' : '_x'))),
      h('div.grow', touch ? (S.touch ? h('span.gkey', sign(S.touch, 24, BONE, { dry: .1, grow: .6 })) : null) : S.keys.map((k) => h('span.gkey', { cls: k.length > 1 ? 'w' : '' }, k === 'mouse' ? t('gd_mouse') : keyLabel(k === 'Shift' ? 'ShiftLeft' : 'Key' + k, lang.v))), S.to ? h('span.gto', arrow, far) : null),
      fill && h('span.groove', fill), h('button.gskip', { onclick: () => api.skip() }, touch ? null : h('kbd', keyLabel('KeyG', lang.v)), t(go))].filter(Boolean));
  }
  const api = {
    el, get on() { return G.on; }, get step() { return G.step?.id || null; }, get progress() { return G.k; }, /** where the arrow points */ get target() { return at[G.step?.to] || null; },
    start(from = 0) { G.start(state(), from); praise = 0; find = 0; sig = ''; draw(); }, stop() { G.stop(); sig = ''; draw(); }, toggle() { if (G.on) api.stop(); else api.start(); return G.on; },
    skip() { if (!G.on) return; if (G.step.last || G.next(state()) === 'end') return finish(); praise = 0; find = 0; draw(); },
    tried: () => G.tried(), save: () => G.save(), load(o) { G.load(o, state()); praise = 0; sig = ''; draw(); }, relang() { sig = ''; draw(); },
    update(dt) {
      if (!G.on || !state() || SITE.id !== 'home') return show(false); show(true); const c = ctx(), p = c?.playerPos; if (!p) return;
      if (praise > 0) { if ((praise -= dt) <= 0) { if (G.next(state()) === 'end') return finish(); find = 0; draw(); } return; }
      places(dt); const dir = heading(), r = G.watch({ dt, pos: [p.x, p.z], dir, moving: ui.blocking ? 'idle' : c.playerState?.crouch ? 'sneak' : c.playerState?.moving || 'idle', panel: ui.panels.name, talking: !!ui.talkingTo, at }, state());
      if (r === 'skip') { G.next(state()); find = 0; draw(); return; } if (r === 'done') { if (G.step.last) return finish(); praise = 1.5; ui.actions.sound?.('pick'); draw(); return; }
      draw(); if (fill) fill.parentNode.style.setProperty('--f', G.k.toFixed(3)); const T = at[G.step.to]; if (arrow && G.step.to) { arrow.parentNode.style.visibility = T ? '' : 'hidden'; if (T && dir) { const dx = T[0] - p.x, dz = T[1] - p.z, d = Math.hypot(dx, dz); arrow.style.transform = `rotate(${(Math.atan2(dx, -dz) - dir[0]).toFixed(2)}rad)`; const tx = t('gd_away', { n: Math.round(d) }); if (far.textContent !== tx) far.textContent = tx; } }
    },
  };
  function finish() { G.stop(); sig = ''; draw(); ui.opts.onSettings?.({ guided: true }); }
  return api;
}
