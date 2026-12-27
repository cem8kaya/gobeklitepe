// First steps: what the guide teaches, in which order, and how it knows that something has been done. Pure logic, host-testable.
// Every step watches what the player really does. m = measured since the step began, s = game.state, b = {stats, sips} when it began, at = where things are.
const dist = (p, q) => (p && q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 1e9), up = (s, b, k) => (s.stats?.[k] || 0) > (b.stats?.[k] || 0);
/** keys: [keyboard], [touch sign]; to = name of the place the arrow points to; k = 0..1 progress; skip = this step makes no sense just now */
export const STEPS = [
  { id: 'look', sign: 'eye', keys: ['mouse'], k: (m) => m.turned / 1.5 },
  { id: 'walk', sign: 'foot', keys: ['W', 'A', 'S', 'D'], k: (m) => m.walked / 7 },
  { id: 'run', sign: 'run', keys: ['Shift', 'W'], touch: 'run', k: (m) => m.ran / 8 },
  { id: 'sneak', sign: 'sneak', keys: ['C'], touch: 'sneak', k: (m) => m.sneaked / 1.2 },
  { id: 'eat', sign: 'eat', keys: ['F'], touch: 'eat', k: (m, s, b) => (m.tried || up(s, b, 'eaten') || up(s, b, 'drunk') ? 1 : 0), skip: (s) => s.vitals.hunger > 92 && s.vitals.water > 92 },
  { id: 'bag', sign: 'bag', keys: ['I'], touch: 'bag', k: (m) => (m.panels.inventory ? 1 : 0) },
  { id: 'fire', sign: 'hearth', keys: ['E'], touch: 'hand', to: 'hearth', k: (m, s, b, at) => (up(s, b, 'fires') || (s.hearth.lit && dist(m.pos, at.hearth) < 4.5) ? 1 : 0) },
  { id: 'store', sign: 'flintSign', keys: ['E'], touch: 'hand', to: 'storage', k: (m, s) => (s.inv.flint > 0 ? 1 : 0), skip: (s) => !(s.storage.flint > 0 || s.inv.flint > 0) },
  { id: 'make', sign: 'hammer', keys: ['E'], touch: 'hand', to: 'knap', k: (m, s, b) => (up(s, b, 'crafted') ? 1 : 0) },
  { id: 'talk', sign: 'bond', keys: ['E'], touch: 'hand', to: 'npc', k: (m, s, b) => (m.talked || up(s, b, 'talks') ? 1 : 0), skip: (s) => s.hour >= 21.5 || s.hour < 5 },
  { id: 'gather', sign: 'ear', keys: ['E'], touch: 'hand', to: 'forage', k: (m, s, b) => ((s.stats?.gathered || 0) - (b.stats?.gathered || 0)) / 3 },
  { id: 'water', sign: 'drop', keys: ['E'], touch: 'hand', to: 'water', k: (m, s, b, at) => (up(s, b, 'drunk') && dist(m.pos, at.water) < 6 || (s.sips > b.sips && s.sips >= s.skinCap) || (s.sips >= s.skinCap && s.vitals.water > 95 && dist(m.pos, at.water) < 2.5) ? 1 : 0) },
  { id: 'day', sign: 'tally', keys: ['J'], touch: 'bag', k: (m) => (m.panels.journal ? 1 : 0) },
  { id: 'end', sign: 'sun', keys: ['H'], touch: 'bars', last: true, k: (m) => m.time / 22 },
];
export const STEP_IDS = STEPS.map((s) => s.id);
const zero = (o = {}) => ({ turned: 0, walked: 0, ran: 0, sneaked: 0, time: 0, talked: false, tried: false, panels: {}, pos: null, dir: null, ...o });
/** obs: {dt, pos:[x,z], dir:[yaw,pitch] of the camera, moving, panel, talking, at:{hearth, storage, knap, npc, forage, water}} */
export function createGuide() {
  let i = -1, m = zero(), b = null; const base = (s) => ({ stats: { ...s.stats }, sips: s.sips });
  const G = {
    get on() { return i >= 0; }, get index() { return i; }, get step() { return STEPS[i] || null; }, get progress() { return G.k || 0; }, k: 0,
    start(s, at = 0) { i = Math.max(0, Math.min(STEPS.length - 1, at | 0)); m = zero(); b = s ? base(s) : null; G.k = 0; }, stop() { i = -1; G.k = 0; },
    /** -> 'next' | 'end' */
    next(s) { if (i < 0) return 'end'; i++; m = zero({ pos: m.pos, dir: m.dir }); b = s ? base(s) : null; G.k = 0; if (i < STEPS.length) return 'next'; i = -1; return 'end'; },
    /** -> 'done' when the step has just been reached, 'skip' when it makes no sense now, else null */
    watch(o, s) {
      const S = STEPS[i]; if (!S || !s) return null; b ||= base(s); m.time += o.dt; if (o.panel) m.panels[o.panel] = true; if (o.talking) m.talked = true;
      if (o.dir) { if (m.dir) { let d = Math.abs(o.dir[0] - m.dir[0]); if (d > Math.PI) d = Math.PI * 2 - d; m.turned += Math.min(0.6, d + Math.abs(o.dir[1] - m.dir[1])); } m.dir = [...o.dir]; }
      if (o.pos) { if (m.pos) { const d = Math.min(1.2, dist(o.pos, m.pos)); if (o.moving !== 'idle') { m.walked += d; if (o.moving === 'run') m.ran += d; } } if (o.moving === 'sneak') m.sneaked += o.dt; m.pos = [...o.pos]; }
      if (S.skip?.(s)) return 'skip'; G.k = Math.max(0, Math.min(1, S.k(m, s, b, o.at || {}) || 0)); return G.k >= 1 ? 'done' : null;
    },
    /** the key was right, there was just no need to eat */
    tried() { m.tried = true; },
    save: () => (i >= 0 ? { at: STEPS[i].id } : null), load(o, s) { const k = STEP_IDS.indexOf(o?.at); if (k >= 0) G.start(s, k); else G.stop(); },
  };
  return G;
}
/** the basic jobs, as the help page tells them: [sign, id] */
export const WORKS = [['hearth', 'fire'], ['drop', 'water'], ['ear', 'gather'], ['bow', 'hunt'], ['haunch', 'cook'], ['flintSign', 'knap'], ['hideSign', 'hide'], ['tpillar', 'pillar'], ['bond', 'people'], ['house', 'house'], ['snow', 'winter'], ['moon', 'sleep']];
