import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { Shaded } from './renderShaded';

// 2026-12-28: a pool, blood, a footprint, a wheel's track and the water took the whole of the lantern's light wherever they lay, and the prints and tracks the whole of the moon's: behind a pillar or
// under a wall they were lit where the ground about them was dark, and the water mirrored lamps that stood behind a wall. A body in a pillar's shadow was lit at its foot from below, by a floor as dark as itself. As spatWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('neither what lies on the ground nor the foot of a body on it takes a light that something hides from it', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderShaded.ts', name: 'fixture', formats: ['iife'] } },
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
    const shaded = await page.evaluate<Shaded>('fixture.renderShaded()');
    expect(errors).toEqual([]);
    expect(Object.keys(shaded)).toEqual(['pool', 'dust', 'blood', 'print', 'beast', 'track', 'water', 'body']);
    for (const [what, by] of Object.entries(shaded)) for (const [light, { gives, through }] of Object.entries(by)) {
      expect(gives, `${what}: lit by the ${light}`).toBeGreaterThan(0.5);
      expect(Math.abs(through), `${what}: the share of the ${light}'s light that comes through what hides it`).toBeLessThan(0.02); // (1 for the lantern on all that lies there and .05 on the foot of a body, 1 for the moon on prints and tracks, .2 for a lamp in the water before)
    }
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
