// Lake, stream, spring. createWater(ctx) -> {update, setLevel(k), waterSurfaceAt(x,z)}
// Two watertight meshes share one shader: the lake disc is cut out exactly along the stream ribbon's last rows, so there is
// no overlap, no z-fighting and no seam. Bed depth, current, foam and rock wakes are baked into two small data textures.
import * as THREE from 'three';
import { shaderMaterial } from '../core/shared.js';
import { heightAt, STREAM, streamInfo } from './height.js';
import * as L from './layout.js';
import { clamp, lerp, smoothstep, noise2 } from '../core/rng.js';
import { waterTextures } from './water_bake.js';
import { WATER_VERT, WATER_FRAG } from './water_glsl.js';
import { buildRocks } from './water_rocks.js';
import { createReflection } from './water_reflect.js';

const LAKE_DROP = 0.9, STREAM_DROP = 0.42, EXT = 10, PRE = 4.5, SUB = 3, LAT = 8, LAKE_R = 60;
const levelT = (k) => clamp((1 - k) / 0.55);            // 0 = full, 1 = drought level (k = 0.45)
let curT = 0;                                           // current level, module state so that waterSurfaceAt works anywhere

// drought surface per STREAM sample: the water ponds behind the sill at the mouth, then follows the bed down
let DRY_Y = new Float32Array(STREAM.length);
L.onLayout(() => { DRY_Y = new Float32Array(STREAM.length); curT = 0;
  const n = STREAM.length, e = STREAM[n - 1]; let y = L.LAKE.level - LAKE_DROP;
  for (let d = EXT; d > 0; d -= 1) y = Math.max(y, heightAt(e.x + e.tx * d, e.z + e.tz * d) + 0.13);
  for (let i = n - 1; i >= 0; i--) { const p = STREAM[i]; y = Math.max(y, heightAt(p.x, p.z) + 0.13, p.y - STREAM_DROP); DRY_Y[i] = y = Math.min(y, p.y); }
});
/** water surface height at xz with the current (seasonal) level, null when dry */
export function waterSurfaceAt(x, z) {
  const h = heightAt(x, z), st = streamInfo(x, z);
  if (st.d < 6) { const y = lerp(st.y, Math.min(st.y, DRY_Y[st.i]), curT); if (h < y) return y; }
  const l = L.LAKE.level - LAKE_DROP * curT;
  return Math.hypot(x - L.LAKE.x, z - L.LAKE.z) < 70 && h < l ? l : null;
}

/** centreline rows: a few metres above the spring, the stream itself (subdivided), a few metres out into the lake */
function buildPath() {
  const P = [], a = STREAM[0], n = STREAM.length, e = STREAM[n - 1], lake = L.LAKE.level, dry = lake - LAKE_DROP;
  for (let u = PRE; u > 0.01; u -= 0.75) P.push({ x: a.x - a.tx * u, z: a.z - a.tz * u, y: a.y, yd: DRY_Y[0], tx: a.tx, tz: a.tz, s: -u, hw: 4.6 });
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < SUB; k++) {
    const p = STREAM[i], q = STREAM[i + 1], t = k / SUB, tx = lerp(p.tx, q.tx, t), tz = lerp(p.tz, q.tz, t), l = Math.hypot(tx, tz);
    P.push({ x: lerp(p.x, q.x, t), z: lerp(p.z, q.z, t), y: lerp(p.y, q.y, t), yd: lerp(DRY_Y[i], DRY_Y[i + 1], t), tx: tx / l, tz: tz / l, s: lerp(p.s, q.s, t), hw: 5.2 });
  }
  let yd = DRY_Y[n - 1]; const ext = []; let run = dry;
  for (let d = EXT; d >= 0; d--) { run = Math.max(run, d > EXT - 3 ? dry : Math.min(DRY_Y[n - 1], heightAt(e.x + e.tx * d, e.z + e.tz * d) + 0.13)); ext[d] = run; }
  for (let d = 0; d <= EXT; d++) { yd = Math.min(yd, d ? (ext[d] * 2 + ext[Math.max(0, d - 1)] + ext[Math.min(EXT, d + 1)]) / 4 : yd); P.push({ x: e.x + e.tx * d, z: e.z + e.tz * d, y: lake, yd: d >= EXT - 2 ? dry : yd, tx: e.tx, tz: e.tz, s: e.s + d, hw: 5.2, ext: d }); }
  const sE = e.s; for (const p of P) { p.hw = lerp(p.hw, 7.5, smoothstep(sE - 16, sE - 3, p.s)); p.lake = smoothstep(sE - 15, sE - 3, p.s); }
  // speed and white water from the smoothed gradient, plus a few riffles
  for (let i = 0; i < P.length; i++) { const p = P[i], a0 = P[Math.max(0, i - 3)], b0 = P[Math.min(P.length - 1, i + 3)], sl = Math.max(0, (a0.y - b0.y) / (b0.s - a0.s)); p.sp = clamp(0.36 + 5.2 * Math.sqrt(sl), 0.36, 2.4) * (p.s < 0 ? 0.35 : lerp(0.35, 1, smoothstep(0, 7, p.s)));
    const rif = smoothstep(0.35, 0.75, noise2(p.s / 9, 3.3, 61)) * smoothstep(0.006, 0.02, sl) * 0.4; p.turb = p.s < 0 ? 0 : clamp(Math.max(smoothstep(0.024, 0.095, sl), rif)); }
  return { P, e, sE };
}
const pathAt = (P) => { let c = 0; return (s) => { if (s < P[c].s) c = 0; while (c < P.length - 2 && P[c + 1].s < s) c++; const a = P[c], b = P[c + 1], t = clamp((s - a.s) / (b.s - a.s)); return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), y: lerp(a.y, b.y, t), yd: lerp(a.yd, b.yd, t), tx: lerp(a.tx, b.tx, t), tz: lerp(a.tz, b.tz, t), turb: lerp(a.turb, b.turb, t), sp: lerp(a.sp, b.sp, t), s }; }; };

