/**
 * Photographs of the grabs that take hold of the investigator (docs/AFFLICTIONS.md §5), from the running game: the grabber and him together, frame by frame, from the catch to after it has let him
 * go. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/fx_shots.mjs) and the dev server (`npm run dev`); `FX_PAGE` keeps the page between runs (tools/fx_page.mjs).
 *
 *   node tools/hold_shots.mjs <out dir> <grab>[,<grab>...]|lesser|greater|horror|all
 *     --views left,right,full   from his left, from his right (both near him), or the whole of what has him; also front (over its shoulder, at his face), back, and
 *                               what the player sees, through the game's own camera: lock (locked on to it), ahead (turned to it), beside, behind (its back to the lens as it takes him)
 *     --frames 0,8,30,60,100    frames since he was caught
 *     --after 4,16,40           frames since it let him go: at the hold's own end, or where he tore free (`--torn 70`: he wrenches at it from there on)
 *     --wrench                  he fights it all the while (the grip does not break)
 *     --revealed                the Dunwich Horror as the powder shows it
 *     --gaps                    prints beside each moment how far each of its hands, as drawn, is from the place on him where it is to lie (metres)
 *     --weapon axe   --bright 0.16   --zoom 1.2   --far 1   --tag name   --url http://127.0.0.1:5173
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { openFx } from './fx_page.mjs';

const args = process.argv.slice(2);
const [out, asked] = args;
if (!out || !asked) throw new Error('usage: hold_shots.mjs <out dir> <grab>[,<grab>...]|lesser|greater|horror|all ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const views = flag('--views', 'left,right').split(',');
const numbers = (name, fallback) => flag(name, fallback).split(',').filter(Boolean).map(Number);
const shots = { frames: numbers('--frames', '0,8,30,60,100'), after: numbers('--after', '4,16,40'), torn: Number(flag('--torn', '-1')), wrench: args.includes('--wrench') };
const gaps = args.includes('--gaps');
const look = { bright: Number(flag('--bright', '0.16')), zoom: Number(flag('--zoom', '1.2')), far: Number(flag('--far', '1')), revealed: args.includes('--revealed'), weapon: flag('--weapon', 'cane') };
const base = flag('--url', 'http://127.0.0.1:5173');
mkdirSync(out, { recursive: true });

/** Who makes each grab asked for. */
const makers = (page) => page.evaluate(async (asked) => {
  const [{ GRIPS }, { ENTITIES }, { attacksOf, resolveCreature }] = await Promise.all(['/src/data/grips.ts', '/src/data/registry.ts', '/src/systems/creatures.ts'].map((f) => import(f)));
  const all = new Map();
  for (const e of ENTITIES) for (const v of [undefined, 'eldritch', 'boss']) {
    const def = v ? resolveCreature(e.id, v) : e;
    if (def && def.tier !== 'ally') for (const a of attacksOf(def)) if (GRIPS[a] && !all.has(a)) all.set(a, { grab: a, id: e.id, variant: v ?? '', hidden: def.hidden ?? e.hidden ?? null, rank: { lesser: 'lesser', greater: 'greater' }[def.tier] ?? 'horror' });
  }
  return asked === 'all' ? [...all.values()] : ['lesser', 'greater', 'horror'].includes(asked) ? [...all.values()].filter((m) => m.rank === asked) : asked.split(',').map((a) => all.get(a) ?? { grab: a });
}, asked);

