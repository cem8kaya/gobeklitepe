// v0.4 texts: every event, choice, resident, rite, place and guest speaks both languages, briefly, and nobody names what did not exist yet.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/data/content.js';
import { EVENTS, RESIDENTS, SITE_RITES, SITE_IDS, residentsOf } from '../src/data/network.js';
import { TIERS } from '../src/data/community.js';
import { SEASON_IDS } from '../src/data/seasons.js';

const words = (s) => s.split(/\s+/).filter(Boolean).length, LANGS = ['tr', 'en'], PHASES = ['dawn', 'morning', 'noon', 'afternoon', 'evening', 'night'], EVIDENCE = ['strong', 'debated', 'reconstruction'];
const isText = (o) => !!o && typeof o.tr === 'string' && typeof o.en === 'string' && o.tr.trim().length > 1 && o.en.trim().length > 1;
const within = (name, t, lo, hi) => { assert.ok(isText(t), `${name} is not a text`); for (const l of LANGS) { const n = words(t[l]); assert.ok(n >= lo && n <= hi, `${name} [${l}] has ${n} words, wanted ${lo}-${hi}: ${t[l]}`); } };
const chars = (name, t, hi) => { assert.ok(isText(t), `${name} is not a text`); for (const l of LANGS) assert.ok(t[l].length <= hi, `${name} [${l}] has ${t[l].length} characters, wanted <= ${hi}`); };
function pairs(o, path, out = []) { if (o && typeof o === 'object') { if ('tr' in o || 'en' in o) out.push([path, o]); else for (const k of Object.keys(o)) pairs(o[k], `${path}.${k}`, out); } return out; }
const NEW = ['PLACE_TEXT', 'JOURNEY_TEXT', 'RESIDENT_TEXT', 'AWAY_TEXT', 'VISITOR_TEXT', 'RITE_TEXT', 'STORY_LEOPARD_MAN'];
const ALL = NEW.flatMap((k) => pairs(C[k], k));

test('the road: every event and choice has its words', () => {
  assert.deepEqual(Object.keys(C.JOURNEY_TEXT).sort(), [...EVENTS.map((e) => e.id), 'horizon', 'leg'].sort());
  for (const e of EVENTS) {
    const t = C.JOURNEY_TEXT[e.id]; within(`${e.id} title`, t.title, 1, 6); chars(`${e.id} title`, t.title, 34); chars(`${e.id} text`, t.text, 260); assert.deepEqual(Object.keys(t.choices), e.choices.map((c) => c.id), e.id);
    for (const [id, c] of Object.entries(t.choices)) {
      chars(`${e.id}.${id} label`, c.label, 34);
      for (const k of ['good', 'bad']) { chars(`${e.id}.${id}.${k}`, c[k], 130); for (const l of LANGS) assert.match(c[k][l], /^[^.!?]+[.!?]$/, `${e.id}.${id}.${k} [${l}] must be one sentence: ${c[k][l]}`); }
      for (const l of LANGS) assert.notEqual(c.good[l], c.bad[l], `${e.id}.${id}`);
    }
  }
});

test('the road: lines for every season and hour, clues for every sign', () => {
  assert.deepEqual(Object.keys(C.JOURNEY_TEXT.leg).sort(), [...SEASON_IDS].sort());
  for (const [s, by] of Object.entries(C.JOURNEY_TEXT.leg)) for (const p of PHASES) { assert.ok(by[p]?.length >= 2, `${s}.${p}`); by[p].forEach((t) => chars(`${s}.${p}`, t, 110)); }
  assert.deepEqual(Object.keys(C.JOURNEY_TEXT.horizon).sort(), ['flat', 'lonetree', 'notch', 'ridge', 'sun_back', 'sun_left', 'sun_right', 'twin']);
  for (const [id, t] of Object.entries(C.JOURNEY_TEXT.horizon)) chars(id, t, 120);
});

