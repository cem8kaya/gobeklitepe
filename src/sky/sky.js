// Sky, sun, moon, stars, clouds and the two scene lights. See glsl.js / atmos.js for sources and licences.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { U, shaderMaterial } from '../core/shared.js';
import { mulberry32, clamp, lerp, smoothstep, noise2 } from '../core/rng.js';
import { SEASONS } from '../data/seasons.js';
import { tables, setAir, radiance, transmittance, TW, TH, MW, MH } from './atmos.js';
import { STARS_B64, STAR_COUNT, GALACTIC, OBLIQUITY, MW_B64, MW_W, MW_H, MW_BMAX } from './skydata.js';
import * as G from './glsl.js';

const LAT = 37.22 * Math.PI / 180, SL = Math.sin(LAT), CL = Math.cos(LAT);
const Q = {
  high: { cloud: 1024, slices: 24, steps: 22, lsteps: 5, sky: 256, skySteps: 26, map: 2048, half: 36, faint: 5200, mw: 1024 },
  medium: { cloud: 704, slices: 20, steps: 15, lsteps: 4, sky: 192, skySteps: 20, map: 1024, half: 34, faint: 3200, mw: 768 },
  low: { cloud: 384, slices: 12, steps: 8, lsteps: 2, sky: 128, skySteps: 14, map: 512, half: 22, faint: 900, mw: 512 },
};
const E0 = 3.75;                 // sun irradiance above the air, in three.js light units
const GAIN = 3.3, ADAPT = 0.64;   // sky brightness gain at noon, strength of the "eye adaptation" towards night
const MOON = 6e-4;              // moon / sun irradiance ratio used by the sky (far above reality, the night has to be playable)
const MOON_E = 0.70;             // moonlight on the ground, light units
const LREF = 0.085;              // mean noon sky luminance before GAIN
const MOON_R = 0.0145;           // drawn moon radius (rad), about 3x life size
const MU = [0.026, 0.105, 0.29, 0.6, 1], WMU = MU.map((m) => m ** 0.45), IW = [0.0021, 0.0179, 0.079, 0.221, 0.18]; // elevations sampled on the CPU, cosine weights
const AZ = [0.8, 0, -0.8];
/** low-sun grade: k = 0..1 strength, y = view elevation. Warmer at the horizon, bluer above; stands in for what 3-wavelength scattering misses. Same formula in SKYVIEW_FRAG. */
const gradeAt = (y, k, c) => 1 + k * lerp(c === 0 ? 0.10 : c === 1 ? -0.03 : -0.10, c === 0 ? -0.34 : c === 1 ? -0.03 : 0.30, smoothstep(0.02, 0.5, y));
const lum = (a) => a[0] * 0.21 + a[1] * 0.72 + a[2] * 0.07;
// least squares for "horizon + (zenith - horizon) * pow(h, .45)", the gradient used by skyColor() in the shared GLSL
const LS = (() => { let a = 0, b = 0, d = 0; for (let i = 0; i < 5; i++) { const w = WMU[i], q = i === 0 ? 2 : 1; a += q * (1 - w) ** 2; b += q * (1 - w) * w; d += q * w * w; } const det = a * d - b * b; return [d / det, -b / det, a / det]; })();
const fromB64 = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const BV = [[-0.4, 0.60, 0.72, 1], [0, 0.78, 0.86, 1], [0.35, 1, 0.97, 0.94], [0.65, 1, 0.90, 0.76], [1.0, 1, 0.80, 0.56], [1.5, 1, 0.66, 0.38], [2.01, 1, 0.52, 0.26]];
function bvColor(bv, out, k) { let i = 0; while (i < BV.length - 2 && bv > BV[i + 1][0]) i++; const a = BV[i], b = BV[i + 1], t = clamp((bv - a[0]) / (b[0] - a[0])); for (let c = 0; c < 3; c++) out[k + c] = lerp(a[c + 1], b[c + 1], t); }

