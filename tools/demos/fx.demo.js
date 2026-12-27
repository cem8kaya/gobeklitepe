// Test scene for atmosphere, precipitation and post: lake disc, stream ribbon, scale figures, trees, T-pillars and a fire glow.
import { STREAM } from '../../src/world/height.js'; import * as L from '../../src/world/layout.js'; import { mulberry32 } from '../../src/core/rng.js';
export function setup(ctx, { THREE, scene }) {
  const std = (c, r = 1) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), rng = mulberry32(5), add = (g, m, x, z, dy = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, ctx.heightAt(x, z) + dy, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const real = scene.children.some((o) => /water|lake|stream/i.test(o.name)) || [...(ctx.interact?.map?.values() || [])].some((s) => s.kind === 'water');
  if (!real) { const water = std(0x35586a, 0.15), lake = new THREE.Mesh(new THREE.CircleGeometry(70, 40).rotateX(-Math.PI / 2), water); lake.position.set(L.LAKE.x, 0, L.LAKE.z); scene.add(lake);
    { const n = STREAM.length, p = new Float32Array(n * 6), idx = []; STREAM.forEach((s, i) => { p.set([s.x - s.tz * 4.5, s.y, s.z + s.tx * 4.5, s.x + s.tz * 4.5, s.y, s.z - s.tx * 4.5], i * 6); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, water.clone()); m.material.side = THREE.DoubleSide; scene.add(m); } }
  const lime = std(0xcabb9a), skin = std(0x8a5a3c), trunk = std(0x5d4632), leaf = std(ctx.env.season === 'winter' ? 0x8c8f86 : 0x5c6b34), trunkG = new THREE.CylinderGeometry(0.14, 0.24, 2.4, 7), crownG = new THREE.IcosahedronGeometry(1.7, 1), man = new THREE.CapsuleGeometry(0.22, 1.2, 4, 8);
  for (let i = 0; i < 11; i++) { if (i === 5) continue; const s = L.ringSocket(i); add(new THREE.BoxGeometry(0.5, 3.4, 1.2), lime, s.x, s.z, 1.7, -s.a); add(new THREE.BoxGeometry(0.6, 0.8, 2.4), lime, s.x, s.z, 3.7, -s.a); }
  for (const H of L.HOUSES) add(new THREE.CylinderGeometry(H.r, H.r + 0.2, 1.9, 18), std(0xa58a63), H.x, H.z, 0.9);
  for (let i = 0; i < 130; i++) { const a = rng() * 6.283, r = 45 + rng() * 190, x = Math.cos(a) * r, z = Math.sin(a) * r; if (ctx.waterAt(x, z) != null) continue; add(trunkG, trunk, x, z, 1.1); const c = add(crownG, leaf, x, z, 3.1); c.scale.set(1, 0.75, 1).multiplyScalar(0.8 + rng() * 0.6); }
  for (const [x, z] of [[-4, 20], [0, 17], [-104, 128], [-98, 122], [12, 108], [60, 80]]) add(man, skin, x, z, 0.85);
  const fire = add(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 3.2, 0.7) }), L.HEARTH.x, L.HEARTH.z, 0.35), pl = new THREE.PointLight(0xff8a3c, 60, 22, 2); pl.position.copy(fire.position).y += 0.8; scene.add(pl);
  const none = { hurt: 0, cold: 0, heat: 0, sleep: 0, vision: 0, aim: 0 };
  return { pre(o) { ctx.post?.set({ ...none, ...o }); }, update(dt) { const day = ctx.env.sunDir.y > 0.1; pl.intensity = day ? 0 : 60; ctx.post?.fx && 0; ctx.atmosphere?.update(dt, ctx); } }; // the stand-in sky overwrites uFogColor, so run the atmosphere once more
}
