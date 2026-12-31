/**
 * Photographs the light of the game as a player sees it (2026-12-31; docs/ATMOSPHERE.md, "The moon as the one light"): the investigator in the picture,
 * through the game's own camera, out in every realm by its Elder Signs and in the rooms of the dungeons, and measures what light there is in
 * each picture, so two states of the game can be held side by side. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as
 * tools/store_shots.mjs) and the dev server running (`npm run dev`).
 *
 *   node tools/light_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--phase 0.35] [--weather rain] [--set land,rooms,halls] [--job 1/2]
 *        [--info stats.jsonl] [--timed] [--frames 1 --gap 400] [--hood] [--eval "js"] [--quick | --near 1 --settle 2] [place ...]
 *
 * A place: `sign:<id>[:out[:bear[:turn]]]`, `out` metres (6) from where one rests at that sign, `bear` radians off the straight way out of it, and the camera
 * `turn` radians off his back; `moon:<id>[:out[:bear[:turn]]]`, the same place, looking `turn` radians off the moon; `room:<dungeon>/<room>[:u:v:yaw]`, `u` metres to the right of the way through and `v` along it from the middle (just
 * inside the way in, if not said), looking `yaw` radians off the way through; `pane:<dungeon>/<room>[:nth[:off[:side]]]`, before the `nth` window of that room that has the moon in it, `off` metres from it; `<region>@x,z,yaw`, metres from the region's south-west corner. No place: the
 * sets named (`SETS`; all of them, if none is). `--phase` holds the night there (0 the gloaming, 0.35 the deep, 0.86 the grey before the dawn).
 * `--hood` puts his lantern out: what the place's own light does. `--eval` runs in the page before the pictures (a setting tried: `P.post`, `P.world` are the uniforms).
 *
 * Each picture is the game's own, 640 x 360, written at twice its size. `--info` appends a line for each: `mean` the mean brightness (0..1), `p` its
 * 5th, 25th, 50th, 75th, 95th and 99th parts in a hundred, `black` the share of it under 0.02, `lit` over 0.35, `span` how many times
 * brighter its 95th is than its median, `local` the mean contrast between a pixel and the 32 about it, and `warm` the share of its light that is warmer than grey;
 * with `--timed` also the frame's draws, triangles and milliseconds.
 */

