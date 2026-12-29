/**
 * What a road was made of, shown for as long as the answer that ends it is held (2026-12-29; docs/OUTSIDENESS.md 9.2, 9.3): nine turnings of a
 * key at the Guide, seven names at the Court; one low note with each. The screen (ui/heldWords.ts) and the ear (render/audio/heldAudio.ts) count
 * them by the same rule, so that a name is there as it is heard. Data only.
 */

import type { Reply } from './asks/types';

export type HeldWhat = NonNullable<Reply['shows']>;

/** How many of each there are. */
export const HELD_COUNT: Readonly<Record<HeldWhat, number>> = { turnings: 9, voices: 7 };

const FIRST = 0.3; // of one stroke's room, before it falls: a breath before the first, and the last has a moment to stand

/** The share of the hold at which stroke `k` (from 0) of `of` falls. */
export const strokeAt = (k: number, of: number): number => (k + FIRST) / of;

/** How many of `of` have fallen by `share` (0 to 1). */
export const strokesBy = (share: number, of: number): number => Math.max(0, Math.min(of, Math.floor(share * of - FIRST + 1e-6) + 1));