/** The stage: nobody dies, nothing else is there, and the lens is where `window.__eye` says. */
const stage = (page, maker) => page.evaluate(async ({ maker, look }) => {
  const g = window.game, c = g.ecs.c;
  const [worldMaterial, arms, actions, grapple, grips] = await Promise.all(['/src/render/worldMaterial.ts', '/src/systems/arms.ts', '/src/systems/actions.ts', '/src/systems/grapple.ts', '/src/data/grips.ts'].map((f) => import(f)));
  const [{ meeting }, { pointOn }] = await Promise.all(['/src/render/heldMeeting.ts', '/src/render/models/modelPose.ts'].map((f) => import(f)));
  window.__h = { ...arms, ...actions, ...grapple, ...grips };
  window.__gaps = (grab) => {
    const posed = window.creatures.models.posed(window.__its);
    const grip = grips.GRIPS[grab];
    const on = meeting(g.player.id).on;
    if (!posed || !on) return 'not drawn';
    return grip.hands.map((name, i) => {
      const point = grips.closesOn(grip, i);
      const a = posed.model.anchors.find((x) => x.name === name);
      if (!point || !a) return `${name} -`;
      const at = { x: 0, y: 0, z: 0 };
      pointOn(posed.mats, 0, a.bone, a.at, at);
      return `${name} ${Math.hypot(at.x - on[point].x, at.y - on[point].y, at.z - on[point].z).toFixed(2)}`;
    }).join('  ');
  };
  window.__lens = () => { // where the player's own lens stands from him, and he from where the game has him
    const [tr, rig, at] = [c.transform.get(g.player.id), g.camera, window.camera.position];
    const on = meeting(g.player.id).on?.chest ?? Object.values(meeting(g.player.id).on ?? {})[0];
    const of = (p) => (p ? [p.x - tr.pos.x, p.y - tr.pos.y, p.z - tr.pos.z].map((v) => v.toFixed(1)).join(' ') : '-');
    return `lens ${of(at)}, boom ${rig.dist.toFixed(1)}, raised ${rig.mountLift.toFixed(1)}, pitch ${rig.pitch.toFixed(2)}; his body ${of(on)}`;
  };
  const CAMERA = ['lock', 'ahead', 'beside', 'behind'];
  window.settings.shake = 0;
  const id = [...c.model].find(([, m]) => m.startsWith(`creature:${maker.id}`))?.[0];
  window.__its = id;
  for (const [e, m] of c.model) if (e !== g.player.id && e !== id && m.startsWith('creature:')) g.ecs.despawn(e);
  for (const e of [id, g.player.id]) c.health.get(e).hp = c.health.get(e).max = 1e7;
  g.mind.sanity = Math.min(60, (maker.hidden?.maxSanity ?? 100) - 8); // (what only a failing mind sees is there for one)
  g.mind.insight = Math.max(g.mind.insight, maker.hidden?.minInsight ?? 0);
  if (!g.player.arms.includes(look.weapon)) (g.player.arms.push(look.weapon), (g.player.reinforced[look.weapon] ??= 0));
  if (g.player.weapon !== look.weapon) window.__h.equip(g, look.weapon);
  window.fxlab.hold(false); // its arrival is a scene, and would go on holding the lens, half of it, for as long as the page is held still
  for (let i = 0; i < 40 || (window.cinema?.active && i < 900); i++) {
    if (window.cinema?.active) window.cinema.skip();
    await new Promise((done) => requestAnimationFrame(done));
  }
  window.fxlab.hold(true);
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
      if (window.__bright) worldMaterial.worldUniforms.uAmbient.value.addScalar(window.__bright);
      update(force);
    };
  }
  window.__bright = look.bright;
  if (look.revealed && c.unseen?.has(id)) c.unseen.set(id, { revealed: 1e6 });
  /** `n` frames on, stepped two at a time with a drawing between, so that what goes by the clock of the picture goes too. */
  window.__on = async (n, each = () => {}) => {
    for (let left = n; left > 0; left -= 2) {
      for (let k = Math.min(2, left); k > 0; k--) (each(), window.fxlab.skip(1 / 60));
      await new Promise((done) => requestAnimationFrame(done));
    }
  };
  window.__take = async (view) => {
    const [me, it, b] = [c.transform.get(g.player.id), c.transform.get(id), c.body.get(id)];
    const up = g.player.held?.pose.lift ?? 0;
    const apart = Math.hypot(it.pos.x - me.pos.x, it.pos.z - me.pos.z);
    const to = Math.min(0.45, apart * 0.35) / (apart || 1);
    const on = view === 'full' ? { x: (me.pos.x + it.pos.x) / 2, z: (me.pos.z + it.pos.z) / 2 } : { x: me.pos.x + (it.pos.x - me.pos.x) * to, z: me.pos.z + (it.pos.z - me.pos.z) * to };
    const round = Math.atan2(it.pos.x - me.pos.x, it.pos.z - me.pos.z) + { left: 1.35, right: -1.35, front: 0.55, back: 2.6, full: 1.15 }[view];
    const d = (view === 'full' ? Math.max(3.6, b.height * 1.5 + b.radius * 1.5) : 2.7) * look.far;
    const aim = view === 'full' ? Math.max(1, b.height * 0.5) : 1.05 + up;
    window.__eye = CAMERA.includes(view) ? null : { pos: [on.x + Math.sin(round) * d, me.pos.y + aim + d * 0.13, on.z + Math.cos(round) * d], at: [on.x, me.pos.y + aim, on.z], fov: 42 };
    await window.__see(1);
    const src = window.pipeline.shot();
    const cv = Object.assign(document.createElement('canvas'), { width: Math.round(400 * look.zoom), height: Math.round(225 * look.zoom) });
    cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/png');
  };
}, { maker, look });

