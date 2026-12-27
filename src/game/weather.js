// Weather: a state machine of 3-6 hour spells, cross-faded. Deterministic for (season, seed): spells are drawn from their own
// random stream at absolute game hours, so neither the player's actions nor the frame rate change the forecast.
import { SEASONS } from '../data/seasons.js';
import { clamp, lerp, smoothstep, noise2, hash2 } from '../core/rng.js';
import { sunDirection } from '../core/astro.js';
import { rngNext } from './rng.js';
import { absHour } from './clock.js';

const FADE = 0.8; // hours of cross-fade between two spells
//            cloud rain  snow  mist  storm wind(m/s) dT day / night (C)
const KIND = {
  clear:  { cloud: 0.12, rain: 0,    snow: 0,   mist: 0,    storm: 0, wind: 2.2, dDay: 0,    dNight: 0 },
  cloudy: { cloud: 0.7,  rain: 0,    snow: 0,   mist: 0.04, storm: 0, wind: 3.4, dDay: -2.5, dNight: 2 },
  rain:   { cloud: 0.92, rain: 0.62, snow: 0,   mist: 0.12, storm: 0, wind: 4.6, dDay: -4,   dNight: 1 },
  mist:   { cloud: 0.45, rain: 0,    snow: 0,   mist: 0.85, storm: 0, wind: 0.9, dDay: -2,   dNight: 0.5 },
  snow:   { cloud: 0.92, rain: 0,    snow: 0.6, mist: 0.18, storm: 0, wind: 3.0, dDay: -2,   dNight: 1.5 },
  storm:  { cloud: 0.98, rain: 0.9,  snow: 0,   mist: 0.06, storm: 1, wind: 10.5, dDay: -4,  dNight: -0.5 },
};
export const WEATHER_KINDS = Object.keys(KIND);
const DAWN_MIST = { spring: 0.32, autumn: 0.3, summer: 0, winter: 0.2 };
/** fair first hours so the first day never starts in a blizzard */
const OPENING = {
  spring: { kind: 'clear', until: 12.5 }, autumn: { kind: 'clear', until: 11.5 }, summer: { kind: 'clear', until: 14 }, winter: { kind: 'cloudy', until: 11 },
};

/** base = hours at 00:00 of the day a season begins */
export function initWeather(g, base = 0) {
  const { season } = g.state, S = SEASONS[season], o = OPENING[season];
  g.priv.weather = { prev: { kind: o.kind, k: 0.8 }, cur: { kind: o.kind, k: 0.8 }, from: base - 9, until: base + o.until, snow: S.snow, wet: season === 'winter' ? 0.15 : 0, storms: 0 };
  g.state.weather = { kind: o.kind, cloud: 0, rain: 0, snowfall: 0, mist: 0, storm: 0, snow: S.snow, wet: 0, dry: S.dry, temp: S.dayTemp, windX: 0, windZ: 0, windSpeed: 0, windDir: 0 };
  computeWeather(g);
}

function drawSpell(g, now) {
  const w = g.priv.weather, { season } = g.state, probs = SEASONS[season].weather;
  let r = rngNext(g.priv.rng, 'weather'), kind = 'clear';
  for (const k of WEATHER_KINDS) { const p = probs[k] || 0; if (r < p) { kind = k; break; } r -= p; }
  const span = rngNext(g.priv.rng, 'weather'), k = 0.6 + 0.4 * rngNext(g.priv.rng, 'weather');
  // no storm on the first day, and never two in a row
  if (kind === 'storm' && (now < 24 || w.cur.kind === 'storm')) kind = season === 'winter' ? 'snow' : 'cloudy';
  w.prev = w.cur; w.cur = { kind, k }; w.from = now; w.until = now + (kind === 'storm' ? 3 + span * 1.5 : 3 + span * 3);
}

/** 1 around dawn, a trace the rest of the day */
const dawnShape = (hour) => Math.max(smoothstep(2.5, 5, hour) * (1 - smoothstep(7, 10, hour)), 0.14, 0.4 * smoothstep(21, 24, hour), hour < 5 ? 0.4 * (1 - smoothstep(2.5, 5, hour)) : 0);

/** daily curve: coldest at 05:00, warmest at 14:30; 0..1 */
export function dayCurve(hour) {
  if (hour >= 5 && hour <= 14.5) return 0.5 - 0.5 * Math.cos(((hour - 5) / 9.5) * Math.PI);
  const h = hour < 5 ? hour + 24 : hour;
  const t = (h - 14.5) / 14.5;                     // evening falls quicker than the late night
  return 0.5 + 0.5 * Math.cos(Math.pow(t, 0.82) * Math.PI);
}

