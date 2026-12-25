/**
 * Every thing a creature throws, photographed in the running game (docs/FX_FIDELITY.md, "The projectiles"): each form of data/shotForms.ts
 * close at hand in flight, twice; from where the investigator stands; and as it lands. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`,
 * `CHROMIUM`, as tools/fx_shots.mjs) and the dev server (`npm run dev`).
 *
 *   node tools/shot_forms.mjs <out dir> [form,form ...]
 *   options: --url http://127.0.0.1:5173   --zoom 0.8 (the pictures' size, times 400 x 225)   --rows 8 (forms to a sheet)   --old (the effects as they were)
 *            --land 1,8,20 (ticks after it lands)   --wall (it strikes a body, not the ground)   --near 2.2 (metres the close pictures are taken from, for a shot 0.25 m in radius)
 *
 * It writes shots_<n>.png, a row a form. `--gallery` writes gallery_<n>.png instead, in a tenth of the time: `--rows` times five of them at once, hung in
 * the air in a grid, twice (a third of a second apart), for their bodies alone.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { openFx } from './fx_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out) throw new Error('usage: shot_forms.mjs <out dir> [form,form ...]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const wanted = args[1] && !args[1].startsWith('--') ? args[1].split(',') : null;
const zoom = Number(flag('--zoom', '0.8'));
const rows = Number(flag('--rows', '8'));
const near = Number(flag('--near', '2.2'));
const land = flag('--land', '2,9,22').split(',').map(Number);
mkdirSync(out, { recursive: true });

const gallery = args.includes('--gallery');
const { page, close } = await openFx(flag('--url', 'http://127.0.0.1:5173'), 'ghoul', { old: args.includes('--old'), ...(gallery && { width: 1200, height: 675 }) });

const forms = await page.evaluate(async () => {
  const g = window.game;
  const c = g.ecs.c;
  const { SHOTS, SHOT_FORMS } = await import('/src/data/shotForms.ts');
  const { shotLook } = await import('/src/render/shotLook.ts');
  const { getEntity } = await import('/src/data/registry.ts');
  const { loose } = await import('/src/systems/projectiles.ts');
  const me = c.transform.get(g.player.id);
  const home = { x: me.pos.x, z: me.pos.z };
  window.fxlab.hold(true);
  window.fxlab.skip(2);
  const found = {};
  const take = (id, move, lob, nth) => {
    const { form } = shotLook(id, lob, move, nth);
    found[form] ??= { form, id, move, lob, nth };
  };
  for (const [id, s] of Object.entries(SHOTS)) {
    for (const move of Object.keys({ ...s.moves, ...s.hues })) take(id, move, false, 0);
    if (s.bolt || s.among) for (let n = 0; n < (s.among?.length ?? 1); n++) take(id, null, false, n);
    if (s.lob) take(id, null, true, 0);
  }
  take('cthulhu_cultist', null, false, 0);
  take('cthulhu_cultist', null, true, 0);
  /** A caster nobody sees: it has a name, and throws. */
  const caster = g.ecs.spawn();
  c.transform.set(caster, { pos: { x: home.x, y: 0, z: home.z - 70 }, prev: { x: home.x, y: 0, z: home.z - 70 }, yaw: 0, prevYaw: 0 }); // (behind the lens)
  c.combatant.set(caster, { ...c.combatant.get(g.player.id), faction: 'enemy' });
  /** Whatever the page brought with it goes. */
  const alone = () => { for (const [id, m] of [...c.model]) if (m.startsWith('creature:') && id !== caster && id !== g.player.id) g.ecs.despawn(id); };
  alone();
  const cam = window.camera;
  const plain = (cam.__plain ??= cam.updateMatrixWorld.bind(cam));
  cam.updateMatrixWorld = (force) => {
    const v = window.__view;
    if (v) { cam.position.set(...v.at); cam.fov = v.fov; cam.updateProjectionMatrix(); cam.lookAt(...v.on); }
    plain(force);
  };
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  window.__shots = {
    /** A grid of them hung before the lens. */
    async hang(list, rows) {
      const cols = Math.ceil(list.length / rows);
      const y = g.world.ground(home.x, home.z);
      me.pos = { x: home.x, y, z: home.z - 30 }; me.prev = { ...me.pos };
      const all = [];
      list.forEach((f, i) => {
        const own = g.ecs.spawn();
        c.transform.set(own, { pos: { x: home.x, y: 0, z: home.z - 70 }, prev: { x: home.x, y: 0, z: home.z - 70 }, yaw: 0, prevYaw: 0 });
        c.combatant.set(own, { ...c.combatant.get(g.player.id), faction: 'enemy' });
        c.model.set(own, `creature:${f.id}`);
        c.actor.set(own, { ...c.actor.get(g.player.id), move: f.move, frame: 0, moves: {} });
        const at = { x: home.x + ((i % cols) - (cols - 1) / 2) * 1.05, y: y + 1.2 + (rows - 1 - Math.floor(i / cols)) * 1.02, z: home.z };
        const before = new Set(c.bolt.keys());
        loose(g, own, at, { x: 0.052, y: 0, z: -0.034 }, { speed: 0.06, radius: 0.25, range: 60, damage: 0, poise: 0, lob: false });
        const e = [...c.bolt.keys()].find((k) => !before.has(k));
        c.bolt.get(e).lob = f.lob;
        all.push([e, own]);
      });
      const far = Math.max((rows * 1.02) / 2, (cols * 1.05) / 2 / 1.78) / Math.tan((30 * Math.PI) / 360) + 0.3;
      const mid = y + 1.2 + ((rows - 1) * 1.02) / 2;
      window.__view = { at: [home.x, mid + 0.4, home.z - far], on: [home.x, mid, home.z], fov: 30 };
      const hold = () => { for (const [e] of all) { const b = c.bolt.get(e); if (b) { b.vel.y = 0; } } };
      const pics = [];
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 3; i++) { hold(); window.fxlab.skip(k ? 7 / 60 : 1 / 60); await frame(); }
        await window.__see(1);
        pics.push(window.pipeline.shot().toDataURL('image/png'));
      }
      for (const [e, own] of all) { g.ecs.despawn(e); g.ecs.despawn(own); }
      window.fxlab.skip(1 / 60);
      return pics;
    },
    async run(f, { zoom, near, land, wall }) {
      const def = getEntity(f.id);
      const r = f.move && def ? 0.25 : 0.25;
      c.model.set(caster, `creature:${f.id}`);
      c.actor.set(caster, { ...c.actor.get(g.player.id), move: f.move, frame: 0, moves: {} });
      const y = g.world.ground(home.x, home.z);
      const [x0, z0, speed] = [home.x - 5, home.z + 6, 13];
      me.pos = { x: home.x, y, z: home.z }; me.prev = { ...me.pos };
      const before = new Set(c.bolt.keys());
      const pics = [];
      const pic = async () => {
        await window.__see(1);
        const src = window.pipeline.shot();
        const cv = Object.assign(document.createElement('canvas'), { width: Math.round(400 * zoom), height: Math.round(225 * zoom) });
        cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
        pics.push(cv.toDataURL('image/png'));
      };
      window.__view = null;
      alone();
      window.fxlab.skip(4);
      c.actor.get(caster).move = f.move;
      loose(g, caster, { x: x0, y: y + 1.5, z: z0 }, { x: speed, y: f.lob ? 2.4 : 0, z: 0 }, { speed, radius: r, range: 60, damage: 0, poise: 0, lob: f.lob });
      c.actor.get(caster).move = f.move;
      const e = [...c.bolt.keys()].find((k) => !before.has(k));
      const at = () => c.transform.get(e)?.pos;
      const see = (side) => { const p = at(); if (p) window.__view = { at: [p.x + near * 0.62 * side, p.y + near * 0.3, p.z - near * 0.75], on: [p.x - 0.25, p.y, p.z], fov: 46 }; };
      const step = async (n, view) => { for (let i = 0; i < n; i += 2) { window.fxlab.skip(2 / 60); c.actor.get(caster).move = f.move; view?.(); await frame(); } };
      await step(16, () => see(1));
      await pic();
      await step(8, () => see(-1));
      await pic();
      const play = () => { const p = at(); if (p) window.__view = { at: [home.x + 1, y + 2.1, home.z - 3.4], on: [p.x, y + 1.2, p.z], fov: 62 }; };
      await step(2, play);
      await pic();
      // and another of it, brought down: on the ground, or on the investigator
      g.ecs.despawn(e);
      window.__view = null;
      for (let i = 0; i < 3; i++) { window.fxlab.skip(0.4); await frame(); }
      {
        const goal = wall ? { x: home.x, y: y + 1.1, z: home.z } : { x: home.x + 1.5, y, z: home.z + 3 };
        const from = wall ? { x: home.x - 4, y: y + 1.6, z: home.z + 4 } : { x: goal.x - 4.6, y: y + 1.9, z: goal.z + 0.6 };
        const d = [goal.x - from.x, goal.y - from.y, goal.z - from.z];
        const l = Math.hypot(...d) / speed;
        const vel = { x: d[0] / l, y: d[1] / l, z: d[2] / l };
        const old = new Set(c.bolt.keys());
        c.actor.get(caster).move = f.move;
        loose(g, caster, from, vel, { speed, radius: r, range: 60, damage: 0, poise: 0, lob: f.lob });
        const e = [...c.bolt.keys()].find((k) => !old.has(k));
        c.bolt.get(e).lob = false; // (what it is, it is told as it is loosed; and it flies straight at the mark)
        window.__view = { at: [goal.x + 0.6, y + 1.7, goal.z - 3.1], on: [goal.x, y + (wall ? 1 : 0.35), goal.z], fov: 52 };
        for (let i = 0; i < 40 && c.bolt.has(e); i++) { window.fxlab.skip(1 / 60); if (i % 2) await frame(); }
        let gone = 0;
        for (const t of land) { await step(t - gone); gone = t; await pic(); }
      }
      window.__view = null;
      for (let i = 0; i < 6; i++) { window.fxlab.skip(0.4); await frame(); }
      return pics;
    },
  };
  return SHOT_FORMS.filter((f) => found[f]).map((f) => found[f]);
});

