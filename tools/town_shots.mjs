/**
 * Photographs any place of the open world from the game itself (2026-11-28: the towns by their plans; tools/boss_shots.mjs photographs
 * the horrors' places): each shot is `name:region:x:z:h:tx:tz:th`, an eye at (x, z) of the region (metres from its south-west corner, as
 * data/sites.ts and data/regionFeatures.ts count them), `h` metres over the ground, looking at (tx, tz), `th` over the ground there.
 * Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/store_shots.mjs) and the dev server running (`npm run dev`).
 *
 *   node tools/town_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--hour gloaming] [--phase 0.85] [--bright 0.2] [--info stats.jsonl] <shot> [<shot> ...]
 *
 * The pictures are 1280 x 720 with no HUD and no sanity distortion; `--info` appends each frame's draw calls and triangles.
 */

import { appendFileSync, mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: town_shots.mjs <out dir> [--url u] [--hour h] [--bright b] name:region:x:z:h:tx:tz:th ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const hour = flag('--hour', 'gloaming');
const phase = flag('--phase', '');
const bright = Number(flag('--bright', '0'));
const info = flag('--info', '');
const shots = args.slice(1).filter((a) => /^[\w-]+:[\w-]+(:-?[\d.]+){6}$/.test(a));
mkdirSync(out, { recursive: true });

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
await page.goto(`${base}/?fresh&debug`);
await page.waitForFunction(() => window.game && window.world, null, { timeout: 180000 });
await page.waitForTimeout(8000);
await page.keyboard.press('Enter'); // the wake is skipped
await page.keyboard.press('h'); // the debug panel away
await page.evaluate(async ({ hour, phase, bright }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  const { HOUR_FROM } = await import('/src/systems/clock.ts');
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  // the night is held at the hour asked: its phase set by hurrying it on from where the game's own frames have it, each frame
  const hold = () => {
    const g = window.game;
    if (!g.overworld) return;
    const now = g.frame / SIM.hz;
    let need = ((phase ? Number(phase) : HOUR_FROM[hour] + 0.03) - CLOCK.start) * CLOCK.night - now;
    need = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    g.overworld.hurried = need;
  };
  setInterval(hold, 100);
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  // a camera of the script's own, over the game's (as the effects lab does): window.__cam = { pos: [x, y, z], at: [x, y, z], fov }
  const cam = window.camera;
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
}, { hour, phase, bright });

for (const shot of shots) {
  const [name, region, ...n] = shot.split(':');
  const [x, z, h, tx, tz, th] = n.map(Number);
  await page.evaluate(async ({ region, x, z, h, tx, tz, th }) => {
    const g = window.game;
    const { REGIONS } = await import('/src/data/regions.ts');
    const { regionRect } = await import('/src/world/worldMap.ts');
    const { teleport } = await import('/src/systems/checkpoints.ts');
    const r = regionRect(REGIONS.find((q) => q.id === region));
    const [e, t] = [[r.x0 + x, r.z0 + z], [r.x0 + tx, r.z0 + tz]];
    const back = Math.hypot(e[0] - t[0], e[1] - t[1]) || 1;
    teleport(g, { x: e[0] + ((e[0] - t[0]) / back) * 4, z: e[1] + ((e[1] - t[1]) / back) * 4, yaw: 0 }); // the investigator behind the eye
    g.ecs.c.health.get(g.player.id).immortal = true;
    window.world.update(t[0], t[1], 300000);
    window.world.update(e[0], e[1], 300000);
    window.__cam = { pos: [e[0], g.world.ground(e[0], e[1]) + h, e[1]], at: [t[0], g.world.ground(t[0], t[1]) + th, t[1]], fov: 62 };
  }, { region, x, z, h, tx, tz, th });
  for (let i = 0; i < 90; i++) { // until the chunks are made
    await page.waitForTimeout(1500);
    if (await page.evaluate(() => window.world.pending === 0).catch(() => false)) break;
  }
  await page.evaluate(() => { document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')); });
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${out}/${name}.png`, timeout: 300000 }); // (a software renderer may take a minute a frame in a town)
  if (info) {
    const n = await page.evaluate(() => ({ calls: window.pipeline.renderer.info.render.calls, triangles: window.pipeline.renderer.info.render.triangles }));
    appendFileSync(info, JSON.stringify({ shot: name, ...n }) + '\n');
  }
  console.log(`${out}/${name}.png`);
}
await browser.close();
