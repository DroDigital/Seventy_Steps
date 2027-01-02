/**
 * Photographs the open land's ground in the studio (tools/ground/studio.ts; docs/GROUNDS.md): the game's own terrain, lit as the game lights it, with nothing on it, a second or two a
 * picture. In the game, with all that grows and stands there: tools/ground_shots.mjs. Needs Playwright (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`).
 *
 *   node tools/ground_studio.mjs <out.png> [--views feet,eye,over,slope,road,shore] [--nth 0] [--phase 0.35] [--wet 0] [--time 0,1,2] [--lantern 1] [--bright 0] [--cols 3] [--width 640] [--scale 1.6]
 *        [--each <dir>] [--url u] <region> ... | all
 *
 * The views: `feet` down at open ground from a man's height, `eye` over it as he sees it, `over` from nine metres up, where repeats would show, `slope`, `road` and `shore` as he sees
 * those; or `<kind>:<up>:<down>[:<fov>[:<round>]]` of any of `open, slope, road, shore`, metres up and degrees down; or `s:<id>[:<out>[:<up>[:<many>[:<fov>]]]]`, what was sculpted for the
 * plantings (data/stands.ts), `many` in a row (3), `out` metres off and the eye `up` metres high (both by its height). `--nth` other places of the same kind. Several `--nth`, `--phase`,
 * `--wet` or `--time` (seconds: a row of frames, of the foam on a shore or of what the wind moves), with commas, take each view at each. `--bright` adds to the sky's light: to see form by, never how it looks.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
const FLAGS = ['--views', '--nth', '--phase', '--wet', '--time', '--lantern', '--bright', '--cols', '--width', '--scale', '--each', '--url'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(FLAGS.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
const ALL = ['hub', 'arkham', 'dunwich', 'innsmouth', 'providence', 'vermont', 'mountains', 'pnakotus', 'kn_yan', 'dreamlands', 'rlyeh', 'yuggoth', 'beyond', 'cloud_summit', 'black_wood', 'pale_lattice', 'piping_dark', 'spheres', 'court_centre'];
const regions = wants.includes('all') || !wants.length ? ALL : wants;
const nums = (name, fallback) => String(flag(name, fallback)).split(',').map(Number);
const VIEWS = { feet: ['open', 1.65, 52, 66, 1.1], eye: ['open', 1.65, 14, 66, 2.2], over: ['open', 9, 34, 66, 7], slope: ['slope', 1.65, 8, 66, 1.5], road: ['road', 1.65, 17, 66, 2.2], shore: ['shore', 1.65, 14, 66, 2.2] };

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('page error:', e.message.slice(0, 900)));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 1600)));
await page.addInitScript(() => { window.WebSocket = class extends EventTarget { send() {} close() {} }; }); // (a file changed while it is photographed does not reload it: the dev server cannot reach it)
await page.goto(`${flag('--url', 'http://127.0.0.1:5173')}/tools/ground/studio.html`, { timeout: 240_000 });
await page.waitForFunction(() => window.groundReady, null, { timeout: 180_000 });
const shots = [];
for (const region of regions) for (const nth of nums('--nth', 0)) for (const phase of nums('--phase', 0.35)) for (const wet of nums('--wet', 0)) for (const time of args.includes('--time') ? nums('--time') : [undefined]) for (const view of flag('--views', 'feet,eye,over').split(',')) {
  const parts = view.split(':');
  const sculpt = parts[0] === 's' && { id: parts[1], many: Number(parts[4] ?? 3) };
  if (sculpt) {
    const tall = await page.evaluate(async (id) => (await import('/src/data/stands.ts')).standDef(id).high, sculpt.id);
    sculpt.away = Number(parts[2] || 1.2 + tall * 1.9);
    parts.splice(0, 5, 'open', parts[3] || Math.min(1.7, 0.5 + tall * 0.6), 5, parts[5] ?? 58);
  }
  const [kind, up, down, fov, away] = VIEWS[view] ?? [parts[0], Number(parts[1]), Number(parts[2]), Number(parts[3] ?? 66), 1.8];
  const shot = await page.evaluate((s) => window.ground.shoot(s).catch((e) => ({ error: String(e) })), {
    region, kind, nth, up, down, fov, round: Number(parts[4] ?? 0), phase, wet, time, lantern: Number(flag('--lantern', 1)), out: away, scale: Number(flag('--scale', 1.6)), reach: up > 5 ? 3 : 2, bright: Number(flag('--bright', 0)), stand: sculpt || undefined,
  });
  if (shot.error) { console.log(region, view, shot.error); continue; }
  const name = [region, view.replace(/[^\w.-]+/g, '_'), nums('--nth', 0).length > 1 && `${nth}`, nums('--phase', 0.35).length > 1 && `p${phase}`, nums('--wet', 0).length > 1 && `w${wet}`, time !== undefined && `t${time}`].filter(Boolean).join('-');
  shots.push({ name: `${name}  ${shot.mean.toFixed(3)}  ${shot.at}`, url: shot.png });
  if (args.includes('--each')) { mkdirSync(flag('--each'), { recursive: true }); writeFileSync(`${flag('--each')}/${name}.png`, Buffer.from(shot.png.split(',')[1], 'base64')); }
}
const cols = Math.min(shots.length, Number(flag('--cols', 3)));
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
}, { shots, cols, w: Number(flag('--width', 640)) });
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
console.log(out, shots.length);
await browser.close();
