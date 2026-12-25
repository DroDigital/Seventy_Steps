/**
 * The measure of a creature's effects (docs/FX_FIDELITY.md §1): every blow it has, photographed in the running game at the moments
 * that matter, from the investigator's shoulder and from the side, with what each costs. Needs Playwright with a Chromium
 * (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/creature_shots.mjs) and the dev server (`npm run dev`).
 *
 *   node tools/fx_shots.mjs <out dir> <creature> [--moves a,b]      each blow at six moments, on one sheet: its tell begun; its last 20 frames
 *                                                                   begun; 6 frames before it lands; it lands; it ends; half a second after
 *   node tools/fx_shots.mjs <out dir> <creature> --phase-change     its change of phase, a picture every 12 frames (--every n)
 *   options: --variant eldritch|boss   --phase 1 (its fight held in its second phase)   --realm dreamlands [--roof] (in that realm's colours)
 *            --flood (its floor under a horror's flood)   --gap 9 (metres to the investigator)   --only play|side
 *            --frames 20,30,40 (these frames of the move instead)   --around -2,2,6 (or these, counted from the first it lands on)   --zoom 1.6 (the pictures' own size, times 400 x 225)   --old (the effects as they were, for a horror brought over: data/fxReworked.ts)
 *            --url http://127.0.0.1:5173   --side 24 (metres from it the side view stands)   --turn 0.6 (radians the shoulder view is turned aside: a thing no taller than he is stands behind him)   --fov 38 (closer)
 *
 * It writes one <move>.png a blow (the investigator's view above, the side's below) and costs.json: the particles, marks and
 * lights alive at each moment. The world is stepped two ticks a drawn picture, so that what an effect sheds is shed as it is in play.
 */

import { mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const [out, creature] = args;
if (!out || !creature || creature.startsWith('--')) throw new Error('usage: fx_shots.mjs <out dir> <creature> [--moves a,b] ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const variant = flag('--variant', '');
const zoom = Number(flag('--zoom', '1.4'));
const only = flag('--only', '');
const realm = flag('--realm', '');
mkdirSync(out, { recursive: true });

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 400)));
page.on('console', (m) => { if (m.type() === 'error' && m.text().includes('Shader')) console.log(m.text().slice(0, 1400)); });
await page.goto(`${base}/?spawn=${creature}${variant ? `&variant=${variant}` : ''}&debug${args.includes('--old') ? '&fx=old' : ''}`);
await page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab, null, { timeout: 240000 });
await page.waitForTimeout(2500);
await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')));

const about = await page.evaluate(async ({ creature, realm, roof, flood, phase }) => {
  const g = window.game;
  const c = g.ecs.c;
  window.settings.fxCap = 0;
  window.settings.resolution = 1;
  if (realm) {
    const { indoors } = await import('/src/render/realmLook.ts');
    const { looks } = window.look;
    Object.assign(looks.hub, roof ? indoors(looks[realm]) : looks[realm]); // (the arena is drawn in the hub's)
    window.look.snap();
  }
  const id = [...c.model].find(([, m]) => m.startsWith(`creature:${creature}`))[0];
  const mind = c.brain.get(id);
  c.brain.delete(id); // it acts only as told...
  if ((mind.hover ?? mind.def.params.hover) > 0) { // ...but a flyer's is still given to who asks for it by name: it is what holds it in the air
    const get = c.brain.get.bind(c.brain);
    c.brain.get = (e) => (e === id ? mind : get(e));
  }
  c.health.get(id).hp = c.health.get(id).max = 1e9;
  c.health.get(g.player.id).hp = c.health.get(g.player.id).max = 1e9;
  window.fxlab.hold(true);
  window.fxlab.skip(8); // (its arrival is let play out first)
  if (phase && c.fight.has(id)) Object.assign(c.fight.get(id), { phase, phasedAt: undefined });
  const at = c.transform.get(id);
  const spot = [at.pos.x, at.pos.z]; // where it stands before each blow
  window.__fx = { id, spot, flood, name: c.dread.get(id)?.id ?? creature }; // (named to the lab: the nearest foe may be one of the arena's straw men)
  /** One drawn picture, `n` ticks on; the flood, if asked for, held full. */
  window.__fx.step = async (n) => {
    window.fxlab.skip(n / 60);
    if (flood) Object.assign(g.reality, { flood: 1, floodAt: { x: spot[0], z: spot[1], radius: 40, y: g.world.ground(spot[0], spot[1]) } });
    await new Promise((done) => requestAnimationFrame(done));
  };
  const body = c.body.get(id);
  return { height: body.height, radius: body.radius, moves: Object.fromEntries(Object.entries(c.actor.get(id).moves).map(([n, d]) => [n, JSON.parse(JSON.stringify(d))])) };
}, { creature, realm, roof: args.includes('--roof'), flood: args.includes('--flood'), phase: Number(flag('--phase', '0')) });

