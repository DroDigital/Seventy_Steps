/**
 * Photographs the rain and where it stands on the ground, from the game itself (2026-12-31, docs/RAIN.md): a puddle of the heaviest rain on every
 * kind of ground that is found in the realms (setts, flags, turf, leaf litter, mud, earth), the courts' laid stones, and the rain falling in a
 * street, over a field, past an eave and about the lantern. The puddles are looked for in the world's own plan by the noise the ground shader
 * lays them by, so two builds of the game are photographed at the same places (`--url` of the older one: CLAUDE.md, the worktree `../before`).
 * Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/boss_shots.mjs) and the dev server running (`npm run dev`).
 *
 *   node tools/rain_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--weather rain|storm|clear] [--wet 1] [--views near,low] [--phase 0.35]
 *                             [--frames 1 --gap 120] [--gain 1] [--info stats.jsonl] [--quick | --near 1 --settle 2] [name or group ...]
 *
 * Groups: `pool` (the grounds), `court`, `fall`. Views of a pool: `near`, from a man's height at three metres; `low`, along the ground from five and a half;
 * `down`, at one's own feet. `--weather clear --wet 0.5` is the ground as it dries. `--frames` takes a few, `--gap` milliseconds apart, to see it move.
 * `--gain` multiplies the finished picture, to read what is dark: never how it looks. `--info` appends the frame's counts and milliseconds.
 */

import { appendFileSync, mkdirSync } from 'node:fs';
import { blind, frameInfo, lap, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

/** `ground`: the kinds world/groundKind.ts names; `realm`: about whose Elder Sign the puddle is looked for; `boss`: in whose court; `lamp`, `eave`: under the street lamp, or at the wall of the house, nearest the Elder Sign of that realm. */
const SPOTS = [
  { name: 'setts_arkham', group: 'pool', realm: 'arkham', ground: ['road'] },
  { name: 'setts_providence', group: 'pool', realm: 'providence', ground: ['road'] },
  { name: 'road_hub', group: 'pool', realm: 'hub', ground: ['road'] },
  { name: 'road_dunwich', group: 'pool', realm: 'dunwich', ground: ['road'] },
  { name: 'turf_hub', group: 'pool', realm: 'hub', ground: ['grass'] },
  { name: 'turf_dunwich', group: 'pool', realm: 'dunwich', ground: ['grass'] },
  { name: 'leaves_vermont', group: 'pool', realm: 'vermont', ground: ['leaves'] },
  { name: 'earth_dunwich', group: 'pool', realm: 'dunwich', ground: ['dirt'] },
  { name: 'mud_innsmouth', group: 'pool', realm: 'innsmouth', ground: ['mud'] },
  { name: 'rock_rlyeh', group: 'pool', realm: 'rlyeh', ground: ['stone'] },
  { name: 'court_hutchinson', group: 'court', boss: 'edward_hutchinson' },
  { name: 'court_gorgon', group: 'court', boss: 'medusa_gorgon' },
  { name: 'court_rlyeh', group: 'court', boss: 'cthulhu' },
  { name: 'fall_lamp', group: 'fall', realm: 'arkham', lamp: true, eye: [0.6, -5.2, 1.65], at: [0, 1, 2.1] },
  { name: 'fall_lamp_providence', group: 'fall', realm: 'providence', lamp: true, eye: [-0.8, -6.5, 1.65], at: [0, 1, 1.7] },
  { name: 'fall_eave', group: 'fall', realm: 'arkham', eave: true, eye: [2.6, -4.6, 1.65], at: [0, 1.4, 1.6] },
  { name: 'fall_field', group: 'fall', realm: 'dunwich', ground: ['grass'], eye: [0, -2, 1.7], at: [0, 14, 3.2] },
];

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: rain_shots.mjs <out dir> [--url u] [--weather rain|storm|clear] [--views near,low] [name or group ...]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const weather = flag('--weather', 'rain');
const wet = Number(flag('--wet', '1'));
const views = flag('--views', 'near,low').split(',');
const phase = Number(flag('--phase', '0.35'));
const gain = Number(flag('--gain', '1'));
const [frames, gap] = [Number(flag('--frames', '1')), Number(flag('--gap', '120'))];
const info = flag('--info', '');
const page0 = pageOptions(args);
const taken = new Set(['--url', '--weather', '--wet', '--views', '--phase', '--gain', '--frames', '--gap', '--info', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ phase, weather, wet }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  const { REGIONS } = await import('/src/data/regions.ts');
  for (const r of REGIONS) window.game.overworld.told.add('seen:' + r.id); // (no realm's card over a picture)
  window.settings.fxCap = 0;
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  const { wetness } = await import('/src/render/wetness.ts');
  Object.assign(window, { __weather: weather, __wet: wet });
  setInterval(() => { // the night held at the hour asked, and the weather
    const g = window.game;
    if (!g.overworld) return;
    const need = (phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    for (const id of [...g.ecs.c.brain.keys()]) if (id !== g.player.id && !g.ecs.c.boss?.has(id)) g.ecs.despawn(id); // (nobody walks into the picture and bleeds on the road)
    const kind = window.__weather;
    Object.assign(g.overworld.weather, { kind, want: kind, amount: kind === 'clear' ? 0 : 1, until: g.frame + 216000 });
  }, 60);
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
    window.__soaked = wetness.land;
    if (window.__weather === 'clear') wetness.value = wetness.land = window.__wet; // (as the ground dries: the weather's own easing is put by as the frame is drawn)
    original(force);
  };
}, { phase, weather, wet });

