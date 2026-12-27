// The new T-pillar. stage 0 untouched, 1 quarry, 2 shape, 3 relief (progress 0..1 inside each),
// 3 with progress 1 = finished and waiting for the haul, 4 = hauled to its socket, waiting for the raising rite, 5 = raised.
import { addVital } from './vitals.js';
import { grow, tierIn, TIER } from './skills.js';
import { edgeOf } from './inventory.js';
import { knows } from './network.js';
import { isAway, awayReason } from './place.js';
import { R, COMM, TOAST, HANDS } from './text.js';
import { phaseAt } from './clock.js';
import { sunTimes } from '../core/astro.js';

export const MOTIFS = ['fox', 'snake', 'crane', 'boar', 'aurochs', 'vulture', 'scorpion', 'leopard'];
export const PILLAR = { perDay: 3, sessionHours: 1, haulHours: 2, haulBond: 45, raiseBond: 60, raiseFood: 6, haul: { rope: 2, wood: 4 } };
const total = (s, id) => (s.inv[id] || 0) + (s.storage[id] || 0);

export function setMotif(g, id) {
  const p = g.state.pillar; if (id === 'own' && !g.state.design) return { ok: false, reason: HANDS.designFirst }; if (id !== 'own' && !MOTIFS.includes(id)) return { ok: false, reason: R.motifUnknown };
  if (p.motif && p.motif !== id && (p.stage > 3 || (p.stage === 3 && p.progress > 0))) return { ok: false, reason: R.motifLocked };
  p.motif = id; return { ok: true, motif: id };
}

/** what the next step asks for: {ok, haul, stage, needs:[{id, need, have, ok, reason}], reason}. haul = the next step is hauling.
 *  A missing motif is listed (id 'motif') but does not block: the player simply chooses one. */
export function pillarNeeds(g) {
  const s = g.state, p = s.pillar, needs = [], haul = p.stage === 3 && p.progress >= 1;
  const need = (id, n, have, reason, extra) => { const ok = have >= n; needs.push({ id, need: n, have: Math.floor(have * 10) / 10, ok, reason: ok ? null : reason, ...extra }); };
  if (p.stage >= 5) return { ok: false, haul: false, stage: 5, needs, reason: R.pillarDone }; if (isAway(g)) return { ok: false, haul, stage: p.stage, needs, reason: awayReason(g) };
  if (p.stage === 4) {
    need('bond', PILLAR.raiseBond, s.vitals.bond, R.raisingBond); need('food', PILLAR.raiseFood, g.inv.portions(), R.needPortions(PILLAR.raiseFood), { food: true });
  } else {
    const sun = sunTimes(s.season), light = s.hour >= sun.rise - 0.2 && s.hour <= sun.set + 0.1, calm = s.weather.storm <= 0.55;
    if (haul) { need('bond', PILLAR.haulBond, s.vitals.bond, R.haulNeedsBond); for (const id in PILLAR.haul) need(id, PILLAR.haul[id], total(s, id), R.haulNeedsGear); }
    else {
      need('hammerstone', 1, s.inv.hammerstone || 0, R.needHammer, { tool: true });
      if (p.stage === 3) need('blade', 1, (s.inv.blade || 0) + (s.inv.obsidian_blade || 0), R.needBladeRelief, { tool: true });
      need('session', 1, Math.ceil(PILLAR.perDay - g.today().work), R.enoughWork); // a helper's half session leaves half a turn, which is still a turn
    }
    need('light', 1, light ? 1 : 0, R.dark); need('calm', 1, calm ? 1 : 0, R.stormWork); need('energy', 12, s.vitals.energy, R.tooTired);
    if (p.stage === 3 && !p.motif) needs.push({ id: 'motif', need: 1, have: 0, ok: true, reason: R.needMotif, choose: true });
  }
  const bad = needs.find((n) => !n.ok);
  if (bad) needs.sort((a, b) => a.ok - b.ok);   // what is missing first
  return { ok: !bad, haul, stage: p.stage, needs, reason: bad ? bad.reason : null };
}

