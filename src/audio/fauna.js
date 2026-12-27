// Who calls, when and from where. Small birds, owls, frogs and insects have no body in the scene, so the schedule lives here;
// animals that do exist answer through the game events 'fauna:call' | 'fauna:attack' | 'fauna:died' | 'fauna:flee'.
import { CALLS } from './calls.js';
import { STREAM } from '../world/height.js';
import { FAUNA, LAKE, ZONES } from '../world/layout.js';
import { clamp, smoothstep } from '../core/rng.js';
const rr = (r, a, b) => a + (b - a) * r();
export function defineCalls(bank) { for (const k in CALLS) { const c = CALLS[k]; bank.def('c:' + k, { make: c.make, n: c.n, sr: c.sr, uses: 4 }); } }

// act(s) -> 0..1 activity; rate = bouts per minute at activity 1; n = phrases per bout; gap = pause between phrases (s); d = distance range (m)
const SPECIES = [
  { id: 'lark', act: (s) => s.pick(0.95 * s.dawn + 0.5 * s.day + 0.3 * s.dusk, 0.5 * s.dawn + 0.12 * s.day * s.cool, 0.25 * s.dawn + 0.16 * s.day, 0.09 * s.day), rate: 2.4, max: 3, n: [3, 8], gap: [1.6, 5.5], d: [14, 60], at: 'open' },
  { id: 'bunting', act: (s) => s.pick(0.75 * s.dawn + 0.32 * s.day, 0.55 * s.dawn + 0.12 * s.day * s.cool, 0, 0), rate: 1.7, max: 2, n: [3, 8], gap: [3, 8], d: [18, 60], at: 'open' },
  { id: 'nightingale', act: (s) => s.pick(0.8 * s.dawn + 0.3 * s.night + 0.5 * s.dusk, 0.15 * s.dawn, 0, 0), rate: 1.5, max: 1, n: [5, 12], gap: [1.8, 4.5], d: [16, 60], at: 'thicket' },
  { id: 'tit', act: (s) => s.pick(0.6 * s.dawn + 0.28 * s.day, 0.25 * s.dawn, 0.16 * s.day, 0.12 * s.day), rate: 1.5, max: 2, n: [2, 6], gap: [2, 6], d: [10, 45], at: 'tree' },
  { id: 'finch', act: (s) => s.pick(0.65 * s.dawn + 0.3 * s.day, 0.3 * s.dawn + 0.08 * s.day * s.cool, 0.3 * s.day, 0.05 * s.day), rate: 1.6, max: 2, n: [1, 4], gap: [1.5, 5], d: [10, 40], at: 'tree' },
  { id: 'contact', act: (s) => s.pick(0.1 * s.day, 0.08 * s.dawn, 0.4 * s.day, 0.38 * s.day), rate: 1.3, max: 2, n: [2, 5], gap: [2, 9], d: [8, 35], at: 'tree' },
  { id: 'beeeater', act: (s) => s.pick(0.2 * s.day, 0.35 * (s.day + s.dawn), 0, 0), rate: 0.8, max: 1, n: [2, 4], gap: [1, 4], d: [25, 80], at: 'open' },
  { id: 'hoopoe', act: (s) => s.pick(0.7 * s.dawn + 0.3 * s.day, 0.35 * s.dawn, 0, 0), rate: 0.9, max: 1, n: [4, 10], gap: [2.2, 5], d: [30, 90], at: 'tree' },
  { id: 'dove', act: (s) => s.pick(0.35 * s.dawn + 0.22 * s.day, 0.5 * s.dawn + 0.25 * s.day, 0, 0), rate: 0.9, max: 1, n: [3, 7], gap: [1, 3.5], d: [22, 70], at: 'tree' },
  { id: 'chukar', act: (s) => s.pick(0.5 * s.dawn + 0.1 * s.day + 0.35 * s.dusk, 0.45 * s.dawn + 0.3 * s.dusk, 0.4 * s.dawn + 0.1 * s.day + 0.3 * s.dusk, 0.25 * s.dawn + 0.06 * s.day), rate: 0.9, max: 2, n: [1, 3], gap: [4, 12], d: [35, 110], at: 'open' },
  { id: 'crow', act: (s) => s.pick(0.16 * s.day + 0.2 * s.dawn, 0.12 * s.day, 0.4 * s.day + 0.3 * s.dusk, 0.42 * s.day + 0.3 * s.dusk), rate: 0.9, max: 2, n: [1, 4], gap: [2, 8], d: [35, 120], at: 'open' },
  { id: 'crane', act: (s) => s.pick(0.5 * s.dawn + 0.1 * s.day, 0, 0.4 * s.day, 0.06 * s.day), rate: 0.6, max: 1, n: [1, 3], gap: [3, 9], at: 'crane', real: true },
  { id: 'scops', act: (s) => s.pick(0.75 * s.night, 0.8 * s.night, 0.1 * s.night, 0), rate: 0.9, max: 1, n: [9, 24], gap: [2.0, 2.9], d: [35, 100], at: 'tree' },
  { id: 'eagleowl', act: (s) => s.pick(0.25, 0.2, 0.5, 0.6) * s.night, rate: 0.55, max: 1, n: [3, 7], gap: [6, 13], d: [60, 150], at: 'open' },
  { id: 'wolf', act: (s) => s.pick(0.05, 0.03, 0.2, 0.6) * s.night, rate: 0.28, max: 1, n: [1, 2], gap: [3, 9], at: 'wolf', real: true },
  { id: 'jackal', act: (s) => s.pick(0.2, 0.3, 0.3, 0.12) * (s.night + 0.5 * s.dusk), rate: 0.35, max: 1, n: [1, 2], gap: [4, 14], d: [130, 230], at: 'open' },
  { id: 'fox', act: (s) => s.pick(0.1, 0.08, 0.14, 0.45) * s.night, rate: 0.45, max: 1, n: [2, 4], gap: [3, 8], at: 'fox', real: true },
  { id: 'marshfrog', act: (s) => s.pick(0.9 * s.night + 0.45 * s.dusk + 0.1 * s.day, 0.4 * s.night, 0, 0), rate: 14, max: 5, n: [3, 9], gap: [1.2, 7], at: 'lake' },
  { id: 'treefrog', act: (s) => s.pick(0.8 * s.night + 0.3 * s.dusk, 0.15 * s.night, 0, 0), rate: 5, max: 3, n: [2, 6], gap: [2, 9], at: 'lake' },
  { id: 'cricket', act: (s) => s.pick(0.35, 1, 0.45, 0) * clamp(s.night + 0.6 * s.dusk) * clamp((s.temp - 7) / 9), rate: 15, max: 6, n: [2, 6], gap: [0.7, 4], d: [5, 36], at: 'open' },
  { id: 'buzz', act: (s) => s.pick(0.9, 0.35, 0.15, 0) * s.day * clamp((s.temp - 11) / 7) * (0.35 + 0.65 * s.fertile), rate: 3.2, max: 1, n: [1, 3], gap: [0.3, 5], d: [1.5, 5], at: 'near' },
];
const CALL = { gazelle: 'gazelle', aurochs: 'aurochsLow', boar: 'boar', sheep: 'sheep', onager: 'onager', fox: 'fox', wolf: 'wolf', leopard: 'leopard', crane: 'crane', songbird: 'contact', partridge: 'chukar' };
const ATTACK = { gazelle: 'gazelle', aurochs: 'aurochs', boar: 'boarSqueal', sheep: 'gazelle', onager: 'onager', fox: 'snarl', wolf: 'snarl', leopard: 'growl', crane: 'crane' };
const DIED = { gazelle: 'distress', aurochs: 'aurochs', boar: 'boarSqueal', sheep: 'distress', onager: 'distress', fox: 'yelp', wolf: 'yelp', leopard: 'growl', crane: 'crane' };
const HOOFED = { gazelle: 1.1, aurochs: 0.75, boar: 1, sheep: 1.1, onager: 0.88 }, HEARD = 230;

