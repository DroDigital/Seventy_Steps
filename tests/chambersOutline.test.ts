/** The outlines of chambers (world/chambers/outline.ts, 2026-12-31): every shape a polygon wound one way, measured to the middles of its sides; insets, cuts, caves. */

import { describe, expect, it } from 'vitest';
import type { Shape } from '../src/data/chambers';
import { areaOf, boxOf, crossing, frameAt, frameIn, gapTo, inset, inside, nearestOn, outlineOf, shapePoints, toFrame, toWorld, wayOut, within, without, yawIn } from '../src/world/chambers/outline';

const SHAPES: Record<string, Shape> = {
  rect: { kind: 'rect', wide: 12, long: 40 },
  cut: { kind: 'rect', wide: 12, long: 10, cut: 2 },
  round: { kind: 'round', r: 6 },
  oval: { kind: 'oval', wide: 14, long: 9 },
  pentagon: { kind: 'ngon', n: 5, r: 5 },
  apse: { kind: 'apse', wide: 12, long: 40 },
  choir: { kind: 'apse', wide: 10, long: 20, sides: 3 },
  both: { kind: 'apse', wide: 8, long: 20, at: 'both' },
  ell: { kind: 'poly', points: [[0, 0], [8, 0], [8, 3], [3, 3], [3, 9], [0, 9]] },
  against: { kind: 'poly', points: [[0, 9], [3, 9], [3, 3], [8, 3], [8, 0], [0, 0]] },
  cave: { kind: 'cave', points: [[-8, -4], [-2, -9], [7, -6], [9, 3], [2, 8], [-6, 6]] },
};

describe('outlines of chambers', () => {
  const f = frameAt(100, -50, 30);

  it.each(Object.entries(SHAPES))('%s is a simple polygon, wound clockwise, whichever way it was written', (_, s) => {
    const p = outlineOf(s, f);
    expect(areaOf(p)).toBeGreaterThan(5);
    expect(crossing(p)).toBeNull();
    for (let i = 0; i < p.length; i++) {
      const [a, b] = [p[i]!, p[(i + 1) % p.length]!];
      const n = wayOut(p, i);
      const [mx, mz] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
      expect(inside(p, mx + n.x * 0.01, mz + n.z * 0.01)).toBe(false);
      expect(inside(p, mx - n.x * 0.01, mz - n.z * 0.01)).toBe(true);
    }
  });

  it('measures a round, a many-sided and an apse to the middle of a side', () => {
    const still = frameAt(0, 0);
    for (const [shape, u, v] of [[SHAPES.round!, 6, 0], [SHAPES.round!, 0, 6], [SHAPES.pentagon!, 0, -5], [SHAPES.apse!, 0, 20], [SHAPES.apse!, 6, 0], [SHAPES.choir!, 0, 10], [SHAPES.both!, 0, -10]] as const) {
      const at = toWorld(still, u, v);
      expect(nearestOn(outlineOf(shape, still), at.x, at.z).d).toBeLessThan(1e-9);
    }
  });

  it('turns clockwise seen from above, with u to the right of v', () => {
    const up = frameAt(0, 0);
    expect(toWorld(up, 0, 1)).toEqual({ x: 0, z: -1 });
    expect(toWorld(up, 1, 0)).toEqual({ x: 1, z: 0 });
    const right = frameAt(0, 0, 90);
    expect(toWorld(right, 0, 1)).toEqual({ x: 1, z: 0 });
    expect(toWorld(right, 1, 0)).toEqual({ x: 0, z: 1 });
    expect(yawIn(up, 0)).toBeCloseTo(Math.PI, 9); // (yaw 0 faces +z)
    expect(yawIn(up, 90)).toBeCloseTo(Math.PI / 2, 9);
    const [u, v] = toFrame(f, ...(Object.values(toWorld(f, 3, -7)) as [number, number]));
    expect([u, v].map((q) => Math.round(q * 1e6) / 1e6)).toEqual([3, -7]);
    const g = frameIn(f, [2, 5], 45);
    const p = toWorld(g, 0, 1);
    const [pu, pv] = toFrame(f, p.x, p.z);
    expect(pu).toBeCloseTo(2 + Math.SQRT1_2, 9);
    expect(pv).toBeCloseTo(5 + Math.SQRT1_2, 9);
  });

  it('tells how far a point is from the wall, under 0 inside', () => {
    const p = outlineOf(SHAPES.rect!, frameAt(0, 0));
    expect(gapTo(p, 0, 0)).toBeCloseTo(-6, 9);
    expect(gapTo(p, 8, 0)).toBeCloseTo(2, 9);
  });

  it('draws a gallery\'s line inside an apse, and nothing where it is deeper than the room', () => {
    const p = outlineOf(SHAPES.apse!, frameAt(0, 0));
    const [line] = inset(p, -2.5);
    for (const q of line!.outer) expect(-gapTo(p, q.x, q.z)).toBeGreaterThan(2.49);
    expect(inset(p, -2.5)).toHaveLength(1);
    const half = inset(p, -5.8)[0]!.outer; // the many small sides are gone, and it has not turned itself inside out
    expect(areaOf(half)).toBeGreaterThan(5);
    expect(crossing(half)).toBeNull();
    expect(inset(p, -6.2)).toHaveLength(0);
  });

  it('cuts one outline to another, and holes in a floor', () => {
    const room = outlineOf(SHAPES.round!, frameAt(0, 0));
    const deck = outlineOf({ kind: 'rect', wide: 20, long: 4 }, frameAt(0, -5));
    const [cut] = within([deck], [room]);
    expect(cut!.outer.every((q) => gapTo(room, q.x, q.z) < 1e-3)).toBe(true);
    const [holed] = without([room], [outlineOf({ kind: 'rect', wide: 2, long: 2 }, frameAt(0, 0))]);
    expect(holed!.holes).toHaveLength(1);
    expect(areaOf(holed!.holes[0]!)).toBeCloseTo(4, 3);
    const halves = without([room], [outlineOf({ kind: 'rect', wide: 20, long: 2 }, frameAt(0, 0))]);
    expect(halves).toHaveLength(2);
  });

  it('draws the same cave every time, near its line, with no long straight wall', () => {
    const s = SHAPES.cave!;
    const [a, b] = [shapePoints(s), shapePoints(s)];
    expect(a).toEqual(b);
    const p = outlineOf(s, frameAt(0, 0));
    for (let i = 0; i < p.length; i++) expect(Math.hypot(p[i]!.x - p[(i + 1) % p.length]!.x, p[i]!.z - p[(i + 1) % p.length]!.z)).toBeLessThan(2.6);
    const box = boxOf(p);
    expect(box.x1 - box.x0).toBeGreaterThan(15);
    expect(box.x1 - box.x0).toBeLessThan(20);
  });
});
