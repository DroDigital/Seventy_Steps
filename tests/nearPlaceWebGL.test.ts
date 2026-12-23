import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderNearPlace } from './renderNearPlace';

// 2026-12-23: every patch of the ground within ten metres of the eye was one flat block of colour on a Mac, following the player about (1.9.9). Where on its
// patch a pixel lies was handed on by packUnorm2x16 and unpackUnorm2x16, and there the second gives nothing, so each pixel took its patch's first
// corner for its own place. As nearReliefWebGL.test.ts, whose wall is one grey all over: it could not have told.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find(p => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('shows each point of a wall where the flat wall has it, on a card that cannot unpack sixteen-bit shares too, in WebGL', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderNearPlace.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderNearPlace>>('fixture.renderNearPlace()');
    expect(errors).toEqual([]);
    for (const [card, v] of Object.entries(r)) {
      expect(v.patches, card).toBeGreaterThan(20);
      expect(v.wall, card).toBeGreaterThan(30_000);
      expect(v.field / v.wall, card).toBeGreaterThan(0.99); // (the field draws it, not the flat face)
      expect(v.right / v.wall, card).toBeGreaterThan(0.98); // (a pixel right on the line between two texels may show either)
    }
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
