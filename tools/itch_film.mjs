/**
 * The itch.io page's moving pictures and its background, made from the game itself (docs/ITCH_PAGE.md). `film` needs what
 * tools/itch_art.mjs needs (Playwright with a Chromium, or PLAYWRIGHT_MODULE and CHROMIUM pointing at yours, and `npm run dev` running);
 * `cut` needs ffmpeg and gifsicle, `ground` ffmpeg. The pictures filmed go to `store/itch/film/` (ignored by git), what the page shows to
 * `packaging/itch-page/`.
 *
 *   node tools/itch_film.mjs film <shot> ... [--url u]   plays each shot of SHOTS and keeps its pictures, 640 x 360, thirty a second of
 *                                                        the game: <shot>/0000.png ... (no HUD, no hint, and no failing mind but where
 *                                                        the shot is of one)
 *   node tools/itch_film.mjs cut [<gif> ...]             makes the GIFs of CUTS out of them: fifteen a second, under itch.io's 3 MB
 *   node tools/itch_film.mjs ground                      draws the page's background from the border of the title screen (ui/veil.ts)
 *
 * The clock is the tool's (tools/itch_film.page.js), so a slow renderer films as smoothly as a fast one: a software one takes a second or
 * two a picture. Two runs side by side, each with shots of its own, finish sooner than one. A file changed under the dev server's eye
 * reloads the page being filmed: leave the project alone meanwhile.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { installStage, ownClock } from './itch_film.page.js';

/**
 * What is filmed. A fight (`boss`): the investigator waits `keep` metres from its body, rolls out of what is about to land and goes in
 * after it for `rush` pictures; `wait` seconds pass before the lens opens; `side` is where on the ring's rim they come in from (radians
 * round its middle); with `cues` the horror strikes only what it is told to, each blow from its picture on. A walk (`sign`): from an Elder
 * Sign, `dist` metres out along the way that leads from it (or from `from`, metres east and north of the sign's rest, headed `way`), at
 * `phase` of the night and in its `weather`; the camera starts `cam0` radians off the investigator's back and swings `turn` a second;
 * `mind` is where sanity falls from and to. In either, `companion` is a second player, so many metres at the first one's right hand, `lens`
 * the game's own camera setting (0 classic, 1 low, 2 tight) and `gore` its setting of that name. All of `seconds`.
 */
const SHOTS = {
  cthulhu: { boss: 'cthulhu', keep: 9, rush: 0, wait: 3, seconds: 5 },
  hastur: { boss: 'hastur', keep: 4, rush: 46, wait: 3, seconds: 5 },
  tsathoggua: { boss: 'tsathoggua', keep: 3, rush: 46, wait: 3, seconds: 5 },
  dagon: { boss: 'father_dagon', keep: 6, rush: 46, wait: 3, seconds: 4 },
  wilbur: { boss: 'wilbur_whateley', keep: 2.5, rush: 46, wait: 3, seconds: 6 },
  coop: { boss: 'martins_beach_horror', side: 0.55, keep: 2, rush: 100, companion: 4, lens: 1, gore: 0, wait: 0, cues: [[6, 'martin_sweep']], seconds: 5 },
  lane: { sign: 'dream_wood', from: [4.6, 13.27], way: 0.255, phase: 0.35, cam0: 0.2, turn: -0.06, companion: 1.7, lens: 1, seconds: 2.5 },
  mind: { sign: 'arkham_heath', dist: 5, phase: 0.35, cam0: 0.2, turn: -0.05, mind: [100, 4], seconds: 7 },
  arkham: { sign: 'arkham_streets', dist: 5, phase: 0.35, seconds: 4 },
  reef: { sign: 'innsmouth_reef', dist: 5, phase: 0.5, weather: 'storm', cam0: 0.5, turn: -0.1, seconds: 4 },
  mountains: { sign: 'mountains_camp', dist: 6, phase: 0.88, weather: 'gale', cam0: 0.4, turn: -0.08, seconds: 4 },
  ulthar: { sign: 'dream_ulthar', from: [-3.6, 4.5], way: 2.88, phase: 0.35, cam0: 0.12, turn: -0.05, seconds: 3 },
  knyan: { sign: 'knyan_depths', dist: 6, phase: 0.35, cam0: 0.25, turn: -0.08, seconds: 3 },
  spheres: { sign: 'spheres_shore', dist: 6, phase: 0.35, cam0: 0.25, turn: -0.08, seconds: 3 },
};

/** The page's GIFs: which pictures of which shots, one after another. */
const CUTS = {
  fight: [['cthulhu', 50, 92], ['dagon', 72, 116], ['tsathoggua', 10, 58], ['hastur', 10, 58]],
  mind: [['mind', 44, 210]],
  world: [['arkham', 44, 84], ['reef', 0, 40], ['ulthar', 40, 80], ['mountains', 0, 40], ['knyan', 0, 40], ['spheres', 0, 40]],
  coop: [['lane', 0, 60], ['coop', 0, 110]],
};

const FPS = 30; // pictures filmed for a second of the game
const GIF = { step: 2, colours: 112, lossy: 120, crop: '552:310' }; // every second picture; cut, not shrunk, to the width of the page's text, so that a pixel stays a pixel
const page = 'packaging/itch-page';
const filmed = 'store/itch/film';

