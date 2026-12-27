// What the player carries, wears and holds; the shared store; tool wear; eating, drinking and sharing.
import { ITEMS, ITEM_IDS } from '../data/items.js';
import { QUALITY_ITEMS } from '../data/craftwork.js';
import { addVital } from './vitals.js';
import { isGraded, powerOf } from './skills.js';
import { isAway, siteOf, onRoad, troughOf, useTrough } from './place.js';
import { addTie } from './network.js';
import { R, TOAST, NET } from './text.js';

export const BASE_CAP = 16, BASKET_CAP = 9, SIP_KG = 0.2, SIPS_PER_SKIN = 5, MAX_SKINS = 2, TROUGH_CAP = 20;
export const SIP_WATER = 20, STREAM_WATER = 60, TORCH_HOURS = 4;
/** a fine basket holds more, a fine skin one sip more (index = grade) */
export const basketCap = (grade = 1) => [8, BASKET_CAP, 11][grade];
export const skinSips = (grades) => { let n = 0; for (const q of grades.slice(0, MAX_SKINS)) n += [SIPS_PER_SKIN - 1, SIPS_PER_SKIN, SIPS_PER_SKIN + 1][q]; return n; };
const WEARABLE = ['cloak', 'sandals', 'sunhat', 'necklace', 'shell_necklace', 'ochre'];
/** the cutting edge at hand: flint for everyday work, obsidian first where the finer edge counts (keen). null = none */
export const edgeOf = (g, keen = false) => (keen ? ['obsidian_blade', 'blade'] : ['blade', 'obsidian_blade']).find((id) => g.state.inv[id] > 0) ?? null;
export const KEEN = 1.12;                // obsidian against flint of the same grade
export const edgePower = (g, id) => powerOf(g, id) * (id === 'obsidian_blade' ? KEEN : 1);
const r3 = (x) => Math.round(x * 1000) / 1000;
/** whole number of things asked for, at least 1 */
const whole = (n) => Math.max(1, Math.floor(Number.isFinite(+n) ? +n : 1));

