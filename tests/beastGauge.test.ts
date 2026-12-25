/** What a small picture of a creature tells of it (render/beastGauge.ts): by it the menus' pages hold the eye and set the light. */

import { describe, expect, it } from 'vitest';
import { anyBy, bodyIn, GAUGE, meanOf, shineOf, sidesOf, thereOf, type Plate } from '../src/render/beastGauge';

const wide = GAUGE.across * GAUGE.within;

/** A box in a picture, from one pixel to another (x right, y up): how bright, how much of it there, and by dots where it is more than one in so `many`. */
interface Box { from: readonly [number, number]; to: readonly [number, number]; bright?: number; there?: number; many?: number }

function plate(...boxes: Box[]): Plate {
  const texels = new Uint8Array(wide * wide * 4);
  for (const { from, to, bright = 100, there = 255, many = 1 } of boxes) {
    for (let y = from[1]; y < to[1]; y++) {
      for (let x = from[0]; x < to[0]; x++) if ((x + y) % many === 0) texels.set([bright, bright, bright, there], (y * wide + x) * 4);
    }
  }
  return { within: GAUGE.within, texels };
}

const TRUNK: Box = { from: [240, 200], to: [400, 440] };
const sides = (p: Plate): number[] => sidesOf(bodyIn(p))!.map((square) => square * GAUGE.within);

describe('the measure of a creature by its picture', () => {
  it('has all of a body in it that hangs together, be it a pixel thin', () => {
    expect(sides(plate(TRUNK))).toEqual([240, 200, 396, 436]);
    expect(sides(plate(TRUNK, { from: [40, 300], to: [240, 301] }))[0], 'a blade seen from its edge').toBe(40);
    expect(sides(plate(TRUNK, { from: [240, 440], to: [400, 560], many: 7 }))[3], 'a veil laid by dots').toBe(556);
  });

  it('has nothing in it of what only flies about a body', () => {
    expect(sides(plate(TRUNK, { from: [600, 500], to: [620, 520] }))).toEqual(sides(plate(TRUNK)));
    expect(sides(plate(TRUNK, { from: [500, 200], to: [560, 440] }))[2], 'but a great part of it that stands off is of it').toBe(556);
    expect(sidesOf(bodyIn(plate())), 'and of nothing there is nothing').toBeNull();
  });

  it('knows whether a point of it is to be seen', () => {
    const body = bodyIn(plate(TRUNK)); // its squares: 60 to 99 across, 50 to 109 up
    expect([anyBy(body, 80, 80, 0), anyBy(body, 100 + GAUGE.hangs - 1, 80, 0), anyBy(body, 110, 80, 0)]).toEqual([true, true, false]);
    expect(anyBy(body, 110, 80, 9), 'a wide one from further off').toBe(true);
  });

  it('tells how bright it is, and how much of it is there', () => {
    const p = plate({ ...TRUNK, bright: 51 }, { from: [600, 500], to: [620, 520], bright: 250 });
    expect(meanOf(shineOf(p, bodyIn(p))), 'what flies about it aside').toBeCloseTo(0.2, 3);
    expect(thereOf(plate(TRUNK))).toBe(1);
    expect(thereOf(plate({ ...TRUNK, many: 2 })), 'dots with nothing between them').toBeCloseTo(0.5, 1);
  });
});
