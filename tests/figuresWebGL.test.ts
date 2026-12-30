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
    const { shares, flame, units } = await page.evaluate((m) => (globalThis as unknown as { fixture: { renderFigures: typeof renderFigures } }).fixture.renderFigures(m), model);
    expect(errors).toEqual([]);
    for (const [what, share] of Object.entries(shares)) expect(share, what).toBeGreaterThan(0.1);
    // 2026-12-23: he is lit from where his flame is (shaders/playerShade.ts): each side of him the brighter for having it there, and neither ever black
    expect(flame.left[1], 'his left, his flame at his left').toBeGreaterThan(flame.right[1] * 1.15);
    expect(flame.right[0], 'his right, his flame at his right').toBeGreaterThan(flame.left[0] * 1.15);
    expect(Math.min(...flame.left, ...flame.right)).toBeGreaterThan(8);
    expect(units, 'textures read by one material: WebGL2 promises sixteen').toBeLessThanOrEqual(16);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
