/**
 * Photographs the scenes of the bosses' changes of phase from the running game (2026-12-25; data/cutscenesPhase*.ts), stepped by hand:
 * the boss is met in the arena, its arrival passed over, wounded into the change with the investigator `--gap` metres before it, and
 * the scene played frame by frame. A sheet for each: a row for each of its shots, near its start, its middle and its end.
 * Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/boss_shots.mjs) and the dev server (`npm run dev`).
 *
 *   node tools/phase_shots.mjs <out dir> [--gap 2] [--jobs 2] [--width 400] [--url u] <boss>[@<phase>] ... | all
 *
 * `hastur` is all of its changes, `hastur@2` the one into its third phase. The game is loaded once; then some ten seconds a scene with a software renderer.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = args.indexOf(name);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const [gap, jobs, width] = [Number(flag('--gap', '2')), Number(flag('--jobs', '2')), Number(flag('--width', '400'))];
const base = flag('--url', 'http://127.0.0.1:5173');
const [out, ...wanted] = args;
if (!out || !wanted.length) throw new Error('usage: phase_shots.mjs <out dir> [--gap 2] [--jobs 2] [--width 400] <boss>[@<phase>] ... | all');
mkdirSync(out, { recursive: true });

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const launch = () => chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });

/** Which bosses there are, and how many changes each has. */
const roster = await (async () => {
  const browser = await launch();
  const page = await browser.newPage();
  await page.goto(`${base}/?bestiary`);
  const list = await page.evaluate(async () => {
    const { ENTITIES } = await import('/src/data/registry.ts');
    return ENTITIES.filter((d) => d.bossScript ?? d.bossVariant?.bossScript).map((d) => ({ id: d.id, variant: d.bossScript ? '' : 'boss', changes: (d.bossScript ?? d.bossVariant.bossScript).phases.length - 1 }));
  });
  await browser.close();
  return list;
})();
const queue = roster.flatMap((b) => {
  const phases = Array.from({ length: b.changes }, (_, i) => i + 1).filter((k) => wanted.includes('all') || wanted.includes(b.id) || wanted.includes(`${b.id}@${k}`));
  return phases.length ? [{ ...b, phases }] : [];
});
if (!queue.length) throw new Error(`no such boss: ${wanted.join(', ')}`);

/** A page with the game held still in the arena, which steps when told. */
async function stage(browser, first) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => faults.push(String(e).slice(0, 300)));
  await page.goto(`${base}/?spawn=${first.id}${first.variant ? `&variant=${first.variant}` : ''}&debug`);
  await page.waitForFunction(() => window.game && window.cinema && window.fxlab, null, { timeout: 240000 });
  await page.evaluate((scale) => {
    window.fxlab.hold(true);
    window.settings.fxCap = 0; // no distortion of a failing mind over the picture
    window.settings.resolution = scale;
    document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')); // (the debug panel)
    const g = window.game;
    g.ecs.c.health.get(g.player.id).immortal = true;
    const frame = () => new Promise((done) => requestAnimationFrame(done)); // (the game's own frame was asked for before this one: it has been drawn)
    /** A frame drawn, and once more if a creature in it has only then come by the pictures it wears (render/models/modelSheet.ts): stepped by hand, a scene passes in fewer frames than they take to be handed over. */
    const drawn = async () => {
      await frame();
      if (!window.creatures?.models?.stats.making) return;
      while (window.creatures.models.stats.making) await frame();
      await frame();
    };
    const frames = (n) => { for (let i = 0; i < n; i++) if (window.cinema.step(1 / 60)) window.fxlab.skip(1 / 60); };
    const past = () => { for (let i = 0; i < 400 && window.cinema.active; i++) { window.cinema.skip(); frames(10); } };
    window.__photo = { drawn, frames, past };
  }, width > 400 ? 2 : 1);
  return page;
}

