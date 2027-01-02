/**
 * The meshes of the thing in the deep (render/deep/net.ts; docs/TITLE.md): every square of them is drawn, and once; and in an order that costs a processor, where it draws in a graphics card's place, a third of
 * what a list row by row does.
 */
import { describe, expect, it } from 'vitest';
import { facesOf, type Net, strideOf } from '../src/render/deep/net';
import { ARMS, BELLS, DARKS, RING } from '../src/render/deep/thing';

const NETS: Record<string, Net> = { 'a bell': { across: BELLS.round, along: BELLS.down }, 'the heart': { across: BELLS.round, along: BELLS.heart }, 'an arm': ARMS, 'the iris': RING, 'the dark that they are at first': DARKS, 'one of odd numbers': { across: 47, along: 9 } };

describe.each(Object.entries(NETS))('the mesh of %s', (_, net) => {
  const stride = strideOf(net.across);
  const faces = facesOf(net);

  it('has every square once, in two faces that lie side by side', () => {
    const seen = new Set<string>();
    for (let i = 0; i < faces.length; i += 6) {
      const [a, b, right, across, right2, b2] = faces.subarray(i, i + 6) as unknown as [number, number, number, number, number, number];
      const [r, c] = [Math.floor(a / stride), a % stride];
      expect([b, right, across, right2, b2]).toEqual([a + stride, a + 1, a + stride + 1, a + 1, a + stride]);
      expect(c).toBeLessThan(net.across);
      expect(r).toBeLessThan(net.along);
      seen.add(`${r},${c}`);
    }
    expect(seen.size).toBe(net.across * net.along);
    expect(faces.length).toBe(net.across * net.along * 6);
    expect((net.along + 1) * stride).toBeLessThanOrEqual(65536); // (a corner's number is of sixteen binary figures)
  });

  it('is reckoned four corners at a time, few of them twice', () => {
    /** How often a processor stops to reckon four corners more: those the list names next, kept in 64 places. */
    const stops = (list: ArrayLike<number>): number => {
      const kept = new Array<number>(64).fill(-1);
      let n = 0;
      for (let i = 0; i < list.length; i++) {
        if (kept[list[i]! & 63] === list[i]) continue;
        n++;
        for (let k = Math.min(3, list.length - 1 - i); k >= 0; k--) kept[list[i + k]! & 63] = list[i + k]!;
      }
      return n;
    };
    const rows: number[] = []; // (as it was: row by row)
    for (let r = 0; r < net.along; r++) for (let c = 0; c < net.across; c++) rows.push(...((a) => [a, a + 1, a + net.across + 1, a + 1, a + net.across + 2, a + net.across + 1])(r * (net.across + 1) + c));
    expect(stops(faces) / stops(rows)).toBeLessThan(0.4);
  });
});
