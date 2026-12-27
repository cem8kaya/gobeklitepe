// createFauna(ctx): glue between the simulation (ai.js), the skeletons (pose.js, birds.js) and the GPU (render.js). See docs/MODULLER.md, module 8.
import * as THREE from 'three';
import { FaunaSim } from './ai.js';
import { FaunaView } from './render.js';
import { SPEC } from './anatomy.js';
import { buildQuadruped, quadRig } from './quadruped.js';
import { prepRig, poseQuad, advance } from './pose.js';
import { BIRDS, buildBird, birdRig, poseBird } from './birds.js';
import { SmallLife } from './small.js';
import { SmallView, rockSites } from './smallview.js';
import { SnareView } from './snares.js';
import { inSettle } from './ai.js';
import { grassCover, flowerCover } from '../flora/place.js';
import { PLAY_RADIUS } from '../world/layout.js';
const DRAW = 230, LOD1 = { low: 34, medium: 52, high: 70 };
const TINTS = { aurochs: { cow: [2.0, 1.45, 1.15], young: [2.6, 1.8, 1.3] }, boar: { cow: [1.15, 1.08, 1.0], young: [1.5, 1.25, 0.95] }, gazelle: { cow: [1.03, 1.02, 1.0], young: [1.08, 1.03, 0.96] }, sheep: { cow: [1.12, 1.08, 1.04], young: [1.2, 1.12, 1.05] } }, SHINE = { leopard: 1, wolf: 1, fox: 0.9, gazelle: 0.45, sheep: 0.45, onager: 0.35, aurochs: 0.35, boar: 0.15, crane: 0, vulture: 0 };
const cache = new Map(); // plain vertex arrays and rigs, safe to share between game sessions
function model(sp) { let m = cache.get(sp); if (!m) { const S = SPEC[sp]; m = S ? { rig: prepRig(quadRig(S)), geos: [buildQuadruped(S, 0), buildQuadruped(S, 1)], pose: poseQuad } : { rig: birdRig(BIRDS[sp]), geos: [buildBird(BIRDS[sp], 0), buildBird(BIRDS[sp], 1)], pose: poseBird }; cache.set(sp, m); } return m; }