const SKIP = new Set(['death', 'stagger', 'guardBreak', 'parried', 'evade', 'burst']);
/** The first frame a blow does what it does, and the last. */
const liveOf = (d) => {
  if (d.hit) return d.hit.window;
  if (d.sweep) return d.sweep.window;
  if (d.barrage) return d.barrage.window;
  if (d.sanity) return d.sanity.window;
  if (d.pull) return d.pull.window ?? [Math.round(d.frames * 0.4), Math.round(d.frames * 0.7)];
  const f = d.volley?.frame ?? d.shot?.frame ?? d.marks?.frame ?? d.pool?.frame ?? d.wave?.frame ?? d.cloud?.frame ?? d.effect?.window?.[0] ?? Math.round(d.frames / 2);
  return [f, f + 8];
};
const asked = flag('--moves', '');
const names = asked ? asked.split(',') : Object.keys(about.moves).filter((n) => !SKIP.has(n));
const big = Math.max(about.height, about.radius * 2);
const SIDE = Number(flag('--side', String(Math.max(5, big * 1.9))));

/** Sets the two before one another, the lens at `view`, and the blow begun. */
const begin = (name, view, gap) => page.evaluate(async ({ name, view, gap, side, height, turn, fov }) => {
  const g = window.game, c = g.ecs.c, s = window.__fx;
  const act = c.actor.get(s.id);
  window.fxlab.skip(12); // (what the last blow left is let go of, undrawn)
  await s.step(1);
  Object.assign(act, { move: null, frame: 0, hitstop: 0 });
  const t = c.transform.get(s.id);
  t.pos = { x: s.spot[0], y: g.world.ground(...s.spot), z: s.spot[1] };
  t.prev = { ...t.pos };
  t.yaw = t.prevYaw = Math.PI * 0.8;
  const m = c.mover.get(s.id);
  if (m) [m.face, m.vx, m.vz] = [t.yaw, 0, 0];
  window.fxlab.target(s.name);
  window.fxlab.place({ dist: gap });
  window.fxlab.look(view === 'play'
    ? { yaw: turn, dist: gap + 3.6, up: 2.3, aim: Math.min(height * 0.42, 1.1 + gap * 0.28), fov }
    : { yaw: Math.PI * 0.36, dist: side, up: height * 0.42 + 1, aim: height * 0.36, fov: 50, mix: 0.25 });
  await s.step(1);
  if (name) window.fxlab.fire(name);
  await s.step(1);
}, { name, view, gap, side: SIDE, height: about.height, turn: Number(flag('--turn', '0.16')), fov: Number(flag('--fov', '62')) });

/** Steps on to frame `f` of the move (or so many ticks from its start, once it is over), and takes the picture and the count. */
const at = (f) => page.evaluate(async ({ f, zoom }) => {
  const g = window.game, s = window.__fx;
  const a = g.ecs.c.actor.get(s.id);
  const now = () => (a.move ? Math.max(a.frame, s.ticks ?? 0) : s.ticks ?? 0);
  if (f < (s.ticks ?? 0) || s.fresh) [s.ticks, s.fresh] = [a.frame, false];
  const quiet = f - now() - 40; // (a long wait is stepped undrawn: only what is shed in the last two thirds of a second is seen)
  if (quiet > 8) { window.fxlab.skip(quiet / 60); s.ticks = now() + (a.move ? 0 : quiet); await s.step(0); }
  while (now() < f) { const n = Math.min(2, f - now()); await s.step(n); s.ticks = now() + (a.move ? 0 : n); }
  await new Promise((done) => requestAnimationFrame(done));
  const src = window.pipeline.shot();
  const cv = Object.assign(document.createElement('canvas'), { width: Math.round(400 * zoom), height: Math.round(225 * zoom) });
  cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  const cost = {};
  window.scene.traverse((o) => { if (o.name?.startsWith('fx:') && o.visible) cost[o.name.slice(3)] = (cost[o.name.slice(3)] ?? 0) + (o.count ?? 1); });
  return { url: cv.toDataURL('image/png'), cost, frame: a.frame, move: a.move };
}, { f, zoom });

