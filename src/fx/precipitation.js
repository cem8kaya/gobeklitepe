// Rain, splashes, snow, wind-blown straw, pollen, mist cards and dust gusts. Every system is one instanced draw call that is
// animated in its vertex shader and switched off when its amount is 0.
//
// The endless volume around the camera (wrap the particle cell to the camera, fade at the volume edge, stretch the sprite for
// rain) follows the idea in PlayCanvas' gsplat-weather.mjs, https://github.com/playcanvas/engine (MIT). Code written for this game.
import * as THREE from 'three';
import { U, shaderMaterial } from '../core/shared.js';
import { clamp, lerp, smoothstep, mulberry32 } from '../core/rng.js';
import { STREAM } from '../world/height.js';
import { LAKE } from '../world/layout.js';
import { ensureFogUniforms } from './atmosphere.js';

const COUNTS = { high: { rain: 13000, splash: 2400, snow: 15000, straw: 420, pollen: 420, dust: 34 }, medium: { rain: 7500, splash: 900, snow: 8500, straw: 260, pollen: 260, dust: 22 }, low: { rain: 3200, splash: 0, snow: 4000, straw: 120, pollen: 0, dust: 10 } };

// helpers shared by the vertex shaders
const COMMON = /* glsl */ `
attribute vec4 aSeed; attribute vec4 aSeed2;
uniform vec3 uTravel;   // accumulated way of the air (x, fall, z), wrapped by the CPU
uniform float uAmount, uPix; // uPix = world size of one pixel at 1 m
varying vec2 vUv; varying vec4 vCol;
vec3 camFwd(){ return -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); }
vec3 camRight(){ return vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); }
vec3 camUp(){ return vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); }
/* world position of a particle that belongs to an endless lattice of boxes B, nearest to centre c */
vec3 wrapBox(vec3 p, vec3 c, vec3 B){ return c + mod(p - c + 0.5*B, B) - 0.5*B; }
float boxFade(vec3 p, vec3 c, vec3 B){ vec3 a = abs(p - c)/(0.5*B); return 1.0 - smoothstep(0.72, 1.0, max(a.x, max(a.y, a.z))); }
void cull(){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
`;
const SHELTER = /* glsl */ `uniform float uShelter; bool sheltered(vec3 p){ return uShelter > 0.5 && distance(p.xz, uPlayerPos.xz) < 4.6 && p.y > uPlayerPos.y - 1.0; }`;

