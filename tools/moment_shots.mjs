/**
 * Photographs a horror's other moments (2026-12-25; docs/FX_FIDELITY.md, "The other moments"), stepped by hand in the arena: its arrival and its fall
 * through their own scenes, its stance broken, laid open to a riposte, and its summoning from the investigator's shoulder. A sheet for
 * each. Needs what tools/fx_shots.mjs needs (Playwright with a Chromium, `npm run dev`; `FX_PAGE` keeps the page between runs: tools/fx_page.mjs).
 *
 *   node tools/moment_shots.mjs <out dir> [options] arrive|fall|break|open|call:<creature>[:variant] ...
 *   options: --count 9 (pictures of a scene)   --row 3   --at 2,8,20,40 (the frames of a break, an opening or a call instead)   --zoom 1.2 (times 400 x 225)
 *            --phase 1 (its fight in its second phase)   --gap 4 (metres to the investigator)   --turn 0.5 (radians the shoulder view is turned aside)   --old (the effects as they were)
 *            --from 2 --to 5 (seconds of the scene to take the pictures of)   --url http://127.0.0.1:5173
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { openFx } from './fx_page.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = args.indexOf(name);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const [count, row, zoom] = [Number(flag('--count', '9')), Number(flag('--row', '3')), Number(flag('--zoom', '1.2'))];
const [from, till, phase, gap, turn] = [flag('--from', ''), flag('--to', ''), Number(flag('--phase', '0')), flag('--gap', ''), flag('--turn', '')];
const at = flag('--at', '');
const base = flag('--url', 'http://127.0.0.1:5173');
const old = args.includes('--old');
const [out, ...wanted] = args.filter((a) => a !== '--old');
const WHAT = ['arrive', 'fall', 'break', 'open', 'call'];
if (!out || !wanted.length || wanted.some((w) => !WHAT.includes(w.split(':')[0]))) throw new Error('usage: moment_shots.mjs <out dir> [options] arrive|fall|break|open|call:<creature>[:variant] ...');
mkdirSync(out, { recursive: true });

/** The creature on the page, held still, and what steps it. */
const setUp = (page, id, phase) => page.evaluate(async ({ id, phase }) => {
  const g = window.game;
  const c = g.ecs.c;
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  const tick = () => { if (window.cinema.step(1 / 60)) window.fxlab.skip(1 / 60); else window.fxlab.pass(1 / 60); };
  const past = () => { // any scene it is in is passed over
    for (let i = 0; i < 40 && window.cinema.active; i++) {
      window.cinema.skip();
      for (let k = 0; k < 30; k++) tick();
    }
  };
  window.fxlab.look(null);
  window.fxlab.hold(true);
  past();
  const boss = [...c.model].find(([e, m]) => e !== g.player.id && m.startsWith(`creature:${id}`))[0];
  for (let i = 0; i < 60 && !window.creatures.models.size(boss); i++) await frame(); // (its model is fetched)
  c.health.get(boss).hp = c.health.get(boss).max = 1e9;
  c.health.get(g.player.id).hp = c.health.get(g.player.id).max = 1e9;
  c.brain.delete(boss); // it acts only as told
  if (phase && c.fight.has(boss)) Object.assign(c.fight.get(boss), { phase, phasedAt: undefined });
  window.fxlab.skip(4);
  await frame();
  window.__moment = { boss, frame, tick, past, height: c.body.get(boss).height, radius: c.body.get(boss).radius, name: c.dread.get(boss)?.id ?? id };
}, { id, phase });

/** The pictures of a scene (its arrival, its fall), `count` of them from `from` to `to` seconds. */
const sceneShots = (page, what, id, o) => page.evaluate(async ({ what, id, o }) => {
  const g = window.game;
  const c = g.ecs.c;
  const { boss, frame, tick, past, height, radius } = window.__moment;
  const more = await import('/src/data/cutscenesMore.ts');
  const falls = await import('/src/data/cutscenesFall.ts');
  const plain = await import('/src/data/cutscenes.ts');
  const { scaleOf } = await import('/src/data/cutscenes.ts');
  const { startMove } = await import('/src/systems/actions.ts');
  const own = c.fight.get(boss)?.id ?? id;
  const scene = what === 'arrive' ? more.arrivalOf(own, own, undefined) ?? plain.arrival(scaleOf(height), own, undefined) : falls.bespokeFall(own) ?? plain.fall(scaleOf(height));
  const [him, me] = [c.transform.get(boss), c.transform.get(g.player.id)];
  const reach = radius + (o.gap || Math.max(3, height * 0.35));
  const [x, z] = [him.pos.x + Math.sin(him.yaw) * reach, him.pos.z + Math.cos(him.yaw) * reach];
  Object.assign(me, { pos: { x, y: g.world.ground(x, z), z }, yaw: him.yaw + Math.PI, prevYaw: him.yaw + Math.PI });
  me.prev = { ...me.pos };
  window.fxlab.skip(0.1);
  await frame();
  if (what === 'fall') {
    startMove(c.actor.get(boss), 'death');
    c.health.get(boss).hp = 0;
    c.unseen.delete(boss); // (as the simulation forgets it when it dies: systems/signatures/dunwichHorror.ts)
  }
  void window.cinema.play({ ...scene, firm: true }, { target: boss });
  if (what === 'arrive') g.events.emit('BossEngaged', { entity: boss, name: own }); // (as it is woken in the game: the scene is on already, so no other is begun)
  const total = scene.shots.reduce((sum, s) => sum + s.dur, 0);
  const [a, b] = [o.from === '' ? total * 0.04 : Number(o.from), o.to === '' ? total * 0.98 : Number(o.to)];
  let done = 0;
  const shots = [];
  for (let i = 0; i < o.count; i++) {
    const t = a + ((b - a) * i) / Math.max(1, o.count - 1);
    while (done < Math.round(t * 60)) { // two ticks a picture, as fx_shots.mjs: what is shed is shed as in play
      tick();
      if (++done % 2 === 0) await frame();
    }
    await frame();
    shots.push(await window.__shoot(o.zoom, `${what} ${id} ${t.toFixed(2)} s${what === 'fall' ? ` f${c.actor.get(boss)?.frame ?? 'gone'}` : ''}`));
  }
  past();
  return shots;
}, { what, id, o });