/** Rows of pictures on one sheet, each labelled. */
const sheet = async (name, rows, labels) => {
  const url = await page.evaluate(async ({ rows, labels, zoom }) => {
    const [w, h] = [Math.round(400 * zoom), Math.round(225 * zoom)];
    const cv = Object.assign(document.createElement('canvas'), { width: w * Math.max(...rows.map((r) => r.length)), height: (h + 14) * rows.length });
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = '11px sans-serif';
    for (let r = 0; r < rows.length; r++) for (let i = 0; i < rows[r].length; i++) {
      const im = new Image();
      im.src = rows[r][i];
      await im.decode();
      ctx.drawImage(im, i * w, r * (h + 14) + 14);
      ctx.fillStyle = '#eee';
      ctx.fillText(labels[r][i], i * w + 4, r * (h + 14) + 11);
    }
    return cv.toDataURL('image/png');
  }, { rows, labels, zoom });
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
};

const costs = {};
const views = only ? [only] : ['play', 'side'];
if (args.includes('--phase-change')) {
  const every = Number(flag('--every', '12'));
  const count = Number(flag('--count', '16'));
  for (const view of views) {
    await begin(null, view, Number(flag('--gap', String(about.radius + 6))));
    await page.evaluate(() => {
      const g = window.game, s = window.__fx;
      s.ticks = 0;
      const f = g.ecs.c.fight.get(s.id);
      Object.assign(f, { phase: f.phase + 1, phasedAt: f.frames });
      g.events.emit('BossPhase', { entity: s.id, phase: f.phase });
    });
    const [urls, labels, cost] = [[], [], []];
    for (let i = 0; i < count; i++) {
      const p = await at(i * every);
      urls.push(p.url);
      labels.push(`${view} +${i * every}  ${JSON.stringify(p.cost)}`);
      cost.push(p.cost);
    }
    const [rows, names] = [[], []];
    for (let i = 0; i < urls.length; i += 4) { rows.push(urls.slice(i, i + 4)); names.push(labels.slice(i, i + 4)); }
    await sheet(`phase_${view}`, rows, names);
    costs[`phase:${view}`] = cost;
  }
} else for (const name of names) {
  const d = about.moves[name];
  if (!d) { console.log(`no blow ${name}: ${Object.keys(about.moves).join(', ')}`); continue; }
  const live = liveOf(d);
  const frames = args.includes('--frames') ? flag('--frames', '').split(',').map(Number)
    : args.includes('--around') ? flag('--around', '').split(',').map((f) => Math.max(1, live[0] + Number(f)))
    : [Math.max(4, live[0] - 48), live[0] - 20, live[0] - 6, live[0] + 1, live[1], live[1] + 30].map((f) => Math.max(1, f));
  const reach = d.hit ? d.hit.reach + (d.motion?.dir === 'facing' ? (d.motion.distance ?? 0) * 0.6 : 0) : 8;
  const gap = Number(flag('--gap', String(Math.min(14, Math.max(about.radius + 1.6, reach)))));
  const [rows, labels] = [[], []];
  costs[name] = { live, frames };
  for (const view of views) {
    await begin(name, view, gap);
    await page.evaluate(() => { window.__fx.fresh = true; });
    const [row, label] = [[], []];
    for (const f of frames) {
      const p = await at(f);
      row.push(p.url);
      label.push(`${view} f${f} (${f - live[0] >= 0 ? '+' : ''}${f - live[0]})  ${JSON.stringify(p.cost)}`);
      (costs[name][view] ??= []).push(p.cost);
    }
    for (let i = 0; i < row.length; i += 3) { rows.push(row.slice(i, i + 3)); labels.push(label.slice(i, i + 3)); }
  }
  await sheet(name, rows, labels);
  console.log(name, 'live', live.join('..'), JSON.stringify(costs[name].play ?? costs[name].side));
}
writeFileSync(`${out}/costs.json`, JSON.stringify(costs, null, 1));
await browser.close();
