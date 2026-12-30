// A journey begun and kept, for the starts that continue one. usage: node make_save.mjs <url base> <out.json>
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const [base, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
await page.addInitScript(readFileSync('/home/user/Seventy_Steps/tools/nullgl.js', 'utf8'));
await page.goto(`${base}/?fresh&debug`, { waitUntil: 'commit' });
for (let i = 0; i < 700; i++) {
  if (await page.evaluate(() => { const v = document.querySelector('canvas[data-veil]'); return !!(window.game && v && v.style.display === 'none'); }).catch(() => false)) break;
  await new Promise((r) => setTimeout(r, 200));
}
await page.waitForTimeout(1500);
await page.evaluate(async () => {
  const { saveGame, slotStore } = await import('/src/systems/save.ts');
  dispatchEvent(new Event('pagehide'));
  void saveGame; void slotStore;
});
await page.waitForTimeout(300);
const kept = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
writeFileSync(out, kept);
console.log(Object.entries(JSON.parse(kept)).map(([k, v]) => `${k} ${v.length}`).join('\n'));
await browser.close();
