/**
 * Photographs what the ordinary foes leave (2026-12-28; docs/LOOT.md), in the running game, stepped by hand (window.fxlab), so that a row
 * of frames is a row of the simulation's own. The page is opened once and everything asked for is taken from it.
 *
 *   node tools/loot_shots.mjs <out dir> [options] things|toss:<id>|kill:<foe>[:<id>,<id>]|take:<id>|eye|row|column|far|seen ...
 *
 *   things        each of them at rest, close, on one sheet (the lantern's six oils and the blade's five among them)        eye     all about the investigator, from the game's own camera
 *   row           all of them in rows, near                             column  a star-stone and a shard from near, 14, 30 and 50 metres
 *   toss:<id>     one thrown from a body: a row of frames                take:<id>  one taken up: a row of frames
 *   kill:<foe>    a foe killed before the investigator, from the game's own camera, and what it leaves (what is rolled, or the things named)
 *   far           all of them strewn 4 to 26 metres ahead, from the game's own camera
 *   seen          how well each is seen from the game's own camera, 6 and 16 metres off: printed as the pixels (of 640x360) it changes plainly
 *                 against the same picture without it, and by how much the ten strongest of them stand out (0..1)
 *
 *   options: --at (where to stand; default: where a journey begins) x,z | <realm>[:<dx>:<dz>] (its first sign, and so many metres off it) |
 *            <dungeon>/<room>, or its boss hall: <dungeon>/boss   --yaw 1.57 (which way to look)   --frames 0,6,12 (of a toss, a kill or a taking)   --zoom 1 (of a
 *            picture, times 640x360)   --row 4 (pictures to a row)   --dist 1.6 --up 1 (the near eye)   --url http://127.0.0.1:5173   --quick
 *
 * Needs Playwright with a Chromium, and `npm run dev` running.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, lap, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: loot_shots.mjs <out dir> [options] things|eye|row|column|toss:<id>|kill:<foe>|take:<id> ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const o = { at: flag('--at', ''), yaw: flag('--yaw', ''), frames: flag('--frames', ''), zoom: Number(flag('--zoom', '1')), row: Number(flag('--row', '4')), dist: Number(flag('--dist', '1.5')), up: Number(flag('--up', '0.95')) };
const valued = new Set(['--url', '--at', '--yaw', '--frames', '--zoom', '--row', '--dist', '--up', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wanted = args.map((a, i) => [a, i]).slice(1).filter(([a, i]) => !a.startsWith('--') && !valued.has(i)).map(([a]) => a);
if (!wanted.length) wanted.push('things', 'eye');
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...pageOptions(args), errors: true });
await page.evaluate(async (at) => {
  const g = window.game;
  const me = g.ecs.c.transform.get(g.player.id);
  if (at) {
    const { worldLayout } = await import('/src/world/placements.ts');
    const { regionAt } = await import('/src/world/worldMap.ts');
    const { teleport } = await import('/src/systems/checkpoints.ts');
    const [name, dx = 0, dz = 0] = at.split(':');
    const [dungeon, room] = name.split('/');
    const there = room ? worldLayout().dungeons.find((d) => d.layout.def.id === dungeon)?.layout.rooms.find((r) => r.def.id === room || (room === 'boss' && r.def.boss))
      : /^-?[\d.]+,/.test(name) ? { x: Number(name.split(',')[0]), z: Number(name.split(',')[1]) }
        : worldLayout().signs.find((s) => regionAt(s.x, s.z)?.id === name);
    if (!there) throw new Error(`no such place: ${at}`);
    teleport(g, { x: there.x + Number(dx), z: there.z + Number(dz), yaw: me.yaw });
    window.world.update(there.x + Number(dx), there.z + Number(dz), 300000);
    g.ecs.c.health.get(g.player.id).immortal = true;
  }
  window.settings.fxCap = 0;
  const camera = window.camera;
  const was = camera.updateMatrixWorld.bind(camera);
  window.__eye = null; // { x, y, z, at: [x, y, z], fov }
  camera.updateMatrixWorld = (force) => {
    const e = window.__eye;
    if (e) {
      camera.position.set(e.x, e.y, e.z);
      camera.fov = e.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(...e.at);
    }
    was(force);
  };
}, o.at);
await settle(page, pageOptions(args).settle);

await page.evaluate(async (yaw) => {
  const g = window.game;
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  const loot = await import('/src/systems/foeLoot.ts');
  const { LOOT_IDS, LOOT } = await import('/src/data/foeLoot.ts');
  const { TOSS, MATTER_OF } = await import('/src/data/foeLootTuning.ts');
  const r = window.pipeline.renderer;
  window.fxlab.hold(true);
  const start = { ...g.ecs.c.transform.get(g.player.id).pos };
  const away = yaw ? Number(yaw) : g.ecs.c.transform.get(g.player.id).yaw + Math.PI; // from the sign's stone, before which a journey begins
  const stand = (x, z, yaw) => {
    const t = g.ecs.c.transform.get(g.player.id);
    t.pos = { x, y: g.world.ground(x, z), z };
    t.prev = { ...t.pos };
    if (yaw !== undefined) [t.yaw, t.prevYaw, g.camera.yaw] = [yaw, yaw, yaw];
  };
  const clear = () => { for (const e of [...g.ecs.c.loot.keys()]) g.ecs.despawn(e); };
  /** Laid at a point: at rest, or `delay` frames from its throw, out of a body at `from`. */
  const lay = (id, x, z, more = {}) => {
    const p = { x, y: g.world.ground(x, z), z };
    const e = g.ecs.spawn();
    const yaw = more.yaw ?? 0.6;
    g.ecs.c.transform.set(e, { pos: { ...p }, prev: { ...p }, yaw, prevYaw: yaw });
    const born = more.born ?? g.frame - 600;
    g.ecs.c.loot.set(e, { id, n: id === 'rounds' ? 4 : 1, worth: id === 'gold' || id === 'ruby' ? 60 : 0, from: more.from ?? { ...p, y: p.y + 1 }, born, land: born + TOSS[MATTER_OF[id]].flight });
    return e;
  };
  const see = async (n = 1) => {
    r.render = r.__draw;
    for (let i = 0; i < n; i++) await frame();
    r.render = () => {};
  };
  const shoot = async (zoom, label) => {
    await see(1);
    const shot = window.pipeline.shot();
    const cv = Object.assign(document.createElement('canvas'), { width: Math.round(640 * zoom), height: Math.round(360 * zoom) });
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = zoom < 1;
    ctx.drawImage(shot, 0, 0, cv.width, cv.height);
    return { url: cv.toDataURL('image/png'), label };
  };
  const step = async (frames) => { // two ticks a picture, as fx_shots.mjs: what is shed is shed as in play
    for (let left = frames; left > 0; left -= 2) {
      window.fxlab.skip(Math.min(2, left) / 60);
      await frame();
    }
  };
  window.__loot = { g, LOOT_IDS, LOOT, TOSS, MATTER_OF, loot, start, away, stand, clear, lay, see, shoot, step, frame };
}, o.yaw);
await blind(page, true);
lap('ready');

