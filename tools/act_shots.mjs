/**
 * Photographs somebody who waits at a place in the running game (2026-12-29), as a player comes upon them: what the light table (tools/act_sheet.mjs) cannot show, the
 * game's own light, mist and filter at 640 by 360, and the place about them. Needs Playwright with a Chromium and `npm run dev`.
 *
 *   node tools/act_shots.mjs <out> [--url http://127.0.0.1:5173] [--views path,lantern,talk,foe] [--far 12] [--near-by 4] [--from-side 0] [--frames 6] [--every 1.5] [--told <key>,<key>] <who> ...
 *
 * Views, each a row of frames so many game seconds apart: `path` from --far metres before them, `lantern` from --near-by metres, both by the game's own camera behind the
 * investigator; `talk` as the talk frames them; `foe` from --near-by metres, a rat swarm set down between them in the second frame. --from-side: degrees round them, from before
 * them to their own left. --at out,left: where he stands, in metres from them, in place of all that.
 * --told: what counts as heard already, by its key (data/outsideKeys.ts): it decides which of their standings they are in.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, made, openGame, PAGE_FLAGS, pageOptions } from './shot_page.mjs';

const args = process.argv.slice(2);
const TAKES = ['--url', '--views', '--far', '--near-by', '--frames', '--every', '--from-side', '--at', '--told', ...PAGE_FLAGS];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const [out, ...who] = args.filter((a, i) => !a.startsWith('--') && !TAKES.includes(args[i - 1]));
const views = flag('--views', 'path,lantern,talk,foe').split(',');
const [far, near, side] = [flag('--far', 12), flag('--near-by', 4), flag('--from-side', 0)].map(Number);
const [frames, every] = [flag('--frames', 6), flag('--every', 1.5)].map(Number);
const at = flag('--at', '').split(',').map(Number);
const options = pageOptions(args);
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(flag('--url', 'http://127.0.0.1:5173'), { ...options, errors: true });
await page.evaluate(async (told) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  for (const key of told) window.game.overworld.told.add(key);
}, flag('--told', '').split(',').filter(Boolean));
await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')));

for (const id of who) for (const view of views) {
  await blind(page, true);
  await page.evaluate(async ({ id, metres, side, at }) => {
    const { personSpot } = await import('/src/world/personAt.ts');
    const { teleport } = await import('/src/systems/checkpoints.ts');
    const g = window.game;
    window.fxlab.hold(false);
    g.player.listening = null;
    const spot = personSpot(id, g);
    const round = spot.yaw + (side * Math.PI) / 180;
    const [s, k] = [Math.sin(spot.yaw), Math.cos(spot.yaw)];
    const [dx, dz] = at.length === 2 ? [s * at[0] + k * at[1], k * at[0] - s * at[1]] : [Math.sin(round) * metres, Math.cos(round) * metres];
    const yaw = Math.atan2(-dx, -dz);
    teleport(g, { x: spot.x + dx, z: spot.z + dz, yaw });
    g.ecs.c.health.get(g.player.id).immortal = true;
    Object.assign(g.camera, { yaw: yaw + 0.17, pitch: 0.12 }); // (a little past them, or the investigator's back is before them)
    window.world.update(spot.x + dx, spot.z + dz, 300000);
  }, { id, metres: view === 'path' ? far : view === 'talk' ? 1.9 : near, side, at });
  await made(page);
  await page.waitForTimeout(options.settle);
  const url = await page.evaluate(async ({ id, view, frames, every }) => {
    const { standing } = await import('/src/systems/placeFolk.ts');
    const { talk } = await import('/src/systems/npcs.ts');
    const { spawnCreature } = await import('/src/systems/creatures.ts');
    const g = window.game;
    const c = g.ecs.c;
    const e = [...standing(g)].find(([, other]) => other === id)?.[0] ?? [...c.npc].find(([, other]) => other === id)?.[0];
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    window.fxlab.hold(true);
    const pics = [];
    const alone = (but) => { for (const [other, model] of [...c.model]) if (model.startsWith('creature:') && other !== g.player.id && other !== e && other !== but) g.ecs.despawn(other); };
    let rat;
    const r = window.pipeline.renderer;
    alone();
    for (let i = 0; i < frames; i++) {
      if (i === 1 && view === 'talk') talk(g, id);
      if (i === 1 && view === 'foe') {
        const [me, them] = [c.transform.get(g.player.id).pos, c.transform.get(e).pos];
        rat = spawnCreature(g, 'rat_swarm', { x: me.x + (them.x - me.x) * 0.55 + 0.8, z: me.z + (them.z - me.z) * 0.55, yaw: 0 });
      }
      if (i) for (let k = 0; k < every * 10; k++) { alone(rat); window.fxlab.skip(0.1); await frame(); } // (the land's own foes come up meanwhile)
      r.render = r.__draw;
      for (let d = 0; d < (i ? 1 : 3); d++) await frame();
      const im = Object.assign(new Image(), { src: window.pipeline.shot().toDataURL('image/png') });
      r.render = () => {};
      await im.decode();
      pics.push(im);
    }
    window.fxlab.hold(false);
    alone();
    const n = Math.min(3, pics.length);
    const cv = Object.assign(document.createElement('canvas'), { width: pics[0].width * n, height: pics[0].height * Math.ceil(pics.length / n) });
    pics.forEach((im, i) => cv.getContext('2d').drawImage(im, (i % n) * im.width, Math.floor(i / n) * im.height));
    return cv.toDataURL('image/png');
  }, { id, view, frames, every });
  writeFileSync(`${out}/${id}_${view}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${out}/${id}_${view}.png`);
}
await browser.close();
