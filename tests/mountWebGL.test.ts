import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import type { MountDrawn } from './renderMount';

// 2026-12-23: the chariot and the motor car were not there to be seen. Their materials rewrote the world shader's text to place a horse's instanced bones, by its first
// `void main() {`; the near field had put one of its own before it the day before, so no mount's shader compiled. The shader places them itself now
// (`WORLD_INSTANCED`), and this draws every mount there is. As fireWebGL.test.ts.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

const base64 = (bytes: Uint8Array): string => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); };

it.skipIf(!chrome && !process.env.CI)('every mount is drawn, and a horse stands on its legs', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderMount.ts', name: 'fixture', formats: ['iife'] } },
  });
  const result = Array.isArray(bundle) ? bundle[0] : bundle;
  if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addScriptTag({ content: result.output[0].code });
    const files = Object.fromEntries(['horse', 'wagon', 'car'].map((f) => [f, base64(readFileSync(`public/mounts/${f}.s7m`))]));
    const mounts = await page.evaluate<Record<string, MountDrawn>>(`fixture.renderMounts(${JSON.stringify(files)})`);
    expect(errors).toEqual([]);
    expect(Object.keys(mounts)).toEqual(expect.arrayContaining(['grey', 'automobile', 'grey, modelled', 'automobile, modelled']));
    for (const [id, m] of Object.entries(mounts)) {
      expect(m.whole, id).toBeGreaterThan(3000);
      expect(m.glass.pixels, `${id}: its lamps have glass`).toBeGreaterThan(4);
      expect(m.glass.through, `${id}: seen through`).toBeGreaterThan(0.4); // (two panes of it; it was three quarters solid with a character's mark, and hid its flame)
      if (!m.legs) continue;
      expect(m.legs.pixels, `${id}: its legs`).toBeGreaterThan(150); // (thin bones, seen from the side)
      expect(m.legs.low, `${id}: its hooves on the ground`).toBeLessThan(0.15);
      expect(m.legs.low, `${id}: and not under it`).toBeGreaterThan(-0.1);
      expect(m.legs.high, `${id}: up to its hips`).toBeGreaterThan(1.1);
      expect(m.legs.high, `${id}: up to its hips`).toBeLessThan(1.7);
    }
    expect(Object.values(mounts).some((m) => m.legs)).toBe(true);
  } finally {
    await browser.close();
  }
}, 120_000);
