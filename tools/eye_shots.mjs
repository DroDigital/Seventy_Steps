/**
 * Photographs creatures' eyes through the mist of the open world (2027-01-01; docs/EYES.md): each creature named stands at each distance asked, its
 * face to the lens, in a stretch of open ground of a realm, in that realm's own mist, moving as it does in play. One sheet for a creature: a picture
 * to a distance, the game's own low-resolution frame enlarged about the creature's head. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`,
 * `CHROMIUM`, as tools/store_shots.mjs) and the dev server running (`npm run dev`).
 *
 *   node tools/eye_shots.mjs <out dir> [--dists 5,12,25,40] [--region arkham] [--mist 1] [--hour gloaming] [--turn 0] [--unaware] [--dark] [--rain] [--phase 1]
 *        [--strip 12 --every 6] [--crop 160] [--zoom 3] [--full] [--url http://127.0.0.1:5173] [--quick] <creature[#variant]> ...
 *
 * `--mist` multiplies the realm's own mist (0: clear air); `--turn` turns the creature so many radians from the lens; `--unaware`: it has not seen the
 * investigator; `--dark`: his lantern is hooded; `--rain`: in heavy rain; `--phase n`: a horror in that phase of its fight (0 the first); `--strip n`: so many pictures of each distance, `--every` frames of the game apart, side by side, for
 * what moves (blinks, heads turning, banks of mist going by); `--crop`: how many pixels of the frame across; `--full`: the whole frame too.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, drawn, lap, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: eye_shots.mjs <out dir> [--dists 5,12,25] [--region arkham] [--mist 1] <creature[#variant]> ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const VALUED = ['--dists', '--region', '--mist', '--hour', '--turn', '--strip', '--every', '--crop', '--zoom', '--url', '--sanity', '--phase', ...PAGE_FLAGS];
const taken = new Set(VALUED.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const who = args.filter((a, i) => i > 0 && !a.startsWith('--') && !taken.has(i));
const dists = flag('--dists', '5,12,25,40').split(',').map(Number);
const [mist, turn, strip, every, crop, zoom] = [['--mist', '1'], ['--turn', '0'], ['--strip', '1'], ['--every', '6'], ['--crop', '160'], ['--zoom', '3']].map(([f, d]) => Number(flag(f, d)));
const page0 = pageOptions(args);
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(flag('--url', 'http://127.0.0.1:5173'), { ...page0, errors: true });
const place = await page.evaluate(async ({ region, mist, hour, sanity, far, dark, rain }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  const { FOGS } = await import('/src/data/fogs.ts');
  Object.assign(FOGS[region], { density: FOGS[region].density * mist, haze: FOGS[region].haze * mist });
  window.settings.fxCap = 0;
  const { HOUR_FROM } = await import('/src/systems/clock.ts');
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  setInterval(() => { // the night held at the hour asked, and the weather calm
    const g = window.game;
    if (!g.overworld) return;
    const need = (HOUR_FROM[hour] + 0.03 - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    if (g.overworld.weather) Object.assign(g.overworld.weather, rain ? { kind: 'rain', want: 'rain', amount: 1, until: g.frame + 216000 } : { amount: 0 });
    if (sanity !== null) g.mind.sanity = sanity;
    if (dark) g.player.lantern.hooded = true;
  }, 100);
  const cam = window.camera;
  const original = cam.updateMatrixWorld.bind(cam);
  const where = cam.getWorldPosition.bind(cam);
  cam.getWorldPosition = (t) => { const v = window.__cam; return v ? t.set(...v.pos) : where(t); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
    original(force);
  };
  // the longest clear line over the flattest open ground the realm has, by its own plan: the same place each run
  const { REGIONS } = await import('/src/data/regions.ts');
  const { regionRect, chunkOf } = await import('/src/world/worldMap.ts');
  const { chunkContent } = await import('/src/world/chunks.ts');
  const { inDungeon, roofedAt, surface } = await import('/src/world/terrain.ts');
  const { worldLayout } = await import('/src/world/placements.ts');
  const { padDistance } = await import('/src/world/sitePads.ts');
  const { WORLD } = await import('/src/data/tuning.ts');
  const b = regionRect(REGIONS.find((r) => r.id === region));
  const open = (x, z) => !inDungeon(x, z) && !roofedAt(x, z) && surface(x, z) > WORLD.seaLevel + 1.2 && !worldLayout().chunk(chunkOf(x), chunkOf(z)).pads.some((p) => padDistance(p, x, z) < 3);
  const way = Array.from({ length: 24 }, (_, k) => ((k + 1) / 24) * far);
  let best = null;
  for (let i = 0; i < 400; i++) {
    const [x, z] = [b.x0 + (((i * 0.754877666) % 1) * 0.7 + 0.15) * (b.x1 - b.x0), b.z0 + (((i * 0.569840291) % 1) * 0.7 + 0.15) * (b.z1 - b.z0)];
    if (!open(x, z) || way.some((k) => !open(x, z + k))) continue;
    const props = [];
    for (let cz = chunkOf(z); cz <= chunkOf(z + far); cz++) for (const dx of [-1, 0, 1]) props.push(...chunkContent(chunkOf(x) + dx, cz).props);
    const y = surface(x, z) + 1.7;
    let score = 0;
    for (const k of way) score += Math.max(0, surface(x, z + k) + 0.5 - y) * 8 + Math.abs(surface(x, z + k) + 1.7 - y) * 0.15;
    for (const p of props) if (p.z > z - 4 && p.z < z + far + 4 && Math.abs(p.x - x) < 3.5) score += ['house', 'wall', 'set', 'steeple', 'ruin', 'tree', 'pine'].includes(p.kind) ? 6 : 1;
    if (!best || score < best.score) best = { x, z, score };
  }
  return best;
}, { region: flag('--region', 'arkham'), mist, hour: flag('--hour', 'gloaming'), sanity: args.includes('--sanity') ? Number(flag('--sanity', '100')) : null, far: Math.max(...dists), dark: args.includes('--dark'), rain: args.includes('--rain') });
if (!place) throw new Error('no open ground so long in that realm: nearer --dists');
lap(`place found (${place.x.toFixed(0)}, ${place.z.toFixed(0)}; ${place.score.toFixed(1)})`);

await page.evaluate(async ({ x, z }) => {
  const g = window.game;
  const { teleport } = await import('/src/systems/checkpoints.ts');
  teleport(g, { x: x + 0.9, z: z + 0.9, yaw: 0 }); // the investigator by the eye and a step before it, as in play, out of the picture
  g.ecs.c.health.get(g.player.id).immortal = true;
  window.world.update(x, z, 300000);
  window.__cam = { pos: [x, g.world.ground(x, z) + 1.9, z], at: [x, g.world.ground(x, z) + 1.5, z + 10] };
}, place);
await settle(page, page0.settle);

const put = (spec, d, first) => page.evaluate(async ({ spec, d, first, place, turn, aware, phase }) => {
  const g = window.game;
  const c = g.ecs.c;
  const [id, variant] = spec.split('#');
  const [x, z] = [place.x, place.z + d];
  const y = g.world.ground(x, z);
  if (first) {
    const { spawnCreature } = await import('/src/systems/creatures.ts');
    for (const other of c.brain.keys()) if (other !== g.player.id) c.transform.get(other).pos = { x: place.x + 900, y: 0, z: place.z };
    window.__it = spawnCreature(g, id, { x, y, z, yaw: Math.PI + turn }, variant);
    if (phase && c.fight.get(window.__it)) Object.assign(c.fight.get(window.__it), { active: true, phase });
    else c.fight.delete(window.__it); // (a horror not roused is not drawn, and one with a fight is kept to its own place by it)
    const hides = c.unseen.get(window.__it);
    if (hides) hides.revealed = 1;
    window.fxlab.hold(true);
  }
  const it = window.__it;
  const hold = () => {
    const t = c.transform.get(it);
    t.pos = { x, y, z };
    t.prev = { ...t.pos };
    t.yaw = t.prevYaw = Math.PI + turn;
    const m = c.mover.get(it);
    if (m) Object.assign(m, { face: t.yaw, vx: 0, vz: 0 });
    const body = c.body.get(it);
    if (body) body.vel = { x: 0, y: 0, z: 0 };
    const br = c.brain.get(it);
    if (br) Object.assign(br, { state: 'engage' });
    if (!aware && br) br.state = 'return'; // (one that goes home sees nobody)
    const act = c.actor.get(it);
    if (act && act.move) Object.assign(act, { move: null, frame: 0 });
  };
  hold();
  window.__hold = hold;
  const tall = (await import('/src/data/bodies.ts')).bodyOf((await import('/src/data/registry.ts')).getEntity(id)).height;
  window.__cam.at = [x, y + (tall > 7 ? tall * 0.9 : tall * 0.85), z];
  return tall;
}, { spec, d, first, place, turn, aware: !args.includes('--unaware'), phase: Number(flag('--phase', '0')) });

/** So many frames of the game gone by, drawn at the end of them. */
const pass = async (n) => {
  await blind(page, true); // (the game's own frames go by undrawn: only the last is the picture)
  await page.evaluate(async (count) => {
    for (let left = count; left > 0; left -= 3) {
      window.fxlab.skip(Math.min(3, left) / 60);
      window.__hold();
      await new Promise((res) => requestAnimationFrame(res));
    }
  }, n);
  await blind(page, false);
  await drawn(page, 2);
};

