/**
 * The itch.io page's trailer (docs/ITCH_PAGE.md): what tools/itch_film.mjs has filmed, cut to Cthulhu's own theme, with a few words in the
 * game's titling face and the title itself at the end. itch.io takes a trailer as a YouTube or Vimeo link, so it is made to be uploaded
 * there: 2560 x 1440, every pixel of the game four across, which YouTube also keeps sharper than 1080p.
 *
 *   node tools/itch_trailer.mjs [--url u]     writes store/itch/page/trailer.mp4 and trailer.jpg, its thumbnail; needs what
 *                                             tools/itch_film.mjs needs (Playwright, `npm run dev`, ffmpeg) and every shot of SCENES filmed first
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const FPS = 30;
const QUALITY = '32'; // x264's: the dithering is all but incompressible, and the paste page can hold no file over 32 MB
const SCALE = 4;
const [W, H] = [640 * SCALE, 360 * SCALE];
const filmed = 'store/itch/film';
const out = 'store/itch/page';

/** The music: the theme's quiet opening up to its first great blow, and in that blow's place the one its last climax begins with, on to the end. */
const MUSIC = { file: 'public/music/bosses/the-sunken-leviathan.mp3', opening: [0, 11.15], climax: [214, 240] };
const CLIMAX = MUSIC.opening[1]; // s into the trailer
const beat = (k) => CLIMAX + 0.99 + (k * 60) / 87.8; // the climax's beats
const LAST_BLOW = CLIMAX + 21.52;
const END = CLIMAX + 26;
const STILL = CLIMAX + 1.5; // Dagon and Hydra both rearing, over '47 bosses': the thumbnail

/** The shots: which, from which of its pictures, and until when. */
const SCENES = [
  ['arkham', 36, 2.8],
  ['mind', 0, 5.69],
  ['reef', 20, 8.45],
  ['mountains', 20, CLIMAX],
  ['dagon', 46, beat(2)],
  ['tsathoggua', 8, beat(5)],
  ['wilbur', 20, beat(7)],
  ['hastur', 6, beat(10)],
  ['knyan', 20, beat(12)],
  ['ulthar', 4, beat(14)],
  ['spheres', 20, beat(16)],
  ['mind', 110, beat(20)],
  ['coop', 0, beat(23)],
  ['cthulhu', 44, beat(26)],
];

/** The words: from when, until when. The last stands under the title. */
const WORDS = [
  ['Arkham, October 1928', 0.8, 5.3],
  ['Eleven people have fallen asleep', 5.9, 8.3],
  ['You go in after them', 8.6, 11],
  ['47 bosses', CLIMAX + 0.3, beat(5)],
  ['19 realms', beat(10) + 0.1, beat(16) - 0.1],
  ['A mind you can lose', beat(16) + 0.1, beat(20) - 0.1],
  ['Two players, one screen', beat(20) + 0.1, beat(23) - 0.1],
  ['Free demo on itch.io', LAST_BLOW + 0.1, END],
];

const urlAt = process.argv.indexOf('--url');
const base = urlAt < 0 ? 'http://localhost:5173' : process.argv[urlAt + 1];
const frameAt = (seconds) => Math.round(seconds * FPS);
const picture = (dir, n) => join(dir, `${String(n).padStart(5, '0')}.png`);
const work = mkdtempSync(join(tmpdir(), 'itch-trailer-'));

let n = 0;
for (const [shot, first, until] of SCENES) {
  for (let i = first; n < frameAt(until); i++, n++) {
    const from = resolve(`${filmed}/${shot}/${String(i).padStart(4, '0')}.png`);
    if (!existsSync(from)) throw new Error(`${shot} has no picture ${i}: film it, or begin it sooner`);
    symlinkSync(from, picture(work, n));
  }
}
const titleFrom = n;
const { title, words } = await drawn(frameAt(END) - titleFrom);
title.forEach((png, i) => writeFileSync(picture(work, titleFrom + i), png));
words.forEach((png, i) => writeFileSync(join(work, `word${i}.png`), png));

