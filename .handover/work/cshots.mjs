/**
 * Photographs a creature's model from the running game, beside its sprite (docs/CREATURE_MODELS.md §12, §13). Needs Playwright
 * with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/boss_shots.mjs) and the dev server (`npm run dev`).
 *
 *   node tools/creature_shots.mjs <out dir> <creature> blockout                 the silhouette at 400x225 from 5, 10 and 25 m, model and sprite
 *   node tools/creature_shots.mjs <out dir> <creature> turn [--light lantern]    four sides and a quarter view, model and sprite, by moon or lantern
 *   node tools/creature_shots.mjs <out dir> <creature> clip <name> [--frames 0,10,20] [--view q34]   a clip's frames
 *   node tools/creature_shots.mjs <out dir> <creature> video <name|move> [--view q34] [--seconds 3]   an .mp4 (needs ffmpeg), the model beside the sprite
 *   --world: the same pictures in the open world (the university's grounds at the game's start: its mist, its moon's and lantern's shadows) instead of the arena
 *   strike <its move> [--frames 22,25,28] [--view q34]   the simulation's move at the frames it strikes on (what it throws flies at the investigator, who then stands 9 m before it; with --volumes: its hit volume over the model; --marks: the lens on the ground it marked, and frames past the move's end counted from its start)
 *     --held 24: the blow held back so many frames more (data/heldBlows.ts; 2026-12-25); --frames are then steps from its start, for its own frames run slower meanwhile
 *   cut <the investigator's move> [--kill] [--frames 2,8,18] [--view q34] [--wide]   he strikes it: so many frames after the blow lands
 *   --h, --aim: the lens's height and where it looks (metres): lower for a small body
 *   --gap 14 --dist 30 --dists 20,40,80: a colossus: the two stood further apart, the lens further off (2026-12-07)
 *   --alone: no sprite beside it, the model in the picture's middle (2026-12-23: a body whose sprite is no reference for it)
 *   --sanity 10: the investigator's mind held there (a creature only a sunken mind sees, `hidden`, is then drawn; its distortion stays off)
 *   --realm dreamlands [--roof]: the arena in that realm's own colours and light (data/looks.ts), under a roof with --roof: a blow's light goes through the realm's palette, and the arena's is the hub's (2026-12-22)
 *   --phase 2: its fight held in its third phase (0 is the first): a body whose later phases have clips of their own (`idle@1`, `phase@2`: data/modelStages.ts) strikes with them (2026-12-22)
 *   options: --volumes (the fight's volumes drawn over the model)   --variant eldritch   --scale 1 (x 400x225; 2: the 2x setting)   --filter bilinear   --dual 0 (bends blended as matrices)   --whole (a body never seen whole drawn whole)   --url http://127.0.0.1:5173   --bright 0.1
 *
 * Every picture is the game's own low-resolution frame after its post pass (`pipeline.shot()`), enlarged by whole pixels.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const [out, creature, mode, what] = args;
if (!out || !creature || !['blockout', 'turn', 'clip', 'video', 'cut', 'strike'].includes(mode)) throw new Error('usage: creature_shots.mjs <out dir> <creature> blockout|turn|clip|video|cut|strike ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const variant = flag('--variant', '');
const scale = Number(flag('--scale', '1'));
const bright = Number(flag('--bright', '0'));
const light = flag('--light', 'moon');
const zoom = Number(flag('--zoom', scale >= 2 ? '2' : '3'));
const H = (h) => Number(flag('--h', h)); // the lens's height and the height it looks at: a small body (a swarm) wants them lower
const AIM = (y) => Number(flag('--aim', y));
const ALONE = args.includes('--alone');
const GAP = ALONE ? 0 : Number(flag('--gap', '2.6')); // metres between the model and its sprite: a colossus wants its own breadth and more (with --dist, --h, --aim; a blockout's distances by --dists)
mkdirSync(out, { recursive: true });

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
if (process.env.MODELS) { // (scratch copy: the creatures' models from another folder, their pictures from the working tree)
  const { existsSync } = await import('node:fs');
  const give = (route, path) => (existsSync(path) ? route.fulfill({ path }) : route.continue());
  await page.route('**/creatures/models/*.s7m*', (route) => give(route, `${process.env.MODELS}/${new URL(route.request().url()).pathname.split('/').pop()}`));
  await page.route('**/creatures/textures/*.jpg*', (route) => give(route, `/home/user/Seventy_Steps/public/creatures/textures/${new URL(route.request().url()).pathname.split('/').pop()}`));
}
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 400)));
page.on('console', (m) => { if ((m.type() === 'warning' && m.text().startsWith('creature model')) || (m.type() === 'error' && m.text().includes('Shader'))) console.log(m.text().slice(0, 1400)); }); // (and a shader that will not compile)
const filter = flag('--filter', '');
const dual = args.includes('--dual') ? Number(flag('--dual', '1')) : null; // how far a bend is blended as dual quaternions (the game's own share unless said)
const world = args.includes('--world');
const sanity = args.includes('--sanity') ? Number(flag('--sanity', '10')) : null;
const phase = Number(flag('--phase', '0'));
const realm = flag('--realm', '');
const roof = args.includes('--roof');
await page.goto(world ? `${base}/?fresh&debug&models${filter ? `=${filter}` : ''}` : `${base}/?spawn=${creature}${variant ? `&variant=${variant}` : ''}&debug${filter ? `&models=${filter}` : ''}`);
await page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab, null, { timeout: 240000 });
if (dual !== null) await page.evaluate((d) => { window.models.switch.dual = d; }, dual);
if (args.includes('--whole')) await page.evaluate(() => { window.models.switch.whole = true; }); // a body never seen whole (render/models/modelShows.ts), drawn whole: for its sheet's pictures alone
await page.waitForTimeout(world ? 9000 : 4000);
if (world) { await page.keyboard.press('Enter'); await page.waitForTimeout(1500); } // the wake is skipped
await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden'))); // (the debug panel with them, not by its key `h`: a key is a gesture, and a gesture wakes the whole sound engine, gigabytes of it: 2026-12-21)

if (realm) {
  await page.evaluate(async ({ realm, roof }) => {
    const { indoors } = await import('/src/render/realmLook.ts');
    const { looks } = window.look;
    if (!looks[realm]) throw new Error(`no realm ${realm}: ${Object.keys(looks).join(', ')}`);
    Object.assign(looks.hub, roof ? indoors(looks[realm]) : looks[realm]); // (the arena is drawn in the hub's)
    window.look.snap();
  }, { realm, roof });
}

const stage = await page.evaluate(async ({ creature, variant, scale, bright, world, sanity, phase, alone }) => {
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  const { spawnCreature } = await import('/src/systems/creatures.ts');
  const g = window.game;
  const c = g.ecs.c;
  window.settings.fxCap = 0;
  window.settings.resolution = scale;
  const cam = window.camera;
  const original = cam.updateMatrixWorld.bind(cam);
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
      original(force);
  };
  // the creature the arena spawned is the model; a second beside it is drawn as its sprite
  const here = c.transform.get(g.player.id).pos;
  const model = world ? spawnCreature(g, creature, { x: here.x + 3, y: here.y, z: here.z + 3, yaw: 0 }, variant || undefined) : [...c.model].find(([, m]) => m.startsWith(`creature:${creature}`))[0];
  const at = c.transform.get(model).pos;
  const sprite = spawnCreature(g, creature, { x: at.x, y: at.y, z: at.z, yaw: 0 }, variant || undefined);
  window.creatures.models.sprites.add(sprite);
  const flies = (br) => (br.hover ?? br.def.params.hover) > 0;
  const minds = new Map([model, sprite].map((id) => [id, c.brain.get(id)]).filter(([, br]) => flies(br))); // their minds are taken, so they stand; a flyer's is still given to who asks for it by name, so that it is drawn at its hover (not a burrower's: it would lie hidden) (2026-12-21)
  for (const id of [model, sprite]) { c.brain.delete(id); c.health.get(id).hp = c.health.get(id).max = 1e9; }
  if (phase && !c.fight.has(model)) throw new Error(`${creature} fights in no phases: --phase is for a boss`);
  if (alone) { c.model.delete(sprite); c.body.delete(sprite); } // (neither drawn nor in the way)
  const mindOf = c.brain.get.bind(c.brain);
  c.brain.get = (id) => mindOf(id) ?? minds.get(id);
  for (const [id, m] of c.model) if (id !== model && id !== sprite && id !== g.player.id && m.startsWith('creature:')) c.transform.get(id).pos = { x: 500, y: 0, z: 500 };
  const me = c.transform.get(g.player.id);
  window.__stage = { model, sprite, me: g.player.id, x: me.pos.x, y: me.pos.y, z: me.pos.z };
  window.fxlab.hold(true);
  window.fxlab.skip(8); // (a boss met its man as it was spawned: its arrival, laid over whatever it does, is let play out first: 2026-12-22)
  if (phase) for (const id of [model, sprite]) Object.assign(c.fight.get(id), { phase, phasedAt: undefined }); // (only now: with its mind taken its fight was given up and begun again (systems/bossFight.ts `resetFight`), and stays where it is put; its change long over, so no act of it is laid over what is photographed)
  if (sanity !== null) { g.mind.sanity = sanity; setInterval(() => { g.mind.sanity = sanity; }, 16); } // (its band follows by the game's own hysteresis)
  if (bright) setInterval(() => worldUniforms.uAmbient.value.addScalar(bright), 16); // (the game sets the ambient anew each frame: the light asked for is added after it)
  return window.__stage;
}, { creature, variant, scale, bright, world, sanity, phase, alone: ALONE });

/** Stands the two `gap` metres apart about (x, z), facing `yaw`, side by side as a lens at `bearing` round from their front sees them (the model on its left); the investigator `aside` metres off (near: his lantern lights them). */
const place = (x, z, yaw, gap, aside, bearing = 0) => page.evaluate(({ x, z, yaw, gap, aside, bearing }) => {
  const g = window.game;
  const c = g.ecs.c;
  const s = window.__stage;
  const right = [Math.cos(yaw + bearing), -Math.sin(yaw + bearing)]; // the lens's right
  const put = (id, px, pz, facing) => {
    const t = c.transform.get(id);
    t.pos = { x: px, y: g.world.ground(px, pz), z: pz };
    t.prev = { ...t.pos };
    t.yaw = t.prevYaw = facing;
    const m = c.mover.get(id);
    if (m) [m.face, m.vx, m.vz] = [facing, 0, 0]; // (the simulation turns a body toward where its mover would face, and walks it on as it was last told: it stands here, facing so)
    const b = c.body.get(id);
    if (b) b.vel = { x: 0, y: 0, z: 0 };
    if (b && b.post !== undefined) b.post = facing; // (a body held at its post, `posted`: set down again facing so)
    const act = c.actor.get(id);
    if (act && act.move) [act.move, act.frame, act.hitstop] = [null, 0, 0]; // (a blow it had begun before its brain was taken would carry it off its mark through the first pictures)
  };
  put(s.model, x - right[0] * gap / 2, z - right[1] * gap / 2, yaw);
  put(s.sprite, x + right[0] * gap / 2, z + right[1] * gap / 2, yaw);
  put(s.me, x + Math.sin(yaw) * aside[0] + right[0] * aside[1], z + Math.cos(yaw) * aside[0] + right[1] * aside[1], yaw + Math.PI);
}, { x, z, yaw, gap, aside, bearing });

