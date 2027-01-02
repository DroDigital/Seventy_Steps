/**
 * The places from which the thing in the night sky is looked at (tools/claim_shots.mjs), and how a page of the running game is stood in one of them. The hour is the last of the
 * deep night, when its scene is played, held there; no weather, a sound mind, and no foe within sight, as it is when the scene comes. (`play`: the scene itself is set off there, and plays.)
 *
 * `him`: where the investigator stands, looking at it. The lens is then the scene's own: low behind his right shoulder and some way off, so that he is small at the lower left and the point
 * of it stands right of the middle, in the upper third. `eye`: the lens itself stands there, `up` metres over the ground or the water, and looks `pitch` degrees up.
 */

import { blind, drawn } from '../shot_page.mjs';

export const VIEWS = {
  steeple: { him: [-74.9, 246.4] }, // a steeple of Arkham's under it: he stands in its shadow
  yard: { him: [-79.4, 243.6] }, // the same steeple beside it, and he in its light
  bank: { him: [-116, 128] }, // the wall about the Black Man's court, and the land beyond it (the scene never comes there of itself: world/claimPlace.ts)
  shore: { him: [-96, 140] }, // farther along, under the trees
  street: { him: [-72.1, 214] }, // a street of Arkham's, its roofs on both sides: for `--play`, as is the next
  campus: { him: [258.6, 203.2] }, // a way across the university's ground
  road: { him: [-268, 508] }, // a road out of Arkham, no light but the lantern's
  pool: { eye: [-80, 124], up: 1.75, pitch: -14 }, // still water under it
  quad: { eye: [262, 256], up: 1.75, pitch: 20 }, // the university's quadrangle, the open sky over its roofs
};
/** A view by its name, or any place by its x and z, as `-155:340`: he stands there. */
export function viewOf(name) {
  const view = VIEWS[name] ?? (/^-?[\d.]+:-?[\d.]+$/.test(name) ? { him: name.split(':').map(Number) } : null);
  if (!view) throw new Error(`no view called ${name}: ${Object.keys(VIEWS).join(', ')}, or a place as x:z`);
  return view;
}

/** Its name in a file's name. */
export const fileOf = (name) => name.replace(':', '_');

const LENS = { back: 7.2, side: 0.9, up: 0.95, pitch: 22, turn: 7, fov: 66 }; // metres and degrees

/** What the page is told once: the hour and the weather held, the eye where `window.__cam` says. */
export async function ready(page) {
  await page.evaluate(async () => {
    const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
    for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
    window.settings.fxCap = 0;
    const { CLOCK, SIM } = await import('/src/data/tuning.ts');
    setInterval(() => { // the night held where the scene is played (its phase 0.72), and the weather calm
      const g = window.game;
      if (!g.overworld || window.__plays) return;
      const need = (0.72 - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
      g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
      if (g.overworld.weather) g.overworld.weather.amount = 0;
    }, 100);
    const cam = window.camera;
    const original = cam.updateMatrixWorld.bind(cam);
    const where = cam.getWorldPosition.bind(cam);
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
  });
}

/**
 * Nobody comes about (`x`, `z`) while the game is watched or listened to: whoever the land would put there (systems/population.ts) counts as killed since the last rest. Only sent away, they
 * were put back at every look of the land and sent away again, five times a second: one of them drew breath each time in the recording of the walk (2027-01-02), and would have flickered in the film.
 * And the signs and places about there count as found: whoever has walked for eight minutes has found them, and the bell of one rang into the crickets' coming.
 */
export const alone = (page, x, z) => page.evaluate(async ([x, z]) => {
  const { chunkContent } = await import('/src/world/chunks.ts');
  const { worldLayout } = await import('/src/world/placements.ts');
  const { placesOf } = await import('/src/world/namedPlaces.ts');
  const { chunkOf, realmAt } = await import('/src/world/worldMap.ts');
  const ow = window.game.overworld;
  for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) for (const s of chunkContent(chunkOf(x) + i, chunkOf(z) + k).spawns) ow.killed.add(s.id);
  for (const s of worldLayout().signs) if (Math.hypot(s.x - x, s.z - z) < 400) ow.discovered.add(s.id);
  for (const p of placesOf(realmAt(x, z)?.id ?? '')) ow.places.add(p.id);
}, [x, z]);

