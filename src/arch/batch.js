// Geometry accumulator + the masonry / timber primitives used by every building.
// One Batch becomes one draw call. All geometry is world space unless a frame is given.
import * as THREE from 'three';
import { mulberry32, noise2, clamp, lerp, smoothstep } from '../core/rng.js';

const grow = (a, n) => { const b = new a.constructor(Math.max(n, a.length * 2)); b.set(a); return b; };
const TAU = Math.PI * 2;

export class Batch {
  /** rel: also write relief attributes (aR = u, v, layer; aT = tangent) */
  constructor({ rel = false, n = 4096 } = {}) {
    this.nv = 0; this.ni = 0; this.rel = rel;
    this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); this.UV = new Float32Array(n * 2);
    this.C = new Uint8Array(n * 4); this.S = new Uint8Array(n * 4); this.I = new Uint32Array(n * 3);
    if (rel) { this.R = new Float32Array(n * 3); this.T = new Float32Array(n * 3); }
    // current vertex state
    this.c = [0.6, 0.55, 0.46]; this.earth = 0; this.seed = 0; this.ao = 1; this.dress = 0; this.foot = 0; this.open = 1; this.kind = 0; this.fade = 0;
    this.layer = -1; this.t = [1, 0, 0];
  }
  set(o) { Object.assign(this, o); return this; }
  /** ao: optional per-vertex multiplier */
  v(x, y, z, nx, ny, nz, ao = 1, u = 0, w = 0, ru = 0, rv = 0) {
    const i = this.nv++; if (i * 3 + 3 > this.P.length) { this.P = grow(this.P, 0); this.N = grow(this.N, 0); this.UV = grow(this.UV, 0); this.C = grow(this.C, 0); this.S = grow(this.S, 0); if (this.rel) { this.R = grow(this.R, 0); this.T = grow(this.T, 0); } }
    const l = 1 / (Math.hypot(nx, ny, nz) || 1), a = i * 3, b = i * 4;
    this.P[a] = x; this.P[a + 1] = y; this.P[a + 2] = z; this.N[a] = nx * l; this.N[a + 1] = ny * l; this.N[a + 2] = nz * l; this.UV[i * 2] = u; this.UV[i * 2 + 1] = w;
    // colour is stored as sqrt(linear) for 8 bit precision; alpha = earthiness (stone) / kind (organic)
    const c = this.c; this.C[b] = Math.sqrt(clamp(c[0])) * 255; this.C[b + 1] = Math.sqrt(clamp(c[1])) * 255; this.C[b + 2] = Math.sqrt(clamp(c[2])) * 255; this.C[b + 3] = clamp(this.earth) * 255;
    // aS: seed, ao, dressed | kind, foot dirt (0..0.5) + open sky flag (0.5)
    this.S[b] = this.seed * 255; this.S[b + 1] = clamp(this.ao * ao) * 255; this.S[b + 2] = clamp(this.dress) * 255; this.S[b + 3] = Math.round(clamp(this.foot) * 120) + (this.open ? 128 : 0);
    if (this.rel) { this.R[a] = ru; this.R[a + 1] = rv; this.R[a + 2] = this.layer; this.T[a] = this.t[0]; this.T[a + 1] = this.t[1]; this.T[a + 2] = this.t[2]; }
    return i;
  }
  tri(a, b, c) { if (this.ni + 3 > this.I.length) this.I = grow(this.I, 0); this.I[this.ni++] = a; this.I[this.ni++] = b; this.I[this.ni++] = c; }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  get tris() { return this.ni / 3; }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.nv, A = (a, k, norm = false) => new THREE.BufferAttribute(a.slice(0, n * k), k, norm);
    g.setAttribute('position', A(this.P, 3)); g.setAttribute('normal', A(this.N, 3)); g.setAttribute('uv', A(this.UV, 2)); g.setAttribute('aCol', A(this.C, 4, true)); g.setAttribute('aS', A(this.S, 4, true));
    if (this.rel) { g.setAttribute('aR', A(this.R, 3)); g.setAttribute('aT', A(this.T, 3)); }
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? this.I.slice(0, this.ni) : Uint16Array.from(this.I.subarray(0, this.ni)), 1)); g.computeBoundingSphere(); return g;
  }
  mesh(mat, { cast = true, receive = true, name = '' } = {}) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = cast; m.receiveShadow = receive; m.name = name; m.matrixAutoUpdate = false; return m; }
  /** recompute smooth normals for the vertex range [v0, nv) using triangles [i0, ni); vertices are welded by position */
  smooth(v0, i0, crease = 0) {
    const P = this.P, N = this.N, I = this.I, acc = new Map(), key = (i) => ((Math.round(P[i * 3] * 500) + 131072) * 32768 + Math.round(P[i * 3 + 1] * 500) + 16384) * 262144 + Math.round(P[i * 3 + 2] * 500) + 131072, keys = [];
    for (let i = v0; i < this.nv; i++) { const k = key(i); keys.push(k); if (!acc.has(k)) acc.set(k, [0, 0, 0]); }
    for (let k = i0; k < this.ni; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const q of [I[k], I[k + 1], I[k + 2]]) { const h = acc.get(keys[q - v0]); h[0] += nx; h[1] += ny; h[2] += nz; } }
    for (let i = v0; i < this.nv; i++) { const h = acc.get(keys[i - v0]), l = Math.hypot(h[0], h[1], h[2]) || 1; const w = 1 - crease; N[i * 3] = N[i * 3] * crease + h[0] / l * w; N[i * 3 + 1] = N[i * 3 + 1] * crease + h[1] / l * w; N[i * 3 + 2] = N[i * 3 + 2] * crease + h[2] / l * w; const m = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= m; N[i * 3 + 1] /= m; N[i * 3 + 2] /= m; }
  }
}

