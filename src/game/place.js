// v0.4: where the player is, and what that place offers. Home keeps its own hearth, trough and store; at a site the hosts look after theirs.
import { NET } from './text.js';

export const onRoad = (g) => !!g.state.journey;
/** at another settlement or on the way: nothing of home is within reach */
export const isAway = (g) => g.state.site.id !== 'home' || !!g.state.journey;
/** the settlement the player is a guest of, or null */
export const siteOf = (g) => (g.state.journey || g.state.site.id === 'home' ? null : g.state.site.id);
export const awayReason = (g) => (g.state.journey ? NET.onRoad : NET.onlyHome);
/** the fire of the place the player is at. 'home' = own house, at a site the guest house */
export function fireState(g, where = 'hearth') {
  const s = g.state, id = where === 'hearth' ? 'hearth' : 'home', f = s[id]; if (s.journey) return { lit: false, fuel: 0, ember: 0 };
  if (s.site.id === 'home') return { lit: f.lit, fuel: f.fuel, ember: f.ember };
  const night = s.hour >= 22 || s.hour < 5, dusk = s.hour >= 18 || s.hour < 8, t = s.weather.temp;
  if (id === 'hearth') return { lit: true, fuel: night ? 0.35 : 0.8, ember: 1 };
  return { lit: t < 12 || (dusk && t < 19), fuel: 0.7, ember: 1 };
}
export const anyFire = (g) => fireState(g, 'hearth').lit || fireState(g, 'home').lit;
/** sips of water in the common trough here; a guest never empties the hosts' */
const HOST_TROUGH = 12;
export const troughOf = (g) => (g.state.journey ? 0 : g.state.site.id === 'home' ? g.state.trough : HOST_TROUGH);
export const useTrough = (g, n) => { if (!isAway(g)) g.state.trough -= n; };
