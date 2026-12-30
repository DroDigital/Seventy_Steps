/**
 * Photographs the HUD of the running game at a desktop's and at a phone's sizes (2026-12-30), from the same views, so that two versions of the game can be laid
 * side by side. It asks the page for nothing but what `?debug` puts on `window`, so it takes a finished build (`npm run preview`) as well as `npm run dev`.
 *
 *   node tools/hud_sizes.mjs <out dir> [--url http://localhost:5173] [--sizes desktop,phone] [--scene sign|foe|boss] [state ...]
 *
 * One scene a run: the world is made once and stands still while the HUD goes on (tools/shot_page.mjs, `blind`). Pictures: <out dir>/<size>_<state>.png.
 * `foe` and `boss` are the arena's (`?spawn=`). For every state of the HUD, without the world's cost: tools/hud_lab.mjs.
 */

import { mkdirSync } from 'node:fs';
import { blind, drawn } from './shot_page.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const out = args[0];
if (!out || out.startsWith('--')) {
  throw new Error('usage: hud_sizes.mjs <out dir> [--url u] [--sizes a,b] [--scene sign|foe|boss] [state ...]');
}
const taken = new Set(['--url', '--sizes', '--scene'].map((f) => args.indexOf(f) + 1).filter((i) => i > 0));
const asked = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
const base = flag('--url', 'http://localhost:5173');
const scene = flag('--scene', 'sign');
mkdirSync(out, { recursive: true });

/** Width and height in the page's pixels, and how many of the screen's go to one. */
const SIZES = {
  desktop: [1280, 720, 1],
  full: [1920, 1080, 1],
  phone: [844, 390, 2],
  small: [667, 375, 2],
  upright: [390, 844, 2],
};
const sizes = flag('--sizes', 'desktop,phone').split(',');