export async function createFauna(ctx) {
  const spot = (a) => 'carcass_' + a.id;
  const sim = new FaunaSim({ seed: ctx.seed, heightAt: ctx.heightAt, waterAt: ctx.waterAt, colliders: ctx.colliders || [], emit: (t, d) => ctx.emit?.(t, d),
    onCarcass: (a) => ctx.interact?.add({ id: spot(a), kind: 'carcass', x: a.x, z: a.z, y: a.y, r: a.species === 'aurochs' ? 2.9 : 2.1, pri: 0.4, data: { id: a.id, species: a.species } }), offCarcass: (a) => ctx.interact?.remove(spot(a)) });
  sim.env = ctx.env; const low = sim.eco = ctx.quality === 'low'; const view = new FaunaView(ctx, sim.animals.length), count = {}; for (const a of sim.animals) count[a.species] = (count[a.species] || 0) + 1;
  for (const sp in count) { view.add(sp, model(sp).geos, count[sp]); if (sim.animals.length > 20) await Promise.resolve(); }
  for (const a of sim.animals) { a.model = model(a.species); a.tint = a.young ? TINTS[a.species]?.young : a.male ? null : TINTS[a.species]?.cow; a.r = Math.max(1.2, a.model.rig.legLen * 1.9) * a.p.size; if (a.S.kind === 'bird') a.r = 1.6; a.tick = a.num % 3; }
  const ONE = [1, 1, 1], player = { x: 0, z: 0, fx: 0, fz: 1, moving: 'idle', crouch: false, torch: false, nearFire: false, threat: 0 }, cam = new THREE.Vector3(), fwd = new THREE.Vector3(); let px = ctx.playerPos.x, pz = ctx.playerPos.z;
  const lodAt = LOD1[ctx.quality] ?? 70, far = low ? 170 : DRAW, near1 = low ? 32 : 60, near2 = low ? 65 : 120, slow2 = low ? 3 : 2, slow3 = low ? 6 : 3;
  // small life: only seen and heard, never hunted
  const rocks = rockSites(ctx.scene, ctx.heightAt), steep = (x, z) => { const h = ctx.heightAt(x, z); return Math.abs(ctx.heightAt(x + 1.2, z) - h) + Math.abs(ctx.heightAt(x, z + 1.2) - h) > 1.5; };
  const small = new SmallLife({ seed: ctx.seed, quality: ctx.quality, heightAt: ctx.heightAt, bad: (x, z) => Math.hypot(x, z) > PLAY_RADIUS - 4 || inSettle(x, z, -8) || ctx.waterAt(x, z) != null || steep(x, z), cover: grassCover, flowers: flowerCover, sites: () => rocks.list, surface: rocks.surface, emit: (t, d) => ctx.emit?.(t, d) }), smallView = new SmallView(ctx, small), snares = new SnareView(ctx, smallView);
  view.group.dispose = () => { view.tex.dispose(); view.depth.dispose(); view.mat.dispose(); };

  function draw(dt) {
    const e = ctx.env; view.begin(); cam.setFromMatrixPosition(ctx.camera.matrixWorld); view.uni.uEyeShine.value = e.night * (player.torch ? 1.5 : player.nearFire ? 0.9 : 0.22);
    for (const a of sim.animals) { if (a.off || a.gone) continue; const p = a.p, dx = p.x - cam.x, dz = p.z - cam.z, d = Math.hypot(dx, dz, p.y - cam.y); if (d > far + (a.S.kind === 'bird' ? 60 : 0)) { a.shown = false; continue; } if (a.S.kind !== 'bird') advance(a.model.rig, p, dt); else p.phase = (p.phase + dt * p.v / (a.model.rig.S.stride * a.model.rig.legLen)) % 1;
      if (!view.visible(p.x, p.y + a.r * 0.45 + (p.air || 0), p.z, a.r + (d < 40 ? 5 : 1))) { a.shown = false; continue; }
      a.tick++; const lod = d > lodAt * (a.S.kind === 'bird' ? 0.8 : 1) ? 1 : 0, still = a.dead && p.die >= 1, every = still ? 40 : d < near1 ? 1 : d < near2 ? slow2 : slow3; if (!a.shown || a.tick % every === 0) { a.model.pose(a.model.rig, p, ctx.heightAt, view.data, view.bones(a.num)); a.shown = true; } const fade = Math.min(a.fade, smooth(far + (a.S.kind === 'bird' ? 60 : 0), far - 25, d)); view.put(a.species, lod, a.num, p.x, p.y, p.z, p.yaw, p.size, fade, p.seed, SHINE[a.species] ?? 0, a.tint || ONE); }
    view.end();
  }
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t; };
  return {
    animals: sim.animals, sim, view, small, smallView,
    /** live herds, rounded positions: [{species, x, z, n}] */
    herds: () => sim.herds(),
    /** on: animals within 90 m kick up a faint dust (in the cold: breath), so a clear mind notices them earlier */
    setSense(on) { smallView.sense = !!on; },
    update(dt) {
      const s = ctx.playerState || player, P = ctx.playerPos; player.x = P.x; player.z = P.z; player.moving = s.moving || 'idle'; player.crouch = !!s.crouch; player.torch = !!s.torch; player.nearFire = !!s.nearFire; player.threat = s.threat || 0;
      const mx = P.x - px, mz = P.z - pz; px = P.x; pz = P.z; ctx.camera.getWorldDirection(fwd); const fl = Math.hypot(fwd.x, fwd.z) || 1; if (mx * mx + mz * mz > 4e-4 * dt) { const l = Math.hypot(mx, mz); player.fx = mx / l; player.fz = mz / l; } else { player.fx = fwd.x / fl; player.fz = fwd.z / fl; }
      sim.update(dt, player, ctx.env); draw(dt); small.update(dt, player, ctx.env, ctx.fires); smallView.draw(dt, sim.animals);
    },
    /** drive hunt at the stone trap (KITE). startDrive -> {total, start: {x, z, yaw}} | null ; driveState -> {inside, total, over, left, x, z, dirX, dirZ, phase, player} | null (same object every call) ; endDrive({taken}) -> {taken, released}
     *  events: drive:start {total}, drive:in {inside, total, x, z}, drive:break {why: gap|fast|close|gate|leap, n, x, z}, drive:done {inside, total} */
    startDrive: (o) => sim.startDrive(o), driveState: () => sim.driveState(), endDrive: (o) => sim.endDrive(o), setBeaters: (list) => sim.setBeaters(list),
    /** state.snares: call after every change (cheap when nothing changed) */
    setSnares: (list) => snares.set(list),
    setAbundance: (k) => sim.setAbundance(k), noise: (x, z, r) => sim.noise(x, z, r), segmentHit: (ax, ay, az, bx, by, bz) => sim.segmentHit(ax, ay, az, bx, by, bz), damage: (a, n, fx, fz) => sim.damage(a, n, fx, fz), removeCarcass: (id) => sim.removeCarcass(id),
  };
}
