/**
 * What the network that makes the films' picture finer is taught on (2026-12-27; train.py): moments of every scene, each drawn at 960 × 540 and at twice that, as they are printed and before
 * they are sharpened and their grain is laid. Writes for each `<scene>_<second>.low` and `.high` into a folder: the picture's light, half floats, its lowest row first.
 *   node tools/film/net/pairs.mjs <folder> [--each 8] [--pages 3] [scene ...]   (`npm run dev` running; env PORT, PLAYWRIGHT_MODULE)
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const args = process.argv.slice(2);
const option = (name, or) => {
  const i = args.indexOf(name);
  return i < 0 ? or : Number(args.splice(i, 2)[1]);
};
const [each, pages] = [option('--each', 8), option('--pages', 3)];
const [folder, ...only] = args;
mkdirSync(folder, { recursive: true });
const SMALL = 2.4; // (the game's own scale: 960 × 540)

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}/tools/film_shots.html?res=${SMALL}`);
  await page.waitForFunction('window.labReady || window.labError', null, { timeout: 200000 });
  return page;
};
/** In the page: the light of what is printed, as it is drawn at so many times the game's lines. */
const printed = ([id, t, scale]) => {
  const { pipeline, stage } = window.lab;
  const r = pipeline.renderer;
  const was = r.render;
  let light = null;
  pipeline.resize(true, scale);
  r.render = function (scene, camera) {
    was.call(r, scene, camera);
    if (!scene.children[0]?.material?.uniforms?.uPrint) return;
    const sheet = r.getRenderTarget();
    const all = new Uint16Array(sheet.width * sheet.height * 4);
    r.readRenderTargetPixels(sheet, 0, 0, sheet.width, sheet.height, all);
    light = new Uint16Array(all.length / 4);
    for (let i = 0; i < light.length; i++) light[i] = all[i * 4 + 3];
  };
  try {
    stage.draw(window.lab.scene(id), t, 0);
  } finally {
    r.render = was;
  }
  const bytes = new Uint8Array(light.buffer);
  let text = '';
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
};

const first = await open();
const scenes = await first.evaluate(() => Object.values(window.lab.scenes()).flatMap((f) => f.scenes.map(([id, seconds]) => [id, seconds])));
const jobs = scenes.filter(([id]) => !only.length || only.includes(id));
const work = async (page) => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const [id, seconds] = job;
    await page.evaluate((scene) => window.lab.ready(scene), id);
    for (let i = 0; i < each; i++) {
      const t = Number((((i + 0.5) * seconds) / each).toFixed(2));
      for (const [name, scale] of [['low', SMALL], ['high', SMALL * 2]]) writeFileSync(`${folder}/${id}_${t}.${name}`, Buffer.from(await page.evaluate(printed, [id, t, scale]), 'base64'));
      console.log(`${id} ${t}`);
    }
  }
};
await Promise.all([work(first), ...Array.from({ length: pages - 1 }, async () => work(await open()))]);
await browser.close();
