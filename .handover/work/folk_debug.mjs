// node folk.mjs <out dir> <port> <moon|lantern> <views: whole,back,bust,q34> <id> ... : people photographed in one session of the game (open world); 'player' photographs the investigator himself
import { mkdirSync, writeFileSync } from 'node:fs';
const [out, port, light, views, ...ids] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const pw = await import('/opt/node-tools/node_modules/playwright/index.js');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 576 } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /creature|figure|sheet|people/i.test(m.text()))) console.log(m.type(), m.text().slice(0, 700)); });
await page.route('**/models/modelSheet.ts*', async (route) => { const r = await route.fetch(); const body = (await r.text()).replace('SHEETS.making++;', 'SHEETS.making++; console.warn("creature begins " + target.texture.name + " " + new Error().stack.split("\\n").slice(2, 9).map((l) => l.trim().slice(0, 110)).join(" | "));'); await route.fulfill({ response: r, body }); });
const world = process.env.WORLD === '1';
await page.goto(`http://localhost:${port}/${world ? '?fresh&debug&models' : '?spawn=ghoul&debug&models'}`);
await page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab, null, { timeout: 240000 });
await page.waitForTimeout(world ? 8000 : 2500);
if (world) { await page.keyboard.press('Enter'); await page.waitForTimeout(1500); }
await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')));
const scale = Number(process.env.SCALE ?? '1');
await page.evaluate((scale) => {
  const g = window.game, c = g.ecs.c, cam = window.camera;
  window.settings.fxCap = 0; window.settings.resolution = scale;
  const original = cam.updateMatrixWorld.bind(cam);
  cam.updateMatrixWorld = (force) => { const v = window.__cam; if (v) { cam.position.set(...v.pos); if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); } cam.lookAt(...v.at); } original(force); };
  const me = c.transform.get(g.player.id);
  window.__me = { x: me.pos.x, y: me.pos.y, z: me.pos.z };
  for (const [id, m] of [...c.model]) if (id !== g.player.id && m.startsWith('creature:')) g.ecs.despawn(id);
}, scale);
await page.evaluate(() => window.fxlab.hold(true));
const moon = await page.evaluate(async () => { const { worldUniforms } = await import('/src/render/worldMaterial.ts'); const l = worldUniforms.uLightDir.value; return Math.atan2(l.x, l.z); });
page.setDefaultTimeout(60000);
const t0 = Date.now(); const say = (...a) => process.env.VERBOSE && console.log(((Date.now() - t0) / 1000).toFixed(1), ...a);
const V = { whole: [0.35, 2.5, 1.0, 0.95], q34: [0.9, 2.5, 1.1, 0.95], back: [Math.PI + 0.3, 2.5, 1.1, 0.95], bust: [0.3, 1.05, 1.55, 1.45], play: [Math.PI, 5.6, 2.2, 1.2], far: [0.2, 5.6, 1.7, 1.1] };
for (const id of ids) {
  try {
    const s = await page.evaluate(async ({ id, moon, light, world }) => {
      const g = window.game, c = g.ecs.c, me = window.__me;
      const [x, z] = world ? [me.x + 4, me.z + 5] : [-2, 4], yaw = moon - 0.45;
      const p = c.transform.get(g.player.id);
      if (id === 'player' || id === 'companion') { p.pos = { x, y: g.world.ground(x, z), z }; p.prev = { ...p.pos }; p.yaw = p.prevYaw = yaw; window.fxlab.skip(6); return { x, z, yaw }; }
      const e = g.ecs.spawn(); const pos = { x, y: g.world.ground(x, z), z };
      c.transform.set(e, { pos, prev: { ...pos }, yaw, prevYaw: yaw });
      c.body.set(e, { radius: 0.35, height: 1.8, aimHeight: 1.5, fixed: true });
      c.model.set(e, 'npc:' + id);
      const a = light === 'lantern' ? [2.0, 0.9] : [-14, 9];
      const right = [Math.cos(yaw), -Math.sin(yaw)];
      const [px, pz] = [x + Math.sin(yaw) * a[0] + right[0] * a[1], z + Math.cos(yaw) * a[0] + right[1] * a[1]];
      p.pos = { x: px, y: g.world.ground(px, pz), z: pz }; p.prev = { ...p.pos };
      window.__e = e;
      window.fxlab.skip(6);
      return { x, z, yaw };
    }, { id, moon, light, world });
    say('stood', id);
    for (const v of views.split(',')) {
      const [a, d, h, at] = V[v];
      await page.evaluate(({ x, z, a, d, h, at }) => { const y = window.game.world.ground(x, z); window.__cam = { pos: [x + Math.sin(a) * d, y + h, z + Math.cos(a) * d], at: [x, y + at, z], fov: 50 }; }, { x: s.x, z: s.z, a: s.yaw + a, d, h, at });
      await page.evaluate(() => window.fxlab.skip(0.3));
      await page.waitForTimeout(350);
for (let k = 0; k < 3; k++) { console.log(JSON.stringify(await page.evaluate(async () => { const m = await import('/src/render/models/modelSheet.ts'); const r = window.pipeline.renderer ?? window.renderer; const s = r && m.sheetsOf(r); return { making: m.SHEETS.making, stat: window.creatures?.models?.stats?.making, frame: r?.info.render.frame, stepped: s?.stepped, kept: s && [...s.kept].map(([key, k]) => [key, k.stands, k.copies.length]) }; }))); await page.waitForTimeout(1500); }
      await page.waitForTimeout(150);
      say('shot', v);
      const url = await page.evaluate(() => window.pipeline.shot().toDataURL('image/png'));
      writeFileSync(`${out}/${id}_${light}_${v}.png`, Buffer.from(url.split(',')[1], 'base64'));
    }
  } catch (e) { console.log('failed', id, String(e).slice(0, 400)); }
  await page.evaluate(() => { if (window.__e !== undefined) window.game.ecs.despawn(window.__e); window.__e = undefined; });
}
await browser.close();
