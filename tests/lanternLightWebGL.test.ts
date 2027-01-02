import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import { LANTERN_CAST, LANTERN_FRIEZE } from '../src/data/lanternLook';
import { OUT, type renderLanternLight } from './renderLanternLight';

// 2026-12-28, asked: "Make the lantern look as good as possible overall in every way", "the lantern light as well of course" (docs/LANTERN.md "The light"). What stands in the lantern's light,
// what an oil shows in it and how it ends are worked out in the world's shader alone: here they are measured as a graphics card draws them.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('the lantern throws the shadows of its own brass and of his legs, shows the procession on walls and a little of it on the ground, and runs out with no ring about it', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderLanternLight.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderLanternLight>>('fixture.renderLanternLight()');
    expect(errors).toEqual([]);

    // Its brass: a soft dark bar to either side where its tubes stand, that turns as it turns; and nowhere darker than what still comes round them.
    const [sides, ahead] = [[0, 18], [9, 27]];
    for (const i of sides) expect(r.round.asIs[i], `beside it, at ${i * 10} degrees`).toBeLessThan(0.85);
    for (const i of [6, 12, 24, 30]) expect(r.round.asIs[i], `out before it, at ${i * 10} degrees`).toBeGreaterThan(0.98);
    for (const i of ahead) expect(r.round.turned[i], 'turned a quarter, before and behind').toBeLessThan(0.85);
    for (const i of [3, 15, 21, 33]) expect(r.round.turned[i], 'and its sides are open').toBeGreaterThan(0.98);
    expect(Math.min(...r.round.asIs)).toBeGreaterThan(LANTERN_CAST.lets.bars * 0.95);
    // The font's shade under it, gone a step away; and what comes down there has a little of the oil's colour.
    expect(r.under.keeps[0]).toBeLessThan(0.8);
    expect(r.under.keeps[0]).toBeGreaterThan(0.6);
    for (let i = 1; i < r.under.at.length; i++) expect(r.under.keeps[i], `${r.under.at[i]} m out`).toBeGreaterThanOrEqual(r.under.keeps[i - 1]! - 0.005);
    expect(r.under.keeps.at(-1)).toBeGreaterThan(0.98);
    expect(r.through).toBeGreaterThan(1.05);
    expect(r.through, 'a tinge, not a stain').toBeLessThan(1.5);
    // His legs, for as long as he goes on them.
    expect(r.legs.near).toBeLessThan(0.85);
    expect(r.legs.near).toBeGreaterThan(0.6);
    expect(r.legs.far).toBeGreaterThan(0.99);
    expect(r.legs.astride).toBeCloseTo(1, 2);
    // A body beside it is never lost in a bar of its shade.
    expect(r.body).toBeGreaterThan(0.9);

    // The procession: on a wall men as tall as men, dark and drawn with lines of light, and nothing over their spears; on the ground a few faint ones; and they go.
    expect(r.march.wall.dark).toBeGreaterThan(0.08);
    expect(r.march.wall.dark).toBeLessThan(0.45);
    expect(r.march.wall.least).toBeLessThan(1 - LANTERN_FRIEZE.wall.deep * 0.75);
    expect(r.march.wall.least).toBeGreaterThan(1 - LANTERN_FRIEZE.wall.deep - 0.02);
    expect(r.march.wall.most).toBeGreaterThan(1.3);
    expect(r.march.high).toBeLessThan(0.01);
    expect(r.march.floor.dark).toBeGreaterThan(0.02);
    expect(r.march.floor.dark, 'fewer, on the ground').toBeLessThan(r.march.wall.dark);
    expect(r.march.floor.least, 'and fainter').toBeGreaterThan(r.march.wall.least);
    expect(r.march.floor.most, 'with no lines').toBeLessThan(1.02);
    expect(r.march.moves).toBeGreaterThan(0.05);
    expect(r.march.without, 'plain oil shows none').toBeLessThan(0.01);
    // Its lines are as plain on black boards as on pale plaster; and as the oil runs out they draw something else, one place in the line after another, in a sicklier light that is still no anomaly's.
    expect(r.march.lines.pale).toBeGreaterThan(0.05);
    expect(r.march.lines.black / r.march.lines.pale).toBeGreaterThan(0.6);
    expect(r.march.lines.black / r.march.lines.pale).toBeLessThan(2);
    expect(r.march.turned.half).toBeGreaterThan(0.05);
    expect(r.march.turned.half).toBeLessThan(r.march.turned.all * 0.85);
    expect(r.march.hue.men, 'gold').toBeGreaterThan(20);
    expect(r.march.hue.men).toBeLessThan(55);
    expect(r.march.hue.things).toBeGreaterThan(r.march.hue.men + 15);
    expect(r.march.hue.things, 'short of the green of what is not of this world, by the breadth palette.test.ts keeps').toBeLessThan(153 - 36);

    // Its end (2026-12-29, the author: "there shouldn't be a ring"): from the flame outward the ground only ever grows darker, and the farther out the more gently, so that there is neither a line
    // nor the edge of a disc anywhere; a little is left where the oil's work ends, and nothing a quarter of the way farther on.
    for (const [oil, fades] of Object.entries(r.fades)) {
      const falls = fades.slice(1).map((v, i) => (fades[i]! - v) / (OUT[i + 1]! - OUT[i]!));
      for (let i = 0; i < falls.length; i++) {
        expect(falls[i], `${oil}: no brighter at ${OUT[i + 1]} of its reach than nearer in`).toBeGreaterThan(-0.02);
        if (i > 0) expect(falls[i], `${oil}: nor of a sudden darker there`).toBeLessThan(falls[i - 1]! + 0.02);
      }
      expect(fades[OUT.indexOf(1)], `${oil}: at the end of its work`).toBeGreaterThan(0.012);
      expect(fades[OUT.indexOf(1)], oil).toBeLessThan(0.12);
      expect(fades.at(-1), `${oil}: past the end of its light`).toBeLessThan(0.002);
    }

    // Over a cold sky: warmer than the two lights added, and as bright.
    expect(r.over.laid).toBeGreaterThan(r.over.sum * 1.05);
    expect(r.over.bright).toBeGreaterThan(0.97);
    expect(r.over.bright).toBeLessThan(1.03);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
