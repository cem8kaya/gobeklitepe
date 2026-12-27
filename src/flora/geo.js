// Small mesh builder. All static flora geometry shares one vertex layout so it can live in two BatchedMeshes:
// position, normal, uv (inside the atlas cell, or metres on bark), aData (flex, card id, ao, cell | bark type), aCol (rgb multiplier, a = 1: takes the season tint)
// flex -1 = lies on the ground and follows it. card id 0..1: seasonal card, takes part in the cross-fade; 2: painted colours only; 3..4: remains of a picked plant (season tint, no cue)
import * as THREE from 'three';
import { CELL_ID } from './atlas.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.d = []; this.c = []; this.i = []; }
  get tris() { return this.i.length / 3; }
  v(x, y, z, nx, ny, nz, u, v, flex, rnd, ao, cell, col, tint = 1) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.d.push(flex, rnd, ao, cell); if (col) this.c.push(Math.min(255, col[0] * 255), Math.min(255, col[1] * 255), Math.min(255, col[2] * 255), tint * 255); else this.c.push(255, 255, 255, tint * 255); return this.p.length / 3 - 1; }
  /** a card growing from `base` along `dir`. o: {w, l, side, cell, rnd, fold, flex(y) , ao, normal(v)->Vector3, uv:[u0,v0,u1,v1], col, tint} */
  card(base, dir, o) {
    const s = o.side, nrm = V().crossVectors(s, dir).normalize(), cols = o.fold ? [-0.5, 0, 0.5] : [-0.5, 0.5], uv = o.uv || [0, 0, 1, 1], P = V(), cell = CELL_ID[o.cell], k0 = this.p.length / 3;
    for (const t of [0, 1]) for (const c of cols) { P.copy(base).addScaledVector(dir, o.l * t).addScaledVector(s, o.w * c).addScaledVector(nrm, o.fold ? Math.abs(c) * o.w * o.fold : 0); if (o.droop && t) P.y -= o.droop * o.l; const n = o.normal ? o.normal(P, nrm) : nrm; this.v(P.x, P.y, P.z, n.x, n.y, n.z, uv[0] + (uv[2] - uv[0]) * (c + 0.5), uv[1] + (uv[3] - uv[1]) * t, o.flex ? o.flex(P, t) : 0, o.rnd, o.ao ? o.ao(P, t) : 1, cell, o.col, o.tint ?? 1); }
    const w = cols.length; for (let c = 0; c < w - 1; c++) { const a = k0 + c, b = a + 1, d = a + w, e = d + 1; this.i.push(a, b, d, b, e, d); }
  }
  /** ribbon through points (stems, straws): width tapers w0 -> w1; two crossed ribbons when cross = true */
  ribbon(pts, w0, w1, o) {
    const n = pts.length, cell = CELL_ID[o.cell || 'solid'], T = V(), S = V(), N = V();
    for (const yaw of o.cross ? [0, Math.PI / 2] : [0]) { const k0 = this.p.length / 3; const sx = Math.cos((o.yaw || 0) + yaw), sz = Math.sin((o.yaw || 0) + yaw);
      for (let i = 0; i < n; i++) { const t = i / (n - 1), w = w0 + (w1 - w0) * t, q = pts[i]; T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); S.set(sx, 0, sz).addScaledVector(T, -(sx * T.x + sz * T.z)).normalize(); N.crossVectors(S, T); N.y += 0.6; N.normalize();
        for (const s of [-1, 1]) this.v(q.x + S.x * w * s / 2, q.y + S.y * w * s / 2, q.z + S.z * w * s / 2, N.x, N.y, N.z, o.uvx ? 0.5 + s * o.uvx : 0.5, o.uvx ? t : 0.5, o.flex ? o.flex(q, t) : 0, o.rnd || 0, o.ao ? o.ao(q, t) : 1, cell, o.col, o.tint ?? 1); }
      for (let i = 0; i < n - 1; i++) { const a = k0 + i * 2; this.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  }
  /** tube along pts with radii; uv in metres (mirrored around the stem so there is no seam) */
  tube(pts, rad, segs, o) {
    const n = pts.length, k0 = this.p.length / 3, T = V(), A = V(), B = V(), N = V(); let len = o.v0 || 0; T.subVectors(pts[1], pts[0]).normalize(); A.set(Math.abs(T.y) > 0.9 ? 1 : 0, Math.abs(T.y) > 0.9 ? 0 : 1, 0); A.addScaledVector(T, -A.dot(T)).normalize();
    for (let i = 0; i < n; i++) { T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A); if (i) len += pts[i].distanceTo(pts[i - 1]);
      for (let j = 0; j <= segs; j++) { const a = j / segs * Math.PI * 2, r = rad[i] * (o.lobe ? o.lobe(a, pts[i], i / (n - 1)) : 1); N.copy(A).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); this.v(pts[i].x + N.x * r, pts[i].y + N.y * r, pts[i].z + N.z * r, N.x, N.y, N.z, Math.abs(a - Math.PI) * Math.max(rad[i], o.rMin || 0.02), len, o.flex ? o.flex(pts[i], i / (n - 1)) : 0, o.rnd || 0, o.ao ? o.ao(pts[i]) : 1, o.type, o.col, 0); } }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) { const a = k0 + i * (segs + 1) + j, b = a + segs + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); }
    for (const e of o.caps || []) { const i = e ? n - 1 : 0, s = e ? 1 : -1; T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize().multiplyScalar(s); const c0 = this.v(pts[i].x + T.x * rad[i] * 0.2, pts[i].y + T.y * rad[i] * 0.2, pts[i].z + T.z * rad[i] * 0.2, T.x, T.y, T.z, 0, 0, 0, 0, 1, 5, o.capCol, 0); const r0 = this.p.length / 3; for (let j = 0; j <= segs; j++) { const q = (k0 + i * (segs + 1) + j) * 3; this.v(this.p[q], this.p[q + 1], this.p[q + 2], T.x, T.y, T.z, 0.03, 0, 0, 0, 1, 5, o.capCol, 0); } for (let j = 0; j < segs; j++) e ? this.i.push(c0, r0 + j, r0 + j + 1) : this.i.push(c0, r0 + j + 1, r0 + j); }
  }
  /** a small nut or berry: two four-sided pyramids. It follows the ground */
  nut(x, y, z, yaw, r, l, col, rnd = 0.5) {
    const k = this.p.length / 3, c = Math.cos(yaw), s = Math.sin(yaw), W = CELL_ID.solid, P = [[c * l, 0, s * l], [-c * l, 0, -s * l], [0, r, 0], [-s * r, 0, c * r], [0, -r * 0.6, 0], [s * r, 0, -c * r]];
    for (const q of P) { const d = Math.hypot(...q) || 1; this.v(x + q[0], y + q[1], z + q[2], q[0] / d, q[1] / d, q[2] / d, 0.5, 0.5, -1, rnd, q[1] < 0 ? 0.6 : 1, W, col, 0); }
    for (const [e, f] of [[0, 1], [1, -1]]) for (let j = 0; j < 4; j++) { const a = k + 2 + j, b = k + 2 + (j + 1) % 4; f > 0 ? this.i.push(k + e, b, a) : this.i.push(k + e, a, b); }
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aData', new THREE.Float32BufferAttribute(this.d, 4)); g.setAttribute('aCol', new THREE.Uint8BufferAttribute(this.c, 4, true)); g.setIndex(this.i); return g; }
}
