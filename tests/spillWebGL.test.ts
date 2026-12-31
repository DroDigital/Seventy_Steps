import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderSpill } from './renderSpill';

// 2026-12-23: the bloom was laid over the picture outright, whatever stood there. Snow, marble and sand in the lantern's light are brighter than its threshold over half the picture, so the
// pool bloomed over itself and was one flat white disc (the realm's palest colour: lemon on the Cloud Summit). As haloWebGL.test.ts, through the game's own pipeline.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('the lantern\'s pool on pale ground keeps the ground\'s form, brighter than the moonlit ground and under white, and a lamp in the dark its glow', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderSpill.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderSpill>>('fixture.renderSpill()');
    expect(errors).toEqual([]);
    const mean = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0) / l.length;
    const form = (l: readonly number[]): number => { const m = mean(l); return mean(l.filter((v) => v > m)) - mean(l.filter((v) => v <= m)); }; // (how far the ground's light stripes stand over its dark ones)
    expect(Math.max(...r.heart), 'burnt out').toBeLessThan(0.99);
    expect(form(r.heart), 'the ground\'s own form in the light').toBeGreaterThan(0.6 * form(r.toned));
    expect(mean(r.heart)).toBeGreaterThan(r.moonlit + 0.1); // (and it is still a pool of light)
    expect(mean(r.heart)).toBeGreaterThan(mean(r.toned) - 0.005); // (never dimmer than the light itself)
    expect(r.glow[0], 'the lamp\'s glow in the dark').toBeGreaterThan(2 * r.dark);
    expect(r.glow[0]).toBeGreaterThan(r.glow[1]!);
    expect(r.glow[1]).toBeGreaterThan(r.dark);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
