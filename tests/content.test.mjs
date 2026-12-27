// Content checks: every id present, both languages filled, word limits, clean Turkish, no anachronisms in people's mouths.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/data/content.js';
import { TASK_IDS } from '../src/game/tasks.js';
import { VILLAGER_DEFS } from '../src/people/villagers.js';
import { SEASON_IDS } from '../src/data/seasons.js';
import { RITUAL_IDS, RITUAL_CARDS } from '../src/game/rituals.js';
import { SKILLS, SKILL_TIERS, HOUSE_STAGES, HOUSE_FURNITURE, SNARE } from '../src/data/craftwork.js';
import { PLOTS } from '../src/world/layout.js';
import { RESIDENTS } from '../src/data/network.js';

const words = (s) => s.split(/\s+/).filter(Boolean).length;
const isText = (o) => o && typeof o === 'object' && ('tr' in o || 'en' in o);
/** every {tr,en} pair in a tree, with its path */
function pairs(o, path = '', out = []) {
  if (isText(o)) { out.push([path, o]); return out; }
  if (o && typeof o === 'object') for (const k of Object.keys(o)) pairs(o[k], `${path}.${k}`, out);
  return out;
}
const ALL = pairs({ ...C });
const within = (name, t, lo, hi) => { for (const l of ['tr', 'en']) { const n = words(t[l]); assert.ok(n >= lo && n <= hi, `${name} [${l}] has ${n} words, wanted ${lo}-${hi}`); } };

const CARD_IDS = ['building_d', 't_pillars', 'central_pillars', 'bedrock_room', 'sayburc', 'quarry_t', 'houses', 'hearth_life', 'trough', 'storage', 'bread', 'brew', 'grinding', 'gazelle', 'flint', 'obsidian', 'clothing', 'beads', 'skulls', 'cranes', 'leopard', 'vulture', 'night_sky', 'network', 'settled_hunters', 'face_pillar', 'new_finds', 'evidence_note', 'aurochs', 'boar', 'einkorn', 'lentil', 'almond', 'pistachio', 'raising', 'kite', 'knapping_steps', 'house_building', 'snares', 'skilled_hands',
  'karahan_hall', 'karahan_pillars', 'karahan_head', 'karahan_statue', 'saybuc_relief', 'sayburc_ring', 'sayburc_bench', 'cakmak_building', 'cakmak_skulls', 'cakmak_burial', 'cakmak_older', 'journeys', 'old_camp', 'obsidian_road', 'shells', 'ties', 'feast_guests', 'seasons_round', 'granaries', 'first_sowing', 'shattering', 'building_e', 'trough_rooms', 'totem_pole'];
const EVIDENCE = ['strong', 'debated', 'reconstruction'];
const PHASES = ['dawn', 'morning', 'noon', 'afternoon', 'evening', 'night'];
const SCENES = ['leopard', 'bull', 'crane', 'fox', 'snake', 'stars', 'fire', 'river', 'pillar', 'vulture'];

test('both languages are present and trimmed everywhere', () => {
  assert.ok(ALL.length > 350, `only ${ALL.length} texts found`);
  for (const [p, t] of ALL) for (const l of ['tr', 'en']) {
    assert.equal(typeof t[l], 'string', `${p}.${l}`); assert.ok(t[l].trim().length > 1, `${p}.${l} is empty`);
    assert.equal(t[l], t[l].trim(), `${p}.${l} has stray spaces`); assert.ok(!/ {2}/.test(t[l]), `${p}.${l} has a double space`);
  }
});

