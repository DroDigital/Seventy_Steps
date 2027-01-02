import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { gradedGlow, renderHalo } from './renderHalo';

// 2026-12-23, a lamp's glow in WebGL: a halo is a flat disc, and what stood within its glow was cut by it in a hard line (a lighthouse's gallery, seen from under it). As fireWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('a halo is whole on the wall its lamp hangs on, thins over what stands in its glow with no line across it, and is hidden by what stands before it', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderHalo.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderHalo>>('fixture.renderHalo()');
    expect(errors).toEqual([]);
    const steepest = (l: number[]): number => Math.max(...l.slice(1).map((v, i) => Math.abs(v - l[i]!)));
    const peak = Math.max(...r.alone);
    expect(peak).toBeGreaterThan(0.8);
    for (const [i, v] of r.wall.entries()) expect(v).toBeCloseTo(r.alone[i]!, 2); // (whole on the wall behind it)
    expect(Math.max(...r.before)).toBeLessThan(0.002); // (none of it through what is before it)
    expect(steepest(r.slope), 'a line across the roof').toBeLessThan(1.25 * steepest(r.alone));
    expect(Math.max(...r.slope)).toBeGreaterThan(0.3 * peak); // (and it is not gone from it)
    const [from, to] = [34, 45]; // the slab's near face (0.02 m to a pixel about the origin, and it is 0.85 m nearer): the ball ends all but a hand's breadth before it
    expect(Math.max(...r.slab.slice(from, to))).toBeLessThan(0.1 * Math.max(...r.alone.slice(from, to)));
    const g = await page.evaluate<ReturnType<typeof gradedGlow>>('fixture.gradedGlow()');
    const warm = (c: number[]): number => c[1]! / c[0]!; // (how much green to its red: 0.72 in the lamp itself; a realm's red may take some of it, and never add any)
    for (const on of ['wall', 'person'] as const) expect(warm(g[on]), `on a ${on}: ${g[on].map((v) => v.toFixed(2)).join(' ')}`).toBeLessThan(warm(g.lamp) + 0.03);
    expect(warm(g.person)).toBeGreaterThan(0.35); // (and it is the lamp's colour still)
    expect(errors).toEqual([]);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
