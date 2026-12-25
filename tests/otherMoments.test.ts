/**
 * What a creature does that is no blow (docs/FX_FIDELITY.md, "The other moments"): called up, its stance broken, open to a riposte, dead.
 */

import { describe, expect, it } from 'vitest';
import { CALL, CALLED } from '../src/data/calledTuning';
import { FALLEN } from '../src/data/fxMatter';
import { getEntity } from '../src/data/registry';
import { STANCE } from '../src/data/stanceTuning';
import { ComingDown } from '../src/render/foeFallFx';
import { comingSeconds, risenBy, wayOf } from '../src/render/servantRise';
import { hanging, spotOn } from '../src/render/stanceFx';

describe('one called up', () => {
  it('is known to the roster, where it does not come up out of the ground', () => {
    expect(Object.keys(CALLED).filter((id) => !getEntity(id))).toEqual([]);
    expect(wayOf('ghoul')).toBe('ground');
    expect(wayOf('mi_go')).toBe('above');
  });
  it('is not seen until the call has reached its place, comes the whole of its height, and is there', () => {
    for (const height of [0.5, 2, 6, 14]) {
      expect(risenBy('ground', CALL.runs * 0.5, height)).toEqual({ lift: 0, appear: 0 });
      const first = risenBy('ground', CALL.runs, height)!;
      expect(first.lift).toBeLessThan(-1); // all of it under the ground
      expect(first.appear).toBe(1);
      expect(risenBy('ground', CALL.runs + comingSeconds(height), height)).toBeUndefined();
    }
  });
  it('comes up without a stop, and is slowed as it is out', () => {
    const at = (k: number): number => risenBy('ground', CALL.runs + comingSeconds(2) * k, 2)!.lift;
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 0.98].map(at);
    const gains = steps.slice(1).map((l, i) => l - steps[i]!);
    expect(gains.every((d) => d > 0)).toBe(true);
    expect(gains[0]).toBeGreaterThan(gains[3]!);
  });
  it('comes down out of the air from over a man\'s head, or stands in the dark until that opens', () => {
    expect(risenBy('above', CALL.runs, 2)!.lift * 2).toBeGreaterThan(1.8);
    expect(risenBy('dark', CALL.runs, 2)!.appear).toBe(0);
    expect(risenBy('dark', CALL.runs + comingSeconds(2) * 0.9, 2)).toEqual({ lift: 0, appear: 1 });
  });
});

describe('an opening to a riposte', () => {
  const { open } = STANCE;
  it('is told by a count that only falls, and the last piece drops just before it is over', () => {
    expect(hanging(0)).toBe(open.pieces);
    const counts = Array.from({ length: 101 }, (_, i) => hanging(i / 100));
    expect(counts.every((n, i) => i === 0 || n <= counts[i - 1]!)).toBe(true);
    expect(hanging(open.spare - 0.01)).toBe(1); // while any hangs there is time to strike
    expect(hanging(1)).toBe(0);
  });
  it('hangs on the side of who would strike, off the body, where a blade reaches', () => {
    const from = { x: 0, y: 0, z: 9 };
    const man = spotOn({ x: 0, y: 0, z: 0 }, 1.8, 0.4, from);
    expect(man.z).toBeGreaterThan(0.4);
    expect(man.y).toBeCloseTo(1.8 * open.at);
    expect(spotOn({ x: 0, y: 3, z: 0 }, 14, 4, from).y - 3).toBeCloseTo(open.highest); // a colossus'
    expect(spotOn({ x: 0, y: 0, z: 0 }, 14, 4, { x: 0, y: 0, z: 2 }).z).toBeLessThan(2); // never behind him
  });
});

describe('one that comes down dead', () => {
  /** On which picture (30 to the second) the ground is struck by one whose joints are at `heights`. */
  const struck = (heights: readonly number[]): number[] => {
    const way = new ComingDown();
    return heights.flatMap((y, i) => (way.at(y, i / 30) ? [i] : []));
  };
  it('strikes the ground once, as its body is stopped', () => {
    const fall = [1, 1, 0.97, 0.88, 0.72, 0.5, 0.3, 0.29, 0.29, 0.3, 0.29, 0.29];
    expect(struck(fall)).toEqual([7]);
    expect(struck([...fall, 0.2, 0.1, 0.1])).toEqual([7]);
  });
  it('strikes nothing where it only sags, or lies there already', () => {
    expect(struck(Array.from({ length: 60 }, (_, i) => 1 - i * FALLEN.slow * 0.5 / 30))).toEqual([]);
    expect(struck([0.2, 0.2, 0.2])).toEqual([]);
  });
});
