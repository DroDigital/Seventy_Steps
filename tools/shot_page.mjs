/**
 * The page the photo tools shoot (2026-12-13): tools/boss_shots.mjs and tools/room_shots.mjs open the game through this one
 * file, so what makes a photograph quick is said once.
 *
 * Where a run's time went, measured on a four-core machine with no GPU and nothing else running: the world is made in 7 s and
 * the land about a room in 2 s of the game's own code, but a software renderer's frame is most of a second (0.3 to 0.9 s; ten
 * for the first, which compiles the shaders), and every wait of a run was measured in frames: eight seconds for a wake that
 * `?fresh` never plays, a module fetched, the chunks sliced in, the view easing in. Two views of one room took 150 s, nearly all of it frames nobody saw. So
 * the game is left running but BLIND (`blind`: its clock, streaming and easings go on at sixty frames a second, nothing is
 * drawn) from the moment the world is made until a view is ready, and only then are a few frames drawn and the picture taken.
 * The pictures are the game's own, and a view has more of the game's seconds to ease in than it had.
 *
 *   - `--info` measures two drawn frames (it was ten);
 *   - `--settle S`: the seconds of the game a view is left to ease in (its realm's look, the court's mist, the lights the eye
 *     can see) before it is drawn: 4;
 *   - `--near N`: the land made N chunks about the eye (the game's own is 2, five square; 1 is three square: enough for a
 *     room or a court seen from inside, and fewer triangles in each drawn frame; the far land is then missing);
 *   - `--lang de` (or `fr`, `es`): the game in that language, as a first launch in a browser set to it is;
 *   - `--quick` is `--near 1 --settle 2`, for pictures taken while a thing is being built;
 *   - `SHOT_LAPS=1` says how far into the run each stage ended.
 *
 * A page that dies as its world is made (the machine out of memory: a page with the game is 1.5 to 3 GB and its GPU process 0.8, and
 * several may open at once) is opened again, twice at most, and a run waits for memory before it opens one.
 *
 * Tried and left out: Mesa's llvmpipe in place of SwiftShader (slower: its shaders take longer to compile and its uploads
 * longer) and a browser profile kept between runs (no faster: the compiled shaders are not kept in it). Needs Playwright with
 * a Chromium, as the tools say.
 */

/** The flags read here that take a value: a tool leaves them and their values out of its own list. */
export const PAGE_FLAGS = ['--near', '--settle', '--lang'];

const DRAWN = 4; // frames drawn before a picture: the first compiles what is new to the view, the rest bring the shadow maps and the mirrored passes up to it

const began = Date.now();
/** With `SHOT_LAPS=1`, says how far into the run a stage ended (where a slow run's time went). */
export const lap = (stage) => { if (process.env.SHOT_LAPS) console.log(`[${((Date.now() - began) / 1000).toFixed(1)} s] ${stage}`); };

/** What the command line asks of the page: how near the land is made, how long a view settles, and the language. */
export function pageOptions(args) {
  const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
  const quick = args.includes('--quick');
  return { near: Number(flag('--near', quick ? '1' : '2')), settle: Number(flag('--settle', quick ? '2' : '4')) * 1000, lang: flag('--lang', '') };
}

/**
 * The game goes on, drawing nothing (true), or draws again (false). A tool that turns the drawing on and off in the page itself sets `render` to
 * the renderer's `__draw` and `__blind`, and waits for `window.__dressed()` before it takes a picture: a creature first seen wears the whole of its
 * pictures then.
 */
export const blind = (page, on) => page.evaluate((off) => {
  const r = window.pipeline.renderer;
  r.__draw ??= r.render.bind(r);
  r.__blind ??= (...a) => { if (r.getRenderTarget()?.texture.name.endsWith(':sheet')) r.__draw(...a); }; // (a creature's sheet is finished also while nothing is drawn: render/models/modelSheet.ts)
  window.__dressed ??= async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    if (!window.creatures?.models?.stats.making) return;
    while (window.creatures.models.stats.making) await frame();
    await frame();
  };
  r.render = off ? r.__blind : r.__draw;
}, on);

/** Waits for n frames to be drawn, and once more for as many if a creature first seen in them has only then come by the pictures it wears. */
export const drawn = (page, n = DRAWN) => page.evaluate(async (count) => {
  const frames = async () => { for (let i = 0; i < count; i++) await new Promise((res) => requestAnimationFrame(res)); };
  await frames();
  if (!window.creatures?.models?.stats.making) return;
  while (window.creatures.models.stats.making) await new Promise((res) => requestAnimationFrame(res));
  await frames();
}, n);

/** Opens the game at a new journey with the debug hooks (`?fresh` plays no wake: only a new game begun from the title does), blind, the debug panel away. */
export async function openGame(base, options = {}) {
  for (let attempt = 1; ; attempt++) {
    await roomy();
    try {
      return await open(base, options);
    } catch (e) {
      // a page that dies as the world is made was killed for want of memory (several browsers making a world at once): once more, after a breath
      if (attempt >= 3 || !/crash|closed/i.test(String(e))) throw e;
      console.log(`the page died as it opened (${String(e).split('\n')[0].slice(0, 80)}): opening it again`);
      await new Promise((res) => setTimeout(res, 15000));
    }
  }
}

