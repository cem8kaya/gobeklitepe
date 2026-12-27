// Picking seed: which ears lie on the hide. Pure logic, host-testable.
export const EAR_KINDS = ['full', 'thin', 'broken', 'moth'], EARS = 10;
/** ten ears, four to six of them good, never the same kind three times in a row */
export function sortRounds(rnd = Math.random) {
  const good = 4 + Math.floor(rnd() * 3), bad = EAR_KINDS.slice(1), a = Array.from({ length: EARS }, (_, i) => (i < good ? 'full' : bad[i % bad.length]));
  for (let n = 0; n < 60; n++) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (!a.some((k, i) => i > 1 && k === a[i - 1] && k === a[i - 2])) break; }
  return a.map((kind, i) => ({ kind, seed: Math.floor(rnd() * 1e6) + i, n: 9 + Math.floor(rnd() * 3), lean: (rnd() - 0.5) * 0.24 }));
}
/** wrong seed in the bag costs more than a good ear left behind */
export const sortScore = (ears, kept) => { let s = 0; ears.forEach((e, i) => { const ok = e.kind === 'full'; s += kept[i] === ok ? 1 : kept[i] ? -0.35 : 0.15; }); return Math.max(0, Math.min(1, s / ears.length)); };
