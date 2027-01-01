import { existsSync } from 'node:fs';
import { chromium, type Page } from 'playwright-core';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { V3 } from '../src/core/geom';
import { MOON_KEY } from '../src/data/moonlight';
import type { Asked, renderOpenLand, Told } from './renderOpenLand';

// 2026-12-31: the open land had one light, the same in a lane as on a plain, from a moon no hill stood before, and nothing in it moved. Asked here of the maps themselves, as the game draws and reads them.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));
const [HILL, LANE, CROWN] = [{ x: 0, z: -40, high: 9, broad: 14 }, { x: 24, z: 0, half: 1.8, high: 7 }, { x: -24, z: 0, high: 6 }]; // (renderOpenLand.ts's, which may not be loaded where there is no page)
const deg = Math.PI / 180;
/** The moon over the plain's -z edge, `up` degrees high: what stands throws its shadow toward +z. */
const moon = (up: number): V3 => ({ x: 0, y: Math.sin(up * deg), z: -Math.cos(up * deg) });
const flat = (x: number, z: number, y = 0): Asked => ({ p: { x, y, z }, n: { x: 0, y: 1, z: 0 } });

describe.skipIf(!chrome && !process.env.CI)('the open land under its moon', () => {
  let page: Page;
  const errors: string[] = [];
  beforeAll(async () => {
    const bundle = await build({
      configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
      build: { write: false, lib: { entry: 'tests/renderOpenLand.ts', name: 'fixture', formats: ['iife'] } },
    });
    const result = Array.isArray(bundle) ? bundle[0] : bundle;
    if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
    const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    page = await browser.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addScriptTag({ content: result.output[0].code });
  }, 600_000);
  afterAll(async () => { await page?.context().browser()?.close(); });
  const ask = async (points: Asked[], up: number = MOON_KEY.height[1], cover = 0, time = 0): Promise<Told[]> => {
    const told = await page.evaluate<Told[], [Asked[], V3, number, number]>((a) => (globalThis as unknown as { fixture: { renderOpenLand: typeof renderOpenLand } }).fixture.renderOpenLand(...a), [points, moon(up), cover, time]);
    expect(errors).toEqual([]);
    return told;
  };

  it('is darker in a lane, under a crown and close by a wall than on the plain, and a roof has the sky over it', async () => {
    const [plain, lane, above, by, under, top] = await ask([flat(0, 20), flat(LANE.x, 0), flat(LANE.x, 0, 20), flat(LANE.x + LANE.half + 1.6, 0), flat(CROWN.x, 0), flat(LANE.x + LANE.half + 0.5, 0, LANE.high)]);
    expect(plain!.sky).toBeGreaterThan(0.95);
    expect(lane!.sky).toBeLessThan(0.45);
    expect(above!.sky, 'and a point high over the lane sees all of it').toBeGreaterThan(0.97);
    expect(by!.sky).toBeLessThan(0.8);
    expect(by!.sky).toBeGreaterThan(lane!.sky);
    expect(under!.sky).toBeLessThan(0.75);
    expect(top!.sky).toBeGreaterThan(0.95);
  }, 600_000);

  it('lies in the shadow of its own hills, far out over the plain while the moon is low, and never shades itself', async () => {
    const behind = [4, 12, 20, 60].map((m) => flat(HILL.x, HILL.z + HILL.broad + m)); // from its foot, away from the moon
    const toward: Asked = { p: { x: HILL.x, y: HILL.high / 2, z: HILL.z - HILL.broad / 2 }, n: { x: 0, y: 0.841, z: -0.541 } };
    const plain = Array.from({ length: 60 }, (_, i) => flat(-60 + (i % 10) * 4, 20 + Math.floor(i / 10) * 5));
    const all = await ask([...behind, toward, ...plain], MOON_KEY.height[1]);
    const reach = HILL.high / Math.tan(MOON_KEY.height[1] * deg) - HILL.broad; // metres past its foot
    expect(reach).toBeGreaterThan(8);
    expect(all[0]!.moon).toBeLessThan(0.1);
    expect(all[3]!.moon).toBeGreaterThan(0.95);
    expect(all[4]!.moon).toBeGreaterThan(0.9);
    for (const [i, t] of all.slice(5).entries()) expect(t.moon, `the plain at ${JSON.stringify(plain[i]!.p)}`).toBeGreaterThan(0.97);
    const low = await ask(behind, MOON_KEY.height[0]);
    expect(low[2]!.moon, 'and lower, the shadow is longer').toBeLessThan(0.1);
  }, 600_000);

  it('has the shadows of clouds drift over it, soft, and none under a clear sky', async () => {
    const field = Array.from({ length: 900 }, (_, i) => flat(-220 + (i % 30) * 15, -220 + Math.floor(i / 30) * 15));
    const clear = await ask(field, MOON_KEY.height[1], 0, 0);
    expect(Math.min(...clear.map((t) => t.cloud))).toBe(1);
    const [now, soon, later] = [await ask(field, MOON_KEY.height[1], 0.45, 335), await ask(field, MOON_KEY.height[1], 0.45, 335.1), await ask(field, MOON_KEY.height[1], 0.45, 365)]; // (as a bank comes before her)
    for (const t of [now, later]) expect(t[15 * 30 + 15]!.light, 'where one stands the lights are what they are').toBeCloseTo(1, 1);
    expect(Math.min(...now.map((t) => t.light), ...later.map((t) => t.light)), 'a hidden moon still lights the land').toBeGreaterThan(0.45);
    const of = (t: Told[]): number[] => t.map((v) => v.cloud);
    expect(Math.min(...of(now), ...of(later)), 'some of it in shadow').toBeLessThan(0.5);
    expect(Math.max(...of(now)), 'and some not').toBeGreaterThan(0.8);
    expect(Math.max(...of(now).map((v, i) => Math.abs(v - of(soon)[i]!))), 'a tenth of a second moves it a little').toBeLessThan(0.15);
    expect(Math.max(...of(now).map((v, i) => Math.abs(v - of(later)[i]!))), 'half a minute, wholly').toBeGreaterThan(0.4);
  }, 600_000);
});
