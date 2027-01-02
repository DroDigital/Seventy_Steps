/**
 * Photographs the world's own life from the game itself (2026-12-31): what crosses its sky (render/skyLife.ts). Each subject is
 * `sky:<region>:<x>:<z>:<what>`: the investigator stands at (x, z) of the region (metres from its south-west corner, as tools/town_shots.mjs has it)
 * and one pass of `what` (a roster creature's id of data/fauna.ts SKY_VISITORS, or a small life's, for a flock) goes over, the same each time. A
 * row of pictures is taken of it as it goes by, a third of a second apart. Or `low:<region>:<critter>:<n>`: the n-th small life of a kind there
 * (data/fauna.ts, where world/haunts.ts keeps it, or `low:<region>:<critter>:<x>,<z>`: the one nearest a spot), from beside the investigator, who
 * stands `--back` metres from it and does not frighten it, until picture `--fright` of the row, when a shot does: then the eye follows it. A bat or
 * a moth is followed all the way. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`) and `npm run dev`.
 *
 * One of a company of the ground (data/herds.ts: a rabbit, a deer) is the n-th company of its kind; `--game` looks at it as the one who plays does, over the
 * investigator's shoulder, from `--back` metres off.
 *
 * One that keeps a round (data/rounds.ts: a fox): `round:<region>:<critter>:<n>:<what>`, the n-th of its rounds there, the investigator `--back` metres from a place of
 * it. `what` is what it does there: a clip it has (`sit`), `go` (the eye goes along beside it), `bolt` (it is come upon, and goes: the eye follows), or `live` (nobody
 * tells it anything: what it does by itself with somebody standing there).
 *
 *   node tools/life_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--phase 0.35] [--fov 40] [--frames 6] [--every 0.35] [--from 6.2] [--quick]
 *        [--away 2.2] [--back 4] [--round 0] [--wary 1] [--fright 2] [--game] [--eye 0.5] [--look 0.22] [--who 0] <subject> ...
 * `--wary`: from which picture on those of a company have seen whoever is there (and do not go). `--eye`: metres over it the eye is, `--look`: how far up it that looks (both less for what is small and low), `--who`: which of a company, from its middle out.
 */

import { mkdirSync } from 'node:fs';
import { blind, drawn, openGame, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: life_shots.mjs <out dir> [--url u] sky:region:x:z:what | low:region:critter:n ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const [phase, fov, frames, every, from] = [['--phase', 0.35], ['--fov', 40], ['--frames', 6], ['--every', 0.35], ['--from', 6.2]].map(([n, v]) => Number(flag(n, v)));
const [away, back, round, fright, wary] = [['--away', 2.2], ['--back', 4], ['--round', 0], ['--fright', 99], ['--wary', 99]].map(([n, v]) => Number(flag(n, v)));
const [eyeUp, lookUp, who] = [['--eye', 0.5], ['--look', 0.22], ['--who', 0]].map(([n, v]) => Number(flag(n, v)));
const subjects = args.slice(1).filter((a) => /^sky:\w+:[\d.]+:[\d.]+:\w+$/.test(a) || /^low:\w+:\w+:[\d.,]+$/.test(a) || /^round:\w+:\w+:\d+:\w+(@\d+)?$/.test(a));
const page0 = pageOptions(args); // --near, --settle, --quick (tools/shot_page.mjs)
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ phase }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  window.settings.fxCap = 0;
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  setInterval(() => { // the night held at the hour asked
    const g = window.game;
    if (!g.overworld) return;
    const need = (phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
  }, 100);
  const cam = window.camera; // a camera of the script's own, over the game's (tools/town_shots.mjs)
  const original = cam.updateMatrixWorld.bind(cam);
  const where = cam.getWorldPosition.bind(cam);
  cam.getWorldPosition = (t) => { const v = window.__cam; return v ? t.set(...v.pos) : where(t); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
    original(force);
  };
}, { phase });

