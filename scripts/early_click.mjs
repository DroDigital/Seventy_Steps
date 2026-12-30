import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
await page.addInitScript(readFileSync('/home/user/Seventy_Steps/tools/nullgl.js', 'utf8'));
await page.addInitScript(() => void (window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false }));
await page.goto('http://localhost:5173/?debug', { waitUntil: 'commit' });
for (let i = 0; i < 400; i++) {
  if (await page.evaluate(() => document.querySelector('[data-menu]:not([data-ghost]) [data-title-new-game]')?.getBoundingClientRect().width > 0).catch(() => false)) break;
  await new Promise((r) => setTimeout(r, 100));
}
const look = () => page.evaluate(() => [...document.querySelectorAll('[data-menu]')].map((m) => ({ ghost: m.dataset.ghost, op: getComputedStyle(m).opacity, buttons: [...m.querySelectorAll('button')].map((b) => b.textContent.slice(0, 30) + (b.disabled ? ' (disabled)' : '')) })));
console.log('at once', JSON.stringify(await look()));
await page.evaluate(() => document.querySelector('[data-title-new-game]').click());
for (const ms of [50, 300, 600, 1500]) { await page.waitForTimeout(ms); console.log(ms, JSON.stringify(await look())); }
await browser.close();
