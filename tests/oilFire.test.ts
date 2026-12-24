import { describe, expect, it } from 'vitest';
import { FLASK } from '../src/data/fxTuning';
import { flameNow, poolFlames } from '../src/render/oilFire';

const RADIUS = 1.9; // metres: a flask's (data/moves.ts)
const LIFE = 5; // seconds

/** How many of a pool's flames stand (a hand high or more) at an age. */
const alight = (seed: number, age: number, over = 0, under = 1): number => poolFlames(RADIUS, seed).filter((f) => f.out >= over && f.out <= under && flameNow(f, age, LIFE - age).height > 0.1).length;

describe('a flask of oil burning on the ground (2026-12-22)', () => {
  it('stands flames all over the oil and none beyond what it burns, taller in the middle', () => {
    for (const seed of [0.1, 0.5, 0.83]) {
      const flames = poolFlames(RADIUS, seed);
      for (const f of flames) expect(Math.hypot(f.x, f.z)).toBeLessThanOrEqual(RADIUS);
      for (let k = 0; k < 200; k++) { // no spot of it that hurts is bare
        const [a, d] = [k * 2.4, Math.sqrt((k + 0.5) / 200) * RADIUS];
        const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
        expect(Math.min(...flames.map((f) => Math.hypot(f.x - x, f.z - z))), `seed ${seed} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(0.66);
      }
      const mean = (of: typeof flames): number => of.reduce((s, f) => s + f.height, 0) / of.length;
      expect(mean(flames.filter((f) => f.out < 0.4))).toBeGreaterThan(1.3 * mean(flames.filter((f) => f.out > 0.75)));
    }
  });

  it('runs out from where the glass broke, burns whole, and dies from its edge inward as the oil is spent', () => {
    const n = poolFlames(RADIUS, 0.3).length;
    expect(alight(0.3, 0.02)).toBeLessThan(n * 0.35);
    expect(alight(0.3, 0.12, 0, 0.35)).toBeGreaterThan(0);
    expect(alight(0.3, 0.12, 0.85)).toBe(0); // (its rim is not there yet)
    for (const age of [0.65, 2, 3.5]) expect(alight(0.3, age), `${age} s`).toBe(n);
    const late = LIFE - 0.45;
    expect(alight(0.3, late, 0, 0.35)).toBe(poolFlames(RADIUS, 0.3).filter((f) => f.out <= 0.35).length);
    expect(alight(0.3, LIFE)).toBe(0);
    const [rim, heart] = [0.9, 0.2].map((out) => poolFlames(RADIUS, 0.3).reduce((b, f) => (Math.abs(f.out - out) < Math.abs(b.out - out) ? f : b)));
    const share = (f: typeof rim): number => flameNow(f, late, LIFE - late).height / flameNow(f, LIFE / 2, LIFE / 2).height;
    expect(share(rim)).toBeLessThan(share(heart) * 0.75);
  });

  it('no two of its flames keep one beat, and none stands still', () => {
    const flames = poolFlames(RADIUS, 0.7);
    expect(new Set(flames.map((f) => f.own.toFixed(3))).size).toBeGreaterThan(flames.length * 0.9);
    for (const f of flames.slice(0, 6)) {
      const heights = Array.from({ length: 40 }, (_, i) => flameNow(f, 1 + i * 0.05, 3).height);
      expect(Math.max(...heights) / Math.min(...heights)).toBeGreaterThan(1.08);
      expect(Math.max(...heights) / Math.min(...heights)).toBeLessThan(1.7);
      for (let i = 1; i < heights.length; i++) expect(Math.abs(heights[i] - heights[i - 1])).toBeLessThan(0.16 * f.height); // (it wavers, it does not jump)
    }
  });

  it('its numbers leave a pool of a flask within what one batch of fires holds', () => {
    expect(poolFlames(RADIUS, 0.2).length * FLASK.capacity).toBeLessThan(256);
  });
});
