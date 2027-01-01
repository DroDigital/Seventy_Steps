import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderGlow } from './renderGlow';

// 2026-12-23: a ball of the matter that shines of itself was drawn as a disc of one colour (every face of it as bright as the next), so the fungi's caps, the eggs of the spawning
// pools and some three thousand such things in 150 makings hung in the dark like chips of paper. As fireWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('what shines of itself has a body, and a glyph and a lit window keep their light', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderGlow.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderGlow>>('fixture.renderGlow()');
    expect(errors).toEqual([]);
    expect(r.ball.middle, 'as bright where it is looked into as it was').toBeGreaterThan(0.95 * r.wall);
    expect(r.ball.rim, 'and thin at its rim').toBeLessThan(0.68 * r.ball.middle);
    expect(r.ball.rim, 'but alight').toBeGreaterThan(0.35 * r.ball.middle);
    expect(r.ball.under).toBeLessThan(0.68 * r.ball.middle);
    expect(r.floor, 'a glyph on the floor').toBeGreaterThan(0.88 * r.wall);
    expect(r.aslant, 'a glyph on a wall, seen along it').toBeGreaterThan(0.5 * r.wall);
    expect(r.paneAslant, 'a lit window').toBeCloseTo(r.pane, 1);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
