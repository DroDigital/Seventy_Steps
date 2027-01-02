/**
 * Records what is heard of the piping at the Court (docs/OUTSIDENESS.md 4.6, point 5) in the running game, in real time, as it goes to the loudspeakers: on the way from the last sign to the gate; and in his fight, with each of
 * its changes, to its end, how the flutes run down then, the silence, and the last couplet. Nothing is drawn. Needs Playwright (`PLAYWRIGHT_MODULE`) and `ffmpeg`; serves the tree itself. About eight minutes.
 *
 *   node tools/court_hear.mjs <out dir> [--only way|fight] [--part 14] [--url u] [--quick]
 *
 * `way.wav` and `fight.wav` are the whole of it, with a picture (`.png`) and the second of every mark (`.json`); what is printed is which recordings were played and when, and how loud each quarter of a second was.
 *   --part    seconds of each part of the fight
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ear, wait } from './claim/ear.mjs';
import { keep } from './heard.mjs';
import { made } from './shot_page.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
if (!args[0] || args[0].startsWith('--')) throw new Error('usage: court_hear.mjs <out dir> [--only way|fight] (the top of this file)');
const out = resolve(args[0]);
mkdirSync(out, { recursive: true });
const [only, part] = [flag('--only', ''), Number(flag('--part', '14'))];

const { page, lap, until, fetched, paced, close } = await ear(args);
const mark = (what) => page.evaluate((w) => window.heard.mark(w), what);
/** He has seen that night, nothing can kill him, nothing hunts him but who sleeps there, and he stands `at` a place of the Court, looking at the other. */
const stands = async (at) => {
  await page.evaluate(async (at) => {
    const g = window.game;
    const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
    for (const key of [...HINT_IDS.map((id) => HINT_KEPT + id), 'claim', 'claim.told', 'claim.page']) g.overworld.told.add(key);
    const { priorOf } = await import('/src/systems/sealCount.ts');
    for (let before = priorOf('azathoth'); before; before = priorOf(before)) g.overworld.slain.add(`boss:${before}`); // (until they have fallen his place stands empty)
    const [{ fluteCourt }, { worldLayout }, { teleport }] = [await import('/src/world/courtFlutes.ts'), await import('/src/world/placements.ts'), await import('/src/systems/checkpoints.ts')];
    const court = fluteCourt('court_centre');
    const sign = worldLayout().signs.find((s) => s.id === 'beyond_court');
    const [dx, dz] = [court.gate.x - court.x, court.gate.z - court.z];
    window.__court = { sign: { x: sign.x + 2, z: sign.z + 5 }, gate: { x: court.gate.x + (dx / Math.hypot(dx, dz)) * 6, z: court.gate.z + (dz / Math.hypot(dx, dz)) * 6 }, inside: { x: court.x + dx * 0.5, z: court.z + dz * 0.5 }, middle: court };
    const [me, to] = [window.__court[at], at === 'sign' ? window.__court.gate : court];
    teleport(g, { x: me.x, z: me.z, yaw: Math.atan2(to.x - me.x, to.z - me.z) });
    g.ecs.c.health.get(g.player.id).immortal = true;
    const { setSanity } = await import('/src/systems/sanity.ts');
    window.__gone ??= setInterval(() => {
      for (const id of [...g.ecs.c.brain.keys()]) if (id !== g.player.id && !g.ecs.c.fight.has(id)) g.ecs.despawn(id);
      const h = g.ecs.c.health.get(g.player.id); // (whole in body and mind, or his own heart near death and what a failing mind hears would be in it)
      h.hp = h.max;
      setSanity(g, 100);
    }, 200);
    window.world.update(me.x, me.z, 300000);
  }, at);
  await made(page);
};

try {
  if (only !== 'fight') {
    await stands('sign');
    await fetched();
    await page.evaluate(() => window.heard.forget());
    const pace = await paced();
    await mark('at the last sign');
    await page.evaluate(() => new Promise((done) => { // (led along, at his walking pace, by the game's own clock)
      const [g, { sign, gate }] = [window.game, window.__court];
      const [from, metres, me] = [g.frame, Math.hypot(gate.x - sign.x, gate.z - sign.z), g.ecs.c.transform.get(g.player.id)];
      let told = false;
      g.events.on('WayOmen', () => void (told ||= (window.heard.mark('the board'), true)));
      const step = () => {
        const s = Math.min(1, ((g.frame - from) / 60) * (4.2 / metres));
        const [x, z] = [sign.x + (gate.x - sign.x) * s, sign.z + (gate.z - sign.z) * s];
        Object.assign(me.pos, { x, y: g.world.ground(x, z), z });
        Object.assign(me.prev, me.pos);
        if (s < 1) requestAnimationFrame(step);
        else done();
      };
      step();
    }));
    await mark('before the gate');
    await wait(45);
    await mark('the end');
    await pace();
    writeFileSync(`${out}/way.json`, JSON.stringify(await keep(page, 'way', { out, before: 0, after: 0, say: lap }), null, 1));
  }
  if (only !== 'way') {
    await stands('inside');
    await until('his fight', () => [...window.game.ecs.c.fight.values()].some((f) => f.id === 'azathoth' && f.engaged) && !window.game.cutscene, 120);
    await fetched();
    await page.evaluate(() => window.heard.forget());
    const pace = await paced();
    await mark('the fight');
    await wait(part);
    const parts = await page.evaluate(() => [...window.game.ecs.c.fight.values()].find((f) => f.id === 'azathoth').script.phases.length);
    for (let n = 1; n < parts; n++) {
      await page.evaluate((n) => {
        const { fight, health } = window.game.ecs.c;
        const [e, f] = [...fight].find(([, f]) => f.id === 'azathoth');
        const h = health.get(e);
        h.hp = h.max * (f.script.phases[n].hpBelow - 0.005);
        window.heard.mark(`change ${n}`);
      }, n);
      await wait(part);
    }
    await page.evaluate(async () => {
      const g = window.game;
      const { strike } = await import('/src/systems/combat.ts');
      const [e] = [...g.ecs.c.fight].find(([, f]) => f.id === 'azathoth');
      const blow = { damage: 99999, poise: 0, guard: 0, hitstop: 2, parryable: false, interrupts: false };
      for (let i = 0; i < 6 && g.ecs.c.health.get(e)?.hp > 0; i++) strike(g, g.player.id, e, blow);
      g.events.on('Sung', () => window.heard.mark('one of them begins again'));
    });
    await until('his fall', () => window.game.overworld.slain.has('boss:azathoth'), 60);
    await mark('he sleeps');
    await until('the card of what he leaves', () => !!document.querySelector('.found'), 30); // (the world is held while it is read, src/ui/findCard.ts: whoever plays puts it away)
    await mark('the card');
    await wait(3);
    await page.keyboard.press('Escape');
    await until('the card is put away', () => !document.querySelector('.found'), 10);
    await mark('the card is put away');
    await until('the last couplet', () => window.game.overworld.told.has('sung:5'), 150);
    await mark('its end');
    await pace();
    await wait(12);
    writeFileSync(`${out}/fight.json`, JSON.stringify(await keep(page, 'fight', { out, before: 1, after: 11, say: lap }), null, 1));
  }
} finally {
  await close();
}
process.exit(0);
