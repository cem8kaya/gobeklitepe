// Bakes the tileable ground detail maps on the GPU at load time (no image files).
// Output: one sampler2DArray, per layer  RG = dH/dx, dH/dz (metre per metre, encoded s/3+0.5), B = height 0..1, A = albedo index 0..1,
// plus one tileable multi-channel noise texture for macro variation.
import * as THREE from 'three';

export const LAYER = { SOIL: 0, TRODDEN: 1, ROCK: 2, GRAVEL: 3, MUD: 4, MAT: 5 };
/** metres covered by one tile, and relief in metres for height 0..1 */
export const TILE_M = [2.4, 3.2, 4.4, 1.7, 2.2, 1.9];
export const RELIEF_M = [0.050, 0.020, 0.085, 0.034, 0.030, 0.045];

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Voronoi border distance (vor): "Voronoi - distances" by Inigo Quilez, https://www.shadertoy.com/view/ldl3W8, MIT, Copyright (c) 2013 Inigo Quilez,
// explained at https://iquilezles.org/articles/voronoilines/; made periodic here so that the maps tile.
// h1, h2: "Hash without Sine" by Dave Hoskins, https://www.shadertoy.com/view/4djSRW, MIT, Copyright (c) 2014 David Hoskins; with a seed.
const LIB = /* glsl */ `
precision highp float;
varying vec2 vUv;
float gSeed = 0.0;
vec2 wrapc(vec2 c, float per){ return mod(c, per); }
vec2 h2(vec2 p){ vec3 p3 = fract(vec3(p.xyx + gSeed*17.13)*vec3(.1031,.1030,.0973)); p3 += dot(p3,p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float h1(vec2 p){ vec3 p3 = fract(vec3(p.xyx + gSeed*9.71)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
// periodic gradient noise, about -0.7..0.7
float gn(vec2 p, float per){ vec2 i = floor(p), f = p - i, u = f*f*f*(f*(f*6.0-15.0)+10.0);
  vec2 a = h2(wrapc(i,per))*2.0-1.0, b = h2(wrapc(i+vec2(1,0),per))*2.0-1.0, c = h2(wrapc(i+vec2(0,1),per))*2.0-1.0, d = h2(wrapc(i+vec2(1,1),per))*2.0-1.0;
  return mix(mix(dot(a,f), dot(b,f-vec2(1,0)), u.x), mix(dot(c,f-vec2(0,1)), dot(d,f-vec2(1,1)), u.x), u.y); }
// periodic fbm in 0..1 (centred on 0.5)
float pf(vec2 uv, float per, int oct){ float s = 0.0, a = 0.5, n = 0.0; for(int i=0;i<oct;i++){ s += a*gn(uv*per + float(i)*3.7, per); n += a; per *= 2.0; a *= 0.5; } return clamp(0.5 + 0.95*s/n, 0.0, 1.0); }
// x = distance to border, y = cell hash, z = distance to centre
vec3 vor(vec2 uv, float per, float jit){ vec2 x = uv*per, n = floor(x), f = x - n, mg = vec2(0), mr = vec2(0); float md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(float(i),float(j)), o = 0.5 + (h2(wrapc(n+g,per))-0.5)*jit, r = g+o-f; float d = dot(r,r); if(d<md){ md=d; mr=r; mg=g; } }
  float c = sqrt(md), id = h1(wrapc(n+mg,per)+7.7); md = 8.0;
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 g = mg+vec2(float(i),float(j)), o = 0.5 + (h2(wrapc(n+g,per))-0.5)*jit, r = g+o-f; if(dot(mr-r,mr-r)>1e-5) md = min(md, dot(0.5*(mr+r), normalize(r-mr))); }
  return vec3(md, id, c); }
// scattered stones: x = dome height (cell units), y = stone id, z = coverage
vec3 stones(vec2 uv, float per, float dens, float rmin, float rmax, float angular){ vec2 x = uv*per, n = floor(x), f = x - n; vec3 best = vec3(0.0);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(float(i),float(j)), c = wrapc(n+g,per), o = h2(c), k = h2(c+31.7), q = h2(c+77.1);
    if(k.x > dens) continue; vec2 p = f - g - o; float a = k.y*6.2832, r = mix(rmin, rmax, q.x*q.x), as = mix(0.62, 1.0, q.y); p = mat2(cos(a),-sin(a),sin(a),cos(a))*p;
    float th = atan(p.y, p.x), wob = 1.0 + 0.10*sin(th*2.0+q.x*20.0) + 0.06*sin(th*3.0+q.y*31.0) + angular*0.10*sin(th*5.0+k.y*17.0);
    float d = length(p/vec2(1.0,as))/(r*wob); if(d<1.0){ float h = r*mix(sqrt(1.0-d*d), min(1.0,(1.0-d)*2.6)*0.8, angular*0.7)*(0.75+0.5*q.x); if(h>best.x) best = vec3(h, h1(c+3.3), smoothstep(1.0,0.86,d)); } }
  return best; }
// lying fibres: x = height, y = id
vec2 fibres(vec2 uv, float per, float dens, float len, float wid){ vec2 x = uv*per, n = floor(x), f = x - n; vec2 best = vec2(0.0);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) for(int k=0;k<4;k++){ vec2 g = vec2(float(i),float(j)), c = wrapc(n+g,per)+float(k)*57.3, o = h2(c), q = h2(c+13.1), s = h2(c+91.7); if(s.x>dens) continue;
    vec2 p = f - g - o; float a = q.x*3.1416, L = len*(0.5+0.5*q.y); vec2 d = vec2(cos(a),sin(a)); float t = clamp(dot(p,d),-L,L); vec2 e = p - d*t; float bend = (s.y-0.5)*0.35*(t*t/(L*L)-0.4)*L; e += vec2(-d.y,d.x)*bend;
    float w = wid*(1.0-0.75*abs(t)/L), r = length(e)/w; if(r<1.0){ float h = (0.35+0.65*s.y)*(0.6+0.4*sqrt(1.0-r*r)); if(h>best.x) best = vec2(h, h1(c+5.5)); } }
  return best; }
`;
// each returns vec2(height 0..1, albedo index 0..1)
const LAYERS = [
/* SOIL: crumbly thin steppe earth, grit, some litter */ /* glsl */ `
vec2 layer(vec2 uv){ gSeed = 1.0;
  float und = pf(uv, 5.0, 4), crumb = pf(uv + (und-0.5)*0.03, 34.0, 4); vec3 cl = vor(uv + (vec2(pf(uv,11.0,2),pf(uv+0.37,11.0,2))-0.5)*0.05, 30.0, 0.9);
  float clod = smoothstep(0.0, 0.42, cl.x)*smoothstep(0.35,0.75,cl.y);
  float grit = pf(uv, 130.0, 2);
  float h = 0.06 + 0.32*und + 0.26*crumb + 0.12*clod*crumb + 0.14*(grit-0.5); float alb = 0.18 + 0.34*crumb + 0.14*(und-0.5) + 0.08*clod + 0.26*(grit-0.5);
  vec3 s1 = stones(uv, 26.0, 0.16, 0.10, 0.30, 0.6), s2 = stones(uv+0.31, 64.0, 0.30, 0.10, 0.34, 0.7), s3 = stones(uv+0.71, 9.0, 0.07, 0.10, 0.22, 0.8);
  float hs = max(max(s1.x*0.75, s2.x*0.32), s3.x*1.7), cov = max(max(s1.z, s2.z*0.8), s3.z); float id = s3.x>0.0 ? s3.y : (s1.x>0.0 ? s1.y : s2.y);
  h += hs*0.95; alb = mix(alb, 0.62+0.36*id + 0.10*(crumb-0.5), cov);
  gSeed = 1.5; vec2 fb = fibres(uv, 9.0, 0.35, 0.42, 0.020); h = max(h, fb.x>0.0 ? h+0.05*fb.x : 0.0); alb = mix(alb, 0.50+0.22*fb.y, step(0.01,fb.x)*0.75);
  return vec2(h, alb); }`,
/* TRODDEN: compacted pale earth, flush grit, old foot dents, chips of limestone and charcoal */ /* glsl */ `
vec2 layer(vec2 uv){ gSeed = 2.0;
  float und = pf(uv, 4.0, 3), fine = pf(uv, 60.0, 3), mid = pf(uv+0.2, 17.0, 3);
  float grit = pf(uv+0.6, 170.0, 2), scuff = pf(vec2(uv.x+uv.y, uv.y-uv.x), 23.0, 4);
  float h = 0.36 + 0.36*(und-0.5) + 0.20*(mid-0.5) + 0.20*(fine-0.5) + 0.13*(grit-0.5) + 0.10*(scuff-0.5), alb = 0.47 + 0.16*(und-0.5) + 0.22*(mid-0.5) + 0.34*(fine-0.5) + 0.34*(grit-0.5) + 0.20*(scuff-0.5);
  // foot dents: heel + ball pairs
  { float per = 7.0; vec2 x = uv*per, n = floor(x), f = x-n; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(float(i),float(j)), c = wrapc(n+g,per), o = h2(c), k = h2(c+11.0); if(k.x>0.62) continue;
      vec2 p = f-g-o; float a = k.y*6.2832; p = mat2(cos(a),-sin(a),sin(a),cos(a))*p; float ball = length((p-vec2(0.115,0.012))/vec2(0.135,0.092)), heel = length((p+vec2(0.125,0.0))/vec2(0.080,0.066)), arch = length((p-vec2(0.0,0.022))/vec2(0.15,0.050));
      float d = min(min(ball,heel),arch); float dep = (0.35+0.65*h1(c+2.0)); h -= 0.17*dep*(1.0-smoothstep(0.62,1.08,d)); h += 0.05*dep*smoothstep(0.35,0.0,abs(d-1.22)); alb -= 0.07*dep*(1.0-smoothstep(0.6,1.05,d)); } }
  vec3 s1 = stones(uv, 36.0, 0.13, 0.08, 0.28, 0.7), s2 = stones(uv+0.43, 105.0, 0.34, 0.10, 0.32, 0.7);
  float cov = max(s1.z, s2.z*0.75), id = s1.x>0.0 ? s1.y : s2.y; h += min(max(s1.x*0.9, s2.x*0.36), 0.30); alb = mix(alb, id<0.14 ? 0.03 : 0.66+0.32*id, cov);
  gSeed = 2.6; vec2 fb = fibres(uv, 10.0, 0.10, 0.40, 0.020); h += 0.05*fb.x; alb = mix(alb, 0.60, step(0.01,fb.x)*0.6);
  return vec2(clamp(h,0.0,1.0), clamp(alb,0.0,1.0)); }`,
/* ROCK: bedded Urfa limestone pavement: thin ledges, joints, karst pits */ /* glsl */ `
vec2 layer(vec2 uv){ gSeed = 3.0;
  vec2 w = vec2(pf(uv,6.0,4), pf(uv+0.53,6.0,4))-0.5; float big = pf(uv + w*0.10, 3.0, 5);
  float t = big*6.5, k = floor(t), led = (k + smoothstep(0.0, 0.20, t-k))/6.5;                          // broken bedding ledges
  float grain = pf(uv, 48.0, 3), micro = pf(uv+0.4, 150.0, 2), rough = pf(uv+w*0.05, 14.0, 5);
  float h = 0.18 + 0.60*led + 0.20*(rough-0.5) + 0.10*(grain-0.5) + 0.055*(micro-0.5);
  vec3 j = vor(uv + w*0.13, 4.0, 0.95), j2 = vor(uv + w.yx*0.10 + 0.21, 11.0, 0.9);                         // block tone, irregular cracks + hairlines
  float jw = 0.006 + 0.050*pow(pf(uv+0.8,5.0,3),2.0), present = smoothstep(0.50,0.62,pf(uv+0.15,4.0,3)); float joint = (1.0-smoothstep(jw*0.45, jw+0.020, j.x))*present*0.8;
  // two crossing sets of tectonic joints, (2,1) and (-1,2) keep them tileable and perpendicular
  vec2 jp = vec2(2.0*uv.x+uv.y, -uv.x+2.0*uv.y) + w*vec2(0.20,0.24) + (vec2(grain,rough)-0.5)*0.016; vec2 jd = abs(fract(jp+0.5)-0.5); float wid = 0.004+0.020*pf(uv+0.66,6.0,3);
  vec2 js = (1.0-smoothstep(vec2(wid*0.5), vec2(wid+0.010), jd))*vec2(smoothstep(0.40,0.50,pf(uv+0.05,5.0,2)), smoothstep(0.46,0.56,pf(uv+0.77,5.0,2))); joint = max(joint, max(js.x, js.y));
  float hair = (1.0-smoothstep(0.0,0.030,j2.x))*smoothstep(0.50,0.62,pf(uv+0.61,6.0,3));
  h -= 0.40*joint + 0.10*hair;
  float zone = smoothstep(0.46,0.68,pf(uv+0.33,5.0,3)), pit = 0.0; vec3 p1 = stones(uv, 22.0, 0.60, 0.10, 0.42, 0.0), p2 = stones(uv+0.47, 60.0, 0.75, 0.10, 0.40, 0.0), p3 = stones(uv+0.17, 130.0, 0.6, 0.12, 0.42, 0.0);
  pit = max(max(p1.x*0.75, p2.x*0.34), p3.x*0.17); h -= pit*(0.10+0.55*zone);
  // albedo index: 0 = dark crevice / soil fill, 0.35 weathered grey, 0.7 cream, 1.0 fresh warm
  float alb = 0.56 + 0.50*(rough-0.5) + 0.30*(grain-0.5) + 0.28*(micro-0.5) + 0.22*(j.y-0.5) - 0.55*pit*(0.35+zone) + 0.16*(led-0.5);
  alb = mix(alb, 0.06, joint*0.85); alb -= 0.16*hair;
  return vec2(clamp(h,0.0,1.0), clamp(alb,0.0,1.0)); }`,
/* GRAVEL: water-rounded pebbles in silt */ /* glsl */ `
vec2 layer(vec2 uv){ gSeed = 4.0; float silt = pf(uv, 9.0, 5), pat = smoothstep(0.32,0.62,pf(uv+0.4,4.0,3));
  float h = 0.12 + 0.16*silt, alb = 0.05 + 0.10*silt;
  vec3 a = stones(uv, 15.0, 0.55, 0.16, 0.50, 0.0), b = stones(uv+0.27, 27.0, 0.85, 0.18, 0.52, 0.0), c = stones(uv+0.63, 52.0, 0.95, 0.20, 0.55, 0.05), d = stones(uv+0.11, 95.0, 0.9, 0.2, 0.5, 0.1);
  float ha = a.x*1.15*pat, hb = b.x*0.80*(0.45+0.55*pat), hc = c.x*0.46, hd = d.x*0.25; float m = max(max(ha,hb),max(hc,hd)); float id = m==ha ? a.y : m==hb ? b.y : m==hc ? c.y : d.y, cov = m==ha ? a.z : m==hb ? b.z : m==hc ? c.z : d.z;
  float vis = smoothstep(0.02,0.07,m); h += m*1.05; float small = smoothstep(0.30,0.10,m); alb = mix(alb, mix(0.24+0.76*id, 0.42+0.20*id, small), vis*step(0.001,m));
  return vec2(clamp(h,0.0,1.0), clamp(alb,0.0,1.0)); }`,
/* MUD: desiccation polygons with slightly curled rims */ /* glsl */ `
vec2 layer(vec2 uv){ gSeed = 5.0; vec2 w = vec2(pf(uv,9.0,4), pf(uv+0.53,9.0,4))-0.5; vec3 a = vor(uv+w*0.045, 11.0, 0.85), b = vor(uv+w.yx*0.045+0.3, 27.0, 0.9);
  float fine = pf(uv,40.0,3), und = pf(uv,4.0,3); float wA = 0.030+0.050*pf(uv+0.7,7.0,2); float cr = 1.0-smoothstep(wA*0.55, wA+0.022, a.x), cs = (1.0-smoothstep(0.02,0.075,b.x))*smoothstep(0.35,0.6,a.y);
  float rim = smoothstep(0.30,0.06,a.x)*(1.0-cr); float h = 0.50 + 0.14*(und-0.5) + 0.16*rim + 0.12*(a.y-0.5) + 0.10*(fine-0.5) - 0.52*cr - 0.24*cs*(1.0-cr);
  float alb = 0.60 + 0.24*(a.y-0.5) + 0.26*(fine-0.5) + 0.20*(und-0.5) + 0.10*rim; alb = mix(alb, 0.02, max(cr, cs*0.7));
  vec3 s = stones(uv+0.5, 40.0, 0.05, 0.1, 0.3, 0.4); h += s.x*0.5*(1.0-cr); alb = mix(alb, 0.9, s.z*(1.0-cr)*0.7); return vec2(clamp(h,0.0,1.0), clamp(alb,0.0,1.0)); }`,
/* MAT: trampled grass stems and litter over soil */ /* glsl */ `
vec2 layer(vec2 uv){ gSeed = 6.0; float und = pf(uv,6.0,4); vec2 a = fibres(uv,20.0,0.9,0.72,0.030); gSeed = 6.3; vec2 b = fibres(uv+0.37,31.0,0.95,0.72,0.042); gSeed = 6.7; vec2 c = fibres(uv+0.71,12.0,0.85,0.70,0.016);
  float t = pf(uv+0.2,14.0,3), ha = a.x*(0.55+0.5*t), hb = b.x*(0.35+0.4*t), hc = c.x*0.95, m = max(max(ha,hb),hc), id = m==ha ? a.y : m==hb ? b.y : c.y;
  float h = 0.06 + 0.26*und + 0.62*m, alb = m>0.02 ? 0.28 + 0.72*id*(0.55+0.45*m) : 0.05+0.14*und; return vec2(clamp(h,0.0,1.0), clamp(alb,0.0,1.0)); }`,
];
const PASS1 = (i) => LIB + LAYERS[i] + /* glsl */ `
void main(){ vec2 r = layer(vUv); float h = clamp(r.x,0.0,0.99999)*255.0, hi = floor(h); gl_FragColor = vec4(hi/255.0, h-hi, clamp(r.y,0.0,1.0), 1.0); }`;
const PASS2 = /* glsl */ `
precision highp float; uniform sampler2D tH; uniform float uN, uK;
vec4 g(ivec2 p){ int n = int(uN); p = ivec2((p.x+n)%n, (p.y+n)%n); return texelFetch(tH, p, 0); }
float hh(ivec2 p){ vec4 t = g(p); return (t.r*255.0 + t.g)/255.0; }
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); float l = hh(p-ivec2(1,0)), r = hh(p+ivec2(1,0)), d = hh(p-ivec2(0,1)), u = hh(p+ivec2(0,1)); vec4 c = g(p);
  vec2 s = vec2(r-l, u-d)*uK; s /= max(1.0, length(s)/1.45); gl_FragColor = vec4(s/3.0+0.5, (c.r*255.0+c.g)/255.0, c.b); }`;
