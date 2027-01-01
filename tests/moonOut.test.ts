import { describe, expect, it } from 'vitest';
import { MOON_VEIL } from '../src/data/moonlight';
import { CLOCK, SKY } from '../src/data/tuning';
import { ceilingAt, cloudThrough, directOf, keepsOf } from '../src/render/moonOut';
import { moonDir } from '../src/render/nightFx';
import { bankShare, veilAt } from '../src/render/overcast';

// 2026-12-31, asked: "buildings and trees continue to cast harsh shadows from the moon, even when the moon is obscured by clouds". (That it is the cloud one sees: tests/moonAirWebGL.test.ts.)
describe('how much of the moon is out (render/moonOut.ts)', () => {
  const moon = moonDir(0.4);

  it('is all of her under a clear sky, and none behind the ceiling a storm closes', () => {
    expect(cloudThrough(0, 0, moon, 0, 0, 50)).toBe(1);
    for (let t = 0; t < 600; t += 60) expect(directOf(cloudThrough(300, -200, moon, 1, ceilingAt(1, moon.y), t))).toBeLessThan(0.2);
    expect(ceilingAt(0, moon.y)).toBe(0);
    expect(ceilingAt(1, moon.y)).toBe(1);
  });

  it('leaves the land a good part of her light when she is hidden, and none that throws a shadow', () => {
    expect(directOf(0)).toBe(0);
    expect(directOf(1)).toBe(1);
    expect(keepsOf(0)).toEqual([...MOON_VEIL.glow]);
    expect(keepsOf(1)).toEqual([1, 1, 1]);
    const casts = (through: number): number => directOf(through) / keepsOf(directOf(through))[0];
    expect(casts(1)).toBe(1);
    expect(casts(0.3), 'a moon two thirds hidden has faint shadows').toBeLessThan(0.45);
    expect(casts(0.05)).toBe(0);
  });

  it('comes and goes in seconds and not at once, is out more than not over most realms, and never hidden there for longer than some two minutes', () => {
    const share = bankShare(SKY.base.clouds, 0.034);
    let [hidden, all, spell, longest, quickest, last] = [0, 0, 0, 0, 0, NaN];
    for (let t = 0; t < 3 * CLOCK.night; t += 1) {
      const direct = directOf(cloudThrough(256, 220, moonDir((CLOCK.start + t / CLOCK.night) % 1), share * veilAt(t), 0, t));
      if ((CLOCK.start + t / CLOCK.night) % 1 > 0.01) quickest = Math.max(quickest, Math.abs(direct - last) || 0); // (the night's turn sets her back to where she rose)
      last = direct;
      all++;
      if (direct < 0.35) [hidden, spell] = [hidden + 1, spell + 1];
      else spell = 0;
      longest = Math.max(longest, spell);
    }
    expect(hidden / all).toBeGreaterThan(0.1);
    expect(hidden / all).toBeLessThan(0.45);
    expect(longest).toBeLessThan(160);
    expect(quickest, 'a second').toBeLessThan(0.55);
  });
});
