// Where anybody in the films, or the lens, is jerked (2026-12-27, asked for: "sometimes the movements are stuttering", "unnatural robot-like movements"): every scene is gone through sixty
// times a second without being drawn, and each joint's place is asked for; a hand is swung with some fifteen metres a second for each second at its quickest, and what takes much more than
// that has leapt from one pose to the next (an elbow that fell to its other side, a key without a way into it). `npm run dev` running; PLAYWRIGHT_MODULE as for tools/film_shots.mjs.
//   node tools/film_motion.mjs [--most 22] [--pages 3] [scene ...]
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const args = process.argv.slice(2);
const taken = (name, or) => {
  const at = args.indexOf(`--${name}`);
  return at < 0 ? or : Number(args.splice(at, 2)[1]);
};
const [most, pages] = [taken('most', 22), taken('pages', 3)];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async () => {
  const page = await b.newPage({ viewport: { width: 320, height: 180 } });
  page.setDefaultTimeout(600000);
  page.on('pageerror', (e) => console.error(String(e).slice(0, 400)));
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}/tools/film_shots.html?res=0.5`);
  await page.waitForFunction('window.labReady || window.labError', null, { timeout: 110000 });
  return page;
};
const first = await open();
const wanted = args.length ? args : await first.evaluate(async () => Object.values((await import('/src/data/films.ts')).FILMS).flatMap((f) => f.scenes.map((s) => s.id)));
const work = async (page) => {
  for (let id = wanted.shift(); id; id = wanted.shift()) {
    const t0 = Date.now();
    const found = await page.evaluate(async ([id, most]) => (await import('/tools/film_motion.page.js')).jerks(id, most), [id, most]);
    console.log(`${id}: ${found.length} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    for (const f of found) console.log(`${f.much.toFixed(0).padStart(5)} m/s2  ${f.who} ${f.joint}  ${f.from.toFixed(2)}..${f.to.toFixed(2)} s, most at ${f.when.toFixed(2)} (${(f.step * 1000).toFixed(0)} mm in that sixtieth)`);
  }
};
await Promise.all([work(first), ...Array.from({ length: Math.min(pages, wanted.length) - 1 }, () => open().then(work))]);
await b.close();
