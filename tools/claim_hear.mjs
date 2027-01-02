/**
 * Records what is heard of the thing in the night sky (docs/OUTSIDENESS.md 4) in the running game: the land, the crickets that draw in and stop, the silence, the scene and the minute after it, or
 * one of the songs of the later nights. The game's whole mix, in real time, as it goes to the loudspeakers (tools/heard.mjs); nothing is drawn, so a machine without a graphics card keeps up with it. Needs
 * Playwright (`PLAYWRIGHT_MODULE`) and `ffmpeg`; serves the tree itself. About four minutes.
 *
 *   node tools/claim_hear.mjs <out dir> [--view campus] [--walk degrees:seconds] [--before 5] [--after 40] [--away s] [--again seal:1|step:2] [--url u] [--quick]
 *
 * `<view>.wav` is the whole of it, `<view>.png` its picture, and `<view>.json` what was played in it, and the second in it of every mark: when it sets out (the crickets draw in), when they stop, when the scene begins (its second N is that plus N) and ends. What is
 * printed is which recordings were played and when, and how loud each quarter of a second was. tools/claim_film.mjs lays it under its film.
 *   --walk    he walks to the view's place, as in tools/claim_film.mjs
 *   --away    he looks away from it at that second of the scene
 *   --again   instead of the scene, the song for the nth seal or step of the tall man's road (`again-seal-1.wav`), in the last part of a later night
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileOf, LEAD, ready, served, setOff, stand, viewOf } from './claim/places.mjs';
import { keep, listen } from './heard.mjs';
import { blind, made, pageOptions } from './shot_page.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
if (!args[0] || args[0].startsWith('--')) throw new Error('usage: claim_hear.mjs <out dir> [--view campus] [--again seal:1] (the top of this file)');
const out = resolve(args[0]);
const view = flag('--view', 'campus');
viewOf(view); // (or it says what there is)
const [before, after, away] = [Number(flag('--before', '5')), Number(flag('--after', '40')), Number(flag('--away', '-1'))];
const [what, n] = flag('--again', '').split(':');
const [degrees, seconds] = flag('--walk', '0:0').split(':').map(Number);
const name = what ? `again-${what}-${n ?? 1}` : fileOf(view);
mkdirSync(out, { recursive: true });

/** Where the game stands, for when something does not come. */
const state = () => {
  const { game: g, cinema } = window;
  const { pos } = g.ecs.c.transform.get(g.player.id);
  const { claiming, singing, region } = g.overworld;
  return { frame: g.frame, at: [pos.x, pos.z].map(Math.round), region, claiming, singing, scene: [cinema.sceneId, cinema.time], cutscene: g.cutscene, sheltered: g.sheltered, peace: g.player.peace, marks: window.heard?.marks };
};

