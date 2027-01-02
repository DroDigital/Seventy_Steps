import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { renderMatch } from './renderMatch';

// 2026-12-23: every pixel of the game but a creature's is shown as one of its realm's colours, chosen in the post pass's shader; what the tests say of that choice they
// say of its twin in code (render/realmPalette.ts `matched`), and here the two are held to one another. As surfaceRoughnessWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('the shader shows a colour as the very step of the palette the code says', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderMatch.ts', name: 'fixture', formats: ['iife'] } },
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
    const r = await page.evaluate<ReturnType<typeof renderMatch>>("fixture.renderMatch(['arkham', 'vermont', 'yuggoth', 'dreamlands', 'mountains', 'cloud_summit'])");
    expect(errors).toEqual([]);
    expect(r.asked).toBe(24576);
    expect(r.wrong.length, r.wrong.slice(0, 5).join('\n')).toBeLessThan(r.asked * 0.001); // (two steps as near as one another may go either way)
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
