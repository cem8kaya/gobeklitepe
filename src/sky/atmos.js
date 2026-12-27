// CPU side of the atmosphere: optical constants, transmittance + multiple scattering tables, a few radiance samples per frame.
// Pure JS (host-testable). The same tables are uploaded as textures and used by the sky-view pass in glsl.js.
//
// Adapted from "A Scalable and Production Ready Sky and Atmosphere Rendering Technique" (Sebastien Hillaire, 2020),
//   https://github.com/sebh/UnrealEngineSkyAtmosphere, MIT, Copyright (c) 2020 Epic Games, Inc.
//   (medium constants, transmittance LUT mapping after Bruneton, isotropic multiple scattering LUT, analytic step integration)
export const RB = 6360, RT = 6460, EYE = 0.77;            // km; the plateau lies about 770 m above the sea
export const TW = 128, TH = 32, MW = 24, MH = 16;
const HH = Math.sqrt(RT * RT - RB * RB), PI = Math.PI;
export const RAY = [0.005802, 0.013558, 0.0331], OZO = [0.00065, 0.001881, 0.000085], HR = 8;
/** aerosol per season: scattering + extinction per km at the ground, scale height, phase g. Summer dust absorbs blue. */
export const AIR = {
  spring: { s: [0.0056, 0.0055, 0.0053], a: [0.0005, 0.0006, 0.0008], h: 1.2, g: 0.78 },
  autumn: { s: [0.0092, 0.0087, 0.0079], a: [0.0008, 0.0011, 0.0017], h: 1.3, g: 0.77 },
  summer: { s: [0.0205, 0.0182, 0.0142], a: [0.0014, 0.0028, 0.0060], h: 1.5, g: 0.74 },
  winter: { s: [0.0030, 0.0031, 0.0032], a: [0.0003, 0.0003, 0.0003], h: 1.1, g: 0.80 },
};
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const T = new Float32Array(TW * TH * 4), M = new Float32Array(MW * MH * 4);
export const tables = { T, M };
let air = null;
const v3 = new Float64Array(3), w3 = new Float64Array(3);

