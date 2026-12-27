// What goes through what, anywhere in the films (2026-12-26, asked for: "make sure nothing ever clips through anything"): people in what stands about them, in each other and in their own
// clothes, and the lens in anything (tools/film_clips.page.js). `npm run dev` running; PLAYWRIGHT_MODULE as for tools/film_shots.mjs. Three scenes are gone through at a time.
//   node tools/film_clips.mjs [--every .5] [--least .01] [--all] [scene[@from~to] ...]
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const args = process.argv.slice(2);
const taken = (name, or) => {
  const at = args.indexOf(`--${name}`);
  return at < 0 ? or : args.splice(at, 2)[1];
};
const [every, least, pages] = [Number(taken('every', 0.5)), Number(taken('least', 0.01)), Number(taken('pages', 3))];
const all = args.includes('--all');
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
let wanted = args.filter((a) => !a.startsWith('--'));
if (!wanted.length) wanted = await first.evaluate(async () => Object.values((await import('/src/data/films.ts')).FILMS).flatMap((f) => f.scenes.map((s) => s.id)));
const work = async (page) => {
  for (let spec = wanted.shift(); spec; spec = wanted.shift()) {
    const [id, span] = spec.split('@');
    const [from, to] = span ? span.split('~').map(Number) : [];
    const t0 = Date.now();
    const its = await page.evaluate(async ([id, how]) => {
      const m = await import('/tools/film_clips.page.js');
      const got = await m.clips(id, how);
      return { got, took: Object.entries(m.took).map(([k, v]) => `${k} ${(v / 1000).toFixed(1)}`).join(', ') };
    }, [id, { every, least, all, ...(span ? { from: from - every / 2, to: (to ?? from) + 0.001 } : {}) }]);
    console.log(`${id}: ${its.got.length} (${((Date.now() - t0) / 1000).toFixed(0)} s: ${its.took})`);
    for (const f of its.got.sort((x, y) => y.deep - x.deep)) console.log(`${(f.deep * 1000).toFixed(0).padStart(4)} mm  ${f.what}  ${f.from.toFixed(2)}..${f.to.toFixed(2)} s, deepest at ${f.when.toFixed(2)} [${f.at}]`);
  }
};
await Promise.all([work(first), ...Array.from({ length: Math.min(pages, wanted.length) - 1 }, () => open().then(work))]);
await b.close();
