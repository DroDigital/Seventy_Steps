// How long the helpers take by themselves, by how many they are. usage: node pool_lab.mjs <url base> [cores ...]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const [base, ...cores] = process.argv.slice(2);
const browser = await chromium.launch();
for (const n of cores) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  page.on('console', (m) => { if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 300)); });
  await page.addInitScript((c) => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => c }), Number(n));
  await page.route('**/lab.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>lab</title><body></body>' }));
  await page.goto(`${base}/lab.html`);
  const told = await page.evaluate(async () => {
    await import('/@vite/client');
    const { makeAhead } = await import('/src/render/madeAhead.ts');
    const from = performance.now();
    const firsts = [];
    const ahead = makeAhead();
    const say = (name) => (share) => { firsts.push([name, share, performance.now() - from]); };
    await ahead.surfaces(say('surfaces'));
    const s = performance.now() - from;
    await ahead.bodies(say('bodies'));
    return { first: firsts[0], surfaces: s, bodies: performance.now() - from };
  });
  console.log(`${n} cores told:`, JSON.stringify(told));
  await page.close();
}
await browser.close();
