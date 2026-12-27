/**
 * The menus' plates of the realms (2026-12-23, asked for: every menu made to look better): one picture for each Elder Sign, taken from the
 * game itself (the investigator from behind, lantern in hand, on the way out from the stone), shown beside a sign's name where one travels
 * from, on a save's row and on the journal's Journey page (src/ui/plates.ts). Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`) and the
 * dev server running (`npm run dev`); then `python3 -I tools/realm_plates.py <out dir>` packs the ones kept into public/plates.
 *
 *   node tools/realm_plates.mjs <out dir> [--url http://127.0.0.1:5173] [--part 1/2] [--quick] [sign ...]
 *
 * Every plate is the game's own low-res picture (pipeline.shot), no HUD, no sanity distortion, the hour and weather of `VIEWS`, or a
 * clear deep night. A sign's name may carry its own view: `sign@bear,dist,cam,pitch,phase,weather` (radians, metres, 0..1), to try one.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, lap, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

/** `bear`: radians off the way out from the stone; `dist`: metres along it; `cam`: the camera's yaw off the investigator's back; `at`: a place instead, in the realm's metres, and which way it looks. */
export const VIEWS = {
  hub_quad: { dist: 26, bear: 0, turn: Math.PI, phase: 0.4 },
  hub_dream: { dist: 6, phase: 0.35 },
  arkham_streets: { dist: 9, phase: 0.08, cam: 0.4 },
  arkham_heath: { dist: 8, phase: 0.04, cam: 0.5 },
  dunwich_village: { dist: 8, phase: 0.1 },
  dunwich_hills: { dist: 10, bear: 0.6, phase: 0.86, cam: -0.4 },
  innsmouth_square: { dist: 6, phase: 0.45 },
  innsmouth_reef: { dist: 6, phase: 0.5, weather: 'storm', cam: 0.5 },
  prov_benefit: { dist: 6, phase: 0.1, weather: 'rain' },
  prov_kingsport: { dist: 6, phase: 0.9, cam: 0.6 },
  vermont_road: { dist: 8, phase: 0.2 },
  mountains_camp: { dist: 6, phase: 0.88, cam: 0.4 },
  pnakotus_camp: { dist: 6, phase: 0.88 },
  knyan_serpents: { dist: 12, turn: Math.PI, phase: 0.4, cam: 0.5 },
  dream_wood: { dist: 6, phase: 0.3, weather: 'motes' },
  dream_sarnath: { dist: 6, phase: 0.9 },
  dream_hatheg: { dist: 6, phase: 0.3, cam: -0.5 },
  rlyeh_door: { dist: 10, phase: 0.4, weather: 'storm' },
  yuggoth_pitch: { dist: 6, phase: 0.4, cam: 0.5 },
  cloud_sign: { dist: 6, phase: 0.4, cam: 0.5 },
  lattice_vertex: { dist: 6, phase: 0.4, cam: -0.5 },
  hub_archive: { dist: 5, bear: -1.6, cam: -0.4, pitch: 0.1 },
  dunwich_sentinel: { dist: 7, bear: 1.6, cam: 0.4, pitch: 0.1, phase: 0.2 },
  prov_church: { dist: 5, bear: 1.6, pitch: 0.1 },
  prov_catacombs: { dist: 5, bear: 1.6, pitch: 0.1 },
  vermont_dark: { dist: 9, bear: -0.9, cam: -0.4, pitch: 0.1, phase: 0.12 },
  mountains_city: { dist: 5, cam: 0.5 },
  pnakotus_archives: { dist: 5, bear: -1.2, cam: -0.3, pitch: 0.1 },
  dream_ulthar: { dist: 5, cam: 0.5 },
  dream_zin: { dist: 4, bear: 1.6, pitch: 0.1 },
};

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: realm_plates.mjs <out dir> [--url u] [--part i/n] [sign ...]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const [part, parts] = flag('--part', '1/1').split('/').map(Number);
const page0 = pageOptions(args);
const taken = new Set(['--url', '--part', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const wants = args.slice(1).filter((a) => !a.startsWith('--') && !taken.has(a));
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
const signs = await page.evaluate(async () => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  window.settings.camera = 1; // Classic: the views' pitches were chosen through it
  const { CLOCK } = await import('/src/data/lifeTuning.ts');
  const { SIM } = await import('/src/data/tuning.ts');
  window.__phase = 0.3;
  setInterval(() => { // the night held at the hour asked
    const g = window.game;
    if (!g.overworld) return;
    g.overworld.hurried = (((window.__phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz) % CLOCK.night + CLOCK.night) % CLOCK.night;
  }, 100);
  const { worldLayout } = await import('/src/world/placements.ts');
  return worldLayout().signs.map((s) => s.id);
});
if (!wants.length) console.log(signs.join(' '));
const list = (wants.length ? wants : signs).filter((_, i) => i % parts === part - 1);

for (const want of list) {
  const [id, own] = want.split('@');
  const v = { dist: 6, bear: 0, cam: 0, turn: 0, pitch: 0.12, phase: 0.3, weather: 'clear', ...VIEWS[id] };
  if (own) {
    const [bear, dist, cam, pitch, phase, weather] = own.split(',');
    Object.assign(v, { turn: 0, ...(bear && { bear: Number(bear) }), ...(dist && { dist: Number(dist) }), ...(cam && { cam: Number(cam) }), ...(pitch && { pitch: Number(pitch) }), ...(phase && { phase: Number(phase) }), ...(weather && { weather }) });
  }
  await blind(page, true);
  await page.evaluate(async ({ id, v }) => {
    const g = window.game;
    const { teleport, signPlace, discover } = await import('/src/systems/checkpoints.ts');
    const sign = signPlace(id);
    discover(g, id); // a lit stone, no beacon over it
    window.__phase = v.phase;
    const dir = Math.atan2(sign.x - sign.rest.x, sign.z - sign.rest.z) + Math.PI + v.bear;
    const [x, z] = [sign.rest.x + Math.sin(dir) * v.dist, sign.rest.z + Math.cos(dir) * v.dist];
    teleport(g, { x, z, yaw: dir + v.turn });
    g.ecs.c.health.get(g.player.id).immortal = true;
    Object.assign(g.overworld.weather, { kind: v.weather, want: v.weather, amount: v.weather === 'clear' ? 0 : 1, until: g.frame + 216000 });
    window.world.update(x, z, 300000);
    window.__hold = v;
    window.__alone ??= setInterval(() => { // the investigator alone in it: whatever wakes near is gone till the next rest
      const { brain, dead } = window.game.ecs.c;
      for (const e of brain.keys()) if (e !== window.game.player.id) dead.set(e, true);
    }, 40);
  }, { id, v });
  await page.evaluate(() => { // the camera kept where it is asked, the mind whole
    window.__keep ??= setInterval(() => {
      const [g, v] = [window.game, window.__hold];
      if (!v) return;
      const yaw = g.ecs.c.transform.get(g.player.id).yaw + v.cam;
      Object.assign(g.camera, { yaw, prevYaw: yaw, pitch: v.pitch, prevPitch: v.pitch });
      const s = g.player.sanity;
      if (s && typeof s === 'object' && 'value' in s) s.value = 100;
    }, 50);
  });
  await settle(page, page0.settle);
  const url = await page.evaluate(() => window.pipeline.shot().toDataURL('image/png'));
  const name = own ? `${id}@${own.replace(/[^\w.,-]/g, '')}` : id;
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${out}/${name}.png`);
  lap(name);
}
await browser.close();
