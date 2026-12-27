// Whose hand falls short of what it holds, anywhere in the films (2026-12-25; src/render/film/filmReach.ts `told`): every scene is gone through, a
// quarter of a second at a time, without being drawn. And whose head goes further than a neck does (src/render/film/necks.ts), and whose hand further than a wrist (`wristStrain`). `npm run dev` running; PLAYWRIGHT_MODULE as for tools/film_shots.mjs.
//   node tools/film_reach.mjs [scene ...]
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const only = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 320, height: 180 } });
page.setDefaultNavigationTimeout(110000);
page.on('pageerror', (e) => console.error(String(e).slice(0, 400)));
await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}/tools/film_shots.html?res=0.5`);
await page.waitForFunction('window.labReady || window.labError', null, { timeout: 110000 });
const found = await page.evaluate(async (only) => {
  const { FILMS } = await import('/src/data/films.ts');
  const { SETS } = await import('/src/render/film/sets.ts');
  const { shotAt } = await import('/src/data/film.ts');
  const { momentOf } = await import('/src/render/film/filmSet.ts');
  await Promise.all([(await import('/src/render/film/handModel.ts')).bringHands(), (await import('/src/render/film/moves.ts')).bringMoves(), (await import('/src/render/film/laid.ts')).bringLaid(Object.values(FILMS).flatMap((f) => f.scenes.map((s) => s.id))), (await import('/src/render/film/propModel.ts')).bringProps(Object.values(SETS).flatMap((s) => s.things ?? [])), (await import('/src/render/models/modelLoad.ts')).loadCreatureModels(Object.values(SETS).flatMap((s) => s.bodies ?? []))]);
  const { strain } = await import('/src/render/film/necks.ts');
  const { wristStrain } = await import('/src/render/film/filmReach.ts');
  const bent = new Map();
  const wrists = new Map();
  const out = new Map();
  let where = '';
  const warn = console.warn;
  console.warn = (m, ...rest) => {
    if (!String(m).startsWith('film: ')) return warn(m, ...rest);
    const [, who, side, mm, how] = /^film: (\S+) (\S+) is (\d+)[^(]*(.*)$/.exec(m);
    const key = `${where} ${who} ${side}`;
    const was = out.get(key) ?? { from: at, most: 0 };
    out.set(key, { from: was.from, to: at, ...(+mm > was.most ? { most: +mm, how } : { most: was.most, how: was.how }) });
  };
  let at = 0;
  for (const scene of Object.values(FILMS).flatMap((f) => f.scenes)) {
    if (only.length && !only.includes(scene.id)) continue;
    const sets = new Map();
    const length = scene.shots.reduce((sum, s) => sum + s.dur, 0);
    for (at = 0; at < length; at += 0.25) {
      const { index } = shotAt(scene, at);
      const id = scene.shots[index].set ?? scene.set;
      if (!sets.has(id)) sets.set(id, SETS[id].make());
      where = `${scene.id} shot ${index}`;
      sets.get(id).tick(momentOf(scene, at, 0.25, index));
      (function heads(o) {
        if (!o.visible) return;
        if (o.userData.neck && strain(o) > 1) bent.set(where, Math.max(bent.get(where) ?? 0, strain(o)));
        const a = o.userData.actor;
        for (const side of a ? ['handR', 'handL'] : []) for (const [how, k] of Object.entries(wristStrain(a.joints[side]))) {
          const key = `${where}: ${a.who}'s ${side} is ${how === 'turn' ? 'turned' : 'bent'} to`;
          if (k > 1 && k > (wrists.get(key)?.k ?? 0)) wrists.set(key, { k, at });
        }
        o.children.forEach(heads);
      })(sets.get(id).root);
    }
    for (const s of sets.values()) s.dispose();
  }
  console.warn = warn;
  return [...out].map(([k, v]) => `${k}: up to ${v.most} mm, ${v.from.toFixed(2)}..${v.to.toFixed(2)} s ${v.how}`).concat([...bent].map(([k, v]) => `${k}: a head is bent to ${v.toFixed(2)} of what a neck has`)).concat([...wrists].map(([key, { k, at }]) => `${key} ${k.toFixed(2)} of what a wrist has, at ${at.toFixed(2)} s`));
}, only);
console.log(found.length ? found.join('\n') : 'every hand is on what it holds, every head on its neck, and every wrist within what it bends');
await b.close();
