/**
 * The picture's whole look while the thing in the night sky is there (docs/OUTSIDENESS.md 4): the land's own goes over into gold, into gold and carmine, into carmine, into
 * indigo, and back (data/claimCourse.ts). So the palette always holds the colours that are in the sky, and everything else in the picture stands in the same light.
 */
import { CLAIM_LOOKS } from '../data/claimCourse';
import type { Look } from '../data/looks';
import { easeLook } from './realmLook';

export function claimLook(land: Look, looks: readonly number[]): Look {
  let now = land;
  CLAIM_LOOKS.forEach((next, i) => {
    const share = looks[i]!;
    if (share > 0) now = share < 1 ? easeLook(now, next, share) : next;
  });
  const back = looks[CLAIM_LOOKS.length]!;
  return back > 0 ? easeLook(now, land, back) : now;
}
