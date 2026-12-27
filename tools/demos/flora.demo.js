// Flora demo. Views may carry "pre": {abundance: {...}, all: 1, harvest: [x, z, r], node: 'einkorn', dist, h, lookH, az, tree: 'oak'}
import { createFlora } from '../../src/flora/flora.js';
import { SEASONS } from '../../src/data/seasons.js';
import { ZONES } from '../../src/world/layout.js';
export function setup(ctx, { camera }) {
  const t0 = performance.now(); let flora = createFlora(ctx); console.log('init ms', performance.now() - t0); window.__flora = flora; window.__initMs = Math.round(performance.now() - t0);
  let lastSeason = ctx.env.season;
  /** worst view of the flora alone: every zone, 8 directions, player camera. -> {calls, tris, at} for the main pass, plus the shadow pass of that view */
  window.__measure = (o = {}) => {
    const { THREE, renderer, scene } = ctx, rt = new THREE.WebGLRenderTarget(64, 36, { type: THREE.HalfFloatType }), hidden = [], P = [[0, 0], [-4, 20], [-60, -60], [90, 0], [60, 120], [-130, 95], [0, 118]], cam = camera, f0 = cam.fov; cam.fov = 58; cam.updateProjectionMatrix();
    for (const k in ZONES) if (k !== 'herbs') for (const Z of ZONES[k]) P.push([Z.x, Z.z], [Z.x * (1 - Z.r * 0.8 / Math.hypot(Z.x, Z.z)), Z.z * (1 - Z.r * 0.8 / Math.hypot(Z.x, Z.z))]);
    scene.traverse((m) => { if ((m.isMesh || m.isPoints || m.isSprite) && m.visible && !m.name.startsWith('flora:')) { m.visible = false; hidden.push(m); } });
    const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false; const out = { q: ctx.quality, season: ctx.env.season, calls: 0, tris: 0, at: null, atCalls: null, sum: 0, n: 0 }, one = () => { renderer.info.reset(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); };
    const place = (x, z, a) => { ctx.playerPos.set(x, ctx.heightAt(x, z), z); const cx = x - Math.cos(a) * 4, cz = z - Math.sin(a) * 4; cam.position.set(cx, Math.max(ctx.heightAt(cx, cz) + 0.5, ctx.playerPos.y + 2.4), cz); cam.lookAt(x + Math.cos(a) * 6, ctx.playerPos.y + 0.8, z + Math.sin(a) * 6); cam.updateMatrixWorld(); for (let i = 0; i < (o.settle || 1); i++) flora.update(o.settle ? 0.5 : 0.016, ctx); };
    for (const [x, z] of P) for (let k = 0; k < (o.dirs || 6); k++) { const a = k / (o.dirs || 6) * 6.283; place(x, z, a); one(); const { calls, triangles } = renderer.info.render; out.sum += triangles; out.n++; if (calls > out.calls) { out.calls = calls; out.atCalls = [x | 0, z | 0, k]; } if (triangles > out.tris) { out.tris = triangles; out.at = [x | 0, z | 0, k]; out._a = [x, z, a]; } }
    out.mean = Math.round(out.sum / out.n); { place(...out._a); const F = scene.children.filter((m) => m.name.startsWith('flora:')), vis = F.map((m) => m.visible); out.by = {}; for (const name of new Set(F.map((m) => m.name))) { F.forEach((m, i) => { m.visible = vis[i] && m.name === name; }); one(); out.by[name.slice(6)] = [renderer.info.render.calls, renderer.info.render.triangles]; } F.forEach((m, i) => { m.visible = vis[i]; }); } delete out.sum; if (renderer.shadowMap.enabled) { place(...out._a); one(); const a = renderer.info.render.calls, b = renderer.info.render.triangles; renderer.shadowMap.autoUpdate = true; one(); out.shadowCalls = renderer.info.render.calls - a; out.shadowTris = renderer.info.render.triangles - b; }
    delete out._a; renderer.shadowMap.autoUpdate = au; for (const m of hidden) m.visible = true; rt.dispose(); cam.fov = f0; cam.updateProjectionMatrix(); return out;
  };
  return {
    update(dt) { if (ctx.env.season !== lastSeason) { lastSeason = ctx.env.season; flora.setAbundance(SEASONS[lastSeason].plants); } flora.update(dt, ctx); },
    pre(o) {
      if (ctx.env.season !== lastSeason) { lastSeason = ctx.env.season; flora.setAbundance(SEASONS[lastSeason].plants); }
      ctx.scene.traverse((m) => { if (m.name?.startsWith('flora:')) { m.userData.v0 ??= true; m.layers.mask = o.hide || (o.only && !new RegExp(o.only).test(m.name)) ? 0 : 1; } });
      if (o.rebuild) { flora.dispose(); for (let i = 0; i < 2; i++) { const c2 = { ...ctx, colliders: [], quality: i ? ctx.quality : 'low' }; const f2 = createFlora(c2); f2.update(0.1, c2); if (i) flora = window.__flora = f2; else f2.dispose(); } }
      if (o.abundance) flora.setAbundance(o.abundance);
      if (o.harvest) { const [x, z, r] = o.harvest; for (const n of flora.nodes) if (Math.hypot(n.x - x, n.z - z) < r) flora.harvest(n.id); }
      const T = o.node ? flora.nodes.filter((n) => n.plant === o.node && n.on)[o.i || 0] : o.tree ? flora.trees.filter((t) => t.sp === o.tree && !t.far)[o.i || 0] : null;
      if (o.cutit && T?.id) flora.harvest(T.id);
      if (T) { const a = o.az ?? 0.6, d = o.dist || 4, x = T.x + Math.cos(a) * d, z = T.z + Math.sin(a) * d; camera.position.set(x, ctx.heightAt(x, z) + (o.h ?? 1.6), z); camera.lookAt(T.x, T.y + (o.lookH ?? 0.5), T.z); const k = Math.min(1, 4 / d); ctx.playerPos.set(x + (T.x - x) * k, 0, z + (T.z - z) * k); ctx.playerPos.y = ctx.heightAt(ctx.playerPos.x, ctx.playerPos.z); if (o.ppx) ctx.playerPos.set(T.x, T.y, T.z); ctx.focus = o.shadowAt ? new ctx.THREE.Vector3(T.x, T.y, T.z) : ctx.playerPos; }
    },
  };
}
