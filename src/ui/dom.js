// Tiny DOM helpers and the generated materials used as CSS backgrounds.
import { access } from './access.js';
import { PIG, brush, hide, pebble, pigment, slab, tablet, url } from './stone.js';
/** h('div.a.b', {onclick, 'aria-label'}, child, 'text', [..]) */
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  if (props && (typeof props === 'string' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  if (name === 'button') e.type = 'button';
  for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') for (const s in v) s.startsWith('--') ? e.style.setProperty(s, v[s]) : (e.style[s] = s === 'fontSize' && /^[\d.]+px$/.test(v[s]) ? `calc(${v[s]}*var(--fs,1))` : v[s]); else if (k === 'cls') e.className += ' ' + v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); }
  const put = (c) => { if (c == null || c === false || c === '') return; if (Array.isArray(c)) c.forEach(put); else e.append(c.nodeType ? c : document.createTextNode(String(c))); }; put(kids); return e;
}
/** pigment sign as a decorative element */
export function sign(id, size = 24, color = PIG.ochre, o) { const s = h('i.sign', { 'aria-hidden': 'true', style: { width: size + 'px', height: size + 'px', backgroundImage: `url(${url(pigment(id, size * 2, color, o))})` } }); return s; }
/** paint a real, size-matched stone (or hide) behind an element's content; follows its size */
export function ground(el, kind = 'slab', seed = 1) {
  const c = h('canvas.ground', { 'aria-hidden': 'true' }); el.prepend(c); let w = 0, hh = 0;
  const draw = () => { const W = Math.min(1500, Math.round(el.offsetWidth / 4) * 4), H = Math.min(1300, Math.round(el.offsetHeight / 4) * 4); if (W < 8 || H < 8 || (W === w && H === hh)) return; w = W; hh = H; const s = kind === 'hide' ? hide(W, H, seed) : kind === 'tablet' ? tablet(W, H, seed) : slab(W, H, seed); c.width = W; c.height = H; c.getContext('2d').drawImage(s, 0, 0); };
  let to = 0; const ro = new ResizeObserver(() => { if (!w) return draw(); clearTimeout(to); to = setTimeout(draw, 60); }); ro.observe(el); return c;
}
/** CSS variables holding the small textures */
export function textures() {
  const v = {}, u = (c) => `url(${url(c)})`;
  [1, 2, 3, 4].forEach((i) => (v['--cell' + i] = u(tablet(76, 76, i * 3 + 1, { r: 9 }))));
  v['--bar'] = u(tablet(260, 46, 5)); v['--bar2'] = u(tablet(260, 46, 9)); v['--chip'] = u(tablet(120, 38, 7)); v['--card'] = u(tablet(176, 108, 6, { r: 10, chip: 2.6 }));
  [1, 2, 3, 4, 5, 6, 7].forEach((i) => (v['--peb' + i] = u(pebble(54, 58, i + 1)))); v['--pebL'] = u(pebble(92, 92, 4)); v['--long'] = u(pebble(132, 40, 9, { bevel: 11 }));
  v['--ochre'] = u(brush(300, 52, PIG.ochre, { seed: 2, dry: .35, streak: .8 })); v['--ochre2'] = u(brush(180, 44, PIG.ochre, { seed: 6, dry: .4, streak: .8 }));
  v['--sel'] = u(brush(300, 52, PIG.ochre, { seed: 3, a: .26, dry: .7 }));
  v['--soot'] = u(brush(420, 64, PIG.soot, { seed: 4, a: .78, dry: .28, soft: .07, streak: .55 })); v['--sootS'] = u(brush(170, 40, PIG.soot, { seed: 8, a: .78, dry: .28, soft: .08, streak: .5 })); v['--sootB'] = u(brush(300, 150, PIG.soot, { seed: 5, a: .78, dry: .25, soft: .05, streak: .4 }));
  v['--line'] = u(brush(260, 5, [92, 70, 50], { seed: 7, a: .6, dry: .5, soft: .02 }));
  return v;
}
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, k) => a + (b - a) * k;
export const reduced = () => access.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const coarse = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
export const FOCUS = 'button:not([disabled]),input:not([disabled]),a[href],[tabindex="0"]';
/** arrow keys move focus to the nearest focusable neighbour in that direction */
export function arrowFocus(box, code) {
  const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[code]; if (!d) return false; const all = [...box.querySelectorAll(FOCUS)].filter((e) => e.offsetParent), cur = document.activeElement;
  if (cur?.type === 'range' && d[0]) return false; if (!all.includes(cur)) { all[0]?.focus(); return true; }
  const r = cur.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; let best = null, bs = 1e9;
  for (const e of all) { if (e === cur) continue; const q = e.getBoundingClientRect(), ex = d[0] ? (d[0] > 0 ? q.left - r.right : r.left - q.right) : (d[1] > 0 ? q.top - r.bottom : r.top - q.bottom); if (ex < -6) continue; const dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom), s = Math.max(0, ex) + (d[0] ? dy : dx) * 2.6 + (d[0] ? Math.abs(q.y + q.height / 2 - y) : Math.abs(q.x + q.width / 2 - x)) * .15; if (s < bs) { bs = s; best = e; } }
  if (best) { best.focus(); best.scrollIntoView?.({ block: 'nearest' }); } return true;
}
