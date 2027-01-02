import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';
import type * as Fixture from './renderFarLand';

// The sea and the far land share parts of one shader and read one another's uniforms (render/shaders/sea.ts: the near sea and the far one): a name that only one of them declares is found by no typecheck. 2027-01-01: the two
// sessions' work met there, and the far sea did not compile.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

describe.skipIf(!chrome && !process.env.CI)('the far land and the sea on a card', () => {
  it('every one of their programs is made, and draws without an error', async () => {
    const bundle = await build({
      configFile: false, logLevel: 'error', define: { __DEMO__: 'false', __FIGURE_ASSETS__: '{}', __APP_VERSION__: '"test"' },
      build: { write: false, lib: { entry: 'tests/renderFarLand.ts', name: 'fixture', formats: ['iife'] } },
    });
    const result = Array.isArray(bundle) ? bundle[0] : bundle;
    if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
    const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    try {
      const page = await browser.newPage();
      const errors: string[] = [];
      page.on('console', (m) => void ((m.type() === 'error' || /INVALID/.test(m.text())) && errors.push(m.text())));
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addScriptTag({ content: result.output[0].code });
      const seen = await page.evaluate(() => (globalThis as unknown as { fixture: typeof Fixture }).fixture.renderFarLand());
      expect(seen.wrong).toEqual([]);
      expect(errors).toEqual([]);
      expect(seen.programs, 'the near sea, the far one, four kinds of body, and a cloud').toBe(7);
    } finally {
      await browser.close();
    }
  }, 600_000);
});
