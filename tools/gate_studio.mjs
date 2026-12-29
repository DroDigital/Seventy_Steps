/**
 * Photographs the gates in the studio (tools/gates/studio.ts): the frame, the veil and the ground alone, in seconds, for work on them; how a gate
 * looks where it stands is tools/gate_shots.mjs. Needs Playwright (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`).
 *
 *   node tools/gate_studio.mjs <out.png> [--views front,near] [--cols 4] [--scale 1.6] [--width 512] [--gain 1] [--warm 3] [--flare in|out[:seconds into it]] [--walk seconds[:grey|automobile][:back][:across],...] [--me a:c] [--url u] <gate id | frame> ... | all | frames
 *
 * Writes one sheet of every gate asked for in every view (as gate_shots.mjs names them). `--me` stands the investigator there (metres out from the
 * veil and to the right), as `--me 30:0` for a gate asleep. `--walk 0.3,0.6,0.9` has them walk in on the game's own steps, a picture at each of those seconds after the step
 * into it (below 0: before it), riding or not, from the gate's back, or so many metres off the middle; the view `eye` is the game's own camera behind them.
 */

import { writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
const FLAGS = ['--views', '--cols', '--scale', '--width', '--gain', '--warm', '--flare', '--walk', '--me', '--url'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(FLAGS.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
const VIEWS = { eye: null, far: [22, 5, 2.0, 0, 0, 2.6], front: [8.5, 2.2, 1.9, 0, 0, 2.7], near: [4.6, -0.9, 1.75, 0, 0, 2.15], close: [2.4, 0.5, 1.7, 0, 0, 1.9], side: [4.2, 4.6, 1.8, 0, 0, 2.4], back: [-8, 2.4, 1.9, 0, 0, 2.7], square: [7.5, 0, 2.2, 0, 0, 2.9] };
const views = flag('--views', 'front').split(',').map((v) => (v.startsWith('p:') ? v.slice(2).split(':').map(Number) : VIEWS[v]));

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('page error:', e.message.slice(0, 600)));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 900)));
await page.goto(`${flag('--url', 'http://127.0.0.1:5173')}/tools/gates/studio.html`);
await page.waitForFunction(() => window.studioReady, null, { timeout: 120_000 });
const list = await page.evaluate((wants) => {
  const seen = new Set();
  return window.studio.gates.filter((g) => {
    const first = !seen.has(g.theme);
    seen.add(g.theme);
    return wants.includes('all') || wants.includes(g.id) || (first && (wants.includes('frames') || wants.includes(g.theme)));
  }).map((g) => ({ id: g.id, theme: g.theme }));
}, wants);
const shots = [];
for (const g of list) for (const view of views) for (const walk of flag('--walk', '').split(',')) {
  const t = Date.now();
  const me = flag('--me', '');
  shots.push({ name: `${g.theme} ${walk}`, url: await page.evaluate((s) => window.studio.shoot(s), { gate: g.id, view: view ?? null, walk: walk || undefined, flare: flag('--flare', undefined), gain: Number(flag('--gain', 1)), warm: Number(flag('--warm', 3)), scale: Number(flag('--scale', 1.6)), ...(me && { me: me.split(':').map(Number) }) }) });
  if (args.includes('--times')) console.log(g.id, `${((Date.now() - t) / 1000).toFixed(1)} s`);
}
const cols = Math.min(shots.length, Number(flag('--cols', 4)));
const url = await page.evaluate(async ({ shots, cols, w }) => {
  const h = Math.round((w * 9) / 16);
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
}, { shots, cols, w: Number(flag('--width', 512)) });
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
console.log(out);
await browser.close();