test('the places', () => {
  assert.deepEqual(Object.keys(C.PLACE_TEXT).sort(), [...SITE_IDS, 'home'].sort());
  for (const [id, p] of Object.entries(C.PLACE_TEXT)) { assert.equal(p.arrive.length, 3, id); for (const t of [p.line, ...p.arrive, p.welcome, p.long, p.back, ...(id === 'home' ? [] : [p.meal])]) { within(id, t, 3, 32); chars(id, t, 170); } }
});

test('the residents: a full voice each, in the shape of VILLAGERS', () => {
  assert.deepEqual(Object.keys(C.RESIDENT_TEXT).sort(), RESIDENTS.map((r) => r.id).sort());
  for (const r of RESIDENTS) {
    const t = C.RESIDENT_TEXT[r.id]; assert.equal(C.VILLAGERS[r.id], t, r.id); assert.equal(t.role, r.role, r.id); within(`${r.id} desc`, t.desc, 4, 24);
    assert.equal(t.greet.length, TIERS.length, r.id); t.greet.forEach((a, i) => { assert.ok(a.length >= (i < 2 ? 2 : 1), `${r.id} greet ${i}`); a.forEach((x) => within(`${r.id} greet ${i}`, x, 2, 30)); });
    assert.deepEqual(t.about.map((a) => a.tier), [1, 2, 3], r.id); t.about.forEach((a) => within(`${r.id} about ${a.tier}`, a.text, 20, 85));
    assert.deepEqual(Object.keys(t.barter), ['open', 'little', 'fair', 'generous', 'refuse']); for (const [k, x] of Object.entries(t.barter)) within(`${r.id} ${k}`, x, 1, 22); t.thanks.forEach((x) => within(`${r.id} thanks`, x, 2, 22));
    for (const s of SEASON_IDS) t.season[s].forEach((x) => within(`${r.id} ${s}`, x, 3, 28)); for (const p of PHASES) t.hour[p].forEach((x) => within(`${r.id} ${p}`, x, 3, 28));
    assert.equal(t.site.length, 2, r.id); t.site.forEach((x) => within(`${r.id} site`, x, 5, 38)); assert.equal(isText(t.away), r.role !== 'child', `${r.id} away`);
  }
});

test('no two residents say the same thing', () => {
  const seen = new Map(); for (const [p, t] of pairs(C.RESIDENT_TEXT, 'R')) { if (/\.(hour|away)/.test(p)) continue; for (const l of LANGS) { const o = seen.get(t[l]); assert.ok(!o, `${p} repeats ${o}`); seen.set(t[l], p); } }
});

test('companions and guests', () => {
  assert.deepEqual(Object.keys(C.AWAY_TEXT).sort(), ['carver', 'firekeeper', 'forager', 'grinder', 'hideworker', 'hunter', 'storyteller']);
  for (const [r, t] of Object.entries(C.AWAY_TEXT)) { assert.equal(t.road.length, 2); for (const x of [...t.road, t.back, ...SITE_IDS.map((s) => t[s])]) within(r, x, 4, 32); }
  assert.deepEqual(Object.keys(C.VISITOR_TEXT).sort(), [...SITE_IDS].sort());
  const names = RESIDENTS.map((r) => r.name.tr); for (const [s, t] of Object.entries(C.VISITOR_TEXT)) { assert.equal(t.lines.length, 4); for (const x of [t.come, t.gift, t.go, ...t.lines]) { within(s, x, 4, 26); for (const n of names) assert.ok(!new RegExp(`(?<!\\p{L})${n}(?!\\p{L})`, 'u').test(x.tr), `${s}: ${x.tr} names ${n}, who may be the one speaking`); } }
});

