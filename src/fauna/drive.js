// The drive hunt at the stone trap (KITE): a gazelle herd, people who push, two low walls, a gate and a walled enclosure.
// Pure JS, no three.js (tests/fauna.test.mjs). Works in kite coordinates: a = metres in front of the gate along the axis, l = metres sideways. Own work.
import { KITE } from '../world/layout.js';
import { clamp, lerp, smoothstep as ss } from '../core/rng.js';
const K = KITE, C = Math.cos(K.dir), S = Math.sin(K.dir), CH = Math.cos(K.half), SH = Math.sin(K.half), TH = SH / CH, G2 = K.gateHalf, R = K.r, TAU = Math.PI * 2, { hypot, atan2, sin, cos, abs, max, min, exp } = Math;
export const MOUTH = K.arm * CH, PEN_A = (K.cx - K.x) * C + (K.cz - K.z) * S;
export const toKite = (x, z, o = {}) => { const dx = x - K.x, dz = z - K.z; o.a = dx * C + dz * S; o.l = -dx * S + dz * C; return o; };
export const fromKite = (a, l, o = {}) => { o.x = K.x + a * C - l * S; o.z = K.z + a * S + l * C; return o; };
/** half the width between the arms, a metres in front of the gate */
export const halfWidth = (a) => G2 + max(0, a) * TH;
export const inPen = (a, l) => hypot(a - PEN_A, l) < R;
const wrap = (a) => atan2(sin(a), cos(a)), yawOf = (da, dl) => atan2(da * C - dl * S, da * S + dl * C);
// walls: arms and the short posts between gate and ring: [a, l, ua, ul, length]
const WALLS = []; for (const s of [-1, 1]) WALLS.push([0, s * G2, CH, s * SH, K.arm], [0, s * G2, -1, 0, 1.4]);
const O = { a: 0, l: 0 }, Q = { x: 0, z: 0 };
/** keeps somebody who walks from (a0,l0) to (a1,l1) on the same side of every wall. shut: the gate is closed for them ; over: jumping over an arm */
export function kiteSlide(a0, l0, a1, l1, pad = 0.45, shut = false, over = false) {
  O.a = a1; O.l = l1; const d0 = hypot(a0 - PEN_A, l0); for (let k = 0; k < 2; k++) {
    const da = O.a - PEN_A, d = hypot(da, O.l); if (abs(d - R) < pad + 1.5 || (d0 < R) !== (d < R)) { const gate = !shut && da > 0 && abs(O.l) < G2 && abs(l0) < G2 + 0.4; if (!gate) { const w = d0 < R ? min(d, R - pad) : max(d, R + pad); if (w !== d) { O.a = PEN_A + da / (d || 1) * w; O.l = O.l / (d || 1) * w; } } }
    if (!over) for (const [pa, pl, ua, ul, L] of WALLS) { const xa = O.a - pa, xl = O.l - pl, t = xa * ua + xl * ul; if (t < 0 || t > L) continue; const sd = ua * xl - ul * xa, side = ua * (l0 - pl) - ul * (a0 - pa) < 0 ? -1 : 1; if (sd * side < pad) { const m = pad * side - sd; O.a -= ul * m; O.l += ua * m; } }
  } return O;
}
/** metres to the nearest arm and its inward normal: {d, na, nl, t} ; sign follows the side of (a, l) */
const NW = { d: 99, na: 0, nl: 0 };
function nearArm(a, l) { NW.d = 99; for (let i = 0; i < 4; i += 2) { const [pa, pl, ua, ul, L] = WALLS[i], xa = a - pa, xl = l - pl, t = xa * ua + xl * ul; if (t < -0.5 || t > L + 1) continue; const sd = ua * xl - ul * xa, s = sd < 0 ? -1 : 1; if (sd * s < NW.d) { NW.d = sd * s; NW.na = -ul * s; NW.nl = ua * s; } } return NW; }

/** how fast a gazelle goes with somebody at distance d: walks off, trots, bolts */
const PACE = [[4.5, 11.5], [8, 8.4], [11, 6], [14, 4.7], [18, 3.6], [24, 2.3], [30, 1.2], [34, 0]];
const pace = (d) => { if (d <= PACE[0][0]) return PACE[0][1]; for (let i = 1; i < PACE.length; i++) if (d < PACE[i][0]) { const p = PACE[i - 1], q = PACE[i]; return lerp(p[1], q[1], (d - p[0]) / (q[0] - p[0])); } return 0; };
const REACH = { run: 34, walk: 31, sneak: 21, idle: 18 };
export const DRIVE_RULES = { close: 5, fast: 11, hole: 0.42, try: 0.11, gap: 1.0, leak: 0.4, gate: 0.24, lost: 58 };

