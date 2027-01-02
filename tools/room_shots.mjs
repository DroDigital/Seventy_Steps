/**
 * Photographs the rooms of the dungeons from the game itself (2026-12-12: the lore pass over every dungeon and boss hall;
 * tools/boss_shots.mjs photographs the open horrors' places): a room is `<dungeon>/<room>`, `<dungeon>/boss` (its boss halls) or
 * `<dungeon>` (every room of it). Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/store_shots.mjs) and the
 * dev server running (`npm run dev`).
 *
 *   node tools/room_shots.mjs <out dir> [--views in,back,up,high,out,p:u:v:h:tu:tv:th] [--url http://127.0.0.1:5173] [--bright 0.2]
 *        [--gain 3] [--frames 1] [--gap 700] [--info stats.jsonl] [--quick | --near 1 --settle 2] <dungeon>[/<room>|/boss] ...
 *
 * The views, in the room's own frame (`u` metres to the right of the way through it, `v` along it from its centre, the way in at -half):
 * `in` from just inside the way in toward the far wall, `back` from the far wall toward the way in, `up` from the middle at the roof,
 * `high` from a near corner under the roof across the room, `out` the dungeon's entrance from outside (once a dungeon), and
 * `p:u:v:h:tu:tv:th`, an eye at (u, v) `h` metres over the floor looking at (tu, tv, th). `--frames n` takes n pictures `--gap` ms
 * apart (what moves, moves between them). `life:n` (2026-12-31) is the room's `n`th small life, from two metres off, and says the
 * `p:` view it took. The pictures are 1280 x 720 with no HUD and no sanity distortion; a software renderer is
 * slow and flatter than a GPU. `--bright` adds light to the world's ambient and `--gain` multiplies the finished picture (a roofed room is
 * kept dark, world/gloom.ts, and is read by the lantern and its own lights): both are to see form by, never how it looks; say so where a
 * picture is shown. `--quick` makes less of the land about the eye and settles a view for less long, for pictures taken while a room is
 * being built (tools/shot_page.mjs says what each of its flags costs and saves).
 */

import { appendFileSync, mkdirSync } from 'node:fs';
import { blind, frameInfo, lap, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: room_shots.mjs <out dir> [--views a,b] [--url u] [--bright b] [--frames n] <dungeon>[/<room>|/boss] ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const views = flag('--views', 'in,back,high').split(',');
const base = flag('--url', 'http://127.0.0.1:5173');
const bright = Number(flag('--bright', '0'));
const gain = Number(flag('--gain', '1')); // the finished picture made this many times as bright (a filter over the canvas: to read form in a dark hall; never how it looks)
const frames = Number(flag('--frames', '1'));
const gap = Number(flag('--gap', '700'));
const info = flag('--info', '');
const page0 = pageOptions(args); // --near, --settle, --quick (tools/shot_page.mjs)
const taken = new Set(['--views', '--url', '--bright', '--gain', '--frames', '--gap', '--info', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const wants = args.slice(1).filter((a) => !a.startsWith('--') && !taken.has(a));
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ bright }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  const cam = window.camera;
  const original = cam.updateMatrixWorld.bind(cam);
  const where = cam.getWorldPosition.bind(cam);
  cam.getWorldPosition = (t) => { const v = window.__cam; return v ? t.set(...v.pos) : where(t); };
  // (2026-12-23: whether the eye is under a roof is asked of the camera as the game has just placed it, which for a room by the way in is out of
  // doors behind the investigator: the archives' floor was photographed under the desert's sand)
  const scene = window.cinema.update.bind(window.cinema);
  window.cinema.update = (c, ...rest) => { scene(c, ...rest); const v = window.__cam; if (v) c.position.set(...v.pos); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== (v.fov ?? 62)) { cam.fov = v.fov ?? 62; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
    if (bright) worldUniforms.uAmbient.value.addScalar(bright);
    original(force);
  };
}, { bright });

lap('camera set');
const rooms = await page.evaluate(async (wants) => {
  const { worldLayout } = await import('/src/world/placements.ts');
  const { floorRange } = await import('/src/world/dungeonKit.ts');
  const { DIRS } = await import('/src/world/worldMap.ts');
  const { DUNGEON } = await import('/src/data/tuning.ts');
  const list = [];
  for (const d of worldLayout().dungeons) {
    const id = d.layout.def.id;
    const first = d.layout.rooms[0];
    for (const r of d.layout.rooms) {
      const want = wants.some((w) => w === id || w === `${id}/${r.def.id}` || (w === `${id}/boss` && r.def.boss));
      if (!want) continue;
      const a = DIRS[r.axis];
      list.push({ key: `${id}/${r.def.id}`, dungeon: id, x: r.x, z: r.z, half: r.half, ax: a.x, az: a.z, floor: floorRange(r)[1], low: floorRange(r)[0], height: DUNGEON.height, first: { x: first.x, z: first.z, half: first.half, ex: DIRS[first.entry].x, ez: DIRS[first.entry].z, level: first.level } });
    }
  }
  return list;
}, wants);
lap('rooms found');
if (!rooms.length) console.log('no room matches', wants.join(' '));

