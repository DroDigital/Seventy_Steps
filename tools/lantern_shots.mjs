/**
 * Photographs the investigator's lantern and its light in the running game (2026-12-28; docs/LANTERN.md), stepped by hand (window.fxlab and the
 * simulation's own step), so that a row of frames is a row of the game's own ticks and the same run can be taken of an older checkout beside it.
 * What is asked is a list read from left to right: a step sets the scene or takes a picture of it as it then is. The page is opened once.
 *
 *   node tools/lantern_shots.mjs <out dir> [options] <step> ...
 *
 *   The scene:
 *     at:<x>,<z>[,<yaw>]    where he stands (the start: where a journey begins)      sign:<elder sign>[,<metres out>[,<bearing>]]   out from a sign
 *     room:<dungeon>/<room>[,<u>,<v>[,<yaw>]]   in a room: `u` metres to the right of its way through, `v` along it from its middle
 *     weather:<kind>[,<amount>]   rain, storm, gale, motes, clear          wind:<n>    how hard it blows, held (1 a calm night, 3.4 a gale's worst)
 *     hour:<0..1>           where in the night (0 the gloaming, 0.3 the deep, 0.86 before dawn)     court:<boss>[,<metres>]   in an open horror's court, so far from its middle
 *     mind:<n>              his Sanity          wait:<ticks>          oil:<id>[,<share left>]   what the lantern burns (`none`: nothing but its wick's own)
 *     tune:<uniform>[.x|y|z|w]=<n>   one number of the picture's or the world's shaders, held: to see what it does and how much of it is right
 *     info[:<frames>]       draw calls and triangles, the mean of so many frames (24) and the most in one, whole and pass by pass, written to the log: what it costs, against another checkout's
 *     hud:on|off            the interface over the picture (off)      fine:<n>    the picture's size, x 400 x 225 (1.6: the game's own 640 x 360)
 *     palette:on|off        the realm's few colours, or the scene's own before they are chosen: to see which of the two is at fault
 *     wall:<metres>[,<turn>]   up to the nearest flat wall, so far from it, his face to it (or turned from it by `turn` radians)
 *     foe:<id>,<metres ahead>[,<metres aside>]   a creature set down before him, its mind its own; `foe:none` takes them away, `foe:off` the place's own too
 *   The pictures:
 *     hip:<side|front|back|q34|top>    close on the lantern as it hangs       macro:<the same>    closer: the cage, the glass, the flame
 *     flame[:<frames>,<every>]         the flame, a row of frames (8, 3 ticks apart)
 *     play[:<yaw>[,<pitch>]]           from the game's own camera, behind him (or turned by `yaw`)
 *     pool[:<metres up>]               its light on the ground, from above       eye:<x>,<y>,<z>,<tx>,<ty>,<tz>[,<fov>]    from metres about him: right, up, ahead
 *     go:<walk|run|sprint|roll|turn|stop>[,<frames>,<every>[,<side|front|back|play|macro>]]   a row of frames as he moves
 *     act:<pour|hood>[,<oil>[,<frames>,<every>[,<side|front|back|play|macro|hip|hipfront|hipback>[,<walk|run|stop>]]]]   a row of frames as he pours that oil or works the shutter
 *     film:<ticks>[,<side|front|back|play|macro|hip>[,<walk|run|sprint|roll|turn|stop>[,<oil>[,<tick>]]]]    every second tick as a picture of its own, for a video; with an oil, he pours a flask of it at that tick (30), with `hood` he works the shutter
 *
 *   options: --zoom 1 (each picture, times its own size)   --row 4 (pictures to a row)   --name <prefix>   --url http://127.0.0.1:5173   --quick
 *            --bright 0 (light added to the ambient: to read form, never to judge light)
 *
 * Needs Playwright with a Chromium, and `npm run dev` running.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, lap, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: lantern_shots.mjs <out dir> [options] <step> ... (the steps are listed at the top of the file)');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const o = { zoom: Number(flag('--zoom', '1')), row: Number(flag('--row', '4')), name: flag('--name', ''), bright: Number(flag('--bright', '0')) };
const valued = new Set(['--url', '--zoom', '--row', '--name', '--bright', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const steps = args.map((a, i) => [a, i]).slice(1).filter(([a, i]) => !a.startsWith('--') && !valued.has(i)).map(([a]) => a);
if (!steps.length) steps.push('play', 'hip:side', 'macro:side', 'flame', 'pool', 'go:run');
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...pageOptions(args), errors: true });
await page.evaluate(async ({ bright }) => {
  const g = window.game;
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id); // no hint over a picture
  window.settings.fxCap = 0;
  window.settings.shake = 0;
  g.ecs.c.health.get(g.player.id).immortal = true;
  const { worldUniforms } = await import('/src/render/worldMaterial.ts');
  const { stepGame } = await import('/src/systems/game.ts');
  const { emptyInput } = await import('/src/core/input.ts');
  const { teleport } = await import('/src/systems/checkpoints.ts');
  const camera = window.camera;
  const was = camera.updateMatrixWorld.bind(camera);
  const where = camera.getWorldPosition.bind(camera);
  const me = () => g.ecs.c.transform.get(g.player.id);
  /** The eye of a named view, about his lantern's flame (or him): recomputed for every frame, so it goes with him. */
  const eyes = {
    close: (turn, dist, fov, up = 0.05) => () => {
      const [f, a] = [worldUniforms.uFlamePos.value, me().yaw + turn];
      return { pos: [f.x + Math.sin(a) * dist, f.y + up, f.z + Math.cos(a) * dist], at: [f.x, f.y + 0.02, f.z], fov };
    },
    top: (dist, fov) => () => {
      const [f, a] = [worldUniforms.uFlamePos.value, me().yaw + 1.2];
      return { pos: [f.x + Math.sin(a) * dist * 0.62, f.y + dist * 0.8, f.z + Math.cos(a) * dist * 0.62], at: [f.x, f.y, f.z], fov };
    },
    body: (turn, dist, fov) => () => {
      const [t, a] = [me(), me().yaw + turn];
      return { pos: [t.pos.x + Math.sin(a) * dist, t.pos.y + 1.15, t.pos.z + Math.cos(a) * dist], at: [t.pos.x, t.pos.y + 0.85, t.pos.z], fov };
    },
    about: (v) => () => {
      const t = me();
      const [s, c] = [Math.sin(t.yaw), Math.cos(t.yaw)]; // ahead (s, c), right (-c, s)
      const put = (r, u, f) => [t.pos.x - c * r + s * f, t.pos.y + u, t.pos.z + s * r + c * f];
      return { pos: put(v[0], v[1], v[2]), at: put(v[3], v[4], v[5]), fov: v[6] || 60 };
    },
  };
  window.__eye = null;
  camera.getWorldPosition = (t) => { const e = window.__eye?.(); return e ? t.set(...e.pos) : where(t); };
  const scene = window.cinema.update.bind(window.cinema); // (whether the eye is under a roof is asked of the camera as the game has just placed it: tools/room_shots.mjs)
  window.cinema.update = (c, ...rest) => { scene(c, ...rest); const e = window.__eye?.(); if (e) c.position.set(...e.pos); };
  camera.updateMatrixWorld = (force) => {
    const e = window.__eye?.();
    if (e) {
      camera.position.set(...e.pos);
      if (camera.fov !== e.fov) { camera.fov = e.fov; camera.updateProjectionMatrix(); }
      camera.lookAt(...e.at);
    }
    if (window.__wind) worldUniforms.uWind.value = window.__wind;
    if (bright) worldUniforms.uAmbient.value.addScalar(bright);
    was(force);
  };
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  const r = window.pipeline.renderer;
  const see = async (n = 1) => {
    r.render = r.__draw;
    for (let i = 0; i < n; i++) await frame();
    await window.__dressed();
    r.render = r.__blind;
  };
  const shoot = async (zoom, label) => {
    await see(1);
    const shot = window.pipeline.shot();
    const cv = Object.assign(document.createElement('canvas'), { width: Math.round(shot.width * zoom), height: Math.round(shot.height * zoom) });
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = zoom < 1;
    ctx.drawImage(shot, 0, 0, cv.width, cv.height);
    return { url: cv.toDataURL('image/png'), label };
  };
  /** The game stepped `n` ticks with an input, two ticks to a frame drawn (or not drawn), as play is. */
  const step = async (n, input = null) => {
    for (let left = n; left > 0; left -= 2) {
      const k = Math.min(2, left);
      for (let i = 0; i < k; i++) {
        const now = typeof input === 'function' ? input() : input ?? emptyInput();
        stepGame(g, now);
      }
      window.fxlab.pass(k / 60);
      await frame();
    }
  };
  /** What a way of moving presses, tick by tick. */
  const ways = {
    stop: () => () => emptyInput(),
    walk: () => () => ({ ...emptyInput(), moveY: 0.45 }),
    run: () => () => ({ ...emptyInput(), moveY: 1 }),
    sprint: () => () => { const i = emptyInput(); return { ...i, moveY: 1, held: { ...i.held, dodge: true } }; },
    roll: () => { let t = 0; return () => { const i = emptyInput(); t++; return { ...i, moveY: 1, pressed: { ...i.pressed, dodge: t === 1 }, released: { ...i.released, dodge: t === 4 }, held: { ...i.held, dodge: t < 4 } }; }; },
    turn: () => () => ({ ...emptyInput(), moveX: 1, lookX: 0.07 }),
  };
  window.__lab = { g, me, eyes, frame, see, shoot, step, ways, teleport, worldUniforms, foes: [] };
}, { bright: o.bright });

