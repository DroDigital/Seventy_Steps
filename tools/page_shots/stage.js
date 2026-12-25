/**
 * The page's side of the store page's photographs (tools/page_shots.mjs, 2026-12-25): served by the dev server and imported into the
 * running game (`?fresh&debug`), it stands the investigator somewhere, holds the hour, the weather and the mind, looks from where it is told
 * and draws a frame only when one is asked for (page_shots/clock.mjs).
 */
import { CLOCK } from '/src/data/lifeTuning.ts';
import { HINT_IDS, HINT_KEPT } from '/src/data/fieldGuide.ts';
import { MOUNT_QUEST } from '/src/data/mounts.ts';
import { QUESTS } from '/src/data/quests.ts';
import { SIM } from '/src/data/tuning.ts';
import { worldUniforms } from '/src/render/worldMaterial.ts';
import { startMove } from '/src/systems/actions.ts';
import { discover, signPlace, teleport } from '/src/systems/checkpoints.ts';
import { spawnCreature } from '/src/systems/creatures.ts';
import { dismissMount, mountBar, toggleMount } from '/src/systems/mounts.ts';
import { setLock } from '/src/systems/lockOn.ts';
import { setSanity } from '/src/systems/sanity.ts';
import { monumentPlaces } from '/src/world/monumentPlan.ts';
import { worldLayout } from '/src/world/placements.ts';

const g = window.game;
const c = g.ecs.c;
const me = g.player.id;
const renderer = window.pipeline.renderer;
const draw = renderer.render.bind(renderer);
const hold = { phase: 0.35, sanity: 100, weather: null, mist: null };
let view = null; // { pos, at, fov, roll } or a function of the seconds since it was set
let viewAt = 0;
let seconds = 0;


/**
 * The mist drifts in banks, and one may stand on the very spot when the frame is drawn: `hold.mist` = { low, haze, bank, deck } thins (or
 * thickens) each of its four parts by a factor, as a moment between two banks would, once in each frame drawn.
 */
let aired = true;
function air() {
  if (aired || !hold.mist) return;
  aired = true;
  const u = window.pipeline.post.uniforms;
  for (const [part, name] of [['low', 'uFog'], ['haze', 'uFogAir'], ['bank', 'uBank'], ['deck', 'uDeck']]) if (hold.mist[part] !== undefined) u[name].value.x *= hold.mist[part];
}