export class Drive {
  /** animals: the members of the driven herd (already detached from their groups) */
  constructor(sim, animals, { seconds = 95, a = MOUTH + 32, l = 0 } = {}) {
    Object.assign(this, { drive: true, sim, sp: 'gazelle', S: animals[0].S, members: animals, mode: 'graze', alive: animals.length, total: animals.length, inside: 0, over: false, seconds, left: seconds, t: 0, acc: 0, leakT: 0, still: 0, quiet: 0, phase: 'graze', people: [], pp: 0, pa: 0, callT: 0, spin: sim.rng() < 0.5 ? -1 : 1, a, l, da: -1, dl: 0, near: 0, cx: 0, cz: 0, x: 0, z: 0 });
    const c = fromKite(a, l), r = sim.rng, yaw = r() * TAU; this.x = this.cx = c.x; this.z = this.cz = c.z;
    animals.forEach((m, i) => { const q = i * 2.4 + r() * 0.5, d = 2.1 * Math.sqrt(i + 0.4), p = fromKite(a + cos(q) * d, l + sin(q) * d); m.x = m.tx = p.x; m.z = m.tz = p.z; m.y = sim.heightAt(m.x, m.z); m.yaw = m.wantYaw = wrap(yaw + (r() - 0.5) * 2.4); m.v = m.wantV = 0; m.state = 'graze'; m.st = 1 + r() * 6; m.aware = 0; m.stot = 0; m.leapT = 0; m.delay = 0; m.fade = 0; m.acc = 0; Object.assign(m.p, { graze: r() < 0.7 ? 1 : 0, lie: 0, sleep: 0, alert: 0, stot: 0 }); m.dr = { in: false, lost: false, on: false, bolt: 0, boltYaw: 0, stress: 0, over: 0, tin: 0, out: 0, nerve: 0.65 + r() * 0.8 }; sim._sync(m); });
  }
  /** where the player should begin: about 30 m behind the herd, looking at it */
  start() { const side = this.spin * 6, p = fromKite(this.a + 30, this.l + side); return { x: p.x, z: p.z, yaw: atan2(this.x - p.x, this.z - p.z) }; }
  state(o) { o.inside = this.inside; o.total = this.total; o.over = this.over; o.left = max(0, this.left); o.x = this.x; o.z = this.z; o.dirX = this.da * C - this.dl * S; o.dirZ = this.da * S + this.dl * C; o.phase = this.over ? 'end' : this.phase; o.player = this.pa > 0.5 ? this.pp / this.pa : 0; return o; }
  /** keep an animal out of the walls (called from FaunaSim.move) */
  slide(m, n) { const p = toKite(m.x, m.z, P0), q = toKite(n.x, n.z, P1), D = m.dr; if (p.a > MOUTH + 6 || p.a < PEN_A - R - 6) { if (this.sim.world.resolve) this.sim.world.resolve(n, m.S.r); return; } const near = nearArm(q.a, q.l).d; const o = kiteSlide(p.a, p.l, q.a, q.l, 0.5, D.in ? !this.release : this.over, D.over > 0); fromKite(o.a, o.l, Q); n.x = Q.x; n.z = Q.z; if (near > 3 && !inPen(o.a, o.l)) this.sim.world.resolve(n, m.S.r); }
  _people(dt) { const s = this.sim, P = s.player, L = this.people; let n = 0; const put = (x, z, reach, k, player) => { const q = L[n] || (L[n] = { x, z, v: 0, a: 0, l: 0 }); n++; if (q.player !== player || hypot(x - q.x, z - q.z) > 4) { q.x = x; q.z = z; q.v = 0; } const v = dt > 0 ? hypot(x - q.x, z - q.z) / dt : 0; q.v = lerp(q.v, v, 1 - exp(-dt * 5)); q.x = x; q.z = z; q.reach = reach; q.k = k; q.player = player; toKite(x, z, q); }; put(P.x, P.z, REACH[P.moving] ?? 31, 1, true); for (const b of s.beaters) put(b.x, b.z, 27, 0.8, false); L.length = n; }

