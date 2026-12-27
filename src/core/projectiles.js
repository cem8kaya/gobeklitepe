// Arrows and thrown spears: ballistic flight, terrain/animal hits, pick-up again.
import * as THREE from 'three';
import { itemMesh } from '../props/items.js';
const UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
export class Projectiles {
  constructor(ctx, fauna) { this.ctx = ctx; this.fauna = fauna; this.list = []; this.n = 0; }
  shoot(kind, from, dir, speed, damage) { const m = itemMesh(kind); m.position.copy(from); m.quaternion.setFromUnitVectors(UP, dir); this.ctx.scene.add(m); this.list.push({ kind, m, v: dir.clone().multiplyScalar(speed), damage, t: 0, fly: true, id: 'proj' + this.n++ }); }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) { const a = this.list[i]; a.t += dt; if (!a.fly) { if (a.t > 240) this.remove(a); continue; }
      const steps = Math.max(1, Math.ceil(a.v.length() * dt / 0.8)), h = dt / steps, p = a.m.position;
      for (let s = 0; s < steps && a.fly; s++) { const ox = p.x, oy = p.y, oz = p.z; a.v.y -= 9.81 * h; p.addScaledVector(a.v, h);
        const hit = this.fauna.segmentHit(ox, oy, oz, p.x, p.y, p.z); if (hit) { this.onHit?.(a, hit); this.remove(a); a.fly = false; break; }
        const g = this.ctx.heightAt(p.x, p.z); if (p.y < g) { p.y = g + 0.02; this.land(a); } else if (Math.hypot(p.x, p.z) > 330) { this.remove(a); a.fly = false; } }
      if (a.fly) a.m.quaternion.setFromUnitVectors(UP, D.copy(a.v).normalize()); }
  }
  land(a) { a.fly = false; a.t = 0; const p = a.m.position; this.onLand?.(a); const wet = this.ctx.waterAt(p.x, p.z) != null; if (wet && a.kind === 'arrow') { this.remove(a); return; } a.m.position.addScaledVector(D.copy(a.v).normalize(), a.kind === 'arrow' ? -0.45 : -0.9); this.ctx.interact.add({ id: a.id, kind: 'projectile', x: p.x, z: p.z, y: p.y, r: 1.7, pri: 0.5, data: { a } }); }
  remove(a) { this.ctx.scene.remove(a.m); this.ctx.interact.remove(a.id); const i = this.list.indexOf(a); if (i >= 0) this.list.splice(i, 1); }
}
