/**
 * Photographs what breaks, where it stands in the game (docs/IMPACT.md §5): a real cask, crate, jar, fence or coffin of the world, whole; started by
 * a first blow of the investigator's; and as a row of frames as his last one breaks it, to the pieces lying. The blows are his own, struck through
 * the game's own step, and the pictures the game's own frame after its post pass. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`,
 * `CHROMIUM`, as tools/boss_shots.mjs) and the dev server running (`npm run dev`).
 *
 *   node tools/break_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--weapon cane] [--move light1] [--frames 4,10,18,30,60,150]
 *                              [--res 1.6] [--phase 0.35] [--far 1] [--cols 4] [--list] [--info] [--then] <thing[@place][:nth]> ...
 *
 * A thing is a model by its name (`barrel`, `fh_crate`, `urn`, `fence`: data/breakables.ts FORM_OF) or a dungeon's own (`stock:crate`); `@` narrows
 * it to a region or a dungeon (`stock:cask@witch_house`, `fence@dunwich`), `:nth` takes another of them. `--list` prints how many of each there are
 * and where; `--frames` are ticks after the break; `--res 1.6` is the game's default resolution (640×360: data/playTuning.ts), 3.2 twice that; `--far` times the
 * camera's distance; `--info` prints the draw calls of a frame (the mean of 24) while it is whole, after each blow and once it lies, and the milliseconds of the slowest frame of the break;
 * `--then` goes on when it lies: one more blow into the pieces, and he walks through them.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { blind, openGame, PAGE_FLAGS, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: break_shots.mjs <out dir> [--url u] [--weapon w] [--move m] [--frames a,b,c] <thing[@place][:nth]> ...');
const VALUED = ['--url', '--weapon', '--move', '--frames', '--res', '--phase', '--far', '--cols', ...PAGE_FLAGS];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(VALUED.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
const frames = flag('--frames', '4,10,18,30,60,150').split(',').map(Number);
const spec = { weapon: flag('--weapon', 'cane'), move: flag('--move', 'light1'), res: Number(flag('--res', '1.6')), phase: Number(flag('--phase', '0.35')), far: Number(flag('--far', '1')) };
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(flag('--url', 'http://127.0.0.1:5173'), { near: Number(flag('--near', '1')), errors: true });

/** In the page: everything that can be broken, the camera taken, and the hands that strike. */
await page.evaluate(async () => {
  const { REGIONS } = await import('/src/data/regions.ts');
  const { regionPlan } = await import('/src/world/regionPlan.ts');
  const { worldLayout } = await import('/src/world/placements.ts');
  const { breakablesOf, breakDef, stockOf } = await import('/src/world/breakables.ts');
  const { solidsOf } = await import('/src/systems/breakables.ts');
  const { raycast } = await import('/src/world/colliders.ts');
  const { teleport } = await import('/src/systems/checkpoints.ts');
  const { equip } = await import('/src/systems/arms.ts');
  const { startMove } = await import('/src/systems/actions.ts');
  const all = [];
  for (const a of worldLayout().arenas) all.push(...breakablesOf(a.decor, a.region).map((b) => ({ b, at: [a.region, a.id ?? ''] })));
  for (const d of worldLayout().dungeons) {
    const { region, def } = d.layout;
    all.push(...[...breakablesOf(d.decor, region), ...breakablesOf(d.outside, region), ...stockOf(def.id, region)].map((b) => ({ b, at: [region, def.id] })));
  }
  for (const r of REGIONS) all.push(...[...regionPlan(r).props.values()].flatMap((props) => breakablesOf(props, r.id)).map((b) => ({ b, at: [r.id, ''] })));
  const g = window.game;
  const me = () => g.ecs.c.transform.get(g.player.id);
  const camera = window.camera;
  const [place, world] = [camera.updateMatrixWorld.bind(camera), camera.getWorldPosition.bind(camera)];
  camera.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      camera.position.set(...v.pos);
      if (camera.fov !== v.fov) { camera.fov = v.fov; camera.updateProjectionMatrix(); }
      camera.lookAt(...v.at);
    }
    place(force);
  };
  camera.getWorldPosition = (t) => (window.__cam ? t.set(...window.__cam.pos) : world(t)); // (what is streamed about the eye)
  const cinema = window.cinema.update.bind(window.cinema);
  window.cinema.update = (c, ...rest) => {
    cinema(c, ...rest);
    if (window.__cam) c.position.set(...window.__cam.pos);
  };
  window.settings.fxCap = 0;
  /** Nobody else about, and nothing of theirs: a hall's horror would fight him while he is photographed. */
  const alone = () => {
    const { brain, fight, bolt, hazard } = g.ecs.c;
    for (const store of [brain, fight, bolt, hazard]) for (const id of [...(store?.keys() ?? [])]) if (id !== g.player.id) g.ecs.despawn(id);
    const h = g.ecs.c.health.get(g.player.id);
    if (h) h.hp = h.max;
  };
  const free = (from, to, own) => raycast(g.world, from, to, (c) => !own.has(c));

  window.__breaks = {
    list: () => {
      const by = {};
      for (const { b, at } of all) (by[b.what] ??= {})[at[1] || at[0]] = ((by[b.what] ?? {})[at[1] || at[0]] ?? 0) + 1;
      return by;
    },
    /** Puts him before a thing, with room to swing, and the lens beside them. */
    set(want, { weapon, phase, far }) {
      const [, what, where, nth] = /^([^@]+?)(?:@([\w]+))?(?::(\d+))?$/.exec(want) ?? [];
      const hit = all.filter(({ b, at }) => b.what === what && (!where || at.includes(where)))[Number(nth ?? 0)];
      if (!hit) return null;
      const { b } = hit;
      window.world.clock && (window.world.clock.phase = phase);
      const y = b.y + Math.min(1, b.h * 0.6);
      const own = () => new Set(solidsOf(b));
      window.__cam = null;
      teleport(g, { x: b.x, z: b.z, yaw: b.yaw });
      window.world.update(b.x, b.z, 300000);
      let best = null;
      for (let k = 0; k < 24; k++) {
        const a = b.yaw + (k * Math.PI) / 12;
        const edge = b.round ? b.hx : Math.min(b.hx / Math.max(1e-3, Math.abs(Math.sin(a - b.yaw))), b.hz / Math.max(1e-3, Math.abs(Math.cos(a - b.yaw))));
        const stand = edge + 0.85;
        const at = { x: b.x + Math.sin(a) * stand, y, z: b.z + Math.cos(a) * stand };
        const room = free({ x: b.x, y, z: b.z }, { x: b.x + Math.sin(a) * (stand + 0.5), y, z: b.z + Math.cos(a) * (stand + 0.5) }, own());
        if (room < 1 || Math.abs(g.world.ground(at.x, at.z) - b.y) > 0.45) continue;
        const offs = b.form === 'fence' ? [2.45, 2.1, 2.75] : b.form === 'shelf' ? [0.75, 0.6, 1] : [1.15, 0.8, 1.5]; // (a fence is seen from beyond it, not along it past his back; a shelf stands against its wall)
        for (const side of [1, -1]) for (const off of offs) {
          const c = a + side * off;
          const d = (2.1 + 1.25 * Math.max(b.hx, b.hz, b.h * 0.6)) * far;
          const eye = { x: b.x + Math.sin(c) * d, y: b.y + Math.max(1.35, b.h * 0.9 + 0.35), z: b.z + Math.cos(c) * d };
          const clear = free({ x: b.x, y: b.y + b.h + 0.1, z: b.z }, eye, own());
          const score = clear - Math.abs(Math.abs(Math.sin(a - b.yaw)) < 0.5 ? 0 : 0.15) - (off === offs[0] ? 0 : 0.05);
          if (eye.y > g.world.ground(eye.x, eye.z) + 0.3 && (!best || score > best.score)) best = { score, a, at, eye, clear };
        }
      }
      if (!best) return { key: b.key, blocked: true };
      alone();
      window.__breaks.watch = setInterval(alone, 50); // (nor while the view settles: whoever comes would push him off his place, or kill him)
      const pull = Math.min(1, Math.max(0.35, best.clear * 0.95));
      teleport(g, { x: best.at.x, z: best.at.z, yaw: best.a + Math.PI });
      if (!g.player.arms.includes(weapon)) g.player.arms.push(weapon);
      equip(g, weapon);
      window.__cam = { pos: [b.x + (best.eye.x - b.x) * pull, best.eye.y, b.z + (best.eye.z - b.z) * pull], at: [b.x + Math.sin(best.a) * 0.2, b.y + b.h * 0.42, b.z + Math.cos(best.a) * 0.2], fov: 52 };
      Object.assign(window.__breaks, { now: b, stands: { x: best.at.x, z: best.at.z, yaw: best.a + Math.PI } });
      return { key: b.key, at: hit.at.filter(Boolean).join('/'), takes: breakDef(b).takes, size: [b.hx * 2, b.hz * 2, b.h].map((v) => +v.toFixed(2)) };
    },
    /** Back to his place, if something moved him while the view settled. */
    ready() {
      clearInterval(window.__breaks.watch);
      alone();
      const [t, s] = [me(), window.__breaks.stands];
      const off = Math.hypot(t.pos.x - s.x, t.pos.z - s.z);
      if (off > 0.4) teleport(g, s);
      return off;
    },
    /** One blow of his, to where it lands: 'Cracked', 'Broke', or null if it met nothing. */
    async strike(move) {
      const b = window.__breaks.now;
      let what = null;
      const heard = ['Cracked', 'Broke'].map((n) => g.events.on(n, (e) => { if (e.prop === b.key) what = n; }));
      const t = me();
      t.yaw = t.prevYaw = Math.atan2(b.x - t.pos.x, b.z - t.pos.z);
      const m = g.ecs.c.mover.get(g.player.id);
      if (m) Object.assign(m, { face: t.yaw, vx: 0, vz: 0 });
      startMove(g.ecs.c.actor.get(g.player.id), move);
      for (let f = 0; f < 90 && !what; f++) window.fxlab.skip(1 / 60);
      heard.forEach((off) => off?.());
      return what;
    },
    /** Begins one more blow of his at what lies there. */
    swing(move) {
      startMove(g.ecs.c.actor.get(g.player.id), move);
    },
    /** Steps `n` ticks, two at a time, each with its frame (drawn or not: the pieces fall by the frame's clock); he goes forward at `walk` m/s meanwhile. */
    async step(n, walk = 0) {
      let slow = 0;
      const t = me();
      for (let left = n; left > 0; left -= 2) {
        alone();
        const far = (walk * Math.min(2, left)) / 60;
        t.pos.x += Math.sin(t.yaw) * far;
        t.pos.z += Math.cos(t.yaw) * far;
        window.fxlab.skip(Math.min(2, left) / 60);
        const t0 = performance.now();
        await new Promise((done) => requestAnimationFrame(done));
        slow = Math.max(slow, performance.now() - t0);
      }
      return slow;
    },
    /** Where the pieces are, as they are drawn: how many corners, and their lowest, highest and farthest from the thing (metres; `NaN`: a piece is nowhere). */
    lie() {
      const b = window.__breaks.now;
      const out = [0, Infinity, -Infinity, 0];
      window.scene.traverse((o) => {
        const p = o.name === 'Pieces' && o.geometry.getAttribute('position');
        if (!p) return;
        for (let i = 0; i < p.count; i++) {
          const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
          out[0]++;
          out[1] = Math.min(out[1], y - g.world.ground(x, z));
          out[2] = Math.max(out[2], y - g.world.ground(x, z));
          out[3] = Math.max(out[3], Math.hypot(x - b.x, z - b.z));
        }
      });
      return out[0] ? `${out[0]} corners ${out[1].toFixed(2)}..${out[2].toFixed(2)} high, ${out[3].toFixed(1)} away` : 'none';
    },
    /** Metres the corner that went furthest has gone since this was last asked. */
    gone() {
      let far = 0;
      const now = [];
      window.scene.traverse((o) => {
        const p = o.name === 'Pieces' && o.geometry.getAttribute('position');
        if (p) for (let i = 0; i < p.count; i++) now.push(p.getX(i), p.getY(i), p.getZ(i));
      });
      const was = window.__breaks.was;
      if (was?.length === now.length) for (let i = 0; i < now.length; i += 3) far = Math.max(far, Math.hypot(now[i] - was[i], now[i + 1] - was[i + 1], now[i + 2] - was[i + 2]));
      window.__breaks.was = now;
      return far;
    },
    async shot(word) {
      for (let i = 0; i < 2; i++) await new Promise((done) => requestAnimationFrame(done));
      (window.__cells ??= []).push({ picture: window.pipeline.shot(), word });
    },
    /** What a frame draws, the mean of a few (the lamps' shadows take turns, so that one frame says little), without a pixel of it painted. */
    async calls() {
      const gl = window.pipeline.renderer.getContext();
      const draws = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'];
      for (const d of draws) gl[d] = () => {};
      let sum = 0;
      for (let i = 0; i < 24; i++) {
        await new Promise((done) => requestAnimationFrame(done));
        sum += window.pipeline.renderer.info.render.calls;
      }
      for (const d of draws) delete gl[d]; // (the context's own again)
      return Math.round(sum / 24);
    },
    sheet(cols) {
      const cells = window.__cells.splice(0);
      const { width: w, height: h } = cells[0].picture;
      const c = Object.assign(document.createElement('canvas'), { width: w * Math.min(cols, cells.length), height: h * Math.ceil(cells.length / cols) });
      const x = c.getContext('2d');
      x.font = '14px monospace';
      cells.forEach(({ picture, word }, i) => {
        const [px, py] = [(i % cols) * w, Math.floor(i / cols) * h];
        x.drawImage(picture, px, py);
        x.fillStyle = '#000a';
        x.fillRect(px, py, 10 + 8.6 * word.length, 20);
        x.fillStyle = '#fff';
        x.fillText(word, px + 5, py + 14);
      });
      return c.toDataURL('image/png');
    },
  };
});

