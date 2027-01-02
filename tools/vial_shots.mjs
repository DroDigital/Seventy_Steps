/**
 * Photographs the Silver Vials (2026-12-28; docs/LOOT.md) in the running game, stepped by hand (window.fxlab), so that a row of frames is a row of the
 * simulation's own. The page is opened once and everything asked for is taken from it. It works on an older copy of the game too, for a "before".
 *
 *   node tools/vial_shots.mjs <out dir> [options] in|far|near|hang|low|take|rise|fall|halls ...
 *
 *   in      from just inside the hall's way in         far    from the game's own camera, 14 metres off      near   close by, at rest
 *   hang    close by, a row of frames as it hangs      low    the floor under it, a row as a drop falls       take   taken up, from the game's own camera
 *   rise    it comes, a row of frames, near            fall   the horror really killed, and what follows, from the game's own camera
 *   halls   the hall of every horror that keeps one, from its way in, its horror slain
 *
 *   options: --hall munoz_rooms/cold (whose vial)   --frames 0,30,60 (of a row, 60 a second)   --zoom 1 (of a picture, times 640x360)
 *            --row 4 (pictures to a row)   --dist 1.7 --up 1.15 (the near eye)   --url http://127.0.0.1:5173   --quick
 *
 * Needs Playwright with a Chromium, and `npm run dev` running.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, lap, openGame, PAGE_FLAGS, pageOptions } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: vial_shots.mjs <out dir> [options] in|far|near|hang|low|take|rise|fall|halls ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const o = { hall: flag('--hall', 'munoz_rooms/cold'), frames: flag('--frames', ''), zoom: Number(flag('--zoom', '1')), row: Number(flag('--row', '4')), dist: Number(flag('--dist', '1.7')), up: Number(flag('--up', '1.15')) };
const valued = new Set(['--url', '--hall', '--frames', '--zoom', '--row', '--dist', '--up', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wanted = args.map((a, i) => [a, i]).slice(1).filter(([a, i]) => !a.startsWith('--') && !valued.has(i)).map(([a]) => a);
if (!wanted.length) wanted.push('in', 'near');
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...pageOptions(args), errors: true });
await page.evaluate(async () => {
  const g = window.game;
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  const camera = window.camera;
  const [was, where] = [camera.updateMatrixWorld.bind(camera), camera.getWorldPosition.bind(camera)];
  window.__eye = null; // { x, y, z, at: [x, y, z], fov }
  camera.getWorldPosition = (t) => (window.__eye ? t.set(window.__eye.x, window.__eye.y, window.__eye.z) : where(t));
  const scene = window.cinema.update.bind(window.cinema);
  window.cinema.update = (c, ...rest) => { scene(c, ...rest); const e = window.__eye; if (e) c.position.set(e.x, e.y, e.z); }; // (asked whether it is under a roof as it has just been placed: room_shots.mjs)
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
  g.ecs.c.health.get(g.player.id).immortal = true;

  const { worldLayout } = await import('/src/world/placements.ts');
  const { DIRS } = await import('/src/world/worldMap.ts');
  const { floorRange } = await import('/src/world/dungeonKit.ts');
  const { teleport } = await import('/src/systems/checkpoints.ts');
  const { startMove } = await import('/src/systems/actions.ts');
  const r = window.pipeline.renderer;
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  const halls = [];
  for (const d of worldLayout().dungeons) for (const room of d.layout.rooms) {
    const vial = worldLayout().tomes.find((t) => t.vial && Math.abs(t.at.x - room.x) < room.half && Math.abs(t.at.z - room.z) < room.half);
    if (!vial) continue;
    const way = DIRS[room.axis];
    halls.push({ key: `${d.layout.def.id}/${room.def.id}`, x: room.x, z: room.z, half: room.half, way: { x: way.x, z: way.z }, floor: floorRange(room)[1], bosses: (room.def.boss ? [room.def.boss].flat() : []).map((id) => `boss:${id}`), vial });
  }
  const step = async (frames) => { // two ticks a picture, as fx_shots.mjs: what is shed is shed as in play
    for (let left = frames; left > 0; left -= 2) {
      window.fxlab.skip(Math.min(2, left) / 60);
      await frame();
    }
  };
  const shoot = async (zoom, label) => {
    r.render = r.__draw;
    await frame();
    await window.__dressed();
    r.render = r.__blind;
    const shot = window.pipeline.shot();
    const cv = Object.assign(document.createElement('canvas'), { width: Math.round(640 * zoom), height: Math.round(360 * zoom) });
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = zoom < 1;
    ctx.drawImage(shot, 0, 0, cv.width, cv.height);
    return { url: cv.toDataURL('image/png'), label };
  };
  const stand = (x, z, yaw) => {
    teleport(g, { x, z, yaw });
    g.camera.yaw = yaw;
    window.world.update(x, z, 300000);
  };
  const vialOf = (hall) => [...g.ecs.c.tome].find(([, t]) => t.name === hall.vial.name);
  /** The hall as it is once its horror is slain, the investigator in it; `live`: its horror still in it. */
  const enter = async (hall, { u = 0, v = 1.2 - hall.half, live = false } = {}) => {
    if (!live) for (const id of hall.bosses) g.overworld.slain.add(id);
    const [x, z] = [hall.x + hall.way.x * v + hall.way.z * u, hall.z + hall.way.z * v - hall.way.x * u];
    stand(x, z, Math.atan2(hall.x - x, hall.z - z));
    for (let i = 0; i < 30; i++) await frame();
    if (!live) for (const [e, id] of [...g.ecs.c.origin]) if (hall.bosses.includes(id)) g.ecs.despawn(e);
    await step(40);
  };
  const eyeAt = (p, dist, up, look, fov, a = 0.6) => { window.__eye = { x: p.x + Math.sin(a) * dist, y: p.y + up, z: p.z + Math.cos(a) * dist, at: [p.x, p.y + look, p.z], fov }; };
  const THREE = await import('/node_modules/.vite/deps/three.js').catch(() => null);
  const own = new Set(['vial-float', 'vial-halo', 'vial-ripple', 'vial-drip']);
  /** How high what is drawn as the floor lies over the simulation's, at the vial's foot and round it, centimetres. */
  const floorAt = async (x, y, z) => {
    if (!THREE) return 'not measured';
    const ray = new THREE.Raycaster();
    const heights = [];
    for (const [dx, dz] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) {
      ray.set(new THREE.Vector3(x + dx, y + 2.6, z + dz), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(window.scene, true).find((h) => {
        if (h.object.geometry?.isInstancedBufferGeometry || [h.object.material].flat().some((m) => m.transparent || !m.depthWrite)) return false; // (mist and light are no floor)
        for (let n = h.object; n; n = n.parent) if (own.has(n.name) || !n.visible) return false;
        return true;
      });
      heights.push(hit ? Math.round((hit.point.y - y) * 1000) / 10 : null);
    }
    return heights.join(' ');
  };
  window.__vial = { floorAt, g, halls, step, shoot, stand, enter, eyeAt, frame, vialOf, startMove, teleport };
  window.fxlab.hold(true);
}, null);
await blind(page, true);
await page.evaluate(() => { const { halls } = window.__vial; if (!halls.length) throw new Error('no hall keeps a vial'); });
lap('ready');

