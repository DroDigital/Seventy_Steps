// node arena_bench.mjs <name=port,...> <rounds> <set=id,id,...> ... : what so many creatures cost a picture in the empty arena: the same bodies at the same places seen by the same camera in each game, held still
// (the drawing, and the program's own work for it) and then fighting (the program's work with the simulation). Told against the same picture with nobody in it.
const [games, rounds, ...sets] = process.argv.slice(2);
const pw = await import('/opt/node-tools/node_modules/playwright/index.js');
const chromium = pw.chromium ?? pw.default.chromium;
const rows = [];
async function one(name, port) {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)));
    await page.addInitScript(() => {
      const ask = window.requestAnimationFrame.bind(window);
      window.__frames = [];
      let [began, busy] = [0, 0];
      window.requestAnimationFrame = (f) => ask((t) => {
        const from = performance.now();
        if (t !== began) { window.__frames.push({ at: from, busy }); [began, busy] = [t, 0]; }
        f(t);
        busy += performance.now() - from;
      });
    });
    await page.goto(`http://localhost:${port}/?spawn=zoog&debug&models`);
    await page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab && window.pipeline, null, { timeout: 240000 });
    await page.waitForTimeout(3000);
    await page.evaluate(() => {
      const g = window.game, c = g.ecs.c, cam = window.camera;
      window.settings.fxCap = 0; window.settings.resolution = 1.6;
      const me = c.transform.get(g.player.id);
      window.__me = { x: me.pos.x, y: me.pos.y, z: me.pos.z };
      for (const [id, m] of [...c.model]) if (id !== g.player.id && m.startsWith('creature:')) g.ecs.despawn(id);
      const original = cam.updateMatrixWorld.bind(cam);
      cam.updateMatrixWorld = (force) => { const v = window.__cam; if (v) { cam.position.set(...v.pos); cam.lookAt(...v.at); } original(force); };
      window.__cam = { pos: [me.pos.x, me.pos.y + 2.6, me.pos.z - 4.5], at: [me.pos.x, me.pos.y + 0.9, me.pos.z + 3] };
      setInterval(() => { for (const id of [g.player.id, ...(window.__mine ?? [])]) { const h = c.health.get(id); if (h) Object.assign(h, { hp: 1e9, max: 1e9 }); } }, 50);
    });
    const measure = (secs) => page.evaluate(async (secs) => {
      const info = window.pipeline.renderer.info;
      let [draws, tris, looks] = [0, 0, 0];
      const look = setInterval(() => { draws += info.render.calls; tris += info.render.triangles; looks++; }, 200);
      window.__frames.length = 0;
      await new Promise((r) => setTimeout(r, secs * 1000));
      clearInterval(look);
      const f = window.__frames.slice(1);
      const gaps = f.slice(1).map((e, i) => e.at - f[i].at).sort((a, b) => a - b), busy = f.map((e) => e.busy).sort((a, b) => a - b);
      const mid = (a) => a[a.length >> 1];
      return { n: f.length, ms: mid(gaps), busy: mid(busy), draws: Math.round(draws / looks), tris: Math.round(tris / looks) };
    }, secs);
    const hold = (on) => page.evaluate((on) => window.fxlab.hold(on), on);
    for (const spec of ['none=', ...sets]) {
      const [set, list] = spec.split('='), ids = list ? list.split(',') : [];
      await hold(false);
      const began = Date.now();
      await page.evaluate(async (ids) => {
        const { spawnCreature } = await import('/src/systems/creatures.ts');
        const g = window.game, me = window.__me;
        for (const id of window.__mine ?? []) g.ecs.despawn(id);
        window.__mine = [];
        for (let k = 0; k < (ids.length ? 12 : 0); k++) {
          const x = me.x + ((k % 4) - 1.5) * 2.1, z = me.z + 1.5 + Math.floor(k / 4) * 2.4;
          window.__mine.push(spawnCreature(g, ids[k % ids.length], { x, y: g.world.ground(x, z), z, yaw: Math.PI }));
        }
      }, ids);
      await page.waitForTimeout(400);
      await hold(true);
      await page.waitForFunction((n) => { const s = window.creatures?.models?.stats; return s && s.drawn >= n && !(s.making > 0); }, ids.length ? 12 : 0, { timeout: 200000 });
      await page.waitForTimeout(2500);
      const made = Date.now() - began, bodies = await page.evaluate(() => window.creatures.models.stats);
      const still = await measure(12);
      await hold(false);
      await page.waitForTimeout(1500);
      const fight = await measure(12);
      rows.push({ name, set, still, fight, made });
      const t = (r) => `${r.ms.toFixed(0).padStart(5)} ms a picture, its own work ${r.busy.toFixed(1).padStart(6)} (${r.n})`;
      console.log(`${name.padEnd(4)} ${set.padEnd(9)} held: ${t(still)}  ${still.draws} draws ${still.tris} triangles (${bodies.drawn} bodies of ${bodies.triangles}; ready after ${(made / 1000).toFixed(0)} s) | fighting: ${t(fight)}`);
    }
  } finally { await browser.close(); }
}
for (let k = 0; k < Number(rounds); k++) for (const g of games.split(',')) await one(...g.split('='));
console.log('\nabove the empty arena, the middle of the rounds');
const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1];
for (const g of games.split(',').map((x) => x.split('=')[0])) for (const s of sets.map((x) => x.split('=')[0])) {
  const at = (set, f) => mid(rows.filter((r) => r.name === g && r.set === set).map(f));
  const over = (f) => (at(s, f) - at('none', f)).toFixed(1);
  console.log(`${g} ${s}: drawing +${over((r) => r.still.ms - r.still.busy)} ms, own work held +${over((r) => r.still.busy)}, fighting +${over((r) => r.fight.busy)} ms; draws +${over((r) => r.still.draws)}, triangles +${over((r) => r.still.tris)}`);
}
console.log('== done');
