// People at the drive hunt: beaters who wave switches behind the herd, later archers at the open gate. Movement rules: beat.js. Used by people.js.
import * as THREE from 'three';
import { itemMesh } from '../props/items.js';
import { fromKite, MOUTH } from '../fauna/drive.js';
import { BEAT, beatSlots, archerSlots, beatStep, pickBeaters } from './beat.js';
import { HUNT_EXIT } from './jobs.js';
import { clamp, lerp } from '../core/rng.js';
let gear = null; // a hazel switch, grip at the origin, and a strip of hide that hangs from its tip
const TIP = [-0.012, 0.92, 0.03];
function switchGeo() {
  if (gear) return gear; const V = (x, y, z) => new THREE.Vector3(x, y, z), stick = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -0.12, 0), V(0.006, 0.25, 0.004), V(0, 0.62, 0.012), V(...TIP)]), 9, 0.0085, 5), pos = [], nor = [], idx = [], N = 9;
  for (let i = 0; i <= N; i++) { const t = i / N, w = 0.008 + 0.018 * Math.sin(Math.min(1, t * 2.2) * Math.PI / 2) * (1 - 0.5 * t), a = 0.7 * Math.sin(t * 5), x = 0.025 * Math.sin(t * 4.5), z = 0.035 * Math.sin(t * 3.4), y = 0.01 - 0.46 * t; pos.push(x - w * Math.cos(a), y - (i % 2) * 0.012, z - w * Math.sin(a), x + w * Math.cos(a), y, z + w * Math.sin(a)); nor.push(-Math.sin(a), 0.25, Math.cos(a), -Math.sin(a), 0.25, Math.cos(a)); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); strip.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); strip.setIndex(idx); gear = { stick, strip }; return gear;
}
/** env: {ctx, villagers, nav, place(v,x,z,yaw), hide(v,on), dress(v)} */
export function createHunt({ ctx, villagers, nav, place, hide }) {
  const mat = new THREE.MeshStandardMaterial({ color: '#7b5a3a', roughness: 0.9 }), hideMat = new THREE.MeshStandardMaterial({ color: '#a98459', roughness: 0.95, side: THREE.DoubleSide }), Q = new THREE.Quaternion(), E = new THREE.Euler(), slots = [], out = [], P = { x: 0, z: 0 }; let crew = [], bodies = [], mode = null, t = 0; const start = fromKite(MOUTH + 32, 0), herd = { x: start.x, z: start.z };
  function hold(v, id) { const h = v.human; h.setTools(null); if (id === 'bow') { h.setHeld((v.bow ||= itemMesh('bow'))); h.held.userData.setDraw(0); h.arrowNocked = true; } else { if (!v.whip) { const g = switchGeo(), strip = new THREE.Mesh(g.strip, hideMat); v.whip = new THREE.Mesh(g.stick, mat); v.whip.castShadow = strip.castShadow = true; strip.position.set(...TIP); v.whip.add(strip); v.whip.userData = { id: 'switch', hand: 'R' }; } h.setHeld(v.whip); } }
  function aimAt() { return mode === 'archers' ? archerSlots(crew.length, slots) : beatSlots(crew.length, herd, Math.max(BEAT.r, BEAT.start - t * 1.6), t, slots); }
  const H = {
    get mode() { return mode; }, get crew() { return crew; },
    start(m, ids) {
      nav.sync(); const keep = mode && crew.length; if (!keep) { crew = pickBeaters(villagers, ids || [], (v) => (!v.job || v.job.phase === 'done') && !v.visitor && !v.leaving); } mode = m; t = 0; aimAt();
      // whoever stands farthest out on a side takes the outer place, so that nobody crosses the others
      crew.forEach((v, i) => { const s = slots[i]; v.hs = { i, t: i * 0.7, fast: false, step: 'come', shots: 0 }; if (!keep) { v.slot = null; v.busy = true; v.key = 'gather'; v.talkT = 0; v.follow = false; v.path = null; v.goal = null; hide(v, false); v.away = false; place(v, s.x, s.z, s.ry); v.human.lookFree(); } hold(v, m === 'archers' ? 'bow' : 'switch');
        const b = (v.beat ||= { x: v.pos.x, z: v.pos.z, yaw: v.yaw, speed: 0 }); if (keep && Math.hypot(b.x - s.x, b.z - s.z) > 46) { const q = fromKite(26 + i * 2.2, (i % 2 ? 1 : -1) * (2 + i * 0.6)); place(v, q.x, q.z, s.ry); b.x = q.x; b.z = q.z; b.yaw = s.ry; b.speed = 0; } else { b.x = v.pos.x; b.z = v.pos.z; b.yaw = v.yaw; } });
      bodies = crew.map((v) => v.beat);
    },
    /** herd position each frame; {over: true} sends the beaters to the gate */
    herd(d) { if (!d) return; if (Number.isFinite(d.x + d.z)) { herd.x = d.x; herd.z = d.z; } if (d.over && mode === 'beat') H.start('archers'); },
    stop() { if (!mode) return; mode = null; const p = ctx.playerPos; crew.forEach((v, i) => { v.human.setHeld(null); v.human.aimPitch = 0; v.human.lookFree(); v.beat = v.hs = null; v.busy = !!v.job; v.key = ''; v.think = i * 0.05; if (Math.hypot(p.x - HUNT_EXIT.x, p.z - HUNT_EXIT.z) > 12) place(v, HUNT_EXIT.x + (i - 2) * 1.7, HUNT_EXIT.z + (i % 2) * 1.2, 0); }); crew = []; bodies = []; },
    positions() { for (let i = 0; i < bodies.length; i++) { const o = out[i] || (out[i] = { x: 0, z: 0 }); o.x = bodies[i].x; o.z = bodies[i].z; } out.length = bodies.length; return out; },
    tick(dt) { if (mode) { t += dt; aimAt(); } },
    /** moves one of them and chooses the pose. -> {anim, speed} */
    step(v, dt) {
      const b = v.beat, S = v.hs, h = v.human, s = slots[S.i], pp = ctx.playerPos; beatStep(b, s, bodies, pp, dt, mode === 'archers' ? 4.6 : BEAT.trot, mode === 'archers' ? 1.05 : BEAT.apart); P.x = b.x; P.z = b.z; nav.world.resolve(P, 0.3); b.x = P.x; b.z = P.z; v.pos.x = b.x; v.pos.z = b.z; v.yaw = b.yaw; v.speed = b.speed; S.fast = b.speed > (S.fast ? 2.2 : 2.7); S.t += dt;
      const moving = b.speed > 0.3, R = (S.r ||= { anim: 'idle', speed: 0 }); R.speed = b.speed;
      if (mode === 'beat') { const w = v.whip.children[0], a = t * 6.1 + h.seed; w.quaternion.copy(h.sockets.handR.quaternion).invert().multiply(Q.setFromEuler(E.set(-0.55 * Math.cos(a) + b.speed * 0.12, a * 0.1, 0.6 * Math.cos(a * 1.0 + 0.8)))); // hangs from the tip, swings behind the stroke
        h.lookAt(herd.x, ctx.heightAt(herd.x, herd.z) + 0.7, herd.z); R.anim = moving ? (S.fast ? 'run' : 'walk') : 'beat'; if (moving && !h.once) h.play('beat', 2.6 + ((v.i * 7 + S.shots++) % 5) * 0.5); return R; }
      const there = !moving && Math.hypot(b.x - s.x, b.z - s.z) < 1.3, U = h.held?.userData, seed = (v.i * 0.37) % 1; if (!there || !U?.setDraw) { S.step = 'come'; S.t = -seed * 0.8; U?.setDraw?.(0); h.arrowNocked = true; R.anim = moving ? (S.fast ? 'run' : 'walk') : 'idle'; return R; }
      if (S.step === 'come') { S.step = 'rest'; h.lookFree(); } R.anim = 'aim'; h.aimPitch = -0.11 - seed * 0.05;
      if (S.step === 'rest') { R.anim = S.t < 0.2 + seed ? 'idle' : 'aim'; if (S.t > 0.7 + seed) { S.step = 'draw'; S.t = 0; h.arrowNocked = true; } } else if (S.step === 'draw') { U.setDraw(clamp(S.t / 0.95)); if (S.t > 1.5 + seed * 0.9) { S.step = 'loose'; S.t = 0; h.play('shoot', 0.5); ctx.emit?.('people:shoot', { npc: v.id, x: b.x, z: b.z }); } }
      else { U.setDraw(lerp(1, 0, clamp(S.t / 0.05))); h.arrowNocked = false; if (S.t > 1.1) { S.step = 'rest'; S.t = 0; } } return R;
    },
    dispose() { mat.dispose(); hideMat.dispose(); for (const v of villagers) v.bow?.geometry.dispose(); },
  };
  return H;
}