const list = wanted ? forms.filter((f) => wanted.includes(f.form)) : forms;
if (gallery) {
  for (let s = 0; s * rows * 5 < list.length; s++) {
    const pics = await page.evaluate(([l, r]) => window.__shots.hang(l, r), [list.slice(s * rows * 5, (s + 1) * rows * 5), rows]);
    pics.forEach((p, i) => writeFileSync(`${out}/gallery_${s}${'ab'[i]}.png`, Buffer.from(p.split(',')[1], 'base64')));
  }
}
for (let s = 0; !gallery && s * rows < list.length; s++) {
  const part = list.slice(s * rows, (s + 1) * rows);
  const pics = [];
  for (const f of part) pics.push(await page.evaluate(([f, o]) => window.__shots.run(f, o), [f, { zoom, near, land, wall: args.includes('--wall') }]));
  const url = await page.evaluate(async ({ pics, names, zoom }) => {
    const [w, h] = [Math.round(400 * zoom), Math.round(225 * zoom)];
    const cv = Object.assign(document.createElement('canvas'), { width: w * Math.max(...pics.map((p) => p.length)), height: h * pics.length });
    const ctx = cv.getContext('2d');
    ctx.font = '12px sans-serif';
    for (let r = 0; r < pics.length; r++) for (let i = 0; i < pics[r].length; i++) {
      const im = new Image();
      im.src = pics[r][i];
      await im.decode();
      ctx.drawImage(im, i * w, r * h);
      if (!i) { ctx.fillStyle = '#fff'; ctx.fillText(names[r], 4, r * h + 13); }
    }
    return cv.toDataURL('image/png');
  }, { pics, names: part.map((f) => `${f.form} (${f.id}${f.move ? `, ${f.move}` : ''})`), zoom });
  writeFileSync(`${out}/shots_${s}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
await close();
