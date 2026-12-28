// How smoothly does it run here? Three short looks at the land, the times of all their frames, one page to read and to copy. Everything stays on the device.
import { ENCLOSURE, HEARTH } from '../world/layout.js';
/** times of frames in seconds -> what matters. low = frames per second in the slowest hundredth, long = longest frame in ms, hitches = frames of more than twice the usual time */
export function summarize(t) { if (!t.length) return { n: 0, fps: 0, low: 0, long: 0, hitches: 0 }; const s = [...t].sort((a, b) => a - b), sum = t.reduce((a, b) => a + b, 0), mid = s[s.length >> 1], tail = s.slice(-Math.max(1, Math.ceil(t.length / 100))); return { n: t.length, fps: t.length / sum, low: tail.length / tail.reduce((a, b) => a + b, 0), long: s.at(-1) * 1000, hitches: t.filter((x) => x > mid * 2 && x > 0.024).length }; }
/** what to do about it: 'down' | 'up' | 'fine' | 'slow' */
export const advise = (r, quality, scale) => (r.fps < 34 && quality !== 'low' ? 'down' : r.fps > 56 && r.low > 40 && scale > 0.98 && quality !== 'high' ? 'up' : r.fps < 26 ? 'slow' : 'fine');
export const VIEWS = [['village', () => ({ x: HEARTH.x, z: HEARTH.z, r: 15, h: 4.2, look: 1, speed: 0.22 })], ['building', () => ({ x: ENCLOSURE.x, z: ENCLOSURE.z, r: 8.2, h: 3, look: 1.6, speed: 0.26 })], ['land', () => ({ x: 0, z: 0, r: 62, h: 26, look: 2, speed: 0.14 })]];
export function gpuName(renderer) { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/\s+/g, ' ').slice(0, 90); } catch { return '?'; } }
/** G: the game, listen(fn | null): fn gets the time of every frame. -> {views:[[name, summary]], all, calls, tris} */
export async function measure(G, listen, renderer, sec = 3) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), views = [], all = [], cam = G.cam, was = cam.cine; let calls = 0, tris = 0; try {
    for (const [name, view] of VIEWS) { cam.cine = { ...view(), a: 0.8 }; cam.init = true; await wait(700); const t = []; listen((dt) => { t.push(dt); calls = Math.max(calls, renderer.info.render.calls); tris = Math.max(tris, renderer.info.render.triangles); }); await wait(sec * 1000); listen(null); views.push([name, summarize(t)]); all.push(...t); }
  } finally { listen(null); cam.cine = was; cam.init = true; } return { views, all: summarize(all), calls, tris };
}