/** One pass over the sky. */
async function overhead(subject) {
  const [, region, x, z, what] = subject.split(':');
  await page.evaluate(async ({ region, x, z, what, fov }) => {
    const g = window.game;
    const { REGIONS } = await import('/src/data/regions.ts');
    const { regionRect } = await import('/src/world/worldMap.ts');
    const { teleport } = await import('/src/systems/checkpoints.ts');
    const { SKY_VISITORS } = await import('/src/data/fauna.ts');
    const { FAUNA } = await import('/src/data/tuning.ts');
    const r = regionRect(REGIONS.find((q) => q.id === region));
    const [px, pz] = [r.x0 + Number(x), r.z0 + Number(z)];
    teleport(g, { x: px, z: pz, yaw: 0 });
    g.ecs.c.health.get(g.player.id).immortal = true;
    window.__visitors ??= Object.fromEntries(Object.entries(SKY_VISITORS).map(([k, v]) => [k, [...v]]));
    for (const list of Object.values(SKY_VISITORS)) list.length = 0;
    const visitor = window.__visitors[region].find((v) => v.shape === what || v.flock === what);
    FAUNA.passBy.splice(0, 2, 12, 12);
    window.__pass = { list: SKY_VISITORS[region], visitor: { ...visitor, every: [0, 0], height: [10, 10] } };
    const eye = [px + 1.5, g.world.ground(px, pz) + 1.7, pz]; // (clear of the brim of their hat)
    window.__cam = { pos: eye, at: [px + 12, g.world.ground(px, pz) + 10, pz], fov };
  }, { region, x, z, what, fov });
  await settle(page, page0.settle);
  await blind(page, true);
  await page.evaluate(({ from }) => { // it sets out, and is hurried on to where the row begins (each step is a tenth of a second at the most)
    const random = Math.random;
    let k = 0;
    Math.random = () => 0.5 + 0.001 * (k = (k + 1) % 5); // the same pass each time
    const { list, visitor } = window.__pass;
    const now = performance.now() / 1000 + 1e5;
    list.push(visitor);
    window.life.update(window.camera, now, false, 1);
    window.life.update(window.camera, now + 0.1, false, 1);
    list.length = 0;
    Math.random = random;
    for (let t = 0.2; t < from; t += 0.1) window.life.update(window.camera, now + t, false, 1);
    window.__now = now + from;
  }, { from });
  for (let i = 0; i < frames; i++) {
    await page.evaluate((every) => {
      for (let t = 0; t < every - 1e-6; t += 0.1) window.life.update(window.camera, (window.__now += 0.1), false, 1);
    }, i ? every : 0);
    await blind(page, false);
    await drawn(page, 1);
    await blind(page, true); // (it waits where it is while the picture is written)
    const file = `${out}/${region}_${what}_${i}.png`;
    await page.screenshot({ path: file, timeout: 300000 });
    console.log(file);
  }
}

