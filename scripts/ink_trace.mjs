// When and by whom the veil's letters are inked, on the way from Continue into the world. usage: node ink_trace.mjs <url base> <save.json>
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const [base, save] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(readFileSync('/home/user/Seventy_Steps/tools/nullgl.js', 'utf8'));
await page.addInitScript((s) => { for (const [k, v] of Object.entries(JSON.parse(s))) localStorage.setItem(k, v); }, readFileSync(save, 'utf8'));
await page.addInitScript(() => {
  window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false };
  globalThis.inks = [];
  const was = Element.prototype.animate;
  Element.prototype.animate = function (...a) {
    if ((this.textContent ?? '').length === 1 && this.previousElementSibling === null) {
      const made = was.apply(this, a);
      const one = { at: performance.now(), letter: this.textContent, stack: new Error().stack.split('\n').slice(2, 9).map((l) => l.trim()) };
      made.oncancel = () => (one.cancelled = performance.now());
      inks.push(one);
      return made;
    }
    return was.apply(this, a);
  };
});
await page.goto(`${base}/?debug`, { waitUntil: 'commit' });
for (let i = 0; i < 600; i++) {
  if (await page.evaluate(() => { const b = document.querySelector('[data-menu]:not([data-ghost]) button[data-title-new-game]'); return !!b && b.getBoundingClientRect().width > 0; }).catch(() => false)) break;
  await new Promise((r) => setTimeout(r, 100));
}
await page.waitForTimeout(3000);
const chosen = await page.evaluate(() => { const at = performance.now(); document.querySelector('[data-menu]:not([data-ghost]) button').click(); return at; });
await new Promise((r) => setTimeout(r, 7000));
for (const i of (await page.evaluate(() => inks)).filter((x) => x.at > chosen)) console.log(((i.at - chosen) / 1000).toFixed(2), JSON.stringify(i.letter), 'cancelled', i.cancelled ? ((i.cancelled - chosen) / 1000).toFixed(2) : '-', '\n   ', i.stack.join('\n    '));
await browser.close();