export function createPrecipitation(ctx) {
  ensureFogUniforms();
  const N = COUNTS[ctx.quality] || COUNTS.high, rng = mulberry32(ctx.seed + 401), group = new THREE.Group(); group.name = 'precipitation'; ctx.scene.add(group);
  const shared = { uTravel: { value: new THREE.Vector3() }, uPix: { value: 0.001 }, uShelter: { value: 0 } };

  function system(name, count, material, { quads = 1, order = 20 } = {}) {
    if (!count) return null;
    const g = new THREE.InstancedBufferGeometry(), P = [], T = [], I = [];
    for (let q = 0; q < quads; q++) { P.push(-1, -1, q, 1, -1, q, 1, 1, q, -1, 1, q); T.push(0, 0, 1, 0, 1, 1, 0, 1); const o = q * 4; I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
    const a = new Float32Array(count * 4), b = new Float32Array(count * 4); for (let i = 0; i < count * 4; i++) { a[i] = rng(); b[i] = rng(); }
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aSeed2', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = count;
    const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.visible = false; m.renderOrder = order; m.name = name; group.add(m); return { m, count, g };
  }
  const mat = (uniforms, vertexShader, fragmentShader, extra = {}) => shaderMaterial({ fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...shared, uAmount: { value: 0 }, ...uniforms }, vertexShader: COMMON + SHELTER + vertexShader, fragmentShader: 'varying vec2 vUv; varying vec4 vCol;\n' + fragmentShader, ...extra });

  // ---------------------------------------------------------------- rain
  const rain = system('rain', N.rain, mat({}, /* glsl */ `
    uniform vec3 uMistColor, uFogLight, uFogLightDir;
    void main(){
      vUv = uv; vCol = vec4(0.0);
      float w = aSeed.w, B = w < 0.42 ? 12.0 : (w < 0.76 ? 24.0 : 48.0);
      float sp = 1.0 + 0.25*floor(aSeed2.x*3.0);                         // quantised so the CPU can wrap uTravel
      vec3 c = cameraPosition + camFwd()*B*0.34;
      vec3 p = wrapBox(aSeed.xyz*B + vec3(uTravel.x, -uTravel.y*sp, uTravel.z), c, vec3(B));
      vec3 vel = vec3(uWind.x, -8.5*sp, uWind.y), ax = normalize(vel);
      vec3 toCam = cameraPosition - p; float dist = length(toCam); toCam /= dist;
      if (p.y < gtHeight(p.xz) - 0.05 || dist < 0.7 || sheltered(p)) { cull(); return; }
      float len = (B < 13.0 ? 0.20 : (B < 25.0 ? 0.42 : 0.9))*(0.7 + 0.6*aSeed2.y);
      float wid = 0.0022*(0.7 + 0.6*aSeed2.z), px = dist*uPix*0.75, ww = max(wid, px);
      p += ax*position.y*len*0.5 + normalize(cross(ax, toCam))*position.x*ww;
      float back = pow(max(dot(-toCam, uFogLightDir), 0.0), 6.0);
      float a = boxFade(p, c, vec3(B))*smoothstep(0.7, 2.2, dist)*clamp(wid/px*1.6, 0.42, 1.0);
      vCol = vec4(uFogColor*1.5 + uAmbient*0.35 + uFogLight*back*2.0, a*(0.30 + 0.25*aSeed2.w));
      gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0);
    }`, /* glsl */ `void main(){ float x = min(abs(vUv.x*2.0 - 1.0), 1.0), a = (1.0 - x*x)*smoothstep(1.0, 0.45, vUv.y)*smoothstep(0.0, 0.12, vUv.y); gl_FragColor = vec4(vCol.rgb, vCol.a*a); }`), { order: 24 });

  // ---------------------------------------------------------------- splashes: a flat ring + a small upright crown per hit
  const splash = system('splashes', N.splash, mat({}, /* glsl */ `
    varying float vKind, vAge;
    void main(){
      vUv = uv*2.0 - 1.0; vCol = vec4(0.0);
      float rate = 2.6 + aSeed.w*1.6, t = uTime*rate + aSeed.z*17.0, cell = floor(t), age = fract(t); vAge = age; vKind = position.z;
      float B = aSeed2.w < 0.55 ? 9.0 : 24.0;
      vec2 h = hash22(vec2(cell*1.37 + aSeed.x*91.0, aSeed.y*173.0 + cell*0.71))*B;
      vec2 c = cameraPosition.xz + normalize(camFwd().xz + 1e-4)*B*0.36, xz = c + mod(h - c + 0.5*B, B) - 0.5*B;
      float gy = max(gtHeight(xz), 0.0); vec3 p = vec3(xz.x, gy + 0.02, xz.y);
      float dist = distance(p, cameraPosition); if (dist < 0.8 || sheltered(p)) { cull(); return; }
      float s = 0.014 + 0.016*aSeed2.x;
      if (vKind < 0.5) { s *= 0.35 + 1.25*sqrt(age); p += vec3(position.x, 0.0, position.y)*s; }
      else { s *= 1.35; p += camRight()*position.x*s*(0.7 + 0.5*age) + vec3(0.0, (position.y + 0.9)*s, 0.0); }
      float px = dist*uPix; vCol = vec4(uFogColor*1.4 + uAmbient*0.35, 0.62*clamp(s/px*0.40, 0.0, 1.0)*(1.0 - smoothstep(0.36*B, 0.5*B, distance(xz, c))));
      gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0);
    }`, /* glsl */ `varying float vKind, vAge;
    void main(){ float r = length(vUv), a;
      if (vKind < 0.5) { float br = sin(atan(vUv.y, vUv.x)*3.0 + vCol.a*40.0)*0.5 + 0.5; a = smoothstep(0.45, 0.80, r)*smoothstep(1.0, 0.82, r)*(1.0 - vAge)*(1.0 - vAge)*(0.15 + 0.45*br); }
      else { // a fan of water thrown up and outward
        vec2 d = vUv - vec2(0.0, -0.9); float an = atan(d.x, d.y), rad = length(d)/1.8, f = 0.95*sqrt(vAge);
        a = (0.25 + 0.75*pow(0.5 + 0.5*cos(an*6.0 + vCol.a*90.0), 3.0))*smoothstep(f - 0.45, f, rad)*smoothstep(f + 0.10, f, rad)*smoothstep(1.35, 0.8, abs(an))*(1.0 - vAge)*(1.0 - vAge)*0.75; }
      gl_FragColor = vec4(vCol.rgb, vCol.a*a); }`), { quads: 2, order: 23 });

  // ---------------------------------------------------------------- snow
  const snow = system('snow', N.snow, mat({}, /* glsl */ `
    uniform vec3 uMistColor, uFogLight, uFogLightDir; varying float vSoft;
    void main(){
      vUv = uv*2.0 - 1.0; vCol = vec4(0.0);
      float w = aSeed.w, B = w < 0.30 ? 8.0 : (w < 0.66 ? 24.0 : 48.0);
      float sp = 1.0 + 0.25*floor(aSeed2.x*4.0);
      vec3 c = cameraPosition + camFwd()*B*0.36;
      vec3 q = aSeed.xyz*B + vec3(uTravel.x, -uTravel.y*sp, uTravel.z);
      float t = uTime*(0.7 + 0.9*aSeed2.y) + aSeed2.z*6.283, calm = 1.0/(1.0 + 0.12*length(uWind));
      q += vec3(sin(t) + 0.45*sin(t*2.3 + 1.0), 0.25*sin(t*1.7), cos(t*0.83) + 0.4*cos(t*2.1))*0.28*calm;   // flutter
      vec3 p = wrapBox(q, c, vec3(B));
      vec3 toCam = cameraPosition - p; float dist = length(toCam); toCam /= dist;
      if (p.y < gtHeight(p.xz) || dist < 0.35 || sheltered(p)) { cull(); return; }
      float s = 0.007 + 0.010*aSeed2.w*aSeed2.w, px = dist*uPix*1.15, ss = max(s, px);
      vec3 vel = vec3(uWind.x, -1.2*sp, uWind.y); float v = length(vel); vec3 ax = vel/v;
      float st = clamp((v - 4.0)*0.26, 0.0, 4.0); ss = max(ss*(1.0 - 0.09*st), px);                          // streaks in a blizzard
      vec3 side = normalize(cross(ax, toCam)), up = normalize(cross(toCam, side));
      p += side*position.x*ss - up*position.y*ss*(1.0 + st);
      vSoft = smoothstep(2.4, 0.6, dist);
      float s1 = max(dot(-toCam, uFogLightDir), 0.0);
      vCol = vec4(uFogColor*0.9 + uAmbient*1.3 + uSunColor*0.12*max(uSunDir.y, 0.0) + uFogLight*s1*s1*1.2, boxFade(p, c, vec3(B))*smoothstep(0.35, 1.3, dist)*clamp(s/px*1.5, 0.35, 1.0)*0.92);
      gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0);
    }`, /* glsl */ `varying float vSoft; void main(){ float r = length(vUv), a = smoothstep(1.0, mix(0.35, -0.2, vSoft), r); gl_FragColor = vec4(vCol.rgb, vCol.a*a*(1.0 - 0.45*vSoft)); }`), { order: 25 });

  // ---------------------------------------------------------------- straw bits and chaff in a dry wind
  const straw = system('straw', N.straw, mat({}, /* glsl */ `
    uniform vec3 uFogLight, uFogLightDir;
    void main(){
      vUv = uv; vCol = vec4(0.0);
      vec3 B = vec3(24.0, 4.0, 24.0); vec2 c = cameraPosition.xz + camFwd().xz*8.0;
      vec2 q = aSeed.xz*B.xz + uTravel.xz*(0.5 + 0.5*floor(aSeed2.x*2.0));
      float t = uTime*(1.1 + aSeed2.y) + aSeed2.z*6.283; q += vec2(sin(t*0.9), cos(t*0.7))*0.35;
      vec2 xz = c + mod(q - c + 0.5*B.xz, B.xz) - 0.5*B.xz;
      float hop = abs(sin(t*0.8 + aSeed.w*3.0)), y = gtHeight(xz) + 0.04 + aSeed.y*aSeed.y*2.4*(0.35 + 0.65*hop); vec3 p = vec3(xz.x, y, xz.y);
      vec3 toCam = cameraPosition - p; float dist = length(toCam); toCam /= dist; if (dist < 0.6) { cull(); return; }
      bool chaff = aSeed.w > 0.55; float len = chaff ? 0.010 : 0.03 + 0.05*aSeed2.w, wid = chaff ? 0.008 : 0.0028, px = dist*uPix*0.7;
      float a1 = t*2.7 + aSeed.x*20.0, a2 = t*1.9 + aSeed.z*30.0; vec3 ax = normalize(vec3(cos(a1)*cos(a2), sin(a2)*0.8, sin(a1)*cos(a2)));
      p += ax*position.y*max(len, px) + normalize(cross(ax, toCam))*position.x*max(wid, px);
      vec2 e = abs(xz - c)/(0.5*B.xz); float fade = (1.0 - smoothstep(0.7, 1.0, max(e.x, e.y)))*smoothstep(0.6, 1.4, dist)*clamp(wid/px*1.4, 0.3, 1.0);
      float s1 = max(dot(-toCam, uFogLightDir), 0.0);
      vec3 alb = mix(vec3(0.62, 0.47, 0.24), vec3(0.80, 0.70, 0.48), aSeed2.w);
      vCol = vec4(alb*(uAmbient*1.1 + uSunColor*0.30*clamp(uSunDir.y*3.0, 0.0, 1.0)) + uFogLight*s1*s1*s1*0.6, fade);
      gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0);
    }`, /* glsl */ `void main(){ float x = min(abs(vUv.x*2.0 - 1.0), 1.0); gl_FragColor = vec4(vCol.rgb, vCol.a*(1.0 - x*x*0.6)); }`), { order: 22 });

  // ---------------------------------------------------------------- pollen and gnats of light in the spring sun
  const pollen = system('pollen', N.pollen, mat({}, /* glsl */ `
    uniform vec3 uFogLight, uFogLightDir;
    void main(){
      vUv = uv*2.0 - 1.0; vCol = vec4(0.0);
      vec3 B = vec3(16.0, 5.0, 16.0); vec2 c = cameraPosition.xz + camFwd().xz*6.0;
      float t = uTime*(0.16 + 0.2*aSeed2.x) + aSeed2.y*6.283;
      vec2 q = aSeed.xz*B.xz + uTravel.xz*0.5 + vec2(sin(t) + 0.5*sin(t*2.7), cos(t*1.2) + 0.5*cos(t*2.2))*0.5;
      vec2 xz = c + mod(q - c + 0.5*B.xz, B.xz) - 0.5*B.xz; vec3 p = vec3(xz.x, gtHeight(xz) + 0.25 + aSeed.y*3.2 + 0.25*sin(t*1.9), xz.y);
      vec3 toCam = cameraPosition - p; float dist = length(toCam); toCam /= dist; if (dist < 0.7) { cull(); return; }
      float s = 0.004 + 0.004*aSeed2.w, px = dist*uPix*0.95, ss = max(s, px); p += (camRight()*position.x + camUp()*position.y)*ss;
      float s1 = max(dot(-toCam, uSunDir), 0.0); s1 *= s1; vec2 e = abs(xz - c)/(0.5*B.xz);
      float tw = 0.6 + 0.4*sin(t*9.0 + aSeed.w*40.0);
      vCol = vec4(uAmbient*0.9 + uSunColor*(0.14 + 0.75*s1*s1)*tw, uAmount*(0.35 + 0.65*s1)*(1.0 - smoothstep(0.7, 1.0, max(e.x, e.y)))*smoothstep(0.7, 1.6, dist)*clamp(s/px*1.5, 0.35, 1.0));
      gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0);
    }`, /* glsl */ `void main(){ gl_FragColor = vec4(vCol.rgb, vCol.a*smoothstep(1.0, 0.2, length(vUv))); }`), { order: 22 });

  // ---------------------------------------------------------------- soft cards: mist over the water, dust gusts over dry ground
  const cardFrag = /* glsl */ `
    varying vec4 vTex; // xy noise uv, z 0-1 height, w -1..1 across
    void main(){
      vec2 q = vTex.xy; float n = vnoise(q)*0.55 + vnoise(q*2.6 + 3.1)*0.30 + vnoise(q*6.1 - 1.7)*0.15;
      float x = max(1.0 - vTex.w*vTex.w, 0.0), y = clamp(vTex.z, 0.0, 1.0), m = x*x*smoothstep(0.0, 0.22, y)*smoothstep(1.0, 0.25, y + (n - 0.5)*0.55);
      gl_FragColor = vec4(vCol.rgb, vCol.a*m*smoothstep(0.24, 0.78, n)); }`;
  const cards = [];
  { // fixed places along the stream and around the lake
    for (let i = 6; i < STREAM.length - 4; i += 5) { const p = STREAM[i]; cards.push(p.x + p.tz * (rng() - 0.5) * 9, p.y, p.z - p.tx * (rng() - 0.5) * 9); }
    for (let i = 0; i < 22; i++) { const a = rng() * 6.283, r = LAKE.r * Math.sqrt(rng()) * 1.05; cards.push(LAKE.x + Math.cos(a) * r, 0, LAKE.z + Math.sin(a) * r); }
  }
  const nc = ctx.quality === 'low' ? 0 : cards.length / 3;
  const mist = system('mist-cards', nc, mat({}, /* glsl */ `
    uniform vec3 uMistColor, uFogLight, uFogLightDir; attribute vec3 aPos; varying vec4 vTex;
    void main(){
      float t = uTime*0.05 + aSeed.x*6.283, wx = 8.0 + 9.0*aSeed.y, hy = 1.5 + 1.9*aSeed.z;
      vec3 p = aPos + vec3(sin(t)*3.0 + uWind.x*0.4*sin(t*0.7), 0.0, cos(t*0.8)*3.0 + uWind.y*0.4*cos(t*0.6));
      vec3 dv = cameraPosition - p; float dist = length(dv); vec2 r = normalize(vec2(dv.z, -dv.x));
      p += vec3(r.x, 0.0, r.y)*position.x*wx + vec3(0.0, (position.y*0.5 + 0.5)*hy*2.0 - 0.25, 0.0);
      float s1 = max(dot(-dv/dist, uFogLightDir), 0.0); s1 *= s1; s1 *= s1; vUv = uv;
      vTex = vec4(uv.x*2.1 + aSeed.w*50.0 - uTime*0.035*(0.5 + aSeed2.x), uv.y*1.1 + aSeed2.y*50.0 - uTime*0.012, uv.y, position.x);
      vCol = vec4(uMistColor*1.04 + uFogLight*(0.15 + 0.9*s1), uAmount*0.42*smoothstep(5.0, 18.0, dist)*(1.0 - smoothstep(150.0, 240.0, dist)));
      gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0);
    }`, cardFrag), { order: 12 });
  if (mist) mist.g.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(cards), 3));
  const dust = system('dust-gusts', N.dust, mat({}, /* glsl */ `
    uniform vec3 uFogLight, uFogLightDir; varying vec4 vTex;
    void main(){
      vec2 B = vec2(96.0), c = cameraPosition.xz + camFwd().xz*30.0, q = aSeed.xz*B + uTravel.xz*0.5;
      vec2 xz = c + mod(q - c + 0.5*B, B) - 0.5*B; vec2 wd = normalize(uWind + 1e-4);
      float life = 0.5 + 0.5*sin(uTime*(0.25 + 0.3*aSeed2.x) + aSeed2.y*6.283), wx = 5.0 + 7.0*aSeed.y, hy = 0.8 + 1.6*aSeed2.z;
      vec3 dv = cameraPosition - vec3(xz.x, 0.0, xz.y); vec2 r = normalize(vec2(dv.z, -dv.x)); float f = abs(dot(r, wd)); r = normalize(mix(r, wd*sign(dot(r, wd) + 1e-4), 0.45));
      xz += r*position.x*wx*(0.6 + 0.6*f); float g = gtHeight(xz); vec3 p = vec3(xz.x, g + (position.y*0.5 + 0.5)*hy*2.0 - 0.15, xz.y);
      float dist = distance(p, cameraPosition); vUv = uv; vTex = vec4(uv.x*2.4 + aSeed.w*40.0 - uTime*0.22, uv.y*1.3 + aSeed2.w*40.0, uv.y, position.x);
      float s1 = max(dot(normalize(p - cameraPosition), uFogLightDir), 0.0); s1 *= s1;
      vCol = vec4(vec3(0.62, 0.48, 0.32)*(uAmbient*1.3 + uSunColor*0.24*clamp(uSunDir.y*2.5, 0.0, 1.0)) + uFogLight*s1*0.4, uAmount*life*0.8*smoothstep(3.0, 12.0, dist)*(1.0 - smoothstep(38.0, 48.0, distance(xz, c))));
      gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0);
    }`, cardFrag), { order: 13 });

  // ---------------------------------------------------------------- control
  const cur = new Float32Array(6); let first = true, lastHour = 0;
  const travel = shared.uTravel.value; let tx = 0, tz = 0, fall = 0;
  const show = (s, k, density) => { if (!s) return; const v = k > 0.004; s.m.visible = v; if (v) { s.m.material.uniforms.uAmount.value = k; s.g.instanceCount = density ? Math.max(1, Math.round(s.count * Math.min(1, k))) : s.count; } };
  return {
    group,
    /** 0..1: hide drops and flakes around the player when under a roof */
    setShelter(k) { shared.uShelter.value = k; },
    dispose() { ctx.scene.remove(group); for (const m of group.children) { m.geometry.dispose(); m.material.dispose(); } },
    update(dt) {
      const e = ctx.env, w = Math.hypot(e.wind.x, e.wind.y), day = smoothstep(-0.02, 0.25, e.sunDir.y), dh = Math.abs(e.hour - lastHour), k = first || (dh > 0.12 && dh < 23.88) ? 1 : 1 - Math.exp(-dt * 0.8); first = false; lastHour = e.hour;
      const dry = smoothstep(0.35, 0.85, e.dry) * (1 - clamp(e.rain * 2)) * (1 - clamp(e.snowfall * 2)) * (1 - e.snow);
      cur[0] += (e.rain * (0.55 + 0.45 * e.storm) - cur[0]) * k; cur[1] += (e.snowfall * (0.6 + 0.4 * e.storm) - cur[1]) * k;
      cur[2] += (dry * smoothstep(1.5, 7, w) - cur[2]) * k; cur[3] += ((e.season === 'spring' ? 1 : 0) * day * (1 - clamp(e.rain * 3)) * (1 - 0.6 * e.cloud) * (1 - e.mist * 0.5) - cur[3]) * k;
      cur[4] += (smoothstep(0.12, 0.7, e.mist) * (1 - 0.8 * e.rain) - cur[4]) * k; cur[5] += (dry * clamp(smoothstep(4, 10, w) * 0.7 + e.storm * 0.8) - cur[5]) * k;
      tx += e.wind.x * dt; tz += e.wind.y * dt; fall += dt * (cur[1] > cur[0] ? 1.2 : 8.5);
      tx %= WRAP; tz %= WRAP; fall %= WRAP; travel.set(tx, fall, tz);
      const cam = ctx.camera; shared.uPix.value = cam.isPerspectiveCamera ? 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, ctx.renderer.domElement.height) : 0.001;
      show(rain, cur[0], true); show(splash, cur[0], true); show(snow, cur[1], true); show(straw, cur[2], true); show(pollen, cur[3], false); show(mist, cur[4], false); show(dust, cur[5], false);
    },
  };
}
// lcm of all box sizes (8, 12, 16, 24, 48, 96) x 4, because particles use quarter and half multiples of the travelled way
const WRAP = 384;