// ---------- stone palette (linear) ----------
/** weathered limestone tone; warm 0..1 pushes to honey/ochre, dark darkens */
export function limestone(rng, { warm = 0.5, fresh = 0, dark = 0 } = {}) {
  const w = clamp(warm + (rng() - 0.5) * 0.9), k = (0.84 + rng() * 0.3) * (1 - dark * 0.4), g = [0.44, 0.415, 0.365], h = [0.52, 0.435, 0.30], f = [0.66, 0.61, 0.52];
  return [0, 1, 2].map((i) => lerp(lerp(g[i], h[i], w), f[i], fresh) * k);
}
export const EARTH = [0.265, 0.20, 0.128], MUD = [0.36, 0.265, 0.165];

// ---------- dry-stone wall face ----------
/**
 * Lays irregular courses of stones on a vertical face.
 * frame(s) -> [x, z, nx, nz] (point on the face at arc length s and its outward normal); s must run so that tangent x up = normal
 * y0(s), y1(s): foot and top height. o: {maxH (fixed height for laying out the courses: a rising wall keeps its lower stones), len, ch, sl, batter, rng, tone, pts, jut, skip(s,y), ao(y,s), foot(y,s)}
 */
export function wallFace(B, frame, y0, y1, o) {
  const { len, ch = 0.16, sl = 0.34, batter = 0.05, rng, pts = 8, jut = 0.03, gap = 0.0045, seed = 1 } = o, tone = o.tone || {};
  let maxH = o.maxH || 0; if (!maxH) for (let i = 0; i <= 24; i++) maxH = Math.max(maxH, y1(len * i / 24) - y0(len * i / 24));
  const cum = [0]; while (cum[cum.length - 1] < maxH + 0.1) cum.push(cum[cum.length - 1] + ch * (0.62 + 0.8 * rng() + (rng() < 0.14 ? 0.45 : 0)));
  const Y = (k, s) => y0(s) + cum[k] + (k ? 0.42 * ch * noise2(s * 0.75, k * 7.3 + seed, seed) + 0.16 * ch * noise2(s * 2.6, k * 3.1, seed + 3) : 0);
  let blocked = [];
  for (let k = 0; k < cum.length - 1; k++) {
    const next = []; let s = -rng() * sl * 0.5; const h = cum[k + 1] - cum[k];
    while (s < len) {
      let w = sl * (0.45 + 1.15 * rng()) * (h > ch * 1.2 ? 1.25 : 1); if (rng() < 0.12) w *= 0.45; let s0 = Math.max(0, s), s1 = Math.min(len, s + w); s += w; if (s1 - s0 < 0.04) continue;
      const hit = blocked.find((b) => s1 > b[0] + 0.005 && s0 < b[1] - 0.005); if (hit) { if (hit[0] - s0 > 0.08) s1 = hit[0]; else { s = Math.max(s, hit[1]); s0 = hit[1]; s1 = Math.min(len, s0 + w * 0.6); if (s0 >= len - 0.04 || blocked.some((b) => b !== hit && s1 > b[0] + 0.005 && s0 < b[1])) continue; s = s1; } }
      const sm = (s0 + s1) / 2, top = y1(sm); let tall = false, yb = Y(k, sm); if (yb > top - 0.05) continue; if (o.skip && o.skip(sm, yb)) continue;
      if (k + 2 < cum.length && rng() < 0.11 && s1 - s0 > 0.2 && Y(k + 2, sm) < top + 0.02) { tall = true; next.push([s0, s1]); }
      const split = !tall && h > ch * 1.05 && rng() < 0.22 ? 0.35 + 0.3 * rng() : 0;
      const kt = tall ? k + 2 : k + 1, lim = (y, q) => Math.min(y, y1(q) + (rng() - 0.35) * 0.05);
      if (split) { faceStone(B, frame, (q) => Y(k, q), (q) => lerp(Y(k, q), Y(k + 1, q), split), s0, s1, lim, { rng, pts, jut, gap, batter, y0, tone, o }); faceStone(B, frame, (q) => lerp(Y(k, q), Y(k + 1, q), split), (q) => Y(k + 1, q), s0, s1, lim, { rng, pts, jut, gap, batter, y0, tone, o }); }
      else faceStone(B, frame, (q) => Y(k, q), (q) => Y(kt, q), s0, s1, lim, { rng, pts, jut, gap, batter, y0, tone, o });
    }
    blocked = next;
  }
}
const _o = [], _r1 = [], _r2 = [];
function faceStone(B, frame, yb, yt, s0, s1, lim, { rng, pts, jut, gap, batter, y0, tone, o }) {
  const g = gap * (0.6 + rng() * 1.2), a = s0 + g, b = s1 - g, m = (a + b) / 2, w = b - a; if (w < 0.03) return;
  const j = (k) => (rng() - 0.5) * k, cx = Math.min(w * 0.22, 0.034), P = _o; P.length = 0; const bot = (q) => yb(q) + g, top = (q) => lim(yt(q) - g, q);
  const c1 = cx * rng(), c2 = cx * rng(), c3 = cx * rng() * 1.3, c4 = cx * rng() * 1.3, H = top(m) - bot(m); if (H < 0.03) return; const cy = Math.min(H * 0.24, 0.034);
  if (pts === 8) { P.push([a + c1, bot(a) + cy * rng() * 0.5], [m + j(w * 0.4), bot(m) + rng() * 0.008], [b - c2, bot(b) + cy * rng() * 0.5], [b - rng() * 0.012, bot(b) + H * (0.35 + 0.3 * rng())], [b - c3, top(b) - cy * rng()], [m + j(w * 0.4), top(m) - rng() * 0.012], [a + c4, top(a) - cy * rng()], [a + rng() * 0.012, bot(a) + H * (0.35 + 0.3 * rng())]); }
  else P.push([a + c1 * 0.6, bot(a) + cy * rng() * 0.4], [b - c2 * 0.6, bot(b) + cy * rng() * 0.4], [b, bot(b) + H * (0.4 + 0.3 * rng())], [b - c3, top(b) - cy * rng() * 0.8], [a + c4, top(a) - cy * rng() * 0.8], [a, bot(a) + H * (0.4 + 0.3 * rng())]);
  const n = P.length; let mx = 0, my = 0; for (const p of P) { mx += p[0] / n; my += p[1] / n; }
  const f = frame(m), nx = f[2], nz = f[3], tx = nz, tz = -nx; // t x up = n
  const d0 = -0.012 + rng() * jut + (rng() < 0.1 ? jut * 0.6 : 0), ta = j(0.11), tb = j(0.13) + 0.03, bul = rng() * 0.014, bev = 0.010 + rng() * 0.016;
  B.c = limestone(rng, tone); B.seed = rng(); const base = y0(m); const aoY = o.ao ? o.ao(my, m) : 1; B.foot = o.foot ? o.foot(my, m) : clamp(1 - (my - base) / 0.45) * 0.8;
  const put = (s, y, d, n0, n1, n2, ao) => { const q = frame(s), D = d - batter * (y - base); return B.v(q[0] + q[2] * D, y, q[1] + q[3] * D, nx * n0 + tx * n1, n2, nz * n0 + tz * n1, ao * aoY); };
  for (let i = 0; i < n; i++) { const p = P[i], ox = p[0] - mx, oy = p[1] - my, l = Math.hypot(ox, oy) || 1, ux = ox / l, uy = oy / l, k = Math.max(0.35, 1 - bev / l * 1.1), d = d0 + ta * ox + tb * oy;
    _r1[i] = put(p[0], p[1], -0.075, 0.45, ux, uy, 0.3); _r2[i] = put(mx + ox * k, my + oy * k, d, 1, ux * 0.42 - ta, uy * 0.42 - tb, 0.96); }
  const c = put(mx, my, d0 + bul, 1, -ta, -tb, 1);
  for (let i = 0; i < n; i++) { const q = (i + 1) % n; B.quad(_r1[i], _r1[q], _r2[q], _r2[i]); B.tri(c, _r2[i], _r2[q]); }
}

