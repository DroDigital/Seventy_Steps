import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';
import { ENTITIES } from '../src/data/registry';
import { modelled, paintModel } from '../src/render/beastStage';
import type { BeastDrawn, Watched } from './renderBeast';

// 2026-12-24, asked for: the creatures' 3D models in the journal in place of their drawn frames (render/beastStage.ts).
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

describe('a creature on a page as its model', () => {
  it('is not claimed where there is nothing to draw one with', () => {
    for (const e of ENTITIES) expect(modelled(e.id), e.id).toBe(false);
    expect(paintModel({} as CanvasRenderingContext2D, 'ghoul', 8, 8)).toBe(false);
    expect(modelled('no such creature')).toBe(false);
  });

  it.runIf(chrome || process.env.CI)('is drawn whole, in its own colours, and a ghost as one', { timeout: 120_000 }, async () => {
    const bundle = await build({
      configFile: false, logLevel: 'error', define: { __DEMO__: 'false' }, publicDir: false,
      build: { write: false, lib: { entry: 'tests/renderBeast.ts', name: 'fixture', formats: ['iife'] } },
    });
    const result = Array.isArray(bundle) ? bundle[0] : bundle;
    if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
    const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    try {
      const page = await browser.newPage();
      const errors: string[] = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.route('http://page.test/**', (r) => {
        const file = `public${new URL(r.request().url()).pathname}`;
        return existsSync(file) && file.includes('/creatures/') ? r.fulfill({ path: file }) : r.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
      });
      await page.goto('http://page.test/');
      await page.addScriptTag({ content: result.output[0].code });
      const drawn = await page.evaluate<Record<string, BeastDrawn | null>>("fixture.drawBeasts(['ghoul', 'moon_bog_wraith', 'shunned_house_entity', 'deep_one', 'deep_one#eldritch'], 160)");
      const rat = await page.evaluate<{ beside: BeastDrawn; alone: BeastDrawn } | null>("fixture.drawBeside('ghoul', 'brown_jenkin', 96)");
      expect(rat, 'one made ready beside a creature that moves is not given up').not.toBeNull();
      expect(rat!.alone.there, 'its face').toBeGreaterThan(0.2);
      expect(Math.abs(rat!.beside.there / rat!.alone.there - 1), 'nor taken by the other\'s measures').toBeLessThan(0.02);
      const watched = await page.evaluate<Watched>("fixture.watch('ghoul', 15, 64)");
      expect(watched.moves, 'on its page it breathes').toBeGreaterThan(0.01);
      expect(watched.stirs, 'and does no more than that (2026-12-25, asked for: its idle only)').toBeLessThan(0.2);
      expect(watched.most / watched.least, 'it keeps its size').toBeLessThan(1.2);
      expect(watched.edge, 'and is in its picture all the while').toBeLessThan(0.35);
      expect(errors).toEqual([]);
      for (const [key, d] of Object.entries(drawn)) {
        expect(d, `${key} has a model`).not.toBeNull();
        expect(d!.there, `${key}: the share of its picture`).toBeGreaterThan(0.08);
        expect(d!.edge, `${key}: all of it is in the picture`).toBeLessThan(0.35);
      }
      const { ghoul, moon_bog_wraith: wraith, shunned_house_entity: vapour } = drawn as Record<string, BeastDrawn>;
      expect(ghoul!.thin, 'a body of flesh is there').toBeLessThan(0.3);
      expect(Math.abs(drawn['deep_one#eldritch']!.there / drawn.deep_one!.there - 1), 'what a failing mind sees is a body of its own').toBeGreaterThan(0.05);
      expect(wraith!.thin, 'the page shows through a wraith').toBeGreaterThan(0.4);
      expect(vapour!.thin, 'and through a vapour').toBeGreaterThan(0.4);
      expect(wraith!.colour[2], 'white veils are the moon\'s').toBeGreaterThan(wraith!.colour[0] * 1.3);
      expect(vapour!.colour[0], 'and the reek is yellow').toBeGreaterThan(vapour!.colour[2] * 1.2);
    } finally {
      await browser.close();
    }
  });
});
