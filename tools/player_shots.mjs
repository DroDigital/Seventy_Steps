/**
 * Photographs the investigator from the game itself (docs/PLAYER.md): the turnaround in the real renderer, beside the people he stands among, and a clip's
 * frames. Needs Playwright with a Chromium (not a dependency of the game: `PLAYWRIGHT_MODULE` and `CHROMIUM` point at yours, as in tools/boss_shots.mjs)
 * and the dev server running (`npm run dev`).
 *
 *   node tools/player_shots.mjs <out dir> turn [--weapon axe] [--drawn]
 *   node tools/player_shots.mjs <out dir> npcs [--npcs peaslee,morgan,gilman,zadok]
 *   node tools/player_shots.mjs <out dir> clip <move>[,<move>...] [--frames 0,6,12] [--views side,front] [--weapon cane] [--guard]
 *       (a grip on him, docs/PLAYER.md "Held", is `held.<style>`, its frames counted from when he is caught: [--lift 0.6] [--wrench 1] [--hurt 3])
 *   node tools/player_shots.mjs <out dir> gait [--speed 4.2] [--cycles 1] [--shots 8] [--views side] [--weapon cane] [--guard]   (a figure of his own striding at that speed, from the stride clock)
 *   node tools/player_shots.mjs <out dir> kneel [--downs 1,0.6,0.3,0] [--views side] [--weapon razor]   (before an Elder Sign: how far down he is, from 1 to 0 as he gets up)
 *
 * The arena (`?arena&debug`) holds the picture still; the camera is the script's own, over the game's. Pictures are the middle 640 x 720 of the frame.
 */

