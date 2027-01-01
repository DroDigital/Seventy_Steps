/**
 * Photographs how the great adversaries move and take a wound, from the running game stepped by hand (2026-12-28; docs/BOSS_MOTION.md):
 * a sheet for each, a row of pictures for each thing it does. With `--pair` every row is taken twice, first as its clips alone play it
 * (`?life=off`), then as it is. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/boss_shots.mjs) and the dev server.
 *
 *   node tools/boss_life_shots.mjs <out dir> [--rows a,b] [--pair] [--view near] [--size 220] [--jobs 2] [--name x] [--every 1] <boss>[@<phase>] ... | all
 *
 * A row is one of
 *   stand[:seconds]             it waits, looking at the investigator
 *   ahead | aside | back        it walks so at its own speed (`:1.5` seconds of it), and stops
 *   dodge                       its step aside
 *   blow:<move>                 a blow of its own; `blows`: every one it has
 *   act:<clip>                  an act laid over it (`act:arrive`, `act:speak`)
 *   death                       it is killed
 *   <part>[/share]:<from>[:heavy][:in]   it is struck there, from its front, back, left or right; `share`: how far along the part (0 to 1);
 *                               `in`: a thrust. `parts`: every part it has, from the front
 * `--view near` is a lens fitted to its body (or `side`, `front`, `back`; `--in 2` twice as close, `--mid 0.8` at that share of its height), `player` the
 * game's own as he fights it. `--bright 0.3` adds light, to see its form by. The game is loaded once a job (a minute with a software renderer);
 * then five to ten seconds a row. `--serve`: it stays open, and takes each further line it is given (these same arguments, without the
 * directory) as another request; with `--data http://127.0.0.1:5173` the boss's own file of data/motion/bosses is read anew from that server
 * for each, so that one may be tried after another without loading the game again. For trying a motion out tools/motion_strips.mjs is far
 * quicker, and needs no browser; this shows it in the game's own light, with its effects.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

/** What a line of arguments asks for. */
function asked(args) {
  const flag = (name, fallback) => {
    const at = args.indexOf(name);
    return at < 0 ? fallback : args.splice(at, 2)[1];
  };
  const has = (name) => {
    const at = args.indexOf(name);
    return at >= 0 && !!args.splice(at, 1);
  };
  const view = flag('--view', 'near');
  const number = (name, fallback) => Number(flag(name, fallback));
  return {
    pair: has('--pair'), serve: has('--serve'), rows: flag('--rows', 'stand,ahead,aside,back,dodge').split(','), name: flag('--name', ''),
    base: flag('--url', 'http://127.0.0.1:5173'), data: flag('--data', ''), jobs: number('--jobs', 2),
    how: { view, size: number('--size', 220), bright: number('--bright', view === 'player' ? 0 : 0.25), closer: number('--in', 1), mid: number('--mid', 0), every: number('--every', 1) },
    rest: args,
  };
}
const first = asked(process.argv.slice(2));
const out = first.rest.shift();
if (!out || (!first.rest.length && !first.serve)) throw new Error('usage: boss_life_shots.mjs <out dir> [--rows a,b] [--pair] [--view near|side|front|back|player] <boss>[@<phase>] ... | all');
const { base, data } = first;
mkdirSync(out, { recursive: true });

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const launch = () => chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const faults = [];