const { settle: ms } = pageOptions(args);
/** The place made and its look eased in, then held for stepping by hand. */
const arrive = async () => {
  await page.evaluate(() => window.fxlab.hold(false));
  await settle(page, ms);
  await blind(page, true);
  await page.evaluate(async () => {
    window.fxlab.hold(true);
    await window.__lab.step(30);
  });
};
await arrive();
lap('ready');

/** Puts him down, facing `yaw` with the camera behind him. */
const stand = (p) => page.evaluate(({ x, z, yaw }) => {
  const { g, teleport, me } = window.__lab;
  teleport(g, { x, z, yaw: yaw ?? me().yaw });
  if (yaw !== undefined && yaw !== null) Object.assign(g.camera, { yaw, prevYaw: yaw });
  g.ecs.c.health.get(g.player.id).immortal = true;
  window.world.update(x, z, 300000);
}, p);

const TURN = { side: 1.45, front: 0.35, back: Math.PI - 0.35, q34: 0.9 };
const eyeOf = (name, near) => page.evaluate(({ name, near, TURN }) => {
  const { eyes } = window.__lab;
  const [dist, fov] = near === 'macro' ? [0.5, 32] : near === 'hip' ? [0.95, 34] : [3.1, 36];
  if (name === 'play') window.__eye = null;
  else if (name === 'macro') window.__eye = eyes.close(TURN.side, 0.55, 34);
  else if (name.startsWith('hip')) window.__eye = eyes.close(TURN[name.slice(3) || 'side'], 1.35, 42, 0.16);
  else if (name === 'top') window.__eye = eyes.top(dist, fov);
  else window.__eye = near === 'body' ? eyes.body(TURN[name], dist, fov) : eyes.close(TURN[name], dist, fov);
}, { name, near, TURN });

