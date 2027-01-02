// node gallery.mjs <out dir> <port> <moon,lantern> <arena|world> <views, e.g. front,q34b,back,play> <id[:variant[:phase]]> ... : many creatures photographed in one session of the game.
// MODELS=<dir>: the creatures' models are read from there where it has them. A picture that is newer than its model is left as it is.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
const [out, port, lights, where, views, ...ids] = process.argv.slice(2);
const MODELS = process.env.MODELS;
mkdirSync(out, { recursive: true });
const BEGAN = Date.now(), JOBS = '/tmp/claude-0/s/094454384426/scratchpad/work/galjobs', LOADED = new Map();
/** The slot.sh this was started by, if any. */
function slotPid() {
  let pid = process.ppid;
  for (let k = 0; k < 4 && pid > 1; k++) {
    try {
      if (readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes('/slot.sh\0')) return pid;
      pid = Number(readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' ')[1]);
    } catch { return 0; }
  }
  return 0;
}
/** What waits in slot.sh with an order for this script and has not begun. */
function waiting() {
  const all = [];
  for (const pid of readdirSync('/proc').filter((n) => /^\d+$/.test(n))) {
    try {
      const a = readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').filter(Boolean);
      if (!a[0].endsWith('bash') || !a[1]?.endsWith('/slot.sh')) continue;
      const k = a.findIndex((w) => w.endsWith('/gallery.mjs'));
      if (k < 0) continue;
      if (readdirSync(`/proc/${pid}/task/${pid}`).includes('children') && readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(' ').some((c) => c && readFileSync(`/proc/${c}/cmdline`, 'utf8').startsWith('timeout'))) continue; // (at work)
      if (existsSync(`${JOBS}/${pid}.taken`)) continue;
      const env = Object.fromEntries(readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0').map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
      if (env.FAR || process.env.FAR) continue; // (from farther off: its own browser's)
      const [out, port, lights, where, views, ...ids] = a.slice(k + 1);
      all.push({ pid, out, port, lights, where, views, ids, models: env.MODELS, scale: Number(env.SCALE ?? '1.6') });
    } catch { /* (gone meanwhile) */ }
  }
  return all;
}
const claim = (pid) => { try { writeFileSync(`${JOBS}/${pid}.taken`, String(process.pid), { flag: 'wx' }); return true; } catch { return false; } };
/** Whether a body in this order was loaded here before it was dressed anew: then its own browser must take it. */
const stale = (ids) => MODELS && [...LOADED].some(([f, at]) => existsSync(f) && statSync(f).mtimeMs > at && ids.some((i) => f.includes(`/${i.split(':')[0]}`)));
mkdirSync(JOBS, { recursive: true });
{
  const me = slotPid(), mark = (k) => `${JOBS}/${me}.${k}`;
  const alive = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
  while (me && existsSync(mark('taken')) && !existsSync(mark('done')) && alive(Number(readFileSync(mark('taken'), 'utf8')))) await new Promise((r) => setTimeout(r, 1000));
  if (me && existsSync(mark('done'))) {
    process.stdout.write(readFileSync(mark('done'), 'utf8'));
    rmSync(mark('done')); rmSync(mark('taken'));
    process.exit(0);
  }
}
const pw = await import('/opt/node-tools/node_modules/playwright/index.js');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 576 } });
// (files.mjs hands them over: 1 GB held in this program otherwise)
const from = (route, f) => (existsSync(f) ? route.continue({ url: `http://localhost:5180/?p=${encodeURIComponent(f)}` }) : null);
if (MODELS) await page.route('**/creatures/models/*.s7m*', (route) => {
  const f = `${MODELS}/${new URL(route.request().url()).pathname.split('/').pop()}`;
  LOADED.set(f, Date.now());
  return from(route, f) ?? route.continue();
});
// (the new game is a frozen copy of the committed one: the pictures the tools have written since are read from the repository)
if (MODELS) await page.route('**/creatures/textures/*.jpg*', (route) => from(route, `/home/user/Seventy_Steps/public/creatures/textures/${new URL(route.request().url()).pathname.split('/').pop()}`) ?? route.fulfill({ status: 404, body: '' }));
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
page.on('console', (m) => { if ((m.type() === 'warning' && m.text().startsWith('creature')) || (m.type() === 'error' && m.text().includes('Shader'))) console.log(m.text().slice(0, 900)); });
const world = where === 'world';
const first = 'zoog'; // (asked for an ally, the developers' arena sets its placeholder Deep One of boxes beside it)
await page.goto(`http://localhost:${port}/${world ? '?fresh&debug&models' : `?spawn=${first}&debug&models`}`);
await page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab, null, { timeout: 240000 });
await page.waitForTimeout(world ? 8000 : 2500);
if (world) { await page.keyboard.press('Enter'); await page.waitForTimeout(1500); }
await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden')));
const scale = Number(process.env.SCALE ?? '1.6');
await page.evaluate((scale) => {
  const g = window.game, c = g.ecs.c, cam = window.camera;
  window.settings.fxCap = 0; window.settings.resolution = scale;
  const original = cam.updateMatrixWorld.bind(cam);
  cam.updateMatrixWorld = (force) => { const v = window.__cam; if (v) { cam.position.set(...v.pos); if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); } cam.lookAt(...v.at); } original(force); };
  const me = c.transform.get(g.player.id);
  window.__me = { x: me.pos.x, y: me.pos.y, z: me.pos.z };
  for (const [id, m] of [...c.model]) if (id !== g.player.id && m.startsWith('creature:')) g.ecs.despawn(id);
}, scale);
await page.evaluate(() => window.fxlab.hold(true));
const moon = await page.evaluate(async () => { const { worldUniforms } = await import('/src/render/worldMaterial.ts'); const l = worldUniforms.uLightDir.value; return Math.atan2(l.x, l.z); });
const V = { play: 0.25, front: 0, q34: Math.PI / 4, left: Math.PI / 2, back: Math.PI, right: -Math.PI / 2, q34b: -Math.PI * 0.75 };
/** Whether every body in the picture wears its sheet: `making` alone said so too early for some. */
const dressed = () => page.evaluate(async () => {
  let M;
  try { M = await import('/src/render/models/modelSheet.ts'); } catch { return 'old'; }
  const s = M.sheetsOf(window.pipeline.renderer);
  const two = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const t0 = performance.now();
  let late = false;
  while (performance.now() - t0 < 60000) {
    s.lacking = false;
    await two();
    if (!s.lacking) return late ? `late by ${Math.round(performance.now() - t0)} ms` : '';
    late = true;
    await s.settled();
  }
  return 'NEVER';
});
const t0 = Date.now(); const say = (...a) => process.env.VERBOSE && console.log(((Date.now() - t0) / 1000).toFixed(2), ...a);
/** The pictures of one order: `o` = {out, lights, views, ids}. */
async function take({ out, lights, views, ids }, console) {
for (const spec of ids) for (const light of lights.split(',')) {
  const [id, variant, phase] = spec.split(':');
  const file = (v) => `${out}/${spec.replaceAll(':', '-')}_${light}_${v}.png`;
  try {
    const s = await page.evaluate(async ({ id, variant, phase, world, moon, light }) => {
      const { spawnCreature } = await import('/src/systems/creatures.ts');
      const { loadedModel } = await import('/src/render/models/modelLoad.ts');
      const { assetAt } = await import('/src/data/modelAssets.ts');
      const { getEntity } = await import('/src/data/registry.ts');
      const g = window.game, c = g.ecs.c, me = window.__me;
      clearInterval(window.__mad);
      const mad = id === 'being_from_beyond'; // (only a mind at the brink sees it)
      g.mind.sanity = mad ? 10 : 100;
      if (mad) window.__mad = setInterval(() => { g.mind.sanity = 10; }, 16);
      const { MODELS } = await import('/src/render/models/modelSwitch.ts').catch(() => ({}));
      if (MODELS) MODELS.whole = id === 'the_unnamable'; // (what is only a shimmer in the air is drawn whole)
      const [x, z] = world ? [me.x + 4, me.z + 5] : [-2, 4];
      const yaw = moon - 0.45;
      const e = spawnCreature(g, id, { x, y: g.world.ground(x, z), z, yaw }, variant || undefined);
      const br = c.brain.get(e);
      const flies = br && (br.hover ?? br.def.params.hover) > 0;
      window.__br ??= c.brain.get.bind(c.brain); const mindOf = window.__br;
      c.brain.delete(e);
      c.brain.get = (i) => mindOf(i) ?? (flies && i === e ? br : undefined);
      const h = c.health.get(e); if (h) h.hp = h.max = 1e9;
      if (c.unseen?.has(e)) c.unseen.set(e, { revealed: 1e9 }); // (the Dunwich Horror as the powder shows it)
      for (let k = 0; k < 6; k++) { if (mad) g.mind.sanity = 10; window.fxlab.skip(1); }
      if (phase) Object.assign(c.fight.get(e), { phase: Number(phase), phasedAt: undefined });
      const def = br?.def ?? getEntity(id);
      const model = loadedModel(assetAt(def, Number(phase ?? 0)) ?? id) ?? loadedModel(def.model.asset);
      const t = c.transform.get(e); t.pos = { x, y: g.world.ground(x, z), z }; t.prev = { ...t.pos }; t.yaw = t.prevYaw = yaw;
      const m = c.mover.get(e); if (m) [m.face, m.vx, m.vz] = [yaw, 0, 0];
      const b = c.body.get(e); if (b) { b.vel = { x: 0, y: 0, z: 0 }; if (b.post !== undefined) b.post = yaw; }
      const act = c.actor.get(e); if (act?.move) [act.move, act.frame, act.hitstop] = [null, 0, 0];
      const p = c.transform.get(g.player.id);
      const a = light === 'lantern' ? [Math.max(2.6, (model?.radius ?? 0.5) + 2), 0.8] : [-14, 9];
      const right = [Math.cos(yaw), -Math.sin(yaw)];
      const [px, pz] = [x + Math.sin(yaw) * a[0] + right[0] * a[1], z + Math.cos(yaw) * a[0] + right[1] * a[1]];
      p.pos = { x: px, y: g.world.ground(px, pz), z: pz }; p.prev = { ...p.pos };
      window.__e = e;
      const scaleOf = model ? (def.bodyHeight ?? model.height) / model.height : 1;
      const wide = model ? Math.max(model.box[3] - model.box[0], model.box[5] - model.box[2]) * scaleOf : 1;
      const tall = model ? (model.box[4] - Math.min(0, model.box[1])) * scaleOf : 2;
      return { x, z, yaw, tall, wide, reach: (model?.radius ?? 0.5) * scaleOf, asset: model?.id };
    }, { id, variant, phase, world, moon, light });
    say('stood', spec, light);
    const size = Math.max(s.tall, s.wide * 0.62);
    const d = Math.max(1.6, size * 1.35 * Number(process.env.FAR ?? 1));
    const look = (v) => page.evaluate(({ x, z, a, d, tall, play, reach }) => { const y = window.game.world.ground(x, z); if (play) d = Math.max(7, reach + 6.5); window.__cam = { pos: [x + Math.sin(a) * d, play ? y + 2.3 : y + tall * 0.62 + 0.15, z + Math.cos(a) * d], at: [x, play ? y + Math.min(tall * 0.5, 2.4) : y + tall * 0.48, z], fov: play ? 66 : 50 }; }, { x: s.x, z: s.z, a: s.yaw + V[v], d, tall: s.tall, play: v === 'play', reach: s.reach });
    for (const v of views.split(',')) {
      await look(v);
      if (v === views.split(',')[0]) { await page.evaluate(() => window.fxlab.skip(0.3)); await page.waitForTimeout(350); }
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.waitForFunction(() => !(window.creatures.models.stats.making > 0), null, { timeout: 60000 });
      const late = await dressed();
      if (late && late !== 'old') console.log('LATE', spec, light, v, late);
      const url = await page.evaluate(() => window.pipeline.shot().toDataURL('image/png'));
      say('shot', v);
      writeFileSync(file(v), Buffer.from(url.split(',')[1], 'base64'));
    }
    if (MODELS) { // (the same places without it, to tell the body from the ground: bright.py)
      await page.evaluate(() => { window.game.ecs.despawn(window.__e); window.__e = undefined; });
      for (const v of views.split(',')) {
        await look(v);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        writeFileSync(file(v).replace('.png', '.bare.png'), Buffer.from((await page.evaluate(() => window.pipeline.shot().toDataURL('image/png'))).split(',')[1], 'base64'));
      }
    }
    if (process.env.VERBOSE) console.log(spec, JSON.stringify(s));
    console.log('done', spec, light, s.asset);
  } catch (e) { console.log('failed', spec, light, String(e).slice(0, 300)); }
  await page.evaluate(() => { if (window.__e !== undefined) window.game.ecs.despawn(window.__e); window.__e = undefined; });
}
}
await take({ out, lights, views, ids }, console);
if (!world) await serveOthers(); // (the game is open: who waits for a browser with the like order gets its pictures from here)
await browser.close();

/** Orders still waiting in slot.sh for this port, as many as fit in the time this browser has. Each is taken once (galjobs/<pid>.taken), and told in galjobs/<pid>.done what it would have printed. */
async function serveOthers() {
  while (Date.now() - BEGAN < 840000) {
    const next = waiting().find((w) => w.port === port && w.where === where && (w.models ?? '') === (MODELS ?? '') && w.scale === scale && !stale(w.ids) && claim(w.pid));
    if (!next) return;
    const lines = [];
    try { await take(next, { log: (...a) => lines.push(a.join(' ')) }); } catch (e) { rmSync(`${JOBS}/${next.pid}.taken`, { force: true }); throw e; }
    writeFileSync(`${JOBS}/${next.pid}.done`, lines.join('\n') + '\n');
  }
}
