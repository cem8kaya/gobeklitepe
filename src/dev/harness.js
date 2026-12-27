import * as THREE from 'three';
import '../core/shared.js';
import { createCtx, syncEnv } from '../core/ctx.js';
import { Interactions } from '../core/interact.js';
import { baseTerrain, baseSky, basePost } from './baseline.js';
import * as demo from 'DEMO';
import * as real from 'WITH';
import { SEASONS } from '../data/seasons.js';
const q = window.__opts, canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); renderer.setSize(q.w, q.h, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xffffff, 0.001); const camera = new THREE.PerspectiveCamera(q.fov || 55, q.w / q.h, 0.1, 1200);
const ctx = createCtx({ renderer, scene, camera, quality: q.quality || 'high', season: q.season || 'spring' }); ctx.interact = new Interactions();
const S0 = SEASONS[ctx.env.season]; Object.assign(ctx.env, { snow: S0.snow, dry: S0.dry, hour: q.hour ?? 10, temp: S0.dayTemp }, q.env || {}); syncEnv(ctx, 0);
window.__ready = (async () => {
  const mods = [];
  if (real.setupAtmosphere) mods.push(await real.setupAtmosphere(ctx));
  mods.push(real.createSky ? await real.createSky(ctx) : baseSky(ctx));
  if (q.terrain !== false) mods.push(real.createTerrain ? await real.createTerrain(ctx) : baseTerrain(ctx));
  for (const k in real) if (!['setupAtmosphere', 'createSky', 'createTerrain', 'createPost', 'default'].includes(k) && k.startsWith('create')) mods.push(await real[k](ctx));
  const d = await demo.setup(ctx, { THREE, renderer, scene, camera }); const post = real.createPost ? await real.createPost(ctx) : basePost(ctx); post.setSize?.(q.w, q.h);
  window.__ctx = ctx; let info;
  window.__shoot = (v) => { const t0 = performance.now(); if (v.season) { const s = SEASONS[v.season]; Object.assign(ctx.env, { season: v.season, snow: s.snow, dry: s.dry }); } Object.assign(ctx.env, v.env || {}); if (v.hour != null) ctx.env.hour = v.hour;
    if (v.cam) { camera.position.set(v.cam[0], v.cam[1], v.cam[2]); camera.lookAt(v.cam[3], v.cam[4], v.cam[5]); if (v.rel !== false) { camera.position.y += ctx.heightAt(v.cam[0], v.cam[2]); camera.lookAt(v.cam[3], v.cam[4] + ctx.heightAt(v.cam[3], v.cam[5]), v.cam[5]); } ctx.playerPos.set(v.cam[3], ctx.heightAt(v.cam[3], v.cam[5]), v.cam[5]); ctx.focus = ctx.playerPos; }
    if (v.fov) { camera.fov = v.fov; camera.updateProjectionMatrix(); } if (v.pre) d?.pre?.(v.pre); const n = v.frames || 2, dt = v.dt || 0.1; renderer.info.autoReset = false;
    for (let i = 0; i < n; i++) { renderer.info.reset(); syncEnv(ctx, dt); for (const m of mods) m?.update?.(dt, ctx); d?.update?.(dt, ctx); if (i === n - 1) post.render(dt); }
    info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, programs: renderer.info.programs.length, ms: Math.round(performance.now() - t0) }; const gl = renderer.getContext(); gl.finish(); return { info, img: canvas.toDataURL('image/jpeg', 0.92) }; };
  return true;
})();
