/**
 * How a long coat and a skirt lie on somebody who sits (2026-12-29; render/lapCloth.ts), tried on Alice Keezar's own cut (data/bodyJoints.ts): on the thighs, over the knees and
 * straight down; behind, on the seat and over its edge; as long as it was cut, wherever it goes; and not on the floor before her shoes.
 */
import { describe, expect, it } from 'vitest';
import { BODY_JOINTS } from '../src/data/bodyJoints';
import { LAP, layOnLap, offTheSeat, type Lap, type Seat } from '../src/render/lapCloth';

const { columns, rows } = BODY_JOINTS.alice!.cloth!;
const TOP = 0.43; // the seat, metres over the floor
const BELT = 0.6; // where the belt is, once she sits
const seat: Seat = { x: 0, y: TOP, z: -0.05, yaw: 0, half: 0.2, ahead: 0.2 };
/** Hip, knee and ankle, the right and then the left. */
const legs = (feet: number): Float32Array => Float32Array.from([-0.08, 0.51, 0.02, -0.07, 0.47, 0.38, -0.06, 0.08, feet, 0.08, 0.51, 0.02, 0.07, 0.47, 0.38, 0.06, 0.08, feet]);

function laid(feet: number): { at: Float32Array; lap: Lap; point: (c: number, k: number) => [number, number, number] } {
  const at = new Float32Array(columns * rows.length * 3);
  const down = new Float32Array(columns * rows.length);
  for (let c = 0; c < columns; c++) {
    const a = ((c + 0.5) / columns) * 2 * Math.PI;
    rows.forEach(([y, wide, deep, ahead], k) => {
      at.set([Math.sin(a) * wide, y - rows[0]![0] + BELT, Math.cos(a) * deep + ahead], 3 * (c * rows.length + k));
      down[c * rows.length + k] = k + 1 < rows.length ? y - rows[k + 1]![0] : 0;
    });
  }
  const lap: Lap = { columns, rows: rows.length, down, hips: legs(feet), size: 1 };
  layOnLap(at, lap, seat, 0, 1);
  return { at, lap, point: (c, k) => [0, 1, 2].map((i) => at[3 * (c * rows.length + k) + i]!) as [number, number, number] };
}
const front = [0, columns - 1];
const back = [columns / 2 - 1, columns / 2];
const hem = rows.length - 1;

describe('a coat and a skirt on somebody who sits', () => {
  it('lie on the thighs, and hang from the knees', () => {
    const { point } = laid(0.4);
    for (const c of front) {
      for (let k = 1; k <= hem; k++) {
        const [, y, z] = point(c, k);
        if (z > 0.1 && z < 0.34) expect(y, 'over the thigh').toBeGreaterThan(0.5);
        if (y < 0.36) expect(z, 'before the shin').toBeGreaterThan(0.4);
      }
      expect(point(c, hem)[2] - point(c, hem - 2)[2], 'straight down, but for what lies on the shoe').toBeLessThan(0.08);
    }
  });

  it('show both shoes: the hem in front is off the floor, and lies on a shoe that is under it', () => {
    for (const feet of [0.2, 0.3, 0.4]) for (const c of front) expect(laid(feet).point(c, hem)[1], `feet at ${feet}`).toBeGreaterThan(0.025);
    for (const c of front) expect(laid(0.4).point(c, hem)[1]).toBeGreaterThan(0.08);
  });

  it('are sat on: behind they lie on the seat, never in it', () => {
    const { at, point } = laid(0.4);
    const cut = at.slice();
    for (const c of back) expect(point(c, 3)[1]).toBeCloseTo(TOP + LAP.over, 2);
    for (let i = 1; i < at.length; i += 3) if (cut[i]! >= TOP) at[i] -= 0.03; // sunk into it
    offTheSeat(at, cut, seat);
    for (const c of back) for (let k = 1; k <= hem; k++) {
      const [x, y, z] = point(c, k);
      if (Math.abs(x) < seat.half && Math.abs(z - seat.z) < seat.ahead && cut[3 * (c * rows.length + k) + 1]! >= TOP) expect(y).toBeGreaterThanOrEqual(TOP);
    }
  });

  it('are nowhere stretched like rubber', () => {
    const { lap, point } = laid(0.4);
    for (let c = 0; c < columns; c++) for (let k = 1; k < hem; k++) {
      const [a, b] = [point(c, k), point(c, k + 1)];
      const long = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      expect(long / lap.down[c * rows.length + k]!, `column ${c}, ring ${k}`).toBeLessThan(1.35);
    }
  });
});
