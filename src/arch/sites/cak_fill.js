// The building that is being given up: earth and stones brought back into the pit. One mesh whose surface rises with burial(k).
import { Batch, block, yawAxes, limestone, noise2, clamp, lerp, smoothstep } from '../batch.js';
import { TAU } from './say_kit.js';
const SOIL = [0.250, 0.186, 0.118];
/** height of the fill above the floor at (al, la) for k = 0 (half full, open towards the ramp) .. 1 (level with the ground, ramp and all) */
export function fillHeight(depth, al, la, k) {
  const e = smoothstep(0, 1, k), front = lerp(1.5, 11.2, e), len = lerp(4.0, 2.6, e), level = depth * lerp(0.70, 1.035, smoothstep(0, 0.75, k)), n = noise2(al * 0.8 + 3, la * 0.8, 41), t = smoothstep(front, front - len, al + 0.45 * n + 0.10 * la * (1 - e));
  return level * t + (0.10 * n + 0.05 * noise2(al * 2.3, la * 2.3 + 5, 42)) * t * (1 - 0.75 * e) + 0.10 * e * Math.max(0, 1 - (al * al + la * la) / 16);
}
/** furthest point along the ramp axis where one can no longer walk on */
export function fillFront(L, k) { for (let al = 8.6; al > -4; al -= 0.1) if (fillHeight(L.S.depth, al, 0, k) - (L.h(al, 0) - L.floor) > 0.16 || (al < 8.1 && k > 0.985)) return al; return -4; }
export function buildFill(ctx, mats, L, { plan, rng, q }) {
  const B = new Batch({ n: 9000 }), D = L.S.depth, nr = q.low ? 14 : 20, A = [], gA = 0.34, nG = q.low ? 14 : 20, nO = q.low ? 54 : 84; // more rays through the ramp
  for (let i = 0; i < nG; i++) A.push(-gA + 2 * gA * i / nG); for (let i = 0; i <= nO; i++) A.push(gA + (TAU - 2 * gA) * i / nO);
  const R = (d) => { const s = Math.abs(Math.sin(d)), c = Math.cos(d), r = plan(L.S.gap + d) + 0.16; return c > 0 && s * r < L.half + 0.28 ? Math.min(8.35 / c, (L.half + 0.28) / Math.max(s, 1e-3)) : r; }, G = [];
  for (let j = 0; j <= nr; j++) for (let i = 0; i < A.length; i++) { const v = j / nr, r = R(A[i]) * v, al = Math.cos(A[i]) * r, la = Math.sin(A[i]) * r, p = L.P(al, la), w = 0.85 + 0.30 * noise2(al * 1.3, la * 1.3, 44) + 0.12 * noise2(al * 6, la * 6, 45) * smoothstep(5, 3.4, r); G.push([al, la, v]); B.set({ c: [SOIL[0] * w * 1.04, SOIL[1] * w, SOIL[2] * w * 0.96], earth: 1, seed: 0.35, dress: 0, foot: 0 }); B.v(p[0], 0, p[1], 0, 1, 0, 1); }
  const m = A.length; for (let j = 0; j < nr; j++) for (let i = 0; i < m - 1; i++) { const k = j * m + i; B.quad(k, k + 1, k + m + 1, k + m); } // last ray repeats the first
  const nF = B.nv, stones = []; // stones thrown in with the earth: each belongs to the moment it is dropped and is covered later
  const put = (al, la, k0, s) => { const h = fillHeight(D, al, la, k0), p = L.P(al, la); if (h - Math.max(0, L.H(...p) - L.floor) < 0.06 || Math.hypot(al, la) > (Math.abs(la) < L.half ? 9 : 3.7)) return; const v0 = B.nv; B.set({ c: limestone(rng, { warm: 0.5, dark: 0.06 }), seed: rng(), dress: 0, foot: 0.35, earth: 0 }); block(B, [p[0], L.floor + h - s * 0.22, p[1]], ...yawAxes(rng() * 6.3), s * (0.9 + 0.5 * rng()), s * (0.5 + 0.35 * rng()), s * (0.75 + 0.35 * rng()), { rng, pts: q.low ? 6 : 8, irr: 0.26 }); stones.push({ v0, v1: B.nv, k: k0, y: null }); };
  for (let i = 0; i < 70; i++) put(-3.6 + rng() * 5.0, (rng() - 0.5) * 7.4, 0, 0.12 + 0.34 * rng() ** 1.7); for (let i = 0; i < (q.low ? 90 : 170); i++) { const k = 0.06 + 0.86 * rng(); put(-3.6 + rng() * (5.2 + 6 * k), (rng() - 0.5) * 7.4, k, 0.12 + 0.30 * rng() ** 1.8); }
  for (const s of stones) { s.y = new Float32Array(s.v1 - s.v0); for (let i = s.v0; i < s.v1; i++) s.y[i - s.v0] = B.P[i * 3 + 1]; }
  const mesh = B.mesh(mats.stone, { name: 'cak-fill' }), g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, aS = g.attributes.aS; let now = -1;
  const set = (k) => { k = clamp(+k || 0); if (Math.abs(k - now) < 1e-4) return; now = k; const f = (a, b) => fillHeight(D, a, b, k), e = 0.12;
    for (let i = 0; i < nF; i++) { const [al, la, v] = G[i], h = f(al, la), t = Math.max(0, pos.array ? L.h(al, la) - L.floor : 0), gone = h < t + 0.012, y = gone ? t - 0.10 : h - (v > 0.995 ? 0.07 : 0); pos.array[i * 3 + 1] = L.floor + y; const dx = f(al - e, la) - f(al + e, la), dz = f(al, la - e) - f(al, la + e), l = Math.hypot(dx, 2 * e, dz); nor.array[i * 3] = (L.c * dx - L.s * dz) / l; nor.array[i * 3 + 1] = 2 * e / l; nor.array[i * 3 + 2] = (L.s * dx + L.c * dz) / l; aS.array[i * 4 + 1] = 255 * lerp(0.62, 1, smoothstep(0, 1, h / D)) * (v > 0.9 && k < 0.9 ? 0.75 : 1); }
    for (const s of stones) { const on = s.k <= k + 1e-4; for (let i = s.v0; i < s.v1; i++) pos.array[i * 3 + 1] = on ? s.y[i - s.v0] : L.floor - 40; }
    pos.needsUpdate = nor.needsUpdate = aS.needsUpdate = true; };
  set(0); g.boundingSphere.center.set(L.S.x, L.floor + 0.6, L.S.z); g.boundingSphere.radius = 10;
  // where the earth lies nobody walks: one box in the pit, one on the ramp, both follow the front
  const pit = { type: 'box', x: L.S.x, z: L.S.z, hx: 4.4, hz: 4.4, rot: L.S.gap }, run = { type: 'box', x: 0, z: 0, hx: 2.4, hz: L.half + 0.25, rot: L.S.gap }; { const p = L.P(6, 0); run.x = p[0]; run.z = p[1]; } ctx.colliders.push(pit, run);
  const walk = (k) => { const f = fillFront(L, k), a = -4.4, b = Math.min(f, 4.1), p = L.P((a + b) / 2, 0); pit.x = p[0]; pit.z = p[1]; pit.hx = Math.max(0.1, (b - a) / 2); run.off = f <= 4.1; if (!run.off) { const c = L.P((3.9 + f) / 2, 0); run.x = c[0]; run.z = c[1]; run.hx = (f - 3.9) / 2; } };
  walk(0); return { mesh, burial: (k) => { set(k); walk(clamp(+k || 0)); return now; }, level: () => now, front: () => fillFront(L, now) };
}
