/**
 * Photographs what grows and the ground it grows out of, in every realm, from the game itself (2026-12-23; docs/FLORA.md): in each region
 * named (all of them, if none is) it finds a stretch of open ground in the world's own plan, clear of roads, sites and water, and a tree or
 * a bush near it, and takes the views asked. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/store_shots.mjs)
 * and the dev server running (`npm run dev`).
 *
 *   node tools/ground_shots.mjs <out dir> [--views field,near,floor,tree,crown,bush] [--url http://127.0.0.1:5173] [--hour gloaming]
 *        [--bright 0] [--gain 1] [--wind 1] [--info stats.jsonl] [--quick | --near 1 --settle 2] [region ...]
 *
 * The views: `field` over open ground at a man's height; `near` a pace from what grows there; `floor` down at the ground's own texture (the
 * cover and the near grass hidden); `far` the land from eight metres up, where a texture's repeats would show; `tree` a tree from where it is
 * seen whole; `crown` up into its leaves; `bush` a bush from two paces. The investigator stands by the eye, so the lantern lights what is seen
 * as it does in play. 1280 x 720, no HUD, no sanity distortion. `--bright` adds to the ambient and `--gain` multiplies the finished picture:
 * both to see form by, never how it looks.
 */

import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { blind, frameInfo, lap, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: ground_shots.mjs <out dir> [--views a,b] [--hour h] [--bright b] [--gain g] [region ...]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const views = flag('--views', 'field,near,tree').split(',');
const base = flag('--url', 'http://127.0.0.1:5173');
const [bright, gain, wind] = [Number(flag('--bright', '0')), Number(flag('--gain', '1')), Number(flag('--wind', '1'))];
const hour = flag('--hour', 'gloaming');
const info = flag('--info', '');
const page0 = pageOptions(args);
const taken = new Set(['--views', '--url', '--hour', '--bright', '--gain', '--wind', '--info', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const wants = args.slice(1).filter((a) => !a.startsWith('--') && !taken.has(a));
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ bright, wind, hour }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  const { HOUR_FROM } = await import('/src/systems/clock.ts');
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  setInterval(() => { // the night held at the hour asked, and the weather calm
    const g = window.game;
    if (!g.overworld) return;
    const need = (HOUR_FROM[hour] + 0.03 - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    if (g.overworld.weather) g.overworld.weather.amount = 0;
  }, 100);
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
    if (wind !== 1) worldUniforms.uWind.value = wind;
    original(force);
  };
}, { bright, wind, hour });
lap('camera set');

const places = await page.evaluate(async (wants) => {
  const { REGIONS, LANDLESS } = await import('/src/data/regions.ts');
  const { regionRect, chunkOf } = await import('/src/world/worldMap.ts');
  const { chunkContent } = await import('/src/world/chunks.ts');
  const { worldLayout } = await import('/src/world/placements.ts');
  const { padDistance } = await import('/src/world/sitePads.ts');
  const { roadShare } = await import('/src/world/regionPlan.ts');
  const { inDungeon, surface } = await import('/src/world/terrain.ts');
  const { WORLD } = await import('/src/data/tuning.ts');
  const open = (x, z) => {
    const c = chunkContent(chunkOf(x), chunkOf(z));
    if (roadShare(c.roads, x, z) > 0.01 || inDungeon(x, z) || surface(x, z) < WORLD.seaLevel + 1.2) return false;
    return !worldLayout().chunk(chunkOf(x), chunkOf(z)).pads.some((p) => padDistance(p, x, z) < 3);
  };
  const list = [];
  for (const r of REGIONS) {
    if (LANDLESS.has(r.id) || (wants.length && !wants.includes(r.id))) continue;
    const b = regionRect(r);
    let best = null;
    for (let i = 0; i < 260; i++) { // a fixed scatter over the realm: the same place each run
      const [u, v] = [((i * 0.754877666) % 1) * 0.76 + 0.12, ((i * 0.569840291) % 1) * 0.76 + 0.12];
      const [x, z] = [b.x0 + u * (b.x1 - b.x0), b.z0 + v * (b.z1 - b.z0)];
      let clear = 0;
      for (let k = 0; k < 9; k++) if (open(x, z + k * 1.5 - 1)) clear++;
      if (clear < 9) continue;
      const props = [];
      for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) props.push(...chunkContent(chunkOf(x) + dx, chunkOf(z) + dz).props);
      const near = (kinds, reach) => props.filter((p) => kinds.includes(p.kind) && Math.hypot(p.x - x, p.z - z) < reach);
      if (near(['house', 'wall', 'fence', 'set', 'steeple', 'ruin'], 9).length || props.some((p) => Math.hypot(p.x - x, p.z - (z + 4)) < 3.2)) continue;
      const [trees, bushes] = [near(['tree', 'pine'], 34), near(['bush'], 34)];
      const score = Math.min(8, trees.length) + Math.min(3, bushes.length) * 1.5 - Math.abs(surface(x, z + 8) - surface(x, z)) * 0.6;
      if (best && score <= best.score) continue;
      const pick = (l) => l.filter((p) => open(p.x + 6, p.z)).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0] ?? l[0];
      const slim = (p) => p && { x: p.x, z: p.z, h: p.h };
      best = { id: r.id, x, z, score, tree: slim(pick(trees)), bush: slim(pick(bushes)) };
    }
    if (best) list.push(best);
  }
  return list;
}, wants);
lap('places found');

