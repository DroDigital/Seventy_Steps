import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const [base, query = 'fresh&debug', secs = '30'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300), (e.stack ?? '').slice(0, 600)));
page.on('console', (m) => /error|warn/.test(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
await page.addInitScript(readFileSync(new URL('nullgl.js', import.meta.url), 'utf8'));
const t0 = Date.now();
await page.goto(`${base}/?${query}`, { waitUntil: 'commit' });
let last = '';
while (Date.now() - t0 < Number(secs) * 1000) {
  await page.waitForTimeout(500);
  const s = JSON.stringify(await page.evaluate(() => ({ game: !!window.game, pending: window.world?.pending, loaded: window.world?.loaded, veil: document.querySelector('canvas[data-veil]')?.style.display, programs: globalThis.nullgl?.programs.length, startup: !!document.getElementById('startup'), crash: [...document.querySelectorAll('.crash h1,.crash .says,.crash .detail')].map((e) => e.textContent).join(' | ') || undefined })));
  if (s !== last) console.log(((Date.now() - t0) / 1000).toFixed(1), (last = s));
}
await browser.close();
