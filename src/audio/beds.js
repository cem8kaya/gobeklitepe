// Continuous beds: wind, grass, leaves, brook, lake, rain, thunder, snow, fires, cicadas. All levels follow the shared state `s` from audio.js.
import { LOOK } from './engine.js';
import { TEXTURES, thunder } from './textures.js';
import { GRAINS } from './foley.js';
import { STREAM } from '../world/height.js';
import { LAKE } from '../world/layout.js';
import { clamp, lerp, smoothstep, noise2 } from '../core/rng.js';
const rr = (r, a, b) => a + (b - a) * r(), poisson = (r, rate) => -Math.log(1 - r()) / rate;

export function defineBeds(bank) {
  for (const k in TEXTURES) bank.def('tx:' + k, { make: TEXTURES[k], n: 1, uses: 1e9 });
  for (const k in GRAINS) bank.def('g:' + k, { make: GRAINS[k].make, n: GRAINS[k].n, uses: 40 });
  bank.def('thunder:near', { make: (sr, r) => thunder(sr, r, 0.95), n: 1, uses: 1 }).def('thunder:mid', { make: (sr, r) => thunder(sr, r, 0.45), n: 2, uses: 1 }).def('thunder:far', { make: (sr, r) => thunder(sr, r, 0), n: 2, uses: 1 });
}
const LANES = [-0.85, -0.45, 0, 0.45, 0.85];

