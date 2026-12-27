/**
 * The menus' other plates (2026-12-23, asked for: every menu made to look better), beside the realms' (tools/realm_plates.mjs): the two
 * mounts before the coach house, for the Elder Sign's Mounts tab, and what a setting changes, seen in the game itself, for the Settings page
 * (the camera's two looks, the surface relief on and off, a failing mind's effects on and off). Needs Playwright with a Chromium
 * (`PLAYWRIGHT_MODULE`) and the dev server running (`npm run dev`); then `python3 -I tools/realm_plates.py <out dir>` packs them into public/plates.
 *
 *   node tools/menu_plates.mjs <out dir> mounts|settings [name ...] [--url http://127.0.0.1:5173]
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, lap, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const [out, what] = args;
if (!out || !['mounts', 'settings'].includes(what)) throw new Error('usage: menu_plates.mjs <out dir> mounts|settings [name ...] [--url u]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const taken = new Set(['--url', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const names = args.slice(2).filter((a) => !a.startsWith('--') && !taken.has(a));
mkdirSync(out, { recursive: true });
const keep = (name, url) => (writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64')), console.log(`${out}/${name}.png`));

if (what === 'mounts') {
  const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
  const browser = await (pw.chromium ?? pw.default.chromium).launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(`${base}/?mounts`);
  await page.waitForFunction(() => window.exhibit, null, { timeout: 180000 });
  await page.keyboard.press('h'); // the coach house's own words put away
  await page.evaluate((lift) => { window.exhibit.size(360); window.exhibit.uniforms.uAmbient.value.addScalar(lift); }, 0.16);
  for (const [id, at, radius] of [['grey', [0, 1.15, 1.2], 6.9], ['automobile', [0, 1.0, 0], 5.0]]) {
    if (names.length && !names.includes(id)) continue;
    keep(`mount_${id}`, await page.evaluate((o) => window.exhibit.photograph(o), { mount: id, driver: true, at, radius, ride: [[1, 0]], yaw: -0.82, pitch: 0.12 }));
  }
  await browser.close();
} else {
  /** Where each stands (`sign`, metres out from it, radians off the way out), the camera's yaw off the investigator's back, its pitch (none: the look's own), the settings held, the mind, and the part of the picture taken, twice its size (`crop`: left, top, in its own pixels). All of the demo's own ground: these ship with it. */
  const ROAD = { sign: 'hub_dream', dist: 6, phase: 0.35 };
  const VIEWS = {
    set_camera_0: { ...ROAD, settings: { camera: 0 } },
    set_camera_1: { ...ROAD, settings: { camera: 1 } },
    set_relief_0: { ...ROAD, cam: 0.5, pitch: 0.62, crop: [160, 150], settings: { relief: 0 } },
    set_relief_1: { ...ROAD, cam: 0.5, pitch: 0.62, crop: [160, 150], settings: { relief: 1 } },
    set_fx_0: { ...ROAD, cam: 0.25, pitch: 0.02, mind: 6, settings: { fxCap: 0 } },
    set_fx_1: { ...ROAD, cam: 0.25, pitch: 0.02, mind: 6, settings: { fxCap: 1 } },
  };
  const page0 = pageOptions(args);
  const { browser, page } = await openGame(base, { ...page0, errors: true });
  await page.evaluate(async () => {
    const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
    for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
    const { CLOCK } = await import('/src/data/lifeTuning.ts');
    const { SIM } = await import('/src/data/tuning.ts');
    const { CAMERA_MODES, cameraModeOf } = await import('/src/data/cameraModes.ts');
    window.__view = null;
    setInterval(() => { // the hour, the camera and the mind held as asked, and the investigator alone
      const [g, v] = [window.game, window.__view];
      if (!v || !g.overworld) return;
      g.overworld.hurried = (((v.phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz) % CLOCK.night + CLOCK.night) % CLOCK.night;
      const yaw = g.ecs.c.transform.get(g.player.id).yaw + (v.cam ?? 0);
      const pitch = v.pitch ?? CAMERA_MODES[cameraModeOf(window.settings.camera)].pitch;
      Object.assign(g.camera, { yaw, prevYaw: yaw, pitch, prevPitch: pitch });
      g.mind.sanity = v.mind ?? 100;
      for (const e of g.ecs.c.brain.keys()) if (e !== g.player.id) g.ecs.c.dead.set(e, true);
    }, 40);
  });
  for (const [name, v] of Object.entries(VIEWS)) {
    if (names.length && !names.some((n) => name.startsWith(n))) continue;
    await blind(page, true);
    await page.evaluate(async (view) => {
      const g = window.game;
      const { teleport, signPlace, discover } = await import('/src/systems/checkpoints.ts');
      const sign = signPlace(view.sign);
      discover(g, view.sign);
      // (seen through Classic, unless the view is of a look: what the crops and pitches above were chosen in)
      Object.assign(window.settings, { fxCap: 0, relief: 1, camera: 1 }, view.settings);
      const dir = Math.atan2(sign.x - sign.rest.x, sign.z - sign.rest.z) + Math.PI + (view.bear ?? 0);
      const [x, z] = [sign.rest.x + Math.sin(dir) * view.dist, sign.rest.z + Math.cos(dir) * view.dist];
      teleport(g, { x, z, yaw: dir + (view.turn ?? 0) });
      g.ecs.c.health.get(g.player.id).immortal = true;
      Object.assign(g.overworld.weather, { kind: 'clear', want: 'clear', amount: 0, until: g.frame + 216000 });
      window.world.update(x, z, 300000);
      window.__view = view;
    }, v);
    await settle(page, page0.settle);
    keep(name, await page.evaluate((crop) => {
      const shot = window.pipeline.shot();
      if (!crop) return shot.toDataURL('image/png');
      const part = Object.assign(document.createElement('canvas'), { width: shot.width, height: shot.height });
      const ctx = part.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(shot, crop[0], crop[1], shot.width / 2, shot.height / 2, 0, 0, shot.width, shot.height);
      return part.toDataURL('image/png');
    }, v.crop));
    lap(name);
  }
  await browser.close();
}
