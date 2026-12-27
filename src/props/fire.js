// Hearth fires, ember beds, sparks, smoke, torch flames and the few point lights they share.
//
// The flame volume is adapted from THREE.Fire by mattatz (Masatatsu Nakamura), MIT licence,
//   https://github.com/mattatz/THREE.Fire  (after Fuller et al., "Real-Time Procedural Volumetric Fire", I3D 2007).
// Kept from it: object-space ray march through a box, cylindrical (radius, height) flame profile, and the key trick
//   height += sqrt(height) * magnitude * turbulence(p - rise * time).
// Changed: many fires in one instanced draw; analytic multi-tongue profile + black-body ramp instead of a fire texture; baked tiling
//   3D noise instead of per-sample simplex noise; wind shear, soot absorption, front-to-back compositing, linear HDR output, game fog.
import * as THREE from 'three';
import { U, shaderMaterial } from '../core/shared.js';
import { mulberry32, clamp, lerp, smoothstep, noise2 } from '../core/rng.js';
import { Kit, M, COL, hx, mixc, mulc, log, propMaterial, noise3 } from './kit.js';

const MAX_FIRES = 24, TORCHES = 4, LIGHT_COL = new THREE.Color().setRGB(1.0, 0.38, 0.095, THREE.LinearSRGBColorSpace); // ~1900 K, eased a little towards what an adapted eye sees
const QUAL = { low: { lights: 2, steps: 12, puffs: 12, smoke: 3, sparks: 60 }, medium: { lights: 3, steps: 18, puffs: 18, smoke: 5, sparks: 120 }, high: { lights: 4, steps: 26, puffs: 24, smoke: 7, sparks: 200 } };

let noiseTex = null; // kept across worlds: only its GPU copy is ever disposed
function noiseTexture(n = 48) { if (noiseTex) return noiseTex; // tiling value-noise fbm, two independent channels
  const R = mulberry32(77), d = new Uint8Array(n * n * n * 2), oct = [6, 12, 24].map((p) => ({ p, v: Float32Array.from({ length: p * p * p * 2 }, () => R()) })), A = [0.54, 0.3, 0.16];
  for (let z = 0, q = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0, b = 0;
    for (let o = 0; o < 3; o++) { const { p, v } = oct[o], f = p / n, X = x * f, Y = y * f, Z = z * f, x0 = X | 0, y0 = Y | 0, z0 = Z | 0; let u = X - x0, w = Y - y0, t = Z - z0; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); t = t * t * (3 - 2 * t); const x1 = (x0 + 1) % p, y1 = (y0 + 1) % p, z1 = (z0 + 1) % p;
      const at = (i, j, k, c) => v[((k * p + j) * p + i) * 2 + c]; for (let c = 0; c < 2; c++) { const r = lerp(lerp(lerp(at(x0, y0, z0, c), at(x1, y0, z0, c), u), lerp(at(x0, y1, z0, c), at(x1, y1, z0, c), u), w), lerp(lerp(at(x0, y0, z1, c), at(x1, y0, z1, c), u), lerp(at(x0, y1, z1, c), at(x1, y1, z1, c), u), w), t); if (c) b += r * A[o]; else a += r * A[o]; } }
    d[q++] = clamp((a - 0.5) * 1.5 + 0.5) * 255; d[q++] = clamp((b - 0.5) * 1.5 + 0.5) * 255; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return noiseTex = t;
}

const FLAME_VERT = /* glsl */ `
attribute vec4 iPos;    // xyz foot of the flame, w radius
attribute vec4 iShape;  // height, seed, level 0..1, soot 0..1
attribute vec2 iLean;   // horizontal drift per metre of height
varying vec3 vW; varying vec4 vFoot; varying vec4 vShape; varying vec2 vLean;
void main(){ vFoot = iPos; vShape = iShape; vLean = iLean; float H = iShape.x, R = iPos.w; vec3 p = position; p.xz *= R * 1.3; p.y *= H * 1.12; p.xz += iLean * p.y; vW = iPos.xyz + p; vFogWorld = vW;
  gl_Position = iShape.z < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vW, 1.0); }`;
