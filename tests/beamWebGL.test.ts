import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { expect, it } from 'vitest';
import { beamShare, stageKeys } from '../src/render/keyLights';
import { bossStages } from '../src/world/bossStages';
import type { BeamPoint, renderBeams } from './renderBeam';

// 2026-12-27: a boss's great light falls in a beam, and is said twice: in the world's shader, which draws it, and in the code (render/keyLights.ts), which weighs by it what the mist, the bodies and
// the lamps' shadows take of that light. If the two part, a body stands lit where the floor is dark.
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

it.skipIf(!chrome && !process.env.CI)('a great light\'s beam falls in the shader where it falls in the code', async () => {
  const points: BeamPoint[] = [];
  for (const stage of bossStages()) for (const spot of stageKeys(stage)) {
    const key = spot.key!;
    if (key.edge <= 0) continue;
    const beam = { x: key.way.x, y: key.way.z, z: key.edge };
    const source = { x: spot.x - stage.mid.x, y: spot.y - stage.mid.y, z: spot.z - stage.mid.z }; // (about the stage's own middle, as a phone's numbers would be too coarse over the whole world's)
    for (let i = 0; i < 12; i++) { // from the middle of the beam out past its edge, all round it
      const [turn, out] = [i * 2.4, i * 1.3];
      const run = -source.y / key.way.y;
      points.push({ p: { x: source.x + key.way.x * run + Math.sin(turn) * out, y: (i % 3) * 1.1, z: source.z + key.way.z * run + Math.cos(turn) * out }, source, beam });
    }
  }
  expect(points.length).toBeGreaterThan(400);
  const bundle = await build({
    configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
    build: { write: false, lib: { entry: 'tests/renderBeam.ts', name: 'fixture', formats: ['iife'] } },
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
    const drawn = await page.evaluate<ReturnType<typeof renderBeams>, BeamPoint[]>((p) => (globalThis as unknown as { fixture: { renderBeams: typeof renderBeams } }).fixture.renderBeams(p), points);
    expect(errors).toEqual([]);
    const told = points.map(({ p, source, beam }) => beamShare(p, source, beam));
    for (const [i, share] of told.entries()) expect(drawn[i], JSON.stringify(points[i])).toBeCloseTo(share, 2);
    expect(told.filter((v) => v > 0.95).length, 'some of them in the beam').toBeGreaterThan(40);
    expect(told.filter((v) => v < 0.1).length, 'and some out of it').toBeGreaterThan(40);
  } finally {
    await browser.close();
  }
}, 600_000); // (a limit to end a hang, not to time the machine: nearReliefWebGL.test.ts)
