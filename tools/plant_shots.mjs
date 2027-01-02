/**
 * Photographs a planted realm's growth in the running game (2027-01-01; docs/FLORA.md, "Planting a realm"): any place of the land by its own coordinates, through the game's own camera behind the investigator
 * or a free one; in rows of frames, to see it move; and about a fight, to see it go down. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/store_shots.mjs) and the dev server
 * (`npm run dev`). Tools/plant_studio.mjs is the quick look, at a plant or a piece of land with no game about it; this is the true one.
 *
 *   node tools/plant_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--phase 0.3] [--weather clear] [--mind 100] [--frames 1 --gap 250] [--info stats.jsonl] [--keep] [--quick | --near 1 --settle 2] <view> ...
 *
 * A view: `<name>=play:<x>,<z>:<yaw>[:<pitch>]`, the investigator at (x, z) looking `yaw` degrees round (0: toward +z), the camera `pitch` degrees down; `<name>=free:<x>,<z>,<up>:<yaw>:<down>[:<fov>]`, an
 * eye of the tool's own, `up` metres over the ground, looking `down` degrees; `<name>=sign:<sign>:<metres out>:<radians off>[:<camera's yaw off his back>]`, as tools/scene_shots.mjs stands him. `--keep`
 * leaves the foes as they are (else none comes at him); `--foe <id>` sets one before him, four metres off; with `--keep` it fights.
 */

import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { blind, drawn, frameInfo, lap, made, openGame, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: plant_shots.mjs <out dir> [--url u] [--phase p] <name>=<view> ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const [phase, mind, frames, gap, foe] = [Number(flag('--phase', '0.3')), Number(flag('--mind', '100')), Number(flag('--frames', '1')), Number(flag('--gap', '250')), flag('--foe', '')];
const [weather, info] = [flag('--weather', 'clear'), flag('--info', '')];
const views = args.slice(1).filter((a) => /^[\w.-]+=/.test(a)).map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1).split(':')]);
const page0 = pageOptions(args);
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ phase, weather, mind, keep }) => {
  const g = window.game;
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  const { setSanity } = await import('/src/systems/sanity.ts');
  const { worldLayout } = await import('/src/world/placements.ts');
  const { discover } = await import('/src/systems/checkpoints.ts');
  for (const s of worldLayout().signs) discover(g, s.id);
  setInterval(() => {
    if (!g.overworld) return;
    const need = (phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    Object.assign(g.overworld.weather, { kind: weather, want: weather, amount: weather === 'clear' ? 0 : 1, until: g.frame + 216000 });
    g.ecs.c.health.get(g.player.id).immortal = true;
    if (Math.abs(g.mind.sanity - mind) > 2) setSanity(g, mind);
    if (!keep) for (const [id, b] of g.ecs.c.brain) if (b.state === 'engage' && !g.ecs.c.fight.has(id)) b.state = 'idle';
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
}, { phase, weather, mind, keep: args.includes('--keep') });
lap('ready');

for (const [name, [kind, where, ...rest]] of views) {
  await blind(page, true);
  await page.evaluate(async ({ kind, where, rest }) => {
    const g = window.game;
    const { teleport, signPlace } = await import('/src/systems/checkpoints.ts');
    const { CAMERA_MODES } = await import('/src/data/cameraModes.ts');
    const D = Math.PI / 180;
    const num = rest.map(Number);
    window.__cam = null;
    let p;
    let yaw;
    let turn = 0;
    if (kind === 'sign') {
      const s = signPlace(where);
      yaw = Math.atan2(s.x - s.rest.x, s.z - s.rest.z) + Math.PI + (num[1] || 0);
      p = { x: s.rest.x + Math.sin(yaw) * (num[0] || 0), z: s.rest.z + Math.cos(yaw) * (num[0] || 0) };
      turn = num[2] || 0;
    } else {
      const [x, z] = where.split(',').map(Number);
      p = { x, z };
      yaw = (num[0] || 0) * D;
    }
    teleport(g, { ...p, yaw });
    window.world.update(p.x, p.z, 300000);
    const pitch = kind === 'play' && num[1] !== undefined ? num[1] * D : CAMERA_MODES[g.camera.mode].pitch;
    Object.assign(g.camera, { yaw: yaw + turn, prevYaw: yaw + turn, pitch, prevPitch: pitch });
    if (kind === 'free') {
      const up = Number(where.split(',')[2] ?? 2);
      const y = g.world.ground(p.x, p.z) + up;
      const down = (num[1] ?? 10) * D;
      window.__cam = { pos: [p.x, y, p.z], at: [p.x + Math.sin(yaw) * Math.cos(down) * 10, y - Math.sin(down) * 10, p.z + Math.cos(yaw) * Math.cos(down) * 10], fov: num[2] || 66 };
    }
  }, { kind, where, rest });
  await made(page);
  if (foe) await page.evaluate(async (id) => {
    const g = window.game;
    const { spawnCreature } = await import('/src/systems/creatures.ts');
    const me = g.ecs.c.transform.get(g.player.id);
    spawnCreature(g, id, { x: me.pos.x + Math.sin(me.yaw) * 4, z: me.pos.z + Math.cos(me.yaw) * 4, yaw: me.yaw + Math.PI });
  }, foe).catch((e) => console.log('no foe:', e.message));
  await page.waitForTimeout(1200);
  await settle(page, page0.settle);
  for (let k = 0; k < frames; k++) {
    if (k) { await blind(page, true); await page.waitForTimeout(gap); await blind(page, false); await drawn(page, 2); }
    const shot = await page.evaluate(() => {
      const c = window.pipeline.shot();
      const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      return { png: c.toDataURL('image/png'), mean: Number((sum / (data.length / 4) / 255).toFixed(4)) };
    });
    const key = `${name}${frames > 1 ? `-${k}` : ''}`;
    writeFileSync(`${out}/${key}.png`, Buffer.from(shot.png.split(',')[1], 'base64'));
    if (info && !k) appendFileSync(info, JSON.stringify({ key, mean: shot.mean, ...(await frameInfo(page)), plants: await page.evaluate(() => window.world.plants?.info() ?? null) }) + '\n');
  }
  lap(name);
  console.log(name);
}
await browser.close();
