/** The veils of a creature's model, made soft for the menus' pages (render/softVeils.ts): no board is left of them, and nothing else is touched. */

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { softened, softenVeils, stripsOf, VEIL_THERE, type Veils } from '../src/render/softVeils';

/** Strips as the models' own code lays them (render/models/formRibbons.ts): two points to a row, two triangles from one row to the next. */
function strips(...rows: { left: [number, number, number]; right: [number, number, number]; there: number; bone: number }[][]): Veils {
  const v = { pos: [], nrm: [], uv: [], shade: [], bones: [], weights: [], part: [], form: [], index: [] } as { [k in keyof Veils]: number[] };
  rows.forEach((strip, s) => {
    const first = v.part.length;
    strip.forEach((row, i) => [row.left, row.right].forEach((p, side) => {
      v.pos.push(...p);
      v.nrm.push(0, 0, 127, 0);
      v.uv.push(side * 60000, (i / (strip.length - 1)) * 60000);
      v.shade.push(200, 200, 200);
      v.bones.push(row.bone, row.bone + 1, 0, 0);
      v.weights.push(155, 100, 0, 0);
      v.part.push(s);
      v.form.push(row.there, i / (strip.length - 1), s / 10);
      if (i && side) v.index.push(first + i * 2 - 2, first + i * 2, first + i * 2 - 1, first + i * 2 - 1, first + i * 2, first + i * 2 + 1);
    }));
  });
  return {
    pos: Float32Array.from(v.pos), nrm: Int8Array.from(v.nrm), uv: Uint16Array.from(v.uv), shade: Uint8Array.from(v.shade), bones: Uint8Array.from(v.bones),
    weights: Uint8Array.from(v.weights), part: Uint8Array.from(v.part), form: Float32Array.from(v.form), index: v.index,
  };
}

/** A breadth of a gown: from the shoulder down, 20 cm before the line the body stands on, 12 cm wide, thinning toward its hem. */
const gown = Array.from({ length: 9 }, (_, i) => ({ left: [-0.06, 1.4 - i * 0.15, 0.2] as [number, number, number], right: [0.06, 1.4 - i * 0.15, 0.2] as [number, number, number], there: 0.86 * (1 - i / 8), bone: i }));
/** A slab of a tomb: wholly there. */
const slab = [0, 1].map((i) => ({ left: [0.4, 0.1, i - 0.5] as [number, number, number], right: [1.1, 0.1, i - 0.5] as [number, number, number], there: 1, bone: 3 }));

const count = (v: Veils): number => v.part.length;
/** The points of a row of one made soft: the first triangle goes from one row to the next. */
const pointsOf = (v: Veils): number => v.index[1]! - v.index[0]!;

