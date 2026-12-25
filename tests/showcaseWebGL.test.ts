import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { Shown } from './renderShowcase';

const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

// 2026-12-25: the menus draw the figures' skins in a light of their own (render/showcase.ts) from the text the world's shader has for them. Tried together with the creatures' models, whose
// blend asks for a uniform more, that did not compile: on the pause page the axe and the lantern hung in the air, and nobody held them.
it.skipIf(!chrome && !process.env.CI)('the menus show the investigator, the companion and the people whole, and what they carry', { timeout: 120_000 }, async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false', __FIGURE_ASSETS__: '[]' }, publicDir: false,
    build: { write: false, lib: { entry: 'tests/renderShowcase.ts', name: 'fixture', formats: ['iife'] } },
  });
  const result = Array.isArray(bundle) ? bundle[0] : bundle;
  if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error' || /original figure|[Rr]ebake|[Rr]ebuild/.test(m.text())) errors.push(m.text().slice(0, 600)); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('http://page.test/**', (r) => {
      const file = `public${new URL(r.request().url()).pathname}`;
      return existsSync(file) && file.includes('/people/') ? r.fulfill({ path: file }) : r.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
    });
    await page.goto('http://page.test/');
    await page.addScriptTag({ content: result.output[0].code });
    const shown = await page.evaluate<Record<string, Shown | null>>('fixture.drawShowcase(160)');
    expect(errors).toEqual([]);
    for (const [name, s] of Object.entries(shown)) {
      expect(s, `${name} can be shown`).not.toBeNull();
      expect(s!.whole, `${name}: the share of its picture`).toBeGreaterThan(0.02); // (an axe is a slim thing)
      if (!['axe', 'vial', 'oil'].includes(name)) expect(s!.middle, `${name}: the body is there`).toBeGreaterThan(0.8);
    }
  } finally {
    await browser.close();
  }
});