const FLAME_FRAG = /* glsl */ `
uniform highp sampler3D tNoise;
varying vec3 vW; varying vec4 vFoot; varying vec4 vShape; varying vec2 vLean;
vec3 blackbody(float t){ return vec3(1.0, 0.055 + 0.37 * t, 0.002 + 0.075 * t * t * t) * (0.20 + 0.9 * t + 3.6 * t * t * t) * mix(vec3(1.0), vec3(0.95, 0.60, 0.20), uNight); } // the AgX view transform bleaches bright saturated colour, most of all at night exposure
// density in x, temperature in y; q.xz in flame radii, q.y in flame heights
vec2 flameAt(vec3 q, float R, float H, float seed, float lvl, float tm){
  float y = q.y; vec3 m = vec3(q.x * R, y * H, q.z * R) / H; float ph = seed * 7.31;
  vec2 a = texture(tNoise, m * vec3(0.30, 0.17, 0.30) + vec3(ph, ph * 0.7 - tm * 0.24, ph * 1.3)).rg - 0.5;
  vec2 b = texture(tNoise, m * vec3(0.78, 0.36, 0.78) + vec3(ph * 2.1 + a.x * 0.10, -tm * 0.55, ph + a.y * 0.10)).rg - 0.5;
  q.xz += (a * 1.25 + b.yx * 0.42) * smoothstep(0.02, 0.75, y) * 1.25;                 // licking sideways
  float turb = abs(a.x) * 1.6 + abs(b.x) * 1.1;                                       // |noise| turbulence as in THREE.Fire
  y += sqrt(max(y, 0.0)) * (turb * 0.95 + b.y * 0.35 - 0.16);
  float d = -1.0;
  for (int i = 0; i < 5; i++) { float f = float(i), an = f * 2.399 + seed * 5.0, rr = i == 0 ? 0.0 : 0.30 + 0.10 * f; vec2 c = rr * vec2(cos(an), sin(an));
    float h = (i == 0 ? 0.98 : 0.80 - 0.085 * f) * (0.80 + 0.34 * sin(tm * (2.1 + 0.6 * f) + f * 1.9 + seed * 9.0) * sin(tm * 1.27 + f * 4.1)), s = clamp(y / h, 0.0, 1.0);
    float w = (i == 0 ? 0.62 : 0.44) * (0.62 + 0.75 * sqrt(s) - 0.25 * s) * pow(1.0 - s, 0.75) + 1e-3; d = max(d, 1.0 - length(q.xz - c * (1.0 - 0.75 * smoothstep(0.0, 0.8, y))) / w); }
  d -= smoothstep(0.15, 0.95, q.y) * (0.34 + b.y * 1.3) * 0.75;                       // gaps between the tongues
  float edge = smoothstep(0.0, 0.42, d), sheet = 1.0 - 0.55 * smoothstep(0.35, 0.95, d) * smoothstep(0.0, 0.25, q.y);
  float T = clamp(0.30 + 0.95 * d - 0.42 * q.y + b.x * 0.35, 0.0, 1.0);
  return vec2(edge * sheet * smoothstep(-0.01, 0.05, q.y), T);
}
void main(){
  float H = vShape.x, R = vFoot.w, lvl = vShape.z; vec3 rd = normalize(vW - cameraPosition);
  // world -> sheared flame space (linear, so the ray stays straight)
  vec3 o = cameraPosition - vFoot.xyz, S = vec3(1.0 / R, 1.0 / H, 1.0 / R); vec3 ro = vec3(o.x - vLean.x * o.y, o.y, o.z - vLean.y * o.y) * S, ld = vec3(rd.x - vLean.x * rd.y, rd.y, rd.z - vLean.y * rd.y) * S;
  vec3 inv = 1.0 / (abs(ld) + 1e-6) * sign(ld + 1e-9), lo = (vec3(-1.3, 0.0, -1.3) - ro) * inv, hi = (vec3(1.3, 1.12, 1.3) - ro) * inv, mn = min(lo, hi), mx = max(lo, hi);
  float t0 = max(max(mn.x, max(mn.y, mn.z)), 0.05), t1 = min(mx.x, min(mx.y, mx.z)); if (t1 <= t0) discard;
  float tm = uTime * (1.55 / sqrt(H + 0.12)) + vShape.y * 13.0, n = float(STEPS), dt = (t1 - t0) / n, t = t0 + dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 L = vec3(0.0); float A = 1.0; float k = dt / R;
  for (int i = 0; i < STEPS; i++) { vec3 q = ro + ld * t; t += dt; if (dot(q.xz, q.xz) > 1.65) continue; vec2 f = flameAt(q, R, H, vShape.y, lvl, tm); if (f.x < 0.002) continue;
    float a = 1.0 - exp(-f.x * k * 1.15); L += A * blackbody(f.y) * f.x * k * 2.1; A *= 1.0 - a; if (A < 0.03) break; }
  float al = (1.0 - A) * smoothstep(0.0, 0.25, lvl); L *= smoothstep(0.0, 0.3, lvl); if (al < 0.002) discard;
  vec3 fg = gtApplyFog(vec3(0.0), vFogWorld, cameraPosition), lit = gtApplyFog(L, vFogWorld, cameraPosition);
  gl_FragColor = vec4(lit - fg * (1.0 - al), al * mix(0.85, 0.78, uNight)); }`;