if (args.includes('--list')) for (const [what, by] of Object.entries(await page.evaluate(() => window.__breaks.list())).sort()) console.log(what.padEnd(16), Object.entries(by).map(([k, n]) => `${k} ${n}`).join(', '));

for (const want of wants) {
  await blind(page, true);
  await page.evaluate(({ res }) => { window.settings.resolution = res; window.fxlab.hold(false); }, spec);
  const at = await page.evaluate(([w, s]) => window.__breaks.set(w, s), [want, spec]);
  if (!at || at.blocked) {
    console.log(want, at ? `${at.key}: no room to strike it` : 'none');
    continue;
  }
  await settle(page, 1500);
  const off = await page.evaluate(() => window.__breaks.ready());
  if (off > 0.4) {
    console.log(want, `he was ${off.toFixed(1)} m from his place, and was put back`);
    await settle(page, 1500);
  }
  const say = (word) => page.evaluate((w) => window.__breaks.shot(w), word);
  await page.evaluate(() => window.fxlab.hold(true));
  const count = async () => {
    if (args.includes('--info')) calls.push(await page.evaluate(() => window.__breaks.calls()));
  };
  const calls = [];
  await say('whole');
  await count();
  const where = [];
  let slow = 0;
  for (let k = 0; k < 6; k++) {
    const what = await page.evaluate((m) => window.__breaks.strike(m), spec.move);
    if (!what) {
      console.log(want, 'his blow met nothing');
      break;
    }
    if (what === 'Cracked') {
      await blind(page, true);
      await page.evaluate(() => window.__breaks.step(40));
      await blind(page, false);
      await say(`blow ${k + 1}`);
      await count();
      continue;
    }
    let from = 0;
    for (const f of frames) {
      await blind(page, true);
      slow = Math.max(slow, await page.evaluate((n) => window.__breaks.step(n), f - from));
      await blind(page, false);
      await say(`+${f}`);
      if (f === frames.at(-1)) await count();
      where.push(await page.evaluate(() => window.__breaks.lie()));
      from = f;
    }
    if (args.includes('--then')) for (const [word, ticks, walk] of [['struck', [14, 10, 16, 40], 0], ['walked', [24, 24, 24, 90], 1.4]]) {
      await page.evaluate(() => window.__breaks.gone());
      if (!walk) await page.evaluate((m) => window.__breaks.swing(m), spec.move);
      let sum = 0;
      for (const n of ticks) {
        await blind(page, true);
        await page.evaluate(([k, v]) => window.__breaks.step(k, v), [n, n === ticks.at(-1) ? 0 : walk]);
        await blind(page, false);
        await say(`${word} +${sum += n}`);
      }
      console.log(want, `${word}: the furthest corner went ${(await page.evaluate(() => window.__breaks.gone())).toFixed(2)} m`);
    }
    break;
  }
  const url = await page.evaluate((cols) => window.__breaks.sheet(cols), Number(flag('--cols', '4')));
  const file = `${out}/${want.replace(/[:@]/g, '_')}.png`;
  writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  console.log(want, at.key, at.at, at.size.join('×'), '->', file, args.includes('--info') ? `draw calls a frame ${calls.join(' ')}, slowest frame unpainted ${slow.toFixed(0)} ms, its pieces ${where.join('; ')}` : '');
}
await browser.close();
