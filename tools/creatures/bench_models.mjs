/**
 * What the creatures' models cost a frame (docs/CREATURE_MODELS.md §13). Needs Playwright with a Chromium and the dev server.
 *
 *   node tools/creatures/bench_models.mjs bench  [--url http://127.0.0.1:5173]     the game's own ?bench, sprites and then models: each place's frames a second
 *   node tools/creatures/bench_models.mjs crowd  [--creature ghoul] [--counts 1,4,8,16] [--sanity 10]   that many of one creature before the lens in the arena, drawn as sprites
 *                                                                                    and then as models: milliseconds a frame, draws, triangles
 *
 * In a container with no GPU the browser draws in software (SwiftShader), where a frame's cost is the pixels it fills far more than
 * the vertices it places: the numbers there are a ratio to compare, not frame rates. Run it on the machines that matter.
 */

const args = process.argv.slice(2);
const mode = args[0];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
if (!['bench', 'crowd'].includes(mode)) throw new Error('usage: bench_models.mjs bench|crowd ...');

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });

if (mode === 'bench') {
  const runs = {};
  for (const [name, query] of [['sprites', '?fresh&bench'], ['models', '?fresh&bench&models']]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
    await page.goto(`${base}/${query}`);
    await page.waitForFunction(() => window.__bench, null, { timeout: 30 * 60 * 1000, polling: 2000 });
    runs[name] = await page.evaluate(() => window.__bench);
    await page.close();
  }
  console.log('place'.padEnd(34), 'sprites fps (1% low)'.padEnd(24), 'models fps (1% low)'.padEnd(24), 'frame time');
  const rows = runs.sprites.rows ?? runs.sprites;
  rows.forEach((r, i) => {
    const m = (runs.models.rows ?? runs.models)[i];
    console.log(r.what.padEnd(34), `${r.fps.toFixed(1)} (${r.low.toFixed(1)})`.padEnd(24), `${m.fps.toFixed(1)} (${m.low.toFixed(1)})`.padEnd(24), `${((r.fps / m.fps - 1) * 100).toFixed(1)}%`);
  });
} else {
  const creature = flag('--creature', 'ghoul');
  const counts = flag('--counts', '1,4,8,16').split(',').map(Number);
  const sanity = args.includes('--sanity') ? Number(flag('--sanity', '10')) : null; // a creature only a sunken mind sees (`hidden`) is drawn only then
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
  await page.goto(`${base}/?spawn=${creature}&debug`);
  await page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab, null, { timeout: 240000 });
  await page.waitForTimeout(4000);
  console.log('count  as       ms/frame   draws  triangles   (model triangles)');
  for (const n of counts) {
    for (const as of ['sprites', 'models']) {
      const row = await page.evaluate(async ({ creature, n, as, sanity }) => {
        const { spawnCreature } = await import('/src/systems/creatures.ts');
        const g = window.game, c = g.ecs.c;
        if (sanity !== null && !window.__benchMind) { window.__benchMind = setInterval(() => { g.mind.sanity = sanity; }, 16); g.mind.sanity = sanity; }
        const mine = () => [...c.model].filter(([, m]) => m.startsWith(`creature:${creature}`)).map(([id]) => id);
        while (mine().length < n) spawnCreature(g, creature, { x: 0, y: 0, z: 0, yaw: 0 });
        const ids = mine();
        const side = Math.ceil(Math.sqrt(n));
        ids.forEach((id, i) => {
          c.brain.delete(id);
          const t = c.transform.get(id);
          t.pos = { x: -2 + ((i % side) - (side - 1) / 2) * 2.2, y: 0, z: 4 - Math.floor(i / side) * 2.2 };
          t.prev = { ...t.pos };
          t.yaw = t.prevYaw = 0.4 + i;
        });
        const me = c.transform.get(g.player.id);
        me.pos = { x: -2, y: 0, z: 12 }; me.prev = { ...me.pos }; me.yaw = me.prevYaw = Math.PI;
        const m = window.creatures.models;
        m.sprites.clear();
        if (as === 'sprites') for (const id of ids) m.sprites.add(id);
        const cam = window.camera;
        if (!window.__benchCam) { const o = cam.updateMatrixWorld.bind(cam); cam.updateMatrixWorld = (f) => { cam.position.set(-2, 3.2, 12.5); cam.lookAt(-2, 0.8, 2); o(f); }; window.__benchCam = true; }
        const frame = () => new Promise((r) => requestAnimationFrame(r));
        for (let i = 0; i < 20; i++) await frame();
        const info = window.pipeline.renderer.info;
        const from = performance.now();
        let frames = 0;
        while (performance.now() - from < 6000) { await frame(); frames++; }
        return { ms: (performance.now() - from) / frames, draws: info.render.calls, tris: info.render.triangles, model: m.stats.triangles, drawn: m.stats.drawn };
      }, { creature, n, as, sanity });
      console.log(String(n).padEnd(6), as.padEnd(8), row.ms.toFixed(1).padStart(8), String(row.draws).padStart(7), String(row.tris).padStart(10), `   (${row.model} over ${row.drawn})`);
    }
  }
}
await browser.close();
