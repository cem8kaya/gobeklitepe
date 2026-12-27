// The context object handed to every module.
import * as THREE from 'three';
import { U, bakeWorldTextures } from './shared.js';
import { heightAt, normalAt, waterAt } from '../world/height.js';
import { sunDirection, moonDirection, sunTimes } from './astro.js';
import { mulberry32, clamp, smoothstep } from './rng.js';
export function createCtx({ renderer, scene, camera, quality = 'high', season = 'spring', lang = 'tr', seed = 9500 }) {
  bakeWorldTextures(512);
  const ctx = {
    THREE, renderer, scene, camera, quality, lang, seed, U, rng: mulberry32(seed), heightAt, normalAt, waterAt,
    /** environment state. The clock/weather systems write it, everyone else only reads. */
    env: {
      season, day: 1, hour: 9, dt: 0, time: 0, rise: 6, set: 18,
      sunDir: new THREE.Vector3(0.4, 0.7, 0.5), moonDir: new THREE.Vector3(), night: 0, golden: 0,
      cloud: 0.2, rain: 0, snowfall: 0, mist: 0, storm: 0, snow: 0, wet: 0, dry: 0.1, temp: 18, wind: new THREE.Vector2(2, 0.8),
    },
    colliders: [],   // see docs/MODULLER.md
    interact: null,  // interaction registry, set by main
    events: new EventTarget(),
    emit(type, detail) { ctx.events.dispatchEvent(new CustomEvent(type, { detail })); },
    on(type, fn) { const f = (e) => fn(e.detail); ctx.events.addEventListener(type, f); return () => ctx.events.removeEventListener(type, f); },
    playerPos: new THREE.Vector3(-4, heightAt(-4, 20), 20),
  };
  return ctx;
}
/** derive sun, moon, night factor and push env into the shared uniforms. Call once per frame before the modules. */
export function syncEnv(ctx, dt) {
  const e = ctx.env; e.dt = dt; e.time += dt; const s = sunTimes(e.season); e.rise = s.rise; e.set = s.set;
  e.sunDir.fromArray(sunDirection(e.hour, e.season)); e.moonDir.fromArray(moonDirection(e.hour, e.day, e.season));
  e.night = smoothstep(0.02, -0.2, e.sunDir.y); e.golden = clamp(1 - Math.abs(e.sunDir.y - 0.08) / 0.22);
  U.uTime.value = e.time; U.uNight.value = e.night; U.uWet.value = e.wet; U.uSnow.value = e.snow; U.uDry.value = e.dry; U.uMist.value = e.mist; U.uRain.value = e.rain;
  U.uSunDir.value.copy(e.sunDir); U.uMoonDir.value.copy(e.moonDir); U.uWind.value.copy(e.wind); U.uPlayerPos.value.copy(ctx.playerPos);
}
