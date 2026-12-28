// Water surface shader (lake + stream share all of it; `STREAM` adds the strip-space current).
//
// Sources, details in docs/credits/water.json:
//  - three.js Water2 (MIT, https://github.com/mrdoob/three.js) after A. Vlachos, "Water Flow in Portal 2": two-phase flow
//  - Jasper Flick, "Texture Distortion", https://catlikecoding.com/unity/tutorials/flow/texture-distortion/: per-cycle uv jump,
//    -0.5 flow offset and noisy phase
//  - PlayCanvas water.mjs (MIT, https://github.com/playcanvas/engine/blob/main/scripts/esm/water.mjs): filtered wave slopes
//    widen the sun highlight; two sliding caustic layers gated by depth
//  - Evan Wallace, WebGL Water (MIT, https://github.com/evanw/webgl-water): caustics looked up along the refracted light ray
// Own work: rain rings (rainRings), the caustic texture (water_bake.js), glints of wind ripples, banks and shore wash.
import { GRASS_TINT_GLSL } from './terrain_tint.js';
import { SLOPE_MAX } from './water_bake.js';

export const WATER_VERT = /* glsl */ `
attribute vec2 aY;            // surface height at full level / at drought level
uniform vec4 uLvl;            // x drought 0-1, y lake height, z ice 0-1, w planar reflection weight
varying vec3 vW;
#ifdef STREAM
attribute vec4 aStrip;        // s, lateral, lake weight, turbulence
attribute vec3 aBase;         // tangent xz, half-width of the visible surface
varying vec4 vStrip;
varying vec2 vTan;
varying float vYF;
#endif
void main(){
  vec3 p = position; p.y = mix(aY.x, aY.y, uLvl.x);
#ifdef STREAM
  vStrip = aStrip; vTan = aBase.xy; vYF = aY.x;
  float k = aStrip.w * (1.0 - aStrip.z) * (1.0 - smoothstep(0.5, 1.0, abs(aStrip.y)/aBase.z));
  // standing waves where the bed is steep: fixed in place, breathing a little
  p.y += k * (0.075*sin(aStrip.x*2.3 + 1.7*sin(aStrip.y*0.9)) + 0.035*sin(aStrip.x*4.7 - uTime*2.6 + aStrip.y*1.9));
#endif
  vW = p; vFogWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

export const WATER_FRAG = /* glsl */ `
${GRASS_TINT_GLSL}
uniform sampler2D tWave, tDetail, tLake;
uniform vec4 uLvl;
uniform vec4 uScrA, uScrB;    // wind scroll of the ripple layers, in tiles
uniform vec4 uWx;             // x wind speed, y cloud 0-1, z moonlight 0-1, w 1 = drought tint
uniform vec4 uLakeBox;        // lake texture: xz of the corner, 1/size
uniform vec3 uMoonCol;
varying vec3 vW;
#ifdef STREAM
uniform sampler2D tStrip;
uniform vec3 uStripMap;       // s offset, 1/length, 1/(2*lateral range)
varying vec4 vStrip;
varying vec2 vTan;
varying float vYF;
#endif
#ifdef PLANAR
uniform sampler2D tRefl;
uniform mat4 uReflMat;
#endif
const float SM = ${SLOPE_MAX.toFixed(2)};
const vec2 JUMP = vec2(0.24, 0.2083333);

struct Surf { vec2 sl; float var; float foam; float caus; };

/* one ripple layer: xy = slope (rms 1), z = variance that the mip filter removed */
vec3 wv(vec2 uv){ vec4 t = texture2D(tWave, uv); vec2 s = (t.xy*2.0 - 1.0)*SM; return vec3(s, max(t.z*SM*SM - dot(s, s), 0.0)); }