const SMOKE_VERT = /* glsl */ `
attribute vec4 iSeed; // slot, phase, rnd, rnd
uniform vec4 uSrc[SLOTS]; uniform vec4 uSmk[SLOTS]; // xyz foot, size | strength, start height, column height, glow
varying vec2 vUv; varying vec4 vK; varying vec3 vGlow;
void main(){ int s = int(iSeed.x + 0.5); vec4 src = uSrc[s], sm = uSmk[s]; float life = 9.0 + 3.0 * iSeed.z, age = fract(uTime / life + iSeed.y), T = age * life; vUv = position.xy;
  float hgt = sm.y + sm.z * (1.0 - pow(1.0 - age, 1.6)); vec2 w = uWind * 0.62; float ws = length(w); w *= min(1.0, 4.5 / max(ws, 0.01));
  vec3 p = src.xyz + vec3(0.0, hgt, 0.0); p.xz += w * T * smoothstep(0.0, 0.5, age + 0.12) * (0.65 + 0.35 * iSeed.w); float cu = 0.10 + 0.9 * age; p.xz += vec2(sin(T * 0.9 + iSeed.z * 40.0), cos(T * 0.7 + iSeed.w * 40.0)) * cu * 0.55 * src.w;
  float r = src.w * (0.34 + 2.4 * pow(age, 0.8)) * (0.8 + 0.5 * iSeed.w); float al = sm.x * smoothstep(0.0, 0.10, age) * pow(1.0 - age, 1.5); float an = iSeed.z * 6.28 + T * (iSeed.w - 0.5) * 0.5, c = cos(an), sn = sin(an); vec2 q = mat2(c, sn, -sn, c) * position.xy * r;
  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); p += R * q.x + Up * q.y; vFogWorld = p;
  float cd = distance(p, cameraPosition); al *= smoothstep(0.5, 2.2, cd - r * 0.3); vK = vec4(al, iSeed.z * 9.0 + T * 0.03, age, 0.0); vGlow = vec3(1.0, 0.36, 0.09) * sm.w * exp(-max(hgt, 0.0) * 1.25 / (0.4 + src.w));
  gl_Position = al < 0.003 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const SMOKE_FRAG = /* glsl */ `