/** The memory this program and its kin may still take, in MB: a container is held to less than its machine has, and kills a page that asks for more (2026-12-28). */
function allowed(read) {
  const number = (path, find = /(\d+)/) => Number(find.exec(read(path, 'utf8'))?.[1] ?? NaN);
  try {
    const own = /^\d+:memory:(.*)$/m.exec(read('/proc/self/cgroup', 'utf8'))?.[1];
    const dir = own === undefined ? '/sys/fs/cgroup' : `/sys/fs/cgroup/memory${own}`;
    const free = own === undefined ? number(`${dir}/memory.max`) - number(`${dir}/memory.stat`, /^anon (\d+)/m) : number(`${dir}/memory.limit_in_bytes`) - number(`${dir}/memory.stat`, /^total_rss (\d+)/m);
    return Number.isFinite(free) ? free / 1048576 : Infinity;
  } catch {
    return Infinity; // (no such bounds here)
  }
}

/** Waits, five minutes at most, until the machine has the memory a page with the game needs (a large place: 3 GB and 0.8 for its GPU process; Linux only: elsewhere it does not wait). */
async function roomy() {
  const { readFileSync } = await import('node:fs');
  for (let i = 0; i < 60; i++) {
    let free = Infinity;
    try { free = Math.min(Number(/MemAvailable:\s+(\d+)/.exec(readFileSync('/proc/meminfo', 'utf8'))?.[1] ?? Infinity) / 1024, allowed(readFileSync)); } catch { return; }
    if (free >= 4500) return;
    if (i === 0) lap(`waiting for memory (${Math.round(free)} MB free)`);
    await new Promise((res) => setTimeout(res, 5000));
  }
}

async function open(base, { near = 2, errors = false, lang = '' }) {
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
  try {
    return await begin(browser, base, near, errors, lang);
  } catch (e) {
    await browser.close().catch(() => {});
    throw e;
  }
}

async function begin(browser, base, near, errors, lang) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, ...(lang && { locale: lang }) }); // (nothing is kept in it yet, so the game takes the browser's language: ui/shell.ts)
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
  if (errors) page.on('console', (m) => { if (m.type() === 'error' || /Shader Error|WebGLProgram/.test(m.text())) console.log('console', m.text().slice(0, 600)); });
  await page.goto(`${base}/?fresh&debug`);
  await page.waitForFunction(() => window.game && window.world && window.cinema && window.pipeline, null, { timeout: 300000 });
  await blind(page, true);
  lap('world made');
  // (no key is pressed and nothing clicked: a gesture starts the game's sound, whose recordings are 700 MB decoded and whose queue grows by 100 MB a
  // second while a software renderer's frame holds the page: 2026-12-21, why a dungeon's page died. `settle` hides the debug panel with the rest)
  if (near !== 2) {
    await page.evaluate(async (n) => {
      const { WORLD } = await import('/src/data/tuning.ts');
      [WORLD.load, WORLD.keep] = [n, n + 1]; // (the streaming reads these as it goes)
    }, near);
  }
  return { browser, page };
}

/** Waits until the realm's look has eased in (render/realmLook.ts: a picture taken before is graded as the realm photographed last; 2026-12-23): its tints still for three looks at them. */
async function lookEased(page) {
  const tints = () => page.evaluate(async () => (await import('/src/render/worldMaterial.ts')).worldUniforms.uSpriteTints.value.map((v) => v.toArray().map((x) => x.toFixed(3)).join()).join(' ')).catch(() => null);
  const arrived = () => page.evaluate(async () => { // (the game knows which realm it is in by where the investigator stands)
    const { regionAt } = await import('/src/world/worldMap.ts');
    const at = window.game.ecs.c.transform.get(window.game.player.id).pos, r = regionAt(at.x, at.z);
    return !r || !window.game.overworld || window.game.overworld.region === r.id;
  }).catch(() => true);
  for (let i = 0; i < 40 && !(await arrived()); i++) await page.waitForTimeout(250);
  let [was, same] = [await tints(), 0];
  for (let i = 0; was !== null && same < 3 && i < 60; i++) {
    await page.waitForTimeout(300);
    const now = await tints();
    [was, same] = [now, now === was ? same + 1 : 0];
  }
}

/** Blind until the chunks about the investigator are made and the realm's look has eased in. */
export async function made(page) {
  await blind(page, true);
  for (let i = 0; i < 1200; i++) { // (five minutes at most)
    if (await page.evaluate(() => window.world.pending === 0).catch(() => false)) break;
    await page.waitForTimeout(250);
  }
  lap('chunks made');
  await lookEased(page);
}

/**
 * A view made ready for its picture: blind until the chunks about the eye are made and the view has eased in for `ms`, the
 * interface hidden, then drawn. `gain` multiplies the finished picture. Call `blind(page, true)` before the eye is moved again.
 */
export async function settle(page, ms, gain = 1) {
  await made(page);
  await page.evaluate((g) => {
    document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden'));
    if (g !== 1) document.querySelectorAll('canvas').forEach((c) => (c.style.filter = `brightness(${g})`));
  }, gain);
  await page.waitForTimeout(ms);
  await page.evaluate(() => { window.relief?.finish?.(); return window.near?.finish?.(); }).catch(() => {}); // (2026-12-21: the surface relief's sets made, and the faces near the eye displaced by them, before the picture)
  if (process.env.SHOT_COMPILE) { await page.evaluate(() => window.pipeline.compile(window.scene, window.camera)); lap('compiled'); }
  await blind(page, false);
  await drawn(page);
  lap('drawn');
}

/** The frame's own counts, and the mean milliseconds of two frames (a software renderer's: only good against another of its own). */
export function frameInfo(page) {
  return page.evaluate(async () => {
    const r = window.pipeline.renderer;
    const t0 = performance.now();
    for (let i = 0; i < 2; i++) await new Promise((res) => requestAnimationFrame(res));
    return { calls: r.info.render.calls, triangles: r.info.render.triangles, geometries: r.info.memory.geometries, textures: r.info.memory.textures, frameMs: (performance.now() - t0) / 2 };
  });
}
