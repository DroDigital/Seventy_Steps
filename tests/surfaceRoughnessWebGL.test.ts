import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderRoughness } from './renderRoughness';

// Ubuntu CI provides Chrome. Other installations can point CHROME_BIN at their browser.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find(p => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('varies only lit highlights and keeps smooth finishes unchanged in WebGL', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderRoughness.ts', name: 'fixture', formats: ['iife'] } },
  });
  const result = Array.isArray(bundle) ? bundle[0] : bundle;
  if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    await page.addScriptTag({ content: result.output[0].code });
    const deltas = await page.evaluate<ReturnType<typeof renderRoughness>>('fixture.renderRoughness()');
    expect(errors).toEqual([]);
    const { ambient, moon, lantern, lamp, dry, wet, smooth } = deltas;
    expect(ambient).toEqual({ wood: 0, metal: 0, stone: 0, cloth: 0 });
    expect(smooth).toEqual({ rail: 0, glass: 0, water: 0, parquet: 0 });
    for (const [light, change] of Object.entries({ moon, lantern, lamp })) expect(change, light).toBeGreaterThan(0);
    for (const [kind, change] of Object.entries(wet)) expect(change, kind).toBeGreaterThan(0);
    expect(dry.wood).toBeGreaterThan(0);
    expect(dry.metal).toBeGreaterThan(0);
    expect(dry.stone).toBe(0);
    expect(dry.cloth).toBe(0);
    expect(Math.max(...Object.values(dry), ...Object.values(wet))).toBeLessThanOrEqual(8);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