  update(dt) {
    const s = this.sim; this.t += dt; if (!this.over) this.left -= dt; this.callT -= dt; this._people(dt); this.acc += dt; if (this.acc >= 0.1) { const h = this.acc; this.acc = 0; this._herd(h); for (const m of this.members) if (!m.dead) this._think(m, h); }
    for (const m of this.members) { const D = m.dr; if (m.gone) continue; if (m.fade < 1 && !m.fading) m.fade = min(1, m.fade + dt / 1.2); if (D.over > 0) D.over -= dt; m.dist = hypot(m.x - s.player.x, m.z - s.player.z); s.move(m, dt); if (m.dead || D.in) continue; const p = toKite(m.x, m.z, P0); if (!this.over && p.a < -2 && hypot(p.a - PEN_A, p.l) < R - 0.4) { D.in = true; D.bolt = 0; D.tin = 0; this.inside++; this.still = 0; s.emit('drive:in', { inside: this.inside, total: this.total, x: m.x, z: m.z }); } }
    if (!this.over && !this.release) this._gate(dt);
  }
  /** closes the gate: time is up, everybody is in, or most are in and nobody else is coming */
  _gate(dt) { let coming = 0, free = 0; for (const m of this.members) { if (m.dead || m.dr.in) continue; if (!m.dr.lost) { free++; const p = toKite(m.x, m.z, P0); if (p.a < 50 && p.a > -2 && abs(p.l) < halfWidth(p.a) + 0.5) coming++; } } this.still = coming ? 0 : this.still + dt; this.quiet = free ? 0 : this.quiet + dt; if (this.left <= 0 || this.quiet > 2 || this.inside >= this.total * 0.6 && this.still > 2.5) this.close(); }
  close(quiet = false) { this.over = true; for (const m of this.members) if (!m.dr.in) { m.dr.lost = true; m.dr.out = 0; } if (!quiet) this.sim.emit('drive:done', { inside: this.inside, total: this.total }); }
  /** a loud thing or a hit: everybody near gets nervous */
  spook(x, z) { for (const m of this.members) { const d = hypot(m.x - x, m.z - z); if (d < 26 && !m.dr.in) { m.dr.on = true; m.dr.stress += 0.75 * (1 - d / 40); } } }

