/**
 * Photographs the thing in the night sky (docs/OUTSIDENESS.md 4) at any second of its scene, from four fixed places in the running game, at the
 * game's own 640 x 360, and counts over a strip of it what the eye must be spared. The painting itself is worked on in the studio
 * (tools/claim_studio.mjs), which answers in seconds; this shows it where it stands. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`,
 * `CHROMIUM`). Without `--url` it serves the tree itself, as the files are now, and others' edits do not disturb it.
 *
 *   node tools/claim_shots.mjs <out dir> [--t 8,14,...] [--views campus,steeple,pool,road] [--look <file>] [--strip from,to,n] [--page]
 *        [--big 1] [--cols n] [--still] [--bud stage[:phase]] [--again stage] [--info] [--url http://127.0.0.1:5173] [--quick]
 *
 * It writes `<view>-<second>.png`, and all of them on `sheet.png` with the seconds under them.
 *   --look    another painting in the place of src/render/shaders/claimLook.ts (which is left alone) for this run
 *   --strip   a row of n pictures of one view's motion (`strip-<view>.png`), and what is counted over it (tools/claim/sheet.ts): the pictures of the strip
 *             alone, so take ten a second and more for the changes of brightness (8,10,20), or count in the studio
 *   --page    waits, the game closed meanwhile, and takes them all again each time the painting is saved, until `<out>/stop` is there
 *   --bud     what stays of it in later nights, at a stage of 1 to 4; --again the six seconds in which it opens (--t 0 to 6)
 *   --info    the draws, triangles and programs of the frame, with it and without
 */

import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ready, served, stand, VIEWS } from './claim/places.mjs';
import { blind, drawn, openGame, pageOptions, settle } from './shot_page.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
if (!args[0] || args[0].startsWith('--')) throw new Error('usage: claim_shots.mjs <out dir> [--t 8,14] [--views campus,steeple,pool,road] [--look <file>] [--strip from,to,n] [--page]');
const out = resolve(args[0]);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const views = flag('--views', flag('--view', Object.keys(VIEWS).join())).split(',');
const bud = flag('--bud', flag('--again', ''));
const strip = flag('--strip', '').split(',').filter(Boolean).map(Number);
const times = flag('--t', strip.length ? '' : bud ? '2' : '10,24,38,50,60,66').split(',').filter(Boolean).map(Number);
const look = flag('--look', '') && resolve(flag('--look', ''));
const big = Number(flag('--big', '1'));
mkdirSync(out, { recursive: true });
const save = (name, url) => writeFileSync(`${out}/${name}`, Buffer.from(url.split(',')[1], 'base64'));
const force = (t) => {
  const still = args.includes('--still');
  if (!bud) return { t, still };
  const [stage, phase] = bud.split(':').map(Number);
  return { stage, still, clock: t, ...(phase && { phase }), ...(args.includes('--again') && { again: t }) };
};

/** One picture, the scene held at a second of it. */
const shoot = async (page, view, f, label) => {
  await page.evaluate((c) => { window.sky.mesh.userData.atm.force.claim = c; }, f);
  await drawn(page, 2);
  await page.evaluate((s) => {
    const c = window.pipeline.shot();
    (window.__shots ??= []).push({ label: s, picture: c.getContext('2d').getImageData(0, 0, c.width, c.height) });
  }, label);
};

async function run(server) {
  const { browser, page } = await openGame(server.url, { ...pageOptions(args), errors: true });
  try {
    await ready(page);
    await page.evaluate(async () => {
      const { LAST_MINUTES } = await import('/src/render/moments.ts');
      LAST_MINUTES.every = 1e9; // (one picture of each place, taken as it is reached)
    });
    for (const view of views) {
      await stand(page, view);
      await settle(page, pageOptions(args).settle);
      await page.evaluate(async () => {
        const { LAST_MINUTES } = await import('/src/render/moments.ts');
        const next = () => new Promise((r) => requestAnimationFrame(r));
        window.sky.claim.minutes('keep');
        LAST_MINUTES.every = -1e9;
        await next();
        await next();
        LAST_MINUTES.every = 1e9;
        window.sky.claim.minutes('stop');
      });
      if (args.includes('--info')) await info(page, view);
      for (const t of times) await shoot(page, view, force(t), `${view} ${t} s`);
      if (strip.length === 3) {
        const [from, to, n] = strip;
        await page.evaluate(() => { window.__kept = [...(window.__kept ?? []), ...(window.__shots ?? [])]; window.__shots = []; });
        for (let i = 0; i < n; i++) { const t = from + ((to - from) * i) / Math.max(1, n - 1); await shoot(page, view, force(t), `${view} ${t.toFixed(2)} s`); }
        const r = await page.evaluate(async ({ cols, rate }) => {
          const { counter, sheet } = await import('/tools/claim/sheet.ts');
          const count = counter(rate);
          for (const s of window.__shots) count.add(s.picture);
          const url = sheet(window.__shots, cols);
          window.__shots = [];
          return { url, counts: count.counts() };
        }, { cols: Number(flag('--cols', String(Math.min(n, 5)))), rate: (n - 1) / Math.max(0.001, to - from) });
        save(`strip-${view}.png`, r.url);
        console.log(`${view} ${from} to ${to} s: ${JSON.stringify(r.counts)}`);
      }
      await blind(page, true);
      console.log(view);
    }
    const all = await page.evaluate(async ({ cols, big }) => {
      const { png, sheet } = await import('/tools/claim/sheet.ts');
      const shots = [...(window.__kept ?? []), ...(window.__shots ?? [])];
      return shots.length ? { sheet: sheet(shots, cols), pictures: shots.map((s) => ({ label: s.label, url: png(s.picture, big) })) } : null;
    }, { cols: Number(flag('--cols', String(times.length || 1))), big });
    if (all) {
      save('sheet.png', all.sheet);
      for (const p of all.pictures) { const [view, t] = p.label.split(' '); save(`${view}-${t.padStart(2, '0')}.png`, p.url); }
    }
  } finally {
    await browser.close();
  }
}

async function info(page, view) {
  for (const [name, f] of [['without', undefined], ['with', force(28)]]) {
    await page.evaluate((c) => { window.sky.mesh.userData.atm.force.claim = c; }, f);
    await drawn(page, 3);
    console.log(`${view} ${name} it: ${await page.evaluate(() => { const i = window.pipeline.renderer.info; return `${i.render.calls} draws, ${i.render.triangles} triangles, ${i.programs.length} programs, ${i.memory.textures} textures`; })}`);
  }
}

/** The game opened, photographed and closed again. */
async function once() {
  const server = await served(flag('--url', ''), root, look);
  try {
    await run(server);
  } finally {
    await server.close();
  }
}

await once();
if (args.includes('--page')) {
  const file = look || resolve(root, 'src/render/shaders/claimLook.ts');
  let was = statSync(file).mtimeMs;
  console.log(`waits for ${file} to be saved; ${out}/stop ends it`);
  while (!existsSync(`${out}/stop`)) {
    await new Promise((r) => setTimeout(r, 500));
    if (!existsSync(file) || statSync(file).mtimeMs === was) continue;
    was = statSync(file).mtimeMs;
    await once();
  }
}
process.exit(0);