/** The pictures of a stance broken, an opening or a summoning, at frames `frames` from the investigator's shoulder. */
const playShots = (page, what, id, frames, o) => page.evaluate(async ({ what, id, frames, o }) => {
  const g = window.game;
  const c = g.ecs.c;
  const { boss, frame, height, radius, name } = window.__moment;
  const { startMove } = await import('/src/systems/actions.ts');
  const specials = await import('/src/systems/specials.ts');
  const called = what === 'call';
  const gap = o.gap || Math.max(1.8, height * 0.3) + (called ? 3 : 0);
  window.fxlab.target(name);
  window.fxlab.place({ dist: radius + gap });
  const turn = o.turn === '' ? (height < 3.2 ? 0.7 : 0.25) : Number(o.turn);
  window.fxlab.look({ yaw: turn, dist: radius + gap + (called ? 5 : 3), up: 2.2 + height * 0.05, aim: Math.min(height * 0.45, 1 + gap * 0.3), fov: called ? 62 : 48 });
  window.fxlab.skip(0.1);
  await frame();
  const a = c.actor.get(boss);
  const hit = (outcome, damage) => g.events.emit('Hit', { attacker: g.player.id, target: boss, outcome, damage });
  let calls = 0;
  if (what === 'break') {
    startMove(a, 'stagger');
    hit('stagger', 60);
  } else if (what === 'open') {
    startMove(a, 'parried');
    hit('interrupted', 40);
  } else {
    const move = Object.keys(a.moves).find((m) => a.moves[m].effect?.kind === 'summon');
    if (move) {
      startMove(a, move);
      calls = a.moves[move].effect.window[0];
    }
  }
  let done = 0;
  let waits = called;
  const shots = [];
  for (const f of frames) {
    while (done < f + calls) {
      const n = Math.min(2, f + calls - done);
      window.fxlab.skip(n / 60);
      done += n;
      if (waits && done >= calls) { // (its own summons, as its phase has them; what no blow of its calls up comes as its phase begins)
        waits = false;
        if (![...c.minion.values()].includes(boss)) for (const who of specials.summonsOf(g, boss).slice(0, 2)) specials.summon(g, boss, who);
        for (const m of c.minion.keys()) c.brain.delete(m);
      }
      await frame();
    }
    shots.push(await window.__shoot(o.zoom, `${what} ${id} f${f}`));
  }
  for (const m of [...c.minion.keys()]) g.ecs.despawn(m);
  return shots;
}, { what, id, frames, o });

/** The pictures on one sheet, `row` to a row. */
const sheet = async (page, name, shots) => {
  const url = await page.evaluate(async ({ shots, row }) => {
    const pics = [];
    for (const { url, label } of shots) {
      const im = new Image();
      im.src = url;
      await im.decode();
      pics.push({ im, label });
    }
    const [w, h] = [pics[0].im.width, pics[0].im.height + 14];
    const cv = Object.assign(document.createElement('canvas'), { width: w * Math.min(row, pics.length), height: h * Math.ceil(pics.length / row) });
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#eee';
    pics.forEach(({ im, label }, i) => {
      const [x, y] = [(i % row) * w, Math.floor(i / row) * h];
      ctx.drawImage(im, x, y + 14);
      ctx.fillText(label, x + 4, y + 11);
    });
    return cv.toDataURL('image/png');
  }, { shots, row });
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
};

const FRAMES = { break: [1, 4, 9, 16, 26, 44], open: [1, 5, 12, 30, 60, 90], call: [-24, -4, 3, 10, 20, 40] };
for (const w of wanted) {
  const [what, id, variant = ''] = w.split(':');
  const began = Date.now();
  const { page, close } = await openFx(base, id, { variant, old });
  await page.evaluate(() => {
    window.__shoot = async (zoom, label) => {
      await window.__see(1);
      const cv = Object.assign(document.createElement('canvas'), { width: Math.round(400 * zoom), height: Math.round(225 * zoom) });
      cv.getContext('2d').drawImage(window.pipeline.shot(), 0, 0, cv.width, cv.height);
      const cost = {};
      window.scene.traverse((o) => { if (o.name?.startsWith('fx:') && o.visible) cost[o.name.slice(3)] = (cost[o.name.slice(3)] ?? 0) + (o.count ?? 1); });
      return { url: cv.toDataURL('image/png'), label: `${label}  ${JSON.stringify(cost)}` };
    };
  });
  await setUp(page, id, phase);
  const o = { count, from, to: till, gap: Number(gap), zoom, turn };
  const shots = what === 'arrive' || what === 'fall' ? await sceneShots(page, what, id, o) : await playShots(page, what, id, at ? at.split(',').map(Number) : FRAMES[what], o);
  await sheet(page, `${what}_${id}${variant ? `_${variant}` : ''}`, shots);
  console.log(`${w}: ${Math.round((Date.now() - began) / 1000)} s`);
  await close();
}