const nums = (s) => (s ? s.split(',').map(Number) : []);
const SCENE = {
  at: async (a) => { const [x, z, yaw] = nums(a); await stand({ x, z, yaw }); await arrive(); },
  sign: async (a) => {
    const [id, dist = '5', bear = '0'] = a.split(',');
    const p = await page.evaluate(async ({ id, dist, bear }) => {
      const { signPlace, discover } = await import('/src/systems/checkpoints.ts');
      const sign = signPlace(id);
      discover(window.game, id);
      const dir = Math.atan2(sign.x - sign.rest.x, sign.z - sign.rest.z) + Math.PI + bear;
      return { x: sign.rest.x + Math.sin(dir) * dist, z: sign.rest.z + Math.cos(dir) * dist, yaw: dir };
    }, { id, dist: Number(dist), bear: Number(bear) });
    await stand(p);
    await arrive();
  },
  room: async (a) => {
    const [key, u = '0', v = '0', turn = '0'] = a.split(',');
    const p = await page.evaluate(async ({ key, u, v, turn }) => {
      const { worldLayout } = await import('/src/world/placements.ts');
      const { DIRS } = await import('/src/world/worldMap.ts');
      const [dungeon, room] = key.split('/');
      const d = worldLayout().dungeons.find((x) => x.layout.def.id === dungeon);
      const r = d?.layout.rooms.find((x) => (room === 'boss' ? x.def.boss : x.def.id === room));
      if (!r) return { none: d ? d.layout.rooms.map((x) => x.def.id).join(', ') : worldLayout().dungeons.map((x) => x.layout.def.id).join(', ') };
      const w = DIRS[r.axis];
      return { x: r.x + w.x * v + w.z * u, z: r.z + w.z * v - w.x * u, yaw: Math.atan2(w.x, w.z) + turn };
    }, { key, u: Number(u), v: Number(v), turn: Number(turn) });
    if (p.none) throw new Error(`no room ${key}: ${p.none}`);
    await stand(p);
    await arrive();
  },
  wall: async (a) => {
    const [off = 2.8, turn = 0] = nums(a);
    const p = await page.evaluate(async ({ off, turn }) => {
      const { raycast } = await import('/src/world/colliders.ts');
      const { g, me } = window.__lab;
      const [{ pos }, far, n] = [me(), 24, 72];
      const to = (i, h) => ({ x: pos.x + Math.sin(i * 2 * Math.PI / n) * far, y: pos.y + h, z: pos.z + Math.cos(i * 2 * Math.PI / n) * far });
      const free = Array.from({ length: n }, (_, i) => Math.min(...[0.5, 1.2, 1.9].map((h) => raycast(g.world, { ...pos, y: pos.y + h }, to(i, h)) * far)));
      const flat = (i) => [-4, -2, 2, 4].every((k) => Math.abs(free[(i + k + n) % n] * Math.cos(k * 2 * Math.PI / n) / free[i] - 1) < 0.06); // (a wall lies as a line does, as far to either side as one looks)
      const all = free.map((d, i) => ({ d, i })).filter(({ d }) => d < far * 0.98).sort((p, q) => p.d - q.d);
      const wall = all.find(({ i }) => flat(i)) ?? all[0];
      if (!wall) return null;
      const way = wall.i * 2 * Math.PI / n;
      return { x: pos.x + Math.sin(way) * (wall.d - off), z: pos.z + Math.cos(way) * (wall.d - off), yaw: way + turn };
    }, { off, turn });
    if (!p) throw new Error('no wall within reach of him');
    await stand(p);
    await page.evaluate(() => window.__lab.step(20));
  },
  court: async (a) => {
    const [boss, out = '6'] = a.split(',');
    const p = await page.evaluate(async ({ boss, out }) => {
      const { worldLayout } = await import('/src/world/placements.ts');
      const c = worldLayout().arenas.find((x) => x.bosses.includes(boss));
      if (!c) return { none: worldLayout().arenas.map((x) => x.bosses.join('+')).join(', ') };
      return { x: c.x + c.front.x * out, z: c.z + c.front.z * out, yaw: Math.atan2(-c.front.x, -c.front.z) };
    }, { boss, out: Number(out) });
    if (p.none) throw new Error(`no court ${boss}: ${p.none}`);
    await stand(p);
    await arrive();
    await page.evaluate(() => { const c = window.game.ecs.c; for (const e of c.boss.keys()) c.brain.delete(e); }); // (its master stays where it is)
  },
  weather: async (a) => {
    const [kind, amount] = a.split(',');
    await page.evaluate(({ kind, amount }) => {
      Object.assign(window.game.overworld.weather, { kind, want: kind, amount, until: window.game.frame + 2160000 });
    }, { kind, amount: kind === 'clear' ? 0 : Number(amount ?? '1') });
    await arrive();
  },
  wind: (a) => page.evaluate((n) => { window.__wind = n; }, Number(a)),
  hour: async (a) => {
    await page.evaluate(async (phase) => {
      const { CLOCK } = await import('/src/data/lifeTuning.ts');
      const { SIM } = await import('/src/data/tuning.ts');
      const g = window.game;
      g.overworld.hurried = (((phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz) % CLOCK.night + CLOCK.night) % CLOCK.night;
    }, Number(a));
    await arrive();
  },
  mind: (a) => page.evaluate(async (n) => { (await import('/src/systems/sanity.ts')).setSanity(window.game, n); await window.__lab.step(4); }, Number(a)),
  wait: (a) => page.evaluate((n) => window.__lab.step(n), Number(a)),
  oil: (a) => page.evaluate(async (a) => {
    const [id, share = '1'] = a.split(',');
    const { fillLantern, emptyLantern } = await import('/src/systems/lanternOil.ts');
    if (id === 'none') emptyLantern(window.game);
    else fillLantern(window.game, id, Number(share));
    await window.__lab.step(90);
  }, a),
  hud: (a) => page.evaluate((on) => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = on ? '' : 'hidden')), a === 'on'),
  palette: async (a) => {
    await page.evaluate(async (on) => {
      const quantize = window.pipeline.post.uniforms.uQuantize; // (the post pass sets it anew every frame)
      Object.defineProperty(quantize, 'value', on ? { value: 1, writable: true, enumerable: true, configurable: true } : { get: () => 0, set: () => {}, enumerable: true, configurable: true });
      await window.__lab.see(2);
    }, a !== 'off');
  },
  tune: async (a) => {
    const [, name, part, value] = /^(\w+)(?:\.([xyzw]))?=(.+)$/.exec(a);
    await page.evaluate(async ({ name, part, value }) => {
      const { worldUniforms } = await import('/src/render/worldMaterial.ts');
      const u = window.pipeline.post.uniforms[name] ?? worldUniforms[name];
      if (!u) throw new Error(`neither the picture nor the world has a number named ${name}`);
      Object.defineProperty(part ? u.value : u, part ?? 'value', { get: () => value, set: () => {}, enumerable: true, configurable: true }); // (held: some are set anew every frame)
      await window.__lab.see(2);
    }, { name, part, value: Number(value) });
  },
  info: async (a) => {
    const n = await page.evaluate(async (frames) => {
      await window.__lab.see(2);
      const { renderer } = window.pipeline;
      const { info } = renderer;
      const draw = renderer.__draw;
      const [passes, whole] = [{}, []];
      renderer.__draw = function (...what) { // (some of the shadows are drawn anew every few frames only: one frame alone says little)
        const [calls, triangles] = [info.render.calls, info.render.triangles];
        draw.apply(this, what);
        const who = /\/src\/render\/(\w+)\.ts/.exec((new Error().stack ?? '').split('\n').slice(2).join('\n'))?.[1] ?? 'elsewhere';
        const sum = (passes[who] ??= { calls: 0, triangles: 0 });
        sum.calls += info.render.calls - calls;
        sum.triangles += info.render.triangles - triangles;
      };
      try {
        for (let i = 0; i < frames; i++) {
          await window.__lab.see(1);
          whole.push([info.render.calls, info.render.triangles]);
        }
      } finally {
        renderer.__draw = draw;
      }
      const mean = (k) => Math.round(whole.reduce((sum, w) => sum + w[k], 0) / frames);
      const most = (k) => Math.max(...whole.map((w) => w[k]));
      return {
        calls: mean(0), triangles: mean(1), most: { calls: most(0), triangles: most(1) }, geometries: info.memory.geometries, textures: info.memory.textures,
        passes: Object.fromEntries(Object.entries(passes).sort((x, y) => y[1].triangles - x[1].triangles).map(([who, v]) => [who, [Math.round(v.calls / frames), Math.round(v.triangles / frames)]])),
      };
    }, Number(a) || 24);
    console.log(`info ${scene || 'start'}: ${JSON.stringify(n)}`);
  },
  fine: async (a) => { await page.evaluate(async (n) => { window.settings.resolution = n; await window.__lab.see(3); }, Number(a)); },
  foe: (a) => page.evaluate(async (a) => {
    const lab = window.__lab;
    const { g, me } = lab;
    if (a === 'none') { for (const e of lab.foes) if (g.ecs.c.transform.has(e)) g.ecs.despawn(e); lab.foes = []; return; }
    if (a === 'off') {
      lab.foes = [];
      for (let quiet = 0; quiet < 3;) { // (systems/population.ts brings back what lives here unless it was killed, and lets in more as the house empties)
        const there = [...g.ecs.c.brain.keys()];
        for (const e of there) {
          const home = g.ecs.c.origin.get(e);
          if (home) g.overworld.killed.add(home);
          g.ecs.despawn(e);
        }
        quiet = there.length ? 0 : quiet + 1;
        await lab.step(20);
      }
      return;
    }
    const [id, ahead, aside = '0'] = a.split(',');
    const { spawnCreature } = await import('/src/systems/creatures.ts');
    g.player.peace = null; // (the peace he arrives in is over: until then no light of his does anything to anyone, systems/peace.ts)
    const t = me();
    const [s, c] = [Math.sin(t.yaw), Math.cos(t.yaw)];
    const at = { x: t.pos.x + s * Number(ahead) - c * Number(aside), z: t.pos.z + c * Number(ahead) + s * Number(aside) };
    lab.foes.push(spawnCreature(g, id, { ...at, yaw: t.yaw + Math.PI }));
    for (let i = 0; i < 90; i++) await lab.frame(); // (its model is fetched)
  }, a),
};

