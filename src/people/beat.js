// The line of beaters behind a driven herd and the archers at the gate afterwards. Pure functions, no three.js: tests/fauna.test.mjs, tests/people.test.mjs.
import { toKite, fromKite, halfWidth, kiteSlide, MOUTH, PEN_A } from '../fauna/drive.js';
import { clamp, lerp } from '../core/rng.js';
const { atan2, hypot, sin, cos, abs, min, max } = Math, wrap = (a) => atan2(sin(a), cos(a)), A = { a: 0, l: 0 }, B = { a: 0, l: 0 }, X = { x: 0, z: 0 };
export const BEAT = { r: 19, start: 30, trot: 3.3, apart: 2.2, player: 3 };
/** crescent around the side of the herd that looks away from the gate. The middle is left for the player. herd {x, z}; r: distance; t: seconds, for a little swaying -> [{x, z, ry}] */
export function beatSlots(n, herd, r = BEAT.r, t = 0, out = []) {
  const h = toKite(herd.x, herd.z, A), ha = max(4, h.a), hl = h.l, rear = atan2(hl, ha + 3), k = clamp(halfWidth(ha) / 24, 0.42, 1);
  for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, rank = i >> 1, b = rear + s * min(1.55, 0.68 + (0.5 * rank + (n % 2 && rank === (n - 1) / 2 ? 0.1 : 0)) * k), R = r + rank * 1.6 + 1.1 * sin(t * 0.23 + i * 2.3); let a = ha + cos(b) * R, l = hl + sin(b) * R; if (a > 0 && a < MOUTH + 2) { const w = max(1.2, halfWidth(a) - 1.6); l = clamp(l, -w, w); } a = max(3, a); const o = out[i] || (out[i] = { x: 0, z: 0, ry: 0 }); fromKite(a, l, o); o.ry = atan2(herd.x - o.x, herd.z - o.z); }
  out.length = n; return out;
}
/** four across the open gate, the others behind them; all look at the middle of the enclosure */
export function archerSlots(n, out = []) { for (let i = 0; i < n; i++) { const f = min(n, 4), row = i < 4 ? 0 : 1, a = row ? 2.7 : 0.9, l = row ? (i - 4 - (n - 5) / 2) * 1.5 : (i - (f - 1) / 2) * 1.25, o = out[i] || (out[i] = { x: 0, z: 0, ry: 0 }); fromKite(a, l, o); const c = fromKite(PEN_A, 0, X); o.ry = atan2(c.x - o.x, c.z - o.z); } out.length = n; return out; }
/** one step of a person who keeps to a slot. b {x, z, yaw, speed}; others: people to keep clear of; top: fastest pace; apart: metres to keep from the others. Changes b, returns it */
export function beatStep(b, s, others, player, dt, top = BEAT.trot, apart = BEAT.apart) {
  let dx = s.x - b.x, dz = s.z - b.z; const d = hypot(dx, dz) || 0.001; dx /= d; dz /= d; let want = d < 0.7 ? 0 : min(top, 0.7 + (d - 0.7) * 0.75), px = 0, pz = 0;
  for (const o of others) { if (o === b) continue; const x = b.x - o.x, z = b.z - o.z, q = hypot(x, z); if (q < apart && q > 0.01) { const w = (1 - q / apart) * 1.6 / q; px += x * w; pz += z * w; } }
  { const x = b.x - player.x, z = b.z - player.z, q = hypot(x, z) || 0.01; if (q < BEAT.player) { const w = (1 - q / BEAT.player) * 3 / q; px += x * w - z * w * 0.4; pz += z * w + x * w * 0.4; } }
  const push = hypot(px, pz); if (push > 0.25) want = max(want, min(top, push * 1.6)); const vx = dx * (want > 0 && d > 0.7 ? 1 : 0) + px, vz = dz * (want > 0 && d > 0.7 ? 1 : 0) + pz, l = hypot(vx, vz) || 1; b.speed += clamp(want - b.speed, -5 * dt, 3.2 * dt);
  if (b.speed > 0.05) { const yaw = push > 0.25 || d > 0.7 ? atan2(vx, vz) : b.yaw; b.yaw = wrap(b.yaw + clamp(wrap(yaw - b.yaw), -4.5 * dt, 4.5 * dt)); const m = b.speed * dt, mx = lerp(sin(b.yaw), vx / l, 0.4) * m, mz = lerp(cos(b.yaw), vz / l, 0.4) * m, p = toKite(b.x, b.z, A), a0 = p.a, l0 = p.l, q = toKite(b.x + mx, b.z + mz, B), o = kiteSlide(a0, l0, q.a, q.l, 0.5); fromKite(o.a, o.l, X); b.x = X.x; b.z = X.z; } else b.yaw = wrap(b.yaw + wrap(s.ry - b.yaw) * (1 - Math.exp(-dt * 5)));
  const x = b.x - player.x, z = b.z - player.z, q = hypot(x, z); if (q < 0.8) { const k = 0.8 / (q || 0.01); b.x = player.x + (q ? x * k : 0.8); b.z = player.z + (q ? z * k : 0); } return b;
}
/** who comes along: named people first, then hunters, then the other adults, elders last ; busy people and children stay */
export function pickBeaters(list, ids = [], free = () => true) { const ok = list.filter((v) => v.age !== 'child' && (ids.includes(v.id) || free(v))), rank = (v) => (ids.includes(v.id) ? 0 : v.role === 'hunter' ? 1 : v.age === 'adult' ? 2 : 3); return ok.map((v, i) => [rank(v), i, v]).filter((q) => q[0] < 3 || ok.length < 5).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, max(5, min(6, ids.length))).map((q) => q[2]); }