/** plain backing surface of a wall (mud mortar core); also the shadow caster. closed top at y1 - drop */
export function wallCore(B, frame, y0, y1, { len, seg, batter = 0.05, inset = 0.035, ao }) {
  let p = null; for (let i = 0; i <= seg; i++) { const s = len * i / seg, f = frame(s), a = y0(s), b = y1(s) - 0.03, D0 = -inset, D1 = -inset - batter * (b - a); const q = [B.v(f[0] + f[2] * D0, a, f[1] + f[3] * D0, f[2], 0, f[3], (ao ? ao(a, s) : 1) * 0.75), B.v(f[0] + f[2] * D1, b, f[1] + f[3] * D1, f[2], 0, f[3], (ao ? ao(b, s) : 1) * 0.75)]; if (p) B.quad(p[0], q[0], q[1], p[1]); p = q; }
}

/** irregular bevelled stone block. axes: X, Y (up/face direction), Z unit vectors; size sx, sy, sz (full); origin = centre of the bottom face */
export function block(B, o, X, Y, Z, sx, sy, sz, { rng, bev = 0.02, pts = 8, irr = 0.16, bulge = 0.012, taper = 0.03, aoFoot = 0.45, bottom = false } = {}) {
  const n = pts, A = [], q = pts === 8 ? [[-1, -0.55], [-0.55, -1], [0.55, -1], [1, -0.55], [1, 0.55], [0.55, 1], [-0.55, 1], [-1, 0.55]] : [[-1, -0.7], [0, -1], [1, -0.7], [1, 0.7], [0, 1], [-1, 0.7]];
  const sq = 0.35 + rng() * 0.5; // squareness of the corners
  for (let i = 0; i < n; i++) { const u = q[i][0], v = q[i][1], e = pts === 8 ? lerp(1, 1.0, 1) : 1; const cu = Math.abs(u) < 1 ? Math.sign(u) * lerp(Math.abs(u), 0.96, sq) : u, cv = Math.abs(v) < 1 ? Math.sign(v) * lerp(Math.abs(v), 0.96, sq) : v; A.push([cu * sx * 0.5 * e * (1 - irr * rng()), cv * sz * 0.5 * e * (1 - irr * rng())]); }
  const tiltX = (rng() - 0.5) * 0.05, tiltZ = (rng() - 0.5) * 0.05, W = (a, b, c, i) => o[i] + X[i] * a + Y[i] * b + Z[i] * c;
  const put = (a, b, c, na, nb, nc, ao) => B.v(W(a, b, c, 0), W(a, b, c, 1), W(a, b, c, 2), X[0] * na + Y[0] * nb + Z[0] * nc, X[1] * na + Y[1] * nb + Z[1] * nc, X[2] * na + Y[2] * nb + Z[2] * nc, ao, a, c);
  const r0 = [], r1 = [], r2 = []; for (let i = 0; i < n; i++) { const [a, c] = A[i], l = Math.hypot(a, c) || 1, ua = a / l, uc = c / l, h = sy + tiltX * a + tiltZ * c, k = Math.max(0.3, 1 - bev * 1.4 / l);
    r0.push(put(a * (1 + taper), 0, c * (1 + taper), ua, 0, uc, aoFoot)); r1.push(put(a, h - bev, c, ua, 0.25, uc, 0.95)); r2.push(put(a * k, h, c * k, ua * 0.4, 1, uc * 0.4, 1)); }
  const c = put(0, sy + bulge, 0, 0, 1, 0, 1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; B.quad(r0[j], r0[i], r1[i], r1[j]); B.quad(r1[j], r1[i], r2[i], r2[j]); B.tri(c, r2[j], r2[i]); }
  if (bottom) { const d = put(0, 0, 0, 0, -1, 0, 0.4); const rb = A.map(([a, c]) => put(a * (1 + taper), 0, c * (1 + taper), 0, -1, 0, 0.4)); for (let i = 0; i < n; i++) B.tri(d, rb[i], rb[(i + 1) % n]); }
}
export const UP = [0, 1, 0];
/** yaw frame: X axis points along angle a (atan2(dz,dx) convention) */
export const yawAxes = (a) => [[Math.cos(a), 0, Math.sin(a)], UP, [-Math.sin(a), 0, Math.cos(a)]];

