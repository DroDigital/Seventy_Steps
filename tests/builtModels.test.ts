import { describe, expect, it } from 'vitest';
import { BUILT_INFO } from '../src/data/models/builtIndex';
import { SHIP_MIX } from '../src/data/shipSounds';
import { strokesOf } from '../src/render/audio/shipAudio';
import { builtModel } from '../src/render/boats/builtModels';
import { modelPiecesOf } from '../src/render/modelKit';

/** The rowing boats, built in code under a baked model's name (2026-12-23), and the beat of the Alert's engine. */
describe('the models built in code', () => {
  for (const [id, info] of Object.entries(BUILT_INFO)) {
    it(`${id} is drawn as the simulation reads it`, () => {
      const m = builtModel(id)!;
      const at = (axis: number): number[] => Array.from(m.points).filter((_, i) => i % 3 === axis);
      const [xs, ys, zs] = [at(0), at(1), at(2)];
      expect(m.points.every(Number.isFinite)).toBe(true);
      expect(Math.min(...xs)).toBeGreaterThan(info.x0 - 0.1);
      expect(Math.max(...xs)).toBeLessThan(info.x1 + 0.1);
      expect(Math.max(...ys)).toBeLessThan(info.y1 + 0.05);
      expect(Math.min(...ys)).toBeGreaterThan(-0.3); // she beds in the ground, or lies to her marks
      expect(Math.min(...ys)).toBeLessThan(0);
      expect(Math.min(...zs)).toBeGreaterThan(info.z0 - 0.05);
      expect(m.faces.length / 3).toBeLessThanOrEqual(info.tris);
    });

    it(`${id} goes through the kit as the baked ones do: painted planks, and wood within`, () => {
      const pieces = modelPiecesOf({ id, scale: 1.2 } as Parameters<typeof modelPiecesOf>[0], [0.5, 0.5, 0.5]);
      expect(pieces.map((p) => p.mat).sort()).toEqual(['metal', 'wood']);
      for (const { geo } of pieces) expect(geo.getAttribute('position').count).toBeGreaterThan(300);
    });
  }

  it('leaves the baked ones to the pack', () => expect(builtModel('barrel')).toBeNull());
});

describe("the Alert's engine", () => {
  const boat = { way: 'steered', engine: 'ahead', steam: 1, speed: 14 } as const;
  it('beats faster as the steam mounts, turns over as she lies to, and stops with her gone', () => {
    expect(strokesOf(boat)).toBeCloseTo(SHIP_MIX.strokes[1], 5);
    expect(strokesOf({ ...boat, steam: 0.3 })).toBeLessThan(strokesOf(boat));
    expect(strokesOf({ ...boat, engine: 'stopped' })).toBeCloseTo(SHIP_MIX.strokes[0], 5);
    expect(strokesOf({ ...boat, engine: 'stopped', way: 'coming' })).toBeGreaterThan(SHIP_MIX.strokes[0]);
    expect(strokesOf({ ...boat, way: 'gone' })).toBe(0);
  });
});
