/**
 * Photographs somebody in the investigator's care in the running game, by night, as a player sees it (2026-12-29; docs/IN_YOUR_CARE.md 4.3 and 4.6): Zadok Allen on the North Wharf, and
 * whoever comes for him, as rows of frames so many game seconds apart. What they do is played to that moment first (tools/care_stage.ts), by nobody or by one of the players of the
 * tests. Needs Playwright with a Chromium and `npm run dev`.
 *
 *   node tools/care_shots.mjs <out> [--url http://127.0.0.1:5173] [--takes civil,sleeper,looks,...] [--hud] [--across 3] [--every 0.4] [--frames 9] [--bright]
 *
 * The takes, in the order in which they are best asked for: civil far talk sleeper looks dark three hat hauled minute hand lost after town shadow shadow_walks sea. --hud: the whole page
 * with its words and marks, and not the game's picture alone. --bright: for seeing form, never for judging light.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { blind, made, openGame, PAGE_FLAGS, pageOptions } from './shot_page.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const TAKES = ['--url', '--takes', '--across', '--every', '--frames', ...PAGE_FLAGS];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const [out] = args.filter((a, i) => !a.startsWith('--') && !TAKES.includes(args[i - 1]));
const across = Number(flag('--across', 3));
const hud = args.includes('--hud');
mkdirSync(out, { recursive: true });

/** The stage and the tests' players as one module; whatever is the game's stays the page's own, so that there is one night and not two. */
async function stage() {
  const { rolldown } = await import(pathToFileURL(createRequire(createRequire(import.meta.url).resolve('vite')).resolve('rolldown')).href);
  const made = await rolldown({
    input: join(ROOT, 'tools/care_stage.ts'),
    makeAbsoluteExternalsRelative: false,
    plugins: [{
      name: 'the-page-has-it',
      resolveId(source, importer) {
        if (source === 'vitest') return '\0nothing';
        if (!importer || !source.startsWith('.')) return null;
        const path = resolve(join(importer, '..'), source);
        if (!path.startsWith(join(ROOT, 'src') + '/')) return null;
        const file = [path, `${path}.ts`, join(path, 'index.ts')].find((f) => /\.\w+$/.test(f) && existsSync(f));
        return { id: file.slice(ROOT.length), external: true };
      },
      load: (id) => (id === '\0nothing' ? 'export const expect = () => { throw new Error("no test runs here"); };' : null),
    }],
  });
  const { output } = await made.generate({ format: 'es' });
  return output[0].code;
}

const code = await stage();
if (args.includes('--dry')) { // (whether it can be put together, without a browser)
  console.log([...new Set(code.match(/from "[^"]+"/g))].join('\n'));
  process.exit(0);
}
const { browser, page } = await openGame(flag('--url', 'http://127.0.0.1:5173'), { ...pageOptions(args), errors: true });
await page.route('**/__care_stage.js', (route) => route.fulfill({ contentType: 'text/javascript', body: code }));
await blind(page, true);
await page.evaluate(async (bright) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  if (bright) window.pipeline.post.uniforms.uGamma.value = 0.6;
  window.careStage = await import('/__care_stage.js');
  window.world.update(1030, 858, 300000);
}, args.includes('--bright'));
if (!hud) await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')));

const draw = async (n = 2) => {
  await page.evaluate(async (count) => {
    const r = window.pipeline.renderer;
    r.render = r.__draw;
    for (let i = 0; i < count; i++) await new Promise((done) => requestAnimationFrame(done));
  }, n);
  const url = hud ? `data:image/png;base64,${(await page.screenshot({ scale: 'css' })).toString('base64')}` : await page.evaluate(() => window.pipeline.shot().toDataURL('image/png'));
  await blind(page, true);
  return url;
};

for (const name of flag('--takes', 'civil,sleeper,looks,dark,hat,minute').split(',')) {
  try {
    const t = await page.evaluate(async (which) => {
      window.fxlab.hold(true);
      const one = window.careStage.take(which);
      one.start();
      return { frames: one.frames, every: one.every, film: !!one.film };
    }, name);
    await made(page);
    await page.waitForTimeout(1200);
    const [frames, every] = [Number(flag('--frames', t.frames)), Number(flag('--every', t.every))];
    const pics = [];
    for (let i = 0; i < frames; i++) {
      if (i) {
        await page.evaluate(([which, k]) => window.careStage.on(which, k), [name, i]);
        if (t.film) { // (a scene of the cinema's, or a talk, runs by the page's own clock)
          await page.evaluate(() => window.fxlab.hold(false));
          const from = await page.evaluate(() => window.game.frame);
          await page.waitForFunction(([was, n]) => window.game.frame >= was + n, [from, Math.round(every * 60)], { timeout: 60000 }).catch(() => {});
          await page.evaluate(() => window.fxlab.hold(true));
        } else for (let left = every; left > 1e-6; left -= 0.1) {
          await page.evaluate(async (s) => {
            window.careStage.go(s);
            window.fxlab.pass(s);
            await new Promise((done) => requestAnimationFrame(done)); // (the bodies are posed at every tenth, as they would be)
          }, Math.min(0.1, left));
        }
      }
      pics.push(await draw(i ? 1 : 3));
    }
    const sheet = await page.evaluate(async ([urls, n]) => {
      const ims = await Promise.all(urls.map(async (src) => { const im = Object.assign(new Image(), { src }); await im.decode(); return im; }));
      const cols = Math.min(n, ims.length);
      const cv = Object.assign(document.createElement('canvas'), { width: ims[0].width * cols, height: ims[0].height * Math.ceil(ims.length / cols) });
      ims.forEach((im, i) => cv.getContext('2d').drawImage(im, (i % cols) * im.width, Math.floor(i / cols) * im.height));
      return cv.toDataURL('image/png');
    }, [pics, across]);
    writeFileSync(`${out}/${name}${hud ? '_hud' : ''}.png`, Buffer.from(sheet.split(',')[1], 'base64'));
    console.log(`${out}/${name}${hud ? '_hud' : ''}.png`, await page.evaluate(() => window.careStage.isOver()));
  } catch (e) {
    console.log(`${name}: ${String(e).slice(0, 400)}`);
  }
}
await browser.close();
