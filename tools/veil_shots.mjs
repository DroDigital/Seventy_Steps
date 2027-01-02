/**
 * Photographs the world coming apart and together (src/render/passage.ts; docs/VEIL.md) over kept pictures of the game, at the instants asked for: rows
 * of frames, quickly (the running game takes minutes to a film). With `--journey` it is a whole one, with the deep under it: from the frame to `--to`, with the
 * times `{"closes":1,"waits":1.6,"after":0.18,"opens":1.1}` or any of them; `--alone`: the deep without the world over it. Needs Playwright
 * (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`).
 *
 *   node tools/veil_shots.mjs <out.png> --frames <dir> [--url u] [--way travel|gate|death|dream] [--open] [--long 1] [--at 0,.1,.2] [--look '{"near":4}']
 *        [--journey '{}'] [--to frame] [--alone] [--eye .56,.74] [--light .3,.6,.7] [--scale 1] [--cols 4] [--width 640] [--seed 7] [--calm] <frame ...>
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(['--frames', '--url', '--way', '--long', '--at', '--look', '--eye', '--scale', '--cols', '--seed', '--journey', '--to', '--light', '--width'].flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const [out, ...names] = args.filter((a, i) => !a.startsWith('--') && !taken.has(i));
const [dir, base, long] = [flag('--frames', '.'), flag('--url', 'http://127.0.0.1:5173'), Number(flag('--long', '1'))];
const at = flag('--at', '0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1,1.1').split(',').map(Number);
const numbers = (text) => text?.split(',').map(Number);
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const scale = Number(flag('--scale', '1'));
const page = await browser.newPage({ viewport: { width: 640 * scale, height: 360 * scale } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 600)));
page.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 1500)));
await page.route('**/frames/*', (r) => r.fulfill({ body: readFileSync(join(dir, r.request().url().split('/').pop())) }));
for (let i = 0; i < 2; i++) await page.goto(`${base}/tools/veil_shots.html`);
await page.waitForFunction(() => window.lab || window.labError, null, { timeout: 60000 });
const wrong = await page.evaluate(() => window.labError);
if (wrong) throw new Error(wrong);
const shots = [];
for (const name of names) {
  console.log(name, JSON.stringify(await page.evaluate((n) => window.lab.load(n), name)));
  if (flag('--to')) await page.evaluate((n) => window.lab.load(n), flag('--to'));
  const o = { way: flag('--way', 'travel'), look: JSON.parse(flag('--look', '{}')), eye: numbers(flag('--eye', '.56,.74')), light: numbers(flag('--light')), seed: Number(flag('--seed', '7')), calm: args.includes('--calm') };
  for (const t of at) {
    const said = args.includes('--journey')
      ? await page.evaluate(([n, opts, when]) => window.lab.journey(n, opts, when), [name, { ...o, to: flag('--to'), alone: args.includes('--alone'), ...JSON.parse(flag('--journey')) }, t])
      : await page.evaluate(([n, opts]) => window.lab.draw(n, opts), [name, { ...o, go: args.includes('--open') ? -1 : 1, at: t, long }]);
    if (said) console.log(said.slice(0, 2000));
    shots.push({ label: `${name} ${t}`, png: (await page.screenshot()).toString('base64') });
  }
}
const cols = Number(flag('--cols', '4'));
const width = Number(flag('--width', 640 * scale));
const sheet = await browser.newPage({ viewport: { width: cols * (width + 4), height: 100 } });
await sheet.setContent(`<body style="margin:0;background:#555;display:grid;grid-template-columns:repeat(${cols},${width}px);gap:4px">${shots.map((s) => `<div style="position:relative"><img src="data:image/png;base64,${s.png}" style="display:block;width:${width}px"><b style="position:absolute;left:4px;top:2px;font:12px monospace;color:#ff0">${s.label}</b></div>`).join('')}`);
await sheet.screenshot({ path: out, fullPage: true });
await browser.close();
