/**
 * Where the light on the far land stands (2026-12-31; docs/HORIZON.md). The moon goes over the north, and most of what is to be seen stands there: with
 * the moon behind it every one of them was a black shape with no form. So the far land is lit as an engraver lights a mountain: the moon's own
 * light, its colour and its strength, but raking across what stands there from a side that its realm chooses (data/skylines.ts `key`), and going
 * round with the moon at half its pace; the moon itself lies along the edge of what it stands behind. Pure.
 */

import { FAR } from '../../data/farLooks';

/** The way to the light over a far land whose realm says `key` (degrees round from the north, by the east; none: the moon's own place), as the moon stands at `moon` (the way to it). */
export function farKey(moon: readonly [number, number, number], key: number | undefined): [number, number, number] {
  if (key === undefined) return [...moon];
  const at = (key * Math.PI) / 180 + Math.atan2(moon[0], moon[2]) * FAR.key.follow;
  const low = Math.sqrt(1 - FAR.key.rise ** 2);
  return [Math.sin(at) * low, FAR.key.rise, Math.cos(at) * low];
}