/** lumpy boulder (hearth stones, sitting stones): subdivided cube pushed to a superellipsoid + noise */
export function boulder(B, x, y, z, sx, sy, sz, yaw, rng, { n = 4, e = 3.2, rough = 0.09, flat = 0 } = {}) {
  const s = rng() * 100, c = Math.cos(yaw), d = Math.sin(yaw); B.seed = rng();
  cubeGrid(B, n, n, n, (u, v, w) => { const l = Math.pow(Math.abs(u) ** e + Math.abs(v) ** e + Math.abs(w) ** e, -1 / e), k = l * (1 + rough * (noise2(u * 1.7 + s, v * 1.7 + w * 2.3, 5) + 0.6 * noise2(u * 3.7 + s, w * 3.7 - v * 3.1, 8))); let a = u * k * sx * 0.5, b = v * k * sy * 0.5, q = w * k * sz * 0.5; if (flat) b = Math.min(b, sy * 0.5 * (1 - flat)); return [x + a * c - q * d, y + b + sy * 0.5, z + a * d + q * c]; }, (u, v) => (v < -0.6 ? 0.45 : 1));
}
/** six-sided grid; fn(u,v,w in -1..1) -> position; smooth welded normals. Returns nothing */
export function cubeGrid(B, nx, ny, nz, fn, aoFn, uvFn, crease = 0) {
  const v0 = B.nv, i0 = B.ni, faces = [[0, 1, 2, 1, nx, ny], [0, 1, 2, -1, nx, ny], [2, 1, 0, 1, nz, ny], [2, 1, 0, -1, nz, ny], [0, 2, 1, 1, nx, nz], [0, 2, 1, -1, nx, nz]], p = [0, 0, 0];
  faces.forEach(([a, b, c, sgn, na, nb], fi) => { const s0 = B.nv, L = B.layer; if (uvFn) B.layer = uvFn.layer?.(fi) ?? L; for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { p[a] = i / na * 2 - 1; p[b] = j / nb * 2 - 1; p[c] = sgn; const q = fn(p[0], p[1], p[2]), uv = uvFn ? uvFn(fi, p[0], p[1], p[2], q) : null; const nn = [0, 0, 0]; nn[c] = sgn; B.v(q[0], q[1], q[2], nn[0], nn[1], nn[2], aoFn ? aoFn(p[0], p[1], p[2]) : 1, uv ? uv[2] ?? 0 : 0, uv ? uv[3] ?? 0 : 0, uv ? uv[0] : 0, uv ? uv[1] : 0); }
    const flip = b === 1 && a === 0 ? sgn > 0 : sgn < 0; // orientation of (a,b,c)
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const k = s0 + j * (na + 1) + i; if (flip) B.quad(k, k + 1, k + na + 2, k + na + 1); else B.quad(k, k + na + 1, k + na + 2, k + 1); } B.layer = L; });
  B.smooth(v0, i0, crease);
}