test('the rites of the three places', () => {
  const STEPS = { procession: ['stair', 'pillars', 'head', 'basin', 'out'], relief: ['bull', 'snake_man', 'leopards', 'man'], burial: ['first', 'level'] };
  assert.deepEqual(Object.keys(C.RITE_TEXT).sort(), Object.keys(SITE_RITES).sort());
  for (const [id, r] of Object.entries(C.RITE_TEXT)) {
    assert.equal(r.title.tr, SITE_RITES[id].tr); assert.equal(r.title.en, SITE_RITES[id].en); within(`${id} intro`, r.intro, 28, 72); within(`${id} how`, r.how, 5, 18); within(`${id} start`, r.start, 4, 20); within(`${id} learned`, r.learned, 8, 30); within(`${id} note`, r.note, 20, 70);
    assert.deepEqual(r.steps.map((s) => s.id), STEPS[id]); r.steps.forEach((s) => within(`${id} ${s.id}`, s.text, 6, 42)); assert.equal(r.done.length, 3); r.done.forEach((t) => within(`${id} done`, t, 5, 22)); assert.ok(C.KNOWLEDGE[r.card], id); assert.ok(EVIDENCE.includes(r.evidence), id);
  }
});

test('the tale of the leopard man: format of the other tales, and a card that admits we do not know', () => {
  const s = C.STORY_LEOPARD_MAN; assert.equal(s.id, 'leopard_man'); assert.ok(!C.STORIES.some((x) => x.id === s.id || x.card === s.card)); assert.equal(s.pages.length, 5); assert.ok(isText(s.title));
  s.pages.forEach((p, i) => { within(`page ${i + 1}`, p.text, 25, 48); assert.ok(['leopard', 'bull', 'fire'].includes(p.scene)); }); const ask = s.pages.filter((p) => p.choices); assert.equal(ask.length, 1); for (const c of ask[0].choices) { within('choice', c.text, 1, 12); within('reply', c.reply, 5, 35); }
  assert.match(C.KNOWLEDGE[s.card].text.tr, /bilinmiyor/); assert.match(C.KNOWLEDGE[s.card].text.en, /unknown/);
});

test('clean: no long dashes, no pictograms, no stray spaces, really translated', () => {
  assert.ok(ALL.length > 700, `${ALL.length} texts`);
  for (const [p, t] of ALL) { for (const l of LANGS) { assert.equal(t[l], t[l].trim(), p); assert.ok(!/ {2}|[\u2010-\u2015]|\p{Extended_Pictographic}|[\uFFFD\u0300-\u036F]/u.test(t[l]), `${p}.${l}: ${t[l]}`); } if (words(t.tr) > 3) assert.notEqual(t.tr, t.en, p); }
});

test('people of the network never name things that did not exist yet, and know no years', () => {
  const tr = /(?<!\p{L})(metre|kilo|dakika|saat|yıl|yıllar|yıldır|yıllık|demir|bakır|altın|gümüş|çömlek|testi|tarla|kral|rahip|şef|kabile|tapınak|köy|şehir|para|bedava|borç|masa|cam|tekerlek|araba|pencere|yün|süt|peynir|horoz|tavuk|at|deve|kitap|yazı|yazdı|harf)(?!\p{L})/iu;
  const en = /\b(met(re|er)s?|kilos?|minutes?|hours?|years?|iron|copper|gold|silver|pottery|field|king|priest|chief|tribe|temple|village|city|money|buy|free of charge|debt|table|glass|wheel|cart|window|wool|milk|cheese|rooster|chicken|horse|camel|book|written|letters?)\b/i;
  for (const [p, t] of ALL) { if (p.endsWith('.note')) continue; assert.ok(!tr.test(t.tr), `${p}: ${t.tr}`); assert.ok(!en.test(t.en), `${p}: ${t.en}`); }
});

test('every place has a hunter and lines that point only to people who live there', () => {
  for (const s of SITE_IDS) { const here = new Set(residentsOf(s).map((r) => r.name.tr)); for (const r of residentsOf(s)) for (const [p, t] of pairs(C.RESIDENT_TEXT[r.id], r.id)) { if (p.endsWith('.away')) continue; for (const o of RESIDENTS) if (!here.has(o.name.tr) && o.name.tr !== 'Ama') assert.ok(!new RegExp(`(?<!\\p{L})${o.name.tr}(?!\\p{L})`, 'u').test(t.tr), `${p} names ${o.name.tr}`); } }
});
