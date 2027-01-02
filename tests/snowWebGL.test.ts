import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderSnow } from './renderSnow';

// 2026-12-23: the snow is a shader of its own within the world's, short where a ground is nothing else (render/shaders/snow.ts). As fireWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('snow is white until it is trodden, a print is seen in it by the light, and nothing changes but where it lies', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderSnow.ts', name: 'fixture', formats: ['iife'] } },
  });
  const result = Array.isArray(bundle) ? bundle[0] : bundle;
  if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addScriptTag({ content: result.output[0].code });
    const r = await page.evaluate<ReturnType<typeof renderSnow>>('fixture.renderSnow()');
    expect(errors).toEqual([]);
    expect(r.linked).toEqual([]);
    expect(r.alone, 'snow alone: none of what the other grounds ask').toBe(true);
    expect(r.mixed, 'beside rock: the whole of it').toBe(true);
    expect(r.whole).toBeGreaterThan(0.25);
    expect(r.whole).toBeLessThan(0.95);
    expect(r.still, 'half a metre from the print').toBeLessThan(0.012);
    expect(r.changed, 'in it').toBeGreaterThan(0.04);
    expect(r.dark, 'its shaded side').toBeLessThan(0.8);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
