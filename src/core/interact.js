// Interaction registry. Modules add spots, main.js decides what each kind does.
export class Interactions {
  constructor() { this.map = new Map(); this.grid = new Map(); }
  _key(x, z) { return `${Math.floor(x / 8)},${Math.floor(z / 8)}`; }
  /** o: {id, kind, x, z, y?, r (reach radius, m), data} -> o */
  add(o) { if (this.map.has(o.id)) this.remove(o.id); o.r ??= 1.6; o.enabled ??= true; o._k = this._key(o.x, o.z); this.map.set(o.id, o); if (!this.grid.has(o._k)) this.grid.set(o._k, new Set()); this.grid.get(o._k).add(o); return o; }
  remove(id) { const o = this.map.get(id); if (!o) return; this.grid.get(o._k)?.delete(o); this.map.delete(id); }
  /** call when a moving spot (animal, villager) changes position */
  move(id, x, z) { const o = this.map.get(id); if (!o) return; o.x = x; o.z = z; const k = this._key(x, z); if (k !== o._k) { this.grid.get(o._k)?.delete(o); o._k = k; if (!this.grid.has(k)) this.grid.set(k, new Set()); this.grid.get(k).add(o); } }
  get(id) { return this.map.get(id); }
  /** best spot near (x,z), preferring what the player faces (unit dir fx,fz) */
  nearest(x, z, fx = 0, fz = 0, filter) {
    let best = null, bs = 1e9; const cx = Math.floor(x / 8), cz = Math.floor(z / 8);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const s = this.grid.get(`${cx + i},${cz + j}`); if (!s) continue; for (const o of s) {
      if (!o.enabled || (filter && !filter(o))) continue; const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d > o.r) continue;
      const dot = d > 0.2 ? (dx * fx + dz * fz) / d : 1, score = d * (1.6 - 0.6 * dot) - (o.pri || 0); if (score < bs) { bs = score; best = o; } } }
    return best;
  }
}
