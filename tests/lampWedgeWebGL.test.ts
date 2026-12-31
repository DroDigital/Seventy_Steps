import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import { LAMP_SHAFT } from '../src/data/mistLight';
import type { renderLampWedge, Sight } from './renderLampWedge';

// 2026-12-31: the glow of a street lamp in the mist was a round ball, whoever stood in it. What stands before the lamp now throws a wedge of dark through it, by the lamp's own shadow map.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('a lamp\'s glow is dark behind what stands before the lamp, and whole on its other sides and before that', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderLampWedge.ts', name: 'fixture', formats: ['iife'] } },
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
    const sights: Sight[] = [
      { from: [3, 0, -12], to: [0, 0, 1], length: 24 }, // past the lamp, three metres off, on the side where something stands
      { from: [-3, 0, -12], to: [0, 0, 1], length: 24 }, // and on the other
      { from: [1, 0, -12], to: [0, 0, 1], length: 24 }, // between the lamp and that
      { from: [3, 0, -12], to: [0, 0, 1], length: 5 }, // and one that ends at a wall before it comes there
    ];
    const ask = (stands: number | null): Promise<number[]> => page.evaluate<number[], [Sight[], number | null]>((a) => (globalThis as unknown as { fixture: { renderLampWedge: typeof renderLampWedge } }).fixture.renderLampWedge(...a), [sights, stands]);
    const [behind, other, before, short] = await ask(1.5);
    expect(errors).toEqual([]);
    expect(behind!).toBeLessThan(0.5);
    expect(behind!).toBeGreaterThanOrEqual(LAMP_SHAFT.floor - 1e-3); // (never black: the mist about it lights it still)
    expect(other!).toBeCloseTo(1, 3);
    expect(before!).toBeGreaterThan(0.8);
    expect(short!).toBeCloseTo(1, 3);
    for (const v of await ask(null)) expect(v).toBeCloseTo(1, 3);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
