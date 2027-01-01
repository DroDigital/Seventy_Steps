/**
 * Photographs the sky over every realm (2026-12-31; docs/SKIES.md): from one open place in each, the whole way round at a man's height, overhead,
 * and as the game's own camera shows it over his shoulder. Two states of the game are held side by side by running it against each. Needs
 * Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/store_shots.mjs) and the dev server running (`npm run dev`).
 *
 *   node tools/sky_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--phase 0.35] [--weather clear] [--views n,e,s,w,up,play,moon] [--job 1/2]
 *        [--frames 1 --gap 600] [--info stats.jsonl] [--at sign:out:bear] [--eval "js"] [--quick | --near 1 --settle 2] [region ...]
 *
 * The views: `n`, `e`, `s`, `w` a bearing of the compass, the horizon low in the picture; `up` steep overhead, to the north; `moon` toward the moon (north
 * where there is none); `away` from it; `play` the game's own camera behind him, as he comes away from the stone; `p:<yaw>:<pitch>[:<up>[:<fov>]]` any other, in
 * degrees, `up` metres over the ground. `--phase` holds the night there (0 the gloaming, 0.35 the deep, 0.86 the grey before the dawn). `--frames` takes that
 * many of each view, `--gap` milliseconds of the game apart (what moves). `--at` stands him by another sign. Each picture is the game's own, 640 x 360. `--info`
 * appends a line for each: its mean brightness, and how many of the palette's colours the sky's part of it shows.
 */

import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { blind, drawn, frameInfo, lap, made, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';
import { SPOTS } from './skies/spots.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: sky_shots.mjs <out dir> [--url u] [--phase p] [--views n,e,s,w,up,play,moon] [region ...]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const phase = Number(flag('--phase', '0.35'));
const weather = flag('--weather', 'clear');
const views = flag('--views', 'n,e,s,w,up,play').split(',');
const [frames, gap] = [Number(flag('--frames', '1')), Number(flag('--gap', '600'))];
const info = flag('--info', '');
const at = flag('--at', '');
const script = flag('--eval', '');
const [part, parts] = flag('--job', '1/1').split('/').map(Number);
const page0 = pageOptions(args);
const taken = new Set(['--url', '--phase', '--weather', '--views', '--frames', '--gap', '--info', '--at', '--eval', '--job', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const named = args.slice(1).filter((a) => !a.startsWith('--') && !taken.has(a));
const regions = (named.length ? named : Object.keys(SPOTS)).filter((_, i) => i % parts === part - 1);
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ phase, weather, script }) => {
  const g = window.game;
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0; // no sanity distortion
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  setInterval(() => { // the night held where it was asked, and the weather
    if (!g.overworld) return;
    const need = (phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    Object.assign(g.overworld.weather, { kind: weather, want: weather, amount: weather === 'clear' ? 0 : 1, until: g.frame + 216000 });
    g.ecs.c.health.get(g.player.id).immortal = true;
  }, 50);
  const cam = window.camera; // a camera of the script's own over the game's (as tools/boss_shots.mjs)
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
  if (script) await (0, eval)(`(async () => { ${script} })()`);
}, { phase, weather, script });
lap('ready');

for (const region of regions) {
  const [sign, off, bear] = at ? at.split(':').map((v, i) => (i ? Number(v) : v)) : SPOTS[region];
  await blind(page, true);
  const spot = await page.evaluate(async ({ sign, off, bear, phase }) => {
    const g = window.game;
    const { teleport, discover, signPlace } = await import('/src/systems/checkpoints.ts');
    const { worldLayout } = await import('/src/world/placements.ts');
    const { moonDir } = await import('/src/render/nightFx.ts');
    for (const s of worldLayout().signs) discover(g, s.id); // (a lit sign, and no beacon over it)
    const s = signPlace(sign);
    const yaw = Math.atan2(s.x - s.rest.x, s.z - s.rest.z) + Math.PI + (bear || 0);
    const p = { x: s.rest.x + Math.sin(yaw) * (off || 0), z: s.rest.z + Math.cos(yaw) * (off || 0) };
    window.__cam = null;
    teleport(g, { ...p, yaw });
    window.world.update(p.x, p.z, 300000);
    const m = moonDir(phase);
    return { ...p, yaw, moon: Math.atan2(m.x, m.z) };
  }, { sign, off, bear, phase });
  await made(page);
  let first = true;
  for (const view of views) {
    await page.evaluate(async ({ spot, view }) => {
      const g = window.game;
      const { setSanity } = await import('/src/systems/sanity.ts');
      const { CAMERA_MODES } = await import('/src/data/cameraModes.ts');
      setSanity(g, 100);
      const D = Math.PI / 180;
      const YAW = { n: 0, e: -90, s: 180, w: 90, up: 0, moon: spot.moon / D, away: spot.moon / D + 180 }; // (yaw 0 faces +z, north; right is -x at yaw 0)
      if (view === 'play') {
        window.__cam = null;
        const { pitch } = CAMERA_MODES[g.camera.mode];
        Object.assign(g.camera, { yaw: spot.yaw, prevYaw: spot.yaw, pitch, prevPitch: pitch });
        return;
      }
      const free = view.startsWith('p:') ? view.slice(2).split(':').map(Number) : null;
      const [yaw, pitch, up, fov] = free ? [free[0], free[1], free[2] ?? 3.2, free[3] ?? 66] : [YAW[view], view === 'up' ? 58 : 17, 3.2, 66];
      const y = g.world.ground(spot.x, spot.z) + up;
      const d = [Math.sin(yaw * D) * Math.cos(pitch * D), Math.sin(pitch * D), Math.cos(yaw * D) * Math.cos(pitch * D)];
      window.__cam = { pos: [spot.x, y, spot.z], at: [spot.x + d[0] * 10, y + d[1] * 10, spot.z + d[2] * 10], fov };
    }, { spot, view });
    if (first) await settle(page, page0.settle);
    else await drawn(page, view === 'play' ? 3 : 2);
    first = false;
    for (let k = 0; k < frames; k++) {
      if (k) { await page.waitForTimeout(gap); await drawn(page, 1); }
      const shot = await page.evaluate(() => {
        const c = window.pipeline.shot();
        const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
        let sum = 0;
        const seen = new Set();
        for (let i = 0; i < data.length; i += 4) {
          sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
          if (i < data.length * 0.5) seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
        }
        return { png: c.toDataURL('image/png'), mean: Number((sum / (data.length / 4) / 255).toFixed(4)), colours: seen.size };
      });
      const key = `${region}-${view.replace(/[^\w.-]+/g, '_')}${frames > 1 ? `-${k}` : ''}`;
      writeFileSync(`${out}/${key}.png`, Buffer.from(shot.png.split(',')[1], 'base64'));
      if (info) appendFileSync(info, JSON.stringify({ key, mean: shot.mean, colours: shot.colours, ...(k ? {} : await frameInfo(page)) }) + '\n');
    }
  }
  lap(region);
  console.log(region);
}
await browser.close();
