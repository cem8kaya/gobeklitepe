// Path finding for villagers: A* over a 1 m grid built from ctx.colliders, cheaper along the foot paths.
import { PATHS, HEARTH, STREAM_PTS } from '../world/layout.js';
import { ColliderWorld } from '../core/collide.js';
/** cells that may lie in the stream also inside the central area (it runs closer to some of the settlements) */
const nearStream = (x, z) => { if (z < 70 && Math.abs(x) < 80) return false; for (let i = 0; i < STREAM_PTS.length - 1; i++) { const a = STREAM_PTS[i], b = STREAM_PTS[i + 1], vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz))); if (Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z) < 16) return true; } return false; };
const X0 = -112, Z0 = -118, W = 228, D = 240, CLOSED = 1;
/** how deep a disc of radius r at (x, z) reaches into collider c. Looked at one by one: where two walls touch, the pushes of ColliderWorld.resolve can cancel out */
const CELL = 12; function depthIn(c, x, z, r) {
  const dx = x - c.x, dz = z - c.z; if (c.type === 'ring') { const d = Math.hypot(dx, dz); if (d < c.r0 - r || d > c.r1 + r) return 0; if (c.gapHalf) { const ux = Math.cos(c.gap), uz = Math.sin(c.gap); if (dx * ux + dz * uz > 0 && Math.abs(-dx * uz + dz * ux) < c.gapHalf - r * 0.6) return 0; } return Math.min(d - c.r0 + r, c.r1 + r - d); }
  if (c.type === 'box') { const co = Math.cos(c.rot || 0), si = Math.sin(c.rot || 0); return Math.max(0, Math.min(c.hx + r - Math.abs(dx * co + dz * si), c.hz + r - Math.abs(-dx * si + dz * co))); } return Math.max(0, c.r + r - Math.hypot(dx, dz));
}
export class Nav {
  constructor(ctx) { this.ctx = ctx; this.world = new ColliderWorld(ctx.colliders); this.n = -1; this.block = new Uint8Array(W * D); this.cost = new Float32Array(W * D); this.g = new Float32Array(W * D); this.from = new Int32Array(W * D); this.mark = new Uint32Array(W * D); this.done = new Uint32Array(W * D); this.reach = new Uint8Array(W * D); this.found = true; this.run = 0; this.heap = new Int32Array(W * D * 2); this.f = new Float32Array(W * D); }
  sync() { this.world.sync(this.ctx.colliders); if (this.n === this.ctx.colliders.length) return; this.n = this.ctx.colliders.length; const c = this.ctx, H = new Float32Array(W * D); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) H[j * W + i] = c.heightAt(X0 + i, Z0 + j);
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const k = j * W + i, x = X0 + i, z = Z0 + j; const s = Math.max(Math.abs(H[k] - H[k + (i < W - 1 ? 1 : 0)]), Math.abs(H[k] - H[k + (j < D - 1 ? W : 0)])); this.block[k] = s > 1.05 || !this.open(x, z, 0.34) ? CLOSED : 0; this.cost[k] = 1 + 2.5 * Math.max(0, s - 0.12); if (z > 96 || x < -96 || nearStream(x, z)) { const w = c.waterAt(x, z); if (w != null && w - H[k] > 0.25) this.block[k] = CLOSED; } }
    for (const P of PATHS) for (let s = 0; s < P.length - 1; s++) { const [a, b] = [P[s], P[s + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d <= L; d += 0.5) for (let o = -1; o <= 1; o++) { const x = a[0] + (b[0] - a[0]) * d / L - (b[1] - a[1]) / L * o, z = a[1] + (b[1] - a[1]) * d / L + (b[0] - a[0]) / L * o, k = this.cell(x, z); if (k >= 0) this.cost[k] = Math.min(this.cost[k], 0.62); } }
    this.flood(); }
  /** which cells can be reached on foot from the hearth */
  flood() { const { reach, block, heap } = this; reach.fill(0); const a = this.free(this.clampCell(HEARTH.x, HEARTH.z)); let n = 0, i = 0; heap[n++] = a; reach[a] = 1; while (i < n) { const k = heap[i++]; for (const q of [k - 1, k + 1, k - W, k + W]) { const x = q % W; if (q <= W || q >= W * (D - 1) || x === 0 || x === W - 1 || block[q] || reach[q]) continue; reach[q] = 1; heap[n++] = q; } } }
  /** may a person stand here, and is there a way from the hearth? Outside the grid everything counts as open country */
  usable(x, z, r = 0.28) { if (!this.open(x, z, r)) return false; const i = Math.floor(x - X0), j = Math.floor(z - Z0); if (i < 1 || j < 1 || i >= W - 2 || j >= D - 2) return true; const k = j * W + i, R = this.reach; return !!(R[k] || R[k + 1] || R[k + W] || R[k + W + 1]); }
  cell(x, z) { const i = Math.round(x - X0), j = Math.round(z - Z0); return i < 1 || j < 1 || i >= W - 1 || j >= D - 1 ? -1 : j * W + i; }
  /** nearest cell of the grid, also for points outside of it */
  clampCell(x, z) { return this.cell(Math.min(X0 + W - 3, Math.max(X0 + 2, x)), Math.min(Z0 + D - 3, Math.max(Z0 + 2, z))); }
  inside(x, z) { return this.cell(x, z) >= 0; }
  /** true when the straight line crosses no blocked cell (points outside the grid count as free) */
  clear(ax, az, bx, bz) { this.sync(); const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.5); for (let i = 1; i < n; i++) { const k = this.cell(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (k >= 0 && this.block[k]) return false; } return true; }
  /** may a person stand here? */
  open(x, z, r = 0.3) { const l = this.world.grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)); if (l) for (const c of l) if (!c.off && depthIn(c, x, z, r) > 0.05) return false; return true; }
  free(k) { if (k < 0 || !this.block[k]) return k; for (let r = 1; r < 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const q = k + i + j * W; if (q > 0 && q < W * D && !this.block[q]) return q; } return k; }
  /** -> flat array [x,z,x,z...] ending exactly at (tx,tz) */
  find(ax, az, tx, tz) {
    this.sync(); const a = this.free(this.clampCell(ax, az)), b = this.free(this.clampCell(tx, tz)); this.found = true; if (a === b) return [tx, tz]; const run = ++this.run, done = this.done, { g, f, from, mark, heap, block, cost } = this, bx = b % W, bz = (b / W) | 0; let n = 0, it = 0;
    const h = (k) => { const dx = Math.abs(k % W - bx), dz = Math.abs(((k / W) | 0) - bz); return 0.85 * (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)); }, push = (k) => { let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[k]) break; heap[i] = heap[p]; i = p; } heap[i] = k; }, pop = () => { const t = heap[0], k = heap[--n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && f[heap[c + 1]] < f[heap[c]]) c++; if (f[heap[c]] >= f[k]) break; heap[i] = heap[c]; i = c; } heap[i] = k; return t; };
    g[a] = 0; f[a] = h(a); from[a] = -1; mark[a] = run; push(a); let ok = false;
    while (n > 0 && it++ < 200000 && n < heap.length - 10) { const k = pop(); if (k === b) { ok = true; break; } if (done[k] === run) continue; done[k] = run; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const q = k + i + j * W, x = q % W; if (q <= W || q >= W * (D - 1) || x === 0 || x === W - 1 || block[q]) continue; if (i && j && (block[k + i] || block[k + j * W])) continue; const c = g[k] + (i && j ? 1.414 : 1) * cost[q]; if (mark[q] === run && g[q] <= c) continue; mark[q] = run; g[q] = c; f[q] = c + h(q); from[q] = k; push(q); } }
    this.found = ok; if (!ok) return [tx, tz]; const P = []; for (let k = b; k >= 0; k = from[k]) P.push(k); P.reverse(); const o = []; for (let i = 1; i < P.length - 1; i++) { let x = 0, z = 0, m = 0; for (let q = -1; q <= 1; q++) { const k = P[i + q]; x += X0 + k % W; z += Z0 + ((k / W) | 0); m++; } o.push(x / m, z / m); } if (!this.inside(tx, tz)) o.push(X0 + b % W, Z0 + ((b / W) | 0)); o.push(tx, tz); return o;
  }
}
