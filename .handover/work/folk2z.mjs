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
const world = process.env.WORLD === '1';
await page.goto(`http://localhost:${port}/${world ? '?fresh&debug&models' : '?spawn=ghoul&debug&models'}`);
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
await page.evaluate((k) => { window.__grown = k; window.fxlab.hold(true); }, Number(process.env.GROWN ?? '1'));
const moon = await page.evaluate(async () => { const { worldUniforms } = await import('/src/render/worldMaterial.ts'); const l = worldUniforms.uLightDir.value; return Math.atan2(l.x, l.z); });
page.setDefaultTimeout(60000);
const t0 = Date.now(); const say = (...a) => process.env.VERBOSE && console.log(((Date.now() - t0) / 1000).toFixed(1), ...a);
const V = { side: [Math.PI / 2 - 0.25, 1.6, 1.55, 1.4], sides: [Math.PI / 2 + 0.2, 2.5, 1.1, 0.95], whole: [0.35, 2.5, 1.0, 0.95], q34: [0.9, 2.5, 1.1, 0.95], back: [Math.PI + 0.3, 2.5, 1.1, 0.95], bust: [0.3, 1.05, 1.55, 1.45], play: [Math.PI, 5.6, 2.2, 1.2], far: [0.2, 5.6, 1.7, 1.1] };
for (const id of ids) {
  try {
    const s = await page.evaluate(async ({ id, moon, light, world }) => {
      const g = window.game, c = g.ecs.c, me = window.__me;
      const [x, z] = world ? [me.x + 4, me.z + 5] : [-2, 4], yaw = moon - 0.45;
      const p = c.transform.get(g.player.id);
      const off = (to) => { const k = light === 'lantern' ? [2.0, 0.9] : [-14, 9], r = [Math.cos(yaw), -Math.sin(yaw)]; to.x = x + Math.sin(yaw) * k[0] + r[0] * k[1]; to.z = z + Math.cos(yaw) * k[0] + r[1] * k[1]; to.y = g.world.ground(to.x, to.z); };
      if (id === 'companion') {
        const m = await import('/src/systems/coop.ts'); if (!g.coop) m.joinCompanion(g);
        window.fxlab.skip(6);
        const q = c.transform.get(g.coop.seat.id); off(p.pos); p.prev = { ...p.pos };
        q.pos = { x, y: g.world.ground(x, z), z }; q.prev = { ...q.pos }; q.yaw = q.prevYaw = yaw; window.fxlab.skip(4); return { x, z, yaw };
      }
      if (id === 'tallman') {
        { const k = await import('/src/systems/coop.ts'); if (g.coop) { k.leaveCompanion(g); window.fxlab.skip(30); } }
        const m = await import('/src/render/finaleMan.ts'); const man = m.tallMan(); man.root.position.set(x, g.world.ground(x, z), z); man.root.rotation.y = yaw; window.scene.add(man.root); { const q = (await import('/src/render/silhouetteCasters.ts')).castSilhouettes; window.__q = q; }
        man.root.updateMatrixWorld(true); const grown = Number(window.__grown ?? 1); for (let i = 0; i < 240; i++) man.writhe(3 + i / 60, grown); off(p.pos); p.prev = { ...p.pos }; window.fxlab.skip(6); window.__man = man; return { x, z, yaw };
      }
      if (id === 'player') { p.pos = { x, y: g.world.ground(x, z), z }; p.prev = { ...p.pos }; p.yaw = p.prevYaw = yaw; window.fxlab.skip(6); return { x, z, yaw }; }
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
    const TRY = {
      as: () => {
        const M = (window.__M = window.__man.skin.mesh.material); window.__keep = { ...M.uniforms }; window.__defs = { ...M.defines };
        window.__swap = (o) => { Object.assign(M.uniforms, window.__keep); for (const [k, f] of Object.entries(o)) { const v = window.__keep[k]?.value; const c = v?.clone ? v.clone() : v; M.uniforms[k] = { value: f(c) ?? c }; } };
        const say = {}; for (const [k, u] of Object.entries(M.uniforms)) { const v = u.value; say[k] = v?.isTexture ? 'tex ' + v.name : v?.toArray && v.toArray().length < 5 ? v.toArray().map((x) => +x.toFixed(3)) : typeof v === 'number' || typeof v === 'boolean' ? v : typeof v; } return { defs: Object.keys(M.defines), say };
      },
      noL: () => window.__swap({ uLShadow: (v) => void (v.x = 0) }),
      noM: () => window.__swap({ uShadow: (v) => void (v.x = 0) }),
      noLM: () => window.__swap({ uLShadow: (v) => void (v.x = 0), uShadow: (v) => void (v.x = 0) }),
      noCage: () => window.__swap({ uCage: (v) => void v.multiplyScalar(0) }),
      noCoat: () => window.__swap({ uCoatOn: () => 0 }),
      noTint: () => { window.__swap({}); delete window.__M.defines.FIGURE_TINT; window.__M.needsUpdate = true; },
      noForm: () => { window.__M.defines.FIGURE_TINT = ''; delete window.__M.defines.FIGURE_FORM; delete window.__M.defines.FORM_APART; window.__M.needsUpdate = true; },
      noGrowth: () => { Object.assign(window.__M.defines, window.__defs); window.__M.needsUpdate = true; const mine = window.__man.skin.mesh; window.__hid = []; window.__man.root.traverse((o) => { if (o.isMesh && o !== mine && o.visible) { o.visible = false; window.__hid.push(o.material?.defines ? Object.keys(o.material.defines).join(' ').slice(0, 80) : o.type); } }); return window.__hid; },
    };
    
    for (const t of Object.keys(TRY)) for (const v of views.split(',')) {
      const said = await page.evaluate(TRY[t]); if (said) console.log(t, JSON.stringify(said));
      const [a, d, h, at] = V[v];
      await page.evaluate(({ x, z, a, d, h, at }) => { const y = window.game.world.ground(x, z); window.__cam = { pos: [x + Math.sin(a) * d, y + h, z + Math.cos(a) * d], at: [x, y + at, z], fov: 50 }; }, { x: s.x, z: s.z, a: s.yaw + a, d, h, at });
      await page.evaluate(() => window.fxlab.skip(0.3));
      await page.evaluate(() => { const man = window.__man; if (!man) return; const grown = Number(window.__grown ?? 1); window.__t = window.__t ?? 7; for (let i = 0; i < 30; i++) man.writhe((window.__t += 1 / 60), grown); });
      await page.waitForTimeout(350);
      await page.waitForFunction(async () => { let m; try { m = await import('/src/render/models/modelSheet.ts'); } catch { return true; } const s = m.sheetsOf(window.pipeline.renderer); return ![...s.kept.values()].some((k) => k.stands === 'fetched' || k.stands === 'handed'); }, null, { timeout: 60000 });
      await page.waitForTimeout(150);
      say('shot', v);
      const url = await page.evaluate(() => window.pipeline.shot().toDataURL('image/png'));
      writeFileSync(`${out}/${id}_${t}_${v}.png`, Buffer.from(url.split(',')[1], 'base64'));
    }
  } catch (e) { console.log('failed', id, String(e).slice(0, 400)); }
  await page.evaluate(() => { if (window.__e !== undefined) window.game.ecs.despawn(window.__e); window.__e = undefined; if (window.__man) { window.scene.remove(window.__man.root); window.__man = undefined; } });
}
await browser.close();