/** tapered round pole with optional sag; uv.y runs along the wood (m), kind set by caller */
export function pole(B, a, b, r0, r1, { seg = 6, rings = 2, bend = 0, rng, cap = true } = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1; d.forEach((_, i) => d[i] /= L); let u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; const x = cross(u, d); norm(x); const y = cross(d, x); const ph = rng ? rng() * 6 : 0, bx = bend * Math.cos(ph), by = bend * Math.sin(ph); B.seed = rng ? rng() : 0.5; let prev = null;
  for (let k = 0; k <= rings; k++) { const t = k / rings, r = lerp(r0, r1, t) * (rng ? 0.94 + rng() * 0.12 : 1), s = Math.sin(t * Math.PI), c = [0, 1, 2].map((i) => a[i] + d[i] * L * t + (x[i] * bx + y[i] * by) * s), row = []; for (let i = 0; i <= seg; i++) { const q = i / seg * TAU + ph, cx = Math.cos(q), sy = Math.sin(q); row.push(B.v(c[0] + (x[0] * cx + y[0] * sy) * r, c[1] + (x[1] * cx + y[1] * sy) * r, c[2] + (x[2] * cx + y[2] * sy) * r, x[0] * cx + y[0] * sy, x[1] * cx + y[1] * sy, x[2] * cx + y[2] * sy, 1, i / seg * r0 * 6.3, t * L)); } if (prev) for (let i = 0; i < seg; i++) B.quad(prev[i], prev[i + 1], row[i + 1], row[i]); prev = row; }
  if (cap) for (const [p, s, r] of [[b, 1, r1], [a, -1, r0]]) { const c = B.v(p[0], p[1], p[2], d[0] * s, d[1] * s, d[2] * s, 1, 0, 0), row = []; for (let i = 0; i <= seg; i++) { const q = i / seg * TAU + ph; row.push(B.v(p[0] + (x[0] * Math.cos(q) + y[0] * Math.sin(q)) * r, p[1] + (x[1] * Math.cos(q) + y[1] * Math.sin(q)) * r, p[2] + (x[2] * Math.cos(q) + y[2] * Math.sin(q)) * r, d[0] * s, d[1] * s, d[2] * s, 1, r * Math.cos(q) * 0.2, r * Math.sin(q) * 0.2)); } for (let i = 0; i < seg; i++) s > 0 ? B.tri(c, row[i], row[i + 1]) : B.tri(c, row[i + 1], row[i]); }
}
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; };

