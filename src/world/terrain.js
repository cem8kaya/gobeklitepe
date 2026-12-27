// Ground: chunked mesh built exactly from AXIS/HEIGHTS + far hills, one material (see terrain_glsl.js, terrain_bake.js).
import * as THREE from 'three';
import { AXIS, GRID_N, HEIGHTS, heightAt, waterAt } from './height.js';
import { WORLD_HALF } from './layout.js';
import { attachShared } from '../core/shared.js';
import { SHARED_UNIFORMS_GLSL, NOISE_GLSL } from '../shaders/common.glsl.js';
import { fbm2, noise2, smoothstep, lerp, clamp } from '../core/rng.js';
import { bakeGroundTextures } from './terrain_bake.js';
import { GRASS_TINT_GLSL } from './terrain_tint.js';
import * as G from './terrain_glsl.js';
export { GRASS_TINT_GLSL } from './terrain_tint.js';

const N = GRID_N, CHUNKS = 8;

/** area weighted vertex normals + sky visibility for the whole grid, so chunk borders share them exactly */
function gridNormals() {
  const n = new Float32Array(N * N * 3), H = HEIGHTS, A = AXIS;
  const add = (k, x, y, z) => { n[k * 3] += x; n[k * 3 + 1] += y; n[k * 3 + 2] += z; };
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const k = j * N + i, dx = A[i + 1] - A[i], dz = A[j + 1] - A[j], a = H[k], b = H[k + 1], c = H[k + N], d = H[k + N + 1];
    let x = -(b - a) * dz, y = dx * dz, z = -(c - a) * dx; add(k, x, y, z); add(k + N, x, y, z); add(k + 1, x, y, z);          // triangle a,c,b
    x = -(d - c) * dz; z = -(d - b) * dx; add(k + 1, x, y, z); add(k + N, x, y, z); add(k + N + 1, x, y, z);                  // triangle b,c,d
  }
  for (let k = 0; k < N * N; k++) { const q = k * 3, l = Math.hypot(n[q], n[q + 1], n[q + 2]) || 1; n[q] /= l; n[q + 1] /= l; n[q + 2] /= l; }
  return n;
}
function gridAO() { // horizon based, 8 directions x 4 distances
  const out = new Uint8Array(N * N), D = []; for (let a = 0; a < 8; a++) D.push([Math.cos(a * Math.PI / 4 + 0.2), Math.sin(a * Math.PI / 4 + 0.2)]); const R = [1.6, 4, 10, 26];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = AXIS[i], z = AXIS[j], h = HEIGHTS[j * N + i]; let v = 0;
    for (const d of D) { let t = 0; for (const r of R) t = Math.max(t, (heightAt(x + d[0] * r, z + d[1] * r) - h - 0.05) / r); v += 1 - t / Math.sqrt(1 + t * t); }
    out[j * N + i] = 255 * clamp(0.12 + 0.88 * v / 8);
  }
  return out;
}
/** 1 where the bed lies under the stream or lake: smoothstep(0, 0.15, waterY - h) */
function gridSubmerged() {
  const out = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const y = waterAt(AXIS[i], AXIS[j]); if (y !== null) out[j * N + i] = 255 * smoothstep(0, 0.15, y - HEIGHTS[j * N + i]); }
  return out;
}
function buildChunks(material, group) {
  const nor = gridNormals(), ao = gridAO(), sub = gridSubmerged(), step = Math.ceil((N - 1) / CHUNKS), idxCache = new Map();
  const index = (w, h) => { // w x h cells, shared between equal chunks. Split along (i,j+1)-(i+1,j) like heightAt()
    const key = w * 1000 + h; if (idxCache.has(key)) return idxCache.get(key);
    const a = new Uint16Array(w * h * 6), W = w + 1; let q = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * W + i; a[q++] = k; a[q++] = k + W; a[q++] = k + 1; a[q++] = k + 1; a[q++] = k + W; a[q++] = k + W + 1; }
    const b = new THREE.BufferAttribute(a, 1); idxCache.set(key, b); return b;
  };
  for (let cj = 0; cj < CHUNKS; cj++) for (let ci = 0; ci < CHUNKS; ci++) {
    const i0 = ci * step, j0 = cj * step, w = Math.min(step, N - 1 - i0), h = Math.min(step, N - 1 - j0); if (w <= 0 || h <= 0) continue;
    const nv = (w + 1) * (h + 1), p = new Float32Array(nv * 3), n = new Int16Array(nv * 3), o = new Uint8Array(nv * 2); let q = 0;
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++, q++) {
      const k = (j0 + j) * N + i0 + i; p[q * 3] = AXIS[i0 + i]; p[q * 3 + 1] = HEIGHTS[k]; p[q * 3 + 2] = AXIS[j0 + j]; o[q * 2] = ao[k]; o[q * 2 + 1] = sub[k];
      for (let c = 0; c < 3; c++) n[q * 3 + c] = Math.round(nor[k * 3 + c] * 32767);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setAttribute('aAo', new THREE.BufferAttribute(o, 2, true)); g.setIndex(index(w, h)); g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.name = `ground_${ci}_${cj}`; m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m);
  }
}
/** hills beyond the terrain edge: a skirt starting under the border, rising into plateaus and low ranges out to ~1050 m */
function buildFarHills(material, group, segs) {
  const RINGS = [-6, 0, 7, 16, 27, 40, 55, 72, 91, 112, 135, 160, 187, 216, 247, 280, 315, 352, 391, 432, 475, 520, 567, 616, 667, 720], S = segs, nr = RINGS.length, pos = [], P = (r, s) => (r * (S + 1) + s) * 3;
  const height = (x, z, edgeH, d) => {
    const w = 60 * noise2(x / 210, z / 210, 60), r = Math.hypot(x, z);
    const rn = noise2((x + w) / 190, (z - w) / 190, 61); let ridge = 1.13 - Math.sqrt(rn * rn + 0.017); ridge = ridge * ridge; const plate = smoothstep(-0.25, 0.35, noise2(x / 330, z / 330, 64));
    let h = 28 + 36 * fbm2(x / 190, z / 190, 2, 62) + 34 * ridge * smoothstep(380, 700, r) + 66 * smoothstep(520, 980, r) * (0.55 + 0.6 * plate) + 7 * noise2(x / 62, z / 62, 63);
    const cap = 74 + 34 * plate + 34 * smoothstep(600, 1000, r); if (h > cap) h = cap + (h - cap) * 0.22;           // flat-topped limestone plateaus
    h *= 0.80 + 0.35 * noise2(x / r * 2.6 + 9, z / r * 2.6, 65); return lerp(edgeH, h, smoothstep(0, 150, d));
  };
  for (let r = 0; r < nr; r++) for (let s = 0; s <= S; s++) {
    const a = (s % S) / S * Math.PI * 2, c = Math.cos(a), t = Math.sin(a), sq = WORLD_HALF / Math.max(Math.abs(c), Math.abs(t)), d = RINGS[r], ex = c * sq, ez = t * sq, edge = heightAt(clamp(ex, -319.9, 319.9), clamp(ez, -319.9, 319.9));
    const k = lerp(sq + d, 330 + d * 1.03, smoothstep(0, 420, d)); // square border relaxes into a circle
    const x = c * Math.max(k, sq + d * 0.6), z = t * Math.max(k, sq + d * 0.6); pos.push(x, d < 0 ? edge - 9 : d === 0 ? edge - 0.25 : height(x, z, edge - 0.25, d), z);
  }
  const nor = new Float32Array(pos.length); // smooth normals over the whole ring first
  const idx = []; for (let r = 0; r < nr - 1; r++) for (let s = 0; s < S; s++) { const a = r * (S + 1) + s, b = a + 1, c = a + S + 1, d = c + 1; idx.push([a, b, c, b, d, c]); }
  const tri = (i, j, k) => { const [ax, ay, az, bx, by, bz, cx, cy, cz] = [...pos.slice(i * 3, i * 3 + 3), ...pos.slice(j * 3, j * 3 + 3), ...pos.slice(k * 3, k * 3 + 3)], ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const v of [i, j, k]) for (let c = 0; c < 3; c++) nor[v * 3 + c] += n[c]; };
  for (let q = S; q < idx.length; q++) { const t = idx[q]; tri(t[0], t[1], t[2]); tri(t[3], t[4], t[5]); } // skip the hidden skirt
  for (let r = 0; r < nr; r++) for (let c = 0; c < 3; c++) { const v = nor[P(r, 0) + c] + nor[P(r, S) + c]; nor[P(r, 0) + c] = nor[P(r, S) + c] = v; }
  for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] = l > 1e-6 && nor[i + 1] ? nor[i + 1] / l : 1; nor[i + 2] /= l; }
  const position = new THREE.BufferAttribute(new Float32Array(pos), 3), normal = new THREE.BufferAttribute(nor, 3), aAo = new THREE.BufferAttribute(new Uint8Array(pos.length / 3 * 2).map((_, i) => (i % 2 ? 0 : 255)), 2, true), Q = 6;
  for (let q = 0; q < Q; q++) { // sectors for frustum culling, vertex buffers shared
    const a = Math.floor(q * S / Q), b = Math.floor((q + 1) * S / Q), ix = []; for (let r = 0; r < nr - 1; r++) for (let s = a; s < b; s++) ix.push(...idx[r * S + s]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', position); g.setAttribute('normal', normal); g.setAttribute('aAo', aAo); g.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1));
    const box = new THREE.Box3(), v = new THREE.Vector3(); for (const i of ix) box.expandByPoint(v.fromBufferAttribute(position, i)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, material); m.name = `farhills_${q}`; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m);
  }
}
export function createTerrain(ctx) {
  const q = ctx.quality === 'low' ? 0 : ctx.quality === 'medium' ? 1 : 2;
  const tex = bakeGroundTextures(ctx.renderer, q === 2 ? 1024 : 512, q === 2 ? 8 : q === 1 ? 4 : 2);
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); material.name = 'ground';
  material.onBeforeCompile = (shader) => {
    attachShared(shader); shader.uniforms.uGDet = { value: tex.detail }; shader.uniforms.uGNoise = { value: tex.noise };
    const rep = (src, tag, code, after = false) => { const t = `#include <${tag}>`; if (!src.includes(t)) console.warn('terrain: missing shader chunk ' + tag); return src.replace(t, after ? t + '\n' + code : code); };
    let v = shader.vertexShader; v = rep(v, 'common', G.GROUND_PARS_VERTEX, true); v = rep(v, 'begin_vertex', G.GROUND_VERTEX, true); shader.vertexShader = v;
    let f = shader.fragmentShader; f = rep(f, 'fog_pars_fragment', SHARED_UNIFORMS_GLSL + NOISE_GLSL + GRASS_TINT_GLSL + G.groundParsFragment(q), true);
    f = rep(f, 'map_fragment', G.GROUND_MAP_FRAGMENT); f = rep(f, 'roughnessmap_fragment', G.GROUND_ROUGH_FRAGMENT); f = rep(f, 'normal_fragment_maps', G.GROUND_NORMAL_FRAGMENT); f = rep(f, 'aomap_fragment', G.GROUND_LIGHT_FRAGMENT); shader.fragmentShader = f;
  };
  material.customProgramCacheKey = () => 'gt-ground-' + q;
  const group = new THREE.Group(); group.name = 'terrain'; group.matrixAutoUpdate = false;
  buildChunks(material, group); buildFarHills(material, group, q === 2 ? 288 : 192); ctx.scene.add(group);
  return { object: group, material, textures: tex, update() {} };
}
