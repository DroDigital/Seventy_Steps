/**
 * Photographs a planted realm in the studio (tools/plants/studio.ts; docs/FLORA.md, "Planting a realm"): its land with all that stands and grows on it and no game about it, lit as the game lights it; or its
 * plants alone. The first picture of a place takes the time its land takes to be made, the next ones a few seconds. In the running game: tools/plant_shots.mjs. Needs Playwright (`PLAYWRIGHT_MODULE`) and the
 * dev server (`npm run dev`).
 *
 *   node tools/plant_studio.mjs <out.png> [--phase 0.3] [--wet 0] [--lantern 1] [--wind 1] [--bright 0] [--frames 1 --gap 200] [--fight -1] [--near 2] [--unplanted] [--timed] [--cols 3] [--width 640] [--scale 1.6] [--each <dir>] [--url u]
 *        [<name>=]<x>,<z>,<yaw>[:<back>:<up>:<down>[:<fov>]] ...
 *        (a place may end in `/stands=<id>+<id>`: what was sculpted, data/stands.ts, set before him side by side, and each again farther off; `--walk <m/s>`: he walks on from picture to picture, and the lens with him; `--way <name>`: every planted realm moved by that one of data/plantWays.ts)
 *   node tools/plant_studio.mjs <out.png> --life [--from 12] [--away 5] [--round 0] [--fright -1] [--frames 1 --gap 300] ... <region>:<critter>:<n> ...
 *   node tools/plant_studio.mjs <out.png> --wonder [--away 5] [--over 1.2] [--look 0] [--round 0] [--run 3] [--frames 1 --gap 300] ... <name>@<x>,<z>[:<n>] ...
 *        [--does <clip> | comes | goes | peers | kneels | drinks | rises] [--along 8]   (one that keeps a round or comes to drink: what it is at as the first is taken, and how far from the water)
 *   node tools/plant_studio.mjs <out.png> --alone <region> [--tall 1] [--levels 0,1,2] [--many 1] [--space 0.15] [--up 0] [--down 8] [--away 0] [--round 0] <form> ...
 *
 * A place: where the investigator stands and the way he looks, in degrees; the lens stands `back` metres behind him (5.4), `up` metres over his feet (3.1), looking `down` degrees (14): as the game's own does. `--frames` takes a row
 * of them, `--gap` milliseconds apart, to see it move; `--near 1` makes the nine chunks about him and not the twenty-five (a third of the time: for what is near); `--fight` has one begin where he stands so many seconds before. `--timed` tells how long a frame takes with the plants and without them. `--unplanted`: as the land was strewn before it was planted, for the picture beside. `--alone` lays the named forms of a realm side by side on bare ground, each of its
 * `--levels` and as many of its variants as `--many`. `--bright` adds to the sky's light: to see form by, never how it looks.
 * `--life`: the small lives of a realm where they keep among what grows (data/fauna.ts, data/herds.ts): the nth nest or company of a kind, the investigator `--from` metres off, the lens `--away` metres from
 * it (0: the game's own lens, behind him), `--round` degrees about it; at picture number `--fright` it takes fright. `--who`: which of a company, from its middle out; `--over`: the lens so many metres over it, looking
 * `--look` metres over it (for what is small and low); `--holds`: the lens stays where it was as it goes; `--middle`: it is on the middle of them all. `--comes`:
 * from picture `--fright` on he walks up to it at so many m/s, and it does of itself what it does.
 * `--road`: he stands on the nearest way it is to be seen from, and not `--from` metres off; `--aside`: he looks so many degrees beside it (9 from a road), so that he is not before it in his own picture (`--away 0`).
 * Any subject may say for itself what the flags say for all, after a `/`: `vermont:deer:2/away=7,middle,out=deer` (`out`: a sheet of its own beside <out.png>). With `--life`, `<name>@<x>,<z>` is a wonder; `by=<x>:<z>`: the one of its kind nearest to there.
 * `--wonder`: what lives by render/wonders/ (the lice, a shoal, the dolphins; the nth nearest of them), the investigator at (x, z), the lens `--away` metres from it and `--over` over it, `--run` seconds having gone by.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const args = process.argv.slice(2);
const out = args[0];
const FLAGS = ['--walk', '--way', '--phase', '--wet', '--lantern', '--wind', '--bright', '--frames', '--gap', '--fight', '--cols', '--width', '--scale', '--each', '--url', '--alone', '--tall', '--levels', '--many', '--space', '--up', '--down', '--from', '--fright', '--away', '--fov', '--round', '--near', '--run', '--over', '--look', '--who', '--comes', '--yaw', '--does', '--along', '--aside'];
const all = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
let own = {}; // what the subject being taken says for itself (`/away=3,middle`, or `@away=3,middle`)
const flag = (name, fallback) => own[name.slice(2)] ?? all(name, fallback);
const num = (name, fallback) => Number(flag(name, fallback));
const has = (name) => name.slice(2) in own || args.includes(name);
const taken = new Set(FLAGS.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ timeout: 240_000, executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('page error:', e.message.slice(0, 900)));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 1600)));
await page.addInitScript(() => { window.WebSocket = class extends EventTarget { send() {} close() {} }; }); // (a file changed while it is photographed does not reload it: the dev server cannot reach it)
const began = Date.now();
await page.goto(`${flag('--url', 'http://127.0.0.1:5173')}/tools/plants/studio.html${args.includes('--unplanted') ? '?unplanted' : args.includes('--way') ? `?way=${args[args.indexOf('--way') + 1]}` : ''}`, { timeout: 240_000 });
await page.waitForFunction(() => window.plantsReady, null, { timeout: 180_000 });
const lap = (what) => console.log(`[${((Date.now() - began) / 1000).toFixed(1)} s] ${what}`);
lap('ready');
const shots = [];
if (args.includes('--alone')) {
  const shot = await page.evaluate((s) => window.plants.row(s).catch((e) => ({ error: String(e.stack) })), {
    region: flag('--alone'), forms: wants, tall: num('--tall', 1), levels: String(flag('--levels', '0,1,2')).split(',').map(Number), many: num('--many', 1), gap: num('--space', 0.15), phase: num('--phase', 0.3), bright: num('--bright', 0),
    up: num('--up', 0), down: num('--down', 8), away: num('--away', 0), fov: num('--fov', 60), scale: num('--scale', 1.6), lantern: num('--lantern', 1), round: num('--round', 0),
  });
  if (shot.error) console.log(shot.error);
  else {
    console.log(shot.told);
    shots.push({ name: '', url: shot.png });
  }
} else for (const asked of wants) {
  const [want, more] = asked.split(/[/@](?=[a-z])/);
  own = Object.fromEntries((more ?? '').split(',').filter(Boolean).map((k) => (k.includes('=') ? k.split('=') : [k, 1])));
  const common = { phase: num('--phase', 0.3), wet: num('--wet', 0), lantern: num('--lantern', 1), wind: num('--wind', 1), bright: num('--bright', 0), scale: num('--scale', 1.6), fight: num('--fight', -1), frames: num('--frames', 1), gap: num('--gap', args.includes('--life') || args.includes('--wonder') ? 300 : 200), near: num('--near', 2), timed: has('--timed'), walk: num('--walk', 0) };
  const thing = (args.includes('--wonder') || args.includes('--life')) && want.includes('@');
  const beast = args.includes('--life') && !thing;
  const [name, rest] = !beast && want.includes('=') ? [want.slice(0, want.indexOf('=')), want.slice(want.indexOf('=') + 1)] : ['', want];
  const [where, back, up, down, fov] = beast || thing ? [want] : rest.split(':');
  const got = beast ? await page.evaluate(([s, w]) => window.plants.life(s, w).catch((e) => ({ error: String(e.stack) })), [{ ...common, at: [0, 0, 0], back: 5.4, up: 3.1, down: 14, fov: num('--fov', 66) }, {
    region: want.split(':')[0], critter: want.split(':')[1], which: Number(want.split(':')[2]), from: num('--from', 12), away: num('--away', 5), round: num('--round', 0), fright: num('--fright', -1),
    who: num('--who', 0), comes: num('--comes', 0), over: num('--over', -1), look: num('--look', 0.1), holds: has('--holds'), middle: has('--middle'), does: flag('--does', ''), along: num('--along', 8), road: has('--road'), aside: num('--aside', has('--road') ? 9 : 0),
  }]) : thing ? await page.evaluate(([s, w]) => window.plants.wonder(s, w).catch((e) => ({ error: String(e.stack) })), [{
    ...common, at: [...want.split('@')[1].split(':')[0].split(',').map(Number), num('--yaw', 0)], back: 5.4, up: 3.1, down: 14, fov: num('--fov', 50),
  }, {
    name: want.split('@')[0], which: Number(want.split(':')[1] ?? 0), away: num('--away', 5), over: num('--over', 1.2), look: num('--look', 0), bear: num('--round', 0), run: num('--run', 3), comes: num('--comes', 0), by: own.by?.split(':').map(Number),
  }]) : await page.evaluate((s) => window.plants.shoot(s).catch((e) => ({ error: String(e.stack) })), {
    ...common, stands: own.stands?.split('+'), at: where.split(',').map(Number), back: Number(back || 5.4), up: Number(up || 3.1), down: Number(down || 14), fov: Number(fov || 66),
  });
  lap(want);
  if (got.error) { console.log(got.error); continue; }
  console.log(JSON.stringify(got.info));
  const mine = []; // (`out=name`: a sheet of its own, beside the whole one, as soon as it is taken)
  got.shots.forEach((s, k) => {
    const title = `${name || where}${more && !own.out ? ` ${more}` : ''}${got.shots.length > 1 ? `-${k}` : ''}`;
    (own.out ? mine : shots).push({ name: `${title}  ${s.mean.toFixed(3)}`, url: s.png });
    if (args.includes('--each')) { mkdirSync(flag('--each'), { recursive: true }); writeFileSync(`${flag('--each')}/${title.replace(/[^\w.-]+/g, '_')}.png`, Buffer.from(s.png.split(',')[1], 'base64')); }
  });
  if (own.out) await sheetOf(mine, `${dirname(out)}/${own.out}.png`);
}
own = {};
if (shots.length) await sheetOf(shots, out);
await browser.close();

/** Lays pictures side by side, each with its name, and writes them as one. */
async function sheetOf(shots, file) {
  const cols = Math.min(shots.length, num('--cols', 3));
  const url = await page.evaluate(async ({ shots, cols, w }) => {
    const h = Math.round((w * 9) / 16);
    const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(shots.length / cols) * h });
    const ctx = sheet.getContext('2d');
    for (const [i, s] of shots.entries()) {
      const img = new Image();
      img.src = s.url;
      await img.decode();
      const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
      ctx.imageSmoothingEnabled = w < img.width;
      ctx.drawImage(img, x, y, w, h);
      ctx.font = '12px monospace';
      ctx.fillStyle = '#fff';
      ctx.fillText(s.name, x + 6, y + 14);
    }
    return sheet.toDataURL('image/png');
  }, { shots, cols, w: num('--width', 640) });
  writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  console.log(file, shots.length);
}
