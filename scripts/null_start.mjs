// The start of the game with no graphics card to wait for: what the page's own work costs, and every program asked for.
// usage: node null_start.mjs <url base> <out.json> [--query "fresh&debug"] [--profile] [--save]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const a = process.argv.slice(2);
const flag = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
const [base, out] = a;
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && console.log('ERROR', m.text().slice(0, 300)));
await page.addInitScript(readFileSync(new URL('nullgl.js', import.meta.url), 'utf8'));
await page.addInitScript(() => {
  globalThis.longs = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => longs.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] });
});
const cdp = await page.context().newCDPSession(page);
if (a.includes('--profile')) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); }
const t0 = Date.now();
await page.goto(`${base}/?${flag('--query', 'fresh&debug')}`, { waitUntil: 'commit' });
if (a.includes('--profile')) await cdp.send('Profiler.start');
await page.waitForFunction(() => { const v = document.querySelector('canvas[data-veil]'); return window.game && v && v.style.display === 'none'; }, null, { timeout: 170000, polling: 200 });
const shown = Date.now() - t0;
if (a.includes('--profile')) { const { profile } = await cdp.send('Profiler.stop'); writeFileSync(out.replace(/\.json$/, '.cpuprofile'), JSON.stringify(profile)); }
const got = await page.evaluate(() => ({ programs: nullgl.programs, longs, now: performance.now(), info: { ...pipeline.renderer.info.memory, programs: pipeline.renderer.info.programs.length } }));
writeFileSync(out, JSON.stringify({ shown, ...got }, null, 1));
console.log(`shown after ${shown} ms; ${got.programs.length} programs linked, ${new Set(got.programs.map((p) => p.key)).size} different; three holds ${got.info.programs}; first at ${got.programs[0]?.at} ms, last at ${got.programs.at(-1)?.at} ms; long tasks ${got.longs.length}, ${got.longs.reduce((s, x) => s + x[1], 0)} ms in all, the longest ${Math.max(...got.longs.map((x) => x[1]))} ms`);
await browser.close();
