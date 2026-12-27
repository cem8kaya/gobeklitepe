// WebAudio graph: buses, spatialisation, voice cap, reverb, variant bank. Works with a live AudioContext or an injected OfflineAudioContext.
import { mulberry32 } from '../core/rng.js';
import { impulse } from './textures.js';
export const LOOK = 0.25;                         // grains are scheduled this far ahead (s)
const SLOTS = 64, CAP = 40;

/** Keeps a few variants of every sound, built in small time slices, and quietly replaces variants that were used often. */
export class Bank {
  constructor(seed) { this.r = mulberry32(seed); this.m = new Map(); this.q = []; this.cur = null; this.env = null; }
  def(name, { make, n = 4, sr = 32000, uses = 3, post = null }) { if (!this.m.has(name)) this.m.set(name, { name, make, n, sr, uses, post, v: [], use: [], last: -1, want: false, used: 0 }); return this; }
  /** ask for variants to be built in the background; front = sooner than what is already queued */
  want(name, front = false) { const e = this.m.get(name); if (!e || e.want) return; e.want = true; if (front) this.q.unshift(e); else this.q.push(e); }
  _start(e, slot) { const g = e.make(e.sr, this.r, this.env); return { e, slot, g: g && g.next ? g : null, x: g && g.next ? null : g }; }
  _done(j) { const x = j.x, b = new AudioBuffer({ length: Math.max(1, x.length), numberOfChannels: 1, sampleRate: j.e.sr }); b.copyToChannel(x, 0); j.e.v[j.slot] = b; j.e.use[j.slot] = 0; }
  /** spend about `ms` on pending work */
  work(ms) { const t0 = performance.now(); do { if (!this.cur) { const e = this.q[0]; if (!e) return false; let s = -1; for (let i = 0; i < e.n; i++) if (!e.v[i] || e.use[i] >= e.uses) { s = i; break; } if (s < 0) { e.want = false; this.q.shift(); continue; } this.cur = this._start(e, s); }
    const j = this.cur; if (j.g) { const q = j.g.next(); if (!q.done) continue; j.x = q.value; } this._done(j); this.cur = null; if (this.q.length > 1 && this.q[0] === j.e) this.q.push(this.q.shift()); } while (performance.now() - t0 < ms); return true; }
  drain() { while (this.work(1e9)); }
  /** next variant, never the one just heard. sync = build one on the spot when nothing is ready */
  get(name, sync = false) { const e = this.m.get(name); if (!e) return null; e.used++; let best = -1, bu = 1e9; for (let i = 0; i < e.n; i++) if (e.v[i] && (i !== e.last || e.v.length < 2)) { const u = e.use[i] + this.r() * 0.9; if (u < bu) { bu = u; best = i; } }
    if (best < 0) { if (!sync) { this.want(name, true); return null; } const j = this._start(e, 0); if (j.g) { let q; do q = j.g.next(); while (!q.done); j.x = q.value; } this._done(j); best = 0; }
    e.last = best; e.use[best]++; if (!e.want && (e.use[best] >= e.uses || e.v.length < e.n)) this.want(name); return e.v[best]; }
  has(name) { const e = this.m.get(name); return !!e && e.v.some(Boolean); }
  drop(name) { const e = this.m.get(name); if (e && !e.want) { e.v.length = 0; e.use.length = 0; e.last = -1; } }
}