/** The lens `d` metres from (x, z) at `bearing` round from the creatures' front, `h` up, looking at height `aim`. */
const lens = (x, z, yaw, bearing, d, h, aim, fov) => page.evaluate(({ x, z, yaw, bearing, d, h, aim, fov }) => {
  const a = yaw + bearing;
  const y = window.game.world.ground(x, z);
  window.__cam = { pos: [x + Math.sin(a) * d, y + h, z + Math.cos(a) * d], at: [x, y + aim, z], fov };
}, { x, z, yaw, bearing, d, h, aim, fov });

const settle = async (frames = 4) => { await page.evaluate(() => window.fxlab.skip(0.4)); await page.waitForTimeout(250 + frames * 120); await page.waitForFunction(() => !window.creatures.models.stats.making, null, { timeout: 60000 }); }; // (long enough for a sprite to finish dissolving into the view it now shows)
const grab = async (name, crop) => {
  const url = await page.evaluate(({ zoom, crop }) => {
    const src = window.pipeline.shot();
    const [sx, sy, sw, sh] = crop ? [Math.round(src.width * crop[0]), Math.round(src.height * crop[1]), Math.round(src.width * crop[2]), Math.round(src.height * crop[3])] : [0, 0, src.width, src.height];
    const c = Object.assign(document.createElement('canvas'), { width: sw * zoom, height: sh * zoom });
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, sw * zoom, sh * zoom);
    return c.toDataURL('image/png');
  }, { zoom, crop });
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
};
const pin = (clip, frame) => page.evaluate(({ clip, frame }) => { const m = window.creatures.models; if (clip) m.pins.set(window.__stage.model, { clip, frame }); else m.pins.delete(window.__stage.model); }, { clip, frame });

