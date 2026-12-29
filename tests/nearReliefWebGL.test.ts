import { existsSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderNear } from './renderNear';

// 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): the near field in the world shader, in WebGL. As surfaceReliefWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find(p => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('notches a wall\'s corner at its joints, opens no hole, and is gone when the wall moves or the relief is off, in WebGL', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderNear.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderNear>>('fixture.renderNear()');
    if (process.env.NEAR_OUT) writeFileSync(process.env.NEAR_OUT, JSON.stringify(r, null, 1)); // (the numbers, for docs/SURFACE_MAPS.md)
    expect(errors).toEqual([]);
    // the corner's edge against the sky: one straight line without the field; with it, cut back at each groove by about its depth, and nowhere
    // standing out past the plain wall (the faces only sink)
    const { rows, expected } = r.notched;
    expect(rows.length).toBeGreaterThan(150);
    const line = rows[0].plain;
    expect(rows.every((x) => Math.abs(x.plain - line) <= 1)).toBe(true);
    const back = rows.map((x) => x.plain - x.cut);
    expect(Math.min(...back)).toBeGreaterThanOrEqual(-1);
    const deep = back.filter((d) => d >= expected * 0.5).length / back.length;
    const level = back.filter((d) => Math.abs(d) <= 1).length / back.length;
    expect(deep).toBeGreaterThan(0.15); // (the grooves are 10 of every 32 texels: 0.31 of the rows, less what the grid's filter rounds off)
    expect(deep).toBeLessThan(0.45);
    expect(level).toBeGreaterThan(0.35);
    expect(Math.max(...back)).toBeLessThanOrEqual(expected + 2);
    expect(r.notched.stats.patches).toBeGreaterThan(0);
    // told that the points stand further apart, the shader reads the form as much coarser, and the edge is smoother for it (3.7 pixels of spread to 2.9)
    const mean = (list: number[]): number => list.reduce((a, b) => a + b, 0) / list.length;
    const spread = (list: number[]): number => Math.sqrt(mean(list.map((x) => (x - mean(list)) ** 2)));
    expect(spread(r.coarse)).toBeLessThan(spread(back) * 0.9);
    // from every side, across the field's rim and up close: nothing seen through the wall
    for (const v of r.holes) {
      expect(v.patches, v.name).toBeGreaterThan(0);
      expect(v.seen, v.name).toBe(0);
    }
    // turned after it was cut, past the cone it was cut for: nothing seen through at the cone's edge; and the cone takes far less than all about the eye
    expect(r.turned.cone).toBeGreaterThan(40);
    expect(r.turned.cone).toBeLessThan(89);
    for (const v of r.turned.views) {
      expect(v.wall).toBeGreaterThan(20000);
      expect(v.seen).toBe(0);
    }
    expect(r.turned.coned).toBeLessThan(r.turned.all * 0.8);
    // cut from behind a one-sided face (its patches left out) and walked round before it, not cut again: its flat face drawn, nothing seen
    // through; one of two sides has its patches from there too, and its flat face stays cut away under them
    expect(r.walked.patches).toBeGreaterThan(0);
    expect(r.walked.wall).toBeGreaterThan(100_000);
    expect(r.walked.seen).toBe(0);
    expect(r.twoSided.patches).toBeGreaterThan(r.walked.patches);
    expect(r.twoSided.seen).toBe(0);
    expect(r.twoSided.underneath).toBeGreaterThan(50_000);
    // a failing mind's warp moves the patches with the flat wall they stand in for: nothing seen through, though the wall itself is moved by thousands of pixels
    for (const [i, v] of r.warped.entries()) {
      expect(r.flatWarp[i]).toBeGreaterThan(1000);
      expect(v.seen).toBe(0);
    }
    // a material in a list of one (as the streamed meshes' are) and a mesh mirrored by its matrix are notched like the plain one
    expect(r.listed.patches).toBeGreaterThan(0);
    expect(r.listed.notches).toBe(r.listed.of);
    expect(r.mirrored.patches).toBeGreaterThan(0);
    expect(r.mirrored.notches).toBeGreaterThan(0.15);
    expect(r.mirrored.notches).toBeLessThan(0.45);
    // a panel close before a pane, or before a wall out of step with it: none of what is behind it seen through its joints, as it is of a
    // thing the field cannot be told of
    expect(r.behind.map((v) => v.meshes)).toEqual([1, 1, 2]); // (the pane is told of and never drawn by the field)
    for (const v of r.behind) {
      expect(v.patches).toBeGreaterThan(0);
      expect(v.shown).toBeGreaterThan(20_000);
      expect(v.flat).toBe(0);
    }
    expect(r.behind[0].seen).toBeGreaterThan(5000);
    expect(r.behind.slice(1).map((v) => v.seen)).toEqual([0, 0]);
    // a trunk that sways: carried by the wind (a blast, a failing mind's warp) with the flat trunk it stands in for, and notched all the same
    for (const v of r.blown) {
      expect(v.patches, v.name).toBeGreaterThan(0);
      expect(v.rows, v.name).toBeGreaterThan(100);
      expect(v.blown, v.name).toBeGreaterThan(40);
      expect(v.apart, v.name).toBeLessThanOrEqual(1);
      expect(v.back, v.name).toBeLessThanOrEqual(v.deep + 2);
      expect(v.notched, v.name).toBeGreaterThan(0.1);
    }
    // 2026-12-29: a face with slivers in it goes where the flat one does. Each patch's place on its face was worked out in the shader by a
    // division by the face's area: a triangle a hundredth of a millimetre wide was thrown metres into the sky, another way each frame
    expect(Math.min(...r.widths)).toBeGreaterThan(0.001);
    expect(Math.max(...r.widths)).toBeLessThan(0.1);
    for (const v of r.slivers) {
      expect(v.patches, v.name).toBeGreaterThan(48);
      expect(v.stray, v.name).toBe(0);
      expect(v.seen, v.name).toBe(0);
    }
    // drawn for a mirror's eye the wall is flat and whole, to the bit, and the picture after it is notched as before
    expect(r.aside).toEqual({ vsFlat: 0, after: 0 });
    // and no program reads more textures than every graphics card allows
    expect(r.textures.some((p) => p.name.endsWith(':lit'))).toBe(true);
    for (const p of r.textures) expect(p.count, p.name).toBeLessThanOrEqual(16);
    // moved after it was cut, the wall is drawn whole and flat at once, to the bit; the relief switched off, the field is gone at the next frame
    expect(r.moved.cut).toBeGreaterThan(100);
    expect(r.moved.movedVsFlat).toBe(0);
    expect(r.moved.offVsPlain).toBe(0);
  } finally {
    await browser.close();
  }
// Nearly all of its time is the software renderer compiling the world shader on the CPU, once for each of the eight pipelines the fixture draws
// with (68 s alone, 75 to 111 s among CI's other tests): on a slow runner it passed 180 s and failed by the clock, not the code (2026-12-22). The
// limit is there to end a hang, not to time the machine.
}, 600_000);
