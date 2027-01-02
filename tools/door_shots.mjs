/**
 * Photographs the lit doors of those shut in (data/shutIns.ts; docs/SIDE_QUESTS.md) in the running game, as a player comes to them: the house from the
 * street, the prompt, the knock from behind and from his side as rows of frames, the voice that answers, and what the curtains do meanwhile.
 * tools/poi_studio.mjs `--doors` is quicker for the houses alone. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`) and `npm run dev` running.
 *
 *   node tools/door_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--hour gloaming] [--every 6] [--row 6] [--lang de] [--quick] <id>[:<what>,<what>...] ...
 *
 * What: `street` (from ten metres off, no HUD), `ask` (the prompt over the lit door), `knock` (a sheet of the walk up, the three raps and the answer, every
 * `--every` frames: above, the game's own camera; below, from his side), `talk` (the voice's first words, with the HUD), `window` (a row of their
 * curtains from three metres off, as he comes, knocks and is spoken to). None named: `ask,knock,talk`. The game is held still and stepped by hand between pictures, so a row is the
 * motion as it is played whatever the renderer takes.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, drawn, lap, made, openGame, PAGE_FLAGS, pageOptions } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: door_shots.mjs <out dir> [--url u] [--hour h] [--every n] [--row n] [--lang l] [--quick] <id>[:street,ask,knock,talk,window] ...');
const VALUED = ['--url', '--hour', '--every', '--row', '--lang', ...PAGE_FLAGS];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(VALUED.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wanted = args.filter((a, i) => i > 0 && !a.startsWith('--') && !taken.has(i));
const [every, row] = [Number(flag('--every', '6')), Number(flag('--row', '6'))];
const options = pageOptions(args);
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(flag('--url', 'http://127.0.0.1:5173'), { ...options, errors: true });
await page.evaluate(async ({ hour, lang }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  const { HOUR_FROM } = await import('/src/systems/clock.ts');
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  const { knockAt } = await import('/src/systems/knock.ts');
  const { shutInSpot } = await import('/src/world/shutInAt.ts');
  const { teleport } = await import('/src/systems/checkpoints.ts');
  if (lang) (await import('/src/core/i18n.ts')).setLanguage?.(lang);
  const g = window.game;
  for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  setInterval(() => { // the night held at the hour asked
    const need = ((HOUR_FROM[hour] + 0.03 - CLOCK.start) * CLOCK.night - g.frame / SIM.hz) % CLOCK.night;
    g.overworld.hurried = need < 0 ? need + CLOCK.night : need;
  }, 100);
  // a camera of the script's own over the game's, when there is one (as tools/town_shots.mjs)
  const cam = window.camera;
  const [original, where] = [cam.updateMatrixWorld.bind(cam), cam.getWorldPosition.bind(cam)];
  cam.getWorldPosition = (t) => (window.__cam ? t.set(...window.__cam.pos) : where(t));
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
    original(force);
  };
  const c = g.ecs.c;
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  window.__door = {
    /** Stands him `out` metres before the door's step and `across` to its left, facing it, with the camera at his back. */
    stand(id, off, across = 0) {
      const spot = shutInSpot(id);
      const yaw = spot.house.yaw;
      const at = { x: spot.step.x + Math.sin(yaw) * off + Math.cos(yaw) * across, z: spot.step.z + Math.cos(yaw) * off - Math.sin(yaw) * across, yaw: yaw + Math.PI };
      teleport(g, at);
      c.health.get(g.player.id).immortal = true;
      g.camera.yaw = at.yaw;
      Object.assign(g.camera, { pitch: 0.12 });
      window.world.update(at.x, at.z, 300000);
      return spot;
    },
    /** An eye in the door's own frame: metres out from the step, to its left, up from the stone; looking at the like. */
    eye(id, o, a, h, to, ta, th, fov = 50) {
      const spot = shutInSpot(id);
      const [s, k] = [Math.sin(spot.house.yaw), Math.cos(spot.house.yaw)];
      const y = g.world.ground(spot.step.x, spot.step.z);
      const at = (oo, aa, hh) => [spot.step.x + s * oo + k * aa, y + hh, spot.step.z + k * oo - s * aa];
      window.__cam = { pos: at(o, a, h), at: at(to, ta, th), fov };
    },
    side: (id) => shutInSpot(id).side,
    knock: (id) => knockAt(g, id),
    step(n) { window.fxlab.skip(n / 60); },
    async shoot(label, draws = 1) {
      const r = window.pipeline.renderer;
      r.render = r.__draw;
      for (let i = 0; i < draws; i++) await frame();
      await window.__dressed();
      const cv = window.pipeline.shot();
      r.render = r.__blind;
      return { url: cv.toDataURL('image/png'), label };
    },
    frame,
  };
}, { hour: flag('--hour', 'gloaming'), lang: flag('--lang', '') });