test('Turkish has no encoding damage and uses its own letters', () => {
  const bad = /[\uFFFD\u00C3\u00C4\u00C5\u00C2]|&#|\\u|[\u0300-\u036F]/;
  let letters = '';
  for (const [p, t] of ALL) { assert.ok(!bad.test(t.tr), `${p}: ${t.tr}`); assert.equal(t.tr, t.tr.normalize('NFC'), p); letters += t.tr; if (words(t.tr) > 14) assert.ok(/[ığşçöüİĞŞÇÖÜ]/.test(t.tr), `${p} looks ASCII-only: ${t.tr}`); }
  for (const ch of 'ığşçöüİŞÇÖ') assert.ok(letters.includes(ch), `letter ${ch} never used`);
});

test('no emojis, no long dashes, no untranslated pairs', () => {
  for (const [p, t] of ALL) { for (const l of ['tr', 'en']) { assert.ok(!/\p{Extended_Pictographic}/u.test(t[l]), p); assert.ok(!/[\u2013\u2014]/.test(t[l]), `${p}.${l} has a long dash`); } if (words(t.tr) > 3) assert.notEqual(t.tr, t.en, `${p} is not translated`); }
});

test('knowledge cards', () => {
  const ids = Object.keys(C.KNOWLEDGE); assert.ok(ids.length >= 32 && ids.length <= 70, `${ids.length} cards`);
  for (const id of CARD_IDS) assert.ok(C.KNOWLEDGE[id], `missing card ${id}`);
  for (const [id, k] of Object.entries(C.KNOWLEDGE)) {
    within(id, k.text, 45, 80); assert.ok(isText(k.title) && isText(k.site), id);
    assert.ok(EVIDENCE.includes(k.evidence), `${id}: ${k.evidence}`); assert.ok(typeof k.source === 'string' && k.source.length > 3, id);
    assert.match(k.sourceUrl, /^https:\/\/\S+$/, id);
  }
  for (const e of EVIDENCE) assert.ok(Object.values(C.KNOWLEDGE).some((k) => k.evidence === e), `no ${e} card`);
});

test('every card source is listed in SOURCES', () => {
  const urls = new Set(C.SOURCES.map((s) => s.url));
  for (const s of C.SOURCES) { assert.ok(s.label.length > 8); assert.match(s.url, /^https:\/\/\S+$/); }
  assert.equal(urls.size, C.SOURCES.length, 'duplicate source');
  for (const [id, k] of Object.entries(C.KNOWLEDGE)) assert.ok(urls.has(k.sourceUrl), `${id}: ${k.sourceUrl}`);
});

test('stories', () => {
  assert.equal(C.STORIES.length, 5); assert.equal(new Set(C.STORIES.map((s) => s.id)).size, 5); assert.equal(new Set(C.STORIES.map((s) => s.card)).size, 5);
  for (const s of C.STORIES) {
    assert.ok(isText(s.title)); assert.ok(C.KNOWLEDGE[s.card], `${s.id} -> ${s.card}`); assert.ok(s.pages.length >= 4 && s.pages.length <= 5, s.id);
    s.pages.forEach((p, i) => { within(`${s.id} page ${i + 1}`, p.text, 25, 45); assert.ok(SCENES.includes(p.scene), p.scene); });
    const asking = s.pages.filter((p) => p.choices); assert.equal(asking.length, 1, `${s.id} asks once`); assert.ok(asking[0].choices.length >= 2);
    for (const c of asking[0].choices) { within(`${s.id} choice`, c.text, 1, 12); within(`${s.id} reply`, c.reply, 5, 35); }
  }
});

test('villagers match the people module', () => {
  assert.deepEqual(Object.keys(C.VILLAGERS).sort(), [...VILLAGER_DEFS, ...RESIDENTS].map((v) => v.id).sort());
  for (const v of [...VILLAGER_DEFS, ...RESIDENTS]) { assert.equal(C.VILLAGERS[v.id].role, v.role, v.id); within(v.id, C.VILLAGERS[v.id].desc, 4, 24); }
});