/* two-phase flow map lookup in any flat space q (metres), velocity v, tiles per metre k */
vec3 flowWave(vec2 q, vec2 v, vec2 k, float period, float ph){
  float t = uTime/period + ph, a = fract(t), b = fract(t + 0.5);
  float wa = 1.0 - abs(1.0 - 2.0*a), wb = 1.0 - wa;
  vec2 ua = (q - v*(a - 0.5)*period)*k + floor(t)*JUMP, ub = (q - v*(b - 0.5)*period)*k + 0.5 + floor(t + 0.5)*JUMP;
  vec3 A = wv(ua), B = wv(ub);
  float n = inversesqrt(wa*wa + wb*wb);                     // two unrelated patterns: keep the variance, not the sum
  return vec3((A.xy*wa + B.xy*wb)*n, (A.z*wa*wa + B.z*wb*wb)*n*n);
}
float flowTex(vec2 q, vec2 v, vec2 k, float period, float ph){   // same, for the foam pattern
  float t = uTime/period + ph, a = fract(t), b = fract(t + 0.5), wa = 1.0 - abs(1.0 - 2.0*a);
  float A = texture2D(tDetail, (q - v*(a - 0.5)*period)*k + floor(t)*JUMP).b;
  float B = texture2D(tDetail, (q - v*(b - 0.5)*period)*k + 0.37 + floor(t + 0.5)*JUMP).b;
  float m = A*wa + B*(1.0 - wa);
  return clamp(0.5 + (m - 0.5)*inversesqrt(wa*wa + (1.0 - wa)*(1.0 - wa)), 0.0, 1.0);
}

/* Rain rings, own work. One layer is a grid whose cells take turns: a cell waits, a drop falls somewhere in it, a short train
   of waves runs outwards and dies. The height is H = A(age)*G(x)*sin(k*x) with x = distance - front(age), and the function
   returns its slope dH/dr along the ray from the impact. The front slows down as it widens, G is a bell that trails the front,
   and the amplitude falls with the ring's circumference, so energy spreads out as on real water.
   Looking at the 2x2 nearest cell centres is enough: a ring dies within 0.8 of a cell, the next centre is at least 0.88 away. */
vec2 rainRings(vec2 p, float amount, out float splash){
  vec2 g = floor(p - 0.5), sum = vec2(0.0); splash = 0.0;
  for (int k = 0; k < 4; k++) {
    vec2 id = g + vec2(float(k & 1), float(k >> 1));
    float clock = uTime*0.85 + hash12(id*1.31 + 4.1)*29.0, turn = floor(clock), age = clock - turn;
    vec3 rnd = vec3(hash22(id + turn*vec2(3.3, 5.9)), hash12(id*2.17 + turn*1.13));
    if (rnd.z > amount) continue;                                     // lighter rain: more turns stay empty
    vec2 d = p - (id + 0.5 + (rnd.xy - 0.5)*0.24); float r = length(d);
    float front = 0.80*(1.0 - exp(-1.7*age)), x = r - front + 0.07;   // the middle of the train runs a little behind the front
    if (abs(x) > 0.30) continue;
    float k0 = 34.0, bell = exp(-x*x*95.0), amp = (1.0 - age)*(1.0 - age)/(0.55 + 2.2*front);
    sum += d/max(r, 0.004)*bell*amp*(cos(k0*x) - 190.0*x/k0*sin(k0*x));
    splash += (1.0 - smoothstep(0.0, 0.09, age))*(1.0 - smoothstep(0.02, 0.07, r));
  }
  return sum;
}

