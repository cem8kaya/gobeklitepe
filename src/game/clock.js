// Game clock: 1 game hour = HOUR_SECONDS real seconds, day phases after the article's day.
export const HOUR_SECONDS = 45;
export const START_HOUR = 5.5;
/** the day as lived: it begins at dawn and ends with the night */
export const PHASES = [
  { id: 'dawn', from: 5, to: 7 },
  { id: 'morning', from: 7, to: 11 },
  { id: 'noon', from: 11, to: 15 },
  { id: 'afternoon', from: 15, to: 18 },
  { id: 'evening', from: 18, to: 22 },
  { id: 'night', from: 22, to: 29 },
];
export const phaseIndex = (id) => PHASES.findIndex((p) => p.id === id);
export function phaseAt(hour) {
  if (hour < 5 || hour >= 22) return 'night';
  if (hour < 7) return 'dawn';
  if (hour < 11) return 'morning';
  if (hour < 15) return 'noon';
  if (hour < 18) return 'afternoon';
  return 'evening';
}
/** [start, end] of a phase in hours since 05:00 */
export function phaseWindow(id) { const p = PHASES[phaseIndex(id)]; return [p.from - 5, p.to - 5]; }
/** absolute game hours since day 1, 00:00 */
export const absHour = (state) => (state.day - 1) * 24 + state.hour;
/** is `hour` inside [a, b], with optional slack on the end */
export const within = (hour, a, b, slack = 0) => hour >= a && hour <= b + slack;
/** advance the clock; returns true when midnight passed */
export function stepClock(state, h) {
  state.hour += h;
  let turned = false;
  while (state.hour >= 24) { state.hour -= 24; state.day++; turned = true; }
  return turned;
}
