/**
 * Photographs the dungeons' traps in the running game (2026-12-31; data/dungeonTraps.ts, render/traps/): each as it waits, as it warns and as it strikes, from
 * where a player meets it. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`) and `npm run dev` running.
 *
 *   node tools/trap_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--what idle,row] [--views play,near] [--every 8] [--row 3] [--piece 0] [--quick]
 *        [--bright 0.2] <dungeon>[/<room>][:<kind>] ...
 *
 * What: `idle` (one picture a view, the trap at rest), `row` (a sheet of its warning and its stroke, every `--every` frames, in the first view), `trod` (after it
 * has been sprung once). Views: `play` (from behind the investigator, as the game's own camera stands), `near` (from two and a half metres), `top` (straight down:
 * a plate's joints), `mouth` (at the slot, the nozzle, the slab or the eye itself).
 * The game is held still and stepped by hand between pictures, so a row is the motion as it is played, whatever the renderer takes. The other traps of the
 * dungeon are kept asleep and its foes sent away. `--bright` is to read form by, never how it looks.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, lap, made, openGame, PAGE_FLAGS, pageOptions } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: trap_shots.mjs <out dir> [--what idle,row,trod] [--views play,near,top,mouth] [--every n] [--row n] <dungeon>[/<room>][:<kind>] ...');
const VALUED = ['--url', '--what', '--views', '--every', '--row', '--piece', '--bright', '--frames', ...PAGE_FLAGS];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(VALUED.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wanted = args.filter((a, i) => i > 0 && !a.startsWith('--') && !taken.has(i));
const what = flag('--what', 'idle,row').split(',');
const views = flag('--views', 'play,near').split(',');
const [every, row, nth, bright, most] = [Number(flag('--every', '8')), Number(flag('--row', '3')), Number(flag('--piece', '0')), Number(flag('--bright', '0')), Number(flag('--frames', '18'))];
const options = pageOptions(args);
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(flag('--url', 'http://127.0.0.1:5173'), { ...options, errors: true });
await page.evaluate(async ({ bright }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  const { teleport } = await import('/src/systems/checkpoints.ts');
  const { trapRun } = await import('/src/systems/dungeonTraps.ts');
  const { trapPlan } = await import('/src/world/trapPlan.ts');
  const { worldLayout } = await import('/src/world/placements.ts');
  const { raycast } = await import('/src/world/colliders.ts');
  const { DIRS } = await import('/src/world/worldMap.ts');
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  const { TRAP } = await import('/src/data/tuning.ts');
  const g = window.game;
  const c = g.ecs.c;
  for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  const cam = window.camera;
  const [original, where] = [cam.updateMatrixWorld.bind(cam), cam.getWorldPosition.bind(cam)];
  cam.getWorldPosition = (t) => (window.__cam ? t.set(...window.__cam.pos) : where(t));
  const scene = window.cinema.update.bind(window.cinema);
  window.cinema.update = (k, ...rest) => { scene(k, ...rest); if (window.__cam) k.position.set(...window.__cam.pos); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
      cam.up.set(0, 1, 0);
      cam.lookAt(...v.at);
      if (bright) worldUniforms.uAmbient.value.addScalar(bright);
    }
    original(force);
  };
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  let chosen = null;
  const live = () => trapRun(g).live.find((l) => l.p === chosen.p);
  const alone = () => { for (const [id] of [...c.combatant]) if (id !== g.player.id) g.ecs.despawn(id); }; // (the room's foes stream back)
  const others = () => { alone(); for (const l of trapRun(g).live) if (l.p !== chosen.p && l.p.kind !== 'blades') Object.assign(l, { state: 'rest', left: 1e7 }); };
  window.__trap = {
    pieces(want) {
      const [place, kind] = want.split(':');
      const [dungeon, room] = place.split('/');
      const d = worldLayout().dungeons.find((x) => x.layout.def.id === dungeon);
      const plan = d && trapPlan(d);
      if (!plan) return [];
      return plan.rooms.filter(({ room: r }) => !room || d.layout.rooms[r].def.id === room).flatMap(({ room: r, trap }) => {
        const list = plan.pieces.map((p, i) => ({ p, i })).filter(({ p }) => p.room === r && p.trap === trap && (!kind || p.kind === kind));
        return list.length ? [{ dungeon, room: d.layout.rooms[r].def.id, kind: list[0].p.kind, indices: list.map((x) => x.i) }] : [];
      });
    },
    stand(want, index) {
      const d = worldLayout().dungeons.find((x) => x.layout.def.id === want.dungeon);
      const p = trapPlan(d).pieces[index];
      const r = d.layout.rooms[p.room];
      const a = DIRS[r.axis];
      // the way the room is walked past it: of the four, the one with the longest clear sight of it (along the lane before across it)
      const ways = [[a.x, a.z], [-a.x, -a.z], [a.z, -a.x], [-a.z, a.x]];
      const eye0 = { x: p.at.x, y: r.level + 1.6, z: p.at.z };
      const clear = ([x, z]) => 7 * raycast(g.world, eye0, { x: eye0.x + x * 7, y: eye0.y, z: eye0.z + z * 7 }, (k) => !k.fall);
      const way = ways.map((w, i) => ({ w, far: clear(w) - i * 0.01 })).sort((m, n) => n.far - m.far)[0];
      chosen = { p, way: way.w, far: way.far, floor: r.level };
      const [wx, wz] = way.w;
      const back = p.kind === 'tide' ? 0.5 : Math.min(2.5, way.far - 0.8);
      const me = { x: p.at.x + wx * back - wz * 0.95, z: p.at.z + wz * back + wx * 0.95 };
      teleport(g, { ...me, yaw: Math.atan2(-wx, -wz) });
      c.health.get(g.player.id).immortal = true;
      window.world.update(me.x, me.z, 300000);
      alone();
      g.player.peace = null;
      return { far: way.far, kind: p.kind };
    },
    eye(view) {
      const { p, way: [wx, wz], far, floor } = chosen;
      const wall = p.from && (p.kind === 'darts' || p.kind === 'flames') ? p.from : null;
      const at = view;
      const tall = { crusher: 1.8, blades: 1.9, watcher: 2.6, tide: 0.9, flames: 0.7, boulder: 0.5 }[p.kind] ?? 0.25;
      const set = (back, up, aim, side = 0, fov = 58) => { window.__cam = { pos: [p.at.x + wx * back - wz * side, floor + up, p.at.z + wz * back + wx * side], at: [p.at.x, floor + aim, p.at.z], fov }; };
      if (at === 'play') set(Math.min(5.6, far - 0.3), 2.3, tall, 0.35);
      else if (at === 'top') set(0.35, 2.7, 0, 0, 50);
      else if (at === 'mouth' && wall) {
        const [dx, dz] = [p.to.x - wall.x, p.to.z - wall.z];
        const n = Math.hypot(dx, dz);
        window.__cam = { pos: [wall.x + (dx / n) * 1.7 + wx * 0.9, wall.y + 0.35, wall.z + (dz / n) * 1.7 + wz * 0.9], at: [wall.x, wall.y, wall.z], fov: 46 };
      } else if (at === 'mouth') {
        const y = p.kind === 'crusher' || p.kind === 'blades' ? 3.4 : p.kind === 'watcher' ? p.at.y - floor : p.kind === 'boulder' ? 0.8 : 0.4;
        if (p.kind === 'boulder') window.__cam = { pos: [p.from.x + (p.to.x - p.from.x) * 0.35, floor + 1.7, p.from.z + (p.to.z - p.from.z) * 0.35], at: [p.from.x, floor + 0.8, p.from.z], fov: 58 };
        else set(Math.min(3.2, far - 0.3), Math.max(1.2, y - 1.2), y, 0.5, 52);
      } else set(Math.min(2.6, far - 0.3), 1.5, tall * 0.6, 0.6, 55);
    },
    begin() {
      others();
      const l = live();
      const p = l.p;
      if (p.kind === 'spikes' || p.kind === 'darts' || p.kind === 'boulder') { // (as a foot on it would)
        const n = TRAP[p.kind].warn;
        Object.assign(l, { state: 'warn', left: n, t: 0 });
        g.events.emit('TrapWarned', { kind: p.kind, at: { ...(p.from ?? p.at) }, look: p.look, frames: n, ...(p.to && { to: { ...p.to } }) });
      } else if (p.kind !== 'blades') Object.assign(l, { state: 'rest', left: 1, t: 0 });
    },
    there() { return !!trapRun(g)?.live.some((l) => l.p === chosen.p); },
    quiet() { others(); if (chosen.p.kind !== 'blades') Object.assign(live(), { state: 'idle', left: 1e7, t: 0, darts: [] }); },
    label() { const l = live(); return `${l.p.kind} ${l.state} ${l.t}`; },
    done() { const l = live(); return l.state === 'rest' && l.t > 24; },
    step(n) { others(); window.fxlab.skip(n / 60); },
    async shoot(label, draws = 1) {
      const r = window.pipeline.renderer;
      r.render = r.__draw;
      for (let i = 0; i < draws; i++) await frame();
      const cv = window.pipeline.shot();
      r.render = () => {};
      return { url: cv.toDataURL('image/png'), label };
    },
    frame,
  };
}, { bright });

const save = (name, url) => { writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64')); console.log(`${out}/${name}.png`); };
const sheet = async (name, shots, n) => {
  const url = await page.evaluate(async ({ shots, n }) => {
    const pics = [];
    for (const s of shots) { const im = Object.assign(new Image(), { src: s.url }); await im.decode(); pics.push({ im, label: s.label }); }
    const [w, h] = [pics[0].im.width, pics[0].im.height + 14];
    const cv = Object.assign(document.createElement('canvas'), { width: w * Math.min(n, pics.length), height: h * Math.ceil(pics.length / n) });
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#eee';
    pics.forEach(({ im, label }, i) => { ctx.drawImage(im, (i % n) * w, Math.floor(i / n) * h + 14); ctx.fillText(label, (i % n) * w + 4, Math.floor(i / n) * h + 11); });
    return cv.toDataURL('image/png');
  }, { shots, n });
  save(name, url);
};

for (const want of wanted) {
  const found = await page.evaluate((w) => window.__trap.pieces(w), want);
  if (!found.length) console.log('no trap matches', want);
  for (const f of found) {
    const name = `${f.dungeon}-${f.room}-${f.kind}`;
    await blind(page, true);
    await page.evaluate(() => { window.fxlab.hold(false); window.__cam = undefined; document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')); });
    await page.evaluate(({ f, i }) => window.__trap.stand(f, i), { f, i: f.indices[Math.min(nth, f.indices.length - 1)] });
    await page.evaluate((v) => window.__trap.eye(v), views[0]);
    await made(page);
    await page.waitForTimeout(options.settle);
    const there = await page.waitForFunction(() => window.__trap.there(), undefined, { timeout: 60_000, polling: 500 }).then(() => true, () => false); // (a scene told at the door holds the dungeon back)
    if (!there) { console.log(`${name}: its traps did not wake`); continue; }
    await page.evaluate(() => { window.__trap.quiet(); window.fxlab.hold(true); window.relief?.finish?.(); return window.near?.finish?.(); }).catch((e) => console.log(String(e).slice(0, 200)));
    lap(`${name} ready`);
    const still = async (tag) => {
      for (const v of views) {
        await page.evaluate(async (v) => { window.__trap.eye(v); await window.near?.finish?.(); }, v);
        const s = await page.evaluate(async () => { await window.__trap.shoot('', 3); return window.__trap.shoot('', 2); });
        save(`${name}_${tag}_${v}`, s.url);
      }
    };
    if (what.includes('idle')) await still('idle');
    if (what.includes('row') || what.includes('trod')) {
      const shots = await page.evaluate(async ({ every, view, most, draw }) => {
        const t = window.__trap;
        t.eye(view);
        t.begin();
        const list = [];
        for (let k = 0; k < most; k++) {
          for (let i = 0; i < every; i += 4) { t.step(Math.min(4, every - i)); await t.frame(); } // (the effects are laid a picture at a time: every few frames, as a slow machine would)
          if (draw) list.push(await t.shoot(t.label()));
          if (t.done()) break;
        }
        return list;
      }, { every, view: views[0], most, draw: what.includes('row') });
      if (shots.length) await sheet(`${name}_row`, shots, row);
      if (what.includes('trod')) {
        await page.evaluate(() => { window.__trap.quiet(); window.__trap.step(60); });
        await still('trod');
      }
    }
    await page.evaluate(() => window.fxlab.hold(false));
  }
}
await browser.close();
