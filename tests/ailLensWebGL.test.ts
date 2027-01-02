import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderAilLens } from './renderAilLens';

// 2027-01-02 (docs/AFFLICTION_LOOKS.md §4): what lies on the investigator's lens, as the graphics card has it. As rainWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('lays ice, blood, bile and fire round the picture and never on its middle, and nothing while he is whole', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderAilLens.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderAilLens>>('fixture.renderAilLens()');
    if (process.env.LENS_OUT) console.log(JSON.stringify(r, null, 1));
    expect(errors).toEqual([]);
    expect(r.error).toBe(0);
    expect(r.samplers, 'the post pass is at the most a card must give').toBeLessThanOrEqual(r.most);
    expect(r.none, 'nobody is ill in his body: nothing is drawn').toBe(0);
    for (const [name, l] of Object.entries(r.lies)) {
      expect(l.middle, `${name}: the middle`).toBe(0);
      expect(l.alpha, `${name}: what the picture says of each place`).toBe(true);
    }
    for (const kind of ['frost', 'bleed', 'poison', 'burn']) {
      const at = [0.05, 0.3, 0.6, 1].map((n) => r.lies[`${kind} ${n}`]!);
      expect(at[0]!.much, `${kind}: next to nothing at the first`).toBeLessThan(at[3]!.much * 0.08);
      for (const i of [1, 2, 3]) expect(at[i]!.all, `${kind} grows`).toBeGreaterThan(at[i - 1]!.all);
      expect(at[3]!.all, `${kind} is seen`).toBeGreaterThan(0.02);
      expect(r.lies[`${kind} washed`]!.all, `${kind}: a dose has it off`).toBeLessThan(0.005);
    }
    for (const kind of ['bleed', 'poison']) expect(r.lies[`${kind} 1`]!.frame, `${kind}: no frame`).toBeLessThan(0.8);
    const [red, green, blue] = r.lies['bleed 1']!.mean;
    expect(red).toBeGreaterThan(green * 2);
    expect(red).toBeGreaterThan(blue * 2);
    expect(r.second.alpha).toBe(true);
    expect(r.second.all, 'a second exposure').toBeGreaterThan(0.3);
  } finally {
    await browser.close();
  }
}, 120_000);
