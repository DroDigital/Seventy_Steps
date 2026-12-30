// Films a journey in the running game, frame by frame, with the page's clocks in hand. The same for the old game and the new.
//   node veil_film.mjs <url base> <out dir> <kind> [--from sign] [--to sign] [--fps 15] [--secs 4.5] [--near 1] [--scale 1]
// kind: travel | gate | death | dream
import { mkdirSync, writeFileSync } from 'node:fs';
const args = process.argv.slice(2);
const [base, out, kind] = args;
const flag = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const [from, to, fps, secs, near] = [flag('--from', 'hub_quad'), flag('--to', 'arkham_streets'), Number(flag('--fps', '15')), Number(flag('--secs', '4.5')), Number(flag('--near', '1'))];
mkdirSync(out, { recursive: true });
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: Number(flag('--scale', '1')) });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 400)));
page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) console.log('console', m.text().slice(0, 500)); });
await page.route((url) => /^\/(audio|music|voice)\//.test(url.pathname), (r) => r.abort());
await page.addInitScript(() => {
  const real = { now: performance.now.bind(performance), raf: requestAnimationFrame.bind(window), caf: cancelAnimationFrame.bind(window), wait: setTimeout.bind(window), clear: clearTimeout.bind(window) };
  let [held, now, lag, id] = [false, 0, 0, 1e6];
  const [timers, frames, moving] = [new Map(), new Map(), new Map()];
  const time = () => (held ? now : real.now() - lag);
  performance.now = time;
  const arm = (n, t) => { if (!held) t.real = real.wait(() => { if (timers.delete(n)) t.fn(); }, Math.max(0, t.at - time())); };
  window.setTimeout = (fn, ms = 0, ...a) => { const n = ++id; const t = { at: time() + Math.max(0, ms || 0), fn: () => fn(...a) }; timers.set(n, t); arm(n, t); return n; };
  window.clearTimeout = (n) => { const t = timers.get(n); if (t) { real.clear(t.real); timers.delete(n); } else real.clear(n); };
  window.requestAnimationFrame = (fn) => { const n = ++id; frames.set(n, fn); if (!held) real.raf(() => { if (!held && frames.delete(n)) fn(time()); }); return n; };
  window.cancelAnimationFrame = (n) => void frames.delete(n);
  const animate = (ms) => {
    for (const a of document.getAnimations()) {
      const end = a.effect.getComputedTiming().endTime;
      if (!moving.has(a)) moving.set(a, Number(a.currentTime ?? 0));
      else moving.set(a, moving.get(a) + ms);
      const at = moving.get(a);
      if (at >= end) a.finish(); else { a.pause(); a.currentTime = at; }
    }
  };
  window.clock = {
    hold() { now = time(); held = true; for (const t of timers.values()) real.clear(t.real); },
    async frame(ms) {
      now += ms;
      for (const [n, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now && timers.delete(n)) t.fn();
      const due = [...frames.values()]; frames.clear();
      for (const f of due) f(now);
      animate(ms);
      await new Promise((done) => real.raf(() => real.wait(done, 0)));
    },
    now: time,
    real: real.now,
    wait: (ms) => new Promise((done) => real.wait(done, ms)),
    paint: (fn) => real.raf(fn),
  };
});
const t0 = Date.now();
const lap = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)} s] ${s}`);
await page.goto(`${base}/?fresh&debug`);
for (let i = 0; i < 900; i++) { if (await page.evaluate(() => !!(window.game && window.world && window.cinema && window.pipeline && window.journeys)).catch(() => false)) break; await new Promise((r) => setTimeout(r, 250)); }
const blind = (on) => page.evaluate((off) => { const r = window.pipeline.renderer; r.__draw ??= r.render.bind(r); r.render = off ? () => {} : r.__draw; }, on);
await blind(true);
if (near !== 2) await page.evaluate(async (n) => { const { WORLD } = await import('/src/data/tuning.ts'); [WORLD.load, WORLD.keep] = [n, n + 1]; }, near);
lap('world made');
for (let i = 0; i < 400; i++) { if (!(await page.evaluate(() => window.journeys.busy || window.veil.active))) break; await new Promise((r) => setTimeout(r, 250)); }
lap('stands in the world');
const walk = Number(flag('--walk', '0')); // metres before the gate that the walk up to it begins (0: they stand at it and step in)
await page.evaluate(async ({ from, to, kind, walk }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  const g = window.game;
  for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
  const cp = await import('/src/systems/checkpoints.ts');
  for (const s of [from, to]) g.overworld.discovered.add(s);
  for (const r of ['hub', 'arkham', 'innsmouth', 'dunwich', 'mountains', 'dreamlands', 'beyond', 'kn_yan', 'providence', 'vermont']) if (!location.search.includes('epigraph')) g.overworld.told.add(`seen:${r}`);
  if (kind === 'gate') {
    const gate = cp.gatePlace(from);
    const yaw = gate.yaw ?? ({ n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 })[gate.face] ?? 0;
    const { yawOfDir } = await import('/src/world/worldMap.ts');
    const y = yawOfDir(gate.face);
    const off = walk || 2.4;
    cp.teleport(g, { x: gate.x + Math.sin(y) * off, z: gate.z + Math.cos(y) * off, yaw: y + Math.PI });
  } else {
    const s = cp.signPlace(from);
    cp.teleport(g, s.rest);
    g.overworld.sign = from;
    g.player.checkpoint = { ...s.rest };
    if (kind !== 'death') g.player.kneeling = { x: s.x, z: s.z };
  }
  const p = g.ecs.c.transform.get(g.player.id).pos;
  window.world.update(p.x, p.z, 300000);
}, { from, to, kind, walk });
for (let i = 0; i < 400; i++) { if (await page.evaluate(() => window.world.pending === 0)) break; await new Promise((r) => setTimeout(r, 250)); }
await page.waitForTimeout(3000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body > div')) if (/fx cap/.test(d.textContent)) d.remove(); });
await page.evaluate(() => { window.relief?.finish?.(); return window.near?.finish?.(); }).catch(() => {});
lap('at the place');
await blind(false);
await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
lap('drawn');
await page.evaluate(async () => {
  window.clock.hold();
  const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/ui\/deep\.ts/.test(n)); // (the same module the game has: a second one would be a second water)
  window.theDeep = url ? (await import(url)).theDeep() : null;
  window.theDeep?.hold(true);
  window.frameOf = async (ms) => { await window.clock.frame(ms); await window.theDeep?.step(ms / 1000); await new Promise((done) => window.clock.paint(() => window.clock.paint(done))); };
});
const step = 1000 / fps;
let n = 0;
const shoot = async () => page.screenshot({ path: `${out}/${String(n++).padStart(3, '0')}.png` });
for (let i = 0; i < 2; i++) await page.evaluate((ms) => window.frameOf(ms), step);
await shoot();
if (kind === 'gate' && walk) await page.keyboard.down('KeyW');
else await page.evaluate(async ({ kind, from, to }) => {
  const g = window.game;
  const cp = await import('/src/systems/checkpoints.ts');
  const { story, t } = await import('/src/core/i18n.ts');
  if (kind === 'travel') { const s = cp.signPlace(to); window.journeys.go(story(s.name).toUpperCase(), () => cp.travel(g, to), undefined, s.region); }
  else if (kind === 'gate') { const { enterGate } = await import('/src/systems/gateWalk.ts'); enterGate(g, cp.gatePlace(from)); }
  else if (kind === 'death') { const { hurtPlayer } = await import('/src/systems/combat.ts').catch(() => ({})); g.ecs.c.health.get(g.player.id).immortal = false; window.__die = true; g.ecs.c.health.get(g.player.id).hp = 0; const at = { ...g.ecs.c.transform.get(g.player.id).pos }; Object.assign(g.ecs.c.actor.get(g.player.id), { move: 'death', frame: 0 }); g.events.emit('Died', { entity: g.player.id, by: null, killer: null, at }); }
  else if (kind === 'quit') window.journeys.leave ? window.journeys.leave(() => (window.left = true)) : window.veil.cover('', 0.8);
  else if (kind === 'dream') { const m = await import('/src/ui/signMenu.ts'); g.overworld.slain.add('boss:keziah_mason'); window.journeys.go(t('sign.descendCard'), () => cp.dream(g), story('Seventy steps go down.')); }
}, { kind, from, to });
// --keep 4:name,8:other : the world's own picture, its depth and camera, kept at those frames for the bench (S/frames)
const keep = new Map((flag('--keep', '') || '').split(',').filter(Boolean).map((k) => [Number(k.split(':')[0]), k.split(':')[1]]));
async function kept(name) {
  const r = await page.evaluate(async (from) => {
    const { worldUniforms } = await import('/src/render/worldMaterial.ts');
    const { game, pipeline } = window;
    const [stand] = [pipeline.passage?.stand];
    if (pipeline.passage) pipeline.passage.stand = null;
    const u = pipeline.post.uniforms;
    const shot = pipeline.shot().toDataURL('image/png');
    if (pipeline.passage) pipeline.passage.stand = stand;
    const R = pipeline.renderer;
    const src = await (await fetch('/src/render/pipeline.ts')).text();
    const T = await import(src.match(/from "(\/node_modules\/[^"]*deps\/three\.js[^"]*)"/)[1]);
    const [w, h] = [pipeline.size.x, pipeline.size.y];
    const target = new T.WebGLRenderTarget(w, h, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    const mat = new T.ShaderMaterial({ uniforms: { d: { value: u.tDepth.value } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D d; void main(){ gl_FragColor = vec4(texture2D(d, vUv).x, 0.0, 0.0, 1.0); }', depthTest: false, depthWrite: false });
    const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const mesh = new T.Mesh(tri, mat); mesh.frustumCulled = false; const sc = new T.Scene(); sc.add(mesh);
    R.setRenderTarget(target); R.render(sc, new T.Camera());
    const buf = new Float32Array(w * h * 4); R.readRenderTargetPixels(target, 0, 0, w, h, buf); R.setRenderTarget(null); target.dispose();
    const two = new Float32Array(w * h * 2); for (let i = 0; i < w * h; i++) two[i * 2] = buf[i * 4];
    let s = ''; const bytes = new Uint8Array(two.buffer); for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    const tr = game.ecs.c.transform.get(game.player.id);
    const { gatePlace } = await import('/src/systems/checkpoints.ts');
    const { worldLayout } = await import('/src/world/placements.ts');
    const { yawOfDir } = await import('/src/world/worldMap.ts');
    const off = (t) => Math.hypot(t.x - tr.pos.x, t.z - tr.pos.z);
    const gate = worldLayout().gates.filter((t) => off(t) < 12).sort((a, b) => off(a) - off(b))[0];
    return { w, h, shot, depth: btoa(s), camPos: u.uCamPos.value.toArray(), camWorld: u.uCamWorld.value.toArray(), projInv: u.uProjInv.value.toArray(), proj: u.uProj.value.toArray(), view: u.uView.value.toArray(), flame: worldUniforms.uFlamePos.value.toArray(), feet: [tr.pos.x, tr.pos.y, tr.pos.z], yaw: tr.yaw, region: game.overworld?.region, gate: gate ? [gate.x, gate.y ?? game.world.ground(gate.x, gate.z), gate.z, yawOfDir(gate.face)] : null, gateId: gate?.id };
  }, from);
  const dir = '/tmp/claude-0/s/063095132402/scratchpad/frames';
  writeFileSync(`${dir}/${name}.png`, Buffer.from(r.shot.split(',')[1], 'base64'));
  writeFileSync(`${dir}/${name}.depth`, Buffer.from(r.depth, 'base64'));
  const { shot, depth, ...rest } = r;
  writeFileSync(`${dir}/${name}.json`, JSON.stringify(rest));
  lap(`kept ${name} ${r.w}x${r.h}`);
}
const auto = flag('--auto', '');
let [was, after] = [{ k: -1, covered: false }, 0];
for (let s = 0; s < secs; s += step / 1000) {
  await page.evaluate((ms) => window.frameOf(ms), step);
  if (keep.has(n)) await kept(keep.get(n));
  if (auto) { // --auto name: the world's own picture at three moments of the walk in, and as one stands on the other side
    const now = await page.evaluate(() => ({ pass: window.game.player.gatePass?.frame ?? 0, covered: window.veil.covered }));
    const k = Math.floor(now.pass / 20);
    if (now.pass && k !== was.k) await kept(`${auto}_in${k}`);
    if (was.covered && !now.covered) after = 3;
    else if (after > 0 && --after === 0) await kept(`${auto}_out`);
    was = { k: now.pass ? k : was.k, covered: now.covered };
    if (now.pass && kind === 'gate' && walk) await page.keyboard.up('KeyW');
  }
  await shoot();
}
lap(`${n} frames`);
await browser.close();