/* still water: wind ripples in patches, plus the plume that the stream pushes into the lake */
Surf lakeSurf(vec2 p, vec4 d, float depth){
  float ws = uWx.x;
  vec2 g = p*0.021 - uScrB.zw;
  float gust = smoothstep(0.30, 0.72, vnoise(g)*0.62 + vnoise(g*2.9 + 11.3)*0.38);      // cat's paws
  float amp = (0.030 + 0.017*ws)*mix(0.30, 1.05, gust)*(0.35 + 0.65*smoothstep(0.1, 1.6, depth));
  vec2 wp = p + 2.6*vec2(vnoise(p*0.075), vnoise(p*0.075 + 19.0));                       // bend the crests, or the baked lattice lines up into fans
  vec3 a = wv(wp*0.083 + uScrA.xy);
  vec3 b = wv(mat2(0.79, -0.61, 0.61, 0.79)*wp*0.217 + uScrA.zw);
  vec3 c = wv(mat2(-0.52, 0.85, -0.85, -0.52)*p*0.61 + uScrB.xy);
  Surf o; o.sl = amp*(a.xy*0.60 + b.xy*0.62 + c.xy*0.50);
  o.var = amp*amp*(a.z*0.36 + b.z*0.38 + c.z*0.25);
  o.caus = 1.0; o.foam = 0.0;
  float sp = length(d.yz);
  if (sp > 0.02) {                                                                       // inflow plume
    float w = smoothstep(0.02, 0.45, sp), ph = vnoise(p*0.35);
    vec3 f = flowWave(p, d.yz, vec2(0.40), 2.4, ph), f2 = flowWave(p.yx, d.zy, vec2(0.93), 1.7, ph + 0.4);
    float fa = 0.12*w; o.sl += fa*(f.xy*0.6 + f2.yx*0.5); o.var += fa*fa*(f.z*0.36 + f2.z*0.25);
    float pat = flowTex(p, d.yz, vec2(0.33), 2.8, ph);
    o.foam = smoothstep(1.0 - d.w*1.1, 1.38 - d.w*1.1, pat*0.75 + 0.25*texture2D(tDetail, p*0.9 - d.yz*uTime*0.33).b);
  }
  // a thin, broken line of froth where wavelets die on the shore
  float lap = depth + 0.018*sin(uTime*0.9 + 5.0*vnoise(p*0.23)) ;
  float froth = smoothstep(0.075, 0.03, lap)*smoothstep(0.0, 0.02, lap);
  float br = texture2D(tDetail, p*0.55 + uScrA.zw*0.4).b*texture2D(tDetail, p*0.07).b;
  o.foam = max(o.foam, froth*smoothstep(0.22, 0.50, br)*0.55*smoothstep(0.5, 4.0, ws));
  return o;
}

#ifdef STREAM
/* running water in strip space: x = along the current, y = across */
Surf streamSurf(vec2 st, vec4 d, float depth, vec2 T){
  float foamPot = d.y, sp = d.z; vec2 v = vec2(sp, d.w);
  float ph = vnoise(st*vec2(0.21, 0.5));
  vec3 a = flowWave(st, v, vec2(0.27, 0.36), 2.2, ph);
  vec3 b = flowWave(vec2(0.86*st.x + 0.5*st.y, 0.86*st.y - 0.5*st.x), vec2(0.86*v.x + 0.5*v.y, 0.86*v.y - 0.5*v.x), vec2(0.74, 0.70), 1.4, ph*1.7 + 0.3);
  b.xy = vec2(0.86*b.x - 0.5*b.y, 0.86*b.y + 0.5*b.x);
  float shal = smoothstep(0.02, 0.35, depth);
  float amp = (0.040 + 0.062*sp + 0.16*foamPot)*(0.45 + 0.55*shal);
  vec2 s = amp*(a.xy*0.74 + b.xy*0.58); s.x -= 0.03*sp*shal;
  Surf o; o.var = amp*amp*(a.z*0.52 + b.z*0.38);
  o.sl = T*s.x + vec2(-T.y, T.x)*s.y;
  // white water: long streaks and small bubble rafts, both carried by the current
  float p1 = flowTex(st, v, vec2(0.21, 0.40), 2.4, ph), p2 = flowTex(st + 7.3, v, vec2(0.80, 1.05), 1.1, ph*1.3 + 0.2);
  float pat = p1*0.58 + p2*0.42, k = foamPot;
  o.foam = smoothstep(1.02 - k, 1.52 - k*0.95, pat)*smoothstep(0.02, 0.12, k)*(0.72 + 0.28*p2);
  o.caus = 1.0 - 0.75*smoothstep(0.1, 0.5, foamPot);
  return o;
}
#endif