const began = Date.now();
const lap = (s) => console.log(`[${((Date.now() - began) / 1000).toFixed(1)} s] ${s}`);
const wait = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000));
const server = await served(flag('--url', ''), resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 400)));
  let [loading, last] = [0, Date.now()];
  const counts = (k) => (r) => {
    if (!/^\/(audio|music|voice)\//.test(new URL(r.url()).pathname)) return;
    loading += k;
    last = Date.now();
  };
  page.on('request', counts(1));
  page.on('requestfinished', counts(-1));
  page.on('requestfailed', counts(-1));
  await page.addInitScript(listen);
  await page.goto(`${server.url}/?fresh&debug`);
  const until = async (why, test, seconds = 300) => {
    for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(0.1)) if (await page.evaluate(test).catch(() => false)) return;
    throw new Error(`it never came: ${why}; ${JSON.stringify(await page.evaluate(state).catch(String))}`);
  };
  await until('the game', () => !!(window.game && window.world && window.cinema && window.pipeline && window.audio));
  await blind(page, true);
  await page.evaluate(async (near) => {
    const { WORLD } = await import('/src/data/tuning.ts');
    [WORLD.load, WORLD.keep] = [near, near + 1];
    window.audio.start();
  }, pageOptions(args).near);
  await ready(page);
  await stand(page, view);
  await made(page);
  await setOff(page, degrees, seconds);
  await made(page);
  await page.evaluate(async ({ what, n }) => {
    const g = window.game;
    g.overworld.hurried = (g.overworld.hurried ?? 0) + (what ? 80 : -300); // (for the scene, earlier in the night: it has to run on; a song is heard in its last part)
    if (what === 'step') (await import('/src/systems/outsideLever.ts')).setStage(g, n);
    else if (what) for (const key of ['claim', 'claim.told']) g.overworld.told.add(key);
  }, { what, n: Number(n ?? 1) });
  await wait(9); // (the land's own beds have come by then: data/playTuning.ts `AUDIO.fade`)
  for (const end = Date.now() + 60000; Date.now() < end; await wait(0.25)) if (Date.now() - last > (loading > 0 ? 8000 : 2500)) break; // (a track that is played as it comes is never done with)
  lap('the night is heard');
  await page.evaluate(async (later) => {
    const [{ claimNears }, { songNears }] = [await import('/src/systems/claim.ts'), await import('/src/systems/claimSung.ts')];
    window.heard.forget();
    let [was, scene, comes] = ['', false, false];
    const look = () => { // (what happens, as it happens)
      const { claiming, singing } = window.game.overworld;
      const near = Math.max(claimNears(window.game), songNears(window.game)) >= 0;
      if (near && !comes && !window.heardAll) window.heard.mark('it sets out');
      comes = near;
      const now = later ? (singing ? 'the song' : '') : (claiming?.stage ?? '');
      if (now !== was && !window.heardAll) {
        if (now === 'hush') window.heard.mark('the crickets stop');
        else if (now === 'song' || (later && now)) window.heard.mark('the song is due');
        else if (!now) { window.heard.mark('it is over'); window.heardAll = true; }
        was = now;
      }
      const on = window.cinema.sceneId === 'claim' && window.cinema.time > 0;
      if (on && !scene) window.heard.marks.push({ at: window.heard.now() - window.cinema.time, what: 'the scene' });
      scene ||= on;
      requestAnimationFrame(look);
    };
    look();
  }, !!what);
  await wait(before + 0.5 - (seconds ? LEAD : 0));
  if (seconds) await page.evaluate(([lead, walks]) => new Promise((done) => { // (by the game's own steps, as the film counts them)
    const key = (type) => dispatchEvent(new KeyboardEvent(type, { code: 'KeyW' }));
    const from = window.game.frame;
    key('keydown');
    const look = () => {
      const gone = (window.game.frame - from) / 60;
      if (gone >= lead) done();
      if (gone >= walks) key('keyup');
      else requestAnimationFrame(look);
    };
    look();
  }), [LEAD, seconds]);
  await page.evaluate(async ({ what, n }) => {
    const g = window.game;
    if (what) {
      const { singNow } = await import('/src/systems/claimSung.ts');
      if (!singNow(g, what === 'seal' ? n : 0, true)) throw new Error('nothing is sung here');
    } else {
      const { claimNow } = await import('/src/systems/claim.ts');
      if (!claimNow(g, true)) throw new Error('it does not come here');
    }
  }, { what, n: Number(n ?? 1) });
  const [from, at] = [await page.evaluate(() => window.game.frame), Date.now()];
  if (away >= 0) {
    await page.evaluate((s) => { window.__away = s; }, away);
    await until('the second at which he looks away', () => window.cinema.sceneId === 'claim' && window.cinema.time >= window.__away, 120);
    await page.keyboard.down('KeyE');
    await until('he has looked away', () => (window.game.overworld.claiming?.away ?? 0) >= 0, 20);
    await page.keyboard.up('KeyE');
    await page.evaluate(() => window.heard.mark('he has looked away'));
  }
  await until('the end of it', () => window.heardAll, 400);
  const kept60 = ((await page.evaluate(() => window.game.frame)) - from) / 60 / ((Date.now() - at) / 1000); // (the sound keeps real time, and the game does not where the machine has too much to do: then the one runs ahead of the other)
  lap(`the game ran at ${(kept60 * 100).toFixed(1)} % of real time${kept60 < 0.97 ? ': TOO SLOW, record it again' : ''}`);
  await wait(after + 0.5);
  const kept = await keep(page, name, { out, before, after, say: lap });
  writeFileSync(`${out}/${name}.json`, JSON.stringify(kept, null, 1));
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