  // ---------------------------------------------------------------- the herd as a whole: centre, flow, holes in the line of people
  _herd(h) {
    let n = 0, a = 0, l = 0, va = 0, vl = 0, on = 0; for (const m of this.members) { if (m.dead || m.dr.in || m.dr.lost) continue; const p = toKite(m.x, m.z, P0); n++; a += p.a; l += p.l; const w = m.yaw, sx = sin(w) * m.v, sz = cos(w) * m.v; va += sx * C + sz * S; vl += -sx * S + sz * C; if (m.dr.on) on++; } this.free = n; if (!n) return;
    this.a = a / n; this.l = l / n; va /= n; vl /= n; const c = fromKite(this.a, this.l, Q); this.x = this.cx = c.x; this.z = this.cz = c.z; const v = hypot(va, vl), ga = -(this.a + 3), gl = -this.l, gd = hypot(ga, gl) || 1, w = ss(0.4, 2.5, v), ta = lerp(ga / gd, va / (v || 1), w), tl = lerp(gl / gd, vl / (v || 1), w), e = 1 - exp(-h * 2); this.da = lerp(this.da, ta, e); this.dl = lerp(this.dl, tl, e); const q = hypot(this.da, this.dl) || 1; this.da /= q; this.dl /= q;
    if (on > n * 0.3 && this.phase === 'graze') { this.phase = 'drive'; this.sim.emit('fauna:flee', { species: 'gazelle', x: this.x, z: this.z, n }); this._call('alarm'); }
    this.leakT -= h; if (this.leakT > 0 || !on) return; this.leakT = 0.4;
    // the way back into the open: the widest hole in the half circle behind the herd
    const B = []; let close = 99; for (const T of this.people) { const da = T.a - this.a, dl = T.l - this.l, d = hypot(da, dl); if (d > 46) continue; close = min(close, d); const b = atan2(dl, da); if (abs(b) < 2) B.push(b); } if (close > 32 || !B.length) return; B.sort((x, y) => x - y);
    const side = this.a < MOUTH && this.a > 0 ? 1.25 : 1.5; let gap = 0, mid = 0; const test = (x, y) => { const c0 = (x + y) / 2; if (y - x > gap && abs(c0) < 1.15) { gap = y - x; mid = c0; } }; test(-side, B[0]); for (let i = 1; i < B.length; i++) test(B[i - 1], B[i]); test(B[B.length - 1], side);
    const X = DRIVE_RULES; if (gap > X.hole && this.sim.rng() < (X.try + max(0, gap - X.gap) * X.leak * (n / this.total) ** 2) * 0.4) { let lead = null, bd = 1e9; for (const m of this.members) { if (m.dead || m.dr.in || m.dr.lost || m.dr.bolt > 0 || !m.dr.on) continue; const p = toKite(m.x, m.z, P0), k = -(cos(mid) * p.a + sin(mid) * p.l) + this.sim.rng() * 5; if (k < bd) { bd = k; lead = m; } } if (!lead) return; const yaw = yawOf(cos(mid), sin(mid)); let c2 = 0; const most = gap > X.gap ? 2 + Math.floor(this.sim.rng() * 2.6) : 1; for (const m of [lead, ...this.members]) { if (c2 >= most || m.dead || m.dr.in || m.dr.lost || m.dr.bolt > 0 || hypot(m.x - lead.x, m.z - lead.z) > 7) continue; this._bolt(m, yaw + (this.sim.rng() - 0.5) * 0.3, 3.4 + this.sim.rng()); m.dr.through = true; c2++; } this._broke('gap', c2, lead); }
  }
  _call(kind) { if (this.callT > 0) return; this.callT = 5; this.sim.emit('fauna:call', { species: 'gazelle', x: this.x, z: this.z, kind }); }
  _broke(why, n, m) { this._call('alarm'); this.sim.emit('drive:break', { why, n, x: m.x, z: m.z }); }
  _bolt(m, yaw, t) { const D = m.dr; D.bolt = t; D.boltYaw = yaw; D.stress = 0.25; D.on = true; D.through = false; if (this.sim.rng() < 0.3) m.stot = 0.8; }
  /** too much: this animal breaks away on its own, past or between the people if it must */
  _panic(m, p, why) { const r = this.sim.rng; let b = 0, bs = -1e9; const q0 = r() * TAU, w = nearArm(p.a, p.l), wd = w.d, na = w.na, nl = w.nl; for (let i = 0; i < 14; i++) { const q = q0 + i / 14 * TAU, ca = cos(q), cl = sin(q); let k = (why === 'gate' ? 1.9 : 0.55) * ca + r() * 0.9; for (const T of this.people) { const da = T.a - p.a, dl = T.l - p.l, d = hypot(da, dl) || 1; if (d < 30) k -= max(0, (ca * da + cl * dl) / d - 0.35) * 22 / (d + 4); } if (wd < 8) k -= max(0, -(ca * na + cl * nl)) * 1.2; if (k > bs) { bs = k; b = q; } } this._bolt(m, yawOf(cos(b), sin(b)), 2.6 + r() * 2.2); let n = 1; for (const o of this.members) if (o !== m && !o.dead && !o.dr.in && hypot(o.x - m.x, o.z - m.z) < 7) { o.dr.stress += 0.3; n++; } this._broke(why, n, m); }

