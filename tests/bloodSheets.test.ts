/** The blood's flipbook (docs/IMPACT.md §3; data/bloodSheets.ts, baked by tools/blood/bake_sheets.py): what leaves a wound before it is strands and drops. */

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BLOOD_SHEETS } from '../src/data/bloodSheets';
import { bloodSheetSteps, bloodSheetTexture, SHEET_PAGE, sheetKind } from '../src/render/bloodSheets';

const { cell, frames, kinds } = BLOOD_SHEETS;
const steps = bloodSheetSteps();
const at = (row: number, frame: number, x: number, y: number): number => steps[(row * cell + y) * SHEET_PAGE.width + frame * cell + x];
const cellOf = (row: number, frame: number): number[] => Array.from({ length: cell * cell }, (_, i) => at(row, frame, i % cell, (i / cell) | 0));
const rows = Array.from({ length: kinds * 2 }, (_, i) => i);

/** How many lumps of it stand apart from one another. */
function pieces(a: number[]): number {
  const seen = new Set<number>();
  let n = 0;
  a.forEach((v, i) => {
    if (!v || seen.has(i)) return;
    n++;
    const go = [i];
    seen.add(i);
    while (go.length) {
      const k = go.pop()!;
      for (const next of [k - 1, k + 1, k - cell, k + cell]) if (a[next] && !seen.has(next)) {
        seen.add(next);
        go.push(next);
      }
    }
  });
  return n;
}

describe('the torn sheets and bursts of blood', () => {
  it('fill their page exactly, in four steps of thickness, with a margin of nothing about each picture', () => {
    expect(steps).toHaveLength(SHEET_PAGE.width * SHEET_PAGE.height);
    expect([...new Set(steps)].sort()).toEqual([0, 1, 2, 3]);
    for (const row of rows) for (let f = 0; f < frames; f++) for (let i = 0; i < cell; i++) {
      expect(at(row, f, i, 0) + at(row, f, i, cell - 1) + at(row, f, 0, i) + at(row, f, cell - 1, i), `row ${row}, frame ${f}`).toBe(0);
    }
  });

  it('begin as one thick lump and end torn into drops, spread wider', () => {
    for (const row of rows) {
      const [first, last] = [cellOf(row, 0), cellOf(row, frames - 1)];
      const reach = (a: number[]): number => Math.max(...a.map((v, i) => (v ? Math.hypot((i % cell) - (row < kinds ? 4 : cell / 2), ((i / cell) | 0) - cell / 2) : 0)));
      const deep = (a: number[]): number => a.filter((v) => v === 3).length / a.filter((v) => v > 0).length;
      expect(pieces(first), `row ${row}`).toBeLessThan(5);
      expect(pieces(last), `row ${row}`).toBeGreaterThan(15);
      expect(reach(last), `row ${row}`).toBeGreaterThan(2 * reach(first));
      expect(deep(first), `row ${row}`).toBeGreaterThan(2 * deep(last));
    }
  });

  it('a sheet leaves its wound one way, a burst every way', () => {
    const middle = (row: number): number => {
      const a = cellOf(row, 5);
      return a.reduce((s, v, i) => s + (v ? i % cell : 0), 0) / a.filter((v) => v).length;
    };
    for (let k = 0; k < kinds; k++) {
      expect(cellOf(k, 0).every((v, i) => !v || i % cell < cell * 0.4), `sheet ${k}`).toBe(true); // at the near end of its picture, where the wound is
      expect(Math.abs(middle(kinds + k) - cell / 2), `burst ${k}`).toBeLessThan(cell * 0.12);
    }
  });

  it('no two of them alike, and each is found by its number', () => {
    expect(new Set(rows.map((r) => cellOf(r, 4).join(''))).size).toBe(kinds * 2);
    for (let k = 0; k < kinds; k++) expect(Math.floor(sheetKind(k) * kinds)).toBe(k);
  });

  it('are one shared, hard-edged red texture with no mipmaps', () => {
    const t = bloodSheetTexture();
    expect(bloodSheetTexture()).toBe(t);
    expect(t.format).toBe(THREE.RedFormat);
    expect(t.magFilter).toBe(THREE.NearestFilter);
    expect(t.minFilter).toBe(THREE.NearestFilter);
    expect(t.generateMipmaps).toBe(false);
  });
});
