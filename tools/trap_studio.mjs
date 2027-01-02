/**
 * Photographs the dungeons' traps in the studio (tools/traps/studio.ts): the trap in its own dungeon, with none of the land, in seconds, for work on it; how it looks
 * in play is tools/trap_shots.mjs. Needs Playwright (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`).
 *
 *   node tools/trap_studio.mjs <out.png> [--views play,near,top,mouth,game,c:back:up:side:aim:fov] [--row 0,20,40] [--every 8 --frames 12] [--cols 4] [--width 640] [--scale 1]
 *        [--nth 0] [--bright 0.2] [--crop x:y:w:h] [--url u] [--times] [--bare] [--page name] <dungeon>[/<room>][:<kind>] ... | all[:<kind>]
 *
 * One sheet of every trap asked for in every view: at rest, or (`--row`, or `--every` and `--frames`) at those frames from the moment it is set off. `--crop` keeps a part of
 * each picture (in shares of it, 0..1), `--bright` is to read form by, never how it looks. `--bare` draws no trap. No room named: the first each mechanism is laid in. `--at 9333` works in the page of a
 * browser that is already open (`chromium --headless --no-sandbox --use-gl=swiftshader --enable-unsafe-swiftshader --remote-debugging-port=9333`), and leaves it open: an edit to a
 * trap's drawing is taken up there at once, and the next sheet is a matter of seconds. `--page` works in a page of that name there, so that two can work side by side.
 */
import { writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
const FLAGS = ['--views', '--row', '--every', '--frames', '--cols', '--width', '--scale', '--nth', '--bright', '--crop', '--url', '--at', '--page'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(FLAGS.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.filter((a, i) => i > 0 && !a.startsWith('--') && !taken.has(i));
const views = flag('--views', 'play').split(',');
const [every, frames, width, bright, scale, nth] = [Number(flag('--every', 0)), Number(flag('--frames', 12)), Number(flag('--width', 640)), Number(flag('--bright', 0)), Number(flag('--scale', 1)), Number(flag('--nth', 0))];
const row = every ? Array.from({ length: frames }, (_, k) => k * every + 1) : flag('--row', '') ? flag('--row').split(',').map(Number) : null;

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const cdp = flag('--at', '');
const browser = cdp ? await chromium.connectOverCDP(`http://127.0.0.1:${cdp}`, { timeout: 150_000 }) : await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const address = `${flag('--url', 'http://127.0.0.1:5173')}/tools/traps/studio.html${flag('--page', '') && `?${flag('--page', '')}`}`;
const open = cdp && browser.contexts()[0].pages().find((p) => p.url() === address);
const page = open || (cdp ? await browser.contexts()[0].newPage() : await browser.newPage({ viewport: { width: 1280, height: 720 } }));
if (cdp && !open) await page.setViewportSize({ width: 1280, height: 720 });
page.on('pageerror', (e) => console.log('page error:', (e.stack ?? e.message).slice(0, 700)));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 900)));
const t0 = Date.now();
const said = (what) => args.includes('--times') && console.log(what, `${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (!open) await page.goto(address);
await page.waitForFunction(() => window.studioReady, null, { timeout: 120_000 });
said('ready');
const shots = [];
for (const want of wants) for (const f of await page.evaluate((w) => window.studio.pieces(w), want)) {
  for (const view of views) {
    await page.evaluate(({ f, i }) => window.studio.choose(f, i), { f, i: f.indices[Math.min(nth, f.indices.length - 1)] });
    let last = 0;
    for (const [k, at] of (row ?? [null]).entries()) {
      const s = await page.evaluate((s) => window.studio.shoot(s), { view, bright, scale, bare: args.includes('--bare'), begin: at !== null && k === 0, step: at === null ? 0 : at - last });
      last = at ?? 0;
      shots.push({ name: `${f.dungeon}/${f.room} ${at === null ? f.kind : s.label}`, url: s.url });
      if (row && !every ? false : row && (await page.evaluate(() => window.studio.done()))) break;
    }
  }
  said(`${f.dungeon}/${f.room}`);
}
const url = await page.evaluate(async ({ shots, cols, w, crop }) => {
  const [cx, cy, cw, ch] = crop;
  const h = Math.round((w * 9 * ch) / (16 * cw));
  const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(shots.length / cols) * h });
  const ctx = sheet.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (const [i, s] of shots.entries()) {
    const img = Object.assign(new Image(), { src: s.url });
    await img.decode();
    const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
    ctx.drawImage(img, cx * img.width, cy * img.height, cw * img.width, ch * img.height, x, y, w, h);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(s.name, x + 6, y + 15);
  }
  return sheet.toDataURL('image/png');
}, { shots, cols: Math.min(shots.length, Number(flag('--cols', 4))), w: width, crop: flag('--crop', '0:0:1:1').split(':').map(Number) });
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
console.log(out, shots.length);
await (cdp ? process.exit(0) : browser.close());
