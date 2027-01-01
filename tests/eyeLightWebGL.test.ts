import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderEyeLight } from './renderEyeLight';

// 2027-01-01, the light of eyes in the mist, in WebGL (docs/EYES.md): eyes before the open sky were hidden by all the mist there was as far as it, and none of their light was scattered. As haloWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

const CASES = {
  clear: { metres: 18, mist: 0 },
  sky: { metres: 18, mist: 0.07 },
  wall: { metres: 18, mist: 0.07, wall: 19 },
  hidden: { metres: 18, mist: 0.07, wall: 14 },
  thick: { metres: 18, mist: 0.16 },
  drowned: { metres: 24, mist: 0.9 },
  far: { metres: 40, mist: 0.07 },
  graded: { metres: 6, mist: 0.04, quantize: true },
};

it.skipIf(!chrome && !process.env.CI)("an eye's light is dimmed by the mist before it and by none behind it, scatters in it, and is hidden by what stands before it", async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderEyeLight.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderEyeLight>>(`fixture.renderEyeLight(${JSON.stringify(CASES)})`);
    expect(errors).toEqual([]);
    if (process.env.SHOW) console.log(JSON.stringify(r));
    const red = (name: string): number => r[name]!.eye[0]!;
    expect(red('clear')).toBeGreaterThan(0.6);
    expect(red('wall'), 'the same before a wall and before the sky').toBeCloseTo(red('sky'), 1);
    expect(red('sky')).toBeGreaterThan(0.35); // (it comes through a mist that leaves four tenths of a light)
    expect(r.hidden!.all, 'seen through a wall').toBeLessThan(0.05);
    expect(r.thick!.near, 'the glow about it in the mist').toBeGreaterThan(2 * r.clear!.near + 0.004);
    for (const [more, less] of [['clear', 'sky'], ['sky', 'thick'], ['thick', 'drowned'], ['sky', 'far']] as const) expect(red(more), `${more} over ${less}`).toBeGreaterThan(red(less));
    expect(r.drowned!.all, 'a mist one cannot see through').toBeLessThan(0.3);
    const [gr, gg, gb] = r.graded!.eye as [number, number, number];
    expect(gr, 'its colour kept through the realm\'s few').toBeGreaterThan(0.4);
    expect(Math.max(gg, gb)).toBeLessThan(0.75 * gr);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