const pictures = (name, rows) => page.evaluate(({ rows, zoom }) => { // the rows of cut pictures, as one sheet
  const sheet = Object.assign(document.createElement('canvas'), { width: Math.max(...rows.map((r) => r.reduce((n, p) => n + p.width * zoom + 4, 0))), height: rows.reduce((n, r) => n + r[0].height * zoom + 4, 0) });
  const ctx = sheet.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  let y = 0;
  for (const r of rows) {
    let x = 0;
    for (const p of r) { ctx.drawImage(window.__kept[p.key], x, y, p.width * zoom, p.height * zoom); x += p.width * zoom + 4; }
    y += r[0].height * zoom + 4;
  }
  window.__kept = {};
  return sheet.toDataURL('image/png');
}, { rows, zoom }).then((url) => writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64')));

const keep = (key) => page.evaluate(({ key, crop }) => {
  const src = window.pipeline.shot();
  const [w, h] = [Math.min(src.width, crop), Math.min(src.height, Math.round(crop * 0.75))];
  const cut = Object.assign(document.createElement('canvas'), { width: w, height: h });
  cut.getContext('2d').drawImage(src, Math.round((src.width - w) / 2), Math.round((src.height - h) / 2), w, h, 0, 0, w, h);
  (window.__kept ??= {})[key] = cut;
  return { key, width: w, height: h };
}, { key, crop });
const keepFull = (key) => page.evaluate((key) => {
  const src = window.pipeline.shot();
  const cut = Object.assign(document.createElement('canvas'), { width: src.width, height: src.height });
  cut.getContext('2d').drawImage(src, 0, 0);
  (window.__kept ??= {})[key] = cut;
  return { key, width: src.width, height: src.height };
}, key);

for (const spec of who) {
  const rows = [];
  for (const [i, d] of dists.entries()) {
    await put(spec, d, i === 0);
    await pass(i === 0 ? 90 : 48); // (long enough for its eyes to have come out of the mist, if it sees him)
    const row = [];
    for (let k = 0; k < strip; k++) {
      if (k) await pass(every);
      row.push(await keep(`${i}-${k}`));
    }
    rows.push(row);
    if (args.includes('--full')) await pictures(`${spec.replace('#', '_')}_full_${d}m`, [[await keepFull('full')]]).then(() => undefined);
  }
  if (!args.includes('--full')) await pictures(spec.replace('#', '_'), strip > 1 ? rows : [rows.flat()]);
  console.log(spec);
  lap('taken');
}
await blind(page, true);
await browser.close();
