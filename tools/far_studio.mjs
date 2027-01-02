/**
 * Photographs the far land and the sea alone (tools/far/studio.ts), in seconds, for work on them; how they look in the game is
 * tools/horizon_shots.mjs. Needs Playwright (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`).
 *
 *   node tools/far_studio.mjs <out.png> [--cols 2] [--width 640] [--phase 0.35] [--gain 1] [--fov 58] [--scale 1] [--overcast 0] [--flash 0] [--sanity 100] [--mist 1]
 *                             [--frames 1 --gap 1] [--show <sight> --at s] [--look deg] [--up deg] [--from x:z] [--h m] [--url u] [--times] <name or realm> ...
 *
 * The views are tools/far/views.mjs's; `--look`, `--up`, `--from`, `--h` and `--fov` turn them another way (`--look 0,40,80` takes each). All of them on one sheet.
 */

import { writeFileSync } from 'node:fs';
import { SHOTS } from './far/views.mjs';

const args = process.argv.slice(2);
const out = args[0];
const FLAGS = ['--cols', '--width', '--phase', '--gain', '--fov', '--scale', '--overcast', '--flash', '--sanity', '--frames', '--gap', '--show', '--at', '--look', '--up', '--from', '--h', '--url', '--time', '--mist'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const num = (name) => (args.includes(name) ? Number(flag(name)) : undefined);
const taken = new Set(FLAGS.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ timeout: 240_000, executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('page error:', e.message.slice(0, 1500)));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 1800)));
await page.goto(`${flag('--url', 'http://127.0.0.1:5173')}/tools/far/studio.html`, { timeout: 240_000 });
await page.waitForFunction(() => window.studioReady, null, { timeout: 240_000 });
const pick = SHOTS.filter((x) => !wants.length || wants.includes(x.name) || wants.includes(x.realm));
const shots = [];
for (const s of pick) for (const look of String(flag('--look', s.look)).split(',').map(Number)) {
  const t = Date.now();
  const o = { realm: s.realm, from: flag('--from') ? flag('--from').split(':').map(Number) : s.from, look, up: num('--up') ?? s.up, h: num('--h') ?? s.h, fov: num('--fov') };
  for (const k of ['phase', 'gain', 'overcast', 'flash', 'sanity', 'frames', 'gap', 'at', 'scale', 'time', 'mist']) if (num(`--${k}`) !== undefined) o[k] = num(`--${k}`);
  if (flag('--show')) o.show = flag('--show');
  const urls = await page.evaluate((o) => window.studio.shoot(o), o);
  urls.forEach((url, k) => shots.push({ name: `${s.name}${args.includes('--look') ? ` ${look}` : ''}${urls.length > 1 ? ` ${k}` : ''}`, url }));
  if (args.includes('--times')) console.log(s.name, `${((Date.now() - t) / 1000).toFixed(1)} s`);
}
const cols = Math.min(shots.length, Number(flag('--cols', 2)));
const url = await page.evaluate(async ({ shots, cols, w }) => {
  const h = Math.round((w * 9) / 16);
  const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(shots.length / cols) * h });
  const ctx = sheet.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (const [i, s] of shots.entries()) {
    const img = new Image();
    img.src = s.url;
    await img.decode();
    const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
    ctx.drawImage(img, x, y, w, h);
    ctx.font = '12px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(s.name, x + 5, y + 13);
  }
  return sheet.toDataURL('image/png');
}, { shots, cols, w: Number(flag('--width', 640)) });
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
console.log(out);
await browser.close();