export function createInventory(g) {
  const s = g.state, P = g.priv; // P.tools[id] / P.stored[id]: remaining life of every single tool; P.grades[id] / P.storedGrades[id]: its grade, side by side. The finest comes first and is in use
  const pad = (a, n) => { while (a.length < n) a.push(1); return a; };
  /** the grade shown for an item: the piece in use, else the best one in the store */
  const mark = (id) => { if (!isGraded(id)) return; const q = s.inv[id] > 0 ? P.grades[id]?.[0] ?? 1 : s.storage[id] > 0 ? Math.max(...pad(P.storedGrades[id]?.slice() ?? [], 1)) : undefined; if (q === undefined) delete s.quality[id]; else if (s.quality[id] !== q) s.quality[id] = q; };
  /** put one piece in its place: behind everything at least as good */
  const insert = (grades, lives, grade, life) => { let i = grades ? grades.length : lives.length; if (grades) { while (i > 0 && grades[i - 1] < grade) i--; grades.splice(i, 0, grade); } if (lives) lives.splice(i, 0, life); };
  const inv = {
    has: (id, n = 1) => (s.inv[id] || 0) >= n,
    count: (id) => s.inv[id] || 0,
    recalc() {
      for (const id of QUALITY_ITEMS) if (s.inv[id] > 0) { pad((P.grades[id] ??= []), s.inv[id]).length = s.inv[id]; mark(id); } else if (P.grades[id]) delete P.grades[id];
      s.cap = BASE_CAP + (s.inv.basket > 0 ? basketCap(P.grades.basket[0]) : 0); s.skinCap = s.inv.waterskin > 0 ? skinSips(P.grades.waterskin) : 0; if (s.sips > s.skinCap) s.sips = s.skinCap;
      let kg = s.sips * SIP_KG; for (const id in s.inv) kg += s.inv[id] * (ITEMS[id]?.w || 0); s.load = r3(kg);
      for (const id in s.dur) if (!P.tools[id]?.length) delete s.dur[id];
      for (const id in P.tools) if (P.tools[id].length) s.dur[id] = P.tools[id][0];
    },
    room: (id) => Math.max(0, Math.floor((s.cap + (id === 'basket' && !s.inv.basket ? BASKET_CAP : 0) - s.load + 1e-6) / (ITEMS[id]?.w || 0.001))),
    /** put n of id into the pack (no weight check); q = quality 0..1 sets the life of fresh tools, durs and grades restore exact values */
    add(id, n = 1, { q = 0.67, durs = null, grades = null } = {}) {
      if (!(n > 0)) return; const had = s.inv[id] || 0; s.inv[id] = had + n;
      const D = ITEMS[id]?.dur, t = D ? (P.tools[id] ??= []) : null, a = isGraded(id) ? pad((P.grades[id] ??= []), t ? t.length : had) : null;
      if (t || a) for (let i = 0; i < n; i++) insert(a, t, grades?.[i] ?? 1, durs?.[i] ?? (D ? Math.max(2, Math.round(D * (0.6 + 0.6 * q))) : 0));
      inv.recalc(); g.emit('item', { id, qty: n });
    },
    remove(id, n = 1) {
      const have = s.inv[id] || 0; n = Math.min(n, have); if (!(n > 0)) return {};
      if (have - n <= 0) delete s.inv[id]; else s.inv[id] = have - n;
      const cut = (t) => (t ? t.splice(Math.max(0, t.length - n), n) : undefined), out = { durs: cut(P.tools[id]), grades: cut(P.grades[id]) };   // the plainest pieces go first
      if (!s.inv[id]) { if (s.hand === id) s.hand = null; if (id !== 'ochre' && s.wear[id]) s.wear[id] = false; }
      inv.recalc(); mark(id); return out;
    },
    /** use up the best one (an arrow leaves the bow): returns its grade */
    useBest(id) { const a = P.grades[id], q = a?.[0] ?? 1; if (a) a.push(a.shift()); inv.remove(id, 1); return q; },
    /** spend tool life; the tool breaks at 0 and the next one, if any, takes its place */
    wearTool(id, n = 1) {
      const t = P.tools[id]; if (!t?.length) return; t[0] -= n;
      if (t[0] <= 0) { t.shift(); P.grades[id]?.shift(); const left = (s.inv[id] || 1) - 1; if (left > 0) s.inv[id] = left; else { delete s.inv[id]; if (s.hand === id) s.hand = null; } g.toast(TOAST.broke(id), 'warn'); }
      inv.recalc(); mark(id);
    },
    storeAdd(id, n, { durs = null, grades = null } = {}) {
      const had = s.storage[id] || 0; s.storage[id] = had + n; const D = ITEMS[id]?.dur, t = D ? (P.stored[id] ??= []) : null, a = isGraded(id) ? pad((P.storedGrades[id] ??= []), t ? t.length : had) : null;
      if (t || a) for (let i = 0; i < n; i++) insert(a, t, grades?.[i] ?? 1, durs?.[i] ?? D); mark(id);
    },
    /** the best pieces first, or the plainest ones when they are only used up */
    storeRemove(id, n, plain = false) {
      const have = s.storage[id] || 0; n = Math.min(n, have); if (have - n <= 0) delete s.storage[id]; else s.storage[id] = have - n;
      const cut = (t) => (t ? t.splice(plain ? Math.max(0, t.length - n) : 0, n) : undefined), out = { durs: cut(P.stored[id]), grades: cut(P.storedGrades[id]) }; mark(id); return out;
    },
    /** saves from before there were grades */
    markAll() { for (const id of QUALITY_ITEMS) mark(id); },
    /** portions of food carried + stored (away from home only carried): a prepared meal is 1, small fruit and nuts a fraction */
    portions() { const near = !isAway(g); let n = 0; for (const id of ITEM_IDS) n += portionOf(id) * ((s.inv[id] || 0) + (near ? s.storage[id] || 0 : 0)); return Math.round(n * 100) / 100; },
    /** use up food worth n portions: store first, plain food before good meals */
    spendPortions(n) {
      const ids = ITEM_IDS.filter((id) => portionOf(id) > 0).sort((a, b) => portionOf(a) - portionOf(b) || (ITEMS[a].food.hunger - ITEMS[b].food.hunger)), used = {};
      for (const src of isAway(g) ? ['inv'] : ['storage', 'inv']) for (const id of ids) while (n > 0.005 && (s[src][id] || 0) > 0) { if (src === 'inv') inv.remove(id, 1); else inv.storeRemove(id, 1); used[id] = (used[id] || 0) + 1; n -= portionOf(id); }
      return used;
    },
  };
  return inv;
}

