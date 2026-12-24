/**
 * What is seen through each gate (2026-12-24; docs/PORTALS.md): the picture of the land a gate opens onto, taken in the running game from behind its
 * twin's veil and looking out the way one comes through, with how far off everything in it is. tools/gates/finish_views.py makes of these the files the
 * veils show (public/gates). Needs Playwright (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`); a gate takes about half a minute.
 *
 *   node tools/gates/capture_views.mjs <raw dir> [--url u] [--phase 0.42] [--part 0/3] [--quick] <gate id> ... | all
 *
 * A gate is named by its own id: `<id>.png` is what is seen through it, of the land about its twin. The eye stands `BACK` metres behind the twin's veil, `UP`
 * over its foot, and nothing nearer than the veil is drawn; the twin's own frame and veil, the investigator, foes and people are kept out of the picture. The upper part of
 * the file is the colour, its square root (the dark keeps its steps), graded as the realm is and with its mist but not dithered nor held to the palette; the
 * lower part is BACK over the distance along the look (white at the veil, black at the sky), 16 bits in red and green.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, openGame, PAGE_FLAGS, pageOptions, settle } from '../shot_page.mjs';

export const [BACK, UP, FOV, WIDE, TALL] = [2.5, 1.9, 100, 1152, 768];

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: capture_views.mjs <raw dir> <gate id> ... | all');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(['--url', '--phase', '--part', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.filter((a, i) => i > 0 && !a.startsWith('--') && !taken.has(i));
const [part, parts] = flag('--part', '0/1').split('/').map(Number);
const phase = Number(flag('--phase', '0.42'));
mkdirSync(out, { recursive: true });

const page0 = pageOptions(args);
const { browser, page } = await openGame(flag('--url', 'http://127.0.0.1:5173'), { ...page0, errors: true });
await page.evaluate(async ({ phase, WIDE, TALL, FOV, BACK }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  const { CLOCK, SIM, RENDER } = await import('/src/data/tuning.ts');
  Object.assign(window.settings, { fxCap: 0, resolution: 2, relief: 0 });
  Object.assign(RENDER, { width: WIDE / 2, height: TALL / 2 });
  setInterval(() => {
    const g = window.game;
    if (!g.overworld) return;
    const need = (phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    Object.assign(g.overworld.weather ?? {}, { kind: 'clear', want: 'clear', amount: 0 });
  }, 100);
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  const cam = window.camera;
  const original = cam.updateMatrixWorld.bind(cam);
  const where = cam.getWorldPosition.bind(cam);
  cam.getWorldPosition = (t) => { const v = window.__cam; return v ? t.set(...v.pos) : where(t); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== FOV || cam.near !== BACK) { Object.assign(cam, { fov: FOV, near: BACK, aspect: WIDE / TALL }); cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
      worldUniforms.uLanternColor.value.set(0, 0, 0);
      const u = window.pipeline.post.uniforms;
      u.uQuantize.value = 0;
      u.uDither.value = 0;
      u.uGamma.value = 0.5;
      for (const o of window.scene.children) if (Math.hypot(o.position.x - v.gate[0], o.position.z - v.gate[1]) < 0.3) o.visible = false;
    }
    original(force);
  };
}, { phase, WIDE, TALL, FOV, BACK });

const list = await page.evaluate(async (wants) => {
  const { worldLayout } = await import('/src/world/placements.ts');
  const { yawOfDir } = await import('/src/world/worldMap.ts');
  const all = worldLayout().gates;
  return all.filter((g) => wants.includes('all') || wants.includes(g.id)).map((g) => {
    const t = all.find((q) => q.id === g.to);
    return { id: g.id, to: t.id, x: t.x, y: t.y, z: t.z, yaw: yawOfDir(t.face) };
  });
}, wants);

for (const t of list.filter((_, i) => i % parts === part)) {
  const [fx, fz] = [Math.sin(t.yaw), Math.cos(t.yaw)];
  await blind(page, true);
  await page.evaluate(async ({ t, fx, fz, BACK, UP }) => {
    const g = window.game;
    window.__cam = null;
    const { teleport } = await import('/src/systems/checkpoints.ts');
    g.player.gatePass = null;
    teleport(g, { x: t.x - fx * 5, z: t.z - fz * 5, yaw: t.yaw + Math.PI });
    g.ecs.c.health.get(g.player.id).immortal = true;
    window.world.update(t.x + fx * 20, t.z + fz * 20, 300000);
    window.__cam = { pos: [t.x - fx * BACK, t.y + UP, t.z - fz * BACK], at: [t.x + fx * 10, t.y + UP, t.z + fz * 10], gate: [t.x, t.z] };
  }, { t, fx, fz, BACK, UP });
  await settle(page, page0.settle);
  await page.evaluate(() => { for (const id of [...window.game.ecs.c.brain.keys(), ...(window.game.ecs.c.npc?.keys() ?? [])]) if (id !== window.game.player.id) window.game.ecs.c.transform.get(id).pos.y -= 500; });
  await page.waitForTimeout(400);
  const url = await page.evaluate(async ({ BACK }) => {
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    return (await import('/tools/gates/viewSheet.ts')).viewSheet(window.pipeline, window.camera, BACK);
  }, { BACK });
  writeFileSync(`${out}/${t.id}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${out}/${t.id}.png`);
}
await browser.close();
