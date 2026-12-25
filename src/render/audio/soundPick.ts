/**
 * Which of the sounds a creature may make is made (2026-12-25; data/creatureSounds.ts `SoundPick`): one drawn at random, its own recording
 * twice as likely as each shared one kept beside it, and the others behind it, for when the first has not loaded. Pure.
 */

import type { SoundId, SoundPick } from '../../data/creatureSounds';

/** Whether a sound is a creature's own recording (data/creatureSets.ts) and not one of the shared ones. */
export const isOwn = (id: SoundId): boolean => id.includes('.');

const OWN = 2; // how much likelier its own is than a shared one

/** The pick's sounds in the order they are to be tried. */
export function drawn(pick: SoundPick, rand: () => number): readonly SoundId[] {
  if (typeof pick === 'string') return [pick];
  const left = [...pick];
  const out: SoundId[] = [];
  while (left.length) {
    let at = rand() * left.reduce((n, id) => n + (isOwn(id) ? OWN : 1), 0);
    let k = 0;
    while (k < left.length - 1 && (at -= isOwn(left[k]) ? OWN : 1) >= 0) k++;
    out.push(...left.splice(k, 1));
  }
  return out;
}
