// Shaders of the sky module. Every pass outputs linear HDR.
import { RB, RT, EYE, HR, TW, TH, MW, MH } from './atmos.js';
const f = (x) => { const s = String(x); return /[.e]/.test(s) ? s : s + '.0'; };
const PI2 = /* glsl */ `
#define SK_PI 3.14159265
#define SK_TAU 6.2831853
`;
export const QUAD_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/* ---------- direction <-> texture mappings ---------- */
export const MAP_GLSL = PI2 + /* glsl */ `
// hemisphere octahedral mapping, after https://johnwhite3d.blogspot.com/2017/10/signed-octahedron-normal-encoding.html as used by
// clayjohn/godot-volumetric-cloud-demo-v2 (MIT). The y axis is stretched first so that the band above the horizon gets more texels.
const float CL_STRETCH = 1.9;
vec2 cloudUv(vec3 d){ d.y = max(d.y, 0.0) * CL_STRETCH; d /= abs(d.x) + abs(d.y) + abs(d.z); return vec2(d.x + d.z, d.z - d.x) * 0.5 + 0.5; }
vec3 cloudDir(vec2 uv){ vec2 e = uv * 2.0 - 1.0; vec3 d; d.x = (e.x - e.y) * 0.5; d.z = (e.x + e.y) * 0.5; d.y = max(1.0 - abs(d.x) - abs(d.z), 0.0) / CL_STRETCH; return normalize(d); }
`;

/* ---------- sky-view table (upper hemisphere; lower half of the texture = Rayleigh + multiple scattering + moon, upper half = sun aerosol term without phase) ---------- */
// Adapted from S. Hillaire's sky-view LUT, https://github.com/sebh/UnrealEngineSkyAtmosphere (MIT, (c) 2020 Epic Games, Inc.).
// Changed: absolute azimuth so sun and moon share one table, aerosol phase split off so that the sun glow stays sharp, soft planet shadow, GLSL.
export const SKYVIEW_FRAG = PI2 + /* glsl */ `
varying vec2 vUv; uniform sampler2D tT, tM; uniform vec3 uMieS, uMieA, uES, uEM, uSD, uMD; uniform float uMieH, uMieG, uGrade;
const float RB = ${f(RB)}, RT = ${f(RT)}, HH = ${f(Math.sqrt(RT * RT - RB * RB))};
const vec3 RAY = vec3(0.005802, 0.013558, 0.0331), OZO = vec3(0.00065, 0.001881, 0.000085);
vec3 trans(float h, float mu){
  float r = RB + max(h, 0.001), rho = sqrt(max(r*r - RB*RB, 0.0)), muH = -rho / r;
  float d = max(0.0, -r*mu + sqrt(max(0.0, r*r*(mu*mu - 1.0) + RT*RT))), d0 = RT - r, d1 = rho + HH;
  vec2 uv = clamp(vec2((d - d0) / (d1 - d0), rho / HH), 0.0, 1.0);
  return texture2D(tT, (uv * vec2(${f(TW - 1)}, ${f(TH - 1)}) + 0.5) / vec2(${f(TW)}, ${f(TH)})).rgb * smoothstep(-0.008, 0.008, mu - muH);
}
vec3 multi(float h, float mu){ vec2 uv = clamp(vec2(mu*0.5 + 0.5, h / (RT - RB)), 0.0, 1.0); return texture2D(tM, (uv * vec2(${f(MW - 1)}, ${f(MH - 1)}) + 0.5) / vec2(${f(MW)}, ${f(MH)})).rgb; }
float cs(float nu, float g){ return 3.0/(8.0*SK_PI) * (1.0-g*g)/(2.0+g*g) * (1.0+nu*nu) / pow(1.0+g*g-2.0*g*nu, 1.5); }
void main(){
  bool mieHalf = vUv.y > 0.5; float v = fract(vUv.y * 2.0), el = v*v*SK_PI*0.5, az = (vUv.x - 0.5) * SK_TAU;
  vec3 d = vec3(cos(el)*cos(az), sin(el), cos(el)*sin(az));
  float r0 = RB + ${f(EYE)}, mu = d.y, tMax = -r0*mu + sqrt(max(r0*r0*(mu*mu - 1.0) + RT*RT, 0.0)), nuS = dot(d, uSD), nuM = dot(d, uMD);
  bool sunOn = uES.x + uES.z > 0.0, moonOn = uEM.z > 0.0;
  vec3 L = vec3(0.0), A = vec3(1.0), gr = 1.0 + uGrade*mix(vec3(0.10, -0.03, -0.10), vec3(-0.34, -0.03, 0.30), smoothstep(0.02, 0.5, d.y)); float tp = 0.0;
  for (int i = 0; i < SK_STEPS; i++){
    float a = (float(i) + 1.0) / float(SK_STEPS), t1 = tMax*a*a, t = (tp + t1)*0.5, dt = t1 - tp; tp = t1;
    float r = sqrt(r0*r0 + t*t + 2.0*r0*mu*t), h = max(r - RB, 0.0), dR = exp(-h/${f(HR)}), dM = exp(-h/uMieH);
    vec3 sR = dR*RAY, sM = dM*uMieS, ext = sR + sM + dM*uMieA + max(0.0, h < 25.0 ? h/15.0 - 2.0/3.0 : 8.0/3.0 - h/15.0)*OZO + 1e-7, st = exp(-ext*dt), S = vec3(0.0);
    if (sunOn) { float m = (r0*uSD.y + t*nuS)/r; vec3 T = trans(h, m); S += uES * gr * (mieHalf ? T*sM : T*sR*(3.0/(16.0*SK_PI))*(1.0 + nuS*nuS) + multi(h, m)*(sR + sM)); }
    if (moonOn && !mieHalf) { float m = (r0*uMD.y + t*nuM)/r; S += uEM * (trans(h, m)*(sR*(3.0/(16.0*SK_PI))*(1.0 + nuM*nuM) + sM*cs(nuM, uMieG)) + multi(h, m)*(sR + sM)); }
    L += A * S * (1.0 - st) / ext; A *= st;
  }
  gl_FragColor = vec4(L, 1.0);
}`;

