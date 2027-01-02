/**
 * What a great fight costs a frame (docs/IMPACT.md "Measured"): a crowd kept up about the investigator in the open world, fighting him, while he strikes
 * at them without a rest; the same fight three ways: `none die` (his blows land and nothing falls or bleeds), `gore off` (one dies at every blow, and falls)
 * and `all` (they bleed, too, and the blade takes off what it goes through). Each is told by the milliseconds from frame to frame, the milliseconds of the
 * game's own work in one (`busy`: what is left where the screen's rate holds the frames back), and the slowest of both. Needs Playwright and `npm run dev`.
 *
 *   node tools/fight_bench.mjs [--url http://127.0.0.1:5173] [--foes 12] [--seconds 12] [--rounds 2] [--at hub_quad] [--weapon axe]
 *                              [--creatures cthulhu_cultist,ghoul,deep_one,zoog] [--software]
 *
 * It is drawn by this machine's own graphics card, as the game is (the first line says which it is: "SwiftShader" is no card), or in software with `--software`.
 */

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const [base, foes, seconds, rounds] = [flag('--url', 'http://127.0.0.1:5173'), Number(flag('--foes', '12')), Number(flag('--seconds', '12')), Number(flag('--rounds', '2'))];
const spec = { foes, seconds, at: flag('--at', 'hub_quad'), weapon: flag('--weapon', 'axe'), creatures: flag('--creatures', 'cthulhu_cultist,ghoul,deep_one,zoog').split(',') };
const [profile, wanted] = [args.includes('--profile'), flag('--profile', 'all')];
/** Where a fight's time went: the functions that took the most of it themselves, and those under which the most was spent. */
function tellProfile({ nodes, samples, timeDeltas }) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const [own, under, parent] = [new Map(), new Map(), new Map()];
  for (const n of nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const word = (n) => `${n.callFrame.functionName || '(nameless)'} ${n.callFrame.url.replace(/^.*?\/(src|node_modules)\//, '$1/').replace(/\?.*$/, '')}:${n.callFrame.lineNumber + 1}`;
  let all = 0;
  let [frame, worst] = [{ ms: 0, under: new Map() }, { ms: 0, under: new Map() }]; // the slowest picture by itself: where a hitch comes from
  samples.forEach((id, i) => {
    const ms = timeDeltas[i] / 1000;
    all += ms;
    own.set(word(byId.get(id)), (own.get(word(byId.get(id))) ?? 0) + ms);
    const seen = new Set();
    for (let at = id; at !== undefined; at = parent.get(at)) seen.add(word(byId.get(at)));
    for (const w of seen) under.set(w, (under.get(w) ?? 0) + ms);
    if (![...seen].some((w) => w.startsWith('frame src/core/loop.ts'))) return void (byId.get(id).callFrame.functionName !== '(garbage collector)' && (frame = { ms: 0, under: new Map() }));
    frame.ms += ms;
    for (const w of seen) frame.under.set(w, (frame.under.get(w) ?? 0) + ms);
    if (frame.ms > worst.ms) worst = frame;
  });
  console.log(`\n${wanted}: the slowest picture, ${worst.ms.toFixed(0)} ms`);
  for (const [w, ms] of [...worst.under].sort((a, b) => b[1] - a[1]).slice(0, 24)) console.log(`${ms.toFixed(1).padStart(7)} ms  ${w}`);
  for (const [title, m] of [['by itself', own], ['with all it calls', under]]) {
    console.log(`\n${wanted}: ${title}`);
    for (const [w, ms] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 28)) console.log(`${((ms / all) * 100).toFixed(1).padStart(6)}%  ${w}`);
  }
}
const card = args.includes('--software') ? ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] : process.platform === 'darwin' ? ['--use-angle=metal'] : [];

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: [...card, '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
  const cdp = profile ? await page.context().newCDPSession(page) : null;
  await page.addInitScript(() => { // how long the game is at work in each frame
    performance.setResourceTimingBufferSize(20000);
    const ask = window.requestAnimationFrame.bind(window);
    window.__frames = [];
    let [began, busy] = [0, 0];
    window.requestAnimationFrame = (f) => ask((t) => {
      const from = performance.now();
      if (t !== began) { window.__frames.push({ at: from, busy }); [began, busy] = [t, 0]; }
      f(t);
      busy += performance.now() - from;
    });
  });
  await page.goto(`${base}/?fresh&debug`);
  await page.waitForFunction(() => window.game && window.world && window.pipeline && window.creatures, null, { timeout: 300000 });
  console.log(await page.evaluate(() => {
    const gl = window.pipeline.renderer.getContext();
    const more = gl.getExtension('WEBGL_debug_renderer_info');
    return more ? gl.getParameter(more.UNMASKED_RENDERER_WEBGL) : 'unknown';
  }));
  await page.evaluate(async (o) => {
    const { travel } = await import('/src/systems/checkpoints.ts');
    const { equip } = await import('/src/systems/arms.ts');
    const { spawnCreature } = await import('/src/systems/creatures.ts');
    const { startMove } = await import('/src/systems/actions.ts');
    const g = window.game;
    const c = g.ecs.c;
    g.overworld.discovered.add(o.at);
    travel(g, o.at);
    g.player.kneeling = null;
    if (!g.player.arms.includes(o.weapon)) g.player.arms.push(o.weapon);
    equip(g, o.weapon);
    const mine = new Set();
    let [dies, many, blows, slain, made] = [false, 0, 0, 0, 0];
    window.__fight = (on, n) => { [dies, many, slain] = [on, n, 0]; if (n === 0) { for (const id of mine) g.ecs.despawn(id); mine.clear(); } };
    const step = { ms: 0, steps: 0, all: 0, moving: 0, shapes: 0, ground: 0 }; // the physics of the fallen (render/physics/fallen.ts), as it is stepped
    const loaded = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /rapier3d\/pipeline\/world\.js/.test(n)); // (the very copy the game has: its address carries a version)
    const { World } = await import(loaded ?? '/node_modules/@dimforge/rapier3d/pipeline/world.js');
    const own = World.prototype.step;
    World.prototype.step = function (...a) {
      const from = performance.now();
      own.apply(this, a);
      step.ms += performance.now() - from;
      if (step.steps++ % 20 === 0) {
        this.bodies.forEach((b) => { step.all++; if (b.isDynamic() && !b.isSleeping()) step.moving++; });
        this.colliders.forEach((s) => { step.shapes++; if (!s.parent()) step.ground++; });
        step.looks = (step.looks ?? 0) + 1;
      }
    };
    window.__physics = () => { const was = { ...step }; Object.assign(step, { ms: 0, steps: 0, all: 0, moving: 0, shapes: 0, ground: 0, looks: 0 }); return was; };
    window.__slain = () => slain;
    window.__standing = () => mine.size;
    let [frame, held] = [-1, 0];
    window.__held = () => { const n = held; held = 0; return n; };
    setInterval(() => {
      if (g.frame === frame) { // the world stands still: a card says what the slain had on them
        held++;
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Escape', key: 'Escape', bubbles: true }));
      }
      frame = g.frame;
      const me = c.transform.get(g.player.id);
      const a = c.actor.get(g.player.id);
      Object.assign(c.health.get(g.player.id), { hp: 1e9, max: 1e9 });
      for (const id of mine) if (!c.transform.has(id) || c.dead.has(id) || c.health.get(id).hp <= 0) { mine.delete(id); slain++; }
      while (mine.size < many) {
        const [way, far] = [made * 2.4, 3 + (made % 5)];
        const [x, z] = [me.pos.x + Math.sin(way) * far, me.pos.z + Math.cos(way) * far];
        const id = spawnCreature(g, o.creatures[made++ % o.creatures.length], { x, y: g.world.ground(x, z), z, yaw: way + Math.PI });
        if (id === undefined) break;
        mine.add(id);
      }
      for (const id of mine) Object.assign(c.health.get(id), dies ? { hp: 1 } : { hp: 1e9, max: 1e9 });
      if (a.move !== null) return;
      const near = [...mine].map((id) => [id, c.transform.get(id).pos]).sort((p, q) => Math.hypot(p[1].x - me.pos.x, p[1].z - me.pos.z) - Math.hypot(q[1].x - me.pos.x, q[1].z - me.pos.z))[0];
      if (near) me.yaw = me.prevYaw = Math.atan2(near[1].x - me.pos.x, near[1].z - me.pos.z);
      startMove(a, blows++ % 2 ? 'heavy1' : 'light1');
    }, 50);
  }, spec);

  console.log(`${foes} foes kept up at ${spec.at}, ${seconds} s each`);
  console.log('fight       frame ms  slowest 1%  worst   busy ms  slowest 1%  worst   over 16.7 ms  slain  draws  triangles');
  for (let k = 0; k <= rounds; k++) {
    for (const [name, many, dies, gore] of [['no foes', 0, false, 0], ['none die', foes, false, 0], ['gore off', foes, true, 0], ['all', foes, true, 1]]) {
      if (profile && k > 0 && name === wanted) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); }
      const r = await page.evaluate(async ({ many, dies, gore, seconds }) => {
        const wait = (s) => new Promise((done) => setTimeout(done, s * 1000));
        window.settings.gore = gore;
        window.__fight(dies, many);
        await wait(3); // (what the last fight left lies, and what is new to this one is compiled)
        window.__fight(dies, many);
        window.__frames.length = 0;
        window.__held();
        window.__physics();
        const info = window.pipeline.renderer.info;
        let [draws, triangles, looks] = [0, 0, 0];
        const look = setInterval(() => { draws += info.render.calls; triangles += info.render.triangles; looks++; }, 250);
        const moving = []; // each second: what of the fallen moves, as its age (U: not down yet), its parts and how far from him it is
        const watch = setInterval(() => {
          const f = window.physics.fallen;
          const me = window.game.ecs.c.transform.get(window.game.player.id).pos;
          if (f) moving.push(`${f.things.size} lie or fall; moving: ${[...f.things].filter((t) => !f.lies(t)).map((t) => { const m = t.middle?.() ?? [me.x, 0, me.z]; return `${(t.age ?? 0).toFixed(1)}s${t.up?.() ? 'U' : ''}x${t.bodies.length}@${Math.hypot(m[0] - me.x, m[2] - me.z).toFixed(1)}m`; }).join(' ')}`);
        }, 1000);
        await wait(seconds);
        clearInterval(watch);
        clearInterval(look);
        const f = window.__frames.slice();
        const tell = (all) => {
          const s = all.slice().sort((p, q) => q - p);
          return [all.reduce((p, q) => p + q, 0) / all.length, s.slice(0, Math.ceil(s.length / 100)).reduce((p, q) => p + q, 0) / Math.ceil(s.length / 100), s[0]];
        };
        const between = f.slice(1).map((e, i) => e.at - f[i].at);
        const p = window.__physics();
        const mean = (n) => Math.round(n / (p.looks || 1));
        return { held: window.__held() * 0.05, moving, physics: p.steps ? `${(p.ms / f.length).toFixed(1)} ms a frame, ${(p.ms / p.steps).toFixed(1)} a step: ${mean(p.moving)} of ${mean(p.all)} parts move, ${mean(p.shapes)} shapes (${mean(p.ground)} of the ground and walls)` : '', between: tell(between), busy: tell(f.map((e) => e.busy)), over: between.filter((ms) => ms > 16.7).length / between.length, slain: window.__slain(), draws: draws / looks, triangles: triangles / looks };
      }, { many, dies, gore, seconds });
      if (profile && k > 0 && name === wanted) tellProfile((await cdp.send('Profiler.stop')).profile);
      if (k === 0) { // (the first round is of a game just begun, with all of it still to be compiled and read: only its hitches are of interest)
        console.log(`${name.padEnd(10)} the first time: ${r.between[0].toFixed(1)} ms a frame, the worst ${r.between[2].toFixed(0)}`);
        continue;
      }
      const n = (v, w) => v.toFixed(1).padStart(w);
      console.log(name.padEnd(10), n(r.between[0], 8), n(r.between[1], 11), n(r.between[2], 7), n(r.busy[0], 9), n(r.busy[1], 11), n(r.busy[2], 7), `${(r.over * 100).toFixed(1)}%`.padStart(13), String(r.slain).padStart(6), String(Math.round(r.draws)).padStart(6), String(Math.round(r.triangles)).padStart(10));
      if (r.held > 0.3) console.log(`${' '.repeat(11)}NOT TO BE TRUSTED: the world stood still for ${r.held.toFixed(1)} s of it (a card or a menu was open)`);
      if (r.physics) console.log(`${' '.repeat(11)}the fallen: ${r.physics}`);
      if (args.includes('--who')) for (const m of r.moving) console.log(`${' '.repeat(13)}${m}`);
    }
  }
} finally {
  await browser.close();
}