const one = (label) => page.evaluate(async ({ zoom, label }) => { await window.__lab.see(3); return [await window.__lab.shoot(zoom, label)]; }, { zoom: o.zoom, label });
/** A row of frames as he moves one way, from an eye. */
const rowOf = (way, count, every, lead, press = null) => page.evaluate(async ({ zoom, way, count, every, lead, press }) => {
  const { step, shoot, see, ways } = window.__lab;
  const goes = ways[way]();
  let t = 0;
  const input = () => { const i = goes(); return press && ++t === 1 ? { ...i, pressed: { ...i.pressed, [press]: true } } : i; };
  await step(lead, input);
  await see(2);
  const shots = [];
  for (let i = 0; i < count; i++) {
    if (i) await step(every, input);
    shots.push(await shoot(zoom, `${press ?? way} +${lead + i * every}`));
  }
  return shots;
}, { zoom: o.zoom, way, count, every, lead, press });

/** A flask of `oil` carried and chosen; null: none chosen, so that the same key works the shutter. */
const inHand = (oil) => page.evaluate(async (oil) => {
  const { takeLanternOil } = await import('/src/systems/lanternOil.ts');
  const { lanternOf } = await import('/src/systems/lanternLight.ts');
  const g = window.game;
  await window.__lab.step(60);
  if (oil) takeLanternOil(g, oil, 1);
  lanternOf(g).next = oil;
}, oil);