/** Pictures set out on one sheet, `n` to a row. */
const sheet = async (name, shots, n) => {
  const url = await page.evaluate(async ({ shots, n }) => {
    const pics = [];
    for (const s of shots) {
      const im = Object.assign(new Image(), { src: s.url });
      await im.decode();
      pics.push({ im, label: s.label });
    }
    const [w, h] = [pics[0].im.width, pics[0].im.height + 14];
    const cv = Object.assign(document.createElement('canvas'), { width: w * Math.min(n, pics.length), height: h * Math.ceil(pics.length / n) });
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#eee';
    pics.forEach(({ im, label }, i) => {
      ctx.drawImage(im, (i % n) * w, Math.floor(i / n) * h + 14);
      ctx.fillText(label, (i % n) * w + 4, Math.floor(i / n) * h + 11);
    });
    return cv.toDataURL('image/png');
  }, { shots, n });
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${out}/${name}.png`);
};

/** The interface shown (all but the debug panel), or hidden. */
const hud = (on) => page.evaluate((show) => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = show && !/fx cap|H hides/i.test(d.textContent ?? '') ? '' : 'hidden')), on);
const photo = async (name) => {
  await blind(page, false);
  await drawn(page, 3);
  await page.screenshot({ path: `${out}/${name}.png`, timeout: 300000 });
  await blind(page, true);
  console.log(`${out}/${name}.png`);
};
const ready = async (id, off, across) => {
  await blind(page, true);
  await hud(false);
  await page.evaluate(({ id, off, across }) => { window.fxlab.hold(false); window.__cam = undefined; window.game.player.knock = null; window.__door.stand(id, off, across); }, { id, off, across });
  await made(page);
  await page.waitForTimeout(options.settle);
  await page.evaluate(() => { window.relief?.finish?.(); return window.near?.finish?.(); }).catch(() => {});
  lap(`${id} ready`);
};

const WINDOW = { far: 2.6, up: 1.55 }; // where the eye is before their window, from the wall and from the stone
for (const want of wanted) {
  const [id, list] = want.split(':');
  for (const what of (list ?? 'ask,knock,talk').split(',')) {
    if (what === 'street') {
      await ready(id, 3.5, 1.2);
      await page.evaluate((id) => window.__door.eye(id, 9, 5, 1.8, 0, -0.6, 1.7, 60), id);
      await photo(`${id}_street`);
    } else if (what === 'ask') {
      await ready(id, 1.9, 0.5);
      await hud(true);
      await page.waitForTimeout(1200);
      await photo(`${id}_ask`);
    } else if (what === 'knock') {
      await ready(id, 1.9, 0.5);
      const shots = await page.evaluate(async ({ id, every }) => {
        const [d, g] = [window.__door, window.game];
        window.fxlab.hold(true);
        const [behind, beside] = [[], []];
        const side = d.side(id);
        const me = () => g.ecs.c.actor.get(g.player.id);
        d.knock(id);
        for (let f = 0; f <= 400; f += every) {
          const label = `f${f} ${me().move ?? '-'}${me().move ? me().frame : ''}`;
          window.__cam = undefined;
          behind.push(await d.shoot(label));
          d.eye(id, 0.25, side * 2.6, 1.25, -0.15, 0, 1.15, 48); // from the side their window is on: the lantern's is behind him
          beside.push(await d.shoot(label));
          window.__cam = undefined;
          if (!g.player.knock && f > 12) break;
          d.step(every);
        }
        window.fxlab.hold(false);
        return { behind, beside };
      }, { id, every });
      await sheet(`${id}_knock_behind`, shots.behind, row);
      await sheet(`${id}_knock_beside`, shots.beside, row);
    } else if (what === 'talk') {
      await ready(id, 1.2, 0);
      await page.evaluate((id) => window.__door.knock(id), id);
      await hud(true);
      await page.waitForFunction(() => window.game.player.listening !== null, null, { timeout: 60000 });
      await page.waitForTimeout(3500);
      await photo(`${id}_talk`);
      await page.keyboard.press('e');
    } else if (what === 'window') {
      await ready(id, 6.5, 0);
      const shots = await page.evaluate(async ({ id, W }) => {
        const [d, g] = [window.__door, window.game];
        const { shutFront } = await import('/src/world/shutInHouse.ts');
        const { shutInSpot } = await import('/src/world/shutInAt.ts');
        const spot = shutInSpot(id);
        const x = shutFront(spot.house).window.x;
        window.fxlab.hold(true);
        const look = () => d.eye(id, W.far, x, W.up, -0.4, x, W.up, 42);
        const list = [];
        const see = async (label) => { look(); list.push(await d.shoot(label)); window.__cam = undefined; };
        const on = async (seconds) => { for (let k = 0; k < Math.round(seconds * 10); k++) { d.step(6); await d.frame(); } };
        for (const t of [0, 4, 8]) { if (t) await on(4); await see(`alone ${t} s`); }
        d.stand(id, 1.2);
        await on(0.4); await see('come to the door');
        d.knock(id);
        await on(1.6); await see('knocked');
        for (let k = 0; k < 40 && g.player.listening === null; k++) await on(0.1);
        for (const t of [0.4, 1, 2]) { await on(0.6); await see(`answered ${t} s`); }
        // a voice, for no gesture has let the page sound: a word every third of a second
        const curve = Float32Array.from({ length: 100 }, (_, i) => i + 6 * Math.sin(i * 0.75));
        const npc = spot.id;
        g.events.emit('Speaking', { speaker: `npc:${npc}`, text: '', rate: 1, seconds: 4, curve });
        for (const t of [0.5, 0.7, 0.9]) { await on(t === 0.5 ? 0.5 : 0.2); await see(`speaking ${t} s`); }
        window.fxlab.hold(false);
        return list;
      }, { id, W: WINDOW });
      await sheet(`${id}_window`, shots, row);
    }
  }
}
await browser.close();
