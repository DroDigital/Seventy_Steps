/**
 * 2026-12-23, what grows drawn finer (render/plantForms.ts, textureFoliage.ts, foliageCells.ts): each form is the same each time it is grown,
 * whole numbers all through, rooted where it stands and no bigger than what it is; a closed form faces out; every cell of the leaf atlas holds
 * something, and keeps its share of itself as it is seen from further off.
 */
import { describe, expect, it } from 'vitest';
import { createRng, type Rng } from '../src/core/rng';
import { Builder } from '../src/render/coverBuilder';
import { ATLAS, cellUv, FOLIAGE_CELLS, FOLIAGE_UV, foliageSheet, QUARTER, quarterUv } from '../src/render/textureFoliage';
import * as P from '../src/render/plantForms';

const GREEN: P.Rgb = [0.3, 0.4, 0.2];
const PALE: P.Rgb = [0.6, 0.55, 0.5];
const FORMS: Record<string, { grow: (b: Builder, rng: Rng) => void; reach: number; tall: number }> = {
  blades: { grow: (b, rng) => P.blades(b, rng, 3, 1, -2, 9, 0.5, 0.03, 0.2, GREEN), reach: 1, tall: 0.8 },
  clump: { grow: (b, rng) => P.clump(b, rng, 3, 1, -2, 0.6, 0.6, GREEN, P.GRASSES, 3), reach: 1.2, tall: 0.9 },
  fern: { grow: (b, rng) => P.fernAt(b, rng, 3, 1, -2, GREEN), reach: 1.8, tall: 1.6 },
  toadstools: { grow: (b, rng) => P.toadstools(b, rng, 3, 1, -2, PALE, PALE), reach: 1, tall: 0.4 },
  flowers: { grow: (b, rng) => P.flowers(b, rng, 3, 1, -2, PALE, GREEN), reach: 1.4, tall: 1.4 },
  bramble: { grow: (b, rng) => P.brambleAt(b, rng, 3, 1, -2, GREEN), reach: 2.5, tall: 1.8 },
  leaf: { grow: (b, rng) => P.fallenLeaf(b, rng, 3, 1, -2, 0.1, PALE), reach: 0.3, tall: 0.2 },
};

describe('the forms of what grows', () => {
  for (const [name, { grow, reach, tall }] of Object.entries(FORMS)) {
    it(`${name}: the same each time, no number amiss, rooted where it stands`, () => {
      for (let seed = 1; seed <= 24; seed++) { // (a form is drawn in more ways than one: a ring of toadstools, a spike of bells)
        const [a, b] = [new Builder(true), new Builder(true)];
        grow(a, createRng(seed));
        grow(b, createRng(seed));
        expect(b.pos).toEqual(a.pos);
        expect(b.index).toEqual(a.index);
        expect(a.index.length).toBeGreaterThan(0);
        expect([...a.pos, ...a.col, ...a.nor, ...a.uv, ...a.sway].every(Number.isFinite)).toBe(true);
        expect(Math.max(...a.index)).toBeLessThan(a.pos.length / 3);
        let low = Infinity;
        for (let i = 0; i < a.pos.length; i += 3) {
          expect(Math.hypot(a.pos[i] - 3, a.pos[i + 2] + 2), `${seed}`).toBeLessThan(reach);
          expect(a.pos[i + 1] - 1, `${seed}`).toBeLessThan(tall);
          low = Math.min(low, a.pos[i + 1] - 1);
        }
        expect(low, `${seed}`).toBeLessThan(0.05); // (nothing hangs in the air)
      }
    });
  }

  it('a stone and a splinter are wound to be seen from outside', () => {
    for (const [name, grow] of [['boulder', (b: Builder, r: Rng) => P.boulder(b, r, 0, 0, 0, 0.5, 0.5, PALE)], ['splinter', (b: Builder, r: Rng) => P.splinter(b, r, 0, 0, 0, 0.1, 0.8, PALE)]] as const) {
      for (let seed = 1; seed <= 12; seed++) {
        const b = new Builder(false, false);
        grow(b, createRng(seed));
        const at = (i: number): P.V => [b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]];
        let volume = 0; // six times what the faces enclose about the foot: positive when they face out
        for (let k = 0; k < b.index.length; k += 3) {
          const [p, q, s] = [at(b.index[k]), at(b.index[k + 1]), at(b.index[k + 2])];
          volume += p[0] * (q[1] * s[2] - q[2] * s[1]) + p[1] * (q[2] * s[0] - q[0] * s[2]) + p[2] * (q[0] * s[1] - q[1] * s[0]);
        }
        expect(volume, `${name} ${seed}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('the leaf atlas', () => {
  const levels = foliageSheet();
  const alphaOf = (level: number, cell: number): number => { // the share of a cell that is covered, at a mip
    const { data, width, height } = levels[level];
    const [u0, v0] = cellUv(cell, 0, 0);
    const [u1, v1] = cellUv(cell, 1, 1);
    const span = (a: number, b: number, k: number, size: number): [number, number] => [Math.round(a * k * size), Math.round(b * k * size)];
    const [x0, x1] = span(u0, u1, FOLIAGE_UV[0], width);
    const [y0, y1] = span(v0, v1, FOLIAGE_UV[1], height);
    let sum = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) sum += data[(y * width + x) * 4 + 3] / 255;
    return sum / ((x1 - x0) * (y1 - y0));
  };

  it('has a drawing in every cell, and a far one covers as much as a near one', () => {
    expect([levels[0].width, levels[0].height]).toEqual([...ATLAS]);
    FOLIAGE_CELLS.forEach((name, i) => {
      const near = alphaOf(0, i);
      expect(near, name).toBeGreaterThan(0.05);
      expect(Math.abs(alphaOf(3, i) - near), name).toBeLessThan(0.03);
    });
  });

  it('keeps the first sixteen cells where the baked library\'s UVs look for them, and every quarter within its own cell', () => {
    for (let i = 0; i < 16; i++) {
      const [u, v] = cellUv(i, 0.5, 0.5);
      expect(u).toBeCloseTo(((i % 4) + 0.5) / 2, 6);
      expect(v).toBeCloseTo((Math.floor(i / 4) + 0.5) / 2, 6);
    }
    for (const cell of ['litter', 'skin'] as const) {
      const [[u0, v0], [u1, v1]] = [cellUv(cell, 0, 0), cellUv(cell, 1, 1)];
      for (const which of Object.keys(QUARTER) as (keyof typeof QUARTER)[]) {
        for (const [u, v] of [[0, 0], [1, 1]]) {
          const [x, y] = quarterUv(cell, which, u, v);
          expect(x >= u0 && x <= u1 && y >= v0 && y <= v1, `${cell} ${which}`).toBe(true);
        }
      }
    }
  });
});
