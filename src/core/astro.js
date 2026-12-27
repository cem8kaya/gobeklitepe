// Sun / moon directions for latitude 37.2 N (Sanliurfa). Pure math, no three.js.
import { SEASONS } from '../data/seasons.js';
const LAT = 37.22 * Math.PI / 180;
function dir(ha, decl) { // hour angle, declination -> unit vector (+X east, +Y up, +Z south)
  const y = Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(ha);
  const x = -Math.cos(decl) * Math.sin(ha);
  const z = -(Math.sin(decl) * Math.cos(LAT) - Math.cos(decl) * Math.sin(LAT) * Math.cos(ha));
  return [x, y, z];
}
export function sunDirection(hour, season) { return dir((hour - 12) / 24 * Math.PI * 2, SEASONS[season].decl * Math.PI / 180); }
/** moon: near-full, rises around dusk; day shifts it a little */
export function moonDirection(hour, day, season) { return dir((hour - 0.4 - (day % 6) * 0.55) / 24 * Math.PI * 2, -SEASONS[season].decl * 0.8 * Math.PI / 180); }
/** sunrise / sunset hours */
export function sunTimes(season) { const d = SEASONS[season].decl * Math.PI / 180, h = Math.acos(Math.max(-1, Math.min(1, -Math.tan(LAT) * Math.tan(d)))) / Math.PI * 12; return { rise: 12 - h, set: 12 + h }; }
