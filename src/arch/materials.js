// The two materials of the settlement: `stone` (limestone, bedrock, mud mortar, basalt) and `organic` (wood, reed, hide, mats, mud plaster).
// Vertex data drives everything, so whole buildings are single draw calls. See Batch.v() for the packing.
// - Projection: biplanar mapping after Inigo Quilez, https://iquilezles.org/articles/biplanar/ (two fetches on the two most aligned axes,
//   derivatives taken before the axis choice, weights remapped so the third axis can be dropped). Re-implemented to blend slopes instead of colours.
// - Normals: slopes are summed as a surface gradient and subtracted from the normal: Morten Mikkelsen, "Bump Mapping Unparametrized Surfaces on the GPU"
//   (https://mmikk.github.io/papers3d/mm_sfgrad_bump.pdf), the method behind three.js' bumpmap_pars_fragment (MIT).
// - Relief: height field ray march in tangent space (steep parallax: https://rabbid76.github.io/graphics-snippets/documentation/normal_parallax_relief.html),
//   marched a second time towards the light so that a low sun throws real shadows from the carvings.
import * as THREE from 'three';
import { attachShared } from '../core/shared.js';
import { mulberry32, clamp, smoothstep, lerp } from '../core/rng.js';
import { SLOPE } from './relief.js';

// ---------- tileable detail textures ----------
function pnoise(size, freq, seed) { const r = mulberry32(seed), g = new Float32Array(freq * freq).map(() => r()); return (x, y) => { const u = x / size * freq, v = y / size * freq, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const I = i % freq, J = j % freq, I1 = (I + 1) % freq, J1 = (J + 1) % freq; return lerp(lerp(g[J * freq + I], g[J * freq + I1], a), lerp(g[J1 * freq + I], g[J1 * freq + I1], a), b); }; }
function pack(H, A, n, gain) { const d = new Uint8Array(n * n * 4); let lo = 1e9, hi = -1e9; for (const h of H) { lo = Math.min(lo, h); hi = Math.max(hi, h); } const W = (x) => (x + n) % n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; d[i * 4] = clamp(0.5 + (H[y * n + W(x + 1)] - H[y * n + W(x - 1)]) * gain) * 255; d[i * 4 + 1] = clamp(0.5 + (H[W(y + 1) * n + x] - H[W(y - 1) * n + x]) * gain) * 255; d[i * 4 + 2] = (H[i] - lo) / (hi - lo) * 255; d[i * 4 + 3] = clamp(A[i]) * 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
function stoneTile(n) {
  const N = [6, 13, 29, 61, 127].map((f, i) => pnoise(n, f, 11 + i)), M = [4, 9, 21, 47].map((f, i) => pnoise(n, f, 71 + i)), H = new Float32Array(n * n), A = new Float32Array(n * n), r = mulberry32(5), s = n / 512;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; H[i] = 0.34 * N[0](x, y) + 0.24 * N[1](x, y) + 0.17 * N[2](x, y) + 0.12 * N[3](x, y) + 0.09 * N[4](x, y); A[i] = 0.4 * M[0](x, y) + 0.27 * M[1](x, y) + 0.2 * M[2](x, y) + 0.13 * M[3](x, y); }
  const dent = (cx, cy, R, d) => { const q = Math.ceil(R); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const l = Math.hypot(i, j) / R; if (l < 1) H[((cy + j + n) % n) * n + ((cx + i + n) % n)] -= d * (1 - l * l); } };
  for (let k = 0; k < 900; k++) dent(Math.floor(r() * n), Math.floor(r() * n), (1.3 + 3.4 * r() ** 3) * s, 0.05 + 0.13 * r()); // solution pits
  for (let k = 0; k < 46; k++) dent(Math.floor(r() * n), Math.floor(r() * n), (7 + 16 * r()) * s, 0.05 + 0.05 * r());
  for (let k = 0; k < 7; k++) { let x = r() * n, y = r() * n, a = r() * 6.3; for (let q = 0; q < 170; q++) { a += (r() - 0.5) * 0.55; x += Math.cos(a) * s; y += Math.sin(a) * s; dent(Math.floor((x + n * 4) % n), Math.floor((y + n * 4) % n), 1.7 * s, 0.10); } } // hairline cracks
  return pack(H, A, n, 2.6 / s ** 0 * 1);
}
function fibreTile(n) {
  const r = mulberry32(21), H = new Float32Array(n * n), A = new Float32Array(n * n), a = pnoise(n, 8, 31), b = pnoise(n, 5, 33), c = pnoise(n, 24, 34);
  for (let k = 0; k < n * 5; k++) { const x0 = r() * n, y0 = r() * n, L = n * (0.12 + 0.35 * r()), h = r(), dr = (r() - 0.5) * 0.10, w = r() < 0.3 ? 2 : 1; for (let q = 0; q < L; q++) { const x = Math.floor(x0 + dr * q + n) % n, y = Math.floor(y0 + q) % n; for (let e = 0; e < w; e++) { const i = y * n + (x + e) % n; H[i] = lerp(H[i], h, 0.62); } } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; H[i] += 0.25 * a(x, y); A[i] = 0.55 * b(x, y) + 0.45 * c(x, y); }
  return pack(H, A, n, 0.75);
}