/* ---------- tileable 3D noise: R Perlin-Worley, GBA Worley octaves ---------- */
// Layout after A. Schneider, "The Real-time Volumetric Cloudscapes of Horizon Zero Dawn" (as used by the Godot demo above); code own work.
// h3: hash after "Hash without Sine" by Dave Hoskins, https://www.shadertoy.com/view/4djSRW, MIT, Copyright (c) 2014 David Hoskins; made periodic.
export const NOISE3D_FRAG = /* glsl */ `
varying vec2 vUv; uniform float uZ;
vec3 h3(vec3 p, float per){ p = mod(p, per); vec3 q = fract(p * vec3(.1031, .1030, .0973) + 0.017); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
float worley(vec3 p, float per){ p *= per; vec3 i = floor(p), f = fract(p); float m = 1.0;
  for (int x=-1;x<=1;x++) for (int y=-1;y<=1;y++) for (int z=-1;z<=1;z++){ vec3 o = vec3(x,y,z), r = o + h3(i + o, per) - f; m = min(m, dot(r, r)); } return 1.0 - sqrt(m); }
float grad(vec3 i, vec3 f, float per){ return dot(normalize(h3(i, per) * 2.0 - 1.0 + 1e-4), f); }
float perlin(vec3 p, float per){ p *= per; vec3 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.0-15.0)+10.0); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(grad(i,f,per), grad(i+e.yxx,f-e.yxx,per),u.x), mix(grad(i+e.xyx,f-e.xyx,per), grad(i+e.yyx,f-e.yyx,per),u.x),u.y),
             mix(mix(grad(i+e.xxy,f-e.xxy,per), grad(i+e.yxy,f-e.yxy,per),u.x), mix(grad(i+e.xyy,f-e.xyy,per), grad(i+e.yyy,f-e.yyy,per),u.x),u.y),u.z); }
void main(){ vec3 p = vec3(vUv, uZ);
  float w1 = worley(p, 4.0), w2 = worley(p, 8.0), w3 = worley(p, 14.0), w4 = worley(p, 22.0);
  float pn = 0.5 + 0.95*(perlin(p, 4.0) + 0.5*perlin(p + 0.31, 8.0) + 0.25*perlin(p + 0.7, 16.0));
  float wf = w1*0.625 + w2*0.25 + w3*0.125, pw = clamp((pn - (wf - 1.0)) / (1.0 - (wf - 1.0)), 0.0, 1.0);
  gl_FragColor = vec4(pw, w1*0.6 + w2*0.4, w2*0.6 + w3*0.4, w3*0.55 + w4*0.45); }`;

