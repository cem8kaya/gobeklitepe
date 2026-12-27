// Plain stand-ins used by tools/shot.mjs while the real modules are being built. Not shipped.
import * as THREE from 'three';
import { AXIS, GRID_N, HEIGHTS, groundMask } from '../world/height.js';
import { U } from '../core/shared.js';
import { lerp, smoothstep } from '../core/rng.js';
export function baseTerrain(ctx) {
  const n = GRID_N, p = new Float32Array(n * n * 3), c = new Float32Array(n * n * 3), idx = new Uint32Array((n - 1) * (n - 1) * 6); let q = 0;
  const e = ctx.env, G = [[0.24, 0.26, 0.09], [0.42, 0.33, 0.17]][e.dry > 0.6 ? 1 : 0];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; p.set([AXIS[i], HEIGHTS[k], AXIS[j]], k * 3); const m = groundMask(AXIS[i], AXIS[j]); let col = G;
    const mx = (a, b, t) => a.map((v, h) => lerp(v, b[h], t)); col = mx(col, [0.4, 0.3, 0.19], m.village); col = mx(col, [0.55, 0.5, 0.42], m.rock); col = mx(col, [0.35, 0.29, 0.2], m.shore); col = mx(col, [0.85, 0.88, 0.95], e.snow * 0.9); c.set(col, k * 3);
    if (i < n - 1 && j < n - 1) { idx.set([k, k + n, k + 1, k + 1, k + n, k + n + 1], q); q += 6; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; ctx.scene.add(m); return { object: m, update() {} };
}
export function baseSky(ctx) {
  const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x665544, 1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const s = 30; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 160 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
  ctx.scene.add(sun, sun.target, hemi); ctx.scene.background = new THREE.Color();
  return { update() { const e = ctx.env, day = smoothstep(-0.08, 0.25, e.sunDir.y), g = e.golden * day;
    U.uSunColor.value.setRGB(lerp(0.05, 3.2, day), lerp(0.07, 2.9 - 1.0 * g, day), lerp(0.13, 2.4 - 1.6 * g, day)); U.uAmbient.value.setRGB(lerp(0.03, 0.4, day), lerp(0.04, 0.46, day), lerp(0.08, 0.56, day));
    U.uSkyZenith.value.setRGB(lerp(0.004, 0.13, day), lerp(0.007, 0.28, day), lerp(0.02, 0.62, day)); U.uSkyHorizon.value.setRGB(lerp(0.015, 0.65 + 0.3 * g, day), lerp(0.02, 0.72 - 0.15 * g, day), lerp(0.045, 0.82 - 0.4 * g, day)); U.uFogColor.value.copy(U.uSkyHorizon.value);
    ctx.scene.background.copy(U.uSkyHorizon.value); const d = day > 0.02 ? e.sunDir : e.moonDir, t = ctx.focus || ctx.playerPos; sun.target.position.copy(t); sun.position.copy(t).addScaledVector(d, 80); sun.color.copy(U.uSunColor.value); const mx = Math.max(sun.color.r, sun.color.g, sun.color.b); sun.color.multiplyScalar(1 / mx); sun.intensity = mx; hemi.color.copy(U.uAmbient.value); hemi.groundColor.setRGB(0.5, 0.42, 0.32).multiply(U.uAmbient.value); hemi.intensity = 2.2; } };
}
export function basePost(ctx) { ctx.renderer.toneMapping = THREE.ACESFilmicToneMapping; ctx.renderer.toneMappingExposure = 0.9; return { render() { ctx.renderer.render(ctx.scene, ctx.camera); }, setSize() {}, set() {} }; }