const USUAL = { reagent: 4, reagentMax: 4, ammo: 6, rounds: 12, laudanum: 2, oil: 0, echoes: 0, insight: 0 };
/** Each state: what holds the investigator so (health and stamina as shares), what is told as it begins, and how long it is left to settle. */
const STATES = {
  rest: { hp: 1, st: 1, sanity: 100 },
  uneasy: { hp: 0.8, st: 0.9, sanity: 58, oil: 3, reagent: 3 },
  fractured: { hp: 0.5, st: 0.35, sanity: 33, reagent: 2, ammo: 3 },
  unmoored: { hp: 0.7, st: 0.8, sanity: 9, laudanum: 0 },
  critical: { hp: 0.14, st: 0.3, sanity: 38, reagent: 2, ammo: 0, rounds: 0 },
  rich: { hp: 1, st: 0.9, sanity: 88, reagent: 10, reagentMax: 10, laudanum: 4, oil: 5, rounds: 24, echoes: 128450, insight: 27 },
  quest: { hp: 1, st: 1, sanity: 100, quests: { sleepers: 9, witch_house: 4 } },
  loot: {
    hp: 1, st: 1, sanity: 100, oil: 5, reagent: 3, echoes: 1240, insight: 6,
    tell: [['LootRefused', { item: 'oil' }], ['Looted', { item: 'reagent', n: 1, worth: 0 }], ['Looted', { item: 'rounds', n: 3, worth: 0 }], ['Looted', { item: 'gold', n: 1, worth: 60 }], ['Looted', { item: 'leaf', n: 1, worth: 0 }]],
  },
  notice: { hp: 0.9, st: 1, sanity: 90, tell: [['Notice', { text: 'The door is sealed. Something on the other side has been waiting for you to try it.' }]] },
  foe: { scene: 'foe', hp: 0.7, st: 0.6, sanity: 80, lock: true },
  boss: { scene: 'boss', hp: 0.6, st: 0.5, sanity: 55, lock: true },
};
const PAGES = { sign: '/?fresh&debug&relief=0', foe: '/?spawn=deep_one&debug&relief=0', boss: '/?spawn=hastur&debug&relief=0' }; // (the surface relief is no part of the HUD, and is minutes of making on a slow computer)
const names = asked.length ? asked : Object.keys(STATES).filter((n) => (STATES[n].scene ?? 'sign') === scene);

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const drawing = process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']; // (a Mac always has a graphics card: a picture a second instead of one in forty)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: [...drawing, '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: SIZES[sizes[0]][0], height: SIZES[sizes[0]][1] }, deviceScaleFactor: SIZES[sizes[0]][2] }); // (as sharp as the first size's screen: photograph a phone in a run of its own)
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
await page.goto(base + PAGES[scene]);
await page.waitForFunction(() => window.game && window.cinema && window.pipeline, null, { timeout: 45000 }); // (the arena has no `world`)
await blind(page, true);
await page.evaluate(() => {
  window.settings.fxCap = 0; // the HUD is what is photographed: no distortion of the picture behind it
  for (const d of document.querySelectorAll('body > div')) if (/fx cap|H hides/i.test(d.textContent ?? '')) d.style.display = 'none';
  const g = window.game;
  const bands = [['lucid', 70], ['uneasy', 40], ['fractured', 15], ['unmoored', -1]];
  setInterval(() => {
    const h = window.__hold;
    if (!h) return;
    const [body, breath] = [g.ecs.c.health.get(g.player.id), g.ecs.c.stamina.get(g.player.id)];
    body.hp = Math.max(1, Math.round(body.max * h.hp));
    breath.value = breath.max * h.st;
    Object.assign(g.mind, { sanity: h.sanity, insight: h.insight, band: bands.find(([, floor]) => h.sanity > floor)[0] });
    for (const k of ['reagent', 'reagentMax', 'ammo', 'rounds', 'laudanum', 'oil', 'echoes']) g.player[k] = h[k];
    if (window.cinema.active) window.cinema.skip();
  }, 16);
});
for (let i = 0; i < 240 && !(await page.evaluate(() => !window.world || window.world.pending === 0)); i++) await page.waitForTimeout(250);
await blind(page, false);
await page.waitForFunction(() => {
  if (window.veil) return !window.veil.active && !window.veil.says; // (the world is whole, and the line said on the way here read)
  const old = document.querySelector('canvas[data-veil]'); // (a game from before 2026-12-28)
  return !old || old.style.display === 'none';
}, null, { timeout: 45000 }).catch(() => console.log('the veil did not lift')); // (it waits for the first frames)
await blind(page, true);
console.log(await page.evaluate(() => { const gl = window.pipeline.renderer.getContext(); const info = gl.getExtension('WEBGL_debug_renderer_info'); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'renderer unknown'; }));

for (const size of sizes) {
  const [width, height] = SIZES[size];
  await page.setViewportSize({ width, height });
  for (const name of names) {
    const { quests, tell, lock, ...hold } = STATES[name];
    await page.evaluate(({ held, marks, held_on }) => {
      const g = window.game;
      window.__hold = held;
      for (const [id, stage] of Object.entries(marks ?? {})) g.overworld.quests.set(id, stage);
      if (held_on) {
        const foe = [...g.ecs.c.brain].map(([id]) => id).find((id) => id !== g.player.id);
        if (foe !== undefined) g.lock.target = foe;
      }
    }, { held: { ...USUAL, ...hold }, marks: quests, held_on: lock });
    await page.waitForTimeout(2000);
    if (tell) {
      await page.evaluate((list) => list.forEach(([event, payload]) => window.game.events.emit(event, { entity: window.game.player.id, into: window.game.player.id, ...payload })), tell);
      await page.waitForTimeout(700);
    }
    await blind(page, false);
    await drawn(page, 3);
    await page.screenshot({ path: `${out}/${size}_${name}.png` });
    await blind(page, true);
    console.log(`${size} ${name}`);
  }
}
await browser.close();