/** A page with the game held still in the arena, which steps when told, and all of what follows in it. */
async function stage(browser) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => faults.push(String(e).slice(0, 300)));
  await page.goto(`${base}/?spawn=ghoul&debug`);
  await page.waitForFunction(() => window.game && window.fxlab && window.camera && window.creatures?.models, null, { timeout: 240000 });
  await page.evaluate(async ({ data }) => {
    const { spawnCreature, creatureOf, resolveCreature } = await import('/src/systems/creatures.ts');
    const { startMove } = await import('/src/systems/actions.ts');
    const { resetFight } = await import('/src/systems/bossFight.ts');
    const { worldUniforms } = await import('/src/render/worldMaterial.ts');
    const { assetAt } = await import('/src/data/modelAssets.ts');
    const { loadedModel } = await import('/src/render/models/modelLoad.ts');
    const g = window.game;
    const c = g.ecs.c;
    const cam = window.camera;
    window.fxlab.hold(true);
    window.settings.fxCap = 0; // no distortion of a failing mind over the picture
    window.models.switch.volumes = true; // (its parts are kept as they were last drawn)
    document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')); // (the debug panel)
    c.health.get(g.player.id).immortal = true;
    let lens = null;
    let [view, size, bright, closer, mid, every] = ['near', 220, 0, 1, 0, 1]; // how it is to be photographed
    const original = cam.updateMatrixWorld.bind(cam);
    cam.updateMatrixWorld = (force) => {
      if (lens) {
        cam.position.set(...lens.pos);
        if (cam.fov !== lens.fov) { cam.fov = lens.fov; cam.updateProjectionMatrix(); }
        cam.lookAt(...lens.at);
        if (bright) worldUniforms.uAmbient.value.addScalar(bright); // (set anew each frame before this)
      }
      original(force);
    };
    const { pipeline } = window;
    const render = pipeline.render.bind(pipeline);
    let shoot = true;
    pipeline.render = (...a) => { if (shoot) render(...a); }; // (only what is photographed is painted: the rest is posed, and costs a hundredth of it)
    /** The game's next frame, posed; and painted if it is `seen`. */
    const drawn = async (seen = false) => {
      shoot = seen;
      await new Promise((done) => requestAnimationFrame(done)); // (the game's own frame was asked for before this one)
    };
    const me = g.player.id;
    let boss = -1;
    let def = null;
    const put = (id, x, z, yaw) => {
      const t = c.transform.get(id);
      t.pos = { x, y: g.world.ground(x, z), z };
      t.prev = { ...t.pos };
      if (yaw !== undefined) t.yaw = t.prevYaw = yaw;
      const m = c.mover.get(id);
      if (m) Object.assign(m, { vx: 0, vz: 0, ...(yaw !== undefined && { face: yaw }) });
    };
    const reach = () => (c.body.get(boss)?.radius ?? 1) + 1.7;
    /** The two of them set down again, he before it; the lens to it. */
    const begin = async (x = 0, z = 0) => {
      put(boss, x, z, 0);
      put(me, x, z + reach(), Math.PI);
      g.lock.target = view === 'player' ? boss : null;
      look();
      window.fxlab.skip(0.7);
      put(boss, x, z, 0);
      put(me, x, z + reach(), Math.PI);
      for (let i = 0; i < 12; i++) { window.fxlab.skip(2 / 60); await drawn(); } // (whatever it was about eases out)
    };
    const look = () => {
      if (view === 'player') return void (lens = null);
      const s = window.creatures.models.size(boss) ?? { top: 2, across: 1 };
      const t = c.transform.get(boss);
      const tall = Math.max(s.top, 1.15 * s.across) / closer;
      const fov = 36;
      const d = (0.62 * tall) / Math.tan((fov * Math.PI) / 360);
      const a = { near: 0.72, side: Math.PI / 2, front: 0, back: Math.PI }[view] + 0;
      const y = t.pos.y + (mid ? mid * s.top : 0.5 * s.top);
      lens = { pos: [t.pos.x + Math.sin(a) * d, y + 0.12 * tall, t.pos.z + Math.cos(a) * d], at: [t.pos.x, y, t.pos.z], fov };
    };
    /** Its parts, as the drawn model has them. */
    const model = () => loadedModel(assetAt(def, c.fight.get(boss)?.phase));
    /** The investigator's blade put through a place on it, as his blow would come: told of to the game as any blow is. */
    const strike = (part, share, from, heavy, how) => {
      const m = model();
      const i = m.parts.findIndex((p) => p.name === part);
      if (i < 0) throw new Error(`no part ${part}: ${m.parts.map((p) => p.name).join(' ')}`);
      const at = m.parts.slice(0, i).reduce((n, p) => n + p.capsules.length, 0) * 7;
      const caps = window.creatures.models.capsules(boss);
      const n = m.parts[i].capsules.length;
      const o = at + 7 * Math.min(n - 1, Math.floor(share * n));
      const k = Math.min(1, share * n - Math.floor(share * n));
      const spot = [0, 1, 2].map((j) => caps[o + j] + (caps[o + 3 + j] - caps[o + j]) * k);
      const side = c.transform.get(boss).yaw + { front: 0, left: Math.PI / 2, back: Math.PI, right: -Math.PI / 2 }[from];
      const r = caps[o + 6];
      const [sx, sz] = [spot[0] + Math.sin(side) * r, spot[2] + Math.cos(side) * r]; // its skin there, toward him
      const t = c.transform.get(me);
      const a = c.actor.get(me);
      const kept = { pos: t.pos, yaw: t.yaw, move: a.move, frame: a.frame, moves: a.moves };
      const hit = { ...a.moves[heavy ? 'heavy1' : 'light1'].hit, window: [0, 2], reach: 1.3, height: 1.2, arc: how === 'in' ? [0, 0] : [-38, 38], thrust: how === 'in' };
      t.pos = { x: sx + Math.sin(side) * 1.3, y: spot[1] - 1.2, z: sz + Math.cos(side) * 1.3 };
      t.yaw = side + Math.PI;
      Object.assign(a, { move: heavy ? 'heavy1' : 'light1', frame: 1, moves: { ...a.moves, [heavy ? 'heavy1' : 'light1']: { ...a.moves.light1, hit } } });
      g.events.emit('Hit', { attacker: me, target: boss, outcome: 'hit', damage: heavy ? 44 : 22 });
      Object.assign(t, { pos: kept.pos, yaw: kept.yaw });
      Object.assign(a, { move: kept.move, frame: kept.frame, moves: kept.moves });
    };
    const WOUND = [0, 3, 6, 9, 13, 18, 24, 32, 42, 56];
    const run = async (row, take) => {
      const [what, a, b, d] = row.split(':');
      const p = c.brain.get(boss)?.def.params ?? {};
      const speed = p.speed || 2;
      const tall = c.body.get(boss)?.height ?? 2;
      const slow = Math.sqrt(Math.max(1, tall / 1.8));
      /** So many ticks on, drawn every other, with a picture at each of `at`. */
      const film = async (at, tick = () => {}) => {
        let t = 0;
        for (const f of at) {
          if (t >= f) await drawn(true);
          while (t < f) {
            const n = Math.min(2, f - t);
            for (let i = 0; i < n; i++) tick(t + i);
            window.fxlab.skip(n / 60);
            t += n;
            look();
            await drawn(t >= f);
          }
          take(f);
        }
      };
      const spread = (n, k = 10) => Array.from({ length: k }, (_, i) => Math.round((i * n) / (k - 1)));
      if (what === 'stand') { await begin(); return film(spread(60 * Number(a ?? 4))); }
      if (what === 'ahead' || what === 'aside' || what === 'back') {
        const over = 60 * Number(a ?? 1.6);
        const [dx, dz, v] = { ahead: [0, 1, speed], aside: [1, 0, speed * Math.max(p.strafe ?? 0.5, 0.5)], back: [0, -1, 0.6 * speed] }[what];
        await begin((-dx * v * over) / 120, (-dz * v * over) / 120);
        return film(spread(over + 40), (t) => {
          if (t >= over) return;
          for (const id of [boss, me]) { const { pos } = c.transform.get(id); put(id, pos.x + (dx * v) / 60, pos.z + (dz * v) / 60); }
        });
      }
      if (what === 'dodge' || what === 'blow') {
        const move = what === 'dodge' ? 'evade' : a;
        const act = c.actor.get(boss);
        if (!act.moves[move]) throw new Error(`no blow ${move}: ${Object.keys(act.moves).join(' ')}`);
        await begin(what === 'dodge' ? -1.6 : 0);
        startMove(act, move);
        if (what === 'dodge') act.dir = { x: 1, z: 0 };
        const { frames, hit } = act.moves[move];
        const w = hit?.window;
        return film(w && w[1] < frames ? [0, 0.4 * w[0], 0.75 * w[0], w[0] - 3, w[0], (w[0] + w[1]) / 2, w[1], w[1] + 0.25 * (frames - w[1]), w[1] + 0.6 * (frames - w[1]), frames + 6].map(Math.round) : spread(frames + 8));
      }
      if (what === 'act') {
        await begin();
        g.events.emit('BodyAct', { entity: boss, act: a });
        return film(spread(Math.round(60 * Number(b ?? 3))));
      }
      if (what === 'death') {
        await begin();
        startMove(c.actor.get(boss), 'death');
        return film(spread(c.actor.get(boss).moves.death?.frames ?? 150));
      }
      await begin();
      const [part, share] = what.split('/');
      await drawn(true);
      take(0);
      strike(part, Number(share ?? 0.5), a ?? 'front', b === 'heavy', b === 'heavy' ? d : b);
      return film(WOUND.slice(1).map((f) => Math.round(f * slow * every)));
    };
    /** The motion of the bodies of creature `id` as it is now on the server `data`: put over what the game has. */
    const renewed = async (id) => {
      const { MOTIONS } = await import('/src/data/motion/bossMotion.ts');
      for (const body of data ? Object.keys(MOTIONS).filter((k) => k === id || k.startsWith(`${id}_`)) : []) {
        MOTIONS[body] = (await import(`${data}/src/data/motion/bosses/${body}.ts?t=${Date.now()}`)).MOTION;
      }
      window.creatures.models.forget({ has: () => false });
    };
    window.__life = {
      async bring(id, variant, phase, how) {
        ({ view, size, bright, closer, mid, every } = how);
        await renewed(id);
        for (const [e, f] of c.fight) resetFight(g, e, f); // the one before goes, with all it brought
        for (const e of [...c.minion.keys(), ...c.model.keys()]) if (e !== me && c.transform.has(e) && (c.minion.has(e) || creatureOf(g, e))) g.ecs.despawn(e);
        def = resolveCreature(id, variant || undefined);
        put(me, 0, 9, Math.PI);
        boss = spawnCreature(g, id, { x: 0, y: g.world.ground(0, 0), z: 0, yaw: 0 }, variant || undefined);
        Object.assign(c.brain.get(boss), { state: 'engage', target: me, cooldown: 1e6, speed: 0 }); // (it stands, looks at him, and waits)
        c.health.get(boss).hp = c.health.get(boss).max = 1e9;
        window.fxlab.skip(5); // (its arrival)
        if (phase) Object.assign(c.fight.get(boss), { phase, phasedAt: undefined });
        for (let i = 0; i < 400 && !window.creatures.models.size(boss); i++) await drawn(); // (its model is fetched)
        if (!window.creatures.models.size(boss)) throw new Error('its model was not drawn');
        window.fxlab.skip(1);
        await drawn();
      },
      parts: () => model().parts.map((p) => p.name),
      blows: () => Object.entries(c.actor.get(boss).moves).flatMap(([n, m]) => (m.hit || m.volley || m.sanity || m.slam ? [n] : [])),
      async sheet(rows, title) {
        const canvas = Object.assign(document.createElement('canvas'), { width: size * 10, height: (size + 14) * rows.length });
        const wide = view === 'player' ? Math.round((size * 9) / 16) : size;
        canvas.height = (wide + 14) * rows.length;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = '11px sans-serif';
        const faults = [];
        for (const [r, { row, life }] of rows.entries()) {
          if (window.models.switch.life !== life) { window.models.switch.life = life; window.creatures.models.forget({ has: () => false }); await drawn(); } // (every body is begun again)
          let col = 0;
          const y = r * (wide + 14);
          ctx.fillStyle = '#fd8';
          ctx.fillText(`${title}  ${row}${life ? '' : '   (before)'}`, 4, y + 11);
          try {
            await run(row, (f) => {
              const shot = window.pipeline.shot();
              const cut = view === 'player' ? [0, 0, shot.width, shot.height] : [(shot.width - shot.height) / 2, 0, shot.height, shot.height];
              ctx.drawImage(shot, ...cut, col * size, y + 14, size - 1, wide);
              ctx.fillText(`${f}`, col * size + 3, y + 25);
              col++;
            });
          } catch (e) { ctx.fillText(String(e).slice(0, 220), 4, y + 40); faults.push(`${row}: ${String(e).slice(0, 220)}`); }
        }
        return { png: canvas.toDataURL('image/png').split(',')[1], faults: [...new Set(faults)] };
      },
    };
  }, { data });
  return page;
}

