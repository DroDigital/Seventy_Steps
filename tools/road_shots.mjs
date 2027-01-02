/**
 * Photographs what both roads give and take where it is to be seen (docs/OUTSIDENESS.md 7.2, 8.2; render/roadSights.ts, systems/edgeOfLight.ts, waitsForHim.ts, putBy.ts), in the running game at
 * its own 640 x 360, the world held and stepped by hand. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`). Without `--url` it serves the tree itself, as the files are now.
 *
 *   node tools/road_shots.mjs <out dir> [--hour 0.4] [--url http://127.0.0.1:5173] [--quick] <what>:<x>:<z>[:<yaw>] ...
 *
 * `what`: `sights` (what lies hidden and what lies in wait, in the dark: beside him, as it is and as others see it), `unlit` (the lantern under its hood, as it is and as others see it), `edge` (a row: a
 * lesser foe comes out of the dark and is stopped where his light begins; `--foe`, a deep one else), `waits` (a row: those who wait by a road, as he comes nearer), `putby` (a row: the parcel at the sign near by, until
 * it is in his hand), `horse` (a row: it shies as he takes the reins). `x`, `z`: the world's metres, `yaw` degrees.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { served } from './claim/places.mjs';
import { blind, drawn, openGame, pageOptions, settle } from './shot_page.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const out = resolve(args[0] ?? 'roads');
const subjects = args.slice(1).filter((a) => /^[a-z]+:-?[\d.]+:-?[\d.]+/.test(a));
if (!subjects.length) throw new Error('usage: road_shots.mjs <out dir> [options] <what>:<x>:<z>[:<yaw>] ...');
mkdirSync(out, { recursive: true });
const save = (name, url) => writeFileSync(`${out}/${name}`, Buffer.from(url.split(',')[1], 'base64'));
const server = await served(flag('--url', ''), root);
const { browser, page } = await openGame(server.url, { ...pageOptions(args), errors: true });

/** The world `seconds` on. */
const pass = (seconds, walk = false) => page.evaluate(async ({ seconds, walk }) => {
  const { stepGame } = await import('/src/systems/game.ts');
  const { emptyInput } = await import('/src/core/input.ts');
  const g = window.game;
  for (let s = 0; s < seconds - 1e-6; s += 0.05) {
    for (let i = 0; i < 3; i++) if (window.cinema.step(1 / 60)) stepGame(g, { ...emptyInput(), moveY: walk ? 1 : 0 });
    window.fxlab.pass(0.05);
    await new Promise((r) => requestAnimationFrame(r));
  }
}, { seconds, walk });
/** One picture, kept for the row. */
const shoot = async (name, label) => {
  await blind(page, false);
  await drawn(page, 2);
  const url = await page.evaluate((label) => {
    const src = window.pipeline.shot();
    const c = document.createElement('canvas');
    [c.width, c.height] = [src.width, src.height];
    c.getContext('2d').drawImage(src, 0, 0);
    (window.__row ??= []).push({ label, c });
    return c.toDataURL('image/png');
  }, label);
  await blind(page, true);
  save(`${name}.png`, url);
};
/** The pictures kept, side by side. */
const row = async (name, cols = 4) => save(`${name}.png`, await page.evaluate((cols) => {
  const list = window.__row ?? [];
  window.__row = [];
  const [w, h] = [list[0].c.width, list[0].c.height + 14];
  const s = document.createElement('canvas');
  [s.width, s.height] = [w * Math.min(cols, list.length), h * Math.ceil(list.length / cols)];
  const x = s.getContext('2d');
  x.font = '11px monospace';
  x.fillStyle = '#ddd';
  list.forEach(({ label, c }, i) => {
    x.drawImage(c, (i % cols) * w, Math.floor(i / cols) * h);
    x.fillText(label, (i % cols) * w + 3, Math.floor(i / cols) * h + h - 3);
  });
  return s.toDataURL('image/png');
}, cols));
const on = (way, step) => page.evaluate(async ({ way, step }) => {
  const { setStage } = await import('/src/systems/outsideLever.ts');
  const { setStanding } = await import('/src/systems/standingLever.ts');
  setStanding(window.game, way === 'midst' ? step : 0);
  if (way !== 'midst') setStage(window.game, step);
}, { way, step });
const hood = (down) => page.evaluate(async (down) => {
  const { lanternOf } = await import('/src/systems/lanternLight.ts');
  lanternOf(window.game).hooded = down;
}, down);
const spawn = (id, ahead, state) => page.evaluate(async ({ id, ahead, state }) => {
  const g = window.game;
  const { spawnCreature } = await import('/src/systems/creatures.ts');
  const p = g.ecs.c.transform.get(g.player.id);
  const e = spawnCreature(g, id, { x: p.pos.x + Math.sin(p.yaw + 0.15) * ahead, z: p.pos.z + Math.cos(p.yaw + 0.15) * ahead, yaw: p.yaw + Math.PI });
  window.__kept = [e];
  Object.assign(g.ecs.c.brain.get(e), state === 'engage' ? { state, target: g.player.id } : { state });
}, { id, ahead, state });

