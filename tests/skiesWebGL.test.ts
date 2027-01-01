import { existsSync } from 'node:fs';
import { chromium, type Page } from 'playwright-core';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SKIES, skyFormOf } from '../src/data/skies';
import { SKY, WEATHER } from '../src/data/tuning';
import { ceilingAt } from '../src/render/moonOut';
import type * as Fixture from './renderSkies';

// What the shader makes of the skies (docs/SKIES.md), in software: whatever a realm's sky has in it, a storm's ceiling closes over it, lightning lights it, and the bank goes before the moon.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));
const REALMS = Object.keys(SKIES).filter((id) => id !== 'slumber_stairs');
const STORMY = REALMS.filter((id) => WEATHER.regions[id]?.storm);
const RING = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

describe.skipIf(!chrome && !process.env.CI)('the skies as they are drawn', () => {
  let page: Page;
  const errors: string[] = [];
  const look = (sights: Fixture.SkySight[]): Promise<Fixture.SkySeen[]> => page.evaluate<Fixture.SkySeen[], Fixture.SkySight[]>((a) => (globalThis as unknown as { fixture: typeof Fixture }).fixture.renderSkies(a), sights);
  beforeAll(async () => {
    const bundle = await build({
      configFile: false, logLevel: 'error', define: { __DEMO__: 'false', __FIGURE_ASSETS__: '{}', __APP_VERSION__: '"test"' },
      build: { write: false, lib: { entry: 'tests/renderSkies.ts', name: 'fixture', formats: ['iife'] } },
    });
    const result = Array.isArray(bundle) ? bundle[0] : bundle;
    if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
    const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    page = await browser.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addScriptTag({ content: result.output[0].code });
  }, 600_000);
  afterAll(async () => { await page?.context().browser()?.close(); });

  it('every one draws, all round and overhead: no error, no pixel that is no number, and something to see', async () => {
    const sights = REALMS.flatMap((region) => [...RING.map((yaw) => ({ region, yaw, pitch: 0.35, time: 30 })), { region, yaw: 0, pitch: 1.2, time: 95 }]);
    const seen = await look(sights);
    expect(errors).toEqual([]);
    seen.forEach((s, i) => {
      const name = `${sights[i]!.region} toward ${sights[i]!.yaw.toFixed(1)}`;
      expect(s.bad, name).toBe(0);
      expect(s.mean, name).toBeGreaterThan(0.004);
      expect(s.mean, `${name}: it is night`).toBeLessThan(0.45);
    });
  }, 600_000);

  it('none has an anomaly\'s hue where it is strong', async () => {
    const sights = REALMS.flatMap((region) => RING.map((yaw) => ({ region, yaw, pitch: 0.62, time: 30, noStars: true }))); // (over the land's mist, whose colour is the realm's: data/looks.ts)
    const seen = await look(sights);
    const wrong = seen.flatMap((s, i) => (s.odd >= 0.01 ? [`${sights[i]!.region} toward ${sights[i]!.yaw.toFixed(1)}: ${(s.odd * 100).toFixed(2)} of a hundred`] : []));
    expect(wrong).toEqual([]);
  }, 600_000);

  it('a storm closes over every form and puts out the stars: what is under the ceiling is the same sky, whatever was over it', async () => {
    const sights = STORMY.flatMap((region) => RING.flatMap((yaw) => [{ region, yaw, pitch: 0.55, time: 30, over: 1 }, { region, yaw, pitch: 0.55, time: 30, over: 1, plain: true, noStars: true }]));
    const seen = await look(sights);
    const shown: string[] = [];
    for (let i = 0; i < seen.length; i += 2) {
      const apart = seen[i]!.squares.map((v, k) => Math.abs(v - seen[i + 1]!.squares[k]!));
      const most = Math.max(...apart);
      if (most >= 0.05) shown.push(`${sights[i]!.region} toward ${sights[i]!.yaw.toFixed(1)}: ${most.toFixed(3)} in square ${apart.indexOf(most)}`);
    }
    expect(shown).toEqual([]);
    expect(ceilingAt(1, 0.9)).toBe(1);
  }, 600_000);

  it('lightning lights it, in its structure', async () => {
    const sights = STORMY.flatMap((region) => [{ region, yaw: Math.PI, pitch: 0.55, time: 30, over: 1 }, { region, yaw: Math.PI, pitch: 0.55, time: 30, over: 1, flash: 0.4 }]);
    const seen = await look(sights);
    for (let i = 0; i < seen.length; i += 2) expect(seen[i + 1]!.mean, sights[i]!.region).toBeGreaterThan(seen[i]!.mean + 0.06);
  }, 600_000);

  it('her face is to be read at every hour: nothing of it burns out as the dark lifts (2027-01-01: the near moons of two realms were white blots at the false dawn)', async () => {
    const moonlit = REALMS.filter((id) => ({ ...SKY.base, ...SKY.regions[id] }).moon > 0);
    const sights = moonlit.flatMap((region) => [1, 0.45].map((dark) => ({ region, yaw: 0, pitch: 0, atMoon: true, time: 30, noStars: true, dark })));
    const seen = await look(sights);
    seen.forEach((s, i) => expect(s.face, `${sights[i]!.region}, the night ${sights[i]!.dark} deep`).toBeLessThan(0.95));
  }, 600_000);

  it('the bank that crosses the moon hides her, and the ring and the corona with her', async () => {
    const moonlit = REALMS.filter((id) => ({ ...SKY.base, ...SKY.regions[id] }).moon > 0 && ({ ...SKY.base, ...SKY.regions[id] }).clouds > 0.2);
    const times = [30, 62, 94, 126, 158]; // (the bank has gaps, and they drift across her)
    const sights = moonlit.flatMap((region) => [{ veil: 0, time: 30 }, ...times.map((time) => ({ veil: 1, time }))].map((s) => ({ ...s, region, yaw: 0, pitch: 0, atMoon: true })));
    const seen = await look(sights);
    for (const region of moonlit) {
      const [bare, ...behind] = seen.filter((_, i) => sights[i]!.region === region);
      const thick = behind.filter((s) => s.through < 0.05);
      expect(thick.length, `${region}: the bank is thick before her at one time of five`).toBeGreaterThan(0);
      for (const s of thick) expect(s.middle, `${region}: behind the thick of it she is gone`).toBeLessThan(0.4 * bare!.middle + 0.015); // (the cloud has a light of its own, and R'lyeh's moon little more)
      if (skyFormOf(region).miasma > 0) continue; // (its sky is broken: what one sees beside the thick of the bank is another place's)
      for (const s of behind) if (s.through < 0.2) expect(s.middle, `${region}: where it is thinner it glows with her light, and less than she`).toBeLessThan(bare!.middle + 0.015);
    }
  }, 600_000);
});