/** Stands the page in a view; it is still to be settled (tools/shot_page.mjs) before it is photographed. */
export async function stand(page, name) {
  const view = viewOf(name);
  await alone(page, ...(view.him ?? [view.eye[0], view.eye[1]]));
  await page.evaluate(async ({ view, lens }) => {
    const g = window.game;
    window.__cam = null;
    const { CLAIM } = await import('/src/data/claimScene.ts');
    const { teleport } = await import('/src/systems/checkpoints.ts');
    const { inlandWater } = await import('/src/world/inlandWater.ts');
    const turned = (degrees) => { const yaw = CLAIM.bearing + (degrees * Math.PI) / 180; return [Math.sin(yaw), Math.cos(yaw)]; };
    const [fx, fz] = turned(0);
    const him = view.him ?? [view.eye[0] - fx * 1.6 - fz * 0.8, view.eye[1] - fz * 1.6 + fx * 0.8]; // (behind the eye and out of the picture)
    teleport(g, { x: him[0], z: him[1], yaw: CLAIM.bearing });
    g.ecs.c.health.get(g.player.id).immortal = true;
    window.world.update(him[0], him[1], 300000);
    const gone = () => { // (whoever was there before, and whoever comes by another way than with the land)
      for (const id of [...g.ecs.c.brain.keys()]) if (id !== g.player.id) g.ecs.despawn(id);
    };
    gone();
    window.__gone ??= setInterval(gone, 200);
    const [dx, dz] = turned(view.him ? lens.turn : 0);
    const [x, z] = view.eye ?? [him[0] - dx * lens.back - dz * lens.side, him[1] - dz * lens.back + dx * lens.side];
    const y = view.eye ? (inlandWater(x + dx * 3, z + dz * 3) ?? g.world.ground(x, z)) + view.up : Math.max(g.world.ground(x, z), g.world.ground(him[0], him[1]) - 0.5) + lens.up;
    const p = ((view.pitch ?? lens.pitch) * Math.PI) / 180;
    window.__cam = { pos: [x, y, z], at: [x + dx * Math.cos(p) * 10, y + Math.sin(p) * 10, z + dz * Math.cos(p) * 10], fov: lens.fov };
  }, { view, lens: LENS });
}

/** How many seconds he walks before it sets out for him, in the film and in the recording alike: so the steps one hears are the steps one sees. */
export const LEAD = 3;

/** Puts him back by as many seconds' walk as he is to take (`degrees` round from where the thing will hang), so that he comes to the view's place by it; the game is as one plays it from here on. */
export async function setOff(page, degrees, seconds) {
  await page.evaluate(async ([turn, walks]) => {
    window.__cam = null;
    window.__plays = true;
    const g = window.game;
    const me = g.ecs.c.transform.get(g.player.id);
    me.yaw = me.prevYaw = me.yaw + (turn * Math.PI) / 180;
    const [{ resetAim }, { PLAYER }] = [await import('/src/systems/camera.ts'), await import('/src/data/tuning.ts')];
    const back = walks * PLAYER.walkSpeed;
    const [x, z] = [me.pos.x - Math.sin(me.yaw) * back, me.pos.z - Math.cos(me.yaw) * back];
    Object.assign(me.pos, { x, y: g.world.ground(x, z), z });
    Object.assign(me.prev, me.pos);
    resetAim(g.camera, me.yaw);
    window.world.update(x, z, 300000);
  }, [degrees || 0, seconds || 0]);
}

/** A lens about him, for `--close`: degrees round from before his face, metres off, metres up, where it looks (metres up him), and its width. The last three are for the ring about his feet, which is
 * whole from a minute on and stays: ask for a second after the end (80) and it is seen as it lies there in play. */
