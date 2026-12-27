// Terrain demo: water stand-in plus a 1.75 m scale figure. Use with --with src/world/terrain.js:createTerrain
import * as L from '../../src/world/layout.js';
export function setup(ctx, { THREE, scene }) {
  const lake = new THREE.Mesh(new THREE.CircleGeometry(70, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x24414a, roughness: 0.15 })); lake.position.set(L.LAKE.x, L.LAKE.level, L.LAKE.z); if (!window.__opts.noLake) scene.add(lake); // pass --opts '{"noLake":true}' together with the real water module, else the two planes z-fight
  const fig = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.31, 6, 12), new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.9 })); fig.castShadow = true; scene.add(fig);
  return { pre(p) { if (p.fig) fig.position.set(p.fig[0], ctx.heightAt(p.fig[0], p.fig[1]) + 0.875, p.fig[1]); fig.visible = !!p.fig; }, update() {} };
}
