// Cuts the coats of the world's people for the films (2026-12-27): asks a page for each of them as a film has them, arms held out (tools/film_nets.page.js), and has one even net made of each coat
// (tools/film/cloth/nets.py): public/film/laid/nets.bin, that the game reads (src/render/film/coatNets.ts), and tools/film/cloth/trunks.json, what is under it, for whoever lets it fall
// (tools/film_lay.mjs, to be run after for every scene they are in). To be run again when a figure is made anew (tests/filmCoats.test.ts says so). `npm run dev` running; PLAYWRIGHT_MODULE as for
// tools/film_shots.mjs; PYTHON: one that has bpy, numpy, scipy and scikit-image; some ten minutes for all.
//   node tools/film_nets.mjs [--look <folder>]
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const look = process.argv.indexOf('--look');
const raw = mkdtempSync(join(tmpdir(), 'film-nets-'));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 320, height: 180 } });
page.on('pageerror', (e) => console.error(String(e).slice(0, 400)));
await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}/tools/film_shots.html?res=0.5`);
await page.waitForFunction('window.labReady || window.labError', null, { timeout: 110000 });
for (const who of await page.evaluate(async () => (await import('/tools/film_nets.page.js')).WHO)) {
  writeFileSync(join(raw, `${who}.json`), JSON.stringify(await page.evaluate(async (who) => (await import('/tools/film_nets.page.js')).rested(who), who)));
}
await b.close();
const { status } = spawnSync(process.env.PYTHON ?? 'python3', ['-I', 'tools/film/cloth/nets.py', raw, 'public/film/laid/nets.bin', 'tools/film/cloth/trunks.json', ...(look < 0 ? [] : ['--look', process.argv[look + 1]])], { stdio: ['ignore', 'inherit', 'ignore'] });
rmSync(raw, { recursive: true });
process.exit(status ?? 1);
