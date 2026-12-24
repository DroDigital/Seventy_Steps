/**
 * Which choice lies beside another (2026-12-23): a page may stand its choices side by side (the three difficulties, a grid of cards, a key and
 * the button beside it), and Left, Right and, within a grid, Up and Down go to the one the eye finds there. Pure.
 */

export interface Spot {
  left: number;
  top: number;
  width: number;
  height: number;
}

export type Way = 'left' | 'right' | 'up' | 'down';

const overlap = (a0: number, a1: number, b0: number, b1: number): number => Math.min(a1, b1) - Math.max(a0, b0);

/** The nearest of `spots` that lies `way` from the one at `from`, among those that stand level with it (or, up and down, over and under it); -1 where there is none. */
export function beside(spots: readonly Spot[], from: number, way: Way): number {
  const a = spots[from];
  if (!a) return -1;
  const flat = way === 'left' || way === 'right';
  const sign = way === 'right' || way === 'down' ? 1 : -1;
  const mid = (s: Spot): number => (flat ? s.left + s.width / 2 : s.top + s.height / 2);
  let [best, least] = [-1, Infinity];
  spots.forEach((s, i) => {
    if (i === from) return;
    const ahead = (mid(s) - mid(a)) * sign;
    const level = flat ? overlap(a.top, a.top + a.height, s.top, s.top + s.height) : overlap(a.left, a.left + a.width, s.left, s.left + s.width);
    if (ahead <= 1 || level <= 1) return; // behind it, or in another row
    const across = Math.abs(flat ? s.top + s.height / 2 - a.top - a.height / 2 : s.left + s.width / 2 - a.left - a.width / 2);
    const cost = ahead + across * 0.6;
    if (cost < least) [best, least] = [i, cost];
  });
  return best;
}