/** Runs one of the takes below in the page, with the hall it is of. */
const inHall = (fn, more = {}) => page.evaluate(fn, { ...o, ...more });
const TAKES = {
  in: (o2 = {}) => inHall(async (o) => {
    const { g, halls, enter, shoot, step, vialOf, floorAt } = window.__vial;
    const hall = halls.find((h) => h.key === o.hall);
    await enter(hall, { u: 1.7, v: 0.6 - hall.half });
    const e = 1.2 - hall.half;
    window.__eye = { x: hall.x + hall.way.x * e, y: hall.floor + 1.9, z: hall.z + hall.way.z * e, at: [hall.x, hall.floor + 1.6, hall.z], fov: 66 };
    await step(30);
    const { x, y, z } = g.ecs.c.transform.get(vialOf(hall)[0]).pos;
    return [await shoot(Math.max(1, o.zoom), `${hall.key}; the floor drawn under it: ${await floorAt(x, y, z)}`)];
  }, o2),
  far: () => inHall(async (o) => {
    const { halls, enter, shoot, step, vialOf, g } = window.__vial;
    const hall = halls.find((h) => h.key === o.hall);
    window.__eye = null;
    await enter(hall, { v: -14 });
    void vialOf; void g;
    await step(40);
    return [await shoot(Math.max(1.5, o.zoom), `${hall.key}, the game's own camera, 14 m`)];
  }),
  near: () => inHall(async (o) => {
    const { halls, enter, shoot, step, vialOf, eyeAt, g } = window.__vial;
    const hall = halls.find((h) => h.key === o.hall);
    await enter(hall, { v: -7 });
    const p = g.ecs.c.transform.get(vialOf(hall)[0]).pos;
    eyeAt(p, o.dist, o.up, 0.86, 40);
    await step(40);
    return [await shoot(Math.max(1.5, o.zoom), 'near')];
  }),
  hang: () => inHall(async (o) => {
    const { halls, enter, shoot, step, vialOf, eyeAt, g } = window.__vial;
    const hall = halls.find((h) => h.key === o.hall);
    await enter(hall, { v: -7 });
    eyeAt(g.ecs.c.transform.get(vialOf(hall)[0]).pos, o.dist, o.up, 0.8, 42);
    const shots = [];
    let done = 0;
    for (const f of (o.frames || '0,20,40,60,80,100,120,140,160,180,200,220').split(',').map(Number)) {
      await step(f - done);
      done = f;
      shots.push(await shoot(o.zoom, `f${f}`));
    }
    return shots;
  }),
  low: () => inHall(async (o) => {
    const { halls, enter, shoot, step, vialOf, eyeAt, g } = window.__vial;
    const hall = halls.find((h) => h.key === o.hall);
    await enter(hall, { v: -7 });
    eyeAt(g.ecs.c.transform.get(vialOf(hall)[0]).pos, 1.5, 0.9, 0.25, 46);
    const shots = [];
    for (let f = 0; f < 216; f += 18) {
      shots.push(await shoot(o.zoom, `f${f}`));
      await step(18);
    }
    return shots;
  }),
  take: () => inHall(async (o) => {
    const { halls, enter, shoot, step, vialOf, stand, g } = window.__vial;
    const hall = halls.find((h) => h.key === o.hall);
    window.__eye = null;
    await enter(hall, { v: -7 });
    const p = { ...g.ecs.c.transform.get(vialOf(hall)[0]).pos };
    const yaw = Math.atan2(hall.way.x, hall.way.z);
    const at = (d) => stand(p.x - Math.sin(yaw) * d - Math.cos(yaw) * 0.25, p.z - Math.cos(yaw) * d + Math.sin(yaw) * 0.25, yaw);
    at(2.4);
    await step(40);
    const shots = [];
    let done = 0;
    for (const f of (o.frames || '0,4,10,18,28,38,48,64').split(',').map(Number)) {
      if (f && !done) at(0.75);
      await step(f - done);
      done = f;
      shots.push(await shoot(o.zoom, `taken f${f}`));
    }
    return shots;
  }),
  /** The coming, from close by, with the horror's body out of the picture. */
  rise: () => inHall(async (o) => {
    const { halls, enter, shoot, step, vialOf, eyeAt, g } = window.__vial;
    const hall = halls.find((h) => h.key === o.hall);
    await enter(hall, { v: -7 });
    const p = { ...g.ecs.c.transform.get(vialOf(hall)[0]).pos };
    eyeAt(p, o.dist * 1.5, o.up * 1.1, 0.7, 46);
    g.overworld.read.add(hall.vial.name); // (as if taken: it goes, and its light after it)
    await step(80);
    g.overworld.read.delete(hall.vial.name);
    const e = g.ecs.spawn();
    const at = { x: p.x + 4, y: p.y, z: p.z - 1.5 };
    g.ecs.c.transform.set(e, { pos: at, prev: { ...at }, yaw: 0, prevYaw: 0 });
    g.ecs.c.origin.set(e, hall.bosses[0]);
    g.events.emit('Vanquished', { entity: e, name: '' });
    g.ecs.despawn(e);
    for (let i = 0; i < 400 && !vialOf(hall); i++) await step(1);
    const shots = [];
    let done = 0;
    for (const f of (o.frames || '10,24,38,46,54,62,72,84,96,104,116,140').split(',').map(Number)) {
      await step(f - done);
      done = f;
      shots.push(await shoot(o.zoom, `rises f${f}`));
    }
    return shots;
  }),
  /** The horror killed as a blow kills it, with the scene of its fall, from the game's own camera. */
  fall: () => inHall(async (o) => {
    const { halls, enter, shoot, step, vialOf, startMove, g, frame } = window.__vial;
    const hall = halls.find((h) => h.key === o.hall);
    window.__eye = null;
    for (const id of hall.bosses) g.overworld.slain.delete(id);
    g.overworld.read.delete(hall.vial.name); // (it may have been taken for a picture before)
    await enter(hall, { v: -11, live: true });
    for (let i = 0; i < 400 && ![...g.ecs.c.origin.values()].some((id) => hall.bosses.includes(id)); i++) { await step(2); await frame(); }
    const found = [...g.ecs.c.origin].filter(([, id]) => hall.bosses.includes(id));
    if (!found.length) throw new Error('its horror has not come');
    for (let i = 0; i < 90; i++) await frame(); // (its model is fetched)
    const shots = [await shoot(o.zoom, `alive; a vial in the world: ${vialOf(hall) ? 'yes' : 'no'}`)];
    for (const [e] of found) {
      g.ecs.c.health.get(e).hp = 0;
      startMove(g.ecs.c.actor.get(e), 'death');
      g.events.emit('Died', { entity: e, killer: g.player.id, at: { ...g.ecs.c.transform.get(e).pos } });
    }
    const begun = g.frame;
    let came = null;
    const scene = async (frames) => { // the scene of its fall has the clock: a held game does not play it by itself (main.ts `step`)
      for (let i = 0; i < frames; i++) if (window.cinema.step(1 / 60)) window.fxlab.skip(1 / 60);
      await frame();
    };
    for (let i = 0; i < 2400 && !(came = vialOf(hall)); i++) {
      if (window.cinema.active) await scene(2);
      else await step(2);
      if (i === 60) shots.push(await shoot(o.zoom, `it falls${window.cinema.active ? ', its scene playing' : ''}; a vial in the world: ${vialOf(hall) ? 'yes' : 'no'}`));
    }
    if (!came) throw new Error('no vial came');
    shots.push(await shoot(o.zoom, `first light, f${g.frame - begun} after the fall`));
    let done = 0;
    for (const f of (o.frames || '30,50,66,84,98,120,150,200').split(',').map(Number)) {
      await step(f - done);
      done = f;
      shots.push(await shoot(o.zoom, `+f${f}`));
    }
    return shots;
  }),
  halls: async () => {
    const keys = await page.evaluate(() => window.__vial.halls.map((h) => h.key));
    const shots = [];
    for (const hall of keys) shots.push(...await TAKES.in({ hall }));
    return shots;
  },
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
  if (!TAKES[w]) throw new Error(`no such picture: ${w} (${Object.keys(TAKES).join(', ')})`);
  await sheet(w, await TAKES[w](), o.row);
  lap(w);
  console.log(w);
}
await browser.close();
