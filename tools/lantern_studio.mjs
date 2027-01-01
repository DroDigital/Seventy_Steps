/**
 * Photographs the lantern in its studio (tools/lantern/studio.ts): the investigator with it at his belt on a flat of a realm's ground, in seconds, for work on its brass, its
 * glass, its flame and its light; how it looks in the land is tools/lantern_shots.mjs. Needs Playwright (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`).
 *
 *   node tools/lantern_studio.mjs <out.png> [options] <view> ...
 *
 *   A view is one of  hip-side hip-front hip-back hip-q34 hip-top  macro-side macro-front macro-back macro-q34 macro-top  flame  play  man-side  pool  page page-lantern  alone (the lantern by itself, as the field
 *   guide shows it: `left` is how much of its oil is left, `hood` the second of its hood's coming down and going up),
 *   or five numbers a:off:up:fov:at (radians round from his front to his left, metres off and up from the flame, the lens, metres over the flame it looks at);
 *   and may carry its own settings after a comma, in place of the options: `macro-side,oil=petrol,speed=3.4,frames=6`.
 *   Settings (as options, `--oil petrol`, for every view): region, who (player | companion), oil, left, hood, gain, wind, rain, speed, turn, warm, frames, every, stops, scale, bright, hour
 *   On `page` and `page-lantern`, `turn` is how fast the reader turns him, radians a second: `page-lantern,turn=2.5,frames=6,every=6`.
 *   Options besides: --cols 4 --width 512 --url http://127.0.0.1:5173 --times
 */

import { writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
const SETTINGS = ['region', 'who', 'oil', 'left', 'hood', 'gain', 'wind', 'rain', 'speed', 'turn', 'warm', 'frames', 'every', 'stops', 'scale', 'bright', 'hour'];
const FLAGS = ['--cols', '--width', '--url', ...SETTINGS.map((s) => `--${s}`)];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(FLAGS.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
const TURN = { side: 1.45, front: 0.35, back: Math.PI - 0.35, q34: 0.9 };
const VIEWS = { play: [Math.PI, 3.2, 0.9, 62, 0.4], 'man-side': [1.45, 3.1, 0.3, 36, 0], pool: [Math.PI, 3.4, 5.6, 60, -0.7], flame: [1.45, 0.5, 0.03, 13, 0.012], page: [0, 1], 'page-lantern': [0, 4.2], alone: [0] };
for (const [k, t] of Object.entries(TURN)) Object.assign(VIEWS, { [`hip-${k}`]: [t, 0.95, 0.05, 34, 0.02], [`macro-${k}`]: [t, 0.62, 0.05, 32, 0.03] });
Object.assign(VIEWS, { 'hip-top': [1.2, 0.6, 0.75, 34, 0], 'macro-top': [1.2, 0.36, 0.45, 32, 0] });

const read = (v) => (v === 'none' ? null : v === 'true' ? true : v === 'false' ? false : Number.isNaN(Number(v)) ? v : Number(v));
const common = Object.fromEntries(SETTINGS.filter((s) => args.includes(`--${s}`)).map((s) => [s, read(flag(`--${s}`))]));
const shots = wants.map((w) => {
  const [name, ...own] = w.split(',');
  const view = VIEWS[name] ?? name.split(':').map(Number);
  if (view.some(Number.isNaN)) throw new Error(`no such view: ${name} (${Object.keys(VIEWS).join(' ')})`);
  return { label: w, ...common, ...Object.fromEntries(own.map((s) => s.split('=')).map(([k, v]) => [k, read(v)])), view, man: name === 'man-side' || name === 'pool' || name === 'play' ? true : undefined, page: name.startsWith('page'), alone: name === 'alone' };
});

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('page error:', e.message.slice(0, 900)));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 1800)));
const began = Date.now();
await page.goto(`${flag('--url', 'http://127.0.0.1:5173')}/tools/lantern/studio.html`);
await page.waitForFunction(() => window.studioReady, null, { timeout: 180_000 });
if (args.includes('--times')) console.log('ready', `${((Date.now() - began) / 1000).toFixed(1)} s`);
const pics = [];
for (const s of shots) {
  const t = Date.now();
  const got = await page.evaluate((q) => window.studio.shoot(q), s);
  got.forEach((url, i) => pics.push({ url, label: got.length > 1 ? `${s.label} +${i * (s.every ?? 4)}` : s.label }));
  if (args.includes('--times')) console.log(s.label, `${((Date.now() - t) / 1000).toFixed(1)} s`);
}
const cols = Math.min(pics.length, Number(flag('--cols', 4)));
const url = await page.evaluate(async ({ pics, cols, w }) => {
  const ims = [];
  for (const p of pics) {
    const img = new Image();
    img.src = p.url;
    await img.decode();
    ims.push(img);
  }
  const h = Math.round((w * ims[0].height) / ims[0].width);
  const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(ims.length / cols) * h });
  const ctx = sheet.getContext('2d');
  ims.forEach((img, i) => {
    const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
    ctx.imageSmoothingEnabled = w < img.width;
    ctx.drawImage(img, x, y, w, h);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(pics[i].label, x + 6, y + 15);
  });
  return sheet.toDataURL('image/png');
}, { pics, cols, w: Number(flag('--width', 512)) });
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
console.log(out);
await browser.close();