describe('a body of veils on a page', () => {
  it('finds each strip by its rows', () => {
    expect(stripsOf(strips(gown, slab, gown).index)).toEqual([{ first: 0, rows: 9 }, { first: 18, rows: 2 }, { first: 22, rows: 9 }]);
  });

  it('leaves no edge of a veil: it is not there at its sides and its ends, and as much as ever down its middle', () => {
    const v = softened(strips(gown));
    const wide = pointsOf(v);
    const rows = count(v) / wide;
    expect(Number.isInteger(rows)).toBe(true);
    const there = (r: number, c: number): number => v.form[(r * wide + c) * 3]!;
    for (let r = 0; r < rows; r++) {
      expect(there(r, 0)).toBeCloseTo(0, 5);
      expect(there(r, wide - 1)).toBeCloseTo(0, 5);
    }
    for (let c = 0; c < wide; c++) {
      expect(there(0, c)).toBeCloseTo(0, 5);
      expect(there(rows - 1, c)).toBeCloseTo(0, 5);
    }
    const [middle, third] = [(wide - 1) / 2, Math.round(rows / 3)];
    expect(there(third, middle)).toBeGreaterThan(0.5);
  });

  it('bends it about the body and closes it over at its beginning', () => {
    const v = softened(strips(gown));
    const at = (i: number): THREE.Vector3 => new THREE.Vector3().fromArray(v.pos, i * 3);
    const off = (p: THREE.Vector3): number => Math.hypot(p.x, p.z);
    const row = Array.from({ length: count(v) }, (_, i) => i).filter((i) => Math.abs(at(i).y - 0.95) < 1e-3);
    expect(row.length).toBeGreaterThan(4);
    const middle = row.reduce((a, i) => (Math.abs(at(i).x) < Math.abs(at(a).x) ? i : a));
    expect(at(middle).z).toBeGreaterThan(0.2); // its middle stands out from the body...
    expect(at(row[0]!).z).toBeLessThan(0.2); // ...and its sides go round it
    const first = at(0);
    expect(first.y).toBeGreaterThan(1.4); // over the shoulder...
    expect(off(first)).toBeLessThan(off(at(row[0]!))); // ...and in toward the neck
  });

  it('hangs every point from the bones it hung from, by whole shares', () => {
    const v = softened(strips(gown));
    for (let i = 0; i < count(v); i++) {
      const held = [0, 1, 2, 3].map((k) => v.weights[i * 4 + k]!);
      expect(held.reduce((a, w) => a + w, 0)).toBe(255);
      held.forEach((w, k) => w && expect(v.bones[i * 4 + k]!).toBeLessThanOrEqual(9));
      expect(Math.hypot(v.nrm[i * 4]!, v.nrm[i * 4 + 1]!, v.nrm[i * 4 + 2]!)).toBeGreaterThan(120);
    }
    expect(Array.from(v.pos).every(Number.isFinite)).toBe(true);
    expect(Math.max(...Array.from(v.index))).toBe(count(v) - 1);
  });

  it('leaves what is wholly there as it is', () => {
    const was = strips(slab);
    const now = softened(was);
    for (const k of ['pos', 'nrm', 'uv', 'shade', 'bones', 'weights', 'part', 'form'] as const) expect(Array.from(now[k])).toEqual(Array.from(was[k]));
    expect(Array.from(now.index)).toEqual(Array.from(was.index));
  });

  it('makes a wide one uneven, as smoke is, and a narrow one not', () => {
    const middles = (wide: number): number[] => {
      const v = softened(strips(gown.map((r) => ({ ...r, there: 0.8, left: [-wide / 2, r.left[1], 0.2] as [number, number, number], right: [wide / 2, r.right[1], 0.2] as [number, number, number] }))));
      const points = pointsOf(v);
      return Array.from({ length: count(v) / points }, (_, r) => v.form[(r * points + (points - 1) / 2) * 3]!).slice(9, 15); // (well away from its ends)
    };
    const spread = (a: number[]): number => Math.max(...a) - Math.min(...a);
    expect(spread(middles(0.12))).toBeLessThan(0.02);
    expect(spread(middles(1.2))).toBeGreaterThan(0.1);
  });

  it('is laid back into a geometry that has veils, and touches no other', () => {
    const { pos, nrm, uv, shade, bones, weights, part, form, index } = strips(gown, slab);
    const geo = new THREE.BufferGeometry();
    const lay = (name: string, array: THREE.TypedArray, size: number, whole = false): void => void geo.setAttribute(name, new THREE.BufferAttribute(array, size, whole));
    lay('position', pos, 3);
    lay('normal', nrm, 4, true);
    lay('uv', uv, 2, true);
    lay('color', shade, 3, true);
    lay('aSkinIndex', bones, 4);
    lay('aSkinWeight', weights, 4, true);
    lay('aPart', part, 1);
    geo.setIndex(Array.from(index));
    expect(softenVeils(geo)).toBe(false);
    expect(geo.getAttribute('position').count).toBe(22);
    lay('aForm', form, 3);
    expect(softenVeils(geo)).toBe(true);
    const points = geo.getAttribute('position').count;
    expect(points).toBeGreaterThan(100);
    for (const name of ['normal', 'uv', 'color', 'aSkinIndex', 'aSkinWeight', 'aPart', 'aForm']) expect(geo.getAttribute(name).count).toBe(points);
    expect(geo.getAttribute('aSkinWeight').normalized).toBe(true);
  });

  it('is asked of a shader once, however many meshes wear it', () => {
    const once = VEIL_THERE.from.replace(VEIL_THERE.from, VEIL_THERE.to);
    expect(once).not.toContain(VEIL_THERE.from);
  });
});