const inputs = WORDS.flatMap(([, from, to], i) => ['-loop', '1', '-framerate', String(FPS), '-t', String(to - from), '-itsoffset', String(from), '-i', join(work, `word${i}.png`)]);
const laid = WORDS.map(([, from, to], i) => {
  const out = to < END ? `,fade=out:st=${to - 0.25}:d=0.25:alpha=1` : '';
  return `[${i + 2}:v]format=rgba,fade=in:st=${from}:d=0.35:alpha=1${out}[w${i}];[v${i}][w${i}]overlay=eof_action=pass[v${i + 1}]`;
});
const graph = [
  `[0:v]scale=${W}:${H}:flags=neighbor,fade=in:st=0:d=0.9[v0]`,
  ...laid,
  `[v${WORDS.length}]fade=out:st=${END - 0.7}:d=0.7,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]`,
  `[1:a]atrim=${MUSIC.opening.join(':')},asetpts=PTS-STARTPTS,volume=3dB[a0]`,
  `[1:a]atrim=${MUSIC.climax.join(':')},asetpts=PTS-STARTPTS[a1]`,
  '[a0][a1]acrossfade=d=0.012:c1=tri:c2=tri,volume=-1dB[a]', // (a cut would click, and the theme peaks a hair over full scale)
].join(';');
mkdirSync(out, { recursive: true });
const file = `${out}/trailer.mp4`;
execFileSync('ffmpeg', [
  '-v', 'error', '-y', '-framerate', String(FPS), '-i', join(work, '%05d.png'), '-i', MUSIC.file, ...inputs,
  '-filter_complex', graph, '-map', '[v]', '-map', '[a]', '-t', String(END),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', QUALITY, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', file,
], { stdio: 'inherit' });
rmSync(work, { recursive: true });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(STILL), '-i', file, '-frames:v', '1', '-vf', 'scale=1280:720:flags=area', '-q:v', '2', `${out}/trailer.jpg`]);
console.log(`${file}: ${END.toFixed(1)} s, ${(statSync(file).size / 1e6).toFixed(1)} MB`);

/** The title taking fire over the page's background, the sign above it lit on the last blow, a PNG a picture; and each line of words, a transparent one. */
async function drawn(count) {
  const { default: whole, chromium = whole.chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
  const root = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: root });
  const tab = await browser.newPage({ viewport: { width: W, height: H } });
  await tab.route('**/stage.html', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0"><p></p>' }));
  await tab.goto(`${base}/stage.html`);
  const ground = `data:image/png;base64,${readFileSync('packaging/itch-page/background.png').toString('base64')}`;
  const urls = await tab.evaluate(async ({ ground, count, fps, blow }) => {
    const { buildLogoArt } = await import('/src/ui/logoArt.ts');
    const { LOGO } = await import('/src/ui/logoPlan.ts');
    const { loadFonts } = await import('/src/ui/fonts.ts');
    await loadFonts();
    const back = await new Promise((done) => Object.assign(new Image(), { src: ground, onload() { done(this); } }));
    const [w, h] = LOGO.size;
    const logo = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 360 });
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    const art = buildLogoArt();
    return Array.from({ length: count }, (_, i) => {
      const data = logo.getContext('2d').createImageData(w, h);
      art.paint(data.data, Math.max(0, LOGO.sigil.at + i / fps - blow));
      logo.getContext('2d').putImageData(data, 0, 0);
      g.drawImage(back, 0, 0, 640, 360);
      g.drawImage(logo, 320 - w, 158 - h, w * 2, h * 2);
      return canvas.toDataURL('image/png');
    });
  }, { ground, count, fps: FPS, blow: LAST_BLOW - titleFrom / FPS });
  const lines = [];
  for (const [text] of WORDS) {
    await tab.evaluate((line) => {
      const p = document.querySelector('p');
      p.textContent = line;
      p.style.cssText = "position:absolute;left:0;right:0;bottom:9%;margin:0;text-align:center;color:#f3eee2;font:112px/1.2 'Seventy Titling',Vollkorn,serif;letter-spacing:.03em;text-shadow:0 0 12px #000,0 0 48px #000,0 4px 90px #000";
    }, text);
    lines.push(await tab.screenshot({ omitBackground: true }));
  }
  await browser.close();
  return { title: urls.map((url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')), words: lines };
}