const opening = await launch();
const ready = await stage(opening);
const roster = await ready.evaluate(async () => {
  const { ENTITIES } = await import('/src/data/registry.ts');
  return ENTITIES.filter((d) => d.bossScript ?? d.bossVariant?.bossScript).map((d) => ({ id: d.id, variant: d.bossScript ? '' : 'boss' }));
});
const [pages, browsers] = [[ready], [opening]];

/** Photographs what `ask` names, a sheet to each, over as many pages as it may have. */
async function take({ rest, rows, pair, name, how, jobs }) {
  const queue = (rest.includes('all') ? roster.map((b) => b.id) : rest).map((w) => {
    const [id, phase] = w.split('@');
    const found = roster.find((b) => b.id === id);
    if (!found) throw new Error(`no such boss: ${id}`);
    return { ...found, phase: Number(phase ?? 0) };
  });
  const several = queue.length > 1;
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async (_, k) => {
    if (!pages[k]) pages[k] = await stage((browsers[k] = await launch())); // (a browser to each: pages of one wait on one renderer)
    for (let b = queue.shift(); b; b = queue.shift()) {
      const began = Date.now();
      const title = `${b.id}${b.phase ? `@${b.phase}` : ''}`;
      try {
        const sheet = await pages[k].evaluate(async ({ b, rows, pair, title, how }) => {
          const l = window.__life;
          await l.bring(b.id, b.variant, b.phase, how);
          const all = rows.flatMap((r) => (r === 'parts' ? l.parts().map((p) => `${p}:front`) : r === 'blows' ? l.blows().map((m) => `blow:${m}`) : [r]));
          return l.sheet(all.flatMap((row) => (pair ? [{ row, life: false }, { row, life: true }] : [{ row, life: true }])), title);
        }, { b, rows, pair, title, how });
        writeFileSync(join(out, `${name || title}${name && several ? `_${title}` : ''}.png`), Buffer.from(sheet.png, 'base64'));
        for (const f of sheet.faults) {
          faults.push(`${title} ${f}`);
          console.log(`${title} ${f}`);
        }
        console.log(`${name || title}: ${title} done (${Math.round((Date.now() - began) / 1000)} s)`);
      } catch (e) {
        faults.push(`${title}: ${String(e).split('\n')[0]}`);
        console.log(`${title}: ${String(e).split('\n')[0]}`);
      }
    }
  }));
}

await take(first);
if (first.serve) {
  console.log('waiting');
  for await (const line of createInterface({ input: process.stdin })) {
    if (line.trim()) await take(asked(line.trim().split(/\s+/))).catch((e) => console.log(String(e).split('\n')[0]));
    console.log('waiting');
  }
}
await Promise.all(browsers.map((b) => b.close()));
if (faults.length) {
  console.error(faults.join('\n'));
  process.exitCode = 1;
}
