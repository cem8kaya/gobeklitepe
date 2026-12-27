// Natural soundscape and foley, pure WebAudio synthesis: no samples, no network, no music.
//   const audio = createAudio(ctx); audio.start() after a user gesture; audio.update(dt) every frame (dt = 0 while paused)
//   audio.play(name, {x, z, gain, pitch}) names: see FOLEY / ALIAS in foley.js; unknown names are ignored
//   audio.setVolume(0..1), audio.setMuted(bool), audio.dispose()
// options (tests only): {context: OfflineAudioContext, sync: true, solo: 'beds'|'calls'|'foley'}
import { Engine, Bank, LOOK } from './engine.js';
import { Beds, defineBeds } from './beds.js';
import { Calls, defineCalls } from './fauna.js';
import { FOLEY, ALIAS } from './foley.js';
import { groundMask, streamInfo } from '../world/height.js';
import { LAKE, ENCLOSURE, KARAHAN, SAYBURC, HOUSES, ZONES } from '../world/layout.js';
import { SEASONS } from '../data/seasons.js';
import { sunTimes } from '../core/astro.js';
import { clamp, smoothstep } from '../core/rng.js';

const CTL = 0.08;                                              // control interval (s)
let sharedAC = null, sharedBank = null, owner = null;          // one AudioContext and one set of rendered sounds survive world rebuilds
const makeBank = (seed) => { const b = new Bank(seed + 7001); defineBeds(b); for (const k in FOLEY) b.def('f:' + k, { make: FOLEY[k].make, n: FOLEY[k].n, uses: 5 }); defineCalls(b); return b; };
const FIRST = ['tx:pink', 'tx:brown', 'tx:babble', 'tx:leaves', 'tx:flame', 'g:crackle', 'g:pop', 'g:plip', 'f:step:grass', 'f:step:earth', 'f:step:stone', 'f:step:gravel', 'f:step:water', 'f:pick', 'f:branch', 'f:stone', 'f:rub', 'f:cloth', 'f:bow', 'f:bowDraw', 'f:arrowHit', 'f:spear', 'f:drink', 'f:splash', 'f:eat', 'g:lap'];

