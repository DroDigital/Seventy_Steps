// The real way in: the page opens, the dark, the menu, a choice, the world. What each step takes, and the long tasks on the way.
// usage: node through_title.mjs <url base> <out.json> [--null] [--save] [--query q] [--profile] [--only-menu] [--shots dir]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const a = process.argv.slice(2);
const flag = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
const [base, out] = a;
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const said = [];
page.on('pageerror', (e) => { said.push(`PAGEERROR ${e.message}`); console.log('PAGEERROR', e.message.slice(0, 400), (e.stack ?? '').split('\n').slice(1, 6).join(' | ').slice(0, 700)); });
page.on('console', (m) => { said.push(`${m.type()}: ${m.text()}`); if (m.type() === 'error' || m.type() === 'warning') console.log(m.type().toUpperCase(), m.text().slice(0, 400)); });
if (a.includes('--null')) await page.addInitScript(readFileSync('/home/user/Seventy_Steps/tools/nullgl.js', 'utf8'));
if (a.includes('--no-deep')) await page.route('**/deepWorker.ts*', (r) => r.fulfill({ contentType: 'text/javascript', body: "postMessage({ failed: 'measuring' })" })); // (then the page draws it, over the card that does nothing)
await page.addInitScript(() => {
  window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false };
  globalThis.longs = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => longs.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] });
});
if (a.includes('--save')) {
  const save = readFileSync(flag('--save'), 'utf8');
  await page.addInitScript((s) => { for (const [k, v] of Object.entries(JSON.parse(s))) localStorage.setItem(k, v); }, save);
}
const cdp = await page.context().newCDPSession(page);
if (a.includes('--profile')) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); }
const t0 = Date.now();
await page.goto(`${base}/?${flag('--query', 'debug')}`, { waitUntil: 'commit' });
if (a.includes('--profile')) await cdp.send('Profiler.start');
const until = async (what, f, most = Number(flag('--most', '100')) * 1000) => {
  const from = Date.now();
  while (Date.now() - from < most) {
    const ok = await page.evaluate(f).catch(() => false);
    if (ok) return void console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s  ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
  console.log(`${what}: not within ${most / 1000} s`);
};
const stop = async (name) => { if (!a.includes('--profile')) return; const { profile } = await cdp.send('Profiler.stop'); writeFileSync(out.replace(/\.json$/, `_${name}.cpuprofile`), JSON.stringify(profile)); };
await until('the menu', () => { const b = document.querySelector('[data-menu]:not([data-ghost]) button[data-title-new-game]'); return b && b.getBoundingClientRect().width > 0 && getComputedStyle(b).visibility !== 'hidden'; });
await stop('dark');
const menuAt = await page.evaluate(() => performance.now());
const times = await page.evaluate(() => Object.fromEntries([...(window.readied ?? new Map())].map(([k, v]) => [k, [Math.round(v.from), Math.round(v.to)]])));
for (const [k, [f, t]] of Object.entries(times).sort((x, y) => x[1][0] - y[1][0])) console.log(`  ${k.padEnd(10)} ${String(f).padStart(6)} ${String(t).padStart(6)}  ${String(t - f).padStart(6)} ms`);
const darkLongs = await page.evaluate(() => longs.slice());
console.log(`in the dark: ${darkLongs.length} long tasks, ${darkLongs.reduce((s, l) => s + l[1], 0)} ms, the longest ${Math.max(0, ...darkLongs.map((l) => l[1]))} ms`);
const programs = () => page.evaluate(() => (window.pipeline ?? window.stage?.pipeline)?.renderer.info.programs.length ?? 0);
const before = await programs();
let worldAt = 0;
if (!a.includes('--only-menu')) {
  await page.waitForTimeout(1500);
  if (a.includes('--profile')) await cdp.send('Profiler.start');
  const press = a.includes('--save') ? 'button' : '[data-title-new-game]'; // (the first line of a title with a journey kept is Continue)
  const chosenAt = await page.evaluate(() => performance.now());
  await page.evaluate((s) => document.querySelector(`[data-menu]:not([data-ghost]) ${s}`).click(), press);
  if (!a.includes('--save')) { // slot, then the difficulty, then the beginning
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(500);
      const pressed = await page.evaluate(() => {
        if (window.game) return 'the world is being made';
        const at = [...document.querySelectorAll('[data-menu]:not([data-ghost])')].at(-1);
        const b = at?.querySelector('.slot, .card, button');
        b?.click();
        return b ? b.textContent.slice(0, 60) : null;
      });
      console.log('  pressed', pressed);
      if (!pressed || pressed === 'the world is being made') break;
    }
  }
  await until('the world', () => { const v = document.querySelector('canvas[data-veil]'); return window.game && v && v.style.display === 'none' && !document.getElementById('deep'); });
  worldAt = await page.evaluate(() => performance.now());
  await stop('world');
  const longs = (await page.evaluate(() => window.longs)).filter((l) => l[0] >= chosenAt);
  console.log(`from the choice to the world: ${((worldAt - chosenAt) / 1000).toFixed(1)} s; ${longs.length} long tasks, ${longs.reduce((s, l) => s + l[1], 0)} ms, the longest ${Math.max(0, ...longs.map((l) => l[1]))} ms`);
}
const asked = await page.evaluate(() => globalThis.__asked ?? []);
if (asked.length) writeFileSync(out.replace(/\.json$/, '_asked.txt'), asked.join('\n'));
console.log(`programs: ${before} before the menu, ${await programs()} now`);
if (a.includes('--shots')) { mkdirSync(flag('--shots'), { recursive: true }); await page.screenshot({ path: `${flag('--shots')}/last.png` }); }
writeFileSync(out, JSON.stringify({ menuAt, worldAt, times, darkLongs, longs: await page.evaluate(() => longs), said }, null, 1));
await browser.close();
