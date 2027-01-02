/**
 * The page the effects' photo tools shoot (2026-12-25; tools/fx_shots.mjs, tools/shot_forms.mjs). A software renderer's frame is a fifth of a
 * second and most of a run was frames nobody saw: so the page is BLIND (its game, its effects and its clock go on, nothing is drawn) but for the
 * frames a picture is taken of (`window.__see`). And a page takes half a minute to load: with `FX_PAGE` set to a Chromium that was started with
 * a debugging port (`node tools/fx_page.mjs 9222 &`, then `FX_PAGE=http://127.0.0.1:9222`), its page is kept from one run to the next and only the
 * creature in it is changed.
 */

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])];
const launch = (more = []) => chromium.launch({ executablePath: process.env.CHROMIUM, args: [...ARGS, ...more] });

/** The arena with `creature` in it, ready and blind; `scenes`: the game's scenes are played in it. */
export async function openFx(base, creature, { variant = '', width = 480, height = 270, scenes = false } = {}) {
  const kept = process.env.FX_PAGE;
  const browser = kept ? await chromium.connectOverCDP(kept) : await launch();
  let page = kept && browser.contexts()[0]?.pages()[0];
  page ||= await (kept ? browser.contexts()[0] ?? browser : browser).newPage();
  await page.setViewportSize({ width, height });
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 400)));
  page.on('console', (m) => { if (m.type() === 'error' && m.text().includes('Shader')) console.log(m.text().slice(0, 1400)); });
  const ready = (timeout) => page.waitForFunction(() => window.game && window.camera && window.scene && window.fxlab, null, { timeout });
  const here = page.url().startsWith(base) && (await page.evaluate(() => !!window.fxlab && !document.querySelector('vite-error-overlay')).catch(() => false));
  const changed = here && await page.evaluate(async ({ creature, variant }) => {
    const g = window.game;
    const c = g.ecs.c;
    const { spawnCreature } = await import('/src/systems/creatures.ts');
    const { ARENA } = await import('/src/data/arena.ts');
    window.fxlab.look(undefined);
    for (const map of [c.model, c.bolt]) for (const id of [...map.keys()]) if (id !== g.player.id && (map === c.bolt || map.get(id).startsWith('creature:'))) g.ecs.despawn(id);
    delete c.brain.get; // (what the last run told a flyer's brain to say)
    window.fxlab.skip(6);
    const me = c.transform.get(g.player.id);
    me.pos = { x: ARENA.deepOne.x, y: g.world.ground(ARENA.deepOne.x, ARENA.deepOne.z + 12), z: ARENA.deepOne.z + 12 };
    me.prev = { ...me.pos };
    spawnCreature(g, creature, ARENA.deepOne, variant || undefined);
    return true;
  }, { creature, variant }).catch((e) => { // (an edit to `src` was loading the page again under it: it is opened afresh)
    if (!String(e).includes('context was destroyed')) throw e;
    return false;
  });
  if (!changed) {
    await page.goto(`${base}/?spawn=${creature}${variant ? `&variant=${variant}` : ''}&debug`);
    await ready(240000);
    // (the world is first drawn once its programs are made, which the processor takes half a minute for: until then a picture of it is empty)
    await page.waitForFunction(() => window.pipeline.shot().getContext('2d').getImageData(0, 0, 1, 1).data[3] > 0, null, { timeout: 240000, polling: 300 });
    await page.waitForTimeout(500);
  }
  await page.evaluate((scenes) => {
    document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = 'hidden'));
    // a horror's arrival is a scene: nothing moves in it, whoever is held is let go, and the page, loaded again by an edit, plays it once more
    if (!scenes) Object.defineProperty(window.game, 'cutscene', { configurable: true, get: () => false, set() {} });
    window.fxlab.target(null); // (what the last run aimed it at is not here)
    window.settings.fxCap = 0;
    window.settings.resolution = 1;
    const r = window.pipeline.renderer;
    r.__draw ??= r.render.bind(r);
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    /** Draws `n` frames, and is blind again. */
    window.__see = async (n = 1) => {
      r.render = r.__draw;
      for (let i = 0; i < n; i++) await frame();
      r.render = () => {};
    };
    r.render = () => {};
  }, scenes);
  // (one that is kept is only let go of; and now and then it never answers that it has been)
  return { page, close: () => Promise.race([browser.close(), new Promise((r) => setTimeout(r, 8000))]) };
}

if (process.argv[1]?.endsWith('fx_page.mjs')) {
  const port = process.argv[2] ?? '9222';
  await launch([`--remote-debugging-port=${port}`]);
  console.log(`a page is kept at FX_PAGE=http://127.0.0.1:${port}`);
  setInterval(() => {}, 60000);
}