export class Engine {
  constructor(ac, seed) {
    this.ac = ac; this.r = mulberry32(seed + 77); const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }; this.G = G; this.srcs = [];
    // out: compressor -> trim (undoes its automatic make-up gain) -> soft ceiling at -1.4 dBFS -> volume -> mute
    this.mute = G(0, ac.destination); this.vol = G(0.8, this.mute);
    const N = 4097, K = new Float32Array(N); for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 2, a = Math.abs(x); K[i] = Math.sign(x) * (a < 0.5 ? a : 0.5 + 0.35 * Math.tanh((a - 0.5) / 0.35)); }
    this.ceil = ac.createWaveShaper(); this.ceil.curve = K; this.ceil.connect(this.vol); const half = G(0.5, this.ceil);
    this.trim = G(0.92, half); const c = this.comp = ac.createDynamicsCompressor(); c.threshold.value = -20; c.knee.value = 22; c.ratio.value = 2.4; c.attack.value = 0.008; c.release.value = 0.28; c.connect(this.trim);
    this.sum = G(1, c);
    // buses: near = things in the hand and under the feet, world = beds and animals (muffled indoors, ducked while paused)
    this.near = G(1, this.sum); this.duck = G(1, this.sum); this.walls = ac.createBiquadFilter(); this.walls.type = 'lowpass'; this.walls.frequency.value = 20000; this.walls.Q.value = 0.3; this.walls.connect(this.duck); this.world = G(1, this.walls);
    // reverb: shared send into two generated impulse responses
    this.send = G(1); this.airG = G(0.5); this.stoneG = G(0);
    for (const [k, g] of [['air', this.airG], ['stone', this.stoneG]]) { const ir = impulse(ac.sampleRate, this.r, k), b = ac.createBuffer(2, ir[0].length, ac.sampleRate); b.copyToChannel(ir[0], 0); b.copyToChannel(ir[1], 1); const v = ac.createConvolver(); v.normalize = false; v.buffer = b; this.send.connect(g); g.connect(v); v.connect(this.duck); }
    this.L = { x: 0, z: 0, rx: 1, rz: 0, fx: 0, fz: -1 }; this.S = { d: 0, pan: 0, g: 1, lp: 18000, behind: 0 };
    this.slots = []; for (let i = 0; i < SLOTS; i++) this.slots.push({ on: false, end: 0, start: 0, pri: 0, src: null, a: null, b: null, c: null, d: null, amp: null }); this.active = 0; this.dropped = 0; this.peakActive = 0;
  }
  /** glide an AudioParam, skipping inaudible changes so that the automation list stays short */
  to(p, v, tau = 0.12) { const o = p._v; if (o !== undefined && Math.abs(v - o) <= Math.abs(o) * 0.006 + 1e-5) return; p._v = v; p.setTargetAtTime(v, this.ac.currentTime, tau); }
  listener(x, z, rx, rz) { const L = this.L; L.x = x; L.z = z; const l = Math.hypot(rx, rz) || 1; L.rx = rx / l; L.rz = rz / l; L.fx = L.rz; L.fz = -L.rx; }
  /** distance, pan, level and air absorption for a point; result lives in this.S */
  at(x, z, ref = 5, roll = 1) { const L = this.L, S = this.S, dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz), w = d / (d + 2.5); S.d = d; S.pan = d > 0.01 ? (dx * L.rx + dz * L.rz) / d * w * 0.85 : 0; S.behind = d > 0.01 ? Math.max(0, -(dx * L.fx + dz * L.fz) / d) * w : 0;
    S.g = Math.pow(ref / (ref + Math.max(0, d - ref)), roll) * (1 - 0.12 * S.behind); S.lp = Math.max(650, 19000 * Math.exp(-Math.max(0, d - 6) / 120) * (1 - 0.35 * S.behind)); return S; }
  loop(buf, rate, to, offset = 0) { const s = this.ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(this.ac.currentTime, offset % buf.duration); this.srcs.push(s); return s; }
  bq(type, f, q, to) { const b = this.ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; }
  pan(v, to) { const p = this.ac.createStereoPanner(); p.pan.value = v; if (to) p.connect(to); return p; }
  sweep(now) { let n = 0; for (const s of this.slots) if (s.on) { if (now > s.end) this.free(s); else n++; } this.active = n; if (n > this.peakActive) this.peakActive = n; }
  free(s) { s.src?.disconnect(); s.a?.disconnect(); s.b?.disconnect(); s.c?.disconnect(); s.d?.disconnect(); s.src = s.a = s.b = s.c = s.d = s.amp = null; s.on = false; }
  slot(pri, now) { let free = null, low = null; for (const s of this.slots) if (!s.on) { free = free || s; } else if (!low || s.pri < low.pri || (s.pri === low.pri && s.end < low.end)) low = s;
    if (this.active >= CAP || !free) { if (!low || low.pri >= pri) { this.dropped++; return null; } if (low.amp) { low.amp.cancelScheduledValues(now); low.amp.setTargetAtTime(0, now, 0.012); } low.pri = 99; low.end = Math.min(low.end, now + 0.08); try { low.src.stop(now + 0.08); } catch { /* already stopped */ } this.active--; if (!free) return null; } this.active++; return free; }
  /** short grain into a prepared destination: two nodes only */
  grain(buf, t, gain, rate, to) { const s = this.slot(0, this.ac.currentTime); if (!s || !buf) return false; const ac = this.ac, src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf; src.playbackRate.value = rate; g.gain.value = gain; src.connect(g); g.connect(to); src.start(t); s.on = true; s.pri = 0; s.src = src; s.a = g; s.amp = null; s.end = t + buf.duration / rate + 0.02; return true; }
  /** full voice: gain, optional lowpass, pan, reverb send. o: {t, gain, rate, x, z, ref, roll, pan, bus, send, pri, panTo, lp} */
  voice(buf, o) {
    if (!buf) return null; const ac = this.ac, now = ac.currentTime, t = Math.max(now, o.t ?? now), rate = o.rate || 1, dur = buf.duration / rate; let g = o.gain ?? 1, pan = o.pan || 0, lp = o.lp || 20000, d = 0;
    if (o.x !== undefined) { const S = this.at(o.x, o.z, o.ref || 5, o.roll || 1); g *= S.g; pan += S.pan; lp = Math.min(lp, S.lp); d = S.d; } if (g < 0.0004) return null;
    const s = this.slot(o.pri ?? 2, now); if (!s) return null; const src = ac.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate; let n = src; s.b = s.c = s.d = null;
    if (lp < 13000) { const f = s.b = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.4; n.connect(f); n = f; }
    const a = s.a = ac.createGain(); a.gain.value = g; n.connect(a); const p = s.c = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); if (o.panTo !== undefined) { p.pan.setValueAtTime(p.pan.value, t); p.pan.linearRampToValueAtTime(o.panTo, t + dur); } a.connect(p); p.connect(o.bus || this.world);
    const sd = (o.send ?? 0.1) + Math.min(0.55, d / 160); if (sd > 0.02) { const q = s.d = ac.createGain(); q.gain.value = sd; a.connect(q); q.connect(this.send); }
    src.start(t); s.on = true; s.pri = o.pri ?? 2; s.src = src; s.amp = a.gain; s.start = t; s.end = t + dur + 0.05; return s;
  }
  /** run fn after `sec` of audio time without timers */
  after(sec, fn) { const ac = this.ac; if (ac.state !== 'running') { fn(); return; } const k = ac.createConstantSource(); k.offset.value = 0; k.connect(ac.destination); k.onended = () => { k.disconnect(); fn(); }; k.start(); k.stop(ac.currentTime + sec); }
  destroy() { for (const s of this.srcs) { try { s.stop(); } catch { /* not started */ } s.disconnect(); } this.srcs.length = 0; for (const s of this.slots) if (s.on) { try { s.src.stop(); } catch { /* ended */ } this.free(s); } this.send.disconnect(); this.duck.disconnect(); this.near.disconnect(); this.vol.disconnect(); this.mute.disconnect(); }
}
