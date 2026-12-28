import { describe, expect, it } from 'vitest';
import { THREAD_LOW } from '../src/ui/lightLook';
import { lieUnder, type Box } from '../src/ui/menuLight';

const line = (x: number, w: number, y = 9, h = 22): Box => ({ x, y, w, h });

describe('where the light under a chosen thing lies (ui/menuLight.ts)', () => {
  it('is brightest where the words begin, in a line that holds them at its left', () => {
    const l = lieUnder(400, 40, [line(56, 90)], 'from');
    expect(l.at).toBe(56);
    expect([l.top, l.foot]).toEqual([0, 40]);
    expect(l.at - l.left).toBeLessThanOrEqual(0); // it reaches back over the mark or the picture, to the line's own edge
    expect(l.at + l.right).toBeLessThanOrEqual(400);
  });

  it('is as long as the words: a longer name has a longer thread, never past the line', () => {
    const long = (w: number): number => ((l) => l.to - l.from)(lieUnder(400, 40, [line(56, w)], 'from'));
    expect(long(200)).toBeGreaterThan(long(60) + 100);
    expect(lieUnder(400, 40, [line(56, 330)], 'from').to).toBeLessThanOrEqual(400);
  });

  it('hangs its thread under the lowest of the words, inside the thing', () => {
    const two = lieUnder(400, 58, [line(100, 160, 8, 22), line(100, 60, 32, 18)], 'from');
    expect(two.under).toBeGreaterThan(50);
    expect(two.under + THREAD_LOW / 2).toBeLessThanOrEqual(58);
    const tight = lieUnder(400, 30, [line(100, 160, 6, 24)], 'from'); // no room under the words: it does not give the list more to scroll
    expect(tight.under + THREAD_LOW / 2).toBeLessThanOrEqual(30);
  });

  it('lies about the middle of what stands on the middle, alike to both sides', () => {
    for (const [w, words, hold] of [[330, [line(120, 90)], 'about'], [300, [line(60, 180, 90), line(40, 220, 120)], 'whole']] as const) {
      const l = lieUnder(w, 160, words, hold);
      const mid = hold === 'whole' ? w / 2 : 165;
      expect(l.at).toBe(mid);
      expect(l.left).toBe(l.right);
      expect((l.from + l.to) / 2).toBeCloseTo(mid);
    }
  });

  it('stands somewhere even where no words can be found', () => {
    const l = lieUnder(200, 40, [], 'about');
    expect(Object.values(l).every(Number.isFinite)).toBe(true);
  });
});
