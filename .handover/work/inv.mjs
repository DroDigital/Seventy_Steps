// node inv.mjs <out dir> <port> <arena|world> <views> [companion]: the investigator (or the companion's figure beside him) in the game, by his own lantern and with it out
import { mkdirSync, writeFileSync } from 'node:fs';
const [out, port, where, views, who = 'player'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const pw = await import('/opt/node-tools/node_modules/playwright/index.js');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 576 } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /creature|figure|sheet|people|shader|THREE/i.test(m.text()))) console.log(m.type(), m.text().slice(0, 900)); });
const world = where === 'world';
await page.goto(`http://localhost:${port}/${world ? '?fresh&debug' : '?spawn=ghoul&debug'}`);
await page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab, null, { timeout: 240000 });
await page.waitForTimeout(world ? 8000 : 2500);
if (world) { await page.keyboard.press('Enter'); await page.waitForTimeout(1500); }
await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')));
await page.evaluate(async ({ scale, who }) => {
  const g = window.game, c = g.ecs.c, cam = window.camera;
  window.settings.fxCap = 0; window.settings.resolution = scale;
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  const original = cam.updateMatrixWorld.bind(cam);
  cam.updateMatrixWorld = (force) => { const v = window.__cam; if (v) { cam.position.set(...v.pos); if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); } cam.lookAt(...v.at); } if (window.__dark) worldUniforms.uLanternColor.value.setScalar(0); original(force); };
  for (const [id, m] of [...c.model]) if (id !== g.player.id && m.startsWith('creature:')) g.ecs.despawn(id);
  if (who === 'companion') { const { companionFigure } = await import('/src/render/companionFigure.ts'); const { pose } = await import('/src/render/poses.ts'); const f = companionFigure(); window.__other = f; window.scene.add(f.root); const t = c.transform.get(g.player.id); f.root.position.set(t.pos.x - Math.cos(t.yaw) * 1.1, t.pos.y, t.pos.z + Math.sin(t.yaw) * 1.1); f.root.rotation.y = t.yaw; pose(f, { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, flinch: 0, rollYaw: 0, time: 0.5, weapon: g.player.weapon }); }
}, { scale: Number(process.env.SCALE ?? '1.6'), who });
await page.evaluate(() => { window.fxlab.hold(true); window.fxlab.skip(6); });
await page.waitForTimeout(500);
const V = { front: [0, 2.6, 1.1, 0.95], q34: [0.7, 2.6, 1.2, 0.95], side: [Math.PI / 2, 2.6, 1.1, 0.95], back: [Math.PI, 2.6, 1.4, 0.95], q34b: [Math.PI - 0.6, 2.6, 1.3, 0.95], bust: [0.35, 1.15, 1.6, 1.45], nape: [Math.PI - 0.35, 1.5, 1.75, 1.2], play: null };
for (const dark of [false, true]) for (const v of views.split(',')) {
  await page.evaluate(({ v, dark }) => {
    const g = window.game, t = g.ecs.c.transform.get(g.player.id);
    window.__dark = dark;
    window.__cam = v && { pos: [t.pos.x + Math.sin(t.yaw + v[0]) * v[1], t.pos.y + v[2], t.pos.z + Math.cos(t.yaw + v[0]) * v[1]], at: [t.pos.x, t.pos.y + v[3], t.pos.z], fov: 48 };
    window.fxlab.skip(0.1);
  }, { v: V[v], dark });
  await page.waitForTimeout(500);
  await page.waitForFunction(async () => { let m; try { m = await import('/src/render/models/modelSheet.ts'); } catch { return true; } const s = m.sheetsOf(window.pipeline.renderer); return ![...s.kept.values()].some((k) => k.stands === 'fetched' || k.stands === 'handed'); }, null, { timeout: 60000 });
  await page.waitForTimeout(200);
  const url = await page.evaluate(() => window.pipeline.shot().toDataURL('image/png'));
  writeFileSync(`${out}/${who}_${where}_${dark ? 'moon' : 'lamp'}_${v}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