/* ---------- clouds, baked into a hemisphere texture a few rows per frame ---------- */
// Structure (amortised hemisphere texture, spherical shell, coverage remap, height gradient, light march) adapted from
// clayjohn/godot-volumetric-cloud-demo-v2, https://github.com/clayjohn/godot-volumetric-cloud-demo-v2, MIT (Godot Engine contributors).
// Changed: one shared 3D noise, no weather bitmap, km units, stable shell intersection, multi-octave scattering instead of beer-powder,
// sun or moon as key light, an extra cirrus sheet, distance fade into the sky-view table, cheap 2D variant for low quality.
export const CLOUD_FRAG = MAP_GLSL + /* glsl */ `
precision highp sampler3D;
varying vec2 vUv; uniform sampler3D tN; uniform vec2 uOff; uniform vec4 uShape; // coverage, base km, thickness km, density
uniform vec3 uKeyDir, uKeyCol, uCirCol, uAmbTop, uAmbBot; uniform vec4 uCir; // cirrus amount, stretch dir xy, evolve
uniform float uFlat, uFar, uSpread;
const float RP = 6360.77;
float shellT(float y, float h){ float b = RP*y, c = 2.0*RP*h + h*h; return c / (b + sqrt(b*b + c)); }
float hg(float mu, float g){ return 0.0795775 * (1.0 - g*g) / pow(1.0 + g*g - 2.0*g*mu, 1.5); }
float remap01(float x, float a){ return clamp((x - a) / max(1.0 - a, 1e-3), 0.0, 1.0); }
float coverage(vec2 q){
  vec4 a = texture(tN, vec3(q / 31.0, 0.37)), b = texture(tN, vec3(q.yx / 11.0 + 0.4, 0.81)); float w = (a.r*0.65 + b.r*0.35 - 0.56) * 2.1;
  return clamp(uShape.x + w * uSpread, 0.0, 1.0); }
float density(vec3 p, bool detail){ // p.xz km on the ground, p.y = 0..1 height in the layer
  vec2 q = p.xz + uOff; float cov = coverage(q); if (cov < 0.02) return 0.0;
  float top = mix(0.45 + 0.55*cov, 1.0, uFlat), h = p.y / top; if (h > 1.0) return 0.0;
  float g = smoothstep(0.0, 0.10, h) * mix(1.0 - smoothstep(0.25, 1.0, h), smoothstep(1.0, 0.7, h), uFlat);
  vec3 s = vec3(q.x, p.y * uShape.z, q.y); float n = texture(tN, s.xzy / vec3(7.4, 7.4, 5.0)).r;
  float d = remap01(n * g, 1.0 - cov) * cov; if (d <= 0.0) return 0.0;
  if (detail) { vec4 t = texture(tN, (s.xzy + vec3(0.0, 0.0, uCir.w)) / 1.35 + n*0.06); float e = t.g*0.55 + t.b*0.3 + t.a*0.15; e = mix(1.0 - e, e, clamp(h*5.0, 0.0, 1.0)); d = remap01(d, e * mix(0.42, 0.20, uFlat)); }
  return d * (0.5 + 0.9*h);
}
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float cirrus(vec2 q){ // ice cloud: soft patches combed out along the high wind, with faint fibres
  vec2 a = uCir.yz; q = vec2(dot(q, a), dot(q, vec2(-a.y, a.x))); vec4 w = texture(tN, vec3(q / vec2(120.0, 80.0), 0.13)); vec2 p = q + (w.gb - 0.5) * vec2(8.0, 3.0);
  float n = texture(tN, vec3(p / vec2(70.0, 26.0), 0.52)).r*0.62 + texture(tN, vec3(p / vec2(26.0, 9.0), 0.31)).r*0.38;
  float fib = texture(tN, vec3(p / vec2(41.0, 3.3), 0.7)).r*0.6 + texture(tN, vec3(p / vec2(17.0, 1.5), 0.2)).g*0.4;
  return smoothstep(0.86 - 0.36*uCir.x, 1.12 - 0.22*uCir.x, n + (fib - 0.5)*0.30) * (0.55 + 0.45*fib) * uCir.x; }
void main(){
  vec3 d = cloudDir(vUv); float mu = dot(d, uKeyDir); vec4 res = vec4(0.0);
  float y = max(d.y, 0.004);
#ifdef SK_LOW
  { float t = shellT(y, uShape.y + uShape.z*0.4); vec2 q = d.xz*t; float a = 0.0, cov = coverage(q + uOff);
    vec4 n1 = texture(tN, vec3((q + uOff)/7.4, 0.2)), n2 = texture(tN, vec3((q + uOff)/1.9, 0.6)); float n = n1.r*0.75 + n2.g*0.25;
    a = remap01(n, 1.0 - cov*0.88); vec4 n3 = texture(tN, vec3((q + uOff + uKeyDir.xz*0.6)/7.4, 0.2)); float s = clamp(0.62 + (n1.r - n3.r)*2.2, 0.15, 1.0) * mix(1.0, 0.45, a);
    float al = 1.0 - exp(-a*uShape.w*uShape.z*0.55); vec3 c = uKeyCol * (0.16*s + 0.5*hg(mu, 0.7)*exp(-a*5.0)) + mix(uAmbBot, uAmbTop, 0.5)*0.9;
    float fade = exp(-t / uFar) * smoothstep(0.0, 0.05, d.y); res = vec4(c*al, al) * fade; }
#else
  float t0 = shellT(y, uShape.y), t1 = shellT(y, uShape.y + uShape.z), fade = exp(-t0 / uFar) * smoothstep(0.004, 0.05, d.y);
  if (fade > 0.01) {
    t1 = min(t1, t0 + 16.0); float dt = (t1 - t0) / float(SK_STEPS), t = t0 + dt*ign(gl_FragCoord.xy), T = 1.0; vec3 L = vec3(0.0);
    float p0 = hg(mu, 0.78)*0.55 + hg(mu, -0.15)*0.45, p1 = hg(mu, 0.42), p2 = hg(mu, 0.15);
    for (int i = 0; i < SK_STEPS; i++, t += dt){
      float hh = d.y*t + t*t*(1.0 - d.y*d.y)/(2.0*RP); vec3 p = vec3(d.x*t, (hh - uShape.y)/uShape.z, d.z*t); float r = density(p, true); if (r <= 0.002) continue;
      float od = 0.0, s = 0.09; vec3 q = p; for (int j = 0; j < SK_LSTEPS; j++){ q += vec3(uKeyDir.x, uKeyDir.y/uShape.z, uKeyDir.z)*s; if (q.y > 1.0) break; od += density(q, j < 2)*s; s *= 1.9; }
      od *= uShape.w; float h = clamp(p.y, 0.0, 1.0);
      float sc = p0*exp(-od) + 0.62*p1*exp(-od*0.32) + 0.34*p2*exp(-od*0.09); // Wrenninge-style octaves
      vec3 amb = mix(uAmbBot, uAmbTop, 0.25 + 0.75*h) * (0.55 + 0.45*exp(-r*2.5)), S = uKeyCol*sc*2.6 + amb; float a = exp(-r*uShape.w*dt);
      L += T*S*(1.0 - a); T *= a; if (T < 0.01) break;
    }
    res = vec4(L, 1.0 - T) * fade;
  }
#endif
  if (uCir.x > 0.01 && res.a < 0.98) { float t = shellT(y, 8.5), a = cirrus(d.xz*t + uOff*0.6) * exp(-t/140.0) * smoothstep(0.01, 0.12, d.y) * 0.75;
    vec3 c = uCirCol*(0.16 + 0.55*hg(mu, 0.75) + 0.3*hg(mu, 0.3)) + uAmbTop*0.7; res += vec4(c*a, a)*(1.0 - res.a); }
  gl_FragColor = res;
}`;

