/**
 * Films the thing in the night sky (docs/OUTSIDENESS.md 4) in the running game: somebody walks along at night, the crickets draw in about him and stop, and then the whole scene with its own lens,
 * his body, the light and the words, until he may walk on. The page's clocks are held and let go a step at a time (tools/film_clock.mjs), so the film is as smooth as the game however long a frame takes to draw: about two
 * seconds a picture in software. Needs Playwright (`PLAYWRIGHT_MODULE`) and `ffmpeg`; serves the tree itself, as the files are when it begins.
 *
 *   node tools/claim_film.mjs <out dir> [--view street] [--fps 20] [--walk degrees:seconds] [--before 3] [--after 5] [--from s [--to s]] [--away s] [--calm] [--sound f.wav [--lay]] [--url u] [--quick]
 *
 * It writes `<view>.mkv` as it goes (a run that dies has lost nothing of it), one picture of every second of it (`<view>-012.png`), `<view>.json` (the second in the film of every mark), and at the end
 * `<view>.mp4`. `--sound`: a wave of tools/claim_hear.mjs, whose marks lie beside it: what comes before the scene and the scene itself are each laid where they belong, for the silence between is not
 * always as long.
 *   --walk    he walks that way (degrees round from where the thing will hang) for so many seconds, from the beginning of the film on, and comes to the view's place by it; his feet stand of themselves in the
 *             last of the silence, some 21 seconds on. Record its sound with the same walk, and his steps are heard as they fall
 *   --from    the film sets in at that second of the scene, and nothing of what comes before is drawn; --to: and ends at that one
 *   --away    he looks away at that second; --calm: with reduced motion
 *   --lay     nothing is filmed: the sound is laid under the film that is there already
 */

