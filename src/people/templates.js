// Shared growth: the first person of a sex/age group is meshed on a grid, everybody after that reuses the same
// topology and only pushes its vertices onto their own surface (own nose, girth, muscle...). Saves most of the load time.
import { gradient } from './sdf.js';
const cache = new Map();
export const templates = { get size() { return cache.size; }, clear() { cache.clear(); } };
/** cached value */
export function once(key, make) { let v = cache.get(key); if (v === undefined) cache.set(key, v = make()); return v; }
/**
 * Move the vertices of mesh t onto the zero set of field f. start(p) may warp the point first (other head size, longer beard).
 * Vertices are binned so that each bin only looks at the primitives near it.
 */
export function fit(t, f, { steps = 2, bin = 0.07, max = 0.02, start = null, keep = null } = {}) {
  const n = t.pos.length, pos = Float32Array.from(t.pos), nor = new Float32Array(n), g = [0, 0, 0], bins = new Map();
  if (start) for (let i = 0; i < n; i += 3) { g[0] = pos[i]; g[1] = pos[i + 1]; g[2] = pos[i + 2]; start(g); pos[i] = g[0]; pos[i + 1] = g[1]; pos[i + 2] = g[2]; }
  for (let i = 0; i < n; i += 3) { const k = Math.floor(pos[i] / bin) * 65536 + Math.floor(pos[i + 1] / bin) * 256 + Math.floor(pos[i + 2] / bin); let b = bins.get(k); if (!b) bins.set(k, b = []); b.push(i); }
  for (const b of bins.values()) { const o = b[0], c = [0, 1, 2].map((q) => (Math.floor(pos[o + q] / bin) + 0.5) * bin), F = f.prune && b.length > 5 ? f.prune(c[0], c[1], c[2], bin * 0.87 + max) : f;
    for (const i of b) { let x = pos[i], y = pos[i + 1], z = pos[i + 2]; if (!(keep && keep(x, y, z))) for (let s = 0; s < steps; s++) { const l = gradient(F, x, y, z, g, 0.0012), d = F.eval(x, y, z), m = Math.max(-max, Math.min(max, d / Math.max(l, 0.35))); x -= g[0] * m; y -= g[1] * m; z -= g[2] * m; if (Math.abs(d) < 2e-4) break; }
      gradient(F, x, y, z, g, 0.0012); pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; nor[i] = g[0]; nor[i + 1] = g[1]; nor[i + 2] = g[2]; } }
  return { ...t, pos, nor };
}
/** the mesh for `key`, fitted to field f when somebody else grew it. make() -> mesh ; o.id = who asks (the grower keeps the exact mesh) */
export function grown(key, f, make, o) { const had = cache.has(key), t = once(key, make); return had ? fit(t, f, o) : t; }
/** mirror image (x -> -x) of a mesh */
export function mirror(m) { const pos = Float32Array.from(m.pos), nor = Float32Array.from(m.nor), idx = new Uint32Array(m.idx.length); for (let i = 0; i < pos.length; i += 3) { pos[i] = -pos[i]; nor[i] = -nor[i]; } for (let i = 0; i < idx.length; i += 3) { idx[i] = m.idx[i]; idx[i + 1] = m.idx[i + 2]; idx[i + 2] = m.idx[i + 1]; } return { ...m, pos, nor, idx }; }
