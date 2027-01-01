import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import { ABOUT, OUT, type renderGrounded } from './renderGrounded';

// 2026-12-27, asked: "The absence of contact shadows across numerous areas causes many assets, walls, props, etc. to appear detached". Every light's map held a point some centimetres off its own
// surface and was drawn of blocks, not of things, so a line of light ran under whatever stood there; the lamps but for three threw no shadow, and the dark of a corner was one part in a hundred.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('a thing is seated on its ground: its shadow begins at its foot in every light and turns as it turns, the light from all round thins toward it, bare ground is as it was, grass stays grass, and what shines of itself is left alone', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderGrounded.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderGrounded>>('fixture.renderGrounded()');
    expect(errors).toEqual([]);
    expect(r.disc, 'moon disc outdoors, at the sill, inside a sealed room and back outside').toEqual([0, 0.5, 1, 0]);
    for (const [light, most] of [['moon', 0.6], ['lantern', 0.16], ['lamp', 0.16]] as const) { // (the moon leaves what the lit mist gives)
      const out = r.shadow[light];
      expect(out[0], `the ${light}'s shadow at the stone's very foot`).toBeLessThan(out.at(-1)! + 0.01);
      for (const [i, kept] of out.entries()) expect(kept, `the ${light}'s shadow, ${OUT[i]} m out`).toBeLessThan(most);
      expect(r.beside[light], `beside the ${light}'s shadow`).toBeGreaterThan(0.97);
    }
    for (let i = 1; i < r.hollow.length; i++) expect(r.hollow[i], `the light from all round, ${ABOUT[i]} m out`).toBeGreaterThanOrEqual(r.hollow[i - 1]! - 0.01);
    expect(r.hollow[0]).toBeLessThan(0.75);
    expect(r.hollow.at(-1)).toBeGreaterThan(0.97);
    expect(r.bare, 'ground on which nothing stands').toBeLessThan(0.03);
    expect(r.lone, 'steps far off, a few pixels high: no dark dashes along them').toBeLessThan(5);
    for (const [light, { now, before }] of Object.entries(r.turned)) { // (what turns, swings or bobs of itself cast nothing, 2026-12-27: a statue's arm, a censer, a hanged thing)
      expect(now, `the ${light}'s shadow of a thing that has turned`).toBeLessThan(0.6);
      expect(before, `where the ${light} would have had it as it was built`).toBeGreaterThan(0.95);
    }
    // (2026-12-28: what the lamps' map left in place of an attribute it was not given, the moon's read as a motion, and drew every still wall and stone at two thirds of its size about its mesh's middle)
    expect(r.still, "the moon's shadow of a still post that a lamp has met").toBeLessThan(0.6);
    // (2026-12-28: taken for stone, the wall of mist before a horror lost half its light in a deep doorway, and with it the look of a thing one walks into)
    expect(r.door.stone, 'stone in a doorway, a hand from the jamb').toBeLessThan(0.9);
    expect(r.door.mist, "a horror's wall of mist there").toBeGreaterThan(0.98);
    expect(r.door.pane, 'a lit pane there').toBeGreaterThan(0.98);
    expect(r.warned.floor, "the floor at the pillar's very foot").toBeLessThan(0.9);
    expect(r.warned.mark, 'the mark of a coming blow there').toBeGreaterThan(0.98); // (it has to be read under the body that strikes)
    // (2026-12-28: taken for stone, a stand of grass kept .74 of its light and .90 of its blades' contrast: a grey smudge)
    expect(r.grass.seen, 'pixels of grass to judge by').toBeGreaterThan(2000);
    expect(r.grass.leaves, 'the light the blades keep').toBeGreaterThan(0.94);
    expect(r.grass.relief, 'how far the blades still stand out from one another').toBeGreaterThan(0.97);
    expect(r.grass.ground, 'the ground among them, darker for them').toBeLessThan(0.8);
    expect(r.grass.lit, 'the light the blades keep on the way from the lantern').toBeGreaterThan(0.97); // (.70 while they threw their shadows on one another)
    expect(r.grass.under, 'the ground among them, in their shadow').toBeLessThan(0.9);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