/** 1-2-1 tent over the finished march: removes the step dither */
export const RESOLVE_FRAG = /* glsl */ `varying vec2 vUv; uniform sampler2D t; uniform float uPx; void main(){ vec2 o = vec2(uPx*0.5, -uPx*0.5); gl_FragColor = 0.25*(texture2D(t, vUv + o.xx) + texture2D(t, vUv + o.xy) + texture2D(t, vUv + o.yx) + texture2D(t, vUv + o.yy)); }`;

/* ---------- Milky Way detail map in galactic coordinates (baked once) ---------- */
export const MILKY_FRAG = PI2 + /* glsl */ `
varying vec2 vUv; uniform sampler2D tMap; uniform float uB;
void main(){ float l = (vUv.x < 0.5 ? vUv.x : vUv.x - 1.0) * SK_TAU, b = (vUv.y - 0.5) * 2.0 * uB; vec3 p = vec3(cos(b)*cos(l), cos(b)*sin(l), sin(b));
  float n1 = fbm3(p*5.0 + 3.0), n2 = fbm3(p*13.0 + n1*2.0), n3 = fbm3(p*34.0 + 7.0), al = abs(l);
  vec2 w = (vec2(n2, n3) - 0.47) * vec2(0.012, 0.045); float m = texture2D(tMap, vec2(l/SK_TAU, vUv.y) + w).r; m *= m; // sqrt-encoded catalogue outlines
  float c0 = exp(-al*al*1.1), wd = mix(0.085, 0.16, c0) * (0.8 + 0.5*n1), disk = exp(-pow(abs(b)/wd, 1.5)) * mix(0.20, 1.0, exp(-al*0.85)), bulge = exp(-(l*l*7.0 + b*b*34.0));
  float I = disk*0.62 + bulge*0.75 + m*0.95; I *= 0.45 + 1.15*n2;
  // the Great Rift and smaller dust lanes: a warped dark ribbon slightly north of the plane, strongest from the centre to Cygnus
  float rb = b - 0.03 - 0.05*(n1 - 0.45) - 0.035*sin(l*2.1 + 0.6), rift = exp(-pow(abs(rb)/(0.030 + 0.030*n2), 2.0)) * smoothstep(0.30, 0.62, n1*0.55 + n2*0.5) * mix(0.25, 1.0, exp(-al*0.75));
  float dust = smoothstep(0.50, 0.72, n2*0.6 + n3*0.45) * exp(-abs(b)*7.0); I *= (1.0 - 0.88*rift) * (1.0 - 0.62*dust); I *= 0.82 + 0.4*n3; I *= smoothstep(uB, uB*0.72, abs(b));
  vec3 c = mix(vec3(0.60, 0.77, 1.0), vec3(1.0, 0.90, 0.76), clamp(c0*0.8 + bulge - 0.1, 0.0, 1.0)); c = mix(c, vec3(1.0, 0.72, 0.56), 0.25*rift);
  gl_FragColor = vec4(c*max(I, 0.0), 1.0); }`;

