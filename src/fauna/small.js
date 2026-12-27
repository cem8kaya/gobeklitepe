// Small life around the player: a flock of songbirds, a covey of chukar partridges, hares, lizards on warm rocks, butterflies, bees and moths.
// Nothing here can be hunted; it is only seen and heard. Pure JS, no three.js (tests/fauna.test.mjs runs it in node). Drawn by smallview.js. Own work.
import { mulberry32, clamp, lerp, smoothstep } from '../core/rng.js';
const TAU = Math.PI * 2, wrap = (a) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
export const COUNT = { high: { songbird: 16, partridge: 7, hare: 3, lizard: 8, insect: 44 }, medium: { songbird: 12, partridge: 6, hare: 2, lizard: 6, insect: 28 }, low: { songbird: 8, partridge: 5, hare: 1, lizard: 4, insect: 14 } };
/** near: distance (m) at which they go up, by the way the player moves */
const FLOCK = {
  songbird: { near: { run: 14, walk: 6, sneak: 2.4, idle: 2.2 }, spread: 2.6, v: 9.5, climb: 4.2, alt: [4, 8.5], dist: [38, 66], turn: 2.6, flap: 11, scale: 0.165, gap: [5, 14], wary: 1.35 },
  partridge: { near: { run: 11, walk: 5.2, sneak: 2.0, idle: 1.6 }, spread: 1.5, v: 14, climb: 6.5, alt: [1.8, 3.2], dist: [42, 62], turn: 1.7, flap: 15, scale: 0.36, gap: [35, 80], wary: 1.7 },
};
const HARE = { run: 23, walk: 12, sneak: 5, idle: 6 };

export class SmallLife {
  /** bad(x,z): may nothing stand here? cover(x,z), flowers(x,z): 0..1 ; sites: () => [{x,z,r}] rocks for the lizards ; surface(x,z): height of the rock or ground there */
  constructor({ seed = 1, quality = 'high', heightAt, bad, cover, flowers, sites = () => [], surface = heightAt, emit = () => {} }) {
    Object.assign(this, { heightAt, bad, cover, flowers, surface, emit, sitesOf: sites }); this.rng = mulberry32(seed + 8800); this.n = COUNT[quality] || COUNT.high; this.time = 0; this.slow = 0; this.ax = 0; this.az = 1;
    const bird = (kind) => () => ({ kind, x: 0, y: 0, z: 0, yaw: 0, v: 0, vy: 0, air: 0, fly: 0, flap: this.rng(), flapA: 0, bank: 0, pitch: 0, head: 0, seed: this.rng(), delay: 0, t: this.rng() * 2, hop: 0, tx: 0, tz: 0, alt: 0, bend: 0, up: false, land: false });
    this.flocks = ['songbird', 'partridge'].map((kind) => ({ kind, S: FLOCK[kind], mode: 'away', t: 1 + this.rng() * 3, x: 0, z: 0, birds: Array.from({ length: this.n[kind] }, bird(kind)) }));
    this.hares = Array.from({ length: this.n.hare }, () => ({ x: 0, y: 0, z: 0, yaw: 0, want: 0, v: 0, on: false, state: 'form', t: this.rng() * 4, phase: 0, air: 0, sit: 0, ear: 0, gallop: 0, turn: 0, seed: this.rng(), pitch: 0 }));
    this.lizards = Array.from({ length: this.n.lizard }, () => ({ on: false, site: null, path: new Float32Array(18), s: 0, x: 0, y: 0, z: 0, yaw: 0, state: 'gone', t: 0, phase: 0, run: 0, bob: 0, seed: this.rng(), pitch: 0, shown: 0 }));
    this.insects = Array.from({ length: this.n.insect }, (_, i) => ({ kind: '', on: false, x: 0, y: 0, z: 0, yaw: 0, flap: this.rng() * TAU, fold: 0, tx: 0, ty: 0, tz: 0, t: 0, sit: 0, i, seed: this.rng(), size: 1, show: 0, vx: 0, vy: 0, vz: 0 })); this.moths = 0;
  }
  /** a legal spot between r0 and r1 from the player, inside `cone` radians around the way the player is heading */
  spot(P, r0, r1, cone, ok) { for (let k = 0; k < 14; k++) { const a = Math.atan2(this.ax, this.az) + (this.rng() - 0.5) * cone, d = lerp(r0, r1, this.rng()), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (!this.bad(x, z) && ok(x, z)) { SP.x = x; SP.z = z; return SP; } } return null; }

