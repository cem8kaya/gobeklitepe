// Post-processing: HDR scene target -> dual-filter blur chain (bloom + soft focus) -> screen-space sun shafts -> one composite
// (body effects, AgX, seasonal grade, vignette, grain, sRGB). Sources are named above each block and in docs/credits/atmosphere.json.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { NOISE_GLSL } from '../shaders/common.glsl.js';
import { clamp, lerp, smoothstep } from '../core/rng.js';

const QUALITY = { high: { samples: 4, levels: 5, shafts: true, scale: 1 }, medium: { samples: 2, levels: 4, shafts: true, scale: 1 }, low: { samples: 0, levels: 0, shafts: false, scale: 0.85 } };
const VERT = 'varying vec2 vUv; void main(){ vUv = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// Dual filter blur (Marius Bjorge, ARM, SIGGRAPH 2015). Kernels as in ycw/three-dual-bloom, https://github.com/ycw/three-dual-bloom (MIT).
// Changed: highlight weighting on the first step instead of a luminance threshold, and the way up blends into the way down.
const DOWN = /* glsl */ `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uHalf; uniform float uFirst;
vec3 S(vec2 u){ vec3 c = min(texture2D(tMap, u).rgb, vec3(40.0)); return uFirst > 0.5 ? c/(1.0 + 0.06*max(c.r, max(c.g, c.b))) : c; }
void main(){ vec3 c = S(vUv)*4.0 + S(vUv - uHalf) + S(vUv + uHalf) + S(vUv + vec2(uHalf.x, -uHalf.y)) + S(vUv + vec2(-uHalf.x, uHalf.y)); gl_FragColor = vec4(max(c*0.125, 0.0), 1.0); }`;
const UP = /* glsl */ `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uHalf; uniform float uMix;
void main(){ vec3 c = (texture2D(tMap, vUv + uHalf).rgb + texture2D(tMap, vUv - uHalf).rgb + texture2D(tMap, vUv + vec2(uHalf.x, -uHalf.y)).rgb + texture2D(tMap, vUv + vec2(-uHalf.x, uHalf.y)).rgb)*2.0
  + texture2D(tMap, vUv + vec2(uHalf.x*2.0, 0.0)).rgb + texture2D(tMap, vUv - vec2(uHalf.x*2.0, 0.0)).rgb + texture2D(tMap, vUv + vec2(0.0, uHalf.y*2.0)).rgb + texture2D(tMap, vUv - vec2(0.0, uHalf.y*2.0)).rgb;
  gl_FragColor = vec4(c/12.0, uMix); }`;

// Sun shafts: sky mask, then repeated radial blurs of shrinking reach. Method from three.js' GodRaysShader (r160, MIT), itself after
// Sousa, "Crysis Next Gen Effects", GDC 2008. Changed: quarter resolution, two 8-tap passes, HDR sky colour instead of a depth mask.
const MASK = /* glsl */ `varying vec2 vUv; uniform sampler2D tMap, tDepth; uniform vec2 uSun; uniform float uAspect;
void main(){ vec2 d = vUv - uSun; d.x *= uAspect; float r = length(d);
  vec2 e = vec2(dFdx(vUv.x), dFdy(vUv.y))*0.25;
  float sky = (step(0.99999, texture2D(tDepth, vUv + e).r) + step(0.99999, texture2D(tDepth, vUv - e).r) + step(0.99999, texture2D(tDepth, vUv + vec2(e.x, -e.y)).r) + step(0.99999, texture2D(tDepth, vUv + vec2(-e.x, e.y)).r))*0.25;
  vec3 c = min(texture2D(tMap, vUv).rgb, vec3(6.0)); gl_FragColor = vec4(c*sky*(exp(-r*r*34.0) + 0.12*exp(-r*r*4.0)), 1.0); }`;
const RADIAL = /* glsl */ `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uSun; uniform float uReach;
void main(){ vec2 st = (uSun - vUv)*uReach/8.0, u = vUv; vec3 c = vec3(0.0); float w = 0.0, k = 1.0;
  for (int i = 0; i < 8; i++) { vec2 in01 = step(vec2(0.0), u)*step(u, vec2(1.0)); c += texture2D(tMap, u).rgb*k*in01.x*in01.y; w += k; u += st; k *= 0.93; }
  gl_FragColor = vec4(c/w, 1.0); }`;

