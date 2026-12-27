// Atmosphere: the fog function compiled into every material, a sky veil that applies the same fog to the dome,
// and the weather logic behind it.
//
// Techniques (see docs/credits/atmosphere.json):
//  - analytic exponential height fog, sun-tinted fog colour, per-channel extinction: Inigo Quilez, "Better Fog",
//    https://iquilezles.org/articles/fog/ (technique; formulas re-derived here)
//  - the valley mist is the same integral over a TILTED plane that follows the plateau's slope, so it pools where the
//    ground lies under the trend (stream, lake) and the tepe stands out of it. Tilt, pooling mask and patches: own work.
import * as THREE from 'three';
import { U, installFog, shaderMaterial } from '../core/shared.js';
import { clamp, lerp, smoothstep } from '../core/rng.js';
export { createPrecipitation } from './precipitation.js';

// The plateau's large-scale slope, same numbers as baseHeight() in world/height.js: 4 + 0.010 x - 0.012 z
export const FOG_GLSL = /* glsl */ `
#ifndef GT_ATMO
#define GT_ATMO
uniform vec4 uMistA;        // x density at the trend plane (1/m), y falloff (1/m), z plane offset (m), w patchiness 0-1
uniform vec4 uMistB;        // xy accumulated drift (noise units), z share of the zenith colour in rays that look up, w chroma of the extinction
uniform vec3 uMistColor;    // lit colour of the valley mist
uniform vec3 uFogLight;     // in-scattered light of the sun or moon
uniform vec3 uFogLightDir;
/* optical depth over length L of a*exp(-b*h), h = height at the camera, k = height gained per metre along the ray */
float gtLayer(float a, float b, float h, float k, float L){
  float t = clamp(k*b*L, -60.0, 60.0);
  float e = abs(t) > 1e-3 ? (1.0 - exp(-t))/t : 1.0 - 0.5*t;
  return a*exp(-b*h)*L*e;
}
/* scattered light in rgb, returns the transmittance per channel in tr */
vec3 gtFog(vec3 wp, vec3 cam, out vec3 tr){
  vec3 d = wp - cam; float L = length(d); d /= max(L, 1e-4);
  float odA = gtLayer(uFogDensity, uFogFalloff, max(cam.y - uFogHeight, -12.0), d.y, L);
  float odM = 0.0;
  if (uMistA.x > 1e-4) {
    vec3 np = L > 440.0 ? cam + d*110.0 : wp;              // sky rays: sample the patches close by
    vec2 q = np.xz*0.019 + uMistB.xy;
    float n = vnoise(q)*0.62 + vnoise(q*2.9 - uMistB.yx*1.7 + 5.3)*0.38;
    float pool = texture2D(uMaskTex, gtUv(np.xz)).a;       // damp ground near the stream and the lake
    float h = cam.y - (4.0 + uMistA.z + 0.010*cam.x - 0.012*cam.z);
    odM = gtLayer(uMistA.x, uMistA.y, h, d.y - 0.010*d.x + 0.012*d.z, L)
        * mix(1.0, 0.15 + 1.7*n, uMistA.w) * (0.55 + 0.85*pool);
  }
  float s = max(dot(d, uFogLightDir), 0.0), s2 = s*s, s4 = s2*s2, s8 = s4*s4;
  vec3 air = mix(uFogColor, uSkyZenith, clamp(d.y*1.2, 0.0, 0.4)*uMistB.z);
  air += uFogLight*(0.10*s2 + 0.35*s8);
  vec3 mist = uMistColor + uFogLight*(0.22*s2 + 0.55*s8 + 0.8*s8*s8*s8);
  tr = exp(-odA*mix(vec3(1.0), vec3(0.80, 1.0, 1.26), uMistB.w) - odM);
  return (air*odA + mist*odM)/max(odA + odM, 1e-5)*(1.0 - tr);
}
vec3 gtApplyFog(vec3 col, vec3 wp, vec3 cam){ vec3 tr; vec3 s = gtFog(wp, cam, tr); return col*tr + s; }
#endif
`;

