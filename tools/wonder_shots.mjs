/**
 * Photographs the realms' living wonders (2026-12-31; docs/SKIES.md, Part II; render/wonders/) in the running game: it goes to the realm, waits until the wonder is about, stands the
 * investigator before it and takes the picture, through the game's own camera or a free one. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/store_shots.mjs) and
 * the dev server running (`npm run dev`).
 *
 *   node tools/wonder_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--phase 0.35] [--weather clear] [--mind 100] [--run 6] [--frames 1 --gap 500] [--info stats.jsonl]
 *        [--at sign:out:bear | --at x:z] [--walk | --sprint] [--quick | --near 1 --settle 2] <wonder>[/<view>] ...
 *
 * A wonder: `medusae`, `great` and whatever else `window.life.wonders.places()` names. A view: `play[:out[:bear[:pitch[:nth]]]]`, `out` metres before it (9), from `bear` degrees round it, the camera
 * `pitch` radians down, before the `nth` of them; `free[:out[:bear[:up[:fov[:nth]]]]]`, an eye of the tool's own, `up` metres higher than the thing it looks at. `--run` seconds of the game go by first; `--frames`
 * takes that many, `--gap` milliseconds of the game apart. `--mind` holds his sanity there. `--walk` has him walk on (or `--sprint` run) while the frames are taken: for how a wonder gives way to him.
 */

