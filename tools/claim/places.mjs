/**
 * The places from which the thing in the night sky is looked at (tools/claim_shots.mjs), and how a page of the running game is stood in one of them. The hour is the last of the
 * deep night, when its scene is played, held there; no weather, a sound mind, and no foe within sight, as it is when the scene comes.
 *
 * `him`: where the investigator stands, looking at it. The lens is then the scene's own: low behind his right shoulder and some way off, so that he is small at the lower left and the point
 * of it stands right of the middle, in the upper third. `eye`: the lens itself stands there, `up` metres over the ground or the water, and looks `pitch` degrees up.
 */

export const VIEWS = {
  steeple: { him: [-74.9, 246.4] }, // a steeple of Arkham's under it: he stands in its shadow
  yard: { him: [-79.4, 243.6] }, // the same steeple beside it, and he in its light
  bank: { him: [-116, 128] }, // the river's bank in Arkham, and the town beyond it
  shore: { him: [-96, 140] }, // farther along, under the trees
  road: { him: [-268, 508] }, // a road out of Arkham, no light but the lantern's
  pool: { eye: [-80, 124], up: 1.75, pitch: -14 }, // still water under it
  quad: { eye: [262, 256], up: 1.75, pitch: 20 }, // the university's quadrangle, the open sky over its roofs
};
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
      if (!g.overworld) return;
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

/** Stands the page in a view; it is still to be settled (tools/shot_page.mjs) before it is photographed. */
export async function stand(page, name) {
  const view = VIEWS[name];
  if (!view) throw new Error(`no view called ${name}: ${Object.keys(VIEWS).join(', ')}`);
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
    const gone = () => { // (they come with the land, and come again)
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

/** Opens the game on `url`, or on a server of its own over the files as they are now, which others' edits do not disturb. */
export async function served(url, root) {
  if (url) return { url, close: async () => {} };
  const { createServer } = await import('vite');
  const server = await createServer({ root, logLevel: 'error', server: { port: 5390, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  return { url: `http://127.0.0.1:${server.httpServer.address().port}`, close: () => server.close() };
}
