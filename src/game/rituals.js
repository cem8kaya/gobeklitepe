// Rites: status, costs and rewards. Where they happen is checked by main; here only time, needs and the once-a-day rule.
import { clamp } from '../core/rng.js';
import { addVital } from './vitals.js';
import { PILLAR } from './pillar.js';
import { onRite } from './community.js';
import { isAway, awayReason, fireState } from './place.js';
import { friends, thankGuests, knows } from './network.js';
import { R, TOAST } from './text.js';

const AS_GUEST = new Set(['story', 'feast']);   // by the hosts' fire; the others need the places of home
const HELP = { score: 0.06, bond: 2.5 };        // what every friendly settlement adds when the pillar is raised

export const RITUAL_IDS = ['story', 'ancestors', 'pour', 'feast', 'raising'];
const FIRST_RAISING = 4; // the guests need three days to arrive
const SLACK = 1.5; // a rite begun in time may end a little late
// [base, extra at score 1]
const RITES = {
  story:     { windows: [[19, 23]], when: R.storyTime, hours: 0.8, bond: [2.2, 3.2], health: [2, 3], energy: [5, 6], warmth: 6 },
  ancestors: { windows: [[17, 21]], when: R.ancestorsTime, hours: 0.7, bond: [2.8, 4.8], health: [2, 5], energy: [2, 4], ochre: 1, portions: 1 },
  pour:      { windows: [[5, 7], [17, 20]], when: R.pourTime, hours: 0.4, bond: [1.4, 2.6], health: [1, 3], energy: [4, 6], sips: 2 },
  feast:     { windows: [[18, 23]], when: R.feastTime, hours: 1.4, bond: [4.5, 6.5], health: [2, 4], energy: [-6, 3], portions: 4, warmth: 14, hunger: 34 },
  raising:   { windows: [[8, 21]], when: R.raisingTime, hours: 1.6, bond: [12, 8], health: [4, 6], energy: [-8, 4], portions: PILLAR.raiseFood, warmth: 8, hunger: 30 },
};
/** knowledge cards (src/data/content.js) taught when main passes none in extra.card */
export const RITUAL_CARDS = { ancestors: 'skulls', pour: 'bedrock_room', feast: 'feast', raising: 'raising' };

function status(g, id, slack = 0) {
  const s = g.state, D = RITES[id], needs = []; if (!D) return { ok: false, reason: R.unknownRite, needs };
  let reason = s.over ? R.over : s.journey || (isAway(g) && !AS_GUEST.has(id)) ? awayReason(g) : null; const need = (nid, n, have, r, extra) => { const ok = have >= n; needs.push({ id: nid, need: n, have: Math.floor(have * 10) / 10, ok, reason: ok ? null : r, ...extra }); if (!ok) reason ??= r; };
  if (id === 'raising') { if (s.day < FIRST_RAISING) reason ??= R.raisingGuests; if (s.pillar.stage >= 5) reason ??= R.raisingDone; else if (s.pillar.stage < 4) reason ??= R.raisingStage; }
  if (s.rituals[id].lastDay === s.day) reason ??= R.doneToday;
  need('time', 1, D.windows.some(([a, b]) => s.hour >= a - 0.001 && s.hour <= b + slack) ? 1 : 0, D.when, { windows: D.windows });
  if (id === 'story') need('fire', 1, fireState(g, 'hearth').lit ? 1 : 0, R.storyFire);
  if (id === 'raising') need('bond', PILLAR.raiseBond, s.vitals.bond, R.raisingBond);
  if (D.ochre) need('ochre', D.ochre, s.inv.ochre || 0, R.needOchre);
  if (D.sips) need('water', D.sips, s.sips, R.needSips(D.sips));
  if (D.portions) need('food', D.portions, g.inv.portions(), D.portions === 1 ? R.needOffering : R.needPortions(D.portions), { food: true });
  if (id === 'feast') needs.push({ id: 'brew', need: 1, have: s.inv.brew || 0, ok: true, optional: true, evidence: 'debated', reason: null });
  return { ok: !reason, reason, needs };
}
export const ritualStatus = (g, id) => status(g, id);

/** extra: {card} knowledge card to teach, {brew: false} to leave the drink out */
export function ritualFinish(g, id, score = 0.5, extra = {}) {
  const st = status(g, id, SLACK); if (!st.ok) return { ok: false, reason: st.reason, rewards: {} };
  const s = g.state, D = RITES[id], v = s.vitals, helpers = id === 'raising' ? friends(g).length : 0, q = clamp((Number.isFinite(score) ? score : 0.5) + HELP.score * helpers), x = extra || {}, log = s.rituals[id], rewards = {};
  log.lastDay = s.day; log.count++; log.best = Math.max(log.best, q); s.stats.rituals++;
  if (D.ochre) g.inv.remove('ochre', D.ochre);
  if (D.sips) { s.sips -= D.sips; g.inv.recalc(); }
  if (D.portions) rewards.shared = g.inv.spendPortions(D.portions);
  let bond = D.bond[0] + D.bond[1] * q; if (s.wear.ochre || s.wear.necklace || s.wear.shell_necklace) bond *= 1.08; bond += HELP.bond * helpers; if (id === 'story' && !isAway(g) && knows(g, 'tale')) bond *= 1.3;
  if (id === 'feast' && x.brew !== false && s.inv.brew > 0) { g.inv.remove('brew', 1); rewards.brew = 1; bond += 1.5; if (v.warmth < 60) v.warmth = Math.min(60, v.warmth + 6); } // debated: one shared cup, nothing more
  const dance = id === 'feast' || id === 'raising';
  g.advance(D.hours, { moving: dance ? 'walk' : 'idle', heat: id === 'story' || id === 'feast' ? 0.75 : g.act.heat }, dance ? 'work' : 'rest');
  if (s.over) return { ok: false, reason: R.over, rewards };
  const put = (key, n) => { const a = v[key]; addVital(g, key, n); rewards[key] = Math.round((v[key] - a) * 10) / 10; };
  rewards.bond = g.addBond(bond); put('health', D.health[0] + D.health[1] * q); put('energy', D.energy[0] + D.energy[1] * q);
  if (D.hunger) put('hunger', D.hunger);
  if (D.warmth && v.warmth < 56) { const a = v.warmth; v.warmth = Math.min(56, a + D.warmth); rewards.warmth = Math.round((v.warmth - a) * 10) / 10; }
  if (id === 'ancestors' && q >= 0.25) { s.buffs.calm = 30 * (0.6 + 0.4 * q); rewards.buff = 'calm'; g.toast(TOAST.calm, 'rite'); }
  if (id === 'pour' && q >= 0.25) { s.buffs.vision = 3 + 5 * q; s.vision = true; rewards.buff = 'vision'; g.toast(TOAST.vision, 'rite'); }
  const card = x.card ?? RITUAL_CARDS[id]; if (card) { rewards.card = card; g.learn(card); }
  g.note('ritual', id); onRite(g);
  if (helpers) rewards.guests = thankGuests(g);
  if (id === 'raising') { s.pillar.stage = 5; s.pillar.progress = 1; g.toast(TOAST.stage[5], 'work'); if (!s.won) { s.won = true; s.stats.wonDay = s.day; g.emit('won', { day: s.day }); } }
  return { ok: true, rewards, score: q };
}