/** parametric sheet; fn(u,v) -> [x,y,z]; aoFn, uvFn(u,v) -> [a,b]; flip reverses the winding */
export function sheet(B, nu, nv, fn, { ao, uv, flip = false, rel, each } = {}) {
  const v0 = B.nv, i0 = B.ni; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = fn(u, v), q = uv ? uv(u, v, p) : [0, 0], r = rel ? rel(u, v, p) : [0, 0]; if (each) each(B, u, v, p); B.v(p[0], p[1], p[2], 0, 1, 0, ao ? ao(u, v, p) : 1, q[0], q[1], r[0], r[1]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = v0 + j * (nu + 1) + i; if (flip) B.quad(k, k + 1, k + nu + 2, k + nu + 1); else B.quad(k, k + nu + 1, k + nu + 2, k + 1); } B.smooth(v0, i0); return v0;
}
export const ringFrame = (cx, cz, r, a0, dir) => (dir > 0 ? (s) => { const a = a0 + s / r, c = Math.cos(a), d = Math.sin(a); return [cx + c * r, cz + d * r, -c, -d]; } : (s) => { const a = a0 - s / r, c = Math.cos(a), d = Math.sin(a); return [cx + c * r, cz + d * r, c, d]; });
/** straight face from (x0,z0) to (x1,z1); normal is on the left-hand side given by t x up */
export const lineFrame = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / L, tz = (z1 - z0) / L; const f = (s) => [x0 + tx * s, z0 + tz * s, -tz, tx]; f.len = L; return f; };
export { mulberry32, noise2, clamp, lerp, smoothstep };
