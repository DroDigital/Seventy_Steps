import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import { OWN_MARK } from '../src/render/shaders/common';
import type { renderSpat } from './renderSpat';

// 2026-12-28: the venom, ichor and slime a blow leaves lying shone by themselves, a flat pale round each, and so did the round a lamp guards in the Haunter's fight: on a floor as dark as
// the horrors' are now they lay there like sheets of paper. As fireWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('what lies on a dark floor is no sheet of paper: a pool is seen by its edge, a lamp\'s round by the floor in it', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderSpat.ts', name: 'fixture', formats: ['iife'] } },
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
    const { FLOOR, BRIGHT, pool, both, mark, soot, round, alpha } = await page.evaluate<ReturnType<typeof renderSpat> & { FLOOR: number; BRIGHT: number }>('({ ...fixture.renderSpat(), FLOOR: fixture.FLOOR, BRIGHT: fixture.BRIGHT })');
    expect(errors).toEqual([]);
    expect(pool.middle, 'wet, and darker than its floor').toBeLessThan(0.6 * FLOOR);
    expect(pool.middle, 'but no hole in it').toBeGreaterThan(0.1 * FLOOR);
    expect(pool.dust).toBeLessThan(0.6 * FLOOR);
    expect(pool.edge, 'seen by its edge, where no lamp burns').toBeGreaterThan(2 * pool.middle);
    expect(pool.soaked, 'the ground about it is wet with it').toBeLessThan(0.75 * FLOOR);
    expect(pool.underLamp, 'lit by what burns over it').toBeGreaterThan(1.5 * pool.middle);
    expect(pool.gleam, 'which gleams in it').toBeGreaterThan(2 * pool.underLamp);
    for (const [what, seen] of Object.entries({ 'beyond a pool': pool.beyond, 'where one has dried': pool.spent, 'beyond a round': round.beyond })) expect(Math.abs(seen / FLOOR - 1), what).toBeLessThan(0.03);
    for (const [what, floor] of Object.entries({ 'a smaller one spilt over a wider': both.smallOver, 'a wider over a smaller': both.wideOver })) expect(floor / BRIGHT, `${what}: no hole in either (what shines there is its edge)`).toBeLessThan(0.2);
    expect(mark.alone).toBeGreaterThan(2 * FLOOR);
    expect(mark.own, 'and says that it is its own light: nothing that stands on it darkens it').toBeCloseTo(1 + OWN_MARK, 2);
    expect(mark.overPool / mark.alone, 'the mark of a coming blow lies over what is spilled there').toBeGreaterThan(0.95);
    expect(soot, 'ground that has burnt is black').toBeLessThan(0.7 * FLOOR);
    expect(mark.overSoot / mark.alone, 'and the mark lies over that').toBeGreaterThan(0.95);
    expect(round.within, "a round lifts the floor it lies on").toBeGreaterThan(1.3 * FLOOR);
    expect(round.within).toBeLessThan(1.7 * FLOOR);
    expect(round.hem, 'and is seen to end').toBeGreaterThan(1.25 * round.within);
    expect(round.onBlack, 'a shadow in it stays one').toBeLessThan(0.1 * FLOOR);
    for (const a of alpha) expect(a, 'the marks of what lies there are kept').toBeCloseTo(1, 2);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