test('lines: every role, phase, season and weather; short', () => {
  const roles = [...new Set(VILLAGER_DEFS.map((v) => v.role))];
  for (const r of roles) { for (const ph of PHASES) { const a = C.NPC_LINES[r]?.[ph]; assert.ok(a?.length >= 2 && a.length <= 3, `${r}.${ph}`); } assert.ok(C.NPC_LINES[r].advice.length >= 3, `${r}.advice`); }
  for (const s of SEASON_IDS) assert.ok(C.NPC_LINES.season[s].length >= 2, s);
  for (const w of ['rain', 'snow', 'storm', 'heat']) assert.ok(C.NPC_LINES.weather[w].length >= 2, w);
  assert.ok(C.NPC_LINES.advice.length >= 4);
  for (const [p, t] of pairs(C.NPC_LINES, 'NPC_LINES')) within(p, t, 3, 22);
});

test('people never name things that did not exist yet', () => {
  const tr = /(?<!\p{L})(metre|kilo|dakika|demir|bakır|altın|gümüş|çömlek|testi|tarla|sürgün|kral|rahip|şef|kabile|tapınak|köy|şehir|para|tekerlek|araba|pencere|yün|süt|peynir|keçi sütü|kitap|yazı|harf)(?!\p{L})/iu;
  const en = /\b(met(re|er)s?|kilos?|minutes?|iron|copper|gold|silver|pottery|field|king|priest|chief|tribe|temple|village|city|money|wheel|cart|window|wool|milk|cheese|book|letters?)\b/i;
  const made = ['SKILL_TEXT', 'HOUSE_TEXT', 'ROLE_HOUSE', 'DRIVE_TEXT', 'SNARE_TEXT', 'DESIGN_TEXT'].flatMap((k) => pairs(C[k], k)).filter(([p]) => !p.endsWith('.note'));
  assert.ok(made.length > 60, `${made.length} craft texts`);
  for (const [p, t] of [...pairs(C.NPC_LINES, 'NPC_LINES'), ...pairs(C.STORIES, 'STORIES'), ...made]) { assert.ok(!tr.test(t.tr), `${p}: ${t.tr}`); assert.ok(!en.test(t.en), `${p}: ${t.en}`); }
});

const V3_TASKS = ['learn_knap', 'set_snare', 'check_snare', 'start_house', 'build_house', 'drive_hunt'];   // texts for v0.3; tasks.js decides when they are offered
const V4_TASKS = ['journey_first', 'journey_all', 'shell_necklace', 'obsidian_blade', 'guests'];
test('tasks', () => { assert.deepEqual(Object.keys(C.TASK_TEXT).sort(), [...new Set([...TASK_IDS, ...V3_TASKS, ...V4_TASKS])].sort()); for (const [id, t] of Object.entries(C.TASK_TEXT)) { within(id, t.title, 1, 6); within(id, t.hint, 5, 26); } });

test('rites', () => {
  for (const id of RITUAL_IDS) { const r = C.RITUAL_TEXT[id]; assert.ok(r, id); assert.ok(isText(r.title) && isText(r.how) && isText(r.note), id); within(`${id} intro`, r.intro, 30, 50); assert.ok(r.done.length >= 2 && r.done.length <= 3 && r.done.every(isText), id); assert.ok(EVIDENCE.includes(r.evidence), id); }
  for (const [id, card] of Object.entries(RITUAL_CARDS)) assert.ok(C.KNOWLEDGE[card], `${id} teaches unknown card ${card}`);
});

test('phases, seasons, tips, endings, intro', () => {
  for (const p of PHASES) assert.ok(isText(C.PHASE_TEXT[p]?.title) && isText(C.PHASE_TEXT[p]?.line), p);
  for (const s of SEASON_IDS) assert.ok(isText(C.SEASON_TEXT[s]?.intro) && isText(C.SEASON_TEXT[s]?.hard), s);
  assert.equal(C.TIPS.length, 22); assert.equal(C.INTRO.length, 4);
  for (const e of ['won', 'hunger', 'thirst', 'cold', 'heat', 'animal', 'exhaustion', 'injury']) assert.ok(isText(C.ENDINGS[e]?.title) && isText(C.ENDINGS[e]?.text), e);
});