/** One small life where it keeps. */
async function low(subject) {
  const [, region, critter, which] = subject.split(':');
  const name = `${region}_${critter}_${which.replace(',', '_')}`;
  const found = await page.evaluate(async ({ region, critter, which, back, round }) => {
    const g = window.game;
    const { REGIONS } = await import('/src/data/regions.ts');
    const { regionRect, chunkOf } = await import('/src/world/worldMap.ts');
    const { teleport } = await import('/src/systems/checkpoints.ts');
    const { nestsOf } = await import('/src/world/haunts.ts');
    const { herdsIn } = await import('/src/world/herds.ts');
    const { CRITTERS } = await import('/src/data/fauna.ts');
    for (const id of Object.keys(CRITTERS)) if (id.startsWith(critter)) CRITTERS[id].startle = 0; // (and those of its kind that go with it)
    const r = regionRect(REGIONS.find((q) => q.id === region));
    const nests = [];
    for (let cx = chunkOf(r.x0) - 2; cx < chunkOf(r.x1) + 2; cx++) for (let cz = chunkOf(r.z0) - 2; cz < chunkOf(r.z1) + 2; cz++) nests.push(...nestsOf(cx, cz).filter((n) => n.critter === critter), ...herdsIn(cx, cz).filter((h) => h.rule.critter === critter));
    const spot = which.includes(',') ? { x: r.x0 + Number(which.split(',')[0]), z: r.z0 + Number(which.split(',')[1]) } : nests[Number(which)];
    if (!spot) return undefined;
    let a = ((spot.seed ?? 0) % 628) / 100;
    if (spot.rule?.ground.depth) { // one that wades is looked at from the land
      const { ground } = await import('/src/world/herds.ts');
      const ways = Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8);
      a = ways.reduce((p, q) => (ground(spot.x + Math.sin(q) * back, spot.z + Math.cos(q) * back) > ground(spot.x + Math.sin(p) * back, spot.z + Math.cos(p) * back) ? q : p));
    }
    a += (round * Math.PI) / 180;
    const from = { x: spot.x + Math.sin(a) * back, z: spot.z + Math.cos(a) * back };
    window.__cam = undefined;
    teleport(g, { ...from, yaw: a + Math.PI });
    g.ecs.c.health.get(g.player.id).immortal = true;
    window.__low = { spot, critter, a };
    return { x: spot.x - r.x0, z: spot.z - r.z0, of: nests.length };
  }, { region, critter, which, back, round });
  if (!found) return console.log(`${subject}: no such one`);
  await settle(page, page0.settle);
  await blind(page, true);
  const kept = await page.evaluate(async ({ away, fov, game, eyeUp, lookUp, who }) => {
    const { spot, critter, a } = window.__low;
    const about = () => window.life.fauna.lives().filter((l) => l.nest.critter === critter && !l.pass && Math.hypot(l.nest.x - spot.x, l.nest.z - spot.z) < (l.company ? 20 : 6));
    window.__now ??= performance.now() / 1000 + 1e5;
    if (!window.__held) { // the game's own frames move nothing on: a bat is where the row has brought it as the picture is drawn
      const own = window.life.update.bind(window.life);
      window.__held = true;
      window.life.update = (camera, _time, hidden, ...more) => own(camera, window.__now, hidden, ...more);
    }
    for (let i = 0; i < 1500 && (!about().length || about().some((l) => l.waiting)); i++) window.life.update(window.camera, (window.__now += 1 / 60), false, 1); // (till they are set down on what is drawn)
    const near = about().filter((l) => !l.waiting).sort((p, q) => Math.hypot(p.nest.x - spot.x, p.nest.z - spot.z) - Math.hypot(q.nest.x - spot.x, q.nest.z - spot.z));
    const l = near[Math.min(who, near.length - 1)];
    if (!l) return undefined;
    Object.assign(window.__low, { l });
    window.__aim = () => {
      if (game) return;
      const flies = !['perch', 'prowl', 'scurry', 'herd'].includes(l.def.habit) || l.mode === 'flee';
      const great = l.def.size > 0.7; // (a deer is looked in the eye, and seen whole)
      const lift = l.def.habit === 'orbit' ? 0.1 : great ? l.def.size * 0.5 : lookUp;
      const at = [l.x, l.y + lift, l.z];
      const tall = great ? l.def.size * 0.55 : eyeUp;
      const eye = flies && l.mode === 'flee' && window.__cam ? window.__cam.pos : [l.x + Math.sin(a + 0.35) * away, l.y + tall, l.z + Math.cos(a + 0.35) * away];
      eye[1] = Math.max(eye[1], window.game.world.ground(eye[0], eye[2]) + Math.min(0.35, tall * 0.8));
      window.__cam = { pos: eye, at, fov };
    };
    for (let i = 0; i < 45; i++) window.life.update(window.camera, (window.__now += 1 / 30), false, 1); // (and wholly there)
    window.__aim();
    return { x: l.x, y: l.y, z: l.z, mode: l.mode };
  }, { away, fov, game: args.includes('--game'), eyeUp, lookUp, who });
  if (!kept) {
    await blind(page, false);
    return console.log(`${subject}: none is about`);
  }
  console.log(subject, JSON.stringify(found), JSON.stringify(kept));
  for (let i = 0; i < frames; i++) {
    await page.evaluate(async ({ every, startled, warned }) => {
      const { l } = window.__low;
      if (warned) Object.assign((await import('/src/data/fauna.ts')).CRITTERS[l.nest.critter], { startle: 0.01, watch: 30 });
      if (startled) {
        const { startle } = await import('/src/render/critterLife.ts');
        const { CRITTERS } = await import('/src/data/fauna.ts');
        for (const o of l.company?.all ?? [l]) CRITTERS[o.nest.critter].startle = 6;
        const me = window.game.ecs.c.transform.get(window.game.player.id).pos;
        startle(l, me, window.__now);
        for (const o of l.company?.all ?? [l]) CRITTERS[o.nest.critter].startle = 0;
      }
      for (let t = 0; t < every - 1e-6; t += 1 / 30) window.life.update(window.camera, (window.__now += 1 / 30), false, 1);
      window.__aim();
    }, { every: i ? every : 0, startled: i === fright, warned: i >= wary && i !== fright });
    await blind(page, false);
    await drawn(page, 1);
    await blind(page, true);
    const file = `${out}/${name}_${i}.png`;
    await page.screenshot({ path: file, timeout: 300000 });
  }
  console.log(`${out}/${name}_*.png`);
  await blind(page, false);
}

