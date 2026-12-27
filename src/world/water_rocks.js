// Boulders in the stream, the rocky spring and its trickle. One merged rock mesh + one small ribbon.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32, clamp, lerp, smoothstep, noise2 } from '../core/rng.js';
import { attachShared, shaderMaterial } from '../core/shared.js';

/** weathered limestone boulder: sphere, a few lumps, then flat bedding planes sliced off */
function boulder(rng, sx, sy, sz, detail) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3);
  const p = g.attributes.position, w = [], cut = [];
  for (let i = 0; i < 6; i++) { const f = 1.2 + i * 0.9; w.push([(rng() - 0.5) * f * 2, (rng() - 0.5) * f * 2, (rng() - 0.5) * f * 2, rng() * 6.28, 0.13 / (1 + i * 0.55)]); }
  for (let i = 0; i < 9; i++) { const a = rng() * 6.283, y = i === 0 ? 1 : (rng() - 0.1) * 1.2, l = Math.hypot(1, y); cut.push(i === 0 ? [0.1 * Math.cos(a), 1, 0.1 * Math.sin(a), 0.62 + 0.2 * rng()] : [Math.cos(a) / l, y / l, Math.sin(a) / l, 0.60 + 0.28 * rng()]); }
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = 1; for (const k of w) r += k[4] * Math.sin(x * k[0] + y * k[1] + z * k[2] + k[3]);
    x *= r; y *= r; z *= r; for (const c of cut) { const d = x * c[0] + y * c[1] + z * c[2] - c[3]; if (d > 0) { x -= c[0] * d * 0.93; y -= c[1] * d * 0.93; z -= c[2] * d * 0.93; } }
    p.setXYZ(i, x * sx, y * sy, z * sz);
  }
  g.rotateY(rng() * 6.283); g.rotateZ((rng() - 0.5) * 0.3); g.computeVertexNormals(); return g;
}

/**
 * path: [{x,z,y,yd,tx,tz,s,turb,sp}] in metres along s. Returns the list used by the foam bake plus the merged geometry.
 * rock = {x,z,s,lat,r (radius at the water line), up (height above the surface)}
 */
