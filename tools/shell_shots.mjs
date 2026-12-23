/**
 * Photographs the dungeons from outside, from the game itself (2026-12-23: the barrows and the houses reviewed;
 * tools/room_shots.mjs photographs their rooms). Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as
 * tools/store_shots.mjs) and the dev server running (`npm run dev`).
 *
 *   node tools/shell_shots.mjs <out dir> [--views front,mouth,left,right,back,near,air,p:x:z:h:tx:tz:th] [--url http://127.0.0.1:5173]
 *        [--phase 0.42] [--bright 0.2] [--gain 1] [--info stats.jsonl] [--quick | --near 1 --settle 2] <dungeon> ... | all
 *
 * The views, about the dungeon's own bounds (what stands above the ground): `front` from before its way in and a little aside,
 * `mouth` close before the way in, `left`, `right` and `back` from its other sides at the same distance, `near` a walker's eye
 * by the longest blind wall, looking along it, `air` from above a corner, and `p:x:z:h:tx:tz:th`, an eye at (x, z) metres from
 * the way in (x to the right as one comes to it, z out from it), `h` over the ground, looking at (tx, tz) `th` over the ground.
 * The night is held at `--phase` (0..1: src/systems/clock.ts; 0.42, the moon high) under a clear sky. `--bright` adds light to the world's ambient: to see form by, never how it looks; say so where a picture is shown.
 */

import { appendFileSync, mkdirSync } from 'node:fs';
import { blind, frameInfo, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: shell_shots.mjs <out dir> [--views a,b] [--url u] [--bright b] <dungeon> ... | all');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const views = flag('--views', 'front,back').split(',');
const base = flag('--url', 'http://127.0.0.1:5173');
const bright = Number(flag('--bright', '0'));
const gain = Number(flag('--gain', '1'));
const phase = Number(flag('--phase', '0.42'));
const info = flag('--info', '');
const page0 = pageOptions(args);
const taken = new Set(['--views', '--url', '--bright', '--gain', '--phase', '--info', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const wants = args.slice(1).filter((a) => !a.startsWith('--') && !taken.has(a));
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ bright, phase }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  setInterval(() => { // the night held at the hour asked, and the sky clear
    const g = window.game;
    if (!g.overworld) return;
    const need = (phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    Object.assign(g.overworld.weather ?? {}, { kind: 'clear', want: 'clear', amount: 0 });
  }, 100);
  const picture = window.pipeline.renderer.domElement; // the HUD and its cards out of the picture
  const bare = document.createElement('style');
  picture.dataset.picture = '';
  bare.textContent = 'body > *:not([data-picture]):not(:has([data-picture])) { visibility: hidden !important }';
  document.head.append(bare);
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
    original(force);
  };
}, { bright, phase });

const list = await page.evaluate(async (wants) => {
  const { worldLayout } = await import('/src/world/placements.ts');
  const { floorRange } = await import('/src/world/dungeonKit.ts');
  const { DIRS } = await import('/src/world/worldMap.ts');
  const { DUNGEON } = await import('/src/data/tuning.ts');
  return worldLayout().dungeons.filter((d) => wants.includes('all') || wants.includes(d.layout.def.id)).map(({ layout: d }) => {
    const up = d.rooms.filter((r) => floorRange(r)[1] + DUNGEON.height > d.base + 0.5);
    const f = d.rooms[0];
    return {
      id: d.def.id, base: d.base,
      x0: Math.min(...up.map((r) => r.x - r.half)), x1: Math.max(...up.map((r) => r.x + r.half)),
      z0: Math.min(...up.map((r) => r.z - r.half)), z1: Math.max(...up.map((r) => r.z + r.half)),
      top: Math.max(...up.map((r) => floorRange(r)[1] + DUNGEON.height)) - d.base,
      f: { x: f.x + DIRS[f.entry].x * f.half, z: f.z + DIRS[f.entry].z * f.half, ex: DIRS[f.entry].x, ez: DIRS[f.entry].z },
    };
  });
}, wants);
if (!list.length) console.log('no dungeon matches', wants.join(' '));

for (const d of list) {
  const [cx, cz] = [(d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2];
  const { x: fx, z: fz, ex, ez } = d.f;
  const span = Math.max(d.x1 - d.x0, d.z1 - d.z0);
  const reach = (dx, dz) => (dx ? (d.x1 - d.x0) / 2 : (d.z1 - d.z0) / 2); // from the middle to a side
  const far = Math.min(24, 12 + span * 0.16);
  const local = (x, z) => [fx + ex * z + ez * x, fz + ez * z - ex * x]; // x to the right of one who comes to the door
  const side = (dx, dz) => ({ eye: [cx + dx * (reach(dx, dz) + far) + dz * span * 0.22, cz + dz * (reach(dx, dz) + far) + dx * span * 0.22, 2.4], look: [cx, cz, 4] });
  const named = {
    front: { eye: [...local(9, 24), 2.4], look: [...local(-2, -6), 4] },
    mouth: { eye: [...local(2.5, 9), 1.8], look: [...local(0, 0), 3] },
    left: side(-ez, ex), right: side(ez, -ex), back: side(-ex, -ez),
    near: { eye: [cx - ex * (reach(ex, ez) + 7) + ez * reach(ez, ex) * 0.8, cz - ez * (reach(ex, ez) + 7) + ex * reach(ez, ex) * 0.8, 1.8], look: [cx - ex * (reach(ex, ez) + 1), cz - ez * (reach(ex, ez) + 1), 3] },
    air: { eye: [d.x1 + 22, d.z1 + 22, 30], look: [cx, cz, 0] },
  };
  for (const view of views) {
    let v = named[view];
    if (view.startsWith('p:')) {
      const n = view.slice(2).split(':').map(Number);
      v = { eye: [...local(n[0], n[1]), n[2]], look: [...local(n[3], n[4]), n[5]] };
    }
    if (!v) continue;
    await blind(page, true);
    await page.evaluate(async ({ eye, look, base }) => {
      const g = window.game;
      window.__cam = null;
      const { teleport } = await import('/src/systems/checkpoints.ts');
      const [dx, dz] = [eye[0] - look[0], eye[1] - look[1]];
      const n = Math.hypot(dx, dz) || 1;
      const me = [eye[0] + (dx / n) * 3 + (dz / n) * 2, eye[1] + (dz / n) * 3 - (dx / n) * 2]; // the investigator behind the eye, its lantern lighting the near ground
      teleport(g, { x: me[0], z: me[1], yaw: Math.atan2(-dx, -dz) });
      g.ecs.c.health.get(g.player.id).immortal = true;
      window.world.update(eye[0], eye[1], 300000);
      window.__cam = { pos: [eye[0], Math.max(g.world.ground(eye[0], eye[1]), base - 6) + eye[2], eye[1]], at: [look[0], base + look[2], look[1]], fov: 62 };
    }, { ...v, base: d.base });
    await settle(page, page0.settle, gain);
    const file = `${out}/${d.id}-${view.replace(/[^\w.-]+/g, '_')}.png`;
    await page.screenshot({ path: file, timeout: 180_000 });
    console.log(file);
    if (info) appendFileSync(info, JSON.stringify({ dungeon: d.id, view, ...(await frameInfo(page)) }) + '\n');
  }
}
await browser.close();