const COLS = [-1, -0.76, -0.52, -0.26, 0, 0.26, 0.52, 0.76, 1];
function buildGeometry({ P }) {
  const nr = P.length, nc = COLS.length, pos = [], aY = [], aS = [], aB = [], idx = [], dry = L.LAKE.level - LAKE_DROP;
  for (const p of P) for (const f of COLS) {
    const l = f * p.hw, edge = p.ext != null ? smoothstep(0.4, 1, Math.abs(f)) : 0; pos.push(p.x - p.tz * l, 0, p.z + p.tx * l);
    aY.push(p.y, edge >= 1 ? dry : lerp(p.yd, dry, edge)); aS.push(p.s, l, p.lake, p.turb); aB.push(p.tx, p.tz, p.hw);
  }
  for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j; idx.push(a, a + 1, a + nc, a + 1, a + nc + 1, a + nc); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aY', new THREE.Float32BufferAttribute(aY, 2)); g.setAttribute('aStrip', new THREE.Float32BufferAttribute(aS, 4)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(aB, 3)); g.setIndex(idx);
  // lake disc with a notch that reuses the ribbon's own edge vertices
  const C = L.LAKE, ring = [], V = (i, j) => { const k = (i * nc + j) * 3; return [pos[k], pos[k + 2]]; }; let first = 0; while (first < nr && Math.hypot(P[first].x - C.x, P[first].z - C.z) > LAKE_R - 1.5) first++;
  const left = [], right = []; for (let i = first; i < nr; i++) { left.push(V(i, 0)); right.push(V(i, nc - 1)); }
  const notch = [...right, ...COLS.slice(1, -1).map((_, j) => V(nr - 1, nc - 2 - j)), ...left.reverse()];      // in along one edge, across the last row, out along the other
  const ang = (q) => Math.atan2(q[1] - C.z, q[0] - C.x), wrap = (a) => ((a % 6.283185307) + 6.283185307) % 6.283185307, a0 = ang(notch[notch.length - 1]), a1 = ang(notch[0]);
  const ccw = wrap(a1 - a0), dirA = ccw > Math.PI ? 1 : -1, span = ccw > Math.PI ? ccw : 6.283185307 - ccw, NS = 72;
  for (let i = 1; i < NS; i++) { const a = a0 + dirA * span * i / NS; ring.push([C.x + Math.cos(a) * LAKE_R, C.z + Math.sin(a) * LAKE_R]); }
  const poly = [...notch, ...ring], v2 = poly.map((q) => new THREE.Vector2(q[0], q[1])), tri = THREE.ShapeUtils.triangulateShape(v2, []), lp = [], ly = [], li = [];
  for (const q of poly) { lp.push(q[0], 0, q[1]); ly.push(L.LAKE.level, dry); }
  for (const t of tri) { const [a, b, c] = t, s = (v2[b].x - v2[a].x) * (v2[c].y - v2[a].y) - (v2[b].y - v2[a].y) * (v2[c].x - v2[a].x); if (s > 0) li.push(a, c, b); else li.push(a, b, c); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('aY', new THREE.Float32BufferAttribute(ly, 2)); lg.setIndex(li);
  lg.boundingSphere = new THREE.Sphere(new THREE.Vector3(C.x, C.level, C.z), LAKE_R + 2);
  g.computeBoundingSphere(); g.boundingSphere.radius += 9;
  return { stream: g, lake: lg };
}

function dataTex(w, h, data) { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

/** strip texture over (s, lateral): R bed minus full surface, G white water, B speed, A sideways speed around stones */
function bakeStrip(path, rocks, maxTex) {
  const { P } = path, W = Math.min(3072, maxTex), H = 64, s0 = P[0].s, s1 = P[P.length - 1].s, len = s1 - s0, hf = THREE.DataUtils.toHalfFloat, out = new Uint16Array(W * H * 4), at = pathAt(P), sorted = [...rocks].sort((a, b) => a.s - b.s); let lo = 0;
  for (let i = 0; i < W; i++) {
    const s = s0 + (i + 0.5) / W * len, p = at(s); while (lo < sorted.length && sorted[lo].s < s - 9) lo++;
    for (let j = 0; j < H; j++) {
      const lat = ((j + 0.5) / H - 0.5) * 2 * LAT, bed = heightAt(p.x - p.tz * lat, p.z + p.tx * lat) - p.y, core = clamp(1 - (lat / 4.7) ** 2);
      let sp = p.sp * (0.22 + 0.78 * core), side = 0, foam = p.turb * (0.45 + 0.55 * core) * (0.72 + 0.5 * noise2(s / 2.1, lat / 1.3, 17));
      const vf = smoothstep(0.3, 1.5, p.sp);
      for (let k = lo; k < sorted.length && sorted[k].s < s + 3; k++) { const r = sorted[k]; if (r.up < -0.1) continue; const ds = s - r.s, dl = lat - r.lat, d = Math.hypot(ds, dl) - r.r;
        if (r.still) { foam = Math.max(foam, 0.0); continue; }
        const near = Math.exp(-((Math.max(d, 0) / 0.20) ** 2)) * (ds < 0.2 ? 1 : 0.6); let wake = 0;
        if (ds > 0) { const wv = r.r * 0.9 + ds * 0.17, ln = 0.8 + r.r * 4.2 * p.sp; wake = Math.exp(-ds / ln) * Math.max(0.55 * Math.exp(-((dl / wv) ** 2)), Math.exp(-(((Math.abs(dl) - wv) / 0.2) ** 2))); }
        foam = Math.max(foam, clamp(vf * (0.92 * near + 0.75 * wake))); sp *= 1 - 0.55 * Math.min(1, wake + near * 0.5); side += (dl < 0 ? -1 : 1) * p.sp * 0.7 * Math.exp(-((d / 0.55) ** 2)) * (ds < 0 ? 1 : -0.35); }
      if (s < 1) { const dd = Math.hypot(s + 2.95, lat); foam = Math.max(foam, 0.95 * Math.exp(-((dd / 0.62) ** 2)), 0.42 * Math.exp(-((dd / 1.7) ** 2))); sp = Math.max(sp, 0.3); }          // where the trickle lands
      const o = (j * W + i) * 4; out[o] = hf(bed); out[o + 1] = hf(clamp(foam)); out[o + 2] = hf(sp); out[o + 3] = hf(clamp(side, -1.5, 1.5));
    }
  }
  return { tex: dataTex(W, H, out), map: new THREE.Vector3(-s0, 1 / len, 1 / (2 * LAT)) };
}
/** lake texture: R bed height, GB current (the stream's jet), A white water */
function bakeLake(path) {
  const N = 384, half = 70, x0 = L.LAKE.x - half, z0 = L.LAKE.z - half, hf = THREE.DataUtils.toHalfFloat, out = new Uint16Array(N * N * 4), { P, e, sE } = path, at = pathAt(P), vEnd = at(sE).sp;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + (i + 0.5) / N * 2 * half, z = z0 + (j + 0.5) / N * 2 * half, dx = x - e.x, dz = z - e.z, al = dx * e.tx + dz * e.tz, la = -dx * e.tz + dz * e.tx; let fx = 0, fz = 0, foam = 0;
    if (al >= 0 && al < 46) { const w = 3.1 + 0.26 * al, sp = Math.max(vEnd, 0.75) * Math.exp(-al / 15) * Math.exp(-((la / w) ** 2)) * smoothstep(46, 30, al), sx = la / w * 0.22; fx = (e.tx - e.tz * sx) * sp; fz = (e.tz + e.tx * sx) * sp; foam = 0.34 * Math.exp(-al / 9) * Math.max(Math.exp(-(((Math.abs(la) - w * 0.72) / 0.9) ** 2)), 0.35 * Math.exp(-((la / w) ** 2))); }
    else if (al < 0 && al > -45 && Math.abs(la) < 22) { const st = streamInfo(x, z); if (st.d < 8) { const q = STREAM[st.i], r = at(q.s), v = Math.max(r.sp, 0.75 * smoothstep(-8, 0, al)) * (0.12 + 0.88 * clamp(1 - (st.d / 4.7) ** 2)); fx = q.tx * v; fz = q.tz * v; foam = Math.max(0.6 * r.turb, 0.34 * smoothstep(-6, 0, al) * Math.max(Math.exp(-(((st.d - 2.2) / 0.9) ** 2)), 0.35)); } }
    const o = (j * N + i) * 4; out[o] = hf(heightAt(x, z)); out[o + 1] = hf(fx); out[o + 2] = hf(fz); out[o + 3] = hf(foam);
  }
  return { tex: dataTex(N, N, out), box: new THREE.Vector4(x0, z0, 1 / (2 * half), 1 / (2 * half)) };
}

export function createWater(ctx) {
  curT = 0;                                             // module state: a rebuilt world starts at the normal level until setLevel()
  const path = buildPath(), P = path.P, at = pathAt(P), rk = buildRocks(ctx, P, at, heightAt), geo = buildGeometry(path), T = waterTextures(ctx.renderer), strip = bakeStrip(path, rk.rocks, ctx.renderer.capabilities.maxTextureSize), lk = bakeLake(path);
  const uni = { tWave: { value: T.wave }, tDetail: { value: T.detail }, tLake: { value: lk.tex }, tStrip: { value: strip.tex }, uStripMap: { value: strip.map }, uLakeBox: { value: lk.box }, uLvl: { value: new THREE.Vector4(0, L.LAKE.level, 0, 0) },
    uScrA: { value: new THREE.Vector4() }, uScrB: { value: new THREE.Vector4() }, uWx: { value: new THREE.Vector4(2, 0.2, 0, 0) }, uMoonCol: { value: new THREE.Color().setRGB(0.20, 0.25, 0.35, THREE.LinearSRGBColorSpace) }, tRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() } };
  const STEPS = { low: [4, 5.2], medium: [6, 2.7], high: [8, 2.05] }, defs = (q, stream) => ({ REFL_STEPS: STEPS[q][0], REFL_GROW: STEPS[q][1].toFixed(2), PLANAR: '', ...(stream ? { STREAM: '' } : {}) });
  const mk = (stream) => shaderMaterial({ uniforms: uni, defines: defs(ctx.quality, stream), vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const stream = new THREE.Mesh(geo.stream, mk(true)), lake = new THREE.Mesh(geo.lake, mk(false)); stream.name = 'stream'; lake.name = 'lake';
  for (const m of [stream, lake]) { m.renderOrder = -5; m.matrixAutoUpdate = false; m.receiveShadow = m.castShadow = false; }       // before every other transparent object
  rk.trickle.renderOrder = -4; ctx.scene.add(lake, stream, rk.mesh, rk.trickle);
  const refl = createReflection(ctx, [lake, stream, rk.trickle]); uni.uReflMat.value = refl.texMat;

  // ---------------- interaction spots: ids never change, positions follow the water line
  const spots = [], lakeC = L.LAKE;
  const shore = (x, z, dx, dz, y, max) => { for (let d = 0; d < max; d += 0.2) { const h = heightAt(x + dx * d, z + dz * d); if (h > y + 0.03) { const e = d + 0.35; return [x + dx * e, z + dz * e, heightAt(x + dx * e, z + dz * e)]; } } return null; };
  const sE = path.sE; for (let i = 0, s = 6; s < sE - 6; s += 7, i++) for (const side of [-1, 1]) spots.push({ id: `water:stream:${i}:${side < 0 ? 'l' : 'r'}`, src: 'stream', at: (t) => { const q = at(s), y = lerp(q.y, q.yd, t); return shore(q.x, q.z, -q.tz * side, q.tx * side, y, 7); } });
  const NL = 44; for (let i = 0; i < NL; i++) { const a = i / NL * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a); spots.push({ id: `water:lake:${i}`, src: 'lake', at: (t) => { const r = shore(lakeC.x + cx * 26, lakeC.z + cz * 26, cx, cz, lakeC.level - LAKE_DROP * t, 38); if (!r) return null; const st = streamInfo(r[0], r[1]); return st.d < 6 ? null : r; } }); }
  spots.push({ id: 'water:spring', src: 'spring', at: (t) => { const q = at(1.6); return shore(q.x, q.z, q.tz, -q.tx, lerp(q.y, q.yd, t), 6); } });
  let spotT = -1; const placeSpots = (t) => { if (!ctx.interact || Math.abs(t - spotT) < 0.02) return; const init = spotT < 0; spotT = t;
    for (const s of spots) { const p = s.at(t); if (init) { if (!p) { s.off = true; continue; } s.o = ctx.interact.add({ id: s.id, kind: 'water', x: p[0], z: p[1], y: p[2], r: s.src === 'spring' ? 2.6 : 2.3, data: { source: s.src } }); } else if (s.o && p) { ctx.interact.move(s.id, p[0], p[1]); s.o.y = p[2]; } } };

  // ---------------- state
  let target = 0, ice = -1, season = null, lastClock = -1, quality = ctx.quality, scx = 0, scz = 0;
  const lvl = uni.uLvl.value, A = uni.uScrA.value, B = uni.uScrB.value, wx = uni.uWx.value, fr1 = (v) => v - Math.floor(v);
  const api = {
    /** 1 = normal, 0.45 = summer drought. The first call (or a season change) jumps, later calls ease over some seconds. */
    setLevel(k) { target = levelT(k); if (season === null || season !== ctx.env.season) curT = target; placeSpots(target); },
    waterSurfaceAt, meshes: { lake, stream, rocks: rk.mesh, trickle: rk.trickle },
    get ice() { return Math.max(0, ice); },
    /** optional: free the GPU objects of this instance (the two shared detail textures stay cached) */
    dispose() { for (const m of [lake, stream, rk.mesh, rk.trickle]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } lk.tex.dispose(); strip.tex.dispose(); refl.dispose(); },
    update(dt) {
      const e = ctx.env, clock = e.day * 24 + e.hour, jump = Math.abs(clock - lastClock) > 0.75 || season !== e.season; lastClock = clock; season = e.season;
      curT = jump ? target : curT + clamp(target - curT, -dt * 0.05, dt * 0.05);
      // the sheet closes in hard frost and survives a mild noon
      const want = e.snow > 0.5 && e.temp < 0 ? 1 : e.snow > 0.5 && e.temp < 6 ? (ice < 0 ? 0.75 : Math.max(ice, 0.7)) : 0;
      ice = ice < 0 || jump ? want : ice + clamp(want - ice, -dt * 0.02, dt * 0.02);
      const w = Math.hypot(e.wind.x, e.wind.y), wd = Math.min(w, 9) * dt; const ux = w > 0.01 ? e.wind.x / w : 1, uz = w > 0.01 ? e.wind.y / w : 0; scx += ux * wd; scz += uz * wd;
      const base = e.time; // ripples also creep on their own, so a calm lake is never frozen
      A.set(fr1(-scx * 0.083 * 0.30 + base * 0.0061), fr1(-scz * 0.083 * 0.30 - base * 0.0043), fr1(-(0.79 * scx + 0.61 * scz) * 0.217 * 0.22 - base * 0.013), fr1(-(-0.61 * scx + 0.79 * scz) * 0.217 * 0.22 + base * 0.011));
      B.set(fr1(-(-0.52 * scx - 0.85 * scz) * 0.61 * 0.17 + base * 0.027), fr1(-(0.85 * scx - 0.52 * scz) * 0.61 * 0.17 + base * 0.021), scx * 0.021 * 0.55, scz * 0.021 * 0.55);
      wx.set(w, clamp(e.cloud), e.night, smoothstep(0.55, 0.95, e.dry)); lvl.x = curT; lvl.y = L.LAKE.level - LAKE_DROP * curT; lvl.z = ice; rk.setLevelT(curT);
      if (ctx.quality !== quality) { quality = ctx.quality; for (const m of [lake, stream]) { m.material.defines = defs(quality, m === stream); m.material.needsUpdate = true; } }
      lvl.w = refl.update(lvl.y); uni.tRefl.value = refl.texture;
    },
  };
  placeSpots(0); return api;
}
