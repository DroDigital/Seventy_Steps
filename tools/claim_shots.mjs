/**
 * Photographs the thing in the night sky (docs/OUTSIDENESS.md 4) at any second of its scene, or as it stands in later nights, from six fixed places in the running game, at the
 * game's own 640 x 360, and counts over a strip of it what the eye must be spared. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`). Without `--url` it serves the tree
 * itself, as the files are now, and others' edits do not disturb it.
 *
 *   node tools/claim_shots.mjs <out dir> [--t 8,14,...] [--views steeple,yard,bank,shore,road,pool,quad] [--strip from,to,n] [--big 1] [--cols n] [--still]
 *        [--rest stage[:phase]] [--again seal|step] [--with '{"near":0.3}'] [--info] [--url http://127.0.0.1:5173] [--quick]
 *   node tools/claim_shots.mjs <out dir> --play 0.5,3,6,...,74.5 [--hush 2,7] [--away 30] [--close front,face,hand,side,boots,ring,round,off [--closeat 20,50]] [--views bank]
 *
 * It writes `<view>-<second>.png`, and those of a view on `<view>.png` with the seconds under them, as soon as the view is done: a run that dies has lost one view.
 *   --strip   a row of n pictures of one view's motion (`strip-<view>.png`), and what is counted over it (tools/claim/sheet.ts): take ten a second and more for the changes of brightness (8,10,20)
 *   --rest    what stays of it in later nights, at a stage of 1 to 4 (and an hour of the night, 0.7 to 0.97); with --again, as it comes near for a seal or for a step: --t are the seconds of that
 *   --with    anything of how it stands (data/claimCourse.ts `ClaimNow`) laid over that
 *   --play    the scene as the game plays it, held at these seconds of it: its own lens, his body, its words (`play-<view>.png`); --hush: seconds of the silence before it; --away: he looks away
 *             from it at that second; --close: each (or those at --closeat) once more from near him
 *   --info    the draws and triangles of the frame, and how long this machine takes to draw it, with it and without
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileOf, play, ready, served, stand, VIEWS } from './claim/places.mjs';
import { blind, drawn, openGame, pageOptions, settle } from './shot_page.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
if (!args[0] || args[0].startsWith('--')) throw new Error('usage: claim_shots.mjs <out dir> [--t 8,14] [--views steeple,yard,bank,shore,road,pool,quad] [--strip from,to,n] [--rest stage[:phase]] [--again seal|step]');
const out = resolve(args[0]);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const views = flag('--views', flag('--view', Object.keys(VIEWS).join())).split(',');
const rest = flag('--rest', '');
const again = flag('--again', '');
const strip = flag('--strip', '').split(',').filter(Boolean).map(Number);
const played = flag('--play', '').split(',').filter(Boolean).map(Number);
const times = flag('--t', strip.length || played.length ? '' : again ? '5' : rest ? '0' : '10,24,38,48,54,58,62,69').split(',').filter(Boolean).map(Number);
const laid = JSON.parse(flag('--with', '{}'));
const big = Number(flag('--big', '1'));
mkdirSync(out, { recursive: true });
const save = (name, url) => writeFileSync(`${out}/${name}`, Buffer.from(url.split(',')[1], 'base64'));
/** What the sky is asked for at a second (render/skyForce.ts `ClaimForce`). */
const force = (t) => {
  const own = { still: args.includes('--still'), with: laid };
  if (!rest && !again) return { t, ...own };
  const [stage, phase] = (rest || '2').split(':').map(Number);
  return { stage, clock: 40 + t, ...(phase && { phase }), ...(again && { again: t, what: again }), ...own };
};
const asks = (page, f) => page.evaluate((c) => { window.sky.mesh.userData.atm.force.claim = c; }, f);

/** One picture, the scene held at a second of it. */
const shoot = async (page, f, label) => {
  await asks(page, f);
  await drawn(page, 2);
  await page.evaluate((s) => {
    const c = window.pipeline.shot();
    (window.__shots ??= []).push({ label: s, picture: c.getContext('2d').getImageData(0, 0, c.width, c.height) });
  }, label);
};

