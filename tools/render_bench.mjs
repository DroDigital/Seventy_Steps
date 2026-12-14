/**
 * Compare the picture and submitted work at fixed poses, including the shadow and reflection passes.
 * Run against a Vite dev server with Playwright, e.g. node tools/render_bench.mjs 5173.
 * Use the same Chromium version and GPU for both runs. For frame times use the game's ?bench.
 */
import { createHash } from 'node:crypto';

const pw = await import(process.env.PLAYWRIGHT ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Take control of the clock before the first frame. No changes to the game or its debug API.
  await page.route('**/src/core/loop.ts*', (route) => route.fulfill({
    contentType: 'application/javascript',
    body: 'export function startLoop(hooks) { window.benchHooks = hooks; return () => {}; }',
  }));
  await page.addInitScript(() => {
    let seed = 1234;
    Math.random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  });
  const port = Number(process.argv[2] ?? 5173);
  await page.goto(`http://127.0.0.1:${port}/?fresh&debug`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.benchHooks, null, { timeout: 180000 });
  const signs = await page.evaluate(async () => {
    const { SPOTS } = await import('/src/ui/bench.ts');
    const { travel } = await import('/src/systems/checkpoints.ts');
    const { roofedAt } = await import('/src/world/terrain.ts');
    const { waterAbout } = await import('/src/render/reflection.ts');
    const { LAMP_SHADOWS } = await import('/src/data/fxTuning.ts');
    const { worldUniforms } = await import('/src/render/worldMaterial.ts');
    const { benchHooks, game, world, pipeline, scene, camera } = window;
    // Settle streaming and effects without advancing the shadow update cycle.
    const draw = pipeline.render.bind(pipeline);
    pipeline.render = () => {};
    // Simulation time is frozen. Give even the last caster acquired during warmup a full fade.
    const updateLamps = pipeline.lamps.update.bind(pipeline.lamps);
    pipeline.lamps.update = (casters) => updateLamps(casters, LAMP_SHADOWS.fade);
    window.captureSpot = (sign) => {
      game.overworld.discovered.add(sign);
      if (!travel(game, sign)) throw new Error(`Could not travel to ${sign}`);
      const at = game.ecs.c.transform.get(game.player.id).pos;
      world.update(at.x, at.z, 100000);
      do benchHooks.render(1); while (world.pending);
      for (let i = 0; i < 20; i++) benchHooks.render(1);
      // Travel can land between the game's periodic water probes.
      const { x, z } = camera.position;
      pipeline.reflection.enabled = waterAbout(game.world.ground, x, z);
      draw(scene, camera, at, !roofedAt(x, z));
      const slots = worldUniforms.uLampSlot.value.filter((k) => k >= 0);
      if (slots.some((k) => worldUniforms.uLSInfo.value[k].w !== 1)) throw new Error(`Unsettled lamp shadows at ${sign}`);
      if (sign === 'hub_quad' && !slots.length) throw new Error('Town view did not exercise lamp shadows');
      if (sign === 'innsmouth_reef' && !worldUniforms.uReflectOn.value) throw new Error('Reef view did not exercise sea reflection');
      const { calls, triangles } = pipeline.renderer.info.render;
      return { calls, triangles, png: pipeline.shot().toDataURL().split(',')[1] };
    };
    return SPOTS.map((s) => s.sign);
  });
  console.log('Location, draw calls, triangles, PNG SHA-256');
  for (const sign of signs) {
    const { calls, triangles, png } = await page.evaluate((s) => window.captureSpot(s), sign);
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(sign, calls, triangles, createHash('sha256').update(png, 'base64').digest('hex'));
  }
} finally {
  await browser.close();
}