import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileOf, LEAD, ready, served, setOff, stand, viewOf } from './claim/places.mjs';
import { heldClock } from './film_clock.mjs';
import { blind, openGame, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
if (!args[0] || args[0].startsWith('--')) throw new Error('usage: claim_film.mjs <out dir> [--view street] [--fps 20] [--sound f.wav] (the top of this file)');
const out = resolve(args[0]);
const view = flag('--view', 'street');
viewOf(view); // (or it says what there is)
const [fps, before, after, from, to, away] = [['--fps', 20], ['--before', LEAD], ['--after', 5], ['--from', -1], ['--to', -1], ['--away', -1]].map(([name, none]) => Number(flag(name, String(none))));
const [degrees, seconds] = flag('--walk', '0:0').split(':').map(Number);
const sound = flag('--sound', '');
mkdirSync(out, { recursive: true });

const began = Date.now();
const lap = (s) => console.log(`[${((Date.now() - began) / 1000).toFixed(0)} s] ${s}`);
if (args.includes('--lay')) lay(JSON.parse(readFileSync(`${out}/${fileOf(view)}.json`, 'utf8')));
const server = await served(flag('--url', ''), resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const { browser, page } = await openGame(server.url, { ...pageOptions(args), errors: true, init: heldClock });
const marks = [];
let pictures = 0;
try {
  if (args.includes('--calm')) await page.evaluate(() => { window.settings.reducedMotion = 1; });
  await ready(page);
  await stand(page, view);
  await settle(page, pageOptions(args).settle);
  await setOff(page, degrees, seconds);
  if (seconds) await settle(page, pageOptions(args).settle); // (the land where he sets out, and what stands near the eye there)
  await page.evaluate(() => { // (the page as one plays it: its words and dials)
    window.noPanel();
    for (const d of document.querySelectorAll('body > div')) d.style.visibility = '';
    window.game.overworld.hurried = (window.game.overworld.hurried ?? 0) - 300; // (earlier in the night: it has to run on)
  });
  await blind(page, true);
  await page.waitForTimeout(1500);

  const encoder = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', `${out}/${fileOf(view)}.mkv`], { stdio: ['pipe', 'inherit', 'inherit'] });
  const encoded = new Promise((done) => encoder.on('close', done));
  const now = () => pictures / fps;
  const mark = (what) => { marks.push({ what, at: Number(now().toFixed(3)) }); lap(`${now().toFixed(1)} s of film: ${what}`); };
  let walks = seconds > 0 && from < 0;
  /** One step of the page's time, drawn and taken; what goes on in it is told. */
  const step = async () => {
    if (walks && now() >= seconds) {
      walks = false;
      await page.keyboard.up('KeyW');
    }
    const at = await page.evaluate(async (ms) => {
      await window.filmClock.frame(ms);
      await window.filmClock.painted();
      const c = window.game.overworld.claiming;
      return { stage: c?.stage ?? '', away: c?.away ?? -1, scene: window.cinema.sceneId === 'claim' ? window.cinema.time : -1 };
    }, 1000 / fps);
    const png = await page.screenshot();
    if (pictures % fps === 0) writeFileSync(`${out}/${fileOf(view)}-${String(pictures / fps).padStart(3, '0')}.png`, png);
    if (!encoder.stdin.write(png)) await new Promise((r) => encoder.stdin.once('drain', r));
    pictures++;
    if (pictures % (fps * 5) === 0) lap(`${now().toFixed(0)} s of film${at.scene >= 0 ? `, the scene's second ${at.scene.toFixed(1)}` : ''}`);
    return at;
  };
  const comes = (soon) => page.evaluate(async (soon) => {
    const { claimNow } = await import('/src/systems/claim.ts');
    if (!claimNow(window.game, soon)) throw new Error('it does not come here');
  }, soon);
  let at = { stage: '', away: -1, scene: -1 };
  if (from < 0) {
    await blind(page, false);
    await page.evaluate(() => window.filmClock.hold());
    if (walks) await page.keyboard.down('KeyW');
    while (now() < before) await step();
    mark('it sets out');
    await comes(true);
    while (!at.stage) at = await step();
    mark('the crickets stop');
  } else {
    await comes(false);
    await page.evaluate((s) => new Promise((done) => {
      const look = () => (window.cinema.sceneId === 'claim' && window.cinema.time >= s ? done() : requestAnimationFrame(look));
      look();
    }), from);
    await page.evaluate(() => window.filmClock.hold());
    await blind(page, false);
    at = { stage: 'scene', away: -1, scene: from };
  }
  for (let [came, looks, seen] = [from >= 0, false, false]; ;) {
    at = await step();
    if (at.scene >= 0 && !came) {
      came = true;
      mark('the scene');
      marks.at(-1).at -= at.scene;
    }
    if (away >= 0 && at.scene >= away && !looks) {
      looks = true;
      await page.keyboard.down('KeyE');
    }
    if (looks && at.away >= 0 && !seen) {
      seen = true;
      mark('he has looked away');
      await page.keyboard.up('KeyE');
    }
    if (to >= 0 && at.scene >= to) break;
    if (came && !at.stage) break;
  }
  mark('it is over');
  if (to < 0) for (let i = 0; i < after * fps; i++) await step();
  encoder.stdin.end();
  await encoded;
  writeFileSync(`${out}/${fileOf(view)}.json`, JSON.stringify({ fps, seconds: now(), marks }, null, 1));
  lap(`${pictures} pictures, ${now().toFixed(1)} s`);
} finally {
  await browser.close();
  await server.close();
}

lay({ seconds: pictures / fps, marks });

/** The film written out for looking at, with its sound under it, where there is one; and the end of the run. */
function lay({ seconds: end, marks }) {
  const given = ['-hide_banner', '-loglevel', 'error', '-y', '-i', `${out}/${fileOf(view)}.mkv`];
  if (sound) given.push(...under(end, marks));
  const r = spawnSync('ffmpeg', [...given, '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}/${fileOf(view)}.mp4`], { stdio: 'inherit' });
  lap(r.status === 0 ? `${out}/${fileOf(view)}.mp4` : 'the film could not be written out');
  process.exit(r.status ?? 1);
}

/** What the encoder is told of the sound: what comes before the scene, laid by the moment the crickets stop, and then the scene. */
function under(end, marks) {
  const heard = JSON.parse(readFileSync(sound.replace(/\.wav$/, '.json'), 'utf8'));
  const [of, its] = [marks, heard.marks].map((list) => (what) => list.find((m) => m.what === what)?.at);
  const scene = of('the scene') ?? -from; // where the scene's first second lies in the film, and in the wave
  const first = Math.max(0, scene); // what comes before it: laid by the moment the crickets stop
  const stops = of('the crickets stop') ?? 0;
  const a = its('the crickets stop') - stops;
  const parts = first > 0.1 ? [`[1:a]atrim=${Math.max(0, a).toFixed(3)}:${(a + first).toFixed(3)},asetpts=PTS-STARTPTS,afade=t=out:st=${(first - 0.4).toFixed(3)}:d=0.4[a]`] : [];
  parts.push(`[1:a]atrim=${(its('the scene') - Math.min(0, scene)).toFixed(3)},asetpts=PTS-STARTPTS[b]`);
  return ['-i', sound, '-filter_complex', `${parts.join(';')};${first > 0.1 ? '[a][b]concat=n=2:v=0:a=1' : '[b]anull'},atrim=0:${end.toFixed(3)},afade=t=out:st=${Math.max(0, end - 1.5).toFixed(3)}:d=1.5[s]`, '-map', '0:v', '-map', '[s]', '-c:a', 'aac', '-b:a', '192k'];
}