export const portionOf = (id) => { const it = ITEMS[id]; return it?.cat === 'food' && it.food ? Math.min(1, it.food.hunger / 12) : 0; };

// ---- player actions ----
const no = (reason) => ({ ok: false, reason });

export function eat(g, id) {
  if (id === 'waterskin') return drink(g, 'skin');
  const s = g.state, it = ITEMS[id]; if (s.over) return no(R.over);
  if (!it) return no(R.nothingHere); if (!g.inv.has(id)) return no(R.noSuch(id));
  if (id === 'meat_raw') return no(R.cookFirst);
  if (!it.food) return no(['einkorn', 'barley', 'lentil', 'acorn'].includes(id) ? R.processFirst(id) : R.notFood(id));
  if (s.vitals.hunger > 96) return no(R.full);
  g.inv.remove(id, 1);
  const f = it.food; addVital(g, 'hunger', f.hunger || 0); addVital(g, 'water', f.water || 0);
  if (f.warm && s.vitals.warmth < 58) s.vitals.warmth = Math.min(58, s.vitals.warmth + f.warm);
  if (id === 'herbs') addVital(g, 'health', 0.5);
  s.stats.eaten++;
  return { ok: true, food: f };
}

/** drink() = drink one's fill from open water (stream, lake, spring); drink('skin') = one sip from the waterskin, same as eat('waterskin');
 *  drink('trough') = one sip from the communal trough */
export function drink(g, from = 'stream') {
  const s = g.state, v = s.vitals; if (s.over) return no(R.over);
  if (from === 'skin') { if (!(s.inv.waterskin > 0)) return no(R.noSkin); if (s.sips < 1) return no(R.skinEmpty); }
  if (from === 'trough' && troughOf(g) < 1) return no(onRoad(g) ? NET.onRoad : R.troughEmpty);
  if (v.water > 97) return no(R.notThirsty);
  if (from === 'skin') { s.sips--; g.inv.recalc(); } else if (from === 'trough') useTrough(g, 1);
  const open = from !== 'skin' && from !== 'trough';
  addVital(g, 'water', open ? STREAM_WATER : SIP_WATER); if (v.warmth > 60) v.warmth -= open ? 6 : 2.5; s.stats.drunk++;
  return { ok: true, from: open ? 'stream' : from, sips: s.sips };
}

export function fillSkin(g) {
  const s = g.state; if (s.over) return no(R.over); if (!(s.inv.waterskin > 0)) return no(R.noSkin);
  if (s.sips >= s.skinCap) return no(R.skinFull);
  const got = s.skinCap - s.sips; s.sips = s.skinCap; g.inv.recalc();
  return { ok: true, got, sips: s.sips };
}

export function equip(g, id) {
  const s = g.state; if (s.over) return no(R.over);
  if (id == null) { s.hand = null; return { ok: true, hand: null }; }
  if (!ITEMS[id]?.equip) return no(R.notEquip(id)); if (!g.inv.has(id)) return no(R.noSuch(id));
  s.hand = id; return { ok: true, hand: id };
}