const moon = await page.evaluate(async () => { const { worldUniforms } = await import('/src/render/worldMaterial.ts'); const l = worldUniforms.uLightDir.value; return Math.atan2(l.x, l.z); });
// a place in the arena whose views from the front round to the left are clear of its pillars out to 25 m; nearer pictures turn the pair so the moon is on the side the lens sees
if (args.includes('--verbose')) console.log(JSON.stringify(stage), JSON.stringify(await page.evaluate(() => ({ drawn: window.creatures.models.stats.drawn, sprites: [...window.creatures.models.sprites], models: [...window.game.ecs.c.model].filter(([, m]) => m.startsWith('creature:ghoul')), on: window.models.switch.on }))));
const [X, Z] = world ? [stage.x + Number(flag('--dx', '4')), stage.z + Number(flag('--dz', '5'))] : mode === 'video' ? [10, -4] : [-2, 4]; // (a video's walk and run have nine metres of floor from there with no pillar between them and the lens)
const YAW = mode === 'blockout' ? 2.0944 : args.includes('--yaw') ? Number(flag('--yaw', '0')) : moon - 0.45;
void stage;
const far = light === 'lantern' ? (mode === 'turn' ? [2.6, 0] : [0, 0]) : [-14, 9]; // the investigator with his lantern: before them, or (for a clip or a video) standing between the two, in front of neither; or well away
if (args.includes('--volumes')) await page.evaluate(() => window.fxlab.volumes(true, window.__stage.model)); // its hurt capsule, its parts and its blow's hit sphere drawn over the model
const VIEWS = { front: 0, q34: Math.PI / 4, left: Math.PI / 2, back: Math.PI, right: -Math.PI / 2, q34b: -Math.PI * 0.75 };