export class Beds {
  constructor(eng, bank) { this.E = eng; this.B = bank; this.r = eng.r; this.t0 = eng.ac.currentTime; const E = eng, G = (v, to) => E.G(v, to);
    this.lanes = LANES.map((p) => E.pan(p, E.world)); this.roof = LANES.map((p) => E.pan(p * 0.6, E.near)); this.rainNext = 0; this.plipNext = 0; this.lapNext = 0; this.stormNext = 0; this.lastFlash = -1e9; this.leafLag = 0;
    this.fires = []; this.cic = null; this.G = G; }
  tx(k) { return this.B.get('tx:' + k); }
  /** graphs appear as soon as their texture has been built; before that the bed is simply absent */
  build(s) { const E = this.E, W = E.world, B = this.B, G = this.G;
    if (!this.wind && B.has('tx:pink') && B.has('tx:brown')) { const p = this.tx('pink'), b = this.tx('brown'), w = this.wind = { mid: [], f: [], hush: [], wh: [], whf: [] };
      const src = [0, 1].map((i) => G(1)); E.loop(p, 0.93, src[0], 1.7); E.loop(p, 1.05, src[1], 7.3); this.pinkL = src[0]; this.pinkR = src[1];
      w.low = G(0, W); w.lowF = E.bq('lowpass', 160, 0.5, w.low); E.loop(b, 1, w.lowF, 3);
      for (const i of [0, 1]) { const pan = E.pan(i ? 0.75 : -0.75, W), g = G(0, pan), f = E.bq('bandpass', 420, 0.45, g); src[i].connect(f); w.mid.push(g); w.f.push(f); const h = G(0, pan), hf = E.bq('highpass', 1900, 0.3, h); src[i].connect(hf); w.hush.push(h);
        const wg = G(0, E.pan(i ? -0.4 : 0.55, W)), wf = E.bq('bandpass', i ? 1150 : 760, i ? 15 : 11, wg); src[i].connect(wf); w.wh.push(wg); w.whf.push(wf); }
      this.rush = G(0, W); this.rushP = E.pan(0, this.rush); this.rushF = E.bq('bandpass', 950, 0.45, this.rushP); src[1].connect(this.rushF);
      this.rainLow = G(0, W); const rl = E.bq('bandpass', 420, 0.4, this.rainLow); src[0].connect(rl);
      this.snowG = G(0, W); const sf = E.bq('lowpass', 1500, 0.3, this.snowG), sh = E.bq('highpass', 300, 0.3, sf); src[1].connect(sh); }
    if (!this.leaf && B.has('tx:leaves')) { const b = this.tx('leaves'), l = this.leaf = { g: [], t: [] }; for (const i of [0, 1]) { const src = G(1); E.loop(b, i ? 1.07 : 0.89, src, i * 5.1); const p = E.pan(i ? 0.65 : -0.65, W), g = G(0, p), f = E.bq('highpass', 1500, 0.4, g); src.connect(f); l.g.push(g); const t = G(0, E.pan(i ? 0.4 : -0.5, W)), tf = E.bq('bandpass', i ? 2500 : 3100, 0.5, t); src.connect(tf); l.t.push(t); } }
    if (!this.brook && B.has('tx:babble')) { const b = this.tx('babble'); this.brook = [0, 1].map((i) => { const pan = E.pan(0, W), g = G(0, pan), f = E.bq('lowpass', 9000, 0.4, g); E.loop(b, i ? 1.09 : 0.91, f, i * 6.4); const q = G(0.12, E.send); g.connect(q); return { pan, g, f }; }); }
    if (!this.rain && B.has('tx:rain') && s.rain > 0.01) { const b = this.tx('rain'); this.rain = [0, 1].map((i) => { const g = G(0, E.pan(i ? 0.8 : -0.8, W)), f = E.bq('lowpass', 7000, 0.3, g); E.loop(b, i ? 1.06 : 0.93, f, i * 4.2); return { g, f }; }); }
    if (!this.cic && B.has('tx:cicada') && s.cicada > 0.02) { const b = this.tx('cicada'); this.cic = [0.94, 1.01, 1.07, 0.98].map((q, i) => { const pan = E.pan(0, W), g = G(0, pan), f = E.bq('lowpass', 9000, 0.3, g); E.loop(b, q, f, i * 1.45); return { pan, g, f, x: 0, z: 0, on: false, t: 0, lvl: 0, set: false }; }); }
  }
  update(s, now, dt) {
    const E = this.E, B = this.B, r = this.r; this.build(s); const T = now + s.seed;
    // ---- wind. Gust fronts reach the windward ear a little earlier
    const gu = (t) => clamp(0.62 + 0.55 * noise2(t * 0.075, 3.1, 5) + 0.34 * noise2(t * 0.24, 7.7, 6) + 0.16 * noise2(t * 0.9, 1.3, 7), 0.08, 1.7), v = s.wind * (1 - 0.45 * s.pit), side = s.windSide * 0.45, vL = clamp(v * gu(T + side) / 12, 0, 1.25), vR = clamp(v * gu(T - side) / 12, 0, 1.25), vm = (vL + vR) / 2;
    if (this.wind) { const w = this.wind; E.to(w.low.gain, 1.15 * Math.pow(vm, 1.75), 0.35); E.to(w.lowF.frequency, 90 + 210 * vm, 0.4);
      for (let i = 0; i < 2; i++) { const k = i ? vR : vL; E.to(w.mid[i].gain, 1.5 * Math.pow(k, 1.45), 0.25); E.to(w.f[i].frequency, 260 + 620 * k, 0.3); E.to(w.hush[i].gain, 0.16 * Math.pow(k, 1.9) * (1 - 0.5 * s.snow), 0.25);
        const wn = clamp(0.5 + 0.9 * noise2(T * (i ? 0.31 : 0.23), 11 + i * 5, 8)), edge = smoothstep(0.32, 0.9, k) * s.winter * wn * wn; E.to(w.wh[i].gain, 0.55 * edge, 0.35); E.to(w.whf[i].frequency, (i ? 880 : 560) * (1 + 0.55 * k + 0.16 * noise2(T * 0.7, 2 + i, 9)), 0.3); }
      E.to(this.snowG.gain, 0.10 * s.snowfall, 0.8); E.to(this.rainLow.gain, 0.30 * s.rain * s.rain * (1 - 0.5 * s.indoor), 0.6); }
    if (this.leaf) { this.leafLag += (vm - this.leafLag) * Math.min(1, dt * 2.2); const l = this.leaf; for (let i = 0; i < 2; i++) { const k = lerp(i ? vR : vL, this.leafLag, 0.5); E.to(l.g[i].gain, 1.15 * Math.pow(k, 1.3) * s.grass, 0.3); E.to(l.t[i].gain, 1.5 * Math.pow(k, 1.2) * s.trees * s.leafOn, 0.35); } }
    // ---- brook: two emitters a few metres up- and downstream of the nearest point
    if (this.brook) { const a = Math.max(0, s.si - 4), b = Math.min(STREAM.length - 1, s.si + 4), wat = 0.35 + 0.65 * s.water; let mg = 0, mp = 0; for (let i = 0; i < 2; i++) { const p = STREAM[i ? b : a], S = E.at(p.x, p.z, 4.5, 1.4), k = this.brook[i], fade = smoothstep(95, 55, S.d), g = 1.5 * S.g * fade * wat * (0.88 + 0.22 * noise2(T * 0.35, i * 9, 12)); E.to(k.g.gain, g, 0.2); E.to(k.pan.pan, S.pan, 0.15); E.to(k.f.frequency, S.lp, 0.3); mg = Math.max(mg, S.g * fade); mp += S.pan / 2; }
      const fall = clamp((STREAM[a].y - STREAM[b].y) / Math.max(1, STREAM[b].s - STREAM[a].s) * 22, 0.08, 1); if (this.rush) { E.to(this.rush.gain, 0.9 * mg * wat * fall, 0.3); E.to(this.rushP.pan, mp, 0.2); E.to(this.rushF.frequency, 700 + 900 * fall, 0.5); }
      if (s.sd < 16 && this.B.has('g:plip')) { const rate = 9 * wat * smoothstep(16, 3, s.sd); if (this.plipNext < now) this.plipNext = now; while (this.plipNext < now + LOOK) { E.grain(B.get('g:plip'), this.plipNext, 0.08 * Math.pow(r(), 1.8) + 0.006, rr(r, 0.75, 1.35), this.lanes[clamp(Math.round(2 + 2.4 * mp + rr(r, -1.2, 1.2)), 0, 4)]); this.plipNext += poisson(r, Math.max(0.5, rate)); } } }
    // ---- lake: single small waves, irregular, somewhere along the nearest shore
    if (s.ld < 60 && B.has('g:lap')) { if (this.lapNext < now) this.lapNext = now + 0.2; while (this.lapNext < now + LOOK) { const a = s.la + rr(r, -0.42, 0.42), k = 0.4 + 0.6 * clamp(s.wind / 6); E.voice(B.get('g:lap'), { t: this.lapNext, x: LAKE.x + Math.cos(a) * LAKE.r, z: LAKE.z + Math.sin(a) * LAKE.r, ref: 6, roll: 1.2, gain: rr(r, 0.16, 0.42) * k, rate: rr(r, 0.78, 1.15), pri: 1, send: 0.05 }); this.lapNext += rr(r, 0.7, 3.1) / (0.75 + 0.4 * k); } }
    // ---- rain
    if (this.rain) for (let i = 0; i < 2; i++) { const k = this.rain[i], q = s.rain; E.to(k.g.gain, 1.25 * Math.pow(q, 1.15) * (0.92 + 0.16 * noise2(T * 0.22, 20 + i, 3)), 0.6); E.to(k.f.frequency, 5200 + 7800 * q, 0.6); }
    if (s.rain > 0.02 && B.has('g:drop') && B.has('g:dripRoof')) { if (this.rainNext < now) this.rainNext = now; const inn = s.indoor > 0.5, rate = (inn ? 13 : 20) * (0.12 + 0.88 * s.rain); while (this.rainNext < now + LOOK) { if (inn) E.grain(B.get('g:dripRoof'), this.rainNext, 0.10 * Math.pow(r(), 2.2) + 0.008, rr(r, 0.8, 1.25), this.roof[Math.floor(r() * 5)]); else E.grain(B.get('g:drop'), this.rainNext, 0.085 * Math.pow(r(), 2.6) + 0.004, rr(r, 0.7, 1.35), this.lanes[Math.floor(r() * 5)]); this.rainNext += poisson(r, rate); } }
    // ---- thunder without a visible flash: only when nobody announces lightning
    if (s.storm > 0.3) { if (!this.stormNext) this.stormNext = now + rr(r, 6, 18); if (now > this.stormNext) { this.stormNext = now + rr(r, 16, 48) / s.storm; if (now - this.lastFlash > 40) this.flash({ dist: rr(r, 1400, 5200) }, now, s); } } else this.stormNext = 0;
    // ---- fires
    this.updateFires(s, now, dt); this.updateCicadas(s, now, dt);
  }
  /** lightning: sound travels at 343 m/s, capped so that the link stays readable */
  flash(d, now, s) { const E = this.E, L = E.L; let x, z, dist = d?.dist ?? d?.distance; if (d?.x !== undefined && d.z !== undefined) { x = d.x; z = d.z; dist = dist ?? Math.hypot(x - L.x, z - L.z); } dist = dist ?? 1800; const delay = d?.delay ?? Math.min(9, dist / 343), kind = dist < 900 ? 'near' : dist < 2600 ? 'mid' : 'far', a = x === undefined ? this.r() * 6.28 : Math.atan2(z - L.z, x - L.x), pan = (Math.cos(a) * L.rx + Math.sin(a) * L.rz) * 0.45;
    if (d?.ext) this.lastFlash = now; const buf = this.B.get('thunder:' + kind) || this.B.get('thunder:mid') || this.B.get('thunder:far'); if (!buf) return; E.voice(buf, { t: now + delay, pan, gain: (kind === 'near' ? 1.5 : kind === 'mid' ? 0.95 : 0.7) * clamp(1.2 - dist / 8000, 0.35, 1) * clamp(d?.strength ?? d?.power ?? 1, 0.4, 1.3) * rr(this.r, 0.85, 1.05), rate: rr(this.r, 0.84, 1.08), lp: 20000, send: 0.22, pri: 6 }); }
  updateFires(s, now, dt) { const E = this.E, B = this.B, r = this.r, list = s.fires; if (!B.has('tx:flame') || !B.has('g:crackle')) return; const L = E.L;
    if (!this.fires.length) { if (!list || !list.length) return; for (let i = 0; i < 3; i++) { const pan = E.pan(0, E.near), out = E.G(0, pan), f = E.bq('lowpass', 12000, 0.3, out), body = E.G(1, f), crk = E.G(1, f), q = E.G(0.12, E.send); out.connect(q); E.loop(this.tx('flame'), 0.86 + 0.13 * i, body, i * 3.1); this.fires.push({ pan, out, f, crk, src: null, size: 1, next: 0, pop: 0, lit: 0 }); } }
    // three nearest lit fires keep their voice; a voice changes owner only when silent
    let a = null, b = null, c = null, da = 1e9, db = 1e9, dc = 1e9; if (list) for (let i = 0; i < list.length; i++) { const f = list[i]; if (!f.lit) continue; const d = Math.hypot(f.x - L.x, f.z - L.z); if (d > 48) continue; if (d < da) { c = b; dc = db; b = a; db = da; a = f; da = d; } else if (d < db) { c = b; dc = db; b = f; db = d; } else if (d < dc) { c = f; dc = d; } }
    const F = this.fires; for (let i = 0; i < 3; i++) { const v = F[i]; if (v.src && v.src !== a && v.src !== b && v.src !== c) { v.lit += (0 - v.lit) * Math.min(1, dt * 2.5); if (v.lit < 0.02) v.src = null; } }
    for (let k = 0; k < 3; k++) { const f = k === 0 ? a : k === 1 ? b : c; if (!f) continue; let have = false; for (let i = 0; i < 3; i++) if (F[i].src === f) have = true; if (!have) for (let i = 0; i < 3; i++) if (!F[i].src) { F[i].src = f; F[i].lit = 0; F[i].next = now; F[i].pop = now + rr(r, 1, 6); break; } }
    for (let i = 0; i < 3; i++) { const v = F[i], f = v.src; if (!f) { E.to(v.out.gain, 0, 0.2); continue; } const near = f === a || f === b || f === c; if (near) v.lit += (1 - v.lit) * Math.min(1, dt * 1.6); const sz = clamp(f.size || 1, 0.3, 2.5), S = E.at(f.x, f.z, 2.2, 1.25); E.to(v.out.gain, S.g * v.lit * (0.36 + 0.3 * sz) * smoothstep(48, 34, S.d), 0.15); E.to(v.pan.pan, S.pan, 0.15); E.to(v.f.frequency, Math.min(15000, S.lp), 0.3); if (S.d > 40) continue;
      if (v.next < now) v.next = now; while (v.next < now + LOOK) { const u = r(); E.grain(B.get('g:crackle'), v.next, 0.02 + 0.34 * u * u * u * u, rr(r, 0.6, 1.5), v.crk); v.next += r() < 0.42 ? rr(r, 0.008, 0.07) : poisson(r, 2.6 + 1.8 * sz); }
      if (now + LOOK > v.pop) { E.grain(B.get('g:pop'), Math.max(now, v.pop), rr(r, 0.18, 0.5), rr(r, 0.65, 1.3), v.crk); v.pop = now + LOOK + rr(r, 2, 11) / sz; } } }
  updateCicadas(s, now, dt) { if (!this.cic) return; const E = this.E, r = this.r; for (let i = 0; i < 4; i++) { const c = this.cic[i]; if (now > c.t) { c.on = !c.on && r() < s.cicada * (0.45 + 0.4 * s.trees); c.t = now + (c.on ? rr(r, 5, 17) : rr(r, 3, 14)); if (c.on && c.lvl < 0.05) { const a = r() * 6.28, d = rr(r, 9, 42) * (1.35 - 0.5 * s.trees); c.x = E.L.x + Math.cos(a) * d; c.z = E.L.z + Math.sin(a) * d; } }
      c.lvl += ((c.on ? s.cicada : 0) - c.lvl) * Math.min(1, dt * (c.on ? 0.8 : 2.2)); const S = E.at(c.x, c.z, 8, 1.1); E.to(c.g.gain, 0.5 * c.lvl * S.g * (0.8 + 0.4 * noise2(now * 0.8, i * 7, 4)), 0.12); E.to(c.pan.pan, S.pan, 0.2); E.to(c.f.frequency, S.lp, 0.4); } }
}
