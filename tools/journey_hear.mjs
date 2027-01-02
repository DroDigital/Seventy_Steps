/**
 * Records what is heard of a journey (docs/VEIL.md, "What is heard"): the running game in real time, its whole mix as it goes to the loudspeakers, from a little before it sets out to where one
 * stands on the other side. Writes `<journey>.wav` and `<journey>.png` (the spectrum over the wave, a line at each mark) for every one that is asked for, and prints which
 * recordings were played and when, how loud each quarter of a second is (its middle and its peak, dBFS), and how loud what a dungeon, a hall or an arena itself sounds of is, by itself. Nothing is heard while it runs. Needs Playwright (`PLAYWRIGHT_MODULE`), `ffmpeg` and the dev server (`npm run dev`); a minute, and then some twenty seconds to a journey.
 *
 *   node tools/journey_hear.mjs <out dir> [travel gate death dream fall sea begin ...: none said, all but `begin`] [--from id] [--to id] [--read 3] [--before 3] [--after 5] [--soft] [--url u]
 *
 * The kinds are tools/journey_film.mjs's, and set out as they do there (journey_film.page.js); `sea`: off the end of a pier. `begin` starts in the title's menu, and is recorded in a page of its own.
 * `--before`, `--after`: seconds kept on either side. `--soft`: drawn in software, where there is no graphics card (the journeys then take longer than they do in play). What is heard is
 * timed by what is seen, so it says how long the frames took: two or three of these run well side by side, with other journeys asked of each, as long as a frame stays near 17 ms.
 */

import { mkdirSync } from 'node:fs';
import { keep, listen } from './heard.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const KINDS = ['travel', 'gate', 'death', 'dream', 'fall', 'sea', 'begin'];
const [out] = args;
if (!out || out.startsWith('--') || KINDS.includes(out)) throw new Error('usage: journey_hear.mjs <out dir> [journey ...] (the top of this file)');
const asked = args.slice(1).filter((a) => KINDS.includes(a));
const kinds = asked.length ? asked : KINDS.filter((k) => k !== 'begin');
const [before, after, read] = [Number(flag('--before', '3')), Number(flag('--after', '5')), Number(flag('--read', '3'))];
const url = flag('--url', 'http://localhost:5173');
mkdirSync(out, { recursive: true });

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const drawn = args.includes('--soft') ? ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: [...drawn, '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const began = Date.now();
const lap = (s) => console.log(`[${((Date.now() - began) / 1000).toFixed(1)} s] ${s}`);
const wait = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000));

async function open(query, desktop) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 600)));
  let [loading, last] = [0, Date.now()];
  const counts = (n) => (r) => {
    if (!/^\/(audio|music|voice)\//.test(new URL(r.url()).pathname)) return;
    loading += n;
    last = Date.now();
  };
  page.on('request', counts(1));
  page.on('requestfinished', counts(-1));
  page.on('requestfailed', counts(-1));
  await page.addInitScript(listen);
  if (desktop) await page.addInitScript(() => void (window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false })); // (the desktop game's title: it waits for no key)
  await page.goto(`${url}/?${query}`);
  const until = async (what, test, seconds = 180) => {
    for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(0.05)) if (await page.evaluate(test).catch(() => false)) return;
    throw new Error(`it never came: ${what}`);
  };
  /** Every recording that was asked for has come. */
  const loaded = async () => {
    for (const end = Date.now() + 60000; Date.now() < end; await wait(0.25)) if (Date.now() - last > (loading > 0 ? 8000 : 2500)) return; // (a track that is played as it comes is never done with)
    console.log('the recordings were still coming after a minute');
  };
  return { page, until, loaded };
}

const inTheWorld = kinds.filter((k) => k !== 'begin');
if (inTheWorld.length) {
  const { page, until, loaded } = await open('fresh&debug');
  await until('the game', () => !!(window.game && window.world && window.journeys && window.audio));
  await page.evaluate(() => window.audio.start());
  await until('the first arrival', () => !window.journeys.busy && !window.veil.active);
  await loaded();
  lap('the game stands, and its sounds are there');
  for (const one of inTheWorld) {
    const kind = one === 'sea' ? 'fall' : one;
    const from = flag('--from', { gate: 'dunwich_mound', dream: '', fall: '' }[kind] ?? 'hub_quad');
    await page.evaluate(async (how) => (await import('/tools/journey_film.page.js')).stand(window.game, how), { from, to: flag('--to', 'arkham_streets'), kind, walk: 6, ride: '', sea: one === 'sea' });
    await until('the land there', () => window.world.pending === 0);
    await page.evaluate(async () => (await import('/src/systems/peace.ts')).beginPeace(window.game)); // (as after any arrival, nobody notices them while they wait, nor for their first steps: a pit's edge has foes near it)
    await wait(9); // (the land's own beds have come by then: data/playTuning.ts `AUDIO.fade`)
    await loaded();
    await page.evaluate(() => window.heard.forget());
    await wait(before + 0.5);
    const walks = kind === 'gate' || kind === 'fall';
    if (walks) {
      await page.keyboard.down('KeyW');
      await until('the step in, or over', () => !!(window.game.player.gatePass || window.game.player.falling || window.veil.active), 20);
      await page.keyboard.up('KeyW');
    } else await page.evaluate(async (how) => (await import('/tools/journey_film.page.js')).setOut(window.game, how), { kind, to: flag('--to', 'arkham_streets') });
    await until('the far side', () => window.heard.marks.some((m) => m.what === 'whole') && !window.veil.active && !window.journeys.busy, 90);
    await wait(after + 0.5);
    await keep(page, one, { out, before, after, say: lap });
  }
  await page.close();
}
if (kinds.includes('begin')) {
  const { page, until, loaded } = await open('debug', true);
  await page.evaluate(() => void (window.menuLines = () => [...document.querySelectorAll('[data-menu]:not([data-ghost]) button:not(:disabled)')].filter((b) => b.getClientRects().length)));
  await until('the menu', () => window.menuLines().length > 2);
  await page.mouse.move(20, 20);
  await page.mouse.down(); // (the sound sets in with the first hand that is laid on it)
  await page.mouse.up();
  await loaded();
  await wait(4);
  for (let i = 0; i < 2; i++) { // (no journey is kept: a new one, in the first slot; and at the first depth)
    await page.evaluate(() => window.menuLines()[0].click());
    await wait(1.2);
  }
  await page.evaluate(() => window.heard.forget());
  await wait(before + 0.5);
  await page.evaluate(() => {
    window.heard.mark('the choice');
    window.menuLines()[0].click();
  });
  await until('the opening', () => window.heard.marks.some((m) => m.what === 'the opening'), 90);
  await wait(read);
  await page.evaluate(() => window.heard.mark('skipped'));
  await page.keyboard.press('Escape');
  await until('the waking', () => window.heard.marks.some((m) => m.what === 'whole') && !window.veil.active, 120);
  await wait(after + 0.5);
  await keep(page, 'begin', { out, before, after, say: lap });
}
await browser.close();
