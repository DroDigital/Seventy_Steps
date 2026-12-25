import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { Paced, Subject } from './renderPace';

// 2026-12-25, what moves the quicker the further on it is, in WebGL: drawn at `time * pace`, it was another picture every frame once a game had run a while (render/pacedClock.ts). As fireWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)("a gate waking and stepped into, a blow's mark filling and a ghost horse's fire move an hour into the game as in its first second, the light in a running pool is whole, and the foam at a boat's stem runs on", async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'true' }, // (as the demo's: no picture of the land beyond is asked for)
    build: { write: false, lib: { entry: 'tests/renderPace.ts', name: 'fixture', formats: ['iife'] } },
  });
  const result = Array.isArray(bundle) ? bundle[0] : bundle;
  if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addScriptTag({ content: result.output[0].code });
    const film = (subject: Subject, from: number): Promise<Paced> => page.evaluate<Paced>(`fixture.renderPace('${subject}', ${from})`);
    for (const subject of ['waking', 'entering', 'mark', 'ghost'] as const) {
      const first = await film(subject, 1);
      expect(first.next, `${subject}: it moves`).toBeGreaterThan(0.01);
      for (const from of [900, 3600]) {
        const late = await film(subject, from);
        expect(late.next, `${subject}, ${from} s on: from one picture to the next`).toBeLessThan(1.25 * first.next);
        expect(late.most, `${subject}, ${from} s on: at its quickest`).toBeLessThan(1.4 * first.most);
      }
    }
    // the foam at a boat's stem runs aft for good: carried by the time over cells whose hash ran out of digits, it all but stood still three hours in
    const foam = await film('bow', 1);
    for (const from of [3600, 3 * 3600]) expect((await film('bow', from)).next, `the foam at a boat's stem, ${from} s on: from one picture to the next`).toBeGreaterThan(0.7 * foam.next);
    // the light in a channel that runs, slack at its banks: each point of it was carried along at its own pace by the time, and a quarter of an hour in it was torn into lines
    const channel = (time: number): Promise<number> => page.evaluate<number>(`fixture.renderChannel(${time})`);
    const smooth = Math.max(await channel(1), await channel(5), await channel(9));
    expect(smooth, 'it is lit unevenly').toBeGreaterThan(0.05);
    for (const time of [900, 3600]) expect(await channel(time), `a channel of slime, ${time} s on: from one row of the picture to the next`).toBeLessThan(2 * smooth);
    expect(errors).toEqual([]);
  } finally {
    await browser.close();
  }
}, 120_000);
