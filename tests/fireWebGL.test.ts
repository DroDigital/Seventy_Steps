import { existsSync } from 'node:fs';
import { chromium, type Page } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import { BODY_FROM, flameColour } from '../src/render/flameRamp';
import type { renderFire, renderFlow } from './renderFire';

// 2026-12-23, the fires' shaders in WebGL: what glows is a flame's own, and so keeps its colours in every realm (render/shaders/post.ts reads the mark). As surfaceRoughnessWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

/** Asks `ask` of the fixture in a browser's page, and holds it to no error there. */
async function drawn(ask: (page: Page, errors: string[]) => Promise<void>): Promise<void> {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderFire.ts', name: 'fixture', formats: ['iife'] } },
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
    await ask(page, errors);
  } finally {
    await browser.close();
  }
}

it.skipIf(!chrome && !process.env.CI)('a brazier flows from picture to picture, an hour into the game as in its first second', async () => { // (2026-12-25: by then each picture was as unlike the last as any two of its loop)
  await drawn(async (page, errors) => {
    for (const from of [1, 3600]) {
      const r = await page.evaluate<Awaited<ReturnType<typeof renderFlow>>>(`fixture.renderFlow(${from})`);
      expect(errors).toEqual([]);
      expect(r.apart, 'it moves').toBeGreaterThan(2);
      expect(r.next, `${from} s on: from one picture to the next`).toBeLessThan(0.3 * r.apart);
      expect(r.most, `${from} s on: at its quickest`).toBeLessThan(0.45 * r.apart);
    }
  });
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)

it.skipIf(!chrome && !process.env.CI)('coals glow as their fire does, red and orange (or its own hue) between dark crusts, the fire on them stands whole, and so does the ground a flask sets alight', async () => {
  await drawn(async (page, errors) => {
    const r = await page.evaluate<Awaited<ReturnType<typeof renderFire>>>('fixture.renderFire()');
    expect(errors).toEqual([]);
    const share = (d: { marked: unknown[]; plain: unknown[] }): number => d.marked.length / Math.max(1, d.marked.length + d.plain.length);
    // the coals: a good part of them aglow, and what is not is crust, not half a glow left to be graded with the stones (it came out maroon)
    expect(r.coals.marked.length + r.coals.plain.length).toBeGreaterThan(2000);
    expect(share(r.coals)).toBeGreaterThan(0.3);
    expect(share(r.coals)).toBeLessThan(0.85);
    for (const [red, green, blue] of r.coals.marked) {
      expect(red).toBeGreaterThan(1.4 * green);
      expect(green).toBeGreaterThanOrEqual(blue - 0.02);
    }
    for (const [red] of r.coals.plain) expect(red).toBeLessThan(1.7 * flameColour('warm', BODY_FROM)[0]); // (written proof against the grade, that much brighter)
    expect(share(r.blue)).toBeGreaterThan(0.3);
    for (const [red, green, blue] of r.blue.marked) expect(blue).toBeGreaterThan(Math.max(red, green));
    expect(r.fire.marked.length).toBeGreaterThan(1500);
    // a fire before a pale sky: each pixel is the fire's or the sky's. (Its thin edge was laid over the sky, and red over blue is magenta: an anomaly's hue, and shown in an anomaly's pink.)
    expect(r.sky.plain, 'neither the one nor the other').toEqual([]);
    expect(r.sky.marked.length).toBeGreaterThan(1500);
    for (const [red, green, blue] of r.sky.marked) expect(red > green && green >= blue - 0.02, `${[red, green, blue].map((v) => v.toFixed(2))}`).toBe(true);
    // the ground a flask burnt: a sheet of fire, then its cracks, then soot
    for (const [red, green, blue] of r.alight.marked) expect(red > 1.1 * green && green > 1.1 * blue, `${[red, green, blue]}`).toBe(true);
    for (const [red, green, blue] of r.cooling.marked) expect(red).toBeGreaterThan(1.4 * Math.max(green, blue));
    expect(share(r.alight)).toBeGreaterThan(0.4);
    expect(share(r.cooling)).toBeGreaterThan(0.03);
    expect(share(r.cooling)).toBeLessThan(0.5 * share(r.alight));
    expect(r.black.marked).toEqual([]);
    expect(r.black.plain.length).toBeGreaterThan(1000);
  });
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
