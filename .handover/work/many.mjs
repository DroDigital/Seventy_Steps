// node many.mjs <out dir> <port> <moon|lantern> <arena|world> <views, e.g. front,q34,back> <id[:variant[:phase]]> ... : many creatures photographed in one session of the game
import { mkdirSync, writeFileSync } from 'node:fs';
const [out, port, light, where, views, ...ids] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const pw = await import('/opt/node-tools/node_modules/playwright/index.js');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 576 } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
page.on('console', (m) => { if ((m.type() === 'warning' && m.text().startsWith('creature')) || (m.type() === 'error' && m.text().includes('Shader'))) console.log(m.text().slice(0, 900)); });
const world = where === 'world';
const first = ids[0].split(':')[0];
await page.goto(`http://localhost:${port}/${world ? '?fresh&debug&models' : `?spawn=${first}&debug&models`}`);
await page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab, null, { timeout: 240000 });
await page.waitForTimeout(world ? 8000 : 2500);
if (world) { await page.keyboard.press('Enter'); await page.waitForTimeout(1500); }
await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')));
const scale = Number(process.env.SCALE ?? '1.6');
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
const V = { front: 0, q34: Math.PI / 4, left: Math.PI / 2, back: Math.PI, right: -Math.PI / 2, q34b: -Math.PI * 0.75 };
for (const spec of ids) {
  const [id, variant, phase] = spec.split(':');
  try {
    const s = await page.evaluate(async ({ id, variant, phase, world, moon, light }) => {
      const { spawnCreature } = await import('/src/systems/creatures.ts');
      const { loadedModel } = await import('/src/render/models/modelLoad.ts');
      const { assetAt } = await import('/src/data/modelAssets.ts');
      const { getEntity } = await import('/src/data/registry.ts');
      const g = window.game, c = g.ecs.c, me = window.__me;
      const [x, z] = world ? [me.x + 4, me.z + 5] : [-2, 4];
      const yaw = moon - 0.45;
      const e = spawnCreature(g, id, { x, y: g.world.ground(x, z), z, yaw }, variant || undefined);
      const br = c.brain.get(e);
      const flies = br && (br.hover ?? br.def.params.hover) > 0;
      window.__br ??= c.brain.get.bind(c.brain); const mindOf = window.__br;
      c.brain.delete(e);
      c.brain.get = (i) => mindOf(i) ?? (flies && i === e ? br : undefined);
      const h = c.health.get(e); if (h) h.hp = h.max = 1e9;
      window.fxlab.skip(6);
      if (phase) Object.assign(c.fight.get(e), { phase: Number(phase), phasedAt: undefined });
      const def = br?.def ?? getEntity(id);
      const model = loadedModel(assetAt(def, Number(phase ?? 0)) ?? id) ?? loadedModel(def.model.asset);
      const t = c.transform.get(e); t.pos = { x, y: g.world.ground(x, z), z }; t.prev = { ...t.pos }; t.yaw = t.prevYaw = yaw;
      const m = c.mover.get(e); if (m) [m.face, m.vx, m.vz] = [yaw, 0, 0];
      const b = c.body.get(e); if (b) { b.vel = { x: 0, y: 0, z: 0 }; if (b.post !== undefined) b.post = yaw; }
      const act = c.actor.get(e); if (act?.move) [act.move, act.frame, act.hitstop] = [null, 0, 0];
      const p = c.transform.get(g.player.id);
      const a = light === 'lantern' ? [Math.max(2.6, (model?.radius ?? 0.5) + 2), 0.8] : [-14, 9];
      const right = [Math.cos(yaw), -Math.sin(yaw)];
      const [px, pz] = [x + Math.sin(yaw) * a[0] + right[0] * a[1], z + Math.cos(yaw) * a[0] + right[1] * a[1]];
      p.pos = { x: px, y: g.world.ground(px, pz), z: pz }; p.prev = { ...p.pos };
      window.__e = e;
      const scaleOf = model ? (def.bodyHeight ?? model.height) / model.height : 1;
      const wide = model ? Math.max(model.box[3] - model.box[0], model.box[5] - model.box[2]) * scaleOf : 1;
      const tall = model ? (model.box[4] - Math.min(0, model.box[1])) * scaleOf : 2;
      return { x, z, yaw, tall, wide, asset: model?.id };
    }, { id, variant, phase, world, moon, light });
    const size = Math.max(s.tall, s.wide * 0.62);
    const d = Math.max(1.6, size * 1.35);
    for (const v of views.split(',')) {
      await page.evaluate(({ x, z, a, d, tall }) => { const y = window.game.world.ground(x, z); window.__cam = { pos: [x + Math.sin(a) * d, y + tall * 0.62 + 0.15, z + Math.cos(a) * d], at: [x, y + tall * 0.48, z], fov: 50 }; }, { x: s.x, z: s.z, a: s.yaw + V[v], d, tall: s.tall });
      await page.evaluate(() => window.fxlab.skip(0.3));
      await page.waitForTimeout(350);
      await page.waitForFunction(() => !(window.creatures.models.stats.making > 0), null, { timeout: 60000 });
      await page.waitForTimeout(120);
      const url = await page.evaluate(() => window.pipeline.shot().toDataURL('image/png'));
      writeFileSync(`${out}/${spec.replaceAll(':', '-')}_${light}_${v}.png`, Buffer.from(url.split(',')[1], 'base64'));
    }
    if (process.env.VERBOSE) console.log(spec, JSON.stringify(s));
  } catch (e) { console.log('failed', spec, String(e).slice(0, 300)); }
  await page.evaluate(() => { if (window.__e !== undefined) window.game.ecs.despawn(window.__e); window.__e = undefined; });
}
await browser.close();