function buildT() {
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const rho = HH * (j / (TH - 1)), r = Math.sqrt(rho * rho + RB * RB), d0 = RT - r, d1 = rho + HH, d = d0 + (i / (TW - 1)) * (d1 - d0);
    const mu = d <= 0 ? 1 : cl((HH * HH - rho * rho - d * d) / (2 * r * d), -1, 1), N = 40, k = (j * TW + i) * 4;
    let oR = 0, oM = 0, oO = 0;
    for (let s = 0; s < N; s++) { const t = d * (s + 0.5) / N, h = Math.sqrt(r * r + t * t + 2 * r * mu * t) - RB, dt = d / N;
      oR += Math.exp(-h / HR) * dt; oM += Math.exp(-h / air.h) * dt; oO += Math.max(0, h < 25 ? h / 15 - 2 / 3 : 8 / 3 - h / 15) * dt; }
    for (let c = 0; c < 3; c++) T[k + c] = Math.exp(-(oR * RAY[c] + oM * (air.s[c] + air.a[c]) + oO * OZO[c]));
    T[k + 3] = 1;
  }
}
function lut(tex, w, h, x, y, out) { // bilinear, x,y in 0..1 mapped to texel centres
  x = cl(x, 0, 1) * (w - 1); y = cl(y, 0, 1) * (h - 1); const i = Math.min(w - 2, x | 0), j = Math.min(h - 2, y | 0), fx = x - i, fy = y - j, k = (j * w + i) * 4, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
  for (let q = 0; q < 3; q++) out[q] = tex[k + q] * a + tex[k + 4 + q] * b + tex[k + w * 4 + q] * c + tex[k + w * 4 + 4 + q] * d;
  return out;
}
/** transmittance from altitude h (km) towards a direction with zenith cosine mu, 0 behind the planet (soft terminator) */
export function transmittance(h, mu, out) {
  const r = RB + Math.max(h, 0.001), rho = Math.sqrt(Math.max(0, r * r - RB * RB)), muH = -rho / r;
  const disc = r * r * (mu * mu - 1) + RT * RT, d = Math.max(0, -r * mu + Math.sqrt(Math.max(0, disc))), d0 = RT - r, d1 = rho + HH;
  lut(T, TW, TH, (d - d0) / (d1 - d0), rho / HH, out);
  const s = cl((mu - muH + 0.008) / 0.016, 0, 1), k = s * s * (3 - 2 * s); out[0] *= k; out[1] *= k; out[2] *= k; return out;
}
const Ts = new Float64Array(3), Ms = new Float64Array(3);
function march(r0, mu, sinV, cosAz, sunY, steps, phase, ms, L, F) { // L += radiance for unit irradiance; F += multiple scattering transfer
  const sinS = Math.sqrt(Math.max(0, 1 - sunY * sunY)), nu = mu * sunY + sinV * sinS * cosAz;
  const b = r0 * mu, disc = b * b - (r0 * r0 - RB * RB), hit = mu < 0 && disc > 0, tMax = hit ? -b - Math.sqrt(disc) : -b + Math.sqrt(b * b + RT * RT - r0 * r0);
  const pR = phase ? 3 / (16 * PI) * (1 + nu * nu) : 1 / (4 * PI), g = air.g, pM = phase ? 3 / (8 * PI) * (1 - g * g) / (2 + g * g) * (1 + nu * nu) / Math.pow(1 + g * g - 2 * g * nu, 1.5) : 1 / (4 * PI);
  let a0 = 1, a1 = 1, a2 = 1, tp = 0;
  for (let i = 0; i < steps; i++) {
    const t1 = tMax * ((i + 1) / steps) ** 2, t = (tp + t1) / 2, dt = t1 - tp; tp = t1;
    const r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * mu * t), h = Math.max(0, r - RB), muS = (r0 * sunY + t * nu) / r;
    const dR = Math.exp(-h / HR), dM = Math.exp(-h / air.h), dO = Math.max(0, h < 25 ? h / 15 - 2 / 3 : 8 / 3 - h / 15);
    transmittance(h, muS, Ts); if (ms) lut(M, MW, MH, muS * 0.5 + 0.5, h / (RT - RB), Ms);
    for (let c = 0; c < 3; c++) {
      const sR = dR * RAY[c], sM = dM * air.s[c], ext = sR + sM + dM * air.a[c] + dO * OZO[c] + 1e-9, st = Math.exp(-ext * dt), A = c === 0 ? a0 : c === 1 ? a1 : a2, k = A * (1 - st) / ext;
      L[c] += k * (Ts[c] * (sR * pR + sM * pM) + (ms ? Ms[c] * (sR + sM) : 0)); if (F) F[c] += k * (sR + sM);
      if (c === 0) a0 *= st; else if (c === 1) a1 *= st; else a2 *= st;
    }
  }
  if (hit && F) { const r = RB, muS = (r0 * sunY + tMax * nu) / r; if (muS > 0) { transmittance(0, muS, Ts); const al = 0.28 / PI * muS; L[0] += a0 * Ts[0] * al; L[1] += a1 * Ts[1] * al * 0.88; L[2] += a2 * Ts[2] * al * 0.7; } }
}
function buildM() {
  const L = v3, F = w3;
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const sunY = (i / (MW - 1)) * 2 - 1, r = RB + 0.01 + (j / (MH - 1)) * (RT - RB - 0.02), k = (j * MW + i) * 4; L.fill(0); F.fill(0); const nP = 6, nA = 5;
    for (let p = 0; p < nP; p++) { const mu = 1 - 2 * (p + 0.5) / nP, s = Math.sqrt(1 - mu * mu); for (let a = 0; a < nA; a++) march(r, mu, s, Math.cos(PI * (a + 0.5) / nA), sunY, 12, false, false, L, F); }
    for (let c = 0; c < 3; c++) M[k + c] = (L[c] / (nP * nA)) / (1 - F[c] / (nP * nA)); M[k + 3] = 1;
  }
}
/** (re)build both tables for a season (~30 ms); free when they already hold it, so several contexts can call it every time they sample */
export function setAir(season) { const a = AIR[season] || AIR.spring; if (a !== air) { air = a; buildT(); buildM(); } return air; }
/** sky radiance for unit irradiance. mu = sin(elevation) of the view ray, cosAz = cos(azimuth difference to the light) */
export function radiance(mu, cosAz, sunY, steps, out) { out[0] = out[1] = out[2] = 0; march(RB + EYE, mu, Math.sqrt(1 - mu * mu), cosAz, sunY, steps, true, true, out, null); return out; }
