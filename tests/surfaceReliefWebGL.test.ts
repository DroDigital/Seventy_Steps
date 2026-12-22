import { existsSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import type { renderRelief } from './renderRelief';

// 2026-12-20, surface relief (docs/SURFACE_MAPS.md §8, V4): the world shader in WebGL, the relief on and off. As surfaceRoughnessWebGL.test.ts.
const SIZE_READ = 384 * 384 * 0.3; // (the fixture's pixels the bound reads: most of the frame)
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find(p => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('faces each relief toward its light, changes nothing switched off, keeps every light\'s mean, draws a hollow where its face lies and shades beside a crest in WebGL', async () => {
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
    // switched off, a material with a layer draws as one without, by the parallax of before; switched on, no uv is moved, a layer or none
    // (2026-12-21: iron and runes on the stone's pattern have none), and what never had a parallax draws as it did
    expect(r.switched.offVsNoLayer).toBe(0);
    expect(r.switched.parallax).toBeGreaterThan(0.1);
    expect(r.switched.noLayerOnVsFlat).toBe(0);
    expect(r.switched.flatOnVsOff).toBe(0);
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
    // 2026-12-21: no parallax (the near field sinks the face itself, nearReliefWebGL.test.ts): a hollow's floor is drawn where the face lies,
    // seen aslant (every mark where it lies flat); the parallax moved it toward the eye by its depth, four and a half pixels here
    expect(r.slant.matched).toBeGreaterThan(40);
    const shifts = [...r.slant.shifts].sort((a, b) => a - b);
    expect(Math.abs(shifts[Math.floor(shifts.length / 2)])).toBeLessThanOrEqual(1);
    expect(r.slant.parallax).toBeGreaterThan(3);
    // and the floor just past a stud lies in its shadow on the side away from a low moon (a quarter of its light gone at least, in the shadow's
    // soft end), hardly on the side toward it
    expect(r.shadow.studs).toBeGreaterThanOrEqual(10);
    expect(r.shadow.away).toBeLessThan(-0.25 * r.shadow.floor);
    expect(Math.abs(r.shadow.toward)).toBeLessThan(0.08 * r.shadow.floor);
    // 2026-12-21, the review: no pixel the relief lights takes more than a face turned full to the light would (an 8-bit pixel to within 2)
    expect(r.bound.read).toBeGreaterThan(SIZE_READ);
    expect(r.bound.over).toBe(0);
    expect(r.bound.most).toBeLessThanOrEqual(1.03);
    // and in a drowned hall's damp the pits' floors stand full of water, a mirror whole (alpha 0.92), the floor about them no wetter than the
    // damp alone makes it
    expect(r.water.pits).toBeGreaterThan(80);
    expect(r.water.floor).toBeLessThanOrEqual(0.92 * 255 + 1);
    expect(r.water.floorPlain - r.water.floor).toBeGreaterThan(2);
    expect(Math.abs(r.water.between - r.water.betweenPlain)).toBeLessThan(0.5);
    // where the ground drinks it (turf, litter, sand: data/surfaceRelief.ts pool), the same pits hold none
    expect(Math.abs(r.water.floorDrunk - r.water.floorPlain)).toBeLessThan(0.5);
    // two grounds meeting at an even share each keep about half of it, though one's form lies 0.35 higher than the other's
    expect(r.even.read).toBeGreaterThan(SIZE_READ);
    expect(Math.abs(r.even.share - 0.5)).toBeLessThan(0.06);
    // 2026-12-21, the review's second look (Codex): a lamp kept from the floor (its glass facing away) moves none of the moon's shadows, to the
    // bit (weighed by its distance and colour alone, it moved 8,774 pixels), though it lights the floor once its glass is turned to it
    expect(r.hidden.behind).toBe(0);
    expect(r.hidden.shining).toBeGreaterThan(SIZE_READ);
    // and where a ridge keeps the moon from the plateau, it keeps the moon's glint from it too (without the key light's share it shone there,
    // 178 of 255), while the glint shows where the moon reaches
    expect(r.glint.dark).toBeGreaterThan(2000);
    expect(r.glint.darkMost).toBeLessThanOrEqual(1);
    expect(r.glint.openMost).toBeGreaterThan(100);
  } finally {
    await browser.close();
  }
}, 600_000); // (compiled on the CPU, as nearReliefWebGL.test.ts says: 30 to 78 s on CI)