import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { blind, drawn, frameInfo, lap, made, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

/** Where each is looked for: a sign, metres out from its stone, radians off the straight way out; or a place on the map, [x, z]. */
const WHERE = {
  medusae: ['dream_hatheg', 20, 0], great: ['dream_hatheg', 20, 0], flock: ['hub_quad', 0, 0], throng: ['prov_kingsport', 0, 0],
  upwater: ['rlyeh_door', 20, 0], uppool: ['rlyeh_door', 20, 0], shapes: ['beyond_shore', 24, 0], smallshapes: ['beyond_shore', 24, 0], bubbles: ['beyond_shore', 24, 0], ink: ['hub_quad', 20, 0], dream: ['dream_wood', 20, 0],
  elmo: [-306, 130], fireflies: [-395, 765], oaks: ['dream_wood', 20, 0], seaglow: [1046, 714], foxfire: [145, 874], gardens: ['yuggoth_pitch', 20, 0],
  lice: ['rlyeh_door', 20, 0], marsh: [-300, 840], shoal: [1046, 714], lakefish: [894 + 0, 800], dolphins: ['rlyeh_door', 20, 0], devils: ['mountains_camp', 20, 0], memory: ['pnakotus_camp', 20, 0], dispersed: ['knyan_serpents', 20, 0],
  pigeons: [864, 200], flight: [864, 200], church: [852, 200], magah: ['dream_hatheg', 20, 0], magahflight: ['dream_hatheg', 20, 0],
  cloaks: [-306, 130], whites: ['dream_hatheg', 20, 0],
  penguins: ['mountains_camp', 40, 0], sledging: ['mountains_camp', 40, 0], peering: ['mountains_camp', 40, 0], highbirds: ['knyan_serpents', 20, 0],
};

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: wonder_shots.mjs <out dir> [--url u] [--phase p] <wonder>[/<view>] ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const [phase, mind, run] = [Number(flag('--phase', '0.35')), Number(flag('--mind', '100')), Number(flag('--run', '6'))];
const weather = flag('--weather', 'clear');
const [frames, gap] = [Number(flag('--frames', '1')), Number(flag('--gap', '500'))];
const info = flag('--info', '');
const at = flag('--at', '');
const page0 = pageOptions(args);
const taken = new Set(['--url', '--phase', '--mind', '--run', '--weather', '--frames', '--gap', '--info', '--at', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const goes = args.includes('--walk') || args.includes('--sprint');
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

/** His keys: made in the page and not by the browser, and with no sound to be had, for a real key starts the game's (tools/shot_page.mjs). */
const press = (down) => page.evaluate(([on, run]) => {
  window.AudioContext = class { constructor() { throw new Error('silent'); } };
  for (const code of run ? ['ShiftLeft', 'KeyW'] : ['KeyW']) window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
}, [down, args.includes('--sprint')]);

let here = '';
for (const ask of asked) {
  const [wonder, view = 'play'] = ask.split('/');
  const [kind, ...n] = view.split(':');
  const num = n.map((v) => (v === '' ? undefined : Number(v)));
  const spot = at ? at.split(':').map((v) => (Number.isFinite(Number(v)) ? Number(v) : v)) : (WHERE[wonder] ?? (() => { throw new Error(`no such wonder: ${wonder}`); })());
  const [sign, off, bear] = spot;
  await blind(page, true);
  if (here !== `${sign}:${off}:${bear}`) {
    here = `${sign}:${off}:${bear}`;
    await page.evaluate(async ({ sign, off, bear }) => {
      const g = window.game;
      const { teleport, discover, signPlace } = await import('/src/systems/checkpoints.ts');
      const { worldLayout } = await import('/src/world/placements.ts');
      for (const s of worldLayout().signs) discover(g, s.id);
      let [p, yaw] = [{ x: sign, z: off }, 0];
      if (typeof sign === 'string') {
        const s = signPlace(sign);
        yaw = Math.atan2(s.x - s.rest.x, s.z - s.rest.z) + Math.PI + (bear || 0);
        p = { x: s.rest.x + Math.sin(yaw) * (off || 0), z: s.rest.z + Math.cos(yaw) * (off || 0) };
      }
      window.__cam = null;
      teleport(g, { ...p, yaw });
      window.world.update(p.x, p.z, 300000);
    }, { sign, off, bear });
    await made(page);
  }
  await page.waitForFunction((w) => window.life.wonders.places()[w]?.length, wonder, { timeout: 20000, polling: 250 }).catch(() => {}); // (it is worked out a little at a time)
  await page.waitForTimeout(500);
  const found = await page.evaluate(async ({ wonder, kind, num }) => {
    const g = window.game;
    const { teleport } = await import('/src/systems/checkpoints.ts');
    const { CAMERA_MODES } = await import('/src/data/cameraModes.ts');
    const D = Math.PI / 180;
    const nth = (kind === 'play' ? num[3] : num[4]) ?? 0;
    const it = (window.life.wonders.places()[wonder] ?? [])[nth];
    if (!it) return null;
    const out = num[0] ?? 9;
    const from = (num[1] ?? 0) * D;
    const p = { x: it.x + Math.sin(from) * out, z: it.z + Math.cos(from) * out };
    window.__cam = null;
    if (kind === 'play') {
      const yaw = Math.atan2(it.x - p.x, it.z - p.z);
      teleport(g, { ...p, yaw });
      window.world.update(p.x, p.z, 300000);
      const pitch = num[2] ?? CAMERA_MODES[g.camera.mode].pitch;
      window.__look = { yaw, pitch };
      Object.assign(g.camera, { yaw, prevYaw: yaw, pitch, prevPitch: pitch });
    } else {
      const up = num[2] ?? 1;
      window.__cam = { pos: [p.x, Math.max(it.y + up, g.world.ground(p.x, p.z) + 0.5), p.z], at: [it.x, it.y, it.z], fov: num[3] ?? 66 };
    }
    return it;
  }, { wonder, kind, num });
  if (!found) { console.log(`${ask}: none about`); continue; }
  await page.evaluate((name) => window.life.wonders.call(name), wonder); // (one that comes but now and then comes now)
  await page.waitForTimeout(run * 1000);
  await settle(page, page0.settle);
  if (goes) await press(true);
  for (let k = 0; k < frames; k++) {
    if (k) { await blind(page, true); await page.waitForTimeout(gap); await blind(page, false); await drawn(page, 2); }
    const shot = await page.evaluate(() => {
      const c = window.pipeline.shot();
      const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      return { png: c.toDataURL('image/png'), mean: Number((sum / (data.length / 4) / 255).toFixed(4)) };
    });
    const key = `${ask.replace(/[^\w.-]+/g, '_')}${frames > 1 ? `-${k}` : ''}`;
    writeFileSync(`${out}/${key}.png`, Buffer.from(shot.png.split(',')[1], 'base64'));
    if (info) appendFileSync(info, JSON.stringify({ key, mean: shot.mean, ...(k ? {} : await frameInfo(page)) }) + '\n');
  }
  if (goes) await press(false);
  lap(ask);
  console.log(ask);
}
await browser.close();
