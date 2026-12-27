// 2D collision against ctx.colliders. Pure math, host-testable.
// circle {type,x,z,r} | ring {type,x,z,r0,r1,gap(angle),gapHalf(m)} | box {type,x,z,hx,hz,rot}
const CELL = 12;
export class ColliderWorld {
  constructor(list) { this.grid = new Map(); this.count = 0; this.sync(list); }
  sync(list) { for (; this.count < list.length; this.count++) this._insert(list[this.count]); }
  _insert(c) { const R = c.type === 'ring' ? c.r1 : c.type === 'box' ? Math.hypot(c.hx, c.hz) : c.r;
    for (let i = Math.floor((c.x - R - 1) / CELL); i <= Math.floor((c.x + R + 1) / CELL); i++) for (let j = Math.floor((c.z - R - 1) / CELL); j <= Math.floor((c.z + R + 1) / CELL); j++) { const k = i * 4096 + j; let s = this.grid.get(k); if (!s) this.grid.set(k, s = []); s.push(c); } }
  /** push a disc of radius r out of everything; mutates and returns p {x,z} */
  resolve(p, r) {
    for (let it = 0; it < 2; it++) { const s = this.grid.get(Math.floor(p.x / CELL) * 4096 + Math.floor(p.z / CELL)); if (!s) return p;
      for (const c of s) { if (c.off) continue; const dx = p.x - c.x, dz = p.z - c.z;
        if (c.type === 'ring') { const d = Math.hypot(dx, dz); if (d < c.r0 - r || d > c.r1 + r || d < 1e-6) continue;
          if (c.gapHalf) { const ux = Math.cos(c.gap), uz = Math.sin(c.gap); if (dx * ux + dz * uz > 0 && Math.abs(-dx * uz + dz * ux) < c.gapHalf - r * 0.6) continue; }
          const m = (c.r0 + c.r1) / 2, t = d < m ? c.r0 - r : c.r1 + r; p.x = c.x + dx / d * t; p.z = c.z + dz / d * t; }
        else if (c.type === 'box') { const co = Math.cos(c.rot || 0), si = Math.sin(c.rot || 0), lx = dx * co + dz * si, lz = -dx * si + dz * co, ex = c.hx + r - Math.abs(lx), ez = c.hz + r - Math.abs(lz); if (ex <= 0 || ez <= 0) continue;
          let nx = lx, nz = lz; if (ex < ez) nx = Math.sign(lx || 1) * (c.hx + r); else nz = Math.sign(lz || 1) * (c.hz + r); p.x = c.x + nx * co - nz * si; p.z = c.z + nx * si + nz * co; }
        else { const d = Math.hypot(dx, dz), m = c.r + r; if (d >= m) continue; if (d < 1e-6) { p.x += m; continue; } p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } } }
    return p;
  }
}
