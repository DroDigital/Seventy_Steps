import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createPacedClock } from '../src/render/pacedClock';
import { breathWisp, horseFlame } from '../src/render/mountEffects';

describe('a clock whose pace may change (render/pacedClock.ts)', () => {
  it('adds up what goes by at the pace of the moment, however long the game has run', () => {
    for (const from of [0, 1, 3600, 36000]) {
      const clock = createPacedClock();
      expect(clock(from, 5)).toBe(0);
      let was = 0;
      for (let i = 1; i <= 120; i++) {
        const pace = 1 + i / 60; // (it quickens all the while)
        const now = clock(from + i / 60, pace);
        expect(now - was).toBeCloseTo(pace / 60, 6);
        was = now;
      }
    }
  });

  it('goes on from where it was when its thing has not been drawn for a while, and never back', () => {
    const clock = createPacedClock();
    clock(10, 2);
    const was = clock(10.05, 2);
    expect(clock(500, 2) - was).toBeCloseTo(0.2, 6);
    const now = clock(500.05, 2);
    expect(clock(3, 2)).toBe(now); // (the clock it is told by was set back)
    expect(clock(3.05, 2)).toBeGreaterThan(now);
  });

  it("a ghost horse's fire licks on evenly as it speeds up, and its breath as it does", () => {
    for (const make of [() => horseFlame(new THREE.Group(), new THREE.Group()), () => breathWisp(new THREE.Group())]) {
      const wisp = make();
      const licked = (): number => wisp.material.uniforms.uStir!.value;
      wisp.update(3600, 0);
      let was = licked();
      for (let i = 1; i <= 60; i++) {
        wisp.update(3600 + i / 60, i / 6);
        expect(licked() - was).toBeGreaterThan(1.4 / 60);
        expect(licked() - was).toBeLessThan(2.4 / 60);
        was = licked();
      }
    }
  });
});
