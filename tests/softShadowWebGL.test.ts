import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderSoftShadow } from './renderSoftShadow';

// 2026-12-28: how the light behind a thing was found (six looks over a disc as wide as a hall's great window calls for, turned from pixel to pixel) missed most of what is thin: the shadow of a
// chair's leg, or the investigator's own, was off by a third of the light and lay as sand, above all at the very feet it should seat. Held here against the share of the flame a bar truly covers.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('the shadow of a thin thing in a broad light is whole, and its edge as soft and as smooth as that light makes it', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderSoftShadow.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderSoftShadow>>('fixture.renderSoftShadow()');
    expect(errors).toEqual([]);
    for (const [name, bar] of Object.entries(r)) {
      expect(bar.seen, `${name}: pixels to judge by`).toBeGreaterThan(2000);
      expect(bar.off, `${name}: how far its shadow is from the truth`).toBeLessThan(0.045); // (.36, .35, .22 and .03 before)
      expect(bar.most, `${name}: the same in the worst hundredth`).toBeLessThan(0.13);
      expect(bar.grain, `${name}: how far a pixel stands out from those about it`).toBeLessThan(0.05); // (.21, .32, .21 and .03 before)
    }
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