float causticWeb(vec2 q, vec2 drift){
  vec2 a = q*0.40 + drift + 0.013*uTime*vec2(1.0, 0.62), b = mat2(0.80, 0.60, -0.60, 0.80)*q*0.34 + drift - 0.015*uTime*vec2(0.55, -0.9);
  float x = texture2D(tDetail, a).r, y = texture2D(tDetail, b).g;
  float m = mix(min(x, y), 0.5*(x + y), 0.45); return m*m*(1.8 + 4.0*m);
}

/* what a reflected ray meets: marches the terrain height texture, so banks, hills and the tepe show up in the water */
vec3 reflEnv(vec3 p, vec3 R, vec3 light){
  vec3 sky = skyColor(R);
  float left = 1.0, t = 1.2; vec2 hit = p.xz; float hd = 0.0, got = 0.0;
  for (int i = 0; i < REFL_STEPS; i++) {
    vec3 q = p + R*t; float d = gtHeight(q.xz) - q.y, a = smoothstep(-0.015*t, 0.05*t + 0.06, d)*left;
    hit = mix(hit, q.xz, a > 0.0 ? a/(got + a) : 0.0); hd += a*t; got += a; left -= a; t *= REFL_GROW;
    if (left < 0.02) break;
  }
  if (got > 0.01) {
    vec4 m = texture2D(uMaskTex, gtUv(hit)); vec3 g = grassTintM(hit, m);
    g = mix(g, vec3(0.30, 0.225, 0.14), max(m.r, m.b*0.55)); g = mix(g, vec3(0.44, 0.39, 0.30), m.g*0.75);
    g = mix(g, vec3(0.80, 0.83, 0.90), uSnow*0.9);
    vec3 c = g*light*0.85; float f = 1.0 - exp(-uFogDensity*hd/max(got, 0.01)*0.8); c = mix(c, uFogColor, f);
    sky = mix(sky, c, got);
  }
  return sky;
}

/* sun or moon seen in a facetted surface: slope distribution of (mean slope sl, variance v) */
float glitter(vec3 L, vec3 V, vec2 sl, float v){
  vec3 H = normalize(L + V); vec2 d = -H.xz/max(H.y, 0.05) - sl;
  float hv = max(dot(H, V), 0.0), F = 0.02 + 0.98*pow(1.0 - hv, 5.0);
  return F*exp(-dot(d, d)/v)/(3.14159*v)/(4.0*max(V.y, 0.08)*pow(max(H.y, 0.1), 4.0));
}

