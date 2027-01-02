import { existsSync } from 'node:fs';
import { chromium, type Page } from 'playwright-core';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { V3 } from '../src/core/geom';
import { CLOCK } from '../src/data/tuning';
import { cloudThrough } from '../src/render/moonOut';
import { moonDir } from '../src/render/nightFx';
import type * as Fixture from './renderMoonAir';

// 2026-12-31, asked: "the volumetric light abruptly disappearing when traversing the area", and "harsh shadows from the moon, even when the moon is obscured by clouds".
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

describe.skipIf(!chrome && !process.env.CI)('the moon in the air', () => {
  let page: Page;
  const errors: string[] = [];
  beforeAll(async () => {
    const bundle = await build({
      configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
      build: { write: false, lib: { entry: 'tests/renderMoonAir.ts', name: 'fixture', formats: ['iife'] } },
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

  it("a window's beam is there from before it, from within it and on the way in, whichever way the window looks", async () => {
    for (const into of [[0, 1], [0, -1], [1, 0], [0.6, 0.8]] as [number, number][]) {
      // from five metres beside it to its very middle, the window always in sight
      const looks = Array.from({ length: 21 }, (_, k): { eye: V3; to: V3 } => {
        const [side, on] = [5 * (1 - k / 20), 4];
        return { eye: { x: into[0] * on - into[1] * (side + 0.3 * on), y: 1.5, z: into[1] * on + into[0] * (side + 0.3 * on) }, to: { x: 0, y: 2.4, z: 0 } };
      });
      const seen = await page.evaluate<number[], [[number, number], typeof looks]>((a) => (globalThis as unknown as { fixture: typeof Fixture }).fixture.renderBeam(...a), [into, looks]);
      expect(errors).toEqual([]);
      expect(Math.min(...seen), `into ${into}: ${seen.map((v) => v.toFixed(3))}`).toBeGreaterThan(0.01);
      expect(seen[20], 'in the midst of it there is no less of it than beside it').toBeGreaterThan(seen[0]!);
      for (let k = 1; k < seen.length; k++) expect(Math.abs(seen[k]! - seen[k - 1]!), `into ${into}, a quarter of a metre on, ${k}`).toBeLessThan(0.35 * Math.max(...seen));
    }
  }, 600_000);

  it('the moon the land goes by is the moon one sees: the same cloud before her on the CPU as in the sky', async () => {
    const sights: Fixture.Seen[] = Array.from({ length: 60 }, (_, i) => ({ at: [i * 91 - 2000, i * 53] as const, to: moonDir((i % 12) / 12), cover: [0.15, 0.3, 0.5, 0.7, 1][i % 5]!, over: i % 5 === 4 ? 0.8 : 0, time: 40 + (i * CLOCK.night) / 17 }));
    const drawn = await page.evaluate<number[], Fixture.Seen[]>((a) => (globalThis as unknown as { fixture: typeof Fixture }).fixture.renderClouds(a), sights);
    expect(errors).toEqual([]);
    expect(drawn.filter((v) => v < 0.3).length, 'some of them hide her').toBeGreaterThan(8);
    expect(drawn.filter((v) => v > 0.9).length, 'and some do not').toBeGreaterThan(8);
    sights.forEach((s, i) => expect(cloudThrough(s.at[0], s.at[1], s.to, s.cover, s.over, s.time), JSON.stringify(s)).toBeCloseTo(drawn[i]!, 1));
  }, 600_000);
});
