// The trial plot (v0.5): a few steps of cleared, darker earth in a ring of small stones, and whatever stands on it. Rebuilt only when the rules change something.
import * as THREE from 'three';
import { TRIAL_PLOT as T, WORLD_HALF } from '../world/layout.js';
import { Batch, block, sheet, pole, yawAxes, limestone, mulberry32, noise2, clamp, lerp, smoothstep } from './batch.js';
const TAU = Math.PI * 2, WOOD = 0, REED = 0.25;
/** what stands there: height, colour, does it carry ears */
const LOOK = { sprout: { h: 0.10, c: [0.115, 0.20, 0.055], ear: 0, leaf: 3 }, green: { h: 0.62, c: [0.17, 0.235, 0.075], ear: 1, leaf: 2 }, ripe: { h: 0.78, c: [0.50, 0.375, 0.15], ear: 1, leaf: 1 } };
/** geometry only, host-testable. t = state.trial | null */
export function buildTrial(ctx, t) {
  const S = new Batch({ n: 6000 }), O = new Batch({ n: 6000 }), r = mulberry32(ctx.seed + 9100), h = ctx.heightAt, open = !!t, stage = t?.stage ?? 'wild';
  for (let i = 0; i < 19; i++) { const a = i / 19 * TAU + 0.1 * r(), R = T.r + 0.12 * (r() - 0.5), x = T.x + Math.cos(a) * R, z = T.z + Math.sin(a) * R, w = 0.22 + 0.16 * r(); S.set({ c: limestone(r, { warm: 0.5, dark: 0.1 }), seed: r(), earth: 0, dress: 0.05, foot: 0.6 }); block(S, [x, h(x, z) - 0.05, z], ...yawAxes(a + 0.5 * (r() - 0.5)), 0.2, 0.15 + 0.1 * r(), w, { rng: r, pts: 6, irr: 0.22, bev: 0.03 }); }
  if (open) { // turned earth in shallow ridges, no straight rows
    S.set({ c: [0.165, 0.115, 0.07], earth: 1, seed: 0.35, dress: 0, foot: 0, ao: 1 }); sheet(S, 40, 9, (u, v) => { const a = u * TAU, R = v * (T.r - 0.16), x = T.x + Math.cos(a) * R, z = T.z + Math.sin(a) * R; return [x, h(x, z) + 0.035 + 0.028 * noise2(x * 3.1, z * 1.2, 5) + 0.012 * noise2(x * 9, z * 9, 6) - 0.03 * smoothstep(0.86, 1, v), z]; }, { flip: true, ao: (u, v) => lerp(1, 0.7, smoothstep(0.8, 1, v)) });
  } else for (let i = 0; i < 16; i++) { const a = r() * TAU, R = 1.9 * Math.sqrt(r()), x = T.x + Math.cos(a) * R, z = T.z + Math.sin(a) * R, s = 0.08 + 0.16 * r(); S.set({ c: limestone(r), seed: r(), dress: 0, foot: 0.4, earth: 0 }); block(S, [x, h(x, z) - 0.03, z], ...yawAxes(r() * 6), s, s * 0.55, s * 0.8, { rng: r, pts: 6, irr: 0.3 }); }
  if (stage === 'sown') { O.set({ c: [0.23, 0.165, 0.10], dress: WOOD, open: 1, earth: 0, foot: 0, ao: 1 }); for (let i = 0; i < 22; i++) { const a = r() * TAU, R = 1.8 * Math.sqrt(r()), x = T.x + Math.cos(a) * R, z = T.z + Math.sin(a) * R, b = r() * TAU, l = 0.3 + 0.4 * r(), y = h(x, z) + 0.07; pole(O, [x, y, z], [x + Math.cos(b) * l, y + 0.05 + 0.14 * r(), z + Math.sin(b) * l], 0.011, 0.004, { seg: 4, rings: 2, bend: 0.05, rng: r }); } } // thorns against the birds
  const L = LOOK[stage]; if (L) {
    const n = Math.max(3, Math.round(clamp(t.seeds / 8) * 78)); for (let i = 0; i < n; i++) {
      const a = i * 2.39996, R = (T.r - 0.45) * Math.sqrt((i + 0.5) / 78) * (0.92 + 0.16 * r()), x = T.x + Math.cos(a) * R, z = T.z + Math.sin(a) * R, y = h(x, z) + 0.02, k = 0.8 + 0.4 * r(), H = L.h * (0.8 + 0.35 * r()), dir = r() * TAU, lean = H * (0.06 + 0.12 * r()), tip = [x + Math.cos(dir) * lean, y + H, z + Math.sin(dir) * lean]; O.set({ c: L.c.map((v) => v * k), dress: REED, open: 1, earth: 0, foot: 0, ao: 1 });
      if (L.ear) pole(O, [x, y, z], tip, 0.0055, 0.0038, { seg: 3, rings: 2, bend: 0.03, rng: r, cap: false });
      for (let j = 0; j < L.leaf; j++) { const b = dir + j * 2.2 + r(), l = L.ear ? 0.24 : L.h, y1 = L.ear ? y + H * (0.2 + 0.25 * j) : y, w = L.ear ? 0.008 : 0.006, v0 = O.nv, px = -Math.sin(b) * w, pz = Math.cos(b) * w; for (const s of [0, 1]) { const m = (q) => [x + Math.cos(b) * l * q * 0.7 + (L.ear ? (tip[0] - x) * 0.3 : 0), y1 + l * (q - 0.55 * q * q), z + Math.sin(b) * l * q * 0.7 + (L.ear ? (tip[2] - z) * 0.3 : 0)]; for (const q of [0, 0.5, 1]) { const p = m(q), t1 = 1 - 0.8 * q; for (const e of [-1, 1]) O.v(p[0] + px * e * t1, p[1], p[2] + pz * e * t1, Math.cos(b) * 0.3 * (s ? -1 : 1), s ? -0.6 : 1, Math.sin(b) * 0.3 * (s ? -1 : 1), 0.8 + 0.2 * q, q, e); } } for (const f of [0, 6]) for (const g of [0, 2]) { const o = v0 + f + g; if (f) O.quad(o, o + 2, o + 3, o + 1); else O.quad(o, o + 1, o + 3, o + 2); } }
      if (L.ear) { const e = [tip[0] + Math.cos(dir) * 0.018, tip[1] + 0.085, tip[2] + Math.sin(dir) * 0.018]; O.c = L.c.map((v, q) => v * k * (stage === 'ripe' ? [1.25, 1.2, 1.0][q] : 1.1)); pole(O, tip, e, 0.0105, 0.0055, { seg: 4, rings: 2, rng: r }); for (let j = 0; j < 4; j++) { const b = dir + j * 1.6; pole(O, [lerp(tip[0], e[0], 0.4 + 0.15 * j), lerp(tip[1], e[1], 0.4 + 0.15 * j), lerp(tip[2], e[2], 0.4 + 0.15 * j)], [e[0] + Math.cos(b) * 0.03, e[1] + 0.075, e[2] + Math.sin(b) * 0.03], 0.0014, 0.0006, { seg: 3, rings: 1, cap: false }); } }
    } }
  return { S, O };
}
export function createTrial(ctx, mats, root) {
  const mk = (name, m) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); o.name = name; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.visible = false; root.add(o); return o; }, M = [mk('trial-ground', mats.stone), mk('trial-plants', mats.organic)]; let key = null; M[1].castShadow = false;
  tread(ctx); ctx.interact.add({ id: 'trial', kind: 'trial', x: T.x, z: T.z, y: ctx.heightAt(T.x, T.z), r: T.r + 0.5, data: {} });
  const api = { sync(t) { const k = t ? `${t.stage}|${Math.round(t.seeds)}` : '-'; if (k === key) return false; key = k; const B = buildTrial(ctx, t); [B.S, B.O].forEach((b, i) => { M[i].geometry.dispose(); M[i].visible = b.ni > 0; M[i].geometry = b.ni ? b.geometry() : new THREE.BufferGeometry(); }); return true; } };
  api.sync(null); return api;
}
/** no wild grass grows through it: the shared ground mask is what terrain colour and grass both read */
function tread(ctx) { const t = ctx.U?.uMaskTex?.value, im = t?.image; if (!im?.data) return; const w = im.width, h = im.height, k = 2 * WORLD_HALF, ch = im.data.length / (w * h), cx = (T.x / k + 0.5) * w - 0.5, cz = (T.z / k + 0.5) * h - 0.5, n = Math.ceil((T.r + 1.2) / k * w); for (let j = Math.floor(cz) - n; j <= cz + n + 1; j++) for (let i = Math.floor(cx) - n; i <= cx + n + 1; i++) { const x = (i - cx) * k / w, z = (j - cz) * k / h, v = smoothstep(T.r + 0.9, T.r - 0.1, Math.hypot(x, z)), o = (j * w + i) * ch; im.data[o] = Math.max(im.data[o], 225 * v); im.data[o + 1] *= 1 - v; } t.needsUpdate = true; }