/** The grab made and followed: a column for each moment, a picture for each view. */
const follow = (page, grab, views, shots, look = null) => page.evaluate(async ({ grab, views, shots, look }) => {
  const g = window.game, c = g.ecs.c, H = window.__h, me = g.player.id, by = window.__its;
  const [a, aa, tr, bt] = [c.actor.get(me), c.actor.get(by), c.transform.get(me), c.transform.get(by)];
  if (!aa.moves[grab]) return { error: `no ${grab} in it` };
  g.player.held = null;
  for (const e of c.ail?.keys() ?? []) c.ail.delete(e);
  Object.assign(a, { move: null, frame: 0, hitstop: 0 });
  Object.assign(aa, { move: null, frame: 0, hitstop: 0, worry: undefined, risen: undefined });
  Object.assign(c.brain.get(by) ?? {}, { state: 'engage', target: me, cooldown: 1e6, aware: 1 });
  const def = aa.moves[grab];
  const near = c.body.get(by).radius + 0.9;
  const put = () => {
    [tr.pos.x, tr.pos.z] = [bt.pos.x + Math.sin(bt.yaw) * near, bt.pos.z + Math.cos(bt.yaw) * near];
    tr.pos.y = g.world.ground(tr.pos.x, tr.pos.z);
    tr.prev = { ...tr.pos };
    tr.yaw = tr.prevYaw = bt.yaw + Math.PI;
    if (!look) return;
    window.__eye = null;
    g.lock.target = look === 'lock' ? by : null;
    g.camera.yaw = tr.yaw + { lock: 0, ahead: 0, beside: 1.5, behind: 2.9 }[look];
  };
  put();
  await window.__on(20, put);
  const first = Object.keys(aa.moves).find((m) => aa.moves[m].then === grab && H.GRIPS[m]); // a chain's second blow: from its first
  H.startMove(aa, first ?? grab);
  const from = (first ? aa.moves[first] : def).hit.window[0];
  await window.__on(from, () => { if (!g.player.held && aa.frame < from) put(); });
  if (!g.player.held) H.seize(g, by, me);
  const cols = [];
  const take = async (what) => {
    const col = { what, pictures: [], gaps: g.player.held ? window.__gaps(grab) : '', lens: look ? window.__lens() : '' };
    for (const v of views) col.pictures.push(await window.__take(v));
    cols.push(col);
  };
  const fight = () => {
    const h = g.player.held;
    if (!h) return;
    if (shots.wrench) (h.pose.wrench = Math.max(h.pose.wrench, 0.75));
    if (shots.torn >= 0 && h.pose.t >= shots.torn && g.frame % 6 === 0) H.struggle(g, g.player, { pressed: { dodge: true }, held: {} });
  };
  for (const t of shots.frames) {
    while (g.player.held && g.player.held.pose.t < t) await window.__on(Math.min(2, t - g.player.held.pose.t), fight);
    if (!g.player.held) break;
    await take(`${grab} ${g.player.held.pose.t} (${g.player.held.pose.style}, its ${aa.frame}, up ${g.player.held.pose.lift.toFixed(2)})`);
  }
  if (shots.after.length) {
    for (let k = 0; g.player.held && k < 400; k += 2) await window.__on(2, fight);
    let on = 0;
    for (const t of shots.after) {
      await window.__on(t - on);
      on = t;
      await take(`let go +${t} (${a.move} ${a.frame}; it: ${aa.move} ${aa.frame})`);
    }
  }
  return { cols };
}, { grab, views, shots, look });

const sheet = async (page, name, cols) => {
  const url = await page.evaluate(async (cols) => {
    const ims = await Promise.all(cols.map((c) => Promise.all(c.pictures.map(async (p) => { const im = new Image(); im.src = p; await im.decode(); return im; }))));
    const [w, h] = [ims[0][0].width, ims[0][0].height];
    const cv = Object.assign(document.createElement('canvas'), { width: w * cols.length, height: h * ims[0].length + 14 });
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = '11px sans-serif';
    ims.forEach((col, i) => {
      col.forEach((im, k) => ctx.drawImage(im, i * w, 14 + k * h));
      ctx.fillStyle = '#eee';
      ctx.fillText(cols[i].what, i * w + 4, 11);
    });
    return cv.toDataURL('image/png');
  }, cols);
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${out}/${name}.png`);
};

const CAMERA = ['lock', 'ahead', 'beside', 'behind'];
let { page, close } = await openFx(base, 'ghoul', { variant: '' });
for (const m of await makers(page)) {
  if (!m.id) {
    console.log(`nobody makes ${m.grab}`);
    continue;
  }
  ({ page, close } = await openFx(base, m.id, { variant: m.variant }));
  await stage(page, m);
  const [near, own] = [views.filter((v) => !CAMERA.includes(v)), views.filter((v) => CAMERA.includes(v))];
  const got = near.length ? await follow(page, m.grab, near, shots) : { cols: null };
  for (const v of got.error ? [] : own) { // (the camera goes its own way all through it: a hold for each)
    const more = await follow(page, m.grab, [v], shots, v);
    if (got.cols) more.cols.forEach((c, i) => got.cols[i]?.pictures.push(...c.pictures));
    else Object.assign(got, more);
  }
  if (got.error) console.log(got.error);
  else await sheet(page, `${m.grab}${flag('--tag', '')}`, got.cols);
  if (gaps) for (const c of got.cols ?? []) if (c.gaps) console.log(`${c.what}: ${c.gaps}${c.lens ? `; ${c.lens}` : ''}`);
}
await Promise.race([close(), new Promise((done) => setTimeout(done, 3000))]); // (a page that is kept does not always say that it was let go of)
process.exit(0);