export function createAudio(ctx, { context = null, sync = false, solo = null } = {}) {
  const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null, usable = !!context || !!AC;
  const bank = context ? makeBank(ctx.seed || 1) : (sharedBank ||= makeBank(ctx.seed || 1)), id = {};
  let ac = null, E = null, beds = null, calls = null, started = false, dead = false, hidden = false, muted = false, volume = 0.8, quietSince = -1, lastCtl = -1, side = 1, nag = 0, warmed = false, armed = false; const offs = [];
  // shared control state, reused every tick
  const s = { seed: ((ctx.seed || 1) % 997) * 3.7, wind: 0, windSide: 0, rain: 0, storm: 0, snow: 0, snowfall: 0, dry: 0, temp: 15, winter: 0, water: 1, night: 0, dawn: 0, day: 0, dusk: 0, cool: 1, calm: 1, indoor: 0, pit: 0, stone: 0, grass: 0, trees: 0, leafOn: 1, fertile: 0, sd: 1e3, si: 0, ld: 1e3, la: 0, cicada: 0, fires: null, paused: false, season: 'spring', pick: (a, b, c, d) => (s.season === 'spring' ? a : s.season === 'summer' ? b : s.season === 'autumn' ? c : d) };

  function sense(dt) { const e = ctx.env, p = ctx.playerPos, x = p.x, z = p.z, S = SEASONS[e.season] || SEASONS.spring, m = ctx.camera?.matrixWorld?.elements; E.listener(x, z, m ? m[0] : 1, m ? m[2] : 0);
    const wx = e.wind?.x || 0, wz = e.wind?.y || 0; s.wind = Math.hypot(wx, wz); s.windSide = s.wind > 0.05 ? -(wx * E.L.rx + wz * E.L.rz) / s.wind : 0; s.season = e.season; s.rain = clamp(e.rain || 0); s.storm = clamp(e.storm || 0); s.snow = clamp(e.snow || 0); s.snowfall = clamp(e.snowfall || 0); s.dry = clamp(e.dry || 0); s.temp = e.temp ?? 15; s.winter = Math.max(e.season === 'winter' ? 1 : 0, 0.6 * s.snow); s.water = S.water ?? 1; s.night = clamp(e.night || 0);
    const h = e.hour, T = e.rise && e.set ? e : sunTimes(e.season), R = T.rise, Q = T.set; s.dawn = smoothstep(R - 1.2, R - 0.4, h) * (1 - smoothstep(R + 1.3, R + 3, h)); s.day = smoothstep(R + 0.6, R + 2.4, h) * (1 - smoothstep(Q - 1.2, Q - 0.1, h)); s.dusk = smoothstep(Q - 1.4, Q - 0.4, h) * (1 - smoothstep(Q + 0.4, Q + 1.4, h));
    s.cool = 1 - 0.85 * smoothstep(24, 34, s.temp); s.calm = (1 - 0.8 * s.rain) * (1 - 0.65 * s.storm) * (1 - 0.6 * s.snowfall) * (1 - 0.7 * smoothstep(5, 13, s.wind));
    // rooms: indoors muffles the world, sunken stone rooms cut the wind and answer with a short reflection
    let inn = 0; for (const H of HOUSES) { const d = Math.hypot(x - H.x, z - H.z); if (d < H.r + 1) inn = Math.max(inn, smoothstep(H.r + 0.6, H.r - 0.5, d)); } if (ctx.arch?.shelterAt) inn = Math.max(inn, ctx.arch.shelterAt(x, z)); s.indoor += (inn - s.indoor) * Math.min(1, dt * 5);
    let st = 0; for (const K of [ENCLOSURE, KARAHAN, SAYBURC]) { const d = Math.hypot(x - K.x, z - K.z); if (d < K.rOuter + 3) st = Math.max(st, smoothstep(K.rOuter + 1.5, K.rInner - 1, d) * (K === SAYBURC ? 0.55 : 1)); } s.stone += (st - s.stone) * Math.min(1, dt * 4); s.pit = s.stone;
    const g = groundMask(x, z); s.fertile = g.fertile; s.grass = clamp(0.25 + 0.75 * g.fertile + 0.3) * (1 - 0.75 * g.rock) * (1 - 0.8 * g.village) * (0.55 + 0.6 * s.dry) * (1 - 0.85 * s.snow) * (1 - 0.5 * s.rain) * (1 - s.stone);
    let t = 0; for (const k of ['almond', 'pistachio', 'oak', 'hawthorn']) for (const Z of ZONES[k]) { const d = Math.hypot(x - Z.x, z - Z.z); if (d < Z.r + 25) t = Math.max(t, smoothstep(Z.r + 25, Z.r * 0.6, d)); } s.trees = t * (1 - 0.5 * s.indoor); s.leafOn = e.season === 'winter' ? 0.14 : e.season === 'autumn' ? 0.9 : 0.75;
    const si = streamInfo(x, z); s.sd = si.d; s.si = si.i; s.ld = Math.abs(Math.hypot(x - LAKE.x, z - LAKE.z) - LAKE.r); s.la = Math.atan2(z - LAKE.z, x - LAKE.x);
    s.cicada = e.season === 'summer' ? s.day * smoothstep(23, 31, s.temp) * (1 - s.rain) * (1 - s.storm) : 0; s.fires = ctx.fires || null; }

  function warm() { if (warmed) return; warmed = true; bank.env = ctx.env; const e = ctx.env.season; for (const k of FIRST) bank.want(k); if (e === 'winter') bank.want('f:step:snow', true); if (e === 'summer') bank.want('tx:cicada'); if (e !== 'winter') { bank.want('tx:rain'); bank.want('g:drop'); bank.want('g:dripRoof'); } if (e !== 'spring') { bank.want('thunder:mid'); bank.want('thunder:far'); } for (const k in FOLEY) bank.want('f:' + k); if (!context) for (const k of ['gazelle', 'boar', 'aurochsLow', 'sheep', 'boarSqueal', 'growl', 'snarl', 'distress', 'leopard', 'onager', 'aurochs', 'yelp', 'fox', 'crane']) bank.want('c:' + k); }

  const wantSound = () => started && !dead && !hidden && !muted && volume > 0.001;
  function gate(tau = 0.06) { if (!E) return; const p = E.mute.gain, t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(wantSound() ? 1 : 0, t, tau); quietSince = wantSound() ? -1 : t; }
  const wake = () => { if (wantSound() && ac && ac.state !== 'running' && ac.state !== 'closed' && !context) ac.resume?.().catch(() => {}); };
  const listen = (target, type, fn, opt) => { target.addEventListener(type, fn, opt); offs.push(() => target.removeEventListener(type, fn, opt)); };
  function onVisibility() { hidden = document.hidden; gate(0.02); if (hidden) E.after(0.12, () => { if (hidden && owner === id && !dead) ac.suspend?.().catch(() => {}); }); else wake(); }

  function start() {
    if (dead || !usable) return; if (started) { wake(); return; }
    if (!context && !allowed()) { if (!armed) { armed = true; for (const t of ['pointerdown', 'keydown', 'touchend']) listen(window, t, start, { passive: true, capture: true }); } return; } // no gesture yet: begin with the first one
    try { ac = context || (sharedAC && sharedAC.state !== 'closed' ? sharedAC : (sharedAC = new AC({ latencyHint: 'interactive' }))); E = new Engine(ac, ctx.seed || 1); } catch { ac = E = null; return; } // no audio device: stay silent
    started = true; owner = id; bank.env = ctx.env; E.vol.gain.value = Math.pow(volume, 1.5); warm(); beds = new Beds(E, bank); calls = new Calls(E, bank); lastCtl = -1; if (sync) bank.drain();
    const flash = (d) => { if (live()) beds.flash({ ext: true, ...(d || {}) }, ac.currentTime, s); };
    offs.push(ctx.on('lightning', flash), ctx.on('sky:lightning', flash), ctx.on('fauna:call', (d) => { if (live()) calls.onCall(d, ac.currentTime); }), ctx.on('fauna:attack', (d) => { if (live()) calls.onAttack(d, ac.currentTime); }), ctx.on('fauna:died', (d) => { if (live()) calls.onDied(d, ac.currentTime, play); }), ctx.on('fauna:flee', (d) => { if (live()) calls.onFlee(d, ac.currentTime, play); }));
    if (!context && typeof document !== 'undefined') { hidden = document.hidden; listen(document, 'visibilitychange', onVisibility); for (const t of ['pointerdown', 'keydown', 'touchend']) listen(window, t, wake, { passive: true, capture: true }); }
    gate(0.5); wake();
  }
  const allowed = () => typeof navigator === 'undefined' || navigator.userActivation?.hasBeenActive !== false;
  const live = () => started && !dead && (context || ac.state === 'running');

  /** dt = 0 means paused: beds go on softly, nothing new is called out */
  function update(dt) {
    if (dead) return; if (!started) { if (usable && !context) { warm(); bank.work(4); } return; }
    if (!wantSound() && !context) { if (quietSince >= 0 && ac.state === 'running' && ac.currentTime - quietSince > 4) ac.suspend?.().catch(() => {}); return; }
    if (!context && ac.state !== 'running') { if ((nag += dt) > 1.5 && allowed()) { nag = 0; wake(); } return; } if (sync) bank.drain(); else bank.work(dt > 0 ? 2.5 : 6);
    const now = ac.currentTime; if (lastCtl >= 0 && now - lastCtl < CTL) return; const d = lastCtl < 0 ? CTL : Math.min(0.5, now - lastCtl); lastCtl = now; s.paused = !(dt > 0); E.sweep(now); sense(d);
    E.to(E.duck.gain, s.paused ? 0.4 : 1, 0.35); E.to(E.walls.frequency, (20000 - 8500 * s.snow) * (1 - s.indoor) + 1500 * s.indoor, 0.15); E.to(E.world.gain, 1 - 0.42 * s.indoor, 0.2); E.to(E.airG.gain, 0.42 * (1 - 0.75 * s.indoor) * (1 - 0.55 * s.snow) * (1 - 0.6 * s.stone), 0.3); E.to(E.stoneG.gain, 1.5 * s.stone + 0.28 * s.indoor, 0.3);
    if (s.storm > 0.2) { bank.want('thunder:mid'); bank.want('thunder:far'); bank.want('thunder:near'); } if (s.rain > 0) { bank.want('tx:rain'); bank.want('g:drop'); bank.want('g:dripRoof'); }
    if (!solo || solo === 'beds') beds.update(s, now, d); if (!solo || solo === 'calls') calls.update(s, now, d, LOOK);
  }

  /** one-shot. Without x, z it sounds at the player. */
  function play(name, o) { if (!live() || hidden || muted) return; const key = FOLEY[name] ? name : ALIAS[name], F = FOLEY[key]; if (!F) return; const b = bank.get('f:' + key, true), r = E.r; if (!b) return; const step = key.startsWith('step:'); if (step) side = -side; const at = o && Number.isFinite(o.x) && Number.isFinite(o.z);
    E.voice(b, { t: ac.currentTime + (o?.delay || 0) + 0.003, x: at ? o.x : undefined, z: at ? o.z : undefined, ref: F.ref, roll: 1.15, gain: F.g * (o?.gain ?? 1) * (0.84 + 0.32 * r()), rate: clamp((o?.pitch || 1) * (0.94 + 0.12 * r()), 0.25, 4), pan: step ? side * (0.05 + 0.07 * r()) : (r() - 0.5) * 0.08, lp: step ? 7000 + 11000 * r() : 20000, bus: E.near, send: 0.05, pri: step ? 3 : 4 }); }

  function setVolume(v) { const was = wantSound(); volume = clamp(+v || 0); if (!E) return; E.to(E.vol.gain, Math.pow(volume, 1.5), 0.08); if (was !== wantSound()) { gate(); wake(); } }
  function setMuted(b) { muted = !!b; if (E) { gate(); wake(); } }
  /** end of this world: fade, stop every source, drop listeners, put the shared context to sleep unless a newer instance took over */
  function dispose() { if (dead) return; if (started) gate(0.012); dead = true; for (const f of offs) f(); offs.length = 0; if (!started) return; const e = E, c = ac; const end = () => { e.destroy(); if (owner === id) { owner = null; if (!context) c.suspend?.().catch(() => {}); } }; if (context) e.destroy(); else e.after(0.08, end); }

  return { start, update, play, setVolume, setMuted, dispose, names: Object.keys(FOLEY), get stats() { return E ? { active: E.active, peak: E.peakActive, dropped: E.dropped, pending: bank.q.length, state: ac.state, s } : null; } };
}
