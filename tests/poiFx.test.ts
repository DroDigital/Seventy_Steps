import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import * as THREE from 'three';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { createPoiFx } from '../src/render/poiFx';
import { createWorldGame } from '../src/systems/game';
import { poiSitesOf } from '../src/world/poiSites';
import { ground } from '../src/world/terrain';
import type { renderRing, renderSmoke } from './renderRing';

const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

// 2026-12-23, found as the lantern's pool was photographed on Cloud Summit: beside The Bell above the Cloud the snow was washed violet, with a hard edge to it.
describe('the ring about a secret', () => {
  // It was a level sheet at the height of its middle: at eleven of the fifteen places half of it lay in the hill and the other half hung in the air, by as much as three metres.
  it('lies on the ground it turns over', () => {
    const g = createWorldGame();
    const scene = new THREE.Scene();
    const fx = createPoiFx(scene, g);
    const wrong: string[] = [];
    let rings = 0;
    for (const region of REGIONS) for (const site of poiSitesOf(region.id).filter((s) => s.def.fx?.form === 'ring')) {
      const spot = site.fx ?? site; // (2026-12-25: where its scene has it turn, not always the secret's middle)
      g.overworld!.region = region.id;
      const camera = new THREE.PerspectiveCamera();
      camera.position.set(spot.x, ground(spot.x, spot.z) + 2, spot.z);
      fx.update(camera, 0, false);
      const group = scene.children.find((c) => c.position.x === spot.x && c.position.z === spot.z)!;
      const at = (group.children[0] as THREE.Mesh).geometry.getAttribute('position');
      const over = Array.from({ length: at.count }, (_, i) => group.position.y + at.getY(i) - ground(spot.x + at.getX(i), spot.z + at.getZ(i)));
      rings++;
      if (Math.min(...over) < 0.05 || Math.max(...over) > 0.3) wrong.push(`${site.def.name}: from ${Math.min(...over).toFixed(2)} to ${Math.max(...over).toFixed(2)} m over its ground`);
      const reach = Math.max(...Array.from({ length: at.count }, (_, i) => Math.hypot(at.getX(i), at.getZ(i))));
      expect(at.count, `${site.def.name} is fine enough to follow the land`).toBeGreaterThan(reach * 20);
    }
    expect(rings).toBeGreaterThan(10);
    expect(wrong).toEqual([]);
  });

  // Its spokes were drawn the wrong way about: all of the band between its two lines but the spokes themselves.
  it.skipIf(!chrome && !process.env.CI)('is a wheel of thin lines, with the ground seen between them, and a column\'s smoke is smoke hours into a game', async () => {
    const bundle = await build({
      configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
      build: { write: false, lib: { entry: 'tests/renderRing.ts', name: 'fixture', formats: ['iife'] } },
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
      const r = await page.evaluate<ReturnType<typeof renderRing>>('fixture.renderRing()');
      expect(errors).toEqual([]);
      expect(r.between, 'what is lit of the band between its lines').toBeGreaterThan(0.02);
      expect(r.between).toBeLessThan(0.15);
      expect(r.spokes, 'rays from the inner line to the outer').toBe(6);
      expect(r.outer, 'its outer line, in dashes').toBeGreaterThan(0.4);
      expect(r.outer).toBeLessThan(0.7);
      expect(r.within, 'nothing within it').toBe(0);
      // 2026-12-25, the review: its cells go by with the time, and their hash ran out of digits: after an hour the smoke was in bars, after three it stood still
      const smoke = (time: number): Promise<ReturnType<typeof renderSmoke>> => page.evaluate<number>(`fixture.renderSmoke(${time})`);
      const first = await smoke(1);
      expect(first).toBeGreaterThan(0.1);
      for (const hours of [1, 3, 10]) expect(await smoke(hours * 3600) / first, `${hours} h on`).toBeGreaterThan(0.95);
    } finally {
      await browser.close();
    }
  }, 60_000);
});
