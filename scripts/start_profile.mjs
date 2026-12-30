// What a start spends its time on: from the page's opening to the title, and from Continue to the world. usage: node start_profile.mjs <url base> <out.json> [--query "debug"]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const [base, out] = process.argv.slice(2);
const query = process.argv.includes('--query') ? process.argv[process.argv.indexOf('--query') + 1] : 'debug';
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
const seed = await ctx.newPage();
await seed.goto(`${base}/tools/menu_shots.html`, { waitUntil: 'load' });
await seed.waitForFunction(() => window.labReady || window.labError, null, { timeout: 180000 });
await seed.close();
const page = await ctx.newPage();
const said = [];
page.on('console', (m) => /error|warn/i.test(m.type()) && said.push(`${m.type()}: ${m.text().slice(0, 300)}`));
page.on('pageerror', (e) => said.push(`PAGEERROR ${e.message}`));
await page.addInitScript(() => {
  const P = (window.__p = { links: [], long: [], marks: {}, fetched: [] });
  const proto = WebGL2RenderingContext.prototype;
  const [src, link, attach, status] = [proto.shaderSource, proto.linkProgram, proto.attachShader, proto.getProgramParameter];
  const sources = new WeakMap();
  const parts = new WeakMap();
  proto.shaderSource = function (s, text) { sources.set(s, text); return src.call(this, s, text); };
  proto.attachShader = function (p, s) { const l = parts.get(p) ?? []; l.push(s); parts.set(p, l); return attach.call(this, p, s); };
  proto.linkProgram = function (p) {
    const t = performance.now();
    const r = link.call(this, p);
    const frag = (parts.get(p) ?? []).map((s) => sources.get(s) ?? '');
    P.links.push({ at: Math.round(t), ms: +(performance.now() - t).toFixed(1), size: frag.map((f) => f.length), name: /#define SHADER_NAME (\S+)/.exec(frag.join('\n'))?.[1] ?? '', defines: [...(frag[1] ?? '').matchAll(/^#define (\S+)/gm)].map((m) => m[1]).filter((d) => !/^(SHADER_|HIGH|PI|varying|texture|gl_|saturate|white)/.test(d)).slice(0, 24).join(' '), canvas: `${this.canvas.width}x${this.canvas.height}` });
    return r;
  };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) P.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch { /* none */ }
});
const t0 = Date.now();
const log = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s ${s}`);
await page.goto(`${base}/?${query}`, { waitUntil: 'commit' });
await page.waitForSelector('.title-lines button.primary', { timeout: 120000 });
const title = await page.evaluate(() => performance.now());
log(`title's menu stands (page clock ${Math.round(title)} ms)`);
await page.waitForTimeout(3000);
const pressed = await page.evaluate(() => (document.querySelector('.title-lines button.primary').click(), performance.now()));
log('Continue pressed');
await page.waitForFunction(() => window.game && getComputedStyle(document.querySelector('canvas[data-veil]')).display === 'none', null, { timeout: 560000, polling: 500 });
const world = await page.evaluate(() => performance.now());
log(`the world is seen (${Math.round(world - pressed)} ms after)`);
const data = await page.evaluate(() => {
  const r = window.pipeline.renderer;
  const res = performance.getEntriesByType('resource').map((e) => ({ n: e.name.replace(location.origin, ''), at: Math.round(e.startTime), ms: Math.round(e.duration), kb: Math.round(e.decodedBodySize / 1024) }));
  return { p: window.__p, programs: r.info.programs.map((p) => ({ name: p.name, used: p.usedTimes, key: p.cacheKey.length })), memory: r.info.memory, heavy: res.filter((x) => x.kb > 200).sort((a, b) => b.kb - a.kb).slice(0, 400), bytes: res.reduce((s, x) => s + x.kb, 0), load: window.models?.load };
});
writeFileSync(out, JSON.stringify({ title, pressed, world, said, ...data }, null, 1));
log(`programs ${data.programs.length}, links ${data.p.links.length}, long tasks after Continue ${data.p.long.filter((l) => l[0] > pressed).reduce((s, l) => s + l[1], 0)} ms, read ${Math.round(data.bytes / 1024)} MB`);
await browser.close();