if (args.includes('--verbose')) {
  await place(X, Z, YAW, GAP, far, 0);
  await settle();
  console.log(JSON.stringify(await page.evaluate(() => {
    const out = [];
    const c = window.game.ecs.c, st = window.__stage;
    out.push({ model: c.transform.get(st.model).pos, sprite: c.transform.get(st.sprite).pos, yaws: [c.transform.get(st.model).yaw, c.transform.get(st.sprite).yaw, c.transform.get(st.model).prevYaw], drawn: window.creatures.models.stats.drawn, frames: window.creatures.debugFrames().map((f) => f.direction) });
    window.scene.traverse((o) => {
      if (!o.name?.startsWith('creature:')) return;
      const d = o.material.uniforms.uBones.value.image.data;
      out.push({ name: o.name, visible: o.visible, count: o.geometry.instanceCount, tris: o.geometry.index.count / 3, row: [...o.geometry.attributes.aRow.array.slice(0, 2)], head: [...d.slice(0, 12)].map((v) => +v.toFixed(2)), bone0: [...d.slice(16, 28)].map((v) => +v.toFixed(2)), parent: o.parent?.type, layers: o.layers.mask });
    });
    return out;
  })));
}
if (mode === 'blockout') {
  for (const d of flag('--dists', '5,10,25').split(',').map(Number)) {
    for (const [name, bearing] of [['front', 0], ['q34', Math.PI / 4], ['left', Math.PI / 2]]) {
      await place(X, Z, YAW, GAP, [-14, 9], bearing);
      await lens(X, Z, YAW, bearing, d, H(1.5), AIM(0.95), 66);
      await settle();
      await grab(`blockout_${d}m_${name}`);
    }
  }
} else if (mode === 'turn') {
  for (const [name, bearing] of Object.entries(VIEWS)) {
    await place(X, Z, YAW, GAP, far, bearing);
    await lens(X, Z, YAW, bearing, Number(flag('--dist', '5.2')), H(1.35), AIM(0.9), 50);
    await settle();
    await grab(`turn_${light}_${name}${variant ? `_${variant}` : ''}`);
  }
} else if (mode === 'clip') {
  const frames = flag('--frames', '0,8,16,24,32').split(',').map(Number);
  const view = flag('--view', 'q34');
  await place(X, Z, YAW, GAP, far, VIEWS[view]);
  const a = YAW + VIEWS[view];
  const [mx, mz] = [X - Math.cos(a) * GAP / 2, Z + Math.sin(a) * GAP / 2]; // the model itself, on the lens's left
  await lens(mx, mz, YAW, VIEWS[view], Number(flag('--dist', '4.6')), H(1.3), AIM(0.85), 50);
  for (const f of frames) {
    await pin(what, f);
    await settle(2);
    await grab(`clip_${what}_${view}_${String(f).padStart(3, '0')}`, [0.28, 0.08, 0.44, 0.84]);
  }
} else if (mode === 'video') {
  const view = flag('--view', 'q34');
  const seconds = Number(flag('--seconds', '3'));
  await place(X, Z, YAW, GAP, far, VIEWS[view]);
  await lens(X, Z, YAW, VIEWS[view], Number(flag('--dist', '5.2')), H(1.35), AIM(0.9), 50);
  const dir = `${out}/_frames_${what}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const sim = ['idle', 'walk', 'run', 'turn'].includes(what) ? null : what;
  await page.evaluate(async ({ sim }) => {
    const { startMove } = await import('/src/systems/actions.ts');
    const c = window.game.ecs.c;
    const s = window.__stage;
    if (sim) for (const id of [s.model, s.sprite]) startMove(c.actor.get(id), sim); // the same move of the simulation for both: only the picture differs
  }, { sim });
  for (let f = 0; f < seconds * 30; f++) {
    await page.evaluate(({ what, f }) => { // two ticks a picture: 30 pictures a second of the game's 60
      const g = window.game;
      const c = g.ecs.c;
      const s = window.__stage;
      const speed = f < 12 ? 0 : what === 'walk' ? 1.1 : what === 'run' ? 3.8 : 0; // (it stands for the first 0.4 s: how it sets off is part of the gait)
      for (const id of [s.model, s.sprite]) {
        const t = c.transform.get(id);
        if (what === 'turn') { t.yaw += 0.035; const mv = c.mover.get(id); if (mv) mv.face = t.yaw; }
        if (speed) { t.prev = { ...t.pos }; t.pos = { x: t.pos.x + Math.sin(t.yaw) * speed / 30, y: t.pos.y, z: t.pos.z + Math.cos(t.yaw) * speed / 30 }; }
      }
      const m = c.transform.get(s.model).pos, p = c.transform.get(s.sprite).pos;
      const v = window.__cam;
      const [mx, mz] = [(m.x + p.x) / 2, (m.z + p.z) / 2];
      const [dx, dz] = [mx - v.at[0], mz - v.at[2]];
      window.__cam = { pos: [v.pos[0] + dx, v.pos[1], v.pos[2] + dz], at: [mx, v.at[1], mz], fov: v.fov };
      window.fxlab.skip(2 / 60);
    }, { what, f });
    await page.waitForTimeout(140);
    await grab(`_frames_${what}/${String(f).padStart(4, '0')}`);
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${dir}/%04d.png`, '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-pix_fmt', 'yuv420p', '-crf', '18', `${out}/${creature}_${what}_${view}${variant ? `_${variant}` : ''}.mp4`]);
  rmSync(dir, { recursive: true, force: true });
}
if (mode === 'strike') { // the simulation's own move, stepped to the frames it strikes on (or --frames): with --volumes, what wounds drawn over what is seen to strike
  const view = flag('--view', 'q34');
  const throws = await page.evaluate((what) => !!window.game.ecs.c.actor.get(window.__stage.model).moves[what]?.volley, what);
  await place(X, Z, YAW, GAP, light === 'lantern' ? [-0.4, -3.6] : throws ? [9, -GAP / 2] : far, VIEWS[view]); // (what is thrown flies at him: he stands before the thrower, or it would leave over its shoulder)
  await settle();
  const held = Number(flag('--held', '0'));
  const frames = await page.evaluate(async ({ what, asked, held }) => {
    const { startMove } = await import('/src/systems/actions.ts');
    const a = window.game.ecs.c.actor.get(window.__stage.model);
    startMove(a, what);
    const d = a.moves[what];
    if (held) {
      const { HELD } = await import('/src/data/heldBlows.ts');
      const until = d.hit.window[0] - HELD.sign;
      a.held = { from: HELD.from, until, ticks: until - HELD.from + held, at: 0 };
    }
    window.fxlab.skip(1 / 60);
    window.__stage.steps = 1;
    if (asked) return asked.split(',').map(Number);
    const [w0, w1] = d.hit?.window ?? d.sanity?.window ?? [d.volley?.frame ?? Math.round(d.frames / 2), (d.volley?.frame ?? Math.round(d.frames / 2)) + 4];
    return [w0, Math.round((w0 + w1) / 2), w1];
  }, { what, asked: args.includes('--frames') ? flag('--frames', '') : null, held });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); // (its first frame drawn: the picture eases into a blow from the frame it first draws of it, so with none drawn yet the first photograph was of the body as it stood before)
  for (const f of frames) {
    const at = await page.evaluate(({ f, held }) => {
      const c = window.game.ecs.c, s = window.__stage;
      const a = c.actor.get(s.model);
      for (let i = 0; i < 240 && (a.move && !held ? a.frame < f : (s.steps ?? 0) < f); i++) { window.fxlab.skip(1 / 60); s.steps = (s.steps ?? 0) + 1; } // (past the move's end: so many steps from its start, for what it left on the ground)
      const p = c.transform.get(s.model).pos;
      const spots = [...c.mark.keys()].map((e) => c.transform.get(e).pos);
      if (spots.length && !s.marked) s.marked = [spots.reduce((n, q) => n + q.x, 0) / spots.length, spots.reduce((n, q) => n + q.z, 0) / spots.length]; // the middle of the ground it marked
      return [p.x, p.z, [...c.mark.values()].map((m) => `${m.look ?? 'plain'}:${m.delay}`).join(' '), s.marked];
    }, { f, held });
    if (args.includes('--verbose')) console.log(f, 'marks', at[2]);
    const on = args.includes('--marks') && at[3] ? at[3] : at; // --marks: the lens on the ground the blow marked, the whole frame kept
    await lens(on[0], on[1], YAW, VIEWS[view], Number(flag('--dist', '4.6')), H(1.3), AIM(0.85), 50);
    await page.waitForTimeout(320);
    await grab(`strike_${what}_${view}_${String(f).padStart(3, '0')}`, args.includes('--marks') ? undefined : [0.22, 0.06, 0.56, 0.88]);
  }
}
if (mode === 'cut') { // the investigator strikes it with `what` (light1, heavy1, shoot ...): pictures so many frames after the blow lands; --kill: the blow kills it
  const view = flag('--view', 'q34');
  const after = flag('--frames', '2,8,18,36,70').split(',').map(Number);
  const gap = GAP;
  await place(X, Z, YAW, gap, [Number(flag('--reach', '1.25')), -gap / 2], VIEWS[view]);
  const a = YAW + VIEWS[view];
  await lens(X - Math.cos(a) * GAP / 2, Z + Math.sin(a) * GAP / 2, YAW, VIEWS[view], Number(flag('--dist', '4.6')), H(1.3), AIM(0.85), 50);
  await settle();
  const landed = await page.evaluate(async ({ what, kill }) => {
    const { startMove } = await import('/src/systems/actions.ts');
    const g = window.game, c = g.ecs.c, s = window.__stage;
    if (kill) c.health.get(s.model).hp = 1;
    let hit = null;
    const off = g.events.on('Hit', (e) => { if (e.target === s.model && !hit) hit = e.outcome; });
    startMove(c.actor.get(s.me), what);
    for (let f = 0; f < 90 && !hit; f++) window.fxlab.skip(1 / 60);
    off();
    return hit;
  }, { what, kill: args.includes('--kill') });
  console.log(`${what}: ${landed ?? 'did not land'}`);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); // (the frame it lands on, drawn: what it cuts is cut as the body then stood)
  let at = 0;
  for (const f of after) {
    await page.evaluate((n) => window.fxlab.advance(n / 60), f - at); // (drawn as it goes: from one drawing to the next the picture's own clock moves on a tenth of a second at most, so between two photographs far apart what was cut off hung in the air)
    at = f;
    await page.waitForTimeout(260);
    await grab(`cut_${what}${args.includes('--kill') ? '_kill' : ''}_${view}_${String(f).padStart(3, '0')}`, args.includes('--wide') ? undefined : [0.2, 0.08, 0.6, 0.84]);
  }
}
await browser.close();
