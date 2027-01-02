/**
 * Photographs the kit of parts the chambers are built of (src/render/chambers/kit; docs/CHAMBERS.md) in small scenes (tools/kit/scenes.ts), drawn as the game draws them.
 * Needs Playwright (`PLAYWRIGHT_MODULE`) and the dev server.
 *
 *   node tools/kit_studio.mjs <out dir> [--url u] [--views a,b | --views x:y:z:tx:ty:tz[:fov]] [--bright 0.15] [--scale 1] [--skin name] [--dark] [--count] [--sheet n] [--name sheet] [scene ...]
 *
 * No scene: all of them. Views are each scene's own (all, unless named). `--bright` adds light to see a form by; `--dark` leaves the lantern out; `--count` prints each scene's
 * triangles by slot and the time it took to build. A sheet of the pictures, `--sheet` to a row (3), is written beside them.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: kit_studio.mjs <out dir> [--views a,b] [--bright b] [--count] [scenes]');
const VALUED = ['--views', '--bright', '--scale', '--sheet', '--url', '--skin', '--name'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(VALUED.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const want = args.filter((a, i) => i > 0 && !a.startsWith('--') && !taken.has(i));
mkdirSync(out, { recursive: true });

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('page error:', (e.stack ?? e.message).slice(0, 700)));
page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 600)));
const began = Date.now();
await page.goto(`${flag('--url', 'http://127.0.0.1:5173')}/tools/kit/studio.html`);
await page.waitForFunction(() => window.kitReady, null, { timeout: 240_000 });
console.log(`ready in ${((Date.now() - began) / 1000).toFixed(0)} s`);
const scenes = want.length ? want : await page.evaluate(() => window.kit.scenes);
const shots = [];
for (const id of scenes) {
  const n = await page.evaluate((s) => window.kit.count(s), id);
  if (args.includes('--count')) console.log(id, n.triangles, 'triangles', `${n.ms.toFixed(0)} ms`, JSON.stringify(n.bySlot));
  const views = args.includes('--views') ? flag('--views').split(',').filter((v) => v.includes(':') || n.views.includes(v)) : n.views;
  for (const view of views) {
    const url = await page.evaluate((s) => window.kit.shoot(s), { id, view, bright: Number(flag('--bright', 0)), scale: Number(flag('--scale', 1)), skin: flag('--skin'), ...(args.includes('--dark') && { lamp: false }) });
    writeFileSync(`${out}/${id}-${view.replaceAll(':', '_')}.png`, Buffer.from(url.split(',')[1], 'base64'));
    shots.push({ name: `${id} ${view}`, url });
  }
}
const cols = Math.min(shots.length, Number(flag('--sheet', 3)));
for (let from = 0, n = 0; from < shots.length; from += cols * 4, n++) {
  const url = await page.evaluate(async ({ shots, cols }) => {
    const [w, h] = [640, 360];
    const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(shots.length / cols) * h });
    const ctx = sheet.getContext('2d');
    for (const [i, s] of shots.entries()) {
      const img = new Image();
      img.src = s.url;
      await img.decode();
      const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
      ctx.drawImage(img, x, y, w, h);
      ctx.font = '13px monospace';
      ctx.fillStyle = '#fff';
      ctx.fillText(s.name, x + 6, y + 15);
    }
    return sheet.toDataURL('image/png');
  }, { shots: shots.slice(from, from + cols * 4), cols });
  const name = `${out}/${flag('--name', 'sheet')}-${n + 1}.png`;
  writeFileSync(name, Buffer.from(url.split(',')[1], 'base64'));
  console.log(name);
}
await browser.close();
