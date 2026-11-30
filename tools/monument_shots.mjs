/**
 * Photographs the monuments from the game itself (data/monuments.ts; docs/MONUMENTS.md): from the ground before its front (`front`),
 * from above and to one side (`high`), and from within, looking about its heart (`inside`). Needs Playwright with a Chromium (not a
 * dependency of the game: `PLAYWRIGHT_MODULE` and `CHROMIUM` point at yours, as in tools/boss_shots.mjs) and the dev server running.
 *
 *   node tools/monument_shots.mjs <out dir> [--views front,high,inside] [--url http://127.0.0.1:5173] [--hour gloaming] [--bright 0.2] [--size 960x540] [monument id or region ...]
 *
 * Start the dev server afresh before a run: after a file is edited while it runs, the page and this script are served different copies
 * of a changed module, and the script finds no monuments (it says so and stops).
 *
 * No ids: every monument. The pictures are 960 x 540 with no HUD and no sanity distortion; `--bright` adds light to see a place by. A
 * software renderer is slow (a view takes about ten seconds) and flatter than a real GPU.
 */

import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: monument_shots.mjs <out dir> [--views a,b] [--url u] [--hour h] [--bright b] [ids or regions]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const views = flag('--views', 'front,high').split(',');
const base = flag('--url', 'http://127.0.0.1:5173');
const hour = flag('--hour', 'gloaming');
const bright = Number(flag('--bright', '0'));
const taken = new Set(['--views', '--url', '--hour', '--bright', '--size'].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const want = args.slice(1).filter((a) => !a.startsWith('--') && !taken.has(a));
mkdirSync(out, { recursive: true });

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const [width, height] = flag('--size', '960x540').split('x').map(Number);
const page = await browser.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
await page.goto(`${base}/?fresh&debug`);
await page.waitForFunction(() => window.game && window.world, null, { timeout: 180000 });
await page.waitForTimeout(8000);
await page.keyboard.press('Enter'); // the wake is skipped
await page.keyboard.press('h'); // the debug panel away
await page.evaluate(async ({ hour, bright }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  const { HOUR_FROM } = await import('/src/systems/clock.ts');
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  setInterval(() => { // the night held at the hour asked
    const g = window.game;
    if (!g.overworld) return;
    let need = (HOUR_FROM[hour] + 0.03 - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    g.mind.sanity = 100;
  }, 100);
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  const cam = window.camera; // a camera of the script's own, over the game's: window.__cam = { pos, at, fov }
  const original = cam.updateMatrixWorld.bind(cam);
  // the sky, the far silhouettes and the mist find the eye by the camera's world position: the script's eye, not the game's (2026-11-29: the sky's dome
  // stood thirty metres under a raised eye, and the half of it below its horizon showed as a dark slab over the land)
  const where = cam.getWorldPosition.bind(cam);
  cam.getWorldPosition = (t) => { const v = window.__cam; return v ? t.set(...v.pos) : where(t); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== (v.fov ?? 60)) { cam.fov = v.fov ?? 60; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
    if (bright) worldUniforms.uAmbient.value.addScalar(bright);
    original(force);
  };
}, { hour, bright });

const list = await page.evaluate(async (want) => {
  const { monumentPlaces } = await import('/src/world/monumentPlan.ts');
  return monumentPlaces().filter((m) => !want.length || want.includes(m.def.id) || want.includes(m.region)).map((m) => ({ id: m.def.id, x: m.x, z: m.z, y: m.y, r: m.radius, fx: m.front.x, fz: m.front.z, top: Math.max(...m.props.map((p) => p.y - m.y + p.h)) }));
}, want);

if (!list.length) throw new Error(want.length ? `no monument or realm named ${want.join(', ')} (or the dev server has served a changed module twice: start it afresh)` : 'the game holds no monuments: start the dev server afresh');

for (const m of list) {
  for (const view of views) {
    await page.evaluate(async ({ m, view }) => {
      const g = window.game;
      const { teleport } = await import('/src/systems/checkpoints.ts');
      const [lx, lz] = [-m.fz, m.fx]; // to the left of its front
      const at = (a, c) => [m.x + m.fx * a + lx * c, m.z + m.fz * a + lz * c];
      const far = at(m.r + 60, 30); // the investigator stands off, out of the picture
      teleport(g, { x: far[0], z: far[1], yaw: 0 });
      g.ecs.c.health.get(g.player.id).immortal = true;
      window.world.update(m.x, m.z, 300000);
      const ground = (p) => g.world.ground(p[0], p[1]);
      const tall = Math.max(8, m.top);
      if (view === 'high') {
        const e = at(m.r * 1.1 + tall * 0.9, m.r * 0.7);
        window.__cam = { pos: [e[0], m.y + m.r * 0.6 + tall * 0.5, e[1]], at: [m.x, m.y + tall * 0.42, m.z], fov: 55 };
      } else if (view === 'inside') {
        const e = at(m.r * 0.35, 1.5);
        window.__cam = { pos: [e[0], ground(e) + 1.8, e[1]], at: [m.x - m.fx * 4, m.y + Math.min(6, tall * 0.4), m.z - m.fz * 4], fov: 70 };
      } else {
        const e = at(m.r + 6 + tall * 0.6, -m.r * 0.25);
        window.__cam = { pos: [e[0], ground(e) + 1.8, e[1]], at: [m.x, m.y + tall * 0.42, m.z], fov: 62 };
      }
    }, { m, view });
    for (let i = 0; i < 90; i++) { // until the chunks are made
      await page.waitForTimeout(1200);
      if (await page.evaluate(() => window.world.pending === 0).catch(() => false)) break;
    }
    await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}/${m.id}-${view}.png`, timeout: 180000 });
    console.log(`${m.id} ${view}`);
  }
}
await browser.close();
