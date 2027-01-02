/** How the investigator bears himself (render/playerBearing.ts): on guard while there is a fight, at his ease after it, and the sword-cane's blade out as long as it must be. */

import { describe, expect, it } from 'vitest';
import { BEARING, newBearing, stepBearing, type Bearing, type Doing } from '../src/render/playerBearing';

const EASY: Doing = { locked: false, engaged: false, blade: false, guard: false, drawn: false, resting: false, way: 0, moving: false };
const DT = 1 / 60;

/** `b` after `seconds` of `d`, begun at `from`. */
function after(b: Bearing, seconds: number, d: Partial<Doing>, from = 0): Bearing {
  for (let t = 0; t < seconds; t += DT) stepBearing(b, DT, from + t, { ...EASY, ...d });
  return b;
}

describe('how he bears himself', () => {
  it('has the blade out from a blow until the fight is over, and puts it away then', () => {
    const b = newBearing();
    stepBearing(b, DT, 0, { ...EASY, engaged: true, blade: true });
    expect(b.draw).toBe(1);
    after(b, BEARING.after - 0.3, {});
    expect(b.draw, 'the fight is hardly over').toBe(1);
    after(b, 2, {}, BEARING.after);
    expect([b.draw, b.fight]).toEqual([0, 0]);
  });

  it('keeps an oiled blade out of its sheath, which would wipe it, with no foe about and after a guard, and puts it away where he rests', () => {
    const b = after(newBearing(), 1, { wet: true });
    expect([b.draw, b.fight]).toEqual([1, 1]);
    after(b, 30, { wet: true }, 1);
    expect(b.draw).toBe(1);
    stepBearing(b, DT, 31, { ...EASY, wet: true, guard: true });
    expect(b.draw, 'he blocks with the sheath on').toBe(0);
    after(b, BEARING.bare + 0.1, { wet: true }, 31);
    expect(b.draw, 'and has it out again by himself').toBe(1);
    after(b, 2, { wet: true, resting: true }, 32);
    expect([b.draw, b.fight]).toEqual([0, 0]);
  });
});
