// The game's own logo canvas, settled, as a PNG of its own pixels. usage: node logo.mjs <url base> <out.png>
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const [base, out] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(`${base}/tools/menu_shots.html`, { waitUntil: 'load' });
await page.waitForFunction(() => window.labReady || window.labError, null, { timeout: 120000 });
await page.evaluate(() => window.lab.title(5200));
const r = await page.evaluate(() => { const c = document.querySelector('canvas[aria-label="Seventy Steps"]'); const s = getComputedStyle(c); return { url: c.toDataURL('image/png'), w: c.width, h: c.height, css: `${s.width} ${s.height} ${s.filter} ${s.imageRendering}`, outer: c.parentElement.outerHTML.slice(0, 600) }; });
writeFileSync(out, Buffer.from(r.url.split(',')[1], 'base64'));
console.log(r.w, r.h, r.css, r.outer);
await browser.close();
