import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderRain } from './renderRain';

// 2026-12-31 (docs/RAIN.md): the rain and its puddles as the graphics card has them. As surfaceReliefWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('stands water where the game says it stands, rings it while it rains, and lets no drop through a roof', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderRain.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderRain>>('fixture.renderRain()');
    if (process.env.RAIN_OUT) console.log(JSON.stringify(r, null, 1));
    expect(errors).toEqual([]);
    expect(r.error).toBe(0);
    // the water the shaders draw stands where the boots splash and the drops leap (world/puddles.ts): to a hundredth of the ground's form
    for (const l of r.level) expect(l.off).toBeLessThan(0.01);
    // a part of level paving in a hard rain, and not most of it; none on a slope, on what drinks it, or in the dry
    expect(r.level[0].under).toBeGreaterThan(0.08);
    expect(r.level[0].under).toBeLessThan(0.45);
    expect([r.slope, r.drunk, r.dry]).toEqual([0, 0, 0]);
    // rings while it falls and no longer; here and there, never the whole face at once; and roughness where they are too small to be drawn
    expect(r.rings.none).toEqual({ most: 0, touched: 0, rough: 0 });
    expect(r.rings.rain.most).toBeGreaterThan(0.1);
    expect(r.rings.rain.touched).toBeGreaterThan(0.03);
    expect(r.rings.rain.touched).toBeLessThan(0.6);
    expect(r.rings.far.most).toBe(0);
    expect(r.rings.far.rough).toBeGreaterThan(0.005);
    // a floor whose stones stand each by itself: a pool on it is one sheet, over their edges as over their tops; a wall's or a roof's slant is none
    expect(r.stones.top).toBeGreaterThan(0.9);
    expect(r.stones.edge).toBeGreaterThan(0.9);
    expect(r.stones.dry).toBeLessThan(0.05);
    expect(r.stones.wall).toBeLessThan(0.05);
    // a puddle mirrors the mist that is over it, lamp and all, as an eye at the water would see it along the same way
    expect(r.mist.most).toBeGreaterThan(r.mist.least * 2);
    expect(r.mist.least).toBeGreaterThan(0.005);
    expect(r.mist.off).toBeLessThan(0.1);
    expect(r.mist.worst).toBeLessThan(0.35);
    // the rain: either side of the picture under the open sky, more of it in a thunderstorm, none in the dry...
    expect(r.open.laid).toBe(1);
    expect(r.open.left).toBeGreaterThan(0.01);
    expect(r.open.right).toBeGreaterThan(0.01);
    expect(r.storm.right).toBeGreaterThan(r.open.right * 1.2);
    expect(r.dryAir).toMatchObject({ left: 0, right: 0, laid: 0 });
    // ...it leaps up where it lands...
    expect(r.open.low).toBeGreaterThan(0);
    // ...and hardly a drop is left on the side a roof stands over (what is seen there falls before it, or drips from its edge)
    expect(r.roofed.left).toBeLessThan(r.open.left * 0.35);
    expect(r.roofed.right).toBeGreaterThan(r.open.right * 0.6);
  } finally {
    await browser.close();
  }
}, 120_000);