const WHAT = {
  async sights(name) {
    await page.evaluate(async () => {
      const g = window.game;
      const { spawnTome } = await import('/src/systems/insight.ts');
      const p = g.ecs.c.transform.get(g.player.id);
      const at = (ahead, left) => ({ x: p.pos.x + Math.sin(p.yaw) * ahead + Math.cos(p.yaw) * left, z: p.pos.z + Math.cos(p.yaw) * ahead - Math.sin(p.yaw) * left });
      spawnTome(g, { ...at(10, 4), yaw: 0, name: 'shot', insight: 1 });
    });
    await spawn('ghoul', 9, 'hidden');
    for (const [stage, of] of [[0, 'others'], [2, 'him']]) {
      await on('limbs', stage);
      await pass(3);
      await shoot(`${name}-${of}`, of);
    }
    await row(name, 2);
  },
  async unlit(name) {
    for (const [stage, down] of [[0, false], [0, true], [5, true], [5, false]]) {
      await on('limbs', stage);
      await hood(down);
      await pass(1.5);
      await shoot(`${name}-${stage}-${down ? 'hooded' : 'lit'}`, `stage ${stage}, the lantern ${down ? 'under its hood' : 'lit'}`);
    }
    await hood(false);
    await row(name, 2);
  },
  async edge(name) {
    await on('midst', 3);
    await spawn(flag('--foe', 'deep_one'), 10.5, 'engage');
    for (let t = 0; t < 8; t += 0.05) {
      await pass(0.05);
      if (await page.evaluate(() => (window.game.ecs.c.brain.get(window.__kept[0])?.edge?.left ?? 0) > 0)) break;
    }
    for (let i = 0; i < 12; i++) {
      await shoot(`${name}-${i}`, `${(i * 0.1).toFixed(1)} s`);
      await pass(0.1);
    }
    await row(name);
  },
  async waits(name) {
    await on('midst', 4);
    await page.evaluate(() => { window.game.overworld.roads = { since: 99999 }; });
    for (let t = 0; t < 30; t += 0.5) {
      await pass(0.5, true);
      const there = await page.evaluate(async () => {
        const w = (await import('/src/systems/waitsForHim.ts')).waitingNow(window.game);
        window.__kept = w?.them ?? [];
        return w?.them.length ?? 0;
      });
      if (there) break;
    }
    for (let i = 0; i < 8; i++) {
      const far = await page.evaluate(() => {
        const g = window.game;
        const p = g.ecs.c.transform.get(g.player.id).pos;
        return Math.min(...window.__kept.map((e) => { const q = g.ecs.c.transform.get(e)?.pos; return q ? Math.hypot(q.x - p.x, q.z - p.z) : 99; }));
      });
      await shoot(`${name}-${i}`, `${far.toFixed(0)} m`);
      await pass(1.1, true);
    }
    await row(name);
  },
  async putby(name) {
    await on('midst', 4);
    await page.evaluate(async () => {
      const g = window.game;
      const { worldLayout } = await import('/src/world/placements.ts');
      const { rest } = await import('/src/systems/checkpoints.ts');
      const p = g.ecs.c.transform.get(g.player.id).pos;
      const near = (s) => Math.hypot(s.x - p.x, s.z - p.z);
      g.events.on('Notice', (e) => console.log('notice', e.text));
      rest(g, worldLayout().signs.reduce((a, b) => (near(b) < near(a) ? b : a)).id);
    });
    await pass(1);
    for (let i = 0; i < 8; i++) {
      if (i === 2) await page.evaluate(() => { window.game.player.kneeling = null; });
      await shoot(`${name}-${i}`, `${(i * 0.5).toFixed(1)} s`);
      await pass(0.5);
    }
    await row(name);
  },
  async horse(name) {
    await on('limbs', 2);
    await pass(0.5);
    await page.evaluate(async () => void (await import('/src/systems/mounts.ts')).toggleMount(window.game));
    for (let i = 0; i < 12; i++) {
      await shoot(`${name}-${i}`, `${(i * 0.1).toFixed(1)} s`);
      await pass(0.1);
    }
    await row(name);
  },
};

try {
  await page.evaluate(async (hour) => {
    const g = window.game;
    const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
    for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
    const { CLOCK, SIM } = await import('/src/data/tuning.ts');
    const need = (hour - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    window.settings.fxCap = 0;
  }, Number(flag('--hour', '0.4')));
  for (const subject of subjects) {
    const [what, x, z, yaw = '0'] = subject.split(':');
    await page.evaluate(async ({ x, z, yaw }) => {
      const g = window.game;
      window.fxlab.hold(false);
      const { teleport } = await import('/src/systems/checkpoints.ts');
      teleport(g, { x, z, yaw });
      g.camera.yaw = yaw;
      g.player.peace = null;
      g.ecs.c.health.get(g.player.id).immortal = true;
      window.__kept = [];
      const gone = () => { for (const id of [...g.ecs.c.brain.keys()]) if (id !== g.player.id && !window.__kept.includes(id)) g.ecs.despawn(id); };
      gone();
      clearInterval(window.__gone);
      window.__gone = setInterval(gone, 200);
    }, { x: Number(x), z: Number(z), yaw: (Number(yaw) * Math.PI) / 180 });
    await settle(page, pageOptions(args).settle, 1);
    await blind(page, true);
    await page.evaluate(() => { window.fxlab.hold(true); });
    await WHAT[what](what);
    console.log(`${out}/${what}.png`);
  }
} finally {
  await browser.close();
  server.close?.();
}
