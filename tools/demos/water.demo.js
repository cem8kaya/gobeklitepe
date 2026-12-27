import { Interactions } from '../../src/core/interact.js';
import { createWater } from '../../src/world/water.js';
import { SEASONS } from '../../src/data/seasons.js';
export function setup(ctx, { THREE, scene }) {
  let w = createWater(ctx), s = null;
  // a few posts at the shore: something for the planar reflection to show
  const m = new THREE.MeshStandardMaterial({ color: 0x6b5a41, roughness: 1 }); for (const [x, z, h] of [[-104, 129, 5], [-101, 126, 6], [-108, 170, 4]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, h, 8), m); o.position.set(x, ctx.heightAt(x, z) + h / 2, z); scene.add(o); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), new THREE.MeshStandardMaterial({ color: 0x46502a, roughness: 1 })); c.position.set(x, ctx.heightAt(x, z) + h, z); scene.add(c); }
  return { pre(p) { if (p.rebuild) { w.dispose(); w = createWater({ ...ctx, colliders: [], interact: new Interactions() }); s = null; } if (p.level != null) { s = ctx.env.season; w.setLevel(p.level); } }, update(dt) { if (ctx.env.season !== s) { s = ctx.env.season; w.setLevel(SEASONS[s].water); } w.update(dt); } };
}
