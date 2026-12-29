/**
 * The studio of the thing in the night sky (docs/OUTSIDENESS.md 4): its painting (src/render/shaders/claimLook.ts, whose header is the contract) drawn at any
 * second of its scene into stills of four places, by the game's own night shader and last pass, without the game: seconds instead of minutes, a few
 * hundred megabytes instead of three thousand. The stills are taken once from the running game (`--take`) and compared with it (`--truth`).
 * Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`); no dev server, but for `--take`, which starts one of its own if it is given no `--url`.
 *
 *   node tools/claim_studio.mjs <out dir> [--t 28,58] [--view campus,steeple,pool,road] [--look <file>] [--strip from,to,n] [--page]
 *        [--big 2] [--cols n] [--still] [--square 384] [--set near=1,turn=0] [--bud stage[:phase]] [--again stage] [--places <dir>]
 *   node tools/claim_studio.mjs <out dir> --truth [--view ...]
 *   node tools/claim_studio.mjs <out dir> --take [--view ...] [--url http://127.0.0.1:5173]
 *
 * It writes `<view>-<second>.png` for each, all of them on `sheet.png` with the seconds under them, and what it counted.
 *   --look    another painting: a file with the same exports as claimLook.ts, which is left alone
 *   --strip   a row of n pictures from one second to another (`strip-<view>.png`), and what is COUNTED over twelve pictures a second between them
 *             (tools/claim/sheet.ts says what each number is): changes of brightness in a second (three at the most), red, the mean brightness
 *   --page    stays open: draws everything anew each time the painting is saved (a second or two; `<out>/drawn.txt` holds when, or what the shader's compiler
 *             said), and serves the same as a page to be looked at (the address is printed). Ends with `<out>/stop`, or its process
 *   --big     each picture's pixels that many times as large
 *   --still   as with reduced motion
 *   --square  the texels across the square it is drawn into (the game's own: 384, 256 or 192 by the picture's quality)
 *   --set     any number of its state (src/data/claimScene.ts `ClaimState`) held at a value
 *   --bud     what stays of it in later nights, at a stage of 1 to 4, instead of the scene; --again the six seconds in which it opens (--t 0 to 6)
 *   --places  where the stills lie: `CLAIM_PLACES`, or <system's temporary folder>/claim-places
 *   --truth   the studio's pictures beside the game's own of the same frames, and how far they lie apart
 *   --take    takes the stills from the game anew: after a change to the sky, the far land, the last pass or the places themselves
 */

import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ready, served, stand, VIEWS } from './claim/places.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OWN = resolve(root, 'src/render/shaders/claimLook.ts');
const args = process.argv.slice(2);
if (!args[0] || args[0].startsWith('--')) throw new Error('usage: claim_studio.mjs <out dir> [--t 28,58] [--view campus,...] [--look <file>] [--strip from,to,n] [--page] | --truth | --take');
const out = resolve(args[0]);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const has = (name) => args.includes(name);
const kept = resolve(flag('--places', process.env.CLAIM_PLACES ?? resolve(tmpdir(), 'claim-places')));
const look = resolve(flag('--look', OWN));
const strip = flag('--strip', '')?.split(',').map(Number);
mkdirSync(out, { recursive: true });
mkdirSync(kept, { recursive: true });
if (!existsSync(look)) throw new Error(`no painting at ${look}`);
const laid = readdirSync(kept).filter((f) => f.endsWith('.place')).map((f) => f.slice(0, -6));
const views = flag('--view', flag('--views', has('--take') ? Object.keys(VIEWS).join() : Object.keys(VIEWS).filter((v) => laid.includes(v)).join())).split(',').filter(Boolean);
const save = (name, url) => writeFileSync(`${out}/${name}`, Buffer.from(url.split(',')[1], 'base64'));

if (has('--take')) await take();
else await draw();