for (const p of places) {
  for (const view of views) {
    const shot = {
      field: { eye: [p.x, p.z, 2.1], look: [p.x, p.z + 9, 0.4] },
      near: { eye: [p.x, p.z, 1.15], look: [p.x, p.z + 2.4, 0.2] },
      floor: { eye: [p.x, p.z, 1.9], look: [p.x, p.z + 2.6, 0], bare: true },
      far: { eye: [p.x, p.z - 6, 8], look: [p.x, p.z + 14, 0], bare: true },
      tree: p.tree && { eye: [p.tree.x + p.tree.h * 0.85 + 1, p.tree.z - 2, 1.8], look: [p.tree.x, p.tree.z, p.tree.h * 0.5] },
      crown: p.tree && { eye: [p.tree.x + 2.4, p.tree.z - 1.4, 1.6], look: [p.tree.x, p.tree.z, p.tree.h * 0.62] },
      bush: p.bush && { eye: [p.bush.x + 2.2, p.bush.z - 0.8, 1.4], look: [p.bush.x, p.bush.z, p.bush.h * 0.45] },
    }[view];
    if (!shot) { console.log(`${p.id}: no ${view} here`); continue; }
    await blind(page, true);
    await page.evaluate(async ({ eye, look, bare }) => {
      const g = window.game;
      window.__cam = null;
      const { teleport } = await import('/src/systems/checkpoints.ts');
      const [dx, dz] = [look[0] - eye[0], look[1] - eye[1]];
      const l = Math.hypot(dx, dz) || 1;
      const me = [eye[0] - (dx / l) * 0.9 + (dz / l) * 1.2, eye[1] - (dz / l) * 0.9 - (dx / l) * 1.2]; // beside the eye and a step behind it, out of the picture
      teleport(g, { x: me[0], z: me[1], yaw: Math.atan2(dx, dz) });
      g.ecs.c.health.get(g.player.id).immortal = true;
      window.world.update(me[0], me[1], 300000);
      window.__cam = { pos: [eye[0], g.world.ground(eye[0], eye[1]) + eye[2], eye[1]], at: [look[0], g.world.ground(look[0], look[1]) + look[2], look[1]], fov: 62 };
      window.__bare = !!bare;
    }, shot);
    await settle(page, page0.settle);
    const url = await page.evaluate(async (g) => { // the game's own low-res picture, twice its size: no interface over it, and no second frame waited for
      const hidden = [];
      if (window.__bare) window.scene.traverse((o) => { if (o.isMesh && o.visible && (Array.isArray(o.material) ? o.material : [o.material]).some((m) => m?.defines?.FOLIAGE !== undefined)) hidden.push([o, o.layers.mask]), (o.layers.mask = 0); });
      if (hidden.length) for (let i = 0; i < 3; i++) await new Promise((res) => requestAnimationFrame(res));
      const c = window.pipeline.shot();
      for (const [o, mask] of hidden) o.layers.mask = mask;
      const big = Object.assign(document.createElement('canvas'), { width: c.width * 2, height: c.height * 2 });
      const x = big.getContext('2d');
      x.imageSmoothingEnabled = false;
      if (g !== 1) x.filter = `brightness(${g})`;
      x.drawImage(c, 0, 0, big.width, big.height);
      return big.toDataURL('image/png');
    }, gain);
    writeFileSync(`${out}/${p.id}-${view}.png`, Buffer.from(url.split(',')[1], 'base64'));
    console.log(`${p.id} ${view}`);
    if (info) appendFileSync(info, JSON.stringify({ region: p.id, view, ...(await frameInfo(page)) }) + '\n');
    lap('taken');
  }
}
await browser.close();
