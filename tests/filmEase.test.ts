import { describe, expect, it } from 'vitest';
import { createFilmEase, EASES } from '../src/ui/filmEase';

/** Plays so many seconds with frames of a length that goes with how finely it is drawn, cut every three seconds: what was drawn at each cut. */
function played(seconds: number, frame: (share: number) => number): number[] {
  const ease = createFilmEase();
  const shares: number[] = [];
  let since = 0;
  for (let t = 0; t < seconds; ) {
    const took = frame(ease.share);
    ease.took(took);
    t += took;
    since += took;
    if (since < 3) continue;
    since = 0;
    ease.cut();
    shares.push(ease.share);
  }
  return shares;
}

describe('how finely a film is drawn', () => {
  it('stays as fine as it is where frames come in time, and through a stall', () => {
    expect(new Set(played(60, () => 1 / 60))).toEqual(new Set([1]));
    let n = 0;
    expect(new Set(played(60, () => (++n % 400 === 0 ? 2 : 1 / 60)))).toEqual(new Set([1]));
  });

  it('comes down at a cut, as far as it must and no farther', () => {
    const shares = played(60, (share) => 0.004 + 0.05 * share * share); // (54 thousandths of a second for all of it)
    expect(shares[0]).toBe(EASES[1]);
    expect(shares.at(-1)).toBe(EASES[2]);
    expect(0.004 + 0.05 * EASES[2] ** 2).toBeLessThan(1 / 32);
  });

  it('is at its coarsest on a machine that never keeps up, and never changes but at a cut', () => {
    expect(played(90, () => 0.1).at(-1)).toBe(EASES.at(-1));
    const ease = createFilmEase();
    for (let i = 0; i < 500; i++) ease.took(0.1);
    expect([ease.share, ease.slow]).toEqual([1, true]);
    expect([ease.cut(), ease.share, ease.slow, ease.cut()]).toEqual([true, EASES[1], false, false]);
  });
});