/** The stills, from the running game. */
async function take() {
  const { openGame, settle } = await import('./shot_page.mjs');
  const server = await served(flag('--url', ''), root);
  const { browser, page } = await openGame(server.url, { errors: true });
  try {
    await ready(page);
    for (const view of views) {
      await stand(page, view);
      await settle(page, 5000);
      const bytes = await page.evaluate(async (seconds) => {
        const { take, store } = await import('/tools/claim/still.ts');
        const { claimAt } = await import('/src/data/claimScene.ts');
        const at = window.game.ecs.c.transform.get(window.game.player.id).pos;
        window.sky.claim.minutes('drop');
        window.sky.claim.minutes('keep');
        const file = store(take(window.pipeline, window.sky, window.scene, window.camera, at, seconds.map((t) => ({ t, state: claimAt(t) }))));
        window.sky.claim.minutes('drop');
        window.sky.claim.update(null, 0);
        let s = '';
        for (let i = 0; i < file.length; i += 32768) s += String.fromCharCode(...file.subarray(i, i + 32768));
        return btoa(s);
      }, [0, 28, 50, 64]);
      writeFileSync(`${kept}/${view}.place`, Buffer.from(bytes, 'base64'));
      console.log(`${kept}/${view}.place ${(statSync(`${kept}/${view}.place`).size / 1e6).toFixed(1)} MB`);
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

/** The page's own program, with `file` for its painting. */
async function bundled(file) {
  const { rolldown } = await import('rolldown');
  const said = [];
  const b = await rolldown({
    input: resolve(root, 'tools/claim/studio.ts'),
    cwd: root,
    platform: 'browser',
    transform: { define: { __DEMO__: 'false', __APP_VERSION__: '"studio"', __FIGURE_ASSETS__: '[]', 'import.meta.env': '{}' } },
    plugins: [{
      name: 'painting',
      resolveId: (id, from) => (/\/claimLook(\.ts)?$/.test(id) && from ? OWN : null),
      load: (id) => (id === OWN ? { code: readFileSync(file, 'utf8'), moduleType: 'ts' } : null),
    }],
    onLog: (level, log) => { if (level !== 'info' && !/CIRCULAR|EMPTY_IMPORT_META/.test(log.code ?? '')) said.push(log.message); },
  });
  const { output } = await b.generate({ format: 'iife', name: 'claim', codeSplitting: false });
  await b.close?.();
  return output[0].code;
}

async function draw() {
  const missing = views.filter((v) => !laid.includes(v));
  if (missing.length || !views.length) throw new Error(`no still of ${missing.join(', ') || 'any place'} in ${kept}: take it with --take, or say where with --places`);
  let code = await bundled(look);
  const server = createServer((q, a) => {
    const name = /^\/place\/(\w+)$/.exec(q.url)?.[1];
    if (name && laid.includes(name)) return void a.end(readFileSync(`${kept}/${name}.place`));
    if (q.url === '/studio.js') return void a.setHeader('content-type', 'text/javascript').end(code);
    const picture = /^\/out\/([\w.-]+\.png)/.exec(q.url)?.[1];
    if (picture && existsSync(`${out}/${picture}`)) return void a.end(readFileSync(`${out}/${picture}`));
    if (q.url === '/drawn') return void a.end(existsSync(`${out}/drawn.txt`) ? readFileSync(`${out}/drawn.txt`) : '');
    if (q.url === '/look') return void a.setHeader('content-type', 'text/html').end(LOOKER);
    if (q.url === '/') return void a.setHeader('content-type', 'text/html').end('<!doctype html><title>studio</title><body style="background:#111"><script src="/studio.js"></script>');
    a.statusCode = 404;
    a.end();
  });
  await new Promise((done) => server.listen(Number(flag('--port', '0')), '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
  let failed = 0;
  const once = async () => {
    const began = Date.now();
    const wrong = [];
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    page.on('pageerror', (e) => wrong.push(String(e.stack ?? e).slice(0, 1500)));
    page.on('console', (m) => { if (/Shader Error|ERROR:/.test(m.text())) wrong.push(m.text().slice(0, 2500)); });
    try {
      await page.goto(base);
      await page.evaluate((v) => window.studio.open(v), views);
      await pictures(page);
    } catch (e) {
      wrong.push(String(e).slice(0, 1500));
    } finally {
      await page.close();
    }
    failed = wrong.length;
    const said = wrong.length ? `FAILED\n${[...new Set(wrong)].join('\n')}` : `drawn in ${((Date.now() - began) / 1000).toFixed(1)} s`;
    console.log(said);
    writeFileSync(`${out}/drawn.txt`, `${new Date().toISOString()} ${said}\n`);
  };
  await once();
  if (has('--page')) {
    console.log(`${base}/look shows them, and again each time ${look} is saved; ${out}/stop ends it`);
    let was = statSync(look).mtimeMs;
    while (!existsSync(`${out}/stop`)) {
      await new Promise((r) => setTimeout(r, 300));
      const now = existsSync(look) ? statSync(look).mtimeMs : was;
      if (now === was) continue;
      was = now;
      try {
        code = await bundled(look);
        await once();
      } catch (e) {
        console.log(`FAILED\n${String(e).slice(0, 1500)}`);
        writeFileSync(`${out}/drawn.txt`, `${new Date().toISOString()} FAILED\n${String(e).slice(0, 1500)}\n`);
      }
    }
  }
  await browser.close();
  server.close();
  if (failed && !has('--page')) process.exit(1);
}

async function pictures(page) {
  const bud = flag('--bud', flag('--again', ''));
  const [stage, phase] = bud ? bud.split(':').map(Number) : [];
  const held = Object.fromEntries(flag('--set', '').split(',').filter(Boolean).map((s) => [s.split('=')[0], Number(s.split('=')[1])]));
  const ask = {
    views,
    t: flag('--t', has('--strip') ? '' : bud ? '2' : '10,24,38,50,60,66').split(',').filter(Boolean).map(Number),
    still: has('--still'),
    big: Number(flag('--big', '1')),
    with: held,
    ...(flag('--cols', '') && { cols: Number(flag('--cols', '')) }),
    ...(flag('--square', '') && { square: Number(flag('--square', '')) }),
    ...(stage && { stage, again: has('--again'), ...(phase && { phase }) }),
  };
  if (has('--truth')) {
    for (const view of views) {
      for (const r of await page.evaluate((v) => window.studio.truth(v), view)) {
        save(`truth-${view}-${r.t}.png`, r.url);
        console.log(`truth ${view} ${r.t} s: ${r.mean} of 255 apart in the mean (${(r.share * 100).toFixed(2)} %), ${(r.pixels * 100).toFixed(2)} % of the pixels by more than a twentieth`);
      }
    }
    return;
  }
  if (ask.t.length) {
    const drawn = await page.evaluate((a) => window.studio.shoot(a), ask);
    for (const p of drawn.pictures) save(`${p.name}.png`, p.url);
    save('sheet.png', drawn.sheet);
  }
  if (strip.length === 3) {
    const rows = await page.evaluate(([a, s]) => window.studio.strip(a, ...s), [ask, strip]);
    rows.forEach((r, i) => {
      save(`strip-${views[i]}.png`, r.url);
      console.log(`${views[i]} ${strip[0]} to ${strip[1]} s: ${told(r.counts)}`);
    });
  }
}

/** The counts as a line. */
function told(c) {
  return `brightness changes in a second: ${c.changes} in the worst field, ${c.wide} in a quarter of them, ${c.whole} in the whole picture (3 at the most); saturated red ${(c.red * 100).toFixed(1)} %, reddish ${(c.reddish * 100).toFixed(1)} %; mean brightness ${c.mean[0]} to ${c.mean[1]}, largest step ${c.step} (${c.frames} pictures, ${c.perSecond} a second)`;
}

const LOOKER = `<!doctype html><title>the studio</title><body style="background:#111;color:#ccc;font:13px monospace"><pre id="s"></pre><div id="p"></div><script>
let was = ''; const names = ['sheet.png'];
setInterval(async () => { const now = await (await fetch('/drawn')).text(); if (now === was) return; was = now; s.textContent = now; p.innerHTML = [...names, ...${JSON.stringify(views)}.map((v) => 'strip-' + v + '.png')].map((n) => '<img style="image-rendering:pixelated;max-width:100%;display:block" onerror="this.remove()" src="/out/' + n + '?' + Date.now() + '">').join(''); }, 500);
</script>`;