/** The view (`p:...`) of the `n`th small life of room `r`, from two metres off on the side of the room's middle (render/roomLives.ts). */
async function lifeIn(r, at, n) {
  const [x, z] = at(0, 1 - r.half);
  await blind(page, true);
  await page.evaluate(async ({ x, z }) => {
    const { teleport } = await import('/src/systems/checkpoints.ts');
    teleport(window.game, { x, z, yaw: 0 });
    window.game.ecs.c.health.get(window.game.player.id).immortal = true;
    window.world.update(x, z, 300000);
  }, { x, z });
  await settle(page, page0.settle, gain);
  const l = await page.evaluate(async ({ key, n }) => {
    const { roomLives } = await import('/src/render/roomLives.ts');
    const of = roomLives().get(key) ?? [];
    return of.length ? { x: of[n % of.length].x, y: of[n % of.length].y, z: of[n % of.length].z, what: of[n % of.length].critter, many: of.length } : null;
  }, { key: r.key, n });
  if (!l) return console.log(`${r.key}: no small life keeps there`), '';
  const [dx, dz] = [l.x - r.x, l.z - r.z];
  const [u, v, y] = [dx * r.az - dz * r.ax, dx * r.ax + dz * r.az, l.y - r.floor];
  const far = Math.hypot(u, v) || 1;
  const view = 'p:' + [u - (u / far) * 2, v - (v / far) * 2, y + 0.3, u, v, y + 0.15].map((q) => q.toFixed(2)).join(':');
  console.log(`${r.key}: a ${l.what}, ${n % l.many} of ${l.many}: ${view}`);
  return view;
}

const outside = new Set();
for (const r of rooms) {
  const at = (u, v) => [r.x + r.ax * v + r.az * u, r.z + r.az * v - r.ax * u]; // world/dungeonKit.ts roomPoint
  const h = r.half;
  const named = {
    in: [0, -h + 1.2, 1.9, 0, h, 3],
    back: [0, h - 1.2, 1.9, 0, -h, 3],
    up: [0, -h * 0.5, 1.6, 0, h * 0.3, r.height],
    high: [-h + 1.5, -h + 1.5, Math.min(r.height - 0.8, 6.5), h * 0.4, h * 0.4, 0.5],
  };
  for (let view of views) {
    if (view.startsWith('life:')) view = await lifeIn(r, at, Number(view.slice(5)));
    if (!view) continue;
    let eye, look, me;
    if (view === 'out') {
      if (outside.has(r.dungeon)) continue;
      outside.add(r.dungeon);
      const f = r.first; // the entrance room: its entry side opens outside
      const [ox, oz] = [f.x + f.ex * (f.half + 24), f.z + f.ez * (f.half + 24)];
      eye = { x: ox - f.ez * 9, z: oz + f.ex * 9, up: 3.2, ground: true };
      look = { x: f.x, z: f.z, y: f.level + 5 };
      me = [ox, oz];
    } else {
      const v = view.startsWith('p:') ? view.slice(2).split(':').map(Number) : named[view];
      if (!v) continue;
      const [e, t] = [at(v[0], v[1]), at(v[3], v[4])];
      eye = { x: e[0], z: e[1], y: r.floor + v[2] };
      look = { x: t[0], z: t[1], y: r.floor + v[5] };
      const [du, dv] = [v[3] - v[0], v[4] - v[1]];
      const n = Math.hypot(du, dv) || 1;
      const clamp = (x) => Math.max(-h + 0.8, Math.min(h - 0.8, x));
      const side = [clamp(v[0] + (dv / n) * 1.7 - (du / n) * 0.6), clamp(v[1] - (du / n) * 1.7 - (dv / n) * 0.6)]; // beside the eye and a little behind it, out of the picture
      me = at(side[0], side[1]); // the investigator stands by the eye, in the room: its lantern lights what is photographed
    }
    await blind(page, true); // nothing is drawn until the view is ready (tools/shot_page.mjs)
    await page.evaluate(async ({ eye, look, me }) => {
      const g = window.game;
      window.__cam = null;
      const { teleport } = await import('/src/systems/checkpoints.ts');
      teleport(g, { x: me[0], z: me[1], yaw: Math.atan2(look.x - me[0], look.z - me[1]) });
      g.ecs.c.health.get(g.player.id).immortal = true;
      window.world.update(me[0], me[1], 300000);
      const y = eye.ground ? g.world.ground(eye.x, eye.z) + eye.up : eye.y;
      window.__cam = { pos: [eye.x, y, eye.z], at: [look.x, look.y, look.z], fov: 66 };
    }, { eye, look, me });
    lap('placed');
    await settle(page, page0.settle, gain); // until the chunks are made, and the view has eased in
    for (let k = 0; k < frames; k++) {
      const file = `${out}/${r.key.replace('/', '-')}-${view.replace(/[^\w.-]+/g, '_')}${frames > 1 ? `-${k}` : ''}.png`;
      await page.screenshot({ path: file, timeout: 180_000 }); // (2026-12-14: a busy machine takes more than the default 30 s)
      console.log(file);
      if (k + 1 < frames) await page.waitForTimeout(gap);
    }
    if (info) {
      const { calls, triangles, frameMs } = await frameInfo(page);
      const n = { calls, triangles, frameMs };
      appendFileSync(info, JSON.stringify({ room: r.key, view, ...n }) + '\n');
    }
  }
}
await browser.close();
