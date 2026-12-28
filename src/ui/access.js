// Accessibility: size of the words, contrast, less motion, slower hand-skill games, pressing once instead of holding, other keys. One plain object read by everybody; no DOM needed to import it.
export const SIZES = { normal: 1, large: 1.15, huge: 1.32 }, EASE = { off: 1, calm: 0.7, slow: 0.5 };
export const FRESH = { text: 'normal', contrast: false, calm: false, ease: 'off', tap: false, keys: {} };
export const access = { ...FRESH, keys: {} };
/** how much larger words are drawn on canvases; everything else grows by --fs */
export const wordScale = () => SIZES[access.text] || 1;
/** how fast time runs in the games of the hand, and how much longer the limits of the rites are (1 / pace) */
export const pace = () => EASE[access.ease] || 1;
/** what a key does is known by the code it had at first; keys = {that code: {code, label}} holds only what was changed */
export const ACTIONS = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft', 'KeyC', 'KeyE', 'KeyF', 'KeyV', 'KeyI', 'KeyU', 'KeyJ', 'KeyK', 'KeyM', 'KeyH', 'KeyG', 'KeyP'];
const FIXED = /^(Escape|Tab|Enter|NumpadEnter|Arrow\w+|Digit\d|Numpad\d|F\d+|Meta\w+|Alt\w+|ContextMenu|CapsLock)$/, TWIN = { ShiftRight: 'ShiftLeft', ControlLeft: 'KeyC' };
const NAMES = { ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', Space: ['Boşluk', 'Space'] };
export function nameOf(code, key, lang = 'tr') { const n = NAMES[code]; if (n) return Array.isArray(n) ? n[lang === 'en' ? 1 : 0] : n; if (key && [...key].length === 1 && key.trim()) return key.toLocaleUpperCase(lang === 'en' ? 'en' : 'tr'); return /^Key(.)$/.exec(code)?.[1] || code.replace(/^Numpad/, 'Num '); }
export const codeFor = (act, keys = access.keys) => keys[act]?.code || act;
export const keyLabel = (act, lang) => access.keys[act]?.label || nameOf(act, null, lang);
/** give act another key; whoever had it gets the old one. -> new keys, or null when the key cannot be given away */
export function rebind(keys, act, code, label) {
  if (FIXED.test(code) || !ACTIONS.includes(act)) return null; const K = { ...keys }, old = { code: codeFor(act, K), label: K[act]?.label || nameOf(act) }, put = (a, c, l) => { if (c === a) delete K[a]; else K[a] = { code: c, label: l }; };
  const had = ACTIONS.find((a) => a !== act && codeFor(a, K) === code); if (had) put(had, old.code, old.label); put(act, code, label || nameOf(code)); return K;
}
/** the pressed key -> the code the game knows; '' = this key has been given up */
export function translate(code, keys = access.keys) { const a = ACTIONS.find((x) => codeFor(x, keys) === code); if (a) return a; const t = TWIN[code]; return ACTIONS.includes(code) || (t && keys[t]) ? '' : code; }
let on = false, grab = null;
/** the next key goes to fn(code, key) instead of the game; null gives up waiting */
export const grabKey = (fn) => { grab = fn; };
/** must be installed before anybody else listens: later listeners only ever see the codes they know */
export function installKeys() {
  if (on || typeof addEventListener !== 'function') return; on = true; const see = (e) => {
    if (!e.isTrusted) return; if (grab) { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown' && !e.repeat) { const f = grab; grab = null; f(e.code, e.key); } return; }
    const c = translate(e.code); if (c !== e.code) Object.defineProperty(e, 'code', { value: c });
  };
  addEventListener('keydown', see, true); addEventListener('keyup', see, true);
}
/** settings from the store, whatever they hold, -> access */
export function setAccess(s = {}) { for (const k in FRESH) if (s[k] !== undefined) access[k] = k === 'keys' ? Object.fromEntries(Object.entries(s.keys || {}).filter(([a, v]) => ACTIONS.includes(a) && typeof v?.code === 'string')) : typeof FRESH[k] === 'boolean' ? !!s[k] : (k === 'text' ? SIZES : EASE)[s[k]] ? s[k] : FRESH[k]; return access; }
/** every size of type in the style sheet grows with --fs */
export const scaleType = (css) => css.replace(/font-size:(\d*\.?\d+px|clamp\([^()]*\))/g, 'font-size:calc($1*var(--fs,1))').replace(/font:(\d+px)\//g, 'font:calc($1*var(--fs,1))/');
/** letters that stand for keys in a text -> the keys of this player */
export function sayKeys(text, lang) { return Object.keys(access.keys).length ? text.replace(/(?<![\p{L}\p{N}"'])(Shift|[WASDCEFVIUJKMHGP])(?![\p{L}\p{N}])/gu, (m) => keyLabel(m === 'Shift' ? 'ShiftLeft' : 'Key' + m, lang)) : text; }