uniform highp sampler3D tNoise; varying vec2 vUv; varying vec4 vK; varying vec3 vGlow;
void main(){ float r = length(vUv); if (r > 1.0) discard; vec2 a = texture(tNoise, vec3(vUv * 0.13, vK.y * 0.1)).rg, b = texture(tNoise, vec3(vUv * 0.33 + a * 0.12, vK.y * 0.21 + 0.4)).rg;
  float d = smoothstep(1.0, 0.1, r + (a.x - 0.5) * 0.9) * smoothstep(0.22, 0.75, b.x + 0.32 - r * 0.42); float al = vK.x * d; if (al < 0.002) discard;
  float side = 0.5 + 0.5 * dot(normalize(vec3(vUv + (b - 0.5) * 1.6, 0.8)), normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz)); vec3 alb = mix(vec3(0.50, 0.50, 0.53), vec3(0.62, 0.61, 0.60), vK.z);
  vec3 c = alb * (uAmbient * 1.15 + uSkyHorizon * mix(0.5, 1.05, smoothstep(0.35, 0.02, uSunDir.y)) + uSunColor * (0.10 + 0.26 * side)) + vGlow * (0.4 + b.y);
  gl_FragColor = vec4(gtApplyFog(c, vFogWorld, cameraPosition) * al, al); }`;

const SPARK_VERT = /* glsl */ `
attribute vec4 iSeed; uniform vec4 uSrc[SLOTS]; uniform vec4 uSmk[SLOTS]; uniform float uPx; varying float vB;
void main(){ int s = int(iSeed.x + 0.5); vec4 src = uSrc[s]; float life = 0.9 + 1.7 * iSeed.z, c = uTime / life + iSeed.y, cyc = floor(c), age = c - cyc; vec2 r = hash22(vec2(cyc * 1.7 + iSeed.w * 91.0, iSeed.y * 53.0)), r2 = hash22(r * 37.0 + iSeed.z); float T = age * life, on = step(r2.y, 0.42);
  vec3 p = src.xyz; float an = r.x * 6.283, rad = src.w * 0.42 * sqrt(r.y); p.xz += vec2(cos(an), sin(an)) * rad * (1.0 - 0.5 * age); p.y += src.w * 0.25 + (1.25 + 1.5 * r2.x) * sqrt(src.w) * T - 0.18 * T * T; p.xz += uWind * 0.30 * T * T * 0.7 + vec2(sin(T * 5.0 + an * 3.0), cos(T * 4.3 + an)) * 0.09 * T;
  vB = on * uSmk[s].w * pow(1.0 - age, 1.4) * smoothstep(0.0, 0.06, age); vFogWorld = p; vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = vB < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * v; gl_PointSize = clamp(uPx * (0.008 + 0.007 * r2.x) / max(-v.z, 0.2), 1.2, 7.0); }`;
const SPARK_FRAG = /* glsl */ `varying float vB; void main(){ vec2 q = gl_PointCoord - 0.5; float d = smoothstep(0.25, 0.0, dot(q, q)); vec3 c = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.55, 0.17), vB) * vB * d * 9.0; vec3 f = gtApplyFog(c, vFogWorld, cameraPosition) - gtApplyFog(vec3(0.0), vFogWorld, cameraPosition); gl_FragColor = vec4(f, 0.0); }`;

// ---------- ember bed geometry (unit size: hearth radius = 1) ----------
function bedGeometry() { // aX.x = glow mask
  const k = new Kit(301); k.snow = 0.8; const R = k.rng; k.grid(26, 7, (u, v, q) => { const a = u * Math.PI * 2, r = (1 - v) * 0.8 * (1 + 0.07 * noise3(Math.cos(a) * 2, 1, Math.sin(a) * 2, 5)); q[0] = Math.cos(a) * r; q[2] = Math.sin(a) * r; q[1] = 0.008 + 0.075 * smoothstep(0.8, 0.1, r) + 0.022 * noise3(q[0] * 7, 0, q[2] * 7, 8) * smoothstep(0.8, 0.6, r); q[3] = q[0] * 0.8; q[4] = q[1]; q[5] = q[2] * 0.8; }, { mat: M.CHAR, wrap: true, col: (x, y, z) => mixc(COL.ash, COL.char, clamp(0.25 + 0.6 * noise3(x * 5, 2, z * 5, 3) + 0.3 * smoothstep(0.5, 0.1, Math.hypot(x, z)))), sway: (x, y, z) => 0.62 * smoothstep(0.62, 0.12, Math.hypot(x, z)) });
  for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 0.56 * Math.sqrt((i + 0.4) / 24), s = 0.045 + 0.05 * R(); k.at({ p: [Math.cos(a) * r, 0.075 * smoothstep(0.8, 0.1, r) + s * 0.55, Math.sin(a) * r], r: [k.J(3), k.J(3), 0] }, () => k.rock({ r: [s * 1.25, s * 0.85, s], detail: 1, cuts: 3, rough: 0.2, mat: M.CHAR, col: mulc(COL.char, 0.8 + 1.2 * R()), snow: 0.3, sway: 1 - 0.75 * r })); }
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = 0.55 + 0.35 * R(), s = 0.02 + 0.025 * R(); k.at({ p: [Math.cos(a) * r, 0.02, Math.sin(a) * r], r: [k.J(3), k.J(3), 0] }, () => k.rock({ r: [s * 1.5, s * 0.7, s], detail: 0, cuts: 2, mat: M.CHAR, col: mulc(COL.char, 1 + 2 * R()), snow: 0.3, sway: 0.15 })); }
  return k.geometry();
}
function logGeometry() { // charred ends meet in the middle
  const k = new Kit(302); k.snow = 0.9; const R = k.rng; for (let i = 0; i < 6; i++) { const a = i * 1.047 + k.J(0.22), up = i % 2 ? 0.30 : 0.13, l = 0.72 + 0.16 * R(), r = 0.062 + 0.028 * R(); const p0 = [Math.cos(a) * 0.09, up + 0.05, Math.sin(a) * 0.09], p1 = [Math.cos(a + 0.12) * (l + 0.06), 0.05 + r * 0.5, Math.sin(a + 0.12) * (l + 0.06)], heat = (x, z) => smoothstep(0.55, 0.12, Math.hypot(x, z) + 0.05 * noise3(x * 9, 0, z * 9, i));
    k.tube([p1, [lerp(p1[0], p0[0], 0.5) + k.J(0.02), lerp(p1[1], p0[1], 0.5) + 0.015, lerp(p1[2], p0[2], 0.5) + k.J(0.02)], p0], (t) => r * (1 - 0.35 * t), { seg: 7, n: 8, wob: 0.2, mat: M.CHAR, col: (x, y, z) => mixc(mulc(COL.bark, 1.1), COL.char, smoothstep(0.05, 0.6, heat(x, z))), sway: (x, y, z) => 0.9 * smoothstep(0.35, 1, heat(x, z)), capCol: mixc(COL.heart, COL.char, 0.35) }); }
  return k.geometry();
}

// ---------- shared flame batch (one per ctx) ----------
const systems = new WeakMap();
function flameSystem(ctx) {
  let s = systems.get(ctx); if (s) return s; const Q = QUAL[ctx.quality] || QUAL.high, n = MAX_FIRES + TORCHES, g = new THREE.InstancedBufferGeometry(), box = new THREE.BoxGeometry(2, 1, 2).translate(0, 0.5, 0); g.index = box.index; g.setAttribute('position', box.attributes.position); g.instanceCount = n;
  const at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; }; const iPos = at(4), iShape = at(4), iLean = at(2); g.setAttribute('iPos', iPos); g.setAttribute('iShape', iShape); g.setAttribute('iLean', iLean);
  const tNoise = { value: noiseTexture() }, mat = shaderMaterial({ uniforms: { tNoise }, vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG, defines: { STEPS: Q.steps }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.name = 'flames'; ctx.scene.add(mesh);
  const light = new THREE.PointLight(LIGHT_COL, 0, 11, 1.6); light.name = 'torchLight'; light.position.set(0, -50, 0); ctx.scene.add(light); // always in the scene, so the light count never changes
  s = { Q, mesh, mat, iPos, iShape, iLean, tNoise, light, torches: new Array(TORCHES).fill(null), frame: 0, claim: null, claimD: 1e9, claimPos: new THREE.Vector3(), claimI: 0,
    set(i, x, y, z, r, h, seed, lvl, lx, lz) { let a = iPos.array, k = i * 4; a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = r; a = iShape.array; a[k] = h; a[k + 1] = seed; a[k + 2] = lvl; a = iLean.array; a[i * 2] = lx; a[i * 2 + 1] = lz; iPos.needsUpdate = iShape.needsUpdate = iLean.needsUpdate = true; },
    /** torch light + stale torches; called once per frame by createFires().update */
    settle(dt) { this.frame++; for (let i = 0; i < TORCHES; i++) { const t = this.torches[i]; if (t && this.frame - t._seen > 1 && iShape.array[(MAX_FIRES + i) * 4 + 2] > 0) this.set(MAX_FIRES + i, 0, -50, 0, 0.1, 0.1, 0, 0, 0, 0); }
      const k = 1 - Math.exp(-dt * 9), on = this.claim !== null; light.intensity += ((on ? this.claimI : 0) - light.intensity) * k; if (on) light.position.copy(this.claimPos); else if (light.intensity < 0.01) light.intensity = 0; this.claim = null; this.claimD = 1e9; } };
  systems.set(ctx, s); return s;
}

const flick = (t, s) => 0.86 + 0.16 * noise2(t * 5.3, s * 11.7, 3) + 0.09 * noise2(t * 13.1, s * 5.1, 4);
/** Smoothly hands a few slots (lights, smoke columns) to the best fires. A slot fades out before it moves on. */
class Slots {
  constructor(n, rate) { this.s = Array.from({ length: n }, () => ({ f: null, k: 0 })); this.rate = rate; }
  assign(ranked, dt) { const n = this.s.length; for (const q of this.s) { const keep = q.f && ranked.indexOf(q.f) >= 0 && ranked.indexOf(q.f) < n; q.k = clamp(q.k + (keep ? dt : -dt) * this.rate); if (!keep && q.k <= 0) q.f = null; }
    for (let i = 0; i < Math.min(n, ranked.length); i++) { const f = ranked[i]; let has = false; for (const q of this.s) if (q.f === f) has = true; if (!has) for (const q of this.s) if (!q.f) { q.f = f; q.k = 0; break; } } }
}

export function createFires(ctx) {
  const S = flameSystem(ctx), Q = S.Q, fires = [], byId = new Map(), ranked = [], mtx = new THREE.Matrix4(), quat = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), scene = ctx.scene;
  const lights = Array.from({ length: Q.lights }, (_, i) => { const l = new THREE.PointLight(LIGHT_COL, 0, 14, 1.5); l.name = 'fireLight' + i; l.position.set(0, -50, 0); scene.add(l); return l; });
  // ember beds + logs, instanced
  const em = propMaterial('ember'), mk = (g) => { const m = new THREE.InstancedMesh(g, em, MAX_FIRES); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aEmber', new THREE.InstancedBufferAttribute(new Float32Array(MAX_FIRES * 3), 3)); m.count = 0; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }; const bed = mk(bedGeometry()), logs = mk(logGeometry()); logs.castShadow = true; bed.name = 'fireBeds'; logs.name = 'fireLogs';
  // smoke + sparks share the slot uniforms
  const NS = Q.smoke, uSrc = { value: Array.from({ length: NS }, () => new THREE.Vector4(0, -50, 0, 1)) }, uSmk = { value: Array.from({ length: NS }, () => new THREE.Vector4()) }, uPx = { value: 700 }, R = mulberry32(ctx.seed + 501);
  const sg = new THREE.InstancedBufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); const ns = NS * Q.puffs, sd = new Float32Array(ns * 4); for (let i = 0; i < ns; i++) sd.set([i % NS, (Math.floor(i / NS) + R() * 0.7) / Q.puffs, R(), R()], i * 4); sg.setAttribute('iSeed', new THREE.InstancedBufferAttribute(sd, 4)); sg.instanceCount = ns;
  const smoke = new THREE.Mesh(sg, shaderMaterial({ uniforms: { tNoise: S.tNoise, uSrc, uSmk }, vertexShader: SMOKE_VERT, fragmentShader: SMOKE_FRAG, defines: { SLOTS: NS }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); smoke.frustumCulled = false; smoke.renderOrder = 11; smoke.name = 'smoke'; scene.add(smoke);
  const np = Q.sparks, pg = new THREE.BufferGeometry(), pd = new Float32Array(np * 4); for (let i = 0; i < np; i++) pd.set([i % Math.min(NS, 4), R(), R(), R()], i * 4); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(np * 3), 3)); pg.setAttribute('iSeed', new THREE.BufferAttribute(pd, 4));
  const sparks = new THREE.Points(pg, shaderMaterial({ uniforms: { uSrc, uSmk, uPx }, vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG, defines: { SLOTS: NS }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); sparks.frustumCulled = false; sparks.renderOrder = 12; sparks.name = 'sparks'; scene.add(sparks);
  const ls = new Slots(Q.lights, 2.2), ss = new Slots(NS, 0.7); let first = true;
  const DAY = LIGHT_COL.clone(), DEEP = new THREE.Color().setRGB(1.0, 0.27, 0.035, THREE.LinearSRGBColorSpace), tone = new THREE.Color();
  const cmp = (a, b) => a._d - b._d;

  const api = {
    fires,
    /** size = radius of the hearth in metres; kind hearth | house | enclosure | brazier. Returns {setLit, setFuel, lit, fuel, level} */
    add(o) { const { id, x, y, z, size = 0.6, kind = 'hearth' } = o; // o.live: the fire keeps following o.x, o.y, o.z (the player's own house may move to another plot)
      if (byId.has(id)) return byId.get(id); if (fires.length >= MAX_FIRES) { console.warn('fires: too many'); return null; } const i = fires.length, inside = kind === 'house';
      const f = { id, src: o.live ? o : null, x, y: y ?? ctx.heightAt(x, z), z, size, kind, inside, i, seed: (i * 0.37 + 0.13) % 1, lit: false, fuel: 0, level: 0, heat: 0, rot: R() * 6.28, lx: 0, lz: 0, _d: 0,
        setLit(b) { this.lit = !!b; if (first) { this.level = b ? 1 : 0; this.heat = b ? 1 : 0; } return this; }, setFuel(k) { this.fuel = clamp(k); return this; } };
      fires.push(f); byId.set(id, f); if (kind !== 'house') ctx.colliders?.push({ type: 'circle', x, z, r: size * 0.8 }); bed.count = logs.count = fires.length; return f; },
    get: (id) => byId.get(id),
    /** warmth of the closest burning fire at (x,z), 0..1 */
    nearestHeat(x, z) { let h = 0; for (const f of fires) { if (f.level < 0.05 && f.heat < 0.1) continue; const d = Math.hypot(x - f.x, z - f.z), r = 1.5 + f.size * 5; const k = (0.85 * f.level * lerp(0.6, 1, f.fuel) + 0.12 * f.heat) * smoothstep(r, f.size * 0.9 + 0.5, d) * lerp(0.75, 1, clamp(f.size)); if (k > h) h = k; } return h; },
    update(dt) {
      const e = ctx.env, t = U.uTime.value, P = ctx.playerPos, cam = ctx.camera.position, h = ctx.renderer.domElement?.height || 540; uPx.value = h / (2 * Math.tan((ctx.camera.fov || 55) * Math.PI / 360)); ranked.length = 0;
      const wx = e.wind.x, wz = e.wind.y, ws = Math.hypot(wx, wz);
      for (const f of fires) {
        if (f.src) { f.x = f.src.x; f.y = f.src.y; f.z = f.src.z; }
        const open = f.inside ? 0 : 1, rain = 1 - 0.5 * clamp(e.rain + e.storm * 0.4) * open, tl = f.lit ? lerp(0.5, 1, Math.sqrt(clamp(f.fuel))) * rain : 0; f.level += clamp(tl - f.level, -dt * 0.55, dt * 0.7); const th = f.lit ? 1 : f.fuel > 0 ? 0.62 : 0; f.heat += clamp(th - f.heat, -dt * 0.09, dt * 0.6); if (first) { f.level = tl; f.heat = th; }
        const fl = flick(t, f.seed), lean = Math.min(0.62, 0.055 * ws * (0.75 + 0.45 * noise2(t * 0.9, f.seed * 40, 5))) * (f.inside ? 0.12 : 1) / Math.max(ws, 0.01), kl = 1 - Math.exp(-dt * 3); f.lx += (wx * lean - f.lx) * kl; f.lz += (wz * lean - f.lz) * kl; f.fl = fl;
        const H = f.size * (f.inside ? 1.35 : 1.62) * lerp(0.35, 1, f.level) * (0.93 + 0.1 * fl), rr = f.size * 0.56 * lerp(0.6, 1, f.level); S.set(f.i, f.x, f.y + f.size * 0.055, f.z, rr, H, f.seed, f.level, f.lx, f.lz);
        const dc = (f.x - cam.x) ** 2 + (f.z - cam.z) ** 2, near = dc < 110 * 110 ? f.size : 0; quat.setFromAxisAngle(up, f.rot); mtx.compose(v.set(f.x, f.y, f.z), quat, sc.setScalar(near)); bed.setMatrixAt(f.i, mtx); const lk = f.lit || f.fuel > 0.02 ? lerp(0.62, 1, f.fuel) : 0; mtx.compose(v, quat, sc.set(near * lerp(0.85, 1, lk) * (lk > 0 ? 1 : 0), near * lk, near * lerp(0.85, 1, lk) * (lk > 0 ? 1 : 0))); logs.setMatrixAt(f.i, mtx);
        for (const m of [bed, logs]) { const a = m.geometry.attributes.aEmber.array, k = f.i * 3; a[k] = f.level * fl; a[k + 1] = f.heat * (0.9 + 0.1 * fl); a[k + 2] = open * (1 - f.heat); }
        if (f.lit || f.level > 0.02 || f.heat > 0.65) { f._d = Math.hypot(f.x - P.x, f.z - P.z) - f.size * 5; ranked.push(f); }
      }
      bed.instanceMatrix.needsUpdate = logs.instanceMatrix.needsUpdate = bed.geometry.attributes.aEmber.needsUpdate = logs.geometry.attributes.aEmber.needsUpdate = true;
      tone.lerpColors(DAY, DEEP, e.night); S.light.color.copy(tone); ranked.sort(cmp); ls.assign(ranked, first ? 9 : dt); if (first) ls.assign(ranked, 9); ss.assign(ranked, first ? 9 : dt); if (first) ss.assign(ranked, 9);
      for (let i = 0; i < lights.length; i++) { const l = lights[i], q = ls.s[i], f = q.f; l.color.copy(tone); if (!f) { l.intensity = 0; continue; } const s = f.size, T = t * 7 + f.seed * 30; l.position.set(f.x + f.lx * s * 0.6 + 0.06 * s * noise2(T, 1, 7), f.y + 0.45 + s * (0.82 + 0.1 * noise2(T, 2, 7)), f.z + f.lz * s * 0.6 + 0.06 * s * noise2(T, 3, 7));
        l.distance = f.inside ? 5.5 : 5 + 9.5 * s; l.intensity = q.k * (0.10 * f.heat + f.level * f.fl) * (f.inside ? 3.2 : 1.6 + 6.2 * s ** 1.4) * (1 + 1.9 * e.night); }
      const day = 1 - e.night; for (let i = 0; i < NS; i++) { const q = ss.s[i], f = q.f, a = uSrc.value[i], b = uSmk.value[i]; if (!f) { b.set(0, 0, 0, 0); continue; } a.set(f.x + f.lx * f.size, f.y, f.z + f.lz * f.size, f.inside ? 0.42 : f.size); const wet = clamp(e.rain + e.wet * 0.3); b.set(q.k * (0.3 * f.heat + 0.7 * f.level) * lerp(0.13, 0.34, day) * (f.inside ? 0.62 : 1) * (1 + 0.5 * wet), f.inside ? 3.1 : f.size * 1.35, (f.inside ? 6 : 6.5 + 4.5 * f.size), f.inside ? 0 : q.k * f.level * f.fl); }
      S.settle(dt); first = false;
    },
  };
  return api;
}

/** Torch flame. Parent it to the torch mesh at y = userData.flameY and call update() every frame while it burns.
 *  The flame itself is drawn in world space by the shared batch, so it always rises whatever the hand does. */
export function createTorchFlame(ctx) {
  const S = flameSystem(ctx), slot = S.torches.indexOf(null), o = new THREE.Object3D(), w = new THREE.Vector3(), last = new THREE.Vector3(), i = MAX_FIRES + slot; let vx = 0, vy = 0, vz = 0, has = false, lvl = 0; o.name = 'torchFlame'; o._seen = -9; if (slot >= 0) S.torches[slot] = o; const seed = 0.21 + slot * 0.27;
  o.lit = true; o.setLit = (b) => { o.lit = !!b; return o; };
  o.update = (dt) => {
    if (slot < 0) return; let p = o, vis = o.lit, hid = false; while (p) { if (!p.visible) vis = false; if (p.userData.nearHidden) hid = true; if (!p.parent) { if (p !== ctx.scene) vis = false; break; } p = p.parent; }
    o.updateWorldMatrix(true, false); w.setFromMatrixPosition(o.matrixWorld); if (!has || w.distanceToSquared(last) > 25) { last.copy(w); has = true; vx = vy = vz = 0; } const id = 1 / Math.max(dt, 1e-3), k = 1 - Math.exp(-dt * 8); vx += ((w.x - last.x) * id - vx) * k; vy += ((w.y - last.y) * id - vy) * k; vz += ((w.z - last.z) * id - vz) * k; last.copy(w);
    const e = ctx.env, t = U.uTime.value, rain = 1 - 0.3 * e.rain; lvl += clamp((vis ? rain : 0) - lvl, -dt * 5, dt * 3); const fl = flick(t * 1.35, seed + 3), ax = e.wind.x * 0.055 - vx * 0.16, az = e.wind.y * 0.055 - vz * 0.16, l = Math.hypot(ax, az), c = l > 0.85 ? 0.85 / l : 1; S.set(i, w.x, w.y - 0.05, w.z, 0.085 * lerp(0.6, 1, lvl), 0.36 * lerp(0.4, 1, lvl) * (0.9 + 0.13 * fl) * (1 - 0.25 * clamp(l)), seed, vis && !hid ? lvl : 0, ax * c, az * c); o._seen = S.frame;
    if (vis) { const d = w.distanceToSquared(ctx.playerPos); if (d < S.claimD) { S.claimD = d; S.claim = o; S.claimPos.set(w.x + ax * c * 0.15, w.y + 0.2, w.z + az * c * 0.15); S.claimI = 4.6 * (1 + 1.4 * e.night) * lvl * fl; } }
  };
  o.dispose = () => { if (slot >= 0) { S.torches[slot] = null; S.set(i, 0, -50, 0, 0.1, 0.1, 0, 0, 0, 0); } o.removeFromParent(); };
  return o;
}