const NOISE = LIB + /* glsl */ `
void main(){ vec4 o; gSeed = 11.0; o.r = pf(vUv,4.0,5); gSeed = 12.0; o.g = pf(vUv,5.0,5); gSeed = 13.0; vec2 w = vec2(pf(vUv,4.0,3),pf(vUv+0.5,4.0,3))-0.5; o.b = pf(vUv+w*0.12,8.0,5); gSeed = 14.0; o.a = pf(vUv+w*0.05,21.0,4);
  gl_FragColor = clamp((o-0.5)*1.5+0.5, 0.0, 1.0); }`;

/** returns {detail: DataArray texture, noise: texture, dispose()} ; size 1024 (high) or 512 */
export function bakeGroundTextures(renderer, size = 1024, aniso = 8) {
  const n = LAYERS.length, cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const maxA = Math.min(aniso, renderer.capabilities.getMaxAnisotropy());
  const base = { depthBuffer: false, stencilBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping };
  const tmp = new THREE.WebGLRenderTarget(size, size, { ...base, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const detail = new THREE.WebGLArrayRenderTarget(size, size, n, base), noise = new THREE.WebGLRenderTarget(256, 256, { ...base });
  for (const t of [detail, noise]) { t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping; t.texture.minFilter = THREE.LinearMipmapLinearFilter; t.texture.magFilter = THREE.LinearFilter; t.texture.generateMipmaps = true; t.texture.anisotropy = maxA; }
  const mk = (fragmentShader, uniforms = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, fog: false, blending: THREE.NoBlending });
  const p2 = mk(PASS2, { tH: { value: tmp.texture }, uN: { value: size }, uK: { value: 1 } }), run = (mat, rt, layer = 0) => { quad.material = mat; renderer.setRenderTarget(rt, layer); renderer.render(scene, cam); };
  const bake = () => {
    const prev = renderer.getRenderTarget(), prevFace = renderer.getActiveCubeFace(), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    const nm = mk(NOISE); run(nm, noise); nm.dispose();
    for (let i = 0; i < n; i++) { const m = mk(PASS1(i)); run(m, tmp); m.dispose(); p2.uniforms.uK.value = RELIEF_M[i] / (2 * TILE_M[i] / size); detail.texture.generateMipmaps = i === n - 1; run(p2, detail, i); }
    renderer.setRenderTarget(prev, prevFace); renderer.shadowMap.autoUpdate = sh;
  };
  bake(); tmp.dispose(); p2.dispose(); quad.geometry.dispose(); // detail and noise are freed with the world (main.js disposeWorld)
  detail.texture.renderTarget = detail; // array targets do not set this link themselves; disposeWorld needs it
  return { detail: detail.texture, noise: noise.texture };
}
