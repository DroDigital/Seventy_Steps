/**
 * Photographs the gates between the realms, from the game itself (2026-12-24: the portals made anew; docs/PORTALS.md).
 * Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/store_shots.mjs) and the dev server running
 * (`npm run dev`).
 *
 *   node tools/gate_shots.mjs <out dir> [--views far,front,near,side,back,p:a:c:h:ta:tc:th] [--url http://127.0.0.1:5173] [--phase 0.42]
 *        [--bright 0.2] [--gain 1] [--frames 1 --gap 700] [--flare in|out] [--info stats.jsonl] [--quick | --near 1 --settle 2] <gate id | frame> ... | all | frames
 *
 * A gate is named by its id (`hub_antarctic`) or by its frame (`antarctic`: the first gate that wears it); `frames` is one gate
 * for each frame, `all` all of them. The views are metres `a` out from the veil on the side it faces, `c` to the right of one who
 * looks at it, `h` over its foot: `far` asleep, `front` as one comes to it, `near` before it awake, `side` past a jamb, `back` from
 * behind, `p:a:c:h:ta:tc:th` an eye and what it looks at. The investigator stands beside the eye, out of the picture, so the gate
 * is as awake as it is for one who stands there. `--flare in` photographs it as one steps in (its walk half gone), `out` as one has
 * just come through. The night is held at `--phase` under a clear sky. `--bright` and `--gain` are to read form by, never how it looks.
 */

import { appendFileSync, mkdirSync } from 'node:fs';
import { blind, frameInfo, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: gate_shots.mjs <out dir> [--views a,b] [--url u] <gate id | frame> ... | all | frames');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const views = flag('--views', 'front').split(',');
const base = flag('--url', 'http://127.0.0.1:5173');
const [bright, gain, phase] = [Number(flag('--bright', '0')), Number(flag('--gain', '1')), Number(flag('--phase', '0.42'))];
const [frames, gap, flare, info] = [Number(flag('--frames', '1')), Number(flag('--gap', '700')), flag('--flare', ''), flag('--info', '')];
const page0 = pageOptions(args);
const taken = new Set(['--views', '--url', '--bright', '--gain', '--phase', '--frames', '--gap', '--flare', '--info', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const wants = args.slice(1).filter((a) => !a.startsWith('--') && !taken.has(a));
mkdirSync(out, { recursive: true });

const VIEWS = {
  far: [22, 5, 2.0, 0, 0, 2.6],
  front: [8.5, 2.2, 1.9, 0, 0, 2.7],
  near: [4.6, -0.9, 1.75, 0, 0, 2.15],
  side: [4.2, 4.6, 1.8, 0, 0, 2.4],
  back: [-8, 2.4, 1.9, 0, 0, 2.7],
};

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ bright, phase }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  setInterval(() => { // the night held at the hour asked, and the sky clear
    const g = window.game;
    if (!g.overworld) return;
    const need = (phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    Object.assign(g.overworld.weather ?? {}, { kind: 'clear', want: 'clear', amount: 0 });
  }, 100);
  const picture = window.pipeline.renderer.domElement; // the HUD and its cards out of the picture
  const bare = document.createElement('style');
  picture.dataset.picture = '';
  bare.textContent = 'body > *:not([data-picture]):not(:has([data-picture])) { visibility: hidden !important }';
  document.head.append(bare);
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  const cam = window.camera;
  const original = cam.updateMatrixWorld.bind(cam);
  const where = cam.getWorldPosition.bind(cam);
  cam.getWorldPosition = (t) => { const v = window.__cam; return v ? t.set(...v.pos) : where(t); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== (v.fov ?? 62)) { cam.fov = v.fov ?? 62; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
    if (bright) worldUniforms.uAmbient.value.addScalar(bright);
    original(force);
  };
}, { bright, phase });

const list = await page.evaluate(async (wants) => {
  const { worldLayout } = await import('/src/world/placements.ts');
  const { GATE_FRAME } = await import('/src/data/gateFrames.ts');
  const { yawOfDir } = await import('/src/world/worldMap.ts');
  const seen = new Set();
  return worldLayout().gates.filter((g) => {
    const theme = GATE_FRAME[g.id];
    const first = !seen.has(theme);
    seen.add(theme);
    return wants.includes('all') || wants.includes(g.id) || (first && (wants.includes('frames') || wants.includes(theme)));
  }).map((g) => ({ id: g.id, theme: GATE_FRAME[g.id], x: g.x, y: g.y, z: g.z, yaw: yawOfDir(g.face) }));
}, wants);
if (!list.length) console.log('no gate matches', wants.join(' '));

for (const t of list) {
  const [fx, fz] = [Math.sin(t.yaw), Math.cos(t.yaw)];
  const at = (a, c) => [t.x + fx * a + fz * c, t.z + fz * a - fx * c];
  for (const view of views) {
    const v = view.startsWith('p:') ? view.slice(2).split(':').map(Number) : VIEWS[view];
    if (!v) { console.log('no such view', view); continue; }
    await blind(page, true);
    await page.evaluate(async ({ eye, look, me, y, h, th, yaw }) => {
      const g = window.game;
      window.__cam = null;
      const { teleport } = await import('/src/systems/checkpoints.ts');
      g.player.gatePass = null;
      teleport(g, { x: me[0], z: me[1], yaw });
      g.ecs.c.health.get(g.player.id).immortal = true;
      window.world.update(eye[0], eye[1], 300000);
      window.__cam = { pos: [eye[0], Math.max(g.world.ground(eye[0], eye[1]) + 0.4, y + h), eye[1]], at: [look[0], y + th, look[1]], fov: 62 };
    }, { eye: at(v[0], v[1]), look: at(v[3], v[4]), me: at(v[0] + Math.sign(v[0] || 1) * 1.2, v[1] + 1), y: t.y, h: v[2], th: v[5], yaw: t.yaw + Math.PI });
    await settle(page, page0.settle, gain);
    if (flare) {
      await page.evaluate(async ({ id, flare }) => {
        const g = window.game;
        if (flare === 'in') g.events.emit('GateEntering', { gate: id, x: 0, z: 0, frames: 72 });
        else g.events.emit('Travelled', { via: 'gate', to: id, name: id });
        await new Promise((res) => setTimeout(res, 350));
      }, { id: t.id, flare });
    }
    for (let k = 0; k < frames; k++) {
      if (k) await page.waitForTimeout(gap);
      const file = `${out}/${t.theme}-${t.id}-${view.replace(/[^\w.-]+/g, '_')}${flare ? `-${flare}` : ''}${frames > 1 ? `-${k}` : ''}.png`;
      await page.screenshot({ path: file, timeout: 180_000 });
      console.log(file);
    }
    if (info) appendFileSync(info, JSON.stringify({ gate: t.id, view, ...(await frameInfo(page)) }) + '\n');
  }
}
await browser.close();
