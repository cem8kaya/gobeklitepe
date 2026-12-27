// Ground surface shader pieces, injected into MeshStandardMaterial by terrain.js.
import { TILE_M } from './terrain_bake.js';
import * as L from './layout.js';
const f = (v) => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.0'; };
const arr = (a) => `float[${a.length}](${a.map(f).join(',')})`;
const v3 = (p) => `vec3(${f(p.x)},${f(p.z)},${f(p.r)})`;

export const GROUND_PARS_VERTEX = /* glsl */ `
attribute vec2 aAo; varying vec3 vTPos; varying vec3 vTNor; varying vec2 vTAo; // x sky visibility, y submerged
`;
export const GROUND_VERTEX = /* glsl */ `
vTPos = position; vTNor = normal; vTAo = aAo;
`;

/** quality: 2 high, 1 medium, 0 low */
export const groundParsFragment = (quality) => /* glsl */ `
#define GT_Q ${quality}
precision highp sampler2DArray;
uniform sampler2DArray uGDet;  // RG slope, B height, A albedo index
uniform sampler2D uGNoise;
varying vec3 vTPos; varying vec3 vTNor; varying vec2 vTAo;
const int L_SOIL = 0, L_TROD = 1, L_ROCK = 2, L_GRAV = 3, L_MUD = 4, L_MAT = 5;
const float G_TILE[6] = ${arr(TILE_M)};
const float G_HEX[6]  = float[6](1.25, 1.05, 0.62, 1.25, 1.05, 1.35);   // hexagons per texture tile (Mikkelsen uses 2*sqrt(3))
const float G_BUMP[6] = float[6](1.15, 1.50, 1.00, 1.00, 0.95, 0.85);

// ---- Hex tiling -------------------------------------------------------------------------------------------------
// After Morten S. Mikkelsen, "Practical Real-Time Hex-Tiling", JCGT 11(3) 2022, https://github.com/mmikk/hextile-demo (MIT),
// and the skip threshold idea of Casey Primozic's three-hex-tiling, https://github.com/Ameobea/three-hex-tiling (MIT).
// Changes: GLSL, texture array, blend weights driven by the height channel instead of luminance, cheap float hash, early-out per hexagon.
vec4 gUnpack(vec4 t){ t.xy = (t.xy - 0.50196) * 3.0; return t; }
vec4 gTap(vec2 st, vec2 dx, vec2 dy, int layer, vec2 id, vec2 cen, inout float w){
  vec2 r = hash22(id + float(layer) * 37.0); float a = layer == L_ROCK ? step(0.5, r.x) * 3.14159 + (r.y - 0.5) * 0.35 : (r.x + r.y) * 6.2832, c = cos(a), s = sin(a); mat2 R = mat2(c, s, -s, c);
  vec4 t = gUnpack(textureGrad(uGDet, vec3(R * (st - cen) + cen + r, float(layer)), R * dx, R * dy));
  t.xy = t.xy * R;                                  // back to world axes (transpose of a rotation)
  w *= mix(1.0, t.z * 1.9, 0.72); return t; }
vec4 gHex(vec2 st, vec2 dx, vec2 dy, int layer){
#if GT_Q == 0
  return gUnpack(textureGrad(uGDet, vec3(st, float(layer)), dx, dy));
#elif GT_Q == 1
  // two taps, virtual pattern index from low-frequency noise: after Inigo Quilez, https://iquilezles.org/articles/texturerepetition (technique 3)
  float k = vnoise(st * 0.45 + 11.0) * 8.0, i = floor(k), fr = k - i; vec2 oa = hash22(vec2(i, 3.0)), ob = hash22(vec2(i + 1.0, 3.0));
  vec4 a = gUnpack(textureGrad(uGDet, vec3(st + oa, float(layer)), dx, dy)), b = gUnpack(textureGrad(uGDet, vec3(st + ob, float(layer)), dx, dy));
  return mix(a, b, smoothstep(0.2, 0.8, fr - 0.45 * (a.z - b.z)));
#else
  float hs = G_HEX[layer]; vec2 q = st * hs, sk = vec2(q.x - 0.57735027 * q.y, 1.15470054 * q.y), b = floor(sk); vec3 t = vec3(sk - b, 0.0); t.z = 1.0 - t.x - t.y;
  float s = step(0.0, -t.z), s2 = 2.0 * s - 1.0; vec3 w = vec3(-t.z * s2, s - t.y * s2, s - t.x * s2);
  vec2 v1 = b + s, v2 = b + vec2(s, 1.0 - s), v3 = b + vec2(1.0 - s, s);
  w = pow(max(w, 0.0), vec3(6.0)); w /= w.x + w.y + w.z; vec4 A = vec4(0.0), B = vec4(0.0), C = vec4(0.0);
  #define CEN(v) (vec2((v).x + 0.5 * (v).y, (v).y * 0.8660254) / hs)
  if (w.x > 0.015) A = gTap(st, dx, dy, layer, v1, CEN(v1), w.x); else w.x = 0.0;
  if (w.y > 0.015) B = gTap(st, dx, dy, layer, v2, CEN(v2), w.y); else w.y = 0.0;
  if (w.z > 0.015) C = gTap(st, dx, dy, layer, v3, CEN(v3), w.z); else w.z = 0.0;
  return (A * w.x + B * w.y + C * w.z) / max(w.x + w.y + w.z, 1e-4);
#endif
}
struct GSurf { vec3 alb; vec3 n; float rough; float ao; float snow; float film; };

vec3 gLayerColor(int id, float a, float h, vec3 grass, vec4 n0, vec4 n1, float ochre, float basalt, float fresh, float far){
  vec3 c;
  if (id == L_SOIL) {
    c = mix(vec3(0.150,0.102,0.063), vec3(0.345,0.255,0.168), smoothstep(0.08, 0.56, a));
    c = mix(c, vec3(0.500,0.445,0.355), smoothstep(0.56, 0.92, a)); c *= mix(vec3(1.10,0.94,0.82), vec3(0.96,1.02,1.06), n1.g);
  } else if (id == L_TROD) {
    c = mix(vec3(0.225,0.166,0.108), vec3(0.440,0.350,0.242), smoothstep(0.14, 0.72, a)); c = mix(c, vec3(0.570,0.520,0.425), smoothstep(0.68, 0.95, a));
    c = mix(vec3(0.050,0.044,0.040), c, smoothstep(0.02, 0.10, a)); c *= mix(vec3(0.90,0.86,0.80), vec3(1.10,1.09,1.07), n0.g);
  } else if (id == L_ROCK) {
    c = mix(vec3(0.130,0.098,0.066), vec3(0.265,0.246,0.206), smoothstep(0.05, 0.36, a)); c = mix(c, vec3(0.455,0.415,0.338), smoothstep(0.34, 0.74, a)); c = mix(c, vec3(0.590,0.540,0.445), smoothstep(0.74, 1.0, a)); c *= 1.0 + 0.30 * fresh;
    c = mix(c, c * vec3(1.08,0.88,0.68), smoothstep(0.50, 0.80, n0.b) * 0.65);                                              // iron-warm stains
    c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(0.86,0.83,0.77), smoothstep(0.42, 0.75, n1.r) * 0.55);                       // old grey weathering skin
    c = mix(c, vec3(0.130,0.118,0.108) * (0.6 + 0.9 * a), basalt);
  } else if (id == L_GRAV) {
    float k = fract(a * 7.31); c = mix(vec3(0.340,0.310,0.260), vec3(0.560,0.515,0.430), smoothstep(0.35, 0.9, a)); c = mix(c, vec3(0.215,0.200,0.185), step(0.72, k)); c = mix(c, vec3(0.360,0.225,0.140), step(k, 0.13));
    c = mix(vec3(0.185,0.140,0.095), c, smoothstep(0.17, 0.25, a));
  } else if (id == L_MUD) {
    c = mix(vec3(0.075,0.055,0.038), vec3(0.420,0.345,0.250), smoothstep(0.06, 0.62, a)); c *= 0.92 + 0.2 * n0.g;
  } else {
    float s = smoothstep(0.14, 0.95, a); vec3 stem = mix(grass * 0.85, grass * 1.45 + vec3(0.030,0.022,0.006), s); stem = mix(stem, vec3(0.360,0.285,0.165), smoothstep(0.80, 0.92, fract(a * 6.7)) * 0.45 * (1.0 - far));
    c = mix(vec3(0.190,0.137,0.086), stem, smoothstep(0.12, 0.26, a)); c = mix(c, grass * (0.82 + 0.36 * n0.a), far);
  }
  if (id != L_MAT) c = mix(c, mix(vec3(0.260,0.075,0.026), vec3(0.560,0.235,0.085), smoothstep(0.1, 0.8, a)), ochre * (id == L_ROCK ? 0.55 : 0.9));
  return c;
}
// Rain on puddles, own work: shallow water answers a drop with one or two tight rings that die within a hand's breadth.
// Two grids of cells, each with its own drop per turn; returns the surface slope.
vec2 gRings(vec2 p, float t){
  vec2 sum = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    float cells = k == 0 ? 6.5 : 10.5; vec2 q = p * cells + float(k) * 31.3, id = floor(q); vec3 rnd = vec3(hash22(id * 1.7 + 2.9), hash12(id + 8.3));
    float clock = t * (1.1 + 0.5 * rnd.z) + rnd.z * 17.0, turn = floor(clock), age = clock - turn;
    vec2 d = q - id - 0.5 - (hash22(id + turn * vec2(2.3, 7.1)) - 0.5) * 0.36; float r = length(d), x = r - 0.36 * sqrt(age), fade = 1.0 - age;
    sum += d / max(r, 0.01) * sin(40.0 * x) * exp(-x * x * 260.0) * fade * fade * (1.0 - smoothstep(0.24, 0.32, r));
  }
  return sum;
}

GSurf gSurface(vec3 P, vec3 Ng, vec2 vAoSub, vec3 V, float dist){ float vao = vAoSub.x, dryBed = 1.0 - vAoSub.y; // no snow, puddles or sky film under the stream and lake
 
  GSurf S; vec2 xz = P.xz; vec3 pdx = dFdx(P), pdy = dFdy(P); vec2 dx = pdx.xz, dy = pdy.xz; // all derivatives up front: none inside branches
  float beyond = max(max(abs(xz.x), abs(xz.y)) - 318.0, 0.0);
  // ---- macro noise: three taps, four channels each, mutually rotated scales
  vec4 n0 = texture2D(uGNoise, xz / 27.0), n1 = texture2D(uGNoise, mat2(0.8,0.6,-0.6,0.8) * xz / 143.0);
  #if GT_Q > 0
  vec4 n2 = texture2D(uGNoise, mat2(0.6,-0.8,0.8,0.6) * xz / 6.1);
  #else
  vec4 n2 = n0.gbar;
  #endif
  vec4 m = texture2D(uMaskTex, gtUv(xz + (n0.rg - 0.5) * 1.6 + (n2.rg - 0.5) * 0.9));
  m = mix(m, vec4(0.0, smoothstep(0.965, 0.86, Ng.y), 0.0, 0.15), smoothstep(0.0, 45.0, beyond));
  float flatness = Ng.y, steep = smoothstep(0.86, 0.60, Ng.y), farK = smoothstep(6.0, 34.0, dist), rim = smoothstep(228.0, 262.0, length(xz));
  vec3 grass = grassTintM(xz, m);
  // ---- layer weights
  float vill = smoothstep(0.22, 0.84, m.r + (n2.r - 0.5) * 0.45 + (n0.a - 0.5) * 0.25);
  float rk = m.g + (n0.b - 0.5) * 0.62 + (n2.b - 0.5) * 0.42 * (1.0 - 0.7 * farK) - rim * 0.16 * smoothstep(0.80, 0.93, Ng.y); rk = max(smoothstep(mix(0.38, 0.22, farK), mix(0.72, 0.95, farK), rk), steep);
  float sh = smoothstep(0.42, 0.88, m.b + (n0.g - 0.5) * 0.75 * (1.0 - m.b * 0.6) + (n2.g - 0.5) * 0.30);
  float open = (1.0 - vill) * (1.0 - rk) * (1.0 - sh);
  float cover = 0.70 + 0.32 * m.a - 0.24 * uDry + (n0.r - 0.5) * 1.15 + (n2.r - 0.5) * 0.85 - 0.25 * m.r; cover = smoothstep(0.10, 0.88, cover); cover = mix(cover, 1.0, farK * 0.80);
  float bare = uDry * smoothstep(0.55, 0.98, uDry + (n0.g - 0.5) * 0.7) * smoothstep(0.90, 0.985, Ng.y) * smoothstep(0.30, 0.75, m.a + (n0.b - 0.5) * 1.3);
  float mudSh = sh * smoothstep(0.35, 0.80, uDry + (n0.b - 0.5) * 0.5), grav = smoothstep(0.38, 0.62, n0.a * 0.55 + n2.a * 0.45 + 0.05);
  float w[6]; w[L_SOIL] = open * (1.0 - cover) * (1.0 - bare * 0.75) + sh * (1.0 - grav) * (1.0 - mudSh) * 0.9; w[L_MAT] = open * cover + rk * (1.0 - steep) * smoothstep(0.50, 0.72, n2.g * 0.6 + n0.r * 0.4) * (0.55 - 0.25 * uDry) * (1.0 - vill); w[L_MUD] = open * (1.0 - cover) * bare * 0.75 + mudSh * (1.0 - grav * 0.55);
  w[L_TROD] = vill * (1.0 - rk) * (1.0 - sh * 0.8); w[L_ROCK] = rk * (1.0 - sh); w[L_GRAV] = sh * grav * (1.0 - mudSh * 0.45);
  // two strongest layers; subtracting the third keeps the pair switch continuous
  int i1 = 0, i2 = 1; float a1 = -1.0, a2 = -1.0, a3 = 0.0;
  for (int i = 0; i < 6; i++) { float x = w[i]; if (x > a1) { a3 = a2; a2 = a1; i2 = i1; a1 = x; i1 = i; } else if (x > a2) { a3 = a2; a2 = x; i2 = i; } else if (x > a3) a3 = x; }
  a1 = max(a1 - max(a3, 0.0), 1e-3); a2 = max(a2 - max(a3, 0.0), 0.0); float sum = a1 + a2; a1 /= sum; a2 /= sum;
  // ---- detail maps
  float detK = 1.0 - smoothstep(70.0, 135.0, dist); vec4 d1 = vec4(0.0,0.0,0.5,0.5), d2 = d1; float t1 = 1.0 / G_TILE[i1], t2 = 1.0 / G_TILE[i2];
  if (detK > 0.0) { d1 = gHex(xz * t1, dx * t1, dy * t1, i1); if (a2 > 0.004) d2 = gHex(xz * t2, dx * t2, dy * t2, i2); }
  if (detK < 1.0) { vec4 f1 = textureLod(uGDet, vec3(0.5, 0.5, float(i1)), 12.0), f2 = textureLod(uGDet, vec3(0.5, 0.5, float(i2)), 12.0); f1.xy = f2.xy = vec2(0.0); d1 = mix(f1, d1, detK); d2 = mix(f2, d2, detK); }
  vec3 g1 = vec3(d1.x, 0.0, d1.y) * G_BUMP[i1], g2 = vec3(d2.x, 0.0, d2.y) * G_BUMP[i2];
  // steep limestone: project from the side so that ledges stay horizontal

  if (steep > 0.01 && (i1 == L_ROCK || i2 == L_ROCK)) {
    vec2 ww = pow(abs(Ng.xz), vec2(4.0)); ww /= ww.x + ww.y; float t = 1.0 / 4.4; vec2 uA = vec2(P.z, P.y * 1.7) * t, uB = vec2(P.x, P.y * 1.7) * t + 0.37;
    vec4 A = gUnpack(textureGrad(uGDet, vec3(uA, float(L_ROCK)), vec2(pdx.z, pdx.y * 1.7) * t, vec2(pdy.z, pdy.y * 1.7) * t)), B = gUnpack(textureGrad(uGDet, vec3(uB, float(L_ROCK)), vec2(pdx.x, pdx.y * 1.7) * t, vec2(pdy.x, pdy.y * 1.7) * t));
    vec4 sd = A * ww.x + B * ww.y; vec3 sg = vec3(0.0, A.y, A.x) * ww.x + vec3(B.x, B.y, 0.0) * ww.y; if (i1 == L_ROCK) { d1 = mix(d1, sd, steep); g1 = mix(g1, sg, steep); } else { d2 = mix(d2, sd, steep); g2 = mix(g2, sg, steep); } }
  // ---- height blend (after A. Mishkinis, "Advanced Terrain Texture Splatting", gamedeveloper.com, depth 0.2)
  float k1 = a1 + d1.z * 0.55, k2 = a2 + d2.z * 0.55, dep = mix(0.20, 0.95, farK), top = max(k1, k2) - dep; float b1 = max(k1 - top, 0.0) * smoothstep(0.0, 0.06, a1), b2 = max(k2 - top, 0.0) * smoothstep(0.0, 0.10, a2); float bs = b1 + b2; b1 /= bs; b2 /= bs;
  float och = 0.0; { vec3 O = ${v3(L.OCHRE[0])}; och = smoothstep(O.z + 5.0, O.z - 3.0, distance(xz, O.xy) + (n0.r - 0.5) * 9.0 + (n2.r - 0.5) * 4.0); }
  float fresh = smoothstep(14.5, 10.0, distance(xz, vec2(${f(L.QUARRY.x)}, ${f(L.QUARRY.z)})) + (n0.r - 0.5) * 6.0);
  float bas = 0.0; ${L.BASALT.map((b) => `{ vec3 O = ${v3(b)}; bas = max(bas, smoothstep(O.z + 3.0, O.z - 3.0, distance(xz, O.xy) + (n0.g - 0.5) * 8.0)); }`).join(' ')}
  vec3 c1 = gLayerColor(i1, d1.w, d1.z, grass, n0, n1, och, bas, fresh, farK), c2 = b2 > 0.0 ? gLayerColor(i2, d2.w, d2.z, grass, n0, n1, och, bas, fresh, farK) : c1;
  vec3 alb = c1 * b1 + c2 * b2; float h = d1.z * b1 + d2.z * b2; vec3 grad = g1 * b1 + g2 * b2;
  float wRock = (i1 == L_ROCK ? b1 : 0.0) + (i2 == L_ROCK ? b2 : 0.0), wMat = (i1 == L_MAT ? b1 : 0.0) + (i2 == L_MAT ? b2 : 0.0), wTrod = (i1 == L_TROD ? b1 : 0.0) + (i2 == L_TROD ? b2 : 0.0), wGrav = (i1 == L_GRAV ? b1 : 0.0) + (i2 == L_GRAV ? b2 : 0.0);
  // ---- limestone extras: large fractures (same map, 5x scale), bedding bands on slopes, lichen
  if (wRock > 0.02) {
    #if GT_Q == 2
    float big = smoothstep(5.0, 26.0, dist); vec4 R = gUnpack(textureGrad(uGDet, vec3(xz / 23.0, 2.0), dx / 23.0, dy / 23.0)); alb *= mix(1.0, 0.62 + 0.70 * R.w, wRock * 0.8 * big); grad += vec3(R.x, 0.0, R.y) * wRock * 0.6 * (1.0 - steep) * big;
    #endif
    float yb = P.y + (n0.r - 0.5) * 2.2 + (n1.g - 0.5) * 5.0, sl = smoothstep(0.93, 0.78, Ng.y) * wRock * smoothstep(0.30, 0.62, n0.a * 0.5 + n1.b * 0.5) * (1.0 - 0.6 * farK), fw = (abs(pdx.y) + abs(pdy.y)) * 1.3;
    float s1 = fract(yb / 1.35), s2 = fract(yb / 0.47 + n0.b); float band = smoothstep(0.0, 0.10, s1) * smoothstep(1.0, 0.72, s1), b3 = smoothstep(0.0, 0.16, s2) * smoothstep(1.0, 0.6, s2);
    float aa1 = 1.0 - smoothstep(0.35, 1.1, fw / 1.35), aa2 = 1.0 - smoothstep(0.35, 1.1, fw / 0.47); alb *= 1.0 - sl * (0.42 * (1.0 - band) * aa1 + 0.22 * (1.0 - b3) * aa2);
    float li = smoothstep(0.60, 0.74, n2.a * 0.6 + n0.b * 0.5) * smoothstep(0.35, 0.6, d1.z * b1 + d2.z * b2), li2 = smoothstep(0.70, 0.78, n2.b * 0.65 + n1.b * 0.45);
    alb = mix(alb, vec3(0.175,0.172,0.158), li * wRock * 0.62 * (1.0 - fresh)); alb = mix(alb, vec3(0.430,0.275,0.085), li2 * wRock * 0.38 * (1.0 - fresh));
  }
  float cav = mix(smoothstep(0.05, 0.62, h), 1.0, 0.55 * wMat); S.ao = vao * mix(mix(0.50, 1.0, cav), 1.0, farK * 0.8); alb *= mix(0.80, 1.0, cav);
  alb *= 0.86 + 0.28 * n1.a; alb *= 0.90 + 0.20 * n0.a;                                                                   // slow brightness drift
  alb = mix(alb, vec3(dot(alb, vec3(0.33,0.4,0.27))) * vec3(1.10,1.0,0.86), sh * 0.65 * (1.0 - wGrav) * (1.0 - wRock));
  S.rough = mix(0.95, 0.80, wRock * 0.7 + wGrav * 0.5); S.film = 0.0;
  // ---- drought: bleaching
  alb = mix(alb, mix(vec3(dot(alb, vec3(0.3,0.5,0.2))), vec3(1.0), 0.05) * vec3(1.16,1.05,0.86), smoothstep(0.4, 1.0, uDry) * 0.22 * (1.0 - sh));
  // ---- water: darkening + smoother surface after S. Lagarde, "Water drop 3" (as condensed in github gist eviltak/e04b83ff...), puddles own work
  float bank = sh * smoothstep(0.45, 1.0, m.b) * (1.0 - 0.75 * uDry) * 0.75, wet = clamp(max(uWet * (0.65 + 0.35 * m.r + 0.3 * (1.0 - h)), bank), 0.0, 1.0);
  float poro = mix(1.0, 0.55, wRock); alb *= mix(vec3(1.0), mix(vec3(1.0), vec3(0.42,0.40,0.37), poro), wet); S.rough = mix(S.rough, mix(0.62, 0.45, wRock + wGrav * 0.5), wet);
  float pool = max(smoothstep(0.35, 0.8, uWet), bank * 0.55) * smoothstep(0.978, 0.997, Ng.y) * max(vill, max(sh, 0.45 * open * (1.0 - cover))) * (1.0 - uSnow * 0.8);
  float lvl = n0.b * 0.62 + n2.g * 0.38; float pud = pool > 0.01 ? smoothstep(0.0, 0.075, pool * (0.31 + 0.20 * n1.r) - lvl - (h - 0.5) * 0.20) * dryBed : 0.0;
  if (pud > 0.0) { alb = mix(alb, alb * 0.55, pud); S.rough = mix(S.rough, 0.06, pud); vec2 rp = vec2(0.0); if (uRain > 0.02 && dist < 22.0) rp = gRings(xz, uTime) * uRain * 0.16 * (1.0 - smoothstep(8.0, 22.0, dist)); vec2 wv = vec2(sin(dot(xz, vec2(5.1, 3.3)) + uTime * 1.7), sin(dot(xz, vec2(-3.7, 6.1)) + uTime * 2.1)) * 0.0018 * length(uWind); grad = mix(grad, vec3(rp.x + wv.x, 0.0, rp.y + wv.y), pud); }
  wet = max(wet, pud); S.film = max(pud, wet * 0.30 * (1.0 - 0.6 * wMat) * dryBed);
  // ---- snow: flat ground and hollows first, drifts, thin on trodden earth, paths and stream banks
  float sn = 0.0; if (uSnow > 0.005) { float fl = smoothstep(0.76, 0.965, normalize(Ng - 0.30 * (grad - Ng * dot(grad, Ng))).y); float amt = uSnow * 1.42 - 0.42 + (n0.r - 0.5) * 1.05 + (n2.r - 0.5) * 0.55 - (h - 0.45 + 0.35 * wMat * (d1.w - 0.35)) * 0.85 * (1.0 - 0.5 * uSnow) - m.r * 0.62 - sh * 0.35 - (1.0 - fl) * 1.15 - smoothstep(0.55, 0.8, n1.b) * 0.35 - uWet * 0.25; amt = mix(amt, amt + 0.25, farK * (1.0 - m.r));
    sn = smoothstep(0.02, 0.30, amt) * dryBed; vec3 sc = mix(vec3(0.70,0.72,0.75), vec3(0.86,0.885,0.92), smoothstep(0.1, 0.8, amt)); sc *= 0.94 + 0.10 * n2.a; alb = mix(alb, sc, sn); vec2 dr = (n2.ba - 0.5) * 0.13 + (textureGrad(uGNoise, xz * 1.7, dx * 1.7, dy * 1.7).ra - 0.5) * 0.09; grad = mix(grad, grad * 0.18 + vec3(dr.x, 0.0, dr.y), sn); S.rough = mix(S.rough, 0.72, sn); S.film *= 1.0 - sn; S.ao = mix(S.ao, vao, sn * 0.8); }
  S.snow = sn;
  // ---- normal: surface gradient form (idea of Mikkelsen's surface gradient bump mapping; written from general knowledge)
  grad *= mix(1.0, 0.55, farK); S.n = normalize(Ng - (grad - Ng * dot(grad, Ng))); S.alb = alb; return S;
}
`;

