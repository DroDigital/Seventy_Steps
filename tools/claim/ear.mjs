/**
 * The running game opened to be listened to (tools/claim_hear.mjs, tools/court_hear.mjs): served from the files as they are now, nothing of it drawn, so that a machine without a graphics card keeps up with it, its sound
 * begun without a hand on the page, and whatever goes to the loudspeakers written down (tools/heard.mjs). Needs Playwright (`PLAYWRIGHT_MODULE`).
 */

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listen } from '../heard.mjs';
import { blind, pageOptions } from '../shot_page.mjs';
import { served } from './places.mjs';

export const wait = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000));

/** `args`: the tool's own (`--url`, `--near`, `--quick`). */
export async function ear(args) {
  const began = Date.now();
  const lap = (s) => console.log(`[${((Date.now() - began) / 1000).toFixed(1)} s] ${s}`);
  const server = await served(args.includes('--url') ? args[args.indexOf('--url') + 1] : '', resolve(dirname(fileURLToPath(import.meta.url)), '../..'));
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
  const close = async () => {
    await browser.close();
    await server.close();
  };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 400)));
    page.on('crash', () => { // (nothing more is heard from it: whoever waits for it would wait for ever)
      console.log('the page is gone: the machine has run out of memory');
      process.exit(1);
    });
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
    /** Waits for something in the page; where it does not come, says how the game stands. */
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
    return {
      page, lap, until, close,
      /** The sounds of where he stands are there: nothing has been fetched for a while. */
      async fetched() {
        await wait(9); // (the land's own beds have come by then: data/playTuning.ts `AUDIO.fade`)
        for (const end = Date.now() + 60000; Date.now() < end; await wait(0.25)) if (Date.now() - last > (loading > 0 ? 8000 : 2500)) break; // (a track that is played as it comes is never done with)
      },
      /** From now on: how much of real time the game keeps. The sound keeps real time, and the game does not where the machine has too much to do: then the one runs ahead of the other. */
      async paced() {
        const [from, at] = [await page.evaluate(() => window.game.frame), Date.now()];
        return async () => {
          const kept = ((await page.evaluate(() => window.game.frame)) - from) / 60 / ((Date.now() - at) / 1000);
          lap(`the game ran at ${(kept * 100).toFixed(1)} % of real time${kept < 0.97 ? ': TOO SLOW, record it again' : ''}`);
        };
      },
    };
  } catch (e) {
    await close();
    throw e;
  }
}

/** In the page: where the game stands. */
const state = () => {
  const { game: g, cinema } = window;
  const { pos } = g.ecs.c.transform.get(g.player.id);
  const { claiming, singing, region } = g.overworld;
  const fights = [...g.ecs.c.fight.values()].map((f) => [f.id, f.engaged, f.phase, f.frames]);
  return { frame: g.frame, at: [pos.x, pos.z].map(Math.round), region, claiming, singing, fights, scene: [cinema.sceneId, cinema.time], cutscene: g.cutscene, sheltered: g.sheltered, peace: g.player.peace, marks: window.heard?.marks };
};
