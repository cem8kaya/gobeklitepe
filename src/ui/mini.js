// Shared stage for the hand-skill games: one canvas, one press input (space, click or touch), a clear start,
// an escape and a verdict. Each game is an object {title, how, hint, update(dt, inp), draw(g, v), done, score}.
import { clamp, h, reduced } from './dom.js';
import { pace } from './access.js';
import { still } from './guard.js';
import { t } from './strings.js';
import { knap } from './mini_knap.js';
import { carve } from './mini_carve.js';
import { grind } from './mini_grind.js';
import { rhythm } from './mini_rhythm.js';
import { pour } from './mini_pour.js';
import { story } from './mini_story.js';
import { tracks } from './mini_tracks.js';
import { plants } from './mini_plants.js';
import { handKnap } from './mini_hands.js';
import { build } from './mini_build.js';
import { bearing } from './mini_bearing.js';
import { sort } from './mini_sort.js';
import { cleanSteps } from './hands.js';
const GAMES = { knap: (o, V, ui) => (cleanSteps(o.steps).length ? handKnap : knap)(o, V, ui), carve, grind, rhythm, pour, story, tracks, plants, build, bearing, sort };

const DIR = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };

export function runMini(ui, name, opts = {}) {
  if (name === 'story') return story(ui, opts); const make = GAMES[name]; if (!make) return Promise.resolve(0.5);
  return new Promise((resolve) => {
    const V = { w: 1000, h: 560, s: 1, d: 1, vw: 1000, vh: 560, t: 0, calm: reduced() }, G = make({ ...opts, child: opts.child || (/^v1[12]$/.test(ui.talkingTo || '') ? ui.talkingTo : null) }, V, ui), touch = !!ui.touch; let state = 'ready', raf = 0, last = 0, end = 0;
    const cv = h('canvas.stage', { 'aria-hidden': 'true' }), g = cv.getContext('2d'), inp = { held: false, pressed: false, released: false, x: 0, y: 0, moved: false, left: false, right: false, dir: '', digit: 0 }, live = h('div.vh', { 'aria-live': 'polite' });
    const head = h('h2', G.title), how = h('p', G.how), top = h('div.top', head, how), note = h('div.mnote', { hidden: true }), hint = h('div.hint', t('start'), h('small', touch ? t(G.touchHint || 'tap') : t(G.hint || 'press'))), leave = h('button.leave', { onclick: () => finish(0.3), tabindex: -1 }, h('span.keyonly', 'Esc'), t('esc'));
    const el = h('div.mini', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `${G.title}. ${G.how}`, tabindex: -1 }, cv, top, note, hint, leave, live); still(el); let topH = 90, botH = 74;
    function size() { const r = el.getBoundingClientRect(), d = Math.min(1.75, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); topH = top.offsetTop + top.offsetHeight + 6; botH = r.height < 480 ? 30 : r.width < 760 ? 118 : 74; const H = Math.max(120, r.height - topH - botH); V.w = clamp(r.width / H * V.h, 620, 1100); V.s = Math.min(r.width / V.w, H / V.h); V.cx = r.width / 2; V.cy = topH + H / 2; V.d = d; V.vw = r.width / V.s; V.vh = H / V.s; }
    const P = (e) => { const r = el.getBoundingClientRect(); inp.x = (e.clientX - r.left - V.cx) / V.s; inp.y = (e.clientY - r.top - V.cy) / V.s; };
    const down = () => { if (state === 'ready') { state = 'play'; hint.hidden = true; G.start?.(); if (G.eatFirst !== false) return; } if (!inp.held) { inp.held = true; inp.pressed = true; } }, up = () => { if (inp.held) { inp.held = false; inp.released = true; } };
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); P(e); inp.pointer = true; try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ } down(); }); el.addEventListener('pointermove', (e) => { P(e); inp.moved = true; if (e.pointerType === 'mouse') inp.pointer = true; }); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', (e) => e.preventDefault());
    const key = (e) => { if (e.code === 'Escape') { if (!e.repeat) finish(0.3); } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { if (!e.repeat) { inp.pointer = false; down(); } } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { if (!e.repeat) { inp.left = true; inp.pointer = false; if (state === 'ready') down(); } } else if (e.code === 'ArrowRight' || e.code === 'KeyD') { if (!e.repeat) { inp.right = true; inp.pointer = false; if (state === 'ready') down(); } } else if (/^Arrow|^Key[WS]$/.test(e.code)) { if (state === 'ready' && !e.repeat) down(); } else if (/^(Digit|Numpad)[1-9]$/.test(e.code)) { if (!e.repeat) { inp.pointer = false; if (state === 'ready') down(); else inp.digit = +e.code.slice(-1); } } else if (e.code !== 'Tab') return; const d = DIR[e.code]; if (d) { inp.dir = d; inp.pointer = false; } e.preventDefault(); e.stopImmediatePropagation(); };
    const keyup = (e) => { if (DIR[e.code] === inp.dir) inp.dir = ''; if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') up(); if (e.code === 'ArrowLeft' || e.code === 'KeyA') inp.left = false; if (e.code === 'ArrowRight' || e.code === 'KeyD') inp.right = false; };
    addEventListener('keydown', key, true); addEventListener('keyup', keyup, true); addEventListener('blur', up); const ro = new ResizeObserver(size);
    function finish(score) { if (state === 'over') return; state = 'over'; cancelAnimationFrame(raf); removeEventListener('keydown', key, true); removeEventListener('keyup', keyup, true); removeEventListener('blur', up); ro.disconnect(); el.remove(); ui.mini = null; ui.closedAt = performance.now(); resolve(clamp(score)); }
    function step(dt) {
      V.t += dt; if (state === 'play') { G.update(dt * pace(), inp); if (G.done && G.quiet) return finish(G.score); if (G.done) { state = 'verdict'; end = 1.15; const s = clamp(G.score); el.append(h('div.verdict', { role: 'status' }, t(s > .82 ? 'g_master' : s > .58 ? 'g_good' : s > .34 ? 'g_ok' : 'g_bad'))); } } else if (state === 'verdict' && (end -= dt) <= 0) return finish(G.score);
      inp.pressed = inp.released = inp.moved = false; inp.digit = 0; const nt = G.note || ''; if (note.textContent !== nt) { note.textContent = nt; note.hidden = !nt; } if (head.textContent !== G.title) head.textContent = G.title; if (how.textContent !== G.how) how.textContent = G.how; if (G.say && G.say !== live.textContent) live.textContent = G.say;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(V.s * V.d, 0, 0, V.s * V.d, V.cx * V.d, V.cy * V.d); G.draw(g, V, state);
    }
    function loop(now) { if (state === 'over') return; raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; step(dt); }
    ui.mini = { el, finish, step, G, inp, down, up, get state() { return state; }, stop: () => cancelAnimationFrame(raf), get raf() { return raf; } }; ui.el.append(el); size(); ro.observe(el); el.focus({ preventScroll: true }); raf = requestAnimationFrame(loop);
  });
}
