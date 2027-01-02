// node worker_try.mjs <port> <id>: does a worker open a creature's pictures in the running game, and what does it wear?
import { existsSync } from 'node:fs';
const [port, id, noWorker] = process.argv.slice(2);
const MODELS = '/tmp/claude-0/s/094454384426/scratchpad/worn';
const pw = await import('/opt/node-tools/node_modules/playwright/index.js');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 640, height: 360 } });
const page = await context.newPage();
if (noWorker) await page.addInitScript(() => { const W = window.Worker; window.Worker = function (url, o) { if (String(url).includes('pictureWorker')) throw new Error('none'); return new W(url, o); }; });
const seen = [];
const from = (route, f) => (existsSync(f) ? route.continue({ url: `http://localhost:5180/?p=${encodeURIComponent(f)}` }) : null);
await context.route('**/creatures/models/*.s7m*', (route) => from(route, `${MODELS}/${new URL(route.request().url()).pathname.split('/').pop()}`) ?? route.continue());
await context.route('**/creatures/textures/*.jpg*', (route) => { const n = new URL(route.request().url()).pathname.split('/').pop(); seen.push(`${n} ${route.request().resourceType()}`); return from(route, `/home/user/Seventy_Steps/public/creatures/textures/${n}`) ?? route.fulfill({ status: 404, body: '' }); });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
page.on('console', (m) => { const t = m.text(); if (m.type() === 'warning' || m.type() === 'error') console.log(m.type(), t.slice(0, 200)); });
await page.goto(`http://localhost:${port}/?spawn=${id}&debug&models`);
await page.waitForFunction(() => window.game && window.creatures && window.scene, null, { timeout: 240000 });
const worn = () => page.evaluate((id) => { const out = []; window.scene.traverse((o) => { if (o.name === `creature:${id}:base` && o.material?.uniforms?.uMap) out.push(o.material.uniforms.uMap.value?.name); }); return [...new Set(out)].join(' '); }, id);
for (let i = 0; i < 40; i++) {
  const making = await page.evaluate(() => window.creatures.models.stats.making);
  const now = await worn();
  if (i % 4 === 0 || now.includes(':sheet')) console.log(i, 'making', making, 'worn', now);
  if (now.includes(':sheet')) break;
  await page.waitForTimeout(500);
}
console.log('workers', page.workers().map((w) => w.url().split('/').pop()).join(', '));
console.log('pictures', seen.join(', '));
await browser.close();
