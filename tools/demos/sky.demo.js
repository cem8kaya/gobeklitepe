// Demo scene for the sky module: a few shadow casters on the stand-in terrain. Run with --with src/sky/sky.js:createSky
import { heightAt } from '../../src/world/height.js';
import { shaderMaterial } from '../../src/core/shared.js';
export function setup(ctx, { THREE, scene }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xb8a88c, roughness: 0.95 }), box = (x, z, sx, sy, sz, r = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, heightAt(x, z) + sy / 2, z); b.rotation.y = r; b.castShadow = b.receiveShadow = true; scene.add(b); };
  for (let i = 0; i < 6; i++) { const x = -12 + i * 6, z = 2 + (i % 2) * 5; box(x, z, 0.5, 3.2, 1.2, i); const t = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 2.2), m); t.position.set(x, heightAt(x, z) + 3.6, z); t.rotation.y = i; t.castShadow = t.receiveShadow = true; scene.add(t); }
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 1 })); s.position.set(2, heightAt(2, 14) + 1, 14); s.castShadow = s.receiveShadow = true; scene.add(s);
  // view option {"pre":{"sky":1}}: the right half of the sky shows the shared GLSL skyColor(dir) next to the dome
  const cmp = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), shaderMaterial({ fog: false, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; varying float sx; void main(){ d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix)*position, 1.0); sx = gl_Position.x / gl_Position.w; }', fragmentShader: 'varying vec3 d; varying float sx; void main(){ if (sx < 0.0) discard; gl_FragColor = vec4(skyColor(normalize(d)), 1.0); }' })); cmp.frustumCulled = false; cmp.renderOrder = -900; cmp.visible = false; scene.add(cmp);
  return { pre(o) { cmp.visible = !!o.sky; }, update() { ctx.U.uFogColor.value.copy(ctx.U.uSkyHorizon.value); } }; // the atmosphere module owns the fog colour in the game
}
/** minimal linear HDR -> ACES 0.9 -> sRGB post, stand-in for src/fx/post.js (use with --with src/sky/sky.js:createSky,tools/demos/sky.demo.js:createPost) */
export function createPost(ctx) {
  const { THREE, renderer } = ctx, rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene();
  renderer.toneMapping = THREE.NoToneMapping;
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', depthTest: false, depthWrite: false,
    fragmentShader: `varying vec2 v; uniform sampler2D t; vec3 fit(vec3 x){ vec3 a = x*(x + 0.0245786) - 0.000090537, b = x*(0.983729*x + 0.4329510) + 0.238081; return a/b; }
    void main(){ vec3 c = texture2D(t, v).rgb * 0.9 / 0.6; const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
      c = clamp(B * fit(A * c), 0.0, 1.0); gl_FragColor = vec4(mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)), 1.0); }` });
  sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  return { setSize(w, h) { rt.setSize(w, h); }, set() {}, render() { renderer.setRenderTarget(rt); renderer.render(ctx.scene, ctx.camera); renderer.setRenderTarget(null); renderer.render(sc, cam); } };
}
