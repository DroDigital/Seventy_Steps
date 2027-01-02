import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { Still } from './renderStill';

// A still picture of a creature is drawn in the small page its file holds while its own pictures are read, and again when they are (render/beastStage.ts). What a page makes of it has to hold for both.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.runIf(chrome || process.env.CI)('a creature that stands still is there while its pictures are read, and a dark one is no more than its shape', { timeout: 120_000 }, async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false', __FIGURE_ASSETS__: '[]', __APP_VERSION__: '"test"' }, publicDir: false,
    build: { write: false, lib: { entry: 'tests/renderStill.ts', name: 'fixture', formats: ['iife'] } },
  });
  const result = Array.isArray(bundle) ? bundle[0] : bundle;
  if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const name of ['unmet', 'gore']) {
      const page = await browser.newPage();
      let asked = 0;
      let give = (): void => undefined;
      const given = new Promise<void>((then) => (give = then));
      await page.route('http://page.test/**', async (r) => {
        const file = `public${new URL(r.request().url()).pathname}`;
        if (!existsSync(file) || !file.includes('/creatures/')) return r.fulfill({ contentType: 'text/html', body: '<!doctype html><body>' });
        if (file.includes('/textures/')) {
          asked++;
          await given; // (they are long in coming)
        }
        return r.fulfill({ path: file });
      });
      await page.goto('http://page.test/');
      await page.addScriptTag({ content: result.output[0].code });
      await page.evaluate(`fixture.show('${name}')`);
      const seen = (): Promise<Still> => page.evaluate<Still>('fixture.seen()');
      await expect.poll(async () => (await seen()).there, { timeout: 60_000, message: `${name}: it is there before its pictures are` }).toBeGreaterThan(0.05);
      await expect.poll(() => asked, { timeout: 20_000, message: `${name}: which are asked for, and awaited` }).toBeGreaterThan(0);
      await page.waitForTimeout(300);
      const before = await seen();
      if (name === 'unmet') expect(before.shades, 'nothing of it is seen but its shape').toBe(1);
      give();
      if (name === 'unmet') {
        await page.waitForTimeout(1500);
        expect((await seen()).shades, 'nor afterwards').toBe(1);
      } else await expect.poll(async () => (await seen()).shades, { timeout: 60_000, message: 'then it wears its own' }).toBeGreaterThan(before.shades);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
