/**
 * Photographs the game's water from the game itself (2026-12-23, docs/WATER.md): the sea at its shores, calm and in a storm, the pools and the
 * river of the horrors' courts, a boss's flood, the dungeons' wells, canal and standing water, and the puddles of a wet street. Needs Playwright
 * with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/boss_shots.mjs) and the dev server running (`npm run dev`).
 *
 *   node tools/water_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--phase 0.35] [--bright 0] [--gain 1] [--frames 1 --gap 700]
 *                              [--info stats.jsonl] [--quick | --near 1 --settle 2] [name or group ...]
 *
 * No names: every shot of SHOTS below; `sea`, `pool`, `room`, `rain`, `flood` and `surge` name a group. `--frames` takes a few, `--gap` milliseconds apart, to
 * see the water move; `--gain` multiplies the finished picture, to read what is dark (never how it looks); `--info` appends the frame's counts.
 */

import { appendFileSync, mkdirSync } from 'node:fs';
import { blind, frameInfo, lap, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

/**
 * A shot: `eye` and `at` are [x, z, height] in the world, the height over the ground there or the sea, whichever is higher (`at`'s likewise);
 * `boss` puts both in that horror's court instead ([along its front, to its left, height over the court]); `room` in a dungeon's room ([u, v, height
 * over its floor]); `realm` whose look a sea far from land is seen in; `me` where the investigator stands with the lantern (beside the eye if not said), in the same frame.
 */
const SHOTS = [
  { name: 'shore_hub', group: 'sea', eye: [-4, -7, 1.7], at: [22, -34, 0.2] },
  { name: 'shore_wash', group: 'sea', eye: [70, -9, 1.7], at: [74, -15, -0.2] },
  { name: 'shore_innsmouth', group: 'sea', eye: [1033, 454, 1.7], at: [1075, 480, 0.4] },
  { name: 'sea_moonpath', group: 'sea', eye: [522, 1034, 2.2], at: [513, 1074, 0.2], phase: 0.9, realm: 'hub' },
  { name: 'sea_storm', group: 'sea', eye: [1034, 462, 2.4], at: [1075, 455, 0.6], weather: 'storm' },
  { name: 'sea_rlyeh', group: 'sea', eye: [1016, 2134, 2.6], at: [980, 2120, 0.4], realm: 'rlyeh' },
  { name: 'sea_dream_dawn', group: 'sea', eye: [-162, 4616, 2.2], at: [-150, 4660, 0.4], phase: 0.9, realm: 'dreamlands' },
  { name: 'pool_martins', group: 'pool', boss: 'martins_beach_horror', eye: [-25, 4, 1.8], at: [-34, -4, -0.4] },
  { name: 'pool_nug', group: 'pool', boss: 'nug', eye: [10, -16, 2], at: [21, -23, -0.3] },
  { name: 'pool_bokrug', group: 'pool', boss: 'bokrug', eye: [-42, 0, 2.0], at: [-58, 6, -0.4] },
  { name: 'pool_rlyeh', group: 'pool', boss: 'cthulhu', eye: [44, 26, 1.8], at: [56, 38, -0.3] },
  { name: 'river_blackman', group: 'pool', boss: 'black_man', eye: [43, 1, 2.2], at: [42, 24, -0.6] },
  { name: 'flood', group: 'flood', boss: 'bokrug', eye: [6, 0, 2.4], at: [-10, 8, 0.4], flood: true },
  { name: 'surge', group: 'surge', eye: [68, 2, 1.8], at: [80, 2, 1.3], surge: true },
  { name: 'well_witch', group: 'room', room: 'witch_house/cistern', eye: [2.2, -2.2, 2.3], at: [-0.6, 0.6, -3] },
  { name: 'canal_redhook', group: 'room', room: 'red_hook_vaults/canal', eye: [0.6, -3.4, 1.7], at: [5, 2.5, -2.3] },
  { name: 'tomb_flooded', group: 'room', room: 'swamp_tomb/flooded', eye: [0, -6, 1.7], at: [0, 2, 0] },
  { name: 'tomb_vault', group: 'room', room: 'swamp_tomb/boss', eye: [6, -2, 1.7], at: [10, 6, 0] },
  { name: 'hall_drowned', group: 'room', room: 'yhanthlei/drowned', eye: [0, -5, 1.8], at: [0, 3, 0] },
  { name: 'puddles_arkham', group: 'rain', sign: 'arkham_streets', eye: [0, 5, 1.8], at: [0, 16, 0], weather: 'rain' },
];

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: water_shots.mjs <out dir> [--url u] [--phase p] [name or group ...]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const phase = Number(flag('--phase', '0.35'));
const bright = Number(flag('--bright', '0'));
const gain = Number(flag('--gain', '1'));
const [frames, gap] = [Number(flag('--frames', '1')), Number(flag('--gap', '700'))];
const info = flag('--info', '');
const page0 = pageOptions(args);
const taken = new Set(['--url', '--phase', '--bright', '--gain', '--frames', '--gap', '--info', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ bright }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  const { REGIONS } = await import('/src/data/regions.ts');
  for (const r of REGIONS) window.game.overworld.told.add('seen:' + r.id); // (no realm's card over a picture)
  window.settings.fxCap = 0;
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  window.__phase = 0.35;
  setInterval(() => { // the night held at the hour asked, and the weather, and a flood if one is asked for
    const g = window.game;
    if (!g.overworld) return;
    const need = (window.__phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    const kind = window.__weather ?? 'clear';
    Object.assign(g.overworld.weather, { kind, want: kind, amount: kind === 'clear' ? 0 : 1, until: g.frame + 216000 });
  }, 60);
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  const cam = window.camera;
  const original = cam.updateMatrixWorld.bind(cam);
  const where = cam.getWorldPosition.bind(cam);
  cam.getWorldPosition = (t) => { const v = window.__cam; return v ? t.set(...v.pos) : where(t); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== (v.fov ?? 62)) { cam.fov = v.fov ?? 62; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
    if (bright) worldUniforms.uAmbient.value.addScalar(bright);
    if (window.__flood) Object.assign(window.game.reality, { flood: 1, floodAt: window.__flood }); // (as the frame is drawn: the fight's own step lets a flood go when no horror holds it)
    original(force);
  };
}, { bright });

for (const s of SHOTS.filter((x) => !wants.length || wants.includes(x.name) || wants.includes(x.group))) {
  await blind(page, true);
  const found = await page.evaluate(async ({ s, phase }) => {
    const g = window.game;
    [window.__cam, window.__flood, window.__phase, window.__weather] = [null, null, s.phase ?? phase, s.weather ?? 'clear'];
    const { worldLayout } = await import('/src/world/placements.ts');
    const { teleport, signPlace } = await import('/src/systems/checkpoints.ts');
    const { DIRS } = await import('/src/world/worldMap.ts');
    const { floorRange } = await import('/src/world/dungeonKit.ts');
    const { WORLD } = await import('/src/data/tuning.ts');
    if (s.realm && g.overworld) g.overworld.region = s.realm; // (open water is no realm's: the game keeps the look of the last one stood in)
    let put = (a, b, h) => [a, Math.max(g.world.ground(a, b), WORLD.seaLevel) + h, b];
    if (s.boss) {
      const a = worldLayout().arenas.find((x) => x.bosses[0] === s.boss);
      if (!a) return false;
      const f = a.front;
      put = (u, c, h) => [a.x + f.x * u - f.z * c, a.y + h, a.z + f.z * u + f.x * c];
      if (s.flood) window.__flood = { x: a.x, z: a.z, radius: a.radius, y: a.y };
    } else if (s.room) {
      const [id, room] = s.room.split('/');
      const r = worldLayout().dungeons.find((d) => d.layout.def.id === id)?.layout.rooms.find((q) => q.def.id === room || (room === 'boss' && q.def.boss));
      if (!r) return false;
      const ax = DIRS[r.axis];
      const floor = floorRange(r)[1];
      put = (u, v, h) => [r.x + ax.x * v + ax.z * u, floor + h, r.z + ax.z * v - ax.x * u];
    } else if (s.sign) {
      const sign = signPlace(s.sign);
      const dir = Math.atan2(sign.rest.x - sign.x, sign.rest.z - sign.z);
      const [fx, fz] = [Math.sin(dir), Math.cos(dir)];
      put = (u, v, h) => { const [x, z] = [sign.rest.x + fx * v + fz * u, sign.rest.z + fz * v - fx * u]; return [x, g.world.ground(x, z) + h, z]; };
    }
    const [eye, at] = [put(...s.eye), put(...s.at)];
    const [dx, dz] = [at[0] - eye[0], at[2] - eye[2]];
    const n = Math.hypot(dx, dz) || 1;
    const me = s.me ? put(...s.me) : [eye[0] - (dx / n) * 0.5 + (dz / n) * 1.5, 0, eye[2] - (dz / n) * 0.5 - (dx / n) * 1.5]; // beside the eye, out of the picture, its lantern on what is photographed
    teleport(g, { x: me[0], z: me[2], yaw: Math.atan2(at[0] - me[0], at[2] - me[2]) });
    g.ecs.c.health.get(g.player.id).immortal = true;
    window.world.update(eye[0], eye[2], 300000);
    window.__cam = { pos: eye, at, fov: 62 };
    if (!s.surge && window.__surge) g.ecs.c.wave.delete(window.__surge);
    if (s.surge) { // a tidal surge held a few metres before the eye
      const c = g.ecs.c;
      const id = (window.__surge ??= g.ecs.spawn());
      if (!window.__kept) { // (the fight's own step lets a wave go when no horror sent it)
        window.__kept = true;
        const gone = g.ecs.despawn.bind(g.ecs);
        g.ecs.despawn = (e) => (e === window.__surge ? undefined : gone(e));
      }
      const l = Math.hypot(at[0] - eye[0], at[2] - eye[2]);
      const lane = { dx: -(at[0] - eye[0]) / l, dz: -(at[2] - eye[2]) / l, half: 6 };
      c.transform.set(id, { pos: { x: at[0] - lane.dx * 12, y: eye[1] - s.eye[2], z: at[2] - lane.dz * 12 }, prev: { x: at[0], y: 0, z: at[2] }, yaw: 0, prevYaw: 0 });
      c.wave.set(id, { owner: g.player.id, faction: 'player', r: 10, speed: 0, reach: 40, width: 2.2, damage: 0, poise: 0, struck: [], lane: { ...lane, push: 0 } });
    }
    return true;
  }, { s, phase });
  if (!found) { console.log(`no place for ${s.name}`); continue; }
  lap('placed');
  await settle(page, page0.settle, gain);
  for (let k = 0; k < frames; k++) {
    const file = `${out}/${s.name}${frames > 1 ? `-${k}` : ''}.png`;
    await page.screenshot({ path: file, timeout: 180_000 });
    console.log(file);
    if (k < frames - 1) await page.waitForTimeout(gap);
  }
  if (info) appendFileSync(info, JSON.stringify({ shot: s.name, ...(await frameInfo(page)) }) + '\n');
}
await browser.close();
