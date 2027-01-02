/**
 * Photographs what was sculpted for the plantings (2027-01-01; data/stands.ts; docs/FLORA.md) on its own land in the running game: the ones named are stood side by side before a free eye, each at the height it
 * was sculpted, turned a little from the last. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/store_shots.mjs) and the dev server running (`npm run dev`).
 *
 *   node tools/stand_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--phase 0.35] [--weather clear] [--at sign:out:bear] [--tall m] [--out m] [--up m] [--many 3] [--quick] <id> ...
 *
 * One picture for each id: `--many` of it in a row, `--out` metres off (by its height, unsaid), the eye `--up` metres high.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, lap, made, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

/** Where each is looked at: a sign, metres out from its stone, radians off the straight way out. */
const WHERE = {
  skunk_cabbage: 'arkham_heath:24:0.4', nurse_log: 'vermont_dark:22:0.3', abyss_garden: 'rlyeh_deck:20:0.3', sea_lilies: 'rlyeh_deck:20:0.3', cycad_stump: 'pnakotus_camp:24:0.4', calamite: 'pnakotus_camp:24:0.4',
  cave_grove: 'knyan_tsath:30:0.4', fungus_rods: 'yuggoth_pitch:24:0.4', croziers: 'dream_wood:20:0.3', wrack_cedar: 'innsmouth_reef:22:0.3', rime_crag: 'mountains_camp:24:0.4', black_roots: 'wood_clearing:18:0.3',
};
const HIGH = { skunk_cabbage: 1.1, nurse_log: 1.25, abyss_garden: 1.5, cycad_stump: 1.5, calamite: 4.6, cave_grove: 9, fungus_rods: 1.7, croziers: 2.1, wrack_cedar: 2.4, sea_lilies: 2, rime_crag: 2.9, black_roots: 1.5 };

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: stand_shots.mjs <out dir> [--url u] [--phase p] <id> ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const [phase, mind] = [Number(flag('--phase', '0.35')), 100];
const weather = flag('--weather', 'clear');
const many = Number(flag('--many', '3'));
const page0 = pageOptions(args);
const taken = new Set(['--url', '--phase', '--weather', '--at', '--tall', '--out', '--up', '--many', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const asked = args.slice(1).filter((a) => !a.startsWith('--') && !taken.has(a));
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ phase, weather, mind }) => {
  const g = window.game;
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  const { setSanity } = await import('/src/systems/sanity.ts');
  setInterval(() => {
    if (!g.overworld) return;
    const need = (phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    Object.assign(g.overworld.weather, { kind: weather, want: weather, amount: weather === 'clear' ? 0 : 1, until: g.frame + 216000 });
    g.ecs.c.health.get(g.player.id).immortal = true;
    if (Math.abs(g.mind.sanity - mind) > 2) setSanity(g, mind);
    if (window.__only !== false) for (const [id, b] of g.ecs.c.brain) if (b.state === 'engage' && !g.ecs.c.fight.has(id)) b.state = 'idle'; // (nobody comes at him while he sits for his picture)
  }, 50);
  const cam = window.camera;
  const [original, where] = [cam.updateMatrixWorld.bind(cam), cam.getWorldPosition.bind(cam)];
  cam.getWorldPosition = (t) => { const v = window.__cam; return v ? t.set(...v.pos) : where(t); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
    original(force);
  };
}, { phase, weather, mind });
lap('ready');

let here = '';
for (const id of asked) {
  const where = flag('--at', WHERE[id]);
  if (!where) throw new Error(`no such sculpt: ${id}`);
  const [sign, off, bear] = where.split(':').map((v, i) => (i ? Number(v) : v));
  const tall = Number(flag('--tall', HIGH[id]));
  const far = Number(flag('--out', String(1.2 + tall * 1.9))), up = Number(flag('--up', String(Math.min(1.7, 0.5 + tall * 0.6))));
  await blind(page, true);
  if (here !== where) {
    here = where;
    await page.evaluate(async ({ sign, off, bear }) => {
      const g = window.game;
      const { teleport, discover, signPlace } = await import('/src/systems/checkpoints.ts');
      const { worldLayout } = await import('/src/world/placements.ts');
      for (const s of worldLayout().signs) discover(g, s.id);
      const s = signPlace(sign);
      const yaw = Math.atan2(s.x - s.rest.x, s.z - s.rest.z) + Math.PI + (bear || 0);
      const p = { x: s.rest.x + Math.sin(yaw) * (off || 0), z: s.rest.z + Math.cos(yaw) * (off || 0) };
      window.__cam = null;
      window.__at = { ...p, yaw };
      teleport(g, { ...p, yaw });
      window.world.update(p.x, p.z, 300000);
    }, { sign, off, bear });
    await made(page);
  }
  const lies = await page.evaluate(({ id, tall, far, up, many }) => {
    const g = window.game, { x, z, yaw } = window.__at, side = [-Math.cos(yaw), Math.sin(yaw)], gap = tall * 1.15;
    const spots = [...Array(many).keys()].map((k) => {
      const across = (k - (many - 1) / 2) * gap, on = far + 1 + (k % 2) * tall * 0.3;
      const [px, pz] = [x + Math.sin(yaw) * on + side[0] * across, z + Math.cos(yaw) * on + side[1] * across];
      return { id, x: px, y: g.world.ground(px, pz) - 0.03 * tall, z: pz, tall: tall * (1 - 0.14 * (k % 3)), yaw: yaw + Math.PI + k * 1.7, seed: (k * 0.37) % 1 };
    });
    window.world.stands.set('studio', spots);
    const mid = spots[Math.floor(many / 2)], from = [x + Math.sin(yaw), z + Math.cos(yaw)];
    window.__cam = { pos: [from[0], Math.max(mid.y, g.world.ground(from[0], from[1])) + up, from[1]], at: [mid.x, mid.y + tall * 0.42, mid.z], fov: 58 };
    return spots.length;
  }, { id, tall, far, up, many });
  await page.waitForTimeout(2500);
  await settle(page, page0.settle);
  const png = await page.evaluate(() => window.pipeline.shot().toDataURL('image/png'));
  writeFileSync(`${out}/${id}.png`, Buffer.from(png.split(',')[1], 'base64'));
  lap(id);
  console.log(id, lies);
}
await browser.close();