const PICTURES = {
  hip: async (a = 'side') => { await eyeOf(a, 'hip'); return one(`hip ${a}`); },
  macro: async (a = 'side') => { await eyeOf(a, 'macro'); return one(`macro ${a}`); },
  flame: async (a) => { const [n = 8, every = 3] = nums(a); await eyeOf('macro'); return rowOf('stop', n, every, 2); },
  play: async (a) => {
    const [yaw = 0, pitch] = nums(a);
    await page.evaluate(({ yaw, pitch }) => {
      window.__eye = null;
      const { g, me } = window.__lab;
      const at = me().yaw + yaw;
      Object.assign(g.camera, { yaw: at, prevYaw: at, ...(pitch === undefined ? {} : { pitch, prevPitch: pitch }) });
    }, { yaw, pitch });
    await page.evaluate(() => window.__lab.step(40));
    return one('play');
  },
  pool: async (a) => {
    const [up = 7] = nums(a);
    await page.evaluate((up) => { window.__eye = window.__lab.eyes.about([0.2, up, -up * 0.55, 0.2, 0, 1.2, 60]); }, up);
    return one('pool');
  },
  eye: async (a) => { await page.evaluate((v) => { window.__eye = window.__lab.eyes.about(v); }, nums(a)); return one('eye'); },
  go: async (a) => {
    const [way, n = '8', every = '6', from = 'side'] = a.split(',');
    await eyeOf(from, 'body');
    return rowOf(way, Number(n), Number(every), way === 'roll' ? 0 : way === 'stop' ? 0 : 40);
  },
  act: async (a) => {
    const [act, oil = 'olibanum', n = '14', every = '6', from = 'side', way = 'stop'] = a.split(',');
    await inHand(act === 'pour' ? oil : null);
    await eyeOf(from, 'body');
    return rowOf(way, Number(n), Number(every), 0, 'pour');
  },
  film: async (a) => {
    const [ticks, from = 'macro', way = 'stop', oil = null, at = '30'] = a.split(',');
    if (oil) await inHand(oil === 'hood' ? null : oil);
    await eyeOf(from, 'body');
    return { film: true, ticks: Number(ticks), way, pours: oil ? Number(at) : -1 };
  },
};

