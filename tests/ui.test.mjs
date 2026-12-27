// Host tests for the interface data: every string bilingual, drawings valid, names cover the shared ids.
import test from 'node:test'; import assert from 'node:assert/strict';
import { S, FIRST, STATS, PLACES, SEASON_LINES, PHASE_LINES, WHERE, MOTIF_NAMES, t, L, lang, low } from '../src/ui/strings.js';
import { FIG, MOTIFS, samples } from '../src/ui/figures.js';
import { ITEMS } from '../src/data/items.js'; import { RECIPES } from '../src/data/recipes.js'; import { SEASON_IDS } from '../src/data/seasons.js';
const pair = (v, k) => assert.ok(Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'string' && x.trim()), `not bilingual: ${k}`);
test('every string has Turkish and English', () => { for (const [n, T] of Object.entries({ S, STATS, PLACES, SEASON_LINES, PHASE_LINES, WHERE, MOTIF_NAMES })) for (const k in T) pair(T[k], `${n}.${k}`); FIRST.forEach((v, i) => pair(v, 'FIRST' + i)); });
test('placeholders match in both languages', () => { for (const k in S) assert.deepEqual((S[k][0].match(/\{\w\}/g) || []).sort(), (S[k][1].match(/\{\w\}/g) || []).sort(), k); });
test('raw things a recipe needs say where they are found', () => { for (const r of RECIPES) for (const i of Object.keys({ ...r.in, ...r.alt })) if (!RECIPES.some((q) => q.out[i])) assert.ok(WHERE[i], i); for (const s of SEASON_IDS) assert.ok(SEASON_LINES[s]); for (const r of RECIPES) assert.ok(S['station_' + r.station], r.station); });
test('drawings are finite and inside their box', () => { for (const id in FIG) { const f = FIG[id]; for (const s of [...f.d, ...(f.c || [])]) for (const p of samples(s)) assert.ok(p.every(Number.isFinite) && p[0] > -12 && p[0] < 112 && p[1] > -12 && p[1] < 112, id); } for (const m of MOTIFS) assert.ok(FIG[m] && MOTIF_NAMES[m]); });
test('language switch and Turkish casing', () => { lang.v = 'tr'; assert.equal(t('dayN', { n: 3 }), '3. gün'); assert.equal(low('Işık'), 'ışık'); assert.equal(L({ tr: 'a', en: 'b' }), 'a'); lang.v = 'en'; assert.equal(t('dayN', { n: 3 }), 'Day 3'); assert.equal(L({ tr: 'a', en: 'b' }), 'b'); assert.equal(L(null), ''); lang.v = 'tr'; assert.equal(ITEMS.einkorn.tr.length > 0, true); });
