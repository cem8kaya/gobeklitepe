// What each season does to the plants. Linear albedo tints; grey atlas texels are multiplied by them.
// leaf cell: [shown cell, second cell, share of the second, share of cards kept, tint, second tint, share of second tint, transmission]
const C = {
  spring: {
    almond: ['almond', 'blossom', 0.76, 0.92, [0.17, 0.24, 0.06], [0.22, 0.27, 0.08], 0.4, 0.9], pistachio: ['pistachio', 'pistachio', 0, 1, [0.13, 0.20, 0.048], [0.20, 0.17, 0.06], 0.25, 0.8],
    oak: ['oak', 'oak', 0, 1, [0.135, 0.20, 0.042], [0.19, 0.24, 0.055], 0.35, 0.8], hawthorn: ['hawthorn', 'blossom', 0.14, 1, [0.12, 0.19, 0.04], [0.16, 0.22, 0.05], 0.4, 0.8],
    thorn: ['thorn', 'thorn', 0, 1, [0.17, 0.21, 0.10], [0.21, 0.23, 0.12], 0.4, 0.4], ears: [0.40, 0.40, 0.13], straw: [0.24, 0.28, 0.075], lentil: [0.17, 0.26, 0.07], herb: [0.135, 0.225, 0.05], nettle: [0.13, 0.21, 0.05], reed: [0.17, 0.25, 0.065], almFruit: [0.46, 0.60, 0.20], ripe: [0.72, 0.50, 0.125], ripeStraw: [0.46, 0.40, 0.115], mat: [0.56, 0.47, 0.23], umbel: [0.135, 0.225, 0.05],
    grass: [1, 1.05, 0.26, 1], head: [0.28, 0.25, 0.12], cereal: [0.92, 0.84, 0.85, 0], cerCol: [[0.24, 0.29, 0.085], [0.27, 0.31, 0.11]],
  },
  summer: {
    almond: ['almond', 'twigs', 0.08, 0.95, [0.20, 0.215, 0.105], [0.25, 0.235, 0.115], 0.4, 0.6], pistachio: ['pistachio', 'pistachio', 0, 1, [0.135, 0.165, 0.062], [0.18, 0.185, 0.08], 0.35, 0.55],
    oak: ['oak', 'oak', 0, 1, [0.14, 0.16, 0.062], [0.19, 0.185, 0.08], 0.4, 0.5], hawthorn: ['hawthorn', 'hawthorn', 0, 0.95, [0.14, 0.165, 0.06], [0.20, 0.19, 0.08], 0.3, 0.55],
    thorn: ['thorn', 'thorn', 0, 0.95, [0.27, 0.235, 0.14], [0.32, 0.27, 0.16], 0.5, 0.3], ears: [0.74, 0.47, 0.13], straw: [0.55, 0.37, 0.125], lentil: [0.42, 0.35, 0.14], herb: [0.20, 0.27, 0.07], nettle: [0.38, 0.32, 0.15], reed: [0.22, 0.25, 0.09], almFruit: [0.66, 0.58, 0.34], ripe: [0.80, 0.40, 0.075], ripeStraw: [0.56, 0.33, 0.085], mat: [0.76, 0.58, 0.31], umbel: [0.20, 0.27, 0.07],
    grass: [0.86, 1.12, 0.62, 0], head: [0.52, 0.40, 0.205], cereal: [1, 0.94, 0.55, 1], cerCol: [[0.50, 0.375, 0.17], [0.52, 0.41, 0.21]],
  },
  autumn: {
    almond: ['almond', 'twigs', 0.25, 0.72, [0.36, 0.27, 0.075], [0.42, 0.24, 0.06], 0.4, 0.8], pistachio: ['pistachio', 'pistachio', 0, 0.95, [0.21, 0.18, 0.055], [0.46, 0.13, 0.04], 0.5, 0.8],
    oak: ['oak', 'oak', 0, 0.97, [0.25, 0.20, 0.07], [0.36, 0.20, 0.065], 0.5, 0.7], hawthorn: ['hawthorn', 'twigs', 0.22, 0.8, [0.27, 0.245, 0.065], [0.42, 0.30, 0.065], 0.45, 0.7],
    thorn: ['thorn', 'thorn', 0, 0.9, [0.29, 0.24, 0.14], [0.33, 0.27, 0.16], 0.5, 0.3], ears: [0.58, 0.40, 0.16], straw: [0.46, 0.33, 0.14], lentil: [0.40, 0.31, 0.14], herb: [0.17, 0.25, 0.06], nettle: [0.38, 0.27, 0.13], reed: [0.44, 0.34, 0.15], almFruit: [0.70, 0.55, 0.34], ripe: [0.80, 0.47, 0.115], ripeStraw: [0.58, 0.39, 0.13], mat: [0.68, 0.51, 0.27], umbel: [0.17, 0.25, 0.06],
    grass: [0.8, 0.96, 0.42, 0], head: [0.45, 0.34, 0.18], cereal: [0.6, 0.86, 0.35, 1], cerCol: [[0.37, 0.265, 0.12], [0.38, 0.285, 0.14]],
  },
  winter: {
    almond: ['twigs', 'twigs', 0, 0.8, [0.3, 0.2, 0.08], [0.3, 0.2, 0.08], 0, 0.2], pistachio: ['twigs', 'pistachio', 0.05, 0.85, [0.28, 0.13, 0.06], [0.25, 0.16, 0.07], 0.5, 0.4],
    oak: ['twigs', 'oak', 0.2, 0.9, [0.27, 0.165, 0.08], [0.22, 0.14, 0.07], 0.5, 0.45], hawthorn: ['twigs', 'twigs', 0, 0.85, [0.3, 0.2, 0.08], [0.3, 0.2, 0.08], 0, 0.2],
    thorn: ['thorn', 'thorn', 0, 0.7, [0.24, 0.20, 0.135], [0.27, 0.23, 0.15], 0.5, 0.2], ears: [0.5, 0.38, 0.2], straw: [0.42, 0.33, 0.18], lentil: [0.33, 0.25, 0.13], herb: [0.11, 0.21, 0.045], nettle: [0.33, 0.25, 0.14], reed: [0.45, 0.36, 0.19], almFruit: [0.30, 0.19, 0.11], ripe: [0.62, 0.42, 0.17], ripeStraw: [0.46, 0.34, 0.16], mat: [0.52, 0.41, 0.24], umbel: [0.36, 0.25, 0.12],
    grass: [0.42, 0.78, 0.32, 0], head: [0.42, 0.33, 0.19], cereal: [0.16, 0.6, 0.1, 1], cerCol: [[0.42, 0.33, 0.18], [0.42, 0.34, 0.2]],
  },
};
export function applySeason(F, season, CELL_ID) {
  const s = C[season] || C.spring, cell = F.uCell.value, t1 = F.uTint.value, t2 = F.uTint2.value;
  for (const k in CELL_ID) { const i = CELL_ID[k]; cell[i].set(i, i, 0, 9); t1[i].set(1, 1, 1, 0.3); t2[i].set(1, 1, 1, 0); }
  for (const k of ['almond', 'pistachio', 'oak', 'hawthorn', 'thorn']) { const [a, b, p, keep, u, v, sh, tr] = s[k], i = CELL_ID[k]; cell[i].set(CELL_ID[a], CELL_ID[b], p, keep); t1[i].set(...u, tr); t2[i].set(...v, sh); }
  const one = (k, c, tr) => { const i = CELL_ID[k]; t1[i].set(...c, tr); t2[i].set(c[0] * 1.15, c[1] * 1.08, c[2], 0.4); };
  t1[CELL_ID.blossom].set(0.97, 0.88, 0.89, 0.8); one('earE', s.ears, 0.7); one('earB', s.ears.map((v, i) => v * [1.02, 1.12, 1.35][i]), 0.7); one('einkorn', s.ears, 0.5); one('barley', s.ears.map((v, i) => v * [1.02, 1.12, 1.35][i]), 0.5); one('straw', s.straw, 0.45);
  one('lentil', s.lentil, 0.5); one('herbLeaf', s.herb, 0.6); one('umbel', s.umbel, 0.4); one('ripeEarE', s.ripe, 0.85); one('ripeEarB', s.ripe.map((v, i) => v * [1.02, 1.12, 1.35][i]), 0.85); one('ripeE', s.ripe, 0.6); one('ripeB', s.ripe.map((v, i) => v * [1.02, 1.12, 1.35][i]), 0.6); one('ripeStraw', s.ripeStraw, 0.5); one('mat', s.mat, 0.15); one('nettle', s.nettle, 0.6); one('reed', s.reed, 0.5); one('reedStem', s.reed, 0.5); one('almFruit', s.almFruit, 0.2); one('pistFruit', s.pistachio[4], 0.3); one('hawFruit', s.hawthorn[4], 0.4); one('plume', s.head, 0.8);
  F.uGrass.value.set(...s.grass); F.uCereal.value.set(...s.cereal); F.uHead.value.setRGB(...s.head); F.uCerCol.value.forEach((c, i) => c.setRGB(...s.cerCol[i]));
}