/** What is held is set again before every frame: the hour, the weather, the mind, the investigator's life. */
function keep() {
  const o = g.overworld;
  if (o) {
    const need = (hold.phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    o.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    if (hold.weather) Object.assign(o.weather, { kind: hold.weather, want: hold.weather, amount: hold.weather === 'clear' ? 0 : hold.amount ?? 1, until: g.frame + 216000 });
  }
  if (hold.sanity !== null) setSanity(g, hold.sanity);
  const h = c.health.get(me);
  h.immortal = true;
  h.hp = h.max;
}

const cam = window.camera;
const original = cam.updateMatrixWorld.bind(cam);
const where = cam.getWorldPosition.bind(cam);
const lens = () => (typeof view === 'function' ? view(seconds - viewAt) : view);
cam.getWorldPosition = (t) => { const v = lens(); return v ? t.set(...v.pos) : where(t); };
cam.updateMatrixWorld = (force) => {
  const v = lens();
  if (v) {
    cam.position.set(...v.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(...v.at);
    if (v.roll) cam.rotateZ(v.roll);
    const breath = window.__breath ? cam.fov - g.camera.fov : 0; // (the mind's own breathing of the lens, kept over the view asked for)
    const fov = (v.fov ?? 55) + breath;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
  original(force);
};

/** A turn given to what waits on a promise (a cutscene, a sheet read, a shader compiled). */
const breath = () => new Promise((done, fail) => setTimeout(() => (/The dream breaks/i.test(document.body.innerText) ? fail(new Error('the game stopped')) : done()), 0));

export const stage = {
  hold,
  /** n frames of `ms` each go by with nothing drawn. */
  async run(sec, ms = 1000 / 30) {
    renderer.render = () => {};
    for (let i = Math.round((sec * 1000) / ms); i > 0; i--) { keep(); seconds += ms / 1000; window.__clock.tick(ms); await breath(); }
  },
  /** One frame `ms` on, drawn. */
  async frame(ms = 1000 / 60) {
    renderer.render = (scene, camera) => { air(); draw(scene, camera); };
    aired = false;
    keep();
    seconds += ms / 1000;
    window.__clock.tick(ms);
    renderer.render = () => {};
    await breath();
  },
  png: () => window.pipeline.shot().toDataURL('image/png'),
  look(v) { view = v; viewAt = seconds; },
  /** The lens as it lies now. */
  view: () => lens(),
  ground: (x, z) => g.world.ground(x, z),
  /** The ground seen at (fx, fy) of the frame (0..1 from the top left) through the lens `v`: where a thing stood in an old picture stands. */
  under(v, fx, fy) {
    const [dx, dy, dz] = v.at.map((a, i) => a - v.pos[i]);
    const flat = Math.hypot(dx, dz), n = Math.hypot(flat, dy);
    const f = [dx / n, dy / n, dz / n], r = [-dz / flat, 0, dx / flat];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const t = Math.tan((v.fov * Math.PI) / 360), a = (fx - 0.5) * 2 * t * (16 / 9), b = (0.5 - fy) * 2 * t;
    const d = f.map((k, i) => k + r[i] * a + u[i] * b);
    for (let k = 1; k < 80; k += 0.02) {
      const [x, y, z] = v.pos.map((p, i) => p + d[i] * k);
      if (y <= g.world.ground(x, z)) return { x, z, d: k };
    }
    return null;
  },
  land(x, z) { window.world.update(x, z, 300000); },
  at: () => ({ ...c.transform.get(me).pos, yaw: c.transform.get(me).yaw }),
  /** The investigator stood at (x, z) facing `yaw`, the land about him made. */
  put(x, z, yaw) {
    dismissMount(g);
    teleport(g, { x, z, yaw });
    window.world.update(x, z, 300000);
    const t = c.transform.get(me);
    t.pos.y = g.world.ground(x, z);
    t.prev = { ...t.pos };
  },
  /** The mount called where he stands (what bars it, if anything does). */
  ride() {
    g.overworld.quests.set(MOUNT_QUEST, QUESTS[MOUNT_QUEST].stages.length);
    return toggleMount(g) ? null : mountBar(g);
  },
  monument: (id) => { const m = monumentPlaces().find((p) => p.def.id === id); return { x: m.x, z: m.z, y: m.y, r: m.radius, fx: m.front.x, fz: m.front.z, top: Math.max(...m.props.map((p) => p.y - m.y + p.h)) }; },
  sign: (id) => { discover(g, id); return signPlace(id); },
  arena: (boss) => { const a = worldLayout().arenas.find((k) => k.bosses.includes(boss)); return a && { x: a.x, z: a.z, y: a.y, r: a.radius, fx: a.front.x, fz: a.front.z }; },
  boss: (id) => { const s = worldLayout().spawns.find((k) => k.id === `boss:${id}`); return { x: s.at.x, z: s.at.z, r: s.arena.radius, ax: s.arena.x, az: s.arena.z, yaw: s.at.yaw }; },
  /** The living things within `r` metres of (x, z), nearest first. */
  about(x, z, r = 60) {
    const out = [];
    for (const [id, m] of c.model) if (m.startsWith('creature:')) { const p = c.transform.get(id).pos, d = Math.hypot(p.x - x, p.z - z); if (d < r) out.push({ id, m, d: Math.round(d * 10) / 10, x: p.x, y: p.y, z: p.z }); }
    return out.sort((a, b) => a.d - b.d);
  },
  /** The living things within `r` metres sent away (a picture of a place alone), but for `but`. */
  empty(x, z, r = 90, but = []) {
    let n = 0;
    for (const [id, m] of [...c.model]) {
      if (!m.startsWith('creature:') || but.includes(id)) continue;
      const p = c.transform.get(id).pos;
      if (Math.hypot(p.x - x, p.z - z) > r) continue;
      if (g.lock.target === id) setLock(g, null);
      g.ecs.despawn(id);
      n++;
    }
    return n;
  },
  still(id) { c.brain.delete(id); const m = c.mover.get(id); if (m) [m.vx, m.vz] = [0, 0]; },
  turn(id, x, z, yaw, y) {
    const t = c.transform.get(id);
    t.pos = { x, y: y ?? g.world.ground(x, z), z };
    t.prev = { ...t.pos };
    t.yaw = t.prevYaw = yaw;
    const m = c.mover.get(id);
    if (m) [m.face, m.vx, m.vz] = [yaw, 0, 0];
    const b = c.body.get(id);
    if (b?.vel) b.vel = { x: 0, y: 0, z: 0 };
    if (b && b.post !== undefined) b.post = yaw;
  },
  spawn: (id, x, z, yaw, variant) => spawnCreature(g, id, { x, y: g.world.ground(x, z), z, yaw }, variant),
  moves: (id) => Object.keys(c.actor.get(id)?.moves ?? {}),
  fire(id, move) { startMove(c.actor.get(id), move); },
  uniforms: worldUniforms,
};

for (const id of HINT_IDS) g.overworld?.told.add(HINT_KEPT + id);
window.settings.fxCap = 0;
window.stage = stage;