/** One that keeps a round, at a place of it. */
async function onRound(subject) {
  const [, region, critter, which, told] = subject.split(':');
  const [what, stop] = told.split('@');
  const name = `${region}_${critter}_${which}_${told.replace('@', '_')}`;
  const found = await page.evaluate(async ({ region, critter, which, stop, back }) => {
    const g = window.game;
    const { REGIONS } = await import('/src/data/regions.ts');
    const { regionRect } = await import('/src/world/worldMap.ts');
    const { teleport } = await import('/src/systems/checkpoints.ts');
    const { roundsBy } = await import('/src/world/rounds.ts');
    const { sightClear, wayClear } = await import('/src/world/wayClear.ts');
    const { standable } = await import('/src/world/terrain.ts');
    const r = regionRect(REGIONS.find((q) => q.id === region));
    const rounds = new Set();
    for (let x = r.x0 + 20; x < r.x1; x += 40) for (let z = r.z0 + 20; z < r.z1; z += 40) for (const q of roundsBy(x, z, 30)) if (q.rule.critter === critter) rounds.add(q);
    const q = [...rounds][Number(which)];
    if (!q) return undefined;
    const k = stop === undefined ? Math.floor(q.stops.length / 2) : Number(stop) % q.stops.length;
    const spot = q.stops[k];
    let a = 0;
    for (let n = 0; n < 24; n++) { // stood where it is seen from
      a = (n * Math.PI) / 12;
      const [x, z] = [spot.x + Math.sin(a) * back, spot.z + Math.cos(a) * back];
      if (standable(x, z) && sightClear(x, z, spot.x, spot.z) && wayClear(x, z, x + 0.01, z)) break;
    }
    window.__cam = undefined;
    teleport(g, { x: spot.x + Math.sin(a) * back, z: spot.z + Math.cos(a) * back, yaw: a + Math.PI });
    g.ecs.c.health.get(g.player.id).immortal = true;
    window.__round = { q, k, spot, a };
    return { x: spot.x - r.x0, z: spot.z - r.z0, of: rounds.size, stops: q.stops.length };
  }, { region, critter, which, stop, back });
  if (!found) return console.log(`${subject}: no such one`);
  await settle(page, page0.settle);
  await blind(page, true);
  const kept = await page.evaluate(async ({ what, critter, fov, away, game }) => {
    const { q, k, spot, a } = window.__round;
    const { CRITTERS } = await import('/src/data/fauna.ts');
    window.__startle ??= CRITTERS[critter].startle;
    CRITTERS[critter].startle = what === 'live' || what === 'bolt' ? window.__startle : 0;
    window.__now ??= performance.now() / 1000 + 1e5;
    if (!window.__held) {
      const own = window.life.update.bind(window.life);
      window.__held = true;
      window.life.update = (camera, _time, hidden, ...more) => own(camera, window.__now, hidden, ...more);
    }
    const mine = () => window.life.fauna.lives().find((l) => l.rover?.round === q || (l.rover && Math.hypot(l.rover.round.x - q.x, l.rover.round.z - q.z) < 1));
    for (let i = 0; i < 600 && !mine(); i++) window.life.update(window.camera, (window.__now += 1 / 60), false, 1);
    const l = mine();
    if (!l) return undefined;
    const clip = !['go', 'bolt', 'live'].includes(what);
    Object.assign(l, { x: spot.x, y: spot.y, z: spot.z, vx: 0, vz: 0, seen: 1, mode: 'rest', t: 0, act: clip ? what : 'stand', wait: clip ? 60 : what === 'bolt' ? 2 : 0.05, gait: undefined, face: a + (what === 'pounce' || what === 'bolt' ? 1.5 : 0.9), minded: what === 'go' });
    Object.assign(l.rover, { at: k, from: k, plan: [], todo: what === 'pounce' ? [] : [], pace: 0, saw: what === 'live' ? -1e9 : 1e12, wary: -1e9, glanced: false });
    window.__aim = () => {
      if (game) return;
      const goes = what === 'go' || what === 'live' || (what === 'bolt' && l.mode !== 'flee' && !l.act?.startsWith('glance'));
      const held = window.__cam && !goes && !clip;
      const b = goes && l.mode !== 'rest' ? l.face + 1.35 : a + 0.35;
      const eye = held ? window.__cam.pos : [l.x + Math.sin(b) * away, l.y + 0.5, l.z + Math.cos(b) * away];
      eye[1] = Math.max(eye[1], window.game.world.ground(eye[0], eye[2]) + 0.45);
      window.__cam = { pos: eye, at: [l.x, l.y + 0.22, l.z], fov };
    };
    window.__it = l;
    for (let i = 0; i < (what === 'pounce' ? 14 : 30); i++) {
      window.life.update(window.camera, (window.__now += 1 / 30), false, 1);
      if (what === 'go') l.minded = true;
    }
    window.__aim();
    return { x: l.x, y: l.y, z: l.z, mode: l.mode, act: l.act };
  }, { what, critter, fov, away, game: args.includes('--game') });
  if (!kept) {
    await blind(page, false);
    return console.log(`${subject}: none is about`);
  }
  console.log(subject, JSON.stringify(found), JSON.stringify(kept));
  for (let i = 0; i < frames; i++) {
    const at = await page.evaluate(async ({ every, what, startled }) => {
      const l = window.__it;
      if (startled && what === 'bolt') {
        const { bolt } = await import('/src/render/roundLife.ts');
        bolt(l, window.game.ecs.c.transform.get(window.game.player.id).pos, window.__now);
      }
      for (let t = 0; t < every - 1e-6; t += 1 / 60) {
        if (what === 'go') l.minded = true;
        window.life.update(window.camera, (window.__now += 1 / 60), false, 1);
      }
      window.__aim();
      const me = window.game.ecs.c.transform.get(window.game.player.id).pos;
      return [l.mode, l.act ?? l.gait, Math.hypot(l.vx, l.vz).toFixed(2), `${Math.hypot(l.x - me.x, l.z - me.z).toFixed(1)} m off`, `seen ${l.seen.toFixed(2)}`].join(' ');
    }, { every: i ? every : 0, what, startled: i === Math.min(fright, 1) });
    await blind(page, false);
    await drawn(page, 1);
    await blind(page, true);
    await page.screenshot({ path: `${out}/${name}_${i}.png`, timeout: 300000 });
    console.log(`${name}_${i}.png: ${at}`);
  }
  await blind(page, false);
}

for (const subject of subjects) await (subject.startsWith('sky:') ? overhead(subject) : subject.startsWith('round:') ? onRound(subject) : low(subject));
await browser.close();
