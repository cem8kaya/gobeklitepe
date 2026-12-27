// Visual tour with the HUD hidden: one season per run. SEASON=winter HOURS=12 node tools/play.mjs tools/plays/look.mjs
const V = JSON.parse(process.env.VIEWS || 'null') || [
  { n: 'village', h: 9, p: [-8.6, 24.4], yaw: 0.6, d: 4.5, pitch: 0.2 }, { n: 'enclosure', h: 16.5, p: [20, -8], yaw: 0, d: 4.5, pitch: 0.16 }, { n: 'fire', h: 20.5, p: [-1.4, 17.5], yaw: 0.5, d: 4.5, pitch: 0.22 },
  { n: 'stream', h: 8, p: [9, 112], yaw: 0.3, d: 4.5, pitch: 0.2 }, { n: 'wheat', h: 17.6, p: [92, -80], yaw: 1.2, d: 4.5, pitch: 0.18 }, { n: 'lake', h: 18.3, p: [-128, 122], yaw: 0.9, d: 4.5, pitch: 0.12 },
];
export default async ({ page, shot, ev, sleep }) => {
  await page.waitForFunction(() => window.GT?.world && GT.G.mode === 'title', null, { timeout: 180000 }); const S = process.env.SEASON || 'spring';
  await ev((s) => { window.requestAnimationFrame = () => 0; GT.begin({ season: s, intro: false }); }, S); for (let i = 0; i < 400 && (await ev(() => GT.G.mode)) !== 'play'; i++) await sleep(250); await sleep(1200);
  for (const v of V) { const info = await ev((v) => { const g = GT.G, s = g.game.state; if (!window.__h) { window.__h = 1; const o = g.game.env; g.game.env = () => { const e = o(); return window.__ov ? { ...e, ...window.__ov } : e; }; } window.__ov = { hour: v.h, ...(v.env || {}) }; s.hour = v.h; if (v.hearth !== false) { s.hearth.lit = true; s.hearth.fuel = 0.9; } g.player.teleport(v.p[0], v.p[1], v.yaw + Math.PI); g.cam.yaw = v.yaw; g.cam.pitch = v.pitch; g.cam.dist = g.cam.cur = v.d; g.cam.init = true; g.ctx.env._jump = true; document.getElementById('ui').style.opacity = v.ui ? 1 : 0; GT.sim(v.sim || 3); GT.step(0.033); const r = g.ctx.renderer.info; return { calls: r.render.calls, tris: r.render.triangles, prog: r.programs.length }; }, v); await shot(`${S}_${v.n}`); console.log(v.n, JSON.stringify(info)); }
};
