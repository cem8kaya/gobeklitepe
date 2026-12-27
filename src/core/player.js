// Player movement, stance, base animation and footsteps.
import { clamp, lerp } from './rng.js';
import { PLAY_RADIUS } from '../world/layout.js';
import { groundMask } from '../world/height.js';
import { ColliderWorld } from './collide.js';
const angLerp = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
export class Player {
  constructor(ctx, human) {
    this.ctx = ctx; this.h = human; this.pos = ctx.playerPos; this.world = new ColliderWorld(ctx.colliders); this.vx = 0; this.vz = 0; this.speed = 0; this.yaw = 0; this.fx = 0; this.fz = 1; this.mode = 'idle'; this.stepAcc = 0; this.busy = null; this.y = ctx.heightAt(this.pos.x, this.pos.z); this.surface = 'grass'; this.depth = 0; this._sT = 0;
    ctx.playerState = { moving: 'idle', crouch: false, threat: 0, torch: false, nearFire: false };
  }
  teleport(x, z, yaw = this.yaw) { this.pos.x = x; this.pos.z = z; this.y = this.pos.y = this.ctx.heightAt(x, z); this.yaw = yaw; this.fx = Math.sin(yaw); this.fz = Math.cos(yaw); this.vx = this.vz = 0; this.sync(); }
  sync() { const r = this.h.root; r.position.set(this.pos.x, this.y, this.pos.z); r.rotation.y = this.yaw; }
  /** busy animation: overrides locomotion until cleared */
  setBusy(anim, face) { this.busy = anim; if (face) this.face(face.x, face.z); if (anim) this.h.setAnim(anim, { speed: 1 }); }
  face(x, z) { const dx = x - this.pos.x, dz = z - this.pos.z; if (dx * dx + dz * dz > 0.01) this.want = Math.atan2(dx, dz); }
  update(dt, inp, camYaw, opt) {
    const p = this.pos, ctx = this.ctx; this.world.sync(ctx.colliders); const depth = this.onIce(p.x, p.z) ? 0 : Math.max(0, (this.waterLevel?.(p.x, p.z) ?? -99) - this.y); this.depth = depth;
    let tx = 0, tz = 0, target = 0; const moving = !this.busy && opt.canMove && Math.hypot(inp.x, inp.y) > 0.08;
    if (moving) {
      const s = Math.sin(camYaw), c = Math.cos(camYaw); tx = -s * inp.y + c * inp.x; tz = -c * inp.y - s * inp.x; const l = Math.hypot(tx, tz) || 1; const mag = Math.min(1, Math.hypot(inp.x, inp.y)); tx /= l; tz /= l;
      this.mode = inp.sneak ? 'sneak' : inp.run && opt.canRun && !inp.aim ? 'run' : 'walk';
      target = (this.mode === 'run' ? 5.6 : this.mode === 'sneak' ? 1.25 : inp.aim ? 1.4 : 2.5) * mag * (opt.speedMul ?? 1) * (1 - clamp(depth / 1.3) * 0.6);
      const e = 0.6, sl = (ctx.heightAt(p.x + tx * e, p.z + tz * e) - ctx.heightAt(p.x, p.z)) / e; if (sl > 0) target *= clamp(1.15 - sl * 0.75, 0.12, 1); 
    } else this.mode = inp.sneak && !this.busy ? 'crouch' : 'idle';
    const k = 1 - Math.exp(-dt * (moving ? 9 : 12)); this.vx = lerp(this.vx, tx * target, k); this.vz = lerp(this.vz, tz * target, k); this.speed = Math.hypot(this.vx, this.vz);
    if (this.speed > 0.02) {
      const ox = p.x, oz = p.z, n = { x: p.x + this.vx * dt, z: p.z + this.vz * dt }; this.world.resolve(n, 0.32);
      const wl = this.onIce(n.x, n.z) ? null : this.waterLevel?.(n.x, n.z); if (wl != null && wl - ctx.heightAt(n.x, n.z) > 1.15) { n.x = ox; n.z = oz; this.vx = this.vz = 0; }
      const r = Math.hypot(n.x, n.z); if (r > PLAY_RADIUS) { n.x *= PLAY_RADIUS / r; n.z *= PLAY_RADIUS / r; this.edge = true; } else this.edge = false;
      p.x = n.x; p.z = n.z; const moved = Math.hypot(p.x - ox, p.z - oz); this.stepAcc += moved; const stride = this.mode === 'run' ? 1.35 : this.mode === 'sneak' ? 0.75 : 0.8;
      if (this.stepAcc > stride) { this.stepAcc = 0; this.onStep?.(this.surfaceAt(p.x, p.z), this.mode); }
    }
    if (inp.aim && opt.aiming) this.want = camYaw + Math.PI; else if (moving) this.want = Math.atan2(tx, tz);
    if (this.want != null) { this.yaw = angLerp(this.yaw, this.want, 1 - Math.exp(-dt * (opt.aiming ? 18 : 10))); if (!moving && !opt.aiming && Math.abs(Math.sin((this.yaw - this.want) / 2)) < 0.01) this.want = null; }
    this.fx = Math.sin(this.yaw); this.fz = Math.cos(this.yaw); const gy = this.onIce(p.x, p.z) ? this.waterLevel(p.x, p.z) : ctx.heightAt(p.x, p.z); this.y = lerp(this.y, gy, 1 - Math.exp(-dt * 22)); if (Math.abs(this.y - gy) > 0.5) this.y = gy + Math.sign(this.y - gy) * 0.5; p.y = this.y; this.sync();
    if (!this.busy) { if (opt.aiming) this.h.setAnim('aim', { speed: this.speed }); else if (this.speed > 0.25) this.h.setAnim(this.mode === 'run' && this.speed > 3.3 ? 'run' : this.mode === 'sneak' ? 'sneak' : 'walk', { speed: this.speed }); else this.h.setAnim(this.mode === 'crouch' ? 'sneak' : opt.idle || 'idle', { speed: 0 }); }
    const s = ctx.playerState; s.moving = this.speed < 0.2 ? 'idle' : this.mode === 'crouch' ? 'sneak' : this.mode; s.crouch = inp.sneak;
  }
  /** frozen lake edge carries the player; the thin middle does not (same rule as the ice shader) */
  onIce(x, z) { const k = this.ice?.() || 0; if (k < 0.5 || Math.hypot(x + 150, z - 150) > 72) return false; const w = this.waterLevel?.(x, z); return w != null && w - this.ctx.heightAt(x, z) < 1.7 * k; }
  surfaceAt(x, z) { if (this.depth > 0.05) return 'water'; if (this.ctx.env.snow > 0.45) return 'snow'; const m = groundMask(x, z); return m.rock > 0.5 ? 'stone' : m.shore > 0.45 ? 'gravel' : m.village > 0.45 ? 'earth' : 'grass'; }
}