/* ---------- lunar disk: albedo map of the near side (baked once). Mare positions approximate, own work ---------- */
export const MOON_FRAG = /* glsl */ `
varying vec2 vUv;
float bl(vec2 p, vec2 c, vec2 r, float a){ p -= c; float s = sin(a), k = cos(a); p = vec2(p.x*k + p.y*s, -p.x*s + p.y*k)/r; return exp(-dot(p, p)*1.15); }
void main(){ vec2 p = vUv*2.0 - 1.0; float n = fbm(p*4.0 + 9.0), n2 = fbm(p*11.0), n3 = vnoise(p*34.0); vec2 q = p + (vec2(fbm(p*6.0 + 3.0), fbm(p*6.0 + 31.0)) - 0.47)*0.22; float m = 0.0;
  m += bl(q, vec2(-0.26, 0.52), vec2(0.31, 0.27), 0.0);            // Imbrium
  m += bl(q, vec2(0.28, 0.46), vec2(0.19, 0.17), 0.0);             // Serenitatis
  m += bl(q, vec2(0.47, 0.14), vec2(0.24, 0.18), 0.4);             // Tranquillitatis
  m += 0.95*bl(q, vec2(0.80, 0.28), vec2(0.10, 0.12), 0.0);        // Crisium
  m += 0.85*bl(q, vec2(0.74, -0.08), vec2(0.11, 0.20), 0.2);       // Fecunditatis
  m += 0.8*bl(q, vec2(0.52, -0.26), vec2(0.09, 0.10), 0.0);        // Nectaris
  m += 0.95*bl(q, vec2(-0.66, 0.24), vec2(0.23, 0.48), 0.15);      // Oceanus Procellarum
  m += 0.9*bl(q, vec2(-0.40, 0.06), vec2(0.24, 0.17), 0.0);        // Insularum / Cognitum
  m += 0.9*bl(q, vec2(-0.24, -0.34), vec2(0.20, 0.17), 0.3);       // Nubium
  m += 0.95*bl(q, vec2(-0.60, -0.40), vec2(0.11, 0.12), 0.0);      // Humorum
  m += 0.7*bl(q, vec2(0.02, 0.83), vec2(0.42, 0.05), 0.0);         // Frigoris
  m += 0.7*bl(q, vec2(0.06, 0.24), vec2(0.11, 0.07), 0.6);         // Vaporum
  m = smoothstep(0.30, 0.66, m + (n2 - 0.47)*0.35);
  float a = mix(0.95, 0.44, m*(0.8 + 0.35*n)); a *= 0.86 + 0.26*n2; a += (n3 - 0.5)*0.10*(1.0 - m*0.7);
  vec2 ty = p - vec2(-0.13, -0.68); float r = length(ty), an = atan(ty.y, ty.x), ray = pow(0.5 + 0.5*sin(an*11.0 + 3.0*vnoise(vec2(an*3.0, 1.0))), 5.0); // Tycho
  a += 0.24*ray*exp(-r*2.0)*(1.0 - 0.5*m) + 0.30*smoothstep(0.075, 0.03, r) - 0.16*smoothstep(0.03, 0.015, r);
  a += 0.26*exp(-dot(p - vec2(-0.33, 0.17), p - vec2(-0.33, 0.17))*190.0) + 0.20*exp(-dot(p - vec2(-0.60, 0.14), p - vec2(-0.60, 0.14))*320.0) + 0.30*exp(-dot(p - vec2(-0.67, 0.40), p - vec2(-0.67, 0.40))*700.0); // Copernicus, Kepler, Aristarchus
  gl_FragColor = vec4(vec3(1.0, 0.975, 0.93)*a, 1.0); }`;

