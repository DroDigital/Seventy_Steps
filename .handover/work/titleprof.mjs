// titleprof.mjs <out.json> <url> [cpu slow-down]: opens the title, lets it make everything ready, and tells the longest single steps of the page's thread, before and behind the menu, with what they were spent on
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [out, url, slow = '1'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const c = await p.context().newCDPSession(p);
await p.addInitScript(() => {
  window.__long = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
  const t = setInterval(() => { if (!window.__menu && document.querySelector('[data-menu] button[data-title-new-game]')) { window.__menu = performance.now(); performance.mark('menu'); clearInterval(t); } }, 50);
});
if (+slow > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: +slow });
await c.send('Profiler.enable');
await c.send('Profiler.setSamplingInterval', { interval: 2000 });
await c.send('Profiler.start');
const t0 = Date.now();
await p.goto(url);
await p.waitForFunction(() => window.readied && window.readied.size >= 19, null, { timeout: 600000, polling: 1000 }).catch((e) => console.log('not all ready', String(e).slice(0, 100)));
await p.waitForTimeout(4000);
const { profile } = await c.send('Profiler.stop');
const told = await p.evaluate(() => ({ long: window.__long, menu: window.__menu, now: performance.now(), readied: [...(window.readied ?? [])].map(([n, t]) => [n, Math.round(t.from), Math.round(t.to)]) }));
writeFileSync(out, JSON.stringify({ told, profile }));
console.log('took', Math.round((Date.now() - t0) / 1000), 's; menu', Math.round(told.menu));
await b.close();
