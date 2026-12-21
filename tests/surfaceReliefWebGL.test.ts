import { existsSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import type { renderRelief } from './renderRelief';

// 2026-12-20, surface relief (docs/SURFACE_MAPS.md §8, V4): the world shader in WebGL, the relief on and off. As surfaceRoughnessWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find(p => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('faces each relief toward its light, changes nothing switched off, keeps every light\'s mean, sinks a hollow and shades beside a crest in WebGL', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderRelief.ts', name: 'fixture', formats: ['iife'] } },
  });
  const result = Array.isArray(bundle) ? bundle[0] : bundle;
  if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    await page.addScriptTag({ content: result.output[0].code });
    const r = await page.evaluate<ReturnType<typeof renderRelief>>('fixture.renderRelief()');
    if (process.env.RELIEF_OUT) writeFileSync(process.env.RELIEF_OUT, JSON.stringify(r, null, 1)); // (the numbers, for docs/SURFACE_MAPS.md)
    expect(errors).toEqual([]);
    // a raised stud is brighter on the side toward the lantern: on a floor, a wall, and the ground's turned copies wherever they fall
    for (const [where, o] of [['floor', r.orientation.floor], ['wall', r.orientation.wall], ...r.orientation.turned.map((o, i) => [`turned ${i}`, o] as const)] as const) {
      expect(o.studs, where).toBeGreaterThan(80);
      expect(o.right / o.studs, where).toBeGreaterThanOrEqual(where.startsWith('turned') ? 0.95 : 1);
    }
    // switched off, a material with a layer draws as one without; switched on, one without draws as it did
    expect(r.switched.offVsNoLayer).toBe(0);
    expect(r.switched.noLayerOnVsOff).toBe(0);
    expect(r.switched.on).toBeGreaterThan(0.1);
    // the sky's light alone: only the cavity, never below its floor (an 8-bit pixel of 24 or more reads a ratio to within 0.04)
    expect(r.sky.least).toBeGreaterThanOrEqual(SURFACE_RELIEF.kinds.cobble!.floor - 0.04);
    expect(r.sky.most).toBeLessThanOrEqual(1.15);
    // the sky's light alone takes no relief but the cavity's; the moon, the lantern and a lamp take the slopes (2026-12-21: the moon too) and
    // keep their mean to within two 255ths (a slope turned from a light is dark in it, not darker than dark: what Lambert's law clips)
    expect(r.light.ambient.changed).toBe(0);
    for (const light of ['moon', 'lantern', 'lamp'] as const) {
      expect(Math.abs(r.light[light].mean), light).toBeLessThanOrEqual(2);
      expect(r.light[light].changed, light).toBeGreaterThan(0.1);
    }
    // 2026-12-21, the parallax: a hollow's floor is seen where the eye's ray meets it, moved toward the eye by its depth at a slant of 1 to 1
    expect(r.parallax.matched).toBeGreaterThan(40);
    const shifts = [...r.parallax.shifts].sort((a, b) => a - b);
    expect(shifts.filter((d) => d > 0).length / shifts.length).toBeGreaterThanOrEqual(0.95);
    const median = shifts[Math.floor(shifts.length / 2)];
    expect(median).toBeGreaterThan(r.parallax.expected * 0.6);
    expect(median).toBeLessThan(r.parallax.expected * 1.4);
    // and the floor just past a stud lies in its shadow on the side away from a low moon (a quarter of its light gone at least, in the shadow's
    // soft end), hardly on the side toward it
    expect(r.shadow.studs).toBeGreaterThanOrEqual(10);
    expect(r.shadow.away).toBeLessThan(-0.25 * r.shadow.floor);
    expect(Math.abs(r.shadow.toward)).toBeLessThan(0.08 * r.shadow.floor);
  } finally {
    await browser.close();
  }
}, 120_000);