/** adds to the stone; returns the stage that was completed, if any */
export function carve(g, amount) {
  const p = g.state.pillar; if (p.stage > 3 || (p.stage === 3 && p.progress >= 1)) return null;
  if (p.stage === 0) { p.stage = 1; p.progress = 0; g.toast(TOAST.stage[1], 'work'); }
  const stage = p.stage; p.progress += amount; if (p.progress < 1) return null;
  if (stage < 3) { p.stage++; p.progress -= 1; } else p.progress = 1; g.toast(TOAST.stage[stage + 1], 'work'); return stage;
}
/** may a neighbour go to the pillar now? null, or why not */
export function helperGate(g) {
  const s = g.state, p = s.pillar, set = sunTimes(s.season).set; if (p.stage >= 5) return R.pillarDone; if (p.stage === 4 || (p.stage === 3 && p.progress >= 1)) return COMM.quarryDone;
  if (p.stage === 3 && !p.motif) return COMM.quarryMotif; if (g.today().work >= PILLAR.perDay) return COMM.quarryEnough; return s.hour + 2 > set ? R.dark : null;
}

/** one session: carving (stages 1-3) or, once the relief is finished, the haul. main asks pillarNeeds().haul to tell which */
export function pillarWork(g, quality = 0.6) {
  const s = g.state, p = s.pillar, out = (ok, reason, extra) => ({ ok, stage: p.stage, progress: p.progress, reason, ...extra });
  if (s.over) return out(false, R.over); if (p.stage >= 5) return out(false, R.pillarDone); if (p.stage === 4) return out(false, R.readyToRaise);
  const n = pillarNeeds(g); if (!n.ok) return out(false, n.reason, { needs: n.needs }); if (p.stage === 3 && !p.motif) return out(false, R.needMotif, { needs: n.needs });
  const day = g.today(), q = Number.isFinite(quality) ? Math.min(1, Math.max(0, quality)) : 0.6, together = phaseAt(s.hour) === 'afternoon';
  if (n.haul) {
    for (const id in PILLAR.haul) { const own = Math.min(PILLAR.haul[id], s.inv[id] || 0); g.inv.remove(id, own); if (PILLAR.haul[id] > own) g.inv.storeRemove(id, PILLAR.haul[id] - own); }
    addVital(g, 'energy', -12); g.advance(PILLAR.haulHours, { moving: 'walk', working: true }, 'work'); if (s.over) return out(false, R.over);
    p.stage = 4; p.progress = 1; const bond = g.addBond(4 + 2 * q); s.stats.work++; g.toast(TOAST.stage.haul, 'work'); g.note('work');
    return out(true, null, { hauled: true, bond });
  }
  const stage = Math.max(1, p.stage); g.inv.wearTool('hammerstone', 3); if (stage === 3) g.inv.wearTool(edgeOf(g), 2);
  addVital(g, 'energy', -7);
  // about ten good sessions for stages 1-3; the afternoon crew and a strong bond make lighter work, numb or overheated hands slower
  const finished = carve(g, (0.2 + 0.13 * q) * TIER.carve[tierIn(g, 'carve')] * (knows(g, 'face') ? 1.1 : 1) * (together ? 1 : 0.78) * (s.vitals.bond >= 50 ? 1.12 : 1) * (s.vitals.warmth < 32 || s.vitals.warmth > 80 ? 0.8 : 1));
  day.work++; s.stats.work++; grow(g, 'carve', q, 1.4);
  g.advance(PILLAR.sessionHours, { moving: 'idle', working: true, shade: Math.max(0.35, g.act.shade || 0) }, 'work'); if (s.over) return out(false, R.over);
  const bond = g.addBond(together ? 1.6 : 0.6); g.note('work');
  return out(true, null, { finished, bond, together, left: Math.max(0, Math.ceil(PILLAR.perDay - day.work)) });
}
