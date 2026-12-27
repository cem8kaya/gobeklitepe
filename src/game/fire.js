// The communal hearth and the fire at home: fuel, flames, embers, and the neighbour who tends the fire.
import { clamp } from '../core/rng.js';
import { addVital } from './vitals.js';
import { isAway, siteOf } from './place.js';
import { addTie } from './network.js';
import { R, TOAST, NET } from './text.js';

export const FIRE = {
  hearth: { woods: 10, ember: 8 },   // full load = 10 logs = ~10 h; the ember lasts ~8 h after the flames
  home: { woods: 8, ember: 8 },
};

export function stepFires(g, h) {
  const s = g.state, w = s.weather;
  for (const where of ['hearth', 'home']) {
    const f = s[where], C = FIRE[where], open = where === 'hearth';
    if (f.lit) {
      const rate = (1 / C.woods) * (open ? 1 + 1.1 * w.rain + 0.4 * w.snowfall + 0.05 * Math.max(0, w.windSpeed - 4) : 0.9);
      f.fuel -= rate * h; f.ember = 1;
      if (f.fuel <= 0) { f.fuel = 0; f.lit = false; g.toast(open ? TOAST.hearthOut : TOAST.homeOut, 'info'); }
    } else if (f.ember > 0) {
      f.ember = Math.max(0, f.ember - h * (1 / C.ember) * (open ? 1 + 0.9 * w.rain + 0.3 * w.snowfall : 0.9));
      if (f.ember === 0 && open) g.toast(TOAST.emberDead, 'warn');
    }
  }
  // a neighbour keeps a small daytime fire and rekindles it if nobody did by 08:00; at night the hearth is left to its ember
  const hr = s.hour, f = s.hearth;
  if (hr >= 8 && hr < 21.5) {
    if (!f.lit) { f.lit = true; f.ember = 1; f.fuel = Math.max(f.fuel, 0.2); g.toast(TOAST.keeper, 'info'); }
    else if (f.fuel < 0.12) f.fuel = 0.24;
  } else if (hr >= 21.5 && hr - h < 21.5 && f.lit && f.fuel < 0.3) f.fuel = 0.3; // banked for the night: flames until after midnight, ember until morning
}

export function addFuel(g, where = 'hearth') {
  const s = g.state, f = s[where], C = FIRE[where]; if (s.over) return { ok: false, reason: R.over };
  if (!f || !C) return { ok: false, reason: R.nothingHere };
  if (s.journey) return { ok: false, reason: NET.onRoad }; if (!(s.inv.wood > 0)) return { ok: false, reason: R.noWood };
  if (isAway(g)) { g.inv.remove('wood', 1); addTie(g, siteOf(g), 0.6, { deal: true }); g.note('fire', where); return { ok: true, fuel: 0.9, lit: true }; }   // a log for the hosts' fire
  if (f.fuel > 1 - 0.5 / C.woods) return { ok: false, reason: R.fireFull };
  g.inv.remove('wood', 1); f.fuel = clamp(f.fuel + 1 / C.woods);
  if (f.lit) g.note('fire', where);
  return { ok: true, fuel: f.fuel, lit: f.lit };
}

/** rekindle: easy from an ember (or carrying fire from the other hearth / a lit torch), otherwise fibre + a straight branch + time */
export function kindle(g, where = 'hearth') {
  const s = g.state, f = s[where], C = FIRE[where]; if (s.over) return { ok: false, reason: R.over };
  if (!f || !C) return { ok: false, reason: R.nothingHere };
  if (isAway(g)) return { ok: false, reason: s.journey ? NET.onRoad : NET.hostFire };
  if (f.lit) return { ok: false, reason: R.alreadyLit };
  if (f.fuel <= 0.02 && !(s.inv.wood > 0)) return { ok: false, reason: R.needWoodToKindle };
  const other = s[where === 'hearth' ? 'home' : 'hearth'], easy = f.ember > 0 || other.lit || s.hand === 'torch';
  if (!easy && !(s.inv.fiber > 0 && s.inv.stick > 0)) return { ok: false, reason: R.needKindling };
  if (!easy && s.vitals.energy < 5) return { ok: false, reason: R.tooTired };
  if (f.fuel <= 0.02) { g.inv.remove('wood', 1); f.fuel = clamp(f.fuel + 1 / C.woods); }
  let hours = 0.05;
  if (!easy) { g.inv.remove('fiber', 1); g.inv.remove('stick', 1); addVital(g, 'energy', -4); hours = where === 'hearth' && s.weather.rain + s.weather.snowfall > 0.3 ? 0.6 : 0.35; }
  g.advance(hours, { moving: 'idle', working: true }, 'work');
  if (s.over) return { ok: false, reason: R.over };
  const already = f.lit; f.lit = true; f.ember = 1; s.stats.fires++;
  if (!already) g.toast(easy ? TOAST.kindled : TOAST.kindledHard, 'good');
  g.note('fire', where);
  return { ok: true, easy, hours };
}