const args = process.argv.slice(2);
const urlAt = args.indexOf('--url');
const base = urlAt < 0 ? 'http://localhost:5173' : args.splice(urlAt, 2)[1];
const [mode, ...named] = args;
const known = (table) => {
  const names = named.length ? named : Object.keys(table);
  for (const name of names) if (!table[name]) throw new Error(`no such name: ${name} (${Object.keys(table).join(' ')})`);
  return names;
};

if (mode === 'film') await film(known(SHOTS));
else if (mode === 'cut') known(CUTS).forEach(cut);
else if (mode === 'ground') await ground();
else throw new Error('usage: itch_film.mjs film [<shot> ...] [--url u] | cut [<gif> ...] | ground');

async function film(names) {
  const { default: whole, chromium = whole.chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
  const root = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', ...root] });
  const tab = await browser.newPage({ viewport: { width: 640, height: 360 } });
  tab.on('pageerror', (error) => console.warn(String(error).slice(0, 300)));
  await tab.addInitScript(ownClock);
  await tab.goto(`${base}/?fresh&debug`);
  await tab.waitForFunction(() => window.game && window.pipeline && window.world, null, { timeout: 120000 });
  await tab.evaluate(installStage, FPS);
  for (const name of names) {
    const shot = SHOTS[name];
    const dir = `${filmed}/${name}`;
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    await tab.evaluate((s) => window.__film.set(s), shot);
    const count = Math.round(shot.seconds * FPS);
    for (let first = 0; first < count; first += 10) {
      const pictures = await tab.evaluate(([from, n, all]) => window.__film.take(from, n, all), [first, Math.min(10, count - first), count]);
      pictures.forEach((url, i) => writeFileSync(`${dir}/${String(first + i).padStart(4, '0')}.png`, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')));
    }
    console.log(`${dir}: ${count} pictures`);
    const stopped = await tab.evaluate(() => window.__film.stopped());
    if (stopped !== null) console.warn(`${dir}: the investigator walks into something at picture ${stopped}`);
  }
  await browser.close();
}

/** Each shot is given a palette of its own, and the shots are joined. */
function cut(name) {
  const work = mkdtempSync(join(tmpdir(), 'itch-cut-'));
  const parts = CUTS[name].map(([shot, from, to], k) => {
    const dir = join(work, String(k));
    mkdirSync(dir);
    for (let f = from, n = 0; f < to; f += GIF.step, n++) symlinkSync(resolve(`${filmed}/${shot}/${String(f).padStart(4, '0')}.png`), join(dir, `${String(n).padStart(4, '0')}.png`));
    const part = join(work, `${k}.gif`);
    const palette = `crop=${GIF.crop},split[a][b];[a]palettegen=max_colors=${GIF.colours}:stats_mode=full[p];[b][p]paletteuse=dither=none`;
    execFileSync('ffmpeg', ['-v', 'error', '-framerate', String(FPS / GIF.step), '-i', join(dir, '%04d.png'), '-vf', palette, part]);
    return part;
  });
  const out = `${page}/${name}.gif`;
  execFileSync('gifsicle', ['--no-warnings', '-O3', `--lossy=${GIF.lossy}`, '--loopcount=forever', ...parts, '-o', out]);
  rmSync(work, { recursive: true });
  console.log(`${out}: ${(statSync(out).size / 1e6).toFixed(2)} MB`);
}

/** The title's border, held still: its ink at the edges, the purple rim of it, and a glow that thins by the dither toward the middle, where the page's text stands. */
async function ground() {
  const [w, h, scale] = [320, 180, 6];
  const [cover, rim] = [0.32, 0.026]; // how far the ink comes in (the title's own is 0.24: the page's column hides the middle), and how wide its rim is
  const glow = [[0.26, 0.8, [19, 12, 29]], [0.16, 0.8, [29, 13, 46]], [0.08, 0.7, [44, 15, 72]]]; // reach before the ink, share of the pixels lit at the ink, colour
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  const { inkLine, veilField } = await vite.ssrLoadModule('/src/ui/veil.ts');
  const field = veilField(w, h);
  const line = inkLine(cover);
  await vite.close();
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const pixels = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    const threshold = bayer[((Math.floor(i / w) & 3) << 2) + (i % w & 3)] / 16;
    const ink = field[i] + (threshold - 0.5) * 0.05 - line;
    let colour = [12, 9, 17];
    for (const [reach, share, lit] of glow) if (Math.min(1, Math.max(0, (field[i] - line + reach) / reach)) ** 1.4 * share > threshold) colour = lit;
    if (ink > -rim) colour = [84, 14, 138];
    if (ink > 0) colour = [3, 2, 5];
    pixels.set(colour, i * 3);
  }
  const out = `${page}/background.png`;
  const palette = `scale=${w * scale}:${h * scale}:flags=neighbor,split[a][b];[a]palettegen=reserve_transparent=0[p];[b][p]paletteuse=dither=none`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-i', '-', '-vf', palette, '-frames:v', '1', out], { input: pixels });
  console.log(`${out}: ${Math.round(statSync(out).size / 1000)} kB`);
}
