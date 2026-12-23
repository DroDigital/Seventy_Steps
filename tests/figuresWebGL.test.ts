import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderFigures } from './renderFigures';

// Ubuntu CI provides Chrome. Other installations can point CHROME_BIN at their browser.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

// 2026-12-23: the mounts patch the world shader's text, and once its near relief had given it a second `main` they patched the wrong one: nothing he drives compiled, and none of it was drawn.
it.skipIf(!chrome && !process.env.CI)('draws the investigator with every weapon, near and far, and everything he drives', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderFigures.ts', name: 'fixture', formats: ['iife'] } },
  });
  const result = Array.isArray(bundle) ? bundle[0] : bundle;
  if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 600)); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addScriptTag({ content: result.output[0].code });
    const bytes = readFileSync('public/people/investigator.s7m');
    let raw = '';
    for (let i = 0; i < bytes.length; i += 0x8000) raw += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const model = btoa(raw);
    const shares = await page.evaluate((m) => (globalThis as unknown as { fixture: { renderFigures: typeof renderFigures } }).fixture.renderFigures(m), model);
    expect(errors).toEqual([]);
    for (const [what, share] of Object.entries(shares)) expect(share, what).toBeGreaterThan(0.1);
  } finally {
    await browser.close();
  }
}, 60_000);