async function photograph(page, { id, variant, phases }) {
  await page.evaluate(async ({ id, variant }) => {
    const { resetFight } = await import('/src/systems/bossFight.ts');
    const { creatureOf, spawnCreature } = await import('/src/systems/creatures.ts');
    const g = window.game;
    const c = g.ecs.c;
    for (const [e, f] of c.fight) resetFight(g, e, f); // the one before goes, with all it brought
    for (const e of [...c.minion.keys(), ...c.model.keys()]) if (e !== g.player.id && c.transform.has(e) && (c.minion.has(e) || creatureOf(g, e))) g.ecs.despawn(e);
    const me = c.transform.get(g.player.id);
    const boss = spawnCreature(g, id, { x: 0, y: g.world.ground(0, 0), z: 0, yaw: 0 }, variant || undefined);
    Object.assign(me, { pos: { x: 4, y: g.world.ground(4, 7), z: 7 }, yaw: Math.PI, prevYaw: Math.PI }); // (off the four quarters, where what an arena raises stands)
    me.prev = { ...me.pos };
    Object.assign(c.brain.get(boss), { state: 'engage', target: g.player.id, cooldown: 1e6, speed: 0 });
    window.__photo.boss = boss;
    const { frames, past, drawn } = window.__photo;
    frames(1);
    past();
    for (let i = 0; i < 40 && !window.creatures.models.size(boss); i++) await drawn(); // its model is fetched
  }, { id, variant });
  for (let k = 1; k <= Math.max(...phases); k++) {
    const sheet = await page.evaluate(async ({ id, k, gap, width, taken }) => {
      const { drawn, frames, past, boss } = window.__photo;
      const { phaseScene } = await import('/src/data/cutscenesPhase.ts');
      const g = window.game;
      const c = g.ecs.c;
      const fight = c.fight.get(boss);
      Object.assign(c.brain.get(boss), { cooldown: 1e6, speed: 0 }); // (it stands, and waits)
      const [him, me] = [c.transform.get(boss), c.transform.get(g.player.id)];
      const away = Math.atan2(me.pos.x - him.pos.x, me.pos.z - him.pos.z);
      const reach = (c.body.get(boss)?.radius ?? 1) + gap;
      const spot = { x: him.pos.x + Math.sin(away) * reach, z: him.pos.z + Math.cos(away) * reach };
      Object.assign(me, { pos: { ...spot, y: g.world.ground(spot.x, spot.z) }, yaw: away + Math.PI });
      me.prev = { ...me.pos };
      Object.assign(him, { yaw: away, prevYaw: away });
      const mover = c.mover.get(boss);
      if (mover) mover.face = away;
      await drawn();
      const health = c.health.get(boss);
      health.hp = Math.round(health.max * fight.script.phases[k].hpBelow * 0.98);
      for (let i = 0; i < 30 && window.cinema.sceneId !== `phase:${id}:${k}`; i++) frames(1);
      if (window.cinema.sceneId !== `phase:${id}:${k}`) return { error: `its scene did not begin (${window.cinema.sceneId || 'none'}; phase ${fight.phase})` };
      const { shots } = phaseScene(id, k);
      const total = shots.reduce((sum, s) => sum + s.dur, 0);
      const height = Math.round((width * 9) / 16);
      const canvas = Object.assign(document.createElement('canvas'), { width: width * 3, height: height * shots.length });
      const ctx = canvas.getContext('2d');
      ctx.font = '12px monospace';
      let done = 0;
      let from = 0;
      const to = async (t) => { // on to `t` seconds in, drawn often enough that what is eased by the frame is eased
        for (let left = Math.round(t * 60) - done; left > 0; left -= 30) { frames(Math.min(30, left)); done += Math.min(30, left); if (taken) await drawn(); }
      };
      if (taken) for (const [row, s] of shots.entries()) {
        for (const [col, share] of [0.12, 0.55, 0.96].entries()) {
          await to(from + s.dur * share);
          ctx.drawImage(window.pipeline.shot(), col * width, row * height, width, height);
          ctx.fillStyle = '#fff';
          ctx.fillText(`${id}@${k}  ${(done / 60).toFixed(2)} s`, col * width + 6, row * height + 14);
        }
        from += s.dur;
      }
      await to(total + 0.3);
      return { png: taken ? canvas.toDataURL('image/png').split(',')[1] : null, over: !window.cinema.active };
    }, { id, k, gap, width, taken: phases.includes(k) });
    if (sheet.error) throw new Error(sheet.error);
    if (sheet.png) writeFileSync(join(out, `${id}@${k}.png`), Buffer.from(sheet.png, 'base64'));
  }
}

const STAYS = ['cthulhu']; // the ship that comes into his fight is still in the arena when another is brought there: a page of its own after him
const faults = [];
const total = queue.length;
await Promise.all(Array.from({ length: Math.min(jobs, total) }, async () => {
  const browser = await launch(); // (one of its own: pages of one browser wait on one renderer)
  let page = await stage(browser, queue[0]);
  for (let boss = queue.shift(); boss; boss = queue.shift()) {
    const began = Date.now();
    const fault = await photograph(page, boss).then(() => '', (e) => String(e).split('\n')[0]);
    if (fault) faults.push(`${boss.id}: ${fault}`);
    console.log(`${boss.id} ${boss.phases.join(', ')}: ${fault || 'done'} (${Math.round((Date.now() - began) / 1000)} s)`);
    if (STAYS.includes(boss.id) && queue.length) { await page.close(); page = await stage(browser, queue[0]); }
  }
  await browser.close();
}));
if (faults.length) { console.error(faults.join('\n')); process.exitCode = 1; }
