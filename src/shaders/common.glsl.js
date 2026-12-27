// Shared GLSL. SHARED_UNIFORMS_GLSL is declared automatically in every built-in material (see core/shared.js).
export const SHARED_UNIFORMS_GLSL = /* glsl */ `
#ifndef GT_SHARED
#define GT_SHARED
uniform float uTime, uNight, uWet, uSnow, uDry, uMist, uFogDensity, uFogHeight, uFogFalloff, uRain;
uniform vec3 uSunDir, uMoonDir, uSunColor, uAmbient, uSkyZenith, uSkyHorizon, uSkyGround, uFogColor, uPlayerPos;
uniform vec2 uWind;            // direction * strength (m/s), xz
uniform sampler2D uHeightTex;  // R = terrain height, world xz -> uv = xz/(2*WORLD_HALF)+0.5
uniform sampler2D uMaskTex;    // R village, G rock, B shore, A fertile (same uv)
const float GT_HALF = 320.0;
vec2 gtUv(vec2 xz){ return xz/(2.0*GT_HALF)+0.5; }
float gtHeight(vec2 xz){ return texture2D(uHeightTex, gtUv(xz)).r; }
/* cheap sky radiance (linear). Same colours as the sky dome's low-frequency part; use for reflections + fog in-scatter */
vec3 skyColor(vec3 d){
  float h = clamp(d.y, -1.0, 1.0);
  vec3 c = mix(uSkyHorizon, uSkyZenith, pow(clamp(h,0.0,1.0), 0.45));
  c = mix(c, uSkyGround, smoothstep(0.0, -0.25, h));
  float s = max(dot(d, uSunDir), 0.0);
  c += uSunColor * (0.10*pow(s, 8.0) + 0.25*pow(s, 64.0)) * 0.25;
  return c;
}
#endif
`;
// hash12, hash22, hash13: "Hash without Sine" by Dave Hoskins, https://www.shadertoy.com/view/4djSRW, MIT, Copyright (c) 2014 David Hoskins.
export const NOISE_GLSL = /* glsl */ `
#ifndef GT_NOISE
#define GT_NOISE
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3 += dot(p3,p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float hash13(vec3 p3){ p3 = fract(p3*.1031); p3 += dot(p3,p3.zyx+31.32); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x), mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x), f.y); }
float vnoise3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z); }
const mat2 GT_ROT = mat2(1.62,1.18,-1.18,1.62);
float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=GT_ROT*p; a*=0.5; } return s; }
float fbm3(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*vnoise3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
#endif
`;
