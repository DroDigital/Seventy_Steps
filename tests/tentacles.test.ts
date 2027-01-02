import { describe, expect, it } from 'vitest';
import { centreline, radius } from '../src/render/tentacleShape';

describe('the tentacle that strikes (round 30)', () => {
  it('is a long curve from below the water to a tip that is higher, arched over, and moves', () => {
    const line = centreline(20, 3, 1.5);
    expect(line.length).toBe(15);
    expect(line[0]![1]).toBeLessThan(0);
    const tip = line.at(-1)!;
    expect(tip[1]).toBeGreaterThan(8);
    expect(Math.abs(tip[0])).toBeGreaterThan(4); // it leans over
    for (let i = 2; i < line.length; i++) expect(Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1], line[i]![2] - line[i - 1]![2])).toBeCloseTo(20 / 14, 0); // each part the same length, bar the sideways wave
    const later = centreline(20, 5, 1.5);
    expect(Math.hypot(later[14]![0] - tip[0], later[14]![1] - tip[1], later[14]![2] - tip[2])).toBeGreaterThan(0.2); // it writhes
  });

  it('is drawn to a point', () => {
    expect(radius(0, 1.2)).toBeGreaterThan(radius(0.5, 1.2));
    expect(radius(0.5, 1.2)).toBeGreaterThan(radius(0.99, 1.2));
    expect(radius(1, 1.2)).toBeGreaterThan(0);
  });
});
