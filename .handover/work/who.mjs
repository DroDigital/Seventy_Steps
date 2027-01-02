// node who.mjs <port> <spec...>: who stands in the arena with a creature: entities with a model, their names and places
const [port, ...ids] = process.argv.slice(2);
const pw = await import('/opt/node-tools/node_modules/playwright/index.js');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
for (const id of ids) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.goto(`http://localhost:${port}/?spawn=${id}&debug&models`);
  await page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab, null, { timeout: 240000 });
  await page.waitForTimeout(3000);
  console.log(id, JSON.stringify(await page.evaluate(() => { const c = window.game.ecs.c; return [...c.model].map(([i, m]) => [i, m, c.npc?.get?.(i)?.id, c.brain.get(i)?.def?.id, Object.values(c.transform.get(i)?.pos ?? {}).map((v) => +v.toFixed(1))]); })));
  await page.close();
}
await browser.close();