/* ---------- dome ---------- */
export const DOME_VERT = /* glsl */ `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 100.0, 1.0); gl_Position = p.xyww; }`;
export const DOME_FRAG = MAP_GLSL + /* glsl */ `
varying vec3 vDir;
uniform sampler2D tSky, tCloudA, tCloudB, tMilky, tMoon; uniform float uCloudMix, uMieG, uStarVis, uMilky, uOver, uHaze; uniform vec4 uCloudShift; uniform vec2 uSkySize;
uniform vec3 uDisk, uGlowCol, uMoonLit, uMoonX, uMoonY, uOverTop, uOverHor, uNightBase, uDustCol; uniform mat3 uGal; uniform vec4 uFlash; uniform float uBolt, uMilkyB, uMoonR;
float sk_cs(float nu, float g){ return 3.0/(8.0*SK_PI) * (1.0-g*g)/(2.0+g*g) * (1.0+nu*nu) / pow(max(1.0+g*g-2.0*g*nu, 1e-4), 1.5); }
vec4 cloudsAt(vec3 d){ vec3 a = vec3(d.x + uCloudShift.x*d.y, d.y, d.z + uCloudShift.y*d.y), b = vec3(d.x + uCloudShift.z*d.y, d.y, d.z + uCloudShift.w*d.y);
  return mix(texture2D(tCloudA, cloudUv(a)), texture2D(tCloudB, cloudUv(b)), uCloudMix); }
void main(){
  vec3 d = normalize(vDir); float y = max(d.y, 0.0), v = sqrt(asin(min(y, 1.0)) / (SK_PI*0.5)), u = atan(d.z, d.x)/SK_TAU + 0.5;
  float hv = (0.5 + v*(uSkySize.y*0.5 - 1.0)) / uSkySize.y, nu = dot(d, uSunDir), nm = dot(d, uMoonDir);
  vec3 col = texture2D(tSky, vec2(u, hv)).rgb, mie = texture2D(tSky, vec2(u, hv + 0.5)).rgb;
  col += mie * (sk_cs(nu, uMieG)*0.92 + sk_cs(nu, 0.975)*0.045);
  // night: airglow, Milky Way
  col += uNightBase * (1.0 + 0.9*exp(-y*6.0));
  vec4 cl = d.y > -0.02 ? cloudsAt(d) : vec4(0.0);
  if (uMilky > 0.001) { vec3 g = uGal * d; float b = asin(clamp(g.z, -1.0, 1.0)) / uMilkyB*0.5 + 0.5; if (b > 0.0 && b < 1.0) col += texture2D(tMilky, vec2(atan(g.y, g.x)/SK_TAU, b)).rgb * uMilky * (1.0 - exp(-y*7.0)); }
  // overcast veil replaces the clear gradient when the cover closes
  col = mix(col, mix(uOverHor, uOverTop, pow(y, 0.5)), uOver);
  float open = 1.0 - cl.a;
  // sun disk + aureole
  float sd = acos(clamp(nu, -1.0, 1.0)); float disk = smoothstep(0.0088, 0.0072, sd); col += uDisk * (disk*(0.55 + 0.45*sqrt(max(1.0 - sd*sd/7.7e-5, 0.0))) * open*open*(1.0 - uOver)) * smoothstep(-0.012, 0.0, d.y);
  // moon
  if (nm > 0.9) { float sm = acos(clamp(nm, -1.0, 1.0)); vec3 ml = uMoonLit * open * (1.0 - 0.96*uOver) * smoothstep(-0.02, 0.02, d.y);
    vec2 q = vec2(dot(d, uMoonX), dot(d, uMoonY)) / uMoonR; float r2 = dot(q, q);
    if (r2 < 1.1 && uMoonLit.b > 0.0) { float edge = smoothstep(1.0, 0.93, sqrt(r2)); vec3 n = normalize(uMoonX*q.x + uMoonY*q.y - uMoonDir*sqrt(max(1.0 - r2, 0.0))); float nl = dot(n, uSunDir);
      col = mix(col, col*0.35 + texture2D(tMoon, q*0.5 + 0.5).rgb * uMoonLit * open * (smoothstep(-0.03, 0.30, nl) + 0.012), edge); }
    col += ml * vec3(0.75, 0.88, 1.0) * (0.016*exp(-max(sm - uMoonR, 0.0)*70.0) + 0.0045*exp(-sm*14.0)) * (1.0 + 2.5*cl.a*open); }
  col = col*open + cl.rgb;
  if (uFlash.w > 0.001) { float a = max(dot(normalize(d.xz + 1e-4), uFlash.xz), 0.0), g = pow(a, 10.0)*exp(-y*1.6); col += vec3(0.72, 0.80, 1.0) * uFlash.w * (0.10 + g*(0.35 + 0.9*cl.a)*(0.6 + 0.8*fbm(d.xz/(y + 0.25)*3.0)));
    float az = atan(d.z, d.x) - atan(uFlash.z, uFlash.x); az = mod(az + SK_PI, SK_TAU) - SK_PI; float yy = d.y*26.0, off = (fbm(vec2(yy*0.35, uBolt)) - 0.47)*0.16 + (vnoise(vec2(yy*3.0, uBolt + 5.0)) - 0.5)*0.012; // a distant bolt
    if (abs(az) < 0.3 && d.y < 0.26 && d.y > -0.01) col += vec3(0.85, 0.88, 1.0) * uFlash.w * 9.0 * exp(-abs(az - off)*900.0) * smoothstep(0.26, 0.18, d.y); }
  // the haze layer near the ground: same law as gtApplyFog for a ray that leaves the layer, weak on clear days so the dusk colours survive
  float s = pow(max(nu, 0.0), 6.0); vec3 fogc = uFogColor + uSunColor*0.12*s;
  float od = uFogDensity * exp(-max(cameraPosition.y - uFogHeight, 0.0)*uFogFalloff) / (max(uFogFalloff, 0.004) * max(d.y, 0.004)) * uHaze;
  col = mix(col, fogc, (1.0 - exp(-od)) * (1.0 - smoothstep(0.55, 1.0, y)*0.6)); 
  col = mix(col, mix(col, fogc, 0.8), smoothstep(0.012, -0.03, d.y)); // below the horizon: haze only
  col += (hash12(gl_FragCoord.xy) - 0.5) * (col*0.012 + 0.0004);    // dither against banding
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

/* ---------- stars ---------- */
export const STAR_VERT = MAP_GLSL + /* glsl */ `
attribute vec4 aStar; varying vec3 vCol; varying float vSoft; uniform mat3 uE2W; uniform float uStarVis, uLimit, uPx, uMoonR, uOver, uMoonWash; uniform sampler2D tCloudB; uniform vec4 uCloudShift;
void main(){
  vec3 d = uE2W * position; float mag = aStar.w;
  float X = 1.0 / (max(d.y, 0.0) + 0.05), ext = 0.16 * X;                       // airmass extinction in magnitudes
  float vis = smoothstep(uLimit + 0.6, uLimit - 0.9, mag + ext) * uStarVis * smoothstep(-0.005, 0.03, d.y);
  float tw = 1.0 + (0.10 + 0.30*exp(-d.y*5.0)) * sin(uTime*(5.0 + 7.0*fract(mag*91.7)) + position.x*971.0 + position.y*613.0) * sin(uTime*(3.1 + 4.0*fract(mag*37.3)) + position.z*433.0);
  float I = 4.2 * pow(10.0, -0.4 * (mag + ext - 1.0) * 0.66) * tw;                      // slightly compressed magnitude scale (eye response)
  vec4 c = texture2D(tCloudB, cloudUv(vec3(d.x + uCloudShift.z*d.y, d.y, d.z + uCloudShift.w*d.y))); I *= pow(1.0 - c.a, 1.5) * (1.0 - uOver);
  if (dot(d, uMoonDir) > cos(uMoonR*1.02)) vis = 0.0; I *= 1.0 - uMoonWash*smoothstep(0.80, 1.0, dot(d, uMoonDir));
  float sz = uPx * clamp(1.5 + 2.0*pow(I, 0.36), 1.7, 6.5); vSoft = sz; float minPx = 1.7; if (sz < minPx) { sz = minPx; }
  vCol = aStar.xyz * I * vis * 0.85; vCol = mix(vCol, vCol * vec3(1.0, 0.82, 0.62), exp(-d.y*9.0));
  gl_PointSize = sz + 1.0; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * d * 100.0, 1.0); gl_Position = vis*I < 0.002 ? vec4(2.0, 2.0, 2.0, 1.0) : p.xyww;
}`;
export const STAR_FRAG = /* glsl */ `varying vec3 vCol; varying float vSoft; void main(){ vec2 p = gl_PointCoord*2.0 - 1.0; float r = dot(p, p); if (r > 1.0) discard; float g = exp(-r*5.0) + 0.05*(1.0 - r); gl_FragColor = vec4(vCol*g, 1.0); }`;
