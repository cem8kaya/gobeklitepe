// Optional planar reflection of the lake (quality 'high').
// Mirror camera + oblique near plane adapted from three.js examples/jsm/objects/Reflector.js (MIT, mrdoob / Slayvin),
// after E. Lengyel's oblique near-plane clipping. Changed: horizontal plane at a variable height, no Mesh subclass, half
// frame rate, HalfFloat linear target, skips layer 2, culled by distance and view.
import * as THREE from 'three';
import * as L from './layout.js';

export function createReflection(ctx, hidden) {
  const cam = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const texMat = new THREE.Matrix4(), rot = new THREE.Matrix4(), pos = new THREE.Vector3(), tgt = new THREE.Vector3(), up = new THREE.Vector3(), plane = new THREE.Plane(), nrm = new THREE.Vector3(0, 1, 0), pt = new THREE.Vector3(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  const fr = new THREE.Frustum(), pv = new THREE.Matrix4(), sph = new THREE.Sphere(new THREE.Vector3(L.LAKE.x, 0, L.LAKE.z), L.LAKE.r + 8), size = new THREE.Vector2(), vis = [];
  const skip = []; let passes = 0, collected = null;
  // grass tiles (userData.noReflect) and falling rain stay out of the picture; the list is refreshed now and then
  const collect = (o) => { if (o.userData.noReflect || o.name === 'precipitation') collected.push(o); else for (const c of o.children) collect(c); };
  let rt = null, frame = 0, ready = false, was = false;
  const api = { weight: 0, texMat, get texture() { return rt ? rt.texture : null; }, dispose() { rt?.dispose(); rt = null; ready = false; },
    update(level) {
      const c = ctx.camera, R = ctx.renderer; c.updateMatrixWorld(); pos.setFromMatrixPosition(c.matrixWorld);
      const d = Math.hypot(pos.x - L.LAKE.x, pos.z - L.LAKE.z) - L.LAKE.r; let w = ctx.quality === 'high' ? THREE.MathUtils.clamp((95 - d) / 25, 0, 1) : 0;
      if (pos.y < level + 0.05) w = 0;
      if (w > 0) { pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); fr.setFromProjectionMatrix(pv); if (!fr.intersectsSphere(sph)) { was = false; return w = api.weight = 0; } }
      api.weight = w; if (w <= 0) { was = false; return 0; }
      if (ready && was && (frame++ & 1)) return w; was = true;                                     // every second frame is enough
      if (!rt) rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 });
      R.getDrawingBufferSize(size); const tw = Math.min(640, Math.max(160, Math.round(size.x * 0.4))), th = Math.max(90, Math.round(tw * size.y / size.x)); if (rt.width !== tw || rt.height !== th) rt.setSize(tw, th);
      // mirror the camera in y = level
      rot.extractRotation(c.matrixWorld); tgt.set(0, 0, -1).applyMatrix4(rot).add(pos); up.set(0, 1, 0).applyMatrix4(rot); up.y = -up.y;
      cam.position.set(pos.x, 2 * level - pos.y, pos.z); cam.up.copy(up); tgt.y = 2 * level - tgt.y; cam.lookAt(tgt); cam.near = c.near; cam.far = c.far; cam.fov = c.fov; cam.aspect = c.aspect; cam.layers.mask = c.layers.mask & ~4;
      cam.updateMatrixWorld(); cam.projectionMatrix.copy(c.projectionMatrix); texMat.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      plane.setFromNormalAndCoplanarPoint(nrm, pt.set(0, level - 0.04, 0)).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const e = cam.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      if (passes++ % 300 === 0) { collected = skip; skip.length = 0; for (const c of ctx.scene.children) collect(c); for (const h of hidden) skip.push(h); }
      for (let i = 0; i < skip.length; i++) { vis[i] = skip[i].visible; skip[i].visible = false; }
      const old = R.getRenderTarget(), au = R.shadowMap.autoUpdate, nu = R.shadowMap.needsUpdate, ac = R.autoClear; R.shadowMap.autoUpdate = !ready && au; if (ready) R.shadowMap.needsUpdate = false;  // the very first pass may need the shadow map created R.autoClear = true;
      R.setRenderTarget(rt); R.state.buffers.depth.setMask(true); R.clear(); R.render(ctx.scene, cam); R.setRenderTarget(old); R.shadowMap.autoUpdate = au; R.shadowMap.needsUpdate = nu; R.autoClear = ac;
      for (let i = 0; i < skip.length; i++) skip[i].visible = vis[i];
      ready = true; return w;
    } };
  return api;
}
