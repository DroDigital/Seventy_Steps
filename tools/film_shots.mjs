/**
 * Photographs the films (2026-12-25, data/film.ts): any scene at any second, in its own set with no world made, so a picture costs a
 * second or two. A contact sheet of them all is laid beside them (sheet.png).
 *
 *   PLAYWRIGHT_MODULE=… node tools/film_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--res 2] [--jobs 3] [--each 1] [--print off] [scene[@seconds,seconds…] ...]
 *
 * `--each n`: n moments of each shot (the middle, or spread through it), for the scenes named without seconds; no scenes: all of them.
 * `--print off`: before the films' print (data/filmStock.ts). `--res`: the picture's size over the game's own 400 × 225. `npm run dev` must be running. Needs Playwright (PLAYWRIGHT_MODULE).
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: film_shots.mjs <out dir> [--url u] [--res n] [--jobs n] [--each n] [scene[@t,t] ...]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(['--url', '--res', '--jobs', '--each', '--print'].flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const asked = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
const url = flag('--url', 'http://127.0.0.1:5173');
const each = Number(flag('--each', '1'));
mkdirSync(out, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.error('page:', m.text().slice(0, 400)));
  page.on('pageerror', (e) => console.error('page:', String(e).slice(0, 600)));
  await page.goto(`${url}/tools/film_shots.html?res=${flag('--res', '2')}&print=${flag('--print', 'on')}`);
  await page.waitForFunction('window.labReady || window.labError', null, { timeout: 60000 });
  const error = await page.evaluate('window.labError');
  if (error) throw new Error(error);
  return page;
};
const first = await open();
const films = await first.evaluate('lab.scenes()');
const all = Object.values(films).flatMap((f) => f.scenes);
console.log(Object.entries(films).map(([id, f]) => `${id}: ${f.seconds.toFixed(1)} s, ${f.scenes.map(([s, n]) => `${s} ${n.toFixed(1)}`).join(', ')}`).join('\n'));
const jobs = (asked.length ? asked : all.map(([id]) => id)).map((a) => {
  const [id, at] = a.split('@');
  const scene = all.find(([s]) => s === id);
  if (!scene) throw new Error(`no scene ${id}`);
  if (at) return { id, times: at.split(',').map(Number) };
  let from = 0;
  return { id, times: scene[2].flatMap((dur) => ((from += dur), Array.from({ length: each }, (_, i) => +(from - dur + (dur * (i + 0.5)) / each).toFixed(2)))) };
});
const done = [];
const work = async (page) => {
  for (let job = jobs.shift(); job; job = jobs.shift())
    for (const t of job.times) {
      const r = await page.evaluate(([id, at]) => window.lab.shoot(id, at), [job.id, t]);
      const file = join(out, `${job.id}_${t.toFixed(1).padStart(4, '0')}.png`);
      writeFileSync(file, Buffer.from(r.png.split(',')[1], 'base64'));
      done.push({ name: `${job.id} ${t}`, png: r.png, key: [all.findIndex(([s]) => s === job.id), t] });
      console.log(`${file} ${r.ms} ms, ${r.calls} draws`);
    }
};
await Promise.all([first, ...(await Promise.all(Array.from({ length: Math.min(jobs.length, Number(flag('--jobs', '3'))) - 1 }, open)))].map(work));
done.sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1]);
const page = await browser.newPage({ viewport: { width: 1290, height: 100 } });
await page.setContent(`<body style="margin:0;background:#111;color:#bbb;font:12px sans-serif;display:grid;grid-template-columns:repeat(3,430px)">${done.map((d) => `<figure style="margin:3px"><img src="${d.png}" width="424"><figcaption>${d.name}</figcaption></figure>`).join('')}`);
await page.screenshot({ path: join(out, 'sheet.png'), fullPage: true });
await browser.close();