void main(){
  vec3 toCam = cameraPosition - vW; float dist = length(toCam); vec3 V = toCam/dist; V.y = max(V.y, 0.004);
  vec2 p = vW.xz;
  vec4 ld = texture2D(tLake, (p - uLakeBox.xy)*uLakeBox.zw);        // bed height, flow xz, foam
  float depth; Surf S; float turb = 0.0, lakeW = 1.0;
#ifdef STREAM
  vec4 sd = texture2D(tStrip, vec2((vStrip.x + uStripMap.x)*uStripMap.y, vStrip.y*uStripMap.z + 0.5)); // bed - surface, foam, speed, side speed
  lakeW = vStrip.z; sd.yzw *= vec3(mix(1.0, 0.8, uLvl.x), mix(1.0, 0.72, uLvl.x), 1.0);
  depth = mix(vW.y - (vYF + sd.x), vW.y - ld.x, lakeW);
  Surf A, B; vec2 T = normalize(vTan);
  if (lakeW < 0.999) A = streamSurf(vStrip.xy, sd, depth, T);
  if (lakeW > 0.001) B = lakeSurf(p, ld, depth);
  if (lakeW <= 0.001) S = A; else if (lakeW >= 0.999) S = B;
  else { S.sl = mix(A.sl, B.sl, lakeW); S.var = mix(A.var, B.var, lakeW); S.foam = mix(A.foam, B.foam, lakeW); S.caus = mix(A.caus, B.caus, lakeW); }
  turb = sd.y*(1.0 - lakeW);
#else
  depth = vW.y - ld.x;
  S = lakeSurf(p, ld, depth);
#endif
  if (depth < -0.12) discard;                                     // under the bank: the ground hides it anyway
  depth = max(depth, 0.0);

  float splash = 0.0;
  if (uRain > 0.01) {
    float near = smoothstep(34.0, 12.0, dist);
    if (near > 0.0) { float s1, s2; vec2 r = rainRings(p*2.6, uRain*0.95, s1) + 0.8*rainRings(p.yx*4.1 + 3.3, uRain*0.8, s2).yx; S.sl += r*0.42*near; splash = (s1 + s2*0.7)*near; }
    S.var += 0.010*uRain*(1.0 - 0.6*near);
  }

  // ------------------------------------------------ ice
  float ice = 0.0, dust = 0.0, crack = 0.0, iceT = 0.0;
  if (uLvl.z > 0.001) {
    float n = vnoise(p*0.11)*0.65 + vnoise(p*0.47 + 9.0)*0.35;
    float reach = mix(0.30 - 0.22*smoothstep(0.03, 0.3, turb), mix(2.35, 0.20, smoothstep(0.10, 0.42, length(ld.yz))), lakeW);              // depth up to which the water is closed
    iceT = uLvl.z*reach*(0.62 + 0.76*n) - depth;                                          // > 0: frozen
    vec2 w = p + 1.3*vec2(vnoise(p*0.33), vnoise(p*0.33 + 31.0));
    float big = texture2D(tDetail, w*0.021).a, sm = texture2D(tDetail, w.yx*0.074 + 0.3).a;
    float rim = smoothstep(0.55, 0.0, iceT/reach);                                         // near the open water the sheet breaks into plates
    float gap = 0.42*rim*rim;
    float fw = clamp(dist*0.004, 0.02, 0.3);
    ice = smoothstep(0.0, fw + 0.04, min(iceT/reach*6.0, sm*0.8 + big*0.35 - gap))*smoothstep(-0.02, 0.03, iceT);
    float keep = smoothstep(0.42, 0.60, vnoise(p*0.09 + 3.0));
    crack = max(smoothstep(0.055, 0.008, big), 0.6*keep*smoothstep(0.045, 0.006, sm))*smoothstep(90.0, 25.0, dist);
    float drift = vnoise(vec2(p.x*0.20 + p.y*0.07, p.y*0.62 - p.x*0.18))*0.6 + vnoise(p*1.7)*0.25 + vnoise(p*0.05 + 5.0)*0.45;
    dust = smoothstep(0.42, 0.78, drift + 0.28*uSnow - 0.12 + 0.25*smoothstep(0.35, 0.0, depth));
    dust *= 1.0 - 0.8*rim;
  }

  // ------------------------------------------------ light
  float day = smoothstep(-0.03, 0.07, uSunDir.y), moonUp = smoothstep(-0.02, 0.12, uMoonDir.y)*uWx.z;
  vec3 sun = uSunColor*day, moon = uMoonCol*moonUp;
  vec3 E = (sun*max(uSunDir.y, 0.0) + uAmbient*2.1 + moon*max(uMoonDir.y, 0.0))/3.14159;  // radiance of a white diffuse surface

  vec2 sl = S.sl; float var = S.var + 0.0013 + 0.00001*min(dist, 200.0);
  sl = mix(sl, (vec2(vnoise(p*1.3), vnoise(p*1.3 + 40.0)) - 0.5)*0.05, ice); var = mix(var, 0.006 + 0.05*dust, ice);
  vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y));
  float ndv = max(dot(N, V), 0.015), sg = sqrt(var);
  // mean Fresnel term of a rough facetted surface
  float F = 0.02 + 0.98*pow(1.0 - ndv, 5.0*exp(-2.69*sg))/(1.0 + 22.7*pow(sg, 1.5));

  // ------------------------------------------------ reflection
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.35*sg*sg + 0.002; R = normalize(R);
  vec3 refl;
