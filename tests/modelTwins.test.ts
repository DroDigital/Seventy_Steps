/**
 * No baked model flickers against itself (2026-12-22, found with "weird flickering texture"): faces of two colours drawn in one plane are laid
 * apart as the model is read (render/modelTwins.ts), for every model of the packs that has them and for no other.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { MODEL_INFO } from '../src/data/models/index';
import { loadModels, lookOf, readModel } from '../src/render/modelKit';
import { partTwins, TWINNED } from '../src/render/modelTwins';

const quad = (y: number, r: number): number[] => [-r, y, -r, -r, y, r, r, y, r, r, y, -r]; // four corners of a square that faces up

describe('a baked model\'s faces of one plane', () => {
  beforeAll(async () => void (await loadModels()));

  it('are laid apart, the lesser before the greater, on the side the greater faces', () => {
    const points = Float32Array.from([...quad(1, 1), ...quad(1, 0.3)]);
    const faces = Uint16Array.from([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    const up = partTwins(points, faces, (t) => (t < 2 ? 1 : 2), [0, 0, 0, 0]);
    const height = (m: { points: Float32Array; faces: Uint16Array }, t: number): number => m.points[m.faces[t * 3]! * 3 + 1]!;
    expect([0, 1].map((t) => height(up, t))).toEqual([1, 1]);
    for (const t of [2, 3]) expect(height(up, t)).toBeCloseTo(1.006, 4);
    // of one look, nothing is moved
    expect(partTwins(points, faces, () => 1, [0, 0, 0, 0]).points).toBe(points);
    // a lesser face wound the other way fights it only where it is drawn on both its sides, and comes out on the same side
    const turned = Uint16Array.from([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
    expect(partTwins(points, turned, (t) => (t < 2 ? 1 : 2), [0, 0, 0, 0]).points).toBe(points);
    expect(height(partTwins(points, turned, (t) => (t < 2 ? 1 : 2), [0, 0, 1, 1]), 2)).toBeCloseTo(1.006, 4);
  });

  it('are named for every model that has them, and for no other', () => {
    const has = Object.keys(MODEL_INFO).filter((id) => { const m = readModel(id); return !!m && partTwins(m.points, m.faces, lookOf(m), m.both).points !== m.points; });
    expect(has.sort()).toEqual([...TWINNED].sort());
  });
});