test('v0.5: the turn of every season, the next generation, what later children tell', () => {
  for (const s of SEASON_IDS) { const t = C.TURN_TEXT[s]; within(s, t.title, 2, 4); within(s, t.weeks, 15, 45); within(s, t.ahead, 12, 40); }
  for (const k of ['lead', 'keeps', 'passed', 'wed', 'small', 'morning']) assert.ok(isText(C.HEIR_TEXT[k]), k); for (const [k, n] of [['passed', ['{n}']], ['wed', ['{n}', '{p}']], ['small', ['{a}', '{b}']]]) for (const l of ['tr', 'en']) for (const x of n) assert.ok(C.HEIR_TEXT[k][l].includes(x), k + l + x);
  for (const id of ['v11', 'v12']) for (const a of C.LATER_ABOUT[id]) { within(id, a.text, 20, 60); assert.ok(a.tier > 0); }
});

test('v0.3 skills: an intro and one named line per tier reached', () => {
  assert.deepEqual(Object.keys(C.SKILL_TEXT).sort(), Object.keys(SKILLS).sort());
  for (const [id, k] of Object.entries(C.SKILL_TEXT)) {
    within(`${id} intro`, k.intro, 12, 20); assert.equal(k.up.length, SKILL_TIERS.length - 1, id);
    k.up.forEach((t, i) => { const name = VILLAGER_DEFS.find((v) => v.id === t.by)?.name; assert.ok(name, `${id} ${i}: ${t.by}`); assert.ok(t.tr.startsWith(`${name.tr}: "`) && t.en.startsWith(`${name.en}: "`), t.tr); within(`${id} up ${i + 1}`, t, 6, 26); });
  }
});

test('v0.3 house: every stage, piece of furniture, plot and role', () => {
  const H = C.HOUSE_TEXT;
  for (const s of HOUSE_STAGES) { within(s.id, H[s.id].title, 1, 4); within(s.id, H[s.id].line, 6, 26); }
  assert.deepEqual(Object.keys(H.furniture).sort(), Object.keys(HOUSE_FURNITURE).sort()); assert.deepEqual(Object.keys(H.plots).sort(), PLOTS.map((p) => p.id).sort());
  for (const [id, t] of [...Object.entries(H.furniture), ...Object.entries(H.plots)]) within(id, t, 6, 26);
  assert.equal(H.done.length, 3); H.done.forEach((t) => within('done', t, 6, 26));
  assert.deepEqual(Object.keys(C.ROLE_HOUSE).sort(), [...new Set(VILLAGER_DEFS.map((v) => v.role))].sort()); for (const [r, t] of Object.entries(C.ROLE_HOUSE)) within(r, t, 6, 26);
});

test('v0.3 drive hunt, snares, own drawing', () => {
  const D = C.DRIVE_TEXT; within('drive intro', D.intro, 30, 50); assert.ok(isText(D.title) && isText(D.how) && isText(D.note)); assert.ok(EVIDENCE.includes(D.evidence)); assert.equal(D.how.tr.match(/[.!?]/g).length, 1); assert.equal(D.how.en.match(/[.!?]/g).length, 1);
  for (const k of ['none', 'few', 'many']) { assert.equal(D.done[k].length, 2, k); D.done[k].forEach((t) => within(k, t, 6, 26)); }
  const S = C.SNARE_TEXT, prey = [...new Set(Object.values(SNARE.prey).flatMap(Object.keys))]; assert.deepEqual(Object.keys(S.caught).sort(), prey.sort());
  for (const t of [S.set, S.sprung, S.empty, ...Object.values(S.caught)]) within('snare', t, 6, 26);
  for (const k of ['title', 'intro', 'saved', 'note']) assert.ok(isText(C.DESIGN_TEXT[k]), k);
});
