/**
 * Photographs the Stairs of Slumber and the gulf about them in the studio (tools/gulf/studio.ts; docs/SLUMBER.md): a few seconds a picture, for work on them; how they look in the game is tools/room_shots.mjs.
 * Needs Playwright (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`).
 *
 *   node tools/gulf_studio.mjs <out.png> [--views in,back,high,play,turn,p:u:v:h:tu:tv:th] [--frames 1] [--gap 0.4] [--run 0] [--call] [--bare] [--gain 1] [--cols 3] [--width 640] [--scale 1.6]
 *        [--pick x:y] [--each <dir>] [--url u] <room> ... | all
 *
 * The rooms and the views are those of tools/room_shots.mjs, and two more: `play`, from behind and over one who goes down, and `turn`, the same as they look back up. `--call`: the winged ones come as the
 * `--pick 0.3:0.2` prints what stands at that point of each picture (from its left and its top, 0 to 1).
 * picture is begun (`--run` seconds before it). `--bare`: the gulf alone. `--gain` is for seeing form, never for judging light. One sheet of all of them; `--each` keeps each picture by itself too.
 */

import { mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
const FLAGS = ['--views', '--frames', '--gap', '--run', '--gain', '--cols', '--width', '--scale', '--each', '--url', '--fov', '--pick'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(FLAGS.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => { console.log('page error:', e.message.slice(0, 900)); if (!drawing) process.exit(1); });
let drawing = false;
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 1600)));
await page.addInitScript(() => { window.WebSocket = class extends EventTarget { send() {} close() {} }; }); // (a file changed while it is photographed does not reload it)
await page.goto(`${flag('--url', 'http://127.0.0.1:5173')}/tools/gulf/studio.html`, { timeout: 180_000 });
await page.waitForFunction(() => window.studioReady, null, { timeout: 180_000 });
const { halves, height } = await page.evaluate(() => ({ halves: window.studio.halves, height: window.studio.height }));
drawing = true;
const shots = [];
for (const room of wants.includes('all') ? Object.keys(halves) : wants) for (const view of flag('--views', 'in,back').split(',')) {
  const h = halves[room];
  const V = {
    in: [0, -h + 1.2, 1.9, 0, h, 3], back: [0, h - 1.2, 1.9, 0, -h, 3], up: [0, -h * 0.5, 1.6, 0, h * 0.3, height], high: [-h + 1.5, -h + 1.5, Math.min(height - 0.8, 6.5), h * 0.4, h * 0.4, 0.5],
    play: [0.5, -h + 1, 3.1, 0.2, h * 1.2, -2.6], turn: [0.5, h - 1, 0.4, 0.2, -h, 5.4],
  };
  const v = view.startsWith('p:') ? view.slice(2).split(':').map(Number) : V[view];
  const all = await page.evaluate((s) => window.studio.shoot(s), {
    room, eye: v.slice(0, 3), to: v.slice(3, 6), fov: Number(flag('--fov', 66)), scale: Number(flag('--scale', 1.6)), gain: Number(flag('--gain', 1)),
    run: Number(flag('--run', 0)), frames: Number(flag('--frames', 1)), gap: Number(flag('--gap', 0.4)), call: args.includes('--call'), bare: args.includes('--bare'),
  });
  if (flag('--pick')) for (const at of flag('--pick').split(',')) console.log(at, await page.evaluate(([x, y]) => window.studio.pick(x, y).join('\n'), at.split(':').map(Number)));
  for (const [k, shot] of all.entries()) {
    const name = [room, view.replace(/[^\w.-]+/g, '_'), all.length > 1 && k].filter((q) => q !== false).join('-');
    shots.push({ name: `${name}  ${shot.mean.toFixed(3)}`, url: shot.png });
    console.log(name, shot.mean.toFixed(4), `${shot.ms.toFixed(0)} ms`, `${shot.draws} draws`, `${(shot.faces / 1e6).toFixed(2)} M faces`);
    if (flag('--each')) { mkdirSync(flag('--each'), { recursive: true }); writeFileSync(`${flag('--each')}/${name}.png`, Buffer.from(shot.png.split(',')[1], 'base64')); }
  }
}
const url = await page.evaluate(async ({ shots, cols, w }) => {
  const h = Math.round((w * 9) / 16);
  const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(shots.length / cols) * h });
  const ctx = sheet.getContext('2d');
  for (const [i, s] of shots.entries()) {
    const img = new Image();
    img.src = s.url;
    await img.decode();
    const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
    ctx.imageSmoothingEnabled = w < img.width;
    ctx.drawImage(img, x, y, w, h);
    ctx.font = '12px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(s.name, x + 6, y + 14);
  }
  return sheet.toDataURL('image/png');
}, { shots, cols: Math.min(shots.length, Number(flag('--cols', 3))), w: Number(flag('--width', 640)) });
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
const laughs = await page.evaluate(() => window.studio.laughs);
if (laughs.length) console.log('laughs', laughs.slice(0, 8).join(' | '));
console.log(out, shots.length);
await browser.close();
