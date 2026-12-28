// The generations of the village: who grows old, who follows whom, and which place in the ring is free for the next stone. Pure data and rules, used by game, people, arch and ui.
// One generation is HEIR.years (8) winters. A grown villager is met young, greying and grey; an elder twice; then somebody younger takes over the work and the house.
/** [names in turn, how many generations one person stays, how far along the first one is]. The last vowel stays the same, so that Turkish case endings in the texts keep fitting */
export const FOLK = {
  v1: [['Aru', 'Naru', 'Ishu'], 3, 0], v2: [['Neshi', 'Keli', 'Tanni'], 3, 0], v3: [['Sela', 'Rena', 'Mila'], 3, 0], v4: [['Tamu', 'Hadu', 'Ensu'], 3, 1], v5: [['Teshu', 'Baru', 'Kerru'], 3, 0],
  v6: [['Daro', 'Ilko', 'Varro'], 2, 0], v7: [['Mirru', 'Sarnu', 'Kettu'], 3, 1], v8: [['Huna', 'Zeya', 'Runa'], 3, 0], v9: [['Oma', 'Enna', 'Nuna'], 2, 0], v10: [['Koru', 'Addu', 'Morru'], 2, 1],
};
/** the one who does this work in generation gen: turn = 0 for the first, 1 for their successor ...; age = how many generations they have been seen already */
export function kin(id, gen = 1) { const F = FOLK[id], n = Math.max(1, gen) - 1; if (!F) return { turn: 0, age: Math.min(2, n), name: null }; const k = n + F[2]; return { turn: Math.floor(k / F[1]), age: k % F[1], name: F[0][Math.floor(k / F[1]) % F[0].length] }; }
/** who has come and gone between two generations: [{id, from, to}] */
export const passed = (gen) => Object.keys(FOLK).filter((id) => kin(id, gen).turn > kin(id, gen - 1).turn).map((id) => ({ id, from: kin(id, gen - 1).name, to: kin(id, gen).name }));

/** the places in the ring in the order in which an old stone makes room; index 5 has been empty from the beginning */
export const SOCKETS = [5, 4, 6, 3, 7, 2, 8, 1, 9, 0, 10];
/** raised = [{socket, ...}] the stones of earlier generations -> the free place. When all are taken the oldest of them goes */
export function freeSocket(raised = []) { const used = new Set(raised.map((r) => r.socket)); return SOCKETS.find((i) => !used.has(i)) ?? raised[0].socket; }
/** a raised stone joins the others; one place always stays free */
export function withStone(raised, stone) { const L = [...raised, stone]; while (L.length >= SOCKETS.length) L.shift(); return L; }
