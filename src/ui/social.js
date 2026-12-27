// What the interface knows about people: reads the rules defensively (they may be missing or from an old save). No DOM.
import { VILLAGER_DEFS } from '../people/villagers.js';
import { JOBS, LESSONS, LESSON_IDS, TIERS, tierOf } from '../data/community.js';
import { ITEMS } from '../data/items.js';
import * as Content from '../data/content.js';
import { RESIDENTS, REGION } from '../data/network.js';
import { BACK, BACK_NEXT, L, lang, low, pick, SAY, t } from './strings.js';

export const LESSONS_DATA = LESSONS, PEOPLE = VILLAGER_DEFS, EVERYONE = [...VILLAGER_DEFS, ...RESIDENTS], personOf = (id) => EVERYONE.find((v) => v.id === id) || { id, name: { tr: id, en: id }, roleName: { tr: '', en: '' }, role: 'child', age: 'adult', sex: 'm' };
/** people of the other places: they talk, trade and take gifts, but have no requests, lessons or jobs for us */
export const siteOf = (game) => game?.state?.site?.id || 'home', isResident = (id) => RESIDENTS.some((r) => r.id === id), siteName = (id) => L(REGION[id]) || id, companionOf = (game) => (siteOf(game) === 'home' ? null : game?.state?.site?.companion || null);
export const visitors = (game) => (game?.state?.network?.visitors || []).filter((v) => isResident(v.npc)), visitOf = (game, id) => visitors(game).find((v) => v.npc === id) || null;
/** a visitor's gift as {item: n}, whatever shape the rules keep it in */
export function giftOf(v) { const g = v?.gift; if (!g) return {}; if (typeof g === 'string') return ITEMS[g] ? { [g]: 1 } : {}; if (Array.isArray(g)) return ITEMS[g[0]] ? { [g[0]]: g[1] || 1 } : {}; if (g.item) return ITEMS[g.item] ? { [g.item]: g.n || 1 } : {}; return Object.fromEntries(Object.entries(g).filter(([i, n]) => ITEMS[i] && n > 0)); }
/** whom the community tab shows: at home the village and its guests, elsewhere the hosts and whoever came along */
export function peopleHere(game) { const s = siteOf(game), c = companionOf(game); return s === 'home' ? [...visitors(game).map((v) => personOf(v.npc)), ...VILLAGER_DEFS] : [...RESIDENTS.filter((r) => r.site === s), ...(c ? [personOf(c)] : [])]; }
const call = (game, f, ...a) => { try { return typeof game?.[f] === 'function' ? game[f](...a) : undefined; } catch (e) { console.error(e); return undefined; } };
export function relationOf(game, id) { const r = call(game, 'relation', id), value = Math.max(0, Math.min(100, r?.value ?? game?.state?.community?.rel?.[id] ?? 0)), tier = r?.tier ?? tierOf(value); return { value, tier, name: L(TIERS[tier]) }; }
/** 0..5: how far the five notches are filled. One notch per tier, the last one between "close friend" and full trust */
export function notchFill(value) { const k = tierOf(value), lo = TIERS[k].min, hi = TIERS[k + 1]?.min ?? 100; return Math.min(5, k + Math.max(0, Math.min(1, (value - lo) / (hi - lo)))); }
/** {day, hour} or hours from now -> "akşama doğru" */
export function backAt(until, day, hour) { let h = typeof until === 'number' ? hour + until : (until.day - day) * 24 + until.hour, next = false; if (h >= 28) { h -= 24; next = true; } const b = BACK.find((x) => h < x[0]) || BACK[BACK.length - 1], w = b[lang.v === 'en' ? 2 : 1]; return next ? `${pick(BACK_NEXT)} ${w}` : w; }
export const openRequests = (game) => { if (siteOf(game) !== 'home') return []; const r = call(game, 'requests') || game?.state?.community?.requests || []; return r.filter((x) => (x.state || 'open') === 'open' && ITEMS[x.item]); };
export const requestOf = (game, id) => { const r = call(game, 'requestOf', id); return r === undefined ? openRequests(game).find((x) => x.npc === id) || null : r && (r.state || 'open') === 'open' ? r : null; };
export const helperOf = (game, id) => (game?.state?.community?.helpers || []).find((x) => x.npc === id) || null;
export const helperSlots = (game) => call(game, 'helperSlots') || { used: (game?.state?.community?.helpers || []).length, max: 0 };
export const have = (game, item) => game?.state?.inv?.[item] || 0;
export const waitsText = (req, day) => (req.until == null ? '' : req.until - day <= 0 ? t('waitLast') : t('waitDays', { n: Math.ceil(req.until - day) }));
export const jobsFor = (game, id) => (isResident(id) ? [] : call(game, 'jobsFor', id) || []).filter((j) => JOBS[j.id]);
export function lessonsFor(game, id) { const got = call(game, 'lessonsFor', id); return got || LESSON_IDS.map((l) => ({ id: l, level: game?.state?.community?.lessons?.[id]?.[l] || 0, ok: false, reason: null })); }
export const levelsOf = (game, id) => LESSON_IDS.map((l) => ({ id: l, level: game?.state?.community?.lessons?.[id]?.[l] || 0 }));
export const canTeach = (game, id) => personOf(id).age === 'child' && lessonsFor(game, id).some((l) => l.ok);
export const taughtToday = (game, id) => game?.state?.community?.taught?.[id] === game?.state?.day;
export const barterView = (game, id) => call(game, 'barterView', id) || { stock: [], likes: [], closed: { tr: SAY.closed[0], en: SAY.closed[1] } };
export function moodOf(game, id, give, get) { const r = call(game, 'barterMood', id, give, get); return r || { ok: false, mood: 'empty' }; }
export const weightOf = (m) => Object.entries(m).reduce((a, [i, n]) => a + (ITEMS[i]?.w || 0) * n, 0);
// ---- words: content.js first, a plain sentence of our own otherwise
const V = (id) => Content.VILLAGERS?.[id] || {}, any = (a) => (Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a);
export const greetOf = (id, tier) => L(any(V(id).greet?.[tier])) || pick(SAY.greet);
export const aboutOf = (id, tier) => [L(V(id).desc), ...(V(id).about || []).filter((a) => tier >= a.tier).map((a) => L(a.text))].filter(Boolean);
export const barterLine = (id, k) => L(V(id).barter?.[k]) || (SAY[k] ? pick(SAY[k]) : '');
export const askLine = (id, item) => L(V(id).ask?.[item]) || pick(SAY.ask).replace('{i}', low(L(ITEMS[item])));
export const thanksLine = (id) => L(any(V(id).thanks)) || pick(SAY.thanks);
export const jobLine = (id, k) => L(V(id).job?.[k]) || pick(k === 'refuse' ? SAY.jobRefuse : SAY.accept);
export const lessonLine = (l, k) => L(any(Content.LESSON_TEXT?.[l]?.[k])) || (k === 'intro' ? pick(SAY[l]) : k === 'up' ? t('lessonUp') : pick(SAY.lessonDone));
/** the intro is spoken by the child or by you */
export const lessonIntro = (l) => (Content.LESSON_TEXT?.[l]?.by === 'player' ? t('youSay') : '') + lessonLine(l, 'intro');
export const gotText = (got) => Object.entries(got || {}).filter(([i, n]) => n > 0 && ITEMS[i]).map(([i, n]) => `${n} × ${L(ITEMS[i])}`).join(', ');
export const jobName = (j) => L(JOBS[j]) || j, lessonName = (l) => L(LESSONS[l]) || l;
export const JOB_SIGN = { wood: 'bundle', water: 'drop', gather: 'basket', hunt: 'spearman', grind: 'quern', quarry: 'tpillar', hides: 'hideSign', mend: 'tools', build: 'house' }, LESSON_SIGN = { tracks: 'paw', plants: 'leaf', stone: 'flintSign' };