  // ---------------------------------------------------------------- one animal
  _think(m, h) {
    const s = this.sim, D = m.dr, r = s.rng, p = toKite(m.x, m.z, P2); if (this.release) return this._leave(m, p); if (D.in) return this._mill(m, p, h);
    let fa = 0, fl = 0, near = 99, eff = 99, push = 0, vT = 0, who = null; for (const T of this.people) { const da = p.a - T.a, dl = p.l - T.l, d = hypot(da, dl) || 0.1; if (d > T.reach + 4) continue; const e = d * 34 / T.reach, w = ss(34, 5, e) * T.k; fa += da / d * w; fl += dl / d * w; if (w > push) { push = w; who = T; } if (e < eff) eff = e; if (d < near) { near = d; vT = T.v; } if (!D.lost && !this.over && w > 0.02) { this.pa += w * h * 0.1; if (T.player) this.pp += w * h * 0.1; } }
    if (D.lost) return this._gone(m, p, h, fa, fl, near);
    if (push > 0.03 && !D.on) D.on = true; if (!D.on) { for (const o of this.members) if (o.dr.on && !o.dr.lost && !o.dr.in && o.v > 1 && hypot(o.x - m.x, o.z - m.z) < 9 && r() < h * 2) { D.on = true; break; } } if (!D.on) { s.think(m, h); if (m.state === 'flee') m.state = 'graze'; return; }
    m.state = 'flee'; m.aware = 1; const hot = DRIVE_RULES;
    if (near < hot.close) D.stress += h * 1.8; else if (near < hot.fast) D.stress += h * D.nerve * (hot.fast - near) / 5 * (vT > 4.3 ? 0.62 : 0.14); else if (near > 16) D.stress = max(0, D.stress - h * 0.2);
    if (p.a < 18 && p.a > 0 && abs(p.l) < halfWidth(p.a) && near < 15) D.stress += h * D.nerve * hot.gate; // the narrow gate frightens them: ease off here
    if (D.bolt <= 0 && D.stress > 1) this._panic(m, p, near < hot.close ? 'close' : p.a < 18 && p.a > 0 ? 'gate' : 'fast');
    let da, dl, v; const arm = nearArm(p.a, p.l), wd = arm.d, na = arm.na, nl = arm.nl;
    if (D.bolt > 0 && D.through && who && near < 4.5 && sin(D.boltYaw) * (who.x - m.x) + cos(D.boltYaw) * (who.z - m.z) > near * 0.5) { D.bolt = 0; D.stress = 0.4; } // somebody stepped into its way: back to the others
    if (D.bolt > 0) { D.bolt -= h; const x = sin(D.boltYaw), z = cos(D.boltYaw); da = x * C + z * S; dl = -x * S + z * C; if (!D.through) { da += fa * 0.5; dl += fl * 0.5; } else if (who && near < 7) { const t = da * fl - dl * fa > 0 ? 1 : -1; da += -dl * t * 0.5; dl += da * t * 0.5; } v = 10.8; if (p.a > this.a + 16 && D.bolt <= 0.1) D.lost = true; }
    else {
      let n = 0, ca = 0, cl = 0, aa = 0, al = 0, sa = 0, sl = 0, vm = 0; for (const o of this.members) { if (o === m || o.dead || o.dr.in || o.dr.lost) continue; const q = toKite(o.x, o.z, P1), xa = q.a - p.a, xl = q.l - p.l, d = hypot(xa, xl) || 0.1; if (d < 2.3) { sa -= xa / d * (1 - d / 2.3); sl -= xl / d * (1 - d / 2.3); } if (d > 24 || o.dr.bolt > 0) continue; n++; ca += xa; cl += xl; const x = sin(o.yaw) * o.v, z = cos(o.yaw) * o.v; aa += x * C + z * S; al += -x * S + z * C; vm += o.v; }
      const f = hypot(fa, fl) || 1, k = 0.35 + push; da = fa / f * k * 1.7 + sa * 1.5; dl = fl / f * k * 1.7 + sl * 1.5; if (n) { ca /= n; cl /= n; const c = hypot(ca, cl), w = 0.75 * ss(3, 14, c); da += ca / (c || 1) * w; dl += cl / (c || 1) * w; const q = hypot(aa, al); if (q > 0.5) { da += aa / q * 0.55; dl += al / q * 0.55; } }
      const hw = halfWidth(p.a); if (p.a > -2 && p.a < MOUTH && abs(p.l) < hw + 0.3) { const ga = p.a > 1.5 ? -p.a - 1 : -4, gl = p.a > 5 ? -p.l : -p.l * 0.5, g = hypot(ga, gl) || 1, w = (0.3 + 1.1 * ss(46, 7, p.a)) * (0.35 + 0.65 * ss(0.02, 0.3, push)); da += ga / g * w; dl += gl / g * w; }
      v = pace(eff); if (n) v = max(v, lerp(v, vm / n, 0.45)); if (p.a < 9 && p.a > -2 && abs(p.l) < hw) v = clamp(v, push > 0.02 ? 2.6 : 0.8, 7); if (n && hypot(ca, cl) > 13) v = max(v, 3); if (push < 0.02 && this.t - (D.calm || 0) > 9) { D.on = false; m.state = 'alert'; m.st = 2; } if (push >= 0.02) D.calm = this.t;
    }
    // walls lead along, seldom over
    let q = hypot(da, dl) || 1; da /= q; dl /= q; if (wd < 6 && !(D.over > 0)) { const into = -(da * na + dl * nl), k = 1 - wd / 6; if (into > 0) { if (wd < 1.9 && near < 9 && m.v > 4.5 && who && abs((p.a - who.a) * na + (p.l - who.l) * nl) > 0.62 * near && r() < h * (D.bolt > 0 ? 0.9 : 0.45)) { const x = -na + (da + na * into) * 0.6, z = -nl + (dl + nl * into) * 0.6, yaw = yawOf(x, z); if (abs(wrap(yaw - m.yaw)) < 1.35) { m.yaw = m.wantYaw = yaw; m.v = max(m.v, 8); D.over = 0.75; m.leapT = 0.55; D.lost = true; D.out = 0; m.wantV = 10; this._broke('leap', 1, m); return; } } const w = min(1, k * 1.5) * into; da += na * w; dl += nl * w; } da += na * k * k * 0.5; dl += nl * k * k * 0.5; }
    m.wantYaw = s.steer(m, yawOf(da, dl), 5); m.wantV = v * (m.young ? 0.95 : 1) * (0.94 + 0.1 * m.p.seed) * (m.hp < m.hpMax * 0.5 ? 0.7 : 1); if (hypot(p.a - this.a, p.l - this.l) > DRIVE_RULES.lost || p.a > MOUTH + 78) D.lost = true;
  }
  /** broken out: away from people first, then home */
  _gone(m, p, h, fa, fl, near) { const D = m.dr, G = m.home; D.out += h; if (D.over > 0) { m.wantV = 10; return; } m.state = 'flee'; const x = G.home.x - m.x, z = G.home.z - m.z, d = hypot(x, z) || 1; let da = (x * C + z * S) / d * 0.5 + fa * 2.4 + (p.a > 0 && abs(p.l) < halfWidth(p.a) + 1 ? 0.9 : 0), dl = (-x * S + z * C) / d * 0.5 + fl * 2.4; const arm = nearArm(p.a, p.l); if (arm.d < 5) { const q = hypot(da, dl) || 1, i = -(da * arm.na + dl * arm.nl) / q, k = 1 - arm.d / 5; if (i > 0) { da += arm.na * i * q * min(1, k * 1.6); dl += arm.nl * i * q * min(1, k * 1.6); } } const pr = hypot(p.a - PEN_A, p.l); if (pr < R + 5 && pr > R) { da += (p.a - PEN_A) / pr; dl += p.l / pr; } m.wantYaw = this.sim.steer(m, yawOf(da, dl), 7); m.wantV = near < 24 || D.out < 5 ? 10 : near < 60 ? 4 : d > G.home.r ? 2.4 : 0; if (m.wantV === 0) m.state = 'alert'; }
  /** inside the enclosure they run round and round, then stand and stare, start again when somebody comes to the wall */
  _mill(m, p, h) {
    const D = m.dr, da = p.a - PEN_A, d = hypot(da, p.l) || 0.1, ua = da / d, ul = p.l / d; D.tin += h; let e = exp(-D.tin / 7), sa = 0, sl = 0; for (const T of this.people) { const g = abs(hypot(T.a - PEN_A, T.l) - R); if (g < 7 && T.v > 1.2) e = max(e, 0.42); } for (const o of this.members) { if (o === m || !o.dr.in || o.gone) continue; const q = toKite(o.x, o.z, P1), xa = p.a - q.a, xl = p.l - q.l, w = hypot(xa, xl) || 0.1; if (w < 2) { sa += xa / w * (1 - w / 2); sl += xl / w * (1 - w / 2); } }
    const want = 4 + 3.6 * m.p.seed, k = clamp((want - d) * 0.35, -1, 1), beat = sin(this.t * 0.5 + m.p.seed * 40), go = e > 0.3 ? 1 : beat > 0.35 ? 0.5 : 0; D.go = go; if (D.tin < 0.7) { m.wantYaw = yawOf(-1, -p.l * 0.1); m.wantV = 5; return; }
    m.srcX = this.sim.player.x; m.srcZ = this.sim.player.z; if (!go && hypot(sa, sl) < 0.35) { m.state = 'alert'; m.wantV = 0; return; } m.state = e > 0.3 ? 'flee' : 'walk'; m.wantYaw = yawOf(-ul * this.spin + ua * k + sa * 1.4, ua * this.spin + ul * k + sl * 1.4); m.wantV = lerp(0.9, 5.2, ss(0.2, 1, e));
  }
  /** let out again: through the gate and home */
  _leave(m, p) { const ga = p.a > 1 ? 6 : p.a < -2.5 ? -p.a - 1.2 : 5, gl = p.a < 1 ? -p.l : 0; m.state = 'walk'; m.wantYaw = yawOf(ga, gl); m.wantV = 3.4; }
}
const P0 = { a: 0, l: 0 }, P1 = { a: 0, l: 0 }, P2 = { a: 0, l: 0 };
