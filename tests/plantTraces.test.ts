/**
 * What lies under a land and is told by what grows over it (src/world/traces.ts, data/plantings.ts `Traces`), and what was sculpted standing as it was told to: in rows along that, and turned one way.
 */

import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { PLANTINGS, type Traces } from '../src/data/plantings';
import { basePropsOf } from '../src/world/regionPlan';
import { NO_TRACE, rowBy, traceAt } from '../src/world/traces';

const T: Traces = { turn: 0.5, block: 33, street: 8, shown: 0.8 };

describe('the ground plan under a land', () => {
  it('is walls that run one way or square to it, and the nearest point of one lies on it', () => {
    let seen = 0;
    for (let x = -300; x < 300; x += 7) for (let z = -300; z < 300; z += 7) {
      const w = { ...traceAt(T, x, z) };
      if (w.away === NO_TRACE) continue;
      const square = ((w.along - T.turn) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2);
      expect(Math.min(square, Math.PI / 2 - square)).toBeLessThan(1e-6);
      expect(Math.abs(Math.hypot(w.x - x, w.z - z) - w.away)).toBeLessThan(0.5); // (walls are a little out of true)
      if (w.away < 1) seen++;
    }
    const share = seen / (86 * 86);
    expect(share).toBeGreaterThan(0.05); // enough of it to be read
    expect(share).toBeLessThan(0.3); // and not the whole land
  });

  it('is the same whoever asks, and has a row stand along it', () => {
    const a = { ...traceAt(T, 12, 34) };
    traceAt(T, -90, 7);
    expect(traceAt(T, 12, 34)).toEqual(a);
    expect(rowBy(T, 12, 34, 9)).toEqual({ at: { x: a.x, z: a.z }, along: a.along });
    expect(rowBy(undefined, 12, 34, 9)).toEqual({ at: { x: 12, z: 34 }, along: 9 });
  });
});

describe('what one wind has made', () => {
  for (const [id, planting] of Object.entries(PLANTINGS)) for (const s of planting?.solids ?? []) if (s.turn) {
    it(`${id}'s ${s.form} looks one way`, () => {
      const own = basePropsOf(REGIONS.find((r) => r.id === id)!).filter((p) => p.form === s.form);
      expect(own.length).toBeGreaterThan(20);
      for (const p of own) expect(Math.abs(Math.atan2(Math.sin(p.yaw - s.turn!.at), Math.cos(p.yaw - s.turn!.at)))).toBeLessThan(s.turn!.wander / 2 + 1e-6);
    }, 120_000);
  }
});
