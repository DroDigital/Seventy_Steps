// Opens the game, goes on a journey and says what the words of the dark are doing.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const [base, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 400)));
await page.route((url) => /^\/(audio|music|voice)\//.test(url.pathname), (r) => r.abort());
await page.goto(`${base}/?fresh&debug`);
for (let i = 0; i < 900; i++) { if (await page.evaluate(() => !!(window.game && window.world && window.cinema && window.pipeline && window.journeys)).catch(() => false)) break; await new Promise((r) => setTimeout(r, 250)); }
await page.evaluate(() => { const r = window.pipeline.renderer; r.__draw ??= r.render.bind(r); r.render = () => {}; });
for (let i = 0; i < 400; i++) { if (!(await page.evaluate(() => window.journeys.busy || window.veil.active))) break; await new Promise((r) => setTimeout(r, 250)); }
const seen = () => page.evaluate(() => {
  const r = document.querySelector('[data-veil-words]');
  if (!r) return 'no words root';
  const s = getComputedStyle(r), box = r.getBoundingClientRect();
  const [over, under] = r.firstElementChild.children;
  const letters = over.children[1];
  return JSON.stringify({ display: s.display, vis: s.visibility, z: s.zIndex, box: [box.x, box.y, box.width, box.height].map(Math.round), text: letters.textContent, line: under.textContent.slice(0, 40), over: getComputedStyle(over).opacity, letter: letters.children[0] && getComputedStyle(letters.children[0]).opacity, under: getComputedStyle(under).opacity, n: r.getAnimations({ subtree: true }).length, connected: r.isConnected, rect: letters.getBoundingClientRect().toJSON(), covered: window.veil.covered, active: window.veil.active });
});
console.log('before', await seen());
await page.evaluate(async () => {
  const cp = await import('/src/systems/checkpoints.ts');
  window.game.overworld.discovered.add('arkham_streets');
  window.journeys.go('ARKHAM, THE STREETS', () => cp.travel(window.game, 'arkham_streets'));
});
const t0 = Date.now();
for (let i = 0; i < 14; i++) { console.log(((Date.now() - t0) / 1000).toFixed(2), await seen()); if (i === 8 && out) await page.screenshot({ path: out }); await new Promise((r) => setTimeout(r, 220)); }
await browser.close();
