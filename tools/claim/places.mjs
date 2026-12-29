/**
 * The four places from which the thing in the night sky is looked at (tools/claim_shots.mjs, tools/claim_studio.mjs), and how a page of the running
 * game is stood in one of them. The hour is the last of the deep night, when its scene is played, held there; no weather, a sound mind.
 *
 * `eye` stands at x and z, `up` metres over the ground (or over the water, for the pool); it looks `turn` degrees to the left of the thing's bearing and `pitch`
 * degrees up, through a lens of `fov` (66: the game's own in play).
 */

export const VIEWS = {
  campus: { eye: [286, 282], up: 1.75, turn: 0, pitch: 20, fov: 66 }, // the university's quadrangle, the open sky over its roofs
  steeple: { eye: [-74.9, 246.4], up: 1.75, turn: 0, pitch: 20, fov: 66 }, // a steeple of Arkham's before it
  pool: { eye: [955, 564.6], up: 1.75, turn: 0, pitch: -14, fov: 66 }, // the long pool of a court of Innsmouth's under it
  road: { eye: [-217, 450], up: 1.75, turn: 0, pitch: 14, fov: 66 }, // a road out of Arkham, no light but the lantern's
};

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
  await page.evaluate(async (v) => {
    const g = window.game;
    window.__cam = null;
    const { CLAIM } = await import('/src/data/claimScene.ts');
    const { teleport } = await import('/src/systems/checkpoints.ts');
    const { inlandWater } = await import('/src/world/inlandWater.ts');
    const [x, z] = v.eye;
    const yaw = CLAIM.bearing + (v.turn * Math.PI) / 180;
    const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
    const me = [x - dx * 1.6 - dz * 0.8, z - dz * 1.6 + dx * 0.8]; // behind the eye and out of the picture
    teleport(g, { x: me[0], z: me[1], yaw });
    g.ecs.c.health.get(g.player.id).immortal = true;
    window.world.update(me[0], me[1], 300000);
    const y = (inlandWater(x + dx * 3, z + dz * 3) ?? g.world.ground(x, z)) + v.up;
    const p = (v.pitch * Math.PI) / 180;
    window.__cam = { pos: [x, y, z], at: [x + dx * Math.cos(p) * 10, y + Math.sin(p) * 10, z + dz * Math.cos(p) * 10], fov: v.fov };
  }, view);
}

/** Opens the game on `url`, or on a server of its own over the files as they are now, which others' edits do not disturb; `look` is another painting served in place of shaders/claimLook.ts. */
export async function served(url, root, look = '') {
  if (url && look) throw new Error('another painting is served by this tool\'s own server: leave --url out');
  if (url) return { url, close: async () => {} };
  const { createServer } = await import('vite');
  const { readFileSync } = await import('node:fs');
  const painting = { name: 'painting', enforce: 'pre', load: (id) => (look && /\/shaders\/claimLook\.ts/.test(id) ? readFileSync(look, 'utf8') : null) };
  const server = await createServer({ root, logLevel: 'error', plugins: [painting], server: { port: 5390, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  return { url: `http://127.0.0.1:${server.httpServer.address().port}`, close: () => server.close() };
}
