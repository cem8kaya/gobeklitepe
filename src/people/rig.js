// Skeleton of a person: joint layout in a 1.70 m reference body, pose container, blending and the solver that turns
// a pose (hip/spine rotations + hand and foot goals) into bone matrices. No THREE.Bone objects: 13 people are cheap.
import * as THREE from 'three';
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'lids', 'clavL', 'armL', 'foreL', 'twL', 'handL', 'finAL', 'finBL', 'thumbL', 'clavR', 'armR', 'foreR', 'twR', 'handR', 'finAR', 'finBR', 'thumbR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR'];
export const BI = Object.fromEntries(BONES.map((n, i) => [n, i])); export const NB = BONES.length;
export const ARM_A = 40 * Math.PI / 180, AD = [Math.sin(ARM_A), -Math.cos(ARM_A)];   // bind arm direction (x outward, y)
export const LEN = { upper: 0.285, fore: 0.245, thigh: 0.425, shin: 0.400 };
export const HIP_Y = 0.92;
/** bind joint positions. s = +1 left (+X), -1 right */
export function makeRig({ shX = 0.178, hipX = 0.088 } = {}) {
  const J = new Float32Array(NB * 3), set = (n, x, y, z) => { const i = BI[n] * 3; J[i] = x; J[i + 1] = y; J[i + 2] = z; };
  set('hips', 0, HIP_Y, 0); set('spine', 0, 1.03, -0.012); set('chest', 0, 1.20, -0.022); set('neck', 0, 1.445, -0.022); set('head', 0, 1.522, 0.004); set('lids', 0, 1.594, 0.0668);
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const S = [shX * s, 1.385, -0.02], at = (d, dz = 0) => [S[0] + AD[0] * d * s, S[1] + AD[1] * d, S[2] + dz], e = LEN.upper, w = e + LEN.fore;
    set('clav' + k, 0.03 * s, 1.40, -0.005); set('arm' + k, ...S); set('fore' + k, ...at(e)); set('tw' + k, ...at(e + 0.12)); set('hand' + k, ...at(w)); set('finA' + k, ...at(w + 0.086)); set('finB' + k, ...at(w + 0.126)); set('thumb' + k, ...at(w + 0.028, 0.022));
    set('thigh' + k, hipX * s, 0.90, 0); set('shin' + k, (hipX + 0.004) * s, 0.475, 0.004); set('foot' + k, (hipX + 0.007) * s, 0.075, -0.012); set('toe' + k, (hipX + 0.014) * s, 0.018, 0.118);
  }
  return { J, shX, hipX };
}
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
export const newPose = () => ({ hp: V(), hq: Q(), sq: Q(), cq: Q(), nq: Q(), dq: Q(), lids: 0, sway: 0,
  arm: [0, 1].map(() => ({ t: V(), e: V(), f: V(), g: V(), w: 0, curl: 0.25, thumb: 0.2, root: 0 })),   // t wrist goal, e elbow pole, f finger dir, g thumb dir, w = use f/g
  leg: [0, 1].map(() => ({ t: V(), k: V(), yaw: 0, pitch: 0, roll: 0, toe: 0, g: 1 })) });              // t ankle goal, k knee pole, g = follow the ground
