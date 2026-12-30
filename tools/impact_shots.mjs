/**
 * Photographs what a blow does (docs/IMPACT.md), as rows of frames: a foe struck, or slain, by a weapon from a side; the investigator
 * struck by a foe; the investigator walking on through what the slain have left. The page's side of it is tools/impact/stage.js. Needs Playwright with a Chromium and `npm run dev`.
 *
 *   node tools/impact_shots.mjs <out dir> [options] kill|hit|cut:<foe>[#variant]:<weapon>:<move>:<from, degrees>[:<metres>] ... him:<foe>:<move>:<from> ... walk:<foe>:<weapon>:<move>
 *   `cut`: a kill, and then the stump and what came off, each from near by (`--near 0.55`, metres).
 *   options: --frames 0,6,12,20,32,50,90,150 (ticks after it landed)   --cols 4   --zoom 1   --url http://127.0.0.1:5173
 *            --far 4.6 --up 1.3 --aim 0.8 --side 90 (where the lens stands)   --bright 0.12 (light added to see form by; 0: the game's)
 *            --resolution 2 (times the game's 640 x 360; 1 shows what a player sees)   --crop 0.15,0.05,0.7,0.9
 *            --heap (all on one spot: the next foe falls on the last)   --aside 0.1 (`walk`: how far beside where the foe stood he walks by, metres: its pool may lie to one side)
 *   `FX_PAGE` keeps the page from one run to the next (tools/fx_page.mjs).
 *   e.g. kill:ghoul:axe:heavy1:0   hit:deep_one:cane:light1:90   kill:gug:cane:light1:0:3   him:ghoul:ghoul_rake:0
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = args.indexOf(name);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const numbers = (text) => text.split(',').map(Number);
const url = flag('--url', 'http://127.0.0.1:5173');
const frames = numbers(flag('--frames', '0,6,12,20,32,50,90,150'));
const [cols, zoom, bright, resolution] = [Number(flag('--cols', '4')), Number(flag('--zoom', '1')), Number(flag('--bright', '0.12')), Number(flag('--resolution', '2'))];
const view = Object.fromEntries(['far', 'up', 'aim', 'side', 'fov', 'near', 'aside'].map((k) => [k, flag(`--${k}`, '')]).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)]));
const cropped = flag('--crop', '');
const crop = numbers(cropped || '0.15,0.05,0.7,0.9');
const heap = args.includes('--heap') && args.splice(args.indexOf('--heap'), 1).length > 0;
const [out, ...wanted] = args;
if (!out || !wanted.length || wanted.some((w) => !/^(kill|hit|cut|him|walk):/.test(w))) throw new Error('usage: impact_shots.mjs <out dir> [options] kill|hit|cut:<foe>:<weapon>:<move>:<from>[:<metres>] | him:<foe>:<move>:<from> | walk:<foe>:<weapon>:<move> ...');
mkdirSync(out, { recursive: true });

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const kept = process.env.FX_PAGE;
const browser = kept ? await chromium.connectOverCDP(kept) : await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const context = kept ? browser.contexts()[0] ?? await browser.newContext() : await browser.newContext();
const page = context.pages()[0] ?? await context.newPage();
await page.setViewportSize({ width: 960, height: 540 });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 600)));
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GPU stall')) console.log(m.type(), m.text().slice(0, 400)); });
if (!page.url().startsWith(url) || !(await page.evaluate(() => !!window.__stage))) await page.goto(`${url}/?spawn=ghoul&debug`);
await page.evaluate(async (o) => (window.__stage = await import('/tools/impact/stage.js')).open(o), { resolution, bright });
for (const [i, what] of wanted.entries()) {
  const [kind, who, a, b, c, d] = what.split(':');
  const [foe, variant] = who.split('#');
  const spec = kind === 'him'
    ? { foe, variant, move: a, from: Number(b ?? 0), frames, view, crop, cols, zoom }
    : { foe, variant, weapon: a, move: b ?? 'light1', from: Number(c ?? 0), dist: Number(d ?? 1.5), kill: kind === 'kill', x: heap ? 0 : 6 * (i % 4) - 9, frames, view, // (each on ground of its own)
      crop: kind === 'cut' && !cropped ? undefined : crop, cols, zoom };
  const data = await page.evaluate(async ({ kind, spec }) => (await window.__stage[{ cut: 'parted', him: 'strikes', walk: 'walks' }[kind] ?? 'struck'](spec)).toDataURL('image/png'), { kind, spec });
  const file = join(out, `${what.replace(/[:#]/g, '_')}.png`);
  writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
  console.log(file);
}
await browser.close();