const near = (o) => page.evaluate((o) => {
  const { g, start } = window.__loot;
  window.__near = (x, z, look = 0.12, k = 1) => {
    const y = g.world.ground(x, z);
    window.__eye = { x: x + Math.sin(-0.5) * o.dist * k, y: y + o.up * k, z: z + Math.cos(-0.5) * o.dist * k, at: [x, y + look, z], fov: 40 };
  };
  void start;
}, o);
await near(o);

const TAKES = {
  things: () => page.evaluate(async (o) => {
    const { LOOT_IDS, clear, lay, start, stand, shoot, see, step } = window.__loot;
    stand(start.x, start.z - 9);
    const shots = [];
    for (const id of LOOT_IDS) {
      clear();
      lay(id, start.x, start.z);
      window.__near(start.x, start.z, id === 'shard' ? 0.35 : 0.12);
      await step(24);
      await see(1);
      shots.push(await shoot(o.zoom, id));
    }
    clear();
    return shots;
  }, o),
  row: () => page.evaluate(async (o) => {
    const { g, LOOT_IDS, clear, lay, start, stand, shoot, step } = window.__loot;
    stand(start.x, start.z - 12);
    clear();
    LOOT_IDS.forEach((id, i) => lay(id, start.x + ((i % 6) - 2.5) * 0.75, start.z - Math.floor(i / 6) * 0.95));
    const y = g.world.ground(start.x, start.z);
    window.__eye = { x: start.x, y: y + 1.9, z: start.z + 2.7, at: [start.x, y + 0.05, start.z - 0.4], fov: 52 };
    const shots = [];
    for (let i = 0; i < 2; i++) {
      await step(40);
      shots.push(await shoot(Math.max(1.5, o.zoom), `all of them, ${i ? 'a little later' : 'at rest'}`));
    }
    clear();
    return shots;
  }, o),
  eye: () => page.evaluate(async (o) => {
    const { g, LOOT_IDS, away, clear, lay, start, stand, shoot, step } = window.__loot;
    window.__eye = null;
    const yaw = away;
    stand(start.x, start.z, yaw);
    clear();
    LOOT_IDS.forEach((id, i) => {
      const [side, on] = [((i % 6) - 2.5) * 1.1, 2.2 + Math.floor(i / 6) * 2.4];
      lay(id, start.x + Math.sin(yaw) * on - Math.cos(yaw) * side, start.z + Math.cos(yaw) * on + Math.sin(yaw) * side, { yaw: yaw + 0.4 * i });
    });
    await step(60);
    const shot = await shoot(Math.max(1.5, o.zoom), "the game's own camera");
    clear();
    return [shot];
  }, o),
  far: () => page.evaluate(async (o) => {
    const { LOOT_IDS, away, clear, lay, start, stand, shoot, step } = window.__loot;
    window.__eye = null;
    stand(start.x, start.z, away);
    clear();
    const first = ['laudanum', 'reagent', 'rounds', 'potash', 'gold', 'oil', 'leaf', 'copper', 'ruby', 'verdigris', 'star_stone', 'shard'];
    const order = [...first, ...LOOT_IDS.filter((id) => !first.includes(id))]; // (what has been added since: the oils of the lantern and of the blade)
    order.forEach((id, i) => {
      const on = 4 + i * (22 / (order.length - 1));
      const side = [0.24, -0.42, 0.5, 0.1][i % 4] * on; // (clear of the investigator, who stands left of the middle)
      lay(id, start.x + Math.sin(away) * on - Math.cos(away) * side, start.z + Math.cos(away) * on + Math.sin(away) * side, { yaw: away + 0.4 * i });
    });
    await step(60);
    const shot = await shoot(Math.max(1.5, o.zoom), "strewn 4 to 26 m ahead, the game's own camera");
    clear();
    return [shot];
  }, o),
  seen: () => page.evaluate(async (o) => {
    const { LOOT_IDS, away, clear, lay, start, stand, see, step } = window.__loot;
    window.__eye = null;
    stand(start.x, start.z, away);
    const cv = Object.assign(document.createElement('canvas'), { width: 640, height: 360 });
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    const look = async () => {
      await see(1);
      ctx.drawImage(window.pipeline.shot(), 0, 0, 640, 360);
      return ctx.getImageData(0, 0, 640, 360).data;
    };
    const out = [];
    for (const on of [6, 16]) for (const id of LOOT_IDS) {
      const side = 0.25 * on;
      const [x, z] = [start.x + Math.sin(away) * on - Math.cos(away) * side, start.z + Math.cos(away) * on + Math.sin(away) * side];
      clear();
      const e = lay(id, x, z);
      await step(2); // (it has lain there ten seconds already)
      const p = window.game.ecs.c.transform.get(e).pos;
      const at = new window.camera.position.constructor(p.x, p.y + 0.3, p.z).project(window.camera);
      const [cx, cy] = [(at.x * 0.5 + 0.5) * 640, (0.5 - at.y * 0.5) * 360];
      const withIt = await look();
      clear();
      const without = await look();
      const reach = 640 / on; // pixels about it that are looked at, over a metre and a half
      const by = [];
      for (let y = Math.max(0, Math.floor(cy - reach * 1.6)); y < Math.min(360, cy + reach * 0.6); y++) for (let x = Math.max(0, Math.floor(cx - reach)); x < Math.min(640, cx + reach); x++) {
        const i = (y * 640 + x) * 4;
        by.push(Math.hypot(withIt[i] - without[i], withIt[i + 1] - without[i + 1], withIt[i + 2] - without[i + 2]) / 441);
      }
      by.sort((a, b) => b - a);
      out.push({ on, id, pixels: by.filter((d) => d > 0.12).length, peak: by.slice(0, 10).reduce((a, b) => a + b, 0) / 10 });
    }
    return out;
  }, o),
  column: () => page.evaluate(async (o) => {
    const { g, clear, lay, start, stand, shoot, step } = window.__loot;
    clear();
    lay('star_stone', start.x - 0.9, start.z);
    lay('shard', start.x + 0.9, start.z);
    const shots = [];
    for (const d of [5, 14, 30, 50]) {
      const [x, z] = [start.x, start.z + d];
      stand(x, z + 1);
      const y = g.world.ground(x, z);
      window.__eye = { x, y: Math.max(y, g.world.ground(start.x, start.z)) + 2.2, z, at: [start.x, g.world.ground(start.x, start.z) + 0.8, start.z], fov: 55 };
      await step(20);
      shots.push(await shoot(o.zoom, `${d} m`));
    }
    clear();
    return shots;
  }, o),
  toss: (id) => page.evaluate(async ({ o, id }) => {
    const { g, TOSS, MATTER_OF, clear, lay, start, stand, shoot, step } = window.__loot;
    stand(start.x, start.z - 9);
    clear();
    const flight = TOSS[MATTER_OF[id]].flight;
    const from = { x: start.x - 1.1, y: g.world.ground(start.x - 1.1, start.z) + 1.05, z: start.z };
    const y = g.world.ground(start.x, start.z);
    window.__eye = { x: start.x - 0.45, y: y + 1.05, z: start.z + 2.5, at: [start.x - 0.45, y + 0.72, start.z], fov: 46 };
    await step(4);
    lay(id, start.x, start.z, { from, born: g.frame });
    const frames = o.frames ? o.frames.split(',').map(Number) : [1, 0.25, 0.5, 0.75, 1, 1.12, 1.3, 1.5, 1.75, 2.1, 2.7, 4].map((k, i) => (i ? Math.round(flight * (id === 'leaf' && k > 1 ? 1 + (k - 1) * 0.5 : k)) : 2));
    const shots = [];
    let done = 0;
    for (const f of frames) {
      await step(f - done);
      done = f;
      shots.push(await shoot(o.zoom, `${id} f${f}${f >= flight ? ' (landed)' : ''}`));
    }
    clear();
    return shots;
  }, { o, id }),
  take: (id) => page.evaluate(async ({ o, id }) => {
    const { g, away, clear, lay, start, stand, shoot, step } = window.__loot;
    clear();
    window.__eye = null;
    const yaw = away;
    stand(start.x, start.z, yaw);
    const [x, z] = [start.x + Math.sin(yaw) * 1.6 - Math.cos(yaw) * 0.3, start.z + Math.cos(yaw) * 1.6 + Math.sin(yaw) * 0.3];
    lay(id, x, z);
    if (id in g.player.salts) g.player.salts[id] = 0;
    else if (id in g.player) g.player[id] = 0;
    await step(20);
    const frames = (o.frames || '0,4,10,18,28,38,48,60').split(',').map(Number);
    const shots = [];
    let done = 0;
    for (const f of frames) {
      if (f && !done) stand(start.x + (x - start.x) * 0.5, start.z + (z - start.z) * 0.5, yaw);
      await step(f - done);
      done = f;
      shots.push(await shoot(o.zoom, `${id} taken f${f}`));
    }
    return shots;
  }, { o, id }),
  kill: (foe, ids) => page.evaluate(async ({ o, foe, ids }) => {
    const { g, away, clear, loot, start, stand, shoot, step, LOOT, frame } = window.__loot;
    const { spawnCreature } = await import('/src/systems/creatures.ts');
    const { startMove } = await import('/src/systems/actions.ts');
    clear();
    window.__eye = null;
    const yaw = away;
    stand(start.x, start.z, yaw);
    const at = { x: start.x + Math.sin(yaw) * 2.6, z: start.z + Math.cos(yaw) * 2.6 };
    const e = spawnCreature(g, foe, { ...at, yaw: yaw + Math.PI });
    for (let i = 0; i < 60; i++) await frame(); // (its model is fetched)
    g.ecs.c.brain.delete(e);
    const [chance, second] = [{ ...LOOT.chance }, { ...LOOT.second }];
    for (const k of Object.keys(LOOT.chance)) LOOT.chance[k] = 1;
    if (ids) for (const k of Object.keys(LOOT.chance)) LOOT.chance[k] = 0;
    await step(20);
    const pos = { ...g.ecs.c.transform.get(e).pos };
    g.ecs.c.health.get(e).hp = 0;
    startMove(g.ecs.c.actor.get(e), 'death');
    g.events.emit('Died', { entity: e, killer: g.player.id, at: pos });
    const body = g.ecs.c.body.get(e);
    ids?.forEach((id, i) => loot.leaveLoot(g, { id, n: id === 'rounds' ? 3 : 1, worth: 60 }, pos, { from: { ...pos, y: pos.y + body.aimHeight }, radius: body.radius, delay: LOOT.delay + i * LOOT.stagger }));
    Object.assign(LOOT.chance, chance);
    Object.assign(LOOT.second, second);
    const frames = (o.frames || '4,16,24,32,40,50,64,100').split(',').map(Number);
    const shots = [];
    let done = 0;
    for (const f of frames) {
      await step(f - done);
      done = f;
      shots.push(await shoot(o.zoom, `${foe} f${f}`));
    }
    if (g.ecs.c.transform.has(e)) g.ecs.despawn(e);
    clear();
    return shots;
  }, { o, foe, ids }),
};

