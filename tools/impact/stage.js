/**
 * In the page: a foe and the investigator set before a lens, a blow let land, and what it does photographed as a row of frames
 * (docs/IMPACT.md). Loaded by tools/impact_shots.mjs, or by hand from the game's own page (`npm run dev`, then `?spawn=ghoul&debug`):
 *
 *   const s = await import('/tools/impact/stage.js');
 *   await s.open();
 *   const sheet = await s.struck({ foe: 'ghoul', weapon: 'axe', move: 'heavy1', from: 90, kill: true, frames: [0, 8, 16, 30, 60, 120] });
 *
 * `from`: the bearing he strikes from, in degrees round from the foe's front (90: from its left). Every picture is the game's own
 * low-resolution frame after its post pass (`pipeline.shot()`).
 */

const RAD = Math.PI / 180;
const drawn = (n = 2) => new Promise((done) => { const next = (k) => (k <= 0 ? done() : requestAnimationFrame(() => next(k - 1))); next(n); });

/** Waits for the game, holds it, clears the words off the screen and takes the camera. */
export async function open({ resolution = 2, bright = 0.12 } = {}) {
  for (let i = 0; i < 1200 && !(window.game && window.camera && window.fxlab && window.pipeline); i++) await new Promise((r) => setTimeout(r, 100));
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden'));
  window.settings.fxCap = 0;
  window.settings.resolution = resolution;
  if (!window.__lensed) {
    window.__lensed = true;
    const original = window.camera.updateMatrixWorld.bind(window.camera);
    window.camera.updateMatrixWorld = (force) => {
      const v = window.__cam;
      if (v) {
        window.camera.position.set(...v.pos);
        if (window.camera.fov !== v.fov) { window.camera.fov = v.fov; window.camera.updateProjectionMatrix(); }
        window.camera.lookAt(...v.at);
      }
      original(force);
    };
    if (bright) setInterval(() => worldUniforms.uAmbient.value.addScalar(bright), 16);
  }
  const r = window.pipeline.renderer; // blind but for the frames a picture is taken of: a software renderer's frame is most of a second
  r.__draw ??= r.render.bind(r);
  r.render = () => {};
  window.__see = async (n = 2) => {
    r.render = r.__draw;
    await drawn(n);
    r.render = () => {};
  };
  window.fxlab.hold(true);
  window.fxlab.skip(2);
  return { foes: [...window.game.ecs.c.model].filter(([, m]) => m.startsWith('creature:')).length };
}

const set = (id, x, z, yaw) => {
  const g = window.game;
  const c = g.ecs.c;
  const t = c.transform.get(id);
  t.pos = { x, y: g.world.ground(x, z), z };
  t.prev = { ...t.pos };
  t.yaw = t.prevYaw = yaw;
  const m = c.mover.get(id);
  if (m) Object.assign(m, { face: yaw, vx: 0, vz: 0 });
  const b = c.body.get(id);
  if (b) b.vel = { x: 0, y: 0, z: 0 };
  const a = c.actor.get(id);
  if (a?.move) Object.assign(a, { move: null, frame: 0, hitstop: 0 });
};

/** A fresh foe at (x, z) facing `yaw`, its mind taken, everything else out of the way; the investigator `dist` metres off at `from`. */
export async function set_out({ foe, variant, x = 0, z = 0, yaw = 0, from = 0, dist = 1.5, weapon = 'cane', hp = 1e6, me: mine = 1e6 }) {
  const { spawnCreature } = await import('/src/systems/creatures.ts');
  const { equip } = await import('/src/systems/arms.ts');
  const g = window.game;
  const c = g.ecs.c;
  let k = 0;
  for (const [id, m] of c.model) if (m.startsWith('creature:') && id !== g.player.id) { c.brain.delete(id); set(id, 400 + 6 * k++, 400, 0); }
  const id = spawnCreature(g, foe, { x, y: g.world.ground(x, z), z, yaw }, variant);
  window.fxlab.skip(0.5);
  c.brain.delete(id);
  Object.assign(c.health.get(id), { hp, max: Math.max(hp, 100) });
  Object.assign(c.health.get(g.player.id), { hp: mine, max: Math.max(mine, 100) });
  if (!g.player.arms.includes(weapon)) g.player.arms.push(weapon);
  equip(g, weapon);
  const a = yaw + from * RAD;
  set(id, x, z, yaw);
  set(g.player.id, x + Math.sin(a) * dist, z + Math.cos(a) * dist, a + Math.PI);
  g.player.rounds = 6;
  return id;
}

/** The lens: `side` degrees round from `yaw`, `far` metres off, `up` high, looking at `aim` above the ground at (x, z). */
export function lens({ x = 0, z = 0, yaw = 0, side = 90, far = 4.6, up = 1.3, aim = 0.8, fov = 50 }) {
  const a = yaw + side * RAD;
  const y = window.game.world.ground(x, z);
  window.__cam = { pos: [x + Math.sin(a) * far, y + up, z + Math.cos(a) * far], at: [x, y + aim, z], fov };
}

const grab = (crop) => {
  const src = window.pipeline.shot();
  const [sx, sy, sw, sh] = [src.width * crop[0], src.height * crop[1], src.width * crop[2], src.height * crop[3]].map(Math.round);
  const c = Object.assign(document.createElement('canvas'), { width: sw, height: sh });
  c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  return c;
};