for (const s of SPOTS.filter((x) => !wants.length || wants.includes(x.name) || wants.includes(x.group))) {
  await blind(page, true);
  const found = await page.evaluate(async (s) => {
    const g = window.game;
    const { worldLayout } = await import('/src/world/placements.ts');
    const { groundAt } = await import('/src/world/groundKind.ts');
    const { chunkContent } = await import('/src/world/chunks.ts');
    const { chunkOf } = await import('/src/world/worldMap.ts');
    const { contactsOf, edgeDistance } = await import('/src/world/groundContact.ts');
    const { inDungeon } = await import('/src/world/terrain.ts');
    // the two noises the ground's puddles have been laid by (render/shaders/noise.ts: vnoise until 2026-12-31, cellNoise since), said here too: a place is looked for that lies deep in
    // both, so that a build from before and one from after are photographed at one puddle
    const fract = (v) => v - Math.floor(v);
    const hash = (px, py) => {
      let [x, y, z] = [fract(px * 0.1031), fract(py * 0.1031), fract(px * 0.1031)];
      const d = x * (y + 33.33) + y * (z + 33.33) + z * (x + 33.33);
      [x, y, z] = [x + d, y + d, z + d];
      return fract((x + y) * z);
    };
    const cell = (x, y) => {
      let h = (Math.imul(x, 1597334677) + Math.imul(y, 3812015801)) | 0;
      h = Math.imul(h ^ (h >>> 15), 2246822519);
      h = Math.imul(h ^ (h >>> 13), 3266489917);
      return ((h ^ (h >>> 16)) >>> 8) / 16777216;
    };
    const noise = (x, y, hash) => {
      const [ix, iy] = [Math.floor(x), Math.floor(y)];
      const [fx, fy] = [x - ix, y - iy];
      const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
      const a = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * u, b = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * u;
      return a + (b - a) * v;
    };
    const basinBy = (x, z, by) => 0.55 * noise(x * 0.19 + 7, z * 0.19 + 7, by) + 0.3 * noise(x * 0.55 + 1, z * 0.55 + 1, by) + 0.15 * noise(x * 1.7, z * 1.7, by);
    const pool = (x, z) => { const now = basinBy(x, z, cell); return now < 0.67 ? 0 : Math.min(now, basinBy(x, z, hash) + 0.04); };
    let centre, reach;
    if (s.boss) {
      const a = worldLayout().arenas.find((x) => x.bosses[0] === s.boss);
      if (!a) return null;
      [centre, reach] = [a, a.radius * 0.8];
    } else {
      centre = worldLayout().signs.find((p) => p.region === s.realm);
      if (!centre) return null;
      reach = 200;
    }
    const solids = new Map();
    const free = (x, z, by) => {
      for (const cx of [chunkOf(x - 4), chunkOf(x + 4)]) for (const cz of [chunkOf(z - 4), chunkOf(z + 4)]) {
        const key = `${cx},${cz}`;
        if (!solids.has(key)) solids.set(key, contactsOf(chunkContent(cx, cz).props));
        if (solids.get(key).some((c) => edgeDistance(c, x, z) < by)) return false;
      }
      return true;
    };
    if (s.lamp || s.eave) { // the street lamp nearest its Elder Sign, or a house's wall, with an open way back from it
      const sign = centre;
      const props = [];
      for (let cx = chunkOf(sign.x) - 3; cx <= chunkOf(sign.x) + 3; cx++) for (let cz = chunkOf(sign.z) - 3; cz <= chunkOf(sign.z) + 3; cz++) props.push(...chunkContent(cx, cz).props);
      const wanted = props.filter((p) => p.kind === (s.lamp ? 'lamp' : 'house')).sort((a, b) => Math.hypot(a.x - sign.x, a.z - sign.z) - Math.hypot(b.x - sign.x, b.z - sign.z));
      for (const p of wanted) for (let k = 0; k < 24; k++) {
        const dir = (k / 24) * Math.PI * 2;
        const at = (m) => [p.x - Math.sin(dir) * m, p.z - Math.cos(dir) * m];
        let edge = 0.6; // (metres out from the middle of it, where it ends)
        while (s.eave && edge < 14 && !free(...at(edge), 0.05)) edge += 0.25;
        if (![1.2, 2.4, 3.6, 4.8, 6].every((m) => free(...at(edge + m), 0.5) && Math.abs(g.world.ground(...at(edge + m)) - g.world.ground(p.x, p.z)) < 0.8)) continue;
        const [x, z] = at(s.eave ? edge : 0);
        return { x, z, dir };
      }
      return null;
    }
    let best = null;
    for (let i = 0; i < 40000; i++) { // a spiral out from there: the deepest place on the ground asked, level, with nothing about it
      const [a, r] = [i * 2.39996, reach * Math.sqrt(i / 40000)];
      const [x, z] = [centre.x + Math.sin(a) * r, centre.z + Math.cos(a) * r];
      const basin = pool(x, z) - r * 0.0002;
      if (basin < 0.63 || (best && basin < best.deep)) continue;
      if (!s.boss && inDungeon(x, z)) continue;
      const y = g.world.ground(x, z);
      if (s.ground && !s.ground.includes(groundAt(g, x, y, z))) continue;
      if (s.ground && [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].filter(([u, v]) => s.ground.includes(groundAt(g, x + u, g.world.ground(x + u, z + v), z + v))).length < 4) continue; // (no strip of it at the edge of another)
      const lean = Math.hypot(g.world.ground(x + 0.7, z) - g.world.ground(x - 0.7, z), g.world.ground(x, z + 0.7) - g.world.ground(x, z - 0.7)) / 1.4;
      const deep = basin - 1.6 * Math.max(0, lean - 0.05); // (the more level the likelier: no water stands on a slope)
      if (lean > 0.12 || (best && deep < best.deep) || !free(x, z, 1.2)) continue;
      for (let k = 0; k < 12; k++) { // and a way to stand back from it
        const dir = (k / 12) * Math.PI * 2;
        const at = (m) => [x - Math.sin(dir) * m, z - Math.cos(dir) * m];
        if (![1.5, 3, 4.5, 6].every((m) => free(...at(m), 0.9) && Math.abs(g.world.ground(...at(m)) - y) < 0.35)) continue;
        best = { x, z, dir, deep };
        break;
      }
    }
    return best;
  }, s);
  if (!found) { console.log(`no place for ${s.name}`); continue; }
  const shots = s.eye ? [['', s.eye, s.at]] : views.map((v) => [`_${v}`, ...(v === 'low' ? [[0.4, -5.5, 0.75], [0, 1.5, 0]] : v === 'down' ? [[0.1, -1.3, 1.65], [0, 0.1, 0]] : [[0.2, -3.2, 1.65], [0, 0.3, 0]])]);
  for (const [suffix, eye, at] of shots) {
    await blind(page, true);
    await page.evaluate(async ({ found, eye, at }) => {
      const g = window.game;
      const { teleport } = await import('/src/systems/checkpoints.ts');
      const [fx, fz] = [Math.sin(found.dir), Math.cos(found.dir)];
      const put = ([u, v, h]) => { const [x, z] = [found.x + fx * v + fz * u, found.z + fz * v - fx * u]; return [x, g.world.ground(x, z) + h, z]; };
      const [e, a] = [put(eye), put(at)];
      const [dx, dz] = [a[0] - e[0], a[2] - e[2]];
      const n = Math.hypot(dx, dz) || 1;
      const me = [e[0] - (dx / n) * 0.3 + (dz / n) * 1.4, e[2] - (dz / n) * 0.3 - (dx / n) * 1.4]; // beside the eye, out of the picture, the lantern on what is photographed
      teleport(g, { x: me[0], z: me[1], yaw: Math.atan2(a[0] - me[0], a[2] - me[1]) });
      g.ecs.c.health.get(g.player.id).immortal = true;
      window.world.update(e[0], e[2], 300000);
      window.__cam = { pos: e, at: a };
    }, { found, eye, at });
    lap('placed');
    if (weather !== 'clear') await page.waitForFunction(() => window.__soaked > 0.97, null, { timeout: 60000, polling: 200 }).catch(() => {}); // (soaked through while nothing is drawn: at its own pace that is twelve seconds, once a run)
    await settle(page, page0.settle, gain);
    await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.display = 'none'))); // (what the game says as one arrives is shown again after `settle` hid it)
    for (let k = 0; k < frames; k++) {
      const file = `${out}/${s.name}${suffix}${frames > 1 ? `-${k}` : ''}.png`;
      await page.screenshot({ path: file, timeout: 180_000 });
      console.log(file);
      if (k < frames - 1) await page.waitForTimeout(gap);
    }
    if (info) appendFileSync(info, JSON.stringify({ shot: s.name + suffix, ...(await frameInfo(page)) }) + '\n');
  }
}
await browser.close();