import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { blind, drawn, frameInfo, lap, made, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

const SETS = {
  land: ['sign:hub_quad:9', 'sign:arkham_streets:6', 'sign:arkham_heath:6', 'sign:dunwich_hills:8', 'sign:innsmouth_square:7', 'sign:prov_benefit:7', 'sign:vermont_dark:7', 'sign:mountains_camp:7',
    'sign:pnakotus_camp:7', 'sign:knyan_serpents:9', 'sign:dream_wood:7', 'sign:dream_hatheg:7', 'sign:rlyeh_door:8', 'sign:yuggoth_pitch:7', 'sign:wood_clearing:7', 'sign:cloud_sign:7'],
  rooms: ['library/', 'witch_house/', 'shunned_cellar/', 'curwen_catacombs/', 'starry_wisdom/', 'whateley_farm/', 'yhanthlei/', 'elder_city/', 'archives/', 'tsath/', 'risen_rlyeh/', 'migo_cities/'].map((d) => `room:${d}*`),
  halls: ['witch_house', 'sentinel_hill', 'outsider_crypt', 'starry_wisdom', 'yhanthlei', 'rue_dauseil'].map((d) => `room:${d}/boss`),
};

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: light_shots.mjs <out dir> [--url u] [--phase p] [--set land,rooms,halls] [place ...]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const phase = Number(flag('--phase', '0.35'));
const weather = flag('--weather', 'clear');
const info = flag('--info', '');
const [frames, gap] = [Number(flag('--frames', '1')), Number(flag('--gap', '400'))];
const script = flag('--eval', '');
const [part, parts] = flag('--job', '1/1').split('/').map(Number);
const page0 = pageOptions(args);
const taken = new Set(['--url', '--phase', '--weather', '--info', '--frames', '--gap', '--eval', '--set', '--job', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const named = args.slice(1).filter((a) => !a.startsWith('--') && !taken.has(a));
const wants = (named.length ? named : flag('--set', Object.keys(SETS).join()).split(',').flatMap((s) => SETS[s])).filter((_, i) => i % parts === part - 1);
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ phase, weather, hood, script }) => {
  const g = window.game;
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0; // no sanity distortion
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  setInterval(() => { // the night held where it was asked, and the weather
    if (!g.overworld) return;
    const need = (phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    Object.assign(g.overworld.weather, { kind: weather, want: weather, amount: weather === 'clear' ? 0 : 1, until: g.frame + 216000 });
    g.ecs.c.health.get(g.player.id).immortal = true;
  }, 50);
  if (hood) {
    const update = window.camera.updateMatrixWorld.bind(window.camera); // (the last thing before a picture)
    window.camera.updateMatrixWorld = (f) => { worldUniforms.uLanternColor.value.set(0, 0, 0); update(f); };
  }
  window.P = { world: worldUniforms, post: window.pipeline.post.uniforms };
  if (script) await (0, eval)(`(async () => { ${script} })()`);
}, { phase, weather, hood: args.includes('--hood'), script });
lap('ready');

/** The measures of a picture (RGBA bytes). */
function measure({ width: w, height: h, data }) {
  const n = w * h;
  const l = new Float32Array(n);
  let [warm, sum] = [0, 0];
  for (let i = 0; i < n; i++) {
    const [r, g, b] = [data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255];
    l[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    sum += l[i];
    if (r > b * 1.08) warm += l[i];
  }
  const s = Float32Array.from(l).sort();
  const at = (p) => s[Math.min(n - 1, Math.floor(p * n))];
  let local = 0, m = 0;
  for (let y = 4; y < h - 4; y += 3) for (let x = 4; x < w - 4; x += 3) { // against the 32 about it, near and a little farther
    let a = 0;
    for (const r of [2, 4]) for (let k = 0; k < 16; k++) a += l[(y + Math.round(r * Math.sin((k * Math.PI) / 8))) * w + x + Math.round(r * Math.cos((k * Math.PI) / 8))];
    a /= 32;
    local += Math.abs(l[y * w + x] - a) / (a + 0.02);
    m++;
  }
  const f = (v) => Number(v.toFixed(4));
  return { mean: f(sum / n), p: [0.05, 0.25, 0.5, 0.75, 0.95, 0.99].map((p) => f(at(p))), black: f(s.findIndex((v) => v >= 0.02) / n), lit: f(1 - s.findIndex((v) => v >= 0.35) / n || 0), span: f(at(0.95) / Math.max(at(0.5), 0.004)), local: f(local / m), warm: f(warm / Math.max(sum, 1e-6)) };
}

const places = await page.evaluate(async ({ wants, phase }) => {
  const { signPlace } = await import('/src/systems/checkpoints.ts');
  const { worldLayout } = await import('/src/world/placements.ts');
  const { DIRS, regionRect } = await import('/src/world/worldMap.ts');
  const { REGIONS } = await import('/src/data/regions.ts');
  const up = (await import('/src/render/nightFx.ts')).moonDir(phase); // where the moon stands then
  const list = [];
  for (const w of wants) {
    const [kind, id, ...rest] = w.split(':');
    const nums = rest.map(Number);
    if (kind === 'sign' || kind === 'moon') {
      const s = signPlace(id);
      if (!s) { console.error(`no sign ${id}`); continue; }
      const [d, bear, turn] = [nums[0] ?? 6, nums[1] ?? 0, nums[2] ?? 0];
      const yaw = Math.atan2(s.x - s.rest.x, s.z - s.rest.z) + Math.PI + bear;
      const to = kind === 'moon' ? { yaw: Math.atan2(up.x, up.z) + turn, turn: 0 } : { yaw, turn };
      list.push({ key: `${kind === 'moon' ? 'moon_' : ''}${id}${rest.length > 1 ? `_${rest.slice(1).join('_')}` : ''}`, x: s.rest.x + Math.sin(yaw) * d, z: s.rest.z + Math.cos(yaw) * d, ...to });
    } else if (kind === 'room') {
      const [dungeon, room] = id.split('/');
      const l = worldLayout().dungeons.find((q) => q.layout.def.id === dungeon)?.layout;
      if (!l) { console.error(`no dungeon ${dungeon}`); continue; }
      const plain = l.rooms.filter((r) => !r.def.boss);
      const some = room === '*' ? [plain[1], plain[Math.floor(plain.length / 2)], plain[plain.length - 2]] : l.rooms.filter((r) => (room === 'boss' ? r.def.boss : r.def.id === room));
      for (const r of some) {
        const a = DIRS[r.axis];
        const [u, v, yaw] = [nums[0] ?? 0, nums[1] ?? -r.half + Math.min(7, r.half * 0.75), nums[2] ?? 0];
        list.push({ key: `${dungeon}-${r.def.id}${rest.length ? `_${rest.join('_')}` : ''}`, x: r.x + a.x * v + a.z * u, z: r.z + a.z * v - a.x * u, yaw: Math.atan2(a.x, a.z) + yaw, turn: 0 });
      }
    } else if (kind === 'pane') { // before a window of a room that has the moon in it
      const [dungeon, room] = id.split('/');
      const site = worldLayout().dungeons.find((q) => q.layout.def.id === dungeon);
      const r = site?.layout.rooms.find((q) => q.def.id === room);
      if (!r) { console.error(`no room ${id}`); continue; }
      const { dungeonPieces } = await import('/src/render/siteMeshes.ts');
      const spots = [];
      const making = dungeonPieces({ ...site, decor: [] }, spots);
      while (!making.next().done);
      const [nth, off, side] = [nums[0] ?? 0, nums[1] ?? 5.5, nums[2] ?? 2];
      const s = spots.filter((q) => q.pour && Math.max(Math.abs(q.x - r.x), Math.abs(q.z - r.z)) <= r.half + 0.5)[nth];
      if (!s) { console.error(`no such window in ${id}`); continue; }
      const [nx, nz] = s.pour.in;
      const at = { x: s.x + nx * off - nz * side, z: s.z + nz * off + nx * side };
      list.push({ key: `pane_${dungeon}-${room}${rest.length ? `_${rest.join('_')}` : ''}`, ...at, yaw: Math.atan2(s.x - at.x, s.z - at.z), turn: 0 });
    } else if (w.includes('@')) {
      const [region, at] = w.split('@');
      const [x, z, yaw] = at.split(',').map(Number);
      const b = regionRect(REGIONS.find((r) => r.id === region));
      list.push({ key: `${region}_${x}_${z}_${yaw}`, x: b.x0 + x, z: b.z0 + z, yaw, turn: 0 });
    } else console.error(`what is ${w}?`);
  }
  return list;
}, { wants, phase });

for (const p of places) {
  await blind(page, true);
  await page.evaluate(async (p) => {
    const g = window.game;
    const { teleport, discover } = await import('/src/systems/checkpoints.ts');
    const { worldLayout } = await import('/src/world/placements.ts');
    for (const s of worldLayout().signs) discover(g, s.id); // (a lit sign, and no beacon over it)
    teleport(g, { x: p.x, z: p.z, yaw: p.yaw });
    window.world.update(p.x, p.z, 300000);
  }, p);
  await made(page);
  const behind = () => page.evaluate(async (p) => { // the camera behind him, where no wall stands in its way (or as near to it as there is room)
    const g = window.game;
    const { raycast } = await import('/src/world/colliders.ts');
    const { setSanity } = await import('/src/systems/sanity.ts');
    const { CAMERA_MODES } = await import('/src/data/cameraModes.ts');
    setSanity(g, 100);
    const at = g.ecs.c.transform.get(g.player.id).pos;
    const { pitch, distance } = CAMERA_MODES[g.camera.mode];
    const free = (yaw) => { const a = { x: at.x, y: at.y + 1.5, z: at.z }; return raycast(g.world, a, { x: a.x - Math.sin(yaw) * (distance + 0.6), y: a.y + 0.8, z: a.z - Math.cos(yaw) * (distance + 0.6) }); };
    const want = p.yaw + p.turn;
    const yaw = [0, 0.2, -0.2, 0.4, -0.4, 0.7, -0.7].map((d) => want + d).find((y) => free(y) >= 0.98) ?? want;
    Object.assign(g.camera, { yaw, prevYaw: yaw, pitch, prevPitch: pitch });
  }, p);
  await behind(); // (before the first frame is drawn: a frame here is seconds, and every one drawn from another view is lost)
  await settle(page, page0.settle);
  for (let k = 0; k < frames; k++) {
    if (k) {
      await page.waitForTimeout(gap);
      await behind();
      await drawn(page, 1);
    }
    const shot = await page.evaluate(() => {
      const c = window.pipeline.shot();
      const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
      const big = Object.assign(document.createElement('canvas'), { width: c.width * 2, height: c.height * 2 });
      const x = big.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.drawImage(c, 0, 0, big.width, big.height);
      let bytes = '';
      for (let i = 0; i < data.length; i += 8192) bytes += String.fromCharCode(...data.subarray(i, i + 8192));
      return { png: big.toDataURL('image/png'), width: c.width, height: c.height, bytes: btoa(bytes) };
    });
    writeFileSync(`${out}/${p.key}${frames > 1 ? `-${k}` : ''}.png`, Buffer.from(shot.png.split(',')[1], 'base64'));
    const m = measure({ ...shot, data: Buffer.from(shot.bytes, 'base64') });
    console.log(p.key, JSON.stringify(m));
    if (info) appendFileSync(info, JSON.stringify({ place: p.key, ...m, ...(k || !args.includes('--timed') ? {} : await frameInfo(page)) }) + '\n');
  }
  lap(p.key);
}
await browser.close();