export function buildRocks(ctx, path, at, heightAt) {
  const rng = mulberry32(ctx.seed + 2021), rocks = [], geos = [], tint = new THREE.Color();
  const put = (x, z, cy, sx, sy, sz, yS, yD, detail) => {
    const g = boulder(rng, sx, sy, sz, detail); g.translate(x, cy, z); const n = g.attributes.position.count, c = new Float32Array(n * 3), w = new Float32Array(n * 2), v = 0.82 + 0.3 * rng(), h = rng();
    tint.setRGB(lerp(0.40, 0.46, h) * v, lerp(0.36, 0.39, h) * v, lerp(0.30, 0.28, h) * v, THREE.LinearSRGBColorSpace);
    for (let i = 0; i < n; i++) { c.set([tint.r, tint.g, tint.b], i * 3); w.set([yS, yD], i * 2); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aWater', new THREE.BufferAttribute(w, 2)); geos.push(g); return g;
  };
  const low = (x, z, r) => { let h = heightAt(x, z); for (let i = 0; i < 6; i++) h = Math.min(h, heightAt(x + Math.cos(i * 1.047) * r, z + Math.sin(i * 1.047) * r)); return h; }; // lowest ground under a stone
  // ---- stream: groups of stones on the steep reaches, single ones elsewhere
  const S0 = 6, S1 = path[path.length - 1].s - 26;
  for (let s = S0; s < S1; s += 1.6 + rng() * 2.4) {
    const q = at(s); const chance = 0.13 + 1.1 * q.turb; if (rng() > chance) continue;
    if (Math.hypot(q.x - 10, q.z - 116) < 11) continue;                 // keep the village watering place clear
    const lat = (rng() - 0.5) * 2 * (rng() < 0.35 ? 4.6 : 3.3), r = 0.22 + 0.42 * Math.pow(rng(), 1.6) + 0.22 * q.turb, x = q.x - q.tz * lat, z = q.z + q.tx * lat;
    const bed = heightAt(x, z), sy = r * (0.62 + 0.3 * rng()), up = lerp(-0.12, 0.34, rng()) + r * 0.25, cy = Math.max(bed + sy * 0.15, Math.min(bed + sy * 0.75, q.y + up - sy * 0.8));
    put(x, z, cy, r * (0.9 + 0.35 * rng()), sy, r * (0.85 + 0.3 * rng()), q.y, q.yd, r > 0.42 ? 3 : 2);
    rocks.push({ x, z, s, lat, r, up: cy + sy * 0.8 - q.y });
    if (r > 0.62 && bed > q.y - 0.4) ctx.colliders.push({ type: 'circle', x, z, r: r * 0.8 });
  }
  // ---- stones along the water line, in loose groups
  for (let s = 9; s < S1 + 14; s += 1.1 + rng() * 2.6) {
    const q = at(s), side = rng() < 0.5 ? -1 : 1, grp = noise2(s / 11, side * 5.1, 33); if (rng() > 0.30 + 0.75 * grp + 0.5 * q.turb || Math.hypot(q.x - 10, q.z - 116) < 9) continue;
    let l = 2.6; while (l < 7 && heightAt(q.x - q.tz * side * l, q.z + q.tx * side * l) < q.y - 0.05) l += 0.15; l += (rng() - 0.45) * 1.3;
    const lat = l * side, x = q.x - q.tz * lat, z = q.z + q.tx * lat, r = 0.14 + 0.44 * Math.pow(rng(), 2.2), sy = r * (0.55 + 0.3 * rng()), cy = low(x, z, r * 0.8) + sy * (0.25 + 0.3 * rng());
    put(x, z, cy, r * (0.9 + 0.5 * rng()), sy, r * (0.8 + 0.3 * rng()), q.y, q.yd, r > 0.34 ? 2 : 1); if (l < 4.1) rocks.push({ x, z, s, lat, r: r * 0.85, up: cy + sy * 0.8 - q.y });
  }
  // ---- spring: water leaves the hillside between boulders and falls over two ledges
  const A = at(0), ux = -A.tx, uz = -A.tz, nx = -A.tz, nz = A.tx, L = (u, l) => [A.x + ux * u + nx * l, A.z + uz * u + nz * l];
  const SP = [ // u, lateral, half sizes, centre height above the water, collider radius
    [6.9, 0.25, 1.35, 1.0, 1.15, 1.25, 1.2], [5.75, -1.35, 1.05, 0.95, 1.0, 0.85, 1.0], [5.7, 1.45, 1.15, 0.85, 1.0, 0.75, 1.0], [7.2, -1.9, 1.2, 0.8, 1.0, 1.15, 1.1], [7.5, 2.2, 1.1, 0.75, 1.2, 1.1, 1.1],
    [5.0, 0.05, 0.95, 0.55, 0.85, 0.42, 0], [3.85, -0.1, 0.8, 0.42, 0.65, 0.02, 0], [4.2, -2.35, 0.8, 0.6, 0.7, 0.35, 0.7], [4.15, 2.45, 0.7, 0.55, 0.75, 0.3, 0.6],
    [2.6, 3.05, 0.5, 0.34, 0.55, 0.05, 0], [2.9, -3.0, 0.55, 0.4, 0.5, 0.1, 0], [1.2, -3.3, 0.42, 0.3, 0.45, 0.0, 0], [2.2, 1.2, 0.34, 0.26, 0.4, -0.28, 0], [1.4, -0.9, 0.36, 0.24, 0.34, -0.4, 0], [3.0, 1.35, 0.4, 0.3, 0.36, -0.05, 0],
  ];
  const ledge = []; // the few stones the trickle can touch
  for (const [u, l, sx, sy, sz, cy, col] of SP) { const [x, z] = L(u, l), y = l > -0.2 && l < 0.3 && u < 5.5 ? A.y + cy : Math.min(A.y + cy, low(x, z, sx * 0.8) + sy * 0.45); { const g = put(x, z, y, sx, sy, sz, A.y, A.yd, 3); if (Math.abs(l) - sx < 0.7 && u > 2.4) ledge.push(g); } if (col) ctx.colliders.push({ type: 'circle', x, z, r: col * 0.85 }); if (u < 4.3) rocks.push({ x, z, s: -u, lat: l, r: Math.max(sx, sz) * 0.8, up: y - A.y + sy * 0.8, still: true }); }

  const geo = mergeGeometries(geos, false), ledgeGeo = mergeGeometries(ledge, false); for (const g of geos) g.dispose();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 });
  const uLvlT = { value: 0 };
  mat.onBeforeCompile = (sh) => {
    attachShared(sh); sh.uniforms.uLvlT = uLvlT;
    sh.vertexShader = 'attribute vec2 aWater; varying vec2 vWat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWat = aWater;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec2 vWat; uniform float uLvlT;')
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
      { vec3 q = vFogWorld; vec3 wn = inverseTransformDirection(normal, viewMatrix);
        float g1 = fbm3(q*3.1), g2 = vnoise3(q*17.0), bed = vnoise3(vec3(q.x*1.1, q.y*13.0 + 2.0*g1, q.z*1.1));
        diffuseColor.rgb *= 0.62 + 0.55*g1 + 0.22*(g2 - 0.5) - 0.20*smoothstep(0.62, 0.85, bed);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.27, 0.10), 0.55*smoothstep(0.56, 0.74, fbm3(q*5.3 + 7.0))*smoothstep(0.1, 0.8, wn.y));       // lichen
        float wy = mix(vWat.x, vWat.y, uLvlT), above = q.y - wy + 0.10*(g1 - 0.5);
        float moss = smoothstep(0.42, 0.10, above)*smoothstep(-0.25, 0.02, above)*smoothstep(0.38, 0.62, vnoise3(q*2.3 + 3.0))*(1.0 - 0.7*uDry);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.085, 0.022), moss*0.8);
        float wet = max(smoothstep(0.16, 0.03, above), uWet*0.8); float sub = smoothstep(0.0, -0.08, q.y - wy); diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.42, 0.40, 0.38), vec3(1.05, 0.88, 0.76), sub), wet); roughnessFactor = mix(roughnessFactor, mix(0.34, 1.0, sub), wet);
        float sn = uSnow*smoothstep(0.25, 0.75, wn.y + 0.35*(g1 - 0.5))*smoothstep(0.03, 0.14, above); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.84, 0.90), sn); roughnessFactor = mix(roughnessFactor, 0.9, sn);
        vec3 bn = vec3(vnoise3(q*11.0), vnoise3(q*11.0 + 19.0), vnoise3(q*11.0 + 37.0)) - 0.5; wn = normalize(wn + bn*0.42*(1.0 - 0.8*sn)); normal = normalize((viewMatrix*vec4(wn, 0.0)).xyz); }`);
  };
  mat.customProgramCacheKey = () => 'gt-water-rocks';
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'waterRocks'; geo.computeBoundingSphere();

  // ---- trickle: drape a ribbon over the ledges
  const ray = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), o = new THREE.Vector3(), only = new THREE.Mesh(ledgeGeo, mat);
  const NU = 34, NL = 7, pos = [], aS = [], idx = [], rows = [];
  for (let i = 0; i < NU; i++) { const u = lerp(5.7, 2.95, i / (NU - 1)), wob = 0.16 * Math.sin(u * 2.3), half = lerp(0.20, 0.42, i / NU) * (0.85 + 0.3 * noise2(u * 1.7, 3, 4)); const r = [];
    for (let j = 0; j < NL; j++) { const f = (j / (NL - 1)) * 2 - 1, [x, z] = L(u, wob + f * half); o.set(x, A.y + 3, z); ray.set(o, dn); const h = ray.intersectObject(only, false)[0]; r.push({ x, z, f, y: Math.max(h ? h.point.y : -99, heightAt(x, z), A.y - 0.05) }); } rows.push(r); }
  for (let j = 0; j < NL; j++) for (let i = NU - 2; i >= 0; i--) rows[i][j].y = Math.max(rows[i][j].y, rows[i + 1][j].y);
  for (let i = 0; i < NU; i++) { const m = rows[i].reduce((a, b) => a + b.y, 0) / NL; for (const p of rows[i]) p.y = Math.max(p.y, lerp(p.y, m, 0.6)); }
  let s = 0; for (let i = 0; i < NU; i++) { if (i) { const a = rows[i][3], b = rows[i - 1][3]; s += Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); } const k = i ? clamp((rows[i - 1][3].y - rows[i][3].y) / 0.09) : 0;
    for (let j = 0; j < NL; j++) { const p = rows[i][j]; pos.push(p.x, p.y + 0.035 - 0.03 * p.f * p.f, p.z); aS.push(s, p.f, k, i / (NU - 1)); if (i < NU - 1 && j < NL - 1) { const a = i * NL + j; idx.push(a, a + 1, a + NL, a + 1, a + NL + 1, a + NL); } } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 4)); tg.setIndex(idx); tg.computeVertexNormals(); tg.computeBoundingSphere();
  const tm = shaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aS; varying vec4 vS; varying vec3 vN; void main(){ vS = aS; vN = normal; vFogWorld = position; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `varying vec4 vS; varying vec3 vN;
    void main(){ vec3 V = normalize(cameraPosition - vFogWorld), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
      float t = uTime*mix(1.1, 2.6, vS.z), n1 = vnoise(vec2(vS.y*3.6 + 2.0*vnoise(vec2(vS.x*2.0, 1.0)), vS.x*2.4 - t*2.0)), n2 = vnoise(vec2(vS.y*9.0, vS.x*5.0 - t*4.6)), n3 = vnoise(vec2(vS.y*21.0, vS.x*7.0 - t*7.5));
      float body = n1*0.36 + n2*0.34 + n3*0.30, side = 1.0 - smoothstep(0.62, 1.0, abs(vS.y) + 0.45*(n1 - 0.5));
      N = normalize(N + vec3(n1 - 0.5, 0.0, n2 - 0.5)*0.55);
      vec3 E = (uSunColor*(0.35 + 0.65*max(dot(N, uSunDir), 0.0))*step(0.0, uSunDir.y) + uAmbient*2.1)/3.14159;
      float white = smoothstep(0.32, 0.68, body)*mix(0.30, 0.92, vS.z), F = 0.03 + 0.97*pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec3 H = normalize(V + uSunDir); float sp = pow(max(dot(N, H), 0.0), 60.0)*step(0.0, uSunDir.y);
      vec3 R = reflect(-V, N); R.y = abs(R.y); float a = side*smoothstep(0.0, 0.06, vS.w)*smoothstep(1.0, 0.95, vS.w);
      vec3 c = vec3(0.62, 0.67, 0.69)*E*white + skyColor(R)*F*0.45 + uSunColor*sp*0.5; float al = clamp(white*0.92 + F*0.8 + 0.22, 0.0, 1.0);
      c *= a; al *= a; float iv = max(al, 1e-3); gl_FragColor = vec4(gtApplyFog(c/iv, vFogWorld, cameraPosition)*iv, al); }` });
  const trickle = new THREE.Mesh(tg, tm); trickle.name = 'springTrickle'; trickle.renderOrder = 0;
  return { rocks, mesh, trickle, setLevelT: (t) => { uLvlT.value = t; }, springAt: L };
}