const VERT_DECL = /* glsl */`
attribute vec4 aCol; attribute vec4 aS; varying vec3 vSP; varying vec3 vSN; varying vec4 vGC; varying vec4 vGS;
#ifdef GT_ORGANIC
varying vec2 vGUv;
#endif
#ifdef GT_RELIEF
attribute vec3 aR; attribute vec3 aT; varying vec3 vRel; varying vec3 vRT;
#endif
`;
const VERT_MAIN = /* glsl */`
vSP = position; vSN = normal; vGC = vec4( aCol.rgb * aCol.rgb, aCol.a ); vGS = aS;
#ifdef GT_ORGANIC
vGUv = uv;
#endif
#ifdef GT_RELIEF
vRel = aR; vRT = aT;
#endif
`;
const STONE_FRAG = /* glsl */`
uniform mat4 modelMatrix; uniform sampler2D uTile; varying vec3 vSP; varying vec3 vSN; varying vec4 vGC; varying vec4 vGS;
float gtCrev = 1.0, gtAO = 1.0, gtRough = 0.95, gtSnowK = 0.0; vec3 gtGrad = vec3( 0.0 );
// slope (xyz, object space) + height + blotch from the two best aligned projections
void gtBiplanar( vec3 p, vec3 n, vec3 dx, vec3 dy, out vec3 g, out vec2 ha ) {
  n = abs( n );
  ivec3 a = ( n.x > n.y && n.x > n.z ) ? ivec3( 0, 1, 2 ) : ( n.y > n.z ) ? ivec3( 1, 2, 0 ) : ivec3( 2, 0, 1 );
  ivec3 c = ( n.x < n.y && n.x < n.z ) ? ivec3( 0, 1, 2 ) : ( n.y < n.z ) ? ivec3( 1, 2, 0 ) : ivec3( 2, 0, 1 );
  ivec3 b = ivec3( 3 ) - c - a;
  vec4 s = textureGrad( uTile, vec2( p[ a.y ], p[ a.z ] ), vec2( dx[ a.y ], dx[ a.z ] ), vec2( dy[ a.y ], dy[ a.z ] ) );
  vec4 t = textureGrad( uTile, vec2( p[ b.y ], p[ b.z ] ), vec2( dx[ b.y ], dx[ b.z ] ), vec2( dy[ b.y ], dy[ b.z ] ) );
  vec2 w = clamp( ( vec2( n[ a.x ], n[ b.x ] ) - 0.5773 ) / 0.4227, 0.0, 1.0 ); w /= max( w.x + w.y, 1e-4 ); if ( w.x + w.y < 0.5 ) w = vec2( 1.0, 0.0 );
  g = vec3( 0.0 ); g[ a.y ] += ( s.x - 0.5 ) * w.x; g[ a.z ] += ( s.y - 0.5 ) * w.x; g[ b.y ] += ( t.x - 0.5 ) * w.y; g[ b.z ] += ( t.y - 0.5 ) * w.y;
  ha = s.zw * w.x + t.zw * w.y;
}
#ifdef GT_RELIEF
uniform highp sampler2DArray uRel; uniform vec2 uRelMeta[ GT_LAYERS ]; uniform float uGlow[ GT_LAYERS ]; uniform float uRelK[ GT_LAYERS ];
varying vec3 vRel; varying vec3 vRT; vec2 gtRUv; float gtRLayer = -1.0, gtRH = 0.0, gtRScale = 0.0; vec3 gtTv, gtBv, gtNv;
// x depth (m), y uv per metre (v); u is scaled by the layer aspect
float gtReliefSun( vec3 Lv ) {
  if ( gtRLayer < 0.0 ) return 1.0;
  vec3 L = vec3( dot( Lv, gtTv ), dot( Lv, gtBv ), dot( Lv, gtNv ) ); if ( L.z < 0.015 ) return 1.0;
  float room = ( 1.0 - gtRH ) * gtRScale; vec2 st = L.xy / max( L.z, 0.07 ) * room; float len = min( length( st ), 0.20 ); st = normalize( st + 1e-6 ) * len; float dh = len * L.z / max( length( L.xy ), 1e-4 ) / gtRScale;
  vec2 m = vec2( uRelMeta[ int( gtRLayer ) ].y * GT_ASPECT, uRelMeta[ int( gtRLayer ) ].y ), d = st * m; float s = 0.0, j = hash12( gl_FragCoord.xy );
  for ( int i = 0; i < GT_STEPS; i ++ ) { float t = ( float( i ) + 0.35 + 0.65 * j ) / float( GT_STEPS ); s = max( s, ( textureLod( uRel, vec3( gtRUv + d * t, gtRLayer ), 0.0 ).r - gtRH - dh * t - 0.03 ) / ( 0.12 + 0.5 * t ) ); }
  return 1.0 - 0.88 * clamp( s * 2.2, 0.0, 1.0 );
}
#endif
`;
const STONE_ALBEDO = /* glsl */`
{
  float seed = vGS.x, earth = vGC.a, dressK = vGS.z * ( 1.0 - earth ), open = step( 0.5, vGS.w ), foot = min( 1.0, ( vGS.w - 0.50196 * open ) * 2.125 );
  mat3 M3 = mat3( modelMatrix ); vec3 No = normalize( vSN ), Nw = normalize( M3 * No ); if ( ! gl_FrontFacing ) { No = -No; Nw = -Nw; }
  vec3 P = vSP + seed * vec3( 17.3, 31.7, 23.1 ), dx = dFdx( vSP ), dy = dFdy( vSP ), g1, g2; vec2 a1, a2;
  gtBiplanar( P * 0.83, No, dx * 0.83, dy * 0.83, g1, a1 ); gtBiplanar( P * 3.1 + 0.37, No, dx * 3.1, dy * 3.1, g2, a2 );
  float far = clamp( length( vViewPosition ) / 26.0, 0.0, 1.0 );
  float macro = texture2D( uTile, ( abs( No.y ) > 0.6 ? vSP.xz : vec2( vSP.x + vSP.z * 0.93, vSP.y ) ) * 0.11 + seed ).a;
  vec3 col = vGC.rgb; float h = mix( a1.x, a2.x, 0.45 );
  // bedding: faint horizontal lamination, wandering
  float by = vSP.y * ( 1.0 + 0.0 * seed ) + macro * 0.32 + a1.y * 0.05, bed = texture2D( uTile, vec2( by * 1.7 + seed * 3.0, 0.13 + seed ) ).b; float vert = 1.0 - No.y * No.y;
  col *= mix( 1.0, 0.74 + 0.52 * bed, 0.45 * vert * ( 1.0 - earth ) );
  col *= 0.62 + 0.76 * h; col *= mix( 1.0, 0.72 + 0.56 * macro, 0.75 );
  // iron staining and grey weathering skin
  col = mix( col, col * vec3( 1.14, 0.93, 0.70 ), smoothstep( 0.46, 0.80, a1.y ) * 0.55 * ( 1.0 - earth ) * ( 1.0 - 0.45 * dressK ) );
  float up = Nw.y, wx = smoothstep( 0.35, 0.95, up ) * open * ( 1.0 - earth ) * ( 1.0 - 0.45 * dressK );
  col = mix( col, vec3( dot( col, vec3( 0.36, 0.40, 0.24 ) ) ) * vec3( 0.93, 0.92, 0.88 ), 0.45 * wx );
  // lichen crusts: grey-black and pale, a few ochre rosettes, on exposed and north faces
  float le = open * ( 1.0 - earth ) * ( 1.0 - 0.72 * dressK ) * clamp( 0.35 + 0.65 * up - 0.35 * Nw.z + 0.5 * seed - 0.25, 0.0, 1.0 );
  float l1 = smoothstep( 0.60, 0.66, a1.y + 0.10 * a2.y - 0.05 + 0.10 * le ) * le, l2 = smoothstep( 0.63, 0.67, a2.y * 0.55 + macro * 0.5 + 0.07 * le ) * le;
  col = mix( col, vec3( 0.105, 0.105, 0.095 ) * ( 0.7 + 0.7 * a2.x ), l1 * 0.62 ); col = mix( col, seed > 0.72 ? vec3( 0.50, 0.29, 0.07 ) : vec3( 0.46, 0.47, 0.37 ), l2 * 0.55 );
  // tool marks on dressed faces: short pecked strokes running down the stone
  vec3 gT = vec3( 0.0 );
  if ( dressK > 0.02 ) { vec2 tp = abs( No.y ) > 0.7 ? vSP.xz : vec2( abs( No.x ) > abs( No.z ) ? vSP.z : vSP.x, vSP.y ); vec2 q = vec2( tp.x * 3.6 + tp.y * 0.7, tp.y * 0.95 - tp.x * 0.2 ); vec4 tm = texture2D( uTile, q + seed ); float k = dressK * ( 1.0 - 0.7 * far ); vec3 ax = abs( No.y ) > 0.7 ? vec3( 1, 0, 0 ) : abs( No.x ) > abs( No.z ) ? vec3( 0, 0, 1 ) : vec3( 1, 0, 0 ); gT = ax * ( tm.x - 0.5 ) * 0.55 * k; col *= 1.0 + ( tm.z - 0.5 ) * 0.26 * k; }
  // soil splash and ash at the foot
  float st = foot * ( 0.55 + 0.9 * a1.y ); col = mix( col, vec3( 0.21, 0.145, 0.085 ) * ( 0.6 + 0.7 * h ), clamp( st, 0.0, 0.82 ) );
  if ( earth > 0.01 ) { float straw = smoothstep( 0.74, 0.80, a2.x ) ; col = mix( col, col * 1.5 + 0.03, straw * earth * 0.5 ); }
  gtGrad = ( g1 * 1.15 + g2 * 1.35 * ( 1.0 - 0.6 * far ) ) * mix( 1.0, 0.42, dressK ) * mix( 1.0, 0.75, earth ) + gT;
  gtCrev = mix( 0.35, 1.0, smoothstep( 0.25, 0.85, vGS.y ) ); gtAO = vGS.y * mix( 0.72, 1.0, smoothstep( 0.05, 0.5, h ) ); gtRough = mix( 0.94, 0.80, dressK * ( 1.0 - foot ) );
#ifdef GT_RELIEF
  gtNv = normalize( vNormal ); mat3 V3 = mat3( viewMatrix );
  if ( vRel.z > -0.5 ) {
    int ly = int( vRel.z + 0.5 ); gtRLayer = float( ly ); vec2 me = uRelMeta[ ly ]; float rk = uRelK[ ly ]; gtRScale = max( me.x * rk, 1e-4 ); vec2 m = vec2( me.y * GT_ASPECT, me.y );
    vec3 tw = M3 * vRT; gtTv = normalize( V3 * tw ); gtTv = normalize( gtTv - gtNv * dot( gtTv, gtNv ) ); gtBv = cross( gtTv, gtNv ) * ( dot( tw, tw ) > 2.5 ? -1.0 : 1.0 ); // |aT| = 2 marks a mirrored face
    vec3 Ve = normalize( vViewPosition ), Vt = vec3( dot( Ve, gtTv ), dot( Ve, gtBv ), dot( Ve, gtNv ) ); vec2 uv0 = vRel.xy, sl = clamp( Vt.xy / max( Vt.z, 0.22 ), -2.5, 2.5 ) * gtRScale * m;
    float layer = gtRLayer, H = 1.0, hh; vec2 u = uv0 + sl * 0.0; // figures stand proud of the face: march from the relief top down to the face
    const float N = 7.0; float ph = 1.0, pt = 0.0; bool hit = false; for ( float i = 0.0; i <= N; i ++ ) { H = 1.0 - i / N; vec2 q = uv0 + sl * H; hh = textureLod( uRel, vec3( q, layer ), 0.0 ).r; if ( hh >= H ) { float a = hh - H, b = ph - pt; H += ( ph - H ) * clamp( a / max( a + b, 1e-4 ), 0.0, 1.0 ); break; } ph = H; pt = hh; }
    gtRUv = uv0 + sl * max( H, 0.0 ); vec4 r = texture( uRel, vec3( gtRUv, layer ) ); gtRH = r.r;
    vec2 s2 = ( r.gb * 255.0 - 128.0 ) / 127.0 * ${SLOPE.toFixed(1)} * rk; float cav = r.a * rk;
    // figure surface keeps its own pecked texture; the sunk ground is a little rougher and darker
    col *= mix( 0.90, 1.07, r.r * rk + ( 1.0 - rk ) * 0.6 ); col = mix( col, col * vec3( 0.56, 0.48, 0.40 ), cav * 0.8 ); gtAO *= 1.0 - 0.5 * cav; gtCrev *= 1.0 - 0.25 * cav;
    gtGrad *= 0.8; gtRGrad = s2;
    float gl = uGlow[ ly ]; if ( gl > 0.001 ) { float fl = 0.82 + 0.18 * vnoise( vec2( uTime * 5.0, layer * 7.0 ) ) + 0.12 * sin( uTime * 2.1 + vSP.y * 3.0 ); float em = 0.55 + 0.75 * vnoise( vRel.xy * vec2( 9.0, 18.0 ) + vec2( 0.0, uTime * 0.35 ) ); gtEmit = ( vec3( 1.15, 0.40, 0.085 ) * pow( cav, 1.5 ) * 0.62 + vec3( 0.95, 0.30, 0.06 ) * r.r * 0.085 + vec3( 0.55, 0.14, 0.025 ) * cav * 0.22 ) * gl * fl * em; } // embers in the carved lines, not neon
  }
#endif
  // rain: darkens and smooths; snow: settles on what looks up
  float wt = uWet * open; col *= 1.0 - wt * ( 0.36 + 0.14 * ( 1.0 - h ) ); gtRough = mix( gtRough, 0.42 + 0.3 * h, wt * 0.85 );
  gtSnowK = open * smoothstep( 0.62 - 0.42 * uSnow, 0.80 - 0.20 * uSnow, up + ( h - 0.5 ) * 0.5 + ( macro - 0.5 ) * 0.3 ) * smoothstep( 0.02, 0.35, uSnow ) * smoothstep( 0.30, 0.75, vGS.y );
  col = mix( col, vec3( 0.80, 0.85, 0.93 ), gtSnowK * 0.96 ); gtRough = mix( gtRough, 0.85, gtSnowK ); gtGrad *= 1.0 - 0.75 * gtSnowK;
  diffuseColor.rgb *= max( col, 0.0 );
}
`;
const STONE_NORMAL = /* glsl */`
{ vec3 gv = mat3( viewMatrix ) * ( mat3( modelMatrix ) * gtGrad ); 
#ifdef GT_RELIEF
  if ( gtRLayer >= 0.0 ) gv += gtTv * gtRGrad.x + gtBv * gtRGrad.y;
#endif
  normal = normalize( normal - ( gv - normal * dot( gv, normal ) ) ); }
`;
const FIBRE_FRAG = /* glsl */`
uniform sampler2D uTile, uFibre; uniform float uFade[ 12 ]; varying vec3 vSP; varying vec3 vSN; varying vec4 vGC; varying vec4 vGS; varying vec2 vGUv;
float gtCrev = 1.0, gtAO = 1.0, gtRough = 0.95; vec2 gtSl = vec2( 0.0 );
`;
const FIBRE_ALBEDO = /* glsl */`
{
  int fi = int( vGC.a * 255.0 / 20.0 + 0.5 ); if ( fi > 0 ) { float f = uFade[ fi - 1 ]; if ( f > 0.004 && f * 1.02 > fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard; }
  float seed = vGS.x, kind = vGS.z * 4.0, open = step( 0.5, vGS.w ), foot = min( 1.0, ( vGS.w - 0.50196 * open ) * 2.125 ); vec2 q = vGUv + seed * vec2( 7.3, 3.9 ); vec3 col = vGC.rgb; vec4 t, b = texture2D( uTile, q * 0.6 + seed );
  if ( kind < 0.5 ) { t = texture2D( uFibre, q * vec2( 1.9, 0.42 ) ); gtSl = ( t.xy - 0.5 ) * vec2( 1.7, 0.3 ); col *= 0.45 + 0.95 * t.z; col = mix( col, col * vec3( 0.75, 0.78, 0.82 ) + 0.02, smoothstep( 0.45, 0.65, b.a ) * 0.5 * open ); gtRough = 0.9; }            // wood
  else if ( kind < 1.5 ) { t = texture2D( uFibre, q * vec2( 1.25, 0.30 ) ); vec4 t2 = texture2D( uFibre, q * vec2( 0.5, 0.16 ) + 0.4 ); gtSl = ( t.xy - 0.5 ) * vec2( 2.3, 0.4 ) + ( t2.xy - 0.5 ) * vec2( 1.1, 0.2 ); col *= 0.32 + 1.05 * t.z * ( 0.6 + 0.6 * t2.z ); col = mix( col, col * vec3( 0.68, 0.70, 0.74 ), smoothstep( 0.4, 0.62, b.a ) * 0.65 ); }   // reed
  else if ( kind < 2.5 ) { t = texture2D( uFibre, q * vec2( 3.4, 1.7 ) ); gtSl = ( t.xy - 0.5 ) * vec2( 0.9, 0.35 ); col *= 0.66 + 0.55 * t.z; col = mix( col, col * vec3( 0.42, 0.38, 0.34 ), smoothstep( 0.50, 0.62, b.a ) * 0.6 ); }          // hide
  else if ( kind < 3.5 ) { vec2 w = q * 26.0; float ck = step( 0.5, fract( ( floor( w.x ) + floor( w.y ) ) * 0.5 ) ); vec2 f = fract( w ) - 0.5; float r = ck > 0.5 ? f.x : f.y; gtSl = ck > 0.5 ? vec2( f.x * 1.3, 0.0 ) : vec2( 0.0, f.y * 1.3 ); t = texture2D( uFibre, ck > 0.5 ? q * vec2( 2.0, 0.6 ) : q.yx * vec2( 2.0, 0.6 ) ); col *= ( 0.62 + 0.6 * t.z ) * ( 1.0 - 1.5 * r * r ) * ( ck > 0.5 ? 1.0 : 0.88 ); }   // woven mat
  else { vec4 m = texture2D( uTile, q * 0.9 ); t = texture2D( uTile, q * 3.2 + 0.3 ); gtSl = ( m.xy - 0.5 ) * 0.9 + ( t.xy - 0.5 ) * 0.7; col *= 0.68 + 0.34 * m.z + 0.22 * t.z; col = mix( col, col * 1.45, smoothstep( 0.72, 0.80, t.z ) * 0.5 ); col *= 0.8 + 0.4 * b.a; }   // mud plaster
  col = mix( col, vec3( 0.19, 0.135, 0.08 ), foot * 0.6 * ( 0.5 + b.a ) );
  gtCrev = mix( 0.4, 1.0, smoothstep( 0.2, 0.8, vGS.y ) ); gtAO = vGS.y * ( 0.7 + 0.3 * t.z );
  float wt = uWet * open; col *= 1.0 - 0.42 * wt; gtRough = mix( gtRough, 0.6, wt * 0.7 );
  float up = normalize( vSN ).y * ( gl_FrontFacing ? 1.0 : -1.0 ), sn = open * smoothstep( 0.55 - 0.45 * uSnow, 0.85 - 0.45 * uSnow, up + ( b.a - 0.5 ) * 0.6 ) * smoothstep( 0.02, 0.35, uSnow ) * smoothstep( 0.3, 0.7, vGS.y );
  col = mix( col, vec3( 0.80, 0.85, 0.93 ), sn * 0.94 ); gtSl *= 1.0 - 0.75 * sn; diffuseColor.rgb *= max( col, 0.0 );
}
`;
const FIBRE_NORMAL = /* glsl */`
{ vec3 qa = dFdx( - vViewPosition ), qb = dFdy( - vViewPosition ); vec2 sa = dFdx( vGUv ), sb = dFdy( vGUv ); vec3 T = cross( qb, normal ) * sa.x + cross( normal, qa ) * sb.x, Bt = cross( qb, normal ) * sa.y + cross( normal, qa ) * sb.y; float dt = max( dot( T, T ), dot( Bt, Bt ) ); if ( dt > 1e-12 ) { float k = inversesqrt( dt ) * faceDirection; normal = normalize( normal - ( T * gtSl.x + Bt * gtSl.y ) * k ); } }
`;
let LIGHTS = null;
function patchLights(relief) { LIGHTS ??= THREE.ShaderChunk.lights_fragment_begin; return LIGHTS.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= gtCrev${relief ? ' * gtReliefSun( directLight.direction )' : ''};`); }
function patch(shader, { organic, relief, layers, steps, aspect }) {
  const def = `${organic ? '#define GT_ORGANIC\n' : ''}${relief ? `#define GT_RELIEF\n#define GT_LAYERS ${layers}\n#define GT_STEPS ${steps}\n#define GT_ASPECT ${aspect.toFixed(4)}\n` : ''}`;
  shader.vertexShader = def + shader.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_DECL).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_MAIN);
  let f = shader.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + (organic ? FIBRE_FRAG : (relief ? 'vec2 gtRGrad = vec2( 0.0 ); vec3 gtEmit = vec3( 0.0 );\n' : '') + STONE_FRAG));
  f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + (organic ? FIBRE_ALBEDO : STONE_ALBEDO)).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = gtRough;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (organic ? FIBRE_NORMAL : STONE_NORMAL)).replace('#include <lights_fragment_begin>', patchLights(relief)).replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= gtAO; reflectedLight.directDiffuse *= mix( 1.0, gtAO, 0.35 ); reflectedLight.directSpecular *= gtCrev * 0.6; reflectedLight.indirectSpecular *= gtAO;');
  if (relief) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gtEmit;');
  shader.fragmentShader = def + f;
}
export function createMaterials(quality, baker) {
  const n = quality === 'low' ? 256 : 512, uTile = { value: stoneTile(n) }, uFibre = { value: fibreTile(n) }, uFade = { value: new Float32Array(12) };
  const L = baker.n, uGlow = { value: new Float32Array(L) }, uRelK = { value: new Float32Array(L).fill(1) }, uRelMeta = { value: Array.from({ length: L }, () => new THREE.Vector2(0.024, 0.3)) }, uRel = { value: baker.texture() };
  const mk = (key, opt, un, par) => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, ...par }); m.onBeforeCompile = (s) => { attachShared(s); Object.assign(s.uniforms, un); patch(s, opt); }; m.customProgramCacheKey = () => 'gt-arch-' + key; m.name = 'arch-' + key; return m; };
  const steps = quality === 'low' ? 5 : quality === 'medium' ? 8 : 12;
  return { uGlow, uRelK, uRelMeta, uRel, uFade,
    stone: mk('stone', {}, { uTile }), relief: mk('relief' + steps, { relief: true, layers: L, steps, aspect: baker.h / baker.w }, { uTile, uRel, uRelMeta, uGlow, uRelK }),
    organic: mk('organic', { organic: true }, { uTile, uFibre, uFade }, { side: THREE.DoubleSide }) };
}