function starGeometry(faint, seed) {
  const d = fromB64(STARS_B64), n = STAR_COUNT + faint, p = new Float32Array(n * 3), s = new Float32Array(n * 4), rng = mulberry32(seed + 71);
  for (let i = 0; i < STAR_COUNT; i++) { const k = i * 6, ra = (d[k] | d[k + 1] << 8) / 65535 * Math.PI * 2, de = ((d[k + 2] | d[k + 3] << 8) / 65535 - 0.5) * Math.PI;
    p[i * 3] = Math.cos(de) * Math.cos(ra); p[i * 3 + 1] = Math.cos(de) * Math.sin(ra); p[i * 3 + 2] = Math.sin(de); bvColor(d[k + 5] / 255 * 2.4 - 0.4, s, i * 4); s[i * 4 + 3] = d[k + 4] / 255 * 7.8 - 1.5; }
  // stars just below the catalogue limit: random, but crowded towards the galactic plane and centre like the real ones
  for (let i = STAR_COUNT; i < n; i++) { const wide = rng() < 0.42, l = (rng() < 0.5 ? (rng() + rng() + rng() - 1.5) * 1.5 : rng() * 2 * Math.PI), sb = wide ? rng() * 2 - 1 : Math.sin(clamp((rng() + rng() + rng() - 1.5) * 0.28, -1.5, 1.5)), cb = Math.sqrt(1 - sb * sb), a = cb * Math.cos(l), b = cb * Math.sin(l);
    for (let c = 0; c < 3; c++) p[i * 3 + c] = GALACTIC[c] * a + GALACTIC[3 + c] * b + GALACTIC[6 + c] * sb; bvColor(rng() * 1.3 - 0.1, s, i * 4); s[i * 4 + 3] = 6.2 + Math.pow(rng(), 0.6) * 0.9; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aStar', new THREE.BufferAttribute(s, 4)); return g;
}

export function createSky(ctx) {
  const { renderer, scene } = ctx, q = Q[ctx.quality] || Q.high, env = ctx.env;
  scene.background = null; renderer.setClearColor(0x000000, 1);
  const V = () => new THREE.Vector3(), HF = THREE.HalfFloatType, LIN = THREE.LinearFilter;
  const target = (w, h, type = HF, wrap = THREE.ClampToEdgeWrapping) => { const t = new THREE.WebGLRenderTarget(w, h, { type, format: THREE.RGBAFormat, minFilter: LIN, magFilter: LIN, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }); t.texture.wrapS = wrap; t.texture.colorSpace = THREE.NoColorSpace; return t; };
  const quad = new FullScreenQuad();
  const passMat = (fragmentShader, uniforms, defines = {}) => shaderMaterial({ vertexShader: G.QUAD_VERT, fragmentShader, uniforms, defines, fog: false, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  function pass(mat, rt, layer = 0) { quad.material = mat; renderer.setRenderTarget(rt, layer); quad.render(renderer); }
  function begin() { begin.rt = renderer.getRenderTarget(); begin.ac = renderer.autoClear; begin.sh = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; }
  function end() { renderer.setRenderTarget(begin.rt); renderer.autoClear = begin.ac; renderer.shadowMap.autoUpdate = begin.sh; }

  // ---- lookup tables ----
  const half = (src, w, h) => { const d = new Uint16Array(w * h * 4), t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, HF); t.minFilter = t.magFilter = LIN; t.userData.fill = () => { for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(src[i]); t.needsUpdate = true; }; return t; };
  const tT = half(tables.T, TW, TH), tM = half(tables.M, MW, MH);
  const skyRT = target(q.sky, 128, HF, THREE.RepeatWrapping);
  const skyMat = passMat(G.SKYVIEW_FRAG, { tT: { value: tT }, tM: { value: tM }, uMieS: { value: V() }, uMieA: { value: V() }, uMieH: { value: 1.2 }, uMieG: { value: 0.78 }, uES: { value: V() }, uEM: { value: V() }, uSD: { value: V() }, uMD: { value: V() }, uGrade: { value: 0 } }, { SK_STEPS: q.skySteps });
  begin();
  // 3D noise
  const N3 = 64, nRT = new THREE.WebGL3DRenderTarget(N3, N3, N3, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false }); const nt = nRT.texture; nt.minFilter = nt.magFilter = LIN; nt.wrapS = nt.wrapT = nt.wrapR = THREE.RepeatWrapping; nt.generateMipmaps = false;
  const nMat = passMat(G.NOISE3D_FRAG, { uZ: { value: 0 } }); for (let z = 0; z < N3; z++) { nMat.uniforms.uZ.value = (z + 0.5) / N3; pass(nMat, nRT, z); }
  // Milky Way + moon maps
  const raw = fromB64(MW_B64), m8 = new Uint8Array(MW_W * MW_H); for (let i = 0; i < m8.length; i++) m8[i] = ((i & 1 ? raw[i >> 1] >> 4 : raw[i >> 1] & 15)) * 17;
  const mapT = new THREE.DataTexture(m8, MW_W, MW_H, THREE.RedFormat, THREE.UnsignedByteType); mapT.minFilter = mapT.magFilter = LIN; mapT.wrapS = THREE.RepeatWrapping; mapT.needsUpdate = true;
  const mwRT = target(q.mw, q.mw / 4, HF, THREE.RepeatWrapping), moonRT = target(256, 256); const mwMat = passMat(G.MILKY_FRAG, { tMap: { value: mapT }, uB: { value: MW_BMAX } }), moMat = passMat(G.MOON_FRAG, {});
  pass(mwMat, mwRT); pass(moMat, moonRT); end(); nMat.dispose(); mwMat.dispose(); moMat.dispose(); mapT.dispose();

  // ---- clouds ----
  let cA = target(q.cloud, q.cloud), cB = target(q.cloud, q.cloud), cC = target(q.cloud, q.cloud); const cS = target(q.cloud, q.cloud); cS.scissorTest = true; // shown before, shown now, next; cS = raw march
  const blMat = passMat(G.RESOLVE_FRAG, { t: { value: cS.texture }, uPx: { value: 1 / q.cloud } });
  const clMat = passMat(G.CLOUD_FRAG, { tN: { value: nt }, uOff: { value: new THREE.Vector2() }, uShape: { value: new THREE.Vector4() }, uKeyDir: { value: V() }, uKeyCol: { value: V() }, uCirCol: { value: V() }, uAmbTop: { value: V() }, uAmbBot: { value: V() }, uCir: { value: new THREE.Vector4() }, uFlat: { value: 0 }, uSpread: { value: 0.5 }, uFar: { value: 38 } },
    { SK_STEPS: q.steps, SK_LSTEPS: q.lsteps, ...(ctx.quality === 'low' ? { SK_LOW: 1 } : {}) });
  const cu = clMat.uniforms, off = new THREE.Vector2(ctx.seed % 97, ctx.seed % 61), offA = new THREE.Vector2(), offB = new THREE.Vector2(), offC = new THREE.Vector2(); let baseA = 1.5, baseB = 1.5, row = 0;

  // ---- dome + stars ----
  const du = { tSky: { value: skyRT.texture }, tCloudA: { value: cA.texture }, tCloudB: { value: cB.texture }, uCloudMix: { value: 1 }, uCloudShift: { value: new THREE.Vector4() }, tMilky: { value: mwRT.texture }, tMoon: { value: moonRT.texture }, uSkySize: { value: new THREE.Vector2(q.sky, 128) },
    uMieG: skyMat.uniforms.uMieG, uMilky: { value: 0 }, uMilkyB: { value: MW_BMAX }, uOver: { value: 0 }, uHaze: { value: 0.2 }, uDisk: { value: V() }, uMoonLit: { value: V() }, uMoonX: { value: V() }, uMoonY: { value: V() }, uMoonR: { value: MOON_R }, uOverTop: { value: V() }, uOverHor: { value: V() }, uNightBase: { value: V() }, uGal: { value: new THREE.Matrix3() }, uFlash: { value: new THREE.Vector4(1, 0, 0, 0) }, uBolt: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), shaderMaterial({ vertexShader: G.DOME_VERT, fragmentShader: G.DOME_FRAG, uniforms: du, fog: false, side: THREE.BackSide, depthTest: false, depthWrite: false })); dome.name = 'skyDome'; dome.frustumCulled = false; dome.renderOrder = -1000; dome.matrixAutoUpdate = false;
  const su = { uE2W: { value: new THREE.Matrix3() }, uStarVis: { value: 0 }, uLimit: { value: 6.5 }, uPx: { value: 1 }, uMoonR: du.uMoonR, uOver: du.uOver, uMoonWash: { value: 0 }, tCloudB: du.tCloudB, uCloudShift: du.uCloudShift };
  const stars = new THREE.Points(starGeometry(q.faint, ctx.seed), shaderMaterial({ vertexShader: G.STAR_VERT, fragmentShader: G.STAR_FRAG, uniforms: su, fog: false, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); stars.name = 'stars'; stars.frustumCulled = false; stars.renderOrder = -999; stars.matrixAutoUpdate = false;
  scene.add(dome, stars);

  // ---- lights ----
  const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x665544, 2.2); sun.name = 'sun';
  sun.castShadow = true; sun.shadow.mapSize.set(q.map, q.map); Object.assign(sun.shadow.camera, { left: -q.half, right: q.half, top: q.half, bottom: -q.half, near: 1, far: 260 }); sun.shadow.bias = -0.00035; sun.shadow.normalBias = q.half * 2 / q.map * 1.4; sun.shadow.radius = 1.6;
  scene.add(sun, sun.target, hemi);
  const anchor = new THREE.Vector3(NaN, 0, 0), LD = V(), right = V(), up = V(), want = V(), YUP = new THREE.Vector3(0, 1, 0), size = new THREE.Vector2();

  // ---- state (no allocation in update) ----
  const F3 = () => new Float64Array(3), Ls = MU.map(F3), tmp = F3(), T3 = F3(), sunT = F3(), hiT = F3(), moT = F3(), rad = F3(), hor = F3(), zen = F3(), irr = F3(), sunD = F3(), moonD = F3(), over = F3(), grd = F3();
  let season = '', air = null, lastSun = 9, lastMoon = 9, gain = GAIN, lastHour = -9, lastCloud = -9, lastStorm = 0, jumped = false, pending = true, flash = 0, strike = 0, boltSeed = 0;
  const softT = (h, mu, out) => { transmittance(h, mu, out); for (let c = 0; c < 3; c++) out[c] = Math.pow(out[c], 0.78); return out; };

  /** sky radiance samples -> adaptation gain, horizon/zenith fit, irradiance. Runs when sun or moon moved by ~0.05 deg. */
  function sample(sy, my, moonK) {
    setAir(season);
    irr.fill(0); for (let i = 0; i < 5; i++) Ls[i].fill(0);
    const gk = smoothstep(0.16, -0.05, sy);
    for (let s = 0; s < 2; s++) { const y = s ? my : sy, k = E0 * (s ? moonK : 1); if (k === 0 || y < (s ? -0.12 : -0.3)) continue;
      for (let i = 0; i < 5; i++) { const n = i === 4 ? 1 : 3; for (let a = 0; a < n; a++) { radiance(MU[i], AZ[a], y, 14, tmp); for (let c = 0; c < 3; c++) Ls[i][c] += tmp[c] * k / n * (s ? (c === 0 ? 0.72 : c === 1 ? 0.9 : 1.12) : gradeAt(MU[i], gk, c)); } } }
    for (let i = 0; i < 5; i++) for (let c = 0; c < 3; c++) irr[c] += Ls[i][c] * IW[i] * 2; // = E / pi
    gain = GAIN * Math.pow((lum(irr) + LREF * 1.2e-4) / LREF, -ADAPT);
    for (let c = 0; c < 3; c++) { let p = 0, r = 0; for (let i = 0; i < 5; i++) { const g = i === 0 ? 2 : 1; p += g * (1 - WMU[i]) * Ls[i][c]; r += g * WMU[i] * Ls[i][c]; } hor[c] = (Ls[0][c] * 0.3 + Ls[1][c] * 0.45 + Math.max(0, LS[0] * p + LS[1] * r) * 0.25) * gain; zen[c] = (Ls[4][c] * 0.35 + Math.max(0, LS[1] * p + LS[2] * r) * 0.65) * gain; irr[c] *= gain; }
    const w = 0.42 * (1 - smoothstep(0.02, 0.3, sy)), hl = lum(hor); for (let c = 0; c < 3; c++) hor[c] = lerp(hor[c], hl, w); // low sun: the average over all azimuths is less red than the glow itself
  }
  function renderSky(sy, my, moonK) {
    const u = skyMat.uniforms, s = sy > -0.3 ? E0 * gain : 0, m = my > -0.12 ? E0 * gain * moonK : 0; u.uES.value.setScalar(s); u.uGrade.value = smoothstep(0.16, -0.05, sy); u.uEM.value.set(m * 0.72, m * 0.9, m * 1.12); u.uSD.value.copy(env.sunDir); u.uMD.value.copy(env.moonDir);
    begin(); pass(skyMat, skyRT); end();
  }
  const mul3 = (v, a, k) => v.set(a[0] * k, a[1] * k, a[2] * k);

  function beginClouds(sy, my, light) { // freeze the inputs of the next cloud picture
    const e = env, S = e.storm, c = clamp(e.cloud), flat = smoothstep(0.62, 0.95, c) * (1 - 0.65 * S), wet = Math.max(e.rain, e.snowfall), b = season === 'summer' ? 2.3 : season === 'winter' ? 1.15 : 1.6;
    const base = lerp(b, 0.85, Math.max(flat, S) * (0.5 + 0.5 * Math.max(wet, S))); offC.copy(off); cu.uOff.value.copy(off);
    const cv = lerp(lerp(0.60 * c + 0.10 * smoothstep(0, 0.08, c), 1, smoothstep(0.72, 1, c)), 0.80, S); cu.uSpread.value = Math.min(1 - cv, cv * 3.2) + 0.12 * S;
    cu.uShape.value.set(cv, base, lerp(lerp(0.8 + 1.1 * c, 0.9, flat), 3.0, S), lerp(lerp(17, 9 + 6 * wet, flat), 22, S)); cu.uFlat.value = flat; cu.uFar.value = lerp(season === 'summer' ? 34 : 48, 16, Math.max(flat, S, e.mist)); cu.uCir.value.set(clamp((season === 'summer' ? 0.22 : 0.40) + 0.5 * noise2(e.day * 0.61 + e.hour / 30, 3.7, ctx.seed)) * (1 - 0.7 * flat) * (0.45 + 0.55 * smoothstep(0, 0.3, c)), 0.86, 0.51, e.time * 0.004);
    const day = sy > -0.055, y = day ? sy : my, k = day ? 1 : light; softT(base + 0.8, day ? y : Math.max(y, 0.2), hiT); softT(9, day ? y : Math.max(y, 0.2), T3); cu.uKeyDir.value.copy(day ? e.sunDir : e.moonDir); if (cu.uKeyDir.value.y < 0.015) { cu.uKeyDir.value.y = 0.015; cu.uKeyDir.value.normalize(); }
    const g = E0 * Math.pow(gain / GAIN, 0.55) * (day ? 1 - 0.45 * S : 1);
    if (day) { mul3(cu.uKeyCol.value, hiT, g); mul3(cu.uCirCol.value, T3, g); } else { cu.uKeyCol.value.set(hiT[0] * 0.50, hiT[1] * 0.72, hiT[2] * 1.10).multiplyScalar(k); cu.uCirCol.value.set(0.50, 0.72, 1.10).multiplyScalar(k); }
    const dk = lerp(1, 0.38, S) * lerp(1, 0.75, wet); for (let c2 = 0; c2 < 3; c2++) { const gy = lum(irr); cu.uAmbTop.value.setComponent(c2, lerp(irr[c2], gy, 0.35) * 0.95 * dk); cu.uAmbBot.value.setComponent(c2, (lerp(irr[c2], gy, 0.5) * 0.42 + grd[c2] * 0.55 + over[c2] * 0.25 * flat) * dk); }
    row = 0; baseC = base;
  }
  let baseC = 1.5;
  function bakeClouds(full) { const n = full ? q.slices : 1, h = Math.ceil(q.cloud / q.slices), k = Math.min(n, q.slices - row); cS.scissor.set(0, row * h, q.cloud, h * k); begin(); pass(clMat, cS); row += k; if (row >= q.slices) pass(blMat, cC); end();
    if (row >= q.slices) { const t = cA; cA = cB; cB = cC; cC = t; baseA = baseB; baseB = baseC; offA.copy(offB); offB.copy(offC); du.tCloudA.value = cA.texture; du.tCloudB.value = cB.texture; return true; } return false; }

  function update(dt) {
    const e = env, sy = e.sunDir.y, my = e.moonDir.y, c = clamp(e.cloud), S = e.storm; let force = false;
    if (e.season !== season) { season = e.season; air = setAir(season); tT.userData.fill(); tM.userData.fill(); const u = skyMat.uniforms; u.uMieS.value.fromArray(air.s); u.uMieA.value.fromArray(air.a); u.uMieH.value = air.h; u.uMieG.value = air.g; lastSun = 9; force = true; }
    const dh = Math.abs(e.hour - lastHour), jump = Math.min(dh, 24 - dh) > 0.05 || Math.abs(c - lastCloud) > 0.12 || Math.abs(S - lastStorm) > 0.15; lastHour = e.hour; lastCloud = c; lastStorm = S;
    if (jump && jumped) pending = true; else if (jump || pending) { force = true; pending = false; } jumped = jump; // one full bake after a time jump, none while time is racing

    // ---- radiometry ----
    const full = 0.5 - 0.5 * e.sunDir.dot(e.moonDir), moonK = MOON * Math.pow(clamp(full), 1.5) * smoothstep(-0.12, 0.10, my);
    if (force || Math.abs(sy - lastSun) + Math.abs(my - lastMoon) > 0.0009) { lastSun = sy; lastMoon = my; sample(sy, my, moonK); renderSky(sy, my, moonK); }
    const flat = smoothstep(0.55, 0.98, c), dark = Math.max(S, 0.45 * Math.max(e.rain, e.snowfall)), gl = Math.pow(gain / GAIN, 0.5);
    softT(0.77, Math.max(sy, 0.004), sunT); const ws = smoothstep(-0.018, 0.05, sy);
    const veil = (1 - 0.95 * smoothstep(0.45, 0.95, c)) * (1 - 0.6 * dark) * (1 - 0.28 * smoothstep(0.12, 0.4, c) * (1 - flat) * smoothstep(0.35, 0.75, 0.5 + 0.5 * noise2(e.time * 0.045, 11.3, ctx.seed))); // passing clouds
    const nightK = smoothstep(-0.055, -0.15, sy), moonLight = nightK * lerp(0.42, 1, smoothstep(0.02, 0.25, my)) * lerp(0.6, 1, clamp(full)); softT(0.77, Math.max(my, 0.35), moT);
    const sunG = E0 * 1.2 * gl * ws * veil, moonG = MOON_E * moonLight * lerp(1, 0.38, flat);
    for (let i = 0; i < 3; i++) { sunD[i] = sunT[i] * sunG; moonD[i] = moT[i] * (i === 0 ? 0.44 : i === 1 ? 0.70 : 1.14) * moonG; }
    // overcast base: what a grey deck lets through
    for (let i = 0; i < 3; i++) { const E = sunT[i] * E0 * gl * ws * Math.max(sy, 0.02) * 0.62 + irr[i] * 3.0; over[i] = E; }
    const ol = lum(over), tr = lerp(0.60, 0.125, dark) / Math.PI; for (let i = 0; i < 3; i++) over[i] = lerp(over[i], ol, 0.55) * tr * (i === 2 ? 1.05 : i === 0 ? 0.96 : 1);
    const nb = smoothstep(-0.05, -0.17, sy), na = smoothstep(0.03, -0.09, sy), nx = 0.0040 * nb, ny = 0.0062 * nb, nz = 0.0128 * nb;

    // ---- shared colours ----
    const cover = clamp(0.25 * smoothstep(0.1, 0.6, c) + 0.75 * flat), hz = U.uSkyHorizon.value, zn = U.uSkyZenith.value, am = U.uAmbient.value, sc = U.uSunColor.value;
    const hr = lerp(hor[0], over[0] * 1.12, cover) + nx * 1.5, hg = lerp(hor[1], over[1] * 1.12, cover) + ny * 1.5, hb = lerp(hor[2], over[2] * 1.12, cover) + nz * 1.5; hz.setRGB(hr, hg, hb, THREE.LinearSRGBColorSpace);
    zn.setRGB(lerp(zen[0], over[0] * 0.9, cover) + nx, lerp(zen[1], over[1] * 0.9, cover) + ny, lerp(zen[2], over[2] * 0.9, cover) + nz, THREE.LinearSRGBColorSpace);
    const fl = flash * 0.5, gi = lum(irr) * 1.65, oa = 1.5; // ambient irradiance / 2.2, slightly desaturated by inter-reflection
    am.setRGB(lerp(lerp(irr[0] * 1.7, gi, 0.42), over[0] * oa * (1 + 0.6 * S), cover) + 0.060 * na + fl, lerp(lerp(irr[1] * 1.7, gi, 0.42), over[1] * oa * (1 + 0.6 * S), cover) + 0.085 * na + fl, lerp(lerp(irr[2] * 1.7, gi, 0.42), over[2] * oa * (1 + 0.6 * S), cover) + 0.145 * na + fl * 1.15, THREE.LinearSRGBColorSpace);
    sc.setRGB(sunD[0] + moonD[0], sunD[1] + moonD[1], sunD[2] + moonD[2], THREE.LinearSRGBColorSpace);
    const ay = Math.max(ws > 0 && sy > -0.055 ? sy : my, 0.05), sn = e.snow, dr = e.dry; for (let i = 0; i < 3; i++) { const alb = lerp(lerp(i === 0 ? 0.24 : i === 1 ? 0.22 : 0.13, i === 0 ? 0.42 : i === 1 ? 0.34 : 0.21, dr), 0.72, sn); grd[i] = alb / Math.PI * ((sunD[i] + moonD[i]) * ay + 2.2 * (i === 0 ? am.r : i === 1 ? am.g : am.b)); }
    U.uSkyGround.value.setRGB(grd[0], grd[1], grd[2], THREE.LinearSRGBColorSpace);

    // ---- lights ----
    const m = Math.max(sc.r, sc.g, sc.b, 1e-4); sun.color.setRGB(sc.r / m, sc.g / m, sc.b / m, THREE.LinearSRGBColorSpace); sun.intensity = m; hemi.color.copy(am); hemi.intensity = 2.2;
    hemi.groundColor.setRGB(lerp(0.62, 0.9, sn) * am.r + grd[0] * 0.45, lerp(0.52, 0.9, sn) * am.g + grd[1] * 0.45, lerp(0.40, 0.92, sn) * am.b + grd[2] * 0.45, THREE.LinearSRGBColorSpace);
    const isSun = sy > -0.055; LD.copy(isSun ? e.sunDir : e.moonDir); const minY = isSun ? 0.055 : 0.30; if (LD.y < minY) { LD.y = minY; LD.normalize(); }
    // shadow frustum: texel-snapped steps of an anchor that stays near the player, so neither walking nor the turning sun makes edges crawl
    right.crossVectors(YUP, LD).normalize(); up.crossVectors(LD, right); const cam = ctx.camera.matrixWorld.elements, fx = -cam[8], fz = -cam[10], fl2 = Math.hypot(fx, fz) || 1; want.copy(ctx.playerPos); want.x += fx / fl2 * q.half * 0.28; want.z += fz / fl2 * q.half * 0.28;
    if (!(anchor.distanceToSquared(want) < 3600)) anchor.copy(want); else { const px = 2 * q.half / q.map; want.sub(anchor); const a = Math.round(want.dot(right) / px) * px, b = Math.round(want.dot(up) / px) * px, d = want.dot(LD); anchor.addScaledVector(right, a).addScaledVector(up, b).addScaledVector(LD, d); }
    sun.target.position.copy(anchor); sun.position.copy(anchor).addScaledVector(LD, 130); sun.shadow.autoUpdate = m > 0.02; // castShadow never toggles: that would recompile every lit material

    // ---- clouds ----
    const wx = e.wind.x * 2.2 + 3, wz = e.wind.y * 2.2 + 1.2; off.x -= wx * dt * 0.001; off.y -= wz * dt * 0.001; // km
    if (force) { beginClouds(sy, my, MOON_E * moonLight); bakeClouds(true); baseA = baseB; offA.copy(offB); du.tCloudA.value = cB.texture; beginClouds(sy, my, MOON_E * moonLight); }
    else { if (row >= q.slices) beginClouds(sy, my, MOON_E * moonLight); if (bakeClouds(false)) row = q.slices; }
    du.uCloudMix.value = force ? 1 : clamp(row >= q.slices ? 0 : row / q.slices); du.uCloudShift.value.set((off.x - offA.x) / baseA, (off.y - offA.y) / baseA, (off.x - offB.x) / baseB, (off.y - offB.y) / baseB);

    // ---- dome ----
    const starV = smoothstep(-0.06, -0.20, sy); du.uOver.value = smoothstep(0.74, 1, c) * lerp(0.92, 0.75, S); mul3(du.uOverTop.value, over, 0.92); mul3(du.uOverHor.value, over, 1.15); du.uOverTop.value.x += nx; du.uOverTop.value.y += ny; du.uOverTop.value.z += nz; du.uOverHor.value.x += nx; du.uOverHor.value.y += ny; du.uOverHor.value.z += nz;
    du.uHaze.value = U.uMistA ? 0 : lerp(0.16, 1.4, clamp(Math.max(e.mist, e.rain * 0.35, e.snowfall * 0.6, S * 0.3))); /* fx/atmosphere.js lays its own fog veil over the dome */ { const nk = lerp(1, 0.4, starV); du.uNightBase.value.set(nx * nk, ny * nk, nz * nk); } /* dome only: a darker night sky lets the stars and the Milky Way stand out, the ground keeps its light */
    transmittance(0.77, Math.max(sy, 0), T3); mul3(du.uDisk.value, T3, 34 * gl); softT(0.77, Math.max(my, 0.01), T3); const mb = lerp(0.35, 1.2, smoothstep(0.05, -0.2, sy)); du.uMoonLit.value.set(T3[0], T3[1] * 0.985, T3[2] * 0.97).multiplyScalar(my > -0.05 ? mb : 0);
    // moon axes: north towards the celestial pole (0, sin lat, -cos lat)
    const P = du.uMoonY.value.set(0, SL, -CL), md = e.moonDir; P.addScaledVector(md, -P.dot(md)).normalize(); du.uMoonX.value.crossVectors(md, P);
    // sidereal time from the sun's ecliptic longitude of the season; the sky advances ~1 deg per day
    const sd = SEASONS[season].decl * Math.PI / 180, as = Math.asin(clamp(Math.sin(sd) / Math.sin(OBLIQUITY), -1, 1)), lam = (season === 'autumn' ? Math.PI - as : season === 'winter' ? 2 * Math.PI + as : as) + (e.day - 1) * 0.0172, ra = Math.atan2(Math.cos(OBLIQUITY) * Math.sin(lam), Math.cos(lam)), st = ra + (e.hour - 12) / 24 * 2 * Math.PI, ss = Math.sin(st), cs = Math.cos(st);
    const W = su.uE2W.value; W.set(-ss, cs, 0, CL * cs, CL * ss, SL, SL * cs, SL * ss, -CL); const w = W.elements, g = du.uGal.value.elements; // galactic = GALACTIC * transpose(E2W)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g[j * 3 + i] = GALACTIC[i * 3] * w[j] + GALACTIC[i * 3 + 1] * w[3 + j] + GALACTIC[i * 3 + 2] * w[6 + j];
    const wash = clamp(full) * smoothstep(-0.02, 0.35, my); du.uMilky.value = starV * (1 - du.uOver.value) * lerp(0.5, 0.38, wash); su.uMoonWash.value = 0.45 * wash; su.uStarVis.value = smoothstep(-0.03, -0.09, sy); su.uLimit.value = lerp(lerp(-1, 7.3, smoothstep(-0.03, -0.23, sy)), 6.5, wash * starV); stars.visible = sy < -0.03 && du.uOver.value < 0.9;
    renderer.getDrawingBufferSize(size); su.uPx.value = size.y / 900;

    // ---- distant lightning in warm-season storms ----
    flash = Math.max(0, flash - dt * (flash > 0.5 ? 7 : 3.2)); if (S > 0.35 && season !== 'winter') { strike -= dt; if (strike <= 0) { const r = mulberry32((e.time * 1000) | 0); boltSeed = r() * 50; const a = r() * Math.PI * 2, dist = 1500 + r() * 5000; du.uFlash.value.set(Math.cos(a), 0, Math.sin(a), 0); flash = (0.55 + 0.45 * r()) * S; strike = 6 + r() * 16; ctx.emit('sky:lightning', { x: ctx.playerPos.x + Math.cos(a) * dist, z: ctx.playerPos.z + Math.sin(a) * dist, dist, strength: flash }); } } else if (strike < 2) strike = 2; du.uFlash.value.w = flash * flash * lerp(0.35, 1, nb); du.uBolt.value = boltSeed;
  }
  // main.js frees a world by walking the scene and calling dispose(); hang the off-screen resources on the dome so nothing leaks on a restart
  function dispose() { for (const t of [skyRT, nRT, mwRT, moonRT, cA, cB, cC, cS, tT, tM]) t.dispose(); for (const m of [skyMat, clMat, blMat]) m.dispose(); quad.dispose(); }
  dome.dispose = dispose;
  update(0);
  return { update, dispose, sun, hemi, dome, stars, /** direction towards the active key light (sun or moon) */ lightDir: LD, textures: { get clouds() { return cB.texture; }, sky: skyRT.texture } };
}
