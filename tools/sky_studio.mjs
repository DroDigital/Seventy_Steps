/**
 * Photographs the skies in the studio (tools/skies/studio.ts): a realm's sky, its far silhouettes and its mist over a flat of its ground, a second or two each, for work on them;
 * how a sky looks over its land is tools/sky_shots.mjs. Needs Playwright (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`).
 *
 *   node tools/sky_studio.mjs <out.png> [--views n,e,s,w,up,place,dusk] [--phase 0.35] [--weather clear] [--mind 0] [--t 30] [--cols 3] [--width 640] [--scale 1.6] [--bare] [--veil 0] [--times]
 *        [--set uName=0.5,...] [--each <dir>] [--url u] <region> ... | all
 *
 * One sheet of every realm asked for in every view (as tools/sky_shots.mjs names them; `ring`: n, e, s and w; also `p:<yaw>:<pitch>[:<up>[:<fov>]]`). Several of `--phase`, `--t` or
 * `--mind`, with commas, take each view at each. `--bare` leaves out the mist and the ground. `--veil` lays a bank of cloud across the moon. `--set` holds uniforms of the sky. `--each` writes each picture by itself too.
 *
 * A view may also be one of the realm's living wonders (render/wonders/; docs/SKIES.md, Part II): `w:<name>[:<out>[:<bear>[:<up>[:<fov>[:<nth>[:<rise>]]]]]]`, `out` metres from it (6), from `bear` degrees round it, the eye `up`
 * metres higher than it, looking `rise` metres (0) over it, over the land as it lies there (with nothing that stands on it; `--props`: with its trees, stones and houses; `--land`: with all that stands and grows there, and the sea). `--run` seconds (4) go by
 * before; `--frames` takes so many, `--gap` seconds of its life apart; `--walk` m/s he goes toward it meanwhile, and `--behind` so many metres after him the eye goes (0: it is his); with `--follow` the eye looks after it. `--at sign:out:bear` or `--at x:z`: where it is looked for. `--coded` leaves the sculpts out
 * (render/wonders/sculpts.ts), for the forms made in code in their place. `--wonders` has them in the plain views too. In the game: tools/wonder_shots.mjs.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { SPOTS } from './skies/spots.mjs';

const args = process.argv.slice(2);
const out = args[0];
const FLAGS = ['--views', '--phase', '--weather', '--mind', '--t', '--cols', '--width', '--scale', '--set', '--veil', '--each', '--url', '--frames', '--gap', '--run', '--walk', '--behind', '--at'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(FLAGS.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
const regions = wants.includes('all') || !wants.length ? Object.keys(SPOTS) : wants;
const views = flag('--views', 'n,e,s,w,up').split(',').flatMap((v) => (v === 'ring' ? ['n', 'e', 's', 'w'] : [v]));
const nums = (name, fallback) => String(flag(name, fallback)).split(',').map(Number);
const spotOf = (region) => (flag('--at') ? flag('--at').split(':').map((v) => (Number.isFinite(Number(v)) ? Number(v) : v)) : SPOTS[region]);
const set = Object.fromEntries(flag('--set', '').split(',').filter(Boolean).map((p) => [p.split('=')[0], Number(p.split('=')[1])]));

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('page error:', e.message.slice(0, 900)));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 1600)));
await page.addInitScript(() => { window.WebSocket = class extends EventTarget { send() {} close() {} }; }); // (a file changed while it is photographed does not reload it: the dev server cannot reach it)
await page.goto(`${flag('--url', 'http://127.0.0.1:5173')}/tools/skies/studio.html${args.includes('--coded') ? '?coded' : ''}`, { timeout: 180_000 });
await page.waitForFunction(() => window.studioReady, null, { timeout: 180_000 });
const shots = [];
for (const region of regions) for (const phase of nums('--phase', 0.35)) for (const mind of nums('--mind', 0)) for (const t of nums('--t', 30)) for (const view of views) {
  const moon = await page.evaluate((p) => window.studio.moon(p), phase);
  const D = Math.PI / 180;
  const YAW = { n: 0, e: -90, s: 180, w: 90, up: 0, top: 0, moon: moon / D, away: moon / D + 180, dusk: 121, place: 0 };
  if (view.startsWith('w:')) {
    const [name, away = 6, bear = 0, up = 0.5, fov = 66, nth = 0, rise = 0] = view.slice(2).split(':').map((v, i) => (i ? Number(v) : v));
    const all = await page.evaluate(([s, w]) => window.studio.shootWonder(s, w), [
      { region, at: spotOf(region), phase, weather: flag('--weather', 'clear'), mind, t, scale: Number(flag('--scale', 1.6)), bare: false, veil: Number(flag('--veil', 0)), set, props: args.includes('--props') },
      { name, out: away, bear, up, fov, nth, rise, run: Number(flag('--run', 4)), frames: Number(flag('--frames', 1)), gap: Number(flag('--gap', 0.5)), land: args.includes('--land'), walk: Number(flag('--walk', 0)), behind: Number(flag('--behind', 0)), follow: args.includes('--follow') },
    ]);
    if (!all.length) console.log(`${region} ${name}: none about`);
    for (const [k, shot] of all.entries()) {
      const key = [region, view.slice(2).replace(/[^\w.-]+/g, '_'), all.length > 1 && k].filter((v) => v !== false).join('-');
      shots.push({ name: `${key}  ${shot.mean.toFixed(3)}`, url: shot.png });
      if (args.includes('--each')) { mkdirSync(flag('--each'), { recursive: true }); writeFileSync(`${flag('--each')}/${key}.png`, Buffer.from(shot.png.split(',')[1], 'base64')); }
    }
    continue;
  }
  const free = view.startsWith('p:') ? view.slice(2).split(':').map(Number) : null;
  let [yaw, pitch, up, fov] = free ? [free[0], free[1], free[2] ?? 3.2, free[3] ?? 66] : [YAW[view], view === 'up' ? 58 : view === 'top' ? 88 : 17, 3.2, 66];
  if (view === 'place') [yaw, pitch] = await page.evaluate((s) => window.studio.place(s), { region, at: SPOTS[region] });
  const shot = await page.evaluate((s) => window.studio.shoot(s), { region, at: SPOTS[region], yaw, pitch, up, fov, phase, weather: flag('--weather', 'clear'), mind, t, scale: Number(flag('--scale', 1.6)), bare: args.includes('--bare'), veil: Number(flag('--veil', 0)), set, wonder: args.includes('--wonders'), props: args.includes('--props') });
  const name = [region, view.replace(/[^\w.-]+/g, '_'), nums('--phase', 0.35).length > 1 && `p${phase}`, nums('--mind', 0).length > 1 && `m${mind}`, nums('--t', 30).length > 1 && `t${t}`].filter(Boolean).join('-');
  shots.push({ name: `${name}  ${shot.mean.toFixed(3)}`, url: shot.png });
  if (args.includes('--times')) console.log(name, `${shot.ms.toFixed(0)} ms`, shot.mean.toFixed(4));
  if (args.includes('--each')) { mkdirSync(flag('--each'), { recursive: true }); writeFileSync(`${flag('--each')}/${name}.png`, Buffer.from(shot.png.split(',')[1], 'base64')); }
}
const cols = Math.min(shots.length, Number(flag('--cols', 3)));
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
}, { shots, cols, w: Number(flag('--width', 640)) });
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
console.log(out, shots.length);
await browser.close();