/** Pictures laid in rows of `cols`, each with its word in the corner. */
export function sheet(cells, cols = 4, zoom = 1) {
  const [w, h] = [cells[0].picture.width * zoom, cells[0].picture.height * zoom];
  const out = Object.assign(document.createElement('canvas'), { width: w * Math.min(cols, cells.length), height: h * Math.ceil(cells.length / cols) });
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.font = '14px monospace';
  cells.forEach(({ picture, word }, i) => {
    const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
    ctx.drawImage(picture, x, y, w, h);
    ctx.fillStyle = '#000a'; ctx.fillRect(x, y, 10 + 8.6 * String(word).length, 20);
    ctx.fillStyle = '#fff'; ctx.fillText(word, x + 5, y + 14);
  });
  return out;
}

/** Steps the game to each of `frames` (ticks after now) and photographs it there. */
export async function row(frames, crop = [0.15, 0.05, 0.7, 0.9], before) {
  const cells = [];
  let at = 0;
  for (const f of frames) {
    for (; at < f; at++) await window.fxlab.advance(1 / 60); // (one tick to a picture, as the game has it: what falls is stepped by the picture's clock)
    before?.(f);
    await window.__see(2);
    cells.push({ picture: grab(crop), word: `+${f}` });
  }
  return cells;
}

/** Lets a move land: begins it and steps until `who` is struck. Resolves with the outcome, or null. */
async function land(actor, move, who) {
  const { startMove } = await import('/src/systems/actions.ts');
  const g = window.game;
  let hit = null;
  const off = g.events.on('Hit', (e) => { if (e.target === who && !hit) hit = e.outcome; });
  startMove(g.ecs.c.actor.get(actor), move);
  for (let f = 0; f < 240 && !hit; f += 2) await window.fxlab.advance(2 / 60);
  off();
  await drawn(1);
  return hit;
}

/** The investigator strikes a foe. */
export async function struck({ foe = 'ghoul', variant, weapon = 'cane', move = 'light1', from = 0, dist = 1.5, kill = false, frames = [0, 4, 8, 14, 24, 40], view = {}, crop, cols = 6, zoom = 1, act, x = 0, z = 0 }) {
  const id = await set_out({ foe, variant, weapon, from, dist, x, z, hp: kill ? 1 : 1e6 });
  lens({ ...view, x, z });
  await window.fxlab.advance(0.3);
  if (act) { const { startMove } = await import('/src/systems/actions.ts'); startMove(window.game.ecs.c.actor.get(id), act.move); await window.fxlab.advance(act.frame / 60); }
  const outcome = await land(window.game.player.id, move, id);
  const cells = await row(frames, crop);
  cells[0].word = `${weapon} ${move} ${from}° ${outcome}`;
  return sheet(cells, cols, zoom);
}

/** The investigator slays a foe, waits until it has bled, and walks through what it left, `metres` on. */
export async function walks({ foe = 'cthulhu_cultist', variant, weapon = 'cane', move = 'heavy1', from = 0, metres = 7, pace = 1.7, wait = 9, view = {}, crop, cols = 6, zoom = 1, x = 0, z = 0 }) {
  const id = await set_out({ foe, variant, weapon, from, x, z, hp: 1 });
  lens({ side: 60, far: 4.4, up: 3.4, aim: 0, ...view, x, z: z + 1.5 });
  await land(window.game.player.id, move, id);
  await window.fxlab.advance(wait);
  const g = window.game;
  const me = g.ecs.c.transform.get(g.player.id);
  set(g.player.id, x + 0.1, z - 2.2, 0);
  const cells = [];
  for (let i = 1; i <= 6; i++) {
    for (let t = 0; t < metres / pace / 6; t += 1 / 60) {
      me.pos.z += pace / 60;
      await window.fxlab.advance(1 / 60);
    }
    await window.__see(2);
    cells.push({ picture: grab(crop ?? [0, 0, 1, 1]), word: `${(me.pos.z - z).toFixed(1)} m past it` });
  }
  return sheet(cells, cols, zoom);
}

/** A foe strikes the investigator. */
export async function strikes({ foe = 'ghoul', variant, move, from = 0, dist = 1.4, facing = 0, frames = [0, 3, 6, 10, 16, 26], view = {}, crop, cols = 6, zoom = 1 }) {
  const id = await set_out({ foe, variant, dist, from });
  const g = window.game;
  const me = g.ecs.c.transform.get(g.player.id);
  me.yaw = me.prevYaw = me.yaw + facing * RAD;
  lens({ ...view, x: me.pos.x, z: me.pos.z, yaw: me.yaw });
  const moves = Object.keys(g.ecs.c.actor.get(id).moves);
  await window.fxlab.advance(0.3);
  const outcome = await land(id, move ?? moves[0], g.player.id);
  const cells = await row(frames, crop);
  cells[0].word = `${foe} ${move ?? moves[0]} ${outcome}`;
  return sheet(cells, cols, zoom);
}

/** Sends a canvas to a receiver on this machine (`receive`), or resolves with its data URL. */
export async function send(canvas, name, to = 'http://127.0.0.1:5199') {
  const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'));
  return (await fetch(`${to}/?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob })).text();
}
