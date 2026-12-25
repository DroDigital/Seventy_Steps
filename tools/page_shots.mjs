/**
 * The store page's pictures, taken from the game itself (2026-12-25; docs/RELEASE.md): the live ones again from the very same spots, a horror in
 * each of the great rings, a place in every realm, and the moving ones. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE` and `CHROMIUM`
 * point at yours), the dev server running (`npm run dev`), and ffmpeg for the GIFs.
 *
 *   node tools/page_shots.mjs <out dir> <live|bosses|places|more|fights|gifs|cover> [name ...] [--res 2.4] [--url http://127.0.0.1:5173]
 *
 * No names: the whole list. The lists are data: page_shots/live.mjs, list.mjs, fights.mjs and gifs.mjs; what a shot may say is told in
 * page_shots/shoot.mjs. `fights`: the game as it is played, the HUD over it, six takes of each to choose from. `cover`: cover.gif and cover.png,
 * 630 x 500, with the wordmark (the wide cover and the social image are cut by tools/itch_art.mjs `pack`).
 * `--res 2.4` draws at 960 x 540 (the sharpest that the settings offer), spread over 1920 x 1080 with every pixel whole; a GIF is drawn at 480 x 270.
 * The page's clock is in the tool's hand (page_shots/clock.mjs): nothing is drawn that is not kept, so a software renderer needs 5 to 15 s a
 * picture (a minute for the first in a place, which compiles its shaders) and a GIF's pictures are exactly as far apart as they will be shown.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installClock } from './page_shots/clock.mjs';
import { FIGHTS, fight } from './page_shots/fights.mjs';
import { COVER, GIFS } from './page_shots/gifs.mjs';
import { BOSSES, MORE, PLACES } from './page_shots/list.mjs';
import { LIVE } from './page_shots/live.mjs';
import { film, picture, take } from './page_shots/shoot.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const [out, kind, ...rest] = args;
const LISTS = { live: LIVE, bosses: BOSSES, places: PLACES, more: MORE, fights: FIGHTS, gifs: GIFS, cover: [COVER] };
if (!out || !LISTS[kind]) throw new Error('usage: page_shots.mjs <out dir> <live|bosses|places|more|fights|gifs|cover> [name ...] [--res 2.4] [--url u]');
const names = rest.filter((a, i) => !a.startsWith('--') && !rest[i - 1]?.startsWith('--'));
const shots = LISTS[kind].filter((s) => !names.length || names.includes(s.name));
mkdirSync(out, { recursive: true });

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log(String(e).slice(0, 200)));
await page.addInitScript(installClock);
await page.goto(`${flag('--url', 'http://127.0.0.1:5173')}/?fresh&debug`);
await page.waitForFunction(() => window.game && window.world !== undefined && window.pipeline && window.fxlab, null, { timeout: 300000 });
await page.evaluate(async () => { window.__clock.take(); await import('/tools/page_shots/stage.js'); });

/** A strip of pictures made one GIF: one palette for all of it, no dither of its own (the game's is in the pictures), and only what changed kept. */
function gif(dir, file, s) {
  const over = s.cut ? `[0]crop=315:250:${s.cut.join(':')}[p];[p][1]overlay,scale=630:500:flags=neighbor` : '[0]null';
  const tail = s.hold ? `,tpad=stop_mode=clone:stop_duration=${s.hold}` : '';
  const pictures = ['-framerate', `1000/${s.ms ?? 80}`, '-i', join(dir, '%03d.png'), ...(s.cut ? ['-i', join(dir, 'wordmark.png')] : [])];
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...pictures, '-filter_complex', `${over}${tail},split[a][b];[a]palettegen=max_colors=96:stats_mode=full[c];[b][c]paletteuse=dither=none:diff_mode=rectangle`, '-loop', '0', file]);
  if (s.still !== undefined) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(dir, `${String(s.still).padStart(3, '0')}.png`), '-i', join(dir, 'wordmark.png'), '-filter_complex', over, '-frames:v', '1', file.replace('.gif', '.png')]);
  return `${(statSync(file).size / 1e6).toFixed(2)} MB`;
}

/** The wordmark at the foot of a 315 x 250 picture, over a dark that comes up to meet it. */
async function wordmark(page) {
  const url = await page.evaluate(async () => {
    const { buildLogoArt } = await import('/src/ui/logoArt.ts');
    const { LOGO, SETTLED } = await import('/src/ui/logoPlan.ts');
    const [w, h] = LOGO.size;
    const logo = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const ink = logo.getContext('2d');
    const px = ink.createImageData(w, h);
    buildLogoArt().paint(px.data, SETTLED + 2);
    ink.putImageData(px, 0, 0);
    const c = Object.assign(document.createElement('canvas'), { width: 315, height: 250 });
    const k = c.getContext('2d');
    const fade = k.createLinearGradient(0, 135, 0, 250);
    fade.addColorStop(0, '#05080800');
    fade.addColorStop(0.55, '#050808b0');
    fade.addColorStop(1, '#050808f0');
    k.fillStyle = fade;
    k.fillRect(0, 0, 315, 250);
    k.drawImage(logo, Math.round((315 - w) / 2), 250 - h - 5);
    return c.toDataURL('image/png');
  });
  return Buffer.from(url.split(',')[1], 'base64');
}

const moving = kind === 'gifs' || kind === 'cover';
try {
  for (const s of shots) {
    if (kind === 'fights') {
      const came = await fight(page, { res: Number(flag('--res', '2.4')), ...s }, (png, i) => writeFileSync(join(out, `${s.name}-${i + 1}.png`), png));
      console.log(came ? join(out, `${s.name}-*.png`) : `${s.name}: ${s.boss} did not come`);
      continue;
    }
    const got = await take(page, { res: moving ? 1.2 : Number(flag('--res', '2.4')), ...s });
    if (got.none) { console.log(`${s.name}: ${got.none} did not come`); continue; }
    if (!moving) {
      writeFileSync(join(out, `${s.name}.png`), await picture(page));
      console.log(join(out, `${s.name}.png`));
      continue;
    }
    const dir = mkdtempSync(join(tmpdir(), 'page-gif-'));
    await film(page, { ...s, e: got.e, sanity: s.mind }, (png, i) => writeFileSync(join(dir, `${String(i).padStart(3, '0')}.png`), png));
    if (s.cut) writeFileSync(join(dir, 'wordmark.png'), await wordmark(page));
    console.log(join(out, `${s.name}.gif`), gif(dir, join(out, `${s.name}.gif`), s));
    rmSync(dir, { recursive: true });
  }
} finally {
  await browser.close();
}