  update(dt, P, env, fires) {
    if (dt <= 0) return; dt = Math.min(dt, 0.1); this.time += dt; this.slow -= dt; const tick = this.slow <= 0; if (tick) this.slow = 0.4; const l = Math.hypot(P.fx, P.fz) || 1; this.ax = P.fx / l; this.az = P.fz / l;
    for (const F of this.flocks) this._flock(F, dt, P, env);
    for (const h of this.hares) this._hare(h, dt, P, env);
    this._lizards(dt, P, env, tick); this._insects(dt, P, env, fires, tick);
  }

  // ---------------------------------------------------------------- birds
  _flock(F, dt, P, env) {
    const S = F.S, r = this.rng; F.t -= dt; const d = Math.hypot(F.x - P.x, F.z - P.z);
    if (F.mode === 'away') { const quiet = F.kind === 'songbird' ? env.night > 0.5 || env.rain > 0.5 || env.storm > 0.4 : env.storm > 0.6; if (F.t > 0 || quiet) return; const q = this.spot(P, 27, 44, 2.2, (x, z) => this.cover(x, z) > 0.4); if (!q) { F.t = 1.5; return; }
      F.x = q.x; F.z = q.z; F.mode = 'ground'; for (const b of F.birds) { const a = r() * TAU, R = S.spread * Math.sqrt(r()) * 1.3; b.x = F.x + Math.cos(a) * R; b.z = F.z + Math.sin(a) * R; b.y = this.heightAt(b.x, b.z); b.yaw = r() * TAU - Math.PI; b.v = b.air = b.fly = b.bank = b.pitch = b.flapA = 0; b.t = r() * 2; b.up = b.land = false; } return; }
    if (F.mode === 'ground') {
      if (d > 85) { F.mode = 'away'; F.t = lerp(S.gap[0], S.gap[1], r()); return; }
      const reach = S.near[P.moving] ?? S.near.walk, wary = d < reach * S.wary + 2; for (const b of F.birds) this._forage(b, dt, wary, P); if (d < reach) this.flush(F, P.x, P.z); return; }
    let up = 0; for (const b of F.birds) { if (!b.up) { b.delay -= dt; if (b.delay <= 0) { b.up = true; b.air = 0.02; } else { this._forage(b, dt, true, P); up++; } continue; } if (b.air > 0) { up++; this._fly(b, S, dt); } else this._forage(b, dt, false, P); }
    if (!up) { F.mode = 'ground'; F.x = F.tx; F.z = F.tz; }
  }
  /** the whole flock goes up, away from (x, z) */
  flush(F, x, z) {
    const r = this.rng, S = F.S, base = Math.atan2(F.x - x, F.z - z); let best = null; for (let k = 0; k < 16 && !best; k++) { const a = base + (r() - 0.5) * (0.8 + k * 0.2), d = lerp(S.dist[0], S.dist[1], r()), tx = F.x + Math.sin(a) * d, tz = F.z + Math.cos(a) * d; if (!this.bad(tx, tz)) best = [tx, tz]; } if (!best) best = [F.x + Math.sin(base) * 30, F.z + Math.cos(base) * 30];
    F.mode = 'air'; F.tx = best[0]; F.tz = best[1]; const swing = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7); for (const b of F.birds) { const near = Math.hypot(b.x - x, b.z - z); b.up = false; b.land = false; b.delay = Math.max(0, (near - Math.hypot(F.x - x, F.z - z)) * 0.07 + 0.1) + r() * (F.kind === 'songbird' ? 0.4 : 0.75); b.tx = F.tx + (r() - 0.5) * S.spread * 2.4; b.tz = F.tz + (r() - 0.5) * S.spread * 2.4; b.alt = lerp(S.alt[0], S.alt[1], r()); b.bend = swing + (r() - 0.5) * 0.5; b.age = 0; b.vy = 0; b.wantYaw = Math.atan2(b.x - x, b.z - z) + (r() - 0.5) * 0.9; }
    this.emit('fauna:call', { species: F.kind, x: F.x, z: F.z, kind: 'takeoff', n: F.birds.length });
  }
  /** on the ground: hop or walk, peck, look up */
  _forage(b, dt, wary, P) {
    const r = this.rng, big = b.kind === 'partridge', e = 1 - Math.exp(-dt * 9); b.t -= dt; b.fly = Math.max(0, b.fly - dt * 5); b.flapA = 0; b.bank = 0;
    if (b.hop > 0) { b.hop -= dt; const v = big ? (wary ? 2.2 : 0.5) : 1.1; b.x += Math.sin(b.yaw) * v * dt; b.z += Math.cos(b.yaw) * v * dt; b.y = this.heightAt(b.x, b.z); b.lift = big ? 0 : Math.max(0, Math.sin((b.hop / 0.16) * Math.PI)) * 0.035; b.flap = (b.flap + dt * 3) % 1; if (b.hop <= 0) b.lift = 0; }
    else if (b.t <= 0) { b.t = wary ? 0.35 + r() * 0.6 : 0.25 + r() * 1.5; const q = r(); if (wary && big) { b.yaw = Math.atan2(b.x - P.x, b.z - P.z) + (r() - 0.5) * 0.9; b.hop = 0.5; } else if (q < 0.45) { b.yaw = wrap(b.yaw + (r() - 0.5) * 1.8); b.hop = big ? 0.6 : 0.16; } b.peck = !wary && q > 0.4 ? 1 : 0; }
    b.head = lerp(b.head, b.peck && !(b.hop > 0) ? 1 : 0, e); b.pitch = b.head * 0.55 - (wary ? 0.18 : 0);
  }
  _fly(b, S, dt) {
    const e = (k) => 1 - Math.exp(-dt * k), dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz), part = b.kind === 'partridge'; b.age += dt; if (!b.land && d < 13) b.land = true; b.fly = Math.min(1, b.fly + dt * 7);
    const want = b.age < 0.5 ? b.wantYaw : Math.atan2(dx, dz) + (b.land ? 0 : b.bend * smoothstep(50, 12, b.age * S.v) * Math.min(1, d / 30)), turn = clamp(wrap(want - b.yaw) * 3, -S.turn, S.turn) * (b.land && d < 6 ? 2 : 1); b.yaw = wrap(b.yaw + turn * dt); b.bank = lerp(b.bank, clamp(-turn * 0.4, -0.8, 0.8), e(6));
    const vT = b.land ? Math.max(2.2, Math.min(S.v, d * 1.1)) : S.v; b.v += clamp(vT - b.v, -14 * dt, (part ? 26 : 16) * dt);
    // songbirds bound along: a burst of beats, then closed wings ; partridges whirr up and sail down on bowed wings
    const beat = part ? b.age < 1.5 || (b.age * 0.8 + b.seed) % 1 < 0.3 || b.land && d < 5 : (b.age * 1.5 + b.seed * 3) % 1 < 0.68 || b.age < 1.1 || b.land; b.flapA = lerp(b.flapA, beat ? 1 : 0, e(16)); b.flap = (b.flap + dt * S.flap * (0.9 + b.seed * 0.2)) % 1;
    const alt = b.land ? Math.min(b.alt, Math.max(0, d - 0.8) * 0.4) : b.alt + (part ? 0 : Math.sin(b.age * 4.2 + b.seed * 9) * 0.45), vy = clamp((alt - b.air) * 2.4, -4, S.climb); b.vy = lerp(b.vy, vy, e(b.age < 0.6 ? 14 : 5)); const g = this.heightAt(b.x, b.z); b.y = b.y0 === undefined || b.age <= dt * 1.5 ? g : lerp(b.y0, g, e(b.air < 1 ? 14 : 4)); b.y0 = b.y; b.air += b.vy * dt; b.x += Math.sin(b.yaw) * b.v * dt; b.z += Math.cos(b.yaw) * b.v * dt;
    b.pitch = lerp(b.pitch, clamp(-b.vy * 0.11, -0.75, 0.35) - (b.land && d < 3 ? 0.5 : 0), e(8)); b.head = lerp(b.head, 0, e(8)); if (b.age > 0.6 && (b.air <= 0.03 || b.land && d < 0.7 && b.air < 0.5) || b.age > 22) { b.air = 0; b.v = 0; b.vy = 0; b.t = 0.6; b.hop = part ? 0.7 : 0; b.peck = 0; b.y = this.heightAt(b.x, b.z); b.land = false; }
  }

  // ---------------------------------------------------------------- hares: flat in the form by day, feeding at dusk and night ; they wait, then run zigzag
  _hare(h, dt, P, env) {
    const r = this.rng, e = (k) => 1 - Math.exp(-dt * k), d = Math.hypot(h.x - P.x, h.z - P.z), dim = env.night > 0.25 || env.hour < env.rise + 1 || env.hour > env.set - 1.2; h.t -= dt;
    if (!h.on) { if (h.t > 0) return; const q = this.spot(P, 46, 95, 4.4, (x, z) => this.cover(x, z) > 0.15); if (!q) { h.t = 2; return; } h.on = true; h.x = q.x; h.z = q.z; h.yaw = h.want = r() * TAU - Math.PI; h.state = dim ? 'feed' : 'form'; h.t = 3 + r() * 6; h.v = 0; h.y = this.heightAt(h.x, h.z); return; }
    if (d > 150) { h.on = false; h.t = 4 + r() * 10; return; }
    const reach = (HARE[P.moving] ?? HARE.walk) * (h.state === 'form' ? 0.62 : 1), scared = d < reach; let wantV = 0;
    if (scared && h.state !== 'run') { h.state = 'run'; h.t = 5 + r() * 2; h.zig = 0; h.side = r() < 0.5 ? -1 : 1; h.want = h.yaw = Math.abs(wrap(h.yaw - Math.atan2(h.x - P.x, h.z - P.z))) > 1.4 ? Math.atan2(h.x - P.x, h.z - P.z) : h.yaw; }
    if (h.state === 'run') { wantV = 12.5; h.zig -= dt; if (h.zig <= 0) { h.zig = 0.45 + r() * 0.55; h.side = -h.side; h.want = this._way(h, Math.atan2(h.x - P.x, h.z - P.z) + h.side * (0.35 + r() * 0.7)); } if (h.t <= 0 && d > 42 || d > 75) { h.state = 'alert'; h.t = 4 + r() * 5; } }
    else if (h.state === 'alert') { h.want = Math.atan2(P.x - h.x, P.z - h.z) + 0.9; if (h.t <= 0 && d > reach * 1.7) { h.state = 'feed'; h.t = 3 + r() * 5; } }
    else { if (d < reach * 1.9) { if (h.state === 'feed') { h.state = 'alert'; h.t = 3; } } else if (h.t <= 0) { if (h.state === 'step') { h.state = 'feed'; h.t = 2.5 + r() * 6; } else if (dim || r() < 0.3) { h.state = 'step'; h.t = 0.7 + r() * 1.2; h.want = h.yaw + (r() - 0.5) * 1.8; if (this.bad(h.x + Math.sin(h.want) * 3, h.z + Math.cos(h.want) * 3)) h.want += Math.PI; } else { h.state = 'form'; h.t = 12 + r() * 20; } } if (h.state === 'step') wantV = 1.1; }
    h.v += clamp(wantV - h.v, -20 * dt, 24 * dt); const turn = clamp(wrap(h.want - h.yaw) * 7, -5.5, 5.5) * (h.v > 0.2 ? 1 : h.state === 'alert' ? 0.3 : 0); h.yaw = wrap(h.yaw + turn * dt); h.turn = lerp(h.turn, turn, e(8));
    if (h.v > 0.02) { const x = h.x + Math.sin(h.yaw) * h.v * dt, z = h.z + Math.cos(h.yaw) * h.v * dt; if (!this.bad(x, z)) { h.x = x; h.z = z; } else { h.want = this._way(h, h.yaw); h.yaw = wrap(h.yaw + clamp(wrap(h.want - h.yaw), -0.5, 0.5)); h.zig = 0.8; } h.phase = (h.phase + dt * (h.v > 4 ? 3.3 : 1.9 * Math.min(1, h.v))) % 1; }
    const run = h.v > 4 ? 1 : h.v > 0.1 ? 0.45 : 0; h.gallop = lerp(h.gallop, run, e(12)); h.air = Math.max(0, Math.sin(h.phase * TAU)) * 0.2 * h.gallop * h.gallop; h.sit = lerp(h.sit, h.state === 'alert' ? 1 : h.state === 'form' ? -0.7 : h.state === 'run' ? 0 : -0.3, e(6)); h.ear = lerp(h.ear, h.state === 'alert' ? 0 : h.state === 'form' ? 1 : h.state === 'run' ? 0.85 : 0.35, e(7)); h.y = this.heightAt(h.x, h.z); const s = 0.3; h.pitch = Math.atan2(this.heightAt(h.x - Math.sin(h.yaw) * s, h.z - Math.cos(h.yaw) * s) - this.heightAt(h.x + Math.sin(h.yaw) * s, h.z + Math.cos(h.yaw) * s), 2 * s);
  }

  /** the open heading closest to `yaw`: feels for forbidden ground 3, 8 and 16 m ahead */
  _way(h, yaw) { let best = yaw, bc = 1e9; for (let i = 0; i < 16; i++) { const o = ((i + 1) >> 1) * (i & 1 ? h.side || 1 : -(h.side || 1)) * 0.4, q = yaw + o, s = Math.sin(q), c = Math.cos(q), cost = Math.abs(o) * 0.4 + (this.bad(h.x + s * 3, h.z + c * 3) ? 4 : 0) + (this.bad(h.x + s * 8, h.z + c * 8) ? 2 : 0) + (this.bad(h.x + s * 16, h.z + c * 16) ? 1 : 0); if (cost < bc) { bc = cost; best = q; } } return best; }

  // ---------------------------------------------------------------- lizards: bask on rocks when it is warm, slip over the edge when someone comes
  _lizards(dt, P, env, tick) {
    const r = this.rng, warm = env.season === 'winter' ? 0 : smoothstep(17, 24, env.temp) * (1 - env.night) * (1 - clamp(env.rain * 2));
    if (tick) for (const l of this.lizards) { if (l.site) { if (Math.hypot(l.site.x - P.x, l.site.z - P.z) > 34 || warm < 0.1) { l.site.used = false; l.site = null; l.on = false; } continue; } if (warm < 0.3) continue; for (const s of this.sitesOf(P.x, P.z)) { if (s.used) continue; const d = Math.hypot(s.x - P.x, s.z - P.z); if (d > 28 || d < 6) continue; if (this._path(l, s)) { s.used = true; l.site = s; l.on = true; l.state = 'bask'; l.s = 0; l.t = 2 + r() * 6; l.shown = 0; break; } } }
    for (const l of this.lizards) { if (!l.on) continue; const d = Math.hypot(l.x - P.x, l.z - P.z), near = P.moving === 'run' ? 6 : P.moving === 'walk' ? 3.6 : 1.8; l.t -= dt; l.run = 0;
      if (l.state === 'bask') { l.shown = Math.min(1, l.shown + dt * 3); l.bob = Math.max(0, Math.sin(this.time * 7 + l.seed * 20)) * smoothstep(0.75, 0.9, Math.sin(this.time * 0.6 + l.seed * 40)); if (d < near) { l.state = 'flee'; l.bob = 0; } }
      else if (l.state === 'flee') { l.s += dt * 1.9; l.run = 1; if (l.s >= 1) { l.s = 1; l.state = 'hid'; l.t = 10 + r() * 16; } }
      else if (l.state === 'hid') { l.shown = Math.max(0, l.shown - dt * 9); if (l.t <= 0 && Math.hypot(l.path[0] - P.x, l.path[2] - P.z) > 7.5) l.state = 'back'; }
      else if (l.state === 'back') { l.shown = Math.min(1, l.shown + dt * 5); const go = Math.sin(this.time * 2.2 + l.seed * 9) > 0; if (go) { l.s -= dt * 0.7; l.run = 0.6; } if (d < near) l.state = 'flee'; else if (l.s <= 0) { l.s = 0; l.state = 'bask'; } }
      this._along(l); l.phase = (l.phase + dt * 7 * l.run) % 1; }
  }
  /** six points from the top of the rock over its rim down to the ground */
  _path(l, s) { const a0 = this.rng() * TAU, R = s.r; for (let q = 0; q < 6; q++) { const a = a0 + q * 1.05, c = Math.cos(a), n = Math.sin(a), top = this.surface(s.x + c * R * 0.15, s.z + n * R * 0.15), g = this.heightAt(s.x, s.z); if (top - g < 0.12) return false; let ok = true, py = top; for (let i = 0; i < 6; i++) { const d = R * (0.15 + i * 0.24), x = s.x + c * d, z = s.z + n * d, y = this.surface(x, z); l.path[i * 3] = x; l.path[i * 3 + 1] = y; l.path[i * 3 + 2] = z; if (i && i < 3 && Math.abs(y - py) > 0.22) ok = false; py = y; } if (ok) return true; } return false; }
  _along(l) { const f = clamp(l.s) * 5, i = Math.min(4, Math.floor(f)), t = f - i, p = l.path, a = i * 3, b = a + 3; l.x = lerp(p[a], p[b], t); l.y = lerp(p[a + 1], p[b + 1], t); l.z = lerp(p[a + 2], p[b + 2], t); const s = l.state === 'back' ? -1 : 1, dx = (p[b] - p[a]) * s, dz = (p[b + 2] - p[a + 2]) * s; l.yaw = Math.atan2(dx, dz); l.pitch = -Math.atan2((p[b + 1] - p[a + 1]) * s, Math.hypot(dx, dz)); }

  // ---------------------------------------------------------------- butterflies and bees on spring flowers by day, moths around burning fires at night
  _insects(dt, P, env, fires, tick) {
    const r = this.rng, day = (1 - env.night) * (1 - clamp(env.rain * 3)) * (1 - clamp(env.storm * 2)) * smoothstep(11, 16, env.temp) * smoothstep(9, 5, Math.hypot(env.wind.x, env.wind.y)), bloom = env.season === 'spring' ? 1 : env.season === 'winter' ? 0 : 0.2, dark = smoothstep(0.35, 0.7, env.night) * smoothstep(6, 11, env.temp) * (1 - clamp(env.rain * 2));
    if (tick) { let a = null, b = null, da = 32, db = 32; if (dark > 0.1 && fires) for (const f of fires) { if (!f.lit) continue; const d = Math.hypot(f.x - P.x, f.z - P.z); if (d < da) { b = a; db = da; a = f; da = d; } else if (d < db) { b = f; db = d; } } this.fa = a; this.fb = b; this.moths = a ? Math.round((b ? 1 : 0.6) * dark * Math.min(22, this.insects.length * 0.6)) : 0; }
    const N = this.insects.length, flowers = Math.round(N * day * bloom);
    for (const q of this.insects) { const moth = q.i < this.moths, kind = moth ? 'moth' : N - 1 - q.i < flowers ? (q.i % 5 < 2 ? 'bee' : 'butterfly') : '';
      if (kind !== q.kind) { q.show = Math.max(0, q.show - dt * 2); if (q.show > 0) continue; q.kind = kind; q.on = false; } if (!kind) continue;
      if (moth) { const f = q.i % 3 === 2 && this.fb ? this.fb : this.fa; if (!f) { q.on = false; continue; } if (!q.on) { q.on = true; q.show = 0; q.size = 0.032 + q.seed * 0.02; } q.show = Math.min(1, q.show + dt); const T = this.time * (1.5 + q.seed) + q.seed * 60, R = 0.45 + 0.75 * (0.5 + 0.5 * Math.sin(T * 0.37)) + 0.2 * Math.sin(T * 2.3), x = f.x + Math.cos(T * 1.3) * R, z = f.z + Math.sin(T * 1.3 + Math.sin(T * 0.8)) * R; q.yaw = Math.atan2(x - q.x, z - q.z); q.x = x; q.z = z; q.y = this.heightAt(f.x, f.z) + 0.75 + 0.5 * Math.sin(T * 0.9 + q.seed * 9) + 0.16 * Math.sin(T * 5.1); q.flap += dt * 75; q.fold = 0; continue; }
      const bee = kind === 'bee', far = Math.hypot(q.x - P.x, q.z - P.z);
      if (!q.on || far > 19) { if (q.on && q.show > 0) { q.show = Math.max(0, q.show - dt * 2); continue; } if (r() > dt * 5) continue; const a = r() * TAU, d = 3 + r() * 13, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (this.flowers(x, z) < 0.35) { q.on = false; continue; } q.on = true; q.show = 0; q.x = q.tx = x; q.z = q.tz = z; q.y = q.ty = this.heightAt(x, z) + 0.5; q.vx = q.vy = q.vz = 0; q.sit = 0; q.t = 0; q.size = bee ? 0.02 : 0.05 + q.seed * 0.03; }
      q.show = Math.min(1, q.show + dt * 2); const near = Math.hypot(q.x - P.x, q.z - P.z) < 1.4;
      if (q.sit > 0 && !near) { q.sit -= dt; q.fold = lerp(q.fold, bee ? 0.8 : 0.55 + 0.45 * Math.sin(this.time * 1.7 + q.seed * 20), 1 - Math.exp(-dt * 6)); continue; }
      q.fold = 0; q.t -= dt; const dx = q.tx - q.x, dy = q.ty - q.y, dz = q.tz - q.z, D = Math.hypot(dx, dy, dz);
      if (q.t <= 0 || D < 0.06) { if (D < 0.06 && !near && r() < 0.8) q.sit = bee ? 0.6 + r() * 2 : 1 + r() * 5; let x = q.x, z = q.z; for (let k = 0; k < 5; k++) { const a = r() * TAU, d = (bee ? 0.4 : 0.8) + r() * (bee ? 1.6 : 3.6); x = q.x + Math.cos(a) * d; z = q.z + Math.sin(a) * d; if (this.flowers(x, z) > 0.3) break; } q.tx = x; q.tz = z; q.ty = this.heightAt(x, z) + 0.22 + q.seed * 0.1; q.t = 6; }
      const v = bee ? 1.6 : 1.1, k = Math.min(1, D * 3), w = bee ? 0.6 : 1.5 * k, T = this.time * (bee ? 5 : 3.4) + q.seed * 50, m = 1 - Math.exp(-dt * 5); q.vx = lerp(q.vx, dx / (D || 1) * v * k + Math.sin(T * 1.3) * w + (near ? (q.x - P.x) * 2 : 0), m); q.vz = lerp(q.vz, dz / (D || 1) * v * k + Math.cos(T * 1.7) * w + (near ? (q.z - P.z) * 2 : 0), m); q.vy = lerp(q.vy, dy / (D || 1) * v * k + Math.sin(T * 2.9) * w * 0.8 + (D > 0.8 ? 0.35 : 0), m); q.x += q.vx * dt; q.z += q.vz * dt; q.y = Math.max(this.heightAt(q.x, q.z) + 0.12, q.y + q.vy * dt); q.yaw += clamp(wrap(Math.atan2(q.vx, q.vz) - q.yaw), -9 * dt, 9 * dt); q.flap += dt * (bee ? 160 : 58 + 16 * Math.sin(T)); }
  }
}
const SP = { x: 0, z: 0 };
