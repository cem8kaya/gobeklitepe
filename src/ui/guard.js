// Phones and tablets: a finger that stays, moves or taps twice belongs to the game, not to the browser. iOS offers to save whatever picture lies under a resting finger (CSS
// backgrounds too), Android vibrates and opens a menu, both like to select, magnify, zoom and drag. Three walls, because no single one holds in every browser:
//   1 nothing under the finger looks like a picture: things that are held carry their stone in ::before / ::after, and pictures let the finger through (style.js)
//   2 -webkit-touch-callout, user-select, user-drag and touch-action (style.js, index.template.html)
//   3 the events below
/** may the browser move something here? */
export function scrolls(e) {
  for (let x = e; x && x.nodeType === 1 && x !== document.body; x = x.parentElement) { if (x.type === 'range') return true; const s = getComputedStyle(x); if ((/auto|scroll/.test(s.overflowY) && x.scrollHeight > x.clientHeight + 1) || (/auto|scroll/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 1)) return true; }
  return false;
}
const stop = (e) => { if (e.cancelable) e.preventDefault(); };
/** el is played with resting fingers. A prevented touch makes no click: buttons inside are left alone unless all is set, then they need press() */
export function still(el, all) { el.addEventListener('touchstart', (e) => { if (all || !(e.target.closest?.('button,a,input') || scrolls(e.target))) stop(e); }, { passive: false }); return el; }
/** a tap on a button inside still(el, true); mouse, keyboard and assistive technology come as a click */
export function press(b, fn) {
  let id = null, at = -1e9; b.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') id = e.pointerId; }); b.addEventListener('pointercancel', () => { id = null; });
  b.addEventListener('pointerup', (e) => { if (id == null || e.pointerId !== id) return; id = null; const r = b.getBoundingClientRect(); if (e.clientX < r.left - 14 || e.clientX > r.right + 14 || e.clientY < r.top - 14 || e.clientY > r.bottom + 14) return; at = performance.now(); fn(); });
  b.addEventListener('click', () => { if (performance.now() - at > 700) fn(); }); return b;
}
/** fn runs when the player is torn away: a call, another app, a system gesture. The finger's end may never be told */
export function onTorn(fn) { addEventListener('blur', fn); addEventListener('pagehide', fn); document.addEventListener('visibilitychange', () => { if (document.hidden) fn(); }); }
let on = false;
export function installGuard() {
  if (on) return; on = true; let free = false; const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName);
  addEventListener('contextmenu', (e) => { if (!e.target.closest?.('a[href]')) stop(e); }, true); addEventListener('dragstart', stop, true); addEventListener('selectstart', (e) => { if (!typing(e)) stop(e); }, true);
  for (const k of ['gesturestart', 'gesturechange', 'gestureend']) addEventListener(k, stop, { passive: false });          // pinching: iOS does not listen to user-scalable=no
  addEventListener('touchstart', (e) => { free = scrolls(e.target); }, { passive: true, capture: true }); addEventListener('touchmove', (e) => { if (!free || e.touches.length > 1) stop(e); }, { passive: false }); // no pulling at the page
}