#ifdef PLANAR
  float pw = uLvl.w*lakeW;
  if (pw < 0.999) refl = reflEnv(vW, R, E);
  if (pw > 0.001) {
    vec4 q = uReflMat*vec4(vW, 1.0); vec2 uv = q.xy/q.w;
    float k = 1.0/(1.0 + dist*0.02);                              // slopes move the lookup less with distance (perspective)
    vec2 right = normalize(vec2(-V.z, V.x));
    uv += vec2(-dot(sl, right)*0.42, -abs(dot(sl, normalize(V.xz)))*0.55 - 0.02*sg)*k;
    uv.y -= 1.3/float(textureSize(tRefl, 0).y);                   // only ever upwards: below the water line there is no picture
    vec3 pr = min(texture2D(tRefl, clamp(uv, 0.002, 0.998)).rgb, vec3(5.0));
    refl = pw < 0.999 ? mix(refl, pr, pw) : pr;
  }
#else
  refl = reflEnv(vW, R, E);
#endif

  // ------------------------------------------------ body: absorption, scattering, lit bed
  float cosT = sqrt(1.0 - (1.0 - ndv*ndv)/1.777), path = depth*(1.0/cosT + 0.85);
  vec3 sigma = mix(vec3(0.34, 0.115, 0.155), vec3(0.80, 0.24, 0.30), lakeW);                // clear spring water / greener lake
  vec3 Tr = exp(-sigma*path); float tMin = Tr.r;                                          // red dies first
  vec3 deep = mix(vec3(0.021, 0.044, 0.036), vec3(0.0120, 0.0345, 0.0335), lakeW);
  deep = mix(deep, vec3(0.040, 0.062, 0.040), uWx.w*0.55);                                // low summer water is murkier
  vec3 bed = mix(vec3(0.155, 0.125, 0.080), vec3(0.23, 0.20, 0.15), 0.4)*mix(1.0, 0.85, smoothstep(0.0, 1.5, depth));
  vec3 body = deep*E*(1.0 - Tr);
  body += bed*E*(Tr - tMin)*0.8;                                                          // tint what the frame buffer shows through
  float cover = max(uSnow*0.92, max(uWet*0.55, uWx.w*0.72))*smoothstep(0.02, 0.17, depth);  // the ground module puts snow and puddles on the bed too: paint our own bed there
  if (cover > 0.01) {
    vec2 bp = p - V.xz/max(V.y, 0.25)*depth*0.5; float st = texture2D(tDetail, bp*0.31).a*0.6 + texture2D(tDetail, bp.yx*0.77).a*0.4;
    body += bed*E*tMin*cover*(0.45 + 0.75*st*(0.6 + 0.8*vnoise(bp*1.9)));
  }
  if (depth < 2.6 && dist < 90.0 && day > 0.01) {
    vec3 Lr = -refract(-normalize(vec3(uSunDir.x, max(uSunDir.y, 0.12), uSunDir.z)), vec3(0.0, 1.0, 0.0), 0.75);
    vec2 q = p - V.xz/max(V.y, 0.25)*depth*0.55 + Lr.xz/Lr.y*depth;                       // bed point seen, then along the light
    float web = causticWeb(q + sl*depth*1.4, vec2(0.0));
    float gate = smoothstep(0.015, 0.16, depth)*exp(-depth*1.05)*smoothstep(90.0, 45.0, dist)*S.caus;
    body += bed*sun*max(uSunDir.y, 0.0)*(0.62*web - 0.06)*gate*Tr*(1.0 - 0.85*uWx.y);
  }
  float a = 1.0 - (1.0 - F)*tMin*(1.0 - cover);
  vec3 col = refl*F + max(body, 0.0)*(1.0 - F);

  // ------------------------------------------------ sun, moon
  float clear = 1.0 - 0.9*uWx.y*uWx.y;
  // seen from nearby the sun is not one soft patch but many small mirrors: spread part of the roughness out as ripples of a hand's width, each sharp in itself
  float near = smoothstep(46.0, 14.0, dist)*(1.0 - ice), gs = glitter(uSunDir, V, sl, var);
  if (near > 0.0) {
    float fine = smoothstep(16.0, 5.0, dist);
    vec2 r1 = p*6.1 + vec2(0.75, -0.52)*uTime, r2 = mat2(0.80, 0.60, -0.60, 0.80)*p*15.3 - vec2(0.62, 0.91)*uTime, r3 = mat2(0.28, 0.96, -0.96, 0.28)*p*33.0 + vec2(1.3, 0.8)*uTime;
    vec2 rip = (vec2(vnoise(r1), vnoise(r1 + 37.0)) - 0.5)*1.9 + (vec2(vnoise(r2), vnoise(r2 + 71.0)) - 0.5)*2.3 + (vec2(vnoise(r3), vnoise(r3 + 13.0)) - 0.5)*1.8*fine;
    gs = mix(gs, gs*0.05 + 0.9*glitter(uSunDir, V, sl + rip*sg*1.25, var*0.10), near);
  }
  vec3 gl = sun*min(gs, 9.0)*smoothstep(0.0, 0.05, uSunDir.y);
  gl += moon*min(glitter(uMoonDir, V, sl, var), 12.0)*1.6;
  col += gl*clear*(1.0 - 0.55*ice);

  // ------------------------------------------------ white water, splashes
  float foam = clamp(S.foam + splash*0.5, 0.0, 1.0)*(1.0 - ice);
  col = mix(col, vec3(0.62, 0.66, 0.67)*E*(0.72 + 0.36*foam - 0.9*dot(sl, normalize(uSunDir.xz + 1e-4))), foam*0.93); a = mix(a, 1.0, foam*0.93);

  if (ice > 0.001) {
    vec3 clearIce = mix(vec3(0.085, 0.125, 0.135), vec3(0.24, 0.31, 0.33), clamp(iceT*0.9 + 0.12, 0.0, 1.0));
    float bub = smoothstep(0.62, 0.95, texture2D(tDetail, p*0.19 + V.xz/max(V.y, 0.2)*0.02).b);
    clearIce = mix(clearIce, vec3(0.50, 0.57, 0.59), bub*0.35);
    vec3 alb = mix(clearIce, vec3(0.62, 0.69, 0.71), crack*0.75);
    alb = mix(alb, vec3(0.80, 0.835, 0.88), dust*(1.0 - 0.5*crack));
    vec3 ic = alb*E*(1.0 - F) + refl*F*(1.0 - dust)*0.75;
    ic += gl*clear*0.25*(1.0 - dust);
    float ia = mix(0.80, 0.98, max(dust, crack*0.6));
    ia = mix(ia, 1.0, smoothstep(0.2, 1.0, depth));
    col = mix(col, ic, ice*ia); a = mix(a, 1.0, ice*ia);
  }

  // soft shoreline, then fog on the premultiplied colour
  float edge = smoothstep(0.0, 0.055, depth); col *= edge; a *= edge;
  float inv = max(a, 1e-3);
  gl_FragColor = vec4(gtApplyFog(col/inv, vW, cameraPosition)*inv, a);
}`;