/** The pictures of a view, written down and let go. */
async function keep(page, view) {
  const all = await page.evaluate(async ({ cols, big }) => {
    const { png, sheet } = await import('/tools/claim/sheet.ts');
    const shots = window.__shots ?? [];
    window.__shots = [];
    return shots.length ? { sheet: sheet(shots, cols), pictures: shots.map((s) => ({ label: s.label, url: png(s.picture, big) })) } : null;
  }, { cols: Number(flag('--cols', String(times.length || 1))), big });
  if (!all) return;
  save(`${fileOf(view)}.png`, all.sheet);
  for (const p of all.pictures) save(`${fileOf(view)}-${p.label.split(' ')[1].padStart(2, '0')}.png`, p.url);
}

async function info(page, view) {
  for (const [name, f] of [['without', undefined], ['with', force(times[0] ?? 40)]]) {
    await asks(page, f);
    await drawn(page, 4);
    console.log(`${view} ${name} it: ${await page.evaluate(async () => {
      const next = () => new Promise((r) => requestAnimationFrame(r));
      const gl = window.pipeline.renderer.getContext();
      const began = performance.now();
      for (let i = 0; i < 6; i++) { await next(); gl.finish(); }
      const i = window.pipeline.renderer.info;
      return `${i.render.calls} draws, ${i.render.triangles} triangles, ${i.programs.length} programs, ${i.memory.textures} textures, ${((performance.now() - began) / 6).toFixed(0)} ms a frame`;
    })}`);
  }
}

const server = await served(flag('--url', ''), root);
const { browser, page } = await openGame(server.url, { ...pageOptions(args), errors: true });
try {
  await ready(page);
  for (const view of views) {
    await stand(page, view);
    await settle(page, pageOptions(args).settle);
    if (args.includes('--info')) await info(page, view);
    for (const t of times) await shoot(page, force(t), `${view} ${t} s`);
    await keep(page, view);
    if (played.length) {
      const all = [];
      const list = (name) => flag(name, '').split(',').filter(Boolean);
      await play(page, { seconds: played, hushed: list('--hush').map(Number), away: Number(flag('--away', '-1')), near: list('--close'), ...(args.includes('--closeat') && { nearAt: list('--closeat').map(Number) }) }, async (label) => {
        const picture = await page.screenshot(); // (with the words over it)
        writeFileSync(`${out}/play-${fileOf(view)}-${label.replace(/ /g, '_')}.png`, picture);
        all.push({ label: `${view} ${label}`, url: `data:image/png;base64,${picture.toString('base64')}` });
      });
      await blind(page, true); // (or the sheet waits for a frame of the game between each two of its pictures)
      save(`play-${fileOf(view)}.png`, await page.evaluate(async ({ all, cols }) => {
        const { sheet } = await import('/tools/claim/sheet.ts');
        const shots = [];
        for (const { label, url } of all) {
          const image = await createImageBitmap(await (await fetch(url)).blob());
          const c = new OffscreenCanvas(640, 360).getContext('2d');
          c.drawImage(image, 0, 0, 640, 360);
          shots.push({ label, picture: c.getImageData(0, 0, 640, 360) });
        }
        return sheet(shots, cols);
      }, { all, cols: Number(flag('--cols', '4')) }));
    }
    if (strip.length === 3) {
      const [from, to, n] = strip;
      for (let i = 0; i < n; i++) {
        const t = from + ((to - from) * i) / Math.max(1, n - 1);
        await shoot(page, force(t), `${view} ${t.toFixed(2)} s`);
      }
      const r = await page.evaluate(async ({ cols, rate }) => {
        const { counter, sheet } = await import('/tools/claim/sheet.ts');
        const count = counter(rate);
        for (const s of window.__shots) count.add(s.picture);
        const url = sheet(window.__shots, cols);
        window.__shots = [];
        return { url, counts: count.counts() };
      }, { cols: Number(flag('--cols', String(Math.min(n, 5)))), rate: (n - 1) / Math.max(0.001, to - from) });
      save(`strip-${fileOf(view)}.png`, r.url);
      console.log(`${view} ${from} to ${to} s: ${JSON.stringify(r.counts)}`);
    }
    await asks(page, undefined);
    await blind(page, true);
    console.log(view);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
