// Demo for the props module. views may carry "pre": {fire, torch, sheet, bow, items, hide}
import { createFires, createTorchFlame } from '../../src/props/fire.js';
import { createDressing } from '../../src/props/dressing.js';
import { Interactions } from '../../src/core/interact.js';
import { itemMesh } from '../../src/props/items.js';
import { itemIconURL } from '../../src/props/icons.js';
import { ITEM_IDS } from '../../src/data/items.js';
import { HEARTH, HOUSES } from '../../src/world/layout.js';
export async function setup(ctx, { THREE, scene, camera }) {
  let fires = createFires(ctx), H = HEARTH, y = ctx.heightAt(H.x, H.z); let F = {}; F.big = fires.add({ id: 'hearth', x: H.x, y, z: H.z, size: 1.1, kind: 'hearth' });
  F.small = fires.add({ id: 'brazier', x: H.x + 5, y: ctx.heightAt(H.x + 5, H.z - 2), z: H.z - 2, size: 0.35, kind: 'brazier' }); F.mid = fires.add({ id: 'mid', x: H.x - 5, y: ctx.heightAt(H.x - 5, H.z), z: H.z, size: 0.6, kind: 'enclosure' });
  for (const h of HOUSES) F[h.id] = fires.add({ id: 'f-' + h.id, x: h.x, y: ctx.heightAt(h.x, h.z), z: h.z, size: 0.45, kind: 'house' }); for (const k in F) F[k].setFuel(0.9).setLit(true);
  let torch = itemMesh('torch'), flame = createTorchFlame(ctx); flame.position.y = torch.userData.flameY; torch.add(flame); torch.visible = false; scene.add(torch);
  let dressing = createDressing(ctx);
  const show = new THREE.Group(); scene.add(show); const sheet = new THREE.Group(), back = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshStandardMaterial({ color: 0x8d8270, roughness: 1 })); scene.add(sheet); sheet.visible = false; back.receiveShadow = true; let bow;
  window.__props = { fires, dressing, F, ctx, itemMesh, itemIconURL };
  /** same steps as main.js disposeWorld() + a new world: shared item geometry and materials must come back */
  function again() { const old = ctx.scene.children.slice(); for (const o of old) { if (o === back || o === sheet || o === show || /Light/.test(o.type) || o.name === '' && o.material?.vertexColors) continue; o.traverse((c) => { c.geometry?.dispose?.(); c.material?.dispose?.(); }); scene.remove(o); }
    for (const o of old) if (/^(fireLight|torchLight)/.test(o.name)) scene.remove(o); const c2 = Object.assign({}, ctx, { colliders: [], interact: new Interactions() }); c2.playerPos = ctx.playerPos; fires = createFires(c2); F = { big: fires.add({ id: 'hearth', x: H.x, y, z: H.z, size: 1.1, kind: 'hearth' }) }; F.big.setFuel(0.9).setLit(true); torch = itemMesh('torch'); flame = createTorchFlame(c2); flame.position.y = torch.userData.flameY; torch.add(flame); scene.add(torch); dressing = createDressing(c2); window.__props = { fires, dressing, F, ctx: c2, itemMesh }; }
  return {
    pre(p) {
      if (p.again) again();
      if (p.fire) for (const k in p.fire) for (const f of k === 'all' ? Object.values(F) : [F[k]]) { const [lit, fuel] = p.fire[k]; f.setLit(lit).setFuel(fuel); f.level = lit ? Math.sqrt(fuel) * 0.5 + 0.5 : 0; f.heat = lit ? 1 : fuel > 0 ? 0.62 : 0; }
      if (p.torch) { torch.visible = true; torch.position.set(p.torch[0], ctx.heightAt(p.torch[0], p.torch[2]) + p.torch[1], p.torch[2]); torch.rotation.z = p.torch[3] || 0; } else torch.visible = false;
      show.clear(); for (const o of p.items || []) { const m = itemMesh(o.id); m.position.set(o.p[0], 150 + o.p[1], o.p[2]); m.rotation.set(...(o.r || [0, 0, 0])); m.scale.setScalar(o.s || 1); if (o.draw != null) m.userData.setDraw(o.draw); show.add(m); } if (p.items) { show.add(back); back.position.set(0, 150, -0.9); }
      sheet.visible = false; if (p.sheet) { // contact sheet floating above the plain, camera set here
        sheet.clear(); sheet.visible = true; const ids = p.sheet.ids || ITEM_IDS, cols = p.sheet.cols || 9, cell = 1, X = 0, Y = 150, Z = 0; sheet.add(back); back.position.set(X, Y - 0.0, Z - 0.62);
        ids.forEach((id, i) => { const m = itemMesh(id), b = m.geometry.boundingBox, c = b.getCenter(new THREE.Vector3()), s = 0.74 / Math.max(b.max.x - b.min.x, (b.max.y - b.min.y) * 0.95, (b.max.z - b.min.z) * 0.9), g = new THREE.Group(); m.position.copy(c).multiplyScalar(-1); g.add(m); g.scale.setScalar(s); g.position.set(X + (i % cols - (cols - 1) / 2) * cell, Y - (Math.floor(i / cols) - (Math.ceil(ids.length / cols) - 1) / 2) * cell, Z); g.rotation.set(p.sheet.tilt ?? 0.45, p.sheet.turn ?? 0.5, p.sheet.roll ?? 0); if (id === 'bow') m.userData.setDraw(p.sheet.draw || 0); sheet.add(g); });
        const rows = Math.ceil(ids.length / cols), d = Math.max(rows / 2 / Math.tan(camera.fov * Math.PI / 360), cols / 2 / camera.aspect / Math.tan(camera.fov * Math.PI / 360)) + 0.6; camera.position.set(X, Y, Z + d); camera.lookAt(X, Y, Z); ctx.focus = new THREE.Vector3(X, Y, Z); ctx.playerPos.set(X, Y, Z); }
    },
    update(dt) { fires.update(dt, ctx); if (torch.visible) flame.update(dt, ctx); dressing?.update(dt, ctx); },
  };
}