export const GROUND_MAP_FRAGMENT = /* glsl */ `
float gPx = max(min(length(dFdx(vTPos.xz)), length(dFdy(vTPos.xz))), 1e-4); vec3 gVraw = cameraPosition - vTPos; float gDist = length(gVraw); vec3 gV = gVraw / gDist, gNg = normalize(vTNor);
GSurf gS = gSurface(vTPos, gNg, vTAo, gV, gDist); diffuseColor.rgb = gS.alb;
`;
export const GROUND_ROUGH_FRAGMENT = /* glsl */ `float roughnessFactor = gS.rough;`;
export const GROUND_NORMAL_FRAGMENT = /* glsl */ `normal = normalize((viewMatrix * vec4(gS.n, 0.0)).xyz);`;
export const GROUND_LIGHT_FRAGMENT = /* glsl */ `
reflectedLight.indirectDiffuse *= gS.ao * mix(vec3(1.0), vec3(0.97, 1.0, 1.05), gS.snow);
reflectedLight.directDiffuse *= mix(1.0, gS.ao, 0.35);
if (gS.film > 0.01) { vec3 rN = normalize(mix(gNg, gS.n, 0.75)), rD = reflect(-gV, rN); rD.y = abs(rD.y); float fr = 0.02 + 0.98 * pow(1.0 - clamp(dot(rN, gV), 0.0, 1.0), 5.0); vec3 rC = mix(uSkyGround * 0.35 + uAmbient * 0.12, skyColor(rD), smoothstep(0.015, 0.15, rD.y)); reflectedLight.indirectSpecular += rC * fr * gS.film * mix(gS.ao, 1.0, 0.5) * mix(0.35, 1.0, smoothstep(0.5, 0.1, gS.rough)); }
#if GT_Q > 0
if (gS.snow > 0.2 && gDist < 45.0) { // ice crystal glints: one random facet per cell, cell size follows the pixel footprint
  float e = max(floor(log2(gPx * 1.6 * 180.0)), 0.0), cs = 180.0 * exp2(-e); vec2 c = floor(vTPos.xz * cs); vec3 r = vec3(hash22(c), hash12(c + 9.1)) * 2.0 - 1.0;
  float g = smoothstep(0.995, 0.9998, dot(normalize(gNg + r * 0.9), normalize(uSunDir + gV))); reflectedLight.directDiffuse *= 1.0 + g * 3.0 * gS.snow * (1.0 - smoothstep(12.0, 45.0, gDist)); }
#endif
`;