export function wearToggle(g, id) {
  const s = g.state; if (s.over) return no(R.over); if (!WEARABLE.includes(id)) return no(R.notWear(id));
  if (s.wear[id]) { s.wear[id] = false; return { ok: true, on: false }; }
  if (!g.inv.has(id)) return no(R.noSuch(id));
  s.wear[id] = true;
  if (id === 'ochre') g.inv.remove('ochre', 1);                                       // painted on; it wears off with sleep
  if (id.endsWith('necklace') && !g.priv.flags[id]) { g.priv.flags[id] = true; g.addBond(ITEMS[id].wear.bond, true); } // others notice, once
  return { ok: true, on: true };
}

export function drop(g, id, n = 1) {
  if (g.state.over) return no(R.over); if (!g.inv.has(id)) return no(R.noSuch(id));
  n = Math.min(whole(n), g.inv.count(id)); g.inv.remove(id, n); return { ok: true, n };
}
export function store(g, id, n = 1) {
  const s = g.state; if (s.over) return no(R.over); if (isAway(g)) return no(NET.storeHome); if (!g.inv.has(id)) return no(R.noSuch(id));
  n = Math.min(whole(n), g.inv.count(id)); g.inv.storeAdd(id, n, g.inv.remove(id, n)); g.note('stock', id, n); return { ok: true, n };
}
export function take(g, id, n = 1) {
  const s = g.state; if (s.over) return no(R.over); if (isAway(g)) return no(NET.storeHome); if (!(s.storage[id] > 0)) return no(R.notStored(id));
  n = Math.min(whole(n), s.storage[id], g.inv.room(id)); if (n < 1) return no(R.tooHeavy(id));
  g.inv.add(id, n, g.inv.storeRemove(id, n)); return { ok: true, n };
}

/** give food, or water poured into the communal trough, to everyone; at another settlement to the hosts, which also raises the tie. Returns {ok, n, bond, tie?} */
export function share(g, id, n = 1) {
  const s = g.state, site = siteOf(g); if (s.over) return no(R.over); if (onRoad(g)) return no(NET.onRoad); n = whole(n);
  const day = g.today();
  if (id === 'water') {
    if (!(s.inv.waterskin > 0)) return no(R.noSkin); if (s.sips < 1) return no(R.skinEmpty); if (troughOf(g) > TROUGH_CAP - 1) return no(R.troughFull);
    n = Math.min(n, s.sips, Math.floor(TROUGH_CAP - troughOf(g))); s.sips -= n; useTrough(g, -n); g.inv.recalc();
    const raw = Math.min(n * 0.4, Math.max(0, 3 - day.water)); day.water += raw; const bond = g.addBond(raw); g.note('pour', null, n);
    return { ok: true, n, bond, ...(site ? { tie: addTie(g, site, 0.2 * n, { deal: true }) } : null) };
  }
  const worth = id === 'meat_raw' ? 1.5 : id === 'fat' ? 0.4 : id === 'brew' ? 1 : portionOf(id);
  if (!(worth > 0)) return no(R.notShareable); if (!g.inv.has(id)) return no(R.noSuch(id));
  n = Math.min(n, g.inv.count(id)); g.inv.remove(id, n);
  // the first meals of the day mean the most; beyond ~6 portions a day people simply eat with thanks
  const p = worth * n, raw = Math.min(Math.max(0, 8 - day.shared), p * 1.3 + ((ITEMS[id].food?.hunger || 0) > 20 ? 0.3 * n : 0));
  day.shared += raw; s.stats.shared += p; const bond = g.addBond(raw); g.note('share', id, p);
  return { ok: true, n, bond, ...(site ? { tie: addTie(g, site, Math.min(4, 1.1 * p), { deal: true }) } : null) };
}

/** torches burn down while held */
export function stepTorch(g, h) {
  const s = g.state; if (s.hand !== 'torch') return;
  s.torch -= h * (1 + 0.8 * s.weather.rain);
  if (s.torch <= 0) { s.torch = TORCH_HOURS; g.inv.remove('torch', 1); g.toast(TOAST.torchOut, 'info'); }
}