/** The pictures on one sheet, `row` to a row. */
const sheet = async (name, shots, row) => {
  const url = await page.evaluate(async ({ shots, row }) => {
    const pics = [];
    for (const { url, label } of shots) {
      const im = new Image();
      im.src = url;
      await im.decode();
      pics.push({ im, label });
    }
    const [w, h] = [pics[0].im.width, pics[0].im.height + 14];
    const cv = Object.assign(document.createElement('canvas'), { width: w * Math.min(row, pics.length), height: h * Math.ceil(pics.length / row) });
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#eee';
    pics.forEach(({ im, label }, i) => {
      const [x, y] = [(i % row) * w, Math.floor(i / row) * h];
      ctx.drawImage(im, x, y + 14);
      ctx.fillText(label, x + 4, y + 11);
    });
    return cv.toDataURL('image/png');
  }, { shots, row });
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
};

for (const w of wanted) {
  const [what, id, ids] = w.split(':');
  if (!TAKES[what]) throw new Error(`no such picture: ${w} (${Object.keys(TAKES).join(', ')})`);
  if (what === 'seen') {
    const rows = await TAKES.seen();
    for (const on of [6, 16]) console.log(`${on} m: ` + rows.filter((r) => r.on === on).map((r) => `${r.id} ${r.pixels}/${r.peak.toFixed(2)}`).join('  '));
    lap(w);
    continue;
  }
  const shots = what === 'kill' ? await TAKES.kill(id, ids?.split(',') ?? null) : await TAKES[what](id);
  await sheet(w.replace(/[:,]/g, '_'), shots, what === 'row' || what === 'eye' || what === 'far' ? 1 : o.row);
  lap(w);
  console.log(w);
}
await browser.close();
