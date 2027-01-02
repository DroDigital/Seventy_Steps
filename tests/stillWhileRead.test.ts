import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { Still } from './renderStill';

// A still picture of a creature is drawn in the small page its file holds while its own pictures are read, and again when they are (render/beastStage.ts). What a page makes of it has to hold for both.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.runIf(chrome || process.env.CI)('a creature that stands still on a page is there while its pictures are read, and one not met yet has none sent for', { timeout: 120_000 }, async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false', __FIGURE_ASSETS__: '[]', __APP_VERSION__: '"test"' }, publicDir: false,
    build: { write: false, lib: { entry: 'tests/renderStill.ts', name: 'fixture', formats: ['iife'] } },
  });
  const result = Array.isArray(bundle) ? bundle[0] : bundle;
  if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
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
    const seen = (): Promise<Still> => page.evaluate<Still>('fixture.seen()');
    const there = (what: string): Promise<void> => expect.poll(async () => (await seen()).there, { timeout: 45_000, message: what }).toBeGreaterThan(0.05);

    await page.evaluate("fixture.show('unmet')");
    await there('the shape of one not met yet');
    await page.waitForTimeout(300);
    expect((await seen()).shades, 'nothing of it is seen but its shape').toBe(1);
    expect(asked, 'so none of its pictures is sent for').toBe(0);

    await page.evaluate("fixture.show('gore')");
    await there('what a cut leaves, before its pictures are there');
    await expect.poll(() => asked, { timeout: 20_000, message: 'which are sent for' }).toBeGreaterThan(0);
    const before = (await seen()).shades;
    give();
    await expect.poll(async () => (await seen()).shades, { timeout: 45_000, message: 'then it wears them' }).toBeGreaterThan(before * 1.1);
  } finally {
    await browser.close();
  }
});
