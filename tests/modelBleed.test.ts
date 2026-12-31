/** What a wound does after the blow (docs/IMPACT.md §3). */

import { describe, expect, it } from 'vitest';
import { BLEED } from '../src/data/gore';
import type { Blood } from '../src/render/blood';
import { bleed, createBleeding, ranAt, type Bleeding } from '../src/render/models/modelBleed';

const mats = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
const run = (b: Bleeding, seconds: number, move = false): { t: number; n: number; x: number; up: number }[] => {
  const out: { t: number; n: number; x: number; up: number }[] = [];
  const wounds = new Float32Array(48);
  const m = mats.slice();
  let t = 0;
  const blood = { drip: (at: { x: number }, v: { y: number }, _k: string, n: number) => void out.push({ t, n, x: at.x, up: v.y }) } as unknown as Blood;
  for (; t < seconds; t += 1 / 60) {
    if (move) m[3] = t;
    bleed(b, blood, 'red', m, wounds, t);
  }
  return out;
};
const wounded = (bad: number, stopped = Infinity): Bleeding => ({ ...createBleeding(), stopped, leaks: [{ wound: 0, bone: 0, at: [0, 1, 0], out: [1, 0, 0], bad, born: 0, next: 0, jet: 0 }] });
const spurts = (drops: { up: number }[]): number => drops.filter((d) => d.up > 0).length;

describe('a wound', () => {
  it('drips less and less, and at last not at all', () => {
    const b = wounded(0.4);
    const drops = run(b, BLEED.drips + 2);
    const half = drops.filter((d) => d.t < BLEED.drips / 2).length;
    expect(half).toBeGreaterThan(drops.length - half);
    expect(b.leaks).toHaveLength(0);
    expect(spurts(drops)).toBe(0); // (not deep enough to spurt)
  });
  it('bleeds where the body has gone to', () => {
    const drops = run(wounded(0.4), 5, true);
    expect(drops[drops.length - 1].x).toBeGreaterThan(3);
  });
  it('spurts by the heart, which a killing blow stops', () => {
    const last = (d: { t: number; up: number }[]): number => Math.max(...d.filter((x) => x.up > 0).map((x) => x.t));
    const drops = run(wounded(0.4, 0), 10);
    expect(spurts(drops)).toBeGreaterThan(3);
    expect(last(drops)).toBeLessThan(BLEED.pumps + 0.1);
    expect(spurts(run(wounded(1), 10))).toBeGreaterThan(3);
  });
  it('runs down the skin, and never past what its code can carry', () => {
    expect(ranAt(0)).toBe(0);
    expect(ranAt(3)).toBeGreaterThan(ranAt(1));
    expect(ranAt(1e3)).toBeLessThanOrEqual(0.45);
  });
});
