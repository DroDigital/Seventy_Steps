import { existsSync } from 'node:fs';
import { chromium, type Page } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { drawLamplight, Shown } from './renderShowcase';

const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

// 2026-12-25: the menus draw the figures' skins in a light of their own (render/showcase.ts) from the text the world's shader has for them. Tried together with the creatures' models, whose
// blend asks for a uniform more, that did not compile: on the pause page the axe and the lantern hung in the air, and nobody held them.
async function onPage(run: (page: Page) => Promise<void>): Promise<void> {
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
      return existsSync(file) && /\/(people|lantern)\//.test(file) ? r.fulfill({ path: file }) : r.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
    });
    await page.goto('http://page.test/');
    await page.addScriptTag({ content: result.output[0].code });
    await run(page);
    expect(errors).toEqual([]);
  } finally {
    await browser.close();
  }
}

it.skipIf(!chrome && !process.env.CI)('the menus show the investigator, the companion and the people whole, and what they carry', { timeout: 120_000 }, () => onPage(async (page) => {
  const shown = await page.evaluate<Record<string, Shown | null>>('fixture.drawShowcase(160)');
  for (const [name, s] of Object.entries(shown)) {
    expect(s, `${name} can be shown`).not.toBeNull();
    expect(s!.whole, `${name}: the share of its picture`).toBeGreaterThan(0.02); // (an axe is a slim thing)
    if (!['axe', 'vial', 'oil'].includes(name)) expect(s!.middle, `${name}: the body is there`).toBeGreaterThan(0.8);
  }
}));

// 2026-12-28: he stands there with his lantern to the reader. It hung behind his coat before, and what it burned lit nothing.
it.skipIf(!chrome && !process.env.CI)('his lantern lights him on a page and glows on it, and neither when it is hooded; by itself it burns each oil in its colour and lets its hood down', { timeout: 120_000 }, () => onPage(async (page) => {
  const { lit, hooded, oils, shut } = await page.evaluate<Awaited<ReturnType<typeof drawLamplight>>>('fixture.drawLamplight(320)');
  expect(lit.coat[0], 'the coat beside it, lit').toBeGreaterThan(hooded.coat[0] * 1.12);
  expect(lit.coat[1], 'and warm').toBeGreaterThan(hooded.coat[1] * 1.15);
  expect(lit.page, 'its haze on the empty page').toBeGreaterThan(0.01);
  expect(hooded.page, 'and none past the hood').toBe(0);
  const [petrol, dothur] = [oils.petrol!, oils.dothur!];
  expect(petrol[2], 'petrol: pale, and cold in the glass').toBeGreaterThan(petrol[0] * 0.8);
  expect(dothur[0], 'Dothur\'s: red').toBeGreaterThan(dothur[2] * 1.8);
  expect(shut[0], 'the globe with its flame').toBeGreaterThan(shut[1] * 1.6);
}));