const COMPOSITE = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tScene, tBlur, tShaft, tDepth;
uniform vec4 uFxA, uFxB;            // hurt cold heat sleep | vision aim - -
uniform vec3 uShaft, uSlope, uOffset;
uniform vec2 uClip, uPx, uSun;            // near, far | 1/size
uniform float uTime, uAspect, uExposure, uPower, uSat, uNight, uBloom, uVignette, uGrain;
${NOISE_GLSL}
float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

// AgX: matrices and the 6th order sigmoid fit are the ones in three.js' tonemapping chunk (MIT), which follows Google Filament and
// Benjamin Wrensch's "Minimal AgX Implementation" (iolite-engine.com). The slope/power/saturation "look" is driven by season and hour.
vec3 agx(vec3 c){
  const mat3 TO2020 = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956);
  const mat3 FROM2020 = mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187);
  const mat3 INSET = mat3(0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859);
  const mat3 OUTSET = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  c = INSET*(TO2020*c);
  c = clamp((log2(max(c, 1e-10)) + 12.47393)/16.500009, 0.0, 1.0);
  vec3 x2 = c*c, x4 = x2*x2;
  c = 15.5*x4*x2 - 40.14*x4*c + 31.96*x4 - 6.868*x2*c + 0.4298*x2 + 0.1191*c - 0.00232;
  vec3 sl = mix(uSlope, vec3(1.0), smoothstep(0.55, 0.95, luma(c))); // the tint leaves the highlights alone
  c = pow(max(c*sl + uOffset, 0.0), vec3(uPower)); float l = luma(c); c = l + uSat*(c - l);
  c = OUTSET*c; c = FROM2020*pow(max(c, 0.0), vec3(2.2)); return clamp(c, 0.0, 1.0);
}
vec3 toSRGB(vec3 c){ return mix(1.055*pow(max(c, 1e-6), vec3(0.41666)) - 0.055, c*12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }

// Distance to the Voronoi borders, two passes: "Voronoi - distances" by Inigo Quilez, https://www.shadertoy.com/view/ldl3W8, MIT, Copyright (c) 2013 Inigo Quilez.
// Changed: static points, hash22, 3x3 second pass, returns (border distance, cell random).
vec2 voro(vec2 x){
  vec2 n = floor(x), f = fract(x), mg = vec2(0.0), mr = vec2(0.0); float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + hash22(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  float b = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + hash22(n + g) - f; vec2 e = r - mr; if (dot(e, e) > 1e-4) b = min(b, dot(0.5*(mr + r), normalize(e))); }
  return vec2(b, hash12(n + mg + 7.7));
}
/* frost thickness: long needles in facets that grow from the frame inward */
float frost(vec2 uv, float k){
  vec2 p = (uv - 0.5)*vec2(uAspect, 1.0), q = abs(uv - 0.5)*2.0;
  float e = max(pow(q.x, 3.0), pow(q.y, 2.4)); e = max(e, dot(q*q, vec2(0.52)));             // 1 at the frame, more in the corners
  vec2 w = p + 0.05*vec2(vnoise(p*7.0), vnoise(p*7.0 + 19.0));
  vec2 v = voro(w*4.2); float a = v.y*6.283; vec2 dir = vec2(cos(a), sin(a)), l = vec2(dot(w, dir), dot(w, vec2(-dir.y, dir.x)));
  float needles = 1.0 - abs(2.0*vnoise(vec2(l.x*7.0, l.y*95.0)) - 1.0), barbs = 1.0 - abs(2.0*vnoise(vec2(l.x*70.0 + abs(l.y)*60.0, l.y*22.0)) - 1.0);
  float veins = smoothstep(0.07, 0.0, v.x), tex = 0.42*needles*needles + 0.28*barbs*barbs + 0.30*veins + 0.22*v.y;
  float front = e*1.25 + 0.34*(tex - 0.5) + 0.28*(vnoise(p*3.1 + 4.0) - 0.5) - mix(1.45, 0.42, k);
  return clamp(front*1.7, 0.0, 1.0)*(0.35 + 0.65*tex + 0.35*smoothstep(0.35, 0.9, front));
}

void main(){
  vec2 uv = vUv, c0 = (vUv - 0.5)*vec2(uAspect, 1.0); float r0 = length(c0)/length(vec2(uAspect, 1.0)*0.5);   // 0 centre .. 1 corner
  float hurt = uFxA.x, cold = uFxA.y, heat = uFxA.z, sleep = uFxA.w, vision = uFxB.x, aim = uFxB.y;

  // ritual trance: the frame turns slowly around a still centre
  float vis = vision*smoothstep(0.18, 0.95, r0);
  if (vision > 0.001) { float a = vis*(0.10*sin(uTime*0.45) + 0.09*sin(uTime*0.8 + r0*7.0)); float cs = cos(a), sn = sin(a); vec2 q = mat2(cs, sn, -sn, cs)*c0*(1.0 - 0.05*vis*(1.0 + 0.5*sin(uTime*1.1))); uv = q/vec2(uAspect, 1.0) + 0.5; }

  // Heat haze: two layers of rising value noise displace the lookup in the lower half. Technique: "Heat Haze Distortion", GameDev.net ShaderLab 38 (MIT).
  // Changed: masked by scene depth, so only air that is far enough away shimmers.
  if (heat > 0.001) {
    float z = texture2D(tDepth, vUv).r; z = uClip.x*uClip.y/(uClip.y - z*(uClip.y - uClip.x)); float far = smoothstep(7.0, 70.0, z);
    vec2 q = vUv*vec2(uAspect, 1.0); float m = heat*far*smoothstep(0.80, 0.42, vUv.y);
    float n1 = vnoise(q*vec2(22.0, 46.0) - vec2(0.0, uTime*2.6)) - 0.5, n2 = vnoise(q*vec2(48.0, 100.0) - vec2(uTime*0.6, uTime*5.2)) - 0.5;
    uv += vec2(n1 + 0.5*n2, 0.7*n1 - 0.4*n2)*m*vec2(0.0085, 0.0080);
  }
  float ice = 0.0; vec2 iceN = vec2(0.0);
  if (cold > 0.001) { ice = frost(vUv, cold); iceN = vec2(0.7, 1.0)*clamp((frost(vUv + vec2(0.0011, 0.0019), cold) - ice)*1.6, -0.45, 0.45); uv += iceN*0.022; }

  vec3 col = texture2D(tScene, uv).rgb;
  if (vision > 0.001) { vec3 s = col; vec2 st = (0.5 - uv)*0.040*vis; float j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5; for (int i = 1; i < 6; i++) s += texture2D(tScene, uv + st*(float(i) + j)).rgb; col = mix(col, s/6.0, 0.9*smoothstep(0.0, 0.35, vis)); }
  #ifdef HAS_BLUR
    vec3 bl = texture2D(tBlur, uv).rgb;
    float soft = clamp(aim*smoothstep(0.38, 0.95, r0)*0.85 + sleep*0.95 + vis*0.55 + ice*0.75, 0.0, 1.0);
    col = mix(col, bl, soft);
    col = mix(col, bl, uBloom) + max(bl - 1.1/uExposure, 0.0)*uBloom*(2.2 + 3.0*uNight);
    vec2 sd = (vUv - uSun)*vec2(uAspect, 1.0); float sz = texture2D(tDepth, uv).r; sz = uClip.x*uClip.y/(uClip.y - sz*(uClip.y - uClip.x));
    col += texture2D(tShaft, uv).rgb*uShaft*exp(-dot(sd, sd)*1.3)*(0.34 + 0.66*smoothstep(3.0, 90.0, sz));   // light gathers with the depth of air
  #endif

  // Moonlight: rods see no colour and lean to blue-green. A one-line stand-in for Kirk & O'Brien, "Perceptually Based Tone Mapping for
  // Low-Light Conditions" (UCB/EECS-2011-91): rod signal replaces cone colour where the scene is dark. Weights are my own.
  float lum0 = luma(col)*uExposure, meso = uNight*0.62*(1.0 - smoothstep(0.03, 0.55, lum0));
  col = mix(col, dot(col, vec3(0.06, 0.60, 0.34))*vec3(0.70, 0.95, 1.38), meso);

  col *= uExposure;
  if (heat > 0.001) { float l = luma(col); col = mix(col, vec3(l)*vec3(1.10, 1.0, 0.86), heat*0.30)*(1.0 + heat*0.42) + heat*vec3(0.030, 0.024, 0.014); }
  if (vision > 0.001) {
    float an = atan(c0.y, c0.x), sw = vnoise(vec2(an*1.6 + r0*4.0 - uTime*0.35, r0*5.0 - uTime*0.30))*0.6 + vnoise(vec2(-an*2.5 + r0*7.0 + uTime*0.25, r0*9.0 - uTime*0.45))*0.4;
    sw = mix(sw, 0.5, smoothstep(2.7, 3.14159, abs(an)));                                     // hide the seam of atan
    col = mix(col, luma(col)*vec3(1.42, 0.98, 0.58), vision*0.36);
    col = col*(1.0 + vision*0.35*(1.0 - r0)) + vision*vec3(0.42, 0.18, 0.045)*(0.10*(1.0 - r0) + 1.1*vis*sw*sw); col *= 1.0 - vision*0.60*smoothstep(0.60, 1.15, r0 + (sw - 0.5)*0.55);
  }
  { float pk = max(col.r, max(col.g, col.b)); col = mix(col, vec3(1.30, 0.95, 0.52)*luma(col), 0.80*smoothstep(3.0, 14.0, pk)); }   // the sun and flames burn out to warm white, not to green
  col = agx(max(col, 0.0));

  // ---- display-referred from here (still linear light)
  float vg = 1.0/(1.0 + r0*r0*(uVignette + aim*0.75)); vg *= vg; col *= vg;
  if (aim > 0.001) col = mix(col, vec3(luma(col)), aim*0.25*smoothstep(0.3, 1.0, r0));
  if (cold > 0.001) {
    float li = 0.80 + 0.55*(iceN.x*0.6 + iceN.y); vec3 fr = mix(vec3(0.60, 0.74, 0.90), vec3(0.075, 0.135, 0.235), uNight)*li;
    col = mix(col, vec3(luma(col))*vec3(0.90, 1.0, 1.14), cold*0.35); col = mix(col, fr, clamp(ice, 0.0, 1.0)*0.82);
  }
  if (hurt > 0.001) {
    float t = fract(uTime*1.25), beat = exp(-t*7.0) + 0.6*exp(-max(t - 0.24, 0.0)*9.0)*step(0.24, t);
    float n = vnoise(c0*5.0 + 3.0)*0.6 + vnoise(c0*13.0)*0.4, m = smoothstep(0.38 - 0.10*beat, 0.98, r0 + (n - 0.5)*0.22)*hurt;
    col = mix(col, vec3(luma(col))*vec3(1.15, 0.82, 0.78), hurt*0.35);
    col = mix(col, vec3(0.17, 0.006, 0.003)*(0.25 + 0.55*luma(col) + 0.25*beat), clamp(m*1.05, 0.0, 0.94));
  }
  if (sleep > 0.001) { // two lids, the upper one does most of the way
    float x = c0.x/uAspect*2.0, s = sleep*sleep*(3.0 - 2.0*sleep), arc = 0.16*(1.0 - s)*x*x*1.4, top = 1.10 - s*0.72 - arc, bot = -0.10 + s*0.50 + arc*0.6, sf = 0.10 + 0.05*(1.0 - s);
    float open = smoothstep(top, top - sf, vUv.y)*smoothstep(bot, bot + sf, vUv.y);
    col *= open*(1.0 - 0.35*sleep); col += vec3(0.010, 0.0035, 0.002)*(1.0 - open)*(1.0 - s);
  }
  col = toSRGB(col);
  float g = hash12(gl_FragCoord.xy + fract(uTime)*vec2(613.0, 271.0)) + hash12(gl_FragCoord.yx + fract(uTime*1.7)*vec2(97.0, 431.0)) - 1.0;   // triangular, also dithers the 8-bit output
  col += g*(uGrain*(1.0 - 0.65*luma(col)) + 1.0/255.0);
  gl_FragColor = vec4(col, 1.0);
}`;

const G = new Float32Array(5); // grade being mixed: slope r g b, power, saturation
function mix(r, g, b, p, s, k) { G[0] = lerp(G[0], r, k); G[1] = lerp(G[1], g, k); G[2] = lerp(G[2], b, k); G[3] = lerp(G[3], p, k); G[4] = lerp(G[4], s, k); }

export function createPost(ctx) {
  const R = ctx.renderer; R.toneMapping = THREE.NoToneMapping;
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(tri), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad); qs.matrixWorldAutoUpdate = false;
  const mk = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null }), F = (v = 0) => ({ value: v });
  const sun = V2(), mDown = mk(DOWN, { tMap: T(), uHalf: V2(), uFirst: F() }), mUp = mk(UP, { tMap: T(), uHalf: V2(), uMix: F(0.6) }, { transparent: true });
  const mMask = mk(MASK, { tMap: T(), tDepth: T(), uSun: sun, uAspect: F(1) }), mRad = mk(RADIAL, { tMap: T(), uSun: sun, uReach: F(1) });
  const cu = { tScene: T(), tBlur: T(), tShaft: T(), tDepth: T(), uFxA: { value: new THREE.Vector4() }, uFxB: { value: new THREE.Vector4() }, uShaft: { value: new THREE.Vector3() }, uSlope: { value: new THREE.Vector3(1, 1, 1) }, uOffset: { value: new THREE.Vector3() }, uClip: V2(), uPx: V2(), uSun: sun,
    uTime: U.uTime, uNight: U.uNight, uAspect: F(1), uExposure: F(1), uPower: F(1), uSat: F(1), uBloom: F(0.06), uVignette: F(0.2), uGrain: F(0.012) };
  const mComp = mk(COMPOSITE, cu, { defines: {} });
  const fx = { hurt: 0, cold: 0, heat: 0, sleep: 0, vision: 0, aim: 0 };
  let q = null, qName = '', W = 1, H = 1, rt = null; const chain = [], shaft = [], p = new THREE.Vector3(), buf = new THREE.Vector2();
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;

  function free() { rt?.depthTexture?.dispose(); rt?.dispose(); rt = null; for (const t of chain) t.dispose(); for (const t of shaft) t.dispose(); chain.length = shaft.length = 0; }
  function build() {
    free(); qName = ctx.quality; q = QUALITY[qName] || QUALITY.high; const w = Math.max(8, Math.round(W * q.scale)), h = Math.max(8, Math.round(H * q.scale)), o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, stencilBuffer: false, depthBuffer: false };
    rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: q.samples });
    { const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; rt.depthTexture = d; }
    for (let i = 0, a = w, b = h; i < q.levels; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(new THREE.WebGLRenderTarget(a, b, o)); }
    if (q.shafts) for (let i = 0; i < 2; i++) shaft.push(new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), o));
    mComp.defines = q.levels ? { HAS_BLUR: 1 } : {}; mComp.needsUpdate = true;
    cu.tScene.value = rt.texture; cu.tBlur.value = chain[0]?.texture || black; cu.tDepth.value = rt.depthTexture; cu.uPx.value.set(1 / w, 1 / h); cu.uAspect.value = mMask.uniforms.uAspect.value = w / h;
  }
  function fit() { R.getDrawingBufferSize(buf); if (rt && buf.x === W && buf.y === H && qName === ctx.quality) return; W = Math.max(1, buf.x); H = Math.max(1, buf.y); build(); }
  function pass(material, target) { quad.material = material; R.setRenderTarget(target); R.render(qs, qc); }

  function blur() {
    for (let i = 0; i < chain.length; i++) { const s = i ? chain[i - 1] : rt; mDown.uniforms.tMap.value = s.texture; mDown.uniforms.uHalf.value.set(1 / s.width, 1 / s.height); mDown.uniforms.uFirst.value = i ? 0 : 1; pass(mDown, chain[i]); }
    for (let i = chain.length - 2; i >= 0; i--) { const s = chain[i + 1]; mUp.uniforms.tMap.value = s.texture; mUp.uniforms.uHalf.value.set(0.5 / s.width, 0.5 / s.height); mUp.uniforms.uMix.value = 0.62; pass(mUp, chain[i]); }
  }
  /** returns the strength 0..1; sets the sun position in uv space */
  function sunOnScreen() {
    const e = ctx.env, cam = ctx.camera; p.copy(cam.position).setFromMatrixPosition(cam.matrixWorld).addScaledVector(e.sunDir, 500).applyMatrix4(cam.matrixWorldInverse); if (p.z > -1) return 0;
    p.applyMatrix4(cam.projectionMatrix); sun.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    const off = Math.max(Math.abs(p.x), Math.abs(p.y)), low = smoothstep(0.55, 0.12, e.sunDir.y) * smoothstep(-0.06, 0.01, e.sunDir.y);
    return smoothstep(1.7, 1.0, off) * clamp(low * 0.75 + e.mist * 0.7 * smoothstep(-0.06, 0.05, e.sunDir.y) + 0.10) * (1 - clamp(e.cloud * 0.55 + e.rain * 0.6 + e.snowfall * 0.6 + e.storm * 0.5)) * smoothstep(-0.07, 0, e.sunDir.y);
  }
  /** season and hour -> exposure and grade. Everything is derived from env and the sky's own light levels. */
  function grade() {
    const e = ctx.env, S = U.uSunColor.value, A = U.uAmbient.value, day = smoothstep(-0.10, 0.18, e.sunDir.y), gold = e.golden * smoothstep(-0.12, 0.0, e.sunDir.y), n = e.night;
    const key = (S.r * 0.2126 + S.g * 0.7152 + S.b * 0.0722) * 0.35 * (0.35 + 0.65 * clamp(Math.abs(e.sunDir.y) * 3)) + A.r * 0.2126 + A.g * 0.7152 + A.b * 0.0722;
    cu.uExposure.value = clamp(Math.pow(1.45 / Math.max(key, 1e-3), 0.33) * 1.5, 0.9, 4.6) * lerp(1, 0.56, n) * (1 - 0.16 * gold * (1 - e.mist)) * (1 + day * (0.10 * e.mist + e.snowfall * (0.06 + 0.5 * e.storm)));
    // slope r,g,b | power | saturation
    G[0] = G[1] = G[2] = 1; G[3] = 1.28; G[4] = 1.3;
    if (e.season === 'spring') mix(1.01, 1.0, 0.985, 1.38, 1.36, 1); else if (e.season === 'summer') mix(1.03, 1.005, 0.95, 1.28, 1.20, 1); else if (e.season === 'autumn') mix(1.035, 0.995, 0.945, 1.32, 1.30, 1); else mix(0.975, 0.995, 1.03, 1.28, 1.10, 1);
    mix(1.03, 0.985, 0.965, 1.40, 1.20, gold * 0.8 * (1 - e.cloud * 0.6)); mix(0.99, 1.0, 1.01, 1.24, 0.92, clamp(e.rain * 0.7 + e.snowfall * 0.6 + e.mist * 0.35 + e.cloud * 0.25) * day); mix(1, 1, 1, 1.22, 0.74, e.snowfall * 0.8 * day); mix(0.95, 0.99, 1.05, 1.18, 1.10, n);
    cu.uSlope.value.set(G[0], G[1], G[2]); cu.uPower.value = G[3]; cu.uSat.value = G[4]; cu.uOffset.value.set(0, 0.0006, 0.0025).multiplyScalar(n);
    cu.uBloom.value = 0.055 + 0.05 * e.mist + 0.03 * gold + 0.03 * n + 0.10 * fx.vision; cu.uVignette.value = 0.17 + 0.07 * n; cu.uGrain.value = 0.008 + 0.008 * n;
  }
  const api = {
    fx, get target() { return rt; },
    /** 0-1 values, applied as given (the caller animates them) */
    set(o) { for (const k in o) if (k in fx) fx[k] = clamp(+o[k] || 0); },
    /** The targets always follow the renderer's drawing buffer, so the arguments (CSS or device pixels) are not needed. */
    setSize() { fit(); },
    render() {
      fit();
      const auto = R.autoClear, tm = R.toneMapping, cam = ctx.camera; R.toneMapping = THREE.NoToneMapping;
      R.autoClear = true; R.setRenderTarget(rt); R.render(ctx.scene, cam); R.autoClear = false;
      grade(); let k = 0;
      if (chain.length) blur();
      if (shaft.length && (k = sunOnScreen()) > 0.01) {
        const m = mMask.uniforms; m.tMap.value = rt.texture; m.tDepth.value = rt.depthTexture; pass(mMask, shaft[0]);
        mRad.uniforms.tMap.value = shaft[0].texture; mRad.uniforms.uReach.value = 0.92; pass(mRad, shaft[1]);
        mRad.uniforms.tMap.value = shaft[1].texture; mRad.uniforms.uReach.value = 0.92 / 8; pass(mRad, shaft[0]);
        cu.tShaft.value = shaft[0].texture;
      } else { k = 0; cu.tShaft.value = black; }
      { const w = ctx.env.golden; cu.uShaft.value.set(1.0, lerp(0.95, 0.80, w), lerp(0.86, 0.52, w)).multiplyScalar(k * 1.25); } cu.uClip.value.set(cam.near, cam.far);
      cu.uFxA.value.set(fx.hurt, fx.cold, fx.heat, fx.sleep); cu.uFxB.value.set(fx.vision, fx.aim, 0, 0);
      pass(mComp, null); R.autoClear = auto; R.toneMapping = tm;
    },
    /** frees every render target, material and texture of the pass */
    dispose() { R.setRenderTarget(null); free(); tri.dispose(); black.dispose(); for (const m of [mDown, mUp, mMask, mRad, mComp]) m.dispose(); if (ctx.post === api) ctx.post = null; },
  };
  ctx.post = api; return api;
}
