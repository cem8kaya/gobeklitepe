// Third-person / first-person / cinematic camera.
import { clamp, lerp } from './rng.js';
export class CamRig {
  constructor(ctx) { this.ctx = ctx; this.cam = ctx.camera; this.yaw = 0; this.pitch = 0.22; this.dist = 4.3; this.cur = 4.3; this.fp = false; this.sh = 0.35; this.fov = 58; this.x = 0; this.y = 0; this.z = 0; this.cine = null; this.shake = 0; this.init = true; this.bob = 0; }
  /** cine: {x,z,r,h,look,speed,a} orbit around a point */
  update(dt, player, inp, o) {
    const c = this.cam, ctx = this.ctx;
    if (this.cine) { const q = this.cine; q.a = (q.a ?? this.yaw) + dt * (q.speed ?? 0.08); const y0 = ctx.heightAt(q.x, q.z), px = q.x + Math.cos(q.a) * q.r, pz = q.z + Math.sin(q.a) * q.r, py = Math.max(y0 + q.h, ctx.heightAt(px, pz) + 0.7), k = this.init ? 1 : 1 - Math.exp(-dt * 1.6); c.position.x = lerp(c.position.x, px, k); c.position.y = lerp(c.position.y, py, k); c.position.z = lerp(c.position.z, pz, k); this.init = false; c.lookAt(q.x + (q.ox || 0), y0 + (q.look ?? 1.2), q.z + (q.oz || 0)); this._fov(q.fov ?? 50, dt); return; }
    this.yaw -= inp.lookX; this.pitch = clamp(this.pitch + inp.lookY, this.fp ? -1.35 : -0.75, 1.3); if (inp.wheel) { this.dist = clamp(this.dist + inp.wheel * 0.45, 1.6, 9); if (this.fp && inp.wheel > 0) this.fp = false; }
    const crouch = player.mode === 'sneak' || player.mode === 'crouch', headY = player.y + (crouch ? 1.12 : 1.52), k = this.init ? 1 : 1 - Math.exp(-dt * 16);
    this.x = lerp(this.x, player.pos.x, k); this.z = lerp(this.z, player.pos.z, k); this.y = lerp(this.y, headY, this.init ? 1 : 1 - Math.exp(-dt * 9)); this.init = false;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), bx = Math.sin(this.yaw) * cp, bz = Math.cos(this.yaw) * cp, by = sp, rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    if (this.calm) { this.shake = 0; this.bob = 0; } if (this.fp) { if (!this.calm) this.bob += player.speed * dt; const b = Math.sin(this.bob * 3.6) * 0.022 * Math.min(1, player.speed / 2.5); c.position.set(this.x + player.fx * 0.1, this.y + 0.06 + b, this.z + player.fz * 0.1); c.lookAt(c.position.x - bx, c.position.y - by, c.position.z - bz); this._fov(o.aim ? 46 : 66, dt); }
    else {
      const want = o.aim ? 2.1 : Math.min(this.dist, o.inside ? 2.6 : 99); this.sh = lerp(this.sh, o.aim ? 0.62 : 0.32, 1 - Math.exp(-dt * 8)); let d = want; const ox = this.x + rx * this.sh, oz = this.z + rz * this.sh, oy = this.y + 0.12;
      for (let i = 1; i <= 10; i++) { const s = want * i / 10; if (oy + by * s < ctx.heightAt(ox + bx * s, oz + bz * s) + 0.28) { d = Math.max(0.7, want * (i - 1) / 10); break; } }
      if (o.block) for (let i = 1; i <= 12; i++) { const s = want * i / 12; if (s > d) break; if (o.block(ox + bx * s, oy + by * s, oz + bz * s)) { d = Math.max(0.6, s - 0.35); break; } }
      this.cur = d < this.cur ? lerp(this.cur, d, 1 - Math.exp(-dt * 22)) : lerp(this.cur, d, 1 - Math.exp(-dt * 4)); c.position.set(ox + bx * this.cur, Math.max(oy + by * this.cur, ctx.heightAt(ox + bx * this.cur, oz + bz * this.cur) + 0.25), oz + bz * this.cur); c.lookAt(ox - bx * 6, oy - by * 6, oz - bz * 6); this._fov(o.aim ? 46 : player.mode === 'run' && player.speed > 4 ? 63 : 58, dt);
    }
    if (this.shake > 0.001) { const t = ctx.env.time * 31; c.position.x += Math.sin(t) * this.shake * 0.08; c.position.y += Math.sin(t * 1.3) * this.shake * 0.08; this.shake *= Math.exp(-dt * 5); }
  }
  _fov(f, dt) { const n = lerp(this.fov, f, 1 - Math.exp(-dt * 7)); if (Math.abs(n - this.fov) > 0.01) { this.fov = n; this.cam.fov = n; this.cam.updateProjectionMatrix(); } }
}
