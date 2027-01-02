/**
 * Photographs of the five afflictions on a body and of the weapon oils on a blade (docs/AFFLICTIONS.md §2 and §4), from the running game. Needs Playwright
 * with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/fx_shots.mjs) and the dev server (`npm run dev`); `FX_PAGE` keeps the page between runs
 * (tools/fx_page.mjs).
 *
 *   node tools/ail_shots.mjs <out dir> foe <creature>[,<creature>...] [--kinds bleed,poison,burn,frost,delirium] [--at 0.1,0.5,1.5,3]   each kind on it, a row a kind:
 *                                                                   loading at three quarters, then so many seconds after it took hold
 *   node tools/ail_shots.mjs <out dir> him [--kinds ...] [--at ...]  the same on the investigator
 *   ... --fill 0.1,0.25,0.5,0.75,1   (foe, him) instead: the gauge standing so full, each from nothing, and at 1 as it takes hold
 *   ... --gone 0,0.15,0.3,0.6,1,1.6  (foe, him) instead: in its full strength, and so many seconds after a dose has ended it
 *   ... --dead 0.4,1.5,4,8           (foe) instead: struck dead in its full strength, and so many seconds after it fell
 *   node tools/ail_shots.mjs <out dir> view [--before ghoul] [--dist 3.4] [--kinds bleed,frost,bleed+frost] [--fill ...|--at ...|--gone ...] [--cap 1] [--sanity 100] [--hp 1] [--still] [--hud] [--walks]
 *                                                                   the picture as the player has it, whole, from the game's own camera, a foe before him: what ails him does to his sight (docs/AFFLICTION_LOOKS.md §4);
 *                                                                   a + for two at once; --each keeps every picture by itself as well
 *   node tools/ail_shots.mjs <out dir> blade [--weapons cane,axe,razor,cutlass,rapier] [--oils leech,...]   each oil on each weapon in his hand, close by
 *   node tools/ail_shots.mjs <out dir> coat [--weapons cane] [--oils leech] [--frames 12,20,28,36,44,50,60]   the cloth run along it
 *   node tools/ail_shots.mjs <out dir> swing [--weapons cane] [--oils ...] [--move light1] [--frames ...]      a blow with each oil
 *   options: --variant eldritch   --realm dreamlands   --far 1.4 (times as far off)   --turn 0.7 (radians round from its front)   --zoom 1.4 (pictures of 400 x 225, times this)
 *            --steel 0.7 (blade, coat, swing: the lens so many metres from the middle of the steel, which lies across the picture)
 *            --strike 1.5 (swing: a foe stands so many metres before him, and the blow lands)
 *            --tag name (of the sheet)   --url http://127.0.0.1:5173
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { openFx } from './fx_page.mjs';

const args = process.argv.slice(2);
const [out, mode] = args;
if (!out || !['foe', 'him', 'view', 'blade', 'coat', 'swing'].includes(mode)) throw new Error('usage: ail_shots.mjs <out dir> foe <creature>|him|view|blade|coat|swing ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const list = (name, fallback) => flag(name, fallback).split(',');
const base = flag('--url', 'http://127.0.0.1:5173');
const zoom = Number(flag('--zoom', '1.4'));
const far = Number(flag('--far', '1'));
const turn = Number(flag('--turn', '0.7'));
const kinds = list('--kinds', 'bleed,poison,burn,frost,delirium');
const oils = list('--oils', 'leech,aconite,phosphorus,rime,moontree');
mkdirSync(out, { recursive: true });

/** Rows of pictures on one sheet, each labelled. */
const sheet = async (page, name, rows, labels, size = [400, 225]) => {
  const url = await page.evaluate(async ({ rows, labels, zoom, size }) => {
    const [w, h] = size.map((n) => Math.round(n * zoom));
    const cv = Object.assign(document.createElement('canvas'), { width: w * Math.max(...rows.map((r) => r.length)), height: (h + 14) * rows.length });
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = '11px sans-serif';
    ctx.imageSmoothingEnabled = false;
    for (let r = 0; r < rows.length; r++) for (let i = 0; i < rows[r].length; i++) {
      const im = new Image();
      im.src = rows[r][i];
      await im.decode();
      ctx.drawImage(im, i * w, r * (h + 14) + 14, w, h);
      ctx.fillStyle = '#eee';
      ctx.fillText(labels[r][i], i * w + 4, r * (h + 14) + 11);
    }
    return cv.toDataURL('image/png');
  }, { rows, labels, zoom, size });
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${out}/${name}.png`);
};

/** The stage: nothing acts, nobody dies, and the lens is where `window.__eye` says. */
async function stage(page, creature) {
  await page.evaluate(async ({ creature, realm }) => {
    const g = window.game, c = g.ecs.c;
    window.__ail = { ...(await import('/src/systems/afflictions.ts')), ...(await import('/src/systems/arms.ts')), ...(await import('/src/systems/actions.ts')) };
    window.settings.shake = 0;
    if (realm) {
      Object.assign(window.look.looks.hub, window.look.looks[realm]);
      window.look.snap();
    }
    const id = [...c.model].find(([, m]) => m.startsWith(`creature:${creature}`))?.[0];
    window.__its = id;
    if (id !== undefined) c.brain.delete(id);
    for (const [e, m] of c.model) if (e !== g.player.id && e !== id && m.startsWith('creature:')) g.ecs.despawn(e);
    for (const e of [id, g.player.id]) if (e !== undefined) c.health.get(e).hp = c.health.get(e).max = 1e7;
    window.fxlab.hold(true);
    window.fxlab.skip(6);
    window.fxlab.target(c.dread.get(id)?.id ?? creature);
    const cam = window.camera;
    if (!cam.__own) {
      const [update, where] = [cam.updateMatrixWorld.bind(cam), cam.getWorldPosition.bind(cam)];
      cam.__own = true;
      cam.getWorldPosition = (t) => (window.__eye ? t.set(...window.__eye.pos) : where(t));
      cam.updateMatrixWorld = (force) => {
        const v = window.__eye;
        if (v) {
          cam.position.set(...v.pos);
          if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
          cam.lookAt(...v.at);
        }
        update(force);
      };
    }
    /** The lens `d` metres from (x, z), `yaw` round, at height `up`, looking at height `aim`. */
    window.__stand = (x, y, z, yaw, d, up, aim, fov) => { window.__eye = { pos: [x + Math.sin(yaw) * d, y + up, z + Math.cos(yaw) * d], at: [x, y + aim, z], fov }; };
    window.__on = async (seconds) => { // so many seconds on, stepped as in play
      const quiet = Math.max(0, seconds - 0.8); // (only what is shed in the last breath is seen: the rest is stepped undrawn)
      if (quiet) window.fxlab.skip(quiet);
      for (let left = Math.round((seconds - quiet) * 60); left > 0; left -= 3) {
        window.fxlab.skip(Math.min(3, left) / 60);
        await new Promise((done) => requestAnimationFrame(done));
      }
    };
    const { BLADE_SPAN } = await import('/src/data/ailLook.ts');
    /** The middle of the steel in his hand, and the way one looks at it from the side, a little from above. */
    window.__blade = () => {
      let found = null;
      window.scene.traverseVisible((o) => { const span = BLADE_SPAN[o.name?.replace('arm:', '')]; if (span && o.name.startsWith('arm:')) found = { o, span }; });
      if (!found) return null;
      const e = found.o.matrixWorld.elements, y = (found.span[0] + found.span[1]) / 2;
      const flat = [e[0], e[1] + 0.12, e[2]], long = Math.hypot(...flat), p = c.transform.get(g.player.id);
      const mid = [0, 1, 2].map((i) => e[12 + i] + e[4 + i] * y);
      const away = flat[0] * (mid[0] - p.pos.x) + flat[2] * (mid[2] - p.pos.z) < 0 ? -1 : 1; // (from his far side, so that he is behind it)
      return { mid, side: flat.map((v, i) => (i === 1 ? Math.abs(v) : v * away) / long) };
    };
    window.__take = async (zoom, crop) => {
      await window.__see(1);
      const src = window.pipeline.shot();
      const cv = Object.assign(document.createElement('canvas'), { width: Math.round(400 * zoom), height: Math.round(225 * zoom) });
      const k = crop ?? 1;
      cv.getContext('2d').drawImage(src, src.width * (1 - k) / 2, src.height * (1 - k) / 2, src.width * k, src.height * k, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/png');
    };
  }, { creature, realm: flag('--realm', '') });
}

async function onBody(page, name, his) {
  const [rows, labels] = [[], []];
  const times = list('--at', '0.1,0.5,1.5,3').map(Number);
  const [fill, gone] = ['--fill', '--gone'].map((n) => (args.includes(n) ? list(n).map(Number) : null));
  for (const kind of kinds) {
    const [row, label] = [[], []];
    const shoot = async (what) => { row.push(await page.evaluate((z) => window.__take(z), zoom)); label.push(what); };
    await page.evaluate(async ({ kind, his, far, turn }) => {
      const g = window.game, c = g.ecs.c;
      const id = his ? g.player.id : window.__its;
      window.__body = id;
      for (const e of c.ail.keys()) c.ail.delete(e);
      Object.assign(c.actor.get(id), { move: null, frame: 0 });
      Object.assign(c.mover.get(id) ?? {}, { vx: 0, vz: 0 });
      window.fxlab.skip(4); // (the last one's is gone)
      await window.__on(0.1);
      const [t, b] = [c.transform.get(id), c.body.get(id)];
      const other = c.transform.get(his ? window.__its : g.player.id); // the other well out of it
      if (other) { other.pos.x = other.prev.x = t.pos.x + 30; other.pos.z = other.prev.z = t.pos.z - 26; }
      const h = Math.max(b.height, b.radius * 1.7);
      window.__stand(t.pos.x, t.pos.y, t.pos.z, t.yaw + turn, (h * 1.75 + b.radius) * far, h * 0.72, h * 0.5, 42);
    }, { kind, his, far, turn });
    if (fill || gone) {
      let on = 0;
      for (const n of fill ?? gone) {
        await page.evaluate(async ({ kind, n, by, fills, first }) => {
          const g = window.game, id = window.__body;
          const a = window.__ail;
          const hold = async (seconds) => { // the gauge stands where it is, as it would under blow upon blow
            for (let left = Math.round(seconds * 20); left > 0; left--) {
              const at = g.ecs.c.ail.get(id);
              if (at && fills && n < 1) at.load[kind] = a.fullOf(g, id, kind) * n;
              if (at?.held[kind] && fills) at.held[kind].left = at.held[kind].total;
              await window.__on(0.05);
            }
          };
          if (fills) {
            g.ecs.c.ail.delete(id);
            if (n >= 1) a.load(g, id, g.player.id, { kind, load: 1000 });
            else a.load(g, id, g.player.id, { kind, load: 0.5 });
            await hold(1.4);
          } else if (first) {
            a.load(g, id, g.player.id, { kind, load: 1000 });
            await window.__on(0.7);
            a.cure(g, id, kind);
          } else await window.__on(by);
        }, { kind, n, by: n - on, fills: !!fill, first: n === (fill ?? gone)[0] });
        on = n;
        await shoot(fill ? `${name}, ${kind}: gauge ${Math.round(n * 100)}%` : `${name}, ${kind}: ${n} s after the dose`);
      }
      rows.push(row);
      labels.push(label);
      continue;
    }
    await page.evaluate(async ({ kind, his }) => {
      const g = window.game;
      window.__ail.load(g, window.__body, his ? window.__its ?? window.__body : g.player.id, { kind, load: 74 });
      await window.__on(0.6);
    }, { kind, his });
    await shoot(`${name}, ${kind}: three quarters loaded`);
    let on = 0;
    for (const at of times) {
      await page.evaluate(async ({ kind, his, first, by }) => {
        const g = window.game;
        if (first) window.__ail.load(g, window.__body, his ? window.__its ?? window.__body : g.player.id, { kind, load: 400 });
        await window.__on(by);
      }, { kind, his, first: on === 0, by: at - on });
      on = at;
      await shoot(`${name}, ${kind}: +${at} s`);
    }
    rows.push(row);
    labels.push(label);
  }
  await sheet(page, `${name}${flag('--tag', '')}`, rows, labels);
}

/** Creature `name` dead of each kind, in the full strength of it: so many seconds after it fell. One after another, for each has to be alive first. */
async function died(name) {
  const [rows, labels] = [[], []];
  for (const kind of kinds) {
    if (rows.length) {
      ({ page, close } = await opens(name));
      await stage(page, name);
    }
    const [row, label] = [[], []];
    await page.evaluate(async ({ kind, far, turn }) => {
      const g = window.game, c = g.ecs.c, id = window.__its;
      const [t, b, me] = [c.transform.get(id), c.body.get(id), c.transform.get(g.player.id)];
      me.pos.x = me.prev.x = t.pos.x + 30;
      me.pos.z = me.prev.z = t.pos.z - 26;
      const h = Math.max(b.height, b.radius * 1.7);
      window.__stand(t.pos.x, t.pos.y, t.pos.z, t.yaw + turn, (h * 1.9 + b.radius) * far, h * 0.95, h * 0.25, 46);
      window.__ail.load(g, id, g.player.id, { kind, load: 1000 });
      await window.__on(1.2);
      const { strike } = await import('/src/systems/combat.ts');
      c.health.get(id).hp = 1;
      strike(g, g.player.id, id, { damage: 50, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: true }, { x: t.pos.x + Math.sin(t.yaw) * 2, y: t.pos.y + 1, z: t.pos.z + Math.cos(t.yaw) * 2 });
    }, { kind, far, turn });
    let on = 0;
    for (const at of list('--dead', '0.4,1.5,4,8').map(Number)) {
      await page.evaluate(async (by) => {
        await window.__on(by);
        const lies = window.creatures.models.size(window.__its)?.stands; // (the lens goes after it: a blow can throw a body metres away)
        const eye = window.__eye;
        if (!lies) return;
        for (const i of [0, 2]) {
          const by = [lies.x, 0, lies.z][i] - eye.at[i];
          eye.pos[i] += by;
          eye.at[i] += by;
        }
        window.fxlab.skip(1 / 60);
        await new Promise((done) => requestAnimationFrame(done));
      }, at - on);
      on = at;
      row.push(await page.evaluate((z) => window.__take(z), zoom));
      label.push(`${name}, dead of ${kind}: +${at} s`);
    }
    rows.push(row);
    labels.push(label);
  }
  await sheet(page, `${name}_dead${flag('--tag', '')}`, rows, labels);
}

/** The picture as the player has it: the game's own camera behind him, `--before` standing in front; each of `--kinds` a row. */
async function inHisSight(page, creature) {
  const has = (name) => args.includes(name);
  const hud = has('--hud');
  const size = hud ? [1280, 720] : [640, 360];
  await page.evaluate(({ creature, dist, cap, still, hud }) => {
    Object.assign(window.settings, { resolution: 1.6, fxCap: cap, reducedMotion: still ? 1 : 0 });
    window.__eye = null;
    window.fxlab.look(null);
    window.fxlab.place({ dist });
    const g = window.game;
    const me = g.ecs.c.transform.get(g.player.id);
    Object.assign(g.camera, { yaw: me.yaw, prevYaw: me.yaw });
    document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = hud && !d.textContent.includes('vertex snapping') ? '' : 'hidden')); // (the debug panel never)
    window.__note = creature;
  }, { creature, dist: Number(flag('--dist', '3.4')), cap: Number(flag('--cap', '1')), still: has('--still'), hud });
  const how = ['--fill', '--gone', '--at'].find(has) ?? '--fill';
  const times = list(how, '0.25,0.5,0.75,1').map(Number);
  const [rows, labels] = [[], []];
  for (const kind of kinds) {
    const [row, label] = [[], []];
    let on = 0;
    for (const [i, n] of times.entries()) {
      await page.evaluate(async ({ all, how, n, first, by, sanity, hp, walks }) => {
        const g = window.game, c = g.ecs.c, me = g.player.id, a = window.__ail;
        const health = c.health.get(me);
        const drive = () => { // he stays as whole as asked, and the gauge where it stands
          health.hp = health.max * hp;
          g.mind.sanity = sanity;
          const at = c.ail.get(me);
          if (how !== '--fill' || !at) return;
          for (const kind of all) {
            if (n < 1) at.load[kind] = a.fullOf(g, me, kind) * n;
            if (at.held[kind]) at.held[kind].left = at.held[kind].total;
          }
        };
        const go = async (seconds) => { for (let left = Math.round(seconds * 20); left > 0; left--) (drive(), await window.__on(0.05)); };
        const hit = (much) => { for (const kind of all) a.load(g, me, window.__its ?? me, { kind, load: much }); };
        if (how === '--fill') {
          c.ail.delete(me);
          await go(1.3);
          hit(n >= 1 ? 1000 : 0.5);
          await go(1.6);
        } else if (first) {
          c.ail.delete(me);
          await go(1.3);
          hit(how === '--at' ? 74 : 1000);
          await go(how === '--at' ? 0.8 : 1.2);
          if (how === '--at') hit(1000);
          else for (const kind of all) a.cure(g, me, kind);
          await go(n);
        } else await go(by);
        drive();
        const r = window.pipeline.renderer;
        r.render = r.__draw; // (the light on the lens, and the pictures a second exposure is made of, are kept as they are drawn: the page may not be blind)
        for (let k = 0; k < 7; k++) {
          if (walks) (g.camera.prevYaw = g.camera.yaw += 0.03);
          await window.__on(how === '--fill' ? 0.09 : 1 / 60);
        }
      }, { all: kind.split('+'), how, n, first: i === 0, by: n - on, sanity: Number(flag('--sanity', '100')), hp: Number(flag('--hp', '0.75')), walks: has('--walks') });
      on = n;
      if (hud) {
        await page.evaluate(() => window.__see(2));
        row.push(`data:image/png;base64,${(await page.screenshot()).toString('base64')}`);
      } else row.push(await page.evaluate(async () => (await window.__see(2), window.pipeline.shot().toDataURL('image/png'))));
      label.push(`${creature}, ${kind}: ${how === '--fill' ? `gauge ${Math.round(n * 100)}%` : how === '--gone' ? `${n} s after the dose` : `+${n} s`}`);
      if (has('--each')) writeFileSync(`${out}/view_${kind}_${how.slice(2)}_${n}${flag('--tag', '')}.png`, Buffer.from(row.at(-1).split(',')[1], 'base64'));
    }
    rows.push(row);
    labels.push(label);
  }
  await sheet(page, `view_${creature}${flag('--tag', '')}`, rows, labels, size);
}

/** `oil` on the weapon in his hand, the move `move` at frame `f`, from close by. */
const armed = (page, weapon, oil, move, f, close) => page.evaluate(async ({ weapon, oil, move, f, close, far, turn, zoom, steel, strike }) => {
  const g = window.game, c = g.ecs.c, p = g.player;
  const id = p.id;
  if (!p.arms.includes(weapon)) (p.arms.push(weapon), (p.reinforced[weapon] ??= 0));
  if (p.weapon !== weapon) window.__ail.equip(g, weapon);
  p.bladeOils[oil] = 5;
  p.bladeOil = oil;
  const a = c.actor.get(id);
  if (move !== 'coat') p.coats = { [weapon]: { oil, left: close.left } };
  const t = c.transform.get(id);
  const its = window.__its && c.transform.get(window.__its);
  if (its) { its.pos.x = its.prev.x = t.pos.x + (strike ? Math.sin(t.yaw) * strike : 30); its.pos.z = its.prev.z = t.pos.z + (strike ? Math.cos(t.yaw) * strike : -26); }
  a.guard = !move && close.guard;
  if (move) {
    if (a.move !== move || a.frame > f) { Object.assign(a, { move: null, frame: 0, hitstop: 0 }); await window.__on(0.4); if (move === 'coat') (p.coats = {}, await window.__on(0.4)); window.__ail.startMove(a, move); if (move === 'coat') p.cloth = oil; }
    while (a.move === move && a.frame < f) await window.__on(Math.min(3, f - a.frame) / 60);
  } else { Object.assign(a, { move: null, frame: 0 }); await window.__on(close.settle); a.guard = close.guard; }
  window.__stand(t.pos.x, t.pos.y, t.pos.z, t.yaw + turn, close.d * far, 1.45, close.aim, close.fov);
  if (steel) { // the lens stands before the middle of the steel itself, which lies across the picture
    const at = window.__blade();
    if (at) window.__eye = { pos: [0, 1, 2].map((i) => at.mid[i] + at.side[i] * steel), at: at.mid, fov: 42 };
  }
  return window.__take(zoom);
}, { weapon, oil, move, f, close, far, turn, zoom, steel: Number(flag('--steel', '0')), strike: Number(flag('--strike', '0')) });

const first = mode === 'foe' ? args[2].split(',')[0] : mode === 'view' ? flag('--before', 'ghoul') : 'ghoul';
const opens = (name) => openFx(base, name, { variant: flag('--variant', ''), ...(mode === 'view' ? { width: 1280, height: 720 } : {}) });
let { page, close } = await opens(first);
if (mode === 'view') {
  await stage(page, first);
  await inHisSight(page, first);
} else if (mode === 'foe') {
  const names = args[2].split(',');
  for (let i = 0; i < names.length; i++) {
    if (i) ({ page, close } = await opens(names[i]));
    await stage(page, names[i]);
    if (args.includes('--dead')) await died(names[i]);
    else await onBody(page, names[i], false);
  }
} else {
  await stage(page, 'ghoul');
  if (mode === 'him') await onBody(page, 'him', true);
  else for (const weapon of list('--weapons', mode === 'blade' ? 'cane,axe,razor,cutlass,rapier' : 'cane')) {
    const [rows, labels] = [[], []];
    if (mode === 'blade') { // guarding, so that the blade is out before him: fresh, half worn, and as it dries
      for (const oil of oils) {
        const row = [];
        for (const left of [3500, 1400, 300]) row.push(await armed(page, weapon, oil, null, 0, { left, guard: weapon !== 'cane', settle: 0.8, ...(weapon === 'axe' ? { d: 1.5, aim: 1.72, fov: 44 } : { d: 1.7, aim: 1.05, fov: 40 }) })); // (he blocks with the cane whole)
        rows.push(row);
        labels.push([`${weapon}, ${oil}: fresh`, 'half worn', 'drying']);
      }
    } else {
      const move = mode === 'coat' ? 'coat' : flag('--move', 'light1');
      const frames = list('--frames', mode === 'coat' ? '12,20,28,36,44,50,60' : '8,12,15,18,22').map(Number);
      for (const oil of oils) {
        const row = [];
        for (const f of frames) row.push(await armed(page, weapon, oil, move, f, { left: 3500, d: mode === 'coat' ? 2.1 : 3.1, aim: 1.15, fov: 42 }));
        rows.push(row);
        labels.push(frames.map((f) => `${weapon}, ${oil}, ${move} ${f}`));
      }
    }
    await sheet(page, `${mode}_${weapon}${flag('--tag', '')}`, rows, labels);
  }
}
await close();
process.exit(0);
