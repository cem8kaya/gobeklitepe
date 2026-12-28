// Keyboard, mouse, pointer lock and touch -> one plain state object.
export class Input {
  constructor(canvas) {
    this.c = canvas; this.keys = new Set(); this.pressed = new Set(); this.dx = 0; this.dy = 0; this.wheel = 0; this.aim = false; this.fire = false; this.enabled = false; this.locked = false; this.sens = 1; this.invert = false; this.drag = false; this.touch = null; this.tap = false; this.off();
    addEventListener('keydown', (e) => { if (e.repeat) return; if (!this.enabled) return; const t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return; this.keys.add(e.code); this.pressed.add(e.code); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.clear());
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === canvas; if (was && !this.locked && this.enabled && !this.releasing) this.onUnlock?.(); this.releasing = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault()); canvas.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    canvas.addEventListener('mousedown', (e) => { if (!this.enabled) return; if (!this.locked && !this.noLock) { this.lock(); if (e.button === 0) { this.drag = true; return; } } if (e.button === 0) { if (this.locked || this.aim) this.fire = true; else this.drag = true; } if (e.button === 2) this.aim = true; });
    addEventListener('mouseup', (e) => { if (e.button === 0) { this.fire = false; this.drag = false; } if (e.button === 2) this.aim = false; });
    addEventListener('mousemove', (e) => { if (!this.enabled) return; if (this.locked || this.drag || (this.aim && !this.locked)) { this.dx += Math.max(-120, Math.min(120, e.movementX)); this.dy += Math.max(-120, Math.min(120, e.movementY)); } });
    canvas.addEventListener('wheel', (e) => { if (this.enabled) { this.wheel += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false });
  }
  lock() { try { const p = this.c.requestPointerLock?.(); p?.catch?.(() => { this.noLock = true; }); } catch { this.noLock = true; } }
  unlock() { if (this.locked) { this.releasing = true; document.exitPointerLock?.(); } }
  clear() { this.keys.clear(); this.pressed.clear(); this.aim = this.fire = this.drag = false; this.dx = this.dy = this.wheel = 0; this.off(); }
  /** pressing once instead of holding: what is switched on */
  off() { this.on = { interact: false, run: false, sneak: false }; this.was = { interact: false, run: false, sneak: false }; }
  setEnabled(b) { if (this.enabled === b) return; this.enabled = b; this.clear(); }
  down(...c) { return c.some((k) => this.keys.has(k)); }
  hit(...c) { return c.some((k) => this.pressed.has(k)); }
  /** movement vector, look delta and buttons for this frame */
  read(out) {
    const t = this.touch; let x = 0, y = 0;
    if (this.enabled) { if (this.down('KeyW', 'ArrowUp')) y += 1; if (this.down('KeyS', 'ArrowDown')) y -= 1; if (this.down('KeyD', 'ArrowRight')) x += 1; if (this.down('KeyA', 'ArrowLeft')) x -= 1; }
    out.lookX = this.dx * 0.0023 * this.sens; out.lookY = this.dy * 0.0021 * this.sens * (this.invert ? -1 : 1);
    out.run = this.down('ShiftLeft', 'ShiftRight'); out.sneak = this.down('KeyC', 'ControlLeft'); out.interact = this.down('KeyE'); out.aim = this.aim; out.fire = this.fire; out.wheel = this.wheel;
    if (t && this.enabled) { x += t.x || 0; y += -(t.y || 0); out.run ||= !!t.run; out.sneak ||= !!t.sneak; out.interact ||= !!t.interact; out.aim ||= !!t.aim; out.fire ||= !!t.fire; out.lookX += (t.lookDX || 0) * 0.005 * this.sens; out.lookY += (t.lookDY || 0) * 0.0045 * this.sens; t.lookDX = t.lookDY = 0; }
    if (this.tap) { const O = this.on, W = this.was, keys = { interact: out.interact, run: this.down('ShiftLeft', 'ShiftRight'), sneak: this.down('KeyC', 'ControlLeft') }; for (const k in keys) { if (keys[k] && !W[k]) { O[k] = !O[k]; if (O[k] && k === 'run') O.sneak = false; if (O[k] && k === 'sneak') O.run = false; } W[k] = keys[k]; } if (x || y) O.interact = false; out.interact = O.interact; out.run = O.run || !!t?.run; out.sneak = O.sneak || !!t?.sneak; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } out.x = x; out.y = y; this.dx = this.dy = this.wheel = 0; return out;
  }
  endFrame() { this.pressed.clear(); }
}