const lp = (a, b, t) => a + (b - a) * t;
const _mix = Q();
export function blendPose(o, a, b, wLow, wUp) { // o = mix(a, b); lower body weight, upper body weight
  o.hp.lerpVectors(a.hp, b.hp, wLow); _mix.copy(a.hq).slerp(b.hq, wLow); o.hq.copy(_mix); _mix.copy(a.sq).slerp(b.sq, (wLow + wUp) * 0.5); o.sq.copy(_mix); _mix.copy(a.cq).slerp(b.cq, wUp); o.cq.copy(_mix); _mix.copy(a.nq).slerp(b.nq, wUp); o.nq.copy(_mix); _mix.copy(a.dq).slerp(b.dq, wUp); o.dq.copy(_mix); o.lids = lp(a.lids, b.lids, wUp);
  for (let i = 0; i < 2; i++) { const x = a.arm[i], y = b.arm[i], r = o.arm[i]; r.t.lerpVectors(x.t, y.t, wUp); r.e.lerpVectors(x.e, y.e, wUp); r.f.lerpVectors(x.f, y.f, wUp); r.g.lerpVectors(x.g, y.g, wUp); r.w = lp(x.w, y.w, wUp); r.curl = lp(x.curl, y.curl, wUp); r.thumb = lp(x.thumb, y.thumb, wUp);
    const p = a.leg[i], q = b.leg[i], s = o.leg[i]; s.t.lerpVectors(p.t, q.t, wLow); s.k.lerpVectors(p.k, q.k, wLow); s.yaw = lp(p.yaw, q.yaw, wLow); s.pitch = lp(p.pitch, q.pitch, wLow); s.roll = lp(p.roll, q.roll, wLow); s.toe = lp(p.toe, q.toe, wLow); s.g = lp(p.g, q.g, wLow); }
  return o;
}
export function copyPose(o, a) { return blendPose(o, a, a, 0, 0); }

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
/** rotation taking the orthonormal frame (a0, b0) to (a, b) (b only has to be non-parallel to a) */
function frameQuat(out, a0, b0, a, b) {
  v5.copy(a0).normalize(); v6.crossVectors(v5, b0).normalize(); v4.crossVectors(v6, v5); m1.makeBasis(v5, v4, v6);
  v5.copy(a).normalize(); v6.crossVectors(v5, b); if (v6.lengthSq() < 1e-8) v6.set(v5.z, 0, -v5.x + 1e-4); v6.normalize(); v4.crossVectors(v6, v5); m2.makeBasis(v5, v4, v6);
  m1.transpose(); m2.multiply(m1); return out.setFromRotationMatrix(m2);
}
export class Solver {
  constructor(rig) {
    this.rig = rig; this.q = Array.from({ length: NB }, Q); this.p = Array.from({ length: NB }, V); this.J = Array.from({ length: NB }, (_, i) => new THREE.Vector3().fromArray(rig.J, i * 3));
    this.D = [1, -1].map((s) => new THREE.Vector3(AD[0] * s, AD[1], 0)); this.scaleHead = 1;
    this.legD = [0, 1].map((i) => { const k = i ? 'R' : 'L'; return { th: this.J[BI['shin' + k]].clone().sub(this.J[BI['thigh' + k]]), sh: this.J[BI['foot' + k]].clone().sub(this.J[BI['shin' + k]]), Lt: 0, Ls: 0 }; }); for (const l of this.legD) { l.Lt = l.th.length(); l.Ls = l.sh.length(); }
    this.handQ = [Q(), Q()];
  }
  /** child bone rigidly following its parent, plus an optional local rotation */
  _follow(b, p, local) { const Pb = this.J[p], q = this.q[p]; this.p[b].copy(this.J[b]).sub(Pb).applyQuaternion(q).add(this.p[p]); this.q[b].copy(q); if (local) this.q[b].multiply(local); }
  torso(P) { const b = BI; this.p[b.hips].copy(P.hp); this.q[b.hips].copy(P.hq); this._follow(b.spine, b.hips, P.sq); this._follow(b.chest, b.spine, P.cq); }
  /** convert arm goals flagged root (root space) to chest space */
  toChest(P) { this.torso(P); const c = BI.chest; q4.copy(this.q[c]).invert(); for (const a of P.arm) { if (!a.root) continue; a.t.sub(this.p[c]).applyQuaternion(q4); a.e.applyQuaternion(q4); a.f.applyQuaternion(q4); a.g.applyQuaternion(q4); a.root = 0; } }
  solve(P, ground) { // ground(i, x, z) -> height offset of the terrain under foot i relative to the root
    const b = BI, p = this.p, q = this.q, J = this.J; let drop = 0, gL = 0, gR = 0;
    if (ground) { gL = ground(0, P.leg[0].t.x, P.leg[0].t.z) * P.leg[0].g; gR = ground(1, P.leg[1].t.x, P.leg[1].t.z) * P.leg[1].g; drop = Math.min(gL, gR); drop = drop < 0 ? drop * 0.9 : Math.min(gL, gR) * 0.5; }
    this.torso(P); if (drop) { p[b.hips].y += drop; p[b.spine].y += drop; p[b.chest].y += drop; }
    // head counter-blends happen in the pose; here only the chain
    this._follow(b.neck, b.chest, P.nq); this._follow(b.head, b.neck, P.dq); q1.setFromAxisAngle(X, P.lids * 0.62); this._follow(b.lids, b.head, q1);
    for (let i = 0; i < 2; i++) { const k = i ? 'R' : 'L', s = i ? -1 : 1, A = P.arm[i], cl = b['clav' + k], ar = b['arm' + k], fo = b['fore' + k], tw = b['tw' + k], ha = b['hand' + k], D = this.D[i];
      // --- arm: goal in chest space
      v1.copy(A.t).applyQuaternion(q[b.chest]).add(p[b.chest]); // wrist goal, root space
      const sx = J[ar].x - J[b.chest].x, sy = J[ar].y - J[b.chest].y, dy = A.t.y - sy, dz = A.t.z - (J[ar].z - J[b.chest].z), dx = A.t.x * s - sx * s, dl = Math.hypot(dx, dy, dz) || 1;
      const up = Math.max(0, dy / dl + 0.25), fw = Math.max(-0.3, dz / dl) * Math.min(1, dl / 0.45); eu.set(0, -s * fw * 0.30, s * up * 0.42, 'YXZ'); q1.setFromEuler(eu); this._follow(cl, b.chest, q1); this._follow(ar, cl);
      const Lu = LEN.upper, Lf = LEN.fore; v2.copy(v1).sub(p[ar]); let d = v2.length(); const dm = Math.min(Math.max(d, 0.13), (Lu + Lf) * 0.996); if (d < 1e-4) v2.set(0, -1, 0); else v2.multiplyScalar(1 / d); d = dm;
      const ca = (Lu * Lu + d * d - Lf * Lf) / (2 * Lu * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca)); v3.copy(A.e).applyQuaternion(q[b.chest]); v3.addScaledVector(v2, -v3.dot(v2)); if (v3.lengthSq() < 1e-6) v3.set(0, 0, -1).addScaledVector(v2, v2.z); v3.normalize();
      // elbow
      p[fo].copy(p[ar]).addScaledVector(v2, Lu * ca).addScaledVector(v3, Lu * sa); p[ha].copy(p[ar]).addScaledVector(v2, d);
      v1.copy(p[fo]).sub(p[ar]); const el = v3; // elbow direction (pole)
      q2.copy(q[ar]); v2.set(0, 0, -1); const pole = this._pole ??= V(); pole.copy(el); frameQuat(q[ar], D, v2, v1, pole);   // bind: elbow points back (-Z)
      const fd = this._fd ??= V(); fd.copy(p[ha]).sub(p[fo]); v2.set(0, 0, -1); frameQuat(q[fo], D, v2, fd, pole);
      // hand: follow the forearm or an explicit frame (finger dir f, thumb dir g)
      q1.copy(q[fo]); if (A.w > 0.001) { v1.copy(A.f).applyQuaternion(q[b.chest]); const g = this._g ??= V(); g.copy(A.g).applyQuaternion(q[b.chest]); frameQuat(q2, D, Z, v1, g); if (q1.dot(q2) < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w); q1.slerp(q2, Math.min(1, A.w)); } q[ha].copy(q1);
      // forearm twist bone: half of the hand's roll about the forearm axis
      q3.copy(q[fo]).invert().multiply(q[ha]); let tw2 = 2 * Math.atan2(q3.x * D.x + q3.y * D.y + q3.z * D.z, q3.w); if (tw2 > Math.PI) tw2 -= 2 * Math.PI; if (tw2 < -Math.PI) tw2 += 2 * Math.PI; q2.setFromAxisAngle(D, tw2 * 0.5); this._follow(tw, fo, q2);
      // fingers curl about the axis perpendicular to finger dir and thumb dir
      v1.crossVectors(D, Z).multiplyScalar(s).normalize(); // palm normal in bind space (towards the body)
      v2.crossVectors(D, v1).normalize(); q1.setFromAxisAngle(v2, A.curl * 1.45); this._follow(b['finA' + k], ha, q1); q1.setFromAxisAngle(v2, A.curl * 1.75); this._follow(b['finB' + k], b['finA' + k], q1);
      q1.setFromAxisAngle(D, s * A.thumb * 0.9); q2.setFromAxisAngle(v2, A.thumb * 0.55); q1.multiply(q2); this._follow(b['thumb' + k], ha, q1);
      // --- leg
      const L = P.leg[i], g = i ? gR : gL, ld = this.legD[i], th = b['thigh' + k], sh = b['shin' + k], ft = b['foot' + k]; this._follow(th, b.hips); v1.copy(L.t); v1.y += g; v2.copy(v1).sub(p[th]); d = v2.length(); const mx = (ld.Lt + ld.Ls) * 0.998, dd = Math.min(Math.max(d, 0.16), mx); v2.multiplyScalar(1 / (d || 1));
      const cb = (ld.Lt * ld.Lt + dd * dd - ld.Ls * ld.Ls) / (2 * ld.Lt * dd), sb = Math.sqrt(Math.max(0, 1 - cb * cb)); v3.copy(L.k); v3.addScaledVector(v2, -v3.dot(v2)); if (v3.lengthSq() < 1e-6) v3.set(0, 0, 1); v3.normalize();
      p[sh].copy(p[th]).addScaledVector(v2, ld.Lt * cb).addScaledVector(v3, ld.Lt * sb); p[ft].copy(p[th]).addScaledVector(v2, dd); pole.copy(v3); v1.copy(p[sh]).sub(p[th]); frameQuat(q[th], ld.th, Z, v1, pole); v1.copy(p[ft]).sub(p[sh]); frameQuat(q[sh], ld.sh, Z, v1, pole);
      eu.set(L.pitch, L.yaw * s, L.roll * s, 'YXZ'); q[ft].setFromEuler(eu); q1.setFromAxisAngle(X, L.toe); this._follow(b['toe' + k], ft, q1);
    }
  }
  /** write 4x4 skin matrices (root space) */
  write(out) { for (let i = 0; i < NB; i++) { const q = this.q[i], p = this.p[i], j = this.J[i], o = i * 16, x = q.x, y = q.y, z = q.z, w = q.w, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    const a = 1 - (yy + zz), b = xy + wz, c = xz - wy, d = xy - wz, e = 1 - (xx + zz), f = yz + wx, g = xz + wy, h = yz - wx, k = 1 - (xx + yy);
    out[o] = a; out[o + 1] = b; out[o + 2] = c; out[o + 3] = 0; out[o + 4] = d; out[o + 5] = e; out[o + 6] = f; out[o + 7] = 0; out[o + 8] = g; out[o + 9] = h; out[o + 10] = k; out[o + 11] = 0;
    out[o + 12] = p.x - (a * j.x + d * j.y + g * j.z); out[o + 13] = p.y - (b * j.x + e * j.y + h * j.z); out[o + 14] = p.z - (c * j.x + f * j.y + k * j.z); out[o + 15] = 1; } }
}
/** Skeleton whose matrices are written by the solver (no Object3D bones to traverse) */
export class SoftSkeleton extends THREE.Skeleton { constructor() { super(Array.from({ length: NB }, () => new THREE.Bone())); } update() { if (this.boneTexture) this.boneTexture.needsUpdate = true; } }
