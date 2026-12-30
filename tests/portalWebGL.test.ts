import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderPortal } from './renderPortal';

// 2026-12-24, the gates' veils and the two skies made anew with them, in WebGL. As haloWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('a veil fills its frame and no more, wakes, shows the land beyond, and still does as one steps in, when its rim blazes; the glass roof and the pipe draw whole', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderPortal.ts', name: 'fixture', formats: ['iife'] } },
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
    const { veil, sky } = await page.evaluate<ReturnType<typeof renderPortal>>('fixture.renderPortal()');
    expect(errors).toEqual([]);
    const sum = (c: readonly number[]): number => c[0]! + c[1]! + c[2]!;
    for (const [name, v] of Object.entries(veil)) {
      expect(v.bad, name).toBe(0);
      expect(sum(v.middle), `${name}: lit within the frame`).toBeGreaterThan(0.1);
      expect(sum(v.outside), `${name}: nothing past the stone's edge`).toBe(0);
    }
    expect(sum(veil.awake.middle)).toBeGreaterThan(sum(veil.asleep.middle));
    // 2026-12-29, asked: "the portals should still have the cool lookthrough effect and your bright starburst covers the cool effect" (until then the middle was to blaze here)
    for (const name of ['seen', 'flare'] as const) {
      const [r, g, b] = veil[name].middle;
      expect(g, `${name}: the land beyond, seen through it`).toBeGreaterThan(Math.max(r, b) * 1.3);
    }
    expect(sum(veil.flare.middle), 'stepping in lays no light over the land').toBeLessThan(sum(veil.seen.middle) * 1.25);
    expect(sum(veil.flare.middle), 'nor takes any from it').toBeGreaterThan(sum(veil.seen.middle) * 0.9);
    expect(sum(veil.flare.rim), 'it is the rim that blazes').toBeGreaterThan(sum(veil.seen.rim) * 1.2);
    for (const [name, s] of Object.entries(sky)) expect(s.bad, name).toBe(0);
    for (const name of ['lattice', 'staff'] as const) { // each lays its light and its lines over the bare dark
      expect(sky[name].mean, name).toBeGreaterThan(sky.bare.mean * 1.1);
      expect(sky[name].rough, name).toBeGreaterThan(sky.bare.rough * 2);
    }
  } finally {
    await browser.close();
  }
}, 120000);