/** Pictures on one sheet, `row` to a row, each under its label. */
const sheet = async (name, shots, row) => {
  const url = await page.evaluate(async ({ shots, row }) => {
    const pics = [];
    for (const { url, label } of shots) {
      const im = new Image();
      im.src = url;
      await im.decode();
      pics.push({ im, label });
    }
    const head = pics.length > 1 ? 14 : 0;
    const [w, h] = [pics[0].im.width, pics[0].im.height + head];
    const cv = Object.assign(document.createElement('canvas'), { width: w * Math.min(row, pics.length), height: h * Math.ceil(pics.length / row) });
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#eee';
    pics.forEach(({ im, label }, i) => {
      const [x, y] = [(i % row) * w, Math.floor(i / row) * h];
      ctx.drawImage(im, x, y + head);
      if (head) ctx.fillText(label, x + 4, y + 11);
    });
    return cv.toDataURL('image/png');
  }, { shots, row });
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
};

const seen = new Map();
let scene = '';
for (const s of steps) {
  const i = s.indexOf(':');
  const [what, rest] = i < 0 ? [s, undefined] : [s.slice(0, i), s.slice(i + 1)];
  if (SCENE[what]) {
    await SCENE[what](rest);
    if (!['wait', 'hud', 'fine', 'palette', 'info'].includes(what)) scene = `${what}-${rest}`.replace(/[^\w.-]+/g, '_');
    lap(s);
    continue;
  }
  if (!PICTURES[what]) throw new Error(`no such step: ${s} (${[...Object.keys(SCENE), ...Object.keys(PICTURES)].join(', ')})`);
  const got = await PICTURES[what](rest);
  const stem = `${o.name}${scene ? `${scene}-` : ''}${s.replace(/[^\w.-]+/g, '_')}`;
  const n = (seen.get(stem) ?? 0) + 1;
  seen.set(stem, n);
  const name = n > 1 ? `${stem}~${n}` : stem;
  if (got.film) {
    mkdirSync(`${out}/${name}`, { recursive: true });
    await page.evaluate(({ way, pours }) => {
      const goes = window.__lab.ways[way]();
      let t = 0;
      window.__way = () => { const i = goes(); return t++ === pours ? { ...i, pressed: { ...i.pressed, pour: true } } : i; };
    }, got);
    for (let t = 0, k = 0; t < got.ticks; t += 2, k++) {
      const shot = await page.evaluate(async (zoom) => { await window.__lab.step(2, window.__way); return window.__lab.shoot(zoom, ''); }, o.zoom);
      writeFileSync(`${out}/${name}/${String(k).padStart(4, '0')}.png`, Buffer.from(shot.url.split(',')[1], 'base64'));
    }
  } else await sheet(name, got, o.row);
  await page.evaluate(() => { window.__eye = null; });
  lap(s);
  console.log(`${out}/${name}${got.film ? '/' : '.png'}`);
}
await browser.close();