import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
const mode = args[1];
if (!out || !['turn', 'npcs', 'clip', 'gait', 'kneel'].includes(mode)) throw new Error('usage: player_shots.mjs <out dir> turn|npcs|clip|gait|kneel ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const weapon = flag('--weapon', 'cane');
const drawn = args.includes('--drawn');
const npcs = flag('--npcs', 'peaslee,morgan,gilman,zadok').split(',');
const bright = Number(flag('--bright', '0.12'));
mkdirSync(out, { recursive: true });

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
await page.goto(`${base}/?arena&debug`);
await page.waitForFunction(() => window.game && window.camera && window.scene, null, { timeout: 180000 });
await page.waitForTimeout(5000);
await page.keyboard.press('h'); // the debug panel away
await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden'))); // and the HUD
await page.evaluate(async ({ bright, weapon }) => {
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  const cam = window.camera;
  const original = cam.updateMatrixWorld.bind(cam);
  // the sky, the far silhouettes and the mist find the eye by the camera's world position: the script's eye, not the game's (2026-11-29: the sky's dome
  // stood thirty metres under a raised eye, and the half of it below its horizon showed as a dark slab over the land)
  const where = cam.getWorldPosition.bind(cam);
  cam.getWorldPosition = (t) => { const v = window.__camFn ? window.__camFn() : window.__cam; return v ? t.set(...v.pos) : where(t); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__camFn ? window.__camFn() : window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== (v.fov ?? 60)) { cam.fov = v.fov ?? 60; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
    if (bright) worldUniforms.uAmbient.value.addScalar(bright);
    original(force);
  };
  window.settings.fxCap = 0;
  const { equip } = await import('/src/systems/arms.ts').catch(() => ({}));
  void equip; void weapon;
}, { bright, weapon });

const stage = await page.evaluate(() => {
  const t = window.game.ecs.c.transform.get(window.game.player.id);
  return { x: t.pos.x, y: t.pos.y, z: t.pos.z, yaw: t.yaw };
});

/** The camera round the point (x, z) at `yaw` from the figure's front, `d` metres off, looking at height `h`, the lens `fov` degrees. */
async function look(yawOff, d, h, fov, centre = 0, follow = false) {
  await page.evaluate(({ s, yawOff, d, h, fov, centre, follow }) => {
    const ay = s.yaw + yawOff;
    const [rx, rz] = [-Math.cos(s.yaw), Math.sin(s.yaw)]; // his right
    const here = follow ? window.game.ecs.c.transform.get(window.game.player.id).pos : s;
    const cx = here.x + rx * centre;
    const cz = here.z + rz * centre;
    window.__cam = { pos: [cx + Math.sin(ay) * d, s.y + h + 0.25, cz + Math.cos(ay) * d], at: [cx, s.y + h, cz], fov };
  }, { s: stage, yawOff, d, h, fov, centre, follow });
  await page.waitForTimeout(900);
}

const shot = (name, wide = false) => page.screenshot({ path: `${out}/${name}.png`, ...(wide ? {} : { clip: { x: 320, y: 0, width: 640, height: 720 } }) });
const VIEWS = { front: 0, q34: Math.PI / 4, side: Math.PI / 2, back: Math.PI, q34b: -Math.PI / 4 };

if (mode === 'turn') {
  for (const [name, a] of Object.entries(VIEWS)) {
    await look(a, 4.4, 0.92, 30);
    await shot(`turn_${name}`);
  }
}

if (mode === 'npcs') {
  await page.evaluate(async ({ stage, npcs }) => {
    const { buildFigure } = await import('/src/render/figures.ts');
    const { pose } = await import('/src/render/poses.ts');
    const [rx, rz] = [-Math.cos(stage.yaw), Math.sin(stage.yaw)];
    window.__lineup = [];
    const spots = npcs.length <= 2 ? [-1.1, 1.1] : [-1.2, 1.2, -2.4, 2.4];
    npcs.forEach((id, i) => {
      const f = buildFigure(`npc:${id}`);
      const o = spots[i];
      f.root.position.set(stage.x + rx * o, stage.y, stage.z + rz * o);
      f.root.rotation.y = stage.yaw;
      pose(f, { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, flinch: 0, rollYaw: 0, time: 0.5 + i });
      window.scene.add(f.root);
      window.__lineup.push(f);
    });
  }, { stage, npcs });
  await look(0.12, 6.4, 0.9, 36);
  await shot('npcs_front', true);
  await look(Math.PI / 2 + 0.2, 6.4, 0.9, 36);
  await shot('npcs_side', true);
}

if (mode === 'clip') for (const name of args[2].split(',')) { // one or several moves, the page loaded once
  const [move, style] = name.startsWith('held.') ? name.split('.') : [name];
  const held = style && { style, lift: Number(flag('--lift', '0')), wrench: Number(flag('--wrench', '0')), hurt: Number(flag('--hurt', '1000')) };
  const views = flag('--views', 'q34,side').split(',');
  const frames = flag('--frames', '').split(',').filter(Boolean).map(Number);
  const guard = args.includes('--guard');
  const info = await page.evaluate(async ({ move, weapon, drawn, guard, held }) => {
    const g = window.game;
    const { stepAt } = await import('/src/systems/travel.ts');
    const { playerClip } = await import('/src/render/playerClips.ts');
    window.__stepAt = stepAt;
    g.player.held = held && { pose: { ...held, t: 0 } };
    const { equip } = await import('/src/systems/arms.ts');
    const { startMove } = await import('/src/systems/actions.ts');
    if (weapon !== 'cane') g.player.arms.push(weapon), (g.player.reinforced[weapon] ??= 0);
    equip(g, weapon);
    window.fxlab.hold(true);
    window.settings.shake = 0;
    const a = g.ecs.c.actor.get(g.player.id);
    startMove(a, move);
    const tr = g.ecs.c.transform.get(g.player.id);
    if (a.dir) (a.dir.x = Math.sin(tr.yaw), a.dir.z = Math.cos(tr.yaw)); // a roll goes the way he faces, as its clip is made (else actorViews turns it by rollYaw)
    if (guard) a.guard = true;
    return { frames: (held ? playerClip(`held.${held.style}`)?.frames : a.moves[move]?.frames) ?? null, weapon: g.player.weapon };
  }, { move, weapon, drawn, guard, held });
  if (!info.frames) throw new Error(`no move ${name} with ${weapon}`);
  await page.waitForTimeout(600); // a frame drawn, so the pose crossfade (poseBlend.ts) has its start...
  await page.evaluate(() => window.fxlab.skip(0.14)); // ...and the held clock a little on, so it has run its course
  const list = frames.length ? frames : Array.from({ length: 9 }, (_, i) => Math.round((i * (info.frames - 1)) / 8));
  for (const v of views) {
    for (const f of list) {
      await page.evaluate(({ f, move, stage, held }) => { // the held game moves nothing, so the root's travel (the move's motion window) is laid by hand
        const g = window.game;
        const a = g.ecs.c.actor.get(g.player.id);
        const tr = g.ecs.c.transform.get(g.player.id);
        a.move = move;
        a.frame = f;
        a.hitstop = 99999; // the frame is drawn as it is, with no share of the next
        const mo = a.moves[move].motion;
        const d = mo ? (mo.dir === 'back' ? -1 : 1) * Array.from({ length: f }, (_, i) => window.__stepAt(mo, i)).reduce((s, x) => s + x, 0) : 0;
        g.player.held = held && { pose: { ...held, t: f } };
        const place = () => {
          tr.pos.x = tr.prev.x = stage.x + Math.sin(stage.yaw) * d;
          tr.pos.z = tr.prev.z = stage.z + Math.cos(stage.yaw) * d;
          [a.move, a.frame] = [move, f];
        };
        place();
        // The pose blend (render/poseBlend.ts, round 116) eases each change of frame that goes back, and a move begun, over its own clock, which a held
        // game never moves on: the clock is stepped past it (the frame held by the hitstop), so no picture carries what is left of the last one.
        window.fxlab.skip(0.26);
        place();
      }, { f, move, stage, held });
      await look(VIEWS[v], 4.4, 0.92 + (held?.lift ?? 0), 30, 0, true); // (as high as he is held)
      await shot(`${name}_${weapon}_${v}_${String(f).padStart(3, '0')}`);
    }
  }
}

if (mode === 'gait' || mode === 'kneel') {
  const speed = Number(flag('--speed', '4.2'));
  const cycles = Number(flag('--cycles', '1'));
  const downs = mode === 'kneel' ? flag('--downs', '1,0.8,0.6,0.4,0.2,0').split(',').map(Number) : null;
  const shots = downs?.length ?? Number(flag('--shots', '8'));
  const views = flag('--views', 'side').split(',');
  const guard = args.includes('--guard');
  await page.evaluate(async ({ stage, weapon }) => {
    const { buildFigure } = await import('/src/render/figures.ts');
    const f = buildFigure('player');
    f.root.rotation.y = stage.yaw;
    window.scene.add(f.root);
    window.__walker = f;
    const back = 11; // behind the real one, and the lens before him still short of that one
    window.__walk = { x: stage.x - Math.sin(stage.yaw) * back, z: stage.z - Math.cos(stage.yaw) * back, y: stage.y, yaw: stage.yaw, weapon };
    for (const [id, m] of Object.entries(f.arms ?? {})) m.visible = id === weapon;
    window.__camFn = () => {
      const w = window.__walk;
      const v = window.__view ?? { yaw: Math.PI / 2, d: 4.4 };
      const ay = w.yaw + v.yaw;
      const c = { x: w.x + Math.sin(w.yaw) * w.ahead, z: w.z + Math.cos(w.yaw) * w.ahead };
      return { pos: [c.x + Math.sin(ay) * v.d, w.y + 1.17, c.z + Math.cos(ay) * v.d], at: [c.x, w.y + 0.92, c.z], fov: 30 };
    };
    window.__walk.ahead = 0;
  }, { stage, weapon });
  for (const v of views) {
    await page.evaluate((a) => (window.__view = { yaw: a, d: 4.4 }), VIEWS[v]);
    for (let k = 0; k < shots; k++) {
      await page.evaluate(async ({ k, shots, speed, cycles, guard, down }) => {
        const { pose } = await import('/src/render/poses.ts');
        const { cadence } = await import('/src/render/stridePhase.ts');
        const { BEARING } = await import('/src/render/playerBearing.ts');
        const { createPlayerCloth } = await import('/src/render/playerCloth.ts');
        const f = window.__walker;
        const w = window.__walk;
        const t = down === null ? (k / shots) * cycles / cadence(speed) : 0; // seconds into the walk
        const at = (s) => {
          if (down !== null) { // (getting up, as quickly as he does)
            f.root.position.set(w.x, w.y, w.z);
            pose(f, { move: null, def: undefined, frame: 0, speed: 0, stride: 1.1, guard: false, flinch: 0, rollYaw: 0, time: 9 + s, kneel: Math.min(1, down - s / BEARING.kneel.up), weapon: w.weapon });
            f.root.updateMatrixWorld(true);
            return;
          }
          f.root.position.set(w.x + Math.sin(w.yaw) * speed * s, w.y, w.z + Math.cos(w.yaw) * speed * s);
          pose(f, { move: null, def: undefined, frame: 0, speed, stride: 2 * Math.PI * cadence(speed) * s, guard, flinch: 0, rollYaw: 0, time: 9 + s, weapon: w.weapon });
          f.root.updateMatrixWorld(true);
        };
        w.ahead = speed * t;
        const cloth = createPlayerCloth(f); // (his coat, scarf and sleeves as two seconds of that walk have them)
        for (let i = 120; i >= 0; i--) {
          at(t - i / 60);
          cloth(9 + t - i / 60, false, true);
        }
        window.__pose = () => at(t);
      }, { k, shots, speed, cycles, guard, down: downs ? downs[k] : null });
      await page.waitForTimeout(500);
      await page.evaluate(() => window.__pose()); // the figure's own view of the real player is not touched: this one is posed by hand, again just before the picture
      await shot(`${downs ? `kneel_${weapon}` : `gait_${speed}`}_${v}_${String(k).padStart(2, '0')}`);
    }
  }
}

await browser.close();
