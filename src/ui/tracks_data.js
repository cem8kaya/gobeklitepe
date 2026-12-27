// Footprints as shapes, in centimetres, toes towards -y. Pure data and logic, host-testable.
// Proportions follow common field-guide measurements of the living species (aurochs: large wild cattle).
const T = (tr, en) => ({ tr, en });
const mir = (p) => p.map(([x, y]) => [-x, y]).reverse(), both = (p) => [p, mir(p)];
const oval = (x, y, a, b, rot = 0, n = 12) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, c = Math.cos(t) * a, s = Math.sin(t) * b; return [x + c * Math.cos(rot) - s * Math.sin(rot), y + c * Math.sin(rot) + s * Math.cos(rot)]; });
const claw = (x, y, l, w, rot) => [[0, -l], [w, l * .3], [0, l * .6], [-w, l * .3]].map(([a, b]) => [x + a * Math.cos(rot) - b * Math.sin(rot), y + a * Math.sin(rot) + b * Math.cos(rot)]);
export const SPECIES = {
  gazelle: { fig: 'gazelleStand', len: 6, name: T('Ceylan', 'Gazelle'), fact: T('ince, sivri uçlu iki tırnak', 'two slim, pointed hooves'),
    p: both([[.2, 2.1], [.24, -.6], [.42, -3.1], [.86, -2.5], [1.56, -.5], [1.78, 1.2], [1.36, 2.7], [.66, 2.9]]) },
  boar: { fig: 'boar', len: 8, name: T('Yaban domuzu', 'Boar'), fact: T('geniş iki tırnak, arkasında iki yan tırnak', 'two broad hooves with two dewclaws behind'),
    p: [...both([[.22, 1], [.26, -1.2], [.5, -3], [1.2, -3.5], [2.1, -2.3], [2.5, -.4], [2.1, 1.3], [1, 1.8]]), ...both([[2.2, 2.6], [3, 2.3], [3.9, 3.2], [3.8, 4.2], [3.1, 3.5]])] },
  aurochs: { fig: 'aurochs', len: 13.6, name: T('Yaban öküzü', 'Aurochs'), fact: T('elden büyük, yuvarlak iki tırnak', 'two round hooves, bigger than a hand'),
    p: both([[.6, 4.8], [1.15, 1], [.7, -2.8], [.75, -6], [2, -6.9], [4.3, -5.4], [5.9, -2], [6.1, 2], [4.9, 5.6], [2.7, 6.7], [1.1, 6]]) },
  wolf: { fig: 'wolf', len: 11.4, name: T('Kurt', 'Wolf'), fact: T('dört parmak, önlerinde tırnak izi', 'four toes with claw marks in front'),
    p: [[[0, .5], [1.5, 1.3], [2.9, 3.2], [2.8, 4.7], [1.5, 4.8], [0, 4.1], [-1.5, 4.8], [-2.8, 4.7], [-2.9, 3.2], [-1.5, 1.3]], ...both(oval(1.5, -2.7, 1.15, 1.8, .08)), ...both(oval(3.35, .1, 1.05, 1.7, .26)), ...both(claw(1.6, -5.15, .8, .3, .1)), ...both(claw(4.05, -2.25, .75, .28, .35))] },
  fox: { fig: 'fox', len: 5.6, name: T('Tilki', 'Fox'), fact: T('kurdunkine benzer ama küçücük ve dar', 'like a wolf\'s, but tiny and narrow'),
    p: [[[0, .9], [.8, 1.2], [1.3, 2.1], [.9, 2.5], [0, 2], [-.9, 2.5], [-1.3, 2.1], [-.8, 1.2]], ...both(oval(.66, -1.5, .48, .84, .05)), ...both(oval(1.5, -.1, .45, .78, .2)), ...both(claw(.7, -2.95, .42, .13, .06)), ...both(claw(1.86, -1.45, .38, .12, .3))] },
  leopard: { fig: 'leopard', len: 9.4, name: T('Leopar', 'Leopard'), fact: T('yuvarlak dört parmak, tırnak izi yok', 'four round toes and no claw marks'),
    p: [[[0, .3], [1.3, .5], [2.5, 1.7], [3.4, 3.4], [2.9, 4.7], [1.7, 4.4], [.9, 4.9], [-.7, 5], [-1.6, 4.4], [-2.8, 4.7], [-3.3, 3.5], [-2.5, 1.8], [-1.3, .6]], oval(-3.7, -.1, 1.15, 1.45, -.4), oval(-1.75, -2.7, 1.2, 1.55, -.12), oval(1, -3.2, 1.2, 1.55, .08), oval(3.35, -1.2, 1.15, 1.45, .36)] },
  crane: { fig: 'crane', len: 11.5, name: T('Turna', 'Crane'), fact: T('açılmış üç uzun, ince parmak', 'three long, thin, spread toes'),
    s: [[[0, 3.4, .75], [.1, .6, .5], [0, -2, .66], [.1, -4.4, .44], [0, -6.2, .5], [0, -7.6, .14]], [[.2, 3.2, .7], [2.2, 1.3, .48], [3.7, -.2, .62], [5.2, -1.8, .42], [6.5, -3.3, .12]], [[-.2, 3.2, .7], [-2.2, 1.4, .48], [-3.8, 0, .62], [-5.4, -1.5, .42], [-6.7, -2.9, .12]], [[.5, 5.1, .34]]] },
};
export const IDS = Object.keys(SPECIES);
/** who is easily mistaken for whom, most similar first */
export const ALIKE = { gazelle: ['boar', 'aurochs'], boar: ['gazelle', 'aurochs'], aurochs: ['boar', 'gazelle'], wolf: ['fox', 'leopard'], fox: ['wolf', 'leopard'], leopard: ['wolf', 'fox'], crane: ['fox', 'gazelle'] };
const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** five print rounds: 3 choices, then 4; each round holds more look-alikes than the one before. Then the trail. */
export function trackRounds(rnd = Math.random) {
  const first = ['crane', ...mix(['gazelle', 'leopard', 'aurochs'], rnd)].slice(0, 2), later = mix(IDS.filter((i) => !first.includes(i)), rnd), order = [...mix(first, rnd), ...later].slice(0, 5);
  const rounds = order.map((id, i) => { const near = ALIKE[id], far = mix(IDS.filter((x) => x !== id && !near.includes(x)), rnd), take = [0, 1, 1, 2, 2][i], n = i < 2 ? 3 : 4; return { kind: 'print', id, options: mix([id, ...near.slice(0, take), ...far].slice(0, n), rnd) }; });
  const ways = 3, out = Math.floor(rnd() * ways); rounds.push({ kind: 'trail', id: mix(['gazelle', 'crane', 'wolf'], rnd)[0], ways, out }); return rounds;
}
