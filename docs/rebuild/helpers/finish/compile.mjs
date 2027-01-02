// compile.mjs: every program the finished things ask for, compiled and drawn once, without the game: what the driver says of each.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
const url = process.argv[2] ?? 'http://localhost:5183';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 400)));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 1800)); });
await page.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><script>window.__DEMO__=false</script><script type="module" src="/@vite/client"></script><body></body>' }));
await page.goto(`${url}/blank.html`);
const out = await page.evaluate(async (id) => {
  const three = (await import('/src/render/finish/material.ts'));
  const copies = await import('/src/render/finish/copies.ts');
  const { createPipeline } = await import('/src/render/pipeline.ts');
  const things = await import('/src/render/finish/things.ts');
  const { programMaker } = await import('/src/render/programsAhead.ts');
  const p = createPipeline(document.body);
  const r = p.renderer;
  const said = [];
  const [mesh] = things.finishMeshes();
  things.wantFinish([id]);
  for (let i = 0; i < 600 && !things.finishSettled([id]); i++) { things.finishTick(r, null, 360, true); await new Promise((res) => setTimeout(res, 20)); }
  said.push(JSON.stringify(things.finishStats()));
  const maker = programMaker(r, () => 1);
  await maker.make([{ like: mesh, into: ['world', 'mirror'] }, { like: mesh, wears: undefined, into: ['world'] }], { rest: () => new Promise((res) => setTimeout(res, 0)), say: () => {}, on: () => true }, 2);
  said.push('gl', r.getContext().getError());
  const { solidAhead } = await import('/src/render/casterScene.ts');
  const scene = solidAhead();
  const cam = new (Object.getPrototypeOf(p.post.camera).constructor)();
  await r.compileAsync(scene, cam);
  for (const prog of r.info.programs) { const d = prog.diagnostics; if (d && !d.runnable) said.push(prog.name, d.programLog, d.vertexShader.log, d.fragmentShader.log); }
  said.push(r.info.programs.length + ' programs');
  return said.join('\n');
}, process.argv[3] ?? 'crate_harbour_a');
console.log(out);
await browser.close();
