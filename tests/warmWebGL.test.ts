import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';

// 2026-12-25, the review: under a monument's moon a torch's light was graded cold with the moon's on every wall but a white one, for the moon's part was taken out of the lamps' without the wall's own colour. As fireWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)("a torch's light keeps its warmth beside a monument's moon, whether a wall's colour is in its picture or painted on it", async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderWarm.ts', name: 'fixture', formats: ['iife'] } },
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
    const wall = (drawn: number, painted: number, moon: boolean): Promise<number[]> => page.evaluate<number[]>(`fixture.renderWarm(${drawn}, ${painted}, ${moon})`);
    const alone = await wall(1, 0.45, false);
    expect(alone[0]! - alone[2]!, 'the torch alone is warm').toBeGreaterThan(20);
    for (const share of [0.6, 0.45]) {
      const [drawn, painted] = [await wall(share, 1, true), await wall(1, share, true)];
      for (const c of [0, 1, 2]) expect(Math.abs(painted[c]! - drawn[c]!), `a wall of ${share}: painted ${painted.join(' ')}, in its picture ${drawn.join(' ')}`).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