const mix = (a, b, key, t) => lerp(KIND[a.kind][key] * (key === 'wind' ? 0.7 + 0.3 * a.k : a.k), KIND[b.kind][key] * (key === 'wind' ? 0.7 + 0.3 * b.k : b.k), t);

/** instantaneous values from the current spells; everything here is a pure function of absolute time + spells */
export function computeWeather(g) {
  const { season, hour } = g.state, S = SEASONS[season], w = g.priv.weather, out = g.state.weather, seed = g.priv.seed & 0xffff, now = absHour(g.state);
  const t = smoothstep(0, FADE, now - w.from), A = w.prev, B = w.cur;
  const curve = dayCurve(hour);
  const cloud = clamp(mix(A, B, 'cloud', t) + 0.07 * noise2(now * 0.5, 3.1, seed));
  const storm = clamp(mix(A, B, 'storm', t) * 1.15);
  let rain = mix(A, B, 'rain', t), snow = mix(A, B, 'snow', t);
  if (season === 'summer') rain *= 0.25;            // dry thunderstorms: dust, wind, a few drops
  let temp = lerp(S.nightTemp, S.dayTemp, curve) + lerp(mix(A, B, 'dNight', t), mix(A, B, 'dDay', t), curve) + 1.4 * noise2(now * 0.045, 8.7, seed);
  temp = clamp(temp, S.nightTemp - 5, S.dayTemp + 3);
  // cold air turns rain into snow, mild air turns snow into sleet
  const frozen = season === 'winter' ? 1 - 0.35 * smoothstep(1.5, 4, temp) : 1 - smoothstep(0, 2, temp);
  const fall = rain + snow;
  rain = season === 'winter' ? fall * (1 - frozen) : rain * (1 - frozen) + snow * (1 - frozen); snow = fall * frozen * (season === 'summer' ? 0 : 1);
  const wind = Math.max(0.2, mix(A, B, 'wind', t) * (1 + 0.28 * noise2(now * 1.1, 1.7, seed)));
  const gust = wind * 0.38 * Math.max(0, noise2(now * 7.3, 5.9, seed)) * (1 + storm * 0.5);
  const speed = wind + gust;
  const dir = 0.55 + 1.5 * noise2(now * 0.06, 2.3, seed) + 0.25 * noise2(now * 0.9, 4.4, seed); // turns slowly around a west wind
  const calm = 1 - smoothstep(3, 6.5, wind);
  const night = Math.floor((now + 12) / 24);         // which dawn this belongs to (switches at noon, unseen)
  const daily = night === 0 ? 1 : 0.35 + 0.65 * hash2(night, 17, seed);
  const floor = DAWN_MIST[season] * daily * calm;
  const mist = clamp(Math.max(mix(A, B, 'mist', t) * (rain + snow > 0.2 ? 1 : dawnShape(hour) + 0.08), floor * dawnShape(hour) * 0.97) * (1 - 0.8 * storm));
  out.kind = t > 0.5 ? B.kind : A.kind;
  out.cloud = cloud; out.rain = clamp(rain); out.snowfall = clamp(snow); out.mist = mist; out.storm = storm;
  out.temp = temp; out.windSpeed = speed; out.windDir = dir; out.windX = Math.cos(dir) * speed; out.windZ = Math.sin(dir) * speed;
  out.snow = clamp(w.snow); out.wet = clamp(w.wet); out.dry = clamp(S.dry * (1 - 0.45 * w.wet));
  return out;
}

/** move the spells on and let snow and water gather or go, over h hours ending now */
export function stepWeather(g, h) {
  const w = g.priv.weather, now = absHour(g.state); let guard = 0;
  while (now >= w.until && guard++ < 50) drawSpell(g, w.until);
  const o = computeWeather(g), sun = Math.max(0, sunDirection(g.state.hour, g.state.season)[1]) * (1 - o.cloud * 0.8);
  // ground snow
  const melt = Math.max(0, o.temp - 1) * 0.006 + sun * 0.018 + o.rain * 0.05;
  w.snow = clamp(w.snow + (o.snowfall * 0.09 - (w.snow > 0 ? melt : 0) - 0.05 * Math.max(0, w.snow - 0.55)) * h); // fresh snow settles and drifts
  if (g.state.season === 'winter') w.snow = Math.max(w.snow, 0.35); // the plateau stays white in patches
  // wet ground
  const dry = 0.05 + 0.006 * Math.max(0, o.temp) + 0.22 * sun + 0.012 * o.windSpeed;
  w.wet = clamp(w.wet + (o.rain * 0.75 + o.snowfall * 0.04 + (w.snow > 0.05 ? melt * 0.8 : 0) - dry * w.wet * 1.2 - 0.01) * h);
  o.snow = w.snow; o.wet = w.wet; o.dry = clamp(SEASONS[g.state.season].dry * (1 - 0.45 * w.wet));
}
