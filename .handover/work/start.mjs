// start.mjs <out dir> <url>: a new game as a player begins it: the title, New game, the slot, how hard; then the first pictures of the world as the veil goes,
// with what was still being made in each; last the graphics card is lost and given back.
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [out, url] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const t0 = Date.now(), said = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s]`, ...a);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => said('pageerror', String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && said('console', m.text().slice(0, 300)));
const shot = async (n) => { await p.screenshot({ path: `${out}/${n}.png`, timeout: 120000 }); said('picture', n); };
const click = async (sel, n) => { await p.waitForFunction((s) => document.querySelector(s)?.getBoundingClientRect().width > 0, sel, { timeout: 60000, polling: 250 }); await p.waitForTimeout(1500); await p.evaluate((s) => document.querySelector(s).click(), sel); said('clicked', n); };
await p.goto(`${url}/?debug`, { waitUntil: 'commit' });
await p.waitForFunction(() => document.querySelector('[data-menu]:not([data-ghost]) [data-title-new-game]')?.getBoundingClientRect().width > 0, null, { timeout: 400000, polling: 250 });
said('the menu stands'); await p.waitForTimeout(4000); await shot('title');
await click('[data-menu]:not([data-ghost]) [data-title-new-game]', 'New game');
await p.waitForTimeout(1500); await shot('slot'); await click('[data-menu]:not([data-ghost]) .card', 'a slot');
await p.waitForTimeout(1500); await shot('hard'); await click('[data-menu]:not([data-ghost]) .card', 'how hard');
await p.waitForFunction(() => window.game && window.pipeline, null, { timeout: 400000, polling: 250 }); said('the world is made');
await p.waitForTimeout(3000); await shot('words');
await p.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true })));
await p.waitForFunction(() => window.veil && !window.veil.active, null, { timeout: 400000, polling: 100 }); said('the veil is gone; still being made:', await p.evaluate(() => window.creatures?.models?.stats?.making));
for (const n of ['in0', 'in1', 'in2']) { await shot(n); said('being made:', await p.evaluate(() => window.creatures?.models?.stats?.making)); await p.waitForTimeout(4000); }
await p.evaluate(async () => { const e = window.pipeline.renderer.getContext().getExtension('WEBGL_lose_context'); window.__ext = e; e.loseContext(); });
await p.waitForTimeout(2500); await shot('lost');
await p.evaluate(() => window.__ext.restoreContext()); await p.waitForTimeout(15000);
await p.evaluate(() => { for (const e of document.querySelectorAll('[data-crash], .crash')) e.remove(); });
await p.waitForTimeout(8000); await shot('back'); said('being made:', await p.evaluate(() => window.creatures?.models?.stats?.making));
await b.close();
