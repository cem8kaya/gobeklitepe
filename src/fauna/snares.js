// Snares in the field: set, with a catch lying beside it, or sprung and empty. At most SNARE.max stand at once. Own work.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BUILD, itemMesh } from '../props/items.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), tube = (pts, r, n, seg, col, closed = false) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), closed), n, r, seg, closed), c = new THREE.Color(col), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { const k = 0.85 + 0.3 * ((i * 0.37) % 1); a[i] = c.r * k; a[i + 1] = c.g * k; a[i + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const WOOD = '#6b4c30', CORD = '#b79c66';
/** a springy stick, bent down to a peg with a noose (sprung: whipped upright, the cord hangs loose) */
function fallback(sprung) {
  const peg = tube([[0.34, -0.05, 0], [0.34, 0.06, 0.004], [0.335, 0.13, 0]], 0.012, 4, 5, WOOD), parts = [peg];
  if (sprung) parts.push(tube([[-0.3, -0.06, 0], [-0.29, 0.3, 0.01], [-0.24, 0.66, 0], [-0.15, 0.98, -0.02]], 0.0125, 12, 6, WOOD), tube([[-0.15, 0.97, -0.02], [-0.11, 0.7, 0.02], [-0.13, 0.46, 0.05], [-0.09, 0.3, 0.03], [-0.13, 0.24, 0.07], [-0.1, 0.3, 0.05]], 0.0045, 16, 4, CORD));
  else { parts.push(tube([[-0.36, -0.06, 0], [-0.31, 0.26, 0.01], [-0.12, 0.5, 0.005], [0.14, 0.5, 0], [0.31, 0.36, 0]], 0.0125, 14, 6, WOOD), tube([[0.31, 0.36, 0], [0.325, 0.24, 0], [0.33, 0.12, 0]], 0.0045, 5, 4, CORD)); const L = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; L.push([0.325, 0.135 + Math.sin(a) * 0.085, 0.09 + Math.cos(a) * 0.085]); } parts.push(tube(L, 0.0045, 20, 4, CORD, true)); }
  return mergeGeometries(parts);
}
export class SnareView {
  constructor(ctx, smallView) { this.ctx = ctx; this.small = smallView; this.live = new Map(); this.group = new THREE.Group(); this.group.name = 'fauna-snares'; ctx.scene.add(this.group); this.geo = {}; this.mat = null; this.key = ''; }
  _mesh(sprung) { if (BUILD.snare && !sprung) return itemMesh('snare'); const g = (this.geo[sprung ? 1 : 0] ||= fallback(sprung)); this.mat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }); const m = new THREE.Mesh(g, this.mat); if (BUILD.snare) m.scale.setScalar(0.78); m.castShadow = m.receiveShadow = true; return m; }
  /** list: state.snares [{id, x, z, state: 'set'|'caught'|'sprung', prey}] ; cheap to call often, only changes are rebuilt */
  set(list) {
    list = (list || []).slice(0, 4); const key = list.map((s) => `${s.id}:${s.state}:${s.prey || ''}:${s.x.toFixed(2)},${s.z.toFixed(2)}`).join('|'); if (key === this.key) return; this.key = key; const { ctx } = this, seen = new Set(), prey = [];
    for (const s of list) { seen.add(s.id); const n = String(s.id).split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0, yaw = (n % 628) / 100, y = ctx.heightAt(s.x, s.z), sprung = s.state === 'sprung', sig = `${s.state === 'sprung'}:${s.x}:${s.z}`; let L = this.live.get(s.id);
      if (!L || L.sig !== sig) { if (L) this.group.remove(L.m); const m = this._mesh(sprung); m.rotation.order = 'YXZ'; m.rotation.y = yaw; m.position.set(s.x, y, s.z); m.name = 'snare'; this.group.add(m); L = { sig, m }; this.live.set(s.id, L); ctx.interact?.remove('snare_' + s.id); ctx.interact?.add({ id: 'snare_' + s.id, kind: 'snare', x: s.x, z: s.z, y, r: 1.7, pri: 0.35, data: { id: s.id } }); }
      if (s.state === 'caught') { const px = s.x + Math.cos(yaw) * 0.42, pz = s.z - Math.sin(yaw) * 0.42; prey.push({ kind: s.prey === 'partridge' ? 'partridge' : 'hare', x: px, y: ctx.heightAt(px, pz), z: pz, yaw: yaw + 0.9, side: n % 2 ? 1 : -1 }); } }
    for (const [id, L] of this.live) if (!seen.has(id)) { this.group.remove(L.m); this.live.delete(id); ctx.interact?.remove('snare_' + id); } this.small.prey = prey;
  }
}
