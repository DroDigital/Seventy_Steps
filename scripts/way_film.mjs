// Films the way from the menu's choice into the world as the browser itself shows it (a screencast: a frame each time the picture changes), over a graphics card that does nothing.
// usage: node way_film.mjs <url base> <out dir> [--save file] [--real] [--secs 16] [--size 1280x720]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const a = process.argv.slice(2);
const flag = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
const [base, out] = a;
mkdirSync(out, { recursive: true });
const [width, height] = flag('--size', '1280x720').split('x').map(Number);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width, height } });
const said = [];
page.on('pageerror', (e) => said.push(`PAGEERROR ${e.message}`));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && said.push(`${m.type()}: ${m.text().slice(0, 300)}`));
if (!a.includes('--real')) await page.addInitScript(readFileSync('/home/user/Seventy_Steps/tools/nullgl.js', 'utf8'));
await page.addInitScript(() => {
  globalThis.kindled = []; globalThis.heard = []; globalThis.counted = []; setInterval(() => { const w = window.world ?? window.stage?.world; const p = window.player ?? window.game?.player; if (w) counted.push([Math.round(performance.now()), w.pending, w.loaded, window.stage?.world?.pending]); }, 100);
  const post = Worker.prototype.postMessage; const known = new WeakSet();
  Worker.prototype.postMessage = function (m, ...more) {
    if (!known.has(this)) { known.add(this); this.addEventListener('message', ({ data }) => { if (data && (data.whole || data.gone)) heard.push([Math.round(performance.now()), data.whole ? 'whole' : 'gone']); }); }
    if (m && typeof m === 'object' && 'kindle' in m) kindled.push([Math.round(performance.now()), Math.round(m.kindle * 1000) / 1000]);
    return post.call(this, m, ...more);
  };
  window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false };
  globalThis.longs = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => longs.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] });
});
if (a.includes('--save')) {
  const save = readFileSync(flag('--save'), 'utf8');
  await page.addInitScript((s) => { for (const [k, v] of Object.entries(JSON.parse(s))) localStorage.setItem(k, v); }, save);
}
const t0 = Date.now();
await page.goto(`${base}/?debug`, { waitUntil: 'commit' });
const until = async (what, f, most = 100000) => {
  const from = Date.now();
  while (Date.now() - from < most) {
    if (await page.evaluate(f).catch(() => false)) return void console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s  ${what}`);
    await new Promise((r) => setTimeout(r, 100));
  }
  console.log(`${what}: not within ${most / 1000} s`);
};
await until('the menu', () => { const b = document.querySelector('[data-menu]:not([data-ghost]) button[data-title-new-game]'); return b && b.getBoundingClientRect().width > 0 && getComputedStyle(b).visibility !== 'hidden'; });
await page.waitForTimeout(3500);
const cdp = await page.context().newCDPSession(page);
const frames = [];
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  frames.push({ at: metadata.timestamp, data });
  void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => undefined);
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: width, maxHeight: height, everyNthFrame: 1 });
await page.waitForTimeout(400);
const chosen = Date.now() / 1000;
const chosenAt = await page.evaluate((s) => { const at = performance.now(); document.querySelector(`[data-menu]:not([data-ghost]) ${s}`).click(); return at; }, a.includes('--save') ? 'button' : '[data-title-new-game]');
if (!a.includes('--save')) for (let i = 0; i < 4; i++) {
  await page.waitForTimeout(600);
  const pressed = await page.evaluate(() => { if (window.game) return ''; const at = [...document.querySelectorAll('[data-menu]:not([data-ghost])')].at(-1); const b = at?.querySelector('.slot, .card, button'); b?.click(); return b ? b.textContent.slice(0, 60) : ''; }).catch(() => '');
  console.log('  pressed', pressed);
  if (!pressed) break;
}
await until('the world', () => { const v = document.querySelector('canvas[data-veil]'); return window.game && v && v.style.display === 'none' && !document.getElementById('deep'); }, Number(flag('--secs', '16')) * 1000);
await page.waitForTimeout(700);
await cdp.send('Page.stopScreencast').catch(() => undefined);
const told = await page.evaluate(() => ({ kindled, heard, counted }));
const rel = (ms) => ((ms - chosenAt) / 1000).toFixed(2);
{ let was = -1; console.log('kindled (s after the choice: share):', told.kindled.filter(([t]) => t >= chosenAt).filter(([, v]) => { const keep = v - was >= 0.04 || v === 1; if (keep) was = v; return keep; }).map(([t, v]) => `${rel(t)}:${v}`).slice(0, 60).join('  ')); }
{ let was = ''; console.log('land still to build (s:pending/loaded):', told.counted.filter(([t]) => t >= chosenAt - 3600).filter(([, p, l], i) => { const k = `${p}/${l}`; const keep = k !== was; was = k; return keep; }).map(([t, p, l]) => `${rel(t)}:${p}/${l}`).join('  ')); }
console.log('heard:', told.heard.filter(([t]) => t >= chosenAt).map(([t, w]) => `${rel(t)} ${w}`).join('  '));
const longs = (await page.evaluate(() => window.longs)).filter((l) => l[0] + l[1] >= chosenAt).map(([s, d]) => [((s - chosenAt) / 1000).toFixed(2), d]).filter((l) => l[1] >= 120);
let last = -1;
const lines = [];
for (const f of frames) {
  const t = f.at - chosen;
  const name = `${t < 0 ? 'm' : 'p'}${String(Math.round(Math.abs(t) * 1000)).padStart(6, '0')}`;
  writeFileSync(`${out}/${name}.jpg`, Buffer.from(f.data, 'base64'));
  if (last >= 0 && t - last > 0.25) lines.push(`stood still from ${last.toFixed(2)} to ${t.toFixed(2)} s (${(t - last).toFixed(2)})`);
  last = t;
}
console.log(frames.length, 'frames;', lines.join('; '));
console.log('long tasks (s after the choice, ms):', longs.map((l) => l.join(':')).join('  '));
console.log(said.slice(0, 6).join('\n'));
await browser.close();