export class Calls {
  constructor(eng, bank) { this.E = eng; this.B = bank; this.r = eng.r; this.slots = []; for (let i = 0; i < 18; i++) this.slots.push({ sp: null, x: 0, z: 0, left: 0, next: 0, rate: 1, g: 1 }); this.count = new Map(SPECIES.map((s) => [s.id, 0])); this.last = {}; this.P = { x: 0, z: 0 }; this.idle = new Map(); }
  perch(at, d0 = 20, d1 = 60, s) { const r = this.r, L = this.E.L, P = this.P, a = r() * 6.2832, d = d0 + (d1 - d0) * Math.sqrt(r());
    if (FAUNA[at]) { const H = FAUNA[at][Math.floor(r() * FAUNA[at].length)], k = Math.sqrt(r()) * H.r * 0.8; P.x = H.x + Math.cos(a) * k; P.z = H.z + Math.sin(a) * k; return Math.hypot(P.x - L.x, P.z - L.z) < 420; }
    if (at === 'lake') { if (s.ld > 85) return false; const b = s.la + rr(r, -1, 1); P.x = LAKE.x + Math.cos(b) * (LAKE.r + rr(r, -5, 4)); P.z = LAKE.z + Math.sin(b) * (LAKE.r + rr(r, -5, 4)); return true; }
    if (at === 'thicket') { if (s.sd > 90 && s.trees < 0.2) return false; if (s.sd <= 90) { const q = STREAM[clamp(s.si + Math.floor(rr(r, -14, 14)), 0, STREAM.length - 1)]; P.x = q.x + rr(r, -9, 9); P.z = q.z + rr(r, -9, 9); return Math.hypot(P.x - L.x, P.z - L.z) > 7; } }
    P.x = L.x + Math.cos(a) * d; P.z = L.z + Math.sin(a) * d;
    if (at === 'tree') { let best = 1e9, bx = P.x, bz = P.z; for (const k of ['almond', 'pistachio', 'oak', 'hawthorn']) for (const Z of ZONES[k]) { const q = Math.hypot(Z.x - P.x, Z.z - P.z); if (q > Z.r && q - Z.r < best) { best = q - Z.r; const m = Math.max(0, best + 5) / q; bx = P.x + (Z.x - P.x) * m; bz = P.z + (Z.z - P.z) * m; } else if (q <= Z.r) return true; } if (best < 30) { P.x = bx; P.z = bz; } } return true; }
  update(s, now, dt, LOOK) {
    const r = this.r, B = this.B, mood = s.calm;
    for (const S of SPECIES) { const w = clamp(S.act(s)) * (S.id === 'cricket' || S.id === 'marshfrog' || S.id === 'treefrog' ? 1 - 0.7 * s.rain : mood); if (w < 0.015 || s.paused) { const t = (this.idle.get(S.id) || 0) + dt; this.idle.set(S.id, t); if (t > 150 && w < 0.015) { B.drop('c:' + S.id); this.idle.set(S.id, 0); } continue; } this.idle.set(S.id, 0);
      if (S.at === 'lake' && s.ld > 85) continue; if (!B.has('c:' + S.id)) { B.want('c:' + S.id); continue; }
      if (this.count.get(S.id) >= S.max || r() > S.rate / 60 * w * dt * (S.id === 'marshfrog' || S.id === 'cricket' ? 1 : 1.25 + 1.2 * s.dawn)) continue; if (S.real && now - (this.last[S.id] ?? -1e9) < 45) continue;
      let q = null; for (const k of this.slots) if (!k.sp) { q = k; break; } if (!q) break; if (!this.perch(S.at, S.d?.[0], S.d?.[1], s)) continue;
      q.sp = S; q.x = this.P.x; q.z = this.P.z; q.left = Math.round(rr(r, S.n[0], S.n[1])); q.next = now + rr(r, 0, 1.2); q.rate = rr(r, 0.955, 1.045); q.g = rr(r, 0.55, 1); this.count.set(S.id, this.count.get(S.id) + 1); }
    for (const q of this.slots) { if (!q.sp || q.next > now + LOOK) continue; const S = q.sp, c = CALLS[S.id], b = s.paused ? null : B.get('c:' + S.id); if (b) { const near = S.id === 'buzz', v = this.E.voice(b, near ? { t: q.next, pan: r() < 0.5 ? -0.7 : 0.7, panTo: rr(r, -0.8, 0.8), gain: c.g * q.g, rate: q.rate * rr(r, 0.92, 1.08), pri: 1, send: 0.02 } : { t: q.next, x: q.x, z: q.z, ref: c.ref, gain: c.g * q.g * rr(r, 0.8, 1.05), rate: q.rate * rr(r, 0.992, 1.008), pri: S.id === 'cricket' ? 1 : 2, send: S.id === 'cricket' ? 0.03 : 0.12 }); q.next += b.duration / q.rate + rr(r, S.gap[0], S.gap[1]); if (!v) q.left--; } else q.next = now + 1;
      if (--q.left <= 0) { q.sp = null; this.count.set(S.id, this.count.get(S.id) - 1); } } }
  /** a real animal speaks. gap = shortest pause between two such voices of one species */
  say(name, d, now, gap, key, o = {}) { if (!name || d?.x === undefined) return; const L = this.E.L; if (Math.hypot(d.x - L.x, d.z - L.z) > HEARD * (name === 'wolf' || name === 'aurochs' ? 1.8 : 1)) return; const k = key + name; if (now - (this.last[k] ?? -1e9) < gap) return; this.last[k] = now; this.last[name] = now; const c = CALLS[name], b = this.B.get('c:' + name, !!o.sync); if (b) this.E.voice(b, { t: now + (o.delay || 0), x: d.x, z: d.z, ref: c.ref, gain: c.g * (o.gain || 1), rate: (o.rate || 1) * rr(this.r, 0.94, 1.06), pri: 5, send: 0.12 }); }
  onCall(d, now) { this.say(CALL[d?.species], d, now, 2.5, 'call:'); }
  onAttack(d, now) { this.say(ATTACK[d?.species], d, now, 0.9, 'hit:', { sync: true }); }
  onDied(d, now, foley) { this.say(DIED[d?.species], d, now, 0.3, 'die:', { sync: true, gain: 0.75, rate: d?.species === 'aurochs' ? 0.9 : 1 }); if (d?.x !== undefined && d.species !== 'crane') foley('bodyFall', { x: d.x, z: d.z, gain: d.species === 'aurochs' ? 1.5 : 0.8, pitch: d.species === 'aurochs' ? 0.75 : 1, delay: 0.35 }); }
  onFlee(d, now, foley) { const h = HOOFED[d?.species]; if (!h || d.x === undefined || now - (this.last.flee ?? -1e9) < 3.5) return; this.last.flee = now; foley('gallop', { x: d.x, z: d.z, pitch: h, gain: d.species === 'aurochs' ? 1.4 : 0.9 }); }
  wantAnimals() { for (const k of ['gazelle', 'boar', 'aurochsLow', 'sheep', 'boarSqueal', 'growl', 'snarl', 'distress', 'leopard', 'onager', 'aurochs', 'yelp', 'fox', 'crane']) this.B.want('c:' + k); }
}
