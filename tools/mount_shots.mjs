/**
 * Photographs the two mounts from the coach house (`?mounts`, docs/MOUNTS.md): the game's own materials, light and post pass, the driver on
 * the seat, the ride stepped as the game steps it, so a gait, a halt or a turn is seen at the same instant every time. Each sheet is one PNG of
 * several pictures. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`: yours, as in tools/player_shots.mjs) and `npm run dev`.
 *
 *   node tools/mount_shots.mjs <out dir> [--url http://localhost:5173] [--height 360] [--bright 0.35] [--no-driver] <sheet> ...
 *
 *   views:<mount>                 eight sides of it standing
 *   close:<mount>                 its parts near to
 *   gait:<mount>:<speed>[:view]   eight moments of one cycle at that speed (view: side, other, back, front, quarter, rear, top, low, game; legs, chest: the horse alone)
 *   run:<mount>:<name>            a start, a halt or a turn, six moments of it (start, halt, left, right)
 *   idle:<mount>                  eight moments of nine seconds standing
 *   mate:<mount>                  one who comes along (local co-op), and the driver, at a trot
 *
 *   -                             stay open, and take a line of standard input at a time: `<out dir> <sheet> ...`, or `reload` once the code has changed
 *
 * <mount> is horse (the chariot) or car. `--height` is the picture's own height before it is spread over the window (360 is the game's default); `--bright` lifts
 * the exhibit's ambient light so a form can be read (0: as the exhibit is).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const valued = ['--url', '--height', '--bright'];
const rest = args.filter((a, i) => !a.startsWith('--') && !valued.includes(args[i - 1]));
const [out, ...sheets] = rest;
if (!out || !sheets.length) throw new Error('usage: mount_shots.mjs <out dir> <sheet> ... (see the head of this file)');
const [url, height, bright, driver] = [flag('--url', 'http://localhost:5173'), Number(flag('--height', '360')), Number(flag('--bright', '0.35')), !args.includes('--no-driver')];
mkdirSync(out, { recursive: true });

const ID = { horse: 'grey', car: 'automobile' };
const LENGTH = { walk: 1.5, trot: 2.5, canter: 3.5, gallop: 4.8 }; // metres a cycle (systems/mountGait.ts), near enough to step through one
const VIEW = {
  side: { yaw: -Math.PI / 2, pitch: 0.06 }, other: { yaw: Math.PI / 2, pitch: 0.06 }, back: { yaw: Math.PI, pitch: 0.25 }, front: { yaw: 0, pitch: 0.1 },
  quarter: { yaw: -0.8, pitch: 0.2 }, rear: { yaw: -2.4, pitch: 0.28 }, top: { yaw: -2.7, pitch: 1.1 }, low: { yaw: -0.5, pitch: 0.02 },
  legs: { at: [0, 1.15, 2.45], yaw: -Math.PI / 2, pitch: 0.03, radius: 4 }, chest: { at: [0, 1.15, 2.45], yaw: -0.6, pitch: 0.05, radius: 4.4 }, // the horse alone
};
const CENTRE = { horse: [0, 1.05, 1.1], car: [0, 0.95, 0] };
const REACH = { horse: 7.2, car: 5.4 };
const GAME = { yaw: Math.PI - 0.12, pitch: 0.3, radius: 7.6, fov: 50 }; // near what the follow camera sees
const CLOSE = {
  horse: [
    { at: [0, 1.95, 3.75], yaw: -1.2, pitch: 0.06, radius: 2.4 }, { at: [0, 1.95, 3.75], yaw: -0.25, pitch: 0.06, radius: 2.4 }, { at: [0, 1.3, 2.4], yaw: -1.5, pitch: 0.1, radius: 3.4 },
    { at: [0, 0.45, 2.4], yaw: -1.1, pitch: 0.12, radius: 2.9 }, { at: [0, 1.4, 1.6], yaw: -2.7, pitch: 0.35, radius: 2.8 }, { at: [0, 1.0, -0.4], yaw: -2.3, pitch: 0.25, radius: 3.4 },
    { at: [0, 0.8, -0.2], yaw: -1.4, pitch: 0.12, radius: 3.0 }, { at: [0, 1.6, 0.6], yaw: 2.5, pitch: 0.5, radius: 3.2 },
  ],
  car: [
    { at: [0, 0.95, 1.6], yaw: -0.35, pitch: 0.08, radius: 2.7 }, { at: [0.5, 0.9, 1.1], yaw: 1.0, pitch: 0.12, radius: 2.7 }, { at: [0.6, 0.55, 1.1], yaw: 1.4, pitch: 0.05, radius: 2.0 },
    { at: [0.2, 1.25, 0.1], yaw: 0.35, pitch: 0.4, radius: 2.4 }, { at: [0.1, 1.2, 0], yaw: 2.6, pitch: 0.45, radius: 2.6 }, { at: [0, 0.9, -1.4], yaw: 2.6, pitch: 0.2, radius: 3.0 },
    { at: [0.6, 0.55, -1.1], yaw: 1.8, pitch: 0.08, radius: 2.0 }, { at: [0, 1.4, 0], yaw: -2.4, pitch: 0.6, radius: 4.2 },
  ],
};

const MATE = {
  horse: [
    { at: [-0.2, 1.4, -0.6], yaw: 1.3, pitch: 0.12, radius: 2.8 }, { at: [-0.2, 1.4, -0.6], yaw: 0.6, pitch: 0.3, radius: 3 }, { at: [-0.3, 1.4, -0.6], yaw: -1.7, pitch: 0.15, radius: 2.8 }, GAME,
    { at: [0, 1.5, 0], yaw: 2.6, pitch: 0.35, radius: 3.6 }, { at: [0, 1.2, 0.3], yaw: 0.9, pitch: 0.25, radius: 2.4 }, { at: [0, 1.2, 0.3], yaw: -1.2, pitch: 0.3, radius: 2.6 }, { at: [0, 1.1, 0.5], yaw: -2.2, pitch: 0.3, radius: 6 },
  ],
  car: [
    { at: [0, 1.4, -0.1], yaw: 1.3, pitch: 0.25, radius: 2.6 }, { at: [0, 1.4, -0.1], yaw: 0.35, pitch: 0.42, radius: 2.4 }, { at: [0, 1.4, -0.1], yaw: -1.2, pitch: 0.3, radius: 2.6 }, GAME,
    { at: [0, 1.4, 0], yaw: 2.6, pitch: 0.5, radius: 3 }, { at: [0.2, 1.4, 0.1], yaw: 2.2, pitch: 0.7, radius: 1.9 }, { at: [0.1, 1.1, 0.1], yaw: 1.5, pitch: 0.12, radius: 1.8 }, { at: [0, 0.95, 0], yaw: -0.8, pitch: 0.2, radius: 5 },
  ],
};

function shotsOf(sheet) {
  const [kind, who, a, b] = sheet.split(':');
  const mount = ID[who];
  if (!mount) throw new Error(`${sheet}: horse or car`);
  const base = { mount, driver, at: CENTRE[who], radius: REACH[who] };
  if (kind === 'views') return ['side', 'quarter', 'front', 'other', 'rear', 'back', 'top', 'low'].map((v) => ({ ...base, ride: [[1, 0]], ...VIEW[v] }));
  if (kind === 'close') return CLOSE[who].map((c) => ({ ...base, ride: [[1, 0]], ...c }));
  if (kind === 'mate') return MATE[who].map((v, i) => ({ ...base, mate: true, ride: [[4 + i * 1.7, 5, i % 4 === 3 ? 0.8 : 0]], ...v }));
  if (kind === 'idle') return [...Array(8).keys()].map((i) => ({ ...base, ride: [[1 + i * 1.15, 0]], ...VIEW.side }));
  if (kind === 'gait') {
    const speed = LENGTH[a] ? { walk: 1.2, trot: 3.2, canter: 6.2, gallop: 10.5 }[a] : Number(a);
    const length = speed < 2 ? LENGTH.walk : speed < 5 ? LENGTH.trot : speed < 8.5 ? LENGTH.canter : LENGTH.gallop;
    const view = b === 'game' ? GAME : VIEW[b ?? 'side'];
    return [...Array(8).keys()].map((i) => ({ ...base, ride: [[4 + (i / 8) * (length / speed), speed]], ...view }));
  }
  if (kind === 'run') {
    const [v, moments] = { start: ['side', (i) => [[0.6, 0], [0.12 + i * 0.22, 10.5]]], halt: ['side', (i) => [[3, 10.5], [0.1 + i * 0.22, 0]]], left: ['rear', (i) => [[2, 7], [0.15 + i * 0.25, 5, 1]]], right: ['rear', (i) => [[2, 7], [0.15 + i * 0.25, 5, -1]]] }[a];
    return [...Array(6).keys()].map((i) => ({ ...base, ride: moments(i), ...VIEW[v] }));
  }
  throw new Error(`unknown sheet ${sheet}`);
}

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
let failed = 0;
page.on('pageerror', (e) => { failed++; console.log('pageerror', String(e).slice(0, 400)); });
page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { failed++; console.log(m.text().slice(0, 1200)); } });
const open = async () => {
  await page.goto(`${url}/?mounts`);
  await page.waitForFunction(() => window.exhibit, null, { timeout: 180000 });
  await page.keyboard.press('h');
  await page.evaluate(({ height, bright }) => { window.exhibit.size(height); window.exhibit.uniforms.uAmbient.value.addScalar(bright); }, { height, bright });
};
const shoot = async (sheet, to) => {
  const pictures = [];
  for (const shot of shotsOf(sheet)) pictures.push(await page.evaluate((v) => window.exhibit.photograph(v), shot));
  const tiles = await browser.newPage({ viewport: { width: Math.min(4, pictures.length) * 480, height: Math.ceil(pictures.length / 4) * 270 } });
  await tiles.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,480px);background:#000">${pictures.map((p) => `<img style="width:480px;height:270px" src="${p}">`).join('')}</body>`);
  await tiles.waitForTimeout(100);
  const file = join(to, `${sheet.replaceAll(':', '_')}.png`);
  mkdirSync(to, { recursive: true });
  writeFileSync(file, await tiles.screenshot());
  await tiles.close();
  console.log(file);
};
await open();
if (sheets[0] === '-') {
  console.log('ready');
  for await (const line of createInterface({ input: process.stdin })) {
    const [to, ...asked] = line.trim().split(/\s+/);
    try {
      if (to === 'reload') await open();
      else for (const sheet of asked) await shoot(sheet, to);
    } catch (e) { console.log(String(e).slice(0, 600)); }
    console.log('done');
  }
} else for (const sheet of sheets) await shoot(sheet, out);
await browser.close();
if (failed) process.exitCode = 1;