/** the extra fog uniforms live in U so that every material shares them */
export function ensureFogUniforms() {
  if (U.uMistA) return;
  U.uMistA = { value: new THREE.Vector4(0, 0.28, 0, 0.8) };
  U.uMistB = { value: new THREE.Vector4(0, 0, 0.6, 1) };
  U.uMistColor = { value: new THREE.Color().setRGB(0.7, 0.74, 0.8, THREE.LinearSRGBColorSpace) };
  U.uFogLight = { value: new THREE.Color(0, 0, 0) };
  U.uFogLightDir = { value: new THREE.Vector3(0, 1, 0) };
}
const lum = (c) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;

/** Must run before any material is compiled. */
export function setupAtmosphere(ctx) {
  ensureFogUniforms(); installFog(FOG_GLSL);
  // ---- veil: the same fog over the sky dome (only pixels at the far plane), so ridge and sky meet in one tone
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const veil = new THREE.Mesh(g, shaderMaterial({
    uniforms: { uInvPV: { value: new THREE.Matrix4() } },
    vertexShader: 'uniform mat4 uInvPV; void main(){ gl_Position = vec4(position.xy, 1.0, 1.0); vec4 w = uInvPV*vec4(position.xy, 1.0, 1.0); vFogWorld = w.xyz/w.w; }',
    fragmentShader: `void main(){ vec3 d = normalize(vFogWorld - cameraPosition), tr; vec3 s = gtFog(cameraPosition + d*1000.0, cameraPosition, tr);
      gl_FragColor = vec4(s, dot(tr, vec3(0.3333))); }`,
    transparent: true, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }));
  veil.frustumCulled = false; veil.renderOrder = -10; veil.name = 'fog-veil'; veil.castShadow = veil.receiveShadow = false;
  veil.onBeforeRender = (r, s, cam) => { veil.material.uniforms.uInvPV.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); };
  ctx.scene.add(veil);

  // ---- smoothed weather state. Order: mist, rain, snowfall, storm, dry, cloud, wind speed
  const cur = new Float32Array(7), tgt = new Float32Array(7), drift = [0, 0]; let first = true, lastHour = 0, lastSeason = '';
  const fog = U.uFogColor.value, mistC = U.uMistColor.value, light = U.uFogLight.value, A = U.uMistA.value, B = U.uMistB.value;
  const api = {
    veil,
    update(dt) {
      const e = ctx.env, w = Math.hypot(e.wind.x, e.wind.y);
      tgt[0] = e.mist; tgt[1] = e.rain; tgt[2] = e.snowfall; tgt[3] = e.storm; tgt[4] = e.dry; tgt[5] = e.cloud; tgt[6] = w;
      // jumps (sleeping, a new game, screenshots) snap, everything else eases over a few seconds
      const dh = Math.abs(e.hour - lastHour); const snap = first || e.season !== lastSeason || (dh > 0.12 && dh < 23.88);
      const k = snap ? 1 : 1 - Math.exp(-dt * 0.45); for (let i = 0; i < 7; i++) cur[i] += (tgt[i] - cur[i]) * k;
      first = false; lastHour = e.hour; lastSeason = e.season;
      const mist = cur[0], rain = cur[1], snow = cur[2], storm = cur[3], dry = cur[4], cloud = cur[5], wind = cur[6];
      const sy = e.sunDir.y, day = smoothstep(-0.08, 0.25, sy), dusty = smoothstep(0.55, 0.95, dry) * (1 - rain) * (1 - snow);
      const dust = clamp(dusty * (0.20 * day + 0.35 * smoothstep(4, 10, wind) + 0.75 * storm)), wet = clamp(rain + snow);

      // density at uFogHeight and how fast the air clears with height
      U.uFogDensity.value = 0.00062 + 0.0006 * dust + 0.0006 * cloud * (1 - dusty) + 0.0028 * mist + rain * (0.0042 + 0.0085 * storm) + snow * (0.0075 + 0.023 * storm) + dusty * storm * 0.013;
      U.uFogFalloff.value = lerp(lerp(0.009, 0.016, dust), 0.004, clamp(wet + mist * 0.3)); U.uFogHeight.value = 3;
      // valley mist: ~65 m visibility at eye height on the low ground when mist = 1
      const m = mist * (1 - 0.6 * wind / (wind + 9)) * 1.3; A.x = m > 0.01 ? 0.030 * Math.pow(m, 1.25) : 0; A.y = lerp(0.36, 0.25, clamp(mist)); A.z = lerp(-1.1, 0.2, clamp(mist)); A.w = lerp(0.95, 0.6, clamp(mist));
      // noise drift is accumulated here because uTime * uWind would jump when the wind turns
      drift[0] = (drift[0] - e.wind.x * dt * 0.0042 - dt * 0.004) % 4096; drift[1] = (drift[1] - e.wind.y * dt * 0.0042) % 4096; B.x = drift[0]; B.y = drift[1];
      B.z = 1 * (1 - clamp(wet * 1.3 + storm * 0.6 + dust * 0.8)); B.w = 1 - clamp(wet + dust * 1.4 + storm);

      // colours, all relative to the sky module's horizon so they follow its exposure
      const H = U.uSkyHorizon.value, L = lum(H), S = U.uSunColor.value, Am = U.uAmbient.value;
      const grey = clamp(0.75 * wet + 0.5 * storm + 0.35 * cloud) * (1 - dust), dark = 1 - 0.14 * rain - 0.20 * storm * (1 - snow) * (1 - dusty);
      let r = lerp(H.r, L * 0.96, grey) * dark, gg = lerp(H.g, L * 1.0, grey) * dark, b = lerp(H.b, L * 1.06, grey) * dark;
      const wh = snow * 0.8 * day, wl = L * (1.15 + 0.85 * storm); r = lerp(r, wl * 0.97, wh); gg = lerp(gg, wl * 1.0, wh); b = lerp(b, wl * 1.05, wh);
      // low sun: the measured horizon of a clear dusk is yellow-green; long light paths near the ground are redder than that
      const Sl = Math.max(lum(S), 1e-3), gold = e.golden * smoothstep(-0.12, 0.02, sy) * (1 - wet) * (1 - 0.6 * cloud), hr = lerp(1, S.r / Sl, 0.42), hg = lerp(1, S.g / Sl, 0.42), hb = lerp(1, S.b / Sl, 0.42), gk = gold * 0.75;
      r = lerp(r, L * 0.92 * hr, gk); gg = lerp(gg, L * 0.92 * hg, gk); b = lerp(b, L * 0.92 * hb, gk);
      const dl = L * (0.98 - 0.12 * storm), du = clamp(dust * 0.95); r = lerp(r, dl * 1.22, du); gg = lerp(gg, dl * 0.98, du); b = lerp(b, dl * 0.68, du);
      fog.setRGB(Math.max(r, 0.007), Math.max(gg, 0.010), Math.max(b, 0.017), THREE.LinearSRGBColorSpace);
      // mist is whiter than the air behind it and picks up the ambient light
      const ml = L * 0.62 + lum(Am) * 0.42; mistC.setRGB(lerp(H.r, ml, 0.85) * lerp(0.95, hr, gold * 0.9), lerp(H.g, ml, 0.85) * lerp(0.98, hg, gold * 0.9), lerp(H.b, ml, 0.85) * lerp(1.04, hb, gold * 0.9), THREE.LinearSRGBColorSpace);
      mistC.r = Math.max(mistC.r, 0.010); mistC.g = Math.max(mistC.g, 0.014); mistC.b = Math.max(mistC.b, 0.022);

      // in-scatter light: the sun until it is well down, then the moon
      const moon = sy < -0.09 && e.moonDir.y > 0, up = moon ? smoothstep(0, 0.2, e.moonDir.y) * smoothstep(-0.09, -0.2, sy) : smoothstep(-0.09, 0.03, sy);
      const q = up * (1 - 0.8 * clamp(cloud * 0.7 + wet * 0.8 + storm * 0.5)) * (moon ? 1.0 : 0.34 + 0.08 * e.golden + 0.36 * mist);
      const w1 = 0.9 * gold;   // sun hue at the level of the sky, deepened when the light path is long
      light.setRGB(S.r * (1 + 0.25 * w1), S.g * (1 - 0.10 * w1), S.b * (1 - 0.55 * w1), THREE.LinearSRGBColorSpace).multiplyScalar(q * L / Sl);
      U.uFogLightDir.value.copy(moon ? e.moonDir : e.sunDir);
    },
    dispose() { ctx.scene.remove(veil); g.dispose(); veil.material.dispose(); },
  };
  ctx.atmosphere = api; api.update(0); return api;
}
