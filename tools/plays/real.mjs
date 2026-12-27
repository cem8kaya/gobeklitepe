// The real thing: page loop running, real clicks and keys only.
export default async ({ page, shot, ev, sleep }) => {
  const t0 = Date.now(); await page.waitForFunction(() => window.GT?.world && GT.G.mode === 'title', null, { timeout: 180000 }); console.log('boot s', (Date.now() - t0) / 1000); await sleep(3000); await shot('r_title');
  const touch = await ev(() => matchMedia('(pointer: coarse)').matches); const go = async (n) => { const b = page.locator('#ui button, #ui [role=radio], #ui label').filter({ hasText: n }).filter({ visible: true }).first(); touch ? await b.tap({ timeout: 30000 }) : await b.click({ timeout: 30000 }); };
  await go(/Düşük/); await go(/Yeni yaşam/); await sleep(1500); await shot('r_seasons'); await go(/Bereketli|İlkbahar/); await sleep(800); const more = await ev(() => [...document.querySelectorAll('#ui button')].filter((b) => b.offsetParent).map((b) => b.textContent.trim().slice(0, 40))); console.log(JSON.stringify(more));
  await page.waitForFunction(() => GT.G.mode === 'play', null, { timeout: 180000 }); console.log('play after s', (Date.now() - t0) / 1000); await sleep(4000); await shot('r_intro'); await go(/Bana yolu göster/); await sleep(2500); await shot('r_hud');
  if (!touch) { await page.mouse.click(640, 300); await sleep(500); await page.keyboard.down('KeyW'); await sleep(6000); await page.keyboard.up('KeyW'); console.log('pos', await ev(() => [GT.G.player.pos.x, GT.G.player.pos.z, GT.G.input.locked, GT.G.ctx.renderer.getPixelRatio(), GT.world.quality])); await shot('r_walk'); }
  console.log('cpu ms/step', await ev(() => { const a = performance.now(); GT.sim(5, 0.05); return ((performance.now() - a) / 100).toFixed(2); }));
};
