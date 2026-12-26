// The people of the films looked at closely (2026-12-26): in every scene, everybody the film's camera sees, their neck, wrists and lap photographed from where it stands but at
// arm's length, on one sheet: to see what comes through what. `npm run dev` running; PLAYWRIGHT_MODULE as for tools/film_shots.mjs.
// `--up`: metres from a wrist toward its elbow; `--far`: metres from the camera, past which nobody is looked at.
//   node tools/film_close.mjs <out.png> [--cols 6] [--every 2] [--of head,handR,handL,lap] [--from side|above|below] [--zoom 1] [--up 0] [--far 5] scene[@from~to] ...
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const args = process.argv.slice(2);
const taken = (name, or) => {
  const at = args.indexOf(`--${name}`);
  return at < 0 ? or : args.splice(at, 2)[1];
};
const far = Number(taken('far', 5));
const [cols, every, of, from, zoom, up] = [Number(taken('cols', 6)), Number(taken('every', 2)), taken('of', 'head,handR,handL,lap').split(','), taken('from', ''), Number(taken('zoom', 1)), Number(taken('up', 0))];
const [out, ...scenes] = args;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 960, height: 540 } });
page.on('pageerror', (e) => console.error(String(e).slice(0, 400)));
await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}/tools/film_shots.html?res=1.4`);
await page.waitForFunction('window.labReady || window.labError', null, { timeout: 60000 });
const cells = [];
for (const spec of scenes) {
  const [id, span] = spec.split('@');
  cells.push(...await page.evaluate(async ({ id, span, every, of, from, zoom, up, most }) => {
    const { FILMS } = await import('/src/data/films.ts');
    const { shotAt, lengthOf } = await import('/src/data/film.ts');
    const scene = Object.values(FILMS).flatMap((f) => f.scenes).find((s) => s.id === id);
    const { stage, sets, pipeline } = window.lab;
    await stage.prepare({ id, scenes: [scene] });
    const [t0, t1] = span ? span.split('~').map(Number) : [every / 2, lengthOf(scene)];
    const found = [];
    const small = document.createElement('canvas');
    [small.width, small.height] = [960, 540];
    const draw = small.getContext('2d');
    for (let t = t0; t <= (t1 ?? t0); t += every) {
      stage.draw(scene, Math.max(0, t - 0.05), 10 + t - 0.05, 0);
      stage.draw(scene, t, 10 + t, 0);
      const { index } = shotAt(scene, t);
      const shot = scene.shots[index];
      const part = Math.min(1, Math.max(0, (t - scene.shots.slice(0, index).reduce((sum, s) => sum + s.dur, 0)) / shot.dur));
      const mix = (a, b = a) => a.map((x, i) => x + (b[i] - x) * part);
      const [eye, at] = [mix(shot.eye, shot.eyeTo), mix(shot.at, shot.atTo)];
      const away = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      const looks = at.map((x, i) => (x - eye[i]) / away(at, eye));
      const wanted = [];
      (function people(o) {
        if (!o.visible) return;
        const a = o.userData.actor;
        if (a) for (const name of of) {
          const e = a.joints[name].matrixWorld.elements;
          const p = [e[12], e[13] + (name === 'lap' ? 0.05 : name === 'head' ? -0.02 : 0), e[14]];
          if (up && name.startsWith('hand')) {
            const b = a.joints[name].parent.matrixWorld.elements;
            const long = away(p, [b[12], b[13], b[14]]);
            for (const i of [0, 1, 2]) p[i] += ((b[12 + i] - p[i]) * up) / long;
          }
          const far = away(p, eye);
          const ahead = looks.reduce((sum, x, i) => sum + x * (p[i] - eye[i]), 0) / far;
          if (far < most && ahead > Math.cos(((shot.fov * 1.25) * Math.PI) / 180)) wanted.push({ who: a.who, name, p, far });
        } else o.children.forEach(people);
      })(sets[shot.set ?? scene.set].root);
      for (const { who, name, p, far } of wanted) {
        const off = Math.min(far, { head: 0.95, lap: 1.1 }[name] ?? 0.6);
        let way = eye.map((x, i) => (x - p[i]) / far);
        if (from === 'above') way = [way[0] * 0.4, 0.9, way[2] * 0.4];
        if (from === 'below') way = [way[0] * 0.8, -0.5, way[2] * 0.8];
        if (from === 'side') way = [way[2], way[1] + 0.25, -way[0]];
        const l = Math.hypot(...way);
        const mine = { ...shot, eye: p.map((x, i) => x + (way[i] / l) * off), at: p, eyeTo: undefined, atTo: undefined, fovTo: undefined, roll: 0, rollTo: 0, sharp: undefined, sharpTo: undefined, open: 0.05, sway: 0, fov: 30 / zoom, light: (shot.light ?? 1) * 1.8 };
        stage.draw({ ...scene, shots: scene.shots.map((s, i) => (i === index ? mine : s)) }, t, 10 + t, 0);
        draw.drawImage(pipeline.shot(), 0, 0, 960, 540);
        found.push({ name: `${id} ${t.toFixed(1)} ${who} ${name}`, png: small.toDataURL('image/jpeg', 0.9) });
      }
    }
    return found;
  }, { id, span, every, of, from, zoom, up, most: far }));
}
const wide = Math.floor(1920 / cols);
const sheet = await b.newPage({ viewport: { width: 1920, height: 100 } });
await sheet.setContent(`<body style="margin:0;background:#111;color:#ccc;font:12px sans-serif;display:grid;grid-template-columns:repeat(${cols},${wide}px)">${cells.map((c) => `<div>${c.name}<br><img width=${wide - 2} src="${c.png}"></div>`).join('')}`);
await sheet.screenshot({ path: out, fullPage: true });
console.log(`${cells.length} looks: ${out}`);
await b.close();