const NEAR = { front: [24, 2.5, 1.5, 1.2, 40], face: [18, 1.25, 1.35, 1.62, 34], hand: [-38, 1.3, 1.5, 1.2, 36], side: [96, 2.9, 1.1, 1.0, 40], boots: [150, 2.2, 0.7, 0.35, 40], ring: [180, 4.4, 2.7, 0, 52], round: [55, 6.5, 2.6, 0.2, 52], off: [140, 13, 2.2, 0.5, 50] };

/**
 * Plays the scene where the page stands (`stand` and `settle` first) and holds it at each of `seconds`: `take(label)` then photographs it. What is drawn is the game's own: its lens, his body, the
 * words over it. `away`: the second from which the key to look away is held; `hushed`: seconds of the silence before it to look at; `near`: what it is also taken from about him, at the seconds `nearAt`.
 */
export async function play(page, { seconds, hushed = [], away = -1, near = [], nearAt = seconds }, take) {
  await page.evaluate(async () => {
    const { claimNow } = await import('/src/systems/claim.ts');
    window.__cam = null;
    window.__plays = true;
    for (const d of document.querySelectorAll('body > div')) if (d.style.zIndex === '5') d.style.visibility = '';
    const g = window.game;
    g.overworld.hurried = (g.overworld.hurried ?? 0) - 300; // (earlier in the night: it has to run on)
    if (!claimNow(g)) throw new Error('it does not come here');
    window.__key = (down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'KeyE' }));
  });
  const until = (stage, second, key) => page.evaluate(({ stage, second, key }) => new Promise((done) => {
    const began = performance.now();
    const look = () => {
      const [now, scene] = [window.game.overworld.claiming, window.cinema.sceneId === 'claim' ? window.cinema.time : -1];
      if (key >= 0 && scene >= key) window.__key(now && now.away < 0);
      const gone = now && now.away >= 0 ? now.away + Math.max(0, scene - 71.05) : scene; // (looked away: the seconds go on from there)
      const at = stage === 'hush' ? (now?.stage === 'hush' ? now.t : 99) : now?.stage === 'hush' ? -1 : scene < 0 && window.__played ? 99 : gone;
      if (scene >= 0) window.__played = true;
      if (at >= second || performance.now() - began > 200000) {
        window.fxlab.hold(true);
        for (const a of document.getAnimations()) a.playState === 'running' && ((window.__held ??= []).push(a), a.pause());
        return done(`${stage === 'hush' ? 'hush ' : ''}${Math.min(at, 98).toFixed(1)}`);
      }
      requestAnimationFrame(look);
    };
    window.fxlab.hold(false);
    for (const a of (window.__held ?? []).splice(0)) a.play();
    look();
  }), { stage, second, key });
  for (const [stage, second] of [...hushed.map((t) => ['hush', t]), ...seconds.map((t) => ['scene', t])]) {
    await blind(page, true);
    const at = await until(stage, second, away);
    await blind(page, false);
    await drawn(page, 2);
    await take(at);
    for (const name of stage === 'scene' && nearAt.includes(second) ? near : []) {
      await page.evaluate(([round, off, up, looks, fov]) => {
        const { pos, yaw } = window.game.ecs.c.transform.get(window.game.player.id);
        const a = yaw + (round * Math.PI) / 180;
        window.__cam = { pos: [pos.x + Math.sin(a) * off, pos.y + up, pos.z + Math.cos(a) * off], at: [pos.x, pos.y + looks, pos.z], fov };
      }, NEAR[name]);
      await drawn(page, 2);
      await take(`${at} ${name}`);
      await page.evaluate(() => { window.__cam = null; });
    }
  }
}

/** Opens the game on `url`, or on a server of its own over the files as they are now, which others' edits do not disturb. */
export async function served(url, root) {
  if (url) return { url, close: async () => {} };
  const { createServer } = await import('vite');
  const server = await createServer({ root, logLevel: 'error', server: { port: 5390, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  return { url: `http://127.0.0.1:${server.httpServer.address().port}`, close: () => server.close() };
}
