import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { Gout } from './renderGouts';

// 2026-12-28: where the thread of a strand had parted, its shader took nothing for blood (step(0.0, 0.0) is 1), and every gap was a block as broad as the sprite: blood flew as square bottles and ladders.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('a strand of blood is a drop with a thread behind it, thinner and more broken toward its tail, and never cut off by its own sprite', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderGouts.ts', name: 'fixture', formats: ['iife'] } },
  });
  const result = Array.isArray(bundle) ? bundle[0] : bundle;
  if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 600)); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addScriptTag({ content: result.output[0].code });
    const of = [1, 1.6, 3, 5, 8, 12].flatMap((len) => Array.from({ length: 24 }, (_, i) => ({ len, thick: (i + 0.5) / 24 })));
    const gouts = await page.evaluate<Gout[]>(`fixture.renderGouts(${JSON.stringify(of)})`);
    expect(errors).toEqual([]);
    const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
    for (const { len, thick, broad, rim } of gouts) {
      const name = `${len} breadths long, the one of ${thick.toFixed(2)}`;
      expect(rim, `${name}: cut off by its sprite`).toBe(false);
      const head = broad.slice(-Math.round(broad.length / len));
      expect(Math.max(...head), `${name}: its drop`).toBeGreaterThan(0.6);
      if (len < 3) continue;
      const behind = broad.slice(0, broad.length - head.length);
      expect(Math.max(...behind), `${name}: the broadest behind its drop`).toBeLessThan(Math.max(...head));
      expect(mean(behind), `${name}: the thread`).toBeLessThan(Math.max(...head) / 2);
    }
    const long = gouts.filter((g) => g.len >= 8);
    const third = (g: Gout, k: number): number[] => g.broad.slice((k * g.broad.length) / 3, ((k + 1) * g.broad.length) / 3);
    const gaps = (k: number): number => mean(long.map((g) => mean(third(g, k).map((b) => (b === 0 ? 1 : 0)))));
    expect(gaps(0), 'its tail has come apart').toBeGreaterThan(0.3);
    expect(gaps(1)).toBeLessThan(gaps(0));
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
