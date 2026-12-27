// Finding the way by the land: rounds for the 'bearing' game. Pure, no DOM. Angles in degrees, clockwise, seen from the walker.
export const SHAPES = ['ridge', 'twin', 'flat', 'notch', 'lonetree'], SIDES = ['left', 'right', 'back'];
export const norm = (a) => ((a % 360) + 540) % 360 - 180;
/** on which side the sun stands when you face `a` */
export function sunSide(sun, a) { const r = norm(sun - a); return Math.abs(r) > 135 ? 'back' : Math.abs(r) < 45 ? 'front' : r > 0 ? 'right' : 'left'; }
const SAFE = 18; // no landmark of the asked shape may stand near the border between two sides
const clear = (sun, a) => { const r = Math.abs(norm(sun - a)); return Math.abs(r - 135) > SAFE && Math.abs(r - 45) > SAFE; };
/** three rounds: seven landmarks around you, the asked shape stands there twice, only one of them on the right side of the sun */
export function bearingRounds(rnd = Math.random, n = 3) {
  const out = [], used = []; let side = ''; for (let i = 0; i < n; i++) {
    const free = SHAPES.filter((s) => !used.includes(s)), shape = free[Math.floor(rnd() * free.length)]; used.push(shape); const sides = SIDES.filter((s) => s !== side); side = sides[Math.floor(rnd() * sides.length)]; let R = null;
    for (let tries = 0; tries < 200 && !R; tries++) {
      const off = rnd() * 360, A = Array.from({ length: 7 }, (_, k) => norm(off + k * 360 / 7 + (rnd() - .5) * 12)), T = Math.floor(rnd() * 7), sun = norm(A[T] + { left: -90, right: 90, back: 180 }[side] + (rnd() - .5) * 40); if (sunSide(sun, A[T]) !== side || !clear(sun, A[T])) continue;
      const twins = A.map((_, k) => k).filter((k) => k !== T && sunSide(sun, A[k]) !== side && clear(sun, A[k])); if (!twins.length) continue; const D = twins[Math.floor(rnd() * twins.length)], rest = SHAPES.filter((s) => s !== shape), start = Math.floor(rnd() * rest.length); let q = 0; const marks = A.map((a, k) => ({ a, id: k === T || k === D ? shape : rest[(start + q++) % rest.length] })), from = norm(A[T] + (rnd() < .5 ? -1 : 1) * (75 + rnd() * 80)); R = { shape, side, sun, marks, target: T, from };
    } out.push(R || { shape, side: 'left', sun: -90, marks: [{ a: 0, id: shape }, { a: 180, id: shape }], target: 0, from: 90 });
  } return out;
}
export const REACH = 15; // how far beside a landmark still means it
/** landmark meant by looking (or pointing) at angle a, or -1 */
export function markAt(R, a) { let b = -1, d = REACH; R.marks.forEach((m, i) => { const e = Math.abs(norm(m.a - a)); if (e < d) { d = e; b = i; } }); return b; }
/** 'yes' | 'shape' | 'sun' | 'none' */
export function judge(R, i) { return i < 0 ? 'none' : i === R.target ? 'yes' : R.marks[i].id === R.shape ? 'sun' : 'shape'; }
export const WORTH = [1, .55, .2, 0]; // by the number of wrong picks before the right one
export const bearingScore = (misses) => misses.reduce((a, m) => a + WORTH[Math.min(3, m)], 0) / (misses.length || 1);
