// Static small plants: harvest nodes (near and far version), their picked remains, reeds, fallen wood. All in the layout of geo.js.
import * as THREE from 'three';
import { mulberry32, lerp, smoothstep } from '../core/rng.js';
import { Geo } from './geo.js';
import { BARK } from './trees.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const up = () => V(0, 1, 0);

/** trampled plants pressed to the ground around a picked place */
const mat = (g, rng, n, r, cell = 'mat') => { for (let i = 0; i < n; i++) { const a = (i + rng() * 0.7) / n * TAU, l = r * (0.8 + rng() * 0.35), b = r * 0.12, k = 0.8 + rng() * 0.2; g.card(V(Math.cos(a) * b, 0.018 + i * 0.003, Math.sin(a) * b), V(Math.cos(a + 0.25), 0, Math.sin(a + 0.25)), { w: l * 1.05, l, side: V(-Math.sin(a + 0.25), 0, Math.cos(a + 0.25)), cell, rnd: 3 + rng() * 0.9, col: [k, k, k], flex: () => -1, ao: (p, t) => lerp(0.8, 1.1, t), normal: up }); } };
/** loose cut straws lying about */
const strewn = (g, rng, n, r, l0, l1, cell, w = 0.013) => { for (let i = 0; i < n; i++) { const a = rng() * TAU, q = r * Math.sqrt(rng()), b = rng() * TAU, l = lerp(l0, l1, rng()), k = 0.86 + rng() * 0.14, x = Math.cos(a) * q, z = Math.sin(a) * q, y = 0.03 + rng() * 0.035; g.ribbon([V(x - Math.cos(b) * l / 2, y, z - Math.sin(b) * l / 2), V(x + Math.cos(b) * l / 2, y + 0.012, z + Math.sin(b) * l / 2)], w, w * 0.7, { cell, yaw: b + Math.PI / 2, rnd: 3 + rng() * 0.9, flex: () => -1, col: [k, k, k * 0.96] }); } };
/** what stays of a gathered herb, pulse or fibre plant: short cut stems in a flattened patch */
function remains(seed, { cell, n, r, h, w, leaf = null }) {
  const rng = mulberry32(seed ^ 0x3a11), g = new Geo(), R = (a, b) => a + (b - a) * rng(); mat(g, rng, 7, r * 1.75);
  for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt((i + 0.4) / n) * 0.8, x = Math.cos(a) * q, z = Math.sin(a) * q, l = R(0.6, 1.1) * h; g.ribbon([V(x, 0, z), V(x + R(-0.02, 0.02), l, z + R(-0.02, 0.02))], w, w * 0.85, { cell, cross: true, yaw: rng() * 3, rnd: 3 + rng() * 0.9, ao: (p, t) => lerp(0.45, 1, t) }); }
  if (leaf) for (let i = 0; i < 6; i++) { const a = rng() * TAU, b = rng() * TAU, s = R(0.12, 0.2); g.card(V(Math.cos(a) * r * 0.9, 0.035 + i * 0.002, Math.sin(a) * r * 0.9), V(Math.cos(b), 0, Math.sin(b)), { w: s, l: s, side: V(-Math.sin(b), 0, Math.cos(b)), cell: leaf, rnd: 3 + rng() * 0.9, flex: () => -1, normal: up, col: [0.85, 0.8, 0.6] }); }
  strewn(g, rng, 8, r * 1.4, 0.12, 0.3, cell, w); return g;
}
/** a ripe stand worth cutting: a tight tuft that opens into a dense crown of heavy ears above the wild carpet. einkorn erect, barley nodding */
function cereal(barley, seed) {
  const rng = mulberry32(seed), R = (a, b) => a + (b - a) * rng(), near = new Geo(), stub = new Geo(), far = new Geo(), H = barley ? 1.12 : 1.16, N = 58;
  const nrm = (p, n) => V(n.x * 0.35 + p.x * 0.3, 1, n.z * 0.35 + p.z * 0.3).normalize();
  for (let i = 0; i < N; i++) {
    const a = i * 2.4 + R(-0.4, 0.4), r = 0.5 * Math.sqrt((i + 0.5) / N), bx = Math.cos(a) * r, bz = Math.sin(a) * r, h = H * R(0.74, 1.05) * (1 - 0.45 * r * r), ln = r * 0.5 + R(0, 0.12), dx = Math.cos(a + R(-0.6, 0.6)), dz = Math.sin(a + R(-0.6, 0.6)), id = rng(), shade = R(0.8, 1), col = [shade, shade, shade];
    const P = []; for (let k = 0; k <= 3; k++) { const t = k / 3, nod = barley ? Math.pow(t, 5) * 0.2 : Math.pow(t, 5) * 0.05; P.push(V(bx + dx * (ln * t * t + nod), h * t - nod * 0.55, bz + dz * (ln * t * t + nod))); }
    const fx = (p) => 0.14 * Math.pow(Math.max(0, p.y), 1.6), ao = (p) => lerp(0.3, 1, smoothstep(0, 0.7, p.y));
    near.ribbon(P, 0.013, 0.008, { cell: 'ripeStraw', yaw: rng() * Math.PI, rnd: id, flex: fx, ao, col });
    const L = barley ? R(0.31, 0.38) : R(0.28, 0.34), T = V().subVectors(P[3], P[2]).normalize(); if (barley) { T.y -= 0.6; T.normalize(); } const s0 = V(-T.z, 0, T.x); if (s0.lengthSq() < 0.05) s0.set(1, 0, 0); s0.normalize().applyAxisAngle(T, rng() * Math.PI);
    for (const y of [0, Math.PI / 2]) near.card(V(P[3].x, P[3].y - 0.01, P[3].z), T, { w: L * 0.5, l: L, side: s0.clone().applyAxisAngle(T, y), cell: barley ? 'ripeEarB' : 'ripeEarE', rnd: id, flex: (p, t) => fx(p) + 0.03 * t, col, normal: nrm });
    if (i % 5 < 3) { const b = a + R(-1, 1), y0 = h * R(0.02, 0.45), l = R(0.3, 0.48); near.ribbon([V(bx, y0, bz), V(bx + Math.cos(b) * l * 0.5, y0 + l * 0.45, bz + Math.sin(b) * l * 0.5), V(bx + Math.cos(b) * l, y0 + l * 0.18, bz + Math.sin(b) * l)], 0.02, 0.004, { cell: 'ripeStraw', yaw: b + 1.57, rnd: id, flex: fx, ao: (p) => lerp(0.42, 0.95, smoothstep(0, 0.6, p.y)), col }); }
    if (i < 50) { const sh = R(0.13, 0.25), k = R(0.88, 1); stub.ribbon([V(bx, 0, bz), V(bx + dx * 0.03, sh, bz + dz * 0.03)], 0.016, 0.015, { cell: 'ripeStraw', cross: true, yaw: rng() * 3, rnd: 3 + id * 0.9, col: [k, k, k], ao: (p, t) => lerp(0.4, 1.15, t) }); }
  }
  mat(stub, rng, 11, 1.1); strewn(stub, rng, 34, 1.0, 0.25, 0.6, 'ripeStraw');
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI + 0.3; far.card(V(Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08), up(), { w: 1.6, l: H * 1.3, side: V(Math.cos(a), 0, Math.sin(a)), cell: barley ? 'ripeB' : 'ripeE', rnd: rng(), flex: (p, t) => 0.14 * t, ao: (p, t) => lerp(0.42, 1.12, t), normal: nrm }); }
  return { near, far, stub };
}
function lentil(seed) {
  const rng = mulberry32(seed), R = (a, b) => a + (b - a) * rng(), near = new Geo(), far = new Geo();
  const make = (g, n, k) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + R(-0.3, 0.3), r = 0.4 * Math.sqrt((i + 0.3) / n), e = R(0.85, 1.4) - r * 0.9, d = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), s = R(0.36, 0.5) * k, q = R(0.82, 1); g.card(V(Math.cos(a) * r, -0.02, Math.sin(a) * r), d, { w: s * 1.1, l: s, side: V(-Math.sin(a), 0, Math.cos(a)).applyAxisAngle(d, R(-0.9, 0.9)), cell: 'lentil', rnd: rng(), fold: 0.25, col: [q, q, q], flex: (p, t) => 0.05 * t, ao: (p, t) => lerp(0.38, 1.08, t), normal: (p) => V(p.x * 0.8, 0.8, p.z * 0.8).normalize() }); } };
  make(near, 30, 1); make(far, 9, 1.7); return { near, far, stub: remains(seed, { cell: 'mat', n: 12, r: 0.4, h: 0.09, w: 0.012, leaf: 'lentil' }) };
}
/** broad-leaved rosette with pale umbels (mallow, wild carrot kin): the "edible herbs" look */
function herbs(seed) {
  const rng = mulberry32(seed), R = (a, b) => a + (b - a) * rng(), near = new Geo(), far = new Geo();
  const leafs = (g, n, k) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + R(-0.2, 0.2), q = i / n, e = lerp(1.05, 0.3, q) + R(-0.12, 0.12), d = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), s = lerp(0.25, 0.42, q) * k; g.card(V(Math.cos(a) * 0.05, 0.0, Math.sin(a) * 0.05), d, { w: s * 0.95, l: s * 1.15, side: V(-Math.sin(a), 0, Math.cos(a)), cell: 'herbLeaf', rnd: rng(), fold: 0.22, droop: 0.12, col: [R(0.8, 1.15), R(0.9, 1.1), R(0.8, 1)], flex: (p, t) => 0.04 * t, ao: (p, t) => lerp(0.4, 1.05, t), normal: (p) => V(p.x, 0.9, p.z).normalize() }); } };
  const heads = (g, n, k) => { for (let i = 0; i < n; i++) { const a = rng() * TAU, r = R(0.02, 0.2), h = R(0.4, 0.74), l = V(Math.cos(a) * 0.25, 1, Math.sin(a) * 0.25).normalize(), b = V(Math.cos(a) * r, 0, Math.sin(a) * r), y = rng() * 3; for (const q of [0, Math.PI / 2]) g.card(b, l, { w: h * 0.31 * k, l: h, side: V(Math.cos(y + q), 0, Math.sin(y + q)), cell: 'umbel', uv: [0.08, 0, 0.92, 0.95], rnd: rng(), flex: (p, t) => 0.12 * t, ao: (p, t) => lerp(0.5, 1.1, t), normal: () => up() }); } };
  leafs(near, 24, 1); heads(near, 9, 0.95); leafs(far, 7, 1.7); heads(far, 4, 1.4); return { near, far, stub: remains(seed, { cell: 'reedStem', n: 11, r: 0.26, h: 0.12, w: 0.016, leaf: 'herbLeaf' }) };
}
/** tall fibrous plants (nettle, wild flax kin): upright paired leaves, fading straw tops */
function fiber(seed) {
  const rng = mulberry32(seed), R = (a, b) => a + (b - a) * rng(), near = new Geo(), far = new Geo();
  const make = (g, n, k, cross) => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.3 * Math.sqrt((i + 0.4) / n), h = R(0.7, 1.35), l = V(Math.cos(a) * r * 1.1 + R(-0.12, 0.12), 1, Math.sin(a) * r * 1.1 + R(-0.12, 0.12)).normalize(), y = rng() * 3, sh = R(0.8, 1.12); for (const q of cross ? [0, Math.PI / 2] : [0]) g.card(V(Math.cos(a) * r, -0.02, Math.sin(a) * r), l, { w: h * 0.4 * k, l: h, side: V(Math.cos(y + q), 0, Math.sin(y + q)), cell: 'nettle', rnd: rng(), col: [sh, sh, sh], flex: (p, t) => 0.2 * t * t, ao: (p, t) => lerp(0.4, 1.08, t), normal: (p, n) => V(n.x * 0.4 + p.x, 0.9, n.z * 0.4 + p.z).normalize() }); } };
  make(near, 17, 1, true); make(far, 9, 1.25, false); return { near, far, stub: remains(seed, { cell: 'mat', n: 18, r: 0.34, h: 0.2, w: 0.02 }) };
}
/** fallen branches; tubes for the bark batch */
function branchPile(seed) {
  const rng = mulberry32(seed), R = (a, b) => a + (b - a) * rng(), near = new Geo(), far = new Geo(), bank = [];
  for (let i = 0; i < 7; i++) { const a = (i % 2 ? 0.35 : -0.3) + R(-0.5, 0.5) + (i > 4 ? 1.3 : 0), l = R(0.8, 1.5), r = R(0.024, 0.055), y = 0.04 + i * 0.03, cx = R(-0.18, 0.18), cz = R(-0.22, 0.22), P = []; for (let k = 0; k <= 4; k++) { const t = k / 4 - 0.5; P.push(V(cx + Math.cos(a) * l * t + R(-0.03, 0.03), y + R(-0.012, 0.02) + (i > 4 ? t * 0.2 : 0), cz + Math.sin(a) * l * t + R(-0.03, 0.03))); } bank.push([P, r, rng(), a]); }
  for (const [P, r, id, a] of bank) { const col = [R(0.9, 1.25), R(0.9, 1.15), R(0.9, 1.1)], o = { type: BARK.dead, rnd: id, col, caps: [0, 1], capCol: [1.0, 0.92, 0.78] }; near.tube(P, P.map((_, i) => r * lerp(1, 0.55, i / 4)), 6, o); far.tube([P[0], P[4]], [r, r * 0.6], 3, { type: BARK.dead, rnd: id, col });
    for (let k = 1; k < 4; k++) if (rng() < 0.6) { const b = a + (rng() < 0.5 ? 1 : -1) * R(0.5, 1.0), l = R(0.18, 0.42), q = P[k]; near.tube([q, V(q.x + Math.cos(b) * l * 0.6, q.y + R(0.02, 0.12), q.z + Math.sin(b) * l * 0.6), V(q.x + Math.cos(b + 0.25) * l, q.y + R(0.03, 0.2), q.z + Math.sin(b + 0.25) * l)], [r * 0.4, r * 0.3, r * 0.15], 3, { type: BARK.dead, rnd: id, col }); } }
  return { near, far };
}
/** long straight shoots, pale where they broke; some lie propped on the others and catch the light */
function sticks(seed) {
  const rng = mulberry32(seed), R = (a, b) => a + (b - a) * rng(), near = new Geo(), far = new Geo();
  for (let i = 0; i < 8; i++) { const prop = i > 5, a = R(-0.2, 0.2) + (i === 4 ? 0.75 : i === 5 ? -0.6 : 0), l = R(1.5, 2.05), r = R(0.019, 0.028), z = ((i % 4) - 1.5) * 0.1, y = 0.04 + (i > 3 ? 0.05 : 0) + R(0, 0.02), rise = prop ? R(0.28, 0.42) : 0.08, P = []; for (let k = 0; k <= 3; k++) { const t = k / 3 - 0.5; P.push(V(Math.cos(a) * l * t, y + (t + 0.5) * rise, z + Math.sin(a) * l * t + R(-0.01, 0.01))); } const id = rng(), q0 = R(0.85, 1), col = [q0, q0 * 0.93, q0 * 0.8]; near.tube(P, [r * 1.1, r, r * 0.9, r * 0.7], 5, { type: BARK.stick, rnd: id, col, caps: [0, 1], capCol: [1, 0.95, 0.8] }); if (i % 2) far.tube([P[0], P[3]], [r * 1.7, r * 1.4], 3, { type: BARK.stick, rnd: id, col });
    if (i < 3) { const q = P[2]; near.tube([q, V(q.x + 0.12, q.y + 0.07, q.z + (i % 2 ? 0.08 : -0.08)), V(q.x + 0.26, q.y + 0.14, q.z + (i % 2 ? 0.13 : -0.13))], [r * 0.5, r * 0.35, r * 0.2], 3, { type: BARK.stick, rnd: id, col }); } }
  return { near, far };
}
/** acorns on oak litter */
function acorns(seed) {
  const rng = mulberry32(seed), R = (a, b) => a + (b - a) * rng(), near = new Geo(), far = new Geo();
  const blob = (g, c, ax, r0, r1, l, col, seg) => { const s = V(Math.abs(ax.y) > 0.9 ? 1 : 0, Math.abs(ax.y) > 0.9 ? 0 : 1, 0).cross(ax).normalize(), t = V().crossVectors(ax, s), prof = [[0, 0.02], [0.18, r0], [0.55, r1], [0.85, r1 * 0.62], [1, 0.004]], k0 = g.p.length / 3; for (const [h, r] of prof) for (let j = 0; j < seg; j++) { const a = j / seg * TAU, n = V().addScaledVector(s, Math.cos(a)).addScaledVector(t, Math.sin(a)), p = V().copy(c).addScaledVector(ax, h * l).addScaledVector(n, r); n.addScaledVector(ax, h - 0.5).normalize(); g.v(p.x, p.y, p.z, n.x, n.y, n.z, 0.5, 0.5, 0, 0, 1, 21, col(h), 0); } for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < seg; j++) { const a = k0 + i * seg + j, b = k0 + i * seg + (j + 1) % seg; g.i.push(a, a + seg, b, b, a + seg, b + seg); } };
  const litter = (g, n, k) => { for (let i = 0; i < n; i++) { const a = rng() * TAU, r = 0.75 * Math.sqrt(rng()), b = rng() * TAU, s = R(0.24, 0.4) * k, d = V(Math.cos(b), R(0.02, 0.2), Math.sin(b)).normalize(), m = rng(); g.card(V(Math.cos(a) * r, 0.015 + i * 0.0018, Math.sin(a) * r), d, { w: s * 0.9, l: s, side: V(-Math.sin(b), R(-0.1, 0.1), Math.cos(b)), cell: 'oak', rnd: 2, tint: 0, col: m < 0.55 ? [0.55, 0.31, 0.12] : [0.74, 0.50, 0.24], ao: () => 0.98, normal: () => up() }); } };
  litter(near, 26, 1); litter(far, 7, 1.6);
  for (const [g, n, k] of [[near, 7, 1], [far, 3, 1.3]]) for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.5, d = V(Math.cos(a) * 0.75, R(0.35, 0.8), Math.sin(a) * 0.75).normalize(), l = R(0.36, 0.5) * k; g.card(V(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12), d, { w: l, l, side: V(-Math.sin(a), 0, Math.cos(a)), cell: 'oak', rnd: 2, tint: 0, fold: g === near ? 0.25 : 0, col: i % 2 ? [0.80, 0.50, 0.20] : [0.62, 0.36, 0.13], flex: (p, t) => 0.03 * t, ao: (p, t) => lerp(0.6, 1.05, t), normal: () => up() }); }
  for (let i = 0; i < 30; i++) { const a = rng() * TAU, r = 0.6 * Math.sqrt(rng()), d = V(R(-1, 1), R(-0.15, 0.35), R(-1, 1)).normalize(), l = R(0.066, 0.086), br = R(0.85, 1.2), cap = rng() < 0.75; const col = (h) => cap && h < 0.4 ? [0.36 * br, 0.27 * br, 0.17 * br] : [0.68 * br, 0.38 * br, 0.12 * br], c = V(Math.cos(a) * r, 0.055, Math.sin(a) * r); blob(near, c, d, 0.0275, 0.0235, l, col, 5); if (i % 3 === 0) blob(far, c, d, 0.034, 0.03, l * 1.4, col, 3); }
  return { near, far };
}
/** reed clump 2-3 m */
function reed(seed) {
  const rng = mulberry32(seed), R = (a, b) => a + (b - a) * rng(), near = new Geo(), far = new Geo();
  for (let i = 0; i < 13; i++) { const a = i * 2.4 + R(-0.4, 0.4), r = 0.46 * Math.sqrt((i + 0.4) / 13), h = R(1.9, 2.75), dx = Math.cos(a + R(-1, 1)), dz = Math.sin(a + R(-1, 1)), ln = R(0.05, 0.3), sh = R(0.8, 1.12), col = [sh, sh, sh], id = rng(), P = []; for (let k = 0; k <= 4; k++) { const t = k / 4; P.push(V(Math.cos(a) * r + dx * ln * t * t, -0.25 + (h + 0.25) * t, Math.sin(a) * r + dz * ln * t * t)); }
    const fx = (p) => 0.055 * Math.pow(Math.max(0, p.y), 1.7), ao = (p) => lerp(0.42, 1.05, smoothstep(0, 1.6, p.y)); near.ribbon(P, 0.022, 0.01, { cell: 'reedStem', yaw: rng() * 3, cross: true, rnd: id, flex: fx, ao, col });
    for (let k = 0; k < 6; k++) { const t = 0.2 + 0.72 * (k + rng() * 0.7) / 6, q = V().lerpVectors(P[Math.floor(t * 4)], P[Math.min(4, Math.floor(t * 4) + 1)], t * 4 % 1), b = a + k * 2.6 + R(-0.4, 0.4), l = R(0.42, 0.68); near.ribbon([q, V(q.x + Math.cos(b) * l * 0.4, q.y + l * 0.48, q.z + Math.sin(b) * l * 0.4), V(q.x + Math.cos(b) * l * 0.78, q.y + l * 0.5, q.z + Math.sin(b) * l * 0.78), V(q.x + Math.cos(b) * l, q.y + l * 0.24, q.z + Math.sin(b) * l)], 0.028, 0.004, { cell: 'reedStem', yaw: b + 1.57, rnd: id, flex: (p, t2) => fx(p) + 0.05 * t2, ao, col }); }
    if (rng() < 0.75) { const y = rng() * 3, T = V().subVectors(P[4], P[3]).normalize(); for (const q of [0, 1.57]) near.card(V(P[4].x, P[4].y - 0.06, P[4].z), T, { w: 0.36, l: R(0.36, 0.46), side: V(Math.cos(y + q), 0, Math.sin(y + q)), cell: 'plume', rnd: id, flex: (p, t) => fx(p) + 0.07 * t, normal: (p, n) => V(n.x * 0.5, 0.8, n.z * 0.5).normalize() }); } }
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI + 0.2; far.card(V(Math.sin(a) * 0.12, -0.25, -Math.cos(a) * 0.12), up(), { w: 1.55, l: 3.0, side: V(Math.cos(a), 0, Math.sin(a)), cell: 'reed', rnd: rng(), flex: (p, t) => 0.3 * t * t, ao: (p, t) => lerp(0.45, 1.08, t), normal: (p, n) => V(n.x * 0.5, 0.8, n.z * 0.5).normalize() }); }
  return { near, far };
}
/** plant -> [{near, far, stub?} x variants]; batch: 'leaf' | 'bark' */
export function buildPlants() {
  const v = (f) => [1, 2, 3].map((k) => f(k * 97 + 5));
  return { leaf: { einkorn: v((s) => cereal(false, s)), barley: v((s) => cereal(true, s)), lentil: v(lentil), herbs: v(herbs), fiber: v(fiber), acorn: v(acorns), reed: v(reed) }, bark: { wood: v(branchPile), stick: v(sticks) } };
}
