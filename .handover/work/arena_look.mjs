import { readFileSync } from 'node:fs';
const pw = await import('/opt/node-tools/node_modules/playwright/index.js');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto('http://localhost:5177/?spawn=zoog&debug&models');
await page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab && window.pipeline, null, { timeout: 100000 });
await page.waitForTimeout(3000);
console.log(JSON.stringify(await page.evaluate(async () => {
  const g = window.game, c = g.ecs.c, cam = window.camera;
  window.settings.fxCap = 0; window.settings.resolution = 1.6;
  const me = c.transform.get(g.player.id);
  for (const [id, m] of [...c.model]) if (id !== g.player.id && m.startsWith('creature:')) g.ecs.despawn(id);
  const original = cam.updateMatrixWorld.bind(cam);
  cam.updateMatrixWorld = (force) => { const v = window.__cam; if (v) { cam.position.set(...v.pos); cam.lookAt(...v.at); } original(force); };
  window.__cam = { pos: [me.pos.x, me.pos.y + 2.6, me.pos.z - 4.5], at: [me.pos.x, me.pos.y + 0.9, me.pos.z + 3] };
  const { spawnCreature } = await import('/src/systems/creatures.ts');
  const ids = ['elder_thing', 'gnoph_keh', 'yithian', 'serpent_man'];
  window.__mine = [];
  for (let k = 0; k < 12; k++) {
    const x = me.pos.x + ((k % 4) - 1.5) * 2.1, z = me.pos.z + 1.5 + Math.floor(k / 4) * 2.4;
    window.__mine.push(spawnCreature(g, ids[k % 4], { x, y: g.world.ground(x, z), z, yaw: Math.PI }));
  }
  await new Promise((r) => setTimeout(r, 400));
  window.fxlab.hold(true);
  await new Promise((r) => setTimeout(r, 9000));
  const i = window.pipeline.renderer.info;
  const out = { ids: window.__mine, alive: window.__mine.filter((id) => c.transform.has(id)).length, auto: i.autoReset, calls: [], stats: window.creatures?.models?.stats };
  for (let k = 0; k < 6; k++) { out.calls.push([i.render.calls, i.render.triangles]); await new Promise((r) => setTimeout(r, 300)); }
  return out;
})));
await page.screenshot({ path: '/tmp/claude-0/s/094454384426/scratchpad/shots/arena_look.png' });
await browser.close();
