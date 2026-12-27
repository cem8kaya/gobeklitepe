// The mark of workmanship on a tool: one, two or three carved strokes (rough, sound, masterly).
import { h } from './dom.js';
import { gradeOf, QUALITY } from './hands.js';
import { L } from './strings.js';
export function gradeMark(game, id, full) { const q = gradeOf(game, id); if (q == null) return null; return h('span.grd', { cls: `g${q}${full ? ' full' : ''}`, title: L(QUALITY[q]), role: 'img', 'aria-label': L(QUALITY[q]) }, Array.from({ length: q + 1 }, () => h('i')), full && h('em', L(QUALITY[q]))); }
